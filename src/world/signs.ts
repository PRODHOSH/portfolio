import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import sheet from './sheet.json';

export type Cell = { u0: number; v0: number; u1: number; v1: number };
/** One shared canvas for every sign, poster and shop banner in the world. */
export class Signs {
  cv = document.createElement('canvas');
  g: CanvasRenderingContext2D;
  tex: CanvasTexture;
  private x = 4;
  private y = 4;
  private row = 0;
  /** Size of the sheet, before scaling. */
  readonly W = 4096;
  readonly H = 4096;
  private memo = new Map<string, Cell>();
  private slots: { x: number; y: number; w: number; h: number; url: string; fit?: string }[] = [];
  constructor(k = 1) {
    this.cv.width = this.W * k;
    this.cv.height = this.H * k;
    this.g = this.cv.getContext('2d')!;
    this.g.scale(k, k);
    this.tex = new CanvasTexture(this.cv);
    this.tex.colorSpace = SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.tex.minFilter = LinearMipmapLinearFilter;
    this.tex.magFilter = LinearFilter;
  }
  cell(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Cell {
    if (this.x + w + 4 > this.W) {
      this.x = 4;
      this.y += this.row + 6;
      this.row = 0;
    }
    if (this.y + h > this.H) {
      console.warn('No room left on the sign sheet');
      return { u0: 0, v0: 1, u1: 0, v1: 1 }; // a plain board is better than no islands
    }
    const { x, y } = this;
    this.g.save();
    this.g.translate(x, y);
    this.g.beginPath();
    this.g.rect(0, 0, w, h);
    this.g.clip();
    draw(this.g, w, h);
    this.g.restore();
    this.x += w + 6;
    this.row = Math.max(this.row, h);
    this.tex.needsUpdate = true;
    const { W, H } = this;
    return { u0: (x + 1) / W, u1: (x + w - 1) / W, v0: 1 - (y + h - 1) / H, v1: 1 - (y + 1) / H };
  }
  /** Horizontal board. */
  text(s: string, o: { bg?: string; fg?: string; font?: string; w?: number; h?: number; border?: string } = {}): Cell {
    const key = s + JSON.stringify(o);
    const hit = this.memo.get(key);
    if (hit) return hit;
    const { bg = '#f6ecd2', fg = '#1b2145', font = 'Bungee', w = 384, h = 96, border = fg } = o;
    const c = this.cell(w, h, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = border;
      g.lineWidth = h * 0.05;
      g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
      let z = h * 0.56;
      g.font = `${z}px "${font}"`;
      const m = g.measureText(s).width,
        max = w - h * 0.5;
      if (m > max) {
        z *= max / m;
        g.font = `${z}px "${font}"`;
      }
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, w / 2, h / 2 + z * 0.05);
    });
    this.memo.set(key, c);
    return c;
  }
  /** A round enamel badge with a simple icon. */
  icon(path: string, bg: string, fg = '#fff', box = 24, stroke = false): Cell {
    const key = 'i' + path + bg,
      hit = this.memo.get(key);
    if (hit) return hit;
    const c = this.cell(128, 128, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 128, 128);
      g.translate(28, 28);
      g.scale(72 / box, 72 / box);
      const p = new Path2D(path);
      if (stroke) {
        g.strokeStyle = fg;
        g.lineWidth = 2.2;
        g.lineCap = g.lineJoin = 'round';
        g.stroke(p);
      } else {
        g.fillStyle = fg;
        g.fill(p);
      }
    });
    this.memo.set(key, c);
    return c;
  }
  /** Vertical banner (nobori) with stacked characters. */
  tall(s: string, bg: string, fg = '#fbf1da', w = 96, h = 320): Cell {
    const key = 'v' + s + bg + fg;
    const hit = this.memo.get(key);
    if (hit) return hit;
    const c = this.cell(w, h, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = fg;
      const z = Math.min(w * 0.72, (h * 0.9) / s.length);
      g.font = `${z}px "Dela Gothic One"`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      [...s].forEach((ch, i) => g.fillText(ch, w / 2, h / 2 + (i - (s.length - 1) / 2) * z * 1.04));
    });
    this.memo.set(key, c);
    return c;
  }
  /** Reserve a square now, draw the picture when it has loaded. */
  slot(url: string, w: number, h: number, fit?: string): Cell {
    const hit = this.memo.get('@' + url);
    if (hit) return hit;
    const c = this.cell(w, h, (g) => {
      g.fillStyle = fit ?? '#e9d9b4';
      g.fillRect(0, 0, w, h);
    });
    const x = Math.round(c.u0 * this.W) - 1,
      y = Math.round((1 - c.v1) * this.H) - 1;
    this.slots.push({ x, y, w, h, url, fit });
    this.memo.set('@' + url, c);
    return c;
  }
  /** Hang the real pictures. A phone cuts them out of one small sheet, a big screen fetches each in full. */
  async fill() {
    const load = async (url: string) => {
      const i = new Image();
      i.src = url;
      try {
        await i.decode();
        return i;
      } catch {
        return null;
      }
    };
    const all = this.cv.width < this.W ? await load('signs.webp') : null;
    await Promise.all(
      this.slots.map(async (s) => {
        const at = all && (sheet as unknown as Record<string, [number, number, number, number]>)[s.url],
          i = at ? all : await load(s.url);
        if (!i) return;
        const [ax, ay, iw, ih] = at || [0, 0, i.width || 256, i.height || 256],
          k = s.fit ? Math.min((s.w * 0.84) / iw, (s.h * 0.84) / ih) : Math.max(s.w / iw, s.h / ih);
        this.g.save();
        this.g.beginPath();
        this.g.rect(s.x, s.y, s.w, s.h);
        this.g.clip();
        this.g.drawImage(i, ax, ay, iw, ih, s.x + (s.w - iw * k) / 2, s.y + (s.h - ih * k) / 2, iw * k, ih * k);
        this.g.restore();
      }),
    );
    this.tex.needsUpdate = true;
  }
}
