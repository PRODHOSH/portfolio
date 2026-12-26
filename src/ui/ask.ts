import './ask.css';
import { choice, choose, has, live, refuses, type Counter } from '../visits';

/** The question about counting visits, and the place to change the answer. Both work on every page of the site. */
const make = (html: string) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
const NAMES: Record<Counter, [string, string]> = {
  ga: ['Google Analytics', 'Which islands and projects people open, on what kind of device, and roughly from where.'],
  clarity: [
    'Microsoft Clarity',
    'A replay of clicks and scrolling, so I can see what is confusing. Microsoft may also use this for its own purposes, advertising included.',
  ],
};
const both = (Object.keys(NAMES) as Counter[]).filter((k) => has[k]);
let card: HTMLElement | undefined, dialog: HTMLDialogElement | undefined;

/** Slide the question away, then tell whoever is showing the current answer that it changed. */
const done = async (pick: Record<Counter, boolean>) => {
  const c = card;
  card = undefined;
  if (c) {
    c.dataset.closing = '';
    c.inert = true;
    const moving = c.getAnimations().map((a) => a.finished);
    void Promise.race([Promise.allSettled(moving), new Promise((r) => setTimeout(r, 1000))]).then(() => c.remove());
  }
  choose(pick);
  dispatchEvent(new Event('choice'));
};

/**
 * One small line that lets the picture land first and covers nothing. Both answers weigh the same.
 * Who counts, what for and what Microsoft does with it is one tap away, under Details.
 */
export function ask() {
  const el = make(`<section id="ask" aria-labelledby="ask-t"><p><b id="ask-t">May I count your visit?</b>
<small>${both.map((k) => NAMES[k][0].split(' ')[0]).join(' and ')} cookies. <button type="button" data-choices aria-label="Details about the cookies">Details</button></small></p>
<button type="button" class="pick" data-say="no">No</button><button type="button" class="pick" data-say="yes">Yes</button></section>`);
  el.addEventListener('click', (e) => {
    const s = (e.target as Element).closest<HTMLElement>('[data-say]')?.dataset.say;
    if (s) void done({ ga: s === 'yes', clarity: s === 'yes' });
  });
  card = el;
  setTimeout(() => card && document.body.append(card), 1600);
}

function choices() {
  const c = choice(),
    off = !live || refuses;
  dialog?.remove();
  dialog =
    make(`<dialog id="choices" aria-labelledby="ch-t"><form class="sheet" method="dialog"><header><h2 id="ch-t">Privacy choices</h2></header>
${off ? `<p class="why">${refuses ? 'Your browser asks sites not to track you, so nothing is counted here.' : 'Visits are not counted at this address.'}</p>` : ''}
${both.map((k) => `<label class="switch"><span><b>${NAMES[k][0]}</b><small>${NAMES[k][1]}</small></span><input type="checkbox" role="switch" name="${k}"${c?.[k] && !off ? ' checked' : ''}${off ? ' disabled' : ''}></label>`).join('')}
${off ? '' : '<p>Under 18? Please leave both off.</p>'}
<p>Your stamps, scores and settings are always kept, but only in this browser. <a href="privacy.html">The whole story</a></p>
<div class="ends"><button class="btn quiet" value="cancel" autofocus>${off ? 'Close' : 'Cancel'}</button>${off ? '' : '<button class="btn" value="save">Save</button>'}</div></form></dialog>`) as HTMLDialogElement;
  const box = (k: Counter) => !!dialog!.querySelector<HTMLInputElement>(`[name=${k}]`)?.checked;
  dialog.addEventListener('close', () => {
    if (dialog!.returnValue === 'save') void done({ ga: box('ga'), clarity: box('clarity') });
  });
  document.body.append(dialog);
  for (const d of document.querySelectorAll('dialog[open]')) (d as HTMLDialogElement).close();
  dialog.showModal();
}
document.addEventListener('click', (e) => {
  if ((e.target as Element).closest('[data-choices]')) choices();
});
