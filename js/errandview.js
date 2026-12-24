// L'image des commissions (errands.js) : la lettre au mât du bateau-poste, la bouée de Sidonie et son coffre, le chat.
// `w` est le monde (scene.js), `part` va chercher un modèle ou le crée (oddities.js).
import { Builder, TAU, shade } from './models.js';
import { CREAM, DANGER, FOAM, GOLD, WARM, arr } from './fx.js';
import { CAT_LEAP, DIVE_TIME } from './errands.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const COPPER = arr('#ffb06a');

// --- Modèles ------------------------------------------------------------------------------

// Une enveloppe cachetée, qui se lit de loin.
function letterModel() {
  const b = new Builder();
  b.glow = 0.6;
  const [paper, fold, seal] = ['#fff3d9', '#eccb8a', '#d6433a'];
  b.box(0, 0, 0, 2.9, 1.95, 0.24, paper);
  for (const s of [-1, 1]) {
    const z = s * 0.16;
    b.tri([-1.45 * s, 1.95, z], [1.45 * s, 1.95, z], [0, 0.75, z], fold);
    b.box(0, 0.62, s * 0.2, 0.56, 0.56, 0.1, seal);
  }
  return b.build();
}

// La bouée jaune, son pavillon de plongée, et la corde qui descend.
function diveModel() {
  const b = new Builder();
  const [yellow, deep, band] = ['#ffc62e', '#e09a1c', '#d6433a'];
  b.lathe(0, 0, [
    { y: -1.1, r: 0.5, color: deep }, { y: -0.5, r: 1.35, color: deep }, { y: 0.1, r: 1.62, color: band }, { y: 0.6, r: 1.62, color: band }, { y: 0.62, r: 1.6, color: yellow },
    { y: 1.3, r: 1.2, color: yellow }, { y: 1.8, r: 0.5, color: shade(yellow, 1.1) },
  ], 12);
  b.pole(0, 1.6, 0, 3.4, 0.09, '#6f4e33');
  for (const z of [-0.04, 0.04]) {
    b.quad([0, 3.4, z], [-0.95, 3.4, z], [-0.95, 4.9, z], [0, 4.9, z], '#ffffff', 0.4);
    b.quad([-0.95, 3.4, z], [-2.1, 3.4, z], [-1.55, 4.15, z], [-0.95, 4.15, z], '#3f8fd0', 0.4);
    b.quad([-0.95, 4.15, z], [-1.55, 4.15, z], [-2.1, 4.9, z], [-0.95, 4.9, z], '#3f8fd0', 0.4);
  }
  return b.build();
}

// Un casque de cuivre qui dépasse de l'eau.
function helmetModel() {
  const b = new Builder();
  const [light, dark] = ['#e09a52', '#a8672f'];
  b.lathe(0, 0, [{ y: -0.9, r: 1.45, color: dark }, { y: -0.2, r: 1.2, color: light }, { y: 0.1, r: 1.25, color: light }, { y: 0.9, r: 1.35, color: light }, { y: 1.6, r: 1.0, color: '#f0b46a' }, { y: 1.95, r: 0.35, color: '#f0b46a' }], 12);
  b.box(1.2, 0.2, 0, 0.3, 1.1, 1.1, dark);
  b.box(1.32, 0.36, 0, 0.14, 0.8, 0.8, '#9fe6e0', { glow: 0.8 });
  b.box(0, 1.9, 0, 0.4, 0.4, 0.4, dark);
  return b.build();
}

function chestModel() {
  const b = new Builder();
  const [wood, lid, iron] = ['#a8672f', '#c98544', '#4a3a30'];
  b.box(0, -0.7, 0, 2.0, 1.5, 3.0, wood);
  b.box(0, 0.8, 0, 2.0, 0.7, 3.0, lid, { top: 0.72 });
  for (const z of [-1.05, 1.05]) {
    b.box(0, -0.72, z, 2.1, 1.55, 0.26, iron);
    b.box(0, 0.8, z, 2.1, 0.76, 0.26, iron, { top: 0.72 });
  }
  b.box(1.02, 0.4, 0, 0.16, 0.8, 0.7, '#ffd45e', { glow: 0.9 });
  b.box(0, 0.7, 0, 2.06, 0.12, 2.6, '#ffd45e', { glow: 1 });
  return b.build();
}

// Assis, la queue autour des pattes. Le nez vers x.
export const FUR = ['#4c4a52', '#625f68', '#fff8ea'];
export function sittingCat(b) {
  const [fur, light, white] = FUR;
  b.lathe(-0.15, 0, [{ y: 0, r: 0.72, color: fur }, { y: 0.5, r: 0.78, color: fur }, { y: 1.1, r: 0.56, color: light }, { y: 1.55, r: 0.36, color: light }], 9);
  b.box(0.42, 0.05, 0, 0.34, 1.15, 0.5, white, { top: 0.7 });
  b.box(0.3, 1.4, 0, 0.82, 0.72, 0.92, fur, { topColor: light });
  b.box(0.72, 1.42, 0, 0.2, 0.34, 0.46, white);
  b.box(0.83, 1.62, 0, 0.06, 0.12, 0.16, '#e8808c');
  for (const s of [-1, 1]) {
    b.box(0.72, 1.74, s * 0.23, 0.1, 0.22, 0.2, '#ffd04a', { glow: 1 });
    b.tri([0.35, 2.1, s * 0.46], [0.35, 2.1, s * 0.08], [0.3, 2.66, s * 0.36], fur);
    b.tri([0.2, 2.1, s * 0.08], [0.2, 2.1, s * 0.46], [0.3, 2.66, s * 0.36], light);
  }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + i * 0.42;
    b.box(-0.15 + Math.cos(a) * 0.95, 0.05, Math.sin(a) * 0.95, 0.3, 0.28, 0.42, i > 4 ? white : fur);
  }
}
function catModel() {
  const b = new Builder();
  sittingCat(b);
  return b.build();
}

// --- Dessin -------------------------------------------------------------------------------

// Un arc posé sur l'eau, de `from` à `to` (en tours, depuis le nord).
function arc(w, x, z, r, wide, from, to, color, alpha) {
  const steps = Math.max(1, Math.ceil((to - from) * 40));
  const at = (k, rr) => {
    const a = -Math.PI / 2 + (from + ((to - from) * k) / steps) * TAU;
    return [x + Math.cos(a) * rr, 1.0, z + Math.sin(a) * rr];
  };
  for (let k = 0; k < steps; k++) w.ribbons.quad(at(k, r), at(k, r + wide), at(k + 1, r + wide), at(k + 1, r), color, alpha, alpha, -5, -5);
}

const DRAW = {
  courrier(w, o, part, high) {
    const s = o.ship;
    if (!s || o.done || s.state === 'sink' || s.state === 'gone') return;
    const t = w.time;
    const k = part(w, 'lettre', 'lettre-mat', letterModel, { base: 1.7 });
    const y = (w.ships.get(s.id)?.mesh.position.y ?? 0) + high[s.type] + (s.guest > 0 ? 2.8 : 0) + (w.cloud.value ? 3 : 0) + Math.sin(t * 2.1) * 0.3;
    k.mesh.position.set(s.x, y, s.y);
    k.mesh.rotation.set(-0.95, Math.sin(t * 1.1) * 0.35, Math.sin(t * 1.7) * 0.1); // penchée vers nous
    k.mesh.scale.setScalar(1.5);
    w.glow.put(s.x, y + 1.1, s.y, 7, CREAM, 0.6);
    w.addSeaGlow(s.x, s.y, 12, 0.6, WARM);
  },

  plongee(w, o, part, high, dt) {
    if (o.x === undefined) return;
    const t = w.time;
    const k = part(w, 'bouee-plongee', 'bouee-plongee', diveModel, { base: 2 });
    const y = w.pose(k.mesh, { x: o.x, y: o.y, h: Math.sin(t * 0.3) * 0.5 });
    const tug = o.lit ? Math.sin(t * 11) * 0.12 : 0;
    k.mesh.position.y = y + 0.25 + tug - (1 - clamp01(o.since * 1.6)) * 4 * (o.done ? 0 : 1);
    k.mesh.rotation.z += Math.sin(t * 1.4) * 0.08;
    k.mesh.scale.setScalar(1.25);
    if (o.done) {
      const up = clamp01(o.since * 1.4);
      const hop = Math.sin(up * Math.PI) * 3;
      const [chest, head] = [part(w, 'coffre', 'coffre', chestModel, { base: 2 }), part(w, 'casque', 'casque', helmetModel, { base: 1.9 })];
      w.pose(chest.mesh, { x: o.x + 4.6, y: o.y + 1, h: 1.2 });
      chest.mesh.position.y += -3 + up * 3.6 + hop;
      w.pose(head.mesh, { x: o.x + 1.4, y: o.y + 4, h: 1.2 + Math.sin(t * 1.2) * 0.4 });
      head.mesh.position.y += -2.4 + up * 2.6;
      w.glow.put(o.x + 4.6, y + 2, o.y + 1, 9, GOLD, 0.55 + 0.15 * Math.sin(t * 5));
      w.addSeaGlow(o.x + 4, o.y + 1, 12, 0.7, GOLD);
      if (Math.random() < dt * 5) w.spark(o.x + 4.6, 2.5, o.y + 1, GOLD);
      return;
    }
    const part1 = clamp01(o.held / DIVE_TIME);
    const beat = o.lit ? 1 : 0.6 + 0.25 * Math.sin(t * 3);
    arc(w, o.x, o.y, 5.2, 0.42, 0, 1, FOAM, 0.22);
    if (part1 > 0) arc(w, o.x, o.y, 5.05, 0.75, 0, part1, GOLD, 0.95);
    w.glow.put(o.x, y + 3, o.y, 7, GOLD, 0.35 * beat);
    w.addSeaGlow(o.x, o.y, 11, 0.6 * beat, GOLD);
    // Ses bulles remontent, plus serrées quand on l'éclaire.
    if (Math.random() < dt * (o.lit ? 16 : 5)) w.bubble(o.x + 1.6, o.y + 1.8);
  },

  chat(w, o, part, high, dt) {
    const t = w.time;
    const k = part(w, 'chat', 'chat-noir', catModel, { base: 1.8 });
    const m = k.mesh;
    // Au repos, il regarde du côté du dernier monstre, et tourne parfois la tête.
    k.h ??= Math.PI / 2;
    if (o.prey) k.h = o.h;
    const rail = [Math.cos(k.h) * 2.5, 18.5, Math.sin(k.h) * 2.5];
    m.rotation.order = 'YXZ';
    if (!o.prey) {
      m.position.set(...rail);
      m.rotation.set(0, -k.h + Math.sin(t * 0.6) * 0.25, 0);
      // Il se ramasse avant de sauter.
      const low = clamp01(1 - o.rest) * 0.25;
      m.scale.set(1.6 + low * 0.4, 1.6 - low, 1.6);
      w.glow.put(rail[0], 21, rail[2], 3.4, CREAM, 0.22);
      return;
    }
    const f = o.leap / CAT_LEAP;
    const u = f < 1 ? f : 2 - f;
    const up = Math.sin(u * Math.PI * 0.5);
    const p = [rail[0] + (o.x - rail[0]) * u, rail[1] * (1 - u) + 1 + Math.sin(u * Math.PI) * 9, rail[2] + (o.y - rail[2]) * u];
    m.position.set(...p);
    m.rotation.set(0, -k.h + (f < 1 ? 0 : Math.PI), (f < 1 ? 0.5 : -0.4) * Math.cos(u * Math.PI) - 0.2);
    m.scale.set(2.3, 1.6, 1.6);
    w.glow.put(p[0], p[1] + 1, p[2], 5, CREAM, 0.4 * (1 - up * 0.4));
    if (Math.random() < dt * 40) w.spark(p[0], p[1], p[2], COPPER);
    // Trois griffures
    if (f >= 1 && f < 1.7) {
      const fade = 1 - (f - 1) / 0.7;
      for (const i of [-1, 0, 1]) {
        const [cx, cz] = [o.x + i * 1.5, o.y - i * 0.5];
        w.ribbons.quad([cx - 1.5, 3, cz - 3.2], [cx - 1.4, 3, cz - 3.3], [cx + 1.8, 3, cz + 3.2], [cx + 1.2, 3, cz + 3.4], CREAM, fade, fade, -5, -5);
      }
    }
  },
};

export function drawErrand(w, night, dt, part, high) {
  const o = night.errand;
  if (o) DRAW[o.type](w, o, part, high, dt);
}

export const ERRAND_FX = {
  livre(w, e) {
    for (let i = 0; i < 26; i++) w.spark(e.x, 5, e.y, i % 3 ? CREAM : DANGER);
    w.ring(e.x, e.y, CREAM, 2, 20, 1);
  },
  plongeuse(w, e) {
    w.splash(e.x, e.y, 16, 8);
    w.ring(e.x, e.y, GOLD, 2, 12, 0.8);
  },
  corde(w, e) {
    w.ring(e.x, e.y, GOLD, 3, 10, 0.6);
  },
  coffre(w, e) {
    w.splash(e.x + 4, e.y, 24, 11);
    w.ring(e.x, e.y, GOLD, 3, 24, 1.1);
    for (let i = 0; i < 30; i++) w.spark(e.x + 4, 3, e.y, i % 3 ? GOLD : CREAM);
  },
  griffe(w, e) {
    w.ring(e.x, e.y, CREAM, 2, 12, 0.5);
    w.splash(e.x, e.y, 10, 7);
  },
};
