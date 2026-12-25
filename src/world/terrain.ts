import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  RedFormat,
  type Material,
} from 'three';
import { clamp, noise, smooth } from '../core/math';
import { heightAt, heightLocal, RUN, VOLCANO, volcanoHeight, type Island } from './islands';

export const MAP = { size: 2200, n: 880, cx: -60, cz: -90 };

function grid(
  half: number,
  step: number,
  h: (x: number, z: number) => number,
  tint: (x: number, z: number, y: number) => [number, number, number],
) {
  const n = Math.ceil((half * 2) / step) + 1,
    idx = new Int32Array(n * n).fill(-1),
    pos: number[] = [],
    col: number[] = [],
    ind: number[] = [],
    H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = h(-half + i * step, -half + j * step);
  const v = (i: number, j: number) => {
    const k = j * n + i;
    if (idx[k] >= 0) return idx[k];
    const x = -half + i * step,
      z = -half + j * step;
    idx[k] = pos.length / 3;
    pos.push(x, H[k], z);
    col.push(...tint(x, z, H[k]));
    return idx[k];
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
  const g = new BufferGeometry(),
    m = pos.length / 3;
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('aId', new BufferAttribute(new Float32Array(m), 1));
  g.setAttribute('aGlow', new BufferAttribute(new Float32Array(m), 1));
  g.setAttribute('aSway', new BufferAttribute(new Float32Array(m), 1));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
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
export function islandTerrain(i: Island, mat: Material) {
  const step = i.snow ? 2.6 : 1.7;
  const mesh = new Mesh(
    grid(
      Math.max(i.r * 1.24, RUN.hl + 34) + 6,
      step,
      (x, z) => heightLocal(i, x, z),
      (x, z) => [i.grass ?? 0, (i.snow ?? 0) / 200, pathMask(i, x, z)],
    ),
    mat,
  );
  mesh.position.set(i.x, 0, i.z);
  mesh.rotation.y = i.rot;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
export function volcanoTerrain(mat: Material) {
  const mesh = new Mesh(
    grid(
      165,
      3,
      (x, z) => volcanoHeight(x + VOLCANO.x, z + VOLCANO.z),
      () => [0.9, 0, 0],
    ),
    mat,
  );
  mesh.position.set(VOLCANO.x, 0, VOLCANO.z);
  return mesh;
}
/** Sea depth baked once, so the water can draw foam rings that follow every coastline. */
export function depthMap() {
  const { n, size, cx, cz } = MAP,
    d = new Uint16Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      d[j * n + i] = DataUtils.toHalfFloat(heightAt(cx + ((i + 0.5) / n - 0.5) * size, cz + ((j + 0.5) / n - 0.5) * size));
  const t = new DataTexture(d, n, n, RedFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
