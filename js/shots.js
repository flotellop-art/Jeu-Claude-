// Les prises de vue de « La fenêtre » : la caméra se promène toute seule autour de l'île, un plan après l'autre.
// Rien ici ne dessine : une prise rend une place, une direction et un objectif (`world.deck`).
import { VILLAGE } from './village.js';
import { makeRng } from './rng.js';
import { TAU, wrap } from './space.js';

// --- Les navires qui passent ---------------------------------------------------------------

const TYPES = {
  cap: ['voilier', 'barque', 'cargo', 'paquebot'], glace: ['voilier', 'barque', 'briseglace', 'paquebot'], feu: ['pirogue', 'voilier', 'jonque', 'paquebot'], ys: ['voilier', 'barque', 'thonier', 'paquebot'], bout: ['voilier', 'barque', 'cargo', 'paquebot'],
  ciel: ['ballon', 'avion', 'dirigeable', 'palace'], sable: ['felouque', 'char', 'roulotte', 'serail'], miroir: ['gondole', 'aviron', 'catamaran', 'opera'], meca: ['ferblanc', 'grenouille', 'tortillard', 'boite'],
};
// Un cercle par navire, les petits près de l'île, les gros au large : [type, rayon, vitesse, départ].
const LANES = [[1, 47, 1.7, 0.4], [0, 58, -2.4, 2.3], [2, 72, 2, 4.4], [1, 86, -1.8, 5.6], [3, 104, 2.6, 1.4], [0, 118, -2.6, 3.4]];
export function traffic(sea, t) {
  return LANES.map(([type, r, v, from], i) => {
    const a = from + (t * v) / r;
    return { id: -11 - i, type: TYPES[sea][type], x: Math.cos(a) * r, y: Math.sin(a) * r, h: a + (v > 0 ? 1 : -1) * (Math.PI / 2), r: 2, v: Math.abs(v), state: 'dock', bump: 0, bite: 0, held: 0 };
  });
}

// --- Les prises -------------------------------------------------------------------------------

const ease = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => a + (b - a) * u;
// De `from`, on regarde `to`. Une hauteur est toujours la troisième.
function aim(from, to, fov) {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  return { x: from[0], y: from[1], high: from[2], yaw: Math.atan2(dy, dx), pitch: Math.atan2(dz, Math.hypot(dx, dy)), fov, roll: 0 };
}
const ring = (a, r, high) => [Math.cos(a) * r, Math.sin(a) * r, high];
// Un peu de côté : la tour au tiers de l'image, et la mer pour le reste.
const beside = (a, d, high) => [-Math.sin(a) * d, Math.cos(a) * d, high];

// Face à un astre, la tour devant lui, un peu décalée. De plus près quand il est haut.
function behind(star, u, k, c) {
  const flat = Math.hypot(star[0], star[1]) || 1;
  const steep = star[2] / flat;
  const far = Math.max(36, Math.min(96, (c.lamp - 3) / Math.max(0.05, steep * 1.15))) * mix(0.94, 1.3, k[0]);
  const off = mix(0.27, 0.13, u) * (k[1] < 0.5 ? 1 : -1) * mix(0.9, 1.3, k[2]);
  const side = Math.atan2(star[1], star[0]);
  const yaw = side + off * 0.45; // l'astre d'un côté du milieu, la tour de l'autre
  const eye = ring(side + Math.PI + off, far, 3);
  return aim(eye, [eye[0] + Math.cos(yaw) * 60, eye[1] + Math.sin(yaw) * 60, 3 + 60 * Math.max(0.09, steep * 0.7)], 38);
}
// Le 24 au soir, jusqu'au matin.
export const isSleighNight = (d) => (d.getMonth() === 11 && d.getDate() === 24 && d.getHours() >= 16) || (d.getMonth() === 11 && d.getDate() === 25 && d.getHours() < 9);
// Le traîneau du 24 : d'un bord à l'autre du ciel, devant la lune si elle est levée, sinon vers le sud.
export function sleighPath(u, c, k = [0.5, 0, 0.5]) {
  const star = c.moon[2] > 0.09 ? c.moon : [0.2, -0.93, 0.3];
  const flat = Math.hypot(star[0], star[1]);
  const [dx, dy] = [star[0] / flat, star[1] / flat];
  const back = Math.atan2(-dy, -dx) + mix(0.42, 0.7, k[0]) * (k[1] < 0.5 ? 1 : -1);
  const eye = ring(back, mix(50, 82, k[2]), 3.5);
  const [far, side] = [150, (u - 0.5) * 210];
  return { eye, at: [eye[0] + dx * far - dy * side, eye[1] + dy * far + dx * side, 3.5 + (star[2] / flat) * far + 16 * (0.25 - (u - 0.5) ** 2) - 4], way: Math.atan2(dx, -dy) };
}

// `u` : où en est la prise, de 0 à 1. `k` : trois nombres au hasard, de 0 à 1. `c` : la lampe, les astres, l'heure de l'image, la mer,
// et `room`, la largeur de l'écran, de 0,35 debout à 1.
export const SHOTS = {
  // De loin, l'île entière.
  large: { secs: 24, cam(u, k, c) {
    const a = k[0] * TAU + (k[1] < 0.5 ? 1 : -1) * 0.34 * u;
    return aim(ring(a, 80, 8 + 7 * u), beside(a, (k[2] < 0.5 ? 9 : -9) * c.room, c.lamp * 0.6), 30);
  } },
  // Tout près de la lanterne.
  lanterne: { secs: 22, cam(u, k, c) {
    const a = k[0] * TAU + (k[1] < 0.5 ? 1 : -1) * 0.9 * u;
    return aim(ring(a, 17, c.lamp - 3 + 5 * u), beside(a, 1.5, c.lamp - 1), 42);
  } },
  // Au ras du quai, en avançant.
  quai: { secs: 22, cam(u, k, c) {
    const a = Math.PI / 2 + (k[0] - 0.5) * 0.9;
    return aim(ring(a, mix(48, 38, ease(u)), 2.8), [0, 6, mix(6, c.lamp * 0.62, u)], 40);
  } },
  // Au flanc d'un navire, avec l'île derrière.
  navire: { secs: 26, cam(u, k, c) {
    const s = traffic(c.sea, c.time)[[1, 2, 4, 0][Math.floor(k[0] * 4)]];
    const r = Math.hypot(s.x, s.y);
    const a = Math.atan2(s.y, s.x);
    const big = r > 100 ? 1.6 : 1;
    const lead = ((mix(-7, 7, u) * (k[1] < 0.5 ? 1 : -1)) / r) * big;
    return aim(ring(a + lead, r + 21 * big, 4.5 * big), [s.x, s.y, 3.2 * big], 38);
  } },
  // De la galerie, en suivant l'horizon.
  galerie: { secs: 26, cam(u, k, c) {
    const a = k[0] * TAU + (k[1] < 0.5 ? 1 : -1) * 0.8 * u;
    return aim(ring(a, 4.4, c.lamp + 0.2), ring(a, 90, c.lamp - 11), 46);
  } },
  // La lune, ou le soleil bas, qui passe derrière la tour. Quand il n'y a rien à voir, on saute la prise.
  lune: { secs: 26, when: (c) => c.dawn < 0.4 && c.moon[2] > 0.09, cam: (u, k, c) => behind(c.moon, u, k, c) },
  soleil: { secs: 28, when: (c) => c.dawn > 0.5 && c.sun && c.sun[2] > -0.01 && c.sun[2] < 0.22, cam: (u, k, c) => behind(c.sun, u, k, c) },
  // Le 24 au soir, quelqu'un passe devant la lune.
  traineau: { secs: 15, when: (c) => c.eve && c.dawn < 0.4, cam(u, k, c) {
    const { eye, at } = sleighPath(u, c, k);
    const cam = aim(eye, at, 40);
    const full = aim(eye, sleighPath(0.5, c, k).at, 40);
    return { ...cam, yaw: full.yaw + 0.55 * wrap(cam.yaw - full.yaw), pitch: full.pitch - 0.05 };
  } },
  // Comme un goéland.
  // De plus loin que les navires, l'île en bas et tout le ciel au-dessus : les deux minuits où l'on veille.
  veille: { secs: 300, when: (c) => c.vigil, cam(u, k, c) {
    const a = k[0] * TAU + mix(-0.12, 0.12, u);
    return aim(ring(a, 150, 6), [0, 0, 26], 25);
  } },
  oiseau: { secs: 24, cam(u, k) {
    const a = k[0] * TAU + (k[1] < 0.5 ? 1 : -1) * 0.7 * u;
    return aim(ring(a, mix(46, 58, u), mix(64, 40, ease(u))), [0, 3, 3], 40);
  } },
  // À la longue-vue, entre les vagues.
  vague: { secs: 24, cam(u, k, c) {
    const a = k[0] * TAU + 0.12 * (u - 0.5);
    return aim(ring(a, 150, 5), beside(a, mix(-7, 7, u) * c.room * (k[1] < 0.5 ? 1 : -1), c.lamp * 0.52), 13);
  } },
  // Devant une maison du village.
  village: { secs: 22, cam(u, k, c) {
    const spots = VILLAGE[c.sea];
    const [x, y] = spots[Math.floor(k[0] * spots.length)].at;
    const a = Math.atan2(y, x) + mix(-0.28, 0.28, u) * (k[1] < 0.5 ? 1 : -1);
    return aim(ring(a, Math.hypot(x, y) + 30, 13), [x * 0.4, y * 0.4, 8.5], 36);
  } },
  // Au village, de jour : quelqu'un va son chemin, et la caméra l'accompagne depuis la mer.
  gens: { secs: 20, when: (c) => c.dawn > 0.5 && !!c.mark, cam: (u, k, c) => follow(c.mark, u, k) },
};
function follow({ x, y, high, way, lift }, u, k) {
  const a = way + 0.24 * (u - 0.5) * (k[1] < 0.5 ? 1 : -1);
  return aim([x + Math.cos(a) * 9.5, y + Math.sin(a) * 9.5, high + 3 + lift], [x, y, high + 0.9], 38);
}
export const FADE = 1.1; // secondes pour s'éteindre, autant pour revenir
const STAY = 5; // prises sur une mer avant d'en changer
const LOST = 1.6; // secondes derrière une maison avant de passer à autre chose
const SIDES = [0, 0.4, -0.4, 0.75, -0.75]; // un peu à gauche, un peu à droite, pour contourner
const AROUND = [[0, 0], ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [0.8, 1.6, 2.4].map((r) => [Math.cos((i * TAU) / 8) * r, Math.sin((i * TAU) / 8) * r]))]; // tout autour de la caméra
const ROOM = 17; // un navire ne passe pas plus près de la caméra

// Pendant toute la prise, aucun navire ne passe à travers la caméra, ni ne cache l'île.
export function clear(id, k, c) {
  const { secs, cam } = SHOTS[id];
  for (let u = 0; u <= 1; u += 0.05) {
    const time = c.time + u * secs;
    const { x, y, high, yaw } = cam(u, k, { ...c, time });
    if (high < 25 && traffic(c.sea, time).some((s) => {
      const far = Math.hypot(s.x - x, s.y - y);
      return far < ROOM || (far < 2 * ROOM && id !== 'navire' && Math.abs(wrap(Math.atan2(s.y - y, s.x - x) - yaw)) < 0.45);
    })) return false;
  }
  return true;
}

// Le déroulement. `world` prête sa lampe, sa lune et son heure ; `next` donne la mer suivante, ou rien pour rester.
export class Stroll {
  constructor(world, { seed = 1, next = () => null, eve = false, stay = STAY } = {}) {
    Object.assign(this, { world, next, eve, stay, vigil: false, rand: makeRng(seed), bag: [], count: 0, fade: 0, t: 0, id: '', mark: null });
    this.take('large');
    // Ce que le ciel a de rare ce soir passe en premier.
    this.wish = ['traineau', 'soleil', 'lune'].find((id) => this.fits(id)) ?? null;
  }
  get context() {
    const { world } = this;
    const { x, y, z } = world.moonDisc;
    const far = Math.hypot(x, y, z);
    const sun = world.daylight?.sun;
    return { lamp: world.lampHeight, moon: [x / far, z / far, y / far], sun: sun && [sun[0], sun[2], sun[1]], time: world.time, sea: world.seaId, room: Math.max(0.35, Math.min(1, world.w / world.h / 1.4)), dawn: world.dawnGoal, eve: this.eve, vigil: this.vigil, mark: this.mark };
  }
  // Quelqu'un qu'on voie bien depuis la mer, et de quel côté se mettre. Rien quand il n'y a personne dehors.
  spot() {
    const { crowd } = this.world;
    if (!crowd?.ground) return null;
    for (const o of this.rand.shuffle(crowd.list.filter((q) => q.here).map((q) => q.who))) {
      for (const side of SIDES) {
        const mark = { who: o, side, way: Math.atan2(o.z, o.x) + side, lost: 0, lift: 0, x: o.x, y: o.z, high: o.y };
        if (this.sees(mark)) return mark;
      }
    }
    return null;
  }
  sees(mark) {
    const { x, y, high } = follow(mark, 0.5, [0, 0]);
    const { who } = mark;
    return this.roof(mark) < high - 0.8 && this.world.crowd.ground.sees({ x, z: y, y: high }, { x: who.x, z: who.z, y: who.y + 0.7 });
  }
  fits(id) {
    if (id === 'gens') this.mark = this.spot();
    return id !== this.id && (!SHOTS[id].when || !!SHOTS[id].when(this.context));
  }
  // La prise demandée si elle se peut, sinon la suivante du sac. Vrai si c'est bien celle qu'on voulait.
  take(wish) {
    let id = wish;
    let k = id && this.fits(id) ? this.free(id) : null;
    for (let tries = 0; !k && tries < 30; tries++) {
      if (!this.bag.length) this.bag = this.rand.shuffle(Object.keys(SHOTS));
      id = this.bag.pop();
      k = this.fits(id) ? this.free(id) : null;
    }
    Object.assign(this, { id, k, t: 0, end: SHOTS[id].secs });
    this.count++;
    return id === wish;
  }
  // Trois nombres qui laissent la vue libre pendant toute la prise, ou rien.
  free(id) {
    for (let tries = 0; tries < 24; tries++) {
      const k = [this.rand(), this.rand(), this.rand()];
      if (clear(id, k, this.context)) return k;
    }
    return null;
  }
  // La prise en cours s'éteint tout de suite ; `voyage` pour changer aussi de mer.
  // On veut cette prise-là, dès que l'image s'est éteinte.
  ask(id) {
    if (this.id === id) return;
    this.wish = id;
    this.hurry();
  }
  hurry(voyage = false) {
    this.end = Math.min(this.end, this.t + FADE * Math.min(1, this.fade));
    this.voyage ||= voyage;
  }
  // Ce qu'il y a de plus haut sous la caméra et tout autour d'elle.
  roof(mark) {
    const { x, y } = follow(mark, 0.5, [0, 0]);
    return Math.max(...AROUND.map(([a, b]) => this.world.crowd.ground.high(x + a, y + b)));
  }
  // Il avance, on le suit doucement ; quand une maison le cache pour de bon, on regarde ailleurs.
  track(dt) {
    const { mark } = this;
    const { who } = mark;
    if (!this.world.crowd) return this.hurry();
    const ease = 1 - Math.exp(-dt * 1.6);
    mark.x += (who.x - mark.x) * ease;
    mark.y += (who.z - mark.y) * ease;
    mark.high += (who.y - mark.high) * ease;
    // Toujours du côté de la mer, sans se presser ; un peu plus vite pour contourner.
    mark.lift += (Math.max(0, this.roof(mark) + 1.4 - mark.high - 3) - mark.lift) * (1 - Math.exp(-dt * 4)); // par-dessus un toit s'il le faut
    const turn = wrap(Math.atan2(mark.y, mark.x) + mark.side - mark.way);
    mark.way += Math.max(-0.4, Math.min(0.4, turn * (mark.lost ? 1.2 : 0.3))) * dt;
    mark.lost = this.sees(mark) ? 0 : mark.lost + dt;
    if (mark.lost > 0.2) mark.side = SIDES.find((side) => this.sees({ ...mark, way: Math.atan2(mark.y, mark.x) + side })) ?? mark.side;
    if (mark.lost > LOST) this.hurry();
  }
  step(dt) {
    this.t += dt;
    if (this.id === 'gens') this.track(dt);
    if (this.t >= this.end) {
      const sea = this.voyage || this.count % this.stay === 0 ? this.next(this.voyage) : null;
      this.voyage = false;
      if (sea) {
        this.world.setSea(sea, true);
        this.id = '';
      }
      if (this.take(sea ? 'large' : this.wish) && !sea) this.wish = null;
    }
    const { secs, cam } = SHOTS[this.id];
    const { world, t } = this;
    this.fade = Math.min(1, t / FADE, Math.max(0, this.end - t) / FADE);
    const deck = cam(t / secs, this.k, this.context);
    // Sur un écran debout, on ouvre l'objectif pour garder de la largeur.
    const wide = world.w / world.h;
    if (wide < 1.2) deck.fov = Math.min(62, (2 * Math.atan(Math.tan((deck.fov * Math.PI) / 360) * Math.min(1.75, 1.2 / wide)) * 180) / Math.PI);
    world.deck = deck;
    world.passing = this.id === 'traineau' ? sleighPath(t / secs, this.context, this.k) : null;
  }
}
