import { DoubleSide, MeshLambertMaterial, type Texture } from 'three';
import { SKY_GLSL, U } from './time';

/** aSway is stored from 0 to 1 and means 0 to this much movement. */
export const SWAY = 2;

/**
 * One material draws almost everything. It works like a woodblock print:
 * flat ink colour, a single crisp shadow block in a coloured ink (never grey), and a part id in alpha
 * that the post pass turns into key-block outlines.
 */
export function inkMaterial(
  o: { map?: Texture; terrain?: boolean; double?: boolean; flat?: boolean; noVertexColors?: boolean; snow?: boolean } = {},
) {
  const m = new MeshLambertMaterial({
    vertexColors: !o.noVertexColors,
    map: o.map ?? null,
    side: o.double ? DoubleSide : 0,
    flatShading: !!o.flat,
    alphaTest: o.map ? 0.5 : 0,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aId; attribute float aGlow; attribute float aSway;
        varying float vId; varying float vGlow; varying vec3 vW; varying vec3 vWN; uniform float uTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vId=aId; vGlow=aGlow;
        #ifdef USE_INSTANCING
          vec3 ip=instanceMatrix[3].xyz; vId=aId>.97?aId:fract(aId+ip.x*.137+ip.z*.291)*.8+.1;
        #else
          vec3 ip=position;
        #endif
        float gust=sin(uTime*1.7+ip.x*.09+ip.z*.12)+.5*sin(uTime*3.1+ip.x*.21);
        transformed.x+=gust*aSway*${(0.35 * SWAY).toFixed(2)}; transformed.z+=gust*aSway*${(0.2 * SWAY).toFixed(2)};`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;
        #ifdef USE_INSTANCING
          wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
        #endif
        vW=(modelMatrix*wq).xyz; vWN=normalize(mat3(modelMatrix)*wn);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vId; varying float vGlow; varying vec3 vW; varying vec3 vWN; ${SKY_GLSL}
        ${o.terrain ? TERRAIN : ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        ${o.terrain ? 'diffuseColor.rgb=ground(vW,normalize(vWN),vColor.rgb);' : ''}
        vec3 inkBase=diffuseColor.rgb; diffuseColor.rgb=vec3(1.); float upN=normalize(vWN).y;
        ${o.snow ? 'if(uSnow>.01){ float sn=smoothstep(.5,.58,upN+(vn(vW.xz*.8+vW.y*.3)-.5)*.34)*smoothstep(4.55,4.9,vW.y)*(1.-step(.35,vGlow)); inkBase=mix(inkBase,vec3(.95,.955,.97),sn*uSnow); }' : ''}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float L=reflectedLight.directDiffuse.r;
        float edge=(vn(vW.xz*1.3+vW.y)-.5)*.05;
        float lit=smoothstep(.06,.15,L+edge);
        vec3 shade=inkBase*uShade; shade+=inkBase*uSeaShallow2()*max(0.,-vWN.y)*.25;
        vec3 col=mix(shade,inkBase*uLight,lit);
        col+=inkBase*uLight*smoothstep(.7,1.,L)*.06;
        col=mix(col,inkBase*1.25,clamp(vGlow*(.25+uNight),0.,1.));
        vec3 vd=vW-cameraPosition; float d=length(vd);
        if(uWet>.01){ /* wet: darker ink, flat puddles that hold the sky, rings where drops land */
          float flatN=smoothstep(.95,.985,upN); col*=1.-uWet*.2*smoothstep(-.2,.6,upN); float pud=smoothstep(.5,.54,fb(vW.xz*.085+11.))*flatN${o.terrain ? '*.75' : ''}; vec3 rd=reflect(vd/d,vec3(0.,1.,0.)); vec3 sky=bokashi(rd.y*.9); float fr=.32+.5*pow(1.-max(0.,rd.y),2.); col=mix(col,sky*.95,(pud*fr+flatN*.10)*uWet); if(d<60.) col=mix(col,vec3(.86,.92,.95)*mix(1.,.5,uNight),rings(vW.xz*1.6,uTime)*flatN*uRain*(.35+pud*.4)*smoothstep(60.,22.,d)); }
        col+=inkBase*vec3(.5,.56,.7)*uBolt*.55*max(0.,upN*.5+.5);
        col=mix(col,fogCol(vd/d),fogAmt(d));
        gl_FragColor=vec4(col,${o.terrain ? '.05' : 'max(.06,vId)'});`,
      )
      .replace('void main() {', `vec3 uSeaShallow2(){ return vec3(.35,.65,.68); }\nvoid main() {`);
  };
  m.customProgramCacheKey = () => JSON.stringify([!!o.snow, !!o.map, !!o.terrain, !!o.double, !!o.flat]);
  return m;
}

/** Terrain paints itself from height and slope; vColor carries (grass hue shift, snow line, path mask). */
const TERRAIN = /* glsl */ `
uniform float uDusk;
vec3 ground(vec3 p, vec3 n, vec3 k){
  float w=(vn(p.xz*.11)-.5)*2., f=(vn(p.xz*.7)-.5);
  vec3 sand=vec3(.93,.74,.48), sand2=vec3(.86,.62,.40);
  vec3 g1=vec3(.30,.43,.17), g2=vec3(.42,.52,.19), g3=vec3(.20,.34,.19);
  vec3 grass=mix(g1,g2,smoothstep(.45,.5,vn(p.xz*.045+3.)+f*.05));
  grass=mix(grass,g3,smoothstep(.62,.66,vn(p.xz*.03+20.)+f*.06));
  grass=mix(grass,grass*vec3(1.35,.95,.55),k.r);
  vec3 rock=mix(vec3(.40,.33,.36),vec3(.52,.42,.40),step(.5,fract(p.y*.22+w*.25)));
  vec3 c=mix(mix(sand2,sand,smoothstep(.5,1.1,p.y+f*.5)),grass,smoothstep(2.55,2.65,p.y+w*.35+f*.5));
  float slope=1.-n.y;
  c=mix(c,rock,smoothstep(.30,.34,slope+f*.06)*step(.8,p.y));
  float snow=k.g*200.;
  if(snow>1.){
    vec3 fuji=mix(vec3(.17,.25,.42),vec3(.24,.35,.50),step(.5,fract(p.y*.09+w*.12)));
    fuji=mix(mix(vec3(.24,.36,.24),vec3(.30,.30,.36),smoothstep(22.,30.,p.y+w*7.)),fuji,smoothstep(36.,44.,p.y+w*9.));
    fuji=mix(fuji,mix(vec3(.50,.17,.10),vec3(.60,.25,.13),step(.5,fract(p.y*.09+w*.12))),uDusk*smoothstep(26.,60.,p.y+w*8.)); /* red Fuji */
    c=mix(c,fuji,smoothstep(10.,13.,p.y+w*3.));
    float a=atan(p.x-snowC.x,p.z-snowC.y);
    float drip=vn(vec2(a*9.,1.))*26.+vn(vec2(a*26.,4.))*22.-14.;
    c=mix(c,vec3(.97,.94,.90),smoothstep(-1.,1.,p.y-snow+drip));
  }
  if(uSnow>.01){ float cover=vn(p.xz*.06+7.)*.6+vn(p.xz*.21)*.4; float sn=smoothstep(.34,.37,cover+f*.10+n.y*.18-.12)*smoothstep(2.4,3.3,p.y+w*.5)*smoothstep(.55,.72,n.y+f*.1); c=mix(c,vec3(.95,.955,.97),sn*uSnow); }
  c=mix(c,vec3(.80,.66,.50)*(1.+f*.12),smoothstep(.45,.55,k.b+f*.18));
  return c;
}`.replace('vec3 ground', 'const vec2 snowC=vec2(-40.,-640.);\nvec3 ground');
