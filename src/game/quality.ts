/**
 * Keeps the game smooth on any machine. When frames come too slowly it trades sharpness, then shadows, for speed, one
 * step at a time, and measures whether each step helped. A phone in low power mode, or a screen that only refreshes
 * 30 times a second, is slow for reasons no blur can fix, so there the full picture comes back and stays.
 */
type Step = { dpr: number; shadows: boolean };
/** Judge after this many frames, or sooner after this many seconds when they crawl. */
const WINDOW = 50,
  PATIENCE = 1.6,
  FEWEST = 9,
  /** Frames to ignore after a change: they pay for the change itself. */
  SETTLE = 5,
  /** Slower than this many seconds a frame counts as slow (just under 50 a second). */
  SLOW = 0.0205;

export class Quality {
  private steps: Step[];
  private times: number[] = [];
  private spent = 0;
  /** Typical frame time measured at each step so far. */
  private seen: number[] = [];
  private at = 0;
  private skip = SETTLE;
  private settled = 0;
  constructor(
    full: number,
    private apply: (s: Step) => void,
  ) {
    const sharp = [full, Math.max(1, full - 0.35), 1].filter((v, i, a) => v <= full && a.indexOf(v) === i);
    this.steps = [
      ...sharp.map((dpr) => ({ dpr, shadows: true })),
      { dpr: Math.min(full, 1), shadows: false },
      { dpr: 0.75, shadows: false },
    ];
  }
  private go(i: number) {
    this.at = i;
    this.skip = SETTLE;
    this.apply(this.steps[i]);
  }
  /** Tell it how long the last frame took, in seconds. */
  frame(s: number) {
    if (s > 0.4) return; // the tab was away
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.times.push(s);
    this.spent += s;
    const n = this.times.length;
    if (n < WINDOW && (n < FEWEST || this.spent < PATIENCE)) return;
    const typical = this.times.sort((a, b) => a - b)[n >> 1];
    this.times.length = this.spent = 0;
    if (this.settled) {
      // decided already: only think again if things got much worse since
      if (typical > Math.max(SLOW, this.settled * 1.35) && this.at < this.steps.length - 1) {
        this.settled = 0;
        this.seen = [];
      } else return;
    }
    this.seen[this.at] = typical;
    if (typical <= SLOW) return;
    if (this.at < this.steps.length - 1) return this.go(this.at + 1);
    // nothing left to give up: keep the best picture that was about as fast as the fastest one
    const best = Math.min(...this.seen.filter((v) => v)),
      pick = this.seen.findIndex((v) => v && v <= best * 1.08);
    this.settled = this.seen[pick];
    if (pick !== this.at) this.go(pick);
  }
}
