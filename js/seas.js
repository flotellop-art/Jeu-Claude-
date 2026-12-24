// Les mers : leurs sept nuits, leur météo et leur maître.
export const LAST_NIGHT = 7;

export const SEAS = {
  cap: {
    name: 'Le Cap', level: 'Pour commencer', salt: 0, boss: 'leviathan', bossWeather: 'orage',
    text: 'Des récifs noirs, une nuit noire, et quelque chose qui nage dessous.', to: 'le Cap',
    victory: 'Le Léviathan est vaincu et la côte est sûre.',
    weather: ['brume', 'orage', 'courant', 'rousse', 'maree', 'pleine'],
    nights: [
      { ships: 6, gap: 8.5, cap: 2, reefs: 6, types: { barque: 1 }, foes: {} },
      { ships: 8, gap: 7.2, cap: 3, reefs: 7, types: { barque: 3, voilier: 1 }, foes: { ombre: 2 } },
      { ships: 9, gap: 6.6, cap: 3, reefs: 8, types: { barque: 3, voilier: 2, cargo: 1 }, foes: { ombre: 2, feu: 2 } },
      { ships: 11, gap: 5.9, cap: 4, reefs: 9, types: { barque: 3, voilier: 2, cargo: 2 }, foes: { ombre: 4, feu: 1, kraken: 1 } },
      { ships: 12, gap: 5.4, cap: 4, reefs: 9, types: { barque: 3, voilier: 2, cargo: 2, paquebot: 1 }, foes: { ombre: 4, kraken: 2, phalene: 6 } },
      { ships: 13, gap: 5.3, cap: 4, reefs: 10, types: { barque: 3, voilier: 3, cargo: 2, paquebot: 1 }, foes: { ombre: 4, feu: 2, kraken: 1, fantome: 2 } },
      { ships: 99, gap: 7.2, cap: 3, reefs: 11, types: { barque: 3, voilier: 2, cargo: 1 }, foes: {}, boss: true },
    ],
    // Veille sans fin : monstre de chaque nuit, puis ceux que le hasard ajoute.
    always: 'ombre', extra: ['feu', 'kraken', 'phalene', 'fantome'],
    endless: { reefs: 9, types: { barque: 3, voilier: 3, cargo: 2, paquebot: 1 } },
  },
  glace: {
    name: 'La Banquise', level: 'Plus difficile', salt: 0x51ce, boss: 'baleine', bossWeather: 'blizzard',
    text: 'Les icebergs dérivent, le givre guette. Ici, la lumière fait fondre la glace.', to: 'la Banquise',
    victory: 'La Baleine blanche a regagné les grands fonds, et la glace s’ouvre.',
    weather: ['blizzard', 'debacle', 'aurore', 'courant', 'redoux', 'rousse'],
    nights: [
      { ships: 7, gap: 8, cap: 2, reefs: 4, ice: 2, types: { barque: 3, voilier: 1 }, foes: {} },
      { ships: 8, gap: 7.2, cap: 3, reefs: 5, ice: 3, types: { barque: 3, voilier: 2 }, foes: { givre: 2 } },
      { ships: 10, gap: 6.3, cap: 3, reefs: 6, ice: 3, types: { barque: 3, voilier: 2, briseglace: 1 }, foes: { givre: 2, narval: 2 } },
      { ships: 11, gap: 5.7, cap: 4, reefs: 7, ice: 4, types: { barque: 3, voilier: 2, briseglace: 2 }, foes: { givre: 3, narval: 2, ombre: 1 } },
      { ships: 12, gap: 5.4, cap: 4, reefs: 7, ice: 4, types: { barque: 3, voilier: 2, briseglace: 2, paquebot: 1 }, foes: { givre: 3, narval: 3, kraken: 1 } },
      { ships: 13, gap: 5.1, cap: 4, reefs: 7, ice: 5, types: { barque: 3, voilier: 3, briseglace: 2, paquebot: 1 }, foes: { givre: 4, narval: 3, fantome: 2 } },
      { ships: 99, gap: 6.8, cap: 3, reefs: 4, ice: 6, types: { barque: 3, voilier: 2, briseglace: 1 }, foes: {}, boss: true },
    ],
    always: 'givre', extra: ['narval', 'ombre', 'kraken', 'fantome'],
    endless: { reefs: 6, ice: 4, types: { barque: 3, voilier: 3, briseglace: 2, paquebot: 1 } },
  },
  feu: {
    name: 'L’Archipel de feu', level: 'Pour les gardiens aguerris', salt: 0xf14e, boss: 'tortue', bossWeather: 'eruption',
    text: 'Pirates, tourbillons et pluie de lave au pied du volcan.', to: 'l’Archipel de feu',
    victory: 'La Tortue-volcan s’est rendormie, et l’archipel avec elle.',
    weather: ['cendres', 'eruption', 'mousson', 'alizes', 'braise', 'nacre'],
    nights: [
      { ships: 7, gap: 7.8, cap: 2, reefs: 5, pools: 1, types: { pirogue: 3, voilier: 1 }, foes: {} },
      { ships: 9, gap: 7, cap: 3, reefs: 6, pools: 1, types: { pirogue: 3, voilier: 2 }, foes: { pirate: 2 } },
      { ships: 10, gap: 6.4, cap: 3, reefs: 6, pools: 1, bombs: 9, types: { pirogue: 3, voilier: 2, jonque: 1 }, foes: { pirate: 2, meduse: 2 } },
      { ships: 11, gap: 6, cap: 4, reefs: 6, pools: 1, bombs: 9, types: { pirogue: 3, voilier: 2, jonque: 2 }, foes: { pirate: 3, meduse: 3 } },
      { ships: 12, gap: 6, cap: 4, reefs: 7, pools: 1, bombs: 9, types: { pirogue: 3, voilier: 2, jonque: 2, paquebot: 1 }, foes: { pirate: 3, meduse: 3, phalene: 5 } },
      { ships: 13, gap: 6, cap: 4, reefs: 6, pools: 2, bombs: 9, types: { pirogue: 3, voilier: 3, jonque: 2, paquebot: 1 }, foes: { pirate: 4, meduse: 3, fantome: 2 } },
      { ships: 99, gap: 8.6, cap: 2, reefs: 6, pools: 1, types: { pirogue: 3, voilier: 2, jonque: 1 }, foes: {}, boss: true },
    ],
    always: 'pirate', extra: ['meduse', 'phalene', 'feu', 'fantome'],
    endless: { reefs: 7, pools: 2, bombs: 8, types: { pirogue: 3, voilier: 3, jonque: 2, paquebot: 1 } },
  },
  ys: {
    name: 'La baie d’Ys', level: 'La ville sous la mer', salt: 0x1501, boss: 'ermitage', bossWeather: 'glas',
    // Une seule victoire, dans n'importe laquelle de ces mers, suffit à l'ouvrir.
    after: ['cap', 'glace', 'feu'], needs: 1, tide: true,
    text: 'Une ville dort sous la mer. Quand la marée se retire, ses toits percent l’eau.', to: 'la baie d’Ys',
    victory: 'L’Ermite a reposé la cathédrale sur le sable. À marée basse, ses cloches sonnent encore.',
    weather: ['bruine', 'vives', 'etale', 'courant', 'rousse', 'luisante'],
    nights: [
      { ships: 7, gap: 7.8, cap: 2, reefs: 3, roofs: 5, types: { barque: 3, thonier: 1 }, foes: {} },
      { ships: 9, gap: 7, cap: 3, reefs: 3, roofs: 6, bells: 1, types: { barque: 3, thonier: 2 }, foes: { ermite: 2 } },
      { ships: 10, gap: 6.3, cap: 3, reefs: 3, roofs: 7, bells: 1, types: { barque: 3, thonier: 2, voilier: 1 }, foes: { ermite: 2, sirene: 2 } },
      { ships: 11, gap: 5.8, cap: 4, reefs: 3, roofs: 7, bells: 1, types: { barque: 3, thonier: 2, voilier: 1, cargo: 1 }, foes: { ermite: 3, sirene: 2, murene: 2 } },
      { ships: 12, gap: 5.5, cap: 4, reefs: 3, roofs: 8, bells: 2, types: { barque: 3, thonier: 3, cargo: 1, paquebot: 1 }, foes: { ermite: 3, sirene: 2, murene: 3 } },
      { ships: 13, gap: 5.2, cap: 4, reefs: 4, roofs: 8, bells: 2, types: { barque: 3, thonier: 3, voilier: 1, cargo: 1, paquebot: 1 }, foes: { ermite: 4, sirene: 3, murene: 3, fantome: 1 } },
      { ships: 99, gap: 7, cap: 3, reefs: 2, roofs: 6, bells: 1, types: { barque: 3, thonier: 2, cargo: 1 }, foes: {}, boss: true },
    ],
    always: 'ermite', extra: ['sirene', 'murene', 'ombre', 'fantome'],
    endless: { reefs: 3, roofs: 7, bells: 1, types: { barque: 3, thonier: 3, voilier: 1, cargo: 1, paquebot: 1 } },
  },
  bout: {
    name: 'Le Bout du monde', level: 'Pour finir l’histoire', salt: 0xb0d7, boss: 'tour', bossWeather: 'eclipse',
    // Elle s'ouvre quand ces mers sont gagnées, toutes les trois. Ici, ce sont des étoiles qui tombent, pas de la lave.
    after: ['cap', 'glace', 'feu'], stars: true,
    text: 'La mer s’arrête au bord des étoiles. Des navires perdus y cherchent un port.', to: 'le Bout du monde',
    first: 'Leurs fanaux sont verts : ici, ce ne sont pas des ennemis.',
    victory: 'La tour noire est tombée. Au bord du monde, trois cents feux verts virent de bord. Ils rentrent.',
    weather: ['voie', 'filante', 'eclipse', 'courant', 'silence', 'comete'],
    nights: [
      { ships: 9, gap: 7, cap: 3, reefs: 7, gates: 1, types: { barque: 3, voilier: 2 }, foes: {} },
      { ships: 11, gap: 6, cap: 4, reefs: 7, gates: 1, types: { barque: 3, voilier: 2 }, foes: { pie: 4 } },
      { ships: 12, gap: 5.5, cap: 4, reefs: 8, gates: 1, bombs: 7, types: { barque: 3, voilier: 2, cargo: 1 }, foes: { pie: 3, oubli: 3 } },
      { ships: 14, gap: 5.2, cap: 5, reefs: 8, gates: 1, bombs: 7, types: { barque: 3, voilier: 2, cargo: 2 }, foes: { pie: 4, oubli: 3, ombre: 3 } },
      { ships: 15, gap: 5.3, cap: 5, reefs: 7, gates: 2, bombs: 7, types: { barque: 3, voilier: 2, cargo: 2, paquebot: 1 }, foes: { pie: 4, oubli: 3, ombre: 2, kraken: 1 } },
      { ships: 16, gap: 5, cap: 5, reefs: 8, gates: 2, bombs: 6.5, types: { barque: 3, voilier: 3, cargo: 2, paquebot: 1 }, foes: { pie: 5, oubli: 3, kraken: 2, phalene: 5 } },
      { ships: 99, gap: 6, cap: 4, reefs: 5, types: { barque: 3, voilier: 2, cargo: 1 }, foes: {}, boss: true },
    ],
    always: 'pie', extra: ['oubli', 'ombre', 'kraken', 'phalene'],
    endless: { reefs: 8, gates: 1, bombs: 7.5, types: { barque: 3, voilier: 3, cargo: 2, paquebot: 1 } },
  },
  ciel: {
    name: 'La Mer de nuages', level: 'Plus haut que tout', salt: 0xc1e1, boss: 'nuee', bossWeather: 'colere',
    // Après la fin de l'histoire. Les navires y volent : la lumière les fait monter.
    after: ['bout'], air: true,
    text: 'Un phare au sommet d’une montagne. Ici, les navires volent, et ta lumière les porte.', to: 'la Mer de nuages',
    victory: 'Barbe-d’Orage a fondu en pluie fine. Au matin, il y avait un arc-en-ciel par-dessus chaque cheminée.',
    weather: ['coton', 'grandfroid', 'chauds', 'altitude', 'rousse', 'claire'],
    nights: [
      { ships: 8, gap: 7.4, cap: 3, reefs: 6, vents: 1, types: { ballon: 1 }, foes: {} },
      { ships: 10, gap: 6.4, cap: 3, reefs: 7, vents: 1, types: { ballon: 3, avion: 1 }, foes: { nimbe: 3 } },
      { ships: 11, gap: 5.7, cap: 4, reefs: 8, vents: 1, types: { ballon: 3, avion: 2, dirigeable: 1 }, foes: { nimbe: 2, tonnerre: 2 } },
      { ships: 13, gap: 4.8, cap: 5, reefs: 9, vents: 1, types: { ballon: 3, avion: 2, dirigeable: 2 }, foes: { nimbe: 4, tonnerre: 2 } },
      { ships: 14, gap: 4.4, cap: 6, reefs: 10, vents: 1, types: { ballon: 4, avion: 2, dirigeable: 2, palace: 1 }, foes: { nimbe: 5, tonnerre: 3, phalene: 5 } },
      { ships: 15, gap: 4.2, cap: 6, reefs: 11, vents: 2, types: { ballon: 4, avion: 3, dirigeable: 2, palace: 1 }, foes: { nimbe: 5, tonnerre: 3, fantome: 2 } },
      { ships: 99, gap: 5.4, cap: 4, reefs: 8, vents: 1, types: { ballon: 3, avion: 1, dirigeable: 1 }, foes: {}, boss: true },
    ],
    always: 'nimbe', extra: ['tonnerre', 'phalene', 'fantome'],
    endless: { reefs: 9, vents: 2, types: { ballon: 4, avion: 3, dirigeable: 2, palace: 1 } },
  },
  sable: {
    name: 'La Mer de sable', level: 'Là où l’eau est partie', salt: 0x5ab1e, boss: 'ver', bossWeather: 'khamsin',
    // La mer s'est retirée il y a mille ans. Les navires y roulent, et suivent les traces les uns des autres.
    after: ['ciel'], dry: true,
    text: 'La mer est partie il y a mille ans, le phare est resté. Les navires ont mis des roues.', to: 'la Mer de sable',
    victory: 'Mille-Anneaux a lâché la source qu’il serrait. Au matin, il y avait de l’eau au pied du phare.',
    weather: ['simoun', 'sirocco', 'rosee', 'fournaise', 'rousse', 'sel'],
    nights: [
      { ships: 9, gap: 5.6, cap: 4, reefs: 6, types: { felouque: 1 }, foes: {} },
      { ships: 11, gap: 5, cap: 4, reefs: 7, types: { felouque: 3, char: 1 }, foes: { scorpion: 3 } },
      { ships: 13, gap: 4.7, cap: 5, reefs: 8, mires: 1, types: { felouque: 3, char: 2, roulotte: 1 }, foes: { scorpion: 2, mirage: 3 } },
      { ships: 14, gap: 4.4, cap: 5, reefs: 8, mires: 2, types: { felouque: 3, char: 2, roulotte: 2 }, foes: { scorpion: 3, mirage: 2, djinn: 2 } },
      { ships: 15, gap: 4.2, cap: 6, reefs: 9, mires: 2, types: { felouque: 4, char: 2, roulotte: 2, serail: 1 }, foes: { scorpion: 3, mirage: 3, djinn: 2 } },
      { ships: 15, gap: 4.4, cap: 6, reefs: 8, mires: 2, types: { felouque: 4, char: 3, roulotte: 2, serail: 1 }, foes: { scorpion: 4, mirage: 3, djinn: 2, fantome: 2 } },
      { ships: 99, gap: 5.2, cap: 5, reefs: 6, mires: 1, types: { felouque: 3, char: 1, roulotte: 1 }, foes: {}, boss: true },
    ],
    always: 'scorpion', extra: ['mirage', 'djinn', 'phalene', 'fantome'],
    endless: { reefs: 8, mires: 2, types: { felouque: 4, char: 3, roulotte: 2, serail: 1 } },
  },
  miroir: {
    name: 'La Mer miroir', level: 'Là où tout est double', salt: 0x31204, boss: 'narcisse', bossWeather: 'cristal',
    // La huitième : elle n'est sur aucune carte. L'eau s'y est figée, et la lumière du phare y a un reflet que les navires suivent aussi.
    after: ['sable'], glass: true,
    text: 'Il n’y a que sept mers. Celle-ci est la huitième. L’eau s’y est arrêtée, et tout y est deux fois.', to: 'la Mer miroir',
    victory: 'Narcisse a levé la tête et s’est envolé. Derrière lui, une ride a couru sur l’eau. Puis une autre.',
    weather: ['buee', 'argent', 'mince', 'lunes', 'rousse', 'glisse'],
    // even : récifs posés en face d'un autre ; pairs : navires qui arrivent par deux ; cracks : secondes entre deux fêlures
    nights: [
      { ships: 8, gap: 6.6, cap: 2, reefs: 6, even: 1, pairs: 1, types: { gondole: 1 }, foes: {} },
      { ships: 10, gap: 5.8, cap: 3, reefs: 7, even: 0.8, pairs: 0.6, types: { gondole: 3, aviron: 1 }, foes: { double: 3 } },
      { ships: 12, gap: 5.4, cap: 4, reefs: 7, even: 0.6, pairs: 0.5, cracks: 13, types: { gondole: 3, aviron: 2, catamaran: 1 }, foes: { double: 2, gerris: 2 } },
      { ships: 13, gap: 5.1, cap: 4, reefs: 8, even: 0.5, pairs: 0.45, cracks: 12, types: { gondole: 3, aviron: 2, catamaran: 2 }, foes: { double: 3, gerris: 2, marteau: 2 } },
      { ships: 14, gap: 4.9, cap: 5, reefs: 8, even: 0.5, pairs: 0.45, cracks: 11, types: { gondole: 4, aviron: 2, catamaran: 2, opera: 1 }, foes: { double: 3, gerris: 3, marteau: 2 } },
      { ships: 15, gap: 5, cap: 5, reefs: 7, even: 0.4, pairs: 0.4, cracks: 10, types: { gondole: 4, aviron: 3, catamaran: 2, opera: 1 }, foes: { double: 4, gerris: 3, marteau: 2, fantome: 2 } },
      { ships: 99, gap: 5.8, cap: 4, reefs: 6, even: 0.7, pairs: 0.5, types: { gondole: 3, aviron: 1, catamaran: 1 }, foes: {}, boss: true },
    ],
    always: 'double', extra: ['gerris', 'marteau', 'phalene', 'fantome'],
    endless: { reefs: 8, even: 0.4, pairs: 0.4, cracks: 11, types: { gondole: 4, aviron: 3, catamaran: 2, opera: 1 } },
  },
  meca: {
    name: 'La Mer mécanique', level: 'Là où tout est à remonter', salt: 0x3eca9, boss: 'minuit', bossWeather: 'douze',
    // La neuvième : quelqu'un l'a fabriquée. De grandes roues tournent sous l'eau, et les navires sont des jouets à ressort.
    after: ['miroir'], gears: true,
    text: 'Quelqu’un a fabriqué une neuvième mer. Tout y tourne, tout y tictaque, et il faut tout remonter.', to: 'la Mer mécanique',
    victory: 'Minuit a sonné treize fois, puis s’est arrêtée. Pour la première fois, ici, il fait jour.',
    weather: ['tictac', 'rouille', 'heure', 'vapeur', 'laiton', 'emballe'],
    nights: [
      { ships: 8, gap: 6.4, cap: 3, reefs: 5, types: { ferblanc: 1 }, foes: {} },
      { ships: 10, gap: 5.6, cap: 3, reefs: 6, types: { ferblanc: 3, grenouille: 1 }, foes: { souris: 3 } },
      { ships: 12, gap: 5.2, cap: 4, reefs: 7, types: { ferblanc: 3, grenouille: 2, tortillard: 1 }, foes: { souris: 3, aimant: 1 } },
      { ships: 13, gap: 4.9, cap: 4, reefs: 7, types: { ferblanc: 3, grenouille: 2, tortillard: 2 }, foes: { souris: 3, aimant: 2, coucou: 2 } },
      { ships: 14, gap: 4.7, cap: 5, reefs: 8, types: { ferblanc: 4, grenouille: 2, tortillard: 2, boite: 1 }, foes: { souris: 4, aimant: 2, coucou: 2 } },
      { ships: 15, gap: 4.7, cap: 5, reefs: 8, types: { ferblanc: 4, grenouille: 3, tortillard: 2, boite: 1 }, foes: { souris: 4, aimant: 2, coucou: 3, fantome: 2 } },
      { ships: 99, gap: 5.8, cap: 4, reefs: 6, types: { ferblanc: 3, grenouille: 1, tortillard: 1 }, foes: {}, boss: true },
    ],
    always: 'souris', extra: ['aimant', 'coucou', 'phalene', 'fantome'],
    endless: { reefs: 8, types: { ferblanc: 4, grenouille: 3, tortillard: 2, boite: 1 } },
  },
};

export const SEA_IDS = Object.keys(SEAS);
// Les dangers propres à une nuit, en dehors des monstres.
export const hazards = (n, { stars, air, dry, glass, gears }) => [gears && 'rouage', gears && 'tension', air && 'altitude', dry && 'sillon', glass && 'reflet', n.mires && 'mire', n.cracks && 'felure', n.ice && 'iceberg', n.pools && 'tourbillon', n.gates && 'porte', n.roofs && 'toit', n.bells && 'cloche', n.vents && 'colonne', n.bombs && (stars ? 'etoile' : 'lave')].filter(Boolean);
export const FIRST_SEAS = SEA_IDS.filter((id) => !SEAS[id].after);
// Les cinq mers de l'histoire. Celles des nuages, du sable, du miroir et des rouages viennent après la fin.
export const TALE_SEAS = SEA_IDS.filter((id) => !SEAS[id].air && !SEAS[id].dry && !SEAS[id].glass && !SEAS[id].gears);
// Combien de maîtres il faut vaincre pour ouvrir une mer, et combien l'ont été.
export const needed = (id) => SEAS[id].needs ?? SEAS[id].after?.length ?? 0;
export const beaten = (id, seas) => (SEAS[id].after ?? []).filter((k) => seas[k].won).length;
// « Tout ouvrir », dans les réglages : mers, gardiens et modes, sans attendre. Rien n'est gagné pour autant.
export const gates = { open: false };
export const isOpen = (id, seas) => gates.open || beaten(id, seas) >= needed(id);

// Chaque météo change quelques règles :
//   spot, memory : portée du faisceau, mémoire des récifs     push : courant
//   storm : éclairs et rafales                                 pace : allure des navires
//   clear : récifs visibles sans lumière                       foes, score : monstres, points
//   reefs, ice : obstacles en plus                             melt, drift, bombs : glace et lave
//   tide, low : vitesse de la marée, durée de la mer basse      cold : vitesse à laquelle les ballons refroidissent
//   track : durée des sillons dans le sable                     haze : mirages en plus
//   gears, crans, rebours : allure des roues, à-coups, demi-tours     rust : vitesse à laquelle un ressort se détend
//   twin : largeur du reflet                                   cracks : temps entre deux fêlures
// et l'image : swell (houle), mist, rain, snow, ash, aurora, dust, full (la lune y est pleine, quel que soit le jour).
export const WEATHER = {
  calme: { name: 'Mer calme', text: 'Rien à signaler. Profites-en.' },
  brume: { name: 'Brume', text: 'Le faisceau porte moins large et les récifs s’effacent plus vite.', spot: 0.86, memory: 0.5, swell: 0.7, mist: 0.62 },
  orage: { name: 'Orage', text: 'Les éclairs montrent tout un instant, les rafales dévient les navires.', storm: true, swell: 1.7, rain: 0.5 },
  courant: { name: 'Fort courant', text: 'La mer pousse tous les navires du même côté.', push: 1.25, swell: 1.25 },
  rousse: { name: 'Lune rousse', text: 'Plus de monstres, mais les navires rapportent moitié plus.', full: true, foes: 1.5, score: 1.5 },
  maree: { name: 'Marée basse', text: 'Davantage de récifs affleurent.', reefs: 3 },
  pleine: { name: 'Pleine lune', text: 'Les récifs restent visibles, mais les navires filent plus vite.', full: true, clear: true, pace: 1.15 },
  blizzard: { name: 'Blizzard', text: 'La neige étouffe le faisceau et cache les récifs plus vite.', spot: 0.86, memory: 0.5, swell: 1.2, mist: 0.3, snow: 1 },
  debacle: { name: 'Débâcle', text: 'La banquise se rompt : plus d’icebergs, et plus rapides.', ice: 3, drift: 1.6, swell: 1.2 },
  aurore: { name: 'Aurore boréale', text: 'Le ciel éclaire les récifs, mais il réveille les monstres.', clear: true, foes: 1.3, score: 1.3, aurora: 1 },
  redoux: { name: 'Redoux', text: 'La glace fond deux fois plus vite, et des blocs se détachent.', melt: 2, ice: 2, swell: 0.8, mist: 0.25 },
  cendres: { name: 'Pluie de cendres', text: 'Le faisceau porte moins large et les récifs s’effacent plus vite.', spot: 0.86, memory: 0.5, swell: 0.8, mist: 0.3, ash: 1 },
  eruption: { name: 'Éruption', text: 'Le volcan gronde : les bombes de lave tombent bien plus souvent.', bombs: 0.6, ash: 0.5, swell: 1.2 },
  mousson: { name: 'Mousson', text: 'Les éclairs montrent tout un instant, les rafales dévient les navires.', storm: true, swell: 1.6, rain: 0.6 },
  alizes: { name: 'Alizés', text: 'Le vent pousse tous les navires du même côté.', push: 1.4, swell: 1.3 },
  braise: { name: 'Lune de braise', text: 'Plus de monstres, mais les navires rapportent moitié plus.', full: true, foes: 1.5, score: 1.5 },
  bruine: { name: 'Bruine', text: 'Le faisceau porte moins large et les récifs s’effacent plus vite.', spot: 0.86, memory: 0.5, swell: 0.8, mist: 0.45, rain: 0.25 },
  vives: { name: 'Vives-eaux', text: 'La marée monte et descend presque deux fois plus vite.', tide: 1.7, swell: 1.3 },
  etale: { name: 'Grande basse mer', text: 'La mer reste basse bien plus longtemps, mais les navires rapportent moitié plus.', low: 1.6, score: 1.5, swell: 0.6 },
  luisante: { name: 'Mer luisante', text: 'Récifs et toits luisent dans l’eau, mais les navires filent plus vite.', clear: true, pace: 1.15, swell: 0.7 },
  glas: { name: 'Nuit du glas', text: 'Des éclairs montrent tout un instant, des rafales dévient les navires.', storm: true, swell: 1.4, rain: 0.35 },
  voie: { name: 'Voie lactée', text: 'Les étoiles éclairent les récifs, mais les navires filent plus vite.', clear: true, pace: 1.15, swell: 0.7 },
  filante: { name: 'Pluie d’étoiles', text: 'Elles tombent bien plus souvent. Gare dessous, puis repêche-les.', bombs: 0.55, swell: 0.8 },
  eclipse: { name: 'Éclipse', text: 'Le faisceau porte moins large, mais les navires rapportent moitié plus.', spot: 0.86, score: 1.5, swell: 0.6 },
  silence: { name: 'Grand silence', text: 'Plus de monstres, mais les navires rapportent moitié plus.', foes: 1.5, score: 1.5, swell: 0.35, mist: 0.25 },
  coton: { name: 'Mer de coton', text: 'Le faisceau porte moins large et les pics s’effacent plus vite.', spot: 0.86, memory: 0.5, swell: 0.7, mist: 0.6 },
  grandfroid: { name: 'Grand froid', text: 'Loin de la lumière, les navires redescendent bien plus vite.', cold: 1.5, snow: 0.45, swell: 0.7 },
  chauds: { name: 'Vents chauds', text: 'Les navires restent en l’air plus longtemps, mais les monstres sortent en nombre.', cold: 0.65, foes: 1.5, score: 1.3, swell: 1.1 },
  altitude: { name: 'Vent d’altitude', text: 'Il pousse tous les navires du même côté.', push: 1.4, swell: 1.4 },
  claire: { name: 'Nuit claire', text: 'Les pics restent visibles, mais les navires filent plus vite.', full: true, clear: true, pace: 1.15, swell: 0.6 },
  colere: { name: 'Grand orage', text: 'Des éclairs montrent tout un instant, des rafales dévient les navires.', storm: true, swell: 1.5, rain: 0.35 },
  simoun: { name: 'Simoun', text: 'Le sable vole : le faisceau porte moins large et les sillons s’effacent deux fois plus vite.', spot: 0.88, memory: 0.6, track: 0.5, swell: 0.5, mist: 0.45, dust: 1 },
  sirocco: { name: 'Sirocco', text: 'Il pousse tous les navires du même côté.', push: 1.3, track: 0.8, swell: 0.4, dust: 0.45 },
  rosee: { name: 'Nuit de rosée', text: 'Le sable est humide : les sillons tiennent deux fois plus longtemps, mais les navires filent plus vite.', track: 2, pace: 1.15, swell: 0.4, mist: 0.12 },
  fournaise: { name: 'Fournaise', text: 'L’air tremble encore : plus de mirages, mais les navires rapportent un tiers de plus.', haze: 3, score: 1.35, swell: 0.4 },
  sel: { name: 'Lune de sel', text: 'Les rochers restent visibles, mais les navires filent plus vite.', full: true, clear: true, pace: 1.15, swell: 0.4 },
  khamsin: { name: 'Khamsin', text: 'Des éclairs secs montrent tout un instant, des rafales dévient les navires.', storm: true, track: 0.8, swell: 0.6, dust: 0.6 },
  buee: { name: 'Buée', text: 'Quelqu’un a soufflé sur le miroir : la lumière porte moins large et les récifs s’effacent plus vite.', spot: 0.88, memory: 0.5, swell: 0.12, mist: 0.55 },
  argent: { name: 'Nuit d’argent', text: 'Ton reflet éclaire plus large, mais les monstres sortent en nombre.', twin: 1.25, foes: 1.35, score: 1.3, swell: 0.1 },
  mince: { name: 'Verre mince', text: 'Les fêlures viennent bien plus souvent. Chacune rapporte, si tu la recolles à temps.', cracks: 0.6, swell: 0.08 },
  lunes: { name: 'Deux lunes', text: 'L’une est en haut, l’autre en bas : les récifs restent visibles, mais les navires filent plus vite.', full: true, clear: true, pace: 1.15, swell: 0.08 },
  glisse: { name: 'Vent de glisse', text: 'Il pousse tous les navires du même côté.', push: 1.3, swell: 0.16 },
  cristal: { name: 'Orage de cristal', text: 'Des éclairs montrent tout un instant, des rafales dévient les navires.', storm: true, swell: 0.16 },
  tictac: { name: 'Tic-tac', text: 'Les roues avancent cran par cran : tout s’arrête, puis tout saute.', crans: true, swell: 0.3 },
  rouille: { name: 'Nuit de rouille', text: 'Les roues peinent, mais les ressorts se détendent bien plus vite.', gears: 0.7, rust: 1.45, swell: 0.35, mist: 0.15 },
  heure: { name: 'Changement d’heure', text: 'Toutes les onze secondes, les roues repartent dans l’autre sens.', rebours: true, swell: 0.3 },
  vapeur: { name: 'Vapeur', text: 'La machine souffle : la lumière porte moins large et les pignons s’effacent plus vite.', spot: 0.88, memory: 0.5, swell: 0.4, mist: 0.6 },
  emballe: { name: 'La machine s’emballe', text: 'Les roues tournent moitié plus vite, mais les navires rapportent un tiers de plus.', gears: 1.5, score: 1.35, swell: 0.4 },
  laiton: { name: 'Lune de laiton', text: 'Les pignons restent visibles, mais les navires filent plus vite.', full: true, clear: true, pace: 1.15, swell: 0.3 },
  douze: { name: 'Les douze coups', text: 'Des éclairs montrent tout un instant, des rafales dévient les navires.', storm: true, swell: 0.45 },
  // Les grandes nuits (specials.js) : la cinquième de chaque partie, puis une sur cinq.
  plancton: { name: 'La mer de plancton', text: 'Promène la lumière sans hâte : l’eau garde sa trace, et les navires la suivent.', swell: 0.6 },
  lampions: { name: 'La fête des lampions', text: 'Allume-les au passage. Chacun montre le port aux navires, le temps d’une bougie.', swell: 0.5 },
  souveraine: { name: 'La Souveraine', text: 'Le plus grand paquebot du monde passe cette nuit. S’il rentre, l’aube te donne deux cartes.', swell: 0.8 },
  baleines: { name: 'Le passage des baleines', text: 'Éclaire-les : elles sautent, et leur vague pousse les navires vers le port.', swell: 0.9 },
  encre: { name: 'Nuit d’encre', text: 'Les fanaux sont éteints. Un navire ne se voit que le temps d’un coup de corne, mais il rapporte moitié plus.', score: 1.5, swell: 0.7 },
  floraison: { name: 'Le désert en fleurs', text: 'Il a plu ! Le sable fleurit sous ta lumière. Dans les fleurs, les sillons ne s’effacent plus.', swell: 0.4 },
  manege: { name: 'Le grand manège', text: 'Six chevaux de bois dorment sur les roues. Éclaire-les : au galop, ils remontent les navires et les mènent au port.', swell: 0.3 },
  bal: { name: 'Le grand bal', text: 'Des danseurs se cherchent. Éclaire l’un, et l’autre de ton reflet : leur valse mène les navires au port.', swell: 0.08 },
  cerfs: { name: 'Les cerfs-volants', text: 'Éclaire-les : chacun attrape un navire et le tire jusqu’au port.', swell: 0.8 },
  convoi: { name: 'Le grand convoi', text: 'Chaque navire suit le fanal du précédent. Mène le premier, et pense aux derniers.', swell: 0.8 },
  comete: { name: 'Nuit de comète', text: 'Des éclats montrent tout un instant, des rafales dévient les navires.', storm: true, swell: 1.3 },
  nacre: { name: 'Mer de nacre', text: 'Les récifs luisent dans l’eau, mais les navires filent plus vite.', clear: true, pace: 1.15 },
};
