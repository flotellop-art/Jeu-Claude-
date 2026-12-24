// L'orchestre de la Veillée. `s` est le son du jeu (audio.js) ; tout passe par la musique, à l'heure dite.
import { songOf, unroll } from './songs.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Le premier instrument : (note, heure, durée, force).
export const LEADS = {
  glass: (s, m, t, d, v) => s.glass(m, t, v * 1.3, Math.min(2.4, 0.7 + d * 1.4)),
  bell(s, m, t, d, v) {
    for (const [k, a, l] of [[1, 1, 1.5], [2.01, 0.45, 1], [2.76, 0.3, 0.6], [5.4, 0.12, 0.3]]) s.tone('sine', hz(m) * k, t, 0.003, v * a * 1.1, l, s.music, 0, true);
  },
  // Un cuivre rond, qui s'ouvre à l'attaque
  horn(s, m, t, d, v) {
    const f = s.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(hz(m) * 1.5, t);
    f.frequency.linearRampToValueAtTime(hz(m) * 4.5, t + 0.05);
    f.frequency.linearRampToValueAtTime(hz(m) * 2.2, t + 0.05 + d);
    const g = s.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v * 0.8, t + 0.03);
    g.gain.setValueAtTime(v * 0.65, t + Math.max(0.05, d * 0.85));
    g.gain.linearRampToValueAtTime(0.0001, t + d + 0.09);
    f.connect(g).connect(s.music);
    for (const c of [-6, 5]) {
      const o = s.osc('sawtooth', hz(m), t, d + 0.12);
      o.detune.value = c;
      o.connect(f);
    }
  },
  // Les cordes pincées par tout le pupitre, puis à l'archet
  bow(s, m, t, d, v) {
    s.wood(m - 12, t, v);
    s.bow(m, t, Math.max(0.14, d * 0.9), v * 1.5);
  },
  flute: (s, m, t, d, v) => s.flute(m, t, d * 0.95, v * 0.85),
  oboe: (s, m, t, d, v) => s.oboe(m, t, d * 0.95, v),
  oud: (s, m, t, d, v) => s.oud(m, t, v * 1.6),
  reed: (s, m, t, d, v) => s.reed(m, t, Math.max(0.12, d * 0.9), v * 0.75),
};

// Des triolets, des croches… : `n` coups dans la mesure, `f(i, heure)`.
const spread = (t, beats, beat, n, f) => {
  for (let i = 0; i < n; i++) f(i, t + (i * beats * beat) / n);
};

// L'accompagnement d'une mesure. `at(b)` : l'accord du temps `b` ; `k` : l'avancement du morceau, de 0 à 1.
export const STYLES = {
  berceuse(s, t, { beats, beat, at }) {
    s.pad(at(0).notes, t, beats * beat, 0.035);
    s.bass(at(0).low, t, 0.13, beat * 2);
    spread(t, beats, beat, beats * 2, (i, h) => {
      const { notes } = at(i / 2);
      s.pluck(notes[[0, 1, 2, 1][i % 4]] + 12, h, i % 2 ? 0.026 : 0.036);
    });
  },
  choral(s, t, { beats, beat, at, i }) {
    s.pad(at(0).notes, t, beats * beat, 0.045);
    if (i >= 8) s.choir(at(0).notes.map((m) => m + 12), t, beats * beat * 0.8, 0.05);
    for (let b = 0; b < beats; b += 2) s.bass(at(b).low, t + b * beat, 0.16, beat * 1.6);
    if (i >= 16) for (const [b, v] of [[0, 0.34], [2, 0.2], [3, 0.14], [3.5, 0.18]]) b < beats && s.drum(t + b * beat, v, 74);
    else spread(t, beats, beat, beats, (b, h) => s.pluck(at(b).notes[b % 3] + 12, h, 0.03));
  },
  marche(s, t, { beats, beat, at, k }) {
    for (let b = 0; b < beats; b++) {
      const { low, notes } = at(b);
      const h = t + b * beat;
      if (b % 2) for (const m of notes) s.reed(m, h, 0.07, 0.022);
      else {
        s.bass(b ? low + 7 - (low + 7 > 52 ? 12 : 0) : low, h, 0.17, beat * 0.9);
        s.drum(h, 0.16 + 0.12 * k, 84);
      }
      s.shaker(h, b % 2 ? 0.05 : 0.025);
      s.shaker(h + beat / 2, 0.022);
    }
  },
  cloches(s, t, { beats, beat, at }) {
    s.pad(at(0).notes, t, beats * beat, 0.03);
    s.tollBell(at(0).low, t, 0.05);
    for (let b = 1; b < beats; b += 2) s.glass(at(b).notes[1] + 12, t + b * beat, 0.028, 1.6);
  },
  // Sur la pointe des pieds, puis de plus en plus fort
  sourd(s, t, { beats, beat, at, k }) {
    for (let b = 0; b < beats; b++) {
      const { low, notes } = at(b);
      const h = t + b * beat;
      s.bass(b % 2 ? low + 7 : low, h, 0.13 + 0.09 * k, beat * 0.5);
      if (b % 2) for (const m of notes) s.bow(m, h, 0.09, 0.012 + 0.024 * k);
      if (k > 0.45) s.drum(h, 0.3 * k, b % 2 ? 110 : 72);
      if (k > 0.7) s.hiss(h, 0.002, 0.05 * k, 0.18, 'highpass', 5200, 0.6, 0, s.music);
    }
  },
  aube(s, t, { beats, beat, at }) {
    s.pad(at(0).notes, t, beats * beat, 0.045);
    s.bass(at(0).low, t, 0.11, beat * 4);
    spread(t, beats, beat, beats, (i, h) => s.harp([...at(0).notes, at(0).notes[0] + 12][[0, 1, 2, 3, 2, 1][i % 6]] + 12, h, 0.026));
  },
  turque(s, t, { beats, beat, at }) {
    spread(t, beats, beat, beats * 2, (i, h) => {
      const { low, notes } = at(i / 2);
      if (i % 4 === 0) {
        s.bass(low, h, 0.2, beat * 0.5);
        s.dum(h, 0.24);
      } else {
        for (const m of notes) s.oud(m, h, 0.028);
        s.tek(h, 0.07);
      }
    });
  },
  lac(s, t, { beats, beat, at }) {
    s.bass(at(0).low, t, 0.14, beat * 3);
    s.pad(at(0).notes, t, beats * beat, 0.05);
    spread(t, beats, beat, 16, (i, h) => {
      const { notes } = at((i * beats) / 16);
      const run = [notes[0], notes[1], notes[2], notes[0] + 12];
      s.harp(run[[0, 1, 2, 3, 2, 1, 0, 1][i % 8]] + 12, h, i % 4 ? 0.013 : 0.022);
    });
  },
  valse(s, t, { beats, beat, at }) {
    s.bass(at(0).low, t, 0.18, beat);
    for (let b = 1; b < beats; b++) for (const m of at(0).notes) s.pluck(m, t + b * beat, 0.03);
    s.pad(at(0).notes, t, beats * beat, 0.022);
  },
  galop(s, t, { beats, beat, at, k }) {
    for (let b = 0; b < beats; b++) {
      const { low, notes } = at(b);
      const h = t + b * beat;
      s.bass(b % 2 ? low + 7 - (low + 7 > 52 ? 12 : 0) : low, h, 0.2, beat * 0.45);
      s.drum(h, 0.18 + 0.14 * k, 88);
      for (const m of notes) s.reed(m, h + beat / 2, 0.05, 0.022);
      s.shaker(h + beat / 2, 0.06);
      if (k > 0.5) s.shaker(h + beat / 4, 0.025);
    }
  },
};

// `song` : un air du carnet par son nom, ou un air écrit par le joueur.
const scores = new WeakMap();
function scoreOf(song) {
  const it = songOf(song);
  if (!scores.has(it)) scores.set(it, unroll(it));
  return scores.get(it);
}

export function playMeasure(s, { song, i, wait }, now) {
  const { style, beats, canon } = songOf(song);
  const { bars, notes } = scoreOf(song);
  const { beat, chords } = bars[i];
  const t = now + wait;
  const at = (b) => chords[Math.min(chords.length - 1, Math.floor((b / beats) * chords.length))];
  STYLES[style](s, t, { beats, beat, at, i, k: i / bars.length });
  // La seconde voix d'un canon répète la première, `canon` mesures plus tard.
  const past = canon && bars[i - canon];
  if (past) for (const o of notes) if (o.t >= past.t - 1e-6 && o.t < bars[i - canon + 1].t - 1e-6) s.tollBell(o.m - 12, t + o.t - past.t, 0.035);
}

// Ce que chante une lanterne. Ratée, elle le murmure : l'air ne se perd jamais tout à fait.
export function playLantern(s, { song, notes, how }, now) {
  const lead = LEADS[songOf(song).lead];
  for (const { at, d, m } of notes) {
    if (how === 'rate') s.wood(m - 12, now + at, 0.022);
    else lead(s, m, now + at, d, how === 'juste' ? 0.12 : 0.075);
  }
}

// Le dernier accord, plus ou moins glorieux.
export function playBow(s, { song, stars }, now) {
  const { bars } = scoreOf(song);
  const { low, notes } = bars.at(-1).chords.at(-1);
  s.bass(low, now, 0.24, 3);
  s.pad(notes, now, 2.6, 0.07);
  [...notes, ...notes.map((m) => m + 12), notes[0] + 24].forEach((m, i) => s.harp(m, now + i * 0.06, 0.05));
  if (stars > 1) s.choir(notes.map((m) => m + 12), now + 0.2, 2.6, 0.09);
}
