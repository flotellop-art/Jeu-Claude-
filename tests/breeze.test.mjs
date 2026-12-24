import test from 'node:test';
import assert from 'node:assert/strict';
import { Breeze } from '../js/breeze.js';

const blow = (b, night, gusts, secs) => {
  for (let t = 0; t < secs; t += 1 / 30) b.step(night, gusts, t, 1 / 30);
  return b;
};

test('la manche à air montre de quel côté la mer pousse, et plus fort dans une bourrasque', () => {
  const b = blow(new Breeze(), { current: { x: 0, y: -1.4 }, drift: -Math.PI / 2 }, 0, 6);
  assert.ok(Math.abs(b.a + Math.PI / 2) < 0.05, `${b.a}`);
  const { vx, vz } = b.carry(1);
  assert.ok(vz < -0.9 && Math.abs(vx) < 0.1, 'les fumées partent avec le vent');
  const calm = blow(new Breeze(), { current: { x: 0, y: 0 }, drift: 2 }, 0, 6);
  const storm = blow(new Breeze(), { current: { x: 0, y: 0 }, drift: 2 }, 5, 6);
  assert.ok(calm.k < 0.4 && b.k > 0.9 && storm.k > 1.5);
  assert.ok(blow(new Breeze(), null, 0, 30).k < 0.4, 'sans nuit en cours, une simple brise');
});
