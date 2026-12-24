// « À essayer » : l'accueil propose, chaque jour, une chose du jeu que le joueur n'a jamais ouverte.
import { rushOpen } from './rush.js';
import { tourOpen } from './tour.js';
import { taleOpen } from './epilogue.js';
import { PAGES, current } from './almanac.js';
import { parcelOf } from './parcel.js';

// Du 20 décembre au 6 janvier : l'année des vœux, sinon rien.
export function wishTime(day) {
  const [y, m, d] = day.split('-').map(Number);
  return m === 12 && d >= 20 ? y + 1 : m === 1 && d <= 6 ? y : 0;
}

// Tant que le sapin est là, si l'on n'a pas choisi un autre décor.
function treeUp(d, day) {
  const [, m, n] = day.split('-').map(Number);
  return ((m === 12 && n >= 18) || (m === 1 && n <= 2)) && ['date', 'noel', 'nouvelan'].includes(d.paint.decor);
}

const none = (o) => !Object.keys(o).length;

// `when(partie, jour)` : la chose est accessible, et neuve. L'action est celle d'un bouton du jeu.
export const NUDGES = [
  { id: 'epreuves', name: 'une épreuve d’une minute', do: 'epreuves', when: (d) => none(d.trials) },
  { id: 'veillee', name: 'jouer un air avec la lumière', do: 'veillee', when: (d) => none(d.songs) },
  { id: 'lamparo', name: 'pêcher à la lumière', do: 'lamparo', when: (d) => none(d.peche.book) },
  { id: 'puree', name: 'guider les navires au son', do: 'puree', when: (d) => none(d.brume) },
  { id: 'claire', name: 'tracer les constellations', do: 'voutes', when: (d) => none(d.voute.faits) },
  { id: 'barre', name: 'prendre la barre d’un bateau', do: 'traversees', when: (d) => none(d.helm) && none(d.pair) },
  { id: 'voyage', name: 'partir au long cours', do: 'traversees', when: (d) => !none(d.helm) && !d.haul.best && !d.haul.run && d.settings.mains !== 'quatre' },
  { id: 'repeindre', name: 'repeindre la tour toi-même', do: 'repeindre', when: (d) => !d.robes.length },
  { id: 'chasse', name: 'la chasse aux images', do: 'chasse', when: (d) => none(d.album.vues) },
  { id: 'cache', name: 'jouer à cache-cache sur l’île', do: 'cache', when: (d) => !d.seen.cache },
  { id: 'bataille', name: 'une bataille de neige sur l’île', do: 'bataille', when: (d) => !d.seen.bataille },
  { id: 'pied', name: 'te promener à pied sur l’île', do: 'promenade', when: (d) => !d.seen.pied },
  { id: 'bonhomme', name: 'faire un bonhomme de neige', do: 'bonhomme', when: (d, day) => treeUp(d, day) && !d.seen.bonhomme },
  { id: 'chorale', name: 'chanter au pied du sapin', do: 'chorale', when: (d, day) => treeUp(d, day) && !d.seen.chorale },
  { id: 'almanach', name: 'feuilleter l’almanach', do: 'almanach', when: (d) => none(d.almanach) },
  { id: 'jour', name: 'la traversée du jour', do: 'traversees', when: (d) => !none(d.helm) && !d.route.day && d.settings.mains !== 'quatre' },
  { id: 'quatre', name: 'à deux : la barre et la lumière', do: 'quatre-mains', when: (d) => !none(d.helm) && none(d.pair) },
  { id: 'relais', name: 'trente secondes chacun, à plusieurs', do: 'relais', when: (d) => !d.relais.nights },
  { id: 'radio', name: 't’endormir avec Radio-Port', do: 'radio', when: (d) => !d.seen.radio && d.totals.runs > 3 },
  { id: 'fenetre', name: 'laisser l’île allumée, à l’heure qu’il est', do: 'fenetre', when: (d) => !d.seen.fenetre && d.totals.runs > 3 },
  { id: 'peindre', name: 'habiller le phare d’une robe gagnée', do: 'ile', when: (d) => d.paint.coat === 'mer' && d.paint.light === 'creme' && Object.keys(d.paint.known).length > 0 },
  { id: 'defi', name: 'le défi du jour', do: 'defi', when: (d) => !d.daily.best },
  { id: 'atelier', name: 'dessiner ta propre mer', do: 'atelier', when: (d) => !d.plans.length },
  { id: 'ronde', name: 'naviguer dans une mer que tu as dessinée', do: 'atelier', when: (d) => d.plans.length > 0 && none(d.laps) },
  { id: 'boite', name: 'composer un air', do: 'boite-hasard', when: (d) => !d.airs.length && !none(d.songs) },
  { id: 'tournee', name: 'la Tournée des ports', do: 'tournee', when: (d) => tourOpen(d.seas) && !d.tour.best && !d.tour.run },
  { id: 'rush', name: 'les cinq maîtres d’affilée', do: 'epreuves', when: (d) => rushOpen(d.seas) && !d.rush.won && !d.rush.run && taleOpen(d.seas) },
];

// Rien les deux premières parties : on apprend d'abord à guider des navires.
export function nudgeFor(data, day) {
  // Un paquet attend : c'est plus pressé que tout le reste. La veille, on le signale une fois.
  const gift = parcelOf(data, day);
  if (gift === 'pret' || (gift === 'ferme' && data.seen.paquet !== day)) return { id: 'boule', line: 'Un paquet t’attend au pied du sapin', do: 'boule' };
  // Le 24 au soir, quelqu'un passe devant la lune.
  if (day.endsWith('-12-24') && !data.seen.fenetre) return { id: 'fenetre', line: 'Laisse l’île allumée ce soir', do: 'fenetre' };
  if (day.endsWith('-12-24') && !data.seen.pied) return { id: 'pied', line: 'Ce soir, à pied, lève la tête', do: 'promenade' };
  if (data.totals.runs < 2) return null;
  // La saison des vœux, une fois par hiver.
  if (wishTime(day) && data.seen.voeux !== wishTime(day)) return { id: 'voeux', line: 'Une carte de vœux de ton île, à envoyer', do: 'voeux' };
  const list = NUDGES.filter((n) => n.when(data, day));
  // Quand tout a été essayé, l'almanach a toujours une page en cours.
  if (!list.length) return PAGES.every((p) => data.almanach[p.id]) ? null : { id: 'page', name: `la page ${current(data).of} de l’almanach`, do: 'almanach' };
  const turn = [...day].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  return list[turn % list.length];
}
