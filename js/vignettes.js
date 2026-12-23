// Les médaillons des rencontres : huit petites scènes rondes, dessinées à la main en SVG (160 × 160).
const INK = '#12303c';
const CREAM = '#fff3d9';
const RED = '#d8483a';
const GOLD = '#f2b84b';
const WOOD = '#b0713a';
const SKIN = '#f0bf95';

const ink = (d, w = 3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill, w = 3) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const disc = (x, y, r, fill, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const dots = (list) => list.map(([x, y]) => disc(x, y, 1.3, CREAM)).join('');
const wave = (y, fill, by = 0) => `<path d="M${-20 + by} ${y}${'q10 -7 20 0t20 0'.repeat(6)}V170H-20z" fill="${fill}"/>`;
const crest = (x, y) => ink(`M${x} ${y}q5 -4 10 0t10 0`, 2, '#ffffff66');

// Un ciel, une lune, la mer derrière, le sujet, puis la vague qui passe devant.
const scene = ({ sky = '#1d4a5c', glow = '#2a6273', sea = '#1b6470', front = '#124b58', moon = [118, 36], level = 104, stars = true }, subject, over = '') => `<svg viewBox="0 0 160 160" aria-hidden="true">
  <g><rect width="160" height="160" fill="${sky}"/>
  ${moon ? `${disc(...moon, 46, glow)}${disc(...moon, 28, '#ffffff12')}${disc(...moon, 13, '#ffe9b8')}` : ''}
  ${stars ? dots([[24, 44], [46, 24], [70, 40], [88, 16], [142, 70], [18, 74], [60, 62]]) : ''}
  ${wave(level, sea)}${subject}${wave(level + 24, front, -8)}${crest(20, level + 36)}${crest(92, level + 42)}${over}</g></svg>`;

const cap = (x, y, fill) => `${shape(`M${x - 8} ${y - 3}q8 -13 16 0z`, fill, 2.4)}`;
const head = (x, y, hat, mouth = 'o') => `${disc(x, y, 8, SKIN, 2.4)}${cap(x, y - 2, hat)}${disc(x - 2.6, y + 1, 1.1, INK)}${disc(x + 2.6, y + 1, 1.1, INK)}${mouth === 'o' ? disc(x, y + 4.500, 1.4, INK) : ink(`M${x - 2} ${y + 4.500}q2 1.500 4 0`, 1.5)}`;
const book = (x, y, turn, cover) => `<g transform="translate(${x} ${y}) rotate(${turn})">${shape('M0 5C-6 -3 -17 -4 -25 1v5C-17 2 -6 4 0 11C6 4 17 2 25 6V1C17 -4 6 -3 0 5z', cover, 2.6)}${shape('M0 4C-6 -5 -16 -7 -23 -3v3C-16 -3 -6 -1 0 7C6 -1 16 -3 23 0v-3C16 -7 6 -5 0 4z', CREAM, 2.2)}${ink('M0 4v3', 2)}</g>`;
const tug = (x, flip, hull) => `<g transform="translate(${x} 0) scale(${flip} 1)">${shape('M-30 96h50l12 -8q0 22 -14 30h-42z', hull)}${shape('M-20 96V78h22v18z', CREAM)}${shape('M-23 78h28v-5h-28z', RED)}${shape('M-14 73V60h9v13z', GOLD)}${shape('M-15 83h7v7h-7zM-3 83h3v7h-3z', '#8fd0d4', 2)}${ink('M14 92V74', 3)}${disc(14, 72, 3.500, '#ffe08a', 2)}</g>`;

export const VIGNETTES = {
  bouee: scene({}, `<g transform="rotate(-9 80 110)">
    ${shape('M56 114l9 -32h30l9 32z', RED)}${shape('M61 98h38l-3 -10H64z', CREAM, 0)}${ink('M56 114l9 -32h30l9 32', 3)}
    ${ink('M66 82l8 -32h12l8 32M70 66h20', 3.4)}${shape('M73 74q0 -16 7 -16t7 16z', GOLD)}${disc(80, 77, 3, INK)}
    ${disc(80, 45, 6, '#ffe08a', 3)}
    ${disc(74, 92, 2.4, INK)}${disc(86, 92, 2.4, INK)}<ellipse cx="80" cy="104" rx="7" ry="5" fill="${INK}"/><path d="M75 106q5 4 10 0" stroke="${RED}" stroke-width="2.4" fill="none"/></g>
    ${ink('M108 88q8 8 5 19M118 80q13 13 7 31M46 96q-6 9 -2 18M35 90q-10 14 -4 29', 3, '#ffe08a')}`),

  des: scene({ sky: '#33304f', glow: '#4a4569', sea: '#2c5668', front: '#1c3f50', moon: [36, 34] }, `
    ${shape('M22 104h116q-6 26 -24 26H46q-18 0 -24 -26z', WOOD)}${ink('M28 114h104', 2)}
    ${shape('M34 104V78q0 -14 14 -14t14 14v26z', '#3d6f73')}${disc(48, 54, 12, SKIN, 3)}${shape('M28 48h40l-7 -5q-2 -15 -13 -15t-13 15z', INK)}${ink('M35 44h26', 3, RED)}
    ${disc(44, 55, 1.6, INK)}${disc(53, 55, 1.6, INK)}${ink('M44 61q5 3 9 -1', 2)}
    ${ink('M60 82q10 6 18 2', 9, INK)}${ink('M60 82q10 6 18 2', 5, '#3d6f73')}
    ${shape('M74 92h48v6H74zM82 98v8M114 98v8', '#d99a5a')}
    <g transform="rotate(-14 90 82)">${shape('M82 74h16v16H82z', CREAM)}${disc(87, 79, 1.8, INK)}${disc(93, 85, 1.8, INK)}</g><g transform="rotate(16 109 80)">${shape('M101 72h16v16h-16z', CREAM)}${disc(105, 76, 1.7, RED)}${disc(113, 76, 1.7, RED)}${disc(109, 80, 1.7, RED)}${disc(105, 84, 1.7, RED)}${disc(113, 84, 1.7, RED)}</g>`),

  radeau: scene({ moon: [36, 32] }, `
    ${[[34, 90, RED], [54, 84, '#f2b84b'], [74, 90, '#5aa7a0'], [96, 84, RED], [114, 90, '#7d8fc4'], [131, 86, '#5aa7a0']].map(([x, y, c], i) => `${shape(`M${x - 9} 112V${y + 14}q9 -9 18 0V112z`, i % 2 ? '#e9dcc0' : '#3d6f73', 2.6)}${head(x, y, c, i % 3 ? 'o' : '')}`).join('')}
    ${shape('M60 100l6 -4v20l-6 -4zM102 100l-6 -4v20l6 -4z', RED)}${shape('M66 96l5 3 5 -3 5 3 5 -3 5 3 5 -3v20l-5 -3 -5 3 -5 -3 -5 3 -5 -3 -5 3z', CREAM, 2.4)}${ink('M71 99v14M76 96v20M81 99v14M86 96v20M91 99v14', 1.6)}
    ${shape('M14 114h132v8H14zM20 122h118v7H20z', WOOD)}${ink('M36 114v15M124 114v15', 4, '#e9c98f')}
    ${ink('M118 58q0 -14 0 -18l12 -3v17', 2.6, '#ffe08a')}${disc(114, 58, 4, '#ffe08a')}${disc(126, 54, 4, '#ffe08a')}`),

  livres: scene({ sky: '#27506a', glow: '#386a83', moon: [112, 34] }, `${book(48, 62, -16, RED)}${book(98, 74, 12, '#4f9c95')}${book(36, 104, 6, GOLD)}${book(80, 110, -7, '#7d8fc4')}${book(128, 108, 10, RED)}${ink('M62 38l4 -3M70 34l3 -4M118 92l4 -4', 2, '#ffffff77')}`, book(104, 138, -4, '#4f9c95')),

  baleineau: scene({ moon: [122, 32] }, `
    ${shape('M34 112C26 78 58 58 92 64c30 5 42 28 36 52z', '#5d8fb0')}${shape('M50 116c14 10 52 12 76 0l2 -8c-20 8 -56 10 -88 2z', '#e6eff0', 2.4)}
    ${shape('M36 102C22 98 14 86 16 74c8 0 14 4 18 10c0 -8 4 -14 12 -18c4 12 0 26 -6 34z', '#5d8fb0')}
    ${disc(104, 94, 7, CREAM, 2.6)}${disc(105.500, 95, 4, INK)}${disc(107, 93, 1.4, '#fff')}${ink('M96 82q7 -5 14 -2', 2.4)}${ink('M112 108q6 0 9 -5', 2.4)}
    <path d="M99 104q-5 8 0 10t0 -10z" fill="#bfe6ff"/>
    ${ink('M46 78L82 116M60 68L104 116M78 63L100 84M90 64L50 116M72 64L38 104M108 70L74 118M50 74q26 18 60 -2M40 92q20 14 50 12', 2, '#f0d9a8')}
    ${disc(46, 78, 4, GOLD, 2.4)}${disc(78, 63, 4, GOLD, 2.4)}${disc(60, 68, 4, GOLD, 2.4)}
    ${ink('M84 52q-2 -14 -12 -14M88 52q0 -16 12 -17M86 50V34', 3, '#cfeaf2')}`),

  midi: scene({ sky: '#10303f', sea: '#0f3a47', front: '#0c303c', moon: null }, `
    ${disc(80, 84, 58, '#7cc6d6')}${disc(80, 84, 50, '#a9dfe2')}${disc(80, 50, 12, '#ffd45e')}${ink('M80 32v-5M62 38l-4 -4M98 38l4 -4M57 52h-5M103 52h5', 3, '#ffd45e')}
    <path d="M25 104h110a58 58 0 0 1 -110 0z" fill="#3fa3a8"/>
    ${shape('M38 112q12 -20 42 -20t42 20q-10 7 -42 7t-42 -7z', '#f2cf86')}
    ${ink('M92 104L82 60', 4, INK)}${shape('M50 78Q56 52 80 52T116 68Q106 64 98 72Q88 66 78 73Q64 68 50 78z', RED)}${shape('M80 52Q66 58 64 71.500Q71 69 78 73Q80 60 80 52z', CREAM, 2)}${shape('M80 52Q98 56 98 72Q106 64 116 68', CREAM, 2)}
    ${shape('M54 108l18 -7 14 8 -18 6z', '#4f9c95', 2.4)}`),

  double: scene({ sky: '#2a3d5c', glow: '#3c5272', sea: '#21566a', front: '#16404f', moon: [80, 34] }, `${tug(40, 1, '#ff8a70')}<g opacity=".78">${tug(120, -1, '#a99bd6')}</g>${ink('M80 60v10M80 78v10M80 96v10', 2.4, '#ffffff66')}`),

  flamme: scene({ sky: '#152b48', glow: '#152b48', sea: '#173f63', front: '#102f4c', moon: null }, `
    ${disc(80, 76, 50, '#2a6ea822')}${disc(80, 78, 36, '#3f9be033')}
    <ellipse cx="80" cy="116" rx="34" ry="6" fill="#7fd4ff66"/>
    ${shape('M80 22c5 20 32 34 32 62a32 32 0 0 1 -64 0c0 -15 9 -19 13 -34c7 5 8 11 8 16c7 -10 11 -24 11 -44z', '#4fb0ee')}
    <path d="M82 58c3 12 18 18 18 34a20 18 0 0 1 -40 2c0 -9 6 -13 8 -20c4 3 5 7 5 10c5 -6 9 -14 9 -26z" fill="#c9f2ff"/>
    ${disc(72, 88, 3.400, INK)}${disc(88, 88, 3.400, INK)}${ink('M70 97q10 10 20 0', 3)}${ink('M66 80l7 3M94 80l-7 3', 2.6)}
    ${disc(38, 54, 3, '#7fd4ff')}${disc(124, 48, 2.4, '#7fd4ff')}${disc(118, 72, 3, '#7fd4ff')}${disc(44, 82, 2, '#7fd4ff')}`),
};
