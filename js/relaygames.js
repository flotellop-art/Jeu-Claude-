// Les petits jeux de « Chacun son quart » : trente secondes, une consigne d'une ligne, et un compte à battre.
// Chacun se joue sur la même nuit pour tout le monde : même graine, mêmes arrivées.
// Les règles sont celles des épreuves (trials.js), à une chose près : rien n'arrête la montre.
import { PORT, TAU, clamp, dist, steer, toward } from './space.js';
import { makeRng } from './rng.js';
import { addBell } from './tides.js';

export const SPAN = 30; // secondes, sauf mention contraire
export const LIVES = 1e6; // on ne perd pas : on compte

// Un endroit écrit pour un écran couché, tourné si l'écran est debout.
const at = (n, a, b) => (n.hw > n.hh ? { x: a, y: b } : { x: b, y: a });
const every = (step, count, from = 1) => Array.from({ length: count }, (_, i) => from + i * step);
const ROUND = [-90, 175, 5, -45, -135, 20, 160, -70, -110, 0, 180, -30, -150];
// `count` navires qui arrivent de partout, un toutes les `step` secondes.
const fleet = (types, step, count, more = {}) => every(step, count, 0.2).map((t, i) => ({ at: t, type: types[i % types.length], deg: ROUND[i % ROUND.length], ...more }));
const waves = (type, step, count, from = 0.3) => every(step, count, from).map((t) => ({ at: t, type }));

// Un endroit libre au large, loin de l'île, du port et de ce qui flotte déjà.
function clear(n, rand, gap, list) {
  let best = null;
  let most = -1;
  for (let i = 0; i < 40; i++) {
    const p = { x: rand.range(-n.hw + 7, n.hw - 7), y: rand.range(-n.hh + 9, n.hh - 9) };
    if (Math.hypot(p.x, p.y) < 24 || dist(p, PORT) < 22) continue;
    const room = Math.min(...list.map((o) => dist(o, p)), 99);
    if (room > gap) return p;
    if (room > most) [most, best] = [room, p];
  }
  return best ?? { x: 0, y: -n.hh * 0.6 };
}

// --- Ceux qui ont leur propre règle ---------------------------------------------------

// Le carillon : quatre cloches jouent un air, on le rejoue avec la lumière. Il s'allonge d'une note à chaque fois.
export const TINTS = ['#ff7b6b', '#7fd8a4', '#ffd58a', '#7cc4f0'];
const NOTE = 0.62; // secondes par note, quand elles montrent
const carillon = {
  setup(turn, n) {
    for (const [i, [a, b]] of [[-36, -4], [0, -29], [36, -4], [25, 27]].entries()) {
      addBell(n, at(n, a, b));
      Object.assign(n.bells.at(-1), { tint: TINTS[i], note: i });
    }
    n.mods.clapper = 9; // elles se reposent à peine
    const rand = makeRng(n.trial.seed ^ 0xca51);
    let last = -1;
    turn.song = Array.from({ length: 30 }, () => (last = (last + 1 + rand.int(0, 2)) % 4));
    Object.assign(turn, { size: 2, act: 'montre', at: 0, wait: 0.9 });
  },
  step(turn, n, dt) {
    if (turn.act === 'joue') return;
    for (const o of n.bells) [o.rest, o.held] = [0.2, 0]; // pendant qu'elles montrent, la lumière n'y peut rien
    if ((turn.wait -= dt) > 0) return;
    if (turn.at === turn.size) {
      Object.assign(turn, { act: 'joue', at: 0 });
      for (const o of n.bells) o.rest = 0;
      return n.emit('a-toi', { size: turn.size });
    }
    const o = n.bells[turn.song[turn.at++]];
    turn.wait = turn.at === turn.size ? NOTE * 0.8 : NOTE;
    n.emit('cloche', { x: o.x, y: o.y, id: o.id, reach: 11, heard: 0, show: true });
  },
  hear(turn, e, n) {
    if (e.type !== 'cloche' || e.show || turn.act !== 'joue') return 0;
    if (n.bells.find((o) => o.id === e.id).note !== turn.song[turn.at]) {
      n.emit('fausse', { x: e.x, y: e.y });
      Object.assign(turn, { act: 'montre', at: 0, wait: 0.9 });
      return 0;
    }
    if (++turn.at === turn.size) {
      Object.assign(turn, { act: 'montre', at: 0, wait: 0.8, size: turn.size + 1 });
      n.emit('juste', { x: e.x, y: e.y, size: turn.size - 1 });
    }
    return 1;
  },
};

// Une bouée qui ne sonne que quand le jeu le veut.
const buoy = (n, p, more) => {
  addBell(n, p);
  return Object.assign(n.bells.at(-1), { rest: 1e9 }, more);
};
const chime = (n, o, note) => n.emit('cloche', { x: o.x, y: o.y, id: o.id, reach: 9, heard: 0, note, hit: true });
const struck = (turn, e) => (e.type === 'cloche' && e.hit ? 1 : e.type === 'fausse' ? -1 : 0);

// La bouée suivante est devant la lampe, jamais dans l'entrée du port.
function placeBuoy(turn) {
  let to;
  do to = turn.a + turn.way * turn.rand.range(1, 2.7); while (Math.sin(to) > 0.86);
  Object.assign(turn.mark, { x: Math.cos(to) * turn.ring, y: Math.sin(to) * turn.ring, tint: TINTS[turn.hits % 4] });
}
// Au bon moment : la lampe tourne toute seule, de plus en plus vite. Un toucher quand elle passe sur la bouée, et elle repart dans l'autre sens.
const manege = {
  setup(turn, n) {
    Object.assign(turn, { rand: makeRng(n.trial.seed ^ 0x3a4e), a: -Math.PI / 2, way: 1, hits: 0, ring: Math.min(38, Math.min(n.hw, n.hh) - 7) });
    turn.mark = buoy(n, { x: 0, y: 0 }, { tint: TINTS[2] });
    placeBuoy(turn);
  },
  drive(turn, n, input, press, dt) {
    turn.a += turn.way * (1.5 + 0.055 * Math.min(turn.hits, 34)) * n.mods.pace * dt;
    if (press) {
      if (dist(n.beam, turn.mark) < n.beam.R + 3) {
        chime(n, turn.mark, turn.hits++);
        turn.way = -turn.way;
        placeBuoy(turn);
      } else n.emit('fausse', { x: n.beam.x, y: n.beam.y });
    }
    return { ...input, x: Math.cos(turn.a) * turn.ring, y: Math.sin(turn.a) * turn.ring, held: true };
  },
  hear: struck,
};

function lightFires(turn) {
  Object.assign(turn, { act: 'montre', wait: 0.9 + 0.3 * turn.size, slips: 0 });
  for (const o of turn.fires) o.dark = false;
}
function layFires(turn, n) {
  const spots = [];
  while (spots.length < turn.size) spots.push(clear(n, turn.rand, 20, spots));
  n.bells.length = 0;
  turn.fires = spots.map((p, i) => buoy(n, p, { tint: TINTS[i % 4] }));
  lightFires(turn);
}
// Extinction des feux : on regarde, tout s'éteint, et l'on touche là où c'était.
const memoire = {
  setup(turn, n) {
    Object.assign(turn, { rand: makeRng(n.trial.seed ^ 0x3e30), size: 3, notes: 0 });
    layFires(turn, n);
  },
  step(turn, n, dt) {
    if (turn.act === 'cherche' || (turn.wait -= dt) > 0) return;
    if (turn.act === 'gagne') return layFires(turn, n);
    turn.act = 'cherche';
    for (const o of turn.fires) o.dark = !o.found;
    n.emit('soufflees');
  },
  drive(turn, n, input, press) {
    if (press && turn.act === 'cherche') {
      const o = turn.fires.filter((k) => !k.found).sort((a, b) => dist(a, input) - dist(b, input))[0];
      if (dist(o, input) < 10.5) {
        Object.assign(o, { found: true, dark: false });
        chime(n, o, turn.notes++);
        if (turn.fires.every((k) => k.found)) {
          n.emit('juste', { x: o.x, y: o.y, size: turn.size });
          Object.assign(turn, { act: 'gagne', wait: 0.8, size: Math.min(9, turn.size + 1) });
        }
      } else {
        n.emit('fausse', { x: input.x, y: input.y });
        // Deux erreurs, et l'on a le droit de regarder encore.
        if (++turn.slips === 2) lightFires(turn);
      }
    }
    return input;
  },
  hear: struck,
};

// Cherche l'intrus : des navires à l'arrêt, tous pareils sauf un. D'abord sa silhouette, ensuite seulement son cap.
const PAIRS = [['barque', 'cargo'], ['voilier', 'barque'], ['cargo', 'voilier'], ['paquebot', 'cargo'], ['barque', 'voilier']];
function moor(turn, n) {
  const { rand, round } = turn;
  const about = round > 1 && round % 2 === 1; // une fois sur deux, c'est le même navire, à contre-sens
  const [kind, other] = PAIRS[(round >> (round > 1 ? 1 : 0)) % PAIRS.length];
  const h = rand.range(0, TAU);
  const spots = [];
  while (spots.length < Math.min(13, 5 + round)) spots.push(clear(n, rand, 15, spots));
  n.ships.length = 0;
  turn.fleet = spots.map((p, i) => n.spawnShip(!i && !about ? other : kind, { ...p, h: h + rand.range(-0.14, 0.14) + (!i && about ? Math.PI : 0), quiet: true, with: { entered: true, speed: 0, v: 0, turn: 0 } }));
  turn.still = turn.fleet.map(({ x, y, h: way }) => ({ x, y, h: way }));
  turn.wait = 0;
}
const intrus = {
  setup(turn, n) {
    Object.assign(turn, { rand: makeRng(n.trial.seed ^ 0x1a7), round: 0 });
    moor(turn, n);
  },
  step(turn, n, dt) {
    turn.fleet.forEach((s, i) => Object.assign(s, turn.still[i], { v: 0, bump: 0, danger: 99 }));
    if (turn.wait > 0 && (turn.wait -= dt) <= 0) moor(turn, n);
  },
  drive(turn, n, input, press) {
    if (press && !turn.wait) {
      const s = turn.fleet.reduce((a, b) => (dist(a, input) < dist(b, input) ? a : b));
      if (dist(s, input) > 11) return input;
      if (s === turn.fleet[0]) {
        n.emit('trouve', { x: s.x, y: s.y, count: turn.round++ });
        turn.wait = 0.35;
      } else n.emit('fausse', { x: s.x, y: s.y });
    }
    return input;
  },
  hear: (turn, e) => (e.type === 'trouve' ? 1 : e.type === 'fausse' ? -1 : 0),
};

// Dans ta tête : tenir la lumière un nombre de secondes, sans montre.
export const HOLDS = [3, 7, 5];
const markOf = (gap) => Math.max(0, 10 - Math.floor(Math.abs(gap) / 0.2));
const compte = {
  setup: (turn) => Object.assign(turn, { round: 0, held: 0, rest: 1, on: false, tries: [] }),
  step(turn, n, dt) {
    const goal = HOLDS[turn.round];
    if (!goal) return;
    const { held } = n.beam;
    if (turn.rest > 0) {
      if (!held) turn.rest -= dt; // il faut lâcher avant l'essai suivant
      return;
    }
    if (held) {
      if (!turn.on) n.emit('compte-va', { goal });
      turn.on = true;
      turn.held += dt;
      if (turn.held < goal * 2 + 2) return;
    } else if (!turn.on) return;
    const points = markOf(turn.held - goal);
    turn.tries.push(turn.held);
    n.emit('compte-fin', { x: n.beam.x, y: n.beam.y, goal, held: turn.held, points });
    turn.add(points);
    Object.assign(turn, { round: turn.round + 1, held: 0, rest: 0.6, on: false });
    if (turn.round === HOLDS.length) turn.left = Math.min(turn.left, 1.4);
  },
};

// Le feu follet : il file, tourne et accélère. Chaque dixième de seconde passé dans la lumière compte.
const suivre = {
  setup(turn, n) {
    turn.rand = makeRng(n.trial.seed ^ 0xfe0);
  },
  step(turn, n, dt) {
    const f = n.foes.find((k) => k.type === 'feu');
    if (!f) return;
    f.hp = f.maxHp = 1e6;
    turn.t = (turn.t ?? 0) - dt;
    if (!turn.goal || turn.t <= 0 || dist(f, turn.goal) < 5) {
      const { rand } = turn;
      turn.goal = clear(n, rand, 26, [f]);
      turn.t = rand.range(0.6, 1.7);
      turn.dash = rand() < 0.4 ? 0.35 : 0; // un bond, de temps en temps
    }
    const k = Math.min(1, n.time / 26);
    f.h = steer(f.h, toward(f, turn.goal), (3 + 3.5 * k) * dt);
    turn.dash -= dt;
    const v = (15 + 22 * k) * (turn.dash > 0 ? 1.8 : 1);
    f.x = clamp(f.x + Math.cos(f.h) * v * dt, -n.hw + 4, n.hw - 4);
    f.y = clamp(f.y + Math.sin(f.h) * v * dt, -n.hh + 6, n.hh - 6);
    const d = Math.hypot(f.x, f.y);
    if (d < 21) [f.x, f.y] = [(f.x * 21) / d, (f.y * 21) / d]; // il contourne l'île
    if (n.lightOn(f, 1)) turn.add(dt * 10);
  },
};

// Le grand dégel : il en reste toujours sept pris dans la glace, et ceux qu'on libère rentrent seuls.
const degel = {
  setup(turn, n) {
    turn.rand = makeRng(n.trial.seed ^ 0x1ce);
    for (let i = 0; i < 7; i++) degel.add(turn, n);
  },
  add(turn, n) {
    const p = clear(n, turn.rand, 15, n.ships.concat(n.reefs));
    const h = turn.rand.range(0, TAU);
    n.spawnShip(turn.rand() < 0.6 ? 'barque' : 'voilier', { ...p, h, quiet: true, with: { frozen: 1, cold: -999, entered: true } });
  },
  step(turn, n) {
    if (n.ships.filter((s) => s.frozen > 0 && s.state === 'sail').length < 7) degel.add(turn, n);
  },
  hear(turn, e, n) {
    if (e.type !== 'degel') return 0;
    const s = n.ships.find((k) => k.id === e.id);
    if (s) Object.assign(s, { guide: 99, safe: 99 });
    return 1;
  },
};

// Les glaçons : la banquise en renvoie dès qu'il en manque.
const glacons = {
  setup(turn, n) {
    turn.rand = makeRng(n.trial.seed ^ 0xb1c);
    while (n.ice.length < 9) glacons.add(turn, n);
  },
  add(turn, n) {
    const p = clear(n, turn.rand, 14, n.ice);
    n.addIce(p, turn.rand.range(2.4, 4.2), turn.rand.range(0, TAU));
  },
  step(turn, n) {
    if (n.ice.length < 9) glacons.add(turn, n);
  },
  hear: (turn, e) => (e.type === 'fonte' ? 1 : 0),
};

// Les assiettes : huit ballons, et chaque seconde de vol de chacun compte.
const assiettes = {
  step(turn, n, dt) {
    let up = 0;
    for (const s of n.ships) {
      if (s.state !== 'sail') continue;
      up++;
      // Le port n'en veut pas : ils ne sont pas là pour rentrer.
      if (dist(s, PORT) < 15) s.h = steer(s.h, toward(PORT, s), 6 * dt);
    }
    turn.up = up;
    turn.add(up * dt);
  },
};

// À la barre et au filet, tout est déjà dans le jeu : il ne reste qu'à lire le compte.
const barre = {
  setup: (turn, n) => Object.assign(n, { lives: LIVES, maxLives: 0 }), // la coque tiendra : un choc ne coûte que de l'élan
  step: (turn, n) => turn.set(n.helm.s),
};
const criee = {
  setup(turn, n) {
    n.tale.left = turn.game.time;
    n.prowl = [];
    for (const c of n.calls) c.at *= 0.45; // les bancs se pressent
  },
  step: (turn, n) => turn.set(n.count),
};

// --- La liste -------------------------------------------------------------------------

const minus = (cause) => (turn, e) => (e.type === 'port' ? 1 : e.type === 'perdu' && (!cause || e.cause === cause) ? -1 : 0);
const burnt = (kind) => (turn, e) => (e.type === 'brule' && e.kind === kind ? 1 : e.type === 'perdu' ? -1 : 0);
const calm = { clear: true };

// `par` : un petit score et un grand, pour les gardiens qui jouent tout seuls. `unit` : ce que l'on compte. `hear` : ce que vaut chaque événement. `easy` : on peut commencer par lui.
export const GAMES = [
  {
    id: 'pointe', par: [3, 8], sea: 'cap', name: 'L’heure de pointe', icon: 'navire', easy: true, unit: ['canot rentré', 'canots rentrés'],
    text: 'Ramène au port le plus de canots possible. Un naufrage en retire un.',
    reefs: 5, sky: { ...calm, pace: 1.35 }, cap: 6, fleet: () => fleet(['barque'], 1.2, 50), hear: minus(),
  },
  {
    id: 'faux', par: [4, 11], sea: 'cap', name: 'Faux frères', icon: 'fantome', unit: ['bon point', 'bons points'],
    text: 'Les fanaux verts sont des fantômes : brûle-les. Les autres, ramène-les au port.',
    reefs: 3, sky: { ...calm, pace: 1.2 }, cap: 9, fleet: () => fleet(['fantome', 'barque', 'fantome'], 1.7, 30),
    hear: (turn, e) => (e.type === 'port' || (e.type === 'brule' && e.kind === 'fantome') ? 1 : e.type === 'perdu' ? -1 : 0),
  },
  {
    id: 'compte', par: [12, 28], top: 30, sea: 'cap', name: 'Dans ta tête', icon: 'hourglass', easy: true, time: 60, hide: true, oil: 1e9, unit: ['point sur 30', 'points sur 30'],
    text: 'Garde le doigt posé le nombre de secondes demandé, puis lâche. Il n’y a pas de montre.', mouse: 'Garde le bouton enfoncé le nombre de secondes demandé, puis lâche. Il n’y a pas de montre.',
    reefs: 4, waves: () => waves('phalene', 0.4, 7), ...compte,
  },
  {
    id: 'degel', par: [13, 26], sea: 'glace', name: 'Le grand dégel', icon: 'givre', easy: true, unit: ['navire dégelé', 'navires dégelés'],
    text: 'Ils sont pris dans la glace. Un coup de lumière les libère, et ils rentrent seuls.', reefs: 2, sky: calm, ...degel,
  },
  {
    id: 'glacons', par: [8, 17], sea: 'glace', name: 'Les glaçons', icon: 'iceberg', easy: true, unit: ['glaçon fondu', 'glaçons fondus'],
    text: 'Fais fondre tout ce qui flotte. Les petits d’abord ? À toi de voir.', sky: { ...calm, melt: 2.7 }, ...glacons,
  },
  {
    id: 'pirates', par: [4, 11], sea: 'feu', name: 'Aux récifs !', icon: 'pirate', unit: ['pirate coulé', 'pirates coulés'],
    text: 'Un pirate ébloui suit la lumière. Mène-les droit sur les rochers.', reefs: 12, sky: calm, waves: () => waves('pirate', 1.7, 20, 0.1),
    hear: (turn, e) => (e.type === 'epave' ? 1 : 0),
  },
  {
    id: 'envers', par: [3, 9], sea: 'feu', name: 'La lampe à l’envers', icon: 'mirror', unit: ['pirogue rentrée', 'pirogues rentrées'],
    text: 'La lumière tombe à l’opposé de ton doigt. Ramène quand même les pirogues.', mouse: 'La lumière tombe à l’opposé de ta souris. Ramène quand même les pirogues.',
    time: 40, mirrored: true, reefs: 3, sky: calm, cap: 4, fleet: () => fleet(['pirogue'], 2, 30), hear: minus(),
  },
  {
    id: 'carillon', par: [8, 21], sea: 'ys', name: 'Le carillon', icon: 'cloche', easy: true, time: 45, unit: ['note juste', 'notes justes'],
    text: 'Quatre cloches jouent un air. Rejoue-le avec la lumière : il s’allonge à chaque fois.', sky: calm, ...carillon,
  },
  {
    id: 'manege', tap: true, par: [12, 28], sea: 'meca', name: 'Au bon moment', icon: 'manege', easy: true, miss: 'Raté', unit: ['bouée touchée', 'bouées touchées'],
    text: 'La lampe tourne toute seule. Touche l’écran quand elle passe sur la bouée.', mouse: 'La lampe tourne toute seule. Clique quand elle passe sur la bouée.', sky: calm, ...manege,
  },
  {
    id: 'memoire', tap: true, par: [7, 19], sea: 'sable', name: 'Extinction des feux', icon: 'bougie', time: 40, miss: 'Rien ici', unit: ['feu retrouvé', 'feux retrouvés'],
    text: 'Retiens où brillent les feux. Ils s’éteignent : touche là où ils étaient.', mouse: 'Retiens où brillent les feux. Ils s’éteignent : clique là où ils étaient.', sky: calm, ...memoire,
  },
  {
    id: 'intrus', tap: true, par: [6, 15], sea: 'cap', name: 'Cherche l’intrus', icon: 'loupe', easy: true, miss: 'Mais non', unit: ['intrus trouvé', 'intrus trouvés'],
    text: 'Ils se ressemblent tous, sauf un. Touche-le.', mouse: 'Ils se ressemblent tous, sauf un. Clique dessus.', sky: calm, ...intrus,
  },
  {
    id: 'suivre', par: [90, 230], sea: 'bout', name: 'Ne le lâche pas', icon: 'feu', easy: true, tenths: true, unit: ['dixième de seconde', 'dixièmes de seconde'],
    text: 'Un feu follet s’enfuit, et il accélère. Garde la lumière dessus.', reefs: 3, sky: calm, waves: () => [{ at: 0.05, type: 'feu' }], ...suivre,
  },
  {
    id: 'moisson', par: [17, 34], sea: 'bout', name: 'La moisson', icon: 'etoile', easy: true, unit: ['étoile repêchée', 'étoiles repêchées'],
    text: 'Les étoiles tombent. Repêche-les avant qu’elles s’éteignent.', bombs: 0.55, first: 0.1, sky: calm, hear: (turn, e) => (e.type === 'etoile' ? 1 : 0),
  },
  {
    id: 'convoi', par: [4, 14], sea: 'bout', name: 'Le convoi', icon: 'convoi', time: 35, unit: ['canot rentré', 'canots rentrés'],
    text: 'Chacun suit le fanal du précédent. Mène le premier, et pense aux derniers.', reefs: 7, sky: calm, fleet: () => every(1.35, 20, 0.2).map((t) => ({ at: t, type: 'barque', deg: -90, train: true })), hear: minus(),
  },
  {
    id: 'assiettes', par: [80, 150], sea: 'ciel', name: 'Les assiettes', icon: 'altitude', unit: ['seconde de vol', 'secondes de vol'],
    text: 'Huit ballons, une seule lumière pour les réchauffer. N’en laisse retomber aucun.', sky: { ...calm, cold: 1.9 },
    fleet: (n) => [[-50, -14], [-46, 16], [-30, -30], [-26, 29], [28, -31], [30, 27], [48, -16], [52, 13]].map(([a, b], i) => {
      const p = at(n, a, b);
      return { at: 0.05, type: 'ballon', ...p, h: Math.atan2(p.y, p.x) + (i % 2 ? 1.6 : -1.6), with: { alt: 0.6 + ((i * 3) % 8) * 0.05 } };
    }),
    ...assiettes,
  },
  {
    id: 'mirages', par: [9, 20], sea: 'sable', name: 'Trompe-l’œil', icon: 'mirage', unit: ['mirage dissipé', 'mirages dissipés'],
    text: 'Des mirages plein le désert. Dissipe-les, sans perdre une felouque.', reefs: 5, sky: calm, cap: 2, fleet: () => fleet(['felouque'], 7, 12), waves: () => waves('mirage', 1.1, 34), hear: burnt('mirage'),
  },
  {
    id: 'vitrier', par: [22, 44], sea: 'miroir', name: 'Le vitrier', icon: 'felure', unit: ['fêlure recollée', 'fêlures recollées'],
    text: 'La mer de verre craque de partout. Éclaire les fêlures : elles se recollent.', cracks: 0.9, first: 0.1, sky: calm, hear: (turn, e) => (e.type === 'recolle' ? 1 : 0),
  },
  {
    id: 'souris', par: [12, 24], sea: 'meca', name: 'La dératisation', icon: 'souris', easy: true, unit: ['souris en fuite', 'souris en fuite'],
    text: 'Des souris mécaniques trottent partout. La lumière les fait filer.', reefs: 3, sky: calm, waves: () => waves('souris', 0.65, 52), hear: burnt('souris'),
  },
  {
    id: 'barre', par: [245, 300], kind: 'barre', sea: 'cap', name: 'Droit devant', icon: 'wheel', easy: true, unit: ['mètre', 'mètres'], seas: ['cap', 'feu', 'ciel', 'sable'],
    text: 'Tu tiens la barre : glisse à gauche ou à droite. Va le plus loin possible.', mouse: 'Tu tiens la barre : souris à gauche ou à droite, ou les flèches. Va le plus loin possible.', ...barre,
  },
  {
    id: 'criee', par: [12, 42], kind: 'lamparo', sea: 'cap', name: 'La criée', icon: 'poisson', time: 40, button: true, unit: ['poisson pêché', 'poissons pêchés'], seas: ['cap', 'glace', 'feu', 'ys'],
    text: 'Les poissons suivent la lumière. Mène-les au-dessus du filet, puis hisse avec le bouton rond.', mouse: 'Les poissons suivent la lumière. Mène-les au-dessus du filet, puis hisse d’un clic droit ou de la touche Entrée.', ...criee,
  },
];
export const gameOf = (id) => GAMES.find((g) => g.id === id);

// Un petit jeu, au format d'une épreuve.
export const trialFor = (game, seed) => ({ keeper: 'rosalie', owned: [], lives: LIVES, by: 'points', free: true, ...game, seed });

// Un tour de jeu : la nuit d'un joueur, sa montre et son compte.
export class Turn {
  constructor(game, night) {
    this.game = game;
    this.left = game.time ?? SPAN;
    this.span = this.left;
    this.tally = 0;
    game.setup?.(this, night);
  }

  add(points) {
    this.tally = Math.max(0, this.tally + points);
  }

  set(points) {
    this.tally = Math.max(this.tally, points);
  }

  // Avant chaque pas : ce que le jeu fait de la main du joueur. Dans un jeu de `tap`, toucher l'écran arrive comme un éclat.
  steer(night, input, dt) {
    return this.game.tap ? { ...this.game.drive(this, night, input, input.flash, dt), flash: false } : input;
  }

  // Après chaque pas de la nuit. Renvoie vrai quand c'est fini.
  step(night, dt) {
    this.left = Math.max(0, this.left - dt);
    if (this.left > 0) this.game.step?.(this, night, dt);
    return this.left <= 0;
  }

  // Ce que vaut un événement de la nuit : 1, -1 ou 0.
  hear(e, night) {
    const points = this.game.hear?.(this, e, night) ?? 0;
    if (points) this.add(points);
    return points;
  }

  get score() {
    return Math.floor(this.tally + 1e-6);
  }
}
