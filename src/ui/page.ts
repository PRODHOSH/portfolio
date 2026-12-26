import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { isSeason } from './season';

/** The movement on the page version. The page is complete without it; this is only loaded when somebody opens the page. */
const root = document.querySelector<HTMLElement>('#plain')!,
  $ = <T extends HTMLElement = HTMLElement>(s: string, b: ParentNode = root) => b.querySelector<T>(s)!,
  $$ = <T extends HTMLElement = HTMLElement>(s: string, b: ParentNode = root) => [...b.querySelectorAll<T>(s)];

/** A paper plane that is not paper: 24 views of the real model, 15 degrees apart. 0 looks at you, 6 flies right, 18 left. */
class Plane {
  el: HTMLElement;
  private b: HTMLElement;
  private at = -1;
  constructor(id: string) {
    this.el = $(`[data-plane="${id}"]`);
    this.b = $('b', this.el);
    this.look(5);
  }
  /** Which way it points, in steps of 15 degrees. */
  look(k: number) {
    const n = ((Math.round(k) % 24) + 24) % 24;
    if (n === this.at) return;
    this.at = n;
    this.b.style.backgroundPosition = `${(n % 6) * 20}% ${Math.floor(n / 6) * 33.3334}%`;
  }
}

/** Letters clatter round like a departures board before they settle. */
const SPIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const clatter = (li: HTMLElement, wait: number) => {
  const word = li.textContent!,
    w = li.offsetWidth;
  li.setAttribute('aria-label', word);
  li.style.width = `${w + 1}px`;
  li.style.whiteSpace = 'nowrap';
  li.style.overflow = 'hidden';
  gsap.to(
    { n: 0 },
    {
      n: word.length,
      delay: wait,
      duration: 0.35 + word.length * 0.045,
      ease: 'none',
      onUpdate() {
        const n = Math.floor((this.targets()[0] as { n: number }).n);
        li.textContent = [...word]
          .map((c, i) => (i < n || c === ' ' ? c : SPIN[Math.floor(Math.random() * SPIN.length)]))
          .join('');
      },
      onComplete() {
        li.textContent = word;
        li.removeAttribute('style');
      },
    },
  );
};

function copyButtons() {
  root.addEventListener('click', async (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-clip]');
    if (!b) return;
    const s = $('span', b);
    try {
      await navigator.clipboard.writeText(b.dataset.clip!);
      s.textContent = 'Copied';
    } catch {
      getSelection()?.selectAllChildren($('code', b));
      s.textContent = 'Selected';
    }
    setTimeout(() => (s.textContent = 'Copy'), 1600);
  });
}

/** The menu in the top bar of a small screen closes after a choice, a tap elsewhere or Escape. */
function jumpMenu() {
  const m = $<HTMLDetailsElement>('.jump');
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (m.open && (!m.contains(t) || t.closest('.jump a, .jump button'))) m.open = false;
  });
  m.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !m.open) return;
    m.open = false;
    $('summary', m).focus();
  });
}

/** On a phone a long list starts with its first few rows and a button for the rest. Wide screens always show all of it. */
function fold(list: HTMLElement, keep: number, what: string) {
  const extra = [...list.children].slice(keep) as HTMLElement[];
  if (!extra.length) return;
  extra.forEach((li) => li.classList.add('extra'));
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn quiet unfold';
  b.textContent = `Show ${extra.length} more ${what}`;
  b.addEventListener('click', () => {
    extra.forEach((li) => li.classList.remove('extra'));
    b.remove();
    extra[0].tabIndex = -1;
    extra[0].focus({ preventScroll: true });
    ScrollTrigger.refresh();
  });
  list.after(b);
}

/** A big picture of the project beside the pointer while it is over the list. */
function peek() {
  const box = document.createElement('div');
  box.id = 'peek';
  box.innerHTML = '<img alt="">';
  root.append(box);
  const img = $<HTMLImageElement>('img', box),
    x = gsap.quickTo(box, 'x', { duration: 0.5, ease: 'power3' }),
    y = gsap.quickTo(box, 'y', { duration: 0.5, ease: 'power3' }),
    r = gsap.quickTo(box, 'rotation', { duration: 0.6, ease: 'power3' }),
    list = $('.index');
  let on: Element | null = null,
    lx = 0,
    rest: ReturnType<typeof setTimeout>;
  const hide = () => {
    on = null;
    gsap.to(box, { autoAlpha: 0, scale: 0.8, duration: 0.25, ease: 'power2.in', overwrite: 'auto' });
  };
  list.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const li = (e.target as Element).closest<HTMLElement>('li'),
      H = box.offsetHeight,
      left = e.clientX + 32,
      top = Math.max(84, Math.min(innerHeight - H - 12, e.clientY - H / 2));
    // it shows for the name; over the words and links it would be in the way
    if (!li || e.clientX > li.getBoundingClientRect().left + li.offsetWidth * 0.42) return hide();
    if (!on) gsap.set(box, { x: left, y: top, scale: 0.8 });
    if (on !== li) {
      on = li;
      img.src = li.dataset.print!;
      gsap.to(box, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)', overwrite: 'auto' });
    }
    x(left);
    y(top);
    r(Math.max(-8, Math.min(8, (e.clientX - lx) * 0.5)));
    lx = e.clientX;
    clearTimeout(rest);
    rest = setTimeout(() => r(0), 90);
  });
  list.addEventListener('pointerleave', hide);
  addEventListener('scroll', () => on && hide(), { passive: true });
}

function hero(wide: boolean) {
  const p = new Plane('hero'),
    top = $('.hero'),
    h1 = $('h1');
  const words = new SplitText(h1, { type: 'lines', mask: 'lines', linesClass: 'ln' });
  gsap.from(words.lines, { yPercent: 105, duration: 1, stagger: 0.09, ease: 'power4.out' });
  gsap.from($$('.hero .lead, .hero .cta'), { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.1, delay: 0.45, ease: 'power3.out' });
  gsap.from('.hero .wave', { yPercent: 55, duration: 1.8, ease: 'power3.out' });
  // it comes in from the left, big and close, and settles over the mountain
  const s = { k: 9 };
  gsap.from(p.el, { x: () => -innerWidth * 0.9, y: 160, scale: 1.7, duration: 2.6, ease: 'power3.out', delay: 0.2 });
  gsap.to(s, { k: 4, duration: 2.8, ease: 'power2.inOut', onUpdate: () => p.look(s.k) });
  gsap.to('.hero .plane b', { y: -12, rotation: -2.5, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  gsap.to('.hero .wave', { x: 14, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  // the sea stays behind, the wave rises, the plane pulls away
  const st = { trigger: top, start: 'top top+=72', end: 'bottom top', scrub: 0.4 };
  gsap.to('.hero .sea', { yPercent: 11, ease: 'none', scrollTrigger: st });
  gsap.fromTo('.hero .wave', { scale: 1 }, { scale: 1.24, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: st });
  gsap.to($$('.hero .w > *'), { y: 90, ease: 'none', scrollTrigger: st });
  if (wide)
    top.addEventListener('pointermove', (e) => {
      if (gsap.isTweening(s)) return;
      const b = p.el.getBoundingClientRect(),
        d = (e.clientX - b.left - b.width / 2) / innerWidth;
      p.look(d * 9); // it looks where you point
      gsap.to(p.el, { rotation: Math.max(-14, Math.min(14, d * 18)), duration: 0.8, ease: 'power2.out' });
    });
}

/** Headings rise out of their own line, once. */
function headings() {
  for (const h of $$('h2')) {
    const s = new SplitText(h, { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.from(s.lines, {
      yPercent: 105,
      duration: 0.9,
      stagger: 0.09,
      ease: 'power4.out',
      scrollTrigger: { trigger: h, start: 'top 86%' },
    });
  }
}

function who() {
  const s = new SplitText($('.iam'), { type: 'words', aria: 'none' });
  gsap.from(s.words, {
    // pale, but never too pale to read
    opacity: 0.55,
    stagger: 0.08,
    ease: 'none',
    scrollTrigger: { trigger: '.iam', start: 'top 78%', end: 'bottom 48%', scrub: 0.3 },
  });
  for (const d of $$('[data-count]')) {
    const to = +d.dataset.count!,
      n = { v: 0 };
    gsap.to(n, {
      v: to,
      duration: 1.3,
      ease: 'power2.out',
      scrollTrigger: { trigger: d, start: 'top 90%' },
      onUpdate: () => {
        d.textContent = Math.round(n.v) + d.dataset.after!;
      },
    });
  }
}

/** Each project slides over the one before it, which sinks back a little. */
function deck() {
  const all = $$('.panel');
  // tabbing to a link brings its card to the front, instead of leaving the focus behind the next one
  $('.deck').addEventListener('focusin', (e) => {
    const to = e.target as HTMLElement,
      at = all.indexOf(to.closest<HTMLElement>('.panel')!);
    if (at < 0 || !to.matches(':focus-visible')) return;
    if (getComputedStyle(all[at]).position !== 'sticky') return to.scrollIntoView({ block: 'center', behavior: 'instant' });
    const top = all.slice(0, at).reduce((y, p) => y + p.offsetHeight, $('.deck').getBoundingClientRect().top + scrollY);
    scrollTo({ top: top - $('.bar').offsetHeight, behavior: 'instant' });
  });
  if (getComputedStyle(all[0]).position !== 'sticky') return;
  all.forEach((p, i) => {
    gsap.from($$(':scope > div > *', p), {
      y: 40,
      autoAlpha: 0,
      stagger: 0.06,
      duration: 0.7,
      ease: 'power3.out',
      scrollTrigger: { trigger: p, start: 'top 55%' },
    });
    gsap.fromTo(
      $(':scope > img', p),
      { scale: 1.18 },
      { scale: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'top top', scrub: true } },
    );
    const next = all[i + 1];
    if (next)
      gsap.to(p, {
        scale: 0.93,
        borderRadius: 28,
        ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top+=72', scrub: true },
      });
  });
}

function lists() {
  const rise = (sel: string, y = 36) =>
    ScrollTrigger.batch($$(sel), {
      start: 'top 90%',
      once: true,
      onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', overwrite: true }),
    }) && gsap.set($$(sel), { autoAlpha: 0, y });
  rise('.index li');
  rise('.tools li', 60);
  rise('.side li, .two li', 24);
  rise('.wins li', 48);
  // the rosettes swing on their threads as they come into view, and again when touched
  for (const h of $$('.wins li')) {
    const swing = () =>
      gsap.fromTo(
        $('.hang', h),
        { rotation: 9 },
        { rotation: 0, duration: 2.4, ease: 'elastic.out(1.1, 0.22)', overwrite: true },
      );
    ScrollTrigger.create({ trigger: h, start: 'top 84%', once: true, onEnter: swing });
    h.addEventListener('pointerenter', swing);
  }
  for (const li of $$('.svc li'))
    gsap.from($('h3', li), {
      xPercent: -9,
      opacity: 0.12,
      ease: 'none',
      scrollTrigger: { trigger: li, start: 'top 96%', end: 'top 66%', scrub: 0.3 },
    });
  gsap.from('.me .pic img', {
    scale: 1.25,
    ease: 'none',
    scrollTrigger: { trigger: '.me', start: 'top bottom', end: 'bottom 40%', scrub: true },
  });
  const flaps = $$('.flaps li');
  ScrollTrigger.create({
    trigger: '.flaps',
    start: 'top 82%',
    once: true,
    onEnter: () => flaps.forEach((li, i) => clatter(li, i * 0.035)),
  });
}

/** How a project goes: the plane flies the dotted line past the four steps. */
function route() {
  const p = new Plane('route'),
    box = $('.route'),
    line = box.querySelector<SVGPathElement>('.dash')!,
    svg = box.querySelector('svg')!;
  if (!svg.getBoundingClientRect().width) {
    p.look(2);
    gsap.fromTo(
      p.el,
      { y: 20 },
      {
        y: () => box.offsetHeight - 40,
        ease: 'none',
        scrollTrigger: { trigger: box, start: 'top 60%', end: 'bottom 55%', scrub: 0.4, invalidateOnRefresh: true },
      },
    );
    return;
  }
  const L = line.getTotalLength(),
    s = { t: 0.03 };
  const put = () => {
    const kx = svg.clientWidth / 1200,
      a = line.getPointAtLength(s.t * L),
      b = line.getPointAtLength(Math.min(1, s.t + 0.01) * L);
    p.look(5);
    gsap.set(p.el, { x: a.x * kx, y: a.y, rotation: (Math.atan2(b.y - a.y, (b.x - a.x) * kx) * 180) / Math.PI });
  };
  put();
  gsap.to(s, {
    t: 0.985,
    ease: 'none',
    onUpdate: put,
    scrollTrigger: { trigger: box, start: 'top 85%', end: 'bottom 45%', scrub: 0.5, onRefresh: put },
  });
}

/** The climb: as each role passes, its camp lights up and the plane flies up beside it. */
function climb() {
  const p = new Plane('hill'),
    camps = $$('.hill a'),
    jobs = $$('.jobs li');
  const go = (i: number) => {
    camps.forEach((c, k) => c.classList.toggle('on', k === i));
    const x = parseFloat(camps[i].style.left),
      right = x > 50;
    p.look(right ? 20 : 4);
    gsap.to(p.el, {
      left: `${right ? x + 19 : x - 19}%`,
      top: camps[i].style.top,
      duration: 0.9,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });
  };
  go(0);
  gsap.to($('b', p.el), { y: -7, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  jobs.forEach((j, i) =>
    ScrollTrigger.create({ trigger: j, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => s.isActive && go(i) }),
  );
}

function call() {
  const p = new Plane('call'),
    s = { k: 8 };
  gsap.to(s, {
    k: 2,
    ease: 'none',
    onUpdate: () => p.look(s.k),
    scrollTrigger: { trigger: '.p-contact', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 },
  });
  gsap.fromTo(
    p.el,
    { xPercent: -150, yPercent: 70, rotation: -14, scale: 0.6 },
    {
      xPercent: 0,
      yPercent: 0,
      rotation: 0,
      scale: 1,
      ease: 'power1.out',
      scrollTrigger: { trigger: '.p-contact', start: 'top 90%', end: 'bottom bottom', scrub: 0.6 },
    },
  );
  gsap.to($('b', p.el), { y: -14, rotation: 2, duration: 2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
}

let made = false;
/** Called every time the page is shown. */
export async function show() {
  if (made) return ScrollTrigger.refresh();
  made = true;
  copyButtons();
  jumpMenu();
  fold($('.index'), 5, 'projects');
  $$('.side ul').forEach((l) => fold(l, 2, 'roles'));
  if (isSeason()) for (const i of $$<HTMLImageElement>('[data-xmas]')) i.src = i.dataset.xmas!;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  // the opening waits a moment for its pictures, but not for long
  await Promise.race([
    Promise.all([document.fonts.ready, ...$$<HTMLImageElement>('.hero img').map((i) => i.decode().catch(() => 0))]),
    new Promise((ok) => setTimeout(ok, 1500)),
  ]);
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const wide = matchMedia('(hover:hover) and (min-width:861px)').matches;
  hero(wide);
  headings();
  who();
  deck();
  lists();
  route();
  climb();
  call();
  if (wide) peek();
  const at = location.hash.startsWith('#p-') && document.querySelector(location.hash);
  if (at) at.scrollIntoView();
}
