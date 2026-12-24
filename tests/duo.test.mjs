import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, boundsFor, SPOT_R } from '../js/sim.js';
import { DUO, nightPlan } from '../js/nights.js';
import { modsFrom, offer } from '../js/upgrades.js';
import { makeDuo, playNight } from '../tools/bot.mjs';

const make = (o = {}) => new Night({ seed: 5, night: 3, mods: modsFrom([]), lives: 4, duo: true, bounds: boundsFor(0.6), ...o });
const empty = (n) => Object.assign(n, { queue: [], foeQueue: [], reefs: [], ships: [], foes: [] });
const hold = (x, y) => ({ x, y, held: true });

test('deux lumières guident deux navires en même temps', () => {
  const n = empty(make());
  const [a, b] = [n.spawnShip('barque'), n.spawnShip('barque')];
  Object.assign(a, { x: -30, y: 30, h: 0, entered: true });
  Object.assign(b, { x: 30, y: -30, h: 0, entered: true });
  n.queue.push({ type: 'barque', at: 999 });
  for (let i = 0; i < 120; i++) n.step(STEP, { ...hold(a.x, a.y + 5), mate: hold(b.x, b.y - 5) });
  assert.ok(a.lit && b.lit);
  assert.ok(Math.sin(a.h) > 0.8, 'le premier suit la lumière dorée vers le bas');
  assert.ok(Math.sin(b.h) < -0.8, 'le second suit la bleue vers le haut');
});

test('un navire pris entre deux lumières suit la plus proche', () => {
  const n = empty(make());
  Object.assign(n.beams[0], { x: 0, y: 40, R: SPOT_R, held: true });
  Object.assign(n.beams[1], { x: 10, y: 40, R: SPOT_R, held: true });
  assert.equal(n.lightOn({ x: 2, y: 40 }), n.beams[0]);
  assert.equal(n.lightOn({ x: 8, y: 40 }), n.beams[1]);
  n.beams[1].held = false;
  assert.equal(n.lightOn({ x: 8, y: 40 }), n.beams[0]);
  assert.equal(n.lightOn({ x: 30, y: 40 }), null);
});

test('chacun peut appeler le pouvoir, là où est sa lumière', () => {
  const n = empty(make({ keeper: 'nour', mods: modsFrom([]) }));
  n.queue.push({ type: 'barque', at: 999 });
  for (let i = 0; i < 90; i++) n.step(STEP, { ...hold(-35, 20), mate: hold(35, 20) });
  n.step(STEP, { ...hold(-35, 20), mate: { ...hold(35, 20), flash: true } });
  assert.ok(n.flare.x > 25);
});

test('à deux la mer se remplit, et la lentille double n’est pas proposée', () => {
  const [solo, duo] = [false, true].map((d) => nightPlan(5, 4, 'cap', null, d));
  assert.equal(duo.ships, Math.round(solo.ships * DUO.ships));
  assert.ok(duo.gap < solo.gap && duo.cap > solo.cap && duo.foes.ombre > solo.foes.ombre);
  for (let seed = 0; seed < 200; seed++) assert.ok(!offer(seed, 3, [], 4, 4, 'cap', true).some((u) => u.id === 'miroir'));
});

test('une décharge de méduse éteint les deux lumières', () => {
  const n = empty(make({ sea: 'feu' }));
  n.shock({ x: 0, y: 30, id: 1 }, 10);
  assert.ok(n.beams.every((b) => b.off > 0));
});

test('deux robots tiennent une nuit entière', () => {
  const n = playNight(make({ seed: 11 }), makeDuo(1, 3));
  assert.equal(n.over, 'aube');
  assert.ok(n.saved >= n.plan.ships - 3);
});
