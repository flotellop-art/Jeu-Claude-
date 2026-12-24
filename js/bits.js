// Petits morceaux d'écran que plusieurs pages partagent.
import { chevronSvg } from './icons.js';
import { plural } from './text.js';

const starSvg = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.4l-6.4 3.7 1.6-7.1L1.8 9.2 9 8.4z" fill="currentColor"/></svg>';
export const undoSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L4 10l5 5M5 10h9a5.500 5.500 0 0 1 0 11h-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// La lumière d'après, selon `world.hour`.
export const LATER = ['Voir à l’aube', 'Voir de jour', 'Voir de nuit'];

// Les trois étoiles d'une épreuve, d'une chanson ou d'une mer dessinée.
export const stars = (n) => `<span class="etoiles" role="img" aria-label="${n} sur 3 étoiles">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'eue' : ''}">${starSvg}</i>`).join('')}</span>`;
// Un choix parmi quelques mots : `list` contient des paires [identifiant, mot].
export const chips = (name, list, now) => `<div class="puces">${list.map(([id, label]) => `<button data-do="${name}" data-arg="${id}" aria-pressed="${id === now}">${label}</button>`).join('')}</div>`;
// Une grande carte qui mène à une autre page. `won` : ce qu'on y a déjà gagné.
export const door = (go, icon, name, text, won = '') => `<button class="veillee" data-do="${go}">${icon}<span><b>${name}</b>${text}${won && `<em>${won}</em>`}</span>${chevronSvg}</button>`;
// « 12 étoiles sur 72 », ou rien tant qu'il n'y en a pas.
export const starsOf = (n, top) => (n ? `${plural(n, 'étoile', 'étoiles')} sur ${top}` : '');
