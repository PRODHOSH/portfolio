import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Curve,
  type Material,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SWAY } from './ink';
import type { Cell } from './signs';

export type Person = {
  p: Vector3;
  ry: number;
  s: number;
  top: string;
  pants: string;
  skin: string;
  hat: 'kasa' | 'towel' | 'bun' | 'cap' | 'hair';
  act: 'wave' | 'walk' | 'hoop' | 'cook';
  to?: Vector3;
};
type O = { id?: number; glow?: number; sway?: number; rx?: number; ry?: number; rz?: number };
const cache = new Map<string, BufferGeometry>();
const lerpUv = (a: number, b: number, t: number) => a + (b - a) * t;
const get = (k: string, f: () => BufferGeometry) => {
  let g = cache.get(k);
  if (!g) {
    g = f();
    g.deleteAttribute('uv');
    if (!g.index) g = mergeVertices(g);
    cache.set(k, g);
  }
  return g;
};
const c = new Color(),
  v = new Vector3(),
  n = new Vector3(),
  nm = new Matrix3(),
  m4 = new Matrix4(),
  q = new Quaternion(),
  e = new Euler();

/**
 * Where a Kit collects its corners. Numbers are packed as small as the eye allows: 28 bytes a corner instead of 48, and
 * corners are shared between triangles, so the graphics card has far less to fetch.
 */
class Pile {
  /** Corners and indices so far. */
  n = 0;
  k = 0;
  pos = new Float32Array(3 * 512);
  /** Normal: x, y, z, spare. */
  nor = new Int8Array(4 * 512);
  /** Colour r, g, b, then glow, outline id and sway. */
  ink = new Uint16Array(6 * 512);
  idx = new Uint32Array(3 * 512);
  /** Make sure this many more fit. */
  room(corners: number, indices: number) {
    const grow = <T extends Float32Array | Int8Array | Uint16Array | Uint32Array>(a: T, need: number): T => {
      if (need <= a.length) return a;
      const b = new (a.constructor as new (n: number) => T)(Math.max(need, a.length * 2));
      b.set(a);
      return b;
    };
    this.pos = grow(this.pos, (this.n + corners) * 3);
    this.nor = grow(this.nor, (this.n + corners) * 4);
    this.ink = grow(this.ink, (this.n + corners) * 6);
    this.idx = grow(this.idx, this.k + indices);
  }
}
const unit = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 65535);

/** Builds a whole town as one mesh: every part is baked into shared buffers with an ink colour and an outline id. */
export class Kit {
  private pile = new Pile();
  spos: number[] = [];
  snor: number[] = [];
  suv: number[] = [];
  sglow: number[] = [];
  private stack = [new Matrix4()];
  private next = 0.13;
  /** Tall things the plane should not fly through: x, z, radius, height (local). */
  solids: [number, number, number, number][] = [];
  /** Things that move on their own: gathered here, drawn by actors.ts. */
  people: Person[] = [];
  boats: { p: Vector3; ry: number; color: string; sail: boolean }[] = [];
  /** Front edges of roofs, so Christmas lights know where to hang. */
  eaves: [Vector3, Vector3][] = [];
  get empty() {
    return !this.pile.n;
  }
  get ry() {
    const e2 = this.m.elements;
    return Math.atan2(e2[8], e2[10]);
  }
  get scale() {
    return Math.hypot(this.m.elements[0], this.m.elements[1], this.m.elements[2]);
  }
  get m() {
    return this.stack[this.stack.length - 1];
  }
  at(x: number, y: number, z: number, ry: number, f: () => void, s = 1) {
    this.stack.push(
      this.m
        .clone()
        .multiply(
          new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, ry, 0)), new Vector3(s, s, s)),
        ),
    );
    f();
    this.stack.pop();
  }
  tilt(x: number, y: number, z: number, rx: number, ry: number, rz: number, f: () => void) {
    this.stack.push(
      this.m
        .clone()
        .multiply(
          new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(1, 1, 1)),
        ),
    );
    f();
    this.stack.pop();
  }
  world(x: number, y: number, z: number) {
    return new Vector3(x, y, z).applyMatrix4(this.m);
  }
  newId() {
    this.next = (this.next * 1.618 + 0.271) % 0.86;
    return 0.1 + this.next;
  }
  add(g: BufferGeometry, x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, o: O = {}) {
    m4.compose(v.set(x, y, z), q.setFromEuler(e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), n.set(sx, sy, sz)).premultiply(this.m);
    nm.getNormalMatrix(m4);
    c.set(color);
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      ix = g.index?.array,
      count = g.attributes.position.count,
      L = this.pile,
      first = L.n;
    L.room(count, ix?.length ?? count);
    const R = unit(c.r),
      G = unit(c.g),
      B = unit(c.b),
      glow = unit(o.glow ?? 0),
      id = unit(o.id ?? this.newId()),
      sway = unit((o.sway ?? 0) / SWAY);
    for (let i = 0, j = 0, a = first * 3, b = first * 4, d = first * 6; i < count; i++, j += 3, a += 3, b += 4, d += 6) {
      v.set(P[j], P[j + 1], P[j + 2]).applyMatrix4(m4);
      n.set(N[j], N[j + 1], N[j + 2])
        .applyMatrix3(nm)
        .normalize();
      L.pos[a] = v.x;
      L.pos[a + 1] = v.y;
      L.pos[a + 2] = v.z;
      L.nor[b] = Math.round(n.x * 127);
      L.nor[b + 1] = Math.round(n.y * 127);
      L.nor[b + 2] = Math.round(n.z * 127);
      L.ink[d] = R;
      L.ink[d + 1] = G;
      L.ink[d + 2] = B;
      L.ink[d + 3] = glow;
      L.ink[d + 4] = id;
      L.ink[d + 5] = sway;
    }
    if (ix) for (let i = 0; i < ix.length; i++) L.idx[L.k++] = first + ix[i];
    else for (let i = 0; i < count; i++) L.idx[L.k++] = first + i;
    L.n += count;
  }
  /** Box standing on y. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o?: O) {
    this.add(
      get('b', () => new BoxGeometry(1, 1, 1)),
      x,
      y + h / 2,
      z,
      w,
      h,
      d,
      color,
      o,
    );
  }
  cyl(x: number, y: number, z: number, r: number, h: number, color: string, o: O & { top?: number; seg?: number } = {}) {
    const s = o.seg ?? 10,
      t = o.top ?? 1;
    this.add(
      get(`c${s},${t}`, () => new CylinderGeometry(t, 1, 1, s)),
      x,
      y + h / 2,
      z,
      r,
      h,
      r,
      color,
      o,
    );
  }
  rod(a: [number, number, number], b: [number, number, number], r: number, color: string, o: O = {}) {
    const A = new Vector3(...a),
      B = new Vector3(...b),
      d = B.clone().sub(A),
      L = d.length();
    const E = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
    const M = A.add(B).multiplyScalar(0.5);
    this.add(
      get('c6,1', () => new CylinderGeometry(1, 1, 1, 6)),
      M.x,
      M.y,
      M.z,
      r,
      L,
      r,
      color,
      { ...o, rx: E.x, ry: E.y, rz: E.z },
    );
  }
  ball(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    color: string,
    o?: O & { lo?: boolean; hi?: boolean },
  ) {
    // small balls need fewer sides to look round, the ones you fly into need more
    const size = Math.max(rx, ry, rz) * this.scale,
      seg = o?.hi ? 30 : size < 0.16 ? 8 : size < 0.4 ? 12 : 16;
    this.add(
      o?.lo ? get('i', () => new IcosahedronGeometry(1, 1)) : get('s' + seg, () => new SphereGeometry(1, seg, seg * 0.75)),
      x,
      y,
      z,
      rx,
      ry,
      rz,
      color,
      o,
    );
  }
  ring(x: number, y: number, z: number, r: number, t: number, color: string, o?: O) {
    const small = r * this.scale < 0.5;
    this.add(
      get(`t${(t / r).toFixed(2)}${small}`, () => new TorusGeometry(1, t / r, small ? 6 : 8, small ? 20 : 36)),
      x,
      y,
      z,
      r,
      r,
      r,
      color,
      o,
    );
  }
  lathe(key: string, pts: [number, number][], x: number, y: number, z: number, s: number, color: string, o?: O) {
    this.add(
      get(
        'l' + key,
        () =>
          new LatheGeometry(
            pts.map(([a, b]) => new Vector2(a, b)),
            20,
          ),
      ),
      x,
      y,
      z,
      s,
      s,
      s,
      color,
      o,
    );
  }
  tube(curve: Curve<Vector3>, r: number, color: string, o?: O & { seg?: number }) {
    this.add(new TubeGeometry(curve, o?.seg ?? 16, r, 6), 0, 0, 0, 1, 1, 1, color, o);
  }
  /** Swept Japanese roof. hip 0 = gable along x, 1 = four-sided. */
  roof(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    o: O & { hip?: boolean; lift?: number; trim?: string } = {},
  ) {
    const lift = o.lift ?? 0.22,
      key = `r${o.hip ? 1 : 0},${lift}`;
    const g = get(key, () => {
      const N = 10,
        P: number[] = [],
        f = (a: number, b: number) => {
          const u = Math.abs(a),
            w2 = Math.abs(b);
          const t = o.hip ? Math.max(u, w2) : u;
          return Math.pow(1 - t, 1.32) + lift * Math.pow(o.hip ? u * w2 : u * w2 * w2, 2.6) * 1.0;
        };
      const V = (i: number, j: number, b: number) => {
        const a = (j / N) * 2 - 1,
          bb = (i / N) * 2 - 1;
        return [bb / 2, f(a, bb) - b, a / 2];
      };
      for (const b of [0, 0.11])
        for (let i = 0; i < N; i++)
          for (let j = 0; j < N; j++) {
            const A = V(i, j, b),
              B = V(i + 1, j, b),
              C = V(i, j + 1, b),
              D = V(i + 1, j + 1, b);
            if (!b) P.push(...A, ...C, ...D, ...A, ...D, ...B);
            else P.push(...A, ...D, ...C, ...A, ...B, ...D);
          }
      for (let i = 0; i < N; i++)
        for (const [s, fl] of [
          [0, 0],
          [N, 1],
        ] as const) {
          for (const ax of [0, 1]) {
            const p = (k: number, b: number) => (ax ? V(s, k, b) : V(k, s, b));
            const A = p(i, 0),
              B = p(i + 1, 0),
              C = p(i, 0.11),
              D = p(i + 1, 0.11);
            if ((fl ^ ax) === 0) P.push(...A, ...B, ...C, ...B, ...D, ...C);
            else P.push(...A, ...C, ...B, ...B, ...C, ...D);
          }
        }
      const G = new BufferGeometry();
      G.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
      G.computeVertexNormals();
      return G;
    });
    const id = o.id ?? this.newId();
    this.add(g, x, y, z, w, h, d, color, { ...o, id });
    if (!o.ry)
      this.eaves.push([
        new Vector3(x - w * 0.46, y + 0.02 * h, z + d * 0.49).applyMatrix4(this.m),
        new Vector3(x + w * 0.46, y + 0.02 * h, z + d * 0.49).applyMatrix4(this.m),
      ]);
    if (!o.hip) {
      // gable infill and ridge
      const T = get('gab', () => {
        const G = new BufferGeometry(),
          P: number[] = [],
          N = 8;
        for (let j = 0; j < N; j++) {
          const a = (j / N) * 2 - 1,
            b = ((j + 1) / N) * 2 - 1,
            ya = Math.pow(1 - Math.abs(a), 1.32),
            yb = Math.pow(1 - Math.abs(b), 1.32);
          for (const s of [1, -1]) {
            const X = s * 0.44;
            const A = [X, -0.05, a / 2.3],
              B = [X, -0.05, b / 2.3],
              C = [X, ya * 0.9 - 0.06, a / 2.3],
              D = [X, yb * 0.9 - 0.06, b / 2.3];
            if (s > 0) P.push(...A, ...C, ...B, ...B, ...C, ...D);
            else P.push(...A, ...B, ...C, ...B, ...D, ...C);
          }
        }
        G.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
        G.computeVertexNormals();
        return G;
      });
      this.add(T, x, y, z, w, h, d, o.trim ?? '#efe2c4', { ry: o.ry });
      this.box(x, y + h * 0.97, z, w * 0.98, h * 0.12, Math.max(0.35, d * 0.05), o.trim ? color : '#2c3354', { ry: o.ry });
    }
  }
  /** Printed round badge facing +Z. */
  disc(cell: Cell, x: number, y: number, z: number, r: number, o: { glow?: number } = {}) {
    const M = this.m,
      N = 28,
      P = (a: number, k: number) => {
        v.set(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z).applyMatrix4(M);
        this.spos.push(v.x, v.y, v.z);
        n.set(0, 0, 1).transformDirection(M);
        this.snor.push(n.x, n.y, n.z);
        this.suv.push(
          lerpUv(cell.u0, cell.u1, 0.5 + Math.cos(a) * 0.5 * k),
          lerpUv(cell.v0, cell.v1, 0.5 + Math.sin(a) * 0.5 * k),
        );
        this.sglow.push(o.glow ?? 0);
      };
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.28319,
        b = ((i + 1) / N) * 6.28319;
      P(0, 0);
      P(a, 1);
      P(b, 1);
    }
  }
  /** Printed panel facing +Z. */
  sign(
    cell: Cell,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    o: { ry?: number; rx?: number; glow?: number; both?: boolean } = {},
  ) {
    for (const back of o.both ? [0, 1] : [0]) {
      m4.compose(
        v.set(x, y, z),
        q.setFromEuler(e.set(o.rx ?? 0, (o.ry ?? 0) + back * Math.PI, 0, 'YXZ')),
        n.set(1, 1, 1),
      ).premultiply(this.m);
      e.order = 'XYZ';
      const N = new Vector3(0, 0, 1).transformDirection(m4),
        P = [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ];
      for (const [a, b] of P) {
        v.set(a * w, b * h, back ? 0.03 : 0).applyMatrix4(m4);
        this.spos.push(v.x, v.y, v.z);
        this.snor.push(N.x, N.y, N.z);
        this.suv.push(cell.u0 + (a + 0.5) * (cell.u1 - cell.u0), cell.v0 + (b + 0.5) * (cell.v1 - cell.v0));
        this.sglow.push(o.glow ?? 0.25);
      }
    }
  }
  solid(x: number, z: number, r: number, h: number) {
    const p = this.world(x, 0, z);
    this.solids.push([p.x, p.z, r, h]);
  }
  mesh(mat: Material) {
    const g = new BufferGeometry(),
      L = this.pile,
      nor = new InterleavedBuffer(L.nor.slice(0, L.n * 4), 4),
      ink = new InterleavedBuffer(L.ink.slice(0, L.n * 6), 6),
      part = (b: InterleavedBuffer, size: number, at: number) => new InterleavedBufferAttribute(b, size, at, true),
      idx = L.idx.subarray(0, L.k);
    g.setAttribute('position', new BufferAttribute(L.pos.slice(0, L.n * 3), 3));
    g.setAttribute('normal', part(nor, 3, 0));
    g.setAttribute('color', part(ink, 3, 0));
    g.setAttribute('aGlow', part(ink, 1, 3));
    g.setAttribute('aId', part(ink, 1, 4));
    g.setAttribute('aSway', part(ink, 1, 5));
    g.setIndex(new BufferAttribute(L.n < 65536 ? new Uint16Array(idx) : idx.slice(), 1));
    const M = new Mesh(g, mat);
    M.castShadow = M.receiveShadow = true;
    return M;
  }
  signs(mat: Material) {
    const g = new BufferGeometry(),
      k = this.spos.length / 3,
      a = (s: string, d: number[] | Float32Array, z: number) => g.setAttribute(s, new BufferAttribute(new Float32Array(d), z));
    a('position', this.spos, 3);
    a('normal', this.snor, 3);
    a('uv', this.suv, 2);
    a('color', new Float32Array(k * 3).fill(1), 3);
    a('aId', new Float32Array(k).fill(0.95), 1);
    a('aGlow', this.sglow, 1);
    a('aSway', new Float32Array(k), 1);
    const M = new Mesh(g, mat);
    M.receiveShadow = true;
    return M;
  }
}
