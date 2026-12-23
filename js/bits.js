// Petits morceaux d'écran que plusieurs pages partagent.
const starSvg = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.4l-6.4 3.7 1.6-7.1L1.8 9.2 9 8.4z" fill="currentColor"/></svg>';
export const undoSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L4 10l5 5M5 10h9a5.500 5.500 0 0 1 0 11h-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Les trois étoiles d'une épreuve, d'une chanson ou d'une mer dessinée.
export const stars = (n) => `<span class="etoiles" role="img" aria-label="${n} sur 3 étoiles">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'eue' : ''}">${starSvg}</i>`).join('')}</span>`;
// Un choix parmi quelques mots : `list` contient des paires [identifiant, mot].
export const chips = (name, list, now) => `<div class="puces">${list.map(([id, label]) => `<button data-do="${name}" data-arg="${id}" aria-pressed="${id === now}">${label}</button>`).join('')}</div>`;
