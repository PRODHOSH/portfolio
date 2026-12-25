import {
  CircleGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import { clamp, damp, lerp, noise, rng, wrap } from '../../core/math';
import type { Rig } from '../../flight/camera';
import type { Controls, Sim } from '../../flight/sim';
import { show, type TrialDef } from '../../play/trials';
import { Kit } from '../../world/kit';
import { keepAlpha } from '../../world/nature';
import { U } from '../../world/time';
import { Drive, type Feel } from './drive';
import { Rover, glowBall } from './machines';
import { FURNITURE } from './races';
import { K, Pointer, STEER, Trial, sec, type Env } from './trial';

const v = new Vector3(),
  m4 = new Matrix4(),
  q4 = new Quaternion();
/** Driving about on a world with no road: everything that is not a race against a line. */
abstract class Roam extends Trial {
  protected drive: Drive;
  protected pointer: Pointer;
  protected reach = 640;
  protected limit = 1;
  constructor(def: TrialDef, env: Env, feel: Partial<Feel> = {}) {
    super(def, env);
    this.drive = new Drive({ top: 46, boost: 62, push: 1.1, grip: 3, turn: 2.2, gravity: 17, base: [4.6, 4.1], ...feel });
    this.machine = new Rover(env.ink);
    this.pointer = new Pointer(env.ink);
    this.g.add(this.pointer.g);
  }
  protected put(s: Sim, x: number, z: number, yaw: number) {
    s.pos.set(x, this.env.ground!.level(x, z), z);
    s.yaw = yaw;
    this.drive.reset();
  }
  protected wait(dt: number, s: Sim) {
    this.machine!.update(dt, { speed: 0, steer: 0, push: 0, brake: false });
    this.env.ground!.shadow(s.pos, s.yaw, 1);
  }
  protected roll(dt: number, c: Controls, s: Sim) {
    const D = this.drive,
      G = this.env.ground!,
      n = Math.max(1, Math.ceil(dt / 0.012)),
      k = this.done ? { ...c, pitch: 0, power: 0, turn: 0, brake: true, set: null } : c;
    for (let i = 0; i < n; i++) D.step(dt / n, k, s, G.level, this.limit);
    if (D.thump > 9) this.ev.push({ type: 'thump', k: Math.min(1, D.thump / 40) });
    D.thump = 0;
    for (const list of [G.hard, FURNITURE])
      for (const [x, z, r] of list)
        if (
          Math.abs(x - s.pos.x) < r + 3 &&
          Math.abs(z - s.pos.z) < r + 3 &&
          s.pos.y < G.level(x, z) + r * 1.2 &&
          Math.hypot(x - s.pos.x, z - s.pos.z) < r + 2.4 &&
          D.bump(s, x, z, r + 2.4) > 12
        )
          this.ev.push({ type: 'hit', side: 0 });
    const R = Math.hypot(s.pos.x, s.pos.z);
    if (R > this.reach) {
      s.yaw += clamp(wrap(Math.atan2(-s.pos.x, -s.pos.z) - s.yaw), -1, 1) * dt * 2.6;
      s.pos.x *= this.reach / R + (1 - this.reach / R) * Math.exp(-dt * 4);
      s.pos.z *= this.reach / R + (1 - this.reach / R) * Math.exp(-dt * 4);
    }
    this.machine!.update(dt, { speed: D.f, steer: D.steer, push: c.pitch > 0 || c.power > 0 ? 1 : 0, brake: c.brake });
    if (!D.air && D.speed > 14 && Math.random() < 0.6)
      this.ev.push({
        type: 'burst',
        at: new Vector3(s.pos.x - Math.sin(s.yaw) * 3, s.pos.y + 0.3, s.pos.z - Math.cos(s.yaw) * 3),
        n: 1,
        c: G.w.dust,
        sp: 5,
      });
    G.shadow(s.pos, s.yaw, 1);
  }
  help(touch: boolean) {
    return STEER(touch);
  }
  get power() {
    return 0.2 + Math.abs(this.drive.f) / 80;
  }
  dispose() {
    this.env.ground!.clear();
    super.dispose();
  }
}

/* ---------- Pluto: a snowball, a goal, and very little weight ---------- */
const BALL = 5.2,
  PITCH = { x: 0, z: 150, r: 125 };
class Football extends Roam {
  private ball: Mesh;
  private p = new Vector3();
  private vel = new Vector3();
  private shade: Mesh;
  private goal = new Group();
  private at = 0;
  private in = 0;
  private rest = 0;
  private spots: [number, number][] = [
    [0, 0],
    [-46, 22],
    [44, 34],
  ];
  constructor(def: TrialDef, env: Env) {
    super(def, env, { gravity: 13, top: 40, boost: 54, grip: 3.2, turn: 2.5 });
    const G = env.ground!;
    this.reach = 700;
    const geo = new IcosahedronGeometry(BALL, 5),
      P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      v.multiplyScalar(0.965 + noise(v.x * 0.9 + 9, v.y * 0.9 + v.z * 0.7 + 4) * 0.07);
      P.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    this.ball = new Mesh(
      geo,
      new ShaderMaterial({
        vertexShader:
          'varying vec3 N,P; void main(){ N=normalize(mat3(modelMatrix)*normal); P=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 N,P; uniform vec3 s; void main(){ float l=dot(normalize(N),s); float t=smoothstep(.0,.12,l)*.55+smoothstep(.45,.6,l)*.45; vec3 c=mix(vec3(.30,.36,.58),vec3(.97,.95,.92),t); vec3 q=normalize(P); float a=max(max(abs(q.x),abs(q.y)),abs(q.z)); c=mix(vec3(.62,.20,.13)*(.5+.5*t),c,smoothstep(.0,.02,abs(a-.86)-.018)); gl_FragColor=vec4(c,.62); }`,
        uniforms: { s: { value: new Vector3(G.w.sun[0], G.w.sun[1], G.w.sun[2]).normalize() } },
      }),
    );
    this.shade = blot(0.8);
    this.g.add(this.ball, this.shade, this.goal);
    const k = new Kit(),
      gz = PITCH.z + 98,
      y = G.level(PITCH.x, gz),
      W = 21;
    for (const s of [-1, 1]) {
      k.cyl(s * W, y - 2, gz, 0.6, 17, '#f8eed6', { id: 0.8 });
      k.rod([s * W, y + 14.6, gz], [s * W, y, gz + 13], 0.28, '#8f96b3', { id: 0.4 });
      k.rod([s * W, y + 0.4, gz], [s * W, y + 0.4, gz + 13], 0.28, '#8f96b3', { id: 0.4 });
    }
    k.rod([-W, y + 14.8, gz], [W, y + 14.8, gz], 0.6, '#f8eed6', { id: 0.8 });
    // the net
    for (let i = 1; i < 14; i++) {
      const x = -W + (i / 14) * W * 2;
      k.rod([x, y + 14.4, gz + 0.3], [x, y, gz + 13], 0.07, '#c9ced8', { id: 0.6 });
    }
    for (let i = 1; i < 6; i++)
      k.rod([-W, y + 14.6 * (1 - i / 6), gz + (13 * i) / 6], [W, y + 14.6 * (1 - i / 6), gz + (13 * i) / 6], 0.07, '#c9ced8', {
        id: 0.6,
      });
    // the edge of the pitch
    for (let i = 0; i < 54; i++) {
      const a = (i / 54) * 6.2832,
        x = PITCH.x + Math.sin(a) * PITCH.r,
        z = PITCH.z + Math.cos(a) * PITCH.r;
      if (z > gz - 6 && Math.abs(x) < W + 8) continue;
      k.box(x, G.level(x, z) - 0.6, z, 0.4, 3.2, 0.4, i % 2 ? '#c43d1c' : '#f8eed6', { id: i % 2 ? 0.9 : 0.8 });
    }
    const m = k.mesh(env.ink);
    m.castShadow = m.receiveShadow = false;
    m.frustumCulled = false;
    this.goal.add(m);
    G.clear((x, z, r) => Math.hypot(x - PITCH.x, z - PITCH.z) < PITCH.r + r + 12);
  }
  protected enter(s: Sim) {
    this.in = this.at = this.rest = 0;
    this.put(s, PITCH.x - 6, PITCH.z - 74, 0);
    this.drop();
  }
  private drop() {
    const [x, z] = this.spots[this.at % this.spots.length];
    this.p.set(PITCH.x + x, 0, PITCH.z - 30 + z);
    this.p.y = this.env.ground!.level(this.p.x, this.p.z) + BALL + (this.at ? 26 : 0);
    this.vel.set(0, 0, 0);
  }
  protected wait(dt: number, s: Sim) {
    super.wait(dt, s);
    this.roller(dt);
  }
  private roller(dt: number) {
    const G = this.env.ground!,
      P = this.p,
      V = this.vel,
      n = Math.max(1, Math.ceil(dt / 0.012)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      V.y -= 13 * h;
      P.addScaledVector(V, h);
      const y = G.level(P.x, P.z) + BALL;
      if (P.y < y) {
        P.y = y;
        V.y = V.y < -4 ? -V.y * 0.45 : 0;
        const sx = (G.level(P.x + 3, P.z) - G.level(P.x - 3, P.z)) / 6,
          sz = (G.level(P.x, P.z + 3) - G.level(P.x, P.z - 3)) / 6;
        V.x -= clamp(sx, -0.5, 0.5) * 9 * h;
        V.z -= clamp(sz, -0.5, 0.5) * 9 * h;
        const k = Math.exp(-0.42 * h);
        V.x *= k;
        V.z *= k;
      }
    }
    // rolling without slipping
    const sp = Math.hypot(V.x, V.z);
    if (sp > 0.05) {
      q4.setFromAxisAngle(v.set(V.z / sp, 0, -V.x / sp), (sp * dt) / BALL);
      this.ball.quaternion.premultiply(q4);
    }
    this.ball.position.copy(P);
    const y = G.level(P.x, P.z);
    this.shade.position.set(P.x, y + 0.12, P.z);
    this.shade.scale.setScalar(BALL * (1 + (P.y - y) * 0.02));
  }
  protected play(dt: number, c: Controls, s: Sim) {
    this.roll(dt, c, s);
    const P = this.p,
      V = this.vel,
      D = this.drive;
    this.roller(dt);
    // the nose of the car against the ball
    const fx = Math.sin(s.yaw),
      fz = Math.cos(s.yaw);
    for (const o of [2.4, -1.6]) {
      const x = P.x - (s.pos.x + fx * o),
        z = P.z - (s.pos.z + fz * o),
        d = Math.hypot(x, z) || 1,
        r = BALL + 2.1;
      if (d > r || Math.abs(P.y - s.pos.y) > BALL + 3) continue;
      const nx = x / d,
        nz = z / d,
        rel = (D.vx - V.x) * nx + (D.vz - V.z) * nz;
      P.x += nx * (r - d);
      P.z += nz * (r - d);
      if (rel > 0) {
        // a push goes mostly where the car points, so aiming feels like aiming
        const k = rel * 1.28,
          ax = nx * 0.55 + fx * 0.45,
          az = nz * 0.55 + fz * 0.45;
        V.x += ax * k;
        V.z += az * k;
        V.y += Math.min(9, rel * 0.16);
        D.vx -= nx * rel * 0.32;
        D.vz -= nz * rel * 0.32;
        if (rel > 7) this.ev.push({ type: 'thump', k: clamp(rel / 50) });
      }
    }
    const gz = PITCH.z + 98,
      x = P.x - PITCH.x,
      z = P.z - PITCH.z,
      R = Math.hypot(x, z);
    if (this.rest > 0) {
      if ((this.rest -= dt) <= 0 && !this.done) this.drop();
    } else if (P.z > gz && Math.abs(x) < 20) {
      this.in++;
      this.at++;
      this.rest = 1.3;
      V.multiplyScalar(0.25);
      this.ev.push({ type: 'good', n: this.in, at: P.clone() });
      if (this.in >= 3) this.end(this.clock * 1000, 'Three goals, one snowball.');
      else this.say(this.in === 1 ? 'Goal. Two more' : 'Goal. One more');
    } else if (R > PITCH.r - BALL && !(P.z > gz - 14 && Math.abs(x) < 21)) {
      const nx = x / R,
        nz = z / R,
        o = V.x * nx + V.z * nz;
      if (o > 0) {
        V.x -= nx * o * 1.7;
        V.z -= nz * o * 1.7;
      }
      P.x = PITCH.x + nx * (PITCH.r - BALL);
      P.z = PITCH.z + nz * (PITCH.r - BALL);
    }
    this.pointer.update(dt, s.pos, this.rest > 0 ? null : P, s.yaw);
  }
  hud(best?: number) {
    return { main: sec(this.clock * 1000), sub: `${this.in} of 3 goals${best ? `, best ${sec(best)}` : ''}` };
  }
  look(rig: Rig) {
    super.look(rig);
    rig.way.near = 1.05;
    rig.way.tip = -0.2;
  }
}
/** A round shadow lying on the ground. */
const blot = (k: number) => {
  const m = new Mesh(
    new CircleGeometry(1, 28).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      ...keepAlpha,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -40,
      uniforms: { k: { value: k } },
      vertexShader:
        'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying vec2 q; uniform float k; void main(){ gl_FragColor=vec4(.012,.012,.03,k*(1.-smoothstep(.75,1.,length(q)))); }',
    }),
  );
  m.renderOrder = 2;
  return m;
};

/* ---------- Mercury: keep to the night side ---------- */
const LANE = 455,
  WIDE = 62;
class Dawn extends Roam {
  private a = 0;
  private far = 0;
  private edge = 0;
  private v = 0;
  private hot = 0;
  private warned = false;
  constructor(def: TrialDef, env: Env) {
    super(def, env, { top: 50, boost: 68, push: 1.1, grip: 2.8, gravity: 19 });
    this.reach = 760;
    const G = env.ground!,
      k = new Kit();
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * 6.2832;
      for (const q of [-1, 1]) {
        const r = LANE + q * WIDE,
          x = Math.sin(a) * r,
          z = Math.cos(a) * r,
          y = G.level(x, z);
        k.box(x, y - 0.5, z, 0.3, 3, 0.3, '#eee3c8', { ry: a, id: 0.4 });
        k.ball(x, y + 2.9, z, 0.42, 0.42, 0.42, q > 0 ? '#ffd27a' : '#8fc4c9', { glow: 1, id: 0.95 });
      }
    }
    const m = k.mesh(env.ink);
    m.castShadow = m.receiveShadow = false;
    m.frustumCulled = false;
    this.g.add(m);
    G.clear((x, z, r) => {
      const R = Math.hypot(x, z);
      return Math.abs(R - LANE) < WIDE + 6 && (r < 1.4 || noise(x / 9, z / 9) > 0.62);
    });
    // boulders of our own, so that the road asks something of you
    const rnd = rng(77);
    for (let i = 0; i < 34; i++) {
      const a = 0.32 + (i / 34) * 5.75,
        r = LANE + (rnd() - 0.5) * WIDE * 1.7,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r,
        s = 3 + rnd() * 3.4;
      this.stones.push([x, z, s]);
    }
    const g = new IcosahedronGeometry(1, 2),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i);
      v.multiplyScalar(0.84 + 0.3 * noise(v.x * 2 + 7, v.y * 2 + v.z * 1.7 + 3));
      P.setXYZ(i, v.x, v.y * 0.85, v.z);
    }
    const flat = g.index ? g.toNonIndexed() : g;
    flat.computeVertexNormals();
    const im = new InstancedMesh(
      flat,
      new ShaderMaterial({
        vertexShader:
          'varying vec3 N; void main(){ N=normalize(mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec3 N; void main(){ float l=smoothstep(-.1,.35,N.y)*.45+smoothstep(-.4,.9,dot(N,normalize(vec3(.4,.5,-.7))))*.55; gl_FragColor=vec4(mix(vec3(.10,.12,.24),vec3(.62,.58,.62),l),.33); }',
      }),
      this.stones.length,
    );
    this.stones.forEach(([x, z, r], i) =>
      im.setMatrixAt(
        i,
        m4.compose(
          v.set(x, G.level(x, z) + r * 0.3, z),
          q4.setFromAxisAngle(new Vector3(0, 1, 0), i * 1.7),
          new Vector3(r, r, r),
        ),
      ),
    );
    im.frustumCulled = false;
    this.g.add(im);
  }
  private stones: [number, number, number][] = [];
  protected enter(s: Sim) {
    this.env.ground!.hard = [...this.env.ground!.hard.filter((q) => !this.stones.includes(q)), ...this.stones];
    this.a = 0;
    this.far = this.hot = 0;
    this.v = 34;
    this.edge = -0.36;
    this.warned = false;
    this.put(s, 0, LANE, Math.PI / 2);
    this.env.ground!.dawn(this.edge, 2.9, true);
  }
  protected play(dt: number, c: Controls, s: Sim) {
    const r = Math.hypot(s.pos.x, s.pos.z),
      off = Math.abs(r - LANE);
    this.limit = off > WIDE ? 0.55 : 1;
    this.roll(dt, c, s);
    this.a += wrap(Math.atan2(s.pos.x, s.pos.z) - this.a);
    this.far = Math.max(this.far, this.a * LANE);
    if (!this.done) {
      // never so far behind that it stops being a chase
      this.v += dt * (this.clock < 30 ? 0.62 : 0.42);
      const lag = (this.a - this.edge) * LANE;
      this.edge += ((lag > 300 ? Math.max(this.v, 62) : this.v) * dt) / LANE;
    }
    this.env.ground!.dawn(this.edge, 2.9, true);
    const lag = (this.a - this.edge) * LANE;
    this.hot = lag < 2 ? Math.min(1, this.hot + dt * (0.42 + Math.max(0, -lag) * 0.02)) : Math.max(0, this.hot - dt * 0.3);
    this.gauge = this.done ? 0 : this.hot;
    if (lag < 40 && !this.warned) {
      this.warned = true;
      this.say('The sunrise is right behind you');
    } else if (lag > 110) this.warned = false;
    if (this.hot >= 1 && !this.done) {
      this.flames = true;
      this.end(this.far * 10, 'Then the Sun came up.');
    }
    this.pointer.update(
      dt,
      s.pos,
      this.done ? null : v.set(Math.sin(this.a + 0.16) * LANE, s.pos.y, Math.cos(this.a + 0.16) * LANE),
      s.yaw,
    );
  }
  hud(best?: number) {
    const lag = Math.max(0, Math.round((this.a - this.edge) * LANE));
    return {
      main: show(this.def, Math.round(this.far * 10)),
      sub: `Sunrise ${lag} m behind${best ? `, best ${show(this.def, best)}` : ''}`,
    };
  }
  help(touch: boolean) {
    return `${STEER(touch)}. Follow the lamps`;
  }
  dispose() {
    this.env.ground!.dawn(0, 0, false);
    super.dispose();
  }
}

/* ---------- Io: what goes up in a volcano comes down ---------- */
type Bomb = { x: number; z: number; t: number; T: number; r: number; on: boolean };
class Lava extends Roam {
  private bombs: Bomb[] = [];
  private balls: InstancedMesh;
  private spots: InstancedMesh;
  private pools: { m: Mesh; t: number; x: number; z: number; r: number }[] = [];
  private next = 0;
  private far = 0;
  private lives = 3;
  private safe = 0;
  constructor(def: TrialDef, env: Env) {
    super(def, env, { top: 44, boost: 58, gravity: 18, turn: 2.4 });
    this.reach = 600;
    const N = 40;
    this.balls = new InstancedMesh(
      new IcosahedronGeometry(1, 2),
      new ShaderMaterial({
        uniforms: { uTime: U.uTime },
        vertexShader:
          'varying vec3 P; varying float f; void main(){ P=position; vec4 m=viewMatrix*instanceMatrix*vec4(position,1.); f=dot(normalize(mat3(viewMatrix)*mat3(instanceMatrix)*position),normalize(-m.xyz)); gl_Position=projectionMatrix*m; }',
        fragmentShader:
          'varying vec3 P; varying float f; uniform float uTime; void main(){ float a=sin(P.x*5.+uTime*3.)*sin(P.y*6.-uTime*2.)*sin(P.z*5.+1.); vec3 c=a>.12?vec3(.16,.05,.04):a>-.1?vec3(.95,.22,.03):vec3(1.3,.72,.20); gl_FragColor=vec4(c*(.6+.5*f),.7); }',
      }),
      N,
    );
    // where it will land: a dark spot that closes in
    this.spots = new InstancedMesh(
      new CircleGeometry(1, 30).rotateX(-Math.PI / 2),
      new ShaderMaterial({
        ...keepAlpha,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -60,
        vertexShader:
          'varying vec2 q; varying float k; void main(){ q=position.xz; k=instanceMatrix[1].y; vec3 p=position; p.y=0.; gl_Position=projectionMatrix*viewMatrix*vec4((instanceMatrix*vec4(p,1.)).xyz,1.); }',
        fragmentShader:
          'varying vec2 q; varying float k; void main(){ float r=length(q); float a=(1.-smoothstep(.97,1.,r))*step(.90,r)*.95; float c=(1.-smoothstep(k-.04,k,r))*.62; gl_FragColor=vec4(mix(vec3(.02,.01,.02),vec3(.75,.10,.02),step(.90,r)),max(a,c)); }',
      }),
      N,
    );
    this.spots.renderOrder = 2;
    for (const m of [this.balls, this.spots]) {
      m.frustumCulled = false;
      m.count = N;
      this.g.add(m);
    }
    for (let i = 0; i < N; i++) this.bombs.push({ x: 0, z: 0, t: 0, T: 1, r: 1, on: false });
    for (let i = 0; i < 14; i++) {
      const m = new Mesh(
        new CircleGeometry(1, 26).rotateX(-Math.PI / 2),
        new ShaderMaterial({
          ...keepAlpha,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -40,
          uniforms: { k: { value: 0 }, uTime: U.uTime },
          vertexShader:
            'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader:
            'varying vec2 q; uniform float k,uTime; void main(){ float a=atan(q.x,q.y),r=length(q)*(1.+.10*sin(a*5.)+.07*sin(a*9.+2.)); if(r>.92) discard; vec3 c=r<.45*k?vec3(1.4,.62,.16):r<.74*k?vec3(.95,.20,.03):vec3(.13,.05,.05); gl_FragColor=vec4(c,.96); }',
        }),
      );
      m.visible = false;
      m.renderOrder = 1;
      this.g.add(m);
      this.pools.push({ m, t: 0, x: 0, z: 0, r: 1 });
    }
    env.ground!.clear((_x, _z, r) => r < 2.2);
  }
  protected enter(s: Sim) {
    this.far = this.next = this.safe = 0;
    this.lives = 3;
    this.bombs.forEach((b) => (b.on = false));
    this.pools.forEach((p) => {
      p.t = 0;
      p.m.visible = false;
    });
    this.put(s, 0, -60, 0);
    this.draw();
  }
  private draw() {
    const G = this.env.ground!;
    this.bombs.forEach((b, i) => {
      if (!b.on) {
        this.balls.setMatrixAt(i, m4.makeScale(0, 0, 0));
        this.spots.setMatrixAt(i, m4);
        return;
      }
      const k = b.t / b.T,
        y = G.level(b.x, b.z);
      m4.makeRotationY(b.t * 3).scale(v.set(b.r * 0.42, b.r * 0.42, b.r * 0.42));
      m4.setPosition(b.x + (1 - k) * 70, y + (1 - k * k) * 210, b.z + (1 - k) * 120);
      this.balls.setMatrixAt(i, m4);
      m4.makeScale(b.r, clamp(k), b.r).setPosition(b.x, y + 0.2, b.z);
      this.spots.setMatrixAt(i, m4);
    });
    this.balls.instanceMatrix.needsUpdate = this.spots.instanceMatrix.needsUpdate = true;
  }
  protected play(dt: number, c: Controls, s: Sim) {
    const P = s.pos,
      D = this.drive,
      G = this.env.ground!;
    this.roll(dt, c, s);
    this.safe -= dt;
    if (!this.done) this.far += D.speed * dt;
    if (!this.done && (this.next -= dt) < 0) {
      const hard = clamp(this.clock / 80);
      this.next = lerp(0.62, 0.17, hard);
      const b = this.bombs.find((q) => !q.on);
      if (b) {
        const T = lerp(2.3, 1.55, hard),
          aim = Math.random() < 0.55 ? T : Math.random() * T * 1.3,
          wide = Math.random() < 0.4 ? 9 : 48;
        b.on = true;
        b.t = 0;
        b.T = T;
        b.r = 8 + Math.random() * 7;
        b.x = P.x + D.vx * aim + (Math.random() - 0.5) * 2 * wide;
        b.z = P.z + D.vz * aim + (Math.random() - 0.5) * 2 * wide;
      }
    }
    for (const b of this.bombs) {
      if (!b.on) continue;
      b.t += dt;
      if (b.t < b.T) continue;
      b.on = false;
      const y = G.level(b.x, b.z),
        d = Math.hypot(P.x - b.x, P.z - b.z);
      this.ev.push({ type: 'boom', at: new Vector3(b.x, y + 1, b.z) });
      const p = this.pools.reduce((a, q) => (q.t < a.t ? q : a));
      Object.assign(p, { t: 7, x: b.x, z: b.z, r: b.r * 0.72 });
      p.m.visible = true;
      p.m.position.set(b.x, y + 0.16, b.z);
      p.m.scale.setScalar(p.r);
      if (d < b.r && P.y < y + 7) this.burn(s, b.x, b.z);
    }
    for (const p of this.pools)
      if (p.t > 0) {
        p.t -= dt;
        (p.m.material as ShaderMaterial).uniforms.k.value = clamp(p.t / 5);
        if (p.t <= 0) p.m.visible = false;
        else if (p.t > 2.5 && !D.air && Math.hypot(P.x - p.x, P.z - p.z) < p.r * 0.7) this.burn(s, p.x, p.z);
      }
    this.draw();
  }
  private burn(s: Sim, x: number, z: number) {
    if (this.safe > 0 || this.done) return;
    this.safe = 1.8;
    this.lives--;
    this.drive.vy = 13;
    this.drive.air = true;
    s.pos.y += 0.5;
    this.drive.bump(s, x, z, Math.hypot(s.pos.x - x, s.pos.z - z) + 0.1, 0.7);
    this.ev.push({ type: 'hit', side: 0 });
    if (this.lives <= 0) this.end(this.far * 10, `${Math.round(this.clock)} seconds under a volcano.`);
    else this.say(this.lives === 1 ? 'One more hit and it is over' : 'That one got you. Two left');
  }
  hud(best?: number) {
    return {
      main: show(this.def, Math.round(this.far * 10)),
      sub: `${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left${best ? `, best ${show(this.def, best)}` : ''}`,
    };
  }
  help(touch: boolean) {
    return `${STEER(touch)}. Stay out of the rings`;
  }
}

/* ---------- Callisto: listen ---------- */
class Signals extends Roam {
  private list: { p: Vector3; found: boolean; m: Mesh; light: Mesh; k: number }[] = [];
  private got = 0;
  private beep = 0;
  private near = 0;
  constructor(def: TrialDef, env: Env) {
    super(def, env, { top: 50, boost: 66, gravity: 15 });
    this.reach = 560;
    for (let i = 0; i < 5; i++) {
      const k = new Kit();
      k.ball(0, 0, 0, 1.5, 1.5, 1.5, '#c9ced8', { id: 0.5 });
      k.ring(0, 0, 0, 1.55, 0.14, '#c43d1c', { rx: 1.5708, id: 0.7 });
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * 6.2832 + 0.5;
        k.rod([Math.cos(a), -0.4, Math.sin(a)], [Math.cos(a) * 4.4, -2.6, Math.sin(a) * 4.4], 0.08, '#8f96b3', { id: 0.4 });
      }
      const m = k.mesh(env.ink),
        light = glowBall('#ffb35a', 0.9);
      m.castShadow = m.receiveShadow = false;
      m.frustumCulled = false;
      light.scale.setScalar(5);
      this.g.add(m, light);
      this.list.push({ p: new Vector3(), found: false, m, light, k: 0 });
    }
    env.ground!.clear((_x, _z, r) => r < 1.6);
  }
  protected enter(s: Sim) {
    this.got = this.beep = this.near = 0;
    this.put(s, 0, -50, 0);
    // the same pattern every time, turned a different way, so nobody can learn it and everybody drives the same distance
    const turn = Math.random() * 6.2832,
      G = this.env.ground!;
    const spots: [number, number][] = [
      [0.1, 250],
      [1.35, 390],
      [2.75, 300],
      [3.95, 430],
      [5.2, 330],
    ];
    this.list.forEach((q, i) => {
      const [a, r] = spots[i];
      q.p.set(Math.sin(a + turn) * r, 0, Math.cos(a + turn) * r);
      q.p.y = G.level(q.p.x, q.p.z);
      q.found = false;
      q.k = 0;
      this.pose(q, 0);
    });
  }
  private pose(q: (typeof this.list)[number], dt: number) {
    if (q.found) q.k = Math.min(1, q.k + dt * 0.9);
    const y = lerp(-3.6, 5.5, 1 - (1 - q.k) ** 3);
    q.m.position.set(q.p.x, q.p.y + y, q.p.z);
    q.m.rotation.y += dt * 1.5;
    q.light.position.copy(q.m.position);
    q.m.visible = q.light.visible = q.k > 0;
  }
  protected play(dt: number, c: Controls, s: Sim) {
    this.roll(dt, c, s);
    let d = 1e9;
    for (const q of this.list) {
      if (!q.found) {
        const e = Math.hypot(q.p.x - s.pos.x, q.p.z - s.pos.z);
        if (e < 13) {
          q.found = true;
          this.got++;
          this.ev.push({ type: 'good', n: this.got, at: q.p.clone().setY(q.p.y + 3) });
          if (this.got >= 5) this.end(this.clock * 1000, 'All five are back on the air.');
          else this.say(`Found one. ${5 - this.got} to go`);
        } else d = Math.min(d, e);
      }
      this.pose(q, dt);
    }
    this.near = clamp(1 - (d - 13) / 420);
    if (!this.done && (this.beep -= dt) < 0) {
      this.beep = lerp(1.5, 0.12, Math.pow(this.near, 1.5));
      this.ev.push({ type: 'beep', k: this.near });
    }
  }
  hud(best?: number) {
    const n = Math.max(0, Math.min(10, Math.ceil(this.near * 10)));
    return {
      main: sec(this.clock * 1000),
      sub: `Signal ${n} of 10, ${this.got} of 5 found${best ? `, best ${sec(best)}` : ''}`,
    };
  }
  help(touch: boolean) {
    return `${STEER(touch)}. Faster beeps mean closer`;
  }
}

/* ---------- Ganymede: one ramp ---------- */
const LIP = { x: 0, z: -250, h: 17 },
  RUN = 270;
class Jumper extends Roam {
  private stage: 'run' | 'fly' | 'slide' | 'rest' = 'run';
  private v = 0;
  private vy = 0;
  private best = 0;
  private go = 0;
  private tries: number[] = [];
  private pressed = false;
  private note = '';
  brake = 'Jump';
  constructor(def: TrialDef, env: Env) {
    super(def, env);
    const G = env.ground!,
      k = new Kit(),
      z0 = LIP.z - RUN,
      n = 40;
    // the ramp: a slide that dips, then kicks up
    for (let i = 0; i < n; i++) {
      const a = z0 - 30 + (i / n) * (RUN + 30),
        b = z0 - 30 + ((i + 1) / n) * (RUN + 30),
        ya = this.ramp(a),
        yb = this.ramp(b),
        L = Math.hypot(b - a, yb - ya);
      k.tilt(LIP.x, (ya + yb) / 2, (a + b) / 2, -Math.atan2(yb - ya, b - a), 0, 0, () => {
        k.box(0, -0.8, 0, 15, 0.8, L + 0.1, i % 2 ? '#eee3c8' : '#e0d2b0', { id: 0.3 });
        for (const s of [-1, 1])
          k.box(s * 7.6, -0.8, 0, 0.7, 1.7, L + 0.1, i >= n - 5 ? '#ffd27a' : '#c43d1c', { id: 0.7, glow: i >= n - 5 ? 0.6 : 0 });
      });
      if (i % 4 === 1)
        for (const s of [-1, 1]) {
          const g = G.level(LIP.x + s * 7, a);
          if (ya - g > 2) k.rod([s * 6.8, ya - 0.8, a], [s * 8.4, g - 1, a], 0.4, '#8f96b3', { id: 0.45 });
        }
    }
    // a line every fifty metres, posts at the sides
    for (let d = 50; d <= 650; d += 50) {
      const z = LIP.z + d,
        big = d % 100 === 0;
      for (const s of [-1, 1]) {
        const x = s * 40,
          g = G.level(x, z);
        k.box(x, g - 1, z, 0.7, big ? 13 : 7, 0.7, big ? '#c43d1c' : '#eee3c8', { id: big ? 0.8 : 0.5 });
        for (let j = 0; j < (big ? d / 100 : 0); j++) k.box(x, g + 2 + j * 1.6, z - 0.5, 2.6, 0.8, 0.3, '#f8eed6', { id: 0.9 });
      }
    }
    const m = k.mesh(env.ink);
    m.castShadow = m.receiveShadow = false;
    m.frustumCulled = false;
    this.g.add(m);
    G.clear((x, z, r) => Math.abs(x) < 44 + r && z > LIP.z - RUN - 60);
    this.reach = 800;
  }
  private base() {
    return this.env.ground!.level(LIP.x, LIP.z);
  }
  private top = 0;
  /** Height of the ramp under the wheels. */
  private ramp(z: number) {
    this.top ||= Math.max(
      this.base() + LIP.h,
      ...Array.from({ length: 12 }, (_, i) => this.env.ground!.level(LIP.x, LIP.z - i * 24) + 5),
    );
    const t = clamp((LIP.z - z) / RUN, 0, 1.12);
    // flat at the lip's height minus a dip, high at the start
    return this.top + t * t * 46 - Math.sin(clamp(t / 0.34) * Math.PI) * 6;
  }
  protected enter(s: Sim) {
    this.tries = [];
    this.best = 0;
    this.ready(s);
  }
  private ready(s: Sim) {
    this.stage = 'run';
    this.v = this.vy = this.go = 0;
    this.pressed = true;
    s.pos.set(LIP.x, this.ramp(LIP.z - RUN), LIP.z - RUN);
    s.yaw = s.bank = 0;
    s.pitch = -0.2;
  }
  protected wait(dt: number, s: Sim) {
    this.machine!.update(dt, { speed: 0, steer: 0, push: 0, brake: false });
    this.env.ground!.shadow(s.pos, 0, 1);
  }
  protected play(dt: number, c: Controls, s: Sim) {
    const P = s.pos,
      G = this.env.ground!,
      g = 15;
    if (!c.brake) this.pressed = false;
    s.speed = 18 + this.v * 0.5;
    if (this.stage === 'run') {
      const slope = (this.ramp(P.z + 2) - this.ramp(P.z - 2)) / 4,
        gas = c.pitch > 0 || c.power > 0 || (c.set ?? 0) > 0.3;
      this.v = clamp(this.v + (-slope * 46 + (gas ? 15 : 4)) * dt, 0, 96);
      P.z += this.v * dt;
      P.x = clamp(P.x - c.turn * this.v * 0.22 * dt, LIP.x - 5, LIP.x + 5);
      P.y = this.ramp(P.z);
      s.pitch = lerp(s.pitch, Math.atan(slope), damp(12, dt));
      s.throttle = 0.4 + this.v / 160;
      const left = LIP.z - P.z;
      if ((c.brake && !this.pressed && left < 60) || left <= 0) {
        // the closer to the edge, the more the springs give you
        const k = left <= 0 ? 0 : clamp(1 - left / 46);
        this.vy = this.v * Math.sin(Math.max(0, s.pitch)) + 6 + k * k * 17;
        this.stage = 'fly';
        this.note = left <= 0 ? 'Rolled off the end' : left < 6 ? 'Perfect jump' : left < 16 ? 'Good jump' : 'A little early';
        this.say(this.note);
        this.ev.push({ type: 'good', n: k > 0.85 ? 5 : k > 0.6 ? 3 : 1, at: P.clone() });
        s.pitch = 0.2;
      }
    } else if (this.stage === 'fly') {
      // no air to glide on, only the little thrusters: nose up holds you there a bit longer, nose down goes faster
      s.pitch = clamp(s.pitch + (c.pitch * 1.15 - 0.4) * dt, -0.9, 0.9);
      const lift = clamp(1 - Math.abs(s.pitch - 0.22) / 0.55);
      this.vy -= g * (1 - lift * 0.36) * dt;
      P.z += this.v * dt;
      P.y += this.vy * dt;
      P.x = clamp(P.x - c.turn * 14 * dt, -36, 36);
      s.bank = lerp(s.bank, -c.turn * 0.25, damp(4, dt));
      if (lift > 0.4 && Math.random() < 0.6)
        this.ev.push({ type: 'burst', at: new Vector3(P.x, P.y - 0.4, P.z - 1), n: 1, c: [0.75, 0.88, 1], sp: 5 });
      const h = G.level(P.x, P.z);
      if (P.y <= h) {
        P.y = h;
        const d = Math.max(0, P.z - LIP.z),
          clean = s.pitch > -0.35 && s.pitch < 0.6,
          m = Math.round((clean ? d : d * 0.8) * 10);
        this.tries.push(m);
        this.best = Math.max(this.best, m);
        this.stage = 'slide';
        this.go = 0;
        this.ev.push({ type: 'thump', k: clean ? 0.5 : 1 }, { type: 'burst', at: P.clone(), n: 40, c: G.w.dust, sp: 18 });
        this.say(clean ? `${show(this.def, m)}` : `${show(this.def, m)}. Landing nose first costs a fifth`);
      }
    } else {
      this.go += dt;
      this.v *= Math.exp(-1.5 * dt);
      P.z = Math.min(P.z + this.v * dt, 700);
      P.y = G.level(P.x, P.z);
      const slope = (G.level(P.x, P.z + 2) - G.level(P.x, P.z - 2)) / 4;
      s.pitch = lerp(s.pitch, Math.atan(slope), damp(9, dt));
      s.bank = lerp(s.bank, 0, damp(6, dt));
      if (this.go > 2 && this.stage === 'slide') {
        if (this.tries.length >= 3) {
          this.stage = 'rest';
          this.end(this.best, `Three jumps: ${this.tries.map((t) => show(this.def, t)).join(', ')}.`);
        } else {
          this.ready(s);
          this.moved = true;
        }
      }
    }
    this.machine!.update(dt, { speed: this.v, steer: -c.turn, push: 1, brake: false });
    G.shadow(P, 0, 1, this.stage !== 'run');
  }
  hud(best?: number) {
    const now = this.stage === 'fly' ? Math.max(0, Math.round((this.last - LIP.z) * 10)) : this.best;
    return {
      main: show(this.def, now),
      sub: `Jump ${Math.min(3, this.tries.length + (this.stage === 'run' || this.stage === 'fly' ? 1 : 0))} of 3${best ? `, best ${show(this.def, best)}` : ''}`,
    };
  }
  private last = 0;
  step(dt: number, c: Controls, s: Sim, lost: number) {
    super.step(dt, c, s, lost);
    this.last = s.pos.z;
  }
  look(rig: Rig) {
    super.look(rig);
    rig.way.near = 1.05;
  }
  help(touch: boolean) {
    return touch
      ? 'Push up for speed. Tap Jump just before the edge, then keep the nose level in the air'
      : `Hold ${K('W')} for speed, ${K('Space')} just before the edge, then tap ${K('W')} to keep the nose level`;
  }
  get power() {
    return this.stage === 'run' ? 0.3 + this.v / 110 : 0.15;
  }
}
export const pluto = (d: TrialDef, e: Env) => new Football(d, e);
export const mercury = (d: TrialDef, e: Env) => new Dawn(d, e);
export const io = (d: TrialDef, e: Env) => new Lava(d, e);
export const callisto = (d: TrialDef, e: Env) => new Signals(d, e);
export const ganymede = (d: TrialDef, e: Env) => new Jumper(d, e);
