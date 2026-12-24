import test from 'node:test';
import assert from 'node:assert/strict';
import { Fray, GOALS, HIT, POCKET, TIME, starsForHits, starsInFray } from '../js/fray.js';
import { FRAY_SOUNDS } from '../js/frayaudio.js';
import { SEEK_SOUNDS } from '../js/seekaudio.js';
import { captionOf } from '../js/captions.js';
import { Ground } from '../js/ground.js';
import { SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';

const grounds = new Map();
const groundOf = (sea) => grounds.get(sea) ?? grounds.set(sea, new Ground(sea, 6)).get(sea);
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const start = (sea = 'cap', seed = 1, you = 'rosalie') => {
  const game = new Fray({ sea, ground: groundOf(sea), seed, you });
  while (game.wait > 0) game.step(1 / 30);
  game.takeEvents();
  return game;
};
// Deux personnes face à face, en terrain dégagé, et les autres hors jeu.
function face(sea = 'cap') {
  const game = start(sea);
  const { hero, ground } = game;
  const [prey] = game.hiders;
  const spot = game.floor.map((k) => game.at(k)).find((p) => apart(p, hero) > 3 && apart(p, hero) < 4 && ground.sees({ ...hero, y: hero.y + 1 }, { ...p, y: p.y + 0.6 }));
  Object.assign(prey, spot, { way: { ...prey.way, dodge: 0, pace: 0 }, load: 99, prey: hero, sees: true });
  for (const o of game.hiders.slice(1)) Object.assign(o, { safe: 99, down: 99 });
  hero.h = Math.atan2(prey.z - hero.z, prey.x - hero.x);
  return { game, hero, prey };
}

test('six gardiens, chacun dans son coin, les pieds au sec', () => {
  for (const sea of SEA_IDS) {
    const game = new Fray({ sea, ground: groundOf(sea), you: 'nour', seed: 4 });
    assert.equal(new Set(game.all.map((o) => o.id)).size, 6, sea);
    for (const [i, o] of game.all.entries()) {
      assert.ok(groundOf(sea).free[groundOf(sea).cell(o.x, o.z)], sea);
      for (const q of game.all.slice(i + 1)) assert.ok(apart(o, q) > 2.4, `${sea} : ${apart(o, q)}`);
    }
  }
});

test('une boule bien lancée fait tomber, rapporte, et laisse le temps de se relever', () => {
  const { game, hero, prey } = face();
  prey.score = 3;
  game.step(1 / 60, undefined, hero.h);
  assert.equal(game.mark, prey);
  assert.ok(game.fire());
  assert.equal(game.fire(), false, 'on ne lance pas deux boules à la fois');
  let hit = null;
  for (let i = 0; i < 90 && !hit; i++) {
    game.step(1 / 60, undefined, hero.h);
    hit = game.takeEvents().find((e) => e.type === 'touche');
  }
  assert.deepEqual([hit.by, hit.id, hero.score, prey.score], [hero.id, prey.id, HIT, 2]);
  assert.ok(prey.down > 0 && prey.safe > prey.down);
  assert.notEqual(game.target(hero.h), prey, 'on ne tire pas sur quelqu’un à terre');
});

test('les poches se vident, puis se remplissent', () => {
  const { game, hero } = face();
  let thrown = 0;
  for (let i = 0; i < 60; i++) {
    game.step(1 / 60);
    if (game.fire()) thrown++;
  }
  assert.ok(thrown >= POCKET && thrown <= POCKET + 1, String(thrown));
  assert.ok(game.takeEvents().some((e) => e.type === 'vide'));
  for (let i = 0; i < 300; i++) game.step(1 / 60);
  assert.equal(hero.pocket, POCKET);
});

test('un mur arrête les boules et les regards', () => {
  const { game, hero, prey } = face();
  // De l'autre côté de la tour.
  Object.assign(prey, { x: -hero.x, z: -hero.z, y: hero.y });
  game.step(1 / 60, undefined, Math.atan2(prey.z - hero.z, prey.x - hero.x));
  assert.equal(game.mark, null);
  hero.h = Math.atan2(prey.z - hero.z, prey.x - hero.x);
  game.fire();
  for (let i = 0; i < 90; i++) game.step(1 / 60);
  const events = game.takeEvents();
  assert.ok(events.some((e) => e.type === 'floc'));
  assert.ok(!events.some((e) => e.type === 'touche'));
});

test('une bataille entière, sur chaque île : une minute, des points partout, et personne à l’eau', () => {
  for (const sea of SEA_IDS) {
    const game = start(sea, 7);
    const { ground, hero } = game;
    let most = 0;
    let steps = 0;
    while (!game.over) {
      game.step(1 / 30, { x: Math.cos(game.time), z: Math.sin(game.time) }, hero.h);
      game.fire();
      steps++;
      most = Math.max(most, game.hiders.filter((o) => o.prey === hero).length);
      for (const o of game.all) assert.ok(ground.high(o.x, o.z) > 0, `${sea} : ${o.id}`);
    }
    assert.ok(Math.abs(steps / 30 - TIME) < 0.2);
    assert.ok(most <= 3, `${sea} : ${most} sur nous`);
    assert.ok(game.all.filter((o) => o.score > 0).length >= 4, sea);
    const { order } = game;
    assert.ok(order.every((o, i) => !i || order[i - 1].score >= o.score));
    assert.equal(order[game.rank - 1], hero);
    assert.ok(game.takeEvents().at(-1).type === 'fini');
  }
});

test('à égalité, on passe devant ; les étoiles suivent les points', () => {
  const game = start();
  for (const o of game.all) o.score = 5;
  assert.equal(game.order[0], game.hero);
  assert.deepEqual([0, GOALS[0], GOALS[1], GOALS[2]].map(starsForHits), [0, 1, 2, 3]);
  assert.equal(starsInFray({ cap: GOALS[2], ys: GOALS[0] }), 4);
});

test('chaque bruit a sa légende, ou se tait exprès', () => {
  for (const type of Object.keys(FRAY_SOUNDS)) {
    if (!['jette-boule', 'floc', 'roulee', 'mains-vides'].includes(type)) assert.ok(captionOf({ type }, null), type);
    assert.ok(!(type in SEEK_SOUNDS), type);
  }
});

test('le meilleur score suit le joueur d’un appareil à l’autre', () => {
  const [a, b] = [complete({ batailles: { cap: 12, ys: 4 } }), complete({ batailles: { cap: 9, feu: 20 } })];
  assert.deepEqual(merge(a, b, {}).batailles, { cap: 12, ys: 4, feu: 20 });
});
