// Compare les gardiens : victoires, navires perdus et points, sur les trois mers.
// node tools/keepers.mjs [parties] [niveau] [part] [parts]
import { SEA_IDS } from '../js/seas.js';
import { KEEPERS, KEEPER_IDS } from '../js/keepers.js';
import { playRun } from './bot.mjs';

const [games, skill, part, parts] = [Number(process.argv[2] ?? 10), Number(process.argv[3] ?? 0.6), Number(process.argv[4] ?? 0), Number(process.argv[5] ?? 1)];
let i = 0;
for (const keeper of KEEPER_IDS) for (const sea of SEA_IDS) {
  if (i++ % parts !== part) continue;
  const runs = Array.from({ length: games }, (_, k) => playRun({ seed: k + 1, skill, sea, keeper, aspect: 0.56 }));
  const nights = runs.flatMap((r) => r.log);
  const lost = nights.reduce((sum, l) => sum + l.lost, 0) / nights.length;
  const score = runs.reduce((sum, r) => sum + r.score, 0) / games;
  console.log(`${KEEPERS[keeper].name.padEnd(8)} ${sea.padEnd(6)} ${runs.filter((r) => r.won).length}/${games} victoires, ${lost.toFixed(2)} naufrages par nuit, ${score.toFixed(0)} points`);
}
