// L'image des imprévus (surprises.js) : canard, dauphins, oies, fennecs, patineurs, poissons de fer-blanc, voiles de régate, contrebandier, fanion de l'invité.
// Les commissions sont dans errandview.js ; le dormeur, le sous-marin et l'orchestre dans drifters.js ; les moutons, la boule et les réverbères dans pastimeview.js. `w` est le monde (scene.js).
import { Mesh } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { waveAt } from './shaders.js';
import { skated, skater, sledged } from './crystal.js';
import { tinFish } from './clockwork.js';
import { fennec, trailer } from './desert.js';
import { CREAM, DANGER, FOAM, GOLD, WARM } from './fx.js';
import { leapAt } from './oddkit.js';
import { GUEST_TIME, SPIS } from './surprises.js';
import { ERRAND_FX, drawErrand } from './errandview.js';
import { DRIFT_FX, makeDrifters } from './drifters.js';
import { PASTIME_FX, makePastimes } from './pastimeview.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Un carré qui bat ou qui flotte : `bends` donne la souplesse de chaque coin.
function supple(b, pts, color, glow, bends) {
  for (const k of [[0, 1, 2], [0, 2, 3]]) b.tri(...k.map((i) => pts[i]), color, glow, k.map((i) => [bends[i], 0]));
}

// --- Modèles -------------------------------------------------------------------------------

// Un canard de bain, gonflé à bloc. Le nez vers x.
function duckModel() {
  const b = new Builder();
  const [body, light, deep, beak] = ['#ffc62e', '#ffd95c', '#eea81c', '#f2702c'];
  b.loft([
    { x: -4.6, y: 2.3, h: 0.3, w: 0.35, color: light }, { x: -3.9, y: 1.7, h: 0.95, w: 1.2, color: light }, { x: -2.7, y: 1.1, h: 1.6, w: 2.3, color: body },
    { x: -0.8, y: 0.8, h: 1.95, w: 2.95, color: body }, { x: 1.2, y: 0.9, h: 2.05, w: 2.85, color: body }, { x: 2.7, y: 1.1, h: 1.6, w: 2.1, color: light }, { x: 3.6, y: 1.3, h: 0.7, w: 0.9, color: light }, { x: 3.9, y: 1.35, h: 0.05, w: 0.05, color: light },
  ], 14, { belly: deep });
  // La tête, ronde, posée un peu en avant
  b.lathe(1.5, 0, [{ y: 2.5, r: 1.2, color: body }, { y: 3.2, r: 1.75, color: body }, { y: 4.3, r: 2.05, color: light }, { y: 5.4, r: 1.75, color: light }, { y: 6.1, r: 0.95, color: light }, { y: 6.35, r: 0.2, color: light }], 13);
  b.tri([1.3, 6.2, 0], [0.5, 7.2, 0.1], [1.0, 6.2, 0.2], light);
  b.tri([1.3, 6.2, 0], [1.0, 6.2, -0.2], [0.5, 7.2, 0.1], light);
  // Le bec, à deux étages
  b.loft([{ x: 3.2, y: 4.3, h: 0.55, w: 1.05, color: beak }, { x: 4.3, y: 4.25, h: 0.36, w: 0.95, color: beak }, { x: 5.0, y: 4.45, h: 0.16, w: 0.55, color: shade(beak, 1.15) }], 9);
  b.loft([{ x: 3.1, y: 3.7, h: 0.35, w: 0.8, color: shade(beak, 0.8) }, { x: 4.4, y: 3.6, h: 0.14, w: 0.55, color: shade(beak, 0.8) }], 8);
  for (const s of [-1, 1]) {
    // Yeux et ailes
    b.lathe(2.75, s * 1.2, [{ y: 4.55, r: 0.12, color: '#22262e' }, { y: 4.7, r: 0.42, color: '#22262e' }, { y: 5.25, r: 0.42, color: '#22262e' }, { y: 5.4, r: 0.12, color: '#22262e' }], 8);
    b.box(3.1, 5.02, s * 1.32, 0.2, 0.2, 0.16, '#ffffff', { glow: 1 });
    b.quad([1.4, 1.9, s * 2.95], [-1.0, 2.5, s * 3.15], [-3.3, 2.2, s * 2.7], [-1.2, 0.9, s * 3.1], light);
    b.quad([1.4, 1.9, s * 2.75], [-1.2, 0.9, s * 2.9], [-3.3, 2.2, s * 2.5], [-1.0, 2.5, s * 2.95], deep);
  }
  return b.build();
}

// Un dauphin, ou un béluga selon la mer.
function dolphinModel(white) {
  const b = new Builder();
  const [back, side, belly] = white ? ['#eef3f4', '#dde8ec', '#c3d5dc'] : ['#4f7f98', '#6b9cb2', '#dfecee'];
  const snout = white ? [{ x: 2.3, y: 0.15, h: 0.55, w: 0.5, color: side }, { x: 2.75, y: 0.05, h: 0.2, w: 0.25, color: side }, { x: 2.85, y: 0.05, h: 0.02, w: 0.02, color: side }] : [{ x: 2.2, y: 0.1, h: 0.42, w: 0.4, color: side }, { x: 2.5, y: -0.05, h: 0.2, w: 0.24, color: side }, { x: 3.2, y: -0.1, h: 0.12, w: 0.16, color: side }, { x: 3.26, y: -0.1, h: 0.02, w: 0.02, color: side }];
  b.loft([
    { x: -3.0, y: 0.1, h: 0.16, w: 0.16, color: back }, { x: -2.0, y: 0.12, h: 0.38, w: 0.32, color: back }, { x: -0.7, y: 0.15, h: 0.72, w: 0.66, color: back },
    { x: 0.7, y: 0.18, h: 0.8, w: 0.74, color: back }, { x: 1.7, y: 0.18, h: 0.66, w: 0.6, color: back }, ...snout,
  ], 10, { belly });
  if (!white) for (const s of [-1, 1]) b.tri([0.35, 0.85, s * 0.05], [-0.75, 0.8, s * 0.05], [-0.75, 1.65, 0], shade(back, 0.9));
  for (const s of [-1, 1]) {
    b.tri([-2.8, 0.12, 0], [-3.9, 0.2, s * 1.05], [-3.2, 0.12, 0], shade(back, 0.92));
    b.tri([1.0, -0.2, s * 0.6], [0.4, -0.2, s * 0.6], [0.05, -0.75, s * 1.35], side);
    b.box(1.95, 0.25, s * 0.5, 0.16, 0.16, 0.1, '#1c2a33');
  }
  return b.build();
}

// Une oie sauvage, ailes battantes (défini WING).
function gooseModel() {
  const b = new Builder();
  b.loft([
    { x: -2.0, y: 0.1, h: 0.1, w: 0.4, color: '#f4efe4' }, { x: -1.2, y: 0, h: 0.4, w: 0.45, color: '#a08a72' }, { x: 0.1, y: 0, h: 0.52, w: 0.55, color: '#b39c82' },
    { x: 1.1, y: 0.05, h: 0.36, w: 0.36, color: '#a08a72' }, { x: 1.8, y: 0.12, h: 0.17, w: 0.17, color: '#5d4c40' }, { x: 2.9, y: 0.22, h: 0.17, w: 0.17, color: '#5d4c40' }, { x: 3.2, y: 0.24, h: 0.24, w: 0.22, color: '#5d4c40' }, { x: 3.55, y: 0.2, h: 0.12, w: 0.12, color: '#f2933c' }, { x: 3.95, y: 0.16, h: 0.05, w: 0.08, color: '#f2933c' },
  ], 8, { belly: '#efe6d6' });
  for (const s of [-1, 1]) {
    supple(b, [[0.9, 0.2, s * 0.4], [-0.7, 0.2, s * 0.4], [-0.6, 0.2, s * 2.2], [0.6, 0.2, s * 2.2]], '#8d7762', 0, [0, 0, 1, 1]);
    b.tri([0.6, 0.2, s * 2.2], [-0.6, 0.2, s * 2.2], [-0.7, 0.2, s * 4.0], '#5d4c40', 0, [[1, 0], [1, 0], [1.3, 0]]);
  }
  return b.build();
}

// Un petit voilier de régate et son spi de couleur.
function racerModel(color) {
  const b = new Builder();
  b.hull(4.8, 1.7, -0.5, 0.45, { side: '#fbf7ec', stripe: color, bottom: shade(color, 0.7), floor: '#d9b483', sheer: 0.35, rail: 0.1 });
  b.pole(0.4, 0.4, 0, 6.6, 0.07, '#6f4e33');
  const fan = (pts, mid, c) => pts.forEach((p, i) => b.tri(p, pts[(i + 1) % pts.length], mid, shade(c, [1, 0.92, 1.08, 0.96][i % 4])));
  fan([[0.3, 6.8, 0], [0.3, 1.1, 0], [-2.2, 1.15, 0.5]], [-0.6, 2.8, 0.55], '#fff8ea');
  // Le spi, gonflé devant, à deux tons
  fan([[0.5, 6.4, 0], [1.5, 3.4, -1.5], [2.6, 1.0, -0.9], [2.0, 1.1, 0.4]], [2.6, 3.0, -0.2], color);
  fan([[0.5, 6.4, 0], [2.0, 1.1, 0.4], [2.2, 1.3, 1.3], [1.2, 3.6, 1.4]], [2.3, 3.0, 0.8], shade(color, 1.15));
  // L'équipage, au rappel
  b.box(-1.0, 0.5, -0.75, 0.42, 0.7, 0.42, color);
  b.box(-1.0, 1.2, -0.78, 0.34, 0.34, 0.34, '#f0c8a4');
  b.box(-0.2, 0.5, -0.8, 0.42, 0.65, 0.42, '#2f4a5a');
  b.box(-0.2, 1.15, -0.84, 0.34, 0.34, 0.34, '#f0c8a4');
  return b.build();
}

// La vedette noire : basse, bâchée, et personne à la barre à première vue.
export function smugglerModel() {
  const b = new Builder();
  b.hull(7.6, 2.6, -0.7, 0.6, { side: '#262b3a', stripe: '#3d4560', bottom: '#171a24', floor: '#4a4038', bow: 0.95, sheer: 0.7, rail: 0.2 });
  b.box(1.0, 0.65, 0, 1.3, 0.9, 1.5, '#343b50', { top: 0.8, shift: -0.15 });
  b.box(1.55, 1.2, 0, 0.06, 0.42, 1.1, '#a07bff', { glow: 0.8 });
  // Les ballots, sous une bâche trop courte
  for (const [x, z, s] of [[-1.0, 0.45, 0.95], [-1.1, -0.5, 0.85], [-2.2, 0.35, 0.9], [-2.2, -0.55, 0.8]]) crate(b, x, 0.55, z, s);
  b.quad([-0.3, 1.75, -1.05], [-2.0, 1.6, -1.15], [-2.0, 1.6, 1.15], [-0.3, 1.75, 1.05], '#4c5670');
  b.quad([-0.3, 1.75, 1.05], [-2.0, 1.6, 1.15], [-2.1, 0.9, 1.35], [-0.2, 0.95, 1.3], '#3d4560');
  b.quad([-0.3, 1.75, -1.05], [-0.2, 0.95, -1.3], [-2.1, 0.9, -1.35], [-2.0, 1.6, -1.15], '#3d4560');
  // Le patron : un chapeau, un col relevé
  b.box(0.05, 0.65, 0.1, 0.6, 1.15, 0.75, '#1f2430', { top: 0.85 });
  b.box(0.08, 1.8, 0.1, 0.42, 0.36, 0.42, '#d9ab86');
  b.box(0.08, 2.1, 0.1, 0.95, 0.12, 0.95, '#12151d');
  b.box(0.08, 2.2, 0.1, 0.5, 0.36, 0.5, '#12151d');
  b.box(-3.5, 0.7, 0, 0.6, 0.9, 0.5, '#12151d');
  return b.build();
}
function crate(b, x, y, z, s) {
  b.box(x, y, z, s, s, s, '#a87a48', { topColor: '#c39660' });
  for (const k of [-1, 1]) {
    b.box(x, y + s * (0.5 + k * 0.36), z, s * 1.05, s * 0.14, s * 1.05, '#7a5430');
    b.box(x + k * s * 0.42, y, z, s * 0.14, s * 1.02, s * 1.06, '#7a5430');
  }
}
export function crateModel() {
  const b = new Builder();
  crate(b, 0, -0.9, 0, 2);
  b.box(0, -0.2, 1.03, 0.75, 0.62, 0.05, '#fff3d9', { glow: 0.3 });
  b.box(0, -0.05, 1.06, 0.4, 0.3, 0.05, '#d6433a', { glow: 0.3 });
  return b.build();
}
function whiteFlag() {
  const b = new Builder();
  b.pole(0, 0, 0, 3.2, 0.07, '#8a6a48');
  for (let i = 0; i < 3; i++) supple(b, [[-i * 0.6, 2.0, 0], [-(i + 1) * 0.6, 1.95, 0], [-(i + 1) * 0.6, 3.05, 0], [-i * 0.6, 3.1, 0]], shade('#fff8ea', 1 - i * 0.05), 0.35, [i / 3, (i + 1) / 3, (i + 1) / 3, i / 3]);
  return b.build();
}

// Le fanion doré de l'invité, et sa couronne.
function pennantModel() {
  const b = new Builder();
  const [gold, deep] = ['#ffcf5a', '#d9952c'];
  b.glow = 0.75;
  b.lathe(0, 0, [{ y: 0, r: 0.95, color: deep }, { y: 0.35, r: 1.0, color: gold }], 10, { cap: false });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const at = (k, r, y) => [Math.cos(a + k) * r, y, Math.sin(a + k) * r];
    b.tri(at(-0.6, 1.0, 0.33), at(0.6, 1.0, 0.33), at(0, 1.12, 1.25), gold);
    b.box(...at(0, 1.12, 1.2), 0.26, 0.26, 0.26, i % 2 ? '#ff7a5c' : '#fff3d9');
  }
  return b.build();
}

// --- Dessin --------------------------------------------------------------------------------

function part(w, key, geo, make, opts) {
  let o = w.odd.get(key);
  if (!o) {
    o = { mesh: new Mesh(w.model(geo, make), w.objMat(opts)), wake: [], next: 0 };
    w.scene.add(o.mesh);
    w.odd.set(key, o);
  }
  o.used = true;
  return o;
}

const DRAW = {
  ...makeDrifters(part),
  ...makePastimes(part),
  canard(w, n, o, dt) {
    const t = w.time;
    const d = part(w, 'canard', 'canard', duckModel, { base: 1.7 });
    const m = d.mesh;
    const y = w.pose(m, { ...o, held: 0, bump: 0 });
    // Un sursaut quand il couine, un tremblement avant de se vider.
    const hop = o.squeak > 0 ? Math.sin((o.squeak / 0.7) * Math.PI) : 0;
    const limp = o.leak ? clamp01(1 + o.t / 2.4) : 1;
    const tight = !o.leak && o.t < 4 ? Math.sin(t * 34) * 0.03 : 0;
    m.position.y = y + 0.4 + hop * 1.3 + (o.leak ? (1 - limp) * 14 : 0) + Math.sin(t * 1.9) * 0.15;
    m.rotation.x += Math.sin(t * 1.5) * 0.07 + (o.leak ? Math.sin(t * 13) * 0.7 : 0);
    m.rotation.z += Math.sin(t * 1.1) * 0.04;
    m.scale.set((1 - hop * 0.1 + tight) * (0.35 + 0.65 * limp), (1 + hop * 0.16 - tight) * (0.3 + 0.7 * limp), (1 - hop * 0.1 + tight) * (0.35 + 0.65 * limp));
    m.material.uniforms.uTint.value.setScalar(o.lit ? 1.12 : 1);
    if (o.leak) {
      for (let i = 0; i < 2; i++) w.soft.add({ x: o.x - Math.cos(o.h) * 4, y: m.position.y + 1, z: o.y - Math.sin(o.h) * 4, vx: -Math.cos(o.h) * 6, vz: -Math.sin(o.h) * 6, size: 0.6, grow: 2.2, life: 0.7, color: CREAM, alpha: 0.6 });
    } else if (!w.cloud.value) w.drawWake({ ...o, state: 'sail' }, d, dt);
    w.glow.put(o.x, y + 3.5, o.y, 12, GOLD, 0.22);
    w.addSeaGlow(o.x, o.y, 12, 0.55, GOLD);
  },

  dauphins(w, n, o, dt) {
    const t = w.time;
    const air = w.cloud.value > 0;
    const dry = w.sand.value > 0;
    const glass = w.glass.value > 0;
    const tin = w.gears.value > 0;
    const white = w.seaId === 'glace';
    for (const d of o.list) {
      const k = tin ? part(w, `d${d.id}`, `ferraille-${d.id}`, () => tinFish(d.id), { base: 1.8 }) : glass ? part(w, `d${d.id}`, `patineur-${d.id}`, () => skater(d.id), { base: 1.75, defines: { SHADE: 1 } }) : dry ? part(w, `d${d.id}`, 'fennec', fennec, { base: 1.8 }) : air ? part(w, `d${d.id}`, 'oie', gooseModel, { defines: { WING: 1 }, flap: 7 + d.id * 0.3, base: 1.9 }) : part(w, `d${d.id}`, white ? 'beluga' : 'dauphin', () => dolphinModel(white), { base: 1.7 });
      const m = k.mesh;
      m.rotation.order = 'YXZ';
      if (air) {
        m.position.set(d.x, 8.5 + Math.sin(t * 1.3 + d.id) * 0.6, d.y);
        m.rotation.set(0, -d.h, 0);
        m.scale.setScalar(1.15);
      } else if (glass) {
        // D'un pied sur l'autre : il penche, il file, et ses lames laissent deux traits.
        const push = t * 2.6 + d.id * 1.3;
        const lean = Math.sin(push);
        m.position.set(d.x - Math.sin(d.h) * lean * 0.7, 0.05, d.y + Math.cos(d.h) * lean * 0.7);
        m.rotation.set(lean * 0.24, -d.h - Math.cos(push) * 0.2, -0.04 + Math.abs(lean) * 0.08);
        m.scale.setScalar(1.3);
        if (Math.random() < dt * 5) w.spark(m.position.x - Math.cos(d.h) * 1.2, 0.3, m.position.z - Math.sin(d.h) * 1.2, FOAM);
      } else if (dry) {
        // Au galop : un petit bond à chaque foulée, et la poussière derrière.
        const stride = (t * 1.9 + d.id * 0.31) * Math.PI;
        const hop = Math.abs(Math.sin(stride));
        m.position.set(d.x, waveAt(d.x, d.y, t) + 0.25 + hop * (1.1 + 2.4 * (d.joy ?? 0)), d.y);
        m.rotation.set(0, -d.h, Math.cos(stride) * Math.sign(Math.sin(stride)) * 0.32);
        m.scale.setScalar(1.3);
        w.drawWake({ ...d, state: 'sail' }, k, dt);
      } else {
        const beat = leapAt(t, d.id);
        const leap = Math.sin(clamp01(beat / 0.55) * Math.PI);
        const pitch = beat < 0.55 ? Math.cos((beat / 0.55) * Math.PI) * 0.85 : 0;
        const y = waveAt(d.x, d.y, t) * 0.8 - 0.35 + leap * 3.1;
        m.position.set(d.x, y, d.y);
        m.rotation.set(0, -d.h, pitch);
        m.scale.setScalar(1.25);
        const wet = beat < 0.55;
        if (k.wet !== undefined && wet !== k.wet) w.splash(d.x, d.y, 7, 5);
        k.wet = wet;
      }
      const near = d.state === 'escorte' ? 1 : 0.55 + 0.25 * Math.sin(t * 5 + d.id);
      w.addSeaGlow(d.x, d.y, 6.5, 0.45 * near, FOAM);
      w.glow.put(d.x, m.position.y + 0.6, d.y, 4.6, d.state === 'escorte' ? GOLD : FOAM, 0.3 * near);
      if (d.state === 'nage' && d.held > 0) w.glow.put(d.x, 1, d.y, 3 + d.held * 8, GOLD, d.held * 1.4, 2);
    }
  },

  regate(w, n, o, dt) {
    const t = w.time;
    for (const b of o.list) {
      const race = () => racerModel(SPIS[b.spi][1]);
      const k = w.sand.value ? part(w, `r${b.spi}`, `course-${b.spi}`, () => trailer(race(), 1.5, 1.35, 0.6), { base: 1.7 }) : w.glass.value ? part(w, `r${b.spi}`, `lames-${b.spi}`, () => skated(race(), 1.9, 1.9, 0.75), { base: 1.7 }) : part(w, `r${b.spi}`, `regate-${b.spi}`, race, { base: 1.7 });
      const y = w.pose(k.mesh, { ...b, held: 0 });
      k.mesh.rotation.x += 0.16 + b.gust * 0.2 + Math.sin(t * 1.6 + b.id) * 0.05; // elles gîtent
      k.mesh.scale.setScalar(1.12);
      w.drawWake({ ...b, state: 'sail' }, k, dt);
      w.glow.put(b.x, y + 3.6, b.y, b.seen ? 6.5 : 5, b.seen ? GOLD : CREAM, b.seen ? 0.34 : 0.22);
      w.addSeaGlow(b.x, b.y, 7, b.seen ? 0.5 : 0.3, b.seen ? GOLD : CREAM);
      if (b.gust > 0.5 && Math.random() < dt * 14) w.spark(b.x - Math.cos(b.h) * 2, 3, b.y - Math.sin(b.h) * 2, CREAM);
    }
  },

  contrebandier(w, n, o, dt) {
    const t = w.time;
    const k = w.sand.value ? part(w, 'contrebandier', 'contrebandier-roues', () => trailer(smugglerModel(), 2.1, 1.5, 0.8), { base: 1.35 }) : w.glass.value ? part(w, 'contrebandier', 'contrebandier-patins', () => sledged(smugglerModel(), 2.8, 1.2, 0.9), { base: 1.35 }) : part(w, 'contrebandier', 'contrebandier', smugglerModel, { base: 1.35 });
    const y = w.pose(k.mesh, { ...o, held: 0 });
    w.drawWake({ ...o, state: 'sail' }, k, dt);
    if (o.caught) {
      const f = part(w, 'drapeau', 'drapeau', whiteFlag, { base: 1.8, defines: { SHADE: 1 } });
      f.mesh.position.set(o.x, y + 1.6, o.y);
      f.mesh.rotation.set(0, -o.h, Math.sin(t * 3) * 0.2);
      w.glow.put(o.x, y + 3, o.y, 7, CREAM, 0.35);
      return;
    }
    // Une lueur violette pour l'œil attentif, et le cercle qui se referme quand on le tient.
    w.glow.put(o.x + Math.cos(o.h) * 1.8, y + 1.6, o.y + Math.sin(o.h) * 1.8, 4 + Math.sin(t * 6) * 0.4, [0.62, 0.48, 1], 0.6);
    w.addSeaGlow(o.x, o.y, 7, 0.4, [0.62, 0.48, 1]);
    if (o.held > 0) w.glow.put(o.x, 1.2, o.y, 9 - Math.min(1, o.held / 1.3) * 5, DANGER, 0.9, 2);
  },

  invite(w, n, o) {
    const s = o.ship;
    if (!s || !(s.guest > 0) || s.state === 'sink') return;
    const t = w.time;
    const k = part(w, 'couronne', 'couronne', pennantModel, { base: 1.6 });
    const y = (w.ships.get(s.id)?.mesh.position.y ?? 0) + HIGH[s.type] + Math.sin(t * 2.4) * 0.35;
    k.mesh.position.set(s.x, y, s.y);
    k.mesh.rotation.set(0, t * 0.9, 0);
    k.mesh.scale.setScalar(1.35);
    const late = s.guest < 8 ? 0.55 + 0.45 * Math.sin(t * 12) : 1;
    w.glow.put(s.x, y + 0.7, s.y, 7, GOLD, 0.7 * late);
    w.addSeaGlow(s.x, s.y, 14, 0.75 * late, GOLD);
    w.glow.put(s.x, 1, s.y, 5 + (s.guest / GUEST_TIME) * 7, GOLD, 0.55 * late, 2);
  },
};
// Hauteur de la couronne au-dessus de chaque navire.
const HIGH = new Proxy({ barque: 6.6, voilier: 10.6, cargo: 7.6, paquebot: 9, briseglace: 8, pirogue: 6, jonque: 9.6, thonier: 10.4, souveraine: 14, ballon: 9, avion: 5, dirigeable: 7.5, palace: 9.5, felouque: 11.5, char: 11, roulotte: 9.5, serail: 12.5, gondole: 7.5, aviron: 5.5, catamaran: 13, opera: 15, ferblanc: 6.5, grenouille: 6, tortillard: 6.5, boite: 10.5 }, { get: (o, k) => o[k] ?? 9 });

export function drawOdd(w, night, dt) {
  for (const o of w.odd.values()) o.used = false;
  for (const o of night.odds ?? (night.odd ? [night.odd] : [])) DRAW[o.type](w, night, o, dt); // en balade, il en passe plusieurs
  drawErrand(w, night, dt, part, HIGH);
  for (const [key, k] of w.odd) if (!k.used) {
    w.drop(k);
    w.odd.delete(key);
  }
}

// Ce que les événements des imprévus font jaillir.
export const ODD_FX = {
  ...ERRAND_FX,
  ...DRIFT_FX,
  ...PASTIME_FX,
  coin(w, e) {
    w.ring(e.x, e.y, GOLD, 3, 16, 0.6);
    for (let i = 0; i < 8; i++) w.spark(e.x, 5, e.y, GOLD);
    w.splash(e.x, e.y, 14, 8);
  },
  adopte(w, e) {
    for (const [i, c] of [GOLD, CREAM, WARM].entries()) w.ring(e.x, e.y, c, 2, 18 + i * 8, 1 + i * 0.2);
    for (let i = 0; i < 34; i++) w.spark(e.x, 3, e.y, [GOLD, CREAM, WARM][i % 3]);
  },
  escorte(w, e) {
    w.splash(e.x, e.y, 18, 9);
    w.ring(e.x, e.y, FOAM, 2, 11, 0.7);
  },
  salut(w, e) {
    w.ring(e.x, e.y, CREAM, 2, 9, 0.6);
    for (let i = 0; i < 8; i++) w.spark(e.x, 4, e.y, i % 2 ? CREAM : GOLD);
  },
  regatiers(w, e) {
    for (let i = 0; i < 30; i++) w.spark(e.x, 4, e.y, i % 2 ? CREAM : GOLD);
    w.ring(e.x, e.y, GOLD, 2, 22, 1);
  },
  pris(w, e) {
    w.ring(e.x, e.y, DANGER, 3, 18, 0.8);
    w.ring(e.x, e.y, CREAM, 2, 12, 0.9);
    for (let i = 0; i < 16; i++) w.spark(e.x, 3, e.y, i % 2 ? DANGER : CREAM);
    w.splash(e.x, e.y, 22, 10);
  },
  ballot(w, e) {
    w.ring(e.x, e.y, WARM, 2, 12, 0.7);
    for (let i = 0; i < 18; i++) w.spark(e.x, 2, e.y, i % 2 ? WARM : CREAM);
  },
  audience(w, e) {
    for (let i = 0; i < 30; i++) w.spark(e.x, 5, e.y, i % 3 ? GOLD : CREAM);
    w.ring(e.x, e.y, GOLD, 3, 24, 1.1);
  },
};
