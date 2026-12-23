// L'image : mer, phare, navires, monstres et effets. Lit l'état d'une nuit, ne le modifie jamais.
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Mesh, Group, ShaderMaterial,
  Vector2, Vector3, Vector4, Color, DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping,
  AdditiveBlending, NormalBlending, DoubleSide, DynamicDrawUsage, LinearSRGBColorSpace, NoToneMapping,
} from '../vendor/three.min.js';
import * as S from './shaders.js';
import * as M from './models.js';
import { PORT, ISLAND_R, FLASH_TIME } from './sim.js';

const { shared, waveAt } = S;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);

export const PALETTES = {
  calme: { deep: '#0a2b38', mid: '#1a5662', lit: '#58bdb4', foam: '#eef6ea', ambient: '#2a4a54', moon: '#79a9b2', top: '#0d2238', horizon: '#34687a' },
  brume: { deep: '#21363e', mid: '#3d5a62', lit: '#7db0a4', foam: '#eef2ec', ambient: '#3c5058', moon: '#93aab0', top: '#2a3c46', horizon: '#6c858c' },
  orage: { deep: '#0f1b2e', mid: '#2b4460', lit: '#6fb0c6', foam: '#e8f0f6', ambient: '#2a3a50', moon: '#6f86a8', top: '#0a1120', horizon: '#3c4c68' },
  courant: { deep: '#07283f', mid: '#13587c', lit: '#4fb4d0', foam: '#e6f6fa', ambient: '#1f4560', moon: '#6fa6c8', top: '#081c34', horizon: '#2c6488' },
  rousse: { deep: '#2b1422', mid: '#642b38', lit: '#cf775f', foam: '#ffe6d4', ambient: '#553040', moon: '#e07f66', top: '#1d0d1e', horizon: '#8a3a40' },
  maree: { deep: '#12302b', mid: '#2c5f4e', lit: '#83b680', foam: '#f2f6e2', ambient: '#2f4c44', moon: '#8fb8a0', top: '#0f2628', horizon: '#4c7a68' },
  pleine: { deep: '#16365a', mid: '#3a76a4', lit: '#86c8d0', foam: '#f4f8fb', ambient: '#456486', moon: '#b4d2e8', top: '#122a50', horizon: '#5c92b8' },
};

const MAX_PART = 420;
const MAX_RIBBON = 3600;

class Particles {
  constructor(scene, additive) {
    this.list = [];
    const n = MAX_PART;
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
      vertexShader: S.PART_VERT, fragmentShader: S.PART_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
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
    if (this.count >= MAX_PART) return;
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

class Ribbons {
  constructor(scene) {
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(MAX_RIBBON * 3), 3).setUsage(DynamicDrawUsage);
    this.tint = new BufferAttribute(new Float32Array(MAX_RIBBON * 4), 4).setUsage(DynamicDrawUsage);
    this.dash = new BufferAttribute(new Float32Array(MAX_RIBBON), 1).setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('tint', this.tint);
    g.setAttribute('dash', this.dash);
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: { ...shared }, vertexShader: S.RIBBON_VERT, fragmentShader: S.RIBBON_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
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

const hex = (c) => {
  const k = new Color();
  k.setStyle(c, LinearSRGBColorSpace);
  return k;
};
const arr = (c) => {
  const k = hex(c);
  return [k.r, k.g, k.b];
};
const WARM = arr('#ffc878');
const DANGER = arr('#ff5b49');
const CREAM = arr('#fff3d6');
const GHOST = arr('#7dffc8');
const WISP = arr('#7f9bff');
const FOAM = arr('#e8f5ef');
const VIOLET = arr('#8a5cff');

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(28, 1, 1, 2600);
    this.time = 0;
    this.quality = Math.min(2, globalThis.devicePixelRatio || 1);
    this.insets = { top: 60, bottom: 20 };
    this.view = 0; // 0 : écran titre, 1 : jeu
    this.viewGoal = 0;
    this.dawn = 0;
    this.dawnGoal = 0;
    this.flash = 0;
    this.lightningFx = 0;
    this.shake = 0;
    this.blackout = 0;
    this.bounds = { w: 81, h: 145 };
    this.ships = new Map();
    this.reefs = new Map();
    this.foes = new Map();
    this.boss = null;
    this.geo = {};
    this.pal = structuredClone(PALETTES.calme);
    this.palNow = {};
    for (const k in PALETTES.calme) this.palNow[k] = hex(PALETTES.calme[k]);
    this.buildSky();
    this.buildSea();
    this.buildLight();
    this.island = new Mesh(M.island(), this.objMat());
    this.scene.add(this.island);
    this.buildWeather();
    this.gulls = Array.from({ length: 6 }, (_, i) => {
      const mesh = new Mesh(this.model('mouette', M.gullModel), this.objMat({ defines: { WING: 1 }, flap: 5 + i * 0.4, base: 1.8 }));
      this.scene.add(mesh);
      return mesh;
    });
    this.ribbons = new Ribbons(this.scene);
    this.soft = new Particles(this.scene, false);
    this.glow = new Particles(this.scene, true);
    this.bakeField([]);
    this.resize();
  }

  objMat(opts = {}) {
    return new ShaderMaterial({
      uniforms: {
        ...shared,
        uSeen1: { value: 0 }, uOpacity: { value: opts.opacity ?? 1 }, uHurt: { value: 0 }, uBase: { value: opts.base ?? 1 },
        uTint: { value: new Color(1, 1, 1) }, uBend: { value: 0 }, uFlap: { value: opts.flap ?? 17 },
        uHide: { value: 0 }, uVeil: { value: this.palNow.deep },
      },
      defines: opts.defines ?? {},
      vertexShader: S.OBJ_VERT, fragmentShader: S.OBJ_FRAG, side: DoubleSide,
      transparent: (opts.opacity ?? 1) < 1,
    });
  }

  buildSky() {
    const g = new BufferGeometry();
    const p = [];
    const R = 1000;
    const N = 24;
    const at = (i, j) => {
      const a = (i / N) * Math.PI * 2;
      const e = (j / 10) * Math.PI - Math.PI / 2;
      return [Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < 10; j++) p.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    this.skyMat = new ShaderMaterial({
      uniforms: {
        uTop: { value: this.palNow.top }, uHorizon: { value: this.palNow.horizon }, uMoonDir: shared.uMoonDir,
        uMoonDisc: { value: new Vector3(0.34, 0.33, -0.88) }, uSunCol: shared.uSunCol, uTime: shared.uTime, uDawn: shared.uDawn,
      },
      vertexShader: S.SKY_VERT, fragmentShader: S.SKY_FRAG, side: DoubleSide, depthWrite: false,
    });
    const sky = new Mesh(g, this.skyMat);
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    this.sky = sky;
    this.scene.add(sky);
  }

  buildSea() {
    // Maillage serré près du phare, étiré jusqu'à l'horizon.
    const N = 132;
    const pos = new Float32Array((N + 1) * (N + 1) * 3);
    const warp = (u) => Math.sign(u) * (Math.abs(u) * 118 + Math.pow(Math.abs(u), 9) * 1900);
    let k = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      pos[k++] = warp((i / N) * 2 - 1);
      pos[k++] = 0;
      pos[k++] = warp((j / N) * 2 - 1);
    }
    const idx = new Uint32Array(N * N * 6);
    k = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + 1;
      const c = a + N + 1;
      const d = c + 1;
      // Diagonales alternées
      if ((i + j) % 2) idx.set([a, c, b, b, c, d], k);
      else idx.set([a, c, d, a, d, b], k);
      k += 6;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setIndex(new BufferAttribute(idx, 1));
    this.fieldTex = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat, UnsignedByteType);
    this.seaU = {
      ...shared, uSwell: S.swell, uGlint: { value: 1 },
      uField: { value: this.fieldTex }, uFieldSize: { value: new Vector2(100, 100) }, uSeen: { value: new Array(20).fill(0) },
      uDeep: { value: this.palNow.deep }, uMid: { value: this.palNow.mid }, uLit: { value: this.palNow.lit }, uFoam: { value: this.palNow.foam },
      uGlows: { value: Array.from({ length: 10 }, () => new Vector4()) }, uGlowCols: { value: Array.from({ length: 10 }, () => new Vector3()) },
    };
    this.sea = new Mesh(g, new ShaderMaterial({ uniforms: this.seaU, vertexShader: S.SEA_VERT, fragmentShader: S.SEA_FRAG }));
    this.sea.frustumCulled = false;
    this.scene.add(this.sea);
  }

  buildLight() {
    const seg = 28;
    const rows = 8;
    const cone = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const b = ((i + 1) / seg) * Math.PI * 2;
      const t = j / rows;
      const u = (j + 1) / rows;
      cone.push(a, t, b, t, b, u, a, t, b, u, a, u);
    }
    const g = new BufferGeometry();
    g.setAttribute('cone', new BufferAttribute(new Float32Array(cone), 2));
    g.setAttribute('position', new BufferAttribute(new Float32Array((cone.length / 2) * 3), 3));
    const make = (aim) => {
      const mesh = new Mesh(g, new ShaderMaterial({
        uniforms: { uLamp: shared.uLamp, uAim: aim, uBeamCol: shared.uBeamCol, uTime: shared.uTime, uStrength: { value: 1 } },
        vertexShader: S.BEAM_VERT, fragmentShader: S.BEAM_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 7;
      this.scene.add(mesh);
      return mesh;
    };
    this.beam1 = make(shared.uSpot);
    this.beam2 = make(shared.uSpot2);
  }

  buildWeather() {
    const quad = (pts) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pts.flat()), 3));
      return g;
    };
    const R = 130;
    this.mist = new Mesh(quad([[-R, 3, -R], [-R, 3, R], [R, 3, R], [-R, 3, -R], [R, 3, R], [R, 3, -R]]), new ShaderMaterial({
      uniforms: { ...shared, uDensity: { value: 0 }, uMist: { value: new Color(0.62, 0.72, 0.74) } },
      vertexShader: S.MIST_VERT, fragmentShader: S.MIST_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
    }));
    this.mist.renderOrder = 5;
    this.rain = new Mesh(quad([[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, -1, 0], [1, 1, 0], [-1, 1, 0]]), new ShaderMaterial({
      uniforms: { uTime: shared.uTime, uFlash: shared.uFlash, uRain: { value: 0 }, uAspect: { value: 1 } },
      vertexShader: S.RAIN_VERT, fragmentShader: S.RAIN_FRAG, transparent: true, depthWrite: false, depthTest: false,
    }));
    this.rain.renderOrder = 20;
    for (const m of [this.mist, this.rain]) {
      m.frustumCulled = false;
      m.visible = false;
      this.scene.add(m);
    }
  }

  updateWeather(night, dt) {
    const w = night?.plan.weather;
    const ease = Math.min(1, dt * 1.2);
    const mist = this.mist.material.uniforms.uDensity;
    mist.value += ((w === 'brume' ? 0.62 : 0) - mist.value) * ease;
    this.mist.visible = mist.value > 0.02;
    const rain = this.rain.material.uniforms;
    rain.uRain.value += ((w === 'orage' ? 0.5 : 0) * (1 - this.dawn) - rain.uRain.value) * ease;
    rain.uAspect.value = this.w / this.h;
    this.rain.visible = rain.uRain.value > 0.02;
    // Les mouettes sortent avec le jour.
    this.gulls.forEach((g, i) => {
      g.visible = this.dawn > 0.15;
      if (!g.visible) return;
      const a = this.time * (0.22 + i * 0.02) + i * 1.9;
      const r = 13 + i * 4.5;
      g.position.set(Math.cos(a) * r * 1.2, 21 + i * 1.6 + Math.sin(this.time * 0.8 + i) * 1.4 + (1 - this.dawn) * 30, Math.sin(a) * r + 6);
      g.rotation.y = -(a + Math.PI / 2);
      g.scale.setScalar(1.35);
    });
  }

  // Champ calculé une fois par changement de récifs : distance, ombre portée et numéro du rocher.
  bakeField(reefs) {
    const w = this.bounds.w + 40;
    const h = this.bounds.h + 40;
    const nx = 176;
    const ny = Math.max(64, Math.min(320, Math.round((nx * h) / w)));
    const data = new Uint8Array(nx * ny * 4);
    const rocks = reefs.map((r, i) => ({ ...r, i, d: Math.hypot(r.x, r.y), len: r.r * 4.2 }));
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = ((i + 0.5) / nx - 0.5) * w;
        const y = ((j + 0.5) / ny - 0.5) * h;
        const dist = Math.hypot(x, y);
        let best = Math.max(dist - ISLAND_R - 0.6, -4);
        // Les jetées du port
        if (y > 8 && y < 21.5) best = Math.min(best, Math.max(Math.abs(Math.abs(x) - 6.2) - 1.1, y - 20.8));
        let id = 19;
        let shadow = 0;
        for (const r of rocks) {
          const d = Math.hypot(x - r.x, y - r.y) - r.r * 0.86;
          if (d < best) [best, id] = [d, r.i];
          if (dist > r.d) {
            const lat = Math.abs((x * r.y - y * r.x) / r.d);
            const along = (x * r.x + y * r.y) / r.d - r.d;
            if (along > 0 && along < r.len && lat < r.r) shadow = Math.max(shadow, (1 - along / r.len) * Math.min(1, (r.r - lat) * 1.2));
          }
        }
        const k = (j * nx + i) * 4;
        data[k] = Math.max(0, Math.min(255, ((best + 4) / 20) * 255));
        data[k + 1] = Math.min(1, shadow * 1.6) * 255;
        data[k + 2] = id;
        data[k + 3] = 255;
      }
    }
    this.fieldTex.dispose();
    this.fieldTex = new DataTexture(data, nx, ny, RGBAFormat, UnsignedByteType);
    this.fieldTex.minFilter = this.fieldTex.magFilter = LinearFilter;
    this.fieldTex.wrapS = this.fieldTex.wrapT = ClampToEdgeWrapping;
    this.fieldTex.needsUpdate = true;
    this.seaU.uField.value = this.fieldTex;
    this.seaU.uFieldSize.value.set(w, h);
    this.reefKey = reefs.map((r) => r.id).join();
  }

  // --- Cadre et caméra ------------------------------------------------------

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(this.quality);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fitCamera();
  }

  setQuality(q) {
    if (Math.abs(q - this.quality) < 0.01) return;
    this.quality = q;
    this.renderer.setPixelRatio(q);
    this.renderer.setSize(this.w, this.h, false);
  }

  // Format de mer adapté à l'écran, compte tenu de l'inclinaison de la caméra.
  playAspect() {
    return (this.w * 0.88) / Math.max(1, this.h - this.insets.top - this.insets.bottom);
  }

  setCam(cam, target, dist, elev, yaw = 0) {
    const c = Math.cos(elev);
    cam.position.set(target.x + Math.sin(yaw) * c * dist, target.y + Math.sin(elev) * dist, target.z + Math.cos(yaw) * c * dist);
    cam.lookAt(target);
  }

  // Cherche le recul qui fait tenir toute la mer dans l'écran, sous les compteurs.
  fitCamera() {
    const cam = this.camera;
    const elev = 1.06;
    const { w, h } = this.bounds;
    const top = 1 - (2 * this.insets.top) / this.h;
    const bottom = -1 + (2 * this.insets.bottom) / this.h;
    const target = new Vector3(0, 0, 0);
    let dist = 200;
    const v = new Vector3();
    cam.fov = 28;
    cam.updateProjectionMatrix();
    for (let i = 0; i < 40; i++) {
      this.setCam(cam, target, dist, elev);
      cam.updateMatrixWorld(true);
      let minY = 9;
      let maxY = -9;
      let maxX = 0;
      for (const [x, z] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]]) {
        v.set(x, 0, z).project(cam);
        minY = Math.min(minY, v.y);
        maxY = Math.max(maxY, v.y);
        maxX = Math.max(maxX, Math.abs(v.x));
      }
      const scale = Math.max((maxY - minY) / (top - bottom), maxX / 1.0);
      dist *= lerp(1, scale, 0.8);
      const mid = (maxY + minY) / 2 - (top + bottom) / 2;
      target.z -= mid * dist * 0.27;
    }
    this.playCam = { target, dist, elev, yaw: 0 };
    // Écran titre : au ras de l'eau, phare décalé pour laisser la place au titre.
    const tall = this.w / this.h < 0.85;
    this.titleCam = tall
      ? { target: new Vector3(0, 17.5, 0), dist: 74, elev: 0.045, yaw: 0.42 }
      : { target: new Vector3(-13 * Math.min(1.5, this.w / this.h / 1.5), 11.5, 0), dist: 58, elev: 0.05, yaw: 0.42 };
    this.titleFov = tall ? 42 : 36;
  }

  updateCamera(dt) {
    this.view += (this.viewGoal - this.view) * Math.min(1, dt * 2.2);
    if (Math.abs(this.viewGoal - this.view) < 0.0015) this.view = this.viewGoal;
    const k = smooth(clamp01(this.view));
    const a = this.titleCam;
    const b = this.playCam;
    this.seaU.uGlint.value = 1 - k;
    const sway = (1 - k) * Math.sin(this.time * 0.12) * 0.09;
    const target = a.target.clone().lerp(b.target, k);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const s = this.shake * this.shake * 2.4 * (this.reduced ? 0.15 : 1);
      target.x += Math.sin(this.time * 61) * s;
      target.z += Math.cos(this.time * 47) * s;
    }
    this.camera.fov = lerp(this.titleFov, 28, k);
    this.camera.updateProjectionMatrix();
    this.setCam(this.camera, target, lerp(a.dist, b.dist, k), lerp(a.elev, b.elev, k), lerp(a.yaw, 0, k) + sway);
    this.camera.updateMatrixWorld(true);
    const far = this.camera.position.length();
    shared.uFogRange.value.set(lerp(70, far + 60, k), lerp(560, far + 420, k));
  }

  // Point de la mer sous un pixel de l'écran.
  pick(px, py) {
    const v = new Vector3((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.camera);
    const o = this.camera.position;
    v.sub(o);
    if (v.y > -0.01) v.y = -0.01;
    const t = -o.y / v.y;
    return { x: o.x + v.x * t, y: o.z + v.z * t };
  }

  project(x, y, z = 0) {
    const v = new Vector3(x, z, y).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }

  // --- Synchronisation avec la nuit ------------------------------------------

  setPalette(name) {
    this.pal = PALETTES[name] ?? PALETTES.calme;
  }

  beginNight(night) {
    this.clear();
    this.bounds = night.bounds;
    this.setPalette(night.plan.weather);
    this.dawnGoal = 0;
    this.fitCamera();
    this.syncReefs(night);
  }

  clear() {
    for (const map of [this.ships, this.reefs, this.foes]) {
      for (const o of map.values()) this.drop(o);
      map.clear();
    }
    if (this.boss) for (const m of this.boss.parts) this.scene.remove(m);
    this.boss = null;
    this.bakeField([]);
  }

  // Écran d'accueil : quelques navires passent au large.
  parade() {
    const t = this.time;
    // Chacun suit une ligne derrière l'île, d'un bord à l'autre.
    const yaw = this.titleCam.yaw;
    const pass = (id, type, far, speed, offset) => {
      const span = 190 + far;
      const along = (((t * speed + offset) % span) + span) % span - span / 2;
      const h = (speed > 0 ? 0 : Math.PI) - yaw;
      return { id, type, x: along * Math.cos(yaw) - far * Math.sin(yaw), y: -along * Math.sin(yaw) - far * Math.cos(yaw), h, r: 2, v: Math.abs(speed), state: 'dock', bump: 0, bite: 0, held: 0 };
    };
    return { ships: [pass(-1, 'voilier', 30, 2.4, 70), pass(-2, 'paquebot', 105, -3, 150), pass(-3, 'barque', 52, -2, 60), pass(-4, 'cargo', 78, 2.2, 160)] };
  }

  drop(o) {
    this.scene.remove(o.mesh);
    o.mesh.material.dispose();
    if (o.own) o.mesh.geometry.dispose();
  }

  model(key, make) {
    return (this.geo[key] ??= make());
  }

  syncReefs(night) {
    const ids = night.reefs.map((r) => r.id).join();
    if (ids !== this.reefKey) {
      this.bakeField(night.reefs);
      const live = new Set(night.reefs.map((r) => r.id));
      for (const [id, o] of this.reefs) if (!live.has(id)) {
        this.drop(o);
        this.reefs.delete(id);
      }
      for (const r of night.reefs) if (!this.reefs.has(r.id)) {
        const mesh = new Mesh(M.reef(r.r, r.shape, r.buoy), this.objMat({ base: 0.62 }));
        mesh.position.set(r.x, 0, r.y);
        this.scene.add(mesh);
        this.reefs.set(r.id, { mesh, own: true, rise: r.born > 0 ? 0 : 1 });
      }
    }
    night.reefs.forEach((r, i) => {
      if (i < 19) this.seaU.uSeen.value[i] = r.seen;
      const u = this.reefs.get(r.id).mesh.material.uniforms;
      u.uSeen1.value = r.seen;
      u.uHide.value = r.buoy ? 0.3 : 0.74 * (1 - r.seen);
    });
    this.seaU.uSeen.value[19] = 0;
  }

  syncShips(night, dt) {
    const live = new Set();
    for (const s of night.ships) {
      live.add(s.id);
      let o = this.ships.get(s.id);
      if (!o) {
        const mesh = new Mesh(this.model(s.type, M.shipModels[s.type]), this.objMat(s.ghost ? { opacity: 0.8, base: 1.6 } : { base: s.raft ? 1.7 : 1.25 }));
        mesh.rotation.order = 'YXZ';
        this.scene.add(mesh);
        o = { mesh, wake: [], next: 0, size: 1 };
        this.ships.set(s.id, o);
      }
      const { mesh } = o;
      const t = this.time;
      const y = waveAt(s.x, s.y, t) * 0.8;
      const f = 2.2;
      const c = Math.cos(s.h);
      const n = Math.sin(s.h);
      const pitch = (waveAt(s.x + c * f, s.y + n * f, t) - waveAt(s.x - c * f, s.y - n * f, t)) / (2 * f);
      const roll = (waveAt(s.x - n * f, s.y + c * f, t) - waveAt(s.x + n * f, s.y - c * f, t)) / (2 * f);
      let sink = 0;
      if (s.state === 'sink') sink = Math.min(1, s.dockT / 2.6);
      mesh.position.set(s.x, y - sink * 7.5 + (s.held ? Math.sin(t * 9) * 0.25 - 0.3 : 0), s.y);
      mesh.rotation.set(-roll * 0.8 + sink * 0.9, -s.h, pitch * 0.8 + sink * 0.75 + Math.sin(t * 20) * 0.08 * s.bump);
      const scale = s.state === 'dock' && s.inside ? Math.max(0.01, Math.min(1, (s.y - 10.6) / 5)) : 1;
      mesh.scale.setScalar(scale * 1.06);
      const u = mesh.material.uniforms;
      if (s.ghost) u.uOpacity.value = 0.35 + 0.45 * clamp01(s.hp / 2.4);
      u.uHurt.value = Math.max(clamp01(s.bump) * 0.5, s.bite > 0.05 ? 0.3 + 0.25 * Math.sin(t * 16) : 0);
      this.drawWake(s, o, dt);
      if (!s.ghost && !s.raft && s.state === 'sail') this.drawCourse(s);
      if (s.state === 'sink') {
        if (Math.random() < dt * 26) this.bubble(s.x, s.y);
      } else {
        const [lx, ly] = M.LANTERN_AT[s.type];
        const col = s.ghost ? GHOST : WARM;
        const gx = s.x + c * lx;
        const gz = s.y + n * lx;
        this.glow.put(gx, y + ly * 1.06, gz, 3.6 + Math.sin(t * 7 + s.id) * 0.25, col, 0.85 * scale);
        this.addSeaGlow(s.x + c * 2, s.y + n * 2, s.ghost ? 9 : 8, s.ghost ? 0.55 : 0.5, col);
      }
    }
    for (const [id, o] of this.ships) if (!live.has(id)) {
      this.drop(o);
      this.ships.delete(id);
    }
  }

  drawWake(s, o, dt) {
    o.next -= dt;
    if (o.next <= 0 && s.v > 0.6 && s.state !== 'sink') {
      o.next = 0.16;
      o.wake.unshift({ x: s.x - Math.cos(s.h) * s.r * 1.6, y: s.y - Math.sin(s.h) * s.r * 1.6, h: s.h, w: s.r * 0.5, a: Math.min(1, s.v / 5) });
      if (o.wake.length > 20) o.wake.pop();
    }
    const col = s.ghost ? GHOST : FOAM;
    const P = (p, side, k, inner) => {
      const w = p.w + k * 0.17 - (inner ? 0.42 + k * 0.03 : 0);
      const x = p.x - Math.sin(p.h) * side * w;
      const z = p.y + Math.cos(p.h) * side * w;
      return [x, waveAt(x, z, this.time) + 0.16, z];
    };
    for (let i = 0; i + 1 < o.wake.length; i++) {
      const p = o.wake[i];
      const q = o.wake[i + 1];
      const a0 = 0.62 * p.a * (1 - i / 20);
      const a1 = 0.62 * q.a * (1 - (i + 1) / 20);
      for (const side of [-1, 1]) this.ribbons.quad(P(p, side, i, true), P(p, side, i, false), P(q, side, i + 1, false), P(q, side, i + 1, true), col, a0, a1);
    }
  }

  // Ligne pointillée devant chaque navire : sa route s'il n'est plus guidé.
  drawCourse(s) {
    const danger = s.danger < 4.2;
    const len = Math.min(danger ? Math.max(3, s.danger * s.v) : 15, 17);
    const col = danger ? DANGER : CREAM;
    const a = danger ? 0.95 : s.lit ? 0.62 : 0.4;
    const c = Math.cos(s.h);
    const n = Math.sin(s.h);
    const w = danger ? 0.36 : 0.26;
    const start = s.r * 2.3;
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      const d0 = start + (len * i) / steps;
      const d1 = start + (len * (i + 1)) / steps;
      const at = (d, side) => {
        const x = s.x + c * d - n * side * w;
        const z = s.y + n * d + c * side * w;
        return [x, waveAt(x, z, this.time) + 0.45, z];
      };
      const fade = (k) => (danger ? a : a * (1 - k / steps));
      this.ribbons.quad(at(d0, -1), at(d0, 1), at(d1, 1), at(d1, -1), col, fade(i), fade(i + 1), d0 / 2.4, d1 / 2.4);
    }
  }

  syncFoes(night, dt) {
    const live = new Set();
    const t = this.time;
    for (const f of night.foes) {
      live.add(f.id);
      let o = this.foes.get(f.id);
      if (!o) {
        const kinds = {
          ombre: () => new Mesh(this.model('ombre', M.shadeModel), this.objMat({ defines: { SHADE: 1 }, base: 0.9 })),
          phalene: () => new Mesh(this.model('phalene', M.mothModel), this.objMat({ defines: { WING: 1 }, base: 1.5 })),
          kraken: () => new Mesh(this.model('kraken', M.tentacleModel), this.objMat({ defines: { TENTACLE: 1 }, base: 1.9 })),
          feu: () => new Group(),
        };
        o = { mesh: kinds[f.type](), grow: 0 };
        this.scene.add(o.mesh);
        this.foes.set(f.id, o);
        if (f.type === 'feu') o.mesh.material = { dispose() {} };
      }
      const m = o.mesh;
      const y = waveAt(f.x, f.y, t);
      const burn = f.lit ? 0.5 + 0.3 * Math.sin(t * 30) : f.stun > 0 ? 0.35 : 0;
      if (m.material.uniforms) m.material.uniforms.uHurt.value = burn;
      if (f.type === 'ombre') {
        m.position.set(f.x, y + 0.25, f.y);
        m.rotation.y = -f.h;
        m.scale.setScalar(1.15 * (0.55 + 0.45 * clamp01(f.hp)));
        for (const s of [-1, 1]) {
          const ex = f.x + Math.cos(f.h) * 2 - Math.sin(f.h) * s * 0.8;
          const ez = f.y + Math.sin(f.h) * 2 + Math.cos(f.h) * s * 0.8;
          this.glow.put(ex, y + 1.8, ez, 1.7, DANGER, 0.8);
        }
        if (Math.random() < dt * 9) this.soft.add({ x: f.x, y: 0.6, z: f.y, vy: 1.2, size: 1.2, grow: 0.9, life: 1.1, color: [0.12, 0.07, 0.2], alpha: 0.5 });
      } else if (f.type === 'phalene') {
        m.position.set(f.x, 4.2 + Math.sin(t * 3 + f.phase) * 1.1, f.y);
        m.rotation.y = -f.h;
        m.scale.setScalar(1.2);
      } else if (f.type === 'kraken') {
        const up = f.state === 'bubble' ? 0 : 1;
        o.grow += (up - o.grow) * Math.min(1, dt * 2.6);
        m.position.set(f.x, y - 9.5 * (1 - o.grow), f.y);
        m.scale.setScalar(1.12);
        m.visible = o.grow > 0.02;
        const bend = m.material.uniforms.uBend;
        bend.value += ((f.prey ? 1 : 0) - bend.value) * Math.min(1, dt * 3);
        if (up && Math.random() < dt * 8) this.bubble(f.x, f.y);
        if (f.state === 'bubble') {
          for (let i = 0; i < 2; i++) if (Math.random() < dt * 22) this.bubble(f.x + (Math.random() - 0.5) * 9, f.y + (Math.random() - 0.5) * 9);
          this.glow.put(f.x, 0.6, f.y, 7 + Math.sin(t * 6), VIOLET, 0.3, 2);
        }
      } else if (f.type === 'feu') {
        const r = night.reefs.find((k) => k.id === f.reef);
        const h = 4.4 + (r ? r.r * 0.9 : 0) + Math.sin(t * 2 + f.id) * 0.8;
        const p = 1 + 0.18 * Math.sin(t * 11 + f.id);
        const k = clamp01(f.hp / f.maxHp);
        this.glow.put(f.x, h, f.y, 6.2 * p * (0.5 + 0.5 * k), WISP, 0.75);
        this.glow.put(f.x, h, f.y, 1.8 * p, [1, 1, 1], 0.9);
        this.addSeaGlow(f.x, f.y, 15, 0.75, WISP);
        if (Math.random() < dt * 12) this.glow.add({ x: f.x + (Math.random() - 0.5), y: h, z: f.y, vy: 2.4, vx: (Math.random() - 0.5) * 1.4, size: 0.7, grow: -0.4, life: 0.9, color: WISP, alpha: 0.8 });
      }
      if (f.lit && Math.random() < dt * 34) this.spark(f.x, 1.6, f.y, WARM);
    }
    for (const [id, o] of this.foes) if (!live.has(id)) {
      this.scene.remove(o.mesh);
      o.mesh.material.dispose();
      this.foes.delete(id);
    }
  }

  syncBoss(night) {
    const b = night.boss;
    if (!b) return;
    if (!this.boss) {
      const parts = [new Mesh(this.model('tete', M.leviathanHead), this.objMat({ base: 1.35 }))];
      for (let i = 0; i < 15; i++) parts.push(new Mesh(this.model('anneau', M.leviathanSegment), parts[0].material));
      for (const m of parts) this.scene.add(m);
      this.boss = { parts, sink: 0 };
    }
    const { parts } = this.boss;
    const t = this.time;
    this.boss.sink += ((b.state === 'dead' ? 1 : 0) - this.boss.sink) * 0.012;
    const down = this.boss.sink * 14;
    const u = parts[0].material.uniforms;
    u.uHurt.value = b.state === 'stun' ? 0.25 + (b.lit ? 0.35 + 0.2 * Math.sin(t * 30) : 0) : 0;
    const rear = b.state === 'aim' ? 2.6 : b.state === 'stun' ? -0.6 : 0.8;
    const head = parts[0];
    head.position.set(b.x, rear + Math.sin(t * 2.2) * 0.4 - down, b.y);
    head.rotation.set(0, -b.h, b.state === 'aim' ? 0.3 : 0);
    head.scale.setScalar(1.18);
    const c = Math.cos(b.h);
    const s = Math.sin(b.h);
    if (b.state !== 'dead') for (const k of [-1, 1]) {
      const pulse = b.state === 'aim' ? 5.2 + Math.sin(t * 24) * 1.2 : b.state === 'stun' ? 1.6 : 3.2;
      this.glow.put(b.x + c * 2.2 - s * k * 2.1, rear + 2.7, b.y + s * 2.2 + c * k * 2.1, pulse, b.state === 'aim' || b.state === 'charge' ? DANGER : arr('#ffcf4a'), 0.9);
    }
    // Les anneaux suivent la trace de la tête, à espacement constant.
    let seg = 1;
    let need = 3.4;
    let prev = b;
    for (const p of b.trail) {
      const d = Math.hypot(p.x - prev.x, p.y - prev.y);
      let along = need;
      while (along <= d && seg < parts.length) {
        const m = parts[seg];
        const k = 1.3 * (1 - Math.pow(seg / parts.length, 2) * 0.76);
        m.visible = true;
        m.position.set(lerp(prev.x, p.x, along / d), Math.sin(seg * 0.95 - t * 2.4) * 1.7 - 0.7 - down, lerp(prev.y, p.y, along / d));
        m.rotation.y = -Math.atan2(prev.y - p.y, prev.x - p.x);
        m.scale.setScalar(k);
        seg++;
        along += 2.7;
      }
      need = along - d;
      prev = p;
    }
    for (; seg < parts.length; seg++) parts[seg].visible = false;
    if (b.state === 'aim') {
      const d = Math.hypot(b.aim.x - b.x, b.aim.y - b.y) || 1;
      const nx = (b.aim.x - b.x) / d;
      const ny = (b.aim.y - b.y) / d;
      const w = 1.5;
      const L = 82;
      this.ribbons.quad([b.x - ny * w, 0.9, b.y + nx * w], [b.x + ny * w, 0.9, b.y - nx * w], [b.x + nx * L + ny * w, 0.9, b.y + ny * L - nx * w], [b.x + nx * L - ny * w, 0.9, b.y + ny * L + nx * w], DANGER, 0.75, 0.05, 0, L / 5);
    }
    if (b.state === 'charge') for (let i = 0; i < 3; i++) this.splash(b.x, b.y, 1, 9);
    if (b.state === 'dead' && Math.random() < 0.5) this.bubble(b.x + (Math.random() - 0.5) * 16, b.y + (Math.random() - 0.5) * 16);
  }

  addSeaGlow(x, z, r, a, col) {
    if (this.glowCount >= 10) return;
    this.seaU.uGlows.value[this.glowCount].set(x, z, r, a);
    this.seaU.uGlowCols.value[this.glowCount++].set(...col);
  }

  // --- Effets ----------------------------------------------------------------

  splash(x, z, n = 14, power = 8) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = power * (0.3 + Math.random() * 0.7);
      this.soft.add({ x, y: 0.4, z, vx: Math.cos(a) * v * 0.6, vz: Math.sin(a) * v * 0.6, vy: v * 1.15, grav: 17, size: 0.35 + Math.random() * 0.5, life: 1.3, color: FOAM, alpha: 0.9, kind: 1 });
    }
  }
  spark(x, y, z, color) {
    const a = Math.random() * Math.PI * 2;
    this.glow.add({ x: x + Math.cos(a), y, z: z + Math.sin(a), vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: 4 + Math.random() * 4, size: 0.9, grow: -0.8, life: 0.7, color, alpha: 1 });
  }
  bubble(x, z) {
    this.soft.add({ x: x + (Math.random() - 0.5) * 3, y: 0.35, z: z + (Math.random() - 0.5) * 3, size: 0.3, grow: 1.5, life: 0.8, color: FOAM, alpha: 0.7, kind: 2 });
  }
  ring(x, z, color, size = 3, grow = 14, life = 0.8) {
    this.glow.add({ x, y: 0.7, z, size, grow, life, color, alpha: 0.9, kind: 2 });
  }

  handle(events) {
    for (const e of events) {
      if (e.type === 'port') {
        this.ring(PORT.x, PORT.y, WARM);
        for (let i = 0; i < 16; i++) this.spark(PORT.x, 2, PORT.y, i % 2 ? WARM : CREAM);
      } else if (e.type === 'rescape') {
        this.ring(PORT.x, PORT.y, CREAM, 3, 20, 1.1);
        for (let i = 0; i < 26; i++) this.spark(PORT.x, 2, PORT.y, i % 2 ? WARM : CREAM);
      } else if (e.type === 'perdu') {
        this.splash(e.x, e.y, 26, 11);
        this.ring(e.x, e.y, DANGER, 2, 11, 1);
        this.shake = Math.max(this.shake, 0.55);
      } else if (e.type === 'choc' || e.type === 'heurt') {
        this.splash(e.x, e.y, 9, 7);
        this.shake = Math.max(this.shake, 0.25);
      } else if (e.type === 'brule') {
        for (let i = 0; i < 18; i++) this.spark(e.x, 1.5, e.y, i % 3 ? WARM : VIOLET);
        for (let i = 0; i < 6; i++) this.soft.add({ x: e.x + (Math.random() - 0.5) * 3, y: 1, z: e.y + (Math.random() - 0.5) * 3, vy: 2.5, size: 1.6, grow: 2, life: 1.2, color: [0.2, 0.14, 0.3], alpha: 0.55 });
      } else if (e.type === 'kraken') {
        this.splash(e.x, e.y, 30, 12);
        this.shake = Math.max(this.shake, 0.4);
      } else if (e.type === 'eclat') {
        this.flash = 1;
        this.ring(0, 0, CREAM, 6, 95, 0.9);
      } else if (e.type === 'foudre') {
        this.lightningFx = 1;
      } else if (e.type === 'fracas') {
        this.splash(e.x, e.y, 50, 15);
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * 6.28;
          this.soft.add({ x: e.x, y: 2, z: e.y, vx: Math.cos(a) * 11, vz: Math.sin(a) * 11, vy: 9 + Math.random() * 7, grav: 18, size: 0.7 + Math.random() * 0.6, life: 1.6, color: [0.42, 0.42, 0.46], alpha: 1, kind: 1 });
        }
        this.shake = 1;
      } else if (e.type === 'phare') {
        this.shake = 1;
        this.blackout = 1.4;
      } else if (e.type === 'blesse') {
        for (let i = 0; i < 20; i++) this.spark(e.x, 3, e.y, DANGER);
        this.shake = Math.max(this.shake, 0.5);
      } else if (e.type === 'leviathan' || e.type === 'rugit' || e.type === 'rage') {
        this.shake = Math.max(this.shake, 0.45);
      } else if (e.type === 'recif') {
        this.splash(e.x, e.y, 24, 10);
      } else if (e.type === 'victoire') {
        this.shake = 1;
        for (let i = 0; i < 50; i++) this.spark(e.x + (Math.random() - 0.5) * 12, 3, e.y + (Math.random() - 0.5) * 12, i % 2 ? WARM : CREAM);
      }
    }
  }

  // --- Image -------------------------------------------------------------------

  update(night, dt) {
    this.time += dt;
    const t = this.time;
    shared.uTime.value = t;
    const mix = Math.min(1, dt * 1.6);
    for (const k in this.palNow) this.palNow[k].lerp(hex(this.pal[k]), mix);
    shared.uAmbient.value.copy(this.palNow.ambient);
    shared.uMoonCol.value.copy(this.palNow.moon);
    this.dawn += (this.dawnGoal - this.dawn) * Math.min(1, dt * 1.3);
    shared.uDawn.value = this.dawn;
    shared.uFog.value.copy(this.palNow.horizon).lerp(new Color(0.96, 0.66, 0.48), this.dawn * 0.75);
    S.swell.value += (({ orage: 1.7, courant: 1.25, brume: 0.7 }[night?.plan.weather] ?? 1) - S.swell.value) * Math.min(1, dt);

    const flashT = night ? night.flashTime / FLASH_TIME : 0;
    this.flash = Math.max(0, this.flash - dt * 1.4);
    this.lightningFx = Math.max(0, this.lightningFx - dt * 1.5);
    const bolt = this.lightningFx > 0 ? this.lightningFx * (0.55 + 0.45 * Math.sin(t * 50)) : 0;
    shared.uFlash.value = Math.min(1, Math.max(smooth(clamp01(flashT * 1.6)) * 0.8 + this.flash * 0.4, bolt * 0.8));

    this.updateWeather(night, dt);
    this.glowCount = 0;
    this.addSeaGlow(-6, 19.6, 8, 0.5, arr('#ff5a4a'));
    this.addSeaGlow(6, 19.6, 8, 0.5, arr('#57e08a'));
    this.glow.step(dt);
    this.soft.step(dt);
    this.ribbons.begin();

    this.blackout = Math.max(0, this.blackout - dt);
    const lampOn = (1 - this.dawn) * (this.blackout > 0 ? (Math.sin(t * 40) > 0.4 ? 0.5 : 0.05) : 1);
    if (night) {
      const b = night.beam;
      shared.uSpot.value.set(b.x, b.y, b.R, lampOn * (b.held ? 1 : 0.72));
      shared.uSpot2.value.set(b.mx, b.my, Math.max(b.mR, 0.01), b.mR > 0 ? lampOn * 0.8 : 0);
      this.syncReefs(night);
      this.syncShips(night, dt);
      this.syncFoes(night, dt);
      this.syncBoss(night);
    } else {
      const a = t * 0.42 + 1.2;
      shared.uSpot.value.set(Math.cos(a) * 62, Math.sin(a) * 62, 12, lampOn);
      shared.uSpot2.value.set(-Math.cos(a) * 62, -Math.sin(a) * 62, 12, lampOn);
      if (!this.reefs.size) this.syncShips(this.parade(), dt);
    }
    for (let i = this.glowCount; i < 10; i++) this.seaU.uGlows.value[i].w = 0;
    this.beam2.visible = shared.uSpot2.value.w > 0;

    // Halos de la lanterne et des feux du port
    const L = shared.uLamp.value;
    const near = 1 - smooth(clamp01(this.view));
    this.glow.put(L.x, L.y, L.z, 7 + near * 3 + Math.sin(t * 5) * 0.2, CREAM, 0.95 * lampOn);
    this.glow.put(L.x, L.y, L.z, 15 + near * 8, WARM, 0.35 * lampOn);
    this.glow.put(-6, 4.2, 19.2, 3, arr('#ff5a4a'), (0.6 + 0.3 * Math.sin(t * 2.4)) * (1 - this.dawn));
    this.glow.put(6, 4.2, 19.2, 3, arr('#57e08a'), (0.6 + 0.3 * Math.sin(t * 2.4)) * (1 - this.dawn));
    this.ribbons.end();
    this.glow.flush();
    this.soft.flush();
    this.updateCamera(dt);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
