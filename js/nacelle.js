// La nacelle du peintre : pendue à la galerie, elle suit le pinceau en se tenant à l'écart de ce qu'on regarde.
import { Color, Mesh } from '../vendor/three.min.js';
import { Builder } from './models.js';
import { SHAFT } from './facade.js';

const TOP = SHAFT.y0 + SHAFT.h;
const TAU = Math.PI * 2;
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// La tour est du côté de x négatif, le vide de l'autre.
function deck() {
  const b = new Builder();
  b.box(0.55, -0.1, 0, 0.9, 0.12, 2.3, '#8f6c4c', { topColor: '#b5905f' });
  for (const z of [-1.1, 1.1]) for (const x of [0.16, 0.94]) b.pole(x, 0, z, 0.8, 0.035, '#46545f');
  for (const y of [0.42, 0.78]) b.box(0.94, y, 0, 0.06, 0.06, 2.24, '#5a6873');
  for (const z of [-1.1, 1.1]) b.box(0.55, 0.78, z, 0.82, 0.06, 0.06, '#5a6873');
  // Le peintre : des bottes, un ciré qui en a vu, une casquette de côté.
  for (const z of [-0.13, 0.13]) b.box(0.55, 0.02, z + 0.25, 0.2, 0.42, 0.18, '#24344a');
  b.box(0.55, 0.42, 0.25, 0.42, 0.62, 0.54, '#f3ead6', { top: 0.8 });
  b.box(0.75, 0.6, 0.25, 0.06, 0.14, 0.18, '#d6433a');
  b.box(0.52, 1.05, 0.25, 0.32, 0.3, 0.32, '#e9b48c', { top: 0.92 });
  b.box(0.52, 1.32, 0.25, 0.38, 0.13, 0.38, '#24508f', { top: 0.86 });
  b.box(0.3, 1.32, 0.25, 0.18, 0.05, 0.3, '#1b3d70');
  b.box(0.68, 0.62, -0.06, 0.16, 0.4, 0.14, '#e4d9c2');
  b.lathe(0.55, -0.6, [{ y: 0.02, r: 0.2, color: '#8792a1' }, { y: 0.4, r: 0.26, color: '#aab4c0' }], 9, { cap: false });
  return b.build();
}
// Ce qui prend la couleur du pot : la peinture dans le seau, et le rouleau au bout du bras.
function wet() {
  const b = new Builder();
  b.lathe(0.55, -0.6, [{ y: 0.33, r: 0.24, color: '#ffffff' }, { y: 0.34, r: 0.02, color: '#ffffff' }], 9);
  return b.build();
}
const arm = () => {
  const b = new Builder();
  b.box(-0.1, -0.07, 0, 0.52, 0.14, 0.14, '#f3ead6');
  b.box(-0.36, -0.03, 0, 0.3, 0.05, 0.05, '#8f6c4c');
  return b.build();
};
const roller = () => {
  const b = new Builder();
  b.box(-0.54, -0.09, 0, 0.17, 0.18, 0.42, '#ffffff');
  return b.build();
};
const rope = () => {
  const b = new Builder();
  for (const z of [-1.1, 1.1]) b.box(0.55, 0, z, 0.05, 1, 0.05, '#e4d8bb');
  return b.build();
};

export class Cradle {
  constructor(world) {
    this.w = world;
    const add = (key, make) => {
      const mesh = new Mesh(world.model(`nacelle-${key}`, make), world.objMat());
      mesh.rotation.order = 'YXZ';
      mesh.material.uniforms.uPlain.value = 0.6;
      return world.add(mesh);
    };
    [this.deck, this.paint, this.arm, this.roller, this.rope] = [['pont', deck], ['peinture', wet], ['bras', arm], ['rouleau', roller], ['corde', rope]].map(([k, f]) => add(k, f));
    this.color = new Color('#d6433a');
    this.at = null;
    this.work = 0; // le bras s'agite encore un peu après chaque touche
    this.side = 1;
  }

  // `seen` : l'angle d'où l'on regarde. `goal` : la hauteur du pinceau et son angle, s'il a déjà servi.
  draw(dt, seen, goal) {
    const { w } = this;
    // Du côté où l'on ne peint pas ; et il ne change de côté que s'il le faut vraiment.
    if (goal && Math.abs(near(goal.angle - seen)) > 0.35 && Math.sign(near(goal.angle - seen)) === this.side) this.side *= -1;
    const angle = seen + this.side * 1.36;
    const y = Math.max(3.6, Math.min(TOP - 2.6, (goal?.y ?? 9) - 0.9));
    this.at ??= { angle, y };
    const { at } = this;
    const step = near(angle - at.angle) * Math.min(1, dt * 1.7);
    at.angle = (at.angle + step + TAU) % TAU;
    const rise = (y - at.y) * Math.min(1, dt * 1.9);
    at.y += rise;
    this.work = Math.max(0, this.work - dt);
    const r = SHAFT.R(Math.max(0, (at.y - SHAFT.y0) / SHAFT.h)) + 0.06;
    const sway = Math.sin(w.time * 1.3) * 0.02 + Math.max(-0.12, Math.min(0.12, step * 1.6));
    const [x, z] = [Math.cos(at.angle) * r, Math.sin(at.angle) * r];
    for (const m of [this.deck, this.paint, this.arm, this.roller, this.rope]) {
      m.position.set(x, at.y, z);
      m.rotation.set(sway, -at.angle, 0);
    }
    const reach = this.work > 0 ? Math.sin(w.time * 15) * 0.45 : Math.sin(w.time * 1.1) * 0.06 - 0.25;
    for (const m of [this.arm, this.roller]) {
      m.position.set(x + Math.cos(at.angle) * 0.46, at.y + 0.92, z + Math.sin(at.angle) * 0.46);
      m.position.x += Math.sin(at.angle) * -0.44;
      m.position.z += Math.cos(at.angle) * 0.44;
      m.rotation.z = -reach;
    }
    this.rope.position.y = at.y + 0.8;
    this.rope.rotation.x = 0;
    this.rope.scale.y = Math.max(0.1, TOP - at.y - 0.8);
    for (const m of [this.paint, this.roller]) m.material.uniforms.uTint.value.lerp(this.color, Math.min(1, dt * 9));
  }

  remove() {
    for (const mesh of [this.deck, this.paint, this.arm, this.roller, this.rope]) this.w.drop({ mesh });
  }
}
