// « La chasse aux images » : au petit matin, la Bernique fait le tour de l'île, et l'on photographie ce qui passe.
// Ici, la route, les six rendez-vous de chaque mer et la note d'une photo. L'image est dans safariview.js.
import { emptyNight, pieceOf } from './cabinet.js';
import { along } from './channel.js';
import { makeRng } from './rng.js';
import { TAU, clamp, dist, steer, toward, wrap } from './space.js';
import { leapAt } from './oddkit.js';
import { addRoof } from './tides.js';

export const FILM = 20; // vues par pellicule
export const EYE = 6.1; // du toit de la timonerie, au-dessus de l'eau
export const FIELD = (40 * Math.PI) / 180; // ce que voit l'objectif, sans grossir
export const ZOOM = 3;
export const EARS = 62; // la corne porte jusque-là
const PACE = 6.4;
const HUSH = 5; // secondes entre deux coups de corne
const POSE = 3.6; // secondes pendant lesquelles on se montre
const NEAR = 0.42; // part du cadre à remplir
const BURST = 1.14; // et à ne pas dépasser
const MIDDLE = 0.38; // le milieu du cadre, sur 1

// --- Les rendez-vous --------------------------------------------------------------------

// `calm` et `show` : ses deux poses du cabinet. `off` : à combien de mètres de la route, `ring` : le rayon de sa ronde.
// `say` : ce qu'on lit quand on l'a pris au bon moment. `now` : ce moment-là, pour qui n'attend pas la corne.
const leaps = (t) => {
  const beat = leapAt(t, 0);
  return beat > 0.1 && beat < 0.45;
};
const swimmers = (id, more) => ({ id, calm: 0, show: 0, off: 20, ring: 8, many: 3, say: 'En plein saut', now: leaps, ...more });
// Un navire se prend de profil.
const hull = (id, more) => ({ id, calm: 0, show: 0, off: 30, ring: 15, say: 'De profil', side: true, ...more });

export const MEETS = {
  cap: [
    swimmers('dauphin'),
    { id: 'canard', calm: 0, show: 1, off: 26, ring: 5, say: 'Il couine' },
    hull('paquebot', { off: 34, ring: 18 }),
    { id: 'moutons', calm: 0, show: 1, off: 21, ring: 4, many: 4, gap: 1.5, say: 'Il bondit' },
    { id: 'kraken', calm: 2, show: 0, off: 28, ring: 0, say: 'Tous les bras dehors' },
    { id: 'leviathan', calm: 0, show: 2, off: 46, ring: 20, say: 'La gueule ouverte' },
  ],
  glace: [
    swimmers('beluga'),
    { id: 'dormeur', calm: 0, show: 1, off: 18, ring: 3, say: 'Réveillé en sursaut' },
    hull('briseglace', { off: 27 }),
    { id: 'narval', calm: 0, show: 1, off: 26, ring: 12, say: 'En pleine charge' },
    { id: 'sousmarin', calm: 1, show: 0, off: 22, ring: 6, say: 'Il fait surface' },
    { id: 'baleine', calm: 1, show: 0, off: 38, ring: 16, say: 'Elle souffle' },
  ],
  feu: [
    swimmers('dauphin'),
    hull('jonque', { off: 24 }),
    { id: 'meduse', calm: 0, show: 1, off: 17, ring: 4, say: 'Pleine de lumière' },
    { id: 'regate', calm: 0, show: 1, off: 18, ring: 12, say: 'Dans la risée' },
    { id: 'pirate', calm: 0, show: 1, off: 22, ring: 11, say: 'Pris sur le fait' },
    { id: 'tortue', calm: 0, show: 1, off: 39, ring: 14, say: 'En éruption' },
  ],
  ys: [
    { id: 'sirene', calm: 0, show: 1, off: 15, ring: 0, say: 'En plein couplet' },
    hull('thonier', { off: 23 }),
    { id: 'ermite', calm: 1, show: 0, off: 19, ring: 4, say: 'Il met le nez dehors' },
    { id: 'reverberes', calm: 0, show: 1, off: 20, ring: 0, say: 'La lampe allumée' },
    { id: 'murene', calm: 0, show: 2, off: 28, ring: 0, say: 'D’un bond' },
    { id: 'ermitage', calm: 2, show: 1, off: 40, ring: 9, say: 'La pince en l’air' },
  ],
  bout: [
    { id: 'pie', calm: 0, show: 1, off: 17, ring: 9, say: 'Avec son butin' },
    { id: 'orchestre', calm: 0, show: 1, off: 22, ring: 3, say: 'En musique' },
    hull('fantome', { off: 23 }),
    { id: 'boule', calm: 0, show: 1, off: 28, ring: 3, say: 'Elle tourne' },
    { id: 'contrebandier', calm: 0, show: 1, off: 22, ring: 12, say: 'Le drapeau blanc' },
    { id: 'tour', calm: 0, show: 1, off: 46, ring: 0, say: 'Les brasiers allumés' },
  ],
  ciel: [
    { id: 'oie', calm: 0, show: 0, off: 29, ring: 11, many: 5, say: 'En V, comme à l’école', flock: true },
    hull('avion', { off: 22, ring: 14 }),
    { id: 'nimbe', calm: 0, show: 0, off: 18, ring: 6, say: 'Il pleut dessous', cloud: 'ballon' },
    hull('dirigeable', { off: 31 }),
    { id: 'tonnerre', calm: 0, show: 2, off: 24, ring: 13, say: 'En piqué' },
    { id: 'nuee', calm: 0, show: 2, off: 41, ring: 9, say: 'Les joues gonflées', front: true },
  ],
  sable: [
    { id: 'fennec', calm: 0, show: 0, off: 19, ring: 7, many: 3, say: 'Un bond de fennec', joy: true },
    hull('felouque', { off: 23 }),
    { id: 'scorpion', calm: 0, show: 1, off: 20, ring: 8, say: 'Au grand trot' },
    { id: 'djinn', calm: 0, show: 1, off: 23, ring: 10, say: 'En plein ménage' },
    hull('serail', { off: 33 }),
    { id: 'ver', calm: 0, show: 1, off: 44, ring: 18, say: 'La gueule grande ouverte' },
  ],
  miroir: [
    { id: 'patineur', calm: 0, show: 0, off: 18, ring: 9, many: 2, say: 'En pirouette', whirl: true },
    hull('gondole', { off: 25 }),
    { id: 'gerris', calm: 0, show: 1, off: 18, ring: 10, say: 'Il patine' },
    { id: 'marteau', calm: 0, show: 1, off: 22, ring: 9, say: 'Il frappe les trois coups' },
    hull('opera', { off: 33 }),
    { id: 'narcisse', calm: 0, show: 2, off: 43, ring: 14, say: 'Les ailes ouvertes' },
  ],
  meca: [
    swimmers('poisson'),
    hull('tortillard', { off: 26 }),
    { id: 'souris', calm: 0, show: 0, off: 18, ring: 7, say: 'De profil', side: true },
    { id: 'coucou', calm: 0, show: 2, off: 25, ring: 0, say: 'L’oiseau est dehors' },
    hull('boite', { off: 29, ring: 10 }),
    { id: 'minuit', calm: 0, show: 2, off: 44, ring: 0, say: 'Le ressort à l’air', front: true },
  ],
};
export const SHOTS = Object.values(MEETS).flat().length;
export const TOP_SHOTS = SHOTS * 3;
export const shotKey = (sea, id) => `${sea}-${id}`;
export const nameOf = (id) => pieceOf(id).name;

// --- La route ---------------------------------------------------------------------------

const AT = [0.1, 0.235, 0.375, 0.52, 0.675, 0.86];
const LAP = 74; // rayon du tour

// Du quai au quai, par le large. `way` : 1 dans le sens des aiguilles, vu du ciel.
export function lap(rand, way) {
  const [p, q] = [rand.range(0, TAU), rand.range(0, TAU)];
  const pts = [];
  let s = 0;
  for (let i = 0; i <= 260; i++) {
    const u = i / 260;
    const out = Math.min(1, Math.min(u, 1 - u) / 0.085);
    const r = 27 + (LAP - 27) * out * out * (3 - 2 * out) + out * (5 * Math.sin(u * TAU * 2 + p) + 3 * Math.sin(u * TAU * 5 + q));
    const a = Math.PI / 2 + way * u * TAU;
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    const last = pts.at(-1);
    if (last) s += Math.hypot(x - last.x, y - last.y);
    pts.push({ x, y, s });
  }
  return { pts, length: s };
}

// --- Un rendez-vous ----------------------------------------------------------------------

// Un sujet tourne autour de sa place, tranquille. De temps en temps, ou quand la corne l'appelle, il se montre.
class Subject {
  constructor(n, spec, home, first) {
    const piece = pieceOf(spec.id);
    Object.assign(this, { spec, id: spec.id, piece, home, angle: first, act: 0, rest: 4 + first, t: 0, beat: 0, best: null });
    if (spec.id === 'murene') addRoof(n, home.x, home.y, 4.2).seen = 1;
    if (spec.id === 'tour') n.fires = [[-13, 9], [13, 9], [-20, -3], [20, -3]].map(([x, y]) => ({ x: home.x + x, y: home.y + y, burn: 0, on: false, ember: 0 }));
    this.item = piece.put(n);
    if (n.odd) n.odds.push(n.odd);
    // Une bande se suit, chacun un peu de son côté.
    if (spec.many && n.odd) for (let id = 1; id < spec.many; id++) n.odd.list.push({ ...this.item, id });
    this.pack = spec.many ? n.odd.list : [this.item];
    n.odd = null;
    if (spec.cloud) this.under = n.spawnShip(spec.cloud, { x: home.x, y: home.y, h: 0, quiet: true, with: { state: 'dock', air: {} } });
    if (this.item.home) Object.assign(this.item.home, home);
    if (this.item.trail) {
      const gap = this.item.gap ?? 1;
      this.item.trail = Array.from({ length: gap < 1 ? 110 : 50 }, (_, i) => this.spot(-((i + 1) * gap) / spec.ring));
    }
    this.place(0);
  }
  get pose() { return this.piece.poses[this.act > 0 ? this.spec.show : this.spec.calm]; }
  spot(turn) {
    const { home, angle, spec } = this;
    return { x: home.x + Math.cos(angle + turn) * spec.ring, y: home.y + Math.sin(angle + turn) * spec.ring };
  }

  place(dt) {
    const { item, spec, home, pack } = this;
    // Il va et vient sans hâte : même une charge doit laisser le temps de viser.
    const v = Math.min(this.pose.v ?? 0, this.act > 0 ? 11 : 6);
    if (spec.ring) this.angle += (v / spec.ring) * dt;
    const h = spec.ring ? this.angle + Math.PI / 2 : home.h;
    const { x, y } = this.spot(0);
    if (!item.home) Object.assign(item, { x, y });
    if ('h' in item) item.h = h;
    if ('v' in item) item.v = v;
    const last = item.trail?.[0];
    if (last && dist(last, item) > (item.gap ?? 1)) {
      item.trail.unshift({ x: item.x, y: item.y });
      item.trail.length = Math.min(item.trail.length, 120);
    }
    pack.forEach((o, i) => {
      if (!i) return;
      // Les autres : en désordre d'ordinaire, en V quand on le leur demande.
      const wing = i % 2 ? 1 : -1;
      const row = Math.ceil(i / 2);
      const tidy = spec.flock ? this.tidy ?? 0 : 0;
      const back = (spec.gap ?? 1) * (2.6 + 1.7 * row) * (1 - tidy) * (1 + 0.25 * Math.sin(this.t * 0.6 + i * 2)) + 3 * row * tidy;
      const aside = (spec.gap ?? 1) * wing * ((2.2 + row + Math.sin(this.t * 0.8 + i)) * (1 - tidy) + 3.2 * row * tidy);
      Object.assign(o, { x: x - Math.cos(h) * back - Math.sin(h) * aside, y: y - Math.sin(h) * back + Math.cos(h) * aside, h, v });
    });
  }

  strike(n, time) {
    Object.assign(this, { act: time, t: 0, beat: 0, rest: 7 + this.home.pause });
    const cue = this.pose.cue?.(this.item);
    if (cue) n.events.push({ x: this.item.x, y: this.item.y, ...cue });
  }

  // `eye` : d'où on le regarde. L'ogre des nuages et l'horloge font toujours face.
  step(n, dt, heard, eye) {
    const { item, spec } = this;
    this.t += dt;
    if (this.act > 0) {
      this.act -= dt;
      if (this.act <= 0) Object.assign(this, { act: 0, t: 0, beat: 0 });
    } else {
      this.rest -= dt;
      if (heard || this.rest <= 0) this.strike(n, POSE);
    }
    if (spec.front) item.toward = toward(item, eye);
    const on = this.act > 0;
    this.tidy = (this.tidy ?? 0) + ((on ? 1 : 0) - (this.tidy ?? 0)) * Math.min(1, dt * 3);
    this.place(dt);
    if ('age' in item) item.age = Math.max(9, item.age + dt);
    const { pose } = this;
    for (const o of this.pack) pose.set?.(o, this.t, n);
    if (spec.id === 'tour') n.fires.forEach((f, i) => Object.assign(f, { on: on && this.t > i * 0.2, burn: clamp((this.t - i * 0.2) * 1.4, 0, 1) * (on ? 1 : 0) }));
    if (spec.whirl && on) for (const o of this.pack) o.h = wrap(this.t * 9 + o.id);
    if (spec.joy) for (const o of this.pack) o.joy = this.tidy;
    if (this.under) {
      Object.assign(this.under, { x: item.x, y: item.y, h: item.h ?? 0 });
      item.over = on ? this.under.id : 0;
    }
    if (pose.every && Math.floor(this.t / pose.every[0]) > this.beat) {
      this.beat = Math.floor(this.t / pose.every[0]);
      n.events.push(pose.every[1](item));
    }
  }
  // Est-ce le bon moment, vu d'ici ? `clock` : l'heure de l'image, qui règle les sauts.
  now(from, clock) {
    const { spec, item } = this;
    if (spec.now) return spec.now(clock);
    if (spec.side) return Math.abs(Math.sin((item.h ?? 0) - toward(from, item))) > 0.8;
    return this.act > 0 && this.t > 0.35;
  }
}

// --- La note -----------------------------------------------------------------------------

// Où tombe un point dans le cadre : -1 à gauche ou en bas, 1 à droite ou en haut. `far` : à quelle profondeur.
export function framed({ x, y, high, yaw, pitch, zoom }, p, height) {
  const [dx, dy, dz] = [p.x - x, p.y - y, height - high];
  const [c, s, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  const flat = dx * c + dy * s;
  const far = flat * cp + dz * sp;
  const half = Math.tan(FIELD / 2) / zoom;
  return { far, half, x: (dy * c - dx * s) / (far * half), y: (dz * cp - flat * sp) / (far * half) };
}

// Trois étoiles : de près, bien cadrée, au bon moment. Et le phare derrière, pour la carte postale.
export function judge(eye, subject, clock) {
  const { item, piece, id } = subject;
  const at = item.home ?? item;
  const f = framed(eye, at, piece.eye);
  if (f.far < 3) return null;
  const [w, h] = [piece.wide / 2 / (f.far * f.half), piece.tall / 2 / (f.far * f.half)];
  const size = Math.max(w, h);
  const off = Math.hypot(f.x, f.y);
  if (Math.max(Math.abs(f.x), Math.abs(f.y)) > 1 || size < 0.07) return null;
  const near = size >= NEAR && size <= BURST;
  const well = off < MIDDLE;
  const good = subject.now(eye, clock);
  const top = framed(eye, { x: 0, y: 0 }, 15);
  const tower = top.far > f.far + 6 && Math.abs(top.x) < 0.94 && Math.abs(top.y) < 0.9;
  return { id, near, well, good, tower, size, off, x: f.x, y: f.y, stars: near + well + good };
}
// Ce qu'une photo vaut à côté d'une autre du même sujet : les étoiles, puis le phare, puis le cadrage.
export const worth = ({ stars, tower, size, off }) => stars * 10 + (tower ? 4 : 0) + Math.min(size, 1) - off;

// Ce qui lui manque, en deux mots.
export function remark({ near, well, good, size, x, y }, say) {
  if (near && well && good) return say;
  if (!near) return size > BURST ? 'De trop près' : 'De trop loin';
  if (!well) return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'Trop à droite' : 'Trop à gauche') : y > 0 ? 'Trop haut' : 'Trop bas';
  return 'Il manque l’instant';
}

// --- La sortie ----------------------------------------------------------------------------

export class Outing {
  constructor({ sea, seed = 1 }) {
    const rand = makeRng(seed * 7919 + 13);
    const n = emptyNight(sea);
    Object.assign(n, { odds: [], quiet: true });
    if (n.tide) Object.assign(n.tide, { level: 0, phase: 'basse' });
    const way = rand.sign();
    const path = lap(rand, way);
    const order = MEETS[sea].slice(0, 5);
    // Le maître vient en dernier ; les autres changent de place à chaque sortie.
    const list = [...rand.shuffle(order), MEETS[sea][5]];
    let inside = rand() < 0.5;
    this.subjects = list.map((spec, i) => {
      inside = !inside;
      const s = AT[i] * path.length;
      // Vers l'île, le phare passe derrière eux ; vers le large, c'est l'horizon. Les géants restent au large.
      const deep = spec.off + spec.ring * 0.4 > 40;
      const near = inside && !deep;
      const p = along(path, s, (near ? way : -way) * (spec.off + spec.ring * 0.35));
      const home = { x: p.x, y: p.y, h: toward(p, along(path, s)) + rand.range(-0.5, 0.5), pause: rand.range(0, 4), s };
      return new Subject(n, spec, home, rand.range(0, TAU));
    });
    Object.assign(this, { sea, night: n, path, way, s: 0, v: 0, film: FILM, shots: [], hush: 0, done: false, rand });
    this.scatter(n, rand);
    const from = along(path, 0);
    this.boat = { x: from.x, y: from.y, h: from.h };
    this.eye = { x: from.x, y: from.y, high: EYE, yaw: from.h, pitch: -0.03, zoom: 1 };
    n.takeEvents();
  }

  // Quelques rochers pour donner sa profondeur à la mer, à l'écart de tout.
  scatter(n, rand) {
    if (n.plan.glass || n.plan.gears) return;
    for (let i = 0; i < 90 && n.reefs.length < 15; i++) {
      const [a, far, r] = [rand.range(0, TAU), rand.range(30, 135), rand.range(2.2, 4.6)];
      const p = { x: Math.cos(a) * far, y: Math.sin(a) * far };
      if (this.path.pts.some((q) => dist(p, q) < r + 10) || this.subjects.some((o) => dist(p, o.home) < o.spec.ring + o.piece.wide * 0.6 + r + 4) || n.reefs.some((o) => dist(p, o) < o.r + r + 9)) continue;
      // Rien non plus entre la route et un rendez-vous.
      if (this.subjects.some((o) => between(along(this.path, o.home.s), o.home, p) < r + 4 + o.spec.ring)) continue;
      n.addReef(p.x, p.y, r).seen = 1;
    }
  }

  // La tête suit le doigt ; elle ne se renverse pas.
  look(dx, dy) {
    const { eye } = this;
    eye.yaw = wrap(eye.yaw + dx);
    eye.pitch = clamp(eye.pitch + dy, -0.5, 0.75);
  }
  zoom(k) { this.eye.zoom = clamp(this.eye.zoom * k, 1, ZOOM); }

  // La corne : tous ceux qui l'entendent se retournent.
  call() {
    if (this.hush > 0 || this.done) return false;
    this.hush = HUSH;
    this.called = true;
    return true;
  }

  // `clock` : l'heure de l'image. `still` : la main ne bouge pas, et l'objectif suit de lui-même ce qu'il tient.
  step(dt, clock = this.night.time, still = false) {
    const { night, path, boat, eye, subjects } = this;
    night.time += dt;
    this.hush = Math.max(0, this.hush - dt);
    const left = path.length - this.s;
    this.v += (Math.min(PACE, 1 + left * 0.35) - this.v) * Math.min(1, dt * 0.8);
    this.s = Math.min(path.length, this.s + this.v * dt);
    const p = along(path, this.s);
    const held = still && this.seen(clock);
    const was = held && toward(eye, held.at);
    Object.assign(boat, { x: p.x, y: p.y, h: steer(boat.h, p.h, dt) });
    Object.assign(eye, { x: p.x, y: p.y });
    for (const o of subjects) o.step(night, dt, this.called && dist(o.item, eye) < EARS, eye);
    this.called = false;
    if (held) eye.yaw = wrap(eye.yaw + wrap(toward(eye, held.at) - was) * 0.9);
    if (left < 0.6) this.done = true;
  }

  // Le meilleur sujet dans le cadre, tel qu'on le noterait maintenant.
  seen(clock) {
    let best = null;
    for (const o of this.subjects) {
      const note = judge(this.eye, o, clock);
      if (note && (!best || worth(note) > worth(best))) best = { ...note, of: o, at: o.item.home ?? o.item };
    }
    return best;
  }
  // Une vue de moins. Renvoie la note, ou `null` s'il n'y a que de l'eau.
  shoot(clock) {
    if (this.film < 1 || this.done) return undefined;
    this.film -= 1;
    const note = this.seen(clock);
    if (!note) return null;
    const { of, at, ...shot } = note;
    this.shots.push(shot);
    return Object.assign(shot, { words: remark(shot, of.spec.say), better: !of.best || worth(shot) > worth(of.best), first: !of.best, was: of.best && (of.best = shot) });
  }
  // De quel côté se trouve le prochain rendez-vous qu'on n'a pas encore bien pris : -1 à gauche, 1 à droite, 0 sous les yeux.
  hint() {
    const { eye } = this;
    const near = this.subjects.filter((o) => (o.best?.stars ?? 0) < 3 && dist(o.item, eye) < 58).sort((a, b) => dist(a.item, eye) - dist(b.item, eye))[0];
    if (!near) return 0;
    const turn = wrap(toward(eye, near.item) - eye.yaw);
    return Math.abs(turn) < 0.36 / eye.zoom ? 0 : Math.sign(turn);
  }
}
// La distance de `p` au trait qui va de `a` à `b`.
function between(a, b, p) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k);
}
