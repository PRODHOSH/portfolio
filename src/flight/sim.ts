import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, damp, lerp, smooth, wrap } from '../core/math';
import { heightAt, ISLANDS, PLATEAU, RUN, toLocal, toWorld, type Island } from '../world/islands';

export type Controls = { turn: number; pitch: number; power: number; brake: boolean; roll: number; set?: number | null };
export type SimEvent =
  | { type: 'landed'; island: Island; score: number; sink: number }
  | { type: 'stopped'; island: Island }
  | { type: 'takeoff' }
  | { type: 'bonk' }
  | { type: 'skip' }
  | { type: 'ditched' }
  | { type: 'edge' }
  | { type: 'space' }
  | { type: 'rolled' }
  | { type: 'arrived'; island: Island };
export const CENTER = { x: -60, z: -90, r: 1120 };
const REST = 0.05;
/** Where the throttle settles when nobody touches it: a relaxed sightseeing pace. */
export const CRUISE = 0.45;
export const axisYaw = (i: Island) => Math.atan2(Math.cos(i.rot), -Math.sin(i.rot));

type Auto = { curve: CatmullRomCurve3; len: number; s: number; v: number; island: Island; touched: boolean; rolled: boolean };
export class Sim {
  pos = new Vector3();
  yaw = 0;
  pitch = 0;
  bank = 0;
  speed = 0;
  vy = 0;
  throttle = 0;
  ground = true;
  bounce = 0;
  rollT = 0;
  rollDir = 1;
  assist = 0;
  assistIsland: Island | null = null;
  auto: Auto | null = null;
  frozen = false;
  flown = false;
  stun = 0;
  boost = 0;
  rollout = false;
  accel = 0;
  loose = false;
  /** Calm camera: no tricks on the visitor's behalf. */
  calm = false;
  private turn = 0;
  private pit = 0;
  private stopped = false;
  private held = false;
  private air = 0;
  private edge = 0;
  private lever = false;
  ev: SimEvent[] = [];
  solids: [number, number, number, number][] = [];
  constructor() {
    this.park(ISLANDS[0]);
  }
  park(i: Island) {
    const [x, z] = toWorld(i, -48, i.rz);
    this.pos.set(x, PLATEAU + REST, z);
    this.yaw = axisYaw(i);
    this.pitch = this.bank = this.speed = this.vy = this.throttle = 0;
    this.ground = true;
    this.stopped = true;
    this.auto = null;
    this.stun = 0;
    this.air = 0;
    this.boost = 0;
    this.rollout = false;
    this.lever = false;
  }
  /** Stop where we are, on the runway. */
  halt() {
    this.auto = null;
    this.speed = this.throttle = this.bank = this.pitch = 0;
    this.stopped = true;
    this.ground = true;
  }
  /** Still on the take-off key, and levelled out because of it. */
  get capped() {
    return this.held && this.pos.y > 46;
  }
  /** Back in the air, high over the water. */
  drop(x: number, y: number, z: number, yaw: number) {
    this.pos.set(x, y, z);
    this.yaw = yaw;
    this.pitch = -0.3;
    this.bank = this.vy = this.stun = this.boost = this.turn = this.pit = 0;
    this.speed = 62;
    this.throttle = CRUISE;
    this.air = 6;
    this.edge = 9;
    this.ground = false;
    this.stopped = false;
    this.held = this.lever = false;
    this.auto = null;
    this.rollT = 0;
    this.flown = true;
  }
  runwayAt(x = this.pos.x, z = this.pos.z) {
    for (const i of ISLANDS) {
      const [lx, lz] = toLocal(i, x, z);
      if (Math.abs(lx) < RUN.hl + 1 && Math.abs(lz - i.rz) < RUN.hw + 1.2) return i;
    }
    return null;
  }
  nearest() {
    let b = ISLANDS[0],
      d = 1e9;
    for (const i of ISLANDS) {
      const q = Math.hypot(i.x - this.pos.x, i.z - this.pos.z) - i.r;
      if (q < d) {
        d = q;
        b = i;
      }
    }
    return { island: b, d };
  }
  forward(o = new Vector3()) {
    return o.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
  }

  step(dt: number, c: Controls) {
    // a landed autopilot rolls to a stop by itself while you already look around
    if (this.frozen && !this.auto?.touched) {
      this.speed = lerp(this.speed, 0, damp(3, dt));
      this.throttle = lerp(this.throttle, 0, damp(3, dt));
      return;
    }
    if (this.auto) {
      if (this.auto.s > 12 && !this.auto.touched && (Math.abs(c.turn) > 0.5 || Math.abs(c.pitch) > 0.5)) {
        this.auto = null;
        this.ground = false;
        this.throttle = CRUISE;
        this.lever = false;
      } else return this.fly(dt);
    }
    this.turn = lerp(this.turn, c.turn, damp(7, dt));
    this.pit = lerp(this.pit, c.pitch, damp(5, dt));
    this.stun = Math.max(0, this.stun - dt);
    const v0 = this.speed;
    // One rule for speed: hold to go faster, hold to go slower, let go and the plane finds its own pace again.
    if (c.set != null) {
      this.lever = true;
      this.throttle += clamp(c.set - this.throttle, -dt * 2, dt * 2);
    } else if (c.brake) {
      this.lever = false;
      this.throttle = Math.max(0, this.throttle - dt * 1.6);
    } else if (c.power > 0) {
      this.lever = false;
      this.throttle = Math.min(1, this.throttle + dt * 1.5);
    } else if (!this.ground && !this.lever) this.throttle += clamp(CRUISE - this.throttle, -dt * 0.5, dt * 0.6);
    this.boost = lerp(this.boost, c.power > 0 && !this.ground ? 1 : 0, damp(5, dt));
    if (c.roll && !this.rollT && !this.ground) {
      this.rollT = 1e-4;
      this.rollDir = c.roll;
    }
    if (this.rollT) this.tumble(dt);
    if (this.ground) this.taxi(dt, c);
    else this.airborne(dt, c);
    this.accel = lerp(this.accel, (this.speed - v0) / Math.max(dt, 1e-3), damp(6, dt));
  }
  private tumble(dt: number) {
    this.rollT += dt / 0.85;
    if (this.rollT < 1) return;
    this.rollT = 0;
    this.ev.push({ type: 'rolled' });
  }
  private taxi(dt: number, c: Controls) {
    if (c.pitch > 0.2) c = { ...c, power: 1 };
    else if (c.pitch < -0.2) c = { ...c, brake: true }; // up means go, down means stop: one hand is enough
    this.throttle = clamp(this.throttle + (c.pitch > 0.2 ? dt * 0.9 : 0));
    if (c.brake) this.throttle = Math.max(0, this.throttle - dt * 2);
    const on = this.runwayAt(),
      rough = on ? 0 : 1,
      target = this.throttle * (rough ? 20 : 46);
    this.speed =
      target > this.speed
        ? Math.min(target, this.speed + (5 + this.throttle * 13) * dt)
        : lerp(this.speed, target, damp(c.brake ? 2.6 : 0.8 + rough, dt));
    if (c.brake) this.speed = Math.max(0, this.speed - 18 * dt);
    if (this.rollout) {
      // after touchdown the brakes look after themselves; the plane never hops back into the air
      if (c.pitch > 0.2 || c.power > 0) this.rollout = false;
      else {
        const room = Math.max(8, this.ahead() - 10),
          need = (this.speed * this.speed) / (2 * room);
        this.speed = Math.max(0, this.speed - clamp(need, on ? 7 : 13, 34) * dt);
        if (this.speed < 2) this.rollout = false;
      }
    }
    this.yaw -= this.turn * dt * 1.35 * smooth(0.4, 7, this.speed) * (1 - smooth(20, 42, this.speed) * 0.72);
    if (on && Math.abs(c.turn) < 0.1 && this.speed > 5) {
      const ya = axisYaw(on),
        d = Math.abs(wrap(this.yaw - ya)) < 1.571 ? 1 : -1,
        [, lz] = toLocal(on, this.pos.x, this.pos.z),
        want = (d > 0 ? ya : ya + Math.PI) + clamp((lz - on.rz) * d * 0.045, -0.2, 0.2),
        off = wrap(want - this.yaw);
      if (Math.abs(off) < 0.6) this.yaw += off * damp(1.8, dt);
    } // keeps you on the centreline
    this.pos.x += Math.sin(this.yaw) * this.speed * dt;
    this.pos.z += Math.cos(this.yaw) * this.speed * dt;
    this.push(true);
    const h = heightAt(this.pos.x, this.pos.z);
    if (h < 0.3) {
      this.ev.push({ type: 'ditched' });
      return;
    }
    const g = h + REST,
      drop = this.pos.y - g;
    this.bounce = lerp(this.bounce, 0, damp(4, dt));
    const nose = smooth(16, 26, this.speed) * Math.max(0, this.pit) * 0.16;
    this.pitch = lerp(this.pitch, nose, damp(5, dt));
    this.bank = lerp(this.bank, this.turn * -0.07 * smooth(4, 20, this.speed), damp(5, dt));
    if (
      (this.speed > 23 && this.pit > 0.25) ||
      (drop > 1.2 && this.speed > 20 && !this.rollout) ||
      (this.speed > 33 && !rough && this.throttle > 0.5 && !this.rollout)
    ) {
      this.ground = false;
      this.air = 0;
      this.vy = 1.5;
      this.pitch = Math.max(this.pitch, 0.07);
      this.stopped = false;
      this.flown = true;
      this.held = c.pitch > 0.2;
      this.ev.push({ type: 'takeoff' });
    } else this.pos.y = g + Math.abs(Math.sin(this.pos.x * 1.3 + this.pos.z)) * rough * Math.min(0.22, this.speed * 0.02);
    if (this.speed > 3) this.stopped = false;
    if (!this.stopped && this.speed < 0.7 && this.throttle < 0.05) {
      this.stopped = true;
      const n = this.nearest();
      if (n.d < 0) this.ev.push({ type: 'stopped', island: n.island });
    }
  }
  private airborne(dt: number, c: Controls) {
    this.air += dt;
    const P = this.pos;
    let turn = this.turn,
      pit = this.pit,
      slow = 1;
    if (c.pitch < 0.2) this.held = false;
    if (this.held) pit = Math.min(pit, 0.34) * (1 - smooth(34, 58, P.y)); // still holding the take-off key: climb gently, then level out
    if (Math.abs(turn) < 0.12 && !c.brake) {
      // hands off the stick: slip round towers and mountains instead of into them
      const sx = Math.sin(this.yaw),
        sz = Math.cos(this.yaw);
      let dodge = 0;
      for (const [x, z, r, h] of this.solids) {
        if (P.y > h + 3) continue;
        const dx = x - P.x,
          dz = z - P.z,
          f = dx * sx + dz * sz;
        if (f < 0 || f > this.speed * 2.2) continue;
        const l = dx * sz - dz * sx;
        if (Math.abs(l) < r + 5) {
          dodge = l > 0 ? 1 : -1;
          break;
        }
      }
      if (!dodge) {
        const probe = (a: number, d: number) => heightAt(P.x + Math.sin(this.yaw + a) * d, P.z + Math.cos(this.yaw + a) * d),
          d = this.speed * 2.4;
        if (Math.max(probe(0, d), probe(0, d * 1.7)) > P.y + 12)
          dodge = Math.max(probe(0.6, d), probe(0.4, d * 1.7)) > Math.max(probe(-0.6, d), probe(-0.4, d * 1.7)) ? 1 : -1;
      }
      turn = lerp(turn, dodge || turn, dodge ? 0.85 : 0);
    }
    // landing help: once you line up and come down, the island reels you in
    this.assist = lerp(this.assist, 0, damp(3, dt));
    this.assistIsland = null;
    let ax = 0,
      ay = 0;
    if (this.air > 5)
      for (const i of ISLANDS) {
        const [lx, lz] = toLocal(i, P.x, P.z),
          yA = axisYaw(i),
          rel = wrap(this.yaw - yA),
          dir = Math.abs(rel) < 1.571 ? 1 : -1,
          off = dir > 0 ? rel : wrap(rel - Math.PI),
          along = -lx * dir,
          across = lz - i.rz;
        if (along < -RUN.hl + 12 || along > 300 || Math.abs(across) > 18 + Math.max(0, along) * 0.38 || Math.abs(off) > 1.15)
          continue;
        const gs = PLATEAU + Math.max(0, along - 34) * 0.17,
          over = P.y - gs;
        if (over > 46 || ((this.boost > 0.4 || c.pitch > 0.35 || (this.lever && this.throttle > 0.8)) && !c.brake)) continue;
        const k =
          clamp(1.35 - Math.abs(off) / 1.15) *
          clamp(1.6 - Math.abs(across) / (45 + Math.max(0, along) * 0.35)) *
          smooth(300, 180, along);
        if (k < 0.08) continue;
        this.assistIsland = i;
        this.assist = Math.min(1, this.assist + dt * 1.6 * k);
        const want = (dir > 0 ? yA : wrap(yA + Math.PI)) + Math.atan2(across * dir, Math.max(34, along * 0.6));
        ax = clamp(wrap(want - this.yaw) * -2.4, -1, 1);
        ay = clamp((gs - P.y) * 0.05 - 0.17, -0.5, 0.4);
        slow = lerp(1, clamp((25 + Math.max(0, along - 20) * 0.09) / Math.max(20, this.speed), 0.45, 1), this.assist);
        break;
      }
    const A = this.assistIsland ? this.assist * 0.92 : 0;
    turn = lerp(turn, clamp(turn * 0.5 + ax, -1, 1), A);
    const out = Math.hypot(P.x - CENTER.x, P.z - CENTER.z) - CENTER.r;
    this.edge -= dt;
    if (out > 0) {
      const home = Math.atan2(CENTER.x - P.x, CENTER.z - P.z);
      turn = clamp(wrap(home - this.yaw) * -2, -1, 1);
      if (this.edge < 0) {
        this.edge = 9;
        this.ev.push({ type: 'edge' });
      }
    }
    const hNow = heightAt(P.x, P.z),
      agl = P.y - Math.max(0, hNow),
      low = 1 - smooth(2, 11, agl); // wings level themselves close to the ground
    this.bank = lerp(
      this.bank,
      -turn * 1.02 * (1 - low * 0.72) * smooth(10, 26, this.speed) -
        (this.stun > 0 ? Math.sin(this.stun * 16) * 0.35 * this.stun : 0),
      damp(5, dt),
    );
    this.yaw += Math.sin(this.bank) * dt * lerp(1.4, 1.0, smooth(24, 64, this.speed));
    const up = c.pitch > 0.3 && !this.held,
      ceil = up ? 0 : smooth(250, 310, P.y);
    /* keep pulling and the sky has no ceiling */ let want = pit * (pit > 0 ? 0.62 : 0.72);
    want = Math.min(want, lerp(0.62, -0.12, ceil));
    if (this.air < 2.4 && pit > -0.2) want = Math.max(want, 0.2);
    if (A < 0.2 && pit > -0.25 && !c.brake) {
      let top = -99;
      for (const s of [0.5, 1.1, 1.8, 2.6])
        top = Math.max(top, heightAt(P.x + Math.sin(this.yaw) * this.speed * s, P.z + Math.cos(this.yaw) * this.speed * s));
      if (top > 0) want = Math.max(want, clamp((top + 9 - P.y) * 0.045, -1, 0.6));
    } // sees a hill coming and eases over it
    if (hNow < 0 && !c.brake && want < 0) want = Math.max(want, Math.min(0, -(P.y - 2.6) * 0.06)); // diving at the sea turns into skimming it
    want = lerp(want, ay, A);
    const stall = 1 - smooth(13, 21, this.speed);
    want -= stall * 0.42 * (1 - A);
    this.pitch = lerp(this.pitch, want, damp(3.1, dt));
    const target = Math.max(23.5, (22 + this.throttle * 46) * slow * (c.brake && A < 0.3 ? 0.8 : 1)); // braking never drops you out of the sky
    this.speed +=
      (target - this.speed) * damp(target < this.speed ? (c.brake || A > 0.3 ? 1.5 : 0.8) : 1, dt) -
      Math.sin(this.pitch) * 11 * dt;
    this.speed = clamp(this.speed, 12, 84);
    const lift = lerp(this.speed * Math.sin(this.pitch) - stall * 6 * (1 - A), this.vy, 0.0);
    this.vy = lerp(this.vy, lift, damp(5, dt));
    if (hNow > 0.3 && this.stun <= 0) {
      const cap = -(1.1 + Math.max(0, P.y - hNow) * 0.62);
      if (this.vy < cap) this.vy = lerp(this.vy, cap, damp(14, dt));
    } // a cushion of air: every touchdown is gentle
    P.x += Math.sin(this.yaw) * Math.cos(this.pitch) * this.speed * dt;
    P.z += Math.cos(this.yaw) * Math.cos(this.pitch) * this.speed * dt;
    P.y += this.vy * dt;
    if (up && P.y > 325) this.ev.push({ type: 'space' });
    if (P.y > 345 && !this.loose) P.y = 345;
    this.push(false);
    const h = heightAt(P.x, P.z);
    if (h > 0.3 && P.y < h + REST) {
      const f = 6,
        ahead = heightAt(P.x + Math.sin(this.yaw) * f, P.z + Math.cos(this.yaw) * f),
        side = heightAt(P.x + Math.cos(this.yaw) * 3, P.z - Math.sin(this.yaw) * 3),
        flat = Math.abs(ahead - h) < 1.7 && Math.abs(side - h) < 1.3,
        sink = -this.vy;
      P.y = h + REST;
      if (flat && sink < 22) {
        const isle = this.runwayAt() ?? (this.nearest().d < 0 ? this.nearest().island : null),
          real = !!this.runwayAt();
        this.ground = true;
        this.rollout = true;
        this.lever = false;
        this.bounce = Math.min(1, sink / 6);
        this.throttle = 0;
        this.vy = 0;
        if (this.air > 3 && isle) {
          const [, lz] = toLocal(isle, P.x, P.z);
          this.ev.push({
            type: 'landed',
            island: isle,
            sink,
            score: Math.round(
              clamp(
                100 - Math.max(0, sink - 1.6) * 7 - Math.abs(this.bank) * 45 - (real ? Math.abs(lz - isle.rz) * 3 : 35),
                5,
                100,
              ),
            ),
          });
        }
      } else this.bonk(16);
    }
    if (h <= 0.3 && P.y < 0.7) {
      P.y = 0.7;
      if (this.speed > 25) {
        this.vy = 8 + this.speed * 0.06;
        this.pitch = 0.22;
        this.speed *= 0.84;
        this.stun = 0.5;
        this.ev.push({ type: 'skip' });
      } else this.ev.push({ type: 'ditched' });
    }
  }
  private bonk(up: number) {
    this.vy = up;
    this.pos.y += 0.6;
    this.pitch = 0.42;
    this.speed = Math.max(24, this.speed * 0.62);
    this.stun = 1.2;
    this.ground = false;
    this.ev.push({ type: 'bonk' });
  }
  private push(ground: boolean) {
    const P = this.pos;
    for (const [x, z, r, h] of this.solids) {
      if (P.y > h) continue;
      const dx = P.x - x,
        dz = P.z - z,
        d = Math.hypot(dx, dz);
      if (d > r + 1.4 || d < 1e-3) continue;
      P.x = x + (dx / d) * (r + 1.5);
      P.z = z + (dz / d) * (r + 1.5);
      const n = Math.atan2(dx, dz);
      if (ground) {
        this.speed *= 0.9;
      } else {
        this.yaw += wrap(n - this.yaw) * 0.45;
        this.bonk(17);
      }
      return;
    }
  }

  /** Final approach: which runway the nose is roughly pointing at, from which end, and how far out. */
  approach() {
    if (this.ground) return null;
    const P = this.pos;
    let best: { island: Island; dir: number; along: number } | null = null;
    for (const i of ISLANDS) {
      if (Math.hypot(P.x - i.x, P.z - i.z) > 520) continue;
      const [lx, lz] = toLocal(i, P.x, P.z),
        rel = wrap(this.yaw - axisYaw(i)),
        dir = Math.abs(rel) < 1.571 ? 1 : -1,
        off = dir > 0 ? rel : wrap(rel - Math.PI),
        along = -lx * dir;
      if (along < -30 || along > 430 || Math.abs(lz - i.rz) > 24 + along * 0.55 || Math.abs(off) > 1.2) continue;
      if (!best || along < best.along) best = { island: i, dir, along };
    }
    return best;
  }
  /** Runway left in front of the nose, or 0 off the runway. */
  ahead() {
    const i = this.runwayAt();
    if (!i) return 0;
    const [lx] = toLocal(i, this.pos.x, this.pos.z);
    return Math.abs(wrap(this.yaw - axisYaw(i))) < 1.571 ? RUN.hl - lx : RUN.hl + lx;
  }
  /** Autopilot: a hand-shaped route that takes off, cruises over anything in the way and lands on the centreline. */
  goTo(i: Island) {
    const p = this.pos.clone(),
      f = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)),
      pts = [p.clone()],
      add = (x: number, y: number, z: number) => pts.push(new Vector3(x, y, z));
    let last = p.clone();
    if (this.ground) {
      for (const [d, y] of [
        [34, 0],
        [64, 1.6],
        [112, 15],
        [175, 34],
      ])
        add(p.x + f.x * d, p.y + y, p.z + f.z * d);
      last = pts[pts.length - 1].clone();
    } else {
      add(p.x + f.x * 60, Math.max(30, p.y + 6), p.z + f.z * 60);
      last = pts[1].clone();
    }
    const at = (d: number, e: number): [number, number] => toWorld(i, d * e, i.rz),
      e =
        Math.hypot(at(260, 1)[0] - last.x, at(260, 1)[1] - last.z) < Math.hypot(at(260, -1)[0] - last.x, at(260, -1)[1] - last.z)
          ? 1
          : -1,
      fix = at(265, e),
      n = 4;
    for (let k = 1; k < n; k++) {
      const u = k / n,
        x = lerp(last.x, fix[0], u),
        z = lerp(last.z, fix[1], u);
      let top = 0;
      for (let a = 0; a < 12; a++)
        for (const r of [0, 34, 68]) top = Math.max(top, heightAt(x + Math.cos(a * 0.524) * r, z + Math.sin(a * 0.524) * r));
      const side = top > 95 ? 1 : 0,
        dx = fix[0] - last.x,
        dz = fix[1] - last.z,
        L = Math.hypot(dx, dz) || 1;
      add(x - (dz / L) * side * 170, side ? 74 : Math.max(52, top + 24), z + (dx / L) * side * 170);
    }
    for (const [d, y] of [
      [265, 44],
      [185, 27],
      [112, 12.5],
      [66, 3.4],
      [44, 0.35],
      [36, 0],
      [10, 0],
      [-22, 0],
      [-46, 0],
    ]) {
      const [x, z] = at(d, e);
      add(x, PLATEAU + REST + y, z);
    }
    const curve = new CatmullRomCurve3(pts, false, 'centripetal');
    curve.arcLengthDivisions = 600;
    this.auto = { curve, len: curve.getLength(), s: 0, v: Math.max(this.speed, 2), island: i, touched: false, rolled: false };
    this.stopped = false;
    this.assist = 0;
    this.assistIsland = null;
  }
  private fly(dt: number) {
    const a = this.auto!,
      left = a.len - a.s,
      roll = 92;
    const top = a.len > 900 ? 112 : 88,
      want = left > 390 ? top : left > roll ? lerp(30, top, smooth(roll, 390, left)) : Math.max(1.2, 30 * Math.sqrt(left / roll));
    a.v = want > a.v ? Math.min(want, a.v + 32 * dt) : lerp(a.v, want, damp(3.5, dt));
    a.s = Math.min(a.len, a.s + a.v * dt);
    const u = a.s / a.len,
      P = a.curve.getPointAt(u),
      T = a.curve.getTangentAt(Math.min(0.9999, u)),
      T2 = a.curve.getTangentAt(Math.min(1, (a.s + 14) / a.len));
    this.vy = (P.y - this.pos.y) / Math.max(dt, 1e-3);
    this.pos.copy(P);
    const y0 = this.yaw,
      yw = Math.atan2(T.x, T.z);
    this.yaw = y0 + wrap(yw - y0) * damp(9, dt);
    const curveRate = wrap(Math.atan2(T2.x, T2.z) - yw);
    const h = heightAt(P.x, P.z),
      onG = P.y < h + 0.4;
    this.bank = lerp(this.bank, onG ? 0 : clamp(curveRate * 3.6, -0.95, 0.95), damp(3, dt));
    this.pitch = lerp(this.pitch, onG ? 0 : Math.asin(clamp(T.y, -1, 1)) + (left < 170 ? 0.09 : 0), damp(6, dt));
    this.speed = a.v;
    // showing off, once, halfway there
    if (!a.rolled && a.len > 620 && a.s > a.len * 0.4) {
      a.rolled = true;
      if (!this.calm) {
        this.rollT = 1e-4;
        this.rollDir = this.bank > 0 ? -1 : 1;
      }
    }
    if (this.rollT) this.tumble(dt);
    this.throttle = lerp(this.throttle, left < 200 ? 0.12 : 0.8, damp(2, dt));
    if (!onG && this.ground) this.ev.push({ type: 'takeoff' });
    this.ground = onG;
    if (onG && left < 130 && !a.touched) {
      a.touched = true;
      this.ev.push({ type: 'landed', island: a.island, sink: 1, score: 100 });
    }
    if (left < 0.4) {
      this.auto = null;
      this.speed = 0;
      this.throttle = 0;
      this.stopped = true;
      this.ground = true;
      this.ev.push({ type: 'arrived', island: a.island });
    }
  }
}
