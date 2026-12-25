import { Raycaster, type ShaderMaterial, Vector3 } from 'three';
import { save } from '../play/save';
import { ISLANDS, type Island, byId, heightAt } from '../world/islands';
import { U, mood } from '../world/time';
import { draw } from './loop';
import { firework } from './party';
import { resize } from './stage';
import { V, plane, play, post, r, rig, sim, w } from './state';

/**
 * Taking a picture. Hokusai drew thirty-six views of Mount Fuji, always with the mountain somewhere behind the life in
 * front of it. This does the same with the visitor's own plane: wherever they are, the camera walks round until the
 * plane has Fuji behind it, and uses a long lens so the mountain stands as large as it does in the prints.
 */
export type View = {
  picture: HTMLCanvasElement;
  /** Where it was taken: an island, or null for open water and for space. */
  island: Island | null;
  title: [string, string];
  when: string;
  /** All ten stamps: the special print. */
  full: boolean;
};
const PEAK = V(byId.experience.x, 104, byId.experience.z - 40),
  TALL = 158,
  /** Side of the square picture, and how much bolder than on screen its lines are. */
  SIDE = 1000,
  BOLD = 1.7,
  ray = new Raycaster();
/** An island's name in the middle of a sentence. */
const called = (i: Island) => (/^(Lantern|Maker|Mount|Last)/.test(i.place) ? i.place : `the ${i.place.replace(/^Home/, 'home')}`);

const clear = (from: Vector3, to: Vector3, far = 1) => {
  const D = to.clone().sub(from),
    d = D.length();
  ray.set(from, D.divideScalar(d));
  ray.near = 0;
  ray.far = d * far;
  for (const k of [0.25, 0.5, 0.75])
    if (heightAt(from.x + D.x * d * k * far, from.z + D.z * d * k * far) > from.y + D.y * d * k * far) return false;
  return !ray.intersectObjects(w.blocks, false).length;
};

/** Stand so that the plane is in front of the mountain with nothing in the way. */
function stand() {
  const P = plane.g.position.clone(),
    cam = rig.cam;
  P.y += 1.2;
  const gap = Math.max(150, Math.hypot(PEAK.x - P.x, PEAK.z - P.z)),
    // the mountain fills a bit more than half the height, whatever the distance
    fov = Math.min(56, Math.max(17, (2 * Math.atan(TALL / 0.6 / 2 / gap) * 180) / Math.PI)),
    dist = 11.5 / Math.tan((fov * Math.PI) / 360),
    to = Math.atan2(PEAK.x - P.x, PEAK.z - P.z);
  let best = V(0, 0, 0),
    top = -1;
  for (const far of [1, 0.72])
    for (const a of [0.02, -0.06, 0.1, -0.16, 0.22, -0.3, 0.4, -0.5]) {
      const d = dist * far,
        c = V(P.x - Math.sin(to + a) * d, P.y + (sim.ground ? 2.6 : 0.6), P.z - Math.cos(to + a) * d);
      c.y = Math.max(c.y, Math.max(0, heightAt(c.x, c.z)) + 2.2);
      const score = (clear(c, P, 0.86) ? 4 : 0) + (clear(c, PEAK, 0.8) ? 2 : 0) + far - Math.abs(a);
      if (score > top) {
        top = score;
        best = c;
      }
    }
  cam.position.copy(best);
  cam.fov = fov;
  // plane low in the frame, sky and summit above it
  const lift = Math.tan((fov * Math.PI) / 360) * best.distanceTo(P);
  cam.lookAt(P.x, P.y + lift * 0.42, P.z);
}

export function capture(): View {
  const { cam } = rig,
    space = !!play.space?.on,
    was = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, aspect: cam.aspect },
    u = post.mat.uniforms,
    full = Object.keys(save.stamps).length === ISLANDS.length,
    near = sim.nearest(),
    island = !space && near.d < 55 ? near.island : null;
  cam.clearViewOffset();
  if (!space) {
    stand();
    if (full) {
      // the special print has fireworks in it
      const P = plane.g.position,
        d = V(PEAK.x - P.x, 0, PEAK.z - P.z).normalize();
      for (const [a, b, c] of [
        [-15, 34, 60],
        [13, 42, 80],
        [2, 56, 110],
      ])
        firework(V(P.x + d.x * c - d.z * a, P.y + b, P.z + d.z * c + d.x * a));
      w.sparks.update(0.42);
    }
  }
  cam.aspect = 1;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  // sparks are sized for the everyday lens; a long one makes them bigger, but not into balloons
  (w.sparks.pts.material as ShaderMaterial).uniforms.h.value =
    SIDE * 0.55 * Math.sqrt(0.554 / Math.tan((cam.fov * Math.PI) / 360));
  if (!space) w.update(play.time, 0, cam, sim.pos, sim.yaw, !sim.ground, plane.g.position);
  const [speed, glass] = [u.speed.value, u.glass.value];
  u.speed.value = u.glass.value = 0;
  r.setPixelRatio(1);
  r.setSize(SIDE, SIDE, false);
  post.size(SIDE / BOLD, SIDE / BOLD, BOLD);
  draw();
  const picture = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
  picture.getContext('2d')!.drawImage(r.domElement, 0, 0); // straight after drawing, or the browser has already cleared it
  u.speed.value = speed;
  u.glass.value = glass;
  cam.position.copy(was.p);
  cam.quaternion.copy(was.q);
  cam.fov = was.fov;
  cam.aspect = was.aspect;
  cam.updateProjectionMatrix();
  resize();
  const from = !island ? 'the open sea' : island.id === 'experience' ? 'its own foot' : called(island),
    sky =
      U.uSnow.value > 0.5
        ? 'In the snow'
        : U.uRain.value > 0.5
          ? 'In the rain'
          : mood === 'sunset'
            ? 'At sunset'
            : mood === 'night'
              ? 'At night'
              : 'By day';
  return {
    picture,
    island,
    title: space ? ['Mount Fuji', 'is down there somewhere'] : ['Mount Fuji', `from ${from}`],
    when: `${space ? 'From space' : sky}, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    full,
  };
}
