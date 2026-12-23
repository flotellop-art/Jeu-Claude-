import test from 'node:test';
import assert from 'node:assert/strict';
import { drawWorld, worldLayout } from '../js/worldmap.js';
import { SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';

const SIZES = [[300, 318], [340, 350], [370, 530], [600, 700], [403, 355], [560, 370], [842, 690]];

test('chaque mer a sa place sur la feuille, sans en toucher une autre', () => {
  for (const [w, h] of SIZES) {
    const { place, k } = worldLayout(w, h);
    assert.ok(k > 0.4, `${w}×${h} : dessins trop petits (${k.toFixed(2)})`);
    for (const a of SEA_IDS) {
      const p = place[a];
      assert.ok(p.x - 60 * k >= 12 && p.x + 60 * k <= w - 12 && p.y - 46 * k >= 10 && p.y + 46 * k + 13 <= h - 8, `${a} sort de ${w}×${h}`);
      for (const b of SEA_IDS) {
        if (a < b) assert.ok(Math.abs(place[b].x - p.x) >= 119 * k || Math.abs(place[b].y - p.y) >= 90 * k, `${a} et ${b} se touchent en ${w}×${h}`);
      }
    }
  }
});

test('la brume cache les mers fermées, et la route rouge s’arrête au dernier maître vaincu', () => {
  const { seas } = complete({});
  const l = worldLayout(370, 530);
  const fogs = () => drawWorld(l, seas).match(/fermee/g)?.length ?? 0;
  assert.equal(fogs(), 5);
  assert.match(drawWorld(l, seas), /d="M0 0" class="route faite"/);
  for (const id of SEA_IDS) seas[id].won = 1;
  assert.equal(fogs(), 0);
  assert.match(drawWorld(l, seas), /d="M0 0" class="route"/);
});
