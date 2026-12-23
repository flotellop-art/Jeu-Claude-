// « La nuit du retour » : le dernier soir de l'histoire, une fois les cinq maîtres vaincus. On n'y perd rien.
// La lumière ramène les navires perdus et réchauffe les monstres. À minuit la lampe s'éteint, et ce sont eux qui éclairent.
import { ISLAND_R, PORT, TAU, clamp, dist, steer, toward } from './space.js';
import { SEAS, TALE_SEAS, gates } from './seas.js';

export const taleEarned = (seas) => TALE_SEAS.every((id) => seas[id].won > 0);
export const taleOpen = (seas) => gates.open || taleEarned(seas);

export const BERTH_R = 7; // rayon du cercle où un maître vient se coucher
export const TOLL = 6.5; // secondes entre le premier coup de minuit et la panne
const TOUCH = 0.22; // secondes à garder la main sur un ami pour l'allumer
const ISLE = { x: 0, y: 0, r: ISLAND_R };

export const TALE = {
  name: 'La nuit du retour',
  text: '24 décembre, au Cap. La tour noire est tombée, et les navires perdus cherchent le port. Cette nuit, rien ne peut couler.',
  leviathan: ['Le Léviathan n’est pas en colère : il a froid. Mène-le jusqu’au cercle, il suit la lumière.', 'Depuis l’équateur, il suivait un fanal. Il dort.'],
  baleine: ['Une ombre passe. La Baleine blanche ne remonte que si on l’éclaire.', 'Trois siècles de harpons. Demain, on les lui retirera.'],
  tortue: ['La Tortue-volcan cherche où dormir. Montre-lui.', 'Elle s’était réveillée dans une maison vide. Elle ne l’est plus.'],
  ermitage: ['Des cloches sonnent sous l’eau. L’Ermite rapporte la cathédrale.', 'Il la pose sans bruit, ou presque. Elle sonne minuit.'],
  voilier: 'La Belle-Angèle. La soupe est encore chaude.',
  thonier: 'Le Fulmar. Son vieux pilote demande en quelle année on est.',
  jonque: 'Une jonque de l’archipel. Un pirate rapporte la lampe qu’il avait volée.',
  barque: 'La dernière barque d’Ys. À bord, une cloche et un dé à coudre.',
  panne: 'La lampe s’éteint.',
  large: 'Au large, un navire passe les récifs. Il ne voit plus rien.',
  main: 'Cette fois, d’autres veillent. Touche-les : chacun a gardé un peu de ta lumière.',
  route: 'Dix minutes. Cette fois, il voit le port.',
  corbin: 'Corbin rentre au Cap la veille de Noël. Avec cent douze ans de retard.',
  letter: ['Le Cap, 25 décembre', 'Corbin a poussé la porte comme s’il revenait du marché. Le chat a repris son fauteuil. Sur le quai, un vieil homme comptait les navires. Il s’est arrêté au nôtre.', 'La lampe s’est éteinte dix minutes, cette nuit aussi. Tu n’y es pour rien, et moi non plus. Il fallait seulement du monde autour.', 'J’ai remis la clé sous la troisième marche. Laisse la lampe allumée. Il y en a toujours un qui rentre.', 'Élise'],
};

// Ce qui arrive, dans l'ordre. Un maître vient de loin : [écran debout, écran couché]. `most` : combien d'autres peuvent encore être en mer à ce moment-là.
const ARRIVALS = [
  { ship: 'voilier', deg: -58, most: 0 }, { ship: 'thonier', deg: 172, most: 1 }, { friend: 'leviathan', deg: [62, 25], most: 0 },
  { ship: 'jonque', deg: -100, most: 0 }, { friend: 'baleine', deg: [112, -35], most: 1 }, { friend: 'tortue', deg: [-20, 12], most: 1 },
  { ship: 'barque', deg: -80, most: 1 }, { friend: 'ermitage', deg: [-48, -50], most: 0 },
];

// La route de Corbin, du large au port, et les places de ceux qui l'éclairent. Tenu debout, il vient du nord ; couché, de l'ouest.
const TALL = {
  route: [[0.5, -1.1], [0.32, -0.78], [-0.1, -0.52], [-0.47, -0.25], [-0.53, 0.05], [-0.36, 0.3], [-0.05, 0.38]],
  berths: { leviathan: [-0.3, -0.76], baleine: [0.34, -0.37], tortue: [-0.78, -0.13], ermitage: [-0.66, 0.46] },
  posts: { voilier: [0.7, -0.88], thonier: [-0.5, -0.47], jonque: [-0.84, 0.17], barque: [0.22, 0.46] },
};
const WIDE = {
  route: [[-1.1, -0.34], [-0.8, -0.3], [-0.52, 0.06], [-0.34, 0.4], [-0.15, 0.64], [-0.02, 0.68]],
  berths: { leviathan: [-0.74, -0.7], baleine: [-0.76, 0.42], tortue: [-0.36, -0.42], ermitage: [-0.36, 0.8] },
  posts: { voilier: [-0.92, -0.02], thonier: [-0.52, -0.2], jonque: [-0.53, 0.52], barque: [0.14, 0.74] },
};
const FRIENDS = { leviathan: { v: 9.5, turn: 1.7 }, baleine: { v: 7.5, turn: 1.3 }, tortue: { v: 7, turn: 1.1 }, ermitage: { v: 7.5, turn: 1.6 } };

export const talePlan = () => ({
  sea: 'cap', night: 7, weather: 'retour', special: 'retour', sky: { swell: 0.5, snow: 0.45, clear: true, spot: 1.1 }, salt: 0x2412,
  stars: false, tide: false, ships: 0, gap: 1, cap: 9, types: { barque: 1 }, foes: {}, reefs: 0, ice: 0, pools: 0, gates: 0, bombs: 0, roofs: 0, bells: 0,
});

// Une courbe douce par les points donnés, découpée en pas d'une unité environ.
function smoothPath(pts) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const n = Math.max(1, Math.round(dist(b, c)));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const at = (p) => 0.5 * (2 * b[p] + (c[p] - a[p]) * t + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t * t + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t * t * t);
      out.push({ x: at('x'), y: at('y') });
    }
  }
  return [...out, pts.at(-1)];
}

// Le Léviathan se couche en rond : un tour complet, puis la tête au milieu. `k` va de 0 à 1.
export function coilAt(c, k) {
  const a = c.h + k * TAU * 1.32;
  const r = k < 0.72 ? 6.6 : 6.6 - 5.2 * ((k - 0.72) / 0.28) ** 1.4;
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}

// Ceux qui ont une longue queue se souviennent de leur route : [écart entre deux points, nombre de points].
const TRAILS = { leviathan: [0.9, 62], ver: [0.5, 90] };

// Un maître endormi, prêt à dessiner : pour l'accueil, où il garde l'île.
export function asleep(type, x, y, h) {
  const m = { id: `dort-${type}`, type, x, y, h, state: 'dort', warm: 1, sleep: 1, v: 0, lit: false, glow: false };
  if (TRAILS[type]) rollUp(m, { x, y, h });
  return m;
}
function rollUp(m, berth) {
  const [gap, most] = TRAILS[m.type];
  m.trail = [coilAt(berth, 1)];
  for (let k = 1; k >= 0 && m.trail.length < most; k -= 0.002) {
    const p = coilAt(berth, k);
    if (dist(p, m.trail.at(-1)) >= gap) m.trail.push(p);
  }
  Object.assign(m, m.trail[0]);
  m.h = toward(m.trail[1], m.trail[0]);
}

// Qui dort où, vu de l'accueil : [u, v, cap, taille]. `u` va vers la droite de l'image, `v` vers la caméra (tournée de 0,42 radian).
const NAPS = {
  leviathan: [5.6, 21, 0.4, 0.42], baleine: [6.4, 23.5, 2.5, 0.42], tortue: [5.8, 21, 2.4, 0.42], ermitage: [7.2, 20, 2.2, 0.36],
  nuee: [6.2, 21, 1.6, 0.4], ver: [5.8, 21, 1.2, 0.42], narcisse: [6, 21, 1.6, 0.42], minuit: [7, 19, 1.6, 0.36],
};
const ALL = {
  leviathan: [7, 17, 0.4, 0.55], baleine: [-7.5, 15, 0.5, 0.65], tortue: [17, -40, 2.6, 1], ermitage: [-17, -34, 0.9, 1],
  nuee: [-9.5, -70, 1.6, 1.2], ver: [5, 27, 1.2, 0.36], narcisse: [-3.6, 30, 1.6, 0.36], minuit: [11, -66, 1.6, 1.2],
};
// En largeur, l'île est à droite : ils ont toute la mer à gauche.
const WIDE_NAPS = {
  leviathan: [-17, 10, 0.4, 0.6], baleine: [-17, 10, 0.4, 0.6], tortue: [-17, 10, 0.6, 0.6], ermitage: [-18, 8, 0.7, 0.5],
  nuee: [-17, 8, 1.4, 0.6], ver: [-17, 10, 1.2, 0.6], narcisse: [-17, 9, 1.4, 0.7], minuit: [-18, 7, 1.4, 0.55],
};
const WIDE_ALL = {
  leviathan: [-33, -4, 0.4, 0.9], baleine: [-19, 9, 0.4, 0.8], tortue: [17, -40, 2.6, 1], ermitage: [-17, -34, 0.9, 1],
  nuee: [-62, -30, 1.4, 1.2], ver: [-8.5, -24, 1.2, 0.7], narcisse: [-34, 14, 1.4, 0.8], minuit: [-44, -34, 1.4, 1.1],
};
// Les quatre premiers sont apprivoisés dès la nuit du retour, les quatre derniers après la photo de famille (`kin`).
const FIRST = ['leviathan', 'baleine', 'tortue', 'ermitage'];
export function napping(sea, wide = false, kin = false) {
  const spots = sea === 'tous' ? (wide ? WIDE_ALL : ALL) : wide ? WIDE_NAPS : NAPS;
  const types = (sea === 'tous' ? Object.keys(ALL) : [SEAS[sea].boss]).filter((type) => NAPS[type] && (kin || FIRST.includes(type)));
  const [c, s] = [Math.cos(0.42), Math.sin(0.42)];
  return types.map((type) => {
    const [u, v, h, size] = spots[type];
    return { ...asleep(type, u * c + v * s, v * c - u * s, h - 0.42), size };
  });
}

export const RETOUR = {
  setup(n) {
    const tall = n.hh >= n.hw;
    const { route, berths, posts } = tall ? TALL : WIDE;
    const at = ([x, y]) => ({ x: x * n.hw, y: y * n.hh });
    n.queue = [];
    n.friends = [];
    n.path = smoothPath([...route.map(at), { ...PORT }]);
    // Rangés dans l'ordre où Corbin les croise.
    n.vigil = Object.keys({ ...berths, ...posts }).map((who) => {
      const friend = !!berths[who];
      const spot = at(berths[who] ?? posts[who]);
      // Le navire de Corbin avance jusqu'au point de sa route le plus proche du dernier feu allumé.
      const reach = n.path.reduce((best, p, i) => (dist(p, spot) < dist(n.path[best], spot) ? i : best), 0);
      return { who, friend, ...spot, h: Math.atan2(PORT.y - spot.y, -spot.x), reach, lit: false, held: 0 };
    }).sort((a, b) => a.reach - b.reach);
    n.tale = { act: 'retour', next: 0, wait: 1.2, t: 0, home: 0, asleep: 0, lit: 0, along: 0, corbin: null };
    n.out = 0; // 1 quand la lampe est éteinte
  },

  step(n, dt) {
    const { tale } = n;
    tale.t += dt;
    for (const m of n.friends) stepFriend(n, m, dt);
    ACTS[tale.act](n, tale, dt);
    n.out += ((tale.act === 'noir' ? 1 : 0) - n.out) * Math.min(1, dt * (tale.act === 'noir' ? 5 : 1.4));
  },

  // Les navires laissent passer les dormeurs, sans se faire mal.
  shift(n, s, dt) {
    for (const m of n.friends) {
      const d = dist(s, m);
      const need = m.r + s.r + 1.5;
      if (d >= need || d === 0) continue;
      s.x += ((s.x - m.x) / d) * (need - d) * 0.2;
      s.y += ((s.y - m.y) / d) * (need - d) * 0.2;
    }
    s.green = Math.max(0, (s.green ?? 0) - (s.lit ? dt * 1.2 : 0));
  },

  docked(n, s) {
    const { tale } = n;
    if (s.type === 'corbin') {
      Object.assign(tale, { act: 'fin', t: 0 });
      n.emit('conte', { key: 'corbin' });
      return;
    }
    tale.home++;
    n.emit('conte', { key: s.type });
  },

  // Rien d'autre que la fin de l'histoire ne termine cette nuit.
  over: (n) => n.tale.act === 'fin' && n.tale.t > 5.5,
};

const ACTS = {
  retour(n, tale, dt) {
    const busy = n.ships.filter((s) => s.state === 'sail').length + n.friends.filter((m) => m.state !== 'dort').length;
    const next = ARRIVALS[tale.next];
    if (!next) {
      if (busy === 0) {
        Object.assign(tale, { act: 'minuit', t: 0 });
        n.emit('minuit');
      }
      return;
    }
    if (busy > next.most) return void (tale.wait = Math.max(tale.wait, 1.6));
    if ((tale.wait -= dt) > 0) return;
    tale.next++;
    tale.wait = 5;
    const from = edge(n, next.deg[n.hh >= n.hw ? 0 : 1] ?? next.deg);
    if (next.friend) return addFriend(n, next.friend, from);
    n.spawnShip(next.ship, { ...from, h: toward(from, { x: from.x * 0.2, y: -from.y * 0.15 }), with: { hull: 99, green: 1 } });
  },

  minuit(n, tale) {
    if (tale.t < TOLL) return;
    Object.assign(tale, { act: 'noir', t: 0 });
    n.emit('panne');
    n.emit('conte', { key: 'panne' });
    // Les navires rentrés ressortent, chacun vers sa place.
    n.vigil.filter((f) => !f.friend).forEach((f, i) => {
      f.ship = n.spawnShip(f.who, { x: PORT.x, y: PORT.y + 1, h: Math.PI / 2, quiet: true, with: { state: 'poste', hull: 99, dark: 1, wait: 1 + i * 1.1, post: f, entered: true } });
    });
    const [a, b] = n.path;
    tale.corbin = n.spawnShip('corbin', { ...a, h: toward(a, b), with: { state: 'poste', hull: 99, green: 1, entered: true } });
  },

  noir(n, tale, dt) {
    for (const [key, at] of [['large', 3.6], ['main', 8.2]]) if (tale.t >= at && tale.t - dt < at) n.emit('conte', { key });
    const hand = n.beam;
    for (const f of n.vigil) {
      const it = f.friend ? n.friends.find((m) => m.type === f.who) : f.ship;
      f.ready ||= f.friend ? tale.t > 2 : dist(it, f) < 2.5;
      if (f.lit || !f.ready) continue;
      f.held = hand.held && dist(hand, it) < (f.friend ? 9 : 6.5) ? f.held + dt : 0;
      if (f.held < TOUCH) continue;
      f.lit = true;
      it.glow = true;
      it.dark = 0;
      tale.lit++;
      n.emit('veilleur', { x: it.x, y: it.y, who: f.who, lit: tale.lit, of: n.vigil.length });
      if (tale.lit === n.vigil.length) n.emit('conte', { key: 'route' });
    }
    sail(n, tale, dt);
  },

  fin() {},
};

// Le navire de Corbin avance tant que le feu suivant est allumé.
function sail(n, tale, dt) {
  const s = tale.corbin;
  const dark = n.vigil.findIndex((f) => !f.lit);
  // Il se montre d'abord au bord de la mer, puis attend.
  const goal = dark < 0 ? n.path.length - 1 : dark === 0 ? 9 : Math.max(9, n.vigil[dark - 1].reach);
  const v = clamp((goal - tale.along) * 0.8, 0, dark < 0 ? 11 : 8);
  s.v += (v - s.v) * Math.min(1, dt * 2);
  tale.along = Math.min(n.path.length - 1, tale.along + s.v * dt);
  const i = Math.min(n.path.length - 2, Math.floor(tale.along));
  const [a, b] = [n.path[i], n.path[i + 1]];
  const k = tale.along - i;
  [s.x, s.y] = [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
  s.h = steer(s.h, toward(a, b), 1.4 * dt);
  s.green = 1 - 0.85 * (tale.along / n.path.length);
  if (dark < 0 && tale.along >= n.path.length - 3) n.dock(s);
}

// Un navire rentré gagne sa place le long de la route.
export function stepPost(n, s, dt) {
  if (s.type === 'corbin') return;
  if ((s.wait -= dt) > 0) return;
  const d = dist(s, s.post);
  const calm = clamp(d / 6, 0, 1);
  if (d > 0.6) s.h = steer(s.h, n.safeHeading(s, toward(s, s.post), Math.min(d, 14), [ISLE, ...n.friends.map((m) => ({ x: m.x, y: m.y, r: 6 }))]), 2.2 * dt);
  s.v += (11 * calm - s.v) * Math.min(1, dt * 3);
  if (d < 0.6) s.v = 0;
  s.x += Math.cos(s.h) * s.v * dt;
  s.y += Math.sin(s.h) * s.v * dt;
}

// Le point du large d'où l'on vient quand on arrive de ce côté.
export function edge(n, deg) {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const r = Math.min((n.hw + 8) / Math.max(1e-6, Math.abs(c)), (n.hh + 8) / Math.max(1e-6, Math.abs(s)));
  return { x: c * r, y: s * r };
}

function addFriend(n, type, from) {
  const berth = n.vigil.find((f) => f.who === type);
  n.friends.push({ id: n.nextId++, type, ...from, h: toward(from, { x: 0, y: 0 }), v: 5, r: 5, berth, state: 'vient', warm: 0, sleep: 0, t: 0, lit: false, glow: false, trail: [] });
  n.emit('ami', { ...from, who: type });
  n.emit('conte', { key: type, i: 0 });
}

// Un maître qui a froid : il tourne en rond tant qu'on l'oublie, et suit la lumière dès qu'elle le touche.
function stepFriend(n, m, dt) {
  const { berth } = m;
  const spec = FRIENDS[m.type];
  m.t += dt;
  if (m.state === 'dort') return;
  if (m.state === 'couche') return settle(n, m, dt);
  const b = n.lightOn(m, 3);
  m.lit = !!b;
  if (m.lit) m.warm = Math.min(1, m.warm + dt / 5);
  const inside = Math.abs(m.x) < n.hw - 8 && Math.abs(m.y) < n.hh - 8;
  if (m.state === 'vient' && inside) m.state = 'attend';
  let want = m.h + 0.5;
  let v = 1.8;
  if (m.lit && dist(m, b) > 1.5) [want, v] = [toward(m, b), spec.v * (0.75 + 0.25 * m.warm)];
  else if (m.lit) [want, v] = [m.h, 1.5];
  else if (!inside) [want, v] = [toward(m, { x: 0, y: 0 }), 4.5];
  // Près du cercle, il a compris : il y va tout seul.
  if (inside && dist(m, berth) < BERTH_R + 3) [want, v] = [toward(m, berth), spec.v * 0.7];
  const others = n.friends.filter((o) => o !== m && o.state === 'dort').map((o) => ({ x: o.berth.x, y: o.berth.y, r: 6.5 }));
  m.h = steer(m.h, n.safeHeading(m, want, 9, [ISLE, ...others]), spec.turn * dt);
  m.v += (v - m.v) * Math.min(1, dt * 2.5);
  advance(m, dt);
  const d = Math.hypot(m.x, m.y);
  const near = ISLAND_R + m.r + 1;
  if (d < near) [m.x, m.y] = [(m.x / d) * near, (m.y / d) * near];
  if (dist(m, berth) > (m.type === 'leviathan' ? BERTH_R : 3.5)) return;
  m.state = 'couche';
  m.t = 0;
  m.lit = false;
  if (m.type === 'leviathan') berth.h = toward(berth, m);
  n.emit('couche', { x: berth.x, y: berth.y, who: m.type });
}

export function advance(m, dt) {
  m.x += Math.cos(m.h) * m.v * dt;
  m.y += Math.sin(m.h) * m.v * dt;
  mark(m);
}
function mark(m) {
  if (!TRAILS[m.type]) return;
  const [gap, most] = TRAILS[m.type];
  const last = m.trail[0];
  if (last && dist(last, m) < gap) return;
  m.trail.unshift({ x: m.x, y: m.y });
  m.trail.length = Math.min(m.trail.length, most);
}

// Il prend sa place : ceux qui ont une longue queue s'enroulent, les autres se posent. Renvoie l'avancement, de 0 à 1.
export function curl(m, dt) {
  const { berth } = m;
  const long = !!TRAILS[m.type];
  const k = Math.min(1, m.t / (long ? 7 : 2.6));
  if (long) {
    const to = coilAt(berth, k);
    const pull = Math.min(1, m.t * 1.5) ** 2;
    const from = { x: m.x, y: m.y };
    m.x += (to.x - m.x) * pull;
    m.y += (to.y - m.y) * pull;
    if (dist(from, m) > 0.01) m.h = steer(m.h, toward(from, m), 6 * dt);
    mark(m);
  } else {
    m.x += (berth.x - m.x) * Math.min(1, dt * 1.6);
    m.y += (berth.y - m.y) * Math.min(1, dt * 1.6);
    m.h = steer(m.h, berth.h, 0.9 * dt);
  }
  return k;
}

function settle(n, m, dt) {
  const k = curl(m, dt);
  m.warm = Math.min(1, m.warm + dt);
  m.sleep = clamp((k - 0.5) * 2, 0, 1);
  if (k < 1) return;
  m.state = 'dort';
  m.v = 0;
  m.sleep = 1;
  n.tale.asleep++;
  n.emit('dodo', { x: m.x, y: m.y, who: m.type });
  n.emit('conte', { key: m.type, i: 1 });
}
