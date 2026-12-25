import gsap from 'gsap';
import { PCFShadowMap, WebGLRenderer } from 'three';
import { products, projects } from './content';
import { Input } from './flight/input';
import { PlaneModel, Ribbon } from './flight/plane';
import { lookAround, onKey, thumbs } from './game/controls';
import { expose } from './game/dev';
import { floatBottles } from './game/bottles';
import { dressed, hooks } from './game/hooks';
import { draw, step } from './game/loop';
import { toSpace } from './game/orbit';
import { Quality } from './game/quality';
import { dpr, resize, setDpr } from './game/stage';
import {
  body,
  cv,
  fire,
  guide,
  inp,
  jump,
  plane,
  play,
  post,
  provide,
  q,
  r,
  reduced,
  ribbons,
  rig,
  sim,
  small,
  snd,
  touch,
  ui,
  w,
} from './game/state';
import { begin, explore, openNow, openSun, place } from './game/travel';
import { dress } from './game/weather';
import { logoUrl, thumbUrl } from './ui/sections';
import { save } from './play/save';
import { UI } from './ui/ui';
import { showPage } from './ui/view';
import { Fire, Jump, Spikes } from './world/fx';
import { Guide } from './world/guide';
import { byId, type IslandId } from './world/islands';
import { Post } from './world/post';
import { setMood } from './world/time';
import { World } from './world/world';
import { isSeason } from './ui/season';

/** No 3D here, or it broke: show the whole portfolio as an ordinary page and take away the ways into the game. */
export function plainOnly() {
  body.classList.remove('loading');
  showPage();
  document.querySelectorAll('[data-play]').forEach((b) => b.remove());
}

/** Let the browser paint and answer clicks between two slices of work. */
const breathe = () =>
  new Promise<void>((ok) => {
    const t = setTimeout(ok, 40);
    requestAnimationFrame(() => {
      clearTimeout(t);
      setTimeout(ok, 0);
    });
  });

/** Build the islands, piece by piece, filling the bar on the start button. */
async function build(progress: (v: number) => void) {
  await Promise.all(['64px "Bungee"', '64px "Dela Gothic One"'].map((f) => document.fonts.load(f, 'A').catch(() => [])));
  progress(0.05);
  const world = new World(small ? 0.5 : 1),
    names = new Set([...projects, ...products].map((x) => x.name));
  provide({ w: world });
  const picture = (n: string) => {
    if (names.has(n)) return w.signs.slot(thumbUrl(n), 256, 256);
    if (/\.\w+$/.test(n)) return w.signs.slot(logoUrl(n), 192, 192, '#ffffff');
    return undefined;
  };
  await w.build(picture, small ? 0.55 : 1, small ? 1024 : 2048, async (v) => {
    progress(v);
    await breathe();
  });
  sim.solids = w.solids;
  provide({
    post: new Post(r, small ? 2 : 4),
    plane: new PlaneModel(w.mat, w.signMat, w.signs),
    ribbons: [new Ribbon([0.98, 0.94, 0.84]), new Ribbon([0.98, 0.94, 0.84])],
    jump: new Jump(new Spikes(small ? 190 : 340)),
    fire: new Fire(),
    guide: new Guide(w.mat),
  });
}

/** Go where the address says: straight to space, or to an island. */
function follow(first: boolean) {
  const at = location.hash.slice(1);
  if (at === 'space') return toSpace();
  const i = byId[at as IslandId];
  if (!i) return;
  if (!first) return openNow(i);
  begin();
  place(i);
  explore(i);
}

export async function boot() {
  gsap.ticker.lagSmoothing(0); // animations follow the clock, so a slow machine never sits on blank paper
  if (touch) body.classList.add('touch');
  try {
    provide({ r: new WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }) });
  } catch {
    return plainOnly();
  }
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    showPage();
  });
  cv.addEventListener('webglcontextrestored', () => location.reload());
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  snd.on = !save.mute;
  snd.tune = !save.still;
  provide({ inp: new Input(onKey), ui: new UI(hooks) });
  rig.calm = save.calm ?? reduced;
  inp.invert = !!save.inv;

  const bar = q<HTMLButtonElement>('#begin'),
    progress = (v: number) => bar.style.setProperty('--p', v.toFixed(3));
  await build(progress);
  plane.g.add(fire.g);
  w.scene.add(plane.g, guide.g, jump.spikes.mesh, ...ribbons.map((x) => x.mesh));
  dressed();
  setMood('day', true);
  ui.clock('day');
  const forced = new URLSearchParams(location.search).get('xmas');
  dress(forced ? forced !== '0' : (save.xmas ?? isSeason()));
  resize();
  rig.pos.copy(rig.shot!.cam);
  rig.look.copy(rig.shot!.look);

  // first picture
  step(1 / 60);
  await post.warm(w.scene, rig.cam);
  draw();
  progress(1);
  body.classList.remove('loading');
  bar.disabled = false;
  cv.style.setProperty('--sx', innerHeight > innerWidth ? '50%' : '62%');
  if (reduced) cv.style.clipPath = 'none';
  else openSun(1.7, 'power2.inOut');
  void w.signs.fill();
  void ui.later();
  floatBottles();

  // everything that reacts to the page
  let last = performance.now(),
    queued = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(resize);
  });
  document.addEventListener('visibilitychange', () => {
    snd.hush(document.hidden);
    last = performance.now();
  });
  addEventListener('hashchange', () => follow(false));
  lookAround();
  if (touch) thumbs();

  const quality = new Quality(dpr, (s) => {
    setDpr(s.dpr);
    w.sun.castShadow = s.shadows;
  });
  r.setAnimationLoop(() => {
    const now = performance.now(),
      raw = (now - last) / 1000;
    last = now;
    if (body.classList.contains('plain') || document.hidden) return;
    step(Math.min(0.05, raw));
    draw();
    if (play.time > 2.5) quality.frame(raw);
  });
  follow(true);
  if (import.meta.env.DEV) expose();
}
