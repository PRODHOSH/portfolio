import type { View } from '../game/photo';
import { MARKS } from '../play/flag';
import { NAME_MAX, tidy } from '../play/net';
import { persist, save } from '../play/save';
import { ISLANDS, type Island } from '../world/islands';
import { ART } from './stamp';

/** The print: the visitor's own view of Mount Fuji, on paper, with a seal, ready to keep or send. */
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!,
  W = 1080,
  H = 1350,
  M = 44,
  INK = '#1b2145',
  SOFT = '#4d5170',
  RED = '#c43d1c',
  PAPER = '#f8eed6',
  BIG = '"Dela Gothic One", Zen, sans-serif',
  SMALL = 'Zen, "Hiragino Maru Gothic ProN", system-ui, sans-serif';
type Sfx = { page(): void; tick(): void; stamp(): void };
let view: View | null = null,
  file: Blob | null = null,
  wait = 0,
  sealed = false;

/** Make the words smaller until they fit. */
const fit = (c: CanvasRenderingContext2D, t: string, size: number, face: string, room: number) => {
  do c.font = `${size}px ${face}`;
  while (c.measureText(t).width > room && (size -= size > 20 ? 2 : 0.5) > 5);
};
/** One rubber stamp, the same as in the stamp book. Without an island it is the wave. */
function seal(c: CanvasRenderingContext2D, i: Island | null, x: number, y: number, size: number, tilt: number, words: string[]) {
  c.save();
  c.translate(x, y);
  c.rotate((tilt * Math.PI) / 180);
  c.scale(size / 120, size / 120);
  c.strokeStyle = c.fillStyle = RED;
  c.lineJoin = c.lineCap = 'round';
  const ring = (r: number, l: number) => {
    c.lineWidth = l;
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.stroke();
  };
  c.save();
  c.fillStyle = PAPER;
  c.beginPath();
  c.arc(0, 0, 58, 0, 7);
  c.fill();
  c.restore();
  ring(56, 4);
  if (words.length) ring(49.5, 1.2);
  c.save();
  if (i) {
    c.translate(-46.8, words.length ? -53 : -46.8);
    c.scale(0.78, 0.78);
    c.lineWidth = words.length ? 3.3 : 5;
    for (const [, d] of ART[i.id].matchAll(/ d="([^"]+)"/g)) c.stroke(new Path2D(d));
    for (const [, a, b, r] of ART[i.id].matchAll(/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"/g)) {
      c.beginPath();
      c.arc(+a, +b, +r, 0, 7);
      c.stroke();
    }
  } else {
    c.translate(-28, -40);
    c.scale(0.56, 0.56);
    c.fill(new Path2D(MARKS.wave));
  }
  c.restore();
  if (words.length) {
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-45, 24);
    c.lineTo(45, 24);
    c.stroke();
    c.textAlign = 'center';
    fit(c, words[0], 10.5, BIG, 66);
    c.fillText(words[0], 0, 36);
    c.font = `6.5px ${BIG}`;
    c.fillText(words[1], 0, 46);
  }
  c.restore();
}
/** Tooth of the paper. */
function grain(c: CanvasRenderingContext2D) {
  const n = 180,
    t = Object.assign(document.createElement('canvas'), { width: n, height: n }),
    g = t.getContext('2d')!,
    d = g.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) d.data.set([110, 82, 40, Math.random() ** 3 * 46], i);
  g.putImageData(d, 0, 0);
  c.fillStyle = c.createPattern(t, 'repeat')!;
  c.fillRect(0, 0, W, H);
}

function print() {
  const v = view!,
    cv = $<HTMLCanvasElement>('#p-print'),
    c = cv.getContext('2d')!,
    side = W - M * 2,
    who = tidy($<HTMLInputElement>('#p-name').value, NAME_MAX);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  c.drawImage(v.picture, M, M, side, side);
  grain(c);
  c.lineWidth = 4;
  c.strokeStyle = INK;
  c.strokeRect(M, M, side, side);

  // the label every print in a series carries in its corner
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const [bx, by, bw, bh] = [M + 24, M + 24, 250, 146];
  c.fillStyle = v.full ? '#f1c877' : PAPER;
  c.fillRect(bx, by, bw, bh);
  c.lineWidth = 3;
  c.strokeRect(bx, by, bw, bh);
  c.lineWidth = 1.2;
  c.strokeRect(bx + 6, by + 6, bw - 12, bh - 12);
  c.fillStyle = INK;
  c.font = `22px ${BIG}`;
  c.fillText('Thirty-six more', bx + 20, by + 42);
  c.fillText('views of Fuji', bx + 20, by + 72);
  c.fillStyle = RED;
  c.font = `26px ${BIG}`;
  c.fillText(`No. ${save.shots ?? 1}`, bx + 20, by + 116);

  c.fillStyle = INK;
  fit(c, v.title[0], 62, BIG, 700);
  c.fillText(v.title[0], M, 1118);
  fit(c, v.title[1], 44, BIG, 700);
  c.fillText(v.title[1], M, 1172);
  c.fillStyle = SOFT;
  c.font = `700 26px ${SMALL}`;
  c.fillText(v.when, M, 1220);

  c.fillStyle = INK;
  c.font = `700 30px ${SMALL}`;
  const by1 = who ? `Flown by ${who}` : 'Flown by a passing pilot';
  c.fillText(by1, M, 1300);
  const got = ISLANDS.filter((i) => save.stamps[i.id]),
    from = M + c.measureText(by1).width + 62,
    room = W - M - 250 - from,
    step = Math.min(46, room / Math.max(1, got.length - 1));
  got.forEach((i, k) => seal(c, i, from + k * step, 1290, 54, ((k * 37) % 23) - 11, []));
  c.textAlign = 'right';
  c.fillStyle = RED;
  c.font = `30px ${BIG}`;
  c.fillText('prodhosh.me', W - M, 1300);
  if (sealed) {
    const d = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    seal(c, v.island, 912, 1084, 232, -11, [v.island?.place ?? 'Open sea', d]);
  }
}
/** Ready the file ahead of time: phones only open their share sheet straight after a tap. */
const develop = () => {
  file = null;
  clearTimeout(wait);
  wait = window.setTimeout(() => $<HTMLCanvasElement>('#p-print').toBlob((b) => (file = b), 'image/jpeg', 0.92), 60);
};
/** The file, made on the spot if somebody is quicker than that. */
const ready = async () => {
  if (file) return file;
  sealed = true;
  print();
  return new Promise<Blob | null>((ok) => $<HTMLCanvasElement>('#p-print').toBlob(ok, 'image/jpeg', 0.92));
};
const name = () =>
    `${view!.title
      .join(' ')
      .toLowerCase()
      .replace(/[^a-z]+/g, '-')}.jpg`,
  asFile = (b: Blob) => new File([b], name(), { type: 'image/jpeg' }),
  told = (t: string) => ($('#p-said').textContent = t);

let bound = false;
function bind() {
  if (bound) return;
  bound = true;
  const n = $<HTMLInputElement>('#p-name');
  n.maxLength = NAME_MAX;
  n.value = save.name ?? '';
  n.addEventListener('input', () => {
    print();
    develop();
  });
  n.addEventListener('change', () => {
    save.name = tidy(n.value, NAME_MAX);
    persist();
  });
  const can = !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] });
  $('#p-share').hidden = !can;
  $('#p-save').classList.toggle('quiet', can);
  $('#p-share').addEventListener('click', async () => {
    const b = await ready();
    if (!b) return;
    try {
      await navigator.share({ files: [asFile(b)], text: 'My view of Mount Fuji, from a small plane at https://prodhosh.me' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') told('Sharing did not work here. Save it instead');
    }
  });
  $('#p-save').addEventListener('click', async () => {
    const b = await ready();
    if (!b) return;
    const url = URL.createObjectURL(b);
    Object.assign(document.createElement('a'), { href: url, download: name() }).click();
    setTimeout(() => URL.revokeObjectURL(url), 9000);
    told('Saved. It is yours');
  });
}

/** Show a new picture being printed: lines first, then colour rubbed in from the left, then the seal. */
export async function develops(v: View, sfx: Sfx) {
  view = v;
  save.shots = (save.shots ?? 0) + 1;
  persist();
  bind();
  told('');
  await Promise.all([`20px "Dela Gothic One"`, `700 20px Zen`].map((f) => document.fonts.load(f, 'A').catch(() => [])));
  const box = $('#p-press'),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  sealed = calm;
  print();
  const key = $<HTMLCanvasElement>('#p-key');
  key.getContext('2d')!.drawImage($<HTMLCanvasElement>('#p-print'), 0, 0, key.width, key.height);
  box.classList.remove('pressing', 'sealed');
  if (calm) return develop();
  void box.offsetWidth;
  box.classList.add('pressing');
  for (const t of [350, 850, 1350]) setTimeout(() => view === v && sfx.page(), t);
  setTimeout(() => {
    if (view !== v) return;
    sealed = true;
    print();
    develop();
    box.classList.add('sealed');
    sfx.stamp();
  }, 2150);
}
