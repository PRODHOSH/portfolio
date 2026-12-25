/**
 * One challenge for every world you can land on. This is only the list: names, rules in one line, and what counts as good.
 * The stamp book, the leaderboard and the API all read it, so it stays free of any 3D code.
 */
export type Unit = 'time' | 'metres' | 'count';
export type TrialId =
  | 'mercury'
  | 'venus'
  | 'moon'
  | 'mars'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'titan'
  | 'pluto'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';
export type Vehicle = 'ship' | 'rover' | 'hover' | 'sub';
export type TrialDef = {
  id: TrialId;
  world: string;
  name: string;
  vehicle: Vehicle;
  /** Scores are whole numbers: milliseconds, tenths of a metre, or things caught. */
  unit: Unit;
  /** What to do, in one breath. */
  goal: string;
  /** Gold, silver, bronze. */
  par: [number, number, number];
};
export const TRIALS: TrialDef[] = [
  {
    id: 'moon',
    world: 'The Moon',
    name: 'Moon Grand Prix',
    vehicle: 'rover',
    unit: 'time',
    goal: 'Two laps in a car that barely weighs anything',
    par: [71000, 80000, 100000],
  },
  {
    id: 'europa',
    world: 'Europa',
    name: 'Under the ice',
    vehicle: 'sub',
    unit: 'time',
    goal: 'Take a submarine through every ring in the dark sea',
    par: [57000, 66000, 82000],
  },
  {
    id: 'mars',
    world: 'Mars',
    name: 'Canyon race',
    vehicle: 'ship',
    unit: 'time',
    goal: 'Fly the length of Valles Marineris',
    par: [44000, 52000, 66000],
  },
  {
    id: 'titan',
    world: 'Titan',
    name: 'Methane dash',
    vehicle: 'hover',
    unit: 'time',
    goal: 'A hovercraft, two lakes and no brakes to speak of',
    par: [52000, 60000, 76000],
  },
  {
    id: 'pluto',
    world: 'Pluto',
    name: 'Snowball football',
    vehicle: 'rover',
    unit: 'time',
    goal: 'Push the giant snowball into the goal, three times',
    par: [50000, 75000, 120000],
  },
  {
    id: 'mercury',
    world: 'Mercury',
    name: 'Outrun the sunrise',
    vehicle: 'rover',
    unit: 'metres',
    goal: 'Stay in the dark. The daylight behind you melts lead',
    par: [28000, 18000, 9000],
  },
  {
    id: 'ganymede',
    world: 'Ganymede',
    name: 'Long jump',
    vehicle: 'rover',
    unit: 'metres',
    goal: 'One ramp, hardly any gravity. Jump at the very edge',
    par: [7000, 5000, 3000],
  },
  {
    id: 'io',
    world: 'Io',
    name: 'Lava rain',
    vehicle: 'rover',
    unit: 'metres',
    goal: 'Keep moving. The shadows show where it lands',
    par: [15000, 10000, 4000],
  },
  {
    id: 'callisto',
    world: 'Callisto',
    name: 'Lost signals',
    vehicle: 'rover',
    unit: 'time',
    goal: 'Five old beacons under the dust. Follow the beeps',
    par: [70000, 90000, 140000],
  },
  {
    id: 'venus',
    world: 'Venus',
    name: 'Before you melt',
    vehicle: 'ship',
    unit: 'time',
    goal: 'Pick up ten probes while the hull holds',
    par: [42000, 52000, 68000],
  },
  {
    id: 'jupiter',
    world: 'Jupiter',
    name: 'Balloon pop',
    vehicle: 'ship',
    unit: 'count',
    goal: 'One minute. Gold balloons count for three',
    par: [32, 24, 14],
  },
  {
    id: 'saturn',
    world: 'Saturn',
    name: 'Ring run',
    vehicle: 'ship',
    unit: 'time',
    goal: 'Fourteen rings above the clouds, in order',
    par: [42000, 54000, 72000],
  },
  {
    id: 'uranus',
    world: 'Uranus',
    name: 'The sideways race',
    vehicle: 'ship',
    unit: 'time',
    goal: 'Uranus lies on its side, so the race does too',
    par: [37000, 46000, 64000],
  },
  {
    id: 'neptune',
    world: 'Neptune',
    name: 'Diamond rain',
    vehicle: 'ship',
    unit: 'count',
    goal: 'It may really rain diamonds here. Catch them for a minute',
    par: [26, 20, 12],
  },
];
export const trialOf = (id: string) => TRIALS.find((t) => t.id === id);
/** Is a a better score than b? */
export const beats = (d: TrialDef, a: number, b: number) => (d.unit === 'time' ? a < b : a > b);
export const show = (d: TrialDef, v: number) => {
  if (d.unit === 'count') return String(v);
  if (d.unit === 'metres') return `${(v / 10).toFixed(v < 10000 ? 1 : 0)} m`;
  const s = v / 1000;
  return `${Math.floor(s / 60)}:${(Math.floor((s % 60) * 100) / 100).toFixed(2).padStart(5, '0')}`;
};
export const MEDALS = ['Gold', 'Silver', 'Bronze'] as const;
/** 0 gold, 1 silver, 2 bronze, 3 nothing yet. */
export const medal = (d: TrialDef, v?: number) => {
  if (v === undefined) return 3;
  const k = d.par.findIndex((p) => v === p || beats(d, v, p));
  return k < 0 ? 3 : k;
};
