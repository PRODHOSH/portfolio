import {
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  ShapeUtils,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { clamp, noise, rng } from '../core/math';
import { heightLocal, ISLANDS, RUN, toWorld, type Island } from './islands';
import { Kit } from './kit';
import { C } from './props';
import { pathMask } from './bake';
import { SKY_GLSL, U } from './time';
import type { Town } from './towns';

const UP = new Vector3(0, 1, 0);
export const keepAlpha = {
  transparent: true,
  depthWrite: false,
  blending: 5 as const,
  blendSrc: 204 as const,
  blendDst: 205 as const,
  blendSrcAlpha: 200 as const,
  blendDstAlpha: 201 as const,
};

const models: Record<string, (k: Kit) => void> = {
  matsu: (k) => {
    // wind-shaped black pine
    k.rod([0, -0.6, 0], [0.5, 2.4, 0.1], 0.3, '#5d4238', { id: 0.2 });
    k.rod([0.5, 2.3, 0.1], [-0.2, 4.6, 0], 0.22, '#5d4238', { id: 0.2 });
    k.rod([0.3, 2.9, 0], [2, 3.5, 0.2], 0.14, '#5d4238', { id: 0.2 });
    for (const [x, y, z, r] of [
      [-0.2, 5, 0, 2.1],
      [2.1, 3.9, 0.2, 1.5],
      [-1.5, 3.7, 0.4, 1.35],
      [0.5, 6, -0.3, 1.3],
    ])
      k.ball(x, y, z, r, r * 0.42, r * 0.9, '#2f5a3c', { lo: true, sway: 0.12 });
  },
  sugi: (k) => {
    k.cyl(0, -0.6, 0, 0.28, 2, '#5d4238', { seg: 6 });
    for (let i = 0; i < 4; i++)
      k.cyl(0, 1 + i * 1.6, 0, 1.75 - i * 0.36, 2.5, i % 2 ? '#2c5743' : '#33634a', { top: 0.12, seg: 8, sway: 0.05 + i * 0.05 });
  },
  sakura: (k) => {
    k.rod([0, -0.6, 0], [0.2, 2.2, 0], 0.32, '#5b3d42', { id: 0.2 });
    k.rod([0.1, 1.9, 0], [1.5, 3.7, 0.3], 0.18, '#5b3d42', { id: 0.2 });
    k.rod([0.1, 1.9, 0], [-1.4, 3.5, -0.2], 0.18, '#5b3d42', { id: 0.2 });
    for (const [x, y, z, r, c] of [
      [0, 4.9, 0, 1.9, 0],
      [1.8, 4.2, 0.4, 1.45, 1],
      [-1.7, 4, -0.2, 1.5, 1],
      [0.3, 4, 1.4, 1.25, 0],
      [0.1, 4.2, -1.5, 1.3, 1],
    ])
      k.ball(x, y, z, r, r * 0.8, r, c ? '#f0a3b4' : '#f7bfc8', { lo: true, sway: 0.14, id: 0.985 });
  },
  take: (k) => {
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(i * 2.4) * 0.9,
        z = Math.cos(i * 2.4) * 0.9,
        h = 6 + (i % 3) * 1.3;
      k.cyl(x, -0.5, z, 0.14, h, i % 2 ? '#7f9f48' : '#6d8f42', { seg: 6, sway: 0.3, id: 0.3 });
      for (let j = 0; j < 5; j++)
        k.ball(
          x + Math.sin(j * 2.2 + i) * 0.75,
          h - 0.3 - j * 0.62,
          z + Math.cos(j * 2.2 + i) * 0.75,
          0.95,
          0.26,
          0.6,
          j % 2 ? '#6f9a45' : '#84ab4e',
          { lo: true, sway: 0.5, ry: j * 2.2 + i, rz: -0.35 },
        );
    }
  },
  bush: (k) => {
    k.ball(0, 0.4, 0, 1.1, 0.8, 1, '#4c7440', { lo: true });
    k.ball(0.8, 0.25, 0.4, 0.7, 0.55, 0.7, '#587f45', { lo: true });
  },
  azisai: (k) => {
    k.ball(0, 0.35, 0, 0.9, 0.6, 0.9, '#3f6b45', { lo: true });
    for (let i = 0; i < 5; i++)
      k.ball(Math.sin(i * 1.3) * 0.6, 0.8, Math.cos(i * 1.3) * 0.6, 0.34, 0.28, 0.34, i % 2 ? '#7d8fd6' : '#c79ad6', {
        lo: true,
      });
  },
  rock: (k) => {
    k.ball(0, 0.2, 0, 1.3, 0.95, 1.1, '#8b8697', { lo: true });
  },
  susuki: (k) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      k.rod(
        [Math.sin(a) * 0.2, -0.1, Math.cos(a) * 0.2],
        [Math.sin(a) * 0.75, 1.1 + (i % 3) * 0.25, Math.cos(a) * 0.75],
        0.055,
        i % 2 ? '#8fa24a' : '#6f8c3f',
        { sway: 0.35, id: 0.2 },
      );
    }
  },
};
const MIX: Record<string, [string, number][]> = {
  about: [
    ['matsu', 5],
    ['sakura', 4],
    ['bush', 5],
    ['susuki', 14],
    ['azisai', 3],
    ['rock', 2],
  ],
  work: [
    ['matsu', 5],
    ['sakura', 6],
    ['bush', 5],
    ['susuki', 8],
    ['sugi', 4],
  ],
  products: [
    ['take', 5],
    ['susuki', 14],
    ['bush', 5],
    ['matsu', 4],
    ['rock', 2],
  ],
  services: [
    ['sugi', 6],
    ['matsu', 4],
    ['bush', 5],
    ['susuki', 12],
    ['azisai', 3],
  ],
  experience: [
    ['sugi', 26],
    ['matsu', 6],
    ['sakura', 5],
    ['susuki', 9],
    ['rock', 3],
  ],
  education: [
    ['sakura', 11],
    ['bush', 5],
    ['susuki', 10],
    ['matsu', 3],
  ],
  certs: [
    ['sugi', 13],
    ['take', 7],
    ['azisai', 5],
    ['rock', 2],
    ['susuki', 8],
  ],
  awards: [
    ['sakura', 9],
    ['matsu', 4],
    ['bush', 5],
    ['susuki', 9],
    ['azisai', 4],
  ],
  faqs: [
    ['matsu', 5],
    ['take', 5],
    ['rock', 5],
    ['susuki', 12],
    ['sakura', 3],
    ['azisai', 3],
  ],
  contact: [
    ['matsu', 5],
    ['rock', 4],
    ['susuki', 14],
    ['azisai', 5],
  ],
};
export async function plant(towns: Record<string, Town>, mat: Material, density: number, breathe: () => Promise<void>) {
  const g = new Group(),
    bins: Record<string, Record<string, Matrix4[]>> = {};
  for (const i of ISLANDS) {
    const r = rng(i.seed * 97),
      mix = MIX[i.id],
      sum = mix.reduce((a, b) => a + b[1], 0),
      n = Math.round(i.r * i.r * 0.09 * density * (i.snow ? 0.42 : 1)),
      b: Record<string, Matrix4[]> = (bins[i.id] = {});
    for (let j = 0; j < n; j++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * i.r,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      let pick = r() * sum,
        kind = mix[0][0];
      for (const [m, w] of mix)
        if ((pick -= w) < 0) {
          kind = m;
          break;
        }
      const small = kind === 'susuki' || kind === 'rock' || kind === 'bush' || kind === 'azisai';
      if (!small && noise(x * 0.05 + i.seed * 9, z * 0.05) < 0.38) continue; // groves, not an even scatter
      if (!free(i, towns[i.id], x, z, small ? 0.6 : 3)) continue;
      const y = heightLocal(i, x, z),
        e = 1.2,
        sx = heightLocal(i, x + e, z) - y,
        sz = heightLocal(i, x, z + e) - y;
      if (
        y < (kind === 'rock' ? 0.6 : 2.7) ||
        Math.hypot(sx, sz) / e > 0.95 ||
        (i.snow && y > 34 + noise(x * 0.06, z * 0.06) * 26)
      )
        continue;
      const s = (small ? 0.8 : 0.85) + r() * (small ? 0.6 : 0.55);
      (b[kind] ??= []).push(
        new Matrix4().compose(
          new Vector3(x, y - 0.1, z),
          new Quaternion().setFromAxisAngle(UP, r() * 6.28),
          new Vector3(s, s * (0.88 + r() * 0.3), s),
        ),
      );
    }
    await breathe();
  }
  for (const kind in models) {
    const k = new Kit();
    models[kind](k);
    const base = k.mesh(mat).geometry;
    for (const i of ISLANDS) {
      const list = bins[i.id][kind];
      if (!list) continue;
      const M = new InstancedMesh(base, mat, list.length);
      list.forEach((m, j) => M.setMatrixAt(j, m));
      M.position.set(i.x, 0, i.z);
      M.rotation.y = i.rot;
      M.castShadow = kind !== 'susuki';
      M.receiveShadow = true;
      M.computeBoundingSphere();
      M.userData.small = kind === 'susuki' || kind === 'azisai' || kind === 'bush';
      M.userData.at = new Vector3(i.x, 0, i.z);
      g.add(M);
    }
    await breathe();
  }
  return g;
}
function free(i: Island, t: Town, x: number, z: number, pad: number) {
  if (Math.abs(x) < RUN.hl + 8 && Math.abs(z - i.rz) < RUN.hw + 3 + pad) return false;
  if (pathMask(i, x, z) > 0.05) return false;
  if (pad > 1 && x > -78 && x < -38 && Math.abs(z - i.rz) < 21) return false; // where the camera waits behind the parked plane
  // nothing may grow between a card's camera (even pulled back on a phone) and what it looks at
  for (const {
    look: [ax, , az],
    cam: [bx, , bz],
  } of i.id === 'experience' ? t.stops.slice(7) : t.stops) {
    const dx = (bx - ax) * 1.9,
      dz = (bz - az) * 1.9,
      u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    if (Math.hypot(x - ax - dx * u, z - az - dz * u) < pad + 3 + 3.5 * (1 - Math.abs(u - 0.5))) return false;
  }
  for (const [cx, cz, hx, hz] of t.clear ?? []) if (Math.abs(x - cx) < hx + pad && Math.abs(z - cz) < hz + pad) return false;
  return true;
}
/**
 * Clouds are paper left white: no key line, a flat foot, and three tones that step down from the lit crown.
 * They are always cream on top, wherever the sun stands, because a shaded cloud drawn in ink reads as a stone.
 */
export const cloudMaterial = (foam = false) =>
  new ShaderMaterial({
    uniforms: { ...U },
    defines: foam ? { FOAM: 1 } : {},
    vertexShader: /* glsl */ `varying vec3 vW,vN; varying float vH; uniform float uTime;
      void main(){ vec3 p=position; vH=p.y;
#ifndef FOAM
 p.y=max(p.y,sin(p.x*.21)*.5);
#endif
 mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M=M*instanceMatrix;
#endif
 vec4 w=M*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(M)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `varying vec3 vW,vN; varying float vH; uniform vec3 uFoam; ${SKY_GLSL}
      void main(){ vec3 n=normalize(vN),v=vW-cameraPosition; float d=length(v); vec3 l=normalize(vec3(uSunDir.x*.6,.8,uSunDir.z*.6));
        float k=dot(n,l)*.62+
#ifdef FOAM
 .30
#else
 clamp(vH/15.,0.,1.)*.62
#endif
 +(vn(vW.xz*.16+vH*.2)-.5)*.12;
        vec3 top=mix(uFoam,vec3(1.,.985,.95),.5*(1.-uNight))*mix(vec3(1.),uLight,.5), mid=mix(uBand,uMid,.34), low=mix(mix(uBand,uMid,.8),uShade,.24);
        k+=(1.-smoothstep(.03,.09,abs(fract(vH*.085+vn(vW.xz*.07)*.9)-.5)))*.045; /* a few carved curls inside the shade */
        vec3 c=mix(low,mid,smoothstep(.20,.225,k)); c=mix(c,top,smoothstep(.50,.525,k));
        c=mix(c,fogCol(v/d),min(.72,fogAmt(d)*.8)); 
#ifdef FOAM
 gl_FragColor=vec4(c,.985);
#else
 gl_FragColor=vec4(c,0.);
#endif
 }`,
  });
export function clouds(mat: Material) {
  const g = new Group(),
    r = rng(5);
  // near ones to fly through, then great banks standing on the horizon
  for (let i = 0; i < 34; i++) {
    const far = i >= 22,
      k = new Kit(),
      n = 5 + Math.floor(r() * 4),
      id = 0.985,
      peak = 0.3 + r() * 0.4;
    for (let j = 0; j < n; j++) {
      const u = j / (n - 1),
        tall = Math.max(0.3, 1 - Math.abs(u - peak) * 1.7),
        s = 5.5 + tall * (7 + r() * 3.5),
        x = (u - 0.5) * n * 9.5;
      k.ball(x, s * 0.3 + tall * 3, (r() - 0.5) * 7, s * 1.12, s * 0.86, s * 0.9, C.white, { id, hi: !far });
      if (tall > 0.55)
        k.ball(x + (r() - 0.5) * 9, s * 0.95 + tall * 4, (r() - 0.5) * 5, s * 0.68, s * 0.62, s * 0.62, C.white, {
          id,
          hi: !far,
        });
    }
    k.ball(0, 0, 0, n * 6, 3.4, 9, C.white, { id });
    const m = k.mesh(mat),
      a = far ? ((i - 22) / 12) * 6.283 + r() * 0.35 : r() * 6.28,
      d = far ? 1080 + r() * 260 : 240 + Math.sqrt(r()) * 760;
    m.position.set(-60 + Math.cos(a) * d, far ? 34 + r() * 46 : 112 + r() * 86, -90 + Math.sin(a) * d);
    m.rotation.y = far ? 1.57 - a : r() * 0.6;
    m.scale.setScalar(far ? 2.6 + r() * 2 : 0.8 + r() * 0.7);
    m.receiveShadow = false;
    m.castShadow = false;
    m.userData.v = far ? 0 : 1.4 + r() * 2;
    g.add(m);
  }
  return g;
}
/** Petals in summer, snowflakes at Christmas, and rain that leans with the wind and with your speed. All live in a box that wraps around the camera. */
export function weather(count: number, drops: number) {
  const quad = (n: number, salt: number) => {
    const g = new InstancedBufferGeometry(),
      q = new PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    const s = new Float32Array(n * 4),
      r = rng(salt);
    for (let i = 0; i < s.length; i++) s[i] = r();
    g.setAttribute('seed', new InstancedBufferAttribute(s, 4));
    g.instanceCount = n;
    return g;
  };
  const petals = new Mesh(
    quad(count, 3),
    new ShaderMaterial({
      ...keepAlpha,
      uniforms: { ...U },
      side: 2,
      vertexShader: /* glsl */ `attribute vec4 seed; varying vec2 q; varying float a; varying float hue; uniform float uTime,uRain,uSnow;
      void main(){ q=position.xy; hue=seed.w; float S=step(.5,uSnow); vec3 B=mix(vec3(70.,44.,70.),vec3(58.,40.,58.),S); float t=uTime; float gale=S*uRain;
        vec3 p=seed.xyz*B+vec3(t*(2.+seed.w*2.)+gale*t*16.,-t*(1.4+seed.w+S*1.6+gale*7.),t*(1.2+gale*7.)); p.x+=sin(t+seed.w*30.)*1.2; p.z+=cos(t*.8+seed.w*50.)*S;
        p=mod(p-cameraPosition,B)-B*.5; vec3 c=p+cameraPosition;
        vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        float an=t*(1.+seed.w*2.)+seed.w*40.; vec2 o=vec2(position.x*cos(an),position.y); float ca=cos(an*.6),sa=sin(an*.6); o=vec2(o.x*ca-o.y*sa,o.x*sa+o.y*ca)*.3; o=mix(o,position.xy*(.13+seed.w*seed.w*.2),S);
        vec3 w=c+R*o.x+Up*o.y; float d=length(p); a=smoothstep(29.,20.,d)*smoothstep(3.,8.,d)*mix(step(.55,seed.w)*(1.-smoothstep(.1,.5,uRain)),step(.38-gale*.38,seed.x),S); if(w.y<.2)a=0.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 q; varying float a; varying float hue; uniform float uSnow,uNight; uniform vec3 uLight; void main(){ if(a<.01) discard; if(uSnow>.5){ if(length(q)>.5) discard; gl_FragColor=vec4(vec3(1.,.99,.97)*mix(1.,.86,uNight),a*.95); return; } float d=length(q*vec2(1.5,1.)); if(d>.5)discard; gl_FragColor=vec4(mix(vec3(.93,.45,.52),vec3(.97,.68,.72),step(.8,hue))*uLight,a); }`,
    }),
  );
  const rain = new Mesh(
    quad(drops, 8),
    new ShaderMaterial({
      ...keepAlpha,
      uniforms: { ...U },
      side: 2,
      vertexShader: /* glsl */ `attribute vec4 seed; varying vec2 q; varying float a; uniform float uTime,uRain,uSnow; uniform vec3 uCamV;
      void main(){ q=position.xy; vec3 B=vec3(64.,42.,64.); float sp=.82+seed.w*.36; vec3 fall=vec3(9.,-58.,5.)*sp; vec3 p=mod(seed.xyz*B+fall*uTime-cameraPosition,B)-B*.5; vec3 c=p+cameraPosition;
        vec3 rel=fall-uCamV*.8; vec3 ax=normalize(rel); vec3 toC=normalize(p+vec3(1e-4)); vec3 sd=normalize(cross(ax,toC)); float d=length(p); float len=(1.5+seed.w*1.7)*length(rel)/58.; float wd=max(.016,d*.00135);
        vec3 w=c+sd*position.x*wd*2.+ax*position.y*len; a=step(seed.x,uRain*1.02)*uRain*(1.-uSnow)*smoothstep(32.,20.,d)*smoothstep(1.5,5.,d)*(.34+.3*seed.y); if(w.y<.1) a=0.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: /* glsl */ `varying vec2 q; varying float a; uniform float uNight,uBolt; void main(){ if(a<.01) discard; gl_FragColor=vec4(mix(vec3(.80,.89,.94),vec3(.46,.57,.76),uNight)+uBolt*.3,a*smoothstep(-.5,.1,-q.y+.05)); }`,
    }),
  );
  for (const m of [petals, rain]) {
    m.frustumCulled = false;
    m.renderOrder = 10;
  }
  return { petals, rain };
}
/** Rises from the far end and stays open toward the south, so the barrel frames Fuji. */
const env = (v: number) =>
  Math.max(0.03, Math.pow(Math.sin(Math.PI * 0.5 * clamp(v / 0.62)), 0.7)) * (1 - 0.1 * clamp((v - 0.8) / 0.2));
/** The Great Wave, with Fuji framed in its barrel. */
export const WAVE = { x: -78, z: -262, len: 150 };
export function greatWave(mat: Material) {
  const NZ = 76,
    NT = 60,
    pos: number[] = [],
    col: number[] = [],
    ind: number[] = [],
    prof: [number, number][] = [
      [-62, -3],
      [-46, 3],
      [-32, 13],
      [-19, 27],
      [-7, 38],
      [6, 43],
      [18, 41],
      [26, 34],
      [29, 26],
      [26.5, 22],
      [22, 26],
      [15, 31],
      [6, 31],
      [-3, 25],
      [-9, 15],
      [-9, 6],
      [-2, 0.5],
      [12, -0.5],
      [30, -1.5],
      [46, -4],
    ];
  const P = (t: number): [number, number] => {
    const f = t * (prof.length - 1),
      i = Math.min(prof.length - 2, Math.floor(f)),
      u = f - i,
      g = (n: number) => prof[clamp(n, 0, prof.length - 1)],
      cr = (k: 0 | 1) => {
        const a = g(i - 1)[k],
          b = g(i)[k],
          c = g(i + 1)[k],
          d = g(i + 2)[k];
        return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
      };
    return [cr(0), cr(1)];
  };
  for (let z = 0; z <= NZ; z++)
    for (let t = 0; t <= NT; t++) {
      const v = z / NZ,
        e = env(v),
        [x, y] = P(t / NT),
        lip = Math.exp(-Math.pow((t / NT - 0.45) * 7, 2));
      const w = 1 + (noise(v * 16, 3) - 0.5) * 0.24 * lip;
      pos.push(x * (0.72 + 0.28 * e) * w + Math.sin(v * 5) * 5, y > 0 ? y * e * w : y, (v - 0.5) * WAVE.len);
      col.push(t / NT, v, lip);
    }
  for (let z = 0; z < NZ; z++)
    for (let t = 0; t < NT; t++) {
      const a = z * (NT + 1) + t,
        b = a + 1,
        c = a + NT + 1;
      ind.push(a, c, b, b, c, c + 1);
    }
  {
    // cut face at the open end
    const s0 = NZ * (NT + 1),
      o = pos.length / 3;
    for (let t = 0; t <= NT; t++) {
      const a = (s0 + t) * 3;
      pos.push(pos[a], pos[a + 1], pos[a + 2] + 0.05);
      col.push(0.3, 2, 0);
    }
    const sh = Array.from({ length: NT + 1 }, (_, t) => new Vector2(pos[(o + t) * 3], pos[(o + t) * 3 + 1]));
    for (const [a, b, c] of ShapeUtils.triangulateShape(sh, [])) ind.push(o + a, o + b, o + c);
  }
  const g = new BufferGeometry(),
    n = pos.length / 3;
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  for (const k of ['aGlow', 'aSway']) g.setAttribute(k, new BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aId', new BufferAttribute(new Float32Array(n).fill(0.7), 1));
  g.setIndex(ind);
  g.computeVertexNormals();
  const m = new Mesh(g, mat);
  m.position.set(WAVE.x, 0, WAVE.z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
/** Foam claws hanging off the lip. */
export function claws(mat: Material) {
  const k = new Kit(),
    r = rng(12);
  for (let i = 0; i < 84; i++) {
    const v = 0.06 + (i / 83) * 0.95,
      e = env(v),
      x = (27 + r() * 4) * (0.72 + 0.28 * e) + Math.sin(v * 5) * 5,
      y = (30 + r() * 10) * e,
      z = (v - 0.5) * WAVE.len,
      s = 1 + r() * 1.5;
    const id = 0.985;
    k.ball(x, y, z, s * 1.7, s * 1.5, s * 1.6, C.white, { id });
    for (let j = 0; j < 3; j++) {
      const a = -0.4 - j * 0.6 - r() * 0.4,
        L = s * (2 + r() * 1.6);
      k.ball(x + Math.cos(a) * L * 0.8, y + Math.sin(a) * L, z + (r() - 0.5) * 3, s * 0.62, s * 0.95, s * 0.55, C.white, {
        id,
        rz: a + 1.57,
      });
      k.ball(
        x + Math.cos(a) * L * 1.25 - 0.4,
        y + Math.sin(a) * L * 1.55,
        z + (r() - 0.5) * 3.4,
        s * 0.32,
        s * 0.5,
        s * 0.3,
        C.white,
        { id },
      );
    }
  }
  const m = k.mesh(mat);
  m.position.set(WAVE.x, 0, WAVE.z);
  return m;
}
export { SKY_GLSL, toWorld };
