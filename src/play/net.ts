import { persist, save } from './save';
import { TRIALS, beats, trialOf, type TrialId } from './trials';

/**
 * The only file that talks to the server. Everything here may fail: with no server, or no connection, visitors still
 * see their own notes and their own best scores, and scores wait in the browser until they can be sent.
 */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
export const online = !!BASE;
export type Note = { id: number; text: string; name: string; at: number; mine?: boolean };
export type Row = { name: string; score: number; at: number; me?: boolean };
export type Board = { rows: Row[]; rank: number | null; total: number };
export const TEXT_MAX = 120,
  NAME_MAX = 16;

const me = () => {
  if (!save.me || !/^[0-9a-f]{32}$/.test(save.me)) {
    save.me = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    persist();
  }
  return save.me;
};
/** One line of plain text, nothing invisible in it. */
export const tidy = (s: string, max: number) =>
  [
    ...s
      .normalize('NFC')
      .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu, ' ')
      .trim(),
  ]
    .slice(0, max)
    .join('');

class Refused extends Error {}
async function call<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    signal: AbortSignal.timeout(7000),
    credentials: 'omit',
    ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  const j = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
  if (r.ok && j) return j;
  if (r.status >= 400 && r.status < 500) throw new Refused(j?.error ?? 'That did not go through');
  throw new Error('offline');
}

/* ---------- notes ---------- */
const kept = new Map<string, { at: number; notes: Note[] }>();
const own = (place: string): Note[] =>
  (save.mine ?? [])
    .filter((n) => n.place === place && typeof n.text === 'string')
    .map((n, i) => ({ id: -1 - i, text: n.text, name: String(n.name ?? ''), at: +n.at || 0, mine: true }));
/** Notes left in a place: everybody's that were let through, and your own. */
export async function notes(place: string): Promise<Note[]> {
  const mine = own(place).reverse();
  let theirs: Note[] = [];
  const k = kept.get(place);
  if (k && Date.now() - k.at < 60_000) theirs = k.notes;
  else if (online)
    try {
      theirs = (await call<{ notes: Note[] }>(`/v1/notes?place=${place}`)).notes;
      kept.set(place, { at: Date.now(), notes: theirs });
    } catch {
      theirs = k?.notes ?? [];
    }
  return [...mine, ...theirs.filter((n) => !mine.some((m) => m.text === n.text && m.name === n.name))];
}
/** The public key of the check for robots, or null when the server does not ask for one. */
export async function checkKey(): Promise<string | null> {
  if (!online) return null;
  try {
    return (await call<{ key: string | null }>('/v1/check')).key;
  } catch (e) {
    if (e instanceof Refused) return null; // a server from before there was a check
    throw e;
  }
}
/** Returns what to tell the visitor. `human` fetches the proof that this is a person, see human.ts. */
export async function leave(
  place: string,
  text: string,
  name: string,
  human: () => Promise<string | undefined>,
): Promise<{ ok: boolean; said: string }> {
  const t = tidy(text, TEXT_MAX),
    n = tidy(name, NAME_MAX);
  if (t.length < 2) return { ok: false, said: 'Write a few words first' };
  if (/https?:|www\.|\.(com|net|org|io|ru|xyz)\b/i.test(t + ' ' + n))
    return { ok: false, said: 'Links are not allowed in notes' };
  const there = place === 'sea' ? 'It is in the water.' : 'It is up.';
  let said = `${there} You can see it in this browser`;
  if (online) {
    let pass: string | undefined;
    try {
      pass = await human();
    } catch {
      return {
        ok: false,
        said: 'The check for robots did not finish. An ad blocker or a weak connection may be stopping it, so try again in a moment',
      };
    }
    try {
      await call('/v1/notes', { place, text: t, name: n, me: me(), human: pass });
      said = `${there} Others will see it once it has been read and let through`;
    } catch (e) {
      if (e instanceof Refused) return { ok: false, said: e.message };
      return { ok: false, said: 'No connection right now. Your words are still here, so try again in a moment' };
    }
  }
  save.name = n;
  save.mine = [...(save.mine ?? []), { place, text: t, name: n, at: Date.now() }].slice(-40);
  persist();
  return { ok: true, said };
}

/* ---------- leaderboards ---------- */
const alone = (id: TrialId): Board => {
  const b = save.best?.[id];
  return b === undefined
    ? { rows: [], rank: null, total: 0 }
    : { rows: [{ name: save.name || 'You', score: b, at: 0, me: true }], rank: 1, total: 1 };
};
export async function board(id: TrialId): Promise<Board | null> {
  if (!online) return alone(id);
  try {
    if (save.owed?.includes(id)) await send(id);
    return await call<Board>(`/v1/scores?race=${id}&me=${await tag()}`);
  } catch {
    return null;
  }
}
/** The server knows visitors by a fingerprint of their random number, so the number itself is never in an address. */
async function tag() {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(me()));
  return [...new Uint8Array(h)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}
async function send(id: TrialId): Promise<Board> {
  const b = await call<Board>('/v1/scores', { race: id, score: save.best![id], name: save.name ?? '', me: me() });
  save.owed = (save.owed ?? []).filter((x) => x !== id);
  persist();
  return b;
}
/** Keep a score if it is the best so far. */
export function keep(id: TrialId, score: number) {
  const d = trialOf(id)!,
    best = (save.best ??= {}),
    old = best[id],
    better = old === undefined || beats(d, score, old);
  if (better) {
    best[id] = score;
    save.owed = [...new Set([...(save.owed ?? []), id])];
    persist();
  }
  return { old, better };
}
/** Put your best on the board. Null when that did not work; it is tried again next time. */
export async function post(id: TrialId, name?: string): Promise<Board | null> {
  if (name !== undefined) {
    save.name = tidy(name, NAME_MAX);
    persist();
  }
  if (!online) return alone(id);
  try {
    return await send(id);
  } catch {
    return null;
  }
}
export const places = ['sea', ...TRIALS.map((t) => t.id)];
