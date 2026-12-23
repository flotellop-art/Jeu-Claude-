// Quatre grandes nuits qui n'arrivent que dans leur mer : le désert en fleurs, les cerfs-volants des nuages, le grand bal du miroir
// et le grand manège de la Mer mécanique.
import { ISLAND_R, PORT, TAU, clamp, dist, steer, toward, wrap } from './space.js';
import { flip } from './mirror.js';
import { RIMS, windUp } from './gears.js';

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

// --- Le grand bal (la Mer miroir) ---------------------------------------------------------------
// Des danseurs se cherchent, chacun de son côté du miroir. La lumière sur l'un et son reflet sur l'autre les réunissent.
// Un couple valse alors autour de l'île : le verre se recolle sous ses pas, et les navires qu'il croise trouvent le port.

export const COUPLES = 5;
export const WALTZ_R = 10; // portée d'une valse
const MEET = 0.4; // secondes de lumière sur les deux à la fois
const GLIDE = 24; // vitesse de celui qui traverse
const WALTZ = 5; // vitesse d'un couple qui valse
const HALL = ISLAND_R + 9; // la piste s'arrête au pied de l'île

const bal = {
  plan: (p) => Object.assign(p, { ships: Math.round(p.ships * 1.15), gap: p.gap * 0.86, cap: p.cap + 1, pairs: Math.max(p.pairs ?? 0, 0.6) }),
  setup(n) {
    n.couples = [];
    n.ballOpen = false; // le bal ne s'ouvre qu'une fois
    const { rand } = n;
    const free = (p, pad) => Math.abs(p.x) < n.hw - 5 && Math.abs(p.y) < n.hh - 6 && Math.hypot(p.x, p.y) > HALL + 2 && dist(p, PORT) > 16
      && n.reefs.every((o) => dist(o, p) > o.r + 3) && n.couples.every((c) => dist(c.a, p) > pad && dist(c.b, p) > pad);
    for (let i = 1, pad = 20; i < 2500 && n.couples.length < COUPLES; i++) {
      if (i % 250 === 0) pad -= 2;
      const a = { x: rand.range(9, n.hw - 5) * rand.sign(), y: rand.range(-n.hh + 6, n.hh - 6) };
      // Pas tout à fait face à face : il faut viser entre l'un et l'image de l'autre.
      const [turn, off] = [rand.range(0, TAU), rand.range(8, 11)];
      const b = flip({ x: a.x + Math.cos(turn) * off, y: a.y + Math.sin(turn) * off });
      if (a.x * b.x > 0 || Math.abs(b.x) < 8 || !free(a, pad) || !free(b, pad)) continue;
      n.couples.push({ id: n.nextId++, a, b, x: a.x, y: a.y, state: 'seuls', held: 0, lit: [false, false], turn: 0, way: rand.sign(), t: 0 });
    }
  },
  step(n, dt) {
    for (const c of n.couples) {
      c.t += dt;
      if (c.state === 'seuls') {
        c.lit = [n.inLight(c.a, 1.4), n.inLight(c.b, 1.4)];
        c.held = c.lit[0] && c.lit[1] ? c.held + dt : Math.max(0, c.held - dt * 2);
        if (c.held > MEET) this.join(n, c);
      } else if (c.state === 'rejoint') this.cross(n, c, dt);
      else this.waltz(n, c, dt);
    }
    if (n.ballOpen || !n.couples.length || n.couples.some((c) => c.state !== 'valse')) return;
    n.ballOpen = true;
    const points = Math.round((800 * n.scoreMul) / 10) * 10;
    n.score += points;
    for (const s of n.ships) if (n.prey(s) && s.entered) s.guide = Math.max(s.guide, 8);
    n.emit('bal', { x: PORT.x, y: PORT.y, points });
  },
  join(n, c) {
    [c.state, c.t] = ['rejoint', 0];
    const points = Math.round((100 * n.scoreMul) / 10) * 10;
    n.score += points;
    n.emit('couple', { x: c.a.x, y: c.a.y, id: c.id, points, count: n.couples.filter((o) => o.state !== 'seuls').length });
  },
  // Il rejoint sa cavalière en faisant le tour de l'île, par le large.
  cross(n, c, dt) {
    const { a, b } = c;
    const y = b.y + ((a.y - b.y) * b.x) / (b.x - a.x); // où il passerait l'axe du port
    const round = a.x * b.x < 0 && Math.abs(b.x) > 1.5 && Math.abs(y) < HALL + 3;
    const to = round ? { x: 0, y: -HALL - 5 } : a;
    b.h = toward(b, to);
    const go = Math.min(dist(b, to), GLIDE * dt);
    [b.x, b.y] = [b.x + Math.cos(b.h) * go, b.y + Math.sin(b.h) * go];
    if (dist(a, b) > 2.6) return;
    Object.assign(c, { state: 'valse', t: 0, x: a.x, y: a.y, turn: toward(b, a) });
    n.emit('valse', { x: c.x, y: c.y, id: c.id });
  },
  waltz(n, c, dt) {
    c.turn += dt * 2.5;
    // Une ronde à l'allure de la mer : plus large que haute si l'écran l'est.
    const at = Math.atan2(c.y / n.hh, c.x / n.hw) + 0.3 * c.way;
    const far = clamp(Math.hypot(c.x / n.hw, c.y / n.hh), 0.55, 0.78);
    const h = toward(c, { x: Math.cos(at) * far * n.hw, y: Math.sin(at) * far * n.hh });
    let [vx, vy] = [Math.cos(h), Math.sin(h)];
    const rocks = n.reefs.filter((o) => dist(o, c) < o.r + 7);
    for (const o of rocks) {
      // Il le contourne du côté où il allait.
      const out = toward(o, c);
      const side = out + 1.2 * (Math.sign(wrap(h - out)) || 1);
      const k = 2.5 * (1 - (dist(o, c) - o.r) / 7);
      [vx, vy] = [vx + Math.cos(side) * k, vy + Math.sin(side) * k];
    }
    const v = Math.hypot(vx, vy) || 1;
    [c.x, c.y] = [c.x + (vx / v) * WALTZ * dt, c.y + (vy / v) * WALTZ * dt];
    for (const o of [...rocks, { x: 0, y: 0, r: HALL - 1.5 }]) {
      const d = dist(o, c);
      const min = o.r + 1.5;
      if (d > 0 && d < min) [c.x, c.y] = [o.x + ((c.x - o.x) / d) * min, o.y + ((c.y - o.y) / d) * min];
    }
    for (const k of n.cracks) if (!k.gold && k.pts.some((p) => dist(p, c) < WALTZ_R)) k.heal += dt * 1.3;
    for (const s of n.ships) {
      if (!n.prey(s) || !s.entered || dist(s, c) > WALTZ_R + s.r) continue;
      if (s.partner !== c.id && s.guide < 1) {
        s.partner = c.id;
        n.emit('entraine', { x: s.x, y: s.y, id: s.id });
      }
      s.guide = Math.max(s.guide, 3.5);
    }
  },
};

// --- Le grand manège (la Mer mécanique) ---------------------------------------------------------
// Six chevaux de bois dorment sur le bord des roues. Une seconde de lumière, et l'un d'eux part au galop :
// les navires qu'il croise repartent remontés, et connaissent le chemin. Tous éveillés à la fois, ils ne s'endorment plus.

export const HORSES = 6;
export const GALLOP = 17; // secondes de galop
export const RIDE_R = 10; // portée d'un cheval au galop
const WAKE = 0.5;
const TROT = 7.5;

const manege = {
  plan: (p) => Object.assign(p, { ships: Math.round(p.ships * 1.2), gap: p.gap * 0.82, cap: p.cap + 1, reefs: Math.max(3, p.reefs - 1) }),
  setup(n) {
    const spin = n.rand.sign();
    const from = n.rand.range(0, TAU);
    n.horses = Array.from({ length: HORSES }, (_, i) => {
      const [rim, way] = i % 2 ? [RIMS[2], -spin] : [RIMS[1], spin];
      const a = from + (Math.floor(i / 2) / 3) * TAU + (i % 2 ? Math.PI / 3 : 0);
      return { id: n.nextId++, x: Math.cos(a) * rim, y: Math.sin(a) * rim, a, rim, way, h: 0, t: 0, held: 0, wake: 0, hue: i / HORSES };
    });
    n.fair = false; // la fête, une seule fois
  },
  step(n, dt) {
    for (const o of n.horses) {
      const lit = n.inLight(o, 1.6);
      o.held = lit && o.t < GALLOP - 2 ? o.held + dt : 0;
      if (o.held > WAKE) {
        const fresh = o.t <= 0;
        [o.t, o.held] = [GALLOP, 0];
        if (fresh) n.emit('hennit', { x: o.x, y: o.y, id: o.id, awake: n.horses.filter((k) => k.t > 0).length });
      }
      if (!n.fair) o.t = Math.max(0, o.t - dt);
      o.wake += clamp((o.t > 0 ? 1 : 0) - o.wake, -dt, dt * 2);
      // Endormi, il suit sa roue ; éveillé, il la remonte au galop.
      o.a += ((o.way * (0.8 + TROT * o.wake)) / o.rim) * dt;
      Object.assign(o, { x: Math.cos(o.a) * o.rim, y: Math.sin(o.a) * o.rim, h: o.a + (o.way * Math.PI) / 2 });
      if (o.t <= 0) continue;
      for (const s of n.ships) {
        if (!n.prey(s) || !s.entered || dist(s, o) > RIDE_R + s.r) continue;
        if (s.mount !== o.id && s.guide < 1) {
          s.mount = o.id;
          n.emit('enfourche', { x: s.x, y: s.y, id: s.id });
        }
        s.guide = Math.max(s.guide, 4);
        windUp(n, s, dt * 2);
      }
      for (const f of n.foes) if (dist(f, o) < RIDE_R * 0.7) f.stun = Math.max(f.stun, 0.3);
    }
    if (n.fair || n.horses.some((o) => o.t <= 0)) return;
    n.fair = true;
    const points = Math.round((800 * n.scoreMul) / 10) * 10;
    n.score += points;
    n.emit('manege', { x: PORT.x, y: PORT.y, points });
  },
};

export const NATIVES = { floraison, cerfs, bal, manege };
