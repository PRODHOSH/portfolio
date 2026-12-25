import type { TrialId } from '../../play/trials';
import { trialOf } from '../../play/trials';
import { mars, moon, saturn, titan, uranus } from './races';
import { callisto, ganymede, io, mercury, pluto } from './roam';
import { jupiter, neptune, venus } from './scoop';
import { europa } from './sea';
import type { Env, Trial } from './trial';

/** Every challenge, by the world it happens on. */
const MAKE: Record<TrialId, (d: NonNullable<ReturnType<typeof trialOf>>, e: Env) => Trial> = {
  mercury,
  venus,
  moon,
  mars,
  io,
  europa,
  ganymede,
  callisto,
  titan,
  pluto,
  jupiter,
  saturn,
  uranus,
  neptune,
};
export const make = (id: TrialId, e: Env) => MAKE[id](trialOf(id)!, e);
