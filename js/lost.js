// Les objets perdus : ce que chaque gardien a égaré sur l'île, et ce qu'il en dit. À retrouver pendant la promenade (folk.js).
import { SEA_IDS } from './seas.js';

export const PER_ISLE = 5; // par île : un pour chacun des cinq autres
export const TOP_LOST = PER_ISLE * SEA_IDS.length;

// `his` : comment on en parle à la troisième personne.
export const THINGS = {
  rosalie: [
    { id: 'tasse', name: 'Une tasse bleue', his: 'sa tasse bleue', ask: 'J’ai perdu ma tasse bleue. Elle est partie avec mon café dedans.', thanks: 'Ma tasse ! Vide. Je ne pose pas de question. Merci.' },
    { id: 'gant', name: 'Un gant de cuisine', his: 'son gant de cuisine', ask: 'Mon gant de cuisine s’est envolé. La soupe attend. La soupe n’aime pas attendre.', thanks: 'Mon gant ! Tu auras la première louche. Souffle dessus.' },
  ],
  anselme: [
    { id: 'boussole', name: 'Une boussole', his: 'sa boussole', ask: 'J’ai égaré ma boussole. Au nord de quelque chose, je crois.', thanks: 'Ma boussole ! Elle dit toujours la même chose. C’est reposant.' },
    { id: 'harmonica', name: 'Un harmonica', his: 'son harmonica', ask: 'Mon harmonica a disparu. Si quelqu’un l’a caché exprès, qu’il se dénonce.', thanks: 'Mon harmonica ! Je connais une chanson de quarante-deux couplets. Assieds-toi.' },
  ],
  nour: [
    { id: 'vis', name: 'Une vis dorée', his: 'sa vis dorée', ask: 'Il me manque une vis. Dorée. Si le phare penche, c’est sans rapport.', thanks: 'La vis ! Parfait. Ne t’appuie pas sur la rampe avant demain.' },
    { id: 'cle', name: 'Une clé anglaise', his: 'sa clé anglaise', ask: 'Ma clé anglaise est tombée de ma poche. Avec la poche.', thanks: 'Ma clé anglaise ! Et la poche ? Tant pis, j’en inventerai une autre.' },
  ],
  barnabe: [
    { id: 'botte', name: 'Une botte', his: 'sa botte gauche', ask: 'J’ai perdu une botte. La gauche. Je tourne en rond depuis ce matin.', thanks: 'Ma botte ! Il y a un crabe dedans. On va s’entendre.' },
    { id: 'peigne', name: 'Un peigne à barbe', his: 'son peigne à barbe', ask: 'Mon peigne à barbe s’est sauvé. Ne le dis pas aux autres. ILS SAVENT DÉJÀ ?', thanks: 'Mon peigne ! Trois nœuds, un hameçon, et hop. Comme neuf.' },
  ],
  yse: [
    { id: 'etoile', name: 'Une étoile en papier', his: 'son étoile en papier', ask: 'Une étoile est tombée de ma carte. En papier, heureusement.', thanks: 'Mon étoile ! Je la recolle. Voilà, le ciel est complet.' },
    { id: 'carnet', name: 'Un carnet bleu', his: 'son carnet bleu', ask: 'J’ai perdu mon carnet. Dedans, il y a la liste de ce que je ne dois pas perdre.', thanks: 'Mon carnet ! Page une : ne pas perdre le carnet. Je m’en doutais.' },
  ],
  corbin: [
    { id: 'rouille', name: 'Une clé rouillée', his: 'sa clé rouillée', ask: 'Auriez-vous vu une clé ? Elle ouvre ma cabine. Par trente mètres de fond.', thanks: 'Ma clé ! J’ai fermé en partant, voyez-vous. On n’est jamais trop prudent.' },
    { id: 'bouton', name: 'Un bouton de cuivre', his: 'son bouton de cuivre', ask: 'Un bouton de mon uniforme s’est fait la malle. On ne coule pas dans cette tenue.', thanks: 'Mon bouton ! Me voilà présentable pour trois cents ans.' },
  ],
};

// À qui manque quoi, quand on en a déjà rendu `done` sur cette île. Rien quand tout le monde a retrouvé ses affaires.
export function errandOf(sea, ids, done) {
  if (done >= Math.min(PER_ISLE, ids.length)) return null;
  const at = SEA_IDS.indexOf(sea);
  const id = [...ids].sort()[(done * 2 + at) % ids.length];
  return { id, thing: THINGS[id][at % 2] };
}
export const returned = (lost) => Object.values(lost).reduce((n, v) => n + Math.min(PER_ISLE, v), 0);
