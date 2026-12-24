// « La traversée du jour » : la même route pour tous, une par date, son carnet, son fantôme et son message.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night } from '../js/sim.js';
import { BUOYS, CALLS, CROSSINGS, HULL, LONG, WIDE, helmStars } from '../js/helm.js';
import { SNAGS, isDay, logRoute, routeOf } from '../js/dayroute.js';
import { partOf } from '../js/haul.js';
import { makeHelm } from '../js/crossing.js';
import { HELM_SCREENS } from '../js/helmui.js';
import { HAUL_SCREENS } from '../js/haului.js';
import { raceIn, raceOf } from '../js/ghost.js';
import { readBook } from '../js/rivals.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { modsFrom } from '../js/upgrades.js';
import { routeText } from '../js/share.js';
import { dist } from '../js/space.js';
import { makeHelmBot } from '../tools/bot.mjs';

const days = (count, from = Date.UTC(2026, 11, 24)) => Array.from({ length: count }, (_, i) => new Date(from + i * 864e5).toISOString().slice(0, 10));
function sail(day) {
  const route = routeOf(day);
  return new Night({ seed: 7, night: 7, sea: route.sea, mods: { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS }, lives: HULL, flash: CALLS, tale: 'barre', helm: { sea: route.sea, route }, maxLives: HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
}

test('une date donne toujours la même route, et les neuf mers passent à tour de rôle', () => {
  const list = days(90).map(routeOf);
  assert.deepEqual(routeOf('2026-12-24'), list[0]);
  for (let i = 1; i < list.length; i++) assert.notEqual(list[i].sea, list[i - 1].sea, list[i].day);
  const seen = Object.fromEntries(SEA_IDS.map((id) => [id, list.filter((r) => r.sea === id).length]));
  assert.ok(Math.min(...Object.values(seen)) >= 8, JSON.stringify(seen));
  assert.equal(new Set(list.map((r) => r.snag)).size, SNAGS.length);
  assert.ok(new Set(list.map((r) => r.parts[0])).size > 8);
  for (const { snag, parts, sea } of list) {
    const it = SNAGS.find((s) => s.id === snag);
    assert.ok(partOf[parts[0]] && parts[0] !== it.against && sea !== it.not, `${snag} ${parts}`);
  }
});

test('la route du jour se dresse sans trou ni rocher au milieu, avec sa pièce et son souci', () => {
  for (const day of days(18)) {
    const n = sail(day);
    const { helm } = n;
    assert.equal(helm.all, BUOYS, day);
    assert.equal(helm.nails, 0);
    assert.ok(n.flash >= 1 && n.lives === n.maxLives && n.lives >= HULL, day);
    for (const r of n.reefs.filter((o) => o.wheel === undefined)) for (const p of helm.path.pts) assert.ok(dist(p, r) > r.r + 2, `${day} ${helm.sea}`);
  }
});

test('un bon barreur rentre au port', () => {
  for (const day of ['2026-12-24', '2026-12-25', '2026-12-28']) {
    const n = sail(day);
    const bot = makeHelmBot({ sight: 26, lag: 0.2, seed: 2 });
    while (!n.over && n.time < 200) n.step(1 / 30, bot(n, 1 / 30));
    assert.equal(n.over, 'aube', day);
  }
});

test('une date abîmée n’est pas une course', () => {
  for (const bad of ['2026-02-30', '2026-13-01', '1999-01-01', 'demain', '2026-1-1', '']) assert.ok(!isDay(bad), bad);
  assert.equal(raceOf('jour-2026-02-30'), undefined);
  assert.equal(raceOf('jour-'), undefined);
  const race = raceOf('jour-2027-01-01');
  assert.equal(race.name, 'La traversée du 1er janvier');
  assert.equal(race.sea, routeOf('2027-01-01').sea);
  assert.equal(raceIn(sail('2027-01-01')).id, race.id);
});

test('le carnet garde la meilleure course du jour et compte les jours', () => {
  const { route: book } = complete({});
  assert.equal(logRoute(book, '2026-12-24', { stars: 0, lit: 9, time: 60 }), false);
  assert.equal(book.days, 0);
  assert.equal(logRoute(book, '2026-12-24', { stars: 1, lit: 8, time: 80 }), true);
  assert.equal(logRoute(book, '2026-12-24', { stars: 2, lit: 11, time: 90 }), false);
  assert.deepEqual(book, { day: '2026-12-24', stars: 2, lit: 11, time: 80, days: 1 });
  logRoute(book, '2026-12-25', { stars: 1, lit: 6, time: 70 });
  assert.deepEqual(book, { day: '2026-12-25', stars: 1, lit: 6, time: 70, days: 2 });
  logRoute(book, '2026-12-24', { stars: 3, lit: 14, time: 50 }); // la montre a reculé
  assert.equal(book.stars, 1);
  // Deux appareils, le même jour ou non.
  const at = (route) => complete({ route });
  assert.deepEqual(merge(at(book), at({ day: '2026-12-25', stars: 2, lit: 10, time: 75, days: 1 })).route, { day: '2026-12-25', stars: 2, lit: 10, time: 70, days: 2 });
  assert.deepEqual(merge(at(book), at({ day: '2026-12-26', stars: 1, lit: 5, time: 75, days: 1 })).route, { day: '2026-12-26', stars: 1, lit: 5, time: 75, days: 2 });
});

function play(day, { today = day, rival = null } = {}) {
  const data = complete({});
  const shown = [];
  const ui = { helmEnd: (it) => shown.push(it), duelEnd: (it) => shown.push({ duel: it }) };
  const app = { ui, world: {}, news: [], calm: false, saved: () => data, today: () => today, open: (more, story) => (app.story = story), close() {}, rivals: { begin: (r) => (app.race = r) && rival, finish: () => (rival ? { duel: { rival } } : { send: true }) } };
  const crossing = makeHelm(app);
  crossing.race(raceOf(`jour-${day}`));
  const n = new Night({ seed: 7, night: 7, sea: app.run.sea, mods: { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS }, lives: HULL, flash: CALLS, tale: 'barre', helm: app.run.helm, maxLives: HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
  Object.assign(n, { over: 'aube' });
  n.helm.buoys.forEach((b, i) => (b.lit = i % 3 > 0));
  Object.assign(n.helm, { lit: 9, clock: 71.4 });
  crossing.finish(n);
  return { app, data, shown, crossing };
}
test('la partie du jour : son annonce, son résultat, et rien dans le carnet des traversées', () => {
  const { app, data, shown } = play('2026-12-24');
  assert.equal(app.race.id, 'jour-2026-12-24');
  assert.match(app.story.name, /24 décembre/);
  assert.ok(app.story.text.includes(CROSSINGS[app.run.sea].name));
  assert.deepEqual(app.world.rig, routeOf('2026-12-24').parts);
  assert.equal(shown[0].day, '2026-12-24');
  assert.ok(shown[0].stars > 0 && shown[0].send);
  assert.equal(data.route.lit, 9);
  assert.deepEqual(data.helm, {});
});
test('un défi d’hier se court, sans compter pour aujourd’hui', () => {
  const { data, shown } = play('2026-12-23', { today: '2026-12-24', rival: { who: 'Jo', value: 70 } });
  assert.equal(shown[0].duel.trial.id, 'jour-2026-12-23');
  assert.equal(data.route.day, '');
});

test('le message : la date, la mer, les étoiles et les quatorze bouées', () => {
  const trail = Array.from({ length: BUOYS }, (_, i) => i !== 3);
  const text = routeText({ day: '2026-12-24', sea: 'ciel', stars: 2, lit: 13, all: BUOYS, hits: 0, time: 77, trail });
  assert.match(text, /^Le Phare, traversée du 24 décembre\n/);
  assert.match(text, /13 bouées sur 14, 1:17, sans un choc\n★★☆\n🟡🟡🟡⚫🟡/u);
  assert.match(routeText({ day: '2026-12-24', sea: 'cap', stars: 0, lit: 1, all: BUOYS, hits: 3, time: 0, trail }), /1 bouée sur 14, puis plouf\n☆☆☆/);
});

test('l’écran : la route du jour, ce qu’on y a fait, et la fin', () => {
  let html = '';
  const ui = { ...HAUL_SCREENS, ...HELM_SCREENS, feats: () => '', show: (_, text) => (html = text) };
  const day = '2026-12-24';
  ui.crossings(complete({}), true, day);
  assert.match(html, /Prendre la route du jour/);
  assert.ok(html.includes(CROSSINGS[routeOf(day).sea].name));
  ui.crossings(complete({ route: { day, stars: 2, lit: 11, time: 77, days: 1 } }), true, day);
  assert.match(html, /Aujourd’hui : 11 bouées, 1:17/);
  ui.crossings(complete({ route: { day: '2026-12-23', stars: 2, lit: 11, time: 77, days: 1 } }), true, day);
  assert.doesNotMatch(html, /Aujourd’hui/);
  ui.helmEnd({ sea: 'ciel', day, stars: 2, lit: 11, hits: 0, time: 77, all: BUOYS, near: 0, feats: [], send: true });
  assert.match(html, /24 décembre/);
  assert.match(html, /data-do="jour-copier"/);
  assert.match(html, /data-arg="jour-2026-12-24">Défier/);
  assert.doesNotMatch(html, /Suivante/);
});

test('les fantômes du jour : une date fausse disparaît du carnet', () => {
  const ghost = { value: 60, stars: 2, at: [56, 56], path: 'AAAAAAAA', steps: [], off: [], falls: [] };
  const book = readBook({ own: { 'jour-2026-12-24': { ...ghost, id: 'jour-2026-12-24' }, 'jour-2026-12-99': { ...ghost, id: 'jour-2026-12-99' } } });
  assert.deepEqual(Object.keys(book.own), ['jour-2026-12-24']);
});
