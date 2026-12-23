// Portraits des gardiens, dessinés à facettes comme le reste du jeu. Repère : 100 × 100.
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const eye = (x, y, c = '#0c2a36', r = 1.9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line = (d, c, w = 1.8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Visage à deux pans : clair à gauche, côté lampe, ombré à droite.
const face = (light, dark, nose) => `
  ${p('M34 40L50 34V78L41 72L34 60Z', light)}
  ${p('M50 34L66 40V60L59 72L50 78Z', dark)}
  ${p('M44 72L56 72L57 84H43Z', dark)}
  ${p('M50 47L46.5 60L50 61.5Z', nose)}`;

const art = {
  rosalie: `
    ${p('M14 100L24 84L42 78L50 86L58 78L76 84L86 100Z', '#f2b632')}${p('M50 86L58 78L76 84L86 100H50Z', '#d1901f')}
    ${p('M28 44L22 66L30 76L36 62Z', '#c2512c')}${p('M72 44L78 66L70 76L64 62Z', '#8f351f')}
    ${face('#f6c9a4', '#dc9f7b', '#e8b08b')}
    ${p('M33 46L38 38L50 40V36L34 34Z', '#c2512c')}${p('M67 46L62 38L50 40V36L66 34Z', '#a43f23')}
    ${p('M18 42L32 34L36 16L50 11V38Z', '#ffcf55')}${p('M82 42L68 34L64 16L50 11V38Z', '#e3a12a')}
    ${p('M18 42L50 33L82 42L50 38.5Z', '#b97a17')}
    ${eye(42.5, 51)}${eye(57.5, 51)}${line('M39 46.5L45 46', '#8f351f')}${line('M55 46L61 46.5', '#7a2c19')}
    ${line('M44 67Q50 71 56 66', '#8d3b2c')}`,
  anselme: `
    ${p('M12 100L22 82L42 77L50 90V100Z', '#1f4c63')}${p('M88 100L78 82L58 77L50 90V100Z', '#15384b')}
    ${p('M43 80L50 92L57 80Z', '#fff3d9')}<circle cx="38" cy="93" r="2" fill="#ffd58a"/><circle cx="62" cy="93" r="2" fill="#e0ad55"/>
    ${face('#eec09b', '#cf946f', '#dea883')}
    ${p('M31 50L36 58L43 60L50 58V90L40 84L32 70Z', '#fbf6ea')}${p('M69 50L64 58L57 60L50 58V90L60 84L68 70Z', '#d6dcd9')}
    ${p('M42 62L50 59L58 62L54 66H46Z', '#ffffff')}
    ${p('M31 36L30 24L50 17V37Z', '#23546d')}${p('M69 36L70 24L50 17V37Z', '#173f54')}
    ${p('M29 36L50 33L71 36L74 43L50 39L26 43Z', '#0c2a36')}
    ${p('M50 22L54 27L50 32L46 27Z', '#ffd58a')}
    ${eye(42.5, 50)}${eye(57.5, 50)}${line('M38 46L45 45', '#fbf6ea', 2.6)}${line('M55 45L62 46', '#e6e9e4', 2.6)}`,
  nour: `
    ${p('M24 30L30 18L42 12L56 11L70 18L78 32L80 52L72 66L28 66L20 52Z', '#2c1a22')}${p('M56 11L70 18L78 32L80 52L72 66L60 60L62 30Z', '#1d1017')}
    ${p('M14 100L24 84L42 78L50 88V100Z', '#2f8a83')}${p('M86 100L76 84L58 78L50 88V100Z', '#1f6965')}
    ${p('M34 82L40 79V100H33Z', '#ffb562')}${p('M66 82L60 79V100H67Z', '#dc8b3c')}
    ${face('#b87a52', '#935a3a', '#a66b46')}
    ${p('M32 42L38 34L50 37V31L34 28Z', '#2c1a22')}${p('M68 42L62 34L50 37V31L66 28Z', '#1d1017')}
    ${p('M29 30L71 30V36L29 36Z', '#5a3a28')}
    <circle cx="41" cy="32" r="8" fill="#e0ad55"/><circle cx="41" cy="32" r="5.4" fill="#9fe6e0"/>${p('M38 30L42 27.5L41 33Z', '#e8fffb')}
    <circle cx="59" cy="32" r="8" fill="#b9823a"/><circle cx="59" cy="32" r="5.4" fill="#6fc3bf"/>${p('M56 30L60 27.5L59 33Z', '#c9fbf5')}
    ${eye(42.5, 52)}${eye(57.5, 52)}${line('M39 47.5L45 46.5', '#2c1a22')}${line('M55 46.5L61 47.5', '#1d1017')}
    ${line('M44 66Q50 72 57 65', '#5c2a22')}`,
  barnabe: `
    ${line('M86 100L72 12', '#8a5a34', 3.4)}${p('M71 2L77 15L72 12.5L67 16Z', '#dfe7ea')}
    ${p('M8 100L18 84L42 77L50 88V100Z', '#fff3d9')}${p('M92 100L82 84L58 77L50 88V100Z', '#ddcdb0')}
    ${p('M12 93L50 91V96L10 98Z', '#2a5f86')}${p('M88 93L50 91V96L90 98Z', '#1c4866')}
    ${face('#e8a982', '#c67f5b', '#d8936d')}
    ${p('M31 48L37 57L44 59L50 57V88L37 80L31 66Z', '#d9632c')}${p('M69 48L63 57L56 59L50 57V88L63 80L69 66Z', '#a8431c')}
    ${p('M42 62L50 58L58 62L54 66H46Z', '#ef7d3e')}
    ${p('M31 40L34 24L50 18V36Z', '#c93b3b')}${p('M69 40L66 24L50 18V36Z', '#962727')}${p('M68 36L80 34L76 41L84 46L70 42Z', '#7c1f1f')}
    ${eye(42.5, 50)}${line('M54.5 48L60.5 52M60.5 48L54.5 52', '#5b2614')}${line('M38 44.5L46 46.5', '#8f3514', 2.8)}${line('M54 46.5L62 44.5', '#7a2c10', 2.8)}`,
  yse: `
    ${p('M26 36L34 18L50 12L66 18L74 36L78 82L62 92H38L22 82Z', '#dfe3f5')}${p('M50 12L66 18L74 36L78 82L62 92H50Z', '#a9b0d6')}
    ${p('M14 100L26 82L42 78L50 90V100Z', '#3b3a78')}${p('M86 100L74 82L58 78L50 90V100Z', '#2a2859')}
    ${p('M27 90L28.4 93.4L32 94L29 96L30 99.6L27 97.6L24 99.6L25 96L22 94L25.6 93.4Z', '#ffd58a')}<circle cx="70" cy="91" r="1.4" fill="#ffd58a"/><circle cx="76" cy="96" r="1.1" fill="#ffd58a"/>
    ${face('#f3d7c4', '#d3aa9d', '#e4bfae')}
    ${p('M32 50L36 34L50 30V37L40 40Z', '#f1f3fc')}${p('M68 50L64 34L50 30V37L60 40Z', '#c1c7e6')}
    ${p('M50 16A7.5 7.5 0 1 0 57 26.5A6 6 0 1 1 50 16Z', '#ffd58a')}
    ${eye(42.5, 52, '#2a2859')}${eye(57.5, 52, '#2a2859')}${line('M38.5 47Q42 45 45.5 47', '#8088b8')}${line('M54.5 47Q58 45 61.5 47', '#6b73a5')}
    ${line('M45 67Q50 69 55 67', '#9a5a5c')}`,
  corbin: `
    ${p('M14 100L24 82L42 78L50 90V100Z', '#1d6f69')}${p('M86 100L76 82L58 78L50 90V100Z', '#124a4a')}
    ${p('M42 78L50 90L58 78L54 100H46Z', '#8ff5d8')}
    ${face('#a9ffe6', '#5fcfb7', '#7be3ca')}
    ${p('M34 58L41 64L50 62V92L45 82L40 86L38 74Z', '#2f9c8c')}${p('M66 58L59 64L50 62V92L55 82L60 86L62 74Z', '#1f7a70')}
    ${p('M12 40L24 22L50 10V36L30 38Z', '#174f55')}${p('M88 40L76 22L50 10V36L70 38Z', '#0d3439')}
    ${p('M12 40L30 38L50 36L70 38L88 40L50 30Z', '#5ff0cf')}
    ${p('M50 17L54 21.5L52.4 26H47.6L46 21.5Z', '#eafff8')}
    ${p('M37 48L46 50L44 56L38 55Z', '#0d3439')}${p('M63 48L54 50L56 56L62 55Z', '#0d3439')}${eye(42, 52.4, '#fff6b8', 1.7)}${eye(58, 52.4, '#fff6b8', 1.7)}
    ${line('M45 68L50 66L55 68', '#0d3439')}`,
};
const SKY = {
  rosalie: ['#2f8a94', '#175060'], anselme: ['#5b8fa8', '#2a5268'], nour: ['#e59a5b', '#96502f'],
  barnabe: ['#7aa7a0', '#365f62'], yse: ['#4b4a94', '#211f4b'], corbin: ['#1b5058', '#071f27'],
};

export function portrait(id, known = true) {
  const [a, b] = SKY[id];
  const body = known ? art[id] : `<g style="filter:brightness(0)" opacity=".55">${art[id]}</g>`;
  return `<svg class="portrait" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="r-${id}"><circle cx="50" cy="50" r="49"/></clipPath><g clip-path="url(#r-${id})">${p('M0 0H100V100H0Z', b)}${p('M0 0H70L30 100H0Z', a)}${body}</g></svg>`;
}
