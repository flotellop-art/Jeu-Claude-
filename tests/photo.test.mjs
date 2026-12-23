import test from 'node:test';
import assert from 'node:assert/strict';
import { TINTS, dye, matrixOf, sizeFor, subjects } from '../js/photo.js';
import { Night, boundsFor } from '../js/sim.js';
import { LAST_NIGHT, SEA_IDS } from '../js/seas.js';
import { modsFrom } from '../js/upgrades.js';
import { makeBot } from '../tools/bot.mjs';

// Ce qu'un filtre SVG fait d'une couleur, avec sa matrice de quatre lignes et cinq colonnes.
const filtered = (matrix, [r, g, b]) => {
  const m = matrix.split(' ').map(Number);
  assert.equal(m.length, 20);
  assert.deepEqual(m.slice(15), [0, 0, 0, 1, 0]); // la transparence ne bouge pas
  return [0, 5, 10].map((k) => Math.min(255, Math.max(0, m[k] * r + m[k + 1] * g + m[k + 2] * b + m[k + 4] * 255)));
};

test('l’aperçu et le tirage ont la même teinte', () => {
  for (const tint of TINTS) for (const color of [[0, 0, 0], [255, 255, 255], [20, 60, 90], [255, 214, 130], [180, 40, 30]]) {
    const px = dye(new Uint8ClampedArray([...color, 255]), tint);
    const seen = filtered(matrixOf(tint), color);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(px[k] - seen[k]) <= 1, `${tint.id} ${color} : ${px} / ${seen}`);
    assert.equal(px[3], 255);
  }
});

test('la première teinte ne change rien, les autres changent la mer sans la brûler ni la noyer', () => {
  const sea = [40, 92, 110];
  assert.equal(TINTS[0].m, null);
  assert.equal(new Set(TINTS.map((t) => t.name)).size, TINTS.length);
  for (const tint of TINTS.slice(1)) {
    const [r, g, b] = dye(new Uint8ClampedArray([...sea, 255]), tint);
    assert.ok(Math.abs(r - sea[0]) + Math.abs(g - sea[1]) + Math.abs(b - sea[2]) > 25, tint.id);
    assert.ok(Math.max(r, g, b) > 45 && Math.max(r, g, b) < 200, `${tint.id} ${r} ${g} ${b}`);
  }
});

test('dans chaque mer, le viseur propose des sujets nommés, à portée de vue', () => {
  for (const sea of SEA_IDS) {
    const night = new Night({ seed: 5, night: LAST_NIGHT, sea, mods: modsFrom([]), lives: 40, bounds: boundsFor(0.6) });
    const bot = makeBot(0.7, 3);
    let most = 0;
    for (let i = 0; i < 60 * 40 && !night.over; i++) {
      night.step(1 / 60, bot(night));
      if (i % 120) continue;
      const list = subjects(night, (s) => (s === night.ships[0] ? 'La Marie-Jeanne' : ''));
      most = Math.max(most, list.length);
      assert.ok(list.length >= 2 && list.length <= 12);
      for (const s of list) {
        assert.ok(s.name.length > 2, sea);
        for (const v of [s.x, s.z, s.wide, s.tall, s.eye]) assert.ok(Number.isFinite(v), `${sea} ${s.name}`);
        assert.ok(s.wide > 0 && s.tall > 0, `${sea} ${s.name}`);
        // Un maître peut encore arriver du large ; le reste est à l’écran.
        if (s.x !== night.boss?.x) assert.ok(Math.abs(s.x) <= night.hw + 4, `${sea} ${s.name}`);
      }
      if (night.boss && night.boss.state !== 'dead') assert.ok(list.length > 2, sea);
    }
    assert.ok(most > 3, `${sea} : ${most} sujets au mieux`);
  }
});

test('le tirage suit le sens de l’écran', () => {
  const [w, h] = sizeFor(390, 844);
  assert.ok(h > w);
  const [a, b] = sizeFor(1280, 720);
  assert.ok(a > b);
});
