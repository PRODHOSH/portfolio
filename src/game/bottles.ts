import { Group, Mesh } from 'three';
import * as net from '../play/net';
import { Kit } from '../world/kit';
import { heightAt } from '../world/islands';
import { U } from '../world/time';
import { play, say, sim, snd, ui, w } from './state';

/**
 * Messages in bottles, from people who flew here before. Come near one and it opens by itself; fly on and it closes.
 * There are only as many bottles as there are messages, so with none the sea is empty.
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
type Bottle = { g: Group; x: number; z: number; note: net.Note | null; rest: number; dip: number };
/** A bottle opens this near and this low, and stays open a little further out so that it never flickers. */
const NEAR = 62,
  LEAVE = 100,
  LOW = 52,
  /** Long enough to read it, even when you fly straight past. */
  READ = 7;
const list: Bottle[] = [];
let pile: net.Note[] = [],
  asked = 0,
  open: Bottle | null = null,
  since = 0,
  /** A few quiet seconds before the next one. */
  quiet = 0,
  key = 0;

/** Fill the bottles: your own first, so that you find it again. */
async function restock() {
  asked = play.time;
  const got = await net.notes('sea'),
    mine = got.filter((n) => n.mine),
    rest = got.filter((n) => !n.mine).sort(() => Math.random() - 0.5);
  pile = [...mine.slice(0, 2), ...rest];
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
    list.push({ g, x, z, note: null, rest: 0, dip: 0 });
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
      Object.assign(far, { x, z, note: n, rest: 40, dip: 1 });
      w.sparks.splash(x, z, 30, 14);
      snd.splash(0.4);
      return;
    }
}

export function bottles(dt: number) {
  if (!list.length || play.mode === 'title') return;
  const t = U.uTime.value,
    P = sim.pos,
    free = play.mode === 'fly' && !sim.ground && !sim.frozen && !play.busy && !play.space?.on;
  if (play.time - asked > 240) void restock();
  for (const b of list) {
    b.dip = Math.max(0, b.dip - dt);
    b.rest -= dt;
    const d = Math.hypot(b.x - P.x, b.z - P.z);
    b.g.visible = !!b.note && d < 700;
    if (!b.g.visible) continue;
    const y = (Math.sin(b.x * 0.07 + t * 0.9) + Math.sin(b.z * 0.09 - t * 0.7 + b.x * 0.03)) * 0.32,
      s = 1 + (b === open ? 0.18 + Math.sin(t * 5) * 0.05 : 0);
    b.g.position.set(b.x, y - b.dip * 5, b.z);
    b.g.rotation.set(Math.sin(t * 1.1 + b.x) * 0.2 + 0.16, t * 0.12 + b.z, Math.cos(t * 0.9 + b.z) * 0.18);
    b.g.scale.setScalar(s);
    if (free && !open && quiet <= 0 && b.rest <= 0 && d < NEAR && P.y < LOW) read(b);
  }
  quiet -= dt;
  if (!open) return;
  since += dt;
  const gone = since > READ && Math.hypot(open.x - P.x, open.z - P.z) > LEAVE;
  if (gone || !free) shut();
}
/** Close it. The same bottle does not open again straight away, and has another message in it if there is one. */
function shut() {
  if (!open) return;
  open.rest = 40;
  quiet = 5;
  open.note = next() ?? open.note;
  open = null;
  if (!play.space?.on) ui.card('', null);
}
function read(b: Bottle) {
  const n = b.note!,
    safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  open = b;
  since = 0;
  snd.found();
  w.sparks.splash(b.x, b.z, 18, 9);
  ui.card('bottle' + key++, {
    title: n.mine ? 'Your bottle' : 'Message in a bottle',
    text: safe(n.text),
    small: safe(n.name || 'Somebody passing'),
    btns: [
      { label: n.mine ? 'Drop another' : 'Write one back', run: () => ui.notes('sea', '') },
      { label: 'Close', run: shut },
    ],
  });
}
export const thrown = (place: string) => {
  if (place === 'sea' && !play.space?.on) say('Your bottle is in the water, just ahead');
};
