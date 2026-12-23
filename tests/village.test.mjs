import test from 'node:test';
import assert from 'node:assert/strict';
import { VILLAGE, GOALS, builtFor, village, movingParts, hearths, viewOf } from '../js/village.js';
import { SEA_IDS } from '../js/seas.js';
import { plant } from '../js/models.js';

test('chaque mer a une construction par palier', () => {
  for (const sea of SEA_IDS) {
    assert.equal(VILLAGE[sea].length, GOALS.length);
    for (const v of VILLAGE[sea]) assert.ok(v.name && v.text && (v.draw || v.moving));
  }
  assert.equal(builtFor(0), 0);
  assert.equal(builtFor(GOALS[0]), 1);
  assert.equal(builtFor(GOALS[0] - 1), 0);
  assert.equal(builtFor(99999), GOALS.length);
});

test('les villages se construisent à tous les stades, sans trou dans le maillage', () => {
  for (const sea of SEA_IDS) {
    let size = 0;
    for (let n = 0; n <= GOALS.length; n++) {
      const g = village(sea, n, plant(sea)).attributes.position.array;
      assert.ok(g.every(Number.isFinite), `${sea} ${n}`);
      size = Math.max(size, g.length / 9);
      const parts = movingParts(sea, n);
      assert.equal(new Set(parts.map((p) => p.key)).size, parts.length);
      for (const p of parts) assert.ok(p.make().attributes.position.array.every(Number.isFinite));
      for (const h of hearths(sea, n)) assert.ok(h.at.every(Number.isFinite));
    }
    assert.ok(size < 6000, `${sea} : ${size} triangles`);
    GOALS.forEach((_, i) => assert.ok(Number.isFinite(viewOf(sea, i).yaw)));
  }
});
