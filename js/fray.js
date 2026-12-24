// « Bataille de neige » : à pied sur l'île, une minute, chacun pour soi. Ici, les règles : viser, lancer, esquiver.
// La marche est dans foot.js, l'image dans frayview.js, le déroulement dans frayplay.js.
import { EYES, Foot } from './foot.js';
import { HIDERS as CREW } from './seek.js';
import { TAU, clamp, wrap } from './space.js';

export const TIME = 60;
export const GOALS = [8, 16, 26]; // points pour une, deux, trois étoiles
export const POCKET = 3; // les boules qu'on porte sur soi
export const HIT = 2; // ce que rapporte une boule au but
export const LOSS = 1; // et ce que coûte une boule reçue
const COUNT = 3.4;
const SPEED = 12.5;
const GRAVITY = 15;
const REACH = 11;
const REST = 0.28; // entre deux boules
const ROLL = 1.1; // le temps d'en rouler une autre
const OURS = 0.06; // notre écart, par pas de distance
const WINDUP = 0.36; // le bras en arrière : ça se voit venir
const DOWN = 0.9; // les fesses dans la neige
const SAFE = 2.4; // et le temps de se secouer, sans qu'on nous vise
const CHEST = 0.62;
const TALL = 1.2;
const WIDE = 0.4;

// Chacun lance à sa façon. `miss` : l'écart à dix pas, `rest` : entre deux boules, `pace` : l'allure, `dodge` : la chance de voir venir.
const WAYS = {
  rosalie: { miss: 0.5, rest: 1.1, pace: 3.2, dodge: 0.65 },
  anselme: { miss: 0.3, rest: 1.6, pace: 2.4, dodge: 0.45 },
  nour: { miss: 0.9, rest: 0.8, pace: 3.6, dodge: 0.7 },
  barnabe: { miss: 0.2, rest: 1.5, pace: 2.9, dodge: 0.45 },
  yse: { miss: 0.5, rest: 1.5, pace: 2.8, dodge: 0.65 },
  corbin: { miss: 0.7, rest: 1.2, pace: 2.7, dodge: 0.85 },
};

export const starsForHits = (points) => GOALS.filter((g) => points >= g).length;
// `best` : le meilleur score de chaque île, tel que la partie le garde.
export const starsInFray = (best) => Object.values(best).reduce((n, points) => n + starsForHits(points), 0);

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);

export class Fray extends Foot {
  constructor({ sea, ground, you = 'rosalie', seed = 1 }) {
    super({ sea, ground, you, seed });
    Object.assign(this, { time: 0, wait: COUNT, over: false, balls: [], mark: null });
    const crew = this.rand.shuffle(CREW.filter((id) => id !== you));
    const spots = this.corners(crew.length);
    this.hiders = crew.map((id, i) => ({ id, ...spots[i], state: 'joue', way: WAYS[id], think: this.rand.range(0, 0.6), side: i % 2 ? 1 : -1, load: this.rand.range(1, 2.6), wind: 0, dash: 0, prey: null, sees: false, path: [] }));
    this.all = [this.hero, ...this.hiders];
    for (const o of this.all) Object.assign(o, { score: 0, down: 0, safe: 0, flick: 0, vx: 0, vz: 0, v: 0 });
    for (const o of this.hiders) o.h = toward(o, this.hero);
    Object.assign(this.hero, { pocket: POCKET, rest: 0, roll: 0 });
  }
  // Chacun dans son coin, loin des autres pour commencer.
  corners(n) {
    const out = [this.hero];
    for (let i = 0; i < n; i++) {
      const tries = Array.from({ length: 40 }, () => this.at(this.rand.pick(this.floor)));
      const room = (p) => Math.min(...out.map((q) => apart(p, q)));
      out.push(tries.reduce((best, p) => (room(p) > room(best) ? p : best)));
    }
    return out.slice(1);
  }
  clear(a, b) {
    return this.ground.sees({ x: a.x, z: a.z, y: a.y + EYES }, { x: b.x, z: b.z, y: b.y + CHEST });
  }

  // `input` : où l'on veut aller. `look` : de quel côté regarde la caméra, pour choisir qui l'on vise.
  step(dt, input = { x: 0, z: 0 }, look = this.hero.h) {
    if (this.over || this.count(dt)) return;
    this.time += dt;
    const { hero } = this;
    const was = this.all.map(({ x, z }) => [x, z]);
    this.stride(dt, hero.down > 0 ? { x: 0, z: 0 } : input);
    for (const o of this.all) for (const k of ['down', 'safe', 'flick']) o[k] = Math.max(0, o[k] - dt);
    for (const o of this.hiders) this.live(o, dt);
    this.all.forEach((o, i) => {
      o.vx += ((o.x - was[i][0]) / dt - o.vx) * Math.min(1, dt * 12);
      o.vz += ((o.z - was[i][1]) / dt - o.vz) * Math.min(1, dt * 12);
    });
    hero.rest = Math.max(0, hero.rest - dt);
    if (hero.pocket < POCKET && (hero.roll += dt) >= ROLL) {
      hero.roll = 0;
      hero.pocket++;
      this.events.push({ type: 'roulee', left: hero.pocket });
    }
    this.mark = this.target(look);
    this.fly(dt);
    if (this.time >= TIME) this.end();
  }

  // Celui qu'on vise : à peu près en face, à portée, et pas derrière un mur.
  target(look) {
    const { hero } = this;
    let [best, least] = [null, Infinity];
    for (const o of this.hiders) {
      const d = apart(o, hero);
      const off = Math.abs(wrap(toward(hero, o) - look));
      if (o.safe > 0.25 || d > REACH || off > 1 || !this.clear(hero, o)) continue;
      const cost = off * 4 + d * 0.5 - (o === this.mark ? 1.2 : 0);
      if (cost < least) [best, least] = [o, cost];
    }
    return best;
  }
  // On lance : sur celui qu'on vise, sinon droit devant. Faux quand les mains sont vides.
  fire() {
    const { hero } = this;
    if (this.over || this.wait > 0 || hero.down > 0 || hero.rest > 0) return false;
    if (!hero.pocket) {
      this.events.push({ type: 'vide' });
      return false;
    }
    Object.assign(hero, { pocket: hero.pocket - 1, rest: REST });
    this.toss(hero, this.mark, 1, this.mark ? 0.1 + apart(hero, this.mark) * OURS : 0);
    return true;
  }
  // `lead` : à quel point on anticipe sa course, `miss` : l'écart possible.
  toss(o, prey, lead, miss) {
    if (prey) o.h = toward(o, prey);
    const from = { x: o.x + Math.cos(o.h) * 0.3, z: o.z + Math.sin(o.h) * 0.3, y: o.y + 0.95 };
    let to = { x: o.x + Math.cos(o.h) * 8, z: o.z + Math.sin(o.h) * 8, y: o.y + 0.2 };
    if (prey) {
      const t = (apart(from, prey) / SPEED) * lead;
      to = { x: prey.x + prey.vx * t + this.rand.range(-miss, miss), z: prey.z + prey.vz * t + this.rand.range(-miss, miss), y: prey.y + CHEST };
      if (prey !== this.hero && this.rand() < prey.way.dodge) Object.assign(prey, { dash: 0.45, side: -prey.side }); // il l'a vue partir
    }
    const t = Math.max(0.16, apart(from, to) / SPEED);
    this.balls.push({ by: o, ...from, vx: (to.x - from.x) / t, vz: (to.z - from.z) / t, vy: (to.y - from.y) / t + (GRAVITY * t) / 2 });
    o.flick = 0.24;
    this.events.push({ type: 'lance', id: o.id, x: o.x, z: o.z });
  }
  fly(dt) {
    const n = Math.max(1, Math.ceil(dt * 90));
    for (const b of this.balls) for (let i = 0; i < n && !b.gone; i++) this.drift(b, dt / n);
    this.balls = this.balls.filter((b) => !b.gone);
  }
  drift(b, dt) {
    b.vy -= GRAVITY * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const o = this.all.find((q) => q !== b.by && !q.safe && b.y > q.y && b.y < q.y + TALL && apart(q, b) < WIDE);
    if (o) return this.hit(b, o);
    const high = this.ground.high(b.x, b.z);
    if (b.y > Math.max(0, high)) return;
    b.gone = true;
    this.events.push({ type: 'floc', x: b.x, z: b.z, y: Math.max(0.1, b.y), wet: high < 0 });
  }
  hit(b, o) {
    b.gone = true;
    b.by.score += HIT;
    o.score = Math.max(0, o.score - LOSS);
    Object.assign(o, { down: DOWN, safe: SAFE, wind: 0, dash: 0, v: 0 });
    this.events.push({ type: 'touche', by: b.by.id, id: o.id, x: b.x, y: b.y, z: b.z });
  }

  // Les autres : ils choisissent quelqu'un, vont jusqu'à le voir, tournent autour, et lancent.
  live(o, dt) {
    this.settle(o, dt);
    o.v = 0;
    if (o.down) return;
    o.load -= dt;
    o.dash = Math.max(0, o.dash - dt);
    if ((o.think -= dt) <= 0) this.plot(o);
    const { prey, way } = o;
    if (o.wind > 0) {
      this.face(o, dt);
      if ((o.wind -= dt) > 0) return;
      this.toss(o, prey, this.rand.range(0.6, 1), (way.miss * apart(o, prey)) / 10 + 0.1);
      o.load = way.rest * this.rand.range(0.8, 1.4);
      return;
    }
    if (!o.sees) {
      if (this.tread(o, way.pace, dt)) o.think = Math.min(o.think, 0.2);
      return;
    }
    this.face(o, dt);
    const d = apart(o, prey);
    if (o.load <= 0 && d < REACH && !prey.safe) {
      if (this.clear(o, prey)) return void (o.wind = WINDUP);
      o.think = 0;
    }
    const a = toward(o, prey);
    const near = clamp((d - 5) / 2, -1, 1);
    const pace = o.dash ? 5.2 : way.pace * 0.75;
    const [x, z] = [near * Math.cos(a) - o.side * Math.sin(a), near * Math.sin(a) + o.side * Math.cos(a)];
    const long = Math.hypot(x, z);
    if (this.walk(o, (x / long) * pace * dt, (z / long) * pace * dt) < pace * dt * 0.4) o.side *= -1; // un mur, ou l'eau : demi-tour
    o.v = pace;
  }
  face(o, dt) {
    o.h += wrap(toward(o, o.prey) - o.h) * Math.min(1, dt * 9);
  }
  // Qui viser ? Le plus près, de préférence en vue, et volontiers celui qui mène. Jamais plus de deux sur nous.
  plot(o) {
    const { hero, hiders, all, rand } = this;
    o.think = rand.range(0.7, 1.3);
    if (rand() < 0.35) o.side *= -1;
    const packed = hiders.filter((q) => q !== o && q.prey === hero).length > 1;
    const top = Math.max(1, ...all.map((q) => q.score));
    let least = Infinity;
    for (const q of all) {
      if (q === o) continue;
      const sees = this.clear(o, q);
      const cost = apart(o, q) + (sees ? 0 : 6) + (q.safe ? 5 : 0) + (q === hero && packed ? 9 : 0) - (q.score === top ? 2 : 0) + rand() * 2;
      if (cost < least) [least, o.prey, o.sees] = [cost, q, sees];
    }
    o.path = o.sees ? [] : this.route(o, o.prey);
  }

  // Le classement, du premier au dernier. À égalité, on passe devant : c'est notre île.
  get order() {
    return [...this.all].sort((a, b) => b.score - a.score || (b === this.hero) - (a === this.hero));
  }
  end() {
    this.over = true;
    this.stars = starsForHits(this.hero.score);
    this.rank = this.order.indexOf(this.hero) + 1;
    this.events.push({ type: 'fini' });
  }
}
