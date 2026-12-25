import { clamp, noise, smooth } from '../core/math';
import { ISLANDS, RUN, VOLCANO, heightAt, heightLocal, volcanoHeight, type Island } from './islands';

/**
 * The slow arithmetic behind the world: the shape of every island and the depth of the sea. Nothing here touches the
 * page or the graphics card, so it runs in workers (bake.worker.ts) while the main thread stays free to answer taps.
 */
export type Ground = { pos: Float32Array; nor: Float32Array; col: Float32Array; idx: Uint32Array };
export type Job = { land: number } | { sea: number };
/** The square of sea the depth map covers. */
export const MAP = { size: 2200, cx: -60, cz: -90 };

function grid(
  half: number,
  step: number,
  h: (x: number, z: number) => number,
  tint: (x: number, z: number) => [number, number, number],
): Ground {
  const n = Math.ceil((half * 2) / step) + 1,
    seat = new Int32Array(n * n).fill(-1),
    pos: number[] = [],
    col: number[] = [],
    ind: number[] = [],
    H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = h(-half + i * step, -half + j * step);
  const v = (i: number, j: number) => {
    const k = j * n + i;
    if (seat[k] >= 0) return seat[k];
    const x = -half + i * step,
      z = -half + j * step;
    seat[k] = pos.length / 3;
    pos.push(x, H[k], z);
    col.push(...tint(x, z));
    return seat[k];
  };
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const k = j * n + i;
      if (Math.max(H[k], H[k + 1], H[k + n], H[k + n + 1]) < -5) continue;
      const a = v(i, j),
        b = v(i + 1, j),
        c = v(i, j + 1),
        d = v(i + 1, j + 1);
      if (Math.abs(H[k] - H[k + n + 1]) < Math.abs(H[k + 1] - H[k + n])) ind.push(a, c, d, a, d, b);
      else ind.push(a, c, b, b, c, d);
    }
  const P = new Float32Array(pos),
    idx = new Uint32Array(ind);
  return { pos: P, nor: normals(P, idx), col: new Float32Array(col), idx };
}

/** Each corner leans the way the faces around it lean, big faces counting for more. */
function normals(P: Float32Array, idx: Uint32Array) {
  const N = new Float32Array(P.length);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3,
      b = idx[t + 1] * 3,
      c = idx[t + 2] * 3,
      ux = P[c] - P[b],
      uy = P[c + 1] - P[b + 1],
      uz = P[c + 2] - P[b + 2],
      vx = P[a] - P[b],
      vy = P[a + 1] - P[b + 1],
      vz = P[a + 2] - P[b + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      N[k] += x;
      N[k + 1] += y;
      N[k + 2] += z;
    }
  }
  for (let k = 0; k < N.length; k += 3) {
    const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1;
    N[k] /= l;
    N[k + 1] /= l;
    N[k + 2] /= l;
  }
  return N;
}

export function pathMask(i: Island, x: number, z: number) {
  let m = 0;
  for (const [ax, az, bx, bz, w] of i.paths ?? []) {
    const dx = bx - ax,
      dz = bz - az,
      t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    m = Math.max(
      m,
      1 - smooth(w * 0.75, w * 1.25, Math.hypot(x - ax - dx * t, z - az - dz * t) + (noise(x * 0.3, z * 0.3) - 0.5) * 1.6),
    );
  }
  return m;
}

/** One island, or the volcano when n is past the last one. */
export function land(n: number): Ground {
  const i = ISLANDS[n];
  if (!i)
    return grid(
      165,
      3,
      (x, z) => volcanoHeight(x + VOLCANO.x, z + VOLCANO.z),
      () => [0.9, 0, 0],
    );
  return grid(
    Math.max(i.r * 1.24, RUN.hl + 34) + 6,
    i.snow ? 2.6 : 1.7,
    (x, z) => heightLocal(i, x, z),
    (x, z) => [i.grass ?? 0, (i.snow ?? 0) / 200, pathMask(i, x, z)],
  );
}

const f32 = new Float32Array(1),
  u32 = new Uint32Array(f32.buffer);
/** A depth as a 16-bit float. Enough for the numbers here: nothing is above 65,000 and tiny ones may round to nothing. */
const half = (v: number) => {
  f32[0] = v;
  const b = u32[0],
    e = ((b >> 23) & 255) - 112;
  return ((b >> 16) & 0x8000) | (e <= 0 ? 0 : (e << 10) | ((b >> 13) & 1023));
};
/** How deep the sea is, on a square of n by n points, so the water can draw foam that follows every coast. */
export function sea(n: number) {
  const d = new Uint16Array(n * n),
    { size, cx, cz } = MAP;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      d[j * n + i] = half(heightAt(cx + ((i + 0.5) / n - 0.5) * size, cz + ((j + 0.5) / n - 0.5) * size));
  return d;
}
