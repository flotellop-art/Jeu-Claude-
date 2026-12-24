// Le temps tourne : certaines nuits changent de ciel en cours de route, une fois la moitié des navires en mer.
// Le hasard est à part : il ne change ni les navires ni les monstres de la nuit.
import { makeRng, mixSeed } from './rng.js';
import { WEATHER } from './seas.js';

// Les temps qui peuvent se lever en pleine nuit : ceux qui n'ajoutent ni récif, ni glace, ni monstre.
export const TURNS = {
  cap: ['calme', 'brume', 'orage', 'courant', 'pleine'],
  glace: ['calme', 'blizzard', 'courant'],
  feu: ['calme', 'cendres', 'mousson', 'alizes', 'nacre'],
  ys: ['calme', 'bruine', 'courant', 'luisante'],
  bout: ['voie', 'eclipse', 'courant', 'comete'],
  ciel: ['calme', 'coton', 'grandfroid', 'altitude', 'claire'],
  sable: ['calme', 'simoun', 'sirocco', 'rosee', 'sel'],
  miroir: ['calme', 'buee', 'glisse', 'lunes'],
  meca: ['calme', 'tictac', 'rouille', 'heure', 'vapeur', 'laiton'],
};
const CHANCE = 0.55;
const FIRST = 4; // jamais avant cette nuit
const NOTICE = 6; // secondes entre l'annonce et le changement
const SHIFT = 5; // secondes pour que le nouveau temps s'installe
export const GLIMMER = 0.55; // ce qu'on devine des récifs par ciel dégagé

export function turnFor(seed, night, sea, today, tomorrow = null) {
  if (night < FIRST) return null;
  const rand = makeRng(mixSeed(seed ^ 0x7e37, night));
  if (rand() > CHANCE) return null;
  return rand.pick(TURNS[sea].filter((w) => w !== today && w !== tomorrow));
}

export const makeTurn = (plan) => (plan.turn ? { to: plan.turn, act: 'attend', t: 0, from: null } : null);

// Ce que le ciel change à la lumière, au courant et aux coques.
export function skyLevels(n, sky) {
  const push = sky.push ?? 0;
  return { spotMul: sky.spot ?? 1, fade: 1 / (n.mods.memory * (sky.memory ?? 1)), glimmer: sky.clear ? GLIMMER : 0, px: Math.cos(n.drift) * push, py: Math.sin(n.drift) * push };
}
export function setSky(n, l) {
  n.spotMul = l.spotMul;
  n.memory = 1 / l.fade; // une mémoire sans fin s'efface de zéro par seconde
  n.glimmer = l.glimmer;
  n.current = { x: l.px, y: l.py };
}

export function stepTurn(n, dt) {
  const w = n.turn;
  if (!w || w.act === 'fait') return;
  if (w.act === 'attend') {
    if (n.queue.length > n.plan.ships / 2) return;
    w.act = 'annonce';
    n.emit('tourne', { to: w.to });
  }
  w.t += dt;
  if (w.act === 'annonce') {
    if (w.t < NOTICE) return;
    const { sky } = n.plan;
    const next = WEATHER[w.to];
    Object.assign(w, { act: 'change', t: 0, from: skyLevels(n, sky), goal: skyLevels(n, next) });
    // Une nuit qui rapporte plus continue de rapporter plus.
    n.plan.sky = { ...next, score: Math.max(sky.score ?? 1, next.score ?? 1) };
    n.scoreMul = n.mods.score * n.plan.sky.score;
    n.pace = n.haste * (next.pace ?? 1);
    n.nextLightning = n.time + 4;
    n.emit('temps', { to: w.to });
  }
  const k = Math.min(1, w.t / SHIFT);
  setSky(n, Object.fromEntries(Object.keys(w.goal).map((key) => [key, w.from[key] + (w.goal[key] - w.from[key]) * k])));
  if (k === 1) w.act = 'fait';
}
