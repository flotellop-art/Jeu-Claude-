import test from 'node:test';
import assert from 'node:assert/strict';
import { dayAfter, dayName, mark, shareText } from '../js/share.js';

test('le score à partager tient en quelques lignes', () => {
  const text = shareText({ day: '2026-12-24', sea: 'glace', keeper: 'nour', night: 4, score: 12340, won: false, trail: ['p', 'o', 'p', 'x'], streak: 3 });
  assert.equal(text.replace(/\s(?=\d{3} )/, ' '), 'Le Phare, défi du 24 décembre\nLa Banquise, avec Nour\nNuit 4, 12 340 points\n🌟⛵🌟🌊\n3 jours d’affilée');
  assert.ok(!shareText({ sea: 'cap', keeper: 'yse', night: 7, score: 9, won: true }).includes('jours'));
});

test('les jours se suivent, même au changement de mois, d’année et d’heure', () => {
  assert.equal(dayAfter('2026-12-31'), '2027-01-01');
  assert.equal(dayAfter('2028-02-28'), '2028-02-29');
  assert.equal(dayAfter('2027-03-28'), '2027-03-29');
  assert.equal(dayName('2027-01-01'), '1er janvier');
});

test('une nuit laisse sa marque', () => {
  assert.deepEqual([{ over: 'naufrage', perfect: false }, { over: 'aube', perfect: true }, { over: 'aube', perfect: false }].map(mark), ['x', 'p', 'o']);
});
