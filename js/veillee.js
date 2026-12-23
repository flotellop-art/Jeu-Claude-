// « La Veillée » : la mer joue un air, et ta lumière en est le premier instrument. Rien ne s'y perd.
// Chaque note a sa lanterne, rangée du grave à l'aigu autour de l'île. Un feu follet saute de l'une à l'autre, en mesure.
import { TAU, clamp, dist, toward } from './space.js';
import { edge, talePlan } from './epilogue.js';
import { SEAS } from './seas.js';
import { SONG_IDS, songOf, unroll } from './songs.js';

// `gap` : le temps le plus court entre deux lanternes, sauf si l'air a le sien.
export const LEVELS = {
  doux: { name: 'Allure douce', gap: 0.85 },
  vif: { name: 'Allure vive', gap: 0.3 },
};
export const gapOf = (song, level) => songOf(song).gaps?.[level] ?? LEVELS[level].gap;
export const EARLY = 0.16; // la lumière peut quitter la lanterne un rien avant le temps
export const LATE = 0.24; // ou n'arriver qu'un rien après
export const BARS_AHEAD = 0.14; // secondes d'avance pour l'orchestre
export const GRADES = [0.6, 0.8, 0.95]; // part des notes pour une, deux et trois étoiles
const REST = 2.2; // secondes de silence après la dernière note
const BOW = 9; // puis le temps du salut
const ROOM = 17; // l'écart le plus large entre deux lanternes
const SPAN = [128, 412]; // d'un bout à l'autre du clavier, en degrés : le côté du port reste libre

// Du grave à l'aigu, la couleur suit l'arc-en-ciel.
export const RAINBOW = ['#e8503a', '#f07a35', '#f0a53c', '#e8cf4a', '#9ccf55', '#4fc48a', '#48b9c9', '#5a9ad8', '#7f82e0', '#a874d8', '#d168c4', '#e8628f'];
export const tintOf = (i, count) => Math.round((i / Math.max(1, count - 1)) * (RAINBOW.length - 1));

export const veilleePlan = ({ song }) => ({ ...talePlan(), sea: songOf(song).sea, special: 'veillee', weather: 'veillee', sky: { swell: 0.35, spot: 0.68 }, salt: 0x50a6 });

export const gradeOf = (share) => GRADES.filter((g) => share >= g - 1e-9).length;
export const starsOfSongs = (book) => SONG_IDS.reduce((n, id) => n + (book[id]?.doux ?? 0) + (book[id]?.vif ?? 0), 0);
export const TOP_NOTES = SONG_IDS.length * 3 * Object.keys(LEVELS).length;
// Garde le meilleur de chaque chanson. Renvoie vrai si c'est un record.
export function logSong(book, id, level, share) {
  const mine = (book[id] ??= {});
  const pct = Math.floor(share * 100 + 1e-6);
  const better = pct > (mine[`${level}Part`] ?? 0);
  mine[level] = Math.max(mine[level] ?? 0, gradeOf(share));
  mine[`${level}Part`] = Math.max(mine[`${level}Part`] ?? 0, pct);
  return better;
}

// Les lanternes à allumer. Des notes trop serrées se partagent la même, celle de la plus forte.
export function lanterns({ notes }, gap) {
  const weight = ({ beat }) => (beat < 1e-6 ? 3 : Math.abs(beat - Math.round(beat)) < 1e-6 ? 2 : 1);
  const out = [];
  notes.forEach((note, i) => {
    const last = out.at(-1);
    // Une note faible laisse sa place à la note forte qui arrive juste après elle.
    const shy = notes.slice(i + 1).some((o) => o.t - note.t < gap - 0.01 && weight(o) > weight(note));
    if (last && (note.t - last.t < gap - 0.01 || shy)) last.notes.push(note);
    else out.push({ t: note.t, m: note.m, notes: [note] });
  });
  return out;
}

// Le clavier : un point de l'ovale par hauteur de note, du grave à gauche à l'aigu à droite.
export function keyboard(heights, { hw, hh }) {
  const [rx, ry] = [clamp(hw * 0.68, 24, 43), clamp(hh * 0.66, 27, 41)];
  const at = (deg) => ({ x: Math.cos((deg * TAU) / 360) * rx, y: Math.sin((deg * TAU) / 360) * ry });
  // La longueur de l'arc, degré par degré, pour des écarts égaux.
  const arc = [0];
  for (let d = SPAN[0] + 1; d <= SPAN[1]; d++) arc.push(arc.at(-1) + dist(at(d - 1), at(d)));
  const along = (s) => {
    const past = arc.findIndex((v) => v >= s); // aucun, quand on est au bout à un arrondi près
    const i = past < 0 ? arc.length - 1 : Math.max(1, past);
    return at(SPAN[0] + i - 1 + clamp((s - arc[i - 1]) / (arc[i] - arc[i - 1]), 0, 1));
  };
  const room = Math.min(ROOM, arc.at(-1) / Math.max(1, heights.length - 1));
  const from = (arc.at(-1) - room * (heights.length - 1)) / 2;
  return { along, keys: heights.map((m, i) => ({ m, s: from + i * room, ...along(from + i * room), lit: 0 })) };
}

export const VEILLEE = {
  setup(n) {
    const { song, level } = n.concert;
    const air = songOf(song);
    const score = unroll(air);
    const notes = lanterns(score, gapOf(song, level));
    const heights = [...new Set(notes.map((o) => o.m))].sort((a, b) => a - b);
    const { along, keys } = keyboard(heights, n);
    n.queue = [];
    n.friends = [];
    n.mods = { ...n.mods, swing: 3.4 }; // les sauts d'octave sont longs
    n.keys = keys;
    n.along = along;
    n.notes = notes.map((o, i) => ({ ...o, i, key: heights.indexOf(o.m), state: 'attend', seen: -9 }));
    const count = score.bars[0].beat * air.beats; // une mesure pour rien
    n.tale = { act: 'ecoute', t: -count - 1.6, count, score, bar: 0, tick: 0, next: 0, juste: 0, presque: 0, chain: 0, best: 0, done: 0, bow: 0 };
    crowd(n);
  },

  step(n, dt) {
    const { tale } = n;
    tale.t += dt;
    for (const k of n.keys) k.lit = Math.max(0, k.lit - dt * 1.6);
    if (tale.act === 'salut') return void (tale.bow += dt);
    conduct(n, tale);
    for (const note of n.notes.slice(tale.next)) {
      if (note.t - tale.t > EARLY) break;
      listen(n, tale, note);
    }
    while (n.notes[tale.next] && n.notes[tale.next].state !== 'attend') tale.next++;
    if (tale.act === 'ecoute' && tale.t > 0) tale.act = 'joue';
    if (tale.t < tale.score.length + REST) return;
    tale.act = 'salut';
    tale.share = shareOf(n);
    n.emit('reverence', { song: n.concert.song, stars: gradeOf(tale.share), share: tale.share });
  },

  over: (n) => n.tale.act === 'salut' && n.tale.bow > BOW,
};

// Une note en retard compte pour moitié.
export const shareOf = ({ notes, tale }) => (tale.juste + tale.presque / 2) / notes.length;
// La part des notes déjà passées, pour l'affichage.
export const shareNow = ({ tale }) => (tale.done ? (tale.juste + tale.presque / 2) / tale.done : 1);

// L'orchestre : une mesure à la fois, annoncée un peu d'avance pour tomber juste.
function conduct(n, tale) {
  const { bars } = tale.score;
  while (tale.tick < songOf(n.concert.song).beats && tale.t >= -tale.count + tale.tick * bars[0].beat - BARS_AHEAD) {
    n.emit('compte', { i: tale.tick, wait: Math.max(0, -tale.count + tale.tick * bars[0].beat - tale.t) });
    tale.tick++;
  }
  while (bars[tale.bar] && tale.t >= bars[tale.bar].t - BARS_AHEAD) {
    n.emit('mesure', { song: n.concert.song, i: tale.bar, wait: Math.max(0, bars[tale.bar].t - tale.t) });
    tale.bar++;
  }
}

function listen(n, tale, note) {
  if (note.state !== 'attend') return;
  const key = n.keys[note.key];
  if (n.lightOn(key, 1.4)) note.seen = tale.t;
  const past = tale.t - note.t;
  if (past < 0) return;
  const lit = note.seen >= note.t - EARLY;
  if (!lit && past < LATE) return;
  note.state = !lit ? 'rate' : note.seen >= note.t && past > 0.07 ? 'presque' : 'juste';
  tale.done++;
  if (note.state === 'rate') tale.chain = 0;
  else {
    tale[note.state]++;
    tale.chain++;
    tale.best = Math.max(tale.best, tale.chain);
    key.lit = 1;
  }
  const notes = note.notes.map((o) => ({ at: Math.max(0, o.t - tale.t), d: o.d, m: o.m }));
  n.emit('chante', { x: key.x, y: key.y, song: n.concert.song, i: note.i, how: note.state, chain: tale.chain, notes });
}

// Où est le feu follet : il quitte une lanterne pour arriver à la suivante pile sur le temps.
export function wisp(n) {
  const { notes, keys, tale, along } = n;
  const i = notes.findIndex((o) => o.t > tale.t);
  const to = notes[i < 0 ? notes.length - 1 : i];
  const goal = keys[to.key];
  if (i < 0) return { x: goal.x, y: goal.y, z: 0, to };
  const from = i ? keys[notes[i - 1].key] : keys[0];
  const start = Math.max(i ? notes[i - 1].t : -tale.count - 1.6, to.t - 1.1);
  const k = clamp((tale.t - start) / (to.t - start), 0, 1);
  const p = along(from.s + (goal.s - from.s) * k * k * (3 - 2 * k));
  return { ...p, z: (3.5 + Math.abs(goal.s - from.s) * 0.12) * 4 * k * (1 - k) * Math.min(1, (to.t - start) * 1.6), to };
}

// Au clavier, la lumière glisse le long des lanternes. Dès qu'on lâche, elle se pose sur la plus proche.
export function slide({ keys, along }, light, dir, dt) {
  const near = (s) => keys.reduce((a, k) => (Math.abs(k.s - s) < Math.abs(a.s - s) ? k : a));
  light.s ??= keys.reduce((a, k) => (dist(k, light) < dist(a, light) ? k : a)).s;
  const goal = dir ? light.s + dir * 120 * dt : light.s + clamp(near(light.s).s - light.s, -90 * dt, 90 * dt);
  light.s = clamp(goal, keys[0].s, keys.at(-1).s);
  Object.assign(light, along(light.s));
}

// Le public : les navires de cette mer jettent l'ancre au large du clavier.
function crowd(n) {
  const types = Object.keys(SEAS[n.plan.sea].endless.types);
  const tall = n.hh > n.hw;
  const spots = tall ? [[0.72, 0.86], [-0.72, 0.86], [0.74, -0.84], [-0.74, -0.84], [0, -0.88], [0.02, 0.9]] : [[0.88, 0.62], [-0.88, 0.62], [0.88, -0.66], [-0.88, -0.66], [0.94, 0], [-0.94, 0]];
  spots.forEach(([u, v], i) => {
    const post = { x: u * n.hw, y: v * n.hh };
    const from = edge(n, (Math.atan2(post.y, post.x) * 360) / TAU);
    n.spawnShip(types[i % types.length], { ...from, h: toward(from, post), quiet: true, with: { state: 'poste', hull: 99, wait: i * 0.35, post, entered: true } });
  });
}
