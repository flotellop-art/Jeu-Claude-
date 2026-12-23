// Les modèles de la Mer mécanique : pignons, jouets de fer-blanc, et l'horloge de Minuit. Mêmes règles que models.js.
import { Builder, TAU, shade, signal } from './models.js';
import { makeRng } from './rng.js';

const CREAM = '#fbefd2';
const INK = '#2a2146';
const RED = '#d6433a';
const TEAL = '#2f8f8f';
const BLUE = '#3f74b8';
const YELLOW = '#f2b83c';
export const BRASS = '#d9a04a';
export const COPPER = '#c8705a';
export const STEEL = '#9fb4c4';
const WOOD = '#a8672f';
const WARM = '#ffd98c';
const SKIN = '#f2c49c';

const lantern = (b, x, y, z, s = 0.42) => b.box(x, y, z, s, s * 1.25, s, WARM, { glow: 1 });
export const ball = (b, x, y, z, r, color, glow = 0) => b.lathe(x, z, [{ y: y - r, r: r * 0.25, color: shade(color, 0.82), glow }, { y: y - r * 0.55, r: r * 0.84, color: shade(color, 0.92), glow }, { y: y + r * 0.05, r, color, glow }, { y: y + r * 0.6, r: r * 0.8, color: shade(color, 1.1), glow }, { y: y + r, r: r * 0.2, color: shade(color, 1.18), glow }], 10);

// --- Les pièces ---------------------------------------------------------------------------

// Trois façons de poser une pièce plate : u et v dans son plan, w dans son épaisseur.
export const FLAT = (u, v, w) => [u, w, v]; // couchée
export const FACE = (u, v, w) => [w, v, u]; // debout, tournée vers l'avant
export const SIDE = (u, v, w) => [u, v, w]; // debout, vue de côté
export const moved = (P, x, y, z) => (u, v, w) => { const p = P(u, v, w); return [p[0] + x, p[1] + y, p[2] + z]; };

// Une roue dentée, de l'épaisseur w0 à w1. `holes` jours laissent voir le fond ; `turn` décale les dents.
export function gear(b, P, r, teeth, w0, w1, color, { tooth = Math.min(r * 0.24, 0.9), holes = 0, dark = INK, hub = shade(color, 1.16), turn = 0, glow = 0 } = {}) {
  const inner = r - tooth;
  const step = TAU / teeth;
  const ring = Array.from({ length: teeth }, (_, i) => [[0, inner], [0.2, r], [0.48, r], [0.68, inner]].map(([k, d]) => [Math.cos((i + k) * step + turn) * d, Math.sin((i + k) * step + turn) * d])).flat();
  const rim = inner * 0.86;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const tone = shade(color, 0.72 + 0.1 * (i % 4));
    b.quad(P(...p, w0), P(...q, w0), P(...q, w1), P(...p, w1), tone, glow);
    // Le dessus : une couronne claire, puis le disque
    const [s, t] = [p, q].map((o) => { const d = Math.hypot(...o); return [(o[0] / d) * rim, (o[1] / d) * rim]; });
    for (const [w, k] of [[w1, 1], [w0, 0.7]]) {
      b.quad(P(...p, w), P(...q, w), P(...t, w), P(...s, w), shade(color, k * (i % 4 === 1 ? 1.18 : 1.08)), glow);
      b.tri(P(...s, w), P(...t, w), P(0, 0, w), shade(color, k * (0.86 + 0.03 * (i % 3))), glow);
    }
  });
  const over = w1 + (w1 - w0) * 0.05 * Math.sign(w1 - w0 || 1) + 0.02 * Math.sign(w1 - w0 || 1);
  for (let i = 0; i < holes; i++) {
    const [a, z] = [(i + 0.16) * (TAU / holes) + turn, (i + 0.84) * (TAU / holes) + turn];
    const at = (k, d) => { const c = a + (z - a) * k; return P(Math.cos(c) * d, Math.sin(c) * d, over); };
    for (let k = 0; k < 3; k++) b.quad(at(k / 3, rim * 0.42), at((k + 1) / 3, rim * 0.42), at((k + 1) / 3, rim * 0.86), at(k / 3, rim * 0.86), dark);
  }
  for (let i = 0; i < 8; i++) {
    const [a, z] = [(i / 8) * TAU, ((i + 1) / 8) * TAU];
    const top = w1 + (w1 - w0) * 0.35;
    const h = rim * 0.26;
    b.quad(P(Math.cos(a) * h, Math.sin(a) * h, w1), P(Math.cos(z) * h, Math.sin(z) * h, w1), P(Math.cos(z) * h, Math.sin(z) * h, top), P(Math.cos(a) * h, Math.sin(a) * h, top), shade(hub, 0.8), glow);
    b.tri(P(Math.cos(a) * h, Math.sin(a) * h, top), P(Math.cos(z) * h, Math.sin(z) * h, top), P(0, 0, top), hub, glow);
  }
}

// Une clé de jouet, en papillon. Sa tige va de l'origine vers le bas de l'axe ; `P` choisit l'axe : FACE la couche vers l'arrière.
export function winder(b, P, s, color = YELLOW) {
  const bar = (u, v, w, du, dv, dw, c) => {
    const at = (i, j, k) => P(u + i * du, v + j * dv, w + k * dw);
    for (const k of [-0.5, 0.5]) b.quad(at(-0.5, -0.5, k), at(0.5, -0.5, k), at(0.5, 0.5, k), at(-0.5, 0.5, k), shade(c, 1.05));
    for (const j of [-0.5, 0.5]) b.quad(at(-0.5, j, -0.5), at(0.5, j, -0.5), at(0.5, j, 0.5), at(-0.5, j, 0.5), shade(c, 0.85));
    for (const i of [-0.5, 0.5]) b.quad(at(i, -0.5, -0.5), at(i, 0.5, -0.5), at(i, 0.5, 0.5), at(i, -0.5, 0.5), shade(c, 0.95));
  };
  bar(0, 0, -0.45 * s, 0.24 * s, 0.24 * s, 0.9 * s, STEEL);
  for (const side of [-1, 1]) {
    const [cx, cy] = [side * 0.62 * s, 0];
    for (let i = 0; i < 10; i++) {
      const [a, z] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
      const at = (t, d, k) => P(cx + Math.cos(t) * d * s, cy + Math.sin(t) * d * s * 0.95, -s * 1.05 + k * s * 0.13);
      for (const k of [-1, 1]) b.quad(at(a, 0.62, k), at(z, 0.62, k), at(z, 0.3, k), at(a, 0.3, k), shade(color, k > 0 ? 0.92 : 1.12));
      b.quad(at(a, 0.62, -1), at(z, 0.62, -1), at(z, 0.62, 1), at(a, 0.62, 1), shade(color, 0.8 + 0.1 * (i % 2)));
    }
  }
}
export const wind = (P, s, color) => () => {
  const b = new Builder();
  winder(b, P, s, color);
  return b.build();
};

// Un ressort à boudin, d'un bout à l'autre d'un axe.
export function coil(b, P, r, long, turns, wire, color) {
  const n = turns * 9;
  const at = (i, side, up) => {
    const a = (i / 9) * TAU;
    const d = r + side * wire;
    return P(Math.cos(a) * d, Math.sin(a) * d, (i / n) * long + up * wire);
  };
  for (let i = 0; i < n; i++) {
    const c = shade(color, 0.82 + 0.22 * Math.abs(Math.sin((i / 9) * TAU)));
    b.quad(at(i, -1, 0), at(i + 1, -1, 0), at(i + 1, 1, 0), at(i, 1, 0), c);
    b.quad(at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 0, 1), at(i, 0, 1), shade(c, 0.86));
  }
}

// Un petit bonhomme de bois tourné, joues peintes.
export function peg(b, x, y, z, coat, hat, s = 1) {
  b.lathe(x, z, [{ y, r: 0.32 * s, color: shade(coat, 0.8) }, { y: y + 0.1 * s, r: 0.34 * s, color: coat }, { y: y + 0.72 * s, r: 0.22 * s, color: coat }, { y: y + 0.8 * s, r: 0.12 * s, color: SKIN }], 8);
  ball(b, x, y + 1.05 * s, z, 0.28 * s, SKIN);
  if (hat) b.lathe(x, z, [{ y: y + 1.18 * s, r: 0.36 * s, color: hat }, { y: y + 1.26 * s, r: 0.27 * s, color: hat }, { y: y + 1.5 * s, r: 0.23 * s, color: shade(hat, 1.12) }], 8);
}

// --- Les pignons --------------------------------------------------------------------------

const METALS = [[BRASS, COPPER, STEEL], [COPPER, BRASS, '#e8c270'], [STEEL, BRASS, COPPER]];
export function cogs(r, shape, buoy, lamp = false) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const [low, mid, high] = METALS[Math.floor(rand() * 3)];
  const kind = Math.floor(rand() * 3);
  const teeth = Math.max(9, Math.round(r * 4));
  gear(b, FLAT, r * 1.04, teeth, -1.6, 0.5, low, { tooth: 0.62, holes: 5, dark: '#1c2438' });
  b.pole(0, 0.4, 0, r * 0.75, r * 0.14, shade(STEEL, 0.8));
  let top = r * 0.9;
  if (kind === 0) {
    // Une pièce montée
    gear(b, moved(FLAT, r * 0.12, 0, -r * 0.08), r * 0.66, Math.max(8, Math.round(r * 2.8)), 0.65, 1.35, mid, { tooth: 0.45, turn: 0.2 });
    gear(b, moved(FLAT, r * 0.12, 0, -r * 0.08), r * 0.36, 8, 1.5, 2.2, high, { tooth: 0.32, turn: 0.4 });
    top = 2.4;
  } else if (kind === 1) {
    // Un pignon debout, qui mord sur le grand
    b.place([r * 0.16, 0, 0], rand.range(0, TAU), () => {
      gear(b, moved(FACE, -0.3, r * 0.62 + 0.3, 0), r * 0.66, Math.max(8, Math.round(r * 2.8)), 0, 0.62, mid, { tooth: 0.46, holes: 4, dark: '#1c2438' });
      b.box(0, r * 0.62 + 0.18, 0, 1.7, 0.26, 0.26, STEEL);
      for (const s of [-1, 1]) b.box(s * 0.78, 0.4, 0, 0.3, r * 0.66, 0.5, shade(STEEL, 0.75));
    });
    top = r * 1.35;
  } else {
    // Un ressort dressé, et sa rondelle
    gear(b, FLAT, r * 0.5, 9, 0.6, 1.1, mid, { tooth: 0.36 });
    coil(b, (u, v, w) => [u, w + 1.15, v], r * 0.3, r * 0.75, 3, 0.13, '#dfe9ee');
    b.lathe(0, 0, [{ y: 1.1 + r * 0.75, r: r * 0.36, color: high }, { y: 1.35 + r * 0.75, r: r * 0.36, color: shade(high, 1.12) }], 9);
    top = r * 0.85 + 1.4;
  }
  signal(b, top, r, buoy, lamp);
  return b.build();
}

// --- À l'horizon : la salle des machines du ciel, trois grandes roues, un cadran éclairé, et la clé qui remonte le tout -----

export function works() {
  const b = new Builder();
  const tones = ['#2f3a5c', '#4a4a66', '#7a6258', '#a8804c'];
  const big = (x, y, z, r, teeth, color, holes) => {
    const a = Math.atan2(z, x);
    b.place([x, y, z], a, () => gear(b, FACE, r, teeth, 5, -5, color, { tooth: r * 0.1, holes, dark: '#141a34', hub: shade(color, 1.3) }));
  };
  big(-150, 22, -190, 66, 26, tones[1], 6);
  big(-66, 6, -268, 48, 20, tones[2], 5);
  big(128, 14, -232, 58, 24, tones[1], 6);
  big(196, 30, -168, 40, 16, tones[2], 5);
  big(66, -8, -300, 40, 18, tones[0], 5);
  big(-222, 6, -92, 38, 16, tones[0], 5);
  // La pendule, au milieu : son cadran est resté allumé
  b.place([6, 0, -286], Math.PI / 2, () => {
    b.box(0, -8, 0, 20, 62, 30, '#33305c', { top: 0.86, topColor: '#4a4680' });
    b.box(0, 52, 0, 21, 4, 31, '#a8804c');
    b.box(0, 56, 0, 18, 22, 26, '#33305c', { top: 0.04 });
    for (let i = 0; i < 24; i++) {
      const at = (k, d) => [10.4, 36 + Math.sin((k / 24) * TAU) * d, Math.cos((k / 24) * TAU) * d];
      b.tri([10.4, 36, 0], at(i, 11), at(i + 1, 11), '#ffe9b4', 0.85);
      b.quad(at(i, 11), at(i + 1, 11), at(i + 1, 12.6), at(i, 12.6), BRASS, 0.25);
      if (i % 2 === 0) b.quad(at(i - 0.1, 8.8), at(i + 0.1, 8.8), at(i + 0.1, 10.4), at(i - 0.1, 10.4), INK);
    }
    b.quad([10.9, 36, -0.6], [10.9, 36, 0.6], [10.9, 45.4, 0.3], [10.9, 45.4, -0.3], INK);
    b.quad([10.9, 36.6, 0], [10.9, 35.4, 0], [10.9, 38.4, 6], [10.9, 39.2, 6], INK);
    for (let i = 0; i < 3; i++) b.box(10, 2 + i * 7, 0, 0.6, 3.6, 3, '#ffd08a', { glow: 0.8 });
  });
  // La grande clé
  b.place([-104, 44, -240], Math.atan2(-240, -104), () => winder(b, (u, v, w) => [w * 1.2, v, u], 24, '#b8863c'));
  return b.build();
}

// --- Les navires ---------------------------------------------------------------------------

const TINS = [[RED, CREAM, BLUE], [BLUE, YELLOW, RED], [TEAL, CREAM, RED], [YELLOW, RED, TEAL]];
export const TINPLATES = TINS.length;
// Un bateau de fer-blanc : trois tôles pliées, des languettes, et un hublot imprimé.
export function ferblanc(look = 0) {
  const b = new Builder();
  const [side, trim, dot] = TINS[look % TINPLATES];
  b.hull(7, 2.7, -0.4, 1.15, { side, stripe: trim, bottom: shade(side, 0.55), floor: '#d9c49a', sheer: 0.7, rail: 0.22, bow: 0.8 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.lathe(-2.1 + i * 1.05, s * 1.36, [{ y: 0.5, r: 0.17, color: dot, glow: 0.15 }, { y: 0.78, r: 0.17, color: dot, glow: 0.15 }], 6);
  b.box(-0.6, 1.1, 0, 2.5, 1.25, 1.7, CREAM, { topColor: side });
  b.box(-0.6, 2.3, 0, 2.8, 0.16, 2.0, trim);
  for (const s of [-1, 1]) for (const x of [-1.35, -0.6, 0.15]) b.box(x, 1.5, s * 0.87, 0.42, 0.46, 0.06, WARM, { glow: 1 });
  // La cheminée et ses deux bagues
  b.lathe(-1.0, 0, [{ y: 2.4, r: 0.46, color: dot }, { y: 3.1, r: 0.44, color: CREAM }, { y: 3.4, r: 0.44, color: dot }, { y: 3.9, r: 0.5, color: INK }], 9);
  peg(b, 0.95, 1.2, 0, dot, CREAM, 1.05);
  b.pole(2.35, 1.2, 0, 1.4, 0.06, STEEL);
  b.tri([2.35, 2.6, 0], [2.35, 2.05, 0], [1.4, 2.35, 0.15], trim, 0.2);
  lantern(b, 3.05, 1.55, 0, 0.4);
  return b.build();
}

// Une grenouille à ressort, faite pour les sols de cuisine.
export function grenouille() {
  const b = new Builder();
  const [G, L, D] = ['#5cb04a', '#e8f0a8', '#3a7f3a'];
  b.loft([{ x: -2.1, y: 0.85, h: 0.35, w: 0.6, color: G }, { x: -1.3, y: 1.1, h: 0.85, w: 1.15, color: G }, { x: 0.1, y: 1.2, h: 0.95, w: 1.3, color: G }, { x: 1.3, y: 1.15, h: 0.75, w: 1.12, color: G }, { x: 2.2, y: 1.0, h: 0.4, w: 0.75, color: G }, { x: 2.5, y: 0.95, h: 0.1, w: 0.3, color: D }], 10, { belly: L });
  b.quad([1.75, 0.95, -0.95], [2.52, 0.98, -0.2], [2.52, 0.86, -0.2], [1.75, 0.8, -0.95], RED);
  b.quad([1.75, 0.95, 0.95], [2.52, 0.98, 0.2], [2.52, 0.86, 0.2], [1.75, 0.8, 0.95], RED);
  for (const s of [-1, 1]) {
    ball(b, 1.35, 2.15, s * 0.62, 0.46, G);
    ball(b, 1.62, 2.25, s * 0.66, 0.27, '#fff8e0', 0.35);
    b.box(1.86, 2.16, s * 0.68, 0.1, 0.2, 0.16, INK);
    // Les cuisses repliées, les pattes palmées
    b.place([-1.0, 0.2, s * 1.35], s * 0.35, () => {
      b.lathe(0, 0, [{ y: 0, r: 0.55, color: D }, { y: 0.5, r: 0.85, color: G }, { y: 1.15, r: 0.55, color: G }, { y: 1.35, r: 0.2, color: shade(G, 1.15) }], 8);
      b.quad([0.2, 0.05, -0.3], [0.2, 0.05, 0.4], [1.7, -0.02, 0.75], [1.7, -0.02, -0.55], D);
    });
    b.quad([1.0, 0.8, s * 1.0], [1.35, 0.8, s * 1.0], [1.7, 0.0, s * 1.65], [1.35, 0.0, s * 1.65], D);
    b.tri([1.4, 0.05, s * 1.5], [2.3, 0.0, s * 1.35], [2.0, 0.0, s * 2.1], D);
  }
  // Des taches imprimées, et la fente de la clé
  for (const [x, z, r] of [[-0.9, 0.55, 0.3], [0.5, -0.6, 0.34], [-0.4, -0.75, 0.22], [0.65, 0.5, 0.2]]) b.lathe(x, z, [{ y: 1.85, r, color: YELLOW }, { y: 2.0 + r * 0.25, r: r * 0.8, color: YELLOW }], 7);
  b.lathe(-0.35, 0, [{ y: 2.0, r: 0.36, color: STEEL }, { y: 2.22, r: 0.3, color: STEEL }], 8);
  lantern(b, 2.35, 1.5, 0, 0.34);
  return b.build();
}

const wheels = (b, xs, z, y, r, color) => {
  for (const x of xs) for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const at = (k, w) => [x + Math.cos((k / 8) * TAU) * r, y + Math.sin((k / 8) * TAU) * r, s * w];
      b.tri(at(i, z + 0.1), at(i + 1, z + 0.1), [x, y, s * (z + 0.16)], i % 2 ? color : shade(color, 1.18));
      b.quad(at(i, z - 0.1), at(i + 1, z - 0.1), at(i + 1, z + 0.1), at(i, z + 0.1), INK);
    }
  }
};
// Un train monté sur flotteurs : on n'a jamais trouvé de rails assez longs.
export function tortillard() {
  const b = new Builder();
  for (const s of [-1, 1]) b.place([0, 0, s * 1.25], 0, () => b.loft([{ x: -5.4, y: 0.35, h: 0.3, w: 0.3, color: STEEL }, { x: -4.9, y: 0.3, h: 0.55, w: 0.5, color: RED }, { x: 3.9, y: 0.3, h: 0.55, w: 0.5, color: STEEL }, { x: 5.2, y: 0.55, h: 0.1, w: 0.12, color: RED }], 8));
  for (let i = 0; i < 9; i++) b.box(-4.6 + i * 1.05, 0.72, 0, 0.42, 0.16, 3.2, i % 2 ? WOOD : shade(WOOD, 0.85));
  for (const s of [-1, 1]) b.box(-0.35, 0.86, s * 0.85, 9.4, 0.12, 0.14, STEEL);
  // La locomotive
  wheels(b, [1.35, 2.35, 3.2], 0.86, 1.35, 0.44, RED);
  b.box(1.95, 1.25, 0, 3.5, 0.4, 1.5, INK);
  b.loft([{ x: 1.3, y: 2.25, h: 0.72, w: 0.72, color: '#2f7f56' }, { x: 3.4, y: 2.25, h: 0.72, w: 0.72, color: YELLOW }, { x: 3.62, y: 2.25, h: 0.74, w: 0.74, color: INK }, { x: 3.75, y: 2.25, h: 0.5, w: 0.5, color: INK }], 10);
  for (const x of [1.9, 2.8]) b.loft([{ x, y: 2.25, h: 0.77, w: 0.77, color: YELLOW }, { x: x + 0.14, y: 2.25, h: 0.77, w: 0.77, color: YELLOW }], 10);
  b.lathe(3.05, 0, [{ y: 2.85, r: 0.22, color: INK }, { y: 3.55, r: 0.24, color: INK }, { y: 3.95, r: 0.5, color: RED }, { y: 4.1, r: 0.46, color: YELLOW }], 9);
  ball(b, 2.2, 3.1, 0, 0.27, YELLOW);
  b.box(0.75, 1.6, 0, 1.3, 1.75, 1.7, RED, { topColor: RED });
  for (const s of [-1, 1]) b.box(0.75, 2.35, s * 0.87, 0.72, 0.62, 0.06, WARM, { glow: 1 });
  b.box(0.7, 3.35, 0, 1.75, 0.2, 2.05, '#2f7f56');
  b.tri([3.95, 0.95, -0.8], [3.95, 0.95, 0.8], [4.7, 0.95, 0], YELLOW);
  b.quad([3.75, 1.6, -0.7], [3.75, 1.6, 0.7], [4.65, 0.95, 0.12], [4.65, 0.95, -0.12], YELLOW);
  // Deux wagons, leurs voyageurs de bois
  for (const [x, c, d] of [[-1.55, BLUE, CREAM], [-3.9, YELLOW, RED]]) {
    wheels(b, [x - 0.65, x + 0.65], 0.86, 1.3, 0.36, d);
    b.box(x, 1.35, 0, 2.05, 0.95, 1.65, c, { topColor: '#5a3a24' });
    b.box(x, 2.2, 0, 2.2, 0.14, 1.8, d);
    peg(b, x - 0.5, 2.0, 0.35, d, null, 0.85);
    peg(b, x + 0.45, 2.0, -0.35, TEAL, RED, 0.85);
    for (const s of [-1, 1]) b.box(x, 1.55, s * 0.85, 1.5, 0.2, 0.05, d);
  }
  b.box(-0.2, 1.4, 0, 0.7, 0.14, 0.2, STEEL);
  b.box(-2.72, 1.4, 0, 0.5, 0.14, 0.2, STEEL);
  lantern(b, 3.95, 2.15, 0, 0.5);
  return b.build();
}

// Une boîte à musique grande comme un paquebot : le cylindre, le peigne, et un petit théâtre sous le couvercle.
export function boite() {
  const b = new Builder();
  b.hull(13, 5.6, -0.6, 1.3, { side: '#7a3f8c', stripe: YELLOW, bottom: INK, floor: '#c98f58', sheer: 0.5, rail: 0.26, bow: 0.85 });
  b.box(-1.2, 1.2, 0, 8.2, 2.1, 4.5, '#8f4aa0', { topColor: '#4a2a5c' });
  for (const y of [1.2, 3.1]) b.box(-1.2, y, 0, 8.45, 0.24, 4.75, YELLOW);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = -4.4 + i * 1.6;
    b.quad([x - 0.5, 2.25, s * 2.29], [x, 1.7, s * 2.29], [x + 0.5, 2.25, s * 2.29], [x, 2.8, s * 2.29], i % 2 ? CREAM : '#ff9ab0', 0.25);
  }
  // Le cylindre à picots et le peigne
  b.box(1.6, 3.2, 0, 1.9, 0.2, 3.9, INK);
  b.place([1.5, 3.85, 0], Math.PI / 2, () => b.loft([{ x: -1.7, h: 0.2, w: 0.2, color: STEEL }, { x: -1.55, h: 0.7, w: 0.7, color: BRASS }, { x: 1.55, h: 0.7, w: 0.7, color: BRASS }, { x: 1.7, h: 0.2, w: 0.2, color: STEEL }], 12));
  for (let i = 0; i < 26; i++) {
    const [a, z] = [(i * 2.399) % TAU, -1.4 + ((i * 7) % 26) * 0.11];
    if (Math.sin(a) > -0.3) b.box(1.5 + Math.cos(a) * 0.72, 3.8 + Math.sin(a) * 0.72, z, 0.13, 0.15, 0.1, '#fff0c0', { glow: 0.4 });
  }
  for (let i = 0; i < 11; i++) b.box(2.55, 3.72, -1.5 + i * 0.3, 1.1 - Math.abs(i - 3) * 0.04, 0.08, 0.2, i % 2 ? '#e8f0f4' : STEEL);
  // Le couvercle, doublé d'étoiles
  b.quad([-5.2, 3.3, -2.2], [-5.2, 3.3, 2.2], [-6.6, 7.4, 2.2], [-6.6, 7.4, -2.2], '#8f4aa0');
  b.quad([-5.05, 3.35, -2.05], [-5.05, 3.35, 2.05], [-6.42, 7.25, 2.05], [-6.42, 7.25, -2.05], '#2f3f86', 0.3);
  for (const [u, v, s] of [[0.25, -0.6, 0.2], [0.5, 0.5, 0.28], [0.72, -0.25, 0.22], [0.82, 0.7, 0.16], [0.4, 0.05, 0.14]]) {
    const [x, y, z] = [-5.0 - u * 1.37, 3.4 + u * 3.9, v * 2];
    b.quad([x, y - s, z], [x, y, z - s], [x, y + s, z], [x, y, z + s], '#ffe9a8', 1);
  }
  // Le petit théâtre : un sapin, une étoile, trois enfants de bois qui dansent autour
  b.lathe(-2.2, 0, [{ y: 3.3, r: 1.9, color: CREAM }, { y: 3.5, r: 1.85, color: '#ffd0dc' }], 14);
  b.pole(-2.2, 3.4, 0, 0.6, 0.12, WOOD);
  for (let i = 0; i < 3; i++) b.lathe(-2.2, 0, [{ y: 3.95 + i * 0.75, r: 0.95 - i * 0.24, color: '#2f7f56' }, { y: 4.95 + i * 0.75, r: 0.05, color: '#5cb04a' }], 8, { turn: i });
  b.lathe(-2.2, 0, [{ y: 6.3, r: 0.02, color: '#ffe08a', glow: 1 }, { y: 6.6, r: 0.3, color: '#ffe08a', glow: 1 }, { y: 6.9, r: 0.02, color: '#ffe08a', glow: 1 }], 5);
  [RED, BLUE, YELLOW, TEAL].forEach((c, i) => peg(b, -2.2 + Math.cos((i / 4) * TAU + 0.4) * 1.45, 3.45, Math.sin((i / 4) * TAU + 0.4) * 1.45, c, i % 2 ? CREAM : null, 0.9));
  for (const [x, z] of [[2.7, 2.1], [2.7, -2.1]]) b.lathe(x, z, [{ y: 3.3, r: 0.3, color: YELLOW }, { y: 3.8, r: 0.16, color: YELLOW }, { y: 4.1, r: 0.32, color: WARM, glow: 1 }, { y: 4.45, r: 0.05, color: WARM, glow: 1 }], 7);
  peg(b, 4.3, 1.5, 0, INK, RED, 1.25);
  lantern(b, 5.8, 2.05, 0, 0.6);
  return b.build();
}
export const toyModels = { grenouille, tortillard, boite };
// Où se plante la clé de chacun, son axe, sa taille. Sa vitesse dit ce qui reste de ressort.
export const KEYS = {
  ferblanc: { at: [-3.35, 1.75, 0], axis: 'x', size: 0.95, color: YELLOW },
  grenouille: { at: [-0.35, 2.25, 0], axis: 'y', size: 0.85, color: RED },
  tortillard: { at: [-5.0, 1.85, 0], axis: 'x', size: 1.05, color: YELLOW },
  boite: { at: [-1.2, 2.4, 2.4], axis: 'z', size: 1.25, color: YELLOW },
};
const AXES = { x: FACE, y: (u, v, w) => [u, -w, v], z: (u, v, w) => [u, v, -w] };
export const keyModel = (type) => wind(AXES[KEYS[type].axis], KEYS[type].size, KEYS[type].color)();

// --- Les bêtes -----------------------------------------------------------------------------

export function mouse() {
  const b = new Builder();
  const [G, D] = ['#8fa6b8', '#6f879c'];
  b.loft([{ x: -1.9, y: 0.75, h: 0.3, w: 0.35, color: G }, { x: -1.3, y: 0.95, h: 0.85, w: 1.0, color: G }, { x: -0.2, y: 1.0, h: 1.0, w: 1.15, color: G }, { x: 1.0, y: 0.85, h: 0.75, w: 0.8, color: G }, { x: 2.0, y: 0.6, h: 0.28, w: 0.3, color: '#f0a8a0' }, { x: 2.2, y: 0.6, h: 0.08, w: 0.08, color: RED }], 10, { belly: D });
  ball(b, 2.2, 0.62, 0, 0.2, RED);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const at = (k, r) => [0.75 - 0.18 * Math.sin((k / 9) * TAU), 1.95 + Math.sin((k / 9) * TAU) * r, s * (0.72 + Math.cos((k / 9) * TAU) * r)];
      b.tri(at(i, 0.62), at(i + 1, 0.62), [0.7, 1.95, s * 0.72], G);
      b.tri(at(i, 0.42).map((v, j) => v + (j ? 0 : 0.06)), at(i + 1, 0.42).map((v, j) => v + (j ? 0 : 0.06)), [0.8, 1.95, s * 0.72], '#f0a8a0', 0.15);
    }
    ball(b, 1.42, 1.15, s * 0.5, 0.17, '#ff5a4a', 1);
    for (const x of [-0.9, 0.75]) b.place([x, 0.38, s * 0.95], 0, () => {
      for (let i = 0; i < 8; i++) {
        const at = (k) => [Math.cos((k / 8) * TAU) * 0.42, Math.sin((k / 8) * TAU) * 0.42, s * 0.14];
        b.tri(at(i), at(i + 1), [0, 0, s * 0.2], i % 2 ? YELLOW : '#ffd98a');
        b.quad(at(i), at(i + 1), at(i + 1).map((v, j) => (j === 2 ? 0 : v)), at(i).map((v, j) => (j === 2 ? 0 : v)), INK);
      }
    });
    for (const y of [0.55, 0.72]) b.tri([1.8, y, s * 0.2], [1.7, y + 0.04, s * 0.2], [1.6, y + (y - 0.62) * 2, s * 1.15], '#dfe7ea', 0.3);
  }
  // Une queue de ficelle
  for (let i = 0; i < 6; i++) {
    const at = (k, w) => [-1.8 - k * 0.5, 0.7 + 0.16 * Math.sin(k * 1.3), Math.sin(k * 1.1) * 0.4 + w];
    b.bend = [i * 0.12, 0];
    b.quad(at(i, -0.08), at(i, 0.08), at(i + 1, 0.08), at(i + 1, -0.08), RED);
  }
  b.bend = [0, 0];
  b.box(-0.3, 1.95, 0, 0.16, 0.5, 0.16, STEEL);
  return b.build();
}
export const mouseKey = () => wind(AXES.y, 0.7, YELLOW)();

// Un fer à cheval qui flotte debout sur une bouée. Ses pôles ont leurs couleurs.
export function magnet() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -0.6, r: 1.7, color: '#3a3450' }, { y: 0.3, r: 2.0, color: CREAM }, { y: 0.7, r: 1.7, color: RED }, { y: 0.9, r: 1.1, color: INK }], 12);
  const path = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    path.push([Math.cos(a) * 1.75, 3.0 + Math.sin(a) * 1.75, a]);
  }
  const section = (z, y, a, far) => [[0.62, 0.55], [-0.62, 0.55], [-0.62, -0.55], [0.62, -0.55]].map(([d, x]) => [x, y + Math.sin(a) * d * far, z + Math.cos(a) * d * far]);
  for (let i = 0; i < 12; i++) {
    const [p, q] = [section(path[i][0], path[i][1], path[i][2], 1), section(path[i + 1][0], path[i + 1][1], path[i + 1][2], 1)];
    for (let k = 0; k < 4; k++) b.quad(p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4], shade(i < 6 ? BLUE : RED, k % 2 ? 0.88 : 1.05));
  }
  for (const s of [-1, 1]) {
    b.box(0, 2.95, s * 1.75, 1.1, 1.5, 1.24, s < 0 ? BLUE : RED);
    b.box(0, 4.45, s * 1.75, 1.14, 0.85, 1.28, '#eef3f6', { glow: 0.2 });
  }
  return b.build();
}

// Le chalet du coucou, sur son pignon.
export function chalet() {
  const b = new Builder();
  gear(b, FLAT, 2.9, 14, -1.2, 0.4, BRASS, { tooth: 0.5 });
  b.box(-0.3, 0.4, 0, 2.5, 2.7, 2.9, WOOD);
  // Le toit déborde, avec ses bords découpés
  for (const s of [-1, 1]) {
    b.quad([-1.9, 2.75, s * 2.15], [1.5, 2.75, s * 2.15], [1.5, 4.8, 0], [-1.9, 4.8, 0], s < 0 ? '#2f7f56' : '#3a9468');
    for (let i = 0; i < 4; i++) {
      const at = (k) => [1.52, 4.8 - (k / 4) * 2.05, (s * 2.15 * k) / 4];
      b.tri(at(i), at(i + 1), [1.52, (at(i)[1] + at(i + 1)[1]) / 2 - 0.45, (at(i)[2] + at(i + 1)[2]) / 2], CREAM);
    }
    b.tri([s > 0 ? 0.95 : -1.55, 3.1, -1.45], [s > 0 ? 0.95 : -1.55, 3.1, 1.45], [s > 0 ? 0.95 : -1.55, 4.55, 0], shade(WOOD, 0.86));
  }
  // Le cadran, les feuilles, les pommes de pin
  for (let i = 0; i < 12; i++) {
    const at = (k, d) => [1.0, 1.55 + Math.sin((k / 12) * TAU) * d, Math.cos((k / 12) * TAU) * d];
    b.tri([1.0, 1.55, 0], at(i, 0.72), at(i + 1, 0.72), CREAM, 0.25);
    b.quad(at(i, 0.72), at(i + 1, 0.72), at(i + 1, 0.9), at(i, 0.9), YELLOW);
  }
  b.quad([1.04, 1.5, -0.06], [1.04, 1.5, 0.06], [1.04, 2.15, 0.04], [1.04, 2.15, -0.04], INK);
  b.quad([1.04, 1.5, 0], [1.04, 1.6, 0], [1.04, 1.36, 0.48], [1.04, 1.28, 0.48], INK);
  for (const s of [-1, 1]) {
    b.tri([1.02, 0.6, s * 0.9], [1.02, 1.2, s * 1.4], [1.02, 0.55, s * 1.42], '#5cb04a');
    b.pole(1.2, -0.5, s * 0.7, 1.2, 0.05, STEEL);
    b.lathe(1.2, s * 0.7, [{ y: -0.6, r: 0.04, color: shade(WOOD, 0.8) }, { y: 0.0, r: 0.27, color: WOOD }, { y: 0.5, r: 0.08, color: WOOD }], 7);
  }
  // La lucarne noire, d'où sort l'oiseau
  b.box(0.93, 2.72, 0, 0.12, 1.15, 1.2, INK);
  return b.build();
}
export const shutter = (s) => () => {
  const b = new Builder();
  b.box(0, 0, s * 0.3, 0.12, 1.15, 0.6, '#d9803c');
  b.box(0.07, 0.35, s * 0.3, 0.06, 0.4, 0.26, YELLOW, { glow: 0.3 });
  return b.build();
};
export function cuckoo() {
  const b = new Builder();
  const B = '#4f9ad8';
  b.loft([{ x: -1.5, y: 0.1, h: 0.12, w: 0.5, color: '#3a74b8' }, { x: -0.8, y: 0, h: 0.42, w: 0.45, color: B }, { x: 0.1, y: 0.05, h: 0.62, w: 0.6, color: B }, { x: 0.7, y: 0.3, h: 0.35, w: 0.35, color: B }], 9, { belly: CREAM });
  ball(b, 0.85, 0.72, 0, 0.55, B);
  for (const s of [-1, 1]) {
    ball(b, 1.12, 0.88, s * 0.32, 0.15, '#fff8e0', 0.6);
    b.box(1.26, 0.8, s * 0.35, 0.06, 0.13, 0.1, INK);
    b.tri([0.5, 0.35, s * 0.5], [-1.2, 0.5, s * 1.1], [-0.6, -0.05, s * 0.6], '#3a74b8');
  }
  for (const [y, open] of [[0.75, 0.25], [0.6, -0.3]]) for (const s of [-1, 1]) b.tri([1.3, y, 0], [1.25, 0.68, s * 0.24], [2.3, 0.68 + open, 0], YELLOW, 0.2);
  b.tri([0.7, 1.15, 0], [0.4, 1.85, 0.12], [0.45, 1.2, -0.1], RED);
  return b.build();
}
// Son bras : un ressort de longueur 1, qu'on étire.
export function arm() {
  const b = new Builder();
  coil(b, (u, v, w) => [w, v, u], 0.42, 1, 9, 0.02, '#e8eef2');
  return b.build();
}

// --- Minuit --------------------------------------------------------------------------------

export const DIAL = [3.1, 10.2]; // avancée et hauteur du cadran
export function minuit() {
  const b = new Builder();
  const [V, L] = ['#3a2f66', '#54468c'];
  gear(b, FLAT, 6.8, 26, -1.8, 0.7, BRASS, { tooth: 0.8, holes: 6, dark: '#1a1636' });
  b.box(0, 0.6, 0, 6.6, 1.5, 7.6, shade(V, 0.8), { top: 0.94, topColor: L });
  b.box(0, 2.0, 0, 5.6, 11.6, 6.6, V, { top: 0.96, topColor: L });
  for (const [x, z] of [[2.7, 3.2], [2.7, -3.2], [-2.7, 3.2], [-2.7, -3.2]]) {
    b.lathe(x, z, [{ y: 1.6, r: 0.62, color: BRASS }, { y: 2.2, r: 0.4, color: L }, { y: 12.6, r: 0.36, color: L }, { y: 13.2, r: 0.62, color: BRASS }], 8);
    b.lathe(x, z, [{ y: 13.4, r: 0.4, color: BRASS }, { y: 14.4, r: 0.5, color: YELLOW }, { y: 15.8, r: 0.02, color: YELLOW }], 7);
  }
  b.box(0, 13.4, 0, 7.0, 0.6, 8.0, BRASS);
  // Le fronton, deux volutes et la lune qui sourit
  for (const s of [-1, 1]) b.quad([2.4, 14, 0], [2.4, 14, s * 3.8], [2.4, 15.4, s * 3.2], [2.4, 17.6, 0], shade(L, s > 0 ? 1 : 0.92));
  b.box(0, 14, 0, 4.6, 3.4, 6.4, V, { top: 0.05 });
  ball(b, 2.6, 15.5, 0, 0.95, '#ffe9a8', 0.9);
  // Le cadran, sa couronne et ses douze heures
  const [x, y] = [2.95, DIAL[1]];
  for (let i = 0; i < 24; i++) {
    const at = (k, d, u = 0) => [x + u, y + Math.sin((k / 24) * TAU) * d, Math.cos((k / 24) * TAU) * d];
    b.tri([x, y, 0], at(i, 2.55), at(i + 1, 2.55), '#fff0c4', 0.75);
    b.quad(at(i, 2.55), at(i + 1, 2.55), at(i + 1, 3.05, 0.1), at(i, 3.05, 0.1), YELLOW, 0.2);
    if (i % 2 === 0) b.quad(at(i - 0.16, 1.9, 0.06), at(i + 0.16, 1.9, 0.06), at(i + 0.16, 2.4, 0.06), at(i - 0.16, 2.4, 0.06), i % 6 ? INK : RED);
  }
  // Un visage : deux yeux, un sourire de travers
  for (const s of [-1, 1]) b.lathe(x + 0.05, s * 0.85, [{ y: y + 0.55, r: 0.2, color: INK }, { y: y + 1.15, r: 0.2, color: INK }], 6);
  for (let i = 0; i < 6; i++) {
    const at = (k, d) => [x + 0.08, y - 0.35 - Math.sin((k / 6) * Math.PI) * d, -1.1 + (k / 6) * 2.2];
    b.quad(at(i, 0.6), at(i + 1, 0.6), at(i + 1, 0.85), at(i, 0.85), INK);
  }
  // Le creux où bat le cœur
  b.box(2.72, 2.6, 0, 0.3, 3.9, 3.3, '#140e2c');
  b.box(2.86, 2.4, 0, 0.4, 0.3, 3.8, BRASS);
  b.box(2.86, 6.4, 0, 0.4, 0.3, 3.8, BRASS);
  return b.build();
}
export const hatch = (s) => () => {
  const b = new Builder();
  b.box(0, 0, s * 0.85, 0.22, 3.8, 1.7, '#6a58a8');
  b.box(0.14, 0.4, s * 0.85, 0.1, 3.0, 1.1, '#54468c');
  b.box(0.2, 1.7, s * 0.25, 0.2, 0.5, 0.2, YELLOW);
  return b.build();
};
export function heart() {
  const b = new Builder();
  gear(b, FACE, 1.25, 10, -0.25, 0.25, RED, { tooth: 0.32, hub: '#ffd76a', glow: 0.7 });
  return b.build();
}
export function pendulum() {
  const b = new Builder();
  b.box(0, -3.1, 0, 0.12, 3.1, 0.16, STEEL);
  b.lathe(0, 0, [{ y: -3.9, r: 0.2, color: YELLOW, glow: 0.3 }, { y: -3.4, r: 0.66, color: YELLOW, glow: 0.3 }, { y: -2.9, r: 0.2, color: YELLOW, glow: 0.3 }], 10);
  return b.build();
}
// Une aiguille de longueur 1 : le corps s'étire, la pointe garde sa taille.
export function hand(long) {
  const b = new Builder();
  const c = long ? '#e8c270' : COPPER;
  const w = long ? 0.85 : 1.1;
  for (const [y, k] of [[0, 1], [0.5, 0.6]]) b.quad([0, y, -w * k], [1, y, -w * 0.72 * k], [1, y, w * 0.72 * k], [0, y, w * k], shade(c, y ? 1.12 : 0.8), 0.12);
  for (const s of [-1, 1]) b.quad([0, 0, s * w], [1, 0, s * w * 0.72], [1, 0.5, s * w * 0.43], [0, 0.5, s * w * 0.6], shade(c, s > 0 ? 0.92 : 1), 0.12);
  return b.build();
}
export function handTip(long) {
  const b = new Builder();
  const c = long ? '#e8c270' : COPPER;
  // Un fer de lance et un anneau : c'est là qu'il faut éclairer
  for (let i = 0; i < 12; i++) {
    const at = (k, d, y) => [-0.2 + Math.cos((k / 12) * TAU) * d, y, Math.sin((k / 12) * TAU) * d];
    b.quad(at(i, 1.75, 0.45), at(i + 1, 1.75, 0.45), at(i + 1, 1.1, 0.6), at(i, 1.1, 0.6), shade(c, 1.1), 0.25);
    b.quad(at(i, 1.75, 0.45), at(i + 1, 1.75, 0.45), at(i + 1, 1.75, -0.1), at(i, 1.75, -0.1), shade(c, 0.8));
  }
  for (const s of [-1, 1]) b.tri([1.3, 0.55, s * 0.95], [4.6, 0.3, 0], [1.3, 0.7, 0], shade(c, s > 0 ? 1 : 1.15), 0.25);
  return b.build();
}

// --- Le grand manège -----------------------------------------------------------------------

const SADDLES = ['#e0465c', '#2f8f8f', '#f0b445', '#7c5cc8', '#3f74b8', '#5cb04a'];
export function horse(k) {
  const b = new Builder();
  const [coat, saddle] = [k % 3 === 1 ? '#f3d9b0' : k % 3 === 2 ? '#cfd6e6' : '#fffaf0', SADDLES[k % 6]];
  const mane = ['#e8b04a', '#7a4c34', '#4a5a8c'][k % 3];
  b.loft([{ x: -1.75, y: 2.2, h: 0.45, w: 0.4, color: coat }, { x: -1.2, y: 2.25, h: 0.78, w: 0.66, color: coat }, { x: 0.1, y: 2.15, h: 0.66, w: 0.6, color: coat }, { x: 1.1, y: 2.35, h: 0.78, w: 0.6, color: coat }, { x: 1.6, y: 2.6, h: 0.5, w: 0.4, color: coat }], 9);
  // L'encolure et la tête, rentrée comme sur tous les manèges
  const neck = [[1.15, 2.6, 0.62, 0.45], [1.75, 3.3, 0.5, 0.36], [2.05, 4.0, 0.4, 0.3], [2.35, 4.3, 0.36, 0.28]];
  for (let i = 0; i < 3; i++) {
    const at = (j, s, f) => [neck[j][0] + f * neck[j][2], neck[j][1] - f * 0.2, s * neck[j][3]];
    for (const s of [-1, 1]) b.quad(at(i, s, -1), at(i, s, 1), at(i + 1, s, 1), at(i + 1, s, -1), shade(coat, s > 0 ? 1 : 0.94));
    b.quad(at(i, -1, 1), at(i, 1, 1), at(i + 1, 1, 1), at(i + 1, -1, 1), shade(coat, 0.9));
    b.quad(at(i, -1, -1), at(i, 1, -1), at(i + 1, 1, -1), at(i + 1, -1, -1), mane);
    b.tri([neck[i][0] - neck[i][2], neck[i][1] + 0.2, 0], [neck[i][0] - neck[i][2] - 0.55, neck[i][1] + 0.35, 0.15], [neck[i + 1][0] - neck[i + 1][2], neck[i + 1][1] + 0.2, 0], mane);
  }
  b.place([2.5, 4.05, 0], 0, () => b.loft([{ x: -0.35, y: 0.25, h: 0.42, w: 0.3, color: coat }, { x: 0.25, y: 0.1, h: 0.36, w: 0.27, color: coat }, { x: 0.95, y: -0.3, h: 0.24, w: 0.2, color: coat }, { x: 1.1, y: -0.38, h: 0.1, w: 0.1, color: '#e8a89c' }], 8));
  for (const s of [-1, 1]) {
    b.tri([2.25, 4.65, s * 0.1], [2.45, 4.65, s * 0.3], [2.25, 5.15, s * 0.22], coat);
    b.box(2.72, 4.2, s * 0.27, 0.16, 0.16, 0.06, INK);
    b.box(2.95, 3.95, s * 0.27, 0.1, 0.5, 0.05, saddle);
    // Les jambes : au galop, pour toujours
    for (const [x, kx, ky, fx, fy] of [[1.2, 2.1, 1.7, 1.75, 0.95], [-1.25, -1.75, 1.3, -2.45, 0.75]]) {
      const lean = s > 0 ? 0 : 0.35;
      b.quad([x - 0.22, 2.0, s * 0.42], [x + 0.22, 2.0, s * 0.42], [kx + 0.14 + lean, ky, s * 0.42], [kx - 0.14 + lean, ky, s * 0.42], shade(coat, 0.95));
      b.quad([kx - 0.13 + lean, ky, s * 0.42], [kx + 0.13 + lean, ky, s * 0.42], [fx + 0.1 + lean, fy, s * 0.42], [fx - 0.1 + lean, fy, s * 0.42], shade(coat, 0.9));
      b.box(fx + lean, fy - 0.2, s * 0.42, 0.34, 0.24, 0.28, YELLOW);
    }
  }
  // La selle, ses pompons, la barre dorée torsadée
  b.box(-0.1, 2.72, 0, 1.35, 0.2, 1.2, saddle, { top: 0.8 });
  for (const s of [-1, 1]) {
    b.quad([-0.75, 2.75, s * 0.62], [0.6, 2.75, s * 0.62], [0.45, 1.9, s * 0.72], [-0.6, 1.9, s * 0.72], saddle);
    for (let i = 0; i < 3; i++) b.box(-0.5 + i * 0.42, 1.72, s * 0.73, 0.18, 0.22, 0.14, YELLOW, { glow: 0.4 });
  }
  b.box(0.5, 2.8, 0, 0.2, 0.42, 0.8, saddle);
  b.box(-0.75, 2.8, 0, 0.2, 0.5, 0.9, saddle);
  for (let i = 0; i < 12; i++) b.box(-0.05, -0.6 + i * 0.62, 0, 0.24, 0.62, 0.24, i % 2 ? '#ffe08a' : '#d99a3c', { glow: 0.25 });
  // La queue
  for (let i = 0; i < 3; i++) b.quad([-1.7 - i * 0.35, 2.5 + 0.2 * Math.sin(i + 1) - i * 0.12, -0.16], [-1.7 - i * 0.35, 2.5 + 0.2 * Math.sin(i + 1) - i * 0.12, 0.16], [-2.05 - i * 0.35, 2.5 + 0.2 * Math.sin(i + 2) - (i + 1) * 0.3, 0.2], [-2.05 - i * 0.35, 2.5 + 0.2 * Math.sin(i + 2) - (i + 1) * 0.3, -0.2], mane);
  // Son socle : un pignon
  gear(b, FLAT, 1.5, 12, -0.7, 0.15, BRASS, { tooth: 0.32 });
  return b.build();
}

// --- Un poisson à ressort, à la place des dauphins --------------------------------------------

export function tinFish(k = 0) {
  const b = new Builder();
  const [c, d] = [[RED, YELLOW], [TEAL, CREAM], [BLUE, YELLOW]][Math.abs(k) % 3];
  b.loft([{ x: -1.5, y: 0, h: 0.16, w: 0.1, color: d }, { x: -0.9, y: 0, h: 0.55, w: 0.34, color: c }, { x: 0.1, y: 0, h: 0.82, w: 0.48, color: d }, { x: 0.35, y: 0, h: 0.82, w: 0.48, color: c }, { x: 1.2, y: 0, h: 0.5, w: 0.34, color: c }, { x: 1.65, y: 0, h: 0.16, w: 0.14, color: RED }], 9, { belly: CREAM });
  b.tri([-1.4, 0, 0], [-2.4, 0.85, 0.05], [-2.0, 0, 0], d);
  b.tri([-1.4, 0, 0], [-2.0, 0, 0], [-2.4, -0.85, 0.05], d);
  b.tri([0.4, 0.75, 0], [-0.7, 0.55, 0], [-0.5, 1.25, 0], d);
  for (const s of [-1, 1]) {
    ball(b, 1.05, 0.2, s * 0.32, 0.17, '#fff8e0', 0.5);
    b.box(1.08, 0.12, s * 0.48, 0.12, 0.14, 0.05, INK);
    b.tri([0.3, -0.15, s * 0.45], [-0.6, -0.4, s * 1.0], [-0.3, -0.05, s * 0.45], d);
  }
  b.place([-0.2, 0.75, 0], 0, () => winder(b, AXES.y, 0.42, YELLOW));
  return b.build();
}
export function dialHand(long, wide) {
  const b = new Builder();
  b.quad([0, -0.3, -wide], [0, -0.3, wide], [0, long * 0.82, wide * 0.6], [0, long * 0.82, -wide * 0.6], INK);
  b.tri([0, long * 0.78, -wide * 2], [0, long * 0.78, wide * 2], [0, long, 0], INK);
  return b.build();
}
