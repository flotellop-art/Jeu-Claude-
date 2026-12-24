// « Le ravalement » : peindre la tour soi-même, carreau par carreau. Ici, les règles : les pots, les outils, les pochoirs,
// le carreau qu'on touche, et la robe qu'on garde. L'écran est dans ravalement.js.
import { makeRng } from './rng.js';
import { cleanTitle } from './airs.js';

const TAU = Math.PI * 2;
// Le fût de la tour : la hauteur de son pied, la sienne, et son rayon du pied (0) à la galerie (1).
export const SHAFT = { y0: 2.9, h: 14.5, R: (t) => 2.55 - Math.pow(t, 0.8) };
const FOOT = SHAFT.y0 + 0.5; // la peinture commence au-dessus du socle
const TALL = SHAFT.h - 0.5;
const TOP = SHAFT.y0 + SHAFT.h;

export const COLS = 24;
export const ROWS = 26;
export const ROBES_MOST = 12;
export const ROBE_LONG = 24; // lettres d'un nom

export const POTS = [
  ['Crème', '#f3ead6'], ['Écume', '#fdfbf4'], ['Encre', '#23293a'], ['Ardoise', '#8792a1'],
  ['Rouge phare', '#d6433a'], ['Lie-de-vin', '#8a2f41'], ['Mandarine', '#f0803a'], ['Citron', '#ffc93c'],
  ['Pomme', '#8cc152'], ['Sapin', '#23694b'], ['Lagon', '#2fa9a2'], ['Ciel', '#93d2ec'],
  ['Marine', '#24508f'], ['Violette', '#6b509f'], ['Dragée', '#f49bb2'], ['Goudron', '#7a5236'],
].map(([name, color]) => ({ name, color }));

const nth = (k, i) => k * COLS + (((i % COLS) + COLS) % COLS);
export const gridOf = (rows) => Uint8Array.from(rows.join(''), (c) => parseInt(c, 16));
export const rowsOf = (grid) => Array.from({ length: ROWS }, (_, k) => Array.from(grid.subarray(k * COLS, (k + 1) * COLS), (v) => v.toString(16)).join(''));

// Un coup de pinceau n'est jamais tout à fait égal au précédent.
export const wash = (n) => 0.955 + ((n * 7 + Math.floor(n / COLS) * 3) % 5) * 0.022;

// --- Les outils ---------------------------------------------------------------------------

// Un dessin par ligne, de haut en bas. Un dièse, une touche de peinture.
const CUT = {
  coeur: ['Cœur', '.##.##. ####### ####### .#####. ..###.. ...#...'],
  etoile: ['Étoile', '...#... ...#... ####### .#####. ..###.. .##.##. .#...#.'],
  ancre: ['Ancre', '..###.. ..#.#.. ..###.. ...#... .#####. ...#... #..#..# ##.#.## .#####.'],
  poisson: ['Poisson', '..#####...# .#.#####.## ########### .#######.## ..#####...#'],
  voilier: ['Voilier', '...#.... ...##... ...###.. ...####. ...#.... ######## .######.'],
  fleur: ['Fleur', '#.#.# ##### ##### .###. ..#.. #.#.# .###. ..#..'],
  lune: ['Lune', '..###. .###.. ###... ###... ###... .###.. ..###.'],
  soleil: ['Soleil', '....#.... .#.....#. ...###... ..#####.. #.#####.# ..#####.. ...###... .#.....#. ....#....'],
  goeland: ['Goéland', '.##...##. #..#.#..# ....#....'],
  phare: ['Phare', '..#.. .###. .#.#. ##### .###. .#.#. .###. .#.#. .###. #####'],
  chat: ['Chat', '#.....# ##...## ####### #.###.# ####### .#.#.#. ..###..'],
};
export const STENCILS = Object.entries(CUT).map(([id, [name, art]]) => {
  const lines = art.split(' ');
  const wide = Math.max(...lines.map((l) => l.length));
  const dots = lines.flatMap((l, y) => [...l].flatMap((c, x) => (c === '#' ? [[x - Math.floor(wide / 2), Math.floor(lines.length / 2) - y]] : [])));
  return { id, name, wide, tall: lines.length, lines, dots };
});
export const stencilOf = (id) => STENCILS.find((s) => s.id === id) ?? STENCILS[0];

export const TOOLS = { pinceau: 'Pinceau', rouleau: 'Rouleau', anneau: 'Anneau', seau: 'Seau', pochoir: 'Pochoir' };
export const AROUND = [1, 2, 3, 4, 6]; // combien de fois un geste se répète autour de la tour

// Les carreaux que touche un outil posé sur (k, i). Vus de dehors, les pans se comptent de droite à gauche.
export function reach({ tool, stencil, around = 1 }, k, i, grid) {
  const out = new Set();
  const add = (row, col) => row >= 0 && row < ROWS && out.add(nth(row, col));
  for (let r = 0; r < around; r++) {
    const at = i + (r * COLS) / around;
    if (tool === 'rouleau') for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) add(k + a, at + b);
    else if (tool === 'anneau') for (let c = 0; c < COLS; c++) add(k, c);
    else if (tool === 'pochoir') for (const [x, y] of stencilOf(stencil).dots) add(k + y, at - x);
    else if (tool === 'seau') flood(grid, nth(k, at), out);
    else add(k, at);
  }
  return [...out];
}
// Tout ce qui se touche et porte la même couleur, en faisant le tour.
function flood(grid, from, out) {
  const color = grid[from];
  const todo = [from];
  while (todo.length) {
    const n = todo.pop();
    if (out.has(n) || grid[n] !== color) continue;
    out.add(n);
    const [k, i] = [Math.floor(n / COLS), n % COLS];
    todo.push(nth(k, i + 1), nth(k, i - 1));
    if (k) todo.push(nth(k - 1, i));
    if (k < ROWS - 1) todo.push(nth(k + 1, i));
  }
}
// Peint `cells` et rend ceux qui ont vraiment changé.
export function dab(grid, cells, pot) {
  const fresh = cells.filter((n) => grid[n] !== pot);
  for (const n of fresh) grid[n] = pot;
  return fresh;
}

// --- Le carreau touché -----------------------------------------------------------------------

// Le rayon qui part de `o` vers `d` touche la tour : { k, i }, ou { roof: true }, ou rien.
export function touched(o, d) {
  const flat = d.x * d.x + d.z * d.z;
  if (flat < 1e-9) return null;
  const mid = -(o.x * d.x + o.z * d.z) / flat; // au plus près de l'axe
  const near = Math.hypot(o.x + d.x * mid, o.z + d.z * mid);
  if (mid < 0 || near > 2.6) return null;
  const half = Math.sqrt((2.6 * 2.6 - near * near) / flat);
  const solid = (y) => (y < FOOT ? 3 : y < TOP - 0.02 ? SHAFT.R((y - SHAFT.y0) / SHAFT.h) + 0.01 : y < TOP + 1.05 ? 2.5 : y < TOP + 2.45 ? 1.35 : y < TOP + 2.7 ? 1.8 : y < TOP + 3.6 ? 1.75 - (y - TOP - 2.7) : y < TOP + 4 ? 0.85 - (y - TOP - 3.6) * 1.6 : 0);
  const steps = 90;
  for (let j = 0; j <= steps; j++) {
    const s = mid - half + (half * j) / steps;
    const [x, y, z] = [o.x + d.x * s, o.y + d.y * s, o.z + d.z * s];
    if (Math.hypot(x, z) > solid(y)) continue;
    if (y > TOP + 2.45) return { roof: true };
    if (y < FOOT || y >= TOP - 0.5) return null;
    const turn = (Math.atan2(z, x) / TAU + 1) % 1;
    return { k: Math.min(ROWS - 1, Math.floor(((y - FOOT) / TALL) * ROWS)), i: Math.floor(turn * COLS) % COLS };
  }
  return null;
}
// Le milieu d'un carreau, dans le monde.
export function centre(k, i, out = 0) {
  const t = (k + 0.5) / ROWS;
  const a = ((i + 0.5) / COLS) * TAU;
  const r = SHAFT.R(t) + out;
  return [Math.cos(a) * r, FOOT + TALL * t, Math.sin(a) * r];
}

// --- Une robe ------------------------------------------------------------------------------------

export const blankRobe = (id, name) => ({ id, name, rows: Array(ROWS).fill('1'.repeat(COLS)), cap: 4 });
export const bareRobe = ({ name, rows, cap }) => ({ name, rows, cap });
export const plainRobe = ({ rows }) => rows.every((r) => r === rows[0]) && new Set(rows[0]).size === 1;

// Une robe venue d'une sauvegarde ou d'un message. Tout ce qui ne se peint pas est refusé.
export function readRobe(raw, i = 0) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.rows) || raw.rows.length !== ROWS) return null;
  if (!raw.rows.every((r) => typeof r === 'string' && r.length === COLS && /^[0-9a-f]+$/.test(r))) return null;
  const id = typeof raw.id === 'string' && /^r[0-9a-z]{1,12}$/.test(raw.id) ? raw.id : `r${i}`;
  return { id, name: cleanTitle(typeof raw.name === 'string' ? raw.name : '').trim() || 'Ma tour', rows: [...raw.rows], cap: POTS[raw.cap] ? Number(raw.cap) : 4 };
}
// Toutes celles d'une sauvegarde, chacune avec un nom à elle pour la machine.
export function readRobes(list) {
  const out = [];
  for (const robe of list.map(readRobe)) {
    if (!robe || out.length >= ROBES_MOST) continue;
    while (out.some((r) => r.id === robe.id)) robe.id = `${robe.id.slice(0, 10)}b${out.length}`;
    out.push(robe);
  }
  return out;
}

const dim = (hex, k) => `#${[1, 3, 5].map((c) => Math.min(255, Math.round(parseInt(hex.slice(c, c + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`;
// La même, telle que le reste du jeu porte ses robes (voir paint.js).
export function coatFrom(robe) {
  const { color } = POTS[robe.cap];
  return { id: robe.id, name: robe.name, text: 'Peinte à la main, sans jamais regarder en bas.', draw: 'carreaux', own: robe, grid: gridOf(robe.rows), colors: [POTS[parseInt(robe.rows[0][0], 16)].color, color], cap: [dim(color, 0.66), color, dim(color, 0.9)] };
}
// La pastille : la face de la tour, en douze lignes.
export function robeSwatch({ rows }) {
  const wide = 14;
  const lines = Array.from({ length: 13 }, (_, y) => {
    const row = rows[ROWS - 1 - y * 2];
    const stops = [];
    for (let x = 0; x < wide; x++) {
      const { color } = POTS[parseInt(row[(6 + wide / 2 - 1 - x + COLS) % COLS], 16)];
      const last = stops.at(-1);
      if (last?.[0] === color) last[2] = x + 1;
      else stops.push([color, x, x + 1]);
    }
    return `linear-gradient(90deg, ${stops.map(([c, a, b]) => `${c} ${((a / wide) * 100).toFixed(1)}% ${((b / wide) * 100).toFixed(1)}%`).join(', ')}) 0 ${((y / 12) * 100).toFixed(1)}% / 100% 8.2% no-repeat`;
  });
  return lines.join(', ');
}

// --- Au hasard -------------------------------------------------------------------------------------

const TRIOS = [[0, 4, 12], [1, 12, 7], [12, 1, 6], [9, 0, 4], [10, 1, 6], [14, 1, 5], [13, 7, 1], [2, 7, 1], [11, 1, 12], [15, 0, 9], [3, 1, 4], [8, 1, 9], [1, 14, 10], [7, 2, 4], [0, 10, 6], [5, 14, 7]];
const zig = (i, n) => Math.abs(((i % n) + n) % n - n / 2);
const GROUNDS = {
  bandes: (k, i, n) => Math.floor(k / n) % 2,
  chevrons: (k, i, n) => Math.floor((k + zig(i, 8)) / n) % 2,
  torsade: (k, i, n) => Math.floor((((n % 2 ? i + k : i - k) % 6) + 6) % 6 / 3),
  damier: (k, i) => (Math.floor(k / 3) + Math.floor(i / 3)) % 2,
  pois: (k, i) => (k % 5 < 2 && (i + (Math.floor(k / 5) % 2) * 3) % 6 < 2 ? 1 : 0),
  mer: (k, i, n) => (k < 7 + n + Math.round(1.6 * Math.sin((i / COLS) * TAU * 3)) ? 1 : 0),
  uni: () => 0,
};
export function drawRobe(seed, id, name) {
  const rand = makeRng(seed);
  const trio = rand.pick(TRIOS);
  const ground = rand.pick(Object.keys(GROUNDS));
  const n = rand.int(2, 5);
  const grid = new Uint8Array(ROWS * COLS);
  for (let k = 0; k < ROWS; k++) for (let i = 0; i < COLS; i++) grid[nth(k, i)] = trio[GROUNDS[ground](k, i, n)];
  // Une frise en haut et en bas, puis un motif ou deux, posés sur une bande unie quand le fond est chargé.
  if (rand() < 0.6) for (const k of [0, ROWS - 1]) dab(grid, reach({ tool: 'anneau' }, k, 0), trio[2]);
  const busy = !['uni', 'mer', 'bandes'].includes(ground);
  if (ground === 'uni' || rand() < 0.62) {
    const art = rand.pick(STENCILS);
    const around = art.wide < 8 && rand() < 0.6 ? 3 : 2;
    for (const k of ground === 'uni' || (!busy && rand() < 0.4) ? [7, 18] : [ground === 'mer' ? 18 : 13]) {
      if (busy) for (let r = -1; r <= art.tall; r++) dab(grid, reach({ tool: 'anneau' }, k - Math.ceil(art.tall / 2) + 1 + r, 0), trio[r < 0 || r === art.tall ? 2 : 0]);
      dab(grid, reach({ tool: 'pochoir', stencil: art.id, around }, k, 5 + (k === 18 ? COLS / around / 2 : 0)), busy ? trio[1] : trio[2]);
    }
  }
  return { id, name, rows: rowsOf(grid), cap: rand.pick([trio[1], trio[2]]) };
}
