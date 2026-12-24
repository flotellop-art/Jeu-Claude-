// « La purée de pois » : une nuit de brume. La lampe n'y voit rien, il reste la corne.
// On vise, on appuie, on lâche : plus la corne est gonflée, plus le son va loin, et plus il est étroit.
// Le navire qui l'entend répond, et tient sa route un moment. Un butor chante exactement comme elle, et le dernier entendu a raison.
import { clamp, dist, steer, toward, wrap } from './space.js';
import { talePlan } from './epilogue.js';
import { SEAS } from './seas.js';

export const LIVES = 3;
export const WATCH = 150; // secondes avant que le soleil mange la brume
export const HEARD = 7; // secondes pendant lesquelles un navire sait où il va, après un coup de corne
export const LUNG = 1.1; // secondes pour la gonfler à fond
export const PUFF = 0.16; // l'air d'un petit coup
const BLAST = 0.3; // et ce qu'un grand demande en plus
const BREATH = 0.17; // l'air qui revient, par seconde
const SOUND = 58; // la vitesse du son, en unités de mer par seconde
const WIDE = 1.15; // la moitié de l'angle d'un petit coup
const NARROW = 0.2; // et d'un grand
const NEAR = 36; // jusqu'où porte un petit coup
export const REST = 26; // secondes entre deux coups de la grande corne
const REEFS = 11;
const CRY = [5.5, 8.5]; // un navire perdu appelle, de temps en temps
const DOUBT = [2, 4.5]; // et bien plus tôt quand il vient de perdre le son
const VEER = 0.16; // ce qu'un capitaine dévie quand il ne sait plus
const SONG = 5.4; // secondes entre deux chants du butor
const CHARM = 42; // jusqu'où on l'entend
const LOVE = 5.5; // secondes pendant lesquelles un navire le croit
const LOUD = 0.55; // la force qui le vexe
export const SHOO = 150; // points pour l'avoir vexé
const VISITS = [38, 78, 116]; // il revient
const FINALE = 3.6; // secondes de soleil avant la fin
const GRADES = [2500, 6000, 9500];

export const pureePlan = ({ sea }) => {
  const { air, dry, glass, gears, stars } = SEAS[sea];
  return { ...talePlan(), sea, special: 'puree', weather: 'veillee', sky: { swell: 0.3, clear: true, pace: 0.85 }, reefs: REEFS, salt: 0xb20e, air, dry, glass, gears, stars };
};
export const gradesOf = () => GRADES;
export const starsOfWatch = (points) => GRADES.filter((g) => points >= g).length;
export const starsInFog = (brume) => Object.values(brume).reduce((sum, { stars }) => sum + stars, 0);
export const TOP_WATCHES = Object.keys(SEAS).length * 3;

// Ce que donne un coup de corne, selon qu'elle est plus ou moins gonflée. `far` : le bout de la mer.
export const reachOf = (push, far) => NEAR + (far - NEAR) * push ** 0.9;
export const halfOf = (push) => WIDE + (NARROW - WIDE) * push ** 0.6;
export const airOf = (push) => PUFF + BLAST * push;
const farOf = (n) => Math.hypot(n.hw, n.hh) + 4;

export const PUREE = {
  steady: true,

  setup(n) {
    n.mods = { ...n.mods, spot: 0, flashMax: 1, hull: 1, darkSpeed: 0.55 }; // dans la brume, on avance prudemment
    n.horn = { a: -Math.PI / 2, on: false, push: 0, air: 1, dry: 0 };
    n.wheels = []; // les grandes roues dorment
    for (const r of n.reefs) r.low = false;
    n.waves = [];
    n.butor = null;
    n.tale = { act: 'brume', left: WATCH, end: 0, shooed: 0 };
    n.visits = VISITS.map((at) => at + n.rand.range(-4, 4));
    n.flash = 1;
    n.queue = fleet(n);
  },

  // La main du gardien : elle vise toujours, et la corne se gonfle tant qu'on appuie.
  aim(n, dt, input) {
    const { horn, beam } = n;
    if (Math.hypot(input.x, input.y) > 3) horn.a = Math.atan2(input.y, input.x);
    Object.assign(beam, { a: horn.a, r: 13, held: false }); // la lampe n’éclaire que le pied de la tour
    beam.x = Math.cos(beam.a) * beam.r;
    beam.y = Math.sin(beam.a) * beam.r;
    if (!n.running) return;
    horn.dry = Math.max(0, horn.dry - dt);
    if (n.tale.act !== 'brume') horn.on = false;
    else if (input.push && !horn.on && !horn.held) {
      if (horn.air >= PUFF) Object.assign(horn, { on: true, push: 0 });
      else {
        horn.dry = 0.5;
        n.emit('poumons', { x: 0, y: 0 });
      }
    }
    horn.held = !!input.push;
    if (!horn.on) {
      horn.air = Math.min(1, horn.air + BREATH * dt);
      return;
    }
    if (input.push) horn.push = Math.min(1, horn.push + dt / LUNG, (horn.air - PUFF) / BLAST);
    else {
      horn.air -= airOf(horn.push);
      horn.on = false;
      blow(n, { a: horn.a, half: halfOf(horn.push), reach: reachOf(horn.push, farOf(n)), power: horn.push });
    }
  },

  // Le bouton rond : la grande corne, de tous les côtés à la fois.
  press(n) {
    if (n.tale.act !== 'brume') return;
    if (n.flash < 1) return n.emit('refus');
    n.flash = 0;
    blow(n, { a: 0, half: Math.PI, reach: farOf(n), power: 1, all: true });
  },

  step(n, dt) {
    const { tale } = n;
    if (tale.act === 'brume') {
      tale.left = Math.max(0, tale.left - dt);
      n.flash = Math.min(1, n.flash + dt / REST);
      if (n.visits.length && n.time >= n.visits[0] && land(n)) n.visits.shift();
      if (tale.left <= 0) lift(n);
    } else tale.end += dt;
    for (const w of n.waves) spread(n, w, dt);
    n.waves = n.waves.filter((w) => w.r < w.reach);
    for (const s of n.ships) if (s.state === 'sail') sail(n, s, dt);
    if (n.butor) stepButor(n, n.butor, dt);
  },

  // Sans repère, un cap se perd ; et le chant du butor attire.
  shift(n, s, dt) {
    if (!s.entered || s.guide > 0 || s.raft) return;
    if (s.charm > 0 && n.butor) s.h = steer(s.h, toward(s, n.butor), 0.75 * dt);
    else s.h = wrap(s.h + (s.veer ?? 0) * dt);
  },

  over: (n) => n.tale.act === 'soleil' && n.tale.end > FINALE,
};

// --- Le son -------------------------------------------------------------------------------

function blow(n, wave) {
  n.waves.push({ id: n.nextId++, x: 0, y: 0, r: 4, was: 0, met: new Set(), ...wave });
  n.emit('trompe', { x: Math.cos(wave.a) * 8, y: Math.sin(wave.a) * 8, a: wave.a, power: wave.power, all: !!wave.all });
}

const reaches = (w, o, r = 0) => {
  const d = dist(o, w);
  if (d - r > w.r || w.met.has(o.id)) return false;
  return Math.abs(wrap(toward(w, o) - w.a)) < w.half + Math.asin(clamp(r / Math.max(d, r), 0, 1));
};

function spread(n, w, dt) {
  w.was = w.r;
  w.r = Math.min(w.reach, w.r + (w.song ? SOUND * 0.6 : SOUND) * dt);
  for (const s of n.ships) {
    if (s.state !== 'sail' || !reaches(w, s, s.r)) continue;
    w.met.add(s.id);
    if (w.song) {
      s.guide = 0;
      s.charm = LOVE;
      n.emit('charme', { x: s.x, y: s.y, id: s.id });
    } else {
      s.guide = HEARD;
      s.charm = 0;
      s.reply = 0.3;
    }
  }
  if (w.song) return;
  for (const o of n.reefs) {
    if (!reaches(w, o, o.r)) continue;
    w.met.add(o.id);
    o.echo = 1;
  }
  const { butor } = n;
  if (!butor || butor.state !== 'chante' || !reaches(w, butor, 3)) return;
  w.met.add(butor.id);
  if (w.power >= LOUD) {
    Object.assign(butor, { state: 'vole', t: 0, h: Math.atan2(butor.y, butor.x) });
    n.tale.shooed++;
    n.score += SHOO;
    n.emit('butor-vole', { x: butor.x, y: butor.y, points: SHOO });
  } else butor.t = Math.min(butor.t, 0.6); // on lui répond : il recommence aussitôt
}

// --- Les navires --------------------------------------------------------------------------

function sail(n, s, dt) {
  // Sans lampe, ni l'altitude ni les ressorts ne comptent : il y a bien assez à faire.
  s.alt = 1;
  if (s.spring !== null) s.spring = 1;
  s.veer ??= n.rand.sign() * VEER * n.rand.range(0.3, 1);
  s.cry ??= n.rand.range(1.2, 2);
  s.shown = Math.max(0, (s.shown ?? 0) - dt);
  s.charm = Math.max(0, (s.charm ?? 0) - dt);
  if (s.reply > 0 && (s.reply -= dt) <= 0) {
    s.shown = HEARD;
    s.cry = n.rand.range(...DOUBT);
    n.emit('repond', { x: s.x, y: s.y, id: s.id, kind: s.type });
  }
  if (!s.entered || s.guide > 0) return;
  if ((s.cry -= dt) > 0) return;
  s.cry = n.rand.range(...CRY);
  s.veer = n.rand.sign() * VEER * n.rand.range(0.3, 1);
  s.shown = Math.max(s.shown, 1.6);
  n.emit('egare', { x: s.x, y: s.y, id: s.id, kind: s.type });
}

// Qui vient, et quand : de plus en plus serré.
function fleet(n) {
  const { rand } = n;
  const { types } = SEAS[n.plan.sea].endless;
  const queue = [];
  for (let at = 0.8; at < WATCH - 16;) {
    queue.push({ at, type: rand.weighted(types) });
    at += (8.4 - 5.6 * (at / WATCH)) * rand.range(0.8, 1.2);
  }
  return queue;
}

// --- Le butor -----------------------------------------------------------------------------

// Il se pose sur un récif, loin de l'île, et attend qu'on l'admire.
function land(n) {
  if (n.butor) return false;
  const free = n.reefs.filter((r) => Math.hypot(r.x, r.y) > 30 && !n.ships.some((s) => s.state === 'sail' && dist(s, r) < 12));
  if (!free.length) return false;
  const reef = n.rand.pick(free);
  n.butor = { id: n.nextId++, reef: reef.id, x: reef.x, y: reef.y, h: toward(reef, { x: 0, y: 0 }), state: 'chante', t: 1.4, sung: 0 };
  n.emit('butor', { x: reef.x, y: reef.y });
  return true;
}

function stepButor(n, b, dt) {
  if (b.state === 'vole') {
    b.t += dt;
    const v = 7 + 9 * Math.min(1, b.t);
    b.x += Math.cos(b.h) * v * dt;
    b.y += Math.sin(b.h) * v * dt;
    if (b.t > 0.6 && (Math.abs(b.x) > n.hw + 10 || Math.abs(b.y) > n.hh + 10)) n.butor = null;
    return;
  }
  if (n.tale.act !== 'brume') return void Object.assign(b, { state: 'vole', t: 0, h: Math.atan2(b.y, b.x) });
  if ((b.t -= dt) > 0) return;
  b.t = SONG;
  b.sung++;
  n.waves.push({ id: n.nextId++, x: b.x, y: b.y, a: 0, half: Math.PI, reach: CHARM, r: 2, was: 0, power: 0, song: true, met: new Set() });
  n.emit('butor-chant', { x: b.x, y: b.y });
}

// Le soleil se lève : ceux qui restent rentrent tout seuls.
function lift(n) {
  n.tale.act = 'soleil';
  n.queue = [];
  n.waves = [];
  n.horn.on = false;
  let safe = 0;
  for (const s of n.ships) {
    if (s.state !== 'sail') continue;
    s.guide = s.shown = 99;
    s.charm = 0;
    safe++;
  }
  n.score += safe * 50;
  n.emit('eclaircie', { x: 0, y: 0, count: safe, points: safe * 50 });
}

// Range le record de cette mer. Renvoie vrai s'il est battu.
export function logWatch(brume, sea, n) {
  const best = brume[sea];
  brume[sea] = { points: Math.max(n.score, best?.points ?? 0), saved: Math.max(n.saved, best?.saved ?? 0), stars: Math.max(starsOfWatch(n.score), best?.stars ?? 0) };
  return n.score > (best?.points ?? 0);
}
