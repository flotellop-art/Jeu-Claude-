// Marcher sur une île : celui qu'on mène, et les chemins des autres. « Cache-cache » (seek.js), « Bataille de neige » (fray.js) et la promenade (folk.js) en héritent.
import { makeRng } from './rng.js';
import { TAU, wrap } from './space.js';

export const EYES = 1.05; // la hauteur des yeux
const PACE = 4.2;
const DOOR = [[0, 4.6], [0, 5.2], [1.4, 4.8], [-1.4, 4.8], [0, 6.4], [2.4, 4.4], [-2.4, 4.4]];

export class Foot {
  // `ground` : le sol de l'île (ground.js). `you` : le gardien qu'on mène.
  constructor({ sea, ground, you, seed = 1 }) {
    Object.assign(this, { sea, ground, rand: makeRng(seed), events: [] });
    const [x, z] = DOOR.find((p) => ground.free[ground.cell(...p)]) ?? this.anywhere();
    this.far = ground.reach(x, z);
    this.floor = [...this.far.keys()].filter((k) => this.far[k] >= 0);
    this.hero = { id: you, x, z, y: ground.high(x, z), h: -Math.PI / 2, v: 0, step: 0 };
    this.trail = [{ x, z }];
  }
  anywhere() {
    const k = this.ground.free.findIndex((v) => v);
    const { x, z } = this.ground.spot(k);
    return [x, z];
  }
  at(k, up = 0) {
    const { x, z } = this.ground.spot(k);
    return { x, z, y: this.ground.top[k] + up };
  }
  // Dos au mur : on regarde du côté le plus dégagé.
  outward(o) {
    let [best, way] = [-1, 0];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      let d = 0.4;
      while (d < 4 && this.ground.high(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d) < o.y + 0.7) d += 0.3;
      if (d > best) [best, way] = [d, a];
    }
    return way;
  }
  takeEvents() {
    return this.events.splice(0);
  }

  // Avant de commencer, on compte jusqu'à trois (`wait`). Vrai tant qu'on compte.
  count(dt) {
    if (this.wait <= 0) return false;
    const before = Math.ceil(this.wait);
    this.wait -= dt;
    if (this.wait <= 0) this.events.push({ type: 'pret' });
    else if (Math.ceil(this.wait) < before) this.events.push({ type: 'compte', left: Math.ceil(this.wait) });
    return true;
  }

  // Un pas dans cette direction : on glisse le long des murs. `far` : les cases permises, -1 pour les autres.
  walk(who, dx, dz, far = this.far) {
    const { ground } = this;
    const stand = (x, z) => {
      const k = ground.cell(x, z);
      return k >= 0 && far[k] >= 0 && Math.abs(ground.top[k] - ground.top[ground.cell(who.x, who.z)]) < 0.9;
    };
    // On essaie droit devant, puis de plus en plus de côté.
    const long = Math.hypot(dx, dz);
    const way = Math.atan2(dz, dx);
    for (const turn of [0, 0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) {
      const d = long * Math.cos(turn);
      const [x, z] = [who.x + Math.cos(way + turn) * d, who.z + Math.sin(way + turn) * d];
      if (!stand(x, z)) continue;
      [who.x, who.z] = [x, z];
      return d;
    }
    return 0;
  }
  settle(who, dt) {
    who.y += (this.ground.high(who.x, who.z) - who.y) * Math.min(1, dt * 14);
  }

  // `input` : où l'on veut aller, en coordonnées de l'île, chaque valeur entre -1 et 1.
  stride(dt, input) {
    const { hero } = this;
    const push = Math.min(1, Math.hypot(input.x, input.z));
    // Pour faire demi-tour, on pivote d'abord, on repart ensuite.
    const off = push > 0.12 ? wrap(Math.atan2(input.z, input.x) - hero.h) : 0;
    hero.v += ((push > 0.12 ? push * PACE * Math.max(0.1, Math.cos(off)) : 0) - hero.v) * Math.min(1, dt * 14);
    hero.h = wrap(hero.h + off * Math.min(1, dt * 16));
    if (hero.v > 0.05) {
      const went = this.walk(hero, Math.cos(hero.h) * hero.v * dt, Math.sin(hero.h) * hero.v * dt);
      hero.step += went;
      if (hero.step > 1.05) {
        hero.step = 0;
        this.events.push({ type: 'pas' });
      }
      const last = this.trail[0];
      if (Math.hypot(hero.x - last.x, hero.z - last.z) > 0.15) {
        this.trail.unshift({ x: hero.x, z: hero.z });
        this.trail.length = Math.min(this.trail.length, 60);
      }
    }
    this.settle(hero, dt);
  }

  // Le chemin d'un endroit à l'autre, en quelques lignes droites : on remonte les distances depuis l'arrivée, puis on coupe au plus court.
  route(from, to) {
    const { ground } = this;
    const far = ground.reach(to.x, to.z);
    let k = ground.cell(from.x, from.z);
    const path = [];
    while (far[k] > 0 && path.length < 400) {
      k = ground.steps(k).reduce((best, n) => (far[n] >= 0 && far[n] < far[best] ? n : best), k);
      path.push(ground.spot(k));
    }
    const out = [];
    for (let at = from, i = 0; i < path.length;) {
      let j = Math.min(path.length - 1, i + 24);
      while (j > i && !ground.straight(at, path[j])) j--;
      out.push((at = path[j]));
      i = j + 1;
    }
    return out;
  }
  // Un pas le long de `o.path`. Vrai quand on est arrivé.
  tread(o, pace, dt) {
    let go = pace * dt;
    while (go > 0 && o.path.length) {
      const p = o.path[0];
      const d = Math.hypot(p.x - o.x, p.z - o.z);
      if (d > 0.02) o.h += wrap(Math.atan2(p.z - o.z, p.x - o.x) - o.h) * Math.min(1, dt * 10);
      if (d <= go) {
        [o.x, o.z] = [p.x, p.z];
        o.path.shift();
        go -= d;
      } else {
        o.x += ((p.x - o.x) / d) * go;
        o.z += ((p.z - o.z) / d) * go;
        go = 0;
      }
    }
    o.v = pace;
    return !o.path.length;
  }
}
