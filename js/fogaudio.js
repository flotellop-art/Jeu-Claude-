// Les sons de « La purée de pois » : la corne, les navires qui répondent, ceux qui sont perdus, et le butor qui l'imite.

// La note de chaque navire. La même à l'arrivée, au bal, et dans la brume.
export const PITCH = {
  barque: 220, voilier: 262, cargo: 98, paquebot: 82, briseglace: 92, pirogue: 294, jonque: 123, thonier: 175, souveraine: 55, corbin: 131, ballon: 349, avion: 185, dirigeable: 110, palace: 87,
  felouque: 247, char: 330, roulotte: 156, serail: 104, gondole: 277, aviron: 370, catamaran: 196, opera: 116, ferblanc: 466, grenouille: 311, tortillard: 415, boite: 147,
};
const pitch = (e) => PITCH[e.kind] ?? 160;
// Les plus graves s'entendent aussi à l'octave, sinon un téléphone n'en dirait rien.
const high = (f) => f * (f < 80 ? 8 : f < 180 ? 4 : 2);

export const FOG_SOUNDS = {
  // Deux notes, la seconde plus bas : on la sent dans les vitres. Plus elle est gonflée, plus elle dure.
  trompe(s, t, { power, all }) {
    const d = 0.22 + power * 0.95;
    const v = 0.07 + power * 0.07;
    s.horn(98, t, d, v);
    s.horn(147, t, d, v * 0.55);
    s.tone('triangle', 588, t, 0.04, 0.1 + power * 0.05, d, s.sfx, 0.98);
    if (power > 0.5) s.horn(73.4, t + d + 0.1, 0.5 + power * 0.4, v * 1.1);
    s.hiss(t, 0.05, 0.1 + power * 0.1, d, 'lowpass', 620, 0.6);
    if (!all) return;
    [49, 73.4, 98, 123.5].forEach((f, i) => s.horn(f, t + 0.05 * i, 2, 0.055));
    s.hiss(t, 0.3, 0.2, 2.2, 'lowpass', 480, 0.5);
  },
  // « Entendu » : deux coups brefs, dans sa voix.
  repond(s, t, e) {
    const f = pitch(e);
    for (const [k, at, d] of [[1, 0, 0.13], [1.26, 0.34, 0.26]]) {
      s.horn(f * k, t + at, d, 0.07);
      s.tone('triangle', high(f) * k, t + at, 0.02, 0.09, d, s.sfx);
    }
  },
  // Perdu : une longue note qui tombe.
  egare(s, t, e) {
    const f = pitch(e);
    s.tone('sawtooth', f, t, 0.12, 0.08, 1.05, s.sfx, 0.8);
    s.tone('triangle', high(f), t, 0.12, 0.17, 1.05, s.sfx, 0.8);
  },
  poumons(s, t) {
    s.hiss(t, 0.02, 0.3, 0.45, 'bandpass', 1400, 0.8, 0.35);
    s.tone('triangle', 150, t, 0.02, 0.06, 0.4, s.sfx, 0.5);
  },
  // Il se pose, puis avale de l'air par gorgées, avant de chanter presque juste.
  butor(s, t) {
    for (let i = 0; i < 5; i++) s.hiss(t + i * 0.12, 0.03, 0.4 - i * 0.04, 0.09, 'bandpass', 620, 1.2, 0.6);
    for (let i = 0; i < 3; i++) s.tone('triangle', 380 + i * 60, t + 0.75 + i * 0.16, 0.02, 0.16, 0.09, s.sfx, 1.4);
  },
  'butor-chant'(s, t) {
    for (let i = 0; i < 2; i++) s.tone('triangle', 460 + i * 80, t + i * 0.13, 0.02, 0.14, 0.08, s.sfx, 1.4);
    s.tone('sine', 104, t + 0.3, 0.09, 0.26, 0.75, s.sfx, 0.86);
    s.tone('triangle', 618, t + 0.3, 0.09, 0.2, 0.7, s.sfx, 0.86);
    s.horn(103, t + 0.3, 0.5, 0.05);
  },
  'butor-vole'(s, t) {
    [0, 0.2, 0.36].forEach((d, i) => {
      s.roar(t + d, 420 - i * 50, 0.16, 0.1);
      s.hiss(t + d, 0.01, 0.16, 0.12, 'bandpass', 1500, 2);
    });
    for (let i = 0; i < 6; i++) s.hiss(t + 0.3 + i * 0.13, 0.03, 0.17 - i * 0.02, 0.09, 'bandpass', 560, 1.2, 0.6);
    [74, 81].forEach((m, i) => s.bell(m, t + 0.15 + i * 0.09, 0.09));
  },
  charme: (s, t) => [311, 330].forEach((f) => s.tone('triangle', f * 2, t, 0.03, 0.11, 0.5, s.sfx, 0.94)),
  // Le soleil : tout le port ouvre ses volets.
  eclaircie(s, t) {
    [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => s.bell(m, t + i * 0.13, 0.1));
    [110, 165, 220].forEach((f, i) => s.horn(f, t + 0.7 + i * 0.22, 0.8, 0.035));
  },
};
