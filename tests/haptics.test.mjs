import test from 'node:test';
import assert from 'node:assert/strict';
import { Haptics } from '../js/haptics.js';

const make = () => {
  const felt = [];
  const clock = { t: 0 };
  return { felt, clock, h: new Haptics((p) => felt.push(p), () => clock.t) };
};

test('un toc ne coupe pas une vibration plus longue', () => {
  const { h, felt, clock } = make();
  h.feel('perdu');
  clock.t = 50;
  assert.equal(h.feel('port'), false);
  clock.t = 400;
  assert.equal(h.feel('port'), true);
  assert.equal(felt.length, 2);
});

test('une grosse vibration passe devant une petite', () => {
  const { h, felt } = make();
  h.feel('port');
  h.feel('boss');
  assert.equal(felt.length, 2);
});

test('rien ne vibre une fois coupé, ni pour un événement ordinaire', () => {
  const { h, felt } = make();
  assert.equal(h.feel('navire'), false);
  h.on = false;
  assert.equal(h.feel('perdu'), false);
  assert.deepEqual(felt, []);
});

test('sans vibreur, le jeu continue', () => {
  const h = new Haptics(null);
  assert.equal(h.feel('perdu'), false);
  h.stop();
});
