import { clamp, damp, lerp } from '../core/math';
import type { SimEvent } from '../flight/sim';
import { HOOP } from '../world/creatures';
import { VOLCANO, heightAt } from '../world/islands';
import { WAVE } from '../world/world';
import { earned, loadSpace, startSpace } from './orbit';
import { firework } from './party';
import { V, inp, jump, play, rig, say, sim, snd, ui, w } from './state';
import { place, wipe } from './travel';

/** Who you meet out there, and what the plane reports back. */
export const near = { oct: 0, a: 0, wave: 0, crane: 0, hoop: 0, flung: 0, whale: 0, v: V(0, 0, 0) };

export const seen = (id: string) => {
  const first = ui.secret(id);
  if (first) setTimeout(earned, 3600);
  return first;
};

export const meet = (dt: number) => {
  const P = sim.pos,
    air = !sim.ground && !sim.frozen && !play.busy,
    O = w.octo;
  near.flung -= dt;
  const od = Math.hypot(P.x - O.pos.x, P.z - O.pos.z);
  if (near.oct > 0) {
    near.oct += dt;
    const t = near.oct;
    O.grab = Math.min(1, t / 0.45);
    if (t > 0.45) {
      sim.frozen = true;
      sim.auto = null;
      const a = near.a + Math.sin(t * 6) * 0.3,
        R = lerp(Math.min(od, 36), 25, damp(3, dt));
      P.set(O.pos.x + Math.sin(a) * R, lerp(P.y, 27 + Math.sin(t * 9) * 5, damp(5, dt)), O.pos.z + Math.cos(a) * R);
      sim.yaw = a + Math.PI / 2;
      sim.bank = Math.sin(t * 13) * 0.6;
      sim.pitch = Math.sin(t * 9) * 0.4;
    }
    if (t > 2.3) {
      near.oct = 0;
      near.flung = 16;
      rig.shot = null;
      sim.frozen = false;
      sim.ground = false;
      sim.yaw = Math.atan2(P.x - O.pos.x, P.z - O.pos.z);
      sim.speed = 66;
      sim.throttle = 0.8;
      sim.vy = 26;
      sim.pitch = 0.6;
      sim.rollT = 1e-4;
      rig.shake = 1.4;
      snd.whoosh();
      snd.bonk();
      seen('octopus');
    }
  } else {
    O.grab = lerp(O.grab, 0, damp(4, dt));
    if (air && !sim.auto && od < 40 && P.y < 36 && near.flung < 0) {
      near.oct = 0.001;
      near.a = Math.atan2(P.x - O.pos.x, P.z - O.pos.z);
      snd.splash(0.8);
      rig.shake = 0.8;
      O.squirt = 1.4;
      say('You were warned about the octopus');
      {
        const a = Math.atan2(P.x - O.pos.x, P.z - O.pos.z) - 0.5,
          d = rig.portrait ? 104 : 78;
        rig.shot = { cam: V(O.pos.x + Math.sin(a) * d, 34, O.pos.z + Math.cos(a) * d), look: V(O.pos.x, 19, O.pos.z) };
      }
    }
  }
  if (w.dragon.splash || w.dragon.out) {
    const h = w.dragon.g.localToWorld(near.v.copy(w.dragon.f.c[0])),
      d = h.distanceTo(P);
    w.sparks.splash(h.x, h.z, 70, 34);
    if (d < 420) {
      snd.roar();
      snd.splash(0.6);
    }
  }
  if (air && w.dragon.up)
    for (let j = 0; j < w.dragon.f.N; j += 8)
      if (w.dragon.g.localToWorld(near.v.copy(w.dragon.f.c[j])).distanceTo(P) < 55) {
        seen('dragon');
        break;
      }
  if (
    air &&
    !sim.auto &&
    w.whale.cool < 0 &&
    P.y < 34 &&
    sim.speed > 30 &&
    heightAt(P.x + Math.sin(sim.yaw) * sim.speed * 2.5, P.z + Math.cos(sim.yaw) * sim.speed * 2.5) < -14 &&
    od > 130 &&
    Math.abs(P.z - WAVE.z) > 130
  ) {
    const f = sim.speed * 2.5,
      s = (Math.random() - 0.5) * 14;
    w.whale.spawn(
      P.x + Math.sin(sim.yaw) * f - Math.cos(sim.yaw) * s,
      P.z + Math.cos(sim.yaw) * f + Math.sin(sim.yaw) * s,
      sim.yaw,
    );
    snd.whale();
  }
  const wh = w.whale.m;
  if (wh.visible) {
    if (Math.abs(wh.position.y + 3) < 1.6) {
      w.sparks.splash(wh.position.x, wh.position.z, 26, 22);
      if (wh.position.distanceTo(P) < 160) snd.splash(0.4);
    }
    if (!w.whale.blew && wh.position.y > 8) {
      w.whale.blew = true;
      for (let i = 0; i < 40; i++)
        w.sparks.emit(
          wh.position.x,
          wh.position.y + 5,
          wh.position.z,
          (Math.random() - 0.5) * 5,
          14 + Math.random() * 12,
          (Math.random() - 0.5) * 5,
          [0.96, 0.93, 0.84],
          1.3,
          1,
          20,
        );
      if (wh.position.distanceTo(P) < 90) seen('whale');
    }
    if (air && near.whale < 0) {
      const l = wh.worldToLocal(near.v.copy(P));
      if ((l.x / 8) ** 2 + (l.y / 7.5) ** 2 + (l.z / 17) ** 2 < 1) {
        near.whale = 6;
        sim.auto = null;
        sim.vy = 25;
        sim.pitch = 0.55;
        sim.stun = 1.3;
        sim.rollT = 1e-4;
        rig.shake = 1.3;
        snd.bonk();
        snd.splash(0.9);
        inp.buzz(180, 1);
        w.sparks.splash(P.x, P.z, 90, 30);
        say('Booped by a whale');
        if (!seen('whale')) ui.ticket('Booped by a whale', 'It says sorry');
      }
    }
  }
  near.whale -= dt;
  if (!air) return;
  const hx = P.x - HOOP.x,
    hz = P.z - HOOP.z,
    side = hx * Math.sin(HOOP.yaw) + hz * Math.cos(HOOP.yaw),
    across = hx * Math.cos(HOOP.yaw) - hz * Math.sin(HOOP.yaw);
  if (Math.sign(side) !== Math.sign(near.hoop) && Math.abs(side) < 6 && Math.hypot(across, P.y - HOOP.y) < HOOP.r - 1) {
    for (let i = 0; i < 6; i++)
      setTimeout(
        () => firework(V(HOOP.x + (Math.random() - 0.5) * 70, 50 + Math.random() * 40, HOOP.z + (Math.random() - 0.5) * 70)),
        i * 260,
      );
    snd.win();
    if (!seen('hoop')) ui.ticket('Swish', 'Three points');
  }
  near.hoop = side;
  const wx = P.x - WAVE.x,
    wz = P.z - WAVE.z;
  if (Math.abs(wz) < WAVE.len / 2) {
    const inTube = Math.hypot((wx - 9) / 17, (P.y - 15) / 14) < 1;
    if (inTube) {
      near.wave += dt;
      if (Math.random() < 0.5) w.sparks.splash(P.x, P.z, 1, 9);
      if (near.wave > 0.7) seen('wave');
    }
    const v = 0.5 + wz / WAVE.len,
      e = Math.pow(Math.sin(Math.PI * 0.5 * clamp(v / 0.62)), 0.7),
      top = clamp((wx + 62) / 55) * 38 * e;
    if (!inTube && wx > -60 && wx < -8 && P.y < top - 1 && !sim.auto) {
      P.y = top + 0.5;
      sim.vy = 15;
      sim.pitch = 0.4;
      sim.stun = 0.8;
      rig.shake = 1;
      w.sparks.splash(P.x, P.z, 50, 24);
      snd.splash(0.8);
    }
  } else near.wave = 0;
  const vd = Math.hypot(P.x - VOLCANO.x, P.z - VOLCANO.z);
  if (vd < 30 && P.y < 150) {
    seen('volcano');
    if (w.volcano.erupt > 0) {
      sim.vy = Math.max(sim.vy, 24);
      sim.stun = 0.4;
      rig.shake = Math.max(rig.shake, 0.7);
    }
  }
  if (Math.hypot(P.x + 40, P.z + 640) < 34 && P.y < 192) seen('summit');
  const c = w.cranes.birds[0].m.position.distanceTo(P);
  near.crane = c < 56 ? near.crane + dt : 0;
  if (near.crane > 3) seen('cranes');
};

export const WORDS: [number, string][] = [
  [95, 'Butter'],
  [84, 'Lovely landing'],
  [66, 'Good landing'],
  [42, 'Bouncy, but fine'],
  [0, 'Any landing you walk away from'],
];

export const handle = (e: SimEvent) => {
  if (e.type === 'takeoff') {
    play.hintLock = 0;
    play.air = 0;
  } else if (e.type === 'landed') {
    snd.chirp();
    inp.buzz(35, 0.35);
    rig.shake = Math.min(0.5, e.sink * 0.07);
    for (let i = 0; i < 18; i++)
      w.sparks.emit(
        sim.pos.x,
        sim.pos.y + 0.3,
        sim.pos.z,
        (Math.random() - 0.5) * 9,
        Math.random() * 4,
        (Math.random() - 0.5) * 9,
        [0.88, 0.8, 0.66],
        0.6,
        0.55,
        4,
      );
    w.crowd.cheer(sim.pos);
    snd.cheer();
    if (sim.auto) play.landed = 0.75;
    else ui.ticket(WORDS.find(([s]) => e.score >= s)![1], e.island.place, e.score);
  } else if (e.type === 'stopped') {
    if (sim.flown) play.landed = 0.5;
  } else if (e.type === 'arrived') play.landed = 0.35;
  else if (e.type === 'bonk') {
    snd.bonk();
    inp.buzz(140, 1);
    rig.shake = 1.2;
    play.flash = 'Bonk. The plane is fine';
    w.sparks.burst(sim.pos, 16, 12, [1, 0.9, 0.7], 0.6, 1);
  } else if (e.type === 'skip') {
    if (heightAt(sim.pos.x, sim.pos.z) < 0.3) {
      w.sparks.splash(sim.pos.x, sim.pos.z, 34, 15);
      snd.splash();
    } else snd.chirp();
    rig.shake = 0.6;
  } else if (e.type === 'ditched') {
    if (play.busy) return;
    w.sparks.splash(sim.pos.x, sim.pos.z, 80, 24);
    snd.splash(0.9);
    const i = sim.nearest().island;
    wipe(() => {
      place(i);
      play.flash = 'A fishing boat pulled you out. Good as new';
    });
  } else if (e.type === 'edge') play.flash = 'Open ocean ahead, so the plane is turning back';
  else if (e.type === 'space') {
    if (play.launch || play.busy) return;
    if (!play.space) return void loadSpace();
    play.launch = 1e-4;
    play.busy = true;
    sim.loose = true;
    snd.launch();
    jump.start(startSpace, 1.05);
    inp.buzz(500, 0.6);
  } else if (e.type === 'rolled' && !sim.auto && !sim.ground && near.flung < 14) seen('roll');
};
