// Les navires ont un nom. Le registre du port se souvient de chacun : ses retours, ses naufrages.
// Le mot du capitaine se lit quand son navire devient un habitué.
const NAMES = {
  barque: {
    'La Mouette': 'On reconnaît ta lumière de loin.',
    'Petit Louis': 'Louis, c’est mon fils. Il mesure un mètre quatre-vingt-dix.',
    'Saperlipopette': 'C’est le premier mot qu’elle a entendu en touchant l’eau.',
    'Tante Odile': 'Elle prend l’eau, elle grince, et on l’aime. Comme tante Odile.',
    'Les Deux Frères': 'Mon frère dit que c’est lui qui barre. Ne l’écoute pas.',
    'Grain de sel': 'Toujours là où personne ne m’attend.',
    'La Bernique': 'Une fois à quai, pour me décoller, bonne chance.',
    'Sans-Souci': 'J’ai eu des soucis. Merci pour la lumière.',
    'La Puce': 'Petite, mais elle saute les vagues.',
    'Pas Pressé': 'Je serais arrivé hier, mais il y avait du poisson.',
    'Marie-Galette': 'Il reste deux crêpes. Elles sont pour toi.',
    'Le Bigorneau': 'J’ai dormi à la barre. Ne le dis à personne.',
    'Le Croûton': 'La peinture date de mon grand-père. Le bois aussi.',
    'L’Espadrille': 'Il m’en manque une. Si tu la vois flotter…',
  },
  voilier: {
    'Belle-Hélène': 'Elle est partie avec un poète. J’ai gardé le bateau.',
    'L’Hirondelle': 'Je passe deux fois par an : au printemps, et en retard.',
    'Vent Contraire': 'Le nom était un pari. Je l’ai perdu.',
    'Mélusine': 'Ne regarde pas sous la coque un samedi.',
    'Zéphyrine': 'Une brise, deux voiles, et personne pour me dire l’heure.',
    'Blanche-Écume': 'Repeinte ce matin. J’aimerais la rapporter blanche.',
    'Le Songe creux': 'J’ai vu ta lampe avant de voir la côte. J’ai cru rêver.',
    'Cœur-Volant': 'Je rentre pour un rendez-vous. Grâce à toi, je serai à l’heure.',
    'L’Audacieuse': 'C’est elle qui l’est. Moi, j’avais les yeux fermés.',
    'Folle-Avoine': 'Elle penche à gauche. C’est son caractère.',
    'Le Sirocco': 'J’ai encore du sable dans le thermos.',
    'Passe-Rose': 'Je livre des fleurs. Elles supportent mal les récifs.',
  },
  cargo: {
    'Le Costaud': 'Six cents tonnes de sucre. N’en parle pas aux mouettes.',
    'Général Ficelle': 'Tout tient avec des nœuds. Même moi.',
    'La Grosse Caisse': 'Quand je touche le quai, tout le port l’entend.',
    'Le Vulcain': 'La chaudière ronfle. Le chef aussi.',
    'Le Roquefort': 'Deux cents meules de fromage. Tu me sentiras venir.',
    'Le Pachyderme': 'Il n’oublie jamais un phare.',
    'Vieux Clou': 'Rouillé, tordu, et c’est lui qui tient tout le reste.',
    'Le Samson': 'On lui a raccourci la cheminée. Il avance quand même.',
    'Dame de Fer': 'Du minerai à ras bord. Freiner, c’est pour les autres.',
  },
  paquebot: {
    'L’Impératrice': 'Trois cents passagers t’envoient des bravos. Ils dansaient encore.',
    'Le Grand Large': 'L’orchestre n’a pas raté une note. Toi non plus.',
    'Ville-Lumière': 'Pour une fois, c’est toi qui nous éclairais.',
    'Reine Mathilde': 'La dame de la cabine douze demande ton prénom.',
    'Le Magnifique': 'Il l’est moins, vu de la salle des machines.',
    'Étoile du Sud': 'On a cru voir une étoile. Le commandant a noté ta position.',
    'Nuit Blanche': 'Personne ne dort à bord. Au moins, tout le monde a vu ta lumière.',
  },
  briseglace: {
    'Tête de Fer': 'Contourner ? Je ne connais pas ce mot.',
    'L’Ours Blanc': 'Il grogne en partant, il ronronne en rentrant.',
    'Kapitan Olga': 'Je casse la glace, tu fais la conversation.',
    'Le Glaçon': 'C’est petit, comme nom. Attends de voir ce qu’il en fait.',
    'Fend-la-Bise': 'Moins trente sur le pont. Garde-moi une soupe.',
    'Le Nanouk': 'Il connaît la banquise. Moi, je connais le chemin de ta lampe.',
  },
  thonier: {
    'La Bigoudène': 'Trente-trois centimètres de coiffe, et jamais un cheveu de travers.',
    'Le Thon Tranquille': 'C’est lui qui choisit quand il est pêché.',
    'Beurre-Salé': 'Ici, on ne discute pas du nom.',
    'Le Goéland Borgne': 'Il voit la moitié de la mer. Tu éclaires l’autre.',
    'Kouign-Amann': 'Lourd, doré, et tout le monde en reprend.',
    'La Belle d’Ys': 'Ma grand-mère disait qu’on y entendait encore danser.',
    'Rayon Vert': 'Je l’ai vu une fois. Je faisais des nœuds, évidemment.',
    'Le Vieux Loup': 'Loup de mer. Il mord surtout ses tartines.',
    'Dix-Lignes': 'Dix lignes à l’eau, deux perches, et une seule bouée.',
  },
  souveraine: {
    'La Souveraine': 'Deux mille passagers, quatre orchestres, et pas un verre renversé.',
  },
  pirogue: {
    'Colibri': 'Trois coups de pagaie, et me voilà.',
    'Ti-Mouche': 'Minuscule, bruyante, impossible à attraper.',
    'Vague à l’âme': 'Elle est triste au départ. Jamais au retour.',
    'Noix de coco': 'Ça flotte, ça roule, et c’est bon à l’intérieur.',
    'Le Piment': 'On l’a peinte en rouge pour qu’elle aille plus vite.',
    'Le Lézard': 'Il n’avance qu’au soleil. Ta lampe a suffi.',
    'La Mangue': 'Chargée à ras bord. J’en ai laissé une sur le quai.',
    'Le Tambour': 'On rame en rythme. Le volcan aussi.',
    'Grand-Mère': 'Elle a taillé la coque elle-même. Elle critique ma façon de ramer.',
    'Cendrillon': 'Rentrée avant minuit, grâce à toi.',
  },
  jonque: {
    'Dragon de jade': 'Celui-là ne crache pas de feu. Ça nous change.',
    'Lune d’août': 'Elle se lève tard et rentre tôt.',
    'Thé fumé': 'La cale sent bon. Ne laisse pas entrer la lave.',
    'Mille Lanternes': 'On en avait mille. Il en reste neuf cent douze.',
    'Carpe d’or': 'Elle remonte tous les courants, même les mauvais.',
    'Vieux Sage': 'Il grince des proverbes.',
  },
  ballon: {
    'La Colombe': 'Courrier du jour : trois factures, et un merci pour toi.',
    'La Plume': 'Quatre cents kilos avec le panier. Mais l’idée est là.',
    'Le Soufflé': 'Surtout, n’ouvre pas la porte : il retombe.',
    'Tête en l’air': 'J’ai oublié le lest, la carte et mon mari. Il m’attendait au port.',
    'Petit Nuage': 'Je suis dessus depuis ce matin.',
    'Le Pompon': 'J’ai une ancre. Je ne sais toujours pas pourquoi.',
    'L’Édredon': 'On dort très bien, là-haut. Un peu trop.',
    'Bulle de savon': 'Pas de gestes brusques, s’il te plaît.',
    'Le Gonflé': 'C’est ce qu’on a dit de moi quand je l’ai acheté.',
    'Montgolfine': 'Trois aïeux dans le métier, et pas un pour m’apprendre à atterrir.',
  },
  avion: {
    'Le Moustique': 'Beaucoup de bruit, et il ne pique même pas.',
    'Fil de fer': 'Cent mètres de câble, de la toile, et de l’optimisme.',
    'La Demoiselle': 'Elle ne décolle qu’avec un compliment.',
    'Looping': 'Je n’ai pas fait exprès.',
    'Le Frelon roux': 'Moustache au vent, moucherons dans les dents.',
    'Quatre-Épingles': 'C’est ce qui tient l’aile gauche.',
    'L’Étourneau': 'J’ai fait trois fois le tour du phare. La vue est belle.',
    'Saute-Mouton': 'Les moutons, d’ici, ce sont les nuages.',
  },
  dirigeable: {
    'Le Cigare': 'Défense de fumer à bord. Le nom n’aide pas.',
    'Comte Potiron': 'Parti citrouille. Regarde où il en est.',
    'Le Paresseux': 'Arrivée prévue jeudi. Je n’ai pas dit lequel.',
    'Le Gros-Câlin': 'Il ne peut pas voir une montagne sans la frôler.',
    'La Baudruche': 'Quinze chats à bord. Ils portent tous des moufles.',
    'Le Bourdon': 'On l’entend, puis on le voit, puis on l’entend encore.',
    'Tante Ernestine': 'Même silhouette. Même humeur par vent de face.',
  },
  palace: {
    'Le Septième Ciel': 'Il y a un huitième, mais il est complet.',
    'La Reine des Nues': 'Le piano a glissé jusqu’à tribord. Le pianiste a suivi, en mesure.',
    'Le Belvédère': 'On monte pour la vue, on reste pour les éclairs au chocolat.',
    'Grand Hôtel des Airs': 'Chambre avec vue. Sur tout.',
    'Château-Volage': 'Son propriétaire le cherche depuis mardi.',
    'L’Olympe': 'Quelqu’un s’est plaint du bruit. Il tenait un éclair à la main.',
  },
  felouque: {
    'Dromadine': 'Elle a une bosse à l’arrière. On dit que c’est de naissance.',
    'La Datte': 'On me demande la date d’arrivée. Je réponds que c’est écrit sur la coque.',
    'Belle-de-Nuit': 'Le jour, elle a trop chaud aux roues.',
    'Petit Sable': 'J’en ai dans les chaussures depuis mon mariage.',
    'Le Chat des dunes': 'Il dort dix-huit heures par jour. Nous avons les mêmes horaires.',
    'La Citronnade': 'Défense d’en parler avant le port. L’équipage craque.',
    'Sans-Marée': 'Au moins, personne n’a le mal de mer.',
    'L’Hirondelle rousse': 'Elle revient tous les ans, avec du sable plein les plumes.',
    'Le Croissant': 'De lune. Le boulanger me pose la question à chaque fois.',
    'Dune et l’Autre': 'Nous étions deux. L’Autre est rentré hier.',
  },
  char: {
    'Le Courant d’air': 'Le port ? Je suis déjà passé devant deux fois.',
    'File-Doux': 'Les freins étaient en option. Je n’ai pas pris l’option.',
    'La Gazelle': 'Un lion m’a suivi un moment. Il a renoncé dans la côte.',
    'Trois-Roues': 'Il y en avait quatre ce matin.',
    'Vif-Argan': 'Il démarre au quart de tour. Je cherche encore les trois autres.',
    'Le Décoiffé': 'J’avais un chapeau. J’avais aussi un chapeau de rechange.',
    'Tout-Schuss': 'Il y avait une dune, là. Une grande.',
    'Le Grain de sable': 'C’est toujours moi qui bloque la machine.',
  },
  roulotte: {
    'La Bonne Étoile': 'Je lis l’avenir. Le tien est plein de sable.',
    'Le Tajine': 'On le sent arriver vingt minutes avant de le voir.',
    'Théâtre Pomponnette': 'Ce soir, relâche. Le décor est resté dans une dune.',
    'Cahin-Caha': 'Cahin, c’est la roue de gauche. Caha, celle de droite.',
    'La Quincaille': 'Deux cents casseroles. Personne n’a dormi depuis le départ.',
    'Chez Mémé Zohra': 'Elle a fait des gâteaux pour toi. Ne lui dis pas que tu as mangé.',
    'Le Tapis roulant': 'Quarante tapis à vendre. Aucun ne vole, j’ai essayé.',
  },
  serail: {
    'Hôtel Fata Morgana': 'Très bien noté. Deux clients sur trois ne l’ont jamais retrouvé.',
    'La Perle des dunes': 'Bassin chauffé. Surtout le jour.',
    'Palais Safran': 'Trois cours, deux fontaines, et un portier qui a perdu la clé.',
    'Mille et Une Nuits': 'C’est le séjour minimum.',
    'La Grande Halte': 'On s’arrête partout. C’est dans le nom.',
    'Le Grand Moghol': 'Cent vingt chameaux en pension. Le bar ne fait pas un sou.',
  },
  gondole: {
    'La Coquette': 'Elle s’est vue dans l’eau en partant. Nous avons pris une heure de retard.',
    'O sole mio': 'Je ne chante pas. C’est l’autre qui chante.',
    'Bella Ciao': 'Dis-lui bonjour d’abord. Elle est susceptible.',
    'Le Petit Pont': 'Je baisse la tête par habitude. Il n’y a pas un pont à cent lieues.',
    'Colombine': 'Arlequin est dans la gondole d’en face. Ils ne se parlent plus.',
    'Le Loup de velours': 'C’est un masque. Le vrai loup est resté à quai.',
    'Sans-Faux-Pli': 'L’eau est repassée de frais. Regarde-moi ce tombé.',
    'La Sérénade': 'Six couplets d’ici au port. Prends une chaise.',
    'Donna Clara': 'Elle penche un peu à droite. Moi aussi. On s’entend.',
    'Kif-Kif': 'Devant, derrière, dessus, dessous : c’est pareil.',
  },
  aviron: {
    'Une-Deux': 'Trois serait déjà de l’improvisation.',
    'Les Huit Cousins': 'Nous sommes sept. Le huitième, c’est le reflet.',
    'Souque-Ferme': 'Le barreur ne rame pas. Il tient à ce que ça se sache.',
    'Le Mille-Pattes': 'Seize bras, et pas un pour tenir la carte.',
    'Tire-l’Aile': 'Nous avons doublé un cygne. Il l’a mal pris.',
    'La Belle Équipe': 'On ne se quitte pas. On est attachés.',
    'Plume': 'Quatre-vingts kilos, équipage non compris.',
    'Le Hors-d’Haleine': 'Parle… plus… tard.',
  },
  catamaran: {
    'Bonnet Blanc': 'Blanc bonnet arrive juste derrière.',
    'Les Deux Font la Paire': 'La coque de gauche dit à droite. C’est tout un métier.',
    'Pile et Face': 'On tire le cap au sort. Pour l’instant, ça tombe sur la tranche.',
    'Tandem': 'Je pédale. Ne me demande pas pourquoi.',
    'Le Grand Écart': 'Ne bougez plus. Surtout, ne bougez plus.',
    'Castor et Pollux': 'L’un des deux est immortel. On n’a jamais su lequel.',
    'Bis': 'Bis !',
  },
  opera: {
    'La Diva': 'Elle ne rentre pas au port. Elle fait son entrée.',
    'Le Contre-Ut': 'On a dû remplacer toutes les vitres.',
    'Falstaff': 'Le ténor est à fond de cale. C’est là que ça résonne le mieux.',
    'La Flûte en chantier': 'Première demain. Il manque la fin, et le milieu.',
    'Palais Garni': 'Douze loges, trois balcons, et un fantôme qui paie sa place.',
    'Le Triomphe d’Aïda': 'Les éléphants sont compris dans le tonnage.',
  },
  ferblanc: {
    'Made in Papa': 'C’est écrit dessous. Il faut se pencher.',
    'Le Clou rouillé': 'Un vaccin est conseillé avant de monter à bord.',
    'Tic': 'Tac est passé ?',
    'Tac': 'Tic est parti devant. Comme toujours.',
    'La Boîte à sardines': 'Avant, c’en était une. Ça sent encore un peu.',
    'Le Petit Soudé': 'On est une famille très soudée. Au plomb.',
    'Trois Tours et Puis': 'S’en va ! Non, attends, remonte-moi encore un peu.',
    'Fer à Repasser': 'Je repasse demain.',
    'La Belle Étamée': 'Deux couches. La troisième, c’est pour les dimanches.',
    'Pile Poil': 'Sans pile, justement. Tout à la main.',
    'Le Cabossé': 'L’escalier du grenier. Dix-sept marches. J’y repense.',
  },
  grenouille: {
    'Rainette': 'Hop.',
    'La Princesse': 'Embrasse-moi, on ne sait jamais.',
    'Saute-Flaque': 'Une mer, une flaque… Vu de haut, c’est pareil.',
    'Coâ Neuf': 'Et toi, coâ de neuf ?',
    'Bond d’Achat': 'En solde depuis 1902.',
    'Petit Bond': 'Un grand pas pour une grenouille.',
    'Le Ressort Principal': 'Sans moi, rien ne part.',
    'Nénuphar': 'C’est là que j’habite. Je ne suis jamais arrivée à m’y poser.',
  },
  tortillard: {
    'Le 8 h 47': 'Il est neuf heures. On est très en avance sur demain.',
    'Correspondance': 'Terminus au port. Tout le monde descend, sauf moi.',
    'La Micheline': 'Elle déraille un peu. Sur l’eau, ça ne se voit pas.',
    'Le Tchou': 'Tchou.',
    'La Locomotive du salon': 'J’ai fait trois mille fois le tour de la table.',
    'L’Omnibus': 'On s’arrête partout. Surtout quand le ressort est à plat.',
    'Garde-Barrière': 'La barrière est restée à la maison. Je la garde de mémoire.',
  },
  boite: {
    'La Ritournelle': 'Huit mesures. Je les connais. Je les connais bien.',
    'Au Clair de la lune': 'Prête-moi ta lampe, Pierrot. Pour écrire un mot.',
    'Le Couvercle': 'Si tu refermes, on dort. Ne referme pas.',
    'Petite Musique de cale': 'La ballerine a le mal de mer. Elle tourne quand même.',
    'Do Ré Mi': 'La la la, on verra plus tard. Il manque des dents au peigne.',
    'Le Double Fond': 'Il y a un secret dedans. Une bague, je crois. Ou un biscuit.',
  },
};

export const FLEET = Object.entries(NAMES).flatMap(([type, names]) => Object.entries(names).map(([name, word]) => ({ name, type, word })));
export const REGULAR = 3; // retours au port avant d'être un habitué

const WORDS = Object.fromEntries(FLEET.map((s) => [s.name, s.word]));
export const wordOf = (name) => WORDS[name];
export const isRegular = (book, name) => (book[name]?.saved ?? 0) >= REGULAR;

// Un navire coulé est reconstruit, avec un numéro de plus.
const ROMAN = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function hullName(name, lost = 0) {
  let k = lost + 1;
  if (k < 2) return name;
  let out = '';
  for (const [value, sign] of ROMAN) for (; k >= value; k -= value) out += sign;
  return `${name} ${out}`;
}

// Baptise un navire qui arrive. Ceux qui sont déjà venus reviennent plus souvent. `atSea` : noms déjà pris cette nuit.
export function christen(type, book, atSea, rand = Math.random) {
  const free = Object.keys(NAMES[type] ?? {}).filter((name) => !atSea.has(name));
  if (!free.length) return null;
  const weight = (name) => 1 + Math.min(book[name]?.saved ?? 0, REGULAR - 1) * 2;
  let k = rand() * free.reduce((sum, name) => sum + weight(name), 0);
  return free.find((name) => (k -= weight(name)) < 0) ?? free.at(-1);
}

// Note un retour ou un naufrage. Renvoie vrai si le navire devient un habitué.
export function enter(book, name, home) {
  const page = (book[name] ??= { saved: 0, lost: 0 });
  page[home ? 'saved' : 'lost']++;
  return home && page.saved === REGULAR;
}
