// « La traversée du jour » : une route neuve chaque matin, la même pour tout le monde. La date choisit la mer, le tracé,
// une pièce prêtée pour la journée, et ce qui complique tout. La conduite est dans helm.js, les écrans dans helmui.js.
import { makeRng, mixSeed } from './rng.js';
import { SEA_IDS } from './seas.js';
import { kitOf, legOf, partsFor } from './haul.js';
import { meetsOn } from './encounters.js';

const LEG = 4; // ce que la mer sème en route : comme à la cinquième étape d'un voyage
// `against` : la pièce qui annulerait ce souci n'est pas prêtée ce jour-là. `not` : la mer où ce serait trop.
export const SNAGS = [
  { id: 'presse', name: 'Marée pressée', text: 'Tout va un peu plus vite.', against: 'safran', fit: (kit) => (kit.pace = 1.12) },
  { id: 'etroit', name: 'Chenal étroit', text: 'Les rochers se sont rapprochés.', not: 'miroir', fit: (kit) => (kit.room = 5) },
  { id: 'rhume', name: 'Corne enrhumée', text: 'Elle ne sonnera qu’une fois.', against: 'corne', fit: (kit) => (kit.calls = -1) },
  { id: 'distrait', name: 'Phare distrait', text: 'Ses chasses durent plus longtemps.', against: 'radio', fit: (kit) => (kit.hunt = 1.45) },
  { id: 'encre', name: 'Nuit d’encre', text: 'Hors de la lumière, on ne voit les rochers qu’au dernier moment.', against: 'fanal', fit: (kit) => (kit.glow = 0.55) },
];
export const snagOf = Object.fromEntries(SNAGS.map((s) => [s.id, s]));

const count = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};
// Une vraie date, notée AAAA-MM-JJ.
export const isDay = (day) => /^20\d\d-\d\d-\d\d$/.test(day) && new Date(count(day) * 864e5).toISOString().slice(0, 10) === day;

// Les neuf mers passent toutes, dans un ordre nouveau à chaque tour, et jamais la même deux jours de suite.
function seaOf(k) {
  const round = (n) => makeRng(mixSeed(n, 41)).shuffle([...SEA_IDS]);
  const [turn, i] = [Math.floor(k / SEA_IDS.length), k % SEA_IDS.length];
  const order = round(turn);
  if (order[0] === round(turn - 1).at(-1)) order.push(order.shift());
  return order[i];
}

// La route de ce jour : sa mer, et ce que helm.js lit pour la dresser.
export function routeOf(day) {
  const k = count(day);
  const rand = makeRng(mixSeed(k, 9));
  const sea = seaOf(k);
  const snag = rand.pick(SNAGS.filter((s) => s.not !== sea));
  const part = rand.pick(partsFor(false).filter((p) => !['clous', snag.against].includes(p.id)));
  return { day, sea, seed: rand.int(1, 1e9), snag: snag.id, parts: [part.id] };
}
// Aussi longue qu'une traversée, avec autant de bouées.
export const layRoute = (base, { seed }) => ({ ...legOf(base, { seed, leg: LEG }), from: undefined, marks: undefined, meets: meetsOn(seed) });
export function kitFor({ parts, snag }) {
  const kit = Object.assign(kitOf({ parts, leg: 0 }), { nails: 0 });
  snagOf[snag].fit(kit);
  return kit;
}

// Ce qu'on garde : la meilleure course du jour, et combien de jours on est rentré au port. Renvoie vrai si c'est un record de temps.
export function logRoute(book, day, { stars = 0, lit = 0, time = 0 }) {
  if (!stars || day < book.day) return false;
  if (book.day !== day) Object.assign(book, { day, stars: 0, lit: 0, time: 0, days: book.days + 1 });
  const better = !book.time || time < book.time;
  Object.assign(book, { stars: Math.max(book.stars, stars), lit: Math.max(book.lit, lit), time: Math.round((better ? time : book.time) * 10) / 10 });
  return better;
}
