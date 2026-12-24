// « Au long cours » : des traversées qui s'enchaînent d'une mer à l'autre, une seule coque pour toutes,
// et à chaque port une pièce à monter sur la Bernique. La conduite est dans helm.js, les écrans dans haului.js.
import { makeRng, mixSeed } from './rng.js';
import { meetsOf } from './encounters.js';

const FROM = 440; // une étape part de moins loin qu'une traversée
const MARKS = 10; // bouées par étape
export const HULL = 3; // chocs qu'une coque supporte
export const PAIR_HULL = 4; // et à quatre mains
export const ROUND = 9; // ports pour un tour du monde
const NAILS = 12; // bouées pour réparer un cran de coque
const CHOICE = 3;

// Ce que la Bernique sait faire toute nue. Les pièces changent ces nombres, et helm.js les lit.
const BARE = {
  turn: 1, reach: 1, glow: 1, push: 1, hunt: 1, wide: 1, heat: 1, keep: 1, calls: 0, tyres: 0, hull: 0, friends: 3, nails: NAILS, pace: 1, room: 6.6, burns: false, ram: false, duck: false, nose: false,
};
// `most` : combien de fois on peut la monter. `for` : elle ne sert que si l'on est seul, ou à quatre mains.
export const PARTS = [
  { id: 'safran', name: 'Grand safran', text: 'La Bernique tourne plus court d’un quart.', fit: (k) => (k.turn = 1.25) },
  { id: 'gaffe', name: 'Gaffe', text: 'Les bouées se rallument de bien plus loin.', fit: (k) => (k.reach = 1.6) },
  { id: 'fanal', name: 'Fanal de proue', text: 'Il montre les rochers deux fois plus loin, même dans le noir.', fit: (k) => (k.glow = 2.2) },
  { id: 'corne', for: 'seul', icon: 'horn', name: 'Seconde corne', text: 'Un coup de corne de plus à chaque étape.', fit: (k) => (k.calls = 1) },
  { id: 'pneus', name: 'Vieux pneus', text: 'Le premier choc de chaque étape ne compte pas.', fit: (k) => (k.tyres = 1) },
  { id: 'petards', for: 'seul', icon: 'petard', name: 'Pétards de Nour', text: 'Le coup de corne brûle aussi les bêtes autour du bateau.', fit: (k) => (k.burns = true) },
  { id: 'quille', name: 'Quille de plomb', text: 'Le vent, les tourbillons et les sables ont deux fois moins de prise.', fit: (k) => (k.push = 0.5) },
  { id: 'clous', name: 'Boîte à clous', text: 'Huit bouées suffisent pour réparer la coque, au lieu de douze.', fit: (k) => (k.nails = 8) },
  { id: 'canard', name: 'Canard de bain', text: 'Une fois, une seule, il empêche la Bernique de couler.', fit: (k) => (k.duck = true) },
  { id: 'sardines', name: 'Seau de sardines', text: 'Deux bouées de suite, et la compagnie arrive.', fit: (k) => (k.friends = 2) },
  { id: 'etrave', name: 'Étrave ferrée', text: 'Sur l’élan d’une bouée, un choc ne compte pas.', fit: (k) => (k.ram = true) },
  { id: 'radio', for: 'seul', name: 'Radio de bord', text: 'La lumière revient deux fois plus vite de ses chasses.', fit: (k) => (k.hunt = 0.5) },
  { id: 'coque', name: 'Coque rivetée', text: 'Un cran de coque en plus, et il arrive tout neuf.', most: 2, fit: (k) => (k.hull += 1) },
  { id: 'eclat', for: 'mains', icon: 'flash', name: 'Ampoule de rechange', text: 'Un éclat de plus à chaque étape.', fit: (k) => (k.calls = 1) },
  { id: 'loupe', for: 'mains', name: 'Grande loupe', text: 'La lumière s’élargit d’un tiers.', fit: (k) => (k.wide = 1.35) },
  { id: 'meche', for: 'mains', icon: 'flame', name: 'Mèche vive', text: 'La lumière brûle les bêtes deux fois plus vite.', fit: (k) => (k.heat = 2) },
  { id: 'phosphore', for: 'mains', name: 'Pot de phosphore', text: 'Un rocher éclairé brille deux fois plus longtemps.', fit: (k) => (k.keep = 2) },
];
// Celles qui servent à cet équipage.
export const partsFor = (pair) => PARTS.filter((p) => !p.for || p.for === (pair ? 'mains' : 'seul'));
export const partOf = Object.fromEntries(PARTS.map((p) => [p.id, p]));

// La Bernique telle qu'elle est équipée. Sans voyage, c'est celle des traversées : ni clous, ni pièces.
export function kitOf(haul) {
  const kit = { ...BARE, nails: haul ? NAILS : 0 };
  if (!haul) return kit;
  for (const id of haul.parts) partOf[id].fit(kit);
  // À chaque port, la marée presse un peu plus et le chenal se resserre un peu.
  kit.pace = 1 + 0.024 * Math.min(haul.leg, 42);
  kit.room = Math.max(4.4, 6.6 - 0.13 * haul.leg);
  kit.nails += 4 * Math.floor(haul.leg / ROUND); // après un tour du monde, la coque se répare moins vite
  return kit;
}
export const hullOf = (haul) => (haul.pair ? PAIR_HULL : HULL) + kitOf(haul).hull;

// --- Le voyage --------------------------------------------------------------------------

// `seas` : les mers ouvertes. On part toujours du Cap ; ensuite, elles passent toutes avant de revenir. `pair` : à quatre mains.
export function setOff(seas, seed, pair = false) {
  return { pair, seed: seed >>> 0, leg: 0, sea: 'cap', bag: draw(seas.filter((id) => id !== 'cap'), seed), hull: pair ? PAIR_HULL : HULL, parts: [], offer: null, lit: 0, nails: 0, hits: 0, time: 0, duck: false, far: false };
}
const draw = (seas, seed) => makeRng(mixSeed(seed, 77)).shuffle(seas);

// Le tracé de cette étape : la route de cette mer, jamais deux fois la même, et plus remplie au fil des ports.
export function legOf(base, { seed, leg }) {
  const rand = makeRng(mixSeed(seed, leg + 1));
  const [a, la, b, lb] = base.bends;
  const kinds = [...new Set(base.scenes.map(([, kind]) => kind))];
  if (leg > 3 && !base.aside && !kinds.includes('meute')) kinds.push('meute');
  const count = 2 + (leg > 2) + (leg > 7) + (leg > 14);
  const order = rand.shuffle(kinds);
  return {
    ...base, seed: rand.int(1, 1e6), from: FROM, marks: MARKS,
    bends: [a * rand.range(0.84, 1.1), la * rand.range(0.94, 1.08), b * rand.range(0.85, 1.12), lb * rand.range(0.97, 1.1)],
    scenes: Array.from({ length: count }, (_, i) => [0.15 + (0.7 * (i + rand.range(0.35, 0.65))) / count, order[i % order.length]]),
    meets: meetsOf({ seed, leg }),
  };
}

// Au port : on compte, et l'on choisit une pièce. `seas` : les mers ouvertes.
export function moor(haul, night, seas) {
  const { helm } = night;
  haul.leg += 1;
  haul.hull = night.lives;
  haul.nails = helm.nails;
  haul.duck = helm.duck;
  tally(haul, night);
  if (!haul.bag.length) haul.bag = draw(seas, haul.seed + haul.leg);
  // La même mer ne vient pas deux fois de suite, s'il y en a une autre.
  if (haul.bag[0] === haul.sea && haul.bag.length > 1) haul.bag.push(haul.bag.shift());
  haul.sea = haul.bag.shift();
  haul.offer = makeRng(mixSeed(haul.seed, 500 + haul.leg)).shuffle(partsFor(haul.pair).filter((p) => haul.parts.filter((id) => id === p.id).length < (p.most ?? 1))).slice(0, CHOICE).map((p) => p.id);
}
// Ce que l'étape a rapporté, qu'on soit arrivé ou non.
export function tally(haul, { helm, time }) {
  haul.lit += helm.lit;
  haul.hits += helm.hits;
  haul.time += helm.clock || time;
}

// Au port, une seule chose : monter une pièce, ou réparer un cran de coque.
export const canMend = (haul) => haul.hull < hullOf(haul);
export function equip(haul, id) {
  if (!haul.offer) return false;
  if (id === 'radoub') {
    if (!canMend(haul)) return false;
    haul.hull += 1;
  } else if (id !== 'rien' || haul.offer.length) {
    if (!haul.offer.includes(id)) return false;
    haul.parts.push(id);
    if (id === 'coque') haul.hull += 1;
    if (id === 'canard') haul.duck = true;
  }
  haul.offer = null;
  return true;
}

// `far` : ce voyage est allé plus loin que tous les autres.
// Le livre de bord garde le plus grand nombre de ports, puis de bouées. Renvoie vrai si c'est un record.
export function logHaul(book, { leg, lit }) {
  const better = leg > book.best || (leg === book.best && lit > book.lit);
  if (better) Object.assign(book, { best: leg, lit });
  return better;
}

// Un voyage lu dans une sauvegarde : complet, ou rien. `seas` : les mers qui existent. `pair` : le livre d'où il vient.
export function readHaul(raw, seas, pair = false) {
  if (!raw || typeof raw !== 'object' || !seas.includes(raw.sea)) return null;
  const count = (v, most = 1e6) => Math.floor(Math.max(0, Math.min(most, Number(v) || 0)));
  const ids = (v, known) => (Array.isArray(v) ? v : []).filter((id) => known.includes(id));
  const all = partsFor(pair).map((p) => p.id);
  const haul = {
    pair, seed: count(raw.seed, 2 ** 32 - 1), leg: count(raw.leg, 999), sea: raw.sea, bag: ids(raw.bag, seas).slice(0, 20), parts: ids(raw.parts, all).filter((id, i, list) => list.slice(0, i).filter((o) => o === id).length < (partOf[id].most ?? 1)),
    offer: Array.isArray(raw.offer) ? ids(raw.offer, all).slice(0, CHOICE) : null, lit: count(raw.lit), nails: count(raw.nails, 99), hits: count(raw.hits), time: Math.max(0, Number(raw.time) || 0), duck: !!raw.duck, far: !!raw.far,
  };
  haul.hull = Math.max(1, count(raw.hull, hullOf(haul)));
  return haul;
}
