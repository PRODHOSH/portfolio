import type { Scene } from 'three';
import { fresh } from '../play/paint';
import { save, persist } from '../play/save';
import type { TrialId } from '../play/trials';
import { byId } from '../world/islands';
import { U, mood, setMood } from '../world/time';
import { seen } from './encounters';
import { pose } from './loop';
import { dpr } from './stage';
import { fire, inp, jump, plane, play, post, r, ribbons, rig, say, sim, small, snd, touch, trouble, ui, w } from './state';
import { begin, leave } from './travel';
import { setRain, sky } from './weather';

/** The way off the world and back. Everything about space is loaded only when somebody heads up there. */
let pending: Promise<void> | null = null;

/** Any trip through the sky: off this world, or back onto it. */
export const zoom = (f: () => void, up = 0.6) => {
  if (play.busy) return;
  play.busy = true;
  snd.jump();
  jump.start(() => {
    play.busy = false;
    f();
  }, up);
};

export const loadSpace = () =>
  (pending ??= Promise.all([import('../space/space'), import('../space/voyage')])
    .then(async ([m, v]) => {
      const s = new m.Space(r, small, w.mat);
      await s.prepare();
      s.dpr(dpr);
      play.trip = new v.Voyage({
        r,
        ink: w.mat,
        space: s,
        sim,
        rig,
        plane,
        sparks: w.sparks,
        snd,
        ui,
        inp,
        jump,
        fire,
        trouble,
        touch,
        small,
        warm: (s: Scene) => post.warm(s, rig.cam).catch(() => {}),
        move,
        pose,
        seen,
        home: () => goHome(),
        earned,
      });
      await post.warm(s.scene, rig.cam);
      play.space = s;
    })
    .catch((e) => {
      console.warn(e);
      pending = null;
    }));

export const move = (to: Scene) => to.add(plane.g, w.sparks.pts, jump.spikes.mesh, ...ribbons.map((x) => x.mesh));

export const startSpace = () => {
  if (!play.space || play.space.on) return;
  play.launch = 0;
  sim.loose = false;
  play.busy = false;
  sim.frozen = false;
  if (sky.on) setRain(false);
  play.space.enter(sim);
  move(play.space.scene);
  rig.shot = null;
  rig.free = true;
  rig.cam.near = 0.8;
  rig.cam.far = 24000;
  rig.shake = 0;
  rig.cut(sim);
  ui.space(true, play.space.spots);
  ui.hint('');
  snd.space(true);
  trouble.douse();
  play.trip!.enter();
  setTimeout(
    () => {
      if (play.space?.on && play.trip!.mode === 'space' && !trouble.fire)
        ui.banner({ title: 'Space', place: 'You flew off the top of the map' });
    },
    rig.calm ? 0 : 1500,
  );
  setTimeout(() => {
    if (play.space?.on && play.trip!.mode === 'space') seen('space');
  }, 5600);
};

export const endSpace = () => {
  if (!play.space?.on) return;
  play.trip!.quit();
  play.space.leave();
  move(w.scene);
  rig.free = false;
  rig.cam.near = 0.5;
  rig.cam.far = 4200;
  U.uFog.value = 1;
  ui.space(false);
  snd.space(false);
  play.flashFor = 0;
  setMood(mood, true);
};

/** Say so when something you did opened a new tin of paint. */
export const earned = () => {
  const n = fresh(save);
  if (!n.length) return;
  persist();
  snd.found();
  ui.ticket(
    n.length > 1 ? `${n.length} new paint jobs` : n[0].name,
    n.length > 1 ? 'Waiting in the menu' : 'New paint, waiting in the menu',
  );
};

/** Straight to a challenge from anywhere, without flying there first. */
export const toTrial = (id: TrialId) => {
  if (play.busy) return;
  if (play.space?.on) return void play.trip!.startTrial(id);
  if (play.mode === 'title') begin();
  if (play.mode === 'explore') leave();
  play.busy = true;
  say('Getting it ready');
  void loadSpace()
    .then(() => play.trip?.challenges())
    .then((make) => {
      play.busy = false;
      if (!play.space || !make) throw new Error('offline');
      zoom(() => {
        startSpace();
        play.trip!.begin(id, make);
      }, 0.8);
    })
    .catch(() => {
      play.busy = false;
      say('That did not load. Check your connection and try again');
    });
};

/** Home again: fall out of the sky towards the airfield. */
export const goHome = () => {
  if (!play.space?.on || play.busy || jump.half) return;
  const back = () => {
    endSpace();
    const a = byId.about;
    sim.drop(a.x + 150, 172, a.z + 330, Math.atan2(-150, -330));
    rig.cut(sim);
    play.air = 30;
    w.sparks.burst(sim.pos, 60, 16, [1, 0.95, 0.85], 0.9, 1.2, 2);
    say('Back in the air, and back to a biplane. The airfield is straight ahead');
  };
  snd.reentry();
  jump.start(back, 0.6);
};

export const toSpace = () => {
  if (play.busy || play.space?.on) return;
  if (play.mode === 'title') begin();
  if (play.mode === 'explore') leave();
  play.busy = true;
  void loadSpace().then(() => {
    play.busy = false;
    if (play.space) zoom(startSpace, 0.8);
    else {
      say('Space did not load. Check your connection and try again');
    }
  });
};
