import './style.css';
import './page.css';
import { asksForPage, hidePage, plainOnly, showPage } from './ui/view';
import { ask } from './ui/ask';
import { countVisits } from './visits';

if (countVisits()) ask();

/** "Read it as a page" answers at once, also before the game is here to answer it. */
const early = (e: Event) => {
  if ((e.target as Element).closest('[data-plain]')) showPage();
};
document.addEventListener('click', early);
/** The game is a file of its own, so the title and the plain page never wait for a 3D engine. */
const start = () =>
  import('./game')
    .then((g) => {
      document.removeEventListener('click', early);
      return g.boot();
    })
    .catch((e) => {
      console.error(e);
      plainOnly(); // never leave anybody on the loading screen
    });

if (asksForPage()) {
  // Somebody who came to read does not pay for a 3D world. It is built when they ask to fly.
  showPage();
  const fly = (e: Event) => {
    if (!(e.target as Element).closest('[data-play]')) return;
    document.removeEventListener('click', fly);
    hidePage();
    scrollTo(0, 0);
    void start();
  };
  document.addEventListener('click', fly);
} else void start();
