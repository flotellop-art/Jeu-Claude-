import test from 'node:test';
import assert from 'node:assert/strict';
import { Tuner } from '../js/quality.js';

// Appareil simulé : `cost` ms par image à finesse 1, écran synchronisé à `vsync` ms.
function play({ cost, vsync = 16.7, base = 2, seconds = 180 }) {
  const t = new Tuner({ quality: base, max: base });
  const log = [];
  for (let time = 0; time < seconds * 1000;) {
    const ms = Math.max(vsync, Math.ceil((cost * t.quality ** 2) / vsync) * vsync);
    time += ms;
    const q = t.push(ms);
    if (q) log.push({ q, at: time / 1000 });
  }
  return { q: t.quality, ms: Math.ceil((cost * t.quality ** 2) / vsync) * vsync, log };
}

test('un appareil rapide garde toute la finesse', () => {
  assert.deepEqual(play({ cost: 2 }).log, []);
});

test('un appareil moyen trouve une finesse fluide et n’en change plus', () => {
  for (const cost of [6, 8, 10, 13, 20]) {
    const r = play({ cost });
    assert.ok(r.ms < 17, `coût ${cost} : ${r.ms} ms`);
    assert.ok(r.log.length < 9 && r.log.at(-1).at < 90, `coût ${cost} : ${JSON.stringify(r.log)}`);
  }
});

test('un écran limité à 30 images par seconde ne perd pas en netteté', () => {
  const r = play({ cost: 2, vsync: 33.3 });
  assert.equal(r.q, 2);
  assert.ok(r.log.length <= 3);
});

test('un appareil très lent descend au minimum sans boucler', () => {
  const r = play({ cost: 90 });
  assert.ok(r.q >= 0.6 && r.q < 0.75);
  assert.ok(r.log.length < 10);
});
