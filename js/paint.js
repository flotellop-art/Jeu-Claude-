// L'atelier du peintre : les robes du phare et les couleurs de sa lumière.
// Elles se gagnent en jouant et ne changent rien aux règles.
import { TALE_SEAS } from './seas.js';
import { HERD_IDS } from './sleighride.js';
import { FISH } from './fishbook.js';
import { starsInFog } from './foghorn.js';
import { traced } from './asterism.js';
import { shotsInAlbum } from './album.js';
import { starsInDrills } from './relay.js';
import { returned } from './lost.js';
import { starsInSeek } from './seek.js';
import { starsInFray } from './fray.js';
import { SEASONS } from './seasons.js';
import { coatFrom, robeSwatch } from './facade.js';
import { saved } from './save.js';

const CREAM = '#f3ead6';
const got = (data, id) => !!data.feats[id];
// Les étoiles d'une traversée : les meilleures, seul ou à quatre mains.
const wakes = ({ helm, pair }) => [...new Set([...Object.keys(helm), ...Object.keys(pair)])].map((id) => Math.max(helm[id]?.stars ?? 0, pair[id]?.stars ?? 0));
const leaves = (d, season) => SEASONS[season].filter((m) => d.almanach[m]).length;
export const COUNTS = {
  exploits: (d) => Object.keys(d.feats).length,
  étoiles: (d) => Object.values(d.trials).reduce((n, t) => n + (t.stars ?? 0), 0),
  navires: (d) => d.totals.saved,
  merveilles: (d) => Object.keys(d.wonders).length,
  traversées: (d) => wakes(d).filter(Boolean).length,
  sillages: (d) => wakes(d).reduce((n, stars) => n + stars, 0),
  ports: (d) => Math.max(d.haul.best, d.tandem.best),
  jours: (d) => d.route.days,
  espèces: (d) => Object.keys(d.peche.book).length,
  rois: (d) => FISH.filter((f) => f.kind === 'roi' && d.peche.book[f.id]).length,
  brumes: (d) => starsInFog(d.brume),
  constellations: (d) => traced(d.voute),
  images: (d) => shotsInAlbum(d.album),
  unes: (d) => d.album.une.n,
  journées: (d) => d.pleins.n,
  quarts: (d) => starsInDrills(d.relais.tops),
  cachettes: (d) => starsInSeek(d.cache),
  boules: (d) => starsInFray(d.batailles),
  trouvailles: (d) => returned(d.perdus),
  rennes: (d) => HERD_IDS.filter((id) => d.noel.herd[id]).length,
  hiver: (d) => leaves(d, 'hiver'),
  printemps: (d) => leaves(d, 'printemps'),
  été: (d) => leaves(d, 'été'),
  automne: (d) => leaves(d, 'automne'),
  pages: (d) => Object.keys(SEASONS).reduce((n, s) => n + leaves(d, s), 0),
  maîtres: (d) => TALE_SEAS.filter((id) => d.seas[id].won > 0).length,
};

// `need` : [compteur, nombre] ou l'identifiant d'un exploit. `how` dit comment y arriver.
// `draw` choisit la façon de peindre la tour (voir `tower` dans models.js), `cap` son toit.
export const COATS = [
  { id: 'mer', name: 'Couleurs du pays', text: 'Chaque mer a les siennes. Elles lui vont bien.' },
  { id: 'ecume', name: 'Blanc d’écume', text: 'Blanc jusqu’au premier goéland.', need: ['exploits', 3], how: 'Débloque trois exploits.', draw: 'uni', colors: ['#fbf7ec', '#c8493f'], cap: ['#8d2f2c', '#d6433a', '#c23a33'] },
  { id: 'berlingot', name: 'Berlingot', text: 'Les enfants du port jurent qu’il est à la fraise.', need: ['exploits', 9], how: 'Débloque neuf exploits.', draw: 'spirale', colors: ['#fff6ea', '#e0525c'], cap: ['#8f2f3e', '#e0525c', '#c9414f'] },
  { id: 'mariniere', name: 'Marinière', text: 'Tricotée d’une seule pièce. L’aiguille était un mât.', need: ['navires', 150], how: 'Ramène cent cinquante navires, toutes mers confondues.', draw: 'anneaux', colors: ['#f7f3e8', '#24406e'], cap: ['#152a4c', '#24406e', '#c8493f'] },
  { id: 'damier', name: 'Damier', text: 'Au large, on y joue aux dames à la longue-vue.', need: ['étoiles', 20], how: 'Gagne vingt étoiles dans les épreuves.', draw: 'damier', colors: ['#f6f1e4', '#2b2f3a'], cap: ['#1d2029', '#343947', '#d6433a'] },
  { id: 'cabine', name: 'Cabine de bain', text: 'Il ne manque que la serviette.', need: 'village', how: 'Fais bâtir les six constructions d’une île.', draw: 'rayures', colors: ['#fdf8ea', '#2f9a98'], cap: ['#1c6664', '#f0b445', '#dd9c2c'] },
  { id: 'arlequin', name: 'Arlequin', text: 'Cousu avec les pavillons des navires rentrés.', need: ['exploits', 20], how: 'Débloque vingt exploits.', draw: 'losanges', colors: ['#f6e9cf', '#d6433a', '#f0b445', '#2f7f8c', '#6a4f8f'], cap: ['#4a3768', '#6a4f8f', '#f0b445'] },
  { id: 'sapin', name: 'Sapin', text: 'Celui-là ne perd pas ses aiguilles.', need: 'cadeaux', how: 'Du 18 décembre au 2 janvier, repêche trois cadeaux du traîneau en une nuit.', draw: 'guirlande', colors: ['#1f5a44', '#2b6e52'], cap: ['#8d2f2c', '#d6433a', '#f7f3e8'] },
  { id: 'houppelande', name: 'Houppelande', text: 'Du feutre rouge, de la fourrure blanche, et une ceinture qu’il a fallu rallonger.', need: ['rennes', 6], how: 'Du 18 décembre au 2 janvier, retrouve les six rennes. En plusieurs fois, ça compte.', draw: 'houppelande', colors: ['#c9342d', '#f7f3ea', '#2a2430', '#f0c45c'], cap: ['#8d2f2c', '#d6433a', '#f7f3ea'] },
  { id: 'noir', name: 'Phare noir', text: 'Il appartient à quelqu’un qui dort, maintenant. Rallume-le pour de bon.', need: 'tour', how: 'Au Bout du monde, abats le Phare noir.', draw: 'braises', colors: ['#2a2440', '#1d1930', '#a07bff'], cap: ['#17132a', '#3a2f63', '#241d42'] },
  { id: 'pavois', name: 'Grand pavois', text: 'Une bande par mer. Il y en a une de trop, pour l’instant.', need: ['maîtres', 5], how: 'Vaincs les cinq maîtres.', draw: 'bandes', colors: ['#d6433a', '#f2a23c', '#f3dc7a', '#3f9a7e', '#2f6fa8', '#5d4a9c'], cap: ['#3b2f6b', '#5d4a9c', CREAM] },
  { id: 'or', name: 'Vieil or', text: 'Astiqué chaque matin par Mathurin, qui ne laisse le chiffon à personne.', need: 'rush', how: 'Vaincs les cinq maîtres de la Grande Veille.', draw: 'anneaux', rows: 7, shine: 0.3, colors: ['#f0c45c', '#cc9436'], cap: ['#7d531c', '#f2cd72', '#d9a441'] },
  { id: 'cardinale', name: 'Cardinale', text: 'Noir et jaune, comme les bouées d’Ursule. La brume le respecte.', need: 'tournee', how: 'Mène une Tournée jusqu’au bout.', draw: 'anneaux', rows: 5, colors: ['#ffc93c', '#262a33'], cap: ['#1b1f27', '#262a33', '#ffc93c'] },
  { id: 'bernique', name: 'La Bernique', text: 'Le vert de sa coque et le rouge de sa timonerie. Ursule a rendu le pinceau, presque propre.', need: ['traversées', 3], how: 'À la barre, rentre au port par trois chenaux différents.', draw: 'bandes', colors: ['#1f5a5e', '#f3ead6', '#1f5a5e', '#f3ead6', '#d6433a'], cap: ['#7c2520', '#d6433a', '#f3ead6'] },
  { id: 'longcours', name: 'Grand large', text: 'Une vague par port. Vues de près, elles sont peintes par quelqu’un qui avait le mal de mer.', need: ['ports', 5], how: 'Au long cours, atteins cinq ports avec la même coque.', draw: 'vagues', colors: ['#fdf6e4', '#1b3f6b', '#3fb0ae'], cap: ['#10263c', '#e0a33a', '#f6efdc'] },
  { id: 'ecailles', name: 'Écailles', text: 'Neuf cents, posées une par une. Par temps humide, elle sent encore un peu.', need: ['espèces', 20], how: 'Au lamparo, range vingt trouvailles dans l’album.', draw: 'ecailles', colors: ['#2c6f8c', '#dff0ee', '#f2b544'], cap: ['#173c50', '#f2b544', '#d9982f'] },
  { id: 'pois', name: 'Petits pois', text: 'Quarante-sept petits pois, et une carotte. Personne ne l’a encore dénoncée.', need: ['brumes', 9], how: 'Dans « La purée de pois », gagne neuf étoiles.', draw: 'pois', colors: ['#fbf5e0', '#e6f2cf', '#86c94f', '#f59242'], cap: ['#3f6f35', '#8cc25c', '#f7f0d8'] },
  { id: 'atlas', name: 'Carte du ciel', text: 'Imprimée à l’envers, les étoiles en noir : la nuit coûtait trop cher en encre.', need: ['constellations', 20], how: 'Par « Nuit claire », trace vingt constellations.', draw: 'atlas', colors: ['#fbf4e0', '#eadcb8', '#223b66', '#c0453c'], cap: ['#16264a', '#2b4a80', '#f2cd72'] },
  { id: 'pellicule', name: 'Pellicule', text: 'Trente-six poses, développées à la main. Sur la dernière, on voit un pouce.', need: ['images', 30], how: 'À la chasse aux images, colle trente photos dans l’album.', draw: 'pellicule', colors: ['#241f2b', '#f7ecd2', '#f2994a', '#3fa7a0', '#d8573f', '#ffd76a'], cap: ['#241f2b', '#d8573f', '#f7ecd2'] },
  { id: 'flocon', name: 'Premier flocon', text: 'Il est tombé un mardi. On l’a gardé, et ses cousins aussi.', need: ['hiver', 3], how: 'Dans l’almanach, finis janvier, février et mars.', draw: 'flocons', colors: ['#d8e9f5', '#6fa3c9', '#ffffff'], cap: ['#3f739b', '#e4f0f8', '#c8493f'] },
  { id: 'cerisier', name: 'Cerisier', text: 'En fleur toute l’année. Les abeilles ont prévenu leurs cousines.', need: ['printemps', 3], how: 'Dans l’almanach, finis avril, mai et juin.', draw: 'petales', colors: ['#d9eedb', '#86bd98', '#f6a9c0', '#ffd45e'], cap: ['#94415c', '#f2a0b6', '#e07d9a'] },
  { id: 'parasol', name: 'Parasol', text: 'Dès midi, il se met à l’ombre de lui-même.', need: ['été', 3], how: 'Dans l’almanach, finis juillet, août et septembre.', draw: 'parasol', colors: ['#fff6de', '#ffc23e', '#ef6a4a', '#3fb3bd'], cap: ['#2a7f88', '#ef6a4a', '#ffc23e'] },
  { id: 'feuilles', name: 'Feuilles mortes', text: 'Elles se ramassent à la pelle. Celles-ci tiennent.', need: ['automne', 3], how: 'Dans l’almanach, finis octobre, novembre et décembre.', draw: 'feuilles', colors: ['#f0d6a0', '#c27a3a', '#d6433a', '#e89a34', '#8f3a24'], cap: ['#5a2e1c', '#b5652e', '#8f3a24'] },
  { id: 'ephemeride', name: 'Éphéméride', text: 'Un jour par feuille. On en arrache une chaque matin, et la tour rajeunit.', need: ['journées', 3], how: 'Dans « Aujourd’hui », fais les quatre rendez-vous du jour, trois jours différents.', draw: 'ephemeride', colors: ['#fbf5e4', '#d6433a', '#2b3a44', '#e6dcc2'], cap: ['#8c241f', '#d6433a', '#fbf5e4'] },
  { id: 'equipage', name: 'Un étage chacun', text: 'Six peintres, six idées, un seul échafaudage. Personne n’a voulu céder.', need: ['quarts', 30], how: 'Dans « Trente secondes », gagne trente étoiles.', draw: 'equipage', colors: ['#fff3d9', '#e8503a', '#4aa3e0', '#3fae78', '#f2b233', '#9a7be0', '#f083ab'], cap: ['#2b3f4a', '#f2b233', '#e8503a'] },
  { id: 'encre', name: 'Encre et étoiles', text: 'La nuit du retour, peinte de mémoire.', need: 'retour', how: 'Vis la nuit du retour.', draw: 'etoiles', colors: ['#16264f', '#22407a'], cap: ['#101c3c', '#2c4f92', '#f2cd72'] },
  { id: 'canard', name: 'Canard de bain', text: 'Il flotte très bien. Personne n’a demandé pourquoi un phare devait flotter.', need: 'canard', how: 'Mène le canard géant jusqu’au port.', draw: 'uni', colors: ['#ffc62e', '#f2702c'], cap: ['#c24f18', '#f2702c', '#ffd95c'] },
  { id: 'beautemps', name: 'Beau temps', text: 'Un bout de ciel bleu qu’on garde pour les jours de brume.', need: 'nuee', how: 'Dans la Mer de nuages, fais pleuvoir Barbe-d’Orage.', draw: 'nuages', colors: ['#bfe3f2', '#4f9fd0', '#ffffff'], cap: ['#2f6fa0', '#fff6e2', '#f2b53c'] },
  { id: 'zellige', name: 'Zellige', text: 'Quatre mille carreaux posés un par un. À la fin, il en restait un dans la poche.', need: 'ver', how: 'Dans la Mer de sable, vaincs Mille-Anneaux.', draw: 'zellige', colors: ['#f6ead0', '#1f7f86', '#e0a33a', '#c8443a'], cap: ['#155a60', '#1f7f86', '#f2c14e'] },
  { id: 'kintsugi', name: 'Porcelaine', text: 'Cassée, puis recollée à l’or. Elle n’a jamais été aussi solide.', need: 'narcisse', how: 'Dans la Mer miroir, vaincs Narcisse.', draw: 'kintsugi', colors: ['#f3f1ee', '#e9b944', '#39406b'], cap: ['#2b3056', '#4a5487', '#e9b944'] },
  { id: 'lierre', name: 'Lierre', text: 'Personne ne se cache là-dedans. Personne, on te dit.', need: ['cachettes', 14], how: 'À cache-cache, gagne quatorze étoiles.', draw: 'lierre', colors: ['#d8cdb4', '#a89c84', '#3f7d4e', '#2f6644', '#5a9a58', '#17352b'], cap: ['#24523a', '#3f7d4e', '#5a9a58'] },
  { id: 'bonhomme', name: 'Bonhomme de neige', text: 'Trois boules, un chapeau, une carotte. Il surveille des deux côtés, on ne sait jamais.', need: ['boules', 9], how: 'À la bataille de neige, gagne neuf étoiles.', draw: 'bonhomme', colors: ['#f4f8fc', '#d6433a', '#a52a2c', '#26303a', '#f2852e'], cap: ['#161b22', '#2b333d', '#d6433a'] },
  { id: 'patchwork', name: 'Patchwork', text: 'Un bout de tablier, une voile, trois vareuses et un rideau. Chacun reconnaît le sien.', need: ['trouvailles', 10], how: 'À pied sur l’île, rends dix objets perdus à leur propriétaire.', draw: 'patchwork', colors: ['#fff3d9', '#e8604c', '#3f8f8c', '#f2b544', '#7d6bb8', '#4f86c6', '#e58fa6', '#6da35c'], cap: ['#7a3557', '#e58fa6', '#f2b544'] },
  { id: 'rouages', name: 'Horlogerie', text: 'Trente pignons et pas une vis de trop. On le remonte le dimanche.', need: 'minuit', how: 'Dans la Mer mécanique, vaincs Minuit.', draw: 'rouages', colors: ['#24365c', '#e8b75a', '#c9674a'], cap: ['#7d531c', '#e8b75a', '#24365c'] },
];

const CREAM_LIGHT = [1, 0.93, 0.77];
export const LIGHTS = [
  { id: 'creme', name: 'Huile douce', text: 'La couleur d’une fenêtre où l’on t’attend.', color: CREAM_LIGHT },
  { id: 'lune', name: 'Clair de lune', text: 'La lune ne prête sa lumière qu’aux gens soigneux.', need: 'parfaite', how: 'Termine une nuit sans perdre de lanterne.', color: [0.78, 0.9, 1.06] },
  { id: 'menthe', name: 'Verre de mer', text: 'Un tesson poli par cent ans de vagues, posé devant la lampe.', need: 'ermitage', how: 'Dans la baie d’Ys, vaincs l’Ermite.', color: [0.68, 1.04, 0.82] },
  { id: 'corail', name: 'Corail', text: 'Un cadeau de la Tortue-volcan. Elle n’en fait pas souvent.', need: 'tortue', how: 'Dans l’Archipel de feu, vaincs la Tortue-volcan.', color: [1.08, 0.74, 0.64] },
  { id: 'lilas', name: 'Lilas', text: 'Personne n’a jamais vu un kraken résister au lilas. Personne n’a vérifié.', need: ['merveilles', 5], how: 'Découvre cinq merveilles.', color: [0.9, 0.76, 1.08] },
  { id: 'chenal', name: 'Feu de chenal', text: 'Verte d’un côté, rouge de l’autre. Au milieu, on passe.', need: ['sillages', 16], how: 'Gagne seize étoiles à la barre.', color: [0.72, 1.04, 0.78], tour: [[0.66, 1.06, 0.74], [1, 0.95, 0.8], [1.1, 0.7, 0.62], [1, 0.95, 0.8]] },
  { id: 'tropiques', name: 'Tropiques', text: 'Rapportée du bout du voyage, dans une bouteille. Elle sent un peu la mangue.', need: ['ports', 9], how: 'Au long cours, fais le tour du monde : neuf ports avec la même coque.', color: [0.7, 1.04, 1], tour: [[0.6, 1.04, 1.02], [1.06, 0.94, 0.62], [1.1, 0.72, 0.78], [0.86, 0.8, 1.08]] },
  { id: 'acetylene', name: 'Lampe de barque', text: 'Jaune comme une lampe au bout d’une perche. Les sardines la trouvent irrésistible. Elles ne sont pas difficiles.', need: ['rois', 3], how: 'Au lamparo, prends trois rois.', color: [1.1, 0.9, 0.6] },
  { id: 'matin', name: 'Petit matin', text: 'Rose, puis or, puis blanche. Ensuite, on éteint et on va dormir.', need: ['jours', 5], how: 'Rentre au port par la traversée du jour, cinq jours différents.', color: [1.08, 0.86, 0.78], tour: [[1.1, 0.74, 0.76], [1.1, 0.9, 0.62], [1.02, 0.98, 0.9], [1.06, 0.84, 0.86]] },
  { id: 'chambre', name: 'Chambre noire', text: 'Rouge, pour ne pas voiler les photos. Frappez avant d’entrer.', need: ['unes', 5], how: 'À la chasse aux images, livre cinq commandes du jour.', color: [1.1, 0.68, 0.62] },
  { id: 'saisons', name: 'Quatre saisons', text: 'Blanche, verte, dorée, rousse. Elle fait le tour de l’année en trente-six secondes.', need: ['pages', 12], how: 'Finis les douze pages de l’almanach.', color: [1.06, 0.96, 0.72], tour: [[0.8, 0.94, 1.1], [0.76, 1.06, 0.78], [1.08, 0.98, 0.66], [1.1, 0.78, 0.62]] },
  { id: 'aurore', name: 'Aurore', text: 'Elle change de couleur sans prévenir, comme les vraies.', need: ['étoiles', 60], how: 'Gagne soixante étoiles dans les épreuves.', color: [0.8, 1, 0.92], tour: [[0.68, 1.04, 0.86], [0.8, 0.86, 1.08], [0.98, 0.76, 1.02], [1.08, 0.8, 0.7], [1, 0.96, 0.72]] },
];

const find = (list, id) => list.find((p) => p.id === id) ?? list[0];
// Une robe du peintre, ou l'une de celles qu'on a peintes soi-même.
export function coatOf(id) {
  const own = saved().robes.find((r) => r.id === id);
  return own ? coatFrom(own) : find(COATS, id);
}
export const lampOf = (id) => find(LIGHTS, id);

export function earned(paint, data) {
  if (!paint.need) return true;
  return Array.isArray(paint.need) ? COUNTS[paint.need[0]](data) >= paint.need[1] : got(data, paint.need);
}
// Où l'on en est, quand la teinte se gagne en comptant : [fait, total].
export const progress = (paint, data) => (Array.isArray(paint.need) ? [Math.min(paint.need[1], COUNTS[paint.need[0]](data)), paint.need[1]] : null);

// Les teintes gagnées que le joueur n'a pas encore vues passer. Elles sont notées au passage.
export function freshPaints(data) {
  const { known } = data.paint;
  const list = [...COATS, ...LIGHTS].filter((p) => p.need && !known[p.id] && earned(p, data));
  for (const p of list) known[p.id] = 1;
  return list;
}

// Les mêmes, prêtes à s'afficher. Une partie reprise d'ailleurs en gagne vingt d'un coup : elles tiennent alors en une ligne.
export function paintNews(data) {
  const list = freshPaints(data);
  const dot = (p) => `<i class="teinte" style="--teinte: ${swatch(p)}"></i>`;
  if (list.length > 4) return [{ paint: 'plusieurs', name: `${list.length} teintes`, svg: dot(list[0]), label: 'À essayer sur l’île' }];
  return list.map((p) => ({ paint: p.id, name: p.name, svg: dot(p), label: 'Teinte à essayer' }));
}

// La couleur de la lumière à cet instant, écrite dans `out`.
export function lightNow(light, t, out = []) {
  if (!light.tour) return Object.assign(out, light.color);
  const at = (t / 9) % light.tour.length;
  const i = Math.floor(at);
  const next = light.tour[(i + 1) % light.tour.length];
  const k = at - i;
  const e = k * k * (3 - 2 * k);
  for (let c = 0; c < 3; c++) out[c] = light.tour[i][c] + (next[c] - light.tour[i][c]) * e;
  return out;
}

// La pastille d'une teinte, en CSS.
const css = ([r, g, b]) => `rgb(${[r, g, b].map((v) => Math.round(Math.min(1, v) * 255)).join(' ')})`;
export function swatch(p, sea) {
  if (p.own) return robeSwatch(p.own);
  const [a, b] = p.colors ?? sea ?? [];
  if (p.tour) return `conic-gradient(${[...p.tour, p.tour[0]].map(css).join(', ')})`;
  if (p.color) return `radial-gradient(circle at 50% 45%, #fff 8%, ${css(p.color)} 62%)`;
  switch (p.draw) {
    case 'uni': return `linear-gradient(${a} 70%, ${b} 70%)`;
    case 'spirale': return `repeating-linear-gradient(135deg, ${a} 0 7px, ${b} 7px 14px)`;
    case 'damier': return `conic-gradient(${a} 25%, ${b} 0 50%, ${a} 0 75%, ${b} 0) 50% 50% / 20px 20px`;
    case 'rayures': return `repeating-linear-gradient(90deg, ${a} 0 6px, ${b} 6px 12px)`;
    case 'losanges': return `conic-gradient(from 45deg, ${p.colors[1]} 25%, ${p.colors[2]} 0 50%, ${p.colors[3]} 0 75%, ${p.colors[4]} 0)`;
    case 'guirlande': return `radial-gradient(circle at 30% 34%, #ffd45e 0 4px, #0000 5px), radial-gradient(circle at 68% 48%, #ff6a5a 0 4px, #0000 5px), radial-gradient(circle at 38% 72%, #8fe0ff 0 4px, #0000 5px), ${a}`;
    case 'ecailles': return `radial-gradient(circle at 50% 0, ${a} 0 5px, #ffffff66 6px, #0000 7px) 0 0 / 14px 9px, linear-gradient(${a}, ${b})`;
    case 'flocons': return `radial-gradient(circle at 34% 30%, #fff 0 3px, #0000 4px), radial-gradient(circle at 70% 44%, #fff 0 4px, #0000 5px), radial-gradient(circle at 42% 72%, #fff 0 3px, #0000 4px), radial-gradient(circle at 78% 78%, #fff 0 2px, #0000 3px), linear-gradient(${b}, ${a})`;
    case 'pois': return `radial-gradient(circle at 30% 30%, ${p.colors[2]} 0 5px, #0000 6px), radial-gradient(circle at 70% 46%, ${p.colors[2]} 0 5px, #0000 6px), radial-gradient(circle at 36% 74%, ${p.colors[3]} 0 5px, #0000 6px), radial-gradient(circle at 78% 84%, ${p.colors[2]} 0 4px, #0000 5px), linear-gradient(${b}, ${a})`;
    case 'atlas': return `radial-gradient(circle at 30% 34%, ${p.colors[2]} 0 2px, #0000 3px), radial-gradient(circle at 66% 26%, ${p.colors[2]} 0 2px, #0000 3px), radial-gradient(circle at 70% 70%, ${p.colors[3]} 0 2px, #0000 3px), linear-gradient(168deg, #0000 29%, ${p.colors[2]} 30% 32%, #0000 33%), linear-gradient(95deg, #0000 67%, ${p.colors[3]} 68% 70%, #0000 71%), ${a}`;
    case 'pellicule': return `linear-gradient(${b} 0 0) 50% 8% / 34% 22% no-repeat, linear-gradient(${p.colors[2]} 0 0) 50% 50% / 34% 24% no-repeat, linear-gradient(${p.colors[3]} 0 0) 50% 94% / 34% 24% no-repeat, linear-gradient(90deg, ${b} 0 16%, #0000 0 84%, ${b} 0), repeating-linear-gradient(${a} 0 4px, ${b} 4px 7px) 26% 0 / 8% 100% no-repeat, repeating-linear-gradient(${a} 0 4px, ${b} 4px 7px) 74% 0 / 8% 100% no-repeat, ${a}`;
    case 'ephemeride': return `radial-gradient(circle at 50% 62%, ${p.colors[2]} 0 5px, #0000 6px), linear-gradient(${b} 0 32%, #0000 0), linear-gradient(90deg, ${p.colors[3]} 0 8%, #0000 0 92%, ${p.colors[3]} 0), ${a}`;
    case 'petales': return `radial-gradient(circle at 36% 36%, ${p.colors[3]} 0 2px, ${p.colors[2]} 3px 7px, #0000 8px), radial-gradient(circle at 72% 66%, ${p.colors[3]} 0 1px, ${p.colors[2]} 2px 5px, #0000 6px), linear-gradient(${a}, ${b})`;
    case 'parasol': return `linear-gradient(${p.colors[3]} 0 0) 0 100% / 100% 8px no-repeat, linear-gradient(${p.colors[2]} 0 0) 0 0 / 100% 8px no-repeat, repeating-linear-gradient(90deg, ${a} 0 6px, ${b} 6px 12px)`;
    case 'feuilles': return `radial-gradient(ellipse 5px 8px at 32% 34%, ${p.colors[2]} 0 90%, #0000), radial-gradient(ellipse 8px 5px at 70% 54%, ${p.colors[3]} 0 90%, #0000), radial-gradient(ellipse 5px 7px at 42% 80%, ${p.colors[4]} 0 90%, #0000), linear-gradient(${b}, ${a})`;
    case 'etoiles': return `radial-gradient(circle at 30% 32%, #fff3c4 0 2px, #0000 3px), radial-gradient(circle at 66% 28%, #fff3c4 0 3px, #0000 4px), radial-gradient(circle at 52% 66%, #fff3c4 0 2px, #0000 3px), linear-gradient(${a}, ${b})`;
    case 'nuages': return `radial-gradient(ellipse at 36% 40%, #fff 0 20%, #0000 22%), radial-gradient(ellipse at 56% 44%, #fff 0 15%, #0000 17%), radial-gradient(ellipse at 70% 74%, #fff 0 13%, #0000 15%), linear-gradient(${b}, ${a})`;
    case 'zellige': return `conic-gradient(from 45deg at 50% 50%, ${b} 25%, ${p.colors[2]} 0 50%, ${b} 0 75%, ${p.colors[3]} 0) 0 0 / 16px 16px, ${a}`;
    case 'kintsugi': return `linear-gradient(62deg, #0000 47%, ${b} 48% 52%, #0000 53%), linear-gradient(118deg, #0000 66%, ${b} 67% 70%, #0000 71%), linear-gradient(8deg, #0000 28%, ${b} 29% 31%, #0000 32%), ${a}`;
    case 'rouages': return `radial-gradient(circle at 34% 36%, ${a} 0 2px, ${b} 3px 6px, ${a} 7px 8px, ${b} 9px 11px, #0000 12px), radial-gradient(circle at 74% 66%, ${a} 0 2px, ${p.colors[2]} 3px 7px, #0000 8px), radial-gradient(circle at 26% 84%, ${b} 0 5px, #0000 6px), ${a}`;
    case 'equipage': return `linear-gradient(${p.colors.slice(1).map((c, i) => `${c} ${(i * 100) / 6}% ${((i + 0.6) * 100) / 6}%, ${a} ${((i + 0.6) * 100) / 6}% ${((i + 1) * 100) / 6}%`).join(', ')})`;
    case 'houppelande': return `linear-gradient(90deg, #0000 40%, ${b} 40% 60%, #0000 60%), linear-gradient(${a} 0 52%, ${p.colors[2]} 52% 68%, ${a} 68% 82%, ${b} 82%)`;
    case 'bonhomme': return `radial-gradient(circle at 36% 26%, ${p.colors[3]} 0 2px, #0000 3px), radial-gradient(circle at 64% 26%, ${p.colors[3]} 0 2px, #0000 3px), radial-gradient(ellipse 5px 3px at 54% 36%, ${p.colors[4]} 0 90%, #0000), radial-gradient(circle at 50% 70%, ${p.colors[3]} 0 2px, #0000 3px), radial-gradient(circle at 50% 86%, ${p.colors[3]} 0 2px, #0000 3px), linear-gradient(#0000 46%, ${b} 46% 56%, #0000 56%), ${a}`;
    case 'braises': return `repeating-linear-gradient(${a} 0 9px, ${p.colors[2]} 9px 11px)`;
    case 'bandes': return `linear-gradient(${p.colors.map((c, i) => `${c} ${(i * 100) / 6}% ${((i + 1) * 100) / 6}%`).join(', ')})`;
    default: return `repeating-linear-gradient(${a} 0 7px, ${b} 7px 14px)`;
  }
}
