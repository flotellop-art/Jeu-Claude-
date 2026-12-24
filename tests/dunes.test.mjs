import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, boundsFor, MAX_LIVES } from '../js/sim.js';
import { MIRE_TIME, TRACK_LIFE, addMire, carve, follow, nearestPoint, wipe } from '../js/dunes.js';
import { BOSSES, RING_GAP, ringAt, tailOf } from '../js/bosses.js';
import { modsFrom, offer } from '../js/upgrades.js';
import { nightPlan } from '../js/nights.js';
import { SEAS, SEA_IDS, TALE_SEAS, hazards, isOpen } from '../js/seas.js';
import { chart } from '../js/tour.js';
import { complete } from '../js/save.js';

const off = { x: 0, y: 0, held: false, flash: false };
const make = (over = {}) => new Night({ seed: 1, night: 1, sea: 'sable', mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const quiet = (over) => {
  const n = make(over);
  // Un navire attend au large pour que la nuit ne se termine pas.
  n.queue = [{ at: 1e6, type: 'felouque' }];
  n.plan.cap = 0;
  [n.foeQueue, n.reefs, n.mires] = [[], [], []];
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
const roll = (n, over, type = 'felouque') => Object.assign(n.spawnShip(type), { x: 0, y: -60, h: 0, entered: true }, over);
const on = (o, dx = 0, dy = 0) => ({ x: o.x + dx, y: o.y + dy, held: true, flash: false });
// Un sillon tout prêt, d'un point à un autre.
const draw = (n, from, to, { fake = false, id = 9000 } = {}) => {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  for (let k = 0; k <= d; k += 1.7) carve(n, { id, x: from.x + ((to.x - from.x) * k) / d, y: from.y + ((to.y - from.y) * k) / d }, fake);
  return n.tracks.at(-1);
};

test('la Mer de sable s’ouvre après les nuages, et vient après l’histoire', () => {
  const seas = Object.fromEntries(SEA_IDS.map((id) => [id, { won: 0 }]));
  assert.ok(!isOpen('sable', { ...seas, bout: { won: 1 } }));
  assert.ok(isOpen('sable', { ...seas, ciel: { won: 1 } }));
  assert.ok(!TALE_SEAS.includes('sable'));
  assert.equal(complete({}).seas.sable.won, 0);
});

test('les sillons et les sables mouvants n’existent que là', () => {
  for (const sea of SEA_IDS) {
    const plan = nightPlan(8, 5, sea);
    assert.equal(plan.dry, sea === 'sable', sea);
    assert.equal(plan.mires > 0, sea === 'sable', sea);
    assert.equal(hazards(plan, plan).includes('sillon'), sea === 'sable', sea);
  }
  const n = quiet({ sea: 'cap' });
  const s = roll(n, {}, 'barque');
  run(n, 2, () => on(s, 4));
  assert.equal(n.tracks.length, 0);
});

test('un navire éclairé creuse un sillon, dans le noir il n’en creuse pas', () => {
  const n = quiet();
  const s = roll(n, { x: -25, y: -50 });
  run(n, 2);
  assert.equal(n.tracks.length, 0);
  run(n, 3, () => on(s, 4));
  assert.equal(n.tracks.length, 1);
  const { pts, from } = n.tracks[0];
  assert.equal(from, s.id);
  assert.ok(pts.length > 6 && pts.at(-1).x > pts[0].x);
  // Le vent finit par tout effacer.
  s.state = 'gone';
  run(n, TRACK_LIFE + 1);
  assert.equal(n.tracks.length, 0);
});

test('dans le noir, un navire suit le sillon qu’il croise, dans le bon sens, et rentre avec une prime', () => {
  const n = quiet();
  draw(n, { x: -28, y: 60 }, { x: 0, y: PORT.y + 3 });
  const s = roll(n, { x: -30, y: 46, h: 1.1 });
  const events = run(n, 14);
  assert.equal(count(events, 'sillon'), 1);
  assert.equal(count(events, 'port'), 1);
  assert.equal(count(events, 'caravane'), 1);
  assert.notEqual(s.state, 'sail');
});

test('personne ne suit ses propres traces, ni celles du vent', () => {
  const n = quiet();
  const s = roll(n, { x: 20, y: 50 });
  draw(n, { x: 10, y: 50 }, { x: 30, y: 50 }, { id: s.id });
  assert.equal(follow(n, s), null);
  const t = draw(n, { x: 10, y: 50 }, { x: 30, y: 50 }, { id: 77 });
  assert.ok(Math.abs(follow(n, s)) < 0.2);
  assert.equal(s.track, t.id);
  assert.ok(wipe(n, { x: 24, y: 50 }, 30) > 5);
  assert.equal(follow(n, s), null);
});

test('un sillon coupé par un djinn s’arrête à la coupure', () => {
  const n = quiet();
  draw(n, { x: -30, y: 50 }, { x: 30, y: 50 });
  wipe(n, { x: 0, y: 50 }, 6);
  const s = roll(n, { x: -8, y: 50, h: 0 });
  follow(n, s);
  assert.ok(Math.abs(follow(n, s) ?? 9) < 0.2, 'au bout, tout droit');
  assert.equal(follow(n, { ...s, id: 5, track: 0, x: 0 }), null);
});

test('le djinn efface les sillons et fait tourner les navires', () => {
  const n = quiet();
  draw(n, { x: 14, y: 40 }, { x: 14, y: 62 });
  const s = roll(n, { x: 13, y: 52, h: 0 });
  s.speed = 0;
  n.spawnFoe('djinn', { x: 18, y: 52, h: Math.PI, hp: 1e6 });
  const events = run(n, 5);
  assert.ok(count(events, 'efface') >= 1);
  assert.ok(count(events, 'tournoie') >= 1);
  assert.equal(count(events, 'perdu'), 0, 'il étourdit, il ne coule pas');
});

test('le mirage creuse un faux sillon vers un écueil, et la lumière efface les deux', () => {
  const trap = () => {
    const n = quiet();
    const rock = n.addReef(24, 50, 3);
    draw(n, { x: -20, y: 50 }, { x: 22, y: 50 }, { fake: true });
    const s = roll(n, { x: -16, y: 50, h: 0 });
    return { n, s, rock };
  };
  const { n } = trap();
  const events = run(n, 10);
  assert.equal(events.find((e) => e.type === 'sillon').fake, true);
  assert.equal(events.find((e) => e.type === 'perdu')?.cause, 'recif');

  const m = quiet();
  m.addReef(24, 50, 3);
  const f = m.spawnFoe('mirage', { x: -20, y: 50, h: 0 });
  run(m, 4);
  assert.ok(m.tracks.some((t) => t.fake && t.from === f.id));
  const gone = run(m, 1.5, () => on(f));
  assert.equal(gone.find((e) => e.type === 'brule')?.kind, 'mirage');
  assert.ok(!m.tracks.some((t) => t.fake));
});

test('un mirage laissé tranquille s’évapore à son écueil', () => {
  const n = quiet();
  n.addReef(24, 50, 3);
  n.spawnFoe('mirage', { x: -20, y: 50, h: 0 });
  const events = run(n, 14);
  assert.equal(count(events, 'evapore'), 1);
  assert.equal(n.foes.length, 0);
});

test('le scorpion court sur un sillon et peine ailleurs', () => {
  const far = (track) => {
    const n = quiet();
    if (track) draw(n, { x: -34, y: 50 }, { x: 34, y: 50 });
    const f = n.spawnFoe('scorpion', { x: -30, y: 50, h: 0, hp: 1e6 });
    run(n, 3);
    return f.x + 30;
  };
  assert.ok(far(true) > far(false) * 1.6);
});

test('les sables mouvants avalent un navire laissé dans le noir, la lumière l’en tire', () => {
  const sink = (lit) => {
    const n = quiet();
    addMire(n, { x: 0, y: 55 });
    const s = roll(n, { x: -7, y: 55, h: 0 });
    return { events: run(n, MIRE_TIME + 2, () => (lit ? on(s, 5) : off)), s };
  };
  const lost = sink(false);
  assert.equal(count(lost.events, 'enlise'), 1);
  assert.equal(lost.events.find((e) => e.type === 'perdu')?.cause, 'sables');
  const saved = sink(true);
  assert.equal(count(saved.events, 'perdu'), 0);
  assert.ok(saved.s.x > 6 && !saved.s.stuck);
});

test('les sables mouvants laissent le port et les rochers tranquilles', () => {
  for (const aspect of [0.45, 0.56, 1.75]) for (let seed = 0; seed < 60; seed++) {
    const n = make({ seed, night: 6, bounds: boundsFor(aspect) });
    assert.ok(n.mires.length >= 1, `${aspect} ${seed}`);
    for (const m of n.mires) {
      assert.ok(Math.hypot(m.x - PORT.x, m.y - PORT.y) > 22);
      for (const r of n.reefs) assert.ok(Math.hypot(m.x - r.x, m.y - r.y) > r.r + 4);
    }
  }
});

test('Mille-Anneaux perd ses anneaux par la queue, et recule quand on l’éblouit', () => {
  const n = quiet({ night: 7 });
  n.spawnFoe('ver');
  const m = n.boss;
  Object.assign(m, { x: 0, y: -40, h: 0, t: 99 });
  run(n, 5);
  const { hp } = m;
  // Les anneaux gardent leur écart.
  for (let i = 1; i < hp; i++) {
    const [p, q] = [ringAt(m, i), ringAt(m, i + 1)];
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < RING_GAP + 0.1);
  }
  const events = run(n, 4, () => on(tailOf(m)));
  assert.ok(count(events, 'anneau') >= 1);
  assert.equal(count(events, 'fouit'), 1, 'touché, il s’enfonce');
  assert.equal(m.hp, hp - count(events, 'anneau'));

  const s = roll(n, { x: 20, y: 50, h: 0 });
  Object.assign(m, { state: 'gueule', t: 1.6, aim: { x: s.x, y: s.y }, shy: 0, dazzle: 0 });
  const back = run(n, 1, () => on(m));
  assert.equal(count(back, 'recule'), 1);
  assert.equal(count(back, 'gobe'), 0);
});

test('ses flancs écartent les navires, mais ne les emmènent pas au large', () => {
  const n = quiet({ night: 7 });
  n.spawnFoe('ver');
  Object.assign(n.boss, { x: 30, y: 60, h: 0, under: 0, trail: Array.from({ length: 200 }, (_, i) => ({ x: 30 - i * 0.5, y: 60 })) });
  const p = ringAt(n.boss, 1);
  const s = roll(n, { x: p.x + 1, y: p.y + 1 });
  BOSSES.ver.jostle(n, n.boss);
  assert.ok(Math.hypot(s.x - p.x, s.y - p.y) > 2);
  for (const o of n.boss.trail) o.x += n.hw + 60;
  const far = ringAt(n.boss, 1);
  Object.assign(s, { x: far.x + 1, y: far.y + 1 });
  assert.ok(far.x > n.hw + 3);
  BOSSES.ver.jostle(n, n.boss);
  assert.deepEqual([s.x, s.y], [far.x + 1, far.y + 1]);
});

test('sans lumière dans les yeux, il gobe ce qu’il visait', () => {
  const n = quiet({ night: 7 });
  n.spawnFoe('ver');
  const s = roll(n, { x: 20, y: 50, h: 0 });
  s.speed = 0;
  Object.assign(n.boss, { x: 6, y: 50, h: 0, state: 'gueule', t: 1, aim: { x: 20, y: 50 } });
  const events = run(n, 2);
  assert.equal(count(events, 'gobe'), 1);
  assert.equal(events.find((e) => e.type === 'perdu')?.cause, 'ver');
});

test('la Route de la soie ravive les sillons', () => {
  const life = (silk) => {
    const n = quiet();
    n.mods.silk = silk;
    const t = draw(n, { x: -30, y: 55 }, { x: 30, y: 55 });
    for (const p of t.pts) p.t = 0.3;
    const s = roll(n, { x: -28, y: 55, h: 0 });
    run(n, 2);
    return nearestPoint(n, s, 5)?.track.pts[4].t ?? 0;
  };
  assert.ok(life(1) > 0.6 && life(0) < 0.3);
});

test('les cartes du désert ne sortent que là', () => {
  const got = (sea) => new Set(Array.from({ length: 300 }, (_, seed) => offer(seed, 4, [], 4, MAX_LIVES, sea).map((u) => u.id)).flat());
  for (const id of ['soc', 'palmes']) {
    assert.ok(got('sable').has(id), id);
    assert.ok(!got('ciel').has(id), id);
  }
});

test('pas de plancton dans le sable, ni en partie, ni sur la carte', () => {
  for (let seed = 0; seed < 200; seed++) {
    assert.notEqual(nightPlan(seed, 5, 'sable').special, 'plancton');
    for (const s of chart(seed, SEA_IDS).stops) if (s.kind === 'grande' && SEAS[s.sea].dry) assert.notEqual(s.weather, 'plancton');
  }
});
