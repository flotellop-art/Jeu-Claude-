// Le contenu de chaque nuit : navires, monstres, récifs et météo.
import { makeRng, mixSeed } from './rng.js';

export const LAST_NIGHT = 7;

export const SHIPS = {
  barque: { name: 'Barque', speed: 5.0, turn: 1.6, r: 1.8, points: 100, hull: 0 },
  voilier: { name: 'Voilier', speed: 6.8, turn: 1.9, r: 2.0, points: 150, hull: 0 },
  cargo: { name: 'Cargo', speed: 4.0, turn: 0.95, r: 2.9, points: 250, hull: 1 },
  paquebot: { name: 'Paquebot', speed: 5.6, turn: 0.85, r: 3.3, points: 400, hull: 0 },
  canot: { name: 'Canot', speed: 5.4, turn: 2.6, r: 1.2, points: 0, hull: 99 },
  fantome: { name: 'Vaisseau fantôme', speed: 3.5, turn: 1.1, r: 2.2, points: 200, hull: 0 },
};

export const WEATHER = {
  calme: { name: 'Mer calme', text: 'Rien à signaler. Profites-en.' },
  brume: { name: 'Brume', text: 'Le faisceau porte moins large et les récifs s’effacent plus vite.' },
  orage: { name: 'Orage', text: 'Les éclairs montrent tout un instant, les rafales dévient les navires.' },
  courant: { name: 'Fort courant', text: 'La mer pousse tous les navires du même côté.' },
  rousse: { name: 'Lune rousse', text: 'Plus de monstres, mais les navires rapportent moitié plus.' },
  maree: { name: 'Marée basse', text: 'Davantage de récifs affleurent.' },
  pleine: { name: 'Pleine lune', text: 'Les récifs restent visibles, mais les navires filent plus vite.' },
};

const NIGHTS = [
  { ships: 6, gap: 8.5, cap: 2, reefs: 6, types: { barque: 1 }, foes: {} },
  { ships: 8, gap: 7.2, cap: 3, reefs: 7, types: { barque: 3, voilier: 1 }, foes: { ombre: 2 } },
  { ships: 9, gap: 6.6, cap: 3, reefs: 8, types: { barque: 3, voilier: 2, cargo: 1 }, foes: { ombre: 2, feu: 2 } },
  { ships: 11, gap: 5.9, cap: 4, reefs: 9, types: { barque: 3, voilier: 2, cargo: 2 }, foes: { ombre: 4, feu: 1, kraken: 1 } },
  { ships: 12, gap: 5.4, cap: 4, reefs: 9, types: { barque: 3, voilier: 2, cargo: 2, paquebot: 1 }, foes: { ombre: 4, kraken: 2, phalene: 6 } },
  { ships: 14, gap: 5.0, cap: 5, reefs: 10, types: { barque: 3, voilier: 3, cargo: 2, paquebot: 1 }, foes: { ombre: 4, feu: 2, kraken: 1, fantome: 3 } },
  { ships: 99, gap: 7.2, cap: 3, reefs: 11, types: { barque: 3, voilier: 2, cargo: 1 }, foes: {}, boss: true },
];

const RANDOM_WEATHER = ['brume', 'orage', 'courant', 'rousse', 'maree', 'pleine'];

// La météo est tirée au hasard, sans jamais répéter celle de la veille.
export function weatherFor(seed, night) {
  if (night <= 2) return 'calme';
  if (night === LAST_NIGHT) return 'orage';
  const rand = makeRng(mixSeed(seed, 900));
  let today = 'calme';
  for (let n = 3; n <= night; n++) {
    const before = n - 1 === LAST_NIGHT ? 'orage' : today;
    // La nuit 6 précède l'orage du Léviathan.
    today = rand.pick(RANDOM_WEATHER.filter((w) => w !== before && !(n === LAST_NIGHT - 1 && w === 'orage')));
  }
  return today;
}

export function nightPlan(seed, night) {
  const weather = weatherFor(seed, night);
  let plan;
  if (night <= LAST_NIGHT) {
    plan = structuredClone(NIGHTS[night - 1]);
  } else {
    // Veille sans fin : chaque nuit ajoute un peu de tout.
    const k = night - LAST_NIGHT;
    const rand = makeRng(mixSeed(seed, 300 + night));
    plan = {
      ships: Math.min(12 + k, 22),
      gap: Math.max(5.4 - k * 0.16, 3.4),
      cap: Math.min(5 + Math.floor(k / 3), 8),
      reefs: Math.min(9 + Math.floor(k / 2), 13),
      types: { barque: 3, voilier: 3, cargo: 2, paquebot: 1 + k * 0.15 },
      foes: { ombre: 3 + Math.floor(k / 2) },
    };
    for (const foe of rand.shuffle(['feu', 'kraken', 'phalene', 'fantome']).slice(0, 2 + (k > 3 ? 1 : 0))) {
      plan.foes[foe] = foe === 'phalene' ? 4 + k : 1 + Math.ceil(k / 3);
    }
    plan.boss = k % 5 === 0;
    if (plan.boss) plan.ships = 99;
  }
  if (weather === 'maree') plan.reefs += 3;
  if (weather === 'rousse') for (const foe in plan.foes) plan.foes[foe] = Math.ceil(plan.foes[foe] * 1.5);
  return { night, weather, ...plan };
}
