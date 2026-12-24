// Les traits du vent : ils montrent de quel côté la mer pousse les navires, et quand le temps va tourner.
import { FOAM } from './fx.js';

const STEPS = 30;
const TAIL = 17; // points visibles derrière la tête
const RATE = 24; // points parcourus par seconde
const HEIGHT = 2.6;

// Un trait : une longue ondulation, et parfois une boucle au bout.
function stroke(x, y, a, curl) {
  const [cx, cy] = [Math.cos(a), Math.sin(a)];
  const [size, bend, turn] = [1.35 + Math.random() * 0.5, Math.random() * 6.28, Math.random() < 0.5 ? -1 : 1];
  const pts = [];
  let [along, side] = [0, 0];
  for (let i = 0; i <= STEPS; i++) {
    const k = i - STEPS * 0.55;
    if (curl && k > 0) {
      // La boucle, de plus en plus serrée
      const w = k * 0.52;
      const r = 0.95 - k * 0.035;
      along += Math.cos(w) * r * size;
      side += Math.sin(w) * r * size * turn;
    } else {
      along += 1.15 * size;
      side += Math.cos(i * 0.3 + bend) * 0.13;
    }
    pts.push([x + cx * along - cy * side, y + cy * along + cx * side]);
  }
  return { pts, t: 0, curl };
}

export class WindLines {
  constructor() {
    this.list = [];
    this.wait = 0;
  }
  // `force` : 0 sans vent, 1 quand la mer pousse, plus fort quand le temps tourne.
  draw(ribbons, night, force, a, dt) {
    this.wait -= dt;
    if (force > 0 && this.wait <= 0 && this.list.length < 16) {
      this.wait = (0.35 + Math.random() * 0.4) / force;
      // Vu du bateau, le vent souffle devant l'étrave ; vu du phare, sur toute la mer.
      const { x: mx, y: my, w, h } = night.helm ? { x: night.helm.ship.x, y: night.helm.ship.y - 22, w: 30, h: 26 } : { x: 0, y: 0, w: night.hw, h: night.hh };
      const x = mx + (Math.random() * 2 - 1) * w - Math.cos(a) * 14;
      const y = my + (Math.random() * 2 - 1) * h - Math.sin(a) * 14;
      this.list.push(stroke(x, y, a, Math.random() < 0.45));
    }
    for (const l of this.list) {
      l.t += dt * RATE;
      const from = Math.max(0, Math.floor(l.t) - TAIL);
      const to = Math.min(STEPS, Math.floor(l.t));
      const wide = (i) => 0.27 * Math.sin(Math.PI * Math.min(1, Math.max(0, (i - l.t + TAIL) / TAIL))) + 0.03;
      const fade = (i) => 0.5 * Math.min(1, Math.max(0, (i - l.t + TAIL) / 5)) * Math.min(1, i / 4);
      const edge = (i, s) => {
        const [p, q] = [l.pts[Math.max(0, i - 1)], l.pts[Math.min(STEPS, i + 1)]];
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const w = (wide(i) * s) / d;
        return [l.pts[i][0] - (q[1] - p[1]) * w, HEIGHT, l.pts[i][1] + (q[0] - p[0]) * w];
      };
      for (let i = from; i < to; i++) ribbons.quad(edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1), FOAM, fade(i), fade(i + 1), -5, -5);
    }
    this.list = this.list.filter((l) => l.t < STEPS + TAIL);
  }
  clear() {
    this.list = [];
  }
}
