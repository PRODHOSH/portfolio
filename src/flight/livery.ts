import { Color, type InterleavedBufferAttribute, type Mesh } from 'three';
import { C } from '../world/props';

/**
 * Paint jobs. Models are built in the house colours; every corner that is house orange or house white is remembered,
 * and a new coat simply rewrites those colours. No second material, so nothing new for the graphics card to learn.
 */
type Part = { at: InterleavedBufferAttribute; one: Uint32Array; two: Uint32Array };
const c = new Color(),
  unit = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 65535),
  ink = (hex: string): [number, number, number] => {
    c.set(hex);
    return [unit(c.r), unit(c.g), unit(c.b)];
  };
class Livery {
  private parts = new Set<Part>();
  private a = ink(C.orange);
  private b = ink(C.white);
  /** Learn a model, and give it the coat everything else is wearing. Returns the way to forget it again. */
  add(m: Mesh) {
    const at = m.geometry.attributes.color as InterleavedBufferAttribute,
      d = at.data.array as Uint16Array,
      step = at.data.stride,
      [A, B] = [ink(C.orange), ink(C.white)],
      find = (k: number[]) => {
        const out: number[] = [];
        for (let i = 0; i < d.length; i += step) if (d[i] === k[0] && d[i + 1] === k[1] && d[i + 2] === k[2]) out.push(i);
        return new Uint32Array(out);
      },
      p = { at, one: find(A), two: find(B) };
    this.parts.add(p);
    this.coat(p);
    return () => void this.parts.delete(p);
  }
  private coat(p: Part) {
    const d = p.at.data.array as Uint16Array;
    for (const [list, k] of [
      [p.one, this.a],
      [p.two, this.b],
    ] as const)
      for (const i of list) {
        d[i] = k[0];
        d[i + 1] = k[1];
        d[i + 2] = k[2];
      }
    p.at.data.needsUpdate = true;
  }
  set(body: string, trim: string) {
    this.a = ink(body);
    this.b = ink(trim);
    for (const p of this.parts) this.coat(p);
  }
}
export const livery = new Livery();
