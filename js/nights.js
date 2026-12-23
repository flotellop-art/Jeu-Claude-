// Le contenu de chaque nuit : navires, monstres, récifs et météo.
import { makeRng, mixSeed } from './rng.js';
import { SEAS, WEATHER, LAST_NIGHT } from './seas.js';
import { SPECIALS, specialFor } from './specials.js';
import { turnFor } from './turns.js';

export const SHIPS = {
  barque: { name: 'Barque', speed: 5.0, turn: 1.6, r: 1.8, points: 100, hull: 0 },
  voilier: { name: 'Voilier', speed: 6.8, turn: 1.9, r: 2.0, points: 150, hull: 0 },
  cargo: { name: 'Cargo', speed: 4.0, turn: 0.95, r: 2.9, points: 250, hull: 1 },
  paquebot: { name: 'Paquebot', speed: 5.6, turn: 0.85, r: 3.3, points: 400, hull: 0 },
  // La Banquise : il casse les icebergs sans dommage.
  briseglace: { name: 'Brise-glace', speed: 4.2, turn: 1.0, r: 2.8, points: 250, hull: 0, breaker: true },
  // L'Archipel de feu
  pirogue: { name: 'Pirogue', speed: 5.8, turn: 2.1, r: 1.7, points: 120, hull: 0 },
  jonque: { name: 'Jonque', speed: 4.3, turn: 1.1, r: 2.7, points: 250, hull: 1 },
  // La baie d'Ys
  thonier: { name: 'Thonier', speed: 5.7, turn: 1.45, r: 2.3, points: 170, hull: 0 },
  // La Mer de nuages : `air` dit comment ils montent et redescendent.
  ballon: { name: 'Ballon', speed: 4.9, turn: 1.7, r: 1.9, points: 120, hull: 0, air: {} },
  avion: { name: 'Aéroplane', speed: 7.6, turn: 1.6, r: 2.0, points: 180, hull: 0, air: { glide: true } },
  dirigeable: { name: 'Dirigeable', speed: 4.4, turn: 0.95, r: 2.9, points: 260, hull: 1, air: { sag: 0.085, rise: 0.6 } },
  palace: { name: 'Palace volant', speed: 5.3, turn: 0.85, r: 3.3, points: 420, hull: 0, air: { sag: 0.1, rise: 0.6 } },
  // La Mer de sable
  felouque: { name: 'Felouque', speed: 5.2, turn: 1.6, r: 1.9, points: 120, hull: 0 },
  char: { name: 'Char à voile', speed: 7.4, turn: 1.9, r: 1.8, points: 180, hull: 0 },
  roulotte: { name: 'Roulotte', speed: 4.2, turn: 1.0, r: 2.8, points: 260, hull: 1 },
  serail: { name: 'Caravansérail', speed: 5.2, turn: 0.85, r: 3.3, points: 420, hull: 0 },
  // La Mer miroir
  gondole: { name: 'Gondole', speed: 5.2, turn: 1.6, r: 1.9, points: 120, hull: 0 },
  aviron: { name: 'Huit barré', speed: 7.4, turn: 1.5, r: 1.9, points: 180, hull: 0 },
  catamaran: { name: 'Catamaran', speed: 5.0, turn: 1.3, r: 2.7, points: 260, hull: 1 },
  opera: { name: 'Opéra flottant', speed: 5.0, turn: 0.85, r: 3.3, points: 420, hull: 0 },
  // La Mer mécanique : des jouets, qu'un ressort fait avancer.
  ferblanc: { name: 'Bateau de fer-blanc', speed: 5.4, turn: 1.7, r: 1.9, points: 120, hull: 0 },
  grenouille: { name: 'Grenouille à ressort', speed: 7.4, turn: 2.0, r: 1.8, points: 180, hull: 0, hops: true },
  tortillard: { name: 'Tortillard', speed: 4.6, turn: 1.2, r: 2.7, points: 260, hull: 1 },
  boite: { name: 'Boîte à musique', speed: 5.1, turn: 0.9, r: 3.2, points: 420, hull: 0 },
  // Une grande nuit
  souveraine: { name: 'La Souveraine', speed: 4.7, turn: 0.75, r: 4.6, points: 1500, hull: 2 },
  // Le dernier soir de l'histoire
  corbin: { name: 'Le trois-mâts de Corbin', speed: 5.5, turn: 1.0, r: 3.2, points: 0, hull: 99 },
  canot: { name: 'Canot', speed: 5.4, turn: 2.6, r: 1.2, points: 0, hull: 99 },
  fantome: { name: 'Vaisseau fantôme', speed: 3.5, turn: 1.1, r: 2.2, points: 200, hull: 0 },
};

// La météo est tirée au hasard, sans jamais répéter celle de la veille.
export function weatherFor(seed, night, sea = 'cap') {
  const { weather, bossWeather, salt } = SEAS[sea];
  if (night <= 2) return 'calme';
  if (night === LAST_NIGHT) return bossWeather;
  const special = specialFor(seed, night, salt, sea);
  if (special) return special;
  const rand = makeRng(mixSeed(seed ^ salt, 900));
  let today = 'calme';
  for (let n = 3; n <= night; n++) {
    const before = n - 1 === LAST_NIGHT ? bossWeather : today;
    // La nuit 6 ne prend pas la météo du dernier combat.
    today = rand.pick(weather.filter((w) => w !== before && !(n === LAST_NIGHT - 1 && w === bossWeather)));
  }
  return today;
}

// Le maître revient toutes les cinq nuits de la veille sans fin.
export const isBossNight = (night) => night === LAST_NIGHT || (night > LAST_NIGHT && (night - LAST_NIGHT) % 5 === 0);

// À deux, la mer se remplit : navires, cadence, navires en même temps, monstres, vie du maître.
export const DUO = { ships: 1.4, gap: 0.7, cap: 2, foes: 1.5, boss: 1.2 };

// `twist` : ce qu'un marché conclu à l'aube change à la nuit. La Tournée y impose aussi sa météo.
export function nightPlan(seed, night, sea = 'cap', twist = null, duo = false) {
  const { nights, salt, always, extra, endless, boss, stars = false, tide = false, air = false, dry = false, glass = false, gears = false } = SEAS[sea];
  const weather = twist?.calm ? 'calme' : twist?.weather ?? weatherFor(seed, night, sea);
  const sky = WEATHER[weather];
  let plan;
  if (night <= LAST_NIGHT) {
    plan = structuredClone(nights[night - 1]);
  } else {
    // Veille sans fin : chaque nuit ajoute un peu de tout.
    const k = night - LAST_NIGHT;
    const rand = makeRng(mixSeed(seed ^ salt, 300 + night));
    plan = {
      ships: Math.min(12 + k, 22),
      gap: Math.max(5.4 - k * 0.16, 3.4),
      cap: Math.min(5 + Math.floor(k / 3), 8),
      ...structuredClone(endless),
      reefs: Math.min(endless.reefs + Math.floor(k / 2), endless.reefs + 4),
      foes: { [always]: 3 + Math.floor(k / 2) },
    };
    plan.types[air ? 'palace' : dry ? 'serail' : glass ? 'opera' : gears ? 'boite' : 'paquebot'] += k * 0.15;
    if (plan.ice) plan.ice = Math.min(plan.ice + Math.floor(k / 3), 7);
    if (plan.bombs) plan.bombs = Math.max(plan.bombs - k * 0.3, 4.5);
    if (plan.cracks) plan.cracks = Math.max(plan.cracks - k * 0.4, 6.5);
    for (const foe of rand.shuffle(extra).slice(0, 2 + (k > 3 ? 1 : 0))) {
      plan.foes[foe] = foe === 'phalene' ? 4 + k : 1 + Math.ceil(k / 3);
    }
    plan.boss = isBossNight(night);
    if (plan.boss) plan.ships = 99;
  }
  const special = SPECIALS[weather] ? weather : null;
  SPECIALS[special]?.plan?.(plan);
  plan.reefs = Math.max(0, plan.reefs + (sky.reefs ?? 0) + (twist?.reefs ?? 0));
  if (!plan.boss) plan.ships = Math.max(4, plan.ships + (twist?.ships ?? 0));
  if (duo) {
    if (!plan.boss) plan.ships = Math.round(plan.ships * DUO.ships);
    plan.gap *= DUO.gap;
    plan.cap += DUO.cap;
  }
  if (sky.ice) plan.ice = (plan.ice ?? 0) + sky.ice;
  if (sky.bombs && plan.bombs) plan.bombs *= sky.bombs;
  if (sky.cracks && plan.cracks) plan.cracks *= sky.cracks;
  if (sky.haze) plan.foes.mirage = (plan.foes.mirage ?? 0) + sky.haze;
  const more = (sky.foes ?? 1) * (twist?.foes ?? 1) * (duo ? DUO.foes : 1);
  if (more > 1) for (const foe in plan.foes) plan.foes[foe] = Math.ceil(plan.foes[foe] * more);
  if (twist?.wake) {
    const beast = air ? 'nimbe' : dry ? 'djinn' : glass ? 'marteau' : gears ? 'aimant' : 'kraken';
    plan.foes[beast] = (plan.foes[beast] ?? 0) + twist.wake;
  }
  // Le maître de la mer lance ses propres bombes.
  if (plan.boss) [plan.boss, plan.bombs] = [boss, 0];
  // Un temps imposé ne tourne pas, une grande nuit et un combat non plus.
  const turn = special || plan.boss || twist?.calm || twist?.weather ? null : turnFor(seed ^ salt, night, sea, weather, weatherFor(seed, night + 1, sea));
  return { sea, night, weather, special, sky, turn, salt, stars, tide, air, dry, glass, gears, ice: 0, pools: 0, gates: 0, bombs: 0, roofs: 0, bells: 0, vents: 0, mires: 0, cracks: 0, pairs: 0, even: 0, ...plan };
}
