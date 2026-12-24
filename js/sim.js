// Les règles d’une nuit. Aucun affichage ici : le moteur avance par petits pas et
// range dans `events` ce que l'image et le son doivent montrer.
import { makeRng, mixSeed } from './rng.js';
import { DUO, SHIPS, nightPlan } from './nights.js';
import { LAST_NIGHT } from './seas.js';
import { MONSTERS } from './monsters.js';
import { BOSSES, SWEPT, fireSpots, TOWER_Y } from './bosses.js';
import { KEEPERS, SLOW } from './keepers.js';
import { armed, artBusy, glare, netted, popBelt, setArts, stepArts } from './arts.js';
import { SPECIALS } from './specials.js';
import { RETOUR, stepPost, talePlan } from './epilogue.js';
import { FAMILLE, familyPlan } from './family.js';
import { VEILLEE, veilleePlan } from './veillee.js';
import { LAMPARO, lamparoPlan } from './lamparo.js';
import { PUREE, pureePlan } from './foghorn.js';
import { VIVIER, vivierPlan } from './vivier.js';
import { HELM, helmPlan } from './helm.js';
import { edgeAt, trialPlan, verdict } from './trials.js';
import { charm, looming, makeBells, makeRoofs, makeTide, stepBells, stepTide } from './tides.js';
import { above, airLeft, aloft, makeVents, stepAir, updraft } from './sky.js';
import { behind, carve, follow, makeMires, mireLeft, stepMire, stepTracks } from './dunes.js';
import { flip, flipped, gaps, makeTwins, pairUp, placeTwins, stepCracks, together } from './mirror.js';
import { comers, fairLane, gearLeft, makeGears, makeWheels, stepSpring, stepWheels, teeth, vigour } from './gears.js';
import { planSurprise, stepSurprise } from './surprises.js';
import { planErrand, stepErrand } from './errands.js';
import { makeTurn, setSky, skyLevels, stepTurn } from './turns.js';
import { ECHO_WAIT, TOW_SPEED, burst, insure, moored, stepEcho, stepLamps, stepTug } from './wonders.js';
import { ISLAND_R, PORT, SPOT_R, FLASH_TIME, MAX_LIVES, RAFT_TIME, TAU, clamp, wrap, dist, steer, toward } from './space.js';

export { STEP, ISLAND_R, PORT, SPOT_R, FLASH_TIME, MAX_LIVES, RAFT_TIME, boundsFor } from './space.js';

const ISLAND = { x: 0, y: 0, r: ISLAND_R };
const POOL_R = 12;
const BOMB_R = 4.8;
export const BOMB_TIME = 2.8;
const CLOSE_CALL = 1.5; // secondes avant le choc
const FAIR = 4.5; // secondes de mer libre devant un navire qui arrive
const HOMING = 6; // secondes de route faites seul, quand les pigeons sont passés
const IDLE = { held: false };
const FROST_TIME = 10; // secondes avant qu'un navire gelé coule

// Les nuits où rien ne se perd : leur programme, puis leurs règles.
const STORIES = { retour: [talePlan, RETOUR], famille: [familyPlan, FAMILLE], chant: [veilleePlan, VEILLEE], barre: [helmPlan, HELM], lamparo: [lamparoPlan, LAMPARO], puree: [pureePlan, PUREE], vivier: [vivierPlan, VIVIER] };

export class Night {
  constructor({ seed, night, sea = 'cap', keeper = 'rosalie', art = false, mods, lives, combo = 0, flash = 1, letter = false, noel = false, odd = null, twist = null, duo = false, trial = null, tale = '', concert = null, helm = null, lamparo = null, fog = null, maxLives = KEEPERS[keeper].lives ?? MAX_LIVES, bounds }) {
    this.plan = tale ? STORIES[tale][0](concert ?? helm ?? lamparo ?? fog) : trial ? trialPlan(trial) : nightPlan(seed, night, sea, twist, duo);
    this.trial = trial; // l'épreuve en cours, avec sa règle à part
    this.concert = concert; // l'air de la Veillée, et son allure
    this.helm = helm; // la traversée, quand on est à la barre
    this.fog = fog; // la nuit de brume : sa mer
    this.lamparo = lamparo; // la pêche à la lumière : sa mer, et qui peut venir
    this.tally = 0; // ce que l'épreuve demande de compter
    this.oil = trial?.oil ?? Infinity; // secondes de lumière
    this.wick = 1; // flamme de la chandelle
    this.due = 1; // numéro que le port attend
    const { sky } = this.plan;
    this.night = night;
    this.mods = mods;
    this.rand = makeRng(mixSeed(seed ^ this.plan.salt, night));
    this.bounds = bounds;
    this.hw = bounds.w / 2;
    this.hh = bounds.h / 2;
    this.time = 0;
    this.lives = lives;
    this.keeper = armed(keeper, art);
    this.maxLives = maxLives;
    this.fury = !!twist?.fury; // le maître arrive déjà furieux
    this.homing = !!twist?.homing; // les capitaines connaissent l'adresse du port
    this.combo = combo;
    this.flash = Math.min(flash, mods.flashMax);
    this.flashTime = 0;
    // Pouvoirs des autres gardiens : secondes restantes, et fusée éclairante.
    this.recall = 0;
    this.slow = 0;
    this.phase = 0;
    this.flare = null;
    setArts(this, art);
    this.echo = 0; // secondes avant que le pouvoir se répète
    this.tug = mods.tug ? moored() : null;
    this.burn = mods.burn;
    this.mercy = mods.mercy; // naufrages encore pardonnés
    this.score = 0;
    this.saved = 0;
    this.lost = 0;
    this.causes = {}; // naufrages par cause
    this.kills = 0;
    this.rescued = 0;
    this.haunted = false; // un fantôme a éteint une lanterne
    this.nextId = 1;
    this.events = [];
    this.heard = 0; // événements déjà comptés par l'épreuve
    this.over = null; // 'aube' ou 'naufrage'
    this.ships = [];
    this.foes = [];
    this.boss = null;
    this.lightning = 0;
    this.nextLightning = 6;
    this.scoreMul = mods.score * (sky.score ?? 1);
    this.drift = this.rand.range(0, TAU); // d'où vient le courant, quand il y en a
    setSky(this, skyLevels(this, sky));
    this.turn = makeTurn(this.plan);
    // Les capitaines sont plus pressés de nuit en nuit.
    this.haste = (1 + Math.min(night - 1, 12) * 0.035) * mods.pace;
    this.pace = this.haste * (sky.pace ?? 1);
    const lamp = (a) => ({ a, r: Math.min(this.hw, this.hh) * 0.7, x: 0, y: 0, R: SPOT_R, held: false, dim: 0, off: 0, more: [] });
    this.beam = lamp(Math.PI / 2);
    // À deux, chaque gardien a son faisceau.
    this.beams = duo ? [this.beam, lamp(-Math.PI / 2)] : [this.beam];
    this.caller = this.beam; // celui qui appelle le pouvoir
    // Dans la Mer miroir, chaque lumière a son reflet. `lamps` : tout ce qui guide un navire.
    this.twins = this.plan.glass ? makeTwins(this.beams) : [];
    this.lamps = this.beams.concat(this.twins);
    this.reefs = [];
    this.ice = []; // icebergs : ils dérivent et fondent
    this.pools = []; // tourbillons
    this.bombs = []; // bombes de lave en l'air, ou étoiles qui tombent
    this.stars = []; // étoiles tombées, à repêcher
    this.gates = []; // portes d'étoiles, par paires
    this.bells = []; // cloches d'Ys, sur leurs bouées
    this.vents = []; // colonnes d'air chaud, au-dessus des nuages
    this.mires = []; // sables mouvants
    this.tracks = []; // sillons creusés dans le sable
    this.cracks = []; // fêlures dans le verre
    this.faults = []; // endroits où il se fêle toujours (mers dessinées)
    this.wheels = this.plan.gears ? makeWheels(this) : []; // les grandes roues de la Mer mécanique
    this.nextFlip = 9;
    this.paired = new Map(); // jumeaux déjà rentrés
    this.tide = this.plan.tide ? makeTide(this.plan, mods) : null;
    // Les fois suivantes, les brasiers gardent les braises de la dernière.
    this.fires = this.plan.boss === 'tour' ? fireSpots(this.hw, this.hh, night > LAST_NIGHT ? 0.6 : 0) : [];
    this.nextBomb = trial?.first ?? (trial ? 4 : 10);
    this.nextCrack = trial?.first ?? (trial ? 3 : 8);
    this.makePools(this.plan.pools);
    if (this.plan.roofs) makeRoofs(this, this.plan.roofs);
    this.makeReefs(this.plan.roofs + this.plan.reefs);
    if (this.plan.bells) makeBells(this, this.plan.bells);
    if (this.plan.vents) makeVents(this, this.plan.vents);
    if (this.plan.mires) makeMires(this, this.plan.mires);
    this.makeGates(this.plan.gates);
    this.makeIce(this.plan.ice);
    this.queueShips();
    this.queueFoes();
    if (trial) this.stage(trial);
    this.out = 0; // lampe éteinte, dans la dernière nuit de l'histoire
    this.special = tale ? STORIES[tale][1] : SPECIALS[this.plan.special] ?? null; // la règle d'une grande nuit
    this.prize = false; // deux cartes à l'aube
    this.special?.setup?.(this);
    // Une bouteille par nuit, tant qu'il reste des lettres. Son hasard est à part : il ne change pas la nuit.
    this.bottle = null;
    this.luck = makeRng(mixSeed(seed ^ 0xb077, night));
    this.bottleAt = letter ? this.luck.range(9, 24) : Infinity;
    // À Noël, un traîneau traverse le ciel et sème des cadeaux si on l'éclaire. Hasard à part, lui aussi.
    this.sleigh = null;
    this.gifts = [];
    this.joy = makeRng(mixSeed(seed ^ 0x2412, night));
    this.sleighAt = noel && !this.plan.boss ? this.joy.range(15, 32) : Infinity;
    planSurprise(this, seed, odd);
    planErrand(this, seed, twist?.errand);
    this.placeBeam();
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  takeEvents() {
    const out = this.events;
    this.events = [];
    this.heard = 0;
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
    if (this.wheels.length) return makeGears(this, count);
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
      if (this.pools.some((o) => dist(o, { x, y }) < o.r * 0.75 + r)) continue;
      if (this.fires.some((o) => dist(o, { x, y }) < 9 + r) || (this.fires.length && Math.hypot(x, y + this.hh - TOWER_Y) < 16)) continue;
      this.addReef(x, y, r);
      // Devant un miroir, un récif en vaut souvent deux.
      if (this.plan.even && this.reefs.length < count && Math.abs(x) > 9 && rand() < this.plan.even) this.addReef(-x, y, r);
    }
    const marked = rand.shuffle(this.reefs).slice(0, this.mods.buoys);
    for (const reef of marked) reef.buoy = true;
  }

  addReef(x, y, r) {
    const reef = { id: this.nextId++, x, y, r, seen: this.plan.sky.clear || this.memory === Infinity ? 1 : 0, buoy: false, shape: Math.floor(this.rand() * 1e6), born: this.time };
    if (this.plan.air) reef.low = reef.id % 3 !== 0; // deux pics sur trois se survolent
    this.reefs.push(reef);
    return reef;
  }

  // Tourbillons : au large, jamais sur la route directe du port.
  makePools(count) {
    const { rand } = this;
    for (let i = 0; i < 400 && this.pools.length < count; i++) {
      const p = { x: rand.range(-this.hw + 10, this.hw - 10), y: rand.range(-this.hh + 12, this.hh - 12) };
      if (Math.hypot(p.x, p.y) < ISLAND_R + 17 || dist(p, PORT) < 26) continue;
      if (this.pools.some((o) => dist(o, p) < 40)) continue;
      this.pools.push({ id: this.nextId++, ...p, r: POOL_R, spin: rand.sign() });
    }
  }

  makeIce(count) {
    const { rand } = this;
    for (let i = 0; i < 300 && this.ice.length < count; i++) {
      const p = { x: rand.range(-this.hw + 5, this.hw - 5), y: rand.range(-this.hh + 6, this.hh - 6) };
      const r = rand.range(2.6, 4.4);
      if (Math.hypot(p.x, p.y) < ISLAND_R + 13 + r || dist(p, PORT) < 22 + r) continue;
      if (this.reefs.concat(this.ice).some((o) => dist(o, p) < o.r + r + 5)) continue;
      this.addIce(p, r, rand.range(0, TAU));
    }
    this.nextIce = 6;
  }

  addIce(p, r, h) {
    const v = this.rand.range(0.7, 1.4) * (this.plan.sky.drift ?? 1);
    const o = { id: this.nextId++, x: p.x, y: p.y, r, r0: r, vx: Math.cos(h) * v, vy: Math.sin(h) * v, seen: 0, lit: false, turn: this.rand.range(-0.1, 0.1), shape: Math.floor(this.rand() * 1e6), born: this.time };
    this.ice.push(o);
    return o;
  }

  queueShips() {
    const { plan, rand } = this;
    this.queue = [];
    let at = 1.2;
    for (let i = 0; i < plan.ships; i++) {
      let type = rand.weighted(plan.types);
      if (this.night === 1 && plan.types.barque === 1) type = 'barque';
      this.queue.push({ at, type });
      at += plan.gap * rand.range(0.75, 1.25);
    }
    if (plan.pairs) pairUp(this);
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
    if (plan.boss) this.foeQueue.push({ type: plan.boss, at: 9 });
    this.foeQueue.sort((a, b) => a.at - b.at);
  }

  // La mise en scène d'une épreuve : ses récifs, ses arrivées et ses monstres sont écrits d'avance.
  stage(trial) {
    trial.place?.(this);
    if (trial.fleet) this.queue = trial.fleet(this);
    if (trial.waves) this.foeQueue = trial.waves(this);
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

  // `q` : l'arrivée écrite pour une épreuve, avec sa direction ou sa place.
  spawnShip(type, q = {}) {
    const { rand } = this;
    const spec = SHIPS[type];
    const pair = q.twin ? this.pair : null;
    let from = pair ? flip(pair) : q.deg !== undefined ? edgeAt(this, q.deg) : q.x !== undefined ? q : null;
    for (let i = 0; i < 12 && !from; i++) {
      const p = this.edgePoint();
      if (i === 11 || !this.ships.some((s) => s.state === 'sail' && dist(s, p) < 22)) from = p;
    }
    // La plupart des navires arrivent droit sur un danger : récif ou île.
    let aim = { x: rand.range(-14, 14), y: rand.range(-14, 14) };
    const inland = Math.atan2(-from.y, -from.x);
    const ahead = this.reefs.filter((r) => Math.abs(wrap(Math.atan2(r.y - from.y, r.x - from.x) - inland)) < 0.75 && dist(r, from) > 24);
    if (ahead.length && rand() < 0.6) aim = rand.pick(ahead);
    const h = pair ? this.fairHeading(from, flipped(pair.h), spec) : q.h ?? this.fairHeading(from, Math.atan2(aim.y - from.y, aim.x - from.x), spec);
    const ship = {
      id: this.nextId++, type, ghost: type === 'fantome', x: from.x, y: from.y, h, r: spec.r,
      speed: spec.speed * this.pace, v: spec.speed, turn: spec.turn,
      hull: spec.hull + this.mods.hull, state: 'sail', alert: 0, lit: false, danger: 99, held: 0, bite: 0,
      dockT: 0, entered: false, hp: 2.4, age: 0, bump: 0, frozen: 0, cold: 0, numb: 0, pass: false, dark: 0, lost: 0, gate: 0, guide: this.homing && type !== 'canot' ? HOMING : 0, tow: false,
      air: this.plan.air && type !== 'fantome' && type !== 'canot' ? spec.air ?? {} : null, alt: 1, fog: 0, heat: 0, wet: 0, over: false, // altitude, et secondes passées sur les nuages
      track: 0, leader: 0, fooled: false, stuck: false, mire: 0, // sillon suivi, celui qui l'a creusé, et sables mouvants
      spring: this.plan.gears && type !== 'fantome' && type !== 'canot' ? 1 : null, forever: false, swept: 0, // ressort, et secondes passées contre une aiguille
      twin: pair?.id ?? 0, copy: 0, // le premier des deux jumeaux, et le double qui l'imite
      fear: 99, close: false, // secondes avant le choc quand la lumière l'a rattrapé, et sauvetage de justesse déjà compté
      order: q.order ?? 0, sent: 0, ahead: q.train && !q.head ? this.tail ?? 0 : 0, // numéro à l'entrée du port, renvoi, et navire à suivre dans un convoi
      ...q.with,
    };
    if (q.train) this.tail = ship.id;
    if (pair) pair.twin = pair.id;
    this.ships.push(ship);
    if (!q.quiet) this.emit(ship.ghost ? 'fantome' : type === 'canot' ? 'canot' : 'navire', { id: ship.id, x: ship.x, y: ship.y, kind: type });
    return ship;
  }

  // Un navire n'arrive jamais le nez sur un écueil : on a toujours quelques secondes pour le voir venir.
  fairHeading(from, h, spec) {
    if (this.wheels.length) {
      for (let i = 0; i < 24; i++) {
        const a = h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.09;
        if (fairLane(this, from, a, spec, FAIR)) return a;
      }
      return h;
    }
    const reach = FAIR * spec.speed * this.pace;
    const near = this.reefs.filter((r) => dist(r, from) - r.r - spec.r < reach);
    const clear = (a) => near.every((r) => {
      const [dx, dy] = [r.x - from.x, r.y - from.y];
      const along = dx * Math.cos(a) + dy * Math.sin(a);
      return along < 0 || Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) > r.r + spec.r + 0.6;
    });
    for (let i = 0; i < 24; i++) {
      const a = h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.09;
      if (clear(a)) return a;
    }
    return h;
  }

  spawnFoe(type, more) {
    if (type === 'fantome') return this.spawnShip('fantome');
    const id = this.nextId++;
    const master = BOSSES[type];
    if (master) {
      const spot = master.spawn(this);
      const hp = Math.round(master.hp * (this.beams[1] ? DUO.boss : 1) * (this.fury ? 1.25 : 1));
      this.boss = {
        id, type, h: Math.atan2(-spot.y, -spot.x), hp, maxHp: hp, r: master.r, state: 'swim', rage: this.fury,
        burnt: 0, burned: false, aim: { x: 0, y: 0 }, lit: false, ...spot,
      };
      this.emit('boss', { x: spot.x, y: spot.y, kind: type });
      return this.boss;
    }
    const spot = MONSTERS[type].spawn(this) ?? (more && { h: 0, hp: 1, r: 2.6, charge: 0, rest: 0 });
    if (!spot) return null;
    const foe = { ...spot, ...more, maxHp: spot.hp, id, type, age: 0, lit: false, stun: 0, dead: false };
    this.foes.push(foe);
    this.emit('monstre', { kind: type, x: foe.x, y: foe.y, id });
    return foe;
  }

  // --- Boucle --------------------------------------------------------------

  // input : { x, y, held, flash } en coordonnées de mer. À deux, `mate` : { x, y, held, flash } du second gardien.
  step(dt, input) {
    if (this.over) return;
    if (this.helm) return this.special.own(this, dt, input);
    this.running = true;
    this.moveBeam(dt, input);
    this.running = false;
    const mate = this.beams[1];
    if (input.flash || (mate && input.mate?.flash)) {
      this.caller = mate && (input.mate?.flash || (mate.held && !this.beam.held)) ? mate : this.beam;
      this.usePower();
    }
    this.flashTime = Math.max(0, this.flashTime - dt);
    dt = this.stepPowers(dt);
    this.time += dt;
    stepTurn(this, dt);
    this.stepWeather(dt);
    if (this.tide) stepTide(this, dt);
    this.stepSpawns(dt);
    if (this.wheels.length) stepWheels(this, dt);
    this.stepReefs(dt);
    this.stepIce(dt);
    this.stepBombs(dt);
    this.stepStars(dt);
    stepBells(this, dt);
    this.stepBottle(dt);
    this.stepSleigh(dt);
    this.special?.step?.(this, dt);
    stepEcho(this, dt);
    this.solid = this.rocks();
    this.ahead = this.solid.concat(looming(this)); // ce qui coule un navire, maintenant ou dans un instant
    if (this.wheels.length) this.ahead = this.ahead.concat(comers(this));
    if (this.plan.glass) {
      stepCracks(this, dt);
      this.ahead = this.ahead.concat(gaps(this, true));
      this.solid = this.solid.concat(gaps(this));
    }
    this.hazards = this.ahead.concat(this.pools.map((p) => ({ x: p.x, y: p.y, r: p.r * 0.45 })), this.mires.map((p) => ({ x: p.x, y: p.y, r: p.r * 0.8 })));
    if (this.plan.dry) stepTracks(this, dt);
    stepSurprise(this, dt);
    stepErrand(this, dt);
    if (this.mods.lamps) stepLamps(this, dt);
    if (this.tug) stepTug(this, dt);
    for (const ship of this.ships) this.stepShip(ship, dt);
    this.bumpShips();
    for (const foe of this.foes) this.stepFoe(foe, dt);
    if (this.boss) this.stepBoss(this.boss, dt);
    this.ships = this.ships.filter((s) => s.state !== 'gone');
    this.foes = this.foes.filter((f) => !f.dead);
    if (this.trial) this.stepTrial(dt);
    else this.checkEnd();
  }

  moveBeam(dt, input) {
    if (this.helm) return; // le phare a son propre gardien
    if (this.special?.aim) return this.special.aim(this, dt, input); // la corne de brume se vise autrement
    this.aimBeam(this.beam, dt, input);
    if (this.beams[1]) this.aimBeam(this.beams[1], dt, input.mate ?? IDLE);
    this.placeBeam();
  }

  aimBeam(b, dt, input) {
    b.off = Math.max(0, b.off - dt);
    b.held = !!input.held && b.off <= 0 && this.oil > 0;
    if (b.held) {
      if (this.running) this.oil = Math.max(0, this.oil - dt);
      const side = this.trial?.mirrored ? -1 : 1;
      const to = charm(this, { x: side * input.x, y: side * input.y });
      const a = Math.atan2(to.y, to.x);
      const r = clamp(Math.hypot(to.x, to.y), 5, Math.hypot(this.hw, this.hh));
      const maxA = 3.0 * this.mods.swing * dt;
      if (this.out > 0.5) [b.a, b.r] = [a, r];
      b.a = wrap(b.a + clamp(wrap(a - b.a) * Math.min(1, dt * 14), -maxA, maxA));
      b.r += clamp((r - b.r) * Math.min(1, dt * 14), -150 * dt, 150 * dt);
    } else if (this.out > 0.5) {
      // Lampe éteinte : il ne reste que la main du gardien.
    } else if (this.special?.steady) {
      b.held = true; // à la pêche, la lampe reste où on l'a laissée
    } else {
      // Sans consigne, le phare balaie l'horizon.
      b.a = wrap(b.a + 0.55 * dt);
      const cruise = Math.min(this.hw, this.hh) * (0.72 + 0.2 * Math.sin(this.time * 0.5));
      b.r += (cruise - b.r) * Math.min(1, dt * 1.2);
    }
    const moths = this.foes.filter((f) => f.cling === b || f.cling?.of === b).length;
    const gloom = this.boss?.type === 'tour' && BOSSES.tour.shades(this.boss, b) ? 0.35 : 0;
    b.dim += (Math.min(0.55, moths * 0.1 + gloom) - b.dim) * Math.min(1, dt * 4);
    b.R = SPOT_R * this.mods.spot * this.spotMul * (1 - b.dim) * (0.42 + 0.58 * this.wick) * glare(this);
  }

  placeBeam() {
    for (const b of this.beams) {
      b.x = Math.cos(b.a) * b.r;
      b.y = Math.sin(b.a) * b.r;
    }
    placeTwins(this);
    // Les autres faisceaux : l'opposé de la lentille double, et les deux bras de la rose des vents.
    const b = this.beam;
    b.more = [];
    if (this.mods.mirror) b.more.push({ x: -b.x, y: -b.y, R: b.R * 0.8 });
    if (this.mods.cross) b.more.push({ x: -b.y, y: b.x, R: b.R * 0.65 }, { x: b.y, y: -b.x, R: b.R * 0.65 });
  }

  // Le faisceau dirigé le plus proche de ce point, s'il l'éclaire à `r` près.
  lightOn(o, r = 0) {
    const b = this.nearBeam(o);
    return b.held && dist(o, b) < b.R + r ? b : null;
  }
  nearBeam(o) {
    return this.lamps.reduce((a, b) => (b.held > a.held || (b.held === a.held && dist(o, b) < dist(o, a)) ? b : a));
  }

  // Le point est-il dans la lumière qui brûle (rond principal ou second faisceau) ?
  inLight(o, r = 0) {
    const b = this.beam;
    if (this.lightOn(o, r * 0.6)) return true;
    if (this.flare && dist(o, this.flare) < this.flare.R + r * 0.6) return true;
    if (this.glints.some((g) => dist(o, g) < g.R + r * 0.6)) return true;
    return b.held && b.more.some((m) => dist(o, m) < m.R + r * 0.6);
  }

  get busy() {
    return Math.max(this.flashTime, this.recall, this.slow, this.phase) > 0 || artBusy(this);
  }

  // Le pouvoir du gardien. Il ne coûte rien s'il n'a servi à rien.
  usePower() {
    if (this.special?.press) return this.special.press(this);
    if (this.flash < 1 || this.busy) return;
    if (this.keeper.use(this) === false) return this.emit('refus');
    this.flash -= 1;
    if (this.mods.echo) this.echo = ECHO_WAIT;
    this.emit('eclat', { icon: this.keeper.icon });
  }

  // Le temps qui passe pour les pouvoirs ; renvoie la durée vécue par la mer.
  stepPowers(dt) {
    const calm = this.slow > 0 ? SLOW : 1;
    // La nuit suspendue ralentit tout, sauf la lumière et sa brûlure.
    this.burn = this.mods.burn / calm;
    this.recall = Math.max(0, this.recall - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.phase = Math.max(0, this.phase - dt);
    if (this.flare && (this.flare.t -= dt) <= 0) this.flare = null;
    stepArts(this, dt);
    return dt * calm;
  }

  // L'éclat de Rosalie.
  fireFlash() {
    this.flashTime = FLASH_TIME;
    for (const reef of this.reefs) reef.seen = 1;
    for (const foe of this.foes) {
      const kind = MONSTERS[foe.type];
      foe.stun = FLASH_TIME;
      foe.hp -= kind.flash ?? (kind.burns === false ? 0 : 0.9);
      kind.scare?.(this, foe);
    }
    for (const s of this.ships) if (s.ghost) s.hp -= 1.2;
    if (this.boss && this.boss.state !== 'dead') BOSSES[this.boss.type].flash(this, this.boss);
  }

  stepWeather(dt) {
    this.lightning = Math.max(0, this.lightning - dt);
    if (!this.plan.sky.storm || this.time < this.nextLightning) return;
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
        if (active < this.plan.cap || this.queue[0].twin) {
          const q = this.queue.shift();
          const ship = this.spawnShip(q.type, q);
          if (!q.twin) this.pair = ship; // le modèle de son jumeau, s'il en a un
        } else for (const q of this.queue) q.at += dt;
      }
    }
    while (this.foeQueue.length && this.foeQueue[0].at <= this.time) {
      const f = this.foeQueue.shift();
      this.spawnFoe(f.type, f.with);
    }
  }

  stepReefs(dt) {
    for (const reef of this.reefs) {
      const lit = this.lamps.some((b) => dist(reef, b) < b.R + reef.r)
        || this.beam.more.some((m) => dist(reef, m) < m.R + reef.r)
        || (this.flare && dist(reef, this.flare) < this.flare.R + reef.r);
      if (lit) reef.seen = Math.min(1, reef.seen + dt * 5);
      else reef.seen = Math.max(this.glimmer, reef.seen - dt / this.memory);
    }
  }

  // Tout ce sur quoi une coque se brise.
  rocks() {
    const reefs = this.wheels.length ? teeth(this) : this.reefs.filter((r) => !r.under);
    const list = reefs.concat(this.ice, this.foes.filter((f) => MONSTERS[f.type].rock && !f.dead), ISLAND);
    if ((this.boss?.type === 'tour' || this.boss?.type === 'minuit') && this.boss.state !== 'dead') list.push(this.boss);
    return list;
  }

  breakReef(reef) {
    this.reefs = this.reefs.filter((r) => r !== reef);
    this.emit('fracas', { x: reef.x, y: reef.y, id: reef.id });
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

  // --- Glace, lave et tourbillons ------------------------------------------

  stepIce(dt) {
    const { plan, rand } = this;
    if (!plan.ice && !this.ice.length) return;
    // Contre la Baleine, la glace est une arme : aucune amélioration ne la fait fondre plus vite.
    const melt = 0.42 * (plan.sky.melt ?? 1) * (plan.boss ? 1 : this.mods.melt * Math.sqrt(this.burn)) * dt;
    for (const o of this.ice) {
      o.lit = this.inLight(o, o.r);
      if (o.lit) o.r -= melt;
      o.seen = o.lit ? Math.min(1, o.seen + dt * 5) : Math.max(0, o.seen - dt / this.memory);
      o.x += (o.vx + this.current.x * 0.4) * dt;
      o.y += (o.vy + this.current.y * 0.4) * dt;
      // Ni l'île, ni le port, ni les récifs ne se laissent aborder.
      this.deflect(o, ISLAND, 6);
      this.deflect(o, { x: PORT.x, y: PORT.y + 4, r: 12 }, 3);
      for (const r of this.reefs) this.deflect(o, r, 0.5);
      for (const p of this.ice) if (p !== o) this.deflect(o, p, 0.3);
      if (o.r < 1.35) this.breakIce(o, 'fonte');
      else if (Math.abs(o.x) > this.hw + 8 || Math.abs(o.y) > this.hh + 8) o.gone = true;
    }
    this.ice = this.ice.filter((o) => !o.gone);
    // La banquise en envoie d'autres, depuis les bords.
    if (this.ice.length < plan.ice && this.time > this.nextIce && this.boss?.state !== 'dead') {
      this.nextIce = this.time + (plan.boss ? 3 : 6) * rand.range(0.8, 1.3);
      const p = this.edgePoint(5);
      const h = toward(p, { x: rand.range(-this.hw, this.hw) * 0.7, y: rand.range(-this.hh, this.hh) * 0.7 });
      const o = this.addIce(p, rand.range(2.8, 4.6), h);
      if (plan.boss) [o.vx, o.vy] = [o.vx * 2, o.vy * 2];
    }
  }

  // Écarte un glaçon d'un obstacle et lui fait rebrousser chemin.
  deflect(o, from, margin) {
    const d = dist(o, from);
    const min = from.r + o.r + margin;
    if (d >= min || d === 0) return;
    const nx = (o.x - from.x) / d;
    const ny = (o.y - from.y) / d;
    o.x += nx * Math.min(min - d, 0.2);
    o.y += ny * Math.min(min - d, 0.2);
    const into = o.vx * nx + o.vy * ny;
    if (into < 0) [o.vx, o.vy] = [o.vx - 2 * into * nx, o.vy - 2 * into * ny];
  }

  breakIce(o, type = 'glace') {
    if (o.gone) return;
    o.gone = true;
    this.ice = this.ice.filter((k) => k !== o);
    this.emit(type, { x: o.x, y: o.y, r: o.r });
  }

  dropBomb(x, y, from = null) {
    if (Math.hypot(x, y) < ISLAND_R + 5 || dist({ x, y }, PORT) < 9) return null;
    const bomb = { id: this.nextId++, x, y, r: BOMB_R, t: BOMB_TIME, from: from && { x: from.x, y: from.y } };
    this.bombs.push(bomb);
    this.emit('lave', { x, y });
    return bomb;
  }

  stepBombs(dt) {
    const { plan, rand } = this;
    if (plan.bombs && this.time > this.nextBomb) {
      this.nextBomb = this.time + plan.bombs * rand.range(0.7, 1.3);
      const list = this.ships.filter((s) => this.prey(s) && s.entered);
      const s = list.length && rand() < 0.45 ? rand.pick(list) : null;
      const at = s
        ? { x: s.x + Math.cos(s.h) * s.v * BOMB_TIME, y: s.y + Math.sin(s.h) * s.v * BOMB_TIME }
        : { x: rand.range(-this.hw + 4, this.hw - 4), y: rand.range(-this.hh + 4, this.hh - 4) };
      this.dropBomb(at.x + rand.range(-5, 5), at.y + rand.range(-5, 5));
    }
    for (const b of this.bombs) {
      b.t -= dt;
      if (b.t > 0) continue;
      this.emit('impact', { x: b.x, y: b.y });
      for (const s of this.ships) if (this.prey(s) && dist(s, b) < b.r + s.r * 0.4) this.strike(s, b, this.plan.stars ? 'etoile' : 'lave');
      if (this.plan.stars) this.stars.push({ id: b.id, x: b.x, y: b.y, t: 10, held: 0 });
      for (const f of this.foes) if (!f.dead && f.type !== 'feu' && dist(f, b) < b.r + 1) this.kill(f, f.type, MONSTERS[f.type].points);
    }
    this.bombs = this.bombs.filter((b) => b.t > 0);
  }

  // Une étoile tombée flotte un moment : la lumière la ramène, et elle recharge le pouvoir.
  stepStars(dt) {
    for (const o of this.stars) {
      o.t -= dt;
      o.held = this.lightOn(o) ? o.held + dt : 0;
      if (o.held < 0.45) continue;
      o.t = 0;
      this.flash = Math.min(this.mods.flashMax, this.flash + 0.34 * this.mods.star);
      const points = Math.round((50 * this.scoreMul) / 10) * 10;
      this.score += points;
      if (this.mods.stars) for (const s of this.ships) if (!s.ghost) s.guide = this.mods.stars;
      this.emit('etoile', { x: o.x, y: o.y, points });
    }
    this.stars = this.stars.filter((o) => o.t > 0);
  }

  // Les portes d'étoiles vont par deux : qui entre par l'une sort par l'autre.
  makeGates(pairs) {
    const { rand } = this;
    const open = (p) => Math.hypot(p.x, p.y) > ISLAND_R + 13 && dist(p, PORT) > 15 && !this.reefs.some((r) => dist(r, p) < r.r + 7);
    for (let k = 0; k < pairs; k++) {
      const pair = [];
      for (let i = 0; i < 600 && pair.length < 2; i++) {
        const p = { x: rand.range(-this.hw + 9, this.hw - 9), y: rand.range(-this.hh + 11, this.hh - 9) };
        if (open(p) && this.gates.concat(pair).every((g) => dist(g, p) > (g.pair === undefined ? 45 : 18))) pair.push(p);
      }
      if (pair.length === 2) for (const p of pair) this.gates.push({ ...p, pair: k });
    }
  }
  cross(s) {
    const from = this.gates.find((g) => dist(g, s) < 3);
    if (!from) return;
    const to = this.gates.find((g) => g !== from && g.pair === from.pair);
    this.emit('porte', { x: from.x, y: from.y, to });
    [s.x, s.y, s.gate] = [to.x, to.y, 2.5];
  }

  // Une bouteille dérive. La lumière, gardée dessus un instant, la repêche.
  stepBottle(dt) {
    if (this.time > this.bottleAt) {
      this.bottleAt = Infinity;
      const { luck } = this;
      for (let i = 0; i < 60 && !this.bottle; i++) {
        const p = { x: luck.range(-this.hw + 6, this.hw - 6), y: luck.range(-this.hh + 8, this.hh - 8) };
        if (Math.hypot(p.x, p.y) < ISLAND_R + 12 || dist(p, PORT) < 14 || this.rocks().some((o) => dist(o, p) < o.r + 4) || this.pools.some((o) => dist(o, p) < o.r)) continue;
        const a = luck.range(0, TAU);
        this.bottle = { ...p, vx: Math.cos(a) * 0.7, vy: Math.sin(a) * 0.7, t: 34, held: 0 };
        this.emit('bouteille', { x: p.x, y: p.y });
      }
    }
    const o = this.bottle;
    if (!o) return;
    o.x += (o.vx + this.current.x) * dt;
    o.y += (o.vy + this.current.y) * dt;
    o.t -= dt;
    o.held = this.lightOn(o) ? o.held + dt : Math.max(0, o.held - dt * 0.5);
    if (o.held > 0.9) this.emit('lettre', { x: o.x, y: o.y });
    if (o.held > 0.9 || o.t <= 0 || Math.abs(o.x) > this.hw + 3 || Math.abs(o.y) > this.hh + 3) this.bottle = null;
  }

  stepSleigh(dt) {
    const { joy } = this;
    if (this.time > this.sleighAt) {
      this.sleighAt = Infinity;
      const side = joy() < 0.5 ? -1 : 1;
      const y = (joy() < 0.5 ? -1 : 1) * joy.range(ISLAND_R + 10, Math.max(ISLAND_R + 12, this.hh * 0.72));
      this.sleigh = { x: -side * (this.hw + 9), y, base: y, side, held: 0, left: 3, wait: 0 };
      this.emit('traineau', { x: this.sleigh.x, y });
    }
    const o = this.sleigh;
    if (o) {
      o.x += o.side * 13 * dt;
      o.y = o.base + Math.sin(o.x * 0.09) * 3;
      o.wait -= dt;
      if (this.lightOn(o, 1.5)) o.held += dt;
      if (o.held > 0.35 && o.left > 0 && o.wait <= 0 && Math.abs(o.x) < this.hw - 4) {
        o.held = 0;
        o.wait = 0.75;
        o.left -= 1;
        this.gifts.push({ id: this.nextId++, x: o.x - o.side * 3, y: o.y + joy.range(-3, 3), t: 13, held: 0, kind: o.left });
        this.emit('largue', { x: o.x, y: o.y });
      }
      if (Math.abs(o.x) > this.hw + 16) this.sleigh = null;
    }
    for (const g of this.gifts) {
      g.t -= dt;
      g.held = g.t < 12 && this.lightOn(g) ? g.held + dt : 0;
      if (g.held < 0.35) continue;
      g.t = 0;
      this.flash = Math.min(this.mods.flashMax, this.flash + 0.25);
      const points = Math.round(((90 + this.night * 10) * this.scoreMul) / 10) * 10;
      this.score += points;
      this.emit(g.kind === 'caisse' ? 'ballot' : 'cadeau', { x: g.x, y: g.y, points });
    }
    this.gifts = this.gifts.filter((g) => g.t > 0);
  }

  // Un tourbillon entraîne tout ce qui flotte ; k est la prise qu'il a sur l'objet.
  swirl(o, dt, k) {
    for (const p of this.pools) {
      const d = dist(o, p);
      if (d >= p.r || d < 0.01) continue;
      const f = (1 - d / p.r) * k * this.mods.anchor * dt;
      const nx = (p.x - o.x) / d;
      const ny = (p.y - o.y) / d;
      o.x += (nx * 3.7 - ny * p.spin * 5.4) * f;
      o.y += (ny * 3.7 + nx * p.spin * 5.4) * f;
      o.h = wrap(o.h + p.spin * 1.1 * f);
    }
  }

  poolAt(o) {
    return this.pools.find((p) => dist(o, p) < 2);
  }

  freeze(s, by) {
    if (this.mods.thaw) {
      by.hp = 0; // le givre fond au contact de la coque
      return;
    }
    s.frozen = 1;
    s.cold = 0;
    this.emit('gel', { id: s.id, x: s.x, y: s.y });
  }

  // La décharge d'une méduse éteint le phare et fige les navires autour.
  shock(f, reach) {
    if (this.mods.cage) {
      this.flash = Math.min(this.mods.flashMax, this.flash + 0.34);
      this.emit('capture', { x: f.x, y: f.y });
      return;
    }
    for (const b of this.beams) b.off = 1.7 * this.mods.fuse;
    for (const s of this.ships) if (this.prey(s) && dist(s, f) < reach) s.numb = 3;
    this.emit('decharge', { x: f.x, y: f.y, id: f.id, reach });
  }

  // Un coup porté par un monstre ou une bombe : la coque doublée en encaisse un.
  strike(s, by, cause) {
    if (s.state !== 'sail' || s.bump > 0.4 || s.pass) return;
    if (s.hull > 0) {
      s.hull--;
      s.bump = 1;
      s.h = wrap(toward(by, s) + this.rand.range(-0.4, 0.4));
      this.emit('choc', { id: s.id, x: s.x, y: s.y });
    } else this.sink(s, cause);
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
    if (s.state === 'poste') return stepPost(this, s, dt);

    const b = this.lightOn(s, s.r * 0.5);
    s.lit = !!b;
    if (s.ghost) return this.stepGhost(s, dt);
    if (s.raft && (s.left -= dt) <= 0) {
      s.state = 'sink';
      s.dockT = 0;
      this.emit('englouti', { id: s.id, x: s.x, y: s.y });
      return;
    }
    const seen = s.lit || this.flashTime > 0 || this.recall > 0 || (this.flare && dist(s, this.flare) < this.flare.R + s.r);
    if (seen) s.alert = this.mods.alert;
    else s.alert = Math.max(0, s.alert - dt);
    if (s.frozen > 0 && this.stepFrozen(s, dt, seen && this.recall <= 0)) return;
    if (s.air && stepAir(this, s, dt, s.lit || (seen && this.recall <= 0))) return;
    if (this.mires.length && s.entered && !s.raft && stepMire(this, s, dt)) return;
    if (s.spring !== null) stepSpring(this, s, dt);
    s.numb = Math.max(0, s.numb - dt);
    if (s.safe > 0) s.safe -= dt;
    s.lost = Math.max(0, s.lost - dt);
    // La lumière rend sa lanterne à un navire volé.
    if (s.dark && s.lit && (s.dark -= dt * 1.8) <= 0) {
      s.dark = 0;
      this.emit('rendu', { x: s.x, y: s.y, id: s.id });
    }
    s.gate = Math.max(0, s.gate - dt);
    if (this.gates.length && s.entered && s.gate <= 0 && !s.held) this.cross(s);

    // Un navire détourné avant d'entrer finit par revenir, au lieu de se perdre au large.
    const leaving = s.x * Math.cos(s.h) + s.y * Math.sin(s.h) > 0;
    if (!s.entered && (leaving || (Math.abs(s.x) < this.hw && Math.abs(s.y) < this.hh) || s.age > 5)) s.entered = true;
    const outside = Math.abs(s.x) > this.hw - 1 || Math.abs(s.y) > this.hh - 1;

    let want = null;
    let trail = !s.lit && s.entered && !s.raft ? this.special?.lead?.(this, s) ?? null : null;
    if (trail === null && this.plan.dry && s.entered && !s.raft && !s.lit && !s.tow && this.recall <= 0) trail = follow(this, s);
    else s.track = 0;
    let turn = s.turn;
    let v0 = 1;
    let lured = false;
    s.guide = s.lit ? Math.max(s.guide, this.mods.guide) : Math.max(0, s.guide - (s.entered ? dt : 0));
    if (s.guide > 0) s.alert = Math.max(s.alert, 0.5);
    const ahead = s.ahead && this.ships.find((o) => o.id === s.ahead && o.state === 'sail');
    s.sent = Math.max(0, s.sent - dt);
    if (s.tow) {
      want = this.homeward(s);
    } else if (s.sent > 0) {
      want = toward(PORT, s);
    } else if (ahead) {
      // Dans un convoi, on suit le fanal de devant, pas la lumière.
      want = toward(s, ahead);
    } else if (s.lit) {
      const d = Math.hypot(b.x - s.x, b.y - s.y);
      if (d > 1.8) want = Math.atan2(b.y - s.y, b.x - s.x);
    } else if (trail !== null) {
      want = trail;
      // Celui qui a creusé le sillon connaissait le chemin. Un mirage, lui, ne prévient pas.
      if (s.track && s.fooled) lured = true;
      else s.alert = Math.max(s.alert, 0.3);
    } else if ((this.recall > 0 && !s.raft) || (s.guide > 0 && s.entered)) {
      want = this.homeward(s);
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
    const high = aloft(s); // en altitude, seuls comptent les pics les plus hauts
    const all = high ? this.ahead.filter((o) => !o.low) : this.ahead;
    const near = s.ram ? this.hazards.filter((o) => !o.r0) : high ? this.hazards.filter((o) => !o.low) : this.hazards;
    const known = this.phase > 0 ? [ISLAND] : s.alert > 0 ? near : all.filter((o) => o.buoy);
    if (known.length && !lured) {
      const base = want ?? s.h;
      const look = 7 + s.r + s.speed * (1.1 / s.turn);
      const safe = this.safeHeading(s, base, look, known);
      if (want !== null || Math.abs(wrap(safe - base)) > 0.01) want = safe;
    }
    if (want !== null && s.frozen <= 0 && s.numb <= 0) s.h = steer(s.h, want, turn * dt);

    // Un canot attend la lumière pour ramer.
    if (s.raft && s.alert <= 0) v0 = 0.18;
    let v = v0 * s.speed * (s.lit ? this.mods.litSpeed : s.alert > 0 ? 1 : this.mods.darkSpeed);
    if (s.bite > 0) v *= 0.45;
    const moored = this.anchor > 0;
    if (s.held || s.frozen > 0 || moored) v = 0;
    if (s.numb > 0) v *= 0.15;
    if (s.fog > 0) v *= 0.55;
    if (s.stuck) v *= s.lit ? 0.72 : 0.4;
    if (s.spring !== null && !s.lit && this.recall <= 0) v *= vigour(s);
    if (s.track) v = behind(this, s, v * (this.mods.silk ? 1.3 : 1));
    if (s.tow) v = Math.max(v, TOW_SPEED);
    s.v += (v - s.v) * Math.min(1, dt * (moored ? 9 : 3));
    const drift = s.held || moored ? 0 : 1;
    s.x += (Math.cos(s.h) * s.v + this.current.x * drift) * dt;
    s.y += (Math.sin(s.h) * s.v + this.current.y * drift) * dt;
    if (drift) this.swirl(s, dt, s.lit ? 0.5 : 1);
    if (!moored) this.special?.shift?.(this, s, dt);
    s.bite = Math.max(0, s.bite - dt * 0.4);
    if (this.phase > 0) s.pass = true;
    if (!s.raft && !s.pass && !s.tow && !this.mods.cage && this.poolAt(s)) return this.sink(s, 'tourbillon');

    // Temps avant le choc sur la route actuelle : sert aux alertes à l'écran.
    let free = this.clearance(s, s.h, 60, this.wheels.length ? all.filter((o) => !o.soon && o.wheel === undefined) : all, 0);
    if (high) {
      // Un pic que l'on n'aura plus la hauteur de survoler.
      const low = this.clearance(s, s.h, 60, this.ahead.filter((o) => o.low), 0);
      if (low < free && low / Math.max(1, s.v) > above(this, s)) free = low;
    }
    s.danger = free >= 60 || s.held || s.frozen > 0 || this.phase > 0 || moored ? 99 : free / Math.max(1, s.v);
    if (s.air) s.danger = Math.min(s.danger, airLeft(this, s));
    if (s.stuck) s.danger = Math.min(s.danger, mireLeft(this, s));
    if (this.wheels.length && !s.held && this.phase <= 0) s.danger = Math.min(s.danger, gearLeft(this, s), s.swept > 0 ? SWEPT - s.swept : 99);
    // Son double vient à sa rencontre : ils se toucheront sur l'axe du port.
    const meet = s.copy ? -Math.sign(s.x) * Math.cos(s.h) * s.v : 0;
    if (meet > 0.3) s.danger = Math.min(s.danger, Math.max(0, Math.abs(s.x) - s.r * 0.8) / meet);
    if (this.plan.dry && s.lit && s.entered && !s.raft) carve(this, s);
    if (!s.lit) s.fear = s.danger;
    else if (s.fear < CLOSE_CALL && s.danger > 3 && !s.close && !s.raft) this.closeCall(s);

    if (!s.copy && dist(s, PORT) < 7.5 * this.mods.dock && this.clearance(s, Math.atan2(PORT.y - s.y, PORT.x - s.x), Math.max(0, dist(s, PORT) - 1), all, -0.4) >= Math.max(0, dist(s, PORT) - 1)) {
      if (s.order > this.due) this.sendBack(s);
      else if (!s.ram) return this.dock(s);
    }
    let through = false;
    let over = false;
    for (const o of this.solid) {
      const d = dist(s, o);
      if (d >= o.r * 0.92 + s.r * 0.75) continue;
      // En altitude, il passe par-dessus un pic ordinaire, et finit toujours de le passer.
      if (o.low && (high || s.over)) {
        over = true;
        continue;
      }
      // Un navire fantôme le reste tant qu'il est dans la roche. Seule l'île l'arrête.
      if (s.pass && o !== ISLAND) {
        through = true;
        continue;
      }
      // Le brise-glace passe à travers.
      if (o.r0 && (o.gone || SHIPS[s.type].breaker || this.mods.thaw)) this.breakIce(o);
      else if (s.tow || (o.wheel !== undefined && s.bump > 0)) this.shove(s, o, d);
      else return this.crash(s, o, d);
    }
    if (over && !s.over) this.emit('survol', { x: s.x, y: s.y, id: s.id });
    s.over = over;
    if (this.phase <= 0 && !through) s.pass = false;
  }

  // Un navire rattrapé juste avant les rochers, dont la route est de nouveau libre. Une fois par navire.
  closeCall(s) {
    s.close = true;
    const points = Math.round((50 * this.scoreMul) / 10) * 10;
    this.score += points;
    this.emit('justesse', { id: s.id, x: s.x, y: s.y, points });
  }

  // Cap vers le port, en passant à côté de l'île.
  homeward(s) {
    const h = toward(s, PORT);
    const f = -s.x * Math.cos(h) - s.y * Math.sin(h);
    const lat = Math.abs(-s.x * Math.sin(h) + s.y * Math.cos(h));
    if (f <= 0 || f >= dist(s, PORT) || lat >= 15) return h;
    return toward(s, { x: (s.x >= 0 ? 1 : -1) * 21, y: s.y < -6 ? -2 : 14 });
  }

  // Pris dans la glace : la lumière le libère, le froid finit par le couler.
  stepFrozen(s, dt, warm) {
    if (warm) s.frozen -= dt * 1.2;
    else {
      s.frozen = Math.min(1, s.frozen + dt * 0.3);
      s.cold += dt;
    }
    if (s.frozen <= 0) {
      s.frozen = 0;
      this.emit('degel', { id: s.id, x: s.x, y: s.y });
    } else if (s.cold > FROST_TIME * this.mods.warmth) {
      this.sink(s, 'gel');
      return true;
    }
    return false;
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

  // Le port n'attend pas ce numéro : demi-tour.
  sendBack(s) {
    if (s.sent <= 0) this.emit('renvoi', { id: s.id, x: s.x, y: s.y });
    s.sent = 2.2;
  }

  // Le suivant, sans attendre ceux qui ont coulé.
  callNext() {
    const waiting = [...this.queue, ...this.ships.filter((s) => s.state === 'sail')].filter((s) => s.order).map((s) => s.order);
    this.due = Math.min(...waiting);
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
      this.lives = Math.min(this.maxLives, this.lives + 1);
      this.rescued++;
      this.emit('rescape', { id: s.id, x: s.x, y: s.y });
      return;
    }
    this.saved++;
    this.special?.docked?.(this, s);
    together(this, s);
    this.wick = Math.min(1, this.wick + 0.3);
    if (s.order) this.callNext();
    this.combo++;
    const mult = Math.min(3, 1 + (this.combo - 1) * 0.1);
    const points = Math.round((SHIPS[s.type].points * mult * this.scoreMul) / 10) * 10;
    this.score += points;
    this.flash = Math.min(this.mods.flashMax, this.flash + 0.2 * this.mods.recharge);
    this.emit('port', { id: s.id, x: s.x, y: s.y, points, combo: this.combo, kind: s.type });
    // Rentré tout seul, dans les traces d'un autre.
    if (s.track && !s.lit) {
      const more = Math.round((60 * this.scoreMul) / 10) * 10;
      this.score += more;
      this.emit('caravane', { id: s.id, x: s.x, y: s.y, points: more });
    }
    if (this.mods.updraft) updraft(this);
    if (this.mods.insure && this.combo % this.mods.insure === 0) insure(this, s);
  }

  // Repousse un navire hors du rocher qu'il touche ; renvoie la direction prise.
  shove(s, o, d, extra = 0) {
    const away = Math.atan2(s.y - o.y, s.x - o.x);
    const push = o.r * 0.92 + s.r * 0.75 - d + extra;
    s.x += Math.cos(away) * push;
    s.y += Math.sin(away) * push;
    return away;
  }

  crash(s, o, d) {
    if (s.hull > 0 || s.belted || s.safe > 0) {
      if (s.belted) popBelt(this, s);
      else if (!(s.safe > 0)) s.hull--;
      s.h = wrap(this.shove(s, o, d, 0.6) + this.rand.range(-0.4, 0.4));
      s.v = 1;
      s.bump = 0.8;
      s.alert = Math.max(s.alert, 1.2);
      this.emit('choc', { id: s.id, x: s.x, y: s.y });
      return;
    }
    this.sink(s, MONSTERS[o.type]?.rock ? o.type : o.crack ? 'fente' : o.wheel !== undefined ? 'pignon' : o.type === 'minuit' ? 'horloge' : o.roof ? 'toit' : this.plan.air && o !== ISLAND ? 'pic' : 'recif');
  }

  sink(s, cause) {
    if (s.state !== 'sail' || s.safe > 0) return;
    if (s.belted) return void popBelt(this, s);
    s.state = 'sink';
    s.dockT = 0;
    s.danger = 99;
    // De quoi effacer ce naufrage : voir « À rebours ».
    const { combo, lives, mercy } = this;
    this.lost++;
    this.causes[cause] = (this.causes[cause] ?? 0) + 1;
    this.combo = 0;
    if (s.order) this.callNext();
    this.loseLife(s, cause);
    s.toll = { cause, combo, price: lives - this.lives, spared: mercy - this.mercy };
    if (!this.over && !this.trial) this.launchRaft(s);
  }

  // Un naufrage laisse un canot : le ramener au port rallume la lanterne perdue.
  launchRaft(s) {
    const near = this.reefs.reduce((best, o) => (dist(o, s) < dist(best, s) ? o : best), { x: 0, y: 0 });
    const away = Math.atan2(s.y - near.y, s.x - near.x);
    const raft = this.spawnShip('canot');
    Object.assign(raft, {
      x: clamp(s.x + Math.cos(away) * 3.5, -this.hw + 3, this.hw - 3), y: clamp(s.y + Math.sin(away) * 3.5, -this.hh + 3, this.hh - 3),
      h: away, raft: true, of: s.id, hull: 99, entered: true, speed: SHIPS.canot.speed * this.mods.raft, left: RAFT_TIME * (this.mods.raft > 1 ? 1.4 : 1), drift: true,
    });
    raft.total = raft.left;
  }

  loseLife(s, cause) {
    const spared = this.mercy > 0;
    if (spared) this.mercy--;
    else this.lives -= s.mail ? 2 : 1; // le bateau-poste emporte deux lanternes
    if (s.ghost) [this.combo, this.haunted] = [0, true];
    this.emit('perdu', { id: s.id, x: s.x, y: s.y, cause, kind: s.type, spared });
    if (this.lives <= 0) {
      this.lives = 0;
      this.over = 'naufrage';
      this.emit('fin', { result: 'naufrage' });
    }
  }

  // Le vaisseau fantôme va seul vers le port : il faut le dissiper, pas le guider.
  stepGhost(s, dt) {
    if (this.inLight(s, s.r)) s.hp -= dt * this.burn * (netted(this, s) ? 2 : 1);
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
    s.v = s.speed * (netted(this, s) ? 0 : lit || this.flashTime > 0 ? 0.35 : 1);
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
    this.emit('brule', { kind, x: f.x, y: f.y, points: gain, id: f.id, loot: f.loot });
    if (this.mods.burst) burst(this, f);
  }

  stepFoe(f, dt) {
    if (f.dead) return; // chassé dans cet instant, par le canard, le chat ou un éclat : il ne se rattrape à rien
    const kind = MONSTERS[f.type];
    f.age += dt;
    f.stun = Math.max(0, f.stun - dt);
    f.lit = !kind.hidden?.(f) && this.inLight(f, kind.reach ?? f.r);
    const caught = !kind.hidden?.(f) && netted(this, f);
    if (caught) f.stun = Math.max(f.stun, 0.3);
    if (f.lit && kind.burns !== false) f.hp -= dt * this.burn * (caught ? 2 : 1);
    if (f.hp <= 0) {
      kind.end?.(this, f);
      this.kill(f, f.type, kind.points);
      return;
    }
    if (f.stun <= 0) kind.step?.(this, f, dt);
  }

  stepBoss(m, dt) {
    m.t -= dt;
    m.lit = this.inLight(m, m.r + 1);
    BOSSES[m.type].step(this, m, dt);
  }

  stepTrial(dt) {
    if (this.over) return;
    const { goal, candle } = this.trial;
    if (candle) this.wick = Math.max(0, this.wick - dt / 17);
    if (goal) this.tally += this.events.slice(this.heard).filter((e) => e.type === goal.event && (!goal.kind || e.kind === goal.kind)).length;
    this.heard = this.events.length;
    const end = verdict(this);
    if (!end) return;
    this.over = end === 'gagne' ? 'aube' : 'naufrage';
    this.emit('fin', { result: this.over });
  }

  checkEnd() {
    if (this.over) return;
    if (this.special?.over) {
      if (!this.special.over(this)) return;
    } else if (this.plan.boss) {
      if (!this.boss || this.boss.state !== 'dead' || this.boss.t > 0) return;
      // Le calme revenu, les derniers navires rentrent sans danger.
    } else if (this.remaining > 0 || this.ships.some((s) => s.raft && s.state !== 'sink')) return;
    this.perfect = this.lost === 0 && !this.haunted;
    if (this.perfect) this.score += 500;
    this.over = 'aube';
    this.emit('fin', { result: 'aube', perfect: this.perfect });
  }
}
