// Les modèles de la Mer miroir : cristaux, navires laqués, vagues arrêtées, et ce qui glisse sur le verre. Mêmes règles que models.js.
import { Builder, TAU, shade, signal } from './models.js';
import { join } from './heights.js';
import { makeRng } from './rng.js';

const IVORY = '#f6efe0';
const INK = '#241d33';
const GILT = '#e8bd62';
const SILVER = '#d3d9e8';
const ROSE = '#c43a4c';
const WARM = '#ffdc9a';
export const QUARTZ = ['#4a3f78', '#6a62a8', '#8f93cf', '#bcd0ec', '#eaf6ff'];

const lantern = (b, x, y, z, s = 0.42) => b.box(x, y, z, s, s * 1.25, s, WARM, { glow: 1 });
const spar = (b, p, q, w, color) => {
  b.quad([p[0], p[1] - w, p[2]], [p[0], p[1] + w, p[2]], [q[0], q[1] + w, q[2]], [q[0], q[1] - w, q[2]], color);
  b.quad([p[0], p[1], p[2] - w], [p[0], p[1], p[2] + w], [q[0], q[1], q[2] + w], [q[0], q[1], q[2] - w], color);
};
function somebody(b, x, y, z, coat, hat = null, skin = '#e8b48c') {
  b.box(x, y, z, 0.44, 0.78, 0.44, coat, { top: 0.8 });
  b.box(x, y + 0.76, z, 0.34, 0.34, 0.34, skin);
  if (hat) {
    b.box(x, y + 1.04, z, 0.62, 0.08, 0.62, hat);
    b.box(x, y + 1.1, z, 0.36, 0.18, 0.36, hat);
  }
}
// Un tuyau qui suit un chemin dans le plan (x, y) : cou, queue, volute. `path` : [x, y, rayon, couleur].
function tube(b, path, seg = 8, squash = 1) {
  const rings = path.map(([x, y, r], i) => {
    const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    return Array.from({ length: seg }, (_, k) => {
      const t = ((k + 0.5) / seg) * TAU;
      return [x - Math.sin(a) * Math.sin(t) * r, y + Math.cos(a) * Math.sin(t) * r, Math.cos(t) * r * squash];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) {
    const j = (k + 1) % seg;
    b.quad(rings[i][k], rings[i + 1][k], rings[i + 1][j], rings[i][j], shade(path[i][3], k % 2 ? 0.94 : 1));
  }
}

// --- Récifs et horizon ------------------------------------------------------------------

// Un prisme à six pans qui penche, taillé en pointe.
function prism(b, x, z, r, h, lean, turn, tones, glow = 0) {
  const ring = (y, k, dx, dz) => Array.from({ length: 6 }, (_, i) => [x + dx + Math.cos((i / 6) * TAU + turn) * r * k, y, z + dz + Math.sin((i / 6) * TAU + turn) * r * k]);
  const [lx, lz] = [Math.cos(turn) * lean, Math.sin(turn) * lean];
  const rows = [ring(-2.4, 1.1, -lx * 0.5, -lz * 0.5), ring(h * 0.3, 1, lx * 0.3, lz * 0.3), ring(h * 0.76, 0.92, lx * 0.76, lz * 0.76)];
  const tip = [x + lx * 1.1 + Math.cos(turn) * r * 0.25, h, z + lz * 1.1 + Math.sin(turn) * r * 0.25];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const k = 0.86 + (i % 3) * 0.13;
    b.quad(rows[0][i], rows[0][j], rows[1][j], rows[1][i], shade(tones[0], k), glow * 0.4);
    b.quad(rows[1][i], rows[1][j], rows[2][j], rows[2][i], shade(tones[1], k), glow);
    b.tri(rows[2][i], rows[2][j], tip, shade(tones[2], k), glow * 1.6);
  }
}
export function crystals(r, shape, buoy, lamp = false) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const from = Math.floor(rand() * 2);
  const count = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rand() * 0.7;
    const d = i === 0 ? 0 : r * rand.range(0.4, 0.62);
    const s = i === 0 ? r * 0.56 : r * rand.range(0.24, 0.4);
    const h = i === 0 ? r * rand.range(1.5, 2.1) : s * rand.range(1.7, 3);
    prism(b, Math.cos(a) * d, Math.sin(a) * d, s, h, i === 0 ? rand.range(-0.3, 0.3) : s * rand.range(0.5, 1.1), a, [QUARTZ[from], QUARTZ[from + 1], QUARTZ[from + 3]], 0.05);
  }
  // Le pied, un anneau de verre brisé
  for (let i = 0; i < 9; i++) {
    const [a, k] = [(i / 9) * TAU + rand() * 0.3, r * rand.range(0.86, 1.02)];
    const w = rand.range(0.25, 0.45);
    b.tri([Math.cos(a - w) * k * 0.8, -0.3, Math.sin(a - w) * k * 0.8], [Math.cos(a + w) * k * 0.8, -0.3, Math.sin(a + w) * k * 0.8], [Math.cos(a) * k * 1.12, rand.range(0.35, 0.8), Math.sin(a) * k * 1.12], QUARTZ[2 + (i % 3)], 0.05);
  }
  signal(b, r * 1.25, r, buoy, lamp);
  return b.build();
}

// À l'horizon : trois vagues énormes, arrêtées net, et un palais de verre où quelqu'un a laissé la lumière.
const WAVE = [[-1.5, 0], [-0.95, 0.26], [-0.5, 0.62], [-0.12, 0.92], [0.28, 1.02], [0.62, 0.92], [0.8, 0.7], [0.76, 0.55], [0.6, 0.64], [0.36, 0.72], [0.12, 0.56], [0.04, 0.3], [0.16, 0.08], [0.5, 0]];
export function stillWaves() {
  const b = new Builder();
  const rand = makeRng(17);
  const tones = ['#1f1c46', '#2a2c62', '#3a4684', '#5c76ae', '#a9c4e4', '#f4fbff'];
  for (const [deg, far, h, w, side] of [[-150, 235, 58, 60, 1], [-128, 300, 40, 46, -1], [-46, 270, 66, 64, -1], [-24, 215, 40, 44, 1], [-104, 330, 34, 40, 1]]) {
    const a = (deg / 180) * Math.PI;
    b.place([Math.cos(a) * far, -5, Math.sin(a) * far], a + Math.PI / 2, () => {
      const layers = 6;
      const row = (k) => {
        const t = (k / layers) * 2 - 1;
        const s = Math.sqrt(1 - t * t * 0.86);
        return WAVE.map(([x, y]) => [x * w * 0.62 * s * side + t * t * 7 * side, y * h * s, t * w * 0.7]);
      };
      for (let k = 0; k < layers; k++) {
        const [p, q] = [row(k), row(k + 1)];
        for (let i = 0; i + 1 < WAVE.length; i++) {
          const high = Math.max(WAVE[i][1], WAVE[i + 1][1]);
          const c = i >= 4 && i <= 7 ? tones[5] : i > 7 ? tones[Math.min(4, 1 + Math.floor(high * 4))] : tones[Math.min(4, Math.floor(high * 4.4))];
          b.quad(p[i], q[i], q[i + 1], p[i + 1], shade(c, 0.94 + (k % 2) * 0.1), i >= 4 && i <= 7 ? 0.25 : 0.05);
        }
        // Les doigts de l'écume
        for (let n = 0; n < 3; n++) {
          const u = (n + 0.5) / 3;
          const [e, f] = [p[6], q[6]];
          const at = (v) => e.map((x, i) => x + (f[i] - x) * v);
          const [l, r, m] = [at(u - 0.16), at(u + 0.16), at(u)];
          b.tri(l, r, [m[0] + side * w * rand.range(0.02, 0.1), m[1] - h * rand.range(0.1, 0.2), m[2]], tones[5], 0.3);
        }
      }
    });
  }
  // Le palais
  const [px, pz] = [-18, -285];
  const glass = (y, r, color, glow) => ({ y, r, color, glow });
  b.lathe(px, pz, [glass(-6, 30, '#2a2850', 0), glass(6, 30, '#ffd9a0', 0.7), glass(15, 30, '#4a4c86', 0.1), glass(16.5, 25, '#8f9cd0', 0.3), glass(25, 21, '#b6c6ea', 0.35), glass(31, 13, '#dcecff', 0.4), glass(34, 3, '#dcecff', 0.5), glass(43, 0.4, GILT, 0.8)], 16);
  for (const [x, z, k] of [[-52, -274, 0.55], [17, -272, 0.6], [-76, -262, 0.36], [40, -262, 0.38]]) b.lathe(x, z, [glass(-6, 26 * k, '#2a2850', 0), glass(5, 26 * k, '#ffd9a0', 0.6), glass(16 * k + 4, 26 * k, '#4a4c86', 0.1), glass(26 * k + 5, 20 * k, '#a8b6e2', 0.3), glass(36 * k + 5, 4 * k, '#dcecff', 0.4), glass(50 * k + 5, 0.3, GILT, 0.8)], 12);
  return b.build();
}

// --- Les navires -------------------------------------------------------------------------

const GONDOLAS = [['#3b2f5c', ROSE], ['#2b5f66', GILT], ['#7c2f46', IVORY], ['#e9e2d6', '#4a62a8']];
export const GONDOLES = GONDOLAS.length;
export function gondole(look = 0) {
  const b = new Builder();
  const [side, trim] = GONDOLAS[look % GONDOLES];
  b.hull(7.2, 1.75, -0.25, 0.75, { side, stripe: trim, bottom: INK, floor: '#5a4034', sheer: 1.5, rail: 0.14, bow: 0.7 });
  // Le fer de proue, ses dents, et la volute de poupe
  b.box(3.62, 1.5, 0, 0.2, 1.5, 0.14, SILVER, { glow: 0.15 });
  b.box(3.86, 2.8, 0, 0.62, 0.32, 0.14, SILVER, { glow: 0.15 });
  for (let i = 0; i < 4; i++) b.box(3.86, 1.62 + i * 0.28, 0, 0.42, 0.13, 0.12, SILVER, { glow: 0.15 });
  tube(b, [[-3.4, 1.5, 0.12, trim], [-3.85, 2.1, 0.12, trim], [-3.8, 2.65, 0.11, trim], [-3.45, 2.7, 0.08, trim]], 5);
  // Le petit salon : rideaux ouverts, coussins, deux passagers
  for (const [x, z] of [[-0.9, -0.6], [-0.9, 0.6], [0.95, -0.6], [0.95, 0.6]]) b.pole(x, 0.8, z, 1.5, 0.07, GILT);
  b.box(0.02, 2.3, 0, 2.3, 0.22, 1.6, INK, { top: 0.84, topColor: shade(side, 1.15) });
  b.box(0.02, 2.52, 0, 1.2, 0.16, 0.8, trim, { top: 0.6 });
  for (const s of [-1, 1]) b.box(-0.86, 1.0, s * 0.62, 0.3, 1.3, 0.08, trim);
  b.box(-0.35, 0.85, 0, 0.8, 0.34, 1.0, ROSE);
  somebody(b, -0.3, 1.1, -0.26, '#8f93cf');
  somebody(b, -0.3, 1.1, 0.26, IVORY, null, '#a8714e');
  // Le gondolier et sa rame
  somebody(b, -2.35, 1.0, 0, IVORY, GILT);
  b.box(-2.35, 1.25, 0, 0.47, 0.12, 0.47, ROSE);
  spar(b, [-1.7, 2.0, 0.2], [-3.4, 0.1, 1.75], 0.06, '#8a5a3a');
  b.quad([-3.2, 0.35, 1.5], [-3.0, 0.3, 1.62], [-3.7, -0.2, 2.15], [-3.9, -0.15, 2.0], GILT);
  lantern(b, 1.75, 1.5, 0, 0.44);
  return b.build();
}

// Huit rameurs, un barreur, et personne qui regarde devant. Les avirons battent (`bend`, comme des ailes).
export function aviron() {
  const b = new Builder();
  b.loft([{ x: -5.6, y: 0.5, h: 0.08, w: 0.06, color: IVORY }, { x: -4.2, y: 0.45, h: 0.34, w: 0.42, color: IVORY }, { x: 0, y: 0.45, h: 0.4, w: 0.56, color: '#4a62a8' }, { x: 4.2, y: 0.45, h: 0.32, w: 0.4, color: IVORY }, { x: 5.8, y: 0.55, h: 0.05, w: 0.04, color: ROSE }], 8, { belly: '#34406c' });
  for (let i = 0; i < 8; i++) {
    const [x, s] = [3.2 - i * 0.84, i % 2 ? 1 : -1];
    somebody(b, x, 0.72, 0, i % 2 ? IVORY : '#4a62a8', null, ['#e8b48c', '#a8714e', '#6e452f', '#f0c8a4'][i % 4]);
    b.bend = [0.1, 0];
    const [grip, blade] = [[x - 0.1, 1.05, s * 0.3], [x + 0.35, 0.55, s * 3.3]];
    spar(b, grip, blade, 0.05, '#c9a06a');
    b.quad([blade[0] - 0.2, blade[1] + 0.04, blade[2] - s * 0.1], [blade[0] + 0.2, blade[1] + 0.04, blade[2] - s * 0.1], [blade[0] + 0.26, blade[1], blade[2] + s * 0.85], [blade[0] - 0.2, blade[1], blade[2] + s * 0.85], ROSE, 0.2);
    b.bend = [0, 0];
  }
  somebody(b, -4.1, 0.75, 0, ROSE, IVORY);
  b.box(-3.6, 1.45, 0, 0.5, 0.2, 0.26, GILT);
  lantern(b, 4.7, 0.85, 0, 0.36);
  return b.build();
}

// Deux coques, deux demi-voiles : même lui se demande lequel est le vrai.
export function catamaran() {
  const b = new Builder();
  for (const s of [-1, 1]) {
    const c = s > 0 ? '#c9d2ea' : '#4b3f7a';
    b.place([0, 0, s * 1.75], 0, () => b.loft([{ x: -3.6, y: 0.75, h: 0.4, w: 0.36, color: c }, { x: -1.2, y: 0.7, h: 0.62, w: 0.52, color: c }, { x: 1.8, y: 0.75, h: 0.56, w: 0.44, color: c }, { x: 4.4, y: 1.1, h: 0.08, w: 0.05, color: c }], 8, { belly: INK }));
    b.box(0.2, 1.22, s * 1.75, 5.4, 0.1, 0.3, GILT);
  }
  for (const x of [-2.2, 0.9]) b.box(x, 1.1, 0, 0.34, 0.24, 3.8, SILVER);
  b.box(-0.65, 1.2, 0, 2.9, 0.08, 2.9, '#6a5a8c');
  b.box(-1.7, 1.28, 0, 1.3, 0.9, 1.5, IVORY, { top: 0.82, topColor: ROSE });
  for (const s of [-1, 1]) b.box(-1.7, 1.6, s * 0.72, 0.8, 0.36, 0.1, WARM, { glow: 1 });
  b.pole(0.9, 1.3, 0, 8.3, 0.1, SILVER);
  // Une demi-voile d'argent, une demi-voile de nuit : l'une est l'image de l'autre
  for (const s of [-1, 1]) {
    const tones = s > 0 ? ['#eaf2ff', '#cdd8f0', '#eaf2ff', '#b9c6e6'] : ['#5a4c92', '#463a78', '#5a4c92', '#3a2f66'];
    for (let k = 0; k < 4; k++) {
      const at = (t, far) => [0.9 - far * (0.35 + 2.7 * Math.sin(t * 1.5)), 9.4 - t * 7.2, s * far * (0.2 + 2.1 * Math.sin(t * 1.7))];
      const [t0, t1] = [k / 4, (k + 1) / 4];
      b.quad(at(t0, 0.02), at(t0, 1), at(t1, 1), at(t1, 0.02), tones[k], 0.18);
    }
  }
  somebody(b, 0.1, 1.28, 0.7, '#4a62a8', IVORY);
  lantern(b, 2.2, 1.35, 1.75, 0.38);
  lantern(b, 2.2, 1.35, -1.75, 0.38);
  return b.build();
}

// Un opéra entier : parterre, balcon, rideau rouge, et la diva au bout du ponton.
export function opera() {
  const b = new Builder();
  b.hull(13.2, 5.0, -0.5, 1.5, { side: '#6b2740', stripe: GILT, bottom: INK, floor: '#c9a27a', sheer: 0.5, rail: 0.26, bow: 0.8 });
  b.box(-1.7, 1.5, 0, 7.4, 2.6, 3.9, IVORY, { topColor: '#e6dcc8' });
  for (const s of [-1, 1]) {
    // Une colonnade, ses arches allumées, deux corniches dorées
    for (let i = 0; i < 6; i++) {
      const x = -4.7 + i * 1.2;
      b.pole(x, 1.6, s * 2.02, 2.4, 0.13, '#fffaf0');
      if (i < 5) {
        b.box(x + 0.6, 1.85, s * 1.97, 0.66, 1.2, 0.08, WARM, { glow: 1 });
        b.box(x + 0.6, 3.25, s * 1.97, 0.4, 0.4, 0.08, WARM, { glow: 1 });
      }
    }
    b.box(-1.7, 4.0, s * 1.98, 7.6, 0.2, 0.26, GILT);
    b.box(-1.7, 1.5, s * 2.05, 7.6, 0.18, 0.26, GILT);
  }
  b.box(-1.9, 4.1, 0, 5.4, 1.5, 3.0, '#efe4cf', { topColor: '#d8ccb4' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.lathe(-3.8 + i * 1.28, s * 1.5, [{ y: 4.75, r: 0.32, color: WARM, glow: 1 }, { y: 4.95, r: 0.32, color: WARM, glow: 1 }], 8);
  // La coupole de cuivre, et sa lyre
  b.lathe(-1.9, 0, [{ y: 5.6, r: 1.75, color: GILT }, { y: 5.85, r: 1.62, color: '#4f9a92' }, { y: 6.8, r: 1.38, color: '#5fb0a4' }, { y: 7.5, r: 0.8, color: '#74c4b6' }, { y: 7.9, r: 0.25, color: GILT }], 12);
  b.pole(-1.9, 7.9, 0, 0.7, 0.07, GILT);
  for (const s of [-1, 1]) spar(b, [-1.9, 8.5, 0], [-1.9, 9.5, s * 0.42], 0.08, GILT);
  b.box(-1.9, 9.3, 0, 0.1, 0.1, 0.9, GILT, { glow: 0.5 });
  for (const [x, z] of [[-5.1, -1.6], [-5.1, 1.6], [1.4, -1.6], [1.4, 1.6]]) {
    b.box(x, 4.1, z, 0.5, 1.0, 0.5, IVORY);
    b.lathe(x, z, [{ y: 5.1, r: 0.36, color: GILT }, { y: 5.6, r: 0.2, color: GILT }, { y: 6.1, r: 0.02, color: GILT }], 6);
  }
  // La scène, à la proue : le rideau s'ouvre, les feux de la rampe, la diva
  b.box(2.35, 1.6, 0, 0.6, 3.1, 3.7, '#8f2438');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(2.75 + i * 0.12, 1.7, s * (1.62 - i * 0.34), 0.26, 2.8, 0.36, i % 2 ? '#a82c42' : ROSE);
  b.box(2.8, 4.3, 0, 0.5, 0.6, 3.8, ROSE);
  for (let i = 0; i < 5; i++) b.box(3.0, 4.15, -1.5 + i * 0.75, 0.12, 0.22, 0.5, GILT);
  b.box(2.68, 1.8, 0, 0.12, 2.3, 1.7, '#ffcf8a', { glow: 0.8 });
  for (let i = 0; i < 5; i++) lantern(b, 5.0 - Math.abs(i - 2) * 0.35, 1.7, -1.2 + i * 0.6, 0.24);
  b.lathe(3.9, 0, [{ y: 1.65, r: 0.62, color: '#f0e6ff' }, { y: 2.5, r: 0.26, color: '#d9c8f4' }, { y: 3.1, r: 0.3, color: '#f0e6ff' }, { y: 3.2, r: 0.1, color: '#f0c8a4' }], 8);
  b.box(3.9, 3.2, 0, 0.38, 0.42, 0.38, '#f0c8a4');
  b.box(3.84, 3.5, 0, 0.5, 0.36, 0.5, '#6b2f28', { top: 0.7 });
  b.pole(-6.0, 2.0, 0, 4.4, 0.08, GILT);
  b.tri([-6.0, 6.3, 0], [-6.0, 5.2, 0], [-8.4, 5.7, 0.4], ROSE, 0.3);
  lantern(b, 6.0, 2.2, 0, 0.62);
  return b.build();
}
export const glassModels = { aviron, catamaran, opera };

// --- Ce qui glisse sur le verre ------------------------------------------------------------

// Six pattes très longues, un corps d'aiguille, deux gros yeux.
export function gerris() {
  const b = new Builder();
  const [dark, mid] = ['#1d3a40', '#2f6a68'];
  b.loft([{ x: -2.3, y: 1.5, h: 0.08, w: 0.08, color: dark }, { x: -1.3, y: 1.6, h: 0.34, w: 0.36, color: mid }, { x: 0.2, y: 1.7, h: 0.44, w: 0.5, color: dark }, { x: 1.1, y: 1.75, h: 0.36, w: 0.44, color: mid }, { x: 1.6, y: 1.72, h: 0.3, w: 0.34, color: dark }, { x: 2.1, y: 1.55, h: 0.05, w: 0.05, color: dark }], 8, { belly: '#9fd8c8' });
  b.box(-0.5, 2.0, 0, 1.4, 0.1, 0.2, GILT, { glow: 0.5 });
  for (const s of [-1, 1]) {
    b.box(1.65, 1.8, s * 0.34, 0.36, 0.36, 0.3, '#ff7a5a', { glow: 1 });
    for (const [x, kx, kz, fx, fz] of [[0.7, 1.7, 1.2, 2.9, 1.7], [0.1, 0.5, 2.5, 1.2, 4.3], [-0.5, -1.1, 2.4, -2.9, 4.0]]) {
      spar(b, [x, 1.65, s * 0.4], [kx, 2.7, s * kz], 0.09, mid);
      spar(b, [kx, 2.7, s * kz], [fx, 0.1, s * fz], 0.07, dark);
      b.box(fx, 0.02, s * fz, 0.4, 0.12, 0.3, GILT);
    }
  }
  return b.build();
}

// Le requin-marteau. Sa tête est un vrai marteau : c'est la seule chose qu'il sache faire.
export function hammerhead() {
  const b = new Builder();
  const [back, flank, belly] = ['#4a5480', '#66749f', '#cfd8ea'];
  b.loft([{ x: -4.2, y: 0.9, h: 0.2, w: 0.12, color: back }, { x: -2.4, y: 0.9, h: 0.62, w: 0.55, color: flank }, { x: 0, y: 1.0, h: 0.98, w: 0.98, color: back }, { x: 1.7, y: 0.95, h: 0.76, w: 0.8, color: flank }, { x: 2.6, y: 0.9, h: 0.42, w: 0.62, color: back }], 9, { belly });
  // Le marteau : cerclé d'or, un œil à chaque bout
  b.box(3.0, 0.55, 0, 0.95, 0.72, 3.9, back, { top: 0.86, topColor: flank });
  for (const s of [-1, 1]) {
    b.box(3.0, 0.5, s * 1.72, 1.06, 0.84, 0.3, GILT);
    b.box(3.32, 0.92, s * 2.0, 0.34, 0.3, 0.2, '#ff7a5a', { glow: 1 });
    b.quad([0.9, 0.9, s * 0.8], [-0.3, 0.8, s * 0.85], [-1.3, 0.25, s * 2.5], [-0.7, 0.3, s * 2.4], back);
  }
  b.tri([0.6, 1.9, 0.05], [-0.9, 1.75, 0.05], [-0.95, 3.5, 0], back);
  b.tri([0.6, 1.9, -0.05], [-0.9, 1.75, -0.05], [-0.95, 3.5, 0], flank);
  b.quad([-3.9, 0.9, 0], [-4.3, 0.9, 0], [-5.6, 2.6, 0], [-5.0, 1.9, 0], back);
  b.quad([-3.9, 0.9, 0], [-4.3, 0.9, 0], [-5.2, -0.2, 0], [-4.7, 0.1, 0], flank);
  return b.build();
}

// --- Narcisse -------------------------------------------------------------------------------

// Noir, ou blanc : le même cygne, d'un côté et de l'autre du miroir.
const PLUMES = { noir: ['#2a2440', '#3c3560', '#564c82', '#7a70a8'], blanc: ['#b9c6e6', '#d6e2f6', '#eef5ff', '#ffffff'] };
export function drawSwan(b, kind) {
  const [deep, mid, light, tip] = PLUMES[kind];
  b.loft([
    { x: -5.4, y: 2.5, h: 0.12, w: 0.2, color: tip }, { x: -4.4, y: 1.9, h: 0.8, w: 1.1, color: light }, { x: -2.6, y: 1.35, h: 1.5, w: 2.0, color: mid }, { x: -0.4, y: 1.2, h: 1.75, w: 2.35, color: deep },
    { x: 1.8, y: 1.3, h: 1.6, w: 2.0, color: mid }, { x: 3.3, y: 1.6, h: 1.1, w: 1.2, color: deep }, { x: 3.9, y: 1.9, h: 0.5, w: 0.6, color: mid },
  ], 12, { belly: deep });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.tri([-3.9, 2.0, s * i * 0.18], [-4.0, 2.2, s * (i * 0.18 + 0.3)], [-6.0 + i * 0.22, 3.1 - i * 0.2, s * (0.2 + i * 0.34)], i % 2 ? light : tip);
  // Le cou, en point d'interrogation
  tube(b, [[2.9, 1.9, 0.95, deep], [3.7, 3.0, 0.72, mid], [3.8, 4.3, 0.58, deep], [3.3, 5.5, 0.52, mid], [2.9, 6.6, 0.5, deep], [3.1, 7.7, 0.5, mid], [3.9, 8.3, 0.52, deep], [4.6, 8.1, 0.5, deep]], 9);
  b.loft([{ x: 4.0, y: 8.1, h: 0.56, w: 0.52, color: deep }, { x: 4.8, y: 8.05, h: 0.66, w: 0.6, color: mid }, { x: 5.5, y: 7.85, h: 0.36, w: 0.36, color: INK }], 8);
  b.loft([{ x: 5.4, y: 7.85, h: 0.34, w: 0.34, color: '#e8483e' }, { x: 6.3, y: 7.6, h: 0.2, w: 0.3, color: '#ff6a4a' }, { x: 6.9, y: 7.45, h: 0.05, w: 0.14, color: '#fff0d8' }], 7, { glow: 0.25 });
  for (const s of [-1, 1]) b.box(5.0, 8.1, s * 0.54, 0.28, 0.26, 0.12, kind === 'noir' ? '#ffd45e' : '#7fc8ff', { glow: 1 });
  // Une couronne, évidemment
  for (let i = 0; i < 7; i++) {
    const [p, q] = [(i / 7) * TAU, ((i + 1) / 7) * TAU];
    const at = (a, y, r) => [4.5 + Math.cos(a) * r, y, Math.sin(a) * r];
    b.quad(at(p, 8.6, 0.44), at(q, 8.6, 0.44), at(q, 8.85, 0.5), at(p, 8.85, 0.5), GILT, 0.35);
    b.tri(at(p, 8.85, 0.5), at(q, 8.85, 0.5), at((p + q) / 2, 9.4, 0.6), GILT, 0.5);
  }
}
export function swan(kind) {
  const b = new Builder();
  drawSwan(b, kind);
  return b.build();
}
// Une aile, tournée vers z > 0, l'épaule à l'origine : trois rangs de plumes.
export function swanWing(kind) {
  const b = new Builder();
  const [deep, mid, light, tip] = PLUMES[kind];
  const lay = (count, reach, root, color, end, y) => {
    for (let i = 0; i < count; i++) {
      const [t, u] = [i / count, (i + 1) / count];
      const at = (k, r) => {
        const a = 0.12 + k * 1.75; // du bout de l'aile vers la queue
        return [-Math.sin(a) * r * 0.82 + (1 - k) * 0.6, y + r * 0.05, Math.cos(a) * r];
      };
      const [r0, r1] = [reach * (1 - 0.42 * t), reach * (1 - 0.42 * u)];
      b.quad(at(t, root), at(u, root), at(u, r1 * 0.86), at(t, r0 * 0.86), i % 2 ? color : shade(color, 1.14));
      b.tri(at(t, r0 * 0.86), at(u, r1 * 0.86), at((t + u) / 2, r0), end);
    }
  };
  lay(9, 7.4, 1.6, deep, light, 0);
  lay(7, 5.0, 0.9, mid, tip, 0.16);
  lay(5, 2.9, 0.2, light, tip, 0.32);
  return b.build();
}

// --- Ce qui passe sur ses patins ----------------------------------------------------------

// Un membre : un tube carré entre deux points.
function limb(b, p, q, w, color) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const at = ([x, y, z], s, c) => [x - Math.sin(a) * s * w, y + Math.cos(a) * s * w, z + c * w];
  const turn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  turn.forEach(([s, c], i) => {
    const [s2, c2] = turn[(i + 1) % 4];
    b.quad(at(p, s, c), at(p, s2, c2), at(q, s2, c2), at(q, s, c), shade(color, [1, 1.1, 1, 0.84][i]));
  });
}
const COATS = [['#c43a4c', '#ffd27a', '#fff3e2'], ['#2f6f86', '#f08a5c', '#ffe3a8'], ['#6a4c93', '#8fd6c8', '#fff3e2'], ['#d98a2c', '#c43a4c', '#fbe9ff'], ['#3f7d54', '#ffe08a', '#ffd9d2']];
// Un patineur, le nez vers x, une jambe en l'air et l'écharpe derrière lui (défini SHADE : elle flotte).
export function skater(k = 0) {
  const b = new Builder();
  const [coat, scarf, hat] = COATS[k % COATS.length];
  const [cloth, skin] = ['#3a3350', ['#f0c8a4', '#a86f4a', '#e8b48c', '#7a4c34', '#f3d2b4'][k % 5]];
  const skate = (x, y, z, lean) => {
    b.box(x, y + 0.14, z, 0.66, 0.3, 0.34, '#6b4530', { shift: lean });
    b.box(x + 0.04, y, z, 1.15, 0.13, 0.07, '#eef4ff', { glow: 0.35 });
  };
  skate(0.3, 0, 0.18, 0);
  limb(b, [0.24, 0.4, 0.18], [0.02, 1.4, 0.18], 0.2, cloth);
  skate(-1.95, 0.75, -0.3, -0.05);
  limb(b, [-1.8, 1.08, -0.3], [-0.12, 1.5, -0.2], 0.2, cloth);
  // Le manteau bordé de fourrure, penché dans l'élan
  b.box(-0.08, 1.2, 0, 1.15, 0.18, 1.08, '#fff8ea');
  b.box(-0.08, 1.36, 0, 1.06, 0.5, 1.0, coat, { top: 0.78, shift: 0.16 });
  b.box(0.1, 1.84, 0, 0.8, 0.95, 0.8, coat, { top: 0.84, shift: 0.38 });
  b.box(0.52, 2.72, 0, 0.72, 0.24, 0.72, scarf);
  // Les bras : l'un devant, l'autre derrière
  limb(b, [0.46, 2.52, 0.42], [1.42, 2.12, 0.74], 0.17, shade(coat, 0.9));
  limb(b, [0.4, 2.52, -0.42], [-0.6, 2.2, -0.86], 0.17, shade(coat, 0.9));
  b.box(1.5, 1.96, 0.76, 0.34, 0.32, 0.32, scarf);
  b.box(-0.7, 2.04, -0.88, 0.34, 0.32, 0.32, scarf);
  // La tête, le bonnet et son pompon
  b.lathe(0.68, 0, [{ y: 2.86, r: 0.26, color: skin }, { y: 3.06, r: 0.46, color: skin }, { y: 3.4, r: 0.5, color: skin }, { y: 3.52, r: 0.48, color: skin }], 9);
  b.lathe(0.66, 0, [{ y: 3.42, r: 0.57, color: hat }, { y: 3.62, r: 0.57, color: hat }, { y: 3.64, r: 0.5, color: scarf }, { y: 3.94, r: 0.36, color: scarf }, { y: 4.08, r: 0.1, color: scarf }], 9);
  b.lathe(0.64, 0, [{ y: 4.0, r: 0.1, color: '#fff8ea' }, { y: 4.16, r: 0.24, color: '#fff8ea' }, { y: 4.36, r: 0.1, color: '#fff8ea' }], 7);
  for (const s of [-1, 1]) {
    b.box(1.12, 3.2, s * 0.19, 0.08, 0.14, 0.1, INK);
    b.box(1.1, 3.04, s * 0.3, 0.06, 0.08, 0.12, '#ef8f86');
  }
  b.box(1.2, 3.1, 0, 0.14, 0.12, 0.12, '#ef8f86');
  // Deux bouts d'écharpe
  for (const [z, long, y] of [[0.16, 4, 2.86], [-0.16, 3, 2.74]]) {
    for (let i = 0; i < long; i++) {
      const [x0, x1] = [0.3 - i * 0.52, 0.3 - (i + 1) * 0.52];
      const [k0, k1] = [i / long, (i + 1) / long];
      const pts = [[x0, y - 0.13 - k0 * 0.12, z], [x1, y - 0.13 - k1 * 0.12, z], [x1, y + 0.13 - k1 * 0.12, z], [x0, y + 0.13 - k0 * 0.12, z]];
      const bends = [k0, k1, k1, k0];
      for (const t of [[0, 1, 2], [0, 2, 3]]) b.tri(...t.map((j) => pts[j]), i % 2 ? shade(scarf, 0.86) : scarf, 0.08, t.map((j) => [bends[j], 0]));
    }
  }
  return b.build();
}

// Une coque posée sur trois lames, comme les voiliers des lacs gelés.
export function skated(geo, long, wide, lift) {
  const b = new Builder();
  b.box(-long * 0.5, lift * 0.8, 0, 0.42, 0.16, wide * 2, '#a9744c');
  for (const [x, z] of [[-long * 0.5, wide], [-long * 0.5, -wide], [long, 0]]) {
    b.box(x, lift * 0.3, z, 0.2, lift * 0.62, 0.16, '#6f4e33');
    b.box(x + 0.1, 0.02, z, 1.7, lift * 0.32, 0.1, '#eef4ff', { glow: 0.3 });
  }
  return join(geo.translate(0, lift, 0), b.build());
}
// Un traîneau : deux longs patins qui se recourbent devant.
export function sledged(geo, long, wide, lift) {
  const b = new Builder();
  for (const s of [-1, 1]) {
    b.box(-0.2, 0.02, s * wide, long * 2, 0.16, 0.2, '#e2e8f6', { glow: 0.2 });
    limb(b, [long - 0.3, 0.1, s * wide], [long + 0.5, 0.42, s * wide], 0.1, '#e2e8f6');
    limb(b, [long + 0.45, 0.36, s * wide], [long + 0.35, 1.0, s * wide], 0.1, GILT);
    for (const x of [-long * 0.7, 0, long * 0.7]) b.box(x, 0.16, s * wide, 0.18, lift, 0.18, '#8a5c3c');
  }
  for (const x of [-long * 0.7, long * 0.7]) b.box(x, lift * 0.8, 0, 0.22, 0.18, wide * 2, '#8a5c3c');
  return join(geo.translate(0, lift, 0), b.build());
}
