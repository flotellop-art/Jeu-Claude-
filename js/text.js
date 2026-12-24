// Petites aides pour écrire en français : nombres, accords et espaces insécables.
export const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
export const many = (n, words) => (n < 2 ? words : words.replace(/(?= |$)/g, 's'));
// Espaces insécables, et mots composés qui ne se coupent pas en fin de ligne (« oriente-le »).
export const typo = (s) => s.replace(/ ([:;!?%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\p{L})-(?=\p{L})(?![^<>]*>)/gu, '$1-\u2060');
export const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const minutes = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const seconds = (t) => `${(Math.floor(t * 10) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1 })} s`;
export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
// « de » et un nom : du Bosco, d’Anaïs, de Léa. Un h reste aspiré, faute de savoir.
export const of = (name) => (/^le /i.test(name) ? `du ${name.slice(3)}` : /^les /i.test(name) ? `des ${name.slice(4)}` : /^[aeiouyàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`);
// Un point au bout, sauf si la phrase s'est déjà chargée de finir.
export const ended = (s) => (/[!?…]$/.test(s) ? s : `${s}.`);
