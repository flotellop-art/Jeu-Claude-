// Noël au phare, du 18 décembre au 2 janvier : guirlande, sapin, neige, et un traîneau qui passe.
import { Builder, TAU } from './models.js';

export const isNoel = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 18) || (d.getMonth() === 0 && d.getDate() <= 2);
export const isEve = (d = new Date()) => d.getMonth() === 11 && d.getDate() === 24;

const BULBS = ['#ff6a4d', '#ffd15c', '#7fe0a0', '#7fc8ff', '#ff9ad0'];
const LIGHTS = [[1, 0.36, 0.25], [1, 0.78, 0.32], [0.42, 0.9, 0.55], [0.42, 0.74, 1], [1, 0.55, 0.8]];
export const TREE = [-2.5, 3.0, 5.7];

// Rayon de la tour à la hauteur y, comme dans `island`.
const tower = (y) => 2.55 - Math.pow(Math.max(0, (y - 2.9) / 14.5), 0.8);

// Ampoules de la guirlande et du sapin : [{ at, color }].
export function bulbs() {
  const list = [];
  for (let i = 0; i < 50; i++) {
    const t = i / 49;
    const y = 4.6 + t * 11.6;
    const a = t * TAU * 4.3 + 0.6;
    const r = tower(y) + 0.16;
    list.push({ at: [Math.cos(a) * r, y - Math.abs(Math.sin(i * 1.05)) * 0.3, Math.sin(a) * r], color: i % 5 });
  }
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const a = t * TAU * 3 + 0.4;
    const r = 1.42 * (1 - t) + 0.12;
    list.push({ at: [TREE[0] + Math.cos(a) * r, TREE[1] + 0.95 + t * 3.1, TREE[2] + Math.sin(a) * r], color: (i * 2) % 5 });
  }
  return list;
}
export const lightOf = (b) => LIGHTS[b.color];

export const bulb = (b, { at: [x, y, z], color }) => b.box(x, y - 0.1, z, 0.2, 0.24, 0.2, BULBS[color], { glow: 1 });
export function garland(b) {
  for (const o of bulbs()) bulb(b, o);
  // Couronne sur la porte
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    b.box(Math.cos(a) * 0.36, 4.55 + Math.sin(a) * 0.36, 2.86, 0.24, 0.2, 0.16, i % 2 ? '#3f8a55' : '#2f6f47');
  }
  b.box(0, 4.1, 2.96, 0.3, 0.2, 0.1, '#d6433a');
  tree(b);
}
// Le grand sapin, son étoile et ses paquets.
export function tree(b) {
  const [x, y, z] = TREE;
  b.pole(x, y - 0.4, z, 1.2, 0.17, '#5a4636');
  for (let i = 0; i < 4; i++) {
    const r = 1.5 - i * 0.32;
    b.lathe(x, z, [{ y: y + 0.55 + i * 0.85, r, color: '#2f6b4c' }, { y: y + 1.0 + i * 0.85, r: r * 0.6, color: i % 2 ? '#3f8a5c' : '#378055' }, { y: y + 1.75 + i * 0.85, r: 0.06, color: '#4b9a68' }], 9, { turn: i * 0.5 });
  }
  for (const turn of [0, Math.PI / 2]) b.place([x, y + 4.75, z], turn, () => {
    for (let i = 0; i < 5; i++) {
      const p = (k, r) => [Math.cos(k) * r, Math.sin(k) * r, 0];
      const a = (i / 5) * TAU + Math.PI / 2;
      b.tri(p(a, 0.55), p(a + 0.63, 0.2), p(a - 0.63, 0.2), '#ffe08a', 1);
      b.tri(p(a + 0.63, 0.2), p(a - 0.63, 0.2), [0, 0, 0], '#ffe08a', 1);
    }
  });
  for (const [dx, dz, s, c, k] of [[1.0, 0.9, 0.5, '#d6433a', '#ffe08a'], [0.2, 1.35, 0.42, '#3f7f9a', CREAM], [-0.9, 1.05, 0.56, '#e6b64e', '#d6433a']]) parcel(b, x + dx, y, z + dz, s, c, k);
}

const CREAM = '#f3ead6';
function parcel(b, x, y, z, s, color, ribbon) {
  b.box(x, y, z, s, s * 0.8, s, color);
  b.box(x, y, z, s * 1.04, s * 0.83, s * 0.22, ribbon);
  b.box(x, y, z, s * 0.22, s * 0.83, s * 1.04, ribbon);
  for (const k of [-1, 1]) b.box(x + k * s * 0.18, y + s * 0.8, z, s * 0.26, s * 0.2, s * 0.14, ribbon, { shift: k * s * 0.08 });
}

export function giftModel(i) {
  const b = new Builder();
  parcel(b, 0, -0.8, 0, 2, ['#d6433a', '#2f8f86', '#e6a13a'][i % 3], ['#fff3d9', '#ffd15c', '#8d3b2c'][i % 3]);
  return b.build();
}

// Le traîneau, son sac et son cocher, le nez vers x.
export function sleigh(b) {
  const [red, gold] = ['#c93a30', '#e6b64e'];
  // Caisse et patins
  b.box(-3.2, 0.5, 0, 2.9, 0.7, 1.7, red, { top: 1.08 });
  b.box(-4.6, 1.1, 0, 0.35, 1.3, 1.8, red, { shift: -0.2 });
  b.box(-1.85, 1.1, 0, 0.3, 0.7, 1.7, red, { shift: 0.35 });
  for (const s of [-1, 1]) {
    b.box(-3.2, 0, s * 0.85, 4.0, 0.14, 0.16, gold);
    b.box(-1.15, 0.05, s * 0.85, 0.16, 0.6, 0.16, gold, { shift: 0.3 });
    for (const x of [-4.2, -2.4]) b.box(x, 0.1, s * 0.8, 0.13, 0.5, 0.13, gold);
    b.box(-3.2, 1.2, s * 0.92, 3.1, 0.14, 0.12, gold, { glow: 0.3 });
  }
  // Le dossier, vu de derrière : un liseré et une étoile dorés
  for (const s of [-1, 1]) b.box(-4.85, 1.1, s * 0.86, 0.12, 1.34, 0.12, gold, { glow: 0.3, shift: -0.2 });
  b.box(-5.03, 2.36, 0, 0.14, 0.14, 1.84, gold, { glow: 0.3 });
  for (let i = 0; i < 5; i++) {
    const p = (k, r) => [-4.86 - 0.12 * (0.7 + Math.sin(k) * r), 1.75 + Math.sin(k) * r, Math.cos(k) * r];
    const a = (i / 5) * TAU + Math.PI / 2;
    b.tri(p(a, 0.42), p(a + 0.63, 0.17), p(a - 0.63, 0.17), '#ffe08a', 0.8);
    b.tri(p(a - 0.63, 0.17), p(a + 0.63, 0.17), p(a, 0), '#ffe08a', 0.8);
  }
  // Le sac et les paquets
  b.lathe(-3.9, 0, [{ y: 1.1, r: 0.8, color: '#8a5f36' }, { y: 1.9, r: 0.85, color: '#9c7250' }, { y: 2.6, r: 0.3, color: '#8a5f36' }], 7);
  parcel(b, -3.2, 1.2, 0.5, 0.6, '#3f7f9a', CREAM);
  parcel(b, -3.3, 1.2, -0.5, 0.55, '#e6b64e', '#d6433a');
  // Le cocher
  b.box(-2.45, 1.2, 0, 0.75, 1.0, 0.95, red, { top: 0.8 });
  b.box(-2.4, 2.15, 0, 0.5, 0.5, 0.5, '#f2c9a2');
  b.box(-2.15, 1.85, 0, 0.3, 0.5, 0.52, '#ffffff');
  b.box(-2.42, 2.6, 0, 0.62, 0.16, 0.62, '#ffffff');
  b.box(-2.45, 2.75, 0, 0.5, 0.55, 0.5, red, { top: 0.2, shift: -0.25 });
}

// Un renne à (x, z), le nez vers x. `nose` : son nez brille. `stride` : l'élan de ses pattes, vers l'avant s'il est positif.
export function reindeer(b, x, z, { nose = false, stride = -0.3, strap = '#c93a30', coat = '#a9764c', back = '#8a5c3a', muzzle = '#b98a5f', horn = '#6b4630' } = {}) {
  b.box(x, 0.95, z, 1.7, 0.75, 0.7, coat, { topColor: back });
  b.box(x + 0.85, 1.4, z, 0.45, 0.95, 0.42, coat, { shift: 0.28 });
  b.box(x + 1.45, 2.05, z, 0.75, 0.42, 0.42, muzzle);
  b.box(x + 1.86, 2.12, z, 0.2, 0.2, 0.2, nose ? '#ff4a36' : '#3a2a20', { glow: nose ? 1 : 0 });
  b.box(x - 0.9, 1.45, z, 0.25, 0.3, 0.2, '#f3ead6');
  for (const s of [-1, 1]) {
    b.box(x + 1.15, 2.45, z + s * 0.2, 0.09, 0.8, 0.09, horn, { shift: -0.2 });
    b.box(x + 1.0, 2.85, z + s * 0.34, 0.09, 0.5, 0.09, horn, { shift: 0.25 });
    for (const end of [-1, 1]) b.box(x + end * (0.7 + stride), 0.35, z + s * 0.22, 0.16, 0.65, 0.16, back, { shift: -end * stride });
  }
  b.box(x + 0.62, 1.15, z, 0.14, 0.6, 0.78, strap);
}

// Celui qui passe certaines nuits : deux rennes devant, pour ce qu'il en reste.
export function sleighModel() {
  const b = new Builder();
  sleigh(b);
  reindeer(b, 1.0, 0.35);
  reindeer(b, 3.6, -0.35, { nose: true });
  for (const s of [-1, 1]) b.quad([-1.7, 1.3, s * 0.5], [3.9, 1.5, s * 0.5 - 0.35], [3.9, 1.58, s * 0.5 - 0.35], [-1.7, 1.38, s * 0.5], '#6b4630');
  return b.build();
}
