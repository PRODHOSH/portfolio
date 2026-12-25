import type { Controls } from './sim';
/** Keyboard, gamepad and touch all end up as the same five numbers. */
export class Input {
  keys = new Set<string>();
  stick = { x: 0, y: 0, on: false };
  touchPower = 0;
  touchBrake = false;
  invert = false;
  throttleTo: number | null = null;
  private rollReq = 0;
  enabled = true;
  private latch = true;
  private was: boolean[] = [];
  /** Turning your head: radians asked for since the last frame, and a zoom step. */
  look = { x: 0, y: 0, z: 0 };
  constructor(private onKey: (code: string) => void) {
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (this.enabled && /^(Arrow|Space)/.test(e.code) && !(e.target as HTMLElement)?.closest?.('button,a,[data-scroll]'))
        e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        if (e.code === 'KeyQ') this.rollReq = -1;
        if (e.code === 'KeyE') this.rollReq = 1;
        this.onKey(e.code);
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('visibilitychange', () => this.keys.clear());
  }
  /** Gamepad buttons that act like keys. */
  pads(mode: 'title' | 'fly' | 'explore') {
    const gp = navigator.getGamepads?.()[0];
    if (!gp) return;
    const now = gp.buttons.map((b) => b.pressed),
      hit = (i: number) => now[i] && !this.was[i],
      key = (c: string) => this.onKey(c);
    const w = this.was;
    this.was = now;
    if (!w.length) return;
    this.was = w;
    if (mode === 'title' && hit(0)) key('Enter');
    else if (mode === 'fly') {
      if (hit(3)) key('Enter');
    } else if (mode === 'explore') {
      if (hit(1) || hit(0)) key('Escape');
      if (hit(15) || hit(5)) key('ArrowRight');
      if (hit(14) || hit(4)) key('ArrowLeft');
    }
    if (mode !== 'title' && hit(9)) key('KeyM');
    this.was = now;
    const dz = (v: number) => (Math.abs(v ?? 0) < 0.16 ? 0 : v);
    this.look.x += dz(gp.axes[2]) * 0.045;
    this.look.y += dz(gp.axes[3]) * 0.03;
  }
  /** A small knock in the hand, where the device can do it. */
  buzz(ms: number, k = 0.6) {
    try {
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms);
      void navigator
        .getGamepads?.()[0]
        ?.vibrationActuator?.playEffect('dual-rumble', { duration: ms * 2, strongMagnitude: k, weakMagnitude: k * 0.6 });
    } catch {
      /* no motor */
    }
  }
  read(ground: boolean): Controls {
    const k = (...c: string[]) => (c.some((x) => this.keys.has(x)) ? 1 : 0);
    let turn = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'),
      pitch = k('ArrowUp', 'KeyW') - k('ArrowDown', 'KeyS'),
      power = k('ShiftLeft', 'ShiftRight'),
      brake = !!k('Space');
    if (this.stick.on) {
      turn = this.stick.x;
      pitch = this.stick.y;
    }
    if (this.touchPower) power = this.touchPower;
    if (this.touchBrake) brake = true;
    const gp = navigator.getGamepads?.()[0];
    if (gp) {
      const dz = (v: number) => (Math.abs(v) < 0.14 ? 0 : v),
        x = dz(gp.axes[0] ?? 0),
        y = dz(gp.axes[1] ?? 0);
      if (x || y) {
        turn = x;
        pitch = -y;
      }
      if (gp.buttons[7]?.pressed || gp.buttons[0]?.pressed) power = 1;
      if (gp.buttons[6]?.pressed || gp.buttons[1]?.pressed) brake = true;
      if (gp.buttons[5]?.pressed) this.rollReq = 1;
    }
    if (ground) this.latch = true;
    else if (Math.abs(pitch) < 0.2) this.latch = false; // "pull to climb" only counts once you are up and have let go
    const roll = this.rollReq;
    this.rollReq = 0;
    return { turn, pitch: this.invert && !this.latch ? -pitch : pitch, power, brake, roll, set: this.throttleTo };
  }
}
