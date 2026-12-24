// Les sons du lamparo : le treuil, le filet qui ruisselle, une note par poisson, et le phoque.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const LADDER = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89, 91, 93, 96, 98]; // cinq notes qui montent, jamais fausses

// Un aboiement de phoque : une voix rauque dans un seau.
function bark(s, t, f, v) {
  s.roar(t, f, 0.16, v);
  s.tone('sawtooth', f * 2.02, t, 0.02, v * 0.22, 0.14, s.sfx, 0.72);
  s.hiss(t, 0.02, v * 0.9, 0.13, 'bandpass', 900, 2.2, 0.7);
}
// Les petits bruits de tout un banc : un seul à la fois suffit.
const quiet = {};
function often(key, t, gap) {
  if (t < (quiet[key] ?? 0) && t > (quiet[key] ?? 0) - 2) return false;
  quiet[key] = t + gap;
  return true;
}

// `s` : le son du jeu, `t` : l'instant, `e` : l'événement.
export const LAMPARO_SOUNDS = {
  // Un banc arrive : des bulles. Un rare tinte, un roi gronde doucement.
  banc(s, t, e) {
    if (e.kind === 'roi') {
      s.roar(t, 52, 1.5, 0.12);
      [50, 57, 62, 66].forEach((m, i) => s.tone('triangle', hz(m), t + 0.2 + i * 0.16, 0.1, 0.07, 1.6));
    } else if (e.kind === 'rare') [81, 88, 93].forEach((m, i) => s.bell(m, t + i * 0.13, 0.05));
    else for (let i = 0; i < 5; i++) s.tone('sine', 420 + i * 70 + (i % 2) * 120, t + i * 0.07, 0.006, 0.035, 0.07, s.sfx, 1.7);
  },
  croise: (s, t) => s.tone('sine', 1244, t, 0.004, 0.045, 0.18, s.sfx, 1.12),
  // Il mord à la lumière : une goutte.
  mord(s, t) {
    if (often('mord', t, 0.07)) s.tone('sine', 760 + Math.random() * 260, t, 0.004, 0.05, 0.07, s.sfx, 1.6);
  },
  cabriole(s, t) {
    if (often('cabriole', t, 0.09)) s.hiss(t, 0.004, 0.12, 0.16, 'bandpass', 1900, 1.1, 0.5);
  },
  // Le treuil : une crémaillère qui accélère.
  hisse(s, t) {
    for (let i = 0; i < 9; i++) s.hiss(t + i * (0.06 - i * 0.0022), 0.001, 0.3, 0.03, 'bandpass', 1300 + i * 90, 6);
    s.tone('sawtooth', 92, t, 0.05, 0.05, 0.42, s.sfx, 1.9);
  },
  // L'eau ruisselle, et chaque poisson joue sa note.
  filet(s, t, { count, thief }) {
    s.hiss(t, 0.02, 0.4, 0.9, 'bandpass', 1500, 0.6, 0.45);
    s.hiss(t + 0.25, 0.1, 0.16, 1, 'highpass', 3200, 0.5);
    if (!count) return s.tone('triangle', 196, t + 0.12, 0.01, 0.1, 0.35, s.sfx, 0.7);
    const gap = Math.min(0.085, 0.95 / count);
    for (let i = 0; i < Math.min(count, 28); i++) s.bell(LADDER[Math.min(i, LADDER.length - 1)], t + 0.08 + i * gap, 0.075);
    if (count > 9) [50, 57, 62, 66, 69].forEach((m) => s.tone('triangle', hz(m), t + 0.12 + Math.min(count, 28) * gap, 0.03, 0.08, 1.7));
    if (thief) bark(s, t + 0.4, 150, 0.14);
  },
  plouf(s, t) {
    s.hiss(t, 0.004, 0.42, 0.5, 'lowpass', 900, 0.5, 0.35);
    s.tone('sine', 130, t, 0.004, 0.16, 0.28, s.sfx, 0.5);
  },
  phoque(s, t) {
    [0, 0.24, 0.62].forEach((d, i) => bark(s, t + d, 172 - i * 9, 0.17));
  },
  gloup(s, t) {
    s.tone('sine', 320, t, 0.006, 0.2, 0.13, s.sfx, 0.32);
    s.tone('sine', 210, t + 0.13, 0.006, 0.12, 0.1, s.sfx, 1.7);
  },
  // Vexé, il s'en va en le disant.
  ouste(s, t) {
    [0, 0.17, 0.33].forEach((d, i) => bark(s, t + d, 205 - i * 26, 0.15));
    s.hiss(t + 0.3, 0.004, 0.34, 0.5, 'bandpass', 1100, 0.7, 0.5);
    [74, 81].forEach((m, i) => s.bell(m, t + 0.12 + i * 0.09, 0.09));
  },
  // Au vivier : des miettes qui tombent, et des bouches pleines.
  miettes(s, t) {
    for (let i = 0; i < 7; i++) s.tone('sine', 520 + ((i * 137) % 400), t + 0.28 + i * 0.045, 0.004, 0.06, 0.07, s.sfx, 1.5);
  },
  miam(s, t) {
    if (often('miam', t, 0.2)) s.tone('sine', 300 + Math.random() * 160, t, 0.005, 0.07, 0.08, s.sfx, 0.55);
  },
  maree(s, t) {
    s.tollBell(62, t, 0.09, s.sfx);
    s.tollBell(62, t + 0.9, 0.07, s.sfx);
  },
};
