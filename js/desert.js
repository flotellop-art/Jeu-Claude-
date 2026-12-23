// Les modèles de la Mer de sable : rochers, navires à roues, et ce qui court ou rampe entre les dunes. Mêmes règles que models.js.
import { Builder, TAU, shade, signal, shipModels } from './models.js';
import { join } from './heights.js';
import { makeRng } from './rng.js';

const CREAM = '#f6ecd8';
const WARM = '#ffd58a';
const BRASS = '#e6b64e';
const WOOD = '#9a6238';
const ROPE = '#8a6a48';
export const OCHRE = ['#8a4a38', '#b4633f', '#cf8350', '#e6a768', '#f0c48a'];

const lantern = (b, x, y, z, s = 0.4) => b.box(x, y, z, s, s * 1.2, s, '#ffd98c', { glow: 1 });

// Une roue debout, dans l'axe de la marche. (x, z) son centre au sol, r son rayon, w sa largeur.
function wheel(b, x, z, r, w = 0.34, color = WOOD, y = 0) {
  const n = 10;
  const at = (i, k, s) => [x + Math.cos((i / n) * TAU) * r * k, y + r + Math.sin((i / n) * TAU) * r * k, z + (s * w) / 2];
  for (let i = 0; i < n; i++) {
    b.quad(at(i, 1, -1), at(i + 1, 1, -1), at(i + 1, 1, 1), at(i, 1, 1), i % 2 ? '#4a3a34' : '#574640');
    for (const s of [-1, 1]) {
      b.quad(at(i, 1, s), at(i + 1, 1, s), at(i + 1, 0.76, s), at(i, 0.76, s), '#6b5040');
      if (i % 2) b.quad(at(i, 0.8, s * 0.7), at(i + 0.7, 0.8, s * 0.7), at(i + 1.6, 0.16, s * 0.7), at(i - 0.9, 0.16, s * 0.7), color);
    }
  }
  b.box(x, y + r - 0.17, z, 0.36, 0.36, w + 0.24, BRASS);
}

// Une voile en deux pans, qui se creuse. Ses trois coins, et des bandes de couleur.
function sail(b, top, tack, clew, colors, belly = 0.7) {
  const n = colors.length;
  const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  for (let i = 0; i < n; i++) {
    const [k0, k1] = [i / n, (i + 1) / n];
    const row = (k) => {
      const [p, q] = [mix(top, tack, k), mix(top, clew, k)];
      const m = mix(p, q, 0.5);
      return [p, [m[0], m[1], m[2] + belly * Math.sin(k * 2.4)], q];
    };
    const [a, c] = [row(k0), row(k1)];
    b.quad(a[0], a[1], c[1], c[0], colors[i], 0.16);
    b.quad(a[1], a[2], c[2], c[1], shade(colors[i], 0.93), 0.16);
  }
}
const spar = (b, p, q, w, color) => {
  b.quad([p[0], p[1] - w, p[2]], [p[0], p[1] + w, p[2]], [q[0], q[1] + w, q[2]], [q[0], q[1] - w, q[2]], color);
  b.quad([p[0], p[1], p[2] - w], [p[0], p[1], p[2] + w], [q[0], q[1], q[2] + w], [q[0], q[1], q[2] - w], color);
};
function sailor(b, x, y, z, robe, scarf = CREAM) {
  b.box(x, y, z, 0.46, 0.75, 0.46, robe, { top: 0.8 });
  b.box(x, y + 0.72, z, 0.36, 0.34, 0.36, '#b98058');
  b.box(x, y + 0.96, z, 0.5, 0.26, 0.5, scarf, { top: 0.7 });
}

// --- Les navires ------------------------------------------------------------------------

const SAILS = [['#e2703a', CREAM, '#e2703a', CREAM, '#e2703a'], ['#2f7f86', '#f2d9a4', '#2f7f86', '#f2d9a4'], [CREAM, '#c8443a', CREAM, '#c8443a', CREAM], ['#f0b442', '#8c3f5c', '#f0b442', '#8c3f5c']];
export const DHOWS = SAILS.length;
export function felouque(look = 0) {
  const b = new Builder();
  b.place([0, 0.95, 0], 0, () => b.hull(5.9, 2.1, -0.15, 1.0, { side: '#a35f34', stripe: '#f2e2c0', bottom: '#6e4028', floor: '#c99a62', sheer: 0.75, rail: 0.18 }));
  for (const [x, r] of [[-1.7, 0.78], [1.5, 0.66]]) for (const s of [-1, 1]) wheel(b, x, s * 1.22, r);
  b.pole(0.5, 1.7, 0, 4.2, 0.1, '#6f4e33');
  spar(b, [2.9, 2.7, 0], [-2.5, 7.7, 0], 0.09, '#6f4e33');
  sail(b, [-2.4, 7.5, 0], [2.7, 2.9, 0], [-2.7, 2.5, 0.2], SAILS[look % DHOWS]);
  // Un œil peint à la proue, des ballots et le timonier
  for (const s of [-1, 1]) b.box(2.1, 1.75, s * 0.62, 0.34, 0.26, 0.1, CREAM);
  for (const [x, z, c] of [[-0.6, 0.35, '#c8443a'], [-0.5, -0.4, '#2f7f86'], [1.1, 0.1, '#e0b060']]) b.box(x, 1.95, z, 0.7, 0.5, 0.6, c, { top: 0.85 });
  sailor(b, -1.9, 1.95, 0, '#3d6f8a');
  lantern(b, 2.75, 2.2, 0, 0.42);
  return b.build();
}

// Trois roues, une coque de noyer, et beaucoup trop de toile.
export function char() {
  const b = new Builder();
  b.loft([{ x: -2.2, y: 1.0, h: 0.3, w: 0.34, color: '#f2e2c0' }, { x: -0.6, y: 1.0, h: 0.46, w: 0.55, color: '#d9503a' }, { x: 1.0, y: 1.0, h: 0.38, w: 0.4, color: '#d9503a' }, { x: 3.2, y: 0.95, h: 0.1, w: 0.1, color: CREAM }], 8, { belly: '#8f3026' });
  spar(b, [-1.1, 0.85, -2.5], [-1.1, 0.85, 2.5], 0.13, '#6f4e33');
  for (const s of [-1, 1]) wheel(b, -1.1, s * 2.5, 0.72, 0.24, '#f2c14e');
  wheel(b, 2.75, 0, 0.5, 0.22, '#f2c14e');
  b.pole(0.3, 1.2, 0, 6.6, 0.08, '#5a4636');
  sail(b, [0.25, 7.7, 0], [0.2, 1.8, 0], [-3.2, 2.0, 0.35], ['#fff3dc', '#fff3dc', '#f2a23c', '#fff3dc', '#e2603a', '#fff3dc'], 0.9);
  sail(b, [0.35, 6.4, 0], [2.9, 1.3, 0], [0.6, 1.6, 0.3], ['#f2a23c', '#fff3dc', '#e2603a'], 0.5);
  sailor(b, -0.9, 1.25, 0, '#e8e0d0', '#2f7f86');
  // L'écharpe du pilote
  b.tri([-1.0, 2.2, 0.05], [-1.0, 2.0, 0.05], [-2.4, 2.45, 0.35], '#2f7f86');
  lantern(b, 2.3, 1.35, 0, 0.36);
  return b.build();
}

// Une maison qui a pris la route.
export function roulotte() {
  const b = new Builder();
  b.box(-0.2, 1.15, 0, 5.6, 0.3, 2.5, WOOD);
  for (const x of [-2.0, 1.7]) for (const s of [-1, 1]) wheel(b, x, s * 1.45, 0.98, 0.36, '#2f7f86');
  b.box(-0.5, 1.45, 0, 4.4, 1.9, 2.2, '#c8603a', { top: 1.06, topColor: '#7a3c28' });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      b.box(-1.95 + i * 1.45, 1.95, s * 1.16, 0.75, 0.85, 0.08, WARM, { glow: 0.95 });
      for (const q of [-1, 1]) b.box(-1.95 + i * 1.45 + q * 0.5, 1.92, s * 1.18, 0.2, 0.92, 0.08, '#2f7f86');
    }
    b.box(-0.5, 1.5, s * 1.17, 4.5, 0.16, 0.08, BRASS);
  }
  // Le toit rond, rayé, et son tuyau
  const n = 7;
  for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) {
    const at = (j, x) => [x, 3.3 + Math.sin((j / n) * Math.PI) * 0.95, Math.cos((j / n) * Math.PI) * 1.4];
    const [x0, x1] = [-3.05 + k * 0.86, -3.05 + (k + 1) * 0.86];
    b.quad(at(i, x0), at(i, x1), at(i + 1, x1), at(i + 1, x0), k % 2 ? CREAM : '#2f7f86');
  }
  for (const x of [-3.0, 2.05]) for (let i = 0; i < n; i++) b.tri([x, 3.3, 0], [x, 3.3 + Math.sin((i / n) * Math.PI) * 0.95, Math.cos((i / n) * Math.PI) * 1.4], [x, 3.3 + Math.sin(((i + 1) / n) * Math.PI) * 0.95, Math.cos(((i + 1) / n) * Math.PI) * 1.4], '#e6a768');
  b.pole(-1.6, 3.9, 0.4, 1.5, 0.14, '#4a4048');
  b.box(-1.6, 5.3, 0.4, 0.5, 0.14, 0.5, '#4a4048');
  // Le cocher, sous son auvent, et la petite voile qui aide
  sailor(b, 2.1, 1.45, 0, '#8c3f5c', '#f2c14e');
  b.quad([1.7, 3.35, -1.3], [1.7, 3.35, 1.3], [3.1, 2.95, 1.2], [3.1, 2.95, -1.2], '#f2a23c');
  b.pole(0.6, 4.1, 0, 3.2, 0.09, '#6f4e33');
  sail(b, [0.6, 7.1, 0], [0.6, 4.5, 0], [-2.0, 4.6, 0.2], ['#f2a23c', CREAM, '#f2a23c'], 0.5);
  // Des casseroles et un tapis à sécher
  b.box(-2.95, 2.3, 0.4, 0.1, 0.9, 0.9, '#8c3f5c');
  b.box(-2.98, 2.45, 0.4, 0.1, 0.5, 0.5, '#f2c14e');
  lantern(b, 3.0, 2.3, 0.9, 0.44);
  lantern(b, 3.0, 2.3, -0.9, 0.44);
  return b.build();
}

const dome = (b, x, y, z, r, color, tip = BRASS) => {
  b.lathe(x, z, [{ y, r: r * 0.94, color }, { y: y + r * 0.5, r: r * 1.05, color }, { y: y + r * 0.95, r: r * 0.8, color: shade(color, 1.06) }, { y: y + r * 1.35, r: r * 0.34, color: shade(color, 1.12) }, { y: y + r * 1.62, r: 0.04, color: shade(color, 1.12) }], 10);
  b.pole(x, y + r * 1.5, z, 0.75, 0.05, tip);
  b.box(x, y + r * 1.5 + 0.7, z, 0.24, 0.24, 0.24, tip, { glow: 0.5 });
};
// Cent lits, un bassin, douze musiciens : le plus grand hôtel à n'avoir pas d'adresse.
export function serail() {
  const b = new Builder();
  b.box(0, 1.5, 0, 12.2, 0.6, 4.6, '#7a4a30');
  for (const x of [-4.7, -1.6, 1.6, 4.6]) for (const s of [-1, 1]) wheel(b, x, s * 2.5, 1.35, 0.5, '#c8443a');
  b.box(0, 2.1, 0, 11.4, 2.0, 4.0, '#e6bc84', { topColor: '#f0d2a4' });
  for (const s of [-1, 1]) {
    b.box(0, 3.95, s * 2.02, 11.5, 0.22, 0.1, '#2f7f86');
    for (let i = 0; i < 7; i++) {
      b.box(-4.6 + i * 1.53, 2.55, s * 2.02, 0.7, 0.95, 0.08, WARM, { glow: 1 });
      b.box(-4.6 + i * 1.53, 3.5, s * 2.02, 0.42, 0.22, 0.08, WARM, { glow: 1 });
    }
    // Des lampions, d'un bout à l'autre du pont
    for (let i = 0; i < 9; i++) b.box(-5.4 + i * 1.35, 4.75 - Math.sin((i / 8) * Math.PI) * 0.3, s * 1.9, 0.26, 0.3, 0.26, ['#ffd98c', '#ff8f6a', '#8fe0ff'][i % 3], { glow: 1 });
  }
  b.box(-1.4, 4.1, 0, 5.0, 1.9, 2.9, '#f0d2a4', { topColor: '#e6bc84' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(-3.2 + i * 1.2, 4.55, s * 1.47, 0.6, 0.9, 0.08, WARM, { glow: 1 });
  dome(b, -1.4, 6.0, 0, 1.55, '#2f8f94');
  for (const [x, z] of [[-3.7, -1.1], [-3.7, 1.1], [1.0, -1.1], [1.0, 1.1]]) {
    b.pole(x, 4.1, z, 2.9, 0.26, '#f6e6c8');
    dome(b, x, 7.0, z, 0.42, '#c8603a');
  }
  // Un bassin et deux palmes à l'avant, un étendard à l'arrière
  b.box(3.6, 4.05, 0, 2.6, 0.3, 2.4, '#f6e6c8', { topColor: '#58c4c8' });
  for (const s of [-1, 1]) {
    b.pole(4.9, 4.1, s * 1.1, 2.0, 0.1, '#7d5a3c');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      b.tri([4.9, 6.1, s * 1.1], [4.9 + Math.cos(a) * 1.0, 6.3, s * 1.1 + Math.sin(a) * 1.0], [4.9 + Math.cos(a + 0.5) * 1.1, 5.7, s * 1.1 + Math.sin(a + 0.5) * 1.1], i % 2 ? '#4f8a45' : '#639c4c');
    }
  }
  b.pole(-5.3, 4.1, 0, 4.6, 0.09, '#6f4e33');
  b.tri([-5.3, 8.6, 0], [-5.3, 7.2, 0], [-8.0, 7.9, 0.4], '#c8443a', 0.3);
  lantern(b, 6.2, 3.1, 0, 0.7);
  return b.build();
}

// Un navire de mer égaré dans le désert a monté des roues, comme tout le monde.
const AXLES = { voilier: [2.2, 1.0, 0.8], paquebot: [5.4, 1.9, 1.05], cargo: [4.2, 1.7, 1.0], souveraine: [9.5, 2.6, 1.4], canot: [1.1, 0.75, 0.42], fantome: null };
export const rolling = (type) => () => {
  const at = AXLES[type] === undefined ? [1.9, 1.1, 0.75] : AXLES[type];
  if (!at) return shipModels[type]();
  const b = new Builder();
  const [long, wide, r] = at;
  for (const x of [-long, long * 0.8]) for (const s of [-1, 1]) wheel(b, x, s * wide, r, 0.32);
  const ship = shipModels[type]();
  ship.translate(0, r * 0.9, 0);
  return join(ship, b.build());
};
export const sandModels = { char, roulotte, serail };

// Le Vaillant n'a pas de roues : il a des chenilles, et il en est très fier.
export function crawlers() {
  const b = new Builder();
  for (const s of [-1, 1]) {
    b.box(0, 0.05, s * 1.35, 4.2, 0.95, 0.55, '#4a3a34', { top: 0.86, topColor: '#6b5040' });
    for (const x of [-1.4, -0.45, 0.45, 1.4]) b.box(x, 0.32, s * 1.65, 0.55, 0.42, 0.1, BRASS);
  }
  return b.build();
}

// Une remorque pour ce qui n'a pas appris à rouler : barge, vedette et voiliers de course. `r` : ses roues.
export function trailer(geo, long, wide, r) {
  const b = new Builder();
  for (const x of [-long, long]) {
    b.box(x, r * 0.75, 0, 0.3, 0.3, wide * 2, '#6b5040');
    for (const s of [-1, 1]) wheel(b, x, s * wide, r, 0.3);
  }
  return join(geo.translate(0, r * 0.95, 0), b.build());
}

// Un fennec au galop : surtout des oreilles.
export function fennec() {
  const b = new Builder();
  const [coat, light, cream, dark, pink] = ['#dca066', '#efc08a', '#fff0d8', '#6b3f2c', '#f0a08c'];
  b.loft([
    { x: -1.9, y: 0.95, h: 0.2, w: 0.22, color: coat }, { x: -1.4, y: 1.0, h: 0.62, w: 0.58, color: coat }, { x: -0.2, y: 0.95, h: 0.62, w: 0.55, color: coat },
    { x: 0.9, y: 1.05, h: 0.66, w: 0.58, color: light }, { x: 1.5, y: 1.35, h: 0.5, w: 0.44, color: light },
  ], 9, { belly: cream });
  // La tête : un museau pointu, deux yeux noirs
  b.loft([
    { x: 1.35, y: 1.85, h: 0.45, w: 0.5, color: light }, { x: 1.9, y: 1.95, h: 0.62, w: 0.68, color: light }, { x: 2.5, y: 1.8, h: 0.4, w: 0.42, color: light },
    { x: 3.05, y: 1.65, h: 0.2, w: 0.2, color: cream }, { x: 3.2, y: 1.64, h: 0.14, w: 0.14, color: dark }, { x: 3.26, y: 1.64, h: 0.02, w: 0.02, color: dark },
  ], 9, { belly: cream });
  for (const s of [-1, 1]) {
    b.box(2.42, 1.98, s * 0.42, 0.22, 0.24, 0.12, '#241a1c');
    b.box(2.48, 2.1, s * 0.48, 0.08, 0.08, 0.06, '#ffffff', { glow: 1 });
    // L'oreille, plus grande que la tête
    const [root, out, tip, back] = [[2.25, 2.4, s * 0.06], [1.8, 1.95, s * 0.98], [1.4, 3.85, s * 1.2], [0.95, 2.1, s * 0.3]];
    b.tri(root, out, tip, pink, 0.1);
    b.tri(out, back, tip, coat);
    b.tri(back, root, tip, light);
    // Les pattes, étirées par la course
    for (const [x, lean, y] of [[1.15, 0.85, 0.85], [-1.35, -0.85, 0.85]]) {
      b.quad([x - 0.16, y, s * 0.32], [x + 0.2, y, s * 0.32], [x + lean + 0.1, 0.05, s * 0.36], [x + lean - 0.14, 0.05, s * 0.36], coat);
      b.quad([x - 0.16, y, s * 0.5], [x + lean - 0.14, 0.05, s * 0.5], [x + lean + 0.1, 0.05, s * 0.5], [x + 0.2, y, s * 0.5], light);
      b.box(x + lean + 0.05, 0, s * 0.43, 0.36, 0.16, 0.26, dark);
    }
  }
  // La queue en panache
  b.loft([
    { x: -4.3, y: 1.75, h: 0.05, w: 0.05, color: dark }, { x: -3.9, y: 1.65, h: 0.34, w: 0.34, color: dark }, { x: -3.5, y: 1.5, h: 0.46, w: 0.46, color: light },
    { x: -2.6, y: 1.2, h: 0.4, w: 0.4, color: light }, { x: -1.7, y: 1.0, h: 0.18, w: 0.18, color: coat },
  ], 8);
  return b.build();
}

// --- Rochers et horizon ---------------------------------------------------------------------

// Des couches de grès, usées par le vent : un pied mince, un chapeau trop grand. `kind` tire parfois une carcasse.
export function rock(r, shape, buoy, lamp = false) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const relic = rand();
  const stones = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * TAU + rand() * 0.8;
    const d = i === 0 ? 0 : r * rand.range(0.46, 0.64);
    const s = i === 0 ? r * 0.78 : r * rand.range(0.3, 0.44);
    const h = i === 0 ? r * rand.range(1.25, 1.75) : s * rand.range(1.2, 2.1);
    const from = Math.floor(rand() * 2);
    const c = (k) => OCHRE[(from + k) % 4];
    const waist = rand.range(0.5, 0.72);
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: -2.6, r: s * 1.35, color: OCHRE[0] }, { y: 0.3, r: s * 1.08, color: c(1) }, { y: h * 0.26, r: s * 0.92, color: c(2) }, { y: h * 0.27, r: s * 0.84, color: c(3) },
      { y: h * 0.52, r: s * waist, color: c(1) }, { y: h * 0.66, r: s * waist * 1.05, color: c(2) }, { y: h * 0.7, r: s * 0.9, color: c(3) }, { y: h * 0.9, r: s * 0.86, color: OCHRE[3] }, { y: h, r: s * 0.5, color: OCHRE[4] },
    ], 7, { noise: 0.13, rand, turn: rand() * 2 });
  }
  if (relic < 0.2) ribs(b, r * 0.9, r * 0.3, rand() * 3, 0.8 + r * 0.1);
  signal(b, r * 1.1, r, buoy, lamp);
  return b.build();
}

// Les membrures d'un vieux navire, du temps où il y avait de l'eau.
function ribs(b, x, z, turn, k) {
  b.place([x, -0.3, z], turn, () => {
    b.box(0, 0, 0, 5.4, 0.3, 0.4, '#d8c4a4');
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
      const tall = 2.3 - Math.abs(i) * 0.35;
      b.quad([i * 1.05, 0.1, 0], [i * 1.05 + 0.24, 0.1, 0], [i * 1.05 + 0.24, tall * 0.55, s * 1.2], [i * 1.05, tall * 0.55, s * 1.2], '#e6d4b4');
      b.quad([i * 1.05, tall * 0.55, s * 1.2], [i * 1.05 + 0.24, tall * 0.55, s * 1.2], [i * 1.05 + 0.18, tall, s * 1.0], [i * 1.05 + 0.05, tall, s * 1.0], '#f0e2c6');
    }
  }, k);
}

// À l'horizon : des tables de grès, deux aiguilles, et l'épave d'un très grand navire.
export function mesas() {
  const b = new Builder();
  const rand = makeRng(33);
  const tones = ['#5a3448', '#6e4050', '#824c54', '#965a58', '#a86a60'];
  for (let i = 0; i < 17; i++) {
    const a = -2.95 + (i / 16) * 2.8 + rand.range(-0.05, 0.05);
    const far = rand.range(215, 300);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    const needle = i % 5 === 3;
    const h = needle ? rand.range(34, 48) : rand.range(16, 34);
    const w = needle ? h * 0.2 : h * rand.range(0.8, 1.5);
    b.lathe(x, z, [
      { y: -8, r: w * 1.8, color: tones[0] }, { y: h * 0.28, r: w * 1.22, color: tones[1] }, { y: h * 0.34, r: w * 1.02, color: tones[2] }, { y: h * 0.62, r: w * 0.96, color: tones[3] },
      { y: h * 0.64, r: w * 0.88, color: tones[2] }, { y: h * 0.94, r: w * 0.82, color: tones[4] }, { y: h, r: w * 0.7, color: '#b87a68' },
    ], 9, { noise: 0.09, rand, turn: rand() * 3 });
  }
  // L'épave : une étrave plus haute qu'une église, et ses côtes au clair de lune
  b.place([-92, -6, -176], 0.75, () => {
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) {
      const tall = 30 - Math.abs(i) * 2.6;
      const p = (k) => [i * 7.4, tall * k, s * 13 * Math.sin(k * 2.3)];
      for (let j = 0; j < 5; j++) {
        const [u, v] = [p(j / 5), p((j + 1) / 5)];
        const w = 1.5 - j * 0.2;
        b.quad([u[0] - w, u[1], u[2]], [u[0] + w, u[1], u[2]], [v[0] + w * 0.85, v[1], v[2]], [v[0] - w * 0.85, v[1], v[2]], j % 2 ? '#8a6470' : '#7c5866');
      }
    }
    b.box(0, 0, 0, 84, 3, 3.4, '#6a4a5c');
    b.quad([40, 0, -1.4], [40, 0, 1.4], [52, 38, 0.6], [52, 38, -0.6], '#8a6470');
    b.quad([-30, 18, 0], [-28, 18, 0], [-34, 58, 0], [-35, 58, 0], '#7c5866');
    b.quad([-42, 44, 0], [-42, 45.4, 0], [-22, 50.4, 0], [-22, 49, 0], '#7c5866');
  });
  return b.build();
}

// --- Ce qui court ----------------------------------------------------------------------------

export function scorpion() {
  const b = new Builder();
  const [dark, mid, pale] = ['#3a1c30', '#63304a', '#9a4a5c'];
  b.loft([{ x: -1.5, y: 0.75, h: 0.4, w: 0.55, color: dark }, { x: -0.6, y: 0.85, h: 0.62, w: 0.95, color: mid }, { x: 0.5, y: 0.85, h: 0.6, w: 1.0, color: mid }, { x: 1.3, y: 0.75, h: 0.4, w: 0.66, color: dark }, { x: 1.6, y: 0.7, h: 0.1, w: 0.3, color: dark }], 8, { belly: pale });
  for (const s of [-1, 1]) {
    // Quatre pattes par côté, pliées
    for (let i = 0; i < 4; i++) {
      const x = 0.9 - i * 0.62;
      const [k, f] = [[x + 0.2 - i * 0.12, 1.35, s * 1.65], [x + 0.35 - i * 0.28, 0.02, s * 2.35]];
      spar(b, [x, 0.8, s * 0.7], k, 0.11, mid);
      spar(b, k, f, 0.08, dark);
    }
    // Les pinces
    spar(b, [1.2, 0.8, s * 0.55], [2.2, 0.85, s * 1.35], 0.15, mid);
    b.place([2.65, 0.55, s * 1.45], s * -0.25, () => {
      b.box(0, 0, 0, 0.95, 0.62, 0.72, pale, { top: 0.8 });
      b.quad([0.4, 0.5, -0.34], [0.4, 0.15, -0.34], [1.35, 0.25, -0.12], [1.35, 0.36, -0.12], pale);
      b.quad([0.4, 0.5, 0.34], [0.4, 0.15, 0.34], [1.35, 0.25, 0.12], [1.35, 0.36, 0.12], pale);
    });
    b.box(1.35, 1.12, s * 0.26, 0.2, 0.2, 0.2, '#ffd45e', { glow: 1 });
  }
  // La queue, arquée jusqu'au-dessus de la tête, et son dard
  const arc = [[-1.5, 0.9], [-2.3, 1.4], [-2.6, 2.3], [-2.2, 3.15], [-1.3, 3.6], [-0.4, 3.45]];
  arc.forEach(([x, y], i) => b.box(x, y - 0.3, 0, 0.72 - i * 0.05, 0.6 - i * 0.04, 0.66 - i * 0.05, i % 2 ? pale : mid, { top: 0.85 }));
  b.tri([-0.3, 3.75, -0.2], [-0.3, 3.75, 0.2], [0.65, 2.75, 0], '#ff8a4a', 0.9);
  b.tri([-0.3, 3.2, 0], [-0.3, 3.75, 0], [0.65, 2.75, 0], '#ffb06a', 0.9);
  return b.build();
}

// Le djinn : un entonnoir de sable qui tourne, et quelqu'un dedans, les bras croisés.
export function whirl() {
  const b = new Builder();
  const n = 14;
  for (let k = 0; k < 3; k++) {
    const at = (i, e) => {
      const t = i / n;
      const a = t * 7.2 + (k / 3) * TAU;
      const r = 0.35 + 2.3 * t ** 1.4;
      return [Math.cos(a) * r, 0.1 + t * 4.3 + e, Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++) b.quad(at(i, 0), at(i + 1, 0), at(i + 1, 0.85), at(i, 0.7), i % 2 ? '#e6b27a' : '#cf9058', 0.12);
  }
  return b.build();
}
export function djinn() {
  const b = new Builder();
  const skin = '#4f86a8';
  b.lathe(0, 0, [{ y: 2.4, r: 0.5, color: '#e6b27a' }, { y: 3.6, r: 0.85, color: shade(skin, 0.86) }, { y: 4.7, r: 1.25, color: skin }, { y: 5.4, r: 1.05, color: shade(skin, 1.08) }, { y: 5.6, r: 0.4, color: skin }], 9, { squash: 0.72 });
  // Les bras, croisés
  for (const s of [-1, 1]) {
    spar(b, [0, 5.1, s * 1.05], [0.75, 4.3, s * 0.95], 0.26, skin);
    spar(b, [0.75, 4.3, s * 0.95], [1.05, 4.5, s * -0.5], 0.23, shade(skin, 1.08));
    b.box(0.85, 4.15, s * 0.8, 0.4, 0.5, 0.4, BRASS);
  }
  b.box(0.05, 5.6, 0, 0.95, 1.0, 0.95, shade(skin, 1.12), { top: 0.96 });
  b.box(0.6, 5.62, 0, 0.3, 0.45, 0.6, '#243448');
  for (const s of [-1, 1]) {
    b.box(0.53, 6.18, s * 0.24, 0.08, 0.17, 0.2, '#fff0a8', { glow: 1 });
    b.box(0.56, 6.4, s * 0.25, 0.1, 0.09, 0.3, '#243448');
    b.box(0.05, 5.75, s * 0.55, 0.14, 0.26, 0.1, BRASS, { glow: 0.3 });
  }
  b.lathe(0.02, 0, [{ y: 6.5, r: 0.72, color: '#f2e2c0' }, { y: 6.85, r: 0.86, color: '#f6ecd8' }, { y: 7.2, r: 0.62, color: '#f2e2c0' }, { y: 7.45, r: 0.12, color: '#e2703a' }], 9);
  b.box(0.72, 6.85, 0, 0.2, 0.3, 0.26, '#e2503e', { glow: 0.7 });
  b.tri([0.55, 7.0, 0.12], [0.55, 7.0, -0.12], [0.35, 8.2, 0], '#e2703a');
  return b.build();
}

// --- Mille-Anneaux -----------------------------------------------------------------------------

export function wormHead() {
  const b = new Builder();
  const [back, side, soft] = ['#7a3f3a', '#a85c46', '#e6b48c'];
  b.loft([{ x: -2.4, h: 1.9, w: 2.1, color: back }, { x: -0.8, h: 2.25, w: 2.5, color: side }, { x: 0.9, h: 2.1, w: 2.35, color: back }], 10, { belly: soft });
  // La gueule : trois mâchoires grandes ouvertes, des dents, et une braise au fond
  for (let j = 0; j < 3; j++) {
    const mid = (j / 3) * TAU + Math.PI / 2;
    const at = (x, r, da) => [x, Math.sin(mid + da) * r, Math.cos(mid + da) * r * 1.1];
    b.quad(at(0.9, 2.2, -0.95), at(0.9, 2.3, 0), at(3.0, 2.75, 0), at(2.4, 2.6, -0.62), side);
    b.quad(at(0.9, 2.3, 0), at(0.9, 2.2, 0.95), at(2.4, 2.6, 0.62), at(3.0, 2.75, 0), shade(side, 1.08));
    b.tri(at(2.4, 2.6, -0.62), at(3.0, 2.75, 0), at(3.5, 2.1, -0.2), back);
    b.tri(at(2.4, 2.6, 0.62), at(3.0, 2.75, 0), at(3.5, 2.1, 0.2), back);
    for (const da of [-0.62, -0.32, 0, 0.32, 0.62]) b.tri(at(2.1, 2.35, da - 0.1), at(2.1, 2.35, da + 0.1), at(2.5, 1.3, da), CREAM, 0.25);
  }
  b.lathe(0, 0, [{ y: 0, r: 0.01, color: '#ff8a3c', glow: 1 }], 3, { cap: false });
  for (let i = 0; i < 10; i++) {
    const [p, q] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
    const rim = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r * 1.1];
    b.quad(rim(p, 1.95, 1.3), rim(q, 1.95, 1.3), rim(q, 1.05, 0.5), rim(p, 1.05, 0.5), '#5a1c2c');
    b.tri(rim(p, 1.05, 0.5), rim(q, 1.05, 0.5), [0.3, 0, 0], '#ff7a3c', 0.9);
  }
  for (const s of [-1, 1]) for (const [x, y] of [[-0.4, 1.7], [0.3, 1.85]]) b.box(x, y, s * 1.55, 0.36, 0.36, 0.36, '#ffe08a', { glow: 1 });
  return b.build();
}
export function wormRing() {
  const b = new Builder();
  b.loft([{ x: -1.65, h: 1.55, w: 1.7, color: '#5e2f34' }, { x: -1.1, h: 2.0, w: 2.2, color: '#a85c46' }, { x: 0.6, h: 2.1, w: 2.3, color: '#7a3f3a' }, { x: 1.5, h: 1.6, w: 1.75, color: '#5e2f34' }], 10, { belly: '#e6b48c' });
  for (const [a, k] of [[0.5, 1], [Math.PI / 2, 1.35], [Math.PI - 0.5, 1]]) {
    const at = (x, r, da = 0) => [x, Math.sin(a + da) * r, Math.cos(a + da) * r * 1.08];
    b.tri(at(-0.7, 2.0, -0.14), at(-0.7, 2.0, 0.14), at(-1.4, 2.1 + 0.75 * k), '#e6b48c');
    b.tri(at(0.2, 2.05), at(-0.7, 2.0, 0.14), at(-1.4, 2.1 + 0.75 * k), '#cf8f68');
    b.tri(at(0.2, 2.05), at(-0.7, 2.0, -0.14), at(-1.4, 2.1 + 0.75 * k), '#f0c8a0');
  }
  return b.build();
}
// Le dernier anneau, plus petit : il rougeoie, et finit en braise.
export function wormTail() {
  const b = new Builder();
  b.loft([{ x: -3.4, h: 0.08, w: 0.08, color: '#fff0b0' }, { x: -2.2, h: 0.7, w: 0.75, color: '#ffb04a' }, { x: -0.8, h: 1.35, w: 1.5, color: '#ff7a3c' }, { x: 0.7, h: 1.7, w: 1.85, color: '#c8503a' }, { x: 1.5, h: 1.5, w: 1.6, color: '#7a3038' }], 10, { glow: 0.85 });
  return b.build();
}
