// Mesure la difficulté : node tools/bots.mjs [parties] [format écran] [niveaux]
import { Night, boundsFor, MAX_LIVES } from '../js/sim.js';
import { modsFrom } from '../js/upgrades.js';
import { makeBot, idle, playNight, playRun } from './bot.mjs';

const games = Number(process.argv[2] ?? 40);
const aspect = Number(process.argv[3] ?? 0.56);

const levels = (process.argv[4] ?? '-0.5,0,0.5,1').split(',').map(Number);
console.log(`Format ${aspect}, ${games} parties par ligne`);
let lost = 0;
let saved = 0;
for (let seed = 1; seed <= games; seed++) {
  const n = playNight(new Night({ seed, night: 1, mods: modsFrom([]), lives: 99, bounds: boundsFor(aspect) }), idle());
  lost += n.lost;
  saved += n.saved;
}
console.log(`Nuit 1 sans jouer : ${((100 * saved) / (saved + lost)).toFixed(0)} % des navires au port`);

for (const skill of levels) {
  const runs = Array.from({ length: games }, (_, i) => playRun({ seed: i + 1, skill, aspect }));
  const won = runs.filter((r) => r.won).length;
  const reach = [1, 2, 3, 4, 5, 6, 7].map((n) => runs.filter((r) => r.night >= n).length);
  const perNight = [1, 2, 3, 4, 5, 6, 7].map((n) => {
    const rows = runs.map((r) => r.log[n - 1]).filter(Boolean);
    if (!rows.length) return '-';
    const avg = (k) => rows.reduce((s, r) => s + r[k], 0) / rows.length;
    return `${avg('lost').toFixed(1)}/${avg('time').toFixed(0)}s`;
  });
  console.log(`Niveau ${skill} : ${won}/${games} victoires | arrivés à la nuit n : ${reach.join(' ')} | pertes et durée : ${perNight.join('  ')}`);
}
