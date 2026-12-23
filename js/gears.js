// La Mer mécanique : des roues dentées tournent sous l'eau, et portent les pignons où les coques se brisent. La lumière sur un
// pignon arrête sa roue. Les navires sont des jouets : leur ressort se détend, et la lumière le remonte.
import { TOWER_Y } from './bosses.js';
import { TAU, clamp, dist } from './space.js';

export const RIMS = [23.5, 35, 47, 59.5, 73, 94]; // bords des roues, du phare vers le large
export const HOLD = 2.4; // secondes d'arrêt, une fois la lumière partie
export const SPRING = 19; // secondes pour qu'un ressort se détende
export const TIRED = 0.32; // tension sous laquelle un navire ralentit
const WIND = 1; // secondes pour le remonter à fond
const PACE = 1.9; // vitesse des pignons, en unités par seconde
const FLIP = 11; // secondes entre deux renversements, quand les roues tournent à rebours

export const makeWheels = (n) => {
  const first = n.rand.sign();
  return RIMS.slice(1).map((r1, i) => {
    const mid = (RIMS[i] + r1) / 2;
    return { i, r0: RIMS[i], r1, mid, a: n.rand.range(0, TAU), way: i % 2 ? -first : first, w: PACE / mid, run: 1, hold: 0, lit: false, speed: 0 };
  });
};

// La part d'un cercle que l'écran montre.
function shown({ hw, hh }, r) {
  let seen = 0;
  for (let k = 0; k < 90; k++) seen += Math.abs(Math.cos((k * TAU) / 90) * r) < hw - 2 && Math.abs(Math.sin((k * TAU) / 90) * r) < hh - 2;
  return seen / 90;
}

// `count` pignons à l'écran, en moyenne : les grandes roues en portent aussi au large, qui viendront plus tard.
export function makeGears(n, count) {
  const { rand } = n;
  // Les roues qui passeraient sur l'horloge de Minuit restent nues.
  const clock = n.plan.boss ? n.hh - TOWER_Y : -99;
  const bare = (q) => shown(n, q.mid) < 0.02 || (q.r0 < clock + 7 && q.r1 > clock - 7);
  const wheels = n.wheels.filter((q) => !bare(q));
  const per = count / (wheels.reduce((sum, q) => sum + q.mid * shown(n, q.mid), 0) || 1);
  let rest = 0;
  for (const q of wheels) {
    const want = Math.min(q.mid * per, q.mid / 5.5) + rest; // jamais si serrés qu'un navire ne passe plus
    const m = Math.round(want);
    rest = want - m;
    for (let k = 0; k < m; k++) {
      const a = q.a + ((k + rand.range(-0.27, 0.27)) / m) * TAU;
      const r = rand.range(2.5, n.plan.boss ? 3.8 : 4.1);
      const d = rand.range(q.r0 + r + 0.6, q.r1 - r - 0.6);
      addGear(n, { x: Math.cos(a) * d, y: Math.sin(a) * d }, r);
    }
  }
  const near = n.reefs.filter((o) => Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh);
  for (const o of rand.shuffle(near).slice(0, n.mods.buoys)) o.buoy = true;
}

// Un pignon posé sur la roue qui passe là, poussé juste ce qu'il faut pour tenir entre ses bords.
export function addGear(n, p, r) {
  const d = Math.hypot(p.x, p.y) || 1;
  const q = n.wheels.find((k) => d < k.r1) ?? n.wheels.at(-1);
  r = Math.min(r, (q.r1 - q.r0) / 2 - 0.8);
  const to = clamp(d, q.r0 + r + 0.5, q.r1 - r - 0.5) / d;
  const gear = n.addReef(p.x * to, p.y * to, r);
  return Object.assign(gear, { wheel: q.i, spin: 0 });
}

// Roues à l'arrêt, ou qui avancent cran par cran.
const notch = (t) => (t % 1.2 < 0.4 ? 3 : 0);

export function stepWheels(n, dt) {
  const { sky } = n.plan;
  if (sky.rebours && n.time > n.nextFlip) {
    n.nextFlip = n.time + FLIP;
    for (const q of n.wheels) q.way *= -1;
    n.emit('rebours', { x: 0, y: 0 });
  }
  for (const q of n.wheels) {
    const lit = n.reefs.find((o) => o.wheel === q.i && !o.free && Math.abs(o.x) < n.hw + 2 && Math.abs(o.y) < n.hh + 2 && n.inLight(o, o.r * 0.6));
    q.lit = !!lit;
    if (lit) {
      if (q.hold <= 0) n.emit('cran', { x: lit.x, y: lit.y, wheel: q.i });
      q.hold = HOLD * n.mods.ratchet;
    } else if (q.hold > 0 && (q.hold -= dt) <= 0) {
      q.hold = 0;
      n.emit('repart', { x: 0, y: 0, wheel: q.i });
    }
    q.run += clamp((q.hold > 0 ? 0 : 1) - q.run, -4 * dt, 2 * dt);
    q.speed = q.way * q.w * q.run * (sky.gears ?? 1) * (sky.crans ? notch(n.time) : 1) * (n.boss?.rage ? 1.3 : 1);
    q.a += q.speed * dt;
  }
  for (const o of n.reefs) {
    turnWith(n, o, dt);
    o.spin += (n.wheels[o.wheel].speed * n.wheels[o.wheel].mid * dt) / o.r; // il roule sur la couronne de sa roue
  }
}

// Ce qui est posé sur une roue tourne avec elle.
export function turnWith(n, f, dt) {
  const a = n.wheels[f.wheel].speed * dt;
  [f.x, f.y] = [f.x * Math.cos(a) - f.y * Math.sin(a), f.x * Math.sin(a) + f.y * Math.cos(a)];
  if (f.h !== undefined) f.h += a;
}

const speedOf = (n, o) => n.wheels[o.wheel].way * n.wheels[o.wheel].w * n.wheels[o.wheel].run * (n.plan.sky.gears ?? 1);
const later = (n, o, t) => {
  const a = speedOf(n, o) * t;
  return { x: o.x * Math.cos(a) - o.y * Math.sin(a), y: o.x * Math.sin(a) + o.y * Math.cos(a) };
};
const inside = (n, o) => Math.abs(o.x) < n.hw + o.r && Math.abs(o.y) < n.hh + o.r;

// Les pignons qui comptent : ceux de l'écran.
export const teeth = (n) => n.reefs.filter((o) => inside(n, o));
// L'endroit où chacun sera dans un instant : les équipages s'en écartent aussi.
export const comers = (n) => teeth(n).map((o) => ({ ...later(n, o, 1.5), r: o.r * 0.95, buoy: o.buoy, soon: true }));

// Secondes avant qu'un pignon et ce navire se touchent, si rien ne change.
export function gearLeft(n, s) {
  const list = n.reefs.filter((o) => dist(o, s) < 26);
  if (!list.length) return 99;
  const [vx, vy] = [Math.cos(s.h) * s.v, Math.sin(s.h) * s.v];
  for (let t = 0; t <= 4; t += 0.4) {
    const p = { x: s.x + vx * t, y: s.y + vy * t };
    if (Math.hypot(p.x, p.y) < 13) break;
    if (list.some((o) => dist(later(n, o, t), p) < o.r * 0.92 + s.r * 0.75)) return t;
  }
  return 99;
}
// Un navire qui arrive a quelques secondes devant lui avant de croiser un pignon.
export const fairLane = (n, from, a, spec, secs) => {
  for (let t = 0; t <= secs; t += 0.5) {
    const p = { x: from.x + Math.cos(a) * spec.speed * n.pace * t, y: from.y + Math.sin(a) * spec.speed * n.pace * t };
    if (n.reefs.some((o) => dist(later(n, o, t), p) < o.r + spec.r + 0.6)) return false;
  }
  return true;
};

// --- Les ressorts -------------------------------------------------------------------

// Ce qu'il lui reste d'allant : tout, puis presque rien.
export const vigour = (s) => (s.spring >= TIRED ? 1 : 0.1 + 0.9 * (s.spring / TIRED));

export function windUp(n, s, amount) {
  const was = s.spring;
  s.spring = Math.min(1, s.spring + amount);
  if (was < TIRED && s.spring >= TIRED) n.emit('remonte', { x: s.x, y: s.y, id: s.id });
  if (s.spring >= 1 && n.mods.perpetual && !s.forever) {
    s.forever = true;
    n.emit('perpetuel', { x: s.x, y: s.y, id: s.id });
  }
}

// Une souris, un coucou ou les douze coups le vident.
export function windDown(n, s, amount) {
  if (s.spring === null || s.forever) return;
  const was = s.spring;
  s.spring = Math.max(0, s.spring - amount);
  if (was > 0 && s.spring === 0) n.emit('cale', { x: s.x, y: s.y, id: s.id });
}

export function stepSpring(n, s, dt) {
  // L'éclat du phare remonte toute la flotte.
  if (!s.lit && n.flashTime > 0) return windUp(n, s, (dt / WIND) * 0.6);
  if (s.lit) return windUp(n, s, dt / WIND);
  if (!s.entered || s.tow || s.forever || n.recall > 0) return;
  const was = s.spring;
  s.spring = Math.max(0, s.spring - (dt * (n.plan.sky.rust ?? 1)) / (SPRING * n.mods.grease));
  if (was >= TIRED && s.spring < TIRED) n.emit('ralentit', { x: s.x, y: s.y, id: s.id });
  if (was > 0 && s.spring === 0) n.emit('cale', { x: s.x, y: s.y, id: s.id });
}
