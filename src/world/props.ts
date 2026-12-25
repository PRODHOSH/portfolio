import { CatmullRomCurve3, Vector3 } from 'three';
import type { Kit, Person } from './kit';
import type { Cell, Signs } from './signs';
import { PLATEAU, RUN } from './islands';

export const C = {
  wood: '#7a4f3a',
  dark: '#40303a',
  cream: '#f4e7c9',
  paper: '#fbf1da',
  orange: '#e8562a',
  red: '#cf3a2b',
  pink: '#f3a6b0',
  indigo: '#2c3b6e',
  teal: '#3f8f8a',
  ochre: '#e2a53b',
  tile: '#46527c',
  tile2: '#33604f',
  stone: '#9b96a3',
  stone2: '#7d7a8f',
  tar: '#4b4a63',
  white: '#fbf5e6',
  moss: '#5a7a3c',
  sky: '#8fc4c9',
  glow: '#ffd27a',
};
export const ROOFS = [C.tile, '#3d5f73', C.red, C.tile2, '#6a4a6e', '#c4632f'];

export function windows(
  k: Kit,
  x: number,
  y: number,
  z: number,
  n: number,
  w: number,
  h: number,
  gap: number,
  o: { ry?: number; glow?: number } = {},
) {
  const id = k.newId();
  for (let i = 0; i < n; i++) {
    const X = x + (i - (n - 1) / 2) * gap;
    k.box(X, y, z, w, h, 0.16, C.dark, { id });
    k.box(X, y + 0.12, z + 0.05, w - 0.24, h - 0.24, 0.16, C.glow, { glow: o.glow ?? 0.9, id: id * 0.5 });
    k.box(X, y, z + 0.1, 0.1, h, 0.16, C.dark, { id });
  }
}
export function lantern(k: Kit, x: number, y: number, z: number, s = 1, color: string = C.red) {
  k.ball(x, y, z, 0.42 * s, 0.56 * s, 0.42 * s, color, { glow: 0.95, sway: 0.3 });
  k.cyl(x, y + 0.48 * s, z, 0.2 * s, 0.14 * s, C.dark, { sway: 0.3, seg: 8 });
  k.cyl(x, y - 0.62 * s, z, 0.2 * s, 0.14 * s, C.dark, { sway: 0.3, seg: 8 });
}
export function lanternString(
  k: Kit,
  a: [number, number, number],
  b: [number, number, number],
  n: number,
  sag = 1.6,
  colors: string[] = [C.red, C.ochre, C.paper],
) {
  const f = (t: number): [number, number, number] => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
    a[2] + (b[2] - a[2]) * t,
  ];
  for (let i = 0; i < n * 2; i++) k.rod(f(i / (n * 2)), f((i + 1) / (n * 2)), 0.045, C.dark, { id: 0.2 });
  for (let i = 0; i < n; i++) {
    const p = f((i + 0.5) / n);
    lantern(k, p[0], p[1] - 0.6, p[2], 0.8, colors[i % colors.length]);
  }
}
export function house(
  k: Kit,
  x: number,
  z: number,
  ry: number,
  o: { w?: number; d?: number; h?: number; wall?: string; roof?: string; y?: number; floors?: number } = {},
) {
  const { w = 7, d = 6, h = 3.1, wall = C.cream, roof = C.tile, y = PLATEAU, floors = 1 } = o;
  k.at(x, y, z, ry, () => {
    k.box(0, -1.4, 0, w + 0.5, 1.7, d + 0.5, C.stone);
    let Y = 0.3;
    for (let f = 0; f < floors; f++) {
      const s = 1 - f * 0.14;
      k.box(0, Y, 0, w * s, h, d * s, wall);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) k.box((sx * w * s) / 2, Y, (sz * d * s) / 2, 0.32, h, 0.32, C.wood, { id: 0.3 });
      k.box(0, Y + h - 0.35, (d * s) / 2, w * s, 0.32, 0.3, C.wood, { id: 0.3 });
      if (f === 0) {
        k.box(-w * 0.18, Y, d / 2, 1.5, 2.2, 0.2, C.dark);
        k.box(-w * 0.18, Y + 0.1, d / 2 + 0.06, 1.2, 2, 0.2, C.glow, { glow: 0.8 });
        windows(k, w * 0.22, Y + 0.9, d / 2, 1, 1.7, 1.2, 2);
      } else windows(k, 0, Y + 0.8, (d * s) / 2, 2, 1.5, 1.2, 2.3);
      Y += h;
      if (f < floors - 1) {
        k.roof(0, Y - 0.25, 0, w * s + 1.8, 1.5, d * s + 1.8, roof, { hip: true, lift: 0.3 });
        Y += 0.35;
      }
    }
    k.roof(0, Y - 0.15, 0, w * (1 - (floors - 1) * 0.14) + 1.8, 2.6, d * (1 - (floors - 1) * 0.14) + 2.2, roof, { trim: wall });
  });
  k.solid(x, z, Math.max(w, d) * 0.62, y + floors * h + 3);
}
/** Shopfront: noren curtain, board, projecting banner and a framed print in the window. */
export function shop(
  k: Kit,
  s: Signs,
  x: number,
  z: number,
  o: { name: string; color: string; roof: string; floors: number; banner: string; art?: Cell; w?: number },
) {
  const w = o.w ?? 10.4,
    d = 9;
  const Y0 = PLATEAU;
  k.at(x, Y0, z, 0, () => {
    k.box(0, -1.5, 0, w + 0.6, 1.8, d + 0.8, C.stone);
    let y = 0.3;
    k.box(0, y, 0, w, 4.3, d, C.cream);
    k.box(0, y, d / 2, w - 1, 3.5, 0.3, C.dark);
    k.box(0, y + 0.1, d / 2 + 0.12, w - 1.3, 3.3, 0.2, C.glow, { glow: 0.9 });
    const id = k.newId();
    for (let i = 0; i <= 4; i++) k.box(-w / 2 + 0.5 + (i * (w - 1)) / 4, y, d / 2 + 0.24, 0.16, 3.5, 0.16, C.wood, { id });
    for (let i = 0; i < 4; i++)
      k.box(-w / 2 + 0.5 + ((i + 0.5) * (w - 1)) / 4, y + 2.35, d / 2 + 0.42, (w - 1) / 4 - 0.12, 1.25, 0.08, o.color, {
        sway: 0.16,
        id: 0.4 + (i % 2) * 0.08,
      });
    y += 4.3;
    k.roof(0, y - 0.2, 1, w + 1.4, 1.3, d + 2.6, o.roof, { hip: true, lift: 0.18 });
    k.sign(s.text(o.name, { bg: o.color, fg: C.white, border: C.white }), 0, y + 1.35, d / 2 + 0.95, w * 0.9, w * 0.225, {
      glow: 0.55,
    });
    k.box(0, y + 0.1, d / 2 + 0.7, w * 0.94, w * 0.25, 0.36, C.dark);
    y += 0.9;
    for (let f = 1; f < o.floors; f++) {
      k.box(0, y, -0.4, w - 1.2, 3.9, d - 1.4, f % 2 ? '#ead9b6' : C.cream);
      windows(k, 0, y + 1.35 + (f === 1 ? 1 : 0), d / 2 - 1.1, 3, 1.9, 1.7, 2.8);
      y += 3.9;
      if (f < o.floors - 1) {
        k.box(0, y - 0.1, -0.4, w - 0.6, 0.4, d - 0.8, C.wood);
      }
    }
    k.roof(0, y - 0.1, -0.4, w + 0.8, 3.1, d + 1, o.roof, { trim: '#ead9b6' });
    const top = Math.min(y, 13);
    k.box(w / 2 + 0.3, 4.9, d / 2 - 0.4, 0.3, 0.2, 2, C.dark);
    k.sign(s.tall(o.banner, o.color), w / 2 + 0.5, Math.max(7.4, top - 2.4), d / 2 + 0.6, 1.25, 4.2, {
      ry: Math.PI / 2 - 0.0,
      both: true,
      glow: 0.6,
    });
    lantern(k, -w / 2 + 0.2, 3.7, d / 2 + 1.5, 1.1);
    lantern(k, w / 2 - 0.2, 3.7, d / 2 + 1.5, 1.1);
    if (o.art) {
      k.box(-w / 2 - 0.0, 0.3, d / 2 + 2.1, 0.12, 2.6, 0.12, C.wood);
    }
  });
  k.solid(x, z, 7, Y0 + 6 + o.floors * 3.9);
}
export function torii(k: Kit, x: number, y: number, z: number, s = 1, ry = 0, color: string = C.orange) {
  k.at(
    x,
    y,
    z,
    ry,
    () => {
      const id = k.newId();
      for (const a of [-1, 1]) {
        k.tilt(a * 3, 0, 0, 0, 0, a * 0.045, () => {
          k.cyl(0, 0, 0, 0.42, 7.4, color, { id, top: 0.85, seg: 12 });
          k.cyl(0, -0.6, 0, 0.62, 1.4, C.dark, { seg: 12 });
        });
      }
      k.box(0, 5.2, 0, 7.6, 0.6, 0.5, color, { id });
      k.box(0, 5.7, 0, 0.8, 1.6, 0.4, color, { id });
      k.roof(0, 7.2, 0, 10.6, 0.7, 1.5, '#2c3354', { hip: true, lift: 0.9 });
      k.box(0, 6.75, 0, 9.2, 0.6, 0.85, color, { id });
    },
    s,
  );
}
export function stoneLantern(k: Kit, x: number, y: number, z: number, s = 1) {
  k.at(
    x,
    y,
    z,
    0,
    () => {
      k.box(0, -0.4, 0, 1.3, 0.8, 1.3, C.stone);
      k.cyl(0, 0.4, 0, 0.32, 1.5, C.stone, { seg: 8 });
      k.box(0, 1.9, 0, 1.1, 0.25, 1.1, C.stone);
      k.box(0, 2.15, 0, 0.75, 0.75, 0.75, C.glow, { glow: 1 });
      k.roof(0, 2.85, 0, 1.7, 0.7, 1.7, C.stone2, { hip: true, lift: 0.3 });
    },
    s,
  );
}
export function pagoda(k: Kit, x: number, y: number, z: number, floors: number, s = 1, color: string = C.red) {
  k.at(
    x,
    y,
    z,
    0,
    () => {
      k.box(0, -2, 0, 10, 2.6, 10, C.stone);
      let Y = 0.6,
        w = 7;
      for (let i = 0; i < floors; i++) {
        k.box(0, Y, 0, w, 2.7, w, C.cream);
        for (const a of [-1, 1]) for (const b of [-1, 1]) k.box((a * w) / 2, Y, (b * w) / 2, 0.4, 2.7, 0.4, color, { id: 0.3 });
        windows(k, 0, Y + 0.7, w / 2, 2, 1.2, 1.4, 2.2);
        k.box(0, Y + 2.4, 0, w + 0.8, 0.35, w + 0.8, color);
        Y += 2.7;
        k.roof(0, Y, 0, w + 4.4, 1.9, w + 4.4, C.tile, { hip: true, lift: 0.34 });
        Y += 0.75;
        w *= 0.88;
      }
      k.cyl(0, Y + 0.6, 0, 0.14, 5.4, C.ochre, { seg: 6 });
      for (let i = 0; i < 5; i++) k.cyl(0, Y + 2 + i * 0.65, 0, 0.6 - i * 0.07, 0.2, C.ochre, { seg: 10 });
    },
    s,
  );
  k.solid(x, z, 7 * s, y + floors * 3.6 * s + 5);
}
const SKINS = ['#d9925f', '#c67f4e', '#a9663c', '#e6ab7c'];
export function person(
  k: Kit,
  x: number,
  y: number,
  z: number,
  ry: number,
  o: {
    top: string;
    hat?: Person['hat'];
    skin?: string;
    pants?: string;
    s?: number;
    act?: Person['act'];
    to?: [number, number, number];
  },
) {
  k.people.push({
    p: k.world(x, y, z),
    ry: ry + k.ry,
    s: (o.s ?? 1) * k.scale,
    top: o.top,
    pants: o.pants ?? C.indigo,
    skin: o.skin ?? SKINS[k.people.length % 4],
    hat: o.hat ?? 'hair',
    act: o.act ?? 'wave',
    to: o.to && k.world(...o.to),
  });
}
export function pole(k: Kit, x: number, z: number, y = PLATEAU) {
  k.cyl(x, y - 1, z, 0.2, 10.2, '#6d5a5a', { seg: 7, top: 0.75 });
  for (const h of [8.3, 7.4]) k.box(x, y + h, z, 2.4, 0.18, 0.18, C.dark);
  k.cyl(x + 0.4, y + 5.6, z, 0.36, 1.1, C.stone, { seg: 8 });
}
export function wires(k: Kit, pts: [number, number][], y = PLATEAU) {
  pts.forEach(([x, z]) => pole(k, x, z, y));
  for (let i = 1; i < pts.length; i++)
    for (const o of [-1, 0.2, 1]) {
      const [a, b] = pts[i - 1],
        [c, d] = pts[i],
        S = 5;
      for (let j = 0; j < S; j++) {
        const f = (t: number): [number, number, number] => [
          a + (c - a) * t + o,
          y + 8.5 - Math.sin(t * Math.PI) * 0.9,
          b + (d - b) * t,
        ];
        k.rod(f(j / S), f((j + 1) / S), 0.05, '#2c2a40', { id: 0.2 });
      }
    }
}
export function vending(k: Kit, x: number, z: number, ry: number, color: string = C.red, y = PLATEAU) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0, 0, 1.6, 2.9, 1.2, color);
    k.box(0, 1.25, 0.58, 1.3, 1.4, 0.1, C.white, { glow: 1 });
    for (let i = 0; i < 8; i++)
      k.box(
        -0.48 + (i % 4) * 0.32,
        1.4 + Math.floor(i / 4) * 0.6,
        0.66,
        0.18,
        0.42,
        0.1,
        [C.orange, C.teal, C.ochre, C.pink][i % 4],
        { glow: 0.5, id: 0.3 },
      );
    k.box(0, 0.4, 0.6, 1.1, 0.35, 0.08, C.dark);
  });
}
export function koinobori(k: Kit, x: number, y: number, z: number, h = 11) {
  k.cyl(x, y - 1, z, 0.17, h + 1, C.white, { seg: 7 });
  k.ball(x, y + h + 0.2, z, 0.4, 0.4, 0.4, C.ochre);
  [C.indigo, C.orange, C.pink].forEach((c, i) => {
    const Y = y + h - 1 - i * 2,
      L = 5.4 - i * 0.9,
      r = 0.72 - i * 0.1,
      id = k.newId();
    for (let j = 0; j < 7; j++) {
      const t = j / 6;
      k.ball(
        x + 0.8 + t * L,
        Y - t * t * 0.5,
        z,
        L / 9,
        r * (1 - t * 0.45),
        r * 0.8 * (1 - t * 0.4),
        j % 2 ? c : j ? C.white : c,
        { sway: 0.25 + t * 1.6, id },
      );
    }
    k.ball(x + 0.9, Y + 0.2, z + r * 0.66, 0.24, 0.24, 0.12, C.white, { sway: 0.3 });
    k.ball(x + 0.86, Y + 0.2, z + r * 0.76, 0.11, 0.11, 0.08, C.dark, { sway: 0.3 });
    for (const a of [-1, 1]) k.ball(x + 1.1 + L, Y - 0.6 + a * 0.42, z, 0.75, 0.24, 0.1, c, { sway: 2, id, rz: a * 0.5 });
  });
}
export function boat(k: Kit, x: number, z: number, ry: number, color: string = C.white, sail = false) {
  k.boats.push({ p: k.world(x, 0, z), ry: ry + k.ry, color, sail });
}
export function boatModel(k: Kit, color: string, sail: boolean) {
  k.at(0, 0.15, 0, 0, () => {
    const id = k.newId();
    k.ball(0, 0.35, 0, 1.3, 0.95, 3.8, color, { id });
    k.box(0, 0.62, 0, 2.15, 0.75, 5.4, '#c79a62');
    k.box(0, 0.95, 0, 2.6, 0.22, 6, C.orange);
    if (sail) {
      k.cyl(0, 1, 0.3, 0.12, 6.4, C.wood, { seg: 6 });
      k.box(0, 2.1, 0.2, 3.8, 4.6, 0.1, C.paper, { sway: 0.2 });
      for (let i = 1; i < 4; i++) k.box(0, 2.1 + i * 1.15, 0.28, 3.8, 0.08, 0.1, C.wood, { sway: 0.2 });
    } else {
      k.box(0, 1.1, -0.8, 1.6, 1.7, 1.8, C.white);
      k.box(0, 1.8, 0.14, 1.2, 0.7, 0.1, C.glow, { glow: 0.9 });
      k.box(0, 2.8, -0.8, 1.9, 0.18, 2.2, C.teal);
      k.cyl(0, 2.9, -1, 0.07, 2.4, C.dark, { seg: 5 });
    }
  });
}
export function tetrapods(k: Kit, x: number, z: number, n: number, dx: number, dz: number) {
  for (let i = 0; i < n; i++)
    k.tilt(
      x + dx * i + Math.sin(i * 7) * 0.7,
      0.7 + (i % 3) * 0.35,
      z + dz * i + Math.cos(i * 5) * 0.8,
      i * 1.3,
      i * 2.1,
      i,
      () => {
        const id = k.newId();
        for (const [a, b, c] of [
          [0, 1, 0],
          [0.94, -0.33, 0],
          [-0.47, -0.33, 0.81],
          [-0.47, -0.33, -0.81],
        ])
          k.rod([0, 0, 0], [a * 1.7, b * 1.7, c * 1.7], 0.52, C.stone, { id });
      },
    );
}
export function pier(k: Kit, x: number, z: number, len: number, ry: number) {
  k.at(x, 0, z, ry, () => {
    const id = k.newId();
    for (let i = 0; i < len / 1.1; i++) k.box(0, 1.9, i * 1.1, 3.2, 0.22, 0.95, i % 3 ? '#a87850' : '#96683f', { id });
    for (let i = 0; i < len / 5; i++) for (const s of [-1.4, 1.4]) k.cyl(s, -4, i * 5, 0.24, 6.8, C.wood, { seg: 7 });
  });
}

export function runway(k: Kit, s: Signs, rz: number, n: string) {
  const { hl, hw } = RUN,
    y = PLATEAU;
  k.at(0, y, rz, 0, () => {
    k.box(0, -1.2, 0, hl * 2, 1.3, hw * 2, C.tar);
    k.box(0, -1.3, 0, hl * 2 + 2.4, 1.33, hw * 2 + 2.4, '#d9c9a4');
    const id = 0.5;
    for (let i = -5; i <= 5; i++) k.box(i * 9, 0.02, 0, 4.4, 0.12, 0.55, C.white, { id });
    for (const e of [-1, 1]) {
      for (let i = 0; i < 6; i++) k.box(e * (hl - 5), 0.02, -5 + i * 2, 6, 0.12, 0.95, C.white, { id });
      k.sign(s.text(n, { bg: C.tar, fg: C.white, border: C.tar, w: 96, h: 96 }), e * (hl - 13), 0.17, 0, 6, 6, {
        rx: -Math.PI / 2,
        ry: (e * Math.PI) / 2,
      });
    }
    for (const zz of [-1, 1])
      for (let i = 0; i <= 12; i++) {
        k.cyl(-hl + (i * hl) / 6, 0, zz * (hw + 0.6), 0.2, 0.5, C.dark, { seg: 6 });
        k.ball(-hl + (i * hl) / 6, 0.62, zz * (hw + 0.6), 0.27, 0.27, 0.27, i % 2 ? C.orange : C.glow, { glow: 1 });
      }
  });
}
export const curve = (...p: [number, number, number][]) => new CatmullRomCurve3(p.map((a) => new Vector3(...a)));
