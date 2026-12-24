// « À la barre » : les neuf traversées, la barre, la lumière qui ouvre la route, les bouées, les étoiles et la sauvegarde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night } from '../js/sim.js';
import { ARM, BUOYS, CALLS, CROSSINGS, CROSSING_IDS, ENOUGH, HULL, LONG, NEARLY, PAIR_HULL, TOP_WAKES, WIDE, helmStars, logHelm, starsOfHelm } from '../js/helm.js';
import { along, progress } from '../js/channel.js';
import { SCENES } from '../js/passages.js';
import { atHelm, makeHelm } from '../js/crossing.js';
import { makePairBot } from '../tools/bot.mjs';
import { HELM_SCREENS } from '../js/helmui.js';
import { HAUL_SCREENS } from '../js/haului.js';
import { tuneOf } from '../js/helmaudio.js';
import { KEEPERS } from '../js/keepers.js';
import { FIRST_SEAS, SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { dist } from '../js/space.js';
import { modsFrom } from '../js/upgrades.js';
import { PASSES, WAKE_RATE, Wake, duelWon, gapAt, raceOf, readGhost, shipAt, wire } from '../js/ghost.js';
import { HEAD, letter, markOf, readBook, sketch } from '../js/rivals.js';
import { unpack } from '../js/transfer.js';
import { trialOf } from '../js/trials.js';
import { makeHelmBot } from '../tools/bot.mjs';

const DT = 1 / 60;
const STILL = { x: 0, y: 0, held: true, flash: false };
function sail(sea) {
  const mods = { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS };
  return new Night({ seed: 7, night: 7, sea, mods, lives: HULL, flash: CALLS, tale: 'barre', helm: { sea }, maxLives: HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
}
// Tient la barre pendant `time` secondes, et rend ce qui s'est passé.
function hold(n, time, input = STILL) {
  const seen = [];
  for (let t = 0; t < time && !n.over; t += DT) {
    n.step(DT, typeof input === 'function' ? input(n) : { ...input });
    seen.push(...n.takeEvents());
  }
  return seen;
}
const alone = (n) => Object.assign(n.helm, { scenes: [] }) && n;
// Le bateau posé tout droit devant quelque chose.
const place = (n, o, ahead = 12) => {
  Object.assign(n.helm.ship, { x: o.x, y: o.y + ahead, h: -Math.PI / 2, v: 10 });
  Object.assign(n.helm, { vx: 0, vy: -10, spin: 0, wheel: 0 });
};

test('une traversée par mer, avec ses mots et ses rencontres', () => {
  assert.deepEqual(CROSSING_IDS, SEA_IDS);
  for (const id of CROSSING_IDS) {
    const { name, words, scenes } = CROSSINGS[id];
    assert.ok(name && words && words.length < 90, id);
    for (const [at, kind] of scenes) assert.ok(at > 0.1 && at < 0.9 && SCENES[kind], `${id} : ${kind}`);
  }
  assert.equal(TOP_WAKES, 27);
});

test('le chenal est toujours libre, et chaque bouée s’approche', () => {
  for (const sea of CROSSING_IDS) {
    const { helm, reefs } = sail(sea);
    assert.equal(helm.buoys.length, BUOYS);
    const fixed = reefs.filter((r) => r.wheel === undefined);
    for (const path of [helm.path, helm.twin].filter((p) => p?.pts)) for (const p of path.pts) {
      if (p.y > 46) for (const r of fixed) assert.ok(dist(p, r) > r.r + 4, `${sea} : un rocher sur la route, à ${Math.round(p.s)} m`);
    }
    for (const b of helm.buoys) for (const r of fixed) assert.ok(dist(b, r) > r.r + 4, `${sea} : un rocher sur la bouée ${b.id}`);
  }
});

test('la même mer donne toujours la même traversée', () => {
  for (const sea of CROSSING_IDS) assert.deepEqual(sail(sea).reefs.map((r) => [r.x, r.y, r.r]), sail(sea).reefs.map((r) => [r.x, r.y, r.r]));
});

test('un bon barreur rentre au port sur les neuf mers', () => {
  for (const sea of CROSSING_IDS) {
    const n = sail(sea);
    const bot = makeHelmBot({ sight: 34, lag: 0.12, seed: 3 });
    const seen = hold(n, 150, (night) => {
      night.lives = HULL; // on regarde la route, pas la coque
      return bot(night);
    });
    assert.equal(n.over, 'aube', sea);
    assert.ok(n.helm.clock > 50 && n.helm.clock < 100, `${sea} : ${n.helm.clock}`);
    assert.ok(n.helm.lit >= 7, `${sea} : ${n.helm.lit} bouées`);
    assert.equal(seen.filter((e) => e.type === 'bouee').length, n.helm.lit);
    assert.equal(seen.filter((e) => e.type === 'quai').length, 1);
    assert.equal(seen.at(-1).type, 'fin');
  }
});

test('la barre tourne le bateau, et il faut un peu de temps', () => {
  const n = alone(sail('cap'));
  n.reefs.length = 0;
  const h = n.helm.ship.h;
  hold(n, 0.1, { ...STILL, x: 1 });
  assert.ok(Math.abs(n.helm.ship.h - h) < 0.05, 'elle ne répond pas d’un coup');
  hold(n, 1, { ...STILL, x: 1 });
  assert.ok(n.helm.ship.h > h + 0.6);
  hold(n, 2.6, { ...STILL, x: -1 });
  assert.ok(n.helm.ship.h < h);
});

test('dans la lumière on file, dans le noir on traîne', () => {
  const [bright, dark] = [alone(sail('cap')), alone(sail('cap'))];
  for (const n of [bright, dark]) n.reefs.length = n.helm.buoys.length = 0;
  hold(bright, 4);
  hold(dark, 4, (n) => {
    n.out = 1;
    return STILL;
  });
  assert.ok(bright.helm.ship.lit && !dark.helm.ship.lit);
  assert.ok(bright.helm.ship.v > dark.helm.ship.v + 2);
});

test('une bouée frôlée se rallume et donne de l’élan', () => {
  const n = alone(sail('cap'));
  const b = n.helm.buoys[3];
  place(n, b, 10);
  const seen = hold(n, 1.4);
  assert.ok(b.lit && n.helm.lit === 1);
  assert.deepEqual(seen.filter((e) => e.type === 'bouee').map((e) => [e.i, e.all]), [[1, BUOYS]]);
  assert.ok(n.helm.ship.v > 10.6);
  assert.ok(n.helm.buoys.slice(0, 3).every((o) => o.passed && !o.lit), 'celles d’avant sont perdues');
});

test('trois bouées de suite, et l’on a de la compagnie', () => {
  const n = alone(sail('ciel'));
  n.reefs.length = 0;
  const seen = [];
  for (const b of n.helm.buoys.slice(0, 3)) {
    assert.equal(n.odd, null);
    place(n, b, 6);
    seen.push(...hold(n, 0.6));
  }
  assert.equal(seen.filter((e) => e.type === 'dauphins').length, 1);
  hold(n, 2);
  assert.ok(n.helm.pals && n.odd.list.every((d) => dist(d, n.helm.ship) < 20));
  n.out = 1;
  hold(n, 1.5);
  assert.ok(!n.helm.ship.lit && n.helm.ship.v > 9.6, 'avec eux, on file même dans le noir');
  n.helm.row = 1;
  place(n, { x: 30, y: n.helm.buoys[3].y }, -20);
  hold(n, 0.2);
  assert.ok(n.helm.buoys[3].passed && !n.helm.buoys[3].lit && !n.helm.pals && !n.helm.row, 'une bouée manquée, et ils s’en vont');
  hold(n, 8);
  assert.equal(n.odd, null);
});

test('trois chocs, et la Bernique coule', () => {
  const n = alone(sail('cap'));
  const seen = [];
  for (let i = 0; i < HULL; i++) {
    n.helm.safe = 0;
    place(n, n.reefs[12 + i], n.reefs[12 + i].r + 4);
    seen.push(...hold(n, 1));
  }
  assert.deepEqual(seen.filter((e) => e.type === 'choc' || e.type === 'perdu').map((e) => [e.type, e.cause]), [['choc', 'recif'], ['choc', 'recif'], ['perdu', 'recif']]);
  hold(n, 5);
  assert.equal(n.over, 'naufrage');
  assert.equal(helmStars(n), 0);
});

test('juste après un choc, rien d’autre ne compte', () => {
  const n = alone(sail('cap'));
  place(n, n.reefs[12], n.reefs[12].r + 4);
  hold(n, 0.8);
  place(n, n.reefs[13], n.reefs[13].r + 1);
  hold(n, 0.3);
  assert.equal(n.helm.hits, 1);
  assert.equal(n.lives, HULL - 1);
});

test('la lumière part chasser, un coup de corne la rappelle', () => {
  const n = alone(sail('cap'));
  hold(n, 6);
  SCENES.chasse(n);
  hold(n, 2);
  assert.equal(n.helm.light.mode, 'chasse');
  assert.ok(!n.helm.ship.lit);
  const seen = hold(n, DT, { ...STILL, flash: true });
  assert.ok(seen.some((e) => e.type === 'appel'));
  assert.equal(Math.floor(n.flash), CALLS - 1);
  hold(n, 1.6);
  assert.ok(n.helm.ship.lit, 'elle est revenue');
  hold(n, 5);
  assert.equal(n.helm.light.mode, 'guide');
});

test('au Bout du monde, la lampe s’éteint, et les étoiles montrent la route', () => {
  const n = alone(sail('bout'));
  n.reefs.length = 0;
  hold(n, 4);
  SCENES.panne(n);
  hold(n, 4.2);
  assert.ok(n.out > 0.5 && n.stars.length > 3);
  for (const o of n.stars) assert.ok(Math.abs(progress(n.helm.path, o, n.helm.s + 40).off) < 4 || dist(o, along(n.helm.path, n.helm.s)) < 90);
  hold(n, DT, { ...STILL, flash: true });
  hold(n, 1);
  assert.ok(n.out < 0.5, 'la corne la rallume');
});

test('deux chenaux dans la mer miroir, un dans les autres', () => {
  for (const sea of CROSSING_IDS) assert.equal(!!sail(sea).helm.twin, sea === 'miroir', sea);
  const sides = new Set(sail('miroir').helm.buoys.map((b) => Math.sign(b.x)));
  assert.equal(sides.size, 2, 'il y a des bouées des deux côtés');
});

test('les étoiles : arriver, dix bouées, puis presque toutes sans casse', () => {
  const end = (lit, hits, over = 'aube') => helmStars({ over, helm: { lit, hits } });
  assert.deepEqual([end(0, 2), end(ENOUGH, 2), end(NEARLY, 2), end(NEARLY, 1), end(BUOYS, 0), end(BUOYS, 0, 'naufrage')], [1, 2, 2, 3, 3, 0]);
});

test('le carnet garde le meilleur de chaque traversée', () => {
  const book = {};
  assert.equal(logHelm(book, 'cap', { stars: 0, lit: 9 }), false);
  assert.deepEqual(book, {}, 'une traversée perdue ne laisse rien');
  assert.equal(logHelm(book, 'cap', { stars: 2, lit: 11, time: 80.04 }), true);
  assert.equal(logHelm(book, 'cap', { stars: 1, lit: 12, time: 85 }), false);
  assert.equal(logHelm(book, 'cap', { stars: 1, lit: 6, time: 71.26 }), true);
  assert.deepEqual(book.cap, { stars: 2, lit: 12, time: 71.3 });
  assert.equal(starsOfHelm({ ...book, ys: { stars: 3 }, inconnue: { stars: 3 } }), 5);
});

test('deux appareils : le plus d’étoiles, et le meilleur temps', () => {
  const a = complete({ helm: { cap: { stars: 3, lit: 13, time: 80 }, ys: { stars: 1, lit: 4, time: 90 } }, at: 2 });
  const b = complete({ helm: { cap: { stars: 1, lit: 14, time: 70 }, feu: { stars: 2, lit: 10, time: 75 } }, at: 1 });
  for (const { helm } of [merge(a, b), merge(b, a)]) {
    assert.deepEqual(helm.cap, { stars: 3, lit: 14, time: 70 });
    assert.deepEqual([helm.ys.time, helm.feu.time], [90, 75]);
  }
  assert.deepEqual(a.helm.cap.time, 80, 'les parties de départ ne bougent pas');
  assert.deepEqual(complete({}).helm, {});
});

test('chaque mer a assez de notes pour ses bouées', () => {
  for (const sea of CROSSING_IDS) assert.ok(tuneOf(sea).length >= BUOYS && tuneOf(sea).every((m) => m > 40 && m < 100), sea);
});

test('la barre suit le doigt, la souris, les flèches et l’inclinaison', () => {
  const { steer } = makeHelm({ run: { helm: {} } });
  const input = {};
  const pointer = { touch: true, from: 200 };
  const seat = { x: 200 };
  const go = (more = {}) => steer({ pointer, seat, input, width: 400, ways: 0, ...more }) ?? input.x;
  assert.equal(go(), 0);
  seat.x = 228;
  assert.ok(go() > 0.3 && go() < 0.6);
  seat.x = 330;
  assert.equal(go(), 1);
  seat.x = 300; // le doigt revient : la barre rend tout de suite
  assert.ok(go() < 0.7);
  pointer.touch = false;
  seat.x = 200;
  assert.equal(go(), 0);
  seat.x = 0;
  assert.equal(go(), -1);
  seat.byKeys = true;
  assert.equal(go({ ways: 1 }), 1);
  assert.equal(input.held, true);
  assert.equal(go(), 0);
  assert.equal(input.held, false, 'sans flèche, la barre revient');
  Object.assign(seat, { byKeys: false, tilted: true, tilt: -1 });
  assert.equal(go(), -1);
});

test('une traversée fermée ne s’ouvre pas, une clé inconnue non plus', () => {
  const opened = [];
  let facing = null;
  const rivals = { begin: () => facing, faces: (id) => id === facing?.id };
  const app = { rivals, world: {}, saved: () => complete({}), open: (more, story) => opened.push(`${story.name}. ${story.text}`) };
  const { begin, actions } = makeHelm(app);
  begin('meca');
  begin('constructor');
  assert.deepEqual(opened, []);
  actions.barrer('cap');
  assert.deepEqual(opened, [`${CROSSINGS.cap.name}. ${CROSSINGS.cap.words}`]);
  assert.deepEqual(app.run.helm, { sea: 'cap', haul: undefined, route: undefined, pair: false });
  // Un défi reçu ouvre sa mer, et elle seule.
  facing = { id: 'barre-meca', who: 'Jo', value: 71.3 };
  begin('meca');
  begin('sable');
  assert.equal(opened.length, 2);
  assert.match(opened[1], /Contre Jo, à quai en 71,3/);
});

test('l’écran des traversées : étoiles, temps, et ce qui reste fermé', () => {
  let html = '';
  const data = complete({ helm: { cap: { stars: 2, lit: 11, time: 74.2 } } });
  HELM_SCREENS.crossings.call({ ...HAUL_SCREENS, ...HELM_SCREENS, show: (_, text) => (html = text) }, data, true, '2026-12-24');
  assert.match(html, /11 bouées, 1:14/);
  assert.match(html, /2 étoiles sur 27/);
  assert.match(html, /S’ouvre avec/);
  assert.equal(html.match(/data-do="barrer"/g).length, FIRST_SEAS.length);
});

// Une traversée relevée ; `seen` garde la vraie place du bateau à chaque pas.
function trace(sea, seed) {
  const n = sail(sea);
  const bot = makeHelmBot({ sight: 40, seed });
  const wake = new Wake();
  const [seen, steps] = [[], []];
  wake.step(n);
  while (!n.over && n.time < 200) {
    n.step(DT, bot(n));
    n.takeEvents();
    steps.push(...wake.step(n));
    seen.push({ t: n.time, x: n.helm.ship.x, y: n.helm.ship.y });
  }
  return { n, seen, steps, ghost: wake.close(n, { stars: Math.max(1, helmStars(n)) }) };
}

test('le fantôme d’une traversée repasse dans le sillage, bouée après bouée', () => {
  for (const [sea, seed] of [['cap', 1], ['ciel', 2], ['miroir', 3]]) {
    const { n, seen, steps, ghost } = trace(sea, seed);
    assert.equal(ghost.id, `barre-${sea}`);
    let far = 0;
    for (const s of seen) {
      const at = shipAt(ghost, s.t);
      if (at) far = Math.max(far, Math.hypot(at.x - s.x, at.y - s.y));
      else assert.ok(n.helm.act === 'coule' || n.time - s.t < 2 / WAKE_RATE, `${sea} : le fantôme s’arrête trop tôt`);
    }
    assert.ok(far < 2.5, `${sea} : ${far.toFixed(2)} m d’écart`);
    assert.equal(shipAt(ghost, n.time + 1), null);
    if (n.over === 'aube') {
      assert.equal(ghost.steps.length, BUOYS, `${sea} : chaque bouée a son heure`);
      assert.ok(Math.abs(ghost.value - n.helm.clock) < 0.06);
    }
    assert.deepEqual(steps.map(([k]) => k), ghost.steps.map((_, i) => i + 1));
    assert.ok(ghost.steps.every((t, i) => !i || t >= ghost.steps[i - 1]));
    assert.ok(Math.abs(gapAt(ghost, 1, steps[0][1])) < 0.06);
  }
});

test('une traversée voyage dans un message, comme une épreuve', async () => {
  assert.equal(PASSES.length, CROSSING_IDS.length);
  for (const p of PASSES) {
    assert.equal(trialOf(p.id), undefined, `${p.id} : une épreuve porte déjà ce nom`);
    assert.equal(raceOf(p.id), p);
  }
  assert.equal(raceOf('barre-constructor'), undefined);
  const { ghost } = trace('cap', 1);
  const text = await letter({ ...ghost, who: 'Jo' });
  assert.ok(text.includes(CROSSINGS.cap.name) && text.length < 3000, `${text.length} signes`);
  const back = readGhost(await unpack(text, HEAD));
  assert.deepEqual(back, { ...ghost, who: 'Jo', stars: ghost.stars });
  assert.equal(readGhost({ ...wire(ghost), path: ghost.path.slice(0, -2) }), null, 'un relevé coupé en deux');
  assert.equal(readBook({ own: { 'barre-cap': ghost } }).own['barre-cap'].path, ghost.path);
  assert.match(sketch(ghost), /^<svg.*<path d="M/);
  assert.match(markOf(ghost), / s$|:/);
  assert.equal(duelWon(ghost, { stars: 1, value: ghost.value - 1 }), 1, 'au port le premier, quelles que soient les étoiles');
});

// --- À quatre mains -----------------------------------------------------------------

function both(sea = 'cap') {
  const mods = { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS };
  return new Night({ seed: 7, night: 7, sea, mods, lives: PAIR_HULL, flash: CALLS, tale: 'barre', helm: { sea, pair: true }, maxLives: PAIR_HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
}
const mate = (x, y, more = {}) => ({ ...STILL, mate: { x, y, held: true, flash: false }, ...more });

test('à quatre mains, la lumière va où le second joueur la pose, sans s’éloigner du bateau', () => {
  const n = alone(both());
  n.reefs = [];
  const { ship, light } = n.helm;
  hold(n, 1.5, () => mate(ship.x + 20, ship.y - 20));
  assert.ok(dist(light, { x: ship.x + 20, y: ship.y - 20 }) < 4, 'elle est où il la pose');
  hold(n, 1.5, () => mate(ship.x + 900, ship.y - 900));
  assert.ok(dist(light, ship) < ARM + 2 && dist(light, ship) > ARM - 6, 'mais pas au bout de la mer');
  hold(n, 1.5, () => ({ ...STILL, mate: { x: 0, y: 0, held: false, flash: false } }));
  assert.ok(dist(light, ship) < 10, 'sans personne, elle revient devant l’étrave');
});

test('à quatre mains, la lumière ne part jamais chasser : c’est la bête qui vient, et on la brûle', () => {
  const n = alone(both());
  n.reefs = [];
  SCENES.chasse(n);
  assert.equal(n.helm.light.mode, 'guide');
  assert.equal(n.foes.filter((f) => f.hunts).length, 2);
  const seen = hold(n, 12, () => {
    const f = n.foes[0] ?? n.helm.ship;
    return mate(f.x, f.y);
  });
  assert.equal(seen.filter((e) => e.type === 'brule').length, 2);
  assert.equal(n.lives, PAIR_HULL);
});

test('à quatre mains, l’éclat montre les rochers et brûle les bêtes proches, deux fois', () => {
  const n = alone(both());
  const { ship } = n.helm;
  hold(n, 0.2, () => mate(ship.x, ship.y - 10));
  for (const r of n.reefs) r.seen = 0;
  n.foes = [];
  SCENES.meute(n);
  assert.ok(n.foes.length >= 2);
  const seen = hold(n, 0.5, () => mate(ship.x, ship.y - 10, { flash: n.flash === CALLS }));
  assert.ok(seen.some((e) => e.type === 'eclat'));
  assert.equal(seen.filter((e) => e.type === 'brule').length, 2);
  assert.ok(n.reefs.filter((r) => dist(r, ship) < 70).every((r) => r.seen > 0.8));
  // L'autre joueur peut le lancer aussi.
  hold(n, 0.1, () => ({ ...STILL, mate: { ...mate(0, 0).mate, flash: true } }));
  assert.equal(n.flash, 0);
});

test('à quatre mains, deux bons robots rentrent, et leurs étoiles ont leur propre carnet', () => {
  const data = complete({ settings: { mains: 'quatre' } });
  let shown = null;
  const app = { rivals: { begin: () => assert.fail('pas de fantôme à quatre mains'), faces: () => false, clear() {} }, world: {}, news: [], saved: () => data, open: (more) => (app.more = more), close() {}, ui: { helmEnd: (it) => (shown = it) } };
  const { begin, finish } = makeHelm(app);
  begin('cap');
  assert.deepEqual(app.run.helm, { sea: 'cap', haul: undefined, route: undefined, pair: true });
  assert.equal(app.run.lives, PAIR_HULL);
  assert.equal(app.more.maxLives, PAIR_HULL);
  const n = both();
  const bot = makePairBot({ sight: 26, lag: 0.2, seed: 2 });
  while (!n.over && n.time < 200) n.step(DT, bot(n, DT));
  assert.equal(n.over, 'aube');
  finish(n);
  assert.equal(shown.pair, true);
  assert.equal(data.pair.cap.stars, helmStars(n));
  assert.deepEqual(data.helm, {});
  // Et d'un appareil à l'autre, il suit comme l'autre.
  const there = complete({ pair: { cap: { stars: 1, lit: 6, time: 60 }, feu: { stars: 2, lit: 9, time: 80 } } });
  assert.equal(merge(data, there).pair.feu.lit, 9);
  assert.equal(merge(data, there).pair.cap.stars, Math.max(1, helmStars(n)));
});

test('à quatre mains, chaque doigt a sa place, et les flèches suffisent à la barre', () => {
  assert.ok(atHelm(200, 800, 412, 892) && !atHelm(200, 400, 412, 892), 'debout : la barre en bas');
  assert.ok(atHelm(120, 200, 844, 390) && !atHelm(600, 380, 844, 390), 'couché : la barre à gauche');
  const world = { pick: (x, y) => ({ x: x / 10, y: -y / 10 }) };
  const { steer } = makeHelm({ run: { helm: { pair: true } }, world });
  const input = { mate: {} };
  const seat = { x: 0, id: null };
  const go = (touch, ways) => steer({ pointer: { touch, from: 0 }, seat, mate: { x: 300, y: 200 }, input, width: 800, ways }) ?? input.x;
  assert.equal(go(false, 0), 0, 'la souris est à la lumière : elle ne tourne pas la barre');
  assert.equal(go(false, 1), 1);
  assert.deepEqual([input.mate.x, input.mate.y], [30, -20]);
  assert.equal(go(true, 0), 0, 'aucun doigt sur la barre');
  Object.assign(seat, { id: 4, x: 90 });
  assert.equal(go(true, 0), 1);
});

test('l’écran des traversées montre le carnet de chacun : seul, ou à quatre mains', () => {
  let html = '';
  const it = { stars: 2, lit: 11, time: 74.2 };
  const show = (data) => HELM_SCREENS.crossings.call({ ...HAUL_SCREENS, ...HELM_SCREENS, show: (_, text) => (html = text) }, complete(data), true, '2026-12-24');
  show({ pair: { cap: it }, settings: { mains: 'quatre' } });
  assert.match(html, /L’un tient la barre/);
  assert.match(html, /11 bouées, 1:14/);
  assert.match(html, /et chacun son poste/, 'le long cours se fait aussi à deux');
  assert.doesNotMatch(html, /traversee-jour/);
  show({ settings: { mains: 'quatre' } });
  assert.match(html, /Rentrez une fois au port/);
  show({ pair: { cap: it } });
  assert.doesNotMatch(html, /11 bouées/);
  assert.match(html, /data-do="mains" data-arg="quatre"/);
});
