// « Le sommaire » : chaque ligne mène quelque part, et chaque envie a de quoi faire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CONTENTS, MOODS, contentsFor } from '../js/contents.js';
import { NUDGES } from '../js/nudges.js';
import { ICONS } from '../js/icons.js';
import { SEA_IDS, gates } from '../js/seas.js';
import { complete } from '../js/save.js';

const about = { day: '2026-07-10', noel: false, carry: true };
const winner = () => {
  const data = complete({});
  for (const id of SEA_IDS) data.seas[id].won = 1;
  return data;
};

test('chaque ligne a son dessin, ses envies, et un bouton qui existe', () => {
  const code = readdirSync(new URL('../js', import.meta.url)).map((f) => readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8')).join('\n');
  const moods = MOODS.map(([id]) => id).slice(1);
  for (const c of CONTENTS) {
    assert.ok(ICONS[c.icon], c.icon);
    assert.ok(new RegExp(`[ {]'?${c.do}'?(: |,|\\()`).test(code), c.do);
    assert.ok(c.moods === '' || c.moods.split(' ').every((m) => moods.includes(m)), c.name);
    assert.ok(!c.nudge || NUDGES.some((n) => n.id === c.nudge), c.nudge);
    assert.equal(!!c.open, !!c.shut, c.name);
    for (const text of [c.text, c.tonight ?? c.text]) assert.ok(text.length < 64 && text.endsWith('.'), text);
  }
  assert.equal(new Set(CONTENTS.map((c) => c.name)).size, CONTENTS.length);
  assert.equal(new Set(CONTENTS.map((c) => c.icon)).size, CONTENTS.length);
});

test('un débutant voit ce qui est fermé, après tout le reste', () => {
  const list = contentsFor(complete({}), 'tout', about);
  const shut = list.filter((c) => !c.open).map((c) => c.do);
  assert.deepEqual(shut, ['tournee', 'veille', 'epreuves', 'conte', 'famille']);
  assert.ok(list.slice(-5).every((c) => !c.open && !c.fresh));
  // Rien à revoir tant qu'on n'a rien fait, ni traîneau en juillet.
  for (const id of ['kiosque', 'vivier', 'boule', 'rennes', 'voeux']) assert.ok(!list.some((c) => c.do === id), id);
  assert.ok(list.some((c) => c.do === 'veillee' && c.fresh));
});

test('chaque envie a au moins quatre réponses, et tout s’ouvre à la fin', () => {
  for (const [id] of MOODS) assert.ok(contentsFor(complete({}), id, about).filter((c) => c.open).length >= 4, id);
  assert.ok(contentsFor(winner(), 'tout', about).every((c) => c.open));
  gates.open = true;
  assert.ok(contentsFor(complete({}), 'corse', about).every((c) => c.open));
  gates.open = false;
  const eve = contentsFor(winner(), 'tout', { ...about, day: '2026-12-24', noel: true }).map((c) => c.do);
  const songs = (data) => contentsFor(data, 'tout', { ...about, day: '2026-12-24', noel: true }).find((c) => c.do === 'chorale');
  assert.ok(songs(complete({})).fresh && !songs(complete({ seen: { chorale: true } })).fresh, 'les voix du sapin, neuves une fois');
  assert.ok(eve.includes('rennes') && eve.includes('voeux'));
  const said = (day) => contentsFor(winner(), 'tout', { ...about, day, noel: true }).filter((c) => /^Ce soir/.test(c.text)).map((c) => c.do);
  assert.deepEqual([said('2026-12-23'), said('2026-12-24'), said('2026-12-25')], [[], ['promenade', 'chorale', 'fenetre'], []]);
});
