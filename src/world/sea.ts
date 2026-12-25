import { BackSide, BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, SphereGeometry, Vector4, type Texture } from 'three';
import { WAVE } from './nature';
import { MAP } from './terrain';
import { SKY_GLSL, U } from './time';

export function makeSea(depth: Texture) {
  // rings that get coarser with distance; the mesh follows the camera
  const pos: number[] = [],
    ind: number[] = [],
    rings = 90,
    seg = 120;
  for (let r = 0; r <= rings; r++) {
    const R = 3200 * Math.pow(r / rings, 2.6);
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * R, 0, Math.sin(a) * R);
    }
  }
  for (let r = 0; r < rings; r++)
    for (let s = 0; s < seg; s++) {
      const a = r * seg + s,
        b = r * seg + ((s + 1) % seg),
        c = a + seg,
        d = b + seg;
      ind.push(a, b, c, b, d, c);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(ind);
  const m = new ShaderMaterial({
    uniforms: { ...U, uDepth: { value: depth }, uWave: { value: new Vector4(WAVE.x, WAVE.z, WAVE.len / 2, 0) } },
    vertexShader: /* glsl */ `varying vec3 vW; uniform float uTime;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); float d=length(w.xz-cameraPosition.xz); float k=exp(-d*.006);
      w.y+=(sin(w.x*.07+uTime*.9)+sin(w.z*.09-uTime*.7+w.x*.03))*.32*k-.05; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `varying vec3 vW; uniform sampler2D uDepth; uniform vec3 uSeaDeep,uSeaShallow,uFoam,uPlane; uniform vec4 uFoams[6]; uniform vec4 uWave; ${SKY_GLSL}
      float line(float x,float w){ float a=abs(fract(x)-.5); float fw=fwidth(x); return 1.-smoothstep(w,w+fw*1.2,a); }
      void main(){
        vec2 p=vW.xz; vec3 v=vW-cameraPosition; float d=length(v); vec3 dir=v/d; float t=uTime;
        vec2 uv=(p-vec2(${MAP.cx}.,${MAP.cz}.))/${MAP.size}.+.5;
        float h=texture2D(uDepth,clamp(uv,0.,1.)).r; float sh=clamp(-h/17.,0.,1.);
        float n=fb(p*.018+t*.012);
        /* two pulls of the brush: deep Prussian blue wiped toward the shore */
        vec3 c=mix(uSeaShallow,uSeaDeep,smoothstep(.12,.85,sh+(n-.5)*.22));
        float tone=smoothstep(.52,.54,fb(p*vec2(.012,.03)+vec2(t*.02,-t*.015)));
        c=mix(c,c*.86,tone*smoothstep(.3,.8,sh));
        float fade=exp(-d*.0042);
        /* long carved wave lines, broken like a gouge lifting off the block */
        float wob=sin(p.x*.045+t*.35)*1.1+sin(p.x*.021-t*.2+p.y*.01)*2.2+(vn(p*.06)-.5)*3.;
        float wl=line((p.y+wob)*.085,.035)*smoothstep(.54,.62,vn(vec2(p.x*.022+floor((p.y+wob)*.085+.5)*7.3,floor((p.y+wob)*.085+.5)+t*.05)));
        c=mix(c,mix(c,uFoam,.62),wl*fade*smoothstep(.35,.7,sh));
        /* coast: a solid foam lip, then rings that travel outward and thin out */
        float jag=(vn(p*.22+t*.25)-.5)*.055+(vn(p*.7)-.5)*.018;
        float s=sh+jag;
        float lip=1.-smoothstep(.05,.062,s);
        float ring=0.; for(int i=0;i<3;i++){ float ph=fract(t*.055+float(i)/3.); float at=.07+ph*.40; float w=.013*(1.-ph)+.002; ring=max(ring,(1.-smoothstep(w,w+.006,abs(s-at)))*step(.34+ph*.35,vn(p*.075+float(i)*9.))); }
        c=mix(c,uFoam,max(lip,ring*.9)*mix(.55,1.,exp(-d*.002)));
        for(int i=0;i<6;i++){ vec4 f=uFoams[i]; if(f.w<.01) continue; vec2 e=p-f.xy; float a=atan(e.x,e.y); float r=length(e)/f.z+(vn(vec2(a*3.+float(i),t*.6))-.5)*.28+(vn(p*.45+t)-.5)*.1; float k=1.-smoothstep(1.,1.04,r); for(int j=0;j<2;j++){ float ph=fract(t*.22+float(j)*.5); k=max(k,(1.-smoothstep(.05*(1.-ph),.05*(1.-ph)+.02,abs(r-1.1-ph*.9)))*step(.3+ph*.4,vn(vec2(a*5.,float(j)*7.)))); } c=mix(c,uFoam,k*f.w); }
        { vec2 e=p-uWave.xy; float z=clamp(e.y/uWave.z,-1.,1.); float hw=mix(20.,50.,smoothstep(-1.,.2,z)); float r=length(vec2(e.x/hw,max(0.,abs(e.y)-uWave.z*.93)/16.))+(vn(p*.12+t*.4)-.5)*.34+(vn(p*.5-t*.5)-.5)*.14; float k=1.-smoothstep(1.,1.03,r); k=max(k,(1.-smoothstep(.025,.04,abs(r-1.22-fract(t*.12)*.3)))*step(.45,vn(p*.09))); c=mix(c,uFoam,k); }
        /* sun path: horizontal dashes, not a blurry reflection */
        vec3 r=reflect(dir,vec3(0.,1.,0.)); float g=pow(max(0.,dot(normalize(vec3(r.x,r.y*.55,r.z)),normalize(vec3(uSunDir.x,uSunDir.y*.4,uSunDir.z)))),70.);
        float dash=step(1.-g*.75,vn(vec2(p.x*.05+t*.2,p.y*.05)*vec2(1.,1.)+vn(p*.35+t*.4)*1.4));
        c=mix(c,mix(uSunCol,uFoam,.45),dash*.85);
        /* the plane's shadow */
        vec2 q=p-(uPlane.xz-uSunDir.xz/max(uSunDir.y,.3)*uPlane.y); float hh=clamp(1.-uPlane.y/70.,0.,1.);
        c=mix(c,c*uShade,(1.-smoothstep(2.6,3.4,length(q)))*hh*.8);
        if(uRain*(1.-uSnow)>.02&&d<90.) c=mix(c,uFoam,rings(p,t)*.75*uRain*(1.-uSnow)*smoothstep(90.,30.,d));
        c*=mix(vec3(1.),uLight,.45);
        float fr=pow(1.-max(0.,-dir.y),5.)*.55; c=mix(c,bokashi(max(0.,r.y)*.7),fr*.6);
        c=mix(c,fogCol(dir),fogAmt(d));
        gl_FragColor=vec4(c,0.);
      }`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

export function makeSky() {
  const m = new ShaderMaterial({
    uniforms: U,
    side: BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: /* glsl */ `varying vec3 vD; ${SKY_GLSL}
      float strip(vec3 d,float y,float th,float seed){ /* suyari-gasumi: flat mist bars with round ends */
        float a=atan(d.x,-d.z)+uTime*.0015; float n=.5+.27*sin(a*3.+seed*2.1)+.2*sin(a*7.+seed*5.3)+.1*sin(a*12.+seed*1.7); float e=smoothstep(.56,.58,n); float w=th*sqrt(max(0.,(n-.56)*3.2)); return e*(1.-smoothstep(w,w+.0025,abs(d.y-y))); }
      void main(){ vec3 d=normalize(vD); vec3 c=bokashi(d.y);
        vec3 f=fogCol(vec3(d.x,0.,d.z)); c=mix(f,c,smoothstep(0.,.13,d.y));
        /* uneven pigment, wiped sideways */
        c*=1.+(fb(vec2(atan(d.x,d.z)*6.,d.y*70.))-.5)*.045;
        float s=dot(d,uSunDir); float R=mix(.9955,.9972,uNight);
        c=mix(c,mix(c,uSunCol,.42),smoothstep(.90,1.,s)*.55*(1.-uNight*.6));
        c=mix(c,uSunCol,smoothstep(R,R+.00025,s)*(1.-smoothstep(.1,.6,uRain)));
        if(uNight>.3){ vec2 q=vec2(atan(d.x,d.z)*46.,d.y*52.); vec2 i=floor(q); float r=h21(i); vec2 o=fract(q)-vec2(h21(i+3.),h21(i+9.)); c+=step(.86,r)*(1.-smoothstep(.03,.09,length(o)))*smoothstep(.08,.3,d.y)*(uNight-.3)*vec3(.95,.9,.75)*(1.-uRain); }
        float m=max(max(strip(d,.085,.011,1.),strip(d,.15,.014,5.)*.9),max(strip(d,.23,.012,9.)*.8,strip(d,.052,.009,13.)));
        c=mix(c,uBand,m*.72*(1.-uRain));
        if(uRain>.01){ /* cloud banks cut in three flat tones, rolling in from the horizon */
          vec2 q=d.xz/(max(d.y,0.)+.16); q=q*.85+vec2(uTime*.03,uTime*.017); float n=fb(q*1.25)+(vn(q*5.)-.5)*.1; float g=smoothstep(.02,.12,d.y)*uRain; float th=mix(.85,.36,uRain);
          vec3 k1=uTop*.92, k2=uTop*.68, k3=uTop*.5; c=mix(c,k1,smoothstep(th,th+.012,n)*g); c=mix(c,k2,smoothstep(th+.12,th+.132,n)*g); c=mix(c,k3,smoothstep(th+.23,th+.242,n)*g);
          float az=atan(d.x,d.z); float sh=vn(vec2(az*26.+d.y*16.,3.))*vn(vec2(az*7.+uTime*.03,9.)); c=mix(c,uMid*.82,smoothstep(.36,.46,sh)*(1.-smoothstep(.05,.2,d.y))*uRain*.55); /* far curtains of rain */
          float da=mod(az-uBoltA+3.14159,6.28318)-3.14159; float jag=(vn(vec2(d.y*34.,uBoltA*9.))-.5)*.10+(vn(vec2(d.y*110.,uBoltA*5.))-.5)*.03; float bw=.0035+.004*d.y; c=mix(c,vec3(1.,.97,.86),(1.-smoothstep(bw,bw+.003,abs(da-jag)))*step(d.y,.34)*step(0.,d.y)*smoothstep(.25,.5,uBolt)); c+=vec3(.55,.6,.7)*uBolt*.42*smoothstep(1.6,0.,abs(da));
        }
        gl_FragColor=vec4(c,0.); }`,
  });
  const mesh = new Mesh(new SphereGeometry(10, 48, 32), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
