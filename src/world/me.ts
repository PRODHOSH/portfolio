import { CatmullRomCurve3, Group, type Material, type Mesh, Vector3 } from 'three';
import { clamp, damp, wrap } from '../core/math';
import { PLATEAU } from './islands';
import { Kit } from './kit';
import { U } from './time';
import { santaHat } from './xmas';

/** Prodhosh: curls, sunglasses pushed up, a wavy striped shirt, cream cargos, a red band on one wrist and a watch on the other. */
export const LOOK = {
  skin: '#c98554',
  hair: '#241f29',
  curl: '#3d3444',
  shirt: '#f6ecd8',
  ink: '#2b2733',
  cargo: '#eadcc3',
  band: '#cf3a2b',
  watch: '#2f5b4c',
  lens: '#8d2a2c',
};
/** Beside the runway at home, where the plane is waiting. */
export const ME = { x: -42.5, z: 16 };
const L = LOOK;

/** Sunglasses, pushed up into the curls. */
const shades = (k: Kit) => {
  k.tilt(0, 1.27, 0.53, -0.5, 0, 0, () => {
    for (const s of [-1, 1]) {
      k.box(s * 0.25, -0.15, 0.05, 0.43, 0.3, 0.09, '#4a3338', { id: 0.5 });
      k.box(s * 0.25, -0.1, 0.09, 0.33, 0.2, 0.08, L.lens, { id: 0.56, glow: 0.12 });
      k.box(s * 0.5, -0.05, -0.2, 0.06, 0.08, 0.5, '#4a3338', { id: 0.5 });
    }
    k.box(0, -0.03, 0.06, 0.16, 0.07, 0.08, '#4a3338', { id: 0.5 });
  });
};
/** The head on its own: the pilot in the plane wears the same one. The neck is at 0. */
export function myHead(k: Kit) {
  k.cyl(0, -0.18, 0, 0.22, 0.4, L.skin, { seg: 12, id: 0.3 });
  k.ball(0, 0.62, 0, 0.56, 0.62, 0.54, L.skin, { id: 0.3 });
  for (const s of [-1, 1]) k.ball(s * 0.57, 0.56, -0.02, 0.13, 0.17, 0.1, L.skin, { id: 0.34 });
  // a short beard along the jaw, a moustache, and a proper smile between them
  k.ball(0, 0.29, 0.03, 0.47, 0.32, 0.51, L.hair, { id: 0.62 });
  k.ball(0, 0.67, 0.12, 0.52, 0.36, 0.47, L.skin, { id: 0.3 });
  for (const s of [-1, 1]) k.rod([s * 0.02, 0.51, 0.575], [s * 0.24, 0.43, 0.52], 0.045, L.hair, { id: 0.62 });
  k.ball(0, 0.365, 0.49, 0.225, 0.08, 0.09, '#fffaf0', { id: 0.8 });
  k.ball(0, 0.62, 0.6, 0.085, 0.08, 0.09, '#b9713f', { id: 0.36 });
  for (const s of [-1, 1]) k.rod([s * 0.12, 0.985, 0.55], [s * 0.34, 0.965, 0.47], 0.042, L.hair, { id: 0.62 });
  // curls: round ones, packed like berries
  k.ball(0, 0.92, -0.12, 0.6, 0.56, 0.56, L.hair, { id: 0.9 });
  const N = 58;
  for (let i = 0; i < N; i++) {
    const v = 1 - (i / (N - 1)) * 1.3,
      a = i * 2.39996,
      r = Math.sqrt(Math.max(0, 1 - v * v)),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (z > 0.22 && v < 0.34) continue; // the face stays free
    if (z > -0.1 && v < 0) continue;
    const q = 0.185 + ((i * 7) % 5) * 0.014;
    k.ball(x * 0.62, 0.93 + v * 0.55, z * 0.58 - 0.08, q, q, q, i % 3 ? L.curl : '#4a3f52', {
      id: 0.08 + ((i * 37) % 11) * 0.085,
    });
  }
}
const eyes = (k: Kit) => {
  for (const s of [-1, 1]) {
    k.ball(s * 0.2, 0, 0, 0.115, 0.135, 0.055, '#fffaf0', { id: 0.7 });
    k.ball(s * 0.19, -0.005, 0.035, 0.074, 0.1, 0.04, '#1d1720', { id: 0.2 });
    k.ball(s * 0.19 + 0.028, 0.035, 0.07, 0.022, 0.028, 0.012, '#ffffff', { id: 0.7, glow: 0.6 });
  }
};
/** One wavy ink line all the way round a sleeve or a chest. */
const wavy = (k: Kit, y: number, rx: number, rz: number, amp: number, waves: number, off: number) =>
  k.tube(
    new CatmullRomCurve3(
      Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return new Vector3(Math.sin(a) * rx, y + Math.sin(a * waves + off) * amp, Math.cos(a) * rz);
      }),
    ),
    0.042,
    L.ink,
    { seg: 48, id: 0.22 },
  );

const SHOULDER = 2.62;
/** One arm, hanging from the shoulder: sleeve, elbow, wrist, hand. */
const arm = (k: Kit, up: boolean) => {
  k.cyl(0, -0.62, 0, 0.3, 0.72, L.shirt, { top: 0.72, seg: 14, id: 0.44 });
  for (let i = 0; i < 3; i++) wavy(k, -0.5 + i * 0.2, 0.295 - i * 0.027, 0.295 - i * 0.027, 0.03, 3, i);
  k.rod([0, -0.5, 0], [0, -1.32, 0.04], 0.155, L.skin, { id: 0.3 });
  if (up) k.cyl(0, -1.27, 0.04, 0.2, 0.12, L.band, { seg: 14 });
  else {
    k.cyl(0, -1.29, 0.04, 0.2, 0.15, L.watch, { seg: 14 });
    k.cyl(-0.2, -1.3, 0.05, 0.14, 0.08, L.ink, { rz: Math.PI / 2, seg: 12 });
  }
  k.ball(0, -1.5, 0.05, 0.2, 0.22, 0.13, L.skin, { id: 0.3 });
  for (let i = 0; i < 4; i++) k.rod([-0.14 + i * 0.09, -1.6, 0.05], [-0.18 + i * 0.12, -1.86, 0.05], 0.052, L.skin, { id: 0.33 });
  k.rod([0.14, -1.46, 0.06], [0.32, -1.6, 0.08], 0.058, L.skin, { id: 0.33 });
};

export class Me {
  g = new Group();
  /** Seconds of joy left. */
  private joy = 0;
  private yaw = 0.9;
  private greet = 0;
  private body = new Group();
  private head = new Group();
  private wave = new Group();
  private rest = new Group();
  private eyes: Mesh;
  private hat: Mesh;
  private shades: Mesh;
  constructor(mat: Material) {
    const add = (to: Group, f: (k: Kit) => void) => {
      const k = new Kit();
      f(k);
      const m = k.mesh(mat);
      to.add(m);
      return m;
    };
    add(this.g, (k) => {
      for (const s of [-1, 1]) {
        k.ball(s * 0.3, 0.14, 0.12, 0.25, 0.12, 0.45, L.ink);
        k.ball(s * 0.3, 0.25, 0.1, 0.23, 0.19, 0.42, '#fbf5e6');
        k.box(s * 0.3, 0.36, 0.3, 0.36, 0.07, 0.07, L.ink, { rx: 0.5, id: 0.3 });
        k.box(s * 0.3, 0.32, 0.4, 0.3, 0.06, 0.06, L.ink, { rx: 0.6, id: 0.3 });
        k.cyl(s * 0.29, 0.3, 0, 0.33, 1.42, L.cargo, { top: 0.95, seg: 14, id: 0.48 });
        k.cyl(s * 0.29, 0.28, 0, 0.35, 0.16, L.cargo, { seg: 14, id: 0.52 });
        k.box(s * 0.62, 0.82, 0.02, 0.12, 0.46, 0.42, L.cargo, { id: 0.56 });
        k.box(s * 0.64, 1.16, 0.02, 0.14, 0.14, 0.46, L.cargo, { id: 0.6 });
      }
    });
    add(this.body, (k) => {
      k.cyl(0, 1.42, 0, 0.62, 0.42, L.cargo, { seg: 18, id: 0.48 });
      k.lathe(
        'shirt',
        [
          [0.66, 0],
          [0.68, 0.12],
          [0.64, 0.6],
          [0.56, 1],
          [0.34, 1.24],
          [0.18, 1.3],
        ],
        0,
        1.58,
        0,
        1,
        L.shirt,
        { id: 0.42 },
      );
      for (let i = 0; i < 6; i++) {
        const r = 0.678 - Math.max(0, i - 1) * 0.022;
        wavy(k, 1.7 + i * 0.165, r, r, 0.055, 4, i * 0.5);
      }
      k.box(0, 1.6, 0.66, 0.1, 0.72, 0.05, L.shirt, { id: 0.5 });
      for (let i = 0; i < 3; i++) k.ball(0, 1.76 + i * 0.26, 0.695 - i * 0.02, 0.045, 0.045, 0.03, L.ink);
      k.cyl(0, 2.62, 0.13, 0.2, 0.3, L.skin, { top: 0.9, seg: 12, id: 0.3 });
      for (const s of [-1, 1]) {
        k.box(s * 0.2, 2.66, 0.32, 0.34, 0.09, 0.26, L.shirt, { rz: s * 0.55, rx: 0.5, id: 0.6 });
        k.rod([s * 0.05, 1.56, 0.66], [s * 0.12, 1.28, 0.7], 0.035, '#fbf5e6');
      }
    });
    this.head.position.set(0, 2.92, 0.02);
    add(this.head, myHead);
    this.eyes = add(this.head, eyes);
    this.eyes.position.set(0, 0.765, 0.515);
    this.shades = add(this.head, shades);
    this.hat = add(this.head, (k) => santaHat(k, 0, 0.62, -0.06, 1.08));
    this.wave.position.set(0.56, SHOULDER, 0);
    this.rest.position.set(-0.56, SHOULDER, 0);
    add(this.wave, (k) => arm(k, true));
    add(this.rest, (k) => arm(k, false));
    this.body.add(this.head, this.wave, this.rest);
    this.g.add(this.body);
    this.g.position.set(ME.x, PLATEAU, ME.z);
    this.g.scale.setScalar(1.4);
  }
  cheer() {
    this.joy = 3;
  }
  update(t: number, dt: number, cam: Vector3, plane: Vector3) {
    const P = this.g.position,
      d = P.distanceTo(cam);
    this.g.visible = d < 320;
    if (!this.g.visible) return;
    this.hat.visible = U.uSnow.value > 0.5;
    this.shades.visible = !this.hat.visible;
    this.joy = Math.max(0, this.joy - dt);
    // turns to whoever is looking, and waves when somebody comes near
    const near = Math.min(d, P.distanceTo(plane)) < 75;
    this.greet += ((near ? 1 : 0) - this.greet) * damp(4, dt);
    const want = Math.atan2(cam.x - P.x, cam.z - P.z);
    this.yaw += clamp(wrap(want - this.yaw), -1, 1) * damp(2.4, dt);
    this.g.rotation.y = this.yaw - 0.14;
    const hop = this.joy > 0 ? Math.abs(Math.sin(t * 8.5)) * 0.7 * Math.min(1, this.joy) : 0;
    P.y = PLATEAU + hop;
    const b = Math.sin(t * 2.1);
    this.body.scale.y = 1 + b * 0.008;
    this.body.rotation.z = Math.sin(t * 1.05) * 0.022;
    this.head.rotation.set(
      -clamp((cam.y - P.y - 3) / Math.max(8, d), -0.1, 0.45),
      0.1 + Math.sin(t * 0.7) * 0.07,
      Math.sin(t * 1.3) * 0.05,
    );
    const w = this.greet,
      both = this.joy > 0 ? Math.min(1, this.joy) : 0;
    this.wave.rotation.set(0, 0, 0.2 + w * (2.42 + Math.sin(t * 7.5) * 0.24));
    this.rest.rotation.set(0.08 * (1 - both), 0, -0.2 - both * (2.5 + Math.sin(t * 9) * 0.25));
    const blink = t % 4.3;
    this.eyes.scale.y = blink < 0.14 ? 0.12 : 1;
  }
}
