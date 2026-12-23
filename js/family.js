// « La photo de famille » : le soir du 31 décembre, une fois les neuf mers sauvées. Rien ne s'y perd.
// On mène chaque maître à sa marque, chacun à sa façon ; puis plus personne ne bouge, en principe.
import { ISLAND_R, PORT, clamp, dist, steer, toward } from './space.js';
import { SEA_IDS, gates } from './seas.js';
import { BERTH_R, advance, curl, edge, talePlan } from './epilogue.js';

export const familyEarned = (seas) => SEA_IDS.every((id) => seas[id].won > 0);
export const familyOpen = (seas) => gates.open || familyEarned(seas);

export const TIMER = 16; // secondes de retardateur
export const ITCH = 3; // secondes pour calmer quelqu'un qui va bouger
export const STROKE = 0.62; // secondes de lumière sur Minuit entre deux coups
const AGAIN = 3; // combien gigotent deux fois
const HUSH = 0.18; // secondes de lumière qui suffisent à le calmer
const HOP = 6.4; // un cran de Minuit
const TICK = 0.95; // secondes entre deux crans
const ISLE = { x: 0, y: 0, r: ISLAND_R };
const SOUTH = Math.PI / 2; // du côté de l'appareil

export const FAMILY = {
  name: 'La photo de famille',
  text: '31 décembre, au Cap. Colombe a porté huit invitations, et les huit sont venus. Mène chacun à sa marque : Odilon a sorti son appareil.',
  leviathan: ['Le Léviathan, premier arrivé. Il suit ta lumière, comme toujours.', 'En rond, il tient dans le cadre.'],
  tortue: ['La Tortue-volcan a de l’élan : lancée, elle continue toute seule un moment.', 'Elle promet de ne pas fumer.'],
  baleine: ['La Baleine blanche ne remonte que si on l’éclaire.', 'Pas un harpon en vue. Elle sourit.'],
  minuit: ['Minuit avance d’un cran à la fois. On ne presse pas une horloge.', 'Il a mis son balancier du dimanche.'],
  narcisse: ['Narcisse et sa compagne ne suivent que le reflet de ta lumière, de l’autre côté de la mer.', 'Ils regardent l’appareil. Enfin, ils se regardent.'],
  ver: ['Mille-Anneaux retrouve la mer, et plonge de joie. Attends les remontées.', 'Mille anneaux. Il a fallu reculer l’appareil.'],
  nuee: ['Barbe-d’Orage recule quand on l’éclaire. Pousse-le.', 'Il râle. Il est ravi.'],
  ermitage: ['L’Ermite apporte la cathédrale. Il marche de côté, mais il arrive.', 'La cathédrale au fond, à cause de la taille.'],
  odilon: 'Odilon règle le retardateur. Seize secondes, et plus personne ne bouge.',
  gigote: 'Ça gigote ! Une touche de lumière, et ils se tiennent.',
  parfaite: 'Clic. Personne n’a bougé. Odilon regarde sa montre, au cas où.',
  vivante: 'Clic. Odilon dit que c’est mieux quand c’est vivant.',
  douze: 'Minuit moins une. Garde ta lumière sur Minuit : c’est à lui de sonner.',
  an: 'Douze. Et cette fois, demain arrive.',
  letter: ['Le Cap, 1er janvier', 'Je m’appelle Lison. J’ai trouvé la clé sous la troisième marche, et papa dans la cuisine du phare, devant un café. Il a dit : « Tu as grandi. » J’ai dit : « C’est le matin, papa. »', 'Odilon a tiré la photo en deux exemplaires, par habitude. On y voit huit monstres, un phare, et personne qui a peur.', 'Je l’ai accrochée au-dessus du registre. J’ai laissé de la place à côté. Il y en a toujours un qui arrive en retard.', 'Lison'],
};

// Ce qu'on verra sur la photo, si on laisse faire.
export const MOVED = {
  leviathan: 'Le Léviathan a voulu voir l’objectif de près.', baleine: 'La Baleine blanche a plongé.', tortue: 'La Tortue-volcan a toussé.', ermitage: 'L’Ermite est rentré dans sa cathédrale.',
  nuee: 'Barbe-d’Orage a éternué.', ver: 'Mille-Anneaux a voulu goûter l’appareil.', narcisse: 'Narcisse a ouvert les ailes devant tout le monde.', minuit: 'Minuit a fait coucou.',
};

// Dans l'ordre d'arrivée. `at` : sa place autour du phare, en degrés ; `from` : d'où il vient, [écran debout, écran couché].
// `most` : combien d'autres peuvent encore chercher leur marque quand il arrive.
const CAST = [
  { who: 'leviathan', at: 130, from: [-48, -30], most: 0, v: 11, turn: 1.9 },
  { who: 'tortue', at: 170, from: [80, 60], most: 0, v: 8.5, turn: 1.4 },
  { who: 'minuit', at: 290, from: [25, 15], most: 1, v: 0, turn: 9 },
  { who: 'baleine', at: 330, from: [100, 75], most: 1, v: 9, turn: 1.5 },
  { who: 'nuee', at: 210, from: [-105, 165], most: 0, v: 8.5, turn: 3 },
  { who: 'narcisse', at: 10, from: [-75, -60], most: 1, v: 8.5, turn: 1.7 },
  { who: 'ver', at: 50, from: [140, 160], most: 1, v: 11, turn: 1.9 },
  { who: 'ermitage', at: 250, from: [-20, -40], most: 1, v: 8.5, turn: 2 },
];
const ROLE = Object.fromEntries(CAST.map((c) => [c.who, c]));

export const familyPlan = () => ({ ...talePlan(), special: 'famille', salt: 0x3112 });

// Les huit places, en ovale autour du phare. Le côté du port reste libre.
export function marks({ hw, hh }) {
  const [rx, ry] = [clamp(hw * 0.66, 26, 42), clamp(hh * 0.7, 29, 36)];
  return Object.fromEntries(CAST.map(({ who, at }) => {
    const a = (at * Math.PI) / 180;
    return [who, { x: Math.cos(a) * rx, y: Math.sin(a) * ry, h: SOUTH }];
  }));
}

export const FAMILLE = {
  setup(n) {
    n.queue = [];
    n.friends = [];
    n.marks = marks(n);
    n.tale = { act: 'place', next: 0, wait: 1.4, t: 0, placed: 0, left: TIMER, still: 0, strokes: 0, ring: 0 };
    // Corbin et le chat, devant le port.
    n.spawnShip('corbin', { x: PORT.x, y: PORT.y + 9, h: SOUTH, quiet: true, with: { state: 'poste', hull: 99, entered: true } });
  },

  step(n, dt) {
    n.tale.t += dt;
    for (const m of n.friends) stepGuest(n, m, dt);
    ACTS[n.tale.act](n, n.tale, dt);
  },

  over: (n) => n.tale.act === 'an' && n.tale.t > 9,
};

const turnTo = (tale, act) => Object.assign(tale, { act, t: 0 });

const ACTS = {
  place(n, tale, dt) {
    const busy = n.friends.filter((m) => m.state === 'vient' || m.state === 'attend').length;
    const next = CAST[tale.next];
    if (!next) {
      if (tale.placed < CAST.length || n.friends.some((m) => m.state !== 'pose')) return;
      turnTo(tale, 'pret');
      n.emit('conte', { key: 'odilon' });
      return;
    }
    if (busy > next.most) return void (tale.wait = Math.max(tale.wait, 1.4));
    if ((tale.wait -= dt) > 0) return;
    tale.next++;
    tale.wait = 4.5;
    const from = edge(n, next.from[n.hh >= n.hw ? 0 : 1]);
    n.friends.push({ id: n.nextId++, type: next.who, ...from, h: toward(from, ISLE), v: 5, r: 5, berth: { ...n.marks[next.who] }, state: 'vient', warm: 1, sleep: 0, t: 0, lit: false, trail: [], restless: [], itch: 0, held: 0, moved: false, tick: TICK, hop: 0, push: 0, under: 0 });
    n.emit('ami', { ...from, who: next.who });
    n.emit('conte', { key: next.who, i: 0 });
  },

  // Le temps de lire, puis le retardateur part.
  pret(n, tale) {
    if (tale.t < 5) return;
    turnTo(tale, 'pose');
    // L'un après l'autre, ils ne tiendront pas en place.
    const order = [...n.friends];
    for (let i = order.length - 1; i > 0; i--) {
      const k = Math.floor(n.rand() * (i + 1));
      [order[i], order[k]] = [order[k], order[i]];
    }
    order.push(...order.slice(0, AGAIN));
    const span = (TIMER - ITCH - 1.6) / (order.length - 1);
    order.forEach((m, i) => m.restless.push(1.2 + i * span));
    n.emit('conte', { key: 'gigote' });
  },

  pose(n, tale, dt) {
    const before = Math.ceil(tale.left);
    tale.left = Math.max(0, TIMER - tale.t);
    if (Math.ceil(tale.left) !== before) n.emit('seconde', { left: before - 1 });
    for (const m of n.friends) {
      if (tale.t >= m.restless[0]) {
        m.restless.shift();
        if (m.moved) continue;
        m.itch = ITCH;
        n.emit('gigote', { x: m.x, y: m.y, who: m.type });
      }
      if (!(m.itch > 0)) continue;
      m.held = n.lightOn(m, 2) ? m.held + dt : 0;
      m.itch -= dt;
      if (m.held >= HUSH) {
        m.itch = 0;
        m.held = 0;
        n.emit('sage', { x: m.x, y: m.y, who: m.type });
      } else if (m.itch <= 0) {
        m.itch = 0;
        m.moved = true;
        n.emit('bouge', { x: m.x, y: m.y, who: m.type });
      }
    }
    if (tale.left > 0) return;
    tale.still = n.friends.filter((m) => !m.moved).length;
    tale.moved = n.friends.filter((m) => m.moved).map((m) => m.type);
    turnTo(tale, 'clic');
    n.emit('declic', { still: tale.still });
    n.emit('conte', { key: tale.moved.length ? 'vivante' : 'parfaite' });
  },

  clic(n, tale) {
    if (tale.t < 5.5) return;
    for (const m of n.friends) m.moved = false;
    turnTo(tale, 'douze');
    n.emit('conte', { key: 'douze' });
  },

  // Il n'a jamais laissé passer un seul lendemain. Tant qu'on l'éclaire, il sonne.
  douze(n, tale, dt) {
    const m = n.friends.find((o) => o.type === 'minuit');
    m.lit = !!n.lightOn(m, 3);
    if (!m.lit) return;
    tale.ring += dt;
    if (tale.ring < STROKE) return;
    tale.ring = 0;
    tale.strokes++;
    n.emit('coup', { x: m.x, y: m.y, n: tale.strokes });
    if (tale.strokes < 12) return;
    turnTo(tale, 'an');
    n.emit('an');
    n.emit('conte', { key: 'an' });
  },

  an() {},
};

// Le reflet de la lumière, que Narcisse est seul à suivre.
export const mirrored = (b) => ({ x: -b.x, y: b.y });

// Vers où chacun veut aller, et à quelle allure : [cap, vitesse], ou null s'il attend.
const GAITS = {
  // Lancée, elle continue.
  tortue(n, m, b, dt) {
    if (b) m.push = 3.2;
    else m.push = Math.max(0, m.push - dt);
    if (b && dist(m, b) > 1.5) m.course = toward(m, b);
    return m.push > 0 ? [m.course ?? m.h, ROLE.tortue.v] : null;
  },
  // Un cran par seconde, vers la lumière.
  minuit(n, m, b, dt) {
    m.tick -= dt;
    if (m.tick <= 0) {
      m.tick = TICK;
      if (b && dist(m, b) > 2) {
        m.course = toward(m, b);
        m.hop = Math.min(HOP, dist(m, b));
        n.emit('cran-minuit', { x: m.x, y: m.y });
      }
    }
    const go = Math.min(m.hop, HOP * 3.4 * dt);
    m.hop -= go;
    return go > 0 ? [m.course, go / dt] : [m.h, 0];
  },
  narcisse(n, m) {
    const b = n.nearBeam(mirrored(m));
    const r = mirrored(b);
    m.lit = !!b.held && dist(m, r) < b.R + 3;
    if (!m.lit) return null;
    return dist(m, r) > 1.5 ? [toward(m, r), ROLE.narcisse.v] : [m.h, 1];
  },
  nuee: (n, m, b) => (b ? [dist(m, b) > 0.3 ? toward(b, m) : m.h, ROLE.nuee.v] : null),
  // Dessous, on ne le voit pas, et il va tout droit.
  ver(n, m, b, dt) {
    const cycle = m.t % 6;
    const want = cycle > 4.2 ? 1 : 0;
    if (want && m.under < 0.05) n.emit('plonge', { x: m.x, y: m.y });
    m.under = clamp(m.under + (want ? dt : -dt) * 2.6, 0, 1);
    if (m.under > 0.5) {
      m.lit = false;
      return [m.h, 6];
    }
    return follow(m, b);
  },
};
function follow(m, b) {
  if (!b) return null;
  return dist(m, b) > 1.5 ? [toward(m, b), ROLE[m.type].v] : [m.h, 1.5];
}

function stepGuest(n, m, dt) {
  const { berth } = m;
  m.t += dt;
  if (m.state === 'pose') return pose(n, m, dt);
  if (m.state === 'couche') {
    if (curl(m, dt) < 1) return;
    m.state = 'pose';
    m.t = 0;
    return;
  }
  const inside = Math.abs(m.x) < n.hw - 8 && Math.abs(m.y) < n.hh - 8;
  if (m.state === 'vient' && inside) m.state = 'attend';
  const b = n.lightOn(m, 3);
  m.lit = !!b;
  let go = GAITS[m.type] ? GAITS[m.type](n, m, b, dt) : follow(m, b);
  // Oublié, il tourne en rond ; Minuit et Barbe-d'Orage restent plantés là.
  go ??= [m.h + 0.5, m.type === 'nuee' ? 0.6 : 1.8];
  if (!inside && !(m.lit && go[1] > 2)) go = [toward(m, ISLE), 5];
  // Près de sa marque, il a compris.
  const near = dist(m, berth);
  if (inside && near < BERTH_R + 3 && m.under < 0.5) go = [toward(m, berth), Math.max(6, ROLE[m.type].v * 0.7)];
  const others = n.friends.filter((o) => o !== m && (o.state === 'pose' || o.state === 'couche')).map((o) => ({ x: o.berth.x, y: o.berth.y, r: 6.5 }));
  m.h = steer(m.h, n.safeHeading(m, go[0], 9, [ISLE, ...others]), ROLE[m.type].turn * dt);
  m.v = m.type === 'minuit' ? go[1] : m.v + (go[1] - m.v) * Math.min(1, dt * 2.5);
  advance(m, dt);
  // Personne ne monte sur l'île, ni ne quitte la mer une fois entré.
  const d = Math.hypot(m.x, m.y);
  const shore = ISLAND_R + m.r + 1;
  if (d < shore) [m.x, m.y] = [(m.x / d) * shore, (m.y / d) * shore];
  if (m.state === 'attend') [m.x, m.y] = [clamp(m.x, 4 - n.hw, n.hw - 4), clamp(m.y, 4 - n.hh, n.hh - 4)];
  if (m.under > 0.5 || dist(m, berth) > (m.trail.length ? BERTH_R : 3.5)) return;
  m.state = 'couche';
  m.t = 0;
  m.lit = false;
  m.under = 0;
  if (m.trail.length) berth.h = toward(berth, m);
  n.tale.placed++;
  n.emit('marque', { x: berth.x, y: berth.y, who: m.type, placed: n.tale.placed, of: CAST.length });
  n.emit('conte', { key: m.type, i: 1 });
}

// En place, tourné vers l'appareil.
function pose(n, m, dt) {
  m.v = 0;
  m.h = steer(m.h, SOUTH, 1.6 * dt);
  if (n.tale.act !== 'douze') m.lit = false;
}
