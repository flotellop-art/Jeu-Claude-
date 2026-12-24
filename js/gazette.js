// « La Gazette du port » : le journal du matin, écrit d'après la partie qui vient de finir. Ici, ce qu'il raconte ; `gazetteview.js` l'imprime.
// Une édition se garde en peu de mots (`readIssue`), et se réécrit toujours pareille : le hasard part de la partie.
import { SEAS, WEATHER } from './seas.js';
import { SPECIALS } from './specials.js';
import { KEEPERS } from './keepers.js';
import { VISITORS } from './visitors.js';
import { SHIPS } from './nights.js';
import { fmt, minutes, plural } from './text.js';
import { makeRng, mixSeed } from './rng.js';
import { isShot, scoop } from './scoop.js';

export const ISSUES_MOST = 12;
const NIGHTS_KEPT = 14; // les veilles sans fin ne gardent que leurs dernières nuits

// --- Ce que le journal retient d'une nuit --------------------------------------------------

// `ships` : ce que le journal de bord a vu passer (Map id → { type, end, cause }). `nameOf(id)` : le nom sur la coque.
export function newsOf(night, ships, nameOf, visitor = '', oddity = '') {
  const all = [...ships].map(([id, s]) => ({ ...s, name: nameOf(id) ?? '' })).filter((s) => s.name);
  const best = all.filter((s) => s.end === 'port').sort((a, b) => (SHIPS[b.type]?.points ?? 0) - (SHIPS[a.type]?.points ?? 0))[0];
  return {
    w: night.plan.special ?? night.plan.weather, s: night.saved, l: night.lost, k: night.kills, r: night.rescued,
    x: all.filter((s) => s.end === 'perdu').slice(0, 2).map((s) => [s.name, s.cause ?? 'recif']), b: best ? [best.name, best.type] : null, v: visitor, o: oddity,
  };
}
// `kind` : '' pour une partie, 'tour' pour la Tournée (`night` compte alors les phares rallumés), 'rush' pour la Grande Veille (les maîtres renvoyés).
// 'une' est l'édition spéciale d'une photo, `shot` : voir scoop.js.
export const issueOf = (run, { won, at, day, no, kind = '', night = run.night, time = 0 }) => ({
  at, no, day, kind, night, time, sea: run.sea, keeper: run.keeper, won: !!won, score: run.score,
  saved: run.stats.saved, lost: run.stats.lost, kills: run.stats.kills, seed: run.seed, news: (run.news ?? []).slice(-NIGHTS_KEPT),
});

const count = (v, most = 1e7) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0);
const word = (v) => (typeof v === 'string' ? v.replace(/[<>&"`\\]/g, '').slice(0, 40) : '');
const own = (book, id) => (Object.hasOwn(book, id) ? book[id] : undefined);
// Une édition lue dans une sauvegarde : complète, ou rien.
export function readIssue(raw) {
  if (!raw || typeof raw !== 'object' || !own(SEAS, raw.sea) || !own(KEEPERS, raw.keeper) || !/^\d{4}-\d\d-\d\d$/.test(raw.day)) return null;
  const news = (Array.isArray(raw.news) ? raw.news : []).filter((n) => n && typeof n === 'object').slice(-NIGHTS_KEPT).map((n) => ({
    w: own(WEATHER, n.w) ? n.w : 'calme', s: count(n.s), l: count(n.l), k: count(n.k), r: count(n.r),
    x: (Array.isArray(n.x) ? n.x : []).filter(Array.isArray).slice(0, 2).map((p) => [word(p[0]), word(p[1])]).filter(([name]) => name),
    b: Array.isArray(n.b) && word(n.b[0]) ? [word(n.b[0]), word(n.b[1])] : null, v: own(VISITORS, n.v) ? n.v : '', o: own(ODDITIES, n.o) ? n.o : '',
  }));
  const shot = raw.kind === 'une' && isShot(raw.shot) ? raw.shot : '';
  if (raw.kind === 'une' && !shot) return null;
  return {
    at: count(raw.at, 1e15), no: count(raw.no), day: raw.day, kind: shot ? 'une' : own(TRIPS, raw.kind) ? raw.kind : '', shot, night: count(raw.night, 9999), time: count(raw.time, 1e5), sea: raw.sea, keeper: raw.keeper, won: !!raw.won, score: count(raw.score, 1e9),
    saved: count(raw.saved), lost: count(raw.lost), kills: count(raw.kills), seed: count(raw.seed, 2 ** 32), news,
  };
}

// --- La une --------------------------------------------------------------------------------

const WON = {
  cap: [['Le Léviathan prend sa retraite', 'Il aurait dit « bon, ça va ». Les pêcheurs restent prudents.'], ['La côte est sûre', 'Le Léviathan est parti sans payer. Personne n’a couru après.']],
  glace: [['La Baleine blanche s’incline', 'Elle regagne les grands fonds. La glace s’ouvre, les moufles aussi.'], ['Dégel général', 'La Baleine blanche s’en va. La Banquise se découvre un printemps.']],
  feu: [['La Tortue-volcan se rendort', 'On demande aux enfants de ne pas crier. Aux volcans aussi.'], ['Bonne nuit, la montagne', 'La Tortue-volcan a fermé un œil. L’autre a suivi.']],
  ys: [['L’Ermite rend la cathédrale', 'Il l’avait prise pour une coquille. Le curé pour une blague.'], ['La cathédrale est de retour', 'Rien ne manque, sauf un vitrail. L’Ermite trouvait qu’il y avait un courant d’air.']],
  bout: [['La tour noire est tombée', 'Trois cents feux verts virent de bord au bout du monde. Ils rentrent.'], ['Ils rentrent !', 'Au bout du monde, la tour noire n’est plus. Prévoir du café.']],
  ciel: [['Barbe-d’Orage fond en larmes', 'Il était en pluie fine au matin. Un arc-en-ciel a été aperçu, puis photographié, puis raté.'], ['Le ciel est dégagé', 'Barbe-d’Orage a tout lâché d’un coup. Les parapluies sont en rupture.']],
  sable: [['Mille-Anneaux lâche prise', 'Il serrait une source. Il y a de l’eau au pied du phare, et déjà un âne.'], ['De l’eau !', 'Mille-Anneaux est reparti sous les dunes. Tout le monde a soif depuis.']],
  miroir: [['Narcisse lève la tête', 'Il a vu qu’il y avait un ciel. Il est parti voir.'], ['Une ride sur l’eau', 'Narcisse s’est envolé. La mer a bougé, pour la première fois depuis longtemps.']],
  meca: [['Minuit a sonné treize fois', 'Puis elle s’est arrêtée. Il fait jour, et personne ne sait quelle heure il est.'], ['L’heure, c’est l’heure', 'Minuit est tombée en panne. Les horlogers parlent d’un beau départ.']],
};
const BEATEN = {
  cap: 'Le Léviathan garde la mer', glace: 'La Baleine blanche dit non', feu: 'La Tortue-volcan ne dort plus', ys: 'L’Ermite garde la cathédrale', bout: 'La tour noire tient bon',
  ciel: 'Barbe-d’Orage tonne encore', sable: 'Mille-Anneaux resserre', miroir: 'Narcisse se trouve toujours très bien', meca: 'Minuit reste minuit',
};
const FALLEN = [
  ['Le phare s’éteint, pas le moral', 'On cherche les allumettes. Tout le monde les avait vues.'],
  ['La mer a gagné. Pour ce soir', 'Le phare rallumera dès la nuit tombée. La mer est prévenue.'],
  ['Panne de lumière au phare', 'Les habitants ont dîné à la bougie. Certains ont trouvé cela très bien.'],
  ['Il fait noir, très noir', 'Un chat a été pris pour un autre chat. L’enquête suit son cours.'],
  ['Le phare se repose', 'La dernière lanterne a fait « pfuit ». On l’a entendue jusqu’à la boulangerie.'],
  ['La nuit la plus longue', 'Elle a duré jusqu’au matin, d’après nos informations.'],
];
const PERFECT = ['Pas un naufrage', 'Tout le monde est rentré. Le quai a manqué de place, et de pain.'];
const RISING = ['Le port affiche complet', 'Un record : on n’avait jamais compté si loin. Il a fallu enlever les chaussures.'];

// Les deux grands voyages : leurs unes, ce que dit l'article, et les chiffres au pied.
const TRIPS = {
  tour: {
    place: 'La Tournée',
    won: [['Tournée générale', 'Tous les phares de la côte sont rallumés. Le café offre la suivante.'], ['On voit clair partout', 'La côte brille d’un bout à l’autre. Les contrebandiers cherchent un autre métier.'], ['La côte se rallume', 'Un phare après l’autre, de port en port. Les chouettes ont porté plainte.']],
    lost: [['La Tournée s’arrête là', 'La barque est rentrée à la rame. Ursule avait gardé la soupe au chaud.'], ['Panne sur la route des phares', 'On a perdu l’allumette. On cherche aussi la boîte.'], ['La côte est à moitié allumée', 'L’autre moitié demande quand on passe. On lui a dit : bientôt.']],
    lead: (won, n) => (won ? 'La Tournée est bouclée : la côte est éclairée, du premier port au dernier.' : n ? `La Tournée s’est arrêtée après ${plural(n, 'phare rallumé', 'phares rallumés')}.` : 'La Tournée s’est arrêtée avant son premier phare.'),
    figures: ({ night, saved, lost, score }) => [['Phares rallumés', fmt(night)], ['Rentrés', fmt(saved)], ['Naufrages', fmt(lost)], ['Points', fmt(score)]],
  },
  rush: {
    place: 'La Grande Veille',
    won: [['Cinq maîtres, une seule nuit', 'Ils sont repartis au fond, l’un derrière l’autre. Le dernier a dit merci.'], ['La plus longue des veilles', 'Cinq géants sont venus voir la lumière. Ils l’ont vue.']],
    lost: [['Ils étaient cinq', 'C’était beaucoup, pour un seul phare. On recommence demain.'], ['La Grande Veille s’interrompt', 'Le maître suivant attendait son tour. Il est vexé.']],
    lead: (won, n) => (won ? 'Les cinq maîtres sont venus l’un après l’autre. Aucun n’est resté.' : n ? `${n > 1 ? `${n} maîtres sur cinq ont été renvoyés` : 'Un maître sur cinq a été renvoyé'} au fond. Le suivant a soufflé la lampe.` : 'Le premier maître a soufflé la lampe. Les quatre autres ont applaudi.'),
    figures: ({ night, time, saved, kills }) => [['Maîtres renvoyés', `${night} sur 5`], ['Temps', minutes(time)], ['Rentrés', fmt(saved)], ['Monstres chassés', fmt(kills)]],
  },
};

// Ce que le gardien a dit à notre envoyé.
const SAID = {
  rosalie: ['« J’ai surtout tenu la lampe », dit Rosalie, qui a surtout tout fait.', 'Rosalie n’a rien déclaré. Elle dormait déjà, debout.', '« La mer a parlé toute la nuit. J’ai répondu », résume Rosalie.'],
  anselme: ['« À bâbord. J’ai dit à bâbord », a répété Anselme à notre envoyé.', 'Anselme a reconnu chaque coque, et trois capitaines.', '« Un port, ça se mérite. Et ça se balaie », rappelle Anselme.'],
  nour: ['« J’ai une idée », a dit Nour. Le quartier a été évacué par précaution.', 'Nour promet une lampe deux fois plus petite et trois fois plus drôle.', '« Ce n’est pas une panne, c’est un prototype », précise Nour.'],
  barnabe: ['« Elle était grosse comme ça », dit Barnabé. Notre photographe n’avait pas assez de recul.', 'Barnabé n’a raté personne. Une bouée porte plainte.', '« La prochaine fois, je prends l’autre harpon », dit Barnabé.'],
  yse: ['« C’était écrit », dit Ysé. Elle ne sait plus sur quelle étoile.', 'Ysé a compté les étoiles pendant la manœuvre. Il en manque une, elle cherche.', '« De là-haut, on a dû bien nous voir », pense Ysé.'],
  corbin: ['« De mon vivant, c’était plus dur », dit Corbin. Il a laissé une flaque sur la chaise.', 'Corbin a refusé le café. Il passe au travers.', '« J’en ai connu qui ne rentraient pas. J’en étais », rappelle Corbin.'],
};

// --- Les nouvelles -----------------------------------------------------------------------------

// Un naufrage, selon ce qui l'a causé. {n} est le nom du navire.
const WRECKS = {
  recif: [['Un récif surgit', '« {n} » l’a touché du bout de la coque. Le récif était là depuis dix mille ans, mais il n’a pas klaxonné.'], ['Aïe', '« {n} » a trouvé un récif que personne ne cherchait. L’équipage est au sec, la soupe non.'], ['Il était pourtant gros', '« Je l’ai pris pour un nuage », dit le capitaine de « {n} » à propos du récif.']],
  ombre: [['Une ombre sous la quille', '« {n} » a senti un frôlement, puis plus de quille du tout. L’ombre court toujours.'], ['Grignoté', 'De « {n} », il reste la barre, une botte et une très bonne histoire.']],
  kraken: [['Huit bras, zéro excuse', 'Le kraken a confondu « {n} » avec un jouet de bain. Il a demandé si on en avait d’autres.']],
  phalene: [['Trop de papillons', 'Les phalènes ont mis « {n} » dans le noir complet. Elles trouvaient cela plus joli.']],
  abordage: [['Priorité à droite', '« {n} » et un autre se sont salués de trop près. Chacun avait la priorité.'], ['Collision polie', '« Après vous », a dit « {n} ». « Je n’en ferai rien », a dit l’autre. Les deux y sont allés.']],
  tourbillon: [['Ça tourne', '« {n} » a fait onze tours avant de disparaître. Le capitaine parle d’un très beau manège.']],
  pirate: [['Les pirates ont encore frappé', 'Ils ont pris la caisse, la carte et la recette du gâteau de « {n} ». Seule la recette est regrettée.']],
  foudre: [['Un éclair de génie', 'La foudre a choisi « {n} », parmi tous. Le mât a refusé de commenter.']],
  gel: [['Pris dans la glace', '« {n} » attend le dégel. L’équipage a appris le patin.']],
  lave: [['Chaud devant', '« {n} » a pris la lave pour un coucher de soleil. Elle allait vite, pour un coucher de soleil.']],
  murene: [['Elle avait faim', 'Une murène a goûté « {n} ». Elle n’a pas repris.']],
  sables: [['Enlisé', '« {n} » s’enfonce d’un pas par heure. On lui apporte le courrier à la pelle.']],
  scorpion: [['Piqué au vif', 'Un scorpion a visité « {n} » sans billet.']],
  fente: [['Passé par la fente', '« {n} » a glissé dans une fêlure de la mer. Il envoie des cartes postales, à l’envers.']],
  double: [['Il s’est rentré dedans', '« {n} » a heurté son propre reflet. Les torts sont partagés.']],
  gerris: [['Une patte de trop', 'Un gerris a marché sur « {n} ». Il marche sur l’eau, il pensait que c’était pareil.']],
  pignon: [['Pris dans l’engrenage', '« {n} » a perdu une aile et gagné une dent.']],
  souris: [['La souris, encore', 'Elle a rongé le ressort de « {n} ». Le chat a un alibi.']],
  coucou: [['Il est l’heure', 'Un coucou est sorti au moment où « {n} » passait. Il a été ponctuel, voilà tout.']],
  toit: [['Un toit sous la mer', '« {n} » a accroché une cheminée d’Ys. Quelqu’un avait laissé la soupe dessus.']],
};
const DEFAULT_WRECK = [['Coup dur', 'On repêche les affaires de « {n} » depuis ce matin. Il manque un chapeau.'], ['Un de moins', '« {n} » manque à l’appel. Son équipage, non. Il demande des chaussettes.']];

// Une arrivée remarquée, selon le navire.
const HOME = {
  barque: ['La barque « {n} » est rentrée à la rame, sans se presser. Elle a fait la queue comme tout le monde.', 'La barque « {n} » est arrivée première. Elle était partie la veille.'],
  voilier: ['Le voilier « {n} » s’est amarré sans un bruit. Tout le quai a chuchoté pour ne pas gâcher.'],
  thonier: ['Le thonier « {n} » est rentré plein. Les chats du port ont signé une pétition de remerciement.'],
  cargo: ['« {n} » a touché le quai, et le quai s’en souvient. Trois assiettes à remplacer.'],
  paquebot: ['« {n} » a débarqué trois cents passagers. Ils ont demandé où se trouvait la plage.', 'À bord de « {n} », l’orchestre jouait encore. Il cherche la fin du morceau.'],
  briseglace: ['Le brise-glace « {n} » est entré au port sans ralentir. Il y a maintenant deux entrées.'],
  jonque: ['« {n} » a accosté avec cent lanternes de papier. On a éteint la nôtre par politesse.'],
  dirigeable: ['Le dirigeable « {n} » s’est posé sur le quai, puis à côté, puis dessus. On l’a attaché.'],
  palace: ['« {n} » a fait escale. Le petit déjeuner est servi jusqu’à onze heures.'],
  opera: ['« {n} » a fait son entrée. Rideau. Applaudissements. Rideau.'],
  tortillard: ['Le tortillard « {n} » est arrivé à l’heure. Un comité d’enquête est nommé.'],
  serail: ['« {n} » a jeté l’ancre dans le sable. Le thé est très sucré.'],
};
const HOME_ANY = ['« {n} » a retrouvé le quai. On lui avait gardé une place au chaud.', 'On a beaucoup agité de mouchoirs pour « {n} ». Il en manque quatre.'];
const HOME_TITLES = ['Une belle arrivée', 'Vu au port', 'À bon port', 'Au chaud'];

const GREAT = {
  plancton: ['La mer s’allume toute seule', 'Le plancton a brillé jusqu’à l’aube. Un gardien de phare s’inquiète pour son emploi.'],
  lampions: ['Fête des lampions', 'On en a compté mille. Le mille et unième était la lune.'],
  souveraine: ['La Souveraine est passée', 'Elle a salué de la main gauche. La droite tenait une tartine.'],
  baleines: ['Passage des baleines', 'Elles étaient grandes, elles étaient calmes, elles n’ont rien acheté.'],
  encre: ['Nuit d’encre', 'On n’y voyait pas son propre nez. Deux personnes l’ont cherché.'],
  convoi: ['Le grand convoi', 'Ils sont passés à la queue leu leu. Le dernier demande si c’est encore loin.'],
  floraison: ['Le désert a fleuri', 'Une seule nuit, comme promis. Les abeilles n’avaient pas été prévenues.'],
  cerfs: ['Il pleut des cerfs-volants', 'Aucun blessé. Beaucoup de nœuds.'],
  bal: ['Le grand bal', 'On a dansé sur l’eau. Les chaussures sèchent sur toute la jetée.'],
  manege: ['Le grand manège tourne', 'Un tour, un sou. Le maire en a fait neuf.'],
};
// Comment a fini l'imprévu de la nuit : l'événement des règles, et ce qu'en dit le journal.
export const ODDITIES = {
  adopte: ['Un canard au port', 'Il est jaune, il est immense, il ne paie pas son anneau. Les enfants ont voté pour le garder.'],
  regatiers: ['La régate est passée', 'Tout le monde a gagné, d’après les participants. Le jury cherche encore l’arrivée.'],
  pris: ['Contrebande', 'On a saisi trois ballots de chaussettes. L’enquête se réchauffe.'],
  audience: ['Visite officielle', 'L’invité de marque a serré toutes les mains du port, dont une deux fois.'],
  songe: ['Chut', 'Un homme a traversé le large dans son lit. Merci de parler bas jusqu’à jeudi.'],
  reveil: ['Tapage nocturne', 'Un dormeur se plaint d’une lumière dans les yeux. Le phare dit qu’il ne faisait que passer.'],
  surface: ['Perdu à cache-cache', 'Un sous-marin demande sa revanche, et un endroit moins éclairé.'],
  ovation: ['Concert en mer', 'L’orchestre a joué jusqu’au bout. Un cargo a dansé. Il s’en excuse auprès du quai.'],
  troupeau: ['Cinq moutons au port', 'Ils sont arrivés trempés, mais ensemble. On les a comptés. Tout le port s’est endormi.'],
  fievre: ['La fièvre de la nuit', 'Une boule à facettes dansait au large. Les monstres sont partis sans leur manteau.'],
  bonsoir: ['Des réverbères au large', 'Il y en a quatre, allumés dans le bon ordre. On cherche maintenant la rue.'],
};
const GUESTS = {
  basile: 'Basile vend des bottes. Il n’en vend qu’une à la fois.', goemone: 'Goémone est repartie avec trois recettes et notre grande casserole.', perle: 'Madame Perle a tout regardé de près, surtout ce qui brillait.',
  octave: 'Octave a laissé une chanson. Elle ne veut plus sortir de la tête de personne.', zoe: 'Zoé est passée. Le quai a été réparé, puis recassé, puis réparé.', anatole: 'Anatole a raconté sa traversée. Il en est à la première heure.',
  colombe: 'Colombe a livré le courrier d’il y a dix ans. Tante Odile va mieux.', sidonie: 'Sidonie a plongé, remonté un coffre, et réclamé une serviette.', chat: 'Un chat a passé la nuit au phare. Il a rendu la clé.',
  mathurin: 'Mathurin a revu la mer. Il la trouve un peu grande.', noel: 'Un monsieur en rouge a demandé la direction du toit.',
};

const FILLER = [
  ['La jetée s’allonge', 'De deux centimètres. Personne ne sait qui.'],
  ['Objet trouvé', 'Une jambe de bois, pointure quarante-deux. S’adresser au café, à cloche-pied.'],
  ['Le concours de nœuds', 'Le gagnant est toujours attaché. On lui apporte ses repas.'],
  ['Mouettes : le dialogue reprend', 'Elles demandent le pain, et aussi le beurre.'],
  ['Le banc du port repeint', 'Six personnes l’ont appris en s’asseyant.'],
  ['La marée a oublié de monter', 'Elle s’est excusée à midi.'],
  ['Une sardine record', 'Elle mesure une sardine et demie.'],
  ['École de voile', 'Les élèves savent partir. Le retour est au programme de l’an prochain.'],
  ['Le brouillard s’explique', 'C’était la lessive de Madame Quillien.'],
  ['Vol à la cantine', 'Une omelette a disparu. Une mouette marche de travers.'],
  ['La bibliothèque rouvre', 'Les livres ont séché. Ils ondulent, mais ils se lisent.'],
  ['Le crabe du quai nord', 'Il avance enfin. De côté, mais il avance.'],
  ['L’horloge du port', 'Elle retarde de dix minutes. Tout le port aussi, donc tout va bien.'],
  ['Conseil municipal', 'On a voté pour le vent d’ouest. Il a gagné d’un souffle.'],
  ['La corne de brume', 'Elle était enrhumée. Personne n’a vu la différence.'],
  ['Le chien du capitaine', 'Il a eu huit chiots et une promotion.'],
];
const ADS = [
  'Perds ancre. La rendre au plus vite, je dérive.', 'Échange rames neuves contre moteur, ou contre bras.', 'Cherche équipage. Ancien équipage aussi.', 'Vends canot, très bon état au-dessus de la ligne d’eau.',
  'Trouvé une île. Si elle est à vous, merci de la décrire.', 'Donne bigorneaux. Beaucoup. Vite.', 'Cours d’accordéon le soir. Voisins, pardon.', 'Loue cabine avec vue. Et avec eau.',
  'Perroquet perdu. Répond à tout le monde.', 'Achète vieux filets, même troués. Surtout troués.', 'Cherche trésor. Partage possible, à discuter après.', 'Vends longue-vue. On n’y voit rien, mais loin.',
  'Capitaine à la retraite cherche tempête modérée, week-ends.', 'Perdu botte gauche. Le pied va bien.', 'Répare horloges, réveils et sirènes.', 'Vends bateau en bouteille. Ou l’inverse.',
  'Garde poissons pendant vos vacances.', 'Cherche nom pour chaloupe. « Titanic » déjà proposé.', 'Offre deux tempêtes contre un beau temps.', 'Tricote pulls pour phares. Grandes tailles.',
];
const STARS = [
  ['Barque', 'Évitez les rochers. Paquebot : aussi.'], ['Voilier', 'Le vent tournera. Vous aussi.'], ['Cargo', 'Une charge vous pèse. C’est le métier.'], ['Paquebot', 'On vous regarde. Tenez-vous droit.'],
  ['Thonier', 'Une belle rencontre, au bout du fil.'], ['Mouette', 'Un sandwich entrera dans votre vie.'], ['Phare', 'Vous brillerez. Comme d’habitude.'], ['Baleine', 'Pensez à respirer.'],
  ['Crabe', 'Ne foncez pas tout droit.'], ['Kraken', 'Vous voulez trop embrasser.'], ['Bigorneau', 'Sortez un peu.'], ['Bouée', 'Des hauts et des bas.'],
];
const SKIES = ['Demain : mer agitée le matin, vexée l’après-midi.', 'Demain : brouillard, puis brouillard, puis on ne sait plus.', 'Demain : vent. Tenir son chapeau, et celui du voisin.', 'Demain : éclaircies possibles entre deux averses obligatoires.', 'Demain : beau. Notre météorologue s’en excuse.', 'Demain : une vague. Puis d’autres.', 'Demain : marée haute, marée basse, dans un ordre à définir.', 'Demain : grand soleil, sauf dehors.'];
const PRICES = ['une sardine', 'deux sardines', 'un sourire', 'un bigorneau', 'trois nœuds', 'une crêpe'];
const CAPTIONS = { won: ['Le phare, ce matin. Il a l’air content.', 'Le phare au lever du jour. Photo de notre envoyé, qui avait froid.'], lost: ['Le phare, juste avant qu’on ne voie plus le phare.', 'Le phare cette nuit. Il faut nous croire.'] };

const NTH = ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième', 'neuvième', 'dixième'];

// Une phrase sur le compte de la nuit : les chiffres exacts sont dans le tableau d'à côté.
function tally(saved, lost, rand) {
  if (!saved && !lost) return 'Aucun navire n’était en mer. Les capitaines avaient lu le journal.';
  if (!saved) return 'Aucun navire n’est rentré. Le port en a profité pour repeindre le quai.';
  if (!lost) return rand.pick(['Tous les navires sont rentrés. On les a recomptés, pour le plaisir.', 'Personne ne manque à l’appel, sauf ceux qui dorment encore.']);
  const share = saved / (saved + lost);
  if (share > 0.9) return rand.pick(['Presque tout le monde est rentré. Les autres sont en route, à pied, par la plage.', 'Le port est plein, à deux ou trois chapeaux près.']);
  if (share > 0.7) return rand.pick(['Beaucoup sont rentrés. On garde une assiette pour les autres.', 'La plupart ont retrouvé le quai, certains sans leur bateau.']);
  return rand.pick(['La mer a gardé quelques bateaux. Elle dit qu’elle les rendra.', 'On compte plus de canots que de navires. Les canots sont contents.']);
}
const sum = (news, k) => news.reduce((n, it) => n + it[k], 0);
const fill = (s, name) => s.replaceAll('{n}', name);

// L'édition entière : ce qu'on lit, colonne par colonne.
export function edition(issue) {
  const { sea, keeper, won, night, saved, lost, kills, news, seed } = issue;
  const rand = makeRng(mixSeed(seed, night * 31 + saved));
  const rest = () => ({ ads: rand.shuffle(ADS.slice()).slice(0, 2), sky: rand.pick(SKIES), stars: rand.shuffle(STARS.slice()).slice(0, 2) });
  if (issue.shot) {
    const page = scoop(issue, rand);
    page.columns.push(rand.pick(FILLER));
    return { ...page, price: rand.pick(PRICES), ...rest() };
  }
  const { name: here, victory } = SEAS[sea];
  const clean = won && !lost;
  const trip = own(TRIPS, issue.kind);
  const [title, deck] = trip ? rand.pick(won ? trip.won : trip.lost.slice(0, night ? 3 : 2)) : clean ? PERFECT : won ? rand.pick(WON[sea]) : night === 7 ? [BEATEN[sea], rand.pick(FALLEN)[1]] : night > 7 ? RISING : rand.pick(FALLEN);

  // Le grand article : les chiffres, puis le gardien.
  const lead = [
    trip ? trip.lead(won, night) : won ? victory : `La dernière lanterne s’est éteinte à la ${NTH[night - 1] ?? `${fmt(night)}e`} nuit.`,
    tally(saved, lost, rand),
    rand.pick(SAID[keeper]),
  ].join(' ');

  // Les nouvelles, les plus fortes d'abord. Trois colonnes, jamais deux fois le même sujet.
  const items = [];
  const add = (weight, item) => items.some((it) => it.item[1] === item[1]) || items.push({ weight: weight + rand() * 1.5, item });
  for (const n of news) {
    if (SPECIALS[n.w] && GREAT[n.w]) add(5, GREAT[n.w]);
    if (ODDITIES[n.o]) add(3.2, ODDITIES[n.o]);
    if (GUESTS[n.v]) add(2.4, [`${VISITORS[n.v].name} de passage`, GUESTS[n.v]]);
  }
  const wrecks = news.flatMap((n) => n.x);
  if (wrecks.length) {
    const [name, cause] = rand.pick(wrecks);
    const [head, text] = rand.pick(own(WRECKS, cause) ?? DEFAULT_WRECK);
    add(4, [head, fill(text, name)]);
  }
  const homes = news.map((n) => n.b).filter(Boolean);
  if (homes.length) {
    const [name, type] = rand.pick(homes);
    add(3, [rand.pick(HOME_TITLES), fill(rand.pick(own(HOME, type) ?? HOME_ANY), name)]);
  }
  const rafts = sum(news, 'r');
  if (rafts) add(3.4, ['Repêchés !', `${rafts > 1 ? `${rafts} canots ont été ramenés` : 'Un canot a été ramené'} au port. Les naufragés vont bien. Ils demandent s’il reste du gâteau.`]);
  if (kills >= 5) add(2.8, ['Du monde sous l’eau', `${kills} monstres ont été priés de rentrer chez eux. La plupart ont demandé où c’était.`]);
  const perfect = news.filter((n) => n.s && !n.l).length;
  if (perfect >= 3 && !clean) add(2.6, ['Sans une égratignure', `${perfect} nuits sans rien perdre. L’assureur du port s’ennuie, et il l’a écrit.`]);
  const fillers = rand.shuffle(FILLER.slice());
  const columns = items.sort((a, b) => b.weight - a.weight).slice(0, 3).map((it) => it.item);
  while (columns.length < 3) columns.push(fillers.pop());
  // Le journal a toujours une nouvelle qui ne sert à rien.
  if (items.length > 2) columns[2] = fillers.pop();

  return {
    title, deck, lead, columns,
    figures: trip ? trip.figures(issue) : [['Rentrés', fmt(saved)], ['Naufrages', fmt(lost)], ['Monstres chassés', fmt(kills)], ['Points', fmt(issue.score)]],
    place: trip?.place ?? here, price: rand.pick(PRICES), caption: rand.pick(CAPTIONS[won ? 'won' : 'lost']), ...rest(),
  };
}
