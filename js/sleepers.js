// L'image de la dernière nuit : les maîtres apprivoisés, leurs places, et la route de lumière.
// `w` est le monde (scene.js), `g` ce que cette nuit garde d'une image à l'autre.
import { Group } from '../vendor/three.min.js';
import { BOSS_VIEWS } from './creatures.js';
import { leviathanHead, turtleModel, whaleModel } from './beasts.js';
import { BERTH_R } from './epilogue.js';
import { waveAt } from './shaders.js';
import { CREAM, FOAM, GOLD, ICE, LAVA, WARM, WISP } from './fx.js';

const spread = (k) => (Math.random() - 0.5) * k;
const some = (rate, dt) => Math.random() < rate * dt;
// La couleur et la hauteur de la lumière que chacun rend.
const GIFT = { leviathan: [WISP, 3], baleine: [ICE, 6], tortue: [LAVA, 8], ermitage: [GOLD, 12] };

// Chaque maître garde la forme de son combat, dans son état le plus calme.
const LOOK = {
  leviathan: () => 'swim',
  tortue: () => 'swim',
  baleine: (m) => (m.lit || m.state === 'couche' || m.state === 'dort' ? 'float' : 'dive'),
  ermitage: (m) => (m.state === 'dort' || (m.state === 'couche' && m.t > 1.2) ? 'coquille' : m.v > 2.4 ? 'marche' : 'attend'),
};

// Les yeux se ferment quand il dort. La Baleine, apprivoisée, n'a plus l'œil rouge.
const HEADS = { leviathan: leviathanHead, tortue: turtleModel, baleine: (asleep) => whaleModel(asleep, '#ffe2a0') };

export function drawFriend(w, o, m, dt) {
  const t = w.time;
  // Il grelotte tant qu'il a froid.
  const cold = 1 - m.warm;
  const shiver = cold > 0.1 ? Math.sin(t * 46) * 0.07 * cold : 0;
  BOSS_VIEWS[m.type].draw(w, o, { ...m, x: m.x + shiver, aim: m, deep: m.type === 'ermitage' && m.state === 'vient' }, dt);
  const [color, high] = GIFT[m.type];
  const shut = m.sleep >= 1 && !m.glow;
  if (HEADS[m.type]) o.parts[0].geometry = w.model(`doux-${m.type}-${shut}`, () => HEADS[m.type](shut));
  if (cold > 0.1 && some(5 * cold, dt)) w.soft.add({ x: m.x + spread(7), y: 3, z: m.y + spread(7), vy: 1.4, vx: 0.8, size: 0.8, grow: 1.4, life: 1.8, color: [0.72, 0.86, 1], alpha: 0.35 * cold });
  if (m.lit && some(12, dt)) w.spark(m.x + spread(6), 2, m.y + spread(6), WARM);
  if (m.warm > 0.05) w.addSeaGlow(m.x, m.y, 14, 0.5 * m.warm, WARM);
  // Le souffle d'un dormeur
  if (m.sleep >= 1 && Math.sin(t * 0.9 + high) > 0.97 && some(26, dt)) w.soft.add({ x: m.x + spread(2), y: 4, z: m.y, vy: 1.5, vx: 0.6, size: 0.9, grow: 1.2, life: 2.6, color: FOAM, alpha: 0.32 });
  if (!m.glow) return;
  const beat = 0.85 + 0.15 * Math.sin(t * 2.2 + high);
  w.glow.put(m.x, high, m.y, 13 * beat, color, 0.75);
  w.glow.put(m.x, high, m.y, 5, CREAM, 0.7);
  w.addSeaGlow(m.x, m.y, 19, 0.95 * beat, color);
  if (m.type === 'leviathan') for (let i = 2; i < m.trail.length; i += 4) w.glow.put(m.trail[i].x, 2.6, m.trail[i].y, 3.4 + Math.sin(t * 3 - i * 0.4) * 0.7, WISP, 0.75);
  if (m.type === 'baleine' && some(30, dt)) w.glow.add({ x: m.x + spread(1), y: 4, z: m.y + spread(1), vx: spread(5), vz: spread(5), vy: 11 + Math.random() * 5, grav: 11, size: 1.1, life: 1.9, color: Math.random() < 0.6 ? ICE : CREAM, alpha: 1 });
}

// Le même monde, où les lueurs se rapprochent du point `m` à la taille `k`.
function shrunk(w, m, k) {
  const near = (v, c) => c + (v - c) * k;
  const inner = (p) => ({ ...p, x: near(p.x, m.x), y: p.y * k, z: near(p.z, m.y), size: p.size * k });
  return Object.assign(Object.create(w), {
    glow: { put: (x, y, z, r, ...rest) => w.glow.put(near(x, m.x), y * k, near(z, m.y), r * k, ...rest), add: (p) => w.glow.add(inner(p)) },
    soft: { add: (p) => w.soft.add(inner(p)) },
    addSeaGlow: (x, z, r, a, col) => w.addSeaGlow(near(x, m.x), near(z, m.y), r * k, a, col),
  });
}

// Pose et retire les maîtres d'une liste : ceux de la nuit, ou le dormeur de l'accueil.
export function syncFriends(w, list, dt) {
  const live = new Set();
  for (const m of list) {
    live.add(m.id);
    let o = w.friends.get(m.id);
    if (!o) {
      o = { parts: BOSS_VIEWS[m.type].make(w), sink: m.state === 'vient' ? 1 : 0 };
      o.root = new Group().add(...o.parts);
      w.scene.add(o.root);
      w.friends.set(m.id, o);
      const k = m.size ?? 1;
      if (k !== 1) {
        o.root.scale.setScalar(k);
        o.root.position.set(m.x * (1 - k), 0, m.y * (1 - k));
        o.w = shrunk(w, m, k);
      }
    }
    o.sink += (0 - o.sink) * Math.min(1, dt * 1.4);
    drawFriend(o.w ?? w, o, { ...m, state: LOOK[m.type](m) }, dt);
  }
  for (const [id, o] of w.friends) if (!live.has(id)) {
    w.scene.remove(o.root);
    w.friends.delete(id);
  }
}

// Le cercle où il doit dormir, tant qu'il n'y est pas.
function drawBerth(w, m) {
  const t = w.time;
  const { x, y } = m.berth;
  const pulse = (t * 0.5) % 1;
  w.glow.put(x, 0.8, y, BERTH_R + Math.sin(t * 2) * 0.3, GOLD, 0.85, 2);
  w.glow.put(x, 0.8, y, BERTH_R * (1 - pulse), CREAM, 0.5 * pulse, 2);
  w.star(x, 1, y, 2.6 + Math.sin(t * 3) * 0.4, t * 0.6, 0.9);
  w.addSeaGlow(x, y, 11, 0.55, GOLD);
}

export const retour = {
  draw(w, night, g, dt) {
    const t = w.time;
    const { tale, path } = night;
    syncFriends(w, night.friends, dt);
    for (const m of night.friends) if (m.state === 'vient' || m.state === 'attend') drawBerth(w, m);
    if (tale.act !== 'noir' && tale.act !== 'fin') return;
    // La main du gardien, seule lumière quand la lampe est éteinte
    const hand = night.beam;
    if (tale.act === 'noir' && hand.held) {
      w.glow.put(hand.x, 2.5, hand.y, 7 + Math.sin(t * 9) * 0.3, WARM, 0.6);
      w.glow.put(hand.x, 2.5, hand.y, 2.4, CREAM, 0.9);
      w.addSeaGlow(hand.x, hand.y, 9, 0.7, WARM);
    }
    const dark = night.vigil.findIndex((f) => !f.lit);
    night.vigil.forEach((f, i) => {
      const it = f.friend ? night.friends.find((m) => m.type === f.who) : f.ship;
      if (!f.lit && f.ready) {
        const pulse = (t * 0.55 + i * 0.13) % 1;
        const r = f.friend ? 8 : 4;
        w.glow.put(it.x, 0.9, it.y, r + pulse * 3, CREAM, (i === dark ? 0.95 : 0.4) * (1 - pulse), 2);
        if (i === dark) w.star(it.x, f.friend ? 16 : 11, it.y, 2.6, t * 1.4, 0.9);
      } else if (f.lit && !f.friend) {
        w.glow.put(it.x, 6, it.y, 9 + Math.sin(t * 3 + i) * 0.5, WARM, 0.75);
        w.addSeaGlow(it.x, it.y, 15, 0.9, WARM);
      }
    });
    // La route s'allume jusqu'au dernier veilleur, puis jusqu'au port.
    const reach = dark < 0 ? path.length - 1 : dark ? night.vigil[dark - 1].reach : 0;
    g.reach = (g.reach ?? 0) + (reach - (g.reach ?? 0)) * Math.min(1, dt * 1.8);
    for (let i = Math.max(0, Math.floor(tale.along) + 6); i < g.reach; i += 3) {
      const p = path[i];
      const k = 0.55 + 0.45 * Math.sin(i * 0.35 - t * 4);
      w.glow.put(p.x, waveAt(p.x, p.y, t) + 0.6, p.y, 1.5 + k * 0.8, GOLD, 0.45 + 0.5 * k);
    }
  },
  handle(w, g, e) {
    if (e.type === 'veilleur') {
      const [color] = GIFT[e.who] ?? [WARM];
      w.ring(e.x, e.y, color, 3, 22, 1.1);
      w.ring(e.x, e.y, CREAM, 2, 12, 0.8);
      for (let i = 0; i < 22; i++) w.spark(e.x + spread(4), 4, e.y + spread(4), i % 3 ? color : CREAM);
    } else if (e.type === 'dodo') {
      w.ring(e.x, e.y, GOLD, 3, 13, 1.2);
      for (let i = 0; i < 14; i++) w.spark(e.x + spread(8), 3, e.y + spread(8), GOLD);
    } else if (e.type === 'panne') {
      w.blackout = 0.7;
    }
  },
};
