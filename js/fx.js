// Effets partagés : particules, rubans posés sur l'eau et couleurs.
import {
  BufferGeometry, BufferAttribute, Mesh, ShaderMaterial, Color, AdditiveBlending, NormalBlending, DoubleSide, DynamicDrawUsage, LinearSRGBColorSpace,
} from '../vendor/three.min.js';
import * as S from './shaders.js';

const MAX_PART = 420;
const MAX_RIBBON = 6000;

export class Particles {
  constructor(scene, additive, most = MAX_PART) {
    this.list = [];
    const n = (this.most = most);
    const g = new BufferGeometry();
    const corner = new Float32Array(n * 8);
    const index = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) {
      corner.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8);
      index.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
    }
    this.center = new BufferAttribute(new Float32Array(n * 16), 4).setUsage(DynamicDrawUsage);
    this.tint = new BufferAttribute(new Float32Array(n * 16), 4).setUsage(DynamicDrawUsage);
    this.kind = new BufferAttribute(new Float32Array(n * 4), 1).setUsage(DynamicDrawUsage);
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('corner', new BufferAttribute(corner, 2));
    g.setAttribute('center', this.center);
    g.setAttribute('tint', this.tint);
    g.setAttribute('kind', this.kind);
    g.setIndex(new BufferAttribute(index, 1));
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { uFlip: S.shared.uFlip }, vertexShader: S.PART_VERT, fragmentShader: S.PART_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
      blending: additive ? AdditiveBlending : NormalBlending,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 8 : 6;
    scene.add(this.mesh);
    this.count = 0;
  }
  add(p) {
    if (this.list.length < MAX_PART - 60) this.list.push({ vx: 0, vy: 0, vz: 0, grav: 0, grow: 0, alpha: 1, kind: 0, drag: 0, age: 0, ...p });
  }
  step(dt) {
    this.count = 0;
    let keep = 0;
    for (const p of this.list) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.vy -= p.grav * dt;
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vz *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.grav && p.y < 0) continue;
      p.size += p.grow * dt;
      const t = p.age / p.life;
      this.put(p.x, p.y, p.z, p.size, p.color, p.alpha * (1 - t) * Math.min(1, t * 12 + 0.3), p.kind);
      this.list[keep++] = p;
    }
    this.list.length = keep;
  }
  // Point tracé pour cette image seulement.
  put(x, y, z, size, color, alpha, kind = 0) {
    if (this.count >= this.most) return;
    const i = this.count++ * 4;
    for (let k = 0; k < 4; k++) {
      this.center.setXYZW(i + k, x, y, z, size);
      this.tint.setXYZW(i + k, color[0], color[1], color[2], alpha);
      this.kind.setX(i + k, kind);
    }
  }
  flush() {
    this.mesh.geometry.setDrawRange(0, this.count * 6);
    this.center.needsUpdate = this.tint.needsUpdate = this.kind.needsUpdate = true;
  }
}

export class Ribbons {
  constructor(scene) {
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(MAX_RIBBON * 3), 3).setUsage(DynamicDrawUsage);
    this.tint = new BufferAttribute(new Float32Array(MAX_RIBBON * 4), 4).setUsage(DynamicDrawUsage);
    this.dash = new BufferAttribute(new Float32Array(MAX_RIBBON), 1).setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('tint', this.tint);
    g.setAttribute('dash', this.dash);
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { ...S.shared }, vertexShader: S.RIBBON_VERT, fragmentShader: S.RIBBON_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    scene.add(this.mesh);
    this.n = 0;
  }
  begin() {
    this.n = 0;
  }
  vert(x, y, z, c, a, d) {
    this.pos.setXYZ(this.n, x, y, z);
    this.tint.setXYZW(this.n, c[0], c[1], c[2], a);
    this.dash.setX(this.n++, d);
  }
  quad(a, b, c, d, col, a0, a1, d0 = -1, d1 = -1) {
    if (this.n + 6 > MAX_RIBBON) return;
    this.vert(...a, col, a0, d0);
    this.vert(...b, col, a0, d0);
    this.vert(...c, col, a1, d1);
    this.vert(...a, col, a0, d0);
    this.vert(...c, col, a1, d1);
    this.vert(...d, col, a1, d1);
  }
  end() {
    this.mesh.geometry.setDrawRange(0, this.n);
    this.pos.needsUpdate = this.tint.needsUpdate = this.dash.needsUpdate = true;
  }
}

export const hex = (c) => {
  const k = new Color();
  k.setStyle(c, LinearSRGBColorSpace);
  return k;
};
export const arr = (c) => {
  const k = hex(c);
  return [k.r, k.g, k.b];
};
export const WARM = arr('#ffc878');
export const DANGER = arr('#ff5b49');
export const CREAM = arr('#fff3d6');
export const GHOST = arr('#7dffc8');
export const WISP = arr('#7f9bff');
export const FOAM = arr('#e8f5ef');
export const VIOLET = arr('#8a5cff');
export const ICE = arr('#a9ecff');
export const LAVA = arr('#ff7a2e');
export const PINK = arr('#ff8fd0');
export const GOLD = arr('#ffd76a');
export const SKY = arr('#7fc8ff');
export const AMBER = arr('#ff9a3c');
