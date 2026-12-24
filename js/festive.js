// Met en scène le décor de fête de l'île (`decor.js`) : ses lumières, ce qui remue, et les fusées au large.
import { BufferAttribute, BufferGeometry, Mesh } from '../vendor/three.min.js';
import { DECORS, buildDecor, buildPart } from './decor.js';
import { firework } from './galas.js';
import { Builder } from './models.js';

// Deux modèles en un seul.
function joined(a, b) {
  const g = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['color', 3], ['glow', 1], ['bend', 2]]) {
    const [p, q] = [a.getAttribute(name).array, b.getAttribute(name).array];
    const all = new Float32Array(p.length + q.length);
    all.set(p);
    all.set(q, p.length);
    g.setAttribute(name, new BufferAttribute(all, size));
  }
  g.boundingSphere = a.boundingSphere;
  return g;
}

export class Festive {
  constructor(world) {
    this.w = world;
    this.id = '';
    this.meshes = [];
    this.hidden = false; // pendant qu'on repeint la tour
  }

  // `year` : l'année à fêter, pour l'enseigne du Nouvel an.
  set(id, year) {
    if (id === this.id) return;
    const { w } = this;
    for (const mesh of this.meshes) w.drop({ mesh });
    this.id = id;
    this.year = year;
    this.meshes = [];
    this.decor = DECORS[id] ?? null;
    if (!this.decor) return;
    this.lights = this.decor.lights();
    this.parts = this.decor.parts ?? [];
    this.meshes.push(w.add(new Mesh(w.model(`decor-${id}-${year}`, () => buildDecor(id, year)), w.objMat({ base: 1.5 }))));
    for (const part of this.parts) {
      const mesh = new Mesh(w.model(`decor-${id}-${part.key}`, () => buildPart(part)), w.objMat(part.wing ? { base: 1.7, defines: { WING: 1 }, flap: part.wing } : { base: 1.5 }));
      mesh.rotation.order = 'YXZ';
      mesh.scale.setScalar(part.scale ?? 1);
      this.meshes.push(w.add(mesh));
    }
    this.next = 1;
  }

  draw(dt) {
    const { w, decor } = this;
    if (!decor) return;
    for (const mesh of this.meshes) mesh.visible = !this.hidden;
    if (this.hidden) return;
    const t = w.time;
    const night = 1 - w.dawn * 0.8;
    for (const { at, color, size, blink, soft = 0.85, flame, beat = 0 } of this.lights) {
      const k = blink !== undefined ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.9 + blink)) : flame ? 0.8 + 0.2 * Math.sin(t * 9 + beat * 2) * Math.sin(t * 5.3 + beat) : 1;
      w.glow.put(...at, size, color, soft * k * night);
    }
    this.parts.forEach(({ pose }, i) => {
      const { at, turn = 0, tip = 0, roll = 0 } = pose(t);
      const mesh = this.meshes[i + 1];
      mesh.position.set(...at);
      mesh.rotation.set(roll, -turn, tip);
    });
    // Les fusées partent du large, derrière l'île, et jamais pendant qu'on joue.
    if (!decor.rockets || (w.view > 0.5 && w.dawn < 0.4)) return;
    if ((this.next -= dt) > 0) return;
    this.next = Math.random() < 0.35 ? 0.25 : 1 + Math.random() * 1.8;
    const { x, z } = w.camera.position;
    const back = Math.atan2(-z, -x) + (Math.random() - 0.5) * 0.9;
    const far = 38 + Math.random() * 26;
    firework(w, decor.rockets[(Math.random() * decor.rockets.length) | 0], [Math.cos(back) * far, 27 + Math.random() * 17, Math.sin(back) * far]);
  }

  // Le premier avril, les navires en ont un aussi, collé à la poupe.
  ship(type, model) {
    const { w, decor } = this;
    if (!decor?.stern) return w.model(type, model);
    return w.model(`${type}-${this.id}`, () => {
      const hull = w.model(type, model);
      const { array } = hull.getAttribute('position');
      let [back, high] = [0, 0];
      for (let i = 0; i < array.length; i += 3) back = Math.min(back, array[i]);
      for (let i = 0; i < array.length; i += 3) if (array[i] < back + 0.6) high = Math.max(high, array[i + 1]);
      const b = new Builder();
      b.place([back - 0.12, Math.max(0.9, high * 0.55), 0], Math.PI, () => decor.stern(b));
      return joined(hull, b.build());
    });
  }
}
