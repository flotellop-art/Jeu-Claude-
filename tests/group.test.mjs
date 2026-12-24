import test from 'node:test';
import assert from 'node:assert/strict';
import { Ground } from '../js/ground.js';
import { Folk } from '../js/folk.js';
import { Group, LENS, REMARKS } from '../js/group.js';
import { Carol } from '../js/carol.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS } from '../js/seas.js';
import { TREE } from '../js/noel.js';

const ALL = Object.keys(KEEPERS);
const grounds = {};
const stroll = (sea, seed, you = 'rosalie') => new Folk({ sea, ground: (grounds[sea] ??= new Ground(sea, 6)), ids: ALL.filter((id) => id !== you), you, cat: true, seed });
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const run = (folk, group, most = 20, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < most; t += 1 / 30) {
    folk.step(1 / 30);
    group.step(1 / 30);
    each();
    seen.push(...group.takeEvents());
    if (group.state === 'fini') return { t, seen };
  }
  return { t: most, seen };
};

test('sur chaque île, tout le monde accourt, on compte jusqu’à trois, et la photo part vite', () => {
  for (const sea of SEA_IDS) {
    let tight = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const folk = stroll(sea, seed);
      const group = new Group(folk);
      if (!group.room) {
        tight++;
        assert.equal(folk.group, null, `${sea} ${seed}`);
        continue;
      }
      const { t, seen } = run(folk, group);
      assert.deepEqual(seen, [{ type: 'compte', n: 3 }, { type: 'compte', n: 2 }, { type: 'compte', n: 1 }, { type: 'clic' }], `${sea} ${seed}`);
      assert.ok(t < 13, `${sea} ${seed} : ${t.toFixed(1)} s`);
      const all = [folk.hero, ...folk.hiders];
      for (const o of folk.hiders) {
        assert.ok(gap(o, folk.hero) < 3.1, `${sea} ${seed} : ${o.id} est resté loin`);
        assert.ok(Math.cos(o.h - group.front) > 0.9, `${sea} ${seed} : ${o.id} tourne le dos`);
        assert.ok(all.every((q) => q === o || gap(q, o) > 0.6), `${sea} ${seed} : ${o.id} marche sur les pieds de quelqu’un`);
      }
    }
    assert.ok(tight <= 3, `${sea} : ${tight} fois sur 8 sans recul`);
  }
});

test('après la photo, chacun retourne à ses affaires', () => {
  const folk = stroll('cap', 3);
  const group = new Group(folk);
  run(folk, group);
  group.free();
  const then = folk.hiders.map((o) => ({ ...o }));
  for (let t = 0; t < 30; t += 1 / 30) folk.step(1 / 30);
  assert.ok(folk.hiders.every((o) => !o.seat && ['reste', 'va'].includes(o.state)));
  assert.ok(folk.hiders.filter((o, i) => gap(o, then[i]) > 1).length >= 4);
  assert.ok(!folk.cat.stays && folk.cat.left < Infinity);
});

test('chacun a un mot sur la photo, une seule fois', () => {
  assert.deepEqual(Object.keys(REMARKS).sort(), [...ALL].sort());
  assert.ok(Object.values(REMARKS).every((s) => s.length < 90 && !/['"]/.test(s)));
  const folk = stroll('cap', 3);
  const [o] = folk.hiders;
  assert.notEqual(folk.line(o), REMARKS[o.id]);
  const group = new Group(folk);
  run(folk, group);
  group.free();
  assert.equal(folk.line(o), REMARKS[o.id]);
  assert.notEqual(folk.line(o), REMARKS[o.id]);
});

test('si l’on s’éloigne pendant qu’ils arrivent, il n’y a pas de photo', () => {
  const folk = stroll('cap', 3);
  const group = new Group(folk);
  const { seen } = run(folk, group, 20, () => (folk.hero.x += 0.1));
  assert.deepEqual(seen, [{ type: 'annule' }]);
});

test('au pied du sapin, personne ne quitte sa place', () => {
  const folk = stroll('cap', 5);
  const carol = new Carol(folk, { x: TREE[0], z: TREE[2] });
  const group = new Group(folk, { still: true, front: carol.front });
  assert.ok(folk.hiders.every((o) => !o.seat));
  if (group.room) assert.ok(run(folk, group).t < 5);
});

test('l’appareil cadre tout le groupe, à la verticale comme à l’horizontale', () => {
  const folk = stroll('cap', 3);
  const group = new Group(folk);
  for (const wide of [0.6, 0.9, 1.8]) {
    const { fov, x, y } = group.lens(wide);
    assert.ok(Math.abs(gap({ x, z: y }, folk.hero) - group.back) < 1e-6 && group.back <= LENS.back + 0.01);
    assert.ok(2 * group.back * Math.tan((fov * Math.PI) / 360) * Math.min(1, wide) > 4, `${wide}`);
  }
});
