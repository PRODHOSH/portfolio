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

/** Tell whoever is showing the current answer that it changed. */
const done = (pick: Record<Counter, boolean>) => {
  card?.remove();
  choose(pick);
  dispatchEvent(new Event('choice'));
};

/** A small card in the corner. It waits, it covers nothing important, and both answers weigh the same. */
export function ask() {
  card = make(`<section id="ask" aria-labelledby="ask-t"><h2 id="ask-t">May I count your visit?</h2>
<p>${both.map((k) => NAMES[k][0]).join(' and ')} would show me what people look at here and where they get stuck. ${both.length > 1 ? 'They set' : 'It sets'} cookies${has.clarity ? ', and Microsoft may use its part for advertising' : ''}. Say no and nothing is counted. Under 18? Please say no.</p>
<div><button type="button" class="btn quiet" data-say="yes">Yes, count me</button><button type="button" class="btn quiet" data-say="no">No thanks</button></div>
<p class="more"><button type="button" data-choices>Choose which</button><a href="privacy.html">Privacy</a></p></section>`);
  card.addEventListener('click', (e) => {
    const s = (e.target as Element).closest<HTMLElement>('[data-say]')?.dataset.say;
    if (s) done({ ga: s === 'yes', clarity: s === 'yes' });
  });
  document.body.append(card);
}

function choices() {
  const c = choice(),
    off = !live || refuses;
  dialog?.remove();
  dialog =
    make(`<dialog id="choices" aria-labelledby="ch-t"><form class="sheet" method="dialog"><header><h2 id="ch-t">Privacy choices</h2></header>
${off ? `<p class="why">${refuses ? 'Your browser asks sites not to track you, so nothing is counted here.' : 'Visits are not counted at this address.'}</p>` : ''}
${both.map((k) => `<label class="switch"><span><b>${NAMES[k][0]}</b><small>${NAMES[k][1]}</small></span><input type="checkbox" role="switch" name="${k}"${c?.[k] && !off ? ' checked' : ''}${off ? ' disabled' : ''}></label>`).join('')}
<p>Your stamps, scores and settings are always kept, but only in this browser. <a href="privacy.html">The whole story</a></p>
<div class="ends"><button class="btn quiet" value="cancel" autofocus>${off ? 'Close' : 'Cancel'}</button>${off ? '' : '<button class="btn" value="save">Save</button>'}</div></form></dialog>`) as HTMLDialogElement;
  const box = (k: Counter) => !!dialog!.querySelector<HTMLInputElement>(`[name=${k}]`)?.checked;
  dialog.addEventListener('close', () => {
    if (dialog!.returnValue === 'save') done({ ga: box('ga'), clarity: box('clarity') });
  });
  document.body.append(dialog);
  for (const d of document.querySelectorAll('dialog[open]')) (d as HTMLDialogElement).close();
  dialog.showModal();
}
document.addEventListener('click', (e) => {
  if ((e.target as Element).closest('[data-choices]')) choices();
});
