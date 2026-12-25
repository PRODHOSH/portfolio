import { clamp } from '../core/math';
import { ISLANDS } from '../world/islands';
import { hooks, horn } from './hooks';
import { body, cv, inp, play, q, sim, ui } from './state';
import { begin, explore, fly, here, leave, place, wipe } from './travel';

/** Keys, looking around and the touch controls. */
export function onKey(k: string): void {
  if (body.classList.contains('plain') || body.classList.contains('loading')) return;
  if (ui.modal) return;
  if (play.mode === 'title') {
    if (k === 'Enter' && document.activeElement === body) begin();
    return;
  }
  if (k === 'KeyH') return horn();
  if (k === 'KeyP') return hooks.snap();
  if (play.space?.on) {
    if (/^(Digit|Numpad)[1-9]$/.test(k)) return hooks.goal(play.space.spots.filter((s) => s.planet)[+k.slice(-1) - 1].id);
    if (play.trip!.key(k)) return;
  }
  if (/^(Digit|Numpad)\d$/.test(k)) return fly(ISLANDS[(+k.slice(-1) + 9) % 10]);
  if (k === 'KeyM') return ui.dialog('map');
  if (k === 'KeyN') return hooks.time();
  if (play.mode === 'explore') {
    if (k === 'Escape') leave();
    else if (k === 'ArrowRight' || k === 'KeyD') ui.go(1);
    else if (k === 'ArrowLeft' || k === 'KeyA') ui.go(-1);
    return;
  }
  if (k === 'Escape') return ui.dialog('help');
  if (k === 'Enter' && document.activeElement === body) {
    const i = here();
    if (i && sim.speed < 3) explore(i);
  }
  if (k === 'KeyR') wipe(() => place(sim.nearest().island));
}

/** Look around like you would turn your head: two fingers on a trackpad, a mouse wheel, or drag the world. */
export function lookAround() {
  let drag = -1,
    dx0 = 0,
    dy0 = 0;

  const over3d = (e: Event) => !body.classList.contains('plain') && !(e.target as Element).closest?.('#card,dialog,#plain');

  addEventListener(
    'wheel',
    (e) => {
      if (!over3d(e)) return;
      e.preventDefault();
      if (play.mode === 'title') return;
      play.looked = true;
      const u = e.deltaMode ? 16 : 1;
      if (e.ctrlKey) inp.look.z += e.deltaY * 0.008;
      else {
        inp.look.x += e.deltaX * u * 0.0032;
        inp.look.y += clamp(e.deltaY * u, -90, 90) * 0.0022;
      }
    },
    { passive: false },
  );

  cv.addEventListener('pointerdown', (e) => {
    if (drag >= 0 || play.mode === 'title') return;
    drag = e.pointerId;
    dx0 = e.clientX;
    dy0 = e.clientY;
    try {
      cv.setPointerCapture(drag);
    } catch {
      /* pointer already gone */
    }
    cv.classList.add('drag');
  });

  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag) return;
    play.looked = true;
    const k = 3.6 / Math.min(innerWidth, 1100);
    inp.look.x -= (e.clientX - dx0) * k;
    inp.look.y += (e.clientY - dy0) * k * 0.7;
    dx0 = e.clientX;
    dy0 = e.clientY;
  });

  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    cv.addEventListener(n, (e) => {
      if (e.pointerId === drag) {
        drag = -1;
        cv.classList.remove('drag');
      }
    });
}

/** The thumb stick, the speed lever and the brake. */
export function thumbs() {
  const st = q('#stick'),
    pw = q('#power'),
    br = q('#brake');
  let id = -1,
    ox = 0,
    oy = 0;
  const R = 46,
    set = (x: number, y: number) => {
      st.style.setProperty('--x', `${x * R}px`);
      st.style.setProperty('--y', `${-y * R}px`);
    };
  const up = () => {
    id = -1;
    inp.stick = { x: 0, y: 0, on: false };
    set(0, 0);
  };
  st.addEventListener('pointerdown', (e) => {
    if (id >= 0) return;
    id = e.pointerId;
    try {
      st.setPointerCapture(id);
    } catch {
      /* pointer already gone */
    }
    ox = e.clientX;
    oy = e.clientY;
    inp.stick.on = true;
  });
  st.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const x = clamp((e.clientX - ox) / R, -1, 1),
      y = clamp((oy - e.clientY) / R, -1, 1),
      dz = (v: number) => (Math.abs(v) < 0.12 ? 0 : v);
    inp.stick = { x: dz(x), y: dz(y), on: true };
    set(x, y);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    st.addEventListener(n, (e) => {
      if (e.pointerId === id) up();
    });
  const power = (e: PointerEvent) => {
    const b = pw.getBoundingClientRect();
    inp.throttleTo = clamp((b.bottom - e.clientY) / b.height);
  };
  pw.addEventListener('pointerdown', (e) => {
    pw.setPointerCapture(e.pointerId);
    power(e);
  });
  pw.addEventListener('pointermove', (e) => {
    if (e.buttons) power(e);
  });
  for (const n of ['pointerup', 'pointercancel'] as const) pw.addEventListener(n, () => (inp.throttleTo = null));
  br.addEventListener('pointerdown', (e) => {
    br.setPointerCapture(e.pointerId);
    inp.touchBrake = true;
    br.classList.add('on');
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    br.addEventListener(n, () => {
      inp.touchBrake = false;
      br.classList.remove('on');
    });
  q('#horn').addEventListener('pointerdown', horn);
  addEventListener('blur', up);
}
