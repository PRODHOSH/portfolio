import {
  Color,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Material,
} from 'three';
import { clamp, damp, lerp, rng, smooth, wrap } from '../core/math';
import { byId, toWorld, VOLCANO } from './islands';
import { Kit } from './kit';
import { C, curve } from './props';
import { keepAlpha } from './nature';
import { U } from './time';

const tmp = Array.from({ length: 5 }, () => new Vector3()),
  FORE = new Vector3(0, 0, 1),
  UP = new Vector3(0, 1, 0),
  T = new Vector3(),
  R = new Vector3(),
  W = new Vector3();
/** A soft tube whose spine is rewritten every frame. Tentacles and dragons are made of it. */
export class Flex {
  mesh: Mesh;
  private p: Float32Array;
  private n: Float32Array;
  /** Cosine and sine for each point round the tube. */
  private ring: number[] = [];
  c: Vector3[];
  constructor(
    public N: number,
    private S: number,
    color: [string, string],
    mat: Material,
    id = 0.6,
    scales?: string,
  ) {
    const g = new BufferGeometry(),
      V = (N + 1) * S,
      ind: number[] = [],
      A = new Color(color[0]).toArray(),
      B = new Color(color[1]).toArray(),
      D = new Color(scales ?? color[0]).toArray(),
      col: number[] = [];
    for (let i = 0; i <= N; i++)
      for (let s = 0; s < S; s++) {
        const under = s >= S * 0.62 && s <= S * 0.88;
        col.push(...(under ? B : (i + s) % 2 ? D : A));
        if (i < N) {
          const a = i * S + s,
            b = i * S + ((s + 1) % S);
          ind.push(a, b, a + S, b, b + S, a + S);
        }
      }
    for (let s = 0; s < S; s++) this.ring.push(Math.cos((s / S) * 6.2832), Math.sin((s / S) * 6.2832));
    this.p = new Float32Array(V * 3);
    this.n = new Float32Array(V * 3);
    g.setAttribute('position', new BufferAttribute(this.p, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(this.n, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setAttribute('aId', new BufferAttribute(new Float32Array(V).fill(id), 1));
    g.setAttribute('aGlow', new BufferAttribute(new Float32Array(V), 1));
    g.setAttribute('aSway', new BufferAttribute(new Float32Array(V), 1));
    g.setIndex(ind);
    this.mesh = new Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.c = Array.from({ length: N + 1 }, () => new Vector3());
  }
  update(r: (t: number) => number, up = UP) {
    const { p, n, c, S, N, ring } = this;
    let o = 0;
    for (let i = 0; i <= N; i++) {
      const at = c[i];
      T.copy(c[Math.min(N, i + 1)])
        .sub(c[Math.max(0, i - 1)])
        .normalize();
      if (!i) R.crossVectors(T, up);
      else R.addScaledVector(T, -R.dot(T));
      if (R.lengthSq() < 1e-4) R.set(1, 0, 0);
      R.normalize();
      W.crossVectors(R, T);
      const q = r(i / N);
      for (let s = 0; s < S; s++, o += 3) {
        const k = ring[s * 2],
          d = ring[s * 2 + 1],
          x = R.x * k + W.x * d,
          y = R.y * k + W.y * d,
          z = R.z * k + W.z * d;
        n[o] = x;
        n[o + 1] = y;
        n[o + 2] = z;
        p[o] = at.x + x * q;
        p[o + 1] = at.y + y * q;
        p[o + 2] = at.z + z * q;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}
const lidded = (k: Kit, x: number, y: number, z: number, r: number, side: number, lid: string) => {
  k.ball(x, y, z, r, r, r * 0.7, C.white, { rx: -0.1, ry: side });
  k.ball(x, y + r * 0.42, z - r * 0.05, r * 1.12, r * 0.7, r * 0.72, lid, { ry: side });
};

/** Tako: sleeps low in the water, wakes when you come close, follows you with its eyes and swats at low flyers. */
export class Octopus {
  g = new Group();
  pos = new Vector3(235, 0, 128);
  arms: Flex[] = [];
  grab = 0;
  wake = 0;
  body: Mesh;
  squirt = 0;
  private pupils: Mesh[] = [];
  private lids: Mesh[] = [];
  private mouth: Mesh;
  private suck: InstancedMesh;
  private face = 0;
  private blink = 2;
  private m = new Matrix4();
  private q = new Quaternion();
  constructor(mat: Material) {
    const k = new Kit(),
      R = '#d8442f',
      L = '#b5321f';
    k.lathe(
      'tako',
      [
        [0.02, -4],
        [9, -3],
        [10.6, 1],
        [10.4, 5],
        [10.2, 8],
        [12, 14],
        [13.4, 20],
        [12.6, 26],
        [9.4, 30.6],
        [4.6, 33],
        [0.02, 33.8],
      ],
      0,
      0,
      -1,
      1,
      R,
      { id: 0.5 },
    );
    for (const [a, y, r] of [
      [0.35, 27, 1.9],
      [-0.3, 29, 1.4],
      [0.85, 24.5, 1.5],
      [-0.95, 26, 2],
      [0.02, 24.4, 1.2],
      [1.7, 25, 2.1],
      [-1.9, 23, 1.7],
      [2.6, 27, 1.9],
      [-2.7, 25, 2.2],
      [3.1, 21, 1.6],
    ]) {
      const w = y > 27 ? 11.4 : 12.9;
      k.ball(Math.sin(a) * w, y, -1 + Math.cos(a) * w, r, r, r * 0.4, '#ef8a5b', { id: 0.52, ry: a, rx: y > 26 ? -0.5 : 0 });
    }
    for (const s of [-1, 1]) {
      lidded(k, s * 5.2, 11.5, 8.7, 3.6, s * 0.34, L);
      k.ball(s * 7.8, 7.6, 7.4, 1.5, 0.9, 0.7, '#ef8a5b', { ry: s * 0.6 });
    }
    k.ring(0, 19.4, -1, 13.5, 1.15, C.white, { rx: Math.PI / 2 + 0.05 });
    k.ball(8.6, 20, 10.2, 2, 1.7, 1.6, C.white);
    k.ball(11.4, 21.8, 9.6, 2.6, 0.95, 1, C.white, { rz: 0.6, sway: 0.5 });
    k.ball(11.4, 18.4, 10, 2.6, 0.95, 1, C.white, { rz: -0.5, sway: 0.5 });
    k.ball(-0.6, 20, 12.7, 1.5, 1.5, 0.5, C.orange);
    this.body = k.mesh(mat);
    this.g.add(this.body);
    const sub = (f: (q: Kit) => void, x: number, y: number, z: number) => {
      const q = new Kit();
      f(q);
      const M = q.mesh(mat);
      M.position.set(x, y, z);
      this.body.add(M);
      return M;
    };
    for (const s of [-1, 1]) {
      this.pupils.push(
        sub(
          (q) => {
            q.ball(0, 0, 0, 1.65, 1.85, 1, C.dark);
            q.ball(0.55, 0.75, 0.75, 0.5, 0.5, 0.35, C.white);
          },
          s * 5.9,
          11.3,
          10.75,
        ),
      );
      this.lids.push(sub((q) => q.ball(0, 0, 0, 3.95, 3.95, 2.9, R), s * 5.2, 11.5, 8.75));
    }
    this.lids.forEach((l, i) => (l.rotation.y = (i ? 1 : -1) * 0.34));
    this.mouth = sub(
      (q) => {
        q.cyl(0, 0, 0, 2, 3.4, '#ef8a5b', { rx: Math.PI / 2, top: 0.72, seg: 16 });
        q.cyl(0, 0, 1.6, 1.05, 0.5, C.dark, { rx: Math.PI / 2, seg: 14 });
      },
      0,
      6,
      10.6,
    );
    for (let i = 0; i < 8; i++) {
      const f = new Flex(30, 12, [R, '#f7c29e'], mat, 0.45 + i * 0.05);
      this.arms.push(f);
      this.g.add(f.mesh);
    }
    const sk = new Kit();
    sk.ball(0, 0, 0, 1, 1, 0.42, '#fbe3c8');
    this.suck = new InstancedMesh(sk.mesh(mat).geometry, mat, 8 * 13 * 2);
    this.suck.frustumCulled = false;
    this.g.add(this.suck);
    this.g.position.copy(this.pos);
  }
  update(t: number, dt: number, plane: Vector3) {
    const px = plane.x - this.pos.x,
      pz = plane.z - this.pos.z,
      d = Math.hypot(px, pz),
      near = d < 150 ? 1 : 0;
    if (d > 900) return;
    this.wake = lerp(this.wake, near, damp(1.6, dt));
    const W = this.wake,
      want = near ? Math.atan2(px, pz) : Math.sin(t * 0.2) * 1.4;
    this.face += wrap(want - this.face) * damp(near ? 2.2 : 0.6, dt);
    const b = this.body,
      y = lerp(-15, -4.2, W) + Math.sin(t * 1.1) * 0.9;
    b.rotation.y = this.face;
    b.rotation.z = Math.sin(t * 0.9) * 0.05;
    b.rotation.x = Math.sin(t * 0.7) * 0.03 - W * 0.05;
    b.position.y = y;
    const pulse = Math.sin(t * 2.2) * 0.022;
    b.scale.set(1 - pulse, 1 + pulse, 1 - pulse);
    // eyes: follow the plane, blink, droop when it dozes
    const up = clamp((plane.y - 12) / Math.max(20, d), -0.5, 1),
      side = clamp(wrap(want - this.face) * 1.6, -1, 1);
    this.pupils.forEach((p, i) => p.position.set((i ? 1 : -1) * 5.9 + side * 1.1, 11 + up * 1.4, 10.75 - Math.abs(side) * 0.3));
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = 1.6 + Math.random() * 3;
    const shut = this.blink < 0 ? 1 : (1 - W) * 0.62;
    this.lids.forEach((l) => {
      l.position.y = lerp(15.6, 11.5, shut);
      l.visible = shut > 0.22;
    });
    this.squirt = Math.max(0, this.squirt - dt);
    const m = 1 + Math.sin(this.squirt * 20) * 0.16 * Math.min(1, this.squirt);
    this.mouth.scale.set(m, m, 1 + this.squirt * 0.4);
    let n = 0;
    const S = tmp[0],
      D = tmp[1],
      N = tmp[2],
      under = tmp[3],
      o = tmp[4];
    this.arms.forEach((f, i) => {
      const a = this.face + ((i + 0.5) / 8) * 6.2832,
        front = i === 0 || i === 7,
        reach = front ? this.grab : 0,
        lift = (i % 2 ? 1 : 0.55) * lerp(0.25, 1, W),
        slap = !front && !near ? 0 : Math.pow(Math.max(0, Math.sin(t * 0.8 + i * 2.1)), 6);
      for (let j = 0; j <= f.N; j++) {
        const u = j / f.N,
          w = Math.sin(t * 1.25 + i * 1.7 - u * 4.5) * 4.2 * u,
          curl = Math.pow(smooth(0.55, 1, u), 1.5),
          r = 7 + u * 30 - Math.pow(u, 3) * (i % 2 ? 11 : 2) - Math.sin(curl * 4.4) * 4.6 * curl,
          yy =
            y +
            6 -
            Math.sin(u * Math.PI * 0.8) * 6 * (1 - u) +
            Math.pow(u, 1.5) * 25 * lift * (1 - slap * 0.75) +
            Math.sin(u * 6.5 + t * 1.6 + i) * 1.8 * u +
            (1 - Math.cos(curl * 4.4)) * 2.6;
        f.c[j].set(Math.sin(a) * r + Math.cos(a) * w, yy, Math.cos(a) * r - Math.sin(a) * w);
        if (reach > 0.01)
          f.c[j].lerp(S.set(px * u, plane.y * u + Math.sin(u * 3.14) * 6 + y * (1 - u), pz * u), smooth(0, 1, u) * reach);
      }
      const rad = (u: number) => (3.1 * Math.pow(1 - u, 0.75) + 0.45) * (1 + Math.sin(u * 14 - t * 3 + i) * 0.03);
      f.update(rad);
      for (let j = 0; j < 13; j++) {
        const u = 0.2 + (j / 13) * 0.76,
          k = Math.floor(u * f.N);
        D.copy(f.c[Math.min(f.N, k + 1)])
          .sub(f.c[k - 1])
          .normalize();
        N.set(-Math.cos(a), 0, Math.sin(a));
        under.crossVectors(D, N).normalize();
        const rr = rad(u),
          sr = rr * 0.33;
        for (const sd of [-1, 1]) {
          o.copy(under)
            .multiplyScalar(0.9)
            .addScaledVector(N, sd * 0.4)
            .normalize();
          S.copy(f.c[k]).addScaledVector(o, rr * 0.97);
          this.m.compose(S, this.q.setFromUnitVectors(FORE, o), D.set(sr, sr, sr));
          this.suck.setMatrixAt(n++, this.m);
        }
      }
    });
    this.suck.instanceMatrix.needsUpdate = true;
  }
}
/** Ryu: leaps out of the sea by the volcano, scales, mane, whiskers, claws and all. */
export class Dragon {
  f: Flex;
  head: Group;
  jaw: Mesh;
  whisk: Flex[] = [];
  fins: Mesh[] = [];
  legs: Mesh[] = [];
  g = new Group();
  t = -6;
  up = false;
  splash = false;
  readonly at = new Vector3(-545, 0, -470);
  private in = false;
  out = false;
  constructor(mat: Material) {
    const R = '#c93526',
      G = '#f1c27a';
    this.f = new Flex(96, 16, [R, G], mat, 0.6, '#a92a20');
    this.g.add(this.f.mesh);
    this.head = new Group();
    this.g.add(this.head);
    const k = new Kit();
    k.ball(0, 0, -1, 4.7, 4.3, 5.4, R, { id: 0.5 });
    k.ball(0, -0.2, 5.4, 3.1, 2.3, 5, R, { id: 0.5 });
    k.ball(0, 1, 9.4, 2.4, 1.5, 1.7, R, { id: 0.5 });
    k.ball(0, 2.7, 3.4, 1.1, 0.9, 4, '#a92a20', { id: 0.56 });
    for (const s of [-1, 1]) {
      lidded(k, s * 3, 2.5, 3.2, 1.55, s * 0.62, '#8f2218');
      k.ball(s * 3.75, 2.35, 4.45, 0.62, 0.85, 0.4, C.dark, { ry: s * 0.62 });
      k.ball(s * 3.95, 2.75, 4.75, 0.2, 0.2, 0.15, C.white);
      k.ball(s * 2.8, 4.1, 4, 2, 0.6, 0.9, G, { ry: s * 0.5, rz: s * 0.45 });
      k.ball(s * 1.2, 1.9, 10.6, 0.75, 0.6, 0.7, '#a92a20');
      k.ball(s * 1.3, 1.7, 11.2, 0.3, 0.25, 0.2, C.dark); // antlers
      k.tube(curve([s * 1.9, 3.4, -1.6], [s * 3.2, 6.6, -4.4], [s * 2.8, 9.4, -8.4], [s * 4.4, 11.6, -11]), 0.6, G);
      k.tube(curve([s * 3.1, 7.2, -5.4], [s * 5, 8.8, -5.6], [s * 6, 10.6, -7]), 0.42, G);
      for (let i = 0; i < 9; i++) {
        const a = -0.7 + i * 0.36;
        k.add(
          FLAME(),
          s * (3.3 + Math.sin(a) * 1.2),
          Math.cos(a) * 3.9 - 0.4,
          -3.4 - (i % 2) * 0.8,
          2,
          1.6,
          5.4 + (i % 3) * 1.5,
          i % 2 ? C.teal : '#2f6f72',
          { ry: s * (0.35 + Math.sin(a) * 0.5), rx: Math.cos(a) * 0.55, id: 0.62 + (i % 3) * 0.1, sway: 0.4 },
        );
      }
      for (let i = 0; i < 6; i++)
        k.cyl(s * (2.5 - i * 0.12), -1.9, 3.4 + i * 1.15, 0.3, i ? 0.85 : 1.5, C.white, {
          top: 0.04,
          seg: 5,
          rx: Math.PI,
          id: 0.9,
        });
    }
    const hm = k.mesh(mat);
    this.head.add(hm);
    const jk = new Kit();
    jk.ball(0, -0.9, 4.6, 2.6, 0.95, 4.9, G, { id: 0.5 });
    jk.ball(0, -0.2, 5.4, 1.3, 0.4, 3.6, C.red);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) jk.cyl(s * 2, -0.6, 4 + i * 1.1, 0.26, 0.8, C.white, { top: 0.04, seg: 5 });
    for (let i = 0; i < 5; i++) jk.add(FLAME(), (i - 2) * 0.9, -1.6, 5.6 - Math.abs(i - 2) * 0.8, 1, 1, 3, C.teal, { rx: -1.9 });
    this.jaw = jk.mesh(mat);
    this.jaw.position.set(0, -1.7, 0);
    this.head.add(this.jaw);
    for (let i = 0; i < 2; i++) {
      const w = new Flex(18, 6, [G, G], mat, 0.8);
      this.whisk.push(w);
      this.g.add(w.mesh);
    }
    const fk = new Kit();
    fk.add(FLAME(), 0, -0.6, 0, 3.4, 2, 6, C.teal, { rx: -2.05, rz: Math.PI / 2 });
    const fg = fk.mesh(mat).geometry;
    for (let i = 0; i < 30; i++) {
      const m = new Mesh(fg, mat);
      m.castShadow = true;
      this.fins.push(m);
      this.g.add(m);
    }
    const lk = new Kit();
    lk.rod([0, 0, 0], [2.6, -3, 1], 1.15, R, { id: 0.5 });
    lk.rod([2.6, -3, 1], [3.2, -5.6, 4], 0.85, R, { id: 0.5 });
    lk.ball(3.3, -5.9, 4.4, 1.3, 0.9, 1.5, R, { id: 0.5 });
    for (let i = 0; i < 4; i++)
      lk.cyl(3.3 + (i - 1.5) * 0.75, -7, 5.4 + (i % 3) * 0.2, 0.34, 1.9, C.white, { top: 0.04, seg: 5, rx: 2.2 });
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(lk.mesh(mat).geometry, mat);
      m.castShadow = true;
      this.legs.push(m);
      this.g.add(m);
    }
    this.g.position.copy(this.at);
    this.g.rotation.y = 0.5;
  }
  private path(s: number, o: Vector3) {
    const a = clamp(s, -0.3, 1.3) * Math.PI;
    o.set(Math.cos(a) * -76, Math.sin(a) * 68 - 8 + Math.sin(a * 6) * 5, Math.sin(a * 3) * 13);
    return o;
  }
  update(dt: number) {
    this.t += dt;
    const D = 9;
    if (this.t > D + 9) this.t = 0;
    const s = this.t / D,
      on = this.t > 0 && this.t < D;
    this.splash = on && !this.up;
    this.up = on;
    const c = this.f.c,
      n = this.f.N;
    this.g.visible = this.t > -0.2 && this.t < D + 0.8;
    if (!this.g.visible) {
      this.out = false;
      return;
    }
    const lead = s * 1.95 - 0.12,
      up = new Vector3(0, 1, 0);
    for (let j = 0; j <= n; j++) {
      const u = j / n;
      this.path(lead - u * 0.78, c[j]);
      c[j].z += Math.sin(u * 15 - this.t * 4.6) * 4.4 * (u + 0.12);
      c[j].y += Math.cos(u * 15 - this.t * 4.6) * 1.6 * u;
    }
    const rad = (u: number) => 3.7 * Math.pow(1 - u, 0.5) * (0.86 + 0.14 * smooth(0, 0.12, u)) + 0.15;
    this.f.update(rad, up);
    this.head.position.copy(c[0]);
    this.head.up.set(0, 1, 0);
    this.head.lookAt(this.g.localToWorld(c[0].clone().multiplyScalar(2).sub(c[3])));
    this.jaw.rotation.x = 0.16 + Math.max(0, Math.sin(this.t * 1.7)) * 0.42;
    const wet = c[0].y < 0;
    this.out = !wet && this.in;
    this.in = wet;
    this.fins.forEach((m, i) => {
      const j = 4 + i * 3,
        T = c[j - 2]
          .clone()
          .sub(c[Math.min(n, j + 2)])
          .normalize(),
        V = new Vector3(0, 1, 0).addScaledVector(T, -T.y).normalize(),
        u = j / n;
      m.position.copy(c[j]).addScaledVector(V, rad(u) * 0.9);
      m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(V, T), V, T));
      m.rotateZ(Math.sin(this.t * 5 - i * 0.5) * 0.14);
      m.scale.setScalar(Math.max(0.24, 1.12 - i * 0.028));
    });
    this.legs.forEach((m, i) => {
      const j = i < 2 ? 17 : 52,
        sd = i % 2 ? 1 : -1,
        T = c[j - 2]
          .clone()
          .sub(c[j + 2])
          .normalize(),
        V = new Vector3(0, 1, 0).addScaledVector(T, -T.y).normalize();
      m.position.copy(c[j]);
      m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(V, T), V, T));
      m.scale.set(sd * 0.95, 0.95, 0.95);
      m.rotateX(Math.sin(this.t * 3.4 + i * 1.6) * 0.42);
    });
    this.whisk.forEach((w, i) => {
      const sd = i ? 1 : -1,
        base = new Vector3(sd * 1.9, 1, 9.6).applyQuaternion(this.head.quaternion).add(c[0]);
      const back = c[0].clone().sub(c[4]).normalize(),
        rt = new Vector3(1, 0, 0).applyQuaternion(this.head.quaternion);
      for (let j = 0; j <= w.N; j++) {
        const u = j / w.N;
        w.c[j]
          .copy(base)
          .addScaledVector(rt, sd * (Math.sin(u * 2.4) * 6 + Math.sin(this.t * 4 - u * 6) * 1.4 * u))
          .addScaledVector(back, 3 * Math.sin(u * 3) - u * 17);
        w.c[j].y += Math.sin(this.t * 3.4 - u * 7 + i) * 2 * u;
      }
      w.update((u) => 0.34 * (1 - u) + 0.05);
    });
  }
}
let flame: BufferGeometry | undefined;
/** Flat leaf-shaped lick used for manes, fins and beards. Points down +Z. */
const FLAME = () => {
  if (flame) return flame;
  const N = 6;
  const g = new BufferGeometry(),
    P: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = i / N,
      b = (i + 1) / N,
      w = (t: number) => Math.sin(Math.pow(t, 0.7) * Math.PI) * 0.42 * (1 - t * 0.3),
      y = (t: number) => Math.sin(t * 2.6) * 0.16,
      th = (t: number) => 0.13 * Math.sin(t * Math.PI);
    for (const s of [1, -1]) {
      const A = [-w(a), y(a), a],
        B = [w(a), y(a), a],
        M = [0, y(a) + th(a) * s, a],
        A2 = [-w(b), y(b), b],
        B2 = [w(b), y(b), b],
        M2 = [0, y(b) + th(b) * s, b];
      const q = s > 0 ? [A, A2, M, M, A2, M2, M, M2, B, B, M2, B2] : [A, M, A2, M, M2, A2, M, B, M2, B, B2, M2];
      for (const v of q) P.push(...v);
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
  g.computeVertexNormals();
  return (flame = g);
};
export class Whale {
  m: Mesh;
  t = 99;
  private o = new Vector3();
  private dir = 0;
  cool = 4;
  blew = false;
  constructor(mat: Material) {
    const k = new Kit(),
      B = '#2d4a7c';
    k.ball(0, 0, 0, 5.6, 5, 13, B, { id: 0.5 });
    k.ball(0, -1.7, 2.4, 5, 3.9, 10.6, '#e9e2cf', { id: 0.55 });
    for (let i = 0; i < 5; i++)
      k.rod(
        [-3.2 + i * 1.6, -5.2 + Math.abs(i - 2) * 0.35, 9],
        [-3.2 + i * 1.6, -5.35 + Math.abs(i - 2) * 0.35, 0],
        0.17,
        '#a9a9b8',
      );
    k.ball(0, 0.8, -13, 2.4, 2, 6, B, { id: 0.5 });
    for (const s of [-1, 1]) {
      k.ball(s * 3.6, 1.6, -19, 4.2, 0.6, 1.9, B, { ry: s * 0.45, id: 0.5 });
      k.ball(s * 7.2, -2.6, 3, 4.6, 0.55, 1.7, B, { ry: s * 0.5, rz: -s * 0.35 });
      k.ball(s * 4.95, 0.3, 7.4, 0.5, 0.6, 0.5, C.white);
      k.ball(s * 5.2, 0.3, 7.6, 0.3, 0.38, 0.3, C.dark);
    }
    for (let i = 0; i < 9; i++)
      k.ball(Math.sin(i * 2.1) * 3, 4.3 - Math.abs(Math.sin(i * 2.1)) * 1.4, 8 - i * 0.9, 0.42, 0.34, 0.42, '#d9d2bd');
    for (const s of [-1, 1])
      k.tube(curve([s * 5, -1, 8.6], [s * 4.6, -1.6, 10.6], [s * 2.6, -1.7, 12.2], [0, -1.6, 12.9]), 0.16, C.dark);
    this.m = k.mesh(mat);
    this.m.visible = false;
  }
  spawn(x: number, z: number, yaw: number) {
    this.t = 0;
    this.o.set(x, 0, z);
    this.dir = yaw;
    this.m.visible = true;
    this.cool = 34;
    this.blew = false;
  }
  update(dt: number) {
    this.cool -= dt;
    if (this.t > 5.2) {
      this.m.visible = false;
      return;
    }
    this.t += dt;
    const u = this.t / 5.2,
      a = u * Math.PI,
      f = (u - 0.5) * 62;
    this.m.position.set(this.o.x + Math.sin(this.dir) * f, Math.sin(a) * 25 - 11, this.o.z + Math.cos(this.dir) * f);
    this.m.rotation.set(-Math.cos(a) * 0.95, this.dir, Math.sin(a) * 0.5, 'YXZ');
  }
}
/** Cranes that keep the plane company. */
export class Cranes {
  g = new Group();
  birds: { m: Group; l: Mesh; r: Mesh; o: number }[] = [];
  private c = new Vector3(60, 46, 0);
  private a = 0;
  private bored = 0;
  constructor(mat: Material) {
    const b = new Kit();
    b.ball(0, 0, 0, 0.5, 0.45, 1.3, C.white, { id: 0.5 });
    b.rod([0, 0.1, 1.1], [0, 0.5, 2.5], 0.12, C.white, { id: 0.5 });
    b.ball(0, 0.55, 2.7, 0.22, 0.22, 0.32, C.red);
    b.cyl(0, 0.52, 2.9, 0.08, 0.7, C.dark, { rx: 1.57, top: 0.1, seg: 5 });
    b.rod([0, -0.1, -1], [0, -0.1, -2.6], 0.06, C.dark);
    b.ball(0, 0, -1.2, 0.35, 0.2, 0.6, C.dark);
    const w = (s: number) => {
      const k = new Kit();
      k.ball(s * 1.2, 0, 0, 1.25, 0.1, 0.62, C.white, { id: 0.55 });
      k.ball(s * 2.5, 0, -0.2, 0.8, 0.08, 0.5, C.dark, { id: 0.7 });
      return k.mesh(mat).geometry;
    };
    const B = b.mesh(mat).geometry,
      L = w(-1),
      R = w(1);
    for (let i = 0; i < 9; i++) {
      const m = new Group(),
        l = new Mesh(L, mat),
        r = new Mesh(R, mat);
      m.add(new Mesh(B, mat), l, r);
      m.scale.setScalar(1.15);
      this.birds.push({ m, l, r, o: i * 0.7 });
      this.g.add(m);
    }
  }
  update(t: number, dt: number, plane: Vector3, yaw: number, flying: boolean) {
    this.bored =
      this.bored < 0
        ? this.bored + dt
        : flying && this.c.distanceTo(plane) < 170
          ? this.bored + dt
          : Math.max(0, this.bored - dt);
    if (this.bored > 15) this.bored = -45;
    const near = flying && this.bored > 0; // they keep you company for a while, off to the right, then go their own way
    const tx = near ? plane.x + Math.cos(yaw) * -29 + Math.sin(yaw) * 34 : 120 + Math.cos(t * 0.09) * 260,
      tz = near ? plane.z + Math.sin(yaw) * 29 + Math.cos(yaw) * 34 : -40 + Math.sin(t * 0.09) * 260,
      ty = near ? Math.max(14, plane.y + 5) : 48;
    const v = tmp[0].set(tx, ty, tz).sub(this.c),
      L = v.length();
    this.c.addScaledVector(v.normalize(), Math.min(L, (near ? 78 : 24) * dt * clamp(L / 12, 0.2, 1)));
    const want = near && L < 30 ? yaw : Math.atan2(v.x, v.z);
    this.a += Math.atan2(Math.sin(want - this.a), Math.cos(want - this.a)) * damp(3, dt);
    this.birds.forEach((b, i) => {
      const s = i % 2 ? 1 : -1,
        n = Math.ceil(i / 2),
        lx = s * n * 4,
        lz = -n * 3.6;
      b.m.position.set(
        this.c.x + Math.cos(this.a) * lx + Math.sin(this.a) * lz,
        this.c.y + Math.sin(t * 1.3 + b.o) * 0.9,
        this.c.z - Math.sin(this.a) * lx + Math.cos(this.a) * lz,
      );
      b.m.rotation.y = this.a;
      const f = Math.sin(t * 5.4 + b.o) * 0.62 + 0.12;
      b.l.rotation.z = -f;
      b.r.rotation.z = f;
    });
  }
}
/** Lava, sparks, fireworks, splashes and dust share one pool of points. */
export class Sparks {
  pts: Points;
  private n = 3000;
  private i = 0;
  private live = false;
  private p: Float32Array;
  private v: Float32Array;
  private c: Float32Array;
  private l: Float32Array;
  private g: Float32Array;
  constructor() {
    const n = this.n,
      g = new BufferGeometry();
    this.p = new Float32Array(n * 3).fill(-999);
    this.v = new Float32Array(n * 3);
    this.c = new Float32Array(n * 3);
    this.l = new Float32Array(n * 3);
    this.g = new Float32Array(n);
    g.setAttribute('position', new BufferAttribute(this.p, 3));
    g.setAttribute('color', new BufferAttribute(this.c, 3));
    g.setAttribute('life', new BufferAttribute(this.l, 3));
    this.pts = new Points(
      g,
      new ShaderMaterial({
        ...keepAlpha,
        uniforms: { ...U, h: { value: 800 } },
        vertexShader: `attribute vec3 color; attribute vec3 life; varying vec3 c; varying float a; uniform float h; void main(){ c=color; float k=clamp(life.x/max(life.y,.001),0.,1.); a=step(.001,life.x); vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(life.z*sqrt(k)*h/max(1.,-m.z),h*.05); gl_Position=projectionMatrix*m; }`,
        fragmentShader: `varying vec3 c; varying float a; void main(){ if(a<.5||length(gl_PointCoord-.5)>.5) discard; gl_FragColor=vec4(c,1.); }`,
      }),
    );
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 9;
  }
  emit(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: [number, number, number],
    life: number,
    size: number,
    grav = 18,
  ) {
    const i = this.i;
    this.i = (i + 1) % this.n;
    const { p, v, c, l } = this,
      o = i * 3;
    p[o] = x;
    p[o + 1] = y;
    p[o + 2] = z;
    v[o] = vx;
    v[o + 1] = vy;
    v[o + 2] = vz;
    c[o] = color[0];
    c[o + 1] = color[1];
    c[o + 2] = color[2];
    l[o] = l[o + 1] = life;
    l[o + 2] = size;
    this.g[i] = grav;
    this.live = true;
  }
  burst(p: Vector3, n: number, sp: number, color: [number, number, number], life = 1.4, size = 1.2, grav = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        u = Math.random() * 2 - 1,
        s = Math.sqrt(1 - u * u),
        k = sp * (0.8 + Math.random() * 0.2);
      this.emit(
        p.x,
        p.y,
        p.z,
        Math.cos(a) * s * k,
        u * k,
        Math.sin(a) * s * k,
        color,
        life * (0.7 + Math.random() * 0.4),
        size,
        grav,
      );
    }
  }
  splash(x: number, z: number, n: number, pow: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        k = Math.random() * pow * 0.5;
      this.emit(
        x + Math.cos(a) * 2,
        0.4,
        z + Math.sin(a) * 2,
        Math.cos(a) * k,
        pow * (0.4 + Math.random() * 0.7),
        Math.sin(a) * k,
        [0.97, 0.93, 0.82],
        1.3,
        0.8 + (pow / 30) * (0.6 + Math.random()),
        24,
      );
    }
  }
  update(dt: number) {
    this.pts.visible = this.live;
    if (!this.live) return; // nothing in the air: nothing to move, send or draw
    const { p, v, l, g, n } = this,
      drag = 1 - 0.5 * dt;
    let live = false;
    for (let i = 0, o = 0; i < n; i++, o += 3) {
      if (l[o] <= 0) continue;
      live = true;
      l[o] -= dt;
      v[o + 1] -= g[i] * dt;
      p[o] += (v[o] *= drag) * dt;
      p[o + 1] += (v[o + 1] *= drag) * dt;
      p[o + 2] += (v[o + 2] *= drag) * dt;
    }
    this.live = live;
    const a = this.pts.geometry.attributes;
    a.position.needsUpdate = a.life.needsUpdate = a.color.needsUpdate = true;
  }
}
export class Volcano {
  smoke: InstancedMesh;
  private s: { t: number; x: number; z: number; r: number }[] = [];
  erupt = 0;
  next = 26;
  lava: Mesh;
  private m = new Matrix4();
  private q = new Quaternion();
  constructor(mat: Material, puff: Material) {
    const k = new Kit();
    k.ball(0, 0, 0, 1, 0.86, 1, '#cfc2cc', { id: 0.985 });
    this.smoke = new InstancedMesh(k.mesh(puff).geometry, puff, 22);
    this.smoke.frustumCulled = false;
    const r = rng(4);
    for (let i = 0; i < 22; i++) this.s.push({ t: i / 22, x: r() - 0.5, z: r() - 0.5, r: 0.7 + r() * 0.6 });
    const l = new Kit();
    l.cyl(0, 78, 0, 19, 2, '#ff7a2a', { seg: 18, glow: 1, id: 0.6 });
    for (const a of [0.6, 2.4, 4.3]) {
      const p: [number, number, number][] = [];
      for (let i = 0; i < 7; i++) {
        const d = 20 + i * 14,
          aa = a + Math.sin(i * 1.4) * 0.1,
          qq = 1 - d / 130;
        p.push([
          Math.sin(aa) * d,
          3 + 108 * Math.pow(Math.max(0, qq), 1.45) * (1 - smooth(0.8, 0.94, qq) * 0.32) + 3.2,
          Math.cos(aa) * d,
        ]);
      }
      l.tube(curve(...p), 3.1, '#ff7a2a', { glow: 1, seg: 30, id: 0.6 });
      l.tube(curve(...p.map(([x, y, z]) => [x, y + 1.7, z] as [number, number, number])), 1.9, '#ffc04d', {
        glow: 1,
        seg: 30,
        id: 0.6,
      });
    }
    this.lava = l.mesh(mat);
    this.lava.position.set(VOLCANO.x, 0, VOLCANO.z);
  }
  update(t: number, dt: number, sp: Sparks) {
    this.next -= dt;
    let started = false;
    if (this.next < 0) {
      this.next = 48;
      this.erupt = 7;
      started = true;
    }
    this.erupt = Math.max(0, this.erupt - dt);
    const E = Math.min(1, this.erupt);
    this.s.forEach((s, i) => {
      s.t += dt * (0.045 + E * 0.12);
      if (s.t > 1) s.t -= 1;
      const k = s.t,
        r = (6 + k * 30) * s.r * (1 + E * 0.5) * smooth(0, 0.08, k) * (1 - smooth(0.82, 1, k));
      this.m.compose(
        tmp[0].set(VOLCANO.x + s.x * 24 + k * k * 95 + Math.sin(t * 0.3 + i) * 4, 84 + k * 150, VOLCANO.z + s.z * 24 + k * 22),
        this.q,
        tmp[1].set(r, r, r),
      );
      this.smoke.setMatrixAt(i, this.m);
    });
    this.smoke.instanceMatrix.needsUpdate = true;
    if (this.erupt > 0)
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * 6.28,
          k = 8 + Math.random() * 24;
        sp.emit(
          VOLCANO.x + Math.cos(a) * 8,
          82,
          VOLCANO.z + Math.sin(a) * 8,
          Math.cos(a) * k,
          46 + Math.random() * 44,
          Math.sin(a) * k,
          Math.random() > 0.4 ? [1, 0.3, 0.06] : [1, 0.62, 0.14],
          4.5,
          2.6 + Math.random() * 3.4,
          26,
        );
      }
    return started;
  }
}
/** Hoop at sea beside the school; fly through it. */
export const HOOP = { x: -300, y: 40, z: -120, r: 15, yaw: 0.9 };
export function hoop() {
  const k = new Kit();
  k.at(HOOP.x, 0, HOOP.z, HOOP.yaw, () => {
    k.ring(0, HOOP.y, 0, HOOP.r, 1.1, C.orange, { glow: 0.5 });
    for (const s of [-1, 1]) {
      k.cyl(s * (HOOP.r + 1.6), -8, 0, 1.2, HOOP.y + 9, C.white, { seg: 10 });
      for (let i = 0; i < 4; i++) k.cyl(s * (HOOP.r + 1.6), 4 + i * 10, 0, 1.28, 4, C.red, { seg: 10 });
      k.rod([s * (HOOP.r + 1.6), HOOP.y, 0], [s * HOOP.r, HOOP.y, 0], 0.8, C.dark);
    }
    k.box(0, HOOP.y + HOOP.r + 0.6, 0, 30, 14, 1.2, C.white);
    k.box(0, HOOP.y + HOOP.r + 2.4, 0.5, 11, 7, 0.6, C.orange);
    k.box(0, HOOP.y + HOOP.r + 3.4, 0.7, 9, 5, 0.6, C.white);
    for (const s of [-1, 1]) k.rod([s * (HOOP.r + 1.6), HOOP.y, 0], [s * 13, HOOP.y + HOOP.r + 1, 0], 0.7, C.white);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      k.rod(
        [Math.cos(a) * HOOP.r, HOOP.y + Math.sin(a) * HOOP.r, 0],
        [Math.cos(a + 0.2) * HOOP.r * 0.82, HOOP.y + Math.sin(a + 0.2) * HOOP.r * 0.82, -10],
        0.2,
        C.white,
        { sway: 0.1 },
      );
      k.rod(
        [Math.cos(a) * HOOP.r, HOOP.y + Math.sin(a) * HOOP.r, 0],
        [Math.cos(a - 0.2) * HOOP.r * 0.82, HOOP.y + Math.sin(a - 0.2) * HOOP.r * 0.82, -10],
        0.2,
        C.white,
        { sway: 0.1 },
      );
    }
  });
  return k;
}
export function ferris(mat: Material) {
  const w = new Group(),
    k = new Kit(),
    N = 12;
  for (const z of [-1.6, 1.6]) {
    k.ring(0, 0, z, 17, 0.42, C.white);
    k.ring(0, 0, z, 11, 0.24, C.orange);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283;
      k.rod([0, 0, z], [Math.cos(a) * 17, Math.sin(a) * 17, z], 0.18, C.white, { id: 0.3 });
      k.ball(Math.cos(a + 0.26) * 17, Math.sin(a + 0.26) * 17, z * 1.3, 0.5, 0.5, 0.5, C.glow, { glow: 1 });
    }
  }
  k.cyl(0, -2.6, 0, 1.6, 5.2, C.orange, { rx: 1.57, seg: 14 });
  const wheel = k.mesh(mat);
  w.add(wheel);
  const cars: Mesh[] = [],
    cs = [C.orange, C.teal, C.pink, C.ochre, C.indigo, C.red];
  for (let i = 0; i < N; i++) {
    const c = new Kit();
    c.box(0, -3.4, 0, 2.6, 1.3, 2.4, cs[i % 6]);
    c.box(0, -2.1, 0, 2.3, 1.1, 2.1, C.glow, { glow: 0.8 });
    c.roof(0, -1.1, 0, 3.2, 0.9, 3, cs[i % 6], { hip: true });
    const m = c.mesh(mat);
    cars.push(m);
    w.add(m);
  }
  const [x, z] = toWorld(byId.products, 0, -46);
  w.position.set(x, 27, z);
  w.rotation.y = byId.products.rot;
  return {
    g: w,
    update(t: number) {
      wheel.rotation.z = t * 0.12;
      cars.forEach((c, i) => {
        const a = t * 0.12 + (i / N) * 6.283;
        c.position.set(Math.cos(a) * 17, Math.sin(a) * 17, 0);
      });
    },
  };
}
export function beam() {
  const g = new ConeGeometry(15, 170, 24, 1, true).translate(0, -85, 0).rotateX(-Math.PI / 2);
  const m = new Mesh(
    g,
    new ShaderMaterial({
      ...keepAlpha,
      side: 2,
      uniforms: U,
      vertexShader: `varying float z; void main(){ z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying float z; uniform float uNight; void main(){ gl_FragColor=vec4(1.,.86,.55,(1.-abs(z)/170.)*.2*smoothstep(.1,.8,uNight)); }`,
    }),
  );
  m.renderOrder = 8;
  return m;
}
