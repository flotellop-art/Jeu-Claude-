// Les médaillons des rencontres : de petites scènes rondes, dessinées à la main en SVG (160 × 160).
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

  soupe: scene({ sky: '#3a2f4a', glow: '#54415f', sea: '#2b5a68', front: '#1b4050', moon: [128, 30] }, `
    ${shape('M12 108h42q-4 18 -12 18H24q-8 0 -12 -18z', '#4f9c95')}${shape('M106 108h42q-4 18 -12 18h-18q-8 0 -12 -18z', RED)}
    ${head(30, 88, GOLD)}${shape('M20 108V104q10 -10 20 0V108z', '#e9dcc0', 2.6)}${head(130, 88, '#7d8fc4', '')}${shape('M120 108V104q10 -10 20 0V108z', '#3d6f73', 2.6)}
    ${shape('M44 110h72q-6 22 -18 22H62q-12 0 -18 -22z', WOOD)}
    ${shape('M56 92h48q2 22 -8 24H64q-10 -2 -8 -24z', '#3b4852')}${shape('M52 88h56v6H52z', '#566773')}<path d="M60 89h40q-4 -5 -20 -5t-20 5z" fill="#f2a94a"/>
    ${ink('M62 76q-5 -8 0 -15t0 -15M80 74q-5 -9 0 -17t0 -17M98 76q-5 -8 0 -15t0 -15', 4, '#fff3d988')}
    ${ink('M92 90L112 58', 4, '#c9d6da')}${disc(113, 56, 5, '#c9d6da', 2.4)}`),

  petitphare: scene({ sky: '#1a4457', glow: '#285f70', moon: [34, 34] }, `
    ${shape('M40 118q4 -14 20 -16h40q16 2 22 16z', '#7f7787')}${ink('M58 108l8 6M96 106l6 6', 2, '#5f5868')}
    <path d="M84 52L176 23V85z" fill="#ffe9a855"/>
    ${shape('M66 104l5 -42h22l5 42z', CREAM)}<path d="M70 71l-1.200 10h26.400l-1.200 -10zM67.600 91l-1.200 10h31.200l-1.200 -10z" fill="${RED}"/>${ink('M66 104l5 -42h22l5 42z', 3)}
    ${shape('M66 62h32v-5H66z', '#46545f')}${shape('M73 57V46h18v11z', '#ffe08a')}${shape('M70 46q12 -16 24 0z', RED)}${ink('M82 38v-7', 3)}
    ${shape('M77 92q5 -8 10 0v12H77z', '#3f6f7a', 2.4)}${disc(82, 77, 5, '#ffd58a', 2.4)}${disc(82, 78, 2.400, SKIN)}${ink('M86 74l8 -7', 1.8, CREAM)}${shape('M92 62l9 -2 -2 8z', '#ffffff', 1.8)}
    ${shape('M112 112q8 8 18 0l-3 -3h-12z', WOOD, 2.4)}${ink('M121 109V97', 2)}${shape('M122 97l8 9h-8z', CREAM, 2)}
    ${shape('M22 114q8 8 18 0l-3 -3H25z', WOOD, 2.4)}${ink('M31 111V99', 2)}${shape('M32 99l8 9h-8z', GOLD, 2)}`),

  glacon: scene({ sky: '#21506e', glow: '#316a87', sea: '#2c7690', front: '#1c5268', moon: [30, 32] }, `
    ${shape('M42 118L36 62L56 38L104 34L126 56L122 118z', '#a9dcec')}<path d="M42 118L36 62L56 38L62 60L58 118z" fill="#d6f2f8"/><path d="M104 34L126 56L122 118H108L102 56z" fill="#7fbdd4"/>
    <g opacity=".95">${shape('M62 118V98q18 -18 38 0v20z', '#7a3f6a', 2.6)}${shape('M74 92l7 8 7 -8v18H74z', CREAM, 2)}
    ${disc(81, 76, 13, SKIN, 2.6)}${shape('M66 80q-6 -2 -4 -8q-4 -6 2 -9q0 -8 8 -8q8 -6 16 -1q9 -1 10 8q6 3 2 9q2 7 -4 9q-1 -14 -8 -14q-8 4 -14 0q-7 2 -8 14z', '#f4efe4', 2.4)}
    ${disc(76, 77, 2.600, '#fff', 1.6)}${disc(87, 77, 2.600, '#fff', 1.6)}${disc(76, 77, 1, INK)}${disc(87, 77, 1, INK)}<ellipse cx="81.500" cy="85" rx="2.600" ry="3.400" fill="${INK}"/></g>
    ${ink('M42 118L36 62L56 38L104 34L126 56L122 118', 3)}${ink('M50 60l-3 26M112 60l3 22', 3.4, '#ffffffcc')}${ink('M56 38l6 22 40 -4 2 -22', 1.8, '#ffffff88')}`),

  vent: scene({ sky: '#274a4a', glow: '#3a6562', sea: '#2a6a6a', front: '#184a4e', moon: [124, 32] }, `
    ${shape('M18 108h124q-6 24 -26 24H44q-20 0 -26 -24z', WOOD)}${ink('M24 118h112', 2)}
    ${shape('M56 108V86q0 -15 16 -15t16 15v22z', '#7d5a9c')}${disc(72, 60, 12, SKIN, 3)}${shape('M58 54q14 -26 28 0z', '#e0a13c')}${ink('M56 54h32', 3.4)}${disc(68, 60, 1.6, INK)}${disc(77, 60, 1.6, INK)}${ink('M66 66q6 5 12 0', 2.4)}${shape('M64 65q8 -4 16 0q-1 3 -3 3q-5 -3 -10 0q-2 0 -3 -3z', '#8a5a34', 1.4)}
    ${ink('M86 86q10 -2 16 -10', 9, INK)}${ink('M86 86q10 -2 16 -10', 5, '#7d5a9c')}
    ${shape('M98 72h12v-9h-3v-6h-6v6h-3z', '#9fe0dc', 2.4)}${ink('M104 52q-2 -10 8 -12t8 8q-3 5 -8 2M110 58q14 2 22 -8t18 2', 3, '#dff6f2')}
    ${[[30, '#8fd0c4'], [42, '#c7a6e0'], [100, '#f2c06a'], [114, '#8fb6e0'], [128, '#f09a8a']].map(([x, c]) => `${shape(`M${x - 5} 108V94q0 -4 3 -5v-6h4v6q3 1 3 5v14z`, c, 2.2)}${ink(`M${x - 2} 102q3 -4 5 -1`, 1.4, '#ffffffaa')}`).join('')}`),

  reflet: scene({ sky: '#28406a', glow: '#3a5585', sea: '#5f82ba', front: '#4c6ea6', moon: [122, 30], level: 88 }, '', `
    <g opacity=".6" transform="translate(16 186) scale(1 -1)">${shape('M36 74h72q-6 16 -18 16H54q-12 0 -18 -16z', '#a99bd6')}${shape('M62 74V58q10 -12 20 0v16z', '#8f9ee0', 2.6)}${head(72, 44, '#8d6fc0', '')}${ink('M82 62q14 -4 17 -20', 7, INK)}${ink('M82 62q14 -4 17 -20', 3.600, '#8f9ee0')}${disc(99.500, 39, 4, SKIN, 2.200)}</g>
    ${shape('M36 74h72q-6 16 -18 16H54q-12 0 -18 -16z', WOOD)}${shape('M62 74V58q10 -12 20 0v16z', '#e0a13c', 2.6)}${head(72, 44, RED)}${ink('M63 62q-10 3 -13 11', 7, INK)}${ink('M63 62q-10 3 -13 11', 3.600, '#e0a13c')}
    ${ink('M20 93h34M64 95h52M124 92h18', 2.200, '#ffffff88')}`),

  reveil: scene({ sky: '#231f45', glow: '#332c60', sea: '#2d4a80', front: '#1f3668', moon: [30, 34], level: 108 }, `
    ${ink('M54 40l-10 -10M106 40l10 -10', 5)}${shape('M36 52a18 18 0 0 1 30 -18z', GOLD)}${shape('M124 52a18 18 0 0 0 -30 -18z', GOLD)}${ink('M80 36V26', 5)}${disc(80, 23, 5, RED, 2.6)}
    ${disc(80, 80, 43, GOLD, 3)}${disc(80, 80, 34, CREAM, 3)}${[0, 90, 180, 270].map((a) => `<path d="M80 50v7" transform="rotate(${a} 80 80)" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`).join('')}
    ${ink('M80 80V58', 5)}${ink('M80 80L77.500 54', 3, RED)}
    ${ink('M62 82q5 5 10 0M88 82q5 5 10 0', 3)}<ellipse cx="80" cy="97" rx="5" ry="6" fill="${INK}"/>${disc(80, 80, 3.4, INK)}
    ${ink('M118 62h9l-9 10h9', 3, CREAM)}${ink('M134 42h7l-7 8h7', 2.6, CREAM)}`),

  chameau: scene({ sky: '#6b4a5e', glow: '#8a5d66', sea: '#3d7f86', front: '#28626c', moon: [126, 32], stars: false }, `
    ${shape('M20 130q2 -34 22 -36q2 -26 16 -26q12 0 14 22q4 -22 17 -22q14 0 16 26q12 0 14 10q4 -8 3 -22l-3 -22q-1 -12 12 -13h12q9 1 9 8q0 7 -8 8l-9 2q2 26 -4 40q-5 25 -10 25z', '#d9a45c')}
    ${ink('M42 94q14 -7 30 -3M72 90q16 -5 33 4', 2.2, '#a8743a')}${shape('M58 68q-6 0 -8 8q8 3 16 0q-2 -8 -8 -8z', RED, 2.4)}${shape('M89 68q-6 0 -8 7q8 3 16 0q-2 -7 -8 -7z', RED, 2.4)}
    ${shape('M121 48q-7 -8 -1 -10q5 2 5 9z', '#d9a45c', 2.4)}${disc(134, 54, 2, INK)}${ink('M129 49l9 1', 2.4)}${ink('M143 62q-5 3 -10 1', 2.2)}${disc(146, 55, 1.2, INK)}
    ${ink('M118 78q6 4 12 1', 4.4, '#4f9c95')}${disc(124, 84, 3.600, GOLD, 2)}
    ${ink('M14 112q6 -6 12 0M8 120q6 -6 12 0', 2.6, '#ffffff88')}`),

  nuage: scene({ sky: '#2d5a72', glow: '#3f7089', moon: [30, 30] }, `
    ${tug(82, 1, '#ff8a70')}
    ${ink('M66 60l-4 10M78 62l-4 10M90 60l-4 10M102 62l-4 10M72 76l-3 7M96 76l-3 7', 3, '#a8e0f2')}
    ${shape('M54 56q-14 0 -13 -12q1 -10 13 -10q3 -15 19 -15q13 0 17 11q18 -4 21 11q12 1 11 9q-1 7 -12 6z', '#f1f6f8')}<path d="M52 53q24 -7 66 0q-2 2 -8 2H55z" fill="#b9d3df"/>
    ${disc(72, 40, 2.200, INK)}${disc(88, 40, 2.200, INK)}${ink('M76 48q4 -4 8 0', 2.4)}<path d="M69 43q-3 6 0 7q3 -1 0 -7z" fill="#7cc6ee"/>${disc(66, 46, 2.600, '#f7c2c0')}${disc(94, 46, 2.600, '#f7c2c0')}`),

  gomme: scene({ sky: '#245060', glow: '#34687a', moon: [34, 32] }, `
    ${shape('M16 106h66q-5 18 -17 18H32q-12 0 -16 -18z', WOOD)}
    ${shape('M36 106V88q0 -12 13 -12t13 12v18z', '#3d6f73')}${disc(49, 62, 11, SKIN, 3)}${shape('M36 60q2 -14 14 -14t13 12q-8 -5 -14 -4q-6 0 -13 6z', '#e9e2d2', 2.4)}${ink('M44 63a3.400 3.400 0 1 0 .1 0M55 63a3.400 3.400 0 1 0 .1 0M48 65h3', 1.8)}${ink('M46 71h6', 2)}`, `
    <path d="M170 -10V170H92q-7 -12 1 -22t-4 -20t6 -20t-3 -20q10 -7 6 -20t8 -20t0 -22t7 -36z" fill="${CREAM}"/>
    <path d="M118 -10V170M142 -10V170M114 34H170M112 66H170M112 98H170M104 130H170" stroke="#e3d2a8" stroke-width="1.4"/>
    ${ink('M126 52v28M112 66h28M126 46l-4 8h8z', 2, '#c08a4a')}${ink('M118 118q6 -6 12 0t12 0M124 126q6 -6 12 0', 2, '#d8b98a')}
    ${ink('M61 84q12 2 23 11', 8, INK)}${ink('M61 84q12 2 23 11', 4.400, '#3d6f73')}
    <g transform="rotate(28 90 99)">${shape('M81 94h9v10h-9z', '#6f9bd0', 2.2)}${shape('M90 94h9v10h-9z', '#f09a8a', 2.2)}</g>
    ${disc(100, 114, 2, '#f09a8a')}${disc(108, 120, 1.600, '#f09a8a')}${disc(98, 122, 1.400, '#f09a8a')}${disc(112, 111, 1.300, '#f09a8a')}`),

  malle: scene({ sky: '#38304f', glow: '#4d4268', sea: '#2f6470', front: '#1d4a56', moon: [126, 30] }, `
    <g transform="rotate(-6 80 96)">
    <path d="M44 74L38 58L120 50L116 74z" fill="#ffe08a"/>${shape('M34 60q0 -20 20 -21l48 -5q20 -1 22 18l-4 6L38 66z', '#8a5a34')}${ink('M50 63q-2 -14 5 -23M106 57q0 -14 -6 -22', 3.4, GOLD)}
    ${shape('M38 78h84v44H38z', WOOD)}${ink('M38 90h84', 2.4)}${shape('M52 78h8v44h-8zM100 78h8v44h-8z', GOLD, 2.4)}${shape('M73 84h14v14H73z', GOLD, 2.4)}${disc(80, 90, 2.200, INK)}${ink('M80 91v4', 2.4)}
    ${disc(68, 70, 4, INK)}${disc(94, 68, 4, INK)}${disc(69, 69, 1.4, '#fff')}${disc(95, 67, 1.4, '#fff')}</g>
    ${ink('M46 34v-14l11 -3v14', 2.8, CREAM)}${disc(43, 35, 3.600, CREAM)}${disc(54, 32, 3.600, CREAM)}${ink('M88 24V12', 2.8, CREAM)}${disc(85, 25, 3.400, CREAM)}${ink('M88 12q6 1 6 7', 2.4, CREAM)}`),
};
