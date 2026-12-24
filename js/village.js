// Le village : chaque navire ramené au port fait grandir l'île de sa mer.
// Rien ici ne touche aux règles, tout est pour l'œil.
import { Builder, TAU, shade } from './models.js';
import * as O from './oasis.js';
import * as P from './pavilions.js';
import * as J from './toys.js';
import { makeRng } from './rng.js';

const CREAM = '#f3ead6';
const WARM = '#ffd58a';
const WOOD = '#8a6242';
const DARK = '#4a3a34';
const SNOW = '#f4fafc';

// Navires à sauver dans une mer pour chacune de ses constructions.
export const GOALS = [8, 25, 55, 100, 160, 240];
export const builtFor = (saved) => GOALS.filter((g) => saved >= g).length;

// Emplacements sur le plateau, autour du phare.
const FRONT = [6.3, 2.0];
const SIDE = [6.1, -2.6];
const BACK = [2.9, -6.2];
const NORTH = [-1.9, -6.3];
const WEST = [-5.9, -3.2];
const YARD = [0, 6.1];
const PORT = [0, 13.6];

export const VILLAGE = {
  cap: [
    { name: 'Le potager', text: 'Des choux, trois citrouilles et un épouvantail qui a peur des mouettes.', at: FRONT, draw: garden },
    { name: 'Les barques', text: 'Les pêcheurs sont revenus. Ils disent que la mer est plus douce, par ici.', at: PORT, draw: racks, moving: boats },
    { name: 'Le moulin', text: 'Il moud la farine le jour et compte les vents la nuit.', at: BACK, draw: mill, moving: sails },
    { name: 'L’auberge', text: 'Soupe à toute heure. On paie avec une histoire.', at: SIDE, draw: inn, smoke: [1.1, 6.6, -0.5] },
    { name: 'La chapelle', text: 'Sa cloche sonne une fois pour chaque navire qui rentre.', at: WEST, draw: chapel },
    { name: 'Le manège', text: 'Mathurin a eu son tour gratuit, pour toujours.', at: NORTH, draw: null, moving: carousel },
  ],
  glace: [
    { name: 'L’igloo', text: 'Il fait bon dedans. Il faut juste entrer à quatre pattes.', at: FRONT, draw: igloo },
    { name: 'Le feu des veilleurs', text: 'Quelqu’un remet toujours une bûche. Personne ne sait qui.', at: YARD, draw: campfire, fire: [0, 0.9, 0] },
    { name: 'Le bain de vapeur', text: 'Dix minutes au chaud, puis un saut dans la mer. Les courageux recommencent.', at: BACK, draw: steamBath, smoke: [0, 3.6, 0] },
    { name: 'La serre', text: 'Des oranges, au milieu des glaces. Elles ont le goût du soleil.', at: SIDE, draw: greenhouse },
    { name: 'L’église de bois', text: 'Bâtie sans un clou, avec les mâts des navires rentrés.', at: WEST, draw: staveChurch },
    { name: 'L’orgue de glace', text: 'Le vent y joue. Au large, les baleines répondent.', at: NORTH, draw: iceOrgan },
  ],
  feu: [
    { name: 'Le hamac', text: 'La sieste est prise très au sérieux dans l’archipel.', at: FRONT, draw: hammock },
    { name: 'Les torches du port', text: 'Huit flammes pour les pirogues qui rentrent tard.', at: PORT, draw: torches, fires: true },
    { name: 'Les bains chauds', text: 'Le volcan chauffe l’eau. C’est sa façon de s’excuser.', at: BACK, draw: hotSpring, smoke: [0, 0.9, 0] },
    { name: 'Le marché aux épices', text: 'On le sent avant de le voir. Curcuma, girofle et piment doux.', at: SIDE, draw: market },
    { name: 'La pagode', text: 'Trois toits, un par vœu. Le troisième se garde pour soi.', at: WEST, draw: pagoda },
    { name: 'La tortue d’or', text: 'Offerte par l’archipel. La vraie vient parfois la regarder.', at: NORTH, draw: goldTurtle },
  ],
  ys: [
    { name: 'Les casiers', text: 'Les homards entrent et ne ressortent pas. Les bernard-l’ermite ressortent avec l’appât.', at: FRONT, draw: pots },
    { name: 'Le séchoir à goémon', text: 'L’algue sèche, le vent sent l’iode, et toute l’île éternue.', at: PORT, draw: weedRacks, moving: flatBoats },
    { name: 'Le moulin à marée', text: 'La mer monte, il moud. La mer descend, il moud aussi.', at: BACK, draw: tideMill, moving: tideWheel },
    { name: 'La crêperie', text: 'Beurre salé. Personne n’a jamais osé demander l’autre.', at: SIDE, draw: creperie, smoke: [-1.3, 4.9, 0] },
    { name: 'Les pierres levées', text: 'Elles étaient là avant la ville. Elles comptent les marées.', at: WEST, draw: standingStones },
    { name: 'Le clocher d’Ys', text: 'Remonté pierre par pierre, à marée basse. Il sonne pour la ville d’en bas.', at: NORTH, draw: belfry, moving: greatBell },
  ],
  bout: [
    { name: 'Le jardin de lune', text: 'Ces fleurs ne s’ouvrent que la nuit. Ici, elles ont le temps.', at: FRONT, draw: moonGarden },
    { name: 'Les lanternes flottantes', text: 'Une par navire perdu. On les éteint quand ils rentrent.', at: PORT, draw: null, moving: floatingLights },
    { name: 'L’observatoire', text: 'D’ici, on voit le Cap. Il faut attendre que l’étoile passe.', at: BACK, draw: observatory, moving: dome },
    { name: 'La maison des lettres', text: 'Toutes celles qui n’ont jamais trouvé leur bouteille.', at: SIDE, draw: letterHouse },
    { name: 'Le carillon', text: 'Sept notes. Elles forment le prénom de quelqu’un.', at: WEST, draw: chimes },
    { name: 'La sphère des mers', text: 'Cinq anneaux, un par mer. Au centre, une toute petite lampe.', at: NORTH, draw: pedestal, moving: rings },
  ],
  ciel: [
    { name: 'Le rucher', text: 'Des abeilles à trois mille mètres. Leur miel a un goût de caillou et de matin.', at: FRONT, draw: beehives },
    { name: 'Les ballons du port', text: 'À louer, à l’heure ou au chagrin. Le vent est compris.', at: PORT, draw: bollards, moving: moored },
    { name: 'Le rouet à nuages', text: 'Il les file en pelotes. On en fait des édredons, et parfois de la pluie.', at: BACK, draw: cloudMill, moving: cloudWheel },
    { name: 'Le refuge', text: 'Fondue, couvertures, et un lit pour qui n’ose pas redescendre.', at: SIDE, draw: refuge, smoke: [1.15, 6.0, -0.3] },
    { name: 'Le téléphérique', text: 'Il mène à la vallée. Personne n’en est encore revenu, tant on y mange bien.', at: WEST, draw: cableStation, moving: cableCar },
    { name: 'L’aire des aigles', text: 'Deux œufs, trois brindilles d’avance, et une vieille lentille pour se regarder.', at: NORTH, draw: aerie, moving: eagles },
  ],
  sable: [
    { name: 'Le puits', text: 'Quarante brasses de corde. L’eau est si loin qu’on l’entend réfléchir.', at: FRONT, draw: O.well, moving: O.bucket },
    { name: 'Le marché aux épices', text: 'On y vend du vent en bocal, des routes d’occasion et un safran très honnête.', at: PORT, draw: O.bazaar },
    { name: 'La noria', text: 'Elle a tourné à vide pendant mille ans. Par politesse.', at: BACK, draw: O.noriaBase, moving: O.noriaWheel },
    { name: 'Le hammam', text: 'Vapeur, menthe et commérages. Les capitaines en ressortent plus légers d’un secret.', at: SIDE, draw: O.hammam, smoke: [-1.5, 3.6, -0.05] },
    { name: 'Le grand sablier', text: 'On le retourne à chaque naissance. Il n’a jamais eu le temps de finir.', at: WEST, draw: O.hourglass },
    { name: 'L’atelier de tapis', text: 'Ils ne volent que si on a l’air de ne pas y croire.', at: NORTH, draw: O.loom, moving: O.carpets },
  ],
  miroir: [
    { name: 'La gloriette', text: 'On y donne des concerts à l’envers. Le public applaudit d’abord.', at: FRONT, draw: P.gloriette },
    { name: 'Le souffleur de verre', text: 'Il fait des boules, des flacons, et des bulles qui ont oublié d’éclater.', at: PORT, draw: P.glassblower, smoke: [-2.9, 4.3, -2.2] },
    { name: 'La maison à l’envers', text: 'On entre par la cheminée. Pour le reste, c’est une maison comme une autre.', at: BACK, draw: P.upsideDown },
    { name: 'Le grand miroir', text: 'On s’y voit tel qu’on sera demain matin. Décoiffé, en général.', at: SIDE, draw: P.mirrorStand, moving: P.mirrorGlass },
    { name: 'Le bassin aux cygnes', text: 'Ils nagent toujours par deux. On a essayé avec trois : ils ont attendu le quatrième.', at: WEST, draw: P.pond, moving: P.swans },
    { name: 'La boîte à musique', text: 'Une danseuse, une manivelle. Elle tourne tant que quelqu’un regarde.', at: NORTH, draw: P.musicBox, moving: P.dancer },
  ],
  meca: [
    { name: 'La ménagerie', text: 'Un éléphant, deux pingouins, un singe à cymbales. On les remonte à l’heure du goûter.', at: FRONT, draw: J.menagerie, moving: J.beasts },
    { name: 'La grande clé', text: 'Elle remonte l’île. Quand on l’oublie, les mouettes ralentissent.', at: PORT, draw: J.keyStand, moving: J.key },
    { name: 'L’horlogerie', text: 'Douze pendules, douze heures différentes. Le patron dit qu’au moins on a le choix.', at: BACK, draw: J.clockShop, moving: J.pendulum },
    { name: 'L’hôpital des jouets', text: 'On y recolle, on y recoud, on y retrouve des bras. Personne n’a jamais mal.', at: SIDE, draw: J.hospital, smoke: [1.5, 5.2, -0.6] },
    { name: 'Le petit train', text: 'Il part, il fait le tour, il revient. Les voyageurs sont toujours enchantés.', at: WEST, draw: J.track, moving: J.train },
    { name: 'Le petit manège', text: 'Quatre chevaux, un cygne, une baleine. La baleine est toujours prise.', at: NORTH, draw: J.carouselBase, moving: J.carousel },
  ],
};

const height = (r) => (r < 4.5 ? 3.3 : r < 7.6 ? 3.3 - (r - 4.5) * 0.12 : 2.9 - (r - 7.6) * 0.6);
const spot = ([x, z]) => ({ at: [x, z === PORT[1] ? 0 : height(Math.hypot(x, z)) - 0.25, z], turn: x === 0 ? 0 : Math.atan2(z, x) - Math.PI / 2 });

// Toutes les constructions immobiles d'une île, avec sa végétation là où il reste de la place.
export function village(sea, n, plant) {
  const b = new Builder();
  const rand = makeRng(11);
  const taken = VILLAGE[sea].slice(0, n);
  for (const { at, draw } of taken) {
    const { at: p, turn } = spot(at);
    if (draw) b.place(p, turn, () => draw(b, makeRng(5)));
  }
  for (let i = 0; i < 13; i++) {
    const a = rand.range(2.5, 6.9);
    const d = rand.range(4.3, 7);
    const r = rand.range(0.45, 0.9);
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    const free = taken.every(({ at }) => Math.hypot(at[0] - x, at[1] - z) > 2.6 + r);
    if (free && Math.hypot(x + 5.1, z - 2.2) > 3) plant(b, x, z, r, rand, i);
  }
  return b.build();
}

// Pièces animées : [{ make, at, spin: [axe, vitesse], swing: [axe, angle, vitesse], glide: [trajet, vitesse], orbit: [rayon, vitesse, départ], bob, light }], placées dans le repère de l'île.
export function movingParts(sea, n) {
  return VILLAGE[sea].slice(0, n).flatMap((v, i) => {
    if (!v.moving) return [];
    const { at, turn } = spot(v.at);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const out = ([x, y, z]) => [x * c - z * s, y, x * s + z * c];
    return v.moving().map((p, k) => ({ ...p, key: `${sea}-${i}-${k}`, turn: turn + (p.turn ?? 0), at: out(p.at).map((q, j) => q + at[j]), glide: p.glide && [out(p.glide[0]), p.glide[1]] }));
  });
}

// D'où sortent fumées et flammes : [{ at, fire }].
export function hearths(sea, n) {
  const list = [{ at: [-3.7, 7.1, 2.1] }]; // la cheminée du gardien
  for (const v of VILLAGE[sea].slice(0, n)) {
    const { at, turn } = spot(v.at);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const p = v.smoke ?? v.fire;
    if (p) list.push({ at: [at[0] + p[0] * c - p[2] * s, at[1] + p[1], at[2] + p[0] * s + p[2] * c], fire: !!v.fire });
    if (v.fires) for (const q of TORCHES) list.push({ at: [q[0], 3.7, q[1]], fire: true, small: true });
  }
  return list;
}
// Où regarder pour voir une construction : son centre et sa direction depuis le phare.
export function viewOf(sea, i) {
  const [x, z] = VILLAGE[sea][i].at;
  return { x, z, yaw: Math.atan2(x, z) };
}

// --- Petites pièces communes -------------------------------------------------

// Toit à deux pentes, faîte le long de x.
function gable(b, w, d, y, h, color, over = 0.3) {
  const [x, z] = [w / 2 + over, d / 2 + over];
  b.quad([-x, y, -z], [x, y, -z], [x, y + h, 0], [-x, y + h, 0], color);
  b.quad([x, y, z], [-x, y, z], [-x, y + h, 0], [x, y + h, 0], shade(color, 1.18));
}
function gableEnds(b, w, d, y, h, color) {
  for (const s of [-1, 1]) b.tri([(s * w) / 2, y, -d / 2], [(s * w) / 2, y, d / 2], [(s * w) / 2, y + h, 0], color);
}
const pane = (b, x, y, z, w, h, color = WARM) => {
  for (const s of [-1, 1]) b.box(x, y, s * z, w, h, 0.06, color, { glow: 1 });
};
function fence(b, w, d) {
  for (const s of [-1, 1]) {
    b.box(0, 0.55, (s * d) / 2, w, 0.1, 0.07, '#d9c7a4');
    b.box((s * w) / 2, 0.55, 0, 0.07, 0.1, d, '#d9c7a4');
    for (let i = 0; i <= 4; i++) b.box(-w / 2 + (i * w) / 4, 0.1, (s * d) / 2, 0.11, 0.75, 0.11, '#e6d6b4');
  }
}
const ball = (b, x, y, z, r, color, glow, seg = 7) => b.lathe(x, z, [{ y: y - r, r: r * 0.5, color, glow }, { y: y - r * 0.45, r: r * 0.93, color, glow }, { y: y + r * 0.35, r: r * 0.93, color: glow ? color : shade(color, 1.1), glow }, { y: y + r, r: r * 0.3, color: glow ? color : shade(color, 1.2), glow }], seg);

// --- Le Cap --------------------------------------------------------------------

function garden(b, rand) {
  b.box(0, 0.12, 0, 3.3, 0.22, 2.7, '#5f4635', { topColor: '#6d5140' });
  fence(b, 3.6, 3.0);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
    const x = -1.2 + i * 0.8;
    const z = -0.85 + k * 0.85;
    if (i === 3 && k > 0) ball(b, x, 0.55, z, 0.3, '#e8803a');
    else if (i !== 1 || k !== 1) ball(b, x, 0.48, z, rand.range(0.2, 0.3), k % 2 ? '#7fae5a' : '#5f9a52');
  }
  // L'épouvantail
  b.pole(-0.4, 0.2, 0, 1.7, 0.06, WOOD);
  b.box(-0.4, 1.25, 0, 1.5, 0.12, 0.12, WOOD);
  b.box(-0.4, 0.95, 0, 0.55, 0.75, 0.3, '#4d7fa0', { top: 0.8 });
  ball(b, -0.4, 1.95, 0, 0.24, '#e8d3a0');
  b.lathe(-0.4, 0, [{ y: 2.1, r: 0.46, color: '#c08a3e' }, { y: 2.17, r: 0.24, color: '#c08a3e' }, { y: 2.5, r: 0.14, color: '#d39c4c' }], 8);
}
function racks(b) {
  // Filets et casiers sur le quai
  for (const x of [-2.6, 0.2]) {
    for (const s of [-1, 1]) b.pole(x + s * 0.7, 0.95, -4.3, 1.4, 0.05, WOOD);
    b.box(x, 2.3, -4.3, 1.6, 0.08, 0.08, WOOD);
    b.quad([x - 0.65, 1.25, -4.2], [x + 0.65, 1.15, -4.2], [x + 0.6, 2.3, -4.3], [x - 0.6, 2.3, -4.3], '#5fa39c');
  }
  for (const [x, z, y] of [[1.6, -3.4, 0.95], [2.2, -3.5, 0.95], [1.9, -3.45, 1.4]]) b.box(x, y, z, 0.55, 0.42, 0.55, '#b98a5b', { topColor: '#d3a870' });
}
function rowboat(side, stripe) {
  return () => {
    const b = new Builder();
    b.hull(3.4, 1.35, -0.35, 0.45, { side, stripe, bottom: '#4a3a34', floor: '#b98a5b', sheer: 0.4, rail: 0.12 });
    for (const x of [-0.7, 0.4]) b.box(x, 0.42, 0, 0.26, 0.1, 1.1, '#d3a870');
    b.box(0.9, 0.5, 0.1, 0.4, 0.3, 0.4, '#5fa39c');
    return b.build();
  };
}
function boats() {
  return [
    { make: rowboat('#d6433a', CREAM), at: [-4.2, 0.1, -0.6], turn: 1.5, bob: true },
    { make: rowboat('#3f7f9a', CREAM), at: [4.2, 0.1, 1.2], turn: 1.65, bob: true },
  ];
}
function mill(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.65, color: '#a8a199' }, { y: 0.8, r: 1.5, color: CREAM }, { y: 4.4, r: 1.05, color: CREAM }, { y: 4.55, r: 1.3, color: '#8d3b2c' }, { y: 5.9, r: 0.12, color: '#c24a38' }], 10);
  b.box(0, 0.2, 1.45, 0.75, 1.35, 0.25, '#3f6f7a');
  b.box(0, 2.6, 1.18, 0.45, 0.6, 0.25, WARM, { glow: 1 });
  b.box(0, 2.6, -1.18, 0.45, 0.6, 0.25, WARM, { glow: 1 });
  b.box(0, 4.5, 1.2, 0.3, 0.3, 0.9, DARK);
}
function sails() {
  return [{ at: [0, 4.65, 1.75], spin: ['z', 0.55], make: () => {
    const b = new Builder();
    ball(b, 0, 0, 0, 0.24, DARK);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const p = (u, v, z = 0) => [c * u - s * v, s * u + c * v, z];
      b.quad(p(0, -0.06), p(2.9, -0.06), p(2.9, 0.06), p(0, 0.06), WOOD);
      b.quad(p(0.6, 0.06, 0.02), p(2.8, 0.06, 0.02), p(2.8, 0.78, 0.16), p(0.6, 0.6, 0.12), i % 2 ? '#f7efdc' : '#e9dcbf');
    }
    return b.build();
  } }];
}
function inn(b) {
  b.box(0, 0, 0, 3.6, 1.9, 2.5, '#b7ada0', { topColor: DARK });
  b.box(0, 1.9, 0, 3.8, 1.7, 2.7, CREAM);
  for (const x of [-1.85, -0.62, 0.62, 1.85]) for (const s of [-1, 1]) b.box(x, 1.9, s * 1.36, 0.14, 1.7, 0.06, DARK);
  for (const y of [1.9, 3.5]) for (const s of [-1, 1]) b.box(0, y, s * 1.36, 3.8, 0.13, 0.08, DARK);
  gable(b, 3.8, 2.7, 3.6, 1.7, '#8d3b2c', 0.35);
  gableEnds(b, 3.6, 2.6, 3.6, 1.6, CREAM);
  for (const x of [-1.22, 0, 1.22]) pane(b, x, 2.35, 1.38, 0.55, 0.75);
  for (const x of [-1.2, 1.2]) pane(b, x, 0.6, 1.28, 0.6, 0.75);
  pane(b, 0, 0, 1.28, 0.7, 1.4, '#7d4a2c');
  b.box(1.1, 4.4, -0.5, 0.5, 1.5, 0.5, '#a5564a');
  b.box(-2.15, 2.6, 1.3, 0.7, 0.08, 0.08, DARK);
  b.box(-2.3, 1.95, 1.3, 0.5, 0.6, 0.08, '#e6b64e', { glow: 0.7 });
}
function chapel(b) {
  b.box(0.7, 0, 0, 3.1, 1.9, 2.0, '#cfc7ba');
  gable(b, 3.1, 2.0, 1.9, 1.5, '#4b5a72', 0.22);
  gableEnds(b, 3.1, 2.0, 1.9, 1.4, '#cfc7ba');
  b.box(-1.3, 0, 0, 1.5, 3.9, 1.5, '#ded6c8');
  b.lathe(-1.3, 0, [{ y: 3.85, r: 1.2, color: '#4b5a72' }, { y: 6.1, r: 0.05, color: '#5f7190' }], 4, { turn: Math.PI / 4 });
  b.box(-1.3, 6.0, 0, 0.09, 0.8, 0.09, '#e6b64e', { glow: 0.5 });
  b.box(-1.3, 6.35, 0, 0.4, 0.09, 0.09, '#e6b64e', { glow: 0.5 });
  for (const s of [-1, 1]) b.box(-1.3, 2.7, s * 0.74, 0.6, 0.8, 0.08, '#2b2a33');
  ball(b, -1.3, 3.05, 0.72, 0.26, '#e6b64e');
  for (const x of [0, 0.8, 1.6]) pane(b, x, 0.55, 1.02, 0.34, 0.95, x === 0.8 ? '#ff9a7a' : '#9fd8ff');
  b.box(-2.06, 0, 0, 0.08, 1.3, 0.7, '#7d4a2c');
}
function carousel() {
  return [{ at: [0, 0, 0], spin: ['y', 0.35], make: () => {
    const b = new Builder();
    b.lathe(0, 0, [{ y: 0.1, r: 2.1, color: '#8d3b2c' }, { y: 0.5, r: 2.1, color: '#e6b64e' }], 12);
    b.pole(0, 0.4, 0, 3.0, 0.24, CREAM);
    for (let i = 0; i < 12; i++) {
      const [a, z] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
      const p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
      const color = i % 2 ? '#d6433a' : CREAM;
      b.tri(p(a, 2.35, 2.7), p(z, 2.35, 2.7), [0, 4.1, 0], color);
      b.quad(p(a, 2.35, 2.35), p(z, 2.35, 2.35), p(z, 2.35, 2.7), p(a, 2.35, 2.7), i % 2 ? CREAM : '#d6433a');
      const [bx, , bz] = p(a, 2.4, 0);
      b.box(bx, 2.25, bz, 0.17, 0.17, 0.17, '#ffe6a0', { glow: 1 });
    }
    ball(b, 0, 4.25, 0, 0.2, '#ffe6a0', 1);
    // Chevaux de bois
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const color = ['#f7efdc', '#5fa39c', '#e8803a', '#f7efdc', '#4d7fa0'][i];
      b.place([Math.cos(a) * 1.55, 0.95 + (i % 2) * 0.3, Math.sin(a) * 1.55], a + Math.PI / 2, () => {
        b.pole(0, -0.5, 0, 2.1, 0.035, '#e6b64e');
        b.box(0, 0, 0, 0.85, 0.36, 0.28, color);
        b.box(0.45, 0.2, 0, 0.24, 0.5, 0.2, color, { shift: 0.12 });
        b.box(0.68, 0.55, 0, 0.36, 0.2, 0.18, color);
        for (const x of [-0.32, 0.32]) b.box(x, -0.36, 0, 0.12, 0.38, 0.22, shade(color, 0.85));
        b.box(-0.02, 0.35, 0, 0.3, 0.08, 0.3, '#8d3b2c');
      });
    }
    return b.build();
  } }];
}

// --- La Banquise -----------------------------------------------------------------

function igloo(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.75, color: '#cfe4ee' }, { y: 0.6, r: 1.68, color: SNOW }, { y: 1.15, r: 1.4, color: '#dcebf3' }, { y: 1.6, r: 0.92, color: SNOW }, { y: 1.85, r: 0.3, color: SNOW }], 10);
  b.box(0, 0, 1.75, 1.15, 0.95, 1.1, '#dcebf3', { top: 0.75 });
  b.box(0, 0.05, 2.32, 0.6, 0.65, 0.06, WARM, { glow: 1 });
  b.pole(1.7, 0, 1.6, 1.5, 0.05, WOOD);
  b.box(2.0, 1.1, 1.6, 0.6, 0.35, 0.04, '#d6433a');
}
function campfire(b) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.box(Math.cos(a) * 0.72, 0.05, Math.sin(a) * 0.72, 0.36, 0.32, 0.36, i % 2 ? '#6f8fa8' : '#8fb0c6');
  }
  for (const a of [0.3, 1.35, 2.4]) b.place([0, 0.15, 0], a, () => b.box(0, 0, 0, 1.2, 0.2, 0.2, '#6b4a33'));
  b.lathe(0, 0, [{ y: 0.25, r: 0.42, color: '#ff8a3a', glow: 1 }, { y: 0.75, r: 0.3, color: '#ffb84a', glow: 1 }, { y: 1.35, r: 0.03, color: '#fff0b8', glow: 1 }], 6);
  for (const a of [0.5, 2.6]) b.place([Math.cos(a) * 1.75, 0.05, Math.sin(a) * 1.4], a + Math.PI / 2, () => b.box(0, 0, 0, 1.3, 0.34, 0.4, '#7b5a41', { topColor: '#e9f3f7' }));
}
function steamBath(b) {
  // Un grand tonneau couché, cerclé de fer.
  const seg = 12;
  const ring = (x, r) => Array.from({ length: seg }, (_, i) => [x, 1.35 + Math.sin((i / seg) * TAU) * r, Math.cos((i / seg) * TAU) * r]);
  const xs = [[-1.7, 1.2], [-0.6, 1.32], [0.6, 1.32], [1.7, 1.2]];
  for (let k = 0; k < 3; k++) {
    const [p, q] = [ring(...xs[k]), ring(...xs[k + 1])];
    for (let i = 0; i < seg; i++) b.quad(p[i], q[i], q[(i + 1) % seg], p[(i + 1) % seg], i > 1 && i < 5 ? SNOW : i % 2 ? '#8a6242' : '#9c7250');
  }
  for (const s of [-1, 1]) {
    const e = ring(s * 1.7, 1.2);
    for (let i = 0; i < seg; i++) b.tri(e[i], e[(i + 1) % seg], [s * 1.7, 1.35, 0], '#b98a5b');
    b.box(s * 1.73, 0.55, 0, 0.06, 1.3, 0.75, s > 0 ? '#5f4635' : '#b98a5b');
    b.box(s * 1.75, 1.35, 0, 0.05, 0.36, 0.36, WARM, { glow: 1 });
  }
  for (const x of [-1, 1]) b.box(x, 0, 0, 0.3, 0.4, 2.0, DARK);
  b.pole(0, 2.5, 0, 1.0, 0.16, '#36424c');
}
function greenhouse(b) {
  b.box(0, 0, 0, 3.8, 0.4, 2.7, '#7f96a6');
  const g = '#bfe6b0';
  for (const s of [-1, 1]) {
    b.quad([-1.8, 0.4, s * 1.25], [1.8, 0.4, s * 1.25], [1.8, 1.8, s * 1.25], [-1.8, 1.8, s * 1.25], g, 0.62);
    b.quad([-1.8, 1.8, s * 1.25], [1.8, 1.8, s * 1.25], [1.8, 2.9, 0], [-1.8, 2.9, 0], s > 0 ? '#d8f2c4' : g, 0.62);
    b.quad([s * 1.8, 0.4, -1.25], [s * 1.8, 0.4, 1.25], [s * 1.8, 1.8, 1.25], [s * 1.8, 1.8, -1.25], g, 0.62);
    b.tri([s * 1.8, 1.8, -1.25], [s * 1.8, 1.8, 1.25], [s * 1.8, 2.9, 0], g, 0.62);
    for (let i = 0; i < 5; i++) {
      const x = -1.8 + i * 0.9;
      b.box(x, 0.4, s * 1.28, 0.09, 1.45, 0.09, SNOW);
      b.quad([x - 0.05, 1.86, s * 1.3], [x + 0.05, 1.86, s * 1.3], [x + 0.05, 2.97, 0], [x - 0.05, 2.97, 0], SNOW);
    }
    b.box(0, 1.76, s * 1.29, 3.8, 0.1, 0.1, SNOW);
    // Orangers derrière la vitre
    for (let i = 0; i < 4; i++) {
      const x = -1.35 + i * 0.9;
      ball(b, x, 1.0, s * 1.02, 0.36, '#4f8a45');
      for (const [u, v] of [[-0.14, 0.12], [0.16, -0.06]]) b.box(x + u, 1.0 + v, s * 1.31, 0.15, 0.15, 0.06, '#ff9a3a', { glow: 1 });
    }
  }
  b.box(0, 2.88, 0, 3.8, 0.14, 0.2, SNOW);
}
function staveChurch(b) {
  const roof = (y, w, d, h) => {
    gable(b, w, d, y, h, '#e4eff4', 0.3);
    b.box(0, y - 0.12, 0, w + 0.5, 0.14, d + 0.5, '#4a342a');
  };
  b.box(0, 0, 0, 3.4, 1.2, 2.6, '#5f4231');
  roof(1.2, 3.4, 2.6, 1.0);
  b.box(0, 1.6, 0, 2.3, 1.5, 1.6, '#6d4c37');
  roof(3.1, 2.3, 1.6, 1.2);
  b.box(0, 3.6, 0, 0.95, 1.3, 0.95, '#5f4231');
  b.lathe(0, 0, [{ y: 4.85, r: 0.95, color: '#e4eff4' }, { y: 6.9, r: 0.04, color: SNOW }], 4, { turn: Math.PI / 4 });
  // Têtes de dragon au faîte
  for (const s of [-1, 1]) for (const [y, x] of [[2.15, 1.95], [4.25, 1.4]]) b.box(s * x, y, 0, 0.5, 0.42, 0.14, '#4a342a', { shift: s * 0.24, top: 0.35 });
  for (const x of [-1.1, 0, 1.1]) pane(b, x, 0.35, 1.32, 0.34, 0.5);
  for (const x of [-0.6, 0.6]) pane(b, x, 2.2, 0.82, 0.3, 0.45);
}
function iceOrgan(b) {
  b.lathe(0, 0, [{ y: 0, r: 2.3, color: '#8fb0c6' }, { y: 0.35, r: 2.0, color: SNOW }], 9);
  const tones = ['#8fe0f2', '#a9e9f7', '#b9d2ff', '#d0c0ff', '#b9d2ff', '#a9e9f7', '#8fe0f2'];
  for (let i = 0; i < 7; i++) {
    const k = i - 3;
    const h = 4.9 - Math.abs(k) * 0.85;
    b.lathe(k * 0.56, -Math.abs(k) * 0.16, [{ y: 0.25, r: 0.27, color: shade(tones[i], 0.7), glow: 0.35 }, { y: h * 0.55, r: 0.28, color: tones[i], glow: 0.65 }, { y: h, r: 0.22, color: '#e6f8ff', glow: 0.8 }, { y: h + 0.5, r: 0.02, color: '#ffffff', glow: 1 }], 6);
  }
  b.box(0, 0.35, 0.75, 2.2, 0.75, 0.55, '#c9e4f0', { topColor: SNOW });
  for (let i = 0; i < 9; i++) b.box(-0.88 + i * 0.22, 1.1, 0.88, 0.16, 0.07, 0.3, i % 3 ? '#ffffff' : '#36424c', { glow: i % 3 ? 0.6 : 0 });
}

// --- L'Archipel de feu ---------------------------------------------------------------

const TORCHES = [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => [s * (7.35 - i * 0.24), 9.6 + i * 2.6]));

function hammock(b) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.box(s * (1.5 + i * 0.09), i * 0.75, 0, 0.26 - i * 0.03, 0.8, 0.26 - i * 0.03, i % 2 ? '#7d5a3c' : '#8f6a48');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const [c, z] = [Math.cos(a), Math.sin(a)];
      const o = [s * 1.8, 3.0, 0];
      const m = [o[0] + c * 0.8, 3.25, z * 0.8];
      const t = [o[0] + c * 1.45, 2.55, z * 1.45];
      for (const k of [-1, 1]) {
        const e = [m[0] - z * 0.32 * k, 3.0, m[2] + c * 0.32 * k];
        b.tri(o, m, e, i % 2 ? '#4f8a45' : '#639c4c');
        b.tri(m, t, e, '#457c3e');
      }
    }
  }
  const n = 8;
  for (let i = 0; i < n; i++) {
    const p = (t) => [-1.45 + 2.9 * t, 0.62 + 0.9 * Math.pow(t * 2 - 1, 2), 0.12 + 0.36 * Math.sin(Math.PI * t)];
    const [u, v] = [p(i / n), p((i + 1) / n)];
    b.quad([u[0], u[1], -u[2]], [v[0], v[1], -v[2]], [v[0], v[1], v[2]], [u[0], u[1], u[2]], i % 2 ? '#ffe2ae' : '#e8743b');
  }
  b.box(1.0, 0, 1.3, 0.55, 0.4, 0.55, WOOD);
  ball(b, 1.0, 0.6, 1.3, 0.2, '#7a4a30');
}
function torches(b) {
  for (const [x, z] of TORCHES) {
    b.pole(x, 1.0, z - PORT[1], 2.0, 0.09, '#7d5a3c');
    b.lathe(x, z - PORT[1], [{ y: 2.9, r: 0.14, color: '#c79a52' }, { y: 3.25, r: 0.28, color: '#8a5f36' }], 6);
    b.lathe(x, z - PORT[1], [{ y: 3.2, r: 0.2, color: '#ff8a3a', glow: 1 }, { y: 3.9, r: 0.02, color: '#ffe08a', glow: 1 }], 5);
  }
}
function hotSpring(b, rand) {
  b.lathe(0, 0, [{ y: 0.05, r: 1.75, color: '#5fd6c8', glow: 0.55 }, { y: 0.32, r: 1.7, color: '#86ecd8', glow: 0.6 }], 12);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU;
    b.lathe(Math.cos(a) * 1.85, Math.sin(a) * 1.75, [{ y: -0.2, r: 0.5, color: '#3a303f' }, { y: 0.45, r: 0.42, color: '#524049' }, { y: 0.75, r: 0.16, color: '#6a555c' }], 6, { noise: 0.2, rand });
  }
  // Paravent de bambou et seau
  for (let i = 0; i < 8; i++) b.pole(-1.3 + i * 0.37, 0.2, -2.05, 1.5 + (i % 2) * 0.12, 0.13, i % 2 ? '#a9b660' : '#96a553');
  b.box(0, 1.2, -1.95, 3.0, 0.1, 0.1, WOOD);
  b.lathe(1.35, 1.3, [{ y: 0.55, r: 0.2, color: WOOD }, { y: 0.95, r: 0.26, color: '#a87842' }], 7);
}
function market(b, rand) {
  const awn = [['#d6433a', '#ffe2ae'], ['#2f8f86', '#ffe2ae'], ['#e6a13a', '#fff3d9']];
  awn.forEach((c, i) => b.place([-1.75 + i * 1.75, 0, i === 1 ? -0.5 : 0.1], 0, () => {
    b.box(0, 0.1, 0, 1.35, 0.75, 0.9, '#9c7250', { topColor: '#b98a5b' });
    for (const x of [-0.65, 0.65]) for (const z of [-0.6, 0.6]) b.pole(x, 0, z, z > 0 ? 1.8 : 2.2, 0.05, WOOD);
    for (let k = 0; k < 6; k++) {
      const x = -0.84 + k * 0.28;
      b.quad([x, 2.3, -0.75], [x + 0.28, 2.3, -0.75], [x + 0.28, 1.75, 0.95], [x, 1.75, 0.95], c[k % 2]);
      b.quad([x, 1.75, 0.95], [x + 0.28, 1.75, 0.95], [x + 0.28, 1.52, 0.95], [x, 1.52, 0.95], c[k % 2]);
    }
    for (let k = 0; k < 3; k++) b.lathe(-0.42 + k * 0.42, 0.12, [{ y: 0.85, r: 0.19, color: WOOD }, { y: 0.95, r: 0.19, color: rand.pick(['#e8803a', '#f0c23c', '#b8432c', '#7a9a3c']) }, { y: 1.2, r: 0.02, color: rand.pick(['#e8803a', '#f0c23c', '#b8432c']) }], 6);
  }));
  for (const x of [-2.6, -0.85, 0.9, 2.6]) b.box(x, 2.1, 0.9, 0.24, 0.32, 0.24, '#ffb84a', { glow: 1 });
}
function pagoda(b) {
  b.lathe(0, 0, [{ y: 0, r: 2.2, color: '#574a56' }, { y: 0.4, r: 2.1, color: '#6d5c64' }], 4, { turn: Math.PI / 4 });
  let y = 0.4;
  for (let i = 0; i < 3; i++) {
    const w = 2.3 - i * 0.5;
    b.box(0, y, 0, w, 1.25, w, i % 2 ? '#e8d0a0' : '#f3e2bd');
    for (const s of [-1, 1]) for (const k of [-1, 1]) b.box((s * w) / 2, y, (k * w) / 2, 0.16, 1.25, 0.16, '#a8322a');
    pane(b, 0, y + 0.3, w / 2 + 0.02, w * 0.36, 0.7);
    for (const s of [-1, 1]) b.box((s * w) / 2, y + 0.3, 0, 0.06, 0.7, w * 0.36, WARM, { glow: 1 });
    y += 1.2;
    // Toit aux coins relevés
    const r = w * 1.12;
    b.lathe(0, 0, [{ y: y + 0.12, r, color: '#c23a33' }, { y: y + 0.28, r: r * 0.72, color: '#a8322a' }, { y: y + 0.72, r: w * 0.5, color: '#8a2a24' }], 4, { turn: Math.PI / 4 });
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      b.box(Math.cos(a) * r, y + 0.1, Math.sin(a) * r, 0.18, 0.3, 0.18, '#e6b64e', { glow: 0.6 });
    }
    y += 0.55;
  }
  b.lathe(0, 0, [{ y, r: 0.22, color: '#e6b64e' }, { y: y + 0.5, r: 0.3, color: '#ffe08a', glow: 0.8 }, { y: y + 1.4, r: 0.02, color: '#ffe08a', glow: 1 }], 6);
}
function goldTurtle(b) {
  const [gold, deep, pale] = ['#e6b64e', '#b98632', '#ffe08a'];
  b.lathe(0, 0, [{ y: 0, r: 2.1, color: '#574a56' }, { y: 0.7, r: 1.85, color: '#6d5c64' }], 8);
  b.lathe(0, 0, [{ y: 0.95, r: 1.55, color: deep, glow: 0.12 }, { y: 1.35, r: 1.65, color: gold, glow: 0.2 }, { y: 2.1, r: 1.2, color: gold, glow: 0.2 }, { y: 2.6, r: 0.55, color: pale, glow: 0.3 }], 8, { squash: 0.85 });
  b.lathe(0, 0, [{ y: 2.55, r: 0.42, color: '#ff8a3a', glow: 1 }, { y: 2.9, r: 0.05, color: '#ffe08a', glow: 1 }], 6);
  b.place([0, 0, 0], Math.PI / 2, () => {
    for (const [x, z] of [[1.1, 1.15], [1.1, -1.15], [-1.1, 1.1], [-1.1, -1.1]]) b.box(x, 0.65, z, 0.75, 0.42, 0.5, gold, { top: 0.7, glow: 0.15 });
    b.box(1.75, 1.05, 0, 0.7, 0.75, 0.62, gold, { top: 0.75, shift: 0.15, glow: 0.2 });
    for (const s of [-1, 1]) b.box(2.02, 1.45, s * 0.27, 0.14, 0.14, 0.1, '#2a2433');
  });
}

// --- La baie d'Ys -----------------------------------------------------------------

const GRANITE = '#a9968f';
const SLATE = '#4b5b70';
const LICHEN = '#d8b24a';

function pots(b, rand) {
  // Des casiers d'osier empilés, leurs flotteurs et une ancre.
  const pot = (x, y, z, turn) => b.place([x, y, z], turn, () => {
    b.box(0, 0, 0, 1.1, 0.1, 0.75, WOOD);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) {
      const p = (a) => [Math.cos(a) * 0.36, 0.1 + Math.sin(a) * 0.52];
      const [[z0, y0], [z1, y1]] = [p((k / 5) * Math.PI), p(((k + 1) / 5) * Math.PI)];
      const px = -0.42 + i * 0.42;
      b.quad([px - 0.05, y0, z0], [px + 0.05, y0, z0], [px + 0.05, y1, z1], [px - 0.05, y1, z1], '#c79a62');
    }
    for (const dz of [-0.3, 0, 0.3]) b.box(0, dz ? 0.35 : 0.58, dz, 1.0, 0.06, 0.06, '#a87c50');
    ball(b, 0.1, 0.24, 0, 0.13, '#3f6f8a');
  });
  for (const [x, y, z, t] of [[-0.8, 0.1, 0.5, 0.1], [0.5, 0.1, 0.6, -0.12], [-0.2, 0.72, 0.55, 0.05], [-0.5, 0.1, -0.7, 0.5], [0.9, 0.1, -0.6, 1.3]]) pot(x, y, z, t);
  for (let i = 0; i < 5; i++) ball(b, 1.6 + rand.range(-0.2, 0.2), 0.25 + (i > 2 ? 0.32 : 0), -0.4 + i * 0.32 - (i > 2 ? 0.8 : 0), 0.22, i % 2 ? '#e8743b' : CREAM);
  b.pole(-1.7, 0, -0.2, 1.5, 0.06, WOOD);
  b.box(-1.7, 1.2, -0.2, 0.08, 0.5, 0.9, '#d6433a', { top: 0.7 });
}
function weedRacks(b, rand) {
  for (const x of [-2.7, 0.1]) {
    for (const s of [-1, 1]) b.pole(x + s * 0.95, 0.95, -4.3, 1.5, 0.05, WOOD);
    b.box(x, 2.4, -4.3, 2.1, 0.08, 0.08, WOOD);
    for (let i = 0; i < 8; i++) {
      const len = rand.range(0.7, 1.25);
      b.box(x - 0.84 + i * 0.24, 2.4 - len, -4.3 + (i % 2 ? 0.06 : -0.06), 0.19, len, 0.06, rand.pick(['#4a7a4a', '#6a8a3e', '#8a6a34', '#3f6a55']), { top: 0.7 });
    }
  }
  // Un tas de goémon et une fourche
  b.lathe(2.3, -3.5, [{ y: 0.95, r: 0.75, color: '#6a7a3a' }, { y: 1.35, r: 0.5, color: '#55703c' }, { y: 1.7, r: 0.1, color: '#7f8a44' }], 7, { noise: 0.2, rand });
  b.pole(2.75, 0.95, -3.7, 1.7, 0.04, WOOD);
}
function flatBoats() {
  const pile = (color) => () => {
    const b = new Builder();
    b.hull(3.8, 1.6, -0.35, 0.36, { side: color, stripe: '#2f3a44', bottom: '#33302f', floor: '#a87c50', sheer: 0.3, rail: 0.12 });
    b.lathe(-0.4, 0, [{ y: 0.35, r: 0.6, color: '#6a8a3e' }, { y: 0.75, r: 0.1, color: '#8a9a4a' }], 7);
    b.pole(0.75, 0.3, 0, 1.9, 0.05, WOOD);
    return b.build();
  };
  return [
    { make: pile('#3f7f9a'), at: [-4.3, 0.1, -0.4], turn: 1.5, bob: true },
    { make: pile('#e6b64e'), at: [4.3, 0.1, 1.3], turn: 1.7, bob: true },
  ];
}
function tideMill(b) {
  b.box(0, 0, 0, 3.0, 2.3, 2.3, GRANITE, { topColor: DARK });
  for (const [x, y, z] of [[-1.1, 0.4, 1.16], [0.9, 1.3, 1.16], [0.2, 0.2, 1.16], [-0.5, 1.7, 1.16], [1.0, 0.5, -1.16], [-0.7, 1.1, -1.16]]) b.box(x, y, z, 0.6, 0.28, 0.06, shade(GRANITE, 0.86));
  gable(b, 3.0, 2.3, 2.3, 1.6, SLATE, 0.3);
  gableEnds(b, 3.0, 2.3, 2.3, 1.5, GRANITE);
  pane(b, -0.75, 1.1, 1.17, 0.45, 0.6);
  pane(b, 0.75, 1.1, 1.17, 0.45, 0.6);
  b.box(0, 0, 1.2, 0.65, 1.3, 0.1, '#3f6f8a');
  // Le bief où tourne la roue
  b.box(1.95, 0, 0, 0.9, 0.35, 2.9, '#6f6462', { topColor: '#4f9aa0' });
  b.box(-1.2, 3.0, 0, 0.45, 1.1, 0.45, shade(GRANITE, 0.9));
}
function tideWheel() {
  return [{ at: [1.95, 1.25, 0], spin: ['x', -0.6], make: () => {
    const b = new Builder();
    const n = 12;
    const p = (i, r, x) => [x, Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r];
    for (const x of [-0.3, 0.3]) for (let i = 0; i < n; i++) b.quad(p(i, 1.35, x), p(i + 1, 1.35, x), p(i + 1, 1.1, x), p(i, 1.1, x), '#8a6242');
    for (let i = 0; i < n; i++) b.quad(p(i, 1.5, -0.34), p(i, 1.5, 0.34), p(i, 0.98, 0.34), p(i, 0.98, -0.34), i % 2 ? '#a87c50' : '#6d4c37');
    for (let i = 0; i < n; i += 2) for (const x of [-0.3, 0.3]) b.quad(p(i - 0.2, 1.15, x), p(i + 0.2, 1.15, x), p(i + 0.6, 0.15, x), p(i - 0.6, 0.15, x), WOOD);
    b.box(-0.1, -0.12, 0, 1.0, 0.24, 0.24, DARK);
    return b.build();
  } }];
}
function creperie(b) {
  b.box(0, 0, 0, 3.6, 1.6, 2.3, '#f6f1e6');
  for (const s of [-1, 1]) for (const y of [0, 0.55, 1.1]) b.box(s * 1.72, y, 0, 0.26, 0.42, 2.38, GRANITE);
  gable(b, 3.6, 2.3, 1.6, 1.9, SLATE, 0.24);
  gableEnds(b, 3.6, 2.3, 1.6, 1.85, '#f6f1e6');
  for (const s of [-1, 1]) b.box(s * 1.3, 2.7, 0, 0.55, 1.6, 0.7, shade(GRANITE, 0.95), { topColor: DARK });
  // Porte et volets bleus
  b.box(0, 0, 1.17, 0.7, 1.25, 0.08, '#2f6fa0');
  for (const x of [-1.05, 1.05]) {
    pane(b, x, 0.55, 1.16, 0.5, 0.6);
    for (const s of [-1, 1]) b.box(x + s * 0.4, 0.5, 1.18, 0.22, 0.72, 0.06, '#2f6fa0');
  }
  b.box(0, 1.9, 1.0, 0.5, 0.5, 0.35, WARM, { glow: 0.9 });
  // Une table, des bancs, et la pile de crêpes sur l'enseigne
  b.box(0.2, 0.62, 2.35, 1.5, 0.09, 0.6, '#c9a06a');
  for (const x of [-0.4, 0.8]) b.box(x, 0, 2.35, 0.1, 0.62, 0.45, WOOD);
  for (const z of [1.85, 2.85]) b.box(0.2, 0.32, z, 1.4, 0.07, 0.22, '#c9a06a');
  for (let i = 0; i < 3; i++) b.lathe(0.3, 2.35, [{ y: 0.71 + i * 0.05, r: 0.24, color: i % 2 ? '#e6b05a' : '#f3cd84' }, { y: 0.75 + i * 0.05, r: 0.24, color: '#f3cd84' }], 8);
  b.pole(-1.9, 0, 1.7, 2.2, 0.06, WOOD);
  b.lathe(-1.9, 1.7, [{ y: 2.15, r: 0.1, color: '#e6b05a' }, { y: 2.2, r: 0.46, color: '#f3cd84', glow: 0.35 }, { y: 2.3, r: 0.46, color: '#ffe08a', glow: 0.35 }], 10);
}
function standingStones(b, rand) {
  const signs = [[[0, 0.5], [0.16, 0.3], [0, 0.1], [-0.16, 0.3]], [[-0.16, 0.45], [0, 0.32], [0.16, 0.45], [0, 0.15]], [[-0.14, 0.2], [0.14, 0.2], [0, 0.45], [0, 0.05]]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    const h = [2.9, 2.0, 2.5, 1.7, 2.7, 2.1][i];
    b.place([Math.cos(a) * 1.85, 0, Math.sin(a) * 1.85], a + Math.PI / 2, () => {
      const c = shade('#8f8a92', rand.range(0.9, 1.1));
      b.box(0, -0.2, 0, 0.95, 0.4 + h * 0.6, 0.62, c, { top: 0.92, shift: rand.range(-0.05, 0.05) });
      b.box(0, 0.2 + h * 0.6, 0, 0.87, h * 0.4, 0.57, shade(c, 1.05), { top: 0.55, shift: rand.range(-0.1, 0.1), topColor: LICHEN });
      for (const [x, y] of signs[i % 3]) for (const s of [-1, 1]) b.box(x, 0.7 + y * 1.5, s * 0.31, 0.12, 0.12, 0.04, '#8fe8c8', { glow: 1 });
    });
  }
  // La table au milieu
  for (const s of [-1, 1]) b.box(s * 0.5, 0, 0, 0.35, 0.65, 0.6, '#7f7a84');
  b.box(0, 0.65, 0, 1.6, 0.26, 0.95, '#9a959c', { top: 0.92, topColor: '#b0a878' });
}
function belfry(b) {
  b.box(0, 0, 0, 2.5, 0.35, 2.5, shade(GRANITE, 0.8));
  b.box(0, 0.35, 0, 2.05, 2.5, 2.05, GRANITE, { top: 0.94 });
  b.box(0, 0.35, 1.02, 0.7, 1.3, 0.1, '#7d4a2c');
  for (const s of [-1, 1]) b.box(s * 1.0, 1.3, 0, 0.1, 0.85, 0.36, '#8fe8c8', { glow: 0.8 });
  b.box(0, 2.85, 0, 2.2, 0.2, 2.2, shade(GRANITE, 1.1));
  for (const x of [-0.82, 0.82]) for (const z of [-0.82, 0.82]) b.box(x, 3.05, z, 0.36, 1.75, 0.36, GRANITE);
  b.box(0, 4.7, 0, 1.6, 0.14, 0.16, WOOD);
  b.box(0, 4.8, 0, 2.25, 0.2, 2.25, shade(GRANITE, 1.1));
  b.lathe(0, 0, [{ y: 5.0, r: 1.35, color: SLATE }, { y: 7.7, r: 0.06, color: shade(SLATE, 1.3) }], 8);
  b.box(0, 7.6, 0, 0.08, 0.7, 0.08, '#e6b64e', { glow: 0.5 });
  for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) b.lathe(x, z, [{ y: 5.0, r: 0.22, color: GRANITE }, { y: 5.8, r: 0.03, color: shade(GRANITE, 1.2) }], 4);
  for (const [x, y, z] of [[-1.04, 0.5, 0.5], [0.4, 0.4, 1.03], [1.02, 0.6, -0.6]]) b.box(x, y, z, 0.16, 0.7, 0.16, '#5a9058');
}
function greatBell() {
  return [{ at: [0, 4.68, 0], swing: ['z', 0.42, 1.9], make: () => {
    const b = new Builder();
    b.lathe(0, 0, [{ y: -1.25, r: 0.66, color: '#e0ac4a', glow: 0.3 }, { y: -1.08, r: 0.56, color: '#c8923a', glow: 0.2 }, { y: -0.45, r: 0.38, color: '#d9a548', glow: 0.2 }, { y: -0.1, r: 0.3, color: '#e6b85c', glow: 0.2 }, { y: 0, r: 0.08, color: '#c8923a' }], 10);
    b.box(0, -1.5, 0, 0.18, 0.4, 0.18, '#8a5a2a');
    return b.build();
  } }];
}

// --- Le Bout du monde --------------------------------------------------------------------

function moonGarden(b, rand) {
  b.lathe(0, 0, [{ y: 0, r: 2.0, color: '#4a4562' }, { y: 0.25, r: 1.85, color: '#5b5580' }], 10);
  const petals = ['#a8e6ff', '#fff0b8', '#e6b8ff', '#b8ffe0'];
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4;
    const d = 0.42 * Math.sqrt(i);
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    const h = rand.range(0.6, 1.3);
    const color = petals[i % 4];
    b.pole(x, 0.2, z, h, 0.035, '#7f8fc0');
    b.lathe(x, z, [{ y: 0.15 + h, r: 0.07, color, glow: 1 }, { y: 0.42 + h, r: 0.24, color, glow: 1 }, { y: 0.3 + h, r: 0.05, color: '#ffffff', glow: 1 }], 5, { turn: a });
  }
}
function floatingLights() {
  return Array.from({ length: 9 }, (_, i) => {
    const a = 0.4 + i * 0.62;
    const far = i < 4 ? [[-3.9, -1.5], [3.6, 0.4], [-3.4, 3.0], [4.0, 3.8]][i] : [Math.cos(a) * 14.5, Math.sin(a) * 14.5 - PORT[1]];
    return { at: [far[0], 0.35, far[1]], bob: true, light: i % 3 ? [1, 0.78, 0.42] : [0.62, 0.9, 1], make: () => {
      const b = new Builder();
      const color = i % 3 ? '#ffd58a' : '#b8ecff';
      b.box(0, -0.15, 0, 0.9, 0.18, 0.9, '#5f4a3e');
      b.box(0, 0.03, 0, 0.56, 0.75, 0.56, color, { glow: 1, top: 0.86 });
      b.box(0, 0.78, 0, 0.62, 0.1, 0.62, '#5f4a3e');
      return b.build();
    } };
  });
}
function observatory(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.95, color: '#7f7a9a' }, { y: 0.4, r: 1.8, color: '#cfccdf' }, { y: 2.6, r: 1.72, color: '#cfccdf' }, { y: 2.75, r: 1.95, color: '#e6b64e' }, { y: 2.95, r: 1.9, color: '#c99a3c' }], 14);
  b.box(0, 0.3, 1.76, 0.7, 1.4, 0.14, '#4d3f92');
  for (const a of [0.2, Math.PI - 0.2, 3.9, 5.5]) b.place([Math.cos(a) * 1.78, 1.3, Math.sin(a) * 1.78], a, () => b.box(0, 0, 0, 0.1, 0.8, 0.45, WARM, { glow: 1 }));
}
function dome() {
  return [{ at: [0, 2.95, 0], spin: ['y', 0.09], make: () => {
    const b = new Builder();
    b.lathe(0, 0, [{ y: 0, r: 1.8, color: '#4d3f92' }, { y: 0.75, r: 1.6, color: '#5b4ca6' }, { y: 1.35, r: 1.05, color: '#6a5bb8' }, { y: 1.65, r: 0.35, color: '#7a6bc8' }], 14);
    for (const t of [0.2, 0.55, 0.9]) b.box(Math.cos(t) * 1.72, Math.sin(t) * 1.62, 0, 0.62, 0.42, 0.62, '#1a1638');
    b.place([0.9, 0.95, 0], 0, () => {
      for (let i = 0; i < 4; i++) b.box(0.3 + i * 0.42, 0.1 + i * 0.36, 0, 0.5, 0.5, 0.36 + i * 0.05, i === 3 ? '#e6b64e' : CREAM);
      b.box(1.85, 1.62, 0, 0.3, 0.1, 0.34, '#b8ecff', { glow: 1 });
    });
    return b.build();
  } }];
}
function letterHouse(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.7, color: '#7f7a9a' }, { y: 0.3, r: 1.55, color: '#b8b4cf' }, { y: 3.3, r: 1.5, color: '#cfccdf' }, { y: 3.4, r: 1.95, color: '#39346a' }, { y: 5.4, r: 0.08, color: '#4d3f92' }], 8);
  // Rayonnages derrière de hautes fenêtres
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU;
    if (i === 1) continue;
    b.place([Math.cos(a) * 1.44, 0.7, Math.sin(a) * 1.44], a, () => {
      b.box(0, 0, 0, 0.1, 2.2, 0.72, WARM, { glow: 1 });
      for (let k = 0; k < 3; k++) b.box(0.05, 0.62 + k * 0.62, 0, 0.1, 0.07, 0.78, '#5f4a3e');
      for (let k = 0; k < 6; k++) b.box(0.06, 0.02 + Math.floor(k / 2) * 0.62 + 0.05, -0.2 + (k % 2) * 0.38, 0.06, 0.36, 0.16, ['#8d3b2c', '#3f6f7a', '#6a5bb8'][k % 3]);
    });
  }
  const d = (1.5 / 8) * TAU;
  b.place([Math.cos(d) * 1.44, 0.2, Math.sin(d) * 1.44], d, () => b.box(0, 0, 0, 0.12, 1.5, 0.75, '#4d3f92'));
  // Une enveloppe en enseigne
  b.pole(1.75, 0, 1.5, 1.7, 0.06, '#5f4a3e');
  b.box(1.75, 1.6, 1.5, 0.85, 0.55, 0.08, '#f8ebcb', { glow: 0.5 });
  for (const s of [-1, 1]) b.tri([1.33, 2.14, 1.5 + s * 0.05], [2.17, 2.14, 1.5 + s * 0.05], [1.75, 1.84, 1.5 + s * 0.06], '#d6433a', 0.4);
}
function chimes(b) {
  for (const s of [-1, 1]) b.box(s * 1.75, 0, 0, 0.42, 3.9, 0.42, '#6a6488', { top: 0.8 });
  b.box(0, 3.85, 0, 4.3, 0.36, 0.5, '#7f7a9a', { topColor: '#b8b4cf' });
  b.box(0, 4.2, 0, 3.1, 0.24, 0.42, '#8f8ab4');
  for (let i = 0; i < 7; i++) {
    const h = 1.2 + Math.abs(i - 2.4) * 0.34;
    b.pole(-1.26 + i * 0.42, 3.85 - 0.25, 0, 0.25, 0.02, '#e6b64e');
    b.pole(-1.26 + i * 0.42, 3.6 - h, 0, h, 0.1, i % 2 ? '#ffe08a' : '#b8ecff', 0.8);
  }
  b.box(0, 0, 0, 4.0, 0.2, 1.2, '#57527a');
}
function pedestal(b) {
  b.lathe(0, 0, [{ y: 0, r: 1.7, color: '#57527a' }, { y: 0.4, r: 1.5, color: '#7f7a9a' }, { y: 0.55, r: 0.75, color: '#b8b4cf' }, { y: 1.3, r: 0.4, color: '#cfccdf' }], 8);
}
function hoop(r, w, color, tilt) {
  const b = new Builder();
  const n = 28;
  const p = (i, rr, h) => {
    const a = (i / n) * TAU;
    const [x, y, z] = [Math.cos(a) * rr, h, Math.sin(a) * rr];
    return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), z];
  };
  for (let i = 0; i < n; i++) for (const [r0, h0, r1, h1] of [[r, -w, r, w], [r, w, r - 0.14, w], [r - 0.14, w, r - 0.14, -w], [r - 0.14, -w, r, -w]]) b.quad(p(i, r0, h0), p(i + 1, r0, h0), p(i + 1, r1, h1), p(i, r1, h1), color, 0.45);
  b.place(p(3, r - 0.07, 0), 0, () => ball(b, 0, 0, 0, 0.17, '#fff3d9', 1));
  return b;
}
function rings() {
  const at = [0, 3.3, 0];
  return [
    { at, spin: ['y', 0.32], make: () => hoop(1.95, 0.09, '#e6b64e', 0.35).build() },
    { at, spin: ['y', -0.5], make: () => hoop(1.6, 0.08, '#7fd0ff', 1.1).build() },
    { at, spin: ['y', 0.72], make: () => hoop(1.27, 0.07, '#ff9a6a', -0.75).build() },
    { at, spin: ['y', -0.24], make: () => hoop(2.3, 0.09, '#8fe8c8', -0.3).build() },
    { at, spin: ['y', -1.0], make: () => {
      const b = hoop(0.95, 0.06, '#b9a6ff', 1.6);
      ball(b, 0, 0, 0, 0.3, '#fff0c4', 1);
      return b.build();
    } },
  ];
}

// --- La Mer de nuages --------------------------------------------------------------------

const STONE = '#8d93ad';
const PINE = '#9a6a42';

function beehives(b, rand) {
  const hive = (x, z, tall) => {
    for (const s of [-1, 1]) b.box(x + s * 0.4, 0, z, 0.12, 0.4, 0.6, WOOD);
    b.box(x, 0.4, z, 1.15, 0.1, 0.95, '#c9a06a');
    const straw = [0.62, 0.7, 0.66, 0.52, 0.3, 0.06];
    b.lathe(x, z, straw.map((r, i) => ({ y: 0.5 + i * tall, r, color: i % 2 ? '#f0c463' : '#d9a23f' })), 9);
    b.box(x, 0.56, z + 0.62, 0.26, 0.22, 0.12, '#5b3a24');
    b.box(x + 0.02, 0.62, z + 0.7, 0.12, 0.1, 0.04, WARM, { glow: 0.9 });
  };
  hive(-1.35, 0.3, 0.24);
  hive(0.05, -0.2, 0.28);
  hive(1.4, 0.4, 0.23);
  // Des edelweiss, des gentianes, et trois pots sur une caisse
  for (let i = 0; i < 16; i++) {
    const [x, z] = [rand.range(-2.1, 2.1), rand.range(1.2, 2.1)];
    b.pole(x, 0, z, 0.3, 0.03, '#5f8f5a');
    b.box(x, 0.28, z, 0.2, 0.14, 0.2, ['#fdf8ec', '#4f6fd0', '#fdf8ec', '#f2c14e'][i % 4]);
  }
  b.box(0.1, 0, -1.6, 1.3, 0.55, 0.6, PINE);
  for (const [x, c] of [[-0.35, '#f2b43c'], [0.1, '#e8952a'], [0.55, '#f7cf6a']]) {
    b.box(x, 0.55, -1.6, 0.3, 0.36, 0.3, c, { glow: 0.45 });
    b.box(x, 0.91, -1.6, 0.34, 0.09, 0.34, '#d6433a');
  }
}

// Où sont amarrés les ballons du port : place, hauteur, couleurs.
const MOORED = [[-5.0, -1.0, 7.4, ['#e2503e', CREAM]], [5.0, 0.6, 8.8, ['#3f8fb0', CREAM, '#f2c14e', CREAM]], [-4.4, 4.2, 6.0, ['#8a5cb0', '#f3d7ea']]];
function bollards(b) {
  for (const [x, z] of MOORED) {
    b.lathe(x, z, [{ y: -2.4, r: 1.5, color: '#5b617e' }, { y: 0.5, r: 1.2, color: STONE }, { y: 0.75, r: 0.9, color: '#c3c8da' }], 7);
    b.pole(x, 0.7, z, 0.75, 0.16, WOOD);
    b.box(x, 1.2, z, 0.62, 0.14, 0.14, DARK);
  }
}
function moored() {
  return MOORED.map(([x, z, y, colors], k) => ({ at: [x, y, z], bob: true, swing: ['z', 0.05, 0.7 + k * 0.13], light: [1, 0.7, 0.36], make: () => {
    const b = new Builder();
    const seg = 10;
    const cut = [[1.5, 0.45], [2.2, 1.2], [3.0, 1.55], [3.8, 1.45], [4.4, 0.9], [4.75, 0.02]];
    const p = ([h, r], i) => [Math.cos((i / seg) * TAU) * r, h, Math.sin((i / seg) * TAU) * r];
    for (let j = 0; j < cut.length - 1; j++) for (let i = 0; i < seg; i++) b.quad(p(cut[j], i), p(cut[j], i + 1), p(cut[j + 1], i + 1), p(cut[j + 1], i), colors[i % colors.length], 0.4);
    b.box(0, 0, 0, 0.8, 0.55, 0.8, '#b98350', { top: 1.1 });
    b.box(0, 1.0, 0, 0.26, 0.4, 0.26, '#ffb84a', { glow: 1, top: 0.3 });
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(s * 0.4, 0.5, q * 0.4, 0.05, 1.1, 0.05, '#8a6a48');
    b.box(0, 1.3 - y, 0, 0.06, y - 1.3, 0.06, '#8a6a48'); // l'amarre
    return b.build();
  } }));
}

function cloudMill(b, rand) {
  // Une charpente de bois, un axe, et la laine qui attend dans les paniers
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) b.quad([s * 0.62, 0, q * 1.3], [s * 0.86, 0, q * 1.3], [s * 0.82, 3.2, 0], [s * 0.66, 3.2, 0], PINE);
    for (const q of [-1, 1]) b.quad([s * 0.74, 0, q * 1.45], [s * 0.74, 0, q * 1.15], [s * 0.74, 3.2, -0.1], [s * 0.74, 3.2, 0.1], shade(PINE, 0.85));
  }
  b.box(0, 3.05, 0, 1.9, 0.22, 0.22, DARK);
  b.box(0, 0, 0, 2.1, 0.25, 3.0, STONE);
  // La quenouille : un nuage piqué au bout d'une perche
  b.pole(1.9, 0, 0.3, 3.4, 0.07, WOOD);
  for (const [x, y, z, r] of [[1.9, 3.7, 0.3, 0.62], [2.3, 3.45, 0.2, 0.42], [1.55, 3.4, 0.5, 0.42], [1.95, 4.2, 0.2, 0.36]]) ball(b, x, y, z, r, '#f3f0ff', 0.25);
  for (const [x, z, c] of [[-1.8, 0.9, '#f3f0ff'], [-2.0, -0.4, '#c9d8ff'], [1.7, -1.3, '#ffd9e6']]) {
    b.lathe(x, z, [{ y: 0, r: 0.42, color: '#a87c50' }, { y: 0.55, r: 0.6, color: '#c79a62' }], 8);
    for (let i = 0; i < 3; i++) ball(b, x + rand.range(-0.25, 0.25), 0.68 + i * 0.12, z + rand.range(-0.25, 0.25), 0.3, c, 0.2);
  }
}
function cloudWheel() {
  return [{ at: [0, 3.15, 0], spin: ['x', 0.55], make: () => {
    const b = new Builder();
    const n = 20;
    const p = (i, r, x) => [x, Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r];
    for (let i = 0; i < n; i++) {
      for (const [r, x, q, y] of [[1.95, -0.16, 1.95, 0.16], [1.95, 0.16, 1.65, 0.16], [1.65, 0.16, 1.65, -0.16], [1.65, -0.16, 1.95, -0.16]]) b.quad(p(i, r, x), p(i + 1, r, x), p(i + 1, q, y), p(i, q, y), i % 2 ? '#c98a52' : '#b0743f');
    }
    for (let i = 0; i < n; i += 2.5) for (const x of [-0.05, 0.05]) b.quad(p(i - 0.9, 0.3, x), p(i + 0.9, 0.3, x), p(i + 0.16, 1.7, x), p(i - 0.16, 1.7, x), CREAM);
    b.box(0, -0.28, 0, 0.6, 0.56, 0.56, '#e6b64e');
    // Le fil, encore un peu brumeux
    for (let i = 0; i < n; i++) b.quad(p(i, 2.02, -0.08), p(i + 1, 2.02, -0.08), p(i + 1, 2.02, 0.08), p(i, 2.02, 0.08), '#f3f0ff', 0.5);
    return b.build();
  } }];
}

function refuge(b) {
  b.box(0, 0, 0, 3.5, 1.1, 2.6, STONE);
  for (const [x, y, s] of [[-1.3, 0.3, 1], [0.9, 0.6, 1], [-0.5, 0.7, -1], [1.2, 0.2, -1]]) b.box(x, y, s * 1.31, 0.6, 0.3, 0.06, shade(STONE, 0.84));
  b.box(0, 1.1, 0, 3.7, 1.7, 2.7, PINE);
  for (const y of [1.5, 1.95, 2.4]) for (const s of [-1, 1]) b.box(0, y, s * 1.36, 3.7, 0.07, 0.04, shade(PINE, 0.78));
  gable(b, 3.9, 3.2, 2.8, 1.75, '#7d4f33', 0.45);
  gable(b, 3.9, 3.0, 2.98, 1.72, SNOW, 0.4);
  gableEnds(b, 3.7, 2.7, 2.8, 1.65, PINE);
  // Volets rouges, balcon fleuri
  for (const x of [-1.15, 1.15]) {
    pane(b, x, 1.55, 1.38, 0.55, 0.7);
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(x + s * 0.42, 1.5, q * 1.4, 0.24, 0.8, 0.06, '#c8443a');
  }
  b.box(0, 1.15, 1.72, 3.3, 0.1, 0.7, '#8a5a34');
  b.box(0, 1.6, 2.04, 3.3, 0.1, 0.07, '#8a5a34');
  for (let i = 0; i <= 8; i++) b.box(-1.6 + i * 0.4, 1.2, 2.04, 0.09, 0.45, 0.07, '#a87048');
  for (let i = 0; i < 7; i++) b.box(-1.35 + i * 0.45, 1.68, 2.06, 0.26, 0.2, 0.22, i % 2 ? '#ff6f61' : '#ffd0dc');
  b.box(0, 0, 1.33, 0.72, 1.0, 0.08, '#5b3a24');
  b.box(0, 1.35, 1.38, 0.62, 1.1, 0.06, WARM, { glow: 0.8 });
  b.box(1.15, 3.4, -0.3, 0.55, 2.3, 0.55, STONE, { topColor: DARK });
  // La luge et la réserve de bûches
  for (let i = 0; i < 6; i++) b.box(-2.05, 0.05 + (i % 3) * 0.26, -0.5 + Math.floor(i / 3) * 0.55, 0.5, 0.22, 0.45, i % 2 ? '#a87048' : '#c08a58');
}

const CABLE = { from: [0, 4.15, 0.9], to: [0, -8.4, 23] }; // les câbles plongent sous les nuages
function cableStation(b) {
  b.box(0, 0, -0.3, 3.0, 0.5, 2.8, STONE);
  for (const x of [-1.25, 1.25]) for (const z of [-1.4, 0.8]) b.box(x, 0.5, z, 0.28, 3.5, 0.28, '#7d4f33');
  b.box(0, 0.5, -1.0, 2.5, 2.3, 1.3, '#d9543f');
  b.box(0, 2.8, -1.0, 2.6, 0.12, 1.4, CREAM);
  for (const x of [-0.75, 0.75]) pane(b, x, 1.3, 0, 0.5, 0.7);
  for (const x of [-0.7, 0.7]) b.box(x, 1.3, -0.33, 0.55, 0.75, 0.06, WARM, { glow: 1 });
  gable(b, 3.1, 3.0, 4.0, 1.1, '#46608c', 0.3);
  gable(b, 3.1, 2.8, 4.14, 1.08, SNOW, 0.25);
  // La grande poulie et ses deux câbles
  b.box(0, 3.7, 0.9, 2.2, 0.2, 0.2, DARK);
  for (const x of [-0.62, 0.62]) {
    const [p, q] = [[x, CABLE.from[1], CABLE.from[2]], [x, CABLE.to[1], CABLE.to[2]]];
    b.quad([p[0] - 0.05, p[1], p[2]], [p[0] + 0.05, p[1], p[2]], [q[0] + 0.05, q[1], q[2]], [q[0] - 0.05, q[1], q[2]], '#39405a');
    b.quad([p[0], p[1] - 0.05, p[2]], [p[0], p[1] + 0.05, p[2]], [q[0], q[1] + 0.05, q[2]], [q[0], q[1] - 0.05, q[2]], '#39405a');
    ball(b, x, 4.0, 0.9, 0.24, '#e6b64e');
  }
  // Un pylône, à mi-pente
  b.quad([-0.75, -5, 8.2], [0.75, -5, 8.2], [0.35, 0.1, 8.05], [-0.35, 0.1, 8.05], '#6b7394');
  b.box(0, 0.0, 8.05, 1.7, 0.16, 0.2, '#6b7394');
}
function cableCar() {
  const cabin = (color) => () => {
    const b = new Builder();
    b.box(0, -0.9, 0, 0.09, 0.95, 0.09, DARK);
    b.box(0, -2.0, 0, 1.05, 1.15, 1.5, color, { topColor: CREAM });
    for (const s of [-1, 1]) {
      b.box(s * 0.53, -1.6, 0, 0.05, 0.5, 1.15, WARM, { glow: 1 });
      b.box(0, -1.6, s * 0.76, 0.7, 0.5, 0.05, WARM, { glow: 1 });
    }
    b.box(0, -0.86, 0, 0.75, 0.12, 1.15, DARK);
    return b.build();
  };
  const path = [CABLE.to[0], (CABLE.to[1] - CABLE.from[1]) * 0.8, (CABLE.to[2] - CABLE.from[2]) * 0.8];
  const down = path.map((v) => -v);
  return [
    { at: [-0.62, CABLE.from[1], CABLE.from[2]], glide: [path, 0.17], light: [1, 0.8, 0.45], make: cabin('#d9543f') },
    { at: [0.62, CABLE.from[1] + path[1], CABLE.from[2] + path[2]], glide: [down, 0.17], light: [1, 0.8, 0.45], make: cabin('#46608c') },
  ];
}

function aerie(b, rand) {
  // Un piton, un nid, et la lentille d'autrefois
  b.lathe(0, 0, [{ y: -0.4, r: 1.7, color: '#5b617e' }, { y: 1.4, r: 1.15, color: '#727a98' }, { y: 2.9, r: 0.85, color: STONE }, { y: 3.3, r: 1.05, color: '#aab0c6' }], 8, { noise: 0.16, rand });
  const r = 1.45;
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4;
    const k = 0.75 + (i % 5) * 0.07;
    b.place([Math.cos(a) * r * k, 3.3 + (i % 3) * 0.17, Math.sin(a) * r * k], a + 1.4 + rand.range(-0.3, 0.3), () => b.box(0, 0, 0, 1.15, 0.14, 0.14, rand.pick(['#8a6242', '#a87c50', '#6d4c37'])));
  }
  for (const [x, z] of [[-0.25, 0.1], [0.32, -0.2]]) b.lathe(x, z, [{ y: 3.4, r: 0.18, color: CREAM }, { y: 3.65, r: 0.3, color: '#fbf4e2' }, { y: 4.0, r: 0.22, color: CREAM }, { y: 4.2, r: 0.03, color: CREAM }], 7);
  b.place([1.5, 0.2, 1.0], 0.5, () => {
    b.lathe(0, 0, [{ y: 0, r: 0.5, color: '#b8862e' }, { y: 0.35, r: 0.35, color: '#e6b64e' }], 8);
    for (let i = 0; i < 3; i++) b.lathe(0, 0, [{ y: 0.4 + i * 0.42, r: 0.42 + (i === 1 ? 0.16 : 0), color: '#a8dcf0', glow: 0.45 }, { y: 0.78 + i * 0.42, r: 0.42 + (i === 1 ? 0.16 : 0), color: '#d9f4ff', glow: 0.45 }], 9);
  });
}
function eagles() {
  const eagle = (far, high, lean) => () => {
    const b = new Builder();
    b.place([far, high, 0], -Math.PI / 2, () => {
      b.box(-0.1, 0, 0, 1.1, 0.34, 0.4, '#6b4a34', { shift: 0.05 });
      b.box(0.6, 0.12, 0, 0.42, 0.32, 0.3, '#fbf4e2');
      b.box(0.86, 0.12, 0, 0.2, 0.14, 0.12, '#f2b43c');
      b.quad([-0.6, 0.12, -0.14], [-0.6, 0.12, 0.14], [-1.2, 0.16, 0.34], [-1.2, 0.16, -0.34], '#fbf4e2');
      for (const s of [-1, 1]) {
        const up = 0.45 + s * lean;
        b.quad([0.3, 0.26, s * 0.18], [-0.42, 0.26, s * 0.18], [-0.36, up, s * 1.25], [0.34, up, s * 1.25], '#7d583d');
        b.tri([0.34, up, s * 1.25], [-0.36, up, s * 1.25], [-0.3, up + s * lean + 0.12, s * 2.1], '#4d3527');
      }
    });
    return b.build();
  };
  return [{ at: [0, 0, 0], spin: ['y', 0.42], make: eagle(4.4, 6.6, 0.14) }, { at: [0, 0, 0], spin: ['y', -0.3], make: () => eagle(-3.2, 8.4, -0.12)() }];
}
