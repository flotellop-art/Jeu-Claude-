// Un pêcheur mécanique, pour essayer « Le lamparo » sans image. `skill` : de 0 (il débute) à 1.
import { makeRng } from '../js/rng.js';
import { pointsOf } from '../js/fishbook.js';
import { netted, worth } from '../js/lamparo.js';
import { ISLAND_R, clamp, dist } from '../js/space.js';

const SPEED = { suit: 9, vif: 12, calme: 6.5, farouche: 7, timide: 7, saute: 6.5, derive: 0 };

export function makeFisher(skill = 0.7, seed = 1) {
  const rand = makeRng(seed);
  const at = { x: 0, y: -20 };
  let [aim, next, target, wait, since, sway] = [{ x: 0, y: 0 }, 0, null, 0, 0, 0];

  const herd = (n, shoal) => {
    const list = n.fish.filter((f) => f.shoal === shoal && !f.gone);
    const c = list.reduce((s, f) => ({ x: s.x + f.x / list.length, y: s.y + f.y / list.length }), { x: 0, y: 0 });
    return { shoal, list, ...c, wide: Math.max(0, ...list.map((f) => dist(f, c))) };
  };
  // Un détour quand l'île est sur le chemin.
  const round = (from, to) => {
    const len = dist(from, to);
    if (len < 1) return to;
    const [ux, uy] = [(to.x - from.x) / len, (to.y - from.y) / len];
    const k = clamp(-(from.x * ux + from.y * uy), 0, len);
    const near = { x: from.x + ux * k, y: from.y + uy * k };
    const gap = Math.hypot(near.x, near.y);
    if (gap > ISLAND_R + 8 || k <= 0 || k >= len) return to;
    const side = gap < 0.5 ? { x: uy, y: -ux } : { x: near.x / gap, y: near.y / gap };
    return { x: side.x * (ISLAND_R + 13), y: side.y * (ISLAND_R + 13) };
  };

  return (n) => {
    const dt = 1 / 60;
    since += dt;
    sway += dt;
    const { carrelet: net } = n;
    let flash = false;
    if (since >= next) {
      next = since + 0.1 + (1 - skill) * 0.35;
      const herds = [...new Set(n.fish.map((f) => f.shoal))].map((s) => herd(n, s));
      const inside = netted(n);
      const seal = n.seals.find((s) => s.state === 'chasse' && (dist(s, net) < 32 || herds.some((h) => dist(h, s) < 14)));
      const value = (h) => (h.list.length * pointsOf(h.shoal.sp) * worth(h.list.length)) / (22 + dist(h, at) + dist(h, net) * 1.4) * ({ farouche: 0.35 + skill * 0.4, timide: 0.7, saute: 0.7, calme: 0.8, derive: 0.1 }[h.shoal.sp.way] ?? 1);
      if (!herds.some((h) => h.shoal === target?.shoal) || wait > 7) [target, wait] = [herds.filter((h) => h.shoal !== target?.shoal).sort((a, b) => value(b) - value(a))[0] ?? null, 0];
      else target = herds.find((h) => h.shoal === target.shoal);
      const mine = target ? inside.filter((f) => f.shoal === target.shoal).length : 0;
      const thief = n.seals.some((s) => s.state === 'chasse' && dist(s, net) < net.r + 3);
      flash = net.act === 'bas' && !thief && ((target && mine >= target.list.length * (0.55 + 0.35 * skill)) || inside.length >= 12 || (n.tale.left < 0.6 && inside.length > 0));
      if (seal && skill > 0.3) aim = { x: seal.x, y: seal.y, v: 90 };
      else if (!target) aim = { ...net, v: 40 };
      else {
        const { way } = target.shoal.sp;
        const R = n.beam.R;
        const [dx, dy] = [net.x - target.x, net.y - target.y];
        const far = Math.hypot(dx, dy) || 1;
        const hooked = target.list.filter((f) => f.hooked).length / Math.max(1, target.list.length);
        const stage = far < net.r ? net : round(target, net);
        const [sx, sy] = [stage.x - target.x, stage.y - target.y];
        const len = Math.hypot(sx, sy) || 1;
        if (way === 'farouche') {
          // On se place derrière lui, puis on pousse.
          const back = { x: target.x - (sx / len) * (R * 1.25 + target.wide * 0.4), y: target.y - (sy / len) * (R * 1.25 + target.wide * 0.4) };
          aim = { ...back, v: dist(at, back) > 14 ? 60 : 9 };
        } else if (way === 'timide') aim = { x: target.x + (sx / len) * R * 1.25, y: target.y + (sy / len) * R * 1.25, v: dist(at, target) > R * 2.4 ? 60 : 8 };
        else if (hooked < 0.6) {
          const near = dist(at, target);
          aim = { x: target.x, y: target.y, v: near > R * 2.1 ? 85 : way === 'calme' ? 15 : 40 };
        } else aim = { x: stage.x, y: stage.y, v: SPEED[way] * (0.75 + 0.15 * skill) };
        wait += far < net.r + 4 && mine < 1 ? 0.3 : 0.02;
        if (way === 'vif' && dist(at, net) < 4) aim = { x: net.x + Math.cos(sway * 2.2) * 4, y: net.y + Math.sin(sway * 2.2) * 4, v: 12 };
      }
      const err = (1 - skill) * 5;
      aim.x += rand.range(-err, err);
      aim.y += rand.range(-err, err);
    }
    const d = dist(aim, at);
    const step = Math.min(d, (aim.v ?? 40) * (0.6 + 0.4 * skill) * dt);
    if (d > 0.01) [at.x, at.y] = [at.x + ((aim.x - at.x) / d) * step, at.y + ((aim.y - at.y) / d) * step];
    return { x: at.x, y: at.y, held: true, flash };
  };
}
