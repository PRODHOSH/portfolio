import { BufferAttribute, BufferGeometry, DataTexture, HalfFloatType, LinearFilter, Mesh, RedFormat, type Material } from 'three';
import { land, sea, type Ground, type Job } from './bake';
import { ISLANDS, VOLCANO } from './islands';

/** Hand jobs to a worker and get the answers back in order. Where workers are not allowed, do the sums here instead. */
function helper() {
  let w: Worker | null = null;
  const wait: { job: Job; ok: (v: never) => void }[] = [],
    here = (j: Job) => ('sea' in j ? sea(j.sea) : land(j.land)) as never;
  const giveUp = () => {
    w?.terminate();
    w = null;
    for (const q of wait.splice(0)) q.ok(here(q.job));
  };
  try {
    w = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e) => wait.shift()?.ok(e.data as never);
    w.onerror = w.onmessageerror = giveUp;
  } catch {
    w = null;
  }
  return {
    ask: <T>(job: Job) =>
      new Promise<T>((ok) => {
        if (!w) return ok(here(job));
        wait.push({ job, ok: ok as (v: never) => void });
        w.postMessage(job);
      }),
    done: () => w?.terminate(),
  };
}

function mesh(g: Ground, mat: Material) {
  const b = new BufferGeometry(),
    m = g.pos.length / 3,
    nothing = new BufferAttribute(new Float32Array(m), 1);
  b.setAttribute('position', new BufferAttribute(g.pos, 3));
  b.setAttribute('normal', new BufferAttribute(g.nor, 3));
  b.setAttribute('color', new BufferAttribute(g.col, 3));
  for (const n of ['aId', 'aGlow', 'aSway']) b.setAttribute(n, nothing);
  b.setIndex(new BufferAttribute(m < 65536 ? new Uint16Array(g.idx) : g.idx, 1));
  return new Mesh(b, mat);
}

/** Start on the ground and the sea floor. Both are ready some time later; the towns can be built meanwhile. */
export function bake(mat: Material, n: number) {
  const a = helper(),
    b = helper(),
    islands = ISLANDS.map(async (i, k) => {
      const M = mesh(await a.ask<Ground>({ land: k }), mat);
      M.position.set(i.x, 0, i.z);
      M.rotation.y = i.rot;
      M.receiveShadow = M.castShadow = true;
      return M;
    }),
    volcano = a.ask<Ground>({ land: ISLANDS.length }).then((g) => {
      const M = mesh(g, mat);
      M.position.set(VOLCANO.x, 0, VOLCANO.z);
      return M;
    }),
    depth = b.ask<Uint16Array<ArrayBuffer>>({ sea: n }).then((d) => {
      b.done();
      const t = new DataTexture(d, n, n, RedFormat, HalfFloatType);
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      return t;
    }),
    ground = Promise.all([...islands, volcano]).then((g) => {
      a.done();
      return g;
    });
  return { ground, depth };
}
