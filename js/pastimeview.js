// L'image des moutons, de la boule à facettes et des réverbères. Leurs règles sont dans pastimes.js.
// `w` est le monde (scene.js), `part` range les modèles d'un imprévu.
import { Builder, TAU, shade } from './models.js';
import { ball } from './drifters.js';
import { trailer } from './desert.js';
import { sledged } from './crystal.js';
import { CREAM, FOAM, GOLD, WARM } from './fx.js';

const DISCO = [[1, 0.36, 0.62], [0.3, 0.85, 1], [1, 0.82, 0.3], [0.45, 1, 0.55], [0.72, 0.5, 1]];
const LAMPS = [[1, 0.72, 0.3], [1, 0.42, 0.5], [0.42, 0.85, 1], [0.5, 1, 0.6]];
const POSTS = ['#ffc65a', '#ff7f92', '#7fdcff', '#8df0a0'];

// --- Le mouton -----------------------------------------------------------------------------

// Une boule de laine sur quatre pattes, avec sa bouée : on ne sait jamais.
export function sheepModel() {
  const b = new Builder();
  const [wool, light, face] = ['#f3ead8', '#fffaf0', '#3d3547'];
  for (const [x, y, z, r] of [[0, 1.35, 0, 1.3], [-1.0, 1.4, 0, 1.0], [0.95, 1.45, 0, 0.98]]) ball(b, x, y, z, r, wool);
  for (const [x, y, z, r] of [[-0.6, 1.95, 0.55, 0.72], [-0.5, 2.0, -0.55, 0.74], [0.45, 2.05, 0.5, 0.74], [0.5, 2.0, -0.55, 0.7], [0, 2.4, 0, 0.72], [-1.75, 1.75, 0, 0.42]]) ball(b, x, y, z, r, light, 0.08);
  for (const [x, z] of [[-0.8, -0.6], [-0.8, 0.6], [0.8, -0.6], [0.8, 0.6]]) b.box(x, -0.7, z, 0.34, 1.3, 0.34, face);
  // La tête, les oreilles, le toupet
  b.loft([{ x: 1.5, y: 2.25, h: 0.42, w: 0.42, color: face }, { x: 2.1, y: 2.15, h: 0.5, w: 0.46, color: face }, { x: 2.75, y: 1.9, h: 0.34, w: 0.34, color: shade(face, 1.3) }, { x: 2.95, y: 1.86, h: 0.1, w: 0.12, color: shade(face, 1.3) }], 8);
  for (const s of [-1, 1]) {
    b.tri([1.75, 2.45, s * 0.35], [1.5, 2.3, s * 1.15], [1.95, 2.2, s * 0.45], face);
    b.box(2.32, 2.28, s * 0.42, 0.22, 0.24, 0.1, '#ffffff', { glow: 0.5 });
    b.box(2.4, 2.32, s * 0.47, 0.1, 0.13, 0.06, '#17131d');
  }
  ball(b, 1.72, 2.78, 0, 0.46, light, 0.08);
  // La bouée, à grandes rayures
  const ring = (a, k) => [Math.cos(a) * (1.95 + 0.42 * Math.cos(k)) * 1.12 - 0.05, 0.62 + 0.42 * Math.sin(k), Math.sin(a) * (1.5 + 0.42 * Math.cos(k))];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {
    const [a0, a1, k0, k1] = [(i / 12) * TAU, ((i + 1) / 12) * TAU, (j / 6) * TAU, ((j + 1) / 6) * TAU];
    b.quad(ring(a0, k1), ring(a1, k1), ring(a1, k0), ring(a0, k0), Math.floor(i / 2) % 2 ? '#fff6e6' : '#e2513f');
  }
  return b.build();
}

// --- La boule à facettes -------------------------------------------------------------------

// Le radeau : une piste de danse en damier, et le portique.
export function floorModel() {
  const b = new Builder();
  b.box(0, -0.7, 0, 7.4, 1.1, 7.4, '#3a2a55', { topColor: '#241a38' });
  const tiles = ['#ff5f9e', '#4cd9ff', '#ffd34d', '#73f08a', '#b885ff'];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) b.box((i - 2) * 1.36, 0.4, (j - 2) * 1.36, 1.22, 0.14, 1.22, tiles[(i * 2 + j) % 5], { glow: 0.55 });
  for (const s of [-1, 1]) {
    b.box(0, 0.4, s * 3.4, 0.42, 8.0, 0.42, '#d9c48a', { top: 0.8 });
    for (const x of [-1, 1]) b.box(x * 0.9, 0.4, s * 3.4, 1.5, 0.3, 0.42, '#b79c5e');
  }
  b.box(0, 8.2, 0, 0.5, 0.42, 7.4, '#d9c48a');
  b.pole(0, 7.4, 0, 0.9, 0.09, '#8f7a4a');
  return b.build();
}
export const BALL_AT = 5.3;
export function mirrorBallModel() {
  const b = new Builder();
  const tints = ['#ffffff', '#b9cbd6', '#dfeaf0', '#8ea6b6', '#f6d7e6', '#cfeaff', '#fff0c4'];
  const r = 2.25;
  const at = (i, j) => {
    const [a, k] = [(i / 14) * TAU, (j / 8 - 0.5) * Math.PI];
    return [Math.cos(a) * Math.cos(k) * r, Math.sin(k) * r, Math.sin(a) * Math.cos(k) * r];
  };
  for (let j = 0; j < 8; j++) for (let i = 0; i < 14; i++) b.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), tints[(i * 5 + j * 3) % 7], (i * 3 + j * 5) % 4 ? 0.12 : 0.75);
  return b.build();
}

// --- Le réverbère --------------------------------------------------------------------------

export function streetlampModel(id) {
  const b = new Builder();
  const [iron, light, color] = ['#2f4a4d', '#4a6d6c', POSTS[id]];
  b.lathe(0, 0, [{ y: -0.8, r: 1.6, color: shade(color, 0.6) }, { y: 0.35, r: 2.1, color: shade(color, 0.85) }, { y: 0.75, r: 1.9, color: '#fff1dc' }, { y: 1.0, r: 0.9, color: iron }, { y: 1.5, r: 0.55, color: light }], 12);
  b.lathe(0, 0, [{ y: 1.4, r: 0.34, color: iron }, { y: 3.4, r: 0.24, color: light }, { y: 3.6, r: 0.42, color: light }, { y: 3.8, r: 0.22, color: iron }, { y: 6.4, r: 0.18, color: light }, { y: 6.6, r: 0.46, color: iron }], 8);
  b.box(0, 5.6, 0, 1.9, 0.14, 0.14, iron); // la barre où l'on pose l'échelle
  // La lanterne, à quatre vitres
  const pane = (y, k) => [[-k, y, -k], [k, y, -k], [k, y, k], [-k, y, k]];
  const [low, high] = [pane(6.7, 0.5), pane(8.2, 0.95)];
  for (let i = 0; i < 4; i++) b.quad(high[i], high[(i + 1) % 4], low[(i + 1) % 4], low[i], color, 0.55);
  for (let i = 0; i < 4; i++) b.quad(...[pane(8.2, 1.12)[i], pane(8.2, 1.12)[(i + 1) % 4], pane(9.1, 0.3)[(i + 1) % 4], pane(9.1, 0.3)[i]].reverse(), shade(color, 0.8), 0.25);
  ball(b, 0, 9.3, 0, 0.26, color, 0.4);
  return b.build();
}

// --- Dessin --------------------------------------------------------------------------------

export const makePastimes = (part) => ({
  moutons(w, n, o, dt) {
    const t = w.time;
    const land = w.sand.value > 0 || w.glass.value > 0 || w.cloud.value > 0;
    for (const s of o.list) {
      const k = part(w, `mouton${s.id}`, 'mouton', sheepModel, { base: 1.8 });
      const m = k.mesh;
      const y = w.pose(m, { ...s, held: 0, bump: 0 });
      // À la nage, il dodeline ; au sec, il trotte. Effrayé, il saute.
      const trot = Math.abs(Math.sin(t * (3 + s.v * 0.9) + s.hop)) * (land ? 0.5 : 0.18) * Math.min(1, s.v / 2);
      m.position.y = y + (w.cloud.value ? 1.6 : land ? 0.75 : 0.1) + trot * (1 + s.fear);
      m.rotation.z += Math.sin(t * 2.1 + s.hop) * 0.07;
      m.scale.setScalar(1.32);
      m.material.uniforms.uTint.value.setScalar(1 + s.fear * 0.2);
      if (!w.cloud.value) w.drawWake({ ...s, state: 'sail' }, k, dt);
      w.addSeaGlow(s.x, s.y, 6, 0.32, CREAM);
      if (s.fear > 0.9 && Math.random() < dt * 5) w.soft.add({ x: s.x, y: y + 2, z: s.y, vy: 1.5, size: 0.5, grow: 0.8, life: 0.8, color: CREAM, alpha: 0.7 });
    }
  },

  boule(w, n, o, dt) {
    const t = w.time;
    const raft = w.sand.value ? part(w, 'piste', 'piste-roues', () => trailer(floorModel(), 2.6, 2.6, 0.8), { base: 1.5 }) : w.glass.value ? part(w, 'piste', 'piste-patins', () => sledged(floorModel(), 3, 2.4, 0.7), { base: 1.5 }) : part(w, 'piste', 'piste', floorModel, { base: 1.5 });
    const globe = part(w, 'boule', 'boule', mirrorBallModel, { base: 1.9 });
    const y = w.pose(raft.mesh, { ...o, held: 0, bump: 0 }) + (w.cloud.value ? 1.8 : 0.4);
    raft.mesh.position.y = y;
    raft.mesh.scale.setScalar(1.1);
    raft.turn = (raft.turn ?? 0) + dt * (0.25 + o.spin * 5);
    const swing = Math.sin(t * 1.4) * 0.35 * (1 - o.spin * 0.6);
    const top = y + BALL_AT * 1.1;
    globe.mesh.position.set(o.x + swing, top, o.y);
    globe.mesh.rotation.set(0, raft.turn, 0);
    globe.mesh.scale.setScalar(1.1);
    w.drawWake({ ...o, state: 'sail' }, raft, dt);
    w.glow.put(o.x, top, o.y, 6 + o.spin * 5, CREAM, 0.22 + 0.2 * o.spin);
    w.addSeaGlow(o.x, o.y, 9 + 5 * o.spin, 0.35 + 0.35 * o.spin, DISCO[Math.floor(t * 4) % 5]);
    // Un reflet qui court sur la boule, même quand elle dort
    for (let i = 0; i < 4; i++) {
      const a = raft.turn * 1.4 + i * 1.7;
      if (Math.sin(a) > -0.2) w.glow.put(o.x + swing + Math.cos(a) * 2.1, top + Math.sin(i * 2.4) * 1.5, o.y + Math.sin(a) * 2.1, 1.7, CREAM, 0.9);
    }
    n.glints.forEach((g, i) => {
      const col = DISCO[i];
      const beat = 0.8 + 0.2 * Math.sin(t * 13 + i * 2);
      w.glow.put(g.x, 0.9, g.y, g.R * 1.9, col, 0.55 * beat);
      w.glow.put(g.x, 0.9, g.y, g.R * 0.9, CREAM, 0.35 * beat);
      w.addSeaGlow(g.x, g.y, g.R * 1.5, 0.95 * beat, col);
      // Le rayon, de la boule au rond
      const a = Math.atan2(g.y - o.y, g.x - o.x);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const wide = g.R * 0.85;
      w.ribbons.quad([o.x - s * 0.3, top, o.y + c * 0.3], [o.x + s * 0.3, top, o.y - c * 0.3], [g.x + s * wide, 0.8, g.y - c * wide], [g.x - s * wide, 0.8, g.y + c * wide], col, 0.5 * o.spin, 0.05, -5, -5);
      if (Math.random() < dt * 4) w.spark(g.x + (Math.random() - 0.5) * g.R, 0.8, g.y + (Math.random() - 0.5) * g.R, col);
    });
  },

  reverberes(w, n, o, dt) {
    const t = w.time;
    for (const l of o.list) {
      const k = part(w, `lampe${l.id}`, `reverbere-${l.id}`, () => streetlampModel(l.id), { base: 1.6 });
      const m = k.mesh;
      const y = w.pose(m, { ...l, held: 0, bump: 0 });
      const deep = (1 - l.up) * 14;
      m.visible = l.up > 0.02;
      m.position.y = y + (w.cloud.value ? 1.4 : 0) - deep;
      m.scale.setScalar(1.4);
      const col = LAMPS[l.id];
      const lit = Math.max(l.glow, l.held > 0 ? 0.5 : 0);
      m.material.uniforms.uTint.value.setScalar(1 + lit * 0.7);
      // La lanterne suit le balancement du poteau.
      m.rotation.x *= 0.6;
      m.rotation.z *= 0.6;
      const tall = 7.5 * 1.4;
      const [hx, high, hz] = [l.x - Math.sin(m.rotation.z) * tall, m.position.y + tall, l.y + Math.sin(m.rotation.x) * tall];
      w.glow.put(hx, high, hz, 5 + lit * 10 + Math.sin(t * 7 + l.id) * 0.25, col, (0.5 + 0.5 * lit) * l.up);
      if (lit > 0.05) w.glow.put(hx, high, hz, 2 + lit * 3, CREAM, 0.9 * lit * l.up);
      w.addSeaGlow(l.x, l.y, 8 + lit * 9, (0.4 + 0.6 * lit) * l.up, col);
      // Pendant qu'on le garde dans la lumière, un cercle se ferme autour de lui.
      if (l.held > 0) w.glow.put(l.x, 1, l.y, 9 - l.held * 14, col, 0.9, 2);
      if (l.up < 0.9 && o.t < 3 && Math.random() < dt * 12) w.bubble(l.x, l.y);
    }
  },
});

const burst = (w, e, cols, n, y = 4) => {
  for (let i = 0; i < n; i++) w.spark(e.x, y, e.y, cols[i % cols.length]);
};
export const PASTIME_FX = {
  bele(w, e) {
    w.ring(e.x, e.y, CREAM, 1.5, 7, 0.5);
  },
  bercail(w, e) {
    w.ring(e.x, e.y, CREAM, 2, 11, 0.7);
    burst(w, e, [CREAM, GOLD], 12, 3);
  },
  troupeau(w, e) {
    for (const [i, c] of [CREAM, GOLD, WARM].entries()) w.ring(e.x, e.y, c, 2, 18 + i * 8, 1 + i * 0.2);
    burst(w, e, [CREAM, GOLD, WARM], 34);
  },
  fievre(w, e) {
    DISCO.forEach((c, i) => w.ring(e.x, e.y, c, 2, 16 + i * 6, 0.9 + i * 0.14));
    burst(w, e, DISCO, 36, 6);
  },
  disco(w, e) {
    if (e.i % 4 === 0) w.ring(e.x, e.y, DISCO[(e.i / 4) % 5], 3, 9, 0.5);
  },
  montre(w, e) {
    w.ring(e.x, e.y, LAMPS[e.i], 2, 17, 0.8);
    burst(w, e, [LAMPS[e.i], CREAM], 10, 8);
  },
  lampe(w, e) {
    w.ring(e.x, e.y, LAMPS[e.i], 2, 14, 0.8);
    burst(w, e, [LAMPS[e.i], CREAM], 16, 8);
  },
  fausse(w, e) {
    w.ring(e.x, e.y, [1, 0.3, 0.25], 2, 12, 0.7);
    for (let i = 0; i < 8; i++) w.soft.add({ x: e.x, y: 8 + i * 0.2, z: e.y, vy: 1.6, size: 0.6, grow: 1.6, life: 1.1, color: FOAM, alpha: 0.5 });
  },
  bonsoir(w, e) {
    LAMPS.forEach((c, i) => w.ring(e.x, e.y, c, 2, 20 + i * 7, 1.1 + i * 0.15));
    burst(w, e, LAMPS, 32, 8);
  },
};
