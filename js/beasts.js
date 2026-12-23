// Les monstres et leurs effets : glace, lave. Mêmes règles que models.js.
import { Builder, TAU, shade } from './models.js';
import { makeRng } from './rng.js';

const INK = '#241a38';

export function shadeModel() {
  // Une raie d'ombre : corps plat, ailes ondulantes, deux yeux.
  const b = new Builder();
  const n = 9;
  const at = (i) => {
    const t = i / n;
    const x = 2.6 - t * 7.4;
    const w = 2.7 * Math.sin(Math.min(1, t * 1.45) * Math.PI) ** 0.8 * (1 - t * 0.25) + 0.12;
    return { x, w: i === 0 ? 0.35 : w, h: 1.15 * (1 - t) + 0.15, t };
  };
  for (let i = 0; i < n; i++) {
    const p = at(i);
    const q = at(i + 1);
    for (const s of [-1, 1]) {
      const bend = [[p.t * 1.2, 0], [q.t * 1.2, 0], [q.t * 1.2, 0], [p.t * 1.2, 0]];
      const v = [[p.x, p.h, 0], [q.x, q.h, 0], [q.x, 0.12, s * q.w], [p.x, 0.12, s * p.w]];
      b.tri(v[0], v[1], v[2], i % 2 ? INK : '#2f2348', 0, [bend[0], bend[1], bend[2]]);
      b.tri(v[0], v[2], v[3], i % 2 ? '#2f2348' : INK, 0, [bend[0], bend[2], bend[3]]);
    }
  }
  for (const s of [-1, 1]) b.box(1.7, 0.95, s * 0.62, 0.6, 0.42, 0.42, '#ff5d6c', { glow: 1 });
  return b.build();
}

export function tentacleModel(arms = 6) {
  const b = new Builder();
  const n = 9;
  const seg = 5;
  for (let k = 0; k < arms; k++) {
    const a0 = (k / arms) * TAU + 0.3;
    const len = 8.6 + (k % 2) * 1.8;
    const ring = (i) => {
      const t = i / n;
      const r = 0.82 * (1 - t) ** 0.8 + 0.1;
      return Array.from({ length: seg }, (_, j) => {
        const a = (j / seg) * TAU;
        return [Math.cos(a0) * 1.7 + Math.cos(a) * r, t * len - 1.5, Math.sin(a0) * 1.7 + Math.sin(a) * r];
      });
    };
    for (let i = 0; i < n; i++) {
      const p = ring(i);
      const q = ring(i + 1);
      const bp = [i / n, a0];
      const bq = [(i + 1) / n, a0];
      for (let j = 0; j < seg; j++) {
        const m = (j + 1) % seg;
        const c = j === 0 ? '#e58aa0' : i % 2 ? '#7a3558' : '#8d4166';
        b.tri(p[j], p[m], q[m], c, 0, [bp, bp, bq]);
        b.tri(p[j], q[m], q[j], c, 0, [bp, bq, bq]);
      }
    }
  }
  return b.build();
}

export function mothModel() {
  const b = new Builder();
  b.box(0, -0.15, 0, 1.5, 0.35, 0.35, '#d9cba8');
  b.box(0.75, -0.15, 0, 0.35, 0.4, 0.4, '#f3e7c4');
  for (const s of [-1, 1]) {
    const w = [1, 0];
    b.tri([0.6, 0, 0], [0.9, 0, s * 2.0], [-0.4, 0, s * 1.5], '#efe0b6', 0.25, [[0, 0], w, w]);
    b.tri([0.4, 0, 0], [-0.4, 0, s * 1.5], [-1.2, 0, s * 0.9], '#c9b184', 0.2, [[0, 0], w, w]);
    b.box(0.3, 0.02, s * 1.2, 0.35, 0.03, 0.35, '#8a5a4a');
  }
  return b.build();
}

// L'œil d'un maître : allumé, ou clos sous sa paupière quand il dort.
function eye(b, x, y, z, w, h, d, color, asleep, lid) {
  if (!asleep) return b.box(x, y, z, w, h, d, color, { glow: 1 });
  b.box(x, y, z, w * 1.1, h, d, lid);
  b.box(x, y + h * 0.16, z + Math.sign(z) * d * 0.08, w * 1.16, h * 0.16, d, '#16242c');
}

export function leviathanHead(asleep = false) {
  const b = new Builder();
  const skin = '#2f5a58';
  const dark = '#1f3f42';
  // Mâchoire supérieure, inférieure, crête et cornes
  b.lathe(0, 0, [{ y: -1.6, r: 2.6, color: dark }, { y: 0.6, r: 3.1, color: skin }, { y: 2.2, r: 2.5, color: '#3c716a' }, { y: 3.2, r: 1.2, color: '#4b867a' }], 9, { squash: 0.86 });
  b.box(3.6, 0.7, 0, 4.4, 1.5, 3.2, skin, { top: 0.72, shift: -0.3, topColor: '#3c716a' });
  b.box(3.2, -1.1, 0, 3.8, 0.9, 2.7, '#b7c7a0', { top: 1.05 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(1.9 + i * 0.85, -0.1, s * 1.35, 0.34, 0.85, 0.3, '#f6f0dc', { top: 0.3 });
  for (const s of [-1, 1]) {
    eye(b, 1.7, 1.7, s * 1.75, 1.0, 0.8, 0.5, '#ffcf4a', asleep, '#3c716a');
    b.tri([-0.4, 2.4, s * 1.4], [0.8, 2.6, s * 1.5], [-3.4, 5.2, s * 3.2], '#d9cfae');
    b.tri([0.8, 2.6, s * 1.5], [0.0, 2.2, s * 2.1], [-3.4, 5.2, s * 3.2], '#bfb48f');
    b.tri([0.0, 2.2, s * 2.1], [-0.4, 2.4, s * 1.4], [-3.4, 5.2, s * 3.2], '#a89d7c');
    b.tri([-0.6, 0.6, s * 2.4], [-1.2, -0.8, s * 2.4], [-3.4, 0.6, s * 5.0], '#6fb09a');
  }
  b.tri([1.8, 2.6, 0.12], [-2.6, 2.6, 0.12], [-1.8, 5.0, 0], '#6fb09a');
  b.tri([-2.6, 2.6, -0.12], [1.8, 2.6, -0.12], [-1.8, 5.0, 0], '#5a9a86');
  return b.build();
}

export function leviathanSegment() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -2.0, r: 1.5, color: '#1f3f42' }, { y: -0.6, r: 2.35, color: '#274d4e' }, { y: 0.9, r: 2.3, color: '#2f5a58' }, { y: 2.1, r: 1.4, color: '#3c716a' }, { y: 2.5, r: 0.5, color: '#4b867a' }], 8);
  b.tri([1.0, 2.2, 0.12], [-1.4, 2.2, 0.12], [-1.4, 4.0, 0], '#6fb09a');
  b.tri([-1.4, 2.2, -0.12], [1.0, 2.2, -0.12], [-1.4, 4.0, 0], '#5a9a86');
  return b.build();
}

// --- La Banquise -------------------------------------------------------------------

// Un cristal : deux pointes le long de l'axe donné.
function shard(b, [x, y, z], [dx, dy, dz], r, color, glow = 0) {
  const len = Math.hypot(dx, dy, dz);
  const [ux, uy, uz] = [dx / len, dy / len, dz / len];
  const side = Math.abs(uy) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  const p = [uy * side[2] - uz * side[1], uz * side[0] - ux * side[2], ux * side[1] - uy * side[0]];
  const pl = Math.hypot(...p);
  const [px, py, pz] = p.map((v) => v / pl);
  const [qx, qy, qz] = [uy * pz - uz * py, uz * px - ux * pz, ux * py - uy * px];
  const mid = 0.38;
  const ring = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * TAU;
    const c = Math.cos(a) * r;
    const s = Math.sin(a) * r;
    return [x + dx * mid + px * c + qx * s, y + dy * mid + py * c + qy * s, z + dz * mid + pz * c + qz * s];
  });
  ring.forEach((v, i) => {
    const w = ring[(i + 1) % 5];
    b.tri([x, y, z], w, v, shade(color, 0.72 + 0.1 * (i % 2)), glow);
    b.tri(v, w, [x + dx, y + dy, z + dz], shade(color, 0.92 + 0.12 * (i % 3)), glow);
  });
}

export function iceberg(shape) {
  // Rayon 1 : la taille suit la fonte.
  const b = new Builder();
  const rand = makeRng(shape + 3);
  const tilt = rand() * TAU;
  b.lathe(0, 0, [
    { y: -1.0, r: 1.12, color: '#5fa3c4' }, { y: 0.05, r: 1.0, color: '#8fcfe2' }, { y: 0.2, r: 0.92, color: '#d9f1f8' },
    { y: 0.42, r: 0.72, color: '#c3e6f1' }, { y: 0.5, r: 0.5, color: '#f3fbfe' },
  ], 9, { noise: 0.13, rand, turn: tilt });
  const peaks = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < peaks; i++) {
    const a = tilt + (i / peaks) * TAU + rand() * 0.7;
    const d = i ? 0.42 : 0.12;
    const k = i ? 0.3 : 0.5;
    const h = i ? 0.7 + rand() * 0.3 : 1.15 + rand() * 0.4;
    b.lathe(Math.cos(a) * d, Math.sin(a) * d, [
      { y: 0.25, r: k, color: '#b3dcec' }, { y: h * 0.55, r: k * 0.62, color: '#dff3fa' }, { y: h, r: k * 0.1, color: '#ffffff' },
    ], 6, { noise: 0.16, rand, turn: a });
  }
  return b.build();
}

// La gangue qui prend un navire : des cristaux tout autour d'une coque de rayon 1.
export function frostModel() {
  const b = new Builder();
  const rand = makeRng(11);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const at = [Math.cos(a) * 1.75, -0.15, Math.sin(a) * 0.95];
    shard(b, at, [Math.cos(a) * rand.range(0.1, 0.5), rand.range(0.7, 1.7), Math.sin(a) * rand.range(0.1, 0.4)], rand.range(0.22, 0.38), i % 3 ? '#a9e0f4' : '#e8f9ff', 0.25);
  }
  return b.build();
}

export function givreModel() {
  const b = new Builder();
  shard(b, [0, -0.6, 0], [0, 3.4, 0], 0.85, '#bfeeff', 0.35);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    shard(b, [Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5], [Math.cos(a) * 2.1, 0.9 + (i % 2) * 0.7, Math.sin(a) * 2.1], 0.34, i % 2 ? '#7fd0f0' : '#d8f6ff', 0.3);
  }
  for (const s of [-1, 1]) b.box(0.72, 0.95, s * 0.34, 0.3, 0.42, 0.24, '#1c3f78', { glow: 1 });
  return b.build();
}

export function narwhalModel() {
  const b = new Builder();
  b.loft([
    { x: -3.4, y: 0.0, h: 0.12, w: 0.14, color: '#6f86a0' }, { x: -2.2, y: 0.05, h: 0.45, w: 0.5, color: '#7f97b0' },
    { x: -0.4, y: 0.15, h: 0.85, w: 0.95, color: '#8fa6bd' }, { x: 1.4, y: 0.2, h: 0.85, w: 0.9, color: '#9db3c8' },
    { x: 2.4, y: 0.15, h: 0.55, w: 0.55, color: '#a9bfd2' }, { x: 2.9, y: 0.1, h: 0.12, w: 0.14, color: '#a9bfd2' },
  ], 8, { belly: '#e6eef4' });
  shard(b, [2.6, 0.25, 0], [4.6, 0.75, 0], 0.2, '#fff3d2', 0.25);
  for (const s of [-1, 1]) {
    b.tri([-3.1, 0.05, 0], [-4.5, 0.1, s * 1.5], [-3.7, 0.05, 0], '#61788f');
    b.tri([0.9, -0.1, s * 0.8], [-0.3, -0.25, s * 2.0], [0.0, -0.1, s * 0.8], '#6f86a0');
    b.box(2.0, 0.45, s * 0.6, 0.2, 0.2, 0.12, '#12202e');
  }
  return b.build();
}

export function whaleModel(asleep = false, iris = '#ff6a52') {
  // La Baleine blanche, longue de seize unités, couturée de vieilles cicatrices.
  const b = new Builder();
  b.loft([
    { x: -8.6, y: 0.2, h: 0.3, w: 0.5, color: '#b9c9d3' }, { x: -6.4, y: 0.1, h: 1.0, w: 1.2, color: '#c6d5de' },
    { x: -3.4, y: 0.2, h: 2.2, w: 2.5, color: '#d6e2e9' }, { x: 0.2, y: 0.5, h: 3.1, w: 3.4, color: '#e6eef2' },
    { x: 3.4, y: 0.7, h: 3.3, w: 3.4, color: '#eff5f7' }, { x: 6.2, y: 0.7, h: 3.0, w: 2.9, color: '#e8f0f4' },
    { x: 7.6, y: 0.6, h: 2.0, w: 2.0, color: '#dbe6ec' }, { x: 8.0, y: 0.5, h: 0.3, w: 0.4, color: '#dbe6ec' },
  ], 12, { belly: '#a9bcc8' });
  // Mâchoire
  b.loft([{ x: 1.4, y: -1.7, h: 0.4, w: 1.0, color: '#b4c5d0' }, { x: 5.4, y: -1.5, h: 0.6, w: 1.5, color: '#c6d5de' }, { x: 8.3, y: -1.0, h: 0.25, w: 0.6, color: '#c6d5de' }], 7);
  for (const s of [-1, 1]) {
    // La ligne de la bouche, qui fend le flanc
    b.quad([1.6, -0.25, s * 3.36], [5.2, -0.6, s * 3.0], [5.2, -0.3, s * 3.02], [1.6, 0.05, s * 3.4], '#4a6074');
    b.quad([5.2, -0.6, s * 3.0], [7.7, -0.3, s * 1.95], [7.7, -0.05, s * 1.98], [5.2, -0.3, s * 3.02], '#4a6074');
  }
  for (const s of [-1, 1]) {
    // Queue et nageoires
    b.tri([-8.0, 0.3, 0], [-11.4, 0.8, s * 4.4], [-9.6, 0.4, 0], '#b4c5d0');
    b.tri([-8.0, 0.3, 0], [-9.6, 0.7, s * 4.0], [-11.4, 0.8, s * 4.4], '#c6d5de');
    b.tri([2.6, -0.6, s * 3.0], [-0.4, -1.4, s * 6.2], [0.2, -0.8, s * 3.0], '#b9c9d3');
    if (!asleep) b.box(3.9, 1.1, s * 3.2, 0.9, 0.7, 0.4, '#22303e');
    eye(b, 4.0, 1.2, s * 3.32, 0.6, 0.48, 0.36, iris, asleep, '#c6d5de');
    for (let i = 0; i < 3; i++) b.box(5.0 - i * 0.9, 1.5 + i * 0.35, s * (2.55 + i * 0.25), 1.5, 0.12, 0.2, '#8fa3b1');
  }
  // Vieux harpons et glace sur le dos
  shard(b, [-0.8, 3.3, 0.8], [-1.6, 2.6, 0.9], 0.12, '#6f5a48');
  shard(b, [1.6, 3.6, -0.9], [-0.9, 2.9, -0.9], 0.12, '#6f5a48');
  for (const [x, z, r] of [[4.4, 0.4, 0.8], [2.6, -0.9, 0.7], [-2.6, 0.5, 0.6], [-4.6, -0.3, 0.45]]) shard(b, [x, 2.4, z], [-0.7, 2.3, z * 0.6], r, '#a9e2f6', 0.12);
  return b.build();
}

// --- L'Archipel de feu -----------------------------------------------------------------

export function pirateModel() {
  const b = new Builder();
  b.hull(9.6, 3.2, -1.0, 1.0, { side: '#2b2129', stripe: '#7a1f2b', bottom: '#191318', floor: '#6d4c37', bow: 0.75, sheer: 1.3, rail: 0.3 });
  b.box(-3.3, 1.4, 0, 2.2, 1.2, 2.6, '#3a2c34', { top: 0.92 });
  for (const s of [-1, 1]) {
    b.box(-3.3, 1.8, s * 1.3, 1.1, 0.45, 0.08, '#ff7a4a', { glow: 1 });
    for (const x of [-1.2, 0.4, 2.0]) b.box(x, 0.72, s * 1.5, 0.4, 0.3, 0.7, '#0f0c10');
  }
  for (const [x, h, w] of [[0.4, 6.6, 3.0], [3.0, 5.0, 2.2]]) {
    b.pole(x, 1.0, 0, h + 1.4, 0.13, '#4a3428');
    b.quad([x + 0.1, 2.1, -w * 0.72], [x + 0.1, 2.1, w * 0.72], [x + 0.75, 2.1 + h * 0.5, w * 0.8], [x + 0.75, 2.1 + h * 0.5, -w * 0.8], '#231b26');
    b.quad([x + 0.75, 2.1 + h * 0.5, -w * 0.8], [x + 0.75, 2.1 + h * 0.5, w * 0.8], [x + 0.1, 2.1 + h * 0.86, w * 0.55], [x + 0.1, 2.1 + h * 0.86, -w * 0.55], '#1a141d');
    b.box(x, 2.0, 0, 0.16, 0.16, w * 1.6, '#4a3428');
    b.box(x, 2.1 + h * 0.86, 0, 0.16, 0.16, w * 1.3, '#4a3428');
  }
  // Tête de mort sur la grand-voile
  b.box(1.28, 4.6, 0, 0.12, 1.1, 1.2, '#efe6d2', { top: 0.9 });
  b.box(1.3, 4.1, 0, 0.12, 0.55, 0.7, '#efe6d2');
  for (const s of [-1, 1]) b.box(1.37, 5.0, s * 0.3, 0.1, 0.32, 0.3, '#1a141d');
  b.box(-4.5, 2.7, 0, 0.5, 0.6, 0.5, '#ff5b49', { glow: 1 });
  return b.build();
}

export function jellyModel() {
  // `bend.x` : souplesse. L'ombrelle bat, les filaments traînent.
  const b = new Builder();
  const seg = 12;
  const rings = [[1.75, 0.35], [1.55, 1.15], [0.95, 1.75], [0.32, 2.0]].map(([r, y], k) => Array.from({ length: seg }, (_, i) => {
    const a = (i / seg) * TAU;
    const w = k === 0 && i % 2 ? 0.86 : 1;
    return [Math.cos(a) * r * w, y - (k === 0 && i % 2 ? 0.22 : 0), Math.sin(a) * r * w];
  }));
  for (let k = 0; k < 3; k++) for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    const c = i % 2 ? '#ff8fc7' : '#d86ae0';
    const m = [[1 - k / 3, 0], [1 - k / 3, 0], [1 - (k + 1) / 3, 0], [1 - (k + 1) / 3, 0]];
    b.tri(rings[k][i], rings[k][j], rings[k + 1][j], shade(c, 0.8 + k * 0.12), 0.45, [m[0], m[1], m[2]]);
    b.tri(rings[k][i], rings[k + 1][j], rings[k + 1][i], shade(c, 0.8 + k * 0.12), 0.45, [m[0], m[2], m[3]]);
  }
  for (let i = 0; i < seg; i++) b.tri(rings[3][i], rings[3][(i + 1) % seg], [0, 2.08, 0], '#ffd3ee', 0.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = 1.05;
    for (let k = 0; k < 3; k++) {
      const [d0, d1] = [k * 0.95, (k + 1) * 0.95];
      const w = 0.24 * (1 - k / 3.6);
      b.tri([c * (r + d0) - s * w, 0.75, s * (r + d0) + c * w], [c * (r + d0) + s * w, 0.75, s * (r + d0) - c * w], [c * (r + d1), 0.7, s * (r + d1)], k % 2 ? '#ff9fd0' : '#c98cff', 0.7, [[1 + k, a], [1 + k, a], [2 + k, a]]);
    }
  }
  return b.build();
}

export function turtleModel(asleep = false) {
  // La carapace, avec son volcan ; le cratère a son propre modèle pour pouvoir s'allumer.
  const b = new Builder();
  const rand = makeRng(21);
  b.lathe(0, 0, [
    { y: -1.2, r: 6.2, color: '#4f4a36' }, { y: 0.4, r: 6.6, color: '#5d5a3c' }, { y: 1.0, r: 6.1, color: '#41553a' },
    { y: 2.3, r: 4.9, color: '#4c6440' }, { y: 3.2, r: 3.3, color: '#5a4a48' }, { y: 5.0, r: 2.2, color: '#4a3a42' }, { y: 6.4, r: 1.5, color: '#3a2d36' },
  ], 13, { noise: 0.06, rand, cap: false });
  // Coulées figées
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    b.quad([c * 1.55 - s * 0.2, 6.35, s * 1.55 + c * 0.2], [c * 1.55 + s * 0.2, 6.35, s * 1.55 - c * 0.2], [c * 3.5 + s * 0.42, 3.25, s * 3.5 - c * 0.42], [c * 3.5 - s * 0.42, 3.25, s * 3.5 + c * 0.42], '#ff7a2e', 0.85);
  }
  // Tête
  b.loft([
    { x: 5.2, y: 0.6, h: 1.0, w: 1.1, color: '#6d7a4a' }, { x: 7.4, y: 1.0, h: 1.25, w: 1.35, color: '#7a8a52' },
    { x: 9.2, y: 1.1, h: 1.1, w: 1.15, color: '#86965a' }, { x: 10.2, y: 0.8, h: 0.3, w: 0.35, color: '#c9b98a' },
  ], 8, { belly: '#c9b98a' });
  for (const s of [-1, 1]) {
    eye(b, 8.7, 1.5, s * 0.95, 0.5, 0.45, 0.35, '#ffb03a', asleep, '#6fa04c');
    for (const [x, len, w] of [[3.6, 5.2, 2.0], [-4.4, 3.4, 1.5]]) {
      // Le bout des nageoires bat, l'épaule reste contre la carapace.
      const [tip, mid] = [[0.16, 0], [0.12, 0]];
      b.tri([x + w * 0.7, 1.0, s * 4.6], [x - w * 1.4, 0.7, s * (5.2 + len)], [x - w * 0.9, 1.0, s * 4.4], '#6d7a4a', 0, [[0, 0], tip, [0, 0]]);
      b.tri([x + w * 0.7, 1.0, s * 4.6], [x + w * 0.2, 0.8, s * (4.6 + len)], [x - w * 1.4, 0.7, s * (5.2 + len)], '#7a8a52', 0, [[0, 0], mid, tip]);
    }
  }
  b.tri([-6.0, 0.4, 0.5], [-6.0, 0.4, -0.5], [-8.2, 0.1, 0], '#6d7a4a');
  // Quelques palmiers y ont poussé
  for (const [x, z] of [[-3.2, 2.6], [1.6, -3.9], [-1.4, -4.2]]) {
    b.box(x, 1.6, z, 0.28, 2.6, 0.28, '#7d5a3c');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      b.tri([x, 4.2, z], [x + Math.cos(a) * 1.7, 3.6, z + Math.sin(a) * 1.7], [x + Math.cos(a + 0.5) * 0.7, 4.0, z + Math.sin(a + 0.5) * 0.7], i % 2 ? '#4f8a45' : '#639c4c');
    }
  }
  return b.build();
}

export function craterModel() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: 5.6, r: 0.9, color: '#ffd36a', glow: 1 }, { y: 6.45, r: 1.5, color: '#ff6a2a', glow: 1 }], 13, { cap: false });
  b.lathe(0, 0, [{ y: 5.5, r: 1.3, color: '#fff0b0', glow: 1 }, { y: 5.7, r: 0.4, color: '#ffffff', glow: 1 }], 13);
  return b.build();
}

export function lavaRock() {
  const b = new Builder();
  const rand = makeRng(5);
  b.lathe(0, 0, [{ y: -1, r: 0.3, color: '#ffcf5a', glow: 1 }, { y: -0.4, r: 1.0, color: '#ff7a2e', glow: 0.9 }, { y: 0.4, r: 0.95, color: '#5a2a2a', glow: 0.3 }, { y: 1, r: 0.3, color: '#3a2328' }], 7, { noise: 0.18, rand });
  return b.build();
}

// --- À l'horizon -----------------------------------------------------------------------

export function volcano() {
  const b = new Builder();
  const rand = makeRng(9);
  b.lathe(0, 0, [
    { y: -4, r: 78, color: '#2c2333' }, { y: 8, r: 58, color: '#352a3b' }, { y: 26, r: 34, color: '#3d2f3f' },
    { y: 46, r: 17, color: '#45333f' }, { y: 58, r: 10, color: '#54363c' }, { y: 60, r: 8.5, color: '#ff8a3a', glow: 1 }, { y: 57, r: 5, color: '#ffd98a', glow: 1 },
  ], 15, { noise: 0.1, rand });
  for (const [a, w] of [[0.9, 1.5], [1.7, 1.1], [2.35, 1.3]]) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let prev = null;
    for (const [r, y] of [[9.6, 59], [18.5, 46], [36, 26.5], [55, 11]]) {
      const bend = Math.sin(r * 0.21) * 1.6;
      const p = [[c * r - s * (bend - w), y, s * r + c * (bend - w)], [c * r - s * (bend + w), y, s * r + c * (bend + w)]];
      if (prev) b.quad(prev[0], prev[1], p[1], p[0], '#ff6a2a', 0.95);
      prev = p;
    }
  }
  return b.build();
}

export function iceCliffs() {
  const b = new Builder();
  const rand = makeRng(4);
  for (let i = 0; i < 26; i++) {
    const a = -2.6 + (i / 26) * 4.4 + rand.range(-0.05, 0.05);
    const d = rand.range(230, 330);
    const r = rand.range(12, 30);
    const h = rand.range(8, 30);
    b.lathe(Math.cos(a - 0.9) * d, Math.sin(a - 0.9) * d, [
      { y: -3, r: r * 1.1, color: '#4f8fb0' }, { y: h * 0.55, r: r * 0.9, color: '#9fd0e2' }, { y: h * 0.8, r: r * 0.7, color: '#d4edf5' }, { y: h, r: r * 0.25, color: '#f4fbfe' },
    ], 7, { noise: 0.2, rand, turn: a });
  }
  return b.build();
}

// --- Le Bout du monde ----------------------------------------------------------------

export function magpieModel() {
  // Une pie : dos noir, ventre blanc, longue queue bleue.
  const b = new Builder();
  b.loft([
    { x: -1.3, y: 0.05, h: 0.12, w: 0.14, color: '#1b1b30' }, { x: -0.7, h: 0.4, w: 0.42, color: '#1b1b30' }, { x: 0.35, h: 0.5, w: 0.5, color: '#23233c' },
    { x: 1.0, y: 0.18, h: 0.38, w: 0.36, color: '#1b1b30' }, { x: 1.45, y: 0.22, h: 0.16, w: 0.16, color: '#1b1b30' },
  ], 7, { belly: '#f4f1fb' });
  b.tri([1.4, 0.34, 0.12], [1.4, 0.34, -0.12], [2.05, 0.14, 0], '#f2c14e');
  b.tri([1.4, 0.1, -0.12], [1.4, 0.1, 0.12], [2.05, 0.14, 0], '#d9a23c');
  for (const s of [-1, 1]) {
    b.box(1.12, 0.3, s * 0.32, 0.16, 0.16, 0.08, '#fff6d8', { glow: 1 });
    b.tri([-1.1, 0.12, s * 0.1], [-1.2, 0.1, s * 0.42], [-3.3, 0.16, s * 0.16], '#3f6fd0');
    b.tri([-1.1, 0.12, 0], [-1.1, 0.12, s * 0.1], [-3.3, 0.16, s * 0.16], '#5a8cf0');
    const w = (k) => [k, 0];
    b.tri([0.7, 0.2, s * 0.3], [0.35, 0.2, s * 1.7], [-0.7, 0.2, s * 0.3], '#f4f1fb', 0, [w(0), w(0.8), w(0)]);
    b.tri([0.35, 0.21, s * 1.7], [0.0, 0.21, s * 2.7], [-0.75, 0.21, s * 1.3], '#4a78dc', 0, [w(0.8), w(1.2), w(0.7)]);
    b.tri([0.35, 0.2, s * 1.7], [-0.75, 0.2, s * 1.3], [-0.7, 0.2, s * 0.3], '#23233c', 0, [w(0.8), w(0.7), w(0)]);
  }
  return b.build();
}

export function starModel() {
  const b = new Builder();
  const at = (i) => {
    const a = (i / 10) * TAU;
    const r = i % 2 ? 0.55 : 1.3;
    return [Math.cos(a) * r, 0, Math.sin(a) * r];
  };
  for (let i = 0; i < 10; i++) for (const y of [0.45, -0.45]) b.tri(at(i), at((i + 1) % 10), [0, y, 0], i % 2 ? '#ffe9a8' : '#ffd15c', 0.85);
  return b.build();
}

// Les pierres d'une porte d'étoiles, en cercle au-dessus de l'eau.
export function gateModel() {
  const b = new Builder();
  const rand = makeRng(12);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    b.place([Math.cos(a) * 4.3, 0.5 + (i % 3) * 0.18, Math.sin(a) * 4.3], a, () => {
      b.lathe(0, 0, [{ y: -0.7, r: 0.12, color: '#5d5784' }, { y: 0, r: 0.62, color: '#8a84b4' }, { y: 0.8, r: 0.5, color: '#c4c0e4' }, { y: 1.3, r: 0.1, color: '#efeaff' }], 5, { noise: 0.2, rand });
      b.box(-0.62, 0.05, 0, 0.1, 0.5, 0.3, '#fff4d0', { glow: 1 });
    });
  }
  return b.build();
}

export function darkTower() {
  // Le reflet noir du phare : la même silhouette, tordue et couronnée d'épines.
  const b = new Builder();
  const rand = makeRng(21);
  b.lathe(0, 0, [{ y: -2.5, r: 6.4, color: '#0d0a18' }, { y: 0.6, r: 5.2, color: '#171226' }, { y: 2.4, r: 3.9, color: '#211a34' }, { y: 3.4, r: 2.9, color: '#2b2242' }], 11, { noise: 0.16, rand });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    const d = 4.3 + (i % 2);
    shard(b, [Math.cos(a) * d, -0.6, Math.sin(a) * d], [Math.cos(a) * 1.6, 3.4 + (i % 3), Math.sin(a) * 1.6], 0.75, i % 2 ? '#1c1530' : '#2a2044');
  }
  const rings = [];
  for (let i = 0; i <= 6; i++) rings.push({ y: 3 + i * 2, r: 2.5 - i * 0.17 + (i % 2) * 0.22, color: i % 2 ? '#1a1430' : '#3a2c5e' });
  b.lathe(0, 0, rings, 9, { turn: 0.2 });
  for (const [y, a] of [[6, 1.3], [9.4, 1.9], [12.4, 1.2]]) b.place([Math.cos(a) * 2.25, y, Math.sin(a) * 2.25], a, () => b.box(0, 0, 0, 0.2, 1.1, 0.35, '#b98aff', { glow: 1 }));
  b.lathe(0, 0, [{ y: 14.9, r: 1.6, color: '#120e20' }, { y: 15.4, r: 2.9, color: '#2b2242' }, { y: 15.7, r: 2.7, color: '#382c56' }], 9);
  b.lathe(0, 0, [{ y: 15.7, r: 1.35, color: '#6a3cff', glow: 1 }, { y: 16.8, r: 1.6, color: '#c79bff', glow: 1 }, { y: 18, r: 1.2, color: '#120e20' }], 8);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    shard(b, [Math.cos(a) * 1.9, 15.6, Math.sin(a) * 1.9], [Math.cos(a) * 1.5, 5.4 + (i % 2) * 1.2, Math.sin(a) * 1.5], 0.42, i % 2 ? '#241b3c' : '#382c56');
  }
  return b.build();
}

export function brazier() {
  const b = new Builder();
  const rand = makeRng(17);
  b.lathe(0, 0, [{ y: -2, r: 3.1, color: '#3a3552' }, { y: 0.4, r: 2.5, color: '#6d678c' }, { y: 1.1, r: 1.5, color: '#9b96b6' }], 8, { noise: 0.14, rand });
  b.lathe(0, 0, [{ y: 1, r: 0.75, color: '#6d5a3a' }, { y: 2.2, r: 0.6, color: '#8f7440' }, { y: 3.2, r: 1.7, color: '#c99a3c' }, { y: 3.5, r: 1.6, color: '#3a2a2a' }, { y: 3.3, r: 0.4, color: '#241c28' }], 8);
  return b.build();
}

// Des rochers en suspens au-delà du bord, avec des épaves dessus.
export function worldEdge() {
  const b = new Builder();
  const rand = makeRng(15);
  for (let i = 0; i < 17; i++) {
    const a = -2.75 + (i / 17) * 4.6 + rand.range(-0.08, 0.08);
    const d = rand.range(205, 330);
    const r = rand.range(6, 17);
    const y = rand.range(-6, 52);
    b.place([Math.cos(a - 0.9) * d, y, Math.sin(a - 0.9) * d], a, () => {
      b.lathe(0, 0, [
        { y: -r * 1.9, r: r * 0.08, color: '#1d1938' }, { y: -r * 0.9, r: r * 0.5, color: '#2a2550' }, { y: 0, r, color: '#48427a' }, { y: r * 0.16, r: r * 0.86, color: '#7a74ae' }, { y: r * 0.24, r: r * 0.3, color: '#9c96cc' },
      ], 8, { noise: 0.16, rand });
      if (i % 3 === 0) b.place([0, r * 0.2, 0], 0.6, () => {
        b.hull(r * 1.2, r * 0.42, 0, r * 0.3, { side: '#3b3358', stripe: '#574c7a', bottom: '#241f3c', floor: '#2f2848' });
        b.pole(r * 0.05, r * 0.3, 0, r * 0.9, r * 0.02, '#574c7a');
        b.box(r * 0.4, r * 0.55, 0, r * 0.07, r * 0.09, r * 0.07, '#7dffc8', { glow: 1 });
      });
      else if (i % 3 === 1) shard(b, [0, 0, 0], [r * 0.1, r * 1.3, 0], r * 0.22, '#8f86c8', 0.15);
    });
  }
  return b.build();
}
