// Les jours de fête : quand ils tombent, et ce que l'île en dit. Rien ici ne touche aux règles, sauf Noël,
// qui fait passer un traîneau. Les décors eux-mêmes sont dans `decor.js`.

// Dimanche de Pâques, par le calcul de Meeus : [mois, jour], à partir de 1.
export function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return [Math.floor(n / 31), (n % 31) + 1];
}

// `from`, `to` : [mois, jour] compris, le temps que dure le décor. `day` : le jour même, quand ce n'est pas le premier.
// `motto` : ce que dit l'accueil. `eve`, `onDay` : ce qu'il dit la veille, et le jour même.
// `icon` : de quoi le choisir dans l'atelier du peintre, sur 36 de côté.
const R = '#d6433a';
const Y = '#ffd15c';
const W = '#fff6e2';
const K = '#1b3a46';
export const FEASTS = [
  { id: 'nouvelan', name: 'Nouvel an', from: [12, 31], to: [1, 2], day: [1, 1], motto: 'Bonne année à tous les navires.', eve: 'Dernière nuit de l’année. On veille.', text: 'L’enseigne de l’année neuve, et des fusées jusqu’au matin.', bg: '#1d3f6e', icon: `<path d="M18 5v8M18 23v8M5 18h8M23 18h8M9 9l5 5M22 22l5 5M27 9l-5 5M14 22l-5 5" stroke="${Y}" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="18" r="2.500" fill="${W}"/>` },
  { id: 'rois', name: 'Galette des Rois', from: [1, 3], to: [1, 8], day: [1, 6], motto: 'Quelqu’un a eu la fève. C’est le phare.', text: 'Une couronne pour le phare. La fève était un tout petit navire.', bg: '#7a3557', icon: `<path d="M7 26V12l6 6 5-9 5 9 6-6v14z" fill="${Y}"/><path d="M7 23h22" stroke="${R}" stroke-width="2.500"/>` },
  { id: 'crepes', name: 'Chandeleur', from: [2, 1], to: [2, 3], day: [2, 2], motto: 'Encore une crêpe sur le toit.', text: 'La première est toujours ratée. Celle-là a fini sur la lanterne.', bg: '#3f7f8c', icon: `<ellipse cx="18" cy="20" rx="12" ry="8" fill="#8a5a2c"/><ellipse cx="18" cy="18" rx="12" ry="8" fill="#f0b95c"/><circle cx="14" cy="17" r="2" fill="#c98434"/><circle cx="21" cy="20" r="1.600" fill="#c98434"/><rect x="16.500" y="14" width="5" height="4" rx="1" fill="${W}"/>` },
  { id: 'coeurs', name: 'Saint-Valentin', from: [2, 13], to: [2, 15], day: [2, 14], motto: 'La mer bat un peu plus vite.', text: 'Un phare et un navire, ça se voit de loin. C’est même le principe.', bg: '#f7c9cf', icon: `<path d="M18 29C8 21 6 17 6 13.500A6.300 6.300 0 0 1 18 11a6.300 6.300 0 0 1 12 2.500C30 17 28 21 18 29z" fill="${R}"/>` },
  { id: 'poisson', name: 'Poisson d’avril', from: [4, 1], to: [4, 1], motto: 'Ne te retourne pas.', text: 'Tout le monde en a un dans le dos. Personne ne le dit.', bg: '#2f8f9a', icon: `<path d="M6 18c5-8 14-8 18-2l6-5v14l-6-5c-4 6-13 6-18-2z" fill="${W}"/><circle cx="11.500" cy="16.500" r="1.700" fill="${K}"/><path d="M16 13c2 3 2 7 0 10M20 14c1.500 2.500 1.500 5.500 0 8" stroke="${K}" stroke-width="1.600" fill="none"/>` },
  { id: 'paques', name: 'Pâques', motto: 'Les cloches sont rentrées par la mer.', text: 'Dix-huit œufs, cachés par quelqu’un de très mauvais à ce jeu.', bg: '#9ac46a', icon: `<path d="M18 5c6 0 10 9 10 15a10 10 0 0 1-20 0C8 14 12 5 18 5z" fill="#f59ab4"/><path d="M8.500 17l4 3 3.700-3 3.700 3 3.700-3 3.700 2.500M10 25h16" stroke="${W}" stroke-width="2.400" fill="none"/>` },
  { id: 'juillet', name: 'Quatorze Juillet', from: [7, 13], to: [7, 14], day: [7, 14], motto: 'Ce soir, on danse sur le quai.', text: 'Des fanions, une cocarde, et le bouquet final à chaque coin du ciel.', bg: W, icon: `<circle cx="18" cy="18" r="13" fill="${R}"/><circle cx="18" cy="18" r="8.700" fill="${W}"/><circle cx="18" cy="18" r="4.600" fill="#2f5fb0"/>` },
  { id: 'ete', name: 'Grandes vacances', from: [7, 15], to: [8, 31], motto: 'Le gardien est à la plage. C’est aussi ici.', text: 'Bouée, parasol et lunettes de soleil. Le service continue la nuit.', bg: '#ffe3a0', icon: `<path d="M5 18a13 12 0 0 1 26 0z" fill="${R}"/><path d="M12 18c0-7 3-11 6-12 3 1 6 5 6 12z" fill="${W}"/><path d="M18 6v25" stroke="#8a6242" stroke-width="2.400"/>` },
  { id: 'halloween', name: 'Halloween', from: [10, 24], to: [11, 2], day: [10, 31], motto: 'On a frappé. Il n’y avait personne, et il était trempé.', text: 'Les citrouilles viennent du potager. Les chauves-souris sont venues seules.', bg: '#3a2b57', icon: `<ellipse cx="18" cy="20" rx="13" ry="10.500" fill="#f08a2c"/><path d="M18 10c0-3 1-5 4-5" stroke="#5f8a45" stroke-width="3" fill="none"/><path d="M10 18l3-4 3 4zM20 18l3-4 3 4zM10 22h16l-3 4-3-2-2 2-3-2-2 2z" fill="#ffe08a"/>` },
  { id: 'noel', name: 'Noël', from: [12, 18], to: [12, 30], day: [12, 25], motto: '', eve: 'Veille de Noël. Laisse la lampe allumée.', onDay: 'Joyeux Noël. Tout le monde est rentré.', text: 'Un sapin, une guirlande, et un traîneau qui passe certaines nuits.', bg: '#24536b', icon: `<path d="M18 4l8 11h-4l6 8h-5l4 6H9l4-6H8l6-8h-4z" fill="#3f8a5c"/><circle cx="18" cy="13" r="1.800" fill="${Y}"/><circle cx="14" cy="20" r="1.800" fill="${R}"/><circle cx="22" cy="24" r="1.800" fill="${Y}"/>` },
];
const feastOf = (id) => FEASTS.find((f) => f.id === id) ?? null;

const DAY = 86400000;
// Premier et dernier jour d'une fête pour une année donnée, en jours pleins. Le Nouvel an enjambe l'année.
function span(feast, year) {
  if (feast.id === 'paques') {
    const [m, d] = easter(year);
    const sunday = Date.UTC(year, m - 1, d);
    return [sunday - 2 * DAY, sunday + DAY];
  }
  const [a, b] = [feast.from, feast.to];
  return [Date.UTC(year, a[0] - 1, a[1]), Date.UTC(b[0] < a[0] ? year + 1 : year, b[0] - 1, b[1])];
}
const dayOf = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

// La fête du jour, ou null.
export function feastOn(date = new Date()) {
  const day = dayOf(date);
  const year = date.getFullYear();
  return FEASTS.find((f) => [year - 1, year].some((y) => {
    const [from, to] = span(f, y);
    return day >= from && day <= to;
  })) ?? null;
}
// La prochaine : { feast, at }, `at` étant son premier jour.
export function nextFeast(date = new Date()) {
  const day = dayOf(date);
  const year = date.getFullYear();
  return FEASTS.flatMap((feast) => [year, year + 1].map((y) => ({ feast, at: span(feast, y)[0] })))
    .filter(({ at }) => at > day)
    .reduce((a, b) => (a.at < b.at ? a : b));
}

// Dans combien de jours tombe la fête, au plus près : 0 le jour même, moins si elle vient de passer.
export function daysTo(feast, date = new Date()) {
  const today = dayOf(date);
  return [-1, 0, 1].map((n) => {
    const year = date.getFullYear() + n;
    const [month, day] = feast.id === 'paques' ? easter(year) : feast.day ?? feast.from;
    return Math.round((Date.UTC(year, month - 1, day) - today) / DAY);
  }).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
}

// Ce que l'accueil en dit, ou ''.
export function mottoOn(date = new Date()) {
  const feast = feastOn(date);
  if (!feast) return '';
  return { 1: feast.eve, 0: feast.onDay }[daysTo(feast, date)] ?? feast.motto;
}

// Le décor de l'île : 'date' suit le calendrier, 'aucun' le range, sinon celui qu'on a choisi.
export const decorFor = (choice, date) => (choice === 'aucun' ? null : feastOf(choice) ?? feastOn(date));

const face = (bg, icon) => `center / cover url(data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" fill="${bg}"/>${icon}</svg>`)})`;
const months = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

// Ce que propose l'atelier du peintre : le calendrier, rien, puis chaque fête dans l'ordre de l'année.
export function decors(date = new Date()) {
  const now = feastOn(date);
  const { feast, at } = nextFeast(date);
  return [
    { id: 'date', name: 'Au fil des fêtes', text: now ? `Chaque fête met le sien. En ce moment : ${now.name}.` : `Chaque fête met le sien. La prochaine : ${feast.name}, le ${months(at)}.`, swatch: face('#fff3d9', `<rect x="7" y="9" width="22" height="20" rx="3" fill="#fff" stroke="${K}" stroke-width="2"/><path d="M7 15h22" stroke="${R}" stroke-width="5"/><path d="M13 6v5M23 6v5" stroke="${K}" stroke-width="2.500"/><path d="M12 22h3M17 22h3M22 22h3M12 26h3M17 26h3" stroke="${K}" stroke-width="2"/>`) },
    { id: 'aucun', name: 'Sans décor', text: 'Rien que la pierre, le vent et la lampe.', swatch: face('#33505c', `<path d="M10 26L26 10" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`) },
    ...FEASTS.map((f) => ({ ...f, swatch: face(f.bg, f.icon) })),
  ];
}
