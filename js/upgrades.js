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
  ebb: 1, // durée de la mer basse
  clapper: 1, // vitesse à laquelle une cloche peut resonner
  sag: 1, // vitesse à laquelle les navires volants redescendent
  float: 1, // secondes tenues à la surface des nuages
  track: 1, // durée des sillons dans le sable
  mire: 1, // secondes tenues dans les sables mouvants
  silver: 1, // largeur du reflet, dans la Mer miroir
  mend: 1, // vitesse à laquelle une fêlure se recolle
  temper: 1, // secondes avant qu'une fêlure s'ouvre
  grease: 1, // durée d'un ressort, dans la Mer mécanique
  ratchet: 1, // secondes d'arrêt d'une roue, une fois la lumière partie
  perpetual: 0, // un ressort remonté à fond ne se détend plus
  kintsugi: 0, // les fêlures recollées guident les navires
  pace: 1, // allure des capitaines
  score: 1,
  mercy: 0, // naufrages pardonnés chaque nuit
  // Merveilles
  cross: 0, // deux faisceaux de plus, en croix
  burst: 0, // un monstre chassé éclate
  tug: 0, // un remorqueur sort du port
  guide: 0, // secondes pendant lesquelles un navire éclairé rentre ensuite seul
  lamps: 0, // les bouées éclairent autour d'elles
  echo: 0, // le pouvoir se répète
  insure: 0, // arrivées de suite qui rallument une lanterne
  thaw: 0, // la glace ne peut plus rien contre les navires
  cage: 0, // les méduses rechargent le pouvoir
  stars: 0, // secondes de route offertes à tous par une étoile repêchée
  carillon: 0, // toutes les cloches sonnent quand la mer se retire
  updraft: 0, // une arrivée au port regonfle tous les navires
  silk: 0, // suivre un sillon le ravive et fait filer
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
  { id: 'almanach', icon: 'tide', name: 'Almanach des marées', text: 'La mer basse dure presque deux fois moins longtemps.', max: 1, seas: ['ys'], apply: (m) => (m.ebb = 0.55) },
  { id: 'battant', icon: 'bell', name: 'Battants d’argent', text: 'Les cloches portent plus loin et sonnent deux fois plus souvent.', max: 1, seas: ['ys'], apply: (m) => (m.clapper = 2) },
  { id: 'bruleur', icon: 'bruleur', name: 'Brûleurs de cuivre', text: 'Dans le noir, les navires redescendent presque deux fois moins vite.', max: 1, seas: ['ciel'], apply: (m) => (m.sag = 0.55) },
  { id: 'lest', icon: 'lest', name: 'Sacs de lest', text: 'Un navire posé sur les nuages tient deux fois plus longtemps.', max: 1, seas: ['ciel'], apply: (m) => (m.float = 2) },
  { id: 'soc', icon: 'soc', name: 'Socs de bronze', text: 'Les sillons s’effacent deux fois moins vite.', max: 1, seas: ['sable'], apply: (m) => (m.track = 2) },
  { id: 'palmes', icon: 'palmes', name: 'Patins de palme', text: 'Les sables mouvants mettent deux fois plus de temps à avaler un navire.', max: 1, from: 2, seas: ['sable'], apply: (m) => (m.mire = 2) },
  { id: 'tain', icon: 'tain', name: 'Tain d’argent', text: 'Ton reflet éclaire plus large, autant que ta vraie lumière.', max: 1, seas: ['miroir'], apply: (m) => (m.silver = 1.2) },
  { id: 'laque', icon: 'laque', name: 'Laque de maître', text: 'Les fêlures mettent plus longtemps à s’ouvrir et se recollent deux fois plus vite.', max: 1, from: 2, seas: ['miroir'], apply: (m) => ([m.mend, m.temper] = [2, 1.4]) },
  { id: 'graisse', icon: 'graisse', name: 'Graisse d’horloger', text: 'Les ressorts mettent presque deux fois plus de temps à se détendre.', max: 1, seas: ['meca'], apply: (m) => (m.grease = 1.8) },
  { id: 'cliquet', icon: 'cliquet', name: 'Cliquets d’acier', text: 'Une roue que tu arrêtes reste immobile trois fois plus longtemps.', max: 1, from: 2, seas: ['meca'], apply: (m) => (m.ratchet = 3) },
  { id: 'prime', icon: 'coin', name: 'Prime d’armateur', text: 'Chaque navire rapporte 30 % de points en plus.', max: 3, apply: (m) => (m.score *= 1.3) },
  { id: 'lanterne', icon: 'lantern', name: 'Lanterne de secours', text: 'Tu retrouves une lanterne.', max: 99, heal: 1, apply: () => {} },
];

// Chaque amélioration a sa moitié. Les deux réunies, une merveille est proposée à l'aube, une seule fois.
export const WONDERS = [
  { id: 'saintjean', needs: ['lentille', 'meche'], icon: 'brasier', name: 'Feux de la Saint-Jean', text: 'Un monstre chassé éclate : il brûle ceux d’à côté et éclaire la mer.', apply: (m) => (m.burst = 1) },
  { id: 'rose', needs: ['miroir', 'roulement'], icon: 'rose', name: 'Rose des vents', text: 'Quatre faisceaux en croix balaient la mer.', apply: (m) => (m.cross = 1) },
  { id: 'vaillant', needs: ['pilote', 'canot'], icon: 'remorqueur', name: 'Le Vaillant', text: 'Un petit remorqueur va chercher tout seul les navires en danger.', apply: (m) => (m.tug = 1) },
  { id: 'berger', needs: ['vigie', 'voile'], icon: 'berger', name: 'Étoile du berger', text: 'Un navire que tu quittes du faisceau rentre seul pendant 4 secondes.', apply: (m) => (m.guide = 4) },
  { id: 'chapelet', needs: ['bouee', 'carte'], icon: 'chapelet', name: 'Chapelet de phares', text: 'Chaque bouée devient un petit phare : elle guide les navires et brûle les monstres.', apply: (m) => (m.lamps = 1) },
  { id: 'echo', needs: ['corne', 'huile'], icon: 'echo', name: 'L’écho', text: 'Ton pouvoir se répète tout seul une seconde fois, sans rien coûter.', apply: (m) => (m.echo = 1) },
  { id: 'caisse', needs: ['coque', 'prime'], icon: 'caisse', name: 'Caisse des marins', text: 'Toutes les dix arrivées de suite, une lanterne se rallume.', apply: (m) => (m.insure = 10) },
  { id: 'courant', needs: ['sel', 'poele'], seas: ['glace'], icon: 'courant', name: 'Courant chaud', text: 'Les icebergs se brisent sur les coques, et plus rien ne gèle un navire.', apply: (m) => (m.thaw = 1) },
  { id: 'cage', needs: ['ancre', 'fusible'], seas: ['feu'], icon: 'cage', name: 'Cage à foudre', text: 'Une décharge de méduse recharge ton pouvoir, et les tourbillons ne prennent plus personne.', apply: (m) => ([m.cage, m.anchor] = [1, 0]) },
  { id: 'constellation', needs: ['filet', 'boussole'], seas: ['bout'], icon: 'constellation', name: 'Constellation', text: 'Une étoile repêchée ramène tous les navires vers le port pendant 6 secondes.', apply: (m) => (m.stars = 6) },
  { id: 'carillon', needs: ['almanach', 'battant'], seas: ['ys'], icon: 'carillon', name: 'Carillon d’Ys', text: 'Quand la mer se retire, toutes les cloches sonnent et mettent chaque navire sur la route du port.', apply: (m) => (m.carillon = 1) },
  { id: 'braise', needs: ['bruleur', 'lest'], seas: ['ciel'], icon: 'braise', name: 'Ciel de braise', text: 'Chaque arrivée au port regonfle d’un coup tous les autres navires.', apply: (m) => (m.updraft = 1) },
  { id: 'soie', needs: ['soc', 'palmes'], seas: ['sable'], icon: 'soie', name: 'Route de la soie', text: 'Un navire qui suit un sillon file plus vite, et le ravive pour les suivants.', apply: (m) => (m.silk = 1) },
  { id: 'kintsugi', needs: ['tain', 'laque'], seas: ['miroir'], icon: 'kintsugi', name: 'Kintsugi', text: 'Une fêlure recollée devient une route d’or : le navire qui la croise file droit au port.', apply: (m) => (m.kintsugi = 1) },
  { id: 'perpetuel', needs: ['graisse', 'cliquet'], seas: ['meca'], icon: 'perpetuel', name: 'Mouvement perpétuel', text: 'Un navire remonté à fond ne ralentit plus jamais.', apply: (m) => (m.perpetual = 1) },
].map((w) => ({ ...w, max: 1, wonder: true }));

export const byId = Object.fromEntries([...UPGRADES, ...WONDERS].map((u) => [u.id, u]));
// L'amélioration qui complète celle-ci, et la merveille qu'elles ouvrent.
export const wonderOf = (id) => WONDERS.find((w) => w.needs.includes(id));
export const partnerOf = (id) => byId[wonderOf(id)?.needs.find((o) => o !== id)];
export const wonderReady = (owned, sea = 'cap') => WONDERS.filter((w) => w.needs.every((id) => owned.includes(id)) && !owned.includes(w.id) && (w.seas?.includes(sea) ?? true));

export function modsFrom(owned, keeper) {
  const mods = { ...BASE_MODS };
  keeper?.mods?.(mods);
  for (const id of owned) byId[id]?.apply(mods);
  return mods;
}

// Les améliorations qu'on peut encore recevoir, sans compter le secours. À deux, le second faisceau est déjà là.
export function available(owned, night, sea = 'cap', duo = false) {
  const count = (id) => owned.filter((o) => o === id).length;
  return UPGRADES.filter((u) => !u.heal && count(u.id) < u.max && night >= (u.from ?? 0) && (u.seas?.includes(sea) ?? true) && !(duo && u.id === 'miroir'));
}

// Trois propositions différentes (ou `count`), tirées au hasard parmi celles encore disponibles. `not` : cartes refusées contre un jeton.
export function offer(seed, night, owned, lives, maxLives, sea = 'cap', duo = false, not = [], count = 3) {
  const rand = makeRng(mixSeed(seed, 500 + night));
  const pool = available(owned, night, sea, duo).concat(lives < maxLives ? byId.lanterne : []);
  const fresh = pool.filter((u) => !not.includes(u.id));
  const picks = rand.shuffle(fresh.length < count ? pool : fresh).slice(0, count);
  // Quand il ne reste qu'une ou deux lanternes, le secours est toujours proposé.
  if (lives <= 2 && !picks.some((u) => u.heal)) picks[count - 1] = byId.lanterne;
  // Une merveille prête prend la place de la première carte qui n'est pas un secours.
  const [ready] = rand.shuffle(wonderReady(owned, sea));
  if (ready) picks[picks.findIndex((u) => !u.heal)] = ready;
  return picks;
}
