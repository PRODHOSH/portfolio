import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
} from 'three';
import { clamp, damp, lerp, noise, rng, smooth } from '../../core/math';
import type { Rig } from '../../flight/camera';
import type { Controls, Sim } from '../../flight/sim';
import type { TrialDef } from '../../play/trials';
import { GLOW } from '../../world/fx';
import { U } from '../../world/time';
import { Fly } from './drive';
import { Sub } from './machines';
import { Line } from './races';
import { Track } from './track';
import { Gates, K, Pack, STEER, type Env } from './trial';

/**
 * The sea under Europa. Nobody has seen it, but the evidence is good: a salty ocean about 100 km deep under a shell of ice,
 * kept liquid by Jupiter's tides, with hot springs on the floor much like the black smokers in our own Atlantic.
 */
const LEN = 2700,
  mid = (z: number) => {
    const k = smooth(80, 420, z);
    return k * (Math.sin(z / 260) * 95 + Math.sin(z / 118 + 2) * 34);
  },
  deep = (z: number) => 74 + smooth(100, 500, z) * (Math.sin(z / 310 + 0.6) * 30 + Math.sin(z / 143) * 13);
const TOP = 150;
/** The floor rises into walls on both sides; the ice hangs down in keels. */
const floorAt = (x: number, z: number) => {
  const d = Math.abs(x - mid(z)),
    k = Math.floor((noise(x / 60 + 3, z / 60) * 0.7 + noise(x / 19, z / 19 + 5) * 0.3) * 6) / 6;
  return noise(x / 74, z / 74) * 26 + k * 9 + noise(x / 12, z / 12) * 2.6 - 8 + Math.pow(clamp((d - 62) / 130), 1.6) * 92;
};
const iceAt = (x: number, z: number) =>
  TOP - Math.pow(1 - Math.abs(noise(x / 90 + 40, z / 90) * 2 - 1), 3) * 46 - noise(x / 23, z / 23 + 9) * 9;
type Vent = { x: number; z: number; y: number; h: number; r: number };

export class Sea extends Line {
  private S = new Scene();
  private fly = new Fly({ slow: 16, cruise: 40, fast: 56, nimble: 1.25, heavy: 1.7 });
  private vents: Vent[] = [];
  private lamp = { p: { value: new Vector3() }, d: { value: new Vector3(0, 0, 1) } };
  private puffT = 0;
  constructor(def: TrialDef, env: Env) {
    super(def, env);
    const S = this.S,
      L = new DirectionalLight(0xffffff, Math.PI);
    L.position.set(20, 90, -30);
    S.add(L, L.target, new AmbientLight(0, 0), this.g);
    const pts: [number, number, number][] = [];
    for (let z = 0; z <= LEN; z += 90) pts.push([mid(z), Math.max(deep(z), floorAt(mid(z), z) + 24), z]);
    this.track = new Track(pts, false);
    this.scenery();
    const n = 13,
      len = this.track.len;
    this.gates = new Gates(
      Array.from({ length: n }, (_, i) => {
        const s = 170 + ((len - 200) * i) / (n - 1),
          p = this.track.at(s).clone(),
          d = this.track.dir(s).clone();
        if (i && i < n - 1) {
          p.x += Math.sin(i * 2.4) * 21;
          p.y += Math.cos(i * 1.7) * 11;
        }
        p.y = clamp(p.y, floorAt(p.x, p.z) + 17, iceAt(p.x, p.z) - 17);
        return { p, dir: d, r: i === n - 1 ? 17 : 11.5, s };
      }),
    );
    this.g.add(this.gates.g);
    this.machine = new Sub(env.ink);
    this.pack = new Pack(env, def, this.track, this.gates.list[n - 1].s, {
      gravity: 0,
      lane: 5,
      add: (o) => this.g.add(o),
    });
  }
  get scene() {
    return this.S;
  }
  private scenery() {
    const S = this.S,
      R = rng(41);
    for (let i = 0; i < 9; i++) {
      const z = 330 + i * 262 + R() * 60,
        side = i % 2 ? 1 : -1,
        x = mid(z) + side * (20 + R() * 34),
        y = floorAt(x, z) - 3;
      this.vents.push({ x, z, y, h: 24 + R() * 22, r: 5 + R() * 3 });
    }
    const vents = Array.from({ length: 9 }, (_, i) => {
      const q = this.vents[i];
      return new Vector4(q.x, q.y + q.h, q.z, q.r);
    });
    const u = {
        uTime: U.uTime,
        lampP: this.lamp.p,
        lampD: this.lamp.d,
        vents: { value: vents },
      },
      // light from the lamps and the springs, and water that swallows everything past a hundred metres
      water = `uniform float uTime; uniform vec3 lampP,lampD; uniform vec4 vents[9];
        float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        vec3 deepc(vec3 d){ return mix(vec3(.006,.030,.066),vec3(.030,.135,.185),smoothstep(-.35,.8,d.y)); }
        vec3 shine(vec3 p,vec3 n){ vec3 v=p-lampP; float d=length(v); v/=d; float c=smoothstep(.70,.93,dot(v,lampD)); float a=c*exp(-d*.013)*max(0.,dot(n,-v)*.75+.25)*1.9+exp(-d*.05)*.8; vec3 l=vec3(1.,.93,.76)*(floor(a*5.)/5.*.6+a*.4); for(int i=0;i<9;i++){ vec3 q=vents[i].xyz-p; float e=length(q); l+=vec3(1.,.34,.08)*exp(-e*.055)*1.5*(.85+.15*sin(uTime*3.+float(i)*2.)); } return l; }`;
    const water3 = (id: string, k: string) =>
      `varying vec3 W,N; ${water} void main(){ vec3 n=normalize(N); if(!gl_FrontFacing) n=-n; vec3 V=W-cameraPosition; float d=length(V); V/=d; vec3 c; vec3 own=vec3(0.); ${k} vec3 l=shine(W,n)+vec3(.05,.15,.20)*(.55+.45*n.y)+own; c*=l; c=mix(c,deepc(V),1.-exp(-max(0.,d-12.)*.0125)); gl_FragColor=vec4(c,${id}); }`;
    const VS = 'varying vec3 W,N; void main(){ N=normal; W=position; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }';
    const dome = new Mesh(
      new SphereGeometry(1, 24, 16),
      new ShaderMaterial({
        side: BackSide,
        depthTest: false,
        depthWrite: false,
        uniforms: u,
        vertexShader:
          'varying vec3 D; void main(){ D=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
        fragmentShader: `varying vec3 D; ${water} void main(){ gl_FragColor=vec4(deepc(normalize(D)),0.); }`,
      }),
    );
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    S.add(dome);
    const sheet = (f: (x: number, z: number) => number, flip: boolean, frag: string, id: string) => {
      const nx = this.env.small ? 46 : 64,
        nz = this.env.small ? 340 : 480,
        P = new Float32Array((nx + 1) * (nz + 1) * 3),
        I = new Uint32Array(nx * nz * 6);
      let k = 0;
      for (let j = 0; j <= nz; j++) {
        const z = -170 + (j / nz) * (LEN + 480);
        for (let i = 0; i <= nx; i++) {
          const t = (i / nx) * 2 - 1,
            x = mid(z) + Math.sign(t) * Math.pow(Math.abs(t), 1.25) * 210;
          P.set([x, f(x, z), z], (j * (nx + 1) + i) * 3);
          if (i < nx && j < nz) {
            const a = j * (nx + 1) + i,
              b = a + nx + 1;
            I.set(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1], k);
            k += 6;
          }
        }
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(P, 3));
      g.setIndex(new BufferAttribute(I, 1));
      g.computeVertexNormals();
      const m = new Mesh(g, new ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: water3(id, frag) }));
      m.frustumCulled = false;
      S.add(m);
    };
    sheet(
      floorAt,
      false,
      'float a=vn(W.xz*.09)*.6+vn(W.xz*.5+3.)*.4; c=mix(vec3(.12,.16,.22),vec3(.30,.33,.36),smoothstep(.3,.75,a)); c=mix(c,vec3(.17,.21,.28),step(.5,fract(W.y*.16+a*.3))*.45); for(int i=0;i<9;i++){ float e=length(W.xz-vents[i].xz)-vents[i].w; c=mix(c,vec3(.72,.40,.12),(1.-smoothstep(4.,26.,e+vn(W.xz*.3)*16.))*.8); }',
      '.05',
    );
    // ice lets a little cold light through where it is thin
    sheet(
      iceAt,
      true,
      'float a=vn(W.xz*.05); float cr=abs(vn(W.xz*.030+7.)-.5); float ck=1.-smoothstep(.006,.022,cr); c=mix(vec3(.38,.58,.68),vec3(.66,.82,.88),a); c=mix(c,vec3(.45,.24,.15),ck*.75); own=vec3(.10,.30,.36)*smoothstep(120.,150.,W.y)*(1.-ck);',
      '.10',
    );
    // chimneys, built up in uneven collars, with a glowing mouth
    const pos: number[] = [],
      ring = (q: Vent, t: number, j: number) => {
        const A = 11,
          a = ((j % A) / A) * 6.2832,
          led = Math.floor(t * 9 + noise(q.x, t * 7) * 0.8),
          k =
            q.r *
            (1.5 - t * 1.12 + 0.24 * Math.sin(led * 2.3 + q.x)) *
            (0.8 + noise(Math.cos(a) * 2 + q.x, Math.sin(a) * 2 + t * 5) * 0.45);
        return [q.x + Math.cos(a) * k, q.y + t * q.h, q.z + Math.sin(a) * k];
      };
    for (const q of this.vents)
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 11; j++) {
          const a = ring(q, i / 18, j),
            b = ring(q, i / 18, j + 1),
            c = ring(q, (i + 1) / 18, j),
            d = ring(q, (i + 1) / 18, j + 1);
          pos.push(...a, ...c, ...b, ...b, ...c, ...d);
        }
    const ch = new BufferGeometry();
    ch.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    ch.computeVertexNormals();
    const chim = new Mesh(
      ch,
      new ShaderMaterial({
        uniforms: u,
        vertexShader: VS,
        fragmentShader: water3(
          '.4',
          'float a=vn(vec2(W.y*.5,W.x+W.z)); c=mix(vec3(.16,.14,.17),vec3(.46,.36,.26),a); for(int i=0;i<9;i++){ float e=length(W.xz-vents[i].xz); if(e<20.) own+=vec3(1.,.38,.08)*smoothstep(-7.,1.5,W.y-vents[i].y)*1.4; }',
        ),
      }),
    );
    chim.frustumCulled = false;
    S.add(chim);
    // small lights that drift: if anything lives here, it may well glow, like most things do in our own deep sea
    const N = this.env.small ? 26 : 46,
      jel = new InstancedMesh(
        new SphereGeometry(1, 18, 10, 0, 6.2832, 0, 1.75),
        new ShaderMaterial({
          ...GLOW,
          side: 2,
          uniforms: { uTime: U.uTime },
          vertexShader:
            'varying vec3 P; varying float f,k,d; uniform float uTime; void main(){ k=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071); float t=uTime*(1.2+k)+k*40.; vec3 p=position; float b=.5+.5*sin(t); p.xz*=1.+.22*b*(1.-p.y); p.y*=1.-.25*b; P=position; vec4 w=instanceMatrix*vec4(p,1.); w.y+=sin(uTime*.4+k*30.)*3.+b*.8; vec4 m=viewMatrix*w; d=-m.z; f=1.-abs(dot(normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }',
          fragmentShader:
            'varying vec3 P; varying float f,k,d; uniform float uTime; void main(){ vec3 c=k<.4?vec3(.10,.75,.85):k<.75?vec3(.55,.30,.95):vec3(.95,.45,.55); float a=atan(P.x,P.z); float rib=smoothstep(.75,1.,abs(cos(a*4.))); float g=pow(f,2.)*.9+rib*.35+(1.-smoothstep(0.,.25,P.y+.15))*.5; gl_FragColor=vec4(c*g*(.6+.4*sin(uTime*2.+k*50.))*exp(-d*.011),0.); }',
        }),
        N,
      ),
      M = new Matrix4();
    for (let i = 0; i < N; i++) {
      const z = 120 + (i / N) * LEN + R() * 40,
        s = i % 2 ? 1 : -1,
        x = mid(z) + s * (18 + R() * 60),
        r = 1.4 + R() * R() * 4.5;
      M.makeScale(r, r * 0.9, r).setPosition(x, clamp(deep(z) + (R() - 0.4) * 70, floorAt(x, z) + 10, iceAt(x, z) - 10), z);
      jel.setMatrixAt(i, M);
    }
    jel.frustumCulled = false;
    jel.renderOrder = 4;
    S.add(jel);
    // specks in the water, always around the camera: they are what makes you feel the speed
    const n = this.env.small ? 420 : 800,
      q = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) q[i] = Math.random() * 90;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(q, 3));
    const pt = new Points(
      g,
      new ShaderMaterial({
        ...GLOW,
        uniforms: { ...u, c: { value: new Color('#bfe6ea') } },
        vertexShader:
          'uniform float uTime; varying float a; void main(){ vec3 p=position+vec3(sin(uTime*.3+position.y),-uTime*1.1,cos(uTime*.25+position.x)); p=mod(p-cameraPosition,90.)-45.+cameraPosition; vec4 m=viewMatrix*vec4(p,1.); float d=-m.z; a=smoothstep(45.,18.,d)*smoothstep(1.,5.,d); gl_PointSize=clamp(90./d,1.,5.); gl_Position=projectionMatrix*m; }',
        fragmentShader:
          'varying float a; uniform vec3 c; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(c*a*.45,0.); }',
      }),
    );
    pt.frustumCulled = false;
    pt.renderOrder = 5;
    S.add(pt);
  }
  protected enter(s: Sim) {
    this.lineUp();
    s.pos.set(4, deep(0), -4);
    s.yaw = 0;
    this.fly.reset(0);
    this.light(s, 1);
  }
  private light(s: Sim, dt: number) {
    const f = s.forward(new Vector3());
    this.lamp.d.value.lerp(f, damp(9, dt)).normalize();
    this.lamp.p.value
      .copy(s.pos)
      .addScaledVector(f, 2)
      .setY(s.pos.y + 2.6);
  }
  protected wait(dt: number, s: Sim) {
    s.pos.y += Math.cos(this.t * 1.6) * 0.5 * dt;
    this.pack!.step(dt, 0, 0, s.pos);
    this.machine!.update(dt, { speed: 4, steer: 0, push: 0, brake: false });
    this.light(s, dt);
  }
  protected play(dt: number, c: Controls, s: Sim) {
    const F = this.fly,
      P = s.pos;
    if (
      F.step(dt, this.done ? { ...c, turn: 0, pitch: 0, power: 0, brake: true, set: null } : c, s, {
        floor: floorAt,
        top: 1e4,
        reach: 1e6,
      })
    )
      this.knock(0, F.speed);
    const up = iceAt(P.x, P.z) - 6;
    if (P.y > up) {
      if (s.pitch > 0.25) this.knock(0, F.speed);
      P.y = up;
      s.pitch = Math.min(s.pitch, -0.12);
    }
    for (const q of this.vents) {
      const x = P.x - q.x,
        z = P.z - q.z,
        d = Math.hypot(x, z),
        t = clamp((P.y - q.y) / q.h),
        r = q.r * (1.6 - t * 1.1) + 2.6;
      if (P.y < q.y + q.h + 2 && d < r) {
        P.x = q.x + (x / d) * r;
        P.z = q.z + (z / d) * r;
        this.knock(-Math.sign(x * Math.cos(s.yaw) - z * Math.sin(s.yaw)), F.speed);
      } else if (d < q.r + 5 && P.y > q.y + q.h && P.y < q.y + q.h + 60) P.y += 16 * dt; // warm water rises
    }
    const off = P.x - mid(P.z);
    if (Math.abs(off) > 150) P.x = mid(P.z) + Math.sign(off) * 150;
    P.z = Math.max(P.z, -60);
    if (P.z > LEN + 120) P.z = LEN + 120;
    this.pack!.step(dt, this.clock, 0, s.pos);
    if (!this.done) {
      if (this.passed(dt, new Vector3(P.x, P.y + 2, P.z)) > 0) F.speed = Math.min(70, F.speed + 9);
      this.follow(P);
    }
    this.pointer.update(dt, P, this.gates.next?.p ?? null, s.yaw);
    this.machine!.update(dt, { speed: F.speed, steer: -c.turn, push: c.power, brake: c.brake });
    this.light(s, dt);
    if ((this.puffT -= dt) < 0) {
      this.puffT = 0.05;
      const b = s.forward(new Vector3()).multiplyScalar(-5).add(P);
      b.y += 2;
      this.ev.push({ type: 'burst', at: b, n: c.power ? 2 : 1, c: [0.55, 0.82, 0.88], sp: 2.5, size: 0.35 });
      for (const q of this.vents)
        if (Math.abs(q.z - P.z) < 190)
          this.ev.push({ type: 'burst', at: new Vector3(q.x, q.y + q.h + 1, q.z), n: 1, c: [0.16, 0.13, 0.15], sp: 9, size: 5 });
    }
  }
  private bumped = -9;
  private knock(side: number, v: number) {
    if (this.t - this.bumped < 0.7) return;
    this.bumped = this.t;
    this.fly.speed = lerp(v, 12, 0.7);
    this.ev.push({ type: 'hit', side });
  }
  look(rig: Rig) {
    super.look(rig);
    Object.assign(rig.way, { near: 0.9, tip: -0.05, level: 0.8, swing: 3.4 });
  }
  /** Keeps the camera out of the floor and under the ice. */
  bed = floorAt;
  roof = iceAt;
  help(touch: boolean) {
    return touch ? STEER(true, 'to go up') : `${STEER(false, 'to steer')}, ${K('Space')} to slow down`;
  }
  get power() {
    return 0.25 + this.fly.speed / 110;
  }
  dispose() {
    super.dispose();
    this.S.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      if (m.material && m.material !== this.env.ink) (m.material as ShaderMaterial).dispose();
      if (o instanceof InstancedMesh || o instanceof DirectionalLight || o instanceof AmbientLight) o.dispose();
    });
  }
}
export const europa = (def: TrialDef, env: Env) => new Sea(def, env);
