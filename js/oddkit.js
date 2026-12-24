// Ce que tous les imprévus partagent : une récompense, une route d'un bord à l'autre, et l'art de contourner les rochers.
import { ISLAND_R, dist, steer } from './space.js';

export function reward(n, points, flash = 0) {
  const gain = Math.round((points * n.scoreMul) / 10) * 10;
  n.score += gain;
  n.flash = Math.min(n.mods.flashMax, n.flash + flash);
  return gain;
}
export const outside = (n, o, margin) => Math.abs(o.x) > n.hw + margin || Math.abs(o.y) > n.hh + margin;
export const go = (o, dt) => {
  o.x += Math.cos(o.h) * o.v * dt;
  o.y += Math.sin(o.h) * o.v * dt;
};

// Un dauphin bondit toutes les deux secondes, chacun son tour : 0 il sort de l'eau, 0,28 il est en haut, 0,55 il replonge.
export const leapAt = (t, id) => (t * 0.55 + id * 0.23) % 1;

// Une route d'un bord à l'autre, à côté de l'île.
export function lane(n) {
  const { fun } = n;
  const side = fun.sign();
  const y = fun.sign() * fun.range(ISLAND_R + 14, Math.max(ISLAND_R + 16, n.hh * 0.66));
  return { side, y };
}

// Contourne les rochers et l'île sans jamais les heurter.
export function sail(n, o, want, turn, dt) {
  o.h = steer(o.h, n.safeHeading(o, want, 9 + o.v, n.solid ?? []), turn * dt);
  go(o, dt);
  for (const rock of n.solid ?? []) {
    const d = dist(o, rock);
    const min = rock.r * 0.95 + o.r;
    if (d >= min || d === 0) continue;
    o.x += ((o.x - rock.x) / d) * (min - d);
    o.y += ((o.y - rock.y) / d) * (min - d);
  }
}
