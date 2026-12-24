// Les disques de Radio-Port : toute la musique du jeu, une face par moment. Rien ici ne joue de son.
import { THEMES } from './themes.js';
import { SONG_IDS, songOf, unroll } from './songs.js';
import { songFrom } from './airs.js';
import { SEAS, SEA_IDS, WEATHER, isOpen } from './seas.js';
import { SPECIAL_IDS } from './specials.js';
import { tourOpen } from './tour.js';

const LOOPS = 2; // tours des seize mesures avant de changer de disque
const TAIL = 1.4; // secondes laissées à la dernière note

const BANDS = {
  cap: 'Accordéon et boîte à musique', glace: 'Verres frottés et basse profonde', feu: 'Marimba et tambours', ys: 'Bombarde, harpe et cloches', bout: 'Harpe et chœur',
  ciel: 'Célesta et flûte', sable: 'Oud, ney et darbouka', miroir: 'Verres et harpes', meca: 'Boîte à musique et balancier', route: 'Accordéon et tambourin',
};

// Pour chaque mer, quatre moments : le port, la nuit, le maître, l'aube. Un titre, et ce qu'en dit Octave.
const MOMENTS = { titre: 'Au port', nuit: 'La nuit', boss: 'Face au maître', aube: 'À l’aube' };
const SIDES = {
  cap: [
    ['La valse du port', 'On la joue à chaque bal. Personne n’a encore osé changer un pas.'],
    ['Première ronde', 'Écoute bien entre les notes. Là, c’est la mer. Elle n’est pas sur la partition.'],
    ['Colère du Léviathan', 'Enregistré dehors, par mauvais temps. Le gros tambour, c’est lui.'],
    ['Café sur le quai', 'La même valse, en majeur. Il suffit que le jour se lève et que le café soit chaud.'],
  ],
  glace: [
    ['Verre et givre', 'Des verres, de l’eau, une baguette. Pour l’accorder, j’ai dû en boire quatorze.'],
    ['Minuit blanc', 'Elle va lentement. Par moins vingt, moi aussi.'],
    ['La Baleine blanche', 'La note grave du début n’est pas de moi. Elle était juste, je l’ai gardée.'],
    ['Dégel', 'On entend la glace fondre en mesure. C’est rare, chez elle.'],
  ],
  feu: [
    ['Habanera du cratère', 'Le marimba est en bois du pays. Il faut le jouer avant qu’il brûle.'],
    ['Braises', 'À danser pieds nus sur du sable tiède. J’ai dit tiède.'],
    ['La Tortue-volcan', 'Trois tambours, et le volcan qui fait le quatrième.'],
    ['Marché du matin', 'Ça sent la mangue, non ? Les disques de l’Archipel sentent toujours la mangue.'],
  ],
  ys: [
    ['Gavotte des profondeurs', 'Une bombarde, une harpe et des cloches. Les cloches jouent sous l’eau : elles sont en retard.'],
    ['Basse mer', 'Quand la mer descend, on entend mieux les rues.'],
    ['L’Ermite d’Ys', 'On l’a réveillé avec ce morceau. Nous lui présentons nos excuses.'],
    ['Les cloches au sec', 'Pour une fois, elles sonnent à l’heure.'],
  ],
  bout: [
    ['Le dernier phare', 'Les trois premières notes viennent de la valse du Cap. Elles ont fait un long voyage.'],
    ['Ceux qui veillent', 'On ne sait pas qui chante. On laisse la porte ouverte, au cas où.'],
    ['Le Phare noir', 'À ne pas écouter seul. Ou alors, avec la lumière.'],
    ['Rallumé', 'Celui-là, je ne le commente pas. J’ai une poussière dans l’œil.'],
  ],
  ciel: [
    ['Valse sans plancher', 'Il y a une note qui refuse de redescendre. C’est l’altitude.'],
    ['Trois mille mètres', 'Le célesta est monté en ballon. Il a fallu jeter le tabouret.'],
    ['Barbe-d’Orage', 'Les roulements, c’est lui. Il n’a jamais voulu répéter.'],
    ['Éclaircie', 'Bien meilleure au soleil. Comme beaucoup de gens.'],
  ],
  sable: [
    ['La caravane', 'Un oud, un ney, une darbouka, et un fennec au premier rang.'],
    ['Le puits aux étoiles', 'Elle se joue assis, très tard, autour d’un thé beaucoup trop sucré.'],
    ['Mille-Anneaux', 'Il paraît qu’il danse dessus. Personne n’est resté pour vérifier.'],
    ['Rosée', 'Le désert passe en majeur une fois par jour. Cela dure onze minutes.'],
  ],
  miroir: [
    ['Palindrome', 'La seconde moitié est la première, jouée à l’envers. Retourne le disque : c’est pareil.'],
    ['Eau dormante', 'Jouée deux fois en même temps, une fois en haut, une fois en bas.'],
    ['Narcisse', 'Il voulait son nom en plus gros sur la pochette. Il l’a eu.'],
    ['Deux soleils', 'Un pour le ciel, un pour l’eau. Mets un chapeau.'],
  ],
  meca: [
    ['Ritournelle d’automate', 'Soixante-douze lames d’acier et une manivelle. Moi, je tourne.'],
    ['Tic, tac', 'Si elle ralentit, remonte la mer. La clé est sous la bouée.'],
    ['Minuit', 'Il commence toujours à l’heure. C’est bien le problème.'],
    ['Huit heures précises', 'Les automates se lèvent tous ensemble. On dirait un orchestre, avec du café.'],
  ],
};
// Les grandes nuits ajoutent leurs instruments à la musique d'une mer.
const GREAT = {
  plancton: ['cap', 'Chaque note laisse une trace bleue. Ne regarde pas tes doigts.'],
  lampions: ['cap', 'Trois cents lampions, trois cents vœux. Il y en a un pour moi, on ne m’a pas dit lequel.'],
  souveraine: ['cap', 'Tout l’orchestre s’est levé quand elle est entrée. Même le contrebassiste.'],
  baleines: ['glace', 'Elles ont chanté. Nous avons eu la politesse d’accompagner.'],
  encre: ['ys', 'Il faisait si noir que nous avons joué de mémoire. La mienne est mauvaise.'],
  convoi: ['bout', 'Douze cornes de brume, dont une juste.'],
  floraison: ['sable', 'On entend les fleurs s’ouvrir. Enfin, moi, je les entends.'],
  cerfs: ['ciel', 'Des cerfs-volants tenus par le vent, et une flûte tenue par personne.'],
  bal: ['miroir', 'Cinq couples dansaient. Dans le reflet, ils étaient six.'],
  manege: ['meca', 'Un tour gratuit pour qui attrape le pompon. Le pompon, c’est la fausse note.'],
};

const beatOf = (sea, scene) => 60 / (THEMES[sea].bpm[scene] ?? THEMES[sea].bpm.nuit);
const lengthOf = (sea, scene) => LOOPS * 16 * THEMES[sea].beats * beatOf(sea, scene);
const track = (sea, scene, more) => ({ sea, scene, by: BANDS[sea], secs: lengthOf(sea, scene), ...more });

const OWN = SEA_IDS.flatMap((sea) => Object.keys(MOMENTS).map((scene, i) => track(sea, scene, { id: `${sea}-${scene}`, name: SIDES[sea][i][0], text: SIDES[sea][i][1], when: MOMENTS[scene], room: sea })));
const ROAD = track('route', 'carte', { id: 'route', name: 'Gigue de la Bernique', text: 'Enregistrée sur le pont. C’est pour cela qu’elle penche.', room: 'fetes' });
const FEASTS = SPECIAL_IDS.map((id) => track(GREAT[id][0], 'nuit', { id: `gala-${id}`, name: WEATHER[id].name, text: GREAT[id][1], gala: id, by: 'Une grande nuit', room: 'fetes' }));
const sung = (song, more) => {
  const score = unroll(song);
  return { song, sea: song.sea, name: song.name, secs: score.length + TAIL, room: 'veillee', ...more };
};
const SONGS = SONG_IDS.map((id) => sung(songOf(id), { id: `air-${id}`, by: songOf(id).by, text: songOf(id).words }));

export const ROOMS = { fetes: 'Grandes nuits', veillee: 'La Veillée', airs: 'Ta boîte à musique' };
export const DISCS = [...OWN, ROAD, ...FEASTS, ...SONGS];

// Un disque se gagne en passant par le moment qu'il raconte.
export function owned(disc, data) {
  if (disc.mine) return true;
  if (disc.gala) return data.nights[disc.gala] > 0;
  if (disc.id === 'route') return tourOpen(data.seas);
  if (!isOpen(disc.sea, data.seas)) return false;
  return disc.scene !== 'boss' || data.seas[disc.sea].won > 0;
}
export const wayTo = (disc, data) => {
  if (disc.gala) return 'Une grande nuit à vivre';
  if (disc.id === 'route') return 'À gagner avec la Tournée';
  return isOpen(disc.sea, data.seas) ? 'Vaincs d’abord son maître' : `S’ouvre avec ${SEAS[disc.sea].to ?? SEAS[disc.sea].name}`;
};
// Les airs du joueur, prêts à tourner. Une mer encore fermée laisse sa place au Cap.
export const homemade = (data) => data.airs.map((air, i) => sung(songFrom(isOpen(air.sea, data.seas) ? air : { ...air, sea: 'cap' }), { id: `mien-${i}`, mine: true, by: 'De toi, ou reçu d’un ami', text: 'Ah, celui-là, je ne le connaissais pas. Remets-le.', room: 'airs' }));
export const shelf = (data) => [...DISCS, ...homemade(data)];
export const collection = (data) => shelf(data).filter((d) => owned(d, data));

// Le disque suivant. `order` : la suite, au hasard, ou le même encore.
export const ORDERS = { suite: 'À la suite', hasard: 'Au hasard', boucle: 'En boucle' };
export function after(list, id, order, { step = 1, rand = Math.random } = {}) {
  const i = list.findIndex((d) => d.id === id);
  if (order === 'hasard' && list.length > 1) {
    const rest = list.filter((d) => d.id !== id);
    return rest[Math.floor(rand() * rest.length)];
  }
  return list[(i + step + list.length) % list.length] ?? null;
}
