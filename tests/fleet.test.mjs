import test from 'node:test';
import assert from 'node:assert/strict';
import { FLEET, REGULAR, christen, enter, hullName, isRegular, wordOf } from '../js/fleet.js';
import { SEAS } from '../js/seas.js';
import { SHIPS } from '../js/nights.js';
import { makeRng } from '../js/rng.js';

test('chaque type de navire a assez de noms, tous différents, avec le mot du capitaine', () => {
  assert.equal(new Set(FLEET.map((s) => s.name)).size, FLEET.length);
  assert.ok(FLEET.every((s) => SHIPS[s.type] && wordOf(s.name).length < 75));
  const types = new Set(Object.values(SEAS).flatMap((sea) => [...sea.nights, sea.endless].flatMap((n) => Object.keys(n.types))));
  for (const type of types) assert.ok(FLEET.filter((s) => s.type === type).length >= 6, type);
});

test('un navire coulé revient avec un numéro', () => {
  assert.deepEqual([0, 1, 3, 8, 9, 13].map((lost) => hullName('La Puce', lost)), ['La Puce', 'La Puce II', 'La Puce IV', 'La Puce IX', 'La Puce X', 'La Puce XIV']);
});

test('au troisième retour, le navire devient un habitué, une seule fois', () => {
  const book = {};
  assert.deepEqual([1, 1, 0, 1, 1].map((home) => enter(book, 'La Mouette', !!home)), [false, false, false, true, false]);
  assert.ok(isRegular(book, 'La Mouette') && !isRegular(book, 'La Puce'));
  assert.deepEqual(book['La Mouette'], { saved: REGULAR + 1, lost: 1 });
});

test('deux navires en mer n’ont pas le même nom, et les connus reviennent plus souvent', () => {
  const rand = makeRng(4);
  const atSea = new Set();
  for (let i = 0; i < 14; i++) atSea.add(christen('barque', {}, atSea, rand));
  assert.equal(atSea.size, 14);
  assert.equal(christen('barque', {}, atSea, rand), null);
  assert.equal(christen('canot', {}, new Set(), rand), null);
  let known = 0;
  for (let i = 0; i < 2000; i++) known += christen('barque', { 'La Puce': { saved: 2, lost: 0 } }, new Set(), rand) === 'La Puce';
  assert.ok(known > 450 && known < 660, `${known}`);
});
