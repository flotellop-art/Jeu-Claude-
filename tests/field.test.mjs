import test from 'node:test';
import assert from 'node:assert/strict';
import { bakeDistances } from '../js/field.js';

const [W, H, NX, NY] = [120, 180, 120, 180]; // un point par mètre
const at = (data, x, y) => {
  const k = (Math.floor(y + H / 2) * NX + Math.floor(x + W / 2)) * 4;
  return { d: (data[k] / 255) * 20 - 4, shadow: data[k + 1], id: data[k + 2], veil: data[k + 3] };
};

test('chaque point connaît son rocher le plus proche et sa distance', () => {
  const data = bakeDistances([{ x: 30, y: -40, r: 3 }, { x: -35, y: 50, r: 2 }], W, H, NX, NY, 31, 64);
  assert.equal(at(data, 30, -36).id, 0);
  assert.equal(at(data, -35, 55).id, 1);
  assert.ok(Math.abs(at(data, 36.5, -39.5).d - (6.5 - 3 * 0.86)) < 0.15);
  assert.ok(at(data, 0, 0).d < -3.5, 'l’île');
  assert.equal(at(data, 50, 80).id, 31, 'personne à côté');
});

test('un rocher porte son ombre à l’opposé du phare, un toit d’Ys la sienne à part', () => {
  const data = bakeDistances([{ x: 30, y: -40, r: 3 }, { x: -30, y: -40, r: 3, roof: true }], W, H, NX, NY, 31, 64);
  assert.ok(at(data, 34, -45.3).shadow > 100);
  assert.equal(at(data, 26, -34.7).shadow, 0, 'rien du côté de la lampe');
  assert.ok(at(data, -34, -45.3).veil > 100);
  assert.equal(at(data, -34, -45.3).shadow, 0);
  assert.equal(at(data, -30, -40).id, 65);
});

test('les jetées du port se lisent dans la carte', () => {
  const data = bakeDistances([], W, H, NX, NY, 31, 64);
  assert.ok(at(data, 6.5, 15.5).d < 0);
  assert.ok(at(data, 0.5, 18.5).d > 2, 'le chenal reste libre');
});
