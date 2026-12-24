// « Au long cours » : le voyage de port en port, les pièces de la Bernique, le tracé des étapes et la sauvegarde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night } from '../js/sim.js';
import { CALLS, CROSSINGS, CROSSING_IDS, LONG, WIDE } from '../js/helm.js';
import { HULL, PAIR_HULL, PARTS, ROUND, canMend, equip, hullOf, kitOf, legOf, logHaul, moor, partOf, partsFor, readHaul, setOff, tally } from '../js/haul.js';
import { along, channel } from '../js/channel.js';
import { SCENES } from '../js/passages.js';
import { makeHelm } from '../js/crossing.js';
import { HAUL_SCREENS } from '../js/haului.js';
import { ICONS } from '../js/icons.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { dist } from '../js/space.js';
import { modsFrom } from '../js/upgrades.js';
import { makeHelmBot, makePairBot } from '../tools/bot.mjs';

const DT = 1 / 60;
const STILL = { x: 0, y: 0, held: true, flash: false };
function leg(haul) {
  const { sea } = haul;
  return new Night({ seed: 7, night: 7, sea, mods: { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS }, lives: haul.hull, flash: CALLS, tale: 'barre', helm: { sea, haul, pair: haul.pair }, maxLives: HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
}
const start = (parts = [], more = {}) => leg({ ...setOff(['cap'], 5), parts, duck: parts.includes('canard'), ...more });
function hold(n, time, input = STILL) {
  const seen = [];
  for (let t = 0; t < time && !n.over; t += DT) {
    n.step(DT, { ...input });
    seen.push(...n.takeEvents());
  }
  return seen;
}
const place = (n, o, ahead = 12) => {
  Object.assign(n.helm.ship, { x: o.x, y: o.y + ahead, h: -Math.PI / 2, v: 10 });
  Object.assign(n.helm, { vx: 0, vy: -10, spin: 0, wheel: 0, scenes: [] });
};
// Seul avec un rocher, droit devant.
const crash = (n) => {
  n.reefs.length = 0;
  const { path } = n.helm;
  const p = along(path, 90);
  n.addReef(p.x, p.y, 4);
  place(n, p);
  n.helm.safe = 0;
  n.helm.buoys = [];
  return hold(n, 1.4).map((e) => e.type);
};
const home = { lives: 3, time: 50, helm: { lit: 7, hits: 1, clock: 50, nails: 7, duck: false } };

test('le voyage passe par toutes les mers avant de revenir, et jamais deux fois de suite par la même', () => {
  for (const seed of [1, 22, 333, 4444]) {
    const haul = setOff(SEA_IDS, seed);
    const seen = [haul.sea];
    for (let i = 0; i < 40; i++) {
      moor(haul, home, SEA_IDS);
      seen.push(haul.sea);
    }
    assert.equal(seen[0], 'cap');
    assert.equal(new Set(seen.slice(0, ROUND)).size, ROUND, `${seen}`);
    seen.forEach((id, i) => assert.ok(!i || id !== seen[i - 1], `${seed} : ${id} deux fois`));
  }
  // Avec une seule mer ouverte, on refait la même, mais jamais le même chenal.
  const alone = setOff(['cap'], 9);
  const [a] = [legOf(CROSSINGS.cap, alone)];
  moor(alone, home, ['cap']);
  assert.equal(alone.sea, 'cap');
  assert.notDeepEqual(legOf(CROSSINGS.cap, alone), a);
});

test('une étape se relit à l’identique, et ses scènes se suivent sans se marcher dessus', () => {
  for (const sea of CROSSING_IDS) for (let k = 0; k < 20; k++) {
    const spec = legOf(CROSSINGS[sea], { seed: 77, leg: k });
    assert.deepEqual(spec, legOf(CROSSINGS[sea], { seed: 77, leg: k }));
    const { length } = channel(spec);
    spec.scenes.forEach(([at, kind], i) => {
      assert.ok(SCENES[kind], kind);
      assert.ok(at > 0.12 && at < 0.9);
      assert.ok(!i || (at - spec.scenes[i - 1][0]) * length > 44, `${sea}, étape ${k} : deux scènes trop proches`);
    });
  }
});

test('la route d’une étape est toujours libre, et ses bouées à portée', () => {
  for (const sea of CROSSING_IDS) for (let k = 0; k < 24; k += 3) {
    const n = leg({ ...setOff(SEA_IDS, 100 + k), sea, leg: k });
    const { path, buoys, kit } = n.helm;
    assert.equal(buoys.length, 10);
    const still = n.reefs.filter((r) => r.wheel === undefined);
    for (const p of path.pts) for (const r of still) assert.ok(dist(p, r) > r.r + kit.room - 0.01, `${sea}, étape ${k} : un rocher sur la route`);
    for (const b of buoys) {
      assert.ok(Math.abs(b.x) < WIDE - 2);
      assert.ok(still.every((r) => dist(r, b) > r.r + 4), `${sea}, étape ${k} : une bouée dans un rocher`);
    }
  }
});

test('un robot attentif va loin, un robot distrait finit par couler', () => {
  const sail = (sight, lag) => {
    const haul = setOff(SEA_IDS, 12);
    while (haul.leg < 4) {
      const n = leg(haul);
      const bot = makeHelmBot({ sight, lag, seed: haul.leg });
      while (!n.over && n.time < 150) n.step(DT, bot(n));
      assert.ok(n.over, `étape ${haul.leg + 1}, ${haul.sea} : ne finit pas`);
      if (n.over !== 'aube') break;
      moor(haul, n, SEA_IDS);
      equip(haul, canMend(haul) ? 'radoub' : haul.offer[0]);
    }
    return haul.leg;
  };
  assert.equal(sail(36, 0.12), 4);
  assert.ok(sail(3, 0.8) < 4);
});

test('au port : trois pièces au choix, une seule chose à faire', () => {
  const haul = setOff(SEA_IDS, 3);
  moor(haul, { ...home, lives: 2 }, SEA_IDS);
  assert.deepEqual([haul.leg, haul.hull, haul.lit, haul.nails, haul.offer.length], [1, 2, 7, 7, 3]);
  assert.equal(equip(haul, 'constructor'), false);
  assert.equal(equip(haul, 'rien'), false, 'on ne passe pas son tour tant qu’il reste une pièce');
  assert.equal(equip(haul, 'radoub'), true);
  assert.deepEqual([haul.hull, haul.parts, haul.offer], [3, [], null]);
  assert.equal(equip(haul, 'radoub'), false, 'c’est fait');
  moor(haul, home, SEA_IDS);
  assert.equal(equip(haul, 'radoub'), false, 'rien à réparer');
  const [first] = haul.offer;
  assert.equal(equip(haul, first), true);
  assert.deepEqual(haul.parts, [first]);
  // Une fois tout monté, il ne reste qu'à repartir.
  for (let i = 0; i < 30; i++) {
    moor(haul, home, SEA_IDS);
    assert.ok(equip(haul, haul.offer[0] ?? 'rien'));
    if (haul.hull < hullOf(haul)) haul.hull = hullOf(haul);
  }
  assert.equal(haul.parts.length, partsFor(false).reduce((n, p) => n + (p.most ?? 1), 0));
  assert.equal(hullOf(haul), HULL + 2);
});

test('chaque pièce a son dessin, ses mots, et change quelque chose', () => {
  const bare = kitOf(setOff(['cap'], 1));
  for (const p of PARTS) {
    assert.ok(ICONS[p.icon ?? p.id], p.id);
    assert.ok(!/['"]/.test(p.name + p.text) && p.text.endsWith('.'), p.id);
    assert.notDeepEqual(kitOf({ ...setOff(['cap'], 1), parts: [p.id] }), bare, p.id);
  }
  assert.equal(partOf.corne.name, 'Seconde corne');
  assert.equal(kitOf().nails, 0, 'une traversée seule n’a pas de clous');
  // La mer presse le pas, le chenal se resserre, et la coque se répare moins vite.
  const far = kitOf({ ...setOff(['cap'], 1), leg: 12 });
  assert.ok(far.pace > 1.2 && far.room < bare.room && far.nails > bare.nails);
});

test('douze bouées réparent la coque, et une boîte pleine attend le prochain trou', () => {
  const n = start([], { nails: 11, hull: 2 });
  const [b] = n.helm.buoys;
  place(n, b, 8);
  n.reefs.length = 0;
  assert.ok(hold(n, 1).some((e) => e.type === 'radoub'));
  assert.deepEqual([n.lives, n.helm.nails], [3, 0]);
  const full = start([], { nails: 12 });
  hold(full, 0.2);
  assert.deepEqual([full.lives, full.helm.nails], [3, 12]);
  assert.ok(crash(full).includes('choc'));
  assert.deepEqual([full.lives, full.helm.nails], [3, 0]);
});

test('pneus, étrave et canard encaissent, chacun à sa façon', () => {
  const tyres = start(['pneus']);
  assert.ok(crash(tyres).includes('amorti'));
  assert.deepEqual([tyres.lives, tyres.helm.hits], [3, 0]);
  assert.ok(crash(tyres).includes('choc'), 'le second compte');
  const ram = start(['etrave']);
  ram.helm.gust = 3;
  assert.ok(crash(ram).includes('amorti'));
  assert.ok(crash(ram).includes('choc'), 'sans élan, il compte');
  const duck = start(['canard'], { hull: 1 });
  assert.ok(crash(duck).includes('coin'));
  assert.deepEqual([duck.lives, duck.helm.duck, duck.over], [1, false, null]);
  assert.ok(crash(duck).includes('perdu'), 'une seule fois');
});

test('safran, gaffe, corne, sardines et pétards', () => {
  const turn = (parts) => {
    const n = start(parts);
    n.reefs.length = 0;
    const { h } = n.helm.ship;
    hold(n, 1.2, { ...STILL, x: 1 });
    return Math.abs(n.helm.ship.h - h);
  };
  assert.ok(turn(['safran']) > turn([]) * 1.15);
  const light = (parts, off) => {
    const n = start(parts);
    n.reefs.length = 0;
    const [b] = n.helm.buoys;
    place(n, { x: b.x + off, y: b.y }, 8);
    hold(n, 1.4);
    return b.lit;
  };
  assert.deepEqual([light([], 7), light(['gaffe'], 7)], [false, true]);
  assert.deepEqual([start().flash, start(['corne']).flash], [CALLS, CALLS + 1]);
  assert.equal(start(['sardines']).helm.kit.friends, 2);
  const n = start(['petards']);
  n.spawnFoe('ombre', { x: n.helm.ship.x + 12, y: n.helm.ship.y - 12, h: 0, hp: 1, r: 2.6, hunts: true });
  assert.ok(hold(n, 0.1, { ...STILL, flash: true }).some((e) => e.type === 'brule'));
});

test('le livre de bord garde le plus long voyage', () => {
  const book = { best: 0, lit: 0, run: null };
  assert.deepEqual([logHaul(book, { leg: 0, lit: 0 }), logHaul(book, { leg: 3, lit: 20 }), logHaul(book, { leg: 3, lit: 19 }), logHaul(book, { leg: 2, lit: 40 }), logHaul(book, { leg: 3, lit: 22 })], [false, true, false, false, true]);
  assert.deepEqual([book.best, book.lit], [3, 22]);
  const lost = setOff(['cap'], 1);
  tally(lost, { time: 31, helm: { lit: 4, hits: 3, clock: 0 } });
  assert.deepEqual([lost.lit, lost.hits, lost.time], [4, 3, 31]);
});

test('un voyage se sauvegarde, et un voyage abîmé disparaît', () => {
  const haul = setOff(SEA_IDS, 8);
  moor(haul, { ...home, lives: 2 }, SEA_IDS);
  const back = complete(JSON.parse(JSON.stringify({ haul: { best: 4, lit: 31, run: haul } })));
  assert.deepEqual(back.haul, { best: 4, lit: 31, run: haul });
  assert.deepEqual(complete({}).haul, { best: 0, lit: 0, run: null });
  assert.equal(readHaul({ ...haul, sea: 'constructor' }, SEA_IDS), null);
  assert.equal(readHaul('x', SEA_IDS), null);
  const odd = readHaul({ ...haul, parts: ['safran', 'safran', 'coque', 'coque', 'coque', 'toString'], hull: 99, nails: -4, bag: 'cap', offer: ['<b>', 'radio'], lit: 'x' }, SEA_IDS);
  assert.deepEqual([odd.parts, odd.hull, odd.nails, odd.bag, odd.offer, odd.lit], [['safran', 'coque', 'coque'], 5, 0, [], ['radio'], 0]);
  assert.equal(leg({ ...odd, offer: null }).lives, 5);
  assert.equal(readHaul({ ...haul, hull: 0 }, SEA_IDS).hull, 1);
});

test('deux appareils : le plus long voyage, et celui qui est le plus loin', () => {
  const far = { ...setOff(SEA_IDS, 8), leg: 6, lit: 40 };
  const near = { ...setOff(SEA_IDS, 9), leg: 2, lit: 12 };
  const [a, b] = [complete({ at: 2, haul: { best: 6, lit: 40, run: near } }), complete({ at: 1, haul: { best: 6, lit: 44, run: far } })];
  for (const [x, y] of [[a, b], [b, a]]) {
    const { haul } = merge(x, y, complete({}));
    assert.deepEqual([haul.best, haul.lit, haul.run.leg], [6, 44, 6]);
  }
});

test('du départ au port, puis d’un port à l’autre', () => {
  const data = complete({ helm: { cap: { stars: 1, lit: 8, time: 90 } } });
  const opened = [];
  const shown = [];
  const button = { dataset: {} };
  let saves = 0;
  const app = {
    saved: () => data, save: () => saves++, world: {}, news: [], rivals: { clear: () => {}, forget: () => {} }, close: () => {},
    open: (more, story) => opened.push([more.maxLives, story.name]),
    ui: { haulPort: (o) => shown.push(['port', o.haul.leg, o.record]), haulEnd: (o) => shown.push(['fin', o.haul.leg, o.record]), screen: { querySelector: () => button } },
  };
  const { actions, finish } = makeHelm(app);
  actions['long-cours']();
  assert.deepEqual(opened, [[3, 'Étape 1']]);
  assert.equal(app.run.helm.haul, data.haul.run);
  const won = { over: 'aube', lives: 3, time: 50, helm: { ...home.helm, all: 10, path: { length: 480 }, s: 480 } };
  finish(won);
  assert.deepEqual([shown.at(-1), data.haul.best], [['port', 1, false], 1]);
  assert.equal(data.haul.run.leg, 1);
  actions['long-cours']('suite');
  assert.equal(shown.length, 2, 'on revient au port choisir sa pièce');
  actions.monter(data.haul.run.offer[1]);
  assert.equal(opened.at(-1)[1], 'Étape 2');
  assert.equal(app.world.rig.length, 1);
  assert.ok(saves >= 2);
  // Un voyage gardé ne se jette pas du premier coup.
  actions['long-cours']();
  assert.equal(opened.length, 2);
  assert.match(button.textContent, /Abandonner/);
  finish(won);
  assert.deepEqual(shown.at(-1), ['port', 2, true]);
  actions.monter(data.haul.run.offer[0]);
  finish({ ...won, over: 'naufrage', lives: 0 });
  assert.deepEqual([shown.at(-1), data.haul.run], [['fin', 2, true], null]);
});

test('les écrans du voyage se dessinent dans tous les cas', () => {
  let html = '';
  const ui = Object.assign({ show: (_, text) => (html = text), voice: (_, text) => text, feats: () => '' }, HAUL_SCREENS);
  assert.match(ui.haulCard({ best: 0, lit: 0, run: null }, false), /Rentre une fois/);
  assert.match(ui.haulCard({ best: 5, lit: 40, run: null }, true), /5 ports, 40 bouées/);
  const haul = setOff(SEA_IDS, 8);
  assert.match(ui.haulCard({ best: 5, lit: 40, run: haul }, true), /Reprendre à l’étape 1/);
  for (let i = 1; i < 26; i++) {
    moor(haul, { ...home, lives: i % 3 ? 3 : 2 }, SEA_IDS);
    ui.haulPort({ haul, leg: i % 2 ? { sea: 'cap', lit: 7, all: 10, hits: i % 3 } : undefined, record: false, feats: [] });
    assert.equal(html.match(/data-do="monter"/g).length, Math.max(1, haul.offer.length + canMend(haul)));
    assert.ok(!/undefined|NaN/.test(html), `port ${i}`);
    if (i === ROUND) assert.match(html, /Le tour du monde/);
    equip(haul, haul.offer[0] ?? 'rien');
  }
  ui.haulEnd({ haul, record: false, best: { best: 30, lit: 200 }, near: 120, feats: [] });
  assert.ok(/Fin du voyage/.test(html) && /30 ports/.test(html) && !/undefined|NaN/.test(html));
});

test('à quatre mains : quatre crans de coque, et des pièces pour la lumière', () => {
  const duo = (parts = []) => leg({ ...setOff(['cap'], 5, true), parts });
  assert.deepEqual([setOff(['cap'], 5, true).hull, hullOf({ ...setOff(['cap'], 5, true), parts: ['coque'] }), duo().lives], [PAIR_HULL, PAIR_HULL + 1, PAIR_HULL]);
  // À chacun ses pièces : celles de la corne ne servent à rien quand quelqu'un tient la lumière.
  const [one, two] = [false, true].map((pair) => partsFor(pair).map((p) => p.id));
  assert.deepEqual([one.length, two.length], [13, 14]);
  assert.ok(!two.includes('corne') && two.includes('eclat') && !one.includes('eclat') && two.includes('canard'));
  const seen = new Set();
  const haul = setOff(SEA_IDS, 4, true);
  for (let i = 0; i < 20; i++) {
    moor(haul, home, SEA_IDS);
    haul.offer.forEach((id) => seen.add(id));
    equip(haul, haul.offer[0] ?? 'rien');
  }
  assert.deepEqual([...seen].sort(), [...two].sort());
  // La loupe élargit la lumière, la mèche brûle plus fort, l'ampoule donne un éclat, le phosphore garde les rochers.
  const still = { x: 0, y: 0, held: false, flash: false, mate: { x: 0, y: 0, held: false, flash: false } };
  const wide = (n) => (hold(n, 1.5, still), n.beam.R);
  assert.ok(wide(duo(['loupe'])) > wide(duo()) * 1.3);
  assert.equal(duo(['meche']).burn, duo().burn * 2);
  assert.equal(duo(['eclat']).flash, CALLS + 1);
  const glow = (n) => {
    const r = n.reefs.filter((o) => dist(o, n.helm.ship) > 60 && o.y > n.helm.ship.y - 85)[0];
    r.seen = 1;
    hold(n, 2, still);
    return r.seen;
  };
  assert.ok(glow(duo(['phosphore'])) > glow(duo()) + 0.1);
});

test('à quatre mains, deux bons équipiers vont loin, et leur voyage a son propre livre', () => {
  const haul = setOff(['cap', 'glace', 'ys'], 21, true);
  while (haul.leg < 3) {
    const n = leg(haul);
    const bot = makePairBot({ sight: 26, lag: 0.2, seed: 3 + haul.leg });
    while (!n.over && n.time < 160) n.step(DT, bot(n));
    assert.equal(n.over, 'aube', `étape ${haul.leg + 1}`);
    moor(haul, n, ['cap', 'glace', 'ys']);
    equip(haul, haul.offer[0]);
  }
  const data = complete(JSON.parse(JSON.stringify({ settings: { mains: 'quatre' }, tandem: { best: 3, lit: 20, run: haul } })));
  assert.deepEqual([data.tandem.run, data.haul.run], [haul, null]);
  assert.deepEqual(merge(data, complete({ tandem: { best: 5, lit: 31, run: null } }), complete({})).tandem.best, 5);
  // Le bouton, le port et la fin suivent le livre du moment.
  const shown = [];
  const app = { saved: () => data, save: () => {}, world: {}, news: [], rivals: { clear: () => {}, forget: () => {} }, close: () => {}, open: (more) => shown.push(more.maxLives), ui: { haulPort: (o) => shown.push(o.haul.pair), haulEnd: (o) => shown.push(o.best), screen: { querySelector: () => null } } };
  const { actions, finish } = makeHelm(app);
  actions['long-cours']('suite');
  assert.deepEqual([shown[0], app.run.helm.pair, app.run.helm.haul], [hullOf(haul), true, data.tandem.run]);
  finish({ over: 'naufrage', lives: 0, time: 50, helm: { ...home.helm, all: 10, path: { length: 480 }, s: 200 } });
  assert.deepEqual([shown[1], data.tandem.run], [data.tandem, null]);
  data.settings.mains = 'deux';
  actions['long-cours']();
  assert.deepEqual([data.haul.run.pair, data.haul.run.hull, data.tandem.run], [false, HULL, null]);
});
