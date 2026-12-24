// Les sons de « À la barre » : Gérard le moteur, la corne, et les bouées, qui jouent à elles toutes l'air de la mer.
import { songsOf, unroll } from './songs.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Les premières notes de l'air de cette mer, une par bouée.
const tunes = new Map();
export function tuneOf(sea) {
  if (!tunes.has(sea)) tunes.set(sea, unroll(songsOf(sea)[0]).notes.map((n) => n.m));
  return tunes.get(sea);
}

// En traîneau, le refrain de « Vive le vent » : une note par cheminée, dans le ton de la banquise.
let refrain = null;
const carol = () => (refrain ??= unroll(songsOf('glace').find((song) => song.id === 'vent')).notes.map((n) => n.m - 5));

// `s` : le son du jeu, `t` : l'instant, `e` : l'événement.
export const HELM_SOUNDS = {
  bouee(s, t, e, { helm }) {
    const tune = helm.ride ? carol() : tuneOf(helm.sea);
    const m = tune[(e.i - 1) % tune.length] + 12;
    s.bell(m, t, 0.16);
    s.bell(m + 12, t + 0.07, 0.05);
    s.hiss(t, 0.02, 0.16, 0.5, 'bandpass', 900, 0.8, 2.4); // l'élan
    if (e.i === e.all) [0, 4, 7, 12].forEach((k, i) => s.bell(m + k, t + 0.3 + i * 0.09, 0.1));
  },
  ratee: (s, t) => s.tollBell(55, t, 0.025, s.sfx),
  // Un renne, quelque part à l'écart.
  sabots(s, t) {
    s.sleighBells(t, 1, 0.045);
    s.bell(86, t + 0.1, 0.05);
    s.bell(83, t + 0.34, 0.04);
  },
  // Quatre coups de sabot, un renâclement, et le voilà attelé.
  attele(s, t, e) {
    [0, 0.09, 0.2, 0.29].forEach((d, i) => s.hiss(t + d, 0.001, 0.4 - i * 0.05, 0.045, 'bandpass', 820 + (i % 2) * 330, 4));
    s.hiss(t + 0.42, 0.03, 0.1, 0.24, 'bandpass', 900, 1.2, 0.6);
    [71, 74, 79, 83].slice(0, 2 + Math.ceil(e.i / 3)).forEach((m, i) => s.bell(m, t + 0.3 + i * 0.08, 0.09));
    s.sleighBells(t + 0.3, e.i === e.all ? 4 : 2, 0.06);
  },
  // La corne de la Bernique, puis celle du phare, loin devant, qui répond.
  appel(s, t) {
    s.horn(147, t, 0.5, 0.075);
    s.horn(110, t + 0.02, 0.5, 0.05);
    s.horn(73.4, t + 0.75, 0.9, 0.035);
    s.tone('sine', 880, t + 0.8, 0.02, 0.05, 0.5);
  },
  sentinelle(s, t) {
    s.tone('triangle', 392, t, 0.05, 0.05, 0.5, s.sfx, 0.7);
    s.hiss(t, 0.1, 0.1, 0.7, 'bandpass', 700, 1.4, 0.5);
  },
  rafale: (s, t) => s.hiss(t, 0.7, 0.4, 3.6, 'bandpass', 520, 0.9, 1.5),
  // Trois coups de marteau, et la coque tient.
  radoub(s, t) {
    for (const [i, f] of [1500, 1700, 2100].entries()) {
      s.hiss(t + i * 0.17, 0.002, 0.3, 0.05, 'bandpass', f, 4);
      s.tone('triangle', f / 4, t + i * 0.17, 0.002, 0.08, 0.07, s.sfx);
    }
    s.bell(79, t + 0.55, 0.1);
  },
  // Du caoutchouc entre la coque et le rocher.
  amorti(s, t) {
    s.tone('sine', 190, t, 0.004, 0.32, 0.22, s.sfx, 0.45);
    s.hiss(t, 0.004, 0.22, 0.12, 'lowpass', 500, 1);
  },
  quai(s, t) {
    [62, 66, 69, 74].forEach((m, i) => s.bell(m + 12, t + i * 0.12, 0.09));
    s.horn(147, t + 0.7, 0.18, 0.05);
    s.horn(147, t + 1.0, 0.36, 0.05);
    for (let i = 0; i < 5; i++) s.hiss(t + 0.1 + i * 0.13, 0.002, 0.2, 0.05, 'bandpass', 1300, 3); // les cordages
  },
};

// Gérard bat plus vite quand on file. Il se tait à quai.
export function engine(s, helm, now) {
  if (helm.act !== 'mer' || now < (s.nextPuff ?? 0)) return;
  if (helm.ride) return trot(s, helm, now);
  const { v } = helm.ship;
  s.nextPuff = Math.max(now, (s.nextPuff ?? 0) + 0.02) + 0.34 - Math.min(0.2, v * 0.0145);
  s.puffs = ((s.puffs ?? 0) + 1) % 2;
  s.tone('sine', s.puffs ? 66 : 58, now, 0.004, 0.15, 0.1, s.sfx, 0.7);
  s.hiss(now, 0.002, 0.045, 0.05, 'bandpass', s.puffs ? 420 : 340, 1.4);
}

// Les grelots de l'attelage : un battement sur deux plus fort, et d'autant plus de grelots qu'il y a de rennes.
function trot(s, { ship, team }, now) {
  s.nextPuff = Math.max(now, (s.nextPuff ?? 0) + 0.02) + 0.36 - Math.min(0.16, ship.v * 0.012);
  s.puffs = ((s.puffs ?? 0) + 1) % 2;
  const v = (s.puffs ? 0.011 : 0.018) * (0.75 + team.length * 0.09);
  for (const f of [4180, 5230, 6640]) s.tone('sine', f * (0.985 + Math.random() * 0.03), now + Math.random() * 0.012, 0.002, v, 0.14);
  s.hiss(now, 0.002, v * 1.6, 0.06, 'highpass', 7000, 0.8);
}
