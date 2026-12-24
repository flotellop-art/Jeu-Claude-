// « Cache-cache » : à pied sur l'île, on cherche les autres gardiens. Ici, les règles : marcher, se cacher, se faire trouver.
// L'image est dans seekview.js, le déroulement dans seekplay.js, le sol dans ground.js. `x` et `z` : la place sur l'île, `y` : la hauteur.
import { EYES, Foot } from './foot.js';
import { Ground } from './ground.js';
import { TAU, wrap } from './space.js';

export const HIDERS = ['rosalie', 'anselme', 'nour', 'barnabe', 'yse', 'corbin'];
export const COUNT = 3.4; // secondes à compter, le nez contre la tour
export const TIME = 120;
export const GOALS = [120, 75, 45]; // une, deux, trois étoiles
const FLEE = 3.3; // un filou court moins vite que nous
const TOUCH = 1.75; // à cette distance, et sans mur entre les deux, on est trouvé
const NEAR = 3.4; // on entend venir quelqu'un
const CHEST = 0.6;
const GAP = 1.05; // entre deux gardiens à la queue leu leu

export const starsFor = (time) => GOALS.filter((g) => time <= g).length;
// `cache` : le meilleur temps de chaque île, tel que la partie le garde.
export const starsInSeek = (cache) => Object.values(cache).reduce((n, time) => n + starsFor(time), 0);

export class Seek extends Foot {
  // `built` : les constructions de cette île. `decor` : son décor de fête, une géométrie, ou rien. `you` : le gardien qui cherche.
  constructor({ sea, built = 6, decor = null, you = 'rosalie', seed = 1, ground = new Ground(sea, built, decor) }) {
    super({ sea, ground, you, seed });
    Object.assign(this, { time: 0, wait: COUNT, over: false });
    const crew = this.rand.shuffle(HIDERS.filter((id) => id !== you));
    const spots = this.nooks(crew.length);
    this.hiders = crew.map((id, i) => ({ id, ...spots[i], h: this.rand.range(0, TAU), v: 0, state: 'cache', sly: i % 5 < 2, path: null, laugh: this.rand.range(4, 8) }));
    for (const o of this.hiders) o.h = this.outward(o);
  }

  // Les meilleurs recoins : ceux que les alentours voient le moins. On en garde quelques-uns d'avance.
  nooks(n) {
    const { ground, rand, floor, far } = this;
    const posts = Array.from({ length: 80 }, () => this.at(rand.pick(floor), 1.4));
    // Personne ne dépasse quand on relève le nez : ni de la porte, ni de l'endroit d'où l'on nous regarde.
    const { x, y, z } = this.hero;
    const door = [{ x, z, y: y + EYES }, { x, z: z + 3.4, y: y + 2.4 }, { x, z: z + 6, y: y + 4 }];
    const list = Array.from({ length: 420 }, () => rand.pick(floor)).filter((k) => far[k] > 18 && !door.some((eye) => ground.sees(eye, this.at(k, CHEST + 0.3)))).map((k) => {
      const p = this.at(k, CHEST);
      const near = posts.filter((post) => Math.hypot(post.x - p.x, post.z - p.z) < 11);
      return { x: p.x, z: p.z, y: p.y - CHEST, seen: (near.filter((post) => ground.sees(post, p)).length + 1) / (near.length + 3) + rand() * 0.1 };
    }).sort((a, b) => a.seen - b.seen);
    this.spare = list;
    const out = [];
    for (let room = 4.4; out.length < n; room *= 0.8) for (const p of list) if (out.length < n && out.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > room)) out.push(p);
    return out;
  }

  get left() { return this.hiders.filter((o) => o.state !== 'suit').length; }
  get found() { return this.hiders.length - this.left; }

  // `input` : où l'on veut aller, en coordonnées de l'île, chaque valeur entre -1 et 1.
  step(dt, input = { x: 0, z: 0 }) {
    if (this.over) return;
    if (this.wait > 0) {
      const before = Math.ceil(this.wait);
      this.wait -= dt;
      if (this.wait <= 0) this.events.push({ type: 'pret' });
      else if (Math.ceil(this.wait) < before) this.events.push({ type: 'compte', left: Math.ceil(this.wait) });
      return;
    }
    this.time += dt;
    this.stride(dt, input);
    this.hiders.forEach((o) => this.live(o, dt));
    if (!this.left) this.end(true);
    else if (this.time >= TIME) this.end(false);
  }
  live(o, dt) {
    if (o.state === 'suit') return this.follow(o, dt);
    const { hero, ground } = this;
    const d = Math.hypot(hero.x - o.x, hero.z - o.z);
    const inSight = d < 7 && ground.sees({ x: hero.x, z: hero.z, y: hero.y + EYES }, { x: o.x, z: o.z, y: o.y + CHEST });
    if (d < TOUCH && (inSight || d < 0.8)) {
      Object.assign(o, { state: 'suit', rank: this.found, path: null, joy: 1 });
      this.events.push({ type: 'trouve', id: o.id, left: this.left, x: o.x, z: o.z });
      return;
    }
    // Un filou file en douce quand on approche sans l'avoir vu. Une seule fois.
    if (o.sly && !inSight && d < NEAR && this.time > 6) this.slip(o);
    if (o.state === 'court') this.run(o, dt);
    if ((o.laugh -= dt) <= 0) {
      o.laugh = this.rand.range(7, 12);
      this.events.push({ type: 'rire', id: o.id, x: o.x, z: o.z, far: d });
    }
    this.settle(o, dt);
  }
  slip(o) {
    const { hero, ground } = this;
    o.sly = false;
    const others = this.hiders.filter((q) => q !== o && q.state !== 'suit');
    const next = this.spare.slice(0, 160).find((p) => Math.hypot(p.x - hero.x, p.z - hero.z) > 7 && Math.hypot(p.x - o.x, p.z - o.z) > 5 && others.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 2.5));
    if (!next) return;
    const path = this.route(o, next);
    if (!path.length) return;
    Object.assign(o, { state: 'court', path });
    this.events.push({ type: 'filou', id: o.id, x: o.x, z: o.z });
  }
  run(o, dt) {
    if (this.tread(o, FLEE, dt)) Object.assign(o, { state: 'cache', v: 0, h: this.outward(o) });
  }
  // Ceux qu'on a trouvés suivent, à la queue leu leu.
  follow(o, dt) {
    let left = GAP * (o.rank + 1);
    let p = this.hero;
    for (const q of this.trail) {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d >= left) {
        p = { x: p.x + ((q.x - p.x) * left) / d, z: p.z + ((q.z - p.z) * left) / d };
        left = 0;
        break;
      }
      left -= d;
      p = q;
    }
    const d = Math.hypot(p.x - o.x, p.z - o.z);
    const go = Math.min(d, (this.hero.v + 1.5 + d) * dt);
    o.v = d > 0.03 ? go / dt : 0;
    if (d > 0.03) {
      o.x += ((p.x - o.x) / d) * go;
      o.z += ((p.z - o.z) / d) * go;
      o.h += wrap(Math.atan2(p.z - o.z, p.x - o.x) - o.h) * Math.min(1, dt * 8);
    } else o.h += wrap(Math.atan2(this.hero.z - o.z, this.hero.x - o.x) - o.h) * Math.min(1, dt * 3);
    o.joy = Math.max(0, o.joy - dt);
    this.settle(o, dt);
  }
  end(won) {
    this.over = true;
    this.won = won;
    this.stars = won ? starsFor(this.time) : 0;
    this.events.push({ type: 'fini', won });
  }
}
