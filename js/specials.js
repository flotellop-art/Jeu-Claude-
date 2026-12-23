// Les grandes nuits : une fois par partie, la mer fait quelque chose d'unique. `n` est la nuit en cours.
// Leur nom, leur texte et leur ciel sont dans WEATHER (seas.js), comme une météo.
import { makeRng, mixSeed } from './rng.js';
import { NATIVES } from './natives.js';
import { SEAS } from './seas.js';
import { ISLAND_R, PORT, TAU, clamp, dist, steer, toward, wrap } from './space.js';

// La cinquième nuit, puis une nuit sur cinq dans la veille sans fin, entre deux maîtres.
export const isGreat = (night) => night === 5 || (night > 7 && night % 5 === 0);

// --- La mer de plancton ------------------------------------------------------------------
// La lumière laisse une trace. Un navire qui la croise la suit dans le sens où elle a été tracée.

export const TRAIL_TIME = 13; // secondes avant qu'un point s'éteigne
const TRAIL_STEP = 3; // distance entre deux points
const TOO_FAST = 46; // au-delà de cette vitesse, la lumière ne trace rien
const CATCH = 6; // distance à laquelle un navire voit la trace

const plancton = {
  plan: (p) => Object.assign(p, { ships: Math.round(p.ships * 1.25), gap: p.gap * 0.72, cap: p.cap + 2 }),
  setup(n) {
    n.trail = [];
    n.stroke = 0;
  },
  step(n, dt) {
    for (const b of n.beams) {
      const speed = b.was ? dist(b, b.was) / Math.max(dt, 1e-3) : 0;
      b.was = { x: b.x, y: b.y };
      if (!b.held || speed > TOO_FAST || Math.hypot(b.x, b.y) < ISLAND_R + 1) {
        b.ink = null;
        continue;
      }
      if (b.ink && dist(b, b.ink) < TRAIL_STEP) continue;
      b.ink = { x: b.x, y: b.y, t: TRAIL_TIME, stroke: b.ink ? b.ink.stroke : ++n.stroke };
      n.trail.push(b.ink);
      n.emit('plancton', { x: b.x, y: b.y });
    }
    for (const p of n.trail) p.t -= dt;
    n.trail = n.trail.filter((p) => p.t > 0);
  },
  // Le cap d'un navire posé sur une trace : quelques points plus loin, dans le même trait.
  lead(n, s) {
    let near = -1;
    let best = CATCH;
    n.trail.forEach((p, i) => {
      const d = dist(p, s);
      if (d < best) [near, best] = [i, d];
    });
    if (near < 0) return null;
    const { stroke } = n.trail[near];
    let to = null;
    for (let i = near + 1; i < n.trail.length; i++) {
      if (n.trail[i].stroke !== stroke) continue;
      to = n.trail[i];
      if (dist(to, s) > CATCH) break;
    }
    return to && dist(to, s) > 1.5 ? toward(s, to) : null;
  },
};

// --- La fête des lampions ----------------------------------------------------------------
// Un lampion allumé montre le port aux navires qui passent, jusqu'à la fin de sa bougie.

export const CANDLE = 24; // secondes
export const GLOW_R = 11;
const LAMPIONS = 11;

const lampions = {
  plan: (p) => Object.assign(p, { ships: p.ships + 3, gap: p.gap * 0.8, cap: p.cap + 1 }),
  setup(n) {
    n.lampions = [];
    let gap = 20;
    for (let i = 1; i < 2400 && n.lampions.length < LAMPIONS; i++) {
      if (i % 300 === 0) gap -= 2;
      const p = { x: n.rand.range(-n.hw + 6, n.hw - 6), y: n.rand.range(-n.hh + 9, n.hh - 9) };
      if (Math.hypot(p.x, p.y) < ISLAND_R + 9 || dist(p, PORT) < 14) continue;
      if (n.reefs.concat(n.bells).some((o) => dist(o, p) < (o.r ?? 2) + 5) || n.lampions.some((o) => dist(o, p) < gap)) continue;
      n.lampions.push({ id: n.nextId++, ...p, t: 0, held: 0 });
    }
    n.feast = false; // tous allumés à la fois : une seule fois par nuit
  },
  step(n, dt) {
    for (const o of n.lampions) {
      if (!n.feast) o.t = Math.max(0, o.t - dt);
      o.held = o.t < CANDLE - 1 && n.inLight(o, 1) ? o.held + dt : 0;
      if (o.held > 0.18) {
        const fresh = o.t <= 0;
        [o.t, o.held] = [CANDLE, 0];
        if (fresh) n.emit('lampion', { x: o.x, y: o.y, id: o.id, lit: n.lampions.filter((k) => k.t > 0).length });
      }
      if (o.t <= 0) continue;
      for (const s of n.ships) if (!s.lit && s.entered && n.prey(s) && dist(s, o) < GLOW_R) s.guide = Math.max(s.guide, 0.5);
    }
    if (n.feast || n.lampions.some((o) => o.t <= 0)) return;
    n.feast = true;
    const points = Math.round((800 * n.scoreMul) / 10) * 10;
    n.score += points;
    n.emit('feu-artifice', { x: PORT.x, y: PORT.y, points });
  },
};

// --- La Souveraine -----------------------------------------------------------------------
// Le plus grand paquebot du monde. Rentré, il vaut deux cartes à l'aube.

const souveraine = {
  plan: (p) => Object.assign(p, { cap: p.cap + 1 }),
  setup(n) {
    const i = Math.min(2, n.queue.length);
    n.queue.splice(i, 0, { at: n.queue[i - 1].at + 3, type: 'souveraine', deg: n.rand.pick([-90, -90, 0, 180]) + n.rand.range(-12, 12) });
  },
  docked(n, s) {
    if (s.type === 'souveraine') n.prize = true;
  },
};

// --- Le passage des baleines ---------------------------------------------------------------
// Éclairée, une baleine saute, et sa vague pousse les navires vers le port. Les monstres n'en mènent pas large.

export const LEAP = 1.7; // secondes en l'air
export const WAVE_R = 21;
const LEAP_REST = 11;
const POD = [{ r: 3.6, back: 0 }, { r: 3.1, back: 14 }, { r: 1.9, back: 21 }];

const baleines = {
  plan: (p) => Object.assign(p, { ships: Math.round(p.ships * 1.2), gap: p.gap * 0.76, cap: p.cap + 2 }),
  setup(n) {
    const spin = n.rand.sign();
    const from = n.rand.range(0, TAU);
    const ring = Math.min(n.hw, n.hh) * 0.74;
    n.whales = POD.map(({ r, back }, i) => {
      const a = from - (spin * back) / ring;
      return { id: n.nextId++, x: Math.cos(a) * ring, y: Math.sin(a) * ring, h: a + (spin * Math.PI) / 2, v: 3.4, r, spin, ring: ring + (i === 2 ? 5 : 0), held: 0, jump: 0, rest: 3 + i * 2 };
    });
  },
  step(n, dt) {
    for (const w of n.whales) {
      const a = Math.atan2(w.y, w.x) + (w.spin * 9) / w.ring;
      const want = n.safeHeading(w, toward(w, { x: Math.cos(a) * w.ring, y: Math.sin(a) * w.ring }), 13, n.reefs.filter((r) => !r.under));
      w.h = steer(w.h, want, 0.8 * dt);
      w.x += Math.cos(w.h) * w.v * dt;
      w.y += Math.sin(w.h) * w.v * dt;
      w.rest = Math.max(0, w.rest - dt);
      if (w.jump > 0) {
        w.jump -= dt;
        if (w.jump <= 0) this.splash(n, w);
        continue;
      }
      w.held = w.rest <= 0 && n.inLight(w, w.r) ? w.held + dt : 0;
      if (w.held > 0.45) {
        [w.jump, w.held] = [LEAP, 0];
        n.emit('saut', { x: w.x, y: w.y, id: w.id, r: w.r });
      }
      for (const f of n.foes) if (dist(f, w) < w.r + 9) f.stun = Math.max(f.stun, 0.3);
      // Elle écarte les navires sans les blesser.
      for (const s of n.ships) {
        if (s.state !== 'sail') continue;
        // Au plus près de son corps, bien plus long que large
        const along = clamp((s.x - w.x) * Math.cos(w.h) + (s.y - w.y) * Math.sin(w.h), -w.r * 1.2, w.r);
        const side = { x: w.x + Math.cos(w.h) * along, y: w.y + Math.sin(w.h) * along };
        const d = dist(s, side);
        if (d > w.r * 0.8 + s.r) continue;
        const away = toward(side, s);
        s.x += Math.cos(away) * (w.r * 0.8 + s.r - d);
        s.y += Math.sin(away) * (w.r * 0.8 + s.r - d);
        s.h = wrap(s.h + clamp(wrap(away - s.h), -1.2 * dt, 1.2 * dt));
      }
    }
  },
  splash(n, w) {
    w.jump = 0;
    w.rest = LEAP_REST;
    const reach = WAVE_R * (w.r < 2 ? 0.7 : 1);
    let pushed = 0;
    for (const s of n.ships) {
      if (!n.prey(s) || dist(s, w) > reach) continue;
      s.guide = Math.max(s.guide, 4.5);
      s.v = s.speed * 1.9;
      pushed++;
    }
    for (const f of n.foes) if (dist(f, w) < reach) f.stun = Math.max(f.stun, 2);
    n.emit('vague', { x: w.x, y: w.y, id: w.id, reach, pushed });
  },
};

// --- La nuit d'encre -----------------------------------------------------------------------
// Dans le noir, un navire ne se voit que le temps d'un coup de corne.

export const HORN = 3; // secondes entre deux coups de corne
const sinceHorn = (n, s) => (n.time + s.id * 0.77) % HORN;

// Ce que l'on voit d'un navire, de 0 à 1.
export const visible = (n, s) => (s.lit || s.guide > 0 || s.state !== 'sail' || n.flashTime > 0 || n.recall > 0 || n.lightning > 0.2 ? 1 : clamp(1.35 - sinceHorn(n, s), 0, 1));

const encre = {
  step(n, dt) {
    for (const s of n.ships) if (n.prey(s) && !s.lit && sinceHorn(n, s) < dt) n.emit('corne', { x: s.x, y: s.y, id: s.id, kind: s.type });
  },
};

// --- Le grand convoi ------------------------------------------------------------------------

const convoi = {
  plan: (p) => Object.assign(p, { ships: Math.max(15, Math.round(p.ships * 1.4)), cap: 99 }),
  setup(n) {
    const dirs = n.rand.shuffle([-90, 180, 0, -60, -120]);
    const pace = 5 * n.pace;
    const size = Math.ceil(n.queue.length / 3);
    n.queue = n.queue.map((q, i) => {
      const [file, rank] = [Math.floor(i / size), i % size];
      return { at: 1.5 + file * (size * 1.9 + 11) + rank * 1.9, type: q.type === 'souveraine' ? (n.plan.air ? 'ballon' : n.plan.dry ? 'felouque' : n.plan.glass ? 'gondole' : n.plan.gears ? 'ferblanc' : 'barque') : q.type, deg: dirs[file], train: true, head: rank === 0, with: { speed: pace, turn: 1.6 } };
    });
  },
};

export const SPECIALS = { plancton, lampions, souveraine, baleines, encre, convoi, ...NATIVES };
export const SPECIAL_IDS = Object.keys(SPECIALS);

// Le désert, les nuages et le miroir ont la leur. Pas de plancton là où il n'y a pas d'eau, et pas de baleine sous le verre.
export const NATIVE = { sable: 'floraison', ciel: 'cerfs', miroir: 'bal', meca: 'manege' };
export const specialsOf = (sea) => SPECIAL_IDS.filter((id) => (id in NATIVES ? id === NATIVE[sea] : !(id === 'plancton' && (SEAS[sea].air || SEAS[sea].dry)) && !(id === 'baleines' && (SEAS[sea].glass || SEAS[sea].gears))));

// Celle d'une nuit donnée, ou null. Toutes passent avant qu'une seule revienne ; celle du pays ouvre souvent la marche.
export function specialFor(seed, night, salt = 0, sea = 'cap') {
  if (!isGreat(night)) return null;
  const rand = makeRng(mixSeed(seed ^ salt, 0x6a1a));
  let order = rand.shuffle(specialsOf(sea));
  const own = NATIVE[sea];
  if (own && rand() < 0.4) order = [own, ...order.filter((id) => id !== own)];
  return order[(night / 5 - 1) % order.length];
}
