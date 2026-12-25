import { Vector3 } from 'three';

/**
 * The real solar system, as far as a game can keep it real.
 * True: order, orbit shapes and tilts, where each planet is today, axis directions, spin and year ratios, ring gaps.
 * Squeezed: distances and sizes, or the nearest planet would be a week of flying away.
 * Orbits: JPL "Approximate Positions of the Planets", table 1. Axes: IAU values in NAIF pck00010.
 */
export type Orbit = { a: number; e: number; i: number; L: number; peri: number; node: number; rate: number };
export type Body = {
  id: string;
  name: string;
  kind: number;
  r: number;
  orbit?: Orbit;
  pole: [ra: number, dec: number];
  day: number;
  around?: string;
  dist?: number;
  period?: number;
  phase?: number;
  bump?: number;
  hf?: boolean;
  tex?: number;
  air?: [color: string, thickness: number, strength: number];
  gas?: boolean;
  fact: string;
};

const D = Math.PI / 180,
  EPS = 23.4393 * D;
/** Sky coordinates (degrees) to our axes: the ecliptic lies flat, north is up. */
export function sky(ra: number, dec: number, o = new Vector3()) {
  const x = Math.cos(dec * D) * Math.cos(ra * D),
    y = Math.cos(dec * D) * Math.sin(ra * D),
    z = Math.sin(dec * D);
  return o.set(x, -y * Math.sin(EPS) + z * Math.cos(EPS), -(y * Math.cos(EPS) + z * Math.sin(EPS)));
}
/** Sizes follow the real ones, but gently: r = 60 * (radius / Earth) ^ 0.6. */
const size = (km: number) => 60 * Math.pow(km / 6371, 0.6);

export const SUN = 430;
export const BODIES: Body[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    kind: 0,
    r: size(2439.7),
    orbit: { a: 860, e: 0.2056, i: 7.005, L: 252.2503, peri: 77.4578, node: 48.3308, rate: 149472.6741 },
    pole: [281.01, 61.41],
    day: 58.646,
    bump: 1,
    hf: true,
    fact: 'Its year is 88 days long, but one sunrise to the next takes 176.',
  },
  {
    id: 'venus',
    name: 'Venus',
    kind: 1,
    r: size(6051.8),
    orbit: { a: 1130, e: 0.0068, i: 3.395, L: 181.9791, peri: 131.6025, node: 76.6798, rate: 58517.8154 },
    pole: [272.76, 67.16],
    day: -243.02,
    air: ['#ffe9b8', 0.06, 0.7],
    gas: true,
    fact: 'The hottest planet, around 467°C. It spins backwards, so the Sun rises in the west.',
  },
  {
    id: 'earth',
    name: 'Earth',
    kind: 2,
    r: 60,
    orbit: { a: 1480, e: 0.0167, i: 0, L: 100.4646, peri: 102.9377, node: 0, rate: 35999.3724 },
    pole: [0, 90],
    day: 0.99727,
    tex: 2,
    air: ['#63b0ff', 0.075, 1.25],
    fact: 'Home. Fly into it to drop back down to the islands.',
  },
  {
    id: 'mars',
    name: 'Mars',
    kind: 3,
    r: size(3389.5),
    orbit: { a: 1880, e: 0.0934, i: 1.85, L: -4.5534, peri: -23.9436, node: 49.5596, rate: 19140.3027 },
    pole: [317.68, 52.89],
    day: 1.02596,
    bump: 0.8,
    hf: true,
    tex: 2,
    air: ['#e7a47c', 0.045, 0.45],
    fact: 'Olympus Mons, its biggest volcano, is about two and a half times as tall as Everest.',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    kind: 4,
    r: size(69911),
    orbit: { a: 2900, e: 0.0484, i: 1.304, L: 34.3964, peri: 14.7285, node: 100.4739, rate: 3034.7461 },
    pole: [268.06, 64.5],
    day: 0.41354,
    tex: 2,
    air: ['#f0c9a0', 0.03, 0.35],
    gas: true,
    fact: 'Heavier than all the other planets put together, twice over. The red spot is a storm wider than Earth.',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    kind: 5,
    r: size(58232),
    orbit: { a: 4050, e: 0.0539, i: 2.486, L: 49.9542, peri: 92.5989, node: 113.6624, rate: 1222.4936 },
    pole: [40.59, 83.54],
    day: 0.44401,
    air: ['#f4dfae', 0.03, 0.35],
    gas: true,
    fact: 'The rings are mostly water ice, and in most places only about 10 metres thick.',
  },
  {
    id: 'uranus',
    name: 'Uranus',
    kind: 6,
    r: size(25362),
    orbit: { a: 5000, e: 0.0473, i: 0.773, L: 313.2381, peri: 170.9543, node: 74.0169, rate: 428.482 },
    pole: [257.31, -15.18],
    day: -0.71833,
    air: ['#bff2f4', 0.05, 0.6],
    gas: true,
    fact: 'It rolls around the Sun on its side. Each pole gets about 42 years of light, then 42 of dark.',
  },
  {
    id: 'neptune',
    name: 'Neptune',
    kind: 7,
    r: size(24622),
    orbit: { a: 5750, e: 0.0086, i: 1.77, L: -55.12, peri: 44.9648, node: 131.7842, rate: 218.4595 },
    pole: [299.36, 43.46],
    day: 0.67125,
    air: ['#96d3f0', 0.05, 0.5],
    gas: true,
    fact: 'The windiest planet, with gusts over 2,000 km/h. This paler blue is its true colour.',
  },
  {
    id: 'pluto',
    name: 'Pluto',
    kind: 8,
    r: size(1188.3),
    orbit: { a: 6500, e: 0.2488, i: 17.14, L: 238.929, peri: 224.069, node: 110.304, rate: 145.2078 },
    pole: [132.99, -6.16],
    day: 6.38723,
    bump: 0.7,
    hf: true,
    air: ['#7fb2ff', 0.03, 0.3],
    fact: 'A dwarf planet since 2006. The pale heart is a glacier of frozen nitrogen.',
  },
  {
    id: 'moon',
    name: 'The Moon',
    kind: 9,
    r: size(1737.4),
    pole: [270, 66.56],
    day: 27.3217,
    around: 'earth',
    dist: 235,
    period: 27.3217,
    phase: 218.316,
    bump: 1,
    hf: true,
    fact: 'We only ever see one side of it from Earth. Fly round and look at the other.',
  },
  {
    id: 'io',
    name: 'Io',
    kind: 11,
    r: size(1821.6),
    pole: [268.06, 64.5],
    day: 1.7691,
    around: 'jupiter',
    dist: 400,
    period: 1.7691,
    phase: 40,
    fact: 'The most volcanic place we know of, coloured by sulphur.',
  },
  {
    id: 'europa',
    name: 'Europa',
    kind: 12,
    r: size(1560.8),
    pole: [268.06, 64.5],
    day: 3.5512,
    around: 'jupiter',
    dist: 490,
    period: 3.5512,
    phase: 160,
    fact: 'A shell of cracked ice, very likely with an ocean underneath.',
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    kind: 13,
    r: size(2634.1),
    pole: [268.06, 64.5],
    day: 7.1546,
    around: 'jupiter',
    dist: 600,
    period: 7.1546,
    phase: 255,
    fact: 'The largest moon there is. It is bigger than Mercury.',
  },
  {
    id: 'callisto',
    name: 'Callisto',
    kind: 14,
    r: size(2410.3),
    pole: [268.06, 64.5],
    day: 16.689,
    around: 'jupiter',
    dist: 730,
    period: 16.689,
    phase: 330,
    fact: 'One of the most cratered surfaces in the solar system.',
  },
  {
    id: 'titan',
    name: 'Titan',
    kind: 15,
    r: size(2574.7),
    pole: [40.59, 83.54],
    day: 15.945,
    around: 'saturn',
    dist: 690,
    period: 15.945,
    phase: 120,
    air: ['#ffb45c', 0.1, 0.9],
    gas: true,
    fact: 'It rains here too, but the rain, rivers and lakes are liquid methane.',
  },
];
export const PLANETS = BODIES.filter((b) => b.orbit);

const v = new Vector3();
/** Kepler's equation, solved the plain way. Longitudes run anticlockwise seen from the north. */
export function place(o: Orbit, days: number, out: Vector3, nu?: number) {
  const w = (o.peri - o.node) * D,
    N = o.node * D,
    I = o.i * D;
  let x: number, y: number;
  if (nu === undefined) {
    const M = ((o.L + (o.rate * days) / 36525 - o.peri) % 360) * D;
    let E = M + o.e * Math.sin(M);
    for (let k = 0; k < 6; k++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
    x = o.a * (Math.cos(E) - o.e);
    y = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E);
  } else {
    const r = (o.a * (1 - o.e * o.e)) / (1 + o.e * Math.cos(nu));
    x = r * Math.cos(nu);
    y = r * Math.sin(nu);
  }
  const c = Math.cos(w),
    s = Math.sin(w),
    X = x * c - y * s,
    Y = x * s + y * c,
    cn = Math.cos(N),
    sn = Math.sin(N),
    ci = Math.cos(I);
  v.set(X * cn - Y * ci * sn, Y * Math.sin(I), -(X * sn + Y * ci * cn));
  return out.copy(v);
}
/** Days since noon on 1 January 2000, which is what the orbit tables count from. */
export const today = () => Date.now() / 864e5 - 10957.5;

/** The stars people know by name, where they really are: right ascension in hours, declination, brightness, tint. */
export const STARS: [number, number, number, ('b' | 'w' | 'y' | 'o' | 'r')?][] = [
  [6.752, -16.72, -1.46],
  [6.399, -52.7, -0.74],
  [14.261, 19.18, -0.05, 'o'],
  [14.66, -60.83, -0.27, 'y'],
  [18.616, 38.78, 0.03],
  [5.278, 46, 0.08, 'y'],
  [5.242, -8.2, 0.13, 'b'],
  [7.655, 5.22, 0.34],
  [1.629, -57.24, 0.46, 'b'],
  [5.919, 7.41, 0.5, 'r'],
  [14.064, -60.37, 0.61, 'b'],
  [19.846, 8.87, 0.76],
  [12.443, -63.1, 0.76, 'b'],
  [4.599, 16.51, 0.86, 'o'],
  [16.49, -26.43, 0.96, 'r'],
  [13.42, -11.16, 0.97, 'b'],
  [7.755, 28.03, 1.14, 'o'],
  [22.96, -29.62, 1.16],
  [20.69, 45.28, 1.25],
  [12.795, -59.69, 1.25, 'b'],
  [10.139, 11.97, 1.35, 'b'],
  [6.977, -28.97, 1.5, 'b'],
  [7.577, 31.89, 1.58],
  [12.519, -57.11, 1.63, 'r'],
  [17.56, -37.1, 1.63, 'b'],
  [5.419, 6.35, 1.64, 'b'],
  [5.438, 28.61, 1.65, 'b'],
  [9.22, -69.72, 1.67],
  [5.604, -1.2, 1.69, 'b'],
  [5.679, -1.94, 1.77, 'b'],
  [5.533, -0.3, 2.23, 'b'],
  [5.796, -9.67, 2.06, 'b'],
  [22.137, -46.96, 1.74, 'b'],
  [12.9, 55.96, 1.77],
  [11.062, 61.75, 1.79, 'o'],
  [11.031, 56.38, 2.37],
  [11.897, 53.69, 2.44],
  [12.257, 57.03, 3.31],
  [13.399, 54.93, 2.27],
  [13.792, 49.31, 1.86, 'b'],
  [3.405, 49.86, 1.8, 'y'],
  [3.136, 40.96, 2.1, 'b'],
  [2.53, 89.26, 1.98, 'y'],
  [0.675, 56.54, 2.24, 'o'],
  [0.153, 59.15, 2.28],
  [0.945, 60.72, 2.47, 'b'],
  [1.43, 60.24, 2.68],
  [1.907, 63.67, 3.37, 'b'],
  [12.252, -58.75, 2.79, 'b'],
  [16.006, -22.62, 2.3, 'b'],
  [16.091, -19.81, 2.6, 'b'],
  [17.622, -43, 1.87],
  [16.836, -34.29, 2.3, 'o'],
  [17.513, -37.3, 2.7, 'b'],
  [18.403, -34.38, 1.85],
  [18.921, -26.3, 2.05, 'b'],
  [11.818, 14.57, 2.14],
  [10.333, 19.84, 2, 'o'],
  [0.14, 29.09, 2.06, 'b'],
  [1.162, 35.62, 2.05, 'r'],
  [2.065, 42.33, 2.1, 'o'],
  [23.079, 15.21, 2.49],
  [23.063, 28.08, 2.42, 'r'],
  [0.22, 15.18, 2.83, 'b'],
  [20.37, 40.26, 2.23, 'y'],
  [20.77, 33.97, 2.48, 'o'],
  [19.512, 27.96, 3.05, 'o'],
  [19.75, 45.13, 2.87],
  [15.578, 26.71, 2.2],
  [17.582, 12.56, 2.08],
  [2.12, 23.46, 2, 'o'],
  [9.46, -8.66, 2, 'o'],
  [3.791, 24.1, 2.87, 'b'],
  [3.819, 24.05, 3.6, 'b'],
  [3.748, 24.11, 3.7, 'b'],
  [3.763, 24.37, 3.87, 'b'],
  [3.772, 23.95, 4.1, 'b'],
  [3.754, 24.47, 4.3, 'b'],
  [7.14, -26.39, 1.84, 'y'],
  [6.378, -17.96, 1.98, 'b'],
  [7.4, -29.3, 2.45, 'b'],
];
