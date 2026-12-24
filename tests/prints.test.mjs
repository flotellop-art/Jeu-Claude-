import test from 'node:test';
import assert from 'node:assert/strict';
import { Ground } from '../js/ground.js';
import { Folk } from '../js/folk.js';
import { Prints } from '../js/prints.js';
import { KEEPERS } from '../js/keepers.js';

const world = { add: (m) => m, drop() {}, objMat: () => ({ uniforms: {}, dispose() {} }) };
const ALL = Object.keys(KEEPERS);
const ground = new Ground('glace', 6);

test('on laisse des pas derrière soi, un pied après l’autre, et les plus vieux s’effacent', () => {
  const hero = { id: 'rosalie', x: 0, z: 0 };
  const flat = { high: () => 2 };
  const prints = new Prints(world, [hero, { id: 'corbin', x: 0, z: 0 }], flat);
  assert.equal(prints.walkers.length, 1); // Corbin flotte
  for (let i = 0; i < 100; i++) {
    hero.x += 0.05;
    prints.step();
  }
  const { made, mesh } = prints;
  assert.ok(made.length > 8 && made.length < 14, `${made.length}`);
  assert.equal(mesh.count, made.length);
  assert.ok(made.every((p, i) => !i || Math.sign(p.z) !== Math.sign(made[i - 1].z)));
  for (let i = 0; i < 4000; i++) {
    hero.x += 0.05;
    prints.step();
  }
  assert.equal(made.length, 260);
  const size = (i) => Math.hypot(...mesh.instanceMatrix.array.slice(i * 16, i * 16 + 3));
  assert.ok(size(prints.next) < 0.1 && size((prints.next + 259) % 260) > 0.99);
  // Un grand bond ne laisse rien.
  const { next } = prints;
  hero.x += 9;
  prints.step();
  assert.equal(prints.next, next);
  prints.drop();
});

test('pendant une promenade, les traces restent au sol et ne montent pas aux murs', () => {
  const folk = new Folk({ sea: 'glace', ground, ids: ALL.slice(1), you: ALL[0], cat: true, seed: 4 });
  const prints = new Prints(world, [folk.hero, ...folk.hiders, folk.cat], ground);
  for (let t = 0; t < 60; t += 1 / 30) {
    folk.step(1 / 30);
    prints.step();
  }
  assert.ok(prints.made.length > 40);
  for (const p of prints.made) assert.ok(Math.abs(p.y - ground.high(p.x, p.z)) < 0.04 && Math.abs(p.gx) + Math.abs(p.gz) <= 0.7);
});
