// « Le lamparo » : la pêche à la lumière. Les poissons suivent le faisceau, ou le fuient ; on les mène au-dessus du filet, et on hisse.
// Une marée dure cent secondes. Rien ne coule, ici : tout au plus, un phoque passe avant toi.
import { ISLAND_R, PORT, TAU, clamp, dist, steer, toward, wrap } from './space.js';
import { talePlan } from './epilogue.js';
import { SHOAL, fishOf, fishesOf, pointsOf } from './fishbook.js';

export const TIDE = 100; // secondes de pêche
export const NET_R = 10;
export const RISE = 0.42; // secondes entre le bouton et la prise
export const HIGH = 1.15; // le filet se vide dans la barque
export const SINK = 0.85; // et redescend
export const RELOAD = RISE + HIGH + SINK;
const MOST = 84; // poissons à la fois
const STAY = 40; // secondes avant qu'un banc s'en aille
const VISIT = 26; // au vivier, on se relaie plus vite
const BRUSQUE = 24; // vitesse du rond qui effraie les plus calmes
const STILL = 4; // en dessous, il ne bouge pas
const BORED = 1.3; // secondes sans bouger avant de lasser les plus vifs
const SEE = 1.75; // jusqu'où l'on voit la lumière, en rayons du rond
const CHARM = 1.6; // secondes de lumière avant qu'un roi daigne suivre
const GAPE = 5; // poissons qu'un phoque peut avaler
export const DAZZLE = 0.85; // secondes de lumière qu'il supporte
const HUNT = 13.5; // sa vitesse en chasse
const WARY = 6; // d'où les poissons le voient venir
const OUST = 50; // points pour l'avoir chassé
const GRADES = [1000, 2400, 4000]; // points pour une, deux et trois étoiles
const RICH = { cap: 1, glace: 1.05, feu: 1.05, ys: 0.9, bout: 1, ciel: 1, sable: 0.8, miroir: 1.1, meca: 1.1 }; // des mers se pêchent mieux que d'autres

export const lamparoPlan = ({ sea }) => ({ ...talePlan(), sea, special: 'lamparo', weather: 'veillee', sky: { swell: 0.4, spot: 0.9 }, salt: 0xf15c });
export const gradesOf = (sea) => GRADES.map((g) => Math.round((g * RICH[sea]) / 50) * 50);
export const starsOfTide = (points, sea) => gradesOf(sea).filter((g) => points >= g).length;
export const TOP_TIDES = Object.keys(RICH).length * 3;
// Plus le coup de filet est beau, mieux chaque poisson compte.
export const worth = (count) => Math.min(3, 1 + Math.max(0, count - 1) * 0.1);

const ISLE = { x: 0, y: 0, r: ISLAND_R + 1.5 };
const QUAY = { x: PORT.x, y: PORT.y, r: 7.5 };

// Ce que chacun fait quand la lumière est là. Renvoie [cap, allure], ou rien s'il suit sa route.
const WAYS = {
  suit: (n, f, b, d) => (d < b.R * SEE ? toLight(f, b, 11, 0.55) : null),
  vif(n, f, b, d) {
    if (d > b.R * SEE) return null;
    return n.still < BORED ? toLight(f, b, 15, 0.7) : [toward(b, f), 6]; // il s'ennuie : il repart
  },
  calme(n, f, b, d) {
    if (d < b.R * 2 && n.sweep > BRUSQUE) f.scare = 1.5;
    if (f.scare > 0) return [toward(b, f), 13];
    return d < b.R * SEE ? toLight(f, b, 8, 0.5) : null;
  },
  farouche: (n, f, b, d) => (d < b.R * 1.5 ? [toward(b, f), 10.5] : null),
  timide(n, f, b, d) {
    if (d > b.R * 2.3) return null;
    if (d < b.R) return [toward(b, f), 12];
    // Il fait le tour du rond, juste au bord.
    const a = toward(b, f) + 0.22 * f.turn;
    const spot = { x: b.x + Math.cos(a) * b.R * 1.22, y: b.y + Math.sin(a) * b.R * 1.22 };
    return [toward(f, spot), Math.min(9.5, 1.5 + dist(f, spot) * 2)];
  },
  saute(n, f, b, d) {
    if (f.hop > 0) return [f.h, 17];
    if (d > b.R * 2) return null;
    if (f.rest > 0) return toLight(f, b, 4.5, 0.5); // entre deux bonds, il souffle sans quitter la lumière des yeux
    Object.assign(f, { hop: 0.55, rest: 1.25 + (f.id % 5) * 0.08, h: toward(f, slot(f, b, 0.5)) });
    n.emit('cabriole', { x: f.x, y: f.y });
    return [f.h, 17];
  },
  derive: (n, f) => [f.course, 2.7],
};
// Chacun a sa place dans le rond : le banc tourne avec la lumière au lieu de s'y entasser.
const slot = (f, b, k) => ({ x: b.x + Math.cos(f.place + f.spin) * b.R * k * f.wide, y: b.y + Math.sin(f.place + f.spin) * b.R * k * f.wide });
function toLight(f, b, v, k) {
  const spot = slot(f, b, k);
  const far = dist(f, spot);
  return [toward(f, spot), Math.min(v, 1.5 + far * 1.7)];
}

export const LAMPARO = {
  steady: true, // la lampe reste où on la laisse

  setup(n) {
    const tall = n.hh > n.hw;
    n.queue = [];
    n.mods = { ...n.mods, swing: 2.6, flashMax: 1 };
    n.carrelet = { ...(tall ? { x: 0, y: Math.min(35, n.hh - 24) } : { x: Math.min(34, n.hw - 24), y: 13 }), r: NET_R, act: 'bas', t: 0 };
    n.tale = { act: 'peche', left: TIDE, best: 0, hauls: 0, end: 0 };
    n.fish = [];
    n.seals = [];
    n.basket = {}; // ce qu'on a pris : { sardine: { n, cm } }
    n.count = 0;
    n.inside = 0; // au-dessus du filet, en ce moment
    n.met = new Set(); // les espèces déjà éclairées
    n.sweep = 0; // vitesse du rond de lumière
    n.still = 0; // depuis quand il ne bouge plus
    n.was = null;
    n.flash = 1;
    n.calls = schedule(n);
    n.prowl = [27, 50, 70, 86].map((at) => at + n.rand.range(-3, 3));
    boats(n);
  },

  // Le bouton rond hisse le filet.
  press(n) {
    if (n.carrelet.act !== 'bas' || n.tale.act !== 'peche') return;
    Object.assign(n.carrelet, { act: 'monte', t: 0 });
    n.emit('hisse', { x: n.carrelet.x, y: n.carrelet.y });
  },

  step(n, dt) {
    const { tale, beam, carrelet: net } = n;
    const moved = n.was ? dist(beam, n.was) / dt : 0;
    n.was = { x: beam.x, y: beam.y };
    n.sweep += (moved - n.sweep) * Math.min(1, dt * 9);
    n.still = n.sweep > STILL ? 0 : n.still + dt;
    if (tale.act === 'peche') {
      tale.left = Math.max(0, tale.left - dt);
      while (n.calls.length && n.time >= n.calls[0].at && n.fish.length < MOST) arrive(n, n.calls.shift());
      if (n.prowl.length && n.time >= n.prowl[0]) prowl(n, n.prowl.shift());
      if (tale.left <= 0) {
        // Le jour se lève : un dernier coup de filet, s'il est en bas.
        tale.act = 'remonte';
        n.emit('maree', {});
        if (net.act === 'bas') Object.assign(net, { act: 'monte', t: 0 });
      }
    } else tale.end += dt;
    stepNet(n, net, dt);
    for (const s of n.seals) stepSeal(n, s, dt);
    n.seals = n.seals.filter((s) => s.state !== 'loin');
    for (const f of n.fish) swim(n, f, dt);
    crowdFish(n.fish, dt, 1.7);
    n.fish = n.fish.filter((f) => !f.gone);
    n.inside = netted(n).length;
    n.flash = net.act === 'bas' ? 1 : Math.min(0.99, (net.t + { monte: 0, haut: RISE, descend: RISE + HIGH }[net.act]) / RELOAD);
  },

  over: (n) => n.tale.act === 'remonte' && n.tale.end > RELOAD,
};

// --- Le filet -----------------------------------------------------------------------------

function stepNet(n, net, dt) {
  if (net.act === 'bas') return;
  net.t += dt;
  if (net.act === 'monte' && net.t >= RISE) {
    Object.assign(net, { act: 'haut', t: 0 });
    haul(n, net);
  } else if (net.act === 'haut' && net.t >= HIGH) Object.assign(net, { act: 'descend', t: 0 });
  else if (net.act === 'descend' && net.t >= SINK) {
    Object.assign(net, { act: 'bas', t: 0 });
    n.emit('plouf', { x: net.x, y: net.y });
  }
}

export const netted = (n) => n.fish.filter((f) => f.hop <= 0 && dist(f, n.carrelet) < n.carrelet.r);

function haul(n, net) {
  let caught = netted(n);
  // Un phoque pris avec le poisson en mange la moitié avant qu'on s'en aperçoive.
  const thief = n.seals.find((s) => s.state === 'chasse' && dist(s, net) < net.r);
  if (thief) {
    caught = caught.filter((f, i) => {
      if (i % 2 === 0) return true;
      f.gone = true;
      return false;
    });
    Object.assign(thief, { state: 'repu', v: 6 });
  }
  const count = caught.length;
  const mul = worth(count);
  let points = 0;
  for (const f of caught) {
    f.gone = true;
    points += pointsOf(f.sp);
    const held = (n.basket[f.sp.id] ??= { n: 0, cm: 0 });
    held.n++;
    held.cm = Math.max(held.cm, f.cm);
  }
  points = Math.round((points * mul) / 10) * 10;
  n.score += points;
  n.count += count;
  n.tale.best = Math.max(n.tale.best, count);
  if (count) n.tale.hauls++;
  n.emit('filet', { x: net.x, y: net.y, count, points, mul, thief: !!thief, list: caught.map((f) => ({ id: f.sp.id, x: f.x - net.x, y: f.y - net.y, place: f.place })) });
}

// --- Les arrivées -------------------------------------------------------------------------

// Qui vient, et quand : les bancs se relaient, le rare passe deux fois, le roi une seule, et seulement s'il est annoncé.
function schedule(n) {
  const { rand } = n;
  const all = fishesOf(n.plan.sea);
  const common = all.filter((f) => f.kind === 'banc');
  const first = common.find((f) => f.way === 'suit') ?? common[0];
  const calls = [{ at: 0.2, sp: first }];
  let bag = [];
  for (let at = 5.5; at < TIDE - 14; at += rand.range(6, 8)) {
    if (!bag.length) bag = rand.shuffle(common);
    calls.push({ at, sp: bag.pop() });
  }
  const one = (kind) => all.find((f) => f.kind === kind);
  calls.push({ at: rand.range(20, 34), sp: one('rare') }, { at: rand.range(58, 72), sp: one('rare') });
  if (n.lamparo.king) calls.push({ at: rand.range(40, 54), sp: one('roi') });
  if (rand() < (n.lamparo.junk ? 0.35 : 0.8)) calls.push({ at: rand.range(14, 60), sp: one('truc') });
  // Les soirs de pleine lune, le poisson-lune quitte le bout du monde et passe dans toutes les mers.
  if (n.lamparo.moon) calls.push({ at: rand.range(36, 46), sp: fishOf('lune') });
  return calls.sort((a, b) => a.at - b.at);
}

const GIRTH = { banc: 2.5, rare: 4, roi: 8, truc: 3 }; // vus de près, ils ne frôlent plus l'île

const many = (sp, rand) => (sp.kind === 'roi' || sp.kind === 'truc' ? 1 : sp.kind === 'rare' ? rand.int(2, 3) : SHOAL[sp.way] + rand.int(-1, 2));

// `count` et `spot` : combien ils sont, et d'où ils viennent, quand on le sait déjà.
export function arrive(n, { sp, count = many(sp, n.rand), spot }) {
  const { rand, carrelet: net } = n;
  const from = spot ?? gate(n);
  const shoal = { sp, x: from.x, y: from.y, t: n.big ? VISIT : STAY, goal: null, h: toward(from, { x: 0, y: 0 }) };
  for (let i = 0; i < count; i++) {
    const [a, r] = [rand.range(0, TAU), Math.sqrt(rand()) * (1.5 + count * 0.35) * (n.big ?? 1)];
    n.fish.push({
      id: n.nextId++, sp, shoal, x: from.x + Math.cos(a) * r, y: from.y + Math.sin(a) * r, dx: Math.cos(a) * r, dy: Math.sin(a) * r, h: shoal.h, v: 4,
      place: a, spin: 0, wide: rand.range(0.35, 1) * (n.big ?? 1), turn: rand.sign(), scare: 0, hop: 0, rest: rand.range(0, 1.2), charm: n.big ? 1 : 0, girth: n.big ? GIRTH[sp.kind] : 0, hooked: false,
      cm: Math.round(sp.cm * (0.72 + 0.28 * (rand() + rand())) * (rand() < 0.04 ? 1.35 : 1)),
      course: sp.kind === 'truc' ? toward(from, { x: net.x + rand.range(-3, 3), y: net.y + rand.range(-3, 3) }) : 0,
    });
  }
  n.emit('banc', { x: from.x, y: from.y, kind: sp.kind, id: sp.id });
}

// On arrive du large : le plus souvent par le côté opposé au filet.
function gate(n) {
  const { hw, hh, carrelet: net, rand } = n;
  for (let i = 0; i < 20; i++) {
    const p = n.edgePoint(4);
    if (dist(p, net) > Math.max(hw, hh) * 0.72) return p;
  }
  return { x: rand.sign() * (hw + 4), y: rand.range(-hh * 0.8, 0) };
}

// --- Les poissons -------------------------------------------------------------------------

// `n.lure`, s'il existe, est plus fort que la lumière : les miettes du vivier.
export function swim(n, f, dt) {
  const { beam: b, carrelet: net } = n;
  const { sp, shoal } = f;
  const d = dist(f, b);
  f.spin += dt * 0.7 * f.turn;
  f.scare = Math.max(0, f.scare - dt);
  if (f.hop > 0) f.hop = Math.max(0, f.hop - dt);
  else f.rest = Math.max(0, f.rest - dt);
  const lit = d < b.R + 0.5;
  if (lit && !n.met.has(sp.id)) {
    n.met.add(sp.id);
    n.emit('croise', { x: f.x, y: f.y, id: sp.id });
  }
  if (sp.kind === 'roi' && !n.big) f.charm = clamp(f.charm + (d < b.R * SEE ? dt / CHARM : -dt * 0.2), 0, 1);
  // On ne voit le phoque qu'au dernier moment, et pas du tout quand on a les yeux dans la lampe.
  const seal = !f.hooked && n.seals.find((s) => s.state === 'chasse' && dist(s, f) < WARY);
  const shy = sp.kind === 'roi' && f.charm < 1;
  let move = n.lure?.(f) ?? (sp.way !== 'derive' && seal ? [toward(seal, f), 10.5] : shy ? null : WAYS[sp.way](n, f, b, d));
  const was = f.hooked;
  f.hooked = !!move && !seal && sp.way !== 'derive' && f.scare <= 0;
  if (f.hooked && !was && sp.way !== 'farouche') n.emit('mord', { x: f.x, y: f.y, id: sp.id });
  if (!move) move = roam(n, f);
  // Le filet qui remonte fait place nette au-dessus de lui, trop tard.
  let [h, v] = move;
  if (f.hop <= 0 && sp.way !== 'derive') h = around(f, h);
  if (sp.kind === 'roi') v = Math.min(v, 6.5);
  f.h = f.hop > 0 ? h : steer(f.h, h, (sp.kind === 'roi' ? 2.6 : 7) * dt);
  f.v += (v - f.v) * Math.min(1, dt * (f.hop > 0 ? 14 : 4));
  f.x += Math.cos(f.h) * f.v * dt;
  f.y += Math.sin(f.h) * f.v * dt;
  if (f.hop <= 0) for (const o of [ISLE, QUAY]) {
    const gap = dist(f, o);
    const r = o.r + f.girth;
    if (gap < r) [f.x, f.y] = [o.x + ((f.x - o.x) / gap) * r, o.y + ((f.y - o.y) / gap) * r];
  }
  if (!shoal.head || shoal.head.gone) shoal.head = f;
  if (shoal.head === f) lead(n, shoal, dt);
  const out = Math.max(Math.abs(f.x) - n.hw, Math.abs(f.y) - n.hh);
  if (out > 9 || (sp.way === 'derive' && out > 5 && dist(f, net) > 50)) f.gone = true;
  else if (shoal.t > 0 && out > -2 && f.hooked) [f.x, f.y] = [clamp(f.x, -n.hw + 1, n.hw - 1), clamp(f.y, -n.hh + 1, n.hh - 1)]; // la peur ne fait pas quitter la mer
}

// La route d'un banc que rien n'appelle : d'un coin de mer à l'autre, puis le large.
function lead(n, shoal, dt) {
  const mates = n.fish.filter((f) => f.shoal === shoal && !f.gone);
  const taken = mates.filter((f) => f.hooked).length;
  shoal.t -= taken ? dt * 0.25 : dt;
  if (taken * 2 > mates.length) {
    // Le banc est à la lumière : il repartira de là.
    shoal.x = mates.reduce((s, f) => s + f.x, 0) / mates.length;
    shoal.y = mates.reduce((s, f) => s + f.y, 0) / mates.length;
    shoal.goal = null;
    return;
  }
  if (shoal.t <= 0 && !shoal.away) {
    shoal.away = true;
    const a = Math.atan2(shoal.y, shoal.x);
    shoal.goal = { x: Math.cos(a) * n.hw * 3, y: Math.sin(a) * n.hh * 3 };
  }
  if (!shoal.goal || (!shoal.away && dist(shoal, shoal.goal) < 5)) shoal.goal = { x: n.rand.range(-0.72, 0.72) * n.hw, y: n.rand.range(-0.75, 0.75) * n.hh };
  shoal.h = steer(shoal.h, around(shoal, toward(shoal, shoal.goal)), 1.4 * dt);
  const v = shoal.away ? 9 : 3.6;
  shoal.x += Math.cos(shoal.h) * v * dt;
  shoal.y += Math.sin(shoal.h) * v * dt;
}
function roam(n, f) {
  const spot = { x: f.shoal.x + f.dx, y: f.shoal.y + f.dy };
  const far = dist(f, spot);
  return far > 1.2 ? [toward(f, spot), Math.min(f.shoal.away ? 12 : 7, 2.5 + far * 0.7)] : [f.shoal.h, f.shoal.away ? 9 : 3.6];
}

// Contourne l'île et les jetées.
function around(o, h) {
  for (const rock of [ISLE, QUAY]) {
    const d = dist(o, rock);
    const r = rock.r + (o.girth ?? 0);
    if (d > r + 9) continue;
    const to = toward(o, rock);
    const off = wrap(h - to);
    const wide = Math.asin(clamp((r + 2) / Math.max(d, r + 2.01), 0, 1));
    if (Math.abs(off) < wide) h = wrap(to + (off < 0 ? -1 : 1) * wide);
  }
  return h;
}

// Deux poissons ne partagent pas la même place. `room` : l'écart qu'ils gardent.
export function crowdFish(fish, dt, room) {
  for (let i = 0; i < fish.length; i++) for (let j = i + 1; j < fish.length; j++) {
    const [a, b] = [fish[i], fish[j]];
    const dx = a.x - b.x;
    if (dx > room || dx < -room) continue;
    const dy = a.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > room || d < 1e-6 || a.hop > 0 || b.hop > 0) continue;
    const k = ((room - d) / d) * Math.min(0.5, dt * 5);
    a.x += dx * k;
    a.y += dy * k;
    b.x -= dx * k;
    b.y -= dy * k;
  }
}

// --- Le phoque ----------------------------------------------------------------------------

function prowl(n) {
  const from = gate(n);
  n.seals.push({ id: n.nextId++, x: from.x, y: from.y, h: toward(from, n.carrelet), v: 7, r: 2, state: 'chasse', ate: 0, chew: 0, heat: 0, lit: false });
  n.emit('phoque', { x: from.x, y: from.y });
}

function stepSeal(n, s, dt) {
  s.chew = Math.max(0, s.chew - dt);
  s.lit = s.state === 'chasse' && dist(s, n.beam) < n.beam.R + 1;
  if (s.state === 'chasse') {
    // Il va au plus près, avec un faible pour ce qui est déjà rassemblé.
    let prey = null;
    let best = Infinity;
    for (const f of n.fish) {
      const d = dist(f, s) * (f.hooked ? 0.6 : 1);
      if (f.hop <= 0 && f.sp.kind !== 'truc' && f.sp.kind !== 'roi' && !f.gone && d < best) [prey, best] = [f, d];
    }
    s.heat = clamp(s.heat + (s.lit ? dt : -dt * 0.5), 0, DAZZLE);
    const goal = prey ?? n.carrelet;
    s.v += ((s.chew > 0 ? 2 : s.lit ? 5 : HUNT) - s.v) * Math.min(1, dt * 3);
    s.h = steer(s.h, around(s, toward(s, goal)), 3.4 * dt);
    if (prey && dist(s, prey) < 2.3 && s.chew <= 0) {
      prey.gone = true;
      s.ate++;
      s.chew = 0.55;
      n.emit('gloup', { x: s.x, y: s.y, id: prey.sp.id });
      if (s.ate >= GAPE) s.state = 'repu';
    }
    if (s.heat >= DAZZLE) {
      s.state = 'vexe';
      n.score += OUST;
      n.emit('ouste', { x: s.x, y: s.y, points: OUST });
    }
  } else {
    s.v += ((s.state === 'vexe' ? 15 : 6) - s.v) * Math.min(1, dt * 3);
    s.h = steer(s.h, around(s, Math.atan2(s.y, s.x)), 3 * dt);
    if (Math.abs(s.x) > n.hw + 6 || Math.abs(s.y) > n.hh + 6) s.state = 'loin';
  }
  s.x += Math.cos(s.h) * s.v * dt;
  s.y += Math.sin(s.h) * s.v * dt;
}

// Deux barques tiennent le filet, chacune son bord.
function boats(n) {
  const { carrelet: net } = n;
  for (const side of [-1, 1]) {
    const post = { x: net.x + side * (net.r + 4), y: net.y };
    n.spawnShip('barque', { ...post, h: side < 0 ? 0 : Math.PI, quiet: true, with: { state: 'poste', hull: 99, wait: 0, post, entered: true } });
  }
}

// --- L'album ------------------------------------------------------------------------------

// Range la pêche dans l'album, et le record de cette mer. Renvoie ce qu'elle a de neuf.
export function logCatch(peche, sea, n) {
  const fresh = [];
  const longer = [];
  for (const [id, { n: count, cm }] of Object.entries(n.basket)) {
    const page = peche.book[id];
    if (!page) fresh.push(id);
    else if (cm > page.cm) longer.push(id);
    peche.book[id] = { n: (page?.n ?? 0) + count, cm: Math.max(page?.cm ?? 0, cm) };
  }
  const old = peche.best[sea];
  const record = !!old && n.score > old.points;
  peche.best[sea] = { points: Math.max(old?.points ?? 0, n.score), haul: Math.max(old?.haul ?? 0, n.tale.best) };
  return { fresh, longer, record };
}
export const starsOfFishing = (peche) => Object.entries(peche.best).reduce((sum, [sea, { points }]) => sum + starsOfTide(points, sea), 0);
