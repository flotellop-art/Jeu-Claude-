// Les vents contraires : une fois le maître d'une mer vaincu, on peut y revenir par vent plus fort.
// Chaque force garde les règles des précédentes et en ajoute une.
export const WINDS = [
  { name: 'Jolie brise', text: 'Les navires filent 12 % plus vite.' },
  { name: 'Vent frais', text: 'Davantage de monstres.' },
  { name: 'Grand frais', text: 'Deux récifs de plus, et ils s’effacent plus vite.' },
  { name: 'Coup de vent', text: 'Une lanterne de moins.' },
  { name: 'Tempête', text: 'Ton pouvoir se recharge deux fois moins vite.' },
  { name: 'Ouragan', text: 'Le maître arrive déjà furieux, et plus robuste.' },
];
export const TOP_WIND = WINDS.length;
export const windName = (force) => (force ? `${WINDS[force - 1].name}, force ${force}` : 'Vent calme');

// La plus grande force ouverte dans une mer.
export const openWind = (sea) => (sea.won ? Math.min(TOP_WIND, Math.max(1, (sea.wind ?? 0) + 1)) : 0);

// Réglages du gardien (mods), changés par le vent. Les points suivent la force.
export function windMods(m, force) {
  if (force >= 1) m.pace *= 1.12;
  if (force >= 3) m.memory *= 0.55;
  if (force >= 5) m.recharge *= 0.5;
  m.score *= 1 + force * 0.15;
  return m;
}

// Ce que le vent ajoute à la nuit, par-dessus le marché conclu à l'aube.
export function windTwist(twist, force) {
  if (force < 2) return twist;
  return { ...twist, foes: (twist?.foes ?? 1) * 1.4, reefs: (twist?.reefs ?? 0) + (force >= 3 ? 2 : 0), fury: force >= 6 };
}

export const windLives = (lives, force) => Math.max(1, lives - (force >= 4 ? 1 : 0));
