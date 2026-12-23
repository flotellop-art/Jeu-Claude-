// Les imprévus : au milieu de certaines nuits, quelque chose passe que personne n'attendait. Rien à y perdre,
// un peu à y gagner. `n` est la nuit en cours ; leur hasard est à part, il ne change pas le reste de la nuit.
import { makeRng, mixSeed } from './rng.js';
import { ISLAND_R, PORT, dist, steer, toward, wrap } from './space.js';
import { MONSTERS } from './monsters.js';

const CHANCE = 0.62;
export const GUEST_TIME = 32; // secondes de patience de l'invité
const DUCK_TIME = 30; // secondes avant que le canard se dégonfle
const ESCORT = 14; // secondes d'escorte d'un dauphin
const CAUGHT = 1.3; // secondes de lumière pour arrêter le contrebandier

const round = (n, points) => Math.round((points * n.scoreMul) / 10) * 10;
function reward(n, points, flash = 0) {
  const gain = round(n, points);
  n.score += gain;
  n.flash = Math.min(n.mods.flashMax, n.flash + flash);
  return gain;
}
const outside = (n, o, margin) => Math.abs(o.x) > n.hw + margin || Math.abs(o.y) > n.hh + margin;
const go = (o, dt) => {
  o.x += Math.cos(o.h) * o.v * dt;
  o.y += Math.sin(o.h) * o.v * dt;
};

// Une route d'un bord à l'autre, à côté de l'île.
function lane(n) {
  const { fun } = n;
  const side = fun.sign();
  const y = fun.sign() * fun.range(ISLAND_R + 14, Math.max(ISLAND_R + 16, n.hh * 0.66));
  return { side, y };
}

// Contourne les rochers et l'île sans jamais les heurter.
function sail(n, o, want, turn, dt) {
  o.h = steer(o.h, n.safeHeading(o, want, 9 + o.v, n.solid ?? []), turn * dt);
  go(o, dt);
  for (const rock of n.solid ?? []) {
    const d = dist(o, rock);
    const min = rock.r * 0.95 + o.r;
    if (d >= min || d === 0) continue;
    o.x += ((o.x - rock.x) / d) * (min - d);
    o.y += ((o.y - rock.y) / d) * (min - d);
  }
}

// --- Le canard géant ---------------------------------------------------------------------
// Il suit la lumière. Ce qu'il touche s'en souvient : les navires prennent la route du port, les monstres s'en vont.

const canard = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout', 'ciel'],
  start(n) {
    const { side, y } = lane(n);
    n.emit('canard', { x: -side * n.hw, y });
    return { x: -side * (n.hw + 5), y, h: side > 0 ? 0 : Math.PI, v: 3, r: 3.4, t: DUCK_TIME, lit: false, squeak: 0 };
  },
  step(n, o, dt) {
    o.t -= dt;
    o.squeak = Math.max(0, o.squeak - dt);
    if (o.leak) {
      // Il se vide en zigzag, et file.
      o.v = Math.min(34, o.v + 40 * dt);
      o.h = wrap(o.h + Math.sin(o.t * 9) * 7 * dt);
      go(o, dt);
      return o.t > -2.4;
    }
    const b = n.lightOn(o, o.r * 0.5);
    o.lit = !!b;
    const far = b ? dist(o, b) : 0;
    const want = b ? (far > 1.5 ? toward(o, b) : o.h) : outside(n, o, -8) ? toward(o, { x: 0, y: o.y * 0.6 }) : o.h;
    o.v += ((b ? Math.min(8.5, 2 + far * 2) : 1.8) - o.v) * Math.min(1, dt * 2.5);
    sail(n, o, want, b ? 2.6 : 0.8, dt);
    for (const s of n.ships) {
      if (s.state !== 'sail' || !s.entered || s.held || dist(s, o) > o.r + s.r) continue;
      if (s.ghost) {
        s.state = 'gone';
        n.kill(s, 'fantome', 200);
      } else if (s.guide < 3) {
        s.guide = 6;
        s.h = wrap(toward(o, s));
      } else continue;
      squeak(n, o);
    }
    for (const f of n.foes) {
      const kind = MONSTERS[f.type];
      if (f.dead || kind.rock || kind.hidden?.(f) || dist(f, o) > o.r + f.r) continue;
      kind.end?.(n, f);
      n.kill(f, f.type, kind.points);
      squeak(n, o);
    }
    if (dist(o, PORT) < 7) {
      n.emit('adopte', { x: o.x, y: o.y, points: reward(n, 300, 1) });
      return false;
    }
    if (o.t <= 0) {
      o.leak = true;
      n.emit('pschitt', { x: o.x, y: o.y });
    }
    return true;
  },
};
function squeak(n, o) {
  if (o.squeak <= 0) n.emit('coin', { x: o.x, y: o.y });
  o.squeak = 0.7;
}

// --- Les dauphins ------------------------------------------------------------------------
// Éclairé, chacun quitte la bande et raccompagne le navire le plus proche. Au-dessus des nuages, ce sont des oies.

const dauphins = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout', 'ciel'],
  start(n) {
    const { side, y } = lane(n);
    n.emit('dauphins', { x: -side * n.hw, y });
    const row = [0, 1, -1, 2, -2]; // en pointe, comme les oies
    return { list: row.map((k, i) => ({ id: i, x: -side * (n.hw + 5 + Math.abs(k) * 4.5), y: y + k * 3.4, lane: y + k * 3.4, side, h: side > 0 ? 0 : Math.PI, v: 7.5, r: 1.2, state: 'nage', held: 0, t: ESCORT, ship: null })) };
  },
  step(n, o, dt) {
    for (const d of o.list) {
      const s = d.ship;
      if (d.state === 'nage') {
        const lead = { x: d.x + d.side * 14, y: d.lane + Math.sin(d.x * 0.07) * 3 };
        sail(n, d, toward(d, lead), 2.4, dt);
        d.held = n.lightOn(d, 1.5) ? Math.min(0.3, d.held + dt) : Math.max(0, d.held - dt);
        if (d.held > 0.25) join(n, o, d);
        if (d.side * d.x > n.hw + 9) d.state = 'loin';
      } else if (d.state === 'escorte') {
        d.t -= dt;
        if (s.state !== 'sail' || d.t <= 0) {
          d.state = 'part';
          d.ship = null;
          continue;
        }
        // Juste devant l'étrave, d'un bord puis de l'autre.
        const sway = Math.sin(d.t * 1.7) * 2.4;
        const spot = { x: s.x + Math.cos(s.h) * (s.r + 4) - Math.sin(s.h) * sway, y: s.y + Math.sin(s.h) * (s.r + 4) + Math.cos(s.h) * sway };
        const far = dist(d, spot);
        d.v = Math.min(18, s.v + far * 2.2);
        d.h = steer(d.h, far > 0.6 ? toward(d, spot) : s.h, 6 * dt);
        go(d, dt);
        if (far < 9 && !s.held) s.guide = Math.max(s.guide, 0.6);
      } else if (d.state === 'part') {
        d.v = 11;
        sail(n, d, Math.atan2(d.y, d.x), 3, dt);
        if (outside(n, d, 8)) d.state = 'loin';
      }
    }
    o.list = o.list.filter((d) => d.state !== 'loin');
    return o.list.length > 0;
  },
};
function join(n, o, d) {
  const taken = new Set(o.list.map((k) => k.ship));
  const free = n.ships.filter((s) => s.state === 'sail' && !s.ghost && s.entered && !s.frozen && !taken.has(s));
  const ship = free.sort((a, b) => dist(a, d) - dist(b, d))[0];
  if (!ship) return;
  Object.assign(d, { ship, state: 'escorte' });
  n.emit('escorte', { x: d.x, y: d.y, id: ship.id });
}

// --- La régate ---------------------------------------------------------------------------
// Cinq voiles traversent. La lumière gonfle celle qu'elle touche, et le port offre un éclat à qui les a toutes saluées.

export const SPIS = [['rouge', '#e8503a'], ['jaune', '#f2c33c'], ['vert', '#45b07c'], ['bleu', '#3f8fd0'], ['rose', '#e87aa8']];
const regate = {
  seas: ['cap', 'feu', 'ys'],
  start(n) {
    const { fun } = n;
    const { side, y } = lane(n);
    n.emit('regate', { x: -side * n.hw, y });
    return { side, seen: 0, first: null, list: fun.shuffle([0, 1, 2, 3, 4]).map((spi, i) => ({ id: i, spi, x: -side * (n.hw + 5 + (i % 2) * 5), y: y + (i - 2) * 4.6, lane: y + (i - 2) * 4.6, h: side > 0 ? 0 : Math.PI, v: 5, r: 1.5, pace: fun.range(5.4, 6.6), held: 0, gust: 0, seen: false })) };
  },
  step(n, o, dt) {
    // Le vent de la lampe ne souffle que pour une voile : la plus proche du faisceau.
    const windy = new Set(n.beams.filter((k) => k.held).map((k) => o.list.toSorted((a, c) => dist(a, k) - dist(c, k))[0]));
    for (const b of o.list) {
      const lit = n.lightOn(b, 1);
      b.held = lit ? b.held + dt : 0;
      b.gust = lit && windy.has(b) ? 1 : Math.max(0, b.gust - dt * 0.6);
      if (b.held > 0.2 && !b.seen) {
        b.seen = true;
        o.seen++;
        n.emit('salut', { x: b.x, y: b.y, count: o.seen, of: 5, points: reward(n, 30) });
        if (o.seen === 5) n.emit('regatiers', { x: b.x, y: b.y, points: reward(n, 200, 1) });
      }
      b.v += (b.pace + b.gust * 3.6 - b.v) * Math.min(1, dt * 1.6);
      sail(n, b, toward(b, { x: b.x + o.side * 16, y: b.lane }), 1.6, dt);
      // Bord à bord, sans se toucher.
      for (const k of o.list) {
        const d = dist(b, k);
        if (k === b || d > 3.4 || d === 0) continue;
        b.x += ((b.x - k.x) / d) * (3.4 - d) * 0.3;
        b.y += ((b.y - k.y) / d) * (3.4 - d) * 0.3;
      }
      if (o.side * b.x > n.hw - 1 && !o.first) {
        o.first = SPIS[b.spi][0];
        n.emit('arrivee', { x: b.x, y: b.y, color: o.first });
      }
    }
    o.list = o.list.filter((b) => o.side * b.x < n.hw + 9);
    return o.list.length > 0;
  },
};

// --- Le contrebandier --------------------------------------------------------------------
// Tous feux éteints, il fuit la lumière. Rattrapé, il jette sa cargaison par-dessus bord.

const contrebandier = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout'],
  start(n) {
    const { side, y } = lane(n);
    n.emit('contrebandier', { x: -side * n.hw, y });
    return { side, x: -side * (n.hw + 5), y, h: side > 0 ? 0 : Math.PI, v: 8, r: 1.8, held: 0, t: 26, lit: false, goal: { x: side * (n.hw + 20), y: -y * n.fun.range(0.3, 1) } };
  },
  step(n, o, dt) {
    o.t -= dt;
    const b = o.caught ? null : n.lightOn(o, o.r);
    o.lit = !!b;
    if (o.caught) {
      o.v += (3 - o.v) * Math.min(1, dt * 2);
      sail(n, o, Math.atan2(o.y, o.x), 1.2, dt);
      return !outside(n, o, 7);
    }
    o.held = b ? o.held + dt : Math.max(0, o.held - dt * 0.3);
    if (o.held >= CAUGHT) {
      o.caught = true;
      n.emit('pris', { x: o.x, y: o.y, points: reward(n, 150) });
      for (let i = 0; i < 3; i++) {
        const a = o.h + Math.PI + (i - 1) * 1.1;
        n.gifts.push({ id: n.nextId++, x: o.x + Math.cos(a) * 6, y: o.y + Math.sin(a) * 6, t: 15, held: 0, kind: 'caisse' });
      }
      return true;
    }
    // Il se dérobe devant le faisceau, puis reprend sa route.
    const near = n.beams.filter((k) => k.held && dist(k, o) < k.R + 9).sort((a, c) => dist(a, o) - dist(c, o))[0];
    let want = toward(o, o.goal);
    if (near && o.t > 0) {
      const away = toward(near, o);
      want = away + Math.max(-1.1, Math.min(1.1, wrap(want - away)));
    }
    o.v += ((b ? 6.5 : near ? 10 : 8) - o.v) * Math.min(1, dt * 2);
    sail(n, o, want, 2.2, dt);
    if (Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh) o.inside = true;
    if (!o.inside || !outside(n, o, 4)) return true;
    n.emit('file', { x: o.x, y: o.y });
    return false;
  },
};

// --- L'invité ----------------------------------------------------------------------------
// Le prochain navire porte un fanion doré : à bord, quelqu'un d'important, et de pressé.

const invite = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout', 'ciel'],
  start: () => ({ ship: null }),
  step(n, o, dt) {
    if (!o.ship) {
      // Il monte à bord du prochain navire qui arrive.
      o.last ??= n.nextId;
      o.ship = n.ships.find((s) => s.id >= o.last && n.prey(s) && !s.entered) ?? null;
      if (o.ship) {
        o.ship.guest = GUEST_TIME;
        n.emit('invite', { x: o.ship.x, y: o.ship.y, id: o.ship.id });
      }
      return !!o.ship || n.queue.length > 0;
    }
    const s = o.ship;
    if (s.state === 'dock') {
      n.emit('audience', { x: s.x, y: s.y, points: reward(n, 200) });
      s.guest = 0;
      return false;
    }
    if (s.state !== 'sail') return false;
    s.guest -= dt;
    if (s.guest > 0) return true;
    s.guest = 0;
    n.emit('impatient', { x: s.x, y: s.y, id: s.id });
    return false;
  },
};

export const SURPRISES = { canard, dauphins, regate, contrebandier, invite };
export const SURPRISE_IDS = Object.keys(SURPRISES);

// Ce qu'on en dit à la première rencontre, puis aux suivantes.
const SAYS = {
  canard: ['Un canard géant ! Il suit ta lumière. Mène-le au port, ou droit sur les monstres.', 'Le canard géant est de retour.'],
  dauphins: ['Des dauphins ! Éclaire-les : chacun raccompagnera un navire.', 'Les dauphins repassent.'],
  regate: ['Une régate ! Salue les cinq voiles de ta lumière avant qu’elles sortent.', 'La régate passe : cinq voiles à saluer.'],
  contrebandier: ['Un contrebandier file tous feux éteints. Garde la lumière sur lui pour le coincer.', 'Le contrebandier est de sortie.'],
  invite: ['Un invité de marque, et pressé : fais vite rentrer le navire à la couronne.', 'Un invité de marque arrive, et il est pressé.'],
};
const LOCAL = {
  glace: { dauphins: ['Des bélugas ! Éclaire-les : chacun raccompagnera un navire.', 'Les bélugas repassent.'] },
  ciel: { dauphins: ['Des oies sauvages ! Éclaire-les : chacune raccompagnera un navire.', 'Les oies repassent.'] },
};
// Ce qui passe vraiment, selon la mer : c'est aussi le nom de sa pièce au cabinet.
const KIN = { glace: 'beluga', ciel: 'oie' };
export const kindOf = (id, sea) => (id === 'dauphins' ? KIN[sea] ?? 'dauphin' : id);

export const sayOf = (id, sea, again) => (LOCAL[sea]?.[id] ?? SAYS[id])[again ? 1 : 0];

// L'imprévu de cette nuit, ou rien. `seen` : ceux que le joueur a déjà croisés. Les autres passent d'abord, et le
// tout premier ne se fait pas attendre. Sans `seen`, seule la graine décide.
export function surpriseFor(seed, night, sea, seen = null) {
  if (night < 2) return null;
  const luck = makeRng(mixSeed(seed ^ 0x5a1d, night));
  const first = seen && !SURPRISE_IDS.some((id) => seen[id]);
  if (luck() > CHANCE && !first) return null;
  const list = SURPRISE_IDS.filter((id) => SURPRISES[id].seas.includes(sea));
  const fresh = list.filter((id) => seen && !seen[id]);
  return luck.pick(fresh.length ? fresh : list);
}

// Prépare l'imprévu d'une nuit ordinaire. Un maître ou une grande nuit suffisent à occuper tout le monde.
export function planSurprise(n, seed, id) {
  n.odd = null;
  n.fun = makeRng(mixSeed(seed ^ 0x0dd5, n.night));
  n.oddId = SURPRISES[id] && !n.plan.boss && !n.special && !n.trial ? id : null;
  n.oddAt = n.oddId ? n.fun.range(10, 22) : Infinity;
}

export function stepSurprise(n, dt) {
  // Une chose à la fois : il laisse passer la bouteille et le traîneau.
  if (n.time > n.oddAt && !n.sleigh && !n.bottle) {
    n.oddAt = Infinity;
    n.odd = { type: n.oddId, ...SURPRISES[n.oddId].start(n) };
  }
  if (n.odd && !SURPRISES[n.odd.type].step(n, n.odd, dt)) n.odd = null;
}
