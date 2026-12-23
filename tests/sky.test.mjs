import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, boundsFor, MAX_LIVES } from '../js/sim.js';
import { OVER, SMOTHER, VENT_R, above, addVent, airLeft, aloft, updraft } from '../js/sky.js';
import { BOLT_R } from '../js/bosses.js';
import { modsFrom, offer } from '../js/upgrades.js';
import { SHIPS, nightPlan } from '../js/nights.js';
import { SEAS, SEA_IDS, TALE_SEAS, hazards, isOpen } from '../js/seas.js';
import { SPECIAL_IDS, specialsOf } from '../js/specials.js';
import { chart } from '../js/tour.js';
import { complete } from '../js/save.js';
import { trialNight } from '../tools/bot.mjs';
import { trialOf } from '../js/trials.js';

const off = { x: 0, y: 0, held: false, flash: false };
const make = (over = {}) => new Night({ seed: 1, night: 1, sea: 'ciel', mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const quiet = (over) => {
  const n = make(over);
  // Un ballon attend au large pour que la nuit ne se termine pas.
  n.queue = [{ at: 1e6, type: 'ballon' }];
  n.plan.cap = 0;
  [n.foeQueue, n.reefs, n.vents] = [[], [], []];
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
const fly = (n, over, type = 'ballon') => Object.assign(n.spawnShip(type), { x: 0, y: -60, h: 0, entered: true }, over);
const on = (o) => ({ x: o.x, y: o.y, held: true, flash: false });
// Un navire qui tourne en rond loin de tout.
const idle = (n, over, type) => {
  const s = fly(n, { x: 26, y: 40, v: 0, ...over }, type);
  s.speed = 0;
  return s;
};

test('la Mer de nuages s’ouvre après le Bout du monde, et vient après l’histoire', () => {
  const seas = Object.fromEntries(SEA_IDS.map((id) => [id, { won: 0 }]));
  assert.ok(!isOpen('ciel', seas));
  assert.ok(isOpen('ciel', { ...seas, bout: { won: 1 } }));
  assert.deepEqual(TALE_SEAS, SEA_IDS.filter((id) => !['ciel', 'sable', 'miroir', 'meca'].includes(id)));
  assert.equal(complete({}).seas.ciel.won, 0);
});

test('seule la Mer de nuages a des navires volants et des colonnes d’air chaud', () => {
  for (const sea of SEA_IDS) {
    const plan = nightPlan(8, 5, sea);
    const air = sea === 'ciel';
    assert.equal(plan.air, air, sea);
    assert.equal(plan.vents > 0, air, sea);
    assert.equal(Object.keys(plan.types).some((t) => SHIPS[t].air), air, sea);
    assert.equal(hazards(plan, plan).includes('altitude'), air, sea);
    assert.equal(make({ sea, night: 5, seed: 8 }).reefs.some((r) => r.low !== undefined && r.low), air, sea);
  }
});

test('la lumière fait monter un ballon, le noir le fait redescendre', () => {
  const n = quiet();
  const s = idle(n, { alt: 0.6 });
  run(n, 0.4, () => on(s));
  assert.ok(s.alt > 0.6 && s.heat === 1);
  s.alt = 1;
  run(n, 2);
  assert.ok(s.alt < 0.85 && s.alt > 0.6, String(s.alt));
  const left = airLeft(n, s);
  assert.ok(left > SMOTHER && left < 14);
});

test('posé trop longtemps sur les nuages, il s’y perd ; éclairé à temps, il repart', () => {
  const lost = quiet();
  const s = idle(lost, { alt: 0.02 });
  const events = run(lost, SMOTHER + 1.5);
  assert.equal(count(events, 'enfonce'), 1);
  assert.equal(events.find((e) => e.type === 'perdu').cause, 'nuages');
  assert.notEqual(s.state, 'sail');

  const saved = quiet();
  const b = idle(saved, { alt: 0.02 });
  run(saved, SMOTHER - 1);
  assert.ok(b.fog > 0);
  run(saved, 4, () => on(b));
  assert.ok(b.state === 'sail' && b.fog === 0 && b.alt > OVER);
});

test('en altitude, il survole les pics ordinaires et heurte les plus hauts', () => {
  const meet = (low, alt) => {
    const n = quiet();
    const rock = n.addReef(20, -60, 2.6);
    rock.low = low;
    const s = fly(n, { x: 8, y: -60, h: 0, alt });
    s.turn = 0;
    return { events: run(n, 5, () => (alt > OVER ? on({ x: s.x - 2, y: s.y }) : off)), s };
  };
  const over = meet(true, 1);
  assert.equal(count(over.events, 'survol'), 1);
  assert.equal(count(over.events, 'perdu'), 0);
  assert.equal(meet(false, 1).events.find((e) => e.type === 'perdu')?.cause, 'pic');
  assert.equal(meet(true, 0.2).events.find((e) => e.type === 'perdu')?.cause, 'pic');
});

test('un aéroplane ne redescend pas, un dirigeable redescend lentement', () => {
  const n = quiet();
  const [plane, ship, ball] = [idle(n, { x: 26, y: 40 }, 'avion'), idle(n, { x: -26, y: 40 }, 'dirigeable'), idle(n, { x: 0, y: 60 })];
  run(n, 4);
  assert.equal(plane.alt, 1);
  assert.ok(ship.alt > ball.alt);
  assert.equal(above(n, plane), Infinity);
});

test('une colonne d’air chaud porte un navire sans lumière', () => {
  const n = quiet();
  const s = idle(n, { alt: 0.1 });
  addVent(n, { x: s.x + VENT_R - 1, y: s.y });
  const events = run(n, 3);
  assert.equal(count(events, 'colonne'), 1);
  assert.equal(s.alt, 1);
});

test('les colonnes laissent le port et les pics tranquilles', () => {
  for (const aspect of [0.45, 0.56, 1.75]) for (let seed = 0; seed < 60; seed++) {
    const n = make({ seed, night: 6, bounds: boundsFor(aspect) });
    assert.ok(n.vents.length >= 1, `${aspect} ${seed}`);
    for (const v of n.vents) {
      assert.ok(Math.hypot(v.x - PORT.x, v.y - PORT.y) > 20);
      for (const r of n.reefs) assert.ok(Math.hypot(v.x - r.x, v.y - r.y) > r.r + 4);
    }
  }
});

test('le nimbe pleut sur un navire, et la lumière ne le réchauffe plus', () => {
  const n = quiet();
  const s = idle(n, {});
  n.spawnFoe('nimbe', { x: s.x + 1, y: s.y, hp: 1e6 });
  const events = run(n, 3, () => on(s));
  assert.ok(count(events, 'averse') === 1);
  assert.ok(s.heat === 0 && s.alt < 0.5, String(s.alt));
});

test('l’oiseau-tonnerre vise un navire haut, et un coup de lumière l’arrête', () => {
  const dive = (lit, alt = 1) => {
    const n = quiet();
    const s = idle(n, { x: 0, y: 48, alt }, 'avion');
    s.air = { glide: false, sag: 0 };
    const f = n.spawnFoe('tonnerre', { x: 20, y: 48, h: Math.PI, t: 0, hp: 1e6, state: 'plane' });
    return run(n, 3, () => (lit && f.state === 'vise' ? on(f) : off));
  };
  assert.equal(count(dive(false), 'renverse'), 1);
  const spared = dive(true);
  assert.equal(count(spared, 'guette') > 0, true);
  assert.equal(count(spared, 'pique'), 0);
  assert.equal(count(dive(false, 0.3), 'guette'), 0, 'plus bas que les pics, on ne craint rien');
});

test('Barbe-d’Orage foudroie ce qu’on éclaire : lui, si on le regarde', () => {
  const bolt = (aim) => {
    const n = quiet();
    const s = idle(n, { x: 0, y: 55 });
    n.spawnFoe('nuee');
    const m = n.boss;
    Object.assign(m, { x: 26, y: -40, state: 'charge', t: 2, aim: { x: 0, y: 0 } });
    const events = run(n, 2.2, () => on(aim === 'lui' ? m : { x: s.x, y: s.y }));
    return { events, m, s };
  };
  const his = bolt('lui');
  assert.ok(his.events.find((e) => e.type === 'eclair').own);
  assert.equal(his.m.state, 'stun');
  assert.equal(count(his.events, 'perdu'), 0);
  const ours = bolt('navire');
  assert.equal(ours.events.find((e) => e.type === 'eclair').own, false);
  assert.equal(ours.events.find((e) => e.type === 'perdu')?.cause, 'foudre');
  assert.ok(BOLT_R > 3);
});

test('Ciel de braise regonfle tous les navires en vol', () => {
  const n = quiet();
  const s = idle(n, { alt: 0.1, wet: 2, fog: 1 });
  updraft(n);
  assert.deepEqual([s.alt, s.fog, s.wet], [1, 0, 0]);
});

test('dans l’épreuve de la lumière froide, seule la chaudière du ciel fait monter', () => {
  const n = trialNight(trialOf('froide'));
  [n.queue, n.reefs, n.vents, n.foes, n.ships] = [[{ at: 1e6, type: 'ballon' }], [], [], [], []];
  const s = idle(n, { alt: 0.6 });
  run(n, 1, () => on(s));
  assert.ok(s.lit && s.heat === 0 && s.alt < 0.6);
  addVent(n, s);
  run(n, 1);
  assert.ok(s.heat === 1 && aloft(s));
});

test('les cartes de l’altitude ne sortent que là-haut', () => {
  const got = (sea) => new Set(Array.from({ length: 300 }, (_, seed) => offer(seed, 4, [], 4, MAX_LIVES, sea).map((u) => u.id)).flat());
  for (const id of ['bruleur', 'lest']) {
    assert.ok(got('ciel').has(id), id);
    assert.ok(!got('cap').has(id), id);
  }
});

test('pas de plancton dans les nuages, ni en partie, ni sur la carte', () => {
  assert.ok(SPECIAL_IDS.every((id) => ['cap', 'ciel', 'sable', 'miroir', 'meca'].some((sea) => specialsOf(sea).includes(id))));
  for (let seed = 0; seed < 200; seed++) {
    assert.notEqual(nightPlan(seed, 5, 'ciel').special, 'plancton');
    for (const s of chart(seed, SEA_IDS).stops) if (s.kind === 'grande' && SEAS[s.sea].air) assert.notEqual(s.weather, 'plancton');
  }
});
