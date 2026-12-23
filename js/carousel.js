// L'image du grand manège (natives.js) : six chevaux de bois sur deux roues, leur galop, et la fête quand tous sont éveillés.
// `w` est le monde (scene.js), `g` ce que cette nuit garde d'une image à l'autre.
import { Mesh } from '../vendor/three.min.js';
import { horse } from './clockwork.js';
import { GALLOP, RIDE_R } from './natives.js';
import { waveAt } from './shaders.js';
import { CREAM, FOAM, GOLD, WARM, arr } from './fx.js';

const spread = (k) => (Math.random() - 0.5) * k;
const COLS = ['#ff7a8c', '#5fd0c8', '#ffcf5c', '#b08cff', '#7ab0ff', '#8fe07a'].map(arr);
const BULBS = 18;

export const manege = {
  draw(w, night, g, dt) {
    const t = w.time;
    g.garland ??= 0;
    const awake = night.horses.filter((o) => o.t > 0).length;
    g.garland += (awake / night.horses.length - g.garland) * Math.min(1, dt * 1.5);
    // Une guirlande d'ampoules le long de chaque piste : elles s'allument à mesure que les chevaux s'éveillent
    for (const [rim, turn] of [[night.horses[0].rim, 1], [night.horses[1].rim, -1]]) {
      for (let i = 0; i < BULBS; i++) {
        const a = (i / BULBS) * Math.PI * 2 + t * 0.05 * turn;
        const on = (i / BULBS) * 0.999 < g.garland ? 0.55 + 0.45 * Math.sin(t * 6 - i * 0.9 * turn) : 0.12;
        const [x, z] = [Math.cos(a) * rim, Math.sin(a) * rim];
        w.glow.put(x, waveAt(x, z, t) + 0.9, z, 1.1 + on * 0.7, on > 0.2 ? COLS[i % 6] : WARM, on);
      }
    }
    night.horses.forEach((o, i) => {
      const mesh = (g.parts[i] ??= w.add(new Mesh(w.model(`cheval-${i}`, () => horse(i)), w.objMat({ base: 1.7 }))));
      const col = COLS[i % 6];
      const beat = t * (3 + 5 * o.wake) + i * 1.7;
      const y = waveAt(o.x, o.y, t) * 0.5;
      mesh.rotation.order = 'YXZ';
      mesh.position.set(o.x, y + 0.25 + (0.35 + 0.95 * o.wake) * (0.5 + 0.5 * Math.sin(beat)), o.y);
      mesh.rotation.set(0, -o.h, Math.cos(beat) * (0.05 + 0.13 * o.wake));
      mesh.scale.setScalar(1.12);
      const [c, n] = [Math.cos(o.h), Math.sin(o.h)];
      if (o.t <= 0) {
        // Endormi : un rond qui respire dit où poser la lumière
        const k = (t * 0.5 + i / 6) % 1;
        w.glow.put(o.x, 0.8, o.y, 2.8 + k * 3, o.held > 0 ? CREAM : col, (o.held > 0 ? 1 : 0.65) * (1 - k * 0.8), 2);
        w.glow.put(o.x, 4, o.y, 5, col, 0.3);
        w.addSeaGlow(o.x, o.y, 9, 0.4, col);
        return;
      }
      const left = night.fair ? 1 : Math.min(1, o.t / 4); // il pâlit avant de se rendormir
      w.glow.put(o.x, 0.7, o.y, RIDE_R * (0.97 + 0.03 * Math.sin(beat)), GOLD, 0.4 * left, 2);
      w.glow.put(o.x, 4.5, o.y, 8, col, 0.45 * left);
      w.addSeaGlow(o.x, o.y, RIDE_R * 1.6, 0.6 * left, WARM);
      if (!night.fair && o.t < GALLOP * 0.35) w.glow.put(o.x, 0.8, o.y, 3.4 + Math.sin(t * 9) * 0.5, CREAM, 0.8, 2);
      if (Math.random() < dt * 26) w.glow.add({ x: o.x - c * 2 + spread(1.5), y: 0.6 + Math.random() * 3, z: o.y - n * 2 + spread(1.5), vy: 0.6, size: 0.8, grow: -0.35, life: 1.3, color: Math.random() < 0.4 ? GOLD : col, alpha: 0.95 });
      if (Math.sin(beat) < -0.8 && Math.random() < dt * 40) w.soft.add({ x: o.x + spread(2), y: 0.3, z: o.y + spread(2), vx: spread(4), vz: spread(4), vy: 3, grav: 12, size: 0.28, life: 0.6, color: FOAM, alpha: 0.85, kind: 1 });
    });
    if (!(g.party > 0)) return;
    // La fête : des confettis, et des étincelles aux ampoules
    g.party -= dt;
    for (let i = 0; i < 3; i++) w.soft.add({ x: spread(night.hw * 1.9), y: 15, z: spread(night.hh * 1.9), vx: spread(3), vz: spread(3), vy: -2, grav: 1.2, size: 0.34, life: 4.2, color: COLS[(Math.random() * 6) | 0], alpha: 1 });
  },
  handle(w, g, e) {
    if (e.type === 'hennit') {
      w.ring(e.x, e.y, GOLD, 2, 16, 0.8);
      for (let i = 0; i < 18; i++) w.spark(e.x + spread(3), 2 + Math.random() * 3, e.y + spread(3), i % 3 ? GOLD : CREAM);
    } else if (e.type === 'enfourche') w.ring(e.x, e.y, GOLD, 2, 8, 0.6);
    else if (e.type === 'manege') {
      g.party = 9;
      for (let i = 0; i < 3; i++) w.ring(0, 0, [GOLD, COLS[0], CREAM][i], 12, 50 + i * 14, 1.4 + i * 0.4);
    }
  },
};
