import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DataUtils,
  DirectionalLight,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  HalfFloatType,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  Points,
  Quaternion,
  RepeatWrapping,
  RGFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
  type Material,
  type Texture,
} from 'three';
import { clamp, damp, lattice, lerp, rng, wrap } from '../core/math';
import type { Controls, Sim } from '../flight/sim';
import { GLOW } from '../world/fx';
import { Kit } from '../world/kit';
import { keepAlpha } from '../world/nature';
import { U } from '../world/time';
import { RINGS } from './surface';
import { paintFlag } from '../play/flag';
import { save } from '../play/save';
import { DECK, heightOf, type World } from './worlds';

const Y = new Vector3(0, 1, 0),
  t1 = new Vector3(),
  m1 = new Matrix4(),
  q1 = new Quaternion(),
  t2 = new Vector3();
/** Noise shared by everything on the ground. `wn` matches the heights computed on the CPU, so stains follow ridges. */
/** One small picture of random numbers. Reading it is many times cheaper than working the numbers out for every pixel,
    and every graphics chip reads the same values, so the paint always sits exactly on the hills the program made.
    Red: free grain. Green: the same grid as noise() in core/math, wrapped at 256. */
let grain: DataTexture | null = null;
const nz = () => {
  if (!grain) {
    const n = 256,
      d = new Uint16Array(n * n * 2),
      fr = (v: number) => v - Math.floor(v);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let a = fr(i * 0.1031),
          b = fr(j * 0.1031),
          c = a;
        const k = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
        a += k;
        b += k;
        c += k;
        const x = i < 128 ? i : i - 256,
          y = j < 128 ? j : j - 256,
          o = (j * n + i) * 2;
        d[o] = DataUtils.toHalfFloat(fr((a + b) * c));
        d[o + 1] = DataUtils.toHalfFloat(lattice(x, y));
      }
    grain = new DataTexture(d, n, n, RGFormat, HalfFloatType);
    grain.wrapS = grain.wrapT = RepeatWrapping;
    grain.minFilter = grain.magFilter = LinearFilter;
    grain.needsUpdate = true;
  }
  return { value: grain };
};
const LIB = `uniform sampler2D nz; float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec2 at(vec2 p){ vec2 i=floor(p),f=p-i; return texture2D(nz,(i+f*f*(3.-2.*f)+.5)/256.).rg; } float vn2(vec2 p){ return at(p).r; } float wn(vec2 p){ return at(p).g; }
float fb2(vec2 p){ return vn2(p)*.5+vn2(p*2.13+7.3)*.28+vn2(p*4.41+3.1)*.15+vn2(p*9.1+1.7)*.07; }
float cells(vec2 p,out vec2 id){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y); vec2 o=vec2(h12(i+g),h12(i+g+31.7))*.8+.1; float d=length(g+o-f); if(d<a){ b=a; a=d; id=i+g; } else b=min(b,d); } return b-a; }`;
const SKY = `uniform vec3 top,low,sunD,sunC,shade; uniform float haze,fog,glow,uTime,bolt; vec3 skyc(vec3 d){ float y=max(d.y,0.); vec3 c=mix(low,top,pow(smoothstep(0.,haze,y),.55)); float s=max(0.,dot(d,sunD)); return c+(low*.55+vec3(.03))*(pow(s,7.)*.55+pow(s,60.)*.6)*glow*step(1e-6,fog); }`;

/** Night on Mercury, for the race against the sunrise: a slice of darkness that turns round the middle. */
const DAWN = `uniform vec4 dawn; float lap(vec2 p){ return mod(atan(p.x,p.y)-dawn.x,6.28318); } float morning(vec2 p){ if(dawn.w<.5) return 1.; float a=lap(p),r=length(p); return 1.-smoothstep(0.,9./max(r,1.),a)*(1.-smoothstep(dawn.y-.25,dawn.y,a)); } float edge(vec2 p){ if(dawn.w<.5) return 0.; float d=lap(p)*length(p); return exp(-abs(d-4.)*.16); }`;

/** Somewhere to stand. One is built per visit and thrown away afterwards. */
export class Ground {
  scene = new Scene();
  t = 0;
  down = false;
  speed = 90;
  auto = true;
  flag = new Group();
  shot = { cam: new Vector3(), look: new Vector3() };
  ready = false;
  left = false;
  edge = 0;
  private u: Record<string, { value: unknown }>;
  private build: Generator<void>;
  private turn = 0;
  private pit = 0;
  private held = false;
  private lift = 0;
  private flagT = -1;
  private up0 = 0;
  constructor(
    public w: World,
    private ink: Material,
    o: { map?: Texture; stars: Points; milky: Mesh; small: boolean; flagged: boolean },
  ) {
    const s = new Vector3(w.sun[0], w.sun[1], w.sun[2]).normalize(),
      c = (h: string) => new Color(h);
    this.u = {
      top: { value: c(w.top) },
      low: { value: c(w.low) },
      sunD: { value: s },
      sunC: { value: c(w.light) },
      shade: { value: c(w.shade) },
      haze: { value: w.haze },
      fog: { value: w.fog },
      glow: { value: w.sun[4] },
      uTime: U.uTime,
      nz: nz(),
      bolt: { value: 0 },
      ship: { value: new Vector4(0, 0, 0, 99) },
      kind: { value: 0 },
      dawn: { value: new Vector4(0, 0, 0, 0) },
    };
    const L = new DirectionalLight(0xffffff, Math.PI);
    L.position.copy(s).multiplyScalar(100);
    this.scene.add(L, L.target, new AmbientLight(0, 0));
    this.lent.add(o.map).add(o.stars.geometry).add(o.milky.geometry);
    for (const m of [o.stars.material, o.milky.material] as ShaderMaterial[])
      for (const u of Object.values(m.uniforms)) this.lent.add(u.value);
    this.sky(o);
    this.build = this.make(ink, o);
    if (o.flagged) this.flagT = 9;
  }
  /** Do a slice of the building work; true when finished. */
  tick(ms = 4) {
    if (this.ready) return true;
    const t = performance.now();
    while (performance.now() - t < ms)
      if (this.build.next().done) {
        this.ready = true;
        break;
      }
    return this.ready;
  }
  finish() {
    while (!this.tick(50));
  }
  /** Heights exactly as drawn, so wheels sit on the picture and not on the formula behind it. */
  level = (x: number, z: number) => {
    const { X, H } = this.grid,
      n = X.length;
    if (!n || Math.abs(x) >= 819 || Math.abs(z) >= 819) return heightOf(this.w, x, z);
    const cell = X[(n >> 1) + 1] - X[n >> 1],
      u = (x - X[n >> 1]) / cell + (n >> 1),
      v = (z - X[n >> 1]) / cell + (n >> 1),
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      k = j * n + i;
    return a + b < 1
      ? H[k] + a * (H[k + 1] - H[k]) + b * (H[k + n] - H[k])
      : H[k + n + 1] + (1 - a) * (H[k + n] - H[k + n + 1]) + (1 - b) * (H[k + 1] - H[k + n + 1]);
  };
  private grid = { X: [] as number[], H: new Float32Array(0) };
  private stones?: { list: [x: number, z: number, r: number][]; meshes: InstancedMesh[]; was: Float32Array[] };
  /** What is left to bump into, after clear(). */
  hard: [x: number, z: number, r: number][] = [];
  /** Take the rocks off the road for a challenge. With nothing given, they all come back. */
  clear(off?: (x: number, z: number, r: number) => boolean) {
    const S = this.stones;
    this.hard = [];
    if (!S) return;
    S.meshes.forEach((m, j) => {
      (m.instanceMatrix.array as Float32Array).set(S.was[j]);
      if (off)
        S.list.forEach(([x, z, r], i) => {
          if (off(x, z, r)) m.setMatrixAt(i, m1.makeScale(0, 0, 0));
        });
      m.instanceMatrix.needsUpdate = true;
    });
    if (off) this.hard = S.list.filter(([x, z, r]) => r > 0.9 && !off(x, z, r));
  }
  /** The shadow under whatever is moving: 0 the ship, 1 something small on the ground. */
  shadow(P: Vector3, yaw: number, kind: number, on = true) {
    this.u.kind.value = kind;
    (this.u.ship.value as Vector4).set(P.x, P.z, yaw, on ? Math.max(0, P.y - this.level(P.x, P.z)) : 99);
  }
  /** Mercury only: where night ends. Direction the morning comes from, as an angle round the middle, and how wide night is. */
  dawn(a: number, b: number, on: boolean) {
    (this.u.dawn.value as Vector4).set(a, b, 0, on ? 1 : 0);
  }
  height(x: number, z: number) {
    return this.w.deck && Math.hypot(x, z) < 27 ? DECK : heightOf(this.w, x, z);
  }

  private sky(o: { map?: Texture; stars: Points; milky: Mesh; small: boolean }) {
    const w = this.w,
      S = this.scene,
      rs = w.id === 'saturn',
      size = Math.max(w.sun[3], 0.09) * 0.5 * 0.01745;
    if (w.stars) {
      const twin = (a: ShaderMaterial) =>
          new ShaderMaterial({
            uniforms: a.uniforms,
            vertexShader: a.vertexShader,
            fragmentShader: a.fragmentShader,
            side: a.side,
            transparent: a.transparent,
            depthTest: a.depthTest,
            depthWrite: a.depthWrite,
            blending: a.blending,
            blendSrc: a.blendSrc,
            blendDst: a.blendDst,
            blendSrcAlpha: a.blendSrcAlpha,
            blendDstAlpha: a.blendDstAlpha,
          }),
        m = twin(o.milky.material as ShaderMaterial);
      m.fragmentShader = m.fragmentShader.replace('c*c', `c*c*${(w.stars * 0.26).toFixed(2)}+vec3(${c3(w.top)})`);
      const d = new Mesh(o.milky.geometry, m);
      d.frustumCulled = false;
      d.renderOrder = -10;
      S.add(d);
      const sm = twin(o.stars.material as ShaderMaterial);
      sm.fragmentShader = sm.fragmentShader.replace('c*a*', `c*${w.stars.toFixed(2)}*a*`);
      const p = new Points(o.stars.geometry, sm);
      p.frustumCulled = false;
      p.renderOrder = -9;
      S.add(p);
    }
    const f = `varying vec3 D; ${SKY} ${LIB} ${rs ? RINGS : ''} void main(){ vec3 d=normalize(D); ${w.air ? 'vec3 c=skyc(d);' : w.id === 'pluto' ? /* about twenty thin layers of haze */ 'vec3 c=vec3(0.); float y=max(0.,d.y); float az=atan(d.x,d.z); float ly=vn2(vec2(y*150.+vn2(vec2(az*2.,3.))*1.5,az*.8))*.7+vn2(vec2(y*420.,az*1.7))*.3; float bk=.45+1.1*pow(max(0.,dot(normalize(d*vec3(1.,.2,1.)),sunD)),5.); c=vec3(.16,.30,.62)*exp(-y*9.)*(.5+.5*ly)*bk*1.25;' : 'vec3 c=vec3(0.);'}
      float k=acos(clamp(dot(d,sunD),-1.,1.)); ${w.sun[3] ? `c+=sunC*(smoothstep(${(size * 1.08).toFixed(5)},${(size * 0.94).toFixed(5)},k)*6.+exp(-k*${w.air ? '34.' : '46.'})*${(w.sun[4] * 0.55).toFixed(2)}+exp(-k*9.)*${(w.sun[4] * (w.air ? 0.2 : 0.07)).toFixed(3)});` : `c+=sunC*exp(-k*2.6)*.22;`}
      ${w.id === 'mars' ? 'c+=vec3(-.02,.05,.13)*exp(-k*7.);' : ''}
      ${rs ? `{ vec3 P=vec3(0.,.4540,-.8910); float q=dot(d,P); if(q<0.&&d.y>0.){ float t=-.4540/q; float r=length(d*t+vec3(0.,1.,0.)); vec4 g=ring(r); c=mix(c,mix(c,vec3(1.,.95,.82),.72),g.a*.95*smoothstep(0.,.08,d.y)); } }` : ''} ${w.air ? 'c+=vec3(.5,.55,.8)*bolt*smoothstep(.5,.0,d.y)*.35;' : ''} gl_FragColor=vec4(c,${w.air ? '0.' : '0.'}); }`;
    const dome = new Mesh(
      new SphereGeometry(1, 48, 32),
      new ShaderMaterial({
        ...(w.air ? {} : GLOW),
        side: BackSide,
        depthWrite: false,
        depthTest: !w.air,
        uniforms: this.u,
        vertexShader:
          'varying vec3 D; void main(){ D=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
        fragmentShader: f,
      }),
    );
    dome.frustumCulled = false;
    dome.renderOrder = w.air ? -10 : -8;
    S.add(dome);
    if (w.parent) {
      const [id, x, y, z, deg] = w.parent,
        R = 16000,
        m = new Mesh(
          new SphereGeometry(Math.tan(deg * 0.5 * 0.01745) * R, 64, 40),
          new ShaderMaterial({
            uniforms: { t: { value: o.map ?? null }, sunD: this.u.sunD, uTime: U.uTime, nz: nz() },
            defines: { ...(o.map ? { MAP: 1 } : {}), ...(id === 'earth' ? { EARTH: 1 } : {}) },
            vertexShader:
              'varying vec2 q; varying vec3 N,V; void main(){ q=uv; N=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); V=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
            fragmentShader: `varying vec2 q; varying vec3 N,V; uniform sampler2D t; uniform vec3 sunD; uniform float uTime; ${LIB} void main(){ vec3 n=normalize(N); float l=smoothstep(-.06,.5,dot(n,sunD));\n#ifdef MAP\n vec3 c=texture2D(t,q).rgb; c*=c;\n#else\n vec3 c=mix(vec3(.24,.22,.21),vec3(.40,.38,.36),fb2(q*vec2(26.,13.))); c=mix(c,vec3(.36,.17,.12),smoothstep(.80,.93,q.y+vn2(q*20.)*.05));\n#endif\n#ifdef EARTH\n float k=smoothstep(.50,.68,fb2(q*vec2(16.,11.)+vn2(q*vec2(9.,7.))*1.6)); c=mix(c,vec3(.95),k*.9); c+=vec3(.25,.5,1.)*pow(1.-max(0.,dot(n,normalize(V))),2.4)*.7;\n#endif\n gl_FragColor=vec4(c*l*1.15,0.); }`,
          }),
        );
      m.position.copy(new Vector3(x, y, z).normalize().multiplyScalar(R));
      m.rotation.set(0.12, id === 'jupiter' ? 1.9 : 2.6, 0.06);
      m.frustumCulled = false;
      m.renderOrder = -7;
      S.add(m);
      this.parent = m;
    }
  }
  private parent?: Mesh;

  private *make(ink: Material, o: { small: boolean }): Generator<void> {
    const w = this.w,
      S = this.scene,
      inner = o.small ? 110 : 190,
      out = o.small ? 22 : 34,
      n = inner + out * 2 + 1,
      half = 820,
      X: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = i - out;
      X.push(
        a < 0
          ? -half - 5200 * Math.pow(-a / out, 1.9)
          : a > inner
            ? half + 5200 * Math.pow((a - inner) / out, 1.9)
            : -half + (a / inner) * half * 2,
      );
    }
    const p = new Float32Array(n * n * 3),
      ix = new Uint32Array((n - 1) * (n - 1) * 6),
      H = new Float32Array(n * n);
    let k = 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const h = (H[j * n + i] = heightOf(w, X[i], X[j]));
        p.set([X[i], h, X[j]], (j * n + i) * 3);
      }
      if (j < n - 1)
        for (let i = 0; i < n - 1; i++) {
          const a = j * n + i;
          ix.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], k);
          k += 6;
        }
      yield;
    }
    this.grid = { X, H };
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setIndex(new BufferAttribute(ix, 1));
    g.computeVertexNormals();
    yield;
    const land = new Mesh(
      g,
      new ShaderMaterial({
        uniforms: this.u,
        vertexShader: `varying vec3 W,N; uniform float uTime; void main(){ N=normal; W=position; ${w.deck ? 'W.y+=sin(W.x*.011+uTime*.25)*4.+sin(W.z*.017-uTime*.2)*3.;' : ''} vec3 q=W; float d=length(q.xz-cameraPosition.xz); ${w.air ? '' : 'q.y-=max(0.,d-300.)*max(0.,d-300.)*.000018;'} gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
        fragmentShader: `varying vec3 W,N; uniform vec4 ship; uniform float kind; ${w.id === 'mercury' ? DAWN : ''} float hotg=0.,wet=0.; ${SKY} ${LIB} vec4 look(vec2 p,float y,vec3 n){ ${w.look} }
        void main(){ vec3 n=normalize(N); vec2 p=W.xz; vec3 V=W-cameraPosition; float d=length(V); V/=d; vec4 a=look(p,W.y,n); float hg=hotg,wt=wet;
          /* small relief from the same pattern that colours the ground */
          float e=${w.deck ? '2.5' : '.22'}+d*.0016,k=1.-smoothstep(${w.deck ? '500.,2600.' : '90.,460.'},d); if(k>0.){ float hx=look(p+vec2(e,0.),W.y,n).a-a.a,hz=look(p+vec2(0.,e),W.y,n).a-a.a; n=normalize(n-vec3(hx,0.,hz)/e*${w.deck ? '1.5' : w.air ? '.34' : '.24'}*k); }
          float l=dot(n,sunD); float lit=${w.deck ? 'smoothstep(-.25,.75,l)' : w.air && !w.sun[3] ? 'smoothstep(-.1,.9,l)' : 'smoothstep(.0,.2,l)*(.74+.32*l)'};
          { vec2 c=ship.xy-sunD.xz/max(sunD.y,.25)*ship.w; vec2 q=p-c; float s=sin(ship.z),o=cos(ship.z); q=vec2(q.x*o-q.y*s,q.x*s+q.y*o); float b=.25+ship.w*.05; float hu=length(vec2(q.x,q.y-clamp(q.y,-5.,6.)))-1.4; float wg=max(max(abs(q.x)-6.8,q.y-3.1+max(0.,abs(q.x)-1.2)),-q.y-4.2); float df=min(hu,wg); if(kind>.5) df=max(abs(q.x)-2.5,abs(q.y)-3.7); float sh=(1.-smoothstep(-b,b,df))*exp(-ship.w*.012); lit*=1.-sh*${w.air ? '.62' : '.95'}; }
          ${w.id === 'mercury' ? 'float mo=morning(p); lit*=mo;' : ''} vec3 c=a.rgb*mix(shade,sunC,lit)${w.id === 'mercury' ? '+vec3(1.,.42,.10)*edge(p)*.75+a.rgb*vec3(.10,.12,.2)*(1.-mo)' : ''}; c=mix(c,vec3(1.,.36,.05)*1.7,clamp(hg,0.,1.));
          if(wt>.01){ vec3 r=reflect(V,normalize(vec3((vn2(p*.35+uTime*.35)-.5)*.05,1.,(vn2(p*.35-uTime*.3)-.5)*.05))); c=mix(c,skyc(r)*.75,wt*(.25+.7*pow(1.-max(0.,r.y),3.))); }
          ${w.deck ? 'c+=vec3(.6,.62,.9)*bolt*smoothstep(.55,.8,vn2(p*.002+floor(uTime*2.)))*.9;' : ''} ${w.fog ? 'c=mix(c,skyc(normalize(vec3(V.x,max(V.y,.0),V.z))),1.-exp(-d*fog));' : ''} ${w.id === 'pluto' ? 'c+=vec3(.10,.19,.40)*(1.-exp(-d*.00016))*.6;' : ''} gl_FragColor=vec4(c,${w.deck ? '.0' : '.05'}); }`,
      }),
    );
    land.frustumCulled = false;
    S.add(land);
    yield;
    if (w.rocks) {
      const R = w.rocks,
        rnd = rng(w.id.length * 97 + 5),
        N = Math.round(R.n * (o.small ? 0.55 : 1));
      let geo: BufferGeometry;
      if (R.kind === 'slab') {
        geo = new CylinderGeometry(1, 1.06, 1, 7, 1).toNonIndexed();
        const P = geo.attributes.position as BufferAttribute;
        for (let i = 0; i < P.count; i++) {
          const a = Math.atan2(P.getZ(i), P.getX(i)),
            r = Math.hypot(P.getX(i), P.getZ(i)) * (0.78 + 0.3 * Math.sin(a * 2 + 1) + 0.12 * Math.sin(a * 5));
          P.setXYZ(i, Math.cos(a) * r * 1.2, P.getY(i), Math.sin(a) * r * 0.85);
        }
      } else {
        geo = new IcosahedronGeometry(1, R.kind === 'round' ? 3 : 1);
        const P = geo.attributes.position as BufferAttribute;
        for (let i = 0; i < P.count; i++) {
          t1.fromBufferAttribute(P, i);
          const f =
            R.kind === 'round'
              ? 1 + 0.07 * Math.sin(t1.x * 3 + t1.z * 2)
              : 0.82 + 0.26 * Math.sin(t1.x * 4.7 + t1.y * 2.9 + 1) * Math.cos(t1.z * 3.9 - t1.x);
          P.setXYZ(i, t1.x * f * 1.15, t1.y * f * (R.kind === 'round' ? 0.72 : 0.8), t1.z * f);
        }
        if (R.kind !== 'round') geo = geo.index ? geo.toNonIndexed() : geo;
      }
      if (R.kind === 'round') {
        const P = geo.attributes.position as BufferAttribute,
          Q = geo.attributes.normal as BufferAttribute;
        for (let i = 0; i < P.count; i++) {
          t1.fromBufferAttribute(P, i);
          t1.y *= 1.6;
          t1.normalize();
          Q.setXYZ(i, t1.x, t1.y, t1.z);
        }
      } else geo.computeVertexNormals();
      const im = new InstancedMesh(
        geo,
        new ShaderMaterial({
          uniforms: { ...this.u, c1: { value: new Color(R.col) }, c2: { value: new Color(R.col2) } },
          vertexShader:
            'varying vec3 W,N; varying float k; void main(){ mat4 M=instanceMatrix; N=normalize(mat3(M)*normal); W=(M*vec4(position,1.)).xyz; k=fract(M[3].x*.137+M[3].z*.291); gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }',
          fragmentShader: `varying vec3 W,N; varying float k; uniform vec3 c1,c2; ${w.id === 'mercury' ? DAWN : ''} ${SKY} ${LIB} void main(){ vec3 n=normalize(N); vec3 V=W-cameraPosition; float d=length(V); V/=d; float l=dot(n,sunD); float lit=${w.air && !w.sun[3] ? 'smoothstep(-.2,.8,l)' : 'smoothstep(.0,.14,l)*(.75+.3*l)'}; vec3 c=mix(c1,c2,k)*(.8+.4*vn2(W.xz*2.3+W.y*3.)); ${w.id === 'mercury' ? 'lit*=morning(W.xz);' : ''} c*=mix(shade,sunC,lit); ${w.fog ? 'c=mix(c,skyc(normalize(vec3(V.x,max(V.y,0.),V.z))),1.-exp(-d*fog));' : ''} gl_FragColor=vec4(c,.12+k*.7); }`,
        }),
        N,
      );
      const sh = new InstancedMesh(
        new CircleGeometry(1, 14).rotateX(-Math.PI / 2),
        new ShaderMaterial({
          ...keepAlpha,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -40,
          uniforms: this.u,
          vertexShader:
            'varying vec2 q; varying float d; void main(){ q=position.xz; vec4 m=viewMatrix*instanceMatrix*vec4(position,1.); d=-m.z; gl_Position=projectionMatrix*m; }',
          fragmentShader: `varying vec2 q; varying float d; void main(){ gl_FragColor=vec4(vec3(.012,.012,.03),(1.-smoothstep(${w.air ? '.35' : '.8'},1.,length(q)))*${w.air ? (w.sun[3] ? '.5' : '.4') : '.86'}*(1.-smoothstep(160.,300.,d))); }`,
        }),
        N,
      );
      const s = this.u.sunD.value as Vector3,
        az = Math.atan2(-s.x, -s.z),
        st = w.air && !w.sun[3] ? 0.2 : Math.min(2.2, Math.hypot(s.x, s.z) / s.y);
      const list: [number, number, number][] = [];
      for (let i = 0; i < N; i++) {
        const near = i < N * 0.45,
          a = rnd() * 6.283,
          r = near ? 10 + Math.pow(rnd(), 1.1) * 75 : 40 + Math.sqrt(rnd()) * 560,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r;
        let sz = R.min + Math.pow(rnd(), near ? 5 : 3) * (R.max - R.min) * (near ? 0.75 : 1.5);
        const h = heightOf(w, x, z);
        if (w.id === 'titan' && h < -2.9) sz = 0.001;
        list.push([x, z, R.kind === 'slab' ? 0 : sz]);
        const fy = R.kind === 'slab' ? 0.09 + rnd() * 0.12 : 1;
        m1.compose(
          t1.set(x, h + sz * (R.kind === 'slab' ? 0.05 : 0.22), z),
          R.kind === 'slab'
            ? q1.setFromAxisAngle(t2.set(rnd() - 0.5, 9, rnd() - 0.5).normalize(), rnd() * 6.28)
            : q1.setFromAxisAngle(t2.set(rnd() * 0.5, 1, rnd() * 0.5).normalize(), rnd() * 6.28),
          t2.set(sz, sz * fy * (0.7 + rnd() * 0.5), sz * (0.7 + rnd() * 0.5)),
        );
        im.setMatrixAt(i, m1);
        const len = R.kind === 'slab' ? sz * 1.12 : sz * (0.9 + st * 0.5);
        m1.compose(
          t1.set(x + Math.sin(az) * (len - sz) * 0.9, h + 0.03, z + Math.cos(az) * (len - sz) * 0.9),
          q1.setFromAxisAngle(Y, az),
          t2.set(sz * (R.kind === 'slab' ? 1.2 : 0.95), 1, len),
        );
        sh.setMatrixAt(i, m1);
        if (i % 60 === 59) yield;
      }
      im.frustumCulled = sh.frustumCulled = false;
      this.stones = {
        list,
        meshes: [im, sh],
        was: [im, sh].map((m) => (m.instanceMatrix.array as Float32Array).slice()),
      };
      S.add(sh, im);
    }
    yield;
    if (w.props) {
      const K = new Kit();
      w.props(K);
      const m = K.mesh(ink);
      m.castShadow = m.receiveShadow = false;
      m.frustumCulled = false;
      if (!w.deck) m.position.y = heightOf(w, 32, 19);
      S.add(m);
    }
    // the flag you plant, on a pole with a bar along the top, because there is no wind on most of these
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 300;
    paintFlag(cv, save.flag);
    const tx = new CanvasTexture(cv);
    tx.colorSpace = NoColorSpace;
    tx.anisotropy = 4;
    this.redo = () => {
      paintFlag(cv, save.flag);
      tx.needsUpdate = true;
    };
    const K = new Kit();
    K.cyl(0, -0.6, 0, 0.1, 9.2, '#d9dde6', { seg: 8 });
    K.rod([0, 8.5, 0], [5.5, 8.5, 0], 0.07, '#d9dde6');
    K.ball(0, 8.7, 0, 0.2, 0.2, 0.2, '#e9b23c');
    const pole = K.mesh(ink);
    pole.castShadow = false;
    const cloth = new Mesh(
      new PlaneGeometry(5.3, 3.1, 24, 6).translate(2.72, 6.9, 0),
      new ShaderMaterial({
        side: DoubleSide,
        uniforms: { t: { value: tx }, uTime: U.uTime, sunC: this.u.sunC, shade: this.u.shade },
        vertexShader: `varying vec2 q; varying float s; uniform float uTime; void main(){ q=uv; vec3 p=position; float a=${w.air ? 'uTime*4.' : '1.7'}; float w=sin(q.x*9.-a+q.y)*.16*q.x+sin(q.x*17.-a*1.4)*.05; p.z+=w; s=cos(q.x*9.-a+q.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader:
          'varying vec2 q; varying float s; uniform sampler2D t; uniform vec3 sunC,shade; void main(){ vec2 p=gl_FrontFacing?q:vec2(1.-q.x,q.y); vec3 c=pow(texture2D(t,p).rgb,vec3(2.2)); gl_FragColor=vec4(c*mix(mix(shade,sunC,.72),sunC,smoothstep(-.5,.5,s)),.9); }',
      }),
    );
    cloth.frustumCulled = false;
    this.flag.add(pole, cloth);
    const fx = -4,
      fz = 16;
    this.flag.position.set(fx, w.deck ? DECK : heightOf(w, fx, fz), fz);
    this.flag.rotation.y = 0.25 + Math.PI;
    this.flag.visible = this.flagT > 0;
    S.add(this.flag);
    if (w.id === 'io') {
      const P = new Mesh(
        new PlaneGeometry(1500, 900),
        new ShaderMaterial({
          ...GLOW,
          uniforms: { nz: nz(), uTime: U.uTime },
          vertexShader:
            'varying vec2 q; void main(){ q=position.xy/vec2(750.,450.); vec4 m=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); m.xy+=position.xy; gl_Position=projectionMatrix*m; }',
          fragmentShader: `varying vec2 q; uniform float uTime; ${LIB} void main(){ float x=q.x,y=q.y+1.; float h=1.65*(1.-x*x*1.25); float sh=smoothstep(.55,.0,abs(y-h))*smoothstep(0.,.45,h)*smoothstep(-.05,.2,y)*.6; float jet=exp(-abs(x)*22./(.4+y))*smoothstep(1.75,.3,y); float s=.55+.6*vn2(vec2(x*9.,y*5.-uTime*.5)); gl_FragColor=vec4(vec3(.52,.60,.86)*(sh*.30+jet*.34)*s*smoothstep(1.,.75,abs(x)),0.); }`,
        }),
      );
      P.position.set(900, 520, 1750);
      P.frustumCulled = false;
      P.renderOrder = 3;
      S.add(P);
    }
  }

  /** Come in high from behind the landing place. */
  enter(s: Sim) {
    this.finish();
    this.t = 0;
    this.down = this.left = false;
    this.auto = true;
    this.speed = 92;
    this.turn = this.pit = 0;
    this.up0 = 0;
    s.pos.set(-40, (this.w.deck ? DECK : this.height(0, 0)) + 175, -560);
    s.yaw = Math.atan2(40, 560);
    s.pitch = -0.2;
    s.bank = 0;
    s.rollT = 0;
    s.ground = false;
    s.boost = 0;
    s.speed = 60;
    s.auto = null;
  }
  private board: Mesh | null = null;
  /** Notes from visitors, on small boards near the landing place. */
  post(notes: { text: string; name: string }[]) {
    const old = this.board;
    if (old) {
      this.scene.remove(old);
      old.geometry.dispose();
      const m = old.material as ShaderMaterial;
      (m.uniforms.t.value as Texture).dispose();
      m.dispose();
      this.board = null;
    }
    const list = notes.slice(0, 6),
      W = 512,
      H = 288,
      y0 = (x: number, z: number) => (this.w.deck ? DECK : this.level(x, z));
    if (!list.length) return;
    const cv = document.createElement('canvas');
    cv.width = W * 2;
    cv.height = H * 3;
    const c = cv.getContext('2d')!,
      P: number[] = [],
      Q: number[] = [];
    list.forEach((n, i) => {
      const x = (i % 2) * W,
        y = Math.floor(i / 2) * H,
        words = n.text.split(' '),
        lines: string[] = [];
      c.fillStyle = '#f8eed6';
      c.fillRect(x, y, W, H);
      c.fillStyle = '#c43d1c';
      c.fillRect(x, y, W, 14);
      let size = 46;
      for (; size >= 26; size -= 4) {
        c.font = `700 ${size}px Zen, sans-serif`;
        lines.length = 0;
        let l = '';
        for (const q of words) {
          const t = l ? `${l} ${q}` : q;
          if (l && c.measureText(t).width > W - 56) {
            lines.push(l);
            l = q;
          } else l = t;
        }
        lines.push(l);
        if (lines.length * size * 1.22 < H - 84) break;
      }
      c.fillStyle = '#1b2145';
      c.textBaseline = 'top';
      lines.forEach((l, j) => c.fillText(l, x + 28, y + 34 + j * size * 1.22, W - 56));
      c.fillStyle = '#4d5170';
      c.font = '700 25px Zen, sans-serif';
      c.fillText(n.name || 'Somebody passing', x + 28, y + H - 42, W - 56);
      // a board on two legs, turned towards where the camera stands
      const [bx, bz] = (
          this.w.deck
            ? [
                [-12, 19],
                [12, 18],
                [0, 22],
                [-20, 9],
                [20, 8],
                [-21, 0],
              ]
            : [
                [-12, 21],
                [17, 15],
                [-4, 48],
                [-23, 22],
                [34, 12],
                [30, 40],
              ]
        )[i],
        b = y0(bx, bz),
        a = Math.atan2(-11 - bx, -24 - bz),
        put = (u: number, v: number, s: number, t: number, f: number) => {
          P.push(bx + Math.cos(a) * u + Math.sin(a) * f, b + v, bz - Math.sin(a) * u + Math.cos(a) * f);
          Q.push(s, t);
        },
        quad = (u0: number, v0: number, u1: number, v1: number, s0: number, t0: number, s1: number, t1: number, f: number) => {
          put(u0, v0, s0, t0, f);
          put(u1, v0, s1, t0, f);
          put(u1, v1, s1, t1, f);
          put(u0, v0, s0, t0, f);
          put(u1, v1, s1, t1, f);
          put(u0, v1, s0, t1, f);
        },
        U0 = x / cv.width,
        V1 = 1 - y / cv.height;
      quad(-2.9, 1.7, 2.9, 4.96, U0, V1 - 1 / 3, U0 + 0.5, V1, 0.12);
      for (const s of [-2.3, 2.1]) quad(s, -0.8, s + 0.22, 1.8, -1, -1, -1, -1, 0);
    });
    const tx = new CanvasTexture(cv),
      g = new BufferGeometry();
    tx.colorSpace = NoColorSpace;
    tx.anisotropy = 4;
    g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(Q), 2));
    this.board = new Mesh(
      g,
      new ShaderMaterial({
        side: DoubleSide,
        uniforms: { t: { value: tx }, sunC: this.u.sunC, shade: this.u.shade },
        vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec2 q; uniform sampler2D t; uniform vec3 sunC,shade; void main(){ vec3 c=q.x<0.?vec3(.16,.11,.08):gl_FrontFacing?pow(texture2D(t,q).rgb,vec3(2.2)):vec3(.35,.24,.16); gl_FragColor=vec4(c*mix(shade,sunC,.85),q.x<0.?.3:.9); }',
      }),
    );
    this.board.frustumCulled = false;
    this.scene.add(this.board);
  }
  /** Print the flag again after somebody changes theirs. */
  redo = () => {};
  plant() {
    if (this.flagT < 0) {
      this.flagT = 0;
      this.flag.visible = true;
      this.flag.scale.y = 0.01;
      return true;
    }
    return false;
  }
  land() {
    if (!this.down) this.auto = true;
  }

  /** Returns 'down' on touchdown, 'up' on lift-off, 'out' once you have climbed away, 'soft' when clouds push back. */
  step(dt: number, c: Controls, s: Sim): '' | 'down' | 'up' | 'out' | 'soft' {
    this.t += dt;
    const P = s.pos,
      W = this.w;
    let ev: '' | 'down' | 'up' | 'out' | 'soft' = '';
    if (this.parent) this.parent.position.setY(this.parent.position.y);
    if (this.flagT >= 0 && this.flagT < 9) {
      this.flagT += dt;
      this.flag.scale.y = 1 - Math.exp(-this.flagT * 5) * Math.cos(this.flagT * 11);
    }
    const bolt = this.u.bolt as { value: number };
    bolt.value = Math.max(0, bolt.value - dt * 5);
    if (W.id === 'jupiter' && Math.random() < dt * 0.35) bolt.value = 1;
    const h = this.height(P.x, P.z),
      alt = P.y - h,
      touch = Math.abs(c.turn) > 0.3 || Math.abs(c.pitch) > 0.3 || c.power > 0;
    if (!touch) this.held = false;
    if (this.down) {
      s.speed = lerp(s.speed, 0, damp(6, dt));
      s.pitch = lerp(s.pitch, 0, damp(6, dt));
      s.bank = lerp(s.bank, 0, damp(6, dt));
      P.y = lerp(P.y, h, damp(12, dt));
      s.throttle = lerp(s.throttle, 0, damp(4, dt));
      if (c.pitch > 0.3 && !this.held) {
        this.down = false;
        this.auto = false;
        this.lift = 1.5;
        this.speed = 0;
        this.held = true;
        ev = 'up';
      }
    } else {
      if (this.auto && touch && this.t > 1.2) this.auto = false;
      let turn = c.turn,
        pit = c.pitch,
        want = c.power > 0 ? 118 : 54;
      if (c.set != null) want = 30 + c.set * 90;
      s.boost = lerp(s.boost, c.power > 0 ? 1 : 0, damp(4, dt));
      if (c.roll && !s.rollT && !this.auto) {
        s.rollT = 1e-4;
        s.rollDir = c.roll;
      }
      if (s.rollT) {
        s.rollT += dt / 0.85;
        if (s.rollT >= 1) s.rollT = 0;
      }
      const D = Math.hypot(P.x, P.z);
      let sink = 0;
      if (this.auto) {
        const ya = Math.atan2(-P.x, -P.z),
          goal = (W.deck ? DECK : this.height(0, 0)) + D * 0.3 + (D > 9 ? 3 : 0);
        turn = D > 12 ? clamp(-wrap(ya - s.yaw) * 2.6, -1, 1) : 0;
        pit = 0;
        want = clamp(D * 0.62, D > 5 ? 9 : 0, 105);
        s.pitch = lerp(s.pitch, D > 60 ? clamp((goal - P.y) * 0.02 - 0.12, -0.5, 0.3) : 0.02, damp(3, dt));
        P.y = lerp(P.y, Math.max(goal, h + (D > 9 ? 3 : 0)), damp(D > 60 ? 1.1 : 2.4, dt));
        if (D < 9) {
          P.x = lerp(P.x, 0, damp(2, dt));
          P.z = lerp(P.z, 0, damp(2, dt));
          sink = 5;
        }
      } else if (c.brake && (!W.deck || D < 60)) {
        want = 0;
        if (this.speed < 14) sink = clamp(alt * 0.9, 3.5, 22);
        pit = clamp(-s.pitch * 3, -1, 1);
      }
      if (this.lift > 0) {
        this.lift -= dt;
        P.y += (1.5 - this.lift) * 13 * dt;
        want = 20;
        pit = 0;
      }
      this.turn = lerp(this.turn, turn, damp(6, dt));
      this.pit = lerp(this.pit, pit, damp(5, dt));
      s.bank = lerp(s.bank, -this.turn * 0.9, damp(4, dt));
      s.yaw += Math.sin(s.bank) * dt * 1.25;
      if (!this.auto) {
        s.pitch = clamp(s.pitch + this.pit * dt * 1.15, -1, 1.2);
        if (Math.abs(pit) < 0.1) s.pitch = lerp(s.pitch, alt < 34 ? 0.16 : 0, damp(alt < 34 ? 2.4 : 0.8, dt));
      }
      this.speed = lerp(this.speed, want, damp(want < this.speed ? 1.9 : 1.3, dt));
      s.forward(t1).multiplyScalar(this.speed * dt);
      if (this.auto) t1.y = 0;
      P.add(t1);
      P.y -= sink * dt;
      s.speed = 18 + this.speed * 0.5;
      s.throttle = clamp(0.25 + this.speed / 150);
      const R = Math.hypot(P.x, P.z),
        top = 330;
      this.edge = Math.max(0, this.edge - dt);
      if (R > 720) {
        const a = Math.atan2(-P.x, -P.z);
        s.yaw += clamp(wrap(a - s.yaw), -1, 1) * dt * 2.2;
        this.edge = 1;
        if (R > 800) {
          P.x *= 800 / R;
          P.z *= 800 / R;
        }
      }
      const h2 = this.height(P.x, P.z);
      if (P.y <= h2 + 0.05 && this.lift <= 0) {
        if (W.deck && R > 27) {
          P.y = h2 + 0.1;
          s.pitch = Math.max(s.pitch, 0.35);
          if (this.up0 <= 0) {
            ev = 'soft';
            this.up0 = 3;
          }
        } else {
          P.y = h2;
          this.down = true;
          this.auto = false;
          this.held = Math.abs(c.pitch) > 0.3;
          ev = 'down';
        }
      } else if (P.y < h2) P.y = h2;
      this.up0 -= dt;
      if (P.y - Math.max(0, h2) > top && !this.auto) {
        this.left = true;
        ev = 'out';
      }
    }
    this.u.kind.value = 0;
    (this.u.ship.value as Vector4).set(
      P.x,
      P.z,
      s.yaw,
      Math.max(0, P.y - (W.deck && Math.hypot(P.x, P.z) < 27 ? DECK : heightOf(W, P.x, P.z))),
    );
    s.ground = false;
    s.vy = 0;
    return ev;
  }
  /** Where to stand for the photograph. */
  frame(P: Vector3, portrait: boolean) {
    const k = portrait ? 1.75 : 1;
    this.shot.cam.set(P.x - 11 * k, P.y + 5.6 * (portrait ? 1.25 : 1), P.z - 24 * k);
    this.shot.cam.y = Math.max(this.shot.cam.y, this.height(this.shot.cam.x, this.shot.cam.z) + 2.4);
    this.shot.look.set(P.x + (portrait ? 0 : 5), P.y + (portrait ? 5 : 7.4), P.z + 8);
    return this.shot;
  }
  /** Give everything back to the graphics card. What is borrowed from space (stars, planet maps, the ink material) stays. */
  dispose() {
    this.scene.traverse((o) => {
      const m = o as Mesh;
      if (m.geometry && !this.lent.has(m.geometry)) m.geometry.dispose();
      if (o instanceof InstancedMesh) o.dispose();
      const a = m.material as ShaderMaterial | undefined;
      if (!a || (a as Material) === this.ink) return;
      for (const u of Object.values(a.uniforms ?? {}))
        if (u.value instanceof CanvasTexture && !this.lent.has(u.value)) u.value.dispose();
      a.dispose();
    });
    this.scene.traverse((o) => {
      if (o instanceof DirectionalLight || o instanceof AmbientLight) o.dispose();
    });
  }
  private lent = new Set<unknown>();
}
const c3 = (h: string) => {
  const c = new Color(h);
  return `${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)}`;
};
