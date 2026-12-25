import { clamp, damp, lerp, wrap } from '../../core/math';
import type { Controls, Sim } from '../../flight/sim';

type Floor = (x: number, z: number) => number;
export type Feel = {
  /** Top speed, top speed with Shift, and how quickly it gets there. */
  top: number;
  boost: number;
  push: number;
  /** How fast a sideways slide dies out. Low is ice. */
  grip: number;
  turn: number;
  gravity: number;
  /** Distance between the axles, and between the wheels. */
  base: [number, number];
  /** Height it rides above the ground. */
  ride?: number;
};

/** Anything on wheels, or on a cushion of air. Momentum keeps its own direction, so it slides, and it leaves the ground off a crest. */
export class Drive {
  vx = 0;
  vz = 0;
  vy = 0;
  air = false;
  /** Seconds since the wheels last touched. */
  airT = 0;
  /** Speed along the nose, and sideways. */
  f = 0;
  slip = 0;
  steer = 0;
  /** How hard it just came down; read once. */
  thump = 0;
  private yawV = 0;
  constructor(public feel: Feel) {}
  reset() {
    this.vx = this.vz = this.vy = this.f = this.slip = this.yawV = this.thump = this.airT = this.steer = 0;
    this.air = false;
  }
  get speed() {
    return Math.hypot(this.vx, this.vz);
  }
  step(dt: number, c: Controls, s: Sim, h: Floor, limit = 1) {
    const o = this.feel,
      P = s.pos,
      ride = o.ride ?? 0,
      fx = Math.sin(s.yaw),
      fz = Math.cos(s.yaw),
      go = c.set != null ? c.set : c.pitch > 0 ? c.pitch : c.power > 0 ? 1 : 0,
      back = c.set == null && c.pitch < 0 ? -c.pitch : 0;
    let f = this.vx * fx + this.vz * fz,
      l = this.vx * fz - this.vz * fx,
      rate = -c.turn * 0.7;
    if (!this.air) {
      const top = (c.power > 0 ? o.boost : o.top) * limit;
      if (back) f = lerp(f, -o.top * 0.4 * back, damp(f > 0 ? 2.6 : 1.6, dt));
      else if (go) f = lerp(f, Math.max(top * go, 0), damp(f > top * go ? 1.4 : o.push, dt));
      else f *= Math.exp(-0.6 * dt);
      if (c.brake) f *= Math.exp(-1.5 * dt);
      const rise = (h(P.x + fx * 2.5, P.z + fz * 2.5) - h(P.x - fx * 2.5, P.z - fz * 2.5)) / 5;
      f -= clamp(rise, -1.2, 1.2) * Math.min(o.gravity, 26) * 0.7 * dt;
      l *= Math.exp(-(c.brake ? o.grip * 0.25 : o.grip) * dt);
      const k = clamp(Math.abs(f) / 15) * (1 - 0.38 * clamp(Math.abs(f) / o.boost));
      rate = -c.turn * o.turn * k * (f < -1 ? -1 : 1) * (c.brake ? 1.35 : 1);
    }
    this.yawV = lerp(this.yawV, rate, damp(9, dt));
    s.yaw = wrap(s.yaw + this.yawV * dt);
    this.steer = lerp(this.steer, -c.turn, damp(10, dt));
    this.f = f;
    this.slip = l;
    this.vx = f * fx + l * fz;
    this.vz = f * fz - l * fx;
    P.x += this.vx * dt;
    P.z += this.vz * dt;
    const g = h(P.x, P.z) + ride,
      vy = this.vy - o.gravity * dt,
      y = P.y + vy * dt;
    if (y > g + (this.air ? 0 : 0.35)) {
      // over a crest and nothing underneath
      this.air = true;
      this.airT += dt;
      this.vy = vy;
      P.y = y;
    } else {
      const up = clamp((g - P.y) / dt, -60, 60);
      if (this.air) {
        this.thump = Math.max(0, up - this.vy > 60 ? 60 : -this.vy);
        this.vy = 0;
        this.air = false;
      } else this.vy = lerp(this.vy, up, damp(16, dt));
      this.airT = 0;
      P.y = g;
    }
    // sit on the slope
    const [L, W] = o.base,
      a = Math.sin(s.yaw),
      b = Math.cos(s.yaw),
      at = (u: number, v: number) => h(P.x + a * u + b * v, P.z + b * u - a * v),
      pitch = this.air ? clamp(this.vy / 60, -0.4, 0.4) : Math.atan2(at(L / 2, 0) - at(-L / 2, 0), L),
      roll = this.air ? 0 : Math.atan2(at(0, W / 2) - at(0, -W / 2), W);
    s.pitch = lerp(s.pitch, clamp(pitch, -0.7, 0.7), damp(this.air ? 1.6 : 14, dt));
    s.bank = lerp(s.bank, clamp(-roll, -0.6, 0.6) + clamp(l / 90, -0.12, 0.12), damp(this.air ? 1.5 : 12, dt));
    s.speed = 16 + Math.abs(f) * 0.6;
    s.throttle = clamp(0.15 + (Math.abs(f) / o.boost) * 0.7);
    s.boost = lerp(s.boost, c.power > 0 && f > 8 ? 1 : 0, damp(4, dt));
    s.ground = false;
    s.vy = s.rollT = 0;
  }
  /** Bounced off something standing at x, z. */
  bump(s: Sim, x: number, z: number, r: number, keep = 0.5) {
    const dx = s.pos.x - x,
      dz = s.pos.z - z,
      d = Math.hypot(dx, dz) || 1;
    s.pos.x = x + (dx / d) * r;
    s.pos.z = z + (dz / d) * r;
    const into = (this.vx * dx + this.vz * dz) / d;
    if (into < 0) {
      this.vx -= (dx / d) * into * 1.5;
      this.vz -= (dz / d) * into * 1.5;
      this.vx *= keep;
      this.vz *= keep;
    }
    return -into;
  }
}

export type Wings = { slow: number; cruise: number; fast: number; nimble: number; heavy?: number };
/** Free flight for the challenges: the ship, and the submarine, which is the same thing with more patience. */
export class Fly {
  speed = 0;
  private turn = 0;
  private pit = 0;
  constructor(public feel: Wings) {}
  reset(v: number) {
    this.speed = v;
    this.turn = this.pit = 0;
  }
  step(dt: number, c: Controls, s: Sim, o: { floor: Floor; top: number; reach: number; lost?: number }) {
    const w = this.feel,
      P = s.pos,
      heavy = w.heavy ?? 1;
    let want = c.brake ? w.slow : c.power > 0 ? w.fast : w.cruise;
    if (c.set != null) want = lerp(w.slow, w.fast, c.set);
    want *= 1 - (o.lost ?? 0) * 0.07;
    this.speed = lerp(this.speed, want, damp((want < this.speed ? 2 : 1.4) / heavy, dt));
    s.boost = lerp(s.boost, c.power > 0 ? 1 : 0, damp(4, dt));
    this.turn = lerp(this.turn, c.turn, damp(7 / heavy, dt));
    this.pit = lerp(this.pit, c.pitch, damp(6 / heavy, dt));
    if (c.roll && !s.rollT && heavy === 1) {
      s.rollT = 1e-4;
      s.rollDir = c.roll;
    }
    if (s.rollT) {
      s.rollT += dt / 0.85;
      if (s.rollT >= 1) s.rollT = 0;
    }
    s.bank = lerp(s.bank, (-this.turn * 0.95) / heavy, damp(5, dt));
    s.yaw = wrap(s.yaw - this.turn * w.nimble * dt);
    s.pitch = clamp(s.pitch + this.pit * dt * 1.5, -1, 1);
    if (Math.abs(c.pitch) < 0.1) s.pitch = lerp(s.pitch, 0, damp(1.3, dt));
    const k = Math.cos(s.pitch) * this.speed * dt;
    P.x += Math.sin(s.yaw) * k;
    P.z += Math.cos(s.yaw) * k;
    P.y += Math.sin(s.pitch) * this.speed * dt;
    const g = o.floor(P.x, P.z) + 3;
    let hit = false;
    if (P.y < g) {
      hit = s.pitch < -0.25;
      P.y = g;
      s.pitch = Math.max(s.pitch, hit ? 0.3 : 0.05);
    }
    if (P.y > o.top) {
      P.y = lerp(P.y, o.top, damp(5, dt));
      s.pitch = Math.min(s.pitch, 0);
    }
    const R = Math.hypot(P.x, P.z);
    if (R > o.reach) {
      s.yaw += clamp(wrap(Math.atan2(-P.x, -P.z) - s.yaw), -1, 1) * dt * 2.4;
      if (R > o.reach + 90) {
        P.x *= (o.reach + 90) / R;
        P.z *= (o.reach + 90) / R;
      }
    }
    s.speed = 18 + this.speed * 0.5;
    s.throttle = clamp(0.25 + this.speed / 170);
    s.ground = false;
    s.vy = 0;
    return hit;
  }
}
