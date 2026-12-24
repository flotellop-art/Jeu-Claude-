// La Grande Veille : les cinq maîtres à la suite, chacun chez lui, avec les mêmes lanternes du début à la fin.
import { FIRST_SEAS, gates } from './seas.js';
import { offer } from './upgrades.js';

export const RUSH = ['cap', 'glace', 'feu', 'ys', 'bout'];
export const RUSH_FAST = 360; // secondes, pour l'exploit
export const RUSH_KIT = 3; // améliorations choisies avant de partir

export const rushOpen = (seas) => gates.open || FIRST_SEAS.every((id) => seas[id].won > 0);

export const newRush = (seed, keeper, lives) => ({
  rush: true, stage: 0, time: 0, splits: [], seed, sea: RUSH[0], keeper, night: 7, lives, combo: 0, flash: 1, score: 0, owned: [], stats: { saved: 0, lost: 0, kills: 0 }, dawn: { kit: RUSH_KIT },
});

// Trois cartes utiles partout : celles d'une seule mer ne serviraient qu'une fois.
export const rushOffer = (run, maxLives) => offer(run.seed + run.stage * 31 + (run.dawn?.kit ?? 0), 7, run.owned, run.lives, maxLives, '');

// Un maître est tombé, ou la dernière lanterne. Renvoie 'suite', 'gagne' ou 'perdu'.
export function rushStage(run, night) {
  const time = Math.round(night.time * 10) / 10;
  run.time = Math.round((run.time + time) * 10) / 10;
  run.splits.push(time);
  [run.lives, run.combo, run.flash] = [night.lives, night.combo, night.flash];
  for (const k of ['saved', 'lost', 'kills']) run.stats[k] += night[k];
  if (night.over !== 'aube') return 'perdu';
  run.stage += 1;
  if (run.stage === RUSH.length) return 'gagne';
  run.sea = RUSH[run.stage];
  return 'suite';
}

// Garde le meilleur essai : d'abord le nombre de maîtres vaincus, ensuite le temps. Renvoie vrai si c'est un record.
export function logRush(book, run) {
  const better = run.stage > book.stage || (run.stage === RUSH.length && run.stage === book.stage && run.time < book.time);
  if (run.stage === RUSH.length) book.won += 1;
  if (better) Object.assign(book, { stage: run.stage, time: run.time, keeper: run.keeper, lives: run.lives });
  return better;
}
