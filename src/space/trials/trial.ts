import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
  type Material,
  type Object3D,
  type Scene,
} from 'three';
import { clamp, damp, lerp, wrap } from '../../core/math';
import type { Rig } from '../../flight/camera';
import type { Controls, Sim } from '../../flight/sim';
import type { TrialDef } from '../../play/trials';
import { Kit } from '../../world/kit';
import { U } from '../../world/time';
import type { Ground } from '../ground';
import { Hover, Rover, Sub, type Machine } from './machines';
import { pace, type Track } from './track';

/** What a challenge gets to work with. */
export type Env = { ink: Material; ground: Ground | null; small: boolean; calm: boolean; touch: boolean };
export type TrialEvent =
  | { type: 'count'; n: number }
  | { type: 'go' }
  /** Something went right: a gate, a catch. n picks the note. */
  | { type: 'good'; n: number; at?: Vector3 }
  | { type: 'say'; text: string }
  /** Ran into something. `why` set means it can tear the ship. */
  | { type: 'hit'; side: number; why?: string }
  | { type: 'thump'; k: number }
  | { type: 'beep'; k: number }
  | { type: 'boom'; at: Vector3 }
  | { type: 'burst'; at: Vector3; n: number; c: [number, number, number]; sp: number; size?: number }
  /** score null: it did not count this time. */
  | { type: 'end'; score: number | null; note: string };

const a = new Vector3(),
  b = new Vector3();
/** Striped like a level crossing; it turns gold when you have been through. */
const VERT =
    'varying vec3 N; varying vec2 q; void main(){ q=uv; N=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  FRAG =
    'varying vec3 N; varying vec2 q; uniform float on,next,uTime,run; void main(){ float s=step(.5,fract(q.x*run+uTime*.25*next)); vec3 r=vec3(.60,.05,.012),w=vec3(.95,.87,.70); vec3 c=mix(mix(vec3(.17,.20,.36),vec3(.42,.45,.62),s),mix(r,w,s),next); c=mix(c,vec3(1.,.72,.25)*1.3,on); gl_FragColor=vec4(c*(.75+.35*max(0.,N.y+.3))*(1.+.18*next*sin(uTime*6.)),.8); }';
export type Gate = { p: Vector3; dir: Vector3; r: number; s: number };
/** Gates in a row. In the air they are rings, on the ground they are arches. */
export class Gates {
  g = new Group();
  i = 0;
  missed = 0;
  private hit: number[];
  private ms: Mesh<BufferGeometry, ShaderMaterial>[] = [];
  private side = 0;
  constructor(
    public list: Gate[],
    public laps = 1,
    arch = false,
  ) {
    this.hit = list.map(() => 0);
    const shape = arch ? portal() : null;
    for (const q of list) {
      const m = new Mesh<BufferGeometry, ShaderMaterial>(
        shape ?? new TorusGeometry(q.r, 1, 10, 48),
        new ShaderMaterial({
          uniforms: { on: { value: 0 }, next: { value: 0 }, run: { value: arch ? 1 : 12 }, uTime: U.uTime },
          vertexShader: VERT,
          fragmentShader: FRAG,
        }),
      );
      m.position.copy(q.p);
      if (arch) m.scale.set(q.r, q.r, 9);
      m.lookAt(a.copy(q.p).add(q.dir));
      m.frustumCulled = true;
      this.ms.push(m);
      this.g.add(m);
    }
    this.mark();
  }
  get total() {
    return this.list.length * this.laps;
  }
  get next(): Gate | undefined {
    return this.i < this.total ? this.list[this.i % this.list.length] : undefined;
  }
  reset() {
    this.i = this.missed = this.side = 0;
    this.hit.fill(0);
    this.mark();
  }
  private mark() {
    const n = this.list.length;
    this.ms.forEach((m, j) => {
      const u = m.material.uniforms;
      if (!this.hit[j]) u.on.value = 0;
      u.next.value = this.i < this.total && j === this.i % n ? 1 : 0;
    });
  }
  /** 1 through the gate, -1 past it, 0 not there yet. */
  step(dt: number, P: Vector3): 0 | 1 | -1 {
    this.ms.forEach((m, j) => {
      if (!this.hit[j]) return;
      this.hit[j] += dt;
      if (this.hit[j] > 1.4) {
        this.hit[j] = 0;
        m.material.uniforms.on.value = 0;
      }
    });
    const g = this.next;
    if (!g) return 0;
    const d = a.subVectors(P, g.p).dot(g.dir),
      off = Math.hypot(a.x - g.dir.x * d, a.y - g.dir.y * d, a.z - g.dir.z * d),
      was = this.side;
    this.side = d;
    if (!(was < 0 && d >= 0) || off > g.r + 90) return 0;
    const ok = off < g.r + 2,
      j = this.i % this.list.length;
    if (ok) {
      this.hit[j] = 0.01;
      this.ms[j].material.uniforms.on.value = 1;
    } else this.missed++;
    this.i++;
    this.side = 0;
    this.mark();
    return ok ? 1 : -1;
  }
}
/** Two posts and a beam, one unit to each side; the stripes run along it. */
function portal() {
  const P: number[] = [],
    N: number[] = [],
    Q: number[] = [],
    put = (g: BufferGeometry, x: number, y: number, u0: number, u1: number, up: boolean) => {
      const G = g.toNonIndexed(),
        p = G.attributes.position,
        n = G.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i));
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        const k = up ? p.getY(i) / 0.86 + 0.5 : p.getX(i) / 2.16 + 0.5;
        Q.push(lerp(u0, u1, k), 0);
      }
    };
  for (const s of [-1, 1]) put(new CylinderGeometry(0.055, 0.08, 0.86, 10), s, 0.38, 0, 4, true);
  put(new BoxGeometry(2.16, 0.16, 0.06), 0, 0.84, 0, 9, false);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new Float32BufferAttribute(Q, 2));
  return g;
}

/** A red arrow over your head that points at the next thing, and keeps quiet while you can see it. */
export class Pointer {
  g: Mesh;
  private k = 0;
  constructor(ink: Material) {
    const k = new Kit();
    k.box(0, -0.16, -0.75, 0.62, 0.32, 1.7, '#c43d1c', { id: 0.9 });
    k.tilt(0, 0, 0.75, 1.5708, 0, 0, () => k.cyl(0, -0.65, 0, 0.92, 1.5, '#c43d1c', { top: 0.02, seg: 4, ry: 0.7854, id: 0.9 }));
    this.g = k.mesh(ink);
    this.g.castShadow = this.g.receiveShadow = false;
    this.g.frustumCulled = false;
  }
  update(dt: number, P: Vector3, to: Vector3 | null, yaw: number, up = 6.5) {
    let on = 0;
    if (to) {
      a.subVectors(to, P);
      const flat = Math.hypot(a.x, a.z),
        off = Math.abs(wrap(Math.atan2(a.x, a.z) - yaw));
      on = flat > 14 && off > 0.42 ? 1 : 0;
      this.g.position.set(P.x, P.y + up, P.z);
      b.copy(this.g.position).add(a.normalize());
      this.g.lookAt(b);
    }
    this.k = lerp(this.k, on, damp(8, dt));
    this.g.visible = this.k > 0.03;
    this.g.scale.setScalar(this.k * 1.25);
  }
}

/** The three to beat. They finish in exactly the gold, silver and bronze times, so beating one wins its medal. */
export class Pack {
  list: { m: Machine; T: number; s: number; lane: number; aside: number; y: number; vy: number; w: number; give: number }[] = [];
  private p = new Vector3();
  private d = new Vector3();
  constructor(
    env: Env,
    def: TrialDef,
    private track: Track,
    private L: number,
    private o: { floor?: (x: number, z: number) => number; gravity: number; lane: number; add(o: Object3D): void },
  ) {
    const make = (body: string, trim: string) =>
      def.vehicle === 'sub'
        ? new Sub(env.ink, false, body, trim)
        : def.vehicle === 'hover'
          ? new Hover(env.ink, false, body, trim)
          : new Rover(env.ink, false, body, trim);
    const coats: [string, string][] = [
      ['#e9b23c', '#5b3a12'],
      ['#b9c3d6', '#39466e'],
      ['#b8693c', '#f1d9b8'],
    ];
    coats.forEach((c, i) => {
      const m = make(...c);
      o.add(m.g);
      this.list.push({
        m,
        T: def.par[i] / 1000,
        s: 0,
        lane: [-1.5, 1.5, -0.5][i] * o.lane,
        aside: 0,
        y: 0,
        vy: 0,
        w: i * 2.1,
        give: 0,
      });
    });
  }
  /** Honk, and the ones just ahead make room. */
  honk(s: number) {
    for (const r of this.list) if (r.s > s - 6 && r.s < s + 60) r.aside = 1.6;
  }
  step(dt: number, t: number, start: number, me: Vector3) {
    for (const r of this.list) {
      const was = r.s;
      r.s = pace(t, r.T, this.L);
      r.aside = Math.max(0, r.aside - dt);
      const s = start + r.s,
        k = clamp(r.s / 160),
        lane =
          lerp(r.lane, r.lane * 0.35 + Math.sin(r.s / 90 + r.w) * this.o.lane * 0.9, k) +
          (r.lane < 0 ? -1 : 1) * clamp(r.aside) * 9 +
          r.give;
      this.track.at(s, this.p);
      this.track.dir(s, this.d);
      const x = this.p.x + this.d.z * lane,
        z = this.p.z - this.d.x * lane,
        v = dt > 0 ? (r.s - was) / dt : 0,
        g = r.m.g;
      // nobody drives through anybody: they move over as you come alongside
      const side = (x - me.x) * this.d.z - (z - me.z) * this.d.x,
        close = t > 0 ? clamp(1.5 - Math.hypot(x - me.x, z - me.z, (g.position.y - me.y) * 0.5) / 9) : 0;
      r.give = clamp(r.give + ((side < 0 ? -1 : 1) * close * 26 - r.give * (close > 0 ? 0 : 0.9)) * dt, -14, 14);
      let y = this.p.y,
        pitch = Math.asin(clamp(this.d.y, -1, 1));
      if (this.o.floor) {
        const h = this.o.floor(x, z);
        r.vy -= this.o.gravity * dt;
        r.y += r.vy * dt;
        if (r.y <= h || dt <= 0 || t <= 0) {
          r.vy = dt > 0 && t > 0 ? clamp((h - r.y) / dt + r.vy, -30, 22) : 0;
          r.y = h;
        }
        y = r.y;
        pitch = Math.atan2(
          this.o.floor(x + this.d.x * 3, z + this.d.z * 3) - this.o.floor(x - this.d.x * 3, z - this.d.z * 3),
          6,
        );
      }
      const e = this.track.dir(s + 24, a),
        yaw = Math.atan2(this.d.x, this.d.z),
        turn = wrap(Math.atan2(e.x, e.z) - yaw);
      g.position.set(x, y, z);
      g.rotation.set(-pitch, yaw, -turn * 0.35, 'YXZ');
      r.m.update(dt, { speed: v, steer: clamp(turn * 1.6, -1, 1), push: t > 0 ? 1 : 0, brake: false });
    }
  }
  /** How many are ahead of somebody this far along? */
  ahead(s: number) {
    return this.list.filter((r) => r.s > s).length;
  }
  dispose() {
    this.list.forEach((r) => r.m.dispose());
  }
}

/** One challenge from the countdown to the result. */
export abstract class Trial {
  g = new Group();
  t = 0;
  clock = 0;
  done = false;
  ev: TrialEvent[] = [];
  /** Name of the brake button on a phone, when it does something else. */
  brake = 'Slow';
  machine: Machine | null = null;
  protected pre = 3.6;
  /** Extra seconds before the countdown, to read the name of the thing. */
  lead = 0;
  private said = 4;
  constructor(
    public def: TrialDef,
    protected env: Env,
  ) {}
  get scene(): Scene {
    return this.env.ground!.scene;
  }
  /** Ready to start, or start over. */
  start(s: Sim) {
    this.t = this.clock = 0;
    this.pre = 3.6 + this.lead;
    this.said = 4;
    this.done = this.flames = this.moved = false;
    this.gauge = 0;
    this.ev = [];
    s.pitch = s.bank = s.rollT = s.boost = s.throttle = 0;
    s.speed = 20;
    s.ground = false;
    s.auto = null;
    s.vy = 0;
    this.enter(s);
  }
  step(dt: number, c: Controls, s: Sim, lost: number) {
    this.t += dt;
    if (this.pre > 0) {
      this.pre -= dt;
      const n = Math.ceil(this.pre / 0.95);
      if (n < this.said && n <= 3 && n > 0) {
        this.said = n;
        this.ev.push({ type: 'count', n });
      }
      this.wait(dt, s);
      if (this.pre <= 0) this.ev.push({ type: 'go' });
      return;
    }
    if (!this.done) this.clock += dt;
    this.play(dt, c, s, lost);
  }
  get going() {
    return this.pre <= 0;
  }
  protected end(score: number | null, note: string) {
    if (this.done) return;
    this.done = true;
    this.ev.push({ type: 'end', score: score === null ? null : Math.max(0, Math.round(score)), note });
  }
  protected say(text: string) {
    this.ev.push({ type: 'say', text });
  }
  protected abstract enter(s: Sim): void;
  /** While the lights count down. */
  protected wait(_dt: number, _s: Sim) {}
  protected abstract play(dt: number, c: Controls, s: Sim, lost: number): void;
  /** The big number and the line under it. */
  abstract hud(best?: number): { main: string; sub: string };
  /** How the camera should sit. */
  look(rig: Rig) {
    rig.plain();
    if (this.machine) Object.assign(rig.way, { near: 0.86, tip: -0.13, level: 0.35, swing: 4.6 });
  }
  /** Keys worth knowing, shown once at the start. */
  abstract help(touch: boolean): string;
  /** The horn. Whoever is just ahead makes room. */
  honk(_clock: number) {}
  /** 0 to 1 for the heat bar, where the place itself is after you. */
  gauge = 0;
  /** Burning, for show. */
  flames = false;
  /** True for one frame after being put somewhere else, so the camera cuts instead of flying there. */
  moved = false;
  /** What the engine sound follows, 0 to 1. */
  get power() {
    return 0.5;
  }
  dispose() {
    this.machine?.dispose();
    this.g.removeFromParent();
    this.g.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      const t = m.material as Material | undefined;
      if (t && t !== this.env.ink) t.dispose();
      (o as { isInstancedMesh?: boolean }).isInstancedMesh && (o as unknown as { dispose(): void }).dispose();
    });
  }
}
export const K = (k: string) => `<kbd>${k}</kbd>`;
export const STEER = (touch: boolean, go = 'to drive') =>
  touch
    ? `Push up on the left ${go}, sideways to steer`
    : `${K('W')} ${K('A')} ${K('S')} ${K('D')} ${go}, ${K('Shift')} for full power`;
export const sec = (ms: number) => {
  const s = ms / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
};
