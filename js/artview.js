// L'image des seconds pouvoirs. Leurs règles sont dans arts.js ; `w` est le monde (scene.js).
import { Mesh } from '../vendor/three.min.js';
import { Builder, TAU, shipModels } from './models.js';
import { ANCHOR_TIME, NET_TIME } from './arts.js';
import { CREAM, FOAM, GHOST, GOLD, ICE, WARM } from './fx.js';
import { shared, waveAt } from './shaders.js';
import { clamp } from './space.js';

const RED = [0.89, 0.32, 0.25];
const WHITE = [1, 0.97, 0.9];
const ROPE = [0.95, 0.87, 0.7];
const BACK = 1.5; // secondes que dure l'image du temps qui recule
const HULK = 1.75; // le vaisseau de Corbin revient en plus grand
const clamp01 = (v) => clamp(v, 0, 1);

// Une ceinture à la taille de la coque, rouge et blanche.
function beltModel(L, W) {
  const b = new Builder();
  const tube = 0.42;
  const at = (a, k) => [Math.cos(a) * (L + tube * Math.cos(k)), 0.35 + tube * Math.sin(k), Math.sin(a) * (W + tube * Math.cos(k))];
  for (let i = 0; i < 24; i++) for (let j = 0; j < 7; j++) {
    const [a0, a1, k0, k1] = [(i / 24) * TAU, ((i + 1) / 24) * TAU, (j / 7) * TAU, ((j + 1) / 7) * TAU];
    b.quad(at(a0, k1), at(a1, k1), at(a1, k0), at(a0, k0), Math.floor(i / 3) % 2 ? '#fff6e6' : '#e2513f', 0.35);
  }
  return b.build();
}

// Un objet qui dure tant que le pouvoir dure : créé au besoin, retiré par `sweep`.
function piece(w, key, make) {
  let o = w.arts.pieces.get(key);
  if (!o) {
    o = make();
    w.scene.add(o.mesh);
    w.arts.pieces.set(key, o);
  }
  o.used = true;
  return o;
}
function sweep(w) {
  for (const [key, o] of w.arts.pieces) {
    if (!o.used) {
      w.drop(o);
      w.arts.pieces.delete(key);
    }
    o.used = false;
  }
}

export const newArts = () => ({ pieces: new Map(), back: null, tick: 0 });
export function clearArts(w) {
  for (const o of w.arts.pieces.values()) w.drop(o);
  w.arts = newArts();
}

export function drawArts(w, night, dt) {
  const show = w.arts;
  const beat = (show.tick -= dt) <= 0;
  if (beat) show.tick = 0.9;
  if (night.blaze > 0) drawBlaze(w, night, dt);
  if (night.anchor > 0) drawMoored(w, night, beat);
  for (const s of night.ships) if (s.belted && s.state === 'sail') drawBelt(w, s);
  if (night.net) drawNet(w, night, dt);
  if (night.hulk) drawHulk(w, night.hulk, dt);
  if (show.back && (show.back.t += dt) > BACK) show.back = null;
  if (show.back) drawBack(w, show.back);
  sweep(w);
}

// --- Grand feu : la lanterne devient un petit soleil ----------------------------------------

function drawBlaze(w, night, dt) {
  const L = shared.uLamp.value;
  const t = w.time;
  const k = Math.min(1, night.blaze * 1.6);
  w.glow.put(L.x, L.y, L.z, 17 + Math.sin(t * 17) * 1.2, GOLD, 0.75 * k);
  w.glow.put(L.x, L.y, L.z, 8 + Math.sin(t * 29) * 0.8, CREAM, 0.9 * k);
  // Des rayons tournent autour de la lampe.
  for (let i = 0; i < 10; i++) {
    const a = t * 0.7 + (i / 10) * TAU;
    const far = 8 + 3 * Math.sin(t * 5 + i * 1.9);
    const [c, n] = [Math.cos(a), Math.sin(a)];
    const at = (d, side) => [L.x + c * d - n * side, L.y, L.z + n * d + c * side];
    w.ribbons.quad(at(2.2, 0.55), at(2.2, -0.55), at(far, -0.06), at(far, 0.06), GOLD, 0.75 * k, 0);
  }
  for (const b of night.beams) w.addSeaGlow(b.x, b.y, b.R * 1.15, 0.28 * k, GOLD);
  if (Math.random() < dt * 40) {
    const b = night.beam;
    const [a, d] = [Math.random() * TAU, Math.sqrt(Math.random()) * b.R];
    w.glow.add({ x: b.x + Math.cos(a) * d, y: 0.8, z: b.y + Math.sin(a) * d, vy: 3 + Math.random() * 3, size: 0.8, grow: -0.5, life: 1.1, color: Math.random() < 0.4 ? CREAM : GOLD, alpha: 0.9 * k });
  }
}

// --- Mouillage : une chaîne plonge devant chaque étrave --------------------------------------

function drawMoored(w, night, beat) {
  const k = Math.min(1, night.anchor * 2, (ANCHOR_TIME - night.anchor) * 4);
  for (const s of night.ships) {
    if (s.state !== 'sail' || s.ghost) continue;
    const y = w.ships.get(s.id)?.mesh.position.y ?? 0;
    const [c, n] = [Math.cos(s.h), Math.sin(s.h)];
    const bow = s.r * 1.7;
    // Huit maillons, de l'étrave à l'eau.
    for (let i = 0; i < 8; i++) {
      const d = bow + i * 0.55 * k;
      const high = y + 1.9 - i * 0.26;
      w.ribbons.quad([s.x + c * d - n * 0.2, high, s.y + n * d + c * 0.2], [s.x + c * d + n * 0.2, high, s.y + n * d - c * 0.2], [s.x + c * (d + 0.34) + n * 0.2, high - 0.16, s.y + n * (d + 0.34) - c * 0.2], [s.x + c * (d + 0.34) - n * 0.2, high - 0.16, s.y + n * (d + 0.34) + c * 0.2], i % 2 ? WHITE : ROPE, 0.95 * k, 0.95 * k);
    }
    const [x, z] = [s.x + c * (bow + 4.6), s.y + n * (bow + 4.6)];
    if (beat) w.ring(x, z, ICE, 0.8, 5, 1.1);
    w.glow.put(x, 0.7, z, 1.6, ICE, 0.7 * k, 2);
  }
}

// --- Ceintures de liège ------------------------------------------------------------------------------------

function drawBelt(w, s) {
  const ship = w.ships.get(s.id);
  if (!ship) return;
  const o = piece(w, `ceinture-${s.id}`, () => {
    const g = ship.mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const { max, min } = g.boundingBox;
    const [L, W] = [Math.min(9, Math.max(max.x, -min.x) + 0.5), Math.min(4.6, Math.max(max.z, -min.z) + 0.7)].map((v) => Math.round(v * 2) / 2);
    return { mesh: new Mesh(w.model(`ceinture-${L}-${W}`, () => beltModel(L, W)), w.objMat({ base: 1.6 })), grow: 0 };
  });
  o.grow += (1 - o.grow) * 0.14;
  o.mesh.position.copy(ship.mesh.position);
  o.mesh.rotation.copy(ship.mesh.rotation);
  o.mesh.scale.setScalar(ship.mesh.scale.x * (1.6 - 0.6 * o.grow));
}

// --- Filet : un grand rond de mailles, bordé de flotteurs ----------------------------------------

function drawNet(w, night, dt) {
  const { net } = night;
  const t = w.time;
  const age = NET_TIME - net.t;
  const k = Math.min(1, net.t * 1.5);
  const R = net.R * (1 - (1 - Math.min(1, age * 2.6)) ** 3);
  const at = (x, z) => [x, waveAt(x, z, t) * 0.8 + 0.35, z];
  const step = 3.2;
  // Deux familles de cordes, en biais. Elles se courbent un peu avec la houle.
  for (const turn of [0.5, 0.5 + Math.PI / 2]) {
    const [c, n] = [Math.cos(turn), Math.sin(turn)];
    for (let off = -Math.floor(R / step) * step; off < R; off += step) {
      const half = Math.sqrt(Math.max(0, R * R - off * off));
      const parts = Math.max(1, Math.round(half / 4));
      const P = (d, side) => at(net.x + c * d - n * (off + side), net.y + n * d + c * (off + side));
      for (let i = 0; i < parts; i++) {
        const [d0, d1] = [i, i + 1].map((j) => ((j / parts) * 2 - 1) * half);
        w.ribbons.quad(P(d0, 0.13), P(d0, -0.13), P(d1, -0.13), P(d1, 0.13), ROPE, 0.55 * k, 0.55 * k);
      }
    }
  }
  const floats = 22;
  for (let i = 0; i < floats; i++) {
    const [a, b] = [(i / floats) * TAU, ((i + 1) / floats) * TAU];
    const [x, y, z] = at(net.x + Math.cos(a) * R, net.y + Math.sin(a) * R);
    const E = (q, r) => at(net.x + Math.cos(q) * r, net.y + Math.sin(q) * r);
    w.ribbons.quad(E(a, R - 0.2), E(a, R + 0.2), E(b, R + 0.2), E(b, R - 0.2), ROPE, 0.9 * k, 0.9 * k);
    w.soft.put(x, y + 0.45, z, 0.95, i % 2 ? WHITE : RED, k, 1);
  }
  w.addSeaGlow(net.x, net.y, R * 1.1, 0.22 * k, WARM);
  // Ce qui est pris se débat.
  for (const f of night.foes) if (!f.dead && Math.hypot(f.x - net.x, f.y - net.y) < net.R) {
    if (Math.random() < dt * 5) w.splash(f.x, f.y, 3, 5);
  }
}

// --- À rebours : une horloge tourne à l'envers sur la mer -----------------------------------------

function drawBack(w, { t, back }) {
  const k = 1 - clamp01(t / BACK);
  const R = 30;
  const y = 0.9;
  const spoke = (a, near, far, wide, col, alpha) => {
    const [c, n] = [Math.cos(a), Math.sin(a)];
    const at = (d, side) => [c * d - n * side, y, n * d + c * side];
    w.ribbons.quad(at(near, wide), at(near, -wide), at(far, -wide), at(far, wide), col, alpha, alpha);
  };
  for (let i = 0; i < 12; i++) spoke((i / 12) * TAU, R - (i % 3 ? 3 : 6), R, i % 3 ? 0.45 : 0.9, CREAM, Math.min(1, 1.5 * k));
  // Les aiguilles reculent, vite puis lentement ; un éventail pâle les suit.
  const turn = -Math.PI / 2 - TAU * (1 - k ** 3);
  for (let i = 0; i < 9; i++) spoke(turn + i * 0.09, 13, R - 4, 1.3, ICE, 0.3 * k * (1 - i / 9));
  spoke(turn, 13, R - 4, 0.6, CREAM, Math.min(1, 1.5 * k));
  spoke(turn / 12 - 0.6, 13, R - 10, 0.85, CREAM, Math.min(1, 1.5 * k));
  for (const [a, far] of [[turn, R - 4], [turn / 12 - 0.6, R - 10]]) for (let d = 14; d < far; d += 1.6) w.glow.put(Math.cos(a) * d, y, Math.sin(a) * d, 1.7, ICE, 0.8 * k);
  // De chaque navire, un pointillé vers l'endroit où il était.
  for (const [x0, z0, x1, z1] of back) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    if (d < 1) continue;
    const [c, n] = [(x1 - x0) / d, (z1 - z0) / d];
    const run = clamp01(t * 2.6);
    for (let q = 0; q < d * run; q += 1.7) {
      const [x, z] = [x0 + c * q, z0 + n * q];
      w.glow.put(x, 1.2, z, 0.75 + 0.4 * (q / d), q % 3.4 < 1.7 ? ICE : CREAM, 0.95 * k);
    }
  }
}

// --- Abordage : le vaisseau de Corbin, en plus grand, toutes voiles dehors ----------------------------

function drawHulk(w, h, dt) {
  const o = piece(w, 'vaisseau', () => ({ mesh: new Mesh(w.model('abordage', shipModels.corbin), w.objMat({ opacity: 0.86, base: 1.8 })), wake: [], next: 0 }));
  const s = { x: h.x, y: h.y, h: h.a, v: 9, r: 5, id: 0, state: 'sail', ghost: true, held: 0, bump: 0 };
  const y = w.pose(o.mesh, s);
  o.mesh.scale.setScalar(HULK * Math.min(1, 0.35 + h.t * 3));
  o.mesh.rotation.z += 0.09 + Math.sin(h.t * 9) * 0.03; // l'étrave se cabre
  o.mesh.material.uniforms.uWraith.value = 0.85;
  o.next -= dt; // il va si vite que son sillage doit se resserrer
  if (!w.cloud.value) w.drawWake(s, o, dt);
  const [c, n] = [Math.cos(h.a), Math.sin(h.a)];
  w.glow.put(h.x, y + 9, h.y, 26, GHOST, 0.5);
  w.glow.put(h.x + c * 9, y + 3, h.y + n * 9, 9, CREAM, 0.65);
  w.addSeaGlow(h.x, h.y, 24, 1, GHOST);
  for (let i = 0; i < 3; i++) if (Math.random() < dt * 45) {
    const side = (Math.random() - 0.5) * 9;
    w.glow.add({ x: h.x - c * 8 - n * side, y: 1 + Math.random() * 9, z: h.y - n * 8 + c * side, vx: -c * 6, vz: -n * 6, vy: 1, size: 1.3, grow: -0.8, life: 1.1, color: GHOST, alpha: 0.9 });
  }
  if (Math.random() < dt * 30) w.splash(h.x + c * 10, h.y + n * 10, 5, 9);
}

// Ce que leurs événements font jaillir.
export const ART_FX = {
  ceinture(w, e) {
    w.ring(e.x, e.y, WHITE, 3, 15, 0.7);
    w.splash(e.x, e.y, 22, 10);
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * TAU;
      w.soft.add({ x: e.x, y: 1.4, z: e.y, vx: Math.cos(a) * 9, vz: Math.sin(a) * 9, vy: 6 + Math.random() * 6, grav: 17, size: 0.6 + Math.random() * 0.5, life: 1.3, color: i % 2 ? WHITE : RED, alpha: 1, kind: 1 });
    }
    w.shake = Math.max(w.shake, 0.3);
  },
  dechire(w, e) {
    w.splash(e.x, e.y, 34, 13);
    w.ring(e.x, e.y, ROPE, 4, 26, 0.8);
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * TAU;
      w.soft.add({ x: e.x + Math.cos(a) * 9, y: 1, z: e.y + Math.sin(a) * 9, vx: Math.cos(a) * 8, vz: Math.sin(a) * 8, vy: 7 + Math.random() * 6, grav: 16, size: 0.5 + Math.random() * 0.4, life: 1.4, color: i % 3 ? ROPE : RED, alpha: 1, kind: 1 });
    }
    w.shake = Math.max(w.shake, 0.5);
  },
  arriere(w, e) {
    w.arts.back = { t: 0, back: e.back };
    for (const [, , x, z] of e.back) w.ring(x, z, ICE, 1.5, 9, 0.9);
  },
  repris(w, e) {
    w.splash(e.x, e.y, 20, 11);
    w.ring(e.x, e.y, CREAM, 2, 14, 1);
    for (let i = 0; i < 20; i++) w.spark(e.x, 2, e.y, i % 2 ? ICE : FOAM);
  },
};
