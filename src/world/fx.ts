import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  Group,
  Mesh,
  OneFactor,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  ZeroFactor,
  type PerspectiveCamera,
} from 'three';
import { clamp, damp, lerp } from '../core/math';
import { keepAlpha } from './nature';
import { U } from './time';

/** Light that adds to the picture and leaves the outline channel alone. */
export const GLOW = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;
export const NOISE = `float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); } float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); } float fb(vec3 p){ return n3(p)*.52+n3(p*2.1+7.)*.28+n3(p*4.3+3.)*.14+n3(p*8.7+1.)*.06; }`;

/** Flames cut like a print: three flat colours with hard edges, streaming off the tail. */
export class Fire {
  g = new Group();
  k = 0;
  private m: ShaderMaterial;
  constructor() {
    this.m = new ShaderMaterial({
      side: DoubleSide,
      uniforms: { uTime: U.uTime, k: { value: 0 } },
      vertexShader: `varying vec2 q; varying float s; void main(){ q=uv; s=modelMatrix[0][0]*3.+modelMatrix[1][0]*5.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 q; varying float s; uniform float uTime,k; ${NOISE} void main(){ float y=q.y,x=abs(q.x-.5)*2.; float n=fb(vec3(q.x*3.2,y*2.6-uTime*3.4,s)); float v=n*1.25+(1.-y)*.62-x*(.75+y*.9)-.42-(1.-k)*1.1; v*=smoothstep(0.,.07,y); if(v<.06) discard; vec3 c=v>.40?vec3(1.,.90,.52):v>.21?vec3(1.,.47,.07):vec3(.80,.12,.03); gl_FragColor=vec4(c,.985); }`,
    });
    const p = new PlaneGeometry(6.6, 16).rotateX(-Math.PI / 2).translate(0, 0, -5.2);
    for (let i = 0; i < 4; i++) {
      const w = new Mesh(p, this.m);
      w.rotation.z = (i / 4) * Math.PI + 0.3;
      w.position.y = 2.1;
      w.frustumCulled = false;
      this.g.add(w);
    }
    this.g.visible = false;
  }
  update(dt: number, on: boolean) {
    this.k = lerp(this.k, on ? 1 : 0, damp(on ? 5 : 4, dt));
    this.g.visible = this.k > 0.03;
    this.m.uniforms.k.value = this.k;
  }
}

/** The jump: long needles of light rushing past. No flash, no colour. */
export class Spikes {
  mesh: Mesh;
  k = 0;
  private u;
  private run = 0;
  constructor(n = 340) {
    const P = new Float32Array(n * 12),
      S = new Float32Array(n * 16),
      I: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        r = 7 + Math.pow(Math.random(), 1.6) * 90,
        z = Math.random(),
        w = 0.05 + Math.random() * 0.13;
      [
        [-1, 0],
        [0, -1],
        [0, 1],
        [1, 0],
      ].forEach(([t, s], j) => {
        P.set([t, s, 0], (i * 4 + j) * 3);
        S.set([a, r, z, w], (i * 4 + j) * 4);
      });
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(P, 3));
    g.setAttribute('s', new BufferAttribute(S, 4));
    g.setIndex(I);
    this.u = {
      f: { value: new Vector3(0, 0, 1) },
      r: { value: new Vector3(1, 0, 0) },
      u: { value: new Vector3(0, 1, 0) },
      at: { value: new Vector3() },
      k: { value: 0 },
      run: { value: 0 },
    };
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        ...keepAlpha,
        depthTest: false,
        side: DoubleSide,
        uniforms: this.u,
        vertexShader: `attribute vec4 s; uniform vec3 f,r,u,at; uniform float k,run; varying float a; void main(){ vec3 d=r*cos(s.x)+u*sin(s.x),t=-r*sin(s.x)+u*cos(s.x); float z=mod(s.z*420.-run,420.)-20.; float L=4.+k*k*150.; a=smoothstep(400.,240.,z)*smoothstep(0.,.25,k)*(position.x<0.?.15:1.); vec3 p=at+d*s.y+f*(z+position.x*L*.5)+t*position.y*s.w*(1.+s.y*.045)*(.5+k); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
        fragmentShader: `varying float a; void main(){ gl_FragColor=vec4(.93,.96,1.,a*.95); }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.mesh.visible = false;
  }
  update(dt: number, cam: PerspectiveCamera) {
    this.mesh.visible = this.k > 0.01;
    if (!this.mesh.visible) return;
    this.run += dt * (120 + this.k * 620);
    const e = cam.matrixWorld.elements,
      u = this.u;
    u.r.value.set(e[0], e[1], e[2]);
    u.u.value.set(e[4], e[5], e[6]);
    u.f.value.set(-e[8], -e[9], -e[10]);
    u.at.value.copy(cam.position);
    u.k.value = clamp(this.k);
    u.run.value = this.run;
  }
}

/** One jump, used for every trip off a world or onto one: the view widens, the picture smears outwards, white needles build up,
    and at the peak you are simply somewhere else. No colour of its own. With motion turned down it is a short dip to black. */
export class Jump {
  on = false;
  calm = false;
  warp = 0;
  dim = 0;
  private t = 0;
  private up = 0.5;
  private mid?: () => void;
  constructor(public spikes: Spikes) {}
  start(mid: () => void, up = 0.55) {
    this.on = true;
    this.t = 0;
    this.up = this.calm ? Math.min(up, 0.35) : up;
    this.mid = mid;
  }
  update(dt: number, cam: PerspectiveCamera) {
    if (this.on) {
      this.t += dt;
      let k: number;
      if (this.mid) {
        k = Math.pow(clamp(this.t / this.up), 2);
        if (this.t >= this.up) {
          const f = this.mid;
          this.mid = undefined;
          this.t = 0;
          f();
        }
      } else {
        const end = this.calm ? 0.4 : 1.15;
        k = Math.pow(1 - clamp(this.t / end), 2.2);
        if (this.t >= end) {
          this.on = false;
          k = 0;
        }
      }
      if (this.calm) {
        this.dim = Math.min(1, k * 1.15);
        this.warp = this.spikes.k = 0;
      } else {
        this.dim = 0;
        this.warp = k;
        this.spikes.k = Math.pow(k, 0.8);
      }
    }
    if (this.warp > 0.001) {
      const e = cam.projectionMatrix.elements,
        z = 1 / (1 + this.warp * 0.85);
      e[0] *= z;
      e[5] *= z;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    }
    this.spikes.update(dt, cam);
  }
  /** Has the picture changed yet? */
  get half() {
    return this.on && !!this.mid;
  }
}

/** Getting hot, catching fire, cooling down. */
export class Trouble {
  heat = 0;
  fire = false;
  t = 0;
  ice = 0;
  safe = 0;
  update(dt: number, warm: number) {
    this.ice = Math.max(0, this.ice - dt);
    this.safe = Math.max(0, this.safe - dt);
    this.heat = clamp(this.heat + (this.ice > 0 ? -1 : warm > 0 ? warm : -0.16) * dt);
    if (this.fire) this.t += dt;
  }
  ignite() {
    if (this.fire || this.ice > 0) return false;
    this.fire = true;
    this.t = 0;
    this.heat = 1;
    return true;
  }
  douse() {
    const f = this.fire;
    this.fire = false;
    this.heat = 0;
    return f;
  }
  chill() {
    this.douse();
    this.ice = 5;
  }
}
