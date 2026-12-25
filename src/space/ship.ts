import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import { clamp, damp, lerp } from '../core/math';
import { livery } from '../flight/livery';
import { GLOW, NOISE } from '../world/fx';
import { Kit } from '../world/kit';
import { keepAlpha } from '../world/nature';
import { C } from '../world/props';
import { U } from '../world/time';

export type PartId = 'A' | 'B' | 'T';
type Part = { m: Group; from: Vector3; on: boolean; t: number; wait: number };
type Junk = { m: Group; v: Vector3; w: Vector3; t: number };
/** A flat plate cut from an outline (x, z), thicker at the root than at the tip. */
function plate(pts: [number, number][], y: (x: number) => [number, number]) {
  const v: number[] = [],
    n = pts.length,
    area = pts.reduce((a, [x, z], i) => {
      const [X, Z] = pts[(i + 1) % n];
      return a + x * Z - X * z;
    }, 0),
    P = area < 0 ? pts : [...pts].reverse(),
    up = P.map(([x, z]) => [x, y(x)[1], z]),
    dn = P.map(([x, z]) => [x, y(x)[0], z]);
  for (let i = 1; i < n - 1; i++) v.push(...up[0], ...up[i], ...up[i + 1], ...dn[0], ...dn[i + 1], ...dn[i]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    v.push(...up[i], ...dn[i], ...dn[j], ...up[i], ...dn[j], ...up[j]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return g;
}
const ease = (t: number) => {
  const u = t - 1;
  return 1 + 2.4 * u * u * u + 1.4 * u * u;
};

/** What the biplane turns into. Nose down +Z, feet at y = 0. It comes apart where it gets hit. */
export class Ship {
  g = new Group();
  parts: Record<PartId, Part>;
  junk: Junk[] = [];
  private jets: { m: Mesh; u: ShaderMaterial['uniforms']; p?: PartId }[] = [];
  private legs = new Group();
  private down = 0;
  core = new Group();
  private born = 1;
  constructor(ink: Material) {
    const O = C.orange,
      W: string = C.white,
      coat = (m: Mesh) => (livery.add(m), m),
      D = '#2b3052',
      M = '#8f96b3',
      k = new Kit(),
      id = 0.52;
    k.lathe(
      'hull',
      [
        [0.7, 0],
        [1.2, 0.35],
        [1.46, 1.8],
        [1.56, 4.4],
        [1.5, 6.6],
        [1.24, 8.8],
        [0.86, 10.4],
        [0.52, 11.5],
      ],
      0,
      2.1,
      -5.4,
      1,
      W,
      { rx: Math.PI / 2, id },
    );
    k.lathe(
      'beak',
      [
        [0.56, 0],
        [0.4, 0.6],
        [0.16, 1.3],
        [0.01, 1.7],
      ],
      0,
      2.1,
      6,
      1,
      O,
      { rx: Math.PI / 2, id: 0.7 },
    );
    for (const [z, r] of [
      [-3.9, 1.5],
      [1.6, 1.53],
    ])
      k.ring(0, 2.1, z, r, 0.09, O, { id: 0.68 });
    k.box(0, 0.62, -1.4, 1.5, 0.6, 5.6, D, { id: 0.3 });
    for (const s of [-1, 1]) {
      k.box(s * 1.28, 1.72, 2.3, 0.62, 0.72, 2.5, D, { id: 0.34 });
      k.box(s * 1.3, 1.82, 3.54, 0.5, 0.5, 0.1, '#0f1330', { id: 0.2 });
      k.rod([s * 0.34, 1.62, 6.3], [s * 0.34, 1.62, 8.2], 0.06, D);
      k.ball(s * 1.42, 2.55, -0.4, 0.12, 0.12, 0.3, C.glow, { glow: 1 });
    }
    k.lathe(
      'bell',
      [
        [0.62, 0],
        [0.8, -0.5],
        [1.08, -1.25],
        [1, -1.25],
        [0.6, -0.3],
        [0.01, -0.25],
      ],
      0,
      2.1,
      -5.3,
      1,
      M,
      { rx: Math.PI / 2, id: 0.36 },
    );
    k.cyl(0, 2.1, -5.5, 0.62, 0.05, '#bfe9ff', { rx: Math.PI / 2, glow: 1 });
    // cockpit, with the same pilot in it
    k.ball(0, 3.32, 2.1, 0.94, 0.3, 1.9, D, { id: 0.25 });
    k.cyl(0, 3.1, 1.7, 0.42, 0.6, C.indigo, { top: 0.7 });
    k.ball(0, 3.98, 1.75, 0.44, 0.47, 0.44, '#c98554');
    k.ball(0, 4.12, 1.68, 0.48, 0.42, 0.48, '#6b4630');
    k.box(0, 4, 2.12, 0.66, 0.22, 0.16, C.glow, { glow: 0.2 });
    k.ring(0, 3.58, 1.75, 0.36, 0.14, O, { rx: Math.PI / 2 });
    this.core.add(coat(k.mesh(ink)));
    const glass = new Mesh(
      new SphereGeometry(1, 28, 18).scale(1.02, 1.12, 2.15).translate(0, 3.42, 1.9),
      new ShaderMaterial({
        ...keepAlpha,
        vertexShader: `varying vec3 N,V; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); N=normalize(normalMatrix*normal); V=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
        fragmentShader: `varying vec3 N,V; void main(){ vec3 n=normalize(N); float f=pow(1.-max(0.,dot(n,normalize(V))),2.2); float g=smoothstep(.90,.95,dot(n,normalize(vec3(-.35,.75,.5)))); gl_FragColor=vec4(mix(vec3(.45,.75,.95),vec3(1.),g),clamp(.13+f*.62+g*.75,0.,1.)); }`,
      }),
    );
    glass.renderOrder = 6;
    this.core.add(glass);
    this.g.add(this.core);
    const part = (f: (k: Kit) => void, from: Vector3): Part => {
      const q = new Kit(),
        m = new Group();
      f(q);
      m.add(coat(q.mesh(ink)));
      this.g.add(m);
      return { m, from, on: true, t: 1, wait: 0 };
    };
    const side = (s: number) =>
      part(
        (q) => {
          const w = (p: [number, number][], a: number, b: number, c: string, o: number) =>
            q.add(
              plate(
                p.map(([x, z]) => [x * s, z]),
                (x) => {
                  const e = clamp((Math.abs(x) - 1.2) / 5.4);
                  return [1.75 - lerp(a, 0.07, e) + e * 0.25, 1.75 + lerp(b, 0.07, e) + e * 0.25];
                },
              ),
              0,
              0,
              0,
              1,
              1,
              1,
              c,
              { id: o },
            );
          w(
            [
              [1.2, 3.1],
              [6.9, -2.7],
              [6.9, -4.5],
              [1.2, -3.7],
            ],
            0.24,
            0.24,
            O,
            0.62,
          );
          w(
            [
              [2.5, 1.3],
              [3.4, 0.4],
              [3.4, -3.8],
              [2.5, -3.75],
            ],
            0.27,
            0.27,
            W,
            0.8,
          );
          q.lathe(
            'pod',
            [
              [0.5, 0],
              [0.78, 0.4],
              [0.84, 2.6],
              [0.78, 4.7],
              [0.62, 5.6],
              [0.42, 5.75],
              [0.36, 5.3],
              [0.01, 5.2],
            ],
            s * 4.5,
            1.7,
            -4.4,
            1,
            W,
            { rx: Math.PI / 2, id: 0.56 },
          );
          q.ring(s * 4.5, 1.7, 0.9, 0.66, 0.1, O, { id: 0.7 });
          q.ring(s * 4.5, 1.7, -2.9, 0.83, 0.07, D, { id: 0.3 });
          q.lathe(
            'pbell',
            [
              [0.46, 0],
              [0.6, -0.4],
              [0.74, -0.85],
              [0.68, -0.85],
              [0.4, -0.2],
              [0.01, -0.15],
            ],
            s * 4.5,
            1.7,
            -4.35,
            1,
            M,
            { rx: Math.PI / 2, id: 0.36 },
          );
          q.cyl(s * 4.5, 1.7, -4.5, 0.42, 0.05, '#bfe9ff', { rx: Math.PI / 2, glow: 1 });
          q.tilt(s * 6.9, 1.95, -3.5, 0, 0, -s * 0.22, () =>
            q.add(
              plate(
                [
                  [0, 1.1],
                  [2.1, -0.6],
                  [2.1, -1.6],
                  [0, -1.2],
                ],
                () => [-0.09, 0.09],
              ),
              0,
              0,
              0,
              1,
              1,
              1,
              W,
              { rz: Math.PI / 2, id: 0.82 },
            ),
          );
          q.ball(s * 6.9, 2, -2.3, 0.15, 0.15, 0.4, s > 0 ? '#ff5a3c' : '#7fe0a0', { glow: 1 });
        },
        new Vector3(s * 26, 6, -10),
      );
    this.parts = {
      A: side(1),
      B: side(-1),
      T: part(
        (q) => {
          for (const s of [-1, 1])
            q.tilt(s * 0.7, 3.2, -3.4, 0, 0, -s * 0.46, () => {
              q.add(
                plate(
                  [
                    [0, 2],
                    [2.9, -1],
                    [2.9, -2.3],
                    [0, -1.5],
                  ],
                  () => [-0.11, 0.11],
                ),
                0,
                0,
                0,
                1,
                1,
                1,
                O,
                { rz: Math.PI / 2, id: 0.62 },
              );
              q.add(
                plate(
                  [
                    [1.9, 0],
                    [2.9, -1],
                    [2.9, -2.3],
                    [1.9, -1.95],
                  ],
                  () => [-0.14, 0.14],
                ),
                0,
                0,
                0,
                1,
                1,
                1,
                W,
                { rz: Math.PI / 2, id: 0.8 },
              );
            });
          q.box(0, 3.4, -2.6, 0.7, 0.55, 3.4, D, { id: 0.3 });
        },
        new Vector3(0, 24, -14),
      ),
    };
    const L = new Kit();
    for (const [x, z] of [
      [0, 4.1],
      [2.1, -2.4],
      [-2.1, -2.4],
    ]) {
      L.rod([x * 0.5, 1.3, z * 0.85], [x, 0.16, z], 0.13, M);
      L.cyl(x, 0, z, 0.52, 0.16, D, { seg: 12 });
    }
    this.legs.add(coat(L.mesh(ink)));
    this.g.add(this.legs);
    const jet = (x: number, y: number, z: number, r: number, l: number, p?: PartId) => {
      const u = { uTime: U.uTime, k: { value: 0 }, c: { value: r } },
        m = new Mesh(
          new ConeGeometry(r, l, 18, 8, true).rotateX(-Math.PI / 2).translate(0, 0, -l / 2),
          new ShaderMaterial({
            ...GLOW,
            side: DoubleSide,
            uniforms: u,
            vertexShader: `varying float z; varying vec3 N,V,P; uniform float k; void main(){ z=uv.y; vec3 p=position; p.z*=.25+k; P=p; vec4 m=modelViewMatrix*vec4(p,1.); N=normalize(normalMatrix*normal); V=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
            fragmentShader: `varying float z; varying vec3 N,V,P; uniform float uTime,k,c; ${NOISE} void main(){ float e=pow(abs(dot(normalize(N),normalize(V))),1.6); float n=n3(vec3(P.xy*3.,P.z*1.2+uTime*26.)); float a=pow(1.-z,1.5)*(.55+.6*n)*e*(.35+k); gl_FragColor=vec4(mix(vec3(.16,.42,1.),vec3(.85,.97,1.),pow(1.-z,3.))*a*2.4,0.); }`,
          }),
        );
      m.position.set(x, y, z);
      m.renderOrder = 7;
      (p ? this.parts[p].m : this.core).add(m);
      this.jets.push({ m, u, p });
    };
    jet(0, 2.1, -6.3, 0.95, 9);
    jet(4.5, 1.7, -5, 0.64, 7, 'A');
    jet(-4.5, 1.7, -5, 0.64, 7, 'B');
    this.g.traverse((o: Object3D) => {
      o.castShadow = o.receiveShadow = false;
      o.frustumCulled = false;
    });
  }
  get lost() {
    return (['A', 'B', 'T'] as PartId[]).filter((p) => !this.parts[p].on);
  }
  /** Panels fly in from all sides and lock on. */
  assemble() {
    this.born = 0;
    (['A', 'B', 'T'] as PartId[]).forEach((p, i) => {
      const q = this.parts[p];
      q.on = true;
      q.t = 0;
      q.wait = 0.25 + i * 0.2;
    });
  }
  repair() {
    let i = 0;
    for (const p of this.lost) {
      const q = this.parts[p];
      q.on = true;
      q.t = 0;
      q.wait = i++ * 0.25;
    }
    return i;
  }
  whole() {
    for (const j of this.junk) j.m.removeFromParent();
    this.junk = [];
    for (const p of ['A', 'B', 'T'] as PartId[]) {
      const q = this.parts[p];
      q.on = true;
      q.t = 1;
      q.wait = 0;
    }
    this.born = 1;
  }
  /** Tear a piece off and leave it tumbling behind. */
  tear(want: PartId, into: Object3D, vel: Vector3) {
    const o: PartId[] = [want, want === 'A' ? 'B' : 'A', 'T'],
      id = o.find((p) => this.parts[p].on);
    if (!id) return null;
    const q = this.parts[id];
    q.on = false;
    q.m.visible = true;
    this.g.updateWorldMatrix(true, true);
    const m = q.m.clone(true);
    q.m.matrixWorld.decompose(m.position, m.quaternion, m.scale);
    m.traverse((c) => {
      if (c.renderOrder === 7) c.visible = false;
    });
    into.add(m);
    q.m.visible = false;
    const s = id === 'A' ? 1 : id === 'B' ? -1 : 0;
    this.junk.push({
      m,
      v: vel
        .clone()
        .multiplyScalar(0.55)
        .add(new Vector3(s * 9, 5, 0).applyQuaternion(m.quaternion)),
      w: new Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, (s || 1) * 3),
      t: 0,
    });
    return id;
  }
  update(dt: number, o: { power: number; land: boolean }, trail?: (p: Vector3) => void) {
    this.born = Math.min(1, this.born + dt / 0.5);
    const b = ease(this.born);
    this.core.scale.setScalar(Math.max(0.001, b));
    for (const p of ['A', 'B', 'T'] as PartId[]) {
      const q = this.parts[p];
      if (!q.on) continue;
      if (q.wait > 0) {
        q.wait -= dt;
        q.m.visible = false;
        continue;
      }
      q.t = Math.min(1, q.t + dt / 0.55);
      const e = ease(q.t);
      q.m.visible = true;
      q.m.position.copy(q.from).multiplyScalar(1 - e);
      q.m.rotation.set((1 - q.t) * 2.4, (1 - q.t) * 1.6, (1 - q.t) * 3);
    }
    this.down = lerp(this.down, o.land ? 1 : 0, damp(5, dt));
    this.legs.visible = this.down > 0.02;
    this.legs.scale.y = 1;
    this.legs.position.y = (1 - this.down) * 1.5;
    for (const j of this.jets) {
      j.u.k.value = lerp(j.u.k.value as number, o.power, damp(7, dt));
      j.m.visible = this.born >= 1 && (!j.p || this.parts[j.p].t >= 1);
    }
    for (const j of [...this.junk]) {
      j.t += dt;
      j.m.position.addScaledVector(j.v, dt);
      j.m.rotateX(j.w.x * dt);
      j.m.rotateY(j.w.y * dt);
      j.m.rotateZ(j.w.z * dt);
      if (j.t < 2.4 && Math.random() < 0.6) trail?.(j.m.position);
      if (j.t > 6) j.m.scale.multiplyScalar(Math.max(0.01, 1 - dt * 3));
      if (j.t > 7.5) {
        j.m.removeFromParent();
        this.junk.splice(this.junk.indexOf(j), 1);
      }
    }
  }
}
