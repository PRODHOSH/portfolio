import { CLARITY_ID, GA_ID } from './ids';

/**
 * Counting visits with Google Analytics and Microsoft Clarity, for the people who said yes.
 * Until then nothing of theirs is loaded, wherever the visitor lives. The question is asked by ui/ask.ts, the answer is kept
 * in the visitor's browser for half a year, and a browser that asks sites not to track has already answered.
 * What we promise is written in src/legal.ts: when something changes here, change it there and raise VERSION.
 */
const GA = import.meta.env.VITE_GA_ID ?? GA_ID,
  CLARITY = import.meta.env.VITE_CLARITY_ID ?? CLARITY_ID,
  HOME = /(^|\.)prodhosh\.me$/,
  KEY = 'visits',
  VERSION = 1,
  DAYS = 180;

export type Counter = 'ga' | 'clarity';
export type Choice = { v: number; at: string } & Record<Counter, boolean>;

type Fn = ((...a: unknown[]) => void) & { q?: unknown[] };
declare global {
  interface Window {
    dataLayer?: unknown[];
    clarity?: Fn;
  }
}
const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
/** Only the real address counts, not localhost or previews. */
export const live = HOME.test(location.hostname) && !!(GA || CLARITY);
/** Global Privacy Control or Do Not Track. */
export const refuses = nav.doNotTrack === '1' || !!nav.globalPrivacyControl;
export const has: Record<Counter, boolean> = { ga: !!GA, clarity: !!CLARITY };

/** What the visitor chose, or null when they have not been asked, or not lately, or not about this. */
export function choice(): Choice | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Choice | null;
    if (c?.v === VERSION && Date.now() - Date.parse(c.at) < DAYS * 864e5) return c;
  } catch {
    /* private mode or bad data: ask again */
  }
  return null;
}

const on: Record<Counter, boolean> = { ga: false, clarity: false };
function gtag(..._: unknown[]) {
  // Google reads the arguments object itself, an array is ignored
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}
const script = (src: string) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.append(s);
};

/** Something worth knowing happened: an island was opened, a call was booked. Never what anybody typed. */
export const seen = (what: string, about: Record<string, string> = {}) => {
  if (on.ga) gtag('event', what, about);
  if (on.clarity) window.clarity?.('event', what);
};

function start(c: Choice) {
  if (!live || refuses) return;
  const ga = GA && c.ga && !on.ga,
    clarity = CLARITY && c.clarity && !on.clarity,
    note = `v${c.v} ${c.at}`; // proof of what was agreed to, and when
  if (ga) {
    on.ga = true;
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    });
    gtag('js', new Date());
    gtag('config', GA, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: DAYS * 86400,
      cookie_update: false,
    });
    gtag('event', 'agreed', { terms: note });
  }
  if (clarity) {
    on.clarity = true;
    const f: Fn = (...a) => void (f.q ??= []).push(a);
    window.clarity = f;
    f('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    f('set', 'agreed', note);
  }
  const load = () => {
    if (ga) script(`https://www.googletagmanager.com/gtag/js?id=${GA}`);
    if (clarity) script(`https://www.clarity.ms/tag/${CLARITY}`);
  };
  // the picture comes first
  if (ga || clarity)
    setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 4000 }) : load()), 2500);
}

/** Remove the cookies the counters set on this address. Theirs, on their own addresses, are out of reach. */
function sweep(which: Counter) {
  const mine = which === 'ga' ? /^_ga/ : /^_cl(ck|sk)$/,
    parts = location.hostname.split('.');
  for (const pair of document.cookie.split('; ')) {
    const name = pair.split('=')[0];
    if (!mine.test(name)) continue;
    for (const d of ['', ...parts.slice(0, -1).map((_, i) => `; domain=.${parts.slice(i).join('.')}`)])
      document.cookie = `${name}=; max-age=0; path=/${d}`;
  }
}

/** Keep an answer and act on it. A no takes effect at once: cookies go, and a page that was being counted starts afresh. */
export function choose(pick: Record<Counter, boolean>) {
  const c: Choice = { v: VERSION, at: new Date().toISOString(), ga: pick.ga && has.ga, clarity: pick.clarity && has.clarity };
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* it will be asked again next time */
  }
  const left = (['ga', 'clarity'] as const).filter((k) => !c[k]);
  const running = left.some((k) => on[k]);
  if (on.clarity && !c.clarity) window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
  left.forEach(sweep);
  if (running) location.reload();
  else start(c);
}

/** Start counting if the visitor agreed earlier. True when they still have to be asked. */
export function countVisits(): boolean {
  if (!live || refuses) return false;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a) return;
    if (a.href.includes('cal.com')) seen('book_call');
    else if (a.protocol === 'mailto:') seen('email');
    else if (/resume/i.test(a.pathname)) seen('resume');
  });
  const c = choice();
  if (c) start(c);
  else (['ga', 'clarity'] as const).forEach(sweep); // the half year is over
  return !c;
}
