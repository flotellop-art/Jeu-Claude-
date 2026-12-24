// L'image des grandes nuits : traces de plancton, lampions, feu d'artifice, baleines, convois.
// `w` est le monde (scene.js), `g` ce que cette nuit garde d'une image à l'autre : ses objets à retirer sont dans `g.parts`.
import { Mesh, DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { waveAt } from './shaders.js';
import { arr, CREAM, FOAM, GOLD, ICE, PINK, SKY, WARM } from './fx.js';
import { CANDLE, GLOW_R, LEAP, TRAIL_TIME } from './specials.js';
import { bal } from './ball.js';
import { manege } from './carousel.js';
import { cerfs, floraison } from './nativeview.js';
import { famille } from './familyview.js';
import { retour } from './sleepers.js';
import { veillee } from './veilleeview.js';
import { lamparo, vivier } from './lamparoview.js';
import { puree } from './fogview.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const spread = (k) => (Math.random() - 0.5) * k;
export const PLANKTON = arr('#5ff0dc');

// --- Modèles -------------------------------------------------------------------------------

const PAPERS = ['#e8503a', '#f0a53c', '#d8588c', '#5a9ad8'];

// Un lampion de papier sur son flotteur, éteint ou allumé.
// `lids` : ses deux cercles de bois. `dim` : la clarté du papier éteint.
export function lampionModel(color, lit, dim = 0.55, lids = '#2c2320') {
  const b = new Builder();
  const paper = lit ? color : shade(color, dim);
  b.lathe(0, 0, [{ y: -0.5, r: 1.5, color: '#7a5a3c' }, { y: 0.35, r: 1.7, color: '#a07a50' }, { y: 0.4, r: 0.8, color: '#a07a50' }], 9);
  b.glow = lit ? 0.85 : 0;
  b.lathe(0, 0, [{ y: 0.7, r: 0.85, color: paper }, { y: 1.3, r: 1.35, color: paper }, { y: 2.3, r: 1.5, color: paper }, { y: 3.2, r: 1.25, color: paper }, { y: 3.7, r: 0.75, color: paper }], 10);
  b.glow = 0;
  for (const y of [0.62, 3.66]) b.lathe(0, 0, [{ y, r: 0.92, color: lids }, { y: y + 0.18, r: 0.92, color: lids }], 10);
  // Les cercles de bambou
  for (const [y, r] of [[1.3, 1.38], [1.8, 1.47], [2.3, 1.53], [2.8, 1.42]]) b.lathe(0, 0, [{ y: y - 0.04, r, color: lit ? '#ffe2a8' : '#5a4636' }, { y: y + 0.04, r, color: lit ? '#ffe2a8' : '#5a4636' }], 10, { cap: false });
  b.pole(0, 3.8, 0, 0.7, 0.07, '#2c2320');
  return b.build();
}

// Une baleine à bosse : dos sombre, ventre pâle, longues nageoires blanches.
function humpback() {
  const b = new Builder();
  b.loft([
    { x: -7.6, y: 0.2, h: 0.25, w: 0.4, color: '#22333f' }, { x: -5.4, y: 0.1, h: 0.8, w: 0.95, color: '#283c4a' },
    { x: -2.8, y: 0.2, h: 1.8, w: 2.0, color: '#314956' }, { x: 0.4, y: 0.3, h: 2.5, w: 2.8, color: '#3a5563' },
    { x: 3.2, y: 0.3, h: 2.4, w: 2.7, color: '#3a5563' }, { x: 5.6, y: 0.2, h: 1.7, w: 2.0, color: '#314956' },
    { x: 7.4, y: 0.1, h: 0.9, w: 1.2, color: '#283c4a' }, { x: 8.0, y: 0.0, h: 0.25, w: 0.5, color: '#283c4a' },
  ], 12, { belly: '#dfeaea' });
  // La bosse, et les plis de la gorge
  b.tri([-1.0, 2.5, 0], [-3.4, 2.1, 0.25], [-2.5, 3.3, 0], '#22333f');
  b.tri([-1.0, 2.5, 0], [-2.5, 3.3, 0], [-3.4, 2.1, -0.25], '#283c4a');
  for (let i = 0; i < 5; i++) b.box(7.0 - i * 0.85, 1.3 + i * 0.22, (i % 2 ? 0.4 : -0.4), 0.28, 0.24, 0.28, '#1f3850');
  for (const s of [-1, 1]) {
    // Queue
    b.tri([-7.2, 0.3, 0], [-10.4, 0.7, s * 3.6], [-8.8, 0.35, 0], '#22333f');
    b.tri([-7.2, 0.3, 0], [-8.8, 0.7, s * 3.3], [-10.4, 0.7, s * 3.6], '#4d6b79');
    // Nageoires : aussi longues que le tiers du corps
    b.quad([3.0, -0.6, s * 2.3], [1.4, -0.6, s * 2.3], [-1.9, -0.2, s * 6.0], [-0.7, -0.1, s * 6.3], '#dfeaea');
    b.quad([1.4, -0.7, s * 2.3], [3.0, -0.7, s * 2.3], [-0.7, -0.2, s * 6.3], [-1.9, -0.3, s * 6.0], '#b9cdd2');
    b.quad([2.0, -0.3, s * 2.72], [6.8, -0.35, s * 1.45], [6.8, -0.15, s * 1.5], [2.0, -0.08, s * 2.78], '#1f3850');
    b.box(4.4, 0.35, s * 2.18, 0.5, 0.42, 0.3, '#0f1c28');
    b.box(4.5, 0.48, s * 2.32, 0.18, 0.16, 0.1, '#ffffff', { glow: 0.8 });
  }
  return b.build();
}

// --- Mer de plancton -------------------------------------------------------------------------

const NX = 96;
const GRAIN = 5.6; // rayon d'un point de trace

function paintTrail(w, night, g) {
  const { x: fw, y: fh } = w.seaU.uFieldSize.value;
  const ny = Math.round((NX * fh) / fw);
  if (!g.tex) {
    g.tex = new DataTexture(new Uint8Array(NX * ny * 4), NX, ny, RGBAFormat, UnsignedByteType);
    g.tex.minFilter = g.tex.magFilter = LinearFilter;
    g.tex.wrapS = g.tex.wrapT = ClampToEdgeWrapping;
    w.seaU.uTrail.value = g.tex;
  }
  const { data } = g.tex.image;
  data.fill(0);
  const cell = fw / NX;
  const reach = Math.ceil(GRAIN / cell);
  night.trail.forEach((p, i) => {
    const age = TRAIL_TIME - p.t;
    // Une onde parcourt la trace dans le sens où elle mène.
    const force = clamp01(p.t / 5) * clamp01(age * 5) * (0.8 + 0.2 * Math.sin(i * 0.9 - w.time * 7));
    const fresh = clamp01(1 - age / 1.6);
    const cx = ((p.x / fw + 0.5) * NX) | 0;
    const cy = ((p.y / fh + 0.5) * ny) | 0;
    for (let y = Math.max(0, cy - reach); y <= Math.min(ny - 1, cy + reach); y++) for (let x = Math.max(0, cx - reach); x <= Math.min(NX - 1, cx + reach); x++) {
      const d = Math.hypot(((x + 0.5) / NX - 0.5) * fw - p.x, ((y + 0.5) / ny - 0.5) * fh - p.y) / GRAIN;
      if (d >= 1) continue;
      const k = (y * NX + x) * 4;
      const v = (1 - d * d) * 255;
      data[k] = Math.max(data[k], v * force);
      data[k + 1] = Math.max(data[k + 1], v * fresh);
    }
  });
  g.tex.needsUpdate = true;
}

const plancton = {
  draw(w, night, g, dt) {
    paintTrail(w, night, g);
    for (const p of night.trail) if (Math.random() < dt * 0.5) w.glow.add({ x: p.x + spread(6), y: 0.6, z: p.y + spread(6), vy: 1.4, size: 0.7, life: 1.4, color: PLANKTON, alpha: 0.9 });
  },
};

// --- Fête des lampions --------------------------------------------------------------------------

const BURSTS = [GOLD, PINK, SKY, WARM, PLANKTON];

function overIsland() {
  const a = Math.random() * TAU;
  return [Math.cos(a) * 24 * Math.random(), 24 + Math.random() * 12, Math.sin(a) * 20 * Math.random()];
}
// `k` : sa taille ; à 1, celle d'un lampion qui éclate.
export function firework(w, color = BURSTS[(Math.random() * BURSTS.length) | 0], [x, y, z] = overIsland(), k = 1) {
  w.glow.add({ x, y, z, size: 9 * k, grow: -14 * k, life: 0.5, color: CREAM, alpha: 0.9 });
  for (let i = 0; i < 24 * k; i++) {
    const [u, v] = [Math.random() * TAU, Math.acos(2 * Math.random() - 1)];
    const speed = (11 + Math.random() * 3) * k;
    w.glow.add({ x, y, z, vx: Math.sin(v) * Math.cos(u) * speed, vy: Math.cos(v) * speed + 2, vz: Math.sin(v) * Math.sin(u) * speed, grav: 7, drag: 1.1, size: 1.5 * k, grow: -0.5 * k, life: 1.2 + 0.3 * k, color: i % 4 ? color : CREAM, alpha: 1 });
  }
}

const lampions = {
  draw(w, night, g, dt) {
    const t = w.time;
    night.lampions.forEach((o, i) => {
      const color = PAPERS[i % PAPERS.length];
      const mesh = (g.parts[i] ??= w.add(new Mesh(w.model(`lampion-${i % 4}-0`, () => lampionModel(color, false)), w.objMat({ base: 1.5 }))));
      const lit = o.t > 0;
      mesh.geometry = w.model(`lampion-${i % 4}-${lit ? 1 : 0}`, () => lampionModel(color, lit));
      const y = w.pose(mesh, { x: o.x, y: o.y, h: o.id + t * 0.12 });
      mesh.scale.setScalar(1.15);
      if (!lit) {
        w.glow.put(o.x, 0.8, o.y, 2.6 + ((t * 0.5 + i * 0.3) % 1) * 2.4, CREAM, 0.45 * (1 - ((t * 0.5 + i * 0.3) % 1)), 2);
        return;
      }
      // La bougie vacille avant de s'éteindre.
      const left = night.feast ? 1 : clamp01(o.t / 5);
      const flame = left * (0.86 + 0.14 * Math.sin(t * 11 + i * 2)) * (left < 1 && Math.sin(t * 23 + i) > 0.5 ? 0.6 : 1);
      const hue = arr(color);
      w.glow.put(o.x, y + 2.4, o.y, 8, hue, 0.75 * flame);
      w.glow.put(o.x, y + 2.2, o.y, 3.4, CREAM, 0.7 * flame);
      if (!night.feast) w.glow.put(o.x, 0.6, o.y, GLOW_R, hue, 0.2 * flame * (o.t / CANDLE + 0.3), 2);
      w.addSeaGlow(o.x, o.y, 11, 0.75 * flame, hue);
    });
    if (g.party > 0) {
      g.party -= dt;
      if ((g.next = (g.next ?? 0) - dt) <= 0) {
        firework(w);
        g.next = 0.16 + Math.random() * 0.22;
      }
    }
  },
  handle(w, g, e) {
    if (e.type === 'lampion') {
      w.ring(e.x, e.y, GOLD, 2, 10, 0.6);
      for (let i = 0; i < 9; i++) w.spark(e.x, 3, e.y, GOLD);
    } else if (e.type === 'feu-artifice') g.party = 6;
  },
};

// --- Baleines -------------------------------------------------------------------------------------

const baleines = {
  draw(w, night, g, dt) {
    const t = w.time;
    night.whales.forEach((b, i) => {
      const o = (g.parts[i] ??= w.add(new Mesh(w.model('baleine-a-bosse', humpback), w.objMat({ base: 1.5 }))));
      const size = b.r / 4.1;
      const [c, n] = [Math.cos(b.h), Math.sin(b.h)];
      o.scale.setScalar(size);
      o.rotation.order = 'YXZ';
      if (b.jump > 0) {
        // Elle sort de l'eau, bascule sur le flanc et retombe.
        const k = 1 - b.jump / LEAP;
        o.position.set(b.x, Math.sin(k * Math.PI) * 9.5 * (0.5 + size * 0.5) - 2.4, b.y);
        o.rotation.set(k * 1.5 * (i % 2 ? -1 : 1), -b.h, 1.05 - k * 1.9);
        if (Math.random() < dt * 60) w.soft.add({ x: b.x + spread(6), y: o.position.y, z: b.y + spread(6), vy: -2, grav: 12, size: 0.5, life: 1, color: FOAM, alpha: 0.9, kind: 1 });
        return;
      }
      // Elle nage en ondulant : le dos sort, puis replonge.
      const swim = t * 0.95 + i * 2.1;
      const y = waveAt(b.x, b.y, t) * 0.5 - 1.15 * size + Math.sin(swim) * 1.1 * size;
      o.position.set(b.x, y, b.y);
      o.rotation.set(0, -b.h, Math.cos(swim) * 0.13);
      const ready = b.rest <= 0;
      if (ready) w.glow.put(b.x, 0.8, b.y, b.r + 2 + ((t * 0.45) % 1) * 4, ICE, 0.6 * (1 - ((t * 0.45) % 1)), 2);
      if (b.held > 0) w.glow.put(b.x, 0.8, b.y, b.r + 6 * (1 - b.held / 0.45), CREAM, 0.9, 2);
      w.addSeaGlow(b.x, b.y, 12, ready ? 0.45 : 0.2, ICE);
      // Le souffle, quand le dos passe au plus haut
      const blow = Math.sin(swim) > 0.96;
      if (blow) for (let j = 0; j < 2; j++) w.soft.add({ x: b.x + c * 4.6 * size, y: y + 2.4 * size, z: b.y + n * 4.6 * size, vx: spread(1.6), vz: spread(1.6), vy: 7 * size + Math.random() * 3, grav: 7, size: 0.5 * size, grow: 1.5, life: 1.3, color: FOAM, alpha: 0.5 });
    });
  },
  handle(w, g, e) {
    if (e.type === 'saut') w.splash(e.x, e.y, 22, 9);
    else if (e.type === 'vague') {
      w.splash(e.x, e.y, 46, 13);
      w.ring(e.x, e.y, ICE, 3, e.reach / 0.9, 0.9);
      w.ring(e.x, e.y, CREAM, 2, e.reach / 1.25, 1.1);
      w.shake = Math.max(w.shake, 0.4);
    }
  },
};

// --- Nuit d'encre et convoi -----------------------------------------------------------------------

const encre = {
  handle(w, g, e) {
    if (e.type === 'corne') w.ring(e.x, e.y, CREAM, 1.5, 9, 0.9);
  },
};

// Une guirlande relie les navires d'un même convoi.
const convoi = {
  draw(w, night) {
    const t = w.time;
    for (const s of night.ships) {
      const a = s.ahead && s.state === 'sail' && night.ships.find((o) => o.id === s.ahead && o.state === 'sail');
      if (!a) continue;
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        w.glow.put(s.x + (a.x - s.x) * k, 3.4 - Math.sin(k * Math.PI) * 1.4 + waveAt(s.x, s.y, t) * 0.5, s.y + (a.y - s.y) * k, 1.1 + 0.2 * Math.sin(t * 5 + i + s.id), BURSTS[(i + s.id) % BURSTS.length], 0.9);
      }
    }
  },
};

export const GALAS = { plancton, lampions, baleines, encre, convoi, floraison, cerfs, bal, manege, retour, famille, veillee, lamparo, vivier, puree };
