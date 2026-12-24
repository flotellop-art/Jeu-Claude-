import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, ISLAND_R, boundsFor, MAX_LIVES } from '../js/sim.js';
import { FAMILY, ITCH, MOVED, TIMER, familyEarned, familyOpen, marks, mirrored } from '../js/family.js';
import { BERTH_R, asleep, napping } from '../js/epilogue.js';
import { ringAt } from '../js/bosses.js';
import { KEEPERS } from '../js/keepers.js';
import { modsFrom } from '../js/upgrades.js';
import { SEAS, SEA_IDS, gates } from '../js/seas.js';
import { FEATS } from '../js/feats.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { makeFamilyBot } from '../tools/bot.mjs';

const ASPECTS = [0.42, 0.75, 1.6, 2.2];
const GUESTS = Object.keys(MOVED);
const off = { x: 0, y: 0, held: false, flash: false };
const at = (p) => ({ x: p.x, y: p.y, held: true, flash: false });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const make = (aspect = 0.5, over = {}) => new Night({ seed: 24, night: 7, sea: 'cap', keeper: 'rosalie', mods: modsFrom([], KEEPERS.rosalie), lives: MAX_LIVES, tale: 'famille', bounds: boundsFor(aspect), ...over });
function play(n, input, { seconds = 400, until = () => false, watch = () => {} } = {}) {
  const events = [];
  for (let i = 0; i < seconds / STEP && !n.over && !until(n); i++) {
    n.step(STEP, input(n));
    events.push(...n.takeEvents());
    watch(n);
  }
  return events;
}
const of = (events, type) => events.filter((e) => e.type === type);
// Un invité seul en mer, là où on le veut.
function alone(type, x, y, h = 0) {
  const n = make(1);
  n.tale.next = 99;
  const m = { id: 900, type, x, y, h, v: 0, r: 5, berth: { ...n.marks[type] }, state: 'attend', warm: 1, sleep: 0, t: 0, lit: false, trail: [], restless: [], itch: 0, held: 0, moved: false, tick: 0.1, hop: 0, push: 0, under: 0 };
  n.friends.push(m);
  return [n, m];
}

test('la photo de famille ne s’ouvre qu’une fois les neuf mers sauvées', () => {
  const seas = Object.fromEntries(SEA_IDS.map((id) => [id, { won: 1 }]));
  assert.ok(familyEarned(seas) && familyOpen(seas));
  for (const id of SEA_IDS) assert.ok(!familyOpen({ ...seas, [id]: { won: 0 } }), id);
  gates.open = true;
  const [open, earned] = [familyOpen({ ...seas, cap: { won: 0 } }), familyEarned({ ...seas, cap: { won: 0 } })];
  gates.open = false;
  assert.ok(open && !earned, '« Tout ouvrir » la montre sans la donner');
});

test('elle se joue jusqu’au bout sur tous les écrans, sans rien perdre', () => {
  for (const aspect of ASPECTS) {
    const n = make(aspect);
    const events = play(n, makeFamilyBot(0));
    assert.equal(n.over, 'aube', `écran ${aspect}, acte ${n.tale.act}`);
    assert.ok(n.time < 240, `écran ${aspect} : ${n.time.toFixed(0)} s`);
    assert.equal(n.lives, MAX_LIVES);
    assert.equal(of(events, 'perdu').length, 0);
    assert.deepEqual(of(events, 'ami').map((e) => e.who).sort(), [...GUESTS].sort());
    assert.deepEqual(of(events, 'marque').map((e) => e.placed), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(of(events, 'declic')[0].still, 8, 'une main sûre calme tout le monde');
    assert.deepEqual(of(events, 'seconde').map((e) => e.left), Array.from({ length: TIMER }, (_, i) => TIMER - 1 - i));
    assert.deepEqual(of(events, 'coup').map((e) => e.n), Array.from({ length: 12 }, (_, i) => i + 1));
    for (const e of of(events, 'conte')) assert.ok(e.i === undefined ? FAMILY[e.key] : FAMILY[e.key][e.i], `${e.key} ${e.i}`);
    for (const m of n.friends) assert.ok(dist(m, n.marks[m.type]) < BERTH_R + 1, m.type);
  }
});

test('les huit places tiennent à l’écran, sans se toucher ni gêner le port', () => {
  for (const aspect of [0.4, 0.56, 1, 1.78, 2.4]) {
    const b = make(aspect);
    const all = Object.entries(marks(b));
    assert.deepEqual(all.map(([who]) => who).sort(), [...GUESTS].sort());
    all.forEach(([who, p], i) => {
      assert.ok(Math.abs(p.x) < b.hw - 3 && Math.abs(p.y) < b.hh - 3, `${who} sort de l’écran ${aspect}`);
      assert.ok(Math.hypot(p.x, p.y) > ISLAND_R + 8, `${who} est sur l’île, écran ${aspect}`);
      for (const [other, q] of all.slice(i + 1)) assert.ok(dist(p, q) > 13, `${who} et ${other}, écran ${aspect}`);
    });
  }
});

test('sans lumière, les invités attendent et rien n’avance', () => {
  const n = make(0.5);
  play(n, () => off, { seconds: 120 });
  assert.equal(n.over, null);
  assert.equal(n.tale.act, 'place');
  assert.equal(n.tale.placed, 0);
  assert.equal(n.friends.length, 1, 'le suivant n’arrive qu’une fois le premier placé');
  for (const m of n.friends) assert.ok(Math.abs(m.x) <= n.hw && Math.abs(m.y) <= n.hh);
});

test('chacun se mène à sa façon', () => {
  // Barbe-d'Orage recule devant la lumière.
  let [n, m] = alone('nuee', 26, 0);
  play(n, () => at({ x: m.x - 4, y: m.y }), { seconds: 2 });
  assert.ok(m.x > 30, `poussé jusqu’à ${m.x.toFixed(1)}`);
  // Narcisse suit le reflet : la lumière est à gauche, il va à droite.
  [n, m] = alone('narcisse', 24, -16, -1.5);
  play(n, () => at(mirrored({ x: m.x + 1, y: m.y - 6 })), { seconds: 3 });
  assert.ok(m.y < -20, `${m.y.toFixed(1)}`);
  // La Tortue garde son élan dans le noir.
  [n, m] = alone('tortue', -30, 24);
  play(n, () => at({ x: m.x + 7, y: m.y }), { seconds: 1.5 });
  const x = m.x;
  play(n, () => off, { seconds: 2 });
  assert.ok(m.x > x + 6, `${(m.x - x).toFixed(1)}`);
  // Minuit ne bouge qu'une fois par seconde environ.
  [n, m] = alone('minuit', -30, 26);
  let moving = 0;
  const ticks = of(play(n, () => at({ x: m.x + 7, y: m.y }), { seconds: 4, watch: () => (moving += m.v > 0.5 ? STEP : 0) }), 'cran-minuit').length;
  assert.ok(ticks >= 4 && ticks <= 5, `${ticks} crans`);
  assert.ok(moving < 2, `il avance ${moving.toFixed(1)} s sur 4`);
  // Mille-Anneaux plonge, et la lumière ne le tient plus.
  [n, m] = alone('ver', -34, 26);
  let seen = 0;
  play(n, () => at(m), { seconds: 7, watch: () => { if (m.under > 0.9) { seen++; assert.ok(!m.lit); } } });
  assert.ok(seen > 30);
});

test('celui qu’on n’a pas calmé bouge sur la photo, et ça se lit', () => {
  const bot = makeFamilyBot(0);
  const n = make(1);
  const events = play(n, (night) => (night.tale.act === 'pose' ? off : bot(night)));
  assert.equal(n.over, 'aube', 'la nuit finit quand même');
  assert.equal(of(events, 'declic')[0].still, 0);
  assert.equal(of(events, 'bouge').length, 8);
  assert.deepEqual([...n.tale.moved].sort(), [...GUESTS].sort());
  assert.ok(of(events, 'conte').some((e) => e.key === 'vivante'));
  // On a le temps de les calmer tous : jamais plus de trois à la fois.
  let most = 0;
  const calm = make(1);
  play(calm, makeFamilyBot(0), { watch: () => (most = Math.max(most, calm.friends.filter((m) => m.itch > 0).length)) });
  assert.ok(most <= Math.ceil(ITCH), `${most} à la fois`);
});

test('ce qu’on voit bouger tient dans la légende de la photo', () => {
  assert.equal(new Set(Object.values(MOVED)).size, 8);
  for (const words of Object.values(MOVED)) assert.ok(words.length <= 60 && !/['"]/.test(words), words);
  for (const [key, words] of Object.entries(FAMILY)) for (const w of [words].flat()) assert.ok(!/['"]/.test(w), key);
});

test('la fin est gardée, voyage d’un appareil à l’autre et donne deux exploits', () => {
  assert.deepEqual(complete({}).family, { won: 0, best: 0 });
  assert.deepEqual(complete({ family: { won: 2, best: 7 } }).family, { won: 2, best: 7 });
  const both = merge(complete({ family: { won: 1, best: 8 } }), complete({ family: { won: 2, best: 5 } }));
  assert.deepEqual(both.family, { won: 2, best: 8 });
  for (const id of ['famille', 'immobiles']) assert.ok(FEATS.some((f) => f.id === id), id);
});

test('après la photo, les huit maîtres dorment près du phare', () => {
  for (const wide of [false, true]) {
    for (const id of SEA_IDS) {
      const list = napping(id, wide, true);
      assert.equal(list.length, SEAS[id].boss === 'tour' ? 0 : 1, id);
      for (const m of list) assert.ok(Math.hypot(m.x, m.y) > ISLAND_R + 2, id);
    }
    assert.deepEqual(napping('tous', wide, true).map((m) => m.type).sort(), [...GUESTS].sort());
    assert.equal(napping('sable', wide).length, 0, 'pas avant');
  }
  // Mille-Anneaux dort en rond, tous ses anneaux dans son cercle.
  const m = asleep('ver', 30, 10, 0);
  for (let i = 0; i <= 9; i++) assert.ok(dist(ringAt(m, i), { x: 30, y: 10 }) < BERTH_R, `anneau ${i}`);
});
