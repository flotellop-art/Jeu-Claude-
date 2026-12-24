import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Captions, captionOf, LINES_MOST, UNSAID } from '../js/captions.js';
import { MONSTERS } from '../js/monsters.js';
import { BOSSES } from '../js/bosses.js';
import { KEEPERS } from '../js/keepers.js';
import { ARTS } from '../js/arts.js';
import { typo } from '../js/text.js';
import { FLEET } from '../js/fleet.js';

const night = { plan: {}, ships: [], over: null };
const source = readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8');
const sounds = [...new Set([...source.matchAll(/case '([^']+)'/g)].map((m) => m[1]))];

test('chaque son de la nuit a ses mots, courts', () => {
  for (const type of sounds) {
    const said = captionOf({ type, kind: { monstre: 'ombre', boss: 'tour', rugit: 'tour' }[type], who: 'tour' }, night);
    if (UNSAID.includes(type)) {
      assert.equal(said, null, `${type} devrait rester muet`);
      continue;
    }
    assert.ok(said, `${type} n’a pas de mots`);
    assert.ok([1, 2, 3].includes(said.rank));
    assert.ok(said.text.length <= 32, `trop long : ${said.text}`);
    assert.ok(!said.text.includes("'"), said.text);
    assert.ok(typo(said.text));
  }
});

test('chaque monstre, chaque maître et chaque coque a les siens', () => {
  for (const kind of Object.keys(MONSTERS)) assert.ok(captionOf({ type: 'monstre', kind }, night), kind);
  for (const kind of Object.keys(BOSSES)) for (const type of ['boss', 'rugit']) assert.ok(captionOf({ type, kind }, night), kind);
  for (const kind of new Set(FLEET.map((s) => s.type))) assert.notEqual(captionOf({ type: 'navire', kind }, night).text, 'Corne de navire', kind);
  for (const k of [...Object.values(KEEPERS), ...Object.values(ARTS)]) if (k.icon !== 'harpoon') assert.ok(captionOf({ type: 'eclat', icon: k.icon }, night), k.icon);
});

test('au plus deux lignes, et une alerte ne cède qu’à une alerte', () => {
  const c = new Captions();
  c.hear({ type: 'perdu', x: 40, y: 0 }, night);
  assert.equal(c.lines.length, 0, 'éteint, rien ne s’écrit');
  c.on = true;
  c.hear({ type: 'perdu', x: 40, y: 0 }, night);
  c.hear({ type: 'port', x: 0, y: 5 }, night);
  assert.deepEqual(c.lines.map((l) => l.x), [40, null], 'près du phare, pas de flèche');
  c.hear({ type: 'navire', kind: 'cargo', x: -50, y: 20 }, night);
  assert.deepEqual(c.lines.map((l) => l.text), ['Une coque se brise', 'Corne de cargo']);
  c.hear({ type: 'monstre', kind: 'ombre', x: 0, y: -40 }, night);
  c.hear({ type: 'port', x: 0, y: 5 }, night);
  assert.deepEqual(c.lines.map((l) => l.rank), [3, 3]);
  assert.equal(c.lines.length, LINES_MOST);
  const { rev } = c;
  c.hear({ type: 'monstre', kind: 'ombre', x: 20, y: -40 }, night);
  assert.equal(c.lines.length, 2, 'le même son ne s’écrit pas deux fois');
  assert.equal(c.lines.find((l) => l.text.includes('grognement')).x, 20);
  assert.ok(c.rev > rev);
  for (let i = 0; i < 40; i++) c.step(0.1, night);
  assert.equal(c.lines.length, 0, 'les lignes s’effacent');
});

test('un navire qui file sur un récif alerte une fois', () => {
  const c = new Captions();
  c.on = true;
  const ship = { id: 1, state: 'sail', danger: 2, lit: false, x: 30, y: 30 };
  const n = { ...night, ships: [ship] };
  c.step(0.1, n);
  assert.match(c.lines[0].text, /récif/);
  for (let i = 0; i < 50; i++) c.step(0.1, n);
  assert.equal(c.lines.length, 0, 'pas de répétition tant qu’il est menacé');
  ship.danger = 9;
  c.step(0.1, n);
  ship.danger = 2;
  c.step(0.1, n);
  assert.equal(c.lines.length, 1, 'un nouveau danger, une nouvelle alerte');
});
