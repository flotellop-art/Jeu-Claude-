// Les seconds pouvoirs : chaque gardien en apprend un autre, à force de ramener des navires.
// Il remplace alors le premier, au choix, avant de partir. Les règles seulement : l'image est dans artview.js.
import { ISLAND_R, PORT, clamp, dist } from './space.js';
import { KEEPERS } from './keepers.js';
import { MONSTERS } from './monsters.js';
import { hurt } from './bosses.js';
import { gates } from './seas.js';

export const SERVICE = 60; // navires rentrés avec un gardien pour qu'il l'apprenne
export const BLAZE_TIME = 8;
const BLAZE = 0.7; // ce que le grand feu ajoute à la lumière
export const ANCHOR_TIME = 6;
export const NET_TIME = 12;
const NET = 1.5; // taille du filet, en faisceaux
export const HULK_R = 8; // ce que l'étrave balaie, de part et d'autre
export const HULK_SPEED = 40;
const REWIND = 4; // secondes que l'on reprend
const TICK = 0.2;
const BELTS = 2;
const DRY = 2; // secondes d'abri quand une ceinture vient de servir

export const ARTS = {
  rosalie: {
    icon: 'grandfeu', power: 'Grand feu', text: 'Pendant 8 secondes, sa lumière s’élargit et couvre presque trois fois plus de mer.',
    tip: 'ta lumière s’élargit pendant 8 secondes',
    use(n) {
      n.blaze = BLAZE_TIME;
      return true;
    },
  },
  anselme: {
    icon: 'ancre', power: 'Mouillage', text: 'Pendant 6 secondes, tous les navires jettent l’ancre. Ta lumière peut les tourner sur place.',
    tip: 'tous les navires s’arrêtent pendant 6 secondes',
    use(n) {
      if (!n.ships.some((s) => s.state === 'sail' && !s.ghost)) return false;
      n.anchor = ANCHOR_TIME;
      return true;
    },
  },
  nour: {
    icon: 'ceinture', power: 'Ceintures de liège', text: 'Les deux navires les plus menacés en reçoivent une. Elle encaisse leur prochain choc, quel qu’il soit.',
    tip: 'deux navires reçoivent une ceinture de liège, qui encaisse leur prochain choc',
    use(n) {
      const list = n.ships.filter((s) => s.state === 'sail' && !s.ghost && !s.raft && !s.belted)
        .sort((a, b) => (a.lit - b.lit) || a.danger - b.danger || dist(b, PORT) - dist(a, PORT)).slice(0, BELTS);
      for (const s of list) s.belted = true;
      return list.length > 0;
    },
  },
  barnabe: {
    icon: 'filet', power: 'Filet', text: 'Il flotte 12 secondes là où tu éclaires. Les monstres s’y prennent, et y brûlent deux fois plus vite.',
    tip: 'un filet retient les monstres là où tu éclaires',
    use(n) {
      n.net = { x: n.caller.x, y: n.caller.y, R: n.caller.R * NET, t: NET_TIME };
      return true;
    },
  },
  yse: {
    icon: 'rebours', power: 'À rebours', text: 'Les navires reviennent là où ils étaient il y a 4 secondes, même ceux qui viennent de couler.',
    tip: 'les navires reviennent 4 secondes en arrière, même ceux qui viennent de couler',
    use: rewind,
    // Son écho attend le prochain naufrage.
    again: (n) => n.ships.some(sunk) && rewind(n),
  },
  corbin: {
    icon: 'abordage', power: 'Abordage', text: 'Son vaisseau surgit et fonce dans l’axe de ta lumière. Il brise monstres et récifs.',
    tip: 'le vaisseau de Corbin fonce dans l’axe de ta lumière et brise tout',
    use(n) {
      const { a } = n.caller;
      const r = ISLAND_R + 3;
      n.hulk = { x: Math.cos(a) * r, y: Math.sin(a) * r, a, t: 0, hit: false };
      return true;
    },
  },
};

export const served = (id, data) => (Object.hasOwn(data.served, id) ? data.served[id] : 0);
export const learned = (id, data) => served(id, data) >= SERVICE;
export const artOpen = (id, data) => gates.open || learned(id, data);
// Celui que l'on emporte : le second, s'il est appris et choisi.
export const artChosen = (id, data) => !!data.arts[id] && artOpen(id, data);
export const armed = (id, art) => (art ? { ...KEEPERS[id], ...ARTS[id] } : KEEPERS[id]);

// --- Pendant la nuit ------------------------------------------------------------

export function setArts(n, art) {
  n.blaze = 0;
  n.anchor = 0;
  n.net = null;
  n.hulk = null;
  n.nextPast = 0;
  n.keepsPast = art && n.keeper.use === rewind;
}
export const artBusy = (n) => n.blaze > 0 || n.anchor > 0 || !!n.hulk;

// Ce que le grand feu multiplie : il monte et retombe en douceur.
export const glare = (n) => (n.blaze > 0 ? 1 + BLAZE * Math.min(1, n.blaze * 1.6, (BLAZE_TIME - n.blaze) * 4) : 1);
export const netted = (n, f) => !!n.net && dist(f, n.net) < n.net.R + f.r * 0.4;

export function stepArts(n, dt) {
  n.blaze = Math.max(0, n.blaze - dt);
  n.anchor = Math.max(0, n.anchor - dt);
  if (n.net) stepNet(n, dt);
  if (n.hulk) stepHulk(n, n.hulk, dt);
  if (n.keepsPast) remember(n, dt);
}

function stepNet(n, dt) {
  const { net, boss } = n;
  net.t -= dt;
  // Un maître est trop fort pour lui : il le déchire, mais il s'y blesse.
  if (boss && boss.state !== 'dead' && dist(boss, net) < net.R + boss.r * 0.5) {
    n.emit('dechire', { x: net.x, y: net.y });
    hurt(n, boss, 1);
    net.t = 0;
  }
  if (net.t <= 0) n.net = null;
}

function stepHulk(n, h, dt) {
  h.t += dt;
  h.x += Math.cos(h.a) * HULK_SPEED * dt;
  h.y += Math.sin(h.a) * HULK_SPEED * dt;
  const hits = (o, k = 1) => dist(o, h) < HULK_R + o.r * k;
  for (const f of n.foes) if (!f.dead && !MONSTERS[f.type].hidden?.(f) && hits(f)) [f.hp, f.stun] = [0, 0];
  for (const s of n.ships) if (s.ghost && s.state === 'sail' && hits(s)) s.hp = 0;
  for (const o of n.reefs.filter((r) => r.wheel === undefined && !r.under && hits(r, 0.6))) n.breakReef(o);
  for (const o of n.ice.filter((i) => hits(i, 0.6))) n.breakIce(o);
  const { boss } = n;
  if (!h.hit && boss && boss.state !== 'dead' && hits(boss)) {
    h.hit = true;
    hurt(n, boss, 2);
  }
  if (Math.abs(h.x) > n.hw + 14 || Math.abs(h.y) > n.hh + 14) n.hulk = null;
}

// La ceinture éclate à la place du navire ; pendant un instant, plus rien ne l'atteint.
export function popBelt(n, s) {
  s.belted = false;
  Object.assign(s, { safe: DRY, frozen: 0, cold: 0, bump: 0.8, alert: Math.max(s.alert, DRY) });
  if (s.air) Object.assign(s, { alt: 1, fog: 0, wet: 0 });
  if (s.stuck) Object.assign(s, { stuck: false, mire: 0 });
  n.emit('ceinture', { id: s.id, x: s.x, y: s.y });
}

// --- À rebours -----------------------------------------------------------------------

const KEPT = ['x', 'y', 'h', 'v', 'alt', 'fog', 'heat', 'wet', 'frozen', 'cold', 'stuck', 'mire', 'spring', 'swept', 'track', 'leader'];
const sunk = (s) => s.state === 'sink' && !!s.toll && !!s.past?.length;

function remember(n, dt) {
  if ((n.nextPast -= dt) > 0) return;
  n.nextPast += TICK;
  for (const s of n.ships) {
    if (s.state !== 'sail' || s.ghost || !s.entered) continue;
    s.past ??= [];
    s.past.push(Object.fromEntries(KEPT.map((k) => [k, s[k]])));
    if (s.past.length > REWIND / TICK) s.past.shift();
  }
}

function rewind(n) {
  const list = n.ships.filter((s) => sunk(s) || (s.state === 'sail' && s.past?.length));
  if (!list.length) return false;
  const back = [];
  for (const s of list) {
    const from = { x: s.x, y: s.y };
    if (s.state === 'sink') refloat(n, s);
    Object.assign(s, s.past[0], { held: 0, bite: 0, numb: 0, pass: true, bump: 0, alert: Math.max(s.alert, 1.5), fear: 99, age: Math.max(0, s.age) });
    [s.x, s.y] = [clamp(s.x, -n.hw, n.hw), clamp(s.y, -n.hh, n.hh)];
    for (const f of n.foes) if (f.prey === s.id) f.prey = 0;
    back.push([from.x, from.y, s.x, s.y]);
    s.past = [];
  }
  n.emit('arriere', { x: 0, y: 0, back });
  return true;
}
// Le naufrage n'a pas eu lieu : la lanterne, la série et le compte reviennent.
function refloat(n, s) {
  const { cause, combo, price, spared } = s.toll;
  Object.assign(s, { state: 'sail', dockT: 0, toll: null, danger: 99 });
  n.lost--;
  n.causes[cause]--;
  if (!n.causes[cause]) delete n.causes[cause];
  n.combo = Math.max(n.combo, combo);
  n.lives = Math.min(n.maxLives, n.lives + price);
  n.mercy += spared;
  for (const r of n.ships) if (r.raft && r.of === s.id && r.state === 'sail') r.state = 'gone';
  if (s.order) n.callNext();
  n.emit('repris', { id: s.id, x: s.x, y: s.y, kind: s.type, cause });
}
