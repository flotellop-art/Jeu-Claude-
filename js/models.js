// Tous les modèles du jeu, construits triangle par triangle. Aucun fichier 3D.
// Repère : x vers l'avant, y vers le haut, z vers la droite.
import { BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { makeRng } from './rng.js';
import { skyOf } from './asterism.js';
import { COLS, POTS, ROWS, SHAFT, wash } from './facade.js';

// Les constellations de la robe « Carte du ciel », de bas en haut.
const POSTERS = ['barque', 'baleine', 'ancre', 'poisson', 'montgolfiere', 'crabe', 'phare', 'oie', 'couronne'];

export const TAU = Math.PI * 2;
const cache = new Map();
const rgb = (c) => {
  if (Array.isArray(c)) return c;
  if (!cache.has(c)) {
    const n = parseInt(c.slice(1), 16);
    cache.set(c, [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
  }
  return cache.get(c);
};
export const shade = (c, k) => rgb(c).map((v) => Math.min(1, v * k));
const mix = (a, b, k) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k);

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
  // Corps allongé : sections [{ x, y, h, w, color }] de l'arrière vers l'avant, ventre clair facultatif.
  loft(sections, seg, { belly = null, glow } = {}) {
    const rings = sections.map(({ x, y = 0, h, w }) => Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * TAU + Math.PI / seg;
      return [x, y + Math.sin(a) * h, Math.cos(a) * w];
    }));
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        const under = Math.sin(((i + 0.5) / seg) * TAU + Math.PI / seg) < -0.2;
        const c = shade(under && belly ? belly : sections[k].color, i % 2 ? 0.95 : 1);
        this.tri(rings[k][i], rings[k + 1][i], rings[k + 1][j], c, glow);
        this.tri(rings[k][i], rings[k + 1][j], rings[k][j], c, glow);
      }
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
    if (this.skin) g.userData.skin = this.skin;
    return g;
  }
}

// --- L'île et le phare -------------------------------------------------------

const STONE = '#8f8a86';
const CREAM = '#f3ead6';
const RED = '#d6433a';
const WARM = '#ffd58a';

// Matières de l'île et du phare dans chaque mer.
export const ISLES = {
  cap: { base: ['#4d4a50', '#6d6867', '#857d76'], top: ['#6f8a58', '#7d9a60'], stones: ['#55525a', '#736d6e', '#8d857f'], bands: [CREAM, RED], roof: '#4b5a72', cap: ['#8d2f2c', RED, '#c23a33'], pier: ['#8b8580', '#979089', '#a9a29a'], dock: ['#9a7048', '#b98a5b'] },
  glace: { base: ['#3c5570', '#6f8fa8', '#a9c4d4'], top: ['#e2eef4', '#f4fafc'], stones: ['#4f6d88', '#8fb0c6', '#e6f2f7'], bands: ['#f4f8fb', '#2f6fa8'], roof: '#eef6fa', cap: ['#1d3f66', '#2f6fa8', '#28598c'], pier: ['#7f96a6', '#8ea5b4', '#e9f3f7'], dock: ['#7b6656', '#dfeaf0'] },
  feu: { base: ['#221d2b', '#332a38', '#453642'], top: ['#4c6a3a', '#5f8243'], stones: ['#241f2d', '#3a303f', '#524049'], bands: ['#ffe2ae', '#2a2433'], roof: '#c79a52', cap: ['#8a3a1c', '#e8743b', '#c9572a'], pier: ['#4a3f4c', '#574a56', '#6d5c64'], dock: ['#a87842', '#cf9c5a'] },
  ys: { base: ['#584a50', '#8d7670', '#b8a096'], top: ['#64804e', '#83a05c'], stones: ['#5f5056', '#927b74', '#c0a89c'], bands: [CREAM, '#256f6c'], roof: '#46566a', cap: ['#174a48', '#2a7f7a', '#236b67'], pier: ['#8d7c78', '#9d8b85', '#bba89f'], dock: ['#8f6c4c', '#b5905f'] },
  bout: { base: ['#4a4562', '#6f6a8a', '#9b96b6'], top: ['#b3b0cc', '#cfccdf'], stones: ['#524d6c', '#7f7a9a', '#b8b4cf'], bands: [CREAM, '#4d3f92'], roof: '#39346a', cap: ['#8f6d30', '#e6b64e', '#c99a3c'], pier: ['#57443c', '#6a5446', '#8d715a'], dock: ['#5f4a3e', '#8d715a'] },
  ciel: { base: ['#4a5470', '#747f9a', '#9ea8bc'], top: ['#6f9560', '#8ab06e'], stones: ['#56607c', '#8893ac', '#eef2f8'], bands: [CREAM, '#e08a2e'], roof: '#8a4a34', cap: ['#8a3f1c', '#e08a2e', '#c97426'], pier: ['#7c859c', '#8b94aa', '#c3cad8'], dock: ['#9a7048', '#c79a62'] },
  sable: { base: ['#6e4038', '#a8603f', '#cf8a58'], top: ['#d49a5c', '#e6b878'], stones: ['#7a4638', '#b86c48', '#e0a066'], bands: [CREAM, '#2a8a90'], roof: '#c8603a', cap: ['#1d5a62', '#2f8f94', '#27787e'], pier: ['#9a7050', '#b08660', '#d0a878'], dock: ['#8f6a48', '#b98a5b'] },
  miroir: { base: ['#2c2848', '#4a4676', '#7c7cae'], top: ['#3f7a74', '#5c9c8e'], stones: ['#322e52', '#5a5688', '#a4a8d2'], bands: ['#f4eee2', '#2f2850'], roof: '#c89a48', cap: ['#8f6d30', '#e8bd62', '#c99a3c'], pier: ['#46416a', '#5c5784', '#8a88b4'], dock: ['#5a4034', '#8a6446'] },
  meca: { base: ['#6a4a34', '#8f6640', '#b88650'], top: ['#58a05c', '#78b86a'], stones: ['#5c6474', '#8a94a4', '#c89a54'], bands: ['#fbefd2', '#3f74b8'], roof: '#d6433a', cap: ['#8f3a2c', '#d6433a', '#c0392f'], pier: ['#8a6038', '#a87848', '#d0a060'], dock: ['#7a4c2c', '#c08a50'] },
};

function bush(b, x, z, r, rand, [low, mid, top] = ['#4f7350', '#5f8757', '#76a063']) {
  b.lathe(x, z, [{ y: 2.7, r, color: low }, { y: 3.3 + r * 0.5, r: r * 0.85, color: mid }, { y: 3.4 + r, r: r * 0.25, color: top }], 6, { noise: 0.15, rand });
}
// Un arbre d'argent dont les fleurs luisent.
function silverTree(b, x, z, r, rand) {
  b.pole(x, 2.6, z, 1.2 + r, 0.12, '#6a6488');
  b.lathe(x, z, [{ y: 3.4 + r * 0.6, r: r * 0.7, color: '#8f8ab4' }, { y: 4 + r, r: r * 1.35, color: '#b4b0d4' }, { y: 4.4 + r * 2, r: r * 0.4, color: '#dcd9f2' }], 7, { noise: 0.18, rand });
  for (let i = 0; i < 4; i++) {
    const a = rand.range(0, TAU);
    b.box(x + Math.cos(a) * r * 1.2, 3.9 + r * rand.range(0.6, 1.4), z + Math.sin(a) * r * 1.2, 0.2, 0.2, 0.2, i % 2 ? '#fff0b8' : '#a8e6ff', { glow: 1 });
  }
}
// Une épave échouée : la coque nue et ses membrures.
function wreck(b, x, z, turn, len) {
  b.place([x, -0.55, z], turn, () => {
    b.hull(len, len * 0.34, -0.6, 1.0, { side: '#4d3f45', stripe: '#6b5850', bottom: '#33293a', floor: '#241d2c', sheer: 0.9, rail: 0.1 });
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) b.box((i * len) / 7, 0.9, s * len * 0.13, 0.22, 1.5 - Math.abs(i) * 0.2, 0.22, '#7a6557', { top: 0.6 });
    b.pole(-len * 0.1, 0.8, 0, 3.2, 0.13, '#6b5442');
  });
}
function fir(b, x, z, r) {
  b.pole(x, 2.4, z, 1.4, 0.13, '#5a4636');
  for (let i = 0; i < 3; i++) {
    const k = r * (1.35 - i * 0.34);
    const y = 3.3 + i * r * 1.05;
    b.lathe(x, z, [{ y, r: k, color: '#2f5a58' }, { y: y + r * 0.5, r: k * 0.62, color: '#e9f3f7' }, { y: y + r * 1.5, r: 0.04, color: '#f6fbfd' }], 7, { turn: i });
  }
}
// Un jardin de palais : des cyprès, et des boules taillées, toujours impeccables.
function cypress(b, x, z, r) {
  b.pole(x, 2.5, z, 0.9, 0.1, '#6a5a6c');
  b.lathe(x, z, [{ y: 3.1, r: r * 0.42, color: '#2f6a68' }, { y: 3.5 + r, r: r * 0.66, color: '#3f8078' }, { y: 4.2 + r * 2.6, r: r * 0.42, color: '#5c9c8e' }, { y: 4.7 + r * 4.2, r: 0.03, color: '#8fc4b0' }], 8);
}
function topiary(b, x, z, r) {
  b.box(x, 2.9, z, r * 1.1, 0.55, r * 1.1, '#c8c4e2', { top: 1.15 });
  b.pole(x, 3.4, z, r * 2.6, 0.07, '#6a5a6c');
  for (const [y, k] of [[3.9, 0.72], [3.9 + r * 1.7, 0.5]]) b.lathe(x, z, [{ y: y - r * k * 0.9, r: r * k * 0.4, color: '#2f6a68' }, { y: y - r * k * 0.3, r: r * k, color: '#3f8078' }, { y: y + r * k * 0.4, r: r * k * 0.92, color: '#5c9c8e' }, { y: y + r * k, r: r * k * 0.25, color: '#8fc4b0' }], 9);
}
// Des arbres de boîte de jeu : une boule sur un pied tourné, ou deux tôles découpées, emboîtées en croix.
function turned(b, x, z, r) {
  b.lathe(x, z, [{ y: 2.6, r: r * 0.75, color: '#3f7f46' }, { y: 3.0, r: r * 0.7, color: '#58a05c' }, { y: 3.01, r: 0.13, color: '#b8783c' }, { y: 3.7 + r * 0.5, r: 0.11, color: '#a8672f' }], 8);
  b.lathe(x, z, [{ y: 3.6 + r * 0.4, r: r * 0.4, color: '#3a8a4a' }, { y: 3.8 + r * 0.9, r: r * 0.98, color: '#4a9a56' }, { y: 4 + r * 1.6, r: r * 0.86, color: '#5cb04a' }, { y: 4 + r * 2.2, r: r * 0.2, color: '#78c45c' }], 9);
}
function tinTree(b, x, z, r) {
  b.box(x, 2.8, z, r * 1.2, 0.3, r * 1.2, '#d6433a');
  for (const turn of [0.4, 0.4 + Math.PI / 2]) b.place([x, 3.1, z], turn, () => {
    for (let i = 0; i < 3; i++) b.tri([-r * (1.15 - i * 0.25), i * r * 0.85, 0], [r * (1.15 - i * 0.25), i * r * 0.85, 0], [0, (i + 1.5) * r * 0.95, 0], ['#2f7f56', '#3a9468', '#4aa878'][i], 0.06);
  });
  b.box(x, 3.1 + r * 3.2, z, 0.2, 0.2, 0.2, '#ffe08a', { glow: 1 });
}
function palm(b, x, z, r, rand) {
  const lean = rand.range(0, TAU);
  const h = 2.6 + r * 2.4;
  const at = (t) => [x + Math.cos(lean) * t * t * 1.5, 2.6 + t * h, z + Math.sin(lean) * t * t * 1.5];
  for (let i = 0; i < 5; i++) {
    const [px, py, pz] = at(i / 5);
    b.box(px, py, pz, 0.32 - i * 0.03, h / 5 + 0.08, 0.32 - i * 0.03, i % 2 ? '#7d5a3c' : '#8f6a48');
  }
  const [tx, ty, tz] = at(1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + lean;
    const len = 1.9 + (i % 2) * 0.5;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const mid = [tx + c * len * 0.55, ty + 0.35, tz + s * len * 0.55];
    const tip = [tx + c * len, ty - 0.75, tz + s * len];
    const green = i % 2 ? '#4f8a45' : '#639c4c';
    for (const k of [-1, 1]) {
      const side = [mid[0] - s * 0.42 * k, mid[1] - 0.28, mid[2] + c * 0.42 * k];
      b.tri([tx, ty, tz], mid, side, green);
      b.tri(mid, tip, side, shade(green, 0.85));
    }
  }
}

// Ajoncs en fleur, hortensias bleus et hortensias roses.
const HEATH = [['#4f7350', '#6f8f4a', '#f2c93c'], ['#47705a', '#6a86c4', '#9db4ec'], ['#47705a', '#c86f9a', '#f0a6c0']];
// Gentianes et rhododendrons.
const ALPINE = [['#4f7350', '#5a6ec4', '#8fa4f0'], ['#4a7050', '#d0587c', '#f09ab4']];
// Ce qui pousse sur l'île de chaque mer, là où le village laisse de la place.
export const plant = (sea) => (b, x, z, r, rand, i) => {
  if (sea === 'cap' || (sea === 'feu' && i % 2)) bush(b, x, z, r, rand);
  else if (sea === 'glace') fir(b, x, z, r);
  else if (sea === 'bout') silverTree(b, x, z, r, rand);
  else if (sea === 'ys') bush(b, x, z, r, rand, HEATH[i % 3]);
  else if (sea === 'meca') i % 3 ? turned(b, x, z, r) : tinTree(b, x, z, r);
  else if (sea === 'miroir') i % 3 ? cypress(b, x, z, r) : topiary(b, x, z, r);
  else if (sea === 'ciel') i % 3 ? bush(b, x, z, r * 0.8, rand, ALPINE[i % 2]) : fir(b, x, z, r);
  else palm(b, x, z, r, rand);
};

// La robe de la tour. `R` donne son rayon, de 0 (le pied) à 1 (la galerie).
function tower(b, y0, h, R, bands, coat) {
  const { draw = 'bandes', colors = bands } = coat ?? {};
  const n = colors.length;
  // Une peau de `rows` rangs et `cols` pans ; `paint(rang, pan, sens)` choisit la couleur de chaque triangle.
  const skin = (rows, cols, paint, { twist = 0, stagger = 0, swell = 0, glow = () => 0 } = {}) => {
    const at = (k, i) => {
      const t = k / rows + (k % rows ? Math.sin((i / cols) * TAU * 4 + k) * swell : 0);
      const a = ((i + (k % 2) * stagger) / cols + t * twist) * TAU;
      return [Math.cos(a) * R(t), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * R(t)];
    };
    for (let k = 0; k < rows; k++) {
      for (let i = 0; i < cols; i++) {
        if (stagger && k % 2) {
          b.tri(at(k, i), at(k, i + 1), at(k + 1, i + 1), paint(k, i, 0));
          b.tri(at(k, i), at(k + 1, i + 1), at(k + 1, i), paint(k, i, 1));
        } else if (stagger) {
          b.tri(at(k, i), at(k, i + 1), at(k + 1, i), paint(k, i, 0));
          b.tri(at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), paint(k, i, 1));
        } else b.quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), paint(k, i, 0), glow(k));
      }
    }
  };
  if (draw === 'bandes') {
    // Les bandes de chaque mer partent de la seconde couleur.
    return skin(coat ? n : 6, 14, (k) => (coat ? colors[k] : colors[(k + 1) % 2]));
  }
  // La robe peinte à la main : un carreau par case. On retient où commence la peau, pour la repeindre sans refaire l'île.
  if (draw === 'carreaux') {
    b.skin = b.pos.length / 3;
    return skin(ROWS, COLS, (k, i) => shade(POTS[coat.grid[k * COLS + i]].color, wash(k * COLS + i)));
  }
  if (draw === 'anneaux') return skin(coat.rows ?? 15, 16, (k) => colors[k % 2], { glow: () => coat.shine ?? 0 });
  if (draw === 'uni') return skin(12, 16, (k) => colors[k < 2 ? 1 : 0]);
  if (draw === 'spirale') return skin(24, 16, (k, i) => colors[Math.floor(i / 4) % 2], { twist: 1.1 });
  if (draw === 'damier') return skin(8, 16, (k, i) => colors[(k + Math.floor(i / 2)) % 2]);
  if (draw === 'rayures') return skin(6, 16, (k, i) => colors[Math.floor(i / 2) % 2]);
  // Du grand fond à la surface, une ligne d'écume toutes les trois rangées.
  if (draw === 'vagues') return skin(15, 24, (k) => (k % 3 === 2 ? colors[0] : mix(colors[1], colors[2], k / 14)), { swell: 0.024 });
  // Une bordure de fourrure en bas, au col et devant, et la ceinture avec sa boucle.
  if (draw === 'houppelande') return skin(18, 20, (k, i) => (k < 2 || k > 15 ? colors[1] : k === 7 || k === 8 ? colors[i > 2 && i < 7 ? 3 : 2] : i === 4 || i === 5 ? colors[1] : colors[0]), { swell: 0.004 });
  // Chaque losange tient sur deux rangs, autour de l'arête du milieu.
  if (draw === 'losanges') return skin(12, 12, (k, i, up) => colors[(k + up) % 2 ? 0 : 1 + ((i + (k + up) / 2) % 4)], { stagger: 0.5 });
  // Des écailles en quinconce : sombres sur le dos, claires sur le ventre, avec un reflet de loin en loin.
  if (draw === 'ecailles') return skin(20, 18, (k, i, up) => ((k + up) * 5 + i * 7) % 23 === 0 ? colors[2] : shade(mix(colors[1], colors[0], Math.min(1, (k + up) / 13)), (k + up + i * 2) % 3 ? 1 : 0.84), { stagger: 0.5 });
  if (draw === 'nuages') {
    // Le bleu pâlit en descendant ; chaque nuage est fait de trois bosses posées sur une base plate.
    skin(14, 16, (k) => mix(colors[0], colors[1], k / 13));
    const rand = makeRng(5);
    for (let i = 0; i < 13; i++) {
      const [t, turn, size] = [0.07 + (i / 13) * 0.86, i * 2.4, rand.range(0.34, 0.6)];
      for (const [da, k, up] of [[-0.95, 0.72, 0], [0.95, 0.8, 0], [0, 1, 0.12]]) {
        const a = turn + (da * size) / R(t);
        b.place([Math.cos(a) * (R(t) + 0.03 + up * 0.2), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * (R(t) + 0.03 + up * 0.2)], a, () => {
          for (let j = 0; j < 6; j++) {
            const [p, q] = [(j / 6) * Math.PI, ((j + 1) / 6) * Math.PI];
            b.tri([0.05, 0, 0], [0.05, Math.sin(q) * size * k, -Math.cos(q) * size * k], [0.05, Math.sin(p) * size * k, -Math.cos(p) * size * k], colors[2], 0.35);
          }
        });
      }
    }
    return undefined;
  }
  // Des motifs posés sur la tour, un rang après l'autre : `art(i, taille)` dessine le i-ième, à plat.
  const scatter = (rows, across, size, art) => {
    for (let k = 0; k < rows; k++) for (let i = 0; i < across; i++) {
      const [t, a] = [(k + 0.6) / rows, ((i + (k % 2) / 2) / across) * TAU + Math.sin(k * 5.3 + i * 2.1) * 0.16];
      b.place([Math.cos(a) * (R(t) + 0.05), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * (R(t) + 0.05)], a, () => art(k * across + i, size * (R(t) / R(0)) * (0.8 + 0.4 * Math.abs(Math.sin(k * 3.7 + i * 1.9)))));
    }
  };
  // Un losange plat, de la longueur `l` et de la largeur `w`, tourné de `turn`.
  const blade = (l, w, turn, color, from = 0, out = 0.05) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const p = (u, v) => [out, u * s + v * c, u * c - v * s];
    b.quad(p(from, 0), p(from + l / 2, w), p(from + l, 0), p(from + l / 2, -w), color, 0.45);
  };
  if (draw === 'flocons') {
    skin(14, 16, (k) => mix(colors[0], colors[1], k / 13));
    return scatter(7, 5, 0.95, (n, s) => {
      for (let j = 0; j < 6; j++) blade(s, s * 0.13, (j / 6) * TAU + n, colors[2]);
    });
  }
  // Des petits pois, et une carotte vue de dessus.
  if (draw === 'pois') {
    skin(14, 16, (k) => mix(colors[0], colors[1], k / 13));
    return scatter(8, 6, 0.6, (n, s) => {
      const color = n === 21 ? colors[3] : shade(colors[2], n % 3 ? 1 : 0.86);
      const at = (r, a, out) => [out, Math.sin(a) * r, -Math.cos(a) * r];
      for (let j = 0; j < 10; j++) b.tri([0.16, 0, 0], at(s, ((j + 1) / 10) * TAU, 0.04), at(s, (j / 10) * TAU, 0.04), color, 0.3);
      blade(s * 0.42, s * 0.12, 2.2, mix(color, '#ffffff', 0.55), s * 0.24, 0.17);
    });
  }
  if (draw === 'petales') {
    skin(14, 16, (k) => mix(colors[0], colors[1], k / 13));
    return scatter(7, 5, 0.86, (n, s) => {
      for (let j = 0; j < 5; j++) blade(s, s * 0.34, (j / 5) * TAU + n, j % 2 ? colors[2] : shade(colors[2], 1.08));
      for (let j = 0; j < 2; j++) blade(s * 0.4, s * 0.2, j * 1.57 + n, colors[3], -s * 0.2, 0.09);
    });
  }
  // Des constellations à l'encre, collées comme des affiches tout autour de la tour.
  if (draw === 'atlas') {
    skin(14, 16, (k) => mix(colors[1], colors[0], k / 13));
    const on = (u, v, a0, out) => {
      const r = R(Math.max(0, (v - y0 - 0.5) / (h - 0.5)));
      return [Math.cos(a0 + u / r) * (r + out), v, Math.sin(a0 + u / r) * (r + out)];
    };
    POSTERS.forEach((id, n) => {
      const { stars, lines } = skyOf(id);
      const row = Math.floor(n / 3);
      const [a0, v0] = [((n % 3) / 3 + row * 0.19) * TAU, y0 + 2.6 + row * ((h - 4.2) / 3)];
      const size = 4.4 - row * 0.45;
      const color = colors[n % 5 === 3 ? 3 : 2];
      const at = stars.map(([x, y]) => [((50 - x) / 100) * size, v0 + ((50 - y) / 100) * size]);
      for (const l of lines) {
        const [[u0, w0], [u1, w1]] = [at[l.a], at[l.b]];
        const long = Math.hypot(u1 - u0, w1 - w0);
        const [nu, nv] = [(-(w1 - w0) / long) * 0.07, ((u1 - u0) / long) * 0.07];
        const bits = Math.ceil(long / 0.7);
        const spot = (k, s) => on(u0 + ((u1 - u0) * k) / bits + nu * s, w0 + ((w1 - w0) * k) / bits + nv * s, a0, 0.05);
        for (let k = 0; k < bits; k++) b.quad(spot(k, -1), spot(k + 1, -1), spot(k + 1, 1), spot(k, 1), color, 0.1);
      }
      for (const [u, v] of at) b.quad(on(u - 0.2, v, a0, 0.07), on(u, v - 0.2, a0, 0.07), on(u + 0.2, v, a0, 0.07), on(u, v + 0.2, a0, 0.07), color, 0.2);
    });
    return undefined;
  }
  // Des feuilles d'éphéméride, l'une à côté de l'autre : un bandeau rouge, un jour écrit gros, et une feuille qui rebique.
  if (draw === 'ephemeride') {
    // Les chiffres de 1 à 9, sur trois colonnes et cinq lignes, de haut en bas.
    const DIGITS = ['26227', '71747', '71317', '55711', '74717', '74757', '71222', '75757', '75717'];
    return skin(30, 30, (k, i) => {
      const [line, at] = [9 - (k % 10), i % 6];
      const page = (2 - Math.floor(k / 10)) * 5 + Math.floor(i / 6);
      if (at === 5 || line === 9) return colors[3];
      if (line < 2) return colors[1];
      const row = Number(DIGITS[(page * 4 + 1) % 9][line - 3] ?? 0);
      return at < 4 && (row >> (at - 1)) & 1 && at > 0 ? colors[2] : colors[0];
    });
  }
  // Trois bandes de film qui montent en tournant : des trous sur les bords, une image toutes les cinq rangées.
  if (draw === 'pellicule') {
    return skin(30, 24, (k, i) => {
      const at = i % 8;
      if (at > 5) return colors[1];
      if (at === 0 || at === 5) return colors[k % 2 ? 0 : 1];
      const [shot, line] = [Math.floor(k / 5) + Math.floor(i / 8) * 2, k % 5];
      if (line === 4) return colors[0];
      // Un ciel, un horizon, une mer.
      return line > 1 ? mix(colors[2 + (shot % 2) * 3], colors[1], line === 3 ? 0.35 : 0) : shade(colors[shot % 3 ? 3 : 4], line ? 1 : 0.82);
    }, { twist: 0.55 });
  }
  // Six étages, un motif et une couleur pour chacun : ceux de « Chacun son quart ».
  if (draw === 'equipage') {
    const WEAVES = [(r) => r % 2, (r, i) => ((i >> 1) + (r >> 1)) % 2, (r, i) => (i + r) % 6 < 3, (r, i) => (r === 2 ? i % 4 < 3 : i % 4 === 1), (r, i) => (Math.abs((i % 6) - 3) + r) % 4 < 2, (r, i) => i % 4 < 2];
    return skin(36, 24, (k, i) => {
      const [floor, r] = [Math.floor(k / 6), k % 6];
      return r === 0 ? '#2b3f4a' : WEAVES[floor](r, i) ? colors[floor + 1] : colors[0];
    });
  }
  // Des rayures de toile, un volant en haut, la mer en bas.
  if (draw === 'parasol') return skin(16, 24, (k, i, up) => (k < 2 ? colors[3] : k > 13 || (k === 13 && (i + up) % 2) ? colors[2] : colors[Math.floor(i / 3) % 2]), { stagger: 0 });
  if (draw === 'feuilles') {
    skin(14, 16, (k, i) => shade(mix(colors[1], colors[0], k / 13), 0.95 + ((k * 3 + i * 5) % 4) * 0.03));
    return scatter(9, 6, 1.5, (n, s) => {
      blade(s, s * 0.3, n * 2.4, colors[2 + (n % 3)], -s / 2);
      blade(s * 0.5, s * 0.05, n * 2.4, shade(colors[4], 0.8), -s * 0.75, 0.04);
    });
  }
  // Des carrés d'étoffe cousus bord à bord, avec le fil qui se voit.
  if (draw === 'patchwork') {
    const WEAVES = [() => 1, (r, c) => ((r + c) % 2 ? 1.13 : 0.93), (r, c) => (c % 2 ? 1.16 : 0.94), (r, c) => (r === 2 && c === 2 ? 1.3 : 0.98), (r) => (r % 2 ? 1.12 : 0.92)];
    return skin(40, 30, (k, i) => {
      const [row, col, r, c] = [Math.floor(k / 5), Math.floor(i / 5), k % 5, i % 5];
      if ((r === 0 && i % 2) || (c === 0 && k % 2)) return colors[0];
      const n = (row * 3 + col * 5 + (row >> 1)) % 7;
      return shade(colors[n + 1], WEAVES[(row * 2 + col * 3) % 5](r, c));
    }, { stagger: 0 });
  }
  // Un bonhomme de neige : l'écharpe fait le tour, le visage et les boutons sont devant, et derrière aussi.
  if (draw === 'bonhomme') {
    skin(20, 20, (k, i) => (k === 11 || k === 12 ? colors[(i >> 1) % 2 ? 1 : 2] : shade(colors[0], 0.95 + ((k * 3 + i * 5) % 4) * 0.018)));
    const disc = (r, color, up = 0, side = 0) => {
      for (let j = 0; j < 8; j++) {
        const [p, q] = [(j / 8) * TAU, ((j + 1) / 8) * TAU];
        b.tri([0.09, up, side], [0.05, up + Math.sin(q) * r, side - Math.cos(q) * r], [0.05, up + Math.sin(p) * r, side - Math.cos(p) * r], color, 0.2);
      }
    };
    const at = (t, a, art) => b.place([Math.cos(a) * R(t), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * R(t)], a, art);
    for (const face of [TAU / 4, -TAU / 4]) {
      for (const s of [-1, 1]) at(0.87, face + s * 0.3, () => disc(0.3, colors[3]));
      for (const [s, up] of [[-2, 0.1], [-1, -0.06], [0, -0.12], [1, -0.06], [2, 0.1]]) at(0.7, face + s * 0.17, () => disc(0.13, colors[3], up * 1.6));
      at(0.79, face, () => {
        for (let j = 0; j < 6; j++) b.tri([1.15, -0.1, 0], [0, Math.sin(((j + 1) / 6) * TAU) * 0.24, -Math.cos(((j + 1) / 6) * TAU) * 0.24], [0, Math.sin((j / 6) * TAU) * 0.24, -Math.cos((j / 6) * TAU) * 0.24], colors[4], 0.3);
      });
      for (const t of [0.46, 0.33, 0.2]) at(t, face, () => disc(0.27, colors[3]));
      // Le bout de l'écharpe, qui pend un peu de côté.
      at(0.5, face + 0.42, () => b.quad([0.1, 0.9, -0.3], [0.1, 0.9, 0.3], [0.12, -0.9, 0.34], [0.12, -0.9, -0.26], colors[1], 0.1));
    }
    return undefined;
  }
  // Du lierre serré, et quelqu'un derrière, de loin en loin.
  if (draw === 'lierre') {
    skin(16, 18, (k, i) => shade(mix(colors[1], colors[0], k / 15), 0.9 + ((k * 3 + i * 5) % 4) * 0.05));
    return scatter(16, 13, 1.2, (n, s) => {
      if (n % 17 !== 8 && n % 17 !== 9) {
        for (const lean of [0, 1.15, -1.15]) blade(s * (lean ? 0.62 : 0.8), s * 0.27, lean + Math.sin(n) * 0.5, shade(colors[2 + (n % 3)], lean ? 0.86 : 1), -s * 0.12, lean ? 0.05 : 0.07);
        return;
      }
      if (n % 17 === 9) return;
      const eye = 0.24;
      b.quad([0.09, -0.4, -0.85], [0.09, 0.4, -0.85], [0.09, 0.4, 0.85], [0.09, -0.4, 0.85], colors[5]);
      for (const side of [-0.36, 0.36]) {
        const at = (r, out, a, x = 0) => [out, Math.sin(a) * r, side + x - Math.cos(a) * r];
        for (let j = 0; j < 8; j++) {
          b.tri([0.13, 0, side], at(eye, 0.12, ((j + 1) / 8) * TAU), at(eye, 0.12, (j / 8) * TAU), '#fff8e8', 0.7);
          b.tri([0.16, 0, side + 0.07], at(eye * 0.48, 0.15, ((j + 1) / 8) * TAU, 0.07), at(eye * 0.48, 0.15, (j / 8) * TAU, 0.07), '#16252c');
        }
      }
    });
  }
  if (draw === 'zellige') {
    // Un treillis de losanges, une étoile à huit branches dans chacun, et une frise en haut et en bas.
    skin(24, 24, (k, i) => (k < 2 || k > 21 ? colors[(i + k) % 2 ? 1 : 2] : (i + k) % 6 === 0 || (i - k + 24) % 6 === 0 ? colors[1] : shade(colors[0], 0.94 + ((k * 5 + i * 3) % 4) * 0.03)));
    for (let k = 0; k < 6; k++) for (let i = 0; i < 4; i++) {
      const [t, a] = [(3.5 + k * 3) / 24, ((i * 6 + (k % 2) * 3 + 0.5) / 24) * TAU];
      b.place([Math.cos(a) * (R(t) + 0.04), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * (R(t) + 0.04)], a, () => {
        const s = 0.78 * (R(t) / R(0));
        const color = colors[k % 2 ? 3 : 2];
        b.quad([0.05, 0, -s], [0.05, s, 0], [0.05, 0, s], [0.05, -s, 0], color, 0.15);
        const q = s * 0.71;
        b.quad([0.07, -q, -q], [0.07, q, -q], [0.07, q, q], [0.07, -q, q], shade(color, 1.12), 0.15);
      });
    }
    return undefined;
  }
  if (draw === 'kintsugi') {
    // De la porcelaine, un liseré bleu nuit en haut et en bas, et des fêlures remplies d'or qui montent et se séparent.
    skin(24, 20, (k, i) => (k === 1 || k === 22 ? colors[2] : shade(colors[0], 0.95 + ((k * 7 + i * 5) % 6) * 0.012)));
    const rand = makeRng(21);
    const on = (t, a) => [Math.cos(a) * (R(t) + 0.035), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * (R(t) + 0.035)];
    const vein = (t, a, lean, wide, left) => {
      for (let i = 0; i < left; i++) {
        lean = Math.max(-1.3, Math.min(1.3, lean + rand.range(-0.8, 0.8)));
        const [t2, a2] = [t + (Math.cos(lean) * 0.72) / h, a + (Math.sin(lean) * 0.72) / R(t)];
        if (t2 > 0.9) return;
        const thin = wide * 0.93;
        const [p, q] = [[wide / R(t), 0], [thin / R(t2), 0]];
        b.quad(on(t, a + p[0]), on(t, a - p[0]), on(t2, a2 - q[0]), on(t2, a2 + q[0]), colors[1], 0.55);
        [t, a, wide] = [t2, a2, thin];
        if (rand() < 0.3 && left - i > 4) vein(t, a, lean + rand.sign() * 0.9, wide * 0.75, Math.floor((left - i) * 0.6));
      }
    };
    for (let i = 0; i < 5; i++) vein(0.1 + (i % 2) * 0.08, (i / 5) * TAU + 0.4, rand.range(-0.5, 0.5), 0.1, 22);
    return undefined;
  }
  if (draw === 'rouages') {
    // De l'émail bleu nuit cerclé de laiton, et trois trains de pignons qui montent en s'engrenant.
    skin(24, 20, (k, i) => (k === 1 || k === 22 ? colors[1] : k === 2 || k === 21 ? colors[2] : shade(colors[0], 0.94 + ((k * 7 + i * 5) % 5) * 0.03)));
    // Un point de la paroi, à (u, v) du centre d'un pignon.
    const wall = (t, a, u, v, out) => {
      const up = t + v / h;
      const r = R(up) + out;
      return [Math.cos(a + u / R(up)) * r, y0 + 0.5 + (h - 0.5) * up, Math.sin(a + u / R(up)) * r];
    };
    const cog = (t, a, r, color, turn) => {
      const teeth = Math.round(r * 9);
      const n = teeth * 4;
      const at = (k, far, out) => wall(t, a, Math.cos(turn + (k / n) * TAU) * far, Math.sin(turn + (k / n) * TAU) * far, out);
      const edge = (k) => (k % 4 < 2 ? r + 0.1 : r - 0.1);
      for (let k = 0; k < n; k++) {
        b.quad(at(k + 1, edge(k), 0.05), at(k, edge(k), 0.05), at(k, r * 0.7, 0.05), at(k + 1, r * 0.7, 0.05), color, 0.2);
        b.tri(at(k, r * 0.34, 0.07), wall(t, a, 0, 0, 0.07), at(k + 1, r * 0.34, 0.07), shade(color, 1.12), 0.2);
      }
      for (let k = 0; k < 5; k++) {
        const m = (k / 5) * n;
        b.quad(at(m + 1.4, r * 0.3, 0.06), at(m - 1.4, r * 0.3, 0.06), at(m - 0.7, r * 0.74, 0.06), at(m + 0.7, r * 0.74, 0.06), color, 0.2);
      }
    };
    const sizes = [1.25, 0.72, 1.0, 0.62, 1.1, 0.7, 0.9, 0.6, 0.95, 0.62];
    for (let c = 0; c < 3; c++) {
      let [t, a, was] = [0.17 + c * 0.015, (c / 3) * TAU + 0.5, 0];
      for (let i = 0; i < 10; i++) {
        const r = sizes[(i + c * 3) % 10];
        if (was) {
          const lean = (i % 2 ? 1 : -1) * 0.72;
          a += (Math.sin(lean) * (r + was)) / R(t);
          t += (Math.cos(lean) * (r + was)) / h;
        }
        if (t * h > h * 0.88 - r) break;
        cog(t, a, r, colors[(i + c) % 3 === 1 ? 2 : 1], i * 0.4);
        was = r;
      }
    }
    return undefined;
  }
  if (draw === 'braises') {
    return skin(23, 16, (k) => (k % 6 === 5 ? colors[2] : colors[k % 2]), { glow: (k) => (k % 6 === 5 ? 0.8 : 0) });
  }
  skin(12, 16, (k, i) => shade(colors[draw === 'etoiles' && k > 6 ? 1 : 0], 0.92 + ((k * 7 + i * 3) % 5) * 0.045));
  const stuck = (t, a, size, color) => b.place([Math.cos(a) * (R(t) + 0.02), y0 + 0.5 + (h - 0.5) * t, Math.sin(a) * (R(t) + 0.02)], a, () => {
    b.quad([0.08, 0, -size], [0.08, size, 0], [0.08, 0, size], [0.08, -size, 0], color, 1);
  });
  if (draw === 'etoiles') {
    const rand = makeRng(12);
    for (let i = 0; i < 64; i++) stuck(rand.range(0.05, 0.97), rand.range(0, TAU), rand.range(0.05, 0.2), i % 4 ? '#fff3c4' : '#9fd4ff');
  } else {
    // Une guirlande qui monte en tournant, et de la neige sur les branches.
    for (let i = 0; i < 46; i++) stuck(0.04 + (i / 46) * 0.92, i * 0.62, 0.17, ['#ffd45e', '#ff6a5a', '#8fe0ff', '#fff6e0'][i % 4]);
  }
}

// `coat` : une robe de paint.js. Sans elle, la tour porte les couleurs de sa mer.
export function island(sea = 'cap', coat = null, lens = '#fff0c4') {
  const look = coat?.colors ? { ...ISLES[sea], cap: coat.cap } : ISLES[sea];
  const b = new Builder();
  const rand = makeRng(7);
  // Au-dessus des nuages, l'île est la cime d'une montagne.
  if (sea === 'ciel') b.lathe(0, 0, [{ y: -26, r: 27, color: '#38415e' }, { y: -9, r: 17.5, color: '#424c6a' }, { y: -1.8, r: 12.4, color: look.base[0] }], 13, { noise: 0.08, rand: makeRng(9), cap: false });
  // Socle rocheux
  b.lathe(0, 0, [
    { y: -2.2, r: 12.2, color: look.base[0] },
    { y: 0.5, r: 10.6, color: look.base[1] },
    { y: 1.9, r: 9.4, color: look.base[2] },
    { y: 3.0, r: 7.6, color: look.top[0] },
    { y: 3.35, r: 4.5, color: look.top[1] },
  ], 18, { noise: 0.09, rand });
  for (const [a, d, r] of [[0.4, 9.3, 1.9], [2.4, 9.8, 2.3], [3.3, 9.5, 1.6], [4.2, 9.9, 2.4], [5.3, 9.4, 2.0], [5.9, 10.2, 1.4]]) {
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: -1.5, r: r * 1.15, color: look.stones[0] },
      { y: 0.8, r, color: look.stones[1] },
      { y: 2.0, r: r * 0.5, color: look.stones[2] },
    ], 7, { noise: 0.2, rand, turn: a });
    if (sea === 'feu') {
      // Des veines de lave entre les rochers
      const c = Math.cos(a + 0.3);
      const s = Math.sin(a + 0.3);
      const bed = [[7.3, 3.2, 0.3], [9.5, 2.12, 0.42], [10.75, 0.75, 0.38], [11.9, -0.6, 0.6]];
      for (let i = 0; i < 3; i++) {
        const side = ([d, y, w], k) => [c * d - s * w * k, y, s * d + c * w * k];
        b.quad(side(bed[i], 1), side(bed[i], -1), side(bed[i + 1], -1), side(bed[i + 1], 1), i % 2 ? '#ff9440' : '#ff7a2e', 0.9);
      }
    }
  }
  // Maison du gardien
  b.place([-5.1, 2.8, 2.2], 0.32, () => {
    b.box(0, 0, 0, 4.4, 2.1, 3.0, CREAM);
    const { roof } = look;
    b.quad([-2.5, 2.0, -1.8], [2.5, 2.0, -1.8], [2.5, 3.6, 0], [-2.5, 3.6, 0], roof);
    b.quad([2.5, 2.0, 1.8], [-2.5, 2.0, 1.8], [-2.5, 3.6, 0], [2.5, 3.6, 0], shade(roof, 1.18));
    for (const s of [-1, 1]) b.tri([s * 2.2, 2.0, -1.5], [s * 2.2, 2.0, 1.5], [s * 2.2, 3.5, 0], CREAM);
    b.box(1.3, 2.6, -0.5, 0.6, 1.6, 0.6, '#a5564a');
    for (const x of [-1.35, 1.35]) b.box(x, 0.75, 1.52, 0.7, 0.8, 0.06, WARM, { glow: 1 });
    b.box(0, 0, 1.52, 0.75, 1.4, 0.06, '#3f6f7a');
  });
  // Tour
  const { y0, h, R } = SHAFT;
  b.lathe(0, 0, [{ y: y0 - 0.6, r: 3.3, color: STONE }, { y: y0 + 0.5, r: 3.05, color: '#a8a199' }], 14);
  tower(b, y0, h, R, look.bands, coat?.colors ? coat : null);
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
  b.lathe(0, 0, [{ y: yg + 0.18, r: 1.35, color: '#36424c' }, { y: yg + 0.7, r: 1.35, color: lens, glow: 1 }, { y: yg + 2.5, r: 1.35, color: '#36424c' }], 10);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    b.pole(Math.cos(a) * 1.4, yg + 0.6, Math.sin(a) * 1.4, 2.0, 0.07, '#2f3a43');
  }
  b.lathe(0, 0, [{ y: yg + 2.45, r: 1.85, color: look.cap[0] }, { y: yg + 2.7, r: 1.75, color: look.cap[1] }, { y: yg + 3.6, r: 0.85, color: look.cap[2] }, { y: yg + 4.0, r: 0.2, color: CREAM }, { y: yg + 5.0, r: 0.08, color: CREAM }], 12);
  // Le mât de la manche à air
  b.pole(-6.3, 1.2, 14.2, 4.5, 0.09, look.pier[0]);
  // Port : deux jetées au sud
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 9.2 + i * 1.75;
      const x = s * (6.6 - i * 0.12);
      b.box(x, -1.5, z, 2.0, 2.75 + (i % 2) * 0.12, 1.85, look.pier[i % 2 ? 0 : 1], { topColor: look.pier[2] });
    }
    b.lathe(s * 6.0, 19.2, [{ y: -1.5, r: 1.7, color: look.pier[0] }, { y: 1.4, r: 1.6, color: look.pier[2] }], 9);
    const c = s < 0 ? '#ff5a4a' : '#57e08a';
    b.lathe(s * 6.0, 19.2, [{ y: 1.4, r: 0.62, color: CREAM }, { y: 3.4, r: 0.42, color: c, glow: 1 }, { y: 4.1, r: 0.4, color: s < 0 ? RED : '#2e8a58' }, { y: 4.5, r: 0.1, color: '#2f3a43' }], 7);
  }
  if (sea === 'bout') for (const [x, z, a, len] of [[-10.6, 11.6, 0.9, 7.4], [10.4, 12.2, -1.1, 8.2], [12.2, 5.2, 0.35, 5.6]]) wreck(b, x, z, a, len);
  // Quai de bois et cabane
  b.box(0, 0.6, 9.6, 7.6, 0.35, 2.2, look.dock[0], { topColor: look.dock[1] });
  for (const x of [-3.4, -1.1, 1.1, 3.4]) b.pole(x, -1.5, 10.5, 2.7, 0.16, '#6f4e33');
  b.place([3.4, 2.0, 7.3], -0.15, () => {
    b.box(0, 0, 0, 2.0, 1.5, 1.6, '#4d8790');
    b.quad([-1.2, 1.45, -1], [1.2, 1.45, -1], [1.2, 2.4, 0], [-1.2, 2.4, 0], '#cf6a4a');
    b.quad([1.2, 1.45, 1], [-1.2, 1.45, 1], [-1.2, 2.4, 0], [1.2, 2.4, 0], '#e07c58');
    b.box(0, 0.4, 0.81, 0.6, 0.6, 0.05, WARM, { glow: 1 });
  });
  return b.build();
}

const REEFS = {
  cap: { tones: ['#6a6a78', '#6f6670', '#5f6b74'], foot: '#3b4348', weed: '#4a5f55', tip: 1 },
  glace: { tones: ['#5d7088', '#64788c', '#566a80'], foot: '#2f4256', weed: '#4c6a7c', tip: 1.5 },
  feu: { tones: ['#4a3a44', '#51404a', '#43363f'], foot: '#241c28', weed: '#3a3a34', tip: 1 },
  ys: { tones: ['#7d6a68', '#86716c', '#715f62'], foot: '#3f3a42', weed: '#4d6a50', tip: 1 },
  bout: { tones: ['#4d486c', '#565074', '#454062'], foot: '#231f38', weed: '#3b3858', tip: 1.35 },
};

export function reef(r, shape, buoy, sea = 'cap', lamp = false) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const look = REEFS[sea];
  const tone = rand.pick(look.tones);
  const stones = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * TAU + rand() * 0.8;
    const d = i === 0 ? 0 : r * rand.range(0.38, 0.62);
    const s = i === 0 ? r * 0.72 : r * rand.range(0.32, 0.5);
    const h = i === 0 ? r * rand.range(0.95, 1.35) : s * rand.range(0.9, 1.7);
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: -2.5, r: s * 1.3, color: look.foot },
      { y: 0.35, r: s * 1.08, color: look.weed },
      { y: h * 0.42, r: s * 0.82, color: tone },
      { y: h * 0.8, r: s * 0.46, color: shade(tone, 1.25 * look.tip) },
      { y: h, r: s * 0.12, color: shade(tone, 1.45 * look.tip) },
    ], 6 + Math.floor(rand() * 2), { noise: 0.17, rand, turn: rand() * 2 });
  }
  signal(b, r * 0.8, r, buoy, lamp);
  return b.build();
}

// Ce qui balise un écueil : le petit phare du chapelet, posé à la hauteur `top`, ou une simple bouée.
export function signal(b, top, r, buoy, lamp) {
  if (lamp) {
    b.lathe(0, 0, [
      { y: top - 1.4, r: 1.35, color: CREAM }, { y: top + 0.7, r: 1.12, color: CREAM }, { y: top + 0.7, r: 1.14, color: RED }, { y: top + 2.1, r: 0.98, color: RED },
      { y: top + 2.1, r: 0.96, color: CREAM }, { y: top + 3.3, r: 0.84, color: CREAM }, { y: top + 3.3, r: 1.25, color: '#33454d' }, { y: top + 3.6, r: 1.25, color: '#33454d' },
      { y: top + 3.6, r: 0.62, color: '#ffe9b0', glow: 1 }, { y: top + 4.7, r: 0.62, color: '#ffe9b0', glow: 1 }, { y: top + 4.7, r: 0.95, color: RED }, { y: top + 5.6, r: 0.08, color: RED },
    ], 10);
  } else if (buoy) {
    b.place([r * 1.15, 0, r * 0.55], 0, () => {
      b.lathe(0, 0, [{ y: -0.7, r: 0.7, color: RED }, { y: 0.5, r: 0.85, color: CREAM }, { y: 0.9, r: 0.5, color: RED }, { y: 2.1, r: 0.22, color: '#ffe08a', glow: 1 }, { y: 2.7, r: 0.2, color: RED }], 8);
    });
  }
}

// Sur un toit d'Ys, la balise tient au bout d'un mât : elle dépasse même à mer haute.
export const perch = (r, lamp) => (b, top) => {
  b.lathe(0, 0, [{ y: 0, r: lamp ? 0.7 : 0.26, color: '#6f4e33' }, { y: top, r: lamp ? 0.55 : 0.2, color: '#8f6a48' }], 6);
  if (lamp) return signal(b, top + 1.2, r, true, true);
  b.lathe(0, 0, [{ y: top, r: 0.75, color: RED }, { y: top + 0.9, r: 0.75, color: CREAM }, { y: top + 0.9, r: 0.4, color: '#ffe08a', glow: 1 }, { y: top + 1.7, r: 0.4, color: '#ffe08a', glow: 1 }, { y: top + 2.3, r: 0.05, color: RED }], 8);
  return null;
};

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

// La Souveraine : quatre cheminées, quatre ponts, et des guirlandes d'un bout à l'autre.
function souveraine() {
  const b = new Builder();
  b.hull(25, 7.0, -1.8, 2.1, { side: '#14202f', stripe: '#e8b04a', bottom: '#9a3b32', floor: '#c79f6e', bow: 0.72, sheer: 1.5, rail: 0.3 });
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) b.box(-9.2 + i * 1.2, 0.75, s * 3.42, 0.42, 0.42, 0.14, WARM, { glow: 1 });
  const deck = (y, len, w, x) => {
    b.box(x, y, 0, len, 1.2, w, '#f6efe0', { topColor: '#d9cdb6' });
    for (const s of [-1, 1]) for (let i = 0; i < Math.floor(len / 1.05); i++) b.box(x - len / 2 + 0.7 + i * 1.05, y + 0.4, (s * w) / 2, 0.55, 0.46, 0.1, WARM, { glow: 1 });
  };
  deck(2.2, 17.4, 5.4, -1.2);
  deck(3.4, 14.8, 4.6, -1.2);
  deck(4.6, 11.6, 3.8, -1.0);
  b.box(5.2, 4.6, 0, 1.6, 1.5, 4.4, '#f6efe0', { top: 0.92 });
  b.box(6.02, 5.1, 0, 0.1, 0.6, 3.8, WARM, { glow: 1 });
  for (const x of [-5.6, -2.6, 0.4, 3.0]) {
    b.lathe(x, 0, [{ y: 5.7, r: 0.95, color: '#e8b04a' }, { y: 8.0, r: 0.9, color: '#e8b04a' }, { y: 8.0, r: 0.94, color: '#22303c' }, { y: 9.0, r: 0.92, color: '#22303c' }], 10);
  }
  b.pole(8.6, 3.0, 0, 8.4, 0.13, '#6f4e33');
  b.pole(-9.8, 3.0, 0, 7.2, 0.13, '#6f4e33');
  // Guirlandes, du mât de poupe au mât de proue
  const tints = ['#ffd98c', '#ff8f6a', '#8fe0ff', '#ffb0d8'];
  for (let i = 0; i <= 22; i++) {
    const k = i / 22;
    b.box(-9.8 + 18.4 * k, 10.2 + 1.2 * k - Math.sin(k * Math.PI * 4) ** 2 * 0.5, 0, 0.34, 0.34, 0.34, tints[i % 4], { glow: 1 });
  }
  for (const s of [-1, 1]) for (const x of [-6, -2, 2]) b.box(x, 3.75, s * 2.6, 2.0, 0.55, 0.7, '#ffffff', { top: 0.7 });
  lantern(b, 8.6, 11.0, 0, '#ffd98c', 0.7);
  return b.build();
}

function briseglace() {
  const b = new Builder();
  b.hull(12.0, 4.8, -1.3, 1.45, { side: '#d8502f', stripe: '#e8663f', bottom: '#5b2a24', floor: '#8b979c', bow: 0.55, sheer: 0.9, rail: 0.35 });
  b.box(-1.6, 1.5, 0, 5.2, 1.5, 3.8, '#f2ede0', { top: 0.96 });
  b.box(-1.2, 3.0, 0, 3.6, 1.4, 3.2, '#f2ede0', { top: 0.92 });
  b.box(0.62, 3.35, 0, 0.08, 0.6, 2.6, WARM, { glow: 1 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(-3.4 + i * 1.15, 2.0, s * 1.88, 0.5, 0.45, 0.08, WARM, { glow: 1 });
  b.box(-3.6, 3.0, 0, 1.3, 2.3, 1.5, '#1f3a52');
  b.box(-3.6, 4.6, 0, 1.34, 0.45, 1.54, '#f2ede0');
  // Étrave renforcée
  b.box(4.4, 1.5, 0, 1.6, 0.35, 1.8, '#46545f', { top: 0.7 });
  b.pole(3.2, 1.6, 0, 3.0, 0.1, '#2f3a43');
  lantern(b, 3.2, 4.6, 0, '#ffd98c', 0.5);
  return b.build();
}

function pirogue() {
  // Coque fine, balancier et voile en pince de crabe.
  const b = new Builder();
  b.hull(7.6, 1.7, -0.6, 0.75, { side: '#8a4f2c', stripe: '#e8a24a', bottom: '#4f2c1c', floor: '#c39a6b', sheer: 1.1, rail: 0.18, bow: 0.8 });
  b.place([0, 0, 2.5], 0, () => b.loft([
    { x: -2.4, y: 0.1, h: 0.1, w: 0.1, color: '#c98a4a' }, { x: -1.6, y: 0.1, h: 0.32, w: 0.3, color: '#c98a4a' },
    { x: 1.8, y: 0.1, h: 0.32, w: 0.3, color: '#b57a3e' }, { x: 2.8, y: 0.35, h: 0.08, w: 0.08, color: '#b57a3e' },
  ], 5));
  for (const x of [-1.2, 1.2]) b.box(x, 0.95, 1.2, 0.16, 0.14, 3.0, '#6f4e33');
  b.pole(0.5, 0.8, 0, 5.4, 0.09, '#6f4e33');
  sail(b, [[0.7, 1.2, 0], [-2.7, 5.4, 0.3], [0.9, 6.2, 0]], '#f2a23c', 0.6);
  sail(b, [[0.7, 1.2, 0], [-2.9, 3.0, 0.35], [-2.7, 5.4, 0.3]], '#d9553a', 0.5);
  b.box(-1.7, 0.8, 0, 0.5, 0.8, 0.55, '#3f7f8c');
  b.box(-1.7, 1.6, 0, 0.4, 0.4, 0.4, '#a9714a');
  lantern(b, 3.0, 1.7, 0, '#ffd98c', 0.4);
  return b.build();
}

function jonque() {
  // Voiles lattées, poupe haute et lampions.
  const b = new Builder();
  b.hull(11.4, 4.2, -1.1, 1.2, { side: '#6b2f2a', stripe: '#d9a441', bottom: '#33201f', floor: '#b98a5b', bow: 0.7, sheer: 1.5, rail: 0.35 });
  b.box(-4.0, 1.7, 0, 2.6, 1.7, 3.2, '#8f3f33', { top: 0.92 });
  b.box(-4.0, 3.4, 0, 3.2, 0.25, 3.9, '#2f3f4a');
  for (const s of [-1, 1]) b.box(-4.0, 2.3, s * 1.62, 1.2, 0.6, 0.06, WARM, { glow: 1 });
  const batten = (x, h, w) => {
    b.pole(x, 1.4, 0, h + 1, 0.12, '#5a3a28');
    const n = 5;
    for (let i = 0; i < n; i++) {
      const y0 = 2.2 + (h * i) / n;
      const y1 = 2.2 + (h * (i + 1)) / n;
      const at = (t) => w * (0.9 + 0.25 * Math.sin(t * 2.4)) * (1 - t * 0.25);
      const [a, c] = [at(i / n), at((i + 1) / n)];
      const z = 0.45 + (i % 2) * 0.12;
      b.quad([x + 0.5, y0, 0.1], [x - a, y0, z], [x - c, y1, z], [x + 0.5, y1, 0.1], i % 2 ? '#c8452f' : '#d95a38');
      b.box(x - a / 2 + 0.25, y0 - 0.04, z * 0.6, a + 0.5, 0.1, 0.1, '#5a3a28');
    }
  };
  batten(0.6, 6.4, 3.4);
  batten(3.9, 4.4, 2.2);
  lantern(b, -5.3, 4.0, 0, '#ff9a5a', 0.6);
  lantern(b, 5.2, 2.9, 0, '#ffd98c', 0.5);
  return b.build();
}

function thonier() {
  // Un dundee : coque bleue, voiles tannées et deux longs tangons pour pêcher le thon.
  const b = new Builder();
  b.hull(9.8, 3.0, -1.0, 0.95, { side: '#23507a', stripe: '#f4ecdc', bottom: '#7a2f2b', floor: '#c39a6b', sheer: 1.0, rail: 0.26, bow: 0.8 });
  b.pole(1.0, 1.0, 0, 7.6, 0.13, '#7a5a3c');
  b.pole(-3.1, 1.0, 0, 5.6, 0.1, '#7a5a3c');
  b.box(-0.7, 1.9, 0, 3.5, 0.14, 0.14, '#7a5a3c');
  sail(b, [[0.8, 2.1, 0], [0.8, 7.9, 0], [-2.4, 2.1, 0.45]], '#c8553a', 0.7);
  sail(b, [[0.8, 7.9, 0], [-2.4, 2.1, 0.45], [-1.7, 6.3, 0.35]], '#b5482f', 0.5);
  sail(b, [[1.2, 7.4, 0], [1.2, 1.9, 0.3], [5.0, 1.7, 0]], '#e0a04a', 0.55);
  sail(b, [[-3.2, 1.9, 0], [-3.2, 5.9, 0], [-5.2, 2.0, 0.3]], '#c8553a', 0.4);
  for (const s of [-1, 1]) {
    b.quad([0.9, 2.0, s * 0.1], [1.15, 2.0, s * 0.1], [0.4, 5.8, s * 4.0], [0.25, 5.8, s * 4.0], '#d9b27a');
    b.quad([1.15, 2.0, s * 0.1], [0.9, 2.0, s * 0.1], [0.25, 5.8, s * 4.0], [0.4, 5.8, s * 4.0], '#d9b27a');
  }
  b.box(-1.7, 1.0, 0, 1.6, 0.75, 1.5, '#f4ecdc', { top: 0.88 });
  for (const s of [-1, 1]) b.box(-1.7, 1.25, s * 0.74, 0.7, 0.34, 0.06, WARM, { glow: 1 });
  for (const [x, z] of [[2.6, 0.4], [3.1, -0.3]]) b.box(x, 1.1, z, 0.7, 0.4, 0.5, '#8fa8b4');
  lantern(b, 1.0, 8.8, 0, '#ffd98c', 0.44);
  return b.build();
}

// Le Vaillant : court, trapu, cheminée rouge et gros pare-battage.
export function tug() {
  const b = new Builder();
  b.hull(6.2, 3.3, -0.9, 0.9, { side: '#2f7f86', stripe: '#ffd98c', bottom: '#7a2f2b', floor: '#c39a6b', sheer: 1.0, rail: 0.34 });
  b.box(0.5, 0.95, 0, 1.9, 1.7, 1.9, CREAM, { top: 0.9 });
  b.box(0.5, 2.65, 0, 2.3, 0.22, 2.2, RED);
  b.box(1.45, 1.75, 0, 0.08, 0.6, 1.3, WARM, { glow: 1 });
  for (const s of [-1, 1]) b.box(0.5, 1.75, s * 0.94, 1.0, 0.55, 0.06, WARM, { glow: 1 });
  b.lathe(-1.1, 0, [{ y: 0.8, r: 0.55, color: RED }, { y: 2.6, r: 0.5, color: RED }, { y: 2.6, r: 0.52, color: CREAM }, { y: 3.1, r: 0.5, color: CREAM }, { y: 3.1, r: 0.56, color: '#22343c' }, { y: 3.5, r: 0.56, color: '#22343c' }], 9);
  b.box(-2.3, 0.9, 0, 0.5, 0.7, 0.5, '#33454d');
  for (const s of [-1, 1]) for (const x of [-1.6, 0, 1.5]) b.box(x, 0.3, s * 1.66, 0.6, 0.6, 0.2, '#22343c');
  b.pole(0.6, 2.8, 0, 1.6, 0.07, '#6f4e33');
  lantern(b, 0.6, 4.3, 0, '#ffd98c', 0.44);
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

// La girouette d'or, gagnée en Grande Veille : un coq au sommet de tous les phares.
export const VANE_AT = 21.6;
export function weathervane() {
  const b = new Builder();
  const [gold, deep, pale] = ['#ffb428', '#c9781c', '#ffd080'];
  b.pole(0, -0.4, 0, 2.3, 0.08, deep);
  b.box(0, 0.3, 0, 2.0, 0.1, 0.1, deep);
  b.box(0, 0.3, 0, 0.1, 0.1, 2.0, deep);
  // Une plaque découpée, vue des deux côtés
  const plate = (pts, color, w = 0.1) => {
    for (let i = 1; i < pts.length - 1; i++) {
      const at = ([x, y], z) => [x, y + 1.5, z];
      b.tri(at(pts[0], w), at(pts[i], w), at(pts[i + 1], w), color, 0.6);
      b.tri(at(pts[0], -w), at(pts[i + 1], -w), at(pts[i], -w), color, 0.6);
    }
  };
  // Les plumes de la queue, le corps, le cou, puis la tête
  for (const [x, y, c] of [[-2.1, 1.0, deep], [-1.75, 1.75, gold], [-1.05, 2.2, pale]]) plate([[-0.5, 0.35], [x + 0.75, y - 0.9], [x, y], [x + 0.95, y - 0.15]], c, 0.09);
  plate([[0, 0.05], [0.75, 0.35], [0.95, 0.9], [0.4, 1.05], [-0.7, 1.0], [-0.95, 0.6], [-0.6, 0.15]], gold, 0.16);
  plate([[0.2, 0.8], [0.95, 0.75], [1.15, 1.7], [0.75, 1.75]], pale, 0.13);
  plate([[0.7, 1.55], [1.25, 1.5], [1.35, 1.95], [0.95, 2.1], [0.7, 1.9]], gold, 0.15);
  plate([[1.3, 1.6], [1.8, 1.7], [1.32, 1.88]], deep, 0.08);
  plate([[0.7, 1.95], [0.7, 2.4], [0.95, 2.15], [1.1, 2.5], [1.2, 2.12], [1.4, 2.3], [1.35, 1.9]], '#e2483c', 0.07);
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

// Le trois-mâts de Corbin : coque noire à bande claire, voiles carrées, et un chat sur le beaupré.
function corbin() {
  const b = new Builder();
  b.hull(14, 4.2, -1.3, 1.5, { side: '#26343d', stripe: '#e9dcc0', bottom: '#5a2f28', floor: '#b48a5c', bow: 0.75, sheer: 1.2, rail: 0.35 });
  b.box(-5.1, 1.9, 0, 2.6, 1.5, 3.0, '#6b4630', { top: 0.94 });
  for (const s of [-1, 1]) b.box(-5.1, 2.4, s * 1.5, 1.7, 0.6, 0.06, WARM, { glow: 1 });
  b.box(-6.38, 2.4, 0, 0.06, 0.6, 1.9, WARM, { glow: 1 });
  const square = (x, y, w, h, color) => {
    // Une voile carrée gonflée vers l'avant, en trois bandes
    const at = (k, s) => [x + 0.25 + Math.sin((0.15 + k * 0.85) * Math.PI) * 0.75, y + h * k, s * (w / 2) * (1 - 0.16 * k)];
    for (let i = 0; i < 3; i++) b.quad(at(i / 3, -1), at(i / 3, 1), at((i + 1) / 3, 1), at((i + 1) / 3, -1), shade(color, 0.88 + i * 0.07));
    b.box(x + 0.12, y + h, 0, 0.16, 0.16, w * 0.92, '#5a3f2b');
  };
  for (const [x, top, w] of [[-3.3, 8.6, 3.6], [0.3, 10.8, 4.6], [3.7, 9.4, 4.0]]) {
    b.pole(x, 1.5, 0, top, 0.13, '#5a3f2b');
    square(x, 2.9, w, top * 0.3, '#f6eedc');
    square(x, 3.2 + top * 0.3, w * 0.86, top * 0.27, '#f0e4cb');
    square(x, 3.5 + top * 0.57, w * 0.68, top * 0.2, '#f6eedc');
  }
  // Beaupré, foc et pavillon
  b.quad([6.2, 2.7, -0.1], [9.2, 3.9, -0.06], [9.2, 3.9, 0.06], [6.2, 2.7, 0.1], '#5a3f2b');
  b.quad([6.2, 2.9, 0.1], [9.2, 4.05, 0.06], [9.2, 4.05, -0.06], [6.2, 2.9, -0.1], '#7a5a3c');
  sail(b, [[8.9, 3.9, 0], [4.2, 9.0, 0], [5.0, 3.0, 0.3]], '#e9dcc0', 0.5);
  b.tri([0.3, 13.0, 0], [0.3, 12.2, 0], [-1.7, 12.6, 0.15], RED);
  // Le chat
  b.box(5.7, 2.75, 0.55, 0.75, 0.5, 0.42, '#d98a3c');
  b.box(6.1, 3.15, 0.55, 0.42, 0.42, 0.42, '#d98a3c');
  for (const s of [-1, 1]) b.tri([6.1, 3.55, 0.55 + s * 0.2], [6.1, 3.85, 0.55 + s * 0.16], [6.1, 3.55, 0.55 + s * 0.02], '#b86d28');
  b.box(5.25, 3.1, 0.55, 0.12, 0.75, 0.12, '#b86d28', { shift: -0.15 });
  lantern(b, -6.6, 3.7, 0, '#ffd98c', 0.62);
  return b.build();
}

export const shipModels = { barque, canot, voilier: () => voilier(false), cargo, paquebot, fantome: () => voilier(true), briseglace, pirogue, jonque, thonier, souveraine, corbin };
// Une bouteille couchée, avec sa lettre et son bouchon.
export function bottle() {
  const b = new Builder();
  b.loft([
    { x: -1.5, h: 0.5, w: 0.5, color: '#4fae8c' }, { x: -1.4, h: 0.62, w: 0.62, color: '#5cc29d' }, { x: 0.4, h: 0.62, w: 0.62, color: '#3f9a7a' },
    { x: 0.95, h: 0.24, w: 0.24, color: '#5cc29d' }, { x: 1.5, h: 0.22, w: 0.22, color: '#b98350' }, { x: 1.85, h: 0.24, w: 0.24, color: '#b98350' },
  ], 7);
  b.box(-0.5, 0.42, 0, 1.3, 0.3, 0.55, '#fff3d9', { glow: 0.35 });
  return b.build();
}

export const LANTERN_AT = { canot: [1.0, 2.8], barque: [-1.4, 4.8], voilier: [0.3, 9.3], cargo: [4.9, 4.5], paquebot: [4.8, 6.1], fantome: [-3.6, 1.7], briseglace: [3.2, 4.9], pirogue: [3.0, 1.9], jonque: [5.2, 3.2], thonier: [1.0, 9.0], souveraine: [8.6, 11.0], corbin: [-6.6, 4.2], bernique: [2.3, 6.3], traineau: [1.6, 1.9], ballon: [0, 1.9], avion: [2.1, 2.1], dirigeable: [3.3, 1.5], palace: [5.8, 1.6], felouque: [2.75, 2.5], char: [2.3, 1.6], roulotte: [3.0, 2.6], serail: [6.2, 3.6], gondole: [1.75, 1.9], aviron: [4.7, 1.2], catamaran: [2.2, 1.6], opera: [6.0, 2.7], ferblanc: [3.05, 1.8], grenouille: [2.35, 1.7], tortillard: [3.95, 2.45], boite: [5.8, 2.4] };
