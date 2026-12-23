import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { nightPlan, weatherFor } from '../js/nights.js';
import { modsFrom } from '../js/upgrades.js';
import { LAST_NIGHT, SEA_IDS, WEATHER } from '../js/seas.js';
import { GLIMMER, TURNS, turnFor } from '../js/turns.js';
import { idle } from '../tools/bot.mjs';

const make = (seed, night, sea, owned = []) => new Night({ seed, night, sea, mods: modsFrom(owned), lives: 99, bounds: boundsFor(0.5) });
// Avance jusqu'à ce que `until` soit vrai, et renvoie les événements entendus.
function play(n, until, most = 400) {
  const heard = [];
  const input = idle();
  for (let i = 0; i < most / STEP && !until(n); i++) {
    n.step(STEP, input);
    heard.push(...n.takeEvents().map((e) => ({ ...e, time: n.time })));
  }
  return heard;
}
const turning = (sea, to) => {
  for (let seed = 1; seed < 400; seed++) if (nightPlan(seed, 4, sea).turn === to) return seed;
  throw new Error(`aucune nuit ne tourne vers ${to}`);
};

test('un temps qui tourne ne demande ni récif, ni glace, ni monstre de plus', () => {
  for (const sea of SEA_IDS) for (const id of TURNS[sea]) {
    const sky = WEATHER[id];
    assert.ok(sky, id);
    for (const key of ['foes', 'reefs', 'ice', 'bombs', 'tide', 'low', 'drift']) assert.equal(sky[key], undefined, `${id} : ${key}`);
  }
});

test('la moitié des nuits tournent, à partir de la quatrième, sauf les combats et les grandes nuits', () => {
  for (const sea of SEA_IDS) {
    let turned = 0;
    let could = 0;
    for (let seed = 1; seed <= 60; seed++) for (let night = 1; night <= 14; night++) {
      const plan = nightPlan(seed, night, sea);
      if (night < 4 || plan.boss || plan.special) {
        assert.equal(plan.turn, null);
        continue;
      }
      could++;
      if (!plan.turn) continue;
      turned++;
      assert.ok(TURNS[sea].includes(plan.turn));
      assert.notEqual(plan.turn, plan.weather);
      assert.notEqual(plan.turn, weatherFor(seed, night + 1, sea), 'pas deux fois de suite le même temps');
    }
    assert.ok(turned / could > 0.45 && turned / could < 0.65, `${sea} : ${turned}/${could}`);
  }
  assert.equal(turnFor(1, 3, 'cap', 'brume'), null);
  assert.equal(nightPlan(5, LAST_NIGHT, 'cap').turn, null);
  // Un temps imposé reste ce qu'il est.
  for (let seed = 1; seed < 30; seed++) for (const twist of [{ calm: true }, { weather: 'brume' }]) assert.equal(nightPlan(seed, 4, 'cap', twist).turn, null);
});

test('la brume se lève : annoncée d’abord, installée ensuite, sans à-coup', () => {
  const n = make(turning('cap', 'brume'), 4, 'cap');
  const start = n.spotMul;
  const heard = play(n, () => n.turn.act === 'fait');
  const [warned, came] = ['tourne', 'temps'].map((type) => heard.filter((e) => e.type === type));
  assert.equal(warned.length, 1);
  assert.equal(came.length, 1);
  assert.equal(warned[0].to, 'brume');
  assert.ok(came[0].time - warned[0].time > 5, 'on a le temps de lire');
  assert.ok(n.queue.length <= n.plan.ships / 2 && n.queue.length > 0, 'au milieu de la nuit');
  assert.ok(start >= 1);
  assert.ok(Math.abs(n.spotMul - 0.86) < 1e-9);
  assert.ok(Math.abs(n.memory - modsFrom([]).memory * 0.5) < 1e-9);
  assert.equal(n.plan.sky.mist, WEATHER.brume.mist);
});

test('la pleine lune montre les récifs peu à peu, et presse les navires suivants', () => {
  const seed = turning('cap', 'pleine');
  const n = make(seed, 4, 'cap');
  const { pace } = n;
  play(n, () => n.turn.act === 'change');
  assert.ok(n.glimmer < 0.1, 'pas d’un coup');
  play(n, () => n.turn.act === 'fait');
  assert.equal(n.glimmer, GLIMMER);
  assert.ok(n.pace > pace || WEATHER[n.plan.weather].pace);
  n.step(STEP, idle());
  assert.ok(n.reefs.every((r) => r.seen >= GLIMMER - 1e-9));
});

test('l’orage apporte ses éclairs, le courant sa dérive', () => {
  const storm = make(turning('cap', 'orage'), 4, 'cap');
  assert.equal(play(storm, () => storm.turn.act === 'change').filter((e) => e.type === 'foudre').length, 0, 'pas avant qu’il soit là');
  const heard = play(storm, () => storm.lightning > 0, 20);
  assert.equal(heard.filter((e) => e.type === 'foudre').length, 1);
  const flow = make(turning('cap', 'courant'), 4, 'cap');
  assert.equal(Math.hypot(flow.current.x, flow.current.y), 0);
  play(flow, () => flow.turn.act === 'fait');
  assert.ok(Math.abs(Math.hypot(flow.current.x, flow.current.y) - WEATHER.courant.push) < 1e-9);
});

test('une carte marine garde les récifs visibles, quel que soit le temps', () => {
  const n = make(turning('cap', 'brume'), 4, 'cap', ['carte']);
  assert.equal(n.memory, Infinity);
  play(n, () => n.turn.act === 'fait');
  assert.equal(n.memory, Infinity);
  assert.ok(n.reefs.every((r) => r.seen === 1));
});

test('une nuit qui rapporte plus continue de rapporter plus', () => {
  for (let seed = 1; seed < 400; seed++) {
    const plan = nightPlan(seed, 4, 'cap');
    if (plan.weather !== 'rousse' || !plan.turn) continue;
    const n = make(seed, 4, 'cap');
    const before = n.scoreMul;
    play(n, () => n.turn.act === 'fait');
    assert.equal(n.scoreMul, before);
    return;
  }
  assert.fail('aucune lune rousse ne tourne');
});
