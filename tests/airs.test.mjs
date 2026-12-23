import test from 'node:test';
import assert from 'node:assert/strict';
import { AIRS_MOST, BANDS, BARS, FEWEST, MODES, ROWS, SPEEDS, VOICES, bareAir, barsOf, blankAir, countOf, drawAir, harmonize, lackIn, perBar, put, readAir, reshape, rowAt, songFrom } from '../js/airs.js';
import { LEADS, STYLES } from '../js/orchestra.js';
import { readChord, unroll } from '../js/songs.js';
import { Night, STEP, MAX_LIVES, boundsFor } from '../js/sim.js';
import { gradeOf } from '../js/veillee.js';
import { KEEPERS } from '../js/keepers.js';
import { modsFrom } from '../js/upgrades.js';
import { makeSongBot } from '../tools/bot.mjs';
import { pack, unpack } from '../js/transfer.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';

const simple = () => ({ ...blankAir(), name: 'Essai', steps: '1.3.5.8.' + '4.6.8...' + '5.7.9...' + '8.......' });

test('une grille devient un air : chaque mesure est pleine, chaque note à sa place', () => {
  const air = simple();
  const { notes, bars, length } = unroll(songFrom(air));
  const beat = 60 / SPEEDS[air.pace][1];
  const again = bars.length / 4;
  assert.equal(notes.length, countOf(air) * again);
  assert.deepEqual(notes.slice(0, 4).map((n) => n.m), [60, 64, 67, 72]);
  assert.ok(Math.abs(length - again * 16 * beat) < 1e-6);
  assert.ok(length > 20 && length < 60);
  // La dernière note tient jusqu'au bout de sa mesure.
  assert.ok(Math.abs(notes[10].d - 4 * beat) < 1e-6);
});

test('une mesure qui commence par un silence le garde', () => {
  const air = { ...simple(), steps: '..3.5.8.' + '........' + '5.7.9...' + '8.......' };
  const { notes } = unroll(songFrom(air));
  const beat = 60 / SPEEDS[air.pace][1];
  assert.ok(Math.abs(notes[0].t - beat) < 1e-6);
  assert.ok(Math.abs(notes[3].t - 8 * beat) < 1e-6);
});

test('les accords vont avec les notes, et l’air rentre à la maison', () => {
  const chords = harmonize(simple());
  assert.equal(chords[0], 'C');
  assert.equal(chords[2], 'G');
  assert.equal(chords.at(-1), 'C');
  for (const [mode, { chords: list }] of Object.entries(MODES)) for (const [name] of list) assert.ok(readChord(name).tones?.length ?? readChord(name), `${mode} ${name}`);
});

test('les choix proposés existent tous dans l’orchestre', () => {
  for (const id of Object.keys(VOICES)) assert.ok(LEADS[id], id);
  for (const id of Object.keys(BANDS)) assert.ok(STYLES[id], id);
});

test('deux cents airs au hasard sont complets, et se jouent', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const air = drawAir(seed, 'ys');
    assert.deepEqual(readAir(air), air, `air ${seed}`);
    assert.equal(lackIn(air), '', `air ${seed}`);
    const { notes, length } = unroll(songFrom(air));
    assert.ok(notes.length >= FEWEST && length > 18 && length < 75, `air ${seed} : ${notes.length} notes, ${length} s`);
    for (const n of notes) assert.ok(n.m >= 60 && n.m <= 79);
  }
});

test('un robot qui suit le feu follet gagne trois étoiles avec un air à soi', () => {
  for (const seed of [3, 8, 21]) {
    const song = songFrom(drawAir(seed));
    const n = new Night({ seed: 7, night: 7, sea: song.sea, keeper: 'rosalie', mods: modsFrom([], KEEPERS.rosalie), lives: MAX_LIVES, tale: 'chant', concert: { song, level: 'doux' }, bounds: boundsFor(0.5) });
    const bot = makeSongBot();
    for (let i = 0; i < 120 / STEP && !n.over; i++) {
      n.step(STEP, bot(n));
      n.takeEvents();
    }
    assert.ok(n.over);
    assert.equal(gradeOf(n.tale.share), 3, `air ${seed} : ${n.tale.share}`);
  }
});

test('poser, ôter, changer de mesure ou de durée', () => {
  let air = put(blankAir(), 3, 7);
  assert.equal(rowAt(air, 3), 7);
  assert.equal(countOf(put(air, 3, 0)), 0);
  air = reshape(simple(), { beats: 3 });
  assert.equal(air.steps, '1.3.5.4.6.8.5.7.9.8.....');
  assert.equal(perBar(air), 6);
  for (const bars of BARS) assert.equal(barsOf(reshape(simple(), { bars })), bars);
  assert.equal(reshape(reshape(simple(), { bars: 16 }), { bars: 4 }).steps, simple().steps);
  assert.match(lackIn(blankAir()), /huit/);
  assert.match(lackIn({ ...blankAir(), steps: '15'.repeat(32) }), /trois/);
});

test('un air abîmé est réparé ou refusé', () => {
  for (const bad of [null, 3, 'air', {}, { steps: '' }, { steps: '.'.repeat(63) }, { steps: 'z'.repeat(64) }, { steps: '.'.repeat(64), beats: 3 }]) assert.equal(readAir(bad), null);
  const air = readAir({ steps: simple().steps, name: '<b>"x"</b>', sea: 'toString', mode: 4, style: 'constructor', lead: null, pace: 99, won: { doux: 9, douxPart: 400, vif: -1, autre: 2 } });
  assert.deepEqual(air, { ...blankAir(), name: 'bx/b', steps: simple().steps, won: { doux: 3, douxPart: 100 } });
  assert.equal(complete({ airs: Array(40).fill(simple()) }).airs.length, AIRS_MOST);
  assert.deepEqual(complete({ airs: 'non' }).airs, []);
});

test('un air voyage dans un message', async () => {
  // Seize mesures bien remplies : le plus long des airs.
  const air = { ...reshape(drawAir(5), { bars: 16 }), steps: '1234567b'.repeat(16), won: { doux: 2, douxPart: 80 } };
  const code = await pack(bareAir(air), 'AIR1');
  assert.ok(code.length < 400, `${code.length} signes`);
  assert.deepEqual(readAir(await unpack(`Écoute ça !\n${code}\nBisous`, 'AIR1')), bareAir(air));
  assert.equal(await unpack(code.slice(0, -6), 'AIR1'), null);
});

test('deux appareils réunissent leurs airs, et les meilleures étoiles', () => {
  const one = simple();
  const two = { ...drawAir(9), won: { vif: 1, vifPart: 60 } };
  const three = drawAir(12);
  const before = complete({ airs: [one, three] });
  const a = complete({ airs: [{ ...one, won: { doux: 3, douxPart: 97 } }, three] });
  const b = complete({ airs: [two, { ...one, won: { doux: 1, douxPart: 60, vif: 2, vifPart: 80 } }] });
  const { airs } = merge(a, b, before);
  assert.deepEqual(new Set(airs.map((x) => x.name)), new Set([one.name, two.name])); // le troisième a été jeté
  assert.deepEqual(airs.find((x) => x.name === one.name).won, { doux: 3, douxPart: 97, vif: 2, vifPart: 80 });
});
