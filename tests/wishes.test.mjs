import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { modsFrom, offer } from '../js/upgrades.js';
import { seeWish, wishFor } from '../js/wishes.js';

const make = (o = {}) => new Night({ seed: 5, night: 4, mods: modsFrom([]), lives: 4, bounds: boundsFor(0.6), ...o });
const wishes = (o) => Array.from({ length: 60 }, (_, seed) => wishFor(seed, make({ seed, ...o })));
const find = (id, o) => {
  for (let seed = 0; seed < 300; seed++) {
    const n = make({ seed, ...o });
    const w = wishFor(seed, n);
    if (w?.id === id) return [w, n];
  }
  throw new Error(`aucun vœu ${id}`);
};

test('un vœu par nuit, sauf la première et celle du maître', () => {
  assert.equal(wishFor(1, make({ night: 1 })), null);
  assert.equal(wishFor(1, make({ night: 7 })), null);
  for (const w of wishes({ night: 2 })) assert.ok(w.goal >= 1 && w.text.length < 46, w.text);
});

test('le même départ donne le même vœu, et deux nuits de suite en donnent deux différents', () => {
  const row = (seed, sea) => {
    let last;
    return [2, 3, 4, 5, 6].map((night) => (last = wishFor(seed, make({ seed, night, sea }), last).id));
  };
  for (const sea of ['cap', 'glace', 'feu', 'bout']) for (let seed = 0; seed < 30; seed++) {
    const ids = row(seed, sea);
    assert.deepEqual(ids, row(seed, sea));
    for (let i = 1; i < ids.length; i++) assert.notEqual(ids[i], ids[i - 1]);
  }
});

test('chaque mer a ses vœux : la glace à la Banquise, les étoiles au Bout du monde', () => {
  const ids = (sea) => new Set(wishes({ sea }).map((w) => w.id));
  assert.ok(ids('glace').has('fonte') && !ids('cap').has('fonte'));
  assert.ok(ids('bout').has('etoiles') && !ids('feu').has('etoiles'));
  assert.ok(!wishes({ mods: { ...modsFrom([]), flashMax: 0 } }).some((w) => w.id === 'sobre'), 'pouvoir sous scellés');
});

test('« de suite » repart de zéro après un naufrage', () => {
  const [w, n] = find('suite');
  for (let i = 1; i < w.goal; i++) assert.equal(seeWish(w, { type: 'port' }, n), false);
  seeWish(w, { type: 'perdu' }, n);
  assert.equal(w.count, 0);
  for (let i = 1; i < w.goal; i++) seeWish(w, { type: 'port' }, n);
  assert.equal(seeWish(w, { type: 'port' }, n), true);
  assert.equal(w.state, 'exauce');
  assert.equal(seeWish(w, { type: 'perdu' }, n), false, 'un vœu exaucé le reste');
});

test('un vœu à tenir se perd d’un coup, ou s’exauce à l’aube', () => {
  const [w, n] = find('sobre');
  seeWish(w, { type: 'perdu' }, n);
  assert.equal(w.state, 'cours');
  assert.equal(seeWish({ ...w }, { type: 'fin', result: 'aube' }, n), true);
  seeWish(w, { type: 'eclat' }, n);
  assert.equal(w.state, 'rate');
});

test('deux arrivées rapprochées font des jumeaux', () => {
  const [w, n] = find('jumeaux');
  for (const [time, state] of [[10, 'cours'], [12, 'cours'], [13, 'exauce']]) {
    n.time = time;
    seeWish(w, { type: 'port' }, n);
    assert.equal(w.state, state);
  }
});

test('un navire éclairé juste avant les rochers est sauvé de justesse, une seule fois', () => {
  const n = make();
  Object.assign(n, { queue: [{ type: 'barque', at: 999 }], foeQueue: [], reefs: [], ships: [], foes: [] });
  n.addReef(45, 30, 4);
  const s = Object.assign(n.spawnShip('barque'), { x: 24, y: 30, h: 0, v: 5, entered: true });
  let calls = 0;
  for (let i = 0; i < 60 * 14 && s.state === 'sail'; i++) {
    const near = s.danger < 1.4 || calls || s.fear < 1.5;
    n.step(STEP, near ? { x: s.x - 2, y: s.y + 6, held: true } : { x: -40, y: -40, held: true });
    calls += n.takeEvents().filter((e) => e.type === 'justesse').length;
  }
  assert.equal(calls, 1);
  assert.equal(n.lost, 0);
});

test('un jeton donne trois cartes nouvelles', () => {
  for (let seed = 0; seed < 100; seed++) {
    const first = offer(seed, 3, [], 4, 4).map((u) => u.id);
    const second = offer(seed + 1009, 3, [], 4, 4, 'cap', false, first).map((u) => u.id);
    assert.ok(second.length === 3 && second.every((id) => !first.includes(id)));
  }
});
