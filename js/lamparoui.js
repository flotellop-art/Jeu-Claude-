// Les écrans du lamparo : le choix de la mer, l'album de pêche et la fin d'une marée.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { FISH, WAY_WORDS, fishOf, fishesOf, kingReady } from './fishbook.js';
import { fishSvg } from './fishart.js';
import { TOP_TIDES, gradesOf, starsOfFishing, starsOfTide } from './lamparo.js';
import { fmt, many, minutes, plural } from './text.js';
import { stars } from './bits.js';

const VERDICTS = [
  'La mer garde ses poissons pour une autre nuit. Elle a l’habitude.',
  'De quoi faire la soupe.',
  'De quoi inviter les voisins.',
  'Au port, on a sorti toutes les casseroles.',
];
const caught = (book, list) => list.filter((f) => book[f.id]).length;
const size = (cm) => (cm >= 100 ? `${Math.floor(cm / 100)} m ${String(cm % 100).padStart(2, '0')}` : `${cm} cm`);

// Une page de l'album. Ce qu'on n'a pas encore pris n'est qu'une ombre, avec un indice.
function page(fish, book, { fresh, longer } = {}) {
  const { id, kind, name, words, way } = fish;
  const it = book[id];
  if (!it) {
    const clue = kind === 'truc' ? 'Ce n’est pas un poisson.' : kind === 'roi' ? (kingReady(book, fish.sea) ? 'Il peut venir cette nuit. Il se fera prier.' : 'Il ne vient que si tu connais les quatre autres.') : WAY_WORDS[way];
    return `<li class="inconnu">${fishSvg(id)}<b>${{ rare: 'Un rare', roi: 'Un roi', truc: 'Un truc' }[kind] ?? 'Inconnu'}</b><p>${clue}</p></li>`;
  }
  const tag = fresh ? 'Nouveau' : longer ? 'Record de taille' : '';
  return `<li class="${kind}">${fishSvg(id)}<b>${name}</b><p>${words}</p><small>${tag ? `<em>${tag}</em>` : ''}${size(it.cm)}, ${plural(it.n, 'prise', 'prises')}</small></li>`;
}

export const LAMPARO_SCREENS = {
  // L'entrée de l'album, en tête des épreuves.
  fishCard({ book, best }) {
    const seen = caught(book, FISH);
    return `<section class="veillee">${ICONS.poisson}<div><h3>Le lamparo</h3><p>${seen ? `La pêche à la lumière. ${plural(seen, 'trouvaille', 'trouvailles')} sur ${FISH.length} dans l’album, ${plural(starsOfFishing({ best }), 'étoile', 'étoiles')} sur ${TOP_TIDES}.` : 'La pêche à la lumière : les bancs suivent ta lampe jusqu’au filet, et tu hisses. Un album de cinquante-quatre pages attend.'}</p></div><div class="deux"><button class="gros" data-do="lamparo">Aller pêcher</button>${seen ? '<button class="fin" data-do="album">L’album</button>' : ''}</div></section>`;
  },

  tides({ peche: { book, best }, seas }) {
    const card = (id) => {
      const list = fishesOf(id);
      if (!isOpen(id, seas)) return `<li class="ferme"><b>${SEAS[id].name}</b><small>S’ouvre avec ${SEAS[id].to ?? SEAS[id].name}</small></li>`;
      const king = list.find((f) => f.kind === 'roi');
      const line = kingReady(book, id) && !book[king.id] ? 'Son roi t’attend' : `${caught(book, list)} sur ${list.length} dans l’album`;
      return `<li><button data-do="pecher" data-arg="${id}"><b>${SEAS[id].name}</b><small>${line}</small>${stars(best[id] ? starsOfTide(best[id].points, id) : 0)}</button></li>`;
    };
    this.show('panneau', `<section class="carte"><header><h2>Le lamparo</h2><p>Les poissons suivent ta lumière, ou la fuient. Amène-les au-dessus du filet, puis hisse, avant le lever du jour. ${plural(starsOfFishing({ best }), 'étoile', 'étoiles')} sur ${TOP_TIDES}.</p></header>
      <ul class="epreuves airs">${SEA_IDS.map(card).join('')}</ul>
      <div class="pile"><button class="fin" data-do="album">${ICONS.poisson}L’album de pêche</button></div>
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
  },

  // En pause au vivier : la même baignade ailleurs, ou l'album.
  tankMoves: ({ sea, next }) => `${next === sea ? '' : `<button class="fin" data-do="vivier" data-arg="${next}">Les emmener voir ${SEAS[next].name}</button>`}<button class="fin" data-do="album">L’album de pêche</button>`,

  // `home` : l'écran où l'on retourne.
  album({ peche: { book }, seas }, home) {
    const part = (id) => {
      const list = fishesOf(id);
      return `<section id="peche-${id}"><h3>${SEAS[id].name}</h3>${isOpen(id, seas) ? `<ul class="poissons">${list.map((f) => page(f, book)).join('')}</ul>` : '<p class="ferme">Ses poissons viendront avec la mer.</p>'}</section>`;
    };
    const total = Object.values(book).reduce((sum, { n }) => sum + n, 0);
    this.show('panneau', `<section class="carte"><header><h2>L’album de pêche</h2><p>${plural(caught(book, FISH), 'trouvaille', 'trouvailles')} sur ${FISH.length}. ${total ? `${fmt(total)} ${many(total, 'prise')} en tout.` : 'Tout reste à pêcher.'}</p></header>
      ${total ? `<div class="pile"><button class="fin" data-do="vivier">${ICONS.pain}Les voir nager</button></div>` : ''}
      ${this.jumps(SEA_IDS.filter((id) => isOpen(id, seas)).map((id) => [`peche-${id}`, SEAS[id].name, ICONS[SEAS[id].boss]]))}
      ${SEA_IDS.map(part).join('')}
      <div class="pile bas"><button class="gros" data-do="${home}" data-retour>Retour</button></div></section>`);
    this.watchJumps();
  },

  // Sous le titre : le temps qu'il reste. Sous les points : ce qu'on a pris.
  tideTime: ({ act, left, kinds }) => (act === 'vivier' ? plural(kinds, 'espèce', 'espèces') : act === 'peche' ? minutes(Math.ceil(left)) : 'le jour se lève'),

  tideEnd({ sea, book, stars: n, points, count, haul, basket, old, fresh, longer, record, king, feats }) {
    const goal = gradesOf(sea)[n];
    const first = Object.keys(basket).sort((a, b) => fresh.includes(b) - fresh.includes(a) || longer.includes(b) - longer.includes(a) || fishOf(b).cm - fishOf(a).cm);
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte"><header><h2>${n ? 'Belle pêche' : 'Petite pêche'}</h2></header>
      <div class="gagnees n${n}">${stars(n)}</div>
      <div class="chiffres"><div><b>${fmt(points)}</b><span>${many(points, 'point')}</span></div><div><b>${count}</b><span>${many(count, 'poisson')}</span></div><div><b>${haul}</b><span>d’un seul coup</span></div></div>
      <header><p>${VERDICTS[n]}</p><p>${record ? 'C’est ton record ici. ' : old ? `Ton record ici : ${fmt(old.points)} points. ` : ''}${goal ? `${['Une étoile', 'Deux étoiles', 'Trois étoiles'][n]} à ${fmt(goal)} points.` : ''}</p>
      ${king ? `<p><b>Tu connais tout son petit monde. À la prochaine marée, le roi de cette mer pourrait venir.</b></p>` : ''}</header>
      <div class="pile"><button class="gros" data-do="refaire-nuit">Repartir en mer</button></div>
      ${first.length ? `<ul class="poissons">${first.map((id) => page(fishOf(id), book, { fresh: fresh.includes(id), longer: longer.includes(id) })).join('')}</ul>` : ''}
      ${this.feats(feats)}
      <div class="pile"><button class="fin" data-do="lamparo">Choisir une autre mer</button>
        <button class="fin" data-do="album">L’album de pêche</button></div></section>`);
  },
};
