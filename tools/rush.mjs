// Mesure la Grande Veille avec des joueurs automatiques : node tools/rush.mjs [parties] [format] [niveaux]
import { playRush } from './bot.mjs';
import { RUSH } from '../js/rush.js';

const [games = 10, aspect = 0.56, skills = '0,0.5,1'] = process.argv.slice(2);
for (const skill of skills.split(',').map(Number)) {
  const runs = Array.from({ length: Number(games) }, (_, i) => playRush({ seed: 700 + i * 17, skill, aspect: Number(aspect) }));
  const won = runs.filter((r) => r.won).sort((a, b) => a.time - b.time);
  const mean = RUSH.map((sea, i) => {
    const t = runs.map((r) => r.splits[i]).filter((v) => v);
    return `${sea} ${t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : '-'} s (${runs.filter((r) => r.stage > i).length})`;
  });
  console.log(`Niveau ${skill} : ${won.length}/${games} gagnées, lanternes ${won.map((r) => r.lives).join('')}, temps ${won.map((r) => Math.round(r.time)).join(' ')} | ${mean.join(', ')}`);
}
