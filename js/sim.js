// Les règles d’une nuit. Aucun affichage ici : le moteur avance par petits pas et
// range dans `events` ce que l'image et le son doivent montrer.
import { makeRng, mixSeed } from './rng.js';
import { SHIPS, nightPlan } from './nights.js';

export const STEP = 1 / 60;
export const ISLAND_R = 10.5;
export const PORT = { x: 0, y: 16.5 };
export const SPOT_R = 9.6;
export const FLASH_TIME = 2.4;
export const MAX_LIVES = 4;
export const RAFT_TIME = 22;
const TAU = Math.PI * 2;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const wrap = (a) => {
  a = (a + Math.PI) % TAU;
  return a < 0 ? a + Math.PI : a - Math.PI;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Dimensions de la mer selon la forme de l'écran, à surface à peu près constante.
export function boundsFor(aspect) {
  const a = clamp(aspect, 0.56, 1.75);
  const w = Math.sqrt(11800 * a);
  return { w, h: 11800 / w };
}

export class Night {
  constructor({ seed, night, mods, lives, combo = 0, flash = 1, bounds }) {
    this.plan = nightPlan(seed, night);
    this.night = night;
    this.mods = mods;
    this.rand = makeRng(mixSeed(seed, night));
    this.bounds = bounds;
    this.hw = bounds.w / 2;
    this.hh = bounds.h / 2;
    this.time = 0;
    this.lives = lives;
    this.combo = combo;
    this.flash = Math.min(flash, mods.flashMax);
    this.flashTime = 0;
    this.score = 0;
    this.saved = 0;
    this.lost = 0;
    this.kills = 0;
    this.rescued = 0;
    this.haunted = false; // un fantôme a éteint une lanterne
    this.nextId = 1;
    this.events = [];
    this.over = null; // 'aube' ou 'naufrage'
    this.ships = [];
    this.foes = [];
    this.boss = null;
    this.lightning = 0;
    this.nextLightning = 6;
    this.scoreMul = mods.score * (this.plan.weather === 'rousse' ? 1.5 : 1);
    this.spotMul = this.plan.weather === 'brume' ? 0.86 : 1;
    this.memory = this.plan.weather === 'brume' ? mods.memory / 2 : mods.memory;
    const drift = this.rand.range(0, TAU);
    const push = this.plan.weather === 'courant' ? 1.25 : 0;
    // Les capitaines sont plus pressés de nuit en nuit.
    this.pace = (1 + Math.min(night - 1, 12) * 0.035) * (this.plan.weather === 'pleine' ? 1.15 : 1);
    this.current = { x: Math.cos(drift) * push, y: Math.sin(drift) * push };
    this.beam = { a: Math.PI / 2, r: Math.min(this.hw, this.hh) * 0.7, x: 0, y: 0, R: SPOT_R, held: false, dim: 0 };
    this.reefs = [];
    this.makeReefs(this.plan.reefs);
    this.queueShips();
    this.queueFoes();
    this.placeBeam();
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  takeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  get remaining() {
    return this.queue.length + this.ships.filter((s) => !s.ghost && !s.raft && (s.state === 'sail' || s.state === 'dock')).length;
  }

  // Navires qu'un monstre peut attaquer : ni fantômes, ni canots de naufragés.
  prey(s) {
    return s.state === 'sail' && !s.ghost && !s.raft;
  }

  // --- Mise en place -------------------------------------------------------

  makeReefs(count) {
    const { rand } = this;
    const minGap = this.plan.boss ? 13 : 15;
    let tries = 0;
    let gap = minGap;
    while (this.reefs.length < count && tries++ < 4000) {
      if (tries % 400 === 0) gap -= 1.2;
      const r = rand.range(2.3, this.plan.boss ? 4.6 : 4.2);
      const x = rand.range(-this.hw + 7, this.hw - 7);
      const y = rand.range(-this.hh + 8, this.hh - 8);
      const d = Math.hypot(x, y);
      if (d < ISLAND_R + 11 + r) continue;
      // Le chenal au sud du port reste dégagé.
      if (y > 0 && Math.abs(x) < 9 + r && y < 34) continue;
      if (this.reefs.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + gap - 4)) continue;
      this.addReef(x, y, r);
    }
    const marked = rand.shuffle(this.reefs).slice(0, this.mods.buoys);
    for (const reef of marked) reef.buoy = true;
  }

  addReef(x, y, r) {
    const reef = { id: this.nextId++, x, y, r, seen: this.plan.weather === 'pleine' || this.memory === Infinity ? 1 : 0, buoy: false, shape: Math.floor(this.rand() * 1e6), born: this.time };
    this.reefs.push(reef);
    return reef;
  }

  queueShips() {
    const { plan, rand } = this;
    this.queue = [];
    let at = 1.2;
    for (let i = 0; i < plan.ships; i++) {
      let type = rand.weighted(plan.types);
      if (this.night === 1) type = 'barque';
      this.queue.push({ at, type });
      at += plan.gap * rand.range(0.75, 1.25);
    }
  }

  queueFoes() {
    const { plan, rand } = this;
    this.foeQueue = [];
    const span = plan.boss ? 60 : plan.ships * plan.gap;
    for (const [type, count] of Object.entries(plan.foes)) {
      for (let i = 0; i < count; i++) {
        const slot = (i + rand.range(0.25, 0.85)) / count;
        this.foeQueue.push({ type, at: 7 + slot * (span - 9) });
      }
    }
    if (plan.boss) this.foeQueue.push({ type: 'leviathan', at: 9 });
    this.foeQueue.sort((a, b) => a.at - b.at);
  }

  edgePoint(margin = 6) {
    const { rand, hw, hh } = this;
    const per = 2 * (hw + hh);
    let p = rand() * per;
    if (p < hw * 2) return { x: p - hw, y: -hh - margin };
    p -= hw * 2;
    if (p < hh * 2) return { x: hw + margin, y: p - hh };
    // Moins d'arrivées par le sud, où le port est trop facile à atteindre.
    p = rand() * (hw * 2 + hh * 2);
    if (p < hh * 2) return { x: -hw - margin, y: p - hh };
    return { x: p - hh * 2 - hw, y: hh + margin };
  }

  spawnShip(type) {
    const { rand } = this;
    const spec = SHIPS[type];
    let from;
    for (let i = 0; i < 12; i++) {
      from = this.edgePoint();
      if (!this.ships.some((s) => s.state === 'sail' && dist(s, from) < 22)) break;
    }
    // La plupart des navires arrivent droit sur un danger : récif ou île.
    let aim = { x: rand.range(-14, 14), y: rand.range(-14, 14) };
    const inland = Math.atan2(-from.y, -from.x);
    const ahead = this.reefs.filter((r) => Math.abs(wrap(Math.atan2(r.y - from.y, r.x - from.x) - inland)) < 0.75 && dist(r, from) > 24);
    if (ahead.length && rand() < 0.6) aim = rand.pick(ahead);
    const h = Math.atan2(aim.y - from.y, aim.x - from.x);
    const ship = {
      id: this.nextId++, type, ghost: type === 'fantome', x: from.x, y: from.y, h, r: spec.r,
      speed: spec.speed * this.pace, v: spec.speed, turn: spec.turn,
      hull: spec.hull + this.mods.hull, state: 'sail', alert: 0, lit: false, danger: 99, held: 0, bite: 0,
      dockT: 0, entered: false, hp: 2.4, age: 0, bump: 0,
    };
    this.ships.push(ship);
    this.emit(ship.ghost ? 'fantome' : type === 'canot' ? 'canot' : 'navire', { id: ship.id, x: ship.x, y: ship.y, kind: type });
    return ship;
  }

  spawnFoe(type) {
    const { rand } = this;
    const id = this.nextId++;
    if (type === 'fantome') return this.spawnShip('fantome');
    if (type === 'leviathan') {
      const from = this.edgePoint(14);
      this.boss = {
        id, type, x: from.x, y: from.y, h: Math.atan2(-from.y, -from.x), hp: 12, maxHp: 12, state: 'swim', t: 5, rage: false,
        orbit: rand.sign(), burnt: 0, burned: false, trail: [], aim: { x: 0, y: 0 }, lit: false, r: 3.2, wave: 0,
      };
      this.emit('leviathan', { x: from.x, y: from.y });
      return this.boss;
    }
    let foe = null;
    if (type === 'ombre') {
      const from = this.edgePoint(4);
      foe = { x: from.x, y: from.y, h: Math.atan2(-from.y, -from.x), hp: 1, maxHp: 1, r: 2 };
    } else if (type === 'phalene') {
      const from = this.edgePoint(4);
      foe = { x: from.x, y: from.y, h: 0, hp: 2.6, maxHp: 2.6, r: 1.2, phase: rand.range(0, TAU) };
    } else if (type === 'feu') {
      const free = this.reefs.filter((r) => !r.buoy && !this.foes.some((f) => f.type === 'feu' && f.reef === r.id));
      if (!free.length) return null;
      const reef = rand.pick(free);
      foe = { x: reef.x, y: reef.y, h: 0, hp: 1.1, maxHp: 1.1, r: 1.4, reef: reef.id };
    } else if (type === 'kraken') {
      const prey = this.ships.filter((s) => this.prey(s));
      let spot = null;
      for (let i = 0; i < 60 && !spot; i++) {
        const s = prey.length && i < 18 ? rand.pick(prey) : null;
        const p = s
          ? { x: s.x + Math.cos(s.h) * s.speed * 5 + rand.range(-6, 6), y: s.y + Math.sin(s.h) * s.speed * 5 + rand.range(-6, 6) }
          : { x: rand.range(-this.hw + 12, this.hw - 12), y: rand.range(-this.hh + 12, this.hh - 12) };
        const open = Math.hypot(p.x, p.y) > ISLAND_R + 15 && Math.abs(p.x) < this.hw - 8 && Math.abs(p.y) < this.hh - 8
          && dist(p, PORT) > 20 && !this.reefs.some((r) => dist(r, p) < r.r + 7);
        if (open) spot = p;
      }
      if (!spot) return null;
      foe = { ...spot, h: 0, hp: 1.7, maxHp: 1.7, r: 6.5, state: 'bubble', t: 3, prey: 0 };
    }
    Object.assign(foe, { id, type, age: 0, lit: false, stun: 0, dead: false });
    this.foes.push(foe);
    this.emit('monstre', { kind: type, x: foe.x, y: foe.y, id });
    return foe;
  }

  // --- Boucle --------------------------------------------------------------

  // input : { x, y, held, flash } en coordonnées de mer.
  step(dt, input) {
    if (this.over) return;
    this.time += dt;
    this.moveBeam(dt, input);
    if (input.flash) this.fireFlash();
    this.flashTime = Math.max(0, this.flashTime - dt);
    this.stepWeather(dt);
    this.stepSpawns(dt);
    this.stepReefs(dt);
    for (const ship of this.ships) this.stepShip(ship, dt);
    this.bumpShips();
    for (const foe of this.foes) this.stepFoe(foe, dt);
    if (this.boss) this.stepBoss(this.boss, dt);
    this.ships = this.ships.filter((s) => s.state !== 'gone');
    this.foes = this.foes.filter((f) => !f.dead);
    this.checkEnd();
  }

  moveBeam(dt, input) {
    const b = this.beam;
    b.held = !!input.held;
    if (b.held) {
      const a = Math.atan2(input.y, input.x);
      const r = clamp(Math.hypot(input.x, input.y), 5, Math.hypot(this.hw, this.hh));
      const maxA = 3.0 * this.mods.swing * dt;
      b.a = wrap(b.a + clamp(wrap(a - b.a) * Math.min(1, dt * 14), -maxA, maxA));
      b.r += clamp((r - b.r) * Math.min(1, dt * 14), -150 * dt, 150 * dt);
    } else {
      // Sans consigne, le phare balaie l'horizon.
      b.a = wrap(b.a + 0.55 * dt);
      const cruise = Math.min(this.hw, this.hh) * (0.72 + 0.2 * Math.sin(this.time * 0.5));
      b.r += (cruise - b.r) * Math.min(1, dt * 1.2);
    }
    const moths = this.foes.filter((f) => f.type === 'phalene' && f.cling).length;
    b.dim += (Math.min(0.5, moths * 0.1) - b.dim) * Math.min(1, dt * 4);
    b.R = SPOT_R * this.mods.spot * this.spotMul * (1 - b.dim);
    this.placeBeam();
  }

  placeBeam() {
    const b = this.beam;
    b.x = Math.cos(b.a) * b.r;
    b.y = Math.sin(b.a) * b.r;
    b.mx = -b.x;
    b.my = -b.y;
    b.mR = this.mods.mirror ? b.R * 0.8 : 0;
  }

  // Le point est-il dans la lumière qui brûle (rond principal ou second faisceau) ?
  inLight(o, r = 0) {
    const b = this.beam;
    if (b.held && Math.hypot(o.x - b.x, o.y - b.y) < b.R + r * 0.6) return true;
    return b.held && b.mR > 0 && Math.hypot(o.x - b.mx, o.y - b.my) < b.mR + r * 0.6;
  }

  fireFlash() {
    if (this.flash < 1 || this.flashTime > 0) return;
    this.flash -= 1;
    this.flashTime = FLASH_TIME;
    for (const reef of this.reefs) reef.seen = 1;
    for (const foe of this.foes) {
      foe.stun = FLASH_TIME;
      foe.hp -= foe.type === 'phalene' ? 9 : 0.9;
      if (foe.type === 'kraken') this.releasePrey(foe);
    }
    for (const s of this.ships) if (s.ghost) s.hp -= 1.2;
    if (this.boss && this.boss.state !== 'stun') {
      this.boss.state = 'swim';
      this.boss.t = 4;
    }
    this.emit('eclat');
  }

  stepWeather(dt) {
    this.lightning = Math.max(0, this.lightning - dt);
    if (this.plan.weather !== 'orage' || this.time < this.nextLightning) return;
    this.nextLightning = this.time + this.rand.range(8, 14);
    this.lightning = 0.9;
    for (const reef of this.reefs) reef.seen = Math.max(reef.seen, 0.8);
    const gust = this.rand.sign() * this.rand.range(0.25, 0.5);
    for (const s of this.ships) if (s.state === 'sail' && !s.lit && !s.ghost && s.entered) s.h = wrap(s.h + gust);
    this.emit('foudre', { x: this.rand.range(-this.hw, this.hw), y: this.rand.range(-this.hh, this.hh), gust });
  }

  stepSpawns(dt) {
    const active = this.ships.filter((s) => this.prey(s)).length;
    if (this.queue.length && !(this.boss && this.boss.state === 'dead')) {
      // Une mer vide fait venir le navire suivant sans attendre.
      if (active === 0 && this.queue[0].at > this.time + 1.4) {
        const skip = this.queue[0].at - this.time - 1.4;
        for (const q of this.queue) q.at -= skip;
      }
      if (this.queue[0].at <= this.time) {
        if (active < this.plan.cap) this.spawnShip(this.queue.shift().type);
        else for (const q of this.queue) q.at += dt;
      }
    }
    while (this.foeQueue.length && this.foeQueue[0].at <= this.time) this.spawnFoe(this.foeQueue.shift().type);
  }

  stepReefs(dt) {
    const floor = this.plan.weather === 'pleine' ? 0.55 : 0;
    for (const reef of this.reefs) {
      const b = this.beam;
      const lit = Math.hypot(reef.x - b.x, reef.y - b.y) < b.R + reef.r
        || (b.mR > 0 && Math.hypot(reef.x - b.mx, reef.y - b.my) < b.mR + reef.r);
      if (lit) reef.seen = Math.min(1, reef.seen + dt * 5);
      else reef.seen = Math.max(floor, reef.seen - dt / this.memory);
    }
    if (this.boss && this.boss.state !== 'dead' && this.reefs.length < 5) this.raiseReefs();
  }

  // Pendant le combat final, la mer découvre de nouveaux récifs quand il en manque.
  raiseReefs() {
    for (let i = 0; i < 60; i++) {
      const x = this.rand.range(-this.hw + 9, this.hw - 9);
      const y = this.rand.range(-this.hh + 9, this.hh - 9);
      const r = this.rand.range(2.8, 4.4);
      if (Math.hypot(x, y) < ISLAND_R + 13 + r || (y > 0 && Math.abs(x) < 10 + r && y < 34)) continue;
      if (this.reefs.some((o) => dist(o, { x, y }) < o.r + r + 8)) continue;
      if (this.ships.some((s) => s.state === 'sail' && dist(s, { x, y }) < 16)) continue;
      const reef = this.addReef(x, y, r);
      reef.seen = 1;
      this.emit('recif', { id: reef.id, x, y });
      return;
    }
  }

  // --- Navires -------------------------------------------------------------

  // Distance libre dans la direction h avant de toucher un obstacle de la liste.
  clearance(s, h, look, obstacles, pad = 0.7) {
    const dx = Math.cos(h);
    const dy = Math.sin(h);
    let best = look;
    for (const o of obstacles) {
      const rx = o.x - s.x;
      const ry = o.y - s.y;
      const f = rx * dx + ry * dy;
      if (f <= 0) continue;
      const lat = Math.abs(rx * dy - ry * dx);
      const need = o.r + s.r + pad;
      if (lat >= need) continue;
      best = Math.min(best, Math.max(0, f - Math.sqrt(need * need - lat * lat)));
    }
    return best;
  }

  // Le cap le plus proche de celui voulu qui ne mène pas sur un rocher.
  safeHeading(s, want, look, obstacles) {
    let best = want;
    let bestClear = -1;
    for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8]) {
      const clear = this.clearance(s, want + off, look, obstacles);
      if (clear >= look) return want + off;
      if (clear > bestClear) [best, bestClear] = [want + off, clear];
    }
    return best;
  }

  stepShip(s, dt) {
    s.age += dt;
    s.bump = Math.max(0, s.bump - dt);
    if (s.state === 'sink') {
      s.dockT += dt;
      s.v *= 1 - dt * 2;
      s.x += Math.cos(s.h) * s.v * dt;
      s.y += Math.sin(s.h) * s.v * dt;
      if (s.dockT > 3) s.state = 'gone';
      return;
    }
    if (s.state === 'dock') return this.stepDocking(s, dt);

    const b = this.beam;
    s.lit = b.held && Math.hypot(s.x - b.x, s.y - b.y) < b.R + s.r * 0.5;
    if (s.ghost) return this.stepGhost(s, dt);
    if (s.raft && (s.left -= dt) <= 0) {
      s.state = 'sink';
      s.dockT = 0;
      this.emit('englouti', { id: s.id, x: s.x, y: s.y });
      return;
    }
    if (s.lit || this.flashTime > 0) s.alert = this.mods.alert;
    else s.alert = Math.max(0, s.alert - dt);

    // Un navire détourné avant d'entrer finit par revenir, au lieu de se perdre au large.
    if (!s.entered && ((Math.abs(s.x) < this.hw && Math.abs(s.y) < this.hh) || s.age > 5)) s.entered = true;
    const outside = Math.abs(s.x) > this.hw - 1 || Math.abs(s.y) > this.hh - 1;

    let want = null;
    let turn = s.turn;
    let v0 = 1;
    let lured = false;
    if (s.lit) {
      const d = Math.hypot(b.x - s.x, b.y - s.y);
      if (d > 1.8) want = Math.atan2(b.y - s.y, b.x - s.x);
    } else if (s.entered && outside) {
      want = Math.atan2(-s.y, -s.x);
    } else if (s.alert <= 0) {
      // Un feu follet attire les navires qui n'ont pas vu le phare récemment.
      const feu = this.foes.find((f) => f.type === 'feu' && f.stun <= 0 && dist(f, s) < 32);
      if (feu) {
        want = Math.atan2(feu.y - s.y, feu.x - s.x);
        turn *= 0.45;
        lured = true;
      }
    }
    s.lured = lured;

    // Éclairé ou tout juste éclairé, l'équipage voit les rochers. Une bouée suffit toujours.
    const all = this.reefs.concat({ x: 0, y: 0, r: ISLAND_R });
    const known = s.alert > 0 ? all : all.filter((o) => o.buoy);
    if (known.length && !lured) {
      const base = want ?? s.h;
      const look = 7 + s.r + s.speed * (1.1 / s.turn);
      const safe = this.safeHeading(s, base, look, known);
      if (want !== null || Math.abs(wrap(safe - base)) > 0.01) want = safe;
    }
    if (want !== null) s.h = wrap(s.h + clamp(wrap(want - s.h), -turn * dt, turn * dt));

    // Un canot attend la lumière pour ramer.
    if (s.raft && s.alert <= 0) v0 = 0.18;
    let v = v0 * s.speed * (s.lit ? this.mods.litSpeed : s.alert > 0 ? 1 : this.mods.darkSpeed);
    if (s.bite > 0) v *= 0.45;
    if (s.held) v = 0;
    s.v += (v - s.v) * Math.min(1, dt * 3);
    const drift = s.held ? 0 : 1;
    s.x += (Math.cos(s.h) * s.v + this.current.x * drift) * dt;
    s.y += (Math.sin(s.h) * s.v + this.current.y * drift) * dt;
    s.bite = Math.max(0, s.bite - dt * 0.4);

    // Temps avant le choc sur la route actuelle : sert aux alertes à l'écran.
    const free = this.clearance(s, s.h, 60, all, 0);
    s.danger = free >= 60 || s.held ? 99 : free / Math.max(1, s.v);

    if (dist(s, PORT) < 7.5 * this.mods.dock && this.clearance(s, Math.atan2(PORT.y - s.y, PORT.x - s.x), Math.max(0, dist(s, PORT) - 1), all, -0.4) >= Math.max(0, dist(s, PORT) - 1)) {
      this.dock(s);
      return;
    }
    for (const o of all) {
      const d = dist(s, o);
      if (d < o.r * 0.92 + s.r * 0.75) return this.crash(s, o, d);
    }
  }

  stepDocking(s, dt) {
    // Deux temps : rejoindre l'entrée du port, puis glisser le long de la jetée.
    s.dockT += dt;
    const goal = s.inside ? { x: 0, y: 11 } : PORT;
    const d = dist(s, goal);
    const want = Math.atan2(goal.y - s.y, goal.x - s.x);
    s.h = wrap(s.h + clamp(wrap(want - s.h), -3.2 * dt, 3.2 * dt));
    const v = Math.min(8, 2.5 + d);
    s.x += Math.cos(want) * v * dt;
    s.y += Math.sin(want) * v * dt;
    s.v = v;
    if (d < 1) {
      if (s.inside) s.state = 'gone';
      s.inside = true;
    }
    if (s.dockT > 6) s.state = 'gone';
  }

  dock(s) {
    s.state = 'dock';
    s.dockT = 0;
    s.danger = 99;
    if (s.ghost) {
      this.loseLife(s, 'fantome');
      return;
    }
    if (s.raft) {
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.rescued++;
      this.emit('rescape', { id: s.id, x: s.x, y: s.y });
      return;
    }
    this.saved++;
    this.combo++;
    const mult = Math.min(3, 1 + (this.combo - 1) * 0.1);
    const points = Math.round((SHIPS[s.type].points * mult * this.scoreMul) / 10) * 10;
    this.score += points;
    this.flash = Math.min(this.mods.flashMax, this.flash + 0.2);
    this.emit('port', { id: s.id, x: s.x, y: s.y, points, combo: this.combo, kind: s.type });
  }

  crash(s, o, d) {
    if (s.hull > 0) {
      s.hull--;
      const away = Math.atan2(s.y - o.y, s.x - o.x);
      s.h = wrap(away + this.rand.range(-0.4, 0.4));
      const push = o.r * 0.92 + s.r * 0.75 - d + 0.6;
      s.x += Math.cos(away) * push;
      s.y += Math.sin(away) * push;
      s.v = 1;
      s.bump = 0.8;
      s.alert = Math.max(s.alert, 1.2);
      this.emit('choc', { id: s.id, x: s.x, y: s.y });
      return;
    }
    this.sink(s, 'recif');
  }

  sink(s, cause) {
    if (s.state !== 'sail') return;
    s.state = 'sink';
    s.dockT = 0;
    s.danger = 99;
    this.lost++;
    this.combo = 0;
    this.loseLife(s, cause);
    if (!this.over) this.launchRaft(s);
  }

  // Un naufrage laisse un canot : le ramener au port rallume la lanterne perdue.
  launchRaft(s) {
    const near = this.reefs.reduce((best, o) => (dist(o, s) < dist(best, s) ? o : best), { x: 0, y: 0 });
    const away = Math.atan2(s.y - near.y, s.x - near.x);
    const raft = this.spawnShip('canot');
    Object.assign(raft, {
      x: clamp(s.x + Math.cos(away) * 3.5, -this.hw + 3, this.hw - 3), y: clamp(s.y + Math.sin(away) * 3.5, -this.hh + 3, this.hh - 3),
      h: away, raft: true, hull: 99, entered: true, speed: SHIPS.canot.speed * this.mods.raft, left: RAFT_TIME * (this.mods.raft > 1 ? 1.4 : 1), drift: true,
    });
    raft.total = raft.left;
  }

  loseLife(s, cause) {
    this.lives--;
    if (s.ghost) [this.combo, this.haunted] = [0, true];
    this.emit('perdu', { id: s.id, x: s.x, y: s.y, cause, kind: s.type });
    if (this.lives <= 0) {
      this.lives = 0;
      this.over = 'naufrage';
      this.emit('fin', { result: 'naufrage' });
    }
  }

  // Le vaisseau fantôme va seul vers le port : il faut le dissiper, pas le guider.
  stepGhost(s, dt) {
    if (this.inLight(s, s.r)) s.hp -= dt * this.mods.burn;
    if (s.hp <= 0) {
      s.state = 'gone';
      this.kill(s, 'fantome', 200);
      return;
    }
    const lit = this.inLight(s, s.r);
    let want = Math.atan2(PORT.y - s.y, PORT.x - s.x);
    if (s.y < 12 && Math.hypot(s.x, s.y) < 40) {
      // Contourne l'île au lieu de la traverser.
      const side = s.x >= 0 ? 1 : -1;
      if (Math.abs(s.x) < 20) want = Math.atan2(PORT.y + 4 - s.y, side * 22 - s.x);
    }
    s.h = wrap(s.h + clamp(wrap(want - s.h), -s.turn * dt, s.turn * dt));
    s.v = s.speed * (lit || this.flashTime > 0 ? 0.35 : 1);
    s.x += Math.cos(s.h) * s.v * dt;
    s.y += Math.sin(s.h) * s.v * dt;
    if (dist(s, PORT) < 5) this.dock(s);
  }

  bumpShips() {
    const list = this.ships.filter((s) => s.state === 'sail' && !s.ghost);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const d = dist(a, b);
        const min = (a.r + b.r) * 0.85;
        if (d >= min || d === 0) continue;
        const nx = (b.x - a.x) / d;
        const ny = (b.y - a.y) / d;
        const push = (min - d) / 2 + 0.05;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        if (a.bump <= 0 && b.bump <= 0) {
          const away = Math.atan2(ny, nx);
          a.h = wrap(a.h + clamp(wrap(away + Math.PI - a.h), -0.7, 0.7));
          b.h = wrap(b.h + clamp(wrap(away - b.h), -0.7, 0.7));
          a.bump = b.bump = 1;
          this.emit('heurt', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        }
      }
    }
  }

  // --- Monstres ------------------------------------------------------------

  kill(f, kind, points) {
    const gain = Math.round((points * this.scoreMul) / 10) * 10;
    this.score += gain;
    this.kills++;
    f.dead = true;
    this.emit('brule', { kind, x: f.x, y: f.y, points: gain, id: f.id });
  }

  releasePrey(f) {
    const prey = this.ships.find((s) => s.held === f.id);
    if (prey) prey.held = 0;
    f.prey = 0;
  }

  stepFoe(f, dt) {
    f.age += dt;
    f.stun = Math.max(0, f.stun - dt);
    const hidden = f.type === 'kraken' && f.state === 'bubble';
    f.lit = !hidden && this.inLight(f, f.type === 'kraken' ? 3 : f.r);
    if (f.lit) f.hp -= dt * this.mods.burn;
    if (f.hp <= 0) {
      if (f.type === 'kraken') this.releasePrey(f);
      this.kill(f, f.type, { ombre: 50, feu: 50, kraken: 150, phalene: 20 }[f.type]);
      return;
    }
    if (f.stun > 0) return;
    if (f.type === 'ombre') this.stepShade(f, dt);
    else if (f.type === 'phalene') this.stepMoth(f, dt);
    else if (f.type === 'kraken') this.stepKraken(f, dt);
  }

  stepShade(f, dt) {
    let prey = null;
    let best = 1e9;
    for (const s of this.ships) {
      if (!this.prey(s) || s.held) continue;
      const d = dist(s, f) + (s.lit ? 25 : 0);
      if (d < best) [best, prey] = [d, s];
    }
    const want = prey ? Math.atan2(prey.y - f.y, prey.x - f.x) : Math.atan2(-f.y, -f.x) + 1.4;
    f.h = wrap(f.h + clamp(wrap(want + Math.sin(f.age * 2.4) * 0.35 - f.h), -2.4 * dt, 2.4 * dt));
    const speed = (4.9 + Math.min(this.night, 14) * 0.17) * (f.lit ? 0.2 : 1);
    f.x += Math.cos(f.h) * speed * dt;
    f.y += Math.sin(f.h) * speed * dt;
    // L'île repousse les ombres.
    const d0 = Math.hypot(f.x, f.y);
    if (d0 < ISLAND_R + 4) {
      f.x *= (ISLAND_R + 4) / d0;
      f.y *= (ISLAND_R + 4) / d0;
    }
    if (prey && dist(prey, f) < prey.r + 1.7) {
      if (prey.bite === 0) this.emit('morsure', { x: prey.x, y: prey.y, id: prey.id });
      prey.bite += dt * 1.4;
      if (prey.bite > 2.1) {
        this.sink(prey, 'ombre');
        f.hp = 0.6;
      }
    }
  }

  stepMoth(f, dt) {
    const b = this.beam;
    const t = b.held ? b : { x: Math.cos(f.phase + this.time * 0.4) * 30, y: Math.sin(f.phase + this.time * 0.4) * 30 };
    const d = dist(f, t);
    const orbit = b.R * 0.45;
    const gx = t.x + Math.cos(f.phase + this.time * 2.2) * orbit;
    const gy = t.y + Math.sin(f.phase + this.time * 2.2) * orbit;
    const a = Math.atan2(gy - f.y, gx - f.x);
    f.h = wrap(f.h + clamp(wrap(a - f.h), -7 * dt, 7 * dt));
    const speed = Math.min(15, Math.hypot(gx - f.x, gy - f.y) * 5);
    f.x += Math.cos(a) * speed * dt;
    f.y += Math.sin(a) * speed * dt;
    f.cling = b.held && d < b.R * 0.9;
  }

  stepKraken(f, dt) {
    f.t -= dt;
    if (f.state === 'bubble') {
      if (f.t <= 0) {
        f.state = 'up';
        f.t = 11;
        this.emit('kraken', { x: f.x, y: f.y, id: f.id });
      }
      return;
    }
    let prey = f.prey ? this.ships.find((s) => s.id === f.prey && s.state === 'sail') : null;
    if (!prey) {
      f.prey = 0;
      prey = this.ships.find((s) => this.prey(s) && !s.held && dist(s, f) < f.r);
      if (prey) {
        f.prey = prey.id;
        prey.held = f.id;
        f.grip = 0;
        this.emit('prise', { x: prey.x, y: prey.y, id: prey.id });
      }
    }
    if (prey) {
      // La lumière desserre la prise ; sinon le navire est entraîné au centre.
      prey.x += (f.x - prey.x) * dt * 0.5;
      prey.y += (f.y - prey.y) * dt * 0.5;
      if (!f.lit) f.grip += dt;
      f.t = Math.max(f.t, 1);
      if (f.grip > 6) {
        prey.held = 0;
        this.sink(prey, 'kraken');
        f.prey = 0;
        f.t = 0;
      }
    } else if (f.t <= 0) {
      f.dead = true;
      this.emit('plonge', { x: f.x, y: f.y, id: f.id });
    }
  }

  // --- Léviathan -----------------------------------------------------------

  stepBoss(m, dt) {
    const b = this.beam;
    m.t -= dt;
    m.wave += dt;
    m.lit = this.inLight(m, m.r + 1);
    const go = (speed) => {
      m.x += Math.cos(m.h) * speed * dt;
      m.y += Math.sin(m.h) * speed * dt;
    };
    if (m.state === 'swim') {
      const ring = Math.min(this.hw, this.hh) * 0.98;
      const a = Math.atan2(m.y, m.x) + 0.55 * m.orbit;
      const want = Math.atan2(Math.sin(a) * ring - m.y, Math.cos(a) * ring - m.x);
      m.h = wrap(m.h + clamp(wrap(want - m.h), -1.7 * dt, 1.7 * dt));
      go(10);
      if (m.t <= 0 && Math.abs(m.x) < this.hw + 2 && Math.abs(m.y) < this.hh + 2) {
        m.state = 'aim';
        m.t = m.rage ? 1.15 : 1.5;
        this.emit('rugit', { x: m.x, y: m.y });
      }
    } else if (m.state === 'aim') {
      // Il vise la lumière. Sans lumière, il vise le navire le plus proche.
      let target = b.held ? b : null;
      if (!target) {
        for (const s of this.ships) if (this.prey(s) && (!target || dist(s, m) < dist(target, m))) target = s;
      }
      target = target ?? { x: 0, y: 0 };
      if (m.t > 0.3) m.aim = { x: target.x, y: target.y };
      const want = Math.atan2(m.aim.y - m.y, m.aim.x - m.x);
      m.h = wrap(m.h + clamp(wrap(want - m.h), -4.2 * dt, 4.2 * dt));
      go(1.5);
      if (m.t <= 0) {
        m.state = 'charge';
        m.t = 2.3;
        m.h = want;
        this.emit('charge', { x: m.x, y: m.y });
      }
    } else if (m.state === 'charge') {
      go(36);
      for (const s of this.ships) if (this.prey(s) && dist(s, m) < m.r + s.r * 0.7) this.sink(s, 'leviathan');
      const hit = this.reefs.find((r) => dist(r, m) < r.r + m.r * 0.8);
      if (hit) {
        this.reefs = this.reefs.filter((r) => r !== hit);
        this.emit('fracas', { x: hit.x, y: hit.y, id: hit.id });
        this.stunBoss(m, 2);
      } else if (Math.hypot(m.x, m.y) < ISLAND_R + 2) {
        this.emit('phare', { x: m.x, y: m.y });
        this.stunBoss(m, 0);
      } else if (m.t <= 0 || Math.abs(m.x) > this.hw + 12 || Math.abs(m.y) > this.hh + 12) {
        this.bossSwim(m);
      }
    } else if (m.state === 'stun') {
      if (m.lit && !m.burned) {
        m.burnt += dt * this.mods.burn;
        if (m.burnt > 1.8) {
          m.burned = true;
          this.hurtBoss(m, 1);
        }
      }
      if (m.state === 'stun' && m.t <= 0) this.bossSwim(m);
    } else if (m.state === 'dead') {
      go(2);
    }
    // La trace se mesure en distance : le corps garde sa longueur même quand il s'arrête.
    if (!m.trail.length || dist(m.trail[0], m) > 0.3) m.trail.unshift({ x: m.x, y: m.y });
    if (m.trail.length > 300) m.trail.length = 300;
  }

  bossSwim(m) {
    m.state = 'swim';
    m.t = m.rage ? this.rand.range(1.6, 2.8) : this.rand.range(3.2, 5);
    m.orbit = this.rand.sign();
    // Blessé, il appelle des ombres.
    if (m.rage && this.foes.filter((f) => f.type === 'ombre').length < 2) this.spawnFoe('ombre');
  }

  stunBoss(m, damage) {
    m.state = 'stun';
    m.t = 4.6;
    m.burnt = 0;
    m.burned = false;
    // Il recule un peu pour ne pas rester dans la roche.
    m.x -= Math.cos(m.h) * 2;
    m.y -= Math.sin(m.h) * 2;
    if (damage) this.hurtBoss(m, damage);
  }

  hurtBoss(m, damage) {
    m.hp = Math.max(0, m.hp - damage);
    this.emit('blesse', { x: m.x, y: m.y, hp: m.hp });
    if (m.hp > 0) {
      if (m.hp <= m.maxHp / 2 && !m.rage) {
        m.rage = true;
        this.emit('rage', { x: m.x, y: m.y });
      }
      return;
    }
    m.state = 'dead';
    m.t = 5;
    this.score += Math.round(2000 * this.scoreMul);
    this.kills++;
    this.queue = [];
    this.foeQueue = [];
    for (const f of this.foes) f.hp = 0;
    this.emit('victoire', { x: m.x, y: m.y });
  }

  checkEnd() {
    if (this.over) return;
    if (this.plan.boss) {
      if (!this.boss || this.boss.state !== 'dead' || this.boss.t > 0) return;
      // Le calme revenu, les derniers navires rentrent sans danger.
    } else if (this.remaining > 0 || this.ships.some((s) => s.raft && s.state !== 'sink')) return;
    this.perfect = this.lost === 0 && !this.haunted;
    if (this.perfect) this.score += 500;
    this.over = 'aube';
    this.emit('fin', { result: 'aube', perfect: this.perfect });
  }
}
