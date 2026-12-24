// Les deux minuits où l'on veille, le 25 décembre et le 1er janvier : à « La fenêtre » (outlook.js) comme à pied (folkplay.js).
import { firework } from './galas.js';

const GOLDS = [[1, 0.8, 0.35], [1, 0.95, 0.85], [1, 0.45, 0.32]];
const VIGILS = {
  '11-25': { id: 'noel', word: () => 'Joyeux Noël !', cry: 'Joyeux Noël !' },
  '0-1': { id: 'an', word: (d) => `Bonne année ${d.getFullYear()} !`, cry: 'Bonne année !' },
};
const PARTY = 4; // minutes de feu d'artifice

// La dernière minute se compte (`left`, en secondes), et l'on fête la suite. `cry` : ce que chacun lance. Rien le reste du temps.
export function vigilAt(date) {
  const tomorrow = new Date(date.getTime() + 60_000);
  const v = VIGILS[`${tomorrow.getMonth()}-${tomorrow.getDate()}`];
  if (!v) return null;
  if (date.getDate() !== tomorrow.getDate()) return { id: v.id, left: 60 - date.getSeconds(), word: '', cry: v.cry };
  return !date.getHours() && date.getMinutes() < PARTY ? { id: v.id, left: 0, word: v.word(date), cry: v.cry } : null;
}

// Une fusée : de toutes les couleurs pour l'an neuf, dorée pour Noël. Rend le temps à attendre avant la suivante.
export function salvo(world, id, at) {
  const an = id === 'an';
  firework(world, an ? undefined : GOLDS[Math.floor(Math.random() * GOLDS.length)], at, an ? 1.6 + Math.random() : 1.8);
  return an ? 0.15 + Math.random() * 0.7 : 1.1 + Math.random() * 1.8;
}
