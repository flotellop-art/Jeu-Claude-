import test from 'node:test';
import assert from 'node:assert/strict';
import { TOP_WIND, WINDS, openWind, windLives, windMods, windTwist } from '../js/winds.js';
import { Night, boundsFor } from '../js/sim.js';
import { modsFrom } from '../js/upgrades.js';
import { nightPlan } from '../js/nights.js';

const gale = (force, o = {}) => new Night({ seed: 5, night: 4, mods: windMods(modsFrom([]), force), lives: 4, twist: windTwist(null, force), maxLives: windLives(4, force), bounds: boundsFor(0.6), ...o });

test('le vent s’ouvre force par force, après chaque victoire', () => {
  assert.equal(openWind({ won: 0 }), 0);
  assert.equal(openWind({ won: 3 }), 1, 'une victoire d’avant les vents ouvre la première force');
  assert.deepEqual([1, 2, TOP_WIND].map((wind) => openWind({ won: 1, wind })), [2, 3, TOP_WIND]);
});

test('sans vent, rien ne change', () => {
  assert.deepEqual(windMods(modsFrom([]), 0), modsFrom([]));
  assert.equal(windTwist(null, 0), null);
  assert.equal(windLives(4, 0), 4);
});

test('chaque force garde les règles des précédentes', () => {
  const nights = Array.from({ length: TOP_WIND + 1 }, (_, force) => gale(force));
  const [calm, one, two, three, , five] = nights;
  assert.ok(one.pace > calm.pace && nights.slice(1).every((n) => n.pace === one.pace));
  assert.ok(two.foeQueue.length > one.foeQueue.length);
  assert.equal(three.plan.reefs, two.plan.reefs + 2);
  assert.ok(three.memory < two.memory);
  assert.ok(five.mods.recharge < three.mods.recharge);
  assert.deepEqual(nights.map((n) => n.maxLives), [4, 4, 4, 4, 3, 3, 3]);
  assert.equal(windLives(1, 6), 1, 'il reste toujours une lanterne');
  for (let i = 1; i < nights.length; i++) assert.ok(nights[i].scoreMul > nights[i - 1].scoreMul);
});

test('par ouragan, le maître arrive furieux et plus robuste', () => {
  const [calm, wild] = [0, TOP_WIND].map((force) => gale(force, { night: 7 }));
  const [a, b] = [calm, wild].map((n) => n.spawnFoe('leviathan'));
  assert.ok(!a.rage && b.rage && b.hp > a.hp);
});

test('le marché de l’aube et le vent s’ajoutent', () => {
  const both = windTwist({ foes: 2, reefs: 3, ships: 1, calm: true }, 3);
  assert.deepEqual(both, { foes: 2.8, reefs: 5, ships: 1, calm: true, fury: false });
  assert.ok(nightPlan(5, 4, 'cap', both).foes.ombre > nightPlan(5, 4, 'cap', { foes: 2 }).foes.ombre);
  assert.ok(WINDS.every((w) => w.name && w.text.length < 60));
});
