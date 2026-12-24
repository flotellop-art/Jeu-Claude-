// « À la barre » : pour une fois, on est sur le bateau. La Bernique rentre au port de nuit, au ras de l'eau ;
// le phare ouvre la route avec sa lumière, et l'on rallume les bouées du chenal en passant.
// Les dangers de chaque mer sont dans passages.js, le tracé du chenal dans channel.js, l'image dans helmview.js.
import { ISLAND_R, SPOT_R, clamp, dist, steer, toward, wrap } from './space.js';
import { makeRng } from './rng.js';
import { talePlan } from './epilogue.js';
import { SEAS, SEA_IDS } from './seas.js';
import { BUOYS, START, WIDE, along, channel, layBuoys, progress } from './channel.js';
import { PASSAGES, SCENES, stepFoe } from './passages.js';
import { placeTwins } from './mirror.js';
import { HULL, PAIR_HULL, kitOf, legOf } from './haul.js';
import { kitFor, layRoute } from './dayroute.js';
import { RIDE, SLEIGH, rideKit } from './sleighride.js';
import { hullsOf, layEncounters, stepEncounters } from './encounters.js';
import { FIELD, LAP, lapOf, lapSky } from './lap.js';

export { BUOYS, LONG, WIDE } from './channel.js';
export { HULL, PAIR_HULL } from './haul.js';
export const CALLS = 2; // coups de corne
const QUAY = { x: 0, y: 14.5 };
const DARK = 7.4; // vitesse dans le noir, puis dans la lumière
const LIT = 10.4;
const FAST = 13.4; // et sur l'élan d'une bouée rallumée
const BOOST = 0.9; // secondes d'élan
const TURN = 1.12; // radians par seconde, barre à fond
const LEAD = 11; // la lumière marche devant
const REACH = 5.2; // une bouée s'allume à cette distance
const MERCY = 1.6; // secondes de répit après un choc
export const ARM = 62; // à quatre mains, la lumière va jusque-là du bateau
const SWEEP = 66; // et à cette vitesse

// Une traversée par mer. `bends` : les méandres du chenal ; `scenes` : ce qui arrive en route, à cette part du chemin ;
// `prey` : la bête que la lumière part chasser.
export const CROSSINGS = {
  cap: { name: 'Le chenal du Cap', words: 'Des récifs noirs, et une ombre qui n’aime pas la lumière.', seed: 11, bends: [17, 120, 6, 50], scenes: [[0.24, 'chasse'], [0.52, 'meute'], [0.74, 'chasse']] },
  glace: { name: 'La passe des glaces', words: 'Les icebergs dérivent en travers. La lumière les fait fondre.', seed: 23, bends: [16, 132, 5, 54], prey: 'givre', scenes: [[0.14, 'glacons'], [0.32, 'ruee'], [0.44, 'glacons'], [0.6, 'chasse'], [0.76, 'ruee'], [0.84, 'glacons']] },
  feu: { name: 'Sous le volcan', words: 'Il pleut des pierres. Évite les cercles rouges.', seed: 31, bends: [18, 112, 5, 47], prey: 'meduse', scenes: [[0.16, 'pluie'], [0.38, 'chasse'], [0.52, 'pluie'], [0.78, 'pluie']] },
  ys: { name: 'La grand-rue d’Ys', words: 'Les tourbillons tirent vers leur trou, mais leur bord te lance.', seed: 47, bends: [15, 126, 5, 58], prey: 'sirene', scenes: [[0.27, 'chasse'], [0.7, 'chasse']] },
  bout: { name: 'Le chemin d’étoiles', words: 'Quand la lampe s’éteindra, suis les étoiles tombées.', seed: 53, bends: [16, 122, 6, 52], prey: 'feu', scenes: [[0.14, 'panne'], [0.42, 'chasse'], [0.62, 'panne']] },
  ciel: { name: 'La route des vents', words: 'Le vent pousse de travers. Une colonne d’air chaud donne de l’élan.', seed: 61, bends: [18, 116, 5, 48], prey: 'nimbe', scenes: [[0.2, 'rafale'], [0.38, 'chasse'], [0.54, 'rafale'], [0.76, 'rafale']] },
  sable: { name: 'La piste de Tassa', words: 'Les sables mouvants freinent, et les trombes ne regardent pas où elles vont.', seed: 71, bends: [17, 124, 5, 54], prey: 'scorpion', scenes: [[0.18, 'trombe'], [0.34, 'chasse'], [0.48, 'trombe'], [0.74, 'trombe']] },
  miroir: { name: 'Les deux chenaux', words: 'Il y a deux lumières et deux routes. Quand le verre se fend, change de côté.', seed: 83, bends: [8, 120, 4, 52], aside: 24, prey: 'gerris', scenes: [[0.16, 'fente'], [0.32, 'fente'], [0.5, 'fente'], [0.64, 'fente'], [0.8, 'fente']] },
  meca: { name: 'Entre les rouages', words: 'De grandes roues barrent la route. Passe entre deux pignons.', seed: 97, bends: [15, 128, 5, 56], prey: 'souris', scenes: [[0.38, 'chasse'], [0.8, 'chasse']] },
};
export const CROSSING_IDS = SEA_IDS.filter((id) => CROSSINGS[id]);

// Ce que la route sème, et ce qui la fait vivre.
const groundOf = ({ ride, lap, sea }) => (ride ? SLEIGH : lap ? LAP : PASSAGES[sea]);

export function helmPlan({ sea, ride, lap }) {
  const { air, dry, glass, gears, stars } = SEAS[sea];
  const swell = glass ? 0.12 : dry ? 0.4 : 0.95;
  return { ...talePlan(), sea, special: 'barre', weather: 'veillee', sky: lap ? lapSky(lap, swell) : { swell, spot: 1, clear: false }, salt: 0xba44, air, dry, glass, gears, stars, ...(ride && { firs: true, sky: { swell: 0.4, snow: 0.6, aurora: 1, spot: 1, clear: true } }) };
}

export const HELM = {
  // `helm.pair` : à quatre mains, l'un tient la barre et l'autre la lumière (`input.mate`).
  // `helm.haul` : cette traversée est une étape d'un voyage au long cours, et la Bernique a ses pièces (voir haul.js).
  // `helm.route` : c'est la traversée du jour (voir dayroute.js). `helm.ride` : la nuit de Noël, en traîneau (voir sleighride.js).
  // `helm.lap` : le tour d'une mer dessinée à l'atelier, ce plan-là (voir lap.js).
  setup(n) {
    const { sea, haul, route, ride, lap } = n.helm;
    const drawn = lap && lapOf(lap);
    const spec = ride ? RIDE : lap ? drawn.spec : haul ? legOf(CROSSINGS[sea], haul) : route ? layRoute(CROSSINGS[sea], route) : CROSSINGS[sea];
    const kit = ride ? rideKit() : route ? kitFor(route) : kitOf(haul);
    const rand = makeRng(spec.seed * 977 + 5);
    const path = drawn?.path ?? channel(spec);
    const buoys = drawn?.buoys ?? layBuoys(path, rand, spec.marks);
    n.queue = [];
    n.friends = [];
    n.reefs = [];
    n.wheels = [];
    const from = along(path, 0);
    const ship = n.spawnShip('barque', { x: from.x, y: from.y, h: from.h, quiet: true, with: { type: ride ? 'traineau' : 'bernique', r: 2, guide: 0, entered: true, v: 3 } });
    n.helm = {
      ...n.helm, spec, path, buoys, ship, rand, s: 0, off: 0, wheel: 0, spin: 0, vx: 0, vy: 0, safe: 0, gust: 0, act: 'mer', rest: 0, lit: 0, hits: 0, clock: 0, row: 0, pals: false,
      kit, all: buoys.length, from: lap ? Infinity : spec.from ?? START, wide: lap ? FIELD : WIDE, things: drawn?.things, nails: haul?.nails ?? 0, tyres: kit.tyres, duck: haul ? haul.duck : kit.duck,
      light: { s: LEAD, mode: 'guide', t: 0, prey: null, x: from.x, y: from.y - 4 }, scenes: spec.scenes.map((it) => (Array.isArray(it) ? { at: it[0], kind: it[1], done: false } : { ...it, done: false })),
      rain: 0, drop: 0, fall: [], dark: 0, wind: { side: 1, t: 0 },
    };
    groundOf(n.helm).lay(n, n.helm, rand);
    layEncounters(n);
    n.maxLives = (n.helm.pair ? PAIR_HULL : HULL) + kit.hull;
    n.lives = haul?.hull ?? n.maxLives;
    n.flash = n.mods.flashMax = CALLS + kit.calls;
    n.burn = n.mods.burn * kit.heat;
    aimLamp(n, n.helm.light.x, n.helm.light.y);
    n.tale = { act: 'mer' };
  },

  // La traversée a son propre pas : ni arrivées, ni points, ni gardien qui vise.
  own(n, dt, input) {
    const { helm } = n;
    const ground = groundOf(helm);
    n.time += dt;
    n.flashTime = Math.max(0, n.flashTime - dt);
    if (input.flash || (helm.pair && input.mate.flash)) call(n);
    helm.safe = Math.max(0, helm.safe - dt);
    helm.gust = Math.max(0, helm.gust - dt);
    if (helm.act === 'mer') {
      steerShip(n, dt, input);
      const now = progress(helm.path, helm.twin && helm.ship.x < 0 ? { x: -helm.ship.x, y: helm.ship.y } : helm.ship, helm.s);
      helm.s = Math.max(helm.s, now.s);
      helm.off = now.off;
      for (const scene of helm.scenes) if (!scene.done && helm.s >= scene.at * helm.path.length) {
        scene.done = true;
        SCENES[scene.kind](n, scene);
      }
    } else landing(n, dt);
    if (helm.pair) lead(n, dt, input.mate);
    else guide(n, dt);
    remember(n, dt);
    hurt(n, ground.step?.(n, dt));
    for (const f of n.foes) hurt(n, stepFoe(n, f, dt));
    n.foes = n.foes.filter((f) => !f.dead);
    stepEncounters(n, dt);
    passBuoys(n, dt);
    swim(n, dt);
    if (helm.act === 'mer') touch(n, [...(ground.rocks?.(n) ?? []), ...hullsOf(helm)]);
  },
};

// Un coup de corne : le phare lâche tout et vient éclairer le bateau.
function call(n) {
  const { light, act } = n.helm;
  if (n.flash < 1 || act !== 'mer' || light.mode === 'corne') return;
  n.flash -= 1;
  if (n.helm.pair) return blaze(n);
  Object.assign(light, { mode: 'corne', t: 5, prey: null });
  n.helm.dark = Math.min(n.helm.dark, 0.1); // même une lampe éteinte se rallume
  n.emit('appel', { x: n.helm.ship.x, y: n.helm.ship.y });
  if (n.helm.kit.burns) for (const f of n.foes) if (dist(f, n.helm.ship) < 32) f.hp = 0;
}

// À quatre mains, personne n'a besoin de rappeler la lumière : le bouton donne un éclat. Il montre les rochers et brûle les bêtes.
function blaze(n) {
  const { helm } = n;
  const { ship } = helm;
  helm.dark = Math.min(helm.dark, 0.1);
  n.flashTime = 0.7;
  for (const r of n.reefs) if (dist(r, ship) < 80) r.seen = 1;
  for (const f of n.foes) if (dist(f, ship) < 32) f.hp = 0;
  n.emit('eclat', { icon: 'flash', x: ship.x, y: ship.y });
}

function steerShip(n, dt, input) {
  const { helm } = n;
  const { ship, kit } = helm;
  const want = input.held ? clamp(input.x, -1, 1) : 0;
  helm.wheel += clamp(want - helm.wheel, -4.5 * dt, 4.5 * dt);
  ship.lit = n.out < 0.5 && n.lamps.some((b) => dist(ship, b) < b.R + 1);
  const goal = (helm.gust > 0 ? FAST : ship.lit || helm.pals || kit.nose ? LIT : DARK) * (helm.safe > MERCY - 0.7 ? 0.45 : ship.stuck ? 1 - 0.58 * kit.push : 1) * kit.pace;
  ship.v += clamp(goal - ship.v, -9 * dt, (helm.gust > 0 ? 8 : 3.4) * dt);
  // La barre répond mieux quand le bateau file, et l'étrave traîne un peu derrière elle.
  helm.spin += (helm.wheel * TURN * kit.turn * kit.pace * (0.6 + 0.4 * Math.min(1, ship.v / LIT)) - helm.spin) * Math.min(1, dt * 7);
  ship.h = wrap(ship.h + helm.spin * dt);
  // Au bord de la carte, la mer ramène vers le chenal.
  const edge = Math.abs(ship.x) - (WIDE - 6);
  if (helm.lap) {
    const out = Math.max(Math.abs(ship.x), Math.abs(ship.y)) - (FIELD + 4);
    if (out > 0) ship.h = steer(ship.h, Math.atan2(-ship.y, -ship.x), out * 0.4 * dt);
  } else if (edge > 0) ship.h = steer(ship.h, ship.x > 0 ? -Math.PI * 0.75 : -Math.PI * 0.25, edge * 0.5 * dt);
  if (ship.y > helm.from + 12) ship.h = steer(ship.h, -Math.PI / 2, 2 * dt);
  const [gx, gy] = [Math.cos(ship.h) * ship.v, Math.sin(ship.h) * ship.v];
  const grip = Math.min(1, dt * 3.4);
  helm.vx += (gx - helm.vx) * grip;
  helm.vy += (gy - helm.vy) * grip;
  ship.x += helm.vx * dt;
  ship.y += helm.vy * dt;
  ship.age += dt;
  ship.bump = Math.max(0, ship.bump - dt);
}

// Où regarde le phare : devant le bateau, après une bête, ou là où la corne l'appelle.
function guide(n, dt) {
  const { helm } = n;
  const { light, ship, path } = helm;
  let [goal, pace] = [null, 30];
  if (light.mode === 'corne') {
    light.t -= dt;
    light.s = helm.s + LEAD - 2;
    goal = along(path, light.s);
    pace = 70;
    if (light.t <= 0) light.mode = 'guide';
  } else if (light.mode === 'chasse') {
    light.t -= dt / helm.kit.hunt;
    goal = light.prey;
    pace = 46;
    if (light.t <= 0 || light.prey.dead) Object.assign(light, { mode: 'guide', prey: null });
  } else {
    // Elle marche au pas du bateau : elle ralentit s'il traîne, elle presse s'il la rattrape.
    light.s += LIT * helm.kit.pace * clamp(1 - (light.s - helm.s - LEAD) / 9, 0, 1.8) * dt;
    light.s = Math.max(light.s, helm.s + 3);
    goal = along(path, light.s);
    goal = { x: goal.x + 1.8 * Math.sin(n.time * 0.9), y: goal.y };
  }
  if (helm.act !== 'mer') goal = { x: ship.x, y: ship.y - 2 };
  const d = Math.hypot(goal.x - light.x, goal.y - light.y);
  const step = Math.min(d, Math.min(pace, d * 3.2) * dt);
  if (d > 0.001) {
    light.x += ((goal.x - light.x) / d) * step;
    light.y += ((goal.y - light.y) / d) * step;
  }
  aimLamp(n, light.x, light.y, light.mode === 'corne' ? 1.75 : 1.4, dt);
}
// La lumière tenue par le second joueur : elle va où il veut, pas trop loin du bateau.
function lead(n, dt, mate) {
  const { ship, light, act } = n.helm;
  const want = act === 'mer' && mate.held ? mate : { x: ship.x + Math.cos(ship.h) * LEAD * 0.6, y: ship.y + Math.sin(ship.h) * LEAD * 0.6 };
  const far = Math.min(1, ARM / Math.max(1, dist(want, ship)));
  const goal = { x: ship.x + (want.x - ship.x) * far, y: ship.y + (want.y - ship.y) * far };
  const d = dist(goal, light);
  const step = Math.min(d, Math.min(SWEEP, d * 7) * dt);
  if (d > 0.001) {
    light.x += ((goal.x - light.x) / d) * step;
    light.y += ((goal.y - light.y) / d) * step;
  }
  aimLamp(n, light.x, light.y, 1.4 * n.helm.kit.wide, dt);
}
function aimLamp(n, x, y, wide = 1.4, dt = 1) {
  const b = n.beam;
  Object.assign(b, { x, y, a: Math.atan2(y, x), r: Math.hypot(x, y), held: n.out < 0.5, more: [] });
  b.R += (SPOT_R * wide - b.R) * Math.min(1, dt * 3);
  if (n.twins.length) placeTwins(n);
}

// Un rocher éclairé reste en mémoire ; tout près, le fanal de la Bernique le montre un peu.
function remember(n, dt) {
  const { ship, kit, lap } = n.helm;
  for (const r of n.reefs) {
    if (Math.abs(r.y - ship.y) > 90) continue;
    const least = lap ? (n.plan.sky.clear ? 0.6 : r.buoy ? 0.45 : 0) : 0; // sous une lune claire, ou balisé, on le devine toujours
    if (n.inLight(r, r.r * 1.6)) r.seen = 1;
    else r.seen = Math.max(least, 0.6 * clamp(1.6 - (dist(r, ship) - r.r) / (16 * kit.glow), 0, 1), r.seen - (0.13 / kit.keep) * dt);
  }
}

function passBuoys(n, dt) {
  const { helm } = n;
  const { kit } = helm;
  for (const b of helm.buoys) {
    b.glow = clamp(b.glow + (b.lit ? 2.4 : 0) * dt, 0, 1);
    if (b.lit || helm.act !== 'mer') continue;
    if (dist(b, helm.ship) < REACH * kit.reach) {
      b.lit = b.passed = true;
      helm.lit += 1;
      helm.row += 1;
      if (helm.row === kit.friends) befriend(n);
      helm.gust = Math.max(helm.gust, BOOST);
      n.emit('bouee', { x: b.x, y: b.y, i: helm.lit, all: helm.all });
      if (kit.nails) helm.nails = Math.min(kit.nails, helm.nails + 1);
    } else if (!b.passed && helm.s > b.s + 16) {
      b.passed = true;
      helm.row = 0;
      helm.pals = false; // ils reviendront
      n.emit('ratee', { x: b.x, y: b.y });
    }
  }
  // Une boîte pleine de clous attend le prochain trou dans la coque.
  if (kit.nails && helm.nails >= kit.nails && n.lives < n.maxLives && helm.act === 'mer') {
    helm.nails = 0;
    n.lives += 1;
    n.emit('radoub', { x: helm.ship.x, y: helm.ship.y });
  }
}

// Trois bouées de suite, et les dauphins s'en mêlent (ou les bêtes de cette mer). Ils nagent vers la prochaine
// bouée ; avec eux, on file même dans le noir. Une bouée manquée, et ils repartent.
function befriend(n) {
  const { ship } = n.helm;
  const list = [-1, 1, 0].map((k, id) => ({ id, k, x: ship.x + (k || 0.4) * 17, y: ship.y + 9 + 5 * !k, h: ship.h, v: 14, state: 'escorte', held: 0 }));
  n.odd = { type: 'dauphins', list };
  n.helm.pals = true;
  n.emit('dauphins', { x: ship.x, y: ship.y });
}
function swim(n, dt) {
  const { helm, odd } = n;
  if (!odd) return;
  const { ship } = helm;
  const goal = helm.buoys.find((b) => !b.passed);
  const lead = goal ? ship.h + clamp(wrap(toward(ship, goal) - ship.h), -0.7, 0.7) : ship.h;
  for (const d of odd.list) {
    const away = !helm.pals || helm.act !== 'mer';
    const sway = d.k * 3.1 + Math.sin(n.time * 1.4 + d.id * 2) * 0.8;
    const far = 8 + 3.5 * !d.k;
    const spot = away ? { x: d.x + (d.k || 0.5) * 20, y: d.y + 6 } : { x: ship.x + Math.cos(lead) * far - Math.sin(lead) * sway, y: ship.y + Math.sin(lead) * far + Math.cos(lead) * sway };
    const gap = dist(d, spot);
    d.v = away ? 13 : Math.min(22, ship.v + (gap - 1) * 2.4);
    d.h = steer(d.h, gap > 1 ? toward(d, spot) : ship.h, 5 * dt);
    d.x += Math.cos(d.h) * d.v * dt;
    d.y += Math.sin(d.h) * d.v * dt;
  }
  odd.list = odd.list.filter((d) => dist(d, ship) < 60);
  if (!odd.list.length) n.odd = null;
}

// Tout ce qui cogne : les rochers, les glaces, un géant et l'île.
const ISLE = { x: 0, y: 0, r: ISLAND_R + 0.6 };
function touch(n, more) {
  const { helm } = n;
  const { ship } = helm;
  // Le port ouvre grand les bras, sauf à qui n'a pas fini son tour.
  if (ship.y < 29 && ship.y > 0 && Math.abs(ship.x) < 11 && (!helm.lap || helm.s > helm.path.length - 60)) return arrive(n);
  for (const o of [...n.reefs, ...more]) if (Math.abs(o.y - ship.y) < 12) knock(n, o, o.cause ?? (o.vx !== undefined ? 'iceberg' : o.wheel !== undefined ? 'pignon' : o.roof ? 'toit' : n.plan.firs ? 'sapin' : n.plan.air ? 'pic' : 'recif'));
  if (ship.y < 40) knock(n, ISLE, 'recif');
}
function knock(n, o, cause) {
  const { helm } = n;
  const { ship } = helm;
  const d = dist(ship, o);
  const room = o.r * 0.92 + ship.r * 0.72;
  if (d >= room) return;
  const a = Math.atan2(ship.y - o.y, ship.x - o.x);
  ship.x = o.x + Math.cos(a) * room;
  ship.y = o.y + Math.sin(a) * room;
  // On repart le long du rocher, du côté où l'on allait.
  const side = Math.sign(wrap(ship.h - a)) || 1;
  ship.h = steer(ship.h, a + side * 1.25, 0.5);
  [helm.vx, helm.vy] = [Math.cos(a) * 3.2, Math.sin(a) * 3.2];
  if (o.of) o.of.hit = true;
  hurt(n, cause);
}
function hurt(n, cause) {
  const { helm } = n;
  const { ship } = helm;
  if (!cause || helm.safe > 0 || helm.act !== 'mer') return;
  // Les vieux pneus, ou l'étrave lancée à pleine vitesse : le choc ne compte pas.
  if (helm.tyres > 0 || (helm.kit.ram && helm.gust > 0)) {
    if (!(helm.kit.ram && helm.gust > 0)) helm.tyres -= 1;
    Object.assign(helm, { safe: MERCY * 0.7, gust: 0 });
    ship.v = Math.min(ship.v, 5);
    ship.bump = 0.6;
    return void n.emit('amorti', { x: ship.x, y: ship.y });
  }
  Object.assign(helm, { safe: MERCY, gust: 0, hits: helm.hits + 1 });
  n.lives -= 1;
  ship.v = Math.min(ship.v, 2.4);
  ship.bump = 0.9;
  if (n.lives < 1 && helm.duck) {
    helm.duck = false;
    n.lives = 1;
    helm.safe = MERCY * 2;
    return void n.emit('coin', { id: ship.id, x: ship.x, y: ship.y });
  }
  if (n.lives > 0) return void n.emit('choc', { id: ship.id, x: ship.x, y: ship.y, cause });
  Object.assign(helm, { act: 'coule', rest: 3.2 });
  Object.assign(ship, { state: 'sink', dockT: 0 });
  n.lost = 1;
  n.emit('perdu', { id: ship.id, x: ship.x, y: ship.y, cause, kind: ship.type });
}

function arrive(n) {
  const { helm } = n;
  Object.assign(helm, { act: 'quai', rest: 3.4, clock: n.time });
  n.saved = 1;
  n.emit('quai', { x: helm.ship.x, y: helm.ship.y, lit: helm.lit, hits: helm.hits });
}
// À quai, ou par le fond.
function landing(n, dt) {
  const { helm } = n;
  const { ship } = helm;
  helm.rest -= dt;
  if (helm.act === 'quai') {
    const k = Math.min(1, dt * 1.3);
    ship.v *= 1 - k;
    ship.x += (QUAY.x - ship.x) * k;
    ship.y += (QUAY.y - ship.y) * k;
    ship.h = steer(ship.h, -Math.PI / 2, 1.4 * dt);
  } else ship.dockT += dt;
  if (helm.rest > 0 || n.over) return;
  n.over = helm.act === 'quai' ? 'aube' : 'naufrage';
  n.emit('fin', { result: n.over });
}

// Une étoile pour être arrivé, une pour dix bouées, la dernière pour treize, avec une éraflure au plus.
export const ENOUGH = 10;
export const NEARLY = 13;
export const helmStars = (n) => (n.over !== 'aube' ? 0 : 1 + (n.helm.lit >= ENOUGH) + (n.helm.lit >= NEARLY && n.helm.hits < 2));
export const TOP_WAKES = CROSSING_IDS.length * 3;
export const starsOfHelm = (book) => CROSSING_IDS.reduce((n, id) => n + (book[id]?.stars ?? 0), 0);

// Garde le meilleur de chaque traversée : ses étoiles, ses bouées, et son temps si l'on est arrivé. Renvoie vrai si c'est un record de temps.
export function logHelm(book, sea, { stars = 0, lit = 0, time = 0 }) {
  if (!stars) return false;
  const mine = (book[sea] ??= { stars: 0, lit: 0, time: 0 });
  const better = !mine.time || time < mine.time;
  Object.assign(mine, { stars: Math.max(mine.stars, stars), lit: Math.max(mine.lit, lit), time: Math.round((better ? time : mine.time) * 10) / 10 });
  return better;
}
