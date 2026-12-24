// L'image de la Mer miroir : le monde renversé dans le verre, les fêlures, les doubles, et Narcisse avec son image.
// `w` est le monde (scene.js), `o` ce qu'il garde pour chacun.
import { Mesh, Vector2, Vector3, WebGLRenderTarget } from '../vendor/three.min.js';
import * as C from './crystal.js';
import { shipModels } from './models.js';
import { CRACK_R, MEND, RUN, WARN } from './mirror.js';
import { GUST_R } from './bosses.js';
import { KNOCK } from './monsters.js';
import { shared, waveAt } from './shaders.js';
import { CREAM, DANGER, GOLD, ICE, VIOLET, WARM, arr } from './fx.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const some = (rate, dt) => Math.random() < rate * dt;
const spread = (k) => (Math.random() - 0.5) * k;
const SILVER = arr('#c9c6ff'); // la couleur du reflet
const FROST = arr('#eef4ff');
const VOID = [0.015, 0.01, 0.05];

// --- Le miroir ----------------------------------------------------------------------------

const FINE = 0.6; // taille du reflet, comparée à celle de l'image
// Dessine le monde la tête en bas dans une petite image ; la mer (SEA_FRAG) la relit au même endroit de l'écran.
export class LookingGlass {
  constructor(w) {
    this.w = w;
    this.size = new Vector2();
    this.ray = new Vector3();
  }
  // De près, la lune est au-dessus de l'horizon. La nuit venue, la caméra regarde l'eau : la lune monte là où le verre la montre.
  placeMoon() {
    const { camera, skyMat, airs, moonDisc } = this.w;
    const down = clamp01((-camera.getWorldDirection(this.ray).y - 0.45) / 0.3);
    this.ray.set(-0.56, 0.44, 0.5).unproject(camera).sub(camera.position).normalize();
    this.ray.y *= -1;
    skyMat.uniforms.uMoonDisc.value.copy(moonDisc).lerp(this.ray, down).normalize().multiplyScalar(moonDisc.length() - down * (airs === 'lunes' ? -0.1 : camera.aspect < 1 ? 0.5 : 0.35));
  }
  draw() {
    this.placeMoon();
    const { renderer, scene, camera, seaU } = this.w;
    renderer.getDrawingBufferSize(this.size).multiplyScalar(FINE).round();
    const { x, y } = this.size;
    if (!this.target) this.target = new WebGLRenderTarget(x, y);
    else if (this.target.width !== x || this.target.height !== y) this.target.setSize(x, y);
    const away = [this.w.sea, this.w.mist, this.w.rain, this.w.ribbons.mesh, this.w.soft.mesh].filter((m) => m.visible);
    for (const m of away) m.visible = false;
    shared.uFlip.value = scene.scale.y = -1;
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    shared.uFlip.value = scene.scale.y = 1;
    for (const m of away) m.visible = true;
    seaU.uMirror.value = this.target.texture;
  }
  // La mer de verre partie, la mémoire du téléphone se libère.
  drop() {
    this.target?.dispose();
    this.target = null;
  }
}

export function glassModel(w, s) {
  if (s.type === 'gondole') {
    const look = Math.abs(s.id) % C.GONDOLES;
    return w.model(`gondole-${look}`, () => C.gondole(look));
  }
  return w.model(C.glassModels[s.type] ? `miroir-${s.type}` : s.type, C.glassModels[s.type] ?? shipModels[s.type]);
}
// Les avirons battent : le navire a le matériau des ailes.
export const glassMat = (s) => (s.type === 'aviron' ? { base: 1.25, defines: { WING: 1 }, flap: 5.5 } : null);

// --- Les fêlures ----------------------------------------------------------------------------

const jag = (id, i) => Math.sin(id * 12.9898 + i * 78.233) * 43758.5453 % 1; // toujours pareil pour une même fêlure
// La ligne brisée, avec un coude de plus entre deux points.
function broken(c) {
  c.path ??= c.pts.flatMap((p, i) => {
    const q = c.pts[i + 1];
    if (!q) return [p];
    const k = jag(c.id, i) * 0.55;
    return [p, { x: (p.x + q.x) / 2 - (q.y - p.y) * k * 0.6, y: (p.y + q.y) / 2 + (q.x - p.x) * k * 0.6 }];
  });
  return c.path;
}
export function drawCracks(w, night, dt) {
  const t = w.time;
  const warn = WARN * night.mods.temper;
  const up = 0.26;
  for (const c of night.cracks) {
    const path = broken(c);
    const swell = path.map((p) => waveAt(p.x, p.y, t)); // elle suit le verre, qui respire à peine
    const shown = Math.max(2, Math.ceil(path.length * clamp01((night.time - c.born) / RUN)));
    const near = clamp01((c.age - warn + 2.4) / 2.4); // elle va s'ouvrir
    const gone = clamp01((c.age - warn - 7.2) / 0.8); // elle se referme
    const wide = c.gold > 0 ? 0 : c.open ? CRACK_R * (1 - gone) : 0;
    const fade = c.gold > 0 ? Math.min(1, c.gold / 1.2) : 1 - gone;
    // En chaque point, le travers moyen des deux segments : les bords se rejoignent aux coudes. Elle s'effile aux deux bouts.
    c.across ??= path.map((_, i) => {
      const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
      const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const k = Math.min(1, 0.25 + 0.4 * Math.min(i, path.length - 1 - i));
      return { x: (-(q.y - p.y) / d) * k, y: ((q.x - p.x) / d) * k };
    });
    const strip = (from, to, color, a, lift = up) => {
      const at = (i, k) => [path[i].x + c.across[i].x * k, swell[i] + lift, path[i].y + c.across[i].y * k];
      for (let i = 0; i + 1 < shown; i++) w.ribbons.quad(at(i, from), at(i, to), at(i + 1, to), at(i + 1, from), color, a, a, -5, -5);
    };
    if (c.gold > 0) {
      const k = night.mods.kintsugi ? 0.24 + 0.05 * Math.sin(t * 3 + c.id) : 0.2;
      strip(-k * 2.2, k * 2.2, WARM, 0.28 * fade);
      strip(-k, k, GOLD, 0.95 * fade, up + 0.03);
      if (night.mods.kintsugi && some(3, dt)) {
        const p = path[Math.floor(Math.random() * path.length)];
        w.glow.add({ x: p.x, y: 0.5, z: p.y, vy: 1.4, size: 0.8, grow: -0.4, life: 1, color: GOLD, alpha: 0.8 });
      }
      continue;
    }
    if (c.open) {
      strip(-wide - 0.34, wide + 0.34, FROST, 0.85 * fade);
      strip(-wide, wide, VOID, 0.97, up + 0.03);
    } else {
      const beat = 0.5 + 0.5 * Math.sin(t * (7 + 12 * near) + c.id);
      if (near > 0) strip(-CRACK_R, CRACK_R, DANGER, near * (0.16 + 0.3 * beat));
      strip(-0.13 - 0.12 * near, 0.13 + 0.12 * near, FROST, 0.9, up + 0.03);
      // Des éclats en étoile autour des coudes
      for (let i = 1; i + 1 < shown; i += 2) {
        const p = path[i];
        const a = jag(c.id, i + 40) * 6.28;
        const r = 0.9 + Math.abs(jag(c.id, i + 90)) * 1.6;
        const [cx, cy] = [Math.cos(a), Math.sin(a)];
        const y = swell[i] + up;
        w.ribbons.quad([p.x - cy * 0.1, y, p.y + cx * 0.1], [p.x + cy * 0.1, y, p.y - cx * 0.1], [p.x + cx * r, y, p.y + cy * r], [p.x + cx * r, y, p.y + cy * r], FROST, 0.7, 0.2, -5, -5);
      }
    }
    if (c.heal > 0) strip(-0.2 - 0.5 * wide, 0.2 + 0.5 * wide, GOLD, 0.95 * clamp01(c.heal / MEND), up + 0.06);
  }
}

// --- Les bêtes ------------------------------------------------------------------------------

const target = (w, f, r) => {
  // Le signe de ce qui ne craint que le reflet : un cercle de sa couleur.
  w.glow.put(f.x, 0.6, f.y, r + Math.sin(w.time * 5 + f.id) * 0.2, SILVER, 0.55, 2);
};
export const GLASS_FOES = {
  double: {
    make: (w) => new Mesh(w.model('gondole-0', () => C.gondole(0)), w.objMat({ base: 1.5, opacity: 0.8 })),
    draw(w, o, f) {
      const t = w.time;
      const twin = w.ships.get(f.of)?.mesh;
      if (twin) o.mesh.geometry = twin.geometry;
      const y = w.pose(o.mesh, f);
      o.mesh.position.y = y - (1 - f.rise) * 4;
      o.mesh.scale.set(1.06, 1.06, -1.06); // tout y est à l'envers, jusqu'à la rame
      const u = o.mesh.material.uniforms;
      u.uTint.value.setRGB(0.62, 0.56, 1.05);
      u.uOpacity.value = f.rise * (0.72 + 0.1 * Math.sin(t * 6 + f.id)) * (0.4 + 0.6 * clamp01(f.hp));
      const near = clamp01(1 - (Math.abs(f.x) - 4) / 26);
      w.glow.put(f.x, y + 2.6, f.y, 5, VIOLET, 0.55 * f.rise);
      w.addSeaGlow(f.x, f.y, 10, 0.6 * f.rise, VIOLET);
      // Le fil qui le relie à celui qu'il imite, plus rouge à mesure qu'ils se rapprochent
      const col = VIOLET.map((v, i) => v + (DANGER[i] - v) * near);
      const half = Math.abs(f.x);
      const a = (0.2 + 0.55 * near) * f.rise;
      for (const s of [-1, 1]) w.ribbons.quad([s * half, 0.3, f.y - 0.12 - 0.12 * near], [s * half, 0.3, f.y + 0.12 + 0.12 * near], [0, 0.3, f.y + 0.12 + 0.12 * near], [0, 0.3, f.y - 0.12 - 0.12 * near], col, a, a, 0, half / 3);
      if (near > 0.3) w.glow.put(0, 0.6, f.y, 2 + near * 2.4 + Math.sin(t * 12) * 0.3, DANGER, 0.8 * near, 2);
    },
  },
  gerris: {
    make: (w) => new Mesh(w.model('gerris', C.gerris), w.objMat({ base: 1.6 })),
    draw(w, o, f, dt) {
      const t = w.time;
      const slide = f.state === 'glisse' ? 1 : 0;
      o.lean = (o.lean ?? 0) + (slide - (o.lean ?? 0)) * Math.min(1, dt * 14);
      o.mesh.position.set(f.x, 0.1 + o.lean * 0.35, f.y);
      o.mesh.rotation.set(Math.sin(t * 9 + f.id) * 0.03, -f.h, -0.1 * o.lean);
      o.mesh.scale.set(1.05 + 0.18 * o.lean, 1.05 - 0.22 * o.lean, 1.05 - 0.16 * o.lean);
      o.mesh.material.uniforms.uHurt.value = 0;
      target(w, f, 3.6);
      const [c, n] = [Math.cos(f.h), Math.sin(f.h)];
      w.glow.put(f.x + c * 1.7, 2, f.y + n * 1.7, 2, DANGER, 0.7);
      if (f.burning) for (let i = 0; i < 2; i++) if (some(30, dt)) w.spark(f.x + spread(2), 1.8, f.y + spread(2), SILVER);
      if (slide && some(26, dt)) w.glow.add({ x: f.x - c * 2 + spread(4), y: 0.3, z: f.y - n * 2 + spread(4), size: 0.6, grow: 2.4, life: 0.5, color: ICE, alpha: 0.5, kind: 2 });
    },
  },
  marteau: {
    make: (w) => new Mesh(w.model('marteau', C.hammerhead), w.objMat({ base: 1.3, opacity: 0.9 })),
    draw(w, o, f) {
      const t = w.time;
      const up = f.state === 'cogne' ? 1 : 0;
      o.grow += (up - o.grow) * 0.12;
      // Entre deux coups, il nage sous le verre : une ombre à plat, et un aileron.
      const strike = up ? Math.max(0, Math.sin((1 - f.t / KNOCK) * Math.PI)) : 0;
      o.mesh.rotation.order = 'YXZ';
      o.mesh.position.set(f.x, 0.12 + o.grow * 0.5, f.y);
      o.mesh.rotation.set(0, -(up ? f.across : f.h) + Math.sin(t * 6 + f.id) * 0.08 * (1 - o.grow), strike * 0.42);
      o.mesh.scale.set(1.12, 0.3 + 0.82 * o.grow, 1.12);
      const u = o.mesh.material.uniforms;
      u.uOpacity.value = 0.5 + 0.45 * o.grow;
      u.uHide.value = 0.25 * (1 - o.grow);
      w.addSeaGlow(f.x, f.y, 8, 0.25 + 0.4 * o.grow, up ? DANGER : ICE);
      if (!up) return;
      // Où le verre va céder, et combien de coups il reste.
      const a = f.across + Math.PI / 2;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      const reach = 11;
      w.ribbons.quad([f.x - c * reach - n * 0.2, 0.3, f.y - n * reach + c * 0.2], [f.x - c * reach + n * 0.2, 0.3, f.y - n * reach - c * 0.2], [f.x + c * reach + n * 0.2, 0.3, f.y + n * reach - c * 0.2], [f.x + c * reach - n * 0.2, 0.3, f.y + n * reach + c * 0.2], DANGER, 0.75, 0.75, 0, reach);
      for (let i = 0; i < 3; i++) w.glow.put(f.x + (i - 1) * 2.4, 6.4, f.y, i < f.hits ? 2.6 : 1.2, i < f.hits ? DANGER : FROST, i < f.hits ? 1 : 0.6);
    },
  },
};

// --- Narcisse -------------------------------------------------------------------------------

function cygnet(w, kind) {
  const body = new Mesh(w.model(`cygne-${kind}`, () => C.swan(kind)), w.objMat({ base: kind === 'noir' ? 1.7 : 1.25, opacity: kind === 'noir' ? 1 : 0.86 }));
  const wings = [1, -1].map((side) => {
    const wing = new Mesh(w.model(`aile-${kind}`, () => C.swanWing(kind)), body.material);
    wing.position.set(1.6, 2.3, side * 1.3);
    wing.scale.z = side;
    wing.rotation.order = 'YXZ';
    body.add(wing);
    return wing;
  });
  return { body, wings };
}
export const NARCISSE = {
  make(w) {
    const pair = [cygnet(w, 'noir'), cygnet(w, 'blanc')];
    const parts = pair.map((p) => p.body);
    parts[0].userData.wings = pair.map((p) => p.wings);
    return parts;
  },
  draw(w, o, m, dt, night) {
    const t = w.time;
    const dead = m.state === 'dead';
    const [body, image] = o.parts;
    const { wings } = body.userData;
    const lay = (mesh, at, h, own) => {
      mesh.rotation.order = 'YXZ';
      mesh.position.set(at.x, waveAt(at.x, at.y, t) + (m.up ?? 0) * (dead ? 26 : 3.4) + Math.sin(t * 1.3 + own) * 0.12, at.y);
      mesh.rotation.set(Math.sin(t * 0.9 + own) * 0.03, -h, (m.up ?? 0) * 0.16 - (m.state === 'mire' ? 0.13 : 0));
      mesh.scale.setScalar(1.12);
    };
    lay(body, m, m.h, 0);
    lay(image, m.image, m.image.h, 2);
    image.scale.z = -1.12;
    // Repliées le long du corps, levées, puis battantes
    const flap = dead || m.state === 'essor' ? Math.sin(t * 9) * 0.55 : 0;
    for (const both of wings) for (const [i, wing] of both.entries()) {
      const side = i ? -1 : 1;
      wing.rotation.set(-side * (0.2 + 0.95 * m.wing + flap), side * 0.95 * (1 - m.wing), 0);
      wing.scale.set(1, 1, side * (0.62 + 0.4 * m.wing));
    }
    const heat = clamp01(m.burnt / 0.8);
    body.material.uniforms.uHurt.value = m.dazzle > 0 ? 0.3 + 0.2 * Math.sin(t * 30) : m.both ? 0.06 + 0.22 * heat : 0;
    image.material.uniforms.uHurt.value = m.both ? 0.04 + 0.2 * heat : 0;
    image.material.uniforms.uOpacity.value = 0.8 + 0.1 * Math.sin(t * 2.2);
    if (dead) {
      // La première ride depuis des siècles, et toutes celles qui la suivent.
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.22 + i / 5) % 1;
        w.glow.put(m.x * 0.5, 0.7, m.y * 0.5, 90 * k, i % 2 ? SILVER : CREAM, 0.4 * (1 - k), 2);
      }
      for (const p of [m, m.image]) if (some(18, dt)) w.glow.add({ x: p.x + spread(6), y: 12 * m.up + spread(4), z: p.y + spread(6), vy: -1.4, vx: spread(3), size: 0.9, grow: -0.2, life: 2.2, color: p === m ? VIOLET : FROST, alpha: 0.9 });
      return null;
    }
    w.addSeaGlow(m.x, m.y, 14, m.lit ? 0.1 : 0.5, VIOLET); // la lumière du phare suffit
    w.addSeaGlow(m.image.x, m.image.y, 14, m.image.lit ? 0.1 : 0.6, SILVER);
    w.glow.put(m.image.x, 5, m.image.y, 11, SILVER, 0.16);
    if (m.state === 'mire') {
      // Un cercle sous chacun : l'or de la lumière, l'argent de son reflet.
      const beat = Math.sin(t * 6) * 0.5;
      const side = Math.sign(m.x) === Math.sign(night.beam.x) ? 1 : 0;
      w.glow.put(m.x, 0.8, m.y, 7.4 + beat, side ? GOLD : SILVER, m.lit ? 0.95 : 0.7, 2);
      w.glow.put(m.image.x, 0.8, m.image.y, 7.4 + beat, side ? SILVER : GOLD, m.image.lit ? 0.95 : 0.7, 2);
      if (heat > 0.03) for (const p of [m, m.image]) w.glow.put(p.x, 0.7, p.y, 7 * heat, CREAM, 0.26, 3);
      w.star(m.x, 13.5, m.y, 2.6 + Math.sin(t * 9) * 0.3, t, 0.9);
      if (m.both && some(14, dt)) for (const p of [m, m.image]) w.spark(p.x + spread(4), 4, p.y + spread(4), CREAM);
    } else if (m.state === 'battement') {
      const k = clamp01(1 - m.t / 1.5);
      w.glow.put(m.x, 0.8, m.y, GUST_R * (0.25 + 0.75 * k), DANGER, 0.35 + 0.4 * k, 2);
      w.glow.put(m.x, 0.8, m.y, 6.6 + Math.sin(t * 14) * 0.5, CREAM, 0.9, 2); // la lumière, vite
      w.star(m.x, 13.5, m.y, 2.8 + Math.sin(t * 16) * 0.4, t * 2, 0.95);
    } else if (m.state === 'elan') {
      const a = Math.atan2(m.aim.y - m.y, m.aim.x - m.x);
      const [c, n] = [Math.cos(a), Math.sin(a)];
      const [far, wide] = [74, m.r + 1.2];
      const P = (d, s) => [m.x + c * d - n * s, 0.3, m.y + n * d + c * s];
      const pulse = 0.3 + 0.18 * Math.sin(t * 13);
      w.ribbons.quad(P(4, -wide), P(4, wide), P(far, wide), P(far, -wide), DANGER, pulse, pulse * 0.25, -5, -5);
      for (const s of [-wide, wide]) w.ribbons.quad(P(4, s - 0.2), P(4, s + 0.2), P(far, s + 0.2), P(far, s - 0.2), DANGER, 0.9, 0.4, 0, 24);
    } else if (m.state === 'essor') {
      for (let i = 0; i < 2; i++) if (some(40, dt)) w.glow.add({ x: m.x + spread(5), y: 0.4, z: m.y + spread(5), size: 1, grow: 5, life: 0.6, color: ICE, alpha: 0.7, kind: 2 });
    }
    if (some(2.5, dt)) w.glow.add({ x: m.x + spread(6), y: 3 + Math.random() * 3, z: m.y + spread(6), vy: -0.7, vx: spread(1.5), size: 0.7, grow: -0.15, life: 2.4, color: VIOLET, alpha: 0.8 });
    return null;
  },
};

// --- Les événements ---------------------------------------------------------------------------

const splinter = (w, x, z, n, power = 7) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28;
    w.soft.add({ x, y: 0.5, z, vx: Math.cos(a) * power * Math.random(), vz: Math.sin(a) * power * Math.random(), vy: power * (0.6 + Math.random() * 0.6), grav: 19, size: 0.26 + Math.random() * 0.4, life: 1.2, color: FROST, alpha: 0.95, kind: 1 });
  }
};
export function handleGlass(w, e) {
  const sparks = (n, colors, y = 2) => {
    for (let i = 0; i < n; i++) w.spark(e.x + spread(3), y, e.y + spread(3), colors[i % colors.length]);
  };
  if (e.type === 'fele') {
    splinter(w, e.x, e.y, 7, 5);
    w.ring(e.x, e.y, FROST, 1, 12, 0.5);
  } else if (e.type === 'fend') {
    splinter(w, e.x, e.y, 14, 8);
    w.shake = Math.max(w.shake, 0.16);
  } else if (e.type === 'recolle') {
    w.ring(e.x, e.y, GOLD, 2, 15, 0.7);
    sparks(12, [GOLD, WARM, CREAM], 1);
  } else if (e.type === 'filon') {
    w.ring(e.x, e.y, GOLD, 2, 9, 0.6);
    sparks(8, [GOLD, CREAM]);
  } else if (e.type === 'jumeaux') {
    w.ring(e.x, e.y, SILVER, 3, 22, 1);
    w.ring(e.x, e.y, GOLD, 2, 15, 1);
    sparks(22, [SILVER, GOLD, CREAM]);
  } else if (e.type === 'evapore') {
    sparks(14, [SILVER, VIOLET]);
    w.ring(e.x, e.y, SILVER, 2, 11, 0.7);
  } else if (e.type === 'eclats') {
    splinter(w, e.x, e.y, 30, 13);
    w.ring(e.x, e.y, DANGER, 3, 22, 0.7);
    w.shake = Math.max(w.shake, 0.6);
  } else if (e.type === 'bondit' || e.type === 'patine') w.ring(e.x, e.y, ICE, 1, 7, 0.45);
  else if (e.type === 'toc') {
    for (let i = 0; i < e.hits; i++) w.ring(e.x, e.y, i === 2 ? DANGER : FROST, 1 + i * 1.6, 12, 0.6);
    splinter(w, e.x, e.y, 3 * e.hits, 5);
    w.shake = Math.max(w.shake, 0.08 * e.hits);
  } else if (e.type === 'ensemble') {
    for (const x of [e.x, -e.x]) w.ring(x, e.y, CREAM, 3, 14, 0.6);
  } else if (e.type === 'plume') {
    for (const x of [e.x, -e.x]) {
      w.glow.add({ x, y: 3, z: e.y, size: 12, grow: -10, life: 0.6, color: SILVER, alpha: 0.5 });
      for (let i = 0; i < 9; i++) w.glow.add({ x: x + spread(4), y: 4 + spread(3), z: e.y + spread(4), vx: spread(7), vz: spread(7), vy: 2 + Math.random() * 3, grav: 3, drag: 1.4, size: 0.9, grow: -0.2, life: 1.8, color: i % 2 ? FROST : VIOLET, alpha: 1 });
    }
    w.shake = Math.max(w.shake, 0.4);
  } else if (e.type === 'sursaut' || e.type === 'recule') {
    w.ring(e.x, e.y, CREAM, 3, 20, 0.6);
    sparks(12, [CREAM, VIOLET], 4);
  } else if (e.type === 'bat') {
    w.ring(e.x, e.y, FROST, 4, 62, 0.75);
    w.ring(e.x, e.y, SILVER, 2, 48, 0.75);
    splinter(w, e.x, e.y, 22, 12);
    w.shake = 0.8;
  } else if (e.type === 'essor') {
    splinter(w, e.x, e.y, 16, 10);
    w.shake = Math.max(w.shake, 0.4);
  } else if (e.type === 'mire') w.ring(e.x, e.y, SILVER, 3, 18, 0.9);
  else return false;
  return true;
}
