/**
 * Counting visits: Google Analytics, and Microsoft Clarity once it has an ID. Both are public IDs, not secrets.
 * Nothing loads on localhost or on preview addresses, for visitors whose browser asks not to be tracked, or before the
 * islands are up. In Europe no cookies are set, because there nobody was asked.
 */
const GA = import.meta.env.VITE_GA_ID ?? 'G-C5HEF686SB',
  CLARITY = import.meta.env.VITE_CLARITY_ID ?? '',
  HOME = /(^|\.)prodhosh\.me$/;

type Fn = ((...a: unknown[]) => void) & { q?: unknown[] };
declare global {
  interface Window {
    dataLayer?: unknown[];
    clarity?: Fn;
  }
}
const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
const counted = HOME.test(location.hostname) && nav.doNotTrack !== '1' && !nav.globalPrivacyControl;
const europe = () =>
  /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');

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
  if (!counted) return;
  if (GA) gtag('event', what, about);
  if (CLARITY) window.clarity?.('event', what);
};

let on = false;
export function countVisits() {
  if (!counted || on) return;
  on = true;
  const cookies = europe() ? 'denied' : 'granted';
  if (GA) {
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: cookies,
    });
    gtag('js', new Date());
    gtag('config', GA, { allow_google_signals: false });
  }
  if (CLARITY) {
    const c: Fn = (...a) => void (c.q ??= []).push(a);
    window.clarity = c;
    c('consentv2', { ad_Storage: 'denied', analytics_Storage: cookies });
  }
  const load = () => {
    if (GA) script(`https://www.googletagmanager.com/gtag/js?id=${GA}`);
    if (CLARITY) script(`https://www.clarity.ms/tag/${CLARITY}`);
  };
  // the picture comes first
  setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 4000 }) : load()), 2500);
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a) return;
    if (a.href.includes('cal.com')) seen('book_call');
    else if (a.protocol === 'mailto:') seen('email');
    else if (/resume/i.test(a.pathname)) seen('resume');
  });
}
