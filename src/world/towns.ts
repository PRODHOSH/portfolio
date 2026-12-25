import { awards as prizes, certs, education, experience, faq, products, projects, services } from '../content';
import { BADGES } from '../ui/badges';
import { rng } from '../core/math';
import { camps, heightLocal, PLATEAU, type Island, type IslandId } from './islands';
import type { Kit } from './kit';
import { ME } from './me';
import {
  boat,
  C,
  curve,
  house,
  koinobori,
  lantern,
  lanternString,
  pagoda,
  person,
  pier,
  pole,
  ROOFS,
  runway,
  shop,
  stoneLantern,
  tetrapods,
  torii,
  vending,
  windows,
  wires,
} from './props';
import type { Cell, Signs } from './signs';

/** near: hemmed in, so a phone camera must not back away. */
export type Stop = { look: [number, number, number]; cam: [number, number, number]; near?: boolean };
export type Town = { stops: Stop[]; clear?: [x: number, z: number, hx: number, hz: number][] };
export type Art = (key: string) => Cell | undefined;
type Build = (k: Kit, s: Signs, i: Island, art: Art) => Town;
/** Where the fireworks start, in the festival island's own frame. */
export const BARGE = { x: 0, z: -118 };
const P = PLATEAU,
  PI = Math.PI;
export const SHOP_COLORS = ['#e8562a', '#2c3b6e', '#3f8f8a', '#cf3a2b', '#7a4a86', '#d98a1f'];

/** A company's real logo on a clean white board. */
const logoBoard = (
  k: Kit,
  a: Cell | undefined,
  x: number,
  y: number,
  z: number,
  s: number,
  frame: string = C.dark,
  both = false,
) => {
  k.box(x, y - s / 2 - s * 0.05, z - 0.16, s * 1.1, s * 1.1, 0.26, frame);
  if (a) {
    k.sign(a, x, y, z, s, s, { glow: 0.55 });
    if (both) k.sign(a, x, y, z - 0.34, s, s, { glow: 0.55, ry: PI });
  }
};
const about: Build = (k, s) => {
  // control tower
  k.at(-26, P, -4, 0, () => {
    k.cyl(0, -1, 0, 3.4, 17, C.cream, { top: 0.72, seg: 14 });
    for (let i = 0; i < 3; i++) k.cyl(0, 2.6 + i * 4.6, 0, 3.36 - i * 0.32, 1.5, C.orange, { top: 0.965, seg: 14 });
    k.cyl(0, 15.6, 0, 3.1, 1, C.dark, { top: 1.5, seg: 14 });
    k.cyl(0, 16.6, 0, 4.4, 3, C.sky, { top: 1.13, seg: 10, glow: 0.7 });
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * PI * 2;
      k.rod([Math.sin(a) * 4.45, 16.5, Math.cos(a) * 4.45], [Math.sin(a) * 5, 19.7, Math.cos(a) * 5], 0.13, C.dark, { id: 0.2 });
    }
    k.roof(0, 19.5, 0, 13.5, 3, 13.5, C.tile, { hip: true, lift: 0.26 });
    k.cyl(0, 22, 0, 0.12, 4, C.dark, { seg: 5 });
    k.ball(0, 26, 0, 0.4, 0.4, 0.4, C.red, { glow: 1 });
  });
  k.solid(-26, -4, 6, 30);
  // terminal
  k.at(2, P, -6, 0, () => {
    k.box(0, -1, 0, 30, 1.4, 13, C.stone);
    k.box(0, 0.4, 0, 28, 5, 11, C.cream);
    windows(k, 0, 1, 5.5, 7, 2.9, 3.3, 3.8);
    for (let i = 0; i < 8; i++) k.box(-13.6 + i * 3.88, 0.4, 7.2, 0.4, 4.8, 0.4, C.orange, { id: 0.4 });
    k.roof(0, 5.1, 0.5, 33, 3.4, 18, C.tile, { hip: true, lift: 0.16 });
    k.box(0, 6.4, 0, 18, 3, 6, C.cream);
    windows(k, 0, 7, 3, 5, 2.2, 1.6, 3.2);
    k.roof(0, 9.1, 0, 21.5, 4, 9.5, C.tile, {});
    k.box(0, 6.9, 8.3, 17, 2.6, 0.4, C.orange);
    k.sign(s.text('PRODHOSH AIRFIELD', { bg: C.orange, fg: C.white, border: C.white, w: 640, h: 96 }), 0, 8.2, 8.55, 16.4, 2.4, {
      glow: 0.7,
    });
  });
  k.solid(2, -6, 15, 16);
  // hangar with its doors open, tools of the trade on the wall
  k.at(42, P, -6, -0.12, () => {
    const id = k.newId();
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * PI,
        b = ((i + 1) / 8) * PI;
      if (i < 8) {
        const x = (Math.cos(a) + Math.cos(b)) * 5.5,
          y = (Math.sin(a) + Math.sin(b)) * 5;
        k.box(x, y - 2.1, 0, 0.45, 4.35, 15, i % 2 ? C.teal : '#57a39c', { rz: (a + b) / 2, id });
      }
    }
    k.box(0, -0.8, 0, 22, 0.9, 16, C.stone);
    k.box(0, 0, -7, 20, 6, 0.4, C.dark);
    k.box(0, 0, -7, 14, 9, 0.4, C.dark);
    k.sign(s.text('HANGAR', { bg: C.paper, fg: C.orange }), 0, 10.9, 7.4, 7, 1.75);
    for (let i = 0; i < 5; i++) {
      k.box(-7 + i * 3.5, 0, -4.6, 2.2, 1.6 + (i % 2) * 1.2, 2, [C.orange, C.ochre, C.indigo, C.pink, C.cream][i]);
    }
    k.box(5, 0, 1, 3.6, 1.1, 1.6, C.wood);
    k.cyl(-5.5, 0, 1.6, 0.9, 1.8, C.red, { seg: 12 });
    lantern(k, -3, 7.6, 3, 1.4, C.glow);
    lantern(k, 3, 7.6, 3, 1.4, C.glow);
  });
  k.solid(42, -6, 12, 17);
  koinobori(k, -48, P, 20, 13);
  koinobori(k, 64, P, 16, 11);
  for (const x of [-9, 9]) stoneLantern(k, x, P, 19);
  vending(k, 18.5, 1.6, 0);
  vending(k, 20.4, 1.6, 0, C.teal);
  person(k, -7, P, 13, 0.3, { top: C.orange, hat: 'cap' });
  person(k, 14, P, 14, -0.4, { top: C.pink, hat: 'bun' });
  person(k, 31, P, 8, 0.6, { top: C.teal, hat: 'towel' });
  wires(k, [
    [-60, 8],
    [-42, 6],
    [-14, 16.5],
  ]);
  pier(k, -40, 64, 26, 0.2);
  boat(k, -48, 82, 0.6, C.white);
  boat(k, 30, 82, 1.9, C.white, true);
  tetrapods(k, 20, 74, 9, 3, -0.4);
  for (let q = 0; q < 6; q++)
    person(k, -28 + q * 9, P, 9.4 + (q % 3) * 0.8, 0, {
      top: SHOP_COLORS[q],
      hat: (['cap', 'kasa', 'bun'] as const)[q % 3],
      act: 'walk',
      to: [24 - q * 6, P, 10 + (q % 2)],
    });
  return {
    stops: [
      { look: [ME.x - 0.6, P + 3.7, ME.z], cam: [ME.x + 4.6, P + 6, ME.z + 11.4], near: true },
      { look: [42, 8, -4], cam: [36, 10, 24] },
    ],
    clear: [[2, 4, 50, 16]],
  };
};

const work: Build = (k, s, _i, art) => {
  const stops: Stop[] = [],
    r = rng(8);
  projects.forEach((p, i) => {
    const half = Math.ceil(projects.length / 2),
      front = i < half,
      j = front ? i : i - half,
      gap = front ? 12.1 : 11.5,
      X = (j - ((front ? half : projects.length - half) - 1) / 2) * gap,
      z = front ? -9 : -47;
    shop(k, s, X, z, {
      name: p.name.toUpperCase(),
      color: SHOP_COLORS[i % 6],
      roof: ROOFS[(i * 5) % 6],
      floors: front ? 1 + ((i * 7) % 3) : 2 + ((i * 5) % 2),
      banner: p.name
        .replace(/[^A-Za-z]/g, '')
        .slice(0, 5)
        .toUpperCase(),
      w: front ? 10.6 : 10.2,
    });
    const a = art(p.name); // the print on an easel outside each shop
    k.at(X + 2.4, P, z + 9.1, -0.18, () => {
      k.box(0, 0.5, -0.12, 3.9, 3.9, 0.2, C.wood);
      k.rod([-1.6, 0, -0.9], [-1.2, 3, -0.1], 0.09, C.dark);
      k.rod([1.6, 0, -0.9], [1.2, 3, -0.1], 0.09, C.dark);
      if (a) k.sign(a, 0, 2.45, 0.02, 3.55, 3.55, { glow: 0.55 });
    });
    stops.push({ look: [X, P + 4.6, z + 4], cam: [X + 3.4, P + 6.2, z + 23.5] });
  });
  // back skyline and the tower
  for (let i = 0; i < 9; i++) {
    const x = -60 + i * 15 + r() * 4,
      h = 14 + r() * 16;
    if (Math.abs(x) < 11) continue;
    const z = -69 - r() * 8;
    k.at(x, P - 1, z, 0, () => {
      k.box(0, 0, 0, 9, h, 8, ['#d8c39c', '#b9a7a0', C.cream, '#a9b7b8'][i % 4]);
      for (let f = 0; f < Math.floor(h / 3.4) - 1; f++)
        windows(k, 0, 1.6 + f * 3.3, 4, 3, 1.7, 1.6, 2.6, { glow: r() > 0.3 ? 1 : 0.15 });
      k.box(0, h, 0, 9.6, 0.5, 8.6, C.dark);
      k.cyl(2, h + 0.5, 0, 1.3, 2.4, '#b06f4c', { seg: 9 });
    });
    k.solid(x, z, 6, P + h + 3);
  }
  k.at(0, P + 4, -76, 0, () => {
    const id = k.newId(),
      H = 62;
    const w = (t: number) => 9.5 * Math.pow(1 - t, 1.9) + 0.55;
    for (let i = 0; i < 12; i++) {
      const a = i / 12,
        b = (i + 1) / 12,
        wa = w(a),
        wb = w(b),
        col = i % 4 === 3 ? C.white : C.orange;
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        k.rod([sx * wa, a * H, sz * wa], [sx * wb, b * H, sz * wb], 0.42 - a * 0.2, col, { id });
        const [nx, nz] = [-sz, sx];
        if (i < 9) {
          k.rod([sx * wa, a * H, sz * wa], [nx * wb, b * H, nz * wb], 0.2, col, { id });
          k.rod([sx * wb, b * H, sz * wb], [nx * wb, b * H, nz * wb], 0.2, col, { id });
        }
      }
    }
    k.box(0, H * 0.4, 0, 9, 2.8, 9, C.white);
    k.box(0, H * 0.4 + 0.8, 0, 9.2, 1.2, 9.2, C.glow, { glow: 1 });
    k.box(0, H * 0.7, 0, 3.4, 1.7, 3.4, C.white);
    k.cyl(0, H, 0, 0.2, 8, C.white, { seg: 6 });
    k.ball(0, H + 8, 0, 0.6, 0.6, 0.6, C.red, { glow: 1 });
  });
  k.solid(0, -76, 9, 60);
  for (let i = 0; i < 6; i++) {
    const x = -78.4 + i * 26.8;
    lanternString(k, [x - 13, P + 9.6, 1], [x, P + 9.2, 17], 5);
    pole(k, x, 17);
  }
  for (let i = 0; i < 9; i++)
    person(k, -60.5 + i * 12.1 + (i > 4 ? 12.1 : 0), P, -0.4 + (i % 3) * 0.7, 0.3 - (i % 4) * 0.2, {
      top: SHOP_COLORS[i % 6],
      hat: (['kasa', 'bun', 'cap', 'towel'] as const)[i % 4],
    });
  torii(k, 0, P, 34, 1.5);
  for (let i = 0; i < 4; i++) vending(k, -40 + i * 27, 14, PI, i % 2 ? C.red : C.teal);
  koinobori(k, -72, P, 44, 11);
  boat(k, 40, 96, 1.4);
  boat(k, -30, 98, 1.7, C.white, true);
  pier(k, 60, 78, 22, 0.3);
  for (let q = 0; q < 14; q++)
    person(k, -80 + q * 11, P, 5.5 + (q % 4) * 1.5, 0, {
      top: SHOP_COLORS[(q * 5) % 6],
      hat: (['bun', 'kasa', 'cap', 'towel', 'hair'] as const)[q % 5],
      act: 'walk',
      to: [70 - q * 9, P, 5 + ((q * 3) % 5) * 1.4],
    });
  return {
    stops,
    clear: [
      [0, 2, 84, 17],
      [0, -40, 78, 16],
      [0, 30, 8, 14],
    ],
  };
};

const market: Build = (k, s, _i, art) => {
  const stops: Stop[] = [];
  products.forEach((p, i) => {
    const x = (i - (products.length - 1) / 2) * 18.4,
      z = -11 - (i % 2) * 1.6,
      col = SHOP_COLORS[(i * 2) % 6];
    k.at(x, P, z, 0, () => {
      // yatai stall with a striped awning
      k.box(0, -1, 0, 14, 1.2, 8.4, C.stone);
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(a * 6, 0, b * 3, 0.42, 6.6, 0.42, C.wood, { id: 0.3 });
      k.box(0, 0.2, 2.6, 12.4, 2, 1.6, C.wood);
      k.box(0, 2.2, 2.6, 13, 0.3, 2.2, '#c79a62');
      k.box(0, 0.2, -3, 12, 6, 0.3, C.cream);
      const id = k.newId();
      for (let j = 0; j < 10; j++)
        k.tilt(-6.3 + j * 1.4, 6.9, 1.2, 0.34, 0, 0, () =>
          k.box(0, 0, 0, 1.42, 0.22, 8.8, j % 2 ? C.white : col, { id: id * (j % 2 ? 1 : 0.8) }),
        );
      for (let j = 0; j < 10; j++) k.box(-6.3 + j * 1.4, 4.4, 5.35, 1.4, 1, 0.12, j % 2 ? C.white : col, { sway: 0.14, id: 0.5 });
      k.box(0, 8.2, 0.6, 12.6, 3, 0.5, C.dark);
      k.sign(s.text(p.name.toUpperCase(), { bg: col, fg: C.white, border: C.white }), 0, 9.7, 0.92, 12, 2.7, { glow: 0.8 });
      const a = art(p.name);
      k.box(0, 2.3, -2.7, 4.1, 4.1, 0.2, C.dark);
      if (a) k.sign(a, 0, 4.35, -2.55, 3.8, 3.8, { glow: 0.7 });
      for (let j = 0; j < 5; j++) lantern(k, -5.4 + j * 2.7, 4.2, 6.1, 1, j % 2 ? C.paper : C.red);
      person(k, 3.7, 0, -0.6, 0, { top: col, hat: (['towel', 'cap', 'bun', 'kasa'] as const)[i % 4] });
    });
    if (p.name === 'EveryScreen')
      k.at(x - 3.4, P + 2.5, z + 2.6, 0.2, () => {
        k.box(0, 0, 0, 1.9, 1.3, 0.14, C.dark);
        k.box(0, 0.1, 0.06, 1.7, 1.1, 0.1, C.sky, { glow: 0.9 });
        k.box(1.8, 0, 0.1, 0.65, 1.2, 0.12, C.dark);
        k.box(1.8, 0.08, 0.16, 0.54, 1.04, 0.1, C.sky, { glow: 0.9 });
      });
    if (p.name === 'ForkGuard')
      k.at(x - 3, P + 2.5, z + 2.6, 0, () => {
        k.lathe(
          'shield',
          [
            [0.02, 0],
            [0.7, 0.6],
            [1, 1.5],
            [0.95, 2.2],
            [0.02, 2.3],
          ],
          0,
          0,
          0,
          0.9,
          C.teal,
        );
      });
    if (p.name === 'Fuji Home')
      k.at(x - 3.2, P + 2.5, z + 2.6, 0, () => {
        k.cyl(0, 0, 0, 1.6, 1.9, '#4a6a9a', { top: 0.24, seg: 12 });
        k.cyl(0, 1.2, 0, 0.8, 0.72, C.white, { top: 0.48, seg: 12 });
      });
    if (p.name === 'Hatch')
      k.at(
        x + 4,
        P + 11.1,
        z + 0.6,
        0.15,
        () => {
          // the egg from its icon, with a little black notch looking out
          k.ball(0, 0.75, 0, 0.82, 0.86, 0.82, C.indigo);
          for (let q = 0; q < 9; q++) {
            const a = (q / 9) * PI * 2;
            k.cyl(Math.sin(a) * 0.68, 1.2, Math.cos(a) * 0.68, 0.24, 0.42, C.indigo, { top: 0.02, seg: 4, id: 0.4 });
          }
          k.box(0, 1.2, 0, 1.05, 0.66, 0.34, '#17141c');
          k.ball(0.32, 1.62, 0.19, 0.09, 0.09, 0.05, C.sky, { glow: 1 });
          k.tilt(-0.35, 2.35, -0.1, 0, 0, 0.5, () => k.ball(0, 0, 0, 0.76, 0.46, 0.76, '#3a4a86'));
        },
        1.6,
      );
    if (p.name === 'Explore Once')
      k.at(x - 3.2, P + 2.5, z + 2.6, 0.4, () => {
        k.ring(0, 1.2, 0, 0.8, 0.16, C.orange);
        k.cyl(0, 1.1, 0, 0.8, 0.12, C.sky, { rx: PI / 2 });
        k.rod([0.6, 0.6, 0], [1.3, -0.1, 0], 0.16, C.wood);
      });
    k.solid(x, z, 8, P + 11);
    stops.push({ look: [x, P + 5.4, z], cam: [x + 2.6, P + 6.6, z + 24] });
  });
  const PX = [-46, -27.6, -9.2, 9.2, 27.6, 46];
  for (let i = 0; i < PX.length - 1; i++) lanternString(k, [PX[i], P + 11.6, 3], [PX[i + 1], P + 11.6, 3], 7, 1.3);
  for (const [x, z] of PX.map((x) => [x, 3] as const)) pole(k, x, z, P + 2);
  for (let i = 0; i < 8; i++)
    person(k, -45 + i * 11.3 + (i % 2) * 4, P, 1 + (i % 3) * 0.8, PI + (i % 3) * 0.4, {
      top: SHOP_COLORS[(i + 3) % 6],
      hat: (['kasa', 'bun', 'cap', 'towel'] as const)[i % 4],
    });
  // ferris wheel stand (the wheel itself turns, see creatures.ts)
  k.at(0, P + 2, -46, 0, () => {
    for (const z of [-3, 3]) for (const x of [-8, 8]) k.rod([x, -2, z], [0, 20, z * 0.6], 0.5, C.white, { id: 0.4 });
  });
  torii(k, 0, P, 22, 1.2);
  koinobori(k, -52, P, 24, 10);
  boat(k, 10, 68, 1.5);
  boat(k, -30, 66, 1.2, C.white, true);
  for (let q = 0; q < 8; q++)
    person(k, -44 + q * 11, P, 4.6 + (q % 3), 0, {
      top: SHOP_COLORS[(q * 5 + 1) % 6],
      hat: (['bun', 'kasa', 'hair'] as const)[q % 3],
      act: 'walk',
      to: [40 - q * 9, P, 4 + (q % 4)],
    });
  return {
    stops,
    clear: [
      [0, -4, 52, 14],
      [0, -46, 14, 6],
    ],
  };
};

const makers: Build = (k, s) => {
  const stops: Stop[] = [],
    tops: ((k: Kit) => void)[] = [
      (k) => {
        k.box(0, 0, 0, 6, 4.2, 0.6, C.white);
        k.box(0, 3.4, 0.1, 6, 0.8, 0.6, C.orange);
        for (let i = 0; i < 3; i++) k.ball(-2.4 + i * 0.6, 3.8, 0.45, 0.18, 0.18, 0.1, C.white);
        k.box(-1.5, 1.6, 0.35, 2.2, 1.3, 0.1, C.pink);
        k.box(1.3, 2.4, 0.35, 2.4, 0.4, 0.1, C.indigo);
        k.box(1.3, 1.7, 0.35, 2.4, 0.4, 0.1, C.indigo);
        k.box(0.7, 0.7, 0.35, 1.2, 0.6, 0.1, C.orange);
      },
      (k) => {
        k.box(-1.5, 0, 0, 2.7, 2.7, 2.7, C.teal);
        k.box(1.5, 0, 0, 2.7, 2.7, 2.7, C.ochre);
        k.box(0, 2.7, 0, 2.7, 2.7, 2.7, C.orange);
      },
      (k) => {
        k.box(0, 0, 0, 3.2, 5.8, 0.7, C.indigo, { rz: -0.12 });
        k.box(0, 0.7, 0.12, 2.7, 4.5, 0.7, C.sky, { rz: -0.12, glow: 0.8 });
        k.ball(-0.2, 0.45, 0.42, 0.22, 0.22, 0.1, C.white);
      },
      (k) => {
        k.box(0, 0, 0, 4.6, 2.6, 2.4, C.red);
        k.box(0, 2.6, 0, 4.9, 0.5, 2.7, '#a52a22');
        k.box(0, 1.7, 1.25, 1, 0.9, 0.2, C.ochre);
        k.ring(0, 3.4, 0, 0.9, 0.2, C.dark);
      },
      (k) => {
        k.box(0, 0.6, 0, 4, 3.3, 3.2, C.sky);
        k.ball(-0.9, 2.5, 1.65, 0.55, 0.55, 0.2, C.white, { glow: 0.8 });
        k.ball(0.9, 2.5, 1.65, 0.55, 0.55, 0.2, C.white, { glow: 0.8 });
        k.ball(-0.9, 2.5, 1.82, 0.22, 0.22, 0.1, C.dark);
        k.ball(0.9, 2.5, 1.82, 0.22, 0.22, 0.1, C.dark);
        k.box(0, 1.2, 1.6, 1.8, 0.3, 0.12, C.dark);
        k.cyl(0, 3.9, 0, 0.1, 1.2, C.dark);
        k.ball(0, 5.3, 0, 0.4, 0.4, 0.4, C.orange, { glow: 1 });
        k.box(-2.3, 1.3, 0, 0.6, 1.7, 0.9, C.orange);
        k.box(2.3, 1.3, 0, 0.6, 1.7, 0.9, C.orange);
      },
      (k) => {
        k.tilt(0, 0.4, 0, 0, 0, -0.5, () => {
          k.cyl(0, 2, 0, 0.42, 4.6, C.wood);
          k.cyl(0, 1.5, 0, 0.66, 0.9, C.ochre);
          k.lathe(
            'brush',
            [
              [0.02, 0],
              [0.5, 0.7],
              [0.72, 1.4],
              [0.6, 2],
            ],
            0,
            -0.4,
            0,
            1,
            C.dark,
          );
        });
        k.ball(1.6, 0.2, 0.6, 1.5, 0.2, 1, C.orange);
      },
      (k) => {
        for (const [x, y, r, c] of [
          [-1.1, 2, 1.7, C.ochre],
          [1.6, 3.4, 1.25, C.orange],
        ] as const) {
          k.cyl(x, y, 0, r, 0.8, c, { rx: PI / 2, seg: 18 });
          const id = k.newId();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * PI * 2 + x;
            k.box(x + Math.cos(a) * r * 1.1, y + 0.4 + Math.sin(a) * r * 1.1 - 0.3, 0, 0.6, 0.6, 0.8, c, { rz: a, id });
          }
          k.cyl(x, y, 0.1, r * 0.35, 0.9, C.dark, { rx: PI / 2 });
        }
      },
      (k) => {
        const id = k.newId();
        for (const [x, y, r] of [
          [0, 2.4, 1.8],
          [-1.9, 1.8, 1.3],
          [1.9, 1.8, 1.4],
          [0.6, 1.5, 1.5],
          [-0.7, 1.5, 1.4],
        ])
          k.ball(x, y, 0, r, r * 0.86, r * 0.8, C.white, { id });
        k.box(0, 0.1, 1, 0.5, 1.6, 0.4, C.orange);
        k.cyl(0, 1.6, 1, 0.8, 0.9, C.orange, { top: 0.05, seg: 4 });
      },
    ];
  services.forEach((v, i) => {
    const x = -49 + i * 14,
      z = i % 2 ? -13 : -10,
      col = SHOP_COLORS[(i * 5) % 6],
      roof = ROOFS[(i * 5 + 1) % 6];
    k.at(x, P, z, 0, () => {
      k.box(0, -1.4, 0, 11.6, 1.7, 10, C.stone);
      k.box(0, 0.3, 0, 11, 5.2, 9, i % 2 ? '#ead9b6' : C.cream);
      k.box(0, 0.3, 4.5, 6.4, 4, 0.3, C.dark);
      k.box(0, 0.4, 4.5, 5.8, 3.7, 0.5, C.glow, { glow: 0.85 });
      k.box(-1.6, 0.4, 4.4, 2, 1.5, 1.6, C.wood);
      for (const a of [-1, 1]) {
        k.box(a * 5.4, 0.3, 4.5, 0.42, 5.2, 0.42, C.wood, { id: 0.3 });
        windows(k, a * 4.3, 1.6, 4.5, 1, 1.3, 1.8, 1);
      }
      k.roof(0, 5.3, 0, 13.2, 2.4, 12, roof, { hip: true, lift: 0.24 });
      k.box(0, 5.8, 5, 9.6, 2.1, 0.4, C.dark);
      k.sign(s.text(v.words.join(' '), { bg: col, fg: C.white, border: C.white, w: 448, h: 96 }), 0, 6.85, 5.25, 9.2, 1.95, {
        glow: 0.7,
      });
      k.at(0, 7.4, -0.5, 0, () => tops[i](k), 1.05);
      k.cyl(4.4, 5.6, -2.6, 0.55, 3.4, C.stone2, { seg: 8 });
    });
    k.solid(x, z, 7, P + 13);
    person(k, x + 3.4, P, z + 7.4, 0.2 - i * 0.1, { top: col, hat: (['towel', 'cap', 'kasa', 'bun'] as const)[i % 4] });
    stops.push({ look: [x, P + 6, z + 2], cam: [x + 2.8, P + 7, z + 25] });
  });
  wires(k, [
    [-58, -20],
    [-30, -21],
    [-2, -21],
    [26, -21],
    [56, -20],
  ]);
  torii(k, 0, P, 22, 1.2);
  koinobori(k, 54, P, 22, 11);
  boat(k, -20, 74, 1.5);
  pier(k, 30, 60, 20, 0.1);
  vending(k, 9, 6, 0.1);
  for (let i = 0; i < 6; i++) k.cyl(-20 + i * 1.7, P, 18 + (i % 2), 0.75, 1.6, i % 3 ? C.wood : C.orange, { seg: 10 });
  for (let q = 0; q < 6; q++)
    person(k, -50 + q * 16, P, 1.5 + (q % 3), 0, {
      top: SHOP_COLORS[(q * 5 + 2) % 6],
      hat: (['towel', 'cap', 'kasa'] as const)[q % 3],
      act: 'walk',
      to: [44 - q * 14, P, 1 + (q % 4)],
    });
  return { stops, clear: [[0, -4, 60, 15]] };
};

const fuji: Build = (k, s, i, art) => {
  const stops: Stop[] = [],
    H = (x: number, z: number) => heightLocal(i, x, z),
    roles = [...experience[0].roles].reverse(),
    N = roles.length;
  const camp = (j: number): [number, number] => [camps()[j].x, camps()[j].z];
  // Stone steps leave from behind one camp and arrive at the open side of the next, so they never cross a house or a sign.
  const steps = (a: [number, number], b: [number, number]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(L / 1.7),
      ry = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (let q = 0; q <= n; q++) {
      const t = q / n,
        bow = Math.sin(t * PI) * 2.4,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t + bow;
      k.box(x, H(x, z) - 1.1, z, 2.5, 1.5, 1.15, q % 2 ? '#d9b98c' : '#cda877', { ry, id: 0.3 + (q % 3) * 0.12 });
    }
  };
  for (let j = 0; j < N; j++) {
    const [x, z] = camp(j),
      sd = j % 2 ? 1 : -1,
      into: [number, number] = [x - sd * 8.8, z + 1.5];
    if (!j) steps([-1, 100], into);
    if (j < N - 1) {
      const [u, w] = camp(j + 1);
      steps([x - sd * 8.8, z - 5], [u + sd * 8.8, w + 1.5]);
    } else steps([x - sd * 8.8, z - 5], [0, z - 20]);
  }
  roles.forEach((role, j) => {
    const [x, z] = camp(j),
      y = camps()[j].y,
      side = j % 2 ? 1 : -1,
      col = SHOP_COLORS[j % 6];
    k.at(x, y, z, 0, () => {
      const id = k.newId();
      k.box(0, -9, -1.2, 15.4, 9.2, 10.4, C.stone2, { id });
      for (let a = 0; a < 18; a++)
        k.box(-6.6 + (a % 9) * 1.65, -1.5 - Math.floor(a / 9) * 1.25, 3.95, 1.5, 1.1, 0.24, a % 3 ? C.stone : '#8d8898', {
          id: 0.2 + ((a * 7) % 10) * 0.07,
        });
      k.box(0, 0, -1.2, 15.8, 0.42, 10.8, C.cream);
      for (let a = 0; a < 7; a++) k.cyl(-7.2 + a * 2.4, 0.4, 3.8, 0.11, 1.1, C.wood, { seg: 6 });
      k.box(0, 1.2, 3.8, 14.6, 0.14, 0.14, C.wood);
      house(k, side * 3.2, -3.6, 0, { w: 7.2, d: 5, h: 3, y: 0.3, roof: ROOFS[(j * 5 + 1) % 6], wall: C.cream });
      // the company's logo on a board, its name on a plank below
      const lx = side * -3.9;
      for (const a of [-1, 1]) k.cyl(lx + a * 2.2, 0.4, -1.9, 0.17, 6.9, C.wood, { seg: 6, id: 0.3 });
      logoBoard(k, art(role.logo), lx, 5.1, -1.6, 4.1, col);
      k.box(lx, 1.55, -1.75, 5, 1.15, 0.2, C.dark);
      k.sign(
        s.text(role.org.toUpperCase(), { bg: col, fg: C.white, border: C.white, w: 320, h: 72 }),
        lx,
        2.13,
        -1.62,
        4.8,
        1.05,
        { glow: 0.6 },
      );
      k.cyl(side * 7, 0.4, 2.6, 0.12, 6.4, C.wood, { seg: 6 });
      k.box(side * 7 - side * 1.25, 5, 2.6, 2.4, 1.5, 0.08, col, { sway: 0.25 });
      person(k, side * 0.6, 0.4, 1.6, -0.1, { top: col, hat: (['cap', 'towel', 'hair'] as const)[j % 3], s: 1.2 });
      k.ball(side * -2.3, 0.6, 2, 0.6, 0.35, 0.6, C.stone);
      k.cyl(side * -2.3, 0.8, 2, 0.32, 0.9, C.orange, { top: 0.05, seg: 6, glow: 1 });
    });
    stops.unshift({ look: [x, y + 3.6, z - 1], cam: [x + side * 4.5, y + 6.6, z + 21.5] });
  });
  // three base villages; every club, program and team has its own board on the village green
  experience.slice(1).forEach((g, j) => {
    const x = [-64, -26, 48][j],
      z = [128, 134, 130][j],
      col = [C.teal, C.indigo, C.red][j],
      y = H(x, z),
      logos = [...new Set(g.roles.map((r) => r.logo))];
    k.at(x, y - PLATEAU, z, 0, () => {
      house(k, 0, -3, 0, { w: 13, d: 8, h: 4, roof: ROOFS[j], floors: 2 });
      k.box(0, P + 4.6, 1.5, 11, 2, 0.35, C.dark);
      k.sign(
        s.text(['CLUBS', 'OPEN SOURCE', 'VOLUNTEERING'][j], { bg: col, fg: C.white, border: C.white }),
        0,
        P + 5.6,
        1.75,
        10.6,
        1.8,
        { glow: 0.7 },
      );
      logos.forEach((l, q) => {
        const lx = (q - (logos.length - 1) / 2) * 3.7;
        k.cyl(lx, P - 0.6, 5.6, 0.14, 2.4, C.wood, { seg: 6 });
        logoBoard(k, art(l), lx, P + 3, 5.9, 2.6, col);
      });
    });
    stops.push({ look: [x, y + 4.4, z + 2], cam: [x + 3, y + 7.4, z + 24] });
  });
  koinobori(k, -58, P, 154, 12);
  koinobori(k, 66, P, 152, 12);
  for (const x of [-20, 0]) stoneLantern(k, x, P, 154, 1.2);
  pagoda(k, 88, H(88, 112), 112, 5, 1.25);
  boat(k, -30, 214, 1.4, C.white, true);
  boat(k, 40, 212, 1.8);
  return {
    stops,
    clear: [
      [-10, 145, 10, 20],
      [0, 60, 62, 100],
    ],
  };
};

const school: Build = (k, s, _i, art) => {
  const big = (x: number, name: string, wall: string, roof: string, dome: boolean, crest: Cell | undefined) => {
    k.at(x, P, -26, 0, () => {
      k.box(0, -1.4, 0, 35, 1.8, 15, C.stone);
      k.box(0, 0.4, 0, 33, 11, 13, wall);
      for (let f = 0; f < 3; f++) {
        windows(k, -10.6, 1.6 + f * 3.5, 6.5, 4, 1.9, 2.2, 2.7);
        windows(k, 10.6, 1.6 + f * 3.5, 6.5, 4, 1.9, 2.2, 2.7);
        k.box(0, 0.6 + f * 3.55, 6.55, 33, 0.3, 0.3, C.white, { id: 0.3 });
      }
      k.box(0, 0.4, 1.4, 8, 15, 13, C.cream);
      k.box(0, 0.4, 8, 4, 4.4, 0.3, C.dark);
      k.box(0, 0.5, 8.1, 3.5, 4, 0.3, C.glow, { glow: 0.8 });
      logoBoard(k, crest, 0, 10.5, 8.2, 4.4, C.indigo);
      k.roof(0, 11.3, 0, 36, 3.4, 16, roof, { hip: true, lift: 0.14 });
      if (dome) {
        k.cyl(0, 15.2, 1.4, 3.8, 1.6, C.cream, { seg: 16 });
        k.ball(0, 16.6, 1.4, 3.8, 3.6, 3.8, roof);
        k.cyl(0, 20, 1.4, 0.14, 3, C.ochre);
      } else k.roof(0, 15.2, 1.4, 11.5, 4.6, 15.5, roof, {});
      k.box(0, 5.6, 8.1, 12.4, 2.1, 0.4, C.dark);
      k.sign(s.text(name, { bg: C.paper, fg: C.indigo, w: 448, h: 80 }), 0, 6.65, 8.4, 12, 2, { glow: 0.6 });
    });
    k.solid(x, -26, 17, P + 18);
  };
  big(-26, 'VIT CHENNAI', '#dfa886', C.tile, false, art(education[0].logo));
  big(24, 'IIT MADRAS', '#e9d5a8', C.red, true, art(education[1].logo));
  // seaside court
  k.at(8, P, 14, 0, () => {
    k.box(0, -0.8, 0, 32, 1, 17, '#c9643f');
    k.box(0, -0.78, 0, 33.4, 0.96, 18.4, C.cream);
    const id = 0.5;
    k.box(0, 0.22, 0, 0.25, 0.06, 17, C.white, { id });
    k.add(ringFlat(), 0, 0.25, 0, 3, 1, 3, C.white, { id });
    for (const e of [-1, 1]) {
      k.box(e * 12.6, 0.2, 0, 6.8, 0.06, 5, C.indigo, { id: 0.45 });
      k.cyl(e * 15.6, 0, 0, 0.26, 6.6, C.dark, { seg: 7 });
      k.rod([e * 15.6, 6.2, 0], [e * 14.2, 6.6, 0], 0.2, C.dark);
      k.box(e * 14.1, 5.4, 0, 0.2, 2.8, 4.4, C.white);
      k.box(e * 13.98, 5.8, 0, 0.1, 1.2, 1.6, C.orange);
      k.ring(e * 13, 5.7, 0, 0.95, 0.12, C.orange, { rx: PI / 2 });
      k.cyl(e * 13, 4.5, 0, 0.6, 1.1, C.white, { top: 1.5, seg: 9 });
    }
    k.ball(5, 0.95, 3, 0.7, 0.7, 0.7, C.orange);
    person(k, 3.2, 0.2, 2.4, 1.57, { top: C.red, s: 1.15, act: 'hoop' });
    person(k, 8, 0.2, -2, -1.2, { top: C.indigo, pants: C.white, s: 1.15 });
    person(k, -5, 0.2, 1, -1.57, { top: C.ochre, pants: C.dark, s: 1.15, act: 'hoop' });
  });
  for (let i = 0; i < 5; i++)
    person(k, -38 + i * 5, P, 9 + (i % 2) * 2, i * 1.1, { top: C.white, pants: C.indigo, hat: i % 2 ? 'bun' : undefined });
  wires(k, [
    [-58, 14],
    [-36, 17],
    [-14, 19],
  ]);
  koinobori(k, -48, P, 28, 11);
  boat(k, -10, 78, 1.4);
  tetrapods(k, 26, 72, 7, 3, -1);
  return {
    stops: [
      { look: [-26, P + 7, -20], cam: [-20, P + 10, 12] },
      { look: [24, P + 8, -20], cam: [18, P + 10, 12] },
    ],
    clear: [
      [0, -20, 48, 18],
      [8, 14, 19, 11],
    ],
  };
};
import { BufferGeometry, RingGeometry } from 'three';
let rf: BufferGeometry | undefined;
const ringFlat = () => (rf ??= new RingGeometry(0.92, 1, 32).rotateX(-PI / 2));

const shrine: Build = (k, _s, i, art) => {
  const stops: Stop[] = [],
    H = (x: number, z: number) => heightLocal(i, x, z);
  certs.forEach((c, j) => {
    const z = 25 - j * 9.6,
      y = Math.max(H(0, z), P) - 0.2,
      sc = 1.18;
    torii(k, 0, y, z, sc);
    logoBoard(k, art(c.logo), 0, y + 6.6, z + 0.72, 3, C.dark);
    for (const a of [-1, 1]) stoneLantern(k, a * 7.4, H(a * 7.4, z), z, 0.95);
    stops.push({ look: [0, y + 5.7, z], cam: [0.9, y + 5.6, z + 8], near: true });
  });
  for (let j = 0; j < 40; j++) {
    const z = 24 - j * 1.55,
      y = H(0, z);
    k.box(0, y - 0.6, z, 5, 0.9, 1.6, j % 2 ? C.stone : '#b0aab4', { id: 0.35 });
  }
  const y = H(0, -47);
  k.at(0, y, -48, 0, () => {
    k.box(0, -5, 0, 24, 5.4, 17, C.stone);
    k.box(0, 0.4, 0, 17, 5, 10, C.cream);
    for (let j = 0; j < 7; j++) k.cyl(-9 + j * 3, 0.4, 6, 0.36, 5.2, C.orange, { seg: 9, id: 0.4 });
    windows(k, 0, 1.2, 5, 5, 2.2, 2.8, 3);
    k.roof(0, 5.4, 0.6, 27, 4.8, 19, C.tile2, { hip: true, lift: 0.3 });
    k.box(0, 7.4, 0, 12, 2.4, 6, C.cream);
    k.roof(0, 9.6, 0, 17, 5, 11, C.tile2, {});
    for (const a of [-1, 1]) {
      k.rod([a * 7.6, 13.6, -2.4], [a * 8.8, 16.6, 1], 0.2, C.ochre);
      k.rod([a * 7.6, 13.6, 2.4], [a * 8.8, 16.6, -1], 0.2, C.ochre);
    }
    k.tube(curve([-6, 5.2, 7.6], [-3, 4.4, 7.7], [0, 4.9, 7.7], [3, 4.4, 7.7], [6, 5.2, 7.6]), 0.42, C.paper);
    for (const a of [-3, 0, 3]) k.box(a, 3.4, 7.7, 0.7, 1.1, 0.1, C.white, { sway: 0.2 });
  });
  k.solid(0, -48, 13, y + 16);
  pagoda(k, 38, H(38, -10), -10, 5, 1);
  person(k, 4, P, 27, -0.5, { top: C.white, pants: C.red, hat: 'bun' });
  koinobori(k, -46, P, 26, 10);
  torii(k, 0, -3.4, 84, 2.6);
  boat(k, 26, 74, 0.8, C.white, true);
  return {
    stops,
    clear: [
      [0, 2, 9, 34],
      [0, -48, 14, 10],
      [38, -10, 8, 8],
    ],
  };
};

/** Round the festival tower stands one monument for every award, each on a drum in the colour of its medal. */
export const MEDALS = { gold: '#e6ab2c', silver: '#c5ccd8', bronze: '#c07a45', blue: '#3f7fb0' };
const leaf = (k: Kit, x: number, y: number, z: number, s: number, rz: number, col = '#5d9a4a') => {
  const id = k.newId();
  k.tilt(x, y, z, 0.15, 0, rz, () => {
    k.ball(0, 1.1 * s, 0, 0.62 * s, 1.15 * s, 0.16 * s, col, { id });
    k.rod([0, -0.1 * s, 0.05], [0, 1.9 * s, 0.17 * s], 0.05 * s, '#3c6b34', { id: id * 0.6 });
  });
};
const cup = (k: Kit, x: number, y: number, z: number, s: number, col: string) =>
  k.at(
    x,
    y,
    z,
    0,
    () => {
      k.cyl(0, 0, 0, 1.35, 0.5, C.dark, { seg: 18 });
      k.cyl(0, 0.5, 0, 0.9, 0.4, col, { top: 0.5, seg: 18 });
      k.cyl(0, 0.9, 0, 0.36, 0.9, col, { seg: 12 });
      k.lathe('cup', [[0.02, 0], [0.7, 0.12], [1.35, 0.9], [1.62, 2], [1.66, 3], [1.8, 3.1], [1.78, 3.25], [1.5, 3.2], [1.4, 2.4], [0.02, 1.4]], 0, 1.6, 0, 1, col); // prettier-ignore
      for (const a of [-1, 1]) k.ring(a * 1.95, 3.5, 0, 0.78, 0.17, col);
    },
    s,
  );
/** What stands on each drum, by the project or the event it was for. */
const MONUMENTS: Record<string, (k: Kit) => void> = {
  // a gold cup with something growing in it
  EcoLens: (k) => {
    cup(k, 0, 0, 0, 1.45, MEDALS.gold);
    k.ball(0, 6.5, 0, 2, 0.5, 2, '#6b4a35');
    k.rod([0, 6.5, 0], [0, 9, 0], 0.2, '#4f8a42');
    leaf(k, 0, 8, 0, 1.5, 0.85);
    leaf(k, 0, 8.4, 0, 1.5, -0.8, '#6fae54');
    leaf(k, 0, 9, 0, 1.15, 0.06);
  },
  // a web page with the world climbing out of it
  'WebCraft 2026': (k) => {
    k.box(0, 0, 0, 8.4, 6.6, 0.9, C.white);
    k.box(0, 5.4, 0.1, 8.4, 1.2, 0.9, C.orange);
    for (let i = 0; i < 3; i++) k.ball(-3.5 + i * 0.75, 6, 0.6, 0.23, 0.23, 0.12, C.white);
    for (let i = 0; i < 3; i++)
      k.box(-2.4, 3.9 - i * 0.9, 0.5, i === 2 ? 1.6 : 2.6, 0.4, 0.12, i ? '#b9c3cf' : C.indigo, { id: 0.4 });
    k.box(-2.7, 0.7, 0.5, 2, 0.9, 0.14, C.teal);
    k.ball(1.6, 3, 0.7, 2.2, 2.2, 1.9, '#4f9cc4');
    for (const [x, y, a, b, r] of [[1, 3.9, 0.9, 0.6, 0.4], [2.4, 2.6, 0.75, 1, -0.3], [0.7, 2, 0.55, 0.7, 0.2]] as const) k.ball(x, y, 1.9, a, b, 0.62, '#6fae54', { rz: r }); // prettier-ignore
    leaf(k, 1.6, 5, 0.9, 1.25, 0.7);
    leaf(k, 1.6, 5.1, 0.9, 1.25, -0.6, '#6fae54');
  },
  // a commit tree in bloom, with exactly fifteen commits
  'GSSoC Tracker': (k) => {
    const cols = [C.orange, C.teal, C.ochre, C.pink, C.indigo],
      dot = (x: number, y: number, z: number, i: number, r = 0.62) => k.ball(x, y, z, r, r, r, cols[i % 5]);
    k.rod([0, 0, 0], [0, 9.4, 0], 0.34, C.wood);
    for (let i = 0; i < 5; i++) dot(0, 1 + i * 2.1, 0, i, 0.72);
    (
      [
        [-1, 2.2, 3],
        [1, 3.4, 3.2],
        [-1, 5.4, 2.6],
        [1, 6.8, 2.1],
      ] as const
    ).forEach(([d, y, w], q) => {
      // prettier-ignore
      const z = q % 2 ? 0.5 : -0.5;
      k.tube(curve([0, y - 0.9, 0], [d * w * 0.6, y, z], [d * w, y + 1.4, z], [d * w, y + 2.6, z]), 0.2, cols[q + 1], {
        seg: 12,
      });
      dot(d * w, y + 1.2, z, q + 1);
      dot(d * w, y + 2.7, z, q + 2);
    });
    dot(-1.55, 9.1, 0, 3, 0.5);
    k.rod([0, 8.3, 0], [-1.5, 9.1, 0], 0.15, C.pink);
    dot(1.5, 9.7, 0, 0, 0.5);
    k.rod([0, 9, 0], [1.5, 9.7, 0], 0.15, C.orange);
  },
  // the book, the swag and the cup that came home
  OSSfolio: (k) => {
    (
      [
        ['#7c6cf0', 0.12, 7],
        [C.ochre, -0.2, 6.4],
        [C.teal, 0.16, 6],
        [C.red, -0.1, 5.4],
      ] as const
    ).forEach(([c, ry, w], i) =>
      // prettier-ignore
      k.at(0, i * 1.12, 0, ry, () => {
        k.box(0, 0, 0, w, 1.1, 4.4, c);
        k.box(0.16, 0.16, 0.14, w - 0.25, 0.78, 4.4, C.paper, { id: 0.5 });
        k.box(-w / 2 + 0.1, 0, 0, 0.34, 1.1, 4.5, c);
        k.box(-0.4, 0.42, 2.32, w * 0.5, 0.28, 0.1, C.dark, { id: 0.3 });
      }),
    );
    cup(k, 0, 4.5, 0, 0.92, MEDALS.silver);
    k.at(4.1, 0, 2.2, -0.3, () => {
      k.box(0, 0, 0, 2.2, 1.9, 2.2, C.orange);
      k.box(0, 0, 0, 0.5, 1.96, 2.26, C.white);
      k.box(0, 1.9, 0, 2.45, 0.5, 2.45, C.orange);
      for (const a of [-1, 1]) k.ring(a * 0.42, 2.75, 0, 0.4, 0.13, C.white);
    });
  },
  // a gopuram, the temple gate you see all over Chennai, and a kolam on its doorstep
  'Namma Chennai': (k) => {
    k.box(0, 0, 0, 7.4, 2.2, 4.4, '#e9d3a6');
    k.box(0, 0, 2.1, 2, 2, 0.5, C.dark);
    k.box(0, 0.1, 2.2, 1.5, 1.7, 0.5, C.glow, { glow: 0.85 });
    for (const a of [-1, 1]) for (const b of [1.9, 3.2]) k.cyl(a * b, 0, 2.3, 0.26, 2.2, C.red, { seg: 9 });
    const tone = ['#3f8f8a', '#e2734a', '#e6ab2c', '#5d8fc4', '#d9607a'];
    for (let i = 0; i < 5; i++) {
      const w = 6.7 - i * 1.02,
        y = 2.2 + i * 1.38,
        d = 3.9 - i * 0.52;
      k.box(0, y, 0, w + 0.5, 0.28, d + 0.5, C.white);
      k.box(0, y + 0.28, 0, w, 1.12, d, tone[i]);
      const n = 6 - i;
      for (let q = 0; q < n; q++) {
        const x = (q - (n - 1) / 2) * (w / n);
        k.cyl(x, y + 0.28, d / 2 + 0.12, 0.27, 0.62, tone[(q + i + 2) % 5], { top: 0.6, seg: 7 });
        k.ball(x, y + 1.05, d / 2 + 0.12, 0.2, 0.22, 0.2, '#f0c9a0');
      }
    }
    k.cyl(0, 8.35, 0, 1.05, 3.1, '#e2734a', { rz: PI / 2, seg: 16 });
    k.box(0, 9.05, 0, 3.4, 0.3, 2.5, C.white);
    for (let i = 0; i < 5; i++) {
      k.ball(-1.2 + i * 0.6, 11.1, 0, 0.22, 0.26, 0.22, MEDALS.gold);
      k.cyl(-1.2 + i * 0.6, 11.25, 0, 0.09, 0.62, MEDALS.gold, { top: 0.1, seg: 6 });
    }
  },
  // Alice sends, Bob listens, and Eve hopes that nobody looks round
  'BB84 Simulator': (k) => {
    for (const a of [-1, 1]) {
      k.cyl(a * 3.7, 0, 0, 1.15, 4.4, a < 0 ? C.orange : C.teal, { top: 0.72, seg: 14 });
      k.cyl(a * 3.7, 4.4, 0, 1.15, 0.4, C.dark, { seg: 14 });
      k.ball(a * 3.7, 5.6, 0, 1.05, 1.05, 1.05, C.white);
      k.cyl(a * 2.95, 5.1, 0, 0.62, 1, C.dark, { rz: PI / 2, seg: 14 });
      k.cyl(a * 3.7, 6.5, 0, 0.09, 1.3, C.dark, { seg: 5 });
      k.ball(a * 3.7, 7.9, 0, 0.3, 0.3, 0.3, C.red, { glow: 1 });
    }
    for (let i = 0; i < 4; i++) {
      const x = -1.8 + i * 1.2;
      k.ring(x, 5.6, 0, 0.74, 0.1, [C.orange, C.ochre, C.teal, C.pink][i], { ry: 0.95 });
      k.box(x, 4.95, 0, 0.14, 1.3, 0.14, C.dark, { rz: 0, rx: (i * PI) / 4 });
      k.ball(x + 0.6, 5.6, 0, 0.2, 0.2, 0.2, C.glow, { glow: 1 });
    }
    k.rod([-2.5, 5.6, 0], [2.5, 5.6, 0], 0.05, C.glow, { glow: 1 });
    // Eve
    k.cyl(0.5, 0, 0.9, 0.95, 2.7, '#4a3a63', { top: 0.42, seg: 12, id: 0.4 });
    k.ball(0.5, 3, 0.9, 0.72, 0.78, 0.7, '#4a3a63', { id: 0.4 });
    k.ball(0.5, 2.95, 1.25, 0.5, 0.52, 0.42, '#231c30', { id: 0.6 });
    for (const a of [-1, 1]) k.ball(0.5 + a * 0.2, 3.08, 1.62, 0.12, 0.15, 0.08, C.glow, { glow: 1 });
  },
};
const matsuri: Build = (k, s, i) => {
  const stops: Stop[] = [],
    N = prizes.length;
  prizes.forEach((a, j) => {
    const u = j - (N - 1) / 2,
      x = u * 17.6,
      z = -19 + u * u * 1.5,
      ry = -u * 0.05,
      col = MEDALS[a.medal],
      ink = a.medal === 'blue' ? C.white : C.indigo;
    k.at(x, P, z, ry, () => {
      k.cyl(0, -1.2, 0, 7.6, 1.7, C.stone, { seg: 28 });
      k.cyl(0, 0.5, 0, 6.5, 0.6, C.white, { seg: 28 });
      k.cyl(0, 1.1, 0, 6.1, 1.9, col, { seg: 28 });
      k.cyl(0, 3, 0, 6.4, 0.4, C.white, { seg: 28 });
      k.at(0, 3.4, -0.4, 0, () => MONUMENTS[a.project ?? a.event](k), a.project === 'BB84 Simulator' ? 1.36 : 1.04);
      // the plate says what it was before you open the card
      k.box(0, 0.35, 6.5, 6.6, 2.9, 0.5, C.dark);
      k.sign(s.text(a.short, { bg: col, fg: ink, border: C.white, w: 256, h: 104 }), 0, 1.8, 6.78, 6.3, 2.56, { glow: 0.6 });
      for (const b of [-1, 1]) {
        k.cyl(b * 7.6, -0.4, 3.4, 0.16, 7.4, C.wood, { seg: 6 });
        k.box(b * 7.6 - b * 1.1, 4.4, 3.4, 2, 2.3, 0.08, b > 0 ? C.red : C.white, { sway: 0.22 });
      }
    });
    k.solid(x, z, 7.5, P + 13);
    person(k, x + (j % 2 ? -5.4 : 5.4), P, z + 11 + (j % 3), PI + (j % 2 ? 0.5 : -0.4), {
      top: SHOP_COLORS[j % 6],
      hat: (['bun', 'towel', 'kasa', 'cap'] as const)[j % 4],
    });
    stops.push({ look: [x + 0.6, P + 7.2, z], cam: [x + 2.4, P + 8.2, z + 28] });
  });
  // the yagura: a drum tower with a red and white skirt, and every string of lanterns starts here
  const TZ = -47;
  k.at(0, heightLocal(i, 0, TZ), TZ, 0, () => {
    k.box(0, -3, 0, 13, 3.6, 13, C.stone);
    const id = k.newId();
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.rod([a * 5, 0.4, b * 5], [a * 3.9, 24, b * 3.9], 0.42, C.wood, { id });
    for (const y of [6, 14]) {
      k.box(0, y, 0, 11 - y * 0.12, 0.5, 11 - y * 0.12, C.wood);
      for (let q = 0; q < 9; q++)
        for (const f of [0, PI / 2, PI, -PI / 2])
          k.at(0, y - 2.1, 0, f, () =>
            k.box((q - 4) * 1.06, 0, 5.1 - y * 0.05, 1.08, 2.1, 0.12, q % 2 ? C.white : C.red, {
              sway: 0.1,
              id: 0.42 + (q % 2) * 0.1,
            }),
          );
    }
    k.box(0, 14.5, 4.1, 8.4, 1.2, 0.2, C.orange);
    k.cyl(0, 16, 0, 1.9, 3.4, '#8a3a24', { rx: PI / 2, seg: 18 });
    k.cyl(0, 15.95, 0, 1.75, 3.6, C.paper, { rx: PI / 2, seg: 18 });
    person(k, 0, 14.6, -2.7, 0, { top: C.white, hat: 'towel', s: 1.3 });
    k.roof(0, 23.6, 0, 14, 5, 14, C.red, { hip: true, lift: 0.3 });
    k.ball(0, 28.8, 0, 0.7, 0.9, 0.7, C.ochre);
    k.box(0, 19.6, 5, 9.4, 3, 0.4, C.dark);
    k.sign(s.text('AWARDS', { bg: C.red, fg: C.white, border: C.white }), 0, 21.1, 5.26, 9, 2.6, { glow: 0.8 });
  });
  k.solid(0, TZ, 7, P + 30);
  const top = heightLocal(i, 0, TZ) + 23.4;
  for (const [x, z] of [
    [-60, 2],
    [-46, -32],
    [46, -32],
    [60, 2],
  ] as const) {
    // prettier-ignore
    lanternString(k, [Math.sign(x) * 4, top, TZ + 4], [x, P + 9.4, z], 13, 4.5);
    pole(k, x, z);
  }
  torii(k, 0, P, 22, 1.35);
  for (let q = 0; q < 6; q++) {
    const x = (q < 3 ? -1 : 1) * (10 + (q % 3) * 6);
    k.cyl(x, P - 1, 26, 0.12, 8.4, C.white, { seg: 6 });
    k.sign(s.tall('MATSURI', SHOP_COLORS[q]), x + 0.75, P + 4.4, 26, 1.35, 4.6, { both: true, glow: 0.4 });
  }
  // the barge the fireworks go up from
  k.at(BARGE.x, 0, BARGE.z, 0, () => {
    k.box(0, -0.6, 0, 17, 1.9, 8, C.wood);
    k.box(0, 1.2, 0, 17.6, 0.3, 8.6, C.dark);
    for (let q = 0; q < 5; q++) k.cyl(-6 + q * 3, 1.4, 0, 0.75, 2.6, SHOP_COLORS[q], { seg: 12 });
  });
  for (let q = 0; q < 14; q++)
    person(k, -56 + q * 8.4, P, 5 + (q % 4) * 2.2, 0, {
      top: SHOP_COLORS[(q * 5 + 2) % 6],
      hat: (['bun', 'kasa', 'towel', 'cap', 'hair'] as const)[q % 5],
      act: 'walk',
      to: [52 - q * 8, P, 6 + ((q * 3) % 5) * 1.6],
    });
  koinobori(k, -60, P, 24, 11);
  boat(k, 40, 82, 1.2);
  boat(k, -30, 84, 1.7, C.white, true);
  pier(k, 48, 60, 22, 0.4);
  return {
    stops,
    clear: [
      [0, -6, 58, 24],
      [0, TZ, 12, 12],
    ],
  };
};

const onsen: Build = (k, s, i) => {
  const stops: Stop[] = [],
    spots: [number, number][] = [
      [-42, -4],
      [-25, -12],
      [-8, -5],
      [10, -12],
      [27, -5],
      [43, -11],
    ],
    hats = ['kasa', 'towel', 'bun', 'cap', 'kasa', 'towel'] as const;
  faq.forEach((_, j) => {
    const [x, z] = spots[j],
      y = P;
    if (j % 2) {
      house(k, x, z - 6, 0, {
        w: 11,
        d: 8,
        h: 3.6,
        floors: 2,
        roof: ROOFS[(j * 2 + 1) % 6],
        wall: j === 3 ? '#e6c79b' : C.cream,
      });
      k.box(x, y + 4.0, z - 1.6, 5, 1.5, 0.3, C.dark);
      k.sign(s.text('HOT SPRING', { bg: SHOP_COLORS[j], fg: C.white, border: C.white }), x, y + 4.75, z - 1.42, 4.8, 1.3, {
        glow: 0.8,
      });
    } else {
      k.cyl(x, y - 0.6, z - 4, 6.6, 1.2, C.stone, { seg: 16 });
      k.cyl(x, y - 0.4, z - 4, 5.6, 1.15, '#7fd0cb', { seg: 16, glow: 0.35 });
      for (let a = 0; a < 13; a++)
        k.ball(
          x + Math.cos(a * 0.483) * 6.4,
          y + 0.5,
          z - 4 + Math.sin(a * 0.483) * 6.4,
          1.1 + (a % 3) * 0.25,
          0.9,
          1,
          a % 2 ? C.stone : C.stone2,
          { lo: true },
        );
      k.ball(x - 1.8, y + 1.1, z - 4.6, 0.7, 0.75, 0.7, '#c98a5e');
      k.box(x - 1.8, y + 1.75, z - 4.6, 0.8, 0.2, 0.6, C.white);
      if (j === 2) {
        k.ball(x + 2, y + 0.9, z - 5, 1.2, 0.85, 1.5, '#a9744f');
        k.ball(x + 2, y + 1.7, z - 3.8, 0.75, 0.7, 0.85, '#a9744f');
        k.ball(x + 2, y + 2.5, z - 3.8, 0.32, 0.3, 0.32, C.orange);
      }
    }
    person(k, x + 1.6, y, z + 4, 0.1, { top: SHOP_COLORS[j], hat: hats[j], s: 1.45 });
    k.at(x - 1.9, y, z + 4.2, 0, () => {
      k.box(0, 0, 0, 0.2, 3, 0.2, C.wood);
      k.box(0, 2.6, 0, 2, 2, 0.24, C.dark);
      k.sign(s.text('?', { bg: C.paper, fg: C.orange, w: 96, h: 96 }), 0, 3.6, 0.16, 1.8, 1.8, { glow: 0.7 });
    });
    stops.push({ look: [x, y + 3.6, z], cam: [x + 2.4, y + 5, z + 19] });
  });
  const LX = [-51, -33.5, -16.5, 1, 18.5, 35, 52];
  for (let j = 0; j < 6; j++) lanternString(k, [LX[j], P + 7.6, 3], [LX[j + 1], P + 7.6, 3], 5, 0.8);
  for (const lx of LX) k.cyl(lx, P - 1, 3, 0.2, 7.8, C.wood, { seg: 6 });
  const y = heightLocal(i, -30, -44);
  k.box(-30, y - 13, -46, 18.6, 13, 13, C.stone);
  house(k, -30, -46, 0, { w: 17, d: 11, h: 3.8, floors: 3, roof: C.red, y });
  koinobori(k, 46, P, 26, 10);
  boat(k, -20, 74, 1.4, C.white, true);
  pier(k, 34, 62, 18, 0);
  for (let q = 0; q < 5; q++)
    person(k, -44 + q * 18, P, 6 + (q % 3), 0, {
      top: SHOP_COLORS[(q * 5 + 3) % 6],
      hat: (['towel', 'bun', 'kasa'] as const)[q % 3],
      act: 'walk',
      to: [40 - q * 16, P, 7],
    });
  return {
    stops,
    clear: [
      [0, -4, 54, 17],
      [-30, -46, 11, 8],
    ],
  };
};

const light: Build = (k, s, i) => {
  const y = heightLocal(i, 0, -26) - 0.6;
  k.at(0, y, -26, 0, () => {
    k.cyl(0, -3, 0, 7.4, 4, C.stone, { seg: 14 });
    k.cyl(0, 1, 0, 4.4, 24, C.white, { top: 0.64, seg: 18 });
    for (const [a, b] of [
      [4, 0],
      [11, 1],
      [18, 2],
    ])
      k.cyl(0, 1 + a, 0, 4.42 - (a / 24) * 1.58, 3.6, C.orange, { top: 0.935, seg: 18, id: 0.4 + b * 0.05 });
    k.cyl(0, 25, 0, 4.2, 0.6, C.dark, { seg: 16 });
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * PI * 2;
      k.cyl(Math.sin(a) * 3.9, 25.6, Math.cos(a) * 3.9, 0.08, 1.2, C.dark, { seg: 5, id: 0.2 });
    }
    k.ring(0, 26.8, 0, 3.9, 0.12, C.dark, { rx: PI / 2 });
    k.cyl(0, 25.6, 0, 2, 3.4, C.glow, { seg: 12, glow: 1 });
    k.cyl(0, 29, 0, 3, 2.4, C.red, { top: 0.05, seg: 14 });
    k.ball(0, 31.6, 0, 0.4, 0.4, 0.4, C.ochre);
    k.box(0, 1, 4, 1.8, 3, 1, C.dark);
    for (let j = 0; j < 3; j++) k.box(0, 7 + j * 6.6, 3.9 - j * 0.46, 1, 1.6, 0.4, C.glow, { glow: 1 });
  });
  k.solid(0, -26, 6, y + 30);
  house(k, 21, -12, -0.2, { w: 9, d: 7, roof: C.tile }); // the post box
  k.at(-7.6, P, 6, 0.2, () => {
    k.cyl(0, 0, 0, 1.4, 4.4, C.red, { seg: 16 });
    k.cyl(0, 4.4, 0, 1.75, 0.45, '#a52a22', { seg: 16 });
    k.ball(0, 4.8, 0, 1.4, 0.7, 1.4, C.red);
    k.box(0, 3.4, 1.3, 1.5, 0.3, 0.3, C.dark);
    k.sign(s.text('MAIL', { bg: C.paper, fg: C.red, border: C.red, w: 160, h: 80 }), 0, 2.4, 1.46, 1.7, 0.85);
  });
  // the keeper's desk: I'm for hire, so the board says call me, with every other way to reach me beside it
  k.at(4.5, P, 3.4, 0, () => {
    const id = k.newId();
    k.box(0, -0.8, 0, 14.5, 1, 7, C.stone);
    for (const a of [-1, 1]) k.cyl(a * 6.4, 0.2, -1.4, 0.24, 9, C.wood, { seg: 7, id: 0.3 });
    k.box(0, 2.5, -1.4, 12.6, 5.6, 0.3, C.indigo, { id });
    for (const a of [-1, 1]) k.cyl(a * 4.6, 9.6, -0.6, 0.18, 1.6, C.wood, { seg: 6 });
    k.box(0, 10.9, -0.6, 13.4, 2.5, 0.4, C.dark);
    k.sign(s.text('WANT IT BUILT?', { bg: C.orange, fg: C.white, border: C.white, w: 512, h: 88 }), 0, 12.15, -0.35, 13, 2.23, {
      glow: 0.75,
    });
    for (let j = 0; j < 9; j++)
      k.tilt(-6.4 + j * 1.6, 10.3, 0.2, 0.42, 0, 0, () =>
        k.box(0, 0, 0, 1.62, 0.2, 4.4, j % 2 ? C.white : C.orange, { id: id * (j % 2 ? 1 : 0.8) }),
      );
    {
      const c = BADGES.find((b) => b.id === 'call')!;
      k.box(-3.3, 2.95, -1.2, 5.3, 4.8, 0.2, C.white);
      k.disc(s.icon(c.d, c.bg, '#fff', 24, c.stroke), -3.3, 6.05, -1.02, 1.35, { glow: 0.6 });
      k.sign(s.text('CALL ME', { bg: C.white, fg: C.indigo, border: C.white, w: 320, h: 88 }), -3.3, 3.85, -1.05, 4.9, 1.35, {
        glow: 0.65,
      });
    }
    BADGES.filter((b) => b.id !== 'call' && b.id !== 'links').forEach((b, q) => {
      const x = 0.95 + (q % 3) * 2.1,
        y = q < 3 ? 6.6 : 4.1;
      k.cyl(x, y, -1.14, 0.98, 0.2, C.ochre, { rx: PI / 2, seg: 24, id: 0.7 });
      k.disc(s.icon(b.d, b.bg, '#fff', 24, b.stroke), x, y, -0.9, 0.86, { glow: 0.6 });
    });
    k.box(0, 0.2, 2.2, 12.4, 1.7, 1.3, C.wood);
    k.box(0, 1.9, 2.2, 13, 0.25, 1.8, '#c79a62');
    BADGES.slice(0, 6).forEach((b, q) => k.cyl(-4.6 + q * 1.5, 2.15, 2.4 + (q % 2) * 0.3, 0.48, 0.12, b.bg, { seg: 16 }));
    person(k, 5.1, 0.2, 0.4, -0.15, { top: C.orange, hat: 'cap', s: 1.5 });
    person(k, -6.9, 0.2, 4.6, 2.2, { top: C.teal, hat: 'bun', s: 1.3 });
  });
  koinobori(k, -36, P, 18, 9);
  pier(k, -44, 14, 26, -1.2);
  boat(k, 20, 60, 1.6);
  tetrapods(k, -10, 54, 8, 2.8, 0.2);
  return {
    stops: [{ look: [2, P + 8.6, -3], cam: [-5, P + 8, 31] }],
    clear: [
      [0, 0, 24, 16],
      [0, -26, 9, 9],
    ],
  };
};

export const TOWNS: Record<IslandId, Build> = {
  about,
  work,
  products: market,
  services: makers,
  experience: fuji,
  education: school,
  certs: shrine,
  awards: matsuri,
  faqs: onsen,
  contact: light,
};
export function buildTown(i: Island, k: Kit, s: Signs, art: Art): Town {
  const t = TOWNS[i.id](k, s, i, art);
  runway(k, s, i.rz, i.n);
  return t;
}
