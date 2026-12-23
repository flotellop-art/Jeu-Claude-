import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, ISLAND_R, boundsFor, MAX_LIVES } from '../js/sim.js';
import { modsFrom, offer, UPGRADES, BASE_MODS } from '../js/upgrades.js';
import { nightPlan, weatherFor, LAST_NIGHT } from '../js/nights.js';
import { FEATS, Tracker } from '../js/feats.js';
import { makeBot, idle, playNight } from '../tools/bot.mjs';

const make = (over = {}) => new Night({ seed: 1, night: 1, mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const off = { x: 0, y: 0, held: false, flash: false };
const quiet = (over) => {
  const n = make(over);
  // Un navire attend au large pour que la nuit ne se termine pas.
  n.queue = [{ at: 1e6, type: 'barque' }];
  n.plan.cap = 0;
  n.foeQueue = [];
  n.reefs = [];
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
const put = (n, type, x, y, h = 0) => Object.assign(n.spawnShip(type), { x, y, h, entered: true });

test('une même graine donne exactement la même nuit', () => {
  const a = playNight(make({ night: 4 }), makeBot(1, 9));
  const b = playNight(make({ night: 4 }), makeBot(1, 9));
  assert.deepEqual([a.score, a.time, a.saved, a.lost], [b.score, b.time, b.saved, b.lost]);
});

test('les récifs laissent libres l’île, le port et les bords', () => {
  for (let seed = 0; seed < 60; seed++) {
    for (const aspect of [0.56, 1, 1.75]) {
      const n = make({ seed, night: 6, bounds: boundsFor(aspect) });
      assert.ok(n.reefs.length >= 8, `trop peu de récifs : ${n.reefs.length}`);
      for (const r of n.reefs) {
        assert.ok(Math.hypot(r.x, r.y) - r.r > ISLAND_R + 8);
        assert.ok(Math.hypot(r.x - PORT.x, r.y - PORT.y) - r.r > 7);
      }
    }
  }
});

test('un navire dans le noir garde son cap et heurte le récif', () => {
  const n = quiet();
  n.addReef(30, -40, 3);
  put(n, 'barque', 0, -40, 0);
  const events = run(n, 8);
  assert.equal(n.lives, MAX_LIVES - 1);
  assert.ok(events.some((e) => e.type === 'perdu' && e.cause === 'recif'));
});

test('un navire éclairé évite le récif et suit la lumière', () => {
  const n = quiet();
  n.addReef(16, -40, 3);
  const s = put(n, 'barque', 0, -40, 0);
  run(n, 7, (k) => ({ x: s.x + 6, y: -40, held: true, flash: false }));
  assert.equal(n.lives, MAX_LIVES);
  assert.ok(s.x > 20, `x = ${s.x}`);
});

test('un navire guidé jusqu’au port rapporte des points et recharge l’éclat', () => {
  const n = quiet({ flash: 0 });
  put(n, 'barque', 0, 34, -Math.PI / 2);
  const events = run(n, 5);
  assert.equal(n.saved, 1);
  assert.equal(n.score, 100);
  assert.ok(Math.abs(n.flash - 0.2) < 1e-9);
  assert.ok(events.some((e) => e.type === 'port'));
});

test('une ombre coule un navire délaissé et brûle dans la lumière', () => {
  const lost = quiet();
  put(lost, 'cargo', -30, -50, 0);
  Object.assign(lost.spawnFoe('ombre'), { x: -34, y: -50 });
  const events = run(lost, 9);
  assert.ok(events.some((e) => e.type === 'perdu' && e.cause === 'ombre'));

  const safe = quiet();
  const foe = Object.assign(safe.spawnFoe('ombre'), { x: 20, y: -40 });
  run(safe, 3, () => ({ x: foe.x, y: foe.y, held: true, flash: false }));
  assert.equal(safe.foes.length, 0);
  assert.equal(safe.kills, 1);
});

test('le kraken retient un navire, la lumière le libère', () => {
  const n = quiet();
  const s = put(n, 'barque', 20, -40, 0);
  const k = n.spawnFoe('kraken');
  Object.assign(k, { x: 24, y: -40, t: 0.1 });
  run(n, 1.2);
  assert.equal(s.held, k.id);
  run(n, 3.4, () => ({ x: k.x, y: k.y, held: true, flash: false }));
  assert.equal(s.held, 0);
  assert.equal(s.state, 'sail');
});

test('le vaisseau fantôme éteint une lanterne s’il atteint le port, pas s’il est dissipé', () => {
  const n = quiet();
  Object.assign(n.spawnFoe('fantome'), { x: 0, y: 40 });
  run(n, 12);
  assert.equal(n.lives, MAX_LIVES - 1);
  const m = quiet();
  const g = Object.assign(m.spawnFoe('fantome'), { x: 10, y: 50 });
  run(m, 4, () => ({ x: g.x, y: g.y, held: true, flash: false }));
  assert.equal(m.lives, MAX_LIVES);
  assert.equal(m.kills, 1);
});

test('la charge du Léviathan sur un récif le blesse', () => {
  const n = quiet({ night: LAST_NIGHT });
  n.addReef(0, -50, 4);
  for (const x of [-30, 30]) for (const y of [-55, 55]) n.addReef(x, y, 3);
  const b = n.spawnFoe('leviathan');
  Object.assign(b, { x: -30, y: -50, h: 0, state: 'aim', t: 1.5 });
  // Récif à ébranler : celui du milieu, éclairé par le joueur.
  const events = run(n, 3.2, () => ({ x: 0, y: -50, held: true, flash: false }));
  assert.ok(events.some((e) => e.type === 'fracas'));
  assert.ok(b.hp <= b.maxHp - 2);
});

test('sans jouer, presque aucun navire n’arrive au port', () => {
  let saved = 0;
  let total = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const n = playNight(make({ seed, lives: 99 }), idle());
    saved += n.saved;
    total += n.saved + n.lost;
  }
  assert.ok(saved / total < 0.2, `${saved}/${total}`);
});

test('chaque nuit se termine, avec ou sans joueur', () => {
  for (let night = 1; night <= 14; night++) {
    for (const bot of [makeBot(0.6, night), idle()]) {
      const n = playNight(make({ seed: night * 3, night, lives: 60 }), bot, 600);
      assert.ok(n.over, `nuit ${night} sans fin`);
    }
  }
});

test('la météo ne se répète pas deux nuits de suite', () => {
  for (let seed = 0; seed < 200; seed++) {
    for (let n = 2; n < 16; n++) assert.notEqual(weatherFor(seed, n + 1), weatherFor(seed, n) === 'calme' ? 'rien' : weatherFor(seed, n));
  }
  assert.equal(nightPlan(3, LAST_NIGHT).boss, true);
});

test('les améliorations proposées sont distinctes et respectent leur maximum', () => {
  for (let seed = 0; seed < 200; seed++) {
    const owned = ['coque', 'carte', 'miroir', 'lentille', 'lentille', 'lentille'];
    const picks = offer(seed, 5, owned, 3, MAX_LIVES).map((u) => u.id);
    assert.equal(new Set(picks).size, 3);
    assert.ok(!picks.some((p) => ['coque', 'carte', 'miroir', 'lentille'].includes(p)));
    assert.ok(offer(seed, 5, owned, 1, MAX_LIVES).some((u) => u.heal));
    assert.ok(!offer(seed, 5, owned, MAX_LIVES, MAX_LIVES).some((u) => u.heal));
  }
});

test('un naufrage laisse un canot, et le ramener rend la lanterne', () => {
  const n = quiet();
  n.addReef(30, 34, 3);
  put(n, 'barque', 14, 34, 0);
  const wreck = run(n, 5);
  assert.ok(wreck.some((e) => e.type === 'canot'));
  assert.equal(n.lives, MAX_LIVES - 1);
  const raft = n.ships.find((s) => s.raft);
  const events = [];
  for (let i = 0; i < 140 && !events.some((e) => e.type === 'rescape'); i++) {
    events.push(...run(n, 0.1, () => {
      const a = Math.atan2(PORT.y + 4 - raft.y, PORT.x - raft.x);
      return { x: raft.x + Math.cos(a) * 6, y: raft.y + Math.sin(a) * 6, held: true, flash: false };
    }));
  }
  assert.ok(events.some((e) => e.type === 'rescape'));
  assert.equal(n.lives, MAX_LIVES);
});

test('chaque amélioration change un réglage', () => {
  for (const u of UPGRADES) if (!u.heal) assert.notDeepEqual(modsFrom([u.id]), BASE_MODS, u.id);
});

test('le carnet reconnaît les exploits d’une nuit', () => {
  const n = quiet({ night: 5, lives: 1 });
  const t = new Tracker(n);
  assert.deepEqual(t.see({ type: 'port' }), ['port']);
  n.combo = 15;
  assert.ok(t.see({ type: 'port' }).includes('serie15'));
  assert.deepEqual(t.see({ type: 'victoire' }), ['leviathan', 'lueur']);
  n.perfect = true;
  assert.deepEqual(t.see({ type: 'fin', result: 'aube' }), ['parfaite', 'sobre']);
  t.see({ type: 'eclat' });
  n.flashTime = 2.3;
  const moth = { type: 'brule', kind: 'phalene' };
  assert.deepEqual([t.see(moth), t.see(moth), t.see(moth)].flat(), ['phalenes']);
  assert.ok(!t.see({ type: 'fin', result: 'aube' }).includes('sobre'));
  assert.equal(new Set(FEATS.map((f) => f.id)).size, FEATS.length);
});

test('un navire détourné avant d’entrer revient vers la mer', () => {
  const n = quiet({ night: 1 });
  const s = n.spawnShip('barque');
  Object.assign(s, { x: n.hw + 5, y: 0, h: 0 });
  run(n, 30, () => ({ x: 0, y: 0, held: false }));
  assert.ok(Math.abs(s.x) < n.hw + 1, `x = ${s.x}`);
});
