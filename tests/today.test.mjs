import test from 'node:test';
import assert from 'node:assert/strict';
import { CHORES, REMARKS, bulletin, closeDay, doneToday } from '../js/today.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { SEA_IDS, SEAS } from '../js/seas.js';

const DAY = '2026-12-24';
const busy = (day) => complete({ daily: { day, best: 900 }, route: { day, stars: 1, lit: 9, time: 88, days: 1 }, voute: { faits: {}, hasard: 1, jour: day }, album: { vues: {}, phare: {}, une: { last: day, n: 1 } } });

test('quatre rendez-vous, lus dans la sauvegarde', () => {
  assert.equal(CHORES.length, 4);
  assert.equal(doneToday(complete({}), DAY), 0);
  assert.equal(doneToday(busy(DAY), DAY), 4);
  assert.equal(doneToday(busy('2026-12-23'), DAY), 0, 'hier ne compte plus');
  const data = busy(DAY);
  data.route.lit = 0;
  assert.equal(doneToday(data, DAY), 3, 'une traversée sans une seule bouée ne compte pas');
});

test('une journée pleine se compte une fois', () => {
  const data = busy(DAY);
  assert.equal(closeDay(data, DAY), true);
  assert.equal(closeDay(data, DAY), false);
  assert.deepEqual(data.pleins, { last: DAY, n: 1 });
  const other = complete({ pleins: { last: '2026-12-20', n: 4 } });
  assert.deepEqual(merge(data, other, {}).pleins, { last: DAY, n: 4 });
});

test('le bulletin : le même pour tous, jamais plus de trois mers, et seulement les ouvertes', () => {
  assert.deepEqual(Object.keys(REMARKS).sort(), [...SEA_IDS].sort());
  assert.ok(Object.values(REMARKS).flat().every((t) => !/['"]/.test(t) && t.endsWith('.')));
  const { seas } = complete({});
  assert.deepEqual(bulletin(DAY, seas), bulletin(DAY, seas));
  const days = Array.from({ length: 30 }, (_, i) => bulletin(`2027-01-${String(i + 1).padStart(2, '0')}`, seas));
  for (const list of days) {
    assert.ok(list.length > 0 && list.length <= 3);
    assert.equal(new Set(list.map((l) => l.name)).size, list.length);
    for (const { name, text } of list) {
      assert.ok(['cap', 'glace', 'feu'].some((id) => SEAS[id].name === name), name);
      assert.match(text, /^[NESO][\p{L}-]+ [1-6] à [2-7]\. (Mer|Nuages|Dunes) [^.]+\. /u);
    }
  }
  assert.ok(new Set(days.map((l) => JSON.stringify(l))).size > 25, 'il change chaque jour');
});
