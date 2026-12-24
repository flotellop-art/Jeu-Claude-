// Un robot qui tient la corne dans « La purée de pois ». Il ne sait que ce qu'on entend : où l'on a appelé, où l'on a répondu.
//   const hand = makeHorn(0.6); night.step(dt, hand(night, dt, night.takeEvents()))
import { HEARD, PUFF, airOf } from '../js/foghorn.js';
import { makeRng } from '../js/rng.js';
import { clamp } from '../js/space.js';

const LOUD = 0.72; // de quoi vexer le butor
const FAR = 0.3; // l'air d'un coup long, en plus du petit

// `skill` de 0 à 1 : la vitesse, la justesse et l'attention.
export function makeHorn(skill = 0.6, seed = 1) {
  const rand = makeRng(seed ^ 0x40c4);
  const think = 1.5 - 1.2 * skill;
  const wide = 0.24 - 0.2 * skill;
  const heard = new Map(); // id → d'où venait la voix, et depuis quand
  const input = { x: 0, y: -20, held: false, flash: false, push: false };
  let plan = null;
  let idle = 0.5;

  const choose = (n) => {
    const far = Math.hypot(n.hw, n.hh) + 4;
    const list = [...heard.values()].filter((k) => k.lost || k.age > HEARD - 0.5 - 1.5 * skill).sort((a, b) => b.lost - a.lost || Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    if (list.length >= 4 && n.flash >= 1) {
      input.flash = true;
      return null;
    }
    const { butor } = n;
    if (butor?.sung && butor.state === 'chante' && list.length < 3 && n.horn.air > 0.45) return { a: Math.atan2(butor.y, butor.x), push: LOUD };
    if (!list.length) return null;
    const [k] = list;
    const need = clamp((Math.hypot(k.x, k.y) - 30) / (far - 36), 0, 1) ** 1.1;
    Object.assign(k, { age: 0, lost: false });
    return { a: Math.atan2(k.y, k.x) + (rand() - 0.5) * 2 * wide, push: need };
  };

  return (n, dt, events = []) => {
    input.flash = false;
    for (const e of events) if (e.type === 'repond' || (e.type === 'egare' && rand() < 0.75 + 0.25 * skill)) heard.set(e.id, { x: e.x, y: e.y, age: 0, lost: e.type === 'egare' });
    for (const [id, k] of heard) {
      k.age += dt;
      if (!n.ships.some((s) => s.id === id && s.state === 'sail')) heard.delete(id);
    }
    if (!plan && (idle -= dt) <= 0) {
      plan = choose(n);
      idle = plan ? 0 : 0.1;
    }
    input.push = false;
    if (!plan) return input;
    Object.assign(input, { x: Math.cos(plan.a) * 30, y: Math.sin(plan.a) * 30 });
    const { horn } = n;
    if (horn.on && (horn.push >= plan.push - 0.02 || horn.push >= (horn.air - PUFF) / FAR)) {
      plan = null;
      idle = think * rand.range(0.6, 1.4);
    } else input.push = horn.on || horn.air >= airOf(plan.push);
    return input;
  };
}
