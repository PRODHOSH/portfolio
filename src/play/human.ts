import { checkKey } from './net';

/**
 * Cloudflare Turnstile: keeps robots out of the notes. Nothing of it loads until somebody starts writing, and it stays
 * out of sight unless it wants a click. Whether it is on at all is up to the server.
 */
type Turnstile = {
  render(box: HTMLElement, o: Record<string, unknown>): string;
  remove(id: string): void;
};
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const load = () =>
  new Promise<Turnstile>((done, no) => {
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = () => done((window as unknown as { turnstile: Turnstile }).turnstile);
    s.onerror = () => {
      s.remove();
      no(new Error('blocked'));
    };
    document.head.append(s);
  });

export class Guard {
  private api?: Turnstile;
  private id = '';
  private pass = '';
  private broken = false;
  private going?: Promise<boolean>;
  constructor(
    private box: HTMLElement,
    /** It wants the visitor to click something. */
    private asks: () => void,
  ) {}
  /** False when the server does not ask for this. Safe to call often. */
  ready() {
    return (this.going ??= this.start().catch((e) => {
      this.going = undefined; // the next try starts over
      throw e;
    }));
  }
  private async start() {
    const key = await checkKey();
    if (!key) return false;
    this.api ??= await load();
    this.id = this.api.render(this.box, {
      sitekey: key,
      action: 'note',
      theme: 'light',
      size: 'flexible',
      appearance: 'interaction-only',
      callback: (t: string) => {
        this.pass = t;
        this.broken = false;
      },
      'expired-callback': () => (this.pass = ''),
      'before-interactive-callback': () => {
        this.broken = false; // it stumbled, tried again by itself, and is fine
        this.box.classList.add('asks');
        this.asks();
      },
      'error-callback': () => {
        this.pass = '';
        this.broken = true;
        return true;
      },
    });
    return true;
  }
  /** Something to show the server, or nothing if it does not ask. Throws when the check cannot be finished. */
  async token(): Promise<string | undefined> {
    if (!(await this.ready())) return;
    for (let i = 0; !this.pass && i < 120; i++) {
      if (this.broken) {
        this.clear();
        throw new Error('failed');
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    const t = this.pass;
    if (!t) throw new Error('late');
    this.clear(); // a token works once
    return t;
  }
  /** Taken away, so that it does not ask again under a note that was just sent. The next words bring it back. */
  private clear() {
    if (this.id) this.api?.remove(this.id);
    this.id = this.pass = '';
    this.broken = false;
    this.box.classList.remove('asks');
    this.going = undefined;
  }
}
