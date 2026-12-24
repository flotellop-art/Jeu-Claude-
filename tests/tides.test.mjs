import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, ISLAND_R, boundsFor, MAX_LIVES } from '../js/sim.js';
import { FLOW, BELL_R, SONG_R, addBell, addRoof, charm, looming } from '../js/tides.js';
import { modsFrom } from '../js/upgrades.js';
import { nightPlan } from '../js/nights.js';
import { SEAS, FIRST_SEAS, beaten, isOpen, needed } from '../js/seas.js';
import { complete } from '../js/save.js';
import { VILLAGE } from '../js/village.js';
import { LETTERS } from '../js/letters.js';

const off = { x: 0, y: 0, held: false, flash: false };
const make = (over = {}) => new Night({ seed: 1, night: 1, sea: 'ys', mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const quiet = (over) => {
  const n = make(over);
  // Un navire attend au large pour que la nuit ne se termine pas.
  n.queue = [{ at: 1e6, type: 'barque' }];
  n.plan.cap = 0;
  [n.foeQueue, n.reefs, n.bells] = [[], [], []];
  return n;
};
const run = (n, seconds, input = off) => {
  const events = [];
  for (let i = 0; i < seconds / STEP; i++) {
    n.step(STEP, typeof input === 'function' ? input(n) : input);
    events.push(...n.takeEvents());
  }
  return events;
};
const count = (events, type) => events.filter((e) => e.type === type).length;
const ship = (n, over) => Object.assign(n.spawnShip('barque'), { x: 0, y: -40, h: 0, v: 5, entered: true }, over);
const on = (o) => ({ x: o.x, y: o.y, held: true, flash: false });

test('la marée passe par quatre phases et revient à son point de départ', () => {
  const n = quiet();
  assert.deepEqual([n.tide.phase, n.tide.level], ['haute', 1]);
  const seen = [];
  const cycle = n.tide.high + n.tide.low + 2 * FLOW;
  const events = run(n, 9 + cycle, () => {
    if (seen.at(-1) !== n.tide.phase) seen.push(n.tide.phase);
    assert.ok(n.tide.level >= 0 && n.tide.level <= 1);
    if (n.tide.phase === 'basse') assert.equal(n.tide.level, 0);
    return off;
  });
  assert.deepEqual(seen.slice(0, 5), ['haute', 'jusant', 'basse', 'flot', 'haute']);
  assert.equal(count(events, 'flot'), 1);
  assert.ok(count(events, 'jusant') >= 1);
});

test('seule la baie d’Ys a une marée, des toits et des cloches', () => {
  for (const sea of Object.keys(SEAS)) {
    const n = make({ sea, night: 5, seed: 8 });
    assert.equal(!!n.tide, sea === 'ys');
    assert.equal(n.reefs.some((r) => r.roof), sea === 'ys');
    assert.equal(n.bells.length > 0, sea === 'ys');
  }
});

test('un toit laisse passer à mer haute et coule un navire à mer basse', () => {
  const wreck = (phase) => {
    const n = quiet();
    Object.assign(n.tide, phase);
    const r = addRoof(n, 0, -40, 4);
    ship(n, { x: -9, y: -40, h: 0 });
    return { r, events: run(n, 4) };
  };
  const high = wreck({ phase: 'haute', level: 1, t: 60 });
  assert.equal(high.r.under, true);
  assert.equal(count(high.events, 'perdu'), 0);
  const low = wreck({ phase: 'basse', level: 0, t: 60 });
  assert.equal(low.r.under, false);
  assert.equal(count(low.events, 'perdu'), 1);
});

test('les toits s’annoncent pendant toute la descente de l’eau', () => {
  const n = quiet();
  Object.assign(n.tide, { phase: 'haute', level: 1, t: 0.1 });
  const r = addRoof(n, 30, -40, 4);
  assert.equal(looming(n).length, 0);
  run(n, 0.3);
  assert.deepEqual(looming(n), [r]);
  let warned = 0;
  while (r.under) {
    run(n, STEP);
    warned += STEP;
  }
  // Assez de temps pour dérouter un navire.
  assert.ok(warned > 2.5, `${warned}`);
});

test('les toits laissent libres le phare et le chenal du port', () => {
  for (let seed = 0; seed < 60; seed++) for (const aspect of [0.5, 1.8]) {
    const n = make({ seed, night: 5, bounds: boundsFor(aspect) });
    const roofs = n.reefs.filter((r) => r.roof);
    assert.ok(roofs.length >= 4, `${seed} ${aspect} ${roofs.length}`);
    for (const r of roofs) {
      assert.ok(Math.hypot(r.x, r.y) > ISLAND_R + 10 + r.r, `${seed}`);
      assert.ok(!(r.y > PORT.y && r.y < 34 && Math.abs(r.x) < 9 + r.r), `${seed}`);
    }
  }
});

test('une cloche éclairée ramène ceux qui l’entendent, puis se repose', () => {
  const n = quiet();
  addBell(n, { x: 0, y: -40 });
  const [near, far] = [ship(n, { x: 12, y: -44 }), ship(n, { x: 0, y: -40 + BELL_R + 12 })];
  const [bell] = n.bells;
  const events = run(n, 1.5, on(bell));
  assert.equal(count(events, 'cloche'), 1);
  assert.equal(events.find((e) => e.type === 'cloche').heard, 1);
  assert.ok(near.guide > 0);
  assert.ok(!(far.guide > 0));
  assert.ok(bell.rest > 5);
  assert.equal(count(run(n, 5, on(bell)), 'cloche'), 0);
});

test('« Battant » fait porter la cloche plus loin et plus souvent', () => {
  const rung = (owned) => {
    const n = quiet({ mods: modsFrom(owned) });
    addBell(n, { x: 0, y: -40 });
    const event = run(n, 1.5, on(n.bells[0])).find((e) => e.type === 'cloche');
    return { reach: event.reach, rest: n.bells[0].rest };
  };
  const [plain, better] = [rung([]), rung(['battant'])];
  assert.ok(better.reach > plain.reach);
  assert.ok(better.rest < plain.rest);
});

test('le chant dévie la lumière, jamais au-delà de la sirène', () => {
  const n = quiet();
  const f = n.spawnFoe('sirene');
  Object.assign(f, { x: 0, y: -40, song: 1, sings: true, t: 5 });
  const p = { x: 14, y: -40 };
  const q = charm(n, p);
  assert.ok(q.x < p.x && q.x >= f.x);
  assert.deepEqual(charm(n, { x: SONG_R + 1, y: -40 }), { x: SONG_R + 1, y: -40 });
  const close = charm(n, { x: 1, y: -40 });
  assert.ok(close.x >= 0 && close.x <= 1);
  f.stun = 1;
  assert.deepEqual(charm(n, p), p);
});

test('un ermite éclairé se rentre et ne bouge plus', () => {
  const n = quiet();
  const f = n.spawnFoe('ermite');
  Object.assign(f, { x: 0, y: -40, hp: 99, maxHp: 99 });
  run(n, 1.6, () => on(f));
  assert.equal(f.tuck, 1);
  const at = { x: f.x, y: f.y };
  run(n, 0.5, () => on(f));
  assert.ok(Math.hypot(f.x - at.x, f.y - at.y) < 0.05);
  run(n, 3);
  assert.equal(f.tuck, 0);
  assert.ok(Math.hypot(f.x - at.x, f.y - at.y) > 1);
});

test('une murène éclairée quand elle vise ne bondit pas', () => {
  const lunge = (light) => {
    const n = quiet();
    n.addReef(0, -44, 3);
    const f = n.spawnFoe('murene');
    f.t = 0;
    Object.assign(f, { hp: 99, maxHp: 99 });
    ship(n, { x: -8, y: -36, v: 1 });
    const events = run(n, 2.2, (k) => (light && f.state === 'vise' ? on(f) : off));
    assert.ok(count(events, 'guette') >= 1);
    return count(events, 'bond');
  };
  assert.equal(lunge(false), 1);
  assert.equal(lunge(true), 0);
});

const duel = (state, over = {}) => {
  const n = quiet({ night: 7 });
  const m = n.spawnFoe('ermitage');
  Object.assign(n.tide, { phase: 'basse', level: 0, t: 60 });
  Object.assign(m, { x: 0, y: -45, deep: false, state, t: 1.8, aim: { x: 0, y: -30 }, prey: 0, caught: 0, ...over });
  return { n, m };
};

test('l’Ermite ne se brûle que surpris la pince en l’air', () => {
  const calm = duel('marche', { t: 5 });
  run(calm.n, 1, on(calm.m));
  assert.equal(calm.m.state, 'coquille');
  assert.equal(calm.m.hp, 16);
  const caught = duel('leve');
  const events = run(caught.n, 2.5, () => on(caught.m));
  assert.equal(count(events, 'surpris'), 1);
  assert.equal(count(events, 'abat'), 0);
  assert.ok(caught.m.hp < calm.m.hp);
});

test('à mer haute, l’Ermite marche au fond, hors d’atteinte', () => {
  const { n, m } = duel('leve');
  Object.assign(n.tide, { phase: 'haute', level: 1, t: 60 });
  const { hp } = m;
  const events = run(n, 3, () => on(m));
  assert.equal(count(events, 'immerge'), 1);
  assert.equal(count(events, 'abat'), 0);
  assert.deepEqual([m.deep, m.state, m.hp], [true, 'marche', hp]);
});

test('sans lumière, la pince retombe et coule le navire visé', () => {
  const { n, m } = duel('marche', { t: 0.1 });
  ship(n, { x: 0, y: -32, v: 0.5 });
  const events = run(n, 3);
  assert.equal(count(events, 'leve'), 1);
  assert.equal(count(events, 'abat'), 1);
  assert.equal(count(events, 'perdu'), 1);
  assert.equal(m.hp, 16);
});

test('un seul maître vaincu ouvre la baie d’Ys, trois ouvrent le Bout du monde', () => {
  const d = complete({});
  assert.equal(needed('ys'), 1);
  assert.equal(isOpen('ys', d.seas), false);
  for (const id of FIRST_SEAS) {
    const e = complete({});
    e.seas[id].won = 1;
    assert.ok(isOpen('ys', e.seas), id);
    assert.equal(isOpen('bout', e.seas), false);
    assert.equal(beaten('bout', e.seas), 1);
  }
  // Une partie d'avant la baie d'Ys garde tout ce qu'elle avait.
  assert.deepEqual(FIRST_SEAS, ['cap', 'glace', 'feu']);
});

test('la baie d’Ys a ses sept nuits, ses lettres et son village', () => {
  assert.equal(SEAS.ys.nights.length, 7);
  assert.equal(LETTERS.ys.list.length, 7);
  assert.equal(VILLAGE.ys.length, 6);
  assert.equal(nightPlan(3, 7, 'ys').boss, 'ermitage');
});
