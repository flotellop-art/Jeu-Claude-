// Le cabinet de curiosités : chaque navire, chaque bête et chaque chose de la mer, seul en scène, à regarder de près.
// Une scène est une vraie nuit, vidée, où une seule chose prend la pose. Rien n'y suit les règles du jeu.
import { Night, BOMB_TIME } from './sim.js';
import { SHIPS } from './nights.js';
import { FLEET } from './fleet.js';
import { modsFrom } from './upgrades.js';
import { boundsFor } from './space.js';
import { addBell, addRoof } from './tides.js';
import { addVent } from './sky.js';
import { addMire } from './dunes.js';
import { WARN } from './mirror.js';
import { tailOf } from './bosses.js';
import { CALL, KNOCK, MIRAGES } from './monsters.js';
import { addGear } from './gears.js';
import { leapAt } from './oddkit.js';
import { BEAT, glintsOf } from './pastimes.js';

// La ronde que font les nageurs, à l'est de l'île. Les autres se tiennent en son point de départ :
// de là, on a le phare derrière la pièce et le soleil dans le dos.
const RING = { x: 48, y: 30, r: 22 };
const START = -Math.PI / 2;
const HOME = { x: RING.x, y: RING.y - RING.r };
const cycle = (t, of) => (t % of) / of;
// Un va-et-vient : monte, tient, redescend.
const swell = (t, of) => Math.min(1, Math.max(0, 1.6 * Math.sin((t / of) * Math.PI * 2 - 1)));

// --- Les navires -------------------------------------------------------------------

const sail = (type, speed = SHIPS[type]?.speed ?? 5) => ({
  put: (n) => n.spawnShip(type, { ...HOME, h: 0, quiet: true, with: { state: 'dock', air: n.plan.air ? {} : null } }),
  poses: [
    { name: 'En route', v: speed },
    { name: 'À l’arrêt', cue: () => ({ type: 'corne', kind: type }) },
  ],
});
const inFog = { name: 'Dans les nuages', v: 3, set: (s) => Object.assign(s, { state: 'sail', alt: 0, fog: 1 }) };
const flying = (type) => {
  const show = sail(type);
  return { ...show, poses: [...show.poses, inFog] };
};

// Un jouet : sa clé se détend, puis la lumière la remonte.
const toy = (type) => {
  const show = sail(type);
  const wound = (spring, bright) => ({ state: 'sail', entered: true, spring, lit: bright });
  return { ...show, poses: [...show.poses,
    { name: 'Son ressort se détend', set: (s, t) => Object.assign(s, wound(Math.max(0, 1 - (t % 7) / 5.5), false)) },
    { name: 'Tu le remontes', cue: () => ({ type: 'retend' }), set: (s, t) => Object.assign(s, wound(Math.min(1, (t % 3) / 2), t % 3 < 2)) },
  ] };
};

// Le cadre : largeur, hauteur, et hauteur où regarder.
const ship = (id, sea, [wide, tall, eye], note, show = sail(id)) => ({ id, room: 'navires', sea, name: SHIPS[id].name, note, wide, tall, eye, ...show });

const NAVIRES = [
  ship('barque', 'cap', [9, 8, 2.8], 'Douze planches, une voile de poche et beaucoup d’optimisme. C’est toujours elle qui arrive la première.'),
  ship('voilier', 'cap', [11, 14, 5], 'Rapide et susceptible. Il vire au moindre souffle, et à la moindre remarque.'),
  ship('cargo', 'cap', [15, 11, 3], 'Il tourne comme une armoire. Sa coque épaisse lui pardonne un récif, pas deux.'),
  ship('paquebot', 'cap', [17, 12, 3.6], 'Trois cents passagers, un orchestre, et des virages qu’il faut commencer la veille.'),
  ship('canot', 'cap', [7, 6, 1.8], 'Ce qui reste d’un navire quand on a de la chance. Ramène-le vite : il prend l’eau.'),
  ship('fantome', 'cap', [11, 14, 5], 'Personne à la barre, un fanal vert, et toujours pressé d’arriver. Surtout, ne le laisse pas accoster.', {
    put: (n) => n.spawnShip('fantome', { ...HOME, h: 0, quiet: true, with: { state: 'dock' } }),
    poses: [
      { name: 'En route', v: 3.5 },
      { name: 'Il se dissipe', v: 2, set: (s, t) => (s.hp = 2.4 * (1 - swell(t, 6))) },
    ],
  }),
  ship('souveraine', 'cap', [24, 17, 5.4], 'Elle ne sort que les grandes nuits. Deux mille passagers, quatre orchestres, et trente navires qui lui ouvrent la route.'),
  ship('corbin', 'cap', [16, 19, 7], 'Il manquait à l’appel depuis très longtemps. Tu l’as ramené.'),
  ship('briseglace', 'glace', [14, 10, 3], 'Il passe à travers les icebergs. Il ne les contourne que par politesse.'),
  ship('pirogue', 'feu', [9, 11, 3.8], 'Taillée dans un seul arbre. Elle se faufile partout, même là où tu n’avais rien demandé.'),
  ship('jonque', 'feu', [13, 14, 4.6], 'Des voiles en éventail et une cale pleine de thé. Lourde, solide, jamais pressée.'),
  ship('thonier', 'ys', [12, 14, 5], 'Deux perches, dix lignes, et un capitaine qui jure en breton quand la marée descend.'),
  ship('ballon', 'ciel', [9, 13, 6.6], 'Il va où va le vent, et prétend que c’était prévu.', flying('ballon')),
  ship('avion', 'ciel', [11, 8, 4.8], 'De la toile, du fil de fer et une hélice. Le plus rapide du ciel, et le seul qui plane.', flying('avion')),
  ship('dirigeable', 'ciel', [14, 12, 6.8], 'Une baleine avec un moteur. Il monte lentement, tourne lentement, et arrive content.', flying('dirigeable')),
  ship('palace', 'ciel', [18, 14, 7], 'Quarante chambres, un piano, et la meilleure vue du monde. Il faut juste éviter de l’approcher de trop près.', flying('palace')),
  ship('felouque', 'sable', [12, 14, 5], 'Une voile, quatre roues et un vieux cousin à la barre. Elle n’a jamais vu la mer, et elle en parle très bien.'),
  ship('char', 'sable', [12, 13, 4.6], 'Trois roues, une voile, et personne pour freiner. Le plus rapide des dunes, surtout dans les descentes.'),
  ship('roulotte', 'sable', [12, 11, 3.8], 'On y vend des casseroles, on y lit l’avenir, et on y dort à neuf. Elle ne s’arrête que pour le thé.'),
  ship('serail', 'sable', [18, 15, 5.4], 'Une auberge qui en avait assez d’attendre les clients. Alors elle a fait monter des roues, et elle va les chercher.'),
  ship('gondole', 'miroir', [13, 8, 2.4], 'Laquée de noir et de rouge. Le gondolier salue toujours deux fois : une pour toi, une pour l’autre toi.'),
  ship('aviron', 'miroir', [14, 5, 1.2], 'Huit rameurs qui respirent ensemble, et un barreur qui crie pour neuf. Ils s’entraînent pour une course annulée.'),
  ship('catamaran', 'miroir', [14, 15, 5.6], 'Deux coques, pour ne pas s’ennuyer. Quand l’une a peur, l’autre la rassure.'),
  ship('opera', 'miroir', [19, 16, 5.4], 'Trois cents fauteuils, un lustre et une diva. On y joue le même air depuis toujours, à l’endroit puis à l’envers.'),
  ship('ferblanc', 'meca', [12, 8, 2.4], 'Peint à la main, monté de travers, increvable. Il fait le tour du bassin, puis il attend qu’on s’occupe de lui.', toy('ferblanc')),
  ship('grenouille', 'meca', [10, 9, 2.6], 'Elle ne navigue pas, elle saute. On lui a expliqué la différence. Elle a sauté.', toy('grenouille')),
  ship('tortillard', 'meca', [16, 9, 2.6], 'Une locomotive qui a demandé la mer. Il suit des rails que personne d’autre ne voit, et siffle dans les virages.', toy('tortillard')),
  ship('boite', 'meca', [17, 14, 4.8], 'Un couvercle étoilé, un sapin, et trente-deux notes. Quand le ressort faiblit, la valse devient une berceuse.', toy('boite')),
];

// --- Les bêtes ---------------------------------------------------------------------

// `more` : ce que la bête a en propre. `lure` : où est la lampe, si ce n'est pas sur elle.
// Elle est toujours assez vieille pour être tout à fait sortie de l'eau.
const beast = (id, sea, name, [wide, eye], note, poses, more = {}, lure) => ({
  id, room: 'betes', sea, name, note, wide, tall: wide * 0.8, eye, poses, lure,
  put: (n) => Object.assign(n.spawnFoe(id, { hp: 1 }), { ...HOME, h: 0, hp: 1, maxHp: 1, age: 9, life: 9, ...more }),
});
const lit = (name, set, v = 0) => ({ name, v, set: (f, t, n) => ((f.lit = true), set?.(f, t, n)) });
// Un jouet au bout d'un aimant, à `far` de lui.
const tug = (n, f, pull, far) => {
  const s = n.ships[0] ?? n.spawnShip('ferblanc', { ...HOME, h: -0.5, quiet: true, with: { state: 'sail', entered: true, v: 0, spring: 1 } });
  Object.assign(s, { x: f.x + far * 0.86, y: f.y + far * 0.5 });
  f.pull = pull;
};
// Elle s'use dans la lumière, puis se reforme.
const fades = (f, t) => (f.hp = 1 - 0.75 * swell(t, 5));

const BETES = [
  beast('ombre', 'cap', 'Ombre', [9, 1.6], 'On ne sait pas ce que c’est. On sait seulement que ça a faim, et que ça déteste la lumière.', [
    { name: 'Elle rôde', v: 5 }, lit('Dans la lumière', fades, 1.4),
  ]),
  beast('phalene', 'cap', 'Phalène', [8, 4.4], 'Un papillon grand comme une voile. Elle ne te veut aucun mal : elle aime trop ta lampe, c’est tout.', [
    { name: 'Elle vole', v: 7 }, lit('Dans la lumière', null, 4),
  ], { phase: 0 }),
  beast('feu', 'cap', 'Feu follet', [12, 3.6], 'Il danse au-dessus d’un récif et se fait passer pour un port. Les marins fatigués tombent toujours dans le panneau.', [
    { name: 'Il attire' }, lit('Dans la lumière', fades),
  ]),
  beast('kraken', 'cap', 'Kraken', [16, 4.6], 'Personne n’a jamais vu le reste. À en juger par les bras, personne n’y tient.', [
    { name: 'Il surgit', cue: () => ({ type: 'kraken' }), set: (f) => (f.state = 'up') },
    { name: 'Il tient une barque', cue: () => ({ type: 'gronde' }), set: (f, t, n) => {
      [f.state, f.prey] = ['up', 1];
      if (!n.ships.length) n.spawnShip('barque', { ...HOME, h: 0.6, quiet: true, with: { state: 'dock', held: f.id } });
    } },
    { name: 'L’eau bouillonne', set: (f) => (f.state = 'bubble') },
  ], { state: 'up', prey: 0 }),
  beast('givre', 'glace', 'Givre', [8, 3.2], 'Un flocon qui a mal tourné. Il souffle sur un navire, et le navire devient une boule à neige.', [
    { name: 'Il flotte', v: 2 }, lit('Dans la lumière', fades),
    { name: 'Un navire pris', cue: () => ({ type: 'gel' }), set: (f, t, n) => {
      Object.assign(f, { x: HOME.x + 5, y: HOME.y - 5 });
      if (!n.ships.length) n.spawnShip('barque', { ...HOME, h: 0.6, quiet: true, with: { frozen: 5, lost: 0, v: 0 } });
    } },
  ]),
  beast('narval', 'glace', 'Narvals', [14, 0.8], 'Ils chargent par trois, en ligne, sans regarder. Entre eux, ils appellent ça une course.', [
    { name: 'Ils prennent leur élan', set: (f, t) => Object.assign(f, { state: 'mark', t: 3.4 * (1 - cycle(t, 3.4)) }) },
    { name: 'Ils chargent', v: 22, cue: () => ({ type: 'ruee' }), set: (f) => (f.state = 'rush') },
  ], { state: 'mark', t: 3.4 }),
  beast('pirate', 'feu', 'Pirates', [13, 3.8], 'Des lunettes noires, et la vue basse. Dans la lumière, ils foncent tout droit : à toi de choisir sur quoi.', [
    { name: 'En maraude', v: 5 }, lit('Éblouis', null, 7),
  ]),
  beast('meduse', 'feu', 'Méduse', [10, 1.6], 'Elle boit la lumière, et la rend d’un seul coup. C’est la seule qu’il vaut mieux laisser dans le noir.', [
    { name: 'Elle dérive', v: 1 },
    { name: 'Elle se charge', set: (f, t) => (f.charge = cycle(t, 3)) },
  ], { charge: 0, rest: 0 }),
  beast('ermite', 'ys', 'Ermite', [11, 3.4], 'Il a emménagé dans une maison d’Ys. Il a gardé les rideaux. Au moindre rayon, il ferme les volets.', [
    { name: 'Il déménage', v: 2, set: (f) => (f.tuck = 0) },
    { name: 'Il rentre chez lui', set: (f, t) => ((f.lit = true), (f.tuck = Math.min(1, t * 3))) },
  ], { tuck: 0 }),
  beast('sirene', 'ys', 'Sirène', [8.5, 4], 'Elle chante juste, c’est bien le problème. Même ta lampe tourne la tête.', [
    { name: 'Elle écoute', set: (f) => (f.song = 0) },
    { name: 'Elle chante', cue: () => ({ type: 'chant' }), set: (f) => (f.song = 1) },
  ], { song: 0 }, [6, 6]),
  beast('murene', 'ys', 'Murène', [14, 2.6], 'Locataire du dernier étage. Elle ne sort que pour les visites, et les visites ne ressortent pas.', [
    { name: 'Elle guette', set: (f) => Object.assign(f, { state: 'guet', x: f.home.x, y: f.home.y }) },
    { name: 'Elle vise', cue: () => ({ type: 'guette' }), set: (f, t) => Object.assign(f, { state: 'vise', t: 1.15 * (1 - cycle(t, 1.6)), x: f.home.x, y: f.home.y }) },
    { name: 'Elle bondit', cue: () => ({ type: 'bond' }), set: (f, t) => {
      const far = 15 * Math.max(0, Math.sin(cycle(t, 2.4) * Math.PI * 1.5));
      Object.assign(f, { state: 'bond', x: f.home.x + Math.cos(f.h) * far, y: f.home.y + Math.sin(f.h) * far });
    } },
  ], { home: { ...HOME }, h: 0.5, state: 'guet', t: 1 }),
  beast('pie', 'bout', 'Pie de nuit', [9, 5], 'Tout ce qui brille est à elle. Elle a une collection de lanternes que personne n’a encore trouvée.', [
    { name: 'Elle cherche', v: 8, set: (f) => (f.loot = 0) },
    { name: 'Elle a volé', v: 9, cue: () => ({ type: 'vol' }), set: (f) => (f.loot = 1) },
  ], { loot: 0 }),
  beast('oubli', 'bout', 'Oubli', [18, 1], 'Une tache de rien. On y entre avec un cap, on en sort sans savoir ce qu’on était venu… quoi, déjà ?', [
    { name: 'Il s’étale' }, lit('Dans la lumière', (f, t) => (f.r = 7 - 3.5 * swell(t, 5))),
  ], { r: 7 }),
  beast('nimbe', 'ciel', 'Nimbe', [10, 5.8], 'Un petit nuage gris qui cherche un ami. Quand il en trouve un, il pleure dessus de joie.', [
    { name: 'Il cherche', v: 3, set: (f) => (f.over = 0) },
    { name: 'Il a trouvé', cue: () => ({ type: 'averse' }), set: (f, t, n) => {
      f.over = (n.ships[0] ?? n.spawnShip('ballon', { ...HOME, h: 0, quiet: true, with: { state: 'dock' } })).id;
    } },
    lit('Dans la lumière', fades),
  ], { over: 0 }),
  beast('tonnerre', 'ciel', 'Oiseau-tonnerre', [13, 7.6], 'Il annonce toujours son piqué. Ce n’est pas de la politesse, c’est de l’orgueil.', [
    { name: 'Il plane', v: 8, set: (f) => (f.state = 'plane') },
    { name: 'Il vise', set: (f, t) => Object.assign(f, { state: 'vise', t: 1.35 * (1 - cycle(t, 1.6)) }) },
    { name: 'Il pique', v: 20, cue: () => ({ type: 'pique' }), set: (f) => (f.state = 'pique') },
  ], { state: 'plane', turn: 1, t: 1 }),
  beast('scorpion', 'sable', 'Scorpion', [10, 1.8], 'Il suit les traces au pas de course, persuadé que quelqu’un l’attend au bout. Personne ne l’attend.', [
    { name: 'Il fouille le sable', v: 2.5, set: (f) => (f.run = false) },
    { name: 'Il trotte', v: 9, cue: () => ({ type: 'trotte' }), set: (f) => (f.run = true) },
    lit('Dans la lumière', fades, 1),
  ], { run: false, trail: 0 }),
  beast('djinn', 'sable', 'Djinn', [13, 5.2], 'Un tourbillon qui a de la conversation. Il efface tes traces pour que tu restes écouter la suite.', [
    { name: 'Il danse', v: 3 },
    { name: 'Il balaie les traces', v: 6, cue: () => ({ type: 'efface' }) },
    lit('Dans la lumière', fades, 1),
  ], { rest: 0, swept: 0, turn: 1 }),
  beast('mirage', 'sable', 'Mirage', [12, 4.8], 'Il ressemble à un navire, il roule comme un navire, et il n’y a personne dedans. Ni dehors, d’ailleurs.', [
    { name: 'Il fait semblant', v: 5, set: (f) => (f.look = 'felouque') },
    { name: 'Il change d’avis', v: 4, set: (f, t) => (f.look = MIRAGES[Math.floor(t / 1.8) % MIRAGES.length]) },
    lit('Dans la lumière', fades, 2),
  ], { look: 'felouque', goal: 0, v: 5 }),
  beast('double', 'miroir', 'Double', [13, 2.6], 'Il fait tout comme toi, en plus sombre. Il n’est pas méchant : il voudrait seulement qu’on se touche.', [
    { name: 'Il imite', v: 4 }, lit('Dans la lumière', fades, 2),
  ], { rise: 1, of: 0, look: 'gondole' }),
  beast('gerris', 'miroir', 'Gerris', [10, 1.8], 'Il patine depuis toujours et n’a jamais eu de note. Ta lampe l’agace. Son reflet, en revanche, le brûle.', [
    { name: 'Il s’arrête', set: (f) => Object.assign(f, { state: 'pose', burning: false }) },
    { name: 'Il glisse', v: 15, cue: () => ({ type: 'patine' }), set: (f, t) => Object.assign(f, { state: t % 1.4 < 0.9 ? 'glisse' : 'pose', burning: false }) },
    { name: 'Dans le reflet', set: (f, t) => Object.assign(f, { state: 'pose', burning: true, hp: 1 - 0.7 * swell(t, 5) }) },
  ], { state: 'pose', t: 1, burning: false }),
  beast('marteau', 'miroir', 'Requin-marteau', [13, 2.2], 'Il frappe toujours trois coups. C’est poli, et c’est bien le seul de sa famille.', [
    { name: 'Il cherche', v: 6, set: (f) => (f.state = 'nage') },
    { name: 'Il cogne', every: [KNOCK, (f) => ({ type: 'toc', x: f.x, y: f.y, hits: 1 + (f.hits % 3) })], set: (f, t) => {
      Object.assign(f, { state: 'cogne', across: f.h, hits: Math.floor(t / KNOCK) % 4, t: KNOCK * (1 - cycle(t, KNOCK)) });
    } },
  ], { state: 'nage', hits: 0, t: 1, across: 0 }),
  beast('souris', 'meca', 'Souris mécanique', [9, 2.2], 'Le fromage ne l’intéresse pas. Elle mange les ressorts, par le petit bout, en commençant par le tien.', [
    { name: 'Elle trotte', v: 8, set: (f) => Object.assign(f, { on: 0, force: 1 }) },
    { name: 'Elle ronge un ressort', cue: () => ({ type: 'grignote' }), set: (f, t, n) => {
      const s = n.ships[0] ?? n.spawnShip('ferblanc', { ...HOME, h: 0, quiet: true, with: { state: 'sail', entered: true, v: 0 } });
      s.spring = Math.max(0, 1 - (t % 6) / 5);
      Object.assign(f, { on: s.id, x: HOME.x - 2.2, y: HOME.y, h: 0 });
    } },
    lit('Dans la lumière', fades, 1),
  ], { on: 0, rise: 1, force: 1, rest: 0 }),
  beast('aimant', 'meca', 'Aimant', [16, 3], 'Il attire tout le monde et ne garde personne. La lumière lui fait perdre le nord, et il rend tout d’un coup.', [
    { name: 'Il attire', cue: () => ({ type: 'attire' }), set: (f, t, n) => tug(n, f, 1, 8.5 - 3.5 * swell(t, 6)) },
    { ...lit('Dans la lumière', (f, t, n) => tug(n, f, -1, 5 + 4.5 * swell(t, 6))) },
  ], { pull: 1, caught: 0 }),
  beast('coucou', 'meca', 'Coucou', [14, 3.6], 'Il annonce l’heure à coups de bec. Il se trompe souvent d’heure, et jamais de navire.', [
    { name: 'La porte est close', set: (f) => Object.assign(f, { state: 'ferme', out: 0, t: 1 }) },
    { name: 'Elle s’ouvre', cue: () => ({ type: 'ouvre' }), set: (f, t) => Object.assign(f, { state: 'ouvre', out: 0, t: CALL * (1 - cycle(t, CALL * 1.4)) }) },
    { name: 'L’oiseau jaillit', every: [1.5, (f) => ({ type: 'coucou', x: f.x, y: f.y })], cue: () => ({ type: 'coucou' }), set: (f, t) => Object.assign(f, { state: 'bondit', out: 0.42 * Math.max(0, Math.sin(cycle(t, 1.5) * Math.PI * 1.6)), t: 0.2 }) },
  ], { rise: 1, state: 'ferme', out: 0, t: 1, wheel: 1 }),
];

// --- Les maîtres -------------------------------------------------------------------

const master = (id, sea, name, [wide, eye, tall = wide * 0.8], note, poses, more = {}) => ({
  id, room: 'maitres', sea, name, note, wide, tall, eye, poses,
  put: (n) => Object.assign(n.spawnFoe(id), { ...HOME, h: 0, rage: false, burned: false, aim: { ...HOME }, ...more }),
});
const dazed = (more) => ({ name: 'Sonné', cue: () => ({ type: 'blesse' }), set: (b, t) => Object.assign(b, { state: 'stun', lit: t % 5 > 3.4, ...more }) });
// Sa trace le suit : pour un serpent posé d'un coup sur la ronde, il faut l'inventer.
const coil = (gap = 1, count = 50) => Array.from({ length: count }, (_, i) => {
  const a = START - ((i + 1) * gap) / RING.r;
  return { x: RING.x + Math.cos(a) * RING.r, y: RING.y + Math.sin(a) * RING.r };
});

// L'image de Narcisse : à côté de lui, ou en face (`front`), les yeux dans les yeux.
const beside = (b, far, front = false) => {
  const a = b.h + (front ? 0 : -Math.PI / 2);
  return { x: b.x + Math.cos(a) * far, y: b.y + Math.sin(a) * far, h: b.h + (front ? Math.PI : 0), lit: false };
};

const ticking = (b, state, a) => {
  b.hands.forEach((k, i) => Object.assign(k, { a: a * (i ? 0.4 : 1) - 1.2 + i * 2, reach: 0, lit: false, strain: 0 }));
  return Object.assign(b, { state, open: 0, waves: [] });
};

const MAITRES = [
  master('leviathan', 'cap', 'Le Léviathan', [28, 2.4], 'Il était là avant le phare. La première nuit où quelqu’un a allumé une lampe, il a ouvert un œil.', [
    { name: 'Il nage', v: 9, set: (b) => (b.state = 'swim') },
    { name: 'Il vise', cue: () => ({ type: 'gronde' }), set: (b) => Object.assign(b, { state: 'aim', aim: { x: b.x + Math.cos(b.h) * 40, y: b.y + Math.sin(b.h) * 40 } }) },
    { name: 'Il charge', v: 26, cue: () => ({ type: 'rugit' }), set: (b) => (b.state = 'charge') },
    dazed(),
  ], { trail: coil() }),
  master('baleine', 'glace', 'La Baleine blanche', [23, 2.6], 'Elle a renversé onze navires et chanté pour un douzième. On n’a jamais su ce qu’il avait de plus.', [
    { name: 'Elle fait surface', v: 5, cue: () => ({ type: 'surgit' }), set: (b) => (b.state = 'float') },
    { name: 'Elle nage dessous', v: 8, set: (b) => (b.state = 'dive') },
    { name: 'Elle remonte', set: (b, t) => Object.assign(b, { state: 'rise', t: 1.45 * (1 - cycle(t, 1.45)) }) },
    dazed(),
  ]),
  master('tortue', 'feu', 'La Tortue-volcan', [23, 3.6], 'Trois villages ont vécu sur son dos sans le savoir. Elle les a prévenus longtemps à l’avance, à sa façon.', [
    { name: 'Elle nage', v: 4, set: (b) => (b.state = 'swim') },
    { name: 'Son cratère s’ouvre', cue: () => ({ type: 'gronde' }), set: (b, t) => Object.assign(b, { state: 'erupt', lit: t % 5 > 3.4 }) },
    dazed(),
  ]),
  master('ermitage', 'ys', 'L’Ermite d’Ys', [23, 8.5, 26], 'Quand la ville a coulé, tout le monde est parti. Lui a pris la cathédrale.', [
    { name: 'Il marche', v: 3, set: (b) => Object.assign(b, { state: 'marche', deep: false }) },
    { name: 'Il lève la pince', cue: () => ({ type: 'leve' }), set: (b, t) => Object.assign(b, { state: 'leve', t: 1.8 * (1 - cycle(t, 2.2)), aim: { x: b.x + Math.cos(b.h) * 13, y: b.y + Math.sin(b.h) * 13 } }) },
    { name: 'Il rentre', cue: () => ({ type: 'rentre' }), set: (b) => (b.state = 'coquille') },
    dazed(),
  ]),
  master('tour', 'bout', 'Le Phare noir', [27, 8.6, 32], 'Un phare qui éteint. Quelqu’un l’a bâti, quelqu’un l’a gardé, et personne n’a osé demander pourquoi.', [
    { name: 'Il veille', set: (b, t) => Object.assign(b, { state: 'watch', blind: 0, a: 1.2 + t * 0.35 }) },
    { name: 'Les brasiers prennent', cue: () => ({ type: 'brasier' }), set: (b, t, n) => {
      Object.assign(b, { state: 'watch', blind: 1 });
      n.fires.forEach((f, i) => Object.assign(f, { on: t % 9 > 2 + i, burn: Math.max(0, Math.min(1, (t % 9) - 1 - i)) }));
    } },
    { name: 'Il se fend', cue: () => ({ type: 'fendu' }), set: (b, t) => Object.assign(b, { state: 'stun', lit: t % 5 > 3.4 }) },
  ], { a: 1.2, blind: 0 }),
  master('nuee', 'ciel', 'Barbe-d’Orage', [24, 6.4], 'Il a grondé le premier ballon pour son bruit. Depuis, il gronde tout le monde, par principe.', [
    { name: 'Il dérive', v: 4, set: (b) => (b.state = 'derive') },
    { name: 'Il charge', cue: () => ({ type: 'gronde' }), set: (b, t) => Object.assign(b, { state: 'charge', t: 2.1 * (1 - cycle(t, 2.4)), aim: { x: b.x - 8, y: b.y + 15 } }) },
    { name: 'Il souffle', cue: () => ({ type: 'bourrasque' }), set: (b) => Object.assign(b, { state: 'souffle', look: 1.3 }) },
    dazed(),
  ], { look: 1.3 }),
  master('ver', 'sable', 'Mille-Anneaux', [27, 2.6], 'Une anguille qui a manqué la dernière marée. Elle a gardé un peu d’eau pour elle, et beaucoup de rancune.', [
    { name: 'Il rampe', v: 8, set: (b) => Object.assign(b, { state: 'rampe', under: 0, tail: tailOf(b), tailLit: false }) },
    { name: 'Il ouvre la gueule', v: 1, cue: () => ({ type: 'gueule' }), set: (b, t) => Object.assign(b, { state: 'gueule', t: 1.65 * (1 - cycle(t, 2)), aim: { x: b.x + Math.cos(b.h) * 14, y: b.y + Math.sin(b.h) * 14 }, tail: tailOf(b), under: 0 }) },
    { name: 'Son dernier anneau luit', v: 3, set: (b, t) => Object.assign(b, { state: 'rampe', under: 0, tail: tailOf(b), tailLit: true, burnt: 1.6 * swell(t, 4) }) },
    { name: 'Il s’enfonce', v: 9, cue: () => ({ type: 'fouit' }), set: (b, t) => Object.assign(b, { state: 'fouit', under: swell(t, 6), tail: tailOf(b), tailLit: false }) },
  ], { trail: coil(0.5, 110), gap: 0.5, shy: 0, dazzle: 0, burnt: 0, under: 0 }),
  master('narcisse', 'miroir', 'Narcisse', [27, 4.6], 'Il s’est penché une fois pour boire. C’était il y a mille ans, et il n’a toujours pas bu.', [
    { name: 'Il glisse', v: 6, set: (b) => Object.assign(b, { state: 'glisse', wing: 0, up: 0, image: beside(b, 9) }) },
    { name: 'Il se regarde', cue: () => ({ type: 'mire' }), set: (b, t) => Object.assign(b, { state: 'mire', wing: 0, up: 0, image: beside(b, 11, true), burnt: 0.7 * swell(t, 6) }) },
    { name: 'Il lève les ailes', cue: () => ({ type: 'ailes' }), set: (b, t) => Object.assign(b, { state: 'battement', up: 0, t: 1.5 * (1 - cycle(t, 2)), wing: Math.max(0.2, cycle(t, 2)), image: beside(b, 9) }) },
    { name: 'Il s’envole', v: 17, cue: () => ({ type: 'essor' }), set: (b, t) => Object.assign(b, { state: 'essor', wing: 1, up: 0.35 + 0.65 * swell(t, 5), image: beside(b, 11) }) },
  ], { wing: 0, up: 0, burnt: 0, dazzle: 0, both: false, image: { ...HOME, h: 0, lit: false } }),
  // Ici, ses grandes aiguilles restent rentrées : on les voit tourner sur le cadran.
  master('minuit', 'meca', 'Minuit', [23, 7.4, 21], 'L’horloger l’a réglée pour que la nuit ne finisse jamais. Elle a toujours été ponctuelle, et c’est tout le problème.', [
    { name: 'Elle compte', set: (b, t) => ticking(b, 'marche', t * 0.5) },
    { name: 'Elle sonne', cue: () => ({ type: 'sonne' }), every: [4, (b) => ({ type: 'sonne', x: b.x, y: b.y })], set: (b, t) => Object.assign(ticking(b, 'marche', t * 0.5), { waves: [{ r: cycle(t, 4) * 60 }] }) },
    { name: 'Son ressort a lâché', cue: () => ({ type: 'craque' }), set: (b, t) => Object.assign(ticking(b, 'ouvert', 0.6), { open: Math.min(1, t * 2), lit: t % 5 > 3.4 }) },
  ], { waves: [], open: 0, way: 1, dazzle: 0 }),
];

// Une ligne brisée, d'un bord à l'autre de la vitrine.
const FAULT = [0.6, -0.5, 1.1, 0, -1.2, -0.3, 0.9, 0.2, -0.8].map((k, i) => ({ x: HOME.x + (i - 4) * 2.2, y: HOME.y + k }));

// Un pignon tourne sur place, et sa roue tourne dessous.
const rolling = (o, n, t, hold) => {
  for (const q of n.wheels) Object.assign(q, { a: q.way * q.w * t * 1.6, hold: hold ? 2.4 * n.mods.ratchet : 0, lit: hold && q.i === o.wheel, run: hold ? 0 : 1 });
  o.spin = n.wheels[o.wheel].way * t * 0.75;
};

// --- Les choses --------------------------------------------------------------------

const thing = (id, sea, name, [wide, eye, tall = wide * 0.8], note, put, poses = [{ name: '' }]) => ({ id, room: 'choses', sea, name, note, wide, tall, eye, put, poses });

// Un imprévu qui passe, seul en scène : l'objet lui-même, ou le premier de sa bande.
const passing = (type, more) => (n) => {
  const one = { ...HOME, h: 0, ...more };
  n.odd = more.id === undefined ? Object.assign(one, { type }) : { type, list: [one] };
  return one;
};
const SWIMMER = { id: 0, v: 6, r: 1.2, state: 'nage', held: 0 };
const swims = (who) => [{ name: `${who} passe`, v: 6, shot: 2.2, when: (t) => Math.abs(leapAt(t, 0) - 0.22) < 0.03 }, { name: `${who} accompagne`, v: 4, cue: () => ({ type: 'escorte' }), set: (o) => (o.state = 'escorte') }];

const CHOSES = [
  thing('bouteille', 'cap', 'Bouteille à la mer', [7, 1], 'Quelqu’un écrit, quelqu’un lit. Entre les deux, il y a la mer, et maintenant il y a toi.', (n) => (n.bottle = { ...HOME, t: 30, held: 0 }), [
    { name: 'Elle flotte' }, { name: 'Tu la repêches', cue: () => ({ type: 'lettre' }), set: (o, t) => (o.held = 0.9 * cycle(t, 1.6)) },
  ]),
  thing('remorqueur', 'cap', 'Le Vaillant', [9, 2], 'Le plus petit bateau du port, et le seul qui n’attend pas qu’on lui demande.', (n) => (n.tug = { ...HOME, h: 0, v: 4, r: 1.3, state: 'quai', ship: null }), [
    { name: 'En route', v: 5 }, { name: 'À l’arrêt', cue: () => ({ type: 'appareille' }) },
  ]),
  thing('traineau', 'cap', 'Le traîneau', [16, 5.4], 'Il passe une fois l’an, toujours très vite. Il perd des paquets. On n’a jamais prouvé que c’était un accident.', (n) => (n.sleigh = { ...HOME, side: 1 }), [
    { name: 'Il file', cue: () => ({ type: 'traineau' }) },
  ]),
  thing('canard', 'cap', 'Le canard géant', [15, 3.6, 13], 'Il a rompu ses amarres un soir de kermesse. Depuis, il navigue. On lui a proposé un équipage, il a dit « coin ».', passing('canard', { v: 0, r: 3.4, t: 20, squeak: 0 }), [
    { name: 'Il flotte', v: 2.4 }, { name: 'Il couine', every: [1.7, (o) => ({ type: 'coin', x: o.x, y: o.y })], cue: () => ({ type: 'coin' }), set: (o, t) => (o.squeak = Math.max(0, 0.7 - (t % 1.7))) },
  ]),
  thing('dauphin', 'cap', 'Dauphin', [7.6, 1.5], 'Il connaît le chenal mieux que les pilotes, et il ne se fait payer qu’en compliments.', passing('dauphins', SWIMMER), swims('Il')),
  thing('beluga', 'glace', 'Béluga', [7.6, 1.5], 'Il sourit tout le temps. Les pêcheurs trouvent ça suspect, les enfants non.', passing('dauphins', SWIMMER), swims('Il')),
  thing('oie', 'ciel', 'Oie sauvage', [13, 8.6], 'Elle vole depuis le Nord sans carte, sans phare et sans poser de questions. Elle juge un peu les autres.', passing('dauphins', SWIMMER), swims('Elle')),
  thing('fennec', 'sable', 'Fennec', [8, 1.6], 'Il entend un navire à dix lieues et une boîte de sardines à vingt. Il raccompagne surtout les secondes.', passing('dauphins', SWIMMER), swims('Il')),
  thing('patineur', 'miroir', 'Patineur', [8.5, 2.6], 'Il a appris à patiner ici, où l’on ne tombe jamais seul. Il te fera un signe, et l’autre aussi.', passing('dauphins', SWIMMER), swims('Il')),
  thing('poisson', 'meca', 'Poisson à ressort', [7.6, 1.5], 'Trois tours de clé, et il file tout droit. Au bout, il faut le retourner : les virages n’étaient pas dans la notice.', passing('dauphins', SWIMMER), swims('Il')),
  thing('regate', 'cap', 'Voile de régate', [9, 3.4, 10], 'Deux équipiers, trois mètres de coque et un grand spi. Ils ne savent pas où est l’arrivée, mais ils y vont vite.', passing('regate', { id: 0, spi: 0, v: 5, r: 1.5, held: 0, gust: 0, seen: false }), [
    { name: 'Au large', v: 5, set: (o) => (o.gust = 0) }, { name: 'Dans le vent', v: 9, set: (o) => (o.gust = 1) }, { name: 'Les cinq spis', v: 4, set: (o, t) => Object.assign(o, { gust: 0.3, spi: Math.floor(t / 1.6) % 5 }) },
  ]),
  thing('contrebandier', 'cap', 'Le contrebandier', [11, 1.8, 8], 'Il transporte des choses, d’un endroit à un autre, pour quelqu’un. C’est tout ce qu’il dira.', passing('contrebandier', { v: 8, r: 1.8, held: 0, t: 20, caught: false }), [
    { name: 'Tous feux éteints', v: 8, set: (o) => (o.caught = false) }, { name: 'Coincé', cue: () => ({ type: 'pris' }), set: (o) => (o.caught = true) },
  ]),
  thing('dormeur', 'cap', 'Le dormeur', [10, 2.6, 9], 'Il s’est couché chez lui, un soir de grande marée. Sa maison est restée. On lui rapporte son courrier au réveil.', passing('dormeur', { v: 0, r: 2, wake: 0, up: false }), [
    { name: 'Il ronfle', v: 2, every: [3.4, (o) => ({ type: 'ronfle', x: o.x, y: o.y })], cue: () => ({ type: 'ronfle' }), set: (o) => Object.assign(o, { wake: 0, up: false }) },
    { name: 'Réveillé', v: 5, cue: () => ({ type: 'reveil' }), set: (o) => Object.assign(o, { wake: 1, up: true }) },
  ]),
  thing('sousmarin', 'cap', 'Le sous-marin de poche', [13, 3.6, 10], 'Un seul marin à bord, qui fait tout, même le guet. Il cherche quelqu’un avec qui jouer depuis onze ans.', passing('sousmarin', { v: 0, r: 2, state: 'surface', t: 2, held: 0 }), [
    { name: 'En surface', v: 3, cue: () => ({ type: 'surface' }), set: (o) => Object.assign(o, { state: 'surface', t: 2 }) },
    { name: 'Au guet', cue: () => ({ type: 'periscope' }), set: (o, t) => Object.assign(o, { state: 'epie', t: 5.5 * (1 - cycle(t, 5.5)) }) },
  ]),
  thing('orchestre', 'cap', 'L’orchestre à la dérive', [13, 3, 11], 'Engagé pour une noce, sur l’autre rive. La noce est finie depuis longtemps, mais personne n’a dit d’arrêter.', passing('orchestre', { v: 0, r: 2.8, lit: false, done: false, n: 0 }), [
    { name: 'Ils attendent', v: 2, set: (o) => Object.assign(o, { lit: false, n: 0 }) },
    { name: 'En musique', v: 2, every: [0.3, (o) => ({ type: 'note', x: o.x, y: o.y, i: o.n++ })], cue: () => ({ type: 'ovation' }), set: (o) => (o.lit = true) },
  ]),
  thing('moutons', 'cap', 'Le mouton', [7.5, 1.8, 6], 'Il a voulu voir la mer. Les quatre autres ont voulu voir ce qu’il regardait. La bouée est réglementaire.', passing('moutons', { id: 0, v: 1, r: 1.5, fear: 0, hop: 0, state: 'broute' }), [
    { name: 'Il broute l’écume', v: 1, set: (o) => (o.fear = 0) },
    { name: 'La lumière !', v: 7, every: [1.9, (o) => ({ type: 'bele', x: o.x, y: o.y })], cue: () => ({ type: 'bele' }), set: (o) => (o.fear = 1) },
  ]),
  thing('boule', 'cap', 'La boule à facettes', [16, 4.6, 13], 'Le bal a duré quarante ans. Un matin, on a démonté la piste sans prévenir la boule. Un rien de lumière, et elle recommence.', passing('boule', { v: 0, r: 2.4, spin: 0, a: 0, bar: 0 }), [
    { name: 'Elle attend', v: 1, set: (o, t, n) => (n.glints = glintsOf(Object.assign(o, { spin: 0, bar: 0 }))) },
    { name: 'Elle tourne', v: 1, every: [BEAT, (o) => ({ type: 'disco', x: o.x, y: o.y, i: o.bar++ })], cue: () => ({ type: 'fievre' }), set: (o, t, n) => (n.glints = glintsOf(Object.assign(o, { spin: Math.min(1, t), a: t * 0.75 }))) },
  ]),
  thing('reverberes', 'cap', 'Le réverbère', [13, 5, 13], 'La ville d’en bas a gardé ses trottoirs, ses réverbères et ses allumeurs. Il ne lui manque que le soir.', passing('reverberes', { id: 0, v: 0, r: 1.2, on: false, glow: 0, up: 1, held: 0 }), [
    { name: 'Éteint', set: (o) => (o.glow = 0) },
    { name: 'Allumé', every: [3, (o) => ({ type: 'montre', x: o.x, y: o.y, i: o.id })], cue: (o) => ({ type: 'montre', i: o.id }), set: (o, t) => (o.glow = Math.max(0.45, 1 - cycle(t, 3) * 0.9)) },
  ]),
  thing('iceberg', 'glace', 'Iceberg', [12, 2.6], 'Neuf dixièmes sous l’eau. Le dernier dixième suffit largement.', (n) => Object.assign(n.addIce(HOME, 4.2, 0), { vx: 0, vy: 0, seen: 1 }), [
    { name: 'Il dérive', set: (o) => (o.r = 4.2) }, { name: 'Il fond', set: (o, t) => Object.assign(o, { lit: true, r: 4.2 - 2.2 * swell(t, 6) }) },
  ]),
  thing('tourbillon', 'feu', 'Tourbillon', [28, 0], 'La mer a enlevé la bonde. Personne ne sait où ça mène, et plusieurs capitaines ont promis d’écrire.', (n) => (n.pools.push({ id: 1, ...HOME, r: 12, spin: 1 }), n.pools[0])),
  thing('lave', 'feu', 'Bombe de lave', [16, 4], 'Le volcan ne vise pas. C’est justement ce qui inquiète.', (n) => (n.bombs.push({ id: 1, ...HOME, r: 4.8, t: BOMB_TIME }), n.bombs[0]), [
    { name: 'Elle tombe', shot: 2.67, every: [BOMB_TIME, (o) => ({ type: 'impact', x: o.x, y: o.y })], set: (o, t) => (o.t = BOMB_TIME * (1 - cycle(t, BOMB_TIME))) },
  ]),
  thing('toit', 'ys', 'Toit d’Ys', [12, 2.8], 'Sous l’eau, il y a encore une chambre, un lit fait, et une fenêtre restée ouverte.', (n) => addRoof(n, HOME.x, HOME.y, 4.4), [
    { name: 'À marée basse', set: (o, t, n) => Object.assign(n.tide, { level: Math.max(0, 1 - t * 0.7), phase: 'basse' }) },
    { name: 'La mer monte', cue: () => ({ type: 'flot' }), set: (o, t, n) => Object.assign(n.tide, { level: Math.min(1, t * 0.25), phase: 'flot' }) },
  ]),
  thing('cloche', 'ys', 'Cloche d’Ys', [9.5, 3.4], 'Elle a suivi la ville sous les vagues. Il suffit de l’éclairer pour qu’elle se souvienne de l’heure.', (n) => (addBell(n, HOME), n.bells[0]), [
    { name: 'Elle attend' }, { name: 'Elle sonne', every: [3.4, (o) => ({ type: 'cloche', id: o.id, x: o.x, y: o.y, reach: 16 })], cue: (o) => ({ type: 'cloche', id: o.id, x: o.x, y: o.y, reach: 16 }) },
  ]),
  thing('porte', 'bout', 'Porte d’étoiles', [14, 1], 'On entre ici, on sort là-bas. Au milieu, un matelot jure avoir vu son propre bateau lui faire signe.', (n) => (n.gates.push({ ...HOME, pair: 0 }, { x: HOME.x - 62, y: HOME.y - 34, pair: 0 }), n.gates[0])),
  thing('etoile', 'bout', 'Étoile tombée', [9, 1.6], 'Fais un vœu, puis repêche-la : elle est encore chaude, et ta lampe a faim.', (n) => (n.stars.push({ id: 1, ...HOME, t: 9, held: 0 }), n.stars[0]), [
    { name: 'Elle flotte' }, { name: 'Tu la repêches', cue: () => ({ type: 'etoile' }), set: (o, t) => (o.held = cycle(t, 1.6)) },
  ]),
  thing('colonne', 'ciel', 'Air chaud', [14, 4], 'Une montagne qui ronfle. Son souffle porte les navires, même quand ta lumière est ailleurs.', (n) => (addVent(n, HOME), n.vents[0])),
  thing('mire', 'sable', 'Sables mouvants', [19, 0], 'Ça a l’air solide. C’est tout le bien qu’on peut en dire. Marche à côté, et ne demande pas à qui est le chapeau.', (n) => (addMire(n, HOME), n.mires[0])),
  thing('felure', 'miroir', 'Fêlure', [22, 0], 'Un miroir fêlé, c’est sept ans de malheur. Une mer fêlée, personne n’a encore osé compter.', (n) => (n.cracks.push({ id: 5, ...HOME, pts: FAULT, age: 0, born: 0, heal: 0, open: false, gold: 0 }), n.cracks[0]), [
    { name: 'Le verre se fêle', cue: () => ({ type: 'fele' }), set: (c, t, n) => Object.assign(c, { age: WARN - 3 + cycle(t, 3) * 3, born: n.time - t, open: false, gold: 0, heal: 0 }) },
    { name: 'Il s’ouvre', cue: () => ({ type: 'fend' }), set: (c, t) => Object.assign(c, { age: WARN + cycle(t, 7.9) * 7.9, open: true, gold: 0, heal: 0 }) },
    { name: 'Recollé à l’or', cue: () => ({ type: 'recolle' }), set: (c, t) => Object.assign(c, { open: false, gold: 9, heal: 0 }) },
  ]),
  thing('rouage', 'meca', 'Grand pignon', [16, 1.6], 'Il pèse autant que la mairie et tourne depuis plus longtemps qu’elle. Personne n’a jamais trouvé la première roue.', (n) => Object.assign(addGear(n, HOME, 4), { seen: 1 }), [
    { name: 'Il tourne', set: (o, t, n) => rolling(o, n, t, false) },
    { name: 'Ta lumière le retient', cue: (o) => ({ type: 'cran', wheel: o.wheel }), set: (o, t, n) => rolling(o, n, 0, true) },
  ]),
];

export const ROOMS = { navires: 'Navires', betes: 'Bêtes', maitres: 'Maîtres', choses: 'Choses de la mer' };
// Ce qui est à plat se regarde de plus haut.
const ABOVE = { tourbillon: 0.85, porte: 0.5, oubli: 0.5, mire: 0.7, felure: 0.7, rouage: 0.62 };
export const PIECES = [...NAVIRES, ...BETES, ...MAITRES, ...CHOSES];
export const pieceOf = (id) => PIECES.find((p) => p.id === id);

// Ce que l'on a déjà croisé. Vaincre le maître d'une mer en montre tout, sauf ce qui vient d'ailleurs.
const ELSEWHERE = {
  corbin: (d) => d.tale > 0,
  souveraine: (d) => !!d.fleet['La Souveraine'],
  remorqueur: (d) => !!d.wonders.vaillant,
  traineau: (d) => !!d.seen.traineau,
  ...Object.fromEntries(['canard', 'dauphin', 'beluga', 'oie', 'fennec', 'patineur', 'poisson', 'regate', 'contrebandier', 'dormeur', 'sousmarin', 'orchestre', 'moutons', 'boule', 'reverberes'].map((id) => [id, (d) => !!d.seen[id]])),
  bouteille: (d) => !!d.seen.bouteille || Object.keys(d.letters).length > 0,
};
export function met(piece, data, all = false) {
  if (all) return true;
  const own = ELSEWHERE[piece.id];
  if (own) return own(data);
  if (data.seas[piece.sea].won > 0 || data.seen[piece.id]) return true;
  return piece.room === 'navires' && FLEET.some((s) => s.type === piece.id && data.fleet[s.name]);
}
export const FULL = 40; // pièces à réunir pour l'exploit : le traîneau ne passe qu'à Noël, et les imprévus quand ils veulent
export const collected = (data, all) => PIECES.filter((p) => met(p, data, all));

// Le registre d'un type de navire : combien de retours, combien de naufrages.
export function voyages(piece, book) {
  const list = FLEET.filter((s) => s.type === piece.id && book[s.name]).map((s) => book[s.name]);
  return { saved: list.reduce((n, s) => n + s.saved, 0), lost: list.reduce((n, s) => n + s.lost, 0) };
}

// --- La scène ----------------------------------------------------------------------

// Une nuit de cette mer, sans rien ni personne dedans.
export function emptyNight(sea) {
  const night = new Night({ seed: 4, night: 1, sea, mods: modsFrom([], 'rosalie'), lives: 3, bounds: boundsFor(1.7) });
  for (const k of ['ships', 'foes', 'reefs', 'ice', 'pools', 'bombs', 'stars', 'gates', 'bells', 'vents', 'mires', 'cracks', 'tracks', 'queue', 'foeQueue']) night[k].length = 0;
  return Object.assign(night, { boss: null, bottle: null, sleigh: null, odd: null, tug: null });
}

export class Stage {
  constructor(piece) {
    this.piece = piece;
    const night = emptyNight(piece.sea);
    if (night.tide) Object.assign(night.tide, { level: piece.room === 'maitres' ? 0 : 1, phase: 'haute' });
    if (piece.id === 'feu') night.addReef(HOME.x, HOME.y, 3.6).seen = 1;
    if (piece.id === 'murene') addRoof(night, HOME.x, HOME.y, 4.2).seen = 1;
    if (piece.id === 'murene') night.tide.level = 0;
    if (piece.id === 'tour') night.fires = [[-13, 9], [13, 9], [-20, -3], [20, -3]].map(([x, y]) => ({ x: HOME.x + x, y: HOME.y + y, burn: 0, on: false, ember: 0 }));
    this.night = night;
    this.item = piece.put(night);
    if (piece.id === 'toit') this.item.seen = 1;
    this.angle = START;
    night.takeEvents();
    this.strike(0);
  }

  // Prend la pose `i`. Ce qui accompagnait la précédente s'en va.
  strike(i) {
    const { night, item, piece } = this;
    this.i = i;
    this.pose = piece.poses[i];
    this.t = 0;
    this.beat = 0;
    if (piece.room === 'betes') night.ships.length = 0;
    if ('lit' in item) item.lit = false;
    if (piece.room === 'navires') Object.assign(item, { state: 'dock', alt: 0.8, fog: 0 });
    if (item.held !== undefined && piece.room === 'choses') item.held = 0;
    if (item.maxHp && piece.room === 'betes') Object.assign(item, { hp: 1, prey: 0, charge: 0 });
    if (!this.pose.v) this.angle = START;
    this.step(0);
    const cue = this.pose.cue?.(item);
    if (cue) night.events.push({ x: item.x, y: item.y, ...cue });
  }

  step(dt) {
    const { night, item, pose, piece } = this;
    this.t += dt;
    night.time += dt;
    const v = pose.v ?? 0;
    this.angle += (v / RING.r) * dt;
    if ('x' in item && item.home === undefined) {
      const [c, s] = [Math.cos(this.angle), Math.sin(this.angle)];
      Object.assign(item, { x: RING.x + c * RING.r, y: RING.y + s * RING.r });
      if ('h' in item) item.h = this.angle + Math.PI / 2;
      if ('v' in item) item.v = v;
      if (item.trail && v) {
        const last = item.trail[0];
        if (Math.hypot(last.x - item.x, last.y - item.y) > (item.gap ?? 1)) item.trail.unshift({ x: item.x, y: item.y });
        item.trail.length = Math.min(item.trail.length, 120);
      }
    }
    if ('age' in item) item.age = Math.max(9, item.age + dt);
    pose.set?.(item, this.t, night);
    if (pose.every && Math.floor(this.t / pose.every[0]) > this.beat) {
      this.beat = Math.floor(this.t / pose.every[0]);
      night.events.push(pose.every[1](item));
    }
    // La lampe le suit, sans jamais lui faire de mal.
    const [ax, ay] = piece.lure ?? [0, 0];
    Object.assign(night.beam, { x: item.x + ax, y: item.y + ay, R: Math.max(8, piece.wide * 0.55), held: true });
  }

  // D'où la regarder d'abord : de trois quarts, face à elle. L'ogre des nuages et l'horloge se tournent toujours vers le sud.
  get yaw() {
    return this.piece.id === 'nuee' || this.piece.id === 'minuit' ? 0.35 : Math.PI / 2 - (this.item.h ?? 0) - 0.75;
  }
  get elev() {
    return ABOVE[this.piece.id] ?? 0.3;
  }
  // Ce que la caméra regarde.
  get frame() {
    const { wide, tall, eye } = this.piece;
    const { x, y } = this.piece.id === 'murene' ? HOME : this.item;
    return { x, z: y, wide, tall, eye };
  }
}
