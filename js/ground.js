// Le sol d'une île, pour y marcher : la hauteur de ce qu'on a sous les pieds, relevée une fois sur les modèles.
// Tout ce qui dépasse (murs, rochers, arbres) arrête les pas et le regard.
import { island, plant } from './models.js';
import { movingParts, village } from './village.js';

const CELL = 0.2;
const [X0, Z0, COLS, ROWS] = [-13, -13, 131, 176]; // de -13 à 13, et de -13 à 22 : les jetées sont au sud
const SEA = -9; // rien ici : la mer
const STEP = 0.42; // la plus haute marche, d'une case à l'autre
const WAIST = 0.55; // ce qui dépasse d'autant est un mur
const SHOULDER = 0.36; // la place qu'il faut de chaque côté
const SHORE = 0.35; // on ne se mouille pas les pieds

// `under` : on passe sous ce qui est plus haut que cela, une guirlande par exemple.
function raise(top, { position }, { at = [0, 0, 0], turn = 0, under = Infinity } = {}) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const p = position.array;
  for (let i = 0; i < p.length; i += 9) {
    const [a, b, d] = [0, 3, 6].map((k) => {
      const [x, y, z] = [p[i + k], p[i + k + 1], p[i + k + 2]];
      return [(x * c - z * s + at[0] - X0) / CELL, y + at[1], (x * s + z * c + at[2] - Z0) / CELL];
    });
    const area = (b[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(area) < 1e-6) continue;
    const [left, right] = [Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))), Math.min(COLS - 1, Math.floor(Math.max(a[0], b[0], d[0])))];
    const [near, far] = [Math.max(0, Math.ceil(Math.min(a[2], b[2], d[2]))), Math.min(ROWS - 1, Math.floor(Math.max(a[2], b[2], d[2])))];
    for (let z = near; z <= far; z++) {
      for (let x = left; x <= right; x++) {
        const u = ((x - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (z - a[2])) / area;
        const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const y = a[1] + u * (b[1] - a[1]) + v * (d[1] - a[1]);
        const k = z * COLS + x;
        if (y > top[k] && y - Math.max(0, top[k]) < under) top[k] = y;
      }
    }
  }
}

export class Ground {
  // `built` : combien de constructions le village compte sur cette île. `decor` : la géométrie de son décor de fête, ou rien.
  constructor(sea, built = 6, decor = null) {
    this.top = new Float32Array(COLS * ROWS).fill(SEA);
    raise(this.top, island(sea).attributes);
    raise(this.top, village(sea, built, plant(sea)).attributes);
    for (const part of movingParts(sea, built)) if (!part.glide && !part.orbit) raise(this.top, part.make().attributes, part);
    if (decor) raise(this.top, decor.attributes, { under: 1.5 });
    this.free = this.clear();
  }
  // Les cases où l'on tient debout, à une épaule de tout ce qui dépasse.
  clear() {
    const { top } = this;
    const free = new Uint8Array(top.length);
    const reach = Math.ceil(SHOULDER / CELL);
    for (let z = reach; z < ROWS - reach; z++) {
      for (let x = reach; x < COLS - reach; x++) {
        const y = top[z * COLS + x];
        if (y < SHORE) continue;
        let ok = 1;
        for (let j = -reach; j <= reach && ok; j++) for (let i = -reach; i <= reach && ok; i++) if (i * i + j * j <= (SHOULDER / CELL) ** 2 && top[(z + j) * COLS + x + i] > y + WAIST) ok = 0;
        free[z * COLS + x] = ok;
      }
    }
    return free;
  }
  cell(x, z) {
    const [i, j] = [Math.round((x - X0) / CELL), Math.round((z - Z0) / CELL)];
    return i < 0 || j < 0 || i >= COLS || j >= ROWS ? -1 : j * COLS + i;
  }
  spot(k) {
    return { x: X0 + (k % COLS) * CELL, z: Z0 + Math.floor(k / COLS) * CELL };
  }
  high(x, z) {
    const k = this.cell(x, z);
    return k < 0 ? SEA : this.top[k];
  }
  steps(k) {
    return [k - 1, k + 1, k - COLS, k + COLS].filter((n) => this.free[n] && Math.abs(this.top[n] - this.top[k]) <= STEP);
  }
  // Tout ce qu'on atteint à pied d'ici, et en combien de pas.
  reach(x, z) {
    const far = new Int16Array(this.top.length).fill(-1);
    const from = this.cell(x, z);
    far[from] = 0;
    for (let list = [from]; list.length;) {
      const next = [];
      for (const k of list) for (const n of this.steps(k)) if (far[n] < 0) next.push((far[n] = far[k] + 1, n));
      list = next;
    }
    return far;
  }
  // Peut-on y aller tout droit, sans se cogner ni sauter une marche ?
  straight(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL * 0.15));
    let last = this.cell(a.x, a.z);
    for (let i = 1; i <= n; i++) {
      const k = this.cell(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n);
      if (k !== last && (!this.free[k] || Math.abs(this.top[k] - this.top[last]) > STEP)) return false;
      last = k;
    }
    return true;
  }
  // Voit-on d'un point à l'autre, sans mur entre les deux ?
  sees(a, b) {
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.ceil(long / (CELL * 0.8));
    for (let i = 1; i < n; i++) {
      const k = i / n;
      if (this.high(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k) > a.y + (b.y - a.y) * k) return false;
    }
    return true;
  }
}
