import { Color, Vector3, Vector4 } from 'three';
import { lerp } from '../core/math';

/** Colours are picked like a printmaker's blocks: a few inks per hour of the day. */
type Mood = {
  top: string;
  mid: string;
  low: string;
  sun: string;
  /** The disc in the sky itself: a printed red sun by day, the moon at night. */
  disc: string;
  light: string;
  shadow: string;
  seaDeep: string;
  seaShallow: string;
  foam: string;
  night: number;
  dusk: number;
  dir: [number, number, number];
  band: string;
};
export const MOODS = {
  day: {
    top: '#5c9fc6',
    mid: '#a9d3d2',
    low: '#f8ecd0',
    sun: '#fff4dc',
    disc: '#ec5a3c',
    light: '#fff6e2',
    shadow: '#7f86c4',
    seaDeep: '#1c5c8c',
    seaShallow: '#63bdb6',
    foam: '#fdf6e6',
    night: 0,
    dusk: 0,
    dir: [0.55, 0.72, 0.42],
    band: '#fdf3dd',
  },
  sunset: {
    top: '#3b6f9a',
    mid: '#f3b98c',
    low: '#f7dcae',
    sun: '#e5432a',
    disc: '#e23a22',
    light: '#ffe3b8',
    shadow: '#8a6fae',
    seaDeep: '#1f4a7d',
    seaShallow: '#5fa9ae',
    foam: '#fff0d8',
    night: 0.18,
    dusk: 1,
    dir: [-0.8, 0.4, 0.2],
    band: '#f6c3a4',
  },
  night: {
    top: '#0e1b44',
    mid: '#27427a',
    low: '#6d7fae',
    sun: '#fbeecb',
    disc: '#fdf0cc',
    light: '#a9bdee',
    shadow: '#3f4a8c',
    seaDeep: '#0d2250',
    seaShallow: '#2b5f86',
    foam: '#c9d6ee',
    night: 1,
    dusk: 0,
    dir: [0.42, 0.62, -0.5],
    band: '#3f5a92',
  },
} satisfies Record<string, Mood>;
export type MoodName = keyof typeof MOODS;

const v3 = (h: string) => new Color(h);
export const U = {
  uTime: { value: 0 },
  uTop: { value: v3(MOODS.sunset.top) },
  uMid: { value: v3(MOODS.sunset.mid) },
  uLow: { value: v3(MOODS.sunset.low) },
  uSunCol: { value: v3(MOODS.sunset.sun) },
  uDiscCol: { value: v3(MOODS.sunset.disc) },
  /** Where the disc hangs: low, beside Mount Fuji, so it is in the first picture and never overhead where nobody looks. The light keeps its own direction. */
  uDisc: { value: new Vector3(-0.283, 0.18, -0.942).normalize() },
  uLight: { value: v3(MOODS.sunset.light) },
  uShade: { value: v3(MOODS.sunset.shadow) },
  uSeaDeep: { value: v3(MOODS.sunset.seaDeep) },
  uSeaShallow: { value: v3(MOODS.sunset.seaShallow) },
  uFoam: { value: v3(MOODS.sunset.foam) },
  uBand: { value: v3(MOODS.sunset.band) },
  uNight: { value: 0.18 },
  uDusk: { value: 1 },
  uSunDir: { value: new Vector3(...MOODS.sunset.dir).normalize() },
  uPlane: { value: new Vector3() },
  uRain: { value: 0 },
  uFog: { value: 1 },
  uSnow: { value: 0 },
  uWet: { value: 0 },
  uBolt: { value: 0 },
  uBoltA: { value: 0 },
  uCamV: { value: new Vector3() },
  /** x, z, radius, strength: things standing in the sea that need foam around them. */
  uFoams: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, 1, 0)) },
};
type Key = 'top' | 'mid' | 'low' | 'sun' | 'disc' | 'light' | 'shadow' | 'seaDeep' | 'seaShallow' | 'foam' | 'band';
const KEYS: [Key, { value: Color }][] = [
  ['top', U.uTop],
  ['mid', U.uMid],
  ['low', U.uLow],
  ['sun', U.uSunCol],
  ['disc', U.uDiscCol],
  ['light', U.uLight],
  ['shadow', U.uShade],
  ['seaDeep', U.uSeaDeep],
  ['seaShallow', U.uSeaShallow],
  ['foam', U.uFoam],
  ['band', U.uBand],
];
const base = Object.fromEntries(KEYS.map(([n, u]) => [n, u.value.clone()])) as Record<Key, Color>;
const STORM = Object.fromEntries(
  Object.entries({
    top: '#34495c',
    mid: '#6b8391',
    low: '#a9b8ba',
    sun: '#a9b8ba',
    disc: '#c6d0cf',
    light: '#c3d2d8',
    shadow: '#6d7c9e',
    seaDeep: '#1b3d58',
    seaShallow: '#467f84',
    foam: '#dbe6e8',
    band: '#7f939e',
  }).map(([n, h]) => [n, v3(h)]),
) as Record<Key, Color>;
/** Rain takes over the hour's inks: slate sky, no sun, softer shadows. */
function compose() {
  const r = U.uRain.value * 0.9,
    dim = lerp(1, 0.34, U.uNight.value);
  for (const [n, u] of KEYS) {
    u.value.copy(base[n]);
    if (r > 0.001) u.value.lerp(a.copy(STORM[n]).multiplyScalar(dim), r);
  }
}
let from: Mood = MOODS.sunset,
  to: Mood = MOODS.sunset,
  k = 1;
export let mood: MoodName = 'sunset';
export function setMood(n: MoodName, instant = false) {
  from = snapshot();
  to = MOODS[n];
  mood = n;
  k = instant ? 1 : 0;
  if (instant) apply(1);
}
function snapshot(): Mood {
  const h = (n: Key) => '#' + base[n].getHexString();
  const d = U.uSunDir.value;
  return {
    top: h('top'),
    mid: h('mid'),
    low: h('low'),
    sun: h('sun'),
    disc: h('disc'),
    light: h('light'),
    shadow: h('shadow'),
    seaDeep: h('seaDeep'),
    seaShallow: h('seaShallow'),
    foam: h('foam'),
    band: h('band'),
    night: U.uNight.value,
    dusk: U.uDusk.value,
    dir: [d.x, d.y, d.z],
  };
}
const a = new Color(),
  b = new Color();
function apply(t: number) {
  for (const [n] of KEYS) base[n].set(from[n]).lerp(b.set(to[n]), t);
  U.uNight.value = lerp(from.night, to.night, t);
  U.uDusk.value = lerp(from.dusk, to.dusk, t);
  U.uSunDir.value
    .set(lerp(from.dir[0], to.dir[0], t), lerp(from.dir[1], to.dir[1], t), lerp(from.dir[2], to.dir[2], t))
    .normalize();
  compose();
}
export function tickMood(dt: number) {
  if (k < 1) {
    k = Math.min(1, k + dt / 3.5);
    apply(k * k * (3 - 2 * k));
  } else compose();
  const w = U.uRain.value * (1 - U.uSnow.value);
  U.uWet.value += (w - U.uWet.value) * Math.min(1, dt * (w > U.uWet.value ? 0.45 : 0.09));
  U.uBolt.value *= Math.exp(-dt * 3);
}

export const SKY_GLSL = /* glsl */ `
uniform float uTime, uNight, uRain, uFog, uSnow, uWet, uBolt, uBoltA;
uniform vec3 uTop, uMid, uLow, uSunCol, uDiscCol, uDisc, uLight, uShade, uSunDir, uBand;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15; }
/* bokashi: the hand-wiped colour gradient of a woodblock sky */
vec3 bokashi(float y){
  y=max(y,0.);
  vec3 c=mix(uLow,uMid,smoothstep(.0,.17,y));
  return mix(c,uTop,smoothstep(.12,.62,y));
}
vec3 fogCol(vec3 dir){ vec3 c=bokashi(abs(dir.y)*.6+.015); float s=max(0.,dot(normalize(vec3(dir.x,0.,dir.z)),normalize(vec3(uDisc.x,0.,uDisc.z)))); return mix(c,mix(c,uSunCol,.35),pow(s,5.)*.6*(1.-uNight)); }
float fogAmt(float d){ return (1.-exp(-pow(d*(.00088+uRain*.0009),1.7)))*uFog; }
/* raindrop rings opening on a flat surface */
float rings(vec2 p,float t){ float k=0.; for(int j=0;j<2;j++){ vec2 g=p*(j==0?.62:.95)+float(j)*17.3; vec2 i=floor(g); float r=h21(i); float T=t*(1.1+r*.7)+r*9.; float ph=fract(T); vec2 c=vec2(h21(i+floor(T)+1.7),h21(i+floor(T)+8.1))*.44+.28; float d=length(fract(g)-c); float w=.02+.016*ph; k=max(k,step(.5,h21(i+floor(T)*1.9+4.))*(1.-smoothstep(w*.5,w,abs(d-ph*.22)))*(1.-ph)); } return k; }
`;
