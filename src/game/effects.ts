import { VOLCANO, heightAt } from '../world/islands';
import { U } from '../world/time';
import { seen } from './encounters';
import { puff } from './party';
import { V, fire, inp, plane, play, rig, say, sim, snd, touch, trouble, w } from './state';

const tip = V(0, 0, 0),
  front = V(0, 0, 0);

/** Small things that make it feel alive: dust, tyre smoke, exhaust, clouds that burst when you fly through them. */
const fx = { rev: false, cloud: new Map<object, number>(), acc: 0 };

export const effects = (dt: number) => {
  const P = sim.pos,
    g = plane.g,
    fast = !rig.shot && !sim.frozen;
  sim.forward(front);
  if (sim.ground && sim.throttle > 0.05 && !fx.rev && fast) {
    fx.rev = true;
    snd.rev();
    puff(P.x + front.x * 3, P.y + 1.6, P.z + front.z * 3, 14, 5, [0.93, 0.9, 0.84], 0.7, 0.9);
  }
  if (sim.ground && sim.speed < 0.5 && sim.throttle < 0.02) fx.rev = false;
  if (!fast) return;
  fx.acc += dt;
  const go = fx.acc > 0.045;
  if (go) fx.acc = 0;
  if (go && sim.ground && sim.speed > 5) {
    const off = !sim.runwayAt(),
      brake = sim.accel < -6;
    if (off || brake || sim.throttle > 0.3)
      for (const s of [-1, 1])
        puff(
          P.x - front.x * 1.5 + s * front.z * 1.4,
          P.y + 0.1,
          P.z - front.z * 1.5 - s * front.x * 1.4,
          1,
          brake ? 5 : 3.5,
          off ? [0.8, 0.72, 0.5] : [0.9, 0.88, 0.84],
          brake ? 0.75 : 0.5,
          0.55,
        );
  }
  if (go && !sim.ground && sim.boost > 0.5) {
    const p = g.localToWorld(tip.set(Math.random() > 0.5 ? 1 : -1, 1.5, -1.5));
    w.sparks.emit(p.x, p.y, p.z, front.x * 14, 1, front.z * 14, [0.98, 0.94, 0.86], 0.55, 0.65, -2);
  }
  if (sim.ground) return;
  const agl = P.y - Math.max(0, heightAt(P.x, P.z));
  if (go && agl < 9 && heightAt(P.x, P.z) > 0.3 && !sim.runwayAt())
    puff(P.x - front.x * 5, P.y - agl + 0.3, P.z - front.z * 5, 1, 7, [0.95, 0.62, 0.68], 0.36, 1.1);
  for (const c of w.clouds.children) {
    const d = c.position;
    if (
      Math.abs(d.y + 3 - P.y) > 9 ||
      Math.abs(d.x - P.x) > 30 ||
      Math.abs(d.z - P.z) > 11 ||
      play.time - (fx.cloud.get(c) ?? -99) < 5
    )
      continue;
    fx.cloud.set(c, play.time);
    snd.poof();
    rig.shake = Math.max(rig.shake, 0.3);
    puff(P.x + front.x * 6, P.y + 1, P.z + front.z * 6, 46, 26, [1, 0.97, 0.9], 1.7, 1);
  }
};

/** Through the volcano you catch fire. The sea, the rain or the ground puts it out. */
export const burning = (dt: number) => {
  const P = sim.pos,
    vd = Math.hypot(P.x - VOLCANO.x, P.z - VOLCANO.z);
  trouble.update(dt, 0);
  if (play.mode === 'fly' && !sim.ground && !sim.frozen && !sim.auto && !play.busy && vd < 25 && P.y < 118 && trouble.ignite()) {
    snd.ignite();
    rig.shake = 1;
    sim.vy = Math.max(sim.vy, 14);
    inp.buzz(120, 0.7);
    say(touch ? 'You are on fire. Skim the sea to put it out' : 'You are on fire. Fly low and touch the sea to put it out');
    setTimeout(() => seen('fire'), 900);
  }
  if (trouble.fire) {
    const sea = P.y < 5.5 && heightAt(P.x, P.z) < 0.3,
      wet = U.uRain.value > 0.6;
    if (sea || wet || sim.ground || play.mode !== 'fly' || trouble.t > 26) {
      const quiet = trouble.t > 26;
      trouble.chill();
      trouble.ice = 1;
      if (play.mode === 'fly' && !quiet) {
        snd.cool();
        for (let i = 0; i < 70; i++)
          w.sparks.emit(
            P.x + (Math.random() - 0.5) * 6,
            P.y + 1,
            P.z + (Math.random() - 0.5) * 6,
            (Math.random() - 0.5) * 12,
            6 + Math.random() * 12,
            (Math.random() - 0.5) * 12,
            [0.96, 0.96, 0.94],
            1.3,
            1.5,
            -2,
          );
        say(sea ? 'The sea put it out' : wet ? 'The rain put it out' : 'Out. The ground crew had a bucket');
      }
    } else {
      sim.forward(front);
      if (Math.random() < dt * 70)
        w.sparks.emit(
          P.x - front.x * 6 + (Math.random() - 0.5) * 3,
          P.y + 2,
          P.z - front.z * 6 + (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 4,
          4 + Math.random() * 4,
          (Math.random() - 0.5) * 4,
          Math.random() < 0.45 ? [1, 0.5, 0.1] : [0.24, 0.22, 0.28],
          1.5,
          1.1,
          -5,
        );
    }
  }
  fire.update(dt, trouble.fire);
};
