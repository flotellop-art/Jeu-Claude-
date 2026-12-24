// Les écrans de « Cache-cache » : le choix de l'île, ce qu'on voit en marchant, et la fin.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS, chevronSvg } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { KEEPERS } from './keepers.js';
import { portrait } from './portraits.js';
import { GOALS, TIME, starsFor, starsInSeek } from './seek.js';
import { door, stars, starsOf } from './bits.js';
import { minutes, plural } from './text.js';

const $ = (id) => document.getElementById(id);
const left = (time) => minutes(Math.ceil(TIME - time));

export const SEEK_SCREENS = {
  // L'entrée, parmi les épreuves.
  seekCard: (cache) => door('cache', ICONS.cache, 'Cache-cache', 'À pied sur l’île, à chercher les autres gardiens entre les maisons.', starsOf(starsInSeek(cache), 3 * SEA_IDS.length)),

  // Le choix de l'île. `here` : celle qu'on a sous les yeux, en premier.
  seekHome({ cache, seas, keeper }, here) {
    const open = SEA_IDS.filter((id) => isOpen(id, seas));
    const row = (sea) => `<button class="veillee" data-do="cache-partir" data-arg="${sea}">${ICONS[SEAS[sea].boss]}<span><b>${SEAS[sea].name}</b>${cache[sea] ? `Tous trouvés en ${minutes(cache[sea])}` : 'Personne n’a encore été trouvé ici.'}${cache[sea] ? `<em>${stars(starsFor(cache[sea]))}</em>` : ''}</span>${chevronSvg}</button>`;
    this.show('panneau', `<section class="carte cache-cache"><header><h2>Cache-cache</h2><p>${KEEPERS[keeper].name} compte jusqu’à trois, le nez contre la tour. Les cinq autres sont déjà partis se cacher, et il y en a toujours un pour pouffer.</p></header>
      <p>Trois étoiles en moins de ${GOALS[2]} secondes, et ${plural(Math.round(TIME / 60), 'minute', 'minutes')} pour trouver tout le monde.</p>
      <div class="pile">${[here, ...open.filter((id) => id !== here)].map(row).join('')}</div>
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
  },

  // En marchant : qui reste à trouver, le temps, et les rires qui dépassent des toits.
  seekHud(crew) {
    this.show('cache-jeu', `<header><p class="equipe" role="status" aria-label="Aucun gardien trouvé">${crew.map((id) => `<span data-qui="${id}">${portrait(id)}</span>`).join('')}</p><b id="cache-temps">${left(0)}</b><button class="fin" data-do="cache-fin">Arrêter</button></header>
      <b class="compte" id="cache-compte" aria-live="polite"></b><div class="rires" aria-hidden="true"></div><i class="manche" hidden><b></b></i>`);
    this.last = {};
    this.laughs = new Map();
  },
  seekTime(time) {
    this.set('cache-temps', left(time));
    const late = TIME - time < 15;
    if (this.last.late !== late) $('cache-temps').classList.toggle('presse', (this.last.late = late));
  },
  seekCount(text) {
    const b = $('cache-compte');
    if (!b) return;
    b.textContent = text;
    b.classList.remove('bat');
    void b.offsetWidth;
    if (text) b.classList.add('bat');
  },
  seekFound(id, n) {
    const line = this.screen.querySelector('.equipe');
    line?.querySelector(`[data-qui="${id}"]`)?.classList.add('trouve');
    line?.setAttribute('aria-label', `${plural(n, 'gardien trouvé', 'gardiens trouvés')} sur ${line.children.length}`);
  },
  // `list` : [{ key, text, x, y, near, side }], à l'endroit de l'écran d'où vient le rire. `side` : hors de l'image, à gauche ou à droite.
  seekLaughs(list) {
    const box = this.screen.querySelector('.rires');
    if (!box) return;
    for (const [key, el] of this.laughs) if (!list.some((o) => o.key === key)) {
      el.remove();
      this.laughs.delete(key);
    }
    for (const { key, text, x, y, near, side } of list) {
      let el = this.laughs.get(key);
      if (!el) {
        this.laughs.set(key, (el = document.createElement('span')));
        el.append(document.createElement('b'));
        el.firstChild.textContent = text;
        el.style.fontSize = `${Math.round(17 + 11 * near)}px`;
        box.append(el);
      }
      el.className = side < 0 ? 'a-gauche' : side > 0 ? 'a-droite' : '';
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  },
  // Le manche apparaît sous le doigt. `at` : là où il s'est posé, `to` : là où il est, ou rien.
  seekStick(at, to) {
    const stick = this.screen.querySelector('.manche');
    if (!stick) return;
    stick.hidden = !at;
    if (!at) return;
    stick.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    stick.firstChild.style.transform = `translate(${to[0]}px, ${to[1]}px)`;
  },

  // `lost` : [{ id, where }], ceux qu'on n'a pas trouvés.
  seekEnd({ sea, won, time, stars: n, better, record, lost, next, feats }) {
    const faces = lost.map(({ id, where }) => `<li>${portrait(id)}<span><b>${KEEPERS[id].name}</b>${where}</span></li>`).join('');
    const word = won ? ['Il restait du temps pour une deuxième partie.', 'Ils disent tous qu’ils ont fait exprès de rire.', 'Pas mal, pour des gens qui connaissent chaque caillou.', 'Ils réclament une revanche. Barnabé réclame surtout un juge.'][n === 3 ? 0 : n === 2 ? 1 : 2 + (Math.floor(time) % 2)]
      : lost.length > 1 ? 'Ils sortent de leurs cachettes, assez contents d’eux.' : 'Il n’en manquait qu’un. Il va en parler longtemps.';
    this.show('panneau', `<section class="carte cache-cache"><header><h2>${won ? 'Tout le monde est là !' : 'Ils ont gagné'}</h2>${won ? stars(n) : ''}<p>${word}</p></header>
      ${won ? `<p class="chrono"><b>${minutes(time)}</b>${better ? 'Ton meilleur temps ici' : `Ton record ici : ${minutes(record)}`}</p>` : `<ul class="caches">${faces}</ul>`}
      ${feats.length ? this.feats(feats) : ''}
      <div class="pile bas"><button class="gros" data-do="cache-partir" data-arg="${sea}">${won ? 'On recommence' : 'La revanche'}</button>
        ${next ? `<button class="fin" data-do="cache-partir" data-arg="${next}">Une autre île : ${SEAS[next].name}</button>` : ''}
        <button class="fin" data-do="cache" data-retour>Retour</button></div></section>`);
  },
};
