import gsap from 'gsap';
import { SECRETS } from '../play/sightings';
import { Vector3, type PerspectiveCamera } from 'three';
import { clamp } from '../core/math';
import { byId, ISLANDS, type Island, type IslandId } from '../world/islands';
import { persist, save } from '../play/save';
import type { TrialId } from '../play/trials';
import { Club, medalSvg } from './club';
import { SECTIONS } from './sections';
import { stampSvg } from './stamp';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
/** For the things that change while you fly: look each one up once, and touch the page only when the value is new. */
const kept = new Map<string, HTMLElement>();
const at = (s: string) => {
  let e = kept.get(s);
  if (!e) kept.set(s, (e = $(s)));
  return e;
};
const write = (s: string, text: string) => {
  const e = at(s);
  if (e.textContent !== text) e.textContent = text;
};
const vars = new Map<string, string>();
const setVar = (s: string, name: string, v: string) => {
  if (vars.get(s + name) === v) return;
  vars.set(s + name, v);
  at(s).style.setProperty(name, v);
};
const MAP = 'map.webp';
type Spot = { id: string; name: string; r: number; pos: Vector3; planet: boolean };
export type Hooks = {
  begin(): void;
  plain(on: boolean): void;
  fly(i: Island): void;
  open(i: Island): void;
  stop(i: Island, n: number): void;
  home(): void;
  cool(): void;
  space(): void;
  goal(id: string): void;
  /** Go to a challenge and start it. */
  play(id: TrialId): void;
  /** New paint or a new flag. */
  dressed(): void;
  /** Somebody left a note somewhere. */
  left(place: string, text: string, name: string): void;
  /** Take a picture. */
  snap(): void;
  leave(): void;
  takeoff(): void;
  time(m?: string): void;
  sound(on: boolean): void;
  music(on: boolean): void;
  calm(v: boolean): void;
  invert(v: boolean): void;
  rain(v: boolean): void;
  xmas(v: boolean): void;
  sfx: { tap(): void; tick(): void; page(): void; stamp(): void };
};
export class UI {
  island: Island | null = null;
  n = 0;
  private hintT = '';
  private labels = new Map<IslandId, HTMLElement>();
  /** The painted map, small, for the round radar. Loaded once the game is up. */
  private chart: ImageBitmap | null = null;
  private dialogs = $$<HTMLDialogElement>('dialog');
  private order = ISLANDS.map((i) => ({ i, d: 0, on: false }));
  private far: { s: Spot; d: number }[] = [];
  private shown: number[] = [];
  private rc = $<HTMLCanvasElement>('#radar canvas').getContext('2d')!;
  private gridOn = false;
  private typer = 0;
  private tl?: gsap.core.Timeline;
  private club: Club;
  constructor(public h: Hooks) {
    this.club = new Club({
      dialog: (id) => this.dialog(id),
      close: () => this.closeAll(),
      play: (id) => h.play(id),
      dressed: () => h.dressed(),
      left: (...a) => h.left(...a),
    });
    const on = (s: string, f: (e: Event) => void) => $(s).addEventListener('click', f);
    // A mouse click must not leave a button focused, or Space would press it again instead of braking.
    $('#ui').addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button');
      if (b) {
        h.sfx.tap();
        if ((e as MouseEvent).detail > 0 && b.closest('#hud,#labels')) b.blur();
      }
    });
    on('#begin', () => h.begin());
    $$('[data-plain]').forEach((b) =>
      b.addEventListener('click', () => {
        this.closeAll();
        h.plain(true);
      }),
    );
    document.addEventListener('click', (e) => {
      const t = e.target as Element;
      if (t.closest('[data-play]')) h.plain(false);
      const c = t.closest<HTMLElement>('[data-copy]');
      if (c) void this.copy(c);
      const pg = t.closest<HTMLElement>('[data-page]');
      if (pg && +pg.dataset.page! !== this.n) this.show(+pg.dataset.page!, +pg.dataset.page! > this.n ? 1 : -1);
      const g = t.closest<HTMLElement>('[data-go]');
      if (g) h.fly(byId[g.dataset.go as IslandId]);
    });
    $$('[data-open]').forEach((b) => b.addEventListener('click', () => this.dialog(b.dataset.open!)));
    $$('[data-snap]').forEach((b) =>
      b.addEventListener('click', () => {
        this.closeAll();
        h.snap();
      }),
    );
    on('#dest', () => (this.up ? h.home() : this.dialog('map')));
    $('#cool').addEventListener('click', () => {
      h.cool();
      ($('#cool') as HTMLButtonElement).blur();
    });
    $('[data-space]').addEventListener('click', () => {
      this.closeAll();
      h.space();
    });
    $('[data-notes]').addEventListener('click', () => this.notes('sea', ''));
    for (const d of $$<HTMLDialogElement>('dialog')) {
      d.addEventListener('click', (e) => {
        if (e.target === d || (e.target as Element).closest('[data-close]')) d.close();
      });
    }
    on('#hire', () => h.open(byId.contact));
    on('#leave', () => h.leave());
    on('#takeoff', () => h.takeoff());
    on('#prev', () => this.go(-1));
    on('#next', () => this.go(1));
    on('#all', () => this.grid(!this.gridOn));
    const snd = (v: boolean) => {
      save.mute = !v;
      persist();
      $<HTMLInputElement>('#s-music').checked = v;
      $<HTMLInputElement>('#s-tune').disabled = !v;
      h.sound(v);
    };
    const box = (id: string, v: boolean, f: (v: boolean) => void) => {
      const b = $<HTMLInputElement>(id);
      b.checked = v;
      b.addEventListener('change', () => f(b.checked));
    };
    box('#s-calm', !!save.calm, (v) => {
      save.calm = v;
      persist();
      h.calm(v);
    });
    box('#s-inv', !!save.inv, (v) => {
      save.inv = v;
      persist();
      h.invert(v);
    });
    box('#s-music', !save.mute, snd);
    $<HTMLInputElement>('#s-tune').disabled = !!save.mute;
    box('#s-tune', !!save.tune, (v) => {
      save.tune = v;
      persist();
      h.music(v);
    });
    $$<HTMLInputElement>('[name=time]').forEach((r) => r.addEventListener('change', () => h.time(r.value)));
    $$<HTMLInputElement>('[name=sky]').forEach((r) =>
      r.addEventListener('change', () => {
        this.pick('sky', r.value);
        h.xmas(r.value === 'xmas');
        h.rain(r.value === 'rain');
        this.pick('sky', r.value);
      }),
    );
    // swipe between pages on phones
    let sx = 0,
      sy = 0;
    const card = $('#card');
    card.addEventListener(
      'touchstart',
      (e) => {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      },
      { passive: true },
    );
    card.addEventListener(
      'touchend',
      (e) => {
        const dx = e.changedTouches[0].clientX - sx,
          dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 60 && Math.abs(dy) < 45) this.go(dx < 0 ? 1 : -1);
      },
      { passive: true },
    );
    for (const i of ISLANDS) {
      const b = document.createElement('button');
      b.className = 'label';
      b.type = 'button';
      b.tabIndex = -1;
      b.innerHTML = `<span>${i.title}<small>${i.place}</small></span>`;
      b.addEventListener('click', () => h.fly(i));
      b.style.visibility = 'hidden';
      $('#labels').append(b);
      this.labels.set(i.id, b);
    }
    this.book();
  }
  /** Fetch what the first screen does not need. */
  async later() {
    try {
      // from the file itself, not from an <img>: that way it is unpacked away from the main thread
      const file = await (await fetch(MAP)).blob();
      this.chart = await createImageBitmap(file, { resizeWidth: 900, resizeHeight: 750, resizeQuality: 'high' });
    } catch {
      /* the radar works without its picture */
    }
  }
  private pick(name: string, v: string) {
    const r = $<HTMLInputElement>(`[name=${name}][value=${v}]`);
    if (r) r.checked = true;
  }
  private raining = false;
  private snowy = false;
  weather(v: boolean) {
    this.raining = v;
    this.pick('sky', this.snowy ? 'xmas' : v ? 'rain' : 'clear');
  }
  season(v: boolean) {
    this.snowy = v;
    this.weather(this.raining);
  }
  clock(m: string) {
    this.pick('time', m);
  }
  get modal() {
    return this.dialogs.some((d) => d.open);
  }
  closeAll() {
    $$<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
  }
  dialog(id: string) {
    const d = $<HTMLDialogElement>('#' + id);
    if (d.open) return d.close();
    this.closeAll();
    if (id === 'map') this.map();
    if (id === 'stamps') this.book();
    if (id === 'games') this.club.games();
    if (id === 'hangar') this.club.hangar();
    this.h.sfx.page();
    d.showModal();
  }
  /** What people wrote here, and room for your own. */
  notes(place: string, name: string) {
    void this.club.notes(place, name);
  }
  /** The leaderboard of one challenge. */
  scores(id: TrialId) {
    this.dialog('games');
    void this.club.one(id, true);
  }
  /** What the round button under the right thumb says. */
  brake(t = 'Slow') {
    write('#brake', t);
  }
  private async copy(b: HTMLElement) {
    const s = b.querySelector('span'),
      was = s?.textContent;
    try {
      await navigator.clipboard.writeText(b.dataset.copy!);
      if (s) s.textContent = 'Copied';
    } catch {
      const r = document.createRange();
      r.selectNodeContents(b.querySelector('code') ?? b);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(r);
      if (s) s.textContent = 'Press Ctrl or Cmd C';
    }
    this.h.sfx.tick();
    setTimeout(() => {
      if (s && was) s.textContent = was;
    }, 1800);
  }

  /* ---------- section cards ---------- */
  open(i: Island, n = 0) {
    this.island = i;
    this.gridOn = false;
    const c = $('#card'),
      s = SECTIONS[i.id];
    c.dataset.kind = s.kind;
    c.hidden = false;
    document.body.classList.add('exploring');
    $('#all').hidden = !s.all;
    $('#all').textContent = s.all ?? '';
    this.show(n, 0);
    const up = innerWidth <= 760 && innerHeight > innerWidth;
    gsap.fromTo(c, up ? { yPercent: 110, rotation: 1.5 } : { xPercent: 112, rotation: 4 }, {
      xPercent: 0,
      yPercent: 0,
      rotation: 0,
      duration: 0.75,
      ease: 'back.out(1.25)',
    });
    c.focus({ preventScroll: true });
    const bd = $$('.badge', c);
    if (bd.length) {
      gsap.fromTo(
        bd,
        { y: -70, rotation: -24, opacity: 0 },
        {
          y: 0,
          rotation: 0,
          opacity: 1,
          duration: 0.55,
          delay: 0.45,
          stagger: 0.07,
          ease: 'back.out(1.8)',
          clearProps: 'transform,opacity',
        },
      );
      bd.forEach((_, q) =>
        setTimeout(
          () => {
            if (this.island === i) this.h.sfx.tick();
          },
          520 + q * 70,
        ),
      );
    }
    this.h.sfx.page();
  }
  close() {
    if (!this.island) return;
    this.island = null;
    clearInterval(this.typer);
    const c = $('#card'),
      up = innerWidth <= 760 && innerHeight > innerWidth;
    document.body.classList.remove('exploring');
    gsap.to(c, {
      ...(up ? { yPercent: 112 } : { xPercent: 115, rotation: 3 }),
      duration: 0.38,
      ease: 'power2.in',
      onComplete: () => {
        if (!this.island) c.hidden = true;
      },
    });
    (document.activeElement as HTMLElement)?.blur?.();
  }
  go(d: number) {
    const i = this.island;
    if (!i) return;
    const len = SECTIONS[i.id].pages.length;
    if (len < 2 && !this.gridOn) return;
    this.gridOn = false;
    this.show((this.n + d + len) % len, d);
  }
  private show(n: number, d: number) {
    const i = this.island!,
      s = SECTIONS[i.id],
      p = s.pages[n],
      b = $('.body');
    this.n = n;
    clearInterval(this.typer);
    $('.kicker').textContent = p.kicker ?? i.title;
    $('#card-t').textContent = p.title;
    b.innerHTML = p.html;
    b.scrollTop = 0;
    const many = s.pages.length > 1;
    for (const q of ['#prev', '#next', '#pos']) $(q).hidden = !many;
    $('#pos').textContent = `${n + 1} / ${s.pages.length}`;
    if (s.all) $('#all').textContent = s.all;
    this.h.stop(i, n);
    b.querySelectorAll('img').forEach((m) => m.addEventListener('error', () => (m.style.visibility = 'hidden'), { once: true }));
    if (d) {
      this.h.sfx.page();
      gsap.fromTo(
        [$('#card header > div'), ...b.children],
        { x: d * 46, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.42, stagger: 0.035, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
    }
    const say = b.querySelector<HTMLElement>('.say');
    if (say && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const t = say.textContent!;
      let k = 0;
      const u = document.createElement('u'),
        v = document.createElement('span');
      say.setAttribute('aria-label', t);
      say.replaceChildren(v, u);
      u.textContent = t;
      const end = () => {
        clearInterval(this.typer);
        say.textContent = t;
      };
      this.typer = window.setInterval(() => {
        k += 2;
        v.textContent = t.slice(0, k);
        u.textContent = t.slice(k);
        if (k % 6 === 0) this.h.sfx.tick();
        if (k >= t.length) end();
      }, 24);
      say.addEventListener('click', end, { once: true });
    }
    const flaps = $$('.flap', b);
    if (flaps.length) {
      const A = 'ABCDEFGHIKLMNOPRSTUVY';
      let k = 0;
      flaps.forEach((f) => f.setAttribute('aria-label', f.dataset.t!));
      this.typer = window.setInterval(() => {
        k++;
        flaps.forEach((f, q) => {
          const t = f.dataset.t!,
            on = k - q * 0.7;
          f.textContent =
            on > 9 ? t : on < 0 ? '\u00a0' : [...t].map((c, z) => (z < on - 3 ? c : A[(k * 7 + z * 5 + q) % A.length])).join('');
        });
        if (k % 2) this.h.sfx.tick();
        if (k > flaps.length * 0.7 + 10) clearInterval(this.typer);
      }, 48);
    }
  }
  private grid(v: boolean) {
    const s = SECTIONS[this.island!.id];
    this.gridOn = v;
    if (!v) return this.show(this.n, 0);
    const b = $('.body');
    $('.kicker').textContent = this.island!.title;
    $('#card-t').textContent = `All ${s.pages.length} projects`;
    $('#all').textContent = 'Back';
    b.innerHTML = `<div class="grid">${s.pages.map((p, i) => `<button type="button" data-i="${i}"><img src="${p.thumb}" alt="" width="160" height="160" loading="lazy"><span>${p.title}</span></button>`).join('')}</div>`;
    b.scrollTop = 0;
    $$('.grid button', b).forEach((q) =>
      q.addEventListener('click', () => {
        this.gridOn = false;
        this.show(+q.dataset.i!, 1);
      }),
    );
  }

  /* ---------- map and stamp book ---------- */
  plane = { x: 0, z: 0, yaw: 0 };
  private map() {
    const X0 = -1000,
      Y0 = -900,
      W = 1800,
      H = 1500,
      pc = (x: number, z: number) => `left:${(((x - X0) / W) * 100).toFixed(2)}%;top:${(((z - Y0) / H) * 100).toFixed(2)}%`,
      n = Object.keys(save.stamps).length,
      P = this.plane,
      chart = $('.m-chart'),
      secs = (i: Island) => Math.round(7 + Math.hypot(i.x - P.x, i.z - P.z) / 95);
    chart.innerHTML = `<img src="${MAP}" alt="Map of the ten islands from above" width="1800" height="1500"><svg viewBox="${X0} ${Y0} ${W} ${H}" aria-hidden="true"><path class="route"/><g transform="translate(${P.x} ${P.z}) rotate(${(180 - (P.yaw * 180) / Math.PI).toFixed(0)})"><path class="me" d="M0-46C9-35 9-16 9-11L49 8v13L9 13 7 32l13 11v8L0 46-20 51v-8L-7 32-9 13-49 21V8L-9-11c0-5 0-24 9-35Z"/></g></svg>${ISLANDS.map((i) => `<button type="button" class="pin${save.stamps[i.id] ? ' got' : ''}" data-id="${i.id}" data-f="${i.id}" tabindex="-1" style="${pc(i.x + (i.id === 'awards' ? 22 : 0), i.z + (i.snow ? 224 : i.r * 0.98))}"><i>${i.n}</i><span>${i.title}</span></button>`).join('')}`;
    $('.m-note').textContent =
      n === ISLANDS.length
        ? 'Every island is stamped. Go wherever you like.'
        : `Pick an island and the plane flies you there. ${n ? `${ISLANDS.length - n} left to stamp.` : 'Each one has a stamp for you.'}`;
    $('.m-list').innerHTML = ISLANDS.map(
      (i) =>
        `<li data-id="${i.id}"><button type="button" class="go" data-f="${i.id}"><i aria-hidden="true">${i.n}</i><span><b>${i.title}</b><small>${i.place}, ${secs(i)}&nbsp;s&nbsp;away</small></span>${save.stamps[i.id] ? '<em>Stamped</em>' : ''}</button><button type="button" class="now" data-o="${i.id}" aria-label="Open ${i.title} without flying">Open</button></li>`,
    ).join('');
    const mark = (id?: string) => {
      $$('#map [data-id]').forEach((e) => e.classList.toggle('on', e.dataset.id === id));
      const i = id ? byId[id as IslandId] : null,
        r = $<SVGPathElement>('.route', chart);
      if (!i) return r.setAttribute('d', '');
      const mx = (P.x + i.x) / 2,
        mz = (P.z + i.z) / 2,
        dx = i.x - P.x,
        dz = i.z - P.z;
      r.setAttribute('d', `M${P.x} ${P.z}Q${mx - dz * 0.16} ${mz + dx * 0.16} ${i.x} ${i.z}`);
    };
    $$('#map [data-id]').forEach((e) => {
      for (const ev of ['pointerenter', 'focusin']) e.addEventListener(ev, () => mark(e.dataset.id));
      e.addEventListener('pointerleave', () => mark());
    });
    $$('#map [data-f]').forEach((b) =>
      b.addEventListener('click', () => {
        this.closeAll();
        this.h.fly(byId[b.dataset.f as IslandId]);
      }),
    );
    $$('#map [data-o]').forEach((b) =>
      b.addEventListener('click', () => {
        this.closeAll();
        this.h.open(byId[b.dataset.o as IslandId]);
      }),
    );
  }
  private book() {
    const n = Object.keys(save.stamps).length;
    $('#count').textContent = `, ${n} of ${ISLANDS.length}`;
    $('.st-note').textContent =
      n === ISLANDS.length
        ? 'All ten. You have seen everything I do.'
        : n
          ? `${ISLANDS.length - n} more to go. You get one on every island.`
          : 'Land on an island to get its stamp.';
    $('.st-grid').innerHTML = ISLANDS.map(
      (i, k) => `<li>${save.stamps[i.id] ? stampSvg(i, ((k * 37) % 23) - 11) : i.place}</li>`,
    ).join('');
    $('.st-secrets').innerHTML = SECRETS.map(([id, hint, done]) =>
      save.secrets.includes(id) ? `<li class="got">${done}</li>` : `<li>${hint}</li>`,
    ).join('');
    this.labels.forEach((l, id) => l.classList.toggle('got', !!save.stamps[id]));
    $('[data-space]').hidden = !save.secrets.includes('space');
  }
  /** The stamp comes down hard on the card, then hops into the book. Returns true the first time. */
  stamp(i: Island, impact: () => void) {
    if (save.stamps[i.id]) return false;
    save.stamps[i.id] = Date.now();
    persist();
    const s = $('#slam');
    s.innerHTML = stampSvg(i, -9);
    const v = s.firstElementChild!;
    this.tl?.kill();
    const done = () => {
      s.style.visibility = 'hidden';
      this.book();
      const c = $('#menu');
      c.classList.remove('bump');
      void c.offsetWidth;
      c.classList.add('bump');
    };
    this.tl = gsap
      .timeline({ onComplete: done })
      .set(s, { visibility: 'visible' })
      .fromTo(
        v,
        { scale: 3.4, rotation: 24, opacity: 0, x: 0, y: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 0.3, ease: 'power4.in' },
      )
      .add(() => {
        impact();
        this.h.sfx.stamp();
      })
      .to(v, { scale: 1.07, duration: 0.07, yoyo: true, repeat: 1 })
      .to(
        v,
        {
          x: innerWidth - 60 - v.getBoundingClientRect().left - 170,
          y: -innerHeight / 2,
          scale: 0.1,
          rotation: 60,
          duration: 0.55,
          ease: 'power3.in',
        },
        '+=1.05',
      );
    return true;
  }
  secret(id: string) {
    if (save.secrets.includes(id)) return false;
    save.secrets.push(id);
    persist();
    this.book();
    const s = SECRETS.find((x) => x[0] === id)!;
    this.ticket(s[2], `${save.secrets.length} of ${SECRETS.length} sightings`);
    this.h.sfx.stamp();
    return true;
  }

  /* ---------- hud ---------- */
  hud(v: boolean) {
    $('#hud').hidden = !v;
  }
  hint(t: string, button?: { label: string; run: () => void }) {
    const key = t + (button?.label ?? '');
    if (key === this.hintT) return;
    this.hintT = key;
    const h = at('#hint');
    if (!t) {
      h.classList.add('off');
      return;
    }
    h.classList.remove('off');
    h.innerHTML = t;
    if (button) {
      const b = document.createElement('button');
      b.className = 'btn';
      b.type = 'button';
      b.textContent = button.label;
      b.addEventListener('click', button.run);
      h.append(b);
    }
  }
  /** Until when a big title has the screen to itself. */
  private quiet = 0;
  banner(i: { title: string; place: string }) {
    const b = $('#banner');
    this.quiet = performance.now() + 2500;
    b.innerHTML = `<b>${i.title}</b><i>${i.place}</i>`;
    gsap.killTweensOf([b, ...b.children]);
    gsap.set(b, { opacity: 1 });
    gsap.fromTo(
      b.children,
      { y: 46, opacity: 0, rotation: -2 },
      { y: 0, opacity: 1, rotation: 0, duration: 0.6, stagger: 0.08, ease: 'back.out(1.7)' },
    );
    gsap.to(b, { opacity: 0, duration: 0.5, delay: 2.3 });
  }
  ticket(t: string, sub: string, score?: number) {
    const k = $('#ticket');
    gsap.killTweensOf('#banner');
    gsap.to('#banner', { opacity: 0, duration: 0.2 });
    k.innerHTML = `${score === undefined ? '' : `<em>${score}</em>`}<b>${t}</b><span>${sub}</span>`;
    gsap.killTweensOf(k);
    gsap.fromTo(k, { y: -170, opacity: 1, rotation: -5 }, { y: 0, rotation: -1.5, duration: 0.6, ease: 'back.out(1.6)' });
    gsap.to(k, { y: -190, opacity: 0, duration: 0.4, delay: 3, ease: 'power2.in' });
    if (score) {
      const o = { v: 0 },
        e = k.querySelector('em')!;
      gsap.to(o, { v: score, duration: 0.7, delay: 0.25, onUpdate: () => (e.textContent = String(Math.round(o.v))) });
    }
  }
  /** Cloud closes over the screen, something changes behind it, and it opens again. */
  wipe(mid: () => void) {
    const w = $('#wipe');
    document.body.classList.add('wiping');
    gsap.killTweensOf(w);
    gsap
      .timeline()
      .fromTo(w, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.42, ease: 'power2.in' })
      .add(mid)
      .to(w, { clipPath: 'circle(0% at 50% 50%)', duration: 0.55, ease: 'power3.out' }, '+=0.12')
      .add(() => document.body.classList.remove('wiping'));
  }
  /* ---------- space ---------- */
  up = false;
  private tags = new Map<string, HTMLElement>();
  private seenFact = '';
  space(v: boolean, spots: { id: string; name: string; planet: boolean }[] = []) {
    this.up = v;
    document.body.classList.toggle('space', v);
    this.last = '';
    this.card('', null);
    this.tags.forEach((t) => t.remove());
    this.tags.clear();
    this.labels.forEach((l) => (l.style.visibility = 'hidden'));
    if (!v) return;
    $('#dest b').textContent = 'Earth';
    $('#dest small').textContent = 'Tap to go home';
    for (const s of spots) {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.className = 'label world' + (s.planet || s.id === 'sun' ? '' : ' minor');
      b.innerHTML = `<span>${s.name}</span>`;
      b.style.visibility = 'hidden';
      b.addEventListener('click', () => this.h.goal(s.id));
      $('#labels').append(b);
      this.tags.set(s.id, b);
    }
  }
  /** The card in the corner: what this place is, and what you can do here. */
  card(
    key: string,
    o: { title: string; text: string; small: string; btns: { label: string; run: () => void }[]; medal?: number } | null,
  ) {
    if (key === this.seenFact) return;
    const fresh = !o || this.seenFact.replace(/\d+$/, '') !== key.replace(/\d+$/, '');
    this.seenFact = key;
    const f = $('#fact');
    f.classList.toggle('off', !o);
    if (!o) return;
    f.innerHTML = `<b>${o.medal !== undefined && o.medal < 3 ? medalSvg(o.medal) : ''}${o.title}</b><p>${o.text}</p><small>${o.small}</small>`;
    if (o.btns.length) {
      const d = document.createElement('div');
      d.className = 'row';
      o.btns.forEach((x, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = i ? 'btn quiet' : 'btn';
        b.textContent = x.label;
        b.addEventListener('click', () => {
          b.blur();
          x.run();
        });
        d.append(b);
      });
      f.append(d);
    }
    if (fresh)
      gsap.fromTo(
        f.children,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' },
      );
  }
  /** Is the corner card showing? */
  get carded() {
    return !at('#fact').classList.contains('off');
  }
  /** Press the card's main button from the keyboard. */
  press() {
    $<HTMLButtonElement>('#fact:not(.off) .btn')?.click();
  }
  chip(a: string, b: string) {
    write('#dest b', a);
    write('#dest small', b);
  }
  private hotT = '';
  heat(k: number, fire: boolean, ice: boolean) {
    const on = fire || k > 0.12,
      p = Math.round(k * 50) * 2,
      t = `${on}${p}${fire}${ice}`;
    if (t === this.hotT) return;
    this.hotT = t;
    const h = $('#heat');
    h.classList.toggle('off', !on);
    h.classList.toggle('fire', fire);
    h.style.setProperty('--h', `${p / 100}`);
    $('#heat b').textContent = fire ? 'On fire' : 'Getting hot';
  }
  /** The clock, or whatever this challenge counts. */
  race(o: { main: string; sub: string } | null) {
    at('#race').classList.toggle('off', !o);
    if (!o) return;
    write('#race b', o.main);
    write('#race span', o.sub);
  }
  /** Three, two, one. */
  count(t: string) {
    const c = $('#count3');
    c.textContent = t;
    gsap.killTweensOf(c);
    gsap.fromTo(c, { opacity: 1, scale: 1.25 }, { scale: 1, duration: 0.35, ease: 'power3.out' });
    gsap.to(c, { opacity: 0, duration: 0.25, delay: 0.65 });
  }
  worlds(
    cam: PerspectiveCamera,
    at: { x: number; y: number; z: number; yaw: number },
    spots: Spot[],
    on: boolean,
    near: string,
    goal: string,
  ) {
    const W = innerWidth,
      H = innerHeight,
      { shown, far } = this,
      h = 2 * Math.tan((cam.fov * Math.PI) / 360),
      E = spots.find((s) => s.id === 'earth')!;
    shown.length = 0;
    setVar('#dest svg', '--a', `${((-(Math.atan2(E.pos.x - at.x, E.pos.z - at.z) - at.yaw) * 180) / Math.PI).toFixed(0)}deg`);
    if (far.length !== spots.length) this.far = spots.map((s) => ({ s, d: 0 }));
    const list = this.far;
    for (const e of list) e.d = e.s.pos.distanceTo(cam.position);
    list.sort((a, b) => +(b.s.id === goal) - +(a.s.id === goal) || +b.s.planet - +a.s.planet || a.d - b.d);
    for (const { s, d } of list) {
      const l = this.tags.get(s.id)!;
      let ok = on && s.id !== near && (s.planet || s.id === 'sun' || d < 1500 || s.id === goal);
      if (ok) {
        this.v.copy(s.pos).project(cam);
        const x = (this.v.x * 0.5 + 0.5) * W,
          px = (s.r / d / h) * H,
          y = (-this.v.y * 0.5 + 0.5) * H - Math.min(px * (s.id === 'saturn' ? 1.15 : 1.05), H * 0.4) - 5;
        ok =
          this.v.z < 1 &&
          !spots.some((o) => {
            if (o === s || o.r < 40) return false;
            const c = cam.position,
              ax = s.pos.x - c.x,
              ay = s.pos.y - c.y,
              az = s.pos.z - c.z,
              bx = o.pos.x - c.x,
              by = o.pos.y - c.y,
              bz = o.pos.z - c.z,
              k = (ax * bx + ay * by + az * bz) / (d * d);
            return k > 0 && k < 1 && Math.hypot(bx - ax * k, by - ay * k, bz - az * k) < o.r;
          }) &&
          x > 30 &&
          x < W - 30 &&
          y > 80 &&
          y < H - 50 &&
          px < H * 0.42;
        for (let k = 0; ok && k < shown.length; k += 2) ok = Math.abs(shown[k] - x) >= 104 || Math.abs(shown[k + 1] - y) >= 34;
        if (ok) {
          shown.push(x, y);
          l.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
          l.classList.toggle('on', s.id === goal);
        }
      }
      const vis = ok ? 'visible' : 'hidden';
      if (l.style.visibility !== vis) l.style.visibility = vis;
    }
  }
  private last = '';
  private v = new Vector3();
  frame(
    o: {
      cam: PerspectiveCamera;
      x: number;
      y: number;
      z: number;
      yaw: number;
      speed: number;
      throttle: number;
      target: Island;
      auto: boolean;
      labels: boolean;
    },
    tick: number,
  ) {
    this.plane = o;
    if (tick % 3 === 0) {
      write('#g-spd', String(Math.round(o.speed * 4)));
      write('#g-alt', String(Math.max(0, Math.round((o.y - 4) * 3))));
      setVar('#gauges', '--t', o.throttle.toFixed(2));
      setVar('#power', '--t', o.throttle.toFixed(2));
      const dx = o.target.x - o.x,
        dz = o.target.z - o.z,
        d = Math.max(0, Math.hypot(dx, dz) - o.target.r) * 3,
        txt = d < 5 ? 'You are here' : d > 995 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d / 10) * 10} m`;
      setVar('#dest svg', '--a', `${((-(Math.atan2(dx, dz) - o.yaw) * 180) / Math.PI).toFixed(0)}deg`);
      const s = o.target.title + txt + o.auto;
      if (s !== this.last) {
        this.last = s;
        at('#dest b').textContent = o.target.title;
        at('#dest small').textContent = d < 5 && o.auto ? 'Landing' : `${o.auto ? 'Autopilot, ' : ''}${txt}`;
      }
      this.radar(o);
    }
    const W = innerWidth,
      H = innerHeight,
      { shown, order } = this;
    shown.length = 0;
    const names = o.labels && performance.now() > this.quiet,
      roof = W < 760 ? 250 : 150; // the bottom edge of a name that would reach up into the buttons
    for (const e of order) e.d = Math.hypot(e.i.x - o.cam.position.x, e.i.z - o.cam.position.z);
    order.sort((a, b) => a.d - b.d); // nearest first, so its name wins the space
    for (const e of order) {
      const { i, d } = e,
        l = this.labels.get(i.id)!;
      let ok = names && d > i.r + 60 && d < 1050 && Math.hypot(i.x - o.x, i.z - o.z) > i.r + 30;
      if (ok) {
        this.v.set(i.x, i.snow ? 176 : i.id === 'work' ? 78 : i.id === 'contact' ? 58 : 44, i.z).project(o.cam);
        const x = (this.v.x * 0.5 + 0.5) * W,
          y = (-this.v.y * 0.5 + 0.5) * H,
          s = clamp(340 / d, W < 760 ? 0.62 : 0.74, 1);
        ok = this.v.z < 1 && x > 40 && x < W - 40 && y > roof && y < H - 60;
        for (let k = 0; ok && k < shown.length; k += 3) {
          const c = s + shown[k + 2];
          ok = Math.abs(shown[k] - x) >= 100 * c || Math.abs(shown[k + 1] - y) >= 40 * c;
        }
        if (ok) {
          shown.push(x, y, s);
          l.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${s.toFixed(3)})`;
        }
      }
      if (e.on !== ok) l.classList.toggle('on', (e.on = ok));
    }
  }
  private radar(o: { x: number; z: number; yaw: number; target: Island }) {
    const c = this.rc,
      S = 336,
      k = 0.25;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#205a83';
    c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2);
    c.rotate(o.yaw - Math.PI);
    c.scale(k, k);
    c.translate(-o.x, -o.z);
    if (this.chart) c.drawImage(this.chart, -1000, -900, 1800, 1500);
    for (const i of ISLANDS) {
      const on = i === o.target;
      if (!on && !save.stamps[i.id]) continue;
      c.beginPath();
      c.arc(i.x, i.z, i.r + 14, 0, 7);
      c.lineWidth = on ? 22 : 12;
      c.strokeStyle = on ? '#c43d1c' : '#f8eed6';
      c.stroke();
    }
    c.setTransform(1, 0, 0, 1, S / 2, S / 2);
    const a = o.yaw - Math.PI,
      dx = (o.target.x - o.x) * k,
      dz = (o.target.z - o.z) * k,
      tx = dx * Math.cos(a) - dz * Math.sin(a),
      ty = dx * Math.sin(a) + dz * Math.cos(a),
      L = Math.hypot(tx, ty);
    if (L > 140) {
      c.beginPath();
      c.arc((tx / L) * 146, (ty / L) * 146, 11, 0, 7);
      c.fillStyle = '#c43d1c';
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = '#1b2145';
      c.stroke();
    }
    c.beginPath();
    c.moveTo(0, -19);
    c.lineTo(14, 15);
    c.lineTo(0, 7);
    c.lineTo(-14, 15);
    c.closePath();
    c.fillStyle = '#c43d1c';
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#1b2145';
    c.stroke();
  }
}
