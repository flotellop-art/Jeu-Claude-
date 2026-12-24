// L'atelier des mers : une mer dessinée à la main, gardée comme un plan, jouée comme une épreuve d'une nuit.
// Un plan ne connaît pas l'écran. Chaque objet y est noté par son angle autour de l'île et par la part du chemin
// entre l'île et le bord : la même mer se joue debout, couchée ou sur un autre appareil.
import { SEAS, SEA_IDS, WEATHER } from './seas.js';
import { ISLAND_R, clamp, dist } from './space.js';
import { addBell, addRoof } from './tides.js';
import { addVent } from './sky.js';
import { MIRE_R, addMire } from './dunes.js';
import { addFault } from './mirror.js';
import { addGear } from './gears.js';
import { TURNS } from './turns.js';
import { DUELS, edgeAt } from './trials.js';
import { TOWER_Y, fireSpots } from './bosses.js';

const RAD = Math.PI / 180;
const POOL = 9; // un tourbillon
const NEAR = 17; // au plus près de l'île
export const LIVES = 3;
export const PLANS_MOST = 12; // mers gardées

// Ce qu'on peut poser. `most` : combien au plus ; `sizes` : ses tailles ; `seas` : où il existe.
export const PIECES = {
  recif: { name: 'Récif', most: 24, sizes: [2.5, 3.4, 4.4] },
  balise: { name: 'Récif balisé', most: 8, sizes: [2.5, 3.4, 4.4] },
  iceberg: { name: 'Iceberg', most: 8, sizes: [2.8, 3.6, 4.5], seas: ['cap', 'glace', 'feu', 'ys', 'bout'] },
  tourbillon: { name: 'Tourbillon', most: 3, sizes: [POOL], seas: ['cap', 'glace', 'feu', 'ys', 'bout'] },
  porte: { name: 'Porte d’étoiles', most: 4, sizes: [4] },
  toit: { name: 'Toit d’Ys', most: 14, sizes: [3.2, 3.9, 4.6], seas: ['ys'] },
  cloche: { name: 'Cloche', most: 3, sizes: [2.5], seas: ['ys'] },
  colonne: { name: 'Colonne d’air', most: 4, sizes: [4], seas: ['ciel'] },
  mire: { name: 'Sables mouvants', most: 5, sizes: [MIRE_R], seas: ['sable'] },
  felure: { name: 'Fêlure', most: 5, sizes: [3], seas: ['miroir'] }, // le verre s'y rouvre toujours
  arrivee: { name: 'Arrivée', most: 8, sizes: [3], edge: true }, // d'où viennent les navires
};
export const KINDS = Object.keys(PIECES);
// Dans la Mer de nuages, un récif est un pic ; dans la Mer de sable, un rocher ; dans la Mer miroir, un cristal ; dans la Mer mécanique, un pignon.
const LOCAL = { ciel: { recif: 'Pic', balise: 'Pic balisé' }, sable: { recif: 'Rocher', balise: 'Rocher balisé' }, miroir: { recif: 'Cristal', balise: 'Cristal balisé' }, meca: { recif: 'Pignon', balise: 'Pignon balisé' } };
export const nameOf = (kind, sea) => LOCAL[sea]?.[kind] ?? PIECES[kind].name;
export const piecesFor = (sea) => KINDS.filter((k) => PIECES[k].seas?.includes(sea) ?? true);

// Les monstres qu'on peut inviter dans une mer : ceux qui y vivent, plus les voyageurs.
const ROAMERS = ['ombre', 'feu', 'kraken', 'phalene', 'pie', 'pirate', 'meduse', 'fantome'];
export function foesFor(sea) {
  const { nights, extra, always, air, dry } = SEAS[sea];
  const own = [always, ...nights.flatMap((n) => Object.keys(n.foes)), ...extra];
  return [...new Set([...own, ...(air ? ['pie'] : dry ? ['ombre', 'pie', 'fantome'] : ROAMERS)])];
}
export const FOE_MOST = 6;
export const skiesFor = (sea) => ['calme', ...SEAS[sea].weather, SEAS[sea].bossWeather].filter((id, i, all) => all.indexOf(id) === i);

export const SHIPS_MOST = 20;
export const PACES = [
  { name: 'Tranquille', gap: 8, cap: 2 },
  { name: 'Soutenu', gap: 6, cap: 4 },
  { name: 'Pressé', gap: 4.2, cap: 6 },
];
export const FLEETS = [{ name: 'Petits', night: 1 }, { name: 'De tout', night: 4 }, { name: 'Gros', night: 5, big: 3 }];

const FIRST = ['La passe', 'La baie', 'Le détroit', 'L’anse', 'Le raz', 'Le chenal', 'La rade', 'La pointe'];
const LAST = ['aux Loups', 'du Pendu', 'des Trois Sœurs', 'aux Mouettes', 'du Vieux Paulin', 'sans Retour', 'des Marmites', 'aux Sardines', 'de la Bosse', 'du Dimanche', 'des Soupirs', 'aux Fantômes'];
const pick = (list, rand = Math.random) => list[Math.floor(rand() * list.length)];
export const NAME_LONG = 26;
const newName = (rand) => `${pick(FIRST, rand)} ${pick(LAST, rand)}`;

export function blankPlan(sea = 'cap', rand = Math.random) {
  return { name: newName(rand), sea, sky: 'calme', then: '', ships: 8, pace: 0, fleet: 0, foes: {}, boss: false, seed: 1 + Math.floor(rand() * 99998), pieces: [] };
}

// --- Du plan à la mer ----------------------------------------------------------

export const LANE = { w: 7, end: 31 }; // le chenal du port, qui reste libre
const SHORE = ISLAND_R + 3;

// Sur une direction, d'où à où un objet de rayon `r` peut se poser : au-delà de l'île et du chenal, en deçà du bord.
function span(size, deg, r) {
  const [c, s] = [Math.abs(Math.cos(deg * RAD)), Math.sin(deg * RAD)];
  const lane = s > 0 ? Math.min((LANE.w + r) / Math.max(c, 1e-6), (LANE.end + r) / s) : 0;
  const edge = edgeAt(size, deg, -4);
  return [Math.max(NEAR, SHORE + r, lane) + 0.1, Math.hypot(edge.x, edge.y)];
}

// Où tombe un objet, dans une mer de demi-dimensions `hw` et `hh`.
export function spotOf(piece, size) {
  const [kind, deg, part] = piece;
  if (PIECES[kind].edge) return edgeAt(size, deg, -3);
  const [from, to] = span(size, deg, sizeOf(piece));
  const d = from + ((to - from) * part) / 100;
  return { x: Math.cos(deg * RAD) * d, y: Math.sin(deg * RAD) * d };
}

// L'inverse : un point de la mer devient un angle, au demi-degré près, et une part, au centième.
export function noteOf(kind, x, y, size, r = PIECES[kind].sizes[0]) {
  const deg = Math.round(((Math.atan2(y, x) / RAD + 360) % 360) * 2) / 2 % 360;
  if (PIECES[kind].edge) return [deg, 100];
  const [from, to] = span(size, deg, r);
  return [deg, clamp(Math.round(((Math.hypot(x, y) - from) / (to - from)) * 100), 0, 100)];
}

export const sizeOf = ([kind, , , size = 0]) => PIECES[kind].sizes[clamp(size, 0, PIECES[kind].sizes.length - 1)];

// Au Bout du monde, le Phare noir et ses brasiers gardent leur place.
export const reserved = ({ sea, boss }, { hw, hh }) => (boss && sea === 'bout' ? [{ x: 0, y: TOWER_Y - hh, r: 15 }, ...fireSpots(hw, hh).map((f) => ({ ...f, r: 7 }))] : []);

// Le port et son chenal restent libres, l'île aussi.
export function allowed(kind, p, r, taken = []) {
  if (PIECES[kind].edge) return true;
  if (Math.hypot(p.x, p.y) < SHORE + r) return false;
  if (taken.some((o) => dist(o, p) < o.r + r)) return false;
  return !(p.y > 0 && p.y < LANE.end + r && Math.abs(p.x) < LANE.w + r);
}

function place(n, plan) {
  let pair = 0;
  const taken = reserved(plan, n);
  for (const piece of plan.pieces) {
    const [kind] = piece;
    const p = spotOf(piece, n);
    const r = sizeOf(piece);
    if (PIECES[kind].edge || !allowed(kind, p, r, taken)) continue;
    if (kind === 'recif' || kind === 'balise') (n.wheels.length ? addGear(n, p, r) : n.addReef(p.x, p.y, r)).buoy = kind === 'balise';
    else if (kind === 'toit') addRoof(n, p.x, p.y, r);
    else if (kind === 'iceberg') n.addIce(p, r, n.rand.range(0, Math.PI * 2));
    else if (kind === 'tourbillon') n.pools.push({ id: n.nextId++, ...p, r, spin: n.rand.sign() });
    else if (kind === 'cloche') addBell(n, p);
    else if (kind === 'colonne') addVent(n, p);
    else if (kind === 'mire') addMire(n, p, r);
    else if (kind === 'felure') addFault(n, p);
    else if (kind === 'porte') n.gates.push({ ...p, pair: pair++ >> 1 });
  }
  if (n.gates.length % 2) n.gates.pop(); // une porte seule ne mène nulle part
  n.ice = n.ice.filter((o) => plan.pieces.every((q) => q[0] === 'iceberg' || PIECES[q[0]].edge || dist(spotOf(q, n), o) > sizeOf(q) + o.r + 2));
  // Débâcle et marée basse ajoutent leurs obstacles, là où il reste de la place.
  const { ice = 0, reefs = 0 } = n.plan.sky;
  if (ice) n.makeIce(n.ice.length + ice);
  if (reefs) n.makeReefs(n.reefs.length + reefs);
}

// Ce qui manque à un plan pour qu'on puisse le gagner.
export function lack({ sea, boss, pieces }) {
  const rocks = pieces.filter(([kind]) => kind === 'recif' || kind === 'balise').length;
  if (boss && sea === 'cap' && rocks < 3) return 'Le Léviathan ne s’assomme que contre un récif : poses-en au moins trois.';
  if (pieces.filter(([kind]) => kind === 'porte').length % 2) return 'Une porte d’étoiles seule ne mène nulle part : poses-en une autre.';
  return '';
}

// Les navires arrivent par les endroits marqués, sinon de partout.
function route(n, plan) {
  const doors = plan.pieces.filter(([kind]) => kind === 'arrivee').map(([, deg]) => deg);
  if (!doors.length) return n.queue;
  const order = [];
  while (order.length < n.queue.length) order.push(...n.rand.shuffle(doors));
  return n.queue.map((q, i) => ({ ...q, deg: order[i] }));
}

// Le plan, au format d'une épreuve : `Night` ne fait pas la différence.
export function trialFrom(plan) {
  const { nights, boss, endless } = SEAS[plan.sea];
  const pace = PACES[plan.pace];
  const fleet = FLEETS[plan.fleet];
  const types = { ...(nights[fleet.night - 1]?.types ?? endless.types) };
  if (fleet.big) for (const k of ['cargo', 'paquebot', 'briseglace', 'jonque', 'thonier', 'dirigeable', 'palace', 'roulotte', 'serail', 'catamaran', 'opera', 'tortillard', 'boite']) if (types[k]) types[k] *= fleet.big;
  const sky = WEATHER[plan.sky];
  const more = sky.foes ?? 1;
  const foes = Object.fromEntries(Object.entries(plan.foes).map(([k, v]) => [k, Math.ceil(v * more)]));
  const gear = plan.boss ? DUELS[plan.sea].owned : [];
  return {
    id: 'plan', drawn: true, name: plan.name, sea: plan.sea, seed: plan.seed, keeper: 'rosalie', owned: gear, lives: LIVES, by: 'lanternes', duel: plan.boss, limit: 420,
    text: plan.boss ? 'Le maître de cette mer t’y attend.' : 'Ramène tous les navires au port.',
    plan: {
      weather: plan.sky, sky, ships: plan.boss ? 99 : plan.ships, gap: pace.gap, cap: Math.min(pace.cap, plan.boss ? 3 : 9), types, foes, boss: plan.boss ? boss : false,
      turn: plan.boss ? null : plan.then, ice: plan.boss ? nights[6].ice ?? 0 : 0, bombs: sky.bombs ? 8 * sky.bombs : 0, tide: !!SEAS[plan.sea].tide,
      pairs: SEAS[plan.sea].glass ? 0.4 : 0, cracks: sky.cracks ? 12 * sky.cracks : 0,
    },
    place: (n) => place(n, plan),
    fleet: (n) => route(n, plan),
  };
}

// --- Lire un plan venu d'ailleurs --------------------------------------------------

const whole = (v, lo, hi, other = lo) => (Number.isFinite(v) ? clamp(Math.round(v), lo, hi) : other);

// Un nom vient du clavier ou d'un code : ni balise ni guillemet droit.
export const cleanName = (s) => String(s).replace(/[<>&"`\\]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, NAME_LONG);

// Rend un plan sain, quoi qu'on lui donne, ou null si ce n'en est pas un.
export function readPlan(raw) {
  if (!raw || !SEA_IDS.includes(raw.sea) || !Array.isArray(raw.pieces)) return null;
  const { sea } = raw;
  const kinds = piecesFor(sea);
  const count = {};
  const pieces = [];
  for (const p of raw.pieces) {
    if (!Array.isArray(p) || !kinds.includes(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
    count[p[0]] = (count[p[0]] ?? 0) + 1;
    if (count[p[0]] > PIECES[p[0]].most) continue;
    pieces.push([p[0], (((Math.round(p[1] * 2) / 2) % 360) + 360) % 360, whole(p[2], 0, 100), whole(p[3], 0, PIECES[p[0]].sizes.length - 1)]);
  }
  const foes = {};
  for (const id of foesFor(sea)) {
    const n = whole(raw.foes?.[id], 0, FOE_MOST, 0);
    if (n) foes[id] = n;
  }
  const name = typeof raw.name === 'string' ? cleanName(raw.name).trim() : '';
  const plan = {
    name: name || newName(), sea, sky: skiesFor(sea).includes(raw.sky) ? raw.sky : 'calme', ships: whole(raw.ships, 3, SHIPS_MOST, 8),
    pace: whole(raw.pace, 0, PACES.length - 1), fleet: whole(raw.fleet, 0, FLEETS.length - 1), foes, boss: !!raw.boss, seed: whole(raw.seed, 1, 99999, 7), pieces,
  };
  plan.then = TURNS[sea].includes(raw.then) && raw.then !== plan.sky ? raw.then : ''; // le temps qui vient au milieu de la nuit
  const stars = whole(raw.stars, 0, 3, 0);
  if (stars) plan.stars = stars;
  return plan;
}

// Un plan change de mer : ce qui n'y existe pas s'en va.
export const moveTo = (plan, sea) => readPlan({ ...plan, sea, stars: 0 });

// Le code d'un plan ne dit pas s'il a été gagné : c'est à chacun de le faire.
export const bare = ({ stars, ...plan }) => plan;

// Une mer au hasard, honnête : assez de place entre les récifs, et une route vers le port.
export function drawLots(sea, size, rand = Math.random) {
  const plan = blankPlan(sea, rand);
  const put = (kind, count, gap) => {
    for (let i = 0, made = 0; i < 600 && made < count; i++) {
      const piece = [kind, Math.floor(rand() * 720) / 2, Math.floor(rand() * 101), Math.floor(rand() * PIECES[kind].sizes.length)];
      const p = spotOf(piece, size);
      if (!allowed(kind, p, sizeOf(piece) + 3)) continue;
      if (plan.pieces.some((o) => { const q = spotOf(o, size); return Math.hypot(q.x - p.x, q.y - p.y) < gap + sizeOf(o) + sizeOf(piece); })) continue;
      plan.pieces.push(piece);
      made++;
    }
  };
  const most = SEAS[sea].nights[3];
  put('recif', 3 + Math.floor(rand() * 6), 7);
  if (most.roofs) put('toit', 4 + Math.floor(rand() * 4), 6);
  if (most.ice) put('iceberg', 2 + Math.floor(rand() * 3), 6);
  if (most.pools) put('tourbillon', 1, 10);
  if (most.vents) put('colonne', 1 + Math.floor(rand() * 2), 8);
  if (most.mires) put('mire', 1 + Math.floor(rand() * 2), 9);
  if (most.cracks) put('felure', 1 + Math.floor(rand() * 2), 9);
  if (most.bells) put('cloche', 1, 8);
  if (most.gates) put('porte', 2, 14);
  const foes = foesFor(sea);
  for (let i = 0; i < 2; i++) plan.foes[pick(foes, rand)] = 1 + Math.floor(rand() * 3);
  plan.sky = pick(skiesFor(sea), rand);
  if (rand() < 0.35) plan.then = pick(TURNS[sea], rand);
  plan.ships = 7 + Math.floor(rand() * 6);
  plan.pace = Math.floor(rand() * 2);
  plan.fleet = Math.floor(rand() * 2);
  return readPlan(plan);
}

// --- Neuf mers toutes faites, une par mer, pour jouer sans dessiner ou pour partir de là ------------

export const SQUARE = { hw: 54.3, hh: 54.3 };
const at = (kind, x, y, size = 0) => [kind, ...noteOf(kind, x, y, SQUARE, sizeOf([kind, 0, 0, size])), size];
const turn = (count, put) => Array.from({ length: count }, (_, i) => put(i / count, i));

// Un cœur, l'île au milieu.
const heart = turn(14, (k) => {
  const a = k * 2 * Math.PI;
  return at('recif', 3.05 * 16 * Math.sin(a) ** 3, -3.05 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 4, 0);
});
const spiral = turn(17, (k, i) => ['recif', (120 + 560 * k) % 360, Math.round(12 + 84 * k), i % 3]);
// Deux ailes, repliées sur l'axe du port.
const wings = [[-14, -24, 0], [-27, -38, 1], [-43, -32, 1], [-40, -12, 0], [-41, 22, 0]].flatMap(([x, y, size]) => [at('recif', x, y, size), at('recif', -x, y, size)]);
const streets = [-34, -17, 17, 34].flatMap((x) => [-38, -21, 21].map((y) => at('toit', x + (y === -21 ? 4 : 0), y)));

export const MODELS = [
  { name: 'Le Cœur de pierre', sea: 'cap', sky: 'pleine', ships: 9, pace: 0, fleet: 0, foes: { ombre: 1 }, seed: 14, pieces: heart },
  { name: 'Le Verre pilé', sea: 'glace', sky: 'aurore', ships: 9, pace: 0, fleet: 0, foes: { narval: 2 }, seed: 3, pieces: [...turn(8, (k, i) => ['iceberg', 360 * k + 22, i % 2 ? 46 : 84, i % 3]), ['arrivee', 200, 100, 0], ['arrivee', 270, 100, 0], ['arrivee', 340, 100, 0]] },
  { name: 'L’Escargot', sea: 'feu', sky: 'alizes', ships: 9, pace: 0, fleet: 0, foes: { meduse: 2, pirate: 1 }, seed: 8, pieces: spiral },
  { name: 'Le Lotissement', sea: 'ys', sky: 'luisante', ships: 10, pace: 1, fleet: 0, foes: { ermite: 2 }, seed: 21, pieces: [...streets, at('cloche', -46, 0), at('cloche', 46, 0)] },
  {
    name: 'Les Quatre Portes', sea: 'bout', sky: 'voie', ships: 10, pace: 1, fleet: 1, foes: { oubli: 2 }, seed: 5,
    pieces: [at('porte', -30, -36), at('porte', -24, 30), at('porte', 30, -36), at('porte', 24, 30), ...[-48, -36, 36, 48].map((x, i) => at('recif', x, i % 2 ? -4 : 2, 1)), ['arrivee', 245, 100, 0], ['arrivee', 270, 100, 0], ['arrivee', 295, 100, 0]],
  },
  { name: 'Les Cheminées', sea: 'ciel', sky: 'calme', ships: 10, pace: 0, fleet: 1, foes: { pie: 2 }, seed: 11, pieces: [...[45, 135, 225, 315].map((deg) => ['colonne', deg, 42, 0]), ...turn(8, (k, i) => ['recif', 360 * k + 22, 60, i % 3])] },
  { name: 'Les Quatre Marmites', sea: 'sable', sky: 'rosee', ships: 11, pace: 1, fleet: 1, foes: { scorpion: 2, mirage: 2 }, seed: 17, pieces: [...[35, 145, 215, 325].map((deg) => ['mire', deg, 55, 0]), ...turn(6, (k, i) => ['recif', (360 * k + 270) % 360, i % 2 ? 30 : 78, i % 3])] },
  { name: 'Le Papillon', sea: 'miroir', sky: 'lunes', ships: 10, pace: 0, fleet: 1, foes: { double: 2, gerris: 1 }, seed: 9, pieces: [...wings, at('felure', -28, -24), at('felure', 28, -24)] },
  { name: 'La Grande Roue', sea: 'meca', sky: 'laiton', ships: 10, pace: 0, fleet: 1, foes: { souris: 2, coucou: 1 }, seed: 12, pieces: [...turn(5, (k) => ['recif', 360 * k + 20, 32, 0]), ...turn(7, (k, i) => ['recif', 360 * k + 40, 68, 1 + (i % 2)])] },
].map(readPlan);
