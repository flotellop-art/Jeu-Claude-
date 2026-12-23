import test from 'node:test';
import assert from 'node:assert/strict';
import { FINDS, LEVELS, PRICE, ROWS, STOPS, ahead, chart, chartOf, has, landed, logTour, newTour, phase, sail, settleMeeting, stopOf, take, tourLives, tourMods, tourOffer, tourOpen, tourSeas, tourTwist, work } from '../js/tour.js';
import { MEETINGS, MEETING_IDS, meet } from '../js/meetings.js';
import { VIGNETTES } from '../js/vignettes.js';
import { ICONS } from '../js/icons.js';
import { SEAS, SEA_IDS } from '../js/seas.js';
import { nightPlan } from '../js/nights.js';
import { SPECIAL_IDS } from '../js/specials.js';
import { BASE_MODS, modsFrom } from '../js/upgrades.js';
import { visitFor, answer } from '../js/visitors.js';
import { COATS } from '../js/paint.js';
import { KEEPERS } from '../js/keepers.js';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { complete } from '../js/save.js';
import { playTour } from '../tools/bot.mjs';

const three = ['cap', 'glace', 'feu'];
const seeds = Array.from({ length: 300 }, (_, i) => i * 7919 + 3);
const seasFor = (i) => [three, ['cap', 'glace', 'feu', 'ys'], SEA_IDS][i % 3];
const quiet = (s) => !STOPS[s.kind].night;
// Une partie à une étape donnée, sans jouer les nuits d'avant.
const start = (seed = 5) => {
  const run = newTour(seed, 'rosalie', 5, three);
  run.tour.pick = null;
  return run;
};
const dawn = (run, over = 'aube', more = {}) => landed(run, { over, score: 100, lives: run.lives, combo: 0, flash: 0, saved: 5, lost: 0, kills: 1, ...more }, 5);
const until = (run, kind) => {
  // Prend la première route qui mène à une étape de ce genre.
  const { stops, at } = chartOf(run);
  const reach = (s) => s.kind === kind || s.to.some((id) => reach(at[id]));
  if (!stops.some((s) => s.row === 1 && reach(s))) return null;
  for (;;) {
    const stop = sail(run, ahead(run).find(reach).id);
    if (stop.kind === kind) return stop;
    if (run.tour.out) dawn(run);
    Object.assign(run, { dawn: null, visit: null });
    Object.assign(run.tour, { pick: null, port: null, meeting: null });
  }
};

test('chaque carte a sept rangs, un vrai choix à chacun, et mène au maître', () => {
  seeds.forEach((seed, i) => {
    const { cols, stops, at, master } = chart(seed, seasFor(i));
    assert.equal(new Set(cols).size, cols.length);
    for (let row = 1; row <= ROWS; row++) assert.ok(stops.filter((s) => s.row === row).length >= 2, `rang ${row}, graine ${seed}`);
    for (const s of stops) {
      assert.equal(s.sea, cols[s.col]);
      if (s === master) continue;
      assert.ok(s.to.length, `${s.id} ne mène nulle part`);
      if (s.row > 1) assert.ok(stops.some((o) => o.to.includes(s.id)), `${s.id} est coupée du reste`);
      for (const id of s.to) {
        assert.equal(at[id].row, s.row + 1);
        if (id !== 'maitre') assert.ok(Math.abs(at[id].col - s.col) <= 1);
      }
      if (s.row === 1) assert.equal(s.kind, 'nuit');
      if (s.row === ROWS) assert.equal(s.kind, 'escale');
    }
  });
});

test('les routes ne se croisent jamais', () => {
  seeds.forEach((seed, i) => {
    const { stops, at } = chart(seed, seasFor(i));
    for (const a of stops) for (const b of stops) {
      if (a.row !== b.row || a.col >= b.col || a.row === ROWS) continue;
      for (const x of a.to) for (const y of b.to) assert.ok(at[x].col <= at[y].col, `${a.id}>${x} croise ${b.id}>${y}`);
    }
  });
});

test('jamais deux étapes sans nuit à la suite, et de quoi choisir sur chaque carte', () => {
  const count = {};
  seeds.forEach((seed, i) => {
    const { stops, at } = chart(seed, seasFor(i));
    for (const s of stops) {
      if (quiet(s)) for (const id of s.to) assert.ok(!quiet(at[id]), `${s.id} puis ${id}, graine ${seed}`);
      count[s.kind] = (count[s.kind] ?? 0) + 1;
    }
    for (const kind of ['epave', 'grande', 'gros']) assert.ok(stops.some((s) => s.kind === kind), `pas de ${kind}, graine ${seed}`);
  });
  assert.ok(count.voile > 250);
  assert.ok(count.lueur > 450);
});

test('chaque étape a un nom à elle, un ciel de sa mer et une robe connue', () => {
  seeds.forEach((seed, i) => {
    const { stops } = chart(seed, seasFor(i));
    const names = stops.filter((s) => !['voile', 'lueur', 'maitre'].includes(s.kind)).map((s) => s.name);
    assert.ok(names.every(Boolean), `sans nom, graine ${seed}`);
    assert.equal(new Set(names).size, names.length);
    for (const s of stops.filter((o) => !quiet(o))) {
      assert.ok(COATS.some((c) => c.id === s.coat));
      const plan = nightPlan(seed, s.level, s.sea, { weather: s.weather });
      assert.equal(plan.weather, s.weather);
      if (s.kind === 'grande') assert.ok(SPECIAL_IDS.includes(s.weather) && plan.special === s.weather);
      else assert.equal(plan.special, null);
      assert.equal(plan.boss, s.kind === 'maitre' ? SEAS[s.sea].boss : undefined);
    }
  });
});

test('une graine redonne la même carte, une autre en donne une autre', () => {
  assert.deepEqual(chart(42, SEA_IDS), chart(42, SEA_IDS));
  assert.notDeepEqual(chart(42, SEA_IDS).stops, chart(43, SEA_IDS).stops);
});

test('elle s’ouvre au premier maître vaincu et ne passe que par des mers ouvertes', () => {
  const seas = Object.fromEntries(SEA_IDS.map((id) => [id, { won: 0 }]));
  assert.equal(tourOpen(seas), false);
  seas.glace.won = 1;
  assert.equal(tourOpen(seas), true);
  assert.deepEqual(tourSeas(seas), SEA_IDS.filter((id) => !['bout', 'ciel', 'sable', 'miroir'].includes(id)), 'le Bout du monde, les nuages, les sables et le miroir attendent encore');
});

test('on part avec une trouvaille, puis on suit les routes', () => {
  const run = newTour(5, 'rosalie', 5, three);
  assert.equal(phase(run), 'trouvaille');
  assert.equal(run.tour.pick.length, 3);
  assert.equal(sail(run, ahead(run)[0].id), null, 'pas avant d’avoir choisi');
  assert.equal(take(run, 'inconnue'), false);
  assert.ok(take(run, run.tour.pick[0]));
  run.tour.finds = [];
  assert.equal(phase(run), 'carte');
  assert.ok(ahead(run).every((s) => s.row === 1));
  assert.equal(sail(run, '5-0'), null, 'trop loin');
  const stop = sail(run, ahead(run)[0].id);
  assert.equal(phase(run), 'nuit');
  assert.equal(run.sea, stop.sea);
  assert.equal(run.night, LEVELS[0]);
  assert.equal(dawn(run), 'suite');
  assert.equal(phase(run), 'aube');
  assert.equal(tourOffer(run, 5).length, 3);
  run.dawn = null;
  assert.equal(phase(run), 'carte');
  assert.deepEqual(ahead(run).map((s) => s.id), stop.to);
});

test('le sextant ouvre toutes les étapes du rang suivant, mais pas le maître', () => {
  const run = start();
  run.tour.finds = ['sextant'];
  sail(run, ahead(run)[0].id);
  dawn(run);
  run.dawn = null;
  assert.equal(ahead(run).length, chartOf(run).stops.filter((s) => s.row === 2).length);
  run.tour.path = Array.from({ length: ROWS }, (_, i) => chartOf(run).stops.find((s) => s.row === i + 1).id);
  assert.deepEqual(ahead(run).map((s) => s.id), ['maitre']);
});

test('le gros temps donne une trouvaille, une grande nuit deux cartes, une épave son coffre', () => {
  const kinds = { gros: 0, grande: 0, epave: 0 };
  for (const seed of seeds.slice(0, 20)) for (const kind of Object.keys(kinds)) {
    const run = start(seed);
    if (!until(run, kind)) continue;
    kinds[kind] += 1;
    if (kind === 'epave') {
      assert.equal(phase(run), 'trouvaille');
      assert.equal(run.tour.pick.length, 3);
      continue;
    }
    dawn(run);
    assert.equal(phase(run), 'aube');
    assert.equal(run.dawn.of, kind === 'grande' ? 2 : 1);
    run.dawn = null;
    assert.equal(phase(run), kind === 'gros' ? 'trouvaille' : 'carte');
  }
  assert.ok(Object.values(kinds).every((n) => n > 10));
});

test('à l’escale, on fait une chose, ou deux avec des sardines', () => {
  const seed = seeds.find((s) => until(start(s), 'escale')?.row < ROWS);
  const at = (finds = []) => {
    const run = start(seed);
    run.tour.finds = finds;
    until(run, 'escale');
    Object.assign(run, { lives: 2, tokens: 0 });
    return run;
  };
  let run = at();
  assert.equal(phase(run), 'escale');
  assert.equal(work(run, 'acheter', 5), false, 'sans jetons');
  assert.ok(work(run, 'reparer', 5));
  assert.equal(run.lives, 4);
  assert.equal(phase(run), 'carte');
  run = at(['sardines']);
  run.tokens = PRICE;
  assert.ok(work(run, 'acheter', 5));
  assert.equal(run.tokens, 0);
  assert.equal(phase(run), 'trouvaille');
  take(run, run.tour.pick[0]);
  assert.equal(phase(run), 'escale');
  assert.equal(work(run, 'acheter', 5), false);
  assert.ok(work(run, 'forger', 5));
  assert.equal(phase(run), 'aube');
  run.dawn = null;
  assert.equal(phase(run), 'carte');
  run = at();
  run.lives = 5;
  assert.equal(work(run, 'reparer', 5), false, 'rien à réparer');
});

test('une voile amène toujours quelqu’un, sauf l’horloger et son baromètre', () => {
  let met = 0;
  for (const seed of seeds.slice(0, 80)) {
    const run = start(seed);
    const stop = until(run, 'voile');
    if (!stop) continue;
    run.visit = visitFor(run, { maxLives: 5 }, true);
    assert.ok(run.visit, `personne, graine ${seed}`);
    assert.notEqual(run.visit.deal, 'barometre');
    assert.equal(phase(run), 'visite');
    answer(run, run.visit, 1, { maxLives: 5 });
    met += 1;
  }
  assert.ok(met > 30);
});

test('une lueur est une rencontre : un choix, sa conséquence, puis la route', () => {
  const seen = new Set();
  for (const seed of seeds.slice(0, 120)) {
    const run = start(seed);
    [run.owned, run.tour.finds] = [['lentille'], ['bourse']];
    if (!until(run, 'lueur')) continue;
    assert.equal(phase(run), 'rencontre');
    const { id } = run.tour.meeting;
    seen.add(id);
    const i = MEETINGS[id].choices.findIndex((c) => !c.can || c.can(run, 5));
    assert.ok(settleMeeting(run, i, 5));
    assert.ok(run.tour.meeting.after.length > 20);
    assert.equal(settleMeeting(run, i, 5), false, 'on ne choisit qu’une fois');
    assert.equal(phase(run), 'rencontre', 'on lit la suite avant le cadeau');
    run.tour.meeting = null;
    assert.ok(['aube', 'trouvaille', 'carte'].includes(phase(run)));
  }
  assert.ok(seen.size >= MEETING_IDS.length - 1, [...seen].join(' '));
});

test('chaque choix d’une rencontre se lit, se paie et ne coule personne', () => {
  for (const [id, { title, text, make, choices }] of Object.entries(MEETINGS)) {
    assert.ok(VIGNETTES[id] && title && text.length < 190, id);
    choices.forEach((c, i) => {
      assert.ok(ICONS[c.icon], `${id} ${i}`);
      let done = 0;
      for (const seed of seeds.slice(0, 40)) for (const [lives, tokens, flash] of [[1, 0, 0], [1, 3, 1], [3, 1, 0], [5, 2, 1]]) {
        const run = start(seed);
        run.tour.path = ['1-0', '2-0'];
        Object.assign(run, { lives, tokens, flash, owned: ['lentille', 'lentille'] });
        run.tour.finds = ['sardines', 'poupe'];
        run.tour.meeting = { id, args: make ? make(run, Object.assign(() => 0.4, { pick: (l) => l[0] })) : {} };
        assert.ok(run.tour.meeting.args, id);
        const said = [c.gain(run.tour.meeting.args), c.cost?.(run.tour.meeting.args, run, (f) => f) ?? 'rien'];
        assert.ok(said.every((s) => s && !/undefined|NaN/.test(s)), `${id} ${i} ${said}`);
        const before = [run.lives, run.tokens, run.owned.length, run.tour.finds.length];
        if (!settleMeeting(run, i, 5)) {
          assert.deepEqual([run.lives, run.tokens, run.owned.length, run.tour.finds.length], before);
          continue;
        }
        done += 1;
        assert.ok(run.lives >= 1 && run.lives <= 5 && run.tokens >= 0, `${id} ${i}`);
        assert.ok(!/undefined|NaN/.test(run.tour.meeting.after));
      }
      assert.ok(done > 0, `${id} ${i} jamais possible`);
    });
    assert.ok(choices.some((c) => !c.can), `${id} : toujours une issue`);
  }
});

test('on ne revoit une rencontre qu’après toutes les autres', () => {
  for (const seed of seeds.slice(0, 40)) {
    const run = start(seed);
    run.owned = ['lentille'];
    run.tour.finds = ['bourse'];
    const ids = MEETING_IDS.map((_, i) => ((run.tour.path = Array(i).fill('x')), meet(run).id));
    assert.equal(new Set(ids).size, MEETING_IDS.length);
  }
});

test('ce qu’on promet en route vaut pour la nuit suivante, pas pour les autres', () => {
  const run = start();
  sail(run, ahead(run)[0].id);
  run.tour.next = { foes: 0.5, ships: 3 };
  assert.equal(tourTwist(null, run).foes, 0.5);
  assert.equal(tourTwist(null, run).ships, 3);
  const far = chartOf(run).stops.find((s) => s.row === 5 && s.kind === 'nuit');
  assert.equal(tourTwist(null, run, far).ships, 0, 'une étape lointaine n’est pas la nuit suivante');
  dawn(run);
  run.dawn = null;
  assert.equal(run.tour.next, null);
});

test('les trouvailles font ce qu’elles disent', () => {
  const run = start();
  sail(run, ahead(run)[0].id);
  const with_ = (...ids) => ((run.tour.finds = ids), run);
  const mods = (...ids) => tourMods({ ...BASE_MODS }, with_(...ids));
  assert.equal(mods('tricorne').burn, 2);
  assert.equal(tourTwist(null, with_('tricorne')).foes, 1.5);
  assert.equal(mods('moulin').recharge, 2);
  assert.equal(mods('grelot').mercy, 1);
  assert.ok(mods('loupe').spot > 1.3 && mods('loupe').swing < 1);
  assert.equal(tourTwist({ ships: 5 }, with_('pavillon')).ships, 2);
  assert.equal(tourLives(5, with_('poupe')), 6);
  run.dawn = {};
  assert.equal(tourOffer(with_('jumelles'), 5).length, 4);
  run.dawn = null;
  const fresh = start();
  fresh.tour.pick = ['poupe'];
  take(fresh, 'poupe');
  assert.equal(fresh.lives, 6);
  fresh.tour.finds.push('bourse');
  sail(fresh, ahead(fresh)[0].id);
  assert.equal(fresh.tokens, 1);
  fresh.tour.finds.push('calfat');
  fresh.lives = 3;
  assert.equal(dawn(fresh), 'suite');
  assert.equal(fresh.lives, 4);
  assert.equal(new Set(FINDS.map((f) => f.id)).size, 12);
  assert.ok(has(fresh, 'calfat') && !has(fresh, 'loupe'));
});

test('le grelot pardonne un seul naufrage par nuit', () => {
  const mods = { ...modsFrom([], KEEPERS.rosalie), mercy: 1 };
  const n = new Night({ seed: 1, night: 3, sea: 'cap', mods, lives: 3, bounds: boundsFor(0.5) });
  for (let t = 0; t < 200 && n.lost < 2; t += STEP) n.step(STEP, { x: 0, y: 0, held: false, flash: false });
  const wrecks = n.takeEvents().filter((e) => e.type === 'perdu');
  assert.deepEqual(wrecks.map((e) => e.spared), [true, false]);
  assert.equal(n.lives, 2);
});

test('le livre de bord garde le record, la victoire et les trouvailles', () => {
  const book = complete({ tour: { won: 1, best: 900, finds: { loupe: 1 } } }).tour;
  assert.equal(book.stage, 0);
  const run = start();
  run.tour.finds = ['calfat'];
  sail(run, ahead(run)[0].id);
  run.score = 1000;
  book.run = {};
  assert.equal(logTour(book, run, false), true);
  assert.deepEqual([book.best, book.won, book.stage, book.run], [1000, 1, 0, null]);
  assert.deepEqual(book.finds, { loupe: 1, calfat: 1 });
  Object.assign(run, { score: 500, force: 2 });
  assert.equal(logTour(book, run, true), false);
  assert.deepEqual([book.best, book.won, book.stage, book.wind], [1000, 2, ROWS + 1, 2]);
});

test('une partie enregistrée puis relue reprend au même endroit', () => {
  const run = start();
  sail(run, ahead(run)[0].id);
  dawn(run);
  const copy = JSON.parse(JSON.stringify(run));
  assert.equal(phase(copy), 'aube');
  assert.deepEqual(tourOffer(copy, 5), tourOffer(run, 5));
  copy.dawn = null;
  assert.deepEqual(ahead(copy).map((s) => s.id), stopOf(run).to);
});

test('un habitué termine des Tournées, et chaque nuit rejouée est la même', () => {
  const runs = [1, 2, 3].map((i) => playTour({ seed: 4000 + i, skill: 1 }));
  assert.ok(runs.some((r) => r.won));
  assert.ok(runs.filter((r) => r.won).every((r) => r.tour.path.length === ROWS + 1));
  assert.deepEqual(playTour({ seed: 4001, skill: 1 }), runs[0]);
});
