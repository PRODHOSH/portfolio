import { SphereGeometry } from 'three';
import { clamp, fbm, lerp, noise, smooth } from '../core/math';
import type { Kit } from '../world/kit';

/**
 * What it is like down there. Colours, skies, landforms and numbers follow what landers and orbiters found:
 * Venera 13 on Venus, Curiosity on Mars, Apollo on the Moon, Huygens on Titan, Galileo at Jupiter's moons,
 * New Horizons at Pluto. Heights are in the plane's own units, gravity is a share of Earth's.
 */
export type World = {
  id: string;
  g: number;
  temp: string;
  text: string;
  top: string;
  low: string;
  haze: number;
  fog: number;
  air: boolean;
  stars: number;
  light: string;
  shade: string;
  dust: [number, number, number];
  sun: [x: number, y: number, z: number, size: number, glow: number];
  parent?: [id: string, x: number, y: number, z: number, degrees: number];
  rocks?: { n: number; min: number; max: number; kind: 'sharp' | 'round' | 'slab'; col: string; col2: string };
  h(x: number, z: number): number;
  look: string;
  props?: (k: Kit) => void;
  deck?: boolean;
  hot?: number;
};
const r2 = (x: number, y: number) => {
  const s = Math.sin(x * 91.7 + y * 233.1) * 24634.63;
  return s - Math.floor(s);
};
/** One size of crater: a bowl, a raised rim, and rubble thrown out around it. */
function craters(x: number, z: number, cell: number, chance: number, depth: number, seed = 0) {
  const X = x / cell,
    Z = z / cell,
    ix = Math.floor(X),
    iz = Math.floor(Z);
  let h = 0;
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const a = ix + i + seed,
        b = iz + j - seed;
      if (r2(a, b) > chance) continue;
      const cx = ix + i + 0.25 + r2(a + 5, b) * 0.5,
        cz = iz + j + 0.25 + r2(a, b + 5) * 0.5,
        R = 0.16 + r2(a + 9, b + 3) * 0.3,
        d = Math.hypot(X - cx, Z - cz) / R;
      if (d > 1.9) continue;
      h += R * cell * depth * (d < 1 ? -0.34 + 0.46 * d * d * d : 0.12 * Math.pow(1 - (d - 1) / 0.9, 2.2));
    }
  return h;
}
const far = (x: number, z: number, a = 900, b = 2600) => smooth(a, b, Math.hypot(x, z));
const ridge = (v: number) => 1 - Math.abs(v * 2 - 1);
/** Mountains standing around the horizon. */
const range = (x: number, z: number, H: number, s = 700, p = 2) =>
  far(x, z) *
  H *
  Math.pow(ridge(noise(x / s + 3.7, z / s + 9.1)) * 0.7 + ridge(noise((x / s) * 2.3, (z / s) * 2.3 + 5)) * 0.3, p);
const cone = (x: number, z: number, cx: number, cz: number, R: number, H: number) => {
  const d = Math.hypot(x - cx, z - cz) / R;
  return d > 1 ? 0 : H * Math.pow(1 - d, 1.7);
};

const STEEL = '#c9ced8',
  GOLD = '#d3a13a',
  DARK = '#2b3052',
  WHITE = '#eef0f2';
/** The half of the Apollo lander that is still standing there. */
const apollo = (k: Kit) =>
  k.at(37, 0, 21, 0.5, () => {
    k.cyl(0, 2.2, 0, 3.6, 2.6, GOLD, { seg: 8 });
    k.cyl(0, 4.8, 0, 3.3, 0.2, DARK, { seg: 8 });
    k.cyl(0, 0.9, 0, 1.1, 1.4, '#6d7180', { top: 0.6 });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785,
        x = Math.cos(a),
        z = Math.sin(a);
      k.rod([x * 3.2, 4.2, z * 3.2], [x * 6.2, 0.5, z * 6.2], 0.2, GOLD);
      k.rod([x * 3.3, 2.4, z * 3.3], [x * 5.6, 1.3, z * 5.6], 0.12, GOLD);
      k.cyl(x * 6.2, 0.1, z * 6.2, 0.95, 0.25, GOLD, { seg: 14 });
    }
    for (let i = 0; i < 6; i++) k.box(5.3 - i * 0.28, 0.7 + i * 0.62, 5.3 - i * 0.28, 1.1, 0.1, 0.2, STEEL, { ry: 0.785 });
    k.rod([-9, 0, 3], [-9, 5.2, 3], 0.09, STEEL);
    k.box(-7.7, 3.6, 3, 2.6, 1.5, 0.06, '#f4f4f0');
  });
/** A car-sized rover with a camera on its neck. */
const rover = (k: Kit) =>
  k.at(32, 0, 19, -0.7, () => {
    k.box(0, 1.5, 0, 2.6, 0.9, 4, WHITE);
    k.box(0, 2.4, 0.2, 2.3, 0.25, 3.4, '#4a4f63');
    k.rod([0.8, 2.5, 1.5], [0.8, 4.8, 1.5], 0.13, WHITE);
    k.box(0.8, 4.7, 1.6, 0.95, 0.5, 0.6, WHITE);
    k.cyl(0.6, 4.95, 1.9, 0.14, 0.1, DARK, { rx: 1.57 });
    k.cyl(1, 4.95, 1.9, 0.14, 0.1, DARK, { rx: 1.57 });
    k.tilt(0, 2.5, -2.5, -0.7, 0, 0, () => k.cyl(0, 0, 0, 0.7, 1.8, DARK, { seg: 8 }));
    for (const s of [-1, 1]) {
      for (const z of [-1.9, 0, 1.9]) k.cyl(s * 1.7, 0.62, z, 0.62, 0.5, '#6f7687', { rz: 1.57, seg: 14 });
      k.rod([s * 1.45, 1.6, 0], [s * 1.5, 0.7, 1.9], 0.1, STEEL);
      k.rod([s * 1.45, 1.6, 0], [s * 1.5, 0.7, -1.9], 0.1, STEEL);
    }
    k.rod([0, 1.8, 2], [-1.2, 2.2, 3.7], 0.12, STEEL);
    k.rod([-1.2, 2.2, 3.7], [-1.3, 1, 4.6], 0.12, STEEL);
    k.box(-1.3, 0.6, 4.7, 0.7, 0.6, 0.6, '#767d8f');
  });
/** Venera: a ring with teeth to stand on, a pressure ball, a drag plate on top. */
const venera = (k: Kit) =>
  k.at(31, 0, 19, 0.3, () => {
    k.ring(0, 0.5, 0, 2.6, 0.42, '#8f949e', { rx: 1.571 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283;
      k.box(Math.cos(a) * 3, 0.55, Math.sin(a) * 3, 0.3, 0.6, 0.2, '#a9adb5', { ry: -a });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      k.rod([Math.cos(a) * 2.5, 0.7, Math.sin(a) * 2.5], [Math.cos(a) * 1.3, 2.4, Math.sin(a) * 1.3], 0.12, STEEL);
    }
    k.ball(0, 3, 0, 1.75, 1.75, 1.75, '#c4c2ba');
    k.cyl(0, 5, 0, 1, 1.7, '#b3b0a6');
    k.cyl(0, 5.6, 0, 3.1, 0.2, '#a29f97', { seg: 28 });
    k.rod([2.4, 0.6, 1.8], [4.6, 0.3, 3.2], 0.12, STEEL);
  });
/** Huygens: a shallow metal bowl the size of a small car. */
const huygens = (k: Kit) =>
  k.at(28, 0, 17, 0, () => {
    k.lathe(
      'huy',
      [
        [0.01, 0],
        [1.6, 0.2],
        [2.5, 0.9],
        [2.6, 1.5],
        [2.2, 2],
        [0.01, 2.1],
      ],
      0,
      0.1,
      0,
      1.1,
      '#b9a374',
    );
    k.cyl(0, 2.3, 0, 1.2, 0.4, '#8d7c58', { seg: 14 });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.4;
      k.rod([Math.cos(a) * 2.2, 2, Math.sin(a) * 2.2], [Math.cos(a) * 4.4, 2.5, Math.sin(a) * 4.4], 0.06, STEEL);
    }
  });
/** No ground on a gas giant, so: a deck under balloons, the way engineers have really proposed for cloud cities. */
export const DECK = 40;
const BALLOON = new SphereGeometry(1, 44, 30);
const deck = (col: string) => (k: Kit) => {
  k.cyl(0, DECK - 2.4, 0, 27, 2.4, '#dfe2ea', { seg: 48, id: 0.4 });
  k.cyl(0, DECK - 0.04, 0, 24.5, 0.1, '#454d73', { seg: 48, id: 0.6 });
  k.ring(0, DECK + 0.05, 0, 13, 0.22, '#f8eed6', { rx: 1.571, id: 0.7 });
  k.box(0, DECK + 0.05, 0, 9, 0.06, 1.3, '#f8eed6', { id: 0.7 });
  for (const s of [-1, 1]) k.box(s * 4.4, DECK + 0.05, 0, 1.3, 0.06, 9, '#f8eed6', { id: 0.7 });
  k.cyl(0, DECK - 9, 0, 9, 6.6, '#aeb5c8', { top: 1.8, seg: 24 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.283;
    k.ball(Math.cos(a) * 26.4, DECK + 0.3, Math.sin(a) * 26.4, 0.35, 0.35, 0.35, '#ffd58a', { glow: 1 });
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.785,
      x = Math.cos(a),
      z = Math.sin(a);
    k.add(BALLOON, x * 74, DECK + 34, z * 74, 20, 22, 20, i % 2 ? '#f4ead2' : col, { id: 0.5 });
    k.ring(x * 74, DECK + 34, z * 74, 20.2, 0.7, DARK, { rx: 1.571, id: 0.3 });
    k.cyl(x * 74, DECK + 8, z * 74, 3, 3, DARK);
    for (const b of [-0.35, 0, 0.35])
      k.rod(
        [Math.cos(a + b) * 27, DECK - 1, Math.sin(a + b) * 27],
        [x * 74 + Math.cos(a + b * 9) * 6, DECK + 13, z * 74 + Math.sin(a + b * 9) * 6],
        0.35,
        STEEL,
      );
  }
};
/** Cloud tops, piled up and streaked along the wind. */
const clouds = (amp: number, stretch: number) => (x: number, z: number) => {
  const n = fbm(x / (230 * stretch) + 4, z / 170),
    m = noise(x / (75 * stretch), z / 60);
  return 16 - amp * (1 - clamp(Math.pow(n, 1.5) * 1.35 + m * 0.2)) + far(x, z, 700, 2600) * amp * 0.9 * noise(x / 900, z / 700);
};

export const WORLDS: World[] = [
  {
    id: 'mercury',
    g: 38,
    temp: '430 °C by day, -180 °C by night',
    text: 'No air, so the sky is black at noon and the Sun looks almost three times bigger than at home.',
    top: '#010103',
    low: '#010103',
    haze: 0.4,
    fog: 0,
    air: false,
    stars: 0.4,
    light: '#fff3e0',
    shade: '#141420',
    dust: [0.42, 0.37, 0.33],
    sun: [0.5, 0.36, 0.78, 1.4, 1],
    rocks: { n: 520, min: 0.25, max: 2.6, kind: 'sharp', col: '#6b615a', col2: '#4d4643' },
    h: (x, z) =>
      craters(x, z, 520, 0.75, 0.62, 3) +
      craters(x, z, 160, 0.7, 0.6, 11) +
      craters(x, z, 52, 0.6, 0.5, 21) +
      fbm(x / 120, z / 120) * 14 +
      smooth(-30, 40, z - 520 + noise(x / 260, 2) * 220) * 55 +
      range(x, z, 210),
    look: `float a=fb2(p*.03)*.6+fb2(p*.21)*.4; vec3 c=mix(vec3(.17,.145,.13),vec3(.36,.31,.27),a); c=mix(c,vec3(.52,.48,.44),smoothstep(.60,.72,vn2(p*.011+4.))*.55); return vec4(c,fb2(p*.7)*.6+fb2(p*2.6)*.35);`,
  },
  {
    id: 'venus',
    g: 91,
    temp: '465 °C, day and night',
    text: 'Hot enough to melt lead, under air 92 times heavier than ours. Venera 13 lasted 127 minutes here in 1982.',
    top: '#c0702a',
    low: '#e39a4a',
    haze: 0.7,
    fog: 0.0011,
    air: true,
    stars: 0,
    light: '#ffb46a',
    shade: '#7a3f1c',
    dust: [0.55, 0.34, 0.18],
    sun: [0.4, 0.6, 0.7, 0, 0.35],
    hot: 1,
    rocks: { n: 900, min: 0.6, max: 4.2, kind: 'slab', col: '#6e5a48', col2: '#4f4238' },
    h: (x, z) =>
      fbm(x / 210, z / 210) * 11 +
      noise(x / 26, z / 26) * 0.7 +
      cone(x, z, -500, 2500, 1700, 420) +
      cone(x, z, 2300, 1900, 1000, 210) +
      range(x, z, 60),
    props: venera,
    look: `/* flat plates of basalt, dark grit in the cracks */ vec2 g; float e=cells(p*.16+vn2(p*.09)*1.2,g); float cr=smoothstep(.05,.13,e)*smoothstep(.34,.48,vn2(p*.035+8.)+.12*vn2(p*.4)); float t=h12(g); vec3 c=mix(vec3(.13,.105,.085),mix(vec3(.24,.20,.165),vec3(.38,.32,.26),t),cr); c*=.82+.36*fb2(p*.9); return vec4(c,cr*(.9+t*.5)+fb2(p*3.)*.25);`,
  },
  {
    id: 'mars',
    g: 38,
    temp: '-65 °C on an average day',
    text: 'Rusty dust, a butterscotch sky and a small Sun. The mountain ahead is Mount Sharp, five and a half kilometres high.',
    top: '#a9774f',
    low: '#dcae80',
    haze: 0.55,
    fog: 0.00019,
    air: true,
    stars: 0,
    light: '#ffe6c4',
    shade: '#77402c',
    dust: [0.78, 0.45, 0.26],
    sun: [0.62, 0.42, 0.66, 0.35, 0.55],
    rocks: { n: 760, min: 0.2, max: 2.4, kind: 'sharp', col: '#6f3f2c', col2: '#4a3029' },
    h: (x, z) => {
      const w = noise(x / 160, z / 160) * 60,
        d = Math.sin((x * 0.55 + z + w) / 13) * 0.5 + 0.5,
        dune = smooth(0.42, 0.62, noise(x / 330 + 7, z / 330)),
        m = smooth(0.62, 0.68, noise(x / 300 + 2.4, z / 300 + 8.2));
      return (
        fbm(x / 190, z / 190) * 15 +
        dune * Math.pow(d, 1.8) * 4.2 +
        m * (46 + noise(x / 40, z / 40) * 7) * smooth(180, 330, Math.hypot(x, z)) +
        craters(x, z, 260, 0.35, 0.45, 5) +
        cone(x, z, -350, 2700, 1900, 620) * (0.8 + noise(x / 130, z / 130) * 0.4) +
        range(x, z, 150)
      );
    },
    props: rover,
    look: `float a=fb2(p*.05); vec3 c=mix(vec3(.42,.17,.075),vec3(.60,.29,.13),smoothstep(.35,.65,a)); float ra=(p.x*.8+p.y*.45+vn2(p*.12)*9.)*2.1,rp=mix(sin(ra)*.5+.5,.5,smoothstep(.5,1.8,fwidth(ra))); float du=smoothstep(.45,.6,vn2(p*.013+3.)); c=mix(c,vec3(.34,.155,.085),du*rp*.35); float s=1.-n.y; float st=step(.5,fract(y*.11+vn2(p*.02)*1.3)); c=mix(c,mix(vec3(.30,.125,.065),vec3(.46,.22,.11),st),smoothstep(.16,.30,s)); c=mix(c,vec3(.20,.13,.10),smoothstep(.66,.74,vn2(p*.45))*.5*(1.-du)); return vec4(c,rp*du*.35+fb2(p*1.1)*.5+fb2(p*3.4)*.22);`,
  },
  {
    id: 'moon',
    g: 17,
    temp: '120 °C in the sun, -130 °C in the dark',
    text: 'Six Apollo crews left their landers behind. With no wind, their footprints are still there.',
    top: '#010103',
    low: '#010103',
    haze: 0.4,
    fog: 0,
    air: false,
    stars: 0.35,
    light: '#fffaf0',
    shade: '#14161f',
    dust: [0.55, 0.54, 0.53],
    sun: [0.7, 0.4, -0.5, 0.53, 0.8],
    parent: ['earth', 0.2, 0.36, 1, 8],
    rocks: { n: 480, min: 0.18, max: 2, kind: 'sharp', col: '#8b8986', col2: '#5f5e5e' },
    h: (x, z) =>
      craters(x, z, 330, 0.6, 0.5, 2) +
      craters(x, z, 95, 0.7, 0.5, 8) +
      craters(x, z, 30, 0.6, 0.42, 14) +
      fbm(x / 150, z / 150) * 12 +
      far(x, z, 700, 2200) * 330 * Math.pow(fbm(x / 900 + 1.7, z / 900 + 4.4), 1.6),
    props: apollo,
    look: `float a=fb2(p*.04)*.6+fb2(p*.3)*.4; vec3 c=mix(vec3(.21,.208,.205),vec3(.40,.395,.385),a); c=mix(c,vec3(.55,.545,.53),smoothstep(.62,.74,vn2(p*.016+2.))*.4); return vec4(c,fb2(p*.9)*.5+fb2(p*3.6)*.4);`,
  },
  {
    id: 'io',
    g: 18,
    temp: '-130 °C, with lava at 1,300 °C',
    text: 'Over 400 active volcanoes, a sky full of Jupiter, and ground painted by sulphur.',
    top: '#010103',
    low: '#030308',
    haze: 0.3,
    fog: 0,
    air: false,
    stars: 0.6,
    light: '#fff0d8',
    shade: '#35301f',
    dust: [0.86, 0.76, 0.34],
    sun: [0.6, 0.42, -0.6, 0.1, 0.6],
    parent: ['jupiter', 0.16, 0.36, 1, 20],
    rocks: { n: 320, min: 0.2, max: 1.8, kind: 'sharp', col: '#b99a3e', col2: '#6e5526' },
    h: (x, z) => {
      const p = smooth(0.7, 0.74, noise(x / 260 + 5.1, z / 260 + 1.3));
      return (
        fbm(x / 260, z / 260) * 9 -
        p * 13 +
        cone(x, z, 900, 1750, 620, 150) -
        cone(x, z, 900, 1750, 90, 60) +
        far(x, z, 800, 1900) * 380 * smooth(0.6, 0.72, noise(x / 620 + 9, z / 620 + 3)) * (0.7 + noise(x / 90, z / 90) * 0.5)
      );
    },
    look: `float a=fb2(p*.018); vec3 c=mix(vec3(.66,.50,.10),vec3(.80,.70,.27),smoothstep(.3,.6,a)); c=mix(c,vec3(.86,.82,.66),smoothstep(.55,.68,vn2(p*.012+7.))); c=mix(c,vec3(.52,.17,.04),smoothstep(.60,.72,vn2(p*.02+21.))*.8); float lake=smoothstep(-2.,-6.,y); c=mix(c,vec3(.045,.035,.03),lake); vec2 g; float e=cells(p*.09,g); hotg=lake*(1.-smoothstep(.0,.06,e))*(.6+.4*sin(uTime*.8+g.x*4.)); return vec4(c,fb2(p*1.2)*.45);`,
  },
  {
    id: 'europa',
    g: 13,
    temp: '-160 °C at the equator',
    text: 'A shell of ice, cracked and refrozen. Under it there is probably more water than in all our oceans.',
    top: '#010104',
    low: '#020308',
    haze: 0.3,
    fog: 0,
    air: false,
    stars: 0.6,
    light: '#fff8ec',
    shade: '#2c3a55',
    dust: [0.9, 0.93, 0.96],
    sun: [0.65, 0.36, -0.55, 0.1, 0.6],
    parent: ['jupiter', 0.18, 0.34, 1, 12],
    rocks: { n: 260, min: 0.3, max: 3.4, kind: 'sharp', col: '#dfe6ea', col2: '#a9bccb' },
    h: (x, z) => {
      let h = fbm(x / 170, z / 170) * 6;
      for (const [a, s, k] of [
        [0.4, 210, 11],
        [1.25, 260, 9],
        [2.3, 170, 7],
        [2.8, 330, 13],
      ] as const) {
        const v =
          Math.abs((((((x * Math.cos(a) + z * Math.sin(a) + noise(x / 330 + a, z / 330) * 150) / s) % 1) + 1) % 1) - 0.5) * s;
        h += k * 0.8 * (1 - far(x, z, 600, 1000)) * (Math.exp(-Math.pow((v - 17) / 12, 2)) - 0.3 * Math.exp(-Math.pow(v / 8, 2)));
      }
      return h;
    },
    look: `vec3 c=mix(vec3(.60,.65,.68),vec3(.80,.81,.80),fb2(p*.05)); float r=0.; for(int i=0;i<4;i++){ vec3 q=i==0?vec3(.4,210.,11.):i==1?vec3(1.25,260.,9.):i==2?vec3(2.3,170.,7.):vec3(2.8,330.,13.); float v=abs(fract((p.x*cos(q.x)+p.y*sin(q.x)+wn(p/330.+vec2(q.x,0.))*150.)/q.y)-.5)*q.y; r=max(r,1.-smoothstep(6.,24.,v+vn2(p*.12)*9.)); } c=mix(c,vec3(.42,.235,.14),r*.72); float f=smoothstep(.0,.02,abs(vn2(p*.05+vn2(p*.13)*.7)-.5)); c=mix(vec3(.38,.27,.22),c,mix(.55,1.,f)); return vec4(c,fb2(p*.6)*.35+fb2(p*2.4)*.15);`,
  },
  {
    id: 'ganymede',
    g: 15,
    temp: 'about -160 °C',
    text: 'Dark old ice, and bright younger ice ploughed into miles of parallel furrows.',
    top: '#010104',
    low: '#020206',
    haze: 0.3,
    fog: 0,
    air: false,
    stars: 0.65,
    light: '#fff6ea',
    shade: '#1d2130',
    dust: [0.7, 0.68, 0.64],
    sun: [0.65, 0.33, -0.55, 0.1, 0.6],
    parent: ['jupiter', 0.2, 0.33, 1, 7.7],
    rocks: { n: 340, min: 0.25, max: 2.4, kind: 'sharp', col: '#9c968c', col2: '#5d5750' },
    h: (x, z) => {
      const b = smooth(0.34, 0.44, noise(x / 520 + 3, z / 520 + 1)),
        a = noise(x / 900 + 1, z / 900) * 2,
        f = Math.sin((x * Math.cos(a) + z * Math.sin(a)) / 9 + noise(x / 90, z / 90) * 2);
      return (
        fbm(x / 190, z / 190) * 12 +
        b * (1 - far(x, z, 650, 1100)) * (f * 6 + Math.sin((x * Math.cos(a) + z * Math.sin(a)) / 39) * 5) +
        (1 - b) * craters(x, z, 150, 0.6, 0.45, 4) +
        craters(x, z, 460, 0.35, 0.4, 9) +
        range(x, z, 130)
      );
    },
    look: `float b=smoothstep(.34,.44,wn(p/520.+vec2(3.,1.))); vec3 c=mix(mix(vec3(.15,.13,.115),vec3(.25,.22,.19),fb2(p*.05)),mix(vec3(.42,.405,.38),vec3(.62,.61,.585),fb2(p*.08)),b); c=mix(c,vec3(.78,.79,.79),smoothstep(.66,.78,vn2(p*.03+5.))*.5); return vec4(c,fb2(p*.8)*.5+fb2(p*2.9)*.25);`,
  },
  {
    id: 'callisto',
    g: 13,
    temp: 'about -140 °C',
    text: 'The oldest ground there is. Four billion years of craters, with frost on the high points.',
    top: '#010104',
    low: '#020206',
    haze: 0.3,
    fog: 0,
    air: false,
    stars: 0.7,
    light: '#fff4e6',
    shade: '#17161d',
    dust: [0.42, 0.37, 0.32],
    sun: [0.65, 0.34, -0.55, 0.1, 0.6],
    parent: ['jupiter', 0.2, 0.32, 1, 4.4],
    rocks: { n: 380, min: 0.3, max: 3, kind: 'sharp', col: '#4d443b', col2: '#a39c92' },
    h: (x, z) =>
      craters(x, z, 420, 0.85, 0.5, 6) +
      craters(x, z, 140, 0.85, 0.5, 13) +
      craters(x, z, 46, 0.6, 0.45, 17) +
      fbm(x / 130, z / 130) * 14 +
      Math.pow(Math.max(0, noise(x / 34 + 2, z / 34) - 0.66) * 3, 1.4) * 17 * smooth(60, 160, Math.hypot(x, z)) +
      range(x, z, 170),
    look: `float a=fb2(p*.05); vec3 c=mix(vec3(.10,.08,.065),vec3(.22,.185,.15),a); float hi=smoothstep(.63,.76,wn(p/34.+vec2(2.,0.))+(vn2(p*.3)-.5)*.10); c=mix(c,vec3(.66,.64,.60),hi*.8); return vec4(c,fb2(p*.8)*.55+fb2(p*2.8)*.3);`,
  },
  {
    id: 'titan',
    g: 14,
    temp: '-179 °C',
    text: 'Those pebbles are water ice, rounded by rivers of liquid methane. Huygens touched down here in 2005.',
    top: '#8d5416',
    low: '#d08a35',
    haze: 0.75,
    fog: 0.0013,
    air: true,
    stars: 0,
    light: '#ffc476',
    shade: '#6b3a14',
    dust: [0.55, 0.36, 0.17],
    sun: [0.55, 0.55, 0.6, 0, 0.3],
    rocks: { n: 1200, min: 0.26, max: 1.7, kind: 'round', col: '#a07a4c', col2: '#7d5c39' },
    h: (x, z) => {
      const h = fbm(x / 240 + 2.2, z / 240 + 0.6) * 26 - 12.5 + noise(x / 30, z / 30) * 0.8 + range(x, z, 160, 800);
      return Math.max(h, -3);
    },
    look: `vec3 c=mix(vec3(.20,.115,.045),vec3(.33,.20,.085),fb2(p*.07)); c*=.8+.4*fb2(p*.7); wet=smoothstep(-2.75,-2.97,y); c=mix(c,vec3(.035,.022,.012),wet); return vec4(c,(1.-wet)*(fb2(p*1.3)*.5+fb2(p*4.)*.25));`,
    props: huygens,
  },
  {
    id: 'pluto',
    g: 6,
    temp: 'about -230 °C',
    text: 'A glacier of frozen nitrogen, mountains of water ice as high as the Alps, and a thin blue haze.',
    top: '#020207',
    low: '#16233f',
    haze: 0.12,
    fog: 0.00004,
    air: false,
    stars: 1,
    light: '#fff0e0',
    shade: '#2a2b44',
    dust: [0.93, 0.88, 0.8],
    sun: [1, 0.26, -0.1, 0.013, 0.5],
    parent: ['charon', 0.2, 0.36, 1, 3.6],
    rocks: { n: 220, min: 0.3, max: 2.6, kind: 'sharp', col: '#c9b8a4', col2: '#8f6f5a' },
    h: (x, z) => {
      const X = x / 210 + noise(x / 160, z / 160) * 0.5,
        Z = z / 210 + noise(x / 160 + 5, z / 160) * 0.5,
        ix = Math.floor(X),
        iz = Math.floor(Z);
      let a = 9,
        b = 9;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const d = Math.hypot(X - ix - i - 0.2 - r2(ix + i, iz + j) * 0.6, Z - iz - j - 0.2 - r2(iz + j + 4, ix + i) * 0.6);
          if (d < a) {
            b = a;
            a = d;
          } else if (d < b) b = d;
        }
      const e = smooth(0, 0.14, b - a),
        side = smooth(620, 1350, z + x * 0.35 + noise(x / 200, z / 200) * 260),
        blk = Math.pow(ridge(noise(x / 210 + 1, z / 210 + 6)), 1.3) * 0.65 + ridge(noise(x / 85, z / 85)) * 0.35;
      return e * 5 + noise(x / 18, z / 18) * 0.5 + side * (30 + blk * 300);
    },
    look: `float m=smoothstep(14.,46.,y+vn2(p*.03)*20.); vec3 c=mix(vec3(.74,.67,.56),vec3(.88,.83,.74),fb2(p*.06)); c=mix(c,mix(vec3(.50,.42,.34),vec3(.74,.69,.62),fb2(p*.05+3.)),m); c=mix(c,vec3(.34,.13,.065),smoothstep(.55,.68,vn2(p*.012+9.)+m*.08)*m*.8); float tr=smoothstep(3.2,.4,y)*(1.-m); c=mix(c,vec3(.50,.40,.32),tr*.6); return vec4(c,fb2(p*.7)*.35+fb2(p*2.6)*.18*(1.-m));`,
  },
  {
    id: 'jupiter',
    g: 240,
    temp: '-108 °C up here',
    text: 'There is no ground on Jupiter, only deeper and deeper cloud. So this deck hangs from balloons.',
    top: '#5f87a8',
    low: '#e6cfa8',
    haze: 0.5,
    fog: 0.00026,
    air: true,
    stars: 0,
    light: '#fff1d8',
    shade: '#8a6a62',
    dust: [0.95, 0.88, 0.76],
    sun: [0.75, 0.55, -0.35, 0.1, 0.6],
    h: clouds(92, 2.4),
    props: deck('#c43d1c'),
    deck: true,
    look: `float b=vn2(vec2(p.x*.0016+vn2(p*.004)*.8,p.y*.0075)); vec3 c=mix(vec3(.86,.78,.64),vec3(.62,.36,.20),smoothstep(.42,.62,b)); c=mix(c,vec3(.95,.92,.86),smoothstep(14.,58.,y)); c=mix(c,vec3(.45,.27,.18),smoothstep(-20.,-62.,y)*.7); return vec4(c*(.88+.24*fb2(p*.03+uTime*.01)),fb2(p*.045)*3.);`,
  },
  {
    id: 'saturn',
    g: 107,
    temp: '-139 °C up here',
    text: 'No ground here either. The arch across the sky is the rings, seen from underneath.',
    top: '#6f93b0',
    low: '#f0dba4',
    haze: 0.55,
    fog: 0.0003,
    air: true,
    stars: 0,
    light: '#fff0cf',
    shade: '#a08a68',
    dust: [0.97, 0.9, 0.72],
    sun: [0.75, 0.55, -0.35, 0.056, 0.6],
    h: clouds(62, 3.4),
    props: deck('#d3a13a'),
    deck: true,
    look: `float b=vn2(vec2(p.x*.0012,p.y*.0068+vn2(p*.003)*.5)); vec3 c=mix(vec3(.90,.80,.56),vec3(.76,.60,.34),smoothstep(.4,.65,b)); c=mix(c,vec3(.97,.93,.80),smoothstep(8.,42.,y)); return vec4(c*(.9+.2*fb2(p*.026+uTime*.01)),fb2(p*.04)*2.4);`,
  },
  {
    id: 'uranus',
    g: 89,
    temp: '-197 °C up here',
    text: 'Methane swallows the red light, which leaves this pale blue-green. The Sun is a bright dot.',
    top: '#1d5b78',
    low: '#a9dde0',
    haze: 0.6,
    fog: 0.0004,
    air: true,
    stars: 0,
    light: '#eefcff',
    shade: '#5f9fb0',
    dust: [0.85, 0.97, 0.98],
    sun: [0.75, 0.55, -0.35, 0.028, 0.45],
    h: clouds(38, 3),
    props: deck('#2f7f8f'),
    deck: true,
    look: `float b=vn2(vec2(p.x*.0014,p.y*.006)); vec3 c=mix(vec3(.55,.80,.82),vec3(.43,.70,.75),b); c=mix(c,vec3(.80,.95,.95),smoothstep(4.,26.,y)); return vec4(c*(.93+.14*fb2(p*.02+uTime*.008)),fb2(p*.035)*2.);`,
  },
  {
    id: 'neptune',
    g: 114,
    temp: '-201 °C up here',
    text: 'The fastest winds anywhere, over 2,000 km/h. The white streaks are clouds of methane ice.',
    top: '#123a72',
    low: '#7fb4d8',
    haze: 0.55,
    fog: 0.00036,
    air: true,
    stars: 0,
    light: '#eaf4ff',
    shade: '#3f689a',
    dust: [0.8, 0.9, 1],
    sun: [0.75, 0.55, -0.35, 0.018, 0.4],
    h: clouds(58, 4.2),
    props: deck('#1c4a78'),
    deck: true,
    look: `float b=vn2(vec2(p.x*.0013,p.y*.007)); vec3 c=mix(vec3(.20,.42,.68),vec3(.13,.31,.56),b); float s=fb2(vec2(p.x*.0045+uTime*.02,p.y*.028)); c=mix(c,vec3(.90,.95,1.),smoothstep(.56,.70,s)*.85); c=mix(c,vec3(.46,.68,.86),smoothstep(6.,40.,y)*.6); return vec4(c,fb2(p*.04)*2.4);`,
  },
];
export const worldOf = (id: string) => WORLDS.find((w) => w.id === id);
/** Ground height with a flat place to land in the middle. */
export function heightOf(w: World, x: number, z: number) {
  const d = Math.hypot(x, z);
  if (w.deck) return w.h(x, z);
  const b = SITE.get(w) ?? (SITE.set(w, w.h(0, 0)), SITE.get(w)!);
  return lerp(b, w.h(x, z), smooth(22, 78, d)) + (w.id === 'titan' ? smooth(78, 22, d) * Math.max(0, 1 - b) : 0);
}
const SITE = new Map<World, number>();
