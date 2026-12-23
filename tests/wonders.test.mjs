import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, boundsFor } from '../js/sim.js';
import { UPGRADES, WONDERS, modsFrom, offer, wonderOf, wonderReady } from '../js/upgrades.js';
import { SEA_IDS } from '../js/seas.js';
import { ICONS } from '../js/icons.js';
import { toward, wrap } from '../js/space.js';

// Une nuit vidée de ses navires, de ses monstres et de ses récifs, avec une merveille.
function calm(id, extra = {}) {
  const w = WONDERS.find((k) => k.id === id);
  const n = new Night({ seed: 3, night: 4, sea: w.seas?.[0] ?? 'cap', mods: modsFrom([...w.needs, id]), lives: 3, bounds: boundsFor(1), ...extra });
  n.queue.forEach((q) => (q.at = 999));
  [n.foeQueue, n.reefs, n.ice, n.pools, n.gates] = [[], [], [], [], []];
  [n.nextBomb, n.nextIce, n.nextLightning] = [999, 999, 999];
  n.current = { x: 0, y: 0 };
  return n;
}
const place = (n, type, at) => Object.assign(n.spawnShip(type), { entered: true, ...at });
const away = { x: 0, y: 0, held: false };
function run(n, secs, input = away) {
  const seen = [];
  for (let t = 0; t < secs && !n.over; t += STEP) {
    n.step(STEP, input);
    seen.push(...n.takeEvents());
  }
  return seen;
}

test('chaque amélioration a une seule moitié, jouable dans les mêmes mers', () => {
  const used = WONDERS.flatMap((w) => w.needs);
  assert.deepEqual([...used].sort(), UPGRADES.filter((u) => !u.heal).map((u) => u.id).sort());
  for (const w of WONDERS) {
    assert.ok(ICONS[w.icon], w.icon);
    for (const id of w.needs) assert.deepEqual(UPGRADES.find((u) => u.id === id).seas, w.seas, `${w.id} et ${id}`);
  }
});

test('la merveille prête est proposée une seule fois, sans chasser le secours', () => {
  const pair = ['lentille', 'meche'];
  for (let seed = 1; seed < 60; seed++) {
    const wonders = (owned, lives, sea = 'cap') => offer(seed, 3, owned, lives, 4, sea).filter((u) => u.wonder).map((u) => u.id);
    assert.deepEqual(wonders(['lentille'], 4), []);
    assert.deepEqual(wonders(pair, 4), ['saintjean']);
    assert.deepEqual(wonders([...pair, 'saintjean'], 4), []);
    const low = offer(seed, 3, pair, 1, 4);
    assert.ok(low.some((u) => u.heal) && low.some((u) => u.wonder));
    assert.equal(new Set(low.map((u) => u.id)).size, 3);
  }
  for (const sea of SEA_IDS) assert.equal(wonderReady(['sel', 'poele'], sea).length, sea === 'glace' ? 1 : 0);
  assert.equal(wonderOf('sel').id, 'courant');
});

test('le Vaillant ramène seul un navire qui filait vers le large', () => {
  const n = calm('vaillant');
  const s = place(n, 'cargo', { x: 34, y: -8, h: -0.4 });
  const seen = run(n, 40);
  assert.deepEqual(seen.filter((e) => ['appareille', 'remorque', 'port'].includes(e.type)).slice(0, 3).map((e) => e.type), ['appareille', 'remorque', 'port']);
  assert.equal(seen.find((e) => e.type === 'port').id, s.id);
});

test('le remorqueur lâche un navire saisi, et rentre', () => {
  const n = calm('vaillant');
  const s = place(n, 'barque', { x: 40, y: 10, h: 0 });
  while (n.tug.state !== 'tire') run(n, STEP);
  s.held = 99;
  run(n, STEP * 2);
  assert.equal(s.tow, false);
  assert.equal(n.tug.state, 'rentre');
});

test('la rose des vents brûle dans quatre directions', () => {
  const n = calm('rose');
  run(n, 2, { x: 0, y: 40, held: true });
  const lit = [[0, 40], [0, -40], [40, 0], [-40, 0], [28, 28]].map(([x, y]) => n.inLight({ x, y }));
  assert.deepEqual(lit, [true, true, true, true, false]);
});

test('un monstre chassé éclate et brûle ses voisins, de proche en proche', () => {
  const n = calm('saintjean');
  const foes = [30, 38, 46, 70].map((x) => Object.assign(n.spawnFoe('ombre'), { x: x - 40, y: 40, hp: 1, stun: 9 }));
  foes[0].hp = 0;
  const seen = run(n, 0.2);
  assert.equal(seen.filter((e) => e.type === 'embrase').length, 3);
  assert.deepEqual(foes.map((f) => f.dead), [true, true, true, false]);
});

test('un navire quitté du faisceau garde le cap du port quatre secondes', () => {
  const n = calm('berger');
  const s = place(n, 'barque', { x: 36, y: 30, h: 0 });
  run(n, 1.5, { x: 36, y: 30, held: true });
  run(n, 3);
  assert.ok(Math.abs(wrap(s.h - toward(s, PORT))) < 0.15);
  assert.ok(s.guide > 0);
  run(n, 2);
  assert.equal(s.guide, 0);
});

test('une bouée du chapelet brûle les monstres et réveille les navires', () => {
  const n = calm('chapelet');
  n.addReef(30, 30, 3).buoy = true;
  const f = Object.assign(n.spawnFoe('ombre'), { x: 30, y: 22, hp: 1, stun: 9 });
  const s = place(n, 'barque', { x: 30, y: 40, h: 1 });
  run(n, 1);
  assert.ok(f.hp < 0.8);
  assert.ok(s.alert > 0);
});

test('l’écho répète le pouvoir une seule fois', () => {
  const n = calm('echo', { flash: 1 });
  place(n, 'barque', { x: 40, y: 40, h: 0 });
  n.step(STEP, { ...away, flash: true });
  const seen = n.takeEvents().concat(run(n, 12));
  assert.deepEqual(seen.filter((e) => e.type === 'eclat').map((e) => !!e.echo), [false, true]);
  assert.ok(n.flash < 1);
});

test('dix arrivées de suite rallument une lanterne, puis rapportent une prime', () => {
  const n = calm('caisse', { combo: 9 });
  const enter = () => run(n, 1, (place(n, 'barque', { x: PORT.x, y: PORT.y + 5, h: -Math.PI / 2 }), away));
  assert.equal(enter().find((e) => e.type === 'caisse').points, undefined);
  assert.equal(n.lives, 4);
  n.combo = 19;
  assert.ok(enter().find((e) => e.type === 'caisse').points > 0);
  assert.equal(n.lives, 4);
});

test('courant chaud : la glace se brise sur la coque et le givre fond', () => {
  const n = calm('courant');
  const s = place(n, 'barque', { x: 30, y: 30, h: 0 });
  Object.assign(n.addIce({ x: 36, y: 30 }, 3, 0), { vx: 0, vy: 0 });
  const f = Object.assign(n.spawnFoe('givre'), { x: 30, y: 33 });
  run(n, 1.5);
  assert.equal(s.state, 'sail');
  assert.equal(s.frozen, 0);
  assert.equal(n.ice.length, 0);
  assert.ok(f.dead);
});

test('cage à foudre : la méduse recharge le pouvoir et le phare reste allumé', () => {
  const n = calm('cage', { flash: 0 });
  n.shock({ x: 30, y: 30 }, 11);
  assert.equal(n.beam.off, 0);
  assert.ok(n.flash > 0.3);
  n.pools.push({ id: 1, x: 40, y: 0, r: 12, spin: 1 });
  const s = place(n, 'barque', { x: 40, y: 0, h: 0 });
  run(n, 0.5);
  assert.equal(s.state, 'sail');
});

test('constellation : une étoile repêchée ramène tous les navires', () => {
  const n = calm('constellation');
  const ships = [place(n, 'barque', { x: 40, y: 20, h: 0 }), place(n, 'barque', { x: -40, y: 20, h: 3 })];
  n.stars.push({ id: 9, x: 0, y: -40, t: 9, held: 0 });
  run(n, 2.2, { x: 0, y: -40, held: true });
  assert.ok(ships.every((s) => s.guide > 3));
});
