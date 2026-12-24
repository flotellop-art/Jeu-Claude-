// « Le sommaire » : tout ce qu'on peut faire au phare, rangé par envie.
import { gates, isOpen } from './seas.js';
import { NUDGES, wishTime } from './nudges.js';
import { parcelOf } from './parcel.js';
import { tourOpen } from './tour.js';
import { rushOpen } from './rush.js';
import { taleOpen } from './epilogue.js';
import { familyOpen } from './family.js';

export const MOODS = [['tout', 'Tout'], ['court', 'Vite fait'], ['calme', 'Au calme'], ['corse', 'Corsé'], ['deux', 'À plusieurs'], ['voir', 'À regarder']];

const some = (o) => Object.keys(o).length > 0;

// `do` : le bouton du jeu qui y mène. `moods` : les envies auxquelles la chose répond. `nudge` : la suggestion de l'accueil qui dit si elle est neuve.
// `open` : faux tant qu'elle est fermée, et `shut` dit ce qui l'ouvre. `here` : faux quand elle n'a pas lieu d'être, et elle ne s'affiche pas.
// `tonight` : ce qu'on en dit le 24 décembre, quand le traîneau passe.
export const CONTENTS = [
  { do: 'mers', icon: 'allume', name: 'Les nuits du phare', text: 'Neuf mers, sept nuits, un maître au bout de chacune.', moods: 'corse' },
  { do: 'rennes', icon: 'renne', name: 'Les six rennes', text: 'Un traîneau, une cheminée par cadeau, et six fugueurs.', moods: 'court', here: (d, { noel }) => noel, fresh: (d) => !d.noel.stars },
  { do: 'aujourdhui', icon: 'rebours', name: 'Aujourd’hui', text: 'Quatre rendez-vous, neufs chaque matin.', moods: 'court', nudge: 'defi' },
  { do: 'epreuves', icon: 'etoile', name: 'Les épreuves', text: 'Une minute, une règle, trois étoiles.', moods: 'court corse', nudge: 'epreuves' },
  { do: 'relais', icon: 'hourglass', name: 'Chacun son quart', text: 'De deux à six, un seul écran, trente secondes chacun.', moods: 'deux', nudge: 'relais' },
  { do: 'relais-seul', icon: 'casquette', name: 'Seul contre les gardiens', text: 'Les mêmes jeux de trente secondes, contre ceux du phare.', moods: 'court', nudge: 'relais' },
  { do: 'relais-liste', icon: 'jeton', name: 'Trente secondes', text: 'Ces petits jeux un par un, avec ton record à battre.', moods: 'court', fresh: (d) => !some(d.relais.tops) },
  { do: 'duo', icon: 'mirror', name: 'Deux lumières', text: 'La dorée et la bleue, ensemble, sur la même mer.', moods: 'deux', here: (d) => isOpen(d.sea, d.seas), fresh: (d) => !d.duo.best },
  { do: 'quatre-mains', icon: 'fanal', name: 'À quatre mains', text: 'L’un tient la barre, l’autre lui montre la route.', moods: 'deux', fresh: (d) => !some(d.pair) },
  { do: 'defis', icon: 'duel', name: 'Défis entre amis', text: 'Envoie ta lumière dans un message, on court contre elle.', moods: 'deux', here: (d, { carry }) => carry },
  { do: 'traversees', icon: 'wheel', name: 'À la barre', text: 'Cette fois tu es sur le bateau, et le phare t’ouvre la route.', moods: 'court', nudge: 'barre' },
  { do: 'traversees', icon: 'compass', name: 'Au long cours', text: 'Une traversée après l’autre, et une coque à faire durer.', moods: 'corse', fresh: (d) => !d.haul.best && !d.haul.run },
  { do: 'veillee', icon: 'partition', name: 'La Veillée', text: 'Des airs à jouer avec ta lumière, une lanterne par note.', moods: 'court', nudge: 'veillee' },
  { do: 'boite-neuf', icon: 'orchestre', name: 'La boîte à musique', text: 'Pose tes notes, la mer trouve les accords.', moods: 'calme', fresh: (d) => !d.airs.length },
  { do: 'lamparo', icon: 'poisson', name: 'Le lamparo', text: 'Les bancs suivent ta lampe jusqu’au filet.', moods: 'calme court', nudge: 'lamparo' },
  { do: 'vivier', icon: 'pain', name: 'Le vivier', text: 'Tes poissons, un quignon de pain, et du temps.', moods: 'voir calme', here: (d) => some(d.peche.book) },
  { do: 'puree', icon: 'horn', name: 'La purée de pois', text: 'On n’y voit rien. Il reste la corne, et l’oreille.', moods: 'corse', nudge: 'puree' },
  { do: 'voutes', icon: 'constellation', name: 'Nuit claire', text: 'Des constellations à tracer d’un seul trait, sans montre.', moods: 'calme', nudge: 'claire' },
  { do: 'chasse', icon: 'appareil', name: 'La chasse aux images', text: 'Un tour en mer au petit matin, l’appareil photo à la main.', moods: 'calme', nudge: 'chasse' },
  { do: 'promenade', icon: 'bottes', name: 'À pied sur l’île', text: 'Les gardiens racontent. Et une photo tous ensemble.', tonight: 'Ce soir, tends l’oreille et lève la tête.', moods: 'voir calme', nudge: 'pied' },
  { do: 'bonhomme', icon: 'bonhomme', name: 'Un bonhomme de neige', text: 'Trois boules à rouler à pied, et il reste sur l’île.', moods: 'calme', here: (d, { noel }) => noel || isOpen('glace', d.seas), fresh: (d) => !d.seen.bonhomme },
  { do: 'chorale', icon: 'sapin', name: 'Les voix du sapin', text: 'Va chercher les cinq autres : chacun ajoute sa voix.', tonight: 'Ce soir, quelqu’un vient les écouter.', moods: 'calme voir', here: (d, { noel }) => noel, nudge: 'chorale' },
  { do: 'cache', icon: 'cache', name: 'Cache-cache', text: 'À pied sur l’île, à chercher les gardiens entre les maisons.', moods: 'calme court', nudge: 'cache' },
  { do: 'bataille', icon: 'moufle', name: 'Bataille de neige', text: 'Une minute, six gardiens, chacun pour soi.', moods: 'court', nudge: 'bataille' },
  { do: 'atelier', icon: 'courant', name: 'Atelier des mers', text: 'Dessine ta mer, défends-la, puis navigue dedans.', moods: 'calme', nudge: 'atelier' },
  { do: 'repeindre', icon: 'pinceau', name: 'Le ravalement', text: 'Une tour blanche, seize pots, et personne pour te dire non.', moods: 'calme', nudge: 'repeindre' },
  { do: 'tournee', icon: 'map', name: 'La Tournée', text: 'Rallume les phares de la côte, port après port.', moods: 'corse', nudge: 'tournee', open: (d) => tourOpen(d.seas), shut: 'S’ouvre au premier maître vaincu.' },
  { do: 'veille', icon: 'lantern', name: 'Veille sans fin', text: 'Les nuits s’enchaînent tant qu’il reste une lanterne.', moods: 'corse', open: (d) => gates.open || d.seas[d.sea].won > 0, shut: 'S’ouvre dans les mers dont le maître est vaincu.' },
  { do: 'epreuves', icon: 'girouette', name: 'La Grande Veille', text: 'Les cinq maîtres d’affilée, en tête des épreuves.', moods: 'corse', nudge: 'rush', open: (d) => rushOpen(d.seas), shut: 'S’ouvre quand trois maîtres sont vaincus.' },
  { do: 'conte', icon: 'bougie', name: 'La nuit du retour', text: 'Un dernier soir au Cap. On n’y perd rien.', moods: 'calme voir', open: (d) => taleOpen(d.seas), shut: 'S’ouvre quand cinq maîtres sont vaincus.', fresh: (d) => !d.tale },
  { do: 'famille', icon: 'famille', name: 'La photo de famille', text: 'Huit monstres, un retardateur, et Minuit qui bouge.', moods: 'corse', open: (d) => familyOpen(d.seas), shut: 'S’ouvre quand les neuf mers sont sauvées.', fresh: (d) => !d.family.won },
  { do: 'ile', icon: 'maison', name: 'L’île', text: 'Fais-en le tour, change l’heure, écris une carte postale.', moods: 'voir calme', here: (d) => isOpen(d.sea, d.seas) },
  { do: 'voeux', icon: 'lettre', name: 'La carte de vœux', text: 'Ton île, un timbre, et un mot de toi.', moods: 'voir', here: (d, { day }) => !!wishTime(day), fresh: (d, { day }) => d.seen.voeux !== wishTime(day) },
  { do: 'fenetre', icon: 'fenetre', name: 'La fenêtre', text: 'L’île à l’heure qu’il est, à laisser allumée dans un coin.', tonight: 'Ce soir, guette la lune, et attends minuit.', moods: 'voir', fresh: (d) => !d.seen.fenetre },
  { do: 'radio', icon: 'phono', name: 'Radio-Port', text: 'Toute la musique du jeu, et une veilleuse pour s’endormir.', moods: 'voir calme', fresh: (d) => !d.seen.radio },
  { do: 'boule', icon: 'boulette', name: 'La boule à neige', text: 'Secoue-la.', moods: 'voir', here: (d, { day }) => parcelOf(d, day) === 'ouvert' },
  { do: 'cabinet', icon: 'eye', name: 'Cabinet de curiosités', text: 'Tout ce que tu as croisé, sous une lampe, à faire tourner.', moods: 'voir' },
  { do: 'kiosque', icon: 'gazette', name: 'La Gazette', text: 'Tes nuits, telles que le journal les raconte.', moods: 'voir', here: (d) => d.press.length > 0 },
  { do: 'almanach', icon: 'almanach', name: 'L’almanach', text: 'Douze pages, trois choses à faire sur chacune.', moods: 'calme', nudge: 'almanach' },
  { do: 'guide', icon: 'lueur', name: 'Comment jouer', text: 'Les navires, le pouvoir, et ce qui nage dans chaque mer.', moods: '' },
  { do: 'carnet', icon: 'medaille', name: 'Carnet de bord', text: 'Cent exploits, les lettres, le registre des navires.', moods: 'voir' },
  { do: 'generique', icon: 'reverberes', name: 'Le générique', text: 'Une nuit entière derrière les mots, et ta lampe les allume.', moods: 'voir' },
];

// Ce qui répond à une envie, pour ce joueur, ce jour-là. Les choses encore fermées passent à la fin.
// `about` : { day, noel, carry }, le jour, la saison du traîneau, et si l'on peut envoyer un message.
export function contentsFor(data, mood, about) {
  return CONTENTS.filter((c) => (mood === 'tout' || c.moods.split(' ').includes(mood)) && (c.here?.(data, about) ?? true)).map((c) => {
    const open = c.open?.(data) ?? true;
    const nudge = NUDGES.find((n) => n.id === c.nudge);
    const fresh = c.fresh ? c.fresh(data, about) : nudge?.when(data, about.day); // une suggestion ne connaît que le jour
    const text = (about.day.endsWith('-12-24') && c.tonight) || c.text;
    return { ...c, text, open, fresh: open && !!fresh };
  }).sort((a, b) => b.open - a.open);
}
