// « Le tour » : une mer dessinée à l'atelier, vue du pont de la Bernique. On entre par l'arrivée qu'on y a posée, la lumière mène
// autour de l'île entre les récifs du dessin, et l'on finit au port. La conduite est dans helm.js, l'écran de fin dans atelier.js.
import { SQUARE, allowed, PIECES, sizeOf, spotOf } from './plans.js';
import { WEATHER } from './seas.js';
import { edgeAt } from './trials.js';
import { BUOYS, along } from './channel.js';
import { PASSAGES } from './passages.js';
import { addVent } from './sky.js';
import { addMire } from './dunes.js';
import { addBell } from './tides.js';
import { TAU, clamp, dist } from './space.js';
import { makeRng, mixSeed } from './rng.js';

const RAD = Math.PI / 180;
export const GROW = 2; // la mer est deux fois plus grande que sur le plan
export const FIELD = SQUARE.hw * GROW; // la moitié de son côté
const WIDER = { recif: 1.5, balise: 1.5, toit: 1.5, iceberg: 1.4, tourbillon: 1.25 };
const HARD = ['recif', 'balise', 'toit', 'iceberg', 'cloche'];
const LURES = ['colonne', 'porte']; // la route aime y passer
const NEED = 5.6; // la place qu'il faut à la Bernique, de chaque côté de la route
const EASY = 10; // celle qu'on préfère lui laisser
const COMPANY = 20; // et jusqu'où un récif tient compagnie : la route le longe volontiers

// Les objets du plan, à leur place dans la grande mer.
function thingsOf(plan) {
  const list = [];
  for (const piece of plan.pieces) {
    const [kind] = piece;
    if (PIECES[kind].edge) continue;
    const p = spotOf(piece, SQUARE);
    const r = sizeOf(piece);
    if (allowed(kind, p, r)) list.push({ kind, x: p.x * GROW, y: p.y * GROW, r: r * (WIDER[kind] ?? 1) });
  }
  return list;
}
// Ce que la route évite. Un tourbillon se frôle : son bord donne de l'élan.
const wallsOf = (things) => things.filter((o) => HARD.includes(o.kind) || o.kind === 'mire' || o.kind === 'tourbillon').map((o) => (o.kind === 'tourbillon' ? { ...o, r: 3.2 } : o));

// --- La route ----------------------------------------------------------------------------

const TURN = 5; // degrés entre deux points
const RINGS = 17; // à combien de distances de l'île elle peut passer
const NEAR = 43; // au plus près
const FAR = 112; // et au plus loin
const LAST = 34; // degrés avant le port : là, on quitte la ronde

// D'où l'on vient, et dans quel sens on tourne : un tour au moins, un tour et demi au plus.
function swing(plan, rand) {
  const door = plan.pieces.find(([kind]) => kind === 'arrivee');
  const from = door ? door[1] : (rand.range(200, 340) + 360) % 360;
  const [right, left] = [(90 - from + 720) % 360, (from - 90 + 720) % 360];
  const way = right < left ? 1 : right > left ? -1 : rand.sign();
  return { from, way, sweep: 360 + Math.min(right, left) - LAST };
}

// La fin : du dernier point de la ronde jusqu'entre les jetées.
function homeward(p) {
  const out = [];
  const bend = { x: 0, y: Math.max(52, p.y * 0.98) };
  const lane = { x: 0, y: 33 };
  for (let k = 0; k <= 1; k += 0.1) {
    const [a, b, c] = [(1 - k) ** 2, 2 * k * (1 - k), k * k];
    out.push({ x: a * p.x + b * bend.x + c * lane.x, y: a * p.y + b * bend.y + c * lane.y });
  }
  return [...out, { x: 0, y: 26 }, { x: 0, y: 20 }];
}

// Ce que coûte un passage : trop près d'un récif, cher ; au ras d'une porte d'étoiles, moins que rien.
function weigh(p, walls, lures) {
  let sum = 0;
  for (const o of walls) {
    const gap = dist(o, p) - o.r;
    if (gap < EASY) sum += (EASY - gap) * 0.7 + (gap < NEED + 1 ? 50 + 30 * (NEED + 1 - gap) : 0);
    else if (gap < COMPANY) sum -= 0.9 * Math.sin(((gap - EASY) / (COMPANY - EASY)) * Math.PI);
  }
  for (const o of lures) sum -= 1.4 * Math.max(0, 14 - dist(o, p));
  return sum;
}

// Le chemin le moins cher d'un bord au port, angle par angle : il serpente, et se glisse entre les récifs.
function thread(plan, walls, lures, rand) {
  const { from, way, sweep } = swing(plan, rand);
  const steps = Math.round(sweep / TURN);
  const waves = [rand.range(0, TAU), rand.range(0, TAU)];
  const at = (i, j) => {
    const deg = from + (way * sweep * i) / steps;
    const edge = edgeAt({ hw: FIELD, hh: FIELD }, deg, -9);
    const d = NEAR + ((Math.min(FAR, Math.hypot(edge.x, edge.y)) - NEAR) * j) / (RINGS - 1);
    return { x: Math.cos(deg * RAD) * d, y: Math.sin(deg * RAD) * d };
  };
  const want = (i) => {
    const k = i / steps;
    const sway = 0.2 * Math.sin(k * 3.1 * TAU + waves[0]) + 0.09 * Math.sin(k * 7.3 * TAU + waves[1]);
    return (RINGS - 1) * clamp(0.78 - 0.56 * k + sway * Math.min(1, k * 6, (1 - k) * 5), 0, 1);
  };
  let cost = Array.from({ length: RINGS }, (_, j) => (j === RINGS - 1 ? 0 : 1e6));
  const trail = [];
  for (let i = 1; i <= steps; i++) {
    const back = [];
    cost = cost.map((_, j) => {
      const here = weigh(at(i, j), walls, lures) + 0.5 * (j - want(i)) ** 2;
      let [best, pick] = [Infinity, j];
      for (let q = Math.max(0, j - 2); q <= Math.min(RINGS - 1, j + 2); q++) {
        const c = cost[q] + 2.2 * (j - q) ** 2;
        if (c < best) [best, pick] = [c, q];
      }
      back[j] = pick;
      return best + here;
    });
    trail.push(back);
  }
  const ends = cost.map((c, j) => c + homeward(at(steps, j)).reduce((sum, p) => sum + weigh(p, walls, []), 0) + 3 * Math.max(0, Math.hypot(at(steps, j).x, at(steps, j).y) - 72));
  let j = ends.indexOf(Math.min(...ends));
  const line = [];
  for (let i = steps; i >= 0; i--) {
    line.unshift(at(i, j));
    if (i) j = trail[i - 1][j];
  }
  const round = [...line, ...homeward(line.at(-1)).slice(1)];
  // On lisse les marches d'une distance à l'autre.
  return round.map((p, i) => {
    const near = round.slice(Math.max(0, i - 2), i + 3);
    return i < 2 || i > round.length - 6 ? p : { x: near.reduce((sum, q) => sum + q.x, 0) / near.length, y: near.reduce((sum, q) => sum + q.y, 0) / near.length };
  });
}

// Des coins arrondis, puis un point tous les deux mètres environ, comme dans un chenal.
function smooth(line) {
  let pts = line;
  for (let k = 0; k < 3; k++) {
    pts = [pts[0], ...pts.slice(1).flatMap((q, i) => {
      const p = pts[i];
      return [{ x: p.x * 0.75 + q.x * 0.25, y: p.y * 0.75 + q.y * 0.25 }, { x: p.x * 0.25 + q.x * 0.75, y: p.y * 0.25 + q.y * 0.75 }];
    }), pts.at(-1)];
  }
  const out = [{ ...pts[0], s: 0 }];
  for (const p of pts) {
    const last = out.at(-1);
    const d = dist(last, p);
    if (d >= 2) out.push({ ...p, s: last.s + d });
  }
  return { pts: out, length: out.at(-1).s };
}

// Un récif posé en travers s'écarte juste assez pour laisser passer la Bernique ; coincé entre deux passages, il rapetisse.
function makeWay(o, path) {
  const near = () => path.pts.reduce((best, p) => (dist(p, o) < dist(best, o) ? p : best));
  for (let k = 0; k < 4; k++) {
    const p = near();
    const d = dist(p, o);
    const lack = o.r + NEED - d;
    if (lack <= 0) return;
    const a = d > 0.01 ? Math.atan2(o.y - p.y, o.x - p.x) : Math.atan2(o.y, o.x);
    o.x += Math.cos(a) * (lack + 0.05);
    o.y += Math.sin(a) * (lack + 0.05);
  }
  o.r = clamp(dist(near(), o) - NEED, 1.8, o.r);
}

// Vu du pont, un récif du plan est tout un caillou : le gros rocher, et des petits autour, jamais sur la route.
function scatter(things, path, rand) {
  const out = [];
  for (const o of things) {
    if (o.kind !== 'recif' && o.kind !== 'toit') continue;
    for (let i = 0, from = rand.range(0, TAU); i < 3; i++) {
      const r = rand.range(1.9, 3.3);
      const a = from + (i / 3) * TAU + rand.range(-0.5, 0.5);
      const d = o.r + r + rand.range(1.5, 7);
      const p = { kind: o.kind, x: o.x + Math.cos(a) * d, y: o.y + Math.sin(a) * d, r };
      if (path.pts.some((q) => dist(q, p) < r + NEED + 0.6) || [...things, ...out].some((q) => dist(q, p) < r + q.r * 0.8) || Math.hypot(p.x, p.y) < 36) continue;
      out.push(p);
    }
  }
  return out;
}

// Les bouées, tantôt sur la route, tantôt là où il faut oser, jamais contre un récif.
function strew(path, walls, rand) {
  const clear = (p) => walls.every((o) => dist(o, p) > o.r + 5.4) && Math.hypot(p.x, p.y) > 34;
  return Array.from({ length: BUOYS }, (_, i) => {
    const s = path.length * (0.06 + (0.86 * i) / (BUOYS - 1));
    const off = rand.sign() * (i % 3 === 2 ? rand.range(8, 10.5) : rand.range(0, 4.5));
    const { x, y } = [off, -off, off / 2, -off / 2, 0].map((d) => along(path, s, d)).find(clear) ?? along(path, s);
    return { id: i + 1, s, x, y, lit: false, glow: 0, passed: false };
  });
}

// --- Ce qui arrive en route -------------------------------------------------------------------

const MEETS = ['naufrage', 'baleine', 'filou'];
const OWN = { narval: 'ruee', djinn: 'trombe' };
const SWARM = 2; // autant d'ombres, et elles viennent en meute
const EVENTS = 6;

// Le ciel choisi sur le plan amène ses ennuis, et chaque monstre invité vient une fois ou deux.
function scenesOf(plan, things, path, rand) {
  const sky = WEATHER[plan.sky];
  const kinds = [];
  if (plan.sea === 'ciel' && (sky.push || sky.storm)) kinds.push(['rafale'], ['rafale']);
  if (plan.sea === 'feu' && (sky.bombs || sky.ash)) kinds.push(['pluie'], ['pluie']);
  if (plan.sea === 'bout') kinds.push(['panne']);
  if (sky.ice || sky.melt) kinds.push(['glacons']);
  if (sky.cracks) kinds.push(['fente'], ['fente']);
  for (const [id, n] of Object.entries(plan.foes)) {
    if (id === 'ombre' && n >= SWARM) kinds.push(['meute']);
    for (let i = 0; i < Math.min(2, n); i++) kinds.push(OWN[id] ? [OWN[id]] : ['chasse', id]);
  }
  const list = rand.shuffle(kinds).slice(0, EVENTS);
  const scenes = list.map(([kind, prey], i) => ({ at: 0.13 + (0.7 * (i + rand.range(0.3, 0.7))) / list.length, kind, prey }));
  // Une fêlure du plan s'ouvre quand on arrive dessus.
  for (const o of things) {
    if (o.kind !== 'felure') continue;
    const p = path.pts.reduce((best, q) => (dist(q, o) < dist(best, o) ? q : best));
    if (dist(p, o) < 26) scenes.push({ at: Math.max(0.03, (p.s - 42) / path.length), kind: 'fente', where: { x: o.x, y: o.y } });
  }
  return scenes.sort((a, b) => a.at - b.at);
}

// Tout ce qu'il faut pour prendre la mer. Le même plan donne toujours le même tour.
export function lapOf(plan) {
  const rand = makeRng(mixSeed(plan.seed, 6100 + plan.pieces.length));
  const things = thingsOf(plan);
  const path = smooth(thread(plan, wallsOf(things), things.filter((o) => LURES.includes(o.kind)), rand));
  for (const o of things) if (HARD.includes(o.kind)) makeWay(o, path);
  things.push(...scatter(things, path, rand));
  return {
    path, things, buoys: strew(path, wallsOf(things), rand),
    spec: { seed: plan.seed, scenes: scenesOf(plan, things, path, rand), meets: rand.shuffle(MEETS).slice(0, 1 + (path.length > 560)), prey: undefined },
  };
}

// Le ciel du plan, tel qu'on le voit du pont. Ce qui gênait le gardien (la lumière plus étroite) ne concerne pas la barre.
export function lapSky(plan, swell) {
  const { rain = 0, snow = 0, ash = 0, dust = 0, mist = 0, aurora = 0, clear = false, full = false } = WEATHER[plan.sky];
  return { swell, spot: 1, clear, full, mist: mist * 0.5, ...(rain && { rain: rain * 0.7 }), ...(snow && { snow: snow * 0.7 }), ...(ash && { ash: ash * 0.7 }), ...(dust && { dust: dust * 0.6 }), ...(aurora && { aurora }) };
}

// --- La mer elle-même : ce que le plan y a posé, et ce que ça fait à une coque -----------------------

const GATE = 5.2; // on passe la porte d'aussi loin
const TOLL = 7.5; // et l'on fait sonner la cloche

export const LAP = {
  lay(n, helm) {
    const { sea } = helm;
    // Du plus proche au plus lointain, en tournant : deux voisins n'ont jamais le même numéro dans l'image (voir field.js).
    const round = [...helm.things].sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
    let pair = 0;
    for (const o of round) {
      if (o.kind === 'recif' || o.kind === 'balise' || o.kind === 'toit') {
        const reef = Object.assign(n.addReef(o.x, o.y, o.r), { buoy: o.kind === 'balise' });
        if (sea === 'ys') Object.assign(reef, { roof: o.kind === 'toit', under: false });
        if (sea === 'meca') Object.assign(reef, { spin: 0, wheel: undefined, way: reef.id % 2 ? 1 : -1 });
      } else if (o.kind === 'iceberg') Object.assign(n.addIce(o, o.r, 0), { vx: 0, vy: 0 });
      else if (o.kind === 'tourbillon') n.pools.push({ id: n.nextId++, x: o.x, y: o.y, r: o.r, spin: helm.rand.sign() });
      else if (o.kind === 'colonne') addVent(n, o);
      else if (o.kind === 'mire') addMire(n, o, o.r);
      else if (o.kind === 'cloche') addBell(n, o);
    }
    for (const o of helm.things) if (o.kind === 'porte') n.gates.push({ x: o.x, y: o.y, pair: pair++ >> 1, rest: 0 });
    if (n.gates.length % 2) n.gates.pop();
  },
  rocks: (n) => [...n.ice, ...n.bells.map((o) => ({ x: o.x, y: o.y, r: 1.6 }))],
  step(n, dt) {
    const { helm } = n;
    const { ship, sea } = helm;
    // Son sillage, pour le retrouver sur la carte à l'arrivée.
    if (!helm.trail || dist(helm.trail.at(-1), ship) > 3) (helm.trail ??= []).push({ x: ship.x, y: ship.y });
    let hit = sea === 'cap' || sea === 'glace' || sea === 'ys' ? null : PASSAGES[sea].step(n, dt);
    if (n.ice.length) PASSAGES.glace.step(n, dt);
    if (n.pools.length) hit = PASSAGES.ys.step(n, dt) ?? hit;
    if (sea === 'meca') for (const r of n.reefs) r.spin += (r.way * 1.1 * dt) / Math.max(1, r.r * 0.4);
    // Une porte d'étoiles ne mène plus ailleurs : elle lance.
    for (const g of n.gates) {
      g.rest = Math.max(0, g.rest - dt);
      if (g.rest > 0 || helm.act !== 'mer' || dist(g, ship) > GATE) continue;
      g.rest = 6;
      helm.gust = Math.max(helm.gust, 3.2);
      n.emit('porte', { x: g.x, y: g.y, to: n.gates.find((o) => o !== g && o.pair === g.pair) ?? g });
    }
    // Une cloche sonne au passage, et tout ce qui rôde s'enfuit.
    for (const o of n.bells) {
      o.rest = Math.max(0, o.rest - dt);
      if (o.rest > 0 || helm.act !== 'mer' || dist(o, ship) > TOLL) continue;
      o.rest = 9;
      for (const f of n.foes) if (dist(f, ship) < 44) f.hp = 0;
      n.emit('cloche', { x: o.x, y: o.y, id: o.id, reach: 26, heard: 0 });
    }
    return hit;
  },
};

// --- Ce qu'on garde ------------------------------------------------------------------------------------

const LAPS_MOST = 40;
// La signature d'une mer : la moindre retouche en fait une autre, et changer son nom n'y touche pas.
export function signOf({ sea, sky, foes, seed, pieces }) {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify([sea, sky, Object.entries(foes).sort(), seed, pieces])) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}
const enter = (book, id, { stars = 0, lit = 0, time = 0 }) => {
  const was = book[id];
  const better = !was || time < was.time;
  delete book[id]; // la dernière jouée passe en fin de livre
  book[id] = { stars: Math.max(was?.stars ?? 0, stars), lit: Math.max(was?.lit ?? 0, lit), time: Math.round((better ? time : was.time) * 10) / 10 };
  for (const old of Object.keys(book).slice(0, -LAPS_MOST)) delete book[old];
  return better;
};
// Garde le meilleur tour de cette mer. Renvoie vrai si c'est un record de temps.
export const logLap = (book, plan, lap) => lap.stars > 0 && enter(book, signOf(plan), lap);
// Les livres de deux appareils : le plus d'étoiles, le plus de bouées, le meilleur temps.
export function joinLaps(older, newer) {
  const book = { ...older };
  for (const [id, lap] of Object.entries(newer)) enter(book, id, lap);
  return book;
}
