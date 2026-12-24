// Les décors de fête de l'île (voir `feasts.js` pour leurs dates). Chacun donne `draw`, ce qui ne bouge pas,
// `lights`, ce qui brille, `parts`, ce qui remue, et `rockets`, les couleurs de ses fusées.
import { Builder, TAU, shade } from './models.js';
import { TREE, bulb, bulbs, garland, lightOf, tree } from './noel.js';

const CREAM = '#f3ead6';
const RED = '#d6433a';
const GOLD = '#ffd15c';
const HALO = [1, 0.8, 0.4];
const FRONT = 1.15; // de la tour, le côté que regarde l'écran d'accueil
const DOME = 19.9; // bas du toit de la lanterne
const RAIL = [2.5, 18.35]; // rayon et hauteur de la rambarde
const DOCK = 0.95;
const STAR = { at: [TREE[0], TREE[1] + 4.75, TREE[2]], color: HALO, size: 3.4 }; // au sommet du sapin
const YARD = [TREE[0], TREE[2]]; // la place du sapin, libre le reste de l'année

const radius = (y) => 2.55 - Math.pow(Math.max(0, (y - 2.9) / 14.5), 0.8);
const ground = (r) => (r < 4.5 ? 3.3 : r < 7.6 ? 3.3 - (r - 4.5) * 0.12 : 2.9 - (r - 7.6) * 0.6);
const round = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));

// Collé à la tour, face au large : x sort du mur, z file à gauche.
const onTower = (b, y, a, fn, out = 0.05) => b.place([Math.cos(a) * (radius(y) + out), y, Math.sin(a) * (radius(y) + out)], a, fn);
const onGrass = (b, x, z, turn, fn, scale) => b.place([x, ground(Math.hypot(x, z)) - 0.05, z], turn, fn, scale);

// Un contour [[z, y]] découpé dans du carton épais, tourné vers x.
function cutout(b, pts, thick, color, glow) {
  const [mz, my] = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  pts.forEach(([z, y], i) => {
    const [q, r] = pts[(i + 1) % pts.length];
    for (const x of [-thick / 2, thick / 2]) b.tri([x, my, mz], [x, y, z], [x, r, q], color, glow);
    b.quad([-thick / 2, y, z], [thick / 2, y, z], [thick / 2, r, q], [-thick / 2, r, q], shade(color, 0.8), glow);
  });
}
const heart = (s) => round(16, (a) => [16 * Math.sin(a) ** 3 * s, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s]);

// Une guirlande enroulée autour de la tour : [{ at, k }].
const spiral = (n, turns, from = 4.6, to = 16.4) => Array.from({ length: n }, (_, i) => {
  const y = from + (i / (n - 1)) * (to - from);
  const a = (i / (n - 1)) * TAU * turns + 0.6;
  return { a, y: y - Math.abs(Math.sin(i * 1.05)) * 0.3, k: i, at: [Math.cos(a) * (radius(y) + 0.2), y, Math.sin(a) * (radius(y) + 0.2)] };
});

// --- Nouvel an : l'enseigne de l'année ---------------------------------------------------------------

// Les sept bâtons de chaque chiffre : haut, haut gauche, haut droite, milieu, bas gauche, bas droite, bas.
const STICKS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
const STICK_AT = [[0, 1, 0], [-1, 0.5, 1], [1, 0.5, 1], [0, 0, 0], [-1, -0.5, 1], [1, -0.5, 1], [0, -1, 0]];
const SIGN = { top: 14.6, step: 2.5, out: 2.85 };
function yearSign(b, year) {
  const [c, s] = [Math.cos(FRONT), Math.sin(FRONT)];
  b.place([c * SIGN.out, 0, s * SIGN.out], FRONT, () => {
    b.box(0, SIGN.top - 3.5 * SIGN.step - 0.35, 0, 0.2, 4 * SIGN.step + 0.5, 2.1, '#1d3346');
    for (const z of [-1.1, 1.1]) b.box(0, SIGN.top - 3.5 * SIGN.step - 0.45, z, 0.34, 4 * SIGN.step + 0.7, 0.14, GOLD, { glow: 0.5 });
    for (const y of [5.6, 13]) b.box(-0.6, y, 0, 1.2, 0.2, 0.2, '#2f3a43');
    [...String(year)].forEach((n, i) => [...STICKS[n]].forEach((on, k) => {
      if (on === '0') return;
      const [side, up, tall] = STICK_AT[k];
      const y = SIGN.top - i * SIGN.step + up * 0.82;
      // Vu du large, la droite est du côté des z négatifs.
      b.box(0.16, y - (tall ? 0.37 : 0.12), -side * 0.56, 0.16, tall ? 0.74 : 0.24, tall ? 0.24 : 1.0, '#ffe7a3', { glow: 1 });
    }));
  });
}

// --- Les fêtes ---------------------------------------------------------------------------------------

// Une crêpe retombe sur ses bords.
function crepe(b, r, y, droop, seed = 0) {
  const at = (k, a) => [Math.cos(a) * r * k * (1 + 0.05 * Math.sin(a * 3 + seed)), y - droop * k * k * (0.8 + 0.3 * Math.sin(a * 5 + seed)), Math.sin(a) * r * k * (1 + 0.05 * Math.sin(a * 3 + seed))];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const [p, q] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    b.tri([0, y, 0], at(0.5, p), at(0.5, q), '#f6c26a', 0.35);
    b.quad(at(0.5, p), at(0.85, p), at(0.85, q), at(0.5, q), i % 3 ? '#f0b257' : '#dd9440', 0.35);
    b.quad(at(0.85, p), at(1, p), at(1, q), at(0.85, q), '#b8702c', 0.3);
  }
  for (const [k, a] of [[0.3, 1], [0.6, 2.4], [0.45, 4], [0.68, 5.3], [0.2, 5.8]]) {
    const [x, h, z] = at(k, a);
    b.box(x, h + 0.01, z, r * 0.13, 0.03, r * 0.13, '#c07f35');
  }
}
function crown(b, r, tall) {
  b.lathe(0, 0, [{ y: 0, r, color: '#e8a83c', glow: 0.45 }, { y: tall * 0.45, r: r * 1.04, color: GOLD, glow: 0.45 }], 16, { cap: false });
  round(8, (a, i) => {
    const p = (d, y, k = 1.04) => [Math.cos(a + d) * r * k, y, Math.sin(a + d) * r * k];
    b.tri(p(-TAU / 16, tall * 0.42), p(TAU / 16, tall * 0.42), p(0, tall, 1.14), GOLD, 0.55);
    const [x, , z] = p(0, 0, 1.14);
    b.box(x, tall - 0.05, z, 0.24, 0.24, 0.24, i % 2 ? '#ff7a6a' : '#8fe0ff', { glow: 0.8 });
    const [u, , v] = p(TAU / 16, 0, 1.06);
    b.box(u, tall * 0.14, v, 0.26, 0.26, 0.26, i % 2 ? '#3f7fc0' : RED, { glow: 0.5 });
  });
}
// Un poisson de papier, tenu par un bout de ruban adhésif.
function paperFish(b, s, color, ink = '#1b3a46') {
  const pts = [[-1.5, 0], [-1.05, 0.5], [-0.35, 0.72], [0.4, 0.55], [0.95, 0.16], [1.6, 0.66], [1.45, 0], [1.6, -0.66], [0.95, -0.16], [0.4, -0.55], [-0.35, -0.72], [-1.05, -0.5]].map(([z, y]) => [z * s, y * s]);
  cutout(b, pts, 0.05, color, 0.4);
  b.box(0.05, 0.1 * s, -0.95 * s, 0.05, 0.2 * s, 0.2 * s, ink);
  for (const z of [-0.45, 0, 0.45]) b.box(0.05, -0.28 * s, z * s, 0.04, 0.56 * s, 0.07 * s, ink);
  b.box(0.06, 0.5 * s, -0.1 * s, 0.05, 0.5 * s, 0.36 * s, '#fff3b0');
}
function pumpkin(b, r, mood = 0) {
  const seg = 14;
  const rib = (i) => (i % 2 ? 1 : 0.92);
  const levels = [[0, 0.5], [0.25, 0.93], [0.7, 1], [1.1, 0.8], [1.3, 0.35]];
  const p = (l, i) => { const a = (i / seg) * TAU; const k = levels[l][1] * rib(i % seg) * r; return [Math.cos(a) * k, levels[l][0] * r, Math.sin(a) * k]; };
  for (let l = 0; l < 4; l++) for (let i = 0; i < seg; i++) b.quad(p(l, i), p(l, i + 1), p(l + 1, i + 1), p(l + 1, i), ['#c9661c', '#e8802a', '#f0933a', '#e8802a'][l]);
  b.box(0, 1.2 * r, 0, 0.24 * r, 0.42 * r, 0.24 * r, '#5f8a45', { shift: 0.12 * r });
  // Le sourire, découpé et éclairé de l'intérieur.
  const on = (z, y) => [Math.sqrt(Math.max(0, 1.03 - z * z)) * r, y * r, z * r];
  for (const s of [-1, 1]) b.tri(on(s * 0.18, 0.78), on(s * 0.5, 0.78), on(s * (mood ? 0.2 : 0.36), 1.02), '#ffe08a', 1);
  for (let i = 0; i < 6; i++) {
    const [u, v] = [-0.54 + i * 0.18, -0.36 + i * 0.18];
    const curve = (z) => 0.36 + (mood ? -0.4 : 0.5) * z * z;
    b.quad(on(u, curve(u)), on(v, curve(v)), on(v, curve(v) + (i % 2 ? 0.1 : 0.24)), on(u, curve(u) + (i % 2 ? 0.24 : 0.1)), '#ffcf5c', 1);
  }
}
const PUMPKINS = [[-2.4, 5.8, 1.0, 1.2], [-0.9, 6.5, 0.62, 1.5], [-3.6, 6.4, 0.55, 1.7], [1.9, 5.2, 0.7, 1.0], [5.2, 4.6, 0.8, 0.8]];
const EGGS = ['#f59ab4', '#8fd0e8', '#ffd76a', '#a8d98a', '#c9a6ea', '#ff9d6c'];
const EGG_AT = [[1.4, 5.6], [-1.2, 6.8], [-3.9, 5.5], [4.4, 4.9], [5.6, 3.6], [-6.8, 0.4], [-0.4, 4.6], [2.5, 4.2], [-5.6, 5.2], [6.6, 0.4], [-6.4, -1.2], [4.8, -3.6], [0.6, -5.4], [-3.6, -4.9]];
function egg(b, x, z, s, i) {
  const y = ground(Math.hypot(x, z)) - 0.08;
  const c = EGGS[i % EGGS.length];
  b.lathe(x, z, [{ y, r: 0.3 * s, color: c }, { y: y + 0.3 * s, r: 0.52 * s, color: CREAM }, { y: y + 0.52 * s, r: 0.5 * s, color: c }, { y: y + 0.95 * s, r: 0.28 * s, color: c }, { y: y + 1.12 * s, r: 0.06 * s, color: c }], 8, { turn: i });
}
const PENNANTS = 7; // cordes de fanions, de la rambarde au rivage
const cord = (a, t) => {
  const r = RAIL[0] + (8.6 - RAIL[0]) * t;
  return [Math.cos(a) * r, RAIL[1] + (2.6 - RAIL[1]) * t - Math.sin(t * Math.PI) * 1.9, Math.sin(a) * r];
};
// Un nœud de ballons en cœur, attaché à la rambarde.
const BALLOONS = [[1.95, 3.4, '#ff6f7d'], [1.75, 5.0, '#ffb3c4'], [2.25, 4.6, '#e0405a']];
const FLOAT = 4.4; // leur distance à la tour

function wings(b, color, span) {
  for (const s of [-1, 1]) {
    b.tri([0.55, 0, 0], [0.2, 0, s * span * 0.62], [-0.65, 0, 0], color, 0.3, [[0, 0], [0.55, 0], [0, 0]]);
    b.tri([0.35, 0, s * span * 0.45], [-0.35, 0, s * span], [-0.8, 0, s * span * 0.3], shade(color, 0.86), 0.3, [[0.42, 0], [0.7, 0], [0.3, 0]]);
  }
}
// Un tour de phare : `r` et `y` de l'orbite, `v` sa vitesse.
const orbit = (r, y, v, a0) => (t) => {
  const a = a0 + t * v;
  return { at: [Math.cos(a) * r, y + Math.sin(t * 1.3 + a0) * 0.8, Math.sin(a) * r], turn: a + (v > 0 ? Math.PI / 2 : -Math.PI / 2) };
};

export const DECORS = {
  nouvelan: {
    draw: (b, year) => {
      yearSign(b, year);
      tree(b);
      for (const o of bulbs().slice(50)) bulb(b, o);
      for (const { a, y, k } of spiral(40, 5)) if (Math.abs(((a - FRONT + Math.PI) % TAU) - Math.PI) > 0.55) onTower(b, y, a, () => b.box(0, 0, 0, 0.2, 0.24, 0.2, k % 2 ? GOLD : '#ffffff', { glow: 1 }));
      // Un cotillon sur le toit
      b.lathe(0, 0, [{ y: DOME + 0.6, r: 1.6, color: '#7a4fb0' }, { y: DOME + 1.9, r: 0.95, color: GOLD }, { y: DOME + 2.5, r: 0.68, color: '#7a4fb0' }, { y: DOME + 3.9, r: 0.08, color: GOLD }], 12);
      b.lathe(0, 0, [{ y: DOME + 3.7, r: 0.1, color: '#ffffff' }, { y: DOME + 4.0, r: 0.42, color: '#ffffff' }, { y: DOME + 4.35, r: 0.1, color: '#ffffff' }], 7);
    },
    lights: () => [
      ...bulbs().slice(50).map((b, i) => ({ at: b.at, color: lightOf(b), size: 1.15, blink: i * 2.1 })),
      ...[0, 1, 2, 3].map((i) => ({ at: [Math.cos(FRONT) * 3.3, SIGN.top - i * SIGN.step, Math.sin(FRONT) * 3.3], color: HALO, size: 4.6, soft: 0.5 })),
      STAR,
    ],
    rockets: [[1, 0.8, 0.35], [1, 0.45, 0.5], [0.5, 0.8, 1], [0.6, 1, 0.65], [1, 0.95, 0.85]],
  },
  rois: {
    draw: (b) => {
      b.place([0, DOME - 0.1, 0], 0, () => crown(b, 2.15, 1.9));
      // La galette sur le quai, sa part en moins, et la fève
      b.place([-1.5, DOCK, 9.6], 0.3, () => {
        const [n, r] = [18, 1.35];
        for (let i = 2; i < n; i++) {
          const [p, q] = [(i / n) * TAU, ((i + 1) / n) * TAU];
          const at = (a, k, y) => [Math.cos(a) * r * k, y, Math.sin(a) * r * k];
          b.tri([0, 0.52, 0], at(p, 0.9, 0.44), at(q, 0.9, 0.44), i % 2 ? '#d9963c' : '#e9b257');
          b.quad(at(p, 0.9, 0.44), at(p, 1, 0.22), at(q, 1, 0.22), at(q, 0.9, 0.44), '#b8722c');
          b.quad(at(p, 1, 0.22), at(p, 0.94, 0), at(q, 0.94, 0), at(q, 1, 0.22), '#c98434');
        }
        for (const a of [(2 / n) * TAU, TAU]) b.quad([0, 0, 0], [0, 0.52, 0], [Math.cos(a) * r * 0.95, 0.4, Math.sin(a) * r * 0.95], [Math.cos(a) * r * 0.95, 0, Math.sin(a) * r * 0.95], '#ffe6a8');
        b.place([1.0, 0.05, 0.36], 0.5, () => { b.box(0, 0, 0, 0.42, 0.16, 0.2, '#ffffff', { glow: 0.3 }); b.tri([0, 0.16, 0], [0, 0.55, 0], [0.26, 0.2, 0], '#3f7fc0'); });
      });
      // Une hermine royale au pied de la tour
      b.lathe(0, 0, [{ y: 3.3, r: 3.25, color: '#ffffff' }, { y: 4.0, r: 3.0, color: '#ffffff' }, { y: 4.25, r: 2.55, color: '#ffffff' }], 16, { cap: false });
      round(12, (a) => b.box(Math.cos(a) * 3.14, 3.62, Math.sin(a) * 3.14, 0.16, 0.3, 0.16, '#2b2f3a'));
      for (const { a, y, k } of spiral(34, 4)) onTower(b, y, a, () => b.box(0, 0, 0, 0.2, 0.24, 0.2, k % 3 ? GOLD : '#c86bd0', { glow: 1 }));
    },
    lights: () => [
      ...spiral(34, 4).filter((s) => s.k % 2).map((s) => ({ at: s.at, color: HALO, size: 1.1, blink: s.k * 1.7 })),
      ...round(4, (a) => ({ at: [Math.cos(a) * 2.4, DOME + 1.8, Math.sin(a) * 2.4], color: HALO, size: 1.8, blink: a * 3 })),
    ],
  },
  crepes: {
    draw: (b) => {
      b.place([0.1, 0, 0], 0, () => crepe(b, 2.9, DOME + 2.1, 1.5, 1));
      b.box(0.05, DOME + 2.08, 0.2, 0.75, 0.42, 0.6, '#fff0a8', { top: 0.86 }); // le beurre
      // La poêle sur le quai
      b.place([-1.7, DOCK, 9.6], 0.35, () => {
        b.lathe(0, 0, [{ y: 0.35, r: 1.1, color: '#2b2f38' }, { y: 0.62, r: 1.45, color: '#3a404c' }], 14, { cap: false });
        b.lathe(0, 0, [{ y: 0.3, r: 1.1, color: '#20242c' }, { y: 0.36, r: 1.1, color: '#20242c' }], 14);
        b.box(2.2, 0.55, 0, 1.8, 0.16, 0.26, '#8a6242');
        for (let i = 0; i < 5; i++) b.box(Math.cos(i * 1.25) * 0.6, 0, Math.sin(i * 1.25) * 0.6, 0.26, 0.3, 0.26, i % 2 ? '#ff9a3c' : '#ffcf5c', { glow: 1 });
      });
      // La pile, à la place du sapin
      onGrass(b, ...YARD, 0, () => {
        b.lathe(0, 0, [{ y: 0, r: 1.6, color: '#ffffff' }, { y: 0.16, r: 1.9, color: '#dfe9ee' }], 14);
        for (let i = 0; i < 9; i++) b.lathe(Math.sin(i * 2.3) * 0.08, Math.cos(i * 1.7) * 0.08, [{ y: 0.18 + i * 0.2, r: 1.38, color: '#b8702c', glow: 0.2 }, { y: 0.34 + i * 0.2, r: 1.42, color: i % 2 ? '#f0b257' : '#f6c26a', glow: 0.35 }], 14, { turn: i });
        b.box(0, 1.95, 0, 0.6, 0.34, 0.5, '#fff0a8', { top: 0.84 });
      });
    },
    lights: () => [{ at: [-1.7, 1.2, 9.6], color: [1, 0.6, 0.25], size: 3, soft: 0.6, flame: true }],
    parts: [{
      key: 'crepe', make: (b) => crepe(b, 1.15, 0, 0.12, 4),
      // Une vraie volée toutes les trois secondes, un tour et demi en l'air.
      pose: (t) => {
        const k = Math.min(1, ((t % 3.2) / 3.2) * 2.4);
        return { at: [-1.7, DOCK + 0.5 + Math.sin(k * Math.PI) * 4.2, 9.6], tip: k * Math.PI * 3 };
      },
    }],
  },
  coeurs: {
    draw: (b) => {
      for (const { a, y, k } of spiral(30, 4)) onTower(b, y, a, () => cutout(b, heart(k % 2 ? 0.017 : 0.022), 0.12, ['#ff6f7d', '#ffd0d8', '#ff9db0'][k % 3], 0.9), 0.1);
      onTower(b, 11, FRONT, () => cutout(b, heart(0.085), 0.4, '#e0405a', 0.55), 0.35);
      for (const [a, up] of BALLOONS) b.quad([Math.cos(a) * RAIL[0], RAIL[1], Math.sin(a) * RAIL[0]], [Math.cos(a) * RAIL[0] + 0.04, RAIL[1], Math.sin(a) * RAIL[0]], [Math.cos(a) * FLOAT + 0.05, RAIL[1] + up - 1, Math.sin(a) * FLOAT], [Math.cos(a) * FLOAT, RAIL[1] + up - 1, Math.sin(a) * FLOAT], '#fff3d9');
      onGrass(b, ...YARD, -0.4, () => { b.box(0, 0.75, 0, 2.6, 0.14, 0.9, '#a8672f'); b.box(0, 1.3, -0.5, 2.6, 0.7, 0.12, '#b8743a'); for (const x of [-1.1, 1.1]) b.box(x, 0, 0, 0.14, 0.76, 0.8, '#7a4a2c'); });
    },
    lights: () => spiral(30, 4).filter((s) => s.k % 2 === 0).map((s) => ({ at: s.at, color: [1, 0.5, 0.58], size: 1.4, blink: s.k * 1.3 })),
    parts: BALLOONS.map(([a, up, color], i) => ({
      key: `ballon-${i}`, make: (b) => cutout(b, heart(0.075), 0.7, color, 0.35),
      pose: (t) => ({ at: [Math.cos(a) * FLOAT + Math.sin(t * 0.7 + i * 2) * 0.25, RAIL[1] + up + Math.sin(t * 1.1 + i) * 0.18, Math.sin(a) * FLOAT + Math.cos(t * 0.6 + i) * 0.25], turn: FRONT + Math.sin(t * 0.5 + i * 2) * 0.4 }),
    })),
  },
  poisson: {
    draw: (b) => {
      onTower(b, 10.2, FRONT - 0.1, () => paperFish(b, 2.3, '#ffd15c'), 1.0);
      onTower(b, 6.4, FRONT + 0.5, () => paperFish(b, 1.0, '#ff9d8a'), 0.35);
      onTower(b, 14.4, FRONT + 0.3, () => paperFish(b, 0.95, '#8fd0e8'), 0.4);
      b.place([-4.65, 4.05, 3.78], 1.89, () => paperFish(b, 0.8, '#fff6e2'));
      b.place([3.3, 2.9, 8.2], 1.42, () => paperFish(b, 0.5, '#a8d98a'));
    },
    lights: () => [],
    // Une pêche accrochée à la rambarde : chaque poisson pend au bout de son fil.
    parts: round(7, (a, i) => ({
      key: `peche-${i}`, make: (b) => {
        const long = 1.6 + (i % 3) * 1.1;
        b.box(0, -long, 0, 0.05, long, 0.05, '#f3ead6');
        b.place([0, -long - 0.5, 0], 0, () => paperFish(b, 0.72, ['#ff9d8a', '#ffd15c', '#8fd0e8', '#fff6e2', '#c9a6ea'][i % 5]));
      },
      pose: (t) => ({ at: [Math.cos(a) * 2.75, RAIL[1] - 0.2, Math.sin(a) * 2.75], turn: a + Math.sin(t * 0.8 + i) * 0.5, roll: Math.sin(t * 1.4 + i * 1.7) * 0.16 }),
    })),
    stern: (b) => paperFish(b, 0.95, '#ffd15c'),
  },
  paques: {
    draw: (b) => {
      EGG_AT.forEach(([x, z], i) => egg(b, x, z, 0.85 + (i % 3) * 0.25, i));
      // Un nid, et l'œuf que personne n'a su cacher
      onGrass(b, ...YARD, 0, () => {
        b.lathe(0, 0, [{ y: 0, r: 1.5, color: '#8a6a3c' }, { y: 0.55, r: 1.75, color: '#b8934f' }, { y: 0.7, r: 1.4, color: '#a07c40' }, { y: 0.35, r: 0.9, color: '#7a5a34' }], 13, { cap: true });
        b.lathe(0, 0, [{ y: 0.3, r: 0.8, color: '#f59ab4' }, { y: 1.1, r: 1.25, color: CREAM }, { y: 1.6, r: 1.22, color: '#8fd0e8' }, { y: 2.1, r: 1.0, color: CREAM }, { y: 2.6, r: 0.66, color: '#f59ab4' }, { y: 3.0, r: 0.16, color: '#f59ab4' }], 13);
      });
      for (const { a, y, k } of spiral(30, 4)) onTower(b, y, a, () => b.lathe(0, 0, [{ y: -0.12, r: 0.1, color: EGGS[k % 6], glow: 0.7 }, { y: 0.06, r: 0.16, color: EGGS[k % 6], glow: 0.7 }, { y: 0.26, r: 0.04, color: EGGS[k % 6], glow: 0.7 }], 6));
    },
    lights: () => [],
    // Les cloches reviennent, à tire-d'aile.
    parts: [[5.6, 21, 0.42, 0, 1], [6.8, 18.5, 0.36, 2.2, 0.8], [6.2, 23.5, 0.4, 4.1, 0.65]].map(([r, y, v, a0, s], i) => ({
      key: `cloche-${i}`, wing: 9, scale: s, make: (b) => {
        b.lathe(0, 0, [{ y: -1.5, r: 1.0, color: '#d9a441' }, { y: -1.3, r: 0.86, color: GOLD }, { y: -0.5, r: 0.56, color: GOLD }, { y: -0.05, r: 0.2, color: '#d9a441' }], 11);
        b.box(0, -1.8, 0, 0.26, 0.4, 0.26, '#8a5f2c');
        b.box(0, -0.1, 0, 0.16, 0.3, 0.7, RED);
        wings(b, '#ffffff', 2.5);
      }, pose: orbit(r, y, v, a0),
    })),
  },
  juillet: {
    draw: (b) => {
      for (let i = 0; i < PENNANTS; i++) {
        const a = FRONT + 0.45 + (i / PENNANTS) * TAU;
        for (let k = 0; k < 10; k++) {
          const [p, q] = [cord(a, k / 10), cord(a, (k + 1) / 10)];
          b.quad(p, q, [q[0], q[1] + 0.06, q[2]], [p[0], p[1] + 0.06, p[2]], '#fff6e2');
          const m = p.map((v, j) => (v + q[j]) / 2);
          // Un peu de travers, pour se montrer de partout.
          const [u, v] = [Math.sin(a) * 0.5, -Math.cos(a) * 0.5];
          b.tri([p[0] * 0.7 + q[0] * 0.3 + u, p[1] * 0.7 + q[1] * 0.3, p[2] * 0.7 + q[2] * 0.3 + v], [p[0] * 0.3 + q[0] * 0.7 - u, p[1] * 0.3 + q[1] * 0.7, p[2] * 0.3 + q[2] * 0.7 - v], [m[0], m[1] - 1.4, m[2]], ['#4a80e8', '#ffffff', '#f0564a'][k % 3], 0.55);
        }
      }
      onTower(b, 12.2, FRONT, () => {
        for (const [r, c, x] of [[1.25, '#e2483e', 0], [0.85, '#ffffff', 0.08], [0.45, '#3a6fd0', 0.16]]) b.place([x, 0, 0], 0, () => cutout(b, round(18, (a) => [Math.sin(a) * r, Math.cos(a) * r]), 0.12, c, 0.35));
        for (const [z, c] of [[-0.4, '#3a6fd0'], [0, '#ffffff'], [0.4, '#e2483e']]) b.quad([-0.02, -0.9, z - 0.17], [-0.02, -0.9, z + 0.17], [0, -2.5, z * 1.6 + 0.17], [0, -2.5, z * 1.6 - 0.17], c, 0.3);
      }, 0.3);
      // Le parquet du bal, son accordéon et ses lampions
      onGrass(b, ...YARD, 0.3, () => { b.box(0, 0, 0, 3.4, 0.22, 2.4, '#b98a5b', { topColor: '#d3a672' }); for (const x of [-1.6, 1.6]) for (const z of [-1.1, 1.1]) b.pole(x, 0.2, z, 2.3, 0.06, '#7a5a3c'); b.box(0.4, 0.22, 0, 0.7, 0.6, 0.4, RED); b.box(-0.1, 0.24, 0, 0.35, 0.52, 0.36, '#2b2f38'); });
    },
    lights: () => [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ at: [YARD[0] + x * 1.5, 5.7, YARD[1] + z * 1.1], color: HALO, size: 2.2, blink: x + z * 2 }))),
    rockets: [[0.35, 0.55, 1], [1, 0.96, 0.9], [1, 0.32, 0.28]],
  },
  ete: {
    draw: (b) => {
      // Les lunettes, sur le nez de la tour
      onTower(b, 14.7, FRONT, () => b.place([0, 0, 0], 0, () => {
        for (const s of [-1, 1]) {
          b.place([0.1, 0, s * 0.98], 0, () => { cutout(b, round(12, (a) => [Math.cos(a) * 0.92, Math.sin(a) * 0.66 * (Math.sin(a) > 0 ? 0.75 : 1)]), 0.24, '#e8743b', 0.2); });
          b.place([0.24, 0, s * 0.98], 0, () => cutout(b, round(12, (a) => [Math.cos(a) * 0.74, Math.sin(a) * 0.5 * (Math.sin(a) > 0 ? 0.75 : 1)]), 0.06, '#1b2430', 0));
          b.quad([0.29, 0.22, s * 0.98 - 0.3], [0.29, 0.22, s * 0.98 - 0.02], [0.29, -0.18, s * 0.98 + 0.1], [0.29, -0.18, s * 0.98 - 0.12], '#9fc4d8', 0.4);
          b.box(-0.9, 0.05, s * 1.85, 2.0, 0.2, 0.14, '#e8743b');
        }
        b.box(0.1, 0.1, 0, 0.2, 0.2, 0.5, '#e8743b', { glow: 0.2 });
      }, 1.35), 0.55);
      // La bouée, au pied
      const tube = (a, k) => [Math.cos(a) * (3.35 + Math.cos(k) * 0.55), 4.1 + Math.sin(k) * 0.55, Math.sin(a) * (3.35 + Math.cos(k) * 0.55)];
      for (let i = 0; i < 24; i++) for (let k = 0; k < 7; k++) {
        const [a, c, u, v] = [(i / 24) * TAU, ((i + 1) / 24) * TAU, (k / 7) * TAU, ((k + 1) / 7) * TAU];
        b.quad(tube(a, u), tube(c, u), tube(c, v), tube(a, v), Math.floor(i / 3) % 2 ? '#ffffff' : RED);
      }
      // Parasol, chaise longue et serviette
      onGrass(b, ...YARD, 0.4, () => {
        b.pole(0, 0, 0, 3.2, 0.07, '#f3ead6');
        round(10, (a, i) => { const p = (d, r, y) => [Math.cos(a + d) * r, y, Math.sin(a + d) * r]; b.tri([0, 3.5, 0], p(0, 1.95, 2.65), p(TAU / 10, 1.95, 2.65), i % 2 ? '#ffffff' : '#f2b53c', 0.1); });
        b.box(0.5, 0.35, 1.2, 1.9, 0.1, 0.8, '#3f9ab0'); b.box(-0.7, 0.4, 1.2, 0.1, 1.05, 0.8, '#3f9ab0', { shift: -0.5 });
        for (const x of [-0.3, 1.3]) b.box(x, 0, 1.2, 0.1, 0.36, 0.78, '#b98a5b');
      });
      b.box(1.4, DOCK, 9.6, 2.2, 0.05, 1.0, '#e0525c'); for (const x of [0.7, 1.4, 2.1]) b.box(x, DOCK + 0.02, 9.6, 0.24, 0.05, 1.0, '#ffffff');
      // Un phare de sable, à l'échelle du gardien
      onGrass(b, 1.5, 5.9, 0, () => { b.lathe(0, 0, [{ y: 0, r: 0.95, color: '#d9b878' }, { y: 0.35, r: 0.62, color: '#e6c88c' }], 10); b.lathe(0, 0, [{ y: 0.3, r: 0.4, color: '#e6c88c' }, { y: 1.35, r: 0.26, color: '#d9b878' }, { y: 1.42, r: 0.4, color: '#e6c88c' }, { y: 1.6, r: 0.22, color: '#d9b878' }, { y: 1.95, r: 0.03, color: '#e6c88c' }], 9); b.tri([0, 1.9, 0], [0, 2.35, 0], [0.4, 2.12, 0], RED); });
    },
    lights: () => [],
    parts: [{
      key: 'flamant', scale: 1.25, make: (b) => {
        const pink = '#ff8fa8';
        const tube = (a, k) => [Math.cos(a) * (0.95 + Math.cos(k) * 0.36), 0.3 + Math.sin(k) * 0.36, Math.sin(a) * (0.95 + Math.cos(k) * 0.36)];
        for (let i = 0; i < 14; i++) for (let k = 0; k < 6; k++) b.quad(tube((i / 14) * TAU, (k / 6) * TAU), tube(((i + 1) / 14) * TAU, (k / 6) * TAU), tube(((i + 1) / 14) * TAU, ((k + 1) / 6) * TAU), tube((i / 14) * TAU, ((k + 1) / 6) * TAU), i % 2 ? pink : '#ffa3b8');
        for (let i = 0; i < 6; i++) b.box(1.05 + Math.sin(i * 0.75) * 0.3, 0.5 + i * 0.3, 0, 0.3, 0.36, 0.3, pink);
        b.box(1.05, 2.2, 0, 0.55, 0.42, 0.4, pink); b.box(1.45, 2.16, 0, 0.34, 0.26, 0.26, '#2b2f38', { top: 0.7 });
      },
      pose: (t) => ({ at: [-1.4 + Math.sin(t * 0.23) * 0.5, 0.05 + Math.sin(t * 1.1) * 0.12, 13.2], turn: 0.7 + Math.sin(t * 0.19) * 0.9, roll: Math.sin(t * 1.3) * 0.05 }),
    }],
  },
  halloween: {
    draw: (b) => {
      PUMPKINS.forEach(([x, z, s, turn], i) => onGrass(b, x, z, turn, () => pumpkin(b, s, i % 2)));
      b.place([-3.1, DOCK, 9.5], 1.3, () => pumpkin(b, 0.55, 1));
      // Un chapeau de sorcière, penché comme il se doit
      b.lathe(0, 0, [{ y: DOME + 0.55, r: 3.3, color: '#2b2340' }, { y: DOME + 0.8, r: 3.1, color: '#3a2f57' }, { y: DOME + 0.95, r: 1.75, color: '#f08a2c', glow: 0.35 }, { y: DOME + 1.5, r: 1.6, color: '#33294d' }, { y: DOME + 3.4, r: 0.8, color: '#2b2340' }], 13);
      b.place([0.3, DOME + 3.3, 0.1], 0, () => b.lathe(0, 0, [{ y: 0, r: 0.78, color: '#33294d' }, { y: 0.9, r: 0.4, color: '#2b2340' }], 9));
      b.place([0.75, DOME + 4.0, 0.2], 0, () => b.lathe(0, 0, [{ y: 0, r: 0.4, color: '#33294d' }, { y: 0.55, r: 0.05, color: '#2b2340' }], 7));
      for (const { a, y, k } of spiral(34, 4)) onTower(b, y, a, () => b.box(0, 0, 0, 0.2, 0.24, 0.2, k % 2 ? '#ff9a3c' : '#a97bff', { glow: 1 }));
    },
    lights: () => [
      ...PUMPKINS.map(([x, z, s, turn], i) => ({ at: [x + Math.cos(turn) * s, ground(Math.hypot(x, z)) + s * 0.7, z + Math.sin(turn) * s], color: [1, 0.62, 0.2], size: 3.2 * s, soft: 0.75, flame: true, beat: i })),
      ...spiral(34, 4).filter((s) => s.k % 2).map((s) => ({ at: s.at, color: s.k % 4 === 1 ? [1, 0.6, 0.25] : [0.68, 0.5, 1], size: 1.15, blink: s.k * 1.9 })),
    ],
    parts: [[4.4, 20.6, 0.9, 0], [5.6, 17, -0.7, 1.4], [3.9, 23, 1.1, 2.7], [6.6, 14.4, 0.6, 3.9], [5, 21.8, -0.95, 5]].map(([r, y, v, a0], i) => ({
      key: 'chauve-souris', wing: 13 + i, scale: 0.75 + (i % 3) * 0.12, make: (b) => {
        b.box(0, -0.2, 0, 0.75, 0.38, 0.34, '#2b2340', { top: 0.7 });
        b.box(0.42, -0.02, 0, 0.32, 0.3, 0.32, '#3a2f57');
        for (const s of [-1, 1]) { b.box(0.46, 0.26, s * 0.1, 0.08, 0.2, 0.08, '#3a2f57', { top: 0.2 }); b.box(0.59, 0.08, s * 0.08, 0.04, 0.07, 0.07, '#ffcf5c', { glow: 1 }); }
        wings(b, '#4a3d6e', 2.1);
      }, pose: orbit(r, y, v, a0),
    })),
  },
  noel: {
    draw: garland,
    lights: () => [...bulbs().filter((_, i) => i % 2 === 0).map((b, i) => ({ at: b.at, color: lightOf(b), size: 1.15, blink: i * 2.1 })), STAR],
  },
};
export const buildDecor = (id, year) => {
  const b = new Builder();
  DECORS[id].draw(b, year);
  return b.build();
};
export const buildPart = (part) => {
  const b = new Builder();
  part.make(b);
  return b.build();
};
