import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, Mesh, ShaderMaterial, Vector3, type Material } from 'three';
import { livery } from './livery';
import { Kit } from '../world/kit';
import { keepAlpha } from '../world/nature';
import { C } from '../world/props';
import { planeTrim, santaHat } from '../world/xmas';
import type { Signs } from '../world/signs';
import { U } from '../world/time';

/** Nose points down +Z, wheels rest at y = 0. */
export class PlaneModel {
  g = new Group();
  body = new Group();
  prop: Mesh;
  disc: Mesh;
  ailL: Mesh;
  ailR: Mesh;
  elev: Mesh;
  rud: Mesh;
  wheels: Mesh[] = [];
  tips = [new Vector3(-5.4, 2.55, 0.6), new Vector3(5.4, 2.55, 0.6)];
  constructor(mat: Material, signMat: Material, signs: Signs) {
    this.g.add(this.body);
    const O = C.orange,
      W = C.white,
      k = new Kit(),
      id = 0.5;
    k.lathe(
      'fus',
      [
        [0.02, 0],
        [0.34, 0.1],
        [0.62, 1.5],
        [0.98, 3.4],
        [1.2, 5.2],
        [1.22, 6.5],
        [1.05, 7.5],
        [0.02, 7.6],
      ],
      0,
      1.95,
      -4.3,
      1,
      O,
      { rx: Math.PI / 2, id },
    );
    k.lathe(
      'cowl',
      [
        [1.24, 0],
        [1.3, 0.5],
        [1.22, 1.15],
        [0.86, 1.4],
        [0.02, 1.4],
      ],
      0,
      1.95,
      2.35,
      1,
      W,
      { rx: Math.PI / 2 },
    );
    k.lathe(
      'spin',
      [
        [0.42, 0],
        [0.34, 0.4],
        [0.02, 0.78],
      ],
      0,
      1.95,
      3.75,
      1,
      O,
      { rx: Math.PI / 2 },
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      k.cyl(Math.cos(a) * 1.24, 1.95 + Math.sin(a) * 1.24, 2.3, 0.13, 0.7, C.dark, { rx: Math.PI / 2, seg: 6, id: 0.3 });
    }
    k.box(0, 1.45, 0.75, 9.6, 0.3, 2.1, O, { id: 0.62 });
    for (const s of [-1, 1]) {
      k.cyl(s * 4.8, 1.45, 0.75, 1.05, 0.3, O, { seg: 20, id: 0.62 });
      k.box(s * 3.5, 1.44, 0.75, 0.8, 0.33, 2.12, W, { id: 0.7 });
      k.cyl(s * 3.5, 0.75, 1.1, 0.07, 0.8, C.dark);
    }
    // upper wing on struts
    k.box(0, 3.72, 1, 8.6, 0.26, 1.8, W, { id: 0.8 });
    for (const s of [-1, 1]) {
      k.cyl(s * 4.3, 3.72, 1, 0.9, 0.26, O, { seg: 20, id: 0.75 });
      for (const z of [0.35, 1.55]) k.rod([s * 3.1, 1.7, z], [s * 2.9, 3.75, z], 0.075, C.wood, { id: 0.3 });
      k.rod([s * 0.65, 2.7, 1.3], [s * 0.9, 3.75, 1.3], 0.07, C.wood, { id: 0.3 });
      k.rod([s * 3.1, 1.7, 0.95], [s * 0.9, 3.75, 0.95], 0.03, C.dark, { id: 0.2 });
    }
    k.box(0, 2.1, -3.7, 0.18, 1.7, 1, O, { rx: -0.2 });
    k.box(0, 2, -3.75, 3.6, 0.16, 0.95, W, { id: 0.7 });
    for (const s of [-1, 1]) {
      k.rod([s * 0.75, 1.1, 1.5], [s * 1.35, 0.5, 1.7], 0.11, C.dark, { id: 0.3 });
      k.ball(s * 1.42, 0.62, 1.68, 0.3, 0.48, 0.72, O);
    }
    k.rod([0, 1.4, -3.6], [0, 0.35, -3.9], 0.08, C.dark);
    // cockpit and pilot, scarf included
    k.ball(0, 2.86, -0.5, 0.82, 0.38, 1.15, C.dark, { id: 0.25 });
    k.box(0, 2.95, 0.55, 1.1, 0.55, 0.08, C.sky, { rx: -0.4, glow: 0.3 });
    k.cyl(0, 2.7, -0.55, 0.5, 0.7, C.indigo, { top: 0.7 });
    k.ball(0, 3.62, -0.5, 0.52, 0.55, 0.52, '#c98554');
    k.ball(0, 3.78, -0.58, 0.57, 0.5, 0.57, '#6b4630');
    k.box(0, 3.66, -0.06, 0.78, 0.26, 0.2, C.glow, { glow: 0.2 });
    k.ring(0, 3.15, -0.5, 0.42, 0.15, W, { rx: Math.PI / 2 });
    for (let i = 0; i < 5; i++)
      k.ball(0.1, 3.15 - i * 0.03, -1.1 - i * 0.42, 0.15, 0.17, 0.3, i % 2 ? O : W, { sway: 0.2 + i * 0.35, id: 0.85 });
    const m = k.mesh(mat);
    livery.add(m);
    this.body.add(m);
    const sg = new Kit(),
      P = signs.text('P', { bg: W, fg: C.indigo, border: W, w: 96, h: 96 });
    for (const s of [-1, 1]) sg.sign(P, s * 0.12, 3.05, -4, 0.8, 0.8, { ry: (s * Math.PI) / 2 });
    const nm = signs.text('PRODHOSH', { bg: W, fg: C.indigo, border: W, w: 384, h: 96 });
    sg.sign(nm, 0, 3.99, 1, 5.4, 1.35, { rx: -Math.PI / 2, ry: Math.PI });
    this.body.add(sg.signs(signMat));
    const part = (f: (k: Kit) => void, x: number, y: number, z: number, coat = true) => {
      const q = new Kit();
      f(q);
      const M = q.mesh(mat);
      if (coat) livery.add(M);
      M.position.set(x, y, z);
      this.body.add(M);
      return M;
    };
    this.santa = part(
      (q) => {
        santaHat(q, 0, 3.74, -0.56, 0.92);
        planeTrim(q);
      },
      0,
      0,
      0,
      false,
    );
    this.santa.visible = false;
    this.prop = part(
      (q) => {
        for (const s of [0, 1, 2])
          q.tilt(0, 0, 0, 0, 0, (s / 3) * 6.283, () => {
            q.ball(0, 0.95, 0, 0.2, 0.92, 0.08, C.wood);
            q.ball(0, 1.66, 0, 0.16, 0.22, 0.09, C.ochre);
          });
      },
      0,
      1.95,
      4.05,
    );
    this.disc = part((q) => q.cyl(0, 0, 0, 1.86, 0.02, C.white, { rx: Math.PI / 2, seg: 28 }), 0, 1.95, 4.05);
    this.disc.material = new ShaderMaterial({
      ...keepAlpha,
      side: 2,
      uniforms: { ...U, k: { value: 0 } },
      vertexShader: `varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 q; uniform float k,uTime; void main(){ float r=length(q); float a=atan(q.y,q.x); float s=smoothstep(.2,.9,sin(a*3.-uTime*13.)); gl_FragColor=vec4(1.,.95,.84,k*(.1+.26*s)*step(r,1.86)+k*.4*step(1.7,r)*step(r,1.82)); }`,
    });
    this.disc.castShadow = false;
    const ail = (s: number) => part((q) => q.box(0, -0.09, -0.3, 2.6, 0.18, 0.6, W, { id: 0.9 }), s * 3.4, 1.6, -0.3);
    this.ailL = ail(-1);
    this.ailR = ail(1);
    this.elev = part((q) => q.box(0, -0.07, -0.35, 3.4, 0.14, 0.7, O, { id: 0.9 }), 0, 2.08, -4.2);
    this.rud = part((q) => q.box(0, -0.8, -0.35, 0.15, 1.6, 0.75, W, { id: 0.9 }), 0, 3, -4.35);
    for (const s of [-1, 1])
      this.wheels.push(
        part(
          (q) => {
            q.cyl(0, -0.16, 0, 0.44, 0.32, C.dark, { seg: 14 });
            q.cyl(0, -0.18, 0, 0.2, 0.36, C.ochre, { seg: 10 });
          },
          s * 1.42,
          0.44,
          1.7,
        ),
      );
    this.wheels.forEach((w) => {
      w.rotation.order = 'YXZ';
      w.rotation.z = Math.PI / 2;
    });
  }
  private santa!: Mesh;
  /** Hat, wreath, lights and presents at Christmas. */
  dress(x: boolean) {
    this.santa.visible = x;
  }
  spin = 0;
  roll = 0;
  update(dt: number, o: { throttle: number; speed: number; turn: number; pitch: number; ground: boolean }) {
    this.spin += dt * (4 + o.throttle * 34);
    this.prop.rotation.z = this.spin;
    (this.disc.material as ShaderMaterial).uniforms.k.value = Math.min(1, 0.2 + o.throttle * 1.2);
    this.prop.visible = o.throttle < 0.75;
    this.ailL.rotation.x = -o.turn * 0.5;
    this.ailR.rotation.x = o.turn * 0.5;
    this.elev.rotation.x = -o.pitch * 0.55;
    this.rud.rotation.y = -o.turn * 0.4;
    if (o.ground) this.roll += (o.speed * dt) / 0.44;
    this.wheels.forEach((w) => (w.rotation.x = this.roll));
  }
}
/** Ribbon left by a wingtip: a brush stroke across the sky. */
export class Ribbon {
  mesh: Mesh;
  private N = 70;
  private pts: Vector3[] = [];
  private a: number[] = [];
  private p: Float32Array;
  private al: Float32Array;
  private acc = 0;
  private d = new Vector3();
  private s = new Vector3();
  constructor(
    color: [number, number, number],
    private w = 0.16,
  ) {
    const g = new BufferGeometry(),
      ind: number[] = [];
    this.p = new Float32Array(this.N * 6);
    this.al = new Float32Array(this.N * 2);
    g.setAttribute('position', new BufferAttribute(this.p, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('a', new BufferAttribute(this.al, 1).setUsage(DynamicDrawUsage));
    for (let i = 0; i < this.N - 1; i++) {
      const k = i * 2;
      ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    g.setIndex(ind);
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        ...keepAlpha,
        side: 2,
        uniforms: { c: { value: new Vector3(...color) } },
        vertexShader: `attribute float a; varying float v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying float v; uniform vec3 c; void main(){ gl_FragColor=vec4(c,v); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }
  update(dt: number, at: Vector3, on: number, cam: Vector3) {
    this.acc += dt;
    if (!this.pts.length || this.acc > 0.024) {
      this.acc = 0;
      // the oldest point becomes the newest
      const full = this.pts.length >= this.N,
        p = full ? this.pts.pop()! : new Vector3();
      if (full) this.a.pop();
      this.pts.unshift(p.copy(at));
      this.a.unshift(on);
    } else {
      this.pts[0].copy(at);
      this.a[0] = on;
    }
    this.mesh.visible = this.a.some((v) => v > 0.004);
    if (!this.mesh.visible) return;
    const { d, s } = this;
    for (let i = 0; i < this.N; i++) {
      const j = Math.min(i, this.pts.length - 1),
        q = this.pts[j],
        n = this.pts[Math.min(j + 1, this.pts.length - 1)];
      d.copy(q).sub(n);
      s.copy(cam).sub(q).cross(d);
      if (s.lengthSq() > 1e-8) s.normalize();
      const u = i / (this.N - 1),
        far = cam.distanceTo(q),
        w = Math.min(this.w * (0.4 + Math.sin(u * 3.14) * 1.2) * (1 - u), far * 0.0045);
      const o = i * 6,
        P = this.p;
      P[o] = q.x + s.x * w;
      P[o + 1] = q.y + s.y * w;
      P[o + 2] = q.z + s.z * w;
      P[o + 3] = q.x - s.x * w;
      P[o + 4] = q.y - s.y * w;
      P[o + 5] = q.z - s.z * w;
      const al = d.lengthSq() > 144 ? 0 : this.a[j] * Math.pow(1 - u, 1.2) * Math.min(1, Math.max(0, (far - 6) / 8));
      this.al[i * 2] = this.al[i * 2 + 1] = al;
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.a.needsUpdate = true;
  }
}
