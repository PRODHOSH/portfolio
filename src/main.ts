import './style.css';
import './page.css';
import { boot, plainOnly } from './game';
import { asksForPage, hidePage, showPage } from './ui/view';
import { ask } from './ui/ask';
import { countVisits } from './visits';

if (countVisits()) ask();

const start = () =>
  boot().catch((e) => {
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
