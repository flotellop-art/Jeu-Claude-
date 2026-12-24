// Le vœu du port : un but facultatif par nuit. L'exaucer donne un jeton, qui change les cartes de l'aube.
import { makeRng, mixSeed } from './rng.js';
import { SHIPS } from './nights.js';

const PLURAL = { barque: 'barques', voilier: 'voiliers', cargo: 'cargos', paquebot: 'paquebots', briseglace: 'brise-glaces', pirogue: 'pirogues', jonque: 'jonques', thonier: 'thoniers', ballon: 'ballons', avion: 'aéroplanes', dirigeable: 'dirigeables', palace: 'palaces', felouque: 'felouques', char: 'chars à voile', roulotte: 'roulottes', serail: 'caravansérails', gondole: 'gondoles', aviron: 'huit barrés', catamaran: 'catamarans', opera: 'opéras flottants', ferblanc: 'bateaux de fer-blanc', grenouille: 'grenouilles', tortillard: 'tortillards', boite: 'boîtes à musique' };
const words = (k) => ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'][k] ?? String(k);
const PAIR = 1.6; // secondes entre deux arrivées jumelles

// `goal(n)` : combien il en faut cette nuit, ou 0 si le vœu n'a pas de sens.
// `see(w, e, n)` : ce qu'un événement change au compte. `keep` : tenu jusqu'à l'aube, sauf `breaks`.
const WISHES = {
  suite: {
    goal: (n) => Math.min(9, Math.max(4, Math.round(n.queue.length * 0.6))),
    text: (k) => `Ramène ${words(k)} navires de suite`,
    see: (w, e) => (e.type === 'port' ? w.count + 1 : e.type === 'perdu' ? 0 : w.count),
  },
  sobre: { goal: (n) => (n.mods.flashMax >= 1 ? 1 : 0), text: () => 'N’utilise pas ton pouvoir', keep: true, breaks: (e) => e.type === 'eclat' },
  intact: { goal: () => 1, text: () => 'Ne perds aucun navire', keep: true, breaks: (e) => e.type === 'perdu' },
  chasse: {
    // La lumière ne brûle pas les méduses.
    goal(n) {
      const prey = n.foeQueue.filter((q) => q.type !== 'meduse').length;
      return prey < 4 ? 0 : Math.min(10, Math.ceil(prey * 0.8));
    },
    text: (k) => `Chasse ${words(k)} monstres`,
    see: (w, e) => w.count + (e.type === 'brule'),
  },
  justesse: { goal: (n) => (n.night < 5 ? 1 : 2), text: (k) => (k > 1 ? `Sauve ${words(k)} navires de justesse` : 'Sauve un navire de justesse'), see: (w, e) => w.count + (e.type === 'justesse') },
  jumeaux: {
    goal: () => 1, text: () => 'Fais entrer deux navires en même temps',
    see(w, e, n) {
      if (e.type !== 'port') return w.count;
      const pair = n.time - (w.last ?? -99) < PAIR;
      w.last = n.time;
      return pair ? 1 : 0;
    },
  },
  type: {
    // Le type le plus attendu après les barques, qui sont partout.
    goal(n, w) {
      const count = {};
      for (const q of n.queue) count[q.type] = (count[q.type] ?? 0) + 1;
      w.kind = Object.keys(count).filter((t) => SHIPS[t].points > 100 && count[t] >= 3).sort((a, b) => count[b] - count[a])[0];
      return w.kind ? Math.min(6, count[w.kind]) : 0;
    },
    text: (k, w) => `Ramène ${words(k)} ${PLURAL[w.kind]}`,
    see: (w, e) => w.count + (e.type === 'port' && e.kind === w.kind),
  },
  fonte: { goal: (n) => (n.ice.length < 3 ? 0 : 2), text: (k) => `Fais fondre ${words(k)} icebergs`, see: (w, e) => w.count + (e.type === 'fonte') },
  cloches: { goal: (n) => (n.bells.length ? 1 + n.bells.length : 0), text: (k) => `Fais sonner ${words(k)} fois les cloches`, see: (w, e) => w.count + (e.type === 'cloche') },
  etoiles: { goal: (n) => (n.plan.stars && n.plan.bombs ? 2 : 0), text: (k) => `Repêche ${words(k)} étoiles`, see: (w, e) => w.count + (e.type === 'etoile') },
};

// Le vœu de cette nuit, dans un ordre propre à la partie. `last` : celui de la veille, qui ne revient pas.
export function wishFor(seed, night, last = '') {
  if (night.night < 2 || night.plan.boss) return null;
  // Les cloches ne sonnent qu'à Ys : ailleurs, l'ordre des vœux reste celui d'avant.
  const order = makeRng(mixSeed(seed ^ 0x70e0, 1)).shuffle(Object.keys(WISHES).filter((id) => id !== 'cloches'));
  if (night.bells.length) order.splice(3, 0, 'cloches');
  for (let i = 0; i < order.length; i++) {
    const id = order[(night.night + i) % order.length];
    if (id === last) continue;
    const w = { id, count: 0, state: 'cours' };
    w.goal = WISHES[id].goal(night, w);
    if (w.goal) return Object.assign(w, { text: WISHES[id].text(w.goal, w) });
  }
  return null;
}

// Suit un événement. Renvoie vrai au moment où le vœu est exaucé ('exauce') ou perdu ('rate').
export function seeWish(w, e, night) {
  if (w.state !== 'cours') return false;
  const rule = WISHES[w.id];
  if (rule.keep) {
    if (rule.breaks(e)) w.state = 'rate';
    else if (e.type === 'fin' && e.result === 'aube') w.state = 'exauce';
  } else {
    w.count = rule.see(w, e, night);
    if (w.count >= w.goal) w.state = 'exauce';
    else if (e.type === 'fin') w.state = 'rate';
  }
  return w.state !== 'cours';
}
