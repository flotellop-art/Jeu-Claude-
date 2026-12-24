import test from 'node:test';
import assert from 'node:assert/strict';
import { litOf, MONTH, moonName, moonSvg, nameOfNight, phaseAt, tonight } from '../js/moon.js';
import { Night, STEP } from '../js/sim.js';
import { boundsFor } from '../js/space.js';
import { modsFrom } from '../js/upgrades.js';
import { SEA_IDS, WEATHER } from '../js/seas.js';

// Des lunes observées, dont trois éclipses.
const SEEN = [
  ['2000-01-06T18:14Z', 0, 'Nouvelle lune'], ['2024-04-08T18:21Z', 0, 'Nouvelle lune'], ['2026-08-12T17:37Z', 0, 'Nouvelle lune'],
  ['2026-12-17T05:43Z', 0.25, 'Premier quartier'], ['2025-03-14T06:55Z', 0.5, 'Pleine lune'], ['2026-12-24T01:28Z', 0.5, 'Pleine lune'],
];

test('la lune du jeu est celle du ciel, à une heure près', () => {
  for (const [day, phase, name] of SEEN) {
    const now = phaseAt(Date.parse(day));
    const gap = ((now - phase + 1.5) % 1) - 0.5;
    assert.ok(Math.abs(gap) * MONTH * 24 < 1, `${day} : ${gap}`);
    assert.equal(moonName(now), name);
  }
});

test('un mois passe par tous ses noms, dans l’ordre', () => {
  const names = [];
  for (let i = 0; i < 1000; i++) if (moonName(i / 1000) !== names.at(-1)) names.push(moonName(i / 1000));
  assert.deepEqual(names, ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse', 'Pleine lune', 'Lune gibbeuse', 'Dernier quartier', 'Dernier croissant', 'Nouvelle lune']);
  assert.ok(litOf(0) < 0.001 && litOf(0.5) > 0.999 && Math.abs(litOf(0.25) - 0.5) < 1e-9);
});

test('on sait dans combien de soirs elle sera pleine', () => {
  assert.equal(tonight(new Date(2026, 11, 24, 7)).wait, 0);
  assert.equal(tonight(new Date(2026, 11, 24, 7)).full, true);
  const from = new Date(2027, 0, 8);
  const { wait } = tonight(from);
  assert.ok(wait > 11 && wait < 15);
  assert.ok(tonight(new Date(2027, 0, 8 + wait)).full);
  assert.ok(!tonight(new Date(2027, 0, 7 + wait)).full);
});

test('son dessin se remplit par la droite et se vide par la gauche', () => {
  // Le bord de l'ombre : sa largeur, puis le côté où il penche.
  const edge = (phase) => moonSvg(phase).match(/A([\d.]+) 10 0 0 ([01]) 12 2Z/).slice(1).map(Number);
  const limb = (phase) => Number(moonSvg(phase).match(/A10 10 0 0 ([01])/)[1]);
  assert.deepEqual([0.1, 0.4, 0.6, 0.9].map(limb), [1, 1, 0, 0]);
  assert.deepEqual([0.1, 0.4, 0.6, 0.9].map((p) => edge(p)[1]), [0, 1, 0, 1]);
  assert.equal(edge(0.25)[0], 0);
});

test('les nuits qui parlent d’une lune la veulent pleine', () => {
  for (const [id, w] of Object.entries(WEATHER)) if (/[Ll]unes?\b/.test(w.name)) assert.ok(w.full, id);
});

test('à la pleine lune, le poisson-lune passe dans toutes les mers', () => {
  const comes = (sea, moon) => {
    const n = new Night({ tale: 'lamparo', lamparo: { sea, king: false, junk: false, moon }, seed: 5, sea, night: 7, lives: 4, mods: modsFrom([]), flash: 1, bounds: boundsFor(0.5) });
    let seen = 0;
    while (n.time < 50) {
      n.step(STEP, { x: 200, y: 200, held: true, flash: false });
      for (const e of n.takeEvents()) if (e.type === 'banc' && e.id === 'lune') seen++;
    }
    return seen;
  };
  for (const sea of SEA_IDS) assert.equal(comes(sea, true) - comes(sea, false), 1, sea);
});

test('la lune garde son nom toute la nuit, le même que dans « Aujourd’hui »', () => {
  for (let d = 0; d < 60; d++) {
    const at = (h, min) => new Date(2026, 11, 1 + d, h, min);
    const name = moonName(tonight(at(18, 0)).phase);
    for (const [h, min] of [[18, 0], [23, 59], [24, 5], [31, 0]]) assert.equal(nameOfNight(at(h, min)), name, `${d} ${h}`);
  }
  assert.equal(nameOfNight(new Date(2026, 11, 24, 23, 58)), 'Pleine lune');
});
