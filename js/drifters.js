// L'image de ceux qui dérivent : le dormeur dans son lit, le sous-marin de poche, la barge de l'orchestre.
// Leurs règles sont dans surprises.js. `w` est le monde (scene.js), `part` range les modèles d'un imprévu.
import { Builder, TAU, shade } from './models.js';
import { sledged } from './crystal.js';
import { trailer } from './desert.js';
import { CREAM, FOAM, GOLD, ICE, WARM } from './fx.js';

const SKIN = '#f0c8a4';
const PATCHES = ['#d6574a', '#f2c33c', '#3f8f9d', '#f7ead0', '#6fae6b', '#e8894a'];

// Une boule à facettes.
export const ball = (b, x, y, z, r, color, glow) => b.lathe(x, z, [{ y: y - r * 0.8, r: r * 0.6, color, glow }, { y: y - r * 0.2, r, color, glow }, { y: y + r * 0.45, r: r * 0.85, color, glow }, { y: y + r * 0.95, r: r * 0.25, color, glow }], 9);

// --- Le lit ------------------------------------------------------------------------------

function bed(b) {
  const [wood, dark] = ['#a8693c', '#7c4a2a'];
  for (const z of [-1, 1]) b.box(0, -0.6, z * 1.35, 5.6, 0.7, 0.5, '#c9a06a', { top: 0.96 }); // deux bouées de liège
  b.box(0, 0, 0, 5.4, 0.55, 3.1, wood);
  b.box(0.1, 0.5, 0, 5.0, 0.55, 2.8, '#fff6e2', { top: 0.97 });
  // La tête et le pied du lit, à boules dorées
  for (const [x, h] of [[-2.7, 2.7], [2.75, 1.5]]) {
    b.box(x, 0, 0, 0.32, h, 3.0, wood, { topColor: shade(wood, 1.2) });
    b.box(x, h * 0.35, 0, 0.36, h * 0.36, 2.0, dark);
    for (const z of [-1.5, 1.5]) {
      b.box(x, -0.2, z, 0.44, h + 0.5, 0.44, dark);
      ball(b, x, h + 0.55, z, 0.34, '#ffce5a', 0.35);
    }
  }
}
// La couverture en morceaux, qui retombe sur les côtés. `flat` : repoussée au pied du lit.
function quilt(b, flat) {
  const [from, cols] = flat ? [1.0, 2] : [-0.9, 5];
  const step = (2.6 - from) / cols;
  const lift = (x, z) => 1.12 + (flat ? 0.35 : 0.62 * Math.exp(-z * z * 1.6) * (1 - Math.max(0, x - 1.2) * 0.35));
  const edge = [-1.62, -1.42, -0.5, 0.5, 1.42, 1.62];
  for (let i = 0; i < cols; i++) for (let j = 0; j < 5; j++) {
    const [x0, x1, z0, z1] = [from + i * step, from + (i + 1) * step, edge[j], edge[j + 1]];
    const at = (x, z) => [x, Math.abs(z) > 1.5 ? 0.35 : lift(x, z), z];
    b.quad(at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1), PATCHES[(i * 2 + j) % 6]);
  }
}
export function sleeperModel() {
  const b = new Builder();
  bed(b);
  quilt(b, false);
  b.box(-1.85, 1.0, 0, 1.1, 0.5, 2.1, '#ffffff', { top: 0.86 });
  // La tête sur l'oreiller, la moustache, et le bonnet qui pend
  ball(b, -1.6, 1.85, 0, 0.72, SKIN);
  b.box(-0.98, 1.75, 0, 0.24, 0.26, 0.24, '#e0a888');
  for (const s of [-1, 1]) {
    b.tri([-0.95, 1.7, 0], [-0.86, 1.3, s * 0.72], [-0.9, 1.72, s * 0.5], '#f4f1ea');
    b.box(-1.12, 2.06, s * 0.28, 0.1, 0.06, 0.3, '#6a4634');
  }
  cap(b, [-2.0, 2.15, 0], [[-0.35, 0.55, 0.25], [-0.35, 0.65, 1.1], [0.05, 0.1, 1.75]]);
  return b.build();
}
// Un bonnet de nuit rayé : du bord, il file vers le pompon.
function cap(b, [x, y, z], path) {
  const [red, white] = ['#d6433a', '#fff3e0'];
  let [p, r] = [[x, y, z], 0.66];
  path.forEach(([dx, dy, dz], i) => {
    const q = [x + dx, y + dy, z + dz];
    const s = r * 0.66;
    const ring = (o, k) => Array.from({ length: 6 }, (_, a) => [o[0] + Math.cos((a / 6) * TAU) * k, o[1] + Math.sin((a / 6) * TAU) * k * 0.6, o[2] + Math.sin((a / 6) * TAU) * k * 0.8]);
    const [u, v] = [ring(p, r), ring(q, s)];
    for (let a = 0; a < 6; a++) b.quad(u[a], u[(a + 1) % 6], v[(a + 1) % 6], v[a], i % 2 ? white : red);
    [p, r] = [q, s];
  });
  ball(b, p[0], p[1], p[2], 0.34, white, 0.3);
}
export function wokenModel() {
  const b = new Builder();
  bed(b);
  quilt(b, true);
  b.box(-2.0, 1.0, 0, 0.9, 0.5, 2.1, '#ffffff', { top: 0.86 });
  // Assis, en pyjama rayé, une pagaie dans les mains
  for (let i = 0; i < 4; i++) b.box(-0.5, 1.0 + i * 0.36, 0, 1.15 - i * 0.06, 0.37, 1.5 - i * 0.12, i % 2 ? '#fff6e2' : '#5b8fc4');
  ball(b, -0.45, 3.15, 0, 0.72, SKIN);
  for (const s of [-1, 1]) {
    b.box(0.2, 3.2, s * 0.27, 0.12, 0.24, 0.2, '#22262e');
    b.box(0.17, 3.48, s * 0.28, 0.14, 0.1, 0.36, '#6a4634', { shift: 0.02 });
    b.tri([0.26, 2.95, 0], [0.3, 2.62, s * 0.72], [0.25, 3.0, s * 0.5], '#f4f1ea');
    b.box(0.15, 1.9, s * 0.72, 1.2, 0.34, 0.36, '#5b8fc4');
  }
  b.box(0.8, 2.0, 0.4, 0.16, 0.16, 4.6, '#8a5a34');
  b.box(0.8, 1.8, 3.1, 0.12, 0.6, 1.3, '#c98544');
  cap(b, [-0.55, 3.55, 0], [[-0.15, 0.7, 0], [-0.5, 1.3, 0.1], [-1.1, 1.5, 0.3]]);
  return b.build();
}

// --- Le sous-marin ------------------------------------------------------------------------

export const SUB_DEEP = 4.3; // en plongée, seul le périscope dépasse
export function subModel() {
  const b = new Builder();
  const [hull, light, belly, brass, dark] = ['#e2703a', '#f08c4c', '#ffe6bd', '#ffc95c', '#8c3a22'];
  b.loft([
    { x: -4.4, y: 0.7, h: 0.25, w: 0.25, color: dark }, { x: -3.7, y: 0.6, h: 0.8, w: 0.85, color: hull }, { x: -2.2, y: 0.55, h: 1.35, w: 1.5, color: hull }, { x: 0, y: 0.5, h: 1.6, w: 1.8, color: light },
    { x: 2.0, y: 0.5, h: 1.45, w: 1.6, color: light }, { x: 3.4, y: 0.55, h: 0.95, w: 1.05, color: brass }, { x: 4.1, y: 0.6, h: 0.35, w: 0.4, color: brass }, { x: 4.2, y: 0.6, h: 0.02, w: 0.02, color: brass },
  ], 12, { belly });
  // Le kiosque et ses rivets
  b.lathe(-0.2, 0, [{ y: 1.5, r: 1.15, color: hull }, { y: 3.0, r: 0.95, color: light }, { y: 3.2, r: 1.05, color: brass }], 10, { squash: 0.8 });
  for (const s of [-1, 1]) {
    for (const x of [-1.8, 0, 1.8]) b.lathe(x, s * 1.72, [{ y: 0.62, r: 0.1, color: brass }, { y: 0.78, r: 0.36, color: brass }, { y: 1.1, r: 0.36, color: '#fff3b8', glow: 0.9 }, { y: 1.26, r: 0.1, color: brass }], 8, { squash: 0.5 });
    b.tri([-3.6, 0.6, s * 0.6], [-4.7, 0.6, s * 1.9], [-4.5, 0.6, s * 0.3], dark);
    b.tri([1.4, 0.5, s * 1.6], [0.5, 0.45, s * 2.7], [0.2, 0.5, s * 1.7], dark);
  }
  b.tri([-3.4, 1.2, 0], [-4.8, 2.4, 0], [-4.6, 0.9, 0], dark);
  // Le périscope : gros tube, grosse tête, œil qui brille
  b.lathe(-0.2, 0, [{ y: 3.1, r: 0.42, color: dark }, { y: 5.6, r: 0.42, color: brass }, { y: 6.3, r: 0.5, color: brass }], 8);
  b.box(0.05, 6.0, 0, 1.7, 1.0, 1.1, brass, { topColor: '#ffe39a' });
  b.box(0.98, 6.12, 0, 0.18, 0.76, 0.8, '#c9fbff', { glow: 1 });
  return b.build();
}

// --- L'orchestre --------------------------------------------------------------------------

function player(b, x, z, turn, coat, hat, tool) {
  b.place([x, 0.7, z], turn, () => {
    b.box(0, 0, 0, 0.72, 1.15, 0.95, coat, { top: 0.82 });
    b.box(0.32, 0.2, 0, 0.1, 0.8, 0.3, '#fff6e2');
    ball(b, 0, 1.55, 0, 0.42, SKIN);
    b.box(0, 1.8, 0, 0.95, 0.1, 0.95, hat);
    b.box(0, 1.88, 0, 0.6, 0.5, 0.6, hat);
    tool();
  });
}
export function bandModel() {
  const b = new Builder();
  const brass = '#ffc648';
  b.hull(9.6, 5.2, -0.7, 0.5, { side: '#8e2f3c', stripe: '#ffd98a', bottom: '#4f1a26', floor: '#b98652', bow: 0.5, sheer: 0.25, rail: 0.16 });
  b.box(-0.2, 0.55, 0, 6.6, 0.18, 4.0, '#c8443f', { topColor: '#d9544a' }); // le tapis
  // L'accordéon, le violoncelle, la clarinette et le tuba
  player(b, 1.5, -1.25, 0.5, '#3b5f8f', '#26334d', () => {
    for (let i = 0; i < 5; i++) b.box(0.6, 0.45, (i - 2) * 0.24, 0.5, 0.75, 0.2, i % 2 ? '#f4ead2' : '#c23a33');
  });
  player(b, 1.4, 1.3, -0.5, '#6f4a86', '#3a2748', () => {
    b.lathe(0.75, 0.1, [{ y: -0.1, r: 0.35, color: '#9c5a2c' }, { y: 0.15, r: 0.62, color: '#b56a34' }, { y: 0.6, r: 0.4, color: '#b56a34' }, { y: 1.0, r: 0.5, color: '#c97c40' }, { y: 1.3, r: 0.1, color: '#4a2c1a' }, { y: 2.5, r: 0.08, color: '#4a2c1a' }], 8, { squash: 0.5 });
    b.box(0.95, 0.75, 0.2, 0.07, 0.07, 2.0, '#f4ead2');
  });
  player(b, -1.2, -1.3, 0.25, '#3f8a5c', '#22492f', () => {
    b.tri([0.35, 1.35, 0.05], [1.35, 0.55, 0.16], [1.35, 0.55, -0.16], '#22262e');
    b.tri([0.35, 1.35, -0.05], [1.3, 0.7, 0.1], [1.35, 0.55, 0.1], '#4a5260');
  });
  player(b, -1.4, 1.25, -0.25, '#b9772c', '#5a3714', () => {
    b.lathe(0.5, 0.05, [{ y: 0.1, r: 0.3, color: shade(brass, 0.8) }, { y: 0.5, r: 0.5, color: brass }, { y: 1.5, r: 0.36, color: brass }, { y: 2.3, r: 0.95, color: '#ffe08c' }], 10, { cap: false });
  });
  // La cheffe, debout à l'avant, et le pupitre
  b.place([3.2, 0.6, 0], Math.PI, () => {
    b.box(0, 0, 0, 0.7, 1.5, 0.9, '#22262e', { top: 0.8 });
    ball(b, 0, 1.95, 0, 0.44, SKIN);
    b.lathe(-0.1, 0, [{ y: 1.9, r: 0.5, color: '#d9d6cf' }, { y: 2.5, r: 0.4, color: '#f4f1ea' }, { y: 2.7, r: 0.1, color: '#f4f1ea' }], 8);
    b.box(0.55, 1.4, 0.55, 0.8, 0.14, 0.14, '#22262e');
    b.box(1.2, 1.6, 0.6, 0.06, 0.06, 0.8, '#ffffff', { glow: 0.6 });
  });
  b.pole(1.9, 0.6, 0, 1.3, 0.06, '#4a3a34');
  b.quad([1.75, 2.2, -0.6], [1.75, 2.2, 0.6], [2.1, 1.7, 0.6], [2.1, 1.7, -0.6], '#fffaf0', 0.35);
  for (const [x, z] of POSTS) b.pole(x, 0.4, z, 3.6, 0.09, '#6f4e33');
  return b.build();
}
const POSTS = [[-3.4, -1.9], [-3.4, 1.9], [2.6, -2.0], [2.6, 2.0]];

// --- Dessin --------------------------------------------------------------------------------

// Une lettre ou une note, dessinée de face pour la caméra qui regarde d'en haut.
const face = (x, y, z, k) => (u, v) => [x + u * k, y + v * 0.72 * k, z - v * 0.7 * k];
function zed(w, x, y, z, k, a) {
  const p = face(x, y, z, k);
  const bar = (u0, v0, u1, v1, u2, v2, u3, v3) => w.ribbons.quad(p(u0, v0), p(u1, v1), p(u2, v2), p(u3, v3), CREAM, a, a, -5, -5);
  bar(-0.5, 0.5, 0.5, 0.5, 0.5, 0.3, -0.5, 0.3);
  bar(0.5, 0.36, 0.22, 0.36, -0.5, -0.36, -0.22, -0.36);
  bar(-0.5, -0.3, 0.5, -0.3, 0.5, -0.5, -0.5, -0.5);
}
function quaver(w, x, y, z, k, a, col, twin) {
  const p = face(x, y, z, k);
  const quad = (list) => w.ribbons.quad(...list.map(([u, v]) => p(u, v)), col, a, a, -5, -5);
  for (const u of twin ? [-0.45, 0.35] : [0]) {
    quad([[u - 0.3, -0.42], [u - 0.02, -0.24], [u + 0.1, -0.5], [u - 0.18, -0.68]]);
    quad([[u + 0.02, -0.4], [u + 0.1, -0.4], [u + 0.1, 0.55], [u + 0.02, 0.55]]);
  }
  quad(twin ? [[-0.43, 0.6], [0.45, 0.72], [0.45, 0.5], [-0.43, 0.38]] : [[0.02, 0.55], [0.4, 0.2], [0.38, 0.02], [0.02, 0.32]]);
}

export const makeDrifters = (part) => ({
  dormeur(w, n, o, dt) {
    const t = w.time;
    const k = o.up ? part(w, 'reveille', 'reveille', wokenModel, { base: 1.7 }) : part(w, 'dormeur', 'dormeur', sleeperModel, { base: 1.6 });
    const m = k.mesh;
    const y = w.pose(m, { ...o, held: 0, bump: 0 }) + (w.cloud.value ? 1.6 : 0.5);
    // Le lit respire avec lui ; il gigote quand la lumière insiste.
    m.position.y = y + Math.sin(t * 1.6) * 0.12;
    m.rotation.z += Math.sin(t * 1.1) * 0.05 + (o.up ? Math.sin(t * 9) * 0.05 : Math.sin(t * 24) * 0.05 * o.wake);
    m.scale.setScalar(1.12);
    if (!w.cloud.value) w.drawWake({ ...o, state: 'sail' }, k, dt);
    if (o.up) {
      w.glow.put(o.x, y + 5, o.y, 6, WARM, 0.4);
      return;
    }
    w.addSeaGlow(o.x, o.y, 11, 0.42, [0.55, 0.6, 1]);
    w.glow.put(o.x, y + 2, o.y, 11, [0.55, 0.6, 1], 0.2);
    // Des z qui montent, l'un après l'autre
    for (let i = 0; i < 3; i++) {
      const s = (t * 0.42 + i / 3) % 1;
      const [c, d] = [Math.cos(o.h), Math.sin(o.h)];
      zed(w, o.x - c * 1.8 + 1.2 + s * 3 + Math.sin(s * 7 + i) * 0.5, y + 3.4 + s * 5, o.y - d * 1.8 - s * 1.5, 0.9 + s * 1.3, 0.9 * Math.sin(s * Math.PI) * (1 - o.wake));
    }
    // Le cercle à ne pas franchir, qui rougit à mesure qu'il se réveille
    if (o.wake > 0.02) w.glow.put(o.x, 1.2, o.y, 5 + o.wake * 5, [1, 0.75 - o.wake * 0.5, 0.45 - o.wake * 0.3], 0.35 + 0.6 * o.wake, 2);
  },

  sousmarin(w, n, o, dt) {
    const t = w.time;
    const k = part(w, 'sousmarin', 'sousmarin', subModel, { base: 1.7 });
    const out = o.state === 'plonge' ? 0 : 1; // sorti, ou au fond
    const goal = o.state === 'surface' && o.t > 0.8 ? 1 : 0; // à fleur d'eau, ou seulement le périscope
    k.out = (k.out ?? 0) + (out - (k.out ?? 0)) * Math.min(1, dt * 5);
    k.rise = (k.rise ?? 0) + (goal - (k.rise ?? 0)) * Math.min(1, dt * 3);
    const m = k.mesh;
    const y = w.pose(m, { ...o, held: 0, bump: 0 });
    m.visible = k.out > 0.03;
    m.position.y = y - SUB_DEEP * (1 - k.rise) - (1 - k.out) * 4 + k.rise * 0.2;
    m.rotation.x *= k.rise;
    m.rotation.z *= k.rise;
    m.scale.setScalar(1.15);
    if (o.state === 'plonge') {
      // Un chapelet de bulles trahit la prochaine cachette.
      if (o.t < 1.1 && Math.random() < dt * 16) w.bubble(o.x, o.y);
      return;
    }
    const top = m.position.y + 7.2;
    const [c, d] = [Math.cos(o.h), Math.sin(o.h)];
    w.glow.put(o.x + c, top, o.y + d, 4.4 + Math.sin(t * 9) * 0.4, ICE, 0.85 * k.out);
    w.addSeaGlow(o.x, o.y, 9 + k.rise * 5, 0.55 * k.out, k.rise > 0.3 ? GOLD : ICE);
    if (o.state === 'epie') {
      // Le temps qu'il lui reste avant de plonger, en cercle
      w.glow.put(o.x, 1, o.y, 3.4 + (o.t / 5.5) * 5, ICE, 0.65 * k.out, 2);
      if (Math.random() < dt * 5) w.soft.add({ x: o.x, y: 0.35, z: o.y, size: 0.5, grow: 2.4, life: 1.1, color: FOAM, alpha: 0.55, kind: 2 });
    } else if (Math.random() < dt * 18) w.bubble(o.x - c * 4, o.y - d * 4);
  },

  orchestre(w, n, o, dt) {
    const t = w.time;
    const k = w.sand.value ? part(w, 'orchestre', 'orchestre-roues', () => trailer(bandModel(), 2.4, 2.1, 0.8), { base: 1.6 }) : w.glass.value ? part(w, 'orchestre', 'orchestre-patins', () => sledged(bandModel(), 3.4, 1.9, 0.7), { base: 1.6 }) : part(w, 'orchestre', 'orchestre', bandModel, { base: 1.6 });
    const m = k.mesh;
    const plays = o.lit || o.done;
    k.joy = (k.joy ?? 0) + ((plays ? 1 : 0) - (k.joy ?? 0)) * Math.min(1, dt * 4);
    const y = w.pose(m, { ...o, held: 0, bump: 0 });
    m.position.y = y + 0.25 + Math.abs(Math.sin(t * 5.2)) * 0.22 * k.joy;
    m.rotation.x += Math.sin(t * 5.2) * 0.045 * k.joy;
    m.scale.setScalar(1.15);
    w.drawWake({ ...o, state: 'sail' }, k, dt);
    // Une guirlande de poteau en poteau
    const [c, d] = [Math.cos(o.h) * 1.15, Math.sin(o.h) * 1.15];
    const at = ([x, z]) => [o.x + x * c - z * d, o.y + x * d + z * c];
    const ring = [0, 1, 3, 2, 0].map((i) => at(POSTS[i]));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const s = j / 4;
      const [x, z] = [0, 1].map((q) => ring[i][q] + (ring[i + 1][q] - ring[i][q]) * s);
      const on = 0.35 + 0.65 * k.joy * (0.5 + 0.5 * Math.sin(t * 8 + i * 4 + j));
      w.glow.put(x, m.position.y + 4.4 - Math.sin(s * Math.PI) * 0.9, z, 1.5, [WARM, GOLD, CREAM][(i + j) % 3], on);
    }
    w.addSeaGlow(o.x, o.y, 11 + 5 * k.joy, 0.4 + 0.4 * k.joy, WARM);
    if (!plays) return;
    // Les notes qui s'envolent
    for (let i = 0; i < 5; i++) {
      const s = (t * 0.5 + i / 5) % 1;
      const [x, z] = [o.x + Math.sin(i * 2.4 + t * 0.7) * (2 + s * 5), o.y + Math.cos(i * 2.4) * 2 - s * 4];
      quaver(w, x, m.position.y + 3 + s * 7, z, 1.5 + s, 0.95 * Math.sin(s * Math.PI) * k.joy, [GOLD, CREAM, WARM][i % 3], i % 2 === 0);
    }
    // Jusqu'où on l'entend
    const wave = (t * 0.45) % 1;
    w.glow.put(o.x, 1, o.y, 6 + wave * 28, GOLD, 0.28 * (1 - wave) * k.joy, 2);
  },
});

export const DRIFT_FX = {
  grogne(w, e) {
    w.ring(e.x, e.y, WARM, 2, 8, 0.5);
  },
  reveil(w, e) {
    w.splash(e.x, e.y, 16, 7);
    w.ring(e.x, e.y, WARM, 2, 13, 0.7);
  },
  songe(w, e) {
    for (let i = 0; i < 26; i++) w.spark(e.x, 4, e.y, i % 2 ? CREAM : ICE);
    w.ring(e.x, e.y, CREAM, 2, 16, 1);
  },
  periscope(w, e) {
    w.splash(e.x, e.y, 8, 4);
  },
  vu(w, e) {
    w.ring(e.x, e.y, ICE, 2, 11, 0.6);
    for (let i = 0; i < 10; i++) w.spark(e.x, 4, e.y, i % 2 ? ICE : CREAM);
  },
  surface(w, e) {
    w.splash(e.x, e.y, 34, 11);
    w.ring(e.x, e.y, FOAM, 3, 22, 1);
  },
  torpille(w, e) {
    // Une ligne de bulles, tout droit.
    const n = Math.min(40, Math.hypot(e.to.x - e.x, e.to.y - e.y) / 1.5);
    for (let i = 2; i < n; i++) w.soft.add({ x: e.x + ((e.to.x - e.x) * i) / n, y: 0.5, z: e.y + ((e.to.y - e.y) * i) / n, vy: 1.2, size: 0.7, grow: 1, life: 0.5 + i * 0.02, color: FOAM, alpha: 0.85 });
    w.splash(e.to.x, e.to.y, 26, 11);
    w.ring(e.to.x, e.to.y, WARM, 2, 13, 0.6);
  },
  ovation(w, e) {
    for (let i = 0; i < 32; i++) w.spark(e.x, 5, e.y, [GOLD, CREAM, WARM][i % 3]);
    w.ring(e.x, e.y, GOLD, 3, 34, 1.4);
  },
};
