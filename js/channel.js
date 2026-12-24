// Le chenal que suit la lumière, dans « À la barre » : une ligne qui serpente du large jusqu'au port,
// ses bouées, et les rochers qui la bordent.
import { TAU, clamp, dist } from './space.js';
import { makeRng } from './rng.js';

export const LONG = 620; // du large jusqu'au port
export const WIDE = 56; // demi-largeur de la mer
export const START = LONG - 24;
export const BUOYS = 14;

// Un point tous les deux mètres, du large vers le port. `bends` : [ampleur, longueur] de deux méandres ; `aside` : à l'écart du milieu ;
// `from` : d'où l'on part.
export function channel({ seed, bends: [a, la, b, lb], aside = 0, from = START }) {
  const rand = makeRng(seed);
  const [p, q] = [rand.range(0, TAU), rand.range(0, TAU)];
  const pts = [];
  let s = 0;
  for (let y = from; y >= 20; y -= 2) {
    const calm = clamp((y - 40) / 60, 0, 1) * clamp((from - y) / 40, 0, 1); // on part et on arrive tout droit
    const x = calm * (aside + a * Math.sin((y / la) * TAU + p) + b * Math.sin((y / lb) * TAU + q));
    const last = pts.at(-1);
    if (last) s += Math.hypot(x - last.x, y - last.y);
    pts.push({ x, y, s });
  }
  return { pts, length: s };
}

// Le point du chenal à `s` mètres du départ, et son cap. `off` : à tant de mètres sur la droite.
export function along({ pts, length }, s, off = 0) {
  const at = clamp(s, 0, length - 0.01);
  let [lo, hi] = [0, pts.length - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].s <= at) lo = mid;
    else hi = mid;
  }
  const [p, q] = [pts[lo], pts[hi]];
  const k = (at - p.s) / (q.s - p.s || 1);
  const h = Math.atan2(q.y - p.y, q.x - p.x);
  return { x: p.x + (q.x - p.x) * k - Math.sin(h) * off, y: p.y + (q.y - p.y) * k + Math.cos(h) * off, h };
}

// À quelle distance du départ se trouve ce point, en cherchant autour de la dernière réponse.
export function progress(path, o, s) {
  let [best, near] = [s, Infinity];
  for (const p of path.pts) {
    if (p.s < s - 12 || p.s > s + 30) continue;
    const d = dist(p, o);
    if (d < near) [near, best] = [d, p.s];
  }
  return { s: best, off: near };
}

// Les bouées tantôt sur la route, tantôt à l'écart, là où il faut oser.
export function layBuoys(path, rand, count = BUOYS) {
  return Array.from({ length: count }, (_, i) => {
    const s = path.length * (0.07 + (0.86 * i) / (count - 1));
    const far = i % 3 === 2 ? rand.range(8.5, 11) : rand.range(0, 4.5);
    const { x, y } = along(path, s, rand.sign() * far);
    return { id: i + 1, s, x, y, lit: false, glow: 0, passed: false };
  });
}

// Des rochers de part et d'autre, jamais sur la route, ni sur une bouée, ni sur `free` : ce qui a déjà sa place.
// `walls` : combien le chenal en est bordé ; `more` : combien d'autres plus loin ; `room` : la place qu'on laisse au bateau.
export function layReefs(n, paths, buoys, rand, { free = [], walls = 1, more = 160, room = n.helm.kit.room } = {}) {
  const near = (path, x, y, r, gap) => path.pts.every((p) => Math.abs(p.y - y) > r + gap + 1 || dist(p, { x, y }) > r + gap);
  const fits = (x, y, r, gap) => Math.abs(x) < WIDE - 1 && y > 46 && y < LONG - 6 && paths.every((path) => near(path, x, y, r, gap))
    && buoys.every((b) => dist(b, { x, y }) > r + 6) && free.every((o) => dist(o, { x, y }) > o.r + r + 1.5) && n.reefs.every((o) => dist(o, { x, y }) > o.r + r + 0.6);
  for (const path of paths) for (let s = 26; s < path.length - 30; s += 9) {
    for (const side of [-1, 1]) {
      if (rand() > walls) continue;
      for (let i = 0; i < 6; i++) {
        const r = rand.range(2.4, 4.8);
        const p = along(path, s, side * (r + rand.range(room + 0.8, room + 6.4)));
        const [x, y] = [p.x + rand.range(-2, 2), p.y + rand.range(-3, 3)];
        if (!fits(x, y, r, room)) continue;
        n.addReef(x, y, r);
        break;
      }
    }
  }
  for (let i = 0; i < more; i++) {
    const [x, y, r] = [rand.range(-WIDE, WIDE), rand.range(50, LONG - 20), rand.range(2.6, 5.4)];
    if (fits(x, y, r, 13)) n.addReef(x, y, r);
  }
  n.reefs.sort((a, b) => a.y - b.y);
}
