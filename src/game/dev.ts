import { PLATEAU } from '../world/islands';
import { U, setMood } from '../world/time';
import { near } from './encounters';
import { draw, step } from './loop';
import { endSpace, goHome, loadSpace, startSpace } from './orbit';
import { dpr } from './stage';
import { V, fire, inp, jump, play, post, r, rig, sim, snd, trouble, ui, w } from './state';
import { begin, explore, fly, leave, openNow } from './travel';
import { dress, setRain, sky } from './weather';

/** A handle on the running game for testing in the console. Never part of the published site. */
export function expose() {
  Object.assign(window, {
    G: {
      w,
      sim,
      rig,
      post,
      ui,
      step,
      draw,
      setMood,
      begin,
      fly,
      openNow,
      explore,
      leave,
      setRain,
      dress,
      sky,
      U,
      snd,
      inp,
      near,
      r,
      get space() {
        return play.space;
      },
      get trip() {
        return play.trip;
      },
      jump,
      fire,
      trouble,
      loadSpace,
      startSpace,
      goHome,
      endSpace,
      get state() {
        return play.mode;
      },
      get dpr() {
        return dpr;
      },
      PLATEAU,
      shot(a: number, b: number, c: number, d: number, e: number, f: number) {
        rig.shot = { cam: V(a, b, c), look: V(d, e, f) };
        rig.pos.copy(rig.shot.cam);
        rig.look.copy(rig.shot.look);
        w.shadowR = 48;
      },
    },
  });
}
