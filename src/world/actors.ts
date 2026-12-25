import {
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Euler,
  Vector3,
  type Material,
} from 'three';
import { clamp, damp, lerp, rng, smooth, wrap } from '../core/math';
import { Kit, type Person } from './kit';
import { boatModel, C } from './props';
import type { Sparks } from './creatures';
import { santaHat } from './xmas';
import { U } from './time';

type P = Person & {
  yaw: number;
  t: number;
  cheer: number;
  hop: number;
  look: number;
  stride: number;
  from: Vector3;
  dir: number;
  seen: boolean;
};
/** Upload only the first n numbers. */
const send = (a: InstancedBufferAttribute, n: number) => {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n);
  a.needsUpdate = true;
};
/** People farther away than this are too small to see. */
const FAR = 260;
/** Everyone on the islands, drawn with one call per body part. Only people near the camera are posed, sent and drawn. */
export class Crowd {
  g = new Group();
  list: P[] = [];
  ball: Mesh;
  private parts: Record<string, InstancedMesh> = {};
  /** Every colour each person wears, ready to copy. */
  private wear: Record<'top' | 'pants' | 'skin' | 'brolly', number[]>[] = [];
  private balls: { who: P; t: number }[] = [];
  private M = new Matrix4();
  private B = new Matrix4();
  private q = new Quaternion();
  private e = new Euler();
  private v = new Vector3();
  private s = new Vector3();
  private turn = new Quaternion();
  constructor(people: Person[], mat: Material) {
    this.list = people.map((p, i) => ({
      ...p,
      yaw: p.ry,
      t: i * 1.37,
      cheer: 0,
      hop: 0,
      look: 0,
      stride: 0,
      from: p.p.clone(),
      dir: 1,
      seen: false,
    }));
    const n = this.list.length,
      W = '#ffffff';
    const make = (name: string, f: (k: Kit) => void, count = n) => {
      const k = new Kit();
      f(k);
      const m = new InstancedMesh(k.mesh(mat).geometry, mat, count);
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      this.parts[name] = m;
      this.g.add(m);
      return m;
    };
    make('torso', (k) => {
      k.cyl(0, 0, 0, 0.56, 1.25, W, { top: 0.66, seg: 10 });
    });
    make('sash', (k) => {
      k.cyl(0, 0.42, 0, 0.535, 0.2, C.dark, { seg: 10, top: 0.97 });
    });
    make(
      'leg',
      (k) => {
        k.cyl(0, -0.86, 0, 0.2, 0.92, W, { seg: 8 });
      },
      n * 2,
    );
    make(
      'shoe',
      (k) => {
        k.ball(0, -0.84, 0.09, 0.22, 0.12, 0.32, C.dark);
      },
      n * 2,
    );
    make(
      'arm',
      (k) => {
        k.rod([0, 0.05, 0], [0, -0.82, 0], 0.16, W);
      },
      n * 2,
    );
    make(
      'hand',
      (k) => {
        k.ball(0, -0.92, 0, 0.17, 0.18, 0.17, W);
      },
      n * 2,
    );
    make('head', (k) => {
      k.ball(0, 0.5, 0, 0.56, 0.6, 0.54, W);
    });
    make('face', (k) => {
      for (const s of [-1, 1]) {
        k.ball(s * 0.19, 0.55, 0.5, 0.07, 0.1, 0.05, C.dark);
        k.ball(s * 0.34, 0.38, 0.44, 0.1, 0.06, 0.05, C.pink);
      }
      k.ball(0, 0.34, 0.51, 0.09, 0.045, 0.04, '#7c3b34');
    });
    make('kasa', (k) => {
      k.cyl(0, 0.78, 0, 1.05, 0.62, C.ochre, { top: 0.04, seg: 14 });
    });
    make('towel', (k) => {
      k.ball(0, 0.75, -0.05, 0.58, 0.42, 0.56, C.dark);
      k.cyl(0, 0.76, 0, 0.6, 0.18, C.white, { seg: 14 });
      k.ball(0.5, 0.86, 0.32, 0.17, 0.13, 0.13, C.white);
    });
    make('cap', (k) => {
      k.ball(0, 0.78, 0, 0.6, 0.42, 0.58, C.orange);
      k.box(0, 0.72, 0.55, 0.7, 0.09, 0.5, C.orange);
    });
    make('hair', (k) => {
      k.ball(0, 0.75, -0.1, 0.61, 0.5, 0.58, '#2b2430');
    });
    make('bun', (k) => {
      k.ball(0, 0.75, -0.1, 0.61, 0.5, 0.58, '#2b2430');
      k.ball(0, 1.25, -0.15, 0.27, 0.27, 0.27, '#2b2430');
      k.rod([-0.4, 1.36, -0.15], [0.4, 1.2, -0.15], 0.05, C.orange);
    });
    make('santa', (k) => santaHat(k, 0, 0.5, -0.02, 1));
    make('pole', (k) => {
      k.rod([0, -0.3, 0], [0, 2, 0], 0.04, C.dark);
      k.ring(0.1, -0.3, 0, 0.1, 0.04, C.wood);
    });
    make('brolly', (k) => {
      k.cyl(0, 1.45, 0, 1.5, 0.62, W, { top: 0.05, seg: 9 });
      k.cyl(0, 1.98, 0, 0.05, 0.28, C.dark, { seg: 6, id: 0.2 });
    });
    const TONES = ['#c43d1c', '#2c3b6e', '#e3b04b', '#3f8f8a', '#f0a3ac', '#f3ead6'];
    const rgb = (s: string) => new Color(s).toArray();
    this.wear = this.list.map((p, i) => ({
      top: rgb(p.top),
      pants: rgb(p.pants),
      skin: rgb(p.skin),
      brolly: rgb(TONES[(i * 5) % 6]),
    }));
    for (const name of ['brolly', 'torso', 'head', 'leg', 'arm', 'hand']) {
      const m = this.parts[name];
      m.instanceColor = new InstancedBufferAttribute(new Float32Array(m.count * 3), 3);
    }
    const k = new Kit();
    k.ball(0, 0, 0, 0.42, 0.42, 0.42, C.orange);
    this.ball = k.mesh(mat);
    this.list
      .filter((p) => p.act === 'hoop')
      .forEach((who, i) => {
        const m = i ? this.ball.clone() : this.ball;
        this.g.add(m);
        this.balls.push({ who, t: i * 1.4 });
        who.t = 0;
        (who as P & { ball?: Mesh }).ball = m;
      });
  }
  /** Add one body part to what is drawn this frame. */
  private put(
    name: string,
    base: Matrix4,
    x: number,
    y: number,
    z: number,
    rx: number,
    rz: number,
    ry = 0,
    sc = 1,
    color?: number[],
  ) {
    const m = this.parts[name],
      i = m.count++;
    this.M.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.set(sc, sc, sc)).premultiply(base);
    this.M.toArray(m.instanceMatrix.array, i * 16);
    if (color) (m.instanceColor!.array as Float32Array).set(color, i * 3);
  }
  /** Everyone near this point jumps for joy. */
  cheer(at: Vector3, r = 130) {
    for (const p of this.list) {
      const d = p.p.distanceTo(at);
      if (d < r) p.cheer = 3.2 + (d / r) * 0.8;
    }
  }
  update(t: number, dt: number, cam: Vector3, plane: Vector3, speed: number) {
    const snow = U.uSnow.value > 0.5,
      open = snow ? 0 : clamp((U.uRain.value - 0.25) * 2.2);
    for (const k in this.parts) this.parts[k].count = 0;
    this.list.forEach((p, i) => {
      if (p.p.distanceToSquared(cam) > FAR * FAR) {
        p.seen = false;
        return;
      }
      p.seen = true;
      p.t += dt;
      const dx = plane.x - p.p.x,
        dz = plane.z - p.p.z,
        d = Math.hypot(dx, dz),
        low = plane.y - p.p.y < 30,
        near = d < 46 && low,
        danger = d < 8 && plane.y - p.p.y < 5 && speed > 3;
      p.cheer = Math.max(0, p.cheer - dt);
      let walk = 0;
      if (danger) {
        const k = (11 * dt) / Math.max(d, 0.5);
        p.p.x -= dx * k;
        p.p.z -= dz * k;
        p.hop = Math.max(p.hop, 0.6);
      } // jump clear of a taxiing plane
      if (p.act === 'walk' && p.to && !(near && p.cheer > 0)) {
        const goal = p.dir > 0 ? p.to : p.from,
          gx = goal.x - p.p.x,
          gz = goal.z - p.p.z,
          L = Math.hypot(gx, gz);
        if (L < 0.6) {
          p.dir *= -1;
          p.look = 1.4 + (i % 4) * 0.7;
        } else if ((p.look -= dt) <= 0) {
          const v = (1.9 + (i % 3) * 0.35) * (1 + open * 0.5);
          p.p.x += (gx / L) * v * dt;
          p.p.z += (gz / L) * v * dt;
          p.p.y = lerp(p.p.y, goal.y, damp(4, dt));
          p.yaw += wrap(Math.atan2(gx, gz) - p.yaw) * damp(6, dt);
          walk = 1;
        }
      } else if (p.act !== 'hoop') {
        const want = near || p.cheer > 0 ? Math.atan2(dx, dz) : p.ry;
        p.yaw += wrap(want - p.yaw) * damp(3, dt);
        const off = Math.hypot(p.from.x - p.p.x, p.from.z - p.p.z);
        if (off > 0.1 && !danger && d > 12) {
          p.p.lerp(p.from, damp(1.2, dt));
          walk = 0.6;
        }
      }
      p.stride += dt * 8.6 * walk;
      const sw = Math.sin(p.stride) * 0.62 * walk,
        hop = p.cheer > 0 ? Math.abs(Math.sin(p.t * 8 + i)) * 0.75 * Math.min(1, p.cheer) : 0;
      p.hop = Math.max(0, p.hop - dt * 2);
      const shot = p.act === 'hoop' ? (p.t % 3.2) / 3.2 : 0,
        jump = p.act === 'hoop' ? Math.sin(clamp((shot - 0.42) / 0.26) * Math.PI) * 0.9 : 0;
      const y =
          p.p.y +
          0.9 * p.s +
          (hop + jump + Math.sin(p.hop * 5) * 0.8 * (p.hop > 0 ? 1 : 0)) * p.s +
          Math.abs(Math.sin(p.stride)) * 0.06 * walk,
        breathe = Math.sin(t * 2 + i) * 0.015;
      const wear = this.wear[i],
        // step aside when right in front of the lens
        room = clamp((p.p.distanceTo(cam) - 9) / 4);
      if (room <= 0) return;
      this.e.set(0, p.yaw, walk ? Math.sin(p.stride) * 0.04 : Math.sin(t * 1.4 + i) * 0.025);
      const base = this.B.compose(
        this.v.set(p.p.x, y, p.p.z),
        this.turn.setFromEuler(this.e),
        this.s.set(p.s, p.s * (1 + breathe), p.s).multiplyScalar(room),
      );
      this.put('torso', base, 0, -0.12, 0, walk * 0.06, 0, 0, 1, wear.top);
      this.put('sash', base, 0, -0.12, 0, walk * 0.06, 0);
      const pitch = near ? -clamp((plane.y - p.p.y) / Math.max(d, 4), 0, 0.7) : 0,
        nod = Math.sin(t * 1.1 + i * 2) * 0.05;
      const tip = pitch + nod,
        lean = Math.sin(t * 0.9 + i) * 0.05,
        gaze = near ? 0 : Math.sin(t * 0.5 + i * 3) * 0.35;
      this.put('head', base, 0, 1.12, 0, tip, lean, gaze, 1, wear.skin);
      this.put('face', base, 0, 1.12, 0, tip, lean, gaze);
      this.put(snow && i % 4 ? 'santa' : p.hat, base, 0, 1.12, 0, tip, lean, gaze);
      const held = p.act === 'hoop' ? 0 : open * (1 - Math.min(0.75, p.cheer));
      if (held) {
        const wave = 0.05 + Math.sin(t * 1.7 + i) * 0.05;
        this.put('pole', base, -0.5, 1.2, 0.42, 0.06, wave);
        this.put('brolly', base, -0.5, 1.2, 0.42, 0.06, wave, i, held, wear.brolly);
      }
      for (const a of [0, 1]) {
        const s = a ? 1 : -1;
        this.put('leg', base, s * 0.24, 0, 0, sw * s, 0, 0, 1, wear.pants);
        this.put('shoe', base, s * 0.24, 0, 0, sw * s, 0);
        let rx = -sw * s * 0.8,
          rz = s * 0.24;
        if (p.cheer > 0) {
          rz = s * (2.7 + Math.sin(p.t * 11 + i) * 0.3);
          rx = 0;
        } else if (p.act === 'hoop') {
          const up = smooth(0.15, 0.45, shot) * (1 - smooth(0.62, 0.85, shot));
          rx = -0.7 - up * 2.1;
          rz = s * 0.12;
        }
        if (!a && held) {
          rx = -2;
          rz = 0.02;
        }
        this.put('arm', base, s * 0.5, 0.98, 0, rx, rz, 0, 1, wear.top);
        this.put('hand', base, s * 0.5, 0.98, 0, rx, rz, 0, 1, wear.skin);
      }
      const ball = (p as P & { ball?: Mesh }).ball;
      if (ball) {
        const f = clamp((shot - 0.56) / 0.4),
          L = 8.6,
          px = p.p.x + Math.sin(p.ry) * 0.7,
          pz = p.p.z + Math.cos(p.ry) * 0.7;
        if (shot < 0.56) {
          const drib = shot < 0.25 ? Math.abs(Math.cos(p.t * 9)) * 1.3 + 0.4 : lerp(1.6, 4.3, smooth(0.25, 0.56, shot));
          ball.position.set(px, p.p.y + drib, pz);
        } else
          ball.position.set(
            px + Math.sin(p.ry) * L * f,
            p.p.y + 4.3 + Math.sin(f * Math.PI * 0.86) * 4.4 - f * f * 2.8,
            pz + Math.cos(p.ry) * L * f,
          );
        ball.rotation.x += dt * 6;
      }
    });
    for (const k in this.parts) {
      const m = this.parts[k];
      m.visible = m.count > 0;
      if (!m.visible) continue;
      send(m.instanceMatrix, m.count * 16);
      if (m.instanceColor) send(m.instanceColor, m.count * 3);
    }
  }
}
/** Moored boats bob; a small fleet works the open sea and gets out of your way. */
export class Fleet {
  g = new Group();
  private b: { m: Mesh; p: Vector3; ry: number; o: number; r: number; v: number }[] = [];
  constructor(moored: { p: Vector3; ry: number; color: string; sail: boolean }[], mat: Material) {
    const cache: Record<string, Mesh> = {},
      get = (c: string, s: boolean) =>
        (cache[c + s] ??= (() => {
          const k = new Kit();
          boatModel(k, c, s);
          return k.mesh(mat);
        })());
    const add = (p: Vector3, ry: number, c: string, s: boolean, r: number, v: number, sc = 1) => {
      const m = get(c, s).clone();
      m.scale.setScalar(sc);
      this.b.push({ m, p, ry, o: this.b.length * 1.7, r, v });
      this.g.add(m);
    };
    for (const q of moored) add(q.p, q.ry, q.color, q.sail, 0, 0);
    const r = rng(77);
    for (const [x, z] of [
      [170, -60],
      [130, 270],
      [-190, 150],
      [-230, -130],
      [-420, 330],
      [450, 0],
      [330, 330],
      [-160, -330],
      [250, -420],
      [-430, -60],
    ])
      add(
        new Vector3(x, 0, z),
        r() * 6,
        [C.white, C.teal, C.orange][Math.floor(r() * 3)],
        r() > 0.35,
        24 + r() * 18,
        0.05 + r() * 0.05,
        1.7,
      );
  }
  update(t: number, dt: number, plane: Vector3) {
    for (const b of this.b) {
      let { x, z } = b.p,
        y = 0,
        ry = b.ry;
      if (b.r) {
        b.o += dt * b.v;
        x += Math.cos(b.o) * b.r;
        z += Math.sin(b.o) * b.r;
        ry = -b.o;
      }
      const fly = Math.hypot(plane.x - x, plane.z - z) < 30 && plane.y < 16 ? 1 : 0;
      b.m.userData.w = lerp(b.m.userData.w ?? 0, fly, damp(2, dt));
      const w = b.m.userData.w;
      y = Math.sin(t * 1.1 + b.o * 3) * 0.16 - 0.05;
      b.m.position.set(x, y, z);
      b.m.rotation.set(Math.sin(t * 0.9 + b.o) * (0.045 + w * 0.12), ry, Math.sin(t * 1.3 + b.o * 2) * (0.07 + w * 0.22), 'YXZ');
    }
  }
}
export function spray(sp: Sparks, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++)
    sp.emit(
      x + (Math.random() - 0.5) * 5,
      y,
      z + (Math.random() - 0.5) * 8,
      7 + Math.random() * 12,
      3 + Math.random() * 7,
      (Math.random() - 0.5) * 7,
      [0.97, 0.93, 0.83],
      1.7,
      0.7 + Math.random() * 1.1,
      16,
    );
}
