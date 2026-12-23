// L'image de la Mer de sable : navires à roues, sillons, sables mouvants, scorpions, djinns, mirages et Mille-Anneaux.
// `w` est le monde (scene.js), `o` ce qu'il garde pour chacun.
import { Mesh } from '../vendor/three.min.js';
import * as D from './desert.js';
import { join } from './heights.js';
import { shipModels, tug } from './models.js';
import { MIRE_TIME } from './dunes.js';
import { GULP_R, ringAt } from './bosses.js';
import { waveAt } from './shaders.js';
import { WARM, DANGER, CREAM, GOLD, SKY, VIOLET, arr } from './fx.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const some = (rate, dt) => Math.random() < rate * dt;
const spread = (k) => (Math.random() - 0.5) * k;
export const DUST = [0.66, 0.47, 0.4];
const GRAIN = [0.86, 0.64, 0.46];
const SHADOW = [0.1, 0.04, 0.09];
const GROOVE = [0.13, 0.06, 0.09];
const TRAIL = arr('#ffcf7a');
const FALSE = arr('#8fa8ff'); // le sillon d'un mirage tire sur le bleu
const AMBER = arr('#ff9a3c');
const WATER = arr('#4fb8d8');

export function sandModel(w, s) {
  if (s.type === 'felouque') {
    const look = Math.abs(s.id) % D.DHOWS;
    return w.model(`felouque-${look}`, () => D.felouque(look));
  }
  return w.model(`sable-${s.type}`, D.sandModels[s.type] ?? D.rolling(s.type));
}
export const sandTug = () => join(tug().translate(0, 0.75, 0), D.crawlers());

// Des grains qui sautent, puis un nuage qui retombe.
export function burst(w, x, z, n, power) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = power * (0.3 + Math.random() * 0.7);
    w.soft.add({ x, y: 0.5, z, vx: Math.cos(a) * v * 0.6, vz: Math.sin(a) * v * 0.6, vy: v * 0.95, grav: 19, size: 0.28 + Math.random() * 0.4, life: 1.2, color: GRAIN, alpha: 0.9, kind: 1 });
  }
  for (let i = 0; i < n / 3; i++) w.puff(x + spread(power * 0.5), z + spread(power * 0.5), 0.7 + power * 0.08);
}

// La poussière derrière les roues. `s.stuck` : elles patinent.
export function kickDust(w, s, dt) {
  if (s.state === 'sink') return;
  const rate = s.stuck ? 16 : s.v > 1 ? 3.4 * Math.min(1.6, s.v / 5) + (s.type === 'char' ? 4 : 0) : 0;
  if (!some(rate, dt)) return;
  const [c, n] = [Math.cos(s.h), Math.sin(s.h)];
  const [x, z] = [s.x - c * s.r * 1.3 - n * spread(s.r * 1.6), s.y - n * s.r * 1.3 + c * spread(s.r * 1.6)];
  w.soft.add({ x, y: waveAt(x, z, w.time) + 0.4, z, vx: -c * 1.4 + spread(1), vz: -n * 1.4 + spread(1), vy: 0.9, size: 0.45, grow: 1.5, life: 1.3, color: DUST, alpha: 0.34 });
}

// Pris dans les sables mouvants : le cercle qui se referme.
export function drawMired(w, mesh, s) {
  if (!s.stuck || s.state !== 'sail') return;
  const t = w.time;
  const k = clamp01(s.mire / MIRE_TIME);
  mesh.position.y -= 0.5 + k * 1.5;
  mesh.rotation.z -= 0.1 + k * 0.2;
  const y = waveAt(s.x, s.y, t) + 0.5;
  w.glow.put(s.x, y, s.y, s.r * 2.4, DANGER, 0.55 + 0.35 * Math.sin(t * (8 + 9 * k)), 2);
  w.glow.put(s.x, y, s.y, s.r * 2.4 * k, DANGER, 0.42, 3);
}

// Les sillons : deux ornières, et au milieu un pointillé qui court dans le sens de la marche.
export function drawTracks(w, night) {
  const t = w.time;
  let points = 0;
  for (const track of night.tracks) points += track.pts.length;
  const skip = Math.max(2, Math.ceil(points / 130));
  for (const { pts, fake, id } of night.tracks) {
    const col = fake ? FALSE : TRAIL;
    for (let i = 0; i + 1 < pts.length; i += skip) {
      const j = Math.min(i + skip, pts.length - 1);
      const [p, q] = [pts[i], pts[j]];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < 0.01 || d > 2.9 * skip) continue; // le vent a coupé la trace ici
      const [nx, ny] = [-(q.y - p.y) / d, (q.x - p.x) / d];
      const [yp, yq] = [waveAt(p.x, p.y, t) + 0.12, waveAt(q.x, q.y, t) + 0.12];
      const [a0, a1] = [Math.min(1, p.t * 2.4), Math.min(1, q.t * 2.4)];
      const quad = (from, to, color, a, d0 = -5, d1 = -5, up = 0) => w.ribbons.quad([p.x + nx * from, yp + up, p.y + ny * from], [p.x + nx * to, yp + up, p.y + ny * to], [q.x + nx * to, yq + up, q.y + ny * to], [q.x + nx * from, yq + up, q.y + ny * from], color, a0 * a, a1 * a, d0, d1);
      quad(-1.15, -0.72, GROOVE, 0.62);
      quad(0.72, 1.15, GROOVE, 0.62);
      if (w.candid) continue;
      const shy = fake ? 0.55 + 0.3 * Math.sin(t * 9 + id + i) : 1;
      quad(-0.17, 0.17, col, 0.78 * shy, i / 3, j / 3, 0.1);
    }
  }
}

// Les sables mouvants respirent : un grain saute, un autre disparaît.
export function stirMires(w, night, dt) {
  for (const m of night.mires) {
    if (!some(5, dt)) continue;
    const a = Math.random() * 6.28;
    const d = m.r * (0.3 + Math.random() * 0.6);
    w.soft.add({ x: m.x + Math.cos(a) * d, y: 0.3, z: m.y + Math.sin(a) * d, vx: -Math.cos(a) * 2.6, vz: -Math.sin(a) * 2.6, vy: 0.5, size: 0.24, life: 1, color: GRAIN, alpha: 0.6, kind: 1 });
  }
}

// Le vent de sable : de longs grains qui filent au ras des dunes.
export function blowDust(w, dust, dt) {
  if (dust <= 0) return;
  for (let i = 0; i < 2; i++) if (some(16 * dust, dt)) {
    const go = w.breeze.carry(10 + Math.random() * 8);
    w.soft.add({ x: spread(w.bounds.w * 1.1) - go.vx, y: 0.6 + Math.random() * 3, z: spread(w.bounds.h * 1.1) - go.vz, ...go, vy: 0.2, size: 1.6 + Math.random() * 2.2, grow: 1.4, life: 2.2, color: DUST, alpha: 0.1 + 0.1 * dust });
  }
}

const stand = (w, mesh, f, up = 0) => {
  const y = w.pose(mesh, f);
  mesh.position.y = y + up;
  return y + up;
};

export const SAND_FOES = {
  scorpion: {
    make: (w) => new Mesh(w.model('scorpion', D.scorpion), w.objMat({ base: 1.35 })),
    draw(w, o, f, dt) {
      const t = w.time;
      const y = stand(w, o.mesh, f, f.run ? Math.abs(Math.sin(t * 19 + f.id)) * 0.22 : 0);
      o.mesh.rotation.y += Math.sin(t * (f.run ? 21 : 8) + f.id) * 0.07;
      o.mesh.rotation.x += Math.sin(t * (f.run ? 26 : 10)) * 0.05;
      o.mesh.scale.setScalar(1.1 * (0.6 + 0.4 * clamp01(f.hp)));
      w.soft.put(f.x, y + 0.1, f.y, 2.3, SHADOW, 0.35, 3);
      const [c, n] = [Math.cos(f.h), Math.sin(f.h)];
      w.glow.put(f.x + c * 1.7, y + 1.6, f.y + n * 1.7, 2, DANGER, 0.75);
      w.glow.put(f.x + c * 0.6, y + 3.2, f.y + n * 0.6, 1.5 + 0.3 * Math.sin(t * 9), AMBER, 0.85);
      if (some(f.run ? 14 : 3, dt)) w.soft.add({ x: f.x - c * 2, y: y + 0.3, z: f.y - n * 2, vy: 0.8, size: 0.5, grow: 1.4, life: 0.9, color: DUST, alpha: 0.36 });
    },
  },
  djinn: {
    make: (w) => new Mesh(w.model('trombe-sable', D.whirl), w.objMat({ base: 1.5, opacity: 0.72 })),
    draw(w, o, f, dt) {
      const t = w.time;
      if (!o.frost) {
        o.frost = new Mesh(w.model('djinn', D.djinn), w.objMat({ base: 1.7 }));
        w.scene.add(o.frost);
      }
      const k = 0.6 + 0.4 * clamp01(f.hp / f.maxHp);
      const y = waveAt(f.x, f.y, t);
      o.turn = (o.turn ?? 0) + dt * (f.lit ? 2.4 : 6) * f.turn;
      o.mesh.position.set(f.x, y, f.y);
      o.mesh.rotation.set(Math.sin(t * 2.1) * 0.08, o.turn, Math.cos(t * 1.7) * 0.08);
      o.mesh.scale.set(k, k, k);
      // Le personnage nous regarde, et ne tourne qu'un peu la tête vers sa route.
      o.frost.position.set(f.x + Math.sin(t * 2.3 + f.id) * 0.3, y + 0.6 + Math.sin(t * 1.9 + f.id) * 0.3, f.y);
      o.frost.rotation.set(0, -Math.PI / 2 - Math.cos(f.h) * 0.7, Math.sin(t * 1.6) * 0.07);
      o.frost.scale.setScalar(k * 0.98);
      o.frost.material.uniforms.uHurt.value = f.lit ? 0.4 + 0.3 * Math.sin(t * 30) : 0;
      w.soft.put(f.x, y + 0.2, f.y, 3.4, SHADOW, 0.4, 3);
      w.glow.put(f.x, y + 5, f.y, 5.5, VIOLET, 0.32);
      if (some(16, dt)) {
        const a = Math.random() * 6.28;
        w.soft.add({ x: f.x + Math.cos(a) * 2, y: y + 0.5, z: f.y + Math.sin(a) * 2, vx: -Math.sin(a) * 5 * f.turn, vz: Math.cos(a) * 5 * f.turn, vy: 3.4, size: 0.6, grow: 1.3, life: 1.1, color: DUST, alpha: 0.4 });
      }
    },
  },
  mirage: {
    make: (w) => new Mesh(sandModel(w, { type: 'felouque', id: 0 }), w.objMat({ base: 1.75, opacity: 0.74 })),
    draw(w, o, f, dt) {
      const t = w.time;
      o.mesh.geometry = sandModel(w, { type: f.look, id: f.id });
      const y = stand(w, o.mesh, f, 0.35);
      // Trop net, trop haut, et il tremble comme l'air au-dessus d'une pierre chaude.
      const wave = Math.sin(t * 7 + f.id);
      o.mesh.scale.set(1.06 + 0.03 * wave, 1.1 + 0.09 * Math.sin(t * 5.3), 1.06);
      const u = o.mesh.material.uniforms;
      u.uWraith.value = 0.4;
      u.uOpacity.value = (0.5 + 0.2 * wave) * clamp01(f.hp * 2);
      const [c, n] = [Math.cos(f.h), Math.sin(f.h)];
      w.glow.put(f.x + c * 2.6, y + 2.6, f.y + n * 2.6, 3.8 + wave * 0.4, FALSE, 0.9);
      w.addSeaGlow(f.x, f.y, 9, 0.45, FALSE);
      for (let i = 0; i < 2; i++) if (some(6, dt)) w.glow.add({ x: f.x + spread(4), y: y + 0.6, z: f.y + spread(3), vy: 1.8, size: 0.5, grow: -0.3, life: 1.1, color: FALSE, alpha: 0.7 });
    },
  },
};

// Mille-Anneaux. Ses anneaux naissent à la demande : son nombre de vies n'est pas le même partout.
export const VER = {
  make: (w) => [new Mesh(w.model('ver-tete', D.wormHead), w.objMat({ base: 1.15 })), new Mesh(w.model('ver-queue', D.wormTail), w.objMat({ base: 1.4 }))],
  draw(w, o, b, dt) {
    const t = w.time;
    const [head, tail, ...rings] = o.parts;
    const dead = b.state === 'dead';
    while (o.parts.length < b.maxHp + 1) {
      const ring = new Mesh(w.model('ver-anneau', D.wormRing), w.objMat({ base: 1 }));
      w.scene.add(ring);
      o.parts.push(ring);
      rings.push(ring);
    }
    const open = b.state === 'gueule' ? 1 : b.state === 'bond' ? 0.7 : 0;
    o.open = (o.open ?? 0) + (open - (o.open ?? 0)) * Math.min(1, dt * 7);
    const hp = dead ? (o.last ?? 1) : b.hp;
    o.last = hp;
    const at = (i) => ringAt(b, i);
    // Il ondule : un anneau sort du sable, le suivant s'y enfonce.
    const lift = (i) => 0.55 + Math.sin(t * 2.6 - i * 0.85) * 0.95 - (b.under ?? 0) * 7.5 - o.sink * 9 * (0.6 + 0.4 * (i % 2));
    const lay = (mesh, i, size) => {
      const [p, a, z] = [at(i), at(Math.max(0, i - 0.6)), at(i + 0.6)];
      const h = Math.atan2(a.y - z.y, a.x - z.x);
      mesh.rotation.order = 'YXZ';
      mesh.position.set(p.x, waveAt(p.x, p.y, t) + lift(i), p.y);
      mesh.rotation.set(Math.sin(t * 1.4 + i) * 0.12, -h, Math.cos(t * 2.6 - i * 0.85) * 0.3);
      mesh.scale.setScalar(size);
      mesh.visible = (b.under ?? 0) < 0.93 && o.sink < 0.95;
      return mesh.position;
    };
    rings.forEach((m, k) => {
      const i = k + 1;
      m.visible = false;
      if (i >= hp) return;
      lay(m, i, 1.05 - 0.4 * (i / b.maxHp));
      m.material.uniforms.uHurt.value = b.tailLit && i >= hp - 2 ? 0.2 + 0.2 * Math.sin(t * 28 - i) : 0;
    });
    // La queue : c'est elle qu'il faut brûler.
    const tp = lay(tail, hp, 1 - 0.3 * (hp / b.maxHp));
    const heat = clamp01((b.burnt ?? 0) / 1.7);
    tail.material.uniforms.uHurt.value = b.tailLit ? 0.4 + 0.3 * Math.sin(t * 34) : 0;
    if (tail.visible && !dead) {
      const beat = 0.5 + 0.5 * Math.sin(t * 4.4);
      const y = Math.max(tp.y, 0.6);
      w.glow.put(tp.x, y + 0.6, tp.z, 5.4 + beat * 1.6 + heat * 5, AMBER, 0.75);
      w.glow.put(tp.x, 1, tp.z, 3.4 + beat * 0.7, AMBER, 0.7, 2);
      if (heat > 0.03) w.glow.put(tp.x, 1, tp.z, 3.6 * heat, CREAM, 0.6, 3);
      w.addSeaGlow(tp.x, tp.z, 12, 0.6 + heat * 0.6, AMBER);
      if (some(b.tailLit ? 40 : 5, dt)) w.spark(tp.x, y + 0.6, tp.z, b.tailLit ? CREAM : AMBER);
    }
    // La tête se dresse avant de mordre.
    const rear = o.open;
    head.rotation.order = 'YXZ';
    head.position.set(b.x, waveAt(b.x, b.y, t) + 0.9 + rear * 2.6 + Math.sin(t * 2.6) * 0.5 - (b.under ?? 0) * 7.5 - o.sink * 9, b.y);
    head.rotation.set(b.state === 'noue' ? Math.sin(t * 5) * 0.35 : Math.sin(t * 1.3) * 0.1, -b.h, rear * 0.35 - (b.state === 'bond' ? 0.7 : 0) + (b.shy > 0 ? 0.3 : 0));
    head.scale.setScalar(1.08 + 0.12 * rear);
    head.visible = (b.under ?? 0) < 0.93 && o.sink < 0.95;
    head.material.uniforms.uHurt.value = b.dazzle > 0 ? 0.3 + 0.25 * Math.sin(t * 30) : 0;
    if (dead) return this.spring(w, o, b, dt);
    if (b.under > 0.5) {
      // Sous le sable : une bosse qui file.
      w.soft.put(b.x, waveAt(b.x, b.y, t) + 0.5, b.y, 4.4, GRAIN, 0.22);
      for (let i = 0; i < 2; i++) if (some(24, dt)) w.puff(b.x + spread(4), b.y + spread(4), 1.2);
      const back = at(2);
      if (some(20, dt)) burst(w, back.x, back.y, 4, 5);
      return null;
    }
    w.addSeaGlow(b.x, b.y, 11, 0.3 + rear * 0.6, rear > 0.2 ? DANGER : AMBER);
    if (some(12, dt)) {
      const p = at(Math.floor(Math.random() * hp));
      w.puff(p.x + spread(3), p.y + spread(3), 0.8);
    }
    if (b.state === 'noue') w.dizzy(b.x, head.position.y + 4.5, b.y);
    if (b.state === 'gueule') {
      const k = 1 - clamp01(b.t / 1.65);
      const y = waveAt(b.aim.x, b.aim.y, t) + 0.6;
      w.glow.put(b.aim.x, y, b.aim.y, GULP_R * 1.1, DANGER, 0.7 + 0.3 * Math.sin(t * (9 + 18 * k)), 2);
      w.glow.put(b.aim.x, y, b.aim.y, GULP_R * k, DANGER, 0.42, 3);
      // Un appel : la lumière dans les yeux, vite.
      w.glow.put(b.x, 1, b.y, 6.4 + Math.sin(t * 14) * 0.5, CREAM, 0.85, 2);
      w.star(b.x, head.position.y + 5.5, b.y, 2.8 + Math.sin(t * 16) * 0.4, t * 2, 0.95);
    }
    return null;
  },
  // Il lâche enfin la source qu'il serrait.
  spring(w, o, b, dt) {
    const t = w.time;
    const k = clamp01((o.sink - 0.12) * 1.5);
    if (k <= 0) return null;
    const y = waveAt(b.x, b.y, t);
    const r = 13 * Math.sqrt(k);
    w.soft.put(b.x, y + 0.5, b.y, r, [0.12, 0.4, 0.5], 0.85, 3);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.4 + i / 3) % 1;
      w.glow.put(b.x, y + 0.7, b.y, r * u, SKY, 0.5 * (1 - u), 2);
    }
    w.addSeaGlow(b.x, b.y, r * 1.8, 0.8 * k, WATER);
    for (let i = 0; i < 4; i++) if (some(40, dt)) w.soft.add({ x: b.x, y: y + 1, z: b.y, vx: spread(9), vz: spread(9), vy: 12 + Math.random() * 7, grav: 17, size: 0.45, life: 1.7, color: [0.72, 0.92, 1], alpha: 0.95, kind: 1 });
    w.glow.put(b.x, y + 5, b.y, 9, SKY, 0.4 * k);
    return null;
  },
};

// Ce que montrent les événements propres à cette mer. Renvoie vrai si l'événement était pour elle.
export function handleSand(w, e) {
  const sparks = (n, colors, y = 2) => {
    for (let i = 0; i < n; i++) w.spark(e.x + spread(3), y, e.y + spread(3), colors[i % colors.length]);
  };
  if (e.type === 'sillon') w.ring(e.x, e.y, e.fake ? FALSE : TRAIL, 2, 6, 0.6);
  else if (e.type === 'caravane') {
    w.ring(e.x, e.y, GOLD, 3, 20, 1);
    sparks(18, [GOLD, WARM, CREAM]);
  } else if (e.type === 'enlise') {
    w.ring(e.x, e.y, DANGER, 2, 9, 0.7);
    burst(w, e.x, e.y, 8, 6);
  } else if (e.type === 'efface') {
    for (let i = 0; i < 7; i++) w.puff(e.x + spread(7), e.y + spread(7), 1.4);
  } else if (e.type === 'tournoie') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.28;
      w.soft.add({ x: e.x + Math.cos(a) * 3, y: 1, z: e.y + Math.sin(a) * 3, vx: -Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: 3, size: 0.7, grow: 1.6, life: 1, color: DUST, alpha: 0.6 });
    }
    w.ring(e.x, e.y, VIOLET, 2, 10, 0.6);
  } else if (e.type === 'evapore') {
    sparks(16, [FALSE, CREAM]);
    w.ring(e.x, e.y, FALSE, 2, 12, 0.8);
  } else if (e.type === 'trotte') burst(w, e.x, e.y, 5, 5);
  else if (e.type === 'morsure' && e.kind === 'scorpion') sparks(9, [DANGER, AMBER]);
  else if (e.type === 'gueule') w.shake = Math.max(w.shake, 0.25);
  else if (e.type === 'bond' || e.type === 'fouit') burst(w, e.x, e.y, 22, 11);
  else if (e.type === 'gobe') {
    burst(w, e.x, e.y, 34, 15);
    w.ring(e.x, e.y, DANGER, 3, 20, 0.7);
    w.shake = 0.9;
  } else if (e.type === 'ressort') {
    burst(w, e.x, e.y, 30, 14);
    w.shake = Math.max(w.shake, 0.6);
  } else if (e.type === 'recule') {
    w.ring(e.x, e.y, CREAM, 3, 18, 0.6);
    sparks(12, [CREAM, GOLD], 4);
  } else if (e.type === 'anneau') {
    w.ring(e.x, e.y, AMBER, 3, 26, 0.8);
    w.glow.add({ x: e.x, y: 2, z: e.y, size: 15, grow: -13, life: 0.7, color: AMBER, alpha: 0.9 });
    burst(w, e.x, e.y, 20, 12);
    sparks(22, [AMBER, GOLD, CREAM]);
    w.shake = Math.max(w.shake, 0.5);
  } else if (e.type === 'noue') w.ring(e.x, e.y, GOLD, 4, 22, 0.9);
  else return false;
  return true;
}
