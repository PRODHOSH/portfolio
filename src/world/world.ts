import { AmbientLight, DirectionalLight, Group, Mesh, PerspectiveCamera, Scene, Vector3, type Material } from 'three';
import { inkMaterial } from './ink';
import { byId, ISLANDS, toWorld, type IslandId } from './islands';
import { bake } from './terrain';
import { makeSea, makeSky } from './sea';
import { Signs } from './signs';
import { Kit, type Person } from './kit';
import { buildTown, type Art, type Town } from './towns';
import { claws, cloudMaterial, clouds, greatWave, plant, WAVE, weather } from './nature';
import { beam, Cranes, Dragon, ferris, hoop, Octopus, Sparks, Volcano, Whale } from './creatures';
import { Crowd, Fleet, spray } from './actors';
import { U } from './time';
import { lights, Sleigh, snowman, tree } from './xmas';

const at = new Vector3();
const CREST = new Vector3(WAVE.x, 20, WAVE.z);
export class World {
  scene = new Scene();
  signs: Signs;
  constructor(texScale = 1) {
    this.signs = new Signs(texScale);
  }
  mat = inkMaterial();
  snowy = inkMaterial({ snow: true });
  blocks: Mesh[] = [];
  signMat!: Material;
  towns = {} as Record<IslandId, Town>;
  solids: [number, number, number, number][] = [];
  sun = new DirectionalLight(0xffffff, Math.PI);
  sky!: Mesh;
  sea!: Mesh;
  octo!: Octopus;
  dragon!: Dragon;
  whale!: Whale;
  cranes!: Cranes;
  volcano!: Volcano;
  sparks = new Sparks();
  wheel!: ReturnType<typeof ferris>;
  clouds!: Group;
  plants!: Group;
  petals!: Mesh;
  beam = beam();
  crowd!: Crowd;
  fleet!: Fleet;
  sleigh!: Sleigh;
  rain!: Mesh;
  xmas = new Group();
  /** Swap the whole world between summer and Christmas. */
  dress(x: boolean) {
    this.xmas.visible = this.sleigh.g.visible = x;
    U.uSnow.value = x ? 1 : 0;
  }
  private people: Person[] = [];
  private boats: Kit['boats'] = [];
  wave = new Group();
  shadowR = 95;
  speed = 0;
  async build(art: Art, density: number, shadow: number, tick: (p: number) => Promise<void>) {
    const { scene: S, mat, signs } = this,
      terrain = inkMaterial({ terrain: true });
    this.signMat = inkMaterial({ map: signs.tex });
    S.add(new AmbientLight(0, 0));
    const L = this.sun;
    L.castShadow = shadow > 0;
    if (shadow) {
      L.shadow.mapSize.set(shadow, shadow);
      const c = L.shadow.camera;
      c.left = c.bottom = -this.shadowR;
      c.right = c.top = this.shadowR;
      c.near = 10;
      c.far = 620;
      L.shadow.bias = -0.0006;
      L.shadow.normalBias = 0.35;
      L.shadow.radius = 1;
    }
    S.add(L, L.target);
    // the ground and the sea floor are worked out elsewhere while the towns go up here
    const { ground, depth } = bake(terrain, density < 1 ? 560 : 880);
    this.sky = makeSky();
    S.add(this.sky);
    await tick(0.12);
    let n = 0;
    for (const i of ISLANDS) {
      const k = new Kit();
      this.towns[i.id] = buildTown(i, k, signs, art);
      const M = k.mesh(this.snowy),
        Q = k.signs(this.signMat);
      {
        const xk = new Kit();
        lights(xk, k.eaves);
        if (i.id === 'about') {
          tree(xk, -13.5, 17, 15);
          snowman(xk, 10.5, 16.5, -0.35, 1.05);
        }
        if (i.id === 'contact') snowman(xk, -13, 9, 0.4, 1);
        if (!xk.empty) {
          const X = xk.mesh(mat);
          X.position.set(i.x, 0, i.z);
          X.rotation.y = i.rot;
          this.xmas.add(X);
        }
      }
      this.blocks.push(M);
      for (const m of [M, Q]) {
        m.position.set(i.x, 0, i.z);
        m.rotation.y = i.rot;
        S.add(m);
      }
      const W = (v: Vector3) => {
        const [a, b] = toWorld(i, v.x, v.z);
        v.x = a;
        v.z = b;
        return v;
      };
      for (const p of k.people) {
        W(p.p);
        if (p.to) W(p.to);
        p.ry += i.rot;
        this.people.push(p);
      }
      for (const b of k.boats) {
        W(b.p);
        b.ry += i.rot;
        this.boats.push(b);
      }
      for (const [x, z, r, h] of k.solids) {
        const [wx, wz] = toWorld(i, x, z);
        this.solids.push([wx, wz, r, h]);
      }
      await tick(0.12 + (++n / ISLANDS.length) * 0.6);
    }
    this.volcano = new Volcano(mat, cloudMaterial(true));
    S.add(this.volcano.smoke, this.volcano.lava);
    this.plants = await plant(this.towns, this.snowy, density, () => tick(0.76));
    S.add(this.plants);
    await tick(0.84);
    const wm = waveMaterial();
    this.wave.add(greatWave(wm), claws(cloudMaterial(true)));
    S.add(this.wave);
    this.clouds = clouds(cloudMaterial());
    S.add(this.clouds);
    this.octo = new Octopus(mat);
    this.dragon = new Dragon(mat);
    this.whale = new Whale(mat);
    this.cranes = new Cranes(mat);
    this.wheel = ferris(mat);
    S.add(this.octo.g, this.dragon.g, this.whale.m, this.cranes.g, this.wheel.g, hoop().mesh(mat));
    this.crowd = new Crowd(this.people, mat);
    this.fleet = new Fleet(this.boats, mat);
    this.sleigh = new Sleigh(mat);
    S.add(this.sleigh.g, this.xmas);
    S.add(this.crowd.g, this.fleet.g);
    const fall = weather(density < 0.6 ? 600 : 1500, density < 0.6 ? 1300 : 3000);
    this.petals = fall.petals;
    this.rain = fall.rain;
    S.add(this.petals, this.rain, this.sparks.pts, this.beam);
    const [lx, lz] = toWorld(byId.contact, 0, -26);
    this.beam.position.set(lx, 39, lz);
    await tick(0.88);
    this.sea = makeSea(await depth);
    S.add(this.sea, ...(await ground));
    await tick(0.94);
  }
  /** Tighter shadow box for close shots, so shadows stay crisp. */
  private sr = 95;
  update(t: number, dt: number, cam: PerspectiveCamera, plane: Vector3, yaw: number, flying: boolean, focus: Vector3) {
    U.uTime.value = t;
    U.uPlane.value.copy(plane);
    this.sea.position.set(cam.position.x, 0, cam.position.z);
    const d = U.uSunDir.value;
    if (this.sr !== this.shadowR) {
      this.sr = this.shadowR;
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -this.sr;
      c.right = c.top = this.sr;
      c.updateProjectionMatrix();
    }
    const q = (this.shadowR * 2) / 1024,
      fx = Math.round(focus.x / q) * q,
      fz = Math.round(focus.z / q) * q;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + d.x * 330, d.y * 330, fz + d.z * 330);
    this.octo.update(t, dt, plane);
    this.dragon.update(dt);
    this.whale.update(dt);
    this.cranes.update(t, dt, plane, yaw, flying);
    this.wheel.update(t);
    this.crowd.update(t, dt, cam.position, plane, this.speed);
    this.fleet.update(t, dt, plane);
    if (this.xmas.visible) {
      this.sleigh.update(t, dt, plane);
      const s = this.sleigh.g.position;
      if (Math.random() < dt * 30 && s.distanceTo(cam.position) < 700)
        this.sparks.emit(
          s.x + (Math.random() - 0.5) * 3,
          s.y,
          s.z + (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 4,
          -1,
          (Math.random() - 0.5) * 4,
          [1, 0.82, 0.4],
          2.2,
          0.9,
          1.5,
        );
    }
    this.rain.visible = U.uRain.value > 0.01;
    if (Math.random() < dt * 9 && cam.position.distanceTo(CREST) < 360)
      spray(this.sparks, WAVE.x + 24, 34 + Math.random() * 7, WAVE.z + (Math.random() * 0.8 - 0.3) * WAVE.len, 3);
    this.sparks.update(dt);
    this.beam.rotation.y = t * 0.5;
    this.beam.visible = U.uNight.value > 0.12;
    {
      const f = U.uFoams.value,
        o = this.octo;
      f[0].set(o.pos.x, o.pos.z, 15 + o.wake * 5, 1);
      const dg = this.dragon,
        D = dg.f.c;
      let a = 1;
      f[1].w = f[2].w = 0;
      if (dg.g.visible)
        for (let j = 1; j < D.length && a < 3; j++)
          if (D[j].y * D[j - 1].y < 0) {
            const v = dg.g.localToWorld(at.copy(D[j]));
            f[a++].set(v.x, v.z, 8, 1);
          }
      const w = this.whale.m;
      f[3].set(w.position.x, w.position.z, 13, w.visible && Math.abs(w.position.y + 2) < 10 ? 1 : 0);
    }
    this.wave.position.y = Math.sin(t * 0.55) * 1.6 - 0.8;
    this.wave.scale.y = 1 + Math.sin(t * 0.7) * 0.03;
    for (const c of this.clouds.children) {
      c.position.x += c.userData.v * dt;
      if (c.position.x > 1250) c.position.x = -1350;
    }
    for (const p of this.plants.children) p.visible = !p.userData.small || p.userData.at.distanceTo(cam.position) < 420;
  }
}
/** Hokusai's stripes: Prussian blue and pale water running up the face of the wave. */
function waveMaterial() {
  const m = inkMaterial({ double: true }),
    base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      'vec3 inkBase=diffuseColor.rgb;',
      `
    float wt=vColor.r,wv=vColor.g; float w1=wt*1.0+vn(vec2(wv*7.,wt*3.))*.16; float st=fract(wv*11.+sin(wt*5.+wv*9.)*.55+vn(vec2(wt*4.-uTime*.10,wv*9.))*.7); float a1=smoothstep(.40,.44,st)-smoothstep(.70,.74,st);
    vec3 wc=mix(vec3(.035,.13,.33),vec3(.24,.50,.62),a1); wc=mix(wc,vec3(.93,.87,.74),(smoothstep(.80,.83,st)-smoothstep(.93,.96,st))*smoothstep(.05,.2,wt));
    float fo=vn(vec2(wv*46.,wt*30.-uTime*.3)); wc=mix(wc,vec3(.96,.92,.82),smoothstep(.42,.5,vColor.b*.82+fo*.34-.12)); wc=mix(wc,vec3(.96,.92,.82),smoothstep(2.6,1.2,vW.y+fo*2.)); if(wv>1.5){ vec2 e=vec2(vW.x+${(-WAVE.x).toFixed(1)}-9.,(vW.y-16.)*1.12); float q=length(e)+(vn(vW.xy*.16+uTime*.12)-.5)*4.; float s2=fract(q*.115-uTime*.05); wc=mix(vec3(.035,.13,.33),vec3(.24,.50,.62),step(.5,s2)-step(.78,s2)); wc=mix(wc,vec3(.96,.92,.82),max(step(.9,s2),smoothstep(3.,2.4,vW.y+vn(vW.xy*.4)*2.))); } vec3 inkBase=wc;`,
    );
    // no key line where the foam of the wave runs out into the foam on the sea: the two are one shape
    s.fragmentShader = s.fragmentShader.replace('max(.06,vId)', 'vId*smoothstep(1.,8.,vW.y)');
  };
  m.customProgramCacheKey = () => 'wave';
  return m;
}
export { WAVE };
