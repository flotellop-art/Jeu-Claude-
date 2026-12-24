// Les sons de « Chacun son quart » : le compte à rebours, la montre, le gong, le carillon et les phares qui poussent.
export const RELAY_SOUNDS = {
  // Trois, deux, un : le même bois, puis la note du départ.
  top(s, t, { left }) {
    s.tone('triangle', left ? 392 : 784, t, 0.004, 0.34, left ? 0.14 : 0.42, s.sfx);
    s.hiss(t, 0.001, 0.4, 0.05, 'bandpass', left ? 1400 : 2400, 2);
  },
  // Les cinq dernières secondes.
  tic(s, t, { left }) {
    s.tone('square', left % 2 ? 880 : 740, t, 0.002, 0.11, 0.06, s.sfx);
    s.hiss(t, 0.001, 0.36, 0.03, 'highpass', 3600, 1);
  },
  gong(s, t) {
    for (const [f, v, d] of [[98, 0.2, 2.2], [147.5, 0.12, 1.9], [233, 0.08, 1.4], [311, 0.05, 1]]) {
      s.tone('sine', f, t, 0.006, v, d, s.sfx, 0.99);
      s.tone('triangle', f * 2.01, t, 0.006, v * 0.4, d * 0.6, s.sfx, 0.99);
    }
    s.hiss(t, 0.002, 0.24, 0.5, 'lowpass', 900, 0.7);
  },
  // Chaque cloche a sa note : la mélodie s'apprend aussi à l'oreille.
  cloche(s, t, { id, show, note }, night) {
    // Une bouée touchée monte la gamme ; au carillon, c'est la note de la cloche.
    if (note !== undefined) return s.bell([62, 64, 66, 69, 71, 74, 76, 78, 81, 83][Math.min(9, note % 13)], t, 0.14);
    const own = night.bells.find((o) => o.id === id).note;
    s.tollBell([62, 69, 74, 81][own], t, show ? 0.15 : 0.19, s.sfx);
  },
  fausse(s, t) {
    [50, 49].forEach((m, i) => s.tone('square', 440 * 2 ** ((m - 69) / 12), t + i * 0.16, 0.008, 0.15, 0.2, s.sfx));
  },
  juste(s, t, { size }) {
    [74, 78, 81, 86].slice(0, Math.min(4, 1 + size)).forEach((m, i) => s.bell(m, t + 0.18 + i * 0.08, 0.08));
  },
  trouve: (s, t, { count }) => [0, 1].forEach((i) => s.bell([74, 76, 78, 81, 83, 86][(count + i * 2) % 6], t + i * 0.07, 0.11)),
  // Les feux soufflés, tous ensemble.
  soufflees: (s, t) => s.hiss(t, 0.03, 0.3, 0.35, 'lowpass', 1100, 0.6),
  'a-toi': (s, t) => [81, 86].forEach((m, i) => s.bell(m, t + i * 0.09, 0.06)),
  // Le compte dans la tête : la lampe s'allume, puis dit son avis.
  'compte-va': (s, t) => s.tone('sine', 330, t, 0.02, 0.24, 0.3, s.sfx, 1.5),
  'compte-fin'(s, t, { points }) {
    s.tone('sine', 495, t, 0.01, 0.12, 0.22, s.sfx, 0.66);
    const tune = points >= 9 ? [74, 78, 81, 86] : points >= 5 ? [74, 78] : points ? [69] : [];
    tune.forEach((m, i) => s.bell(m, t + 0.2 + i * 0.08, 0.09));
    if (!points) s.horn(104, t + 0.2, 0.4, 0.06);
  },
  // Les phares montent, étage par étage.
  etages(s, t, { count }) {
    for (let i = 0; i < Math.min(14, count); i++) {
      s.tone('triangle', 196 * 2 ** (i / 12), t + 0.35 + i * 0.085, 0.004, 0.17, 0.1, s.sfx);
      s.hiss(t + 0.35 + i * 0.085, 0.001, 0.2, 0.04, 'bandpass', 900 + i * 60, 1.5);
    }
  },
  // Et celui du vainqueur s'allume.
  podium(s, t) {
    [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => s.bell(m, t + 1.5 + i * 0.1, 0.1));
    [50, 57, 62, 66].forEach((m) => s.tone('triangle', 440 * 2 ** ((m - 69) / 12), t + 2.2, 0.04, 0.09, 1.8, s.sfx));
    s.horn(147, t + 2.3, 1.1, 0.07);
  },
};
