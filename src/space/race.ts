import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Group,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Material,
} from 'three';
import { clamp, damp, lerp, noise, rng, smooth } from '../core/math';
import type { Controls, Sim } from '../flight/sim';
import { Kit } from '../world/kit';
import { U } from '../world/time';

/** Down Valles Marineris on Mars, against the clock. The real one is over 4,000 km long and up to 7 km deep. */
export const LEN = 4300,
  GATES = 12;
const cx = (z: number) => {
  const k = smooth(120, 520, z);
  return k * (Math.sin(z / 233) * 74 + Math.sin(z / 131 + 1.3) * 31 + Math.sin(z / 611 + 0.4) * 90 - Math.sin(1.3) * 0);
};
const wide = (z: number) => lerp(46, 25 + noise(z / 260, 3.3) * 25, smooth(100, 420, z)) + smooth(LEN - 260, LEN, z) * 30;
/** How far the wall stands from the middle at a height: ledges below, open sky above. */
const wall = (z: number, y: number, side: number) => {
  const w = wide(z),
    a = noise(z / 46, side * 7 + 1.5) * 9 + noise(z / 15, side * 3 + 8) * 2.6;
  const t = clamp(y / 120),
    ledge = Math.floor(t * 5.2 + noise(z / 90, side + 4) * 0.8) / 5.2;
  return w + a + ledge * 27 + t * 10;
};
type Post = { x: number; z: number; r: number; top: number };
type Beam = { z: number; y: number; h: number; d: number };
export type RaceEvent =
  | { type: 'count'; n: number }
  | { type: 'go' }
  | { type: 'gate'; n: number }
  | { type: 'miss' }
  | { type: 'hit'; side: number }
  | { type: 'end'; t: number };

export class Race {
  scene = new Scene();
  t = 0;
  clock = 0;
  speed = 0;
  gate = 0;
  done = false;
  missed = 0;
  ev: RaceEvent[] = [];
  pre = 3.6;
  private said = 4;
  private posts: Post[] = [];
  private beams: Beam[] = [];
  private gates: { g: Mesh; x: number; y: number; z: number; r: number; m: ShaderMaterial; hit: number }[] = [];
  private vyaw = 0;
  private vp = 0;
  private stun = 0;
  private far = 0;
  constructor(ink: Material) {
    const S = this.scene,
      sun = new Vector3(0.42, 0.72, 0.4).normalize(),
      L = new DirectionalLight(0xffffff, Math.PI);
    L.position.copy(sun).multiplyScalar(100);
    S.add(L, L.target, new AmbientLight(0, 0));
    const fogs = `vec3 air(vec3 d){ float y=max(d.y,0.); return mix(vec3(.72,.43,.22),vec3(.40,.18,.08),pow(smoothstep(0.,.75,y),.6))+vec3(.35,.25,.14)*pow(max(0.,dot(d,vec3(${sun.toArray().map((v) => v.toFixed(4))}))),14.); }`;
    const dome = new Mesh(
      new SphereGeometry(1, 32, 24),
      new ShaderMaterial({
        side: BackSide,
        depthTest: false,
        depthWrite: false,
        vertexShader:
          'varying vec3 D; void main(){ D=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
        fragmentShader: `varying vec3 D; ${fogs} void main(){ vec3 d=normalize(D); float k=acos(clamp(dot(d,vec3(${sun.toArray().map((v) => v.toFixed(4))})),-1.,1.)); gl_FragColor=vec4(air(d)+vec3(1.,.95,.85)*smoothstep(.012,.009,k)*3.,0.); }`,
      }),
    );
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    S.add(dome);
    // the gorge: one long ribbon, floor and both walls
    const zs = 620,
      ys = 26,
      rows: [number, number][] = [];
    for (let i = ys; i >= 0; i--) rows.push([-1, i / ys]);
    for (let i = 1; i < 6; i++) rows.push([0, i / 6]);
    for (let i = 0; i <= ys; i++) rows.push([1, i / ys]);
    const n = rows.length,
      P = new Float32Array((zs + 1) * n * 3),
      I: number[] = [];
    for (let j = 0; j <= zs; j++) {
      const z = -260 + (j / zs) * (LEN + 1100),
        c = cx(z);
      rows.forEach(([s, t], i) => {
        let x: number, y: number;
        if (!s) {
          const w = wall(z, 0, -1),
            e = wall(z, 0, 1);
          x = lerp(-w, e, t);
          y = noise(x / 11, z / 13) * 2.4 - 1;
        } else {
          const Y = t * 150;
          x = s * (t >= 1 ? wall(z, 140, s) + 240 : wall(z, Y, s) + noise(z / 7, Y / 6 + s) * 1.6);
          y = t >= 1 ? 146 + noise(z / 60, s) * 8 : Y + noise(z / 9, Y / 5) * 2;
        }
        P.set([c + x, y, z], (j * n + i) * 3);
      });
      if (j < zs)
        for (let i = 0; i < n - 1; i++) {
          const a = j * n + i;
          I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
        }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const rock = new ShaderMaterial({
      uniforms: { uTime: U.uTime },
      side: 2,
      vertexShader: 'varying vec3 W,N; void main(){ N=normal; W=position; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }',
      fragmentShader: `varying vec3 W,N; ${fogs} float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float v(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 n=normalize(N); if(!gl_FrontFacing) n=-n; vec3 V=W-cameraPosition; float d=length(V); V/=d; float w=v(W.xz*.05)*5.+v(W.zx*.31+W.y*.2)*1.3; float b=W.y*.17+w*.22; float f=floor(b),k=h(vec2(f,3.)); vec3 c=mix(vec3(.30,.115,.055),vec3(.60,.27,.12),k); c=mix(c,vec3(.72,.45,.27),step(.80,k)); c*=.86+.28*v(vec2(W.z*.9+W.x*.9,W.y*2.4)); float flatN=smoothstep(.55,.8,n.y); c=mix(c,mix(vec3(.44,.19,.09),vec3(.60,.30,.15),v(W.xz*.13)*.6+v(W.xz*.9)*.4),flatN); float cr=smoothstep(.04,.0,abs(fract(b)-.5)-.45)*0.; n=normalize(n+vec3(0.,(v(vec2(W.z*.5+W.x*.5,W.y*1.3))-.5)*.7,0.)*(1.-flatN)); float l=dot(n,vec3(${sun.toArray().map((x) => x.toFixed(4))})); float lit=smoothstep(.02,.14,l)*(.75+.3*l); lit*=mix(.45,1.,smoothstep(4.,70.,W.y)); c*=mix(vec3(.40,.24,.24),vec3(1.,.90,.74),lit)+cr; c=mix(c,air(normalize(vec3(V.x,max(V.y,.02),V.z))),1.-exp(-max(0.,d-60.)*.00085)); gl_FragColor=vec4(c,.05); }`,
    });
    const m = new Mesh(g, rock);
    m.frustumCulled = false;
    S.add(m);
    // stone in the way: arches to fly under or over, and stacks to fly round
    const R = rng(23),
      pos: number[] = [],
      add = (G: BufferGeometry, x: number, y: number, z: number, sx: number, sy: number, sz: number, wob: number) => {
        const p = (G.index ? G.toNonIndexed() : G).attributes.position;
        for (let i = 0; i < p.count; i++) {
          const a = p.getX(i) * sx,
            b = p.getY(i) * sy,
            c = p.getZ(i) * sz,
            q = (noise(a / 5 + x, b / 4 + c / 5) - 0.5) * wob;
          pos.push(x + a + q, y + b + q * 0.5, z + c + (noise(b / 5 + z, a / 6) - 0.5) * wob);
        }
      };
    /** A tower the wind has carved: wide foot, waist, heavier cap, ledges where the hard layers are. */
    const stack = (x: number, z: number, r: number, top: number) => {
      const H = 34,
        A = 18,
        p = (i: number, j: number) => {
          const t = i / H,
            a = ((j % A) / A) * 6.283,
            y = t * top,
            led = Math.floor(y / 6.5 + noise(x, i / 5) * 0.6),
            k =
              r *
              (0.78 + 0.75 * Math.pow(1 - t, 3.2) + 0.2 * smooth(0.62, 0.86, t)) *
              (0.86 + noise(led * 1.7, x) * 0.26) *
              (0.86 + noise(Math.cos(a) * 1.4 + 5 + x, Math.sin(a) * 1.4 + 5 + y / 22) * 0.3) *
              Math.sqrt(Math.max(0, 1 - Math.pow(t, 14)));
          return [x + Math.cos(a) * k + Math.sin(t * 2.4 + x) * 1.6, y, z + Math.sin(a) * k];
        };
      for (let i = 0; i < H; i++)
        for (let j = 0; j < A; j++) {
          const a = p(i, j),
            b = p(i, j + 1),
            c = p(i + 1, j),
            d = p(i + 1, j + 1);
          pos.push(...a, ...c, ...b, ...b, ...c, ...d);
        }
    };
    const ball = new SphereGeometry(1, 14, 12);
    for (let z = 640, i = 0; z < LEN - 260; z += 175 + R() * 60, i++) {
      const w = wide(z),
        c = cx(z);
      if (i % 3 === 0) {
        const y = 30 + R() * 26,
          h = 13 + R() * 6;
        for (let k = 0; k < 9; k++) {
          const u = k / 8 - 0.5;
          add(
            ball,
            c + u * (w * 2 + 58),
            y + h / 2 + Math.abs(u) * -14 + 4,
            z + Math.sin(k) * 2,
            (w * 2 + 58) / 12,
            h / 2 + 2 + Math.abs(u) * 13,
            9 + R() * 3,
            5,
          );
        }
        this.beams.push({ z, y: y - 1, h: h + 3, d: 9 });
      } else {
        const s = i % 2 ? 1 : -1,
          x = c + s * w * (0.12 + R() * 0.4),
          r = 6 + R() * 5,
          top = 60 + R() * 45;
        stack(x, z, r, top);
        this.posts.push({ x, z, r: r * 1.12, top: top + 5 });
      }
    }
    const q = new BufferGeometry();
    q.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    q.computeVertexNormals();
    const stones = new Mesh(q, rock);
    stones.frustumCulled = false;
    S.add(stones);
    // gates
    for (let i = 0; i < GATES; i++) {
      const last = i === GATES - 1,
        z = last ? LEN : 420 + i * ((LEN - 420) / (GATES - 1)),
        r = last ? 24 : 15,
        near = this.beams.find((b) => Math.abs(b.z - z) < 60);
      let x = cx(z) + (last ? 0 : (R() - 0.5) * wide(z) * 0.7),
        y = last ? 30 : near ? near.y + near.h + 22 : 22 + R() * 26;
      for (const p of this.posts)
        if (Math.abs(p.z - z) < 40 && Math.abs(p.x - x) < p.r + r) x = p.x + (x > p.x ? 1 : -1) * (p.r + r + 2);
      x = cx(z) + clamp(x - cx(z), -wide(z) + r + 2, wide(z) - r - 2);
      y = Math.max(y, r + 5);
      const mt = new ShaderMaterial({
        uniforms: { on: { value: 0 }, uTime: U.uTime },
        vertexShader:
          'varying vec3 N; varying vec2 q; void main(){ q=uv; N=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec3 N; varying vec2 q; uniform float on,uTime; void main(){ float s=step(.5,fract(q.x*12.+uTime*.25)); vec3 c=mix(vec3(.60,.05,.012),vec3(.95,.87,.70),s); c=mix(c,vec3(1.,.72,.25)*1.3,on); gl_FragColor=vec4(c*(.75+.35*max(0.,N.y+.3)),.8); }',
      });
      const G = new Mesh(new TorusGeometry(r, last ? 1.6 : 1.05, 10, 56), mt);
      G.position.set(x, y, z);
      G.rotation.y = Math.atan2(cx(z + 5) - cx(z - 5), 10);
      G.frustumCulled = false;
      S.add(G);
      this.gates.push({ g: G, x, y, z, r, m: mt, hit: 0 });
    }
    {
      const cv = document.createElement('canvas');
      cv.width = 1024;
      cv.height = 192;
      const c = cv.getContext('2d')!;
      c.fillStyle = '#c43d1c';
      c.fillRect(0, 0, 1024, 192);
      c.fillStyle = '#f8eed6';
      c.font = '118px Bungee';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('FINISH', 512, 104);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++)
          if ((i + j) % 2) {
            c.fillRect(i * 32, j * 32, 32, 32);
            c.fillRect(1024 - (i + 1) * 32, j * 32, 32, 32);
          }
      const t = new CanvasTexture(cv);
      t.colorSpace = NoColorSpace;
      const f = this.gates[GATES - 1],
        M = new Mesh(
          new PlaneGeometry(52, 9.75),
          new ShaderMaterial({
            side: 2,
            uniforms: { t: { value: t } },
            vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader:
              'varying vec2 q; uniform sampler2D t; void main(){ vec2 p=gl_FrontFacing?q:vec2(1.-q.x,q.y); gl_FragColor=vec4(pow(texture2D(t,p).rgb,vec3(2.2)),.9); }',
          }),
        );
      M.position.set(f.x, f.y + f.r + 8, f.z);
      M.rotation.y = Math.PI + f.g.rotation.y;
      M.frustumCulled = false;
      const k = new Kit();
      for (const s of [-1, 1]) k.rod([f.x + s * 26, 0, f.z + 0.6], [f.x + s * 26, f.y + f.r + 13, f.z + 0.6], 0.8, '#eee3c8');
      const pm = k.mesh(ink);
      pm.castShadow = false;
      pm.frustumCulled = false;
      const w = new Group();
      w.add(M, pm);
      S.add(w);
    }
  }
  enter(s: Sim) {
    this.t = this.clock = this.gate = this.missed = 0;
    this.speed = 0;
    this.pre = 3.6;
    this.said = 4;
    this.done = false;
    this.ev = [];
    this.vyaw = this.vp = this.stun = 0;
    this.far = 0;
    for (const g of this.gates) {
      g.hit = 0;
      g.m.uniforms.on.value = 0;
      g.g.scale.setScalar(1);
      g.g.visible = true;
    }
    s.pos.set(cx(0), 24, 0);
    s.yaw = s.pitch = s.bank = s.rollT = s.boost = 0;
    s.speed = 24;
    s.ground = false;
    s.auto = null;
  }
  /** Progress along the canyon, 0 to 1. */
  get part() {
    return clamp(this.far / LEN);
  }
  step(dt: number, c: Controls, s: Sim, lost: number) {
    const P = s.pos;
    this.t += dt;
    this.pre -= dt;
    for (const g of this.gates)
      if (g.hit) {
        g.hit += dt;
        g.g.scale.setScalar(1 + g.hit * 1.6);
        g.g.visible = g.hit < 0.35;
      }
    if (this.pre > 0) {
      const n = Math.ceil(this.pre / 0.95);
      if (n < this.said && n <= 3) {
        this.said = n;
        this.ev.push({ type: 'count', n });
      }
      P.y = 24 + Math.sin(this.t * 2) * 0.3;
      s.throttle = 0.4;
      return;
    }
    if (this.said) {
      this.said = 0;
      this.ev.push({ type: 'go' });
      this.speed = 60;
    }
    if (!this.done) this.clock += dt;
    this.stun -= dt;
    s.boost = lerp(s.boost, c.power > 0 ? 1 : 0, damp(4, dt));
    let want = (c.power > 0 ? 142 : 100) * (1 - lost * 0.07);
    if (c.brake) want = 52;
    if (c.set != null) want = 60 + c.set * 84;
    if (this.stun > 0) want = 48;
    if (this.done) want = clamp((LEN + 520 - P.z) * 0.4, 0, 90);
    this.speed = lerp(this.speed, want, damp(want < this.speed ? 3 : 1.1, dt));
    if (c.roll && !s.rollT) {
      s.rollT = 1e-4;
      s.rollDir = c.roll;
    }
    if (s.rollT) {
      s.rollT += dt / 0.8;
      if (s.rollT >= 1) s.rollT = 0;
    }
    const dir = Math.atan2(cx(P.z + 30) - cx(P.z - 4), 34),
      off = s.yaw - dir;
    this.vyaw = lerp(this.vyaw, -c.turn * 1.75, damp(7, dt));
    s.yaw += this.vyaw * dt;
    if (Math.abs(c.turn) < 0.1) s.yaw += -off * damp(1.7, dt);
    s.yaw = clamp(s.yaw, dir - 1, dir + 1);
    s.bank = lerp(s.bank, this.vyaw * 0.6 - off * 0.25, damp(6, dt));
    this.vp = lerp(this.vp, c.pitch, damp(7, dt));
    s.pitch = clamp(lerp(s.pitch, this.vp * 0.62, damp(4.5, dt)), -0.7, 0.7);
    const z0 = P.z,
      y0 = P.y,
      x0 = P.x;
    P.x += Math.sin(s.yaw) * Math.cos(s.pitch) * this.speed * dt;
    P.z += Math.cos(s.yaw) * Math.cos(s.pitch) * this.speed * dt;
    P.y += Math.sin(s.pitch) * this.speed * dt;
    this.far = P.z;
    if (P.y > 104) {
      P.y = lerp(P.y, 104, damp(6, dt));
      s.pitch = Math.min(s.pitch, 0);
    }
    if (P.y < 3.4) {
      P.y = 3.4;
      s.pitch = Math.max(s.pitch, 0.12);
    }
    const hit = (side: number) => {
      if (this.stun > 0.2) return;
      this.stun = 0.55;
      this.ev.push({ type: 'hit', side });
    };
    const mid = cx(P.z),
      dx = P.x - mid,
      sd = Math.sign(dx) || 1,
      W = wall(P.z, P.y, sd) - 6.4;
    if (Math.abs(dx) > W) {
      P.x = mid + sd * (W - 0.4);
      s.yaw = lerp(s.yaw, dir - sd * 0.28, 0.6);
      hit(sd);
    }
    for (const p of this.posts) {
      if (Math.abs(p.z - P.z) > p.r + 6 || P.y > p.top) continue;
      const ax = P.x - p.x,
        az = P.z - p.z,
        d = Math.hypot(ax, az),
        r = p.r + 4.2;
      if (d < r) {
        const e = ax >= 0 ? 1 : -1;
        P.x = p.x + e * Math.max(Math.abs(ax), r * 0.98);
        hit(-e);
        s.yaw = dir + e * 0.3;
      }
    }
    for (const b of this.beams)
      if (Math.abs(b.z - P.z) < b.d && P.y > b.y - 2.4 && P.y < b.y + b.h + 0.5) {
        const up = P.y > b.y + b.h * 0.45;
        P.y = up ? b.y + b.h + 0.6 : b.y - 2.5;
        s.pitch = up ? 0.2 : -0.12;
        hit(0);
      }
    const g = this.gates[this.gate];
    if (g && z0 < g.z && P.z >= g.z) {
      const k = (g.z - z0) / Math.max(1e-4, P.z - z0),
        x = lerp(x0, P.x, k),
        y = lerp(y0, P.y, k),
        last = this.gate === GATES - 1,
        ok = last || Math.hypot(x - g.x, y - g.y) < g.r + 1.5;
      this.gate++;
      if (ok) {
        g.hit = 0.01;
        g.m.uniforms.on.value = 1;
        if (!last) {
          this.speed = Math.min(158, this.speed + 16);
          this.ev.push({ type: 'gate', n: this.gate });
        }
      } else {
        this.missed++;
        this.clock += 2;
        this.ev.push({ type: 'miss' });
      }
      if (last) {
        this.done = true;
        this.ev.push({ type: 'end', t: this.clock });
      }
    }
    s.speed = 20 + this.speed * 0.47;
    s.throttle = clamp(this.speed / 150);
  }
}
