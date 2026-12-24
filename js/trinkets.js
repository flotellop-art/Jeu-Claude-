// Les objets perdus, en volume : une demi-unité de haut, assez gros pour se voir de loin. Ce qu'on en dit est dans lost.js.
import { Mesh } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';

const GOLD = '#f2b84b';
const INK = '#0c2a36';
const ring = (b, x, z, list, seg = 10, more = {}) => b.lathe(x, z, list.map(([y, r, color, glow = 0.25]) => ({ y, r, color, glow })), seg, more);
// Un disque debout, face à +x.
function dial(b, y, r, thick, color, face, glow = 0.3) {
  for (let i = 0; i < 12; i++) {
    const [p, q] = [i, i + 1].map((k) => [Math.sin((k / 12) * TAU) * r, Math.cos((k / 12) * TAU) * r]);
    for (const s of [-1, 1]) {
      const x = s * thick;
      const tri = [[x, y, 0], [x, y + p[0], p[1]], [x, y + q[0], q[1]]];
      b.tri(tri[0], tri[s > 0 ? 2 : 1], tri[s > 0 ? 1 : 2], face, glow);
    }
    b.quad([-thick, y + p[0], p[1]], [thick, y + p[0], p[1]], [thick, y + q[0], q[1]], [-thick, y + q[0], q[1]], color, glow);
  }
}
function key(b, color, dark) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.place([0, 0.42 + Math.sin(a) * 0.12, Math.cos(a) * 0.12], 0, () => b.box(0, -0.04, 0, 0.07, 0.08, 0.1, i % 2 ? color : dark, { glow: 0.3 }));
  }
  b.box(0, 0, 0, 0.065, 0.31, 0.065, color, { glow: 0.3 });
  for (const y of [0.01, 0.1]) b.box(0, y, 0.075, 0.06, 0.055, 0.1, dark, { glow: 0.3 });
}

const SHAPES = {
  tasse(b) {
    ring(b, 0, 0, [[0.02, 0.13, '#2f7fc0'], [0.1, 0.18, '#3d95d8'], [0.36, 0.2, '#fbf6e8'], [0.4, 0.2, '#fbf6e8'], [0.36, 0.17, '#5a3420']]);
    for (const [y, h] of [[0.12, 0.05], [0.28, 0.05]]) b.box(0, y, 0.24, 0.06, h, 0.13, '#2f7fc0', { glow: 0.25 });
    b.box(0, 0.12, 0.3, 0.06, 0.21, 0.05, '#2f7fc0', { glow: 0.25 });
  },
  gant(b) {
    b.box(0, 0, 0, 0.13, 0.12, 0.24, '#fbf6e8', { glow: 0.25 });
    b.box(0, 0.12, 0, 0.15, 0.3, 0.29, '#e8503a', { top: 0.86, glow: 0.25 });
    b.box(0, 0.42, 0, 0.13, 0.08, 0.24, '#e8503a', { top: 0.5, glow: 0.25 });
    b.box(0, 0.2, 0.19, 0.13, 0.17, 0.1, '#c93b2b', { top: 0.8, glow: 0.25 });
    for (const [y, z] of [[0.2, -0.06], [0.3, 0.05]]) b.box(0.078, y, z, 0.01, 0.05, 0.05, '#ffd9a0', { glow: 0.3 });
  },
  boussole(b) {
    dial(b, 0.26, 0.24, 0.05, GOLD, '#fbf6e8');
    b.box(0, 0.49, 0, 0.05, 0.08, 0.08, GOLD, { glow: 0.4 });
    for (const s of [-1, 1]) {
      b.tri([s * 0.06, 0.26 + 0.17, s * 0.09], [s * 0.06, 0.23, -0.05 * s], [s * 0.06, 0.29, 0.05 * s], '#d6433a', 0.5);
      b.tri([s * 0.06, 0.26 - 0.17, -s * 0.09], [s * 0.06, 0.29, 0.05 * s], [s * 0.06, 0.23, -0.05 * s], INK, 0.2);
    }
  },
  harmonica(b) {
    b.box(0, 0.14, 0, 0.17, 0.09, 0.56, '#dfe7ea', { glow: 0.35 });
    b.box(0, 0.23, 0, 0.19, 0.05, 0.5, '#c93b3b', { glow: 0.3 });
    b.box(0, 0.28, 0, 0.17, 0.09, 0.56, '#f3f7f8', { glow: 0.35 });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(s * 0.09, 0.235, -0.2 + i * 0.08, 0.02, 0.04, 0.045, INK);
  },
  vis(b) {
    ring(b, 0, 0, [[0, 0.01, GOLD, 0.45], [0.12, 0.07, shade(GOLD, 0.8), 0.35], [0.16, 0.1, GOLD, 0.5], [0.2, 0.07, shade(GOLD, 0.8), 0.35], [0.24, 0.1, GOLD, 0.5], [0.28, 0.07, shade(GOLD, 0.8), 0.35], [0.32, 0.1, GOLD, 0.5], [0.36, 0.09, GOLD, 0.45], [0.38, 0.19, GOLD, 0.45], [0.46, 0.19, '#ffd77a', 0.5], [0.5, 0.12, '#ffd77a', 0.5]]);
    b.box(0, 0.495, 0, 0.04, 0.012, 0.26, '#8a5a1c');
  },
  cle(b) {
    b.box(0, 0, 0, 0.06, 0.36, 0.11, '#aebcc4', { glow: 0.3 });
    b.box(0, 0.34, 0, 0.09, 0.08, 0.25, '#c8d4da', { glow: 0.3 });
    for (const s of [-1, 1]) b.box(0, 0.42, s * 0.1, 0.09, 0.14, 0.07, '#c8d4da', { top: 0.8, glow: 0.3 });
    b.box(0, 0.04, 0, 0.07, 0.15, 0.12, '#d6433a', { glow: 0.3 });
  },
  botte(b) {
    b.box(0.07, 0, 0, 0.36, 0.05, 0.2, INK);
    b.box(0.09, 0.05, 0, 0.32, 0.13, 0.18, '#7a4a2c', { top: 0.85, glow: 0.2 });
    b.box(-0.02, 0.1, 0, 0.18, 0.32, 0.18, '#8d5836', { glow: 0.2 });
    b.box(-0.02, 0.42, 0, 0.21, 0.07, 0.21, '#e2c79a', { glow: 0.25 });
  },
  peigne(b) {
    b.box(0, 0.3, 0, 0.06, 0.13, 0.5, '#c98a3a', { top: 0.9, glow: 0.3 });
    for (let i = 0; i < 8; i++) b.box(0, 0.06, -0.21 + i * 0.06, 0.05, 0.25, 0.028, i % 2 ? '#e0a552' : '#c98a3a', { glow: 0.3 });
  },
  etoile(b) {
    const at = (i, r, x) => [x, 0.28 + Math.cos((i / 10) * TAU) * r, Math.sin((i / 10) * TAU) * r];
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
      const [p, q] = [at(i, i % 2 ? 0.13 : 0.29, 0), at(i + 1, i % 2 ? 0.29 : 0.13, 0)];
      b.tri([s * 0.09, 0.28, 0], s > 0 ? q : p, s > 0 ? p : q, i % 2 ? '#ffe08a' : '#ffcf55', 0.6);
    }
  },
  carnet(b) {
    b.box(0, 0.02, 0, 0.1, 0.46, 0.34, '#fbf6e8', { glow: 0.25 });
    for (const s of [-1, 1]) b.box(s * 0.06, 0, 0, 0.025, 0.5, 0.37, '#3a5fb0', { glow: 0.3 });
    b.box(0, 0, -0.18, 0.14, 0.5, 0.03, '#2a4688', { glow: 0.3 });
    b.box(0.075, 0.28, 0.02, 0.01, 0.1, 0.17, '#ffd98a', { glow: 0.5 });
  },
  rouille: (b) => key(b, '#b5653a', '#8a4526'),
  bouton(b) {
    dial(b, 0.26, 0.23, 0.04, '#b5722c', '#e59a4a', 0.4);
    dial(b, 0.26, 0.16, 0.05, '#c98238', '#f0b264', 0.4);
    for (const s of [-1, 1]) {
      b.box(s * 0.055, 0.15, 0, 0.012, 0.2, 0.03, '#8a4f1c');
      b.box(s * 0.055, 0.29, 0, 0.012, 0.03, 0.12, '#8a4f1c');
      b.box(s * 0.055, 0.15, 0, 0.012, 0.03, 0.17, '#8a4f1c');
    }
  },
};
export const TRINKETS = Object.keys(SHAPES);
export function trinket(id) {
  const b = new Builder();
  SHAPES[id](b);
  return b.build();
}

const SPARK = [1, 0.84, 0.45];
// Celui qui traîne sur l'île : il tourne et scintille par terre, puis au-dessus de nos têtes. `errand` vient de folk.js.
export class Treasure {
  constructor(world, errand, hero) {
    Object.assign(this, { world, errand, hero, up: 0, t: 0 });
    this.mesh = world.add(new Mesh(world.model(`perdu-${errand.thing.id}`, () => trinket(errand.thing.id)), world.objMat({ base: 1.5 })));
  }
  draw(dt) {
    const { mesh, errand, hero, world: { glow } } = this;
    this.t += dt;
    this.up += ((errand.held ? 1 : 0) - this.up) * Math.min(1, dt * 6);
    const mix = (a, b) => a + (b - a) * this.up;
    const [x, y, z] = [mix(errand.x, hero.x), mix(errand.y + 0.14, hero.y + 1.4) + Math.sin(this.t * 2.6) * 0.06, mix(errand.z, hero.z)];
    mesh.position.set(x, y, z);
    mesh.rotation.y = this.t * 1.7;
    mesh.scale.setScalar(mix(1.35, 0.85));
    if (errand.held) return;
    glow.put(x, y + 0.3, z, 1.5 + Math.sin(this.t * 4) * 0.2, SPARK, 0.55);
    // Une colonne de paillettes, qui dépasse des toits.
    if (Math.random() < dt * 14) glow.add({ x: x + (Math.random() - 0.5) * 0.5, y: y + 0.2, z: z + (Math.random() - 0.5) * 0.5, vy: 1.7 + Math.random() * 0.9, size: 0.2, life: 2.4, color: SPARK, alpha: 1 });
  }
  // Rendu : il s'envole en paillettes.
  drop() {
    const { x, y, z } = this.mesh.position;
    if (this.errand.held) for (let i = 0; i < 14; i++) this.world.glow.add({ x, y, z, vx: (Math.random() - 0.5) * 2.4, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2.4, size: 0.2, life: 0.9, color: SPARK, alpha: 1 });
    this.world.drop({ mesh: this.mesh });
  }
}
