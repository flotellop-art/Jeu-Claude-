// « L'almanach du gardien » : douze pages, trois choses à faire sur chacune, et de quoi visiter tout le jeu dans l'ordre.
// Rien n'est compté à part : chaque ligne se lit dans la sauvegarde. `data.almanach` garde seulement la date des pages finies.
import { SEA_IDS } from './seas.js';
import { COUNTS } from './paint.js';
import { collected } from './cabinet.js';
import { starsOfSongs } from './veillee.js';

const sum = (o) => Object.values(o).reduce((n, v) => n + (Number(v) || 0), 0);
const TALLY = {
  ...COUNTS,
  maîtres: (d) => SEA_IDS.filter((id) => d.seas[id].won > 0).length,
  monstres: (d) => d.totals.kills,
  vœux: (d) => d.totals.wishes ?? 0,
  lettres: (d) => sum(d.letters),
  airs: (d) => Object.keys(d.songs).length,
  notes: (d) => starsOfSongs(d.songs),
  nuits: (d) => Object.keys(d.nights).length,
  œuvres: (d) => d.airs.length + d.plans.length,
  peintures: (d) => (d.paint.coat !== 'mer' || d.paint.light !== 'creme' ? 1 : 0),
  défis: (d) => (d.daily.best > 0 ? 1 : 0),
  étapes: (d) => d.tour.stage,
  duels: (d) => d.rush.stage,
  pièces: (d) => collected(d).length,
  retour: (d) => Math.min(1, d.tale),
  photo: (d) => Math.min(1, d.family.won),
};
export const TALLIES = Object.keys(TALLY);

// Une ligne : [ce qu'il faut faire, compteur, combien, le bouton qui y mène].
const page = (id, name, of, saying, ...tasks) => ({ id, name, of, saying, tasks: tasks.map(([text, count, want, go]) => ({ text, count, want, go })) });
export const PAGES = [
  page('janvier', 'Janvier', 'de janvier', 'Qui casse la glace en janvier a les pieds mouillés toute l’année.',
    ['Ramène trente navires.', 'navires', 30, 'titre'], ['Gagne trois étoiles dans les épreuves.', 'étoiles', 3, 'epreuves'], ['Joue un air à la Veillée.', 'airs', 1, 'veillee']),
  page('fevrier', 'Février', 'de février', 'Crêpe sur la coupole, gardien sur l’échelle.',
    ['Vaincs un maître.', 'maîtres', 1, 'titre'], ['Au lamparo, range cinq trouvailles dans l’album.', 'espèces', 5, 'lamparo'], ['Repêche trois lettres.', 'lettres', 3, 'lettres']),
  page('mars', 'Mars', 'de mars', 'Vent de mars sèche la marinière. Parfois, il la garde.',
    ['Rentre au port à la barre.', 'traversées', 1, 'traversees'], ['Chasse cent monstres.', 'monstres', 100, 'titre'], ['Vis une grande nuit.', 'nuits', 1, 'grandes']),
  page('avril', 'Avril', 'd’avril', 'En avril, ne te retourne pas. Personne ne te dira pourquoi.',
    ['Vaincs deux maîtres.', 'maîtres', 2, 'titre'], ['Dessine une mer, ou compose un air.', 'œuvres', 1, 'atelier'], ['Débloque vingt exploits.', 'exploits', 20, 'carnet']),
  page('mai', 'Mai', 'de mai', 'En mai, repeins ce qu’il te plaît. Commence par le haut.',
    ['Au long cours, atteins trois ports avec la même coque.', 'ports', 3, 'traversees'], ['Exauce cinq vœux du port.', 'vœux', 5, 'titre'], ['Donne au phare une nouvelle robe, ou une nouvelle lumière.', 'peintures', 1, 'ile']),
  page('juin', 'Juin', 'de juin', 'La nuit la plus courte est celle où l’on reçoit le plus de monde.',
    ['Vaincs trois maîtres.', 'maîtres', 3, 'titre'], ['Joue le défi du jour.', 'défis', 1, 'defi'], ['Gagne dix étoiles à la Veillée.', 'notes', 10, 'veillee']),
  page('juillet', 'Juillet', 'de juillet', 'Le quatorze, même les phares regardent en l’air.',
    ['À la barre, rentre par cinq chenaux différents.', 'traversées', 5, 'traversees'], ['Range quinze trouvailles dans l’album de pêche.', 'espèces', 15, 'lamparo'], ['Découvre cinq merveilles.', 'merveilles', 5, 'merveilles']),
  page('aout', 'Août', 'd’août', 'Goéland content, glace par terre.',
    ['Vaincs quatre maîtres.', 'maîtres', 4, 'titre'], ['Passe quatre étapes de la Tournée.', 'étapes', 4, 'tournee'], ['Fais la traversée du jour.', 'jours', 1, 'traversees']),
  page('septembre', 'Septembre', 'de septembre', 'À la rentrée, les bateaux se mettent en rang. Les petits devant.',
    ['Vaincs cinq maîtres.', 'maîtres', 5, 'titre'], ['Gagne quarante étoiles dans les épreuves.', 'étoiles', 40, 'epreuves'], ['Ramène cinq cents navires.', 'navires', 500, 'titre']),
  page('octobre', 'Octobre', 'd’octobre', 'Citrouille au sommet, navires inquiets.',
    ['Vis la nuit du retour.', 'retour', 1, 'carnet'], ['Réunis trente-cinq pièces dans le cabinet de curiosités.', 'pièces', 35, 'cabinet'], ['Chasse huit cents monstres.', 'monstres', 800, 'titre']),
  page('novembre', 'Novembre', 'de novembre', 'En novembre, un phare prend froid par le haut.',
    ['Vaincs sept maîtres.', 'maîtres', 7, 'titre'], ['Dans la Grande Veille, endors trois maîtres d’affilée.', 'duels', 3, 'epreuves'], ['Au lamparo, prends un roi.', 'rois', 1, 'lamparo']),
  page('decembre', 'Décembre', 'de décembre', 'Laisse la lampe allumée. Il y a toujours quelqu’un qui rentre tard.',
    ['Vaincs les neuf maîtres.', 'maîtres', 9, 'titre'], ['Au long cours, atteins six ports avec la même coque.', 'ports', 6, 'traversees'], ['Fais la photo de famille.', 'photo', 1, 'carnet']),
];
const ENOUGH = 2; // choses faites sur une page pour décoller la suivante

export const have = (task, data) => Math.min(task.want, TALLY[task.count](data));
export const isDone = (task, data) => have(task, data) >= task.want;
const done = (page, data) => page.tasks.filter((t) => isDone(t, data)).length;
export const stamped = (data) => PAGES.filter((p) => data.almanach[p.id]).length;

// Combien de pages on peut lire : une page finie, ou presque, décolle la suivante.
export function readable(data) {
  let n = 1;
  while (n < PAGES.length && (data.almanach[PAGES[n - 1].id] || done(PAGES[n - 1], data) >= ENOUGH)) n++;
  return n;
}
// La page où l'on en est : la première qui n'est pas finie, parmi celles qu'on peut lire.
export function current(data) {
  const open = PAGES.slice(0, readable(data));
  return open.find((p) => !data.almanach[p.id]) ?? open.at(-1);
}
// Les pages qu'on vient de finir. Elles sont datées au passage. `day` : « 2026-12-24 ».
export function freshPages(data, day) {
  const list = [];
  for (let i = 0; i < readable(data); i++) {
    const p = PAGES[i];
    if (data.almanach[p.id] || done(p, data) < p.tasks.length) continue;
    data.almanach[p.id] = day;
    list.push(p);
  }
  return list;
}
