import { Vector3 } from 'three';
import { byId, toWorld } from '../world/islands';
import { U } from '../world/time';
import { BARGE } from '../world/towns';
import { V, play, reduced, rig, sim, snd, ui, w } from './state';
import { setTime } from './weather';

/** Bursts of paper, dust and light. */
export const PAPER: [number, number, number][] = [
  [1, 0.35, 0.12],
  [1, 0.8, 0.35],
  [0.96, 0.92, 0.82],
  [0.3, 0.66, 0.64],
  [0.95, 0.55, 0.62],
];

export const puff = (
  x: number,
  y: number,
  z: number,
  n: number,
  sp: number,
  c: [number, number, number],
  size: number,
  life = 0.7,
) => {
  for (let i = 0; i < n; i++)
    w.sparks.emit(
      x + (Math.random() - 0.5) * 1.6,
      y + Math.random() * 0.5,
      z + (Math.random() - 0.5) * 1.6,
      (Math.random() - 0.5) * sp,
      Math.random() * sp * 0.45,
      (Math.random() - 0.5) * sp,
      c,
      life * (0.7 + Math.random() * 0.6),
      size,
      1,
    );
};

export const confetti = (p: Vector3) => {
  if (reduced) return;
  for (let i = 0; i < 130; i++) {
    const a = Math.random() * 6.28,
      k = 3 + Math.random() * 13;
    w.sparks.emit(
      p.x + Math.cos(a) * 3,
      p.y - 1,
      p.z + Math.sin(a) * 3,
      Math.cos(a) * k,
      11 + Math.random() * 13,
      Math.sin(a) * k,
      PAPER[i % 5],
      2.6,
      0.38 + Math.random() * 0.3,
      9,
    );
  }
};

export const firework = (p: Vector3) => {
  const c = [
    [1, 0.35, 0.12],
    [1, 0.75, 0.3],
    [0.95, 0.5, 0.58],
    [0.4, 0.8, 0.78],
    [1, 0.95, 0.82],
  ] as [number, number, number][];
  const a = Math.floor(Math.random() * 5);
  w.sparks.burst(p, 90, 30, c[a], 1.9, 1.7, 7);
  w.sparks.burst(p, 40, 15, c[(a + 2) % 5], 1.5, 1.4, 7);
  snd.bang();
};

export const festival = () => {
  setTime('night');
  ui.ticket('Full stamp book', 'The whole harbour is celebrating');
  for (let i = 0; i < 26; i++)
    setTimeout(() => {
      const a = Math.random() * 6.28,
        d = 60 + Math.random() * 90;
      firework(V(sim.pos.x + Math.sin(a) * d, 60 + Math.random() * 50, sim.pos.z + Math.cos(a) * d));
    }, i * 420);
};

type Rgb = [number, number, number];
const facing = (p: Vector3) => Math.atan2(rig.cam.position.x - p.x, rig.cam.position.z - p.z);
const SHELLS: Rgb[] = [
  [1, 0.42, 0.16],
  [1, 0.8, 0.36],
  [0.98, 0.55, 0.64],
  [0.42, 0.84, 0.8],
  [0.72, 0.62, 1],
  [1, 0.96, 0.84],
];
type Shell = { p: Vector3; v: Vector3; t: number; kind: number; a: Rgb; b: Rgb };
const up: Shell[] = [],
  barge = V(0, 0, 0);
let wait = 2,
  shots = 0;
/** Flowers of fire, the way the festival ones look: a peony, a ring, a weeping willow and a heart. */
const bloom = (s: Shell) => {
  const { p } = s,
    out = (x: number, y: number, z: number, c: Rgb, life: number, size: number, g: number) =>
      w.sparks.emit(p.x, p.y, p.z, x, y, z, c, life * (0.85 + Math.random() * 0.3), size, g);
  if (s.kind === 0) {
    w.sparks.burst(p, 120, 30, s.a, 2.1, 4.6, 6);
    w.sparks.burst(p, 54, 15, s.b, 1.8, 3.8, 6);
  } else if (s.kind === 1) {
    const tilt = Math.random() * 0.9 - 0.45;
    for (let i = 0; i < 54; i++) {
      const a = (i / 54) * 6.283,
        x = Math.cos(a) * 25,
        y = Math.sin(a) * 25;
      out(x, y * Math.cos(tilt), y * Math.sin(tilt), s.a, 2, 5, 5);
    }
    w.sparks.burst(p, 44, 10, s.b, 1.7, 3.8, 5);
  } else if (s.kind === 2) {
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * 6.283,
        k = 6 + Math.random() * 14;
      out(Math.cos(a) * k, 5 + Math.random() * 11, Math.sin(a) * k, SHELLS[1], 3.3, 3, 9);
    }
  } else {
    const [ax, az] = [Math.cos(facing(p)), -Math.sin(facing(p))];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 6.283,
        x = 16 * Math.sin(a) ** 3 * 1.35,
        y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 1.35 + 3;
      out(x * ax, y, x * az, SHELLS[2], 2.3, 4.8, 5);
    }
  }
};
/** Fireworks over the festival island, more of them after dark. They only go up while somebody is around to see them. */
export const hanabi = (dt: number) => {
  if (reduced || play.space?.on) return;
  const i = byId.awards,
    cam = rig.cam.position;
  if (!barge.x) {
    const [x, z] = toWorld(i, BARGE.x, BARGE.z);
    barge.set(x, 3, z);
  }
  const d = cam.distanceTo(barge);
  if (d < 620 && (wait -= dt) < 0) {
    wait = (U.uNight.value > 0.4 ? 0.9 : 2.1) + Math.random() * 1.5;
    const a = Math.floor(Math.random() * 6);
    up.push({
      p: V(barge.x + (Math.random() - 0.5) * 12, 3, barge.z + (Math.random() - 0.5) * 4),
      v: V((Math.random() - 0.5) * 15, 40 + Math.random() * 11, (Math.random() - 0.5) * 9),
      t: 1.35 + Math.random() * 0.2,
      kind: [0, 1, 2, 0, 3, 1, 0, 2][shots++ % 8],
      a: SHELLS[a],
      b: SHELLS[(a + 2 + Math.floor(Math.random() * 3)) % 6],
    });
  }
  for (let n = up.length; n--;) {
    const s = up[n];
    s.t -= dt;
    s.v.y -= 15 * dt;
    s.p.addScaledVector(s.v, dt);
    w.sparks.emit(s.p.x, s.p.y, s.p.z, (Math.random() - 0.5) * 1.5, -4, (Math.random() - 0.5) * 1.5, SHELLS[1], 0.5, 2.6, 2);
    if (s.t > 0) continue;
    up.splice(n, 1);
    bloom(s);
    if (d < 330) snd.shell(d / 340);
  }
};
