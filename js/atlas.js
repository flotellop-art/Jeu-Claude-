// La carte marine de la Tournée : le papier, les mers, les îlots et les routes, dessinés en SVG à la taille de l'écran.
// Les étapes elles-mêmes sont des boutons posés par-dessus (voir `tourChart` dans ui.js).
import { makeRng, mixSeed } from './rng.js';
import { ROWS } from './tour.js';

const INK = '#22333b';
// Le nom court de chaque mer, et sa teinte. `trait` : un petit dessin à la plume, propre à la mer, dans un carré de 40.
export const PLACES = {
  cap: { name: 'Le Cap', tint: '#b9d3c0', trait: 'M2 27c4-9 11-9 13-1 2 6 6 6 8 0 3-9 11-9 13 1M6 20l-4-4 6 1M36 27c2-3 3-3 4-2M2 33c5-3 9-3 13 0s9 3 13 0 7-2 10 0' },
  glace: { name: 'Banquise', tint: '#cfe6ea', trait: 'M4 27L13 10l6 7 5-11 12 21zM13 10l2 9-4 8M24 6l1 12-4 9M1 32c5-3 9-3 13 0s9 3 13 0 8-2 12 0' },
  feu: { name: 'Archipel', tint: '#f1cba6', trait: 'M3 31l12-17h10l12 17zM15 14c2 3 8 3 10 0M17 21l-2 6M23 21l3 7M20 10c-3-3 1-4-1-8M25 9c3-2 1-4 4-5' },
  ys: { name: 'Baie d’Ys', tint: '#c6d9b4', trait: 'M13 27V13l5-9 5 9v14M18 4V1M16 17h4M23 27v-7h9v7M20 13h-4M1 30c5-3 9-3 13 0s9 3 13 0 8-2 12 0M6 36c4-2 7-2 11 0' },
  bout: { name: 'Le Bout', tint: '#d2c5de', trait: 'M20 2l3 13 13 4-13 4-3 13-3-13-13-4 13-4zM33 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1z' },
  ciel: { name: 'Les Nuages', tint: '#c3d6ee', trait: 'M13 14c0-14 16-14 16 0 0 5-4 7-5 10h-6c-1-3-5-5-5-10zM18 27h6v5h-6zM18 24v3M24 24v3M21 4c-3 6-3 13-1 20M21 4c3 6 3 13 1 20M2 34c0-4 6-5 7-1 2-3 6-2 6 1M27 34c1-4 6-4 7-1 3-1 5 0 5 2' },
  sable: { name: 'Les Sables', tint: '#eccf98', trait: 'M1 33c8-1 13-8 17-15 4 8 11 14 21 15M18 18c-1 5 1 9 4 13M27 27c3-2 5-4 7-7 1 4 3 6 5 8M8 27V13M8 13c-3-3-6-2-7 1M8 13c3-3 6-2 7 1M8 13c0-4 3-5 5-4M8 13c0-4-3-5-5-4M31 5a4 4 0 104 5 3 3 0 01-4-5z' },
  miroir: { name: 'Le Miroir', tint: '#c6d3ec', trait: 'M1 21h38M8 21c0-7 3-9 7-9 5 0 7-2 7-5 0-2-3-3-5-1M17 6l-3 1M22 12c5 0 8 3 9 9M8 21c0 7 3 9 7 9 5 0 7 2 7 5 0 2-3 3-5 1M17 36l-3-1M22 30c5 0 8-3 9-9M34 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM34 27l1 2 2 1-2 1-1 2-1-2-2-1 2-1z' },
  meca: { name: 'La Mécanique', tint: '#e6bd84', trait: 'M25.0 22.0L27.9 23.8L27.3 26.3L23.9 26.6L22.7 28.4L23.7 31.7L21.7 33.2L18.9 31.2L16.7 31.8L15.5 35.0L12.9 34.8L12.0 31.6L10.0 30.7L7.0 32.2L5.2 30.5L6.6 27.4L5.6 25.4L2.3 24.7L2.0 22.2L5.1 20.7L5.6 18.6L3.5 15.9L4.9 13.8L8.2 14.7L10.0 13.3L10.1 9.9L12.6 9.2L14.5 12.0L16.7 12.2L19.0 9.6L21.3 10.7L21.0 14.0L22.7 15.6L26.0 15.1L27.2 17.4L24.8 19.8zM15 18a4 4 0 100 8 4 4 0 000-8zM38.0 11.0L39.9 12.2L39.4 13.9L37.1 13.9L36.1 14.9L36.3 17.2L34.7 17.8L33.3 16.0L31.9 15.9L30.2 17.4L28.7 16.6L29.3 14.4L28.5 13.2L26.3 12.9L26.0 11.1L28.1 10.2L28.5 8.8L27.3 6.9L28.5 5.6L30.6 6.6L31.9 6.1L32.7 4.0L34.4 4.1L34.9 6.4L36.1 7.1L38.3 6.4L39.3 7.9L37.8 9.6zM33 9.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3zM30 26c4-4 8 1 5 4s-8 0-6-5c2-6 11-5 11 2' },
};

export const r1 = (v) => Math.round(v * 10) / 10;
export const pt = (p) => `${r1(p.x)} ${r1(p.y)}`;

// Une ligne souple par des points ; refermée si `loop`.
export function curve(points, loop = false) {
  const at = (i) => (loop ? points[(i + points.length) % points.length] : points[Math.max(0, Math.min(points.length - 1, i))]);
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < points.length - (loop ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${pt({ x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 })} ${pt({ x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 })} ${pt(c)}`;
  }
  return loop ? `${d}Z` : d;
}

// Où tombe chaque étape. Couchée, la carte se lit de gauche à droite ; debout, de bas en haut.
export function layout({ cols, stops }, w, h) {
  const wide = w > h;
  const pad = 22;
  const [long, short] = wide ? [w, h] : [h, w];
  const from = pad + 20; // la place du bateau avant le départ
  const step = (long - from - pad - 34) / (ROWS + 1);
  const lane = (short - pad * 2) / cols.length;
  const put = (along, across) => (wide ? { x: along, y: across } : { x: across, y: h - along });
  const place = {};
  for (const s of stops) {
    const main = s.kind === 'maitre';
    place[s.id] = put(from + step * s.row + (main ? 4 : s.dy * step * 0.13), main ? short / 2 : pad + lane * (s.col + 0.5 + s.dx * 0.15));
  }
  const size = Math.max(26, Math.min(54, Math.max(step * 0.62, Math.min(40, step * 0.86)), lane * 0.6)); // d'une étape, en pixels
  return { w, h, wide, pad, step, lane, size, put, long, short, place, port: put(from - 2, short / 2) };
}

const road = (l, a, b) => {
  const k = l.step * 0.42;
  return `M${pt(a)}C${l.wide ? `${r1(a.x + k)} ${r1(a.y)} ${r1(b.x - k)} ${r1(b.y)}` : `${r1(a.x)} ${r1(a.y - k)} ${r1(b.x)} ${r1(b.y + k)}`} ${pt(b)}`;
};
const mid = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

// `path` : les étapes déjà faites. `open` : celles qu'on peut choisir maintenant.
export function drawAtlas(map, l, { seed, path = [], open = [] }) {
  const { w, h, wide, pad, lane, size, put, long, short, place, port } = l;
  const rand = makeRng(mixSeed(seed, 0xa71a5));
  const wave = Array.from({ length: map.cols.length + 1 }, () => [rand.range(0, 6), rand.range(0, 6)]);
  // La limite entre deux mers ondule un peu.
  const edge = (i) => Array.from({ length: 9 }, (_, k) => {
    const flat = i === 0 || i === map.cols.length;
    const sway = flat ? 0 : (Math.sin(k * 0.9 + wave[i][0]) + Math.sin(k * 1.7 + wave[i][1]) * 0.6) * lane * 0.09;
    return put((long * k) / 8, i === 0 ? 0 : i === map.cols.length ? short : pad + lane * i + sway);
  });
  const lands = map.cols.map((sea, i) => `<path d="${curve(edge(i))}L${curve(edge(i + 1).reverse()).slice(1)}Z" fill="${PLACES[sea].tint}"/>`).join('');
  const borders = map.cols.slice(1).map((_, i) => `<path d="${curve(edge(i + 1))}" class="lisiere"/>`).join('');

  // Les routes, et les endroits qu'il faut laisser libres.
  const taken = Object.values(place).map((p) => ({ ...p, r: size * 0.75 })).concat({ ...port, r: 26 });
  taken[Object.keys(place).indexOf('maitre')].r = size * 1.15;
  const done = new Set(path.map((id, i) => `${path[i - 1] ?? ''}>${id}`));
  const here = path.at(-1) ?? '';
  const lines = { loin: '', ouverte: '', faite: '' };
  const link = (from, to) => {
    const key = `${from}>${to}`;
    const [a, b] = [place[from] ?? port, place[to]];
    for (const k of [0.25, 0.5, 0.75]) taken.push({ ...mid(a, b, k), r: 13 });
    lines[done.has(key) ? 'faite' : from === here && open.includes(to) ? 'ouverte' : 'loin'] += road(l, a, b);
  };
  for (const s of map.stops) {
    if (s.row === 1) link('', s.id);
    for (const id of s.to) link(s.id, id);
  }
  // Un saut permis par le sextant n'est sur aucune route.
  for (const [i, id] of path.entries()) if (i && !map.at[path[i - 1]].to.includes(id)) lines.faite += road(l, place[path[i - 1]], place[id]);

  const spot = (r, col) => {
    for (let k = 0; k < 40; k++) {
      const p = put(rand.range(pad + r, long - pad - r), col === undefined ? rand.range(pad + r, short - pad - r) : pad + lane * (col + rand.range(0.12, 0.88)));
      if (p.x < pad + r || p.x > w - pad - r || p.y < pad + r || p.y > h - pad - r) continue;
      if (taken.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > o.r + r)) {
        taken.push({ ...p, r });
        return p;
      }
    }
    return null;
  };
  let ink = '';
  // Le nom de chaque mer, au départ de sa colonne : rien d'autre ne s'écrit là.
  const label = map.cols.map((sea, i) => {
    const p = put(wide ? pad + 8 : pad + 5, pad + lane * (i + 0.5));
    for (const k of [-0.32, 0, 0.32]) taken.push({ x: p.x + (wide ? 0 : k * lane), y: p.y + (wide ? k * lane : 0), r: 9 });
    const turn = wide ? ` transform="rotate(-90 ${pt(p)})"` : '';
    return `<text x="${r1(p.x)}" y="${r1(p.y)}"${turn}>${PLACES[sea].name.toUpperCase()}</text>`;
  }).join('');
  for (const [i, sea] of map.cols.entries()) for (let k = 0; k < 2; k++) {
    const p = spot(17, i);
    if (p) ink += `<path d="${PLACES[sea].trait}" transform="translate(${r1(p.x - 15)} ${r1(p.y - 15)}) scale(.75)"/>`;
  }
  // La rose des vents, puis des îlots et leurs fonds, puis des sondes.
  const rose = spot(24) ?? spot(18);
  let isles = '';
  for (let k = 0; k < 9; k++) {
    const p = spot(11);
    if (!p) continue;
    const size = rand.range(3.5, 7.5);
    const blob = Array.from({ length: 7 }, (_, i) => {
      const [a, q] = [(i / 7) * Math.PI * 2, size * rand.range(0.7, 1.25)];
      return { x: Math.cos(a) * q, y: Math.sin(a) * q * 0.8 };
    });
    isles += `<g transform="translate(${pt(p)})"><path d="${curve(blob, true)}" class="ile"/><path d="${curve(blob.map((o) => ({ x: o.x * 1.75, y: o.y * 1.75 })), true)}" class="fond"/></g>`;
  }
  let depths = '';
  for (let k = 0; k < 26; k++) {
    const p = spot(7);
    if (p) depths += `<text x="${r1(p.x)}" y="${r1(p.y + 3)}">${rand.int(3, 48)}</text>`;
  }
  return sheet(w, h, `<g opacity=".72">${lands}</g>${borders}${rose ? roseAt(rose) : ''}
    <g class="iles">${isles}</g><g class="sondes">${depths}</g><g class="plume">${ink}</g><g class="noms" style="font-size:${r1(Math.min(10.5, lane / 8.6))}px">${label}</g>
    <path d="${lines.loin || 'M0 0'}" class="route"/><path d="${lines.faite || 'M0 0'}" class="route faite"/><path d="${lines.ouverte || 'M0 0'}" class="route ouverte"/>`);
}

// La rose des vents et ses rhumbs, qui traversent toute la carte.
export const roseAt = (p) => `<g class="rose" transform="translate(${pt(p)})">${Array.from({ length: 16 }, (_, i) => `<path d="M0 0L${pt({ x: Math.cos((i * Math.PI) / 8) * 1600, y: Math.sin((i * Math.PI) / 8) * 1600 })}" class="rhumb"/>`).join('')}<circle r="19"/><circle r="12"/><path d="M0-23L4-4 23 0 4 4 0 23-4 4-23 0-4-4z" class="pointe"/><path d="M0-23L4-4 0 0zM23 0L4 4 0 0zM0 23L-4 4 0 0zM-23 0L-4-4 0 0z" fill="${INK}" stroke="none"/></g>`;

// La feuille : le papier jauni, ce qu'on y dessine, et le cadre gradué des cartes marines.
export function sheet(w, h, inside) {
  const tick = 26;
  const ruler = (n) => Math.max(2, Math.round(n / tick / 2) * 2);
  const [nx, ny] = [ruler(w - 16), ruler(h - 16)];
  let frame = '';
  for (let i = 0; i < nx; i += 2) frame += `M${r1(8 + ((w - 16) * i) / nx)} 8h${r1((w - 16) / nx)}M${r1(8 + ((w - 16) * (i + 1)) / nx)} ${r1(h - 8)}h${r1((w - 16) / nx)}`;
  for (let i = 0; i < ny; i += 2) frame += `M8 ${r1(8 + ((h - 16) * (i + 1)) / ny)}v${r1((h - 16) / ny)}M${r1(w - 8)} ${r1(8 + ((h - 16) * i) / ny)}v${r1((h - 16) / ny)}`;
  return `<svg class="papier" viewBox="0 0 ${r1(w)} ${r1(h)}" aria-hidden="true">
    <defs><radialGradient id="jauni" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#f3e4c3" stop-opacity="0"/><stop offset="1" stop-color="#b98a4a" stop-opacity=".42"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="#f3e4c3"/>${inside}
    <rect width="100%" height="100%" fill="url(#jauni)"/>
    <rect x="8" y="8" width="${r1(w - 16)}" height="${r1(h - 16)}" class="cadre"/><path d="${frame}" class="gradue"/><rect x="13" y="13" width="${r1(w - 26)}" height="${r1(h - 26)}" class="cadre fin-trait"/>
  </svg>`;
}
