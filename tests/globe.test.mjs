import test from 'node:test';
import assert from 'node:assert/strict';
import { BOWL, Snow, drift, relief } from '../js/flakes.js';
import { GUESSES, parcelOf, untilMorning } from '../js/parcel.js';
import { paceOf } from '../js/globe.js';
import { GLOBE_SOUNDS } from '../js/globesound.js';
import { island } from '../js/models.js';
import { SEA_IDS, gates } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { nudgeFor } from '../js/nudges.js';

const DOWN = [0, 1, 0];
const OVER = [0, -1, 0];
const run = (s, secs, up = DOWN, each) => {
  for (let i = 0; i < secs * 60; i++) {
    s.step(1 / 60, up);
    each?.(s);
  }
};
const heights = (s) => Array.from({ length: s.n }, (_, i) => s.p[i * 3 + 1]);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

test('la neige repose, se lève quand on secoue, puis retombe toute', () => {
  const s = new Snow(300, drift, 3);
  run(s, 2);
  assert.equal(s.afloat, 0);
  for (let i = 0; i < 60; i++) {
    s.stir(0.6);
    run(s, 1 / 60);
  }
  run(s, 1.5);
  assert.ok(s.afloat > 0.95, `en l'air : ${s.afloat}`);
  assert.ok(Math.max(...heights(s)) > 24, 'elle monte jusqu’en haut du verre');
  run(s, 30);
  assert.equal(s.afloat, 0);
});

test('un flocon ne sort jamais du verre et ne passe pas sous le sol', () => {
  const s = new Snow(200, drift, 9);
  const check = () => {
    for (let i = 0; i < s.n; i++) {
      const [x, y, z] = s.p.subarray(i * 3, i * 3 + 3);
      assert.ok(Math.hypot(x, y - BOWL.y, z) < BOWL.r - 0.5, `hors du verre : ${[x, y, z]}`);
      assert.ok(y >= drift(x, z) - 0.2, `sous la neige : ${[x, y, z]}`);
    }
  };
  s.stir(26, 1.5);
  run(s, 3, DOWN, check);
  run(s, 4, OVER, check);
  s.stir(26, -1.5);
  run(s, 3, [0.7, 0.7, 0], check);
});

test('à l’envers, elle s’amasse en haut du verre ; remise droite, elle tombe d’un coup', () => {
  const s = new Snow(400, drift, 5);
  run(s, 14, OVER);
  assert.ok(mean(heights(s)) > 24.5, `hauteur moyenne ${mean(heights(s))}`);
  assert.ok(s.rest.filter((r) => r === 2).length > 200, 'une calotte se forme');
  run(s, 1.5);
  assert.equal(s.rest.filter((r) => r === 2).length, 0);
  run(s, 25);
  assert.equal(s.afloat, 0);
  assert.ok(mean(heights(s)) < 2);
});

test('la neige tient sur les toits, pas sur les murs', () => {
  const roof = new Float32Array([-3, 8, -3, 3, 8, -3, 3, 8, 3, -3, 8, -3, 3, 8, 3, -3, 8, 3]);
  const wall = new Float32Array([10, 0, -3, 10, 12, -3, 10, 12, 3]);
  const at = relief([roof, wall]);
  assert.ok(Math.abs(at(0, 0) - 8) < 1e-6);
  assert.ok(Math.abs(at(10, 0) - drift(10, 0)) < 0.2);
  assert.ok(Number.isFinite(at(60, 60)));
  for (const sea of SEA_IDS) {
    const isle = relief([island(sea).getAttribute('position').array]);
    assert.ok(isle(0, 0) > 18, `${sea} : le toit de la tour`);
    // Tout tient sous le verre
    for (let x = -22; x <= 22; x += 2) for (let z = -22; z <= 22; z += 2) assert.ok(Number.isFinite(isle(x, z)));
  }
});

test('le paquet arrive la veille de Noël et s’ouvre le matin', () => {
  const data = complete({ totals: { runs: 3, saved: 12 } });
  const on = (day) => parcelOf(data, day);
  assert.deepEqual(['2026-12-17', '2026-12-20', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-31', '2027-01-02', '2027-01-03'].map(on), ['', '', '', 'ferme', 'pret', 'pret', 'pret', '']);
  data.totals.saved = 150;
  assert.equal(on('2027-06-10'), 'pret', 'hors saison, il finit par arriver');
  assert.equal(on('2026-12-20'), '', 'mais on ne gâche pas Noël');
  assert.equal(parcelOf(complete({}), '2026-12-25'), '', 'rien avant la première partie');
  gates.open = true;
  assert.equal(on('2026-12-24'), 'pret', 'Tout ouvrir ouvre aussi le paquet');
  gates.open = false;
  data.seen.boule = true;
  assert.equal(on('2026-12-24'), 'ouvert');
  assert.equal(merge(data, complete({}), complete({})).seen.boule, true);
});

test('l’accueil signale le paquet, une seule fois la veille', () => {
  const data = complete({ totals: { runs: 3, saved: 12 } });
  assert.equal(nudgeFor(data, '2026-12-24').do, 'boule');
  data.seen.paquet = '2026-12-24';
  assert.notEqual(nudgeFor(data, '2026-12-24').do, 'boule');
  assert.equal(nudgeFor(data, '2026-12-25').do, 'boule');
  data.seen.boule = true;
  assert.notEqual(nudgeFor(data, '2026-12-25').do, 'boule');
});

test('les indices sont courts et bien écrits, l’attente se lit', () => {
  assert.ok(GUESSES.length >= 6);
  for (const g of GUESSES) {
    assert.ok(g.length <= 72, g);
    assert.ok(!/['"]/.test(g), g);
  }
  assert.equal(untilMorning(new Date(2026, 11, 24, 14, 0, 0)), '10 h 00');
  assert.equal(untilMorning(new Date(2026, 11, 24, 21, 55, 0)), '2 h 05');
  assert.equal(untilMorning(new Date(2026, 11, 24, 23, 48, 0)), '12 min');
});

test('le ressort ralentit, puis s’arrête', () => {
  assert.equal(paceOf(60), 1);
  assert.equal(paceOf(0), 0);
  for (let t = 1; t < 60; t++) assert.ok(paceOf(t) >= paceOf(t - 1));
});

test('chaque bruit de la boule se joue', () => {
  const calls = [];
  const s = new Proxy({ sfx: 'sfx', music: 'music' }, { get: (o, k) => o[k] ?? ((...args) => calls.push([k, ...args])) });
  for (const [type, play] of Object.entries(GLOBE_SOUNDS)) for (const e of [{ m: 74 }, { m: 90, wait: 0.4, v: 0.3, k: 1, i: 3 }]) {
    const before = calls.length;
    play(s, 0, { type, ...e });
    assert.ok(calls.length > before, type);
  }
  for (const [name, ...args] of calls) for (const v of args) assert.ok(typeof v !== 'number' || Number.isFinite(v), `${name} : ${args}`);
});
