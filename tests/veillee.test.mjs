import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, ISLAND_R, MAX_LIVES, boundsFor } from '../js/sim.js';
import { SONGS, SONG_IDS, readNote, songsOf, unroll } from '../js/songs.js';
import { EARLY, LATE, LEVELS, TOP_NOTES, gapOf, gradeOf, logSong, shareOf, slide, starsOfSongs, wisp } from '../js/veillee.js';
import { LEADS, STYLES } from '../js/orchestra.js';
import { KEEPERS } from '../js/keepers.js';
import { modsFrom } from '../js/upgrades.js';
import { SEAS, SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { makeSongBot } from '../tools/bot.mjs';

const ASPECTS = [0.42, 0.75, 1.6, 2.2];
const PACES = Object.keys(LEVELS);
const off = { x: 0, y: 0, held: false, flash: false };
const at = (p) => ({ x: p.x, y: p.y, held: true, flash: false });
const make = (song, level = 'doux', aspect = 0.5) => new Night({ seed: 7, night: 7, sea: SONGS[song].sea, keeper: 'rosalie', mods: modsFrom([], KEEPERS.rosalie), lives: MAX_LIVES, tale: 'chant', concert: { song, level }, bounds: boundsFor(aspect) });
function play(n, input, watch = () => {}) {
  const events = [];
  for (let i = 0; i < 200 / STEP && !n.over; i++) {
    n.step(STEP, input(n));
    events.push(...n.takeEvents());
    watch(n);
  }
  return events;
}
const of = (events, type) => events.filter((e) => e.type === type);

test('douze airs, au moins un par mer, et chaque mesure tombe juste', () => {
  assert.equal(SONG_IDS.length, 12);
  for (const sea of SEA_IDS) assert.ok(songsOf(sea).length >= 1, SEAS[sea].name);
  for (const song of Object.values(SONGS)) {
    assert.ok(LEADS[song.lead], `${song.id} : ${song.lead}`);
    assert.ok(STYLES[song.style], `${song.id} : ${song.style}`);
    for (const [name, [tune, chords]] of Object.entries(song.parts)) {
      const bars = tune.split('|');
      assert.equal(bars.length, chords.split('|').length, `${song.id}, partie ${name} : un accord par mesure`);
      bars.forEach((bar, i) => {
        const beats = bar.trim().split(/\s+/).reduce((sum, token) => sum + readNote(token).d, 0);
        assert.ok(Math.abs(beats - song.beats) < 1e-6, `${song.id}, partie ${name}, mesure ${i + 1} : ${beats} temps`);
      });
    }
    for (const text of [song.name, song.words, song.by]) assert.ok(!/['"]/.test(text), text);
    const { notes, bars, length } = unroll(song);
    assert.ok(length > 30 && length < 85, `${song.id} dure ${length.toFixed(0)} s`);
    for (let i = 1; i < notes.length; i++) assert.ok(notes[i].t > notes[i - 1].t);
    assert.ok(bars.at(-1).t < length);
    for (const { m } of notes) assert.ok(m >= 52 && m <= 92, `${song.id} : note ${m}`);
  }
});

test('les lanternes tiennent à l’écran, hors de l’île, du port et les unes des autres', () => {
  for (const id of SONG_IDS) for (const level of PACES) for (const aspect of ASPECTS) {
    const n = make(id, level, aspect);
    assert.ok(n.keys.length >= 4, `${id} ${level} : ${n.keys.length} lanternes`);
    n.keys.forEach((k, i) => {
      assert.ok(Math.abs(k.x) < n.hw - 3 && Math.abs(k.y) < n.hh - 6, `${id} : ${k.x.toFixed(0)}, ${k.y.toFixed(0)}`);
      assert.ok(Math.hypot(k.x, k.y) > ISLAND_R + 6, `${id} : dans l’île`);
      assert.ok(!(k.y > 0 && Math.abs(k.x) < 13), `${id} : devant le port`);
      if (i) assert.ok(k.m > n.keys[i - 1].m, 'du grave à l’aigu');
      for (const o of n.keys.slice(i + 1)) assert.ok(Math.hypot(k.x - o.x, k.y - o.y) > 5.5, `${id} ${level} : deux lanternes à ${Math.hypot(k.x - o.x, k.y - o.y).toFixed(1)}`);
    });
    // Jamais deux lanternes trop vite l'une après l'autre.
    for (let i = 1; i < n.notes.length; i++) assert.ok(n.notes[i].t - n.notes[i - 1].t > gapOf(id, level) - 0.02, `${id} ${level} : ${(n.notes[i].t - n.notes[i - 1].t).toFixed(2)} s`);
  }
});

test('l’allure vive demande plus de notes que la douce, et aucune note ne se perd', () => {
  for (const id of SONG_IDS) {
    const [slow, fast] = PACES.map((level) => make(id, level));
    assert.ok(fast.notes.length >= slow.notes.length, id);
    const all = unroll(SONGS[id]).notes.length;
    for (const n of [slow, fast]) assert.equal(n.notes.reduce((sum, o) => sum + o.notes.length, 0), all, id);
  }
});

test('qui suit le feu follet joue tout l’air ; qui s’endort ne perd rien', () => {
  for (const id of SONG_IDS) {
    const level = PACES[SONG_IDS.indexOf(id) % 2];
    const n = make(id, level, ASPECTS[SONG_IDS.indexOf(id) % 4]);
    const events = play(n, makeSongBot({ lag: 0.05 }));
    assert.equal(n.over, 'aube');
    assert.equal(of(events, 'reverence')[0].stars, 3, `${id} ${level} : ${(shareOf(n) * 100).toFixed(0)} %`);
    assert.equal(of(events, 'chante').length, n.notes.length);
    assert.equal(of(events, 'mesure').length, unroll(SONGS[id]).bars.length);
    assert.equal(of(events, 'compte').length, SONGS[id].beats);
    // Chaque note de l'air sonne une fois, à son heure ou juste après.
    const sung = of(events, 'chante').flatMap((e) => e.notes);
    assert.equal(sung.length, unroll(SONGS[id]).notes.length);
    assert.ok(sung.every((o) => o.at >= 0 && o.d > 0));
  }
  const idle = make('clair');
  const events = play(idle, () => off);
  assert.equal(idle.over, 'aube');
  assert.equal(idle.lives, MAX_LIVES);
  assert.equal(of(events, 'perdu').length, 0);
  assert.equal(of(events, 'reverence')[0].stars, 0);
});

test('un peu tard compte pour moitié, trop tard pour rien', () => {
  const late = (wait) => {
    const n = make('clair');
    play(n, () => {
      const note = n.notes.find((o) => o.state === 'attend');
      const last = n.notes.findLast((o) => o.t <= n.tale.t);
      return !note || note.t > n.tale.t || n.tale.t - note.t < wait ? at(last ? { x: -n.keys[last.key].x, y: 60 } : { x: 0, y: 60 }) : at(n.keys[note.key]);
    });
    return n;
  };
  // Le temps que la lentille arrive, tout est en retard ou manqué, jamais juste.
  assert.equal(late(LATE + 0.05).tale.juste, 0);
  assert.equal(late(LATE + 0.05).tale.presque, 0);
  const n = make('clair');
  Object.assign(n.tale, { juste: 10, presque: 4 });
  n.notes.length = 20;
  assert.equal(shareOf(n), 0.6);
  assert.ok(EARLY < LATE);
});

test('le feu follet touche chaque lanterne pile sur le temps', () => {
  for (const id of ['clair', 'galop', 'matin']) {
    const n = make(id, 'vif', 0.5);
    let i = 0;
    play(n, () => off, () => {
      while (n.notes[i] && n.notes[i].t <= n.tale.t) i++;
      const note = n.notes[i];
      if (!note || note.t - n.tale.t > STEP) return;
      const [p, k] = [wisp(n), n.keys[note.key]];
      assert.ok(Math.hypot(p.x - k.x, p.y - k.y) < 1.2, `${id}, note ${i} : à ${Math.hypot(p.x - k.x, p.y - k.y).toFixed(1)}`);
    });
  }
});

test('au clavier, la lumière glisse d’une lanterne à l’autre', () => {
  const n = make('clair');
  const light = { x: n.keys[0].x, y: n.keys[0].y };
  for (let i = 0; i < 8; i++) slide(n, light, 1, 1 / 60);
  for (let i = 0; i < 30; i++) slide(n, light, 0, 1 / 60);
  assert.ok(Math.hypot(light.x - n.keys[1].x, light.y - n.keys[1].y) < 0.01, 'une petite pression : la lanterne d’à côté');
  for (let i = 0; i < 240; i++) slide(n, light, 1, 1 / 60);
  assert.ok(Math.hypot(light.x - n.keys.at(-1).x, light.y - n.keys.at(-1).y) < 0.01, 'et pas plus loin que la dernière');
});

test('les étoiles, le carnet et les deux appareils', () => {
  assert.deepEqual([0, 0.59, 0.6, 0.8, 0.95, 1].map(gradeOf), [0, 0, 1, 2, 3, 3]);
  assert.equal(TOP_NOTES, 72);
  const book = {};
  assert.equal(logSong(book, 'clair', 'doux', 0.84), true);
  assert.equal(logSong(book, 'clair', 'doux', 0.7), false);
  assert.equal(logSong(book, 'clair', 'vif', 0.61), true);
  assert.deepEqual(book.clair, { doux: 2, douxPart: 84, vif: 1, vifPart: 61 });
  assert.equal(starsOfSongs(book), 3);
  // Une vieille partie n'a pas de carnet ; deux carnets se réunissent.
  assert.deepEqual(complete({}).songs, {});
  const both = merge({ songs: book }, { songs: { clair: { doux: 3, douxPart: 97 }, joie: { vif: 1, vifPart: 66 } } });
  assert.deepEqual(both.songs, { clair: { doux: 3, douxPart: 97, vif: 1, vifPart: 61 }, joie: { vif: 1, vifPart: 66 } });
});
