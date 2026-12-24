import test from 'node:test';
import assert from 'node:assert/strict';
import { complete } from '../js/save.js';
import { SEA_IDS, gates, isOpen } from '../js/seas.js';
import { KEEPER_IDS, hired, unlocked } from '../js/keepers.js';
import { tourOpen, tourSeas } from '../js/tour.js';
import { rushOpen } from '../js/rush.js';
import { taleEarned, taleOpen } from '../js/epilogue.js';
import { duelOpen } from '../js/trials.js';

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

test('« Tout ouvrir » ouvre tout, sans rien gagner', () => {
  const d = complete({});
  const doors = () => [...SEA_IDS.map((id) => isOpen(id, d.seas)), ...KEEPER_IDS.map((id) => unlocked(id, d)), tourOpen(d.seas), rushOpen(d.seas), taleOpen(d.seas), duelOpen(d.trials, d.seas, 'cap')];
  assert.ok(doors().includes(false));
  gates.open = true;
  assert.ok(doors().every(Boolean));
  assert.equal(tourSeas(d.seas).length, SEA_IDS.length);
  assert.ok(!taleEarned(d.seas) && !hired('yse', d), 'rien de gagné pour autant');
  gates.open = false;
  assert.ok(doors().includes(false));
});
