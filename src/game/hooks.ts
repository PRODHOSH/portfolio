import { persist, save } from '../play/save';
import type { MoodName } from '../world/time';
import { hidePage, showPage } from '../ui/view';
import { livery } from '../flight/livery';
import { paintOf } from '../play/paint';
import { throwIn, thrown } from './bottles';
import { toSpace, toTrial } from './orbit';
import { frameStop, resize } from './stage';
import { inp, play, rig, say, sim, snd, ui, w } from './state';
import { seen } from '../visits';
import { begin, fly, leave, lineUp, openNow } from './travel';
import { dress, hours, nextTime, setRain, setTime, sky } from './weather';

/** Swap between the game and the plain page. */
const plain = (on: boolean) => {
  if (on) showPage();
  else hidePage();
  snd.hush(on);
  scrollTo(0, 0);
  if (!on) resize();
};

/** Put on the chosen paint, and fly the chosen flag. */
export const dressed = () => {
  const p = paintOf(save.paint);
  livery.set(p.body, p.trim);
  play.trip?.ground?.redo();
};

/** Honk. On the islands people wave back, and the octopus has an opinion. */
let honked = -9;
export const horn = () => {
  if (play.mode === 'title' || play.time - honked < 0.5) return;
  honked = play.time;
  const T = play.space?.on ? play.trip! : null;
  snd.horn(T?.trial ? (T.trial.def.vehicle === 'sub' ? 'sub' : T.trial.machine ? 'car' : 'ship') : T ? 'ship' : 'plane');
  if (T) return T.honk();
  w.crowd.cheer(sim.pos, 120);
  if (Math.hypot(sim.pos.x - w.octo.pos.x, sim.pos.z - w.octo.pos.z) < 170) {
    w.octo.squirt = 1.4;
    setTimeout(() => snd.splash(0.5), 250);
  }
};

/** Take a picture and print it. The print room is a file of its own, fetched the first time. */
let printing = false;
export const snap = async () => {
  if (play.mode === 'title' || play.busy || printing || ui.modal) return;
  printing = true;
  play.offer = 0;
  try {
    snd.tick();
    const [{ capture }, { develops }] = await Promise.all([import('./photo'), import('../ui/postcard')]);
    const v = capture();
    ui.dialog('photo');
    await develops(v, snd);
    seen('take_picture', { island: v.island?.id ?? 'sea' });
  } catch (e) {
    console.warn(e);
    say('The camera did not work this time');
  }
  printing = false;
};

/** What the buttons in the interface do. */
export const hooks = {
  begin,
  plain,
  fly,
  open: openNow,
  snap: () => void snap(),
  home: () => play.trip?.back(),
  cool: () => play.trip?.cool(),
  space: () => toSpace(),
  play: toTrial,
  dressed,
  left: (place: string, text: string, name: string) => {
    if (place === 'sea') {
      throwIn(text, name);
      thrown(place);
    } else void play.trip?.letters();
  },
  goal: (id: string) => {
    if (play.space?.on && play.trip!.mode === 'space') {
      play.space.goal = play.space.get(id);
      snd.tap();
    }
  },
  leave: () => leave(),
  takeoff: () => {
    leave();
    lineUp(() => {
      play.hintLock = 0;
    });
  },
  time: (m?: string) => {
    if (m) setTime(m as MoodName);
    else nextTime();
    hours.held = true;
  },
  sound: (v: boolean) => {
    snd.toggle(v);
    if (v) snd.start();
  },
  music: (v: boolean) => snd.music(v),
  calm: (v: boolean) => (rig.calm = v),
  invert: (v: boolean) => (inp.invert = v),
  rain: (v: boolean) => {
    sky.hold = 1e9;
    setRain(v);
  },
  xmas: (v: boolean) => {
    save.xmas = v;
    persist();
    dress(v);
  },
  sfx: snd,
  stop: frameStop,
};
