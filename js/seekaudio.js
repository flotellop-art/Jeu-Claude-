// Les bruits de « Cache-cache ». `s` est l'orchestre (audio.js), `t` l'instant.
const PITCH = { rosalie: 620, anselme: 300, nour: 560, barnabe: 250, yse: 700, corbin: 210 }; // la voix de chacun

// Un rire étouffé derrière la main : des « hi » de plus en plus courts, qui retombent.
function giggle(s, t, { who, near }) {
  const f = PITCH[who] ?? 500;
  const loud = 0.035 + 0.13 * near;
  for (let i = 0; i < 4; i++) {
    const at = t + i * 0.135 + (i ? 0.05 : 0);
    const pitch = f * [1, 1.2, 1.1, 0.96][i];
    s.hiss(at, 0.012, loud * 0.5, 0.05, 'bandpass', 2600, 1.2);
    s.tone('triangle', pitch, at + 0.012, 0.012, loud, 0.075, s.sfx, 0.82);
    s.tone('sine', pitch * 2, at + 0.012, 0.012, loud * 0.35, 0.06, s.sfx, 0.82);
  }
}

export const SEEK_SOUNDS = {
  pouffe: giggle,
  // Un objet perdu, quelque part par là.
  tintement: (s, t, { near }) => [88, 95].forEach((m, i) => s.bell(m, t + i * 0.11, 0.02 + 0.05 * near)),
  trouvaille: (s, t) => [76, 81, 88].forEach((m, i) => s.wood(m, t + i * 0.07, 0.13, s.sfx)),
  'bien-rendu': (s, t) => [72, 79, 76, 84].forEach((m, i) => s.wood(m, t + 0.1 + i * 0.09, 0.12, s.sfx)),
  // Le chat, content, tout bas.
  ronron: (s, t) => {
    for (let i = 0; i < 44; i++) s.hiss(t + i * 0.045 + (i > 21 ? 0.2 : 0), 0.006, i > 21 ? 0.05 : 0.07, 0.03, 'lowpass', i > 21 ? 210 : 270, 1.2);
  },
  // Quelqu'un parle : sa voix, sans les mots.
  parle: (s, t, { who, n = 5 }) => {
    for (let i = 0; i < n; i++) {
      const f = (PITCH[who] ?? 500) * [0.62, 0.7, 0.58, 0.66, 0.74, 0.6][(i * 5 + n) % 6] * (i === n - 1 ? 0.86 : 1);
      s.tone('triangle', f, t + i * 0.105, 0.014, 0.055, 0.075, s.sfx, 0.93);
      s.hiss(t + i * 0.105, 0.01, 0.014, 0.04, 'bandpass', f * 3.2, 2);
    }
  },
  // Il file : quatre pas pressés et un souffle.
  zou: (s, t, { near }) => {
    for (let i = 0; i < 5; i++) s.hiss(t + i * 0.085, 0.002, 0.06 + 0.1 * near, 0.035, 'bandpass', 700 + (i % 2) * 260, 1.4);
    s.tone('sine', 420, t, 0.02, 0.05 + 0.05 * near, 0.3, s.sfx, 2.2);
  },
  // Dans la neige, le pas crisse : le talon, puis la semelle.
  'petit-pas': (s, t, { snow }) => {
    if (!snow) return s.hiss(t, 0.002, 0.05, 0.05, 'lowpass', 620 + Math.random() * 260, 0.7);
    const f = 1500 + Math.random() * 500;
    s.hiss(t, 0.004, 0.05, 0.035, 'bandpass', f, 0.9);
    s.hiss(t + 0.05, 0.012, 0.04, 0.07, 'bandpass', f * 1.35, 1.2, 0.8);
  },
  'compte-trois': (s, t, { n }) => (n < 4 ? s.wood([0, 67, 69, 71][n], t, 0.16, s.sfx) : [74, 79].forEach((m, i) => s.bell(m, t + i * 0.09, 0.1))),
  // Une note de plus à chaque gardien trouvé.
  'trouve-la': (s, t, { n = 1 }) => {
    const m = [72, 74, 76, 79, 81, 84][Math.min(5, n - 1)];
    [m, m + 4, m + 7, m + 12].forEach((k, i) => s.wood(k, t + i * 0.065, 0.13, s.sfx));
    s.bell(m + 12, t + 0.2, 0.08);
  },
  'tous-la': (s, t) => [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => s.wood(m, t + 0.35 + i * 0.11, 0.13, s.sfx)),
  'sifflet-fin': (s, t) => [0, 0.32].forEach((d) => s.tone('triangle', 1480, t + d, 0.02, 0.09, d ? 0.55 : 0.2, s.sfx, 0.94)),
};
