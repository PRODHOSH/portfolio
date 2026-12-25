import type { Save } from './save';
import { MEDALS, TRIALS, medal, type TrialId } from './trials';

/** Paint for the plane, the ship and everything else you drive. All of it is earned by playing. */
export type Paint = { id: string; name: string; body: string; trim: string; need: string; ok(s: Save): boolean };
const stamps = (s: Save) => Object.keys(s.stamps).length,
  done = (s: Save) => Object.keys(s.best ?? {}).length;
/** How many medals of this colour or better. */
export const medals = (s: Save, k: number) => TRIALS.filter((t) => medal(t, s.best?.[t.id]) <= k).length;
const ran = (id: TrialId) => (s: Save) => s.best?.[id] !== undefined;
export const PAINTS: Paint[] = [
  { id: 'house', name: 'House orange', body: '#e8562a', trim: '#fbf5e6', need: 'Yours from the start', ok: () => true },
  { id: 'lagoon', name: 'Lagoon', body: '#2f8f88', trim: '#fbf5e6', need: 'Collect 3 island stamps', ok: (s) => stamps(s) >= 3 },
  {
    id: 'blossom',
    name: 'Blossom',
    body: '#ef9fb0',
    trim: '#fff6ea',
    need: 'Collect 6 island stamps',
    ok: (s) => stamps(s) >= 6,
  },
  {
    id: 'airmail',
    name: 'Airmail',
    body: '#f6ecd6',
    trim: '#c43d1c',
    need: 'Collect all 10 island stamps',
    ok: (s) => stamps(s) >= 10,
  },
  {
    id: 'scout',
    name: 'Night scout',
    body: '#2c3b6e',
    trim: '#ffd27a',
    need: 'Make 6 sightings',
    ok: (s) => s.secrets.length >= 6,
  },
  { id: 'moondust', name: 'Moon dust', body: '#a7a9b8', trim: '#2b3052', need: 'Finish the Moon Grand Prix', ok: ran('moon') },
  { id: 'deep', name: 'Deep water', body: '#1b5f86', trim: '#9fe3e0', need: 'Finish the race under the ice', ok: ran('europa') },
  { id: 'rust', name: 'Canyon rust', body: '#a4431f', trim: '#f0c48d', need: 'Finish the Mars canyon', ok: ran('mars') },
  { id: 'sulphur', name: 'Sulphur', body: '#e3bf2e', trim: '#2b2630', need: 'Finish 5 challenges', ok: (s) => done(s) >= 5 },
  {
    id: 'hole',
    name: 'Black hole',
    body: '#23222e',
    trim: '#f08a3c',
    need: 'Fall into the black hole',
    ok: (s) => s.secrets.includes('hole'),
  },
  {
    id: 'silver',
    name: 'Silver',
    body: '#c3cbdb',
    trim: '#39466e',
    need: 'Win 5 silver medals or better',
    ok: (s) => medals(s, 1) >= 5,
  },
  { id: 'gold', name: 'Solid gold', body: '#e2a427', trim: '#fff1c4', need: 'Win 5 gold medals', ok: (s) => medals(s, 0) >= 5 },
];
export const paintOf = (id?: string) => PAINTS.find((p) => p.id === id) ?? PAINTS[0];
/** Paint that was earned since the last look. */
export const fresh = (s: Save) => {
  const had = (s.tins ??= PAINTS.slice(0, 1).map((p) => p.id)),
    now = PAINTS.filter((p) => p.ok(s) && !had.includes(p.id));
  now.forEach((p) => had.push(p.id));
  return now;
};
export { MEDALS };
