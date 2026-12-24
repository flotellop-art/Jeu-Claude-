// Deux appareils, une seule partie : on réunit ce que chacun a gagné, sans jamais rien demander.
// Ce qui se compte prend le plus grand, ce qui se découvre s'ajoute, et ce qui se choisit suit celui qui a changé.
import { SEA_IDS } from './seas.js';
import { TRIALS, logTrial } from './trials.js';
import { bare } from './plans.js';
import { bareAir } from './airs.js';
import { dayAfter } from './share.js';
import { complete } from './save.js';
import { logHelm } from './helm.js';
import { logHaul } from './haul.js';
import { logRoute } from './dayroute.js';
import { logRide } from './sleighride.js';
import { joinLaps } from './lap.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Le meilleur de deux carnets : nombres, drapeaux, dates (la première compte) et leurs tiroirs.
function best(a, b) {
  if (a === undefined || a === null) return b;
  if (b === undefined || b === null) return a;
  if (typeof a !== typeof b) return a;
  if (typeof a === 'number') return Math.max(a, b);
  if (typeof a === 'boolean') return a || b;
  if (typeof a === 'string') return a && (!b || a < b) ? a : b;
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map((k) => [k, best(a[k], b[k])]));
}

// Jusqu'où va une partie en cours : c'est la plus avancée qu'on garde, si les deux appareils ont joué chacun de leur côté.
const depth = (run) => (run.night ?? run.leg) + 10 * ((run.stage ?? 0) + (run.tour?.path?.length ?? 0));

// `mine` est ici, `theirs` vient d'ailleurs, `base` est ce que les deux avaient en commun la dernière fois.
export function merge(mine, theirs, base) {
  const [a, b, o] = [complete(mine), complete(theirs), complete(base ?? {})];
  const late = b.at > a.at;
  // Un choix : celui des deux appareils qui l'a changé l'emporte, et le dernier à avoir joué si c'est les deux.
  const pick = (get) => (same(get(a), get(o)) ? get(b) : same(get(b), get(o)) ? get(a) : late ? get(b) : get(a));
  const pickRun = (get) => {
    const [x, y] = [get(a), get(b)];
    if (!x || !y || same(x, get(o)) || same(y, get(o)) || depth(x) === depth(y)) return pick(get);
    return depth(y) > depth(x) ? y : x;
  };

  const out = complete(a);
  for (const k of ['keepers', 'served', 'letters', 'seen', 'feats', 'wonders', 'nights', 'met', 'fleet', 'totals', 'models', 'tale', 'family', 'songs', 'peche', 'brume', 'voute', 'almanach', 'album', 'pleins', 'at']) out[k] = best(a[k], b[k]);
  out.voute.jour = a.voute.jour > b.voute.jour ? a.voute.jour : b.voute.jour;
  out.album.une.last = a.album.une.last > b.album.une.last ? a.album.une.last : b.album.une.last;
  out.pleins.last = a.pleins.last > b.pleins.last ? a.pleins.last : b.pleins.last;
  for (const id of SEA_IDS) out.seas[id] = { ...best({ ...a.seas[id], run: null }, { ...b.seas[id], run: null }), run: pickRun((d) => d.seas[id].run) };
  for (const k of ['duo', 'tour']) out[k] = { ...best({ ...a[k], run: null }, { ...b[k], run: null }), run: pickRun((d) => d[k].run) };

  // La Grande Veille garde un seul record, avec son temps et son gardien.
  const [x, y] = [a.rush, b.rush];
  const top = y.stage > x.stage || (y.stage === x.stage && y.time < x.time) ? y : x;
  out.rush = { ...top, won: Math.max(x.won, y.won), run: pickRun((d) => d.rush.run) };

  for (const trial of TRIALS) {
    const it = b.trials[trial.id];
    if (it) logTrial(out.trials, trial, it.stars, it.best);
  }
  out.trials = best(out.trials, {});

  // Les traversées aussi : le plus d'étoiles, et le meilleur temps.
  for (const k of ['helm', 'pair']) {
    out[k] = structuredClone(a[k]);
    for (const [id, it] of Object.entries(b[k])) logHelm(out[k], id, it);
  }
  out.laps = joinLaps(late ? a.laps : b.laps, late ? b.laps : a.laps);
  // La traversée du jour : la meilleure course du même jour, sinon la plus récente ; et tous les jours comptés.
  const [was, now] = a.route.day > b.route.day ? [b.route, a.route] : [a.route, b.route];
  out.route = { ...now, days: Math.max(was.days, now.days) };
  if (was.day === now.day) logRoute(out.route, was.day, was);
  // Cache-cache : le temps le plus court.
  for (const [sea, t] of Object.entries(b.cache)) out.cache[sea] = Math.min(t, a.cache[sea] ?? Infinity);
  for (const k of ['perdus', 'batailles']) for (const [sea, n] of Object.entries(b[k])) out[k][sea] = Math.max(n, a[k][sea] ?? 0);
  // Les rennes ramenés, d'un côté ou de l'autre.
  out.noel = structuredClone(a.noel);
  logRide(out.noel, { ...b.noel, team: Object.keys(b.noel.herd) });
  for (const k of ['haul', 'tandem']) {
    out[k] = { best: a[k].best, lit: a[k].lit, run: pickRun((d) => d[k].run) };
    logHaul(out[k], { leg: b[k].best, lit: b[k].lit });
  }

  // Le défi du jour : le même jour, le meilleur score ; le lendemain, la série continue.
  const [old, day] = a.daily.day > b.daily.day ? [b.daily, a.daily] : [a.daily, b.daily];
  out.daily = old.day === day.day ? best(old, day) : { ...day, streak: Math.max(day.streak ?? 1, old.day && dayAfter(old.day) === day.day ? (old.streak ?? 1) + 1 : 1) };

  out.sea = pick((d) => d.sea);
  out.keeper = pick((d) => d.keeper);
  out.arts = pick((d) => d.arts);
  out.bonshommes = pick((d) => d.bonshommes);
  out.relais = { ...pick((d) => d.relais), nights: Math.max(a.relais.nights, b.relais.nights), tops: best(a.relais.tops, b.relais.tops) };
  for (const k of ['coat', 'light', 'decor']) out.paint[k] = pick((d) => d.paint[k]);
  out.paint.known = best(a.paint.known, b.paint.known);

  // Les mers dessinées, les airs composés et les tours peintes : ceux des deux, sauf ceux que l'un des deux a jetés ou repris.
  const gather = (list, strip, join) => {
    const key = (it) => JSON.stringify(strip(it));
    const [here, there, before] = [a, b, o].map((d) => new Map(d[list].map((it) => [key(it), it])));
    const kept = new Set(late ? [...there.keys(), ...here.keys()] : [...here.keys(), ...there.keys()]);
    return [...kept].filter((k) => !before.has(k) || (here.has(k) && there.has(k))).map((k) => ({ ...JSON.parse(k), ...join(here.get(k), there.get(k)) }));
  };
  out.plans = gather('plans', bare, (x, y) => ({ stars: Math.max(x?.stars ?? 0, y?.stars ?? 0) }));
  out.robes = gather('robes', (r) => r, () => ({}));
  out.airs = gather('airs', bareAir, (x, y) => ({ won: best(x?.won, y?.won) }));
  // Les journaux des deux appareils, du plus récent au plus ancien.
  out.press = [...new Map([...a.press, ...b.press].map((it) => [`${it.at} ${it.seed}`, it])).values()].sort((x, y) => y.at - x.at);
  return complete(out);
}
