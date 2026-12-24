// La bobine : tout ce qu'on a fait d'une nuit, geste par geste. Les règles n'ont pas d'autre hasard que leur graine :
// les mêmes gestes, aux mêmes instants, rejouent exactement la même nuit. `montage` en tire un film.
import { Night } from './sim.js';

const WIDE = 10; // nombres par pas : attente ou jeu, durée, puis chaque lumière (x, y, allumée, pouvoir)
const MOST = 90000; // au-delà d'un quart d'heure, on arrête de filmer

// Une copie que la partie ne changera plus. Une épreuve porte ses propres règles, qui ne se copient pas.
const copy = (options) => Object.fromEntries(Object.entries(options).map(([k, v]) => {
  try {
    return [k, structuredClone(v)];
  } catch {
    return [k, v];
  }
}));

// Ce qui mérite qu'on s'arrête : de quoi choisir (`worth`) et de quoi le dire. `name` : le navire, s'il a un nom.
const of = (name) => (name ? ` : ${name}` : '');
const SCENES = {
  victoire: [10, () => 'Vaincu !'],
  repris: [8, (name) => `Repris à la mer${of(name)}`],
  ceinture: [6, (name) => `Sauvé par sa ceinture${of(name)}`],
  adopte: [8, () => 'Canard adopté'],
  perdu: [7, (name) => `Naufrage${of(name)}`],
  surface: [7, () => 'Trouvé !'],
  blesse: [6, () => 'Touché'],
  justesse: [6, (name) => `De justesse${of(name)}`],
  pris: [6, () => 'Le contrebandier est coincé'],
  ovation: [6, () => 'Tout le monde danse'],
  regatiers: [6, () => 'Toute la régate saluée'],
  rescape: [5, () => 'Les naufragés sont sauvés'],
  songe: [5, () => 'Il dort toujours'],
  troupeau: [7, () => 'Tous les moutons au port'],
  bonsoir: [6, () => 'Bonsoir, bonsoir'],
  fievre: [5, () => 'La fièvre de la nuit'],
  audience: [5, () => 'Pile à l’heure'],
  'feu-artifice': [5, () => 'Feu d’artifice'],
  coffre: [5, () => 'Le coffre de Sidonie'],
  kraken: [5, () => 'Le kraken'],
  saut: [4, () => 'Une baleine'],
  abordage: [4, () => 'À l’abordage'],
  lettre: [3, () => 'Une bouteille à la mer'],
  cadeau: [3, () => 'Un paquet du traîneau'],
  eclat: [2, () => 'Le grand pouvoir'],
  port: [1, (name) => (name ? `${name} rentre au port` : 'Bon retour')],
};

export class Reel {
  constructor(options) {
    this.options = copy(options);
    this.steps = new Float64Array(WIDE * 4096);
    this.n = 0;
    this.time = 0; // secondes de jeu filmées
    this.marks = [];
  }

  // Un pas, avec la main du joueur à ce moment-là. `wait` : la nuit n'a pas commencé, seule la lumière bouge.
  shoot(dt, input, wait = false) {
    if (this.n >= MOST) return;
    if ((this.n + 1) * WIDE > this.steps.length) {
      const more = new Float64Array(this.steps.length * 2);
      more.set(this.steps);
      this.steps = more;
    }
    const { mate } = input;
    this.steps.set([wait ? 1 : 0, dt, input.x, input.y, +input.held, +input.flash, mate.x, mate.y, +mate.held, +mate.flash], this.n * WIDE);
    this.n += 1;
    if (!wait) this.time += dt;
  }
  // Ce qui vient d'arriver, pour le retrouver au montage.
  note(events) {
    for (const e of events) {
      if (e.type === 'fin') this.over = e.result;
      if (SCENES[e.type]) this.marks.push({ type: e.type, t: this.time, id: e.id, x: e.x ?? 0, y: e.y ?? 0 });
    }
  }

  // Une nuit neuve, prête à refaire la même chose.
  open() {
    return new Night(copy(this.options));
  }
  // Rejoue le pas `i`. Renvoie sa durée, nulle pendant l'attente.
  play(night, i) {
    const [wait, dt, x, y, held, flash, mx, my, mheld, mflash] = this.steps.subarray(i * WIDE, (i + 1) * WIDE);
    const input = { x, y, held: !!held, flash: !!flash, mate: { x: mx, y: my, held: !!mheld, flash: !!mflash } };
    if (wait) night.moveBeam(dt, input);
    else night.step(dt, input);
    return wait ? 0 : dt;
  }
}

const BEFORE = 1.8; // secondes montrées avant et après le moment choisi
const AFTER = 1.5;
const APART = 9; // au moins, d'un moment à l'autre

// Le montage : l'accéléré de toute la nuit, qui ralentit sur les plus beaux moments.
// `nameOf(id)` donne le nom d'un navire. Renvoie des plans { from, to, speed, mark, words }.
export function montage(reel, nameOf = () => '') {
  const { time, marks } = reel;
  const most = Math.max(1, Math.min(5, Math.floor(time / 18)));
  const chosen = [];
  // Le meilleur d'abord ; à égalité, le plus tard dans la nuit. Deux naufrages au plus, et une fois chaque petite chose.
  for (const m of marks.toSorted((a, b) => SCENES[b.type][0] - SCENES[a.type][0] || b.t - a.t)) {
    if (chosen.length >= most) break;
    const same = chosen.filter((c) => c.type === m.type).length;
    if (same < (SCENES[m.type][0] < 5 ? 1 : 2) && chosen.every((c) => Math.abs(c.t - m.t) > APART)) chosen.push(m);
  }
  chosen.sort((a, b) => a.t - b.t);
  const rest = Math.max(0, time - chosen.length * (BEFORE + AFTER));
  const speed = Math.max(1, rest / Math.max(7, Math.min(16, rest / 7)));
  const shots = [];
  let at = 0;
  for (const m of chosen) {
    const from = Math.max(at, m.t - BEFORE);
    const to = Math.min(time, m.t + AFTER);
    if (from > at) shots.push({ from: at, to: from, speed, mark: null, words: '' });
    shots.push({ from, to, speed: 1.1, mark: m, words: SCENES[m.type][1](nameOf(m.id) ?? '') });
    at = to;
  }
  if (at < time) shots.push({ from: at, to: time, speed, mark: null, words: '' });
  return shots;
}
// Durée du film, en secondes à l'écran.
export const lasts = (shots) => shots.reduce((sum, s) => sum + (s.to - s.from) / s.speed, 0);
