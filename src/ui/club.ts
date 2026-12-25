import { CLOTHS, FLAG_MAX, MARKS, PLAIN, paintFlag } from '../play/flag';
import { Guard } from '../play/human';
import * as net from '../play/net';
import { PAINTS, paintOf } from '../play/paint';
import { persist, save, type Flag } from '../play/save';
import { MEDALS, TRIALS, medal, show, trialOf, type TrialId } from '../play/trials';

/** The parts of the interface that belong to the game: challenges and leaderboards, the hangar, and notes. */
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const METAL = ['#e0a526', '#a9b4c9', '#b8733f'];
export const medalSvg = (k: number, label = false) =>
  `<svg class="medal" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${k < 3 ? MEDALS[k] : 'No medal yet'}"` : 'aria-hidden="true"'}>${
    k < 3
      ? `<path d="m7 2 5 8 5-8" fill="#c43d1c"/><circle cx="12" cy="15.500" r="6.500" fill="${METAL[k]}"/>`
      : '<circle cx="12" cy="12" r="7" stroke-dasharray="3 3.300" opacity=".55"/>'
  }</svg>`;
const planeSvg = (a: string, b: string) =>
  `<svg viewBox="0 0 120 60" aria-hidden="true"><g stroke="#1b2145" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"><path d="M50 14v28M70 14v28" fill="none"/><path d="M15 31 9 13h10l12 14Z" fill="${a}"/><path d="M13 30c20-6 44-8 62-7 16 1 25 5 25 11s-9 10-25 11c-22 1-46-3-62-9Z" fill="${a}"/><path d="M84 24c11 2 16 5 16 10s-5 8-16 10Z" fill="${b}"/><rect x="38" y="8" width="46" height="7" rx="3.500" fill="${b}"/><rect x="36" y="40" width="46" height="7" rx="3.500" fill="${a}"/><path d="M50 40h9v7h-9Z" fill="${b}"/><path d="M103 20v28" fill="none"/><circle cx="66" cy="53" r="4.500" fill="#40303a"/></g></svg>`;
const ago = (t: number) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');

export type ClubHooks = {
  dialog(id: string): void;
  close(): void;
  play(id: TrialId): void;
  /** The paint or the flag changed. */
  dressed(): void;
  /** A note was left. */
  left(place: string, text: string, name: string): void;
};
export class Club {
  private pick: TrialId = 'moon';
  private place = 'sea';
  private guard = new Guard($('#n-check'), () => ($('#n-said').textContent = 'One click below shows that you are a person'));
  private flag: Flag = { ...(save.flag ?? PLAIN) };
  constructor(private h: ClubHooks) {
    $('#g-list').addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-trial]');
      if (b) void this.one(b.dataset.trial as TrialId, true);
    });
    $('#g-back').addEventListener('click', () => {
      $('#games').dataset.view = 'list';
      $<HTMLElement>(`[data-trial=${this.pick}]`).focus();
    });
    $('#g-play').addEventListener('click', () => {
      h.close();
      h.play(this.pick);
    });
    $('#g-name').addEventListener('submit', (e) => {
      e.preventDefault();
      void this.sign();
    });
    $('#n-form').addEventListener('submit', (e) => {
      e.preventDefault();
      void this.write();
    });
    // people who only read the notes never load the check
    $('#n-form').addEventListener('input', () => void this.guard.ready().catch(() => {}));
    const text = $<HTMLTextAreaElement>('#n-text');
    text.maxLength = net.TEXT_MAX;
    text.addEventListener('input', () => this.left());
    text.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      $<HTMLFormElement>('#n-form').requestSubmit();
    });
    for (const i of ['#n-name', '#g-who']) $<HTMLInputElement>(i).maxLength = net.NAME_MAX;
    $('#h-tins').addEventListener('change', (e) => {
      save.paint = (e.target as HTMLInputElement).value;
      persist();
      h.dressed();
    });
    const say = $<HTMLInputElement>('#h-text');
    say.maxLength = FLAG_MAX;
    say.addEventListener('input', () => this.cloth({ text: net.tidy(say.value, FLAG_MAX) }));
    $('#h-cloths').innerHTML = CLOTHS.map(
      ([bg, fg, name], i) =>
        `<label style="--a:${bg};--b:${fg}"><input type="radio" name="cloth" value="${i}"><i aria-hidden="true"></i><span class="sr">${name}</span></label>`,
    ).join('');
    $('#h-marks').innerHTML = Object.entries(MARKS)
      .map(
        ([id, d]) =>
          `<label><input type="radio" name="mark" value="${id}"><svg viewBox="0 0 100 100" aria-hidden="true">${d ? `<path d="${d}" fill="currentColor" stroke="none"/>` : '<path d="M24 76 76 24" stroke-width="8"/>'}</svg><span class="sr">${id === 'none' ? 'No picture' : id}</span></label>`,
      )
      .join('');
    $('#h-cloths').addEventListener('change', (e) => {
      const [bg, fg] = CLOTHS[+(e.target as HTMLInputElement).value];
      this.cloth({ bg, fg });
    });
    $('#h-marks').addEventListener('change', (e) => this.cloth({ mark: (e.target as HTMLInputElement).value }));
  }

  /* ---------- challenges ---------- */
  games() {
    const won = TRIALS.filter((t) => medal(t, save.best?.[t.id]) < 3).length,
      done = TRIALS.filter((t) => save.best?.[t.id] !== undefined).length;
    $('#g-note').textContent = done
      ? `${done} of ${TRIALS.length} finished, ${won} ${won === 1 ? 'medal' : 'medals'} won.`
      : 'One on every world you can land on. Pick one and you go straight there.';
    $('#g-list').innerHTML = TRIALS.map((t) => {
      const b = save.best?.[t.id];
      return `<li><button type="button" data-trial="${t.id}">${medalSvg(medal(t, b), true)}<span><b>${t.name}</b><small>${t.world}</small></span><em>${b === undefined ? '' : show(t, b)}</em></button></li>`;
    }).join('');
    $('#games').dataset.view = 'list';
    void this.one(this.pick);
  }
  async one(id: TrialId, open = false) {
    this.pick = id;
    const t = trialOf(id)!,
      b = save.best?.[id];
    if (open) $('#games').dataset.view = 'one';
    document.querySelectorAll('#g-list [data-trial]').forEach((e) => {
      if ((e as HTMLElement).dataset.trial === id) e.setAttribute('aria-current', 'true');
      else e.removeAttribute('aria-current');
    });
    $('#g-title').textContent = t.name;
    $('#g-goal').textContent = `${t.goal}.`;
    $('#g-par').innerHTML = t.par
      .map((p, i) => `<li>${medalSvg(i)}<span class="sr">${MEDALS[i]}</span>${show(t, p)}</li>`)
      .join('');
    $<HTMLInputElement>('#g-who').value = save.name ?? '';
    $('#g-name').hidden = b === undefined || !net.online;
    $('#g-said').textContent = '';
    this.table(null, 'Fetching the board');
    const r = await net.board(id);
    if (this.pick === id) this.table(r);
  }
  private table(b: net.Board | null, wait = '') {
    const t = trialOf(this.pick)!,
      o = $('#g-board');
    if (!b || !b.rows.length) {
      o.innerHTML = `<p>${wait || (b ? 'Nobody has finished this one yet.' : 'The board did not load. Your own scores are safe in this browser.')}</p>`;
      return;
    }
    o.innerHTML = `<table><caption class="sr">Best scores</caption><tbody>${b.rows
      .map(
        (r, i) =>
          `<tr${r.me ? ' class="me"' : ''}><th scope="row">${i + 1}</th><td>${esc(r.name || 'A pilot')}${r.me ? ' <small>you</small>' : ''}</td><td>${show(t, r.score)}</td></tr>`,
      )
      .join(
        '',
      )}${b.rank && b.rank > b.rows.length ? `<tr class="me far"><th scope="row">${b.rank}</th><td>${esc(save.name || 'A pilot')} <small>you</small></td><td>${show(t, save.best![this.pick]!)}</td></tr>` : ''}</tbody></table>`;
  }
  private async sign() {
    const b = $<HTMLButtonElement>('#g-name button'),
      id = this.pick;
    b.disabled = true;
    const r = await net.post(id, $<HTMLInputElement>('#g-who').value);
    b.disabled = false;
    if (this.pick !== id) return;
    $('#g-said').textContent = r ? 'Saved' : 'That did not go through. Try again in a moment';
    if (r) this.table(r);
  }

  /* ---------- hangar ---------- */
  hangar() {
    const on = paintOf(save.paint).id,
      n = PAINTS.filter((p) => p.ok(save)).length;
    $('#h-note').textContent = `${n} of ${PAINTS.length} paint jobs. The rest are earned out there.`;
    $('#h-tins').innerHTML = PAINTS.map((p) => {
      const ok = p.ok(save);
      return `<label class="${ok ? '' : 'shut'}"><input type="radio" name="paint" value="${p.id}"${p.id === on ? ' checked' : ''}${ok ? '' : ' disabled'}>${planeSvg(p.body, p.trim)}<b>${p.name}</b><small>${ok ? 'Yours' : p.need}</small></label>`;
    }).join('');
    this.flag = { ...(save.flag ?? PLAIN) };
    $<HTMLInputElement>('#h-text').value = this.flag.text;
    const c = Math.max(
      0,
      CLOTHS.findIndex((q) => q[0] === this.flag.bg),
    );
    $<HTMLInputElement>(`[name=cloth][value="${c}"]`).checked = true;
    ($<HTMLInputElement>(`[name=mark][value="${this.flag.mark}"]`) ?? $<HTMLInputElement>('[name=mark]')).checked = true;
    this.preview();
  }
  private preview() {
    paintFlag($<HTMLCanvasElement>('#h-flag'), this.flag);
    $('#h-flag').setAttribute(
      'aria-label',
      `Your flag: ${this.flag.text || 'no words'}, ${this.flag.mark === 'none' ? 'no picture' : this.flag.mark}`,
    );
  }
  private cloth(o: Partial<Flag>) {
    Object.assign(this.flag, o);
    save.flag = { ...this.flag };
    persist();
    this.preview();
    this.h.dressed();
  }

  /* ---------- notes ---------- */
  async notes(place: string, name: string) {
    this.place = place;
    const sea = place === 'sea';
    $('#n-t').textContent = sea ? 'Messages in bottles' : `Notes on ${name.replace(/^The /, 'the ')}`;
    $('#n-send').textContent = sea ? 'Throw it in' : 'Leave it here';
    $<HTMLInputElement>('#n-name').value = save.name ?? '';
    $('#n-said').textContent = '';
    this.left();
    this.list([], true);
    this.h.dialog('notes');
    this.list(await net.notes(place), false, place);
  }
  private list(l: net.Note[], wait: boolean, place = this.place) {
    if (place !== this.place) return;
    const o = $('#n-list');
    o.innerHTML = l.length
      ? l
          .slice(0, 24)
          .map(
            (n) =>
              `<li><p>${esc(n.text)}</p><small>${esc(n.name || 'Somebody passing')}${n.at ? `, ${ago(n.at)}` : ''}${n.mine ? '. Yours' : ''}</small></li>`,
          )
          .join('')
      : `<li class="none">${wait ? 'Unrolling' : this.place === 'sea' ? 'No bottles from visitors yet. Yours can be the first.' : 'Nobody has left a word here yet. You can be the first.'}</li>`;
  }
  private left() {
    const n = net.TEXT_MAX - [...$<HTMLTextAreaElement>('#n-text').value].length;
    $('#n-left').textContent = `${Math.max(0, n)} left`;
  }
  private async write() {
    const t = $<HTMLTextAreaElement>('#n-text'),
      w = $<HTMLInputElement>('#n-name').value,
      b = $<HTMLButtonElement>('#n-send'),
      place = this.place;
    if (b.disabled) return;
    b.disabled = true;
    const r = await net.leave(place, t.value, w, () => this.guard.token());
    b.disabled = false;
    $('#n-said').textContent = r.said;
    if (!r.ok) return;
    this.h.left(place, net.tidy(t.value, net.TEXT_MAX), net.tidy(w, net.NAME_MAX));
    t.value = '';
    this.left();
    this.list(await net.notes(place), false, place);
  }
}
