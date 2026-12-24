// Les règles de « Nuit claire » : suivre tous les traits d'une constellation sans jamais lever la lumière. Pas d'écran ici.
import { makeRng, mixSeed } from './rng.js';
import { FIGURES } from './figures.js';

const LINK = /([-=>~]|\{\w'?\})/;
const ROUTE = /\w'?/g;

// Lit une constellation écrite dans figures.js. Les étoiles deviennent des numéros.
export function readSky(fig, sea = '') {
  const stars = [];
  const of = {};
  const put = (name, x, y) => (of[name] ??= stars.push([x, y]) - 1);
  for (const [, name, x, y] of fig.at.matchAll(/(\w)([\d.]+),([\d.]+)/g)) {
    put(name, Number(x), Number(y));
    // Le reflet : la même étoile de l'autre côté, sauf sur l'axe.
    if (fig.mirror) x === '50' ? (of[`${name}'`] = of[name]) : put(`${name}'`, 100 - x, Number(y));
  }
  const lines = [];
  const other = (n) => (n.endsWith("'") ? n.slice(0, -1) : `${n}'`);
  const link = (a, mark, b) => {
    const line = { a: of[a], b: of[b], most: mark === '=' ? 2 : 1, way: mark === '>', turn: mark === '~', key: mark[0] === '{' ? of[mark.slice(1, -1)] : -1, twin: -1 };
    lines.push(line);
    if (!fig.mirror || of[a] === of[other(b)] || (of[a] === of[other(a)] && of[b] === of[other(b)])) return;
    line.twin = lines.length;
    lines.push({ ...line, a: of[other(a)], b: of[other(b)], key: line.key < 0 ? -1 : of[other(mark.slice(1, -1))], twin: lines.length - 1 });
  };
  for (const path of fig.lines.split(' ')) {
    const bits = path.split(LINK);
    for (let i = 0; i + 2 < bits.length; i += 2) link(bits[i], bits[i + 1], bits[i + 2]);
  }
  const jump = stars.map(() => -1);
  // Ce qui se colorie, et son reflet.
  const fills = [];
  (fig.fill ?? []).forEach((v, i, all) => {
    if (i % 2) return;
    for (const word of v.split(' ')) {
      const names = word.match(ROUTE);
      fills.push({ path: names.map((n) => of[n]), color: all[i + 1] });
      if (fig.mirror && !word.includes("'")) fills.push({ path: names.map((n) => of[other(n)]), color: all[i + 1] });
    }
  });
  const pairs = (fig.twins ?? '').match(/../g) ?? [];
  pairs.forEach(([a, b]) => Object.assign(jump, { [of[a]]: of[b], [of[b]]: of[a] }));
  const hours = {};
  for (const [, name, at] of (fig.hours ?? '').matchAll(/(\w)(\d+)/g)) hours[at] = of[name];
  const dots = (fig.dots ?? '').split(' ').filter(Boolean).map((d) => d.split(',').map(Number));
  const across = fig.mirror ? stars.map(([x, y]) => stars.findIndex(([u, v]) => Math.abs(u - (100 - x)) < 0.1 && v === y)) : null;
  return {
    id: fig.id, sea, name: fig.name, text: fig.text, stars, lines, jump, hours, across, of,
    fills, dots: fig.mirror ? dots.flatMap(([x, y, r]) => [[x, y, r], [100 - x, y, r]]) : dots,
  };
}

const ALL = Object.entries(FIGURES).flatMap(([sea, list]) => list.map((f) => ({ fig: f, sea })));
export const SKY_IDS = ALL.map(({ fig }) => fig.id);
export const skiesOf = (sea) => FIGURES[sea].map((f) => f.id);
export const seaOfSky = (id) => ALL.find(({ fig }) => fig.id === id)?.sea;
// Combien de constellations sont tracées, dans la sauvegarde.
export const traced = (voute) => SKY_IDS.filter((id) => voute.faits[id]).length;
export function skyOf(id) {
  const { fig, sea } = ALL.find((f) => f.fig.id === id);
  return readSky(fig, sea);
}

// La lumière en route : où elle est, ce qu'elle a déjà tracé.
export class Trace {
  constructor(sky) {
    this.sky = sky;
    this.used = new Uint8Array(sky.lines.length);
    this.at = -1;
    this.past = []; // { line, from, to, at }
    this.from = -1; // l'étoile du départ
    this.seen = sky.stars.map(() => 0);
  }
  get steps() { return this.past.length; }
  get most() { return this.total ??= this.sky.lines.reduce((sum, l, i) => sum + (l.twin >= 0 && l.twin < i ? 0 : l.most), 0); }
  get done() { return this.sky.lines.every((l, i) => this.used[i] >= l.most); }
  // L'autre lumière, dans le miroir.
  get other() { return this.sky.across && this.at >= 0 ? this.sky.across[this.at] : -1; }
  open(l) { return l.key < 0 || this.seen[l.key] > 0; }
  // Dans quel sens se prend un trait au prochain pas : 1 de a vers b, -1 de b vers a, 0 dans les deux.
  sense(l) { return l.way ? 1 : l.turn ? (this.past.length % 2 ? -1 : 1) : 0; }
  // Pourquoi ce trait ne se prend pas depuis `from`, ou rien s'il se prend.
  refuse(i, from = this.at) {
    const l = this.sky.lines[i];
    if (this.used[i] >= l.most) return 'fait';
    if (!this.open(l)) return 'ferme';
    const sense = this.sense(l);
    if (sense && (sense > 0 ? l.a : l.b) !== from) return 'sens';
    const due = this.sky.hours[this.past.length + 1];
    if (due !== undefined) {
      const to = l.a === from ? l.b : l.a;
      if (to !== due && this.sky.across?.[to] !== due) return 'heure';
    }
    return '';
  }
  // Les traits encore à faire qui touchent une étoile : [{ line, to, no }].
  around(from = this.at) {
    const out = [];
    this.sky.lines.forEach((l, i) => {
      if (l.a === from) out.push({ line: i, to: l.b, no: this.refuse(i, from) });
      else if (l.b === from) out.push({ line: i, to: l.a, no: this.refuse(i, from) });
    });
    return out;
  }
  ways() { return this.around().filter((w) => !w.no); }
  begin(star) {
    this.at = this.from = star;
    this.touch(star, 1);
  }
  touch(star, by) {
    this.seen[star] += by;
    const { jump, across } = this.sky;
    if (jump[star] >= 0) this.seen[jump[star]] += by;
    if (across && across[star] !== star) this.seen[across[star]] += by;
  }
  go({ line, to }) {
    const { lines, jump } = this.sky;
    this.used[line]++;
    if (lines[line].twin >= 0) this.used[lines[line].twin]++;
    this.past.push({ line, from: this.at, to });
    this.touch(to, 1);
    this.at = jump[to] >= 0 ? jump[to] : to;
    return this.at;
  }
  back() {
    const last = this.past.pop();
    if (!last) {
      if (this.at >= 0) this.touch(this.at, -1);
      this.at = this.from = -1;
      return null;
    }
    const { lines } = this.sky;
    this.used[last.line]--;
    if (lines[last.line].twin >= 0) this.used[lines[last.line].twin]--;
    this.touch(last.to, -1);
    this.at = last.from;
    return last;
  }
  // Une image de l'état, pour ne pas chercher deux fois au même endroit.
  mark() {
    let s = `${this.at}|`;
    for (const u of this.used) s += u;
    for (const l of this.sky.lines) if (l.key >= 0) s += this.open(l) ? 1 : 0;
    return s;
  }
}

// Ce qu'il reste peut-il encore se faire d'un trait ? Un compte rapide, qui évite presque toutes les fausses pistes.
function hopeless(t) {
  const { stars, lines, jump, across } = t.sky;
  const node = (i) => Math.min(i, jump[i] >= 0 ? jump[i] : i, across ? across[i] : i);
  const left = stars.map(() => 0);
  const root = stars.map((_, i) => i);
  const top = (i) => (root[i] === i ? i : (root[i] = top(root[i])));
  lines.forEach((l, i) => {
    if (l.twin >= 0 && l.twin < i) return;
    const n = l.most - t.used[i];
    if (!n) return;
    const [a, b] = [node(l.a), node(l.b)];
    left[a] += n;
    left[b] += n;
    root[top(a)] = top(b);
  });
  let odd = 0;
  let home = t.at >= 0 ? top(node(t.at)) : -1;
  for (let i = 0; i < left.length; i++) {
    if (!left[i]) continue;
    if (home < 0) home = top(i);
    if (top(i) !== home) return true;
    if (left[i] % 2 && !(t.at >= 0 && node(t.at) === i)) odd++;
  }
  return odd > (t.at >= 0 ? 1 : 2);
}

// Le chemin qui finit la constellation depuis ici, ou null. `most` borne la recherche.
export function solve(trace, most = 60000) {
  const dead = new Set();
  let left = most;
  const path = [];
  const walk = () => {
    if (trace.done) return true;
    if (--left < 0 || hopeless(trace)) return false;
    const key = trace.mark();
    if (dead.has(key)) return false;
    for (const w of trace.ways()) {
      trace.go(w);
      path.push(w);
      const found = walk();
      trace.back();
      if (found) return true;
      path.pop();
    }
    dead.add(key);
    return false;
  };
  if (trace.at >= 0) return walk() ? { start: trace.from, path } : null;
  for (let s = 0; s < trace.sky.stars.length; s++) {
    trace.begin(s);
    const found = walk();
    trace.back();
    if (found) return { start: s, path };
    path.length = 0;
  }
  return null;
}

// À quel point on y arrive sans réfléchir : la part des essais au hasard qui aboutissent.
export function luck(sky, tries = 300, seed = 1) {
  const rng = makeRng(seed);
  let won = 0;
  for (let k = 0; k < tries; k++) {
    const t = new Trace(sky);
    t.begin(rng.int(0, sky.stars.length - 1));
    for (let ways = t.ways(); ways.length; ways = t.ways()) t.go(rng.pick(ways));
    if (t.done) won++;
  }
  return won / tries;
}

// --- Un ciel au hasard ---------------------------------------------------------------------------
// On sème des étoiles, on tend des fils entre voisines, et l'on se promène : le chemin fait la constellation.
// Il y a donc toujours au moins une solution, celle de la promenade.

const SIZES = [
  { stars: 8, lines: 10, kinds: 1, luck: 0.3, head: ['Le Petit', 'La Petite'] },
  { stars: 11, lines: 15, kinds: 2, luck: 0.08, head: null },
  { stars: 15, lines: 22, kinds: 3, luck: 0.03, head: ['Le Grand', 'La Grande'] },
];
export const KINDS = ['way', 'double', 'key', 'twins', 'turn', 'hours'];
const THINGS = 'Homard Parapluie Trombone Escargot Hérisson Cornichon Tabouret Radis Bigorneau Chapeau Tire-bouchon Lampadaire Pélican Violoncelle Brochet|Théière Baignoire Chaussette Moustache Brouette Cafetière Casserole Pantoufle Girafe Enclume Clarinette Locomotive Passoire Trompette Échelle'.split('|').map((l) => l.split(' '));
const MANNERS = [['renversé', 'renversée'], ['endormi', 'endormie'], ['distrait', 'distraite'], ['boiteux', 'boiteuse'], ['volant', 'volante'], ['étonné', 'étonnée'], ['perdu', 'perdue'], ['pressé', 'pressée'], ['invisible', 'invisible'], ['à roulettes', 'à roulettes'], ['du Nord', 'du Nord'], ['en vacances', 'en vacances'], ['de travers', 'de travers'], ['sans fin', 'sans fin'], ['du dimanche', 'du dimanche']];
const PAINTS = ['#f0b84e', '#e0654f', '#5fa8dc', '#4fb8a2', '#a58be0', '#cfe4ee', '#d9a066'];

function christen(rng, head) {
  const she = rng() < 0.5 ? 1 : 0;
  const thing = rng.pick(THINGS[she]);
  const first = head ? `${head[she]} ` : /^[EÉH](?!om|ér)/.test(thing) ? 'L’' : ['Le ', 'La '][she];
  return `${first}${thing} ${rng.pick(MANNERS)[she]}`;
}

const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
// À quelle distance `p` passe du trait [a, b].
export function away(p, a, b) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k);
}

// Sans doigt : l'étoile que montre une flèche. `ways` : là où un trait peut mener, sinon toutes. La même flèche une seconde
// fois montre la suivante du même côté.
export function aimed(stars, from, [dx, dy], ways = null, was = -1) {
  const list = [];
  for (const i of ways ?? stars.keys()) {
    if (i === from || list.some((s) => s.i === i)) continue;
    const [x, y] = [stars[i][0] - stars[from][0], stars[i][1] - stars[from][1]];
    const long = Math.hypot(x, y);
    const straight = (x * dx + y * dy) / long;
    if (straight > 0.3) list.push({ i, cost: ways ? -straight : long / straight ** 2 });
  }
  list.sort((a, b) => a.cost - b.cost);
  const now = ways ? list.findIndex((s) => s.i === was) : -1;
  return list[(now + 1) % list.length]?.i ?? was;
}

function sow(rng, many) {
  const cells = rng.shuffle([...Array(25).keys()]).slice(0, many);
  return cells.map((c) => [10 + (c % 5) * 20 + rng.range(-6, 6), 10 + Math.floor(c / 5) * 20 + rng.range(-6, 6)]);
}
// Les fils entre voisines, sans qu'aucun en croise un autre ni frôle une étoile.
function threads(stars) {
  const all = [];
  for (let a = 0; a < stars.length; a++) for (let b = a + 1; b < stars.length; b++) all.push([a, b, Math.hypot(stars[a][0] - stars[b][0], stars[a][1] - stars[b][1])]);
  const out = [];
  for (const [a, b, long] of all.sort((x, y) => x[2] - y[2])) {
    if (long > 52) break;
    if (stars.some((p, i) => i !== a && i !== b && away(p, stars[a], stars[b]) < 6)) continue;
    if (out.some(([c, d]) => cross(stars[a], stars[b], stars[c], stars[d]))) continue;
    out.push([a, b]);
  }
  return out;
}

// Le dessin prend toute la place qu'on lui donne.
function spread(stars) {
  const [xs, ys] = [stars.map(([x]) => x), stars.map(([, y]) => y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(1.5, 88 / Math.max(x1 - x0, y1 - y0));
  return stars.map(([x, y]) => [50 + (x - (x0 + x1) / 2) * k, 50 + (y - (y0 + y1) / 2) * k]);
}

function wander(rng, size, kinds) {
  const { stars: many, lines: want } = size;
  const stars = sow(rng, many);
  const net = threads(stars);
  const jump = stars.map(() => -1);
  if (kinds.includes('twins')) {
    // Deux étoiles qui se tournent le dos.
    const far = [...stars.keys()].flatMap((a) => [...stars.keys()].filter((b) => b > a && Math.hypot(stars[a][0] - stars[b][0], stars[a][1] - stars[b][1]) > 55).map((b) => [a, b]));
    if (!far.length) return null;
    const [a, b] = rng.pick(far);
    [jump[a], jump[b]] = [b, a];
  }
  const lines = [];
  const steps = []; // { line, from, to }
  const visits = stars.map(() => 0);
  const taken = new Set();
  let at = rng.int(0, stars.length - 1);
  const home = at;
  visits[at]++;
  while (steps.length < want) {
    const near = net.filter((t, i) => !taken.has(i) && t.includes(at));
    if (!near.length) break;
    // Plutôt vers une étoile encore seule.
    const lone = near.filter(([a, b]) => !visits[a === at ? b : a]);
    const pick = rng.pick(lone.length && rng() < 0.7 ? lone : near);
    const to = pick[0] === at ? pick[1] : pick[0];
    taken.add(net.indexOf(pick));
    const twice = kinds.includes('double') && steps.length > 1 && jump[to] < 0 && jump[at] < 0 && lines.filter((l) => l.most > 1).length < 3 && rng() < 0.28;
    const line = lines.push({ a: at, b: to, most: twice ? 2 : 1, way: false, turn: false, key: -1, twin: -1 }) - 1;
    steps.push({ line, from: at, to });
    visits[to]++;
    if (twice) steps.push({ line, from: to, to: at }); // aller et retour
    else at = jump[to] >= 0 ? jump[to] : to;
  }
  if (steps.length < want - 1) return null;
  if (jump.some((j, i) => j >= 0 && !visits[i] && !visits[j])) return null;
  const free = () => rng.shuffle([...lines.keys()]).filter((i) => lines[i].most === 1 && !lines[i].way && !lines[i].turn && lines[i].key < 0);
  const stepOf = (i) => steps.findIndex((s) => s.line === i);
  if (kinds.includes('key')) {
    for (const i of free().filter((n) => stepOf(n) > want * 0.45).slice(0, 2)) {
      const early = steps.slice(1, stepOf(i) - 1).map((s) => s.to).filter((s) => s !== lines[i].a && s !== lines[i].b && s !== home && jump[s] < 0);
      if (early.length) lines[i].key = rng.pick(early);
    }
  }
  for (const [kind, share] of [['way', 0.3], ['turn', 0.32]]) {
    if (!kinds.includes(kind)) continue;
    for (const i of free().slice(0, Math.round(lines.length * share))) {
      lines[i][kind] = true;
      if (kind === 'turn' && stepOf(i) % 2) [lines[i].a, lines[i].b] = [lines[i].b, lines[i].a];
    }
  }
  const hours = {};
  if (kinds.includes('hours')) {
    for (const k of [0.4, 0.75].slice(0, want > 12 ? 2 : 1)) {
      const step = Math.round(steps.length * k) + rng.int(-1, 1);
      if (!Object.values(hours).includes(steps[step - 1].to)) hours[step] = steps[step - 1].to;
    }
  }
  // Les étoiles où l'on n'est jamais passé s'éteignent.
  const kept = [...stars.keys()].filter((i) => visits[i] || (jump[i] >= 0 && visits[jump[i]]));
  const now = (i) => (i < 0 ? -1 : kept.indexOf(i));
  for (const l of lines) Object.assign(l, { a: now(l.a), b: now(l.b), key: now(l.key) });
  for (const h of Object.keys(hours)) hours[h] = now(hours[h]);
  return { stars: spread(kept.map((i) => stars[i])), lines, jump: kept.map((i) => now(jump[i])), hours };
}

// Les petits triangles fermés se colorent, comme un vitrail.
function glaze(rng, { stars, lines }) {
  const tied = (a, b) => lines.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  const out = [];
  for (let a = 0; a < stars.length; a++) for (let b = a + 1; b < stars.length; b++) for (let c = b + 1; c < stars.length; c++) if (tied(a, b) && tied(b, c) && tied(a, c)) out.push({ path: [a, b, c], color: rng.pick(PAINTS) });
  return out;
}

export function chanceSky(seed, size = 1) {
  const rng = makeRng(mixSeed(seed, size + 1));
  const rule = SIZES[size];
  const kinds = rng.shuffle(KINDS).slice(0, rule.kinds);
  let best = null;
  for (let k = 0, good = 0; k < 200 && good < 12; k++) {
    const sky = wander(rng, rule, kinds);
    if (!sky) continue;
    good++;
    Object.assign(sky, { id: `hasard-${size}-${seed}`, across: null, dots: [], fills: [] });
    const ease = luck(sky, 160, seed);
    if (!best || ease < best.ease) best = { sky, ease };
    if (ease < rule.luck) break;
  }
  const { sky } = best;
  return Object.assign(sky, { size, seed, kinds, name: christen(rng, rule.head), fills: glaze(rng, sky) });
}
