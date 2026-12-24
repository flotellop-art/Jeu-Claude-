// Les écrans de « La chasse aux images » : l'album, le viseur, et la planche-contact au retour.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS, chevronSvg } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { FILM, MEETS, SHOTS, TOP_SHOTS, nameOf, shotKey } from './safari.js';
import { imageOf, shotsInAlbum, starsInAlbum, starsOn, taken } from './album.js';
import { door, stars, starsOf } from './bits.js';
import { lower, plural } from './text.js';

const $ = (id) => document.getElementById(id);
const filmSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM3 9h18M3 15h18M7 5v4M12 5v4M17 5v4M7 15v4M12 15v4M17 15v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const lampSvg = '<svg viewBox="0 0 24 24" role="img" aria-label="Avec le phare"><path d="M9 21l1.500-11h3L15 21zM9.500 10V6h5v4zM8.500 6L12 2.500 15.500 6z" fill="currentColor"/><path d="M7 8H2M17 8h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const LIGHTS = [['near', 'De près'], ['well', 'Bien cadré'], ['good', 'L’instant']];

const VERDICTS = [
  [18, 'Le rédacteur de la Gazette a posé son café. C’est arrivé deux fois en trente ans.'],
  [14, 'De quoi tenir la une jusqu’à dimanche.'],
  [9, 'Rosalie en a déjà punaisé une au-dessus de l’évier.'],
  [4, 'On reconnaît presque tout le monde.'],
  [1, 'La mer est très réussie. Il y a beaucoup de mer.'],
  [0, 'De l’eau, du ciel, et un pouce.'],
];

export const SAFARI_SCREENS = {
  // L'entrée, parmi les épreuves.
  safariCard: (album) => door('chasse', ICONS.appareil, 'La chasse aux images', 'Au petit matin, un tour en mer, l’appareil photo à la main.', starsOf(starsInAlbum(album), TOP_SHOTS)),

  // `order` : la commande du jour, `done` si elle est livrée. `front` : le rang de son édition spéciale au kiosque, ou -1.
  photoAlbum({ album, seas }, { order, done, front }) {
    const tile = (sea, id) => {
      const name = nameOf(id);
      if (!taken(album, sea, id)) return `<li class="absente"><span>${ICONS.appareil}</span><b>${name}</b></li>`;
      const src = imageOf(sea, id);
      const inside = `${src ? `<img src="${src}" alt="">` : ICONS.appareil}${album.phare[shotKey(sea, id)] ? `<u>${lampSvg}</u>` : ''}`;
      return `<li><button data-do="chasse-voir" data-arg="${shotKey(sea, id)}"${src ? '' : ' disabled'}><span>${inside}</span><b>${name}</b>${stars(starsOn(album, sea, id))}</button></li>`;
    };
    const part = (sea) => {
      const open = isOpen(sea, seas);
      return `<section id="photos-${sea}"><h3>${SEAS[sea].name}</h3>${open ? `<ul class="tirages">${MEETS[sea].map(({ id }) => tile(sea, id)).join('')}</ul><button class="gros" data-do="chasse-partir" data-arg="${sea}">Embarquer</button>` : '<p class="ferme">On y embarque quand la mer s’ouvre.</p>'}</section>`;
    };
    const n = shotsInAlbum(album);
    const wish = done ? `${nameOf(order.id)} : trois étoiles, livrées ce matin. ${front < 0 ? 'La prochaine demain.' : 'La voici à la une.'}` : `${nameOf(order.id)}, ${SEAS[order.sea].name}. Trois étoiles, sinon la une sera encore une recette.`;
    this.show('panneau', `<section class="carte"><header><h2>La chasse aux images</h2><p>Le jour se lève et la Bernique fait le tour de l’île. Six rendez-vous par mer, ${FILM} vues par pellicule. ${n ? `${plural(n, 'photo', 'photos')} sur ${SHOTS}, ${plural(starsInAlbum(album), 'étoile', 'étoiles')}.` : 'L’album est vide.'}</p></header>
      <button class="veillee" ${done && front >= 0 ? `data-do="gazette" data-arg="${front}"` : `data-do="chasse-partir" data-arg="${order.sea}"`}>${ICONS.gazette}<span><b>La commande du jour</b>${wish}${album.une.n ? `<em>${plural(album.une.n, 'photo à la une', 'photos à la une')}</em>` : ''}</span>${chevronSvg}</button>
      ${this.jumps(SEA_IDS.filter((id) => isOpen(id, seas)).map((id) => [`photos-${id}`, SEAS[id].name, ICONS[SEAS[id].boss]]))}
      ${SEA_IDS.map(part).join('')}
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
    this.watchJumps();
  },

  // Le viseur : un carré au milieu, trois voyants, et de quoi déclencher.
  finder({ film }) {
    this.show('chasse', `<div class="visee"><b id="sujet" aria-live="polite"></b><i class="bord-g">${chevronSvg}</i><i class="bord-d">${chevronSvg}</i>
        <p class="voyants">${LIGHTS.map(([id, name]) => `<span data-voyant="${id}">${name}</span>`).join('')}</p></div>
      <header><span class="vues" role="status" aria-label="Vues restantes">${filmSvg}<b id="vues">${film}</b></span><i class="parcours"><b></b></i><button class="fin" data-do="chasse-fin">Rentrer</button></header>
      <figure class="tirage" hidden></figure>
      <div class="commandes"><button class="pouce" data-do="chasse-corne" aria-label="Sonner la corne">${ICONS.horn}</button><button class="declencheur" aria-label="Prendre la photo"></button><button class="pouce loupe" data-do="chasse-loupe" aria-label="Rapprocher ou éloigner"><b id="loupe">×1</b></button></div>`);
    this.last = {};
  },
  // Ce que l'on tient dans le cadre, une image après l'autre.
  sight(note, outing) {
    const { path, s, eye, hush } = outing;
    const box = this.screen.querySelector('.visee');
    if (!box) return;
    this.set('sujet', note ? nameOf(note.id) : '');
    this.set('loupe', `×${eye.zoom.toFixed(1).replace('.0', '').replace('.', ',')}`);
    const { last } = this;
    for (const [id] of LIGHTS) {
      const lit = !!note?.[id];
      if (last[id] !== lit) box.querySelector(`[data-voyant="${id}"]`).classList.toggle('allume', (last[id] = lit));
    }
    const all = note?.stars === 3;
    if (last.all !== all) box.classList.toggle('prete', (last.all = all));
    if (last.any !== !!note) box.classList.toggle('deserte', !(last.any = !!note));
    const side = note ? 0 : outing.hint();
    if (last.side !== side) {
      box.classList.toggle('a-gauche', side < 0);
      box.classList.toggle('a-droite', side > 0);
      last.side = side;
    }
    const way = Math.round((100 * s) / path.length);
    if (last.way !== way) this.screen.querySelector('.parcours b').style.width = `${(last.way = way)}%`;
    const quiet = hush > 0;
    if (last.quiet !== quiet) this.screen.querySelector('[data-do="chasse-corne"]').disabled = last.quiet = quiet;
  },
  hush() {
    this.last.quiet = undefined;
  },
  // Le tirage sort de l'appareil, avec ce qu'on en pense.
  print(image, note, film) {
    this.set('vues', String(film));
    const spot = this.screen.querySelector('.tirage');
    if (!spot) return;
    const small = document.createElement('canvas');
    small.width = small.height = 240;
    small.getContext('2d').drawImage(image, 0, 0, 240, 240);
    spot.hidden = false;
    spot.innerHTML = note ? `<figcaption>${stars(note.stars)}<b>${note.words}</b>${note.tower ? `<u>${lampSvg} Avec le phare</u>` : ''}${note.wanted ? '<i>La commande du jour !</i>' : note.first || !note.better ? '' : '<i>Mieux que la précédente</i>'}</figcaption>` : '<figcaption><b>Personne. Mais une belle mer.</b></figcaption>';
    spot.prepend(small);
    for (const el of [spot, this.screen.querySelector('.visee')]) {
      el.classList.remove('tire');
      void el.offsetWidth;
      el.classList.add('tire');
    }
  },

  // Au retour : la meilleure photo de chaque rendez-vous.
  contactSheet({ sea, order, best, news, feats, front }) {
    const total = [...best.values()].reduce((n, shot) => n + shot.stars, 0);
    const tile = (id) => {
      const shot = best.get(id);
      if (!shot) return `<li class="absente"><span>${ICONS.appareil}</span><b>${nameOf(id)}</b><small>Manqué</small></li>`;
      return `<li><button data-do="chasse-voir" data-arg="${shotKey(sea, id)}"><span data-tirage="${id}">${shot.tower ? `<u>${lampSvg}</u>` : ''}${news[id] ? `<em>${news[id] === 'neuve' ? 'Nouvelle' : 'Meilleure'}</em>` : ''}</span><b>${nameOf(id)}</b>${stars(shot.stars)}<small>${shot.words}</small></button></li>`;
    };
    this.show('panneau jour', `<section class="carte"><header><h2>La planche-contact</h2><p>${plural(total, 'étoile', 'étoiles')} sur ${order.length * 3}. ${VERDICTS.find(([n]) => total >= n)[1]}</p>${front ? `<p><b>La commande du jour est livrée : ${lower(nameOf(front))}, à la une !</b></p>` : ''}</header>
      <ul class="tirages">${order.map(tile).join('')}</ul>
      ${this.feats(feats)}
      <div class="pile">${front ? '<button class="gros" data-do="gazette" data-arg="0">Voir la une</button>' : ''}<button class="${front ? 'fin' : 'gros'}" data-do="chasse-partir" data-arg="${sea}">Repartir en mer</button><button class="fin" data-do="chasse" data-retour>L’album</button></div></section>`);
    for (const [id, { image }] of best) this.screen.querySelector(`[data-tirage="${id}"]`)?.prepend(image);
  },
};
