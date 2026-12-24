// « Les rencontres du large » : ce qu'on croise à la barre, au long cours et dans la traversée du jour.
// Un géant qui coupe la route, un naufragé qui agite sa lampe, une baleine à suivre, un contrebandier à rattraper.
// `layEncounters` leur trouve une place une fois la route dressée ; helm.js les fait vivre ; l'image est dans encounterview.js.
import { clamp, dist, steer, wrap } from './space.js';
import { WIDE, along } from './channel.js';
import { makeRng, mixSeed } from './rng.js';

export const KINDS = ['geant', 'naufrage', 'baleine', 'filou'];
// Le géant de chaque mer. `gold` : ce qui montre où passer ; `half` : sa demi-longueur, `beam` : sa demi-largeur, une fois agrandi.
const LINER = { type: 'souveraine', name: 'Un paquebot', gold: 'l’eau est dorée', scale: 1.55, half: 19.4, beam: 5.4 };
const LINERS = {
  ciel: { type: 'palace', name: 'Un palace volant', gold: 'le nuage est doré', scale: 2.1, half: 17.5, beam: 6.4 },
  sable: { type: 'serail', name: 'Un hôtel sur roues', gold: 'le sable est doré', scale: 2.2, half: 16, beam: 6.2 },
  miroir: { type: 'opera', name: 'Un opéra flottant', gold: 'le verre est doré', scale: 2.2, half: 16.5, beam: 5.4 },
  meca: { type: 'boite', name: 'Un jouet géant', gold: 'l’eau est dorée', scale: 2.3, half: 15, beam: 6.2 },
};
export const linerOf = (sea) => LINERS[sea] ?? LINER;

const HAIL = 92; // un géant s'annonce d'aussi loin
const FLARE = 86; // et un naufragé, de là
const HAND = 6.4; // il attrape la main qu'on lui tend
const ASIDE = 9.5; // il dérive à cette distance de la route
const WAKE = 4.4; // demi-largeur du sillage de la baleine
const GAP = 21; // elle nage à cette distance devant l'étrave
const DUET = 4.5; // secondes dans son sillage pour qu'elle dise merci
const GRAB = 6.4; // on accroche le contrebandier

// Quelles rencontres, pour cette étape : les quatre passent avant de revenir, puis elles viennent par deux.
export function meetsOf({ seed, leg }) {
  if (leg < 1) return [];
  const order = makeRng(mixSeed(seed, 900)).shuffle(KINDS);
  return [order[(leg - 1) % 4], ...(leg > 8 ? [order[(leg + 1) % 4]] : [])];
}
export const meetsOn = (seed) => makeRng(mixSeed(seed, 900)).shuffle(KINDS).slice(0, 2);

// --- Leur place sur la route ----------------------------------------------------------------

const flipped = (p) => ({ x: -p.x, y: p.y, h: wrap(Math.PI - p.h) });
// La route de ce côté-ci du miroir, ou de l'autre.
const lane = (helm, s, off = 0, twin = helm.twin && helm.ship.x < 0) => along(twin ? helm.twin : helm.path, s, off);
const clearOf = (n, p, room) => n.wheels.every((q) => dist(q, p) > q.reach + 3 + room) && [...n.pools, ...n.mires].every((o) => dist(o, p) > o.r + room);
const sweep = (n, keep) => (n.reefs = n.reefs.filter((r) => r.wheel !== undefined || keep(r)));

const LAY = {
  // Il traverse d'un bord à l'autre, droit devant lui. On lui fait une clairière, assez large pour le contourner.
  geant(n, s, rand) {
    const { helm } = n;
    const at = along(helm.path, s);
    const liner = linerOf(helm.sea);
    if (n.wheels.some((q) => Math.abs(q.y - at.y) < q.reach + 3 + liner.beam && Math.abs(q.x) < WIDE) || !clearOf(n, at, 6)) return null;
    const side = rand.sign();
    const doors = helm.twin ? [at, flipped(at)] : [at];
    sweep(n, (r) => Math.abs(r.y - at.y) > liner.beam + r.r + 2.5 && doors.every((p) => dist(r, { x: p.x - side * 12, y: p.y }) > 23 + r.r * 0.6));
    return { x: at.x - side * 90, y: at.y, h: side > 0 ? 0 : Math.PI, v: 8, side, door: Math.abs(at.x) * (helm.twin ? 1 : Math.sign(at.x)), liner, r: liner.half };
  },
  naufrage(n, s, rand) {
    const { helm } = n;
    const buoy = helm.buoys.find((b) => b.s > s);
    const twin = !!helm.twin && Math.sign(buoy?.x ?? 1) !== Math.sign(along(helm.path, s).x);
    const first = rand.sign();
    for (const side of [first, -first]) {
      const p = lane(helm, s, side * ASIDE, twin);
      const mid = lane(helm, s, side * ASIDE * 0.5, twin);
      if (Math.abs(p.x) > helm.wide - 5 || !clearOf(n, p, 5)) continue;
      // Dans une mer dessinée, on n'ôte rien : il attend là où il y a de la place.
      if (helm.lap) {
        if (n.reefs.some((r) => dist(r, p) < r.r + 6 || dist(r, mid) < r.r + 4.5)) continue;
      } else sweep(n, (r) => dist(r, p) > r.r + 8.5 && dist(r, mid) > r.r + 7);
      return { x: p.x, y: p.y, h: rand.range(0, 6), v: 0 };
    }
    return null;
  },
  baleine: ({ helm }, s, rand) => (s < helm.path.length - 170 ? { x: 0, y: 0, h: 0, v: 9, sway: rand.range(0, 6), end: s + 128, trail: [], held: 0 } : null),
  filou: ({ helm }, s, rand) => (s < helm.path.length - 150 ? { x: 0, y: 0, h: 0, v: 9, sway: rand.range(0, 6), side: rand.sign(), lit: false } : null),
};

// Au milieu entre deux bouées, le plus loin possible de ce que la mer prépare déjà.
export function layEncounters(n) {
  const { helm } = n;
  const { buoys, path, spec } = helm;
  const rand = makeRng(spec.seed * 977 + 6);
  const busy = helm.scenes.map((c) => c.at * path.length + 34);
  helm.meets = [];
  for (const kind of spec.meets ?? []) {
    const calm = (s) => Math.min(...busy.map((b) => Math.abs(b - s)), 70);
    const places = buoys.slice(1).map((b, i) => (b.s + buoys[i].s) / 2).filter((s) => s > 118 && s < path.length - 80).sort((a, b) => calm(b) - calm(a));
    for (const s of places) {
      const it = calm(s) > 12 && LAY[kind](n, s, rand);
      if (!it) continue;
      helm.meets.push({ id: n.nextId++, kind, s, state: 'attend', age: 0, ...it });
      busy.push(s);
      break;
    }
  }
}

// --- En route -----------------------------------------------------------------------------------

// Ce qu'on y gagne : la coque réparée, un coup de corne, et si l'on ne manque de rien, un bel élan.
function prize(n, first) {
  const { helm } = n;
  const needs = { coque: n.lives < n.maxLives, corne: n.flash < n.mods.flashMax };
  const gift = needs[first] ? first : ['coque', 'corne'].find((k) => needs[k]) ?? 'elan';
  if (gift === 'coque') n.lives += 1;
  else if (gift === 'corne') n.flash = Math.min(n.mods.flashMax, n.flash + 1);
  helm.gust = Math.max(helm.gust, gift === 'elan' ? 3 : 1.2);
  return gift;
}
const come = (n, m, type, more) => {
  Object.assign(m, { state: 'la', age: 0, ...more });
  n.emit(type, { x: m.x, y: m.y, id: m.id });
};
const swimTo = (m, p, dt, k = 6) => {
  if (dist(m, p) > 0.05) m.h = steer(m.h, Math.atan2(p.y - m.y, p.x - m.x), k * dt);
  [m.x, m.y] = [p.x, p.y];
};

const LIVE = {
  geant(n, m, dt) {
    const { helm } = n;
    const { ship } = helm;
    const left = m.s - helm.s;
    if (m.state === 'attend') {
      if (left < HAIL) come(n, m, 'geant', { x: door(helm, m) - m.side * 74 });
      return;
    }
    // Il règle son allure pour couper la route sous le nez du bateau ; tout près, il ne change plus d'avis.
    const rest = (door(helm, m) + m.side * 13 - m.x) * m.side;
    if (left > 26 && rest > 0) m.v += clamp(clamp((rest * Math.max(6, ship.v)) / left, 4.5, 11.5) - m.v, -2.4 * dt, 2.4 * dt);
    m.x += m.side * m.v * dt;
    if (!m.done && ship.y < m.y) {
      m.done = true;
      const lead = (ship.x - m.x) * m.side;
      const gap = Math.abs(lead) - m.liner.half;
      if (!m.hit && gap < 16) {
        helm.gust = Math.max(helm.gust, 2.2);
        n.emit('sillage', { x: ship.x, y: ship.y, id: m.id, bold: lead > 0 });
      }
    }
    if (rest < -130) m.gone = true;
  },
  naufrage(n, m) {
    const { helm } = n;
    if (m.state === 'attend') {
      if (m.s - helm.s < FLARE) come(n, m, 'fusee');
    } else if (m.state === 'la') {
      if (dist(m, helm.ship) < HAND) {
        Object.assign(m, { state: 'sauf', gone: true });
        helm.guest = true;
        n.emit('repeche', { x: m.x, y: m.y, id: m.id, gift: prize(n, 'coque') });
      } else if (helm.s > m.s + 12) {
        m.state = 'seul';
        n.emit('tantpis', { x: m.x, y: m.y, id: m.id });
      }
    } else if (helm.s > m.s + 80) m.gone = true;
  },
  baleine(n, m, dt) {
    const { helm } = n;
    const { ship } = helm;
    const sway = (s) => 3 * Math.sin(s / 14 + m.sway);
    if (m.state === 'attend') {
      if (helm.s < m.s - 18) return;
      m.twin = helm.twin && ship.x < 0;
      m.at = helm.s + 30;
      const p = lane(helm, m.at, sway(m.at), m.twin);
      return void come(n, m, 'geyser', { x: p.x, y: p.y, h: p.h });
    }
    if (m.state === 'saut') {
      m.x += Math.cos(m.h) * 9 * dt;
      m.y += Math.sin(m.h) * 9 * dt;
      m.gone = m.age > 3;
      return;
    }
    // Elle reste juste devant l'étrave, et presse le pas quand on la rejoint.
    m.v += clamp(clamp(ship.v + (GAP - (m.at - helm.s)) * 0.9, 4, 17) - m.v, -9 * dt, 9 * dt);
    m.at += m.v * dt;
    swimTo(m, lane(helm, m.at, sway(m.at), m.twin), dt);
    const last = m.trail.at(-1);
    if (!last || dist(last, m) > 2) m.trail.push({ x: m.x, y: m.y, h: m.h });
    if (m.trail.length > 18) m.trail.shift();
    m.rides = helm.act === 'mer' && m.trail.some((p) => dist(p, ship) < WAKE);
    if (m.rides) {
      m.held += dt;
      helm.gust = Math.max(helm.gust, 0.3);
    }
    if (m.at < m.end && helm.act === 'mer') return;
    Object.assign(m, { state: 'saut', age: 0, rides: false, glad: m.held > DUET });
    n.emit('merci', { x: m.x, y: m.y, id: m.id, gift: m.glad ? prize(n, 'corne') : null });
  },
  filou(n, m, dt) {
    const { helm } = n;
    const { ship } = helm;
    const { pace } = helm.kit;
    // Il se faufile d'un bord à l'autre ; la lumière l'éblouit, et il ralentit.
    const weave = (s) => 4.4 * Math.sin(s / 10 + m.sway) + 15 * m.side * Math.exp(-m.age * 1.1);
    if (m.state === 'attend') {
      if (helm.s < m.s - 14) return;
      m.twin = helm.twin && ship.x < 0;
      m.at = helm.s + 31;
      const p = lane(helm, m.at, weave(m.at), m.twin);
      return void come(n, m, 'filou', { x: p.x, y: p.y, h: p.h });
    }
    if (m.state === 'file') {
      m.v = Math.min(17, m.v + 9 * dt);
      m.h = steer(m.h, m.away, 1.4 * dt);
      m.x += Math.cos(m.h) * m.v * dt;
      m.y += Math.sin(m.h) * m.v * dt;
      m.gone = m.age > 4.5;
      return;
    }
    m.lit = n.inLight(m, 1);
    m.v += clamp((m.at - helm.s > 38 ? 7 : m.lit ? 7 : 8.4) * pace - m.v, -5 * dt, 5 * dt);
    m.at += m.v * dt;
    swimTo(m, lane(helm, m.at, weave(m.at), m.twin), dt);
    const caught = helm.act === 'mer' && dist(m, ship) < GRAB;
    if (!caught && m.age < 24 && m.at < helm.path.length - 42) return;
    Object.assign(m, { state: 'file', age: 0, caught, away: (ship.x < m.x ? 0 : Math.PI) - (ship.x < m.x ? 0.5 : -0.5) });
    if (caught) n.emit('rattrape', { x: m.x, y: m.y, id: m.id, gift: prize(n, 'corne') });
    else n.emit('echappe', { x: m.x, y: m.y, id: m.id });
  },
};
// Où il coupe la route qu'on suit : dans le miroir, il y en a deux.
const door = (helm, m) => (helm.twin ? m.door * (helm.ship.x < 0 ? -1 : 1) : m.door);

export function stepEncounters(n, dt) {
  const { helm } = n;
  for (const m of helm.meets) {
    m.age += dt;
    LIVE[m.kind](n, m, dt);
  }
  if (helm.meets.some((m) => m.gone)) helm.meets = helm.meets.filter((m) => !m.gone);
}

// La muraille du géant : des ronds alignés d'un bout à l'autre de sa coque.
export function hullsOf(helm) {
  const walls = [];
  for (const m of helm.meets) {
    if (m.kind !== 'geant' || m.state !== 'la') continue;
    const { half, beam } = m.liner;
    const span = half - beam * 0.8;
    const many = Math.ceil(span / beam) * 2 + 1;
    for (let i = 0; i < many; i++) walls.push({ x: m.x + span * ((2 * i) / (many - 1) - 1), y: m.y, r: beam, vx: m.side * m.v, cause: 'geant', of: m });
  }
  return walls;
}
