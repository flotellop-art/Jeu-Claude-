// Sauvegarde dans le navigateur. Tout doit marcher aussi quand elle est refusée.
import { SEA_IDS } from './seas.js';
import { KEEPERS } from './keepers.js';
import { PLANS_MOST, readPlan } from './plans.js';
import { AIRS_MOST, readAir } from './airs.js';
import { ISSUES_MOST, readIssue } from './gazette.js';
import { readHaul } from './haul.js';
import { readRobes } from './facade.js';
import { readParty, readTops } from './relay.js';

const KEY = 'le-phare.1';
const blankSea = () => ({ best: 0, night: 0, won: 0, wind: 0, blow: 0, saved: 0, run: null });
const blank = () => ({
  sea: 'cap', seas: Object.fromEntries(SEA_IDS.map((id) => [id, blankSea()])),
  keeper: 'rosalie', keepers: {}, served: {}, arts: {}, letters: {}, seen: {}, feats: {}, wonders: {}, nights: {}, met: {}, fleet: {}, trials: {}, totals: { runs: 0, saved: 0, kills: 0, rescued: 0 }, daily: { day: '', best: 0 }, rush: { won: 0, stage: 0, time: 0, run: null }, tour: { won: 0, best: 0, stage: 0, wind: 0, blow: 0, finds: {}, met: {}, run: null }, tale: 0, family: { won: 0, best: 0 }, songs: {}, helm: {}, pair: {}, peche: { book: {}, best: {} }, brume: {}, voute: { faits: {}, hasard: 0, jour: '' }, haul: { best: 0, lit: 0, run: null }, tandem: { best: 0, lit: 0, run: null }, route: { day: '', stars: 0, lit: 0, time: 0, days: 0 }, noel: { stars: 0, gifts: 0, time: 0, herd: {} }, airs: [], press: [], paint: { coat: 'mer', light: 'creme', decor: 'date', known: {} }, duo: { best: 0, night: 0, run: null }, sharp: 0, at: 0, plans: [], robes: [], models: {}, laps: {}, almanach: {}, album: { vues: {}, phare: {}, une: { last: '', n: 0 } }, pleins: { last: '', n: 0 },
  cache: {}, // « Cache-cache » : le meilleur temps, île par île
  batailles: {}, // « Bataille de neige » : le meilleur score, île par île
  bonshommes: {}, // celui qui est debout sur chaque île enneigée : { x, y, z, h, who, name, built }
  perdus: {}, // les objets perdus qu'on a rendus en se promenant, île par île
  relais: { crew: [], mates: [], alone: false, count: 5, run: null, last: [], nights: 0, tops: {} }, // « Chacun son quart » : l'équipage, la soirée en cours, et ses propres records
  settings: { son: true, musique: true, secousses: true, vibrations: true, gauche: false, legendes: false, tranquille: false, ouvert: false, allure: 'doux', disques: 'suite', mains: 'deux' },
});
let data = blank();
let last = ''; // la partie telle qu'elle était à la dernière sauvegarde
let heard = null;

// La partie seule, sans ce qui tient à l'appareil : ses réglages et la finesse de son image.
export const game = ({ settings, sharp, ...rest }) => JSON.stringify(rest);

// Sans ce qui est resté comme au premier jour : `complete` le remettra. Le code à copier en est plus court.
export function slim(data) {
  const first = blank();
  return Object.fromEntries(Object.entries(data).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(first[k])));
}

// Complète une sauvegarde, y compris celles d'avant les trois mers.
export function complete(raw) {
  const out = blank();
  for (const k of ['keepers', 'served', 'arts', 'letters', 'seen', 'feats', 'wonders', 'nights', 'met', 'fleet', 'trials', 'totals', 'daily', 'rush', 'tour', 'duo', 'family', 'songs', 'helm', 'pair', 'peche', 'brume', 'voute', 'haul', 'tandem', 'route', 'noel', 'cache', 'batailles', 'perdus', 'bonshommes', 'paint', 'models', 'laps', 'almanach', 'album', 'pleins', 'relais', 'settings']) Object.assign(out[k], raw[k]);
  for (const id of SEA_IDS) {
    // Avant les villages, on ne comptait pas les navires par mer : une partie gagnée en vaut soixante-dix.
    Object.assign(out.seas[id], { saved: 70 * (raw.seas?.[id]?.won ?? 0) }, raw.seas?.[id]);
  }
  if (SEA_IDS.includes(raw.sea)) out.sea = raw.sea;
  if (Array.isArray(raw.plans)) out.plans = raw.plans.map(readPlan).filter(Boolean).slice(0, PLANS_MOST);
  if (Array.isArray(raw.airs)) out.airs = raw.airs.map(readAir).filter(Boolean).slice(0, AIRS_MOST);
  if (Array.isArray(raw.robes)) out.robes = readRobes(raw.robes);
  if (Array.isArray(raw.press)) out.press = raw.press.map(readIssue).filter(Boolean).slice(0, ISSUES_MOST);
  out.haul.run = readHaul(out.haul.run, SEA_IDS);
  out.tandem.run = readHaul(out.tandem.run, SEA_IDS, true);
  out.relais.run = readParty(out.relais.run);
  out.relais.tops = readTops(out.relais.tops);
  if (raw.tale > 0) out.tale = Number(raw.tale);
  if (raw.sharp > 0) out.sharp = Number(raw.sharp);
  if (raw.at > 0) out.at = Number(raw.at);
  if (KEEPERS[raw.keeper]) out.keeper = raw.keeper;
  if (!raw.seas) Object.assign(out.seas.cap, { best: raw.best ?? 0, night: raw.bestNight ?? 0, won: raw.won ?? 0, saved: 70 * (raw.won ?? 0), run: raw.run ?? null });
  return out;
}

export function load(extra) {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    // Stockage refusé ou illisible.
  }
  raw ??= extra;
  data = raw && typeof raw === 'object' ? complete(raw) : blank();
  last = game(data);
  return data;
}
export function save() {
  const now = game(data);
  if (now !== last) {
    data.at = Date.now();
    last = game(data);
    heard?.();
  }
  store();
}
function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Navigation privée ou stockage plein : la partie continue sans sauvegarde.
  }
}
export const saved = () => data;
// Prévient à chaque fois que la partie a vraiment changé.
export const onChange = (f) => (heard = f);
// Une partie venue d'un autre appareil remplace celle d'ici.
export function adopt(raw) {
  data = complete(raw);
  last = game(data);
  store();
}
