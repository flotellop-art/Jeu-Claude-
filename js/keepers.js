// Les gardiens du phare. Chacun a son pouvoir, qui remplace l'éclat, un atout et un défaut.
import { dist } from './space.js';
import { MONSTERS } from './monsters.js';
import { hurt } from './bosses.js';
import { FIRST_SEAS, gates } from './seas.js';

export const RECALL_TIME = 6;
export const SLOW_TIME = 5;
export const SLOW = 0.28; // allure du monde pendant la nuit suspendue
export const FLARE_TIME = 15;
export const PHASE_TIME = 5;

export const KEEPERS = {
  rosalie: {
    name: 'Rosalie', role: 'la gardienne', icon: 'flash',
    power: 'Éclat', text: 'Il montre tout, fige les monstres et réveille tous les équipages.',
    trait: 'Elle connaît son phare par cœur : ni atout, ni défaut.',
    tip: 'il montre tout et tous les équipages évitent les récifs',
    use: (n) => n.fireFlash(),
  },
  anselme: {
    name: 'Anselme', role: 'le pilote du port', icon: 'horn',
    power: 'Rappel', text: 'Un coup de corne : pendant 6 secondes, tous les navires rentrent d’eux-mêmes.',
    trait: 'Ses pilotes vont chercher les navires plus loin, mais sa lumière est plus étroite.',
    tip: 'tous les navires mettent le cap sur le port',
    need: { text: 'Fais rentrer 25 navires.', done: (d) => d.totals.saved >= 25 },
    mods: (m) => ([m.dock, m.spot] = [m.dock * 1.35, m.spot * 0.9]),
    use(n) {
      n.recall = RECALL_TIME;
      return true;
    },
  },
  nour: {
    name: 'Nour', role: 'l’inventrice', icon: 'flare',
    power: 'Fusée', text: 'Elle brûle 15 secondes là où tu éclaires : une seconde lumière qui ne bouge pas.',
    trait: 'Son pouvoir se recharge plus vite, mais la lentille pivote plus lentement.',
    tip: 'une fusée éclaire l’endroit que tu vises pendant 15 secondes',
    need: { text: 'Atteins la nuit 4 dans une mer.', done: (d) => Object.values(d.seas).some((s) => s.night >= 4 || s.run?.night >= 4 || s.won) },
    mods: (m) => ([m.recharge, m.swing] = [m.recharge * 1.5, m.swing * 0.85]),
    use(n) {
      n.flare = { x: n.caller.x, y: n.caller.y, R: n.caller.R * 0.95, t: FLARE_TIME };
      return true;
    },
  },
  barnabe: {
    name: 'Barnabé', role: 'le harponneur', icon: 'harpoon',
    power: 'Harpon', text: 'Il tue le monstre le plus proche de ta lumière, ou blesse un maître.',
    trait: 'Sa lumière brûle deux fois plus fort, mais les récifs s’oublient plus vite.',
    tip: 'un harpon tue le monstre le plus proche de ta lumière',
    need: { text: 'Chasse 60 monstres.', done: (d) => d.totals.kills >= 60 },
    mods: (m) => ([m.burn, m.memory] = [m.burn * 2, m.memory * 0.5]),
    use(n) {
      const aims = n.foes.filter((f) => !f.dead && !MONSTERS[f.type].hidden?.(f)).concat(n.ships.filter((s) => s.ghost && s.state === 'sail'));
      if (n.boss && n.boss.state !== 'dead') aims.push(n.boss);
      const f = aims.sort((a, b) => dist(a, n.caller) - dist(b, n.caller))[0];
      if (!f) return false;
      n.emit('harpon', { x: f.x, y: f.y });
      if (f === n.boss) hurt(n, f, 2);
      else if (f.ghost) f.hp = 0;
      else [f.hp, f.stun] = [0, 0];
      return true;
    },
  },
  yse: {
    name: 'Ysé', role: 'l’astronome', icon: 'hourglass',
    power: 'Nuit suspendue', text: 'Pendant 5 secondes, tout ralentit, sauf ta lumière.',
    trait: 'Elle note les récifs : ils restent visibles bien plus longtemps. Sa lumière brûle moins.',
    tip: 'tout ralentit, sauf ta lumière',
    need: { text: 'Vaincs le maître d’une mer.', done: (d) => Object.values(d.seas).some((s) => s.won) },
    mods: (m) => ([m.memory, m.burn] = [m.memory * 3, m.burn * 0.75]),
    use(n) {
      n.slow = SLOW_TIME;
      return true;
    },
  },
  corbin: {
    name: 'Corbin', role: 'le capitaine noyé', icon: 'fantome',
    power: 'Traversée', text: 'Pendant 5 secondes, les navires passent à travers tout, comme des fantômes.',
    trait: 'Les points comptent double, mais il n’a que deux lanternes.',
    tip: 'pendant 5 secondes, les navires passent à travers tout',
    need: { text: 'Vaincs les maîtres des trois mers.', done: (d) => FIRST_SEAS.every((id) => d.seas[id].won) },
    lives: 2,
    mods: (m) => (m.score *= 2),
    use(n) {
      n.phase = PHASE_TIME;
      return true;
    },
  },
};
export const KEEPER_IDS = Object.keys(KEEPERS);
export const hired = (id, data) => !KEEPERS[id].need || !!data.keepers[id] || KEEPERS[id].need.done(data);
export const unlocked = (id, data) => gates.open || hired(id, data);
