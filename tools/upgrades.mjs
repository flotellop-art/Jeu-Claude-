// Compare les améliorations, seules, puis les merveilles avec la paire qui les ouvre : navires perdus par nuit.
// node tools/upgrades.mjs [parties] [niveau] [part] [parts]
import { Night, boundsFor } from '../js/sim.js';
import { modsFrom, UPGRADES, WONDERS } from '../js/upgrades.js';
import { makeBot, playNight } from './bot.mjs';

const [games, skill, part, parts] = [Number(process.argv[2] ?? 30), Number(process.argv[3] ?? 0), Number(process.argv[4] ?? 0), Number(process.argv[5] ?? 1)];
const trial = (owned, sea = 'cap') => {
  let lost = 0;
  let score = 0;
  let time = 0;
  let n = 0;
  for (let seed = 1; seed <= games; seed++) {
    for (const night of [4, 5, 6]) {
      const mods = modsFrom(owned);
      const g = playNight(new Night({ seed, night, sea, mods, lives: 99, flash: mods.flashMax, bounds: boundsFor(0.56) }), makeBot(skill, seed));
      lost += g.lost - g.rescued;
      score += g.score;
      time += g.time;
      n++;
    }
  }
  return `${(lost / n).toFixed(2)} lanternes, ${(score / n).toFixed(0)} points, ${(time / n).toFixed(0)} s`;
};
const rows = [['(aucune)', []], ...UPGRADES.filter((u) => !u.heal).map((u) => [u.id, [u.id], u.seas?.[0]]),
  ...WONDERS.flatMap((w) => [[w.needs.join('+'), w.needs, w.seas?.[0]], [w.id, [...w.needs, w.id], w.seas?.[0]]])];
rows.forEach(([name, owned, sea], i) => {
  if (i % parts === part) console.log(name.padEnd(18), trial(owned, sea));
});
