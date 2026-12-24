import test from 'node:test';
import assert from 'node:assert/strict';
import { FEASTS, decorFor, decors, daysTo, easter, feastOn, mottoOn, nextFeast } from '../js/feasts.js';
import { isNoel } from '../js/noel.js';
import { DECORS, buildDecor, buildPart } from '../js/decor.js';

const on = (y, m, d) => feastOn(new Date(y, m - 1, d, 15))?.id ?? null;

test('Pâques tombe où le calendrier le dit', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2030, 2038].map(easter), [[3, 31], [4, 20], [4, 5], [3, 28], [4, 21], [4, 25]]);
});

test('chaque fête commence et finit au bon jour', () => {
  assert.deepEqual([on(2026, 12, 17), on(2026, 12, 18), on(2026, 12, 30), on(2026, 12, 31), on(2027, 1, 2), on(2027, 1, 3), on(2027, 1, 8), on(2027, 1, 9)], [null, 'noel', 'noel', 'nouvelan', 'nouvelan', 'rois', 'rois', null]);
  assert.deepEqual([on(2027, 2, 2), on(2027, 2, 14), on(2027, 3, 25), on(2027, 3, 26), on(2027, 3, 28), on(2027, 3, 29), on(2027, 3, 30)], ['crepes', 'coeurs', null, 'paques', 'paques', 'paques', null]);
  assert.deepEqual([on(2026, 4, 1), on(2026, 7, 14), on(2026, 7, 15), on(2026, 8, 31), on(2026, 9, 1), on(2026, 10, 31), on(2026, 11, 3)], ['poisson', 'juillet', 'ete', 'ete', null, 'halloween', null]);
});

test('le traîneau de Noël garde ses dates', () => {
  for (let d = 0; d < 366; d++) {
    const date = new Date(2026, 0, 1 + d, 12);
    assert.equal(isNoel(date), ['noel', 'nouvelan'].includes(feastOn(date)?.id), String(date));
  }
});

test('la prochaine fête est toujours devant', () => {
  for (let d = 0; d < 366; d += 5) {
    const date = new Date(2026, 0, 1 + d, 23, 30);
    const { feast, at } = nextFeast(date);
    assert.ok(at > date.getTime() - 86400000 && at - date.getTime() < 110 * 86400000, `${date} ${feast.id}`);
  }
  assert.equal(nextFeast(new Date(2026, 11, 28)).feast.id, 'nouvelan');
});

test('on compte les jours jusqu’à la fête, pas jusqu’à son décor', () => {
  const left = (id, y, m, d) => daysTo(FEASTS.find((f) => f.id === id), new Date(y, m - 1, d, 23, 30));
  assert.deepEqual([left('noel', 2026, 12, 1), left('noel', 2026, 12, 24), left('noel', 2026, 12, 25), left('noel', 2026, 12, 30)], [24, 1, 0, -5]);
  assert.deepEqual([left('nouvelan', 2026, 12, 24), left('nouvelan', 2026, 12, 31), left('nouvelan', 2027, 1, 1), left('nouvelan', 2027, 1, 2)], [8, 1, 0, -1]);
  assert.deepEqual([left('paques', 2027, 2, 14), left('juillet', 2027, 4, 1), left('halloween', 2027, 9, 1), left('rois', 2026, 12, 31)], [42, 104, 60, 6]);
});

test('l’accueil a un mot pour la veille et pour le jour même', () => {
  const word = (y, m, d) => mottoOn(new Date(y, m - 1, d, 20));
  assert.deepEqual([[2026, 12, 23], [2026, 12, 26], [2026, 9, 10]].map((d) => word(...d)), ['', '', '']);
  assert.match(word(2026, 12, 24), /^Veille de Noël/);
  assert.match(word(2026, 12, 25), /^Joyeux Noël/);
  assert.match(word(2026, 12, 31), /^Dernière nuit/);
  assert.match(word(2027, 1, 1), /^Bonne année/);
  assert.equal(word(2027, 2, 13), word(2027, 2, 14));
});

test('le choix du joueur passe avant le calendrier', () => {
  const day = new Date(2026, 9, 31);
  assert.equal(decorFor('date', day).id, 'halloween');
  assert.equal(decorFor(undefined, day).id, 'halloween');
  assert.equal(decorFor('noel', day).id, 'noel');
  assert.equal(decorFor('aucun', day), null);
  assert.equal(decorFor('date', new Date(2026, 8, 10)), null);
});

test('l’atelier peut tout montrer', () => {
  const list = decors(new Date(2026, 8, 10));
  assert.equal(list.length, FEASTS.length + 2);
  assert.match(list[0].text, /Halloween, le 24 octobre/);
  for (const f of list) {
    assert.ok(f.name && f.text.length < 96 && !/['"]/.test([f.text, f.name, f.motto, f.eve, f.onDay].join('')), f.id);
    assert.ok(!/["()']/.test(f.swatch.slice(f.swatch.indexOf('(') + 1, -1)), f.id);
  }
});

test('chaque fête a son décor, qui tient debout', () => {
  for (const { id } of FEASTS) {
    const decor = DECORS[id];
    const { array } = buildDecor(id, 2027).getAttribute('position');
    assert.ok(array.length > 900 && array.length < 60000, `${id} : ${array.length / 9} faces`);
    assert.ok(array.every(Number.isFinite), id);
    // Rien ne gêne l'entrée du port ni ne dépasse le plus haut des ballons.
    for (let i = 0; i < array.length; i += 3) assert.ok(Math.hypot(array[i], array[i + 2]) < 13 && array[i + 1] < 27, `${id} déborde`);
    for (const { at, color, size } of decor.lights()) assert.ok([...at, ...color, size].every(Number.isFinite), id);
    const keys = (decor.parts ?? []).map((p) => {
      assert.ok(buildPart(p).getAttribute('position').array.every(Number.isFinite), p.key);
      for (const t of [0, 1.3, 47]) {
        const { at, ...turns } = p.pose(t);
        assert.ok([...at, ...Object.values(turns)].every(Number.isFinite), p.key);
      }
      return p.key;
    });
    assert.ok(new Set(keys).size === keys.length || id === 'halloween', id);
  }
});

test('l’enseigne du Nouvel an change avec l’année', () => {
  assert.notDeepEqual(buildDecor('nouvelan', 2027).getAttribute('position').array.length, buildDecor('nouvelan', 2031).getAttribute('position').array.length);
});
