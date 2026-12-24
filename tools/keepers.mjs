// Compare les gardiens, avec chacun de leurs deux pouvoirs : victoires, navires perdus et points, dans toutes les mers.
// node tools/keepers.mjs [parties] [niveau] [part] [parts]
import { SEA_IDS } from '../js/seas.js';
import { KEEPERS, KEEPER_IDS } from '../js/keepers.js';
import { armed } from '../js/arts.js';
import { playRun } from './bot.mjs';

const [games, skill, part, parts] = [Number(process.argv[2] ?? 10), Number(process.argv[3] ?? 0.6), Number(process.argv[4] ?? 0), Number(process.argv[5] ?? 1)];
let i = 0;
for (const keeper of KEEPER_IDS) for (const art of [false, true]) {
  if (i++ % parts !== part) continue;
  const runs = SEA_IDS.flatMap((sea) => Array.from({ length: games }, (_, k) => playRun({ seed: k + 1, skill, sea, keeper, art, aspect: 0.56 })));
  const nights = runs.flatMap((r) => r.log);
  const lost = nights.reduce((sum, l) => sum + l.lost, 0) / nights.length;
  const score = runs.reduce((sum, r) => sum + r.score, 0) / runs.length;
  console.log(`${KEEPERS[keeper].name.padEnd(8)} ${armed(keeper, art).power.padEnd(15)} ${runs.filter((r) => r.won).length}/${runs.length} victoires, ${lost.toFixed(2)} naufrages par nuit, ${score.toFixed(0)} points`);
}
