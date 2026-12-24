// Les pièces montées sur la Bernique pendant un voyage au long cours, dessinées par-dessus son modèle.
import { TAU } from './models.js';

// Un anneau debout, face au large : pneu ou couronne.
function hoop(b, x, y, z, r, thick, color) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    b.box(x + Math.cos(a) * r, y + Math.sin(a) * r - thick / 2, z, thick * 1.5, thick, 0.34, color);
  }
}
// Une corne en laiton, pavillon vers l'avant.
const brass = (b, y, z) => b.loft([{ x: 0.2, y, h: 0.09, w: 0.09, color: '#c98a2c' }, { x: 1.0, y, h: 0.13, w: 0.13, color: '#e0a33a' }, { x: 1.5, y: y + 0.04, h: 0.4, w: 0.4, color: '#f2c14e' }], 7);

const RIGS = {
  safran(b) {
    b.box(-5.15, -1.0, 0, 0.85, 2.7, 0.2, '#d6433a', { top: 0.7 });
    b.box(-4.95, 1.7, 0, 0.22, 0.7, 0.22, '#a8672f');
    b.box(-4.5, 2.35, 0, 1.2, 0.16, 0.16, '#a8672f');
  },
  gaffe(b) {
    b.quad([-4.2, 1.75, 2.2], [-4.2, 1.95, 2.2], [3.6, 2.75, 2.5], [3.6, 2.55, 2.5], '#c98243');
    b.quad([-4.2, 1.95, 2.2], [-4.2, 1.75, 2.2], [3.6, 2.55, 2.5], [3.6, 2.75, 2.5], '#c98243');
    b.box(3.85, 2.5, 2.52, 0.6, 0.16, 0.14, '#c9d6da');
    b.box(4.1, 2.62, 2.52, 0.14, 0.42, 0.14, '#c9d6da');
  },
  fanal(b) {
    b.pole(3.95, 1.9, 0, 0.8, 0.08, '#33454d');
    b.box(3.95, 2.7, 0, 0.62, 0.66, 0.62, '#ffe9a8', { glow: 1 });
    b.box(3.95, 3.36, 0, 0.8, 0.26, 0.8, '#d6433a', { top: 0.3 });
  },
  corne(b) {
    for (const z of [-0.55, 0.05]) brass(b, 4.1, z);
    b.place([0.1, 0, -0.25], 0, () => brass(b, 4.15, -0.3));
    b.place([0.1, 0, 0.3], 0, () => brass(b, 4.15, 0));
  },
  pneus(b) {
    for (const s of [-1, 1]) for (const x of [-3, -0.9, 1.2]) {
      hoop(b, x, 0.75, s * 2.2, 0.46, 0.24, '#2a353b');
      b.box(x, 1.2, s * 2.2, 0.08, 0.5, 0.08, '#d9b27a');
    }
  },
  petards(b) {
    b.box(-1.95, 1.4, 1.35, 0.9, 0.55, 0.75, '#7a4c2c');
    for (const [x, z] of [[-2.2, 1.2], [-1.95, 1.45], [-1.7, 1.2], [-1.95, 1.05]]) {
      b.pole(x, 1.8, z, 0.62, 0.1, '#d6433a');
      b.pole(x, 2.42, z, 0.14, 0.04, '#ffd58a', 0.8);
    }
  },
  quille(b) {
    b.box(-0.4, -2.3, 0, 4.6, 1.3, 0.34, '#6b7d89', { top: 1.25 });
    b.box(-0.4, -2.7, 0, 4.0, 0.5, 0.8, '#8fa3ae');
  },
  clous(b) {
    b.box(-3.45, 1.4, -1.25, 0.95, 0.5, 0.55, '#d6433a');
    b.box(-3.45, 1.9, -1.25, 0.5, 0.1, 0.1, '#33454d');
    b.box(-3.45, 1.55, -0.96, 0.2, 0.2, 0.06, '#f2b544');
  },
  // Il a trouvé la meilleure place : le toit.
  canard(b) {
    b.place([-0.75, 3.8, -0.55], 0, () => {
      b.lathe(0, 0, [{ y: 0, r: 0.42, color: '#ffc62e' }, { y: 0.3, r: 0.56, color: '#ffd23f' }, { y: 0.6, r: 0.36, color: '#ffd23f' }], 9);
      b.lathe(0.28, 0, [{ y: 0.55, r: 0.2, color: '#ffd23f' }, { y: 0.78, r: 0.35, color: '#ffdc5c' }, { y: 1.05, r: 0.3, color: '#ffdc5c' }, { y: 1.18, r: 0.1, color: '#ffdc5c' }], 8);
      b.box(0.7, 0.72, 0, 0.3, 0.12, 0.3, '#f2702c', { top: 0.7 });
      for (const s of [-1, 1]) b.box(0.52, 0.9, s * 0.2, 0.09, 0.1, 0.09, '#0c2029');
      b.box(-0.55, 0.38, 0, 0.3, 0.3, 0.3, '#ffc62e', { top: 0.3, shift: -0.16 });
    });
  },
  sardines(b) {
    b.lathe(-4.05, 0.85, [{ y: 1.4, r: 0.36, color: '#8fa3ae' }, { y: 2.05, r: 0.5, color: '#c9d6da' }, { y: 2.06, r: 0.42, color: '#5a86b8' }], 9);
    for (const [x, z, a] of [[-4.2, 0.75, 0.3], [-3.95, 1.0, 1.9], [-3.95, 0.7, 3.6]]) b.place([x, 2.0, z], a, () => {
      b.box(0, 0, 0, 0.2, 0.42, 0.12, '#7fa6cf', { top: 0.5 });
      b.box(0, 0.4, 0, 0.36, 0.2, 0.06, '#a9c6e2', { top: 1.3 });
    });
  },
  etrave(b) {
    for (const s of [-1, 1]) {
      const [p, q, r, t] = [[4.95, 2.75, 0], [4.45, -0.9, 0], [3.2, -0.7, s * 0.98], [3.2, 1.75, s * 1.42]];
      b.quad(p, q, r, t, '#aebdc6');
      b.quad(t, r, q, p, '#aebdc6');
    }
    b.box(4.95, 0.7, 0, 0.3, 2.0, 0.22, '#dfe8ec');
  },
  radio(b) {
    b.pole(-1.2, 3.8, 1.15, 2.7, 0.045, '#dfe8ec');
    b.box(-1.2, 6.5, 1.15, 0.2, 0.2, 0.2, '#ff6a55', { glow: 0.9 });
    for (const [y, w] of [[5.2, 1.3], [5.7, 0.9]]) b.box(-1.2, y, 1.15, 0.07, 0.07, w, '#dfe8ec');
  },
  coque(b, n) {
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) for (let x = -4.2; x <= 2.2; x += 0.8) {
      const w = x < 0 ? 1.68 + (0.94 * (x / 9.6 + 0.5)) : 2.15 - Math.max(0, x - 0.6) * 0.18;
      b.box(x, 0.86 - k * 0.42, s * w, 0.72, 0.3, 0.16, k ? '#8fa3ae' : '#c9d6da');
      b.box(x, 0.94 - k * 0.42, s * (w + 0.1), 0.12, 0.12, 0.06, '#33454d');
    }
  },
  // À quatre mains : de quoi mieux tenir la lumière.
  eclat(b) {
    b.box(0.6, 3.8, 0, 0.7, 0.24, 0.7, '#33454d');
    b.lathe(0.6, 0, [{ y: 4.0, r: 0.2, color: '#c98a2c' }, { y: 4.25, r: 0.24, color: '#c98a2c' }, { y: 4.6, r: 0.5, color: '#fff3c4', glow: 0.85 }, { y: 5.0, r: 0.52, color: '#fff3c4', glow: 0.85 }, { y: 5.35, r: 0.2, color: '#fff3c4', glow: 0.85 }], 9);
  },
  loupe(b) {
    b.place([2.3, 0, -1.15], Math.PI / 2, () => {
      b.pole(0, 1.6, 0, 0.9, 0.1, '#8a5a34');
      hoop(b, 0, 3.2, 0, 0.78, 0.22, '#e0a33a');
      b.box(0, 2.68, 0, 1.04, 1.04, 0.06, '#c4ecf2', { glow: 0.35 });
    });
  },
  meche(b) {
    b.lathe(-1.95, 1.3, [{ y: 1.4, r: 0.22, color: '#33454d' }, { y: 1.75, r: 0.52, color: '#4a5c64' }, { y: 1.78, r: 0.4, color: '#ff7a3c' }], 8);
    b.box(-1.95, 1.75, 1.3, 0.5, 0.85, 0.5, '#ff9a3c', { glow: 1, top: 0.1 });
    b.box(-1.8, 1.75, 1.45, 0.26, 0.55, 0.26, '#ffe08a', { glow: 1, top: 0.1 });
  },
  phosphore(b) {
    b.lathe(-2.1, -1.3, [{ y: 1.4, r: 0.38, color: '#c9d6da' }, { y: 1.95, r: 0.42, color: '#c9d6da' }], 9);
    b.box(-2.1, 1.9, -1.3, 0.56, 0.12, 0.56, '#8dffb0', { glow: 1 });
    for (const s of [-1, 1]) for (let x = -4.1; x < 2.2; x += 1.25) b.box(x, 1.3, s * (x < 0 ? 1.8 + (0.94 * (x / 9.6 + 0.5)) : 2.27 - Math.max(0, x - 0.6) * 0.18), 0.5, 0.16, 0.08, '#8dffb0', { glow: 0.9 });
  },
};

export function rig(b, parts) {
  for (const id of new Set(parts)) RIGS[id]?.(b, parts.filter((p) => p === id).length);
}
