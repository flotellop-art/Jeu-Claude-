// L'image de « La chasse aux images » : on est sur le toit de la timonerie, et la mer défile tout autour.
import { Mesh } from '../vendor/three.min.js';
import { berniqueBare, seaAround, seaBack } from './helmview.js';
import { waveAt } from './shaders.js';
import { FIELD } from './safari.js';

// `outing` : la sortie en cours (safari.js). `side` : le côté du cadre, en pixels.
export function boardDeck(w, outing, side) {
  w.deck = { outing, side, x: 0, y: 0, high: 6, yaw: 0, pitch: 0, roll: 0, fov: 50, bob: 0, mesh: null };
}
export function clearDeck(w) {
  if (!w.deck) return;
  if (w.deck.mesh) w.drop(w.deck);
  w.deck = null;
  seaBack(w);
}

export function drawDeck(w, dt) {
  const { deck } = w;
  const { boat, eye } = deck.outing;
  if (!deck.mesh) {
    deck.mesh = new Mesh(berniqueBare(w), w.objMat({ base: 1.7 }));
    w.scene.add(deck.mesh);
  }
  seaAround(w, boat.x, boat.y, 700);
  const t = w.time;
  const [c, s] = [Math.cos(boat.h), Math.sin(boat.h)];
  const calm = w.reduced ? 0.25 : 1;
  const wave = (f, n) => waveAt(boat.x + c * f - s * n, boat.y + s * f + c * n, t);
  // La houle, en plus doux : on doit pouvoir viser.
  const y = 0.55 * calm * (wave(3, 0) + wave(-3, 0)) / 2 + (w.cloud.value ? 2.4 : w.sand.value || w.glass.value ? 0.5 : 0);
  deck.bob += (y - deck.bob) * Math.min(1, dt * 3);
  const pitch = ((wave(3, 0) - wave(-3, 0)) / 6) * 0.4 * calm;
  const roll = ((wave(0, 2) - wave(0, -2)) / 4) * 0.35 * calm;
  deck.mesh.rotation.order = 'YXZ';
  deck.mesh.position.set(boat.x, deck.bob, boat.y);
  deck.mesh.rotation.set(-roll, -boat.h, pitch);
  const turn = eye.yaw - boat.h;
  Object.assign(deck, { x: eye.x, y: eye.y, high: eye.high + deck.bob, yaw: eye.yaw, pitch: eye.pitch, roll: (roll * Math.cos(turn) + pitch * Math.sin(turn)) * 0.3 });
  deck.fov = 2 * Math.atan((Math.tan(FIELD / 2) / eye.zoom) * (w.h / deck.side)) * (180 / Math.PI);
}

// La photo : le carré du viseur, tel qu'il est à l'écran.
export function snap(w, { x, y, side }, most = 900) {
  w.render();
  const { domElement: from } = w.renderer;
  const k = from.width / w.w;
  const size = Math.min(most, Math.round(side * k));
  const out = document.createElement('canvas');
  out.width = out.height = size;
  out.getContext('2d').drawImage(from, x * k, y * k, side * k, side * k, 0, 0, size, size);
  return out;
}
