// Mesure la Tournée avec des joueurs automatiques : node tools/tour.mjs [parties] [format] [niveaux] [mers] [vent] [trouvailles]
import { playTour } from './bot.mjs';
import { ROWS } from '../js/tour.js';

const [games = 20, aspect = 0.56, skills = '0,0.5,1', seas = 'cap,glace,feu', force = 0, finds = ''] = process.argv.slice(2);
for (const skill of skills.split(',').map(Number)) {
  const runs = Array.from({ length: Number(games) }, (_, i) => playTour({ seed: 900 + i * 31, skill, aspect: Number(aspect), seas: seas.split(','), force: Number(force), finds: finds ? finds.split(',') : [] }));
  const nights = runs.flatMap((r) => r.log);
  const mean = (list, f) => (list.length ? (list.reduce((s, x) => s + f(x), 0) / list.length).toFixed(1) : '-');
  const rows = Array.from({ length: ROWS + 1 }, (_, i) => {
    const list = nights.filter((n) => n.row === i + 1);
    return `${i + 1}: ${mean(list, (n) => n.lost)} (${list.filter((n) => n.over !== 'aube').length})`;
  });
  const kinds = ['nuit', 'gros', 'grande', 'maitre'].map((k) => `${k} ${mean(nights.filter((n) => n.kind === k), (n) => n.lost)}`);
  console.log(`Niveau ${skill} : ${runs.filter((r) => r.won).length}/${games} gagnées, ${mean(runs, (r) => r.log.reduce((s, n) => s + n.time, 0) / 60)} min de jeu, ${mean(runs, (r) => r.log.length)} nuits | naufrages par rang (défaites) ${rows.join(', ')} | par étape ${kinds.join(', ')}`);
}
