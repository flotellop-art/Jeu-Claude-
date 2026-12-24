import test from 'node:test';
import assert from 'node:assert/strict';
import { ISSUES_MOST, ODDITIES, edition, issueOf, newsOf, readIssue } from '../js/gazette.js';
import { light } from '../js/press.js';
import { SEA_IDS, WEATHER } from '../js/seas.js';
import { KEEPERS } from '../js/keepers.js';
import { VISITORS } from '../js/visitors.js';
import { SHIPS } from '../js/nights.js';
import { FLEET } from '../js/fleet.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { makeRng } from '../js/rng.js';
import { MEETS, shotKey } from '../js/safari.js';
import { Night, boundsFor } from '../js/sim.js';
import { modsFrom } from '../js/upgrades.js';

const CAUSES = ['recif', 'ombre', 'kraken', 'phalene', 'abordage', 'tourbillon', 'pirate', 'foudre', 'gel', 'lave', 'murene', 'sables', 'scorpion', 'fente', 'double', 'gerris', 'pignon', 'souris', 'coucou', 'toit', 'inconnue'];
const weathers = Object.keys(WEATHER);
const people = Object.keys(VISITORS);
const kinds = Object.keys(SHIPS);

// Une partie au hasard, de une à vingt-cinq nuits.
function randomRun(seed) {
  const rand = makeRng(seed);
  const won = rand() < 0.4;
  const night = won ? 7 : 1 + Math.floor(rand() * 25);
  const hull = () => rand.pick(FLEET).name;
  const stats = { saved: Math.floor(rand() * 90), lost: won && rand() < 0.5 ? 0 : Math.floor(rand() * 20), kills: Math.floor(rand() * 70) };
  const news = Array.from({ length: night }, () => ({
    w: rand.pick(weathers), s: Math.floor(rand() * 12), l: Math.floor(rand() * 3), k: Math.floor(rand() * 9), r: rand() < 0.2 ? Math.floor(rand() * 4) : 0,
    x: rand() < 0.4 ? [[hull(), rand.pick(CAUSES)]] : [], b: rand() < 0.8 ? [hull(), rand.pick(kinds)] : null, v: rand() < 0.4 ? rand.pick(people) : '', o: rand() < 0.2 ? rand.pick(Object.keys(ODDITIES)) : '',
  }));
  return [{ sea: rand.pick(SEA_IDS), keeper: rand.pick(Object.keys(KEEPERS)), night, score: Math.floor(rand() * 90000), stats, seed, news }, won];
}
const print = (seed) => {
  const [run, won] = randomRun(seed);
  const more = [{}, {}, { kind: 'tour', night: won ? 8 : seed % 8 }, { kind: 'rush', night: won ? 5 : seed % 5, time: seed }][seed % 4];
  return readIssue(issueOf(run, { won, at: 1000 + seed, day: '2026-12-24', no: seed, ...more }));
};
const words = (p) => [p.title, p.deck, p.lead, ...p.columns.flat(), ...p.figures.flat(), p.place, p.price, p.caption, ...p.ads, p.sky, ...p.stars.flat()];

test('mille éditions se lisent : rien ne manque, rien ne dépasse', () => {
  for (let seed = 1; seed <= 1000; seed++) {
    const page = edition(print(seed));
    for (const w of words(page)) {
      assert.ok(typeof w === 'string' && w.length > 0, `graine ${seed}`);
      assert.doesNotMatch(w, /undefined|NaN|null|\{|\}|\[object/, `graine ${seed} : ${w}`);
      assert.doesNotMatch(w, /['"]/, `guillemets droits : ${w}`);
    }
    assert.equal(page.columns.length, 3);
    assert.equal(new Set(page.columns.map(([, text]) => text)).size, 3, `graine ${seed}`);
    assert.ok(page.title.length <= 44, page.title);
    for (const [head, text] of page.columns) assert.ok(head.length <= 34 && text.length <= 190, `${head} : ${text.length} signes`);
  }
});

test('la même édition se réécrit toujours pareille, même après la sauvegarde', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const issue = print(seed);
    const again = readIssue(JSON.parse(JSON.stringify(issue)));
    assert.deepEqual(again, issue);
    assert.deepEqual(edition(again), edition(issue));
  }
});

test('une édition abîmée est refusée, ou réparée', () => {
  for (const raw of [null, 3, 'x', [], {}, { sea: 'cap' }, { sea: 'cap', keeper: 'rosalie', day: 'hier' }, { sea: '__proto__', keeper: 'rosalie', day: '2026-12-24' }]) assert.equal(readIssue(raw), null);
  const odd = readIssue({ sea: 'cap', keeper: 'nour', day: '2026-12-24', at: 'x', news: [null, { w: '<b>', x: [['<img>', 3], 4], b: 'x', v: 'constructor' }], score: -4, night: NaN });
  for (const w of words(edition(odd))) assert.doesNotMatch(w, /undefined|NaN|[<>]/, w);
});

test('la Tournée et la Grande Veille ont leur une à elles', () => {
  const [run] = randomRun(4);
  const page = (more) => edition(readIssue(issueOf(run, { won: false, at: 1, day: '2026-12-24', no: 1, ...more })));
  assert.match(page({ kind: 'tour', night: 0 }).lead, /avant son premier phare/);
  assert.match(page({ kind: 'tour', night: 1 }).lead, /après 1 phare rallumé\./);
  assert.match(page({ kind: 'tour', night: 5 }).lead, /après 5 phares rallumés\./);
  const veille = page({ kind: 'rush', night: 3, time: 125 });
  assert.match(veille.lead, /3 maîtres sur cinq/);
  assert.deepEqual(veille.figures.slice(0, 2), [['Maîtres renvoyés', '3 sur 5'], ['Temps', '2:05']]);
  assert.equal(page({ kind: 'constructor' }).place, page({}).place);
});

test('une vraie nuit donne ses nouvelles', () => {
  const night = new Night({ sea: 'cap', night: 2, seed: 5, lives: 3, mods: modsFrom([]), bounds: boundsFor(0.6) });
  const ships = new Map([[1, { type: 'barque', end: 'port' }], [2, { type: 'cargo', end: 'port' }], [3, { type: 'voilier', end: 'perdu', cause: 'kraken' }], [4, { type: 'barque', end: 'port' }]]);
  const names = { 1: 'La Mouette', 2: 'Le Gros Louis', 3: 'Bel Air' };
  const it = newsOf(night, ships, (id) => names[id], 'chat', 'troupeau');
  assert.deepEqual(it.x, [['Bel Air', 'kraken']]);
  assert.deepEqual(it.b, ['Le Gros Louis', 'cargo']); // le plus gros, et seulement ceux qui ont un nom
  assert.deepEqual([it.v, it.o], ['chat', 'troupeau']);
  // Ce que l'imprévu a laissé derrière lui a sa brève, une seule fois.
  const alone = readIssue(issueOf({ sea: 'cap', keeper: 'nour', night: 3, score: 1, stats: { saved: 3, lost: 1, kills: 0 }, seed: 4, news: [{ w: 'calme', o: 'troupeau' }, { w: 'calme', o: 'troupeau' }, { w: 'calme', o: 'toString' }] }, { won: false, at: 1, day: '2026-12-24', no: 1 }));
  assert.deepEqual(edition(alone).columns.filter(([head]) => head === ODDITIES.troupeau[0]).length, 1);
});

test('le kiosque garde douze éditions, et réunit celles de deux appareils', () => {
  const shelf = (from) => Object.assign(complete({}), { press: Array.from({ length: 9 }, (_, i) => print(from + 9 - i)) });
  const [a, b] = [complete(shelf(0)), complete(shelf(5))];
  const both = merge(a, b, null).press;
  assert.equal(both.length, ISSUES_MOST);
  assert.deepEqual(both.map((it) => it.at), Array.from({ length: 12 }, (_, i) => 1014 - i));
  assert.deepEqual(merge(b, a, null).press, both);
});

test('le code à copier laisse les journaux derrière lui', () => {
  const data = Object.assign(complete({}), { press: [print(1)] });
  data.seas.cap.run = { night: 3, news: [{ w: 'calme' }] };
  const out = light(data);
  assert.equal(out.press, undefined);
  assert.equal(out.seas.cap.run.news, undefined);
  assert.equal(out.seas.cap.run.night, 3);
  assert.deepEqual(complete(out).press, []);
});

test('une photo livrée a son édition spéciale, quel que soit le sujet', () => {
  const titles = new Set();
  for (const [sea, list] of Object.entries(MEETS)) {
    for (const { id } of list) {
      for (const keeper of Object.keys(KEEPERS)) {
        const issue = readIssue({ kind: 'une', shot: shotKey(sea, id), sea, keeper, won: true, at: 1, day: '2026-12-24', no: 3, night: 2, saved: 12, score: 31, seed: titles.size * 7 + keeper.length });
        assert.deepEqual(readIssue(JSON.parse(JSON.stringify(issue))), issue);
        const page = edition(issue);
        for (const w of words(page)) {
          assert.ok(typeof w === 'string' && w.length > 0, id);
          assert.doesNotMatch(w, /undefined|NaN|\bnull\b|['"]/, `${id} : ${w}`);
        }
        assert.ok(page.title.length <= 44 && page.lead.length <= 330, `${id} : ${page.lead.length} signes`);
        assert.equal(new Set(page.columns.map(([head]) => head)).size, 3);
        titles.add(page.title);
      }
    }
  }
  assert.equal(titles.size, new Set(Object.values(MEETS).flat().map((m) => m.id)).size, 'un titre par sujet');
  assert.equal(readIssue({ kind: 'une', shot: 'cap-licorne', sea: 'cap', keeper: 'nour', day: '2026-12-24' }), null);
});
