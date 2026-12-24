// « Les six rennes » : la nuit de Noël, le vieux monsieur en rouge a perdu ses rennes et te laisse les rênes.
// On conduit son traîneau comme la Bernique (voir helm.js), au ras des sapins : un cadeau par cheminée, et six rennes à retrouver,
// que la lumière du phare part chercher à l'écart de la route. L'image est dans rideview.js.
import { dist, steer, toward } from './space.js';
import { along, layReefs } from './channel.js';
import { gale } from './passages.js';
import { HULL, kitOf } from './haul.js';

export const RIDE = { name: 'Les six rennes', words: 'Un monsieur en rouge a perdu ses rennes. Il te laisse les rênes.', seed: 7, bends: [16, 128, 5, 56], scenes: [[0.24, 'rafale'], [0.5, 'rafale'], [0.78, 'rafale']] };
export const RIDE_HULL = 4;
const CATCH = 6.2; // un renne se laisse prendre à cette distance
const SHOW = 50; // la lumière part le montrer quand le traîneau arrive à tant de mètres
const TROT = 7.4; // l'allure de Tempête : elle part quand on approche à `START`, et se lasse après `RUN` mètres
const START = 24;
const RUN = 150;

// Où chacun s'est perdu, à cette part du chemin, à `off` mètres de la route, et ce qu'il y fait. `said` : ce qu'on en dit en l'attelant.
export const HERD = [
  { id: 'bernard', name: 'Bernard', at: 0.17, off: 10, gait: 'dort', nose: true, said: 'Bernard dormait debout. Son nez éclaire les sapins : même dans le noir, on file.' },
  { id: 'galette', name: 'Galette', at: 0.3, off: -11, gait: 'dort', said: 'Galette goûtait un toit de chaume. Elle finit toujours ses toits.' },
  { id: 'monique', name: 'Monique', at: 0.42, off: 10, gait: 'tourne', said: 'Monique tournait en rond, avec beaucoup d’assurance.' },
  { id: 'tempete', name: 'Tempête', at: 0.54, off: 3, gait: 'file', said: 'Tempête faisait la course toute seule, et la perdait.' },
  { id: 'flocon', name: 'Flocon', at: 0.71, off: -11, gait: 'dort', said: 'Flocon jouait à cache-cache depuis mardi. Il gagnait.' },
  { id: 'lucien', name: 'Lucien', at: 0.83, off: 14, gait: 'vient', said: 'Lucien te cherchait aussi. Il est très content de lui.' },
];
export const HERD_IDS = HERD.map((r) => r.id);

// Le traîneau est lourd, et chaque renne attelé l'allège.
const paceOf = (team) => 0.96 + 0.03 * team;
export const rideKit = () => Object.assign(kitOf(), { hull: RIDE_HULL - HULL, friends: Infinity, room: 7.4, pace: paceOf(0) });

const GAITS = {
  dort: () => {},
  tourne(n, r, dt) {
    r.turn += dt * 1.15;
    Object.assign(r, { x: r.home.x + Math.cos(r.turn) * 4, y: r.home.y + Math.sin(r.turn) * 4, h: r.turn + Math.PI / 2 });
  },
  file(n, r, dt) {
    if (!r.called || (!r.ran && dist(r, n.helm.ship) > START)) return;
    const step = TROT * dt;
    r.s += step;
    r.ran += step;
    const { x, y, h } = along(n.helm.path, r.s, r.off * Math.cos(r.ran / 14));
    Object.assign(r, { x, y, h });
  },
  vient(n, r, dt) {
    const { ship } = n.helm;
    if (dist(r, ship) > 34) return;
    r.h = steer(r.h, toward(r, ship), 4 * dt);
    r.x += Math.cos(r.h) * 6.5 * dt;
    r.y += Math.sin(r.h) * 6.5 * dt;
  },
};

export const SLEIGH = {
  lay(n, helm, rand) {
    const { path, buoys } = helm;
    helm.herd = HERD.map((r) => {
      const s = path.length * r.at;
      const p = along(path, s, r.off);
      return { ...r, s, x: p.x, y: p.y, h: p.h, home: { x: p.x, y: p.y }, turn: 0, ran: 0, called: false, got: 0, lost: false };
    });
    helm.team = [];
    // Un passage sans sapin va de la route jusqu'à chaque renne.
    const free = helm.herd.flatMap((r) => [0, 0.33, 0.66, 1].map((k) => {
      const p = along(path, r.s - 8 * (1 - k), r.off * k);
      return { x: p.x, y: p.y, r: r.gait === 'tourne' && k === 1 ? 10 : 6 };
    }));
    layReefs(n, [path], buoys, rand, { free, walls: 0.75, more: 130 });
  },
  step(n, dt) {
    const { helm } = n;
    const { ship, light } = helm;
    gale(n, dt);
    if (helm.act !== 'mer') return;
    for (const r of helm.herd) {
      if (r.got || r.lost) continue;
      if (!r.called && helm.s > r.s - SHOW) {
        r.called = true;
        Object.assign(light, { mode: 'chasse', t: 8, prey: r });
        n.emit('sabots', { x: r.x, y: r.y });
      }
      GAITS[r.gait](n, r, dt);
      if (dist(r, ship) < CATCH) harness(n, r);
      else if (helm.s > r.s + 20 || r.ran > RUN) {
        r.lost = r.dead = true;
        n.emit('ratee', { x: r.x, y: r.y });
      }
    }
  },
};

function harness(n, r) {
  const { helm } = n;
  r.got = n.time;
  r.dead = true; // la lumière peut revenir
  helm.team.push(r.id);
  helm.kit.pace = paceOf(helm.team.length);
  if (r.nose) Object.assign(helm.kit, { nose: true, glow: 1.7 }); // son nez rouge montre les sapins, et l'on file même dans le noir
  helm.gust = Math.max(helm.gust, 1.2);
  n.emit('attele', { x: r.x, y: r.y, name: r.name, i: helm.team.length, all: HERD.length });
}

// Une étoile pour être arrivé, une pour quatre rennes, la dernière pour les six et dix cadeaux.
export const TEAM = 4;
export const GIFTS = 10;
export const rideStars = (n) => (n.over !== 'aube' ? 0 : 1 + (n.helm.team.length >= TEAM) + (n.helm.team.length === HERD.length && n.helm.lit >= GIFTS));

// Ce qu'on garde : les étoiles, les cadeaux, le temps, et chaque renne déjà ramené une fois. Renvoie vrai si c'est un record de temps.
export function logRide(book, { stars = 0, gifts = 0, time = 0, team = [] }) {
  if (!stars) return false;
  for (const id of team) book.herd[id] = 1;
  const better = !book.time || time < book.time;
  Object.assign(book, { stars: Math.max(book.stars, stars), gifts: Math.max(book.gifts, gifts), time: Math.round((better ? time : book.time) * 10) / 10 });
  return better;
}
