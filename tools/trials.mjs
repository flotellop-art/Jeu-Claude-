// Mesure les épreuves avec des joueurs automatiques : node tools/trials.mjs [essais] [format] [id…]
import { makeBot, playNight, trialNight } from './bot.mjs';
import { TRIALS, clock, starsNow } from '../js/trials.js';

const [games = 6, aspect = 0.5, ...ids] = process.argv.slice(2);
for (const t of TRIALS.filter((o) => !ids.length || ids.includes(o.id))) {
  const cells = [0.2, 0.7, 1].map((skill) => {
    const got = [0, 0, 0, 0];
    const times = [];
    for (let i = 0; i < Number(games); i++) {
      const n = playNight(trialNight(t, Number(aspect)), makeBot(skill, 50 + i), 320);
      got[n.over === 'aube' ? starsNow(n) : 0]++;
      if (n.over === 'aube') times.push(clock(n));
    }
    times.sort((a, b) => a - b);
    return `${got.join('/')} ${times.length ? `${Math.round(times[0])}-${Math.round(times[times.length >> 1])} s` : ''}`.padEnd(22);
  });
  console.log(t.id.padEnd(12), t.by.padEnd(10), cells.join(' | '));
}
