// La Mer de sable : les navires y roulent. Éclairé, un navire creuse un sillon ; dans le noir, les autres le suivent
// dans le sens où il a été tracé, jusqu'à ce que le vent l'efface. Les sables mouvants avalent qui s'y attarde.
import { ISLAND_R, PORT, dist, toward } from './space.js';

export const TRACK_LIFE = 17; // secondes avant qu'un sillon s'efface
export const MIRE_R = 6.8; // rayon des sables mouvants
export const MIRE_TIME = 5.2; // secondes avant qu'ils avalent un navire laissé dans le noir
const STEP = 1.7; // distance entre deux points d'un sillon
const LINK = 5; // au-delà, le sillon est coupé
const FIND = 4.4; // distance à laquelle un navire perdu remarque un sillon
const HOLD = 7; // distance à laquelle il garde celui qu'il suit
const LOOK = 4; // il vise quelques points plus loin

const linked = (pts, i) => i + 1 < pts.length && dist(pts[i], pts[i + 1]) < LINK;

// `from` avance en creusant. `fake` : le sillon d'un mirage, qui mène aux écueils.
export function carve(n, from, fake = false) {
  let track = null;
  for (const t of n.tracks) if (t.from === from.id) track = t;
  const last = track?.pts.at(-1);
  if (last && dist(last, from) < STEP) return;
  if (!last || dist(last, from) > LINK * 1.5) n.tracks.push(track = { id: n.nextId++, from: from.id, fake, pts: [] });
  track.pts.push({ x: from.x, y: from.y, t: 1 });
}

export function stepTracks(n, dt) {
  const fade = dt / (TRACK_LIFE * n.mods.track * (n.plan.sky.track ?? 1));
  const rooted = n.special?.holds; // dans les fleurs, le vent n'efface rien
  for (const track of n.tracks) {
    for (const p of track.pts) if (!rooted?.(n, p)) p.t -= fade;
    if (track.pts.some((p) => p.t <= 0)) track.pts = track.pts.filter((p) => p.t > 0);
  }
  n.tracks = n.tracks.filter((track) => track.pts.length);
}

// Le point de sillon le plus proche : { track, i, d }, ou null. `skip` : ce que l'on a creusé soi-même.
export function nearestPoint(n, o, reach, { skip = 0, keep = 0, real = false } = {}) {
  let best = null;
  for (const track of n.tracks) {
    if (track.from === skip || (real && track.fake)) continue;
    const kept = track.id === keep;
    for (let i = 0; i < track.pts.length; i++) {
      const d = dist(track.pts[i], o);
      if (d < (kept ? Math.max(reach, HOLD) : reach) && (!best || d - (kept ? 3 : 0) < best.score)) best = { track, i, d, score: d - (kept ? 3 : 0) };
    }
  }
  return best;
}

// Le cap à prendre pour suivre un sillon à partir d'un de ses points.
export function along(o, { track, i }) {
  const { pts } = track;
  let k = i;
  while (k < i + LOOK && linked(pts, k)) k++;
  if (k > i) return toward(o, pts[k]);
  // Au bout, on continue tout droit.
  return i > 0 && linked(pts, i - 1) ? toward(pts[i - 1], pts[i]) : null;
}

// Un navire dans le noir suit le sillon qu'il croise. Renvoie son cap, ou null.
export function follow(n, s) {
  const spot = nearestPoint(n, s, FIND, { skip: s.id, keep: s.track });
  const h = spot && along(s, spot);
  if (h === null || h === undefined || (spot.i === spot.track.pts.length - 1 && spot.track.id !== s.track)) {
    s.track = 0;
    s.leader = 0;
    return null;
  }
  if (s.track !== spot.track.id) n.emit('sillon', { x: s.x, y: s.y, id: s.id, track: spot.track.id, fake: spot.track.fake });
  s.track = spot.track.id;
  s.leader = spot.track.from;
  s.fooled = spot.track.fake;
  // La Route de la soie : chaque passage ravive le sillon.
  if (n.mods.silk && !s.fooled) for (let i = Math.max(0, spot.i - 2); i <= spot.i; i++) spot.track.pts[i].t = Math.max(spot.track.pts[i].t, 0.8);
  return h;
}

// Il ne monte pas sur celui qui creuse devant lui.
export function behind(n, s, v) {
  const lead = s.leader && n.ships.find((o) => o.id === s.leader && o.state === 'sail');
  return lead && dist(lead, s) < lead.r + s.r + 3.5 ? Math.min(v, lead.v * 0.85) : v;
}

// Efface les sillons autour d'un point. Renvoie le nombre de points perdus.
export function wipe(n, o, r) {
  let lost = 0;
  for (const track of n.tracks) {
    const kept = track.pts.filter((p) => dist(p, o) >= r);
    lost += track.pts.length - kept.length;
    if (kept.length < track.pts.length) track.pts = kept;
  }
  return lost;
}

// Des sables mouvants au large, jamais sur la route directe du port.
export function makeMires(n, count) {
  const { rand } = n;
  for (let i = 0; i < 600 && n.mires.length < count; i++) {
    const p = { x: rand.range(-n.hw + 9, n.hw - 9), y: rand.range(-n.hh + 11, n.hh - 11) };
    if (Math.hypot(p.x, p.y) < ISLAND_R + 16 || dist(p, PORT) < 24) continue;
    if (n.reefs.some((o) => dist(o, p) < o.r + MIRE_R * 0.7) || n.mires.some((o) => dist(o, p) < 30)) continue;
    addMire(n, p);
  }
}
export const addMire = (n, p, r = MIRE_R) => n.mires.push({ id: n.nextId++, x: p.x, y: p.y, r });

// Secondes avant d'être avalé.
export const mireLeft = (n, s) => (s.stuck ? Math.max(0, MIRE_TIME * n.mods.mire - s.mire) : 99);

// Un navire pris dans les sables mouvants : la lumière l'aide à s'en tirer. Renvoie vrai s'il a sombré.
export function stepMire(n, s, dt) {
  const was = s.stuck;
  s.stuck = !s.tow && !s.pass && n.mires.some((o) => dist(o, s) < o.r * 0.94);
  if (!s.stuck) {
    s.mire = Math.max(0, s.mire - dt * 1.6);
    return false;
  }
  if (!was) n.emit('enlise', { x: s.x, y: s.y, id: s.id });
  s.mire += dt * (s.lit ? 0.2 : 1);
  if (mireLeft(n, s) > 0) return false;
  n.sink(s, 'sables');
  return true;
}
