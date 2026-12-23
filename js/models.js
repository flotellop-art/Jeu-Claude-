// Tous les modèles du jeu, construits triangle par triangle. Aucun fichier 3D.
// Repère : x vers l'avant, y vers le haut, z vers la droite.
import { BufferGeometry, BufferAttribute, Color } from '../vendor/three.min.js';
import { makeRng } from './rng.js';

const TAU = Math.PI * 2;
const cache = new Map();
const rgb = (c) => {
  if (Array.isArray(c)) return c;
  if (!cache.has(c)) {
    const n = parseInt(c.slice(1), 16);
    cache.set(c, [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
  }
  return cache.get(c);
};
const shade = (c, k) => rgb(c).map((v) => Math.min(1, v * k));

export class Builder {
  constructor() {
    this.pos = [];
    this.col = [];
    this.glo = [];
    this.ben = [];
    this.at = [0, 0, 0];
    this.rot = 0;
    this.scale = 1;
    this.glow = 0;
    this.bend = [0, 0];
  }
  // Décale, tourne et met à l'échelle tout ce qui est ajouté dans fn.
  place(at, rot, fn, scale = 1) {
    const old = [this.at, this.rot, this.scale];
    const [x, y, z] = this.move(at);
    [this.at, this.rot, this.scale] = [[x, y, z], this.rot + rot, this.scale * scale];
    fn();
    [this.at, this.rot, this.scale] = old;
    return this;
  }
  move([x, y, z]) {
    const c = Math.cos(this.rot);
    const s = Math.sin(this.rot);
    const k = this.scale;
    return [this.at[0] + (x * c - z * s) * k, this.at[1] + y * k, this.at[2] + (x * s + z * c) * k];
  }
  tri(a, b, c, color, glow = this.glow, bends = null) {
    const col = rgb(color);
    [a, b, c].forEach((p, i) => {
      this.pos.push(...this.move(p));
      this.col.push(...col);
      this.glo.push(glow);
      this.ben.push(...(bends ? bends[i] : this.bend));
    });
  }
  quad(a, b, c, d, color, glow) {
    this.tri(a, b, c, color, glow);
    this.tri(a, c, d, color, glow);
  }
  box(x, y, z, w, h, d, color, { top = 1, topColor = color, glow, shift = 0 } = {}) {
    const w2 = w / 2;
    const d2 = d / 2;
    const b = [[x - w2, y, z - d2], [x + w2, y, z - d2], [x + w2, y, z + d2], [x - w2, y, z + d2]];
    const t = b.map(([px, , pz]) => [x + (px - x) * top + shift, y + h, z + (pz - z) * top]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad(b[i], b[j], t[j], t[i], i % 2 ? shade(color, 0.93) : color, glow);
    }
    this.quad(t[0], t[1], t[2], t[3], topColor, glow);
  }
  // Solide de révolution : sections [{ y, r, color }], avec bruit facultatif.
  lathe(x, z, sections, seg, { noise = 0, rand = null, cap = true, squash = 1, turn = 0 } = {}) {
    const rings = sections.map(({ y, r }) => Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * TAU + turn;
      const k = rand ? 1 + (rand() - 0.5) * 2 * noise : 1;
      const ny = rand ? (rand() - 0.5) * noise * r * 0.7 : 0;
      return [x + Math.cos(a) * r * k, y + ny, z + Math.sin(a) * r * k * squash];
    }));
    for (let k = 0; k < rings.length - 1; k++) {
      const color = sections[k].color;
      const glow = sections[k].glow;
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        const c = rand ? shade(color, 0.9 + rand() * 0.2) : color;
        this.tri(rings[k][i], rings[k][j], rings[k + 1][j], c, glow);
        this.tri(rings[k][i], rings[k + 1][j], rings[k + 1][i], c, glow);
      }
    }
    if (cap) {
      const last = rings[rings.length - 1];
      const end = sections[sections.length - 1];
      const mid = [x, last.reduce((s, p) => s + p[1], 0) / seg, z];
      for (let i = 0; i < seg; i++) this.tri(last[i], last[(i + 1) % seg], mid, end.color, end.glow);
    }
  }
  // Coque : largeur par station, de la poupe (0) à la proue (1).
  hull(len, beam, low, deck, { side, stripe, bottom, floor, bow = 0.9, sheer = 0.5, rail = 0 }) {
    const n = 8;
    const at = (t) => {
      const x = (t - 0.5) * len;
      const w = (beam / 2) * (t < 0.5 ? 0.78 + 0.44 * t : Math.pow(Math.max(0, 1 - Math.pow((t - 0.5) * 2, 2.4)), bow));
      const y = deck + sheer * Math.pow(Math.abs(t - 0.42) * 1.6, 2);
      return { x, w, y };
    };
    for (let i = 0; i < n; i++) {
      const p = at(i / n);
      const q = at((i + 1) / n);
      for (const s of [-1, 1]) {
        const lv = (o, k) => [o.x + (k === 0 ? (o.x > 0 ? -0.06 * len * (o.x / len) * 2 : 0) : 0), k === 0 ? low : k === 1 ? 0.18 * deck : k === 2 ? o.y * 0.72 : o.y + rail, s * o.w * [0.45, 0.9, 0.98, 1][k]];
        [bottom ?? side, side, stripe ?? side].forEach((color, k) => this.quad(lv(p, k), lv(q, k), lv(q, k + 1), lv(p, k + 1), color));
      }
      this.quad([p.x, p.y, -p.w], [q.x, q.y, -q.w], [q.x, q.y, q.w], [p.x, p.y, p.w], floor);
    }
    const s0 = at(0);
    this.quad([s0.x, low, -s0.w * 0.45], [s0.x, low, s0.w * 0.45], [s0.x, s0.y + rail, s0.w], [s0.x, s0.y + rail, -s0.w], stripe ?? side);
  }
  pole(x, y, z, h, r, color, glow) {
    this.box(x, y, z, r * 2, h, r * 2, color, { glow });
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('glow', new BufferAttribute(new Float32Array(this.glo), 1));
    g.setAttribute('bend', new BufferAttribute(new Float32Array(this.ben), 2));
    g.computeBoundingSphere();
    g.boundingSphere.radius += 6;
    return g;
  }
}

// --- L'île et le phare -------------------------------------------------------

const STONE = '#8f8a86';
const CREAM = '#f3ead6';
const RED = '#d6433a';
const WARM = '#ffd58a';

export function island() {
  const b = new Builder();
  const rand = makeRng(7);
  // Socle rocheux
  b.lathe(0, 0, [
    { y: -2.2, r: 12.2, color: '#4d4a50' },
    { y: 0.5, r: 10.6, color: '#6d6867' },
    { y: 1.9, r: 9.4, color: '#857d76' },
    { y: 3.0, r: 7.6, color: '#6f8a58' },
    { y: 3.35, r: 4.5, color: '#7d9a60' },
  ], 18, { noise: 0.09, rand });
  for (const [a, d, r] of [[0.4, 9.3, 1.9], [2.4, 9.8, 2.3], [3.3, 9.5, 1.6], [4.2, 9.9, 2.4], [5.3, 9.4, 2.0], [5.9, 10.2, 1.4]]) {
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: -1.5, r: r * 1.15, color: '#55525a' },
      { y: 0.8, r, color: '#736d6e' },
      { y: 2.0, r: r * 0.5, color: '#8d857f' },
    ], 7, { noise: 0.2, rand, turn: a });
  }
  // Buissons
  for (let i = 0; i < 9; i++) {
    const a = rand.range(2.6, 6.2);
    const d = rand.range(4.2, 7);
    const r = rand.range(0.45, 0.9);
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [{ y: 2.7, r, color: '#4f7350' }, { y: 3.3 + r * 0.5, r: r * 0.85, color: '#5f8757' }, { y: 3.4 + r, r: r * 0.25, color: '#76a063' }], 6, { noise: 0.15, rand });
  }
  // Maison du gardien
  b.place([-5.1, 2.8, 2.2], 0.32, () => {
    b.box(0, 0, 0, 4.4, 2.1, 3.0, CREAM);
    const roof = '#4b5a72';
    b.quad([-2.5, 2.0, -1.8], [2.5, 2.0, -1.8], [2.5, 3.6, 0], [-2.5, 3.6, 0], roof);
    b.quad([2.5, 2.0, 1.8], [-2.5, 2.0, 1.8], [-2.5, 3.6, 0], [2.5, 3.6, 0], shade(roof, 1.18));
    for (const s of [-1, 1]) b.tri([s * 2.2, 2.0, -1.5], [s * 2.2, 2.0, 1.5], [s * 2.2, 3.5, 0], CREAM);
    b.box(1.3, 2.6, -0.5, 0.6, 1.6, 0.6, '#a5564a');
    for (const x of [-1.35, 1.35]) b.box(x, 0.75, 1.52, 0.7, 0.8, 0.06, WARM, { glow: 1 });
    b.box(0, 0, 1.52, 0.75, 1.4, 0.06, '#3f6f7a');
  });
  // Tour
  const y0 = 2.9;
  const h = 14.5;
  const bands = 6;
  const R = (t) => 2.55 - 1.0 * Math.pow(t, 0.8);
  b.lathe(0, 0, [{ y: y0 - 0.6, r: 3.3, color: STONE }, { y: y0 + 0.5, r: 3.05, color: '#a8a199' }], 14);
  const rings = [];
  for (let i = 0; i <= bands; i++) rings.push({ y: y0 + 0.5 + ((h - 0.5) * i) / bands, r: R(i / bands), color: i % 2 ? CREAM : RED });
  b.lathe(0, 0, rings, 14);
  for (const [t, a] of [[0.2, 1.25], [0.45, 1.9], [0.7, 1.35]]) {
    const r = R(t) + 0.02;
    b.place([Math.cos(a) * r, y0 + h * t, Math.sin(a) * r], a, () => b.box(0, 0, 0, 0.12, 0.95, 0.5, WARM, { glow: 1 }));
  }
  b.place([0, y0 + 0.4, R(0) - 0.05], 0, () => {
    b.box(0, 0, 0, 1.15, 1.9, 0.3, '#3f6f7a');
    b.box(0, 1.9, 0.05, 1.5, 0.25, 0.5, CREAM);
  });
  // Galerie et lanterne
  const yg = y0 + h;
  b.lathe(0, 0, [{ y: yg - 0.5, r: 1.6, color: '#36424c' }, { y: yg, r: 2.55, color: '#46545f' }, { y: yg + 0.18, r: 2.55, color: '#5a6873' }], 14);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    b.pole(Math.cos(a) * 2.4, yg + 0.18, Math.sin(a) * 2.4, 0.85, 0.05, '#2f3a43');
  }
  b.lathe(0, 0, [{ y: yg + 0.95, r: 2.46, color: '#2f3a43' }, { y: yg + 1.05, r: 2.46, color: '#2f3a43' }], 14, { cap: false });
  b.lathe(0, 0, [{ y: yg + 0.18, r: 1.35, color: '#36424c' }, { y: yg + 0.7, r: 1.35, color: '#fff0c4', glow: 1 }, { y: yg + 2.5, r: 1.35, color: '#36424c' }], 10);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    b.pole(Math.cos(a) * 1.4, yg + 0.6, Math.sin(a) * 1.4, 2.0, 0.07, '#2f3a43');
  }
  b.lathe(0, 0, [{ y: yg + 2.45, r: 1.85, color: '#8d2f2c' }, { y: yg + 2.7, r: 1.75, color: RED }, { y: yg + 3.6, r: 0.85, color: '#c23a33' }, { y: yg + 4.0, r: 0.2, color: CREAM }, { y: yg + 5.0, r: 0.08, color: CREAM }], 12);
  // Port : deux jetées au sud
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 9.2 + i * 1.75;
      const x = s * (6.6 - i * 0.12);
      b.box(x, -1.5, z, 2.0, 2.75 + (i % 2) * 0.12, 1.85, i % 2 ? '#8b8580' : '#979089', { topColor: '#a9a29a' });
    }
    b.lathe(s * 6.0, 19.2, [{ y: -1.5, r: 1.7, color: '#8b8580' }, { y: 1.4, r: 1.6, color: '#a39c94' }], 9);
    const c = s < 0 ? '#ff5a4a' : '#57e08a';
    b.lathe(s * 6.0, 19.2, [{ y: 1.4, r: 0.62, color: CREAM }, { y: 3.4, r: 0.42, color: c, glow: 1 }, { y: 4.1, r: 0.4, color: s < 0 ? RED : '#2e8a58' }, { y: 4.5, r: 0.1, color: '#2f3a43' }], 7);
  }
  // Quai de bois et cabane
  b.box(0, 0.6, 9.6, 7.6, 0.35, 2.2, '#9a7048', { topColor: '#b98a5b' });
  for (const x of [-3.4, -1.1, 1.1, 3.4]) b.pole(x, -1.5, 10.5, 2.7, 0.16, '#6f4e33');
  b.place([3.4, 2.0, 7.3], -0.15, () => {
    b.box(0, 0, 0, 2.0, 1.5, 1.6, '#4d8790');
    b.quad([-1.2, 1.45, -1], [1.2, 1.45, -1], [1.2, 2.4, 0], [-1.2, 2.4, 0], '#cf6a4a');
    b.quad([1.2, 1.45, 1], [-1.2, 1.45, 1], [-1.2, 2.4, 0], [1.2, 2.4, 0], '#e07c58');
    b.box(0, 0.4, 0.81, 0.6, 0.6, 0.05, WARM, { glow: 1 });
  });
  return b.build();
}

export function reef(r, shape, buoy) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const tone = rand.pick(['#6a6a78', '#6f6670', '#5f6b74']);
  const stones = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * TAU + rand() * 0.8;
    const d = i === 0 ? 0 : r * rand.range(0.38, 0.62);
    const s = i === 0 ? r * 0.72 : r * rand.range(0.32, 0.5);
    const h = i === 0 ? r * rand.range(0.95, 1.35) : s * rand.range(0.9, 1.7);
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: -2.5, r: s * 1.3, color: '#3b4348' },
      { y: 0.35, r: s * 1.08, color: '#4a5f55' },
      { y: h * 0.42, r: s * 0.82, color: tone },
      { y: h * 0.8, r: s * 0.46, color: shade(tone, 1.25) },
      { y: h, r: s * 0.12, color: shade(tone, 1.45) },
    ], 6 + Math.floor(rand() * 2), { noise: 0.17, rand, turn: rand() * 2 });
  }
  if (buoy) {
    b.place([r * 1.15, 0, r * 0.55], 0, () => {
      b.lathe(0, 0, [{ y: -0.7, r: 0.7, color: RED }, { y: 0.5, r: 0.85, color: CREAM }, { y: 0.9, r: 0.5, color: RED }, { y: 2.1, r: 0.22, color: '#ffe08a', glow: 1 }, { y: 2.7, r: 0.2, color: RED }], 8);
    });
  }
  return b.build();
}

// --- Navires -------------------------------------------------------------------

const lantern = (b, x, y, z, c = '#ffd98c', s = 0.34) => b.box(x, y, z, s, s * 1.2, s, c, { glow: 1 });

function barque() {
  const b = new Builder();
  b.hull(7.4, 3.1, -0.9, 0.85, { side: '#d8503f', stripe: CREAM, bottom: '#7a2f2b', floor: '#c39a6b', sheer: 0.8, rail: 0.28 });
  b.box(-0.9, 0.85, 0, 2.1, 1.75, 1.7, CREAM, { top: 0.92 });
  b.box(-0.9, 2.6, 0, 2.5, 0.22, 2.0, '#3f7f8c');
  b.box(0.17, 1.65, 0, 0.06, 0.6, 1.2, WARM, { glow: 1 });
  for (const s of [-1, 1]) b.box(-0.9, 1.65, s * 0.84, 1.1, 0.55, 0.06, WARM, { glow: 1 });
  b.pole(-1.4, 2.8, 0, 1.9, 0.07, '#6f4e33');
  lantern(b, -1.4, 4.6, 0, '#ffd98c', 0.42);
  b.box(1.6, 0.95, 0.35, 0.9, 0.45, 0.8, '#7f9aa0');
  b.box(-2.9, 0.95, -0.4, 0.7, 0.4, 1.0, '#e0a94f');
  return b.build();
}

function sail(b, pts, color, belly) {
  // Voile triangulaire bombée, visible des deux côtés.
  const [p, q, r] = pts;
  const mid = [(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3 + belly];
  b.tri(p, q, mid, color);
  b.tri(q, r, mid, shade(color, 0.94));
  b.tri(r, p, mid, shade(color, 0.88));
}

function voilier(ghost) {
  const b = new Builder();
  const w = ghost ? '#8fd8c0' : '#f4ecdc';
  const g = ghost ? 0.42 : 0;
  b.glow = g;
  b.hull(8.6, 2.7, -0.9, 0.75, { side: ghost ? '#4f9c8c' : '#2f6f86', stripe: ghost ? '#7fd0b8' : '#f4ecdc', bottom: ghost ? '#2b5f58' : '#1f4352', floor: ghost ? '#5fae9c' : '#c79f6e', sheer: 0.9, rail: 0.18 });
  b.pole(0.3, 0.8, 0, 8.4, 0.11, ghost ? '#a8e8d4' : '#7a5a3c');
  b.box(-1.5, 1.75, 0.0, 3.7, 0.14, 0.14, ghost ? '#a8e8d4' : '#7a5a3c');
  sail(b, [[0.15, 1.95, 0], [0.15, 8.9, 0], [-3.4, 1.95, 0.5]], w, 0.75);
  sail(b, [[0.5, 8.0, 0], [0.5, 1.7, 0.3], [4.1, 1.35, 0]], ghost ? w : '#e8604c', 0.6);
  if (ghost) {
    // Déchirures et feu vert
    b.tri([-1.4, 3.4, 0.6], [-0.5, 5.2, 0.6], [-1.9, 4.6, 0.7], '#153b36');
    b.tri([-0.6, 2.4, 0.6], [-0.2, 3.3, 0.6], [-1.0, 3.0, 0.7], '#153b36');
    lantern(b, -3.6, 1.4, 0, '#7dffc8', 0.5);
  } else {
    b.box(-1.8, 0.75, 0, 1.9, 0.55, 1.3, '#f4ecdc', { top: 0.85 });
    lantern(b, 0.3, 9.1, 0, '#ffd98c', 0.44);
    b.tri([0.3, 9.7, 0], [0.3, 9.2, 0], [-1.1, 9.4, 0.1], RED);
  }
  return b.build();
}

function cargo() {
  const b = new Builder();
  b.hull(12.4, 4.6, -1.2, 1.35, { side: '#2c4a63', stripe: '#355a77', bottom: '#9a3b32', floor: '#6f7f86', bow: 0.62, sheer: 0.8, rail: 0.3 });
  const colors = ['#e07b4a', '#3f93a3', '#d9b24c', '#a8485a', '#6fa06a', '#d8d0c0'];
  let k = 0;
  for (const x of [-1.7, 0.45, 2.6]) {
    for (const z of [-0.95, 0.95]) {
      const n = x > 2 ? 1 : 2;
      for (let y = 0; y < n; y++) b.box(x, 1.4 + y * 1.08, z, 2.0, 1.04, 1.72, colors[k++ % colors.length]);
    }
  }
  b.box(-4.4, 1.4, 0, 2.0, 2.9, 3.6, '#efe7d6', { top: 0.95 });
  b.box(-4.3, 4.3, 0, 1.7, 1.1, 4.1, '#efe7d6');
  b.box(-3.42, 4.55, 0, 0.06, 0.55, 3.6, WARM, { glow: 1 });
  b.box(-5.0, 5.4, 0, 0.9, 1.5, 1.1, '#d6433a');
  b.box(-5.0, 6.4, 0, 0.94, 0.4, 1.14, '#2f3a43');
  b.pole(4.9, 1.8, 0, 2.6, 0.1, '#2f3a43');
  lantern(b, 4.9, 4.3, 0, '#ffd98c', 0.5);
  return b.build();
}

function paquebot() {
  const b = new Builder();
  b.hull(15.2, 4.8, -1.3, 1.5, { side: '#1d2f42', stripe: '#f4ecdc', bottom: '#9a3b32', floor: '#c79f6e', bow: 0.75, sheer: 1.0, rail: 0.25 });
  const deck = (y, len, w, x) => {
    b.box(x, y, 0, len, 1.05, w, '#f6efe0', { topColor: '#d9cdb6' });
    for (const s of [-1, 1]) for (let i = 0; i < Math.floor(len / 0.95); i++) b.box(x - len / 2 + 0.6 + i * 0.95, y + 0.35, (s * w) / 2, 0.45, 0.4, 0.08, WARM, { glow: 1 });
  };
  deck(1.6, 10.2, 3.6, -0.9);
  deck(2.65, 8.4, 3.0, -1.0);
  deck(3.7, 5.6, 2.4, -0.6);
  for (const x of [-2.4, -0.2]) {
    b.lathe(x, 0, [{ y: 4.7, r: 0.72, color: RED }, { y: 6.3, r: 0.7, color: '#22303c' }, { y: 6.9, r: 0.7, color: '#22303c' }], 9);
  }
  b.pole(4.8, 2.0, 0, 4.0, 0.09, '#6f4e33');
  b.pole(-5.8, 2.0, 0, 3.0, 0.09, '#6f4e33');
  lantern(b, 4.8, 5.9, 0, '#ffd98c', 0.5);
  return b.build();
}

function canot() {
  // Des naufragés qui agitent un fanal.
  const b = new Builder();
  b.hull(4.4, 2.0, -0.5, 0.5, { side: '#e8893a', stripe: CREAM, bottom: '#a85a22', floor: '#c39a6b', sheer: 0.4, rail: 0.22 });
  [[-1.1, 0.35, '#3f7f8c'], [0, -0.35, '#c9473c'], [1.0, 0.2, '#d9b24c']].forEach(([x, z, c]) => {
    b.box(x, 0.5, z, 0.55, 0.85, 0.6, c);
    b.box(x, 1.35, z, 0.42, 0.42, 0.42, '#f0c8a4');
  });
  b.pole(1.0, 1.2, 0.62, 1.5, 0.06, '#6f4e33');
  lantern(b, 1.0, 2.6, 0.62, '#ffb070', 0.42);
  return b.build();
}

export function gullModel() {
  const b = new Builder();
  b.box(0, -0.1, 0, 1.2, 0.26, 0.3, '#ffffff', { top: 0.7 });
  b.box(0.68, -0.04, 0, 0.3, 0.14, 0.14, '#f2a03c');
  for (const s of [-1, 1]) {
    b.tri([0.35, 0, 0], [0.1, 0, s * 1.7], [-0.35, 0, 0], '#eef3f4', 0, [[0, 0], [1, 0], [0, 0]]);
    b.tri([0.1, 0, s * 1.2], [-0.15, 0, s * 2.3], [-0.2, 0, s * 1.1], '#8b98a0', 0, [[0.7, 0], [1.3, 0], [0.7, 0]]);
  }
  return b.build();
}

export const shipModels = { barque, canot, voilier: () => voilier(false), cargo, paquebot, fantome: () => voilier(true) };
export const LANTERN_AT = { canot: [1.0, 2.8], barque: [-1.4, 4.8], voilier: [0.3, 9.3], cargo: [4.9, 4.5], paquebot: [4.8, 6.1], fantome: [-3.6, 1.7] };

// --- Monstres --------------------------------------------------------------------

const INK = '#241a38';

export function shadeModel() {
  // Une raie d'ombre : corps plat, ailes ondulantes, deux yeux.
  const b = new Builder();
  const n = 9;
  const at = (i) => {
    const t = i / n;
    const x = 2.6 - t * 7.4;
    const w = 2.7 * Math.sin(Math.min(1, t * 1.45) * Math.PI) ** 0.8 * (1 - t * 0.25) + 0.12;
    return { x, w: i === 0 ? 0.35 : w, h: 1.15 * (1 - t) + 0.15, t };
  };
  for (let i = 0; i < n; i++) {
    const p = at(i);
    const q = at(i + 1);
    for (const s of [-1, 1]) {
      const bend = [[p.t * 1.2, 0], [q.t * 1.2, 0], [q.t * 1.2, 0], [p.t * 1.2, 0]];
      const v = [[p.x, p.h, 0], [q.x, q.h, 0], [q.x, 0.12, s * q.w], [p.x, 0.12, s * p.w]];
      b.tri(v[0], v[1], v[2], i % 2 ? INK : '#2f2348', 0, [bend[0], bend[1], bend[2]]);
      b.tri(v[0], v[2], v[3], i % 2 ? '#2f2348' : INK, 0, [bend[0], bend[2], bend[3]]);
    }
  }
  for (const s of [-1, 1]) b.box(1.7, 0.95, s * 0.62, 0.6, 0.42, 0.42, '#ff5d6c', { glow: 1 });
  return b.build();
}

export function tentacleModel(arms = 6) {
  const b = new Builder();
  const n = 9;
  const seg = 5;
  for (let k = 0; k < arms; k++) {
    const a0 = (k / arms) * TAU + 0.3;
    const len = 8.6 + (k % 2) * 1.8;
    const ring = (i) => {
      const t = i / n;
      const r = 0.82 * (1 - t) ** 0.8 + 0.1;
      return Array.from({ length: seg }, (_, j) => {
        const a = (j / seg) * TAU;
        return [Math.cos(a0) * 1.7 + Math.cos(a) * r, t * len - 1.5, Math.sin(a0) * 1.7 + Math.sin(a) * r];
      });
    };
    for (let i = 0; i < n; i++) {
      const p = ring(i);
      const q = ring(i + 1);
      const bp = [i / n, a0];
      const bq = [(i + 1) / n, a0];
      for (let j = 0; j < seg; j++) {
        const m = (j + 1) % seg;
        const c = j === 0 ? '#e58aa0' : i % 2 ? '#7a3558' : '#8d4166';
        b.tri(p[j], p[m], q[m], c, 0, [bp, bp, bq]);
        b.tri(p[j], q[m], q[j], c, 0, [bp, bq, bq]);
      }
    }
  }
  return b.build();
}

export function mothModel() {
  const b = new Builder();
  b.box(0, -0.15, 0, 1.5, 0.35, 0.35, '#d9cba8');
  b.box(0.75, -0.15, 0, 0.35, 0.4, 0.4, '#f3e7c4');
  for (const s of [-1, 1]) {
    const w = [1, 0];
    b.tri([0.6, 0, 0], [0.9, 0, s * 2.0], [-0.4, 0, s * 1.5], '#efe0b6', 0.25, [[0, 0], w, w]);
    b.tri([0.4, 0, 0], [-0.4, 0, s * 1.5], [-1.2, 0, s * 0.9], '#c9b184', 0.2, [[0, 0], w, w]);
    b.box(0.3, 0.02, s * 1.2, 0.35, 0.03, 0.35, '#8a5a4a');
  }
  return b.build();
}

export function leviathanHead() {
  const b = new Builder();
  const skin = '#2f5a58';
  const dark = '#1f3f42';
  // Mâchoire supérieure, inférieure, crête et cornes
  b.lathe(0, 0, [{ y: -1.6, r: 2.6, color: dark }, { y: 0.6, r: 3.1, color: skin }, { y: 2.2, r: 2.5, color: '#3c716a' }, { y: 3.2, r: 1.2, color: '#4b867a' }], 9, { squash: 0.86 });
  b.box(3.6, 0.7, 0, 4.4, 1.5, 3.2, skin, { top: 0.72, shift: -0.3, topColor: '#3c716a' });
  b.box(3.2, -1.1, 0, 3.8, 0.9, 2.7, '#b7c7a0', { top: 1.05 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(1.9 + i * 0.85, -0.1, s * 1.35, 0.34, 0.85, 0.3, '#f6f0dc', { top: 0.3 });
  for (const s of [-1, 1]) {
    b.box(1.7, 1.7, s * 1.75, 1.0, 0.8, 0.5, '#ffcf4a', { glow: 1 });
    b.tri([-0.4, 2.4, s * 1.4], [0.8, 2.6, s * 1.5], [-3.4, 5.2, s * 3.2], '#d9cfae');
    b.tri([0.8, 2.6, s * 1.5], [0.0, 2.2, s * 2.1], [-3.4, 5.2, s * 3.2], '#bfb48f');
    b.tri([0.0, 2.2, s * 2.1], [-0.4, 2.4, s * 1.4], [-3.4, 5.2, s * 3.2], '#a89d7c');
    b.tri([-0.6, 0.6, s * 2.4], [-1.2, -0.8, s * 2.4], [-3.4, 0.6, s * 5.0], '#6fb09a');
  }
  b.tri([1.8, 2.6, 0.12], [-2.6, 2.6, 0.12], [-1.8, 5.0, 0], '#6fb09a');
  b.tri([-2.6, 2.6, -0.12], [1.8, 2.6, -0.12], [-1.8, 5.0, 0], '#5a9a86');
  return b.build();
}

export function leviathanSegment() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -2.0, r: 1.5, color: '#1f3f42' }, { y: -0.6, r: 2.35, color: '#274d4e' }, { y: 0.9, r: 2.3, color: '#2f5a58' }, { y: 2.1, r: 1.4, color: '#3c716a' }, { y: 2.5, r: 0.5, color: '#4b867a' }], 8);
  b.tri([1.0, 2.2, 0.12], [-1.4, 2.2, 0.12], [-1.4, 4.0, 0], '#6fb09a');
  b.tri([-1.4, 2.2, -0.12], [1.0, 2.2, -0.12], [-1.4, 4.0, 0], '#5a9a86');
  return b.build();
}

export { Color };
