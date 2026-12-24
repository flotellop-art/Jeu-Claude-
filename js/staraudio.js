// Les sons de « Nuit claire ». Chaque étoile a sa note, plus aiguë quand elle est plus haute : un trait devient un air.
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];
export const noteOf = (y) => SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round((1 - y / 100) * (SCALE.length - 1))))];

export const STAR_SOUNDS = {
  etoile(s, t, y) {
    const m = noteOf(y);
    s.bell(m, t, 0.12);
    s.pluck(m + 12, t + 0.02, 0.05);
  },
  // D'une étoile à sa jumelle : la note glisse.
  saut(s, t, y) {
    s.tone('sine', 520, t, 0.02, 0.09, 0.32, s.sfx, 2.2);
    s.bell(noteOf(y) + 12, t + 0.2, 0.08);
  },
  // Un trait fermé s'ouvre.
  ouvre: (s, t) => [81, 88].forEach((m, i) => s.bell(m, t + 0.12 + i * 0.1, 0.08)),
  non(s, t) {
    s.tone('triangle', 180, t, 0.01, 0.16, 0.12, s.sfx, 0.8);
    s.tone('triangle', 150, t + 0.09, 0.01, 0.14, 0.14, s.sfx, 0.8);
  },
  retour: (s, t) => s.tone('triangle', 420, t, 0.01, 0.12, 0.16, s.sfx, 0.7),
  indice: (s, t) => [76, 83].forEach((m, i) => s.pluck(m, t + i * 0.09, 0.09)),
  // La constellation entière, de l'étoile la plus basse à la plus haute, puis l'accord.
  ciel(s, t, ys) {
    const notes = [...new Set(ys.map(noteOf))].sort((a, b) => a - b).slice(0, 9);
    notes.forEach((m, i) => s.bell(m, t + 0.1 + i * 0.085, 0.09));
    const end = t + 0.25 + notes.length * 0.085;
    [48, 60, 64, 67, 72, 79].forEach((m, i) => s.bell(m, end + i * 0.03, 0.1));
  },
};
