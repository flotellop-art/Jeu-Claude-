import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, boundsFor } from '../js/sim.js';
import { modsFrom } from '../js/upgrades.js';
import { makeBot } from '../tools/bot.mjs';
import { Reel, lasts, montage } from '../js/reel.js';
import { trialOf } from '../js/trials.js';
import { SEA_IDS } from '../js/seas.js';

// Une nuit menée par un robot, filmée comme dans la page : des pas inégaux et une attente au début.
function shootNight(options, skill = 0.8) {
  const full = { mods: modsFrom([], 'rosalie'), lives: 3, bounds: boundsFor(0.56), ...options };
  const reel = new Reel(full);
  const night = new Night(full);
  const bot = makeBot(skill, 3);
  const input = { x: 0, y: 40, held: true, flash: false, mate: { x: 0, y: -40, held: !!options.duo, flash: false } };
  for (let i = 0; i < 40; i++) {
    reel.shoot(1 / 60, input, true);
    night.moveBeam(1 / 60, input);
  }
  for (let i = 0; i < 60 * 260 && !night.over; i++) {
    const c = bot(night);
    Object.assign(input, { x: c.x, y: c.y, held: c.held, flash: !!c.flash });
    Object.assign(input.mate, { x: -c.x, y: c.y / 2 });
    const dt = i % 7 ? 1 / 60 : 1 / 47;
    reel.shoot(dt, input);
    night.step(dt, input);
    reel.note(night.takeEvents());
  }
  return { reel, night };
}
const state = (n) => JSON.stringify([n.time, n.score, n.saved, n.lost, n.lives, n.over, n.combo, n.ships.map((s) => [s.id, s.x, s.y, s.state]), n.foes.map((f) => [f.type, f.x, f.y])]);

test('la bobine rejoue exactement la même nuit, dans chaque mer', () => {
  for (const sea of SEA_IDS) {
    const { reel, night } = shootNight({ seed: 91, night: 4, sea, odd: 'dauphins', letter: true, noel: true });
    const again = reel.open();
    let time = 0;
    for (let i = 0; i < reel.n; i++) time += reel.play(again, i);
    assert.equal(state(again), state(night), sea);
    assert.ok(Math.abs(time - reel.time) < 1e-6);
  }
});

test('à deux, face à un maître ou pendant une épreuve aussi', () => {
  for (const options of [{ seed: 5, night: 3, duo: true }, { seed: 12, night: 7 }, { seed: 4, night: 4, sea: 'cap', trial: trialOf('huile') }]) {
    const { reel, night } = shootNight(options);
    const again = reel.open();
    for (let i = 0; i < reel.n; i++) reel.play(again, i);
    assert.equal(state(again), state(night));
  }
});

test('changer la partie après coup ne change pas la bobine', () => {
  const options = { seed: 3, night: 2, owned: ['lentille'] };
  const { reel } = shootNight(options);
  options.owned.push('meche');
  assert.deepEqual(reel.options.owned, ['lentille']);
});

test('le montage couvre toute la nuit, sans trou, en moins d’une minute', () => {
  for (const night of [1, 4, 7]) {
    const { reel } = shootNight({ seed: 21, night });
    const shots = montage(reel, (id) => (id ? 'La Bernique' : ''));
    assert.equal(shots[0].from, 0);
    assert.ok(Math.abs(shots.at(-1).to - reel.time) < 1e-9);
    for (let i = 1; i < shots.length; i++) assert.equal(shots[i].from, shots[i - 1].to);
    assert.ok(shots.every((s) => s.to > s.from && s.speed >= 1));
    const near = shots.filter((s) => s.mark);
    assert.ok(near.length >= 1 && near.length <= 5, `${near.length} moments`);
    assert.ok(near.every((s) => s.words && !s.words.includes("'")));
    const secs = lasts(shots);
    assert.ok(secs > 6 && secs < 45, `${secs} s pour ${reel.time} s de nuit`);
  }
});

test('une nuit vide se monte quand même', () => {
  const reel = new Reel({ seed: 1, night: 1, mods: modsFrom([], 'rosalie'), lives: 3, bounds: boundsFor(1) });
  assert.deepEqual(montage(reel), []);
  reel.shoot(0.5, { x: 0, y: 0, held: true, flash: false, mate: { x: 0, y: 0, held: false, flash: false } });
  assert.equal(montage(reel).length, 1);
});
