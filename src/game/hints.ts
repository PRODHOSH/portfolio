import { hooks } from './hooks';
import { save } from '../play/save';
import { play, sim, touch, ui } from './state';
import { explore, here, openNow } from './travel';

/** One line of help at a time, and only when it is useful. */
const K = (k: string) => `<kbd>${k}</kbd>`;

export const hints = (dt: number, moving: boolean) => {
  play.hintLock -= dt;
  play.idle = moving ? 0 : play.idle + dt;
  if (play.flash) {
    ui.hint(play.flash);
    play.flash = '';
    play.flashFor = 3.2;
  }
  play.flashFor -= dt;
  if (play.flashFor > 0) return;
  if (play.hintLock > 0 || play.mode !== 'fly' || play.busy) return ui.hint('');
  if (play.offer > 0) {
    play.offer -= dt;
    return ui.hint(play.offered, { label: 'Take a picture', run: () => hooks.snap() });
  }
  if (sim.auto?.touched) return ui.hint('');
  if (sim.auto)
    return ui.hint(`Autopilot to ${sim.auto.island.title}.${touch ? '' : ' Steer to take over.'}`, {
      label: 'Skip',
      run: () => openNow(sim.auto?.island ?? play.target),
    });
  if (sim.ground) {
    const i = here();
    if (sim.speed < 1 && i && (i.id !== 'about' || sim.flown || Object.keys(save.stamps).length))
      return ui.hint(`${touch ? 'Push up on the left' : `Hold ${K('W')}`} to take off, or`, {
        label: 'Look around',
        run: () => explore(i),
      });
    if (sim.speed < 8) return ui.hint(touch ? 'Push up on the left side to take off' : `Hold ${K('W')} to take off`);
    if (sim.flown) return ui.hint('');
    return ui.hint(touch ? 'Keep pushing' : 'Keep holding, it lifts off by itself');
  }
  play.air += dt;
  if (sim.pos.y > 200 && !sim.auto)
    return ui.hint(save.secrets.includes('space') ? 'Keep climbing for space' : 'The air is getting thin up here');
  if (sim.capped && play.air > 10)
    return ui.hint(
      touch ? 'Let go to level off. Push up again to climb higher' : `Let go to level off. Press ${K('W')} again to climb higher`,
    );
  if (sim.assist > 0.3)
    return ui.hint(
      touch ? 'Lined up. Let go and it lands itself' : `Lined up. Let go and it lands itself, or ${K('W')} to fly on`,
    );
  if (play.air < 5)
    return ui.hint(
      touch ? 'Drag to steer. Up climbs, down dives' : `${K('A')} ${K('D')} to turn, ${K('W')} ${K('S')} to climb and dive`,
    );
  if (play.air < 10)
    return ui.hint(touch ? 'Slide the red lever for speed, press Slow to land' : `${K('Shift')} faster, ${K('Space')} slower`);
  if (play.air < 15 && !play.looked)
    return ui.hint(touch ? 'Drag the sky to look around' : 'Two fingers or a drag to look around');
  if (play.air < 21 && !Object.keys(save.stamps).length)
    return ui.hint('Follow the red arrow, or tap any island name to be flown there');
  if (play.idle > 24 && play.idle < 34)
    return ui.hint(touch ? 'The map can fly you anywhere' : `Press ${K('M')} for the map, or a number to be flown there`);
  ui.hint('');
};
