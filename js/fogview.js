// L'image de « La purée de pois » : la brume, que le son écarte un moment, et le butor. Les règles sont dans foghorn.js.
import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, Color, DataTexture, DoubleSide, LinearFilter, Mesh, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector2, Vector4,
} from '../vendor/three.min.js';
import { PUFF, halfOf, reachOf } from './foghorn.js';
import { clamp, wrap } from './space.js';
import { Builder } from './models.js';
import { shared, waveAt } from './shaders.js';
import { arr, CREAM, DANGER, GOLD } from './fx.js';

const NX = 72; // points de la carte de brume, en largeur
const MOST = 6; // cercles de son à l'image
const CLOSE = 0.34; // la brume se referme, par seconde
const LEAF = arr('#a8c25a'); // la couleur du chant du butor
// La brume de chaque mer : son creux, et ses volutes.
const TINTS = {
  cap: ['#48646e', '#8ba5a8'], glace: ['#62808f', '#b4cdd6'], feu: ['#5d4a4c', '#a88276'], ys: ['#3f6a66', '#86b3a4'], bout: ['#4a4468', '#8e84b8'],
  ciel: ['#6b7ba0', '#c0c8e2'], sable: ['#7d6148', '#cba678'], miroir: ['#59689a', '#aab6e0'], meca: ['#6a5638', '#b89a68'],
};

const VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
precision highp float;
#define MOST ${MOST}
varying vec2 vP;
uniform sampler2D uMap;
uniform vec2 uSize;
uniform vec3 uLow, uHigh, uSong;
uniform float uTime, uThick, uCharge;
uniform vec4 uAim;             // cap, demi-angle, portée, présence
uniform vec4 uWave[MOST];      // x, z, rayon, force
uniform vec4 uWay[MOST];       // cap, demi-angle, portée, 1 pour le butor
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float turn(float a) { return abs(mod(a + 3.14159265, 6.2831853) - 3.14159265); }
void main() {
  // Des volutes : chaque étage tourne un peu, et le premier emporte les autres.
  const mat2 T = mat2(0.80, 0.60, -0.60, 0.80);
  vec2 q = T * vP * 0.036 + uTime * vec2(0.03, 0.014);
  float big = vn(q);
  vec2 q2 = T * q * 2.3 + vec2(big * 2.4, -big * 1.8) - uTime * vec2(0.02, 0.04);
  float mid = vn(q2);
  float fine = vn(T * q2 * 2.2 + vec2(-mid, mid) * 1.6 + uTime * vec2(0.05, -0.03));
  float n = big * 0.48 + mid * 0.33 + fine * 0.19;
  // Ce que le son a écarté. Au-delà de la carte, rien ne s'ouvre jamais.
  vec2 uv = (vP + (vec2(mid, fine) - 0.5) * 3.4) / uSize + 0.5;
  vec2 rim = smoothstep(vec2(0.0), vec2(0.04), uv) * smoothstep(vec2(0.0), vec2(0.04), 1.0 - uv);
  float open = texture2D(uMap, uv).r * rim.x * rim.y;
  // Autour de l'île, la lampe perce un peu ; la tour dépasse, d'où l'ovale.
  float d = length((vP - vec2(0.0, 0.5)) * vec2(1.0, 0.86));
  open = max(open, 1.0 - smoothstep(12.0, 27.0, d + (n - 0.5) * 9.0));
  float clear = smoothstep(0.2, 0.8, open + (n - 0.5) * 0.5);
  vec3 col = mix(uLow, uHigh, smoothstep(0.24, 0.78, n));
  // Au bord d'une trouée, la brume repoussée s'épaissit.
  col = mix(col, uHigh * 1.12, 0.55 * smoothstep(0.0, 0.3, open) * (1.0 - clear));
  col += vec3(0.42, 0.30, 0.13) * exp(-d * 0.05) * (0.7 + 0.5 * n);
  float a = (1.0 - clear) * uThick;

  // Là où l'on vise : un éventail à peine plus clair, qui se remplit à mesure que la corne se gonfle.
  float from = length(vP);
  float off = turn(atan(vP.y, vP.x) - uAim.x);
  float cone = (1.0 - smoothstep(uAim.y - 0.03, uAim.y + 0.03, off)) * smoothstep(9.0, 15.0, from) * (1.0 - smoothstep(uAim.z - 3.0, uAim.z, from)) * uAim.w;
  float side = (1.0 - smoothstep(0.0, 0.7, abs(off - uAim.y) * from)) * smoothstep(9.0, 15.0, from) * step(from, uAim.z) * uAim.w;
  float tip = (1.0 - smoothstep(0.0, 0.8, abs(from - uAim.z))) * step(off, uAim.y) * uAim.w;
  vec3 warm = vec3(1.0, 0.90, 0.66);
  float glow = cone * (0.10 + 0.14 * uCharge) + max(side, tip) * (0.35 + 0.4 * uCharge);
  col = mix(col, warm, glow);
  a = max(a, glow * uThick);

  // Les cercles de son : une crête, et deux rides qui la suivent.
  for (int i = 0; i < MOST; i++) {
    vec4 w = uWave[i];
    if (w.w <= 0.0) continue;
    vec2 p = vP - w.xy;
    float r = length(p);
    float in1 = 1.0 - smoothstep(uWay[i].y - 0.05, uWay[i].y + 0.02, turn(atan(p.y, p.x) - uWay[i].x));
    if (uWay[i].y > 3.1) in1 = 1.0;
    float k = r - w.z;
    float crest = exp(-k * k * 0.42) + 0.5 * exp(-(k + 4.5) * (k + 4.5) * 0.7) + 0.28 * exp(-(k + 8.5) * (k + 8.5) * 0.9);
    crest *= in1 * w.w * step(3.0, r);
    col = mix(col, mix(warm, uSong, uWay[i].w), min(1.0, crest));
    a = max(a, min(1.0, crest) * uThick * 0.92);
  }
  gl_FragColor = vec4(col, a);
}`;

function build(w, night, g) {
  const { x, y } = w.seaU.uFieldSize.value;
  const ny = Math.round((NX * y) / x);
  Object.assign(g, { nx: NX, ny, w: x, h: y, open: new Float32Array(NX * ny) });
  g.tex = new DataTexture(new Uint8Array(NX * ny * 4), NX, ny, RGBAFormat, UnsignedByteType);
  g.tex.minFilter = g.tex.magFilter = LinearFilter;
  g.tex.wrapS = g.tex.wrapT = ClampToEdgeWrapping;
  const R = 420;
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-R, 2, -R, -R, 2, R, R, 2, R, -R, 2, -R, R, 2, R, R, 2, -R]), 3));
  const [low, high] = TINTS[night.plan.sea];
  g.u = {
    uMap: { value: g.tex }, uSize: { value: new Vector2(x, y) }, uLow: { value: new Color(...arr(low)) }, uHigh: { value: new Color(...arr(high)) }, uSong: { value: new Color(...LEAF) },
    uTime: shared.uTime, uThick: { value: 0 }, uCharge: { value: 0 }, uAim: { value: new Vector4() },
    uWave: { value: Array.from({ length: MOST }, () => new Vector4()) }, uWay: { value: Array.from({ length: MOST }, () => new Vector4()) },
  };
  const mesh = new Mesh(geo, new ShaderMaterial({ uniforms: g.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 15; // par-dessus tout ce qui flotte
  mesh.own = true;
  g.parts.push(w.add(mesh));
}

// La carte : le son ouvre ce qu'il traverse, un navire qui a répondu garde son feu, et la brume se referme.
function clearing(night, g, dt) {
  const { open, nx, ny } = g;
  const [sx, sy] = [g.w / nx, g.h / ny];
  const at = (i, j) => [(i + 0.5) * sx - g.w / 2, (j + 0.5) * sy - g.h / 2];
  for (let i = 0; i < open.length; i++) open[i] = Math.max(0, open[i] - CLOSE * dt);
  const waves = night.waves.filter((v) => !v.song);
  if (waves.length) for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
    const [x, y] = at(i, j);
    const d = Math.hypot(x, y);
    for (const v of waves) {
      if (d > v.r || d < v.was - 9) continue;
      const off = Math.abs(wrap(Math.atan2(y, x) - v.a)) * d;
      open[k] = Math.max(open[k], clamp((v.half * d + 2.5 - off) / 6, 0, 1) * clamp((v.r - d + 1) / 6, 0, 1));
    }
  }
  const hole = (o, r, k) => {
    const [i0, i1] = [o.x - r, o.x + r].map((v) => clamp(Math.floor((v + g.w / 2) / sx), 0, nx - 1));
    const [j0, j1] = [o.y - r, o.y + r].map((v) => clamp(Math.floor((v + g.h / 2) / sy), 0, ny - 1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, y] = at(i, j);
      const v = clamp((r - Math.hypot(x - o.x, y - o.y)) / 3.5, 0, 1) * k;
      if (v > open[j * nx + i]) open[j * nx + i] = v;
    }
  };
  for (const s of night.ships) if (s.shown > 0 || s.state !== 'sail') hole(s, 8.5, s.state === 'sail' ? Math.min(1, s.shown * 0.8) : 1);
  const { butor } = night;
  if (butor?.state === 'vole') hole(butor, 9, 1);
  else if (butor?.sung) hole(butor, 7, clamp(1.5 - (5.4 - butor.t) * 0.5, 0, 1));
  const { data } = g.tex.image;
  for (let i = 0; i < open.length; i++) data[i * 4] = open[i] * 255;
  g.tex.needsUpdate = true;
}

// --- Le butor : une bouteille à plumes, le bec au ciel --------------------------------------------

function butorModel() {
  const b = new Builder();
  const [buff, brown, dark] = ['#c9a263', '#7a5530', '#3d2a1a'];
  for (const s of [-1, 1]) {
    b.pole(0.1, 0, s * 0.42, 1.5, 0.1, '#8fa04a');
    for (const a of [-0.5, 0, 0.5]) b.tri([0.1, 0.06, s * 0.42], [0.1 + Math.cos(a) * 0.9, 0.04, s * 0.42 + Math.sin(a) * 0.9], [0.1 + Math.cos(a) * 0.8, 0.04, s * 0.42 + Math.sin(a) * 0.9 + 0.12], '#8fa04a');
  }
  b.loft([
    { x: -2.3, y: 1.5, h: 0.12, w: 0.35, color: dark }, { x: -1.5, y: 1.85, h: 0.55, w: 0.7, color: brown }, { x: -0.3, y: 2.3, h: 1.05, w: 1.15, color: buff },
    { x: 0.7, y: 2.9, h: 1.0, w: 1.0, color: brown }, { x: 1.2, y: 3.6, h: 0.72, w: 0.72, color: buff },
  ], 9, { belly: '#e6cf98' });
  // Le cou, tendu, et la tête renversée
  b.lathe(1.15, 0, [
    { y: 3.1, r: 0.78, color: buff }, { y: 3.9, r: 0.6, color: '#e6cf98' }, { y: 4.7, r: 0.5, color: buff }, { y: 5.4, r: 0.52, color: '#e6cf98' }, { y: 5.9, r: 0.4, color: brown }, { y: 6.2, r: 0.18, color: dark },
  ], 9);
  b.tri([1.05, 6.05, 0.16], [1.05, 6.05, -0.16], [1.35, 7.7, 0], '#d9c04a');
  b.tri([1.35, 6.0, 0.14], [1.05, 6.05, 0.16], [1.35, 7.7, 0], '#a8922e');
  b.tri([1.05, 6.05, -0.16], [1.35, 6.0, -0.14], [1.35, 7.7, 0], '#a8922e');
  // Les rayures : pour se croire dans des roseaux
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(1.5 - i * 0.08, 3.5 + i * 0.5, s * (0.3 + 0.03 * (i % 2)), 0.16, 0.34, 0.1, dark);
  for (const s of [-1, 1]) b.box(1.32, 5.62, s * 0.44, 0.2, 0.2, 0.1, '#ffd23c', { glow: 0.8 });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.box(-1.3 + i * 0.36, 2.35 + (i % 2) * 0.24, s * (0.78 + 0.05 * i), 0.18, 0.42, 0.14, i % 2 ? dark : brown);
  return b.build();
}
function wingModel() {
  const b = new Builder();
  const pts = [[0.9, 0], [1.1, 1.6], [0.4, 3.6], [-0.6, 3.9], [-1.1, 2.2], [-1.0, 0]];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [p, q, r] = [pts[0], pts[i], pts[i + 1]];
    b.tri([p[0], 0, p[1]], [q[0], 0.12, q[1]], [r[0], 0, r[1]], i % 2 ? '#a57c46' : '#7a5530');
  }
  for (const z of [1.2, 2.3, 3.2]) b.box(-0.2, 0.1, z, 1.3, 0.05, 0.16, '#3d2a1a');
  return b.build();
}

function drawButor(w, night, g) {
  const { butor: b } = night;
  if (!g.bird) {
    const mat = w.objMat({ base: 1.9 });
    g.bird = new Mesh(w.model('butor', butorModel), mat);
    g.wings = [1, -1].map(() => {
      const m = new Mesh(w.model('butor-aile', wingModel), mat);
      g.bird.add(m);
      return m;
    });
    g.parts.push(w.add(g.bird));
  }
  g.bird.visible = !!b;
  if (!b) return;
  const t = w.time;
  const flies = b.state === 'vole';
  const reef = night.reefs.find((r) => r.id === b.reef);
  const base = waveAt(b.x, b.y, t) * 0.6 + (reef ? reef.r * 0.62 : 1.5);
  // Quand il chante, il se gonfle, puis se vide d'un coup.
  const since = 5.4 - b.t;
  const puffed = flies ? 0 : b.sung && since < 0.8 ? Math.sin((since / 0.8) * Math.PI) * 0.3 : clamp(1 - b.t / 1.1, 0, 1) * 0.22;
  g.bird.rotation.set(0, -b.h, flies ? -0.5 : 0);
  g.bird.position.set(b.x, flies ? base + Math.min(9, b.t * 6) : base, b.y);
  g.bird.scale.set(1.45 + puffed * 0.8, 1.45 + puffed * 0.3, 1.45 + puffed * 1.1);
  g.wings.forEach((m, i) => {
    const s = i ? -1 : 1;
    m.visible = flies;
    m.scale.set(1.3, 1, s * 1.15);
    m.position.set(0, 2.9, s * 0.8);
    m.rotation.x = s * -Math.sin(t * 13) * 0.85;
  });
}

// Le bout de la corne se gonfle, et l'air manque quand elle est vide.
function drawHorn(w, night, g, dt) {
  const { horn } = night;
  const live = night.tale.act === 'brume' ? 1 : 0;
  g.seen = clamp((g.seen ?? 0) + (live ? dt * 2 : -dt * 3), 0, 1);
  const push = horn.on ? horn.push : 0;
  const far = Math.hypot(night.hw, night.hh) + 4;
  g.u.uAim.value.set(horn.a, halfOf(push), reachOf(push, far), g.seen * (horn.on ? 1 : horn.air < PUFF ? 0.25 : 0.55));
  g.u.uCharge.value = horn.on ? 0.3 + 0.7 * push : 0;
  const [x, y] = [Math.cos(horn.a) * 7, Math.sin(horn.a) * 7];
  if (horn.on) w.glow.put(x, 9, y, 3 + push * 7 + Math.sin(w.time * 30) * 0.4, push > 0.97 ? GOLD : CREAM, 0.5 + 0.4 * push);
}

export const puree = {
  draw(w, night, g, dt) {
    if (!g.tex) build(w, night, g);
    const sunny = night.tale.act === 'soleil';
    if (sunny) w.dawnGoal = 1;
    // La brume tombe pendant que la vue s'élève, et fond au soleil.
    const goal = sunny ? 0 : clamp((w.view - 0.55) / 0.4, 0, 1);
    g.u.uThick.value += (goal - g.u.uThick.value) * Math.min(1, dt * (sunny ? 1.4 : 5));
    clearing(night, g, dt);
    g.u.uWave.value.forEach((v, i) => {
      const o = night.waves[i];
      if (!o) return void (v.w = 0);
      v.set(o.x, o.y, o.r, (o.song ? 0.8 : 0.6 + 0.4 * o.power) * clamp((o.reach - o.r) / 10, 0, 1));
      g.u.uWay.value[i].set(o.a, o.half, o.reach, o.song ? 1 : 0);
    });
    drawHorn(w, night, g, dt);
    drawButor(w, night, g);
    for (const s of night.ships) if (s.state === 'sail' && s.charm > 0) w.glow.put(s.x, 6 + Math.sin(w.time * 4), s.y, 2.6, LEAF, 0.7);
  },
  handle(w, g, e) {
    if (e.type === 'trompe') {
      w.shake = Math.max(w.shake, 0.05 + 0.13 * e.power + (e.all ? 0.12 : 0));
      if (e.all) w.ring(0, 0, GOLD, 6, 40, 1);
    } else if (e.type === 'butor-vole') for (let i = 0; i < 12; i++) w.soft.add({ x: e.x, y: 4, z: e.y, vx: (Math.random() - 0.5) * 9, vz: (Math.random() - 0.5) * 9, vy: 3 + Math.random() * 3, grav: 3, size: 0.4, life: 1.6, color: i % 2 ? GOLD : CREAM, alpha: 0.9, kind: 1 });
    else if (e.type === 'charme') w.ring(e.x, e.y, LEAF, 2, 8, 0.6);
    else if (e.type === 'choc') w.ring(e.x, e.y, DANGER, 2, 10, 0.6);
  },
};
