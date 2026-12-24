// Les six constructions de l'île de la Mer de sable. village.js les place autour du phare.
import { Builder, TAU, shade } from './models.js';

const CREAM = '#f3ead6';
const WARM = '#ffd58a';
const WOOD = '#8a6242';
const DARK = '#4a3a34';
const CLAY = '#c8794e';
const LIME = '#f0dcb8';
const TEAL = '#2f8f94';
const BRASS = '#e6b64e';

const at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
const jar = (b, x, y, z, k, color = CLAY) => b.lathe(x, z, [{ y, r: 0.24 * k, color: shade(color, 0.8) }, { y: y + 0.42 * k, r: 0.42 * k, color }, { y: y + 0.8 * k, r: 0.2 * k, color: shade(color, 1.1) }, { y: y + 0.92 * k, r: 0.28 * k, color: shade(color, 1.18) }], 8);
const cupola = (b, x, y, z, r, color, light = 0) => b.lathe(x, z, [{ y, r, color, glow: light }, { y: y + r * 0.55, r: r * 0.86, color: shade(color, 1.06), glow: light }, { y: y + r * 0.92, r: r * 0.46, color: shade(color, 1.12), glow: light }, { y: y + r * 1.08, r: 0.04, color: shade(color, 1.16), glow: light }], 10);

// --- Le puits

export function well(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.35, color: '#b48a64' }, { y: 0.18, r: 1.2, color: '#d0a878' }, { y: 0.95, r: 1.05, color: '#c49a6e' }, { y: 1.05, r: 1.18, color: LIME }], 12, { cap: false });
  b.lathe(0, 0, [{ y: 0.72, r: 0.95, color: '#1d5a72' }, { y: 0.74, r: 0.5, color: '#58c4d8', glow: 0.5 }], 12);
  for (let i = 0; i < 12; i++) b.quad(at(1.18, (i / 12) * TAU, 1.05), at(1.18, ((i + 1) / 12) * TAU, 1.05), at(0.9, ((i + 1) / 12) * TAU, 1.05), at(0.9, (i / 12) * TAU, 1.05), i % 3 ? LIME : TEAL);
  for (const s of [-1, 1]) b.quad([s * 1.35, 0, 0.12], [s * 1.35, 0, -0.12], [s * 0.2, 3.6, -0.1], [s * 0.2, 3.6, 0.1], WOOD);
  b.box(0, 3.4, 0, 0.7, 0.2, 0.3, DARK);
  jar(b, 1.75, 0, 0.8, 1);
  jar(b, 2.1, 0, 0.0, 0.75, '#b5623f');
  jar(b, -1.7, 0, -0.7, 0.9, '#d9925e');
}
export function bucket() {
  return [{ at: [0, 1.0, 0], glide: [[0, 1.5, 0], 0.5], light: [0.5, 0.8, 1], make: () => {
    const b = new Builder();
    b.box(0, 0.7, 0, 0.05, 3.2, 0.05, '#8a6a48');
    b.lathe(0, 0, [{ y: 0, r: 0.24, color: '#7d5a3c' }, { y: 0.45, r: 0.34, color: '#a87c50' }, { y: 0.46, r: 0.26, color: '#7fd0e6', glow: 0.5 }], 8);
    return b.build();
  } }];
}

// --- Le marché, sur le port

const HEAPS = ['#e2a02c', '#c8443a', '#6f8f3a', '#8c3f5c', '#f0c463', '#b5623f'];
export function bazaar(b) {
  for (const [x, z, turn, stripe] of [[-3.0, -2.2, 0.15, '#c8443a'], [0.1, -3.5, 0, TEAL], [3.1, -2.1, -0.15, BRASS]]) {
    b.place([x, 0.95, z], turn, () => {
      for (const s of [-1, 1]) for (const q of [-1, 1]) b.pole(s * 1.05, 0, q * 0.62, q > 0 ? 1.75 : 2.2, 0.05, WOOD);
      b.box(0, 0, 0.1, 2.0, 0.75, 1.0, '#a87c50', { topColor: '#c9a06a' });
      for (let i = 0; i < 6; i++) {
        const [p, q] = [-1.2 + i * 0.4, -0.8 + i * 0.4];
        b.quad([p, 1.68, 1.05], [q, 1.68, 1.05], [q, 2.25, -0.75], [p, 2.25, -0.75], i % 2 ? CREAM : stripe);
        b.quad([p, 1.45, 1.05], [q, 1.45, 1.05], [q, 1.68, 1.05], [p, 1.68, 1.05], i % 2 ? shade(CREAM, 0.9) : shade(stripe, 0.85));
      }
      // Les épices, en pains de sucre
      for (let i = 0; i < 4; i++) b.lathe(-0.72 + i * 0.48, 0.2, [{ y: 0.75, r: 0.22, color: HEAPS[(i + Math.round(x) + 6) % 6] }, { y: 1.2, r: 0.02, color: shade(HEAPS[(i + Math.round(x) + 6) % 6], 1.15) }], 7);
      b.box(0, 1.5, 0.95, 0.24, 0.32, 0.24, WARM, { glow: 1 });
    });
  }
  for (const [x, z, c] of [[-1.3, -4.4, '#8c3f5c'], [1.7, -4.5, TEAL]]) b.lathe(x, z, [{ y: 0.95, r: 0.42, color: c }, { y: 1.3, r: 0.46, color: shade(c, 1.1) }, { y: 1.45, r: 0.2, color: shade(c, 1.2) }], 9);
}

// --- La noria

export function noriaBase(b) {
  for (const s of [-1, 1]) {
    b.box(0, 0, s * 0.72, 2.6, 0.5, 0.4, '#b48a64');
    b.quad([-1.15, 0.5, s * 0.72], [-0.75, 0.5, s * 0.72], [0.16, 3.1, s * 0.6], [-0.16, 3.1, s * 0.6], WOOD);
    b.quad([1.15, 0.5, s * 0.72], [0.75, 0.5, s * 0.72], [-0.16, 3.1, s * 0.6], [0.16, 3.1, s * 0.6], shade(WOOD, 0.85));
  }
  b.box(0, 0.12, 0, 2.7, 0.12, 1.05, '#2f7f9a', { topColor: '#58c4d8', glow: 0.25 });
  // La rigole de brique qui descend vers les palmiers
  b.box(1.9, 0, 0.72, 1.4, 1.5, 0.5, '#c8794e', { topColor: '#58c4d8' });
}
export function noriaWheel() {
  return [{ at: [0, 3.0, 0], spin: ['z', -0.32], make: () => {
    const b = new Builder();
    const n = 16;
    const p = (i, r, z) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, z];
    for (let i = 0; i < n; i++) {
      for (const z of [-0.42, 0.42]) {
        b.quad(p(i, 2.55, z), p(i + 1, 2.55, z), p(i + 1, 2.32, z), p(i, 2.32, z), i % 2 ? '#b0743f' : '#c98a52');
        if (i % 2) b.quad(p(i - 0.7, 0.3, z), p(i + 0.7, 0.3, z), p(i + 0.09, 2.35, z), p(i - 0.09, 2.35, z), WOOD);
      }
      // Les godets
      if (i % 2 === 0) b.place(p(i, 2.5, 0), 0, () => b.box(0, -0.2, 0, 0.42, 0.4, 0.8, i % 4 ? CLAY : '#d9925e', { top: 0.8, topColor: '#7fd0e6' }));
    }
    b.box(0, -0.2, 0, 0.4, 0.4, 1.4, BRASS);
    return b.build();
  } }];
}

// --- Le hammam

export function hammam(b) {
  b.box(0, 0, 0, 3.6, 1.9, 2.8, LIME, { topColor: '#e0c498' });
  b.box(0, 1.8, 0, 3.75, 0.2, 2.95, TEAL);
  cupola(b, 0.35, 1.95, 0, 1.2, '#e8cfa4');
  cupola(b, -1.25, 1.95, 0.75, 0.48, TEAL);
  cupola(b, -1.25, 1.95, -0.75, 0.48, TEAL);
  // Les petits verres de la coupole laissent passer la lampe
  for (let i = 0; i < 11; i++) {
    const [a, k] = [i * 2.4, 0.35 + (i % 3) * 0.22];
    b.box(0.35 + Math.cos(a) * k * 1.12, 1.95 + 1.24 * Math.sqrt(1 - k * k * 0.9) - 0.04, Math.sin(a) * k * 1.12, 0.17, 0.12, 0.17, ['#ffd98c', '#8fe0ff', '#ff9a7a'][i % 3], { glow: 1 });
  }
  for (const s of [-1, 1]) for (const x of [-1.1, 1.1]) {
    b.box(x, 0.65, s * 1.41, 0.42, 0.7, 0.06, WARM, { glow: 1 });
    b.box(x, 1.33, s * 1.41, 0.24, 0.16, 0.06, WARM, { glow: 1 });
  }
  for (const s of [-1, 1]) {
    b.box(0, 0, s * 1.42, 1.0, 1.5, 0.08, TEAL);
    b.box(0, 0, s * 1.46, 0.66, 1.2, 0.06, '#7d4a2c');
  }
  // Des serviettes qui sèchent
  for (const [i, c] of ['#c8443a', CREAM, '#f2c14e'].entries()) b.quad([1.95, 1.5, -0.9 + i * 0.65], [1.95, 1.5, -0.4 + i * 0.65], [2.05, 0.8, -0.38 + i * 0.65], [2.05, 0.8, -0.92 + i * 0.65], c);
  b.pole(-1.5, 1.9, -0.05, 1.5, 0.16, CLAY);
}

// --- Le grand sablier

export function hourglass(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.5, color: '#b48a64' }, { y: 0.4, r: 1.35, color: LIME }], 12);
  for (const y of [0.4, 4.5]) b.lathe(0, 0, [{ y, r: 1.22, color: '#b8862e' }, { y: y + 0.26, r: 1.22, color: BRASS }], 12);
  for (let i = 0; i < 4; i++) b.pole(...at(1.05, (i / 4) * TAU + 0.78, 0.6), 3.95, 0.08, BRASS);
  const glass = '#cfeef2';
  // Le verre en deux ampoules, le sable qui reste, celui qui est passé
  b.lathe(0, 0, [{ y: 1.0, r: 0.78, color: '#ffc45e', glow: 0.7 }, { y: 1.7, r: 0.1, color: '#ffe09a', glow: 0.7 }], 10);
  b.lathe(0, 0, [{ y: 2.6, r: 0.08, color: '#ffc45e', glow: 0.8 }, { y: 3.35, r: 0.62, color: '#ffc45e', glow: 0.7 }, { y: 3.38, r: 0.3, color: '#ffe09a', glow: 0.7 }], 10);
  b.box(0, 1.6, 0, 0.06, 1.05, 0.06, '#ffe09a', { glow: 1 });
  for (let i = 0; i < 10; i += 2) {
    const [p, q] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
    const cut = [[0.75, 0.66], [0.98, 1.2], [0.7, 1.95], [0.13, 2.5], [0.7, 3.15], [0.95, 3.85], [0.75, 4.5]];
    for (let k = 0; k + 1 < cut.length; k++) b.quad(at(cut[k][0], p, cut[k][1]), at(cut[k][0], q, cut[k][1]), at(cut[k + 1][0], q, cut[k + 1][1]), at(cut[k + 1][0], p, cut[k + 1][1]), glass, 0.22);
  }
  b.box(0, 4.76, 0, 0.3, 0.3, 0.3, BRASS, { glow: 0.5 });
}

// --- L'atelier de tapis

const RUGS = [['#c8443a', '#f2c14e', '#2f8f94'], ['#2f5f8c', '#f3ead6', '#c8443a'], ['#8c3f5c', '#f2c14e', '#f3ead6']];
function rug(b, long, wide, [ground, line, heart], y = 0) {
  const flat = (x0, x1, z0, z1, c, up = 0) => b.quad([x0, y + up, z0], [x1, y + up, z0], [x1, y + up, z1], [x0, y + up, z1], c, 0.18);
  flat(-long, long, -wide, wide, ground);
  flat(-long * 0.86, long * 0.86, -wide * 0.78, wide * 0.78, line, 0.02);
  flat(-long * 0.8, long * 0.8, -wide * 0.68, wide * 0.68, ground, 0.04);
  for (const x of [-0.45, 0, 0.45]) b.quad([(x - 0.18) * long, y + 0.06, 0], [x * long, y + 0.06, -wide * 0.46], [(x + 0.18) * long, y + 0.06, 0], [x * long, y + 0.06, wide * 0.46], x ? line : heart, 0.18);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.tri([s * long, y, -wide + (i / 7) * 2 * wide], [s * long, y, -wide + ((i + 0.6) / 7) * 2 * wide], [s * (long + 0.24), y - 0.03, -wide + ((i + 0.3) / 7) * 2 * wide], CREAM);
}
export function loom(b) {
  b.box(-0.9, 0, -0.5, 2.0, 1.9, 1.9, LIME, { topColor: '#e0c498' });
  b.box(-0.9, 1.85, -0.5, 2.15, 0.16, 2.05, '#c8603a');
  for (const x of [-1.4, -0.4]) b.box(x, 0.8, 0.47, 0.42, 0.65, 0.06, WARM, { glow: 1 });
  b.box(-0.9, 0.8, -1.47, 0.6, 0.65, 0.06, WARM, { glow: 1 });
  // Le métier, avec un tapis à moitié tissé
  for (const s of [-1, 1]) b.box(1.35 + s * 0.8, 0, 0.6, 0.14, 2.4, 0.14, WOOD);
  for (const y of [0.35, 2.3]) b.box(1.35, y, 0.6, 1.8, 0.14, 0.14, DARK);
  for (let i = 0; i < 9; i++) b.box(0.7 + i * 0.16, 0.45, 0.6, 0.03, 1.9, 0.03, CREAM);
  for (let i = 0; i < 5; i++) b.box(1.35, 0.5 + i * 0.2, 0.62, 1.35, 0.19, 0.06, ['#c8443a', '#f2c14e', '#2f8f94', '#f2c14e', '#c8443a'][i]);
  // Trois rouleaux contre le mur
  for (const [i, c] of ['#8c3f5c', '#2f5f8c', '#e2a02c'].entries()) b.pole(0.35 + i * 0.32, 0, -1.0 - i * 0.12, 1.5 - i * 0.2, 0.16, c);
}
export function carpets() {
  return [
    { at: [0.4, 4.2, 0.2], swing: ['x', 0.12, 1.3], glide: [[0.5, 0.9, 0.3], 0.45], light: [1, 0.72, 0.4], make: () => {
      const b = new Builder();
      rug(b, 1.5, 0.85, RUGS[0]);
      // Une théière, deux verres : quelqu'un vient de descendre
      b.lathe(0.2, 0.1, [{ y: 0.06, r: 0.16, color: BRASS }, { y: 0.25, r: 0.22, color: BRASS }, { y: 0.42, r: 0.06, color: BRASS }], 7);
      for (const x of [-0.25, 0.6]) b.box(x, 0.06, 0.2, 0.09, 0.14, 0.09, '#8fe0b0', { glow: 0.5 });
      return b.build();
    } },
    { at: [-0.9, 3.0, -0.6], swing: ['z', 0.1, 1.7], make: () => {
      const b = new Builder();
      rug(b, 0.95, 0.55, RUGS[1]);
      return b.build();
    } },
  ];
}
