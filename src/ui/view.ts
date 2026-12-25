import { seen } from '../visits';

/** Which of the two versions is on show: the islands or the ordinary page. */
const body = document.body;
export const asksForPage = () => new URLSearchParams(location.search).has('page') || location.hash.startsWith('#p-');
const address = (page: boolean) => {
  const u = new URL(location.href);
  page ? u.searchParams.set('page', '') : u.searchParams.delete('page');
  if (!page) u.hash = '';
  history.replaceState(null, '', u.pathname + u.search.replace('page=', 'page') + u.hash);
};
/** Show the page. Its movement is a separate file, fetched the first time. */
export const showPage = () => {
  seen('read_page');
  body.classList.add('plain');
  for (const i of document.querySelectorAll<HTMLImageElement>('.hero img')) i.loading = 'eager';
  if (!asksForPage()) address(true);
  import('./page').then((m) => m.show()).catch((e) => console.warn('The page works without its movement.', e));
};
export const hidePage = () => {
  body.classList.remove('plain');
  address(false);
};
/** No 3D here, or it broke: show the whole portfolio as an ordinary page and take away the ways into the game. */
export const plainOnly = () => {
  body.classList.remove('loading');
  showPage();
  document.querySelectorAll('[data-play]').forEach((b) => b.remove());
};
