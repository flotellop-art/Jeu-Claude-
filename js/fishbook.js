// L'album du lamparo : cinq poissons par mer, et ce que le filet remonte sans qu'on le demande.
// `kind` : un banc, un rare, le roi de sa mer, ou un truc. `way` : ce que la lumière lui fait (voir lamparo.js).
// `cm` : sa taille ordinaire. `look` : sa forme, son dos, son ventre, ses marques et sa queue (voir fishart.js).

export const WAY_WORDS = {
  suit: 'Suit la lumière, sans discuter.',
  vif: 'S’ennuie dès que la lumière s’arrête.',
  calme: 'Au premier geste brusque, plus personne.',
  farouche: 'Fuit la lumière : on le pousse par-derrière.',
  timide: 'Reste au bord du rond, jamais dedans.',
  saute: 'Avance par bonds. En l’air, le filet le manque.',
  derive: 'Va où le courant l’emmène.',
};
const POINTS = { banc: 20, rare: 80, roi: 300, truc: 5 };
export const pointsOf = ({ kind, way }) => (kind === 'banc' && way === 'suit' ? 10 : POINTS[kind]);
export const SHOAL = { suit: 12, vif: 8, calme: 7, farouche: 8, timide: 8, saute: 7, derive: 1 }; // combien ils voyagent ensemble

const sea = (id, ...list) => list.map(([slug, kind, name, words, way, cm, look]) => ({ id: slug, sea: id, kind, name, words, way, cm, look }));

export const FISH = [
  ...sea('cap',
    ['sardine', 'banc', 'La sardine', 'Voyage serrée. Même au large, par habitude.', 'suit', 16, { form: 'fuseau', c: '#4d7fa6', d: '#dfeaf0', a: '#f2f7fa', marks: 'points' }],
    ['rouget', 'banc', 'Le rouget de l’Isle', 'Siffle la Marseillaise à marée haute.', 'vif', 24, { form: 'fuseau', c: '#d9503f', d: '#f6d3b8', a: '#3f6fb5', marks: 'bandes' }],
    ['sole', 'banc', 'La sole mineure', 'Se joue à plat, en bémol.', 'calme', 31, { form: 'plat', c: '#b08a5a', d: '#e6d2a6', a: '#6f4f32', marks: 'notes' }],
    ['bar', 'rare', 'Le bar du coin', 'Ouvert tard. Ferme quand on allume.', 'farouche', 58, { form: 'gros', c: '#5f7f79', d: '#d9e2d2', a: '#f2b544', marks: 'raies' }],
    ['loup', 'roi', 'Le vieux loup de mer', 'Quarante ans de navigation, et toujours pas mouillé.', 'suit', 94, { form: 'gros', c: '#5c6f86', d: '#cfd8df', a: '#2c3a4d', marks: 'cicatrice', plus: 'pipe' }],
    ['botte-gauche', 'truc', 'Une botte gauche', 'Il manque la droite.', 'derive', 34, { objet: 'botte', c: '#5b4a35', a: '#8a6f4a' }]),
  ...sea('glace',
    ['hareng', 'banc', 'Le hareng frileux', 'Vit en banc pour se tenir chaud.', 'suit', 25, { form: 'fuseau', c: '#3f6d92', d: '#e4f0f5', a: '#d6433a', marks: 'echarpe' }],
    ['lieu', 'banc', 'Le lieu commun', 'Tout le monde en parle. Personne ne l’a écouté.', 'vif', 47, { form: 'gros', c: '#6a7d5c', d: '#dfe3cc', a: '#93a57e', marks: 'aucune' }],
    ['morue', 'banc', 'La morue boréale', 'Certains soirs, ses nageoires éclairent tout le fjord.', 'calme', 72, { form: 'gros', c: '#2f5c6e', d: '#bfe6dc', a: '#6cf0b4', marks: 'aurore', lueur: 0.35 }],
    ['saumon', 'rare', 'Le saumon fumé', 'Jure qu’il a arrêté.', 'saute', 78, { form: 'fuseau', c: '#e07a5a', d: '#f7cdb2', a: '#8a4a3a', marks: 'points', plus: 'fumee' }],
    ['omble', 'roi', 'L’omble chevalier', 'Armure complète, heaume compris. Il ne recule jamais : il n’a pas la place.', 'calme', 88, { form: 'gros', c: '#8f9fb0', d: '#dce5ec', a: '#d6433a', marks: 'plaques', plus: 'heaume' }],
    ['botte-droite', 'truc', 'Une botte droite', 'Ce n’est pas la même pointure.', 'derive', 41, { objet: 'botte', c: '#2f5a4a', a: '#4f8a70', flip: true }]),
  ...sea('feu',
    ['braise', 'banc', 'Le poisson-braise', 'Déjà cuit. Ça ne l’empêche pas de vivre.', 'suit', 18, { form: 'fuseau', c: '#4a2a2e', d: '#ff8a3c', a: '#ffd06a', marks: 'ecailles', lueur: 0.5 }],
    ['piment', 'banc', 'Le piment de mer', 'À ne pas confondre avec l’autre, surtout en cuisine.', 'vif', 14, { form: 'long', c: '#d63a2f', d: '#f0705a', a: '#4f9a4a', marks: 'aucune', plus: 'pedoncule' }],
    ['rascasse', 'banc', 'La rascasse', 'Pique. S’en excuse. Repique.', 'timide', 29, { form: 'haut', c: '#a8402f', d: '#eec09a', a: '#f2c06a', marks: 'epines' }],
    ['merlan', 'rare', 'Le merlan frit', 'Regarde la lumière avec ces yeux-là.', 'calme', 36, { form: 'fuseau', c: '#d9a04a', d: '#f7dfa8', a: '#a8702a', marks: 'panure', oeil: 'amour' }],
    ['dragon', 'roi', 'Le dragon de mer', 'Souffle le chaud. Pour le froid, voir la Banquise.', 'vif', 120, { form: 'long', c: '#2f8a6a', d: '#f2c94c', a: '#e8503a', marks: 'feuilles', plus: 'flamme' }],
    ['casserole', 'truc', 'Une casserole', 'Le poisson a filé avec le couvercle.', 'derive', 28, { objet: 'casserole', c: '#8a96a0', a: '#3a2f2a' }]),
  ...sea('ys',
    ['chat', 'banc', 'Le poisson-chat de gouttière', 'Dort sur les toits d’Ys. Retombe toujours sur ses nageoires.', 'timide', 44, { form: 'gros', c: '#6b6478', d: '#d8cfd9', a: '#f0b8c0', marks: 'tigre', plus: 'moustaches' }],
    ['raie', 'banc', 'La raie publique', 'Liberté, égalité, élasticité.', 'suit', 66, { form: 'raie', c: '#5a7fb0', d: '#f2f2f2', a: '#d6433a', marks: 'cocarde' }],
    ['carpe', 'banc', 'La carpe muette', 'N’a rien à déclarer.', 'calme', 52, { form: 'haut', c: '#b5803a', d: '#f0dcae', a: '#7a5222', marks: 'ecailles', plus: 'pansement' }],
    ['clown', 'rare', 'Le poisson-clown', 'Fait rire les cloches. Elles sont bon public.', 'saute', 12, { form: 'haut', c: '#f07a2f', d: '#ffb066', a: '#ffffff', marks: 'larges', plus: 'nez' }],
    ['esturgeon', 'roi', 'L’esturgeon du roi', 'Porte toujours la couronne. Personne n’a osé lui dire, pour la ville.', 'timide', 210, { form: 'long', c: '#4f6f6a', d: '#d9d3b4', a: '#f2b544', marks: 'plaques', plus: 'couronne' }],
    ['cle', 'truc', 'La clé de la ville', 'La ville est juste en dessous. Personne n’a retrouvé la serrure.', 'derive', 22, { objet: 'cle', c: '#e0b040', a: '#a87a1f' }]),
  ...sea('bout',
    ['comete', 'banc', 'La comète à nageoires', 'Revient tous les soixante-seize ans. Celle-ci est en avance.', 'vif', 33, { form: 'fuseau', c: '#6a5ad0', d: '#d9d0ff', a: '#8ff0ff', marks: 'trainee', tail: 'voile', lueur: 0.45 }],
    ['hippocampe', 'banc', 'L’hippocampe au galop', 'Prend les haies très au sérieux.', 'saute', 15, { form: 'hippo', c: '#e0a03c', d: '#ffe3a0', a: '#b8702a', marks: 'plaques' }],
    ['etoile-mer', 'banc', 'L’étoile de mer filante', 'Fais un vœu. Elle a déjà fait le sien.', 'suit', 19, { form: 'etoile', c: '#f28aa8', d: '#ffd0dc', a: '#fff2b0', marks: 'points', lueur: 0.4 }],
    ['lune', 'rare', 'Le poisson-lune', 'Plein tous les vingt-huit jours.', 'calme', 180, { form: 'lune', c: '#aebfd6', d: '#eef3fa', a: '#8296b4', marks: 'crateres', lueur: 0.3 }],
    ['baudroie', 'roi', 'La baudroie de l’infini', 'Sa lanterne était allumée avant la première étoile.', 'timide', 140, { form: 'haut', c: '#2a2350', d: '#4a3d80', a: '#a8ff9a', marks: 'etoiles', plus: 'lanterne' }],
    ['boussole', 'truc', 'Une boussole', 'Indique la cuisine.', 'derive', 8, { objet: 'boussole', c: '#c9a04a', a: '#d6433a' }]),
  ...sea('ciel',
    ['volant', 'banc', 'Le poisson volant, classe éco', 'Pas de place pour les nageoires.', 'saute', 27, { form: 'fuseau', c: '#4a90c0', d: '#eaf6fb', a: '#9fd6ee', marks: 'hublots', plus: 'ailes' }],
    ['ablette', 'banc', 'L’ablette de brume', 'On en a vu mille. Ou deux.', 'suit', 13, { form: 'fuseau', c: '#a9bcd0', d: '#f7fafd', a: '#ffffff', marks: 'aucune' }],
    ['thon', 'banc', 'Le thon supérieur', 'Te parle de haut. À cette altitude, c’est la moindre des choses.', 'vif', 96, { form: 'gros', c: '#33507a', d: '#d5deea', a: '#f2c94c', marks: 'bandes', plus: 'monocle' }],
    ['avril', 'rare', 'Le poisson d’avril', 'Regarde dans ton dos.', 'farouche', 21, { form: 'papier', c: '#ffffff', d: '#e6ecf2', a: '#8fb4d8', marks: 'cahier' }],
    ['espadon', 'roi', 'L’espadon des orages', 'Paratonnerre de naissance.', 'vif', 260, { form: 'fuseau', c: '#2f3f74', d: '#b9c8ee', a: '#ffe25a', marks: 'eclair', plus: 'epee' }],
    ['parapluie', 'truc', 'Un parapluie', 'Retourné. L’expéditeur aussi.', 'derive', 84, { objet: 'parapluie', c: '#d6433a', a: '#3a2f2a' }]),
  ...sea('sable',
    ['silure', 'banc', 'Le silure sec', 'N’a jamais vu l’eau. En parle très bien.', 'suit', 62, { form: 'long', c: '#b8834a', d: '#ecd3a0', a: '#7f5426', marks: 'aucune', plus: 'moustaches' }],
    ['dromadorade', 'banc', 'La dromadorade', 'Une bosse de réserve, pour les longues traversées.', 'calme', 48, { form: 'haut', c: '#d9a95a', d: '#f7e2b0', a: '#a8702a', marks: 'ecailles', plus: 'bosse' }],
    ['fennec', 'banc', 'Le fennec de fond', 'De grandes oreilles, pour entendre venir la lumière.', 'farouche', 26, { form: 'fuseau', c: '#e8b26a', d: '#fff0d0', a: '#c9803c', marks: 'aucune', plus: 'oreilles' }],
    ['mirage', 'rare', 'Le mirage', 'Il n’était pas là.', 'timide', 40, { form: 'gros', c: '#7fc9d0', d: '#d6f3f2', a: '#ffffff', marks: 'pointille', lueur: 0.25 }],
    ['tanche', 'roi', 'La tanche des mille et une nuits', 'Commence une histoire dès qu’on la remonte. Personne n’a encore osé la couper.', 'calme', 110, { form: 'haut', c: '#7a3f8a', d: '#e8b8d0', a: '#f2c94c', marks: 'croissants', plus: 'turban' }],
    ['arrosoir', 'truc', 'Un arrosoir', 'Quelqu’un y a cru.', 'derive', 38, { objet: 'arrosoir', c: '#4f9a6a', a: '#2f6a45' }]),
  ...sea('miroir',
    ['vairon', 'banc', 'Le vairon', 'Un œil bleu, un œil vert. Son reflet a les mêmes, à l’envers.', 'suit', 9, { form: 'fuseau', c: '#5a8ab8', d: '#e0f0e8', a: '#5fd08c', marks: 'moitie', oeil: 'vairon' }],
    ['truite', 'banc', 'La truite au miroir', 'Se recoiffe entre deux vagues.', 'timide', 37, { form: 'fuseau', c: '#a88ad0', d: '#f3e6fa', a: '#e8628f', marks: 'points', plus: 'meche' }],
    ['double', 'banc', 'Le bar double', 'On en commande un, on en voit deux.', 'vif', 42, { form: 'gros', c: '#4a6ab0', d: '#ccd9f5', a: '#9fc0ff', marks: 'jumeau' }],
    ['verre', 'rare', 'Le poisson de verre', 'On voit ce qu’il a mangé. Restons discrets.', 'calme', 23, { form: 'haut', c: '#bfe9f2', d: '#eefcff', a: '#7fb8c9', marks: 'arete', lueur: 0.3 }],
    ['diamant', 'roi', 'La carpe diamant', 'Cinquante-huit facettes. A déjà refusé trois bagues.', 'suit', 75, { form: 'haut', c: '#9fd8f5', d: '#ffffff', a: '#5fa8d8', marks: 'facettes', lueur: 0.45 }],
    ['peigne', 'truc', 'Un peigne', 'Il y manque deux dents. À Narcisse aussi, dit-on.', 'derive', 17, { objet: 'peigne', c: '#e0a8c8', a: '#a8628a' }]),
  ...sea('meca',
    ['boite', 'banc', 'La sardine en boîte', 'Livrée avec sa clé.', 'suit', 15, { form: 'fuseau', c: '#8a9aa6', d: '#dfe6ea', a: '#e0b040', marks: 'rivets', plus: 'cle' }],
    ['scie', 'banc', 'Le poisson-scie circulaire', 'Tourne en rond, mais ça avance.', 'vif', 54, { form: 'lune', c: '#aab6bf', d: '#e3eaee', a: '#d6433a', marks: 'dents' }],
    ['marteau', 'banc', 'Le requin-marteau, et son clou', 'Inséparables depuis l’atelier.', 'saute', 70, { form: 'fuseau', c: '#6b7f92', d: '#d6dfe6', a: '#a8672f', marks: 'aucune', plus: 'marteau' }],
    ['anguille', 'rare', 'L’anguille à ressort', 'On la remonte par la queue.', 'saute', 65, { form: 'long', c: '#c98a3a', d: '#f5d68a', a: '#7a4a1a', marks: 'spires' }],
    ['turbot', 'roi', 'Le turbot compressé', 'De zéro à cent nœuds en une marée.', 'vif', 82, { form: 'plat', c: '#b8452f', d: '#f0c8a0', a: '#e0b040', marks: 'rivets', plus: 'turbine' }],
    ['reveil', 'truc', 'Un réveil', 'Il sonne encore. Désolé.', 'derive', 12, { objet: 'reveil', c: '#d6433a', a: '#f2e6d0' }]),
];

export const FISH_IDS = FISH.map((f) => f.id);
const BY_ID = new Map(FISH.map((f) => [f.id, f]));
export const fishOf = (id) => BY_ID.get(id);
export const fishesOf = (sea) => FISH.filter((f) => f.sea === sea);
// Le roi d'une mer ne vient que si l'on connaît tout son peuple.
export const kingReady = (book, sea) => fishesOf(sea).every((f) => f.kind === 'roi' || f.kind === 'truc' || book[f.id]);
