// Les bruits de la boule à neige et de son paquet. `s` est l'orchestre (audio.js), `t` l'instant.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export const GLOBE_SOUNDS = {
  // Une lamelle de la boîte à musique : un pincement clair, et le bois du socle qui le porte.
  lamelle: (s, t, { m, wait = 0, v = 1 }) => {
    const at = t + Math.max(0, wait);
    s.tone('sine', hz(m), at, 0.002, 0.13 * v, 1.5, s.music);
    s.tone('sine', hz(m) * 3.01, at, 0.001, 0.035 * v, 0.35, s.music);
    s.tone('triangle', hz(m) * 6.27, at, 0.001, 0.012 * v, 0.07, s.music);
  },
  // Le paquet qu'on secoue : ça roule, ça fait gloup, et parfois ça tinte.
  cloc: (s, t, { i = 0 }) => {
    s.tone('sine', 128, t, 0.004, 0.34, 0.2, s.sfx, 0.6);
    s.hiss(t, 0.005, 0.12, 0.16, 'lowpass', 620, 0.8, 0.5);
    s.tone('sine', 240, t + 0.16, 0.02, 0.16, 0.17, s.sfx, 1.9);
    s.tone('sine', 310, t + 0.3, 0.02, 0.09, 0.13, s.sfx, 1.8);
    if (i % 3 === 0) [86, 81].forEach((m, k) => s.tone('sine', hz(m), t + 0.42 + k * 0.17, 0.003, 0.05, 0.6));
  },
  // La boule touche la table.
  repose: (s, t, { k = 0.5 }) => {
    s.tone('triangle', 165, t, 0.002, 0.12 + 0.24 * k, 0.12, s.sfx, 0.55);
    s.hiss(t, 0.002, 0.06 + 0.08 * k, 0.05, 'lowpass', 900, 0.7);
    if (k > 0.5) s.tone('sine', 2480, t + 0.01, 0.002, 0.014 * k, 0.4);
  },
  // L'eau que l'on trouble, derrière le verre.
  remue: (s, t) => {
    s.hiss(t, 0.18, 0.1, 0.9, 'bandpass', 760, 1.1, 1.7);
    s.hiss(t + 0.25, 0.2, 0.05, 1.5, 'bandpass', 3100, 1.6, 0.6);
    [0.12, 0.34, 0.51].forEach((d, i) => s.tone('sine', [420, 560, 480][i], t + d, 0.02, 0.04, 0.12, s.sfx, 1.7));
  },
  // Le ruban glisse, le couvercle s'envole.
  ruban: (s, t) => {
    s.hiss(t, 0.05, 0.16, 0.34, 'bandpass', 2600, 1.2, 2.2);
    s.tone('sine', 300, t + 0.22, 0.02, 0.18, 0.35, s.sfx, 2.6);
    [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => s.bell(m, t + 0.3 + i * 0.075, 0.07));
  },
  // Les quatre pans du carton tombent sur la table.
  pan: (s, t) => {
    for (const d of [0, 0.05, 0.09, 0.15]) {
      s.hiss(t + d, 0.003, 0.17, 0.1, 'lowpass', 1100, 0.7, 0.5);
      s.tone('triangle', 142, t + d, 0.003, 0.14, 0.1, s.sfx, 0.6);
    }
  },
  // La clef que l'on tourne : trois tours de cliquet.
  crrr: (s, t) => {
    for (let turn = 0; turn < 3; turn++) for (let i = 0; i < 6; i++) s.wood(88 + (i % 2) * 2 + turn, t + turn * 0.3 + i * 0.034, 0.1, s.sfx);
  },
};
