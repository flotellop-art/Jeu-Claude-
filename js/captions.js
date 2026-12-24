// Les sons écrits : ce qu'on entend, en quelques mots, avec la direction d'où ça vient.
// Pour jouer sans le son, ou quand on entend mal. Rien ici ne touche à l'écran : `ui.js` affiche `lines`.

export const LINES_MOST = 2;
const NEAR = 9; // plus près du phare, une flèche ne dirait rien
const TIME = [0, 2, 2.6, 3.2]; // secondes à l'écran, selon l'importance

const HORNS = {
  barque: 'Corne de barque', voilier: 'Corne de voilier', cargo: 'Corne de cargo', paquebot: 'Corne de paquebot', briseglace: 'Corne de brise-glace',
  pirogue: 'Conque de pirogue', jonque: 'Corne de jonque', thonier: 'Corne de thonier', souveraine: 'La Souveraine s’annonce', corbin: 'Une vieille corne, au loin',
  ballon: 'Trompe de ballon', avion: 'Moteur d’avion', dirigeable: 'Corne de dirigeable', palace: 'Corne du palace volant',
  felouque: 'Corne de felouque', char: 'Trompe de char à voile', roulotte: 'Klaxon de roulotte', serail: 'Gong du caravansérail',
  gondole: 'Un gondolier fredonne', aviron: 'Sifflet du barreur', catamaran: 'Corne de catamaran', opera: 'L’opéra donne le la',
  ferblanc: 'Sifflet de fer-blanc', grenouille: 'Une grenouille coasse', tortillard: 'Tchou, tchou', boite: 'Une boîte à musique',
};
const LAMP_NOTES = ['grave, lampe jaune', 'moyenne, lampe rose', 'haute, lampe bleue', 'aiguë, lampe verte'];
const horn = (e) => HORNS[e.kind] ?? 'Corne de navire';
const COMERS = {
  ombre: 'Un grognement sous l’eau', feu: 'Un feu follet siffle', kraken: 'Ça bouillonne', givre: 'Un givre tinte', narval: 'Trois coups de corne : narval',
  pirate: 'Tambour de pirates', meduse: 'Une méduse carillonne', pie: 'Une pie jacasse', oubli: 'Un bourdon sourd : oubli', ermite: 'Des pattes sur la pierre',
  sirene: 'Une voix, au large', murene: 'Un remous sous un rocher', phalene: 'Des ailes de velours', nimbe: 'Un nimbe gronde', tonnerre: 'Un oiseau-tonnerre crie',
  scorpion: 'Des pinces cliquettent', djinn: 'Un djinn tourbillonne', mirage: 'Un tintement trop beau : mirage',
  double: 'La même corne, à l’envers', gerris: 'Des pattes crissent sur le verre', marteau: 'Quelque chose passe dessous',
  souris: 'De petites pattes trottinent', aimant: 'Un bourdonnement : aimant', coucou: 'Une porte de bois grince',
};
const MASTERS = {
  leviathan: 'Le Léviathan rugit', baleine: 'La Baleine blanche chante', tortue: 'La Tortue-volcan gronde', ermitage: 'L’Ermite d’Ys gronde', tour: 'Un glas : le Phare noir', nuee: 'Barbe-d’Orage tonne', ver: 'Mille-Anneaux gronde sous le sable', narcisse: 'Un chant de cygne : Narcisse', minuit: 'Un tic-tac énorme : Minuit',
};
const POWERS = { horn: 'Grande corne de brume', flare: 'La fusée siffle', hourglass: 'Le temps ralentit', harpoon: null, fantome: 'Un chant très ancien', grandfeu: 'La lampe rugit', ancre: 'Les chaînes filent, plouf', ceinture: 'Deux ceintures à la mer', filet: 'Le filet siffle et tombe', rebours: 'Une horloge à l’envers', abordage: 'Une corne d’outre-tombe' };

// Pour chaque son : son importance (3 danger, 2 à savoir, 1 pour l'ambiance) et ses mots.
const WORDS = {
  // Les navires
  navire: [2, horn], corne: [2, horn], port: [1, 'La cloche du port sonne'], justesse: [2, 'Ouf, de justesse'],
  perdu: [3, 'Une coque se brise'], englouti: [3, 'Un navire sombre'], rescape: [2, 'Naufragés sauvés'],
  choc: [3, 'La coque a cogné'], heurt: [3, 'Deux coques se heurtent'], renvoi: [1, 'Deux coups de corne : demi-tour'],
  vol: [3, 'Lanterne volée'], rendu: [1, 'La lanterne se rallume'], gel: [3, 'Un navire gèle'], degel: [1, 'La glace casse : libre'],
  'perdu-cap': [3, 'Un navire perd son cap'], porte: [1, 'La porte d’étoiles vibre'],
  // Les monstres et le mauvais temps
  monstre: [3, (e) => COMERS[e.kind]], brule: [1, 'Ça grésille, c’est brûlé'], kraken: [3, 'Le kraken surgit'], prise: [3, 'Une coque grince : prise'],
  morsure: [3, 'Une morsure'], guette: [3, (e) => (e.kind === 'tonnerre' ? 'Un cri : il va piquer' : 'Trois bips : il va bondir')], bond: [3, (e, night) => (night?.boss?.type === 'ver' ? 'Il bondit' : 'La murène bondit')],
  pique: [3, 'L’oiseau-tonnerre plonge'], ruee: [3, 'Le narval charge'], chant: [2, 'Une sirène chante'], abordage: [3, 'À l’abordage !'],
  decharge: [3, 'Décharge électrique'], fantome: [3, 'Plainte d’un vaisseau fantôme'], lave: [3, (e, night) => (night?.plan?.stars ? 'Une étoile descend' : 'Une bombe siffle')],
  impact: [2, 'Un grand choc'], etoile: [1, 'L’étoile tinte'], foudre: [1, 'Tonnerre'], epave: [2, 'Une épave se disloque'], capture: [2, 'Le filet se referme'],
  averse: [2, 'Une averse sur un navire'], glace: [2, 'La glace craque'], fonte: [1, 'La glace fond'],
  trotte: [3, 'Un scorpion trotte sur un sillon'], efface: [2, 'Le vent efface un sillon'], tournoie: [3, 'Un navire tourne en rond'], evapore: [1, (e, night) => (night?.plan?.glass ? 'Le double s’efface' : 'Le mirage s’évapore')],
  // Les maîtres
  boss: [3, (e) => MASTERS[e.kind]], rugit: [3, (e) => MASTERS[e.kind]], rage: [3, 'Un rugissement de rage'], charge: [3, 'Il charge !'], fracas: [2, 'Un rocher vole en éclats'],
  phare: [3, 'Il cogne le phare !'], blesse: [2, 'Un gémissement : touché'], recif: [2, (e, night) => (night?.plan?.dry ? 'Un rocher sort du sable' : 'Un récif sort de l’eau')], victoire: [2, 'Un dernier rugissement'],
  gronde: [3, 'Ça gronde très fort'], surgit: [3, 'Elle surgit !'], remonte: [3, 'Quelque chose remonte'], brasier: [2, 'Un brasier s’allume'],
  souffle: [3, 'Un brasier soufflé'], fendu: [2, 'La pierre se fend'], leve: [3, 'Il lève la pince'], abat: [3, 'La pince s’abat'], surpris: [2, 'Un coup de cloche : surpris'],
  rentre: [2, 'Il rentre dans sa coquille'], immerge: [2, 'Une cloche sourde : il plonge'], emerge: [3, 'Une cloche sourde : il remonte'], eclair: [3, (e) => (e.own ? 'Il se foudroie !' : 'L’éclair tombe')],
  bourrasque: [3, 'Une bourrasque'], tourne: [2, 'La girouette grince'],
  gueule: [3, 'Il ouvre la gueule'], gobe: [3, 'La gueule se referme'], recule: [2, 'Ébloui, il se détourne'], anneau: [2, 'Un anneau éclate'], fouit: [2, 'Il s’enfonce sous le sable'],
  ressort: [3, 'Il ressort du sable'], noue: [2, 'Il s’emmêle les anneaux'],
  // Les marées, les cloches, les hauteurs, le sable
  jusant: [2, 'La mer se retire'], flot: [2, 'La mer remonte'], cloche: [2, 'Une cloche d’Ys sonne'], carillon: [2, 'Toutes les cloches sonnent'],
  enfonce: [3, 'Il s’enfonce dans les nuages'], colonne: [1, 'L’air chaud souffle'], renverse: [3, 'Un navire bascule'], regonfle: [2, 'Tous les ballons se gonflent'],
  sillon: [1, 'Un navire prend un sillon'], caravane: [1, 'Des clochettes : rentré seul'], enlise: [3, 'Le sable avale un navire'],
  // Le miroir
  fele: [2, 'Le verre se fêle'], fend: [3, 'Le verre s’ouvre'], recolle: [1, 'Le verre se recolle'], filon: [1, 'L’or tinte sous la coque'], jumeaux: [1, 'Deux cloches : des jumeaux'],
  eclats: [3, 'Tout se brise'], bondit: [2, 'Un gerris bondit'], patine: [1, 'Un crissement sur le verre'], toc: [3, (e) => ['Toc', 'Toc, toc', 'Toc, toc, toc !'][Math.min(e.hits ?? 1, 3) - 1]],
  mire: [2, 'Un soupir : il se regarde'], ailes: [3, 'Il lève les ailes'], bat: [3, 'Ses ailes s’abattent'], plume: [2, 'Une plume se détache'], ensemble: [1, 'Deux notes s’accordent'],
  sursaut: [2, 'Un cri : il s’arrache'], elan: [3, 'Il court sur le verre'], essor: [3, 'Il s’envole vers toi'],
  // Les rouages
  cran: [1, 'Clac : la roue s’arrête'], repart: [1, (e) => (e.kind === 'minuit' ? 'L’horloge se remet en marche' : 'La roue repart')], rebours: [2, 'Les roues changent de sens'],
  ralentit: [2, 'Un ressort faiblit'], cale: [3, 'Un ressort à plat'], retend: [1, 'Crr, crr : ressort remonté'], perpetuel: [1, 'Un ronron qui ne finit plus'],
  grignote: [3, 'Des dents sur du fer-blanc'], attire: [3, 'L’aimant tire une coque'], ouvre: [3, 'Une porte de bois s’ouvre'], coucou: [3, 'Coucou !'],
  retient: [2, 'Le ressort force'], craque: [2, 'Le ressort lâche !'], balaie: [3, 'Une aiguille pousse un navire'], sonne: [3, 'Minuit sonne'],
  // Les belles rencontres
  lampion: [1, 'Un lampion s’allume'], 'feu-artifice': [2, 'Feu d’artifice'], saut: [2, 'Une baleine saute'], vague: [3, 'Une vague arrive'],
  racines: [2, 'Le sable se referme'], bouquet: [1, 'Un bouquet pour le port'], jardin: [2, 'Le désert entier fleurit'],
  couple: [2, 'Deux danseurs se retrouvent'], valse: [1, 'Trois temps : ils valsent'], entraine: [1, 'La valse l’entraîne'], bal: [2, 'Que le bal commence'],
  hennit: [2, 'Un cheval de bois hennit'], enfourche: [1, 'Un navire prend le galop'], manege: [2, 'L’orgue du manège'],
  envol: [1, 'Un cerf-volant s’envole'], hale: [1, 'La ficelle se tend'], ficelle: [3, 'Une ficelle casse'],
  traineau: [2, 'Des grelots'], largue: [2, 'Un paquet siffle'], cadeau: [1, 'Boîte à musique'], ballot: [1, 'Un ballot repêché'], caisse: [1, 'Des pièces tintent'],
  bouteille: [2, 'Une bouteille tinte'], lettre: [2, 'Le bouchon saute'], embrase: [2, 'Une nappe s’embrase'], appareille: [1, 'La Bernique appareille'], remorque: [1, 'Remorque accrochée'],
  canard: [2, 'Coin, coin, coin'], coin: [1, 'Coin !'], adopte: [2, 'Coin de joie'], pschitt: [2, 'Pschitt'], escorte: [1, 'Des amis l’accompagnent'],
  dauphins: [2, (e, night) => (night?.plan?.air ? 'Des oies cacardent' : night?.plan?.dry ? 'Des fennecs jappent' : night?.plan?.glass ? 'Des rires et des patins' : night?.plan?.gears ? 'Des poissons cliquettent' : 'Des dauphins sifflent')], regate: [2, 'La fanfare de la régate'], salut: [1, 'Un voilier salue'],
  regatiers: [2, 'Toute la régate salue'], arrivee: [2, 'Coup de canon : arrivée'], contrebandier: [2, 'Des pas de loup'], pris: [2, 'Coup de sifflet : pris !'],
  file: [1, 'Il a filé'], invite: [2, 'Une fanfare : un invité'], audience: [2, 'La fanfare remercie'], impatient: [2, 'La fanfare s’impatiente'],
  dormeur: [2, 'Un bâillement, puis on ronfle'], ronfle: [1, 'Ça ronfle'], grogne: [2, 'Ça grogne sous la couette'], reveil: [2, 'Un réveille-matin sonne'], songe: [2, 'Une berceuse s’éloigne'],
  sousmarin: [2, 'Ping… un sonar'], periscope: [2, 'Ping !'], vu: [1, 'Bip-bip : repéré'], surface: [2, 'Un klaxon fait surface'], torpille: [2, 'Une torpille file'], cachette: [1, 'Le sonar s’éloigne'],
  moutons: [2, 'Des moutons bêlent'], bele: [1, 'Bêêê !'], bercail: [1, 'Une clochette rentre au port'], troupeau: [2, 'Toutes les clochettes tintent'],
  boule: [2, 'Un vieux disque grésille'], disco: [1, 'Un vieux tube de discothèque'], fievre: [2, 'Les violons s’emballent'],
  reverberes: [2, 'Des lampes sortent de l’eau'], montre: [2, (e) => `Note ${LAMP_NOTES[e.i]}`], attente: [2, 'Deux petites notes : à toi'], lampe: [2, (e) => `Note ${LAMP_NOTES[e.i]}`],
  fausse: [2, 'Pfuit : tout s’éteint'], bonsoir: [2, 'Quatre notes s’accordent'], replonge: [1, 'Glou, glou : ils replongent'],
  orchestre: [2, 'Un orchestre s’accorde'], note: [1, 'Une java, à l’accordéon'], ovation: [2, 'Des applaudissements'],
  // Les commissions
  courrier: [2, 'Cornet de la poste'], livre: [2, 'Deux coups de tampon'], plongeuse: [2, 'Plouf : Sidonie plonge'], corde: [1, 'Trois coups sur la corde'], coffre: [2, 'Un vieux coffre grince'],
  miaou: [2, 'Miaou'], griffe: [1, 'Trois coups de griffe'],
  // La nuit du retour
  ami: [2, (e) => MASTERS[e.who]], couche: [1, 'Il se couche'], dodo: [1, 'Une berceuse'], minuit: [2, 'Les cloches de minuit'], panne: [3, 'La lampe s’éteint'], veilleur: [2, 'Un feu répond, et un chœur'],
  // La photo de famille
  marque: [2, 'Une note de plus'], 'cran-minuit': [1, 'Tac : une minute de plus'], seconde: [1, 'Le retardateur cliquette'], gigote: [3, 'Quelqu’un gigote'], sage: [1, 'Il ne bouge plus'], plonge: [1, 'Plouf : il plonge'],
  bouge: [2, 'Raté : il a bougé'], declic: [3, 'Clic ! Et la poudre fait pouf'], coup: [1, 'Un coup de minuit'], an: [3, 'Tout le port sonne'],
  // La chasse aux images
  obturateur: [1, 'Clic, et la pellicule avance'],
  // Cache-cache
  pouffe: [2, 'On pouffe, par là'], zou: [2, 'Des petits pas pressés'], 'petit-pas': null, parle: null, ronron: [1, 'Un chat ronronne'], tintement: [1, 'Quelque chose tinte, par là'], trouvaille: [1, 'Trouvé !'], 'bien-rendu': [1, 'Un petit air content'], 'compte-trois': [1, (e) => (e.n < 4 ? ['Un…', 'Deux…', 'Trois…'][e.n - 1] : 'J’arrive !')], 'trouve-la': [2, 'Trouvé !'], 'tous-la': [2, 'Un air de fête'], 'sifflet-fin': [2, 'Deux coups de sifflet'],
  // Bataille de neige
  'jette-boule': null, floc: null, roulee: null, 'mains-vides': null, pof: [1, 'Pof !'], 'au-but': [2, 'En plein dedans'], 'dans-le-cou': [2, 'Pof ! Dans le cou'],
  // La Veillée
  reverence: [2, 'Les navires applaudissent'],
  // Le pouvoir
  eclat: [1, (e) => (e.icon in POWERS ? POWERS[e.icon] : 'Le grand éclat')], harpon: [2, 'Le harpon part'], refus: [1, 'Pas encore prêt'],
  // Les rencontres du large
  geant: [3, 'Trois cornes graves : un géant'], sillage: [2, 'L’eau gronde, des bravos'], fusee: [2, 'Une fusée de détresse siffle'], repeche: [2, 'Quelqu’un grimpe à bord'], tantpis: [1, 'Un radeau s’éloigne'],
  geyser: [2, 'Une baleine souffle et chante'], merci: [2, 'La baleine chante et plonge'], filou: [2, 'Des pas de loup'], rattrape: [2, 'Coup de sifflet : pincé !'], echappe: [1, 'Un moteur s’enfuit'],
  bouee: [1, (e, n) => (n?.helm?.ride ? 'Un paquet dans la cheminée' : 'La bouée sonne')], ratee: [1, 'Une cloche s’éloigne'], appel: [2, (e, n) => (n?.helm?.ride ? 'Coup de corne du traîneau' : 'Coup de corne de la Bernique')], quai: [2, (e, n) => (n?.helm?.ride ? 'Le traîneau se pose' : 'On accroche les amarres')], sabots: [2, 'Des grelots, par là'], attele: [2, 'Un renne s’ébroue'], sentinelle: [2, 'La lampe grince : elle s’en va'], rafale: [3, 'Une rafale de côté'], radoub: [2, 'Trois coups de marteau'], amorti: [2, 'Boing : ça n’a pas cogné'],
  // Le lamparo
  banc: [1, (e) => ({ roi: 'Un grondement royal', rare: 'Trois tintements : un rare' }[e.kind] ?? 'Des bulles')], hisse: [1, 'Le treuil grince'], filet: [2, (e) => (e.count > 9 ? 'Une cascade de notes' : e.count ? 'L’eau ruisselle, ça frétille' : 'Le filet remonte vide')], plouf: [1, 'Le filet retombe'],
  phoque: [3, 'Ork, ork ! Un phoque'], gloup: [2, 'Gloup'], ouste: [2, 'Le phoque proteste et s’en va'], maree: [2, 'La cloche du port'], miettes: [1, 'Des miettes tombent à l’eau'],
  // La purée de pois
  trompe: [1, (e) => (e.all ? 'La grande corne' : e.power > 0.5 ? 'Un long coup de corne' : 'Un coup de corne')], repond: [1, 'Deux coups brefs : entendu'], egare: [2, 'Une corne perdue'],
  poumons: [1, 'Un souffle : plus d’air'], butor: [2, 'Un gros oiseau se pose'], 'butor-chant': [3, 'Une corne un peu fausse : butor'], 'butor-vole': [2, 'Le butor s’en va, vexé'],
  charme: [3, 'Un navire suit le butor'], eclaircie: [2, 'Tout le port sonne : le soleil'],
  ceinture: [2, 'Le liège craque, la coque tient'], dechire: [2, 'Le filet se déchire'], repris: [2, 'L’épave remonte'],
};
// Trop menus ou déjà écrits en grand à l'écran.
export const UNSAID = ['plancton', 'eclot', 'toit', 'fin', 'compte', 'mesure', 'chante', 'croise', 'mord', 'cabriole', 'miam'];

export function captionOf(e, night) {
  const [rank, words] = WORDS[e.type] ?? [0, null];
  const text = typeof words === 'function' ? words(e, night) : words;
  return text ? { rank, text } : null;
}

export class Captions {
  constructor() {
    this.on = false;
    this.clear();
  }
  clear() {
    this.lines = [];
    this.warned = new Set();
    this.rev = (this.rev ?? 0) + 1; // change quand il y a quelque chose à redessiner
  }

  hear(e, night) {
    if (!this.on) return;
    const said = captionOf(e, night);
    if (said) this.add(said, e.x, e.y);
  }
  add({ rank, text }, x, y) {
    const far = Number.isFinite(x) && Number.isFinite(y) && Math.hypot(x, y) > NEAR;
    const line = { rank, text, t: TIME[rank], x: far ? x : null, y: far ? y : null };
    const same = this.lines.findIndex((l) => l.text === text);
    if (same >= 0) this.lines[same] = line;
    else if (this.lines.length < LINES_MOST) this.lines.push(line);
    else {
      // La moins importante cède sa place, et la plus ancienne à importance égale. Une alerte ne cède qu'à une autre.
      const least = this.lines.reduce((a, b) => (b.rank < a.rank || (b.rank === a.rank && b.t < a.t) ? b : a));
      if (least.rank > rank) return;
      this.lines.splice(this.lines.indexOf(least), 1);
      this.lines.push(line);
    }
    this.rev++;
  }

  // Le temps passe ; un navire qui file droit sur un récif alerte une fois, comme au son.
  step(dt, night) {
    if (!this.on) return;
    for (const l of this.lines) l.t -= dt;
    if (this.lines.some((l) => l.t <= 0)) {
      this.lines = this.lines.filter((l) => l.t > 0);
      this.rev++;
    }
    if (!night || night.over) return;
    for (const s of night.ships) {
      if (s.state !== 'sail' || s.ghost || s.raft) continue;
      if (s.danger > 5) this.warned.delete(s.id);
      else if (s.danger < 2.6 && !s.lit && !this.warned.has(s.id)) {
        this.warned.add(s.id);
        this.add({ rank: 3, text: night.plan.air || night.plan.dry ? 'Deux bips : écueil devant !' : 'Deux bips : récif devant !' }, s.x, s.y);
      }
    }
  }
}
