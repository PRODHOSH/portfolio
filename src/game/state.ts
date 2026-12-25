import { Vector3, type WebGLRenderer } from 'three';
import { Sound } from '../core/audio';
import { Rig } from '../flight/camera';
import type { Input } from '../flight/input';
import type { PlaneModel, Ribbon } from '../flight/plane';
import { Sim } from '../flight/sim';
import type { Space } from '../space/space';
import type { Voyage } from '../space/voyage';
import type { UI } from '../ui/ui';
import { type Fire, type Jump, Trouble } from '../world/fx';
import type { Guide } from '../world/guide';
import { ISLANDS, type Island } from '../world/islands';
import type { Post } from '../world/post';
import type { World } from '../world/world';

/**
 * Everything the parts of the game share, in one place.
 * `play` is what is going on right now. The rest are the long-lived pieces (plane, camera, sound, world); the ones that
 * need the page or a graphics card are handed over once by boot() through provide(), before anything runs.
 */
/** What the visitor is doing: reading the title, flying, or looking round an island. */
export type Mode = 'title' | 'fly' | 'explore';
export const play = {
  mode: 'title' as Mode,
  /** Where the arrow points. `chosen` means the visitor picked it. */
  target: ISLANDS[1] as Island,
  chosen: false,
  /** A cut, a jump or a taxi turn is under way: ignore new requests. */
  busy: false,
  time: 0,
  frame: 0,
  /** Counts down to opening the island after a landing. */
  landed: 0,
  /** Seconds since take-off. */
  air: 0,
  idle: 0,
  looked: false,
  /** A line to show next, how long it still stays, and how long hints keep quiet. */
  flash: '',
  flashFor: 0,
  hintLock: 0,
  /** Seconds left to offer a picture, and why. */
  offer: 0,
  offered: '',
  /** Seconds into the climb out of the sky, 0 when not leaving. */
  launch: 0,
  space: null as Space | null,
  trip: null as Voyage | null,
};
/** Say something short at the bottom of the screen, ahead of any hint. */
export const say = (s: string) => {
  play.flash = s;
  play.hintLock = 0;
};

export const q = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const touch = matchMedia('(hover:none) and (pointer:coarse)').matches;
/** Phones and small machines get a lighter world. */
export const small = Math.min(innerWidth, innerHeight) < 560 || (navigator.hardwareConcurrency ?? 8) <= 4;
export const body = document.body;
export const cv = q<HTMLCanvasElement>('#world');

export const snd = new Sound();
export const rig = new Rig();
export const sim = new Sim();
export const trouble = new Trouble();

export type Services = {
  r: WebGLRenderer;
  ui: UI;
  inp: Input;
  w: World;
  post: Post;
  plane: PlaneModel;
  guide: Guide;
  jump: Jump;
  fire: Fire;
  ribbons: Ribbon[];
};
export let r: WebGLRenderer,
  ui: UI,
  inp: Input,
  w: World,
  post: Post,
  plane: PlaneModel,
  guide: Guide,
  jump: Jump,
  fire: Fire,
  ribbons: Ribbon[];
export function provide(s: Partial<Services>) {
  ({
    r = r,
    ui = ui,
    inp = inp,
    w = w,
    post = post,
    plane = plane,
    guide = guide,
    jump = jump,
    fire = fire,
    ribbons = ribbons,
  } = s);
}
