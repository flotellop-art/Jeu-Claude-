// La photo de groupe : à la promenade, on appelle tout le monde, on se serre, et l'on ne bouge plus.
// Les règles, pendant la promenade (folk.js). Le déroulement est dans folkplay.js.
import { TAU, wrap } from './space.js';

const RUN = 3.4; // on accourt
const SOON = 6; // et personne ne met plus de temps que cela à venir, même de l'autre bout de l'île
const LATE = 9; // au pire, on se passe de lui
const COUNT = 3;
const AWAY = 1.2; // si l'on s'éloigne d'autant pendant qu'ils arrivent, c'est qu'on a changé d'avis
const APART = 0.72;
// Autour de nous, qui sommes au milieu du premier rang : [de côté, en arrière].
const ROWS = [[-0.95, 0.05], [0.95, 0.05], [-0.5, 0.95], [0.5, 0.95], [1.45, 0.9]];
const MAT = [-0.5, -0.8]; // le chat, devant
export const LENS = { back: 6.4, least: 3.6, high: 2.1 }; // l'appareil : son recul, le recul qu'il lui faut, sa hauteur

// Ce qu'ils en disent ensuite, une fois chacun.
export const REMARKS = {
  rosalie: 'J’ai souri ? Dis-moi que j’ai souri.',
  anselme: 'Au garde-à-vous, on est toujours net. Personne ne m’écoute.',
  nour: 'L’appareil a une petite fuite de lumière. Je ne la répare pas, elle est jolie.',
  barnabe: 'J’ai donné mon bon profil. L’autre est sous le bandeau.',
  yse: 'Le chat a bougé. C’est à cela qu’on reconnaît une bonne photo.',
  corbin: 'On me voit, dessus ? D’habitude, il n’y a que le chapeau.',
};

export class Group {
  // `still` : on n'appelle personne, on prend ce qu'il y a là. `front` : de quel côté regarder, si c'est décidé.
  // `half` : ce qu'on doit voir de part et d'autre du milieu.
  constructor(folk, { still = false, front, half = 2.15 } = {}) {
    const { hero, hiders, cat } = folk;
    Object.assign(this, { folk, still, half, spot: { x: hero.x, z: hero.z }, t: 0, left: COUNT + 0.6, said: COUNT + 1, state: 'viens', events: [] });
    const close = still ? [] : folk.floor.map((k) => folk.at(k)).filter((p) => Math.hypot(p.x - hero.x, p.z - hero.z) < 3 && Math.abs(p.y - hero.y) < 0.6);
    const turns = front === undefined ? Array.from({ length: 24 }, (_, i) => (i / 24) * TAU) : [front];
    const best = turns.map((a) => this.look(a, close)).reduce((p, q) => (q.good > p.good ? q : p));
    this.front = wrap(best.front);
    this.back = best.back;
    if (!this.room) return;
    if (folk.talker) folk.quit();
    folk.group = this;
    if (still) return;
    const free = [...best.seats];
    for (const o of hiders) {
      if (!free.length) break;
      const near = free.reduce((p, q) => (Math.hypot(q.x - o.x, q.z - o.z) < Math.hypot(p.x - o.x, p.z - o.z) ? q : p));
      free.splice(free.indexOf(near), 1);
      const path = folk.route(o, near);
      Object.assign(o, { seat: near, state: 'pose', path, pace: Math.max(RUN, long(o, path) / SOON), friend: null });
    }
    if (cat && best.mat) Object.assign(cat, { state: 'va', path: folk.route(cat, best.mat), stays: { way: this.front, pace: 0 } });
    if (cat?.stays) cat.stays.pace = Math.max(RUN, long(cat, cat.path) / SOON);
  }
  // Ce que donne la photo prise de ce côté : le recul qu'on a, les places, et ce que vaut l'ensemble.
  look(front, close) {
    const { hero, ground } = this.folk;
    const [c, s] = [Math.cos(front), Math.sin(front)];
    let back = 0;
    for (let d = 0.6; d <= LENS.back + 0.001; d += 0.2) {
      if (!ground.sees(lensAt(hero, front, d), { x: hero.x, z: hero.z, y: hero.y + 0.45 })) break;
      back = d;
    }
    const at = ([side, deep]) => ({ x: hero.x - c * deep - s * side, z: hero.z - s * deep + c * side });
    // Rien de ce qu'il y a devant ne doit cacher quelqu'un, pas même le chat.
    const eye = lensAt(hero, front, back);
    const seen = back < LENS.least ? [] : close.filter((p) => ground.sees(eye, { x: p.x, z: p.z, y: p.y + 0.3 }));
    const taken = [hero];
    let far = 0;
    const seat = (want) => {
      const [p, d] = seen.reduce((best, q) => {
        const gap = Math.hypot(q.x - want.x, q.z - want.z);
        return gap < best[1] && taken.every((o) => Math.hypot(o.x - q.x, o.z - q.z) > APART) ? [q, gap] : best;
      }, [null, Infinity]);
      if (!p) return null;
      taken.push(p);
      far += d;
      return p;
    };
    const seats = close.length ? ROWS.map((r) => seat(at(r))) : [];
    const missing = seats.filter((p) => !p).length;
    // Le phare dans le dos, si l'on peut.
    const tower = Math.cos(front - Math.atan2(hero.z, hero.x));
    return { front, back, seats: seats.filter(Boolean), mat: close.length ? seat(at(MAT)) : null, good: Math.min(back, 5.4) * 1.2 + tower * 1.3 - far * 0.9 - missing * 3 };
  }
  get room() {
    return this.back >= LENS.least;
  }
  // D'où la photo est prise, comme la caméra du monde l'entend (scene.js, `deck`).
  lens(wide) {
    const { hero } = this.folk;
    const eye = lensAt(hero, this.front, this.back);
    const drop = eye.y - (hero.y + 0.95);
    return { x: eye.x, y: eye.z, high: eye.y, yaw: wrap(this.front + Math.PI), pitch: -Math.atan2(drop, this.back), roll: 0, fov: (2 * Math.atan(this.half / Math.min(1, wide) / this.back) * 180) / Math.PI };
  }

  // Un gardien qui vient prendre la pose.
  sing(o, dt) {
    if (o.path.length) return void this.folk.tread(o, o.pace, dt);
    o.v = 0;
    o.h += wrap(this.front - o.h) * Math.min(1, dt * 8);
  }
  step(dt) {
    const { folk: { hero, hiders, cat }, spot } = this;
    if (this.state === 'fini') return;
    this.t += dt;
    if (Math.hypot(hero.x - spot.x, hero.z - spot.z) > AWAY) return this.stop('annule');
    if (hero.v < 0.3) hero.h = wrap(hero.h + wrap(this.front - hero.h) * Math.min(1, dt * 6));
    if (this.state === 'viens') {
      const ready = this.still || (hiders.every((o) => !o.seat || !o.path.length) && (!cat?.stays || cat.state === 'assis'));
      if (!ready && this.t < LATE) return;
      this.state = 'pose';
    }
    this.left -= dt;
    const n = Math.ceil(this.left);
    if (n < this.said && n > 0) this.events.push({ type: 'compte', n: (this.said = n) });
    if (this.left > 0) return;
    this.folk.shown = new Set(this.still ? [] : hiders.map((o) => o.id));
    this.stop('clic');
  }
  stop(type) {
    this.state = 'fini';
    this.events.push({ type });
  }
  // Chacun retourne à ses affaires.
  free() {
    const { folk } = this;
    folk.group = null;
    folk.hiders.forEach((o, i) => o.state === 'pose' && Object.assign(o, { seat: null, state: 'reste', path: null, left: 1.5 + i * 1.3, quiet: 1.5 + i * 2.5, way: o.h }));
    if (folk.cat?.stays && !this.still) Object.assign(folk.cat, { state: 'assis', v: 0, left: 5, stays: null });
  }
  takeEvents() {
    return this.events.splice(0);
  }
}

const lensAt = (hero, front, back) => ({ x: hero.x + Math.cos(front) * back, z: hero.z + Math.sin(front) * back, y: hero.y + LENS.high });
const long = (from, path) => path.reduce(([d, at], p) => [d + Math.hypot(p.x - at.x, p.z - at.z), p], [0, from])[0];
