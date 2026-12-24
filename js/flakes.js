// La neige de la boule : des flocons dans l'eau, que l'on remue et qui retombent. Aucun rendu ici.
import { makeRng } from './rng.js';

export const BOWL = { y: 9, r: 25, low: -0.4 }; // le verre : son centre, son rayon, et où le socle le coupe
const INNER = BOWL.r - 0.9;
const CELLS = 120;
const SPAN = 25;
const MESSY = 26; // l'eau ne se trouble pas plus que cela

// La neige déjà tombée, sous l'île : elle remonte un peu contre le verre.
export const drift = (x, z) => 0.42 + 0.22 * Math.sin(x * 0.31 + 1.2) * Math.cos(z * 0.27) + 0.9 * Math.max(0, Math.hypot(x, z) / 23 - 0.72) ** 1.4 * 3;

// Le relief vu d'en haut, pour que la neige tienne sur les toits. `list` : des suites de triangles [x, y, z, …].
export function relief(list) {
  const map = new Float32Array(CELLS * CELLS);
  const place = (v) => ((v + SPAN) / (2 * SPAN)) * CELLS;
  const middle = (i) => ((i + 0.5) / CELLS) * 2 * SPAN - SPAN;
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) map[j * CELLS + i] = drift(middle(i), middle(j));
  for (const p of list) for (let k = 0; k + 8 < p.length; k += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.subarray ? p.subarray(k, k + 9) : p.slice(k, k + 9);
    const flat = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(flat) < 1e-6) continue; // un mur : rien n'y tient
    const from = (a, b, c) => Math.max(0, Math.floor(place(Math.min(a, b, c))));
    const to = (a, b, c) => Math.min(CELLS - 1, Math.ceil(place(Math.max(a, b, c))));
    for (let j = from(az, bz, cz); j <= to(az, bz, cz); j++) for (let i = from(ax, bx, cx); i <= to(ax, bx, cx); i++) {
      const [x, z] = [middle(i), middle(j)];
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / flat;
      const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / flat;
      if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
      const y = ay + u * (by - ay) + v * (cy - ay);
      if (y > map[j * CELLS + i]) map[j * CELLS + i] = y;
    }
  }
  return (x, z) => {
    const [i, j] = [Math.floor(place(x)), Math.floor(place(z))];
    return i < 0 || j < 0 || i >= CELLS || j >= CELLS ? drift(x, z) : map[j * CELLS + i];
  };
}

export class Snow {
  // `ground(x, z)` : la hauteur où un flocon se pose.
  constructor(most, ground, seed = 1) {
    const rand = makeRng(seed);
    this.n = most;
    this.p = new Float32Array(most * 3);
    this.v = new Float32Array(most * 3);
    this.rest = new Uint8Array(most);
    this.look = Array.from({ length: most }, () => ({
      size: rand.range(0.2, 0.42), fall: rand.range(1.9, 4.8), lazy: rand.range(0.8, 9), deep: rand() ** 2 * 3.4, wide: Math.sqrt(rand()) * 0.95, phase: rand.range(0, 6.28), gold: rand() < 0.07,
    }));
    this.mess = 0; // l'eau troublée, en unités par seconde
    this.swirl = 0; // l'eau qui tourne, en tours de radians par seconde
    this.t = 0;
    this.rand = rand;
    this.lay(ground);
  }

  // Change d'île : tout se repose par terre.
  lay(ground) {
    this.ground = ground;
    for (let i = 0; i < this.n; i++) {
      const [a, r] = [this.rand.range(0, 6.2832), Math.sqrt(this.rand()) * 21.5];
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      this.p.set([x, ground(x, z) + 0.06, z], i * 3);
      this.rest[i] = 1;
    }
    this.v.fill(0);
  }

  // Un coup : `k` trouble l'eau, `spin` la fait tourner.
  stir(k, spin = 0) {
    this.mess = Math.min(MESSY, this.mess + k);
    this.swirl = Math.max(-1.5, Math.min(1.5, this.swirl + spin));
  }

  // La part des flocons encore en l'air, de 0 à 1.
  get afloat() {
    let n = 0;
    for (let i = 0; i < this.n; i++) if (!this.rest[i]) n++;
    return n / this.n;
  }

  // `up` : le haut du monde, vu de la boule. Elle peut être à l'envers.
  step(dt, up = [0, 1, 0]) {
    if (dt <= 0) return;
    const { p, v, rest, look, ground } = this;
    const [ux, uy, uz] = up;
    this.t += dt;
    this.mess *= Math.exp(-dt / 2.3);
    this.swirl *= Math.exp(-dt / 4.5);
    const { mess, swirl, t } = this;
    const pull = Math.min(1, dt * 3.4);
    for (let i = 0; i < this.n; i++) {
      const o = look[i];
      const k = i * 3;
      if (rest[i]) {
        // Posé, il attend que l'eau soit assez forte pour lui, ou que le sol passe au-dessus de sa tête.
        const over = rest[i] === 1 ? uy < 0.25 : uy > -0.25;
        if (!over && (mess < o.lazy || this.rand() > dt * (mess - o.lazy) * 1.6)) continue;
        rest[i] = 0;
        v[k + 1] += over ? 0 : mess * (0.6 + this.rand() * 1.6);
      }
      const [x, y, z] = [p[k], p[k + 1], p[k + 2]];
      const q = t * 0.9 + o.phase;
      // L'eau : elle tourne, et des remous s'y croisent.
      const wx = -swirl * z + mess * Math.sin(y * 0.33 + z * 0.21 + q) * 0.62;
      const wz = swirl * x + mess * Math.sin(x * 0.27 - y * 0.29 + q * 1.1) * 0.62;
      const wy = mess * (Math.sin(x * 0.24 + z * 0.26 - q * 0.8) * 0.6 + 0.3);
      const sway = Math.sin(t * 1.3 + o.phase * 3) * 0.55;
      v[k] += (wx - ux * o.fall + sway - v[k]) * pull;
      v[k + 1] += (wy - uy * o.fall - v[k + 1]) * pull;
      v[k + 2] += (wz - uz * o.fall + sway * 0.6 - v[k + 2]) * pull;
      let [nx, ny, nz] = [x + v[k] * dt, y + v[k + 1] * dt, z + v[k + 2] * dt];
      // Le verre
      const deep = INNER - (uy < 0 ? o.deep : 0);
      const dy = ny - BOWL.y;
      const far = Math.hypot(nx, dy, nz);
      if (far > deep) {
        const back = deep / far;
        [nx, ny, nz] = [nx * back, BOWL.y + dy * back, nz * back];
        // Retournée, la neige s'amasse en calotte sous le verre.
        if (uy < -0.6 && mess < o.lazy && Math.acos(Math.max(-1, Math.min(1, -(nx * ux + (ny - BOWL.y) * uy + nz * uz) / deep))) < o.wide) {
          rest[i] = 2;
          v[k] = v[k + 1] = v[k + 2] = 0;
        }
      }
      const h = ground(nx, nz);
      if (ny < h) {
        // Un mur, plus haut que lui : il glisse le long. Un sol : il s'y pose.
        if (h - ny > 0.9 && ground(x, z) <= y + 0.3) {
          [nx, nz] = [x, z];
          v[k] = v[k + 2] = 0;
        }
        const floor = ground(nx, nz);
        if (ny < floor) {
          ny = floor + 0.06;
          if (uy > 0.4 && mess < o.lazy * 1.2) {
            rest[i] = 1;
            v[k] = v[k + 1] = v[k + 2] = 0;
          } else v[k + 1] = Math.max(0, v[k + 1]);
        }
      }
      p[k] = nx;
      p[k + 1] = ny;
      p[k + 2] = nz;
    }
  }
}
