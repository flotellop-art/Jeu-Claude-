import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, NightLog, hourAt } from '../js/nightlog.js';
import { showTime } from '../js/nightchart.js';
import { chartSize } from '../js/seachart.js';
import { Night, PORT, STEP, boundsFor } from '../js/sim.js';
import { SEA_IDS } from '../js/seas.js';
import { modsFrom } from '../js/upgrades.js';
import { makeBot } from '../tools/bot.mjs';

function watch({ sea = 'cap', night = 3, seed = 5, skill = 0, duo = false }) {
  const n = new Night({ seed, night, sea, mods: modsFrom([]), lives: 4, bounds: boundsFor(0.56), duo });
  const log = new NightLog(n);
  const bot = makeBot(skill, seed);
  const seen = { port: 0, perdu: 0 };
  let time = 0;
  for (; time < 400 && !n.over; time += STEP) {
    n.step(STEP, bot(n));
    const events = n.takeEvents();
    for (const e of events) if (seen[e.type] !== undefined) seen[e.type]++;
    log.step(n, STEP, events);
  }
  return { time, seen, past: log.close((id) => `Navire ${id}`) };
}

test('le journal compte les mêmes navires que la nuit, dans toutes les mers', () => {
  for (const sea of SEA_IDS) {
    const { seen, past } = watch({ sea });
    assert.equal(past.home, seen.port, sea);
    assert.ok(past.lost <= seen.perdu, sea); // un vaisseau fantôme éteint une lanterne sans être un naufrage
    assert.equal(past.beams.length, past.beats);
    assert.ok(past.ships.every((t) => t.name && t.pts.length > 1 && t.pts.every((p) => p.every(Number.isFinite))));
    assert.ok(past.ships.every((t) => t.from + t.pts.length <= past.beats + 3), 'une route ne dure pas plus que la nuit');
  }
});

test('une route finit au port, ou là où le navire s’est perdu', () => {
  const { past } = watch({ sea: 'feu', night: 5, skill: -1, seed: 2 });
  assert.ok(past.home && past.lost, 'cette nuit a des retours et des naufrages');
  for (const t of past.ships.filter((s) => s.end === 'port')) assert.deepEqual(t.pts.at(-1).slice(0, 2), [PORT.x, PORT.y - 2]);
  for (const t of past.ships.filter((s) => s.end === 'perdu')) assert.ok(t.cause);
});

test('un relevé tombe à intervalle régulier, une lumière par joueur', () => {
  const { time, past } = watch({ night: 1, duo: true });
  assert.ok(Math.abs(past.beats - time / BEAT) < 4, `${past.beats} relevés en ${time} s`);
  assert.ok(past.beams.every((b) => b.length === 4));
});

test('dans la Mer mécanique, la carte retient aussi l’angle de chaque roue', () => {
  const { past } = watch({ sea: 'meca' });
  assert.equal(past.wheels.length, past.beats);
  assert.ok(past.reefs.length && past.reefs.every((o) => Number.isFinite(past.wheels[0][o.wheel])));
  assert.ok(past.wheels.at(-1).some((a, i) => Math.abs(a - past.wheels[0][i]) > 1), 'elles ont tourné');
  assert.equal(watch({ sea: 'cap', night: 1 }).past.wheels.length, 0);
});

test('l’heure va de neuf heures du soir à six heures du matin', () => {
  assert.equal(hourAt(0), '21 h');
  assert.equal(hourAt(1 / 3), 'minuit');
  assert.equal(hourAt(1), '6 h');
  assert.equal(hourAt(0.5), '1 h 30');
  assert.equal(hourAt(7), '6 h');
});

test('la carte garde les proportions de la mer', () => {
  const tall = chartSize({ hw: 40, hh: 72 });
  const flat = chartSize({ hw: 72, hh: 41 });
  assert.ok(tall.h > tall.w && flat.w > flat.h);
  assert.ok(showTime({ beats: 10 }) >= 5 && showTime({ beats: 9999 }) <= 14);
});
