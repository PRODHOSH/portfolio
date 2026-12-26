import { clamp } from '../core/math';
import type { Controls } from '../flight/sim';
import { type Island, VOLCANO, heightAt } from '../world/islands';
import { U, tickMood } from '../world/time';
import { WAVE } from '../world/world';
import { bottles } from './bottles';
import { burning, effects } from './effects';
import { handle, meet } from './encounters';
import { hints } from './hints';
import { loadSpace } from './orbit';
import { PAPER, hanabi } from './party';
import { V, guide, inp, jump, plane, play, post, ribbons, rig, sim, snd, ui, w } from './state';
import { explore, here, nextTarget } from './travel';
import { hours, nextTime, weatherStep } from './weather';

/** One frame: move everything on by dt, then draw it. */
const tip = V(0, 0, 0),
  focus = V(0, 0, 0),
  front = V(0, 0, 0);
/** The island we were last over, so its name is announced once. */
let over: Island | null = null;

/** On the title screen the plane flies along beside the camera, so you can see what you are getting. It leans after the pointer. */
const fwd = V(0, 0, 0),
  side = V(0, 0, 0),
  lean = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', (e) => {
  lean.tx = e.clientX / innerWidth - 0.5;
  lean.ty = e.clientY / innerHeight - 0.5;
});
const showOff = (dt: number) => {
  const cam = rig.cam.position,
    t = play.time,
    up = rig.portrait,
    d = up ? 44 : 40,
    half = Math.tan((rig.cam.fov * Math.PI) / 360) * d,
    k = Math.min(1, dt * 2.5);
  lean.x += (lean.tx - lean.x) * k;
  lean.y += (lean.ty - lean.y) * k;
  rig.cam.getWorldDirection(fwd);
  side.set(-fwd.z, 0, fwd.x).normalize();
  const x = (up ? 0.16 : 0.66) + Math.sin(t * 0.37) * 0.03 + lean.x * 0.08,
    y = (up ? -0.57 : 0.4) + Math.sin(t * 0.8) * 0.035 - lean.y * 0.08,
    g = plane.g;
  g.position
    .copy(cam)
    .addScaledVector(fwd, d)
    .addScaledVector(side, x * half * rig.cam.aspect);
  g.position.y += y * half;
  const roll = Math.sin(t * 0.55) * 0.12 + lean.x * 0.55 + 0.42;
  g.rotation.set(Math.sin(t * 0.8 + 1) * 0.05 + lean.y * 0.3, Math.atan2(side.x, side.z) + 0.5 - lean.x * 0.5, roll, 'YXZ');
  g.updateMatrixWorld();
  plane.update(dt, { throttle: 0.9, speed: 50, turn: roll * 2, pitch: 0, ground: false });
};

/** Move the model to where the simulation says the plane is. */
export const pose = (dt: number, c: Controls) => {
  if (play.mode === 'title' && rig.shot) return showOff(dt);
  const g = plane.g;
  g.position.copy(sim.pos);
  g.position.y -= Math.max(0, sim.bounce) * 0.25;
  const e = sim.rollT ? sim.rollT * sim.rollT * (3 - 2 * sim.rollT) * Math.PI * 2 * sim.rollDir : 0,
    buzz = sim.ground && sim.throttle > 0.1 ? Math.sin(play.time * 70) * 0.006 : 0;
  g.rotation.set(-sim.pitch + (sim.ground ? clamp(-sim.accel * 0.0032, -0.03, 0.06) : 0), sim.yaw, -sim.bank - e + buzz, 'YXZ');
  g.updateMatrixWorld();
  plane.update(dt, {
    throttle: play.mode === 'explore' ? 0.02 : 0.12 + sim.throttle * 0.88,
    speed: sim.speed,
    turn: c.turn || clamp(sim.bank * -1.2, -1, 1),
    pitch: c.pitch,
    ground: sim.ground,
  });
};

let adrift = false;
export const step = (dt: number) => {
  play.time += dt;
  play.frame++;
  tickMood(dt);
  if (!ui.modal) inp.pads(play.mode);
  if (play.mode !== 'title') rig.peek(inp.look.x, inp.look.y, inp.look.z);
  inp.look.x = inp.look.y = inp.look.z = 0;
  const pause = ui.modal;
  inp.enabled = !pause && play.mode === 'fly';
  const c = inp.enabled && !play.busy ? inp.read(sim.ground) : { turn: 0, pitch: 0, power: 0, brake: false, roll: 0 };
  if (play.space?.on) {
    U.uTime.value = play.time;
    post.mat.uniforms.speed.value = post.mat.uniforms.glass.value = 0;
    return play.trip!.step(dt, play.busy ? { ...c, turn: 0, pitch: 0 } : c, pause);
  }
  if (play.launch) {
    c.pitch = c.power = 1;
    play.launch += dt;
    if (!rig.calm) rig.shake = Math.max(rig.shake, play.launch * 0.9);
    sim.speed = Math.min(84, sim.speed + dt * 30);
  } else if (sim.pos.y > 100 && play.mode === 'fly') void loadSpace();
  play.space?.tick();
  if (!pause && play.mode !== 'title') {
    const n = Math.max(1, Math.ceil(dt / 0.0085));
    for (let i = 0; i < n; i++) sim.step(dt / n, i ? { ...c, roll: 0 } : c);
    for (const e of sim.ev.splice(0)) handle(e);
    meet(dt);
    if (play.landed > 0 && (play.landed -= dt) <= 0) {
      const i = here();
      if (i && play.mode === 'fly') explore(i);
    }
    if (play.mode === 'fly') {
      hours.since += dt;
      if (hours.since > 115 && !hours.held) nextTime();
    }
  }
  if (play.mode !== 'title') hints(dt, !!(c.turn || c.pitch || c.power || c.brake));
  const drift = play.mode === 'fly' && !sim.ground && !sim.auto && play.idle > 5;
  if (drift !== adrift) document.body.classList.toggle('adrift', (adrift = drift));
  pose(dt, c);
  {
    const hit = guide.update(play.time, dt, play.mode === 'fly' && !rig.shot ? sim.approach() : null);
    if (hit >= 0) {
      snd.gate(hit);
      inp.buzz(12, 0.15);
      const p = guide.pos(hit);
      w.sparks.burst(p, 22, 9, PAPER[1], 0.7, 0.5, 4);
    }
  }
  if (play.mode !== 'title') effects(dt);
  bottles(dt);
  hanabi(dt);
  burning(dt);
  weatherStep(dt);
  rig.update(sim, dt, play.time);
  jump.update(dt, rig.cam);
  if (play.space?.on) return;
  ribbons.forEach((x, i) =>
    x.update(
      dt,
      plane.g.localToWorld(tip.copy(plane.tips[i])),
      sim.ground ? 0 : clamp(Math.abs(sim.bank) * 1.1 - 0.25 + (sim.speed - 58) / 26 + (sim.rollT ? 0.8 : 0), 0, 0.85),
      rig.cam.position,
    ),
  );
  if (!sim.ground && sim.pos.y < 9 && heightAt(sim.pos.x, sim.pos.z) < 0 && sim.speed > 24) {
    sim.forward(front);
    for (const s of [-1, 1])
      w.sparks.emit(
        sim.pos.x - front.x * 3 + s * front.z * 1.4,
        0.3,
        sim.pos.z - front.z * 3 - s * front.x * 1.4,
        s * front.z * 9,
        5 + Math.random() * 4,
        -s * front.x * 9,
        [0.97, 0.93, 0.83],
        0.75,
        0.9,
        20,
      );
  }
  if (w.volcano.update(play.time, dt, w.sparks)) {
    const far = Math.hypot(sim.pos.x - VOLCANO.x, sim.pos.z - VOLCANO.z);
    if (play.mode !== 'title' && far < 420) {
      snd.boom(1 - far / 520);
      rig.shake = Math.max(rig.shake, 0.35);
    }
  }
  focus.copy(rig.shot ? rig.shot.look : sim.pos);
  if (rig.shot && play.mode === 'title') focus.set(WAVE.x, 0, WAVE.z + 40);
  w.speed = sim.speed;
  w.update(play.time, dt, rig.cam, sim.pos, sim.yaw, !sim.ground, focus);
  post.mat.uniforms.speed.value = rig.calm || sim.ground || rig.shot ? 0 : clamp((sim.speed - 73) / 20) * 0.7;
  if (play.mode === 'fly') {
    const n = sim.nearest(),
      o = n.d < 46 ? n.island : null;
    if (o && o !== over && !sim.ground && play.air > 3) {
      ui.banner(o);
      snd.page();
    }
    if (o || n.d > 90) over = o;
    if (sim.ground && n.d < 0) over = n.island;
    if (!play.chosen && play.frame % 60 === 0) nextTarget();
  }
  if (play.mode !== 'title')
    ui.frame(
      {
        cam: rig.cam,
        x: sim.pos.x,
        y: sim.pos.y,
        z: sim.pos.z,
        yaw: sim.yaw,
        speed: sim.speed,
        throttle: sim.throttle,
        target: sim.auto?.island ?? play.target,
        auto: !!sim.auto,
        labels: play.mode === 'fly' && !pause,
      },
      play.frame,
    );
  snd.frame(dt, {
    throttle: sim.throttle,
    speed: sim.speed,
    alt: sim.pos.y,
    running: play.mode !== 'title',
    rain: U.uRain.value,
    quiet: play.mode === 'explore' || pause,
    ground: sim.ground,
    night: U.uNight.value,
    coast: clamp(1 - sim.nearest().d / 260),
  });
};

export const draw = () => {
  const u = post.mat.uniforms;
  jump.calm = sim.calm = rig.calm;
  u.warp.value = jump.warp;
  u.dim.value = jump.dim;
  post.render(play.space?.on ? play.trip!.scene : w.scene, rig.cam);
};
