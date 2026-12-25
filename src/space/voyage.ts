import { Color, Vector3, type Scene, type WebGLRenderer, type Material } from 'three';
import type { Sound } from '../core/audio';
import { clamp, damp, lerp, smooth } from '../core/math';
import type { Rig } from '../flight/camera';
import type { Input } from '../flight/input';
import type { PlaneModel } from '../flight/plane';
import type { Controls, Sim } from '../flight/sim';
import { persist, save } from '../play/save';
import { MEDALS, medal, show, trialOf, type TrialId } from '../play/trials';
import * as net from '../play/net';
import type { UI } from '../ui/ui';
import type { Sparks } from '../world/creatures';
import type { Fire, Jump, Trouble } from '../world/fx';
import { U } from '../world/time';
import { SUN } from './data';
import { Ground } from './ground';
import { Tunnel, RS } from './hole';
import { Ship } from './ship';
import type { Space } from './space';
import type { make } from './trials';
import type { Trial } from './trials/trial';
import { worldOf, WORLDS } from './worlds';

export type Ctx = {
  r: WebGLRenderer;
  ink: Material;
  space: Space;
  sim: Sim;
  rig: Rig;
  plane: PlaneModel;
  sparks: Sparks;
  snd: Sound;
  ui: UI;
  inp: Input;
  jump: Jump;
  fire: Fire;
  trouble: Trouble;
  touch: boolean;
  small: boolean;
  /** Get a scene's shaders ready ahead of time. */
  warm(s: Scene): Promise<void>;
  move(s: Scene): void;
  pose(dt: number, c: Controls): void;
  seen(id: string): boolean;
  home(): void;
  /** Something was achieved: see if that opened a new tin of paint. */
  earned(): void;
};
type Mode = 'space' | 'ground' | 'trial' | 'tunnel';
const K = (k: string) => `<kbd>${k}</kbd>`,
  WARM = new Color('#fff1d6'),
  COOL = new Color('#414b84'),
  v = new Vector3(),
  f = new Vector3(),
  was = new Vector3();
const FLAME: [number, number, number] = [1, 0.5, 0.1],
  SMOKE: [number, number, number] = [0.24, 0.22, 0.28],
  FROST: [number, number, number] = [0.82, 0.94, 1];

/** Everything that happens once you have left home: the ship, the worlds, the race, the hole, and all the ways to break things. */
export class Voyage {
  mode: Mode = 'space';
  ship: Ship;
  ground: Ground | null = null;
  trial: Trial | null = null;
  private maker: Promise<typeof make> | null = null;
  tunnel: Tunnel | null = null;
  private world = '';
  private T = 0;
  private t = 0;
  private msg = '';
  private msgT = 0;
  private fix = 0;
  private morph = -1;
  private leaving = 0;
  private burn = 0;
  private beltT = 0;
  private warned = 0;
  private over = false;
  private downT = -1;
  private nearT = 0;
  constructor(private x: Ctx) {
    this.ship = new Ship(x.ink);
    this.ship.g.visible = false;
    x.plane.g.add(this.ship.g);
  }
  get scene(): Scene {
    return this.mode === 'ground'
      ? this.ground!.scene
      : this.mode === 'trial'
        ? this.trial!.scene
        : this.mode === 'tunnel'
          ? this.tunnel!.scene
          : this.x.space.scene;
  }
  private get calm() {
    return this.x.rig.calm;
  }
  /** Change scene at the height of a jump. */
  private hop(mid: () => void, up = 0.5) {
    const { jump, snd } = this.x;
    if (jump.half) return;
    snd.jump();
    jump.start(mid, up);
  }
  private say(t: string) {
    this.msg = t;
  }

  /** Out of the atmosphere: the biplane folds away and the ship snaps together around the pilot. */
  enter() {
    this.mode = 'space';
    this.t = 0;
    this.morph = 0;
    this.ship.whole();
    this.ship.g.visible = false;
    this.x.plane.body.visible = true;
    this.x.plane.body.scale.setScalar(1);
    this.leaving = 0;
    this.fix = 0;
  }
  /** Everything put away, ready to be a biplane again. */
  quit() {
    this.dropTrial();
    this.dropGround();
    this.mode = 'space';
    this.ship.whole();
    this.ship.g.visible = false;
    this.x.plane.body.visible = true;
    this.x.plane.body.scale.setScalar(1);
    this.x.rig.floor = null;
    this.x.rig.shot = null;
    this.x.rig.lift = 0;
    this.x.trouble.douse();
    this.x.ui.heat(0, false, false);
    this.x.ui.race(null);
    this.x.ui.card('', null);
  }
  private dropTrial() {
    this.trial?.dispose();
    this.trial = null;
    this.x.rig.plain();
    this.x.rig.roof = null;
    this.x.ui.brake();
    this.x.ui.race(null);
  }
  private dropGround() {
    this.ground?.dispose();
    this.ground = null;
    this.world = '';
  }

  /* ---------- going places ---------- */
  private prepare(id: string) {
    if (this.world === id) return;
    const w = worldOf(id);
    if (!w) return;
    this.dropGround();
    const S = this.x.space,
      p = w.parent && S.bodies.find((b) => b.id === w.parent![0]);
    this.world = id;
    this.ground = new Ground(w, this.x.ink, {
      map: p ? (p.mat.uniforms.map.value as never) : undefined,
      stars: S.starPts,
      milky: S.milky,
      small: this.x.small,
      flagged: !!save.lands?.includes(id),
    });
  }
  land(id: string) {
    if (this.mode !== 'space' || this.x.jump.half || !worldOf(id)) return;
    this.x.space.goal = null;
    this.prepare(id);
    this.hop(() => this.touchIn());
  }
  private touchIn() {
    const { sim, rig, ui, trouble } = this.x,
      G = this.ground!;
    this.dropTrial();
    this.ship.g.visible = true;
    G.enter(sim);
    this.mode = 'ground';
    this.t = 0;
    this.downT = -1;
    this.leaving = 0;
    trouble.safe = 2;
    this.x.move(G.scene);
    rig.shot = null;
    rig.free = true;
    rig.floor = (x, z) => G.height(x, z);
    rig.cut(sim);
    ui.chip('Back to space', 'Tap to leave');
    ui.race(null);
    const n = this.x.space.get(this.world).name;
    void this.letters();
    ui.banner({ title: n, place: G.w.deck ? 'Coming in over the clouds' : 'Coming in to land' });
  }
  private liftOut() {
    const { space, sim, rig, ui } = this.x,
      id = this.world;
    this.hop(() => {
      this.mode = 'space';
      this.t = 20;
      space.beside(id, sim);
      this.x.move(space.scene);
      rig.shot = null;
      rig.floor = null;
      rig.free = true;
      rig.cut(sim);
      ui.chip('Earth', 'Tap to go home');
      ui.race(null);
    });
  }
  /** Fetch the challenges. They are a file of their own, so nobody waits for them who only came to look around. */
  challenges() {
    return (this.maker ??= import('./trials').then(
      (m) => m.make,
      (e) => {
        this.maker = null;
        throw e;
      },
    ));
  }
  /** Start a challenge from wherever you are. */
  async startTrial(id: TrialId) {
    const def = trialOf(id);
    if (!def || this.asked || this.x.jump.half) return;
    this.asked = true;
    try {
      const make = await this.challenges();
      if (!this.x.space.on || this.x.jump.half) return;
      if (this.trial?.def.id !== id) this.prepare(id);
      this.hop(() => this.begin(id, make), 0.55);
    } catch {
      this.say('That did not load. Check your connection and try again');
    } finally {
      this.asked = false;
    }
  }
  private asked = false;
  /** Straight into a challenge, with the scene change already covered by a jump. */
  begin(id: TrialId, build: typeof make) {
    const { sim, rig, ui, ink, small, touch, plane } = this.x,
      def = trialOf(id)!;
    const first = this.trial?.def.id !== id;
    if (first) {
      this.dropTrial();
      this.prepare(id);
      this.ground!.finish();
      this.trial = build(id, { ink, ground: this.ground, small, calm: rig.calm, touch });
      if (this.trial.scene === this.ground!.scene) this.ground!.scene.add(this.trial.g);
      if (this.trial.machine) plane.g.add(this.trial.machine.g);
    }
    const T = this.trial!;
    this.mode = 'trial';
    this.t = 0;
    this.over = false;
    this.leaving = 0;
    this.morph = -1;
    plane.body.visible = false;
    this.ship.whole();
    this.ship.g.visible = !T.machine;
    this.x.trouble.douse();
    this.x.trouble.safe = 0;
    T.lead = first ? 2.4 : 0;
    T.start(sim);
    this.x.move(T.scene);
    rig.shot = null;
    rig.free = true;
    T.look(rig);
    const S = T as unknown as { bed?: unknown; roof?: unknown },
      own = (f: unknown) => (typeof f === 'function' ? (f as (x: number, z: number) => number) : null);
    rig.floor = own(S.bed) ?? (id === 'mars' ? () => 0 : this.ground!.level);
    rig.roof = own(S.roof);
    rig.cut(sim);
    ui.brake(T.brake);
    ui.chip(`Back to ${def.world.replace(/^The /, 'the ')}`, 'Tap to stop');
    ui.card('', null);
    if (first) ui.banner({ title: def.name, place: def.goal });
  }
  private fall() {
    const { sim, rig, ui, snd } = this.x;
    snd.fall();
    this.x.jump.start(() => {
      this.tunnel ??= new Tunnel();
      this.tunnel.enter(sim);
      this.mode = 'tunnel';
      this.t = 0;
      this.x.move(this.tunnel.scene);
      rig.free = true;
      rig.cut(sim);
      ui.chip('Falling', 'You will come out');
      this.x.trouble.douse();
    }, 0.45);
  }
  private comeOut() {
    const { space, sim, rig, ui } = this.x;
    this.hop(() => {
      this.mode = 'space';
      this.t = 20;
      space.beside('sign', sim);
      this.x.move(space.scene);
      rig.cut(sim);
      ui.chip('Earth', 'Tap to go home');
      this.say('You came out by the edge of the map');
      setTimeout(() => this.x.seen('hole'), 1600);
    });
  }
  /** The chip in the corner, R and Escape: one step back towards home. */
  back() {
    if (this.x.jump.half) return;
    if (this.mode === 'space') this.x.home();
    else if (this.mode === 'ground') this.liftOut();
    else if (this.mode === 'trial') this.hop(() => this.touchIn());
  }
  cool() {
    const { trouble, sparks, snd, sim, inp } = this.x;
    if (this.mode === 'trial' || (!trouble.fire && trouble.heat < 0.1)) return;
    trouble.chill();
    this.burn = 0;
    snd.cool();
    inp.buzz(60, 0.3);
    sparks.burst(v.copy(sim.pos).setY(sim.pos.y + 2), 150, 17, FROST, 1, 0.7, 0);
    this.say('Cooled down. That lasts a few seconds');
  }
  /** The main button on the card, from the keyboard. */
  key(k: string) {
    if (k === 'KeyC') {
      this.cool();
      return true;
    }
    if (k === 'KeyR' || k === 'Escape') {
      this.back();
      return true;
    }
    if (k === 'KeyL' || (k === 'Enter' && document.activeElement === document.body)) {
      if (this.mode === 'ground' && !this.ground!.down) this.ground!.land();
      else this.x.ui.press();
      return true;
    }
    return false;
  }

  /* ---------- getting hurt ---------- */
  private hurt(side: number, why: string) {
    const { trouble, sim, snd, rig, inp, sparks } = this.x;
    if (trouble.safe > 0) return false;
    trouble.safe = 1.6;
    this.fix = 24;
    const at = v.copy(sim.pos).add(f.set(Math.cos(sim.yaw) * side * 4.5, 2, -Math.sin(sim.yaw) * side * 4.5));
    sparks.burst(at, 46, 20, [1, 0.86, 0.5], 0.7, 0.55, 0);
    sparks.burst(at, 34, 9, FLAME, 1.1, 1.1, 0);
    sparks.burst(at, 20, 6, SMOKE, 1.8, 2.2, 0);
    rig.shake = this.calm ? 0 : 2;
    inp.buzz(220, 1);
    snd.bonk();
    if (sim.rollT === 0) {
      sim.rollT = 1e-4;
      sim.rollDir = side < 0 ? 1 : -1;
    }
    const V = sim
        .forward(new Vector3())
        .multiplyScalar(this.mode === 'space' ? this.x.space.v : this.mode === 'trial' ? sim.speed * 1.5 : this.ground!.speed),
      id = this.ship.tear(side > 0 ? 'A' : side < 0 ? 'B' : 'T', this.scene, V);
    if (id) {
      snd.rip();
      const n = this.ship.lost.length;
      this.say(
        n === 1
          ? `${why} ${id === 'T' ? 'The tail is gone' : 'One side is gone'}. The rest still flies`
          : n === 2
            ? `${why} Another piece gone`
            : `${why} Only the cockpit is left, and it still flies`,
      );
    } else this.say(`${why} Nothing left to lose`);
    return true;
  }
  private ablaze(why: string) {
    if (!this.x.trouble.ignite()) return;
    this.burn = 0;
    this.x.snd.ignite();
    this.say(`${why} ${this.x.touch ? 'Tap Cool down' : `Press ${K('C')} to cool down`}`);
    setTimeout(() => this.x.seen('fire'), 900);
  }

  /* ---------- every frame ---------- */
  step(dt: number, c0: Controls, pause: boolean) {
    const X = this.x,
      ship = this.ship,
      { sim, rig, ui, snd, sparks, trouble, plane, jump } = X,
      P = sim.pos;
    this.T += dt;
    this.t += dt;
    const held = jump.half;
    let c = held ? { ...c0, turn: 0, pitch: 0, power: 0, brake: false, roll: 0 } : c0;
    const d = pause ? 0 : dt;
    U.uFog.value = U.uWet.value = U.uBolt.value = 0;
    const gw = this.mode === 'ground' ? this.ground!.w : null;
    U.uLight.value.copy(gw ? this.lightC.set(gw.light) : WARM);
    U.uShade.value.copy(gw ? this.shadeC.set(gw.shade).lerp(COOL, 0.35) : COOL);
    let warm = 0,
      power = 0.4,
      legs = false;
    if (!pause) {
      if (this.mode === 'space') warm = this.inSpace(d, c);
      else if (this.mode === 'ground') {
        const o = this.onGround(d, c);
        warm = o;
        legs = this.ground?.down || (this.ground?.auto ?? false) || c.brake;
      } else if (this.mode === 'trial') this.inTrial(d, c);
      else if (this.tunnel!.step(d, c, sim) && !jump.on) this.comeOut();
    }
    X.pose(d, c);
    const lost = ship.lost.length;
    plane.g.rotation.z += Math.sin(this.T * 5.3) * 0.035 * lost + (this.trial ? rig.way.tilt : 0);
    plane.g.rotation.x += Math.sin(this.T * 4.1) * 0.02 * lost;
    plane.g.updateMatrixWorld();
    // becoming a ship
    if (this.morph >= 0) {
      this.morph += d;
      const m = this.morph;
      if (m > 0.75) {
        const k = 1 - clamp((m - 0.75) / 0.32);
        plane.body.scale.setScalar(Math.max(0.001, k * k));
        if (!ship.g.visible) {
          ship.g.visible = true;
          ship.assemble();
          snd.whoosh();
          if (!this.calm)
            for (let i = 0; i < 70; i++) {
              const a = Math.random() * 6.283,
                r = 9;
              sparks.emit(
                P.x + Math.cos(a) * r,
                P.y + 2 + Math.sin(a) * r,
                P.z,
                -Math.cos(a) * 16,
                -Math.sin(a) * 16,
                0,
                [1, 0.86, 0.6],
                0.5,
                0.5,
                0,
              );
            }
        }
        if (k <= 0) {
          plane.body.visible = false;
          this.morph = -1;
          snd.clank();
          setTimeout(() => snd.clank(), 200);
          setTimeout(() => snd.clank(), 400);
        }
      }
    }
    rig.lift = innerHeight > innerWidth * 1.2 && this.x.ui.carded ? (this.mode === 'ground' ? 0.2 : 0.1) : 0;
    const S = X.space;
    power =
      this.mode === 'space'
        ? 0.25 + clamp(S.v / 420) * 0.9
        : this.mode === 'trial'
          ? this.trial!.power
          : this.mode === 'tunnel'
            ? 0.9
            : this.ground?.down && !this.leaving
              ? 0
              : 0.35 + (this.ground?.speed ?? 0) / 130;
    ship.update(d, { power: power + sim.boost * 0.3, land: legs }, (p) => {
      sparks.emit(p.x, p.y, p.z, 0, 0, 0, Math.random() < 0.5 ? FLAME : SMOKE, 0.9, 1, 0);
    });
    if (lost && !pause && (this.fix -= dt) < 0) {
      ship.repair();
      snd.clank();
      this.fix = 24;
      this.say('Spare parts are on. Good as new');
    }
    // heat and fire
    const hot = trouble.heat;
    trouble.update(d, warm);
    if (hot < 0.55 && trouble.heat >= 0.55 && !trouble.fire)
      this.say(this.mode === 'space' ? 'Very hot. Turn away from the Sun' : 'The hull is heating up');
    if (trouble.heat >= 1 && !trouble.fire) this.ablaze('You caught fire.');
    X.fire.update(d, trouble.fire || !!this.trial?.flames);
    if (trouble.fire && !pause) {
      this.burn += dt;
      if (warm > 0 && this.burn > 6) {
        this.burn = 0;
        this.hurt(Math.random() < 0.5 ? 1 : -1, 'It burned through.');
      } else if (warm <= 0 && this.burn > 14) {
        trouble.douse();
        this.say(this.mode === 'space' ? 'The fire went out. There is no air up here to feed it' : 'The fire burned out');
      }
      sim.forward(f);
      if (Math.random() < dt * 60)
        sparks.emit(
          P.x - f.x * 5 + rand(3),
          P.y + 2 + rand(2),
          P.z - f.z * 5 + rand(3),
          rand(5) - f.x * 6,
          3 + rand(4),
          rand(5) - f.z * 6,
          Math.random() < 0.55 ? FLAME : SMOKE,
          1.1,
          0.6,
          -4,
        );
    }
    if (this.trial) ui.heat(this.trial.gauge, false, true);
    else ui.heat(trouble.heat, trouble.fire, trouble.ice > 0);
    sparks.update(d);
    rig.update(sim, dt, this.T);
    jump.update(dt, rig.cam);
    if (!X.space.on) return;
    this.hud(dt, pause, held);
    snd.frame(dt, {
      throttle: (this.mode === 'ground' && this.ground?.down ? 0 : sim.throttle) * 0.6,
      speed: 14,
      alt: 1e4,
      running: true,
      rain: 0,
      quiet: pause || (this.mode === 'ground' && !!this.ground?.down),
      ground: false,
      night: 1,
      coast: 0,
    });
  }
  private lightC = new Color();
  private shadeC = new Color();

  private inSpace(dt: number, c: Controls) {
    const { space: S, sim, rig, sparks, jump } = this.x,
      P = sim.pos;
    was.copy(P);
    const lost = this.ship.lost.length;
    const home = S.step(dt, c, sim, rig.cam.position, lost);
    rig.carry(was.subVectors(P, was));
    sim.forward(f);
    if (S.ice)
      for (let i = 0; i < 6; i++)
        sparks.emit(
          P.x + f.x * 70 + rand(70),
          P.y + f.y * 70 + rand(40),
          P.z + f.z * 70 + rand(70),
          0,
          0,
          0,
          Math.random() > 0.5 ? [0.92, 0.84, 0.7] : [0.8, 0.84, 0.9],
          1.4,
          0.25 + Math.random() * 0.8,
          0,
        );
    for (const e of S.ev.splice(0)) {
      if (jump.half || (S.safe && e.type !== 'hole')) continue;
      if (e.type === 'land') this.land(e.id);
      else if (e.type === 'hole') this.fall();
      else if (e.type === 'rock') {
        sparks.burst(e.p, 60, 24, [0.5, 0.42, 0.36], 1.6, 1.5, 0);
        this.hurt(e.side, 'A rock got you.');
      } else if (e.type === 'craft') {
        if (this.hurt(e.side, e.id === 'iss' ? 'You hit the space station.' : 'You hit it.')) {
          S.v = 40;
          this.ablaze(e.id === 'iss' ? 'You hit the space station and caught fire.' : 'That started a fire.');
        }
      }
    }
    if (S.belt2) {
      this.beltT += dt;
      if (this.beltT > 0.6 && this.warned < 1) {
        this.warned = 1;
        this.say('The asteroid belt. Mind the rocks');
      }
    } else this.beltT = 0;
    const hd = S.holeD / RS;
    if (hd < 7) {
      rig.shake = Math.max(rig.shake, this.calm ? 0 : (7 - hd) * 0.07);
      if (!this.calm && !jump.on) this.x.jump.spikes.k = smooth(4.5, 1.2, hd) * 0.5;
      if (this.warned < 2) {
        this.warned = 2;
        this.say('It has you now. Hold on');
      }
    } else if (!jump.on) this.x.jump.spikes.k = 0;
    if (jump.half && this.ground && !this.ground.ready) this.ground.tick(5);
    const N = jump.half ? null : S.near;
    if (N && worldOf(N.id)) {
      this.nearT += dt;
      if (this.nearT > 0.5) this.prepare(N.id);
      if (this.world === N.id && this.ground && !this.ground.ready && this.ground.tick(3)) void this.x.warm(this.ground.scene);
    } else this.nearT = 0;
    if (home && !jump.on) this.x.home();
    return S.safe ? 0 : smooth(1.52, 1.18, P.length() / SUN) * 0.42;
  }

  private onGround(dt: number, c: Controls) {
    const { sim, rig, sparks, snd, ui, seen } = this.x,
      G = this.ground!,
      P = sim.pos,
      w = G.w;
    if (this.leaving) {
      this.leaving += dt;
      P.y += Math.pow(this.leaving, 2) * 26 * dt;
      sim.pitch = lerp(sim.pitch, 0.5, damp(1.5, dt));
      if (this.leaving > 1.5 && !this.x.jump.on) {
        this.leaving = 0;
        this.liftOut();
      }
      this.puff(6, w.dust, 16);
      return 0;
    }
    was.copy(P);
    const e = G.step(dt, c, sim);
    if (!rig.shot) rig.carry(was.subVectors(P, was));
    const alt = P.y - G.height(P.x, P.z);
    if (!G.down && alt < 16 && (!w.deck || Math.hypot(P.x, P.z) < 27)) this.puff(Math.random() < dt * 60 ? 2 : 0, w.dust, 13);
    if (e === 'down') {
      snd.settle();
      rig.shake = this.calm ? 0 : 0.5;
      this.puff(46, w.dust, 15);
      this.downT = 0;
      rig.ly = rig.lp = 0;
      rig.shot = G.frame(P, rig.portrait);
      this.ship.repair();
      if (this.x.trouble.douse()) this.say('Down safely, and the fire is out');
    } else if (e === 'up') {
      rig.shot = null;
      this.downT = -1;
      snd.rev();
      this.puff(30, w.dust, 15);
    } else if (e === 'out') this.liftOut();
    else if (e === 'soft') {
      this.say('No ground down there, only cloud. The deck is the one place to land');
      sparks.burst(P, 50, 14, w.dust, 1.2, 2, 2);
      snd.poof();
    }
    if (this.downT >= 0) {
      const a = this.downT;
      this.downT += dt;
      if (a < 0.9 && this.downT >= 0.9) {
        const all = (save.lands ??= []),
          fresh = !all.includes(w.id);
        if (G.plant()) {
          snd.stamp();
          this.puffAt(G.flag.position, 14, w.dust, 6);
        }
        if (fresh) {
          all.push(w.id);
          persist();
          snd.found();
          ui.ticket(
            `Landed on ${this.x.space.get(w.id).name.replace(/^The /, 'the ')}`,
            `${all.length} of ${WORLDS.length} worlds`,
          );
          if (all.length === WORLDS.length)
            setTimeout(() => {
              if (seen('allworlds')) snd.win();
            }, 2600);
          else if (all.length === 1) setTimeout(() => seen('landed'), 2600);
        }
      }
    }
    return w.hot && !G.down ? 0.022 : 0;
  }
  private puff(n: number, c: [number, number, number], sp: number) {
    this.puffAt(this.x.sim.pos, n, c, sp);
  }
  private puffAt(p: Vector3, n: number, c: [number, number, number], sp: number) {
    const G = this.ground,
      y = G ? G.height(p.x, p.z) : p.y;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        k = sp * (0.5 + Math.random() * 0.7);
      this.x.sparks.emit(
        p.x + Math.cos(a) * 2,
        y + 0.3,
        p.z + Math.sin(a) * 2,
        Math.cos(a) * k,
        1 + Math.random() * 3,
        Math.sin(a) * k,
        c,
        0.9 + Math.random() * 0.5,
        0.9,
        2,
      );
    }
  }

  private inTrial(dt: number, c: Controls) {
    const { sim, ui, snd, sparks, rig, inp } = this.x,
      T = this.trial!,
      P = sim.pos;
    was.copy(P);
    T.step(dt, c, sim, this.ship.lost.length);
    if (T.moved) {
      T.moved = false;
      rig.cut(sim);
    } else rig.carry(was.subVectors(P, was));
    for (const e of T.ev.splice(0)) {
      if (e.type === 'count') {
        ui.count(String(e.n));
        snd.tick();
        snd.gate(0);
      } else if (e.type === 'go') {
        ui.count('Go');
        snd.win();
      } else if (e.type === 'good') {
        snd.gate(e.n % 5);
        inp.buzz(20, 0.2);
        sparks.burst(e.at ?? v.copy(P).setY(P.y + 2), 34, 24, [1, 0.8, 0.35], 0.6, 0.5, 0);
      } else if (e.type === 'say') this.say(e.text);
      else if (e.type === 'beep') snd.beep(e.k);
      else if (e.type === 'thump') {
        snd.thump(e.k);
        rig.shake = Math.max(rig.shake, this.calm ? 0 : e.k * 0.9);
        inp.buzz(40, e.k * 0.6);
        if (T.scene === this.ground?.scene) this.puff(Math.round(8 + e.k * 16), this.ground.w.dust, 10);
      } else if (e.type === 'boom') {
        const near = clamp(1 - e.at.distanceTo(P) / 160);
        snd.boom(0.15 + near * 0.5);
        rig.shake = Math.max(rig.shake, this.calm ? 0 : near * 0.9);
        sparks.burst(e.at, 26, 26, FLAME, 1, 1.4, 22);
        sparks.burst(e.at, 10, 12, SMOKE, 1.6, 2.4, 0);
      } else if (e.type === 'burst') {
        if (e.n > 4) sparks.burst(e.at, e.n, e.sp, e.c, 1.1, e.size ?? 0.9, 6);
        else
          for (let i = 0; i < e.n; i++)
            sparks.emit(
              e.at.x + rand(2),
              e.at.y,
              e.at.z + rand(2),
              rand(e.sp),
              Math.random() * e.sp * 0.7,
              rand(e.sp),
              e.c,
              0.9,
              e.size ?? 0.7,
              e.size && e.size < 0.5 ? -4 : 1,
            );
      } else if (e.type === 'hit') {
        sparks.burst(v.copy(P).setY(P.y + 1.5), 26, 18, this.ground?.w.dust ?? SMOKE, 0.9, 1, 12);
        if (e.why && this.hurt(e.side, e.why)) continue;
        snd.bonk();
        inp.buzz(120, 0.8);
        rig.shake = Math.max(rig.shake, this.calm ? 0 : 1.1);
      } else this.finish(e.score, e.note);
    }
    if (!this.over) ui.race(T.hud(save.best?.[T.def.id]));
  }
  /** The result, the medal, and where that puts you on the board. */
  private finish(score: number | null, note: string) {
    const { ui, snd, sim, sparks, seen } = this.x,
      def = this.trial!.def,
      P = sim.pos;
    this.over = true;
    ui.race(null);
    const again = { label: 'Go again', run: () => void this.startTrial(def.id) };
    if (score === null) {
      snd.fall();
      ui.card('result' + this.T, { title: 'So close', text: note, small: def.name, btns: [again] });
      return;
    }
    const { old, better } = net.keep(def.id, score),
      m = medal(def, score),
      title = `${show(def, score)}${m < 3 ? `, ${MEDALS[m].toLowerCase()}` : ''}`,
      text = `${note} ${better ? (old === undefined ? 'That is your score to beat.' : 'Your best yet.') : `Your best is ${show(def, old!)}.`}`,
      next = m > 0 ? `${MEDALS[m - 1]} is ${show(def, def.par[m - 1])}.` : 'Nothing better to win here than your own time.';
    snd.win();
    if (m < 3) setTimeout(() => snd.cheer(), 300);
    for (let i = 0; i < 90; i++)
      sparks.emit(
        P.x + rand(24),
        P.y + 6 + rand(12),
        P.z + rand(24),
        rand(22),
        10 + rand(12),
        rand(22),
        [
          [1, 0.35, 0.12],
          [1, 0.8, 0.35],
          [0.96, 0.92, 0.82],
        ][i % 3] as [number, number, number],
        2.2,
        0.7,
        9,
      );
    const btns = [again, { label: 'Leaderboard', run: () => ui.scores(def.id) }],
      card = (small: string) => ui.card('result', { title, text, small, btns, medal: m });
    ui.card('', null);
    card(next);
    if (better)
      void net.post(def.id).then((b) => {
        if (b?.rank && net.online && this.over && this.trial?.def === def) {
          ui.card('', null);
          card(`${next} You are number ${b.rank} of ${b.total}.`);
        }
      });
    setTimeout(() => {
      if (def.id === 'mars') seen('run');
      this.x.earned();
    }, 1500);
  }
  /** Put up what people wrote here. */
  async letters() {
    const id = this.world,
      l = await net.notes(id);
    if (this.world === id) this.ground?.post(l);
  }
  honk() {
    this.trial?.honk(this.trial.clock);
  }

  private hud(dt: number, pause: boolean, held: boolean) {
    const { ui, space: S, rig, sim, snd, seen, touch } = this.x,
      P = sim.pos,
      sp = this.mode === 'space';
    const at = { x: P.x, y: P.y, z: P.z, yaw: sim.yaw },
      N = sp ? S.near : null,
      ready = this.t > 3 && !held;
    ui.worlds(rig.cam, at, S.spots, sp && !pause && ready, N?.id ?? '', S.goal?.id ?? '');
    if (sp) {
      const found = (save.worlds ??= []);
      if (N && ready && !found.includes(N.id)) {
        found.push(N.id);
        persist();
        snd.found();
        if (S.spots.every((s) => !s.planet || found.includes(s.id)))
          setTimeout(() => {
            if (seen('tour')) snd.win();
          }, 2600);
      }
      const n = found.filter((q) => S.spots.some((s) => s.id === q)).length;
      if (N && ready) {
        const w = worldOf(N.id),
          b = w
            ? [
                { label: w.deck ? 'Land on the deck' : 'Land here', run: () => this.land(N.id) },
                { label: trialOf(N.id)!.name, run: () => void this.startTrial(N.id as TrialId) },
              ]
            : N.id === 'earth'
              ? [{ label: 'Go home', run: () => this.x.home() }]
              : [];
        ui.card(N.id + n, { title: N.name, text: N.fact, small: `${n} of ${S.spots.length} found`, btns: b });
      } else ui.card('', null);
    } else if (this.mode === 'ground') {
      const G = this.ground!;
      if (this.downT > 1.2 && !held && !this.leaving)
        ui.card('g' + G.w.id, {
          title: S.get(G.w.id).name,
          text: G.w.text,
          small: `${G.w.temp.replace(/°C/g, '<span class="deg">°C</span>')}. You weigh ${G.w.g}% of what you do at home.`,
          btns: [
            {
              label: 'Take off',
              run: () => {
                rig.shot = null;
                this.leaving = 0.01;
                snd.launch();
              },
            },
            { label: trialOf(G.w.id)!.name, run: () => void this.startTrial(G.w.id as TrialId) },
            { label: 'Notes', run: () => ui.notes(G.w.id, S.get(G.w.id).name) },
          ],
        });
      else ui.card('', null);
    } else if (this.mode === 'tunnel') ui.card('', null);
    if (this.msg) {
      ui.hint(this.msg);
      this.msg = '';
      this.msgT = 3.6;
    } else if ((this.msgT -= dt) < 0) ui.hint(this.line(touch, held));
  }
  private line(touch: boolean, held: boolean): string {
    const t = this.t,
      S = this.x.space;
    if (held) return '';
    if (this.mode === 'tunnel') return t < 5 ? 'Inside, there is only work. Steer to look closer' : '';
    if (this.mode === 'trial') return this.trial!.clock < 7 && !this.over ? this.trial!.help(touch) : '';
    if (this.mode === 'ground') {
      const G = this.ground!;
      if (G.down) return this.downT > 1.5 ? (touch ? 'Push up on the left to fly around' : `Hold ${K('W')} to fly around`) : '';
      if (G.edge > 0) return 'Turning back towards the landing site';
      if (G.auto) return t > 1.5 ? 'Landing by itself. Steer to take over' : '';
      return touch ? 'Hold Slow to land. Climb high to leave' : `Hold ${K('Space')} to land anywhere. Climb high to leave`;
    }
    if (t < 4) return '';
    if (S.goal) return `Flying to ${S.goal.name}`;
    return t < 11
      ? touch
        ? 'Drag to steer. Tap a name to be flown there'
        : `${K('W')} ${K('A')} ${K('S')} ${K('D')} to steer, or tap a name to be flown there`
      : t < 17
        ? 'You can land on every world you see'
        : t < 23
          ? 'Fly into Earth when you want to go home'
          : '';
  }
}
const rand = (n: number) => (Math.random() - 0.5) * n;
