import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, THEMES } from '../js/themes.js';
import { SEA_IDS } from '../js/seas.js';

test('chaque mer a sa musique, et la Bernique la sienne', () => {
  assert.deepEqual(Object.keys(THEMES).sort(), [...SEA_IDS, 'route'].sort());
  assert.ok(SCENES.carte.tune > 0);
});

test('les airs tiennent dans leurs mesures et dans l’oreille', () => {
  for (const [id, { beats, bpm, chords, boss, tune, bright }] of Object.entries(THEMES)) {
    assert.equal(chords.length, 16, id);
    assert.equal(tune.length, 16, id);
    assert.ok(bpm.nuit > 40 && bright(60) >= 60, id);
    if (id !== 'route') assert.equal(boss.length, 8, id);
    tune.forEach((bar, i) => {
      let end = 0;
      for (const [at, length, note] of bar) {
        assert.ok(at >= end - 1e-6, `${id}, mesure ${i + 1} : deux notes à la fois`);
        end = at + length;
        assert.ok(note >= 60 && note <= 90, `${id}, mesure ${i + 1} : note ${note}`);
      }
      assert.ok(end <= beats + 1e-6, `${id}, mesure ${i + 1} : trop longue`);
    });
    for (const [low, notes] of [...chords, ...(boss ?? [])]) assert.ok(low >= 31 && low <= 50 && notes.length === 3, id);
  }
});
