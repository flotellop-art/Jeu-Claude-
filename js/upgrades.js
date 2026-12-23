// Les améliorations proposées à l'aube. Chacune modifie les réglages (mods) de la nuit.
import { makeRng, mixSeed } from './rng.js';

export const BASE_MODS = {
  spot: 1, // taille du rond de lumière
  burn: 1, // brûlure infligée aux monstres
  swing: 1, // vitesse de rotation de la lentille
  memory: 8, // secondes pendant lesquelles un récif éclairé reste visible
  darkSpeed: 1, // vitesse des navires dans le noir
  litSpeed: 1.15, // vitesse des navires éclairés
  dock: 1, // rayon dans lequel les pilotes prennent un navire en charge
  flashMax: 1, // pouvoirs en réserve
  recharge: 1, // vitesse à laquelle le pouvoir se recharge
  hull: 0, // chocs encaissés par chaque navire
  raft: 1, // vitesse des canots de naufragés
  alert: 1.6, // secondes de vigilance après avoir été éclairé
  mirror: 0, // second faisceau opposé
  buoys: 0, // récifs balisés chaque nuit
  melt: 1, // vitesse à laquelle la lumière fait fondre la glace
  warmth: 1, // résistance des navires au gel
  anchor: 1, // prise des tourbillons sur les navires
  fuse: 1, // durée des pannes dues aux méduses
  star: 1, // recharge donnée par une étoile tombée
  compass: 0, // les navires gardent leur cap dans l'oubli
  score: 1,
};

export const UPGRADES = [
  { id: 'lentille', icon: 'lens', name: 'Grande lentille', text: 'Le rond de lumière est 22 % plus large.', max: 3, apply: (m) => (m.spot *= 1.22) },
  { id: 'meche', icon: 'flame', name: 'Mèche ardente', text: 'La lumière brûle les monstres 80 % plus vite.', max: 3, apply: (m) => (m.burn *= 1.8) },
  { id: 'roulement', icon: 'gear', name: 'Bain de mercure', text: 'La lentille pivote 50 % plus vite.', max: 2, apply: (m) => (m.swing *= 1.5) },
  { id: 'carte', icon: 'map', name: 'Carte marine', text: 'Tous les récifs restent visibles, du soir au matin.', max: 1, apply: (m) => (m.memory = Infinity) },
  { id: 'corne', icon: 'horn', name: 'Corne de brume', text: 'Dans le noir, les navires avancent 30 % moins vite.', max: 2, apply: (m) => (m.darkSpeed *= 0.7) },
  { id: 'pilote', icon: 'wheel', name: 'Pilotes du port', text: 'Le port prend les navires en charge de plus loin.', max: 2, apply: (m) => (m.dock *= 1.45) },
  { id: 'huile', icon: 'flash', name: 'Réserve d’huile', text: 'Une charge de plus pour ton pouvoir, prête tout de suite.', max: 2, apply: (m) => (m.flashMax += 1) },
  { id: 'coque', icon: 'shield', name: 'Coques doublées', text: 'Chaque navire résiste à un choc de plus.', max: 1, from: 3, apply: (m) => (m.hull += 1) },
  { id: 'canot', icon: 'ring', name: 'Canots à moteur', text: 'Les canots de naufragés vont deux fois plus vite et tiennent plus longtemps.', max: 1, apply: (m) => (m.raft = 2) },
  { id: 'vigie', icon: 'eye', name: 'Vigies attentives', text: 'Un navire évite les récifs 4 secondes de plus après ton passage.', max: 2, apply: (m) => (m.alert += 4) },
  { id: 'miroir', icon: 'mirror', name: 'Lentille double', text: 'Un second faisceau, à l’opposé, brûle et révèle.', max: 1, from: 3, apply: (m) => (m.mirror = 1) },
  { id: 'bouee', icon: 'buoy', name: 'Bouées', text: 'Chaque nuit, trois récifs de plus sont balisés et évités.', max: 2, apply: (m) => (m.buoys += 3) },
  { id: 'voile', icon: 'sail', name: 'Vent portant', text: 'Les navires éclairés vont 35 % plus vite.', max: 2, apply: (m) => (m.litSpeed *= 1.35) },
  { id: 'sel', icon: 'salt', name: 'Sel de déneigement', text: 'La lumière fait fondre les icebergs deux fois plus vite.', max: 2, seas: ['glace'], apply: (m) => (m.melt *= 2) },
  { id: 'poele', icon: 'stove', name: 'Poêles à bois', text: 'Un navire gelé tient deux fois plus longtemps avant de couler.', max: 1, seas: ['glace'], apply: (m) => (m.warmth = 2) },
  { id: 'ancre', icon: 'anchor', name: 'Ancres flottantes', text: 'Les tourbillons entraînent les navires deux fois moins fort.', max: 1, seas: ['feu'], apply: (m) => (m.anchor = 0.5) },
  { id: 'fusible', icon: 'fuse', name: 'Paratonnerre', text: 'Une décharge de méduse n’éteint presque plus le phare.', max: 1, from: 2, seas: ['feu'], apply: (m) => (m.fuse = 0.25) },
  { id: 'filet', icon: 'net', name: 'Filet à étoiles', text: 'Une étoile repêchée recharge ton pouvoir deux fois plus.', max: 1, seas: ['bout'], apply: (m) => (m.star = 2) },
  { id: 'boussole', icon: 'compass', name: 'Boussoles d’Élise', text: 'Les navires gardent leur cap dans l’oubli, et leur lanterne ne se vole plus.', max: 1, from: 2, seas: ['bout'], apply: (m) => (m.compass = 1) },
  { id: 'prime', icon: 'coin', name: 'Prime d’armateur', text: 'Chaque navire rapporte 30 % de points en plus.', max: 3, apply: (m) => (m.score *= 1.3) },
  { id: 'lanterne', icon: 'lantern', name: 'Lanterne de secours', text: 'Tu retrouves une lanterne.', max: 99, heal: 1, apply: () => {} },
];

export const byId = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

export function modsFrom(owned, keeper) {
  const mods = { ...BASE_MODS };
  keeper?.mods?.(mods);
  for (const id of owned) byId[id]?.apply(mods);
  return mods;
}

// Trois propositions différentes, tirées au hasard parmi celles encore disponibles.
export function offer(seed, night, owned, lives, maxLives, sea = 'cap') {
  const rand = makeRng(mixSeed(seed, 500 + night));
  const count = (id) => owned.filter((o) => o === id).length;
  const pool = UPGRADES.filter((u) => count(u.id) < u.max && night >= (u.from ?? 0) && (u.seas?.includes(sea) ?? true) && !(u.heal && lives >= maxLives));
  const picks = rand.shuffle(pool).slice(0, 3);
  // Quand il ne reste qu'une ou deux lanternes, le secours est toujours proposé.
  if (lives <= 2 && !picks.some((u) => u.heal)) picks[2] = byId.lanterne;
  return picks;
}
