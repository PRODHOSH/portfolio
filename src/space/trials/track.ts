import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, lerp } from '../../core/math';

const STEP = 4;
/** A line through a few points, measured out in even steps, with quick answers to "how far along am I?". */
export class Track {
  readonly n: number;
  readonly len: number;
  private p: Vector3[];
  constructor(
    pts: [x: number, y: number, z: number][],
    readonly loop: boolean,
  ) {
    const c = new CatmullRomCurve3(
      pts.map((q) => new Vector3(...q)),
      loop,
      'centripetal',
    );
    c.arcLengthDivisions = 1200;
    this.len = c.getLength();
    this.n = Math.round(this.len / STEP);
    this.p = c.getSpacedPoints(this.n);
  }
  private wrap(s: number) {
    return this.loop ? ((s % this.len) + this.len) % this.len : clamp(s, 0, this.len);
  }
  at(s: number, out = new Vector3()) {
    const u = (this.wrap(s) / this.len) * this.n,
      i = Math.min(this.n - 1, Math.floor(u));
    return out.lerpVectors(this.p[i], this.p[i + 1], u - i);
  }
  dir(s: number, out = new Vector3()) {
    const u = (this.wrap(s) / this.len) * this.n,
      i = Math.min(this.n - 1, Math.floor(u));
    return out.subVectors(this.p[i + 1], this.p[i]).normalize();
  }
  /** Distance along the line of the point closest to q, looked for only between two marks. */
  near(q: Vector3, from: number, to: number) {
    let best = from,
      d = 1e12;
    for (let s = from; s <= to; s += STEP) {
      const u = (this.wrap(s) / this.len) * this.n,
        a = this.p[Math.round(u)],
        k = (a.x - q.x) ** 2 + (a.z - q.z) ** 2 + (a.y - q.y) ** 2 * 0.3;
      if (k < d) {
        d = k;
        best = s;
      }
    }
    return best;
  }
  /** Closest the line ever comes to a spot on the map. */
  gap(x: number, z: number) {
    let d = 1e12;
    for (let i = 0; i <= this.n; i += 2) d = Math.min(d, (this.p[i].x - x) ** 2 + (this.p[i].z - z) ** 2);
    return Math.sqrt(d);
  }
}
/** Where somebody who needs T seconds for L metres is after t seconds: a push off the line, then steady. */
export const pace = (t: number, T: number, L: number) => {
  const e = (x: number) => x - 0.9 * (1 - Math.exp(-x / 0.9));
  return t <= 0 ? 0 : lerp(0, L, e(t) / e(T));
};
