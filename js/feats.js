// Le carnet de bord : exploits et totaux, gardés d'une partie à l'autre.
import { dist } from './space.js';

export const FEATS = [
  { id: 'port', icon: 'navire', name: 'Premier retour', text: 'Mène un navire au port.' },
  { id: 'canot', icon: 'ring', name: 'Tous à bord', text: 'Ramène des naufragés et rallume une lanterne.' },
  { id: 'parfaite', icon: 'lens', name: 'Nuit parfaite', text: 'Termine une nuit sans perdre de lanterne.' },
  { id: 'serie15', icon: 'sail', name: 'Belle série', text: 'Fais rentrer 15 navires de suite.' },
  { id: 'serie40', icon: 'coin', name: 'Port complet', text: 'Fais rentrer 40 navires de suite.' },
  { id: 'kraken', icon: 'kraken', name: 'Lâche ça', text: 'Fais fuir un kraken.' },
  { id: 'phalenes', icon: 'phalene', name: 'Coup de torchon', text: 'Brûle trois phalènes d’un seul éclat.' },
  { id: 'fantome', icon: 'fantome', name: 'Dernier voyage', text: 'Dissipe un vaisseau fantôme.' },
  { id: 'sobre', icon: 'flame', name: 'Sans éclat', text: 'Termine la nuit 5 ou une suivante sans utiliser d’éclat.' },
  { id: 'leviathan', icon: 'leviathan', name: 'Tueur de monstre', text: 'Au Cap, vaincs le Léviathan.' },
  { id: 'fonte', icon: 'iceberg', name: 'Eau tiède', text: 'Fais fondre un iceberg en entier.' },
  { id: 'degel', icon: 'givre', name: 'Coup de chaud', text: 'Libère trois navires gelés en une nuit.' },
  { id: 'narval', icon: 'narval', name: 'Demi-tour', text: 'Fais fuir des narvals avant leur charge.' },
  { id: 'baleine', icon: 'baleine', name: 'Le grand blanc', text: 'À la Banquise, vaincs la Baleine blanche.' },
  { id: 'pirate', icon: 'pirate', name: 'Naufrageur', text: 'Attire un pirate sur un récif.' },
  { id: 'pirates', icon: 'pirate', name: 'Cimetière à pirates', text: 'Coule quatre pirates en une nuit.' },
  { id: 'tortue', icon: 'tortue', name: 'Volcan éteint', text: 'Dans l’Archipel de feu, vaincs la Tortue-volcan.' },
  { id: 'voleuse', icon: 'pie', name: 'Rends ça', text: 'Reprends leur butin à trois pies en une nuit.' },
  { id: 'voeux', icon: 'etoile', name: 'Cueillette d’étoiles', text: 'Repêche trois étoiles en une nuit.' },
  { id: 'porte', icon: 'porte', name: 'Raccourci', text: 'Fais passer cinq navires par des portes d’étoiles en une nuit.' },
  { id: 'sirene', icon: 'sirene', name: 'Sourde oreille', text: 'Chasse une sirène.' },
  { id: 'volee', icon: 'cloche', name: 'À toute volée', text: 'Fais entendre une cloche à trois navires à la fois.' },
  { id: 'ermitage', icon: 'ermitage', name: 'Pose ça là', text: 'Dans la baie d’Ys, vaincs l’Ermite.' },
  { id: 'tour', icon: 'tour', name: 'Dix minutes', text: 'Au Bout du monde, abats le Phare noir.' },
  { id: 'mouton', icon: 'altitude', name: 'Saute-mouton', text: 'Dans la Mer de nuages, fais passer dix navires par-dessus un pic en une nuit.' },
  { id: 'tonnerre', icon: 'tonnerre', name: 'Plumé', text: 'Chasse un oiseau-tonnerre.' },
  { id: 'ascenseur', icon: 'colonne', name: 'Sans les mains', text: 'Fais remonter cinq navires par l’air chaud en une nuit.' },
  { id: 'nuee', icon: 'nuee', name: 'Après la pluie', text: 'Dans la Mer de nuages, vaincs Barbe-d’Orage.' },
  { id: 'caravane', icon: 'sillon', name: 'À la queue leu leu', text: 'Dans la Mer de sable, fais rentrer cinq navires dans le sillon des autres en une nuit.' },
  { id: 'mirage', icon: 'mirage', name: 'Trop beau pour être vrai', text: 'Dissipe un mirage.' },
  { id: 'ver', icon: 'ver', name: 'Marée montante', text: 'Dans la Mer de sable, vaincs Mille-Anneaux.' },
  { id: 'jumeaux', icon: 'reflet', name: 'Comme deux gouttes d’eau', text: 'Fais rentrer ensemble trois paires de jumeaux en une nuit.' },
  { id: 'recolle', icon: 'felure', name: 'Ni vu ni connu', text: 'Recolle huit fêlures en une nuit.' },
  { id: 'narcisse', icon: 'narcisse', name: 'Lève la tête', text: 'Dans la Mer miroir, vaincs Narcisse.' },
  { id: 'remontoir', icon: 'graisse', name: 'Le tour de clé', text: 'Dans la Mer mécanique, remonte vingt navires à bout de ressort en une nuit.' },
  { id: 'arret', icon: 'rouage', name: 'Arrêt sur image', text: 'Arrête trois roues à la fois.' },
  { id: 'minuit', icon: 'minuit', name: 'Treize coups', text: 'Dans la Mer mécanique, vaincs Minuit.' },
  { id: 'grandfrais', icon: 'vent', name: 'Pied marin', text: 'Vaincs un maître par vent de force 3.' },
  { id: 'ouragan', icon: 'vent', name: 'Œil du cyclone', text: 'Vaincs un maître par vent de force 6.' },
  { id: 'trois', icon: 'map', name: 'Trois mers', text: 'Vaincs les maîtres des trois premières mers.' },
  { id: 'courrier', icon: 'lettre', name: 'Courrier en retard', text: 'Repêche les sept lettres d’une mer.' },
  { id: 'village', icon: 'maison', name: 'Fin de chantier', text: 'Fais bâtir les six constructions d’une île.' },
  { id: 'cadeaux', icon: 'cadeau', name: 'Tournée de Noël', text: 'Du 18 décembre au 2 janvier, repêche trois cadeaux du traîneau en une nuit.' },
  { id: 'merveille', icon: 'rose', name: 'Faites l’une pour l’autre', text: 'Réunis deux améliorations en une merveille.' },
  { id: 'merveilles', icon: 'constellation', name: 'Quinze sur quinze', text: 'Découvre les quinze merveilles.' },
  { id: 'cabinet', icon: 'eye', name: 'Vitrine pleine', text: 'Réunis quarante pièces dans le cabinet de curiosités.' },
  { id: 'visiteurs', icon: 'maison', name: 'Porte ouverte', text: 'Reçois les neuf visiteurs de l’aube.' },
  { id: 'pari', icon: 'medaille', name: 'Registre impeccable', text: 'Gagne le pari de l’inspecteur.' },
  { id: 'voeuport', icon: 'jeton', name: 'Rien à redire', text: 'Exauce dix vœux du port.' },
  { id: 'habitues', icon: 'navire', name: 'Tu connais tout le monde', text: 'Fais de dix navires des habitués du port.' },
  { id: 'duo', icon: 'mirror', name: 'À quatre mains', text: 'À deux, tenez trois nuits.' },
  { id: 'assidu', icon: 'hourglass', name: 'Fidèle au poste', text: 'Joue le défi du jour trois jours d’affilée.' },
  { id: 'epreuves', icon: 'medaille', name: 'À l’épreuve', text: 'Gagne 24 étoiles dans les épreuves.' },
  { id: 'etoiles', icon: 'medaille', name: 'Premier de la classe', text: 'Gagne les 162 étoiles des épreuves.' },
  { id: 'ombre', icon: 'duel', name: 'Plus vite que son ombre', text: 'Dans une épreuve au temps, bats ton propre fantôme.' },
  { id: 'beaujoueur', icon: 'duel', name: 'Beau joueur', text: 'Gagne un défi reçu dans un message.' },
  { id: 'deuxmains', icon: 'maison', name: 'Du métier', text: 'Apprends le second pouvoir d’un gardien, en ramenant soixante navires avec lui.' },
  { id: 'metier', icon: 'maison', name: 'Toute la guilde', text: 'Apprends les six seconds pouvoirs.' },
  { id: 'pleinfeu', icon: 'grandfeu', name: 'Pleins feux', text: 'Fais rentrer trois navires pendant un seul Grand feu de Rosalie.' },
  { id: 'mouillage', icon: 'ancre', name: 'Embouteillage', text: 'Avec Anselme, fais jeter l’ancre à six navires à la fois.' },
  { id: 'bretelles', icon: 'ceinture', name: 'Ceinture et bretelles', text: 'Avec Nour, mène au port un navire que sa ceinture de liège a sauvé.' },
  { id: 'coupdefilet', icon: 'filet', name: 'Coup de filet', text: 'Avec Barnabé, brûle trois monstres dans le même filet.' },
  { id: 'repris', icon: 'rebours', name: 'Rien ne s’est passé', text: 'Avec Ysé, remonte le temps pour effacer un naufrage.' },
  { id: 'elan', icon: 'abordage', name: 'Tout droit', text: 'Avec Corbin, brise trois monstres ou récifs d’un seul abordage.' },
  { id: 'cent', icon: 'coin', name: 'Cent pour cent', text: 'Réussis les quatre-vingt-dix-neuf autres exploits.' },
  { id: 'cartographe', icon: 'map', name: 'Cartographe', text: 'Dans l’atelier, traverse une mer que tu as dessinée.' },
  { id: 'lampions', icon: 'lampions', name: 'Feu d’artifice', text: 'La nuit des lampions, allume-les tous à la fois.' },
  { id: 'souveraine', icon: 'souveraine', name: 'Tapis rouge', text: 'Ramène la Souveraine au port.' },
  { id: 'vague', icon: 'baleines', name: 'Merci, grande dame', text: 'Fais pousser quatre navires par la vague d’une baleine.' },
  { id: 'grandes', icon: 'plancton', name: 'Nuits blanches', text: 'Tiens les dix grandes nuits.' },
  { id: 'jardin', icon: 'floraison', name: 'La main verte', text: 'La nuit où il a plu, fais fleurir presque tout le désert.' },
  { id: 'cavalier', icon: 'bal', name: 'Ouvrir le bal', text: 'La nuit du grand bal, réunis tous les danseurs.' },
  { id: 'ecuyer', icon: 'manege', name: 'Tous en selle', text: 'La nuit du grand manège, réveille les six chevaux à la fois.' },
  { id: 'envolee', icon: 'cerfs', name: 'Une belle envolée', text: 'Fais tirer trois navires à la fois par des cerfs-volants.' },
  { id: 'rush', icon: 'girouette', name: 'La girouette d’or', text: 'Vaincs les cinq maîtres de la Grande Veille.' },
  { id: 'eclair', icon: 'girouette', name: 'Avant le premier café', text: 'Termine la Grande Veille en moins de six minutes.' },
  { id: 'tournee', icon: 'allume', name: 'Du fil doré', text: 'Mène une Tournée jusqu’au bout.' },
  { id: 'coffres', icon: 'epave', name: 'Fond de cale', text: 'Trouve les douze trouvailles de la Tournée.' },
  { id: 'rencontres', icon: 'lueur', name: 'Drôles de gens, la nuit', text: 'Fais les dix-huit rencontres de la Tournée.' },
  { id: 'retour', icon: 'bougie', name: 'Laisse la lampe allumée', text: 'Vis la nuit du retour.' },
  { id: 'famille', icon: 'famille', name: 'Tous sur la photo', text: 'Réunis les huit maîtres pour la photo de famille.' },
  { id: 'immobiles', icon: 'famille', name: 'Personne n’a bougé', text: 'Prends une photo de famille où tout le monde se tient.' },
  { id: 'chandelle', icon: 'partition', name: 'Prête-moi ta plume', text: 'Gagne une étoile à la Veillée.' },
  { id: 'unisson', icon: 'partition', name: 'Oreille absolue', text: 'À l’allure vive, joue un air de la Veillée sans rater une note.' },
  { id: 'repertoire', icon: 'partition', name: 'Tout le répertoire', text: 'Gagne une étoile sur chacun des douze airs de la Veillée.' },
  { id: 'compositeur', icon: 'partition', name: 'De ma composition', text: 'Compose un air dans la boîte à musique, et gagne une étoile avec.' },
  { id: 'canard', icon: 'canard', name: 'Coin', text: 'Mène le canard géant jusqu’au port.' },
  { id: 'douane', icon: 'contrebandier', name: 'Rien à déclarer', text: 'Coince le contrebandier et repêche ses trois ballots.' },
  { id: 'regate', icon: 'regate', name: 'Haie d’honneur', text: 'Salue les cinq voiles d’une régate.' },
  { id: 'chut', icon: 'dormeur', name: 'Chut', text: 'Laisse le dormeur traverser la nuit sans le réveiller.' },
  { id: 'coucou', icon: 'sousmarin', name: 'Coucou', text: 'Trouve trois fois le périscope du sous-marin de poche.' },
  { id: 'java', icon: 'orchestre', name: 'Encore une !', text: 'Éclaire l’orchestre jusqu’au bout de son morceau.' },
  { id: 'bergerie', icon: 'moutons', name: 'Sans s’endormir', text: 'Compte cinq moutons au port, dans la même nuit.' },
  { id: 'fievre', icon: 'boule', name: 'La fièvre de la nuit', text: 'Lance la boule à facettes à toute vitesse.' },
  { id: 'allumeur', icon: 'reverberes', name: 'Allumeur de réverbères', text: 'Rallume les quatre réverbères dans l’ordre, du premier coup.' },
  { id: 'imprevus', icon: 'couronne', name: 'Tout était prévu', text: 'Croise les onze imprévus de la nuit.' },
  { id: 'girouette', icon: 'courant', name: 'Ciel changeant', text: 'Termine sans naufrage une nuit où le temps tourne.' },
  { id: 'photo', icon: 'eye', name: 'Ne bougeons plus', text: 'Prends une photo au milieu d’une nuit.' },
  { id: 'lueur', icon: 'lantern', name: 'Dernière lueur', text: 'Vaincs un maître avec une seule lanterne.' },
  { id: 'veille', icon: 'eye', name: 'Gardien de l’aube', text: 'Atteins la nuit 12.' },
];

// Suit une nuit et renvoie les exploits que ses événements débloquent.
export class Tracker {
  constructor(night) {
    this.night = night;
    this.flashes = 0;
    this.moths = 0;
    this.thawed = 0;
    this.pirates = 0;
    this.stolen = 0;
    this.stars = 0;
    this.gates = 0;
    this.gifts = 0;
    this.crates = 0;
    this.hops = 0;
    this.lifts = 0;
    this.followers = 0;
    this.twins = 0;
    this.mended = 0;
    this.wound = 0;
    this.arts = { home: 0, netted: 0, broken: 0, belts: new Set() }; // ce que fait un second pouvoir
  }
  see(e) {
    const n = this.night;
    const won = [];
    if (e.type === 'port') {
      won.push('port');
      if (e.kind === 'souveraine') won.push('souveraine');
      if (n.combo >= 15) won.push('serie15');
      if (n.combo >= 40) won.push('serie40');
      if (n.blaze > 0 && ++this.arts.home >= 3) won.push('pleinfeu');
      if (this.arts.belts.has(e.id)) won.push('bretelles');
    } else if (e.type === 'rescape') won.push('canot');
    else if (e.type === 'fonte') won.push('fonte');
    else if (e.type === 'degel' && ++this.thawed >= 3) won.push('degel');
    else if (e.type === 'etoile' && ++this.stars >= 3) won.push('voeux');
    else if (e.type === 'cadeau' && ++this.gifts >= 3) won.push('cadeaux');
    else if (e.type === 'ballot' && ++this.crates >= 3) won.push('douane');
    else if (e.type === 'adopte') won.push('canard');
    else if (e.type === 'regatiers') won.push('regate');
    else if (e.type === 'songe') won.push('chut');
    else if (e.type === 'surface') won.push('coucou');
    else if (e.type === 'ovation') won.push('java');
    else if (e.type === 'troupeau') won.push('bergerie');
    else if (e.type === 'fievre') won.push('fievre');
    else if (e.type === 'bonsoir' && e.first) won.push('allumeur');
    else if (e.type === 'porte' && ++this.gates >= 5) won.push('porte');
    else if (e.type === 'cloche' && e.heard >= 3) won.push('volee');
    else if (e.type === 'feu-artifice') won.push('lampions');
    else if (e.type === 'jardin') won.push('jardin');
    else if (e.type === 'bal') won.push('cavalier');
    else if (e.type === 'manege') won.push('ecuyer');
    else if (e.type === 'retend' && ++this.wound >= 20) won.push('remontoir');
    else if (e.type === 'cran' && n.wheels.filter((q) => q.hold > 0).length >= 3) won.push('arret');
    else if (e.type === 'hale' && e.pulling >= 3) won.push('envolee');
    else if (e.type === 'survol' && ++this.hops >= 10) won.push('mouton');
    else if (e.type === 'colonne' && ++this.lifts >= 5) won.push('ascenseur');
    else if (e.type === 'caravane' && ++this.followers >= 5) won.push('caravane');
    else if (e.type === 'jumeaux' && ++this.twins >= 3) won.push('jumeaux');
    else if (e.type === 'recolle' && ++this.mended >= 8) won.push('recolle');
    else if (e.type === 'vague' && e.pushed >= 4) won.push('vague');
    else if (e.type === 'eclat') {
      [this.flashes, this.moths] = [this.flashes + 1, 0];
      Object.assign(this.arts, { home: 0, netted: 0, broken: 0 });
      if (e.icon === 'ancre' && n.ships.filter((s) => s.state === 'sail' && !s.ghost).length >= 6) won.push('mouillage');
    } else if (e.type === 'ceinture') this.arts.belts.add(e.id);
    else if (e.type === 'repris') won.push('repris');
    else if ((e.type === 'fracas' || e.type === 'glace') && n.hulk && ++this.arts.broken >= 3) won.push('elan');
    else if (e.type === 'brule') {
      if (['kraken', 'fantome', 'narval', 'pirate', 'sirene', 'tonnerre', 'mirage'].includes(e.kind)) won.push(e.kind);
      if (e.kind === 'pirate' && ++this.pirates >= 4) won.push('pirates');
      if (n.net && dist(e, n.net) < n.net.R + 3 && ++this.arts.netted >= 3) won.push('coupdefilet');
      if (n.hulk && ++this.arts.broken >= 3) won.push('elan');
      if (e.kind === 'pie' && e.loot && ++this.stolen >= 3) won.push('voleuse');
      if (e.kind === 'phalene' && n.flashTime > 2 && ++this.moths >= 3) won.push('phalenes');
    } else if (e.type === 'victoire') {
      won.push(e.kind);
      if (n.lives === 1) won.push('lueur');
    } else if (e.type === 'fin' && e.result === 'aube') {
      if (n.perfect) won.push('parfaite');
      if (n.perfect && n.turn?.act === 'fait') won.push('girouette');
      if (n.night >= 5 && this.flashes === 0) won.push('sobre');
      if (n.night >= 11) won.push('veille');
    }
    return won;
  }
}
