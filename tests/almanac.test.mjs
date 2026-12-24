import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES, TALLIES, current, freshPages, have, isDone, readable, stamped } from '../js/almanac.js';
import { SEASONS, seasonOf } from '../js/seasons.js';
import { MONTH_IDS, monthSvg } from '../js/almanacart.js';
import { COATS, LIGHTS, earned } from '../js/paint.js';
import { SEA_IDS } from '../js/seas.js';
import { TRIALS } from '../js/trials.js';
import { FEATS } from '../js/feats.js';
import { FISH } from '../js/fishbook.js';
import { WONDERS } from '../js/upgrades.js';
import { SONG_IDS } from '../js/songs.js';
import { TOP_NOTES } from '../js/veillee.js';
import { PIECES } from '../js/cabinet.js';
import { CROSSING_IDS } from '../js/helm.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';

const DAY = '2026-12-24';
// Une partie où tout est fait.
const whole = () => complete({
  totals: { runs: 99, saved: 2000, kills: 2000, wishes: 20 }, seas: Object.fromEntries(SEA_IDS.map((id) => [id, { won: 1 }])),
  trials: Object.fromEntries(TRIALS.map((t) => [t.id, { stars: 3 }])), songs: Object.fromEntries(SONG_IDS.map((id) => [id, { doux: 3, vif: 3 }])),
  feats: Object.fromEntries(FEATS.map((f) => [f.id, DAY])), wonders: Object.fromEntries(WONDERS.map((w) => [w.id, 1])), letters: { cap: 7 }, nights: { plancton: 1 },
  helm: Object.fromEntries(CROSSING_IDS.map((id) => [id, { stars: 3 }])), haul: { best: 9 }, route: { days: 3 }, daily: { day: DAY, best: 500 }, tour: { stage: 8 }, rush: { stage: 5 }, tale: 1, family: { won: 1 },
  peche: { book: Object.fromEntries(FISH.map((f) => [f.id, { n: 1, cm: 10 }])) }, paint: { coat: 'ecume' },
});

test('douze pages dans l’ordre, trois lignes par page, une image et une saison', () => {
  assert.deepEqual(PAGES.map((p) => p.id), MONTH_IDS);
  assert.deepEqual(Object.values(SEASONS).flat(), MONTH_IDS);
  for (const p of PAGES) {
    assert.equal(p.tasks.length, 3, p.id);
    assert.ok(p.saying && p.name && p.of.startsWith('d') && seasonOf(p.id));
    const svg = monthSvg(p.id, p.name);
    assert.ok(!/undefined|NaN/.test(svg), p.id);
    assert.equal(svg.match(/<g/g)?.length ?? 0, svg.match(/<\/g>/g)?.length ?? 0, p.id);
  }
  const sayings = PAGES.flatMap((p) => p.tasks.map((t) => `${t.count} ${t.want}`));
  assert.equal(new Set(sayings).size, sayings.length, 'la même chose est demandée deux fois');
});

test('chaque ligne peut se faire, et mène à un bouton qui existe', () => {
  const tops = { maîtres: SEA_IDS.length, étoiles: TRIALS.length * 3, notes: TOP_NOTES, espèces: FISH.length, exploits: FEATS.length, merveilles: WONDERS.length, pièces: PIECES.length, traversées: CROSSING_IDS.length, étapes: 8, duels: 5, rois: SEA_IDS.length };
  const code = ['main', 'boite', 'atelier', 'strolls', 'crossing', 'fishing', 'radio'].map((f) => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')).join('\n');
  for (const t of PAGES.flatMap((p) => p.tasks)) {
    assert.ok(TALLIES.includes(t.count), t.text);
    assert.ok(t.want <= (tops[t.count] ?? Infinity), t.text);
    assert.match(code, new RegExp(`^\\s*'?${t.go}'?:`, 'm'), t.text);
  }
});

test('deux lignes décollent la page suivante, trois la finissent', () => {
  const data = complete({ totals: { runs: 5, saved: 30 } });
  assert.equal(readable(data), 1);
  assert.equal(current(data).id, 'janvier');
  data.trials.trois = { stars: 3 };
  assert.equal(readable(data), 2);
  assert.deepEqual(freshPages(data, DAY), []);
  data.songs.clair = { doux: 1 };
  assert.deepEqual(freshPages(data, DAY).map((p) => p.id), ['janvier']);
  assert.deepEqual(data.almanach, { janvier: DAY });
  assert.equal(current(data).id, 'fevrier');
  assert.deepEqual(freshPages(data, DAY), [], 'une page finie ne s’annonce qu’une fois');
  assert.equal(have(PAGES[0].tasks[0], data), 30);
});

test('une page finie le reste, même si l’on repeint la tour en rouge', () => {
  const data = whole();
  data.airs = [{}];
  assert.equal(freshPages(data, DAY).length, 12, 'toute l’année d’un coup, dans l’ordre');
  assert.equal(stamped(data), 12, PAGES.filter((p) => !data.almanach[p.id]).map((p) => p.tasks.filter((t) => !isDone(t, data)).map((t) => t.text)).join());
  for (const p of [...COATS, ...LIGHTS].filter((o) => o.need && (o.need[0] === 'pages' || SEASONS[o.need[0]]))) assert.ok(earned(p, data), p.id);
  data.paint.coat = 'mer';
  assert.equal(stamped(data), 12);
  assert.equal(current(data).id, 'decembre');
});

test('l’almanach suit la sauvegarde, et réunit celui de deux appareils', () => {
  const [a, b] = [complete({ almanach: { janvier: '2026-12-24' } }), complete({ almanach: { janvier: '2026-12-20', fevrier: '2026-12-25' } })];
  assert.deepEqual(merge(a, b).almanach, { fevrier: '2026-12-25', janvier: '2026-12-20' });
  assert.deepEqual(complete({}).almanach, {});
});
