import { Vector3 } from 'three';
import type { Rig } from '../../flight/camera';
import type { Controls, Sim } from '../../flight/sim';
import type { TrialDef } from '../../play/trials';
import { Kit } from '../../world/kit';
import { Race } from '../race';
import { DECK } from '../worlds';
import { Drive, Fly, type Feel, type Wings } from './drive';
import { Hover, Rover } from './machines';
import { Track } from './track';
import { Gates, K, Pack, Pointer, STEER, Trial, sec, type Env } from './trial';

const v = new Vector3(),
  w = new Vector3();
const DUST: [number, number, number] = [0.6, 0.6, 0.6];

const FAR = new Vector3(1e6, 0, 0);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Things standing around on every world: the old lander next to the landing place, and your flag. */
export const FURNITURE: [x: number, z: number, r: number][] = [
  [32, 19, 9],
  [-4, 16, 2.5],
];

/** Gates in order against the gold, silver and bronze pace. Shared by everything that races along a line. */
export abstract class Line extends Trial {
  protected track!: Track;
  protected gates!: Gates;
  protected pack: Pack | null = null;
  protected pointer: Pointer;
  protected s = 0;
  protected laps = 1;
  /** Seconds added for each gate missed. */
  protected toll = 3;
  constructor(def: TrialDef, env: Env) {
    super(def, env);
    this.pointer = new Pointer(env.ink);
    this.g.add(this.pointer.g);
  }
  protected lineUp() {
    this.gates.reset();
    this.s = 0;
    this.pack?.step(0, 0, 0, FAR);
  }
  /** Where along the whole race somebody is: always between the last gate and the next. */
  protected follow(P: Vector3) {
    const n = this.gates.list.length,
      i = this.gates.i,
      L = this.track.len,
      mark = (k: number) => (k < 0 ? 0 : Math.floor(k / n) * L + this.gates.list[k % n].s);
    if (i >= this.gates.total) return (this.s = L * this.laps);
    const a = mark(i - 1),
      b = mark(i);
    return (this.s = this.track.near(P, Math.max(0, a - 12), b));
  }
  protected passed(dt: number, P: Vector3) {
    const k = this.gates.step(dt, P);
    if (k > 0) this.ev.push({ type: 'good', n: this.gates.i });
    else if (k < 0) {
      this.clock += this.toll;
      this.say(`Missed a gate. ${this.toll} seconds added`);
    }
    if (k && this.gates.i >= this.gates.total) {
      const m = this.gates.missed,
        ahead = this.pack ? this.pack.list.filter((r) => r.T < this.clock).length : 0;
      this.end(
        this.clock * 1000,
        `${this.pack ? ['First across the line.', 'Only gold was faster.', 'Third across the line.', 'Last across the line.'][ahead] : ''} ${m ? `${m} ${m > 1 ? 'gates' : 'gate'} missed, ${m * this.toll} seconds added.` : 'Every gate, clean.'}`.trim(),
      );
    }
    return k;
  }
  hud(best?: number) {
    const place = this.pack ? 1 + this.pack.ahead(this.s) : 0,
      lap = Math.min(this.laps, 1 + Math.floor(this.gates.i / this.gates.list.length));
    return {
      main: sec(this.clock * 1000),
      sub: cap(
        `${place ? `${['1st', '2nd', '3rd', '4th'][place - 1]} of 4, ` : ''}${this.laps > 1 ? `lap ${lap} of ${this.laps}` : `gate ${this.gates.i} of ${this.gates.total}`}${best ? `, best ${sec(best)}` : ''}`,
      ),
    };
  }
  honk(_clock: number) {
    this.pack?.honk(this.s);
  }
  dispose() {
    this.pack?.dispose();
    super.dispose();
  }
}

/** Anything with wheels, or nearly. */
class Road extends Line {
  protected drive: Drive;
  constructor(
    def: TrialDef,
    env: Env,
    private o: { pts: [number, number][]; laps: number; gates: number; width: number; feel: Feel; hover?: boolean; lane: number },
  ) {
    super(def, env);
    const G = env.ground!,
      ride = o.feel.ride ?? 0;
    this.laps = o.laps;
    this.track = new Track(
      o.pts.map(([x, z]) => [x, 0, z]),
      true,
    );
    const L = this.track.len;
    this.gates = new Gates(
      Array.from({ length: o.gates }, (_, i) => {
        const s = ((i + 1) / o.gates) * L,
          p = this.track.at(s).clone(),
          d = this.track.dir(s).clone().setY(0).normalize();
        p.y = Math.min(G.level(p.x + d.z * o.width, p.z - d.x * o.width), G.level(p.x - d.z * o.width, p.z + d.x * o.width));
        return { p, dir: d, r: o.width, s };
      }),
      o.laps,
      true,
    );
    this.g.add(this.gates.g);
    // pennants along both edges, closer together in the bends
    const k = new Kit();
    for (let s = 14; s < L - 4;) {
      const d = this.track.dir(s, v),
        e = this.track.dir(s + 20, w),
        bend = Math.abs(d.x * e.z - d.z * e.x);
      this.track.at(s);
      const p = this.track.at(s);
      for (const q of [-1, 1]) {
        const x = p.x + d.z * o.width * q,
          z = p.z - d.x * o.width * q,
          y = G.level(x, z);
        k.at(x, y, z, Math.atan2(d.x, d.z), () => {
          k.box(0, -0.4, 0, 0.22, 3, 0.22, '#eee3c8', { id: 0.4 });
          k.box(0, 1.7, -0.75, 0.08, 0.9, 1.5, bend > 0.16 ? '#c43d1c' : q > 0 ? '#1c4a78' : '#e9b23c', { id: 0.8 });
        });
      }
      s += bend > 0.16 ? 15 : 30;
    }
    const m = k.mesh(env.ink);
    m.castShadow = m.receiveShadow = false;
    m.frustumCulled = false;
    this.g.add(m);
    G.clear((x, z, r) => this.track.gap(x, z) < o.width + r + 2 || FURNITURE.some((f) => Math.hypot(x - f[0], z - f[1]) < f[2]));
    this.drive = new Drive(o.feel);
    this.machine = o.hover ? new Hover(env.ink) : new Rover(env.ink);
    this.pack = new Pack(env, def, this.track, L * o.laps, {
      floor: (x, z) => G.level(x, z) + ride,
      gravity: o.feel.gravity,
      lane: o.lane,
      add: (q) => this.g.add(q),
    });
  }
  protected enter(s: Sim) {
    this.lineUp();
    const p = this.track.at(this.track.len - 9, v),
      d = this.track.dir(this.track.len - 9, w);
    s.pos.set(p.x + d.z * this.o.lane * 0.6, 0, p.z - d.x * this.o.lane * 0.6);
    s.pos.y = this.env.ground!.level(s.pos.x, s.pos.z) + (this.o.feel.ride ?? 0);
    s.yaw = Math.atan2(d.x, d.z);
    this.drive.reset();
  }
  protected wait(dt: number, s: Sim) {
    this.pack!.step(dt, 0, 0, s.pos);
    this.machine!.update(dt, { speed: 0, steer: 0, push: 0, brake: false });
    this.env.ground!.shadow(s.pos, s.yaw, 1);
  }
  protected play(dt: number, c: Controls, s: Sim) {
    const D = this.drive,
      G = this.env.ground!,
      n = Math.max(1, Math.ceil(dt / 0.012)),
      k = this.done ? { ...c, pitch: 0, power: 0, turn: 0, brake: true, set: null } : c;
    for (let i = 0; i < n; i++) D.step(dt / n, k, s, G.level);
    if (D.thump > 9) this.ev.push({ type: 'thump', k: Math.min(1, D.thump / 40) });
    D.thump = 0;
    this.crash(s);
    this.pack!.step(dt, this.clock, 0, s.pos);
    if (!this.done) {
      this.passed(dt, s.pos);
      this.follow(s.pos);
    }
    this.pointer.update(dt, s.pos, this.gates.next?.p ?? null, s.yaw);
    this.machine!.update(dt, { speed: D.f, steer: D.steer, push: c.pitch > 0 || c.power > 0 ? 1 : 0, brake: c.brake });
    if (!D.air && D.speed > 14)
      this.ev.push({
        type: 'burst',
        at: v.set(s.pos.x - Math.sin(s.yaw) * 3, s.pos.y + 0.3, s.pos.z - Math.cos(s.yaw) * 3).clone(),
        n: D.slip * D.slip > 60 ? 2 : Math.random() < 0.5 ? 1 : 0,
        c: G.w.dust ?? DUST,
        sp: 5,
      });
    G.shadow(s.pos, s.yaw, 1);
  }
  private crash(s: Sim) {
    const G = this.env.ground!,
      D = this.drive;
    for (const [x, z, r] of [...G.hard, ...FURNITURE])
      if (
        Math.abs(x - s.pos.x) < r + 4 &&
        Math.abs(z - s.pos.z) < r + 4 &&
        s.pos.y < G.level(x, z) + r * 1.2 &&
        Math.hypot(x - s.pos.x, z - s.pos.z) < r + 2.6
      ) {
        const q = D.bump(s, x, z, r + 2.6);
        if (q > 12) this.ev.push({ type: 'hit', side: 0 });
      }
    for (const o of this.pack!.list) {
      const p = o.m.g.position;
      if (Math.abs(p.y - s.pos.y) < 4 && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 5) {
        const q = D.bump(s, p.x, p.z, 5, 0.9);
        o.aside = 0.5;
        if (q > 10) this.ev.push({ type: 'hit', side: 0 });
      }
    }
    const R = Math.hypot(s.pos.x, s.pos.z);
    if (R > 780) D.bump(s, s.pos.x * (1 + 1 / R), s.pos.z * (1 + 1 / R), 3, 0.6);
  }
  help(touch: boolean) {
    return `${STEER(touch)}. ${touch ? 'Hold Slow' : `Hold ${K('Space')}`} to slide`;
  }
  get power() {
    return 0.2 + Math.abs(this.drive.f) / 80;
  }
  dispose() {
    this.env.ground!.clear();
    super.dispose();
  }
}

export const moon = (def: TrialDef, env: Env) =>
  new Road(def, env, {
    pts: [
      [-60, -190],
      [80, -215],
      [215, -150],
      [262, -10],
      [205, 118],
      [96, 150],
      [60, 250],
      [-40, 330],
      [-190, 318],
      [-300, 215],
      [-285, 70],
      [-180, 10],
      [-215, -110],
    ],
    laps: 2,
    gates: 9,
    width: 17,
    lane: 5,
    feel: { top: 50, boost: 66, push: 0.95, grip: 2.7, turn: 2.05, gravity: 17, base: [4.6, 4.1] },
  });
export const titan = (def: TrialDef, env: Env) =>
  new Road(def, env, {
    pts: [
      [-60, 60],
      [-170, 110],
      [-300, 80],
      [-400, -10],
      [-520, -90],
      [-590, -210],
      [-500, -300],
      [-400, -420],
      [-330, -570],
      [-190, -640],
      [-60, -560],
      [40, -440],
      [190, -400],
      [250, -290],
      [180, -170],
      [60, -90],
    ],
    laps: 1,
    gates: 14,
    width: 20,
    lane: 5.5,
    hover: true,
    feel: { top: 48, boost: 62, push: 0.75, grip: 0.95, turn: 1.95, gravity: 22, base: [6, 4], ride: 0.2 },
  });

/** Rings in the sky for the ship. On Uranus the whole thing is turned on its side, and so are you. */
class Rings extends Line {
  private fly: Fly;
  constructor(
    def: TrialDef,
    env: Env,
    private o: { pts: [number, number, number][]; n: number; r: number; wings: Wings; tilt?: number },
  ) {
    super(def, env);
    this.track = new Track(o.pts, false);
    const L = this.track.len;
    this.gates = new Gates(
      Array.from({ length: o.n }, (_, i) => {
        const s = 150 + ((L - 150) * i) / (o.n - 1);
        return { p: this.track.at(s).clone(), dir: this.track.dir(s).clone(), r: o.r, s };
      }),
    );
    this.g.add(this.gates.g);
    this.fly = new Fly(o.wings);
  }
  protected enter(s: Sim) {
    this.lineUp();
    this.track.at(0, s.pos);
    const d = this.track.dir(0, v);
    s.yaw = Math.atan2(d.x, d.z);
    this.fly.reset(0);
  }
  protected wait(dt: number, s: Sim) {
    s.pos.y += Math.cos(this.t * 2) * 0.6 * dt;
    s.throttle = 0.4;
    this.fly.reset(this.o.wings.cruise * 0.6);
  }
  protected play(dt: number, c: Controls, s: Sim, lost: number) {
    const G = this.env.ground!,
      a = this.env.calm ? 0 : (this.o.tilt ?? 0),
      // whatever way up the picture is, right on the stick is right on the screen
      k = a
        ? { ...c, turn: c.turn * Math.cos(a) + c.pitch * Math.sin(a), pitch: c.pitch * Math.cos(a) - c.turn * Math.sin(a) }
        : c;
    const hit = this.fly.step(dt, this.done ? { ...k, turn: 0, pitch: 0, power: 0 } : k, s, {
      floor: (x, z) => (Math.hypot(x, z) < 29 ? DECK + 1 : G.height(x, z) + 2),
      top: 300,
      reach: 740,
      lost,
    });
    if (hit) this.ev.push({ type: 'hit', side: 0 });
    if (!this.done && this.passed(dt, v.copy(s.pos).setY(s.pos.y + 2)) > 0)
      this.fly.speed = Math.min(this.o.wings.fast + 18, this.fly.speed + 13);
    this.follow(s.pos);
    this.pointer.update(dt, s.pos, this.gates.next?.p ?? null, s.yaw, 8);
    G.shadow(s.pos, s.yaw, 0, false);
  }
  look(rig: Rig) {
    super.look(rig);
    rig.way.tilt = this.env.calm ? 0 : (this.o.tilt ?? 0);
  }
  help(touch: boolean) {
    return STEER(touch, 'to steer');
  }
  get power() {
    return 0.35 + this.fly.speed / 170;
  }
}
export const saturn = (def: TrialDef, env: Env) =>
  new Rings(def, env, {
    pts: [
      [-420, 90, -520],
      [-300, 95, -330],
      [-140, 130, -250],
      [60, 170, -290],
      [260, 120, -260],
      [400, 70, -110],
      [420, 60, 90],
      [300, 110, 250],
      [130, 190, 280],
      [-40, 200, 190],
      [-120, 130, 40],
      [-250, 70, -60],
      [-430, 60, -20],
      [-540, 100, 130],
      [-480, 170, 320],
      [-300, 190, 440],
      [-90, 130, 520],
      [140, 70, 540],
    ],
    n: 14,
    r: 16,
    wings: { slow: 34, cruise: 62, fast: 92, nimble: 1.35 },
  });
export const uranus = (def: TrialDef, env: Env) =>
  new Rings(def, env, {
    pts: [
      [-500, 90, -420],
      [-340, 95, -400],
      [-180, 170, -360],
      [-30, 230, -260],
      [70, 180, -110],
      [150, 90, 30],
      [280, 65, 130],
      [410, 120, 250],
      [380, 210, 400],
      [220, 240, 480],
      [40, 190, 450],
      [-120, 100, 380],
      [-280, 70, 280],
      [-420, 110, 130],
      [-500, 160, -40],
    ],
    n: 12,
    r: 19,
    wings: { slow: 32, cruise: 56, fast: 82, nimble: 1.35 },
    tilt: Math.PI / 2,
  });

/** The canyon on Mars was here first. It keeps its own scene and rules, and speaks the same language as the others. */
let canyon: Race | null = null;
class Canyon extends Trial {
  private race: Race;

  constructor(def: TrialDef, env: Env) {
    super(def, env);
    this.race = canyon ??= new Race(env.ink);
  }
  get scene() {
    return this.race.scene;
  }
  protected enter(s: Sim) {
    this.pre = 0;
    this.race.enter(s);
    this.race.pre += this.lead;
  }
  step(dt: number, c: Controls, s: Sim, lost: number) {
    const R = this.race;
    R.step(dt, c, s, lost);
    this.clock = R.clock;
    for (const e of R.ev.splice(0)) {
      if (e.type === 'count') this.ev.push(e);
      else if (e.type === 'go') this.ev.push(e);
      else if (e.type === 'gate') this.ev.push({ type: 'good', n: e.n });
      else if (e.type === 'miss') this.say('Missed a gate. 2 seconds added');
      else if (e.type === 'hit') this.ev.push({ type: 'hit', side: e.side, why: 'You hit the wall.' });
      else
        this.end(
          e.t * 1000,
          R.missed
            ? `${R.missed} ${R.missed > 1 ? 'gates' : 'gate'} missed, ${R.missed * 2} seconds added.`
            : 'Every gate, clean.',
        );
    }
  }
  protected play() {}
  get speed() {
    return this.race.speed;
  }
  hud(best?: number) {
    return {
      main: sec(this.race.clock * 1000),
      sub: `Gate ${this.race.gate} of 12${best ? `, best ${sec(best)}` : ''}`,
    };
  }
  help(touch: boolean) {
    return touch ? 'Drag to steer. The red lever is speed' : STEER(false, 'to steer');
  }
  get power() {
    return 0.4 + this.race.speed / 130;
  }
  dispose() {}
}
export const mars = (def: TrialDef, env: Env) => new Canyon(def, env);
