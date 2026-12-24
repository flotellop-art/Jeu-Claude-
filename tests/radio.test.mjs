// « Radio-Port » : les disques, l'ordre où ils passent, le lecteur, et les boutons de l'écran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DISCS, ORDERS, after, collection, homemade, owned, shelf, wayTo } from '../js/discs.js';
import { Reader } from '../js/reader.js';
import { makeRadio } from '../js/radio.js';
import { SEA_IDS } from '../js/seas.js';
import { SONG_IDS, songOf, unroll } from '../js/songs.js';
import { drawAir } from '../js/airs.js';
import { complete, load, saved } from '../js/save.js';

const everything = () => {
  const data = complete({});
  for (const id of SEA_IDS) data.seas[id].won = 1;
  for (const d of DISCS) if (d.gala) data.nights[d.gala] = 1;
  return data;
};

test('chaque mer a quatre faces, et chaque disque a de quoi remplir sa pochette', () => {
  assert.equal(new Set(DISCS.map((d) => d.id)).size, DISCS.length);
  for (const sea of SEA_IDS) assert.equal(DISCS.filter((d) => d.room === sea).length, 4, sea);
  assert.equal(DISCS.filter((d) => d.song).length, SONG_IDS.length);
  for (const d of DISCS) {
    assert.ok(d.name && d.by && !/['"]/.test(d.name + d.text + d.by), d.id);
    assert.ok(d.text.length < 100 && /[.?]$/.test(d.text), d.id);
    assert.ok(d.secs > 25 && d.secs < 130, `${d.id} : ${d.secs} s`);
  }
});

test('un disque se gagne en jouant, et dit comment', () => {
  const fresh = complete({});
  assert.deepEqual(collection(fresh).filter((d) => d.room === 'cap').map((d) => d.id), ['cap-titre', 'cap-nuit', 'cap-aube']);
  assert.ok(!collection(fresh).some((d) => d.sea === 'meca' || d.gala));
  for (const d of DISCS) if (!owned(d, fresh)) assert.ok(!/undefined/.test(wayTo(d, fresh)) && wayTo(d, fresh), d.id);
  assert.equal(wayTo(DISCS.find((d) => d.id === 'cap-boss'), fresh), 'Vaincs d’abord son maître');
  const all = everything();
  assert.equal(collection(all).length, DISCS.length);
  // Les airs du joueur s'ajoutent au bout, même ceux d'une mer qu'il n'a pas encore.
  fresh.airs = [{ ...drawAir(3), sea: 'meca' }];
  const [mine] = homemade(fresh);
  assert.deepEqual([mine.sea, owned(mine, fresh), shelf(fresh).length], ['cap', true, DISCS.length + 1]);
});

test('à la suite, au hasard, en arrière', () => {
  const list = collection(everything());
  const first = list[0];
  let at = first;
  for (let i = 0; i < list.length; i++) at = after(list, at.id, 'suite');
  assert.equal(at, first, 'la suite fait le tour');
  assert.equal(after(list, first.id, 'suite', { step: -1 }), list.at(-1));
  for (let i = 0; i < 40; i++) assert.notEqual(after(list, first.id, 'hasard', { rand: () => i / 40 }), first);
  assert.equal(after([first], first.id, 'hasard'), first, 'un seul disque tourne tout seul');
  assert.equal(after([], '', 'suite'), null);
});

test('le lecteur joue chaque note et chaque mesure une fois, même repris en route', () => {
  for (const song of SONG_IDS.map(songOf)) {
    const { notes, bars, length } = unroll(song);
    const heard = { chante: 0, mesure: 0 };
    let late = 0;
    const reader = new Reader(song, -0.3);
    const sound = { event: (e) => { heard[e.type]++; late = Math.min(late, e.wait ?? e.notes[0].at); } };
    while (reader.t < length) reader.step(1 / 60, sound);
    assert.deepEqual(heard, { chante: notes.length, mesure: bars.length }, song.id);
    assert.equal(late, 0);
    const half = new Reader(song, length / 2);
    assert.ok(half.note > 0 && half.note < notes.length && half.bar > 0, song.id);
  }
});

// Un jeu de carton : ce que la radio lui demande, noté dans l'ordre.
function bench(data) {
  load(data);
  const log = [];
  const said = (name) => (...a) => log.push([name, ...a]);
  let html = '';
  const app = {
    mode: 'titre', canvas: { classList: { add: () => {}, remove: () => {} } }, leave: said('sortie'),
    world: { seaId: 'cap', pulse: 0, dawnGoal: 0, setSea(id) { this.seaId = id; } },
    sound: { hidden: said('coupe'), lift: said('aiguille'), scene: said('scene'), event: () => {}, loud: () => 0.5 },
    ui: { legend: (t) => (html = t), show: (_, t) => (html = t), voice: (_, t) => t, jumps: () => '', watchJumps: () => {}, screen: { classList: { toggle: () => {} }, querySelector: () => null } },
  };
  return { app, log, radio: makeRadio(app), html: () => html };
}
const scenes = (log) => log.filter(([n]) => n === 'scene').map(([, name, sea]) => `${name} ${sea}`);

test('la radio enchaîne ses disques et rend l’accueil comme elle l’a trouvé', async () => {
  const { app, log, radio, html } = bench(complete({}));
  radio.actions.radio();
  assert.equal(app.mode, 'radio');
  assert.match(html(), /14 disques sur 59/);
  assert.equal(saved().seen.radio, true);
  radio.actions.disque('cap-titre');
  assert.match(html(), /La valse du port/);
  for (let t = 0; t < 70; t += 0.05) radio.step(0.05);
  assert.deepEqual(scenes(log), ['titre cap', 'nuit cap']);
  assert.ok(app.world.pulse > 0.4);
  radio.step(0.05);
  radio.actions['disque-pause']();
  assert.equal(radio.still, true);
  const before = html();
  for (let t = 0; t < 200; t += 0.05) radio.step(0.05);
  assert.equal(html(), before, 'en pause, rien ne passe');
  assert.ok(app.world.pulse < 0.01);
  radio.actions['disque-ordre']('boucle');
  radio.actions['disque-ordre']('constructor');
  assert.equal(saved().settings.disques, 'boucle');
  radio.actions['disque-pause']();
  for (let t = 0; t < 80; t += 0.05) radio.step(0.05);
  assert.deepEqual(scenes(log), ['titre cap', 'nuit cap', 'nuit cap']);
  assert.equal(radio.back(), true); // la mer, puis la liste, puis le carnet
  assert.match(html(), /Sur le plateau/);
  assert.equal(radio.back(), true);
  assert.deepEqual([app.mode, app.world.pulse, radio.still, log.at(-1)[0], scenes(log).at(-1)], ['titre', 0, false, 'sortie', 'titre cap']);
  assert.equal(radio.back(), false);
});

test('tous les disques passent, et l’écran les nomme', () => {
  const data = everything();
  data.airs = [drawAir(1)];
  const { app, radio, html } = bench(data);
  radio.actions.radio();
  assert.doesNotMatch(html(), /class="ferme"|undefined|NaN/);
  for (const d of shelf(saved())) {
    radio.actions.disque(d.id);
    assert.ok(html().includes(d.name) && !/undefined|NaN/.test(html()), d.id);
    radio.step(0.4);
  }
  for (const id of Object.keys(ORDERS)) {
    radio.actions['disque-ordre'](id);
    for (const step of ['1', '-1', '1']) radio.actions['disque-saut'](step);
  }
  radio.actions['radio-fin']();
  assert.equal(app.mode, 'titre');
});
