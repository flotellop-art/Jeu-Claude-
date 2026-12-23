import test from 'node:test';
import assert from 'node:assert/strict';
import { complete } from '../js/save.js';

test('une sauvegarde d’avant les trois mers est reprise au Cap', () => {
  const old = { best: 5200, bestNight: 6, won: 2, run: { night: 3, seed: 7 }, seen: { ombre: true }, feats: { port: '2026-12-23' }, totals: { runs: 4 }, settings: { son: false } };
  const d = complete(old);
  assert.deepEqual(d.seas.cap, { best: 5200, night: 6, won: 2, wind: 0, blow: 0, saved: 140, run: { night: 3, seed: 7 } });
  assert.equal(d.seas.glace.run, null);
  assert.equal(d.totals.runs, 4);
  assert.equal(d.totals.saved, 0);
  assert.equal(d.settings.son, false);
  assert.equal(d.settings.musique, true);
  assert.equal(d.sea, 'cap');
});

test('une sauvegarde récente revient telle quelle', () => {
  const d = complete({});
  d.sea = 'feu';
  d.seas.feu.best = 900;
  assert.deepEqual(complete(JSON.parse(JSON.stringify(d))), d);
  assert.equal(complete({ sea: 'atlantide' }).sea, 'cap');
});
