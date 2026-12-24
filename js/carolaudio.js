// « Les voix du sapin », la musique : « Douce nuit » sur une boîte à musique, et une partie de plus par gardien arrivé.
import { SONGS, unroll } from './songs.js';

const SONG = SONGS.nuit;
let score = null;
const DOWN = -5; // un peu plus bas que sur la Banquise, pour les voix

// La note de l'accord juste au-dessous de l'air, à une tierce au moins.
export function under(m, notes) {
  let best = m - 12;
  for (const n of notes) for (let k = n; k <= m - 3; k += 12) if (k > best) best = k;
  return best;
}
// Une mesure : { t, d, notes: [{ at, d, m }], low, chord }.
export function measure(i) {
  score ??= unroll(SONG);
  const { bars, notes } = score;
  const bar = bars[i % bars.length];
  const long = bar.beat * SONG.beats;
  return {
    long, beat: bar.beat, low: bar.chords[0].low + DOWN, chord: bar.chords[0].notes.map((m) => m + DOWN),
    notes: notes.filter((o) => o.t >= bar.t - 1e-6 && o.t < bar.t + long - 1e-6).map((o) => ({ at: o.t - bar.t, d: o.d, m: o.m + DOWN })),
  };
}
export const verse = () => measure(0).long * (score.bars.length);

// La partie de chacun : (le son, l'heure, la mesure).
const PARTS = {
  rosalie: (s, t, { notes }) => notes.forEach(({ at, d, m }) => {
    s.choir([m], t + at, d * 0.8, 0.12);
    s.flute(m + 12, t + at, d * 0.9, 0.03);
  }),
  anselme: (s, t, { long, chord }) => s.choir([chord[2]], t, long * 0.8, 0.12),
  nour: (s, t, { beat, chord }) => {
    for (let i = 0; i < 6; i++) s.pluck(chord[[0, 1, 2, 1, 2, 1][i]] + 12, t + (i * beat) / 2, i ? 0.045 : 0.07);
  },
  barnabe: (s, t, { long, chord, notes }) => {
    s.reed(chord[0], t, long * 0.92, 0.035);
    notes.forEach(({ at, d, m }) => s.reed(under(m, chord), t + at, d * 0.9, 0.04));
  },
  yse: (s, t, { long, chord, notes }) => {
    const top = notes[0]?.m ?? 72;
    s.choir([under(top + 15, chord)], t, long * 0.8, 0.075);
    s.glass(top + 12, t, 0.05, 2.2);
  },
  corbin: (s, t, { long, low, chord }) => s.choir([low + 12, chord[1] - 12], t, long * 0.85, 0.15),
};
export const ROLES = Object.keys(PARTS);

export function playCarol(s, t, i) {
  const bar = measure(i);
  const here = s.singers ?? [];
  // La boîte à musique, accrochée dans le sapin, ne s'arrête jamais.
  for (const { at, d, m } of bar.notes) s.glass(m + 12, t + at, here.length > 2 ? 0.05 : 0.09, Math.min(2.6, 0.9 + d));
  s.bass(bar.low, t, 0.1, bar.beat * 2);
  for (const id of here) PARTS[id]?.(s, t, bar);
  return bar.long;
}
