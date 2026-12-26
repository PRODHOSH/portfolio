import { Raycaster, type ShaderMaterial } from 'three';
import { type Island, heightAt, toWorld } from '../world/islands';
import { V, play, post, q, r, rig, small, ui, w } from './state';

/** The picture itself: its size, how sharp it is, and where the camera stands when it is not following the plane. */
const ray = new Raycaster();
/**
 * Pixels drawn per screen pixel. An ordinary screen gets one and a half, so the ink lines have clean edges there as well;
 * quality.ts takes it back on machines that cannot keep up.
 */
export let dpr = small ? Math.min(devicePixelRatio, 1.6) : Math.min(Math.max(devicePixelRatio, 1.5), 2);

/** Stand the camera at one stop of an island, clear of roofs and of the card. */
export const frameStop = (i: Island, n: number) => {
  const s = w.towns[i.id].stops[Math.min(n, w.towns[i.id].stops.length - 1)],
    [cx, cz] = toWorld(i, s.cam[0], s.cam[2]),
    [lx, lz] = toWorld(i, s.look[0], s.look[2]);
  const up = innerWidth <= 760 && innerHeight > innerWidth,
    k = up ? (s.near ? 1.08 : 1.75) : innerWidth / innerHeight > 1.45 ? 1.12 : 1.4,
    look = V(lx, s.look[1], lz),
    cam = V(cx, s.cam[1], cz).sub(look).multiplyScalar(k).add(look);
  cam.y = Math.max(cam.y, heightAt(cam.x, cam.z) + 1.6);
  // step past any roof or pole in the way
  for (let j = 0; j < 4; j++) {
    const D = look.clone().sub(cam),
      d = D.length();
    D.divideScalar(d);
    ray.set(cam, D);
    ray.near = 0;
    ray.far = d * 0.45;
    const hit = ray.intersectObjects(w.blocks, false)[0];
    if (!hit) break;
    cam.addScaledVector(D, hit.distance + 1.5);
  }
  rig.shot = { cam, look };
  rig.ly = rig.lp = 0;
  const cw = q('#card').offsetWidth || Math.min(480, innerWidth * 0.4);
  rig.shift = up ? 0 : (cw + 28) / 2 / innerWidth;
  rig.lift = up ? 0.29 : 0;
};

export const titleShot = () => {
  const up = innerHeight > innerWidth;
  rig.shot = up
    ? { cam: V(10, 22, -70), look: V(-60, 112, -330) } /* tilted up, so the sun, the wave and Fuji all sit below the buttons */
    : { cam: V(26, 30, -84), look: V(-62, 47, -300) };
};

export const resize = () => {
  const W = innerWidth,
    H = innerHeight;
  if (!W || !H) return;
  r.setPixelRatio(dpr);
  r.setSize(W, H, false);
  post.size(W, H, dpr);
  play.space?.dpr(dpr);
  (w.sparks.pts.material as ShaderMaterial).uniforms.h.value = H * dpr * 0.55;
  rig.portrait = H > W;
  if (play.mode === 'title') titleShot();
  else if (play.mode === 'explore' && ui.island) frameStop(ui.island, ui.n);
};

export const setDpr = (v: number) => {
  if (v === dpr) return;
  dpr = v;
  resize();
};
