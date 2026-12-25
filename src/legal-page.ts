import './style.css';
import './page.css';
import './legal.css';
import './ui/ask';
import { choice, countVisits, live, refuses } from './visits';

/** The privacy and terms pages. Nobody is interrupted here: the question is part of the page. */
countVisits();
const now = document.querySelector('#now'),
  tell = () => {
    if (!now) return;
    const c = choice(),
      on = [c?.ga && 'Google Analytics', c?.clarity && 'Microsoft Clarity'].filter(Boolean);
    now.textContent = !live
      ? 'Visits are not counted at this address.'
      : refuses
        ? 'Your browser asks not to be tracked, so nothing is counted.'
        : on.length
          ? `You said yes to ${on.join(' and ')}.`
          : c
            ? 'You said no. Nothing is counted.'
            : 'You have not been asked yet. Nothing is counted.';
  };
addEventListener('choice', tell);
tell();
