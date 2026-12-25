import { Color, Group, Mesh, ShaderMaterial, SphereGeometry, Vector3, type Material } from 'three';
import { clamp, damp, lerp } from '../../core/math';
import { livery } from '../../flight/livery';
import { GLOW } from '../../world/fx';
import { Kit } from '../../world/kit';
import { C } from '../../world/props';

/** What you drive when you are not flying. Nose down +Z, underside at y = 0, painted like your plane unless told otherwise. */
export type Moves = { speed: number; steer: number; push: number; brake: boolean };
export abstract class Machine {
  g = new Group();
  protected off: (() => void)[] = [];
  protected constructor(
    protected ink: Material,
    protected mine: boolean,
  ) {}
  protected part(f: (k: Kit) => void, x = 0, y = 0, z = 0, to = this.g) {
    const k = new Kit();
    f(k);
    const m = k.mesh(this.ink);
    m.castShadow = m.receiveShadow = false;
    m.position.set(x, y, z);
    if (this.mine) this.off.push(livery.add(m));
    to.add(m);
    return m;
  }
  abstract update(dt: number, o: Moves): void;
  dispose() {
    this.off.forEach((f) => f());
    this.g.removeFromParent();
    this.g.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      if (m.material && m.material !== this.ink) (m.material as Material).dispose();
    });
  }
}

/** Six fat wheels, a cage and a flag on a whip: a rover somebody has been tuning. */
export class Rover extends Machine {
  private wheels: { hub: Group; m: Mesh; r: number; front: boolean }[] = [];
  private whip: Mesh;
  private body = new Group();
  private a = 0;
  private lean = 0;
  constructor(ink: Material, mine = true, O: string = C.orange, W: string = C.white) {
    super(ink, mine);
    const D = '#2b3052',
      S = '#8f96b3';
    this.g.add(this.body);
    this.part(
      (k) => {
        const id = 0.5;
        // hull: a wedge over a flat floor
        k.box(0, 1.05, -0.2, 2.9, 0.75, 6, O, { id });
        k.tilt(0, 1.42, 2.6, 0.2, 0, 0, () => k.box(0, -0.35, 0.35, 2.5, 0.62, 1.8, O, { id }));
        k.box(0, 1.78, -1, 2.3, 0.3, 3.4, W, { id: 0.7 });
        k.box(0, 1.1, 3.62, 2.9, 0.42, 0.42, W, { id: 0.72 });
        k.box(0, 0.8, -0.2, 2.2, 0.3, 5.6, D, { id: 0.3 });
        for (const s of [-1, 1]) {
          k.box(s * 1.62, 1.5, -0.2, 0.34, 0.24, 5.5, W, { id: 0.74 });
          k.cyl(s * 0.86, 1.42, 3.44, 0.34, 0.3, C.glow, { rx: 1.5708, glow: 0.9, id: 0.95 });
          k.box(s * 1.05, 1.5, -3.26, 0.6, 0.28, 0.12, C.red, { glow: 0.6, id: 0.9 });
          for (const z of [2.1, -0.2, -2.5]) k.rod([s * 0.9, 1.15, z], [s * 1.9, 0.98, z], 0.13, S, { id: 0.35 });
          // roll cage
          k.rod([s * 0.95, 2, 0.9], [s * 0.85, 3.45, -0.2], 0.1, S, { id: 0.4 });
          k.rod([s * 0.85, 3.45, -0.2], [s * 0.9, 2.05, -2.5], 0.1, S, { id: 0.4 });
        }
        k.rod([-0.85, 3.45, -0.2], [0.85, 3.45, -0.2], 0.1, S, { id: 0.4 });
        // driver
        k.box(0, 2.05, -1.25, 1.2, 1.1, 0.35, D, { rx: -0.15, id: 0.28 });
        k.cyl(0, 1.95, -0.75, 0.46, 0.85, W, { top: 0.75, id: 0.78 });
        k.ball(0, 3, -0.7, 0.52, 0.52, 0.52, W, { id: 0.8 });
        k.ball(0, 3.02, -0.48, 0.42, 0.32, 0.4, D, { glow: 0.1, id: 0.2 });
        k.ring(0, 2.42, 0.2, 0.34, 0.07, D, { rx: -0.9, id: 0.24 });
        // battery and dish
        k.box(0, 2.05, -2.5, 1.7, 0.8, 0.9, S, { id: 0.55 });
        k.tilt(-0.5, 2.85, -2.5, -0.7, 0.5, 0, () => k.cyl(0, 0, 0, 0.1, 0.35, W, { top: 5, seg: 14, id: 0.82 }));
      },
      0,
      0.25,
      0,
      this.body,
    );
    const wheel = (k: Kit) => {
      k.cyl(-0.42, 0, 0, 1, 0.84, '#3a3f57', { rz: 1.5708, seg: 16, id: 0.16 });
      k.cyl(-0.48, 0, 0, 0.56, 0.96, W, { rz: 1.5708, seg: 12, id: 0.77 });
      k.cyl(-0.52, 0, 0, 0.2, 1.04, D, { rz: 1.5708, seg: 8, id: 0.3 });
      for (let i = 0; i < 8; i++)
        k.tilt(0, 0, 0, (i / 8) * 6.2832, 0, 0, () => k.box(0, 0.9, 0, 0.86, 0.18, 0.28, D, { id: 0.12 }));
    };
    const first = this.part((k) => k.at(0, 0, 0, 0, () => wheel(k)));
    first.removeFromParent();
    for (const z of [2.1, -0.2, -2.5])
      for (const s of [-1, 1]) {
        const hub = new Group(),
          m = new Mesh(first.geometry, ink);
        hub.position.set(s * 2.05, 1, z);
        hub.add(m);
        this.g.add(hub);
        this.wheels.push({ hub, m, r: 1, front: z > 1 });
      }
    this.whip = this.part(
      (k) => {
        k.rod([0, 0, 0], [0, 3.4, 0], 0.05, S, { id: 0.4 });
        k.box(0, 2.75, -0.62, 0.05, 0.7, 1.2, O, { id: 0.9 });
      },
      1.1,
      2.3,
      -2.9,
      this.body,
    );
  }
  update(dt: number, o: Moves) {
    this.a += (o.speed * dt) / 1;
    for (const w of this.wheels) {
      w.m.rotation.x = this.a;
      w.hub.rotation.y = lerp(
        w.hub.rotation.y,
        w.front ? o.steer * 0.45 : w.hub.position.z < -1 ? o.steer * -0.2 : 0,
        damp(12, dt),
      );
    }
    this.lean = lerp(this.lean, o.steer * clamp(Math.abs(o.speed) / 50) * 0.09, damp(6, dt));
    this.body.rotation.z = this.lean;
    this.body.rotation.x = lerp(this.body.rotation.x, o.brake ? 0.05 : -0.035 * o.push, damp(5, dt));
    this.whip.rotation.x = lerp(this.whip.rotation.x, clamp(-o.speed / 90, -0.6, 0.3), damp(3, dt));
  }
}

/** A flat boat on a skirt of air, with a big fan behind. */
export class Hover extends Machine {
  private fan: Mesh;
  private rud: Mesh[] = [];
  private t = 0;
  constructor(ink: Material, mine = true, O: string = C.orange, W: string = C.white) {
    super(ink, mine);
    const D = '#2b3052',
      S = '#8f96b3';
    this.part((k) => {
      for (const [y, r] of [
        [0.35, 0.62],
        [0.95, 0.55],
      ])
        for (const s of [-1, 1]) {
          k.ball(s * 1.75, y, -0.1, r, r, 3.7, y < 0.5 ? D : '#3f466b', { id: y < 0.5 ? 0.15 : 0.22 });
          k.ball(0, y, s * 3.1, 2, r, r + 0.15, y < 0.5 ? D : '#3f466b', { id: y < 0.5 ? 0.15 : 0.22 });
        }
      k.box(0, 1.1, -0.1, 3.7, 0.4, 6.1, O, { id: 0.5 });
      k.ball(0, 1.45, 2.1, 1.4, 0.7, 1.5, O, { id: 0.5 });
      k.box(0, 1.48, -0.1, 0.5, 0.06, 6, W, { id: 0.7 });
      k.ball(0, 1.95, 0.6, 0.95, 0.95, 1.35, '#8fc4c9', { glow: 0.2, id: 0.86 });
      k.box(0, 1.5, -0.7, 2, 1, 1.5, W, { id: 0.72 });
      k.ring(0, 3.2, -2.45, 1.75, 0.2, W, { id: 0.76 });
      k.rod([0, 1.5, -2.2], [0, 3.2, -2.2], 0.14, S, { id: 0.4 });
      for (const s of [-1, 1]) {
        k.rod([s * 1.1, 1.5, -2.45], [s * 1.35, 2.2, -2.45], 0.12, S, { id: 0.4 });
        k.cyl(s * 1.2, 1.3, 3, 0.24, 0.3, C.glow, { rx: 1.5708, glow: 0.9, id: 0.95 });
      }
    });
    this.fan = this.part(
      (k) => {
        for (let i = 0; i < 5; i++)
          k.tilt(0, 0, 0, 0, 0, (i / 5) * 6.2832, () => k.box(0, 0.2, 0, 0.34, 1.35, 0.08, D, { ry: 0.5, id: 0.3 }));
        k.ball(0, 0, 0, 0.3, 0.3, 0.4, O, { id: 0.5 });
      },
      0,
      3.2,
      -2.4,
    );
    for (const s of [-1, 1])
      this.rud.push(this.part((k) => k.box(0, -1.3, -0.5, 0.12, 2.6, 1, O, { id: 0.6 }), s * 0.75, 3.2, -2.9));
  }
  update(dt: number, o: Moves) {
    this.t += dt;
    this.fan.rotation.z += dt * (14 + Math.abs(o.speed) * 0.5);
    for (const r of this.rud) r.rotation.y = lerp(r.rotation.y, -o.steer * 0.6, damp(9, dt));
    this.g.position.y = 0.35 + Math.sin(this.t * 3.1) * 0.12;
  }
}

/** A round little submarine with one big window. */
export class Sub extends Machine {
  private prop: Mesh;
  private fins: Mesh[] = [];
  constructor(ink: Material, mine = true, O: string = C.orange, W: string = C.white) {
    super(ink, mine);
    const D = '#2b3052',
      S = '#8f96b3';
    this.part((k) => {
      k.lathe(
        'sub',
        [
          [0.02, 0],
          [0.55, 0.2],
          [1.1, 1.3],
          [1.62, 3],
          [1.75, 4.6],
          [1.62, 5.7],
          [1.35, 6.3],
        ],
        0,
        2.1,
        -4,
        1,
        O,
        { rx: Math.PI / 2, id: 0.5 },
      );
      k.ball(0, 2.1, 2.35, 1.36, 1.36, 1.3, '#a9dde0', { glow: 0.35, id: 0.86 });
      k.ring(0, 2.1, 2.3, 1.42, 0.22, W, { id: 0.74 });
      k.ring(0, 2.1, -0.4, 1.72, 0.12, W, { id: 0.74 });
      k.cyl(0, 3.55, -0.6, 0.8, 1.05, W, { top: 0.85, id: 0.7 });
      k.cyl(0, 4.55, -0.6, 0.56, 0.18, O, { id: 0.55 });
      k.rod([0, 4.6, -0.9], [0, 5.9, -0.9], 0.1, S, { id: 0.4 });
      k.box(0, 5.8, -0.72, 0.24, 0.24, 0.5, S, { id: 0.4 });
      for (const s of [-1, 1]) {
        k.rod([s * 1.15, 0.75, -2.2], [s * 1.15, 0.75, 2.2], 0.22, D, { id: 0.28 });
        k.rod([s * 0.9, 1.2, -1.2], [s * 1.15, 0.75, -1.4], 0.1, S, { id: 0.4 });
        k.rod([s * 0.9, 1.2, 1.2], [s * 1.15, 0.75, 1.4], 0.1, S, { id: 0.4 });
        k.cyl(s * 1.25, 3.2, 2, 0.3, 0.45, C.glow, { rx: 1.5708, glow: 1, id: 0.95 });
        for (const z of [-1.5, -0.4, 0.7]) k.cyl(s * 1.6, 2.2, z, 0.3, 0.2, '#a9dde0', { rz: 1.5708, glow: 0.4, id: 0.88 });
      }
      k.ring(0, 2.1, -4.1, 1.15, 0.13, W, { id: 0.76 });
    });
    this.prop = this.part(
      (k) => {
        for (let i = 0; i < 4; i++)
          k.tilt(0, 0, 0, 0, 0, (i / 4) * 6.2832, () => k.box(0, 0.15, 0, 0.42, 0.85, 0.08, '#d3a13a', { ry: 0.6, id: 0.33 }));
        k.ball(0, 0, 0, 0.22, 0.22, 0.35, '#d3a13a', { id: 0.33 });
      },
      0,
      2.1,
      -4.1,
    );
    for (const s of [-1, 1])
      this.fins.push(this.part((k) => k.box(s * 0.9, -0.08, 0, 1.8, 0.16, 1.1, W, { id: 0.7 }), s * 1.2, 2.1, -2.2));
  }
  update(dt: number, o: Moves) {
    this.prop.rotation.z += dt * (4 + Math.abs(o.speed) * 0.45);
    this.fins.forEach((f, i) => (f.rotation.x = lerp(f.rotation.x, (i ? 1 : -1) * o.steer * 0.5, damp(6, dt))));
  }
}

/** A soft light that needs no lamp: used for beacons, lava and things that glow in the dark. */
export const glowBall = (hex: string, power = 1) => {
  const m = new Mesh(
    new SphereGeometry(1, 16, 12),
    new ShaderMaterial({
      ...GLOW,
      uniforms: { c: { value: new Color(hex) }, k: { value: power } },
      vertexShader:
        'varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz))); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying float f; uniform vec3 c; uniform float k; void main(){ gl_FragColor=vec4(c*pow(f,2.6)*k,0.); }',
    }),
  );
  m.renderOrder = 4;
  return m as Mesh<SphereGeometry, ShaderMaterial>;
};
export const UP = new Vector3(0, 1, 0);
