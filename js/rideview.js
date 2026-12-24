// L'image des « Six rennes » : des chalets sous la neige, des sapins géants, le traîneau et son attelage, les rennes perdus.
// Les règles sont dans sleighride.js ; la caméra et la mer, dans helmview.js.
import { Mesh } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { giftModel, reindeer, sleigh } from './noel.js';
import { CREAM, GOLD, WARM } from './fx.js';
import { clamp, wrap } from './space.js';
import { makeRng } from './rng.js';

const lerp = (a, b, t) => a + (b - a) * t;
export const UP = 6.4; // le traîneau vole à cette hauteur
const BIG = 1.3;
const SNOW = '#eef4fb';
const SHADOW = [0.02, 0.05, 0.12];
const RUBY = [1, 0.3, 0.2];
const STARDUST = [[1, 0.86, 0.5], [1, 0.97, 0.88], [0.62, 0.86, 1]];

// --- Les modèles -----------------------------------------------------------------------

// Un sapin géant sur son îlot de neige : c'est l'écueil de cette nuit-là.
export function firModel(r, shape) {
  const b = new Builder();
  const rand = makeRng(shape + 1);
  const green = rand.pick(['#2c6a4c', '#27604f', '#35714a']);
  b.lathe(0, 0, [{ y: -2.4, r: r * 1.5, color: '#9fbdd6' }, { y: 0.3, r: r * 1.36, color: '#d5e4f1' }, { y: 1.1, r: r * 0.92, color: SNOW }, { y: 1.5, r: r * 0.3, color: SNOW }], 9, { noise: 0.1, rand });
  b.lathe(0, 0, [{ y: 0.8, r: r * 0.2, color: '#5a4636' }, { y: 3, r: r * 0.16, color: '#6b5140' }], 7);
  const [high, rows] = [8.5 + r * 2.1, 4];
  const step = (high - 2.2) / (rows + 0.35);
  for (let i = 0; i < rows; i++) {
    const [y, w] = [2.2 + i * step, r * (1.08 - i * 0.22)];
    b.lathe(0, 0, [
      { y, r: w, color: shade(green, 0.7) }, { y: y + 0.12 * step, r: w * 1.02, color: green }, { y: y + 0.62 * step, r: w * 0.58, color: shade(green, 1.18) },
      { y: y + 0.63 * step, r: w * 0.64, color: SNOW }, { y: y + 1.32 * step, r: w * 0.1, color: SNOW },
    ], 8, { noise: 0.09, rand, turn: rand() * 2 });
  }
  return b.build();
}

// Un chalet et sa cheminée. `lit` : le cadeau est passé, on a rallumé.
function chaletModel(kind, lit) {
  const b = new Builder();
  const wood = ['#8a5a3a', '#7a4a3a', '#6f5a48'][kind];
  const pane = lit ? '#ffd58a' : '#31485c';
  b.lathe(0, 0, [{ y: -2, r: 4.6, color: '#9fbdd6' }, { y: 0.35, r: 4.3, color: '#d5e4f1' }, { y: 0.8, r: 3.4, color: SNOW }], 10, { noise: 0.06, rand: makeRng(kind + 5) });
  b.box(0, 0.6, 0, 3.6, 1.9, 2.8, wood, { topColor: shade(wood, 0.8) });
  // Le toit : deux pans sous une grosse couche de neige
  for (const [y, w, d, color] of [[2.4, 2.15, 2.05, shade(wood, 0.62)], [2.66, 2.2, 2.1, SNOW]]) {
    for (const s of [-1, 1]) b.quad([-w * s, y, s * d], [w * s, y, s * d], [w * s, y + 1.7, 0], [-w * s, y + 1.7, 0], color);
    for (const s of [-1, 1]) {
      b.tri([s * w, y, d * s], [s * w, y, -d * s], [s * w, y + 1.7, 0], color);
    }
  }
  // La cheminée, son chapeau de neige, et l'âtre qui rougeoie dedans
  b.box(1.0, 3.1, -0.55, 0.95, 2.1, 0.95, '#a5533f', { topColor: '#7c3a2c' });
  b.box(1.0, 5.2, -0.55, 1.2, 0.26, 1.2, SNOW);
  b.box(1.0, 5.46, -0.55, 0.6, 0.05, 0.6, lit ? '#ffb45a' : '#22303c', { glow: lit });
  // Fenêtres, porte, couronne
  for (const s of [-1, 1]) {
    for (const x of [-1.05, 1.05]) b.box(x, 1.15, s * 1.42, 0.7, 0.75, 0.06, pane, { glow: lit });
    b.box(s * 1.82, 1.15, 0, 0.06, 0.75, 0.9, pane, { glow: lit });
    b.box(0, 0.7, s * 1.43, 0.75, 1.35, 0.07, shade(wood, 0.55));
    b.box(0, 1.6, s * 1.48, 0.36, 0.36, 0.06, '#3f8a55');
  }
  // Une guirlande le long du toit, éteinte puis allumée
  const bulb = ['#ff6a4d', '#ffd15c', '#7fe0a0', '#7fc8ff'];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(-1.9 + i * 0.76, 2.34, s * 2.08, 0.2, 0.22, 0.2, lit ? bulb[(i + kind) % 4] : '#4d5f6c', { glow: lit });
  if (kind !== 1) b.place([-2.6, 0.6, 1.5], 0, () => b.lathe(0, 0, [{ y: 0, r: 0.6, color: SNOW }, { y: 0.8, r: 0.5, color: SNOW }, { y: 0.9, r: 0.42, color: SNOW }, { y: 1.5, r: 0.3, color: SNOW }, { y: 1.52, r: 0.4, color: '#33454d' }, { y: 1.95, r: 0.32, color: '#33454d' }], 8)); // un bonhomme de neige
  return b.build();
}

const LOOKS = {
  bernard: { nose: true, strap: '#c93a30' },
  galette: { coat: '#c99a63', back: '#a87842', muzzle: '#dcb380', strap: '#2f8f86' },
  monique: { coat: '#8f6a55', back: '#6e4d3d', muzzle: '#a9836b', strap: '#e6b64e' },
  tempete: { coat: '#6d6f7d', back: '#50525f', muzzle: '#8b8d9b', horn: '#3d3f4a', strap: '#5d4a9c' },
  flocon: { coat: '#f4f3ef', back: '#ffffff', muzzle: '#f7ded3', horn: '#c9b28f', strap: '#7fc8ff' },
  lucien: { coat: '#a5653f', back: '#7d4629', muzzle: '#c28257', strap: '#3f8a55' },
};
// Deux images de galop par renne, qu'on alterne.
const beast = (w, id, long) => w.model(`renne-${id}-${long}`, () => {
  const b = new Builder();
  reindeer(b, 0, 0, { ...LOOKS[id], stride: long ? 0.42 : -0.34 });
  return b.build();
});
export const sleighOf = (w) => w.model('traineau-seul', () => {
  const b = new Builder();
  b.place([3.1, 0, 0], 0, () => sleigh(b));
  return b.build();
});

// --- La nuit -----------------------------------------------------------------------------

// Ce qu'une traversée pose en plus dans le décor : une pièce par nom, gardée jusqu'au port.
export function clearParts(w) {
  for (const o of w.helm.parts?.values() ?? []) w.drop(o);
  w.helm.parts = null;
}
export function part(w, key, model, opts) {
  w.helm.parts ??= new Map();
  let o = w.helm.parts.get(key);
  if (!o) {
    o = { mesh: new Mesh(model, w.objMat({ base: 1.5, ...opts })) };
    o.mesh.rotation.order = 'YXZ';
    w.scene.add(o.mesh);
    w.helm.parts.set(key, o);
  }
  return o;
}

export function dropPart(w, key) {
  const o = w.helm.parts?.get(key);
  if (!o) return;
  w.drop(o);
  w.helm.parts.delete(key);
}

// Le traîneau : il se balance, se penche dans les virages, et se pose en douceur au port. Renvoie sa hauteur.
export function poseSleigh(w, mesh, s) {
  const t = w.time;
  const sink = s.state === 'sink' ? clamp(s.dockT / 1.6, 0, 1) : 0;
  const lean = w.helm.chase?.lean ?? 0;
  const y = UP + Math.sin(t * 1.9) * 0.3 - sink * sink * (UP - 0.6);
  mesh.rotation.order = 'YXZ';
  mesh.position.set(s.x, y, s.y);
  mesh.rotation.set(lean * 0.32 + sink * 0.7, -s.h, Math.sin(t * 1.9 + 1) * 0.05 - sink * 0.5 + Math.sin(t * 20) * 0.1 * s.bump);
  w.soft.put(s.x, 0.9, s.y, 3.4, SHADOW, 0.4, 3);
  return y;
}

// Un sillage d'étoiles, plus fourni quand on file.
export function trailSleigh(w, s, y, dt) {
  if (s.state !== 'sail') return;
  const [c, n] = [Math.cos(s.h), Math.sin(s.h)];
  for (let k = dt * (10 + s.v * 3); k > Math.random(); k--) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const back = 2.2 + Math.random();
    w.glow.add({ x: s.x - c * back - n * side * 1.1, y: y + 0.1, z: s.y - n * back + c * side * 1.1, vx: (Math.random() - 0.5) * 1.6, vz: (Math.random() - 0.5) * 1.6, vy: 0.7 - Math.random(), grav: 0.8, size: 0.5 + Math.random() * 0.5, grow: -0.35, life: 1.1 + Math.random() * 0.7, color: STARDUST[Math.floor(Math.random() * 3)], alpha: 0.9 });
  }
}

export function drawRide(w, night, dt) {
  const { helm } = night;
  const { ship } = helm;
  const t = w.time;
  const [c, n] = [Math.cos(ship.h), Math.sin(ship.h)];
  drawChalets(w, helm, dt);
  // Un sapin entre l'œil et le traîneau se tasse, le temps qu'on passe.
  const eye = w.helm.chase?.yaw ?? 0;
  for (const r of night.reefs) {
    const o = w.reefs.get(r.id);
    const [dx, dy] = [r.x - ship.x, r.y - ship.y];
    const back = dx * Math.sin(eye) + dy * Math.cos(eye);
    const aside = Math.abs(dx * Math.cos(eye) - dy * Math.sin(eye));
    const low = back > -1 && back < 62 && aside < r.r + 3 + back * 0.06 ? 1 : 0;
    o.low = (o.low ?? 0) + (low - (o.low ?? 0)) * Math.min(1, dt * 5);
    o.mesh.scale.y = 1 - 0.72 * o.low;
  }

  // Les rennes perdus : un halo doré quand la lumière les montre, et un grelot qui clignote dans le noir.
  for (const [i, r] of helm.herd.entries()) {
    const o = part(w, r.id, beast(w, r.id, false), r.id === 'flocon' ? { base: 1.9 } : undefined);
    const place = r.got ? helm.team.indexOf(r.id) + 2 : -1;
    const sit = !r.got && r.gait === 'dort';
    const beat = Math.sin(t * (sit ? 2 : 11) + i * 1.3);
    if (!sit) o.mesh.geometry = beast(w, r.id, beat > 0);
    const bob = beat * (sit ? 0.15 : 0.28);
    if (r.got) {
      o.join = Math.min(1, (o.join ?? 0) + dt * 1.5);
      const at = harnessAt(w, ship, place);
      const k = o.join * o.join * (3 - 2 * o.join);
      o.mesh.position.set(lerp(o.x, at.x, k), lerp(o.y, at.y, k) + bob + Math.sin(k * Math.PI) * 2.4, lerp(o.z, at.z, k));
      o.mesh.rotation.set(0, -(o.h + wrap(at.h - o.h) * k), beat * 0.09);
      if (k < 1) w.spark(o.mesh.position.x, o.mesh.position.y + 1, o.mesh.position.z, GOLD);
    } else {
      o.fade = r.lost ? Math.min(1, (o.fade ?? 0) + dt * 0.5) : 0; // manqué : il rentre tout seul, par le haut
      const y = UP - 0.4 + bob + o.fade * o.fade * 40;
      Object.assign(o, { x: r.x, y, z: r.y, h: r.h });
      o.mesh.position.set(r.x, y, r.y);
      o.mesh.rotation.set(0, -r.h, sit ? 0 : beat * 0.09);
      o.mesh.visible = o.fade < 1 && Math.abs(r.y - ship.y) < 170;
      if (!o.mesh.visible) continue;
      const lit = r.called ? 1 : 0.4;
      const wink = Math.max(0, Math.sin(t * 5 + i)) ** 4;
      w.glow.put(r.x, y + 1.6, r.y, 6 + wink * 3, GOLD, (0.25 + 0.45 * wink) * lit);
      w.addSeaGlow(r.x, r.y, 10, 0.5 * lit, GOLD);
      if (sit && r.called && Math.random() < dt * 5) w.glow.add({ x: r.x, y: y + 3.4, z: r.y, vy: 2.2, size: 0.8, grow: -0.2, life: 1.1, color: CREAM, alpha: 0.8 });
    }
    o.mesh.scale.setScalar(BIG);
    if (r.nose && o.mesh.visible) {
      const h = -o.mesh.rotation.y;
      const [x, z] = [o.mesh.position.x + Math.cos(h) * 1.95 * BIG, o.mesh.position.z + Math.sin(h) * 1.95 * BIG];
      w.glow.put(x, o.mesh.position.y + 2.2 * BIG, z, 5 + Math.sin(t * 4), RUBY, 0.9);
      if (r.got) w.addSeaGlow(ship.x + c * 17, ship.y + n * 17, 24, 0.4, RUBY);
    }
  }
  // Les deux qui lui restaient
  for (const k of [0, 1]) {
    const o = part(w, `reste-${k}`, beast(w, k ? 'lucien' : 'galette', false));
    const at = harnessAt(w, ship, k);
    const beat = Math.sin(t * 11 + k * 2.4);
    o.mesh.geometry = beast(w, k ? 'monique' : 'galette', beat > 0);
    o.mesh.position.set(at.x, at.y + beat * 0.28, at.z);
    o.mesh.rotation.set(0, -at.h, beat * 0.09);
    o.mesh.scale.setScalar(BIG);
  }
  // Les rênes, jusqu'à la dernière paire
  const last = Math.floor((helm.team.length + 1) / 2);
  for (const side of [-1, 1]) {
    let from = [ship.x + c * 1.6 - n * side * 0.5, w.helm.high + 2.2, ship.y + n * 1.6 + c * side * 0.5];
    for (let p = 0; p <= last; p++) {
      const at = harnessAt(w, ship, p * 2, side);
      const to = [at.x, at.y + 2.1, at.z];
      w.ribbons.quad([from[0], from[1] - 0.05, from[2]], [from[0], from[1] + 0.06, from[2]], [to[0], to[1] + 0.06, to[2]], [to[0], to[1] - 0.05, to[2]], WARM, 0.75, 0.75);
      from = to;
    }
  }
}

// La place d'un renne dans l'attelage : deux par deux, et la file prend les virages avant le traîneau.
function harnessAt(w, ship, place, edge) {
  const lean = w.helm.chase?.lean ?? 0;
  const far = 4.6 + Math.floor(place / 2) * 3.4;
  const side = (edge ?? (place % 2 ? 1 : -1)) * (edge ? 1.35 : 0.95) + lean * far * far * 0.034;
  const h = ship.h + lean * far * 0.07;
  const [c, n] = [Math.cos(ship.h), Math.sin(ship.h)];
  return { x: ship.x + c * far - n * side, y: (w.helm.high ?? UP) - 0.2, z: ship.y + n * far + c * side, h };
}

// Les chalets : la cheminée fait signe, le cadeau tombe, et tout s'allume.
function drawChalets(w, helm, dt) {
  const { ship } = helm;
  const t = w.time;
  for (const b of helm.buoys) {
    const kind = b.id % 3;
    const on = b.glow > 0.9;
    const o = part(w, `chalet-${b.id}`, w.model(`chalet-${kind}-${false}`, () => chaletModel(kind, false)), { base: 1.35 });
    if (on !== !!o.on) {
      o.on = on;
      o.mesh.geometry = w.model(`chalet-${kind}-${on}`, () => chaletModel(kind, on));
      for (let i = 0; i < 16; i++) w.spark(b.x, 7, b.y, STARDUST[i % 3]);
    }
    o.mesh.visible = Math.abs(b.y - ship.y) < 210;
    if (!o.mesh.visible) continue;
    const turn = b.id * 1.9;
    o.mesh.position.set(b.x, 0, b.y);
    o.mesh.rotation.y = -turn;
    // La cheminée n'est pas au milieu du toit
    const [x, z] = [b.x + Math.cos(turn) * 1.0 + Math.sin(turn) * 0.55, b.y + Math.sin(turn) * 1.0 - Math.cos(turn) * 0.55];
    if (b.lit && !on) {
      const g = part(w, `cadeau-${b.id}`, w.model(`cadeau-${b.id % 3}`, () => giftModel(b.id)), { base: 1.8 });
      g.from ??= { x: ship.x, z: ship.y };
      const k = b.glow / 0.9;
      g.mesh.position.set(lerp(g.from.x, x, k), lerp(UP + 1.4, 5.2, k) + Math.sin(k * Math.PI) * 1.6, lerp(g.from.z, z, k));
      g.mesh.rotation.set(k * 5, k * 7, 0);
      g.mesh.scale.setScalar(0.62);
    } else dropPart(w, `cadeau-${b.id}`);
    if (on) {
      w.glow.put(b.x, 2.2, b.y, 13, GOLD, 0.55);
      w.glow.put(x, 5.7, z, 3 + Math.sin(t * 7 + b.id) * 0.5, WARM, 0.9);
      w.addSeaGlow(b.x, b.y, 16, 0.75, GOLD);
      if (Math.random() < dt * 4) w.soft.add({ x, y: 5.8, z, vy: 1.5, vx: 0.5, size: 0.6, grow: 0.8, life: 2, color: [0.72, 0.74, 0.8], alpha: 0.3 });
    } else if (!b.passed) {
      const wink = Math.max(0, Math.sin(t * 3 + b.id * 1.7)) ** 3;
      w.glow.put(x, 6.2, z, 2.6 + 2.6 * wink, [0.72, 0.9, 1], 0.4 + 0.6 * wink);
      w.addSeaGlow(b.x, b.y, 8, 0.2 + 0.3 * wink, [0.5, 0.75, 0.9]);
    }
  }
}
