import {
  Color,
  DepthTexture,
  HalfFloatType,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { U } from './time';

/** Scene -> colour + part id + depth -> one pass that inks the key block, lays paper grain and grades. */
export class Post {
  rt: WebGLRenderTarget;
  mat: ShaderMaterial;
  scene = new Scene();
  cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  constructor(
    private r: WebGLRenderer,
    samples: number,
  ) {
    this.rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples });
    this.rt.depthTexture = new DepthTexture(4, 4, UnsignedIntType);
    this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = NearestFilter;
    this.mat = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        t: { value: this.rt.texture },
        z: { value: this.rt.depthTexture },
        px: { value: new Vector2() },
        near: { value: 0.5 },
        far: { value: 4000 },
        w: { value: 1 },
        ink: { value: new Color('#1b2145') },
        uTime: U.uTime,
        uNight: U.uNight,
        speed: { value: 0 },
        fade: { value: 0.82 },
        dpr: { value: 1 },
        glass: { value: 0 },
        warp: { value: 0 },
        dim: { value: 0 },
      },
      vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 v; uniform sampler2D t,z; uniform vec2 px; uniform float near,far,w,uTime,uNight,speed,dpr,fade,glass,warp,dim; uniform vec3 ink;
        float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        /* 1/depth is linear across a flat face, so its second difference only fires on real creases and silhouettes */
        float iz(vec2 u){ float d=texture2D(z,u).r; return (far-d*(far-near))/(near*far); }
        /* raindrops on the glass, near the rim only: they bend the picture, swell, then slide away */
        vec3 lens(vec2 p){ if(glass<.02) return vec3(0.); vec3 o=vec3(0.); float as=px.y/px.x; for(int j=0;j<2;j++){ float sc=j==0?6.:11.; vec2 g=p*vec2(as,1.)*sc+float(j)*5.3; vec2 i=floor(g); float r=h(i+.5); float T=uTime*(.10+r*.12)+r*7.; float ph=fract(T),cy=floor(T); if(h(i+cy*1.3+2.)>.42*glass) continue; vec2 c=vec2(.5)+(vec2(h(i+cy),h(i+cy+4.))-.5)*.4; c.y+=.16-ph*ph*.42; float R=(.07+.09*h(i+cy+9.))*smoothstep(0.,.06,ph)*(1.-smoothstep(.75,1.,ph)); vec2 e=(fract(g)-c)*vec2(1.,.86); float d=length(e); float m=1.-smoothstep(R*.82,R,d); float rim=smoothstep(.34,.62,length((p-.5)*vec2(1.25,1.05))); o.xy+=-e/max(R,.01)*m*rim*.028/vec2(as,1.); o.z=max(o.z,(1.-smoothstep(R*.16,R*.26,length(e-vec2(-R*.34,R*.36))))*m*rim+(m-(1.-smoothstep(R*.66,R*.8,d)))*rim*.28); } return o*vec3(vec2(1.),glass); }
        void main(){
          vec3 dr=lens(v); vec2 vv=v+dr.xy; vec2 s=vv/px/dpr; /* css pixels */
          vec2 wob=(vec2(n(s*.09),n(s*.09+40.))-.5)*1.5*px*dpr; vec2 u=vv+wob*.6;
          float c=iz(u); float D=1./max(c,1e-5);
          float th=mix(.62,1.05,n(s*.03+9.))*w*dpr; vec2 o=px*th;
          float a=iz(u+vec2(o.x,0.)),b=iz(u-vec2(o.x,0.)),e=iz(u+vec2(0.,o.y)),f=iz(u-vec2(0.,o.y));
          float lap=(abs(a+b-2.*c)+abs(e+f-2.*c))/max(max(max(a,b),max(e,f)),c);
          float ea=smoothstep(.035,.10,lap);
          vec4 col=texture2D(t,vv);
          /* a jump: the picture itself is dragged out from the middle */
          if(warp>.01){ vec2 c=vv-.5; float R=dot(c,c)*4.; float j=h(v*917.3+fract(uTime)); vec3 sm=vec3(0.); float ws=0.; for(int i=0;i<12;i++){ float q=(float(i)+j)/12.; float g=1.-q*.75; sm+=texture2D(t,.5+c*(1.-q*warp*(.22+.5*min(R,1.)))).rgb*g; ws+=g; } col.rgb=mix(col.rgb,sm/ws,smoothstep(.0,.2,warp)); }
          float id=texture2D(t,u).a;
          float i1=texture2D(t,u+vec2(o.x,0.)).a,i2=texture2D(t,u-vec2(o.x,0.)).a,i3=texture2D(t,u+vec2(0.,o.y)).a,i4=texture2D(t,u-vec2(0.,o.y)).a;
          float di=max(abs(i1-i2),abs(i3-i4)); float eb=smoothstep(.025,.06,di)*(1.-smoothstep(120.,420.,D));
          float mx=max(max(i1,i2),max(max(i3,i4),id));
          if(mx<.03) ea=0.;
          if(min(min(i1,i2),min(min(i3,i4),id))>.975) ea=0.; /* foam, cloud and blossom read as one soft mass */
          float nearD=1./max(max(max(a,b),max(e,f)),c);
          float k=max(ea,eb*.8)*(1.-smoothstep(260.,1500.,nearD)*fade)*(1.-smoothstep(.05,.45,warp));
          vec3 q=col.rgb;
          /* a whisper of misregistration between colour blocks and key block */
          q=mix(q,ink*(1.+uNight*.15),clamp(k,0.,1.)*.86);
          float pap=n(s*.55)*.5+n(s*1.7)*.3+n(vec2(s.x*.05,s.y*1.1))*.5; q*=1.+(pap-.62)*.075;
          q=mix(q,q*vec3(1.02,.985,.93),.6);
          vec2 y=v-.5; q*=1.-dot(y,y)*.28;
          /* speed: carved white strokes at the rim */
          float an=atan(y.y,y.x); float rad=length(y*vec2(1.25,1.)); float st=step(.80,h(vec2(floor(an*46.),floor(uTime*14.))))*smoothstep(.40,.66,rad+h(vec2(floor(an*46.),3.))*.12); q=mix(q,vec3(1.,.96,.86),st*speed*.5);
          q=mix(q,vec3(.92,.97,1.),dr.z*.75); q*=1.-dim;
          gl_FragColor=vec4(pow(max(q,0.),vec3(1./2.2)),1.);
        }`,
    });
    this.scene.add(new Mesh(new PlaneGeometry(2, 2), this.mat));
  }
  size(w: number, h: number, dpr: number) {
    const W = Math.floor(w * dpr),
      H = Math.floor(h * dpr);
    this.rt.setSize(W, H);
    this.mat.uniforms.px.value.set(1 / W, 1 / H);
    this.mat.uniforms.dpr.value = dpr;
  }
  /** Prepare a scene's shaders without holding up the page. They have to be made for this target, or they are made twice. */
  async warm(scene: Scene, cam: PerspectiveCamera) {
    this.r.setRenderTarget(this.rt);
    const ready = this.r.compileAsync(scene, cam);
    this.r.setRenderTarget(null);
    await Promise.all([ready, this.r.compileAsync(this.scene, this.cam)]);
  }
  render(scene: Scene, cam: PerspectiveCamera) {
    this.mat.uniforms.near.value = cam.near;
    this.mat.uniforms.far.value = cam.far;
    this.r.setRenderTarget(this.rt);
    this.r.clear();
    this.r.render(scene, cam);
    this.r.setRenderTarget(null);
    this.r.render(this.scene, this.cam as Camera);
  }
}
