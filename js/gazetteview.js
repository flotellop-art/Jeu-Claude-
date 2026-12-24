// La mise en page de « La Gazette du port » : un canvas à lire en grand, ou à garder.
import { edition } from './gazette.js';
import { dayName } from './share.js';
import { typo } from './text.js';

export const PAGE = { w: 1080, h: 1920, edge: 56 };
export const PLATE = [570, 560]; // la photo de la une
const PAPER = '#efe4c8';
const INK = '#2a2119';
const FADED = '#5d4f3c';
const TITLE = 'Limelight, serif';
const TEXT = 'Jost, sans-serif';

const face = (c, size, family = TEXT, style = '') => (c.font = `${style} ${size}px ${family}`);

// Coupe un texte en lignes qui tiennent dans `room`.
function wrap(c, text, room) {
  const lines = [''];
  for (const word of typo(text).split(' ')) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (c.measureText(longer).width <= room || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}
// Les mêmes lignes, de longueurs voisines : pas de mot tout seul à la fin d'un titre centré.
function even(c, text, room) {
  const lines = wrap(c, text, room);
  for (let less = room - 20; less > room * 0.5; less -= 20) {
    const tighter = wrap(c, text, less);
    if (tighter.length > lines.length) break;
    lines.splice(0, lines.length, ...tighter);
  }
  return lines;
}
// Écrit ces lignes et rend la hauteur atteinte.
function write(c, lines, x, y, gap) {
  lines.forEach((l, i) => c.fillText(l, x, y + i * gap));
  return y + lines.length * gap;
}
// La plus grande lettre avec laquelle le texte tient en `most` lignes.
function fit(c, text, room, most, sizes, family) {
  for (const size of sizes) {
    face(c, size, family);
    const lines = wrap(c, text, room);
    if ((lines.length <= most && lines.every((l) => c.measureText(l).width <= room)) || size === sizes.at(-1)) return { size, lines };
  }
  return null;
}

// La plus grande lettre avec laquelle le texte tient en hauteur. La police reste choisie.
function fill(c, text, room, tall, sizes, gap) {
  for (const size of sizes) {
    face(c, size);
    const lines = wrap(c, text, room);
    if (lines.length * size * gap <= tall || size === sizes.at(-1)) return { size, lines };
  }
  return null;
}

// La photo en trame, comme dans un vrai journal : des points d'encre, plus gros là où il fait sombre.
// `crisp` : un sujet à faire ressortir de la mer. Le bleu compte moins, et chaque point se compare à ses voisins.
function halftone(photo, crisp) {
  const [w, h] = [photo.width, photo.height];
  const step = 4;
  const [cols, rows] = [Math.ceil(w / step) + 1, Math.ceil(h / step) + 1];
  const small = document.createElement('canvas');
  [small.width, small.height] = [cols, rows];
  const s = small.getContext('2d', { willReadFrequently: true });
  s.imageSmoothingQuality = 'high';
  s.drawImage(photo, 0, 0, cols, rows);
  const grays = (red, green, blue) => {
    const { data } = s.getImageData(0, 0, cols, rows);
    return Array.from({ length: cols * rows }, (_, i) => data[i * 4] * red + data[i * 4 + 1] * green + data[i * 4 + 2] * blue);
  };
  const tones = crisp ? [0.55, 0.45, 0] : [0.3, 0.59, 0.11];
  let light = grays(...tones);
  if (crisp) {
    const blur = document.createElement('canvas');
    blur.width = blur.height = 9;
    blur.getContext('2d').drawImage(small, 0, 0, 9, 9);
    s.drawImage(blur, 0, 0, cols, rows);
    const around = grays(...tones);
    light = light.map((v, i) => v + (v - around[i]) * 0.9 - around[i] * 0.35);
  }
  // La nuit est sombre : on étale les gris, sinon tout serait noir.
  const order = light.slice().sort((a, b) => a - b);
  const [low, high] = [order[Math.floor(order.length * 0.03)], order[Math.floor(order.length * 0.985)]];
  const out = document.createElement('canvas');
  [out.width, out.height] = [w, h];
  const c = out.getContext('2d');
  c.fillStyle = '#e6d9ba';
  c.fillRect(0, 0, w, h);
  c.fillStyle = INK;
  c.beginPath();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = Math.max(0, Math.min(1, (light[y * cols + x] - low) / (high - low || 1))) ** (crisp ? 0.46 : 0.62);
      const r = step * 0.74 * Math.sqrt(1 - v * 0.96);
      const [px, py] = [x * step + (y % 2 ? step / 2 : 0), y * step];
      c.moveTo(px + r, py);
      c.arc(px, py, r, 0, 7);
    }
  }
  c.fill();
  return out;
}

function rule(c, y, from, to, weight = 2) {
  c.fillRect(from, y, to - from, weight);
}

// Un papier qui a vécu : du grain, deux plis, les bords un peu plus sombres.
function paper(c, w, h, seed) {
  c.fillStyle = PAPER;
  c.fillRect(0, 0, w, h);
  let k = seed >>> 0 || 1;
  const rand = () => ((k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = rand() < 0.5 ? '#c9b58a26' : '#fffaf030';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 9, 1 + rand() * 2);
  }
  for (const [x, y, dx, dy] of [[0, h / 2, 0, 10], [w / 2, 0, 10, 0]]) {
    const g = c.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
    for (const [at, color] of [[0, '#8a744800'], [0.48, '#8a74482e'], [0.52, '#fff8e666'], [1, '#fff8e600']]) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(dx ? x - dx : 0, dy ? y - dy : 0, dx ? dx * 2 : w, dy ? dy * 2 : h);
  }
  const edge = c.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.72);
  edge.addColorStop(0, '#a88a5000');
  edge.addColorStop(1, '#a88a5055');
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);
}

// `photo` : un canvas aux dimensions de PLATE. `caption` : ce qu'on écrit dessous, si ce n'est pas la légende de l'édition.
export async function printGazette(issue, photo, caption = '') {
  await Promise.all([document.fonts?.load(`60px ${TITLE}`), document.fonts?.load(`30px ${TEXT}`), document.fonts?.load(`600 30px ${TEXT}`)]);
  const page = edition(issue);
  const { w, h, edge } = PAGE;
  const right = w - edge;
  const wide = right - edge;
  const out = document.createElement('canvas');
  [out.width, out.height] = [w, h];
  const c = out.getContext('2d');
  paper(c, w, h, issue.seed);
  c.textBaseline = 'alphabetic';

  // Le titre du journal
  c.fillStyle = INK;
  c.textAlign = 'center';
  const name = fit(c, 'La Gazette du port', wide, 1, [116, 112, 108, 104, 100, 96, 90], TITLE);
  c.fillText(name.lines[0], w / 2, 146);
  rule(c, 172, edge, right, 5);
  rule(c, 181, edge, right, 1.5);
  face(c, 25);
  const [year] = issue.day.split('-');
  c.textAlign = 'left';
  c.fillText(typo(`N° ${issue.no || 1}`), edge, 216);
  c.textAlign = 'center';
  c.fillText(`${page.place}, ${dayName(issue.day)} ${year}`, w / 2, 216);
  c.textAlign = 'right';
  c.fillText(typo(`Prix : ${page.price}`), right, 216);
  rule(c, 232, edge, right, 1.5);

  // La une
  c.textAlign = 'center';
  const head = fit(c, page.title, wide, 2, [96, 88, 80, 72, 66, 60], TITLE);
  let y = write(c, even(c, page.title, wide), w / 2, 232 + head.size * 1.12, head.size * 1.05) - head.size * 1.05;
  c.fillStyle = FADED;
  face(c, 33, TEXT, 'italic');
  y = write(c, even(c, page.deck, wide - 60), w / 2, y + 60, 42) - 42;
  c.fillStyle = INK;

  // La photo à gauche, le grand article à droite
  y += 34;
  const [pw, ph] = PLATE;
  c.drawImage(halftone(photo, !!issue.shot), edge, y, pw, ph);
  c.lineWidth = 2;
  c.strokeStyle = INK;
  c.strokeRect(edge, y, pw, ph);
  c.textAlign = 'left';
  c.fillStyle = FADED;
  face(c, 23, TEXT, 'italic');
  const under = write(c, wrap(c, caption || page.caption, pw), edge, y + ph + 30, 28);
  c.fillStyle = INK;
  const lx = edge + pw + 30;
  const table = 196;
  const lead = fill(c, page.lead, right - lx, ph - table, [33, 32, 31, 30, 29, 28, 27, 26, 25, 24, 23], 1.3);
  write(c, lead.lines, lx, y + lead.size, lead.size * 1.3);
  // Les chiffres de la partie, au pied de l'article
  const base = y + ph - table + 34;
  rule(c, base, lx, right, 1.5);
  page.figures.forEach(([what, n], i) => {
    const line = base + 42 + i * 38;
    face(c, 26);
    c.fillText(what, lx, line);
    c.textAlign = 'right';
    face(c, 27, TEXT, '600');
    c.fillText(n, right, line);
    c.textAlign = 'left';
  });
  y = under + 6;

  // Trois nouvelles
  rule(c, y, edge, right, 1.5);
  const col = (wide - 2 * 32) / 3;
  const foot = h - 350;
  page.columns.forEach(([title, text], i) => {
    const x = edge + i * (col + 32);
    if (i) rule(c, y + 22, x - 17, x - 15.5, foot - y - 44);
    const top = fit(c, title, col, 2, [40, 38, 36, 34, 32, 30, 28], TITLE);
    const next = write(c, top.lines, x, y + 28 + top.size, top.size * 1.1);
    const body = fill(c, text, col, foot - next - 30, [30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20], 1.28);
    write(c, body.lines, x, next + 12, body.size * 1.28);
  });

  // Le bas de page : la météo, les annonces, l'horoscope
  rule(c, foot, edge, right, 5);
  rule(c, foot + 9, edge, right, 1.5);
  const small = (i, title, blocks) => {
    const x = edge + i * (col + 32);
    c.fillStyle = INK;
    if (i) rule(c, foot + 28, x - 17, x - 15.5, h - edge - foot - 34);
    face(c, 32, TITLE);
    c.fillText(title, x, foot + 58);
    const lines = (s) => blocks.map(([bold, text]) => {
      face(c, s, TEXT, '600');
      const by = bold ? c.measureText(`${bold} `).width : 0;
      face(c, s);
      // Le premier mot est en gras : on lui garde sa place sur la première ligne.
      const pad = by ? ' '.repeat(Math.ceil(by / c.measureText(' ').width)) : '';
      return { bold, lines: wrap(c, text.length && pad ? pad.replace(/ /g, '\u00a0') + text : text, col) };
    });
    const s = [27, 26, 25, 24, 23, 22, 21, 20].find((k) => lines(k).reduce((n, b) => n + b.lines.length * k * 1.25 + 10, 0) < h - edge - foot - 70) ?? 19;
    let at = foot + 56 + s * 1.5;
    for (const b of lines(s)) {
      face(c, s, TEXT, '600');
      if (b.bold) c.fillText(b.bold, x, at);
      face(c, s);
      at = write(c, b.lines, x, at, s * 1.25) + 10;
    }
  };
  small(0, 'La météo', [['', page.sky], ['', 'Le phare, lui, sera allumé.']]);
  small(1, 'Annonces', page.ads.map((t) => ['', t]));
  small(2, 'Horoscope', page.stars.map(([who, t]) => [typo(`${who} :`), t]));
  return { canvas: out, page };
}
