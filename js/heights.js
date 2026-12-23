// Les modèles de la Mer de nuages : pics, navires volants, et ce qui rôde là-haut. Mêmes règles que models.js.
import { BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { makeRng } from './rng.js';

const CREAM = '#f6ecd8';
const WARM = '#ffd58a';
const WICKER = '#b98350';
const ROPE = '#8a6a48';

const lantern = (b, x, y, z, s = 0.4) => b.box(x, y, z, s, s * 1.2, s, '#ffd98c', { glow: 1 });

// Une toile gonflée, cousue en fuseaux de couleur. `profile` : [hauteur, rayon] de bas en haut.
function gores(b, x, z, profile, seg, colors, glow = 0) {
  const at = ([y, r], i) => [x + Math.cos((i / seg) * TAU) * r, y, z + Math.sin((i / seg) * TAU) * r];
  for (let k = 0; k < profile.length - 1; k++) {
    for (let i = 0; i < seg; i++) {
      const c = colors[i % colors.length];
      b.quad(at(profile[k], i), at(profile[k], i + 1), at(profile[k + 1], i + 1), at(profile[k + 1], i), k ? c : shade(c, 0.8), glow * (1 - k / profile.length));
    }
  }
}
// Une carène de dirigeable, le long de x, en fuseaux de couleur.
function carene(b, stations, seg, colors, y) {
  const at = ([x, r], i) => {
    const a = (i / seg) * TAU;
    return [x, y + Math.sin(a) * r, Math.cos(a) * r];
  };
  for (let k = 0; k < stations.length - 1; k++) {
    for (let i = 0; i < seg; i++) b.quad(at(stations[k], i), at(stations[k + 1], i), at(stations[k + 1], i + 1), at(stations[k], i + 1), colors[i % colors.length]);
  }
}
const cord = (b, p, q, w = 0.06) => {
  b.quad([p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [q[0] + w, q[1], q[2]], [q[0] - w, q[1], q[2]], ROPE);
  b.quad([p[0], p[1], p[2] - w], [p[0], p[1], p[2] + w], [q[0], q[1], q[2] + w], [q[0], q[1], q[2] - w], ROPE);
};
function basket(b, w, h) {
  b.box(0, 0, 0, w, h, w, WICKER, { top: 1.12 });
  b.box(0, h, 0, w * 1.24, 0.16, w * 1.24, '#8a5a34');
}
function rider(b, x, y, z, coat) {
  b.box(x, y, z, 0.42, 0.6, 0.42, coat);
  b.box(x, y + 0.6, z, 0.34, 0.34, 0.34, '#f0c8a4');
}

const STRIPES = [['#e2503e', CREAM], ['#e9a23b', '#fff0cf'], ['#3f8fb0', CREAM, '#f2c14e', CREAM], ['#7f5cb0', '#f3d7ea']];
export const BALLOONS = STRIPES.length;
export function balloon(look = 0) {
  const b = new Builder();
  basket(b, 1.35, 0.85);
  rider(b, 0.18, 0.7, 0.2, '#3f7f8c');
  const mouth = 2.15;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cord(b, [x * 0.72, 0.9, z * 0.72], [x * 0.62, mouth, z * 0.62]);
  b.box(0, 1.5, 0, 0.5, 0.36, 0.5, '#4a4048');
  b.box(0, 1.86, 0, 0.34, 0.5, 0.34, '#ffb84a', { glow: 1, top: 0.3 });
  gores(b, 0, 0, [[mouth, 0.8], [3.2, 1.85], [4.3, 2.4], [5.4, 2.35], [6.3, 1.7], [6.9, 0.6], [7.0, 0.02]], 12, STRIPES[look % BALLOONS], 0.42);
  return b.build();
}

export function plane() {
  const b = new Builder();
  b.loft([
    { x: -3.6, y: 1.4, h: 0.16, w: 0.12, color: '#c8432f' }, { x: -2.6, y: 1.35, h: 0.4, w: 0.34, color: '#d9503a' }, { x: 0.4, y: 1.3, h: 0.7, w: 0.62, color: '#d9503a' },
    { x: 1.9, y: 1.35, h: 0.66, w: 0.6, color: CREAM }, { x: 2.5, y: 1.35, h: 0.3, w: 0.3, color: CREAM },
  ], 8, { belly: CREAM });
  // Deux ailes l'une sur l'autre, des haubans, des cocardes
  for (const y of [0.95, 2.75]) {
    b.box(0.9, y, 0, 1.55, 0.14, 7.4, y > 2 ? '#d9503a' : CREAM, { topColor: y > 2 ? '#e8604a' : CREAM });
    for (const s of [-1, 1]) b.box(0.9, y + 0.01, s * 3.3, 1.57, 0.14, 0.8, CREAM, { topColor: y > 2 ? '#fff6e4' : '#d9503a' });
  }
  for (const s of [-1, 1]) {
    for (const x of [0.4, 1.4]) b.pole(x, 1.05, s * 2.4, 1.7, 0.05, '#6f4e33');
    b.lathe(0.9, s * 2.3, [{ y: 2.9, r: 0.62, color: '#3f6fb0' }, { y: 2.94, r: 0.62, color: '#3f6fb0' }, { y: 2.95, r: 0.32, color: CREAM }], 9);
  }
  // L'empennage, le pilote et son écharpe
  b.box(-3.2, 1.45, 0, 0.95, 0.1, 2.7, CREAM);
  b.tri([-3.7, 1.5, 0], [-2.7, 1.5, 0], [-3.65, 2.75, 0], '#3f6fb0');
  b.box(-0.35, 1.8, 0, 0.5, 0.5, 0.46, '#6d4c37');
  b.box(-0.35, 2.25, 0, 0.4, 0.38, 0.38, '#f0c8a4');
  b.tri([-0.5, 2.25, 0.05], [-0.5, 2.0, 0.05], [-1.7, 2.35, 0.3], '#ffd45e');
  // Les flotteurs
  for (const s of [-1, 1]) {
    b.loft([{ x: -1.5, y: -0.1, h: 0.12, w: 0.1, color: CREAM }, { x: -0.4, y: -0.1, h: 0.3, w: 0.28, color: CREAM }, { x: 1.9, y: -0.1, h: 0.3, w: 0.28, color: '#d9503a' }, { x: 2.6, y: 0.05, h: 0.1, w: 0.1, color: '#d9503a' }].map((k) => k), 6);
    b.pole(0.7, 0.1, s * 0.55, 0.9, 0.06, '#6f4e33');
  }
  // L'hélice, un disque clair
  for (let i = 0; i < 8; i++) {
    const [a, c] = [(i / 8) * TAU, ((i + 0.55) / 8) * TAU];
    b.tri([2.62, 1.35, 0], [2.62, 1.35 + Math.sin(a) * 1.15, Math.cos(a) * 1.15], [2.62, 1.35 + Math.sin(c) * 1.15, Math.cos(c) * 1.15], '#e9dfc8');
  }
  lantern(b, -3.75, 1.35, 0, 0.36);
  lantern(b, 2.1, 1.95, 0, 0.34);
  return b.build();
}

export function airship() {
  const b = new Builder();
  const Y = 4.4;
  carene(b, [[-6.4, 0.05], [-5.6, 0.95], [-3.6, 1.85], [-0.6, 2.25], [2.6, 2.1], [4.8, 1.3], [5.8, 0.45], [6.0, 0.02]], 12, ['#4f8a8f', '#5f9ca0', '#e9dcc0', '#5f9ca0', '#4f8a8f', '#467c82'], Y);
  // Les gouvernes
  for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = (x, d) => [x, Y + dy * d, dz * d];
    for (const w of [0, 1]) b.tri(at(-6.3, 0.3), at(w ? -4.2 : -6.6, w ? 1.4 : 2.7), at(w ? -6.6 : -4.2, w ? 2.7 : 1.4), w ? '#c8643a' : '#d9764a');
  }
  // La nacelle et ses moteurs
  b.box(0.2, 0.55, 0, 4.6, 1.35, 1.7, '#7a4e34', { top: 1.08 });
  b.box(2.75, 0.95, 0, 0.7, 0.9, 1.3, '#7a4e34', { shift: 0.2 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.box(-1.4 + i * 1.05, 1.0, s * 0.9, 0.55, 0.5, 0.08, WARM, { glow: 1 });
    b.box(-1.2, 1.5, s * 1.9, 1.2, 0.6, 0.6, '#4a4048');
    b.box(-1.9, 1.35, s * 1.9, 0.08, 0.9, 1.3, '#cdbfa6');
    b.box(-1.0, 1.75, s * 1.3, 0.16, 0.12, 1.0, ROPE);
    for (const x of [-1.8, 0.2, 2.0]) cord(b, [x, 1.9, s * 0.8], [x, Y - 1.5, s * 1.2]);
  }
  lantern(b, 3.3, 1.2, 0, 0.5);
  lantern(b, -6.5, Y - 0.2, 0, 0.36);
  return b.build();
}

export function palace() {
  const b = new Builder();
  const Y = 6.0;
  carene(b, [[-8.4, 0.05], [-7.4, 1.2], [-5.0, 2.3], [-1.4, 2.75], [2.8, 2.6], [5.8, 1.75], [7.4, 0.7], [7.8, 0.02]], 14, ['#f6ecd8', '#e6b64e', '#f6ecd8', '#fff6e6', '#f6ecd8', '#fff6e6', '#f6ecd8'], Y);
  for (const [dy, dz] of [[1, 0], [0, 1], [0, -1]]) {
    const at = (x, d) => [x, Y + dy * d, dz * d];
    b.quad(at(-8.2, 0.4), at(-8.9, 3.2), at(-7.4, 3.2), at(-5.4, 1.9), '#a8485a');
  }
  // Une couronne de lampions tout le long de la carène
  const tints = ['#ffd98c', '#ff8f6a', '#8fe0ff', '#ffb0d8'];
  for (let i = 0; i <= 14; i++) {
    const x = -6.6 + i * 0.94;
    const r = 2.8 * Math.sqrt(Math.max(0.05, 1 - ((x + 0.4) / 8.2) ** 2));
    for (const s of [-1, 1]) b.box(x, Y - 0.2, s * (r + 0.05), 0.26, 0.26, 0.26, tints[i % 4], { glow: 1 });
  }
  // Deux ponts vitrés et une terrasse
  const deck = (y, len, w, x) => {
    b.box(x, y, 0, len, 1.05, w, '#f6efe0', { topColor: '#c79f6e' });
    for (const s of [-1, 1]) for (let i = 0; i < Math.floor(len / 0.95); i++) b.box(x - len / 2 + 0.6 + i * 0.95, y + 0.32, (s * w) / 2, 0.5, 0.44, 0.08, WARM, { glow: 1 });
  };
  deck(0.4, 9.4, 2.8, -0.2);
  deck(1.45, 7.2, 2.3, -0.4);
  b.box(4.9, 0.55, 0, 1.3, 0.8, 1.9, '#a8485a', { top: 0.85 });
  for (const s of [-1, 1]) for (const x of [-3.6, -1.2, 1.2, 3.4]) cord(b, [x, 2.4, s * 1.0], [x, Y - 2.0, s * 1.4]);
  lantern(b, 5.8, 1.3, 0, 0.55);
  return b.build();
}

// Des naufragés du ciel : un panier sous un grand parachute.
export function parachute() {
  const b = new Builder();
  basket(b, 1.5, 0.7);
  rider(b, -0.3, 0.5, -0.25, '#c9473c');
  rider(b, 0.35, 0.5, 0.25, '#d9b24c');
  gores(b, 0, 0, [[3.7, 2.3], [4.5, 2.0], [5.1, 1.2], [5.35, 0.02]], 10, ['#e8893a', CREAM], 0.3);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    cord(b, [Math.cos(a) * 0.8, 0.8, Math.sin(a) * 0.8], [Math.cos(a) * 2.2, 3.7, Math.sin(a) * 2.2], 0.05);
  }
  lantern(b, 0.9, 0.9, 0.6, 0.4);
  return b.build();
}

// Une grappe de ballons, pour faire voler ce qui n'est pas fait pour ça.
export function bunches(spots) {
  const b = new Builder();
  const tints = ['#e2503e', '#ffcf5a', '#5fb0d8', '#8fcf8a', '#e08ac0', '#f6ecd8'];
  spots.forEach(([x, z, y, foot], i) => {
    const c = tints[i % tints.length];
    cord(b, [x * 0.8, foot, z * 0.8], [x, y, z], 0.05);
    gores(b, x, z, [[y, 0.2], [y + 0.7, 1.2], [y + 1.7, 1.5], [y + 2.6, 1.0], [y + 3.0, 0.02]], 9, [c, shade(c, 1.12)], 0.12);
  });
  return b.build();
}

// Met deux modèles bout à bout.
export function join(...parts) {
  const g = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['color', 3], ['glow', 1], ['bend', 2]]) {
    const all = parts.map((p) => p.attributes[name].array);
    const out = new Float32Array(all.reduce((s, a) => s + a.length, 0));
    let at = 0;
    for (const a of all) {
      out.set(a, at);
      at += a.length;
    }
    g.setAttribute(name, new BufferAttribute(out, size));
  }
  g.computeBoundingSphere();
  return g;
}

// --- Les pics -----------------------------------------------------------------------------

// Un pic ordinaire se survole : rond, brun, coiffé d'herbe. Une aiguille ne se survole pas : pâle, haute, un fanion en haut.
export function crag(r, shape, low, mark) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const n = low ? 3 + Math.floor(rand() * 2) : 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand() * 0.8;
    const d = i === 0 ? 0 : r * rand.range(0.42, 0.62);
    const s = i === 0 ? r * 0.74 : r * rand.range(0.34, 0.5);
    const h = low ? (i === 0 ? r * rand.range(0.75, 1.0) : s * rand.range(0.8, 1.3)) : i === 0 ? 7.4 + r * 0.7 : 3.4 + rand() * 1.6;
    const tone = low ? rand.pick(['#7c6a62', '#86746a', '#70615e']) : rand.pick(['#8494ac', '#7c8ca6', '#90a0b6']);
    const [foot, crown, tip] = low ? ['#4a4450', '#71855a', '#8aa268'] : ['#46506a', '#dfe8f2', '#ffffff'];
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: -9, r: s * 1.5, color: foot }, { y: 0, r: s * 1.12, color: tone }, { y: h * 0.5, r: s * (low ? 0.86 : 0.62), color: shade(tone, 1.14) },
      { y: h * 0.8, r: s * (low ? 0.6 : 0.36), color: crown }, { y: h, r: s * (low ? 0.2 : 0.05), color: tip },
    ], low ? 7 : 6, { noise: low ? 0.16 : 0.12, rand, turn: rand() * 2 });
  }
  if (!low) {
    const top = 7.4 + r * 0.7;
    b.pole(0, top - 0.7, 0, 1.9, 0.06, '#5a4636');
    b.tri([0, top + 1.2, 0], [0, top + 0.5, 0], [-1.3, top + 0.85, 0.2], '#e2503e', 0.3);
  } else if (rand() < 0.6) {
    // Un mélèze penché par le vent
    const [x, z] = [r * 0.2, -r * 0.15];
    b.lathe(x, z, [{ y: r * 0.7, r: 0.12, color: '#5a4636' }, { y: r * 0.7 + 0.5, r: 0.62, color: '#c9913c' }, { y: r * 0.7 + 1.9, r: 0.04, color: '#e6b25a' }], 6);
  }
  mark?.(b, low ? r * 0.8 : 7.4 + r * 0.7);
  return b.build();
}

// À l'horizon, d'autres montagnes percent les nuages.
export function peaks() {
  const b = new Builder();
  const rand = makeRng(21);
  for (let i = 0; i < 19; i++) {
    const a = -2.85 + (i / 18) * 2.6 + rand.range(-0.04, 0.04);
    const far = rand.range(210, 300);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    const h = rand.range(20, 46) * (Math.abs(i - 5) < 1.2 ? 1.7 : 1);
    const w = h * rand.range(0.62, 0.85);
    b.lathe(x, z, [
      { y: -8, r: w * 1.25, color: '#39415e' }, { y: h * 0.3, r: w * 0.84, color: '#4d5777' }, { y: h * 0.56, r: w * 0.5, color: '#707ca0' },
      { y: h * 0.74, r: w * 0.29, color: '#dfe7f4' }, { y: h, r: w * 0.02, color: '#ffffff' },
    ], 7, { noise: 0.15, rand, turn: rand() * 3 });
  }
  return b.build();
}

// Une colonne d'air chaud sort d'une cheminée de roche.
export function chimney() {
  const b = new Builder();
  const rand = makeRng(5);
  b.lathe(0, 0, [
    { y: -8, r: 3.4, color: '#3c3844' }, { y: -0.4, r: 2.5, color: '#6a5550' }, { y: 0.9, r: 2.0, color: '#8a6a58' }, { y: 0.9, r: 1.35, color: '#ffb060', glow: 0.9 }, { y: 0.2, r: 0.9, color: '#ff8a3c', glow: 1 },
  ], 9, { noise: 0.12, rand });
  return b.build();
}

// --- Les monstres -------------------------------------------------------------------------

// Un boulet de nuage : plusieurs bosses molles.
function puffs(b, list, rand, noise = 0.1) {
  for (const [x, y, z, r, c] of list) {
    b.lathe(x, z, [{ y: y - r * 0.72, r: r * 0.5, color: shade(c, 0.72) }, { y: y - r * 0.2, r: r * 0.98, color: shade(c, 0.9) }, { y: y + r * 0.35, r: r * 0.88, color: c }, { y: y + r * 0.8, r: r * 0.45, color: shade(c, 1.16) }, { y: y + r, r: r * 0.05, color: shade(c, 1.22) }], 9, { noise, rand });
  }
}
export function rainCloud() {
  const b = new Builder();
  const rand = makeRng(17);
  puffs(b, [[0, 0, 0, 1.7, '#5c6284'], [1.3, -0.2, 0.6, 1.2, '#6a7094'], [-1.4, -0.15, 0.2, 1.3, '#565c7e'], [0.1, -0.2, -1.2, 1.2, '#62688c'], [-0.3, -0.25, 1.35, 1.15, '#6a7094']], rand);
  // Une moue et deux yeux, tournés vers l'avant
  for (const s of [-1, 1]) {
    b.box(1.75, 0.62, s * 0.55, 0.34, 0.4, 0.34, '#fff2b0', { glow: 1 });
    b.quad([1.6, 1.34, s * 0.95], [1.95, 1.3, s * 0.95], [1.95, 1.06, s * 0.2], [1.6, 1.1, s * 0.2], '#2c3050');
  }
  return b.build();
}

// L'oiseau-tonnerre : un aigle d'orage. Les ailes battent (WING), leurs bouts luisent.
export function thunderbird() {
  const b = new Builder();
  const [dark, mid, spark] = ['#2f3a68', '#4a5a96', '#9fe4ff'];
  b.loft([{ x: -2.6, y: 0, h: 0.12, w: 0.5, color: mid }, { x: -1.4, y: 0, h: 0.42, w: 0.5, color: dark }, { x: 0.6, y: 0.1, h: 0.62, w: 0.66, color: dark }, { x: 1.5, y: 0.3, h: 0.44, w: 0.44, color: '#f2efe4' }, { x: 2.2, y: 0.35, h: 0.3, w: 0.3, color: '#f2efe4' }], 8, { belly: mid });
  b.loft([{ x: 2.15, y: 0.3, h: 0.24, w: 0.2, color: '#ffc13c' }, { x: 2.75, y: 0.2, h: 0.14, w: 0.12, color: '#ffc13c' }, { x: 2.95, y: -0.1, h: 0.03, w: 0.03, color: '#e08a20' }], 6);
  for (const s of [-1, 1]) {
    b.box(1.95, 0.48, s * 0.27, 0.2, 0.16, 0.1, '#ffef7a', { glow: 1 });
    // L'aile : une épaule, un poignet, et un éventail de plumes aux bouts lumineux. Plus on s'éloigne du corps, plus elle bat.
    const at = (x, z, y = 0.25) => [x, y, s * z];
    const wing = (pts, color, glow = 0) => b.tri(...pts, color, glow, pts.map(([, , z]) => [Math.min(0.75, Math.abs(z) * 0.17), 0]));
    const vane = (p, q, r, t, color) => (wing([p, q, r], color), wing([p, r, t], color));
    vane(at(1.1, 0.35), at(-1.2, 0.35), at(-0.9, 1.7), at(1.5, 1.7), dark);
    vane(at(1.5, 1.7), at(-0.9, 1.7), at(-0.35, 2.8), at(1.25, 3.0), shade(dark, 1.14));
    for (let i = 0; i < 4; i++) wing([at(-1.0, 0.4 + i * 0.6, 0.2), at(-0.7, 1.05 + i * 0.6, 0.2), at(-2.15 + i * 0.13, 0.95 + i * 0.68, 0.2)], i % 2 ? mid : shade(mid, 1.15));
    for (let i = 0; i < 6; i++) {
      const a = 1.35 - i * 0.36;
      const [x, z, l] = [1.1 - i * 0.28, 2.95 - i * 0.05, 2.7 - i * 0.16];
      const reach = (k, side) => at(x + Math.sin(a - 0.55) * l * k - Math.cos(a - 0.55) * side, z + Math.cos(a - 0.55) * l * k + Math.sin(a - 0.55) * side, 0.16);
      vane(reach(-0.2, 0.2), reach(-0.2, -0.2), reach(0.66, -0.17), reach(0.66, 0.17), i % 2 ? mid : shade(mid, 0.8));
      wing([reach(0.66, 0.17), reach(0.66, -0.17), reach(1, 0)], spark, 1);
    }
  }
  for (const k of [-0.5, 0, 0.5]) b.tri([-2.2, 0.05, k - 0.2], [-2.2, 0.05, k + 0.2], [-3.8, 0.1, k * 1.9], k ? mid : spark, k ? 0 : 0.8);
  return b.build();
}

// --- Barbe-d'Orage ------------------------------------------------------------------------
// Il regarde vers x. Trois morceaux : la tête, les sourcils et la barbe, qui rapetisse à chaque coup.

export function ogreHead() {
  const b = new Builder();
  const rand = makeRng(40);
  const [g1, g2, g3] = ['#5f6690', '#6d75a2', '#7f88b6'];
  puffs(b, [
    [-1.5, 1.4, 0, 5.2, g1], [-2.6, 0.6, 4.2, 3.6, g2], [-2.6, 0.6, -4.2, 3.6, g2], [-4.8, 0.4, 2.0, 3.2, g1], [-4.8, 0.4, -2.0, 3.2, g1],
    [-1.2, 4.2, 2.7, 2.6, g3], [-1.2, 4.2, -2.7, 2.6, g3], [-2.0, 5.2, 0, 3.0, g3], [0.4, -0.6, 4.4, 2.3, g2], [0.4, -0.6, -4.4, 2.3, g2],
  ], rand, 0.08);
  // Le nez, les joues, les yeux
  puffs(b, [[3.9, 0.9, 0, 1.5, '#a08cb8'], [3.0, 0.2, 2.1, 1.5, '#8f82b0'], [3.0, 0.2, -2.1, 1.5, '#8f82b0']], rand, 0.05);
  for (const s of [-1, 1]) {
    b.lathe(2.9, s * 1.7, [{ y: 1.9, r: 0.95, color: '#fff6cc', glow: 1 }, { y: 2.9, r: 0.8, color: '#fff6cc', glow: 1 }, { y: 3.2, r: 0.2, color: '#fff6cc', glow: 1 }], 9);
    b.box(3.45, 2.35, s * 1.55, 0.5, 0.75, 0.5, '#23264a', { glow: 1 });
  }
  return b.build();
}
export function ogreBrows() {
  const b = new Builder();
  const rand = makeRng(41);
  for (const s of [-1, 1]) puffs(b, [[3.2, 0.2, s * 0.9, 0.8, '#e4e8f6'], [3.1, 0.55, s * 1.9, 0.95, '#f2f4fc'], [2.6, 0.75, s * 3.0, 0.8, '#e4e8f6'], [2.0, 0.6, s * 3.9, 0.55, '#d4daee']], rand, 0.1);
  return b.build();
}
export function ogreBeard() {
  const b = new Builder();
  const rand = makeRng(42);
  const rows = [[3.4, 0, [-3.4, -1.9, -0.6, 0.6, 1.9, 3.4], 1.45, '#dfe4f4'], [4.7, -1.1, [-2.6, -1.2, 0, 1.2, 2.6], 1.35, '#eef1fb'], [5.9, -2.0, [-1.6, -0.5, 0.5, 1.6], 1.15, '#dfe4f4'], [6.9, -2.8, [-0.7, 0.7], 0.95, '#f6f8ff'], [7.7, -3.4, [0], 0.7, '#ffffff']];
  for (const [x, y, zs, r, c] of rows) puffs(b, zs.map((z) => [x - Math.abs(z) * 0.32, y - 0.6, z, r, c]), rand, 0.12);
  // La moustache
  for (const s of [-1, 1]) puffs(b, [[4.5, 0.35, s * 0.9, 0.75, '#ffffff'], [4.1, 0.3, s * 2.0, 0.65, '#f2f4fc'], [3.6, 0.6, s * 3.0, 0.45, '#ffffff']], rand, 0.1);
  return b.build();
}
