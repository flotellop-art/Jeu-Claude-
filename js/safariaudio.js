// Les bruits de « La chasse aux images ». `s` est l'orchestre (audio.js), `t` l'instant.
export const SAFARI_SOUNDS = {
  // Le rideau s'ouvre, se ferme, et la pellicule avance d'un cran. Une belle photo tinte.
  obturateur: (s, t, { good }) => {
    s.hiss(t, 0.001, 0.26, 0.022, 'highpass', 2600, 0.8);
    s.tone('triangle', 210, t, 0.001, 0.2, 0.035, s.sfx, 0.6);
    s.hiss(t + 0.075, 0.001, 0.2, 0.03, 'bandpass', 1900, 1.2);
    s.tone('triangle', 150, t + 0.075, 0.001, 0.16, 0.05, s.sfx, 0.6);
    for (let i = 0; i < 7; i++) s.wood(84 + (i % 2) * 3, t + 0.24 + i * 0.032, 0.055, s.sfx);
    if (good) [81, 86, 93].forEach((m, i) => s.bell(m, t + 0.16 + i * 0.09, 0.075));
  },
};
