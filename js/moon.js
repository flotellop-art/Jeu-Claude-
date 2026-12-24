// La vraie lune : son âge ce soir, son nom, et le petit dessin qui va avec.
const DAY = 86400000;
export const MONTH = 29.530588853; // d'une nouvelle lune à la suivante, en jours
const RAD = Math.PI / 180;

// Où en est la lune, de 0 (nouvelle) à 1 (nouvelle encore) ; 0,5 est la pleine lune. C'est l'écart entre la lune et le soleil
// dans le ciel, avec leurs plus grandes irrégularités : juste à une heure près, à notre époque.
export function phaseAt(ms) {
  const t = (ms / DAY + 2440587.5 - 2451545) / 36525; // en siècles, depuis l'an 2000
  const far = 297.8501921 + 445267.1114034 * t;
  const sun = 357.5291092 + 35999.0502909 * t;
  const moon = 134.9633964 + 477198.8675055 * t;
  const wave = (a, deg) => a * Math.sin(deg * RAD);
  const gap = far + wave(6.289, moon) - wave(2.1, sun) + wave(1.274, 2 * far - moon) + wave(0.658, 2 * far) + wave(0.214, 2 * moon) + wave(0.11, far);
  return (((gap / 360) % 1) + 1) % 1;
}

// La part du disque que le soleil éclaire, de 0 à 1.
export const litOf = (phase) => (1 - Math.cos(phase * Math.PI * 2)) / 2;

const NAMES = ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse', 'Pleine lune', 'Lune gibbeuse', 'Dernier quartier', 'Dernier croissant'];
// Les quatre temps de la lune durent deux jours ; les noms du milieu prennent le reste.
const EDGE = 1 / MONTH;
export function moonName(phase) {
  const quarter = Math.round(phase * 4);
  if (Math.abs(phase * 4 - quarter) < EDGE * 4) return NAMES[(quarter % 4) * 2];
  return NAMES[Math.floor(phase * 4) * 2 + 1];
}

// La lune de ce soir, à neuf heures : son âge, et dans combien de soirs elle sera pleine.
export function tonight(now = new Date()) {
  const at = new Date(now).setHours(21, 0, 0, 0);
  const full = (days) => moonName(phaseAt(at + days * DAY)) === 'Pleine lune';
  let wait = 0;
  while (!full(wait)) wait++;
  return { phase: phaseAt(at), wait, full: !wait };
}

// Son nom ne change pas en cours de nuit : jusqu'à midi, c'est encore celui de la veille au soir.
export const nameOfNight = (date) => moonName(phaseAt(new Date(date.getTime() - DAY / 2).setHours(21, 0, 0, 0)));

// Le dessin, vu de l'hémisphère nord : elle se remplit par la droite.
export function moonSvg(phase) {
  const [r, up] = [10, phase < 0.5];
  const wide = (Math.cos(phase * Math.PI * 2) * r).toFixed(2); // la demi-largeur du bord de l'ombre
  const edge = `A${Math.abs(wide)} ${r} 0 0 ${(wide > 0) === up ? 0 : 1} 12 ${12 - r}`;
  return `<svg class="croissant" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${r}" fill="#24485a"/><path d="M12 ${12 - r}A${r} ${r} 0 0 ${up ? 1 : 0} 12 ${12 + r}${edge}Z" fill="#fff3d2"/></svg>`;
}
