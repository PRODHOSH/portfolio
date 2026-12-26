import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HalfFloatType,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineLoop,
  LineSegments,
  Matrix4,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Material,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { clamp, damp, lerp, rng, smooth, wrap } from '../core/math';
import type { Controls, Sim } from '../flight/sim';
import { GLOW, NOISE } from '../world/fx';
import { Kit } from '../world/kit';
import { keepAlpha } from '../world/nature';
import { U } from '../world/time';
import { BODIES, place, PLANETS, sky, STARS, SUN, today, type Body } from './data';
import { PAINT, RINGS } from './surface';
import { blackHole, HOLE, RS } from './hole';

export type SpaceEvent =
  | { type: 'land'; id: string }
  | { type: 'hole' }
  | { type: 'rock'; p: Vector3; side: number }
  | { type: 'craft'; id: string; side: number };

/** One Earth day of spinning takes this many seconds, one Earth year of travelling this many. Every ratio between planets is true. */
const DAY = 46,
  YEAR = 900;
export type Spot = { id: string; name: string; fact: string; r: number; pos: Vector3; vel: Vector3; planet: boolean };
type Live = Spot & {
  b: Body;
  g: Group;
  mesh: Mesh;
  mat: ShaderMaterial;
  pole: Vector3;
  q: Quaternion;
  spin: number;
  u?: Vector3;
  v?: Vector3;
  ringR?: number;
};
const Y = new Vector3(0, 1, 0),
  t1 = new Vector3(),
  t2 = new Vector3(),
  t3 = new Vector3(),
  q1 = new Quaternion(),
  m1 = new Matrix4();

export class Space {
  /** Nobody is steering: on autopilot, or parked where it stopped. Nothing may hurt the ship then. */
  get safe() {
    return !!this.goal || this.rest;
  }
  scene = new Scene();
  on = false;
  ready = false;
  bodies: Live[] = [];
  spots: Spot[] = [];
  goal: Spot | null = null;
  near: Spot | null = null;
  v = 0;
  days = today();
  ice = 0;
  ev: SpaceEvent[] = [];
  starPts!: Points;
  milky!: Mesh;
  belt2 = false;
  holeD = 1e9;
  private rocks: { p: Vector3; s: number; dead: boolean; q: Quaternion }[] = [];
  private near2!: InstancedMesh;
  private gone = new Set<number>();
  private light = new DirectionalLight(0xffffff, Math.PI);
  private maps = new Map<number, Texture>();
  private quad = new Mesh(new PlaneGeometry(2, 2));
  private ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private paintMat: ShaderMaterial;
  private paintScene = new Scene();
  private queue: (() => void)[] = [];
  private T = 0;
  private dust!: LineSegments;
  private comet!: { g: Group; ion: Mesh; dust: Mesh; a: number };
  private belt!: InstancedMesh;
  private craft: { g: Group; tick(t: number): void }[] = [];
  private sun!: { ball: Mesh; corona: Mesh };
  private turn = 0;
  private pit = 0;
  private vel = new Vector3();
  private rest = false;
  private loading?: Promise<void>;

  constructor(
    private r: WebGLRenderer,
    private small: boolean,
    private ink: Material,
  ) {
    this.paintMat = new ShaderMaterial({
      uniforms: {
        kind: { value: 0 },
        land: { value: null },
        ngp: { value: sky(192.859, 27.128) },
        gc: { value: sky(266.405, -28.936) },
      },
      vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: PAINT,
      depthTest: false,
      depthWrite: false,
    });
    this.quad.material = this.paintMat;
    this.quad.frustumCulled = false;
    this.paintScene.add(this.quad);
  }
  /** Fetch the coastlines, compile and paint everything, a little per frame, while the plane is still climbing. */
  prepare() {
    return (this.loading ??= (async () => {
      const land = await new Promise<Texture | null>((ok) =>
        new TextureLoader().load('earth.webp', ok, undefined, () => ok(null)),
      );
      if (land) {
        land.colorSpace = NoColorSpace;
        land.anisotropy = 4;
      }
      this.paintMat.uniforms.land.value = land;
      this.build();
      await Promise.race([this.r.compileAsync(this.paintScene, this.ortho), new Promise((ok) => setTimeout(ok, 4000))]);
      /* a hidden tab may never report back */ this.ready = true;
    })());
  }
  /** Paint one surface if any are left. Call once a frame. */
  tick() {
    const f = this.queue.shift();
    if (f) f();
    return this.queue.length;
  }
  finish() {
    while (this.tick());
  }

  private paint(kind: number, k: number, hf: boolean) {
    const W = (this.small ? 512 : 1024) * k,
      rt = new WebGLRenderTarget(W, W / 2, {
        type: hf ? HalfFloatType : UnsignedByteType,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
        wrapS: RepeatWrapping,
        anisotropy: this.small ? 2 : 8,
      });
    this.maps.set(kind, rt.texture);
    this.queue.push(() => {
      const old = this.r.getRenderTarget();
      this.paintMat.uniforms.kind.value = kind;
      this.r.setRenderTarget(rt);
      this.r.render(this.paintScene, this.ortho);
      this.r.setRenderTarget(old);
    });
    return rt.texture;
  }

  private build() {
    const S = this.scene;
    S.add(this.light, this.light.target, new AmbientLight(0, 0));
    const hi = this.small ? 48 : 96;
    // the sky: a painted Milky Way, thousands of faint stars, and the bright ones exactly where they are
    const dome = new Mesh(
      new SphereGeometry(1, 32, 24),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: { t: { value: this.paint(16, 2, false) } },
        vertexShader: `varying vec2 q; void main(){ q=uv; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
        fragmentShader: `varying vec2 q; uniform sampler2D t; void main(){ vec3 c=texture2D(t,q).rgb; gl_FragColor=vec4(c*c,0.); }`,
      }),
    );
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    S.add(dome);
    this.milky = dome;
    S.add((this.starPts = this.stars()));
    for (const b of BODIES) S.add(this.body(b, hi).g);
    for (const p of PLANETS) if (p.id !== 'pluto') S.add(this.path(p));
    S.add(this.path(BODIES.find((b) => b.id === 'pluto')!));
    this.sun = this.makeSun(hi);
    S.add(this.sun.ball, this.sun.corona);
    this.asteroids();
    this.makeComet();
    this.makeDust();
    this.crafts();
    this.move(0, true);
    this.scene.add(blackHole(this.maps.get(16)!, this.small));
    this.spots.push({
      id: 'hole',
      name: 'A black hole',
      fact: 'Its gravity bends starlight right around it. There is no real one this close to home. Fly in, if you dare.',
      r: 250,
      pos: HOLE.clone(),
      vel: new Vector3(),
      planet: false,
    });
    this.spots.push(...this.bodies);
    const sunSpot: Spot = {
      id: 'sun',
      name: 'The Sun',
      fact: 'A star. It holds more than 99.8% of all the mass in the solar system.',
      r: SUN,
      pos: new Vector3(),
      vel: new Vector3(),
      planet: false,
    };
    this.spots.unshift(sunSpot);
  }

  private stars() {
    const n = this.small ? 3000 : 7000,
      N = n + STARS.length,
      p = new Float32Array(N * 3),
      c = new Float32Array(N * 3),
      s = new Float32Array(N),
      R = rng(77),
      pole = sky(192.859, 27.128),
      tint = { b: [0.68, 0.79, 1], w: [0.95, 0.96, 1], y: [1, 0.93, 0.76], o: [1, 0.79, 0.55], r: [1, 0.62, 0.42] };
    for (let i = 0; i < N; i++) {
      if (i < n) {
        let d = 1;
        do {
          const z = R() * 2 - 1,
            a = R() * 6.283,
            k = Math.sqrt(1 - z * z);
          t1.set(k * Math.cos(a), z, k * Math.sin(a));
          d = Math.abs(t1.dot(pole));
        } while (R() > 0.3 + 0.7 * Math.exp(-d * d * 14));
        const m = Math.pow(R(), 7),
          w = R(),
          k = w < 0.3 ? tint.b : w < 0.7 ? tint.w : w < 0.9 ? tint.y : tint.o,
          g = 0.3 + 0.6 * R() + m * 0.6;
        p.set([t1.x, t1.y, t1.z], i * 3);
        c.set(
          k.map((x) => x * g),
          i * 3,
        );
        s[i] = 1.25 + m * 2.4;
      } else {
        const [ra, de, mag, k] = STARS[i - n];
        sky(ra * 15, de, t1);
        p.set([t1.x, t1.y, t1.z], i * 3);
        const g = 0.9 + Math.max(0, 1.2 - mag * 0.35);
        c.set(
          tint[k ?? 'w'].map((x) => x * g),
          i * 3,
        );
        s[i] = clamp(8 - mag * 1.25, 2.8, 10);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('color', new BufferAttribute(c, 3));
    g.setAttribute('s', new BufferAttribute(s, 1));
    const P = new Points(
      g,
      new ShaderMaterial({
        ...GLOW,
        uniforms: { dpr: U_DPR },
        vertexShader: `attribute vec3 color; attribute float s; varying vec3 c; varying float k; uniform float dpr; void main(){ c=color; k=s; vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=q.xyww; gl_PointSize=s*dpr*1.5; }`,
        fragmentShader: `varying vec3 c; varying float k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=k>3.?exp(-d*d*9.)*1.5+exp(-d*3.4)*.35:exp(-d*d*4.); gl_FragColor=vec4(c*a*step(d,1.),0.); }`,
      }),
    );
    P.frustumCulled = false;
    P.renderOrder = -9;
    return P;
  }

  private body(b: Body, hi: number) {
    const map = this.paint(b.kind, b.tex ?? (b.around && b.id !== 'moon' ? 0.5 : 1), !!b.hf),
      pole = sky(b.pole[0], b.pole[1]).normalize(),
      q = new Quaternion().setFromUnitVectors(Y, pole),
      g = new Group(),
      C = b.air ? new Color(b.air[0]) : new Color(0);
    const defs = {
      ...(b.id === 'earth' ? { EARTH: 1 } : {}),
      ...(b.id === 'saturn' ? { RINGED: 1 } : {}),
      ...(b.bump ? { BUMP: b.bump.toFixed(2) } : {}),
      ...(b.gas ? { GAS: 1 } : {}),
    };
    const mat = new ShaderMaterial({
      defines: defs,
      uniforms: {
        map: { value: map },
        sky2: { value: b.id === 'earth' ? this.paint(10, 2, false) : null },
        px: { value: new Vector2(1 / (map.image as { width: number }).width, 1 / (map.image as { height: number }).height) },
        pole: { value: pole },
        air: { value: new Vector3(C.r, C.g, C.b).multiplyScalar(b.air?.[2] ?? 0) },
        ce: { value: new Vector3() },
        R: { value: b.r },
        uTime: U.uTime,
        drift: { value: 0 },
      },
      vertexShader: `varying vec2 q; varying vec3 N,W; void main(){ q=uv; N=normalize(mat3(modelMatrix)*normal); W=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
      fragmentShader: `varying vec2 q; varying vec3 N,W; uniform sampler2D map,sky2; uniform vec2 px; uniform vec3 pole,air,ce; uniform float R,uTime,drift; ${NOISE} ${RINGS}
        void main(){ vec3 n=normalize(N),V=normalize(cameraPosition-W),L=normalize(-W); vec4 t=texture2D(map,q); vec3 c=t.rgb*t.rgb; float dist=length(cameraPosition-W);
          vec3 E=normalize(cross(pole,n)+1e-5),B=cross(n,E);
          #ifdef BUMP
            vec2 e=px*1.2; float cl=max(.12,sqrt(1.-pow(dot(n,pole),2.))); float hx=texture2D(map,q+vec2(e.x,0.)).a-texture2D(map,q-vec2(e.x,0.)).a, hy=texture2D(map,q+vec2(0.,e.y)).a-texture2D(map,q-vec2(0.,e.y)).a; vec3 sn=normalize(n-(E*hx/cl+B*hy)*float(BUMP)*3.4*smoothstep(0.,.25,cl)); 
            /* grain that only shows up close, so the ground never turns to mush */
            float g=fb(n*90.)-.5; c*=1.+g*.55*(1.-smoothstep(R*.5,R*2.5,dist)); sn=normalize(sn+(E*(n3(n*150.)-.5)+B*(n3(n*150.+9.)-.5))*.5*(1.-smoothstep(R*.3,R*1.6,dist)));
          #else
            vec3 sn=n;
          #endif
          float nl=dot(sn,L),gl=dot(n,L);
          #ifdef GAS
            float lit=smoothstep(-.10,.75,gl); c*=mix(.62,1.,pow(max(0.,dot(n,V)),.45));
          #else
            float lit=smoothstep(-.03,.62,nl)*smoothstep(-.10,.04,gl);
          #endif
          #ifdef EARTH
            vec2 cq=q+vec2(drift,0.); vec4 k=texture2D(sky2,cq); float cs=texture2D(sky2,cq+vec2(dot(L,E),dot(L,B))*.0032).r; vec3 H=normalize(L+V); float sp=pow(max(0.,dot(n,H)),180.)*.8+pow(max(0.,dot(n,H)),16.)*.13; c+=vec3(1.,.93,.78)*sp*t.a*(1.-k.r); c*=1.-cs*.42; float near2=1.-smoothstep(R*.4,R*1.6,dist); float cd=clamp(k.r*(1.+near2*(fb(n*46.)-.5)*1.3),0.,1.); c=mix(c,vec3(.97,.98,1.),cd*.94);
          #endif
          #ifdef RINGED
            { float d=dot(L,pole); float s=dot(ce-W,pole)/(abs(d)<1e-4?1e-4:d); if(s>0.){ float rr=length(W+L*s-ce)/R; vec4 rg=ring(rr); lit*=1.-rg.a*.82*smoothstep(1.,1.02,rr); } }
          #endif
          vec3 o=c*(lit*1.14+vec3(.012,.016,.034));
          #ifdef EARTH
            float ng=1.-smoothstep(-.12,.06,gl); float li=texture2D(sky2,q).g; li*=mix(1.,smoothstep(.42,.72,n3(n*260.)*.6+n3(n*610.)*.4)*2.6,near2); o+=vec3(1.,.68,.30)*li*ng*1.7*(1.-k.r*.75); o=mix(o,o*vec3(1.35,.80,.55),smoothstep(-.06,.05,gl)*(1.-smoothstep(.05,.26,gl))*.55);
          #endif
          float fr=pow(1.-max(0.,dot(n,V)),2.6); o+=air*fr*smoothstep(-.28,.45,gl)*.95; gl_FragColor=vec4(o,0.); }`,
    });
    const mesh = new Mesh(new SphereGeometry(b.r, hi, hi / 2), mat);
    g.add(mesh);
    const L: Live = {
      id: b.id,
      name: b.name,
      fact: b.fact,
      r: b.r,
      pos: g.position,
      vel: new Vector3(),
      planet: !!b.orbit,
      b,
      g,
      mesh,
      mat,
      pole,
      q,
      spin: b.day,
    };
    if (b.air) {
      const th = b.air[1];
      const a = new Mesh(
        new SphereGeometry(b.r * (1 + th * 5), 48, 32),
        new ShaderMaterial({
          ...GLOW,
          side: BackSide,
          uniforms: { ce: mat.uniforms.ce, R: { value: b.r }, h: { value: th }, c: { value: mat.uniforms.air.value } },
          vertexShader: `varying vec3 W; void main(){ W=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
          fragmentShader: `varying vec3 W; uniform vec3 ce,c; uniform float R,h; void main(){ vec3 d=normalize(W-cameraPosition),o=cameraPosition-ce; float s=max(0.,-dot(o,d)); vec3 p=o+d*s; float b=length(p)/R; float a=exp(-max(0.,b-1.)/h*2.1)*(1.-smoothstep(1.+h*3.,1.+h*4.9,b)); float l=dot(p/max(length(p),1e-3),normalize(-ce)); a*=smoothstep(-.42,.5,l); gl_FragColor=vec4(c*a*.85,0.); }`,
        }),
      );
      a.renderOrder = 2;
      g.add(a);
    }
    if (b.id === 'saturn') g.add(this.rings(b.r, pole, mat.uniforms.ce as { value: Vector3 }, false));
    if (b.id === 'uranus') g.add(this.rings(b.r, pole, mat.uniforms.ce as { value: Vector3 }, true));
    if (b.around) {
      if (b.id === 'moon') {
        L.u = new Vector3(1, 0, 0);
        L.v = new Vector3(0, 0, -1);
        const tl = Math.tan(0.0898);
        L.v.y = tl;
        L.v.normalize();
      } else {
        L.u = new Vector3().crossVectors(pole, new Vector3(0, 0, 1)).normalize();
        L.v = new Vector3().crossVectors(pole, L.u).normalize();
      }
    }
    this.bodies.push(L);
    return L;
  }
  private rings(R: number, pole: Vector3, ce: { value: Vector3 }, thin: boolean) {
    const m = new Mesh(
      new RingGeometry(R * (thin ? 1.6 : 1.2), R * (thin ? 2.05 : 2.36), this.small ? 128 : 256, 1),
      new ShaderMaterial({
        ...keepAlpha,
        side: DoubleSide,
        uniforms: { ce, R: { value: R }, pole: { value: pole } },
        vertexShader: `varying vec3 W; void main(){ W=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
        fragmentShader: `varying vec3 W; uniform vec3 ce,pole; uniform float R; ${RINGS} void main(){ float r=length(W-ce)/R; vec3 L=normalize(-W);
        ${thin ? `float a=0.; ${[1.637, 1.652, 1.666, 1.75, 1.786, 1.834, 1.863, 1.9].map((x) => `a=max(a,(1.-smoothstep(.0,.0035,abs(r-${x.toFixed(3)})))*.10);`).join('')} a=max(a,(1.-smoothstep(.0,.006,abs(r-2.001)))*.34); vec4 k=vec4(.52,.54,.56,a);` : 'vec4 k=ring(r);'}
        float s=dot(ce-W,L); float sh=1.; if(s>0.){ float d=length(W+L*s-ce)/R; sh=smoothstep(.985,1.02,d); } float side=dot(L,pole)*dot(cameraPosition-W,pole); float lit=side>0.?1.12:mix(.50,.95,1.-k.a); gl_FragColor=vec4(k.rgb*k.rgb*1.15*lit*(sh*.98+.02),k.a); }`,
      }),
    );
    m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), pole);
    m.renderOrder = 3;
    return m;
  }
  /** The orbit, drawn as a hair-thin line so you can find your way. */
  private path(b: Body) {
    const N = 360,
      p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      place(b.orbit!, 0, t1, (i / N) * Math.PI * 2);
      p.set([t1.x, t1.y, t1.z], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    const l = new LineLoop(
      g,
      new ShaderMaterial({
        ...GLOW,
        vertexShader: `varying float d; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }`,
        fragmentShader: `varying float d; void main(){ gl_FragColor=vec4(vec3(.62,.70,.95)*.13*smoothstep(60.,700.,d),0.); }`,
      }),
    );
    l.frustumCulled = false;
    l.renderOrder = -5;
    return l;
  }

  private makeSun(hi: number) {
    const ball = new Mesh(
      new SphereGeometry(SUN, hi, hi / 2),
      new ShaderMaterial({
        uniforms: { uTime: U.uTime },
        vertexShader: `varying vec3 P,W; void main(){ P=normalize(position); W=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
        fragmentShader: `varying vec3 P,W; uniform float uTime; ${NOISE} void main(){ vec3 p=normalize(P); float t=uTime*.035; float mu=max(0.,dot(normalize(W),normalize(cameraPosition-W)));
        vec3 w=p*4.2+vec3(0.,t,t*.6); float big=fb(w+fb(w*1.4+t)*1.4);
        /* granules: boiling cells with dark lanes between, drifting with the big flow */
        vec3 q=p*78.+(big-.5)*4.+(vec3(n3(p*120.),n3(p*120.+5.),n3(p*120.+9.))-.5)*1.3; vec3 i=floor(q); float f1=9.,f2=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 k=i+vec3(x,y,z); vec3 r=vec3(h1(k),h1(k+17.),h1(k+31.)); r=.5+.42*sin(t*3.+6.283*r); float d=length(q-k-r); if(d<f1){ f2=f1; f1=d; } else f2=min(f2,d); } float gr=smoothstep(0.,.55,f2-f1)*.75+n3(p*210.+t*4.)*.35; float la=abs(p.y); float zone=smoothstep(.10,.22,la)*(1.-smoothstep(.42,.58,la)); float sf=fb(p*vec3(5.,8.,5.)+21.); float sp=smoothstep(.655,.70,sf)*zone,um=smoothstep(.70,.735,sf)*zone;
        float h=big*.85+gr*.26-.04; vec3 c=mix(vec3(.72,.10,.008),vec3(1.,.27,.03),smoothstep(.22,.48,h)); c=mix(c,vec3(1.,.48,.10),smoothstep(.46,.68,h)); c=mix(c,vec3(1.,.80,.42),smoothstep(.62,.88,h)); c+=vec3(.4,.25,.08)*smoothstep(.55,.64,sf)*zone*(1.-sp)*.5; c=mix(c,vec3(.45,.09,.01),sp*.8); c=mix(c,vec3(.10,.015,.0),um*.9);
        c*=mix(.60,1.22,pow(mu,.55)); c=mix(c,vec3(1.,.25,.03),pow(1.-mu,3.)*.8); gl_FragColor=vec4(c*1.12,0.); }`,
      }),
    );
    const corona = new Mesh(
      new PlaneGeometry(SUN * 9, SUN * 9),
      new ShaderMaterial({
        ...GLOW,
        uniforms: { uTime: U.uTime },
        vertexShader: `varying vec2 q; void main(){ q=position.xy/${SUN.toFixed(1)}; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 q; uniform float uTime; ${NOISE} void main(){ float r=length(q); vec2 d=q/max(r,1e-4); float t=uTime*.05; float ray=n3(vec3(d*3.2,t))*.6+n3(vec3(d*9.,t*1.7+4.))*.4; float o=max(0.,r-.97); float a=exp(-o*5.5)*.95+exp(-o*(2.9-ray*1.7))*(.14+.62*ray*ray); 
        float ln=fb(vec3(d*5.,r*2.2-t*2.)); float pr=smoothstep(.56,.72,ln)*exp(-o*17.)*smoothstep(.965,1.,r); vec3 c=mix(vec3(1.,.74,.40),vec3(1.,.34,.09),smoothstep(0.,1.1,o))*a+vec3(1.,.22,.06)*pr*1.5; c*=1.-smoothstep(3.,4.45,r); gl_FragColor=vec4(c*.95,0.); }`,
      }),
    );
    corona.renderOrder = 1;
    corona.frustumCulled = false;
    return { ball, corona };
  }

  private asteroids() {
    const n = this.small ? 420 : 1300,
      R = rng(9),
      g = new IcosahedronGeometry(1, 1).toNonIndexed(),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      t1.fromBufferAttribute(P as BufferAttribute, i);
      const k = 0.86 + 0.17 * Math.sin(t1.x * 5.1 + t1.y * 3.3) * Math.cos(t1.z * 4.2 + t1.x) + 0.05 * Math.sin(t1.y * 7);
      P.setXYZ(i, t1.x * k * 1.25, t1.y * k * 0.85, t1.z * k);
    }
    g.computeVertexNormals();
    const f = (k: string, d: number, v: number) =>
      g.setAttribute(k, new BufferAttribute(new Float32Array(P.count * d).fill(v), d));
    f('color', 3, 1);
    f('aId', 1, 0.5);
    f('aGlow', 1, 0);
    f('aSway', 1, 0);
    const m = (this.belt = new InstancedMesh(
      g,
      new ShaderMaterial({
        uniforms: {},
        vertexShader: `varying vec3 N,W; varying float k; void main(){ mat4 M=modelMatrix*instanceMatrix; N=normalize(mat3(M)*normal); W=(M*vec4(position,1.)).xyz; k=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.291); gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
        fragmentShader: `varying vec3 N,W; varying float k; void main(){ float l=smoothstep(.0,.35,dot(normalize(N),normalize(-W))); vec3 c=mix(vec3(.20,.165,.14),vec3(.40,.33,.26),k); gl_FragColor=vec4(c*(l*1.2+.05),k*.5+.2); }`,
      }),
      n,
    ));
    for (let i = 0; i < n; i++) {
      let a: number;
      do a = 2.06 + R() * 1.22;
      while (Math.abs(a - 2.5) < 0.02 || Math.abs(a - 2.82) < 0.02 || Math.abs(a - 2.96) < 0.015);
      const r = lerp(2120, 2540, (a - 2.06) / 1.22),
        an = R() * 6.283,
        s = 1.3 + Math.pow(R(), 5) * 11;
      m1.compose(
        t1.set(Math.cos(an) * r, (R() - 0.5) * (R() - 0.5) * 340, Math.sin(an) * r),
        q1.set(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
        t2.set(s, s, s),
      );
      m.setMatrixAt(i, m1);
    }
    m.frustumCulled = false;
    this.scene.add(m);
    const k = this.small ? 34 : 64;
    this.near2 = new InstancedMesh(g, m.material as ShaderMaterial, k);
    this.near2.frustumCulled = false;
    this.scene.add(this.near2);
    for (let i = 0; i < k; i++)
      this.rocks.push({
        p: new Vector3(R() * ZONE, R() * ZONE, R() * ZONE),
        s: 3 + Math.pow(R(), 2.5) * 15,
        dead: false,
        q: new Quaternion(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
      });
  }
  /** A thicket of rocks that is always around you inside the belt. Autopilot keeps clear of them. */
  private rubble(P: Vector3, s: Sim, dt: number) {
    const r = Math.hypot(P.x, P.z),
      k = smooth(2030, 2130, r) * (1 - smooth(2540, 2640, r)) * (1 - smooth(110, 170, Math.abs(P.y)));
    this.belt2 = k > 0.4;
    this.near2.visible = k > 0.01 && !this.goal;
    const side = (o: Vector3) => {
      const x = (o.x - P.x) * Math.cos(s.yaw) - (o.z - P.z) * Math.sin(s.yaw);
      return x > 1.5 ? 1 : x < -1.5 ? -1 : 0;
    };
    if (this.near2.visible)
      this.rocks.forEach((o, i) => {
        for (const a of ['x', 'y', 'z'] as const) {
          const D = o.p[a] - P[a],
            w = D - ZONE * Math.round(D / ZONE);
          if (Math.abs(w - D) > 1) {
            o.p[a] = P[a] + w;
            o.dead = false;
          }
        }
        o.q.multiply(q1.setFromAxisAngle(Y, dt * 0.25));
        const d = o.p.distanceTo(P),
          z = o.dead ? 0 : o.s * k * clamp((ZONE * 0.5 - d) / 60);
        this.near2.setMatrixAt(i, m1.compose(o.p, o.q, t2.setScalar(Math.max(0.0001, z))));
        if (!o.dead && z > 1 && d < z * 1.05 + 4.5) {
          o.dead = true;
          this.ev.push({ type: 'rock', p: o.p.clone(), side: side(o.p) });
        }
      });
    this.near2.instanceMatrix.needsUpdate = true;
    if (this.belt2 && !this.goal) {
      const a = this.belt.rotation.y,
        c = Math.cos(a),
        n = Math.sin(a),
        x = P.x * c - P.z * n,
        z = P.x * n + P.z * c,
        M = this.belt.instanceMatrix.array as Float32Array;
      for (let i = 0; i < this.belt.count; i++) {
        const j = i * 16,
          dx = M[j + 12] - x,
          dy = M[j + 13] - P.y,
          dz = M[j + 14] - z;
        if (Math.abs(dx) > 24 || Math.abs(dz) > 24 || Math.abs(dy) > 24 || this.gone.has(i)) continue;
        const S = Math.hypot(M[j], M[j + 1], M[j + 2]);
        if (Math.hypot(dx, dy, dz) < S * 1.05 + 4.5) {
          this.gone.add(i);
          this.belt.getMatrixAt(i, m1);
          m1.scale(t2.setScalar(0.0001));
          this.belt.setMatrixAt(i, m1);
          this.belt.instanceMatrix.needsUpdate = true;
          const o = new Vector3(P.x + dx * c + dz * n, P.y + dy, P.z - dx * n + dz * c);
          this.ev.push({ type: 'rock', p: o, side: side(o) });
        }
      }
    }
  }
  /** Set the ship down in space next to something, with a clear way ahead. */
  beside(id: string, s: Sim) {
    const o = this.get(id),
      sign = id === 'sign',
      out = o.pos.clone().normalize().negate(),
      along = new Vector3().crossVectors(Y, out).normalize();
    this.goal = null;
    this.rest = true;
    this.v = 90;
    this.turn = this.pit = 0;
    this.ev = [];
    if (sign) {
      s.pos
        .copy(o.pos)
        .addScaledVector(out, 125)
        .add(t1.set(0, -4, 0));
      s.yaw = Math.atan2(-out.x, -out.z);
    } else {
      s.pos
        .copy(o.pos)
        .addScaledVector(out, o.r * 1.5 + 46)
        .addScaledVector(along, -o.r * 1.5 - 40)
        .add(t1.set(0, o.r * 0.35 + 6, 0));
      s.yaw = Math.atan2(along.x, along.z) - 0.12;
    }
    s.pitch = s.bank = s.rollT = 0;
    s.boost = 0;
    s.ground = false;
    s.auto = null;
  }
  private makeComet() {
    const g = new Group(),
      k = new Kit();
    k.ball(0, 0, 0, 3.4, 2.5, 2.8, '#8d857c', { lo: true });
    const head = k.mesh(this.ink);
    head.castShadow = false;
    const tail = (len: number, w: number, c: string, curve: number, soft: number) => {
      const G = new PlaneGeometry(1, 1, 1, 40);
      const m = new Mesh(
        G,
        new ShaderMaterial({
          ...GLOW,
          side: DoubleSide,
          uniforms: {
            uTime: U.uTime,
            c: { value: new Color(c) },
            away: { value: new Vector3(1, 0, 0) },
            back: { value: new Vector3() },
            o: { value: new Vector3() },
          },
          vertexShader: `varying vec2 q; uniform vec3 away,back,o; void main(){ q=vec2(position.x*2.,position.y+.5); float L=q.y*${len.toFixed(1)}; vec3 p=o+away*L+back*q.y*q.y*${curve.toFixed(1)}; vec3 T=normalize(away*${len.toFixed(1)}+back*2.*q.y*${curve.toFixed(1)}); vec3 s=normalize(cross(T,cameraPosition-p)); p+=s*q.x*mix(4.5,${w.toFixed(1)},pow(q.y,.8)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
          fragmentShader: `varying vec2 q; uniform float uTime; uniform vec3 c; ${NOISE} void main(){ float s=n3(vec3(q.x*${soft.toFixed(1)},q.y*5.-uTime*.5,1.))*.6+.55; float a=exp(-q.x*q.x*4.5)*(1.-abs(q.x))*pow(1.-q.y,1.8)*s; gl_FragColor=vec4(c*a,0.); }`,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 4;
      return m;
    };
    const ion = tail(620, 34, '#4f8dff', 0, 7),
      dust = tail(470, 95, '#d9c39a', 190, 3);
    const coma = new Mesh(
      new PlaneGeometry(90, 90),
      new ShaderMaterial({
        ...GLOW,
        vertexShader: `varying vec2 q; void main(){ q=position.xy/45.; vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy; gl_Position=projectionMatrix*m; }`,
        fragmentShader: `varying vec2 q; void main(){ float r=length(q); gl_FragColor=vec4(vec3(.62,.95,.85)*(exp(-r*r*7.)*.55+exp(-r*r*60.)*.9)*(1.-smoothstep(.8,1.,r)),0.); }`,
      }),
    );
    coma.renderOrder = 4;
    g.add(head, coma);
    this.scene.add(g, ion, dust);
    this.comet = { g, ion, dust, a: 2.3 };
    this.spots.push({
      id: 'comet',
      name: 'A comet',
      fact: 'Its tail does not trail behind. It always points away from the Sun.',
      r: 14,
      pos: g.position,
      vel: new Vector3(),
      planet: false,
    });
  }
  private cometAt(a: number, o: Vector3) {
    const e = 0.72,
      p = 1220,
      r = p / (1 + e * Math.cos(a));
    return o.set(r * Math.cos(a + 0.8), r * Math.sin(a) * 0.34, -r * Math.sin(a + 0.8));
  }
  /** Specks that streak past, so you can feel how fast you are going. */
  private makeDust() {
    const n = this.small ? 160 : 340,
      p = new Float32Array(n * 6),
      e = new Float32Array(n * 2),
      R = rng(5);
    for (let i = 0; i < n; i++) {
      const a = [R(), R(), R()];
      p.set([...a, ...a], i * 6);
      e[i * 2 + 1] = 1;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('e', new BufferAttribute(e, 1));
    this.dust = new LineSegments(
      g,
      new ShaderMaterial({
        ...GLOW,
        uniforms: { at: { value: new Vector3() }, streak: { value: new Vector3() }, k: { value: 0 }, B: { value: 220 } },
        vertexShader: `attribute float e; uniform vec3 at,streak; uniform float B; varying float a; void main(){ vec3 p=mod(position*B-at,B)-B*.5; float d=length(p); a=smoothstep(B*.5,B*.25,d)*smoothstep(6.,22.,d)*(1.-e*.85); gl_Position=projectionMatrix*viewMatrix*vec4(at+p-streak*e,1.); }`,
        fragmentShader: `varying float a; uniform float k; void main(){ gl_FragColor=vec4(vec3(.80,.88,1.)*a*k,0.); }`,
      }),
    );
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 5;
    this.scene.add(this.dust);
  }

  /** Things people really sent up here, and one thing they did not. */
  private crafts() {
    const add = (id: string, name: string, fact: string, r: number, f: (k: Kit) => void, tick: (g: Group, t: number) => void) => {
      const k = new Kit();
      f(k);
      const g = new Group(),
        m = k.mesh(this.ink);
      m.castShadow = m.receiveShadow = false;
      g.add(m);
      g.scale.setScalar(1.7);
      r *= 1.6;
      this.scene.add(g);
      this.craft.push({ g, tick: (t) => tick(g, t) });
      this.spots.push({ id, name, fact, r, pos: g.position, vel: new Vector3(), planet: false });
      return g;
    };
    const earth = this.bodies.find((b) => b.id === 'earth')!,
      W = '#e9ebf0',
      G = '#b9bfca',
      gold = '#d8a13c';
    add(
      'iss',
      'Space Station',
      'The International Space Station circles Earth about 16 times a day.',
      9,
      (k) => {
        k.rod([-9, 0, 0], [9, 0, 0], 0.22, G);
        for (const x of [-8.4, -6.2, 6.2, 8.4])
          for (const s of [-1, 1]) {
            k.box(x, -0.04, s * 3.1, 1.5, 0.08, 4.6, gold);
            k.box(x, 0.05, s * 3.1, 1.2, 0.05, 4.3, '#8c4f22');
          }
        k.cyl(0, -3.4, 0, 0.7, 6.8, W, { rx: Math.PI / 2, seg: 12 });
        k.ball(0, 0, 0, 0.95, 0.95, 0.95, W);
        k.rod([-2.6, 0, 1.6], [2.6, 0, 1.6], 0.62, W);
        k.rod([-1.6, 0, -1.5], [1.8, 0, -1.5], 0.55, '#d6d9e0');
        for (const s of [-1, 1]) k.box(s * 3.3, -0.05, 0, 0.9, 0.1, 3.4, '#f4f6fa');
        k.cyl(0, -2.1, -1.4, 0.45, 1.4, G, { top: 0.6 });
      },
      (g, t) => {
        const a = t * 0.075,
          R = earth.r + 34;
        t1.set(Math.cos(a), Math.sin(a) * 0.72, -Math.sin(a) * 0.62)
          .normalize()
          .multiplyScalar(R);
        g.position.copy(earth.pos).add(t1);
        t2.copy(t1).normalize();
        t3.set(-Math.sin(a), Math.cos(a) * 0.72, -Math.cos(a) * 0.62).normalize();
        /* truss across the path, tanks along it */ m1.makeBasis(new Vector3().crossVectors(t2, t3).normalize(), t2, t3);
        g.quaternion.setFromRotationMatrix(m1);
      },
    );
    add(
      'webb',
      'James Webb',
      'It hides behind its own sunshade, a million and a half kilometres past Earth, looking at the first galaxies.',
      9,
      (k) => {
        for (let i = 0; i < 5; i++)
          k.add(KITE, 0, -0.5 - i * 0.34, 0, 7.2 - i * 0.25, 1, 4.6 - i * 0.18, i % 2 ? '#b79fc0' : '#e9dcea', {
            id: 0.3 + i * 0.1,
            glow: 0.3,
          });
        k.box(0, -3, 0, 1.8, 1.1, 1.8, G);
        k.tilt(0, 2.8, -0.6, 0.12, 0, 0, () => {
          for (const [x, y] of HEX) k.cyl(x * 0.92, y * 0.92, 0, 0.51, 0.16, '#e9b23c', { rx: Math.PI / 2, seg: 6 });
          k.rod([0, 0, 3.8], [0, 2, 0.2], 0.05, '#333b55');
          k.rod([0, 0, 3.8], [-1.7, -1.4, 0.2], 0.05, '#333b55');
          k.rod([0, 0, 3.8], [1.7, -1.4, 0.2], 0.05, '#333b55');
          k.cyl(0, 0, 3.7, 0.36, 0.1, '#e9b23c', { rx: Math.PI / 2, seg: 12 });
        });
      },
      (g) => {
        t1.copy(earth.pos).normalize();
        g.position.copy(earth.pos).addScaledVector(t1, 330);
        g.position.y += 40;
        g.quaternion.setFromUnitVectors(Y, t1);
      },
    );
    const voy = add(
      'voyager',
      'Voyager 1',
      'Launched in 1977 and still going. Nothing people have made is farther from home. It carries a golden record of music from Earth.',
      10,
      (k) => {
        k.lathe(
          'dish',
          [
            [0, 0],
            [1.2, 0.12],
            [2.4, 0.52],
            [3.2, 1.05],
            [3.1, 1.12],
            [2.3, 0.62],
            [1.1, 0.22],
            [0, 0.1],
          ],
          0,
          0.6,
          0,
          1.15,
          '#f3f2ee',
        );
        k.rod([0, 0.8, 0], [0, 3.1, 0], 0.09, G);
        k.cyl(0, 3, 0, 0.4, 0.2, G);
        k.cyl(0, -0.6, 0, 1.25, 1.1, '#3b3f4d', { seg: 10 });
        k.cyl(1.2, -0.35, 0, 0.5, 0.1, '#f0b93a', { rz: -Math.PI / 2, seg: 20, glow: 0.5 });
        k.rod([0, 0, 0], [-6.5, -0.8, 1], 0.07, G);
        k.cyl(-6.2, -1.6, 1, 0.34, 1.7, '#4c4a4a');
        k.rod([0, 0, 0], [4.6, 0.3, -1], 0.07, G);
        k.box(4.6, -0.2, -1, 1, 0.8, 0.9, '#5a6072');
        k.rod([0, 0, 0], [-3, 1, -12], 0.05, G);
        k.rod([0, -0.5, 0.5], [3.5, -4.5, 3.5], 0.03, G);
        k.rod([0, -0.5, 0.5], [-3.5, -4.5, 3.5], 0.03, G);
      },
      (g, t) => {
        g.rotation.set(0.5, t * 0.05, 0.3);
      },
    );
    sky(17.27 * 15, 12.4, voy.position).multiplyScalar(8300);
    // the sign at the far end of everything
    const pl = this.bodies.find((b) => b.id === 'pluto')!;
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const c = cv.getContext('2d')!;
    c.fillStyle = '#c43d1c';
    c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = '#f8eed6';
    c.lineWidth = 14;
    c.strokeRect(26, 26, 972, 460);
    c.fillStyle = '#f8eed6';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '118px Bungee';
    c.fillText('STILL TAKING', 512, 178, 900);
    c.fillText('NEW PROJECTS', 512, 306, 900);
    c.font = '700 48px Zen';
    c.fillText('hello@prodhosh.me', 512, 416);
    const tex = new CanvasTexture(cv);
    tex.colorSpace = NoColorSpace;
    tex.anisotropy = 4;
    const g = add(
      'sign',
      'The edge of the map',
      'About six billion kilometres from the office, and still open for work.',
      20,
      (k) => {
        k.box(0, -8.6, -0.7, 34, 17.4, 0.9, '#2c3354');
        for (const x of [-12, 12]) {
          k.rod([x, -8, -0.8], [x, -16, -0.8], 0.45, G);
          k.ball(x, -16.5, -0.8, 1.4, 0.5, 1.4, G);
        }
        for (const x of [-13, -4.5, 4.5, 13]) {
          k.rod([x, 9, -0.6], [x, 10.6, 2.2], 0.12, G);
          k.ball(x, 10.4, 2.5, 0.7, 0.45, 0.7, '#ffe6a8', { glow: 1 });
        }
      },
      (G2, t) => {
        t1.copy(pl.pos).normalize();
        G2.position.copy(pl.pos).addScaledVector(t1, 230);
        G2.position.y += 26 + Math.sin(t * 0.4) * 1.5;
        G2.lookAt(0, G2.position.y, 0);
      },
    );
    const face = new Mesh(
      new PlaneGeometry(33, 16.5),
      new ShaderMaterial({
        uniforms: { t: { value: tex } },
        vertexShader: `varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 q; uniform sampler2D t; void main(){ vec3 c=texture2D(t,q).rgb; gl_FragColor=vec4(pow(c,vec3(2.2))*1.05,.93); }`,
      }),
    );
    face.position.set(0, 0.1, -0.2);
    g.add(face);
  }

  /** Everything goes round. */
  private move(dt: number, first = false) {
    this.T += dt;
    this.days += (dt * 365.25) / YEAR;
    const T = this.T;
    for (const L of this.bodies) {
      const b = L.b;
      t3.copy(L.pos);
      if (b.orbit) place(b.orbit, this.days, L.pos);
      else {
        const P = this.bodies.find((x) => x.id === b.around)!,
          a = ((b.phase! + (b.id === 'moon' ? 13.17639648 * today0 : 0)) * Math.PI) / 180 + (T * 6.28319) / (b.period! * DAY),
          d = b.dist!;
        L.pos
          .copy(P.pos)
          .addScaledVector(L.u!, Math.cos(a) * d)
          .addScaledVector(L.v!, Math.sin(a) * d);
      }
      if (dt > 0 && !first) L.vel.copy(L.pos).sub(t3).divideScalar(dt);
      if (b.around) {
        const P = this.bodies.find((x) => x.id === b.around)!;
        t1.copy(P.pos).sub(L.pos).normalize();
        t2.copy(L.pole).addScaledVector(t1, -L.pole.dot(t1)).normalize();
        m1.makeBasis(t1, t2, t3.crossVectors(t1, t2));
        L.mesh.quaternion.setFromRotationMatrix(m1);
      } else L.mesh.quaternion.copy(L.q).multiply(q1.setFromAxisAngle(Y, (T * 6.28319) / (b.day * DAY) + 1.2));
      L.mat.uniforms.ce.value.copy(L.pos);
      if (b.id === 'earth') L.mat.uniforms.drift.value = T * 0.00035;
    }
    this.belt.rotation.y = T * 0.0016;
    for (const c of this.craft) c.tick(T);
    for (const s of this.spots)
      if (!('b' in s) && s.id !== 'sun') {
        const p = this.prev.get(s.id);
        if (p && dt > 0) s.vel.copy(s.pos).sub(p).divideScalar(dt);
        this.prev.set(s.id, (p ?? new Vector3()).copy(s.pos));
      }
    const C = this.comet,
      r = C.g.position.length() || 1500;
    C.a += (dt * 2.4e4) / (r * r);
    this.cometAt(C.a, C.g.position);
    C.g.rotation.y = T * 0.3;
    this.cometAt(C.a - 0.05, t2);
    t1.copy(C.g.position).normalize();
    t2.sub(C.g.position).normalize();
    t2.addScaledVector(t1, -t1.dot(t2)).normalize();
    for (const m of [C.ion, C.dust]) {
      const u = (m.material as ShaderMaterial).uniforms;
      u.away.value.copy(t1);
      u.back.value.copy(t2);
      u.o.value.copy(C.g.position);
    }
    const act = clamp(1500 / r, 0.35, 1.5);
    (C.ion.material as ShaderMaterial).uniforms.c.value.set('#4f8dff').multiplyScalar(act);
    (C.dust.material as ShaderMaterial).uniforms.c.value.set('#d9c39a').multiplyScalar(act * 0.8);
  }
  private prev = new Map<string, Vector3>();
  /** What the parked ship is looking at. */
  private face: Spot | null = null;
  private hush = 0;
  /** 1 when you see the full day side of something from here, -1 when you see only its night. */
  private lit(at: Vector3, from: Vector3) {
    return -(at.x * (from.x - at.x) + at.y * (from.y - at.y) + at.z * (from.z - at.z)) / (at.length() * at.distanceTo(from) || 1);
  }

  get(id: string) {
    return this.spots.find((s) => s.id === id)!;
  }
  /** Pop out just above Earth, on the sunny side, with the Moon and the Sun in the picture. */
  enter(s: Sim) {
    const E = this.get('earth'),
      out = t1.copy(E.pos).normalize(),
      along = t2.crossVectors(Y, out).normalize();
    this.finish();
    this.on = true;
    this.goal = null;
    this.near = null;
    this.rest = false;
    this.hush = 4;
    this.v = 90;
    this.turn = this.pit = 0;
    s.pos.copy(E.pos).addScaledVector(out, -30).addScaledVector(along, -104).addScaledVector(Y, 62);
    s.yaw = Math.atan2(along.x, along.z) - 0.05;
    s.pitch = 0.04;
    s.bank = 0;
    s.rollT = 0;
    s.ground = false;
    s.auto = null;
    s.assist = 0;
    s.boost = 0;
    s.bounce = 0;
  }

  /** Free flight: no up, no down, no stalling. The closer something is, the slower you go, so nothing can be missed or hit. */
  step(dt: number, c: Controls, s: Sim, cam: Vector3, lost = 0) {
    this.move(dt);
    const P = s.pos;
    let near: Spot = this.spots[0],
      nd = 1e9;
    for (const o of this.spots) {
      const d = o.pos.distanceTo(P) - o.r;
      if (d / (o.r + 30) < nd) {
        nd = d / (o.r + 30);
        near = o;
      }
    }
    const gap = near.pos.distanceTo(P) - near.r;
    const tiny = this.spots.find((o) => !o.planet && o.r < 40 && !('b' in o) && o.pos.distanceTo(P) < 60 + o.r * 3.2);
    this.near = this.face ?? tiny ?? (gap < near.r * 2.4 + 110 ? near : null);
    let turn = c.turn,
      pit = c.pitch;
    if (this.goal || Math.abs(turn) > 0.2 || Math.abs(pit) > 0.2 || c.power) this.rest = false;
    // still holding the climb from the way up: let go first, so nobody shoots off past everything on arrival
    if (this.hush > 0) {
      this.hush = Math.abs(turn) > 0.2 || Math.abs(pit) > 0.2 || c.power ? this.hush - dt : 0;
      turn = pit = 0;
    }
    const G = this.goal;
    if (G && (Math.abs(turn) > 0.35 || Math.abs(pit) > 0.35 || c.brake)) this.goal = null;
    else if (G) {
      // come round to the side the sun is on, so there is something to look at when you get there
      const reach = G.r * (G.id === 'saturn' ? 4 : 2.9) + 36,
        dark = 'b' in G && G.id !== 'sun' && G.id !== 'earth' && this.lit(G.pos, P) < 0.5;
      t1.copy(G.pos).sub(P);
      if (dark) {
        t2.copy(G.pos).normalize().negate();
        t3.copy(t1).negate().normalize().addScaledVector(t2, 1.6);
        if (t3.lengthSq() < 0.6) t3.crossVectors(t2, Y).addScaledVector(t2, 0.8);
        t1.addScaledVector(t3.normalize(), reach * 1.1);
      }
      const d = t1.length();
      t1.y -= G.r < 45 ? G.r * 0.75 + 7 : G.r * 0.28;
      /* fly in a little low, so the plane never covers the view */ if (G.id !== 'earth' && !dark && d < reach) {
        this.goal = null;
        this.rest = true;
        this.face = G;
      } else {
        // steer round anything big on the way
        t2.copy(t1).divideScalar(d);
        for (const o of this.spots) {
          if ((o === G && !dark) || o.r < 12) continue;
          t3.copy(o.pos).sub(P);
          const f = t3.dot(t2);
          if (f < 0 || f > d || f > 2600) continue;
          const R = o.r * (o.id === 'saturn' ? 2.6 : 1.35) + 50;
          t3.addScaledVector(t2, -f);
          const m = t3.length();
          if (m < R) {
            t1.addScaledVector(m > 1 ? t3.normalize() : t3.set(0, 1, 0), -(R - m) * (d / Math.max(f, 1)) * 1.25);
            break;
          }
        }
        const ya = Math.atan2(t1.x, t1.z),
          pa = Math.atan2(t1.y, Math.hypot(t1.x, t1.z));
        turn = clamp(-wrap(ya - s.yaw) * 2.4, -1, 1);
        pit = clamp((pa - s.pitch) * 2.6, -1, 1);
      }
    }
    // parked: keep the planet in the middle of the picture until somebody steers
    if (!this.rest || this.goal) this.face = null;
    else if (this.face) {
      t1.copy(this.face.pos).sub(P);
      t1.y -= this.face.r < 45 ? this.face.r * 0.4 + 4 : this.face.r * 0.2;
      turn = clamp(-wrap(Math.atan2(t1.x, t1.z) - s.yaw) * 2, -1, 1);
      pit = clamp((Math.atan2(t1.y, Math.hypot(t1.x, t1.z)) - s.pitch) * 2, -1, 1);
    }
    if (c.roll && !s.rollT) {
      s.rollT = 1e-4;
      s.rollDir = c.roll;
    }
    if (s.rollT) {
      s.rollT += dt / 0.85;
      if (s.rollT >= 1) s.rollT = 0;
    }
    this.turn = lerp(this.turn, turn, damp(6, dt));
    this.pit = lerp(this.pit, pit, damp(5, dt));
    s.bank = lerp(s.bank, -this.turn * 0.95, damp(4, dt));
    s.yaw += Math.sin(s.bank) * dt * 1.35;
    s.pitch = clamp(s.pitch + this.pit * dt * 1.05, -1.38, 1.38);
    s.boost = lerp(s.boost, c.power > 0 ? 1 : 0, damp(4, dt));
    let want = clamp(gap * 0.75, 34, 640) * (1 + s.boost * 1.2) * (c.set != null ? 0.3 + c.set * 1.4 : 1);
    if (c.brake) want = Math.min(want * 0.25, 60);
    if (this.rest) want = 0;
    if (this.belt2 && !G) want = Math.min(want, 150 + s.boost * 110);
    want *= 1 - lost * 0.08;
    if (this.holeD < RS * 9) want = Math.min(want, 120);
    this.v = lerp(this.v, want, damp(want < this.v ? (this.rest ? 2.6 : 5) : 1.4, dt));
    s.forward(this.vel).multiplyScalar(this.v);
    const hold = 1 - smooth(near.r * 1.2 + 90, near.r * 4 + 260, gap);
    this.vel.addScaledVector(near.vel, hold);
    P.addScaledVector(this.vel, dt);
    s.speed = 24 + 56 * Math.sqrt(clamp(this.v / 1400));
    s.throttle = clamp(0.35 + s.boost * 0.5 - (c.brake ? 0.3 : 0));
    s.vy = 0;
    this.holeD = HOLE.distanceTo(P);
    if (this.holeD < RS * 6.5 && !this.goal) {
      this.rest = false;
      const k = 1 - this.holeD / (RS * 6.5);
      P.addScaledVector(t1.subVectors(HOLE, P).normalize(), (12 + k * k * 210) * dt);
      s.rollT = 0;
      s.bank += Math.sin(this.T * 7) * k * dt;
      if (this.holeD < RS * 1.25) {
        this.ev.push({ type: 'hole' });
        P.copy(HOLE).addScaledVector(t1, -RS * 1.25);
      }
    }
    this.rubble(P, s, dt);
    let home = false;
    for (const o of this.spots) {
      if (o.id === 'hole') continue;
      if (o.r < 15) {
        t1.copy(P).sub(o.pos);
        const d = t1.length();
        if (d < o.r * 0.8 + 6) {
          const e = -(t1.x * Math.cos(s.yaw) - t1.z * Math.sin(s.yaw));
          this.ev.push({ type: 'craft', id: o.id, side: e > 1.5 ? 1 : e < -1.5 ? -1 : 0 });
          P.copy(o.pos).addScaledVector(t1.divideScalar(d || 1), o.r * 0.8 + 6.2);
        }
        continue;
      }
      t1.copy(P).sub(o.pos);
      const d = t1.length(),
        R = o.id === 'sun' ? o.r * 1.16 : o.r + 8;
      if (d < R) {
        if (o.id === 'earth' && (!this.goal || this.goal === o)) home = true;
        if (!this.goal && o.id !== 'earth' && o.id !== 'sun' && o.id !== 'sign') this.ev.push({ type: 'land', id: o.id });
        P.copy(o.pos).addScaledVector(t1.divideScalar(d || 1), R);
      }
    }
    {
      const S = this.bodies.find((b) => b.id === 'saturn')!;
      t1.copy(P).sub(S.pos);
      const h = t1.dot(S.pole),
        rr = Math.sqrt(Math.max(0, t1.lengthSq() - h * h)) / S.r;
      this.ice = rr > 1.24 && rr < 2.27 && Math.abs(h) < 14 ? 1 : 0;
    }
    const far = P.length();
    if (far > 9200) P.multiplyScalar(9200 / far);
    this.light.target.position.copy(P);
    this.light.position.copy(P).addScaledVector(t1.copy(P).normalize(), -200);
    this.sun.corona.quaternion.setFromRotationMatrix(m1.lookAt(cam, t1.set(0, 0, 0), Y));
    const du = (this.dust.material as ShaderMaterial).uniforms;
    du.at.value.copy(cam);
    du.streak.value.copy(this.vel).addScaledVector(near.vel, -hold).multiplyScalar(0.028);
    du.k.value = clamp((this.v - 40) / 420) * 0.6;
    return home;
  }
  dpr(v: number) {
    U_DPR.value = v;
  }
  leave() {
    this.on = false;
    this.goal = null;
    this.near = null;
  }
}
const ZONE = 460;
export const U_DPR = { value: 1 };
const HEX: [number, number][] = [];
for (let q = -2; q <= 2; q++)
  for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) HEX.push([q * 0.866 * 1.0, (r + q / 2) * 1.0]);
const KITE = (() => {
  const g = new BufferGeometry(),
    P = [
      [-1, 0],
      [-0.45, 1],
      [0.45, 1],
      [1, 0],
      [0.45, -1],
      [-0.45, -1],
    ],
    v: number[] = [];
  for (let i = 1; i < 5; i++)
    for (const s of [1, -1]) {
      const t = s > 0 ? [P[0], P[i], P[i + 1]] : [P[0], P[i + 1], P[i]];
      for (const [x, z] of t) v.push(x, s * 0.02, z);
    }
  g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return g;
})();
const today0 = today();
