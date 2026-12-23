// La Tournée : tous les phares de la côte se sont éteints la même nuit. À bord du baliseur, on choisit sa route
// sur la carte, d'une mer à l'autre, et on les rallume un par un, jusqu'à un maître.
import { makeRng, mixSeed } from './rng.js';
import { SEAS, SEA_IDS, LAST_NIGHT, gates, isOpen } from './seas.js';
import { NATIVE, SPECIAL_IDS, specialsOf } from './specials.js';
import { COATS } from './paint.js';
import { offer } from './upgrades.js';
import { decide, meet } from './meetings.js';

export const ROWS = 7; // étapes avant le maître ; la dernière est toujours une escale
export const LEVELS = [2, 3, 4, 4, 5, 5]; // la nuit d’une partie ordinaire à laquelle ressemble chaque étape
const TRACKS = 9; // passages de bateau qui tracent les routes
export const PRICE = 3; // jetons pour une trouvaille, à l'escale

// `night` : on y tient une nuit. `cards` et `finds` : ce qu'on y gagne à l'aube.
export const STOPS = {
  nuit: { name: 'Phare éteint', night: true, cards: 1, gain: 'Une amélioration' },
  gros: { name: 'Gros temps', night: true, cards: 1, finds: 2, gain: 'Une trouvaille et une amélioration' },
  grande: { name: 'Grande nuit', night: true, cards: 2, gain: 'Deux améliorations' },
  escale: { name: 'Escale', text: 'Un port, de la soupe et un quai qui ne bouge pas.', gain: 'Rallume deux lanternes, forge une amélioration ou achète une trouvaille' },
  epave: { name: 'Épave', finds: 3, text: 'Elle flotte encore. Personne à bord, mais les coffres sont pleins.', gain: 'Une trouvaille, sans tenir de nuit' },
  voile: { name: 'Une voile', text: 'Quelqu’un approche et agite un mouchoir.', gain: 'Un marché, à prendre ou à laisser' },
  lueur: { name: 'Une lueur', text: 'Quelque chose brille là-bas. Ce n’est pas un phare.', gain: 'Une rencontre, et un choix' },
  maitre: { name: 'Le maître', night: true, cards: 0, gain: 'Toute la côte se rallume' },
};

const LIGHTHOUSES = ['Les Trois-Sœurs', 'La Vieille-Dame', 'Le Chat-Noyé', 'Men-Bihan', 'La Jument-Rousse', 'Pointe-au-Sel', 'Le Grand-Bavard', 'La Tour-aux-Veuves', 'L’Œil-du-Nord', 'La Casserole', 'Roche-Bonsoir', 'Le Petit-Doigt', 'Cap-Mouillé', 'La Dent-Creuse', 'Toque-Blanche', 'La Grande-Oreille', 'Le Curé-Perdu', 'Les Deux-Cousins', 'La Marie-Endort', 'Le Tire-Bouchon', 'L’Enclume', 'Banc-des-Soupirs', 'Le Dernier-Sou', 'La Belle-Mère'];
const PORTS = ['Port-Tiède', 'Anse-aux-Crêpes', 'Port-Sans-Souci', 'Havre-du-Rat', 'Port-Lambin', 'Anse-Dormante', 'Port-Beurré', 'Havre-Bancal'];
const WRECKS = ['Le Bon-Retour', 'La Belle-Lurette', 'Le Tant-Pis', 'L’Imprudente', 'Le Peut-Être'];

// Les trouvailles changent toute la Tournée. `mods` : les réglages de chaque nuit. `twist` : son contenu.
export const FINDS = [
  { id: 'casquette', name: 'Casquette du patron', text: 'Ton pouvoir est prêt au début de chaque nuit.' },
  { id: 'calfat', name: 'Pot de calfat', text: 'Une nuit sans naufrage rallume une lanterne.' },
  { id: 'jumelles', name: 'Jumelles d’officier', text: 'Quatre cartes au choix au lieu de trois.' },
  { id: 'bourse', name: 'Bourse de velours', text: 'Un jeton de plus à chaque étape.' },
  { id: 'poupe', name: 'Lanterne de poupe', text: 'Une lanterne de plus, déjà allumée.' },
  { id: 'sextant', name: 'Sextant tordu', text: 'Sur la carte, toutes les étapes suivantes te sont ouvertes.' },
  { id: 'tricorne', name: 'Tricorne mité', text: 'Tu brûles les monstres deux fois plus vite, mais il en vient moitié plus.', mods: (m) => (m.burn *= 2), twist: (t) => (t.foes *= 1.5) },
  { id: 'moulin', name: 'Moulin à café', text: 'Ton pouvoir se recharge deux fois plus vite.', mods: (m) => (m.recharge *= 2) },
  { id: 'grelot', name: 'Grelot du chat', text: 'Le premier naufrage de chaque nuit ne coûte pas de lanterne.', mods: (m) => (m.mercy = 1) },
  { id: 'loupe', name: 'Loupe d’horloger', text: 'Ton rond de lumière est 40 % plus large, mais la lentille tourne plus lentement.', mods: (m) => ([m.spot, m.swing] = [m.spot * 1.4, m.swing * 0.75]) },
  { id: 'sardines', name: 'Boîte de sardines', text: 'À l’escale, tu as le temps de faire deux choses.' },
  { id: 'pavillon', name: 'Pavillon jaune', text: 'Trois navires de moins chaque nuit : ils te croient en quarantaine.', twist: (t) => (t.ships -= 3) },
];
export const findOf = Object.fromEntries(FINDS.map((f) => [f.id, f]));

export const tourSeas = (seas) => SEA_IDS.filter((id) => isOpen(id, seas));
export const tourOpen = (seas) => gates.open || SEA_IDS.some((id) => seas[id].won > 0);

// Les étapes qui remplissent la carte, une fois le premier et le dernier rang posés. Les premières y sont toujours.
const BAG = ['epave', 'grande', 'gros', 'lueur', 'voile', 'nuit', 'gros', 'lueur', 'nuit', 'escale', 'nuit', 'grande', 'nuit', 'gros', 'nuit', 'lueur', 'nuit', 'voile', 'nuit', 'epave'];

// Dessine la carte : une colonne par mer, des routes qui ne se croisent jamais.
export function chart(seed, seas) {
  const rand = makeRng(mixSeed(seed, 0x7041));
  const cols = rand.shuffle(seas).slice(0, 4);
  let used;
  let roads;
  // On retrace tant qu'un rang n'offre pas de choix.
  do {
    [used, roads] = [0, 1].map(() => Array.from({ length: ROWS + 1 }, () => new Set()));
    const starts = rand.shuffle(cols.map((_, i) => i));
    for (let k = 0; k < TRACKS; k++) {
      let col = starts[k % Math.min(3, starts.length)];
      used[1].add(col);
      for (let row = 1; row < ROWS; row++) {
        const next = rand.pick([col - 1, col, col + 1].filter((c) => c >= 0 && c < cols.length && !(c !== col && roads[row].has(`${c}>${col}`))));
        roads[row].add(`${col}>${next}`);
        used[row + 1].add(next);
        col = next;
      }
    }
  } while (used.some((set, row) => row && set.size < 2));
  // Un détour de plus là où il n'y avait qu'une route, quand il n'en croise aucune.
  for (let row = 1; row < ROWS; row++) for (const col of used[row]) {
    if ([...roads[row]].filter((r) => r.startsWith(`${col}>`)).length > 1 || rand() < 0.3) continue;
    const next = rand.shuffle([col - 1, col, col + 1]).find((c) => used[row + 1].has(c) && !roads[row].has(`${col}>${c}`) && !roads[row].has(`${c}>${col}`));
    if (next !== undefined) roads[row].add(`${col}>${next}`);
  }
  const stops = [];
  for (let row = 1; row <= ROWS; row++) {
    for (const col of [...used[row]].sort()) {
      stops.push({ id: `${row}-${col}`, row, col, sea: cols[col], kind: row === 1 ? 'nuit' : row === ROWS ? 'escale' : '', dx: rand.range(-1, 1), dy: rand.range(-1, 1), to: [...roads[row]].filter((r) => r.startsWith(`${col}>`)).map((r) => `${row + 1}-${r.split('>')[1]}`).sort() });
    }
  }
  const at = Object.fromEntries(stops.map((s) => [s.id, s]));
  const from = (s) => stops.filter((o) => o.to.includes(s.id));
  const quiet = (s) => !!s.kind && !STOPS[s.kind].night;
  // Jamais deux étapes sans nuit à la suite, ni deux routes pareilles au même carrefour.
  const fits = (s, kind) => {
    if (!STOPS[kind].night && [...from(s), ...s.to.map((id) => at[id])].some(quiet)) return false;
    if (s.row === 2 && !['nuit', 'voile', 'lueur'].includes(kind)) return false;
    return kind === 'nuit' || !from(s).some((o) => o.kind === kind || o.to.some((id) => at[id].kind === kind));
  };
  const blank = rand.shuffle(stops.filter((s) => !s.kind));
  for (const kind of BAG.slice(0, blank.length)) {
    const s = blank.find((o) => !o.kind && fits(o, kind)) ?? blank.find((o) => !o.kind);
    s.kind = fits(s, kind) ? kind : 'nuit';
  }
  const names = { phare: rand.shuffle(LIGHTHOUSES), port: rand.shuffle(PORTS), epave: rand.shuffle(WRECKS) };
  const own = Object.values(NATIVE);
  const specials = [...own, ...rand.shuffle(SPECIAL_IDS.filter((id) => !own.includes(id)))]; // celle du pays d'abord
  const great = (sea) => {
    const id = specials.find((k) => specialsOf(sea).includes(k));
    specials.push(...specials.splice(specials.indexOf(id), 1));
    return id;
  };
  const coats = COATS.slice(1);
  for (const s of stops) {
    const { night } = STOPS[s.kind];
    s.name = s.kind === 'voile' ? 'Une voile à l’horizon' : s.kind === 'lueur' ? 'Une lueur sur l’eau' : names[night ? 'phare' : s.kind === 'escale' ? 'port' : 'epave'].pop();
    if (!night) continue;
    s.level = LEVELS[s.row - 1];
    s.weather = s.row === 1 ? 'calme' : s.kind === 'grande' ? great(s.sea) : rand.pick(SEAS[s.sea].weather);
    s.coat = rand.pick(coats).id;
  }
  const col = rand.int(0, cols.length - 1);
  const master = { id: 'maitre', row: ROWS + 1, col, sea: cols[col], kind: 'maitre', dx: 0, dy: 0, to: [], level: LAST_NIGHT, weather: SEAS[cols[col]].bossWeather, coat: 'mer', boss: SEAS[cols[col]].boss };
  for (const s of stops) if (s.row === ROWS) s.to.push('maitre');
  stops.push(master);
  return { cols, stops, at: { ...at, maitre: master }, master };
}

// La carte d'une partie, dessinée une seule fois.
let last = { key: '' };
export function chartOf(run) {
  const key = `${run.seed}:${run.tour.seas}`;
  if (last.key !== key) last = { key, chart: chart(run.seed, run.tour.seas) };
  return last.chart;
}

export const newTour = (seed, keeper, lives, seas, force = 0) => {
  const run = { tour: { seas, path: [], finds: [], out: false, pick: null, port: null, meeting: null, next: null }, seed, sea: seas[0], keeper, force, night: 1, lives, combo: 0, flash: 1, score: 0, owned: [], tokens: 0, stats: { saved: 0, lost: 0, kills: 0 }, dawn: null, visit: null };
  run.sea = chartOf(run).cols[0];
  run.tour.pick = findOffer(run, 3);
  return run;
};

export const has = (run, id) => !!run.tour?.finds.includes(id);
export const stopOf = (run) => chartOf(run).at[run.tour.path.at(-1)] ?? null;
// Deux étapes de même force dans la même mer ne se ressemblent pas : chacune a sa graine.
export const stopSeed = (run) => mixSeed(run.seed, 0x5e7 + boatRow(run));
// Les phares déjà rallumés ; celui où l'on vient de perdre ne compte pas.
export const litStops = (run, won) => run.tour.path.filter((id) => STOPS[chartOf(run).at[id].kind].night).length - (won ? 0 : 1);
export const boatRow = (run) => run.tour.path.length;

// Les étapes ouvertes depuis celle où l'on est.
export function ahead(run) {
  const { stops, at } = chartOf(run);
  const here = stopOf(run);
  if (!here || (has(run, 'sextant') && here.row < ROWS)) return stops.filter((s) => s.row === boatRow(run) + 1);
  return here.to.map((id) => at[id]);
}

// Où en est la Tournée ? L'ordre compte : la nuit, puis ce qu'elle rapporte, puis la carte.
export function phase(run) {
  const { out, pick, port, meeting } = run.tour;
  return out ? 'nuit' : meeting ? 'rencontre' : run.dawn ? 'aube' : pick ? 'trouvaille' : run.visit ? 'visite' : port ? 'escale' : 'carte';
}

// Met le cap sur une étape. `hail` prépare le visiteur d'une voile.
export function sail(run, id, hail) {
  const stop = ahead(run).find((s) => s.id === id);
  if (!stop || phase(run) !== 'carte') return null;
  const { tour } = run;
  tour.path.push(id);
  run.sea = stop.sea;
  run.night = stop.level ?? LEVELS[Math.min(stop.row, LEVELS.length) - 1];
  if (has(run, 'bourse')) run.tokens += 1;
  if (STOPS[stop.kind].night) tour.out = true;
  if (stop.kind === 'epave') tour.pick = findOffer(run, 3);
  if (stop.kind === 'escale') tour.port = { left: has(run, 'sardines') ? 2 : 1, done: [] };
  if (stop.kind === 'lueur') tour.meeting = meet(run);
  if (stop.kind === 'voile') run.visit = hail?.(run) ?? null;
  return stop;
}

// Des trouvailles qu'on n'a pas encore. Le même coffre contient toujours les mêmes.
export function findOffer(run, n, not = '') {
  const rand = makeRng(mixSeed(run.seed ^ 0xf1d5, run.tour.path.length * 10 + run.tour.finds.length));
  const list = rand.shuffle(FINDS.filter((f) => f.id !== not && !run.tour.finds.includes(f.id))).slice(0, n).map((f) => f.id);
  return list.length ? list : null;
}
// Répond à une rencontre. Ses cadeaux attendent qu'on ait lu la suite.
export const settleMeeting = (run, i, max) => decide(run, i, max, {
  find: (n, not) => (run.tour.pick = findOffer(run, n, not)),
  cards: (n) => (run.dawn = { forge: 'mer', extra: n > 1 ? n : 0, of: n }),
});
export function take(run, id) {
  const { tour } = run;
  if (!tour.pick?.includes(id)) return false;
  tour.pick = null;
  tour.finds.push(id);
  if (id === 'poupe') run.lives += 1;
  if (id === 'bourse') run.tokens += 1;
  return true;
}

// Ce que les trouvailles et l'étape changent à la nuit, par-dessus le marché conclu avec un visiteur.
export function tourMods(m, run) {
  for (const id of run.tour.finds) findOf[id].mods?.(m);
  if (stopOf(run)?.kind === 'gros') m.pace *= 1.08;
  return m;
}
export function tourTwist(twist, run, { kind, weather, row } = stopOf(run)) {
  const t = { ...twist, foes: twist?.foes ?? 1, ships: twist?.ships ?? 0, reefs: twist?.reefs ?? 0, weather };
  const { next } = run.tour;
  if (next && row <= run.tour.path.length + 1) [t.foes, t.ships] = [t.foes * (next.foes ?? 1), t.ships + (next.ships ?? 0)];
  if (kind === 'gros') [t.foes, t.ships, t.reefs] = [t.foes * 1.4, t.ships + 3, t.reefs + 1];
  for (const id of run.tour.finds) findOf[id].twist?.(t);
  return t;
}
export const tourLives = (lives, run) => lives + (has(run, 'poupe') ? 1 : 0);

// La nuit est finie. Renvoie 'perdu', 'gagne' ou 'suite'. `extra` : cartes en plus, d'un pari ou de la Souveraine.
export function landed(run, night, maxLives, extra = 0) {
  const { tour } = run;
  const stop = stopOf(run);
  tour.out = false;
  tour.next = null;
  run.score += night.score;
  [run.lives, run.combo, run.flash] = [night.lives, night.combo, night.flash];
  for (const k of ['saved', 'lost', 'kills']) run.stats[k] += night[k];
  if (night.over !== 'aube') return 'perdu';
  if (stop.kind === 'maitre') return 'gagne';
  const mended = !night.lost && has(run, 'calfat') && run.lives < maxLives;
  if (mended) run.lives += 1;
  const { cards, finds } = STOPS[stop.kind];
  if (finds) tour.pick = findOffer(run, finds);
  const n = cards + extra;
  run.dawn = { mended, extra: n > 1 ? n : 0, of: n };
  return 'suite';
}

// Les cartes de l'aube : celles de la mer où l'on est servent tant qu'on y reste.
export function tourOffer(run, maxLives) {
  const { rolls = 0, not = [], extra = 0 } = run.dawn;
  return offer(run.seed + run.tour.path.length * 131 + extra * 77 + rolls * 1009, Math.max(3, run.night), run.owned, run.lives, maxLives, run.sea, false, not, has(run, 'jumelles') ? 4 : 3);
}

// L'escale : réparer, forger ou acheter. Renvoie faux si ce n'est pas possible.
export const PORT_WORK = {
  reparer: { can: (run, max) => run.lives < max, go: (run, max) => (run.lives = Math.min(max, run.lives + 2)) },
  forger: { can: () => true, go: (run) => (run.dawn = { forge: true }) },
  acheter: {
    can: (run) => run.tokens >= PRICE && !!findOffer(run, 1),
    go: (run) => ([run.tokens, run.tour.pick] = [run.tokens - PRICE, findOffer(run, 3)]),
  },
};
export function work(run, id, max) {
  const { port } = run.tour;
  if (!port || port.done.includes(id) || !PORT_WORK[id].can(run, max)) return false;
  PORT_WORK[id].go(run, max);
  port.done.push(id);
  port.left -= 1;
  // Plus rien à faire ici : on repart.
  if (!port.left || !Object.keys(PORT_WORK).some((k) => !port.done.includes(k) && PORT_WORK[k].can(run, max))) run.tour.port = null;
  return true;
}

// Garde le meilleur score. Une victoire ouvre un vent plus fort, comme dans les mers.
export function logTour(book, run, won) {
  const best = run.score > book.best;
  if (best) book.best = run.score;
  book.stage = Math.max(book.stage, won ? ROWS + 1 : boatRow(run) - 1);
  if (won) {
    book.won += 1;
    book.wind = Math.max(book.wind, run.force ?? 0);
  }
  for (const id of run.tour.finds) book.finds[id] = 1;
  book.run = null;
  return best;
}
