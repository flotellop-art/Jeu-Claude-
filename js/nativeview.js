// L'image des deux grandes nuits d'une seule mer (natives.js) : le désert en fleurs, les cerfs-volants.
// `w` est le monde (scene.js), `g` ce que cette nuit garde d'une image à l'autre.
import { Mesh, DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { waveAt } from './shaders.js';
import { arr, CREAM, GOLD, ICE, PINK } from './fx.js';
import { BED } from './natives.js';

const spread = (k) => (Math.random() - 0.5) * k;

// --- Le désert en fleurs -------------------------------------------------------------------------

const PETALS = ['#ff86b8', '#ffd25a', '#fff1dc', '#b993ff', '#ff7d52'];
const PETAL_COLS = PETALS.map(arr);
// Les couleurs poussent par nappes, avec quelques intruses.
const huesAt = (o) => {
  const drift = 0.5 + 0.5 * Math.sin(o.x * 0.09 + 2 * Math.sin(o.y * 0.05)) * Math.cos(o.y * 0.08 + o.x * 0.03);
  return Math.floor((drift * 0.8 + o.hue * 0.45) * PETALS.length) % PETALS.length;
};

function flower(b, x, y, z, r, hue, seed) {
  const petal = PETALS[hue];
  const n = hue === 2 ? 6 : 5;
  const top = y + 0.55 + r * 0.9;
  const at = (a, d, up) => [x + Math.cos(a) * d, top + up, z + Math.sin(a) * d];
  for (let i = 0; i < 3; i++) {
    const a = seed * 9 + (i / 3) * TAU;
    b.tri([x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12], [x + Math.cos(a + 0.5) * r * 1.5, y + 0.7, z + Math.sin(a + 0.5) * r * 1.5], [x + Math.cos(a + 1) * 0.3, y, z + Math.sin(a + 1) * 0.3], i % 2 ? '#3f7d4e' : '#2f6644', 0.05);
  }
  for (let i = 0; i < n; i++) {
    const a = seed * 5 + (i / n) * TAU;
    const half = Math.PI / n * 0.86;
    const c = i % 2 ? petal : shade(petal, 0.88);
    b.tri(at(a, 0.06, 0), at(a - half, r * 0.8, 0.16), at(a, r, 0.2), c, 0.3);
    b.tri(at(a, 0.06, 0), at(a, r, 0.2), at(a + half, r * 0.8, 0.16), c, 0.3);
  }
  for (let i = 0; i < 4; i++) b.tri(at((i / 4) * TAU, r * 0.27, 0.12), at(((i + 1) / 4) * TAU, r * 0.27, 0.12), at(0, 0, 0.3), hue === 1 ? '#c8602a' : '#ffcf4a', 0.45);
}

// Toutes les fleurs de la nuit en un seul modèle. Chacune sait où est sa racine : la carte dit si elle est ouverte.
function meadow(beds, time) {
  const b = new Builder();
  beds.forEach((o, i) => {
    for (let k = 0; k < 3; k++) {
      const r = (q) => Math.abs(Math.sin(i * 12.99 + k * 78.2 + q * 37.7) * 43758.5) % 1;
      const [x, z] = [o.x + (r(1) - 0.5) * BED, o.y + (r(2) - 0.5) * BED * 0.87];
      b.bend = [x, z];
      flower(b, x, waveAt(x, z, time) - 0.05, z, 0.62 + r(3) * 0.5, r(4) < 0.12 ? Math.floor(r(5) * 5) : huesAt(o), r(6));
    }
  });
  return b.build();
}

const NX = 96;
const SPREAD = BED * 0.8;

function paintBeds(w, night, g) {
  const { x: fw, y: fh } = w.seaU.uFieldSize.value;
  const ny = Math.round((NX * fh) / fw);
  if (!g.tex) {
    g.tex = new DataTexture(new Uint8Array(NX * ny * 4), NX, ny, RGBAFormat, UnsignedByteType);
    g.tex.minFilter = g.tex.magFilter = LinearFilter;
    g.tex.wrapS = g.tex.wrapT = ClampToEdgeWrapping;
    g.tex.needsUpdate = true;
    w.seaU.uTrail.value = g.tex;
    g.grown = night.beds.map(() => 0);
  }
  const { data } = g.tex.image;
  const step = fw / NX;
  const reach = Math.ceil(SPREAD / step);
  let news = false;
  night.beds.forEach((o, i) => {
    // Un bouton qui se referme ne se voit pas : seul compte ce qui s'est ouvert.
    const grown = o.open ? 1 : o.grow * 0.6;
    if (grown <= g.grown[i] + 0.04 && !(o.open && g.grown[i] < 1)) return;
    g.grown[i] = Math.min(1, Math.max(g.grown[i] + 0.09, grown * 0.5));
    if (!o.open) g.grown[i] = grown;
    news = true;
    const cx = ((o.x / fw + 0.5) * NX) | 0;
    const cy = ((o.y / fh + 0.5) * ny) | 0;
    for (let y = Math.max(0, cy - reach); y <= Math.min(ny - 1, cy + reach); y++) for (let x = Math.max(0, cx - reach); x <= Math.min(NX - 1, cx + reach); x++) {
      const d = Math.hypot(((x + 0.5) / NX - 0.5) * fw - o.x, ((y + 0.5) / ny - 0.5) * fh - o.y) / SPREAD;
      if (d >= 1) continue;
      const k = (y * NX + x) * 4;
      data[k] = Math.max(data[k], Math.min(1, (1 - d * d) * 1.6) * 255 * g.grown[i]);
    }
  });
  if (news) g.tex.needsUpdate = true;
}

// Des papillons, de plus en plus nombreux, qui vont d'une touffe à l'autre.
function butterflies(w, night, g, dt) {
  g.wings ??= [];
  const open = night.beds.filter((o) => o.open);
  const many = Math.min(14, Math.floor(open.length / 14));
  if (g.wings.length < many) {
    const o = open[Math.floor(Math.random() * open.length)];
    g.wings.push({ x: o.x, y: 1, z: o.y, to: o, h: Math.random() * TAU, id: Math.random() * 100 });
  }
  const t = w.time;
  for (const b of g.wings) {
    if (Math.hypot(b.to.x - b.x, b.to.y - b.z) < 1.5 && Math.random() < dt * 0.7) b.to = open[Math.floor(Math.random() * open.length)];
    const want = Math.atan2(b.to.y - b.z, b.to.x - b.x);
    b.h += Math.atan2(Math.sin(want - b.h), Math.cos(want - b.h)) * Math.min(1, dt * 2.2) + Math.sin(t * 3 + b.id) * dt * 2;
    b.x += Math.cos(b.h) * 4.5 * dt;
    b.z += Math.sin(b.h) * 4.5 * dt;
    const y = waveAt(b.x, b.z, t) + 2.4 + Math.sin(t * 2.3 + b.id) * 0.7;
    const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 11 + b.id));
    const [c, n] = [Math.cos(b.h), Math.sin(b.h)];
    const col = PETAL_COLS[Math.floor(b.id) % PETAL_COLS.length];
    for (const s of [-1, 1]) {
      const at = (f, k) => [b.x + c * f - n * k * s * flap, y + k * (1 - flap) * 1.1, b.z + n * f + c * k * s * flap];
      w.ribbons.quad(at(0.5, 0), at(0.75, 1.15), at(-0.15, 1.0), at(-0.1, 0), col, 0.95, 0.95);
      w.ribbons.quad(at(0, 0), at(-0.2, 0.85), at(-0.8, 0.7), at(-0.5, 0), CREAM, 0.85, 0.85);
    }
  }
}

function petals(w, x, y, z, n, power) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    w.soft.add({ x, y, z, vx: Math.cos(a) * power * Math.random(), vz: Math.sin(a) * power * Math.random(), vy: power * (0.5 + Math.random() * 0.6), grav: 5, drag: 0.8, size: 0.3 + Math.random() * 0.25, life: 2.2, color: PETAL_COLS[(Math.random() * 5) | 0], alpha: 1 });
  }
}

export const floraison = {
  draw(w, night, g, dt) {
    paintBeds(w, night, g);
    if (!g.parts.length) {
      const mesh = new Mesh(meadow(night.beds, w.time), w.objMat({ base: 1.75, defines: { FLOWER: 1 } }));
      mesh.material.uniforms.uTrail = w.seaU.uTrail;
      mesh.material.uniforms.uFieldSize = w.seaU.uFieldSize;
      mesh.frustumCulled = false;
      mesh.own = true;
      g.parts.push(w.add(mesh));
    }
    butterflies(w, night, g, dt);
    // Quelques pétales s'envolent derrière un navire fleuri.
    for (const s of night.ships) if (s.flowers && s.state === 'sail' && s.v > 1 && Math.random() < dt * s.flowers * 0.5) {
      w.soft.add({ x: s.x + spread(2), y: 2.6, z: s.y + spread(2), vx: spread(2), vz: spread(2), vy: 1.2, grav: 1.6, size: 0.3, life: 1.6, color: PETAL_COLS[(s.id + ((Math.random() * 2) | 0)) % 5], alpha: 1 });
    }
    if (g.party > 0) {
      g.party -= dt;
      const o = night.beds[Math.floor(Math.random() * night.beds.length)];
      petals(w, o.x, 1, o.y, 3, 6);
    }
  },
  handle(w, g, e) {
    if (e.type === 'eclot') {
      const col = PETAL_COLS[huesAt({ x: e.x, y: e.y, hue: 0.3 })];
      for (let i = 0; i < 2; i++) w.glow.add({ x: e.x + spread(4), y: 1.2, z: e.y + spread(4), vy: 2.4 + Math.random() * 2, size: 0.55, life: 0.9, color: col, alpha: 0.9 });
    } else if (e.type === 'racines') {
      w.ring(e.x, e.y, PINK, 2, 9, 0.9);
      petals(w, e.x, 0.8, e.y, 16, 6);
    } else if (e.type === 'bouquet') petals(w, e.x, 4, e.y, 6 + e.flowers * 2, 7);
    else if (e.type === 'jardin') {
      g.party = 7;
      w.ring(0, 0, GOLD, 12, 60, 1.6);
    }
  },
};

// --- Les cerfs-volants -----------------------------------------------------------------------------

const SAILS = [['#e8503a', '#fff1d6'], ['#f2b13c', '#c8432f'], ['#58a6d8', '#fff1d6'], ['#9a72d8', '#ffd76a'], ['#4fb894', '#fff1d6']];

// Un cerf-volant en losange, cousu de deux couleurs, avec un œil de chaque côté.
function kiteModel([a, c]) {
  const b = new Builder();
  const [N, S, E, O] = [[2.5, 0.55, 0], [-3.1, -0.2, 0], [0.55, 0, 2.05], [0.55, 0, -2.05]];
  const mid = [0.55, 0.75, 0];
  b.glow = 0.4;
  b.tri(N, E, mid, a);
  b.tri(N, mid, O, c);
  b.tri(S, mid, E, c);
  b.tri(S, O, mid, a);
  b.glow = 0;
  b.box(-0.3, 0.76, 0, 5.4, 0.08, 0.1, '#6f4e33');
  b.box(0.55, 0.62, 0, 0.1, 0.08, 4.0, '#6f4e33');
  for (const s of [-1, 1]) {
    b.lathe(0.98, s * 0.62, [{ y: 0.56, r: 0.34, color: '#ffffff', glow: 0.5 }, { y: 0.64, r: 0.34, color: '#ffffff', glow: 0.5 }], 8);
    b.lathe(1.04, s * 0.6, [{ y: 0.64, r: 0.17, color: '#1c2a38' }, { y: 0.7, r: 0.17, color: '#1c2a38' }], 7);
  }
  return b.build();
}

// Le mât où il est attaché : un tonneau posé sur les nuages, et son treuil.
function mooring() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -0.8, r: 1.0, color: '#8a5a34' }, { y: 0.1, r: 1.3, color: '#a8693c' }, { y: 0.2, r: 1.32, color: '#4a4048' }, { y: 0.4, r: 1.32, color: '#a8693c' }, { y: 1.1, r: 1.05, color: '#b98350' }], 10);
  b.pole(0, 1.1, 0, 1.9, 0.12, '#6f4e33');
  b.box(0, 2.7, 0, 0.3, 0.36, 1.1, '#d9b06a');
  b.box(0, 3.1, 0, 0.42, 0.42, 0.42, '#ffd98c', { glow: 1 });
  return b.build();
}

const HIGH = 6.5; // hauteur de vol
const BOWS = 6;
const SIZE = 1.75;

// Une ficelle légèrement détendue.
function twine(w, from, to, sag, alpha = 0.75) {
  let p = from;
  for (let i = 1; i <= 6; i++) {
    const k = i / 6;
    const q = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * sag, from[2] + (to[2] - from[2]) * k];
    w.ribbons.quad([p[0] - 0.12, p[1], p[2]], [p[0] + 0.12, p[1], p[2]], [q[0] + 0.12, q[1], q[2]], [q[0] - 0.12, q[1], q[2]], CREAM, alpha, alpha);
    p = q;
  }
}

export const cerfs = {
  draw(w, night, g, dt) {
    const t = w.time;
    night.kites.forEach((k, i) => {
      const look = SAILS[i % SAILS.length];
      const kite = (g.parts[i * 2] ??= w.add(new Mesh(w.model(`cerf-volant-${i % SAILS.length}`, () => kiteModel(look)), w.objMat({ base: 1.7 }))));
      const post = (g.parts[i * 2 + 1] ??= w.add(new Mesh(w.model('tonneau', mooring), w.objMat({ base: 1.5 }))));
      const foot = w.pose(post, { x: k.post.x, y: k.post.y, h: k.id });
      const free = k.state === 'libre';
      const ready = free && k.rest <= 0;
      const wind = free ? w.breeze.a + Math.sin(t * 0.8 + i) * 0.35 : k.h;
      const y = HIGH + Math.sin(t * 1.7 + i * 2) * 0.5 + (free ? 0 : 1.5);
      kite.position.set(k.x, y, k.y);
      kite.rotation.order = 'YXZ';
      kite.rotation.set(Math.sin(t * 2.6 + i) * 0.18, -wind, 0.42 + Math.sin(t * 2.1 + i) * 0.08);
      kite.scale.setScalar(SIZE + (k.held > 0 ? 0.25 * Math.sin(t * 40) * k.held : 0));
      // La queue ondule derrière lui, un nœud tous les pas.
      const [c, n] = [Math.cos(wind), Math.sin(wind)];
      const back = 3 * SIZE * 0.9;
      let last = [k.x - c * back, y - 2.3, k.y - n * back];
      for (let j = 1; j <= BOWS; j++) {
        const off = Math.sin(t * 5 - j * 0.9 + i) * 0.34 * j;
        const far = back + j * 1.5;
        const p = [k.x - c * far - n * off, y - 2.3 - j * 0.35 + Math.cos(t * 4 - j) * 0.15, k.y - n * far + c * off];
        w.ribbons.quad([last[0] + n * 0.11, last[1], last[2] - c * 0.11], [last[0] - n * 0.11, last[1], last[2] + c * 0.11], [p[0] - n * 0.11, p[1], p[2] + c * 0.11], [p[0] + n * 0.11, p[1], p[2] - c * 0.11], CREAM, 0.9, 0.9);
        const col = arr(look[j % 2]);
        for (const s of [-1, 1]) w.ribbons.quad([p[0], p[1], p[2]], [p[0] - n * s * 0.95 + c * 0.5, p[1] + 0.12, p[2] + c * s * 0.95 + n * 0.5], [p[0] - n * s * 0.8, p[1], p[2] + c * s * 0.8], [p[0] - n * s * 0.95 - c * 0.5, p[1] - 0.12, p[2] + c * s * 0.95 - n * 0.5], col, 0.95, 0.95);
        last = p;
      }
      const s = k.ship && night.ships.find((o) => o.id === k.ship);
      if (k.state === 'tire' && s) twine(w, [s.x + Math.cos(s.h) * s.r, 2.4 + (s.alt ?? 0) * 4.4, s.y + Math.sin(s.h) * s.r], [k.x, y - 0.1, k.y], 0.7, 0.95);
      else if (free) twine(w, [k.post.x, foot + 2.8, k.post.y], [k.x, y - 0.1, k.y], 0.4);
      if (ready) {
        w.glow.put(k.post.x, 0.9, k.post.y, 2.6 + ((t * 0.45 + i * 0.2) % 1) * 4, ICE, 0.55 * (1 - ((t * 0.45 + i * 0.2) % 1)), 2);
        w.addSeaGlow(k.post.x, k.post.y, 9, 0.4, arr(look[0]));
      }
      if (k.held > 0) w.glow.put(k.x, 0.9, k.y, 2 + 6 * (1 - k.held / 0.3), CREAM, 0.9, 2);
      if (!free && Math.random() < dt * 9) w.glow.add({ x: k.x + spread(2), y, z: k.y + spread(2), vy: -1, size: 0.6, life: 0.8, color: arr(look[0]), alpha: 0.8 });
    });
  },
  handle(w, g, e) {
    if (e.type === 'envol') {
      w.ring(e.x, e.y, CREAM, 2, 10, 0.6);
      for (let i = 0; i < 8; i++) w.spark(e.x, 5, e.y, GOLD);
    } else if (e.type === 'hale') w.ring(e.x, e.y, GOLD, 2, 8, 0.6);
    else if (e.type === 'ficelle') for (let i = 0; i < 10; i++) w.spark(e.x, 6, e.y, CREAM);
  },
};
