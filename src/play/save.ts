import type { IslandId } from '../world/islands';
import { trialOf, type TrialId } from './trials';

/** What the visitor has done and chosen. It lives in their own browser and nowhere else. */
export type Flag = { text: string; bg: string; fg: string; mark: string };
export type Save = {
  stamps: Partial<Record<IslandId, number>>;
  secrets: string[];
  worlds?: string[];
  lands?: string[];
  /** Best score for each challenge. */
  best?: Partial<Record<TrialId, number>>;
  /** Scores that could not be sent yet. */
  owed?: TrialId[];
  paint?: string;
  /** Paint jobs already announced. */
  tins?: string[];
  flag?: Flag;
  /** A random number that means nothing outside this game, so that nobody appears twice on a leaderboard. */
  me?: string;
  name?: string;
  /** Notes this visitor left, for showing them their own while they wait for a yes. */
  mine?: { place: string; text: string; name: string; at: number }[];
  calm?: boolean;
  inv?: boolean;
  mute?: boolean;
  /** Pictures taken so far. */
  shots?: number;
  /** The picture for a full stamp book has been offered. */
  last?: boolean;
  /** Music is off until somebody asks for it. */
  tune?: boolean;
  xmas?: boolean;
};
export const save: Save = (() => {
  try {
    const s = JSON.parse(localStorage.getItem('islands') ?? 'null');
    if (s && s.stamps && typeof s.stamps === 'object' && Array.isArray(s.secrets)) {
      for (const k of ['worlds', 'lands', 'owed', 'tins', 'mine'] as const) if (s[k] && !Array.isArray(s[k])) delete s[k];
      if (s.best && typeof s.best === 'object')
        for (const k of Object.keys(s.best)) if (!trialOf(k) || !(s.best[k] >= 0 && s.best[k] < 1e7)) delete s.best[k];
      if (s.best && typeof s.best !== 'object') delete s.best;
      // the Mars race used to be the only one, and kept seconds
      if (s.run > 0 && s.run < 6000) (s.best ??= {}).mars ??= Math.round(s.run * 1000);
      delete s.run;
      for (const k of ['paint', 'me', 'name'] as const) if (s[k] && typeof s[k] !== 'string') delete s[k];
      if (s.flag && (typeof s.flag.text !== 'string' || !/^#[0-9a-f]{6}$/i.test(s.flag.bg) || !/^#[0-9a-f]{6}$/i.test(s.flag.fg)))
        delete s.flag;
      return s;
    }
  } catch {
    /* private mode or bad data: start fresh */
  }
  return { stamps: {}, secrets: [] };
})();
export const persist = () => {
  try {
    localStorage.setItem('islands', JSON.stringify(save));
  } catch {
    /* fine, it just won't be remembered */
  }
};
