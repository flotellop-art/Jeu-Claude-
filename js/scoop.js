// L'édition spéciale de « La Gazette du port » : la commande du jour est livrée, et la photo du matin fait la une.
import { MEETS, nameOf } from './safari.js';
import { pieceOf } from './cabinet.js';
import { SEAS } from './seas.js';
import { fmt, lower, plural } from './text.js';

// Par sujet : le titre, et la phrase en dessous.
const FRONT = {
  dauphin: ['Un dauphin sort la tête', 'Puis le reste. Il avait l’air de savoir qu’on le regardait.'],
  canard: ['« Coin »', 'C’est sa seule déclaration. Toute la rédaction l’a trouvée juste.'],
  paquebot: ['Trois cents passagers, une photo', 'Cent quarante avaient les yeux fermés. Il faudra la refaire.'],
  moutons: ['Saut de mouton', 'Le premier a sauté, les autres ont compté. Deux pêcheurs dorment encore.'],
  kraken: ['Tous les bras, une seule photo', 'Il a demandé s’il fallait sourire. On n’a pas su lui dire où.'],
  leviathan: ['Rien à signaler, sauf ça', 'Le Léviathan a ouvert la gueule. Le dentiste du port a fermé son cabinet.'],
  beluga: ['Le sourire du matin', 'Il souriait avant la photo, il souriait après. L’enquête n’a rien donné.'],
  dormeur: ['Réveillé pour la photo', 'Il a demandé l’heure, puis cinq minutes de plus.'],
  briseglace: ['Il a brisé la glace', 'On le disait froid. Il a salué tout le monde, et fendu deux icebergs.'],
  narval: ['Départ lancé chez les narvals', 'Le premier a gagné d’une corne.'],
  sousmarin: ['« Vous ne m’avez pas vu »', 'Le marin du sous-marin se trouvait très bien caché. La photo dit le contraire.'],
  baleine: ['Elle a soufflé', 'Ce n’était pas un soupir. On lui a quand même demandé ce qui n’allait pas.'],
  jonque: ['Un thé au large', 'La jonque a ralenti pour la photo. Personne n’a vu la différence.'],
  meduse: ['Elle s’allume toute seule', 'Pas besoin de flash. Elle l’avait apporté.'],
  regate: ['En tête, et tout seul', 'Ce voilier mène la course. On cherche les autres, et la course.'],
  pirate: ['Pris la main dans le sac', 'Le pirate assure que c’est sa main, et que c’est son sac.'],
  tortue: ['Un volcan fait la planche', 'Il fume un peu, il avance un peu. Les baigneurs ont plié les serviettes.'],
  sirene: ['Elle chantait', 'Notre photographe n’a rien entendu, grâce au pain dans ses oreilles.'],
  thonier: ['Bonne pêche', 'Le capitaine a donné un chiffre. Nous l’avons divisé par trois.'],
  ermite: ['Le nez à la fenêtre', 'Il a refermé aussitôt. Nous avions déjà la photo.'],
  reverberes: ['Un trottoir au large', 'Il est à trente brasses de fond, et bien éclairé. Les chiens d’Ys sont ravis.'],
  murene: ['Elle a bondi, nous aussi', 'La photo est nette. Notre photographe, un peu moins.'],
  ermitage: ['La cathédrale lève la pince', 'Les fidèles parlent d’un signe. L’Ermite parle d’une crampe.'],
  pie: ['La voleuse prend la pose', 'Elle est repartie avec son butin, et le bouchon de notre objectif.'],
  orchestre: ['Concert au milieu de rien', 'La salle était vide. La mer a quand même applaudi.'],
  fantome: ['Personne à bord, de profil', 'C’est son meilleur côté. On voit l’autre au travers.'],
  boule: ['La fièvre du petit matin', 'Elle tournait encore au lever du jour. Personne n’a osé lui dire l’heure.'],
  contrebandier: ['« Ce n’est pas moi »', 'L’homme au drapeau blanc préférait une photo de l’autre côté. De l’autre côté, c’était pareil.'],
  tour: ['L’autre phare', 'Le Phare noir, tous brasiers dehors. Notre lampe n’a pas souhaité réagir.'],
  oie: ['En V, comme à l’école', 'La deuxième en partant de la gauche bavarde.'],
  avion: ['Il tient en l’air', 'De la toile, trois bouts de fil de fer, et beaucoup de confiance.'],
  nimbe: ['Averse très locale', 'Il pleuvait sous ce nuage, et nulle part ailleurs. Il dit que c’est de joie.'],
  dirigeable: ['Gros, lent et ravi', 'Le dirigeable est passé à sept heures. À sept heures dix, il passait encore.'],
  tonnerre: ['Il avait prévenu', 'L’oiseau-tonnerre a crié, puis piqué. Notre photographe a crié aussi.'],
  nuee: ['Grosse colère, belles joues', 'Barbe-d’Orage retient son souffle. On lui a demandé de tenir encore un peu.'],
  fennec: ['Tout en oreilles', 'Il a entendu le déclencheur avant nous.'],
  felouque: ['Vent arrière, quatre roues', 'La felouque file entre les dunes. Le cousin à la barre signale qu’elle n’a pas de frein.'],
  scorpion: ['Au trot', 'Le scorpion suivait des traces. C’étaient les nôtres.'],
  djinn: ['Grand ménage dans les dunes', 'Un djinn a tout balayé. On ne retrouve plus le chemin du retour.'],
  serail: ['L’auberge vient à vous', 'Le caravansérail est passé devant chez nous. Il restait une chambre, côté dune.'],
  ver: ['Mille anneaux, une gueule', 'Nous avons compté les anneaux de loin, et la gueule de très loin.'],
  patineur: ['Une pirouette, deux patineurs', 'Le jury a noté celui du haut. Celui du bas fait appel.'],
  gondole: ['Elle a salué deux fois', 'Une pour le photographe, une pour la photo.'],
  gerris: ['Il marche sur l’eau', 'Il ne voit pas ce que cela a d’extraordinaire. Il voudrait qu’on éteigne.'],
  marteau: ['Trois coups avant l’aube', 'Personne n’a ouvert. Il repassera.'],
  opera: ['Lever de rideau', 'La diva a tenu la note jusqu’à la fin de la pellicule.'],
  narcisse: ['Il s’est trouvé très bien', 'Narcisse a demandé un tirage. Puis un autre, plus grand.'],
  poisson: ['Remonté pour la journée', 'Trois tours de clé, et le voilà parti. Il n’a pas prévu de revenir.'],
  tortillard: ['À l’heure, et sur l’eau', 'Le tortillard a sifflé pour la photo. Deux voyageurs sont descendus. Ils le regrettent.'],
  souris: ['On cherche un ressort', 'La souris, elle, ne cherche plus. Voir la photo.'],
  coucou: ['Coucou', 'Il est sorti à sept heures douze pour annoncer midi.'],
  boite: ['Trente-deux notes au large', 'Nous les avons toutes entendues. Nous les entendons encore.'],
  minuit: ['On voit le ressort', 'Minuit avait oublié de refermer. Nous lui avons fait signe, après la photo.'],
};
const OPENING = ['La photo a été prise du toit de la Bernique, au lever du jour.', 'La rédaction voulait cette image depuis ce matin. La voici.', 'Un déclic, et le journal avait sa une.', 'Il fallait se lever tôt, et viser juste.'];
const RECALL = ['Ce qu’on en sait :', 'Pour ceux qui dormaient :', 'Rappel, pour nos lecteurs de la montagne :'];
const SAID = {
  rosalie: '« Il fallait être là », dit Rosalie, qui y était.',
  anselme: '« De mon temps, on dessinait », remarque Anselme. Il a demandé un tirage.',
  nour: '« L’appareil fait aussi le café », précise Nour. Nous n’avons pas goûté.',
  barnabe: '« En vrai, c’est plus gros », assure Barnabé.',
  yse: 'Ysé cherchait une étoile dans le cadre. Elle en a trouvé trois.',
  corbin: 'Corbin a posé aussi. Sur la photo, on voit surtout la mer.',
};
const NEWS = [
  ['Nos lecteurs écrivent', '« Très belle photo. Je l’ai mise au-dessus du buffet. » Le buffet n’a rien dit.'],
  ['Le déclencheur', 'On l’a entendu jusqu’au quai. Trois personnes ont souri sans savoir pourquoi.'],
  ['Chambre noire', 'Notre laboratoire est dans le placard à balais. Merci de frapper avant d’entrer.'],
  ['Flou artistique', 'Une autre vue montrait un pouce. Très beau pouce. On le garde pour dimanche.'],
  ['Pose longue', 'Le facteur est resté une heure sans bouger devant l’objectif. Il n’y avait pas de pellicule.'],
  ['Droit de réponse', 'Le sujet de notre photo se trouve mieux de l’autre profil. Dont acte.'],
  ['Concours', 'Devinez ce que regardait la mouette, juste hors du cadre. À gagner : la mouette.'],
  ['Le prix du cadre', 'Il a doublé depuis ce matin. Le menuisier dit que c’est une coïncidence.'],
];

export const isShot = (shot) => {
  const [sea, id] = String(shot).split('-');
  return Object.hasOwn(MEETS, sea) && MEETS[sea].some((m) => m.id === id);
};
const EVERY = Object.values(MEETS).flat().length;

// Dans une édition spéciale, `night` compte les unes, `saved` les photos de l'album et `score` leurs étoiles.
export function scoop({ shot, keeper, night, saved, score }, rand) {
  const [sea, id] = shot.split('-');
  const [title, deck] = FRONT[id];
  return {
    title, deck, place: 'Édition spéciale',
    lead: [rand.pick(OPENING), rand.pick(RECALL), lower(pieceOf(id).note), SAID[keeper]].join(' '),
    columns: rand.shuffle(NEWS.slice()).slice(0, 2),
    figures: [['Cette photo', '3 étoiles'], ['Dans l’album', `${fmt(saved)} sur ${EVERY}`], ['En tout', plural(score, 'étoile', 'étoiles')], ['À la une', `${fmt(night)} fois`]],
    caption: `${nameOf(id)}. ${MEETS[sea].find((m) => m.id === id).say}. Photo de ce matin, ${SEAS[sea].name}.`,
  };
}
