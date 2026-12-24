import test from 'node:test';
import assert from 'node:assert/strict';
import { GOALS, HIDERS, Seek, TIME, starsFor } from '../js/seek.js';
import { Ground } from '../js/ground.js';
import { buildDecor } from '../js/decor.js';
import { SEA_IDS } from '../js/seas.js';
import { KEEPERS } from '../js/keepers.js';
import { SEEK_SOUNDS } from '../js/seekaudio.js';
import { captionOf } from '../js/captions.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';

const grounds = new Map();
const groundOf = (sea, built = 6, decor = false) => {
  const key = `${sea} ${built} ${decor}`;
  if (!grounds.has(key)) grounds.set(key, new Ground(sea, built, decor ? buildDecor('noel', 2026) : null));
  return grounds.get(key);
};
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const go = (game) => {
  while (game.wait > 0) game.step(1 / 30);
  return game;
};

// Un joueur sans malice : il va voir, au plus près, ce qu'il n'a pas encore vu, et court vers qui dépasse.
function seekAll(game) {
  const { ground, hero } = game;
  const seen = new Set();
  let [path, think, prey] = [[], 0, null];
  while (!game.over) {
    if ((think -= 1 / 30) <= 0) {
      think = 0.3;
      const eye = { x: hero.x, z: hero.z, y: hero.y + 1.6 };
      for (const k of game.floor) if (!seen.has(k)) {
        const p = game.at(k, 0.6);
        if (apart(p, hero) < 5.5 && ground.sees(eye, p)) seen.add(k);
      }
      const far = ground.reach(hero.x, hero.z);
      // Quand il a vu quelqu'un, il y va, même s'il le perd de vue en chemin.
      if (prey?.state !== 'cache') prey = game.hiders.find((o) => o.state !== 'suit' && apart(o, hero) < 6 && ground.sees(eye, { x: o.x, z: o.z, y: o.y + 0.6 }));
      let k = prey ? ground.cell(prey.x, prey.z) : game.floor.reduce((best, c) => (!seen.has(c) && far[c] >= 0 && (best < 0 || far[c] < far[best]) ? c : best), -1);
      if (k < 0) seen.clear();
      path = [];
      while (k >= 0 && far[k] > 0) {
        path.unshift(ground.spot(k));
        k = ground.steps(k).reduce((best, n) => (far[n] >= 0 && far[n] < far[best] ? n : best), k);
      }
    }
    while (path.length > 1 && apart(path[0], hero) < 0.22) path.shift();
    const p = path[0] ?? hero;
    const d = apart(p, hero) || 1;
    game.step(1 / 30, { x: (p.x - hero.x) / d, z: (p.z - hero.z) / d });
  }
  return game;
}

test('chaque île se parcourt à pied, nue, bâtie ou décorée', () => {
  for (const sea of SEA_IDS) for (const [built, decor] of [[0, false], [6, false], [6, true]]) {
    const ground = groundOf(sea, built, decor);
    const game = new Seek({ sea, ground, seed: 3 });
    assert.ok(Math.hypot(game.hero.x, game.hero.z - 4.6) < 3, `${sea} : on part de la porte`);
    assert.ok(game.floor.length > 4500, `${sea} ${built} : ${game.floor.length} cases`);
    // On fait le tour de la tour, et l'on va jusqu'à l'eau.
    const reached = game.floor.map((k) => ground.spot(k));
    for (const [x, z] of [[0, -7], [7, 0], [-7, 0]]) assert.ok(reached.some((p) => Math.hypot(p.x - x, p.z - z) < 1.6), `${sea} ${x} ${z}`);
    for (const k of game.floor) assert.ok(ground.top[k] < 6, `${sea} : personne sur les toits`);
  }
});

test('cinq cachettes, loin de la porte, à l’écart les unes des autres et hors de vue', () => {
  for (const sea of SEA_IDS) for (const seed of [1, 2, 3]) {
    const game = new Seek({ sea, ground: groundOf(sea, 6, true), seed, you: 'nour' });
    assert.deepEqual(game.hiders.map((o) => o.id).sort(), HIDERS.filter((id) => id !== 'nour').sort());
    game.hiders.forEach((o, i) => {
      assert.ok(game.far[game.ground.cell(o.x, o.z)] > 18, `${sea} ${o.id}`);
      for (const q of game.hiders.slice(i + 1)) assert.ok(apart(o, q) > 1.6, `${sea} ${o.id} ${q.id}`);
    });
    const eye = { x: game.hero.x, z: game.hero.z, y: game.hero.y + 1.05 };
    const open = game.hiders.filter((o) => game.ground.sees(eye, { x: o.x, z: o.z, y: o.y + 0.6 }));
    assert.equal(open.length, 0, `${sea} ${seed} : personne ne dépasse au départ`);
  }
});

test('la même graine redonne les mêmes cachettes', () => {
  const where = (seed) => new Seek({ sea: 'ys', ground: groundOf('ys'), seed }).hiders.map((o) => [o.id, o.x, o.z]);
  assert.deepEqual(where(7), where(7));
  assert.notDeepEqual(where(7), where(8));
});

test('on compte jusqu’à trois avant de bouger', () => {
  const game = new Seek({ sea: 'cap', ground: groundOf('cap') });
  const { x, z } = game.hero;
  const said = [];
  for (let i = 0; i < 300 && game.wait > 0; i++) {
    game.step(1 / 60, { x: 1, z: 0 });
    said.push(...game.takeEvents());
  }
  assert.deepEqual(said, [{ type: 'compte', left: 3 }, { type: 'compte', left: 2 }, { type: 'compte', left: 1 }, { type: 'pret' }]);
  assert.deepEqual([game.hero.x, game.hero.z, game.time], [x, z, 0]);
});

test('on ne traverse ni les murs ni l’eau, où que l’on pousse', () => {
  for (const sea of ['cap', 'glace', 'meca']) {
    const game = go(new Seek({ sea, ground: groundOf(sea, 6, true), seed: 5 }));
    for (let i = 0; i < 1500; i++) {
      const a = Math.floor(i / 50) * 2.4;
      game.step(1 / 30, { x: Math.cos(a), z: Math.sin(a) });
      const k = game.ground.cell(game.hero.x, game.hero.z);
      assert.ok(game.far[k] >= 0, `${sea} ${i}`);
      if (game.over) break;
    }
  }
});

test('on trouve en s’approchant, jamais à travers un mur', () => {
  const game = go(new Seek({ sea: 'cap', ground: groundOf('cap'), seed: 4 }));
  const [o, ...rest] = game.hiders;
  for (const q of game.hiders) q.sly = false;
  const beside = game.ground.steps(game.ground.cell(o.x, o.z))[0];
  Object.assign(game.hero, game.ground.spot(beside));
  game.takeEvents();
  game.step(1 / 60);
  assert.equal(o.state, 'suit');
  assert.ok(game.takeEvents().some((e) => e.type === 'trouve' && e.id === o.id && e.left === 4));
  assert.ok(rest.every((q) => q.state !== 'suit'));
  // Au même endroit, mais le mur monte entre les deux.
  const [far] = rest;
  Object.assign(game.hero, { x: far.x + 1.2, z: far.z });
  game.ground.sees = () => false;
  try {
    game.step(1 / 60);
    assert.notEqual(far.state, 'suit');
  } finally {
    delete game.ground.sees;
  }
});

test('un filou change une fois de cachette, par un chemin où l’on peut marcher', () => {
  let slips = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const game = go(new Seek({ sea: 'feu', ground: groundOf('feu'), seed }));
    const sly = game.hiders.filter((o) => o.sly);
    assert.equal(sly.length, 2);
    const [o] = sly;
    game.slip(o);
    if (o.state !== 'court') continue;
    slips++;
    assert.equal(o.sly, false);
    const from = { x: o.x, z: o.z };
    for (let i = 0; i < 900 && o.state === 'court'; i++) {
      game.run(o, 1 / 30);
      assert.ok(game.far[game.ground.cell(o.x, o.z)] >= 0);
    }
    assert.equal(o.state, 'cache');
    assert.ok(apart(o, from) > 2);
  }
  assert.ok(slips >= 7);
});

test('ceux qu’on a trouvés suivent à la queue leu leu', () => {
  const game = go(new Seek({ sea: 'cap', ground: groundOf('cap'), seed: 2 }));
  game.hiders.slice(0, 3).forEach((o, i) => Object.assign(o, { state: 'suit', rank: i, joy: 0, x: game.hero.x, z: game.hero.z }));
  for (let i = 0; i < 150; i++) game.step(1 / 30, { x: -0.7, z: 0.7 });
  const [a, b, c] = game.hiders;
  assert.ok(apart(a, game.hero) < 1.6);
  assert.ok(apart(b, game.hero) > apart(a, game.hero) - 0.3);
  assert.ok(apart(c, a) > 0.6);
  for (const o of [a, b, c]) assert.ok(game.ground.top[game.ground.cell(o.x, o.z)] > 0);
});

test('un joueur qui cherche partout gagne sur les neuf îles, sans que ce soit donné', () => {
  const times = SEA_IDS.flatMap((sea) => [11, 12].map((seed) => {
    const game = seekAll(new Seek({ sea, ground: groundOf(sea, 6, true), seed }));
    assert.ok(game.won, `${sea} ${seed} : ${game.found} trouvés`);
    return game.time;
  }));
  const middle = times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
  assert.ok(middle > 12 && middle < GOALS[2], `${middle} s`);
});

test('au bout du temps, ceux qui restent ont gagné', () => {
  const game = go(new Seek({ sea: 'cap', ground: groundOf('cap'), seed: 2 }));
  game.time = TIME - 0.01;
  game.step(1 / 30);
  assert.deepEqual([game.over, game.won, game.stars], [true, false, 0]);
  assert.deepEqual(game.takeEvents().at(-1), { type: 'fini', won: false });
});

test('les étoiles vont avec le temps', () => {
  assert.equal(GOALS[0], TIME);
  assert.deepEqual([30, GOALS[2], GOALS[2] + 1, GOALS[1] + 1].map(starsFor), [3, 3, 2, 1]);
});

test('chaque bruit a sa légende, et chaque gardien son nom', () => {
  for (const type of Object.keys(SEEK_SOUNDS)) if (!['petit-pas', 'parle'].includes(type)) assert.ok(captionOf({ type, n: 2, who: 'nour' }, null), type);
  for (const id of HIDERS) assert.ok(KEEPERS[id].name, id);
});

test('deux appareils gardent le temps le plus court de chaque île', () => {
  const a = { ...complete({}), cache: { cap: 62.4, ys: 40 } };
  const b = { ...complete({}), cache: { cap: 51.2, feu: 80 } };
  assert.deepEqual(merge(a, b, {}).cache, { cap: 51.2, ys: 40, feu: 80 });
});
