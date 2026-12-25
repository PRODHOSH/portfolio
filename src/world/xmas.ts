import { Group, Mesh, Vector3, type Material } from 'three';

import { Kit } from './kit';
import { PLATEAU as P } from './islands';
import { C } from './props';

export type Eave = [a: Vector3, b: Vector3];
const BULB = ['#ffcf6b', '#e8452e', '#ffcf6b', '#3fae7a', '#ffcf6b', '#4f8fd0'];
/** Bulbs hanging in shallow loops along the front edge of a roof. */
export function lights(k: Kit, eaves: Eave[]) {
  let c = 0;
  for (const [a, b] of eaves) {
    const L = a.distanceTo(b);
    if (L < 3 || L > 40) continue;
    const loops = Math.max(1, Math.round(L / 4.5)),
      n = loops * 4;
    let last: [number, number, number] | null = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        sag = Math.sin(((i % 4) / 4) * Math.PI) * 0.55,
        p: [number, number, number] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag - 0.1, a.z + (b.z - a.z) * t];
      if (last) k.rod(last, p, 0.035, '#243a33', { id: 0.2 });
      k.ball(p[0], p[1] - 0.16, p[2], 0.17, 0.22, 0.17, BULB[c++ % 6], { glow: 1, id: 0.6, lo: true });
      last = p;
    }
  }
}
const gift = (k: Kit, x: number, y: number, z: number, s: number, c: string, r: string, ry = 0) =>
  k.at(x, y, z, ry, () => {
    k.box(0, 0, 0, s, s * 0.8, s, c, { id: 0.4, glow: 0.22 });
    k.box(0, 0, 0, s * 0.18, s * 0.83, s * 1.03, r, { id: 0.7, glow: 0.22 });
    k.box(0, 0, 0, s * 1.03, s * 0.83, s * 0.18, r, { id: 0.7 });
    for (const a of [-1, 1])
      k.tilt(a * s * 0.16, s * 0.9, 0, 0, 0, a * 0.6, () => k.ball(0, 0, 0, s * 0.19, s * 0.11, s * 0.09, r, { id: 0.7 }));
  });
/** The big tree at the home airfield, dressed all the way up. */
export function tree(k: Kit, x: number, z: number, H: number) {
  k.at(x, P, z, 0, () => {
    const s = H / 20;
    k.cyl(0, 0, 0, 0.9 * s, 3 * s, C.wood, { seg: 10 });
    let c = 0;
    const T = 7;
    for (let i = 0; i < T; i++) {
      const y = (1.8 + i * 2.35) * s,
        r = (6.4 - i * 0.82) * s,
        h = 4.2 * s;
      k.cyl(0, y, 0, r, h, i % 2 ? '#2f6a4c' : '#285c43', { top: 0.12, seg: 18, id: 0.3 + i * 0.05 });
      k.cyl(0, y + h * 0.34, 0, r * 0.72, h * 0.3, '#fbf6ee', { top: 0.62, seg: 18, id: 0.985 });
      const n = Math.max(5, Math.round((r * 2.6) / s));
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 6.283 + i * 0.5;
        k.ball(Math.sin(a) * r * 0.97, y + 0.1 * s, Math.cos(a) * r * 0.97, 0.3 * s, 0.33 * s, 0.3 * s, BULB[c++ % 6], {
          glow: 1,
          id: 0.6,
        });
        if (j % 2)
          k.ball(
            Math.sin(a + 0.3) * r * 0.6,
            y + h * 0.33,
            Math.cos(a + 0.3) * r * 0.6,
            0.42 * s,
            0.42 * s,
            0.42 * s,
            j % 4 === 1 ? '#c8302a' : '#e3b04b',
            { id: 0.7 },
          );
      }
    }
    const top = (1.8 + T * 2.35 + 2.1) * s;
    for (let i = 0; i < 5; i++)
      k.tilt(0, top, 0, 0, 0, (i / 5) * 6.283, () =>
        k.cyl(0, 0, -0.18 * s, 0.5 * s, 1.5 * s, '#ffd15c', { top: 0.02, seg: 4, glow: 1, id: 0.9 }),
      );
    k.ball(0, top, 0, 0.62 * s, 0.62 * s, 0.4 * s, '#ffd15c', { glow: 1, id: 0.9 });
    gift(k, -4.4 * s, 0, 4.6 * s, 2.3, '#c8302a', '#ffe9b8', 0.4);
    gift(k, -1.4 * s, 0, 6.2 * s, 1.7, '#2f6a4c', '#e3b04b', -0.3);
    gift(k, 1.8 * s, 0, 5.8 * s, 2.6, '#f3ead6', '#c8302a', 0.2);
    gift(k, 4.7 * s, 0, 4 * s, 1.8, '#2c3b6e', '#f3ead6', 0.7);
    gift(k, 1.7 * s, 2.1, 5.8 * s, 1.3, '#e3b04b', '#2f6a4c', 0.6);
  });
}
export function snowman(k: Kit, x: number, z: number, ry: number, s = 1) {
  k.at(
    x,
    P,
    z,
    ry,
    () => {
      const W = '#fbf6ee';
      k.ball(0, 1, 0, 1.25, 1.1, 1.2, W, { id: 0.985 });
      k.ball(0, 2.45, 0, 0.92, 0.85, 0.9, W, { id: 0.985 });
      k.ball(0, 3.6, 0, 0.64, 0.62, 0.62, W, { id: 0.985 });
      k.cyl(0, 3.6, 0.55, 0.13, 0.75, C.orange, { rx: Math.PI / 2, top: 0.05, seg: 8 });
      for (const a of [-1, 1]) {
        k.ball(a * 0.22, 3.78, 0.54, 0.07, 0.09, 0.06, C.dark);
        k.rod([a * 0.8, 2.6, 0], [a * 1.9, 3.3, 0.2], 0.07, C.wood);
      }
      for (let i = 0; i < 3; i++) k.ball(0, 2.05 + i * 0.36, 0.86 - Math.abs(i - 1) * 0.04, 0.08, 0.08, 0.06, C.dark);
      k.ring(0, 3.05, 0, 0.6, 0.17, '#c8302a', { rx: Math.PI / 2 });
      k.box(0.35, 2.1, 0.75, 0.28, 0.95, 0.14, '#c8302a');
      k.cyl(0, 4.05, 0, 0.85, 0.1, C.dark, { seg: 16 });
      k.cyl(0, 4.1, 0, 0.55, 0.75, C.dark, { seg: 16 });
      k.cyl(0, 4.12, 0, 0.57, 0.16, '#c8302a', { seg: 16 });
    },
    s,
  );
}
/** For the pilot and most of the islanders. */
export function santaHat(k: Kit, x: number, y: number, z: number, s: number) {
  k.at(
    x,
    y,
    z,
    0,
    () => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        k.ball(Math.sin(a) * 0.6, 0.5, Math.cos(a) * 0.57 - 0.03, 0.2, 0.15, 0.2, '#fbf6ee', { id: 0.985 });
      }
      k.cyl(0, 0.5, -0.03, 0.6, 0.5, '#c8302a', { top: 0.72, seg: 16, id: 0.55 });
      k.tilt(0.06, 0.95, -0.05, -0.25, 0, -0.5, () => k.cyl(0, 0, 0, 0.43, 0.5, '#c8302a', { top: 0.6, seg: 14, id: 0.55 }));
      k.tilt(0.33, 1.3, -0.16, -0.4, 0, -1.5, () => k.cyl(0, 0, 0, 0.26, 0.5, '#c8302a', { top: 0.25, seg: 12, id: 0.55 }));
      k.ball(0.87, 1.24, -0.2, 0.19, 0.19, 0.19, '#fbf6ee', { id: 0.985 });
    },
    s,
  );
}
/** A wreath with a bow for the plane's nose, and a few presents in the back. */
export function planeTrim(k: Kit) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    k.ball(Math.cos(a) * 1.16, 1.95 + Math.sin(a) * 1.16, 3.4, 0.24, 0.24, 0.17, i % 2 ? '#2f6a4c' : '#285c43', { id: 0.3 });
    if (i % 3 === 0) k.ball(Math.cos(a) * 1.22, 1.95 + Math.sin(a) * 1.22, 3.56, 0.1, 0.1, 0.1, '#e8452e', { id: 0.7 });
  }
  for (const a of [-1, 1]) k.ball(a * 0.3, 0.86, 3.6, 0.3, 0.2, 0.12, '#c8302a', { id: 0.7 });
  gift(k, 0, 2.75, -1.75, 0.75, '#2f6a4c', '#e3b04b', 0.3);
  const e: Eave[] = [[new Vector3(-4.6, 3.75, 0.05), new Vector3(4.6, 3.75, 0.05)]];
  lights(k, e);
}
/** Santa's sleigh: circles high over the islands at Christmas, dropping sparks. */
export class Sleigh {
  g = new Group();
  near = false;
  private a = 1.2;
  private legs: Mesh[] = [];
  constructor(mat: Material) {
    const k = new Kit(),
      R = '#c8302a',
      G = '#e3b04b',
      B = '#8a5a3a';
    k.box(0, 0.7, -6.5, 2.6, 1, 4.4, R, { id: 0.5 });
    k.box(0, 1.6, -8.5, 2.6, 1.5, 0.4, R, { id: 0.5 });
    k.box(0, 1.7, -6.2, 2.7, 0.14, 4.2, G, { id: 0.8 });
    for (const a of [-1, 1]) {
      k.rod([a * 1.1, 0, -9], [a * 1.1, 0, -4], 0.12, G);
      k.rod([a * 1.1, 0, -4], [a * 1.1, 1.1, -3.2], 0.12, G);
    }
    k.ball(0, 2.5, -7.9, 1.05, 1.15, 0.9, '#8c5a34', { id: 0.35 });
    gift(k, 0.6, 1.8, -7.1, 0.9, '#2f6a4c', G);
    k.ball(-0.1, 2.3, -5.6, 0.78, 0.9, 0.7, R, { id: 0.45 });
    k.ball(-0.1, 3.4, -5.5, 0.42, 0.45, 0.42, '#e2a57c');
    k.ball(-0.1, 3.18, -5.25, 0.42, 0.42, 0.3, '#fbf6ee', { id: 0.985 });
    santaLid(k, -0.1, 3.35, -5.5);
    for (let r = 0; r < 3; r++)
      for (const s of [-1, 1]) {
        const x = s * 1.15,
          z = 1 + r * 4.2;
        k.ball(x, 1.5, z, 0.5, 0.55, 1.15, B, { id: 0.5 });
        k.rod([x, 1.8, z + 0.9], [x, 2.7, z + 1.4], 0.24, B, { id: 0.5 });
        k.ball(x, 2.85, z + 1.65, 0.28, 0.28, 0.48, B, { id: 0.55 });
        k.ball(x, 2.8, z + 2.13, 0.12, 0.12, 0.1, r === 2 && s > 0 ? '#ff3b20' : C.dark, { glow: r === 2 && s > 0 ? 1 : 0 });
        for (const a of [-1, 1]) {
          k.rod([x + a * 0.12, 3.05, z + 1.5], [x + a * 0.45, 3.8, z + 1.2], 0.06, '#d9b98c');
          k.rod([x + a * 0.3, 3.45, z + 1.35], [x + a * 0.6, 3.6, z + 1.7], 0.05, '#d9b98c');
        }
        k.ring(x, 2.2, z + 1.1, 0.33, 0.07, R, { rx: 0.9 });
      }
    k.rod([0, 1.6, -3.4], [0, 1.6, 10], 0.05, C.wood);
    this.g.add(k.mesh(mat));
    for (const f of [0, 1]) {
      const q = new Kit();
      for (let r = 0; r < 3; r++)
        for (const s of [-1, 1])
          q.rod(
            [s * 1.15, 0, 1 + r * 4.2 + (f ? 0.7 : -0.7)],
            [s * 1.15, -1.1, 1 + r * 4.2 + (f ? 1.1 : -1.1)],
            0.12,
            '#6d452c',
            { id: 0.4 },
          );
      const m = q.mesh(mat);
      m.position.y = 1.3;
      this.legs.push(m);
      this.g.add(m);
    }
    this.g.scale.setScalar(1.5);
    this.g.traverse((o) => {
      o.castShadow = false;
    });
  }
  update(t: number, dt: number, plane: Vector3) {
    this.a += dt * 0.085;
    const R = 430,
      x = -60 + Math.cos(this.a) * R,
      z = -90 + Math.sin(this.a) * R,
      y = 118 + Math.sin(t * 0.5) * 7;
    this.g.position.set(x, y, z);
    this.g.rotation.set(Math.sin(t * 0.5 + 1.2) * -0.08, -this.a, 0.12, 'YXZ');
    this.legs.forEach((l, i) => {
      l.rotation.x = Math.sin(t * 7 + i * 3.1) * 0.05;
      l.position.z = Math.sin(t * 7 + i * 3.1) * 0.35;
    });
    this.near = this.g.position.distanceTo(plane) < 52;
  }
}
const santaLid = (k: Kit, x: number, y: number, z: number) => {
  k.cyl(x, y + 0.3, z, 0.46, 0.16, '#fbf6ee', { seg: 14, id: 0.985 });
  k.cyl(x, y + 0.42, z, 0.42, 0.7, '#c8302a', { top: 0.1, seg: 14 });
  k.ball(x, y + 1.15, z, 0.14, 0.14, 0.14, '#fbf6ee', { id: 0.985 });
};
