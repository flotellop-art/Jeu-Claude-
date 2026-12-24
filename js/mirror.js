// La Mer miroir : l'eau s'y est figée, lisse comme du verre. La lumière du phare y a une jumelle, de l'autre côté de l'axe
// du port, et les navires suivent les deux. Le verre se fend ; la lumière le recolle avant qu'il s'ouvre.
import { ISLAND_R, PORT, dist, wrap } from './space.js';

export const TWIN = 0.85; // largeur du reflet, comparée à celle de la lumière
export const CRACK_R = 1.15; // demi-largeur d'une fêlure ouverte
export const RUN = 0.8; // secondes pour courir sur le verre
export const WARN = 6.5; // secondes avant de s'ouvrir
export const OPEN = 8; // secondes avant de se refermer toute seule
export const MEND = 0.9; // secondes de lumière pour la recoller
export const GOLD = 24; // secondes pendant lesquelles une fêlure recollée à l'or guide les navires
const LINK = 2.2; // distance entre deux points d'une fêlure
const LOOM = 2.4; // secondes avant l'ouverture où les équipages s'en écartent déjà

export const flip = (p) => ({ x: -p.x, y: p.y });
export const flipped = (h) => wrap(Math.PI - h);

// Le reflet de chaque lumière.
export const makeTwins = (beams) => beams.map((of) => ({ of, x: 0, y: 0, R: 0, held: false }));
export function placeTwins(n) {
  for (const t of n.twins) Object.assign(t, flip(t.of), { held: t.of.held, R: t.of.R * TWIN * n.mods.silver * (n.plan.sky.twin ?? 1) });
}
// Le reflet éclaire-t-il ce point ?
export const twinOn = (n, o, r = 0) => n.twins.some((t) => t.held && dist(o, t) < t.R + r);

// --- Les fêlures ------------------------------------------------------------------

const clear = (n, p, pad = 0) => Math.hypot(p.x, p.y) > ISLAND_R + 6 + pad && dist(p, PORT) > 13 + pad && Math.abs(p.x) < n.hw - 1 && Math.abs(p.y) < n.hh - 1;

// Une ligne brisée qui part de `from` dans la direction `h`. `quick` : elle s'ouvre presque aussitôt.
export function crack(n, from, h, length = 24, { quick = false } = {}) {
  const pts = [];
  let p = { x: from.x, y: from.y };
  for (let k = 0; k * LINK < length && clear(n, p); k++) {
    pts.push(p);
    h += n.rand.range(-0.5, 0.5);
    p = { x: p.x + Math.cos(h) * LINK, y: p.y + Math.sin(h) * LINK };
  }
  return pts.length > 3 ? addCrack(n, pts, quick) : null;
}
function addCrack(n, pts, quick) {
  const c = { id: n.nextId++, pts, age: quick ? WARN * n.mods.temper - 0.9 : 0, born: n.time, heal: 0, lit: false, open: false, gold: 0 };
  n.cracks.push(c);
  n.emit('fele', { x: pts[0].x, y: pts[0].y, id: c.id });
  return c;
}

function randomCrack(n) {
  const { rand } = n;
  const prey = n.ships.filter((s) => n.prey(s) && s.entered);
  for (let i = 0; i < 40; i++) {
    const s = prey.length && i < 10 && rand() < 0.5 ? rand.pick(prey) : null;
    const from = s
      ? { x: s.x + Math.cos(s.h) * s.v * 9 + rand.range(-8, 8), y: s.y + Math.sin(s.h) * s.v * 9 + rand.range(-8, 8) }
      : { x: rand.range(-n.hw + 6, n.hw - 6), y: rand.range(-n.hh + 8, n.hh - 8) };
    if (!clear(n, from, 5)) continue;
    const c = crack(n, from, rand.range(-Math.PI, Math.PI), rand.range(17, 28));
    if (!c) continue;
    // Une fêlure a souvent sa jumelle : le même geste recolle les deux.
    if (rand() < 0.6 && c.pts.every((p) => Math.abs(p.x) > 5)) addCrack(n, c.pts.map(flip), false);
    return;
  }
}

// Un endroit fragile, dans une mer dessinée : la même fêlure y revient toujours.
export function addFault(n, p) {
  const h = n.rand.range(-Math.PI, Math.PI);
  const half = (from, dir) => {
    const pts = [];
    let q = from;
    for (let k = 0; k < 5; k++) {
      dir += n.rand.range(-0.5, 0.5);
      q = { x: q.x + Math.cos(dir) * LINK, y: q.y + Math.sin(dir) * LINK };
      if (!clear(n, q)) break;
      pts.push(q);
    }
    return pts;
  };
  n.faults.push({ pts: [...half(p, h).reverse(), p, ...half(p, h + Math.PI)], at: 5 + n.faults.length * 3.5, id: 0 });
}
const AGAIN = 9; // secondes de répit avant qu'elle revienne

export function stepCracks(n, dt) {
  const { plan, rand } = n;
  for (const f of n.faults) {
    if (n.cracks.some((c) => c.id === f.id)) f.at = n.time + AGAIN;
    else if (n.time > f.at) f.id = addCrack(n, f.pts, false).id;
  }
  if (plan.cracks && n.time > n.nextCrack && n.boss?.state !== 'dead') {
    n.nextCrack = n.time + plan.cracks * rand.range(0.75, 1.25);
    randomCrack(n);
  }
  const warn = WARN * n.mods.temper;
  for (const c of n.cracks) {
    if (c.gold > 0) {
      c.gold -= dt;
      if (n.mods.kintsugi) guide(n, c);
      continue;
    }
    c.age += dt;
    c.lit = c.pts.some((p) => n.inLight(p));
    if (c.lit) c.heal += dt * n.mods.mend;
    if (c.heal >= MEND) {
      const mid = c.pts[Math.floor(c.pts.length / 2)];
      const points = Math.round((40 * n.scoreMul) / 10) * 10;
      n.score += points;
      [c.open, c.gold] = [false, n.mods.kintsugi ? GOLD : 1.6];
      n.emit('recolle', { x: mid.x, y: mid.y, id: c.id, points });
      continue;
    }
    if (!c.open && c.age > warn) {
      c.open = true;
      n.emit('fend', { x: c.pts[0].x, y: c.pts[0].y, id: c.id });
    }
  }
  n.cracks = n.cracks.filter((c) => (c.gold ? c.gold > 0 : c.age < warn + OPEN));
}

// Une fêlure recollée à l'or : le navire qui la croise dans le noir file droit au port.
function guide(n, c) {
  for (const s of n.ships) {
    if (!n.prey(s) || !s.entered || s.guide > 4 || !c.pts.some((p) => dist(p, s) < s.r + 1.6)) continue;
    s.guide = Math.max(s.guide, 6);
    n.emit('filon', { x: s.x, y: s.y, id: s.id });
  }
}

// Ce qui coule un navire : les fêlures ouvertes, et avec `soon` celles qui vont s'ouvrir.
export function gaps(n, soon = false) {
  const at = WARN * n.mods.temper - (soon ? LOOM : 0);
  return n.cracks.flatMap((c) => (c.gold > 0 || (!c.open && (!soon || c.age < at)) ? [] : c.pts.map((p) => ({ x: p.x, y: p.y, r: CRACK_R, crack: true }))));
}

// --- Les jumeaux --------------------------------------------------------------------

// Certains navires arrivent par deux, chacun de son côté du miroir : un seul geste les mène.
export function pairUp(n) {
  const { queue, plan, rand } = n;
  for (let i = 0; i + 1 < queue.length; i++) {
    if (rand() >= plan.pairs) continue;
    Object.assign(queue[i + 1], { at: queue[i].at, type: queue[i].type, twin: true });
    i++;
  }
}
const TOGETHER = 3; // secondes entre deux jumeaux qui rentrent ensemble
export function together(n, s) {
  if (!s.twin) return;
  const first = n.paired.get(s.twin);
  if (first === undefined) return void n.paired.set(s.twin, n.time);
  if (n.time - first > TOGETHER) return;
  const points = Math.round((120 * n.scoreMul) / 10) * 10;
  n.score += points;
  n.emit('jumeaux', { x: s.x, y: s.y, points });
}
