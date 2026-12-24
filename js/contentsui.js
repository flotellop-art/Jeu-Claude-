// L'écran du sommaire. Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { MOODS, contentsFor } from './contents.js';
import { chips, door } from './bits.js';

const shut = ({ icon, name, shut: why }) => `<section class="veillee ferme">${ICONS[icon]}<div><h3>${name}</h3><p>${why}</p></div></section>`;

export const CONTENTS_SCREENS = {
  // `mood` : l'envie choisie. `about` : voir contentsFor.
  contents(data, mood, about) {
    const list = contentsFor(data, mood, about);
    this.show('panneau', `<section class="carte"><header><h2>Le sommaire</h2><p>Envie de quoi ?</p></header>
      ${chips('sommaire', MOODS, mood)}
      <div class="pile"><button class="fin" data-do="sommaire-hasard">${ICONS.de}Choisis pour moi</button></div>
      <div class="cote">${list.map((c) => (c.open ? door(c.do, ICONS[c.icon], c.name, c.text, c.fresh ? 'Jamais essayé' : '') : shut(c))).join('')}</div>
      <div class="pile bas"><button class="gros" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
  },
};
