// Les douze images de l'almanach : le même phare, vu du même endroit, un mois après l'autre.
const K = '#1d2433';
const W = '#fbf6ea';
const R = '#d6433a';
const Y = '#f2b544';
const box = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d, color = K, w = 2.4, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const ink = (d, fill, w = 2.4) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const dot = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const at = (x, y, art, k = 1, turn = 0) => `<g transform="translate(${x} ${y}) scale(${k})${turn ? ` rotate(${turn})` : ''}">${art}</g>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
// Un hasard toujours le même, pour semer sans aligner.
const sow = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const sky = (top, low) => `<rect width="320" height="190" fill="${top}"/>${box('M0 74C60 60 110 84 170 72S280 62 320 76V190H0z', low)}`;
const sea = (color, foam, calm = false) => `${box('M0 132H320V190H0z', color)}${calm ? '' : times(11, (i) => line(`M${8 + sow(i, 1) * 290} ${142 + sow(i, 2) * 42}q6-5 12 0t12 0`, foam, 2, 'opacity=".7"'))}`;
const cloud = (x, y, k, color) => at(x, y, box('M-24 8c-8 0-10-12 0-13 1-10 15-13 20-5 7-6 18-1 17 7 9 0 10 11 1 11z', color), k);
// L'île et ses rochers, au pied du phare.
const isle = (grass, rock = '#6d6a76') => `${ink('M152 146c4-10 16-12 24-20 10-6 70-8 84 0 10 6 22 8 26 20l-10 8H162z', rock)}${box('M170 134c14-12 74-14 96-2-20 7-78 8-96 2z', grass)}`;
// Le phare. `cap` : le toit ; `a` et `b` : ses rayures ; `old` : celle du bas, si elle attend le pinceau ; `lit` : la lampe, s'il fait nuit.
function phare({ cap = R, a = W, b = R, old = b, lit = '' } = {}) {
  const wide = (y) => 11 + ((y + 74) / 74) * 7; // demi-largeur, du haut (-74) au pied (0)
  const band = (y, h) => `M${-wide(y)} ${y}H${wide(y)}L${wide(y + h)} ${y + h}H${-wide(y + h)}z`;
  return `${lit ? box('M0-86L-250-138V-42zM0-86L250-138V-42z', lit, 'opacity=".4"') : ''}${ink('M-11-74H11L18 0H-18z', a)}${[-74, -44, -14].map((y, i) => box(band(y, 14), i > 1 ? old : b)).join('')}${line('M-11-74H11L18 0H-18z')}
    ${ink('M-5 0v-9a5 5 0 0 1 10 0V0z', '#5a3b2c', 2)}${ink('M-3-56h6v8h-6zM-3-28h6v8h-6z', lit ? '#ffe08a' : '#9fc4d4', 1.8)}
    ${ink('M-8-96H8v18H-8z', lit ? '#fff0b8' : '#cfe6ea')}${line('M0-96v18', K, 1.6)}${ink('M-15-79h30v5h-30z', '#39455a', 2)}${ink('M-11-96C-9-106 9-106 11-96z', cap)}${line('M0-104v-7')}`;
}
const tower = (o) => at(218, 134, phare(o), 1.05);
const gull = (x, y, k = 1, color = W) => at(x, y, `<path d="M-11-4q6-6 11 2 5-8 11-2" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`, k);

const flake = (x, y, r) => dot(x.toFixed(1), y.toFixed(1), r, '#fff');
const leaf = (x, y, turn, color, k = 1) => at(x, y, `${ink('M0-8c6 2 7 10 0 16-7-6-6-14 0-16z', color, 1.6)}${line('M0-4V11', K, 1.4)}`, k, turn);
const boat = (color, sail) => `${ink('M-17 0h34l-6 11h-22z', color)}${ink('M-1-28V-3h-15z', W, 2)}${ink('M3-24V-3h12z', sail, 2)}`;

const MONTHS = {
  // Le bonhomme a la casquette du gardien, et l'air de vouloir la garder.
  janvier: () => `${sky('#8fb4cf', '#c4dbe6')}${cloud(60, 40, 1.2, '#e6f0f5')}${cloud(136, 26, 0.9, '#dbe9f0')}${sea('#a9cddd', '#fff', true)}${times(6, (i) => ink(`M${-6 + i * 54} ${150 + (i % 2) * 18}l30-7 20 6-8 9-32 2z`, '#eef7fa', 1.8))}${isle('#f5fafc', '#7f8a9c')}${tower({ cap: '#b8352f' })}${box('M206 32c6-5 18-5 24 0l-2 6-5-3-5 5-5-5-5 3z', '#fff')}
    ${at(110, 150, `${ink('M-32 14c4-12 60-12 66 0z', '#fff', 0)}${dot(0, 0, 17, '#fff', `stroke="${K}" stroke-width="2.4"`)}${dot(0, -24, 12, '#fff', `stroke="${K}" stroke-width="2.4"`)}${dot(-4, -26, 1.7, K)}${dot(4, -26, 1.7, K)}${box('M0-23l13 3-13 2z', '#f08a3c')}${ink('M-12-32h24l-3-8H-9z', '#23395d', 2)}${ink('M-14-31h20l-6 4h-14z', '#16253f', 2)}${line('M-16-4l-14-10M16-4l14-8')}${dot(0, -4, 1.8, K)}${dot(0, 4, 1.8, K)}${ink('M-10-14c6 4 14 4 20 0l1 5c-7 4-15 4-21 0zM8-11l5 14-6 1-3-13z', R, 2)}`)}
    ${times(34, (i) => flake(sow(i, 3) * 320, sow(i, 4) * 180, 1.4 + sow(i, 5) * 1.6))}`,

  // Une crêpe de trop haut.
  fevrier: () => `${sky('#f4c9a0', '#f9dfbc')}${dot(70, 74, 24, '#fff0c9')}${cloud(130, 38, 1, '#fbe9d2')}${sea('#4f8fa6', '#cfe8ee')}${isle('#8fae7c')}${tower({ cap: '#b8352f' })}${ink('M194 27c-4 8-2 15 2 14s2-6 6-6 3 10 8 10 4-9 9-9 4 8 9 7 3-9 7-8 8 0 7-8c-2-8-44-9-48 0z', '#eec274')}${dot(208, 30, 2.4, '#c98a3c')}${dot(224, 29, 3, '#c98a3c')}${dot(234, 32, 1.8, '#c98a3c')}
    ${at(196, 82, `${line('M0 0l-34 10', '#39455a', 5)}${ink('M-34 4c-10-2-26 4-26 9 4 6 20 5 28-1z', '#39455a')}${line('M4-3c-6-1-10 1-12 4', '#f2c6a0', 6)}`)}
    ${at(120, 62, `${ink('M-16 0c0-9 32-9 32 0s-32 9-32 0z', '#eec274')}${dot(-5, -1, 2.4, '#c98a3c')}${dot(6, 1, 2, '#c98a3c')}`, 1, -18)}${line('M126 80c4 5 5 9 4 14M110 76c0 6-2 11-5 14', '#b06a3a', 2, 'opacity=".6"')}
    ${at(58, 128, boat('#c8493f', Y), 0.9)}`,

  // Le linge a pris le large.
  mars: () => `${sky('#86b6cf', '#bcd9e2')}${cloud(66, 34, 1.5, '#fff')}${cloud(272, 24, 1, '#eef6f8')}${sea('#2f7f96', '#e4f4f4')}${times(5, (i) => line(`M${-6 + i * 66} ${138 + (i % 2) * 20}c10-12 22-12 26-2-6-3-10 0-10 4`, W, 2.6))}${isle('#7fae62')}${tower()}
    ${line('M210 62C170 74 120 66 60 88', '#6d5340', 2.4)}${ink('M56 88v52h7V86z', '#8a5f3c')}
    ${at(168, 70, `${ink('M-13 0H13l9 12-8 5-4-5 2 26-24-3 0-24-6 5-6-8z', W)}${line('M-9 14l19 1M-10 21l21 2M-10 28l21 2', '#2f5c94', 3)}`, 0.95, -16)}${at(126, 74, `${ink('M-10 0h20l5 28-9 1-5-16-7 15-9-3z', '#d6433a')}`, 0.95, -20)}${at(92, 80, `${ink('M-6 0H6l2 16c6 3 9 5 8 10l-16-3z', Y)}`, 0.9, -16)}
    ${at(28, 48, `${ink('M-12 0H12l8 10-7 5-3-4 2 22H-12l0-22-4 4-6-7z', '#6fb58c')}`, 0.85, 34)}${times(4, (i) => line(`M${10 + i * 78} ${56 + ((i * 37) % 52)}q18-6 34 0`, '#fff', 2.2, 'opacity=".8"'))}`,

  // Tout le monde l'a vu, sauf lui.
  avril: () => `${sky('#9cc3b8', '#cfe3cf')}${cloud(88, 32, 1.6, '#7d96a4')}${cloud(40, 42, 1.1, '#8fa6b2')}${times(16, (i) => line(`M${24 + (i % 8) * 14} ${52 + Math.floor(i / 8) * 22 + (i % 3) * 6}l-4 11`, '#4f7f98', 2.2))}${box('M320 40a150 150 0 0 0-150 92h12a138 138 0 0 1 138-80z', '#e8705a', 'opacity=".55"')}${box('M320 52a138 138 0 0 0-138 80h12a126 126 0 0 1 126-68z', '#f2d060', 'opacity=".55"')}${box('M320 64a126 126 0 0 0-126 68h12a114 114 0 0 1 114-56z', '#62b48c', 'opacity=".55"')}${sea('#3a8c8c', '#d5efe4')}${isle('#86bf5a')}${tower()}
    ${line('M222 62v8', '#8fa3ae', 2)}${at(222, 84, `${ink('M0-14c12 6 12 20 3 28l7 10H-10l7-10c-9-8-9-22 0-28z', '#fff')}${dot(0, -4, 2.2, K)}${line('M-5 5c3 3 7 3 10 0', K, 1.8)}`, 0.95, 8)}
    ${[[176, 128, '#e8705a'], [188, 134, '#f2d060'], [246, 134, '#f4a5b8'], [258, 129, '#f2d060'], [238, 130, '#fff']].map(([x, y, c]) => `${line(`M${x} ${y}v8`, '#3f7a3a', 2)}${dot(x, y, 3.6, c)}${dot(x, y, 1.3, Y)}`).join('')}
    ${at(72, 140, `${boat('#2f7f8c', '#f4a5b8')}`)}${gull(140, 92, 0.9)}${gull(118, 104, 0.7)}`,

  // En mai, repeins ce qu'il te plaît. Il a commencé par le haut.
  mai: () => `${sky('#8ccbe0', '#c9e8ea')}${dot(56, 40, 18, '#ffe9a0')}${cloud(126, 34, 1.1, '#fff')}${cloud(284, 46, 0.9, '#fff')}${sea('#2f97a6', '#dff5f2')}${isle('#79b85a')}${tower({ cap: '#3f9a7e', b: '#f2a0a8', old: '#c9a296' })}${line('M206 101v7M213 103v9M221 102v6M229 103v11', '#f2a0a8', 3)}
    ${line('M252 134L238 54M264 134L250 54', '#a8672f', 3)}${times(6, (i) => line(`M${241.5 + i * 2.2} ${66 + i * 12}l12 0`, '#a8672f', 2.6))}
    ${at(246, 62, `${ink('M-8 4h14v16H-8z', '#2f5c94')}${dot(-1, -4, 6.500, '#f2c6a0', `stroke="${K}" stroke-width="2"`)}${ink('M-9-6c2-8 14-8 16 0z', Y, 2)}${line('M-8 8l-12-6', '#2f5c94', 4.500)}${line('M-20 2l-6-3', K, 2)}${ink('M-30-5l5-2 2 6-5 2z', '#f2a0a8', 1.600)}${line('M-4 20l-1 9M3 20v9', '#39455a', 4)}`)}
    ${at(262, 78, `${ink('M-6 0H6l-1 11H-5z', '#cdd8de', 2)}${box('M-6 0H6l-1 4-3 0-1 5-2-5H-5z', '#f2a0a8')}${line('M-6 0c1-7 11-7 12 0', K, 1.600)}`)}
    ${at(178, 128, `${line('M0 10C-2 2 2-6 8-9M0 10C6 4 12 4 16 0', '#3f7a3a', 2.200)}${ink('M-2 11C-12 2-10-8-4-13c4 7 5 15 2 24z', '#5fa04a', 1.800)}${times(4, (i) => dot(3 + i * 3.600, -4 + i * 3.200, 2.600, '#fff', `stroke="${K}" stroke-width="1"`))}`)}${at(80, 136, boat('#e8705a', '#8ccbe0'))}${gull(170, 60, 0.9)}`,

  // La nuit la plus courte : feu sur la plage et lampions jusqu'à l'aube.
  juin: () => `${sky('#5b4a8c', '#e98a6a')}${box('M0 104C70 92 130 112 200 100s90 4 120 0v40H0z', '#f7bf7a')}${dot(60, 124, 26, '#fff0b0')}${sea('#4a5f96', '#f7cf9a')}${box('M40 134h42l-6 6H46zM44 146h34l-6 5H50zM50 158h22l-4 4H54z', '#ffe3a0', 'opacity=".85"')}${isle('#5f8a58', '#57506a')}${tower({ lit: '#ffe9a6' })}
    ${line('M206 48C160 74 128 78 96 70', K, 1.800)}${times(7, (i) => { const x = 194 - i * 14; const y = [54, 61, 67, 71, 74, 74.5, 73][i]; return `${dot(x, y + 5, 5, ['#ffd45e', '#ff8a6a', '#8fe0c8'][i % 3], `stroke="${K}" stroke-width="1.6"`)}`; })}
    ${at(118, 148, `${box('M-30 12c10-8 50-8 62 0z', '#e8cf9a')}${line('M-11 8L9-2M-9-3L11 8', '#6a452c', 5)}${ink('M0-32c4 10 14 14 12 26-2 8-22 8-24 0-1-7 5-8 5-15 4 2 6 5 6 5s2-8 1-16z', '#f07a35')}${box('M0-14c3 6 7 8 6 14-1 4-11 4-12 0 0-4 4-8 6-14z', '#ffe08a')}`)}
    ${times(5, (i) => dot(108 + sow(i, 7) * 26, 98 - i * 9, 1.500, '#ffd45e'))}${at(160, 104, `${line('M0 8V-6l10-3V5', W, 2.200)}${dot(-3, 8, 3, W)}${dot(7, 5, 3, W)}`)}${at(82, 92, `${line('M0 8V-7', W, 2.200)}${dot(-3, 8, 3, W)}`)}`,

  // Même les phares regardent en l'air.
  juillet: () => `${sky('#16264f', '#24407a')}${sea('#1b3a63', '#6fa0d0')}${isle('#3f6a4c', '#3f4560')}${tower({ lit: '#ffe9a6' })}
    ${[[70, 46, 34, '#ff7a6a', '#ffd45e'], [136, 30, 22, '#8fe0ff', '#fff'], [286, 40, 24, '#ffd45e', '#ff9a5a'], [108, 88, 16, '#b8f0a8', '#fff']].map(([x, y, r, a, b]) => at(x, y, `${times(12, (i) => { const t = (i / 12) * Math.PI * 2; const [c, s] = [Math.cos(t), Math.sin(t)]; return `${line(`M${(c * r * 0.35).toFixed(1)} ${(s * r * 0.35).toFixed(1)}L${(c * r).toFixed(1)} ${(s * r).toFixed(1)}`, i % 2 ? a : b, 2.600)}${dot((c * r * 1.22).toFixed(1), (s * r * 1.22).toFixed(1), 1.900, i % 2 ? b : a)}`; })}`)).join('')}
    ${line('M70 128C64 104 72 88 70 62M136 130c2-30-2-50 0-76', '#ffd98a', 1.600, 'stroke-dasharray="2 6" opacity=".8"')}${at(70, 142, `${ink('M-24 0h48l-7 12h-34z', '#2b2f3a')}${times(4, (i) => line(`M${-14 + i * 9} 0v-9`, R, 4))}`)}${times(4, (i) => box(`M${40 + i * 26} ${160 + (i % 2) * 9}h${16 - i}v3h-${16 - i}z`, ['#ff7a6a', '#8fe0ff', '#ffd45e', '#b8f0a8'][i], 'opacity=".7"'))}`,

  // Goéland content, glace par terre.
  aout: () => `${sky('#69c0de', '#aee3e6')}${dot(132, 38, 20, '#ffe58a')}${times(8, (i) => { const t = (i / 8) * Math.PI * 2; return line(`M${(132 + Math.cos(t) * 26).toFixed(1)} ${(38 + Math.sin(t) * 26).toFixed(1)}l${(Math.cos(t) * 8).toFixed(1)} ${(Math.sin(t) * 8).toFixed(1)}`, '#ffe58a', 3.400); })}${sea('#22a3b8', '#e2f8f4')}${isle('#8fbe5a')}${tower({ cap: '#2f6fa8', b: '#2f6fa8' })}${ink('M-8 196c2-30 40-40 92-38 40 2 70 14 80 38z', '#f0d59a')}
    ${line('M52 172L66 92', '#a8672f', 4)}${ink('M20 110C24 82 100 78 116 112c-8-6-14-6-20 1-8-8-18-9-26-2-8-7-18-8-26-1-6-6-14-6-24 0z', R)}${box('M44 110c2-12 10-22 22-24 0 6 2 16 4 24-8-7-18-8-26 0zM96 113c0-12-8-22-20-27 14 2 34 8 40 26-8-6-14-6-20 1z', W)}
    ${at(104, 164, `${ink('M-20 4h34l6 10h-34z', '#2f6fa8')}${line('M-12 4l6 10M0 4l6 10', W, 3)}`)}
    ${at(146, 122, `${ink('M-16 0c4-10 18-12 26-6l12 2-11 6c-6 8-22 8-27-2z', W)}${dot(8, -4, 1.800, K)}${ink('M12-4l12 1-10 4z', Y, 1.600)}${box('M-14-2c8-6 14-5 18 0-6 6-12 5-18 0z', '#b7c4cc')}${ink('M22 0l3 16 6-15z', '#d9a04a', 1.800)}${dot(27, -4, 5.500, '#f4a5b8', `stroke="${K}" stroke-width="1.8"`)}`)}`,

  // La rentrée : en rang par deux, les petits devant.
  septembre: () => `${sky('#a8cbd6', '#e4ddc4')}${cloud(50, 32, 1, '#fff')}${cloud(150, 24, 1.200, '#f7f3e8')}${times(7, (i) => gull(96 + Math.abs(i - 3) * 15 + (i > 3 ? 0 : 0), 58 + (i - 3) * 8, 0.550, K))}${sea('#3b7f92', '#dcecec')}${isle('#a3ae58')}${tower({ cap: '#7c2520' })}
    ${[['#d6433a', Y, 0.560], ['#2f6fa8', '#8fe0c8', 0.680], ['#3f9a7e', '#f4a5b8', 0.820]].map(([a, b, k], i) => at(150 - i * 54, 152 + i * 4, `${boat(a, b)}${ink('M-13 1h11v8h-11z', '#a8672f', 1.800)}${line('M-10 1v3M-5 1v3', '#e8cf9a', 2)}`, k * 1.350)).join('')}${line('M128 158h-14M72 162h-14', W, 2, 'stroke-dasharray="3 4"')}
    ${at(196, 122, `${ink('M-10 0h22v13h-22z', '#a8672f', 2)}${times(4, (i) => dot(-6 + i * 5, -2 - (i % 2) * 3, 3.800, i % 2 ? '#c8d050' : R, `stroke="${K}" stroke-width="1.4"`))}`)}${leaf(276, 60, 40, '#d99a3c', 0.900)}${leaf(296, 92, 100, '#c8653a', 0.800)}`,

  // Citrouille au sommet.
  octobre: () => `${sky('#3b3358', '#a85a4a')}${dot(66, 46, 25, '#ffd98a')}${dot(58, 40, 4, '#efc06a')}${dot(74, 54, 5.500, '#efc06a')}${cloud(96, 58, 1.200, '#5a4668')}${sea('#2e3a5c', '#8f7f9c')}${isle('#7a6a42', '#453d55')}${tower({ lit: '#ffb45a' })}
    ${at(218, 40, `${ink('M-22 0c0-20 44-20 44 0S14 17 0 17-22 14-22 0z', '#f08a2c')}${line('M-9-13c-6 8-6 20 0 28M9-13c6 8 6 20 0 28', '#b85a1c', 2)}${ink('M-2-14l-2-9 8-2-2 10z', '#5f8a3c', 2)}${box('M-12-4l8 1-5 6zM12-4l-8 1 5 6zM-11 7l5-2 3 3 3-3 3 3 3-3 5 2c-4 8-18 8-22 0z', '#ffe98a')}`)}
    ${[[128, 48, 1], [152, 78, 0.700], [108, 92, 0.600]].map(([x, y, k]) => at(x, y, box('M0 2C-3-4-6-4-8-9c-4 1-8 5-11 12 4-3 7-2 8 1 3-3 6-2 7 2L0 10l4-4c1-4 4-5 7-2 1-3 4-4 8-1C16-4 12-8 8-9 6-4 3-4 0 2z', K), k)).join('')}
    ${times(3, (i) => box(`M${-20 + i * 96} ${134 + i * 12}c30-9 70-9 104 0-34 8-74 8-104 0z`, '#d9c8d6', 'opacity=".32"'))}${at(70, 148, `${boat('#39455a', '#a85a4a')}`, 0.900, -6)}`,

  // Un phare prend froid par le haut.
  novembre: () => `${sky('#6f7f8c', '#a4adb0')}${cloud(60, 28, 1.900, '#55636f')}${cloud(150, 20, 1.500, '#5f6e7a')}${cloud(280, 24, 1.500, '#55636f')}${times(40, (i) => line(`M${(sow(i, 8) * 330).toFixed(0)} ${(36 + sow(i, 9) * 130).toFixed(0)}l-5 10`, '#dbe5ea', 1.500, 'opacity=".65"'))}${sea('#41606c', '#b9ccd0')}${isle('#7f7a4c', '#55525e')}${tower({ cap: '#8d2f2c', b: '#7c8a99' })}
    ${at(218, 134, `${ink('M-14-76c8 5 20 5 28 0l2 10c-10 6-22 6-32 0z', Y)}${ink('M8-70l9 32-11 4-7-32z', Y)}${line('M-9-73l-1 9M0-71v9M9-73l1 8M6-54l11-3M10-43l9-3', R, 2.600)}${line('M8-34l1 6M13-36l1 6M17-37l2 5', Y, 2.400)}`, 1.050)}
    ${at(96, 140, `${ink('M-19 0h38l-7 12h-24z', '#a8672f')}${ink('M-2-34c18 0 28 12 28 20-6-5-10-5-14 0-4-5-10-5-14 0-5-5-10-5-14 0-3-5-8-5-14 0 0-8 10-20 28-20z', R, 2.200)}${line('M-2-34V0', K, 2.400)}${dot(-7, -8, 5, '#f2c6a0', `stroke="${K}" stroke-width="1.8"`)}${ink('M-13-3h12V1h-12z', '#2f5c94', 1.800)}`)}
    ${leaf(176, 60, 30, '#c8653a')}${leaf(148, 104, 110, '#d99a3c', 0.900)}${leaf(276, 96, 200, '#b0483a', 0.900)}${at(182, 128, `${ink('M-9 0H9l-2 8H-7z', '#cdd8de', 1.800)}${line('M-4-4c-3-4 3-5 0-9M4-4c-3-4 3-5 0-9', W, 2)}`)}`,

  // Laisse la lampe allumée.
  decembre: () => `${sky('#122244', '#1f3a66')}${times(22, (i) => dot((sow(i, 11) * 320).toFixed(0), (sow(i, 12) * 84).toFixed(0), 1 + sow(i, 13), '#fff3c4'))}${dot(284, 34, 15, '#fbf6ea')}${dot(278, 30, 13, '#122244')}${sea('#1a3557', '#7fa6cc')}${isle('#eef6fa', '#4a5670')}${tower({ a: '#1f5a44', b: '#2b6e52', cap: '#8d2f2c', lit: '#ffe9a6' })}
    ${at(218, 134, `${line('M-12-70C-2-60 8-62 13-66M-14-50C-2-40 8-42 15-46M-15-32C-4-20 10-22 17-28M-17-12C-4-2 10-4 18-8', '#f7f3e8', 2)}${times(12, (i) => dot([-8, 1, 10, -10, 0, 11, -11, 2, 13, -12, 3, 14][i], [-66, -62, -64, -46, -42, -45, -27, -22, -26, -8, -4, -7][i], 2.800, ['#ffd45e', '#ff6a5a', '#8fe0ff'][i % 3]))}${ink('M0-124l3.500 8 9 1-7 6 2 9-7.500-5-7.500 5 2-9-7-6 9-1z', '#ffd45e', 2)}`, 1.050)}
    ${at(92, 52, `${line('M44-8L96-22', '#a8672f', 1.600)}${ink('M-20 4c-6-10 0-16 6-12 4 6 14 6 30 4 8-1 10-10 16-8 0 12-4 18-14 18h-26z', R)}${line('M-24 16h50c8 0 10-6 8-10', Y, 2.600)}${dot(2, -12, 5, '#f2c6a0', `stroke="${K}" stroke-width="1.6"`)}${ink('M-4-14c2-8 12-8 12-1 4 0 4 5 2 7-2-4-8-6-14-6z', R, 1.600)}${ink('M-14-6c-2-10 10-14 12-4z', '#a8672f', 1.800)}
      ${times(3, (i) => at(56 + i * 20, -10 - i * 6, `${ink('M-8 0c0-6 12-7 14-2l5-6 4 3-4 6-2 6h-14z', '#8a5a34', 1.600)}${line('M12-9l3-6M14-8l6-4', '#6a452c', 1.800)}${line('M-6 6l-4 6M4 6l4 6', '#8a5a34', 2.400)}${i === 2 ? dot(16, -4, 2.400, '#ff5a4a') : ''}`))}`)}
    ${times(26, (i) => flake(sow(i, 14) * 320, sow(i, 15) * 184, 1.200 + sow(i, 16) * 1.300))}`,
};

export const MONTH_IDS = Object.keys(MONTHS);
export const monthSvg = (id, name) => `<svg viewBox="0 0 320 190" role="img" aria-label="${name}">${MONTHS[id]().replace(/(\.\d*?[1-9])0+(?=\D)|\.0+(?=\D)/g, '$1')}</svg>`;
