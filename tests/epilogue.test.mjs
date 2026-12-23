import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, ISLAND_R, boundsFor, MAX_LIVES } from '../js/sim.js';
import { BERTH_R, TALE, coilAt, napping, taleOpen } from '../js/epilogue.js';
import { KEEPERS } from '../js/keepers.js';
import { modsFrom } from '../js/upgrades.js';
import { SEAS, SEA_IDS, TALE_SEAS } from '../js/seas.js';
import { FEATS, Tracker } from '../js/feats.js';
import { complete } from '../js/save.js';
import { makeTaleBot } from '../tools/bot.mjs';

const ASPECTS = [0.42, 0.5, 0.75, 1, 1.6, 2.2];
const off = { x: 0, y: 0, held: false, flash: false };
const make = (aspect = 0.5, over = {}) => new Night({ seed: 24, night: 7, sea: 'cap', keeper: 'rosalie', mods: modsFrom([], KEEPERS.rosalie), lives: MAX_LIVES, tale: 'retour', bounds: boundsFor(aspect), ...over });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Joue jusqu'à la fin, ou jusqu'à ce que `until` soit vrai.
function play(n, input, { seconds = 420, until = () => false, watch = () => {} } = {}) {
  const events = [];
  for (let i = 0; i < seconds / STEP && !n.over && !until(n); i++) {
    n.step(STEP, input(n));
    events.push(...n.takeEvents());
    watch(n);
  }
  return events;
}
const said = (events) => events.filter((e) => e.type === 'conte').map((e) => e.key);

test('la nuit du retour ne s’ouvre qu’une fois les cinq maîtres vaincus', () => {
  const seas = Object.fromEntries(SEA_IDS.map((id) => [id, { won: 1 }]));
  assert.ok(taleOpen(seas));
  for (const id of TALE_SEAS) assert.ok(!taleOpen({ ...seas, [id]: { won: 0 } }), id);
  assert.ok(taleOpen({ ...seas, ciel: { won: 0 } }), 'la mer de nuages vient après la fin');
});

test('elle se joue jusqu’au bout sur tous les écrans, sans rien perdre', () => {
  for (const aspect of ASPECTS) {
    const n = make(aspect);
    const events = play(n, makeTaleBot());
    assert.equal(n.over, 'aube', `écran ${aspect}, acte ${n.tale.act}`);
    assert.ok(n.time < 300, `écran ${aspect} : ${n.time.toFixed(0)} s`);
    assert.equal(n.lives, MAX_LIVES);
    assert.equal(events.filter((e) => e.type === 'perdu').length, 0);
    assert.equal(n.tale.home, 4);
    assert.equal(n.tale.asleep, 4);
    assert.equal(n.tale.lit, 8);
    // Toute l'histoire est dite, dans l'ordre : la panne, le large, la main, la route, Corbin.
    const keys = said(events);
    for (const key of keys) assert.ok(TALE[key], key);
    const last = ['panne', 'large', 'route', 'corbin'].map((key) => keys.indexOf(key));
    assert.deepEqual(last, [...last].sort((a, b) => a - b));
    assert.ok(last[0] > 0);
  }
});

test('la route de Corbin évite l’île et passe devant ses veilleurs dans l’ordre', () => {
  for (const aspect of ASPECTS) {
    const n = make(aspect);
    const { path, vigil } = n;
    assert.ok(Math.abs(path[0].x) > n.hw || Math.abs(path[0].y) > n.hh, 'il part du large');
    assert.deepEqual(path.at(-1), { ...PORT });
    // Le port touche l'île : seule la fin du trajet s'en approche.
    for (const p of path.slice(0, -14)) assert.ok(Math.hypot(p.x, p.y) > ISLAND_R + 3, `écran ${aspect} : ${p.x.toFixed(0)}, ${p.y.toFixed(0)}`);
    for (let i = 1; i < vigil.length; i++) assert.ok(vigil[i].reach >= vigil[i - 1].reach, `écran ${aspect} : ${vigil[i].who} avant ${vigil[i - 1].who}`);
  }
});

test('chacun a sa place : dans l’écran, loin de l’île, sans se toucher', () => {
  for (const aspect of ASPECTS) {
    const { vigil, hw, hh } = make(aspect);
    vigil.forEach((f, i) => {
      const room = f.friend ? 4 : 2;
      assert.ok(Math.abs(f.x) < hw - room && Math.abs(f.y) < hh - room, `écran ${aspect} : ${f.who}`);
      assert.ok(Math.hypot(f.x, f.y) > ISLAND_R + (f.friend ? BERTH_R : 2), `écran ${aspect} : ${f.who} sur l’île`);
      for (const g of vigil.slice(i + 1)) assert.ok(dist(f, g) > (f.friend && g.friend ? BERTH_R * 2 : 8), `écran ${aspect} : ${f.who} et ${g.who} à ${dist(f, g).toFixed(1)}`);
    });
  }
});

test('un gardien qui ne fait rien ne perd rien : l’histoire l’attend', () => {
  const n = make();
  play(n, () => off, { seconds: 240 });
  assert.equal(n.over, null);
  assert.equal(n.lives, MAX_LIVES);
  // La lampe éteinte non plus ne presse personne.
  const m = make();
  play(m, makeTaleBot(), { until: (x) => x.tale.act === 'noir' });
  play(m, () => off, { seconds: 120 });
  assert.equal(m.tale.act, 'noir');
  assert.equal(m.tale.lit, 0);
  assert.equal(m.over, null);
  assert.ok(m.out > 0.99, 'la lampe est éteinte');
  assert.ok(m.tale.corbin.y < 0 && dist(m.tale.corbin, PORT) > 40, 'Corbin attend au large');
});

test('Corbin n’avance que si les veilleurs s’allument l’un après l’autre', () => {
  const n = make();
  const bot = makeTaleBot();
  play(n, bot, { until: (x) => x.tale.act === 'noir' && x.vigil.every((f) => f.ready) });
  const at = (f) => (f.friend ? n.friends.find((m) => m.type === f.who) : f.ship);
  const touch = (i) => play(n, () => ({ ...at(n.vigil[i]), held: true, flash: false }), { seconds: 0.5 });
  const wait = () => play(n, () => off, { seconds: 14 });
  wait();
  const start = n.tale.along;
  touch(2);
  wait();
  assert.ok(n.vigil[2].lit);
  assert.ok(Math.abs(n.tale.along - start) < 1, 'le troisième feu seul ne suffit pas');
  touch(0);
  wait();
  assert.ok(Math.abs(n.tale.along - Math.max(9, n.vigil[0].reach)) < 2);
  touch(1);
  wait();
  assert.ok(Math.abs(n.tale.along - n.vigil[2].reach) < 2, 'le deuxième ouvre aussi le chemin du troisième');
});

test('un maître suit la lumière, et tourne en rond quand on l’oublie', () => {
  const n = make();
  play(n, makeTaleBot(), { until: (x) => x.friends.some((m) => m.state === 'attend') });
  const m = n.friends[0];
  const from = dist(m, m.berth);
  play(n, () => off, { seconds: 20 });
  assert.equal(m.state, 'attend');
  assert.ok(Math.abs(m.x) < n.hw && Math.abs(m.y) < n.hh, 'il reste en vue');
  const calls = play(n, makeTaleBot(), { until: () => m.state === 'dort', seconds: 90 });
  assert.equal(m.state, 'dort');
  assert.ok(from > BERTH_R && dist(m, m.berth) < BERTH_R);
  assert.deepEqual(calls.filter((e) => ['couche', 'dodo'].includes(e.type)).map((e) => e.type), ['couche', 'dodo']);
});

test('les navires et les maîtres endormis ne se font pas de mal', () => {
  const n = make();
  play(n, makeTaleBot(), { until: (x) => x.friends.some((m) => m.state === 'dort') });
  const m = n.friends.find((x) => x.state === 'dort');
  const s = n.spawnShip('barque', { x: m.x + 9, y: m.y, h: Math.PI, with: { hull: 99, entered: true } });
  const events = play(n, () => off, { seconds: 6 });
  assert.equal(events.filter((e) => e.type === 'perdu').length, 0);
  assert.equal(s.state, 'sail');
  assert.ok(dist(s, m) > 4);
});

test('le Léviathan se couche en rond dans son cercle', () => {
  const c = { x: 10, y: -20, h: 1 };
  for (let k = 0; k <= 1; k += 0.05) assert.ok(dist(coilAt(c, k), c) <= BERTH_R);
  assert.ok(dist(coilAt(c, 1), c) < 2);
});

test('le lendemain, les maîtres dorment près du phare', () => {
  for (const wide of [false, true]) {
    for (const id of TALE_SEAS) {
      const list = napping(id, wide);
      assert.equal(list.length, SEAS[id].boss === 'tour' ? 0 : 1, id);
      for (const m of list) assert.ok(m.sleep === 1 && m.warm === 1 && Math.hypot(m.x, m.y) > ISLAND_R + 2, id);
    }
    const all = napping('tous', wide);
    assert.equal(all.length, 4);
    assert.equal(new Set(all.map((m) => m.id)).size, 4);
  }
});

test('la fin est gardée, et donne son exploit une seule fois', () => {
  assert.equal(complete({}).tale, 0);
  assert.equal(complete({ tale: 3 }).tale, 3);
  assert.equal(complete({ tale: 'x' }).tale, 0);
  assert.ok(FEATS.some((f) => f.id === 'retour'));
});
