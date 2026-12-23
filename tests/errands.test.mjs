import test from 'node:test';
import assert from 'node:assert/strict';
import { CAT_LEAP, CAT_REST, DIVE_TIME, ERRANDS } from '../js/errands.js';
import { DEALS, settle } from '../js/visitors.js';
import { Night, PORT, STEP, boundsFor } from '../js/sim.js';
import { nightPlan } from '../js/nights.js';
import { modsFrom } from '../js/upgrades.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS } from '../js/seas.js';
import { makeBot, playNight } from '../tools/bot.mjs';

const OFF = { x: 0, y: 40, held: false };
function start(deal, { sea = 'cap', seed = 9, night = 4, lives = 4, owned = [] } = {}) {
  const twist = DEALS[deal]?.night ?? null;
  const mods = modsFrom(owned, KEEPERS.rosalie);
  twist?.mods?.(mods);
  return new Night({ seed, night, sea, keeper: 'rosalie', mods, lives, maxLives: 4, twist, bounds: boundsFor(0.5) });
}
const run = (n, seconds, light = OFF) => {
  const seen = [];
  for (let i = 0; i < seconds / STEP && !n.over; i++) {
    n.step(STEP, typeof light === 'function' ? light(n) : light);
    seen.push(...n.takeEvents());
  }
  return seen;
};

test('une commission ne change pas le reste de la nuit', () => {
  for (const sea of SEA_IDS) {
    const [plain, dive] = [start(null, { sea }), start('plongee', { sea })];
    assert.deepEqual(dive.reefs, plain.reefs);
    assert.deepEqual(dive.queue, plain.queue);
    assert.deepEqual(dive.foeQueue, plain.foeQueue);
  }
  assert.equal(start(null).errand, null);
  for (const d of Object.values(DEALS)) if (d.night?.errand) assert.ok(ERRANDS[d.night.errand]);
});

test('le bateau-poste : un seul, au milieu de la nuit, plus lent, et payé à l’aube', () => {
  for (const sea of SEA_IDS) {
    const n = start('courrier', { sea });
    const spots = n.queue.map((q, i) => (q.with?.mail ? i / n.queue.length : null)).filter((k) => k !== null);
    assert.equal(spots.length, 1, sea);
    assert.ok(spots[0] >= 0.3 && spots[0] <= 0.65, `${sea} ${spots}`);
  }
  const n = start('courrier');
  const mail = n.spawnShip('barque', { x: 0, y: 34, h: -Math.PI / 2, with: { mail: true } });
  const twin = n.spawnShip('barque', { x: 40, y: 34, h: -Math.PI / 2 });
  const seen = run(n, 0.1);
  assert.ok(seen.some((e) => e.type === 'courrier'));
  assert.ok(mail.speed < twin.speed);
  n.dock(mail);
  assert.ok(run(n, 0.1).some((e) => e.type === 'livre'));
  assert.equal(settle({ pact: { deal: 'courrier' } }, { over: 'aube', errand: n.errand }).extra, 1);
});

test('un bateau-poste coulé emporte deux lanternes, et rien n’est payé', () => {
  const n = start('courrier');
  const mail = n.spawnShip('barque', { x: 30, y: 34, with: { mail: true } });
  run(n, 0.1);
  n.sink(mail, 'recif');
  assert.equal(n.lives, 2);
  assert.equal(settle({ pact: { deal: 'courrier' } }, { over: 'aube', errand: n.errand }).extra, undefined);
  // À une lanterne, la nuit s'arrête là, sans compte négatif.
  const last = start('courrier', { lives: 1 });
  last.sink(last.spawnShip('barque', { x: 30, y: 34, with: { mail: true } }), 'recif');
  assert.equal(last.lives, 0);
  assert.equal(last.over, 'naufrage');
});

test('la plongée : la lumière compte en plusieurs fois, et la bouée se pose en eau libre', () => {
  for (const [i, sea] of [...SEA_IDS, ...SEA_IDS].entries()) {
    const n = start('plongee', { sea, seed: 20 + i });
    n.lives = 99;
    run(n, 11);
    const o = n.errand;
    assert.ok(o.x !== undefined, sea);
    assert.ok(Math.hypot(o.x, o.y) > 24 && Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh);
    assert.ok(Math.hypot(o.x - PORT.x, o.y - PORT.y) >= 20);
    const room = sea === 'meca' ? 0.5 : 6; // là, elle se pose entre deux roues, où aucun pignon ne passe
    const clear = () => n.reefs.every((r) => Math.hypot(r.x - o.x, r.y - o.y) >= r.r + room);
    assert.ok(clear(), sea);
    const on = () => ({ x: o.x, y: o.y, held: true });
    run(n, 5, on);
    const half = o.held;
    assert.ok(half > 3 && half < 5.1);
    run(n, 3);
    assert.equal(o.held, half);
    const seen = run(n, DIVE_TIME - half + 0.8, on).map((e) => e.type);
    assert.ok(o.done && seen.includes('corde') && seen.includes('coffre'), sea);
    assert.ok(clear(), sea);
  }
});

test('le chat saute sur le monstre le plus proche, puis se repose', () => {
  const n = start('ronron');
  n.foeQueue = [];
  n.queue = [];
  n.ships = [n.spawnShip('barque', { x: 40, y: -60, h: 0 })];
  n.ships[0].speed = 0;
  const [far, near, wisp] = [n.spawnFoe('phalene', { x: 50, y: 0 }), n.spawnFoe('ombre', { x: -30, y: 5 }), n.spawnFoe('ombre', { x: 34, y: 0 })];
  n.errand.rest = 0;
  run(n, 0.05);
  assert.equal(n.errand.prey, near);
  const seen = run(n, CAT_LEAP * 2 + 0.1);
  assert.ok(near.dead && !far.dead && !wisp.dead);
  assert.ok(seen.some((e) => e.type === 'griffe') && seen.some((e) => e.type === 'brule'));
  assert.equal(n.errand.prey, null);
  assert.ok(n.errand.rest > CAT_REST - 1);
  assert.equal(n.mods.recharge, 0);
});

test('un kraken chassé par le chat lâche sa prise pour de bon', () => {
  const n = start('ronron');
  n.foeQueue = [];
  const s = n.spawnShip('barque', { x: 30, y: -30, h: 0 });
  const k = n.spawnFoe('kraken', { x: 30, y: -30, state: 'up', t: 11 });
  run(n, 0.2);
  assert.equal(s.held, k.id);
  Object.assign(n.errand, { prey: k, leap: CAT_LEAP - STEP / 2, hit: false });
  run(n, 0.1);
  assert.ok(k.dead);
  assert.equal(s.held, 0);
});

test('les pigeons mettent chaque navire en route, les pétards vident la mer', () => {
  // Sans une seule lumière, un navire averti prend la route du port. Les autres gardent leur cap.
  const off = (n) => {
    n.foeQueue = [];
    n.reefs = [];
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const deg = 180 + i * 15;
      const s = n.spawnShip('barque', { deg, h: (deg * Math.PI) / 180 + Math.PI + (i % 2 ? 0.6 : -0.6) });
      n.queue = [];
      n.ships = [s];
      while (!s.entered) run(n, STEP);
      run(n, 1.5);
      const d = s.h - n.homeward(s);
      sum += Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    }
    return sum / 12;
  };
  const [warned, alone] = [off(start('pigeons')), off(start(null))];
  assert.ok(warned < 0.1 && alone > 0.4, `${warned} ${alone}`);
  for (const sea of SEA_IDS) {
    const [plain, bang] = [nightPlan(3, 4, sea), nightPlan(3, 4, sea, DEALS.petard.night)];
    assert.equal(bang.reefs, Math.max(0, plain.reefs - 4));
    const beast = plain.air ? 'nimbe' : plain.dry ? 'djinn' : plain.glass ? 'marteau' : plain.gears ? 'aimant' : 'kraken';
    assert.equal(bang.foes[beast], (plain.foes[beast] ?? 0) + 3);
  }
});

test('avec chaque commission, la nuit finit', () => {
  for (const [i, deal] of ['courrier', 'plongee', 'ronron', 'petard', 'pigeons'].entries()) {
    for (const sea of ['cap', 'ys', 'ciel']) {
      const n = playNight(start(deal, { sea, seed: 60 + i, lives: 40, owned: ['lentille'] }), makeBot(0.7, i));
      assert.ok(n.over, `${deal} ${sea}`);
    }
  }
});
