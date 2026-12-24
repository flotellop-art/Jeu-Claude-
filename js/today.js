// « Aujourd'hui » : les quatre choses qui changent chaque jour, et le bulletin de mer.
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { makeRng } from './rng.js';
import { delivered } from './album.js';

// Ce qu'on peut faire d'ici ce soir. `done` lit la sauvegarde : rien n'est compté à part.
export const CHORES = [
  { id: 'defi', done: ({ daily }, day) => daily.day === day && daily.best > 0 },
  { id: 'route', done: ({ route }, day) => route.day === day && route.lit > 0 },
  { id: 'ciel', done: ({ voute }, day) => voute.jour === day },
  { id: 'image', done: ({ album }, day) => delivered(album, day) },
];
export const doneToday = (data, day) => CHORES.filter((c) => c.done(data, day)).length;

// Les quatre le même jour : la journée est pleine, et on la compte une seule fois.
export function closeDay(data, day) {
  if (data.pleins.last === day || doneToday(data, day) < CHORES.length) return false;
  Object.assign(data.pleins, { last: day, n: data.pleins.n + 1 });
  return true;
}

// --- Le bulletin ------------------------------------------------------------------------

const FROM = ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ouest', 'Ouest', 'Nord-ouest'];
const STATES = ['d’huile', 'belle', 'peu agitée', 'agitée', 'forte'];
const SAND = ['d’huile', 'belles', 'peu agitées', 'agitées', 'fortes'];
const CLOUDS = ['d’huile', 'beaux', 'peu agités', 'agités', 'forts'];
export const REMARKS = {
  cap: ['Moutons en fin de nuit, à rentrer.', 'Un canard géant est signalé au large. Il est signalé tous les ans.', 'Visibilité bonne, sauf pour ceux qui dorment.', 'Kraken de passage. Il ne fait que passer.'],
  glace: ['Un dormeur dérive vers le sud. Ne pas le réveiller.', 'Glaçons dans l’eau, eau dans les bottes.', 'Température : moufles.', 'La banquise craque. Elle fait cela pour attirer l’attention.'],
  feu: ['Cendres en soirée. Rentrer le linge.', 'Eau tiède, comme d’habitude.', 'Un volcan a bougé. C’est une tortue.', 'Risque d’étincelles, moyen. Risque de grillades, élevé.'],
  ys: ['Cloches sous l’eau vers minuit, pour ceux qui les entendent.', 'Marée haute à l’heure dite. Marée basse quand elle voudra.', 'Une maison a traversé la baie. À pied.', 'Sirènes en soirée. Boules de cire conseillées.'],
  bout: ['Au-delà, on ne sait pas.', 'Des rochers en l’air. Baisser la tête.', 'Une pie cherche ce qui brille. Cacher les lanternes.', 'Un orchestre dérive vers l’est. Il joue bien.'],
  ciel: ['Nuages sur les nuages.', 'Averses, mais vers le bas.', 'Quelqu’un gronde dans le nord. Il a une barbe.', 'Oies en V. Laisser la priorité.'],
  sable: ['Marée basse depuis neuf mille ans.', 'Le sable chante en fin de nuit. Faux.', 'Fennecs nombreux, très bien élevés.', 'Un djinn fait le ménage. Fermer les hublots.'],
  miroir: ['Deux fois le même temps, dont un à l’envers.', 'Patineurs sur toute la zone.', 'Un cygne se regarde. Faire le tour.', 'Une vague est prévue. Une seule.'],
  meca: ['Les rouages sont à l’heure. C’est l’heure qui retarde.', 'Remonter les navires avant la nuit.', 'Souris de fer-blanc signalée. Le chat est prévenu.', 'Coucou toutes les heures, et une fois entre les deux.'],
};

// Trois mers parmi celles où l'on va, le même temps pour tout le monde ce jour-là.
export function bulletin(day, seas) {
  const seed = Number(day.replaceAll('-', ''));
  return SEA_IDS.filter((sea) => isOpen(sea, seas)).map((sea, i) => {
    const rand = makeRng(seed * 31 + i * 977);
    const force = 1 + Math.floor(rand() * 6);
    const state = Math.min(4, Math.floor(force / 1.4));
    const water = sea === 'miroir' ? 'Mer plate, évidemment' : sea === 'sable' ? `Dunes ${SAND[state]}` : sea === 'ciel' ? `Nuages ${CLOUDS[state]}` : `Mer ${STATES[state]}`;
    return { sea, order: rand(), text: `${FROM[Math.floor(rand() * FROM.length)]} ${force} à ${force + 1}. ${water}. ${REMARKS[sea][Math.floor(rand() * REMARKS[sea].length)]}` };
  }).sort((a, b) => a.order - b.order).slice(0, 3).map(({ sea, text }) => ({ name: SEAS[sea].name, text }));
}
