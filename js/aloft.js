// L'image de la Mer de nuages : navires en l'air, colonnes chaudes, nimbes, oiseaux-tonnerre et Barbe-d'Orage.
// `w` est le monde (scene.js), `o` ce qu'il garde pour chacun.
import { Mesh } from '../vendor/three.min.js';
import * as H from './heights.js';
import { shipModels, tug } from './models.js';
import { OVER, SMOTHER, VENT_R } from './sky.js';
import { BOLT_R, GALE } from './bosses.js';
import { WARM, DANGER, CREAM, ICE, GOLD, SKY, VIOLET, PINK, arr } from './fx.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const some = (rate, dt) => Math.random() < rate * dt;
const spread = (k) => (Math.random() - 0.5) * k;
const SHADOW = [0.05, 0.06, 0.2];
const DROP = [0.62, 0.8, 1];
const MIST = [0.86, 0.88, 1];
const AMBER = arr('#ffa23c');
const BOW = ['#ff6a5e', '#ffa24e', '#ffe06a', '#7fe08a', '#6fc4ff', '#8a8cff', '#c98cff'].map(arr);
const LEVEL = 0.9; // hauteur des cercles et des ombres, juste au-dessus des bosses

const MAKE = { avion: H.plane, dirigeable: H.airship, palace: H.palace, canot: H.parachute, fantome: shipModels.fantome };
// Un navire de mer égaré là-haut vole sous une grappe de ballons.
const raised = (type) => () => {
  const long = type === 'souveraine' ? 9 : 4.5;
  const spots = [-1, -0.45, 0.1, 0.65].flatMap((k, i) => [-1, 1].map((s) => [k * long, s * long * 0.38, 9.5 + (i % 2) * 1.4, 2]));
  return H.join(shipModels[type](), H.bunches(spots));
};
export function airModel(w, s) {
  if (s.type === 'ballon') {
    const look = Math.abs(s.id) % H.BALLOONS;
    return w.model(`ballon-${look}`, () => H.balloon(look));
  }
  return w.model(`air-${s.type}`, MAKE[s.type] ?? raised(s.type));
}

// Le Vaillant, là-haut : quatre ballons, et le même entêtement.
export const airTug = () => H.join(tug(), H.bunches([[-2.2, -1.5, 7.4, 1.8], [-2.2, 1.5, 8.4, 1.8], [2.2, -1.4, 8.8, 1.8], [2.2, 1.4, 7.8, 1.8]]));
export function hover(w, mesh, g) {
  const t = w.time;
  const y = 2.6 + Math.sin(t * 1.2) * 0.3;
  mesh.rotation.order = 'YXZ';
  mesh.position.set(g.x, y, g.y);
  mesh.rotation.set(Math.sin(t * 1.1) * 0.05, -g.h, Math.sin(t * 0.9) * 0.05);
  w.soft.put(g.x, LEVEL, g.y, 3, SHADOW, 0.34, 3);
  return y;
}

// Place un navire dans le ciel, son ombre et, trop bas, le cercle qui prévient. Renvoie sa hauteur.
export function poseAir(w, o, s, dt, night) {
  const { mesh } = o;
  const t = w.time;
  const sail = s.state === 'sail';
  const goal = s.state === 'dock' && s.age !== undefined ? 0.3 : s.alt ?? 0.8;
  o.alt = (o.alt ?? goal) + (goal - (o.alt ?? goal)) * Math.min(1, dt * 5);
  const sink = s.state === 'sink' ? Math.min(1, s.dockT / 2.6) : 0;
  const lost = s.fog > 0 ? 1 : 0;
  const y = 1 + o.alt * 4.4 + Math.sin(t * 1.3 + s.id * 2) * 0.22 - sink * 11 - lost * 0.9;
  // Il penche dans les virages, un aéroplane plus que les autres.
  const turn = dt > 0 ? Math.atan2(Math.sin(s.h - (o.h ?? s.h)), Math.cos(s.h - (o.h ?? s.h))) / dt : 0;
  o.h = s.h;
  o.bank = (o.bank ?? 0) + (Math.max(-1, Math.min(1, turn)) - (o.bank ?? 0)) * Math.min(1, dt * 4);
  mesh.rotation.order = 'YXZ';
  mesh.position.set(s.x, y, s.y);
  mesh.rotation.set(o.bank * (s.type === 'avion' ? 0.55 : 0.14) + Math.sin(t * 1.1 + s.id) * 0.04 + sink * 0.8, -s.h, Math.sin(t * 0.9 + s.id) * 0.03 + sink * 0.5 + Math.sin(t * 20) * 0.08 * (s.bump ?? 0));
  if (sink) {
    if (some(30, dt)) w.puff(s.x + spread(4), s.y + spread(4), 1.4);
    return y;
  }
  if (!mesh.visible) return y; // une nuit d'encre cache aussi son ombre
  w.soft.put(s.x, LEVEL, s.y, s.r * (1.55 - o.alt * 0.5), SHADOW, 0.42 - o.alt * 0.16, 3);
  if (!sail || !s.air) return y;
  const flame = y + (s.type === 'ballon' ? 1.9 : 1.2);
  if (s.heat) {
    w.glow.put(s.x, flame, s.y, 3.4 + Math.sin(t * 23 + s.id) * 0.5, AMBER, 0.8);
    if (some(12, dt)) w.glow.add({ x: s.x + spread(1), y: flame, z: s.y + spread(1), vy: 5, size: 0.6, grow: -0.4, life: 0.6, color: GOLD, alpha: 0.9 });
  }
  if (s.alt > OVER || s.air.glide) return y;
  if (s.fog > 0) {
    const left = 1 - s.fog / (SMOTHER * (night?.mods?.float ?? 1));
    w.glow.put(s.x, LEVEL, s.y, s.r * 2.3, DANGER, 0.6 + 0.4 * Math.sin(t * (9 + 9 * (1 - left))), 2);
    w.glow.put(s.x, LEVEL, s.y, s.r * 2.3 * left, DANGER, 0.42, 3);
    if (some(9, dt)) w.puff(s.x + spread(5), s.y + spread(5), 1.1);
  } else w.glow.put(s.x, LEVEL, s.y, s.r * 1.9, AMBER, 0.4 + 0.2 * Math.sin(t * 5 + s.id), 2);
  return y;
}

// Deux fils de vapeur derrière un aéroplane.
export function trailAir(w, s, o, y, dt) {
  if (s.type !== 'avion') return;
  o.next -= dt;
  if (o.next <= 0) {
    o.next = 0.12;
    o.wake.unshift({ x: s.x, z: s.y, y: y + 1.3, h: s.h });
    if (o.wake.length > 15) o.wake.pop();
  }
  for (let i = 0; i + 1 < o.wake.length; i++) {
    for (const k of [-1, 1]) {
      const at = (p, j, e) => [p.x - Math.sin(p.h) * (k * 3 + e * (0.1 + j * 0.02)), p.y, p.z + Math.cos(p.h) * (k * 3 + e * (0.1 + j * 0.02))];
      const [p, q] = [o.wake[i], o.wake[i + 1]];
      w.ribbons.quad(at(p, i, -1), at(p, i, 1), at(q, i + 1, 1), at(q, i + 1, -1), CREAM, 0.42 * (1 - i / 15), 0.42 * (1 - (i + 1) / 15));
    }
  }
}

// Les colonnes d'air chaud : une cheminée de roche, un cercle doré et des braises qui montent en tournant.
export function syncVents(w, night) {
  const t = w.time;
  for (const v of night.vents) {
    if (!w.vents.has(v.id)) {
      const mesh = new Mesh(w.model('cheminee', H.chimney), w.objMat({ base: 1.2 }));
      mesh.position.set(v.x, 0, v.y);
      w.scene.add(mesh);
      w.vents.set(v.id, { mesh });
    }
    w.glow.put(v.x, 1.2, v.y, 4.2 + Math.sin(t * 5 + v.id) * 0.4, AMBER, 0.85);
    w.glow.put(v.x, LEVEL, v.y, VENT_R, WARM, 0.42, 2);
    w.glow.put(v.x, LEVEL, v.y, VENT_R * ((t * 0.4) % 1), WARM, 0.3 * (1 - ((t * 0.4) % 1)), 2);
    w.addSeaGlow(v.x, v.y, 14, 0.7, AMBER);
    for (let k = 0; k < 13; k++) {
      const u = (t * 0.3 + k / 13) % 1;
      const a = t * 1.5 + k * 2.4;
      const d = 1 + u * 4.6;
      w.glow.put(v.x + Math.cos(a) * d, 1 + u * 11, v.y + Math.sin(a) * d, 1.15 - u * 0.4, k % 3 ? WARM : GOLD, 0.95 * (1 - u) * Math.min(1, u * 8));
    }
  }
}

// Un éclair en zigzag, d'un point à un autre.
function zigzag(w, from, to, wide, color, a, seed) {
  const n = 9;
  const side = (i, k) => (i === 0 || i === n ? 0 : Math.sin(i * 12.9898 + seed * 78.233 + k * 3.7) * wide);
  const at = (i, e) => {
    const k = i / n;
    return [from[0] + (to[0] - from[0]) * k + side(i, 1) + e, from[1] + (to[1] - from[1]) * k + side(i, 2) * 0.4, from[2] + (to[2] - from[2]) * k + side(i, 3)];
  };
  for (let i = 0; i < n; i++) w.ribbons.quad(at(i, -0.24), at(i, 0.24), at(i + 1, 0.24), at(i + 1, -0.24), color, a, a);
}

export const SKY_FOES = {
  nimbe: {
    make: (w) => new Mesh(w.model('nimbe', H.rainCloud), w.objMat({ base: 1.35 })),
    draw(w, o, f, dt) {
      const t = w.time;
      const host = f.over ? w.ships.get(f.over) : null;
      const goal = host ? host.mesh.position.y + 7.4 : 5.4;
      o.y = (o.y ?? goal) + (goal - (o.y ?? goal)) * Math.min(1, dt * 5);
      o.turn = (o.turn ?? f.h) + Math.atan2(Math.sin((host ? 1.4 : f.h) - (o.turn ?? f.h)), Math.cos((host ? 1.4 : f.h) - (o.turn ?? f.h))) * Math.min(1, dt * 4);
      o.mesh.position.set(f.x, o.y + Math.sin(t * 2 + f.id) * 0.3, f.y);
      o.mesh.rotation.set(0, -o.turn, 0.32);
      o.mesh.scale.setScalar((0.6 + 0.4 * clamp01(f.hp / f.maxHp)) * (1 + 0.04 * Math.sin(t * 7 + f.id)));
      w.soft.put(f.x, LEVEL, f.y, 2.3, SHADOW, 0.34, 3);
      if (host || some(20, dt)) for (let i = 0; i < 2; i++) w.soft.add({ x: f.x + spread(3.4), y: o.y - 1, z: f.y + spread(3), vy: -15, size: 0.17, life: 0.5, color: DROP, alpha: 0.95, kind: 1 });
      if (some(0.7, dt)) w.glow.add({ x: f.x, y: o.y, z: f.y, size: 6, grow: -8, life: 0.25, color: SKY, alpha: 0.9 });
    },
  },
  tonnerre: {
    make: (w) => new Mesh(w.model('tonnerre', H.thunderbird), w.objMat({ defines: { WING: 1 }, base: 1.7, flap: 3.4 })),
    draw(w, o, f, dt) {
      const t = w.time;
      const goal = f.state === 'pique' ? 4.8 : f.state === 'vise' ? 10.4 : 8.4;
      o.y = (o.y ?? goal) + (goal - (o.y ?? goal)) * Math.min(1, dt * (f.state === 'pique' ? 6 : 3));
      o.mesh.position.set(f.x, o.y + Math.sin(t * 1.7 + f.id) * 0.4, f.y);
      o.mesh.rotation.order = 'YXZ';
      o.mesh.rotation.set(f.state === 'plane' ? 0.3 * f.turn : 0, -f.h, f.state === 'pique' ? -0.5 : f.state === 'vise' ? 0.35 : 0);
      o.mesh.scale.setScalar(1.05);
      o.mesh.material.uniforms.uFlap.value = 3.4;
      w.soft.put(f.x, LEVEL, f.y, 2.7, SHADOW, 0.32, 3);
      w.glow.put(f.x, o.y, f.y, 6.5, SKY, 0.3 + (f.state === 'plane' ? 0 : 0.4));
      if (some(f.state === 'plane' ? 5 : 26, dt)) w.spark(f.x + spread(5), o.y, f.y + spread(5), SKY);
      if (f.state !== 'vise') return;
      // Le couloir de son piqué, et le temps qu'il reste pour l'éclairer.
      const k = 1 - clamp01(f.t / 1.35);
      const [c, n] = [Math.cos(f.h), Math.sin(f.h)];
      const at = (l, e) => [f.x + c * l - n * e, 1.1, f.y + n * l + c * e];
      w.ribbons.quad(at(2, 1.5), at(2, -1.5), at(31, -1.5), at(31, 1.5), DANGER, 0.7, 0.25, 0, 31 / 5);
      w.glow.put(f.x, LEVEL, f.y, 5.4 - k * 2.6, DANGER, 0.8, 2);
    },
  },
};

export const NUEE = {
  make: (w) => [
    new Mesh(w.model('ogre', H.ogreHead), w.objMat({ base: 1.2 })),
    new Mesh(w.model('sourcils', H.ogreBrows), w.objMat({ base: 1.25 })),
    new Mesh(w.model('barbe', H.ogreBeard), w.objMat({ base: 1.3 })),
  ],
  draw(w, o, b, dt, night) {
    const t = w.time;
    const [head, brows, beard] = o.parts;
    const calm = b.sleep ?? 0;
    const charge = b.state === 'charge' ? 1 - clamp01(b.t / 2.1) : 0;
    o.charge = (o.charge ?? 0) + ((b.state === 'charge' ? 0.4 + 0.6 * charge : 0) - (o.charge ?? 0)) * Math.min(1, dt * 7);
    o.puffed = (o.puffed ?? 0) + ((b.state === 'souffle' ? 1 : 0) - (o.puffed ?? 0)) * Math.min(1, dt * 4);
    o.frown = (o.frown ?? 0) + ((b.state === 'stun' || calm ? 1 : b.state === 'charge' ? -1 : b.rage ? -0.6 : 0) - (o.frown ?? 0)) * Math.min(1, dt * 5);
    // Il regarde vers nous, et tourne un peu la tête vers ce qu'il vise.
    const at = b.state === 'charge' ? Math.atan2(b.aim.y - b.y, b.aim.x - b.x) : b.state === 'souffle' ? b.look : Math.PI / 2;
    const face = Math.PI / 2 + Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(at - Math.PI / 2), Math.cos(at - Math.PI / 2)))) * 0.8;
    o.face = b.toward ?? (o.face ?? face) + (face - (o.face ?? face)) * Math.min(1, dt * 4);
    const size = 0.92 * (1 - 0.95 * o.sink) * (1 + 0.05 * o.puffed + 0.015 * Math.sin(t * 2.1));
    const y = 4 + Math.sin(t * 0.9) * 0.5 - o.sink * 3 + (b.state === 'charge' ? Math.sin(t * 40) * 0.12 * o.charge : 0);
    const left = clamp01(b.hp / b.maxHp);
    for (const m of o.parts) {
      m.rotation.order = 'YXZ';
      m.position.set(b.x, y, b.y);
      m.rotation.set(b.state === 'stun' ? Math.sin(t * 2.4) * 0.12 : 0, -o.face, b.toward === undefined ? 0.62 : 0.06);
      m.scale.setScalar(size);
      m.visible = o.sink < 0.96;
      m.material.uniforms.uHurt.value = b.state === 'stun' ? 0.12 + (b.lit ? 0.35 + 0.2 * Math.sin(t * 30) : 0) : 0;
      m.material.uniforms.uTint.value.setRGB(1 + o.charge * 0.5, 1 + o.charge * 0.7, 1 + o.charge * 1.1);
    }
    // Les sourcils parlent : froncés quand il charge, hauts quand il est sonné.
    brows.translateX(-1.4 * Math.max(0, o.frown) * size);
    brows.translateY((3.9 + 0.8 * o.frown) * size);
    beard.scale.set(size * (0.55 + 0.45 * left), size * (0.7 + 0.3 * left), size * (0.5 + 0.5 * left));
    w.soft.put(b.x, LEVEL, b.y, 10 * (1 - o.sink), SHADOW, 0.4, 3);
    if (some(7, dt)) w.puff(b.x + spread(18), b.y + spread(14), 2.2);
    if (b.state === 'dead') return this.rainbow(w, o);
    w.addSeaGlow(b.x, b.y, 17, 0.35 + o.charge, o.charge > 0.1 ? SKY : VIOLET);
    if (b.state === 'stun') w.dizzy(b.x, y + 9, b.y);
    if (b.state === 'charge') {
      const k = charge;
      w.glow.put(b.x, y + 4, b.y, 13 + k * 7, SKY, 0.35 + 0.4 * k);
      for (let i = 0; i < 3; i++) {
        const a = Math.floor(t * 14) * 1.7 + i * 2.1;
        zigzag(w, [b.x + Math.cos(a) * 9, y + 5, b.y + Math.sin(a) * 7], [b.x + Math.cos(a + 1.4) * 6, y + 6, b.y + Math.sin(a + 1.4) * 5], 1, CREAM, 0.7 * k + 0.15, Math.floor(t * 20) + i);
      }
      w.glow.put(b.aim.x, LEVEL, b.aim.y, BOLT_R * 1.12, SKY, 0.65 + 0.35 * Math.sin(t * (8 + k * 22)), 2);
      w.glow.put(b.aim.x, LEVEL, b.aim.y, BOLT_R * k, SKY, 0.42, 3);
      // Un appel : c'est lui qu'il faut éclairer.
      w.glow.put(b.x, LEVEL, b.y, 11.5 + Math.sin(t * 14) * 0.6, CREAM, 0.85, 2);
      w.star(b.x, y + 13, b.y, 3.2 + Math.sin(t * 16) * 0.5, t * 2, 0.95);
    }
    if (b.state === 'souffle') {
      const [c, n] = [Math.cos(b.look), Math.sin(b.look)];
      const edge = (l, k) => [b.x + Math.cos(b.look + k) * l, 1.1, b.y + Math.sin(b.look + k) * l];
      for (const k of [-GALE.half, GALE.half]) w.ribbons.quad(edge(8, k * 0.98), edge(8, k * 1.02), edge(GALE.reach, k * 1.01), edge(GALE.reach, k * 0.99), ICE, 0.7, 0.05);
      for (let i = 0; i < 3; i++) if (some(45, dt)) {
        const a = b.look + spread(GALE.half * 1.8);
        w.soft.add({ x: b.x + Math.cos(a) * 8, y: 2 + Math.random() * 4, z: b.y + Math.sin(a) * 8, vx: Math.cos(a) * 34, vz: Math.sin(a) * 34, size: 0.5, grow: 2.2, life: 0.85, color: MIST, alpha: 0.6 });
      }
      w.glow.put(b.x + c * 7, y, b.y + n * 7, 6, ICE, 0.5);
    }
    return null;
  },
  // Il fond, et un arc-en-ciel passe par-dessus la montagne.
  rainbow(w, o) {
    const a = Math.sin(clamp01(o.sink * 1.6) * Math.PI * 0.5) * 0.8;
    const N = 26;
    BOW.forEach((color, i) => {
      const at = (k, r) => {
        const u = (k / N) * Math.PI;
        return [-Math.cos(u) * r, 1 + Math.sin(u) * r * 0.62, -14];
      };
      const [r0, r1] = [34 + (6 - i) * 1.35, 35.4 + (6 - i) * 1.35];
      const grown = Math.min(N, Math.ceil(N * o.sink * 2.4));
      for (let k = 0; k < grown; k++) w.ribbons.quad(at(k, r0), at(k, r1), at(k + 1, r1), at(k + 1, r0), color, a * 0.75, a * 0.75);
    });
  },
};

// Ce que montrent les événements propres à cette mer. Renvoie vrai si l'événement était pour elle.
export function handleSky(w, e) {
  if (e.type === 'eclair') {
    w.strike = { x: e.x, y: e.y, t: 0.4, seed: Math.random() * 50 };
    w.flash = Math.max(w.flash, 0.9);
    w.ring(e.x, e.y, SKY, 3, e.own ? 46 : 22, 0.7);
    for (let i = 0; i < 26; i++) w.spark(e.x + spread(5), 2 + Math.random() * 5, e.y + spread(5), i % 2 ? CREAM : SKY);
    w.shake = 1;
  } else if (e.type === 'enfonce') {
    for (let i = 0; i < 8; i++) w.puff(e.x + spread(5), e.y + spread(5), 1.3);
    w.ring(e.x, e.y, DANGER, 2, 10, 0.7);
  } else if (e.type === 'renverse') {
    for (let i = 0; i < 12; i++) w.spark(e.x, 5, e.y, i % 2 ? SKY : CREAM);
    for (let i = 0; i < 8; i++) w.puff(e.x + spread(5), e.y + spread(5), 1.5);
    w.shake = Math.max(w.shake, 0.4);
  } else if (e.type === 'colonne') {
    w.ring(e.x, e.y, WARM, 3, 13, 0.7);
    for (let i = 0; i < 10; i++) w.spark(e.x, 2, e.y, i % 2 ? WARM : GOLD);
  } else if (e.type === 'averse') {
    w.ring(e.x, e.y, SKY, 2, 8, 0.6);
  } else if (e.type === 'bourrasque') {
    w.shake = Math.max(w.shake, 0.35);
  } else if (e.type === 'regonfle') {
    w.ring(0, 0, AMBER, 6, 80, 1.2);
    for (const o of w.ships.values()) for (let i = 0; i < 6; i++) w.spark(o.mesh.position.x, o.mesh.position.y + 1, o.mesh.position.z, i % 2 ? AMBER : PINK);
  } else return false;
  return true;
}

// L'éclair qui vient de tomber, du haut du ciel jusqu'au nuage.
export function drawStrike(w, dt) {
  const s = w.strike;
  if (!s) return;
  s.t -= dt;
  const k = clamp01(s.t / 0.4);
  for (const [wide, color, a] of [[2.6, SKY, 0.8], [2.2, CREAM, 1]]) zigzag(w, [s.x + 6, 60, s.y - 22], [s.x, 0.8, s.y], wide, color, a * k, s.seed + (k > 0.5 ? 0 : 1));
  w.glow.put(s.x, 1.5, s.y, 16 * k, SKY, 0.9 * k);
  if (s.t <= 0) w.strike = null;
}
