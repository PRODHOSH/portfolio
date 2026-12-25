import gsap from 'gsap';
import { damp } from '../core/math';
import { heightAt } from '../world/islands';
import { type MoodName, U, mood, setMood } from '../world/time';
import { confetti } from './party';
import { V, body, plane, play, post, rig, sim, snd, ui, w } from './state';

/** Showers, lightning, snow and the time of day: showers pass through on their own, and the button overrides them. */
export const sky = { on: false, next: 170, hold: 0, bolt: 9, thunder: 0, far: 0, sleigh: false };
export const setRain = (v: boolean) => {
  sky.on = v;
  sky.bolt = 6 + Math.random() * 5;
  gsap.killTweensOf(U.uRain);
  gsap.to(U.uRain, { value: v ? 1 : 0, duration: v ? 5 : 7, ease: 'sine.inOut' });
  ui.weather(v);
};

export const dress = (v: boolean) => {
  w.dress(v);
  plane.dress(v);
  snd.jingle = v;
  body.classList.toggle('xmas', v);
  ui.season(v);
};

const camV = V(0, 0, 0),
  camP = V(0, 0, 0);

export const weatherStep = (dt: number) => {
  const c = rig.cam.position;
  camP.subVectors(c, camP).divideScalar(Math.max(dt, 1e-3));
  if (camP.length() > 130) camP.set(0, 0, 0);
  camV.lerp(camP, damp(8, dt));
  camP.copy(c);
  U.uCamV.value.copy(camV);
  const wet = U.uRain.value * (1 - U.uSnow.value);
  post.mat.uniforms.glass.value = rig.calm ? 0 : wet * (play.mode === 'explore' ? 0.5 : 1);
  if (play.mode === 'title') return;
  if (sky.hold <= 0 && (sky.next -= dt) < 0) {
    setRain(!sky.on);
    sky.next = sky.on ? 48 : 210 + Math.random() * 90;
  }
  if (wet > 0.75 && (sky.bolt -= dt) < 0) {
    sky.bolt = 13 + Math.random() * 14;
    sky.far = Math.random();
    sky.thunder = 0.5 + sky.far * 2;
    if (!rig.calm) {
      rig.cam.getWorldDirection(camP);
      U.uBoltA.value = Math.atan2(camP.x, camP.z) + (Math.random() - 0.5) * 0.9;
      U.uBolt.value = 1;
      camP.copy(c);
    }
  }
  if (sky.thunder > 0 && (sky.thunder -= dt) <= 0) snd.thunder(sky.far);
  if (wet > 0.4) {
    const n = Math.random() < dt * 90 ? 2 : 0;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        d = 4 + Math.random() * 24,
        x = c.x + Math.sin(a) * d + camV.x * 0.4,
        z = c.z + Math.cos(a) * d + camV.z * 0.4,
        h = Math.max(0, heightAt(x, z));
      if (c.y - h < 34)
        for (let k = 0; k < 3; k++)
          w.sparks.emit(
            x,
            h + 0.08,
            z,
            (Math.random() - 0.5) * 3,
            2 + Math.random() * 2,
            (Math.random() - 0.5) * 3,
            [0.82, 0.9, 0.94],
            0.28,
            0.13,
            16,
          );
    }
  }
  if (U.uSnow.value > 0.5 && w.sleigh.near && !sim.ground && !sky.sleigh) {
    sky.sleigh = true;
    ui.ticket('You caught the sleigh', 'Nobody will believe you');
    snd.win();
    confetti(w.sleigh.g.position);
  }
};

/** The hours move on by themselves until somebody picks one. */
export const hours = { since: 0, held: false };
export const setTime = (m: MoodName) => {
  setMood(m);
  hours.since = 0;
  ui.clock(m);
};

const ORDER: MoodName[] = ['day', 'sunset', 'night'];
export const nextTime = () => setTime(ORDER[(ORDER.indexOf(mood) + 1) % 3]);
