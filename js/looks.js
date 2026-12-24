// Les couleurs de chaque mer, selon la météo.
export const PALETTES = {
  cap: {
    calme: { deep: '#0a2b38', mid: '#1a5662', lit: '#58bdb4', foam: '#eef6ea', ambient: '#2a4a54', moon: '#79a9b2', top: '#0d2238', horizon: '#34687a' },
    brume: { deep: '#21363e', mid: '#3d5a62', lit: '#7db0a4', foam: '#eef2ec', ambient: '#3c5058', moon: '#93aab0', top: '#2a3c46', horizon: '#6c858c' },
    orage: { deep: '#0f1b2e', mid: '#2b4460', lit: '#6fb0c6', foam: '#e8f0f6', ambient: '#2a3a50', moon: '#6f86a8', top: '#0a1120', horizon: '#3c4c68' },
    courant: { deep: '#07283f', mid: '#13587c', lit: '#4fb4d0', foam: '#e6f6fa', ambient: '#1f4560', moon: '#6fa6c8', top: '#081c34', horizon: '#2c6488' },
    rousse: { deep: '#2b1422', mid: '#642b38', lit: '#cf775f', foam: '#ffe6d4', ambient: '#553040', moon: '#e07f66', top: '#1d0d1e', horizon: '#8a3a40' },
    maree: { deep: '#12302b', mid: '#2c5f4e', lit: '#83b680', foam: '#f2f6e2', ambient: '#2f4c44', moon: '#8fb8a0', top: '#0f2628', horizon: '#4c7a68' },
    retour: { deep: '#142c58', mid: '#35649a', lit: '#a6d8d8', foam: '#ffffff', ambient: '#53699a', moon: '#cddcf6', top: '#141a48', horizon: '#7a6ea6' },
    pleine: { deep: '#16365a', mid: '#3a76a4', lit: '#86c8d0', foam: '#f4f8fb', ambient: '#456486', moon: '#b4d2e8', top: '#122a50', horizon: '#5c92b8' },
  },
  glace: {
    calme: { deep: '#0b2a48', mid: '#22608c', lit: '#93d8e6', foam: '#ffffff', ambient: '#35566f', moon: '#a5cfe4', top: '#0a1838', horizon: '#4a8cae' },
    blizzard: { deep: '#2a4256', mid: '#4a6c84', lit: '#a6cfd8', foam: '#ffffff', ambient: '#4a6274', moon: '#b0c6d2', top: '#2f4356', horizon: '#8aa6b6' },
    debacle: { deep: '#08364c', mid: '#1d7690', lit: '#8ee0dc', foam: '#ffffff', ambient: '#2c5a68', moon: '#9adbe0', top: '#0a2038', horizon: '#4aa0ae' },
    aurore: { deep: '#0a2c3e', mid: '#1d6668', lit: '#9ff0cf', foam: '#f2fff8', ambient: '#2e5f62', moon: '#7fe0b8', top: '#071630', horizon: '#2b7f74' },
    courant: { deep: '#07224a', mid: '#165494', lit: '#7cc4ee', foam: '#f4fbff', ambient: '#26486e', moon: '#8ab8e4', top: '#071838', horizon: '#3470a4' },
    redoux: { deep: '#1a3846', mid: '#47757e', lit: '#b6dccb', foam: '#fbfff6', ambient: '#47626a', moon: '#b4ccc8', top: '#24384a', horizon: '#9db7b0' },
    rousse: { deep: '#2a1a38', mid: '#5f3a62', lit: '#e09aa0', foam: '#fff0ee', ambient: '#54405e', moon: '#e6a0a8', top: '#1a102c', horizon: '#96546c' },
  },
  feu: {
    calme: { deep: '#171a42', mid: '#383e82', lit: '#52cfc0', foam: '#fff2dc', ambient: '#46386a', moon: '#c795bd', top: '#140f33', horizon: '#b4565a' },
    cendres: { deep: '#2a2630', mid: '#4c4552', lit: '#b8a890', foam: '#f2e6d8', ambient: '#4c4450', moon: '#a8959a', top: '#2b2430', horizon: '#80605c' },
    eruption: { deep: '#2a1024', mid: '#62233a', lit: '#ff9e62', foam: '#ffe4c8', ambient: '#5f3340', moon: '#ff8a5a', top: '#200a1a', horizon: '#d0502f' },
    mousson: { deep: '#101c34', mid: '#2b4a6a', lit: '#6fc4c0', foam: '#ecf6f4', ambient: '#33435a', moon: '#8098b8', top: '#0c1424', horizon: '#46587a' },
    alizes: { deep: '#08294e', mid: '#136296', lit: '#5fe0d4', foam: '#f2fffa', ambient: '#2c5072', moon: '#94c0d8', top: '#0c1c40', horizon: '#c07a68' },
    braise: { deep: '#331018', mid: '#702a2a', lit: '#ee8a5e', foam: '#ffe6d0', ambient: '#613236', moon: '#ff8f6a', top: '#240a14', horizon: '#ac3c30' },
    nacre: { deep: '#28285a', mid: '#665ca0', lit: '#c4e4e6', foam: '#ffffff', ambient: '#665a8c', moon: '#e0c8f0', top: '#1c1744', horizon: '#ae84ac' },
  },
  ys: {
    calme: { deep: '#06302f', mid: '#13675a', lit: '#8fe0a4', foam: '#f6ffe9', ambient: '#2c5a50', moon: '#a9cf9c', top: '#0b2530', horizon: '#6f9a70' },
    bruine: { deep: '#23413f', mid: '#45685f', lit: '#a3c9a0', foam: '#f3f8e8', ambient: '#456058', moon: '#a9bfae', top: '#2a4244', horizon: '#83a08c' },
    vives: { deep: '#04343c', mid: '#0f7a78', lit: '#7fe6c4', foam: '#f2fff4', ambient: '#215f60', moon: '#8fd8c4', top: '#06242f', horizon: '#3f9a8c' },
    etale: { deep: '#2c3a2c', mid: '#5f7a50', lit: '#d0dc94', foam: '#fbf8e0', ambient: '#50624a', moon: '#d0cf98', top: '#1f2f2a', horizon: '#a8a470' },
    courant: { deep: '#052a44', mid: '#116082', lit: '#74d0c4', foam: '#eefcf8', ambient: '#23506a', moon: '#8cc0c8', top: '#071f34', horizon: '#3c8090' },
    rousse: { deep: '#2a1a22', mid: '#63403c', lit: '#dca070', foam: '#ffecd6', ambient: '#54403e', moon: '#e29a78', top: '#1c1220', horizon: '#98604c' },
    luisante: { deep: '#083a40', mid: '#1f8a78', lit: '#b4f4c0', foam: '#fbfff0', ambient: '#357068', moon: '#b8f0cc', top: '#0a2c38', horizon: '#66b494' },
    glas: { deep: '#0e2024', mid: '#294b46', lit: '#8cc49a', foam: '#ecf6e8', ambient: '#2f4c46', moon: '#8fa88c', top: '#0a161c', horizon: '#48685a' },
  },
  bout: {
    calme: { deep: '#0d0b2e', mid: '#262159', lit: '#8fb6ea', foam: '#f3efff', ambient: '#3c3668', moon: '#a99be0', top: '#06051c', horizon: '#3a2f78' },
    voie: { deep: '#141040', mid: '#352c78', lit: '#a7c4f4', foam: '#ffffff', ambient: '#4a4280', moon: '#c4b4f4', top: '#0a0828', horizon: '#54409a' },
    filante: { deep: '#0b1236', mid: '#223064', lit: '#96c6ea', foam: '#fdf6e6', ambient: '#38406e', moon: '#a8b0e4', top: '#050a22', horizon: '#36488a' },
    eclipse: { deep: '#0a0818', mid: '#241a3c', lit: '#b0a4d8', foam: '#efe6f6', ambient: '#352c50', moon: '#8a76b0', top: '#040310', horizon: '#5a2c5c' },
    courant: { deep: '#081a40', mid: '#164478', lit: '#84cdea', foam: '#eefaff', ambient: '#2c4470', moon: '#90b4e8', top: '#040c26', horizon: '#285a98' },
    silence: { deep: '#141530', mid: '#30335a', lit: '#aebce0', foam: '#f2f2fc', ambient: '#454a70', moon: '#b0b4dc', top: '#0c0d22', horizon: '#56588a' },
    comete: { deep: '#061c30', mid: '#14485c', lit: '#86dcd8', foam: '#ecfffb', ambient: '#2a4e60', moon: '#88d0d4', top: '#030e1e', horizon: '#227080' },
  },
  ciel: {
    calme: { deep: '#1b2354', mid: '#6a78b4', lit: '#fbe6c4', foam: '#eef0ff', ambient: '#4c5688', moon: '#b8c4f0', top: '#0c1236', horizon: '#7f86c0' },
    coton: { deep: '#3a4266', mid: '#8a93b8', lit: '#f6ead4', foam: '#f6f6ff', ambient: '#626b90', moon: '#c4cae4', top: '#2f3758', horizon: '#a4aac8' },
    grandfroid: { deep: '#143058', mid: '#6a9cc4', lit: '#f2f4ea', foam: '#ffffff', ambient: '#47688c', moon: '#b4daf4', top: '#0a1c40', horizon: '#8cc0dc' },
    chauds: { deep: '#3a1f4c', mid: '#a06a90', lit: '#ffdcae', foam: '#fff0e4', ambient: '#6e4c74', moon: '#f0b8b4', top: '#1c1034', horizon: '#dc8c84' },
    altitude: { deep: '#0c2c60', mid: '#4a86c0', lit: '#f0f0d8', foam: '#f2faff', ambient: '#3a6090', moon: '#a4cdf4', top: '#071640', horizon: '#66a4d4' },
    rousse: { deep: '#3a1830', mid: '#9c5460', lit: '#ffcf9c', foam: '#ffe8dc', ambient: '#6c3f50', moon: '#f09a80', top: '#200c22', horizon: '#c46660' },
    claire: { deep: '#26347a', mid: '#94a8e0', lit: '#fff2d6', foam: '#ffffff', ambient: '#6474b0', moon: '#dce6ff', top: '#141f58', horizon: '#a8b4ea' },
    colere: { deep: '#141a38', mid: '#4c5884', lit: '#f2e2c4', foam: '#e6eafa', ambient: '#3f4a72', moon: '#8f9cc8', top: '#090d24', horizon: '#5a6494' },
  },
};

// La Mer de sable, à part : une nuit de braise froide, violette dans les creux, rose sur les crêtes.
PALETTES.sable = {
  calme: { deep: '#24183e', mid: '#775158', lit: '#ffc878', foam: '#ffe6c2', ambient: '#604a72', moon: '#d9bfe6', top: '#120f38', horizon: '#94566e' },
  simoun: { deep: '#3a2936', mid: '#785947', lit: '#f2c188', foam: '#ffe2bc', ambient: '#6e5458', moon: '#cfae9c', top: '#3a2a38', horizon: '#b07c60' },
  sirocco: { deep: '#321634', mid: '#824c42', lit: '#ffc070', foam: '#ffe4c4', ambient: '#6c4458', moon: '#f0b494', top: '#1c0f34', horizon: '#c86a50' },
  rosee: { deep: '#112441', mid: '#506369', lit: '#ffe0a0', foam: '#eefaf0', ambient: '#476478', moon: '#b8e0e0', top: '#0a1a38', horizon: '#6f9aa0' },
  fournaise: { deep: '#40162d', mid: '#904c38', lit: '#ffd07c', foam: '#ffe8c0', ambient: '#7c4448', moon: '#ffae84', top: '#2a0e2c', horizon: '#e8744a' },
  rousse: { deep: '#34111f', mid: '#79372e', lit: '#ffb466', foam: '#ffe0c8', ambient: '#6c3540', moon: '#f08e6c', top: '#220a1c', horizon: '#b44c3c' },
  sel: { deep: '#2d305d', mid: '#8a7f90', lit: '#fff0cc', foam: '#ffffff', ambient: '#746f9c', moon: '#eee8ff', top: '#181c50', horizon: '#a89ac8' },
  khamsin: { deep: '#26162d', mid: '#65413c', lit: '#ffc27c', foam: '#ffe4c4', ambient: '#5c404c', moon: '#c49a98', top: '#180d24', horizon: '#8c4a40' },
};

// La Mer miroir : laque noire, argent et violette. Presque pas de couleur, sauf celle qu'on y apporte.
PALETTES.miroir = {
  calme: { deep: '#0b0a1e', mid: '#2c2a52', lit: '#dcd2f0', foam: '#f4f6ff', ambient: '#4a4878', moon: '#b4b8e6', top: '#0a0920', horizon: '#54508c' },
  buee: { deep: '#272a40', mid: '#4c5270', lit: '#c4c6dc', foam: '#f4f6ff', ambient: '#565a78', moon: '#a8b0cc', top: '#2a2c44', horizon: '#80849f' },
  argent: { deep: '#141a30', mid: '#46557e', lit: '#e8f0ff', foam: '#ffffff', ambient: '#5c6c96', moon: '#d4e2fc', top: '#10162e', horizon: '#7488b4' },
  mince: { deep: '#062028', mid: '#1c5560', lit: '#c8f0ea', foam: '#f2fffc', ambient: '#38606c', moon: '#9adad8', top: '#04141e', horizon: '#3a808a' },
  lunes: { deep: '#10123a', mid: '#3a4490', lit: '#dfe2ff', foam: '#ffffff', ambient: '#545ca4', moon: '#ccd4ff', top: '#0c1038', horizon: '#6c70c4' },
  rousse: { deep: '#220a18', mid: '#5c2438', lit: '#f0b8a0', foam: '#ffeae0', ambient: '#5c3448', moon: '#ec8c80', top: '#180814', horizon: '#8e3c4c' },
  glisse: { deep: '#0a1430', mid: '#28467c', lit: '#cce0f6', foam: '#f4faff', ambient: '#40588a', moon: '#a4c0ec', top: '#080f28', horizon: '#4c6cac' },
  cristal: { deep: '#0c0a1c', mid: '#302850', lit: '#d8ccee', foam: '#f4f0ff', ambient: '#443c68', moon: '#9c94cc', top: '#08060f', horizon: '#4a4070' },
};

// La Mer mécanique : un coffre à jouets, la nuit. Bleu canard, laiton, et le rouge des boîtes de fer-blanc.
PALETTES.meca = {
  calme: { deep: '#0c2436', mid: '#1f5564', lit: '#7fcfb8', foam: '#fff4dc', ambient: '#4a5668', moon: '#c8b890', top: '#141a3e', horizon: '#8a6a5c' },
  tictac: { deep: '#122a4a', mid: '#2a5c86', lit: '#8fd0d8', foam: '#fff6e4', ambient: '#4c5c7c', moon: '#b8c4d8', top: '#121c46', horizon: '#6a6c94' },
  rouille: { deep: '#2c1a22', mid: '#6a3f34', lit: '#e8a870', foam: '#ffe8d0', ambient: '#64444a', moon: '#e8a078', top: '#1e1226', horizon: '#a85a40' },
  heure: { deep: '#0e1c4a', mid: '#2c4c96', lit: '#a4c8f4', foam: '#f6f8ff', ambient: '#48548c', moon: '#c4ccf4', top: '#0c1244', horizon: '#6458a4' },
  vapeur: { deep: '#2c3a44', mid: '#58707a', lit: '#b4d0c8', foam: '#fbf6ea', ambient: '#5c6870', moon: '#c0c4c0', top: '#343e4c', horizon: '#a09a94' },
  laiton: { deep: '#2e2a1e', mid: '#7a6438', lit: '#ffdc8c', foam: '#fff4d4', ambient: '#6c5c44', moon: '#f4d08c', top: '#221c30', horizon: '#c8904c' },
  emballe: { deep: '#0a3038', mid: '#167a74', lit: '#9cf0cc', foam: '#f6fff0', ambient: '#34686c', moon: '#a4e0cc', top: '#0a1e38', horizon: '#c0785c' },
  douze: { deep: '#150f34', mid: '#3a2c6e', lit: '#c8b0f0', foam: '#fdf0e0', ambient: '#4c4478', moon: '#b8a0e0', top: '#0c0824', horizon: '#7a4a74' },
};

export const MIST = { cap: [0.62, 0.72, 0.74], glace: [0.80, 0.88, 0.93], feu: [0.42, 0.36, 0.38], ys: [0.60, 0.70, 0.62], bout: [0.46, 0.43, 0.66], ciel: [0.78, 0.80, 0.93], sable: [0.80, 0.62, 0.48], miroir: [0.74, 0.76, 0.90], meca: [0.80, 0.76, 0.70] };

// Une grande nuit teinte les couleurs de la mer où elle tombe : [couleur, force].
const TINTS = { plancton: ['#03142c', 0.6], lampions: ['#3a1440', 0.42], souveraine: ['#101c50', 0.42], baleines: ['#0a3c5c', 0.4], encre: ['#03050a', 0.74], convoi: ['#2c4a78', 0.34], floraison: ['#352a80', 0.34], cerfs: ['#5a4aa0', 0.3], bal: ['#4a1f5c', 0.4], manege: ['#6a2450', 0.36], veillee: ['#2a1a5c', 0.44] };
const TINTED = ['deep', 'mid', 'ambient', 'moon', 'top', 'horizon'];
const mixHex = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

export function paletteFor(sea, weather) {
  const own = PALETTES[sea];
  const tint = TINTS[weather];
  if (tint) own[weather] ??= { ...own.calme, ...Object.fromEntries(TINTED.map((key) => [key, mixHex(own.calme[key], ...tint)])) };
  return own[weather] ?? own.calme;
}
