import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NUDGES, nudgeFor } from '../js/nudges.js';
import { complete } from '../js/save.js';
import { PAGES } from '../js/almanac.js';
import { drawAir } from '../js/airs.js';

const days = Array.from({ length: 40 }, (_, i) => `2026-12-${String(i % 31 + 1).padStart(2, '0')}`);

test('rien au début, puis une proposition qui change selon les jours', () => {
  const data = complete({ totals: { runs: 0 } });
  assert.equal(nudgeFor(data, days[0]), null);
  data.totals.runs = 3;
  const seen = new Set(days.map((d) => nudgeFor(data, d).id));
  assert.ok(seen.size >= 3, [...seen].join());
  assert.ok(!seen.has('tournee') && !seen.has('rush') && !seen.has('boite'));
});

test('ce qui a été essayé n’est plus proposé', () => {
  const data = complete({ totals: { runs: 9 }, trials: { trois: { stars: 1 } }, songs: { clair: { doux: 1 } }, helm: { cap: { stars: 1 } }, pair: { cap: { stars: 1 } }, haul: { best: 1 }, route: { day: '2026-12-24' }, daily: { best: 10 }, airs: [drawAir(1)], peche: { book: { sardine: { n: 1, cm: 16 } } } });
  data.brume = { cap: { points: 900, saved: 4, stars: 0 } };
  data.voute.faits = { barque: 2 };
  data.plans = [{}];
  data.robes = [{}];
  data.paint.coat = 'rouge';
  data.seen.radio = data.seen.boule = true;
  data.almanach = { janvier: '2026-12-24', fevrier: '2026-12-24' };
  for (const day of days) assert.deepEqual(nudgeFor(data, day), { id: 'page', name: 'la page de mars de l’almanach', do: 'almanach' });
  for (const { id } of PAGES) data.almanach[id] = '2026-12-24';
  for (const day of days) assert.equal(nudgeFor(data, day), null);
});

test('chaque proposition mène à un bouton qui existe', () => {
  const code = ['main', 'boite', 'atelier', 'strolls', 'crossing', 'fishing', 'fogwatch', 'stargazer', 'radio', 'globe'].map((f) => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).join('\n');
  for (const n of NUDGES) assert.match(code, new RegExp(`^\\s*'?${n.do}'?:`, 'm'), n.id);
});
