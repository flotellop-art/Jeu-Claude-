// L'image du grand bal (natives.js) : cinq danseurs, cinq cavalières, leurs valses et la fête.
// `w` est le monde (scene.js), `g` ce que cette nuit garde d'une image à l'autre.
import { Mesh } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { waveAt } from './shaders.js';
import { arr, CREAM, GOLD, WARM } from './fx.js';
import { WALTZ_R } from './natives.js';

const SILVER = arr('#d8d5ff');
const spread = (k) => (Math.random() - 0.5) * k;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Chaque couple a sa couleur : la robe de l'une, le gilet et le loup de l'autre.
const HUES = ['#e0465c', '#f0b445', '#4fb7a8', '#7c8cf0', '#e58ac0'];
const COLS = HUES.map(arr);
const SKINS = [['#f0c8a4', '#a86f4a'], ['#7a4c34', '#e8b48c'], ['#f3d2b4', '#f0c8a4'], ['#a86f4a', '#7a4c34'], ['#e8b48c', '#f3d2b4']];

// Le nez vers x. Les bras vont vers le partenaire, un peu écartés.
function arms(b, y, sleeve, glove) {
  for (const s of [-1, 1]) {
    b.quad([0.1, y, s * 0.42], [0.1, y + 0.28, s * 0.42], [1.05, y + 0.3, s * 0.8], [1.05, y + 0.06, s * 0.8], sleeve);
    b.quad([0.1, y + 0.28, s * 0.42], [0.1, y + 0.28, s * 0.66], [1.05, y + 0.3, s * 1.0], [1.05, y + 0.3, s * 0.8], shade(sleeve, 1.12));
    b.quad([0.1, y, s * 0.66], [1.05, y + 0.06, s * 1.0], [1.05, y + 0.3, s * 1.0], [0.1, y + 0.28, s * 0.66], shade(sleeve, 0.88));
    b.box(1.14, y + 0.04, s * 0.9, 0.3, 0.3, 0.28, glove);
  }
}
function head(b, x, y, skin, mask) {
  b.lathe(x, 0, [{ y, r: 0.2, color: skin }, { y: y + 0.16, r: 0.4, color: skin }, { y: y + 0.5, r: 0.44, color: skin }, { y: y + 0.72, r: 0.36, color: skin }], 9);
  b.box(x + 0.38, y + 0.34, 0, 0.14, 0.2, 0.74, mask, { glow: 0.15 }); // le loup
  for (const s of [-1, 1]) b.box(x + 0.46, y + 0.4, s * 0.17, 0.04, 0.09, 0.13, '#fff8ea', { glow: 0.6 });
}
function lady(k) {
  const b = new Builder();
  const [dress, skin] = [HUES[k], SKINS[k][0]];
  // Une robe à crinoline : trois volants, et un ourlet clair
  b.lathe(0, 0, [
    { y: 0.04, r: 1.86, color: '#fff8ea' }, { y: 0.2, r: 1.88, color: dress }, { y: 0.78, r: 1.62, color: shade(dress, 0.86) }, { y: 0.8, r: 1.44, color: dress }, { y: 1.36, r: 1.14, color: shade(dress, 0.86) },
    { y: 1.38, r: 0.98, color: dress }, { y: 1.96, r: 0.46, color: shade(dress, 0.9) }, { y: 2.06, r: 0.38, color: '#fff8ea' }, { y: 2.16, r: 0.42, color: dress }, { y: 2.78, r: 0.54, color: dress }, { y: 2.86, r: 0.3, color: skin }, { y: 3.02, r: 0.18, color: skin },
  ], 14);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    b.box(Math.cos(a) * 1.66, 0.62, Math.sin(a) * 1.66, 0.2, 0.2, 0.2, '#fff3c4', { glow: 0.8 });
  }
  arms(b, 2.42, skin, '#fff8ea');
  head(b, 0, 2.98, skin, shade(dress, 0.7));
  // Un chignon et une plume
  b.lathe(-0.12, 0, [{ y: 3.5, r: 0.46, color: '#3a2430' }, { y: 3.76, r: 0.4, color: '#4a2f3c' }, { y: 3.8, r: 0.24, color: '#3a2430' }, { y: 4.1, r: 0.28, color: '#4a2f3c' }, { y: 4.28, r: 0.1, color: '#4a2f3c' }], 9);
  b.tri([-0.1, 4.0, 0.2], [-0.75, 5.0, 0.35], [-0.35, 4.1, 0.1], '#fff8ea', 0.3);
  b.tri([-0.1, 4.0, 0.2], [-0.35, 4.1, 0.3], [-0.75, 5.0, 0.35], dress, 0.3);
  return b.build();
}
function gentleman(k) {
  const b = new Builder();
  const [vest, skin, coat] = [HUES[k], SKINS[k][1], '#2b2540'];
  for (const s of [-1, 1]) {
    b.box(0, 0.24, s * 0.26, 0.38, 1.3, 0.38, '#1d1930');
    b.box(0.1, 0, s * 0.26, 0.66, 0.26, 0.36, '#0f0c1a');
    // Les basques de l'habit
    b.quad([-0.3, 1.9, s * 0.1], [-0.3, 1.9, s * 0.5], [-0.85, 0.5, s * 0.52], [-0.8, 0.5, s * 0.16], coat);
    b.quad([-0.3, 1.9, s * 0.1], [-0.8, 0.5, s * 0.16], [-0.85, 0.5, s * 0.52], [-0.3, 1.9, s * 0.5], shade(coat, 0.8));
  }
  b.box(0, 1.5, 0, 0.72, 1.36, 1.0, coat, { top: 1.12 });
  b.box(0.34, 1.6, 0, 0.12, 1.1, 0.46, vest, { glow: 0.12 });
  b.box(0.38, 2.6, 0, 0.12, 0.22, 0.4, '#fff8ea');
  arms(b, 2.46, coat, '#fff8ea');
  head(b, 0, 2.9, skin, vest);
  // Le haut-de-forme et son ruban
  b.lathe(-0.04, 0, [{ y: 3.6, r: 0.76, color: '#1d1930' }, { y: 3.68, r: 0.76, color: '#1d1930' }, { y: 3.69, r: 0.46, color: vest }, { y: 3.88, r: 0.46, color: vest }, { y: 3.89, r: 0.45, color: '#1d1930' }, { y: 4.5, r: 0.52, color: '#2b2540' }], 11);
  return b.build();
}

const SIZE = 1.55;
const TEMPO = (60 / 78) * 3; // une mesure de la valse, à l'allure de la nuit

export const bal = {
  draw(w, night, g, dt) {
    const t = w.time;
    night.couples.forEach((c, i) => {
      const k = i % HUES.length;
      const col = COLS[k];
      const she = (g.parts[i * 2] ??= w.add(new Mesh(w.model(`danseuse-${k}`, () => lady(k)), w.objMat({ base: 1.65 }))));
      const he = (g.parts[i * 2 + 1] ??= w.add(new Mesh(w.model(`danseur-${k}`, () => gentleman(k)), w.objMat({ base: 1.8 }))));
      const step = Math.abs(Math.sin((t / TEMPO) * Math.PI * 3));
      const lay = (mesh, x, y, h, up = 0, lean = 0) => {
        mesh.rotation.order = 'YXZ';
        mesh.position.set(x, waveAt(x, y, t) * 0.8 + 0.05 + up, y);
        mesh.rotation.set(0, -h, lean);
        mesh.scale.setScalar(SIZE);
      };
      if (c.state === 'valse') {
        const near = 1.35 + 0.12 * step;
        const [x, n] = [Math.cos(c.turn) * near, Math.sin(c.turn) * near];
        lay(she, c.x + x, c.y + n, c.turn + Math.PI, step * 0.14, 0.05);
        lay(he, c.x - x, c.y - n, c.turn, step * 0.14, -0.05);
        // La piste : un rond d'or qui bat les trois temps
        const open = Math.min(1, c.t * 1.4);
        w.glow.put(c.x, 0.7, c.y, WALTZ_R * open * (0.97 + 0.03 * step), GOLD, 0.34 * open, 2);
        w.addSeaGlow(c.x, c.y, WALTZ_R * 1.5 * open, 0.55, col);
        w.glow.put(c.x, 3, c.y, 6.5, WARM, 0.2);
        if (Math.random() < dt * 16) {
          const a = c.turn + (Math.random() < 0.5 ? 0 : Math.PI);
          w.glow.add({ x: c.x + Math.cos(a) * 3.4, y: 0.4, z: c.y + Math.sin(a) * 3.4, vy: 0.9, size: 0.7, grow: -0.25, life: 1.5, color: Math.random() < 0.5 ? GOLD : col, alpha: 0.9 });
        }
        return;
      }
      const face = Math.atan2(c.a.y - c.b.y, c.a.x - c.b.x);
      if (c.state === 'rejoint') {
        lay(she, c.a.x, c.a.y, face + Math.PI, Math.abs(Math.sin(t * 7)) * 0.3);
        lay(he, c.b.x, c.b.y, c.b.h ?? face, 0, -0.16);
        w.glow.put(c.a.x, 0.8, c.a.y, 3.6 + Math.sin(t * 8) * 0.5, GOLD, 0.8, 2);
        w.glow.put(c.b.x, 3, c.b.y, 4.5, col, 0.6);
        w.addSeaGlow(c.b.x, c.b.y, 9, 0.6, col);
        if (Math.random() < dt * 40) w.glow.add({ x: c.b.x + spread(1.4), y: 0.5 + Math.random() * 3, z: c.b.y + spread(1.4), size: 0.9, grow: -0.4, life: 0.9, color: Math.random() < 0.5 ? GOLD : col, alpha: 0.9 });
        return;
      }
      // Séparés : chacun se tourne vers l'autre, et fait signe quand l'autre est éclairé.
      const both = clamp01(c.held / 0.4);
      for (const [mesh, p, h, lit, other, swing] of [[she, c.a, face + Math.PI, c.lit[0], c.lit[1], 0], [he, c.b, face, c.lit[1], c.lit[0], 1.7]]) {
        const calls = other && !lit;
        lay(mesh, p.x, p.y, h + Math.sin(t * 0.9 + swing + i) * 0.35, calls ? Math.abs(Math.sin(t * 9)) * 0.55 : 0);
        const wave = (t * 0.5 + i * 0.2) % 1;
        if (lit) w.glow.put(p.x, 0.8, p.y, 3.4 - 0.6 * both, GOLD, 0.9, 2);
        else w.glow.put(p.x, 0.8, p.y, 2.4 + wave * (calls ? 5 : 3), col, (calls ? 1 : 0.6) * (1 - wave), 2);
        w.glow.put(p.x, 3.2, p.y, 4.4, lit ? WARM : col, lit ? 0.4 : 0.3);
        w.addSeaGlow(p.x, p.y, 8, lit ? 0.3 : 0.42, col);
      }
    });
    if (!(g.party > 0)) return;
    // La fête : des confettis sur toute la mer
    g.party -= dt;
    for (let i = 0; i < 3; i++) w.soft.add({ x: spread(night.hw * 1.9), y: 15, z: spread(night.hh * 1.9), vx: spread(3), vz: spread(3), vy: -2, grav: 1.2, size: 0.34, life: 4.2, color: Math.random() < 0.3 ? SILVER : COLS[(Math.random() * 5) | 0], alpha: 1 });
  },
  handle(w, g, e) {
    if (e.type === 'couple') {
      w.ring(e.x, e.y, GOLD, 2, 14, 0.8);
      for (let i = 0; i < 18; i++) w.spark(e.x + spread(2), 3, e.y + spread(2), i % 2 ? GOLD : CREAM);
    } else if (e.type === 'valse') {
      w.ring(e.x, e.y, GOLD, 2, WALTZ_R * 1.6, 1);
      for (let i = 0; i < 24; i++) w.spark(e.x + spread(3), 3, e.y + spread(3), [GOLD, CREAM, SILVER][i % 3]);
    } else if (e.type === 'entraine') w.ring(e.x, e.y, GOLD, 2, 8, 0.6);
    else if (e.type === 'bal') {
      g.party = 9;
      for (let i = 0; i < 3; i++) w.ring(0, 0, [GOLD, SILVER, CREAM][i], 12, 50 + i * 14, 1.4 + i * 0.4);
    }
  },
};
