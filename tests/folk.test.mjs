import test from 'node:test';
import assert from 'node:assert/strict';
import { Folk, NAMING, linesOf, readingTime } from '../js/folk.js';
import { Ground } from '../js/ground.js';
import { VILLAGE, viewOf } from '../js/village.js';
import { SEA_IDS } from '../js/seas.js';
import { FEASTS } from '../js/feasts.js';
import { DAY_TALK, SLEIGH_TALK } from '../js/feasttalk.js';
import { KEEPERS } from '../js/keepers.js';
import { Stroll } from '../js/shots.js';
import { PER_ISLE, THINGS, TOP_LOST, errandOf, returned } from '../js/lost.js';
import { TRINKETS, trinket } from '../js/trinkets.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';

const IDS = Object.keys(KEEPERS);
const grounds = new Map(SEA_IDS.map((sea) => [sea, new Ground(sea, 6)]));
const placesOf = (sea) => VILLAGE[sea].map((_, i) => viewOf(sea, i));
const walkOn = (sea, more = {}) => new Folk({ sea, ground: grounds.get(sea), places: placesOf(sea), you: 'rosalie', ids: IDS.slice(1), seed: 5, ...more });
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Un promeneur qui sait où il va.
function goTo(folk, to, near, secs = 60) {
  const { hero } = folk;
  let path = folk.route(hero, to);
  for (let t = 0; t < secs && apart(hero, to) > near; t += 1 / 30) {
    if (path.length > 1 && apart(path[0], hero) < 0.25) path.shift();
    if (!path.length) path = folk.route(hero, to);
    const p = path[0] ?? to;
    const d = apart(p, hero) || 1;
    folk.step(1 / 30, { x: (p.x - hero.x) / d, z: (p.z - hero.z) / d });
  }
  return apart(hero, to) <= near;
}

test('chaque gardien a de quoi dire sur chaque mer, sans se répéter ni s’étendre', () => {
  const all = new Set();
  for (const id of IDS) for (const sea of SEA_IDS) {
    for (const feast of ['', ...FEASTS.map((f) => f.id)]) {
      const lines = linesOf(id, sea, feast);
      assert.equal(lines.length, feast ? 6 : 5, `${id} ${sea} ${feast}`);
      assert.equal(new Set(lines).size, lines.length);
      for (const text of lines) {
        assert.ok(text.length <= 110, text);
        assert.doesNotMatch(text, /['"]|\.\.\./, text);
        assert.match(text, /[.!?]( »\.?)?$/, text);
        all.add(text);
      }
    }
  }
  assert.equal(all.size, 6 * (4 + 9 + FEASTS.length));
  // La veille et le jour même, chacun commence par là.
  for (const [feast, moments] of Object.entries(DAY_TALK)) for (const [moment, said] of Object.entries(moments)) {
    assert.deepEqual(Object.keys(said).sort(), [...IDS].sort(), `${feast} ${moment}`);
    for (const id of IDS) {
      const [text, ...rest] = linesOf(id, 'cap', feast, moment);
      assert.deepEqual([text, rest], [said[id], linesOf(id, 'cap', feast)]);
      assert.ok(text.length <= 110 && !all.has(text), text);
      assert.doesNotMatch(text, /['"]|\.\.\./, text);
      all.add(text);
    }
  }
  assert.ok(readingTime('a'.repeat(100)) > 7);
});

test('quand le traîneau est passé, chacun en parle une fois', () => {
  assert.deepEqual(Object.keys(SLEIGH_TALK).sort(), [...IDS].sort());
  assert.ok(Object.values(SLEIGH_TALK).every((t) => t.length <= 110 && !/['"]/.test(t)));
  const folk = walkOn('cap', { ids: IDS });
  const [o] = folk.hiders;
  folk.awed = new Set(IDS);
  assert.equal(folk.line(o), SLEIGH_TALK[o.id]);
  assert.notEqual(folk.line(o), SLEIGH_TALK[o.id]);
});

test('en se promenant, on découvre chaque construction une fois', () => {
  for (const sea of SEA_IDS) {
    const folk = walkOn(sea, { ids: [] });
    assert.ok(folk.near.every((list) => list.length), `${sea} : ${folk.near.map((l) => l.length)}`);
    folk.near.forEach((list) => {
      goTo(folk, folk.at(list[Math.floor(list.length / 2)]), 0.5);
      for (let t = 0; t < NAMING + 0.1; t += 1 / 30) folk.step(1 / 30); // le temps de lire
    });
    assert.deepEqual(folk.takeEvents().filter((e) => e.type === 'lieu').map((e) => e.i).sort(), [0, 1, 2, 3, 4, 5], sea);
  }
});

// Un coin de mur se frôle : une case libre à un pouce suffit.
const dry = (ground, { x, z }) => [[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]].some(([a, b]) => ground.free[ground.cell(x + a, z + b)]);
test('les gardiens se promènent sur la terre ferme, même quand on les regarde de loin', () => {
  for (const sea of SEA_IDS) {
    const folk = walkOn(sea, { you: null, ids: IDS });
    assert.equal(folk.hero, null);
    const { ground, hiders } = folk;
    const from = hiders.map((o) => ({ ...o }));
    const far = hiders.map(() => 0);
    let walking = 0;
    for (let i = 0; i < 90 * 20; i++) {
      folk.step(1 / 20);
      hiders.forEach((o, k) => {
        far[k] = Math.max(far[k], apart(o, from[k]));
        assert.ok(dry(ground, o) && Number.isFinite(o.h + o.y), `${sea} ${o.id} ${o.x} ${o.z}`);
        walking += o.v > 0;
      });
    }
    assert.ok(far.every((d) => d > 2), `${sea} : ${far}`);
    walking /= 90 * 20 * 6;
    assert.ok(walking > 0.2 && walking < 0.85, `${sea} : ${walking}`);
    assert.deepEqual(folk.takeEvents(), []);
  }
});

test('on s’approche, il parle ; on reste, il a autre chose à dire', () => {
  const folk = walkOn('cap');
  const [, o] = folk.hiders;
  const events = [];
  const said = () => events.filter((e) => e.type === 'dit' && e.id === o.id).map((e) => e.text);
  for (let t = 0; t < 150 && said().length < 5; t += 0.25) {
    if (!goTo(folk, { x: o.x, z: o.z }, 1.3, 0.25)) continue;
    for (let i = 0; i < 8; i++) folk.step(1 / 30);
    if (folk.talker === o) assert.equal(o.v, 0);
    events.push(...folk.takeEvents());
  }
  assert.deepEqual(said().slice(0, 5), linesOf(o.id, 'cap'));
  // Il se tait avant de reprendre la parole.
  const mine = events.filter((e) => e.id === o.id).map((e) => e.type);
  assert.deepEqual(mine.slice(0, 4), ['dit', 'tait', 'dit', 'tait']);
});

test('qui s’éloigne n’entend plus, et l’on ne parle qu’un à la fois', () => {
  const folk = walkOn('sable');
  const [a, b] = folk.hiders;
  while (folk.time < 120 && folk.talker !== a) {
    goTo(folk, { x: a.x, z: a.z }, 1.3, 0.25);
    folk.step(1 / 30);
  }
  assert.equal(folk.talker, a);
  Object.assign(b, { x: folk.hero.x, z: folk.hero.z, state: 'reste', left: 50 });
  folk.takeEvents();
  folk.step(1 / 30);
  assert.equal(folk.talker, a);
  const away = folk.floor.map((k) => folk.at(k)).find((p) => apart(p, a) > 6);
  Object.assign(folk.hero, away);
  folk.step(1 / 30);
  assert.equal(folk.talker, null);
  assert.deepEqual(folk.takeEvents().filter((e) => e.type === 'tait').map((e) => e.id), [a.id]);
});

test('de jour, « La fenêtre » suit quelqu’un sans le perdre derrière une maison', () => {
  for (const sea of SEA_IDS) {
    const folk = walkOn(sea, { you: null, ids: IDS });
    const crowd = { ground: folk.ground, list: folk.hiders.map((who) => ({ who, here: true })) };
    const world = { crowd, seaId: sea, lampHeight: 20, moonDisc: { x: 0, y: -100, z: 100 }, dawnGoal: 1, time: 0, w: 900, h: 600 };
    const stroll = new Stroll(world, { seed: 9 });
    let [shots, hidden, frames, last] = [0, 0, 0, null];
    for (let i = 0; i < 6; i++) {
      stroll.id = '';
      if (!stroll.take('gens')) continue;
      shots++;
      last = null;
      const { mark: { who } } = stroll;
      while (stroll.id === 'gens' && stroll.t < stroll.end - 0.1) {
        world.time += 1 / 20;
        folk.step(1 / 20);
        stroll.step(1 / 20);
        const { deck } = world;
        const [dx, dy] = [who.x - deck.x, who.z - deck.y];
        assert.ok(Math.abs(Math.atan2(dy, dx) - deck.yaw) % (2 * Math.PI) < 0.25 || Math.abs(Math.abs(Math.atan2(dy, dx) - deck.yaw) - 2 * Math.PI) < 0.25, `${sea} : dans l’image`);
        if (last) assert.ok(Math.hypot(deck.x - last.x, deck.y - last.y) < 0.35, `${sea} : sans saut`);
        assert.ok(deck.high > folk.ground.high(deck.x, deck.y) + 0.5, `${sea} : au-dessus du sol`);
        last = { ...deck };
        frames++;
        hidden += !stroll.sees(stroll.mark);
      }
    }
    assert.ok(shots >= 4, `${sea} : ${shots}`);
    assert.ok(hidden / frames < 0.25, `${sea} : caché ${(100 * hidden / frames).toFixed(0)} %`);
  }
});

test('douze objets perdus, chacun avec son maître, ses mots et sa forme', () => {
  const things = Object.values(THINGS).flat();
  assert.deepEqual(Object.keys(THINGS).sort(), [...IDS].sort());
  assert.deepEqual(things.map((t) => t.id).sort(), [...TRINKETS].sort());
  for (const t of things) {
    for (const text of [t.name, t.his, t.ask, t.thanks]) assert.doesNotMatch(text, /['"]|\.\.\./, text);
    assert.ok(t.ask.length <= 100 && t.thanks.length <= 100, t.id);
    const { array } = trinket(t.id).attributes.position;
    const ys = array.filter((_, i) => i % 3 === 1);
    assert.ok(Math.min(...ys) > -0.02 && Math.max(...ys) < 0.62 && array.every(Number.isFinite), t.id);
  }
  for (const sea of SEA_IDS) for (const you of IDS) {
    const ids = IDS.filter((id) => id !== you);
    const owners = Array.from({ length: PER_ISLE }, (_, n) => errandOf(sea, ids, n).id);
    assert.deepEqual(owners.sort(), [...ids].sort(), 'chacun son tour');
    assert.equal(errandOf(sea, ids, PER_ISLE), null);
  }
});

test('on cherche, on ramasse, on rend, et quelqu’un d’autre perd autre chose', () => {
  for (const sea of ['cap', 'ciel', 'glace']) {
    const folk = walkOn(sea, { done: 0 });
    const seen = [];
    for (let n = 0; n < PER_ISLE; n++) {
      while (!folk.errand) folk.step(1 / 30);
      const { errand } = folk;
      const owner = folk.hiders.find((o) => o.id === errand.id);
      assert.ok(apart(errand, owner) > 2 && folk.far[folk.ground.cell(errand.x, errand.z)] >= 0, 'posé là où l’on va à pied');
      // Une fois sur deux, on demande d'abord à qui l'a perdu.
      if (n % 2) for (const late = folk.time + 120; folk.time < late && !errand.asked;) if (goTo(folk, { x: owner.x, z: owner.z }, 1.4, 0.5)) folk.step(1 / 30);
      assert.equal(errand.asked, n % 2 === 1);
      assert.ok(goTo(folk, errand, 0.6), sea);
      folk.step(1 / 30);
      assert.ok(errand.held);
      for (const late = folk.time + 120; folk.time < late && folk.done === n;) if (goTo(folk, { x: owner.x, z: owner.z }, 1.4, 0.5)) folk.step(1 / 30);
      assert.equal(folk.done, n + 1, `${sea} : ${errand.id} récupère ${errand.thing.his}`);
      seen.push(...folk.takeEvents().filter((e) => ['ramasse', 'rendu'].includes(e.type)).map((e) => e.type));
    }
    assert.deepEqual(seen, Array.from({ length: PER_ISLE }, () => ['ramasse', 'rendu']).flat());
    for (let t = 0; t < 20; t += 1 / 30) folk.step(1 / 30);
    assert.equal(folk.errand, null, 'plus rien ne manque');
  }
  assert.equal(walkOn('cap').errand, null, 'de loin, personne ne perd rien');
});

test('les objets rendus se gardent, et suivent d’un appareil à l’autre', () => {
  const [a, b] = [complete({ perdus: { cap: 2, feu: 5 } }), complete({ perdus: { cap: 4, ys: 1 } })];
  assert.deepEqual(merge(a, b).perdus, { cap: 4, feu: 5, ys: 1 });
  assert.equal(returned(a.perdus), 7);
  assert.equal(TOP_LOST, 45);
});

test('le chat va où il veut, nous suit un moment, puis nous oublie', () => {
  const far = [];
  for (const sea of SEA_IDS) {
    const folk = walkOn(sea, { cat: true });
    const { cat, hero } = folk;
    const from = { ...cat };
    far.push(0);
    for (let i = 0; i < 60 * 20; i++) {
      folk.step(1 / 20);
      far[far.length - 1] = Math.max(far.at(-1), apart(cat, from));
      assert.ok(dry(folk.ground, cat), sea);
    }
    for (const late = folk.time + 60; folk.time < late && !(cat.state === 'suit' && cat.left > 10);) if (goTo(folk, { x: cat.x, z: cat.z }, 1.2, 0.5)) folk.step(1 / 30);
    assert.ok(folk.takeEvents().some((e) => e.type === 'miaou'), sea);
    // On s'éloigne à pas d'homme : il suit.
    goTo(folk, folk.at(folk.floor.reduce((best, k) => (folk.far[k] > folk.far[best] ? k : best))), 1, 4);
    assert.ok(apart(cat, hero) < 5, `${sea} : ${apart(cat, hero)}`);
    for (let i = 0; i < 20 * 20 && cat.state === 'suit'; i++) folk.step(1 / 20);
    assert.notEqual(cat.state, 'suit', sea);
  }
  assert.ok(far.filter((d) => d > 3).length >= 8, String(far));
});
