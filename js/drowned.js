// Les modèles de la baie d'Ys : la ville engloutie et ceux qui l'habitent. Mêmes règles que models.js.
import { Builder, TAU, shade } from './models.js';
import { makeRng } from './rng.js';

const SLATE = '#4b5b70';
const WARM = '#ffd58a';
const SEA_GLASS = '#8fe8c8';
const GRANITE = ['#a08c86', '#b39e94', '#92807d'];
const WEED = ['#3f7a55', '#2f6350', '#5a9058'];
export const ROOF_SINK = 8.6; // profondeur d'un toit à mer haute

// Toit à deux pentes, faîte le long de x, avec ses pignons.
function gable(b, w, d, y, h, color, wall, over = 0.3) {
  const [x, z] = [w / 2 + over, d / 2 + over];
  b.quad([-x, y, -z], [x, y, -z], [x, y + h, 0], [-x, y + h, 0], color);
  b.quad([x, y, z], [-x, y, z], [-x, y + h, 0], [x, y + h, 0], shade(color, 1.2));
  if (wall) for (const s of [-1, 1]) b.tri([(s * w) / 2, y, -d / 2], [(s * w) / 2, y, d / 2], [(s * w) / 2, y + h * 0.92, 0], wall);
}

// Une fenêtre à croisée : le verre luit, comme si quelqu'un veillait encore en bas.
function pane(b, x, y, z, w, h, turn = 0, color = WARM) {
  b.place([x, y, z], turn, () => {
    b.box(0, 0, 0, w, h, 0.1, color, { glow: 0.9 });
    b.box(0, 0, 0.03, w * 0.14, h, 0.1, '#4a4048');
    b.box(0, h * 0.45, 0.03, w, h * 0.12, 0.1, '#4a4048');
  });
}

// Des algues qui pendent le long des murs.
function weeds(b, rand, w, d, y, n = 7) {
  for (let i = 0; i < n; i++) {
    const s = rand.sign();
    const long = rand() < 0.5;
    const len = rand.range(0.5, 1.5);
    const at = long ? [rand.range(-w / 2, w / 2), s * (d / 2 + 0.06)] : [s * (w / 2 + 0.06), rand.range(-d / 2, d / 2)];
    b.box(at[0], y - len, at[1], long ? 0.36 : 0.1, len, long ? 0.1 : 0.36, rand.pick(WEED));
  }
}

function house(b, rand, w, d, wall, high, pitch) {
  b.box(0, -9, 0, w, 9 + high, d, wall);
  gable(b, w, d, high, pitch, SLATE, wall);
  for (const s of [-1, 1]) for (const x of w > 3.6 ? [-w * 0.25, w * 0.25] : [0]) pane(b, x, high - 1.25, s * (d / 2 + 0.02), 0.62, 0.8, s < 0 ? Math.PI : 0);
  b.box(w * 0.3, high + pitch * 0.35, -d * 0.12, 0.6, pitch * 0.95, 0.6, shade(wall, 0.85), { topColor: '#3a3036' });
  weeds(b, rand, w, d, high - 0.1);
}

// Un toit d'Ys. `shape` choisit la maison, `mark` y plante une perche balisée ou un petit phare.
export function roof(r, shape, mark) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const wall = rand.pick(GRANITE);
  b.lathe(0, 0, [{ y: -10, r: r * 1.15, color: '#3d3a44' }, { y: -0.7, r: r * 0.98, color: '#5b5358' }, { y: 0.05, r: r * 0.86, color: '#6f7d62' }, { y: 0.3, r: r * 0.5, color: '#7d8a6a' }], 9, { noise: 0.12, rand });
  b.place([0, 0, 0], rand() * TAU, () => {
    const kind = shape % 4;
    if (kind === 0) {
      // Deux maisons serrées l'une contre l'autre
      b.place([-r * 0.12, 0, -r * 0.24], 0, () => house(b, rand, r * 1.25, r * 0.84, wall, 1.9, 2.3));
      b.place([r * 0.34, 0, r * 0.44], 1.35, () => house(b, rand, r * 0.86, r * 0.62, rand.pick(GRANITE), 1.2, 1.7));
    } else if (kind === 1) {
      // Une tour ronde et son mur
      b.lathe(0, 0, [{ y: -9, r: r * 0.52, color: wall }, { y: 2.9, r: r * 0.47, color: wall }, { y: 2.9, r: r * 0.62, color: '#5a4c50' }, { y: 3.3, r: r * 0.64, color: SLATE }, { y: 6.8, r: 0.08, color: shade(SLATE, 1.25) }], 10);
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.4;
        pane(b, Math.cos(a) * r * 0.48, 1.3, Math.sin(a) * r * 0.48, 0.5, 0.95, a - Math.PI / 2);
      }
      b.box(0, 6.7, 0, 0.1, 1.0, 0.1, '#c8a050');
      b.box(0.3, 7.3, 0, 0.9, 0.36, 0.08, '#c8a050', { top: 0.4 });
      b.box(-r * 0.62, -9, r * 0.2, r * 0.75, 9.9, 0.6, shade(wall, 0.9));
    } else if (kind === 2) {
      // Les arches d'un cloître
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * r * 0.46;
        b.box(x, -9, 0, 0.62, 11.2 - (i === 3 ? 1.2 : 0), 0.7, shade(wall, i % 2 ? 1 : 0.92));
        if (i < 3) {
          const w = r * 0.46;
          b.box(x + w / 2, 2.0, 0, w * 0.9, 0.5, 0.6, wall);
          b.tri([x + 0.3, 2.0, 0.3], [x + 0.3, 1.1, 0.3], [x + w / 2, 2.0, 0.3], shade(wall, 0.85));
          b.tri([x + w - 0.3, 1.1, 0.3], [x + w - 0.3, 2.0, 0.3], [x + w / 2, 2.0, 0.3], shade(wall, 0.85));
        }
      }
      b.box(-r * 0.12, 2.5, 0, r * 1.05, 0.55, 0.95, SLATE, { top: 0.9 });
      b.place([r * 0.1, 0, -r * 0.42], 0.1, () => house(b, rand, r * 0.95, r * 0.5, rand.pick(GRANITE), 1.4, 1.6));
      weeds(b, rand, r * 1.6, 0.7, 2.2, 6);
    } else {
      // Une maison à colombages qui penche
      b.box(0, -9, 0, r * 0.95, 9.7, r * 0.9, wall);
      b.box(0, 0.7, 0, r * 1.08, 2.0, r * 1.02, '#e6d6bd', { shift: 0.28 });
      for (const s of [-1, 1]) {
        for (const x of [-0.42, 0, 0.42]) b.box(x * r + 0.1, 0.7, s * r * 0.515, 0.18, 2.0, 0.1, '#5a3d30', { shift: 0.26 });
        pane(b, 0.38, 1.3, s * r * 0.54, 0.62, 0.8, s < 0 ? Math.PI : 0);
      }
      b.place([0.28, 0, 0], 0, () => gable(b, r * 1.08, r * 1.02, 2.7, 2.6, SLATE, '#e6d6bd', 0.34));
      b.box(-r * 0.2, 3.6, r * 0.14, 0.6, 2.1, 0.6, '#8d6a5f', { topColor: '#3a3036' });
      weeds(b, rand, r * 0.95, r * 0.9, 0.7);
    }
  });
  mark?.(b, ROOF_SINK + 1);
  return b.build();
}

// Une cloche d'Ys, pendue dans la charpente d'une bouée.
export function bellBuoy() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -0.9, r: 1.9, color: '#5a4636' }, { y: 0.1, r: 2.5, color: '#b8483a' }, { y: 0.6, r: 2.35, color: '#f3ead6' }, { y: 0.65, r: 0.3, color: '#a87c50' }], 10);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    b.box(c * 1.85, 0.5, s * 1.85, 0.26, 4.0, 0.26, i % 2 ? '#8f6a48' : '#7d5a3c');
    b.box(c * 1.85, 0.5, s * 1.85, 0.44, 0.3, 0.44, '#c8a050');
  }
  // Le toit laisse voir la cloche d'en haut : quatre poutres et un faîte
  for (const [w, d] of [[3.2, 0.24], [0.24, 3.2]]) b.box(0, 4.45, 0, w, 0.24, d, '#6d4c37');
  b.lathe(0, 0, [{ y: 4.65, r: 0.8, color: '#4d6f6a' }, { y: 5.6, r: 0.08, color: '#6d958c' }], 6);
  b.box(0, 5.5, 0, 0.1, 0.8, 0.1, '#e6b64e', { glow: 0.5 });
  return b.build();
}
// La cloche elle-même, à part pour pouvoir battre. Son axe est en haut.
export function bell() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -2.1, r: 1.12, color: '#e0ac4a', glow: 0.25 }, { y: -1.85, r: 0.98, color: '#c8923a', glow: 0.15 }, { y: -0.9, r: 0.66, color: '#d9a548', glow: 0.15 }, { y: -0.25, r: 0.52, color: '#e6b85c', glow: 0.15 }, { y: 0, r: 0.12, color: '#c8923a' }], 10);
  b.box(0, -2.55, 0, 0.3, 0.7, 0.3, '#8a5a2a');
  return b.build();
}

// --- Le bernard-l'ermite et sa maison ---------------------------------------------------

const SHELL_RED = '#d9694a';
const CLAW = '#ef8a5c';

// Une patte articulée, de l'épaule au bout. Le bout s'agite (WING).
function leg(b, x, z, out, high, reach, color, thick = 0.3) {
  const knee = [x + out * 0.35, high, z * 1 + Math.sign(z) * reach * 0.55];
  const foot = [x + out, -1.2, z + Math.sign(z) * reach];
  const w = thick;
  const seg = (p, q, c, m) => {
    b.quad([p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]], [q[0] + w * 0.6, q[1], q[2]], [q[0] - w * 0.6, q[1], q[2]], c, 0);
    b.tri([p[0], p[1] + w, p[2]], [p[0] + w, p[1], p[2]], [q[0], q[1] + w * 0.6, q[2]], shade(c, 1.15), 0, [[m, 0], [m, 0], [m * 1.6, 0]]);
    b.tri([p[0] - w, p[1], p[2]], [p[0], p[1] + w, p[2]], [q[0], q[1] + w * 0.6, q[2]], shade(c, 1.1), 0, [[m, 0], [m, 0], [m * 1.6, 0]]);
  };
  seg([x, 0.4, z], knee, color, 0);
  seg(knee, foot, shade(color, 0.85), 0.1);
}

// Une pince, ouverte vers l'avant.
function claw(b, size, color) {
  b.loft([{ x: -0.2 * size, h: 0.28 * size, w: 0.3 * size, color }, { x: 0.7 * size, y: 0.1 * size, h: 0.52 * size, w: 0.5 * size, color }, { x: 1.4 * size, y: 0.12 * size, h: 0.42 * size, w: 0.42 * size, color }, { x: 1.7 * size, y: 0.15 * size, h: 0.2 * size, w: 0.26 * size, color }], 7, { belly: '#f6c9a4' });
  b.loft([{ x: 1.3 * size, y: 0.32 * size, h: 0.22 * size, w: 0.24 * size, color }, { x: 2.0 * size, y: 0.5 * size, h: 0.17 * size, w: 0.18 * size, color }, { x: 2.7 * size, y: 0.28 * size, h: 0.04 * size, w: 0.04 * size, color: '#fff0dc' }], 6);
  b.loft([{ x: 1.3 * size, y: -0.1 * size, h: 0.17 * size, w: 0.2 * size, color }, { x: 2.0 * size, y: -0.22 * size, h: 0.12 * size, w: 0.14 * size, color }, { x: 2.55 * size, y: -0.02 * size, h: 0.04 * size, w: 0.04 * size, color: '#fff0dc' }], 6);
}

const eyes = (b, x, y, z, s) => {
  for (const k of [-1, 1]) {
    b.box(x, y, k * z, 0.16 * s, 0.9 * s, 0.16 * s, SHELL_RED, { shift: 0.2 * s });
    b.box(x + 0.22 * s, y + 0.85 * s, k * z, 0.4 * s, 0.42 * s, 0.4 * s, '#fff3c8', { glow: 1 });
    b.box(x + 0.4 * s, y + 0.95 * s, k * z, 0.14 * s, 0.22 * s, 0.2 * s, '#2a1c22', { glow: 1 });
  }
};

export function hermit() {
  const b = new Builder();
  b.loft([{ x: -1.2, y: 0.4, h: 0.7, w: 0.9, color: SHELL_RED }, { x: 0.8, y: 0.5, h: 0.85, w: 1.2, color: SHELL_RED }, { x: 2.1, y: 0.5, h: 0.65, w: 0.95, color: CLAW }, { x: 2.8, y: 0.5, h: 0.2, w: 0.4, color: CLAW }], 7, { belly: '#f6c9a4' });
  for (const s of [-1, 1]) {
    leg(b, 1.0, s * 0.9, 1.1, 1.5, 2.2, SHELL_RED, 0.24);
    leg(b, 0.1, s * 0.9, 0.1, 1.6, 2.5, CLAW, 0.24);
    leg(b, -0.8, s * 0.8, -1.0, 1.4, 2.2, SHELL_RED, 0.24);
  }
  b.place([2.2, 0.55, 1.15], 0.25, () => claw(b, 1.05, CLAW));
  b.place([2.2, 0.45, -1.1], -0.3, () => claw(b, 0.72, SHELL_RED));
  eyes(b, 2.1, 1.0, 0.42, 0.9);
  return b.build();
}
// La maison qu'il a trouvée au fond.
export function hermitHouse() {
  const b = new Builder();
  const rand = makeRng(31);
  b.box(-0.5, 0, 0, 3.7, 2.1, 3.1, '#d8c4ae', { top: 0.97 });
  b.place([-0.5, 0, 0], 0, () => gable(b, 3.6, 3.0, 2.05, 2.0, '#5a6b84', '#d8c4ae', 0.36));
  b.box(-1.5, 2.8, 0.5, 0.6, 1.7, 0.6, '#a5564a', { topColor: '#3a3036' });
  for (const s of [-1, 1]) for (const x of [-1.3, 0.35]) pane(b, x, 0.75, s * 1.53, 0.62, 0.72, s < 0 ? Math.PI : 0);
  b.box(1.34, 0, 0, 0.12, 1.35, 0.85, '#3f6f7a');
  b.box(1.42, 0.65, 0.26, 0.1, 0.14, 0.14, '#e6b64e');
  for (let i = 0; i < 6; i++) b.lathe(rand.range(-2, 1), rand.sign() * 1.55, [{ y: 0.05, r: 0.28, color: '#efe6d2' }, { y: 0.36, r: 0.1, color: '#c9bda4' }], 5);
  weeds(b, rand, 3.7, 3.1, 2.1, 6);
  return b.build();
}

// --- La sirène --------------------------------------------------------------------------

export function siren() {
  const b = new Builder();
  const rand = makeRng(8);
  b.lathe(0, 0, [{ y: -2, r: 2.5, color: '#4a4650' }, { y: 0.4, r: 1.9, color: '#6d6468' }, { y: 1.15, r: 1.15, color: '#8a7d7a' }], 8, { noise: 0.18, rand });
  // La queue, enroulée autour du rocher
  const tail = [];
  for (let i = 0; i <= 7; i++) {
    const a = 0.2 + i * 0.36;
    tail.push([Math.cos(a) * (0.35 + i * 0.27), 1.75 - i * 0.2, Math.sin(a) * (0.35 + i * 0.27), 0.5 - i * 0.052]);
  }
  for (let i = 0; i < 7; i++) {
    const [p, q] = [tail[i], tail[i + 1]];
    const color = i % 2 ? '#2fae9c' : '#38c4a8';
    b.quad([p[0], p[1] + p[3], p[2]], [q[0], q[1] + q[3], q[2]], [q[0] + q[3], q[1], q[2] + q[3]], [p[0] + p[3], p[1], p[2] + p[3]], color, 0.18);
    b.quad([p[0] - p[3], p[1], p[2] - p[3]], [q[0] - q[3], q[1], q[2] - q[3]], [q[0], q[1] + q[3], q[2]], [p[0], p[1] + p[3], p[2]], shade(color, 0.85), 0.18);
  }
  const end = tail[7];
  for (const k of [-1, 1]) b.tri([end[0], end[1], end[2]], [end[0] - 1.1, end[1] + 0.2, end[2] + k * 0.8 - 0.2], [end[0] - 1.5, end[1] + 0.9, end[2] + k * 0.25 - 0.3], '#8ff0d4', 0.4);
  // Le buste, une robe d'écailles, et les cheveux
  b.box(0.1, 1.6, 0, 0.74, 1.25, 0.95, '#2fae9c', { top: 0.82, glow: 0.12 });
  b.box(0.1, 2.85, 0, 0.6, 0.35, 0.8, '#f2cfae', { top: 0.6 });
  b.box(0.16, 3.2, 0, 0.62, 0.72, 0.6, '#f2cfae');
  b.box(-0.12, 3.12, 0, 0.72, 0.98, 0.84, '#ff8a4a', { top: 0.8, glow: 0.22 });
  b.box(-0.45, 1.35, 0, 0.6, 2.1, 1.5, '#f0743a', { top: 0.58, glow: 0.18 });
  b.box(0.42, 3.45, 0.16, 0.1, 0.14, 0.12, '#1f3a44');
  b.box(0.42, 3.45, -0.16, 0.1, 0.14, 0.12, '#1f3a44');
  b.box(0.05, 4.05, 0, 0.7, 0.16, 0.72, '#ffe6a0', { glow: 0.8 });
  // Sa petite harpe
  for (const s of [-1, 1]) b.box(0.55, 2.35, s * 0.5, 0.95, 0.22, 0.22, '#f2cfae');
  b.box(1.1, 1.9, 0.42, 0.16, 1.7, 0.16, '#e6b64e', { glow: 0.3, shift: 0.3 });
  b.box(1.0, 1.85, 0.05, 0.16, 0.16, 0.9, '#e6b64e', { glow: 0.3 });
  b.box(1.4, 3.45, 0.05, 0.16, 0.16, 0.9, '#e6b64e', { glow: 0.3 });
  for (let i = 0; i < 4; i++) b.box(1.1 + i * 0.05, 2.0, 0.24 - i * 0.18, 0.04, 1.45, 0.04, '#fff6d8', { glow: 1, shift: 0.24 });
  return b.build();
}

// --- La murène : le long de x, la tête à l'avant, la queue à l'origine ----------------------

export const EEL_LENGTH = 11;
export function eel() {
  const b = new Builder();
  const n = 9;
  b.loft(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const fat = 0.22 + 0.62 * Math.sin(Math.min(1, t * 0.8 + 0.12) * Math.PI);
    return { x: t * EEL_LENGTH * 0.86, y: Math.sin(t * Math.PI * 2.2) * 0.25, h: fat, w: fat * 0.78, color: i % 2 ? '#6f8f3c' : '#8aa844' };
  }), 7, { belly: '#e8dc9a' });
  const x = EEL_LENGTH * 0.86;
  b.loft([{ x: x - 0.1, y: 0.2, h: 0.62, w: 0.6, color: '#7a9a40' }, { x: x + 0.9, y: 0.5, h: 0.42, w: 0.5, color: '#8aa844' }, { x: x + 2.0, y: 0.72, h: 0.14, w: 0.22, color: '#a9c45a' }], 7);
  b.loft([{ x: x - 0.1, y: -0.2, h: 0.4, w: 0.5, color: '#e8dc9a' }, { x: x + 0.8, y: -0.5, h: 0.22, w: 0.4, color: '#e8dc9a' }, { x: x + 1.8, y: -0.62, h: 0.08, w: 0.16, color: '#e8dc9a' }], 6);
  for (const s of [-1, 1]) {
    b.box(x + 0.5, 0.75, s * 0.42, 0.34, 0.34, 0.18, '#ffec7a', { glow: 1 });
    for (let i = 0; i < 4; i++) {
      b.box(x + 0.7 + i * 0.32, 0.08, s * (0.34 - i * 0.05), 0.12, 0.34, 0.1, '#ffffff', { top: 1.6 });
      b.box(x + 0.7 + i * 0.3, -0.42, s * (0.3 - i * 0.05), 0.12, 0.3, 0.1, '#ffffff', { top: 0.2 });
    }
  }
  // La crête, d'un bout à l'autre
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const y = Math.sin(t * Math.PI * 2.2) * 0.25 + 0.2 + 0.6 * Math.sin(Math.min(1, t * 0.8 + 0.12) * Math.PI);
    b.tri([t * x - 0.6, y - 0.1, 0], [t * x + 0.6, y - 0.1, 0], [t * x - 0.35, y + 0.55, 0], i % 2 ? '#d2603a' : '#e8844a');
  }
  return b.build();
}

// --- L'Ermite d'Ys : le crabe, sa grande pince, et la cathédrale ------------------------------

export function giantBody() {
  const b = new Builder();
  b.loft([{ x: -4.6, y: 0.6, h: 1.2, w: 2.2, color: '#b8503a' }, { x: -1.5, y: 0.9, h: 1.7, w: 4.2, color: '#c85c40' }, { x: 2.6, y: 1.0, h: 1.7, w: 4.0, color: SHELL_RED }, { x: 5.4, y: 0.9, h: 1.3, w: 2.8, color: '#e07a50' }, { x: 6.8, y: 0.7, h: 0.4, w: 1.2, color: CLAW }], 9, { belly: '#f0b890' });
  for (const s of [-1, 1]) {
    leg(b, 3.6, s * 3.2, 3.4, 3.4, 6.6, SHELL_RED, 0.72);
    leg(b, 1.2, s * 3.6, 0.9, 3.8, 7.2, '#c85c40', 0.72);
    leg(b, -1.4, s * 3.5, -1.8, 3.6, 7.0, SHELL_RED, 0.7);
    leg(b, -3.6, s * 2.6, -4.0, 3.0, 5.8, '#c85c40', 0.62);
  }
  eyes(b, 5.6, 1.9, 1.05, 2.0);
  b.place([5.2, 0.6, -3.0], -0.35, () => claw(b, 2.1, SHELL_RED));
  // Des moules et des étoiles de mer
  for (const [x, z] of [[3.6, 2.6], [4.4, -1.8], [0.6, 3.8], [-2.8, -2.8]]) b.lathe(x, z, [{ y: 2.1, r: 0.5, color: '#efe6d2' }, { y: 2.6, r: 0.15, color: '#c9bda4' }], 6);
  return b.build();
}
// La grande pince : son épaule est à l'origine, elle pointe vers x.
export function giantClaw() {
  const b = new Builder();
  b.loft([{ x: -0.6, h: 0.9, w: 0.9, color: '#c85c40' }, { x: 3.2, y: 0.3, h: 0.95, w: 0.9, color: SHELL_RED }, { x: 4.2, y: 0.3, h: 0.7, w: 0.7, color: '#c85c40' }], 7);
  b.place([3.6, 0.3, 0], 0, () => claw(b, 3.6, CLAW));
  for (let i = 0; i < 4; i++) b.lathe(5.4 + i * 1.1, (i % 2 ? 0.6 : -0.6), [{ y: 2.2 - i * 0.1, r: 0.5, color: '#f6e8d0' }, { y: 3.0 - i * 0.1, r: 0.08, color: '#fff6e4' }], 5);
  return b.build();
}

const STONE = '#c9b39f';
const DARK_STONE = '#a18c80';
const GLASS = ['#ff6f8a', '#ffd15c', '#6fd6ff', '#a98cff', '#7df0b0', '#ff9a5a'];

// La cathédrale : la façade et sa rosace regardent vers l'avant.
export function cathedral() {
  const b = new Builder();
  const rand = makeRng(14);
  b.box(-1.2, 2.0, 0, 9.4, 4.4, 4.6, STONE, { top: 0.98 });
  gable(b, 9.4, 4.6, 0, 0, STONE, null, 0);
  b.place([-1.2, 0, 0], 0, () => gable(b, 9.4, 4.6, 6.4, 3.0, SLATE, STONE, 0.3));
  // Les bas-côtés, leurs vitraux et leurs arcs-boutants
  for (const s of [-1, 1]) {
    b.box(-1.4, 1.8, s * 3.1, 8.2, 2.3, 1.8, DARK_STONE);
    b.quad([-5.5, 4.1, s * 4.1], [2.7, 4.1, s * 4.1], [2.7, 5.2, s * 2.3], [-5.5, 5.2, s * 2.3], shade(SLATE, 1.1));
    for (let i = 0; i < 4; i++) {
      const x = -4.4 + i * 2.0;
      b.box(x, 2.2, s * 4.02, 0.8, 1.5, 0.08, GLASS[(i + (s > 0 ? 0 : 3)) % 6], { glow: 0.95 });
      b.box(x + 1.0, 1.4, s * 4.4, 0.42, 3.4, 0.7, STONE, { top: 0.7 });
      b.quad([x + 0.8, 4.6, s * 4.4], [x + 1.2, 4.6, s * 4.4], [x + 1.2, 6.2, s * 2.3], [x + 0.8, 6.2, s * 2.3], DARK_STONE);
      b.box(x, 4.95, s * 2.32, 0.6, 1.1, 0.08, GLASS[(i + 2) % 6], { glow: 0.8 });
    }
  }
  // La façade : deux tours, le portail, la rosace
  for (const s of [-1, 1]) {
    b.box(3.9, 1.6, s * 2.3, 2.2, 8.2, 2.2, STONE, { top: 0.95 });
    b.box(3.9, 9.8, s * 2.3, 2.4, 0.4, 2.4, DARK_STONE);
    b.lathe(3.9, s * 2.3, [{ y: 10.2, r: 1.5, color: SLATE }, { y: 14.6, r: 0.06, color: shade(SLATE, 1.3) }], 4, { turn: Math.PI / 4 });
    b.box(3.9, 14.4, s * 2.3, 0.14, 1.3, 0.14, '#e6b64e', { glow: 0.5 });
    b.box(3.9, 15.0, s * 2.3, 0.14, 0.14, 0.7, '#e6b64e', { glow: 0.5 });
    for (const [x, z, w, d] of [[5.02, s * 2.3, 0.08, 0.8], [3.9, s * 3.42, 0.8, 0.08]]) b.box(x, 7.2, z, w, 1.9, d, '#2c2430');
    b.lathe(3.9, s * 2.3, [{ y: 7.3, r: 0.75, color: '#e0ac4a', glow: 0.35 }, { y: 8.4, r: 0.35, color: '#c8923a', glow: 0.25 }], 8);
  }
  b.box(4.3, 1.6, 0, 1.6, 6.6, 2.6, DARK_STONE);
  b.tri([5.1, 8.2, -1.5], [5.1, 8.2, 1.5], [5.1, 10.2, 0], STONE);
  b.box(5.12, 1.6, 0, 0.1, 2.1, 1.3, '#5a3d30', { top: 0.8 });
  for (let i = 0; i < 12; i++) {
    const [a, z] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
    b.tri([5.16, 6.1 + Math.sin(a) * 1.35, Math.cos(a) * 1.35], [5.16, 6.1 + Math.sin(z) * 1.35, Math.cos(z) * 1.35], [5.2, 6.1, 0], GLASS[i % 6], 1);
  }
  b.box(5.1, 5.85, 0, 0.2, 0.5, 0.5, '#fff6d8', { glow: 1 });
  // La flèche, au milieu de la nef
  b.box(-1.6, 8.6, 0, 1.3, 1.9, 1.3, DARK_STONE);
  b.lathe(-1.6, 0, [{ y: 10.5, r: 1.05, color: SLATE }, { y: 17.4, r: 0.05, color: shade(SLATE, 1.35) }], 6);
  b.box(-1.6, 17.2, 0, 0.14, 1.1, 0.14, '#e6b64e', { glow: 0.6 });
  for (const s of [-1, 1]) b.box(-1.6, 9.1, s * 0.66, 0.6, 1.0, 0.06, WARM, { glow: 1 });
  b.place([-1.2, 0, 0], 0, () => weeds(b, rand, 9.6, 8.2, 4.2, 16));
  return b.build();
}

// --- À l'horizon : la digue rompue, ses portes de bronze et la première lampe --------------------

export function brokenDyke() {
  const b = new Builder();
  const rand = makeRng(3);
  const R = 300;
  const at = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const n = 30;
  for (let i = 0; i < n; i++) {
    const a = -2.72 + (i / n) * 2.5;
    const z = a + 2.5 / n;
    const gap = Math.abs(i - 17) < 2;
    if (gap) continue;
    // Un mur qui s'effrite à mesure qu'on s'éloigne de la porte
    const h = 27 - Math.abs(i - 17) * 0.9 + rand.range(-5, 2) * Math.min(1, Math.abs(i - 17) / 5);
    const c = shade(rand.pick(GRANITE), 0.62);
    b.quad(at(a, R, -4), at(z, R, -4), at(z, R + 3, h), at(a, R + 3, h), c);
    b.quad(at(a, R + 3, h), at(z, R + 3, h), at(z, R + 14, h), at(a, R + 14, h), shade(c, 1.5));
    if (i % 3 === 1) b.place(at((a + z) / 2, R - 2, -4), (a + z) / 2, () => b.box(0, 0, 0, 7, h + 7, 7, shade(c, 1.15), { top: 0.8 }));
  }
  // Les deux battants de bronze, restés ouverts
  const mid = -2.72 + (17.5 / n) * 2.5;
  for (const s of [-1, 1]) {
    b.place(at(mid + s * 0.128, R - 4, -4), mid + s * 0.75, () => {
      b.box(0, 0, 0, 3, 40, 12, '#3f7a6c', { topColor: '#7fc0a8' });
      for (let i = 0; i < 4; i++) b.box(-1.7, 4 + i * 9, 0, 0.6, 5.6, 8.4, '#2f5c54');
      b.box(-2.2, 17, -s * 3.6, 1, 4, 2.4, '#e6b64e', { glow: 0.5 });
    });
    b.place(at(mid + s * 0.155, R, -4), mid, () => b.lathe(0, 0, [{ y: 0, r: 9, color: '#6a5c5c' }, { y: 46, r: 7.6, color: '#8a7872' }, { y: 46, r: 9.4, color: '#6a5c5c' }, { y: 51, r: 9.4, color: '#94827a' }], 9));
  }
  // La première de toutes les lampes, éteinte, puis une lueur au fond de la baie
  b.place(at(mid + 0.16, R, 47), 0, () => b.lathe(0, 0, [{ y: 0, r: 4.6, color: '#8a7872' }, { y: 15, r: 3.6, color: '#a08c86' }, { y: 15, r: 5, color: '#5a4c50' }, { y: 16.4, r: 5, color: '#5a4c50' }, { y: 16.4, r: 2.6, color: SEA_GLASS, glow: 0.8 }, { y: 21, r: 2.6, color: SEA_GLASS, glow: 0.8 }, { y: 21, r: 4.2, color: '#4b5b70' }, { y: 26, r: 0.2, color: '#4b5b70' }], 9));
  return b.build();
}
