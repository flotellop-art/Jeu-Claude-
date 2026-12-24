// « Le tour » : une mer dessinée à l'atelier, faite à la barre. La route, les récifs qui s'écartent, les ennuis du plan, et le livre des tours.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night } from '../js/sim.js';
import { BUOYS, CALLS, HULL, PAIR_HULL, helmStars } from '../js/helm.js';
import { FIELD, GROW, joinLaps, lapOf, lapSky, logLap, signOf } from '../js/lap.js';
import { along } from '../js/channel.js';
import { SCENES } from '../js/passages.js';
import { MODELS, SQUARE, blankPlan, drawLots, foesFor, readPlan, skiesFor } from '../js/plans.js';
import { edgeAt } from '../js/trials.js';
import { makeHelm } from '../js/crossing.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS, WEATHER } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { dist } from '../js/space.js';
import { makeRng } from '../js/rng.js';
import { modsFrom } from '../js/upgrades.js';
import { makeHelmBot, makePairBot } from '../tools/bot.mjs';

const DT = 1 / 60;
function sail(lap, pair = false) {
  const mods = { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS };
  const hull = pair ? PAIR_HULL : HULL;
  return new Night({ seed: 7, night: 7, sea: lap.sea, mods, lives: hull, flash: CALLS, tale: 'barre', helm: { sea: lap.sea, lap, pair }, maxLives: hull, bounds: { w: FIELD * 2, h: FIELD * 2 } });
}
function play(n, bot, most = 200) {
  const seen = [];
  while (!n.over && n.time < most) {
    n.step(DT, bot(n, DT));
    seen.push(...n.takeEvents());
  }
  return seen;
}
const rand = makeRng(2024);
const lots = SEA_IDS.flatMap((sea) => [drawLots(sea, SQUARE, rand), drawLots(sea, SQUARE, rand)]);
const PLANS = [...MODELS, ...lots, blankPlan('cap', rand)];
const solid = (o) => ['recif', 'balise', 'toit', 'iceberg', 'cloche'].includes(o.kind);
const near = (path, o) => Math.min(...path.pts.map((p) => dist(p, o)));

test('chaque mer dessinée a sa route : du large au port, libre d’un bout à l’autre', () => {
  for (const plan of PLANS) {
    const { path, things, buoys } = lapOf(plan);
    const name = `${plan.name}, ${plan.sea}`;
    assert.ok(path.length > 420 && path.length < 900, `${name} : ${path.length}`);
    assert.ok(Math.hypot(path.pts[0].x, path.pts[0].y) > 85, `${name} : on part du large`);
    const end = path.pts.at(-1);
    assert.ok(Math.abs(end.x) < 1 && end.y < 24, `${name} : on finit au port`);
    for (const o of things.filter(solid)) assert.ok(near(path, o) - o.r > 5.2, `${name} : ${o.kind} à ${(near(path, o) - o.r).toFixed(1)}`);
    for (const p of path.pts) assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < FIELD, `${name} : hors de la mer`);
    for (const p of path.pts) if (p.s < path.length - 45) assert.ok(Math.hypot(p.x, p.y) > 36, `${name} : trop près de l’île`);
    // Jamais un virage que la Bernique ne saurait prendre.
    for (let s = 12; s < path.length - 12; s += 6) {
      const turn = Math.abs(Math.atan2(Math.sin(along(path, s + 6).h - along(path, s - 6).h), Math.cos(along(path, s + 6).h - along(path, s - 6).h)));
      assert.ok(turn < 1.25, `${name} : un coude de ${turn.toFixed(2)} à ${s} m`);
    }
    assert.equal(buoys.length, BUOYS);
    for (const b of buoys) assert.ok(things.filter(solid).every((o) => dist(o, b) > o.r + 3), `${name} : bouée ${b.id} contre un récif`);
  }
});

test('elle entre par l’arrivée du plan, et le même plan donne le même tour', () => {
  for (const deg of [0, 60, 90, 135, 200, 270, 330]) {
    const plan = readPlan({ sea: 'cap', seed: 5, name: 'Essai', pieces: [['arrivee', deg, 100, 0], ['recif', 200, 50, 1]] });
    const [from] = lapOf(plan).path.pts;
    const edge = edgeAt({ hw: FIELD, hh: FIELD }, deg, -9);
    assert.ok(Math.abs(Math.atan2(from.x * edge.y - from.y * edge.x, from.x * edge.x + from.y * edge.y)) < 0.01, `arrivée à ${deg}`);
  }
  for (const plan of MODELS) assert.deepEqual(lapOf(plan), lapOf(readPlan(JSON.parse(JSON.stringify(plan)))));
});

test('un anneau fermé s’ouvre juste assez pour passer', () => {
  const ring = Array.from({ length: 24 }, (_, i) => ['recif', i * 15, 45, 2]);
  const plan = readPlan({ sea: 'cap', seed: 9, name: 'La clôture', pieces: ring });
  const { path, things } = lapOf(plan);
  for (const o of things) assert.ok(near(path, o) - o.r > 5.2);
  const n = sail(plan);
  play(n, makeHelmBot({ sight: 40, seed: 3 }));
  assert.equal(n.over, 'aube');
});

test('un robot fait le tour de toutes les mers toutes prêtes, seul ou à quatre mains', () => {
  for (const plan of MODELS) {
    const n = sail(plan);
    play(n, makeHelmBot({ sight: 40, seed: 1 }));
    assert.equal(n.over, 'aube', plan.name);
    assert.ok(n.helm.lit >= 8 && helmStars(n) > 0, `${plan.name} : ${n.helm.lit} bouées`);
    assert.ok(n.helm.clock > 45 && n.helm.clock < 110, `${plan.name} : ${n.helm.clock}`);
    assert.ok(n.helm.trail.length > 100, 'le sillage est relevé pour la carte');
  }
  const both = sail(MODELS[0], true);
  play(both, makePairBot({ sight: 26, seed: 2 }));
  assert.equal(both.over, 'aube');
});

test('tous les monstres et tous les ciels d’une mer peuvent s’y inviter', () => {
  for (const sea of SEA_IDS) {
    for (const id of foesFor(sea)) {
      const plan = readPlan({ sea, seed: 3, name: 'Essai', foes: { [id]: 2 }, pieces: [['recif', 200, 50, 1], ['recif', 20, 60, 0]] });
      const { scenes } = lapOf(plan).spec;
      assert.ok(scenes.length > 0 && scenes.every((s) => SCENES[s.kind] && s.at > 0 && s.at < 0.9), `${sea} : ${id}`);
      const n = sail(plan);
      const bot = makeHelmBot({ seed: 1 });
      while (!n.over && n.time < 34) n.step(DT, bot(n, DT));
      assert.ok(Number.isFinite(n.helm.ship.x), `${sea} : ${id}`);
    }
    for (const sky of skiesFor(sea)) {
      const look = lapSky({ sky }, 0.95);
      assert.equal(look.spot, 1, 'la lumière garde sa taille');
      assert.equal(!!look.clear, !!WEATHER[sky].clear);
      assert.ok(look.mist <= 0.32, `${sky} : on doit y voir du pont`);
    }
  }
});

test('le port ne compte qu’au bout du tour', () => {
  const n = sail(MODELS[0]);
  Object.assign(n.helm.ship, { x: 0, y: 34, h: -Math.PI / 2, v: 10 });
  Object.assign(n.helm, { vx: 0, vy: -10, scenes: [] });
  for (let t = 0; t < 2; t += DT) n.step(DT, { x: 0, y: 0, held: true, flash: false });
  assert.equal(n.helm.act, 'mer');
  assert.ok(n.helm.ship.y > 12, 'l’île arrête la coque');
});

test('une porte d’étoiles lance, une cloche chasse ce qui rôde', () => {
  const at = (kind) => {
    const n = sail(MODELS.find((p) => p.pieces.some(([k]) => k === kind)));
    n.helm.scenes = [];
    n.helm.meets = [];
    return n;
  };
  const gates = at('porte');
  assert.equal(gates.gates.length, 4);
  const [g] = gates.gates;
  Object.assign(gates.helm.ship, { x: g.x, y: g.y });
  gates.step(DT, { x: 0, y: 0, held: true, flash: false });
  assert.ok(gates.takeEvents().some((e) => e.type === 'porte' && e.to) && gates.helm.gust > 3);
  const bells = at('cloche');
  const [b] = bells.bells;
  Object.assign(bells.helm.ship, { x: b.x + 5, y: b.y });
  bells.spawnFoe('ombre', { x: b.x + 25, y: b.y, h: 0, hp: 1, r: 2.6, hunts: true });
  for (let i = 0; i < 3; i++) bells.step(DT, { x: 0, y: 0, held: true, flash: false });
  assert.ok(bells.takeEvents().some((e) => e.type === 'cloche'));
  assert.equal(bells.foes.length, 0);
});

test('le livre des tours : une mer retouchée en est une autre', () => {
  const plan = readPlan(MODELS[0]);
  assert.equal(signOf(plan), signOf({ ...plan, name: 'Autre nom', stars: 3 }));
  assert.notEqual(signOf(plan), signOf({ ...plan, pieces: plan.pieces.slice(1) }));
  const book = {};
  assert.equal(logLap(book, plan, { stars: 0, lit: 9, time: 0 }), false);
  assert.deepEqual(book, {});
  assert.equal(logLap(book, plan, { stars: 2, lit: 11, time: 71.26 }), true);
  assert.equal(logLap(book, plan, { stars: 1, lit: 12, time: 80 }), false);
  assert.deepEqual(book[signOf(plan)], { stars: 2, lit: 12, time: 71.3 });
  for (let i = 0; i < 60; i++) logLap(book, { ...plan, seed: 100 + i }, { stars: 1, lit: 3, time: 60 });
  assert.equal(Object.keys(book).length, 40);
  assert.ok(!book[signOf(plan)], 'la plus ancienne laisse sa place');
  // Deux appareils : le meilleur de chacun.
  const [a, b] = [{ x: { stars: 1, lit: 12, time: 60 } }, { x: { stars: 3, lit: 9, time: 75 }, y: { stars: 1, lit: 1, time: 90 } }];
  assert.deepEqual(joinLaps(a, b), { x: { stars: 3, lit: 12, time: 60 }, y: b.y });
  assert.deepEqual(merge(complete({ laps: a, at: 2 }), complete({ laps: b, at: 1 }), complete({})).laps.x, { stars: 3, lit: 12, time: 60 });
});

test('la barre part sur le plan, et rend compte à l’atelier', () => {
  const data = complete({});
  const told = [];
  const app = { rivals: { clear() {} }, world: {}, news: [], saved: () => data, open: (more, story) => (app.more = { ...more, story }), close: (home) => (app.home = home), rounded: (r) => told.push(r), ui: {} };
  const { round, again, finish } = makeHelm(app);
  round(MODELS[2]);
  assert.equal(app.run.sea, MODELS[2].sea);
  assert.equal(app.run.helm.lap, MODELS[2]);
  assert.deepEqual(app.more.bounds, { w: FIELD * 2, h: FIELD * 2 });
  assert.equal(app.more.story.name, MODELS[2].name);
  const n = sail(MODELS[2]);
  play(n, makeHelmBot({ sight: 40, seed: 1 }));
  finish(n);
  assert.equal(app.home, true);
  assert.equal(told[0].all, BUOYS);
  assert.ok(told[0].stars > 0 && told[0].time > 40 && told[0].trail.length > 100);
  assert.deepEqual(data.helm, {}, 'le livre des traversées n’y gagne rien');
  again(app.run.helm);
  assert.equal(app.run.helm.lap, MODELS[2]);
  assert.equal(GROW, 2);
});
