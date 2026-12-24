import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP } from '../js/sim.js';
import { SEA_IDS } from '../js/seas.js';
import { FISH, FISH_IDS, WAY_WORDS, fishOf, fishesOf, kingReady, pointsOf } from '../js/fishbook.js';
import { RELOAD, TIDE, gradesOf, logCatch, netted, starsOfFishing, starsOfTide, worth } from '../js/lamparo.js';
import { fishSvg } from '../js/fishart.js';
import { fishModel, sealModel } from '../js/fishmodels.js';
import { LAMPARO_SOUNDS } from '../js/lamparoaudio.js';
import { UNSAID, captionOf } from '../js/captions.js';
import { boundsFor, dist } from '../js/space.js';
import { complete } from '../js/save.js';
import { modsFrom } from '../js/upgrades.js';
import { merge } from '../js/merge.js';
import { makeFisher } from '../tools/lamparobot.mjs';

const tide = (sea, seed = 3, more = {}, aspect = 0.5) => new Night({ tale: 'lamparo', lamparo: { sea, king: false, junk: false, ...more }, seed, sea, night: 7, lives: 4, mods: modsFrom([]), flash: 1, bounds: boundsFor(aspect) });
const dark = { x: 200, y: 200, held: true };
// Pose la lumière à un endroit et laisse passer `secs` secondes.
function wait(n, secs, at = null) {
  const events = [];
  for (let t = 0; t < secs && !n.over; t += STEP) {
    if (at) Object.assign(n.beam, { x: at.x, y: at.y });
    n.step(STEP, at ? { x: at.x, y: at.y, held: true, flash: false } : { ...dark, flash: false });
    events.push(...n.takeEvents());
  }
  return events;
}
function play(n, skill = 0.6) {
  const fisher = makeFisher(skill, 4);
  const events = [];
  while (!n.over) {
    n.step(STEP, fisher(n));
    events.push(...n.takeEvents());
    assert.ok(n.fish.every((f) => Number.isFinite(f.x + f.y + f.h + f.v)));
    assert.ok(n.time < TIDE + 12, 'la marée ne finit pas');
  }
  return events;
}

test('l’album : cinq poissons et une trouvaille par mer, tous nommés, tous dessinés', () => {
  assert.equal(FISH.length, 54);
  assert.equal(new Set(FISH_IDS).size, 54);
  assert.equal(new Set(FISH.map((f) => f.name)).size, 54);
  for (const sea of SEA_IDS) assert.deepEqual(fishesOf(sea).map((f) => f.kind).sort(), ['banc', 'banc', 'banc', 'rare', 'roi', 'truc'], sea);
  for (const f of FISH) {
    assert.ok(WAY_WORDS[f.way] && f.cm > 0 && pointsOf(f) > 0, f.id);
    for (const text of [f.name, f.words]) assert.doesNotMatch(text, /['"]|^\s|\s$/, text);
    assert.match(f.words, /[.!?]$/);
    const svg = fishSvg(f.id);
    assert.doesNotMatch(svg, /undefined|NaN/, f.id);
    assert.equal((svg.match(/<svg/g) ?? []).length, 1);
    const { position } = fishModel(f.look).attributes;
    assert.ok(position.count > 20 && position.array.every(Number.isFinite), f.id);
  }
  assert.ok(sealModel('#6b7d8f').attributes.position.count > 100);
});

test('la lumière commande : le banc la suit, le farouche la fuit', () => {
  const n = tide('cap');
  wait(n, 3);
  const shoal = n.fish.filter((f) => f.sp.id === 'sardine');
  assert.ok(shoal.length >= 10);
  const middle = (list) => ({ x: list.reduce((s, f) => s + f.x, 0) / list.length, y: list.reduce((s, f) => s + f.y, 0) / list.length });
  const at = middle(shoal);
  const said = wait(n, 1.5, at);
  assert.ok(shoal.every((f) => f.hooked));
  assert.equal(said.filter((e) => e.type === 'croise' && e.id === 'sardine').length, 1);
  // On traverse la mer sans se presser : ils viennent avec nous.
  const to = { x: at.x > 0 ? at.x - 18 : at.x + 18, y: at.y };
  for (let k = 0; k < 1; k += STEP / 2.4) wait(n, STEP, { x: at.x + (to.x - at.x) * k, y: at.y });
  wait(n, 1, to);
  assert.ok(dist(middle(shoal), to) < n.beam.R, 'le banc est resté derrière');

  const bar = { ...shoal[0], id: 9001, sp: fishOf('bar'), x: to.x + 4, y: to.y, shoal: { ...shoal[0].shoal, head: null } };
  n.fish.push(bar);
  wait(n, 1.2, to);
  assert.ok(dist(bar, to) > n.beam.R, 'le bar aurait dû filer');
});

test('le filet : il se hisse, se vide et redescend ; plus il est plein, plus chacun rapporte', () => {
  assert.equal(worth(1), 1);
  assert.ok(worth(10) > worth(5) && worth(60) === 3);
  const n = tide('cap');
  wait(n, 1);
  assert.equal(n.carrelet.act, 'bas');
  n.fish.slice(0, 8).forEach((f, i) => Object.assign(f, { x: n.carrelet.x + (i % 4) - 2, y: n.carrelet.y + (i > 3 ? 2 : -2) }));
  assert.equal(netted(n).length, 8);
  n.step(STEP, { ...n.carrelet, held: true, flash: true });
  assert.equal(n.carrelet.act, 'monte');
  assert.ok(n.flash < 1);
  const said = wait(n, 1, n.carrelet);
  const [catched] = said.filter((e) => e.type === 'filet');
  assert.equal(catched.count, 8);
  assert.equal(n.count, 8);
  assert.equal(n.score, catched.points);
  assert.equal(n.basket.sardine.n, 8);
  assert.ok(n.score > 8 * 10, 'huit d’un coup valent plus que huit fois un');
  // Pendant qu'il est en l'air, le bouton attend.
  n.step(STEP, { ...n.carrelet, held: true, flash: true });
  wait(n, RELOAD, n.carrelet);
  assert.equal(n.carrelet.act, 'bas');
  assert.equal(n.flash, 1);
});

test('le phoque : la lumière le chasse, l’ombre le nourrit', () => {
  const n = tide('cap');
  while (!n.seals.length) wait(n, 0.2);
  const [seal] = n.seals;
  for (let i = 0; i < 120 && seal.state === 'chasse'; i++) wait(n, STEP, seal);
  assert.equal(seal.state, 'vexe');
  assert.equal(n.score, 50);
  const m = tide('cap');
  const eaten = wait(m, 60).filter((e) => e.type === 'gloup');
  assert.ok(eaten.length > 2);
  assert.equal(m.score, 0);
});

test('dans chaque mer, une marée dure cent secondes, se finit à l’aube et remplit le filet', () => {
  for (const sea of SEA_IDS) {
    const n = tide(sea, 11, {}, sea === 'cap' ? 2 : 0.5);
    const events = play(n);
    assert.equal(n.over, 'aube', sea);
    assert.equal(n.lives, 4);
    assert.ok(n.count > 15, `${sea} : ${n.count} poissons`);
    assert.ok(Object.keys(n.basket).length >= 2, sea);
    assert.ok(Object.keys(n.basket).every((id) => fishOf(id).sea === sea));
    assert.ok(starsOfTide(n.score, sea) >= 1, `${sea} : ${n.score} points`);
    assert.equal(events.filter((e) => e.type === 'maree').length, 1);
    assert.ok(!events.some((e) => e.type === 'banc' && e.kind === 'roi'), 'le roi n’était pas invité');
    // Tout ce qui se passe s'entend et se lit.
    for (const type of new Set(events.map((e) => e.type))) {
      if (type === 'fin' || type === 'navire') continue;
      assert.ok(LAMPARO_SOUNDS[type], `${type} est muet`);
      assert.ok(UNSAID.includes(type) || captionOf(events.find((e) => e.type === type), n), type);
    }
  }
});

test('la même marée, avec les mêmes gestes, donne la même pêche', () => {
  const [a, b] = [tide('miroir', 21), tide('miroir', 21)];
  play(a);
  play(b);
  assert.deepEqual(a.basket, b.basket);
  assert.equal(a.score, b.score);
});

test('le roi ne vient que pour qui connaît les quatre autres', () => {
  const book = {};
  assert.equal(kingReady(book, 'feu'), false);
  for (const f of fishesOf('feu')) if (f.kind !== 'roi' && f.kind !== 'truc') book[f.id] = { n: 1, cm: 10 };
  assert.equal(kingReady(book, 'feu'), true);
  const n = tide('feu', 5, { king: true });
  const events = play(n);
  assert.equal(events.filter((e) => e.type === 'banc' && e.kind === 'roi').length, 1);
});

test('l’album garde le plus grand, et le meilleur coup', () => {
  const peche = { book: {}, best: {} };
  const night = (score, basket, best) => ({ score, basket, tale: { best } });
  const one = logCatch(peche, 'cap', night(1000, { sardine: { n: 12, cm: 18 } }, 12));
  assert.deepEqual([one.fresh, one.longer, one.record], [['sardine'], [], false]);
  const two = logCatch(peche, 'cap', night(2500, { sardine: { n: 3, cm: 21 }, rouget: { n: 1, cm: 20 } }, 4));
  assert.deepEqual([two.fresh, two.longer, two.record], [['rouget'], ['sardine'], true]);
  assert.deepEqual(peche.book.sardine, { n: 15, cm: 21 });
  assert.deepEqual(peche.best.cap, { points: 2500, haul: 12 });
  assert.equal(starsOfFishing(peche), 2);
  for (const sea of SEA_IDS) {
    const [a, b, c] = gradesOf(sea);
    assert.ok(a > 0 && b > a && c > b);
    assert.deepEqual([0, a, b, c].map((p) => starsOfTide(p, sea)), [0, 1, 2, 3]);
  }
  // Une sauvegarde d'avant le lamparo en reçoit un vide ; deux appareils réunissent leurs albums.
  assert.deepEqual(complete({}).peche, { book: {}, best: {} });
  const both = merge({ peche }, { peche: { book: { sole: { n: 2, cm: 30 }, sardine: { n: 4, cm: 25 } }, best: { cap: { points: 900, haul: 14 } } } }, {}).peche;
  assert.deepEqual(both.book, { rouget: { n: 1, cm: 20 }, sardine: { n: 15, cm: 25 }, sole: { n: 2, cm: 30 } });
  assert.deepEqual(both.best.cap, { points: 2500, haul: 14 });
});

test('au vivier, tout l’album revient nager, et rien ne presse', () => {
  const pond = (known, aspect = 0.5) => new Night({ tale: 'vivier', lamparo: { sea: 'cap', known }, seed: 5, night: 12, sea: 'cap', keeper: 'rosalie', mods: modsFrom([]), lives: 3, bounds: boundsFor(aspect) });
  const run = (n, secs, each = () => dark) => {
    for (let i = 0; i < secs * 60; i++) {
      n.step(STEP, each());
      n.takeEvents();
    }
  };
  const everyone = FISH.map((f) => f.id);
  const n = pond(everyone);
  const met = new Set();
  run(n, 240, () => {
    for (const f of n.fish) {
      met.add(f.sp.id);
      assert.ok(Math.hypot(f.x, f.y) > 12, `${f.sp.id} nage sur l’île`);
    }
    assert.ok(n.fish.length <= 64);
    return dark;
  });
  assert.ok(!n.over && !n.seals.length && !n.ships.length && n.score === 0);
  assert.ok(met.size > 40, `en quatre minutes, on n’en a vu que ${met.size}`);
  // Un album d'une seule page remplit quand même un coin de mer, et rien d'autre n'y nage.
  const small = pond(['sardine']);
  run(small, 60);
  assert.ok(small.fish.length >= 12 && small.fish.every((f) => f.sp.id === 'sardine'));
  // Les miettes l'emportent sur tout, même chez ceux qui fuient la lumière.
  const shy = pond(FISH.filter((f) => f.way === 'farouche').map((f) => f.id));
  run(shy, 20);
  const near = () => shy.fish.filter((f) => shy.crumbs[0] && Math.hypot(f.x - shy.crumbs[0].x, f.y - shy.crumbs[0].y) < 14).length;
  const there = { held: true, x: 0, y: -shy.hh * 0.5, flash: false };
  run(shy, 3, () => there);
  shy.step(STEP, { ...there, flash: true });
  run(shy, 5, () => there);
  assert.ok(near() > shy.fish.length * 0.4, `${near()} sur ${shy.fish.length} au goûter`);
  run(shy, 12);
  assert.equal(shy.crumbs.length, 0, 'il ne reste rien');
});
