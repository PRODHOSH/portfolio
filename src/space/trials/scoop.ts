import {
  BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  OctahedronGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { clamp, lerp, rng } from '../../core/math';
import type { Controls, Sim } from '../../flight/sim';
import type { TrialDef } from '../../play/trials';
import { Kit } from '../../world/kit';
import { U } from '../../world/time';
import { DECK } from '../worlds';
import { Fly, type Wings } from './drive';
import { glowBall } from './machines';
import { Pointer, STEER, Trial, sec, type Env } from './trial';

const v = new Vector3(),
  m4 = new Matrix4();
/** Flying the ship through the air of a world and collecting things. */
abstract class Scoop extends Trial {
  protected fly: Fly;
  protected pointer: Pointer;
  constructor(
    def: TrialDef,
    env: Env,
    private wings: Wings,
    private roof = 300,
  ) {
    super(def, env);
    this.fly = new Fly(wings);
    this.pointer = new Pointer(env.ink);
    this.g.add(this.pointer.g);
  }
  protected put(s: Sim, x: number, y: number, z: number) {
    const G = this.env.ground!;
    s.pos.set(x, (G.w.deck ? DECK : G.height(x, z)) + y, z);
    s.yaw = Math.atan2(-x, -z);
    this.fly.reset(0);
  }
  protected wait(dt: number, s: Sim) {
    s.pos.y += Math.cos(this.t * 2) * 0.6 * dt;
    s.throttle = 0.4;
    this.fly.reset(this.wings.cruise * 0.6);
  }
  protected soar(dt: number, c: Controls, s: Sim, lost: number) {
    const G = this.env.ground!;
    if (
      this.fly.step(dt, this.done ? { ...c, turn: 0, pitch: 0.2, power: 0 } : c, s, {
        floor: (x, z) => (G.w.deck && Math.hypot(x, z) < 29 ? DECK + 1 : G.height(x, z) + 1),
        top: this.roof,
        reach: 640,
        lost,
      })
    )
      this.ev.push({ type: 'hit', side: 0 });
    G.shadow(s.pos, s.yaw, 0, !G.w.deck);
  }
  help(touch: boolean) {
    return STEER(touch, 'to steer');
  }
  get power() {
    return 0.35 + this.fly.speed / 170;
  }
}

/* ---------- Venus: ten probes before the hull gives in ---------- */
class Probes extends Scoop {
  private list: { p: Vector3; m: Group; got: boolean }[] = [];
  private got = 0;
  private heat = 0;
  constructor(def: TrialDef, env: Env) {
    super(def, env, { slow: 26, cruise: 58, fast: 88, nimble: 1.5 }, 190);
    const k = new Kit();
    // a pressure ball under its brake plate, after the Venera landers
    k.ball(0, 0, 0, 2, 2, 2, '#d8d3c4', { id: 0.5 });
    k.cyl(0, 2.1, 0, 3.2, 0.3, '#c43d1c', { seg: 22, id: 0.8 });
    k.cyl(0, 1.4, 0, 1, 0.9, '#8f96b3', { id: 0.4 });
    k.ring(0, -2.1, 0, 1.8, 0.35, '#8f96b3', { rx: 1.5708, id: 0.44 });
    const base = k.mesh(env.ink);
    base.castShadow = base.receiveShadow = false;
    for (let i = 0; i < 10; i++) {
      const g = new Group(),
        l = glowBall('#fff1c8', 0.55);
      l.scale.setScalar(6);
      g.add(i ? new Mesh(base.geometry, env.ink) : base, l);
      this.g.add(g);
      this.list.push({ p: new Vector3(), m: g, got: false });
    }
  }
  protected enter(s: Sim) {
    const G = this.env.ground!,
      R = rng(12);
    this.got = this.heat = 0;
    this.put(s, -60, 40, -330);
    this.list.forEach((q, i) => {
      const a = -2.6 + i * 1.02,
        r = 120 + ((i * 97) % 5) * 62 + R() * 30,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      q.p.set(x, G.height(x, z) + 16 + R() * 46, z);
      q.got = false;
      q.m.visible = true;
      q.m.position.copy(q.p);
    });
  }
  protected play(dt: number, c: Controls, s: Sim, lost: number) {
    this.soar(dt, c, s, lost);
    if (!this.done) this.heat = clamp(this.heat + dt / 62);
    this.gauge = this.done ? 0 : this.heat;
    let best: Vector3 | null = null,
      d = 1e9;
    for (const q of this.list) {
      if (q.got) continue;
      q.m.rotation.y += dt * 0.8;
      q.m.position.y = q.p.y + Math.sin(this.t * 1.4 + q.p.x) * 1.2;
      const e = q.m.position.distanceTo(v.copy(s.pos).setY(s.pos.y + 2));
      if (e < 10) {
        q.got = true;
        q.m.visible = false;
        this.got++;
        this.heat = Math.max(0, this.heat - 0.07);
        this.ev.push({ type: 'good', n: this.got, at: q.p.clone() });
        if (this.got === 10) this.end(this.clock * 1000, 'Ten probes on board, and the hull held.');
      } else if (e < d) {
        d = e;
        best = q.m.position;
      }
    }
    if (this.heat >= 1 && !this.done) this.flames = true;
    if (this.heat >= 1) this.end(null, `The hull gave in with ${this.got} of 10 on board. Try a shorter way round.`);
    this.pointer.update(dt, s.pos, best, s.yaw, 8);
  }
  hud(best?: number) {
    return { main: sec(this.clock * 1000), sub: `${this.got} of 10 probes${best ? `, best ${sec(best)}` : ''}` };
  }
}

/* ---------- Jupiter: balloons ---------- */
const N = 70;
class Balloons extends Scoop {
  private im: InstancedMesh<BufferGeometry, ShaderMaterial>;
  private col: InstancedBufferAttribute;
  private list: { p: Vector3; v: number; gold: boolean; dead: number; r: number; w: number }[] = [];
  private n = 0;
  private combo = 0;
  private last = -9;
  constructor(def: TrialDef, env: Env) {
    super(def, env, { slow: 30, cruise: 60, fast: 88, nimble: 1.6 }, 260);
    const pts = [
      [0.02, -1.75],
      [0.22, -1.7],
      [0.1, -1.5],
      [0.14, -1.42],
      [0.55, -1.05],
      [0.92, -0.45],
      [1.04, 0.2],
      [0.94, 0.75],
      [0.6, 1.12],
      [0.02, 1.25],
    ].map(([a, b]) => new Vector2(a, b));
    const g = new LatheGeometry(pts, 18);
    this.im = new InstancedMesh<BufferGeometry, ShaderMaterial>(
      g,
      new ShaderMaterial({
        uniforms: { s: { value: new Vector3(...env.ground!.w.sun.slice(0, 3)).normalize() } },
        vertexShader:
          'attribute vec3 tint; varying vec3 N,c,V; void main(){ c=tint; N=normalize(mat3(instanceMatrix)*normal); vec4 w=instanceMatrix*vec4(position,1.); V=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader:
          'varying vec3 N,c,V; uniform vec3 s; void main(){ vec3 n=normalize(N); float l=smoothstep(-.1,.05,dot(n,s))*.4+smoothstep(.45,.6,dot(n,s))*.25+.5; float h=smoothstep(.93,.96,dot(reflect(-V,n),s)); gl_FragColor=vec4(c*l+h*.7,.4+c.r*.3); }',
      }),
      N,
    );
    this.col = new InstancedBufferAttribute(new Float32Array(N * 3), 3);
    g.setAttribute('tint', this.col);
    this.im.frustumCulled = false;
    this.g.add(this.im);
    for (let i = 0; i < N; i++) this.list.push({ p: new Vector3(), v: 0, gold: false, dead: 0, r: 4, w: 0 });
  }
  private place(i: number, low: boolean) {
    const q = this.list[i],
      a = Math.random() * 6.2832,
      r = 70 + Math.sqrt(Math.random()) * 380,
      c = new Color(['#c43d1c', '#2c716d', '#f3a6b0', '#1c4a78', '#f8eed6'][i % 5]);
    q.gold = i % 7 === 0;
    q.p.set(Math.sin(a) * r, low ? 14 : 24 + Math.random() * 150, Math.cos(a) * r);
    q.v = 5 + Math.random() * 6 + (q.gold ? 5 : 0);
    q.r = q.gold ? 3.4 : 4.6;
    q.dead = 0;
    q.w = Math.random() * 6;
    if (q.gold) c.set('#f2b632');
    this.col.setXYZ(i, c.r, c.g, c.b);
    this.col.needsUpdate = true;
  }
  protected enter(s: Sim) {
    this.n = this.combo = 0;
    this.last = -9;
    this.put(s, 0, 40, -420);
    this.list.forEach((_, i) => this.place(i, false));
    this.draw(0);
  }
  private draw(dt: number) {
    this.list.forEach((q, i) => {
      if (q.dead > 0) {
        q.dead -= dt;
        if (q.dead <= 0) this.place(i, true);
        m4.makeScale(0, 0, 0);
      } else {
        q.p.y += q.v * dt;
        if (q.p.y > 235) this.place(i, true);
        m4.makeScale(q.r, q.r, q.r).setPosition(
          q.p.x + Math.sin(this.t * 0.6 + q.w) * 3,
          q.p.y,
          q.p.z + Math.cos(this.t * 0.5 + q.w) * 3,
        );
      }
      this.im.setMatrixAt(i, m4);
    });
    this.im.instanceMatrix.needsUpdate = true;
  }
  protected wait(dt: number, s: Sim) {
    super.wait(dt, s);
    this.draw(dt);
  }
  protected play(dt: number, c: Controls, s: Sim, lost: number) {
    this.soar(dt, c, s, lost);
    const P = v.copy(s.pos).setY(s.pos.y + 2);
    let aim: Vector3 | null = null,
      d = 1e9;
    this.list.forEach((q) => {
      if (q.dead > 0 || this.done) return;
      const e = q.p.distanceTo(P);
      if (e < q.r + 6.5) {
        q.dead = 1.4;
        this.combo = this.clock - this.last < 2.2 ? Math.min(12, this.combo + 1) : 0;
        this.last = this.clock;
        this.n += q.gold ? 3 : 1;
        this.ev.push({ type: 'good', n: this.combo, at: q.p.clone() });
      } else if (e < d && q.p.y > 24) {
        d = e;
        aim = q.p;
      }
    });
    this.draw(dt);
    this.pointer.update(dt, s.pos, d > 90 ? aim : null, s.yaw, 8);
    if (this.clock >= 60) this.end(this.n, 'A whole minute of popping.');
  }
  hud(best?: number) {
    return {
      main: String(this.n),
      sub: `${Math.max(0, Math.ceil(60 - this.clock))} seconds left${best ? `, best ${best}` : ''}`,
    };
  }
}

/* ---------- Neptune: diamonds ---------- */
const M = 120;
class Diamonds extends Scoop {
  private im: InstancedMesh<BufferGeometry, ShaderMaterial>;
  private list: { p: Vector3; v: number; big: boolean; spin: number }[] = [];
  private n = 0;
  private gust = 6;
  private wind = 0;
  constructor(def: TrialDef, env: Env) {
    super(def, env, { slow: 30, cruise: 62, fast: 92, nimble: 1.55 }, 270);
    this.im = new InstancedMesh<BufferGeometry, ShaderMaterial>(
      new OctahedronGeometry(1, 0),
      new ShaderMaterial({
        uniforms: { uTime: U.uTime },
        vertexShader:
          'varying vec3 N,V; varying float k; void main(){ k=instanceMatrix[3].x; N=normalize(mat3(instanceMatrix)*normal); vec4 w=instanceMatrix*vec4(position,1.); V=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader:
          'varying vec3 N,V; varying float k; uniform float uTime; void main(){ vec3 n=normalize(N); vec3 r=reflect(-V,n); float a=floor((r.y*.5+.5)*4.)/4.; vec3 c=mix(vec3(.22,.52,.80),vec3(.93,.99,1.),a); c+=vec3(.9)*smoothstep(.86,.97,sin(uTime*5.+k+dot(n,V)*4.)); gl_FragColor=vec4(c,.72); }',
      }),
      M,
    );
    this.im.frustumCulled = false;
    this.g.add(this.im);
    for (let i = 0; i < M; i++) this.list.push({ p: new Vector3(), v: 0, big: i % 9 === 0, spin: Math.random() * 6 });
  }
  /** They fall in showers, so there is always a next cloud of them to aim for. */
  private place(i: number, s: Sim | null) {
    const q = this.list[i],
      c = Math.floor(i / 12),
      t = Math.floor(this.t / 9),
      a = c * 2.4 + t * 0.7,
      r = 110 + ((c * 131 + t * 57) % 270);
    q.p.set(
      Math.sin(a) * r + (Math.random() - 0.5) * 90,
      s ? 250 : 40 + Math.random() * 210,
      Math.cos(a) * r + (Math.random() - 0.5) * 90,
    );
    q.v = 15 + Math.random() * 14;
  }
  protected enter(s: Sim) {
    this.n = this.wind = 0;
    this.gust = 6;
    this.put(s, 0, 50, -420);
    this.list.forEach((_, i) => this.place(i, null));
    this.fall(0, s);
  }
  private fall(dt: number, s: Sim) {
    this.list.forEach((q, i) => {
      q.p.y -= q.v * dt;
      q.p.x += this.wind * dt * 0.7;
      if (q.p.y < 12) this.place(i, s);
      const r = q.big ? 3.6 : 2.1;
      m4.makeRotationY(q.spin + this.t * 2)
        .scale(v.set(r, r * 1.35, r))
        .setPosition(q.p);
      this.im.setMatrixAt(i, m4);
    });
    this.im.instanceMatrix.needsUpdate = true;
  }
  protected wait(dt: number, s: Sim) {
    super.wait(dt, s);
    this.fall(dt, s);
  }
  protected play(dt: number, c: Controls, s: Sim, lost: number) {
    this.soar(dt, c, s, lost);
    this.gust -= dt;
    if (this.gust < 0) {
      this.gust = 9 + Math.random() * 5;
      this.wind = (Math.random() < 0.5 ? -1 : 1) * 34;
      if (!this.done) this.say('Gust. The wind here is faster than sound');
    }
    this.wind = lerp(this.wind, 0, 1 - Math.exp(-0.7 * dt));
    s.pos.x += this.wind * dt;
    s.bank += clamp(-this.wind / 60, -0.5, 0.5) * dt * 2 * Math.cos(s.yaw);
    const P = new Vector3(s.pos.x, s.pos.y + 2, s.pos.z);
    let aim: Vector3 | null = null,
      d = 1e9;
    if (!this.done)
      this.list.forEach((q, i) => {
        const e = q.p.distanceTo(P);
        if (e < (q.big ? 11 : 9.5)) {
          this.n += q.big ? 3 : 1;
          this.ev.push({ type: 'good', n: this.n, at: q.p.clone() });
          this.place(i, s);
        } else if (e < d) {
          d = e;
          aim = q.p;
        }
      });
    this.fall(dt, s);
    this.pointer.update(dt, s.pos, d > 100 ? aim : null, s.yaw, 8);
    if (this.clock >= 60) this.end(this.n, 'Lab tests say it may truly rain diamonds deep inside Neptune.');
  }
  hud(best?: number) {
    return {
      main: String(this.n),
      sub: `${Math.max(0, Math.ceil(60 - this.clock))} seconds left${best ? `, best ${best}` : ''}`,
    };
  }
}
export const venus = (d: TrialDef, e: Env) => new Probes(d, e);
export const jupiter = (d: TrialDef, e: Env) => new Balloons(d, e);
export const neptune = (d: TrialDef, e: Env) => new Diamonds(d, e);
