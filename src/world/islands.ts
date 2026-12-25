import { experience, projects } from '../content';
import { clamp, fbm, lerp, noise, smooth } from '../core/math';

export type IslandId =
  'about' | 'work' | 'products' | 'services' | 'experience' | 'education' | 'certs' | 'awards' | 'faqs' | 'contact';
export type Island = {
  id: IslandId;
  n: string;
  place: string;
  title: string;
  hint: string;
  x: number;
  z: number;
  r: number;
  rot: number;
  seed: number;
  hills: [x: number, z: number, h: number, w: number][];
  /** Runway in the island's own frame: always along local X, at z = rz. */
  rz: number;
  grass?: number;
  snow?: number;
  paths?: [number, number, number, number, number][];
};
export const PLATEAU = 4;
export const RUN = { hl: 62, hw: 6.5 };

export const ISLANDS: Island[] = [
  {
    id: 'about',
    n: '1',
    place: 'Home airfield',
    title: 'About & skills',
    hint: 'Where every flight starts',
    x: 0,
    z: 0,
    r: 92,
    rot: 0,
    seed: 1,
    rz: 34,
    hills: [
      [-52, -46, 20, 22],
      [-20, -66, 11, 18],
      [60, -42, 9, 18],
    ],
    paths: [
      [-30, 20, 30, 20, 5],
      [0, 22, 0, -30, 3],
    ],
  },
  {
    id: 'work',
    n: '2',
    place: 'Lantern City',
    title: 'Selected work',
    hint: `${projects.length} projects, one street`,
    x: 380,
    z: -190,
    r: 112,
    rot: -0.5,
    seed: 2,
    rz: 58,
    hills: [
      [-20, -92, 22, 26],
      [60, -80, 14, 24],
    ],
    paths: [
      [-84, 4, 84, 4, 6],
      [0, 4, 0, 50, 4],
      [-70, -34, 70, -34, 5],
    ],
  },
  {
    id: 'products',
    n: '3',
    place: 'Night Market',
    title: 'Products',
    hint: 'Things you can install today',
    x: 520,
    z: 190,
    r: 78,
    rot: -1.2,
    seed: 3,
    rz: 36,
    grass: 0.4,
    hills: [
      [-40, -42, 13, 18],
      [36, -48, 8, 14],
    ],
    paths: [
      [-42, -4, 42, -4, 6],
      [0, -4, 0, 28, 4],
    ],
  },
  {
    id: 'services',
    n: '4',
    place: 'Maker Town',
    title: 'Services',
    hint: 'Eight workshops, one maker',
    x: 230,
    z: 450,
    r: 84,
    rot: 0.35,
    seed: 4,
    rz: 38,
    hills: [
      [-46, -44, 15, 20],
      [44, -52, 12, 18],
    ],
    paths: [
      [-54, 0, 54, 0, 5],
      [0, 0, 0, 30, 4],
    ],
  },
  {
    id: 'experience',
    n: '5',
    place: 'Mount Fuji',
    title: 'Experience',
    hint: 'A camp for every role',
    x: -40,
    z: -600,
    r: 215,
    rot: 0,
    seed: 5,
    rz: 172,
    snow: 100,
    hills: [],
    paths: [[-10, 160, -10, 120, 4]],
  },
  {
    id: 'education',
    n: '6',
    place: 'Seaside School',
    title: 'Education',
    hint: 'Two degrees, one hoop',
    x: -430,
    z: -250,
    r: 88,
    rot: 0.6,
    seed: 6,
    rz: 42,
    hills: [[-20, -62, 15, 22]],
    paths: [
      [-50, 6, 50, 6, 4],
      [-22, 6, -22, -20, 4],
      [26, 6, 26, -20, 4],
    ],
  },
  {
    id: 'certs',
    n: '7',
    place: 'Shrine of Gates',
    title: 'Certifications',
    hint: 'Walk through all six',
    x: -540,
    z: 110,
    r: 80,
    rot: 1.25,
    seed: 7,
    rz: 40,
    grass: 0.15,
    hills: [
      [0, -48, 22, 24],
      [-44, -30, 10, 16],
    ],
    paths: [[0, 30, 0, -22, 4]],
  },
  {
    id: 'awards',
    n: '8',
    place: 'Festival Ground',
    title: 'Awards',
    hint: 'Six prizes and a lot of fireworks',
    x: -258,
    z: 152,
    r: 84,
    rot: -0.3,
    seed: 11,
    rz: 40,
    grass: 0.35,
    hills: [
      [-58, -38, 9, 16],
      [60, -34, 8, 15],
    ],
    paths: [
      [-56, 4, 56, 4, 7],
      [0, 4, 0, 32, 5],
    ],
  },
  {
    id: 'faqs',
    n: '9',
    place: 'Hot Spring Village',
    title: 'Questions',
    hint: 'Ask the locals',
    x: -300,
    z: 440,
    r: 82,
    rot: -0.4,
    seed: 8,
    rz: 40,
    grass: 0.75,
    hills: [
      [-30, -52, 24, 24],
      [36, -50, 16, 20],
    ],
    paths: [
      [-48, 4, 48, 4, 5],
      [0, 4, 0, 32, 4],
    ],
  },
  {
    id: 'contact',
    n: '10',
    place: 'Last Light',
    title: 'Contact',
    hint: 'I keep the lamp on',
    x: 640,
    z: -560,
    r: 62,
    rot: -0.75,
    seed: 9,
    rz: 30,
    hills: [[0, -26, 13, 17]],
    paths: [[0, 24, 0, -14, 3]],
  },
];
/** Scenery only: no runway, but they shape sea and sky. */
export const VOLCANO = { x: -760, z: -560, r: 130, seed: 21 };
export const byId = Object.fromEntries(ISLANDS.map((i) => [i.id, i])) as Record<IslandId, Island>;

export function toWorld(i: { x: number; z: number; rot: number }, lx: number, lz: number): [number, number] {
  const c = Math.cos(i.rot),
    s = Math.sin(i.rot);
  return [i.x + lx * c + lz * s, i.z - lx * s + lz * c];
}
export function toLocal(i: { x: number; z: number; rot: number }, x: number, z: number): [number, number] {
  const c = Math.cos(i.rot),
    s = Math.sin(i.rot),
    dx = x - i.x,
    dz = z - i.z;
  return [dx * c - dz * s, dx * s + dz * c];
}
const coast = (r: number, a: number, s: number) =>
  r *
  (1 +
    0.09 * Math.sin(2 * a + s) +
    0.06 * Math.sin(3 * a + s * 2.3) +
    0.035 * Math.sin(5 * a + s * 3.1) +
    0.02 * Math.sin(9 * a + s));
const rectOut = (x: number, z: number, hx: number, hz: number) =>
  Math.hypot(Math.max(0, Math.abs(x) - hx), Math.max(0, Math.abs(z) - hz));

/** Camps zigzag up the south face, left then right, so none ever stands in front of another. */
let pads: { x: number; z: number; y: number }[] | null = null;
export function camps() {
  if (!pads)
    pads = experience[0].roles.map((_, j) => {
      const r = 126 - j * 15.4,
        a = (j % 2 ? 1 : -1) * Math.asin(Math.min(0.96, (25 - j * 0.9) / r)),
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      return { x, z: z - 40, y: PLATEAU + fujiHeight(x, z) + 0.6 };
    });
  return pads;
}
export function heightLocal(i: Island, x: number, z: number): number {
  const d = Math.hypot(x, z),
    R = coast(i.r, Math.atan2(z, x), i.seed),
    inside = R - d;
  let h = inside < 0 ? inside * 0.42 : lerp(0, 2.2, smooth(0, 9, inside)) + (PLATEAU - 2.2) * smooth(8, 14, inside);
  if (inside > 8) {
    const e = smooth(8, 26, inside);
    for (const [hx, hz, hh, hw] of i.hills) {
      const q = Math.hypot(x - hx, z - hz) / hw;
      h += hh * Math.exp(-q * q * 1.6) * e * (0.85 + 0.3 * noise(x * 0.08 + i.seed, z * 0.08));
    }
  }
  if (i.snow) {
    // Fuji: the famous concave cone
    h += fujiHeight(x, z + 40) * smooth(2, 26, inside);
    if (z > -70)
      for (const c of camps()) {
        const dx = Math.max(0, Math.abs(x - c.x) - 11),
          dz = Math.max(0, z - c.z - 5, c.z - 10 - z);
        if (dx > 12 || dz > 12) continue;
        h = lerp(Math.min(h, c.y - 1.1), h, smooth(0, 11, Math.hypot(dx, dz)));
      } // level ground cut for every camp, so rock never pokes through one
  }
  const out = rectOut(x, z - i.rz, RUN.hl + 7, RUN.hw + 4.5);
  h = lerp(PLATEAU, h, smooth(0, 9, out)); // reclaimed land under every runway
  return Math.max(h, -18);
}
/**
 * The real mountain, simplified: slopes that steepen toward the top, a crater ringed by eight peaks,
 * lava ribs down the flanks, the 1707 Hoei crater on the south-east side and the Osawa gully on the west.
 */
export function fujiHeight(x: number, z: number) {
  const d = Math.hypot(x, z),
    a = Math.atan2(x, z),
    RIM = 13,
    R = 186 * (1 + 0.05 * Math.sin(a * 2 + 0.6));
  const q = clamp(1 - Math.max(0, d - RIM) / (R - RIM));
  if (q <= 0) return 0;
  let h = 158 * Math.pow(q, 1.62);
  const peaks = Math.pow(Math.max(0, Math.cos(a * 4 + 0.7)), 2) * 5.5 + noise(a * 6 + 20, 2) * 2.5; // eight peaks round the rim
  h += peaks * Math.exp(-Math.pow((d - RIM) / 5.5, 2));
  if (d < RIM) h -= 19 * smooth(RIM, 3, d);
  const rib = Math.abs(noise(a * 9 + 50, d * 0.012) - 0.5) * 2,
    mid = smooth(0.04, 0.3, q) * (1 - smooth(0.86, 0.97, q));
  h += (rib - 0.42) * 8.5 * mid;
  const w = Math.exp(-Math.pow((a + 1.62) / 0.085, 2));
  h -= w * 13 * smooth(0.2, 0.55, q) * (1 - smooth(0.88, 0.98, q)); // Osawa
  const hx = x - 54,
    hz = z - 42,
    hd = Math.hypot(hx, hz * 1.15); // Hoei
  h +=
    9 * Math.exp(-Math.pow((hd - 19) / 7, 2)) -
    17 * Math.exp(-Math.pow(hd / 13, 2)) +
    7 * Math.exp(-(Math.pow(hx - 17, 2) + Math.pow(hz - 13, 2)) / 130);
  return h;
}
export function volcanoHeight(x: number, z: number) {
  const dx = x - VOLCANO.x,
    dz = z - VOLCANO.z,
    d = Math.hypot(dx, dz),
    R = coast(VOLCANO.r, Math.atan2(dz, dx), VOLCANO.seed);
  if (d > R) return Math.max(-18, (R - d) * 0.5);
  const q = 1 - d / R,
    crater = smooth(0.8, 0.94, q);
  return (
    3 * smooth(0, 0.06, q) +
    108 * Math.pow(q, 1.45) * (1 - crater * 0.32) +
    (fbm(dx * 0.05, dz * 0.05) - 0.5) * 16 * smooth(0.05, 0.3, q)
  );
}
export function heightAt(x: number, z: number): number {
  let h = -18;
  for (const i of ISLANDS) {
    const m = i.r * 1.25 + 50;
    if (Math.abs(x - i.x) > m || Math.abs(z - i.z) > m) continue;
    const [lx, lz] = toLocal(i, x, z);
    h = Math.max(h, heightLocal(i, lx, lz));
  }
  if (Math.abs(x - VOLCANO.x) < 190 && Math.abs(z - VOLCANO.z) < 190) h = Math.max(h, volcanoHeight(x, z));
  return h;
}
/** Coastline in world space, for the map and the radar. */
export function outline(i: Island, n = 72): [number, number][] {
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2,
      r = coast(i.r, a, i.seed) - 1;
    return toWorld(i, Math.cos(a) * r, Math.sin(a) * r);
  });
}
export const volcanoOutline = () =>
  Array.from({ length: 48 }, (_, k): [number, number] => {
    const a = (k / 48) * Math.PI * 2,
      r = coast(VOLCANO.r, a, VOLCANO.seed);
    return [VOLCANO.x + Math.cos(a) * r, VOLCANO.z + Math.sin(a) * r];
  });
