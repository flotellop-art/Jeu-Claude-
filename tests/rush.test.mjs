import test from 'node:test';
import assert from 'node:assert/strict';
import { RUSH, RUSH_KIT, logRush, newRush, rushOffer, rushOpen, rushStage } from '../js/rush.js';
import { SEAS, TALE_SEAS } from '../js/seas.js';
import { byId } from '../js/upgrades.js';
import { complete } from '../js/save.js';
import { Night, boundsFor } from '../js/sim.js';
import { modsFrom } from '../js/upgrades.js';
import { weathervane } from '../js/models.js';
import { playRush } from '../tools/bot.mjs';

const dawn = (over = {}) => ({ over: 'aube', time: 60.04, lives: 3, combo: 2, flash: 1, saved: 4, lost: 1, kills: 2, ...over });

test('la Grande Veille passe par chaque mer une fois, et finit au Bout du monde', () => {
  assert.deepEqual([...RUSH].sort(), [...TALE_SEAS].sort());
  assert.equal(RUSH.at(-1), 'bout');
});

test('elle s’ouvre quand les trois premiers maîtres sont vaincus', () => {
  const { seas } = complete({ seas: {} });
  assert.equal(rushOpen(seas), false);
  seas.cap.won = seas.glace.won = 1;
  assert.equal(rushOpen(seas), false);
  seas.feu.won = 2;
  assert.equal(rushOpen(seas), true);
});

test('chaque étape amène le maître de la mer, avec les lanternes de la précédente', () => {
  const run = newRush(5, 'rosalie', 4);
  assert.equal(run.dawn.kit, RUSH_KIT);
  RUSH.forEach((sea, i) => {
    assert.equal(run.sea, sea);
    const n = new Night({ ...run, mods: modsFrom([]), maxLives: 4, bounds: boundsFor(0.56) });
    assert.equal(n.plan.boss, SEAS[sea].boss);
    assert.equal(n.lives, i ? 3 : 4);
    assert.equal(rushStage(run, dawn()), i < 4 ? 'suite' : 'gagne');
  });
  assert.deepEqual([run.stage, run.time, run.splits.length, run.stats.saved, run.lives], [5, 300, 5, 20, 3]);
});

test('un naufrage de trop arrête tout', () => {
  const run = newRush(5, 'rosalie', 4);
  rushStage(run, dawn());
  assert.equal(rushStage(run, dawn({ over: 'naufrage', lives: 0 })), 'perdu');
  assert.deepEqual([run.stage, run.sea], [1, 'glace']);
});

test('les cartes servent partout, et le secours vient quand il reste peu de lanternes', () => {
  const run = newRush(9, 'rosalie', 4);
  for (let stage = 0; stage < 5; stage++) {
    run.stage = stage;
    run.lives = 2;
    const picks = rushOffer(run, 4);
    assert.equal(new Set(picks.map((p) => p.id)).size, 3);
    assert.ok(picks.every((p) => !byId[p.id].seas), picks.map((p) => p.id).join());
    assert.ok(picks.some((p) => p.heal));
  }
  run.dawn = { kit: 3 };
  run.stage = 0;
  run.lives = 4;
  const first = rushOffer(run, 4).map((p) => p.id);
  run.dawn.kit = 2;
  assert.notDeepEqual(rushOffer(run, 4).map((p) => p.id), first, 'trois tirages différents avant de partir');
});

test('on garde le meilleur essai : les maîtres d’abord, le temps ensuite', () => {
  const book = complete({}).rush;
  assert.equal(logRush(book, { stage: 2, time: 130 }), true);
  assert.equal(logRush(book, { stage: 2, time: 90 }), false, 'perdre plus vite n’est pas un record');
  assert.equal(logRush(book, { stage: 5, time: 420, keeper: 'nour', lives: 2 }), true);
  assert.equal(logRush(book, { stage: 4, time: 300 }), false);
  assert.equal(logRush(book, { stage: 5, time: 430 }), false);
  assert.equal(logRush(book, { stage: 5, time: 380 }), true);
  assert.deepEqual([book.won, book.stage, book.time], [3, 5, 380]);
});

test('une vieille sauvegarde arrive sans essai, une récente garde le sien', () => {
  assert.deepEqual(complete({ seas: {} }).rush, { won: 0, stage: 0, time: 0, run: null });
  assert.equal(complete({ seas: {}, rush: { won: 1, stage: 5, time: 333, run: null } }).rush.time, 333);
});

test('un bon joueur en vient à bout', () => {
  const runs = [700, 717, 734].map((seed) => playRush({ seed, skill: 1, aspect: 0.56 }));
  assert.ok(runs.some((r) => r.won));
  for (const r of runs.filter((o) => o.won)) assert.ok(r.time > 200 && r.time < 900);
});

test('la girouette d’or est un maillage complet', () => {
  const g = weathervane();
  assert.ok(g.attributes.position.count > 100);
  assert.ok([...g.attributes.position.array].every(Number.isFinite));
});
