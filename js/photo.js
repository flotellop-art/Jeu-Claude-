// Le mode photo : la nuit s'arrête, la caméra quitte le ciel, et l'on tire une image de la mer.
import { pieceOf } from './cabinet.js';
import { kindOf } from './surprises.js';

// Chaque teinte est une matrice de couleurs, la même pour l'aperçu et pour l'image : trois lignes de
// quatre nombres (rouge, vert, bleu, décalage).
export const TINTS = [
  { id: 'nature', name: 'Naturelle', m: null },
  { id: 'vieille', name: 'Vieille photo', m: [0.38, 0.57, 0.17, 0.03, 0.3, 0.49, 0.14, 0.02, 0.21, 0.35, 0.12, 0.03] },
  { id: 'encre', name: 'Encre', m: [0.28, 0.62, 0.16, -0.06, 0.32, 0.68, 0.18, -0.02, 0.35, 0.7, 0.2, 0.07] },
  { id: 'affiche', name: 'Affiche', m: [1.62, -0.34, -0.08, -0.05, -0.2, 1.5, -0.1, -0.05, -0.18, -0.32, 1.7, -0.05] },
  { id: 'braise', name: 'Braise', m: [1.3, 0.24, 0, 0.03, 0.1, 0.92, 0, -0.01, 0, 0.1, 0.66, -0.01] },
];

// La même matrice, telle que l'attend un filtre SVG.
export const matrixOf = ({ m }) => (m ? [m.slice(0, 3), m.slice(4, 7), m.slice(8, 11)].map((row, i) => [...row, 0, m[i * 4 + 3]].join(' ')).join(' ') + ' 0 0 0 1 0' : '1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0');

// Teint des pixels RVBA sur place.
export function dye(px, { m }) {
  if (!m) return px;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    for (let k = 0; k < 3; k++) px[i + k] = m[k * 4] * r + m[k * 4 + 1] * g + m[k * 4 + 2] * b + m[k * 4 + 3] * 255;
  }
  return px;
}

const MOST = 12; // sujets proposés, pour qu'on en fasse vite le tour

// Ce qu'on peut cadrer cette nuit : la mer entière, le phare, puis le maître, les bêtes et les navires.
// `nameOf` : le nom d'un navire, s'il en a un.
export function subjects(night, nameOf = () => '') {
  const near = (o, name) => {
    const p = pieceOf(o.type);
    return p && { name: name || p.name, x: o.x, z: o.y, wide: p.wide * 1.25, tall: p.tall * 1.25, eye: p.eye };
  };
  const inside = (o) => Math.abs(o.x) < night.hw + 4 && Math.abs(o.y) < night.hh + 4;
  const { odd } = night;
  const passing = !odd || odd.type === 'invite' ? [] : (odd.list ?? [odd]).map((o) => ({ type: kindOf(odd.type, night.plan.sea), x: o.x, y: o.y }));
  const seen = [
    night.boss && night.boss.state !== 'dead' && near(night.boss),
    ...passing.filter(inside).map((o) => near(o)),
    ...night.foes.filter(inside).map((f) => near(f)),
    ...night.ships.filter((s) => inside(s) && s.state !== 'sink').map((s) => near(s, nameOf(s))),
  ].filter(Boolean);
  return [
    { name: 'Toute la mer', x: 0, z: 2, wide: Math.min(night.hw, 46) * 1.7, tall: 34, eye: 5 },
    { name: 'Le phare', x: 0, z: 0, wide: 25, tall: 30, eye: 11 },
    ...seen.slice(0, MOST - 2),
  ];
}

// Le format suit l'écran : haut sur un téléphone debout, large ailleurs.
export const sizeFor = (w, h) => (h > w * 1.1 ? [1080, 1350] : [1600, 900]);

// La photo de famille : tirée sur papier, avec sa marge et sa légende au crayon.
export async function mount(photo, caption) {
  await Promise.all([document.fonts?.load('54px Limelight'), document.fonts?.load('30px Jost')]);
  const { width: w, height: h } = photo;
  const edge = Math.round(Math.min(w, h) * 0.045);
  const print = document.createElement('canvas');
  [print.width, print.height] = [w + edge * 2, h + edge * 2 + 110];
  const c = print.getContext('2d');
  c.fillStyle = '#f8f0dc';
  c.fillRect(0, 0, print.width, print.height);
  c.drawImage(photo, edge, edge);
  c.strokeStyle = '#3a2a1c55';
  c.lineWidth = 2;
  c.strokeRect(edge, edge, w, h);
  c.fillStyle = '#3a2a1c';
  c.textBaseline = 'middle';
  c.font = '50px Limelight, serif';
  c.fillText(caption, edge, h + edge * 1.5 + 55);
  c.textAlign = 'right';
  c.font = '32px Jost, sans-serif';
  c.fillText('Le Phare', w + edge, h + edge * 1.5 + 55);
  return print;
}

// Teinte le tirage et le signe, en bas à droite.
export async function develop(photo, tint, caption) {
  await Promise.all([document.fonts?.load('40px Limelight'), document.fonts?.load('26px Jost')]);
  const c = photo.getContext('2d');
  if (tint.m) {
    const img = c.getImageData(0, 0, photo.width, photo.height);
    dye(img.data, tint);
    c.putImageData(img, 0, 0);
  }
  const [x, y] = [photo.width - 40, photo.height - 40];
  c.textAlign = 'right';
  c.fillStyle = '#fff3d9';
  c.shadowColor = '#000a';
  c.shadowBlur = 12;
  c.font = '26px Jost, sans-serif';
  c.fillText(caption, x, y);
  c.font = '44px Limelight, serif';
  c.fillText('Le Phare', x, y - 34);
  return photo;
}
