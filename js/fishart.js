// Les poissons de l'album, dessinés trait par trait à partir de leur `look` (voir fishbook.js). Ils regardent tous à droite.
import { fishOf } from './fishbook.js';

const K = '#0c2029';
const line = (d, c = K, w = 2.6, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${more}/>`;
const fill = (d, c, more = '') => `<path d="${d}" fill="${c}"${more}/>`;
const both = (d, c, w = 2.6) => `<path d="${d}" fill="${c}" stroke="${K}" stroke-width="${w}"/>`;
const dot = (x, y, r, c, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${more}/>`;
const ringed = (x, y, r, c, w = 2.2) => dot(x, y, r, c, ` stroke="${K}" stroke-width="${w}"`);
const grid = (list, f) => list.map(f).join('');

// Le corps d'un poisson ordinaire : le nez à droite, et `h` la moitié de sa hauteur.
const hull = (h, x = 94, root = 4) => `M106 41C${x} ${40 - h * 1.32} 58 ${40 - h * 1.28} 32 ${40 - root}L32 ${40 + root}C58 ${40 + h * 1.28} ${x} ${40 + h * 1.32} 106 41Z`;
const FORMS = {
  fuseau: { h: 14, body: hull(14), eye: [91, 36] },
  gros: { h: 20, body: hull(20, 101, 5), eye: [91, 33] },
  haut: { h: 26, body: hull(26, 98, 4), eye: [90, 32] },
  long: { h: 10, body: 'M110 33C104 22 90 22 78 32S54 50 40 40 20 26 7 33L8 38C20 33 28 44 40 51S66 58 82 45 106 46 110 33Z', eye: [97, 31], bare: true },
  plat: { h: 21, body: 'M106 41C100 24 82 18 64 18S34 28 30 40C34 52 46 62 64 62S100 58 106 41Z', eye: [92, 34] },
  raie: { h: 28, body: 'M106 40C96 32 82 12 64 8 58 20 48 32 38 38L4 39V41L38 42C48 48 58 60 64 72 82 68 96 48 106 40Z', eye: [90, 34], bare: true, flat: true },
  lune: { h: 29, body: 'M98 40A30 29 0 1 1 38 40 30 29 0 1 1 98 40Z', eye: [86, 34] },
  hippo: { h: 24, body: 'M92 22C92 12 80 6 70 9 60 12 58 22 62 29 52 36 50 48 58 56 64 62 60 70 52 68 46 66 48 58 54 60 44 54 38 66 46 73 56 80 70 72 69 58 78 48 76 36 74 31 82 32 86 30 88 28L104 29C107 27 107 24 104 23Z', eye: [79, 20], bare: true },
  etoile: { h: 28, body: 'M66 8C70 8 72 26 76 30S98 28 100 32 84 46 84 50 92 70 88 73 70 62 66 62 47 76 44 73 50 54 48 50 30 36 32 32 52 34 56 30 62 8 66 8Z', eye: [73, 40], bare: true, flat: true },
  papier: { h: 20, body: 'M106 40L82 20 46 32 12 18 24 40 12 62 46 48 82 60Z', eye: [90, 38], bare: true },
};

let clip = 0;
const star = (x, y, r) => `M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28} ${x + r} ${y} ${x + r * 0.28} ${y + r * 0.28} ${x} ${y + r} ${x - r * 0.28} ${y + r * 0.28} ${x - r} ${y} ${x - r * 0.28} ${y - r * 0.28}Z`;

// Ce que le poisson porte sur la peau : dessiné dans son contour.
const MARKS = {
  aucune: () => '',
  points: ({ a }) => grid([[78, 36], [69, 34], [60, 36], [51, 37], [73, 42], [64, 42], [55, 42]], ([x, y]) => dot(x, y, 1.9, a)),
  bandes: ({ a }) => line('M36 37C58 33 80 33 100 37M38 43C58 41 78 41 96 44', a, 2.6),
  raies: () => grid([80, 72, 64, 56, 48, 40], (x) => line(`M${x} 10C${x - 4} 24 ${x - 4} 34 ${x - 1} 42`, '#0c202988', 2.8)),
  larges: ({ a }) => grid([82, 62, 42], (x) => `${line(`M${x} 8C${x - 5} 28 ${x - 5} 52 ${x} 72`, K, 12)}${line(`M${x} 8C${x - 5} 28 ${x - 5} 52 ${x} 72`, a, 8)}`),
  notes: ({ a }) => grid([[52, 34], [68, 44], [78, 28]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="2.5" fill="${a}"/>${line(`M${x + 3} ${y}V${y - 11}L${x + 9} ${y - 8}`, a, 2)}`),
  cicatrice: ({ a }) => `${line('M80 24L86 38M80 32L87 29M82 37L88 34', a, 2)}${line('M66 30C60 36 60 46 66 52M54 32C49 38 49 44 54 50', a, 2)}`,
  echarpe: ({ a }) => `${line('M82 20C77 32 77 48 82 60', a, 8)}${line('M82 20C77 32 77 48 82 60', '#fff', 2, ' stroke-dasharray="3 5"')}`,
  aurore: ({ a }) => `${line('M34 34C48 22 58 42 72 30S92 24 104 32', a, 6, ' opacity=".55"')}${line('M36 44C50 34 60 52 76 40S94 36 104 42', '#c9a8ff', 4, ' opacity=".6"')}`,
  plaques: ({ a }) => grid([82, 72, 62, 52, 42], (x) => line(`M${x} 10C${x - 9} 26 ${x - 9} 54 ${x} 72`, `${K}77`, 2)) + line('M36 40H84', a, 2.4, ' stroke-dasharray="2 6"'),
  ecailles: ({ a }) => grid([26, 34, 42, 50, 58], (y, j) => grid([42, 52, 62, 72, 82], (x) => line(`M${x + (j % 2) * 5} ${y - 4}a5 4.500 0 0 0 0 8`, a, 1.8))),
  epines: ({ a }) => grid([[56, 30], [66, 36], [76, 28], [62, 46], [74, 46]], ([x, y]) => fill(star(x, y, 4), a)),
  panure: ({ a }) => grid([[46, 38], [52, 34], [58, 44], [64, 33], [70, 40], [76, 34], [80, 45], [66, 47], [54, 40], [85, 40]], ([x, y], i) => `<rect x="${x}" y="${y}" width="3" height="2.4" fill="${i % 2 ? a : '#fff2cc'}" transform="rotate(${i * 37} ${x} ${y})"/>`),
  feuilles: ({ d }) => grid([[84, 36], [70, 42], [56, 47], [40, 44], [24, 36]], ([x, y]) => dot(x, y, 2.4, d)),
  tigre: () => grid([82, 72, 62, 52, 42], (x) => fill(`M${x - 4} 10H${x + 4}L${x - 1} 40Z`, `${K}66`)),
  cocarde: () => `${dot(66, 40, 14, '#2f5fb0')}${dot(66, 40, 9.5, '#fff')}${dot(66, 40, 5, '#d6433a')}`,
  trainee: ({ a }) => line('M36 36C54 33 70 33 84 36M40 42C56 40 66 41 78 43', a, 2.6, ' stroke-dasharray="10 6"'),
  crateres: ({ a }) => `${dot(58, 30, 6, a)}${dot(70, 52, 7, a)}${dot(48, 46, 4, a)}${dot(76, 24, 3, a)}`,
  etoiles: () => grid([[52, 32, 4], [66, 26, 3], [60, 46, 3.4], [74, 42, 2.6], [46, 44, 2.4]], ([x, y, r]) => fill(star(x, y, r), '#fff6c0')),
  hublots: () => grid([78, 69, 60, 51], (x) => ringed(x, 38, 3, '#ffe9a8', 1.6)),
  cahier: ({ a }) => `${grid([24, 30, 36, 42, 48, 54], (y) => line(`M10 ${y}H110`, a, 1.2))}${line('M78 16V64', '#e88a92', 1.4)}`,
  eclair: ({ a }) => fill('M84 31L62 33 68 38 42 40 62 46 58 41 82 39 74 36Z', a),
  pointille: () => '',
  croissants: ({ a }) => grid([[52, 34], [66, 26], [62, 48], [76, 40]], ([x, y]) => fill(`M${x} ${y - 5}a5 5 0 1 0 4 8 4 4 0 1 1-4-8Z`, a)),
  moitie: ({ a }) => `<rect x="28" y="0" width="40" height="80" fill="${a}" opacity=".75"/>`,
  jumeau: ({ a }) => line('M38 36C58 28 78 28 98 34', a, 3),
  arete: () => `${line('M40 40H82', '#fff', 2.6)}${grid([48, 56, 64, 72], (x) => line(`M${x - 4} 30L${x} 40 ${x - 4} 50`, '#fff', 2.2))}${dot(70, 47, 3.2, '#e8628f')}`,
  facettes: ({ a }) => line('M44 40L58 24 76 22 92 40 76 58 58 56ZM58 24L68 40 58 56M76 22L68 40 76 58M44 40H92', a, 1.8),
  rivets: ({ a }) => grid([[84, 34], [74, 31], [64, 30], [54, 32], [44, 36], [84, 46], [74, 49], [64, 50], [54, 48], [44, 44]], ([x, y]) => dot(x, y, 1.6, a)),
  dents: ({ a }) => `${dot(68, 40, 9, a, ` stroke="${K}" stroke-width="2"`)}${dot(68, 40, 3, K)}${line('M68 18A22 22 0 0 1 89 33M46 45A22 22 0 0 0 60 60', '#ffffff', 2.6)}`,
  spires: ({ a }) => grid([[92, 24], [82, 30], [72, 38], [62, 44], [52, 46], [42, 43], [32, 38], [22, 34]], ([x, y]) => line(`M${x - 3} ${y - 6}L${x + 4} ${y + 14}`, a, 3)),
};

const EYES = {
  rond: ([x, y]) => `${ringed(x, y, 4.6, '#fff', 2)}${dot(x + 1.2, y, 2.1, K)}`,
  amour: ([x, y]) => `${ringed(x, y, 6, '#fff', 2)}${dot(x + 1, y - 1, 3.4, K)}${dot(x + 2.2, y - 2.4, 1.3, '#fff')}${line(`M${x - 6} ${y - 8}q6-4 12 0`, K, 2)}`,
  vairon: ([x, y]) => `${ringed(x, y, 5, '#3f8fd0', 2)}${dot(x + 1, y, 2, K)}`,
};

// Ce qui dépasse du poisson. `under` : ce qui passe derrière lui.
const PLUS = {
  pipe: () => `${both('M103 45L112 49V44H118V53C118 57 109 57 109 52L101 48Z', '#7a4a2a', 2)}${line('M114 39C111 35 117 33 114 28', '#c9d6da', 2.4)}`,
  fumee: () => line('M108 36C113 32 107 29 112 25S108 18 112 13M103 30C107 27 102 24 106 20', '#c9d6da', 2.6),
  heaume: ({ a }) => `${both('M80 20C94 16 106 26 107 40 106 50 98 56 86 58 80 48 78 32 80 20Z', '#b9c6d2')}${line('M88 33H105M88 38H106', K, 2.6)}${line('M90 45h.1M95 46h.1M100 45h.1M92 50h.1M97 50h.1', K, 2.8)}${both('M84 19C78 8 64 6 58 10 66 10 68 16 72 22Z', a, 2.2)}`,
  flamme: () => `${both('M109 34C116 29 118 34 120 28 121 38 116 44 108 40Z', '#ff8a3c', 2)}${fill('M110 36C114 34 116 36 117 34 117 38 114 40 110 38Z', '#ffe27a')}`,
  moustaches: () => line('M103 44C108 50 114 48 117 54M100 47C102 56 108 56 109 64M103 38C110 36 114 38 118 34', K, 2),
  pansement: () => `<g transform="rotate(-8 101 43)"><rect x="92" y="40" width="18" height="7" rx="3" fill="#f3d9b8" stroke="${K}" stroke-width="2"/>${line('M99 43.500h4', '#c98a6a', 2)}</g>`,
  nez: () => `${ringed(106, 41, 5, '#e2392f', 2)}${dot(104.5, 39.5, 1.3, '#fff')}`,
  couronne: ({ a }) => `${both('M80 21L82 5 88 13 94 3 99 13 106 7 104 23C98 19 88 18 80 21Z', a, 2.2)}${dot(94, 14, 2, '#d6433a')}`,
  lanterne: ({ a }) => `${line('M76 18C80 2 100 0 108 12', K, 2.6)}${dot(109, 16, 9, a, ' opacity=".35"')}${ringed(109, 16, 4.6, a, 2)}`,
  ailes: ({ a }) => both('M78 34C70 12 48 4 34 6 46 14 52 26 60 37Z', a),
  monocle: () => `<circle cx="91" cy="33" r="8" fill="#ffffff44" stroke="#f2c94c" stroke-width="2.6"/>${line('M97 39C100 48 98 54 94 62', '#f2c94c', 1.8)}`,
  epee: ({ d }) => both('M104 37L120 39.500 104 43Z', d, 2),
  bosse: ({ c }) => both('M82 20C80 -5 50 -5 46 20Z', c),
  pedoncule: ({ a }) => `${line('M6 34C2 30 2 26 5 22', a, 3.4)}${both('M16 30C10 26 3 29 4 38 9 43 15 41 19 38Z', a, 2.2)}`,
  oreilles: ({ c, a }) => `${both('M84 30C80 14 70 8 62 8 64 20 70 28 78 33Z', c)}${fill('M80 27C77 18 72 14 67 13 69 20 73 25 78 29Z', a)}${both('M94 27C94 14 88 6 82 3 80 14 84 22 88 28Z', c)}`,
  turban: ({ a }) => `${both('M76 24C74 8 98 4 104 18 105 24 100 27 90 26S80 28 76 24Z', '#f4ecd8')}${line('M78 20C84 14 96 12 103 18M80 25C88 18 98 18 103 22', `${K}88`, 1.8)}${both('M92 12L95 4 99 11 95 16Z', a, 1.8)}`,
  meche: ({ a }) => both('M94 28C92 14 78 14 72 18 80 18 84 24 86 30Z', a, 2.2),
  cle: ({ a }) => `${line('M70 27V14', a, 4)}<circle cx="70" cy="9" r="5" fill="none" stroke="${a}" stroke-width="4"/>`,
  marteau: ({ d }) => `${both('M94 12H111V68H94C99 56 99 24 94 12Z', d)}${ringed(105, 20, 4, '#fff', 1.8)}${dot(106, 20, 1.8, K)}${ringed(105, 60, 4, '#fff', 1.8)}${dot(106, 60, 1.8, K)}${line('M114 40H123M122 35V45', '#c9d6da', 2.8)}`,
  turbine: ({ a }) => `${ringed(66, 40, 11, '#4a5560')}${grid([0, 60, 120], (r) => `<path d="M66 31V49" stroke="${a}" stroke-width="3.400" transform="rotate(${r} 66 40)"/>`)}${line('M14 32L4 30M12 40H0M14 48L4 50', '#ff9f4a', 3)}`,
};

const finned = ({ a, tail, plus }, h) => {
  const back = both(`M82 ${40 - h * 0.86}C74 ${26 - h} 60 ${27 - h} 48 ${40 - h * 0.8}Z`, a);
  const under = both(`M70 ${40 + h * 0.86}C64 ${51 + h} 56 ${51 + h} 52 ${40 + h * 0.8}Z`, a);
  return `${tail === 'voile' ? both('M36 40C24 30 14 14 2 14 10 24 10 30 6 40 10 50 10 56 2 66 14 66 24 50 36 40Z', a) : both('M36 40L12 21C18 33 18 47 12 59Z', a)}${plus === 'bosse' ? '' : back}${under}`;
};

function swimmer(look) {
  const { form, c, d, a, marks, plus } = look;
  const { h, body, eye, bare, flat } = FORMS[form];
  const id = `nageur${clip++}`;
  const dashed = marks === 'pointille' ? ' stroke-dasharray="5 4"' : '';
  const fins = bare ? '' : form === 'lune' ? `${both('M74 14L60 0 56 14Z', a)}${both('M74 66L60 80 56 66Z', a)}${both('M40 28C28 30 28 50 40 52Z', a)}` : finned(look, form === 'plat' ? 18 : h);
  const twin = marks === 'jumeau' ? `<g transform="translate(-7 9)" opacity=".55">${fins}${both(body, a)}</g>` : '';
  const spikes = marks === 'epines' ? both('M84 18L82 2 74 13 68-1 62 12 54 2 50 18Z', a, 2.2) : marks === 'feuilles' ? both('M84 25L92 8 78 12 76 28ZM56 47L50 66 62 60 66 50ZM40 38L36 18 28 24 30 34ZM80 46L88 62 94 52 90 45Z', c, 2.2) : marks === 'dents' ? both(`M${Array.from({ length: 16 }, (_, i) => [[0, 35], [0.55, 28]].map(([k, r]) => { const t = ((i + k) / 16) * Math.PI * 2; return `${(68 + Math.cos(t) * r).toFixed(1)} ${(40 + Math.sin(t) * r).toFixed(1)}`; }).join('L')).join('L')}Z`, '#8c98a2', 2.2) : '';
  const fin = flat || form === 'hippo' || form === 'papier' ? '' : form === 'long' ? both('M86 40C84 48 78 50 74 48 78 45 79 41 80 37Z', a, 2) : `<path d="M74 42C68 44 64 50 66 55 72 54 77 49 78 44Z" fill="${a}" stroke="${K}" stroke-width="2"/>`;
  const mouth = form === 'raie' || form === 'etoile' ? line(`M${eye[0] - 3} ${eye[1] + 12}q4 3 7-1`, K, 2.2) : form === 'hippo' || form === 'long' || form === 'papier' ? '' : line('M104 45C101 47 98 47 96 46', K, 2.2);
  const eyes = plus === 'marteau' ? '' : EYES[look.oeil ?? 'rond'](eye); // les siens sont au bout du marteau
  const second = form === 'plat' ? EYES.rond([80, 30]) : flat ? EYES.rond(form === 'raie' ? [90, 46] : [59, 40]) : '';
  const [behind, front] = plus === 'epee' || plus === 'bosse' || plus === 'ailes' ? [PLUS[plus](look), ''] : ['', plus ? PLUS[plus](look) : ''];
  return `<clipPath id="${id}"><path d="${body}"/></clipPath>${twin}${spikes}${marks === 'dents' ? '' : fins}${behind}<g clip-path="url(#${id})">${fill(body, c)}${flat ? '' : fill('M0 45C40 41 80 46 120 41V80H0Z', d)}${MARKS[marks](look)}</g><path d="${body}" fill="none" stroke="${K}" stroke-width="2.6"${dashed}/>${fin}${second}${eyes}${mouth}${front}`;
}

// Ce qui ne nage pas.
const THINGS = {
  botte: ({ c, a, flip }) => `<g${flip ? ' transform="matrix(-1 0 0 1 120 0)"' : ''}>${both('M42 10H70V44C82 46 94 50 94 60V66H42Z', c)}${both('M40 64H96V71H40Z', a)}${both('M39 8H73V17H39Z', a)}${line('M52 26H62M52 34H62', a, 2.4)}${line('M84 58L90 56', '#fff8', 2.4)}</g>`,
  casserole: ({ c, a }) => `${both('M70 32H112V40H70Z', a)}${both('M18 26H74V54C74 62 66 66 58 66H34C26 66 18 62 18 54Z', c)}${both('M14 22H78V31H14Z', '#b9c4cc')}${line('M28 40V54', '#fff9', 3)}`,
  cle: ({ c, a }) => `<circle cx="32" cy="40" r="17" fill="${c}" stroke="${K}" stroke-width="2.6"/><circle cx="32" cy="40" r="8" fill="#0f3a44" stroke="${K}" stroke-width="2.6"/>${both('M48 35H106V56H97V46H90V54H81V46H48Z', c)}${line('M52 39H100', a, 2.2)}`,
  boussole: ({ c, a }) => `${ringed(60, 42, 29, c, 2.6)}${ringed(60, 42, 21, '#f6ecd2')}${both('M55 6H65V14H55Z', c)}${both('M60 25L65 42H55Z', a, 1.8)}${both('M60 59L65 42H55Z', '#dfe6ea', 1.8)}${line('M42 42h3M75 42h3', K, 2)}`,
  parapluie: ({ c, a }) => `${line('M60 24V66C60 74 48 74 48 66', a, 4)}${both('M60 26C48 22 34 14 24 4 26 20 34 32 60 36 86 32 94 20 96 4 86 14 72 22 60 26Z', c)}${line('M42 30L38 14M60 36V26M78 30L82 14', K, 2)}`,
  arrosoir: ({ c, a }) => `${line('M36 30C22 24 20 50 38 54', a, 5)}${both('M34 26H72V66H34Z', c)}${both('M72 50L96 28 101 33 72 60Z', c)}${both('M92 22L108 36 103 41 88 27Z', a, 2.2)}${line('M42 26C42 12 64 12 64 26', a, 4)}`,
  peigne: ({ c, a }) => `${both('M20 24H100V40H20Z', c)}${grid([22, 30, 38, 46, 54, 78, 86, 94], (x) => both(`M${x} 40H${x + 5}V64H${x}Z`, c, 2))}${line('M28 31H92', a, 2.4)}`,
  reveil: ({ c, a }) => `${line('M40 66L34 74M80 66L86 74', K, 4)}${ringed(42, 16, 9, c)}${ringed(78, 16, 9, c)}${ringed(60, 42, 28, c, 2.6)}${ringed(60, 42, 20, a, 2)}${line('M60 42V29M60 42L69 47', K, 3)}${line('M96 24l8-5M99 34l9-1M24 24l-8-5M21 34l-9-1', '#f2c94c', 2.6)}`,
};

// `cls` : une classe, quand l'image a une place à elle.
export function fishSvg(id, cls = '') {
  const { look } = fishOf(id);
  return `<svg${cls && ` class="${cls}"`} viewBox="-2 -4 126 88" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${look.objet ? THINGS[look.objet](look) : swimmer(look)}</svg>`;
}
