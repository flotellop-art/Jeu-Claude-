// « Le vivier » : tout ce que l'album a rencontré revient nager autour du phare. Ni montre, ni filet, ni phoque : on regarde.
// Les bancs se conduisent comme au lamparo (lamparo.js). Le bouton rond jette des miettes, et là, tout le monde accourt.
import { clamp, dist, toward } from './space.js';
import { SHOAL, fishOf } from './fishbook.js';
import { arrive, crowdFish, lamparoPlan, swim } from './lamparo.js';

export const CRUMBS = 8; // secondes avant qu'il ne reste plus rien
const AGAIN = 3.5; // secondes entre deux poignées
const BIG = 2; // on les voit de plus près
const SMELL = 70; // d'où l'on sent le pain
const MOST = 50; // poissons à la fois
const SHOALS = 9; // bancs à la fois
const SOON = 2.5; // secondes entre deux arrivées

export const vivierPlan = (o) => ({ ...lamparoPlan(o), special: 'vivier' });

export const VIVIER = {
  steady: true,

  setup(n) {
    n.mods = { ...n.mods, swing: 2.6, flashMax: 1, spot: n.mods.spot * 1.3 };
    n.big = BIG;
    n.carrelet = { x: 0, y: -n.hh * 0.5, r: 0 }; // un courant y mène ce qui dérive
    Object.assign(n, { fish: [], seals: [], crumbs: [], met: new Set(), bag: [], sweep: 0, still: 0, was: null, flash: 1, next: SOON });
    n.kinds = n.lamparo.known.map(fishOf);
    n.tale = { act: 'vivier', kinds: n.kinds.length };
    n.lure = (f) => nibble(n, f);
    for (let i = 0; i < 5; i++) welcome(n, true);
  },

  // Le bouton rond : une poignée de miettes, là où est la lumière.
  press(n) {
    if (n.flash < 1) return;
    n.flash = 0;
    n.crumbs.push({ x: n.beam.x, y: n.beam.y, left: CRUMBS, bite: 0.8, at: n.time });
    n.emit('miettes', { x: n.beam.x, y: n.beam.y });
  },

  step(n, dt) {
    const { beam } = n;
    const moved = n.was ? dist(beam, n.was) / dt : 0;
    n.was = { x: beam.x, y: beam.y };
    n.sweep += (moved - n.sweep) * Math.min(1, dt * 9);
    n.still = n.sweep > 4 ? 0 : n.still + dt;
    n.flash = Math.min(1, n.flash + dt / AGAIN);
    if ((n.next -= dt) <= 0) {
      n.next = SOON;
      welcome(n, false);
    }
    for (const c of n.crumbs) {
      const guests = n.fish.filter((f) => dist(f, c) < 9).length;
      c.left -= dt * (0.5 + Math.min(1.5, guests * 0.1));
      c.bite -= dt;
      if (guests && c.bite <= 0) {
        c.bite = 0.34;
        n.emit('miam', { x: c.x, y: c.y });
      }
    }
    n.crumbs = n.crumbs.filter((c) => c.left > 0);
    for (const f of n.fish) swim(n, f, dt);
    crowdFish(n.fish, dt, 1.7 * BIG * 0.9);
    n.fish = n.fish.filter((f) => !f.gone);
  },

  over: () => false,
};

// Un banc de plus, s'il y a la place : chaque espèce a son tour. `here` : il est déjà là quand on arrive.
function welcome(n, here) {
  const { rand } = n;
  const present = new Map();
  for (const f of n.fish) present.set(f.shoal, f.sp.id);
  const twice = Math.max(1, Math.floor(SHOALS / n.kinds.length)); // un petit album remplit la mer quand même
  if (present.size >= Math.min(SHOALS, n.kinds.length * twice) || n.fish.length >= MOST) return;
  if (!n.bag.length) n.bag = rand.shuffle(n.kinds);
  const sp = n.bag.pop();
  if ([...present.values()].filter((id) => id === sp.id).length >= twice) return;
  n.met.delete(sp.id); // son nom revient avec lui
  const count = sp.kind === 'banc' ? Math.ceil(SHOAL[sp.way] * 0.6) + rand.int(0, 2) : sp.kind === 'rare' ? 2 : 1;
  const spot = here ? { x: rand.range(-0.75, 0.75) * n.hw, y: rand.sign() * rand.range(0.35, 0.8) * n.hh } : null;
  arrive(n, { sp, count, spot });
}

// Rien ne résiste à une miette. Renvoie [cap, allure], ou rien si l'on ne sent rien.
function nibble(n, f) {
  if (f.sp.way === 'derive') return null;
  let best = null;
  for (const c of n.crumbs) if (n.time - c.at > 0.35 && dist(c, f) < (best ? dist(best, f) : SMELL)) best = c;
  if (!best) return null;
  const a = f.place + f.spin * 1.6;
  const spot = { x: best.x + Math.cos(a) * 5 * f.wide, y: best.y + Math.sin(a) * 5 * f.wide };
  return [toward(f, spot), clamp(2 + dist(f, spot) * 1.8, 2, 15)];
}
