// L'image des rencontres du large (encounters.js) : un géant illuminé, un radeau et sa fusée, une baleine blanche, un contrebandier.
// `w` est le monde (scene.js). La caméra et la mer sont dans helmview.js.
import { Builder, shade } from './models.js';
import { whaleModel } from './beasts.js';
import { trailer } from './desert.js';
import { sledged } from './crystal.js';
import { bunches, join, parachute } from './heights.js';
import { smugglerModel } from './oddities.js';
import { dropPart, part } from './rideview.js';
import { CREAM, DANGER, FOAM, GOLD, ICE, WARM } from './fx.js';
import { clamp, dist } from './space.js';
import { waveAt } from './shaders.js';

const FAR = 190;
const DUSK = [0.62, 0.48, 1]; // la lueur du contrebandier
const some = (rate, dt) => Math.random() < rate * dt;
const spread = (k) => (Math.random() - 0.5) * k;
const level = (w, x, y) => waveAt(x, y, w.time) * 0.8;

// --- Les modèles ------------------------------------------------------------------------------

// Un petit bonhomme en marinière, les bras levés, assis sur les talons.
function castaway(b, x, y, z) {
  b.box(x, y, z, 0.6, 0.5, 0.75, '#33506b');
  for (let i = 0; i < 4; i++) b.box(x, y + 0.5 + i * 0.2, z, 0.52, 0.2, 0.68, i % 2 ? '#2f4f7a' : '#f6ecd8');
  b.box(x, y + 1.32, z, 0.44, 0.44, 0.44, '#f0c8a4');
  b.box(x, y + 1.66, z, 0.52, 0.24, 0.52, '#e8893a', { top: 0.7 });
  b.box(x - 0.18, y + 1.3, z, 0.16, 0.3, 0.46, '#8a5a3a');
  for (const s of [-1, 1]) {
    b.box(x + 0.04, y + 1.1, z + s * 0.48, 0.2, 0.85, 0.2, '#f6ecd8', { shift: 0.1 });
    b.box(x + 0.14, y + 1.95, z + s * 0.48, 0.2, 0.2, 0.2, '#f0c8a4');
  }
}
// Quatre barriques, des planches, une chemise en guise de voile et un fanal rouge.
function raftModel() {
  const b = new Builder();
  for (const x of [-1.5, 1.5]) for (const z of [-1.15, 1.15]) {
    b.box(x, -0.55, z, 1.25, 0.8, 0.85, '#a8672f', { top: 0.8 });
    b.box(x, -0.3, z, 1.29, 0.2, 0.9, '#4a3a30');
  }
  for (let i = 0; i < 6; i++) b.box(-2.1 + i * 0.84, 0.25, (i % 2) * 0.16 - 0.08, 0.72, 0.18, 3.5, i % 2 ? '#c79a62' : '#a87842');
  b.pole(-1.3, 0.4, -0.3, 3.9, 0.08, '#7a5a3c');
  b.box(-1.3, 3.5, -0.3, 0.1, 0.1, 2.0, '#7a5a3c');
  b.quad([-1.24, 3.5, -1.2], [-1.24, 3.5, 0.6], [-0.95, 2.0, 0.45], [-0.95, 2.0, -1.05], '#f6ecd8', 0.12);
  b.quad([-1.24, 3.5, 0.6], [-1.24, 3.5, -1.2], [-0.95, 2.0, -1.05], [-0.95, 2.0, 0.45], shade('#f6ecd8', 0.8), 0.1);
  b.box(-1.3, 4.2, -0.3, 0.42, 0.5, 0.42, '#ff6a4d', { glow: 1 });
  b.box(1.5, 0.43, -0.9, 0.7, 0.55, 0.7, '#a87a48', { topColor: '#c39660' });
  return b.build();
}
const castawayModel = () => {
  const b = new Builder();
  castaway(b, 0, 0, 0);
  return b.build();
};
function baleModel() {
  const b = new Builder();
  b.box(0, -0.6, 0, 1.2, 1.2, 1.2, '#a87a48', { topColor: '#c39660' });
  for (const y of [-0.62, 0.42]) b.box(0, y, 0, 1.28, 0.2, 1.28, '#7a5430');
  b.box(0.62, -0.25, 0, 0.06, 0.5, 0.5, '#ffd45e', { glow: 0.7 });
  return b.build();
}
const balloons = () => bunches([[-1.4, -1.2, 5.6, 1.5], [-1.2, 1.2, 6.2, 1.5], [1.6, 0, 6.0, 1.6]]);
const DRESSED = {
  ciel: () => join(smugglerModel(), balloons()),
  sable: () => trailer(smugglerModel(), 2.1, 1.5, 0.8),
  miroir: () => sledged(smugglerModel(), 2.8, 1.2, 0.9),
};

// --- En mer -------------------------------------------------------------------------------------

const lift = (w) => (w.cloud.value ? 3.4 : 0); // là-haut, tout ce qui navigue flotte au-dessus de la ouate

const DRAW = {
  // Un immeuble de lumière qui passe. Derrière sa poupe, l'eau dorée montre où se glisser.
  geant(w, night, m, dt) {
    const { liner } = m;
    const o = part(w, `r${m.id}`, w.hullOf({ type: liner.type, id: 1 }), { base: 1.5 });
    const c = m.side;
    const t = w.time;
    const y = lift(w) + level(w, m.x, m.y) * 0.4;
    o.mesh.position.set(m.x, y, m.y);
    o.mesh.rotation.set(Math.sin(t * 0.7) * 0.02, -m.h, Math.sin(t * 0.9) * 0.012);
    o.mesh.scale.setScalar(liner.scale);
    // Il sort de la nuit peu à peu, ses lumières d'abord.
    o.mesh.material.uniforms.uHide.value = 0.9 * clamp(1.6 - m.age, 0, 1);
    const on = clamp(m.age / 0.8, 0, 1);
    for (let i = -3; i <= 3; i++) {
      const x = m.x + (i / 3.4) * liner.half;
      w.addSeaGlow(x, m.y, 15, 0.55 * on, i % 2 ? GOLD : WARM);
      w.glow.put(x, y + 5 + (i % 2) * 2.4, m.y, 7, WARM, 0.4 * on);
    }
    w.glow.put(m.x + c * liner.half * 0.9, y + 5, m.y, 7, CREAM, 0.8 * on);
    w.glow.put(m.x, y + 11, m.y, 34, GOLD, 0.26 * on);
    if (!w.cloud.value) w.drawWake({ x: m.x, y: m.y, h: m.h, v: m.v, r: liner.half * 0.62, id: m.id, state: 'sail' }, (o.trail ??= { wake: [], next: 0, nose: liner.half, beam: liner.beam }), dt);
    if (some(9, dt)) w.soft.add({ x: m.x - c * 2, y: y + 17, z: m.y, vx: -c * m.v * 0.4, vy: 2.2, size: 1.5, grow: 2, life: 3.2, color: [0.5, 0.53, 0.58], alpha: 0.3 });
    if (m.done) return;
    const gate = m.x - c * (liner.half + 8);
    const pulse = 0.6 + 0.4 * Math.sin(t * 5);
    w.addSeaGlow(gate, m.y, 12, 0.8 * on * pulse, GOLD);
    for (const k of [0, 1, 2]) w.glow.put(gate - c * (k * 3.4 - 3.4), 1.2 + lift(w), m.y, 1.8, GOLD, on * (0.35 + 0.6 * Math.max(0, Math.sin(t * 5 - k * 1.1))));
  },

  // Il saute sur place dès qu'on approche. Sa fusée monte, s'accroche au ciel et retombe.
  naufrage(w, night, m) {
    const t = w.time;
    const near = m.state === 'la' ? clamp(1 - (dist(m, night.helm.ship) - 14) / 50, 0, 1) : 0;
    const air = !!w.cloud.value;
    const o = part(w, `r${m.id}`, w.model(air ? 'radeau-air' : 'radeau', air ? () => join(raftModel(), parachute()) : raftModel), { base: 1.8 });
    const y = level(w, m.x, m.y) + lift(w);
    o.mesh.position.set(m.x, y + 0.5, m.y);
    o.mesh.rotation.set(Math.sin(t * 1.3) * 0.1, -m.h + Math.sin(t * 0.3) * 0.4, Math.cos(t * 1.1) * 0.1);
    o.mesh.scale.setScalar(1.3);
    const man = part(w, `h${m.id}`, w.model('naufrage', castawayModel), { base: 1.9 });
    man.mesh.position.set(m.x + 0.4, y + 1.1 + Math.abs(Math.sin(t * 6)) * 1.1 * near, m.y + 0.3);
    man.mesh.rotation.y = Math.atan2(-(night.helm.ship.y - m.y), night.helm.ship.x - m.x);
    man.mesh.scale.setScalar(1.35);
    if (m.state !== 'la') return;
    const beat = 0.6 + 0.4 * Math.sin(t * 6);
    w.glow.put(m.x - 1.5, y + 6.3, m.y, 4 + beat, DANGER, 0.8);
    w.addSeaGlow(m.x, m.y, 13, 0.5 + 0.25 * beat, DANGER);
    w.addSeaGlow(m.x, m.y, 7, 0.8, GOLD);
    const k = m.age % 7;
    const high = k < 1.1 ? 26 * (1 - (1 - k / 1.1) ** 2) : 26 - (k - 1.1) * 2.1;
    const a = k < 1.1 ? 0.9 : clamp((5 - k) / 2, 0, 1);
    const drift = m.x + k * 0.9;
    w.glow.put(drift, y + 2 + high, m.y, k < 1.1 ? 2.6 : 6 + Math.sin(t * 23) * 0.8, DANGER, a);
    w.glow.put(drift, y + 2 + high, m.y, 22, DANGER, 0.3 * a);
    if (k < 1.1 && Math.random() < 0.6) w.glow.add({ x: drift, y: y + 1.6 + high, z: m.y, vy: -1, size: 0.8, grow: -0.6, life: 0.9, color: [1, 0.62, 0.3], alpha: 0.8 });
  },

  baleine(w, night, m, dt) {
    const t = w.time;
    const o = part(w, `r${m.id}`, w.model('baleine-amie', () => whaleModel(false, '#7fd0ff')), { base: 1.7 });
    const [c, n] = [Math.cos(m.h), Math.sin(m.h)];
    const jump = m.state === 'saut';
    // Elle monte d'un trait, ondule, puis saute une dernière fois avant de plonger.
    const k = jump ? m.age / 1.7 : 0;
    const rise = jump ? Math.sin(Math.min(k, 1) * Math.PI) * 9 - Math.max(0, k - 1) * 22 : -8 * (1 - clamp(m.age / 0.9, 0, 1)) ** 2 + Math.sin(t * 1.9) * 0.6;
    const y = level(w, m.x, m.y) + lift(w) * 1.3 - 0.7 + rise;
    o.mesh.visible = y > -7;
    o.mesh.position.set(m.x, y, m.y);
    o.mesh.rotation.set(jump ? Math.sin(k * 3) * 0.5 : 0, -m.h, jump ? clamp(0.75 - k * 1.5, -1, 0.75) : 0.1 * Math.sin(t * 1.9 + 0.9));
    o.mesh.scale.setScalar(1.02);
    if (jump && !o.landed && k > 0.92) {
      o.landed = true;
      w.splash(m.x, m.y, 34, 13);
      w.shake = Math.max(w.shake, 0.3);
    }
    if (!o.born) {
      o.born = true;
      w.splash(m.x, m.y, 24, 9);
    }
    // Son souffle, deux gerbes d'eau fine.
    if (!jump && m.age % 2.6 < 0.55) for (let i = dt * 60; i > Math.random(); i--) w.soft.add({ x: m.x + c * 3 + spread(0.5), y: y + 3.4, z: m.y + n * 3 + spread(0.5), vx: c * m.v * 0.7 + spread(2.2), vz: n * m.v * 0.7 + spread(2.2), vy: 9 + Math.random() * 3, grav: 11, size: 0.5, grow: 0.9, life: 1.1, color: FOAM, alpha: 0.6 });
    if (jump) return;
    // Le sillage à suivre : pâle, puis doré dès qu'on y est.
    o.gold = (o.gold ?? 0) + ((m.rides ? 1 : 0) - (o.gold ?? 0)) * Math.min(1, dt * 6);
    const tint = ICE.map((v, i) => v + (GOLD[i] - v) * o.gold);
    m.trail.forEach((p, i) => {
      const a = (i + 1) / m.trail.length;
      if (i % 3 === 0) w.addSeaGlow(p.x, p.y, 8, (0.25 + 0.3 * o.gold) * a, tint);
      const q = m.trail[i + 1];
      if (!q) return;
      const at = (e, s) => {
        const [x, z] = [e.x - Math.sin(e.h) * s, e.y + Math.cos(e.h) * s];
        return [x, waveAt(x, z, t) + 0.2, z];
      };
      for (const s of [-1, 1]) w.ribbons.quad(at(p, s * 3.7), at(p, s * 4.5), at(q, s * 4.5), at(q, s * 3.7), tint, (0.35 + 0.4 * o.gold) * a, (0.35 + 0.4 * o.gold) * a);
    });
    if (some(16, dt)) w.bubble(m.x - c * 6 + spread(4), m.y - n * 6 + spread(4));
  },

  filou(w, night, m, dt) {
    const t = w.time;
    const dress = DRESSED[w.seaId];
    const o = part(w, `r${m.id}`, w.model(dress ? `filou-${w.seaId}` : 'contrebandier', dress ?? smugglerModel), { base: 1.5 });
    const y = w.pose(o.mesh, { ...m, held: 0, bump: 0 }) + lift(w);
    o.mesh.position.y += lift(w);
    o.mesh.scale.setScalar(1.15);
    if (!w.cloud.value) w.drawWake({ x: m.x, y: m.y, h: m.h, v: m.v, r: 2.2, id: m.id, state: 'sail' }, (o.trail ??= { wake: [], next: 0 }), dt);
    w.glow.put(m.x + Math.cos(m.h) * 1.8, y + 2, m.y + Math.sin(m.h) * 1.8, 5 + Math.sin(t * 6) * 0.5, m.lit ? GOLD : DUSK, 0.7);
    w.addSeaGlow(m.x, m.y, 9, 0.6, m.lit ? GOLD : DUSK);
    if (m.state === 'la') {
      // Où il est, même derrière un rocher.
      w.glow.put(m.x, y + 5.4 + Math.sin(t * 4) * 0.5, m.y, 2.2, m.lit ? GOLD : DUSK, 0.9, 2);
      return;
    }
    if (!m.caught) return;
    // Le ballot qu'il lâche vole jusqu'au pont.
    const k = m.age / 0.9;
    if (k > 1) return dropPart(w, `b${m.id}`);
    const { ship } = night.helm;
    o.from ??= { x: m.x, y: m.y };
    const b = part(w, `b${m.id}`, w.model('ballot-lance', baleModel), { base: 1.8 });
    b.mesh.position.set(o.from.x + (ship.x - o.from.x) * k, y + 2 + Math.sin(k * Math.PI) * 5, o.from.y + (ship.y - o.from.y) * k);
    b.mesh.rotation.set(k * 6, k * 4, 0);
    w.glow.put(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, 4, GOLD, 0.7);
  },
};

export function drawEncounters(w, night, dt) {
  const { helm } = night;
  const live = new Set();
  for (const m of helm.meets) {
    if (m.state === 'attend' || Math.abs(m.y - helm.ship.y) > FAR) continue;
    live.add(m.id);
    DRAW[m.kind](w, night, m, dt);
  }
  for (const key of w.helm.parts?.keys() ?? []) if (/^[rhb]\d/.test(key) && !live.has(+key.slice(1))) dropPart(w, key);
  if (helm.guest) seat(w, night);
}

// Le naufragé repêché fait le reste du chemin sur le pont arrière, et salue tout ce qui passe.
function seat(w, { helm }) {
  const boat = w.ships.get(helm.ship.id)?.mesh;
  if (!boat) return;
  const o = part(w, 'passager', w.model('naufrage', castawayModel), { base: 1.7 });
  if (o.mesh.parent !== boat) boat.add(o.mesh);
  o.mesh.position.set(-3.2, 1.35 + Math.abs(Math.sin(w.time * 3)) * 0.12, -0.2);
  o.mesh.rotation.y = 0.5 + Math.sin(w.time * 0.7) * 0.9;
}
