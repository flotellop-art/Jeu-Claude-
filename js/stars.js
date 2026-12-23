// Les trois étoiles d'une épreuve, d'une chanson ou d'une mer dessinée.
const starSvg = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.4l-6.4 3.7 1.6-7.1L1.8 9.2 9 8.4z" fill="currentColor"/></svg>';
export const stars = (n) => `<span class="etoiles" role="img" aria-label="${n} sur 3 étoiles">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'eue' : ''}">${starSvg}</i>`).join('')}</span>`;
