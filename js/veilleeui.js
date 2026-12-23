// Les écrans de la Veillée : le carnet de chansons et la fin d'un air.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { SONGS, songsOf } from './songs.js';
import { GRADES, LEVELS, TOP_NOTES, shareNow, starsOfSongs } from './veillee.js';
import { many, plural } from './text.js';
import { stars } from './stars.js';

const VERDICTS = [
  'L’air s’est perdu au large. Rien ne se perd, à la Veillée : il reviendra.',
  'On a reconnu l’air. C’est déjà beaucoup, pour une mer.',
  'La mer la fredonne encore.',
  'Chaque note a trouvé sa lanterne. Les navires n’osent plus repartir.',
];

// « 40 notes justes, 2 un peu tard, aucune manquée. »
function told({ juste, presque, count }) {
  const missed = count - juste - presque;
  return `${plural(juste, 'note juste', 'notes justes')}, ${presque ? `${presque} un peu tard, ` : ''}${missed ? plural(missed, 'manquée', 'manquées') : 'aucune manquée'}.`;
}

export const VEILLEE_SCREENS = {
  // L'entrée du carnet, en tête des épreuves.
  songCard(book) {
    return `<section class="veillee">${ICONS.partition}<div><h3>La Veillée</h3><p>Douze airs à jouer avec ta lumière, une lanterne par note. ${plural(starsOfSongs(book), 'étoile', 'étoiles')} sur ${TOP_NOTES}.</p></div><div class="deux"><button class="gros" data-do="veillee">Choisir un air</button></div></section>`;
  },

  songs({ songs, seas, settings }) {
    const level = settings.allure;
    const card = (sea) => ({ id, name, by }) => (isOpen(sea, seas)
      ? `<li><button data-do="air" data-arg="${id}"><b>${name}</b><small>${by}</small>${stars(songs[id]?.[level] ?? 0)}</button></li>`
      : `<li class="ferme"><b>${name}</b><small>S’ouvre avec ${SEAS[sea].to ?? SEAS[sea].name}</small></li>`);
    this.show('panneau', `<section class="carte"><header><h2>La Veillée</h2><p>Un feu follet saute de lanterne en lanterne. Pose ta lumière avec lui, sur le temps, et la mer joue la note. ${plural(starsOfSongs(songs), 'étoile', 'étoiles')} sur ${TOP_NOTES}.</p></header>
      <nav class="sauts" aria-label="Allure">${Object.entries(LEVELS).map(([id, { name }]) => `<button data-do="allure" data-arg="${id}" aria-pressed="${id === level}">${name}</button>`).join('')}</nav>
      ${settings.musique ? '' : '<header><p>La musique est coupée. Tu peux la remettre dans les réglages.</p></header>'}
      <ul class="epreuves airs">${SEA_IDS.flatMap((sea) => songsOf(sea).map(card(sea))).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
  },

  // Sous le titre : la part des notes jouées, et la série en cours.
  songTime(n) {
    const { act, chain, done } = n.tale;
    if (act === 'ecoute') return 'écoute';
    const pct = `${Math.floor(shareNow(n) * 100)} %`;
    return act === 'joue' && chain > 4 ? `${pct}, ${chain} de suite` : done ? pct : 'à toi';
  },

  songEnd({ id, level, share, stars: n, juste, presque, chain, count, record, best, next, feats }) {
    const song = SONGS[id];
    const other = level === 'doux' && n >= 2;
    const buttons = [
      n && next && `data-do="air" data-arg="${next}">Suivant : ${SONGS[next].name}`,
      other && 'data-do="allure-vive">Le même, plus vif',
      'data-do="refaire-nuit">Rejouer cet air',
      'data-do="veillee">Tous les airs',
    ].filter(Boolean);
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve">
      <header><h2>${song.name}</h2><p>${song.by}. ${LEVELS[level].name}.</p></header>
      <div class="gagnees n${n}">${stars(n)}</div>
      <div class="chiffres"><div><b>${Math.floor(share * 100 + 1e-6)} %</b><span>de l’air</span></div><div><b>${chain}</b><span>${many(chain, 'note')} de suite</span></div></div>
      <header><p>${VERDICTS[n]}</p><p>${told({ juste, presque, count })}${record ? ' C’est ton record.' : best ? ` Ton record : ${best} %.` : ''}${n < 3 ? ` ${['Une étoile', 'Deux étoiles', 'Trois étoiles'][n]} à ${GRADES[n] * 100} %.` : ''}</p></header>
      ${this.feats(feats)}
      <div class="pile">${(n ? buttons : [buttons.at(-2), buttons.at(-1)]).map((b, i) => `<button class="${i ? 'fin' : 'gros'}" ${b}</button>`).join('')}</div></section>`);
  },
};
