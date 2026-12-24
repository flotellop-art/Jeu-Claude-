// « Chacun son quart » : de deux à six gardiens, un seul téléphone qu'on se passe, et des petits jeux de trente secondes.
// Tout le monde joue la même nuit. À la fin de chaque jeu, le classement donne des étages, et chacun voit grandir son phare.
// Une soirée est un objet tout simple : elle se garde telle quelle dans la sauvegarde.
import { makeRng } from './rng.js';
import { KEEPERS, KEEPER_IDS } from './keepers.js';
import { GAMES, gameOf } from './relaygames.js';

export const MOST = 6;
export const LENGTHS = [3, 5, 8];
export const NAME_MAX = 12;

// Les couleurs de chacun, et le dessin de sa tour : on les distingue aussi sans les couleurs.
export const COATS = [
  { id: 'rouge', color: '#e8503a', weave: 'bandes' }, { id: 'bleu', color: '#4aa3e0', weave: 'damier' }, { id: 'vert', color: '#3fae78', weave: 'spirale' },
  { id: 'jaune', color: '#f2b233', weave: 'pois' }, { id: 'violet', color: '#9a7be0', weave: 'chevrons' }, { id: 'rose', color: '#f083ab', weave: 'rayures' },
];
// Les gardiens du phare jouent aussi, tout seuls : `mate`, et leur forme du soir, de 1 à 3.
export const FORMS = ['En sieste', 'En forme', 'En feu'];
const NICKS = ['Capitaine', 'Moussaillon', 'La Vigie', 'Le Bosco', 'Matelot', 'Le Cuistot'];

export const nickFor = (players) => NICKS.find((n) => !players.some((p) => p.name === n)) ?? `Gardien ${players.length + 1}`;
export const coatFor = (players) => COATS.findIndex((c, i) => !players.some((p) => p.coat === i));
export const cleanName = (text) => String(text ?? '').replace(/[\u0000-\u001f<>&"]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, NAME_MAX);

// Les gardiens de la dernière soirée, ou deux nouveaux.
export function crewFrom(kept) {
  const crew = (Array.isArray(kept) ? kept : []).slice(0, MOST).map((p) => ({ name: cleanName(p?.name), coat: Number(p?.coat) || 0, small: !!p?.small, ...(KEEPERS[p?.mate] && { mate: p.mate, form: FORMS[p.form - 1] ? p.form : 2, name: KEEPERS[p.mate].name }) }));
  // Il faut au moins quelqu'un pour tenir le téléphone.
  if (crew.length && crew.every((p) => p.mate)) crew[0] = { name: '', coat: crew[0].coat, small: false };
  const seen = new Set();
  for (const p of crew) {
    if (!COATS[p.coat] || seen.has(p.coat)) p.coat = COATS.findIndex((c, i) => !seen.has(i));
    seen.add(p.coat);
  }
  while (crew.length < 2) crew.push(newcomer(crew));
  return crew;
}
export const newcomer = (crew) => ({ name: nickFor(crew), coat: coatFor(crew), small: false });
export const mateFor = (crew) => KEEPER_IDS.find((id) => !crew.some((p) => p.mate === id));
export const invite = (crew, mate = mateFor(crew)) => ({ name: KEEPERS[mate].name, coat: coatFor(crew), small: false, mate, form: 2 });
// Seul contre trois d'entre eux.
export function soloCrew() {
  const crew = [newcomer([])];
  for (const id of ['rosalie', 'barnabe', 'nour']) crew.push(invite(crew, id));
  return crew;
}

// Les jeux de la soirée : un facile pour commencer, jamais deux fois le même, et on change de mer à chaque fois. `not` : ceux de la dernière.
export function deal(count, rand, not = []) {
  const list = [];
  while (list.length < count) {
    const last = list.at(-1);
    const free = GAMES.filter((g) => !list.some((k) => k.id === g.id));
    const rules = [(g) => !not.includes(g.id), (g) => g.sea !== last?.sea, (g) => list.length > 0 || g.easy, (g) => (g.kind ?? 'nuit') === 'nuit' || !list.some((k) => k.kind)];
    // S'il ne reste rien qui plaise à toutes les règles, on lâche la première.
    let pool = [];
    for (let i = 0; i <= rules.length && !pool.length; i++) pool = free.filter((g) => rules.slice(i).every((ok) => ok(g)));
    const game = rand.pick(pool);
    list.push({ id: game.id, sea: game.seas ? rand.pick(game.seas.filter((s) => s !== last?.sea)) : game.sea, seed: rand.int(1, 2 ** 30) });
  }
  return list;
}

export function newParty(crew, count, seed, not) {
  const rand = makeRng(seed);
  return {
    crew: crew.map((p) => ({ ...p })), games: deal(count, rand, not), round: 0, turn: 0,
    marks: [], // marks[jeu][gardien] : son compte
  };
}

export const roundOf = (party) => ({ ...party.games[party.round], game: gameOf(party.games[party.round].id) });
// On ne commence pas toujours par le même : chacun ouvre à son tour.
export const orderOf = (party, round = party.round) => party.crew.map((_, i) => (i + round) % party.crew.length);
export const playerNow = (party) => orderOf(party)[party.turn];
export const doubled = (party, round = party.round) => round === party.games.length - 1 && party.games.length > 1;

// Une soirée gardée, ou rien si elle ne se comprend plus.
export function readParty(raw) {
  const { crew, games, marks, round, turn } = raw ?? {};
  if (![crew, games, marks].every(Array.isArray) || crew.length < 2 || crew.length > MOST) return null;
  if (!games.length || !games.every((g) => gameOf(g?.id) && Number.isFinite(g.seed))) return null;
  if (!(round >= 0 && round < games.length && turn >= 0 && turn <= crew.length)) return null;
  if (!marks.every((m) => Array.isArray(m) && m.length === crew.length)) return null;
  return { crew: crewFrom(crew), games, marks, round, turn };
}

// Note le compte du gardien qui vient de jouer. Renvoie vrai si c'était le dernier du jeu.
export function mark(party, score) {
  (party.marks[party.round] ??= party.crew.map(() => null))[playerNow(party)] = score;
  party.turn++;
  return party.turn >= party.crew.length;
}
// Ce que fait un gardien qui joue tout seul : `par` donne un petit et un grand score, sa forme choisit entre les deux, la chance arrondit.
export function guess(party, who = playerNow(party)) {
  const { game, seed } = roundOf(party);
  const [low, high] = game.par;
  const rand = makeRng((seed ^ (0x5bd1 * (who + 3))) >>> 0);
  const mean = low + ((high - low) * (party.crew[who].form - 1)) / 2;
  const luck = rand() + rand() + rand() - 1.5; // de -1,5 à 1,5, surtout autour de zéro
  return Math.max(0, Math.min(game.top ?? Infinity, Math.round(mean + luck * (high - low) * 0.36)));
}
// Ceux dont c'est le tour et qui n'ont besoin de personne jouent tout de suite.
export function settle(party) {
  while (party.turn < party.crew.length && party.crew[playerNow(party)].mate) mark(party, guess(party));
}
export function nextRound(party) {
  party.turn = 0;
  party.round++;
  return party.round < party.games.length;
}

// Un jeu à la fois, contre soi-même : trois étoiles, aux comptes que feraient les gardiens en sieste, en forme et en feu.
export const goalsOf = ({ par: [low, high] }) => [low, Math.round((low + high) / 2), high];
export const starsAt = (game, score) => goalsOf(game).filter((goal) => score >= goal).length;
export const starsInDrills = (tops) => GAMES.reduce((sum, g) => sum + starsAt(g, tops[g.id] ?? 0), 0);
export const readTops = (raw) => Object.fromEntries(GAMES.map((g) => [g.id, Math.floor(Number(raw?.[g.id]))]).filter(([, score]) => score > 0));

// Le classement d'un jeu, avec ceux qui ont déjà joué : [{ who, score, place, gain }], du premier au dernier. Les ex æquo gagnent autant que le mieux placé d'entre eux.
export function ranking(party, round) {
  const marks = (party.marks[round] ?? []).map((score, who) => ({ who, score })).filter((r) => r.score !== null);
  const n = party.crew.length;
  const times = doubled(party, round) ? 2 : 1;
  return marks.map(({ who, score }) => {
    const place = marks.filter((r) => r.score > score).length;
    return { who, score, place, gain: score > 0 ? (n - place) * times : 0 };
  }).sort((a, b) => a.place - b.place || a.who - b.who);
}

// Les étages de chacun après `rounds` jeux.
export function floors(party, rounds = party.marks.length) {
  const sum = party.crew.map(() => 0);
  for (let i = 0; i < rounds; i++) for (const r of ranking(party, i)) sum[r.who] += r.gain;
  return sum;
}
// Le plus haut qu'un phare puisse monter : l'échelle du dessin.
export const summit = (party) => party.crew.length * (party.games.length + (party.games.length > 1 ? 1 : 0));
export function standing(party) {
  const sum = floors(party);
  return sum.map((total, who) => ({ who, total, place: sum.filter((s) => s > total).length })).sort((a, b) => a.place - b.place || a.who - b.who);
}

// Les prix de la fin, un par gardien au plus. Le vainqueur a déjà son phare allumé.
const SOLACE = ['Prend sa revanche quand on veut', 'Le meilleur esprit d’équipage', 'A laissé gagner les autres, paraît-il', 'Demande à revoir les règles', 'S’échauffait pour la suite', 'Le plus beau sourire du bord'];
export function prizes(party) {
  const { crew, marks } = party;
  const board = standing(party);
  const winners = board.filter((r) => r.place === 0).map((r) => r.who);
  const out = [];
  const give = (who, icon, text) => who !== undefined && !winners.includes(who) && !out.some((p) => p.who === who) && out.push({ who, icon, text });
  const places = crew.map((_, who) => marks.map((_, i) => ranking(party, i).find((r) => r.who === who).place));
  // La plus belle remontée : entre la moitié et la fin.
  if (marks.length >= 3) {
    const half = Math.floor(marks.length / 2);
    const rankAt = (rounds, who) => {
      const sum = floors(party, rounds);
      return sum.filter((s) => s > sum[who]).length;
    };
    const climbs = crew.map((_, who) => rankAt(half, who) - rankAt(marks.length, who));
    const best = Math.max(...climbs);
    if (best > 0) give(climbs.indexOf(best), 'cliquet', 'La plus belle remontée');
  }
  // Le plus grand écart avec le deuxième, dans un seul jeu.
  let lead = { by: 0 };
  marks.forEach((_, i) => {
    const [a, b] = ranking(party, i);
    const by = b && a.score > 0 && a.place !== b.place ? a.score / Math.max(1, b.score) : 0;
    if (by > lead.by) lead = { by, who: a.who, game: gameOf(party.games[i].id) };
  });
  if (lead.by > 1.25) give(lead.who, lead.game.icon, `Intouchable à « ${lead.game.name} »`);
  // Premier à un jeu : à chacun le sien, tant qu'il y en a.
  crew.forEach((_, who) => {
    const wins = marks.flatMap((_, i) => (ranking(party, i).some((r) => r.who === who && r.place === 0 && r.gain) ? `Premier à « ${gameOf(party.games[i].id).name} »` : []));
    if (wins.length) give(who, 'medaille', wins.find((text) => !out.some((p) => p.text === text)) ?? wins[0]);
  });
  crew.forEach((_, who) => {
    const spread = Math.max(...places[who]) - Math.min(...places[who]);
    if (spread === 0 && marks.length > 2) give(who, 'anchor', 'La régularité même');
  });
  crew.forEach((_, who) => give(who, 'fuse', SOLACE[(who + marks.length) % SOLACE.length]));
  return out;
}
