// Le fantôme d'une épreuve : où allait la lumière, cinq fois par seconde, et à quel moment chaque pas a été franchi.
// Rien ici n'affiche ni ne sauvegarde : voir rivals.js et ghostview.js.
import { clock, trialOf } from './trials.js';

export const RATE = 5; // relevés par seconde
const MOST = 1500; // cinq minutes : la plus longue épreuve
const LINE = 150; // un code ne porte que des mots courts
const WIDE = 1.08; // la lumière dépasse un peu le bord de la mer
const SIGNS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const NAME_LONG = 18;
const TOP = SIGNS.length - 1;

const sign = (v, half) => SIGNS[Math.max(0, Math.min(TOP, Math.round((v / (half * WIDE) + 1) * 0.5 * TOP)))];
const place = (c, half) => ((SIGNS.indexOf(c) / TOP) * 2 - 1) * half * WIDE;
const tenth = (t) => Math.round(t * 10) / 10;
// Ce qu'on compare : la montre et ses pénalités, ou le temps tout nu quand ce sont les lanternes qui comptent.
export const scoreOf = (n) => tenth(n.trial.by === 'temps' ? clock(n) : n.time);
export const cleanWho = (s) => String(s ?? '').replace(/[<>&"`\\]/g, '').replace(/'/g, '’').replace(/\s+/g, ' ').trimStart().slice(0, NAME_LONG);

// Où en est l'épreuve, en pas entiers : navires rentrés, but atteint, ou force du maître par cinquièmes.
export function progressOf(n) {
  const { trial, boss } = n;
  if (trial.duel) return boss ? Math.floor((1 - Math.max(0, boss.hp) / boss.maxHp) * 5 + 1e-6) : 0;
  return trial.goal ? Math.min(n.tally, trial.goal.count) : n.saved;
}

// Relève une épreuve pendant qu'elle se joue.
export class Trace {
  constructor() {
    this.path = '';
    this.off = []; // les relevés où la lumière change d'état ; elle part éteinte
    this.held = false;
    this.steps = []; // la montre à chaque pas franchi
    this.falls = []; // l'heure de chaque naufrage
  }
  // Renvoie les pas franchis depuis la dernière fois : [numéro, montre].
  step(n) {
    while (this.path.length / 2 <= n.time * RATE && this.path.length < MOST * 2) {
      if (n.beam.held !== this.held) {
        this.held = !!n.beam.held;
        this.off.push(this.path.length / 2);
      }
      this.path += sign(n.beam.x, n.hw) + sign(n.beam.y, n.hh);
    }
    while (this.falls.length < Math.min(9, n.lost)) this.falls.push(tenth(n.time));
    const past = [];
    while (this.steps.length < Math.min(60, progressOf(n))) past.push([this.steps.push(tenth(clock(n))), clock(n)]);
    return past;
  }
  // `calm` : la mer tranquille ralentit tout, il faut le dire à celui qu'on défie.
  close(n, { stars, calm = false }) {
    return { id: n.trial.id, value: scoreOf(n), stars, lost: n.lost, calm, who: '', at: [tenth(n.hw), tenth(n.hh)], path: this.path, off: this.off.slice(0, 300), steps: this.steps, falls: this.falls };
  }
}

// Un fantôme lu dans une sauvegarde ou dans un code : complet, ou rien.
export function readGhost(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !trialOf(raw.id)) return null;
  const path = Array.isArray(raw.path) ? raw.path.join('') : raw.path;
  const num = (v, low, high) => (Number.isFinite(v) ? Math.max(low, Math.min(high, v)) : low);
  const list = (v, most, high) => (Array.isArray(v) ? v : []).slice(0, most).map((x) => num(x, 0, high));
  if (typeof path !== 'string' || !/^[\w-]+$/.test(path) || path.length % 2 || path.length > MOST * 2) return null;
  if (!Array.isArray(raw.at) || !(raw.at[0] > 10) || !(raw.at[1] > 10)) return null;
  if (!(raw.value > 0) || !(raw.stars >= 1)) return null;
  return {
    id: raw.id, value: tenth(num(raw.value, 0, 3600)), stars: Math.floor(num(raw.stars, 1, 3)), lost: Math.floor(num(raw.lost, 0, 9)), calm: !!raw.calm, who: cleanWho(raw.who).trim(),
    at: raw.at.slice(0, 2).map((v) => num(v, 10, 400)), path, off: list(raw.off, 300, MOST), steps: list(raw.steps, 60, 3600), falls: list(raw.falls, 9, 3600),
  };
}
// Le même, prêt pour un code : que des mots courts.
export const wire = ({ path, ...rest }) => ({ ...rest, path: path.match(new RegExp(`.{1,${LINE}}`, 'g')) });

// Où était la lumière à l'instant `t`, sur une mer de cette taille ; null une fois l'épreuve finie.
export function lightAt(ghost, t, hw = ghost.at[0], hh = ghost.at[1]) {
  const count = ghost.path.length / 2;
  const k = Math.max(0, t * RATE);
  if (k > count - 1) return null;
  const i = Math.floor(k);
  const j = Math.min(count - 1, i + 1);
  const at = (m) => ({ x: place(ghost.path[m * 2], ghost.at[0]), y: place(ghost.path[m * 2 + 1], ghost.at[1]) });
  const [a, b] = [at(i), at(j)];
  const x = a.x + (b.x - a.x) * (k - i);
  const y = a.y + (b.y - a.y) * (k - i);
  return { x: Math.max(-hw, Math.min(hw, x)), y: Math.max(-hh, Math.min(hh, y)), held: ghost.off.filter((s) => s <= i).length % 2 === 1 };
}

// L'écart avec le fantôme au pas `step` : négatif, on est devant.
export const gapAt = (ghost, step, time) => (ghost.steps[step - 1] === undefined ? null : time - ghost.steps[step - 1]);

// Qui gagne : 1 toi, -1 lui, 0 à égalité. Aux lanternes, celui qui en garde le plus ; sinon, et au temps, le plus rapide.
export function duelWon(ghost, { stars, value }) {
  if (!stars) return -1;
  const lamps = trialOf(ghost.id).by === 'temps' ? 0 : stars - ghost.stars;
  return Math.sign(lamps || tenth(ghost.value - value));
}
