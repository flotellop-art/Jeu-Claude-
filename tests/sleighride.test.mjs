import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP } from '../js/sim.js';
import { CALLS, LONG, WIDE } from '../js/helm.js';
import { GIFTS, HERD, HERD_IDS, RIDE_HULL, TEAM, logRide, rideStars } from '../js/sleighride.js';
import { makeHelm } from '../js/crossing.js';
import { captionOf } from '../js/captions.js';
import { along } from '../js/channel.js';
import { COATS, earned } from '../js/paint.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { UI } from '../js/ui.js';
import { modsFrom } from '../js/upgrades.js';
import { KEEPERS } from '../js/keepers.js';
import { makeHelmBot } from '../tools/bot.mjs';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ride = (helm = { sea: 'glace', ride: true }) => new Night({ seed: 7, night: 7, sea: 'glace', mods: { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS }, lives: RIDE_HULL, flash: CALLS, tale: 'barre', helm, maxLives: RIDE_HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
const still = { x: 0, y: 0, held: false };
// Pose le traîneau à `s` mètres du départ, sur la route.
function put(n, s, off = 0) {
  const p = along(n.helm.path, s, off);
  Object.assign(n.helm.ship, p);
  Object.assign(n.helm, { s, vx: 0, vy: 0, safe: 9 });
}

test('la route : quatorze chalets, six rennes à l’écart, et la place d’aller les chercher', () => {
  const n = ride();
  assert.equal(n.helm.buoys.length, 14);
  assert.equal(n.helm.herd.length, 6);
  assert.equal(n.helm.ship.type, 'traineau');
  assert.equal(n.lives, RIDE_HULL);
  assert.ok(n.reefs.length > 60, `${n.reefs.length} sapins`);
  for (const r of n.helm.herd) {
    assert.ok(Math.abs(r.x) < WIDE - 8, r.name);
    for (const f of n.reefs) assert.ok(dist(f, r) > f.r + 4, `${r.name} est dans un sapin`);
  }
});

test('la lumière part montrer un renne quand le traîneau arrive, et revient une fois qu’il est attelé', () => {
  const n = ride();
  const [r] = n.helm.herd;
  put(n, r.s - 60);
  n.step(STEP, still);
  assert.equal(r.called, false);
  put(n, r.s - 40);
  n.step(STEP, still);
  assert.equal(n.helm.light.mode, 'chasse');
  assert.equal(n.helm.light.prey, r);
  assert.ok(n.takeEvents().some((e) => e.type === 'sabots'));
  put(n, r.s, r.off - 3);
  const pace = n.helm.kit.pace;
  n.step(STEP, still);
  n.step(STEP, still);
  assert.deepEqual(n.helm.team, ['bernard']);
  assert.equal(n.helm.light.mode, 'guide');
  assert.ok(n.helm.kit.pace > pace, 'un renne de plus, et l’on file');
  assert.ok(n.helm.kit.nose && n.helm.kit.glow > 1);
  const [e] = n.takeEvents().filter((it) => it.type === 'attele');
  assert.deepEqual([e.name, e.i, e.all], ['Bernard', 1, 6]);
});

test('un renne dépassé rentre tout seul : il ne compte pas', () => {
  const n = ride();
  const [r] = n.helm.herd;
  put(n, r.s + 25, -r.off);
  n.step(STEP, still);
  n.step(STEP, still);
  assert.ok(r.lost && !r.got);
  assert.deepEqual(n.helm.team, []);
  put(n, r.s, r.off);
  n.step(STEP, still);
  assert.deepEqual(n.helm.team, [], 'il est déjà reparti');
});

test('Tempête court devant, et se lasse', () => {
  const n = ride();
  const r = n.helm.herd.find((it) => it.id === 'tempete');
  const from = r.s;
  put(n, r.s - 40);
  n.step(STEP, still);
  assert.equal(r.s, from, 'elle attend qu’on approche');
  put(n, r.s - 18);
  for (let i = 0; i < 60 * 3; i++) {
    put(n, r.s - 18, -r.off);
    n.step(STEP, still);
  }
  assert.ok(r.s > from + 20, 'elle court');
  for (let i = 0; i < 60 * 25 && !r.lost && !r.got; i++) {
    put(n, r.s - 18, -r.off);
    n.step(STEP, still);
  }
  assert.ok(r.lost);
});

test('un bon cocher ramène les six, et rate au plus un sapin', () => {
  const n = ride();
  const bot = makeHelmBot({ sight: 40, lag: 0.05, love: 3 });
  while (!n.over && n.time < 150) n.step(STEP, bot(n));
  assert.equal(n.over, 'aube');
  assert.deepEqual([...n.helm.team].sort(), [...HERD_IDS].sort());
  assert.ok(n.helm.hits < 2);
  assert.equal(rideStars(n), 3);
});

test('les étoiles : arriver, quatre rennes, puis les six et dix cadeaux', () => {
  const of = (team, lit, over = 'aube') => rideStars({ over, helm: { team: HERD_IDS.slice(0, team), lit } });
  assert.equal(of(0, 14), 1);
  assert.equal(of(TEAM, 0), 2);
  assert.equal(of(6, GIFTS - 1), 2);
  assert.equal(of(6, GIFTS), 3);
  assert.equal(of(6, 14, 'naufrage'), 0);
});

test('le carnet : les rennes s’ajoutent d’une course à l’autre, et d’un appareil à l’autre', () => {
  const book = complete({}).noel;
  const coat = COATS.find((c) => c.id === 'houppelande');
  assert.equal(logRide(book, { stars: 0, gifts: 9, team: ['bernard'], time: 40 }), false);
  assert.deepEqual(book, { stars: 0, gifts: 0, time: 0, herd: {} });
  logRide(book, { stars: 2, gifts: 8, team: HERD_IDS.slice(0, 4), time: 80.26 });
  assert.equal(earned(coat, { noel: book }), false);
  const other = complete({ noel: { stars: 1, gifts: 11, time: 92, herd: { flocon: 1, lucien: 1, inconnu: 1 } } });
  const { noel } = merge(complete({ noel: book }), other);
  assert.deepEqual([noel.stars, noel.gifts, noel.time], [2, 11, 80.3]);
  assert.ok(earned(coat, { noel }));
  assert.equal(earned(coat, { noel: { herd: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 } } }), false, 'seuls les six comptent');
});

test('la partie : son annonce, ses conseils, l’arrivée, et rien dans le carnet des traversées', () => {
  const data = complete({});
  const said = [];
  const shown = [];
  const ui = { hint: (t) => said.push(t), float: (t) => said.push(t), rideEnd: (it) => shown.push(it) };
  const app = { ui, world: { project: () => ({ x: 0, y: 0 }) }, news: [], calm: false, saved: () => data, today: () => '2026-12-24', open: (more, story) => (app.story = story), close() {}, rivals: { clear: () => (app.cleared = true) } };
  const crossing = makeHelm(app);
  crossing.actions.rennes();
  assert.equal(app.story.name, 'Les six rennes');
  assert.ok(app.cleared);
  assert.equal(app.run.helm.ride, true);
  const n = ride(app.run.helm);
  crossing.teach(n, true);
  assert.match(said.at(-1), /rênes/);
  assert.equal(crossing.react({ type: 'sabots', x: 0, y: 0 }, n), true);
  assert.ok(data.seen.rennes);
  crossing.react({ type: 'attele', x: 0, y: 0, name: 'Flocon', i: 2, all: 6 }, n);
  assert.match(said.at(-1), /cache-cache/);
  Object.assign(n, { over: 'aube' });
  Object.assign(n.helm, { lit: 11, clock: 70, team: [...HERD_IDS] });
  crossing.finish(n);
  assert.equal(shown[0].stars, 3);
  assert.equal(data.noel.stars, 3);
  assert.deepEqual(data.helm, {});
  const was = app.run;
  crossing.again(app.run.helm);
  assert.ok(app.run !== was && app.run.helm.ride, 'on recommence en traîneau');
});

test('les écrans : la carte en saison, et l’étable à l’arrivée', () => {
  const show = [];
  const fake = Object.assign(Object.create(UI.prototype), { show: (kind, html) => show.push(html), feats: () => '' });
  assert.match(fake.rideCard(complete({}).noel), /Prendre les rênes/);
  assert.match(fake.rideCard({ stars: 1, herd: { bernard: 1 } }), /1 renne ramené sur 6/);
  fake.rideEnd({ stars: 1, team: ['bernard'], gifts: 1, all: 14, time: 80, hits: 1, old: {}, feats: [], near: 0 });
  assert.equal(show[0].match(/class="dehors"/g).length, 5);
  assert.match(show[0], /cadeau livré/);
  for (const r of HERD) assert.ok(show[0].includes(r.name) && r.said.startsWith(r.name), r.name);
});

test('en traîneau, on ne lit pas « Bernique » dans les sons écrits', () => {
  for (const type of ['bouee', 'appel', 'quai', 'sabots', 'attele']) {
    const { text } = captionOf({ type }, ride());
    assert.ok(text.length <= 32 && !/Bernique|amarres|bouée/.test(text), text);
  }
});
