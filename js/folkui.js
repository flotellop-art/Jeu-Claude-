// L'écran de la promenade : ce qu'on dit, ce qu'on découvre, et de quoi rentrer. Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { KEEPERS } from './keepers.js';
import { LATER } from './bits.js';
import { ICONS } from './icons.js';
import { portrait } from './portraits.js';
import { typo } from './text.js';

export const FOLK_SCREENS = {
  // `folk` : la promenade (folk.js), avec les endroits déjà vus.
  walk(sea, folk, hour) {
    this.show('cache-jeu balade', `<header>${folk.places.length ? `<p class="vus" role="img">${folk.places.map((_, i) => `<i class="${folk.known.has(i) ? 'vu' : ''}"></i>`).join('')}</p>` : ''}<button class="fin" data-do="promenade-heure">${LATER[hour]}</button><button class="fin" data-do="promenade-fin" data-retour>Rentrer</button></header>
      <div class="lieu" aria-live="polite"></div><p class="course" role="status"></p><div class="parole" aria-live="polite" hidden></div><button class="rond objectif" data-do="groupe" aria-label="Une photo tous ensemble">${ICONS.appareil}</button><i class="manche" hidden><b></b></i>`);
    this.countSights();
  },
  walkHour(hour) {
    this.screen.querySelector('[data-do="promenade-heure"]').textContent = LATER[hour];
  },
  countSights() {
    const box = this.screen.querySelector('.vus');
    box?.setAttribute('aria-label', `${box.querySelectorAll('.vu').length} sur ${box.children.length} constructions vues`);
  },
  // Une construction qu'on découvre. `all` : c'était la dernière.
  sight(place, i, all) {
    const box = this.screen.querySelector('.lieu');
    if (!box) return;
    box.classList.toggle('vu', !!place);
    if (!place) return;
    box.innerHTML = typo(`<b>${place.name}</b><span>${place.text}${all ? ' <em>Tu as fait le tour de l’île.</em>' : ''}</span>`);
    this.screen.querySelectorAll('.vus i')[i]?.classList.add('vu');
    this.countSights();
  },
  // Ce qu'on cherche ou qu'on rapporte : { id, thing, asked, held }, ou rien.
  errand(it) {
    const box = this.screen.querySelector('.course');
    if (!box) return;
    box.classList.toggle('vu', !!it);
    if (!it) return;
    const { name } = KEEPERS[it.id];
    box.innerHTML = typo(it.asked ? `${portrait(it.id)}<span>${it.held ? `À rendre à ${name}` : `${name} cherche`}<b>${it.thing.his}</b></span>` : `<span>À qui est-ce ?<b>${it.thing.name}</b></span>`);
  },
  errandDone(n, all) {
    const box = this.screen.querySelector('.course');
    box.classList.add('vu');
    box.innerHTML = typo(`<span>${n < all ? `${n} sur ${all} ici` : 'Plus rien ne manque ici'}<b>Rendu !</b></span>`);
  },
  // Une bulle au-dessus de qui parle.
  speak(id, text) {
    const box = this.screen.querySelector('.parole');
    if (!box) return;
    box.hidden = !id;
    if (!id) return;
    box.innerHTML = typo(`${portrait(id)}<p><b>${KEEPERS[id].name}</b>${text}</p>`);
    this.bubble = { box, w: box.offsetWidth / 2, h: box.offsetHeight };
  },
  // `ahead` : on le voit. Sinon la bulle reste en bas, au milieu.
  speakAt({ x, y }, ahead) {
    if (!this.bubble?.box.isConnected) return;
    const { box, w, h } = this.bubble;
    const [wide, tall] = [innerWidth, innerHeight];
    const at = ahead ? Math.max(w + 10, Math.min(wide - w - 10, x)) : wide / 2;
    const low = ahead ? Math.max(h + 74, Math.min(tall - 26, y)) : tall - 40;
    box.style.transform = `translate(${Math.round(at - w)}px, ${Math.round(low - h)}px)`;
    box.style.setProperty('--pointe', `${Math.round(Math.max(-w + 26, Math.min(w - 26, x - at)))}px`);
    box.classList.toggle('muette', !ahead || Math.abs(low - y) > 30);
  },
};
