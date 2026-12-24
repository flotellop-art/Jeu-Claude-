// La boîte à musique : un air à soi, posé note par note sur une grille, puis joué à la Veillée. Ici, ses règles, sans image.
// Un air tient en peu de mots : `steps` a un signe par demi-temps, un point ou la hauteur de la note, de 1 à b.
import { SEAS } from './seas.js';
import { LEADS, STYLES } from './orchestra.js';
import { makeRng } from './rng.js';

export const AIRS_MOST = 20;
export const AIR_LONG = 24; // lettres dans un nom
export const ROWS = 11; // une octave et demie
export const BARS = [4, 8, 12, 16];
export const FEWEST = 8; // notes, pour qu'un air se joue
const SIGNS = '.123456789ab';

// La gamme, le nom de ses notes, et ses accords : `at` est la note de la gamme sur laquelle chacun se pose.
export const MODES = {
  claire: { name: 'Claire', scale: [0, 2, 4, 5, 7, 9, 11], words: ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'], chords: [['C', 0], ['Dm', 1], ['Em', 2], ['F', 3], ['G', 4], ['Am', 5]], before: 'G' },
  sombre: { name: 'Sombre', scale: [0, 2, 3, 5, 7, 8, 11], words: ['Do', 'Ré', 'Mi♭', 'Fa', 'Sol', 'La♭', 'Si'], chords: [['Cm', 0], ['Fm', 3], ['G', 4], ['Ab', 5]], before: 'G' },
  lointaine: { name: 'Lointaine', scale: [0, 1, 4, 5, 7, 8, 10], words: ['Do', 'Ré♭', 'Mi', 'Fa', 'Sol', 'La♭', 'Si♭'], chords: [['C', 0], ['Db', 1], ['Fm', 3], ['Bbm', 6]], before: 'Db' },
};
export const SPEEDS = [['Lente', 72], ['Posée', 92], ['Allante', 112], ['Vive', 138], ['Folle', 168]];
export const VOICES = { glass: 'Verres', bell: 'Cloches', flute: 'Flûte', oboe: 'Hautbois', horn: 'Cor', bow: 'Archets', oud: 'Oud', reed: 'Accordéon' };
export const BANDS = { berceuse: 'Berceuse', choral: 'Choral', marche: 'Marche', valse: 'Valse', cloches: 'Carillon', lac: 'Harpes', aube: 'Aube', sourd: 'À pas de loup', turque: 'Tambours', galop: 'Galop' };

export const perBar = (air) => air.beats * 2;
export const barsOf = (air) => air.steps.length / perBar(air);
export const rowAt = (air, i) => Math.max(0, SIGNS.indexOf(air.steps[i])); // 0 : rien
export const wordOf = (air, row) => MODES[air.mode].words[(row - 1) % 7];
const heightOf = (air, row) => 60 + MODES[air.mode].scale[(row - 1) % 7] + 12 * Math.floor((row - 1) / 7);

export const blankAir = (sea = 'cap') => ({ name: 'Mon air', sea, mode: 'claire', style: 'berceuse', lead: 'glass', pace: 2, beats: 4, steps: '.'.repeat(64) });
export const cleanTitle = (s) => s.replace(/[<>&"`\\]/g, '').replace(/'/g, '’').replace(/\s+/g, ' ').slice(0, AIR_LONG);
export const bareAir = ({ won, ...air }) => air;

// Pose une note, ou l'ôte si elle y est déjà.
export const put = (air, i, row) => ({ ...air, steps: air.steps.slice(0, i) + SIGNS[row] + air.steps.slice(i + 1) });
// Change le nombre de temps ou de mesures en gardant ce qui tient.
export function reshape(air, { beats = air.beats, bars = barsOf(air) }) {
  const [old, now] = [perBar(air), beats * 2];
  let steps = '';
  for (let b = 0; b < bars; b++) steps += air.steps.slice(b * old, (b + 1) * old).slice(0, now).padEnd(now, '.');
  return { ...air, beats, steps };
}

export const countOf = ({ steps }) => steps.replaceAll('.', '').length;
// Ce qui manque pour jouer l'air, ou rien.
export function lackIn(air) {
  if (countOf(air) < FEWEST) return `Pose au moins ${FEWEST === 8 ? 'huit' : FEWEST} notes.`;
  return new Set(air.steps.replaceAll('.', '')).size < 3 ? 'Il lui faut au moins trois hauteurs.' : '';
}

// Un air lu dans une sauvegarde ou dans un code : complet et sage, ou rien.
export function readAir(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.steps !== 'string') return null;
  const beats = raw.beats === 3 ? 3 : 4;
  const bars = raw.steps.length / (beats * 2);
  if (!BARS.includes(bars) || [...raw.steps].some((c) => !SIGNS.includes(c))) return null;
  const pick = (v, table, other) => (typeof v === 'string' && Object.hasOwn(table, v) ? v : other);
  const base = blankAir();
  const air = {
    name: cleanTitle(typeof raw.name === 'string' ? raw.name : '').trim() || base.name,
    sea: pick(raw.sea, SEAS, base.sea), mode: pick(raw.mode, MODES, base.mode), style: pick(raw.style, STYLES, base.style), lead: pick(raw.lead, LEADS, base.lead),
    pace: SPEEDS[raw.pace] ? Number(raw.pace) : base.pace, beats, steps: raw.steps,
  };
  if (raw.won && typeof raw.won === 'object') {
    const won = {};
    for (const [k, most] of [['doux', 3], ['douxPart', 100], ['vif', 3], ['vifPart', 100]]) if (raw.won[k] > 0) won[k] = Math.min(most, Math.floor(Number(raw.won[k])));
    if (Object.keys(won).length) air.won = won;
  }
  return air;
}

// Un accord par mesure, choisi pour aller avec les notes qui y sont. On part de chez soi, et on y revient.
export function harmonize(air) {
  const { chords, before } = MODES[air.mode];
  const wide = perBar(air);
  const last = barsOf(air) - 1;
  const out = [];
  for (let b = 0; b <= last; b++) {
    const notes = [];
    for (let k = 0; k < wide; k++) {
      const row = rowAt(air, b * wide + k);
      if (row) notes.push({ k, tone: (row - 1) % 7 });
    }
    if (!notes.length) {
      out.push(b === last || !out.length ? chords[0][0] : out.at(-1));
      continue;
    }
    const worth = ([name, at], rank) => {
      const inside = [at, (at + 2) % 7, (at + 4) % 7];
      let sum = rank ? 0 : 0.5;
      notes.forEach(({ k, tone }, i) => {
        const long = (notes[i + 1]?.k ?? wide) - k;
        const weight = (k === 0 ? 1.7 : k % 2 ? 0.6 : 1) * Math.min(3, long);
        sum += inside.includes(tone) ? weight : -weight * 0.5;
      });
      if (!rank && (b === 0 || b === last)) sum += 1.6;
      if (name === before && b === last - 1) sum += 1.2;
      if (name === out.at(-1)) sum -= 0.7;
      return sum;
    };
    out.push(chords.map((c, rank) => [c[0], worth(c, rank)]).reduce((a, c) => (c[1] > a[1] ? c : a))[0]);
  }
  return out;
}

// L'air écrit comme ceux du carnet (voir songs.js), repris assez de fois pour durer.
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const spell = (m) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
export function songFrom(air) {
  const wide = perBar(air);
  const bars = barsOf(air);
  const bpm = SPEEDS[air.pace][1];
  const tune = [];
  for (let b = 0; b < bars; b++) {
    const starts = [];
    for (let k = 0; k < wide; k++) if (rowAt(air, b * wide + k)) starts.push(k);
    const tokens = starts[0] === 0 ? [] : [`-*${(starts[0] ?? wide) / 2}`];
    starts.forEach((k, i) => tokens.push(`${spell(heightOf(air, rowAt(air, b * wide + k)))}*${((starts[i + 1] ?? wide) - k) / 2}`));
    tune.push(tokens.join(' '));
  }
  const again = Math.max(1, Math.min(4, Math.ceil((24 * bpm) / 60 / (bars * air.beats))));
  return {
    own: true, sea: air.sea, name: air.name, by: 'Un air de ta boîte à musique', words: 'La mer ne l’avait encore jamais entendu.', bpm, beats: air.beats, style: air.style, lead: air.lead,
    form: Array(again).fill('A').join(' '), up: 0, parts: { A: [tune.join(' | '), harmonize(air).join(' | ')] },
  };
}

// Un air au hasard : un motif, sa réponse, le motif encore, et une fin qui se pose.
const RHYTHMS = {
  4: [['x.x.x.x.', 'x..xx.x.', 'x.xxx.x.', 'x...x.x.', 'xxx.x.x.'], ['x.x.x...', 'x...x...', 'x..xx...', 'x.xxx...']],
  3: [['x.x.x.', 'x..xx.', 'x...x.', 'x.xxx.'], ['x.x...', 'x.....', 'x...x.']],
};
export function drawAir(seed = (Math.random() * 2 ** 32) >>> 0, sea = 'cap') {
  const rand = makeRng(seed);
  const beats = rand() < 0.35 ? 3 : 4;
  const mode = rand.pick(['claire', 'claire', 'sombre', 'lointaine']);
  const { chords, before } = MODES[mode];
  const style = rand.pick(beats === 3 ? ['valse', 'berceuse', 'aube', 'lac'] : ['berceuse', 'choral', 'marche', 'cloches', 'lac', 'sourd', 'turque', 'galop']);
  const [busy, calm] = RHYTHMS[beats];
  const [one, two, end] = [rand.pick(busy), rand.pick(rand() < 0.5 ? busy : calm), rand.pick(calm)];
  const home = chords[0];
  const dominant = chords.find(([name]) => name === before);
  const road = [home, rand.pick(chords.slice(1)), rand.pick(chords), dominant, home, rand.pick(chords.slice(1)), dominant, home];
  let at = 3 + Math.floor(rand() * 4);
  const bars = [];
  road.forEach(([, root], b) => {
    // Les deux premières mesures reviennent telles quelles.
    if (b === 4 || b === 5) return void bars.push(bars[b - 4]);
    const shape = b === 7 || b === 3 ? end : b % 2 ? two : one;
    const inside = (row) => [0, 2, 4].some((k) => (root + k) % 7 === (row - 1) % 7);
    let bar = '';
    [...shape].forEach((c, k) => {
      if (c === '.') return void (bar += '.');
      const strong = k % (beats === 3 ? 6 : 4) === 0;
      const near = [];
      for (let row = 1; row <= ROWS; row++) if (Math.abs(row - at) <= (strong ? 4 : 2) && row !== at && (!strong || inside(row))) near.push(row);
      if (strong && inside(at) && rand() < 0.3) near.push(at);
      at = near.length ? rand.pick(near) : at;
      bar += SIGNS[at];
    });
    bars.push(bar);
  });
  // La toute dernière note rentre à la maison.
  const tail = bars[7].search(/[^.](?=\.*$)/);
  bars[7] = `${bars[7].slice(0, tail)}${SIGNS[at > 5 ? 8 : 1]}${bars[7].slice(tail + 1)}`;
  return { name: rand.pick(TITLES), sea, mode, style, lead: rand.pick(Object.keys(VOICES)), pace: 1 + Math.floor(rand() * 3), beats, steps: bars.join('') };
}
const TITLES = ['La valse des bouées', 'Trois mouettes', 'Marée de minuit', 'Le chat du gardien', 'Bruine et tartines', 'Petit cabotage', 'L’escalier du phare', 'Sardines en fête', 'Vent d’ouest', 'La lampe et le verre', 'Ronde des filets', 'Un port, le soir'];
