import test from 'node:test';
import assert from 'node:assert/strict';
import { nextBox, Pads, tilt } from '../js/gamepad.js';

const pad = (more = {}) => ({ index: 0, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ...more });
const press = (p, i, on = true) => (p.buttons[i] = { pressed: on, value: on ? 1 : 0 });
const plugged = (...list) => Object.assign(new Pads(() => list), { seen: true });

test('le stick au repos ne bouge rien, et dose près du centre', () => {
  assert.deepEqual(tilt(0.1, -0.1), [0, 0]);
  assert.ok(Math.abs(tilt(1, 0)[0] - 1) < 1e-9);
  assert.ok(tilt(0.5, 0)[0] < 0.4);
  assert.ok(Math.hypot(...tilt(0.9, 0.9)) <= 1 + 1e-9, 'en diagonale, pas plus vite');
});

test('un bouton tenu ne compte qu’une fois, et celui qui réveille la manette ne compte pas', () => {
  const p = pad();
  const pads = plugged(p);
  press(p, 0);
  assert.equal(pads.poll(0.016)[0].flash, false);
  press(p, 0, false);
  pads.poll(0.016);
  press(p, 0);
  const now = pads.poll(0.016)[0];
  assert.ok(now.flash && now.ok && now.used);
  assert.equal(pads.poll(0.016)[0].flash, false);
});

test('une direction tenue avance d’un pas, attend, puis se répète', () => {
  const p = pad({ axes: [0, 1, 0, 0] });
  const pads = plugged(p);
  const steps = Array.from({ length: 60 }, () => pads.poll(1 / 60)[0].step);
  assert.equal(steps[0], 'bas');
  const count = steps.filter(Boolean).length;
  assert.ok(count >= 4 && count <= 7, `${count} pas en une seconde`);
  p.axes = [0, 0, 0, 0];
  press(p, 15);
  assert.equal(pads.poll(1 / 60)[0].step, 'droite', 'la croix aussi');
});

test('une page qui refuse la manette ne casse rien', () => {
  const pads = Object.assign(new Pads(() => { throw new Error('SecurityError'); }), { seen: true });
  assert.deepEqual(pads.poll(0.016), []);
  assert.equal(pads.seen, false);
});

test('le plus proche en face, dans la bonne direction', () => {
  const box = (left, top, w = 100, h = 40) => ({ left, top, right: left + w, bottom: top + h });
  // Une rangée de trois, puis un grand bouton dessous
  const boxes = [box(0, 0), box(110, 0), box(220, 0), box(0, 60, 320, 50)];
  assert.equal(nextBox(boxes, boxes[0], 'droite'), 1);
  assert.equal(nextBox(boxes, boxes[2], 'gauche'), 1);
  assert.equal(nextBox(boxes, boxes[1], 'bas'), 3);
  assert.equal(nextBox(boxes, boxes[3], 'haut'), 1);
  assert.equal(nextBox(boxes, boxes[0], 'haut'), -1);
  assert.equal(nextBox(boxes, boxes[0], 'gauche'), -1);
});
