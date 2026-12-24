// Les écrans de « À la barre » : la liste des traversées, l'en-tête en route et l'arrivée au port.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS, isOpen } from './seas.js';
import { BUOYS, CROSSINGS, CROSSING_IDS, ENOUGH, NEARLY, TOP_WAKES, starsOfHelm } from './helm.js';
import { lower, minutes, plural } from './text.js';
import { dayName } from './share.js';
import { routeOf, snagOf } from './dayroute.js';
import { partOf } from './haul.js';
import { chips, stars } from './bits.js';

const VERDICTS = [
  'La Bernique a bu la tasse. Ursule la remonte au treuil, et Gérard, le moteur, boude. On repart quand tu veux.',
  'Rentré, avec un peu d’eau dans les bottes.',
  'Belle manœuvre. Sur le quai, on a applaudi avec des moufles.',
  'Le chenal est rallumé d’un bout à l’autre. Rosalie a baissé la lampe pour te saluer.',
];
const TOGETHER = [
  'La Bernique a bu la tasse. Chacun dit que c’est l’autre. Ursule, elle, a tout vu et ne dira rien.',
  'Rentrés, et vous vous parlez encore. C’est l’essentiel.',
  'Belle manœuvre, à deux. Sur le quai, on a applaudi avec des moufles.',
  'Le chenal est rallumé d’un bout à l’autre. Rosalie cherche déjà qui lui prendra sa place.',
];
const wheelSvg = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle r="29" stroke-width="7"/><circle r="8" stroke-width="5"/>${[0, 45, 90, 135].map((a) => `<path d="M0-44V-9M0 9V44" stroke-width="5" transform="rotate(${a})"/>`).join('')}</g><circle cy="-29" r="5.500" fill="#d6433a"/></svg>`;

// À une personne ou à deux.
export const HANDS = { deux: 'Seul', quatre: 'À quatre mains' };

export const HELM_SCREENS = {
  // L'entrée, dans la page des épreuves.
  helmCard(book) {
    return `<section class="veillee">${ICONS.wheel}<div><h3>À la barre</h3><p>Cette fois, tu es sur le bateau, et la lumière ouvre la route. ${plural(starsOfHelm(book), 'étoile', 'étoiles')} sur ${TOP_WAKES}.</p></div><div class="deux"><button class="gros" data-do="traversees">Prendre la barre</button></div></section>`;
  },

  // La traversée du jour : sa mer, la pièce prêtée et le souci, puis ce qu'on y a fait.
  routeCard({ route: mine, seas }, day) {
    const { sea, snag, parts: [part] } = routeOf(day);
    const it = mine.day === day && mine.stars ? mine : null;
    return `<section class="veillee">${ICONS.compass}<div><h3>La traversée du jour</h3><p>${CROSSINGS[sea].name}${isOpen(sea, seas) ? '' : ', un avant-goût d’une mer encore fermée'}. À bord : ${lower(partOf[part].name)}. Souci : ${lower(snagOf[snag].name)}.${it ? ` Aujourd’hui : ${it.lit} bouées, ${minutes(it.time)}.` : ''}</p></div>${it ? stars(it.stars) : ''}<div class="deux"><button class="gros" data-do="traversee-jour">${it ? 'Faire mieux' : 'Prendre la route du jour'}</button></div></section>`;
  },

  crossings({ helm, pair, seas, haul, route, settings }, touch, day) {
    const both = settings.mains === 'quatre';
    const book = both ? pair : helm;
    const how = touch ? 'La barre se tient en bas de l’écran, ou à gauche s’il est couché. La lumière va où l’autre pose le doigt.' : 'La barre se tient aux flèches du clavier, la lumière à la souris. Avec une manette : un manche pour chacun.';
    const card = (id) => {
      const { name } = CROSSINGS[id];
      if (!isOpen(id, seas)) return `<li class="ferme"><b>${name}</b><small>S’ouvre avec ${SEAS[id].to ?? SEAS[id].name}</small></li>`;
      const it = book[id];
      return `<li><button data-do="barrer" data-arg="${id}"><b>${name}</b><small>${it?.time ? `${it.lit} bouées, ${minutes(it.time)}` : SEAS[id].name}</small>${stars(it?.stars ?? 0)}</button></li>`;
    };
    this.show('panneau', `<section class="carte"><header><h2>À la barre</h2><p>${both ? `L’un tient la barre, l’autre tient la lumière, sur le même écran. ${how}` : 'La Bernique rentre au port, de nuit, au ras de l’eau. Suis la lumière, et rallume les bouées en passant tout près.'} ${plural(starsOfHelm(book), 'étoile', 'étoiles')} sur ${TOP_WAKES}.</p></header>
      ${chips('mains', Object.entries(HANDS), both ? 'quatre' : 'deux')}
      ${both ? '' : `<div class="cote">${this.routeCard({ route, seas }, day)}${this.haulCard(haul, starsOfHelm(helm) > 0)}</div>`}
      <ul class="epreuves airs">${CROSSING_IDS.map(card).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
  },

  // En route : ce qui reste à faire, les bouées, et la barre qui tourne en bas de l'écran.
  helmHud({ helm }) {
    const left = Math.max(0, helm.path.length - helm.s);
    this.set('nuit-reste', helm.act === 'mer' ? `le port à ${Math.round(left / 10) * 10} m` : helm.act === 'quai' ? 'à quai' : '');
    this.set('score-val', helm.ride ? `${helm.team.length}/${helm.herd.length}` : `${helm.lit}`);
    this.set('serie', helm.ride ? `rennes, ${plural(helm.lit, 'cadeau', 'cadeaux')}` : helm.kit.nails ? `clous ${helm.nails}/${helm.kit.nails}` : `${helm.lit > 1 ? 'bouées' : 'bouée'} sur ${helm.all}`);
    const bar = document.getElementById('jauge');
    if (this.last.way === undefined) bar.hidden = false;
    const way = Math.round((100 * helm.s) / helm.path.length);
    if (this.last.way !== way) bar.firstChild.style.width = `${(this.last.way = way)}%`;
    const wheel = this.wheel ?? this.hangWheel();
    const turn = Math.round(helm.wheel * 110);
    if (this.last.wheel !== turn) wheel.style.rotate = `${(this.last.wheel = turn)}deg`;
  },
  hangWheel() {
    this.wheel = document.getElementById('barre');
    this.wheel.innerHTML = wheelSvg;
    return this.wheel;
  },

  // À quatre mains, au doigt : le trait qui partage l'écran entre la barre et la lumière.
  places(ms) {
    const el = document.getElementById('places');
    clearTimeout(this.placed);
    el.classList.toggle('vu', ms > 0);
    if (ms) this.placed = setTimeout(() => el.classList.remove('vu'), ms);
  },

  // `day` : c'était la traversée de ce jour.
  helmEnd({ sea, day, stars: n, lit, hits, time, old, better, next, all, near, feats, pair, send }) {
    const best = old?.time ? (better ? ` C’est ton record, ${minutes(old.time)} jusque-là.` : ` Ton record : ${minutes(old.time)}.`) : '';
    const goal = !n || n === 3 ? '' : n === 1 ? ` Deux étoiles avec ${ENOUGH} bouées.` : ` Trois étoiles avec ${NEARLY} bouées et un seul choc au plus.`;
    const again = `${day ? `data-do="traversee-jour" data-arg="${day}"` : `data-do="barrer" data-arg="${sea}"`}>${n ? 'Refaire cette traversée' : 'Repartir du large'}`;
    const on = n && next ? `data-do="barrer" data-arg="${next}">Suivante : ${CROSSINGS[next].name}` : '';
    const buttons = [...(n > 1 ? [on, again] : [again, on]), n && day && 'data-do="jour-copier">Copier mon résultat', send && `data-do="defi-envoyer" data-arg="${day ? `jour-${day}` : `barre-${sea}`}">Défier quelqu’un`, 'data-do="traversees">Toutes les traversées'].filter(Boolean);
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve">
      <header><h2>${!n ? 'Échouée' : day ? dayName(day) : CROSSINGS[sea].name}</h2>${pair ? '<p>À quatre mains</p>' : day ? `<p>La traversée du jour : ${lower(CROSSINGS[sea].name)}</p>` : ''}</header>
      <div class="gagnees n${n}">${stars(n)}</div>
      <div class="chiffres"><div><b>${lit}</b><span>${lit > 1 ? 'bouées' : 'bouée'} sur ${all}</span></div>${n ? `<div><b>${minutes(time)}</b><span>${hits ? plural(hits, 'choc', 'chocs') : 'sans un choc'}</span></div>` : `<div><b>${Math.round(near)} m</b><span>du port</span></div>`}</div>
      <header><p>${(pair ? TOGETHER : VERDICTS)[n]}</p>${best || goal ? `<p>${`${best}${goal}`.trim()}</p>` : ''}</header>
      ${this.feats(feats)}
      <div class="pile">${buttons.map((b, i) => `<button class="${i ? 'fin' : 'gros'}" ${b}</button>`).join('')}</div></section>`);
  },
};
