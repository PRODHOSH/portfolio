import { Group, type Material } from 'three';
import { damp, lerp } from '../core/math';
import { PLATEAU, RUN, toWorld, type Island } from './islands';
import { Kit } from './kit';

/** Five pairs of lanterns that rise out of the air along the glide path. Fly between them and you are lined up. */
const N = 5,
  OUT = (j: number) => RUN.hl + 40 + j * 44;
export class Guide {
  g = new Group();
  private gates: Group[] = [];
  private key = '';
  private on = 0;
  private last = 1e9;
  private at: Island | null = null;
  private dir = 1;
  constructor(mat: Material) {
    for (let j = 0; j < N; j++) {
      const k = new Kit(),
        w = 8.5 + j * 1.5;
      for (const s of [-1, 1]) {
        k.ball(0, 0, s * w, 1.25, 1.55, 1.25, j % 2 ? '#ffc04d' : '#ff7a3d', { glow: 1, id: 0.6 });
        for (const y of [-1.5, 1.2]) k.cyl(0, y, s * w, 0.75, 0.32, '#2c2438', { seg: 12, id: 0.2 });
        k.rod([0, -1.5, s * w], [0, -3, s * w], 0.09, '#c43d1c');
      }
      const G = new Group();
      G.add(k.mesh(mat));
      G.traverse((o) => {
        o.castShadow = false;
      });
      this.gates.push(G);
      this.g.add(G);
    }
    this.g.visible = false;
  }
  /** Returns the gate just passed (0 is the first one you meet), or -1. */
  update(t: number, dt: number, ap: { island: Island; dir: number; along: number } | null) {
    const key = ap ? ap.island.id + ap.dir : '';
    if (key && key !== this.key && this.on < 0.05) {
      this.key = key;
      this.at = ap!.island;
      this.dir = ap!.dir;
      this.last = ap!.along;
    }
    this.on = lerp(this.on, ap && key === this.key ? 1 : 0, damp(ap ? 3 : 5, dt));
    if (this.on < 0.02 && !ap) this.key = '';
    this.g.visible = this.on > 0.02;
    if (!this.g.visible || !this.at) return -1;
    const i = this.at;
    let hit = -1;
    this.gates.forEach((G, j) => {
      const d = OUT(j),
        [x, z] = toWorld(i, -this.dir * d, i.rz),
        beat = Math.sin(t * 5 + j * 1.1),
        gone = this.last < d + 4 ? 0 : 1;
      if (ap && key === this.key && this.last >= d && ap.along < d) hit = N - 1 - j;
      G.position.set(x, PLATEAU + (d - 34) * 0.17 + 0.8 + Math.sin(t * 1.3 + j) * 0.35, z);
      G.rotation.y = i.rot;
      const s = lerp(G.scale.x, this.on * gone * (1 + Math.max(0, beat) * 0.16) + 0.001, damp(9, dt));
      G.scale.setScalar(s);
    });
    if (ap && key === this.key) this.last = ap.along;
    return hit;
  }
  /** World position of a passed gate, for a little burst. */
  pos(hit: number) {
    return this.gates[N - 1 - hit].position;
  }
}
