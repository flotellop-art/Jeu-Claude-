// La boule à neige : l'île du joueur sous un verre, posée sur la table du gardien, et le paquet qui la cache d'abord.
// Pendant qu'elle est en scène, elle prend la place de la mer et du ciel ; tout le reste de l'image attend.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, LinearFilter, Mesh, ShaderMaterial, Vector2, Vector3, Vector4 } from '../vendor/three.min.js';
import * as S from './shaders.js';
import { BOWL, Snow, drift, relief } from './flakes.js';
import { Particles, CREAM, GOLD, WARM } from './fx.js';
import { Builder, TAU } from './models.js';
import { lightNow } from './paint.js';
import { makeRng } from './rng.js';

const { shared } = S;
const TABLE = -9;
const MIDDLE = 12.6; // la hauteur que l'on regarde
const YAW = 0.42;
const FLAKES = 820;
const BOX = { half: 27, high: 45 }; // le paquet
const LIGHTS = 26;
const TINTS = [[1, 0.42, 0.3], [1, 0.8, 0.4], [0.45, 0.85, 0.55], [0.5, 0.74, 1], [1, 0.62, 0.8], [1, 0.9, 0.7]];

const plain = (list, size) => new BufferAttribute(new Float32Array(list), size);

// Le mur flou et ses lumières de fête, la table, et l'ombre de ce qui est posé dessus. Un seul rectangle, derrière tout.
const ROOM_VERT = /* glsl */ `
varying vec2 vP;
void main() { vP = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
const ROOM_FRAG = /* glsl */ `
precision highp float;
varying vec2 vP;
uniform vec2 uTan, uShift, uLift;
uniform vec4 uEye;             // hauteur visée, recul, élévation, table
uniform vec4 uDots[${LIGHTS}]; // x, y, rayon, teinte
uniform vec3 uHues[6];
uniform float uTime, uBox;
float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(41.3, 289.1))) * 4375.5453); }
void main() {
  vec2 q = (vP - uShift) * uTan;
  float s = sin(uEye.z), c = cos(uEye.z);
  vec3 d = normalize(vec3(q.x, -s + q.y * c, -c - q.y * s));
  vec3 o = vec3(0.0, uEye.x + uEye.y * s, uEye.y * c);
  float t = (uEye.w - o.y) / min(d.y, -1e-4);
  float z = o.z + d.z * t;
  // Le mur du fond, dans la pénombre
  float high = clamp((d.y + 0.25) * 1.5, 0.0, 1.0);
  vec3 wall = mix(vec3(0.20, 0.11, 0.09), vec3(0.055, 0.045, 0.085), high);
  wall += vec3(0.34, 0.17, 0.07) * exp(-3.2 * length(q - vec2(-uTan.x * 0.75, 0.10)));
  for (int i = 0; i < ${LIGHTS}; i++) {
    vec4 b = uDots[i];
    float r = length(q - vec2(b.x * uTan.x, b.y)) / b.z;
    if (r > 1.0) continue;
    float a = 0.5 + 0.5 * sin(uTime * (0.5 + 0.13 * mod(b.w * 7.0, 5.0)) + b.w * 9.0);
    wall += uHues[int(mod(b.w, 6.0))] * (0.20 + 0.16 * a) * (0.72 + 0.5 * smoothstep(0.55, 0.95, r)) * (1.0 - smoothstep(0.88, 1.0, r));
  }
  vec3 col = wall;
  if (d.y < -0.01 && z > -88.0) {
    vec2 p = vec2(o.x + d.x * t, z);
    float plank = p.y / 13.0;
    float n = grain(vec2(3.0, plank));
    vec2 g = vec2(p.x * 0.045 + n * 9.0, p.y);
    float vein = sin(g.y * 2.1 + sin(g.x * 2.3) * 1.5 + sin(g.x * 5.1 + g.y * 0.7) * 0.5) * 0.5 + 0.5;
    vec3 wood = mix(vec3(0.30, 0.165, 0.095), vec3(0.43, 0.245, 0.135), 0.35 * vein + 0.65 * n);
    wood *= 0.72 + 0.28 * smoothstep(0.0, 0.05, min(fract(plank), 1.0 - fract(plank)));
    // La lampe est à gauche, un peu devant
    float pool = exp(-dot(p - vec2(-22.0, 22.0), p - vec2(-22.0, 22.0)) / 5200.0);
    vec3 lit = wood * (0.30 + 1.25 * pool) + vec3(0.10, 0.055, 0.02) * pool;
    float up = max(uLift.y, 0.0);
    vec2 foot = p - vec2(uLift.x + 9.0 + up * 0.7, -7.0 - up * 0.4);
    float wide = mix(29.0, 33.0, uBox) + up * 0.35;
    float shade = 1.0 - smoothstep(wide * 0.62, wide * 1.28, uBox > 0.5 ? max(abs(foot.x), abs(foot.y)) : length(foot * vec2(0.86, 1.0)));
    lit *= 1.0 - shade * mix(0.68, 0.34, clamp(up / 16.0, 0.0, 1.0));
    float touch = 1.0 - smoothstep(24.0, 36.0, length(p - vec2(uLift.x, 0.0)));
    lit *= 1.0 - 0.55 * touch * (1.0 - clamp(up / 5.0, 0.0, 1.0));
    // Le verre rassemble la lumière de la lampe en un croissant, derrière lui
    float ring = length((p - vec2(uLift.x + 31.0, -17.0)) * vec2(1.0, 1.35));
    lit += vec3(1.0, 0.72, 0.38) * 0.22 * exp(-pow((ring - 10.0) / 4.6, 2.0)) * smoothstep(-6.0, 12.0, p.x - uLift.x - 26.0) * (1.0 - uBox) * (1.0 - clamp(up / 14.0, 0.0, 1.0));
    col = mix(lit, wall, smoothstep(-52.0, -88.0, z));
  }
  col *= 1.0 - 0.34 * dot(vP, vP) * 0.5;
  gl_FragColor = vec4(col, 1.0);
}`;

const GLASS_VERT = /* glsl */ `
varying vec3 vN, vE, vW;
uniform float uMid;
void main() {
  vW = position;
  vec4 e = viewMatrix * vec4(position, 1.0);
  vN = mat3(viewMatrix) * normalize(position - vec3(0.0, uMid, 0.0));
  vE = e.xyz;
  gl_Position = projectionMatrix * e;
}`;
const GLASS_FRAG = /* glsl */ `
precision highp float;
varying vec3 vN, vE, vW;
uniform float uLow;
float pane(vec2 p, vec2 size) {
  vec2 a = abs(p);
  vec2 e = 1.0 - smoothstep(size - 0.02, size, a);
  return e.x * e.y * smoothstep(0.004, 0.016, a.x) * smoothstep(0.004, 0.016, a.y);
}
void main() {
  if (vW.y < uLow) discard;
  vec3 n = normalize(vN), v = normalize(-vE);
  float f = dot(n, v);
  float rim = pow(1.0 - abs(f), 2.6);
  // Le bord du verre prend la lumière de la pièce ; le fond, à peine.
  vec3 col = mix(vec3(0.60, 0.78, 0.95), vec3(1.0, 0.80, 0.55), smoothstep(-0.5, 0.7, -n.x * 0.7 - n.y * 0.3)) * rim * (f > 0.0 ? 0.62 : 0.2);
  if (f > 0.0) {
    // La fenêtre s'y reflète, à gauche, et la lampe, en bas à droite
    vec2 p = n.xy - vec2(-0.50, 0.50);
    p = mat2(0.82, 0.57, -0.57, 0.82) * p;
    col += vec3(0.86, 0.93, 1.0) * pane(p * vec2(1.0, 1.25), vec2(0.15, 0.115)) * 0.62;
    col += vec3(1.0, 0.86, 0.62) * exp(-520.0 * dot(n.xy - vec2(0.60, -0.42), n.xy - vec2(0.60, -0.42))) * 0.8;
    float arc = length(n.xy);
    col += vec3(1.0, 0.92, 0.80) * 0.22 * smoothstep(0.80, 0.86, arc) * (1.0 - smoothstep(0.88, 0.93, arc)) * smoothstep(0.35, 0.95, dot(normalize(n.xy), normalize(vec2(-0.75, 0.62))));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const PLATE_VERT = /* glsl */ `
attribute vec2 at;
varying vec2 vU;
varying vec3 vN;
void main() {
  vU = at;
  vN = mat3(viewMatrix) * normalize(vec3(position.x, 0.0, position.z));
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
const PLATE_FRAG = /* glsl */ `
precision mediump float;
varying vec2 vU;
varying vec3 vN;
uniform sampler2D uWords;
void main() {
  float ink = texture2D(uWords, vU).a;
  float shine = pow(max(dot(normalize(vN), normalize(vec3(-0.42, 0.1, 0.9))), 0.0), 7.0);
  vec3 brass = mix(vec3(0.62, 0.42, 0.17), vec3(1.0, 0.86, 0.52), 0.25 + 0.75 * shine);
  float edge = min(min(vU.x, 1.0 - vU.x) * 7.4, min(vU.y, 1.0 - vU.y));
  brass *= 0.72 + 0.28 * smoothstep(0.05, 0.10, edge);
  gl_FragColor = vec4(mix(brass, brass * 0.26, ink), 1.0);
}`;

const quad = () => {
  const g = new BufferGeometry();
  g.setAttribute('position', plain([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  return g;
};

function glassModel() {
  const [rows, seg] = [26, 48];
  const p = [];
  const at = (j, i) => {
    const e = (j / rows) * Math.PI - Math.PI / 2;
    const a = (i / seg) * TAU;
    return [Math.cos(a) * Math.cos(e) * BOWL.r, BOWL.y + Math.sin(e) * BOWL.r, Math.sin(a) * Math.cos(e) * BOWL.r];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) p.push(...at(j, i), ...at(j + 1, i), ...at(j + 1, i + 1), ...at(j, i), ...at(j + 1, i + 1), ...at(j, i + 1));
  const g = new BufferGeometry();
  g.setAttribute('position', plain(p, 3));
  return g;
}

function standModel() {
  const b = new Builder();
  const [dark, wood, light, gold] = ['#4a2719', '#6b3a24', '#7d4830', '#c9963e'];
  b.lathe(0, 0, [
    { y: TABLE, r: 28, color: dark }, { y: TABLE + 1.1, r: 28.4, color: wood }, { y: TABLE + 1.7, r: 27.2, color: gold }, { y: TABLE + 2.2, r: 27.2, color: light },
    { y: TABLE + 3, r: 26.2, color: wood }, { y: TABLE + 6.4, r: 25.7, color: light }, { y: TABLE + 7.2, r: 26.4, color: gold }, { y: TABLE + 7.8, r: 26.4, color: light }, { y: BOWL.low + 0.5, r: 24.6, color: light }, { y: BOWL.low + 0.5, r: 23.2, color: wood },
  ], 56, { cap: false });
  return b.build();
}

// La neige sous l'île, en anneaux.
function groundModel() {
  const b = new Builder();
  const [rows, seg] = [16, 48];
  const at = (j, i) => {
    const [r, a] = [(j / rows) * 23.6, (i / seg) * TAU];
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    return [x, drift(x, z), z];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) b.quad(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i + 1), (i + j) % 2 ? '#dfeaf4' : '#e8f1f8');
  return b.build();
}

// La clef du ressort, sur le côté du socle : son axe est x.
function keyModel() {
  const b = new Builder();
  b.box(1.6, -0.35, 0, 3.4, 0.7, 0.7, '#a87a30');
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const [a, c] = [(i / 9) * TAU, ((i + 1) / 9) * TAU];
    const at = (k, r, x) => [x, s * 1.7 + Math.cos(k) * r, Math.sin(k) * r];
    for (const [x, tone] of [[3.1, '#c9963e'], [3.7, '#dcae55']]) b.quad(at(a, 1.7, x), at(c, 1.7, x), at(c, 0.8, x), at(a, 0.8, x), tone);
    b.quad(at(a, 1.7, 3.1), at(c, 1.7, 3.1), at(c, 1.7, 3.7), at(a, 1.7, 3.7), '#b8862f');
  }
  return b.build();
}

// Le paquet : quatre pans qui tombent, et un couvercle avec son nœud.
const PAPER = ['#b8322c', '#a92b27', '#e8c25a', '#f6dfa0'];
function sideModel() {
  const b = new Builder();
  const { half, high } = BOX;
  const n = 6;
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
    const [w, h] = [(2 * half) / n, high / 5];
    const [x, y] = [-half + i * w, j * h];
    b.quad([x, y, 0], [x + w, y, 0], [x + w, y + h, 0], [x, y + h, 0], PAPER[(i + j) % 2]);
    // Une petite étoile par carreau
    const [cx, cy] = [x + w / 2, y + h / 2];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + (i % 2 ? 0.4 : 0);
      b.tri([cx + Math.cos(a) * 1.5, cy + Math.sin(a) * 1.5, 0.12], [cx + Math.cos(a + 1.57) * 0.4, cy + Math.sin(a + 1.57) * 0.4, 0.12], [cx + Math.cos(a - 1.57) * 0.4, cy + Math.sin(a - 1.57) * 0.4, 0.12], '#d98a5a');
    }
  }
  b.box(0, 0, 0.2, 7, high, 0.5, PAPER[2], { topColor: PAPER[3] });
  return b.build();
}
function lidModel() {
  const b = new Builder();
  const w = BOX.half * 2 + 2.6;
  b.box(0, -5, 0, w, 6, w, '#c33a32', { topColor: '#cf443a' });
  b.box(0, -5.1, 0, w + 0.6, 6.4, 7, PAPER[2], { topColor: PAPER[3] });
  b.box(0, -5.1, 0, 7, 6.4, w + 0.6, PAPER[2], { topColor: PAPER[3] });
  // Le nœud : deux grandes boucles, deux petites, et leur cœur
  for (const [turn, long, wide] of [[0.5, 14, 6], [0.5 + Math.PI, 14, 6], [2.1, 10, 5], [2.1 + Math.PI, 10, 5]]) b.place([0, 1.3, 0], turn, () => {
    const n = 9;
    const at = (i, s) => {
      const a = (i / n) * TAU;
      return [((1 - Math.cos(a)) / 2) * long, Math.sin(a) * wide * 0.52 + ((1 - Math.cos(a)) / 2) * 3.4, s * (1.4 + 1.4 * Math.sin(a / 2))];
    };
    for (let i = 0; i < n; i++) b.quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), PAPER[i % 2 ? 2 : 3]);
  });
  b.box(0, 1, 0, 4, 3.6, 4, PAPER[2], { top: 0.8, topColor: PAPER[3] });
  return b.build();
}

export class GlobeView {
  constructor(world) {
    this.w = world;
    const free = { uBowl: { value: new Vector3() } }; // le socle et le paquet dépassent du verre, et c'est normal
    const solid = (key, make, base = 1) => {
      const mesh = new Mesh(world.model(key, make), world.objMat({ base }));
      Object.assign(mesh.material.uniforms, free);
      return mesh;
    };
    this.room = new Mesh(quad(), new ShaderMaterial({
      uniforms: {
        uTan: { value: new Vector2() }, uShift: { value: new Vector2() }, uLift: { value: new Vector2() }, uEye: { value: new Vector4() }, uTime: shared.uTime, uBox: { value: 0 },
        uDots: { value: this.lights() }, uHues: { value: TINTS.map((c) => new Vector3(...c)) },
      },
      vertexShader: ROOM_VERT, fragmentShader: ROOM_FRAG, depthTest: false, depthWrite: false,
    }));
    this.room.renderOrder = -5;
    this.stand = solid('boule-socle', standModel);
    this.key = solid('boule-clef', keyModel, 1.15);
    this.key.rotation.order = 'YXZ';
    this.key.position.set(Math.cos(0.5) * 26, TABLE + 4.6, -Math.sin(0.5) * 26);
    this.ground = new Mesh(world.model('boule-neige', groundModel), world.objMat({ base: 0.86 }));
    this.glass = new Mesh(world.model('boule-verre', glassModel), new ShaderMaterial({
      uniforms: { uLow: { value: BOWL.low }, uMid: { value: BOWL.y } }, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    }));
    this.glass.renderOrder = 12;
    this.plate = this.brass();
    this.sides = [0, 1, 2, 3].map((i) => {
      const mesh = solid('paquet-pan', sideModel, 1.05);
      mesh.rotation.order = 'YXZ';
      const a = (i / 4) * TAU;
      mesh.position.set(Math.sin(a) * BOX.half, TABLE, Math.cos(a) * BOX.half);
      mesh.rotation.y = a;
      return mesh;
    });
    this.lid = solid('paquet-couvercle', lidModel, 1.05);
    this.own = [this.room, this.stand, this.key, this.ground, this.glass, this.plate, ...this.sides, this.lid];
    for (const mesh of this.own) {
      mesh.frustumCulled = false;
      world.scene.add(mesh);
    }
    this.flakes = new Particles(world.scene, false, FLAKES);
    this.own.push(this.flakes.mesh);
    this.snow = new Snow(FLAKES, drift, 7);
    this.lean = 0; // le téléphone que l'on penche, en radians
    this.eye = { yaw: YAW, elev: 0.17, to: 0.17, roll: 0, turned: false, spin: 0, idle: 0 };
    this.off = { x: 0, y: 0, vx: 0, vy: 0 };
    this.free = { top: 0, bottom: 0, left: 0 };
    this.box = null; // le paquet : { open } de 0, fermé, à 1, grand ouvert
    this.shaking = 0;
    this.playing = 0; // la vitesse du ressort
    this.events = [];
    this.key0 = '';
    this.before = { id: world.festive.id, year: world.festive.year };
    world.festive.set('noel', this.before.year);
    this.settle();
  }

  // Les lumières floues : un sapin à droite, une guirlande en haut.
  lights() {
    const r = makeRng(24);
    return Array.from({ length: LIGHTS }, (_, i) => {
      if (i < 9) return new Vector4(-1.1 + i * 0.28 + r.range(-0.05, 0.05), 0.17 + 0.05 * Math.sin(i * 1.4) + r.range(0, 0.03), r.range(0.026, 0.038), i * 1.37 + 0.2);
      const k = (i - 9) / (LIGHTS - 9);
      const y = -0.17 + k * 0.36;
      return new Vector4(0.72 + r.range(-0.38, 0.38) * (1 - k * 0.92), y, r.range(0.022, 0.046), i * 1.71 + 0.4);
    });
  }

  // La plaque de laiton du socle, et ce qu'on y a gravé.
  brass() {
    const [n, r, wide] = [16, 26.25, 0.62];
    const [p, uv] = [[], []];
    const at = (i, j) => {
      const a = YAW - wide / 2 + (i / n) * wide;
      p.push(Math.sin(a) * r, TABLE + 3.15 + j * 3, Math.cos(a) * r);
      uv.push(i / n, j);
    };
    for (let i = 0; i < n; i++) for (const [di, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) at(i + di, j);
    const g = new BufferGeometry();
    g.setAttribute('position', plain(p, 3));
    g.setAttribute('at', plain(uv, 2));
    this.page = Object.assign(document.createElement('canvas'), { width: 768, height: 144 });
    this.words = new CanvasTexture(this.page);
    this.words.minFilter = LinearFilter;
    this.words.generateMipmaps = false;
    return new Mesh(g, new ShaderMaterial({ uniforms: { uWords: { value: this.words } }, vertexShader: PLATE_VERT, fragmentShader: PLATE_FRAG, side: DoubleSide }));
  }
  engrave(text) {
    const c = this.page.getContext('2d');
    const { width: w, height: h } = this.page;
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = 78;
    do c.font = `${size}px Limelight, serif`; while (c.measureText(text).width > w * 0.86 && (size -= 4) > 20);
    c.fillText(text, w / 2, h / 2 + size * 0.04);
    this.words.needsUpdate = true;
  }

  // La neige tient sur ce que l'île montre à présent.
  settle() {
    const { w } = this;
    const key = `${w.seaId}-${w.island.geometry.id}-${w.village.geometry.id}`;
    if (key === this.key0) return;
    this.key0 = key;
    this.snow.lay(relief([w.island, w.village, w.festive.meshes[0]].filter(Boolean).map((m) => m.geometry.getAttribute('position')?.array ?? [])));
  }

  close() {
    const { w } = this;
    for (const mesh of this.own) {
      w.scene.remove(mesh);
      mesh.material.dispose();
    }
    for (const mesh of [this.room, this.plate, this.flakes.mesh]) mesh.geometry.dispose();
    this.words.dispose();
    shared.uBowl.value.set(0, 0, 0);
    w.festive.set(this.before.id, this.before.year);
  }

  // --- Les gestes ---------------------------------------------------------------------

  // Un doigt qui tire, en pixels : lentement il tourne la boule, d'un coup sec il la secoue.
  push(dx, dy) {
    const over = Math.cos(this.eye.roll) < 0 ? -1 : 1;
    this.eye.idle = 0;
    this.eye.yaw -= dx * 0.008 * over;
    this.snow.stir(0, -dx * 0.0016);
    this.eye.to = Math.max(0.03, Math.min(0.62, this.eye.to + dy * 0.0022));
    this.knock(dx * this.unit * 6, -dy * this.unit * 6);
  }
  // Un élan, en unités par seconde.
  knock(vx, vy) {
    const { off } = this;
    off.vx = Math.max(-130, Math.min(130, off.vx + vx));
    off.vy = Math.max(-130, Math.min(130, off.vy + vy));
  }
  turn(a) {
    this.eye.idle = 0;
    this.eye.yaw += a;
  }
  shake() {
    this.shaking = 1.15;
  }
  flip() {
    this.eye.turned = !this.eye.turned;
    return this.eye.turned;
  }
  open() {
    if (this.box && !this.box.t) this.box.t = 0.001;
  }

  // --- L'image ------------------------------------------------------------------------

  move(dt) {
    const { off, eye, snow } = this;
    if (this.shaking > 0) {
      this.shaking -= dt;
      const k = Math.min(1, this.shaking * 3);
      this.knock(Math.cos(this.shaking * 19) * 900 * k * dt, (Math.sin(this.shaking * 11) * 380 + 260) * k * dt);
    }
    // La boule tourne sur elle-même quand on la retourne, et se tient alors au-dessus de la table.
    const goal = eye.turned ? Math.PI : eye.roll > Math.PI * 0.99 || eye.back ? TAU : 0;
    eye.back = goal === TAU;
    eye.rate = (eye.rate ?? 0) + ((goal - eye.roll) * 26 - (eye.rate ?? 0) * 9) * dt;
    eye.roll += eye.rate * dt;
    if (eye.back && TAU - eye.roll < 0.01 && Math.abs(eye.rate) < 0.05) Object.assign(eye, { roll: 0, rate: 0, back: false });
    const lift = Math.sin(eye.roll) ** 2 * 11 + (1 - Math.cos(eye.roll)) * 1.2;
    off.vx += (-off.x * 62 - off.vx * 8) * dt;
    off.vy += ((lift - off.y) * 62 - off.vy * 8) * dt;
    off.x += off.vx * dt;
    off.y += off.vy * dt;
    const speed = Math.hypot(off.vx, off.vy);
    if (off.y < 0 && lift < 0.2) {
      if (off.vy < -14) {
        this.events.push({ type: 'pose', k: Math.min(1, -off.vy / 70) });
        snow.stir(1.2);
      }
      off.y = 0;
      off.vy = Math.max(0, -off.vy * 0.18);
    }
    if (speed > 12) snow.stir((speed - 12) * dt * 0.85, off.vx * dt * 0.012);
    snow.stir(Math.abs(eye.rate) * dt * 0.9);
    eye.idle += dt;
    if (eye.idle > 3 && !this.box) eye.yaw += dt * 0.07;
    eye.elev += (eye.to - eye.elev) * Math.min(1, dt * 6);
    this.speed = speed;
  }

  // Le haut de la pièce, vu de la boule que l'on penche.
  get up() {
    const { yaw, elev, roll } = this.eye;
    const f = [-Math.sin(yaw) * Math.cos(elev), -Math.sin(elev), -Math.cos(yaw) * Math.cos(elev)];
    const [c, s] = [Math.cos(roll + this.lean), Math.sin(roll + this.lean)];
    const k = f[1] * (1 - c);
    return [f[0] * k - f[2] * s, c + f[1] * k, f[2] * k + f[0] * s];
  }

  update(dt) {
    const { w, eye } = this;
    w.time += dt;
    const t = w.time;
    this.move(dt);
    shared.uTime.value = t;
    // La lumière de la pièce : chaude, et douce.
    shared.uAmbient.value.setRGB(0.40, 0.37, 0.42);
    shared.uMoonCol.value.setRGB(0.62, 0.50, 0.36);
    shared.uDawn.value = 0;
    shared.uFlash.value = 0;
    shared.uFogRange.value.set(9000, 9900);
    shared.uHaze.value = 0.95;
    shared.uFlip.value = 1;
    shared.uBowl.value.set(BOWL.y, BOWL.r - 0.15, BOWL.low);
    for (const m of [w.island, w.village, ...w.movers.map((o) => o.mesh)]) m.material.uniforms.uBase.value = 1.12;
    // La petite lampe tourne, et balaie la neige.
    const [r, g, b] = lightNow(w.light, t, w.lamp);
    shared.uBeamCol.value.setRGB(r, g, b);
    const a = t * 0.5;
    shared.uSpot.value.set(Math.cos(a) * 15.5, Math.sin(a) * 15.5, 5.2, this.box ? 0 : 0.62);
    for (const o of [shared.uSpot2, shared.uSpot3, shared.uSpot4, shared.uMate, shared.uFlare]) o.value.w = 0;
    shared.uTwin.value = 0;

    const shown = !this.box || this.box.t > 0;
    w.glow.step(dt);
    w.soft.step(dt);
    this.flakes.count = 0;
    if (shown) {
      w.animateVillage(dt);
      w.festive.draw(dt);
      if (w.cock) w.cock.rotation.y = a;
      const L = shared.uLamp.value;
      w.glow.put(L.x, L.y, L.z, 5 + Math.sin(t * 5) * 0.15, [CREAM[0] * r, (CREAM[1] * g) / 0.93, (CREAM[2] * b) / 0.77], 0.9);
      w.glow.put(L.x, L.y, L.z, 10, [WARM[0] * r, (WARM[1] * g) / 0.93, (WARM[2] * b) / 0.77], 0.3);
      this.snow.step(dt, this.up);
      const { p, look, rest } = this.snow;
      for (let i = 0; i < this.snow.n; i++) {
        const { size, gold, phase } = look[i];
        const near = Math.max(0, 1 - Math.hypot(p[i * 3] - shared.uSpot.value.x, p[i * 3 + 2] - shared.uSpot.value.y) / 6) * 0.2;
        if (gold) this.flakes.put(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], size * 0.8, GOLD, 0.45 + 0.55 * Math.sin(t * 5 + phase), 1);
        else this.flakes.put(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], size * (rest[i] === 1 ? 1.5 : 1), [0.86 + near, 0.92 + near * 0.6, 0.98], 0.94, rest[i] === 1 ? 3 : 1);
      }
    }
    this.flakes.flush();
    this.key.rotation.y = 0.5;
    this.key.rotation.x += this.playing * dt * 1.1;
    this.unwrap(dt);
    w.glow.flush();
    w.soft.flush();
    this.frame(w.w, w.h);
    eye.yaw %= TAU;
  }

  // Les pans du paquet tombent, le couvercle s'envole.
  unwrap(dt) {
    const { box, w } = this;
    if (!box) return;
    if (box.t > 0) {
      const old = box.t;
      box.t += dt;
      if (old < 0.02) for (let i = 0; i < 60; i++) {
        const a = Math.random() * TAU;
        const v = 14 + Math.random() * 30;
        w.glow.add({ x: Math.cos(a) * 20, y: 34, z: Math.sin(a) * 20, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 16 + Math.random() * 30, grav: 34, size: 0.7 + Math.random() * 0.8, life: 1.6 + Math.random(), color: Math.random() < 0.5 ? GOLD : CREAM, alpha: 1 });
      }
      if (old < 0.85 && box.t >= 0.85) this.events.push({ type: 'pan' });
    }
    const fall = Math.max(0, Math.min(1, (box.t - 0.25) / 0.6));
    const bounce = box.t > 0.85 ? Math.exp(-(box.t - 0.85) * 7) * Math.abs(Math.sin((box.t - 0.85) * 13)) * 0.12 : 0;
    for (const mesh of this.sides) mesh.rotation.x = (Math.PI / 2) * (fall * fall) - bounce;
    this.lid.position.set(0, TABLE + BOX.high + box.t * 58 + box.t * box.t * 30, 0);
    this.lid.rotation.set(box.t * 1.3, box.t * 1.7, 0);
    if (box.t > 3.2) {
      this.box = null;
      this.events.push({ type: 'ouvert' });
    }
  }

  // Place la caméra pour que la boule tienne dans la partie libre de l'image.
  frame(wide, high) {
    const { w, eye, off, room } = this;
    const cam = w.camera;
    const { top, bottom, left } = this.free;
    const [fw, fh] = [Math.max(120, wide - left), Math.max(120, high - top - bottom)];
    cam.fov = 34;
    cam.aspect = wide / high;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const flat = this.box && this.box.t < 1 ? 1 : 0; // un paquet fermé est plus large que la boule
    this.fat = (this.fat ?? flat) + (flat - (this.fat ?? flat)) * 0.06;
    const [across, tall] = [61 + 20 * this.fat, 52 + 14 * this.fat];
    const dist = Math.max((across * high) / (fw * 2 * half), (tall * high) / (fh * 2 * half)) + 20;
    this.unit = (2 * half * dist) / high;
    cam.updateProjectionMatrix();
    const shift = [left / wide, (bottom - top) / high];
    cam.projectionMatrix.elements[8] = -shift[0];
    cam.projectionMatrix.elements[9] = -shift[1];
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    w.setCam(cam, new Vector3(0, MIDDLE, 0), dist, eye.elev, eye.yaw);
    cam.rotateZ(-eye.roll);
    cam.translateX(-off.x);
    cam.translateY(-off.y);
    cam.updateMatrixWorld(true);
    const u = room.material.uniforms;
    u.uTan.value.set(half * cam.aspect, half);
    u.uShift.value.set(...shift);
    u.uLift.value.set(off.x, off.y);
    u.uEye.value.set(MIDDLE, dist, eye.elev, TABLE);
    u.uBox.value = this.box && this.box.t < 0.3 ? 1 : 0;
  }

  // Rien d'autre que la boule : la mer, le ciel et les navires se cachent le temps d'une image.
  render() {
    const { w } = this;
    const open = !this.box || this.box.t > 0;
    const isle = open ? [w.island, w.village, w.cock, w.beam1, ...w.movers.map((o) => o.mesh), ...w.festive.meshes] : [];
    const kept = new Set([this.room, w.glow.mesh, w.soft.mesh, ...isle, ...(this.box ? [...this.sides, this.lid] : []), ...(open ? [this.stand, this.key, this.ground, this.glass, this.plate, this.flakes.mesh] : [])]);
    const hidden = w.scene.children.filter((o) => o.visible && !kept.has(o));
    for (const o of hidden) o.visible = false;
    w.renderer.render(w.scene, w.camera);
    for (const o of hidden) o.visible = true;
  }

  // Une image de la boule, sans les menus.
  shot(wide, high) {
    const { w } = this;
    const { free } = this;
    this.free = { top: 0, bottom: 0, left: 0 };
    w.renderer.setPixelRatio(1);
    w.renderer.setSize(wide, high, false);
    this.frame(wide, high);
    this.render();
    const out = document.createElement('canvas');
    [out.width, out.height] = [wide, high];
    out.getContext('2d').drawImage(w.renderer.domElement, 0, 0);
    this.free = free;
    w.resize();
    this.frame(w.w, w.h);
    this.render();
    return out;
  }
}
