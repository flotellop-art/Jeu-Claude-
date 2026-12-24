// « Un bonhomme de neige » : trois boules à rouler pendant la promenade, sans montre ni points. L'image est dans snowmanview.js.
// La première s'arrête où l'on veut et devient les pieds. Les deux autres montent dessus. Il reste ensuite sur l'île.
import { TAU, wrap } from './space.js';

export const SIZES = [0.46, 0.33, 0.24]; // les trois boules, une fois assez grosses, du bas vers le haut
export const SMALL = 0.15;
const GROW = 0.024; // ce qu'elle prend par pas
const BODY = 0.3; // notre propre tour de taille
const HEAVY = 4.2 * 0.62; // une grosse boule ralentit
const STUCK = 0.55; // coincée contre un mur, elle nous saute par-dessus
const VAIN = 3; // le temps qu'on tourne près d'elle sans l'atteindre avant qu'elle ne vienne à nous
export const HOP = 0.45;
const ROOM = 0.62; // la place qu'il faut autour d'elle, pour qu'on en fasse le tour : ni jetée, ni passage étroit

export const NAMES = ['Anatole', 'Ernestine', 'Gustave', 'Philomène', 'Balthazar', 'Marguerite', 'Firmin', 'Colombe', 'Théodule', 'Léonie', 'Achille', 'Monsieur Flocon'];
// Ce que les gardiens en pensent.
export const OPINIONS = {
  rosalie: 'Il est très bien, ce bonhomme. Lui, au moins, il ne met pas de miettes partout.',
  anselme: 'Il tient son cap mieux que mon ancien second. Et il se plaint moins du froid.',
  nour: 'Je lui ai proposé un petit moteur. Il en a eu des sueurs.',
  barnabe: 'Je l’ai défié au bras de fer. Son bras m’est resté dans la main. Ne le dis pas.',
  yse: 'Il regarde toujours la même étoile. C’est un connaisseur.',
  corbin: 'Pâle, froid, immobile. Enfin quelqu’un à qui parler.',
};
// Où il y a de quoi : toujours à la Banquise, et au Cap tant que la neige de Noël tient.
export const snowy = (sea, noel) => sea === 'glace' || (sea === 'cap' && !!noel);

export class Snowman {
  // `folk` : la promenade (folk.js), dont on prend le sol et celui qu'on mène.
  constructor(folk) {
    // `old` : celui qui est déjà debout sur l'île, s'il y en a un.
    Object.assign(this, { folk, ground: folk.ground, stage: 0, base: null, old: null, pile: [], ball: null, rolled: 0, blocked: 0, vain: 0, asked: 0, near: Infinity, events: [] });
    this.field = this.meadow();
    this.spawn(2.2, 4.6);
  }
  // Une autre promenade, au même endroit : on reprend où l'on en était.
  join(folk) {
    Object.assign(this, { folk, ground: folk.ground });
  }
  takeEvents() {
    return this.events.splice(0);
  }
  get target() {
    return SIZES[this.stage];
  }
  // Le plus grand terrain dégagé de l'île, d'un seul tenant : une boule n'en sort pas.
  meadow() {
    const { folk, ground } = this;
    const field = new Int16Array(folk.far.length).fill(-1);
    const clear = new Set(folk.floor.filter((k) => this.open(ground.spot(k))));
    let best = [];
    while (clear.size) {
      const [first] = clear;
      const part = [first];
      clear.delete(first);
      for (let i = 0; i < part.length; i++) for (const n of ground.steps(part[i])) if (clear.delete(n)) part.push(n);
      if (part.length > best.length) best = part;
    }
    for (const k of best) field[k] = 0;
    this.grass = best;
    return field;
  }
  // Une place dégagée et plate autour de ce point.
  open({ x, z }) {
    const { ground, folk } = this;
    const y = ground.high(x, z);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const k = ground.cell(x + Math.cos(a) * ROOM, z + Math.sin(a) * ROOM);
      if (k < 0 || !(folk.far[k] >= 0) || Math.abs(ground.top[k] - y) > 0.4) return false;
    }
    return true;
  }
  // Une petite boule nous attend, à cette distance, de préférence sous nos yeux.
  spawn(near, far) {
    const { folk, ground, base } = this;
    const { hero } = folk;
    const score = (p) => {
      const d = Math.hypot(p.x - hero.x, p.z - hero.z);
      const off = d < near ? near - d : d > far ? d - far : 0;
      const seen = ground.sees({ x: hero.x, y: hero.y + 1, z: hero.z }, { x: p.x, y: p.y + 0.4, z: p.z }) ? 0 : 3;
      return off * 2 + seen + Math.abs(wrap(Math.atan2(p.z - hero.z, p.x - hero.x) - hero.h)) * 0.5 + (base && Math.hypot(p.x - base.x, p.z - base.z) < 1.8 ? 5 : 0) + (base && !ground.straight(p, base) ? 3 : 0);
    };
    let best = null;
    for (let i = 0; i < 60; i++) {
      const p = folk.at(folk.rand.pick(this.grass));
      p.score = score(p);
      if (!best || p.score < best.score) best = p;
    }
    this.ball = { x: best.x, y: best.y, z: best.z, r: SMALL, dx: 0, dz: 0, v: 0 };
    this.blocked = 0;
    this.events.push({ type: 'boule-la', stage: this.stage });
  }

  step(dt) {
    const { folk: { hero, hiders, cat }, base, ball, old } = this;
    if (this.jump) this.fly(dt);
    else if (ball) this.push(ball, dt);
    this.near = ball ? Math.hypot(ball.x - hero.x, ball.z - hero.z) : Infinity;
    // On s'agite à côté d'elle sans pouvoir la prendre : elle vient à nous.
    if (ball?.v > 0 || this.jump || this.near > 1.7) this.vain = 0;
    else if (hero.v > 1 && (this.vain += dt) > VAIN) {
      this.vain = 0;
      this.over(ball, (ball.x - hero.x) / (this.near || 1), (ball.z - hero.z) / (this.near || 1));
    }
    // Personne ne passe à travers lui.
    for (const o of [base, old]) if (o) for (const who of [hero, ...hiders, cat]) if (who) this.around(who, o, BODY + o.r * 0.8);
  }
  around(who, o, gap) {
    const [dx, dz] = [who.x - o.x, who.z - o.z];
    const d = Math.hypot(dx, dz) || 0.01;
    if (d < gap) this.folk.walk(who, (dx / d) * (gap - d), (dz / d) * (gap - d));
  }
  push(ball, dt) {
    const { folk, base, ground } = this;
    const { hero } = folk;
    ball.y += (ground.high(ball.x, ball.z) - ball.y) * Math.min(1, dt * 12);
    ball.v = Math.max(0, ball.v - dt * 5);
    let [dx, dz] = [ball.x - hero.x, ball.z - hero.z];
    let d = Math.hypot(dx, dz);
    if (d < 0.01) [dx, dz, d] = [Math.cos(hero.h), Math.sin(hero.h), 1];
    const gap = BODY + ball.r;
    if (d >= gap) return void (this.blocked = Math.max(0, this.blocked - dt));
    const [ux, uz] = [dx / d, dz / d];
    const was = [ball.x, ball.z];
    // Assez grosse, elle penche d'elle-même vers celui qui l'attend.
    let way = Math.atan2(uz, ux);
    if (base && ball.r >= this.target) {
      const off = wrap(Math.atan2(base.z - ball.z, base.x - ball.x) - way);
      if (Math.abs(off) < 1.2) way += off * 0.45;
    }
    folk.walk(ball, Math.cos(way) * (gap - d), Math.sin(way) * (gap - d), this.field);
    if (base) {
      const far = Math.hypot(ball.x - base.x, ball.z - base.z);
      if (far < base.r + ball.r * 0.8 + 0.06) {
        if (ball.r >= this.target) return this.mount(ball);
        // Trop petite pour monter : elle roule autour.
        const k = (base.r + ball.r * 0.8 + 0.07) / (far || 0.01);
        folk.walk(ball, (ball.x - base.x) * (k - 1), (ball.z - base.z) * (k - 1), this.field);
        if ((this.asked -= dt) <= 0) {
          this.asked = 6;
          this.events.push({ type: 'boule-petite' });
        }
      }
    }
    const went = Math.hypot(ball.x - was[0], ball.z - was[1]);
    ball.dx += ball.x - was[0];
    ball.dz += ball.z - was[1];
    ball.v = Math.max(ball.v, Math.min(1, went / Math.max(1e-4, dt) / 3));
    hero.v = Math.min(hero.v, HEAVY + (1 - (ball.r - SMALL) / (SIZES[0] - SMALL)) * 1.3);
    // Ce qu'elle n'a pas cédé, c'est nous qui reculons.
    this.around(hero, ball, gap - 0.02);
    this.blocked = went < (gap - d) * 0.35 ? this.blocked + dt : Math.max(0, this.blocked - dt * 2);
    if (this.blocked > STUCK) return this.over(ball, ux, uz);
    if ((this.rolled += went) > 0.55) {
      this.rolled = 0;
      this.events.push({ type: 'boule-roule', r: ball.r, x: ball.x, z: ball.z });
    }
    if (ball.r >= this.target) {
      if (!base) this.plant(ball);
      return;
    }
    ball.r = Math.min(this.target, ball.r + went * GROW);
    if (ball.r < this.target) return;
    this.events.push({ type: 'boule-prete', stage: this.stage });
    if (!base) this.plant(ball);
  }
  // Coincée : assez grosse, elle fait un bond vers l'endroit où on la porte ; sinon, elle passe de l'autre côté de nous.
  over(ball, ux, uz) {
    const { folk, ground, home } = this;
    const { hero } = folk;
    this.blocked = 0;
    if (home && ball.r >= this.target) {
      // Tout près de lui, une marche entre les deux : elle monte.
      if (Math.hypot(ball.x - this.base.x, ball.z - this.base.z) < 1.4) return this.mount(ball);
      let best = ground.cell(ball.x, ball.z);
      for (const k of this.grass) {
        const p = ground.spot(k);
        if (home[k] >= 0 && home[k] < home[best] && Math.hypot(p.x - ball.x, p.z - ball.z) < 2.2 && Math.hypot(p.x - this.base.x, p.z - this.base.z) > 1) best = k;
      }
      const p = folk.at(best);
      this.jump = { t: 0, from: { ...ball }, to: p, high: 1.5 };
      this.events.push({ type: 'boule-saute', ...p });
      return;
    }
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) for (const long of [1.3, 0.95]) {
      const a = Math.atan2(-uz, -ux) + turn;
      const [x, z] = [hero.x + Math.cos(a) * long, hero.z + Math.sin(a) * long];
      const k = ground.cell(x, z);
      if (k < 0 || this.field[k] < 0 || Math.abs(ground.top[k] - hero.y) > 0.8) continue;
      this.jump = { t: 0, from: { ...ball }, to: { x, y: ground.top[k], z }, high: 1.5 };
      this.events.push({ type: 'boule-saute', x, z });
      return;
    }
  }
  // La première, assez grosse : c'est là qu'il se tiendra, sauf si la place est prise.
  plant(ball) {
    const { old } = this;
    if (old && Math.hypot(old.x - ball.x, old.z - ball.z) < 1.6) return;
    this.base = { x: ball.x, y: ball.y, z: ball.z, r: ball.r };
    this.home = this.ground.reach(ball.x, ball.z);
    this.next();
  }
  mount(ball) {
    const { base } = this;
    this.jump = { t: 0, from: { ...ball }, to: { x: base.x, y: base.y + this.height(), z: base.z }, high: 0.8, up: true };
    this.events.push({ type: 'boule-monte', stage: this.stage });
  }
  // La hauteur de ce qui est déjà posé, là où la suivante s'enfonce un peu.
  height(n = this.stage) {
    return SIZES.slice(0, n).reduce((sum, r) => sum + r * 1.62, 0);
  }
  fly(dt) {
    const { jump, ball } = this;
    jump.t = Math.min(1, jump.t + dt / HOP);
    const { t, from, to } = jump;
    ball.x = from.x + (to.x - from.x) * t;
    ball.z = from.z + (to.z - from.z) * t;
    ball.y = from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * jump.high;
    ball.dx += (to.x - from.x) * (dt / HOP);
    ball.dz += (to.z - from.z) * (dt / HOP);
    if (t < 1) return;
    this.jump = null;
    if (jump.up) this.next();
  }
  next() {
    const { base, folk } = this;
    this.pile.push({ y: this.height(), r: SIZES[this.stage] });
    this.ball = null;
    this.stage++;
    this.events.push({ type: 'boule-posee', stage: this.stage, x: base.x, z: base.z });
    if (this.stage < SIZES.length) return this.spawn(2, 4.4);
    // Il regarde du côté dégagé.
    this.done = { x: base.x, y: base.y, z: base.z, h: folk.outward(base), who: folk.hero.id, name: folk.rand.int(0, NAMES.length - 1) };
    this.events.push({ type: 'bonhomme', it: this.done });
  }
}
