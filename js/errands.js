// Les commissions : ce qu'un marché conclu à l'aube dépose dans la nuit suivante. Un bateau-poste à ramener,
// une scaphandrière à éclairer, un chat qui chasse. `n` est la nuit en cours ; leur hasard est à part.
import { makeRng, mixSeed } from './rng.js';
import { ISLAND_R, PORT, dist, toward } from './space.js';
import { RIMS } from './gears.js';
import { MONSTERS } from './monsters.js';

export const DIVE_TIME = 15; // secondes de lumière pour remonter le coffre
const HEAVY = 0.75; // allure du bateau-poste, chargé à ras bord
export const CAT_REST = 20; // secondes entre deux chasses
export const CAT_LEAP = 0.7; // secondes de bond, à l'aller comme au retour
const CAT_REACH = 62;

// Le bateau-poste arrive vers le milieu de la nuit. `done` : le courrier est au port.
const courrier = {
  start(n, luck) {
    const q = n.queue[Math.floor(n.queue.length * luck.range(0.35, 0.65))];
    if (!q) return null;
    q.with = { ...q.with, mail: true };
    return { ship: null };
  },
  step(n, o) {
    if (!o.ship) {
      o.ship = n.ships.find((s) => s.mail) ?? null;
      if (!o.ship) return;
      o.ship.speed *= HEAVY;
      n.emit('courrier', { x: o.ship.x, y: o.ship.y, id: o.ship.id });
    } else if (!o.done && o.ship.state === 'dock') {
      o.done = true;
      n.emit('livre', { x: o.ship.x, y: o.ship.y });
    }
  },
};

// Sidonie descend sous sa bouée. La lumière compte même en plusieurs fois.
const plongee = {
  start: (n, luck) => ({ at: luck.range(6, 10), luck, held: 0, lit: false, half: false }),
  step(n, o, dt) {
    if (o.x === undefined) {
      if (n.time < o.at) return;
      const p = calm(n, o.luck);
      if (!p) return;
      Object.assign(o, p, { since: 0 });
      n.emit('plongeuse', { x: o.x, y: o.y });
    }
    o.since += dt;
    if (o.done) return;
    o.lit = !!n.lightOn(o, 1);
    if (!o.lit) return;
    o.held += dt;
    if (!o.half && o.held > DIVE_TIME / 2) {
      o.half = true;
      n.emit('corde', { x: o.x, y: o.y });
    }
    if (o.held < DIVE_TIME) return;
    Object.assign(o, { done: true, lit: false, since: 0 });
    n.emit('coffre', { x: o.x, y: o.y });
  },
};
// Un coin tranquille, ni trop près de l'île ni sur la route du port.
function calm(n, luck) {
  for (let i = 0; i < 80; i++) {
    const p = { x: luck.range(-n.hw + 9, n.hw - 9), y: luck.range(-n.hh + 10, n.hh - 10) };
    let far = Math.hypot(p.x, p.y);
    if (n.wheels.length) {
      // Entre deux grandes roues : aucun pignon n'y passe jamais.
      const rim = RIMS.reduce((a, b) => (Math.abs(b - far) < Math.abs(a - far) ? b : a));
      [p.x, p.y, far] = [(p.x * rim) / far, (p.y * rim) / far, rim];
      if (Math.abs(p.x) > n.hw - 6 || Math.abs(p.y) > n.hh - 8) continue;
    }
    if (far < ISLAND_R + 13 || far > 56 || dist(p, PORT) < 20) continue;
    if ((n.wheels.length ? n.ice : n.reefs.concat(n.ice)).some((r) => dist(r, p) < r.r + 6) || n.pools.some((r) => dist(r, p) < r.r + 4)) continue;
    return p;
  }
  return null;
}

// Le chat guette depuis la galerie, saute sur le monstre le plus proche du phare, et remonte.
const chat = {
  start: () => ({ rest: 10, leap: 0, prey: null, hit: false }),
  step(n, o, dt) {
    if (o.prey) {
      const f = o.prey;
      if (!o.hit) [o.x, o.y] = [f.x, f.y];
      o.leap += dt;
      if (!o.hit && o.leap >= CAT_LEAP) {
        o.hit = true;
        if (!f.dead) {
          const kind = MONSTERS[f.type];
          kind.end?.(n, f);
          n.kill(f, f.type, kind.points);
          n.emit('griffe', { x: f.x, y: f.y });
        }
      }
      if (o.leap >= CAT_LEAP * 2) Object.assign(o, { prey: null, rest: CAT_REST, leap: 0, hit: false });
      return;
    }
    o.rest -= dt;
    if (o.rest > 0) return;
    const list = n.foes.filter((f) => !f.dead && !MONSTERS[f.type].rock && !MONSTERS[f.type].hidden?.(f) && Math.hypot(f.x, f.y) < CAT_REACH);
    const prey = list.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    if (!prey) return;
    Object.assign(o, { prey, leap: 0, hit: false, h: toward({ x: 0, y: 0 }, prey), x: prey.x, y: prey.y });
    n.emit('miaou', { x: prey.x, y: prey.y });
  },
};

export const ERRANDS = { courrier, plongee, chat };

export function planErrand(n, seed, id) {
  const luck = makeRng(mixSeed(seed ^ 0xc0b1, n.night));
  const start = ERRANDS[id]?.start(n, luck);
  n.errand = start ? { type: id, done: false, ...start } : null;
}
export const stepErrand = (n, dt) => n.errand && ERRANDS[n.errand.type].step(n, n.errand, dt);
