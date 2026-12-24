// Les bruits de « Bataille de neige ». `s` est l'orchestre (audio.js), `t` l'instant, `near` : de 0, au loin, à 1, tout près.
export const FRAY_SOUNDS = {
  // Un souffle : la boule part.
  'jette-boule': (s, t, { near = 1 }) => s.hiss(t, 0.02, 0.03 + 0.09 * near, 0.13, 'bandpass', 900, 0.9, 1.8),
  // Elle s'écrase.
  floc: (s, t, { near = 1 }) => {
    s.hiss(t, 0.002, 0.03 + 0.12 * near, 0.09, 'lowpass', 900, 0.7, 0.5);
    s.hiss(t + 0.02, 0.004, 0.015 + 0.04 * near, 0.16, 'highpass', 2600, 0.6, 0.7);
  },
  // En plein sur quelqu'un.
  pof: (s, t, { near = 1 }) => {
    s.hiss(t, 0.002, 0.06 + 0.2 * near, 0.1, 'lowpass', 700, 0.8, 0.45);
    s.tone('sine', 190, t, 0.004, 0.06 + 0.14 * near, 0.13, s.sfx, 0.5);
  },
  // Notre boule au but : le choc, et deux notes de bois qui montent.
  'au-but': (s, t, { n = 0 }) => [0, 7].forEach((up, i) => s.wood(72 + (n % 5) * 2 + up, t + 0.05 + i * 0.07, 0.13, s.sfx)),
  // Et sur nous : le froid dans le cou.
  'dans-le-cou': (s, t) => {
    s.hiss(t, 0.002, 0.3, 0.16, 'lowpass', 560, 0.9, 0.4);
    s.tone('triangle', 720, t + 0.08, 0.02, 0.07, 0.3, s.sfx, 0.55);
  },
  // On en a roulé une autre.
  roulee: (s, t) => s.hiss(t, 0.05, 0.035, 0.09, 'bandpass', 1500, 1.4, 1.3),
  'mains-vides': (s, t) => s.wood(52, t, 0.07, s.sfx),
};
