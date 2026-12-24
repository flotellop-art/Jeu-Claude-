import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP } from '../js/sim.js';
import { SEA_IDS } from '../js/seas.js';
import { HEARD, LIVES, LUNG, PUFF, REST, SHOO, TOP_WATCHES, WATCH, airOf, gradesOf, halfOf, logWatch, reachOf, starsInFog, starsOfWatch } from '../js/foghorn.js';
import { FOG_SOUNDS, PITCH } from '../js/fogaudio.js';
import { FOG_SCREENS } from '../js/fogui.js';
import { SHIPS } from '../js/nights.js';
import { UNSAID, captionOf } from '../js/captions.js';
import { boundsFor, dist, wrap } from '../js/space.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { modsFrom } from '../js/upgrades.js';
import { makeHorn } from '../tools/fogbot.mjs';

const watch = (sea = 'cap', seed = 3, aspect = 0.5) => new Night({ tale: 'puree', fog: { sea }, seed, sea, night: 7, lives: LIVES, maxLives: LIVES, mods: modsFrom([]), flash: 1, bounds: boundsFor(aspect) });
const still = { x: 0, y: -30, held: false, flash: false, push: false };
function wait(n, secs, input = still) {
  const events = [];
  for (let t = 0; t < secs - 1e-6 && !n.over; t += STEP) {
    n.step(STEP, { ...input, flash: input.flash && t === 0 });
    events.push(...n.takeEvents());
  }
  return events;
}
// Une mer vide, avec un seul navire où l'on veut.
function alone(x, y, sea = 'cap') {
  const n = watch(sea);
  Object.assign(n, { queue: [], visits: [], reefs: [] });
  n.spawnShip('cargo', { x, y, h: Math.atan2(-y, -x) });
  const s = n.ships.at(-1);
  s.entered = true;
  return [n, s];
}
const sound = (n, a, secs) => {
  const at = { ...still, x: Math.cos(a) * 30, y: Math.sin(a) * 30 };
  return [...wait(n, secs, { ...at, push: true }), ...wait(n, 1.4, at)];
};
function play(n, skill) {
  const hand = makeHorn(skill, 5);
  const events = [];
  let last = [];
  while (!n.over) {
    n.step(STEP, hand(n, STEP, last));
    last = n.takeEvents();
    events.push(...last);
    assert.ok(n.ships.every((s) => Number.isFinite(s.x + s.y + s.h)), 'un navire est perdu pour de bon');
    assert.ok(n.horn.air >= -1e-9 && n.horn.air <= 1, `air : ${n.horn.air}`);
    assert.ok(n.time < WATCH + 10, 'le quart ne finit pas');
  }
  return events;
}

test('plus on gonfle, plus le son va loin, plus il est étroit et plus il coûte', () => {
  for (let p = 0; p < 1; p += 0.1) {
    assert.ok(reachOf(p + 0.1, 90) > reachOf(p, 90));
    assert.ok(halfOf(p + 0.1) < halfOf(p));
    assert.ok(airOf(p + 0.1) > airOf(p));
  }
  assert.equal(Math.round(reachOf(1, 90)), 90, 'un coup à fond traverse la mer');
  assert.ok(airOf(1) * 2 < 1, 'deux grands coups d’affilée');
});

test('le navire qui entend la corne répond, tient sa route, puis doute de nouveau', () => {
  const [n, s] = alone(50, 0);
  const events = sound(n, 0, 0.6);
  assert.equal(events.filter((e) => e.type === 'trompe').length, 1);
  assert.equal(events.find((e) => e.type === 'repond').id, s.id);
  assert.ok(s.guide > 0 && s.shown > 0);
  const h = s.h;
  wait(n, 2);
  assert.ok(Math.abs(wrap(s.h - h)) < 0.2, 'il garde le cap du port');
  const later = wait(n, HEARD + 8);
  assert.ok(later.some((e) => e.type === 'egare' || e.type === 'port'), 'il appelle encore, ou il est rentré');
});

test('la corne ne porte ni de côté, ni trop loin, et le son met du temps', () => {
  const [n, s] = alone(0, 60);
  assert.ok(!sound(n, 0, 0.6).some((e) => e.type === 'repond'), 'à côté du son');
  assert.ok(!sound(n, Math.PI / 2, 0.05).some((e) => e.type === 'repond'), 'un petit coup s’arrête avant');
  const [m] = alone(0, 60);
  wait(m, 1, { ...still, x: 0, y: 30, push: true });
  assert.ok(!wait(m, 0.4, { ...still, x: 0, y: 30 }).some((e) => e.type === 'repond'));
  assert.ok(wait(m, 1.4, { ...still, x: 0, y: 30 }).some((e) => e.type === 'repond'));
  assert.ok(s.state === 'sail');
});

test('la corne s’essouffle, et reprend son air', () => {
  const [n] = alone(300, 300);
  let blows = 0;
  let dry = 0;
  for (let i = 0; i < 8; i++) for (const e of [...wait(n, LUNG, { ...still, push: true }), ...wait(n, 0.05)]) {
    blows += e.type === 'trompe';
    dry += e.type === 'poumons';
  }
  assert.ok(blows < 8 && dry > 0, `${blows} coups, ${dry} fois sans air`);
  wait(n, 7);
  assert.equal(n.horn.air, 1);
  // Garder le doigt posé ne sonne qu'une fois.
  assert.equal(wait(n, 4, { ...still, push: true }).filter((e) => e.type === 'trompe').length, 0);
  assert.equal(wait(n, 0.1).filter((e) => e.type === 'trompe').length, 1);
});

test('la grande corne se fait entendre partout, une fois de temps en temps', () => {
  const [n] = alone(-50, -30);
  const events = wait(n, 2, { ...still, flash: true });
  assert.ok(events.some((e) => e.type === 'trompe' && e.all) && events.some((e) => e.type === 'repond'));
  assert.ok(wait(n, 1, { ...still, flash: true }).some((e) => e.type === 'refus'));
  wait(n, REST);
  assert.equal(n.flash, 1);
});

test('le butor charme les navires ; un petit coup l’excite, un grand le vexe', () => {
  const [n, s] = alone(60, 0);
  n.addReef(40, 0, 3);
  n.visits = [0];
  const events = wait(n, 4);
  assert.ok(events.some((e) => e.type === 'butor') && events.some((e) => e.type === 'butor-chant'));
  assert.equal(events.find((e) => e.type === 'charme').id, s.id);
  s.state = 'dock'; // seul avec l'oiseau
  sound(n, 0, 0.25);
  assert.equal(n.butor.state, 'chante');
  const { score } = n;
  assert.ok(sound(n, 0, LUNG * 0.9).some((e) => e.type === 'butor-vole'));
  assert.equal(n.score, score + SHOO);
  assert.equal(n.tale.shooed, 1);
  wait(n, 12);
  assert.equal(n.butor, null, 'il est parti');
});

test('sans corne on perd tout ; avec, on tient jusqu’au soleil, sur toutes les mers', () => {
  for (const sea of SEA_IDS) {
    const lost = watch(sea);
    wait(lost, WATCH + 10);
    assert.equal(lost.over, 'naufrage', `${sea} : la brume devait gagner`);
    const n = watch(sea, 11, sea === 'cap' ? 1.7 : 0.5);
    const events = play(n, 0.7);
    assert.equal(n.over, 'aube', `${sea} : ${n.saved} rentrés, ${n.lost} perdus`);
    assert.ok(n.saved >= 12, `${sea} : ${n.saved} rentrés`);
    assert.ok(starsOfWatch(n.score) >= 1, `${sea} : ${n.score}`);
    assert.ok(events.some((e) => e.type === 'eclaircie'));
    // Chaque événement a ses mots, sauf les plus menus.
    for (const e of events) if (!UNSAID.includes(e.type)) assert.ok(captionOf(e, n), `« ${e.type} » n’est pas écrit`);
  }
});

test('le même quart, joué pareil, donne la même chose', () => {
  const [a, b] = [watch('ys', 8), watch('ys', 8)];
  play(a, 0.5);
  play(b, 0.5);
  assert.deepEqual([a.score, a.saved, a.lost], [b.score, b.saved, b.lost]);
});

test('au soleil, ceux qui restent sont sauvés', () => {
  const [n] = alone(60, 20);
  n.tale.left = 0.01;
  const events = wait(n, 6);
  assert.equal(events.find((e) => e.type === 'eclaircie').count, 1);
  assert.equal(events.find((e) => e.type === 'eclaircie').points, 50);
  assert.equal(n.over, 'aube');
});

test('le record de chaque mer se garde, et se réunit d’un appareil à l’autre', () => {
  const brume = {};
  assert.equal(logWatch(brume, 'cap', { score: 3000, saved: 12 }), true);
  assert.equal(logWatch(brume, 'cap', { score: 2000, saved: 14 }), false);
  assert.deepEqual(brume.cap, { points: 3000, saved: 14, stars: 1 });
  assert.equal(starsInFog(brume), 1);
  assert.deepEqual(gradesOf().map(starsOfWatch), [1, 2, 3]);
  assert.equal(TOP_WATCHES, 27);
  const both = merge(complete({ brume }), complete({ brume: { cap: { points: 9000, saved: 20, stars: 3 }, ys: { points: 100, saved: 1, stars: 0 } } }));
  assert.deepEqual(both.brume, { cap: { points: 9000, saved: 20, stars: 3 }, ys: { points: 100, saved: 1, stars: 0 } });
  assert.deepEqual(complete({}).brume, {});
});

test('chaque navire a sa voix, et chaque son de la brume se joue', () => {
  for (const type of Object.keys(SHIPS)) if (type !== 'fantome' && type !== 'canot') assert.ok(PITCH[type] > 0, type);
  const calls = [];
  const s = new Proxy({ sfx: {} }, { get: (o, k) => o[k] ?? ((...args) => calls.push([k, ...args])) });
  for (const [type, play] of Object.entries(FOG_SOUNDS)) {
    const before = calls.length;
    play(s, 0, { type, kind: 'cargo', power: 0.8, all: type === 'trompe' });
    assert.ok(calls.length > before, type);
  }
  for (const [name, ...args] of calls) for (const v of args) assert.ok(typeof v !== 'number' || Number.isFinite(v), `${name} : ${args}`);
});

test('les écrans disent où l’on en est', () => {
  let html = '';
  const ui = { ...FOG_SCREENS, show: (_, h) => (html = h), feats: () => '' };
  ui.fogs(complete({ brume: { cap: { points: 6000, saved: 20, stars: 2 } } }));
  assert.match(html, /6.000 points/);
  assert.match(html, /2 étoiles sur 27/);
  ui.fogEnd({ stars: 1, points: 3000, saved: 1, lost: 0, shooed: 0, late: true, old: null, record: false, feats: [] });
  assert.match(html, /navire au port/);
  assert.match(html, /Deux étoiles à 6.000 points/);
  assert.match(html, /Pas une planche/);
  assert.equal(ui.fogTime({ act: 'brume', left: 61.2 }), '1:02');
  assert.ok(dist({ x: 0, y: 0 }, { x: 3, y: 4 }) === 5 && PUFF > 0);
});
