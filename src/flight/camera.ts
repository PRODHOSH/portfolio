import { PerspectiveCamera, Vector3 } from 'three';
import { clamp, damp, lerp, smooth, wrap } from '../core/math';
import { heightAt } from '../world/islands';
import type { Sim } from './sim';

export class Rig {
  cam = new PerspectiveCamera(58, 1, 0.5, 4200);
  look = new Vector3();
  pos = new Vector3();
  yaw = 0;
  shake = 0;
  shot: { cam: Vector3; look: Vector3 } | null = null;
  shift = 0;
  lift = 0;
  private sh = 0;
  private li = 0;
  private roll = 0;
  private lead = 0;
  private orbit = 0;
  private k = 1;
  portrait = false;
  calm = false;
  ly = 0;
  lp = 0;
  zoom = 1;
  free = false;
  floor: ((x: number, z: number) => number) | null = null;
  roof: ((x: number, z: number) => number) | null = null;
  /** How the free camera behaves: how close, how far it looks down, how much it tips with the nose, how fast it swings, and
      which way is up on the screen. Challenges change these; plain() puts them back. */
  way = { near: 1, tip: 0, level: 1, swing: 3.1, tilt: 0 };
  plain() {
    this.way = { near: 1, tip: 0, level: 1, swing: 3.1, tilt: 0 };
  }
  private tilt = 0;
  private pit = 0;
  private seen = 9;
  private sy = 0;
  private sp = 0;
  private sz = 1;
  /** Turn your head. In the air it drifts back to the nose after a moment; parked, it stays where you left it. */
  peek(x: number, y: number, z: number) {
    if (!x && !y && !z) return;
    this.seen = 0;
    this.ly += x;
    this.lp = clamp(this.lp + y, -0.42, 1.05);
    this.zoom = clamp(this.zoom * (1 + z), 0.55, 1.9);
  }
  center() {
    this.ly = wrap(this.ly);
    this.seen = 9;
  }
  /** Leave the title view and swing round to the plane. */
  orbitIn(s: Sim) {
    this.yaw = s.yaw;
    this.orbit = 0.62;
    this.k = 0;
  }
  cut(s: Sim) {
    this.yaw = s.yaw;
    this.k = 1;
    this.shift = this.lift = this.sh = this.li = 0;
    this.follow(s, 1, 0);
    this.apply(1, s);
  }
  private up = new Vector3(0, 1, 0);
  private tp = new Vector3();
  private tl = new Vector3();
  private to = new Vector3();
  private follow(s: Sim, dt: number, t: number) {
    this.seen += dt;
    if (this.seen > (s.ground && s.speed < 6 ? 1e9 : 1.1)) {
      this.ly = lerp(wrap(this.ly), 0, damp(2.2, dt));
      this.lp = lerp(this.lp, 0, damp(2.2, dt));
      this.zoom = lerp(this.zoom, 1, damp(0.6, dt));
    }
    this.sy += (this.ly - this.sy) * damp(11, dt);
    this.sp = lerp(this.sp, this.lp, damp(11, dt));
    this.sz = lerp(this.sz, this.zoom, damp(8, dt));
    if (Math.abs(this.sy) > 6.283 && Math.abs(this.ly) > 6.283) {
      const k = Math.trunc(this.ly / 6.283185) * 6.283185;
      this.ly -= k;
      this.sy -= k;
    }
    const still = s.ground ? 1 - smooth(1, 14, s.speed) : 0;
    this.orbit = lerp(this.orbit, still * (0.62 + Math.sin(t * 0.13) * 0.22), damp(0.9, dt));
    this.yaw += wrap(s.yaw - this.yaw) * damp(s.ground ? 2.4 : this.way.swing, dt);
    this.lead = lerp(this.lead, s.bank, damp(2, dt));
    const v = smooth(15, 85, s.speed);
    if (this.free) return this.behind(s, dt, v);
    const dist = ((this.portrait ? 23 : 17.5) + v * 5) * this.sz,
      y = this.yaw + this.orbit + this.sy,
      up = (5.6 + v * 0.8) * this.sz - s.pitch * 8 * Math.cos(this.sy) + Math.sin(this.sp) * dist,
      D = dist * Math.cos(this.sp * 0.85);
    this.tp.set(s.pos.x - Math.sin(y) * D, s.pos.y + up, s.pos.z - Math.cos(y) * D);
    const g = Math.max(0.4, heightAt(this.tp.x, this.tp.z)) + 2.2;
    this.tp.y = Math.max(this.tp.y, g);
    const f = 13 + v * 7;
    this.tl.set(
      s.pos.x + Math.sin(this.yaw - this.lead * -0.12) * f,
      s.pos.y + 2.7 + s.pitch * 11,
      s.pos.z + Math.cos(this.yaw - this.lead * -0.12) * f,
    );
    this.tl.lerp(
      this.to.set(s.pos.x, s.pos.y + 3.2, s.pos.z),
      clamp(this.orbit * 1.35 + Math.abs(wrap(this.sy)) * 1.5 + Math.abs(this.sp) * 1.2),
    );
    if (this.sp < 0) this.tl.y -= this.sp * 34;
  }
  /** In space the camera sits squarely behind the plane, whichever way that is, and moves along with it. */
  private behind(s: Sim, dt: number, v: number) {
    const W = this.way;
    this.pit = lerp(this.pit, s.pitch * W.level + W.tip, damp(3.4, dt));
    const dist = ((this.portrait ? 25 : 18.5) + v * 5) * this.sz * W.near,
      y = this.yaw + this.sy,
      p = clamp(this.pit - this.sp, -1.45, 1.45),
      P = s.pos;
    this.tp.set(
      P.x - Math.sin(y) * Math.cos(p) * dist - Math.sin(y) * Math.sin(p) * 5,
      P.y - Math.sin(p) * dist + Math.cos(p) * 5,
      P.z - Math.cos(y) * Math.cos(p) * dist - Math.cos(y) * Math.sin(p) * 5,
    );
    if (this.floor) {
      this.tp.y = Math.max(this.tp.y, this.floor(this.tp.x, this.tp.z) + 3);
      // rise over any hill between here and what you are looking at
      for (const k of [0.25, 0.5, 0.72]) {
        const need = this.floor(lerp(this.tp.x, P.x, k), lerp(this.tp.z, P.z, k)) + 1.2,
          line = lerp(this.tp.y, P.y + 2, k);
        if (line < need) this.tp.y += Math.min(14, (need - line) / (1 - k));
      }
    }
    const f = 26,
      q = this.yaw - this.lead * -0.12;
    this.tl
      .set(
        P.x + Math.sin(q) * Math.cos(this.pit) * f,
        P.y + Math.sin(this.pit) * f + 2.4,
        P.z + Math.cos(q) * Math.cos(this.pit) * f,
      )
      .lerp(this.to.set(P.x, P.y + 2.4, P.z), clamp(Math.abs(wrap(this.sy)) * 1.5 + Math.abs(this.sp) * 1.4));
  }
  carry(d: Vector3) {
    this.pos.add(d);
    this.look.add(d);
  }
  update(s: Sim, dt: number, t: number) {
    this.follow(s, dt, t);
    this.apply(dt, s, t);
  }
  private apply(dt: number, s: Sim, t = 0) {
    const shot = this.shot;
    if (shot) {
      this.k = 0;
      this.pos.lerp(shot.cam, damp(2.9, dt));
      this.look.lerp(shot.look, damp(3.6, dt));
    } else {
      this.k = Math.min(1, this.k + dt / 1.6);
      const K = this.k;
      this.pos.lerp(this.tp, K >= 1 ? damp(s.ground ? 7 : 13, dt) : damp(1.5 + K * 9, dt));
      this.look.lerp(this.tl, K >= 1 ? damp(11, dt) : damp(1.5 + K * 9, dt));
    }
    if (dt >= 1) {
      this.pos.copy(this.tp);
      this.look.copy(this.tl);
    }
    if (this.free && this.floor) this.pos.y = Math.max(this.pos.y, this.floor(this.pos.x, this.pos.z) + 2);
    if (this.free && this.roof) this.pos.y = Math.min(this.pos.y, this.roof(this.pos.x, this.pos.z) - 2);
    const c = this.cam;
    c.position.copy(this.pos);
    this.shake *= Math.exp(-4 * dt);
    if (!this.calm) {
      const q = this.shake;
      c.position.x += Math.sin(t * 61) * q * 0.4;
      c.position.y += Math.cos(t * 73) * q * 0.4;
    }
    if (shot) c.position.y += Math.sin(t * 0.8) * 0.1;
    c.lookAt(this.look);
    if (shot && Math.abs(this.sy) + Math.abs(this.sp) > 0.002) {
      c.rotateX(this.sp * 0.9);
      c.rotateOnWorldAxis(this.up, -this.sy);
    }
    this.roll = lerp(this.roll, shot || this.calm ? 0 : s.bank * 0.16 * Math.cos(this.sy), damp(3, dt));
    this.tilt = lerp(this.tilt, this.free && !shot ? this.way.tilt : 0, damp(2.2, dt));
    c.rotateZ(this.roll + this.tilt);
    const v = shot || this.calm ? 0 : smooth(30, 88, s.speed),
      fov = (this.portrait ? 70 : shot ? 46 : 55) + v * 13 + (this.calm || shot ? 0 : s.boost * 5);
    c.fov = lerp(c.fov, fov, damp(3, dt));
    this.sh = lerp(this.sh, this.shift, damp(4, dt));
    this.li = lerp(this.li, this.lift, damp(4, dt));
    const W = innerWidth,
      H = innerHeight;
    c.aspect = W / H;
    if (Math.abs(this.sh) + Math.abs(this.li) > 0.002) c.setViewOffset(W, H, W * this.sh, H * this.li, W, H);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
  }
}
