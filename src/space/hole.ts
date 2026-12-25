import {
  AmbientLight,
  BackSide,
  DirectionalLight,
  CanvasTexture,
  DoubleSide,
  CylinderGeometry,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  type Texture,
} from 'three';
import { products, projects } from '../content';
import { clamp, damp, lerp } from '../core/math';
import type { Controls, Sim } from '../flight/sim';
import { printUrl } from '../ui/sections';
import { NOISE } from '../world/fx';
import { keepAlpha } from '../world/nature';
import { U } from '../world/time';

/**
 * A black hole that really bends light. For every pixel a ray is followed through curved space (the Schwarzschild
 * equation), so the far side of the glowing disc shows up over the top and under the bottom by itself, as in the film.
 */
export const RS = 62,
  HOLE = new Vector3(-1700, 2150, 4100);
export function blackHole(sky: Texture, small: boolean) {
  const n = new Vector3(0.16, 1, 0.1).normalize(),
    toSun = HOLE.clone().normalize();
  n.addScaledVector(toSun, -n.dot(toSun)).normalize().addScaledVector(toSun, -0.17).normalize();
  const m = new Mesh(
    new SphereGeometry(RS * 13, 32, 20),
    new ShaderMaterial({
      ...keepAlpha,
      side: BackSide,
      uniforms: { C: { value: HOLE }, n: { value: n }, sky: { value: sky }, uTime: U.uTime },
      vertexShader: `varying vec3 W; void main(){ W=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
      fragmentShader: `varying vec3 W; uniform vec3 C,n; uniform sampler2D sky; uniform float uTime; ${NOISE}
      vec3 heaven(vec3 d){ vec2 u=vec2(.5+atan(-d.z,d.x)/6.28318,.5+asin(clamp(d.y,-1.,1.))/3.14159); vec3 c=textureLod(sky,u,0.).rgb; c*=c; vec3 q=d*85.,i=floor(q); float h=h1(i); vec3 o=fract(q)-.5-(vec3(h1(i+3.),h1(i+7.),h1(i+11.))-.5)*.5; float s=step(.972,h)*smoothstep(.13,.0,length(o)); return c+vec3(.85,.90,1.)*s*(.5+h1(i+19.)); }
      vec4 disc(vec3 q,float r,vec3 v){ vec3 e=normalize(cross(n,vec3(.3,.1,1.))),f=cross(n,e); float a=atan(dot(q,f),dot(q,e)); float w=a+uTime*2.2/pow(r,1.5)*3.; vec3 s=vec3(cos(w)*r*.55,sin(w)*r*.55,r*4.6); float t=fb(s)*.65+n3(vec3(cos(w)*2.,sin(w)*2.,r*13.))*.35; float x=(r-2.6)/5.6; float al=smoothstep(0.,.05,x)*(1.-smoothstep(.45,1.,x))*(.45+.9*t); vec3 c=mix(vec3(1.,.90,.72),vec3(1.,.56,.22),smoothstep(.0,.42,x)); c=mix(c,vec3(.72,.20,.06),smoothstep(.4,1.,x)); float dop=1.+.32*dot(normalize(cross(n,q)),-v); return vec4(c*(.55+1.5*t*t)*mix(2.1,.65,smoothstep(0.,.8,x))*dop,clamp(al*1.25,0.,1.)); }
      void main(){ vec3 d=normalize(W-cameraPosition),p=(cameraPosition-C)/${RS.toFixed(1)}; float b=dot(p,d),k=b*b-dot(p,p)+169.; if(k<0.) discard; p+=d*max(0.,-b-sqrt(k)); vec3 v=d,h=cross(p,v); float h2=dot(h,h),imp=sqrt(h2); vec3 col=vec3(0.); float tr=1.; bool in_=false;
        for(int i=0;i<${small ? 62 : 104};i++){ float r=length(p); if(r<1.02){ in_=true; break; } if(r>13.2&&dot(p,v)>0.) break; float st=clamp((r-.6)*.13,.035,1.3); vec3 v2=v-1.5*h2*p/pow(r,5.)*st,p2=p+v2*st; float y=dot(p,n),z=dot(p2,n); if(y*z<0.&&tr>.02){ vec3 q=mix(p,p2,y/(y-z)); float rr=length(q); if(rr>2.6&&rr<8.2){ vec4 c=disc(q,rr,normalize(v2)); col+=c.rgb*c.a*tr; tr*=1.-c.a; } } p=p2; v=v2; }
        float edge=1.-smoothstep(8.8,12.6,imp); if(!in_) col+=heaven(normalize(v))*tr; float a=in_?1.:max(edge,1.-tr); gl_FragColor=vec4(col,a); }`,
    }),
  );
  m.position.copy(HOLE);
  m.renderOrder = -6;
  m.frustumCulled = false;
  return m;
}

/** Inside: a throat of light, and the work hanging in it. Steer to look closer. You always come out. */
export class Tunnel {
  scene = new Scene();
  t = 0;
  private wall: ShaderMaterial;
  private boards: { m: Mesh; x: number; y: number; z: number }[] = [];
  private len = 0;
  private vx = 0;
  private vy = 0;
  constructor() {
    const sun = new DirectionalLight(0xffffff, Math.PI);
    sun.position.set(20, 60, -30);
    this.scene.add(sun, sun.target, new AmbientLight(0, 0));
    this.wall = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { uTime: U.uTime, z: { value: 0 } },
      vertexShader: `varying vec3 P; void main(){ P=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 P; uniform float uTime,z; ${NOISE} void main(){ float a=atan(P.y,P.x),l=P.z+z; vec2 c=vec2(cos(a+l*.0035),sin(a+l*.0035)); float s=n3(vec3(c*9.,l*.012-uTime*.5)),f=n3(vec3(c*34.,l*.006-uTime*.9)); float g=smoothstep(.50,.92,s*.55+f*.55); float ring=pow(.5+.5*sin(l*.052-uTime*2.),24.); float far=smoothstep(60.,560.,P.z); vec3 k=mix(vec3(.05,.06,.17),vec3(1.,.52,.18),g*.62)+vec3(1.,.80,.50)*pow(g,3.)*.8+vec3(.30,.42,.95)*ring*.22; k=mix(k,vec3(1.,.86,.62),far*far); gl_FragColor=vec4(k*.9,0.); }`,
    });
    const c = new Mesh(new CylinderGeometry(46, 46, 900, 48, 1, true).rotateX(Math.PI / 2), this.wall);
    c.frustumCulled = false;
    this.scene.add(c);
    this.cyl = c;
    const list = [...projects.slice(0, 6), ...products.slice(0, 2)].map((x) => x.name),
      L = new TextureLoader();
    list.forEach((name, i) => {
      const a = i * 2.2 + 0.5,
        x = Math.cos(a) * 17,
        y = Math.sin(a) * 9 + 3,
        z = 170 + i * 88,
        cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 72;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#f8eed6';
      g.fillRect(0, 0, 512, 72);
      g.fillStyle = '#1b2145';
      g.font = '44px "Dela Gothic One"';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, 256, 38, 480);
      const label = new CanvasTexture(cv);
      label.colorSpace = NoColorSpace;
      const u = { t: { value: null as Texture | null }, l: { value: label }, on: { value: 0 } };
      L.load(printUrl(name), (t) => {
        t.colorSpace = NoColorSpace;
        t.anisotropy = 4;
        u.t.value = t;
        u.on.value = 1;
      });
      const m = new Mesh(
        new PlaneGeometry(20, 18.4),
        new ShaderMaterial({
          side: DoubleSide,
          uniforms: u,
          vertexShader: `varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
          fragmentShader: `varying vec2 q; uniform sampler2D t,l; uniform float on; void main(){ vec2 p=vec2(1.-q.x,q.y); if(!gl_FrontFacing) p.x=q.x; p.x=gl_FrontFacing?q.x:1.-q.x; vec3 c=vec3(.973,.933,.839); vec2 a=(p-vec2(.03,.15))/vec2(.94,.82); if(a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.) c=mix(vec3(.9,.86,.74),texture2D(t,a).rgb,on); vec2 b=(p-vec2(.1,.02))/vec2(.8,.12); if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.) c=texture2D(l,b).rgb; gl_FragColor=vec4(pow(c,vec3(2.2)),.93); }`,
        }),
      );
      m.position.set(x, y, z);
      this.scene.add(m);
      this.boards.push({ m, x, y, z });
    });
    this.len = 170 + list.length * 88 + 120;
  }
  private cyl!: Mesh;
  enter(s: Sim) {
    this.t = 0;
    this.vx = this.vy = 0;
    s.pos.set(0, 0, 0);
    s.yaw = s.pitch = s.bank = 0;
  }
  /** True once you are through. */
  step(dt: number, c: Controls, s: Sim) {
    this.t += dt;
    const v = lerp(52, 66, clamp(this.t / 3)) * (c.brake ? 0.55 : 1) * (c.power > 0 ? 1.5 : 1);
    this.vx = lerp(this.vx, -c.turn * 20, damp(4, dt));
    this.vy = lerp(this.vy, c.pitch * 16, damp(4, dt));
    const P = s.pos;
    P.x = clamp(P.x + this.vx * dt, -26, 26);
    P.y = clamp(P.y + this.vy * dt, -18, 18);
    P.z += v * dt;
    s.bank = lerp(s.bank, -c.turn * 0.6, damp(4, dt));
    s.yaw = this.vx * 0.012;
    s.pitch = this.vy * 0.012;
    s.speed = 52;
    this.cyl.position.z = P.z + 240;
    this.wall.uniforms.z.value = P.z;
    for (const b of this.boards) {
      const d = b.z - P.z;
      b.m.rotation.y = Math.PI + clamp(b.x / 60, -0.35, 0.35);
      b.m.position.y = b.y + Math.sin(this.t * 0.9 + b.z) * 0.5;
      b.m.visible = d > -40 && d < 420;
    }
    return P.z > this.len;
  }
}
