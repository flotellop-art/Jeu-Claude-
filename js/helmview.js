// L'image de « À la barre » : la caméra derrière le bateau, une mer qui le suit, la Bernique et ses bouées.
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from '../vendor/three.min.js';
import { Builder } from './models.js';
import { bunches, join } from './heights.js';
import { trailer } from './desert.js';
import { rig } from './rigging.js';
import { clearParts, drawRide } from './rideview.js';
import { drawEncounters } from './encounterview.js';
import { CREAM, FOAM, GOLD, WARM } from './fx.js';
import { clamp, wrap } from './space.js';
import { shared, waveAt } from './shaders.js';

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const FAR = 190; // au-delà, un rocher se perd dans la nuit
const CELL = 2.2; // une maille de la mer, près du bateau
const HALF = 52; // mailles serrées, de chaque côté

// Une mer à mailles égales autour du bateau, étirées ensuite jusqu'à l'horizon.
function closeSea() {
  const line = [];
  for (let i = -HALF; i <= HALF; i++) line.push(i * CELL);
  for (let d = CELL * HALF, step = CELL * 1.5; d < 1700; step *= 1.32) {
    d += step;
    line.push(d);
    line.unshift(-d);
  }
  const n = line.length;
  const pos = new Float32Array(n * n * 3);
  line.forEach((z, j) => line.forEach((x, i) => pos.set([x, 0, z], (j * n + i) * 3)));
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let k = 0;
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1];
    idx.set((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], k);
    k += 6;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

// La Bernique : un petit baliseur ventru, sa grue, ses bouées sur le pont, et quelqu'un à la barre.
// `parts` : ce qu'on y a monté pendant un voyage au long cours.
function berniqueModel(parts = []) {
  const b = new Builder();
  b.hull(9.6, 4.3, -1.1, 1.2, { side: '#1f5a5e', stripe: '#f3ead6', bottom: '#9a3b32', floor: '#b98a5b', bow: 0.66, sheer: 0.95, rail: 0.36 });
  // La timonerie : trois faces vitrées, ouverte sur l'arrière
  b.box(0.2, 1.3, 0, 2.3, 1.1, 2.7, '#f3ead6', { top: 0.97 });
  for (const z of [-1.18, 1.18]) for (const x of [-0.85, 1.2]) b.box(x, 2.4, z, 0.16, 1.2, 0.16, '#f3ead6');
  b.box(0.15, 3.6, 0, 3.0, 0.26, 3.1, '#d6433a', { top: 0.9 });
  b.box(1.28, 2.44, 0, 0.05, 1.1, 2.1, '#ffd58a', { glow: 0.85 });
  // La barre et celui qui la tient, en ciré jaune
  b.box(-0.25, 2.4, 0, 0.12, 0.7, 0.9, '#7a4c2c');
  b.lathe(-1.0, 0, [{ y: 1.35, r: 0.42, color: '#e8b23c' }, { y: 2.35, r: 0.36, color: '#f2c14c' }, { y: 2.55, r: 0.2, color: '#f0b98c' }, { y: 2.95, r: 0.24, color: '#f0b98c' }, { y: 2.96, r: 0.44, color: '#e8b23c' }, { y: 3.12, r: 0.26, color: '#f2c14c' }, { y: 3.3, r: 0.12, color: '#f2c14c' }], 8);
  for (const s of [-1, 1]) b.box(-0.65, 2.0, s * 0.36, 0.7, 0.18, 0.18, '#e8b23c');
  // La cheminée, qui fume
  b.box(-0.2, 3.8, 0.75, 0.55, 1.0, 0.55, '#33454d');
  b.box(-0.2, 4.45, 0.75, 0.6, 0.24, 0.6, '#d6433a');
  // Le mât, la flèche de la grue et son crochet. En balade, on les laisse à quai : ils gâcheraient la vue.
  if (!parts.includes('balade')) {
    b.pole(2.3, 1.4, 0, 4.6, 0.13, '#7a5a3c');
    b.quad([2.3, 5.7, -0.09], [2.3, 5.7, 0.09], [4.7, 4.4, 0.09], [4.7, 4.4, -0.09], '#d9a24a');
    b.quad([2.3, 5.7, 0.09], [2.3, 5.7, -0.09], [4.7, 4.4, -0.09], [4.7, 4.4, 0.09], '#d9a24a');
    b.box(4.65, 3.6, 0, 0.05, 0.8, 0.05, '#33454d');
    b.box(2.3, 6.0, 0, 0.55, 0.6, 0.55, '#ffe08a', { glow: 1 });
    b.box(2.3, 6.6, 0, 0.7, 0.2, 0.7, '#33454d', { top: 0.3 });
  }
  // Le pont arrière : un rouleau de corde, une caisse, et trois bouées de rechange
  b.lathe(-3.3, 0.85, [{ y: 1.4, r: 0.62, color: '#d9b27a' }, { y: 1.75, r: 0.62, color: '#c39a6b' }, { y: 1.76, r: 0.3, color: '#8a6446' }], 9);
  b.box(-2.7, 1.4, -0.95, 1.0, 0.7, 0.9, '#a87842', { topColor: '#c79a62' });
  for (const [x, z] of [[2.9, 0.75], [3.1, -0.7], [-4.0, -0.4]]) b.lathe(x, z, [{ y: 1.5, r: 0.44, color: '#d6433a' }, { y: 1.95, r: 0.5, color: '#f3ead6' }, { y: 2.2, r: 0.34, color: '#d6433a' }, { y: 2.9, r: 0.08, color: '#33454d' }], 8);
  // Une couronne de sauvetage sur la timonerie, et le nom à la poupe
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.box(-0.98 + 0.02, 1.62 + Math.sin(a) * 0.32 + 0.25, -0.9 + Math.cos(a) * 0.32, 0.12, 0.22, 0.22, i % 2 ? '#f3ead6' : '#d6433a');
  }
  b.box(-4.86, 1.0, 0, 0.05, 0.34, 1.7, '#ffe9b0', { glow: 0.25 });
  rig(b, parts);
  return b.build();
}

// Dans les nuages, quatre ballons la portent. Dans le sable, elle a des roues.
const DRESSED = {
  ciel: (parts) => join(berniqueModel(parts), bunches([[-3.5, -3.3, 3.2, 1.9], [-3.3, 3.5, 3.9, 1.9], [2.3, -3.5, 4.3, 1.9], [2.6, 3.3, 3.5, 1.9]])),
  sable: (parts) => trailer(berniqueModel(parts), 2.9, 2.0, 1.0),
};
// Sans ses ballons ni ses roues, pour qui se tient dessus.
export const berniqueBare = (w) => w.model('bernique-balade', () => berniqueModel(['balade']));
export const berniqueOf = (w, parts = w.rig) => w.model(`bernique-${DRESSED[w.seaId] ? w.seaId : 'mer'}${parts.map((id) => `-${id}`).join('')}`, () => (DRESSED[w.seaId] ?? berniqueModel)(parts));

// Une bouée du chenal : un flotteur rayé, une cage, une lampe.
function buoyModel(lit) {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -0.9, r: 0.9, color: '#7a2f2b' }, { y: 0.1, r: 1.35, color: '#d6433a' }, { y: 0.8, r: 1.3, color: '#f3ead6' }, { y: 1.15, r: 0.8, color: '#d6433a' }, { y: 1.9, r: 0.55, color: '#f3ead6' }, { y: 2.6, r: 0.42, color: '#33454d' }], 9);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.78;
    b.box(Math.cos(a) * 0.5, 2.7, Math.sin(a) * 0.5, 0.1, 1.0, 0.1, '#33454d');
  }
  b.lathe(0, 0, [{ y: 2.75, r: 0.3, color: lit ? '#ffe9b0' : '#5a6a70', glow: lit }, { y: 3.55, r: 0.3, color: lit ? '#ffe9b0' : '#5a6a70', glow: lit }], 6);
  b.lathe(0, 0, [{ y: 3.7, r: 0.72, color: '#d6433a' }, { y: 4.1, r: 0.3, color: '#d6433a' }, { y: 4.4, r: 0.06, color: '#d6433a' }], 8);
  return b.build();
}

// La mer se resserre autour d'un bateau : les mailles fines le suivent, le ciel et la brume aussi.
export function seaAround(w, x, y, reach) {
  w.helm.sea ??= closeSea();
  if (w.sea.geometry !== w.helm.sea) {
    w.wideSea = w.sea.geometry;
    w.sea.geometry = w.helm.sea;
  }
  // Elle avance de deux mailles à la fois : les facettes, elles, ne bougent pas.
  const snap = (v) => Math.round(v / (CELL * 2)) * CELL * 2;
  w.sea.position.set(snap(x), 0, snap(y));
  w.sky.position.set(x, 0, y);
  w.mist.position.set(x, 0, y);
  w.seaU.uHere.value.set(x, y, reach);
}
export function seaBack(w) {
  if (w.sea.geometry === w.helm.sea) w.sea.geometry = w.wideSea;
  for (const m of [w.sea, w.sky, w.mist]) m.position.set(0, 0, 0);
  w.seaU.uHere.value.set(0, 0, 176);
}

export const newHelm = () => ({ buoys: new Map(), chase: null, sea: null, echo: null });
export function clearHelm(w) {
  for (const o of w.helm.buoys.values()) w.drop(o);
  w.helm.buoys.clear();
  clearParts(w);
  if (w.helm.echo) w.drop(w.helm.echo);
  w.helm.echo = null;
  if (!w.helm.chase) return;
  w.helm.chase = null;
  seaBack(w);
}

export function drawHelm(w, night, dt) {
  const { helm } = night;
  const { ship } = helm;
  const t = w.time;
  seaAround(w, ship.x, ship.y, helm.path.length + 300);
  for (const r of night.reefs) w.reefs.get(r.id).mesh.visible = Math.abs(r.y - ship.y) < FAR;

  if (helm.ride) drawRide(w, night, dt);
  // Les bouées : éteintes, un clin d'œil pâle ; rallumées, un vrai feu.
  else for (const b of helm.buoys) {
    let o = w.helm.buoys.get(b.id);
    if (!o || o.lit !== b.lit) {
      if (o) w.drop(o);
      o = { lit: b.lit, mesh: new Mesh(w.model(`balise-${b.lit}`, () => buoyModel(b.lit)), w.objMat({ base: 1.5 })) };
      w.scene.add(o.mesh);
      w.helm.buoys.set(b.id, o);
    }
    o.mesh.visible = Math.abs(b.y - ship.y) < FAR + 40;
    if (!o.mesh.visible) continue;
    const y = waveAt(b.x, b.y, t);
    o.mesh.position.set(b.x, y, b.y);
    o.mesh.rotation.set(Math.sin(t * 1.3 + b.id) * 0.13, 0, Math.cos(t * 1.1 + b.id * 2) * 0.13);
    o.mesh.scale.setScalar(1.15);
    if (b.lit) {
      const k = b.glow * (0.9 + 0.1 * Math.sin(t * 6 + b.id));
      w.glow.put(b.x, y + 3.7, b.y, 4 + 6 * (1 - b.glow), CREAM, k);
      w.glow.put(b.x, y + 3.7, b.y, 12, GOLD, 0.55 * k);
      w.addSeaGlow(b.x, b.y, 15, 0.85 * k, GOLD);
    } else if (!b.passed) {
      const wink = Math.max(0, Math.sin(t * 3 + b.id * 1.7)) ** 3;
      w.glow.put(b.x, y + 3.7, b.y, 2.2 + 2.4 * wink, [0.72, 0.9, 1], 0.35 + 0.65 * wink);
      w.addSeaGlow(b.x, b.y, 7, 0.16 + 0.3 * wink, [0.5, 0.75, 0.9]);
    }
  }
  // La fumée de la cheminée, et les embruns de l'étrave quand on file.
  if (ship.state === 'sail' && !helm.ride) {
    const [c, n] = [Math.cos(ship.h), Math.sin(ship.h)];
    if (Math.random() < dt * 7) w.soft.add({ x: ship.x - c * 0.2 - n * 0.75, y: 5.4, z: ship.y - n * 0.2 + c * 0.75, vy: 1.5, vx: -c * ship.v * 0.1, vz: -n * ship.v * 0.1, size: 0.5, grow: 0.9, life: 1.9, color: [0.42, 0.47, 0.5], alpha: 0.32 });
    if (ship.v > 7 && Math.random() < dt * 34) {
      const side = Math.random() < 0.5 ? -1 : 1;
      w.soft.add({ x: ship.x + c * 4.6 - n * side * 0.7, y: 0.7, z: ship.y + n * 4.6 + c * side * 0.7, vx: -n * side * 3.4 + c * 2, vz: c * side * 3.4 + n * 2, vy: 2.6 + Math.random() * 1.8, grav: 8, size: 0.2, grow: 0.12, life: 0.7, color: FOAM, alpha: 0.75, kind: 1 });
    }
    // Un fanal bas éclaire l'eau devant l'étrave.
    w.addSeaGlow(ship.x + c * 9, ship.y + n * 9, 15, 0.42, WARM);
  }
  // Le but, à l'horizon : la lampe se voit de partout, et grandit quand on approche.
  const L = shared.uLamp.value;
  const off = Math.hypot(L.x - ship.x, L.z - ship.y);
  w.glow.put(L.x, L.y, L.z, 10 + off * 0.055, CREAM, 0.9);
  w.glow.put(L.x, L.y, L.z, 26 + off * 0.16, WARM, 0.32);
  drawEncounters(w, night, dt);
  drawEcho(w, ship, dt);
  if (helm.light.mode === 'corne') w.addSeaGlow(night.beam.x, night.beam.y, night.beam.R * 1.7, 0.35, GOLD);
  chase(w, night, dt);
}

// Le bateau d'une traversée d'avant, ou celui d'un ami : une Bernique pâle, qui s'efface quand on la rejoint.
const MINE = [0.55, 0.75, 1];
const THEIRS = [1, 0.42, 0.32];
function drawEcho(w, ship, dt) {
  const at = w.follower;
  let o = w.helm.echo;
  if (!at && !o) return;
  if (!o) {
    o = w.helm.echo = { mesh: new Mesh(berniqueOf(w, []), w.objMat({ opacity: 0.4, base: 1.7 })), a: 0, h: at.h, tint: MINE, x: at.x, y: at.y };
    w.scene.add(o.mesh);
  }
  if (at) {
    o.tint = at.rival ? THEIRS : MINE;
    o.h += wrap(at.h - o.h) * Math.min(1, dt * 4);
    [o.x, o.y] = [at.x, at.y];
  }
  const gap = Math.hypot(o.x - ship.x, o.y - ship.y);
  const want = at && gap < FAR ? clamp((gap - 3) / 9, 0.12, 1) : 0;
  o.a += (want - o.a) * Math.min(1, dt * 4);
  o.mesh.visible = o.a > 0.02;
  if (!o.mesh.visible) return;
  const y = waveAt(o.x, o.y, w.time) + (w.cloud.value ? 1.5 : 0);
  o.mesh.position.set(o.x, y, o.y);
  o.mesh.rotation.set(0, -o.h, Math.sin(w.time * 1.7) * 0.04);
  o.mesh.material.uniforms.uOpacity.value = 0.42 * o.a;
  w.glow.put(o.x + Math.cos(o.h) * 2.3, y + 6.4, o.y + Math.sin(o.h) * 2.3, 6 + gap * 0.03, o.tint, 0.85 * o.a);
  w.addSeaGlow(o.x, o.y, 9, 0.5 * o.a, o.tint);
}

// La caméra : derrière et un peu au-dessus, elle tourne moins vite que le bateau.
function chase(w, night, dt) {
  const { ship, act, spin } = night.helm;
  const tall = w.w / w.h < 0.85;
  const yaw = Math.atan2(-Math.cos(ship.h), -Math.sin(ship.h));
  const c = (w.helm.chase ??= { target: new Vector3(ship.x, 40, ship.y - 120), yaw, dist: 150, elev: 0.3, fov: 44, age: 0, lean: 0 });
  c.age += dt;
  const come = smooth(clamp(c.age / 3.4, 0, 1)); // au début, elle descend du ciel jusqu'à la poupe
  const ahead = tall ? 11.5 : 13;
  const quay = act === 'quai' ? 1 : 0;
  const goal = { x: ship.x + Math.cos(ship.h) * ahead, y: (tall ? 3.4 : 1.6) + quay * 8 + (night.helm.ride ? 4 : 0), z: ship.y + Math.sin(ship.h) * ahead };
  const e = c.age < 3.4 ? come : Math.min(1, dt * 9);
  c.target.x += (goal.x - c.target.x) * e;
  c.target.y += (goal.y - c.target.y) * (c.age < 3.4 ? come : Math.min(1, dt * 1.6));
  c.target.z += (goal.z - c.target.z) * e;
  c.yaw = wrap(c.yaw + wrap(yaw - c.yaw) * Math.min(1, dt * 2.6));
  c.lean += (spin - c.lean) * Math.min(1, dt * 3);
  const fast = clamp((ship.v - 7) / 5, 0, 1);
  const fly = night.helm.ride ? 1 : 0; // le traîneau vole, et son attelage tient de la place
  const both = night.helm.pair ? 1 : 0; // à quatre mains, un peu plus haut : l'autre a besoin de viser
  const [dist, elev, fov] = [(tall ? 38 : 42) + quay * 22 + both * 8 + fly * 9, (tall ? 0.35 : 0.3) + quay * 0.03 + both * 0.09 + fly * 0.05, (tall ? 56 : 43) + fast * 4];
  const f = c.age < 3.4 ? come : Math.min(1, dt * 1.8);
  c.dist = lerp(c.dist, dist, f);
  c.elev = lerp(c.elev, elev, f);
  c.fov = lerp(c.fov, fov, f);
}
