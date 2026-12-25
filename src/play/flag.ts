import type { Flag } from './save';

/** The flag a visitor plants. Until they make their own it is a plain one that belongs to nobody. */
export const CLOTHS: [bg: string, fg: string, name: string][] = [
  ['#c43d1c', '#f8eed6', 'Red'],
  ['#1c4a78', '#f8eed6', 'Blue'],
  ['#1b2145', '#ffd27a', 'Night'],
  ['#2c716d', '#f8eed6', 'Sea'],
  ['#e9b23c', '#1b2145', 'Yellow'],
  ['#f8eed6', '#c43d1c', 'Paper'],
];
/** Marks, drawn in a box of 100 by 100. */
export const MARKS: Record<string, string> = {
  none: '',
  star: 'M50 8 62 38 94 40 69 60 78 92 50 74 22 92 31 60 6 40 38 38Z',
  sun: 'M50 26a24 24 0 1 0 .1 0ZM46 4h8v14h-8ZM46 82h8v14h-8ZM4 46h14v8H4ZM82 46h14v8H82ZM15 21l6-6 10 10-6 6ZM69 75l6-6 10 10-6 6ZM79 15l6 6-10 10-6-6ZM25 69l6 6-10 10-6-6Z',
  wave: 'M4 78V60c10 0 12-16 24-28 14-14 34-14 44 0-14-4-24 2-24 12 0 12 14 16 26 16 10 0 16-4 22-8v26Z',
  peak: 'M4 84 36 26l12 18 8-12 40 52Z',
  heart: 'M50 88C20 66 8 50 8 34c0-14 10-22 21-22 9 0 17 5 21 13 4-8 12-13 21-13 11 0 21 8 21 22 0 16-12 32-42 54Z',
  bolt: 'M58 4 20 56h24l-6 40 42-56H54Z',
};
export const PLAIN: Flag = { text: 'I was here', bg: '#c43d1c', fg: '#f8eed6', mark: 'star' };
export const FLAG_MAX = 18;
export function paintFlag(cv: HTMLCanvasElement, f: Flag = PLAIN) {
  const c = cv.getContext('2d')!,
    W = cv.width,
    H = cv.height,
    k = W / 512,
    mark = MARKS[f.mark],
    text = f.text.trim();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = f.bg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = f.fg;
  if (mark) {
    const s = (text ? 1.24 : 2) * k;
    c.setTransform(s, 0, 0, s, W / 2 - 50 * s, (text ? 0.33 : 0.5) * H - 50 * s);
    c.fill(new Path2D(mark));
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  if (!text) return;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const y = (mark ? 0.76 : 0.52) * H,
    font = (n: number) => (c.font = `${n * k}px "Dela Gothic One", Zen, sans-serif`);
  let size = mark ? 66 : 96;
  for (font(size); size > 26 && c.measureText(text).width > W * 0.88; size -= 4) font(size - 4);
  c.fillText(text, W / 2, y, W * 0.92);
}
