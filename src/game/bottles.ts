import { Group, Mesh, Vector3 } from 'three';
import * as net from '../play/net';
import { Kit } from '../world/kit';
import { heightAt } from '../world/islands';
import { U } from '../world/time';
import { play, rig, say, sim, snd, ui, w } from './state';

/**
 * Messages in bottles. A handful float between the islands; skim one and you get to read it. The notes come from the
 * server when there is one, and from the airfield when there is not.
 */
const SPOTS: [x: number, z: number][] = [
  [150, 30],
  [210, -60],
  [190, 190],
  [90, 250],
  [360, 40],
  [380, 330],
  [-130, 130],
  [40, -170],
  [-190, 40],
  [90, 470],
  [-160, 330],
  [250, -330],
];
const HOUSE: string[] = [
  'The sky is not the end of the map. Climb until the air runs out.',
  'There is a race under the ice of Europa. Look for Challenges in the menu.',
  'The great wave is hollow. Go in low.',
  'Sound the horn near people. They wave back.',
  'Ten stamps get you the Airmail paint.',
  'Pluto needs somebody who can push a snowball into a goal.',
  'If you find this, write one for the next pilot.',
];
type Bottle = { g: Group; x: number; z: number; note: net.Note | null; back: number; dip: number };
const list: Bottle[] = [],
  at = new Vector3();
let pile: net.Note[] = [],
  asked = 0,
  shut = 0,
  key = 0;

const house = (): net.Note[] => HOUSE.map((text, i) => ({ id: -100 - i, text, name: 'The airfield', at: 0 }));
/** Fill the bottles: visitors first, then the airfield's own. */
async function restock() {
  asked = play.time;
  const got = await net.notes('sea'),
    mine = got.filter((n) => n.mine),
    rest = got.filter((n) => !n.mine).sort(() => Math.random() - 0.5);
  pile = [...mine.slice(0, 2), ...rest, ...house().sort(() => Math.random() - 0.5)];
  for (const b of list) b.note ??= next();
}
const next = () => {
  const out = new Set(list.map((b) => b.note?.id));
  const i = pile.findIndex((n) => !out.has(n.id));
  if (i < 0) return null;
  const [n] = pile.splice(i, 1);
  pile.push(n);
  return n;
};

export function floatBottles() {
  const k = new Kit(),
    G = '#5fa58c';
  k.cyl(0, -2.4, 0, 1.25, 3.7, G, { seg: 14, id: 0.5, glow: 0.12 });
  k.cyl(0, 1.3, 0, 1.25, 1.1, G, { top: 0.42, seg: 14, id: 0.5, glow: 0.12 });
  k.cyl(0, 2.4, 0, 0.52, 1.3, G, { seg: 12, id: 0.5, glow: 0.12 });
  k.cyl(0, 3.6, 0, 0.44, 0.7, '#b98a5a', { seg: 10, id: 0.7 });
  k.box(0, -0.4, 1.12, 1.35, 1.7, 0.35, '#f8eed6', { id: 0.9, glow: 0.25 });
  k.box(0, 0.35, 1.32, 1.4, 0.3, 0.06, '#c43d1c', { id: 0.95 });
  // a pennant on a wire, so that you can spot it from the air
  k.rod([0, 4.2, 0], [0, 8.4, 0], 0.09, '#2b3052', { id: 0.3 });
  k.box(1.15, 7, 0, 2.2, 1.3, 0.1, '#c43d1c', { sway: 0.35, id: 0.85 });
  const m = k.mesh(w.mat);
  m.receiveShadow = false;
  const small = SPOTS.filter(([x, z]) => heightAt(x, z) < -5);
  for (const [x, z] of small) {
    const g = new Group();
    g.add(list.length ? new Mesh(m.geometry, w.mat) : m);
    g.position.set(x, 0, z);
    g.visible = false;
    w.scene.add(g);
    list.push({ g, x, z, note: null, back: 0, dip: 0 });
  }
  void restock();
}

/** A visitor threw one in: it goes into the water just ahead. */
export function throwIn(text: string, name: string) {
  const n: net.Note = { id: -Date.now(), text, name, at: Date.now(), mine: true };
  if (play.space?.on || !list.length) return;
  const far = list.reduce((a, b) =>
    Math.hypot(b.x - sim.pos.x, b.z - sim.pos.z) > Math.hypot(a.x - sim.pos.x, a.z - sim.pos.z) ? b : a,
  );
  for (let d = 70; d < 420; d += 25)
    for (const s of [0, 0.5, -0.5, 1.1, -1.1, 2, -2]) {
      const x = sim.pos.x + Math.sin(sim.yaw + s) * d,
        z = sim.pos.z + Math.cos(sim.yaw + s) * d;
      if (heightAt(x, z) > -5) continue;
      Object.assign(far, { x, z, note: n, back: 0, dip: 1 });
      w.sparks.splash(x, z, 30, 14);
      snd.splash(0.4);
      return;
    }
}

export function bottles(dt: number) {
  if (!list.length || play.mode === 'title') return;
  const t = U.uTime.value,
    P = sim.pos;
  if (play.time - asked > 240) void restock();
  for (const b of list) {
    b.dip = Math.max(0, b.dip - dt);
    if (!b.note && (b.back -= dt) < 0) {
      b.note = next();
      b.back = 12;
    }
    const d = Math.hypot(b.x - P.x, b.z - P.z);
    b.g.visible = !!b.note && d < 700;
    if (!b.g.visible) continue;
    const y = (Math.sin(b.x * 0.07 + t * 0.9) + Math.sin(b.z * 0.09 - t * 0.7 + b.x * 0.03)) * 0.32;
    b.g.position.set(b.x, y - b.dip * 5, b.z);
    b.g.rotation.set(Math.sin(t * 1.1 + b.x) * 0.2 + 0.16, t * 0.12 + b.z, Math.cos(t * 0.9 + b.z) * 0.18);
    if (d < 15 && P.y < 17 && play.mode === 'fly' && !sim.ground && !sim.frozen && !play.busy) read(b);
  }
  if (shut > 0 && ((shut -= dt) <= 0 || play.mode !== 'fly' || play.space?.on)) {
    shut = 0;
    if (!play.space?.on) ui.card('', null);
  }
}
function read(b: Bottle) {
  const n = b.note!;
  b.note = null;
  b.back = 45;
  snd.splash(0.35);
  snd.found();
  w.sparks.splash(b.x, b.z, 26, 12);
  rig.shake = Math.max(rig.shake, 0.25);
  at.set(b.x, 3, b.z);
  shut = 14;
  const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  ui.card('bottle' + key++, {
    title: 'In the bottle',
    text: safe(n.text),
    small: safe(n.name || 'Somebody passing'),
    btns: [
      { label: 'Write one back', run: () => ui.notes('sea', '') },
      { label: 'Close', run: () => ((shut = 0), ui.card('', null)) },
    ],
  });
}
export const thrown = (place: string) => {
  if (place === 'sea' && !play.space?.on) say('Your bottle is in the water, just ahead');
};
