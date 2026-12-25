import { clamp, damp, lerp } from './math';
/** Every sound is synthesised, so there is nothing to download. Plucked strings, a flute, a small engine, wind, water and birds. */
type Bed = {
  throttle: number;
  speed: number;
  alt: number;
  running: boolean;
  rain: number;
  quiet: boolean;
  ground: boolean;
  night: number;
  coast: number;
};
type Note = [beat: number, degree: number, length: number];
const LEVEL = 0.72,
  BAR = 4;
// One small tune in two halves. Degrees count up a five-note scale, so it is bright by day and wistful by night.
const A: Note[] = [
  [0, 5, 1.5],
  [1.5, 6, 0.5],
  [2, 7, 2],
  [4, 9, 1],
  [5, 7, 1],
  [6, 6, 2],
  [8, 5, 1.5],
  [9.5, 6, 0.5],
  [10, 7, 1],
  [11, 5, 1],
  [12, 4, 3],
  [16, 5, 1.5],
  [17.5, 6, 0.5],
  [18, 7, 2],
  [20, 9, 1],
  [21, 10, 1],
  [22, 9, 2],
  [24, 7, 1],
  [25, 6, 1],
  [26, 4, 1],
  [27, 6, 1],
  [28, 5, 3],
];
const B: Note[] = [
  [0, 10, 2],
  [2, 9, 1],
  [3, 7, 1],
  [4, 9, 3],
  [8, 7, 1.5],
  [9.5, 6, 0.5],
  [10, 7, 1],
  [11, 9, 1],
  [12, 6, 3],
  [16, 10, 2],
  [18, 11, 1],
  [19, 10, 1],
  [20, 9, 2],
  [22, 7, 2],
  [24, 6, 1],
  [25, 7, 1],
  [26, 6, 1],
  [27, 4, 1],
  [28, 5, 3.5],
];
const ROOTS = [0, 0, 3, 2, 0, 4, 2, 0];
const DAY = [0, 2, 4, 7, 9],
  NIGHT = [0, 3, 5, 7, 10];
export class Sound {
  on = true;
  tune = false;
  night = 0;
  jingle = false;
  private c?: BaseAudioContext;
  private out!: GainNode;
  private mus!: GainNode;
  private amb!: GainNode;
  private fx!: GainNode;
  private verb!: ConvolverNode;
  private noise!: AudioBuffer;
  private strings = new Map<number, AudioBuffer>();
  private eng!: OscillatorNode;
  private eng2!: OscillatorNode;
  private putt!: OscillatorNode;
  private engG!: GainNode;
  private lp!: BiquadFilterNode;
  private wind!: GainNode;
  private windF!: BiquadFilterNode;
  private sea!: GainNode;
  private rain!: GainNode;
  private patter!: GainNode;
  private roll!: GainNode;
  private bug!: GainNode;
  private v = 0;
  private next = 0;
  private beat = 0;
  private bird = 4;
  start(ctx?: BaseAudioContext) {
    // Browsers stay silent, and complain, until somebody has touched the page. A link straight to an island gets here first.
    if (!ctx && !this.c && navigator.userActivation?.hasBeenActive === false) {
      for (const e of ['pointerup', 'keydown'])
        addEventListener(e, () => navigator.userActivation.hasBeenActive && this.start(), { once: true });
      return;
    }
    if (this.c) {
      if ('resume' in this.c) void (this.c as AudioContext).resume();
      return;
    }
    const c = (this.c = ctx ?? new AudioContext());
    this.out = c.createGain();
    this.out.gain.value = this.on ? LEVEL : 0;
    const cp = c.createDynamicsCompressor();
    cp.threshold.value = -18;
    cp.ratio.value = 8;
    cp.attack.value = 0.002;
    this.out.connect(cp).connect(c.destination);
    const n = (this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)),
      d = n.getChannelData(0);
    let br = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      br = (br + 0.06 * w) / 1.06;
      d[i] = w * 0.45 + br * 2.2;
    }
    const bus = (g: number) => {
      const b = c.createGain();
      b.gain.value = g;
      b.connect(this.out);
      return b;
    };
    this.amb = bus(1);
    this.fx = bus(2.2);
    this.mus = bus(this.tune ? 1.5 : 0);
    const ir = c.createBuffer(2, c.sampleRate * 2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const q = ir.getChannelData(ch);
      let l = 0;
      for (let i = 0; i < q.length; i++) {
        const k = i / q.length;
        l = lerp(l, Math.random() * 2 - 1, 0.65 - k * 0.5);
        q[i] = l * Math.pow(1 - k, 2.6);
      }
    }
    this.verb = c.createConvolver();
    this.verb.buffer = ir;
    const vg = c.createGain();
    vg.gain.value = 0.3;
    this.verb.connect(vg).connect(this.out);
    this.mus.connect(this.verb);
    const loop = (type: BiquadFilterType, f: number, q = 0.7) => {
      const s = c.createBufferSource();
      s.buffer = n;
      s.loop = true;
      const b = c.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      const g = c.createGain();
      g.gain.value = 0;
      s.connect(b).connect(g).connect(this.amb);
      s.start(0, Math.random() * 2);
      return [g, b] as const;
    };
    [this.wind, this.windF] = loop('bandpass', 500, 0.5);
    [this.sea] = loop('lowpass', 520);
    [this.rain] = loop('highpass', 3200, 0.3);
    [this.patter] = loop('bandpass', 950, 0.4);
    [this.roll] = loop('lowpass', 160);
    // crickets: a high tone chopped twice, only after dark
    this.bug = c.createGain();
    this.bug.gain.value = 0;
    const cr = c.createOscillator(),
      g1 = c.createGain(),
      g2 = c.createGain(),
      l1 = c.createOscillator(),
      l2 = c.createOscillator();
    cr.frequency.value = 4300;
    l1.type = 'square';
    l1.frequency.value = 21;
    l2.type = 'square';
    l2.frequency.value = 0.9;
    g1.gain.value = g2.gain.value = 0.5;
    const d1 = c.createGain(),
      d2 = c.createGain();
    d1.gain.value = d2.gain.value = 0.5;
    l1.connect(d1).connect(g1.gain);
    l2.connect(d2).connect(g2.gain);
    cr.connect(g1).connect(g2).connect(this.bug).connect(this.amb);
    for (const o of [cr, l1, l2]) o.start();
    // the engine: two soft tones breathing at propeller speed, so it putters instead of buzzing
    this.eng = c.createOscillator();
    this.eng.type = 'triangle';
    this.eng2 = c.createOscillator();
    this.eng2.type = 'sawtooth';
    const sg = c.createGain();
    sg.gain.value = 0.32;
    this.lp = c.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 260;
    this.lp.Q.value = 0.4;
    this.putt = c.createOscillator();
    this.putt.frequency.value = 9;
    const pd = c.createGain(),
      pa = c.createGain();
    pd.gain.value = 0.34;
    pa.gain.value = 0.66;
    this.putt.connect(pd).connect(pa.gain);
    this.engG = c.createGain();
    this.engG.gain.value = 0;
    this.eng.connect(this.lp);
    this.eng2.connect(sg).connect(this.lp);
    this.lp.connect(pa).connect(this.engG).connect(this.amb);
    for (const o of [this.eng, this.eng2, this.putt]) o.start();
    this.next = c.currentTime + 1.2;
  }
  private ramp(p: AudioParam, v: number, k = 0.15) {
    p.setTargetAtTime(v, this.c!.currentTime, k);
  }
  toggle(v = !this.on) {
    this.on = v;
    if (this.c) this.ramp(this.out.gain, v && !document.hidden ? LEVEL : 0, 0.08);
    return v;
  }
  music(v: boolean) {
    this.tune = v;
    if (this.c) this.ramp(this.mus.gain, v ? 1.5 : 0, 0.3);
  }
  hush(h: boolean) {
    if (this.c) this.ramp(this.out.gain, h || !this.on ? 0 : LEVEL, 0.12);
  }
  frame(dt: number, o: Bed) {
    const c = this.c;
    if (!c) return;
    const t = c.currentTime,
      q = o.quiet ? 0.22 : 1;
    this.night = o.night;
    this.v = lerp(this.v, o.running ? 0.12 + o.throttle * 0.88 : 0, damp(2.6, dt));
    const f = 46 + this.v * 44 + o.speed * 0.3;
    this.ramp(this.eng.frequency, f * 2, 0.08);
    this.ramp(this.eng2.frequency, f, 0.08);
    this.ramp(this.putt.frequency, 7 + this.v * 17, 0.1);
    this.ramp(this.lp.frequency, 210 + this.v * 430, 0.1);
    this.ramp(this.engG.gain, (o.running ? 0.05 + this.v * 0.1 : 0) * (o.quiet ? 0.1 : 1), 0.15);
    this.ramp(this.wind.gain, clamp((o.speed - 16) / 62) ** 1.4 * 0.2 * q);
    this.ramp(this.windF.frequency, 300 + o.speed * 10);
    const swell = 0.5 + 0.5 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1);
    this.ramp(
      this.sea.gain,
      (0.05 + swell * 0.09) * (0.25 + o.coast * 0.75) * (1.1 - clamp(o.alt / 130) * 0.9) * (o.quiet ? 0.8 : 1),
      0.3,
    );
    {
      const w = o.rain * (this.jingle ? 0 : 1) * (0.86 + 0.14 * Math.sin(t * 0.9)) * (o.quiet ? 0.55 : 1);
      this.ramp(this.rain.gain, w * 0.16, 0.4);
      this.ramp(this.patter.gain, w * 0.42, 0.4);
      if (w > 0.3 && Math.random() < dt * 14) this.tone(900 + Math.random() * 1400, 500, 0.05, 0.012 + Math.random() * 0.02);
    }
    this.ramp(this.roll.gain, o.ground ? clamp(o.speed / 40) * 0.5 : 0, 0.05);
    this.ramp(this.bug.gain, clamp((o.night - 0.5) * 2) * clamp(1 - o.alt / 60) * 0.012, 0.5);
    this.bird -= dt;
    if (this.bird < 0) {
      this.bird = 5 + Math.random() * 9;
      if (o.night < 0.5 && o.alt < 90 && o.rain < 0.5) this.gull(0.05 * (1 - o.alt / 110));
    }
    while (this.next < t + 0.35) this.play();
  }
  /** Schedules the tune one beat at a time: strings carry it, the flute answers on the second pass, then it rests. */
  private play() {
    const dark = this.night > 0.5,
      spb = dark ? 0.78 : 0.64,
      len = 32,
      form = Math.floor(this.beat / len) % 5,
      b = this.beat % len,
      t = this.next,
      scale = dark ? NIGHT : DAY,
      key = dark ? 57 : 60,
      hz = (deg: number, oct = 0) => 440 * 2 ** ((key - 69 + scale[((deg % 5) + 5) % 5] + 12 * (Math.floor(deg / 5) + oct)) / 12);
    if (form < 4) {
      const root = ROOTS[Math.floor(b / BAR)];
      if (this.jingle && this.tune)
        for (const h of [0, 0.5]) {
          const at = t + h * spb - this.c!.currentTime,
            g = h ? 0.5 : 1;
          for (const p of [5200, 6700, 7900]) this.tone(p, p * 0.99, 0.13, 0.007 * g, 'sine', at);
          this.hiss(0.05, 0.05 * g, 7000, 'highpass', at);
        }
      if (!this.up) {
        if (b % 4 === 0) this.string(hz(root, -1), t, 0.34, 3.4);
        if (b % 4 === 2) this.string(hz(root + 2, -1), t, 0.17, 2.4);
      }
      this.string(hz(root + [0, 2, 3, 2][b % 4]), t + spb / 2, 0.09 + (b % 4 === 1 ? 0.04 : 0), 1.8);
      const lead = form === 2 ? B : A;
      for (const [n, d, l] of lead)
        if (Math.floor(n) === b) {
          const at = t + (n - b) * spb;
          if (form === 1 || form === 3) this.flute(hz(d), at, l * spb * 0.94, 0.075);
          if (form !== 1) this.string(hz(d), at, 0.25, 2.8);
        }
    }
    /* a rest is silent: one low note on its own sounds like something going wrong */ this.beat++;
    this.next += spb;
  }
  /** Karplus-Strong: a burst of noise chasing itself round a short loop sounds like a plucked string. */
  private string(f: number, t: number, g: number, d: number, bus: AudioNode = this.mus) {
    const c = this.c!,
      slot = Math.round(Math.log2(f / 110) * 4),
      base = 110 * 2 ** (slot / 4);
    let b = this.strings.get(slot);
    if (!b) {
      const sr = c.sampleRate,
        n = Math.floor(sr * 3),
        P = sr / base - 0.5,
        N = Math.floor(P),
        fr = P - N;
      b = c.createBuffer(1, n, sr);
      const x = b.getChannelData(0),
        L = new Float32Array(N + 2);
      let s = 0;
      for (let i = 0; i < N + 2; i++) {
        s = lerp(s, Math.random() * 2 - 1, 0.55);
        L[i] = s;
      }
      const keep = 0.9975 - Math.min(0.006, base / 160000);
      for (let i = 0; i < n; i++) {
        const a = i - N,
          u = i < N + 2 ? L[i] : x[a] * (1 - fr) + x[a - 1] * fr,
          w = i < N + 2 ? 0 : x[a - 1] * (1 - fr) + x[Math.max(0, a - 2)] * fr;
        x[i] = i < N + 2 ? u * 0.9 : (u * 0.62 + w * 0.38) * keep;
      }
      this.strings.set(slot, b);
    }
    const s = c.createBufferSource(),
      e = c.createGain();
    s.buffer = b;
    s.playbackRate.value = f / base;
    e.gain.setValueAtTime(g, t);
    e.gain.setTargetAtTime(0.0001, t + d * 0.45, d * 0.22);
    s.connect(e).connect(bus);
    s.start(t);
    s.stop(t + d);
  }
  private flute(f: number, t: number, d: number, g: number) {
    const c = this.c!,
      o = c.createOscillator(),
      h = c.createOscillator(),
      hg = c.createGain(),
      e = c.createGain(),
      l = c.createOscillator(),
      lg = c.createGain();
    o.type = 'sine';
    h.type = 'triangle';
    hg.gain.value = 0.22;
    o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    h.frequency.value = f * 2;
    l.frequency.value = 5.1;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.6, d));
    l.connect(lg);
    lg.connect(o.frequency);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + 0.09);
    e.gain.setTargetAtTime(g * 0.75, t + 0.12, 0.3);
    e.gain.setTargetAtTime(0, t + d, 0.09);
    o.connect(e);
    h.connect(hg).connect(e);
    e.connect(this.mus);
    for (const x of [o, h, l]) {
      x.start(t);
      x.stop(t + d + 0.7);
    }
  }
  private gull(g: number) {
    const n = 2 + Math.floor(Math.random() * 3),
      p = 0.9 + Math.random() * 0.25;
    for (let i = 0; i < n; i++) {
      this.tone(1350 * p, 900 * p, 0.24, g, 'triangle', i * 0.3);
      this.tone(2050 * p, 1500 * p, 0.2, g * 0.3, 'sine', i * 0.3 + 0.02);
    }
  }
  private tone(f0: number, f1: number, d: number, g: number, type: OscillatorType = 'sine', at = 0) {
    const c = this.c;
    if (!c) return;
    const t = c.currentTime + at,
      o = c.createOscillator(),
      e = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + 0.006);
    e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e);
    e.connect(this.fx);
    e.connect(this.verb);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  private hiss(d: number, g: number, f: number, type: BiquadFilterType = 'bandpass', at = 0, f1 = f) {
    const c = this.c;
    if (!c) return;
    const t = c.currentTime + at,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      e = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    b.type = type;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(f1, t + d);
    e.gain.setValueAtTime(g, t);
    e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b).connect(e).connect(this.fx);
    s.start(t, Math.random());
    s.stop(t + d);
  }
  private pluck(f: number, at = 0, g = 0.35) {
    if (this.c) {
      const e = this.out;
      this.string(f, this.c.currentTime + at, g, 2.2, e);
    }
  }
  tap() {
    this.tone(620, 440, 0.07, 0.12);
    this.hiss(0.02, 0.3, 2600);
  }
  tick() {
    this.hiss(0.03, 0.4, 3000);
  }
  page() {
    this.hiss(0.22, 0.45, 1500, 'bandpass', 0, 4200);
  }
  drum(g = 0.8, at = 0) {
    this.tone(150, 50, 0.45, g, 'sine', at);
    this.hiss(0.08, g * 0.35, 700, 'lowpass', at);
  }
  stamp() {
    this.drum(0.85);
    [0, 4, 7, 12].forEach((n, i) => this.pluck(392 * 2 ** (n / 12), 0.2 + i * 0.09));
  }
  /** Landing lanterns climb a scale, so you hear yourself getting closer. */
  gate(i: number) {
    const f = 523.25 * 2 ** ([0, 2, 4, 7, 12][i] / 12);
    this.tone(f, f, 0.9, 0.16);
    this.tone(f * 2.76, f * 2.76, 0.35, 0.04);
  }
  cheer() {
    for (let i = 0; i < 26; i++)
      this.hiss(0.05, 0.14 + Math.random() * 0.16, 1100 + Math.random() * 900, 'bandpass', 0.15 + Math.random() * 1.3);
  }
  poof() {
    this.hiss(0.5, 0.2, 900, 'lowpass', 0, 240);
  }
  rev() {
    this.tone(60, 130, 0.7, 0.16, 'triangle');
    this.hiss(0.35, 0.14, 700, 'lowpass', 0, 200);
  }
  chirp() {
    const t = this.c?.currentTime ?? 0;
    if (t - this.touched < 2.5) return;
    this.touched = t;
    this.hiss(0.18, 0.2, 2100, 'bandpass', 0, 1000);
    this.tone(110, 70, 0.12, 0.1);
  }
  private touched = -9;
  splash(g = 0.5) {
    this.hiss(0.9, g, 1800, 'lowpass', 0, 300);
  }
  bonk() {
    this.tone(250, 80, 0.26, 0.42, 'triangle');
    this.hiss(0.15, 0.25, 500, 'lowpass');
  }
  roar() {
    this.tone(120, 44, 1.7, 0.34, 'sawtooth');
    this.tone(181, 60, 1.5, 0.15, 'sawtooth', 0.06);
    this.hiss(1.6, 0.22, 500, 'bandpass', 0, 160);
  }
  whale() {
    this.tone(210, 480, 1.1, 0.2);
    this.tone(480, 170, 1.7, 0.2, 'sine', 1);
  }
  boom(k = 1) {
    this.tone(70, 28, 1.8, 0.6 * k);
    this.hiss(1.6, 0.4 * k, 300, 'lowpass', 0, 60);
  }
  bang(at = 0) {
    this.hiss(0.7, 0.26, 1400, 'lowpass', at, 200);
    this.tone(110, 40, 0.4, 0.35, 'sine', at);
  }
  /** A firework some way off: it arrives late and dull. */
  shell(far: number) {
    this.hiss(0.9, 0.2 * (1 - far), 700, 'lowpass', far * 0.7, 90);
    this.tone(84, 34, 0.5, 0.2 * (1 - far), 'sine', far * 0.7);
  }
  whoosh() {
    this.hiss(0.6, 0.6, 500, 'bandpass', 0, 2600);
  }
  thunder(far: number) {
    this.hiss(2.6, 1.5 * (1 - far * 0.5), 260, 'lowpass', 0, 55);
    this.hiss(1.6, 0.9 * (1 - far * 0.5), 180, 'lowpass', 0.35, 50);
    if (far < 0.4) this.hiss(0.25, 0.7, 1500, 'lowpass', 0, 300);
    this.tone(58, 30, 2, 0.28);
  }
  /** The air runs out: everything drops to silence, then a low hum and the tune from far away. */
  space(v: boolean) {
    this.up = v;
    const c = this.c;
    if (!c) return;
    const t = c.currentTime,
      g = this.out.gain;
    if (!this.hum) {
      this.hum = c.createGain();
      this.hum.gain.value = 0;
      this.hum.connect(this.out);
      this.hum.connect(this.verb);
      for (const [f, k, l] of [
        [55, 0.5, 0.05],
        [82.6, 0.3, 0.07],
        [164.6, 0.08, 0.11],
        [220.9, 0.05, 0.083],
      ]) {
        const o = c.createOscillator(),
          a = c.createGain(),
          m = c.createOscillator(),
          d = c.createGain();
        o.frequency.value = f;
        a.gain.value = k;
        m.frequency.value = l;
        d.gain.value = k * 0.12;
        m.connect(d).connect(a.gain);
        o.connect(a).connect(this.hum);
        o.start();
        m.start();
      }
    }
    this.hum.gain.cancelScheduledValues(t);
    this.hum.gain.setTargetAtTime(v ? 0.09 : 0, t + (v ? 1.4 : 0), v ? 1.6 : 0.2);
    this.amb.gain.setTargetAtTime(v ? 0.4 : 1, t, 0.05);
    if (v && this.on) {
      g.cancelScheduledValues(t);
      g.setValueAtTime(0, t);
      g.setValueAtTime(0, t + 0.9);
      g.linearRampToValueAtTime(LEVEL, t + 2.6);
    }
  }
  private hum?: GainNode;
  up = false;
  launch() {
    this.hiss(1.5, 0.45, 300, 'bandpass', 0, 5200);
    this.tone(110, 392, 1.25, 0.14, 'triangle');
  }
  reentry() {
    this.hiss(1.6, 0.4, 1500, 'bandpass', 0, 300);
  }
  found() {
    [0, 7, 12].forEach((n, i) => this.pluck(329.6 * 2 ** (n / 12), i * 0.13, 0.28));
  }
  /** Fire catching, frost, metal tearing, an engine lighting. */
  ignite() {
    this.hiss(0.7, 0.35, 500, 'bandpass', 0, 1700);
    this.hiss(1.4, 0.12, 900, 'highpass', 0.1);
  }
  cool() {
    this.hiss(1.1, 0.4, 5200, 'highpass', 0, 2200);
    this.tone(1500, 700, 0.5, 0.04);
  }
  rip() {
    this.tone(180, 42, 0.5, 0.4, 'sawtooth');
    this.hiss(0.6, 0.45, 1600, 'bandpass', 0, 260);
    for (let i = 0; i < 5; i++) this.tone(900 + Math.random() * 900, 400, 0.12, 0.05, 'triangle', 0.08 + i * 0.07);
  }
  clank() {
    this.tone(520, 300, 0.09, 0.1, 'triangle');
    this.hiss(0.05, 0.15, 2400);
  }
  jump() {
    this.hiss(0.9, 0.35, 400, 'bandpass', 0, 4200);
    this.tone(90, 420, 0.7, 0.14, 'triangle');
  }
  settle() {
    this.hiss(0.9, 0.24, 700, 'lowpass', 0, 160);
    this.tone(90, 60, 0.2, 0.12);
  }
  fall() {
    this.tone(160, 32, 3.2, 0.34);
    this.hiss(3.2, 0.25, 1400, 'bandpass', 0, 90);
  }
  /** A horn for whatever you are driving: two notes, slightly apart, like the real thing. */
  horn(kind: 'plane' | 'ship' | 'car' | 'sub') {
    const [a, b, d, type] = (
      {
        plane: [330, 415, 0.34, 'sawtooth'],
        ship: [220, 277, 0.6, 'sawtooth'],
        car: [440, 554, 0.26, 'square'],
        sub: [131, 165, 1.1, 'triangle'],
      } as const
    )[kind];
    const g = kind === 'sub' ? 0.3 : 0.075;
    for (const at of kind === 'car' ? [0, 0.17] : [0]) {
      this.tone(a, a * 0.985, d, g, type, at);
      this.tone(b, b * 0.985, d, g, type, at);
      this.tone(a / 2, a / 2, d, g * 0.8, 'triangle', at);
    }
  }
  /** Somebody small calling from under the ground. */
  beep(k: number) {
    this.tone(620 + k * 520, 620 + k * 520, 0.09, 0.07 + k * 0.05, 'sine');
  }
  thump(k: number) {
    this.tone(120, 48, 0.22, 0.12 + k * 0.3);
    this.hiss(0.18, 0.1 + k * 0.2, 420, 'lowpass');
  }
  win() {
    [0, 4, 7, 12, 16].forEach((n, i) => this.pluck(392 * 2 ** (n / 12), i * 0.1));
  }
}
