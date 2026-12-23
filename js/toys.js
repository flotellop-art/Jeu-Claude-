// Les six constructions de l'île de la Mer mécanique. village.js les place autour du phare.
import { Builder, TAU, shade } from './models.js';
import { BRASS, COPPER, FACE, FLAT, STEEL, ball, gear, moved, peg, winder } from './clockwork.js';

const CREAM = '#fbefd2';
const INK = '#2a2146';
const RED = '#d6433a';
const TEAL = '#2f8f8f';
const BLUE = '#3f74b8';
const YELLOW = '#f2b83c';
const GREEN = '#4a9a56';
const PINK = '#f0a8b4';
const WOOD = '#a8672f';
const WARM = '#ffd98c';

const at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
// Un disque debout, tourné vers l'avant (z).
function dial(b, x, y, z, r, color, glow = 0.3) {
  for (let i = 0; i < 12; i++) {
    const p = (k, d) => [x + Math.cos((k / 12) * TAU) * d, y + Math.sin((k / 12) * TAU) * d, z];
    b.tri([x, y, z], p(i, r), p(i + 1, r), color, glow);
    b.quad(p(i, r), p(i + 1, r), p(i + 1, r * 1.2), p(i, r * 1.2), YELLOW);
  }
}
const hands = (b, x, y, z, r, h) => {
  for (const [a, d, w] of [[h * (TAU / 12), r * 0.55, 0.05], [h * 1.7, r * 0.85, 0.035]]) {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    b.quad([x - c * w, y + s * w, z], [x + c * w, y - s * w, z], [x + s * d + c * w * 0.5, y + c * d - s * w * 0.5, z], [x + s * d - c * w * 0.5, y + c * d + s * w * 0.5, z], INK);
  }
};

// --- La ménagerie

function stand(b, r, color) {
  b.lathe(0, 0, [{ y: 0, r, color: shade(color, 0.8) }, { y: 0.35, r: r * 0.94, color }, { y: 0.36, r: r * 0.8, color: CREAM }], 12);
}
export function menagerie(b) {
  stand(b, 2.0, RED);
  for (let i = 0; i < 12; i++) b.box(...at(1.93, (i / 12) * TAU, 0.1), 0.18, 0.18, 0.18, i % 2 ? WARM : CREAM, { glow: i % 2 ? 0.9 : 0.2 });
  // Trois mâts et un velum rayé
  for (let i = 0; i < 6; i++) {
    const [a, z] = [(i / 6) * TAU, ((i + 1) / 6) * TAU];
    if (i % 2 === 0) b.pole(...at(1.75, a, 0.3), 3.1, 0.06, YELLOW);
    for (let k = 0; k < 2; k++) {
      const [p, q] = [a + ((z - a) * k) / 2, a + ((z - a) * (k + 1)) / 2];
      b.tri(at(2.15, p, 3.25), at(2.15, q, 3.25), [0, 4.35, 0], (i * 2 + k) % 2 ? CREAM : TEAL, 0.1);
      b.tri(at(2.15, p, 3.25), at(2.15, q, 3.25), at(2.15, (p + q) / 2, 2.95), (i * 2 + k) % 2 ? RED : YELLOW, 0.15);
    }
  }
  ball(b, 0, 4.45, 0, 0.18, YELLOW, 0.8);
}
function elephant() {
  const b = new Builder();
  const G = '#8fa0c0';
  b.loft([{ x: -0.8, y: 0.85, h: 0.35, w: 0.35, color: G }, { x: -0.4, y: 0.95, h: 0.55, w: 0.5, color: G }, { x: 0.35, y: 0.95, h: 0.5, w: 0.46, color: G }, { x: 0.65, y: 1.1, h: 0.42, w: 0.4, color: G }, { x: 1.0, y: 1.1, h: 0.3, w: 0.3, color: G }], 8);
  for (const s of [-1, 1]) {
    for (const x of [-0.45, 0.35]) b.box(x, 0, s * 0.28, 0.28, 0.7, 0.28, shade(G, 0.88));
    b.tri([0.6, 1.4, s * 0.35], [0.45, 0.8, s * 0.4], [0.3, 1.35, s * 0.95], PINK);
    b.box(0.98, 1.15, s * 0.22, 0.06, 0.1, 0.08, INK);
  }
  b.quad([1.2, 1.15, -0.1], [1.2, 1.15, 0.1], [1.5, 0.45, 0.08], [1.5, 0.45, -0.08], G);
  b.quad([1.5, 0.45, -0.08], [1.5, 0.45, 0.08], [1.85, 0.6, 0.05], [1.85, 0.6, -0.05], G);
  b.box(-0.05, 1.42, 0, 0.75, 0.12, 0.85, RED, { topColor: YELLOW });
  b.place([-0.05, 1.55, 0], 0, () => winder(b, (u, v, w) => [u, -w, v], 0.28, YELLOW));
  return b.build();
}
function penguin(c) {
  return () => {
    const b = new Builder();
    b.lathe(0, 0, [{ y: 0.06, r: 0.24, color: INK }, { y: 0.3, r: 0.36, color: INK }, { y: 0.75, r: 0.28, color: INK }, { y: 1.0, r: 0.24, color: INK }, { y: 1.18, r: 0.08, color: INK }], 9);
    b.quad([0.3, 0.2, -0.16], [0.3, 0.2, 0.16], [0.27, 0.78, 0.13], [0.27, 0.78, -0.13], '#ffffff', 0.2);
    b.tri([0.2, 0.95, -0.07], [0.2, 0.95, 0.07], [0.48, 0.9, 0], '#ff9a3c');
    for (const s of [-1, 1]) {
      b.box(0.12, 0, s * 0.13, 0.3, 0.07, 0.18, '#ff9a3c');
      b.tri([0, 0.75, s * 0.28], [0, 0.35, s * 0.36], [0.05, 0.3, s * 0.58], INK);
      b.box(0.21, 1.0, s * 0.1, 0.04, 0.06, 0.06, '#ffffff', { glow: 0.5 });
    }
    b.lathe(0, 0, [{ y: 0.78, r: 0.31, color: c }, { y: 0.88, r: 0.29, color: c }], 9);
    return b.build();
  };
}
function monkey() {
  const b = new Builder();
  const M = '#8a5a38';
  b.box(0, 0, 0, 0.55, 0.12, 0.6, YELLOW);
  b.lathe(0, 0, [{ y: 0.1, r: 0.3, color: RED }, { y: 0.55, r: 0.24, color: RED }, { y: 0.62, r: 0.1, color: M }], 8);
  ball(b, 0, 0.88, 0, 0.27, M);
  b.lathe(0.12, 0, [{ y: 0.72, r: 0.16, color: '#f0c8a4' }, { y: 0.98, r: 0.17, color: '#f0c8a4' }], 7);
  for (const s of [-1, 1]) {
    ball(b, 0, 0.92, s * 0.29, 0.1, '#f0c8a4');
    b.box(0.29, 0.92, s * 0.07, 0.04, 0.07, 0.05, INK);
    b.quad([0.05, 0.5, s * 0.22], [0.05, 0.6, s * 0.22], [0.5, 0.62, s * 0.26], [0.5, 0.52, s * 0.26], M);
    // Les cymbales
    b.lathe(0.55, s * 0.24, [{ y: 0.3, r: 0.04, color: YELLOW, glow: 0.4 }, { y: 0.57, r: 0.26, color: YELLOW, glow: 0.4 }, { y: 0.84, r: 0.04, color: YELLOW, glow: 0.4 }], 9);
  }
  b.box(0, 1.12, 0, 0.3, 0.16, 0.3, RED);
  return b.build();
}
export const beasts = () => [
  { at: [0, 0.38, 0], orbit: [1.02, 0.42, 0], make: elephant },
  { at: [0, 0.38, 0], orbit: [1.1, 0.42, 2.5], make: penguin(RED) },
  { at: [0, 0.38, 0], orbit: [1.1, 0.42, 3.3], make: penguin(YELLOW) },
  { at: [0, 0.38, 0], swing: ['y', 0.5, 2.2], turn: Math.PI / 2, make: monkey },
];

// --- La grande clé, sur le port

export function keyStand(b) {
  b.place([-2.4, 0.95, -2.6], 0, () => {
    b.box(0, 0, 0, 2.6, 0.5, 2.0, INK, { topColor: '#4a3f70' });
    for (const s of [-1, 1]) {
      b.box(s * 0.95, 0.5, 0, 0.42, 2.0, 0.6, WOOD, { top: 0.8 });
      b.box(s * 0.95, 2.4, 0, 0.6, 0.3, 0.8, YELLOW);
    }
    gear(b, moved(FACE, -0.55, 1.5, 0), 0.95, 11, 0, 0.32, COPPER, { tooth: 0.24, holes: 4 });
    gear(b, moved(FACE, -0.5, 1.05, 1.2), 0.55, 8, 0, 0.26, STEEL, { tooth: 0.18 });
    b.lathe(0, 0, [{ y: 0.5, r: 0.7, color: STEEL }, { y: 0.8, r: 0.55, color: STEEL }], 9);
  });
  // Trois bidons d'huile et une burette
  b.place([0.4, 0.95, -3.4], 0, () => {
    for (const [x, z, c] of [[0, 0, RED], [0.75, 0.2, TEAL], [0.3, 0.75, YELLOW]]) {
      b.lathe(x, z, [{ y: 0, r: 0.32, color: c }, { y: 0.7, r: 0.32, color: shade(c, 1.1) }, { y: 0.95, r: 0.1, color: STEEL }, { y: 1.1, r: 0.09, color: STEEL }], 8);
      b.box(x, 0.28, z, 0.66, 0.18, 0.1, CREAM);
    }
  });
}
export const key = () => [{ at: [-2.4, 3.35, -2.6], spin: ['x', 0.55], light: [1, 0.8, 0.4], make: () => {
  const b = new Builder();
  b.box(0, -0.13, 0, 2.6, 0.26, 0.26, STEEL);
  b.place([1.2, 0, 0], Math.PI, () => winder(b, (u, v, w) => [w, v, u], 1.35, YELLOW));
  return b.build();
} }];

// --- L'horlogerie

export function clockShop(b, rand) {
  b.box(0, 0, 0, 3.6, 2.6, 2.6, CREAM, { topColor: '#d8c49a' });
  b.box(0, 0, 0, 3.75, 0.4, 2.75, TEAL);
  for (const s of [-1, 1]) {
    b.quad([-2.05, 2.5, s * 1.6], [2.05, 2.5, s * 1.6], [2.05, 4.1, 0], [-2.05, 4.1, 0], s > 0 ? TEAL : shade(TEAL, 0.85));
    b.tri([s * 1.8, 2.6, -1.3], [s * 1.8, 2.6, 1.3], [s * 1.8, 4.0, 0], CREAM);
  }
  // La porte, la vitrine, et des pendules partout où il restait du mur
  b.box(1.1, 0.35, 1.32, 0.8, 1.6, 0.08, WOOD);
  b.box(-0.55, 0.75, 1.32, 1.9, 1.05, 0.06, WARM, { glow: 1 });
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [x, y, r] = [-1.45 + i * 0.58, 2.12 + (i % 2) * 0.16, 0.19 + rand() * 0.05];
    dial(b, x, y, 1.36, r, '#fffbe8', 0.6);
    hands(b, x, y, 1.39, r, i * 2 + 1);
  }
  dial(b, 0, 3.2, 1.25, 0.52, '#fffbe8', 0.8);
  hands(b, 0, 3.2, 1.29, 0.52, 9);
  for (const s of [-1, 1]) b.quad([-0.72, 3.0, s * 1.24], [0.72, 3.0, s * 1.24], [0.5, 2.6, s * 1.32], [-0.5, 2.6, s * 1.32], WOOD);
  // Un pignon pour enseigne, au bout d'une potence
  b.box(2.25, 2.4, 0.9, 0.9, 0.1, 0.1, INK);
  gear(b, moved((u, v, w) => [u, v, w], 2.45, 1.95, 0.85), 0.42, 9, 0, 0.14, BRASS, { tooth: 0.12 });
  // Une horloge comtoise, sortie prendre l'air
  b.box(-2.25, 0, 1.0, 0.55, 2.2, 0.5, WOOD);
  b.box(-2.25, 2.15, 1.0, 0.75, 0.75, 0.6, shade(WOOD, 1.15), { top: 0.8 });
  dial(b, -2.25, 2.5, 1.32, 0.25, '#fffbe8', 0.7);
  hands(b, -2.25, 2.5, 1.35, 0.25, 4);
  b.box(-2.25, 0.5, 1.27, 0.34, 1.4, 0.04, INK);
}
export const pendulum = () => [{ at: [-2.25, 1.9, 1.33], swing: ['z', 0.16, 3.1], make: () => {
  const b = new Builder();
  b.box(0, -1.05, 0, 0.05, 1.05, 0.05, STEEL);
  ball(b, 0, -1.1, 0, 0.16, YELLOW, 0.4);
  return b.build();
} }];

// --- L'hôpital des jouets

export function hospital(b) {
  b.box(0, 0, 0, 4.0, 2.9, 2.6, '#fff8ea', { topColor: '#e8dcc0' });
  b.box(0, 0, 0, 4.15, 0.35, 2.75, PINK);
  for (const s of [-1, 1]) {
    b.quad([-2.3, 2.8, s * 1.65], [2.3, 2.8, s * 1.65], [2.3, 4.3, 0], [-2.3, 4.3, 0], s > 0 ? RED : shade(RED, 0.85));
    b.tri([s * 2.0, 2.9, -1.3], [s * 2.0, 2.9, 1.3], [s * 2.0, 4.2, 0], '#fff8ea');
  }
  b.box(1.5, 3.4, -0.6, 0.45, 1.7, 0.45, '#c8a088');
  // La croix, sur un médaillon, et trois fenêtres allumées
  for (let i = 0; i < 12; i++) b.tri([0, 3.35, 1.52], [Math.cos((i / 12) * TAU) * 0.62, 3.35 + Math.sin((i / 12) * TAU) * 0.62, 1.5], [Math.cos(((i + 1) / 12) * TAU) * 0.62, 3.35 + Math.sin(((i + 1) / 12) * TAU) * 0.62, 1.5], '#ffffff', 0.7);
  b.box(0, 2.95, 1.56, 0.24, 0.8, 0.04, RED, { glow: 0.5 });
  b.box(0, 3.23, 1.56, 0.8, 0.24, 0.04, RED, { glow: 0.5 });
  for (const x of [-1.35, 1.35]) {
    b.box(x, 1.2, 1.32, 0.85, 0.95, 0.06, WARM, { glow: 1 });
    b.box(x, 1.2, 1.36, 0.08, 0.95, 0.05, '#fff8ea');
    b.box(x, 1.0, 1.42, 1.0, 0.16, 0.2, PINK);
  }
  b.box(0, 0.3, 1.32, 0.9, 1.75, 0.08, TEAL);
  // Sur le banc : un ours bandé, une poupée, et un soldat qui attend sa jambe
  b.box(-0.2, 0.0, 2.15, 3.3, 0.42, 0.5, WOOD);
  const bear = '#b8804a';
  b.lathe(-1.35, 2.15, [{ y: 0.42, r: 0.3, color: bear }, { y: 0.75, r: 0.34, color: bear }, { y: 1.0, r: 0.18, color: bear }], 8);
  ball(b, -1.35, 1.2, 2.15, 0.27, bear);
  for (const s of [-1, 1]) {
    ball(b, -1.35 + s * 0.2, 1.42, 2.15, 0.1, bear);
    b.box(-1.35 + s * 0.09, 1.2, 2.42, 0.05, 0.06, 0.03, INK);
    b.box(-1.35 + s * 0.16, 0.42, 2.4, 0.18, 0.18, 0.34, bear);
  }
  b.box(-1.35, 1.3, 2.15, 0.56, 0.1, 0.56, '#ffffff');
  peg(b, -0.2, 0.42, 2.15, PINK, YELLOW, 0.95);
  peg(b, 0.85, 0.42, 2.15, BLUE, INK, 0.95);
}

// --- Le petit train

const RAIL = 1.75;
export function track(b) {
  b.lathe(0, 0, [{ y: 0, r: 2.25, color: '#5c9a5a' }, { y: 0.24, r: 2.15, color: '#78b46a' }], 18);
  for (let i = 0; i < 20; i++) b.place(at(RAIL, (i / 20) * TAU, 0.24), (i / 20) * TAU, () => b.box(0, 0, 0, 0.7, 0.07, 0.16, WOOD));
  for (const r of [RAIL - 0.2, RAIL + 0.2]) for (let i = 0; i < 20; i++) {
    const [a, z] = [(i / 20) * TAU, ((i + 1) / 20) * TAU];
    b.quad(at(r - 0.04, a, 0.37), at(r + 0.04, a, 0.37), at(r + 0.04, z, 0.37), at(r - 0.04, z, 0.37), STEEL);
  }
  // Au milieu : une gare, un sapin, une montagne en papier mâché
  b.lathe(0.45, -0.45, [{ y: 0.2, r: 0.85, color: '#9a8a7c' }, { y: 0.95, r: 0.5, color: '#b8a898' }, { y: 1.35, r: 0.28, color: '#ffffff' }, { y: 1.65, r: 0.03, color: '#ffffff' }], 8);
  b.box(-0.55, 0.24, 0.35, 0.85, 0.6, 0.55, CREAM);
  for (const s of [-1, 1]) b.quad([-1.05, 0.8, 0.35 + s * 0.38], [-0.05, 0.8, 0.35 + s * 0.38], [-0.05, 1.2, 0.35], [-1.05, 1.2, 0.35], RED);
  b.box(-0.55, 0.4, 0.64, 0.4, 0.26, 0.04, WARM, { glow: 1 });
  for (const [x, z] of [[-0.6, -0.65], [0.55, 0.65], [-0.95, -0.2]]) b.lathe(x, z, [{ y: 0.3, r: 0.24, color: '#2f7f56' }, { y: 0.95, r: 0.02, color: GREEN }], 7);
}
const wagon = (c, d, loco) => () => {
  const b = new Builder();
  if (loco) {
    b.box(0, 0.12, 0, 0.72, 0.14, 0.34, INK);
    b.loft([{ x: -0.1, y: 0.42, h: 0.17, w: 0.17, color: c }, { x: 0.38, y: 0.42, h: 0.17, w: 0.17, color: YELLOW }, { x: 0.42, y: 0.42, h: 0.1, w: 0.1, color: WARM, glow: 1 }], 8);
    b.box(-0.24, 0.24, 0, 0.3, 0.46, 0.38, d);
    b.box(-0.24, 0.7, 0, 0.4, 0.06, 0.46, c);
    b.lathe(0.25, 0, [{ y: 0.55, r: 0.05, color: INK }, { y: 0.75, r: 0.11, color: INK }], 7);
  } else {
    b.box(0, 0.14, 0, 0.56, 0.32, 0.36, c);
    for (const s of [-1, 1]) for (const x of [-0.14, 0.14]) b.box(x, 0.28, s * 0.185, 0.14, 0.13, 0.03, WARM, { glow: 1 });
    b.box(0, 0.46, 0, 0.62, 0.06, 0.42, d);
  }
  for (const x of [-0.18, 0.18]) for (const s of [-1, 1]) b.box(x, 0.02, s * 0.17, 0.16, 0.16, 0.05, YELLOW);
  return b.build();
};
export const train = () => [wagon(GREEN, RED, true), wagon(BLUE, CREAM), wagon(YELLOW, RED), wagon(RED, CREAM)].map((make, i) => ({ at: [0, 0.34, 0], orbit: [RAIL, 0.55, -i * 0.4], make }));

// --- Le petit manège

export function carouselBase(b) {
  gear(b, FLAT, 2.15, 22, 0, 0.42, BRASS, { tooth: 0.24, dark: INK });
  b.lathe(0, 0, [{ y: 0.42, r: 1.85, color: RED }, { y: 0.55, r: 1.8, color: CREAM }], 16);
}
const MOUNTS = ['cheval', 'baleine', 'cheval', 'cygne', 'cheval', 'cheval'];
export function carousel() {
  return [{ at: [0, 0.55, 0], spin: ['y', 0.6], light: [1, 0.85, 0.55], make: () => {
    const b = new Builder();
    b.lathe(0, 0, [{ y: 0, r: 0.55, color: TEAL }, { y: 2.2, r: 0.5, color: TEAL }], 8);
    for (let i = 0; i < 8; i++) b.box(...at(0.56, (i / 8) * TAU, 0.8), 0.16, 0.7, 0.16, i % 2 ? WARM : CREAM, { glow: i % 2 ? 1 : 0.3 });
    MOUNTS.forEach((kind, i) => {
      const a = (i / 6) * TAU;
      b.pole(...at(1.3, a, 0), 2.3, 0.035, YELLOW);
      b.place(at(1.3, a, 0.5 + (i % 2) * 0.28), a + Math.PI / 2, () => {
        if (kind === 'baleine') {
          b.loft([{ x: -0.5, y: 0.2, h: 0.08, w: 0.1, color: BLUE }, { x: -0.1, y: 0.15, h: 0.25, w: 0.24, color: BLUE }, { x: 0.35, y: 0.15, h: 0.26, w: 0.25, color: BLUE }, { x: 0.5, y: 0.15, h: 0.12, w: 0.14, color: BLUE }], 8, { belly: CREAM });
          b.tri([-0.45, 0.2, 0], [-0.75, 0.45, 0.22], [-0.75, 0.45, -0.22], BLUE);
        } else if (kind === 'cygne') {
          b.loft([{ x: -0.42, y: 0.18, h: 0.12, w: 0.08, color: '#ffffff' }, { x: 0, y: 0.08, h: 0.22, w: 0.24, color: '#ffffff' }, { x: 0.36, y: 0.12, h: 0.1, w: 0.1, color: '#ffffff' }], 8);
          b.box(0.36, 0.15, 0, 0.09, 0.5, 0.09, '#ffffff');
          b.box(0.45, 0.6, 0, 0.26, 0.12, 0.11, '#ffffff');
          b.box(0.62, 0.6, 0, 0.12, 0.06, 0.07, '#ff9a3c');
        } else {
          const c = i % 4 ? '#fffaf0' : '#f3d9b0';
          b.loft([{ x: -0.4, y: 0.2, h: 0.14, w: 0.12, color: c }, { x: 0, y: 0.18, h: 0.16, w: 0.14, color: c }, { x: 0.34, y: 0.25, h: 0.15, w: 0.12, color: c }], 7);
          b.box(0.38, 0.3, 0, 0.17, 0.36, 0.13, c, { shift: 0.07 });
          b.box(0.55, 0.58, 0, 0.32, 0.13, 0.12, c);
          for (const [x, s] of [[-0.3, 1], [-0.3, -1], [0.3, 1], [0.3, -1]]) b.box(x, -0.2, s * 0.08, 0.07, 0.32, 0.06, c, { shift: s * 0.06 });
          b.box(-0.02, 0.32, 0, 0.26, 0.06, 0.3, [RED, TEAL, YELLOW][(i / 2) % 3 | 0]);
        }
      });
    });
    // Le toit en parapluie, sa frange et ses ampoules
    for (let i = 0; i < 12; i++) {
      const [a, z] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
      b.tri(at(1.95, a, 2.3), at(1.95, z, 2.3), [0, 3.35, 0], i % 2 ? RED : CREAM, 0.12);
      b.quad(at(1.95, a, 2.3), at(1.95, z, 2.3), at(1.95, z, 2.05), at(1.95, a, 2.05), i % 2 ? YELLOW : TEAL, 0.2);
      b.box(...at(1.97, a, 1.98), 0.11, 0.11, 0.11, WARM, { glow: 1 });
    }
    ball(b, 0, 3.45, 0, 0.16, YELLOW, 0.9);
    return b.build();
  } }];
}
