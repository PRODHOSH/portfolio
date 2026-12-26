import gsap from 'gsap';
import { clamp, wrap } from '../core/math';
import { axisYaw } from '../flight/sim';
import { persist, save } from '../play/save';
import { ISLANDS, type Island, RUN, byId, toLocal, toWorld } from '../world/islands';
import { U } from '../world/time';
import { near } from './encounters';
import { earned, endSpace, zoom } from './orbit';
import { confetti, festival } from './party';
import { body, cv, play, q, rig, sim, snd, ui, w } from './state';
import { seen } from '../visits';

// Getting from place to place: taking off, being flown somewhere, opening an island and leaving it again.

/** The paper hole the world shows through. It opens wider when the game begins. */
const sun = { v: 0 };
export const openSun = (duration: number, ease = 'power1.out') => {
  gsap.killTweensOf(sun);
  gsap.to(sun, {
    v: 160,
    duration,
    ease,
    onUpdate: () => cv.style.setProperty('--sun', sun.v + '%'),
    onComplete: () => {
      cv.style.clipPath = 'none';
    },
  });
};

export const nextTarget = () => {
  if (!save.stamps[play.target.id]) return;
  play.chosen = false;
  if (!save.stamps.work && here()?.id !== 'work') {
    play.target = byId.work;
    return;
  }
  let best: Island | null = null,
    d = 1e9;
  for (const i of ISLANDS) {
    if (save.stamps[i.id] || i === here()) continue;
    const k = Math.hypot(i.x - sim.pos.x, i.z - sim.pos.z);
    if (k < d) {
      d = k;
      best = i;
    }
  }
  play.target = best ?? ISLANDS[0];
};

/** The island we are parked on, if any. */
export const here = () => {
  const n = sim.nearest();
  return sim.ground && n.d < 0 ? n.island : null;
};

export const wipe = (f: () => void) => {
  if (play.busy) return;
  play.busy = true;
  snd.whoosh();
  q('#wipe').style.background = U.uNight.value > 0.5 ? '#151c3d' : '#eef3f1';
  ui.wipe(() => {
    f();
    setTimeout(() => (play.busy = false), 200);
  });
};

export const place = (i: Island) => {
  if (play.space?.on) endSpace();
  near.oct = 0;
  sim.park(i);
  sim.frozen = false;
  rig.shot = null;
  rig.cut(sim);
};

/** Turn the plane so there is runway ahead, then carry on. */
export const lineUp = (then: () => void) => {
  const i = sim.runwayAt();
  if (!i || !sim.ground) {
    if (!sim.ground) return then();
    return wipe(() => {
      place(sim.nearest().island);
      then();
    });
  }
  const [lx] = toLocal(i, sim.pos.x, sim.pos.z),
    dir = lx > 0 ? -1 : 1,
    want = axisYaw(i) + (dir < 0 ? Math.PI : 0),
    off = wrap(want - sim.yaw),
    facing = Math.abs(off) < 0.25;
  if (facing || (Math.abs(wrap(off + Math.PI)) < 0.25 && sim.ahead() > 78)) return then();
  play.busy = true;
  sim.frozen = true;
  const [tx, tz] = toWorld(i, clamp(lx, -RUN.hl + 8, RUN.hl - 8), i.rz);
  gsap.to(sim, { yaw: sim.yaw + off, duration: 1.5, ease: 'power2.inOut' });
  gsap.to(sim.pos, {
    x: tx,
    z: tz,
    duration: 1.5,
    ease: 'power2.inOut',
    onComplete: () => {
      sim.frozen = false;
      play.busy = false;
      then();
    },
  });
};

export const explore = (i: Island, n = 0) => {
  if (play.mode === 'explore' && ui.island === i) return;
  rig.ly = rig.lp = 0;
  rig.zoom = 1;
  play.mode = 'explore';
  sim.frozen = true;
  if (!sim.auto?.touched) sim.auto = null;
  ui.hint('');
  ui.open(i, n);
  seen('open_island', { island: i.id });
  w.shadowR = 48;
  history.replaceState(null, '', '#' + i.id);
  if (!save.stamps[i.id])
    setTimeout(() => {
      if (
        ui.island === i &&
        ui.stamp(i, () => {
          rig.shake = 1;
          w.crowd.cheer(sim.pos, 200);
          snd.cheer();
          confetti(rig.shot?.look ?? sim.pos);
        })
      ) {
        nextTarget();
        setTimeout(earned, 3400);
        if (Object.keys(save.stamps).length === ISLANDS.length) setTimeout(festival, 2400);
      }
    }, 900);
};

export const leave = () => {
  if (play.mode !== 'explore') return;
  ui.close();
  play.mode = 'fly';
  sim.frozen = false;
  if (sim.auto?.touched) sim.halt();
  rig.shot = null;
  rig.shift = rig.lift = 0;
  rig.ly = rig.lp = 0;
  w.shadowR = 95;
  play.landed = 0;
  // offer a picture once when there is something to remember, and again when the stamp book is full
  const n = Object.keys(save.stamps).length;
  if (n === ISLANDS.length && !save.last) {
    save.last = true;
    persist();
    [play.offer, play.offered] = [22, 'You have seen all ten islands'];
  } else if (n >= 2 && !save.shots) [play.offer, play.offered] = [12, 'Something to remember this by?'];
  sim.flown = false;
  nextTarget();
  history.replaceState(null, '', location.pathname + location.search);
};

export const fly = (i: Island) => {
  if (play.busy || play.mode === 'title') return;
  if (play.space?.on) return openNow(i);
  play.target = i;
  play.chosen = true;
  if (here() === i) return explore(i);
  if (play.mode === 'explore') leave();
  play.target = i;
  play.chosen = true;
  lineUp(() => {
    sim.goTo(i);
    play.idle = 0;
  });
};

export const openNow = (i: Island) => {
  if (play.busy) return;
  if (play.mode === 'title') begin();
  if (play.mode === 'explore') leave();
  (play.space?.on ? zoom : wipe)(() => {
    place(i);
    play.target = i;
    explore(i);
    if (rig.shot) {
      rig.pos.copy(rig.shot.cam);
      rig.look.copy(rig.shot.look);
    }
  });
};

export const begin = () => {
  if (play.mode !== 'title') return;
  play.mode = 'fly';
  seen('start_flying');
  body.classList.add('playing');
  snd.start();
  ui.hud(true);
  rig.shot = null;
  rig.orbitIn(sim);
  snd.win();
  play.hintLock = 1.6;
  openSun(0.5);
  setTimeout(() => (q('#begin') as HTMLButtonElement).blur(), 0);
};
