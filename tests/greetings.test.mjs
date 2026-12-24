import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HELLO, WISHES_OF, WORDS_LONG, cleanWords, greetings } from '../js/greetings.js';
import { FEASTS } from '../js/feasts.js';
import { SEA_IDS } from '../js/seas.js';

test('chaque fête a sa formule, et chaque mer la sienne', () => {
  assert.deepEqual(Object.keys(WISHES_OF).sort(), FEASTS.map((f) => f.id).sort());
  for (const sea of SEA_IDS) for (const feast of ['', ...Object.keys(WISHES_OF)]) {
    const list = greetings(sea, feast);
    assert.equal(list[0], feast ? WISHES_OF[feast][0] : HELLO[sea]);
    assert.ok(list.includes(HELLO[sea]));
    assert.equal(new Set(list).size, list.length);
  }
});

test('le mot du joueur tient sur une ligne', () => {
  assert.equal(cleanWords('  On pense\n à   vous '), 'On pense à vous');
  assert.equal(cleanWords('x'.repeat(200)).length, WORDS_LONG);
  assert.equal(cleanWords('   '), '');
});

test('les formules n’ont que des lettres que la police sait écrire', () => {
  // Les polices du jeu sont réduites aux lettres du français.
  const used = new Set(Object.values(WISHES_OF).flat().concat(Object.values(HELLO)).join(''));
  assert.deepEqual([...used].filter((c) => !/[a-zA-Z0-9 ,’éèêëàâçîïôûùœÉ]/.test(c)), []);
  assert.match(readFileSync(new URL('../css/style.css', import.meta.url), 'utf8'), /font-family: ?['"]?Limelight/);
});
