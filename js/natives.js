// Deux grandes nuits qui n'arrivent que dans leur mer : le désert en fleurs, et les cerfs-volants des nuages.
import { ISLAND_R, PORT, TAU, dist, steer, toward } from './space.js';

// --- Le désert en fleurs (la Mer de sable) ------------------------------------------------------
// Il a plu : là où la lumière s'attarde, le sable fleurit pour la nuit. Les racines gardent les sillons
// et referment les sables mouvants ; chaque navire qui traverse les fleurs en rapporte un bouquet.

export const BED = 6.4; // écart entre deux touffes
const ROW = BED * 0.87;
const GROW = 1.05; // une touffe s'ouvre en une seconde de lumière
export const GARDEN = 0.7; // part du désert à fleurir pour la fête
const FLOWER = 10; // points par touffe traversée
const BUNCH = 12; // un bouquet n'en compte pas plus

const key = (i, j) => i * 100 + j;
const cell = (n, p) => {
  const j = Math.round((p.y + n.hh) / ROW);
  return key(Math.round((p.x + n.hw) / BED - (j % 2 ? 0.5 : 0)), j);
};
export const bedAt = (n, p) => n.bedMap.get(cell(n, p)) ?? null;
export const flowered = (n, p) => Boolean(bedAt(n, p)?.open);

export const floraison = {
  plan: (p) => Object.assign(p, { ships: Math.round(p.ships * 1.15), gap: p.gap * 0.86, cap: p.cap + 1, mires: 4 }),
  setup(n) {
    n.beds = [];
    n.bedMap = new Map();
    n.opened = 0;
    n.garden = false; // la fête n'a lieu qu'une fois
    for (let j = 0; j * ROW < n.hh * 2; j++) for (let i = 0; i * BED < n.hw * 2; i++) {
      const p = { x: i * BED - n.hw + (j % 2 ? BED / 2 : 0), y: j * ROW - n.hh };
      if (Math.abs(p.x) > n.hw - 2 || Math.abs(p.y) > n.hh - 2 || Math.hypot(p.x, p.y) < ISLAND_R + 2.5 || dist(p, PORT) < 6) continue;
      if (n.reefs.some((o) => dist(o, p) < o.r + 1.2)) continue;
      const bed = { ...p, grow: 0, open: false, hue: n.rand() };
      n.beds.push(bed);
      n.bedMap.set(key(i, j), bed);
    }
  },
  step(n, dt) {
    for (const o of n.beds) {
      if (o.open) continue;
      if (!n.inLight(o, 0)) {
        if (o.grow > 0) o.grow = Math.max(0, o.grow - dt * 0.05);
        continue;
      }
      o.grow += dt * GROW;
      if (o.grow < 1) continue;
      [o.grow, o.open] = [1, true];
      n.opened++;
      n.emit('eclot', { x: o.x, y: o.y, k: n.opened / n.beds.length });
      this.root(n, o);
    }
    if (n.garden || n.opened < n.beds.length * GARDEN) return;
    n.garden = true;
    const points = Math.round((800 * n.scoreMul) / 10) * 10;
    n.score += points;
    n.emit('jardin', { x: PORT.x, y: PORT.y, points });
  },
  // Assez de racines autour d'eux, et les sables mouvants se referment.
  root(n, bed) {
    for (const m of n.mires) {
      if (dist(m, bed) > m.r + 2) continue;
      const near = n.beds.filter((o) => dist(m, o) < m.r + 2);
      if (near.filter((o) => o.open).length < near.length * 0.75) continue;
      n.mires = n.mires.filter((o) => o !== m);
      n.emit('racines', { x: m.x, y: m.y, id: m.id });
      return;
    }
  },
  holds: flowered,
  shift(n, s) {
    const bed = s.entered && n.prey(s) ? bedAt(n, s) : null;
    if (!bed?.open || bed === s.bed) return;
    s.bed = bed;
    if ((s.flowers ?? 0) < BUNCH) s.flowers = (s.flowers ?? 0) + 1;
  },
  docked(n, s) {
    if (!s.flowers) return;
    const points = Math.round((s.flowers * FLOWER * n.scoreMul) / 10) * 10;
    n.score += points;
    n.emit('bouquet', { x: PORT.x, y: PORT.y, points, flowers: s.flowers });
  },
};

// --- Les cerfs-volants (la Mer de nuages) -------------------------------------------------------
// Éclairé, un cerf-volant s'envole, attrape le navire le plus proche et le tire jusqu'au port.

export const KITES = 5;
const FLY = 27; // vitesse d'un cerf-volant qui rejoint un navire
const BACK = 19;
const KITE_REST = 5; // secondes avant qu'il reprenne le vent
const LEASH = 7; // il vole devant l'étrave

const cerfs = {
  plan: (p) => Object.assign(p, { ships: Math.round(p.ships * 1.3), gap: p.gap * 0.74, cap: p.cap + 2 }),
  setup(n) {
    n.kites = [];
    const from = n.rand.range(0, TAU);
    let gap = 26;
    for (let i = 1; i < 1500 && n.kites.length < KITES; i++) {
      if (i % 200 === 0) gap -= 3;
      const a = from + (n.kites.length / KITES) * TAU + n.rand.range(-0.5, 0.5);
      const far = n.rand.range(0.45, 0.85);
      const p = { x: Math.cos(a) * n.hw * far, y: Math.sin(a) * n.hh * far };
      if (Math.hypot(p.x, p.y) < ISLAND_R + 11 || dist(p, PORT) < 16) continue;
      if (n.reefs.concat(n.vents).some((o) => dist(o, p) < (o.r ?? 4) + 4) || n.kites.some((o) => dist(o.post, p) < gap)) continue;
      n.kites.push({ id: n.nextId++, post: p, ...p, h: 0, state: 'libre', held: 0, rest: 1 + n.kites.length * 0.6, ship: 0, t: 0 });
    }
  },
  step(n, dt) {
    for (const k of n.kites) {
      k.t += dt;
      const s = k.ship ? n.ships.find((o) => o.id === k.ship) : null;
      if (k.ship && !(s && s.state === 'sail' && n.prey(s))) this.release(k);
      if (k.state === 'libre') {
        k.x = k.post.x + Math.sin(n.time * 0.7 + k.id) * 1.6;
        k.y = k.post.y + Math.cos(n.time * 0.9 + k.id * 2) * 1.1;
        k.rest = Math.max(0, k.rest - dt);
        k.held = k.rest <= 0 && n.inLight(k, 1.5) ? k.held + dt : 0;
        if (k.held > 0.3) this.launch(n, k);
      } else if (k.state === 'vol') {
        if (this.glide(k, s, FLY, dt) < 4) {
          [k.state, k.t, k.alt] = ['tire', 0, s.alt];
          n.emit('hale', { x: s.x, y: s.y, id: s.id, pulling: n.kites.filter((o) => o.state === 'tire').length });
        }
      } else if (k.state === 'tire') {
        const nose = { x: s.x + Math.cos(s.h) * LEASH, y: s.y + Math.sin(s.h) * LEASH };
        [k.x, k.y] = [k.x + (nose.x - k.x) * Math.min(1, dt * 5), k.y + (nose.y - k.y) * Math.min(1, dt * 5)];
        k.h = steer(k.h, s.h, dt * 5);
        s.guide = Math.max(s.guide, 0.6);
        if (s.alt > 0) s.alt = Math.min(1, s.alt + dt * 0.3);
        // Rabattu d'un coup d'aile, et la ficelle casse.
        const dropped = k.alt - s.alt > 0.3;
        k.alt = s.alt;
        if (dropped) {
          n.emit('ficelle', { x: k.x, y: k.y, id: k.id });
          this.release(k);
        }
      } else if (this.glide(k, k.post, BACK, dt) < 1.5) [k.state, k.rest] = ['libre', KITE_REST];
    }
  },
  // Le navire le plus proche qui n'a pas déjà son cerf-volant, de préférence loin de la lumière.
  launch(n, k) {
    const free = n.ships.filter((s) => n.prey(s) && s.entered && !n.kites.some((o) => o.ship === s.id));
    if (!free.length) return;
    const cost = (s) => dist(s, k) + (s.lit ? 25 : 0);
    const s = free.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    Object.assign(k, { state: 'vol', ship: s.id, held: 0, t: 0 });
    n.emit('envol', { x: k.x, y: k.y, id: k.id });
  },
  release: (k) => Object.assign(k, { state: 'retour', ship: 0, t: 0 }),
  glide(k, to, speed, dt) {
    const d = dist(k, to);
    k.h = toward(k, to);
    const go = Math.min(d, speed * dt);
    [k.x, k.y] = [k.x + Math.cos(k.h) * go, k.y + Math.sin(k.h) * go];
    return d - go;
  },
  shift(n, s, dt) {
    if (n.kites.some((k) => k.state === 'tire' && k.ship === s.id)) s.v = Math.min(s.speed * 1.5, s.v + s.speed * 3.6 * dt);
  },
};

export const NATIVES = { floraison, cerfs };
