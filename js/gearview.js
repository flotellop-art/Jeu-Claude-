// L'image de la Mer mécanique : les roues sous l'eau, les pignons, les ressorts des navires, les bêtes remontées, et Minuit.
// `w` est le monde (scene.js), `o` ce qu'il garde pour chacun.
import { Mesh } from '../vendor/three.min.js';
import * as K from './clockwork.js';
import { shipModels } from './models.js';
import { RIMS, TIRED } from './gears.js';
import { CALL, PULL_R, SPRUNG } from './monsters.js';
import { HUB, tipOf } from './bosses.js';
import { MOST, waveAt } from './shaders.js';
import { CREAM, DANGER, FOAM, GOLD, VIOLET, WARM, arr } from './fx.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const some = (rate, dt) => Math.random() < rate * dt;
const spread = (k) => (Math.random() - 0.5) * k;
const TAU = Math.PI * 2;
const BRASS = arr('#f0b860');
const STEEL = arr('#c4d8e6');
const RED = arr('#ff5a4a');
const BLUE = arr('#6aa8ff');

// Un arc posé sur l'eau, de l'angle a0 à a1.
export function arc(w, x, z, r, a0, a1, wide, color, a, y = 0.55) {
  const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) / TAU) * 22));
  const at = (i, d) => { const t = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(t) * d, y, z + Math.sin(t) * d]; };
  for (let i = 0; i < n; i++) w.ribbons.quad(at(i, r - wide), at(i, r + wide), at(i + 1, r + wide), at(i + 1, r - wide), color, a, a, -5, -5);
}

// --- Les roues -------------------------------------------------------------------------------

export const WHEELS = RIMS.length - 1;
// Sans nuit en cours, le mécanisme tourne tout seul, à son pas.
export function turnWheels(w, night, dt) {
  const list = w.seaU.uWheels.value;
  for (let i = 0; i < WHEELS; i++) {
    const q = night?.wheels?.[i];
    const v = list[i];
    if (!q) {
      v.set(v.x + ((i % 2 ? -1 : 1) * 1.9 * dt) / ((RIMS[i] + RIMS[i + 1]) / 2), v.y * 0.95, 1, 0);
      continue;
    }
    v.set(q.a, v.y + ((q.hold > 0 ? 1 : 0) - v.y) * Math.min(1, dt * 7), q.run, 0);
  }
}

// Les pignons suivent leur roue ; leur écume se calcule comme celle des glaces, qui bougent aussi.
export function drawGears(w, night, dt) {
  const list = w.seaU.uIce.value;
  let k = 0;
  // Du bateau, seuls les pignons qu'on a devant soi comptent, et chaque roue montre le cercle où tournent les siens.
  const from = night.helm?.ship;
  const near = (r) => (from ? r.y - from.y < 14 && r.y - from.y > -75 && Math.abs(r.x - from.x) < 45 : Math.abs(r.x) < night.hw + 9 && Math.abs(r.y) < night.hh + 9);
  if (from) for (const q of night.wheels) {
    if (!near(q)) continue;
    for (let i = 0; i < 9; i++) {
      const a = q.a + (i / 9) * TAU;
      arc(w, q.x, q.y, q.reach, a, a + 0.4, 0.16, BRASS, 0.5);
    }
  }
  for (const r of night.reefs) {
    const o = w.reefs.get(r.id);
    if (!o) continue;
    const q = night.wheels[r.wheel];
    o.mesh.position.set(r.x, Math.sin(w.time * 0.9 + r.id) * 0.06, r.y);
    o.mesh.rotation.y = -(r.spin + r.id);
    if (k < MOST.ice && near(r)) list[k++].set(r.x, r.y, r.r, r.seen);
    if (!q || q.hold <= 0) continue;
    // Sa roue est arrêtée : le temps qui reste, en arc d'or
    const left = clamp01(q.hold / (2.4 * night.mods.ratchet));
    if (r.seen > 0.05 || q.lit) arc(w, r.x, r.y, r.r + 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * left, 0.14, GOLD, q.lit ? 0.75 : 0.45);
    if (q.lit && night.inLight(r, r.r * 0.6) && some(10, dt)) w.spark(r.x + spread(r.r), 1.4, r.y + spread(r.r), Math.random() < 0.5 ? GOLD : STEEL);
  }
}

// --- Les navires -------------------------------------------------------------------------------

export function toyModel(w, s) {
  if (s.type === 'ferblanc') {
    const look = Math.abs(s.id) % K.TINPLATES;
    return w.model(`ferblanc-${look}`, () => K.ferblanc(look));
  }
  return w.model(K.toyModels[s.type] ? `meca-${s.type}` : s.type, K.toyModels[s.type] ?? shipModels[s.type]);
}
const HOP = 1.15; // secondes d'un bond de grenouille
const bound = (time, id) => Math.max(0, Math.sin((((time + id * 0.37) / HOP) % 1) * Math.PI * 1.55 - 0.3));

// La clé dit tout : vive, lente, arrêtée. Un arc sur l'eau le redit, pour qui regarde de loin.
export function drawSpring(w, s, o, y, dt) {
  const spec = K.KEYS[s.type];
  if (!spec) return;
  if (!o.key) {
    o.key = new Mesh(w.model(`cle-${s.type}`, () => K.keyModel(s.type)), o.mesh.material);
    o.key.position.set(...spec.at);
    o.mesh.add(o.key);
  }
  const spring = s.spring ?? 1;
  const pace = s.lit && spring < 1 ? -11 : s.forever ? 5 : spring <= 0 ? 0 : 0.8 + 3.4 * spring;
  o.key.rotation[spec.axis] += pace * dt;
  if (s.type === 'grenouille' && s.state === 'sail' && s.v > 1) {
    const up = bound(w.time, s.id);
    o.mesh.position.y = y + up * 2.1;
    o.mesh.rotation.z += (up - 0.45) * 0.3;
    if (up > 0.02) o.air = true;
    else if (o.air) {
      o.air = false;
      for (let i = 0; i < 5; i++) w.soft.add({ x: s.x + spread(3), y: 0.4, z: s.y + spread(3), vx: spread(4), vz: spread(4), vy: 3 + Math.random() * 2, grav: 14, size: 0.3, life: 0.6, color: FOAM, alpha: 0.9, kind: 1 });
    }
  }
  if (s.spring === null || s.spring === undefined || s.state !== 'sail' || !s.entered || s.tow) return;
  const r = s.r + 2.1;
  const from = -Math.PI / 2;
  if (s.forever) {
    arc(w, s.x, s.y, r, w.time * 0.8, w.time * 0.8 + TAU * 0.4, 0.13, GOLD, 0.6);
    arc(w, s.x, s.y, r, w.time * 0.8 + Math.PI, w.time * 0.8 + Math.PI + TAU * 0.4, 0.13, GOLD, 0.6);
    return;
  }
  if (s.lit ? spring >= 1 : spring > 0.8) return;
  const low = spring < TIRED;
  const beat = 0.5 + 0.5 * Math.sin(w.time * (spring <= 0 ? 9 : 5));
  const col = s.lit ? CREAM : low ? RED : GOLD;
  const shown = s.lit ? 0.95 : low ? 0.75 + 0.25 * beat : 0.35 + 0.5 * clamp01((0.8 - spring) / 0.4);
  arc(w, s.x, s.y, r, 0, TAU, 0.07, col, shown * 0.4);
  if (spring > 0.02) arc(w, s.x, s.y, r, from, from + TAU * spring, 0.24, col, shown);
  if (spring <= 0) {
    w.glow.put(s.x, 0.8, s.y, r + 0.6 + beat * 1.6, RED, 0.7 * (1 - beat * 0.5), 2);
    if (some(1.6, dt)) w.soft.add({ x: s.x + spread(1.5), y: y + 2.5, z: s.y + spread(1.5), vy: 1.5, size: 0.7, grow: 0.8, life: 1.3, color: [0.8, 0.78, 0.86], alpha: 0.4 });
  }
}

// --- Les bêtes -----------------------------------------------------------------------------------

const part = (w, key, make, mesh, at) => {
  const m = new Mesh(w.model(key, make), mesh.material);
  m.position.set(...at);
  mesh.add(m);
  return m;
};
export const GEAR_FOES = {
  souris: {
    make(w) {
      const mesh = new Mesh(w.model('souris', K.mouse), w.objMat({ base: 1.65, defines: { SHADE: 1 } }));
      mesh.userData.key = part(w, 'cle-souris', K.mouseKey, mesh, [-0.3, 2.5, 0]);
      return mesh;
    },
    draw(w, o, f, dt) {
      const t = w.time;
      const y = waveAt(f.x, f.y, t) * 0.6;
      const up = f.on ? 1.9 : 0;
      o.grow += (up - o.grow) * Math.min(1, dt * 9);
      o.mesh.position.set(f.x, y + 0.15 + o.grow - 2.6 * (1 - f.rise) + Math.abs(Math.sin(t * 17 * (f.force ?? 1) + f.id)) * 0.16, f.y);
      o.mesh.rotation.set(0, -f.h + (f.on ? Math.sin(t * 26) * 0.1 : 0), f.on ? -0.2 : 0);
      o.mesh.scale.setScalar(0.95 + 0.1 * clamp01(f.hp));
      o.mesh.userData.key.rotation.y -= dt * (2 + 12 * (f.force ?? 1));
      const [c, n] = [Math.cos(f.h), Math.sin(f.h)];
      w.glow.put(f.x + c * 1.5, y + 1.4 + o.grow, f.y + n * 1.5, 2, DANGER, 0.75 * f.rise);
      w.addSeaGlow(f.x, f.y, 7, 0.3 * f.rise, DANGER);
      if (f.on) {
        w.glow.put(f.x, 0.8, f.y, 4 + Math.sin(t * 14) * 0.4, DANGER, 0.8, 2);
        if (some(18, dt)) w.spark(f.x + spread(1.5), y + 2.6, f.y + spread(1.5), STEEL);
      } else if (some(9 * (f.force ?? 1), dt)) w.soft.add({ x: f.x - c * 1.8, y: 0.3, z: f.y - n * 1.8, vy: 1.6, vx: spread(2), vz: spread(2), grav: 8, size: 0.25, life: 0.5, color: FOAM, alpha: 0.8, kind: 1 });
    },
  },
  aimant: {
    make: (w) => new Mesh(w.model('aimant', K.magnet), w.objMat({ base: 1.6 })),
    draw(w, o, f, dt, night) {
      const t = w.time;
      const y = w.pose(o.mesh, { ...f, h: f.h + Math.sin(t * 0.7 + f.id) * 0.5 });
      o.mesh.position.y = y + 0.2;
      o.mesh.scale.setScalar(1.05);
      const pulls = f.pull > 0;
      const col = pulls ? RED : BLUE;
      const force = Math.abs(f.pull);
      // Des cercles qui se resserrent quand il attire, qui s'ouvrent quand il repousse
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.45 + i / 3) % 1;
        w.glow.put(f.x, 0.6, f.y, PULL_R * (pulls ? 1 - k * 0.8 : 0.2 + k * 0.8), col, 0.42 * force * (pulls ? Math.min(1, k * 4) : 1 - k), 2);
      }
      w.glow.put(f.x, 0.6, f.y, PULL_R, col, 0.22 * force, 2);
      w.glow.put(f.x, y + 5.4, f.y, 5 + Math.sin(t * 9) * 0.4, col, 0.55 * force);
      w.addSeaGlow(f.x, f.y, 13, 0.5 * force, col);
      // Les lignes de force, vers chaque coque qu'il tient
      for (const s of night.ships) {
        const d = Math.hypot(s.x - f.x, s.y - f.y);
        if (s.state !== 'sail' || !s.entered || s.tow || d > PULL_R || d < 1) continue;
        const [nx, ny] = [(s.x - f.x) / d, (s.y - f.y) / d];
        for (const bow of [-1.6, 0, 1.6]) {
          const at = (k, e) => { const m = Math.sin(k * Math.PI) * bow; return [f.x + nx * d * k - ny * (m + e), 3.6 - 2 * k, f.y + ny * d * k + nx * (m + e)]; };
          for (let i = 0; i < 6; i++) {
            const lit = 0.35 + 0.65 * Math.max(0, Math.sin((i / 6) * 7 + t * (pulls ? 11 : -11)));
            w.ribbons.quad(at(i / 6, -0.07), at(i / 6, 0.07), at((i + 1) / 6, 0.07), at((i + 1) / 6, -0.07), col, lit * force * 0.8, lit * force * 0.8, -5, -5);
          }
        }
      }
    },
  },
  coucou: {
    make(w) {
      const mesh = new Mesh(w.model('chalet', K.chalet), w.objMat({ base: 1.35 }));
      mesh.userData.doors = [1, -1].map((s) => part(w, `volet-${s}`, K.shutter(-s), mesh, [1.0, 2.72, s * 0.6]));
      mesh.userData.arm = part(w, 'bras', K.arm, mesh, [0.6, 3.3, 0]);
      mesh.userData.bird = part(w, 'coucou', K.cuckoo, mesh, [0.4, 3.1, 0]);
      return mesh;
    },
    draw(w, o, f, dt) {
      const t = w.time;
      const { doors, arm, bird } = o.mesh.userData;
      const ajar = f.state === 'ferme' ? (f.out > 0.05 ? 1 : 0) : 1;
      o.grow += (ajar - o.grow) * Math.min(1, dt * 12);
      o.h ??= f.h;
      o.h += Math.atan2(Math.sin(f.h - o.h), Math.cos(f.h - o.h)) * Math.min(1, dt * 9); // il se tourne vers sa proie
      const shiver = f.state === 'ouvre' ? Math.sin(t * 42) * 0.03 : 0;
      o.mesh.position.set(f.x, -7 * (1 - f.rise) + Math.sin(t * 1.1 + f.id) * 0.08, f.y);
      o.mesh.rotation.set(shiver, -o.h, 0);
      o.mesh.scale.setScalar(1.05);
      doors.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * 2.1 * o.grow; });
      const far = f.out * (SPRUNG / 1.05 - 1);
      arm.visible = bird.visible = o.grow > 0.1;
      arm.scale.set(Math.max(0.05, far + 0.2), 1, 1);
      bird.position.x = 0.3 + 0.7 * o.grow + far;
      bird.rotation.z = Math.sin(t * 30) * 0.12 * o.grow;
      const [c, n] = [Math.cos(f.h), Math.sin(f.h)];
      if (f.state === 'ferme') {
        w.glow.put(f.x + c * 1.4, 1.7, f.y + n * 1.4, 2.6, WARM, 0.4 * f.rise);
        return;
      }
      w.addSeaGlow(f.x, f.y, 10, 0.6, DANGER);
      if (f.state === 'ouvre') {
        const k = 1 - clamp01(f.t / CALL);
        const pulse = 0.35 + 0.3 * k + 0.2 * Math.sin(t * (12 + 14 * k));
        const P = (d, s) => [f.x + c * d - n * s, 0.4, f.y + n * d + c * s];
        w.ribbons.quad(P(3, -1.3), P(3, 1.3), P(SPRUNG, 1.3), P(SPRUNG, -1.3), DANGER, pulse * 0.7, pulse * 0.5, -5, -5);
        w.ribbons.quad(P(3, -1.3), P(3, 1.3), P(3 + (SPRUNG - 3) * k, 1.3), P(3 + (SPRUNG - 3) * k, -1.3), DANGER, 0.5, 0.5, -5, -5);
        w.glow.put(f.x + c * SPRUNG, 0.7, f.y + n * SPRUNG, 2.6 + Math.sin(t * 16) * 0.3, DANGER, 0.9, 2);
        w.star(f.x, 7.4, f.y, 2.1 + Math.sin(t * 14) * 0.3, t * 2, 0.95);
      } else w.glow.put(f.x + c * f.out * SPRUNG, 3.4, f.y + n * f.out * SPRUNG, 4, CREAM, 0.6);
    },
  },
};

// --- Minuit ----------------------------------------------------------------------------------------

const RISE = 9.5; // les aiguilles partent de l'île, au-dessus des mâts
export const MINUIT = {
  make(w) {
    const body = new Mesh(w.model('minuit', K.minuit), w.objMat({ base: 1.35 }));
    const kit = body.userData;
    kit.doors = [1, -1].map((s) => part(w, `battant-${s}`, K.hatch(-s), body, [3.0, 2.65, s * 1.7]));
    kit.heart = part(w, 'coeur-minuit', K.heart, body, [2.9, 4.5, 0]);
    kit.pendulum = part(w, 'balancier', K.pendulum, body, [3.35, 6.6, 0]);
    kit.dial = [[2.2, 0.14], [1.4, 0.2]].map(([long, wide]) => part(w, `aiguille-${long}`, () => K.dialHand(long, wide), body, [3.2, K.DIAL[1], 0]));
    const hands = [true, false].map((long) => {
      const mesh = new Mesh(w.model(`fleche-${long}`, () => K.hand(long)), w.objMat({ base: 1.7 }));
      mesh.userData.ramp = new Mesh(mesh.geometry, mesh.material);
      mesh.userData.tip = new Mesh(w.model(`pointe-${long}`, () => K.handTip(long)), mesh.material);
      return mesh;
    });
    return [body, ...hands, ...hands.flatMap((h) => [h.userData.ramp, h.userData.tip])];
  },
  draw(w, o, m, dt) {
    const t = w.time;
    const dead = m.state === 'dead';
    const [body, ...rest] = o.parts;
    const { doors, heart, pendulum, dial } = body.userData;
    const shut = o.sink * 14;
    body.position.set(m.x, 0.3 - shut + Math.sin(t * 0.8) * 0.1, m.y);
    body.rotation.order = 'YXZ';
    body.rotation.set(dead ? Math.sin(t * 13) * 0.04 : 0, -(m.toward ?? Math.PI / 2), dead ? o.sink * 0.5 : m.open * Math.sin(t * 34) * 0.015);
    body.scale.setScalar(1.08);
    doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * 2.0 * m.open; });
    heart.scale.setScalar(1 + 0.12 * Math.sin(t * 9) * m.open);
    heart.rotation.x += dt * (dead ? 0 : 2.4) * m.way;
    pendulum.rotation.x = Math.sin(t * (m.rage ? 4.2 : 2.6)) * 0.42 * (1 - m.open);
    // Ses petites aiguilles montrent les grandes
    dial.forEach((d, i) => { d.rotation.x = m.hands[i] ? -(m.hands[i].a + Math.PI / 2) : 0; });
    body.material.uniforms.uHurt.value = m.dazzle > 0 && m.open > 0.5 ? 0.12 + 0.12 * Math.sin(t * 30) : 0;
    m.hands.forEach((k, i) => {
      const mesh = rest[i];
      const { ramp, tip } = mesh.userData;
      const up = 0.85 + Math.sin(t * 2 + i) * 0.06;
      const [c, n] = [Math.cos(k.a), Math.sin(k.a)];
      const from = 7;
      const flat = Math.max(0, k.reach - HUB - 1);
      const show = k.reach > from + 2;
      for (const q of [mesh, ramp, tip]) {
        q.visible = show;
        q.rotation.order = 'YXZ';
        q.rotation.set(0, -k.a, 0);
      }
      const lift = RISE - i * 1.6;
      const span = Math.min(HUB, k.reach) - from;
      ramp.position.set(c * from, lift, n * from);
      ramp.rotation.z = -Math.atan2(lift - up, span);
      ramp.scale.set(Math.hypot(span, lift - up), 1, 1);
      mesh.position.set(c * Math.min(HUB, k.reach), up, n * Math.min(HUB, k.reach));
      mesh.scale.set(flat || 0.01, 1, 1);
      tip.position.set(c * k.reach, up, n * k.reach);
      // Tenue par la lumière, elle tremble
      if (k.lit) tip.position.y += Math.sin(t * 40) * 0.12 * (0.4 + k.strain);
      mesh.material.uniforms.uHurt.value = k.lit ? 0.12 + 0.3 * k.strain * (0.6 + 0.4 * Math.sin(t * 28)) : 0;
      if (!show || dead) return;
      const p = tipOf(k);
      if (m.state !== 'marche') return;
      w.glow.put(p.x, 0.8, p.y, 3.3 + Math.sin(t * 5 + i) * 0.3, k.lit ? CREAM : GOLD, 0.85, 2);
      w.addSeaGlow(p.x, p.y, 10, 0.5, GOLD);
      if (k.strain > 0.02) arc(w, p.x, p.y, 4.6, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k.strain), 0.36, k.lit ? CREAM : GOLD, 0.95);
      if (k.lit && some(14 + 30 * k.strain, dt)) w.spark(p.x + spread(2.4), 1.6, p.y + spread(2.4), Math.random() < 0.5 ? GOLD : CREAM);
      // Le sens de la marche : un voile qui la précède
      const lead = Math.sign(m.way) * 0.12 * k.run;
      for (let j = 0; j < 3; j++) {
        const at = (d, u) => [Math.cos(k.a + lead * u) * d, 0.35, Math.sin(k.a + lead * u) * d];
        w.ribbons.quad(at(HUB, j / 3), at(k.reach, j / 3), at(k.reach, (j + 1) / 3), at(HUB, (j + 1) / 3), DANGER, 0.5 * k.run * (1 - j / 3), 0.5 * k.run * (1 - j / 3), -5, -5);
      }
    });
    for (const q of m.waves) {
      w.glow.put(m.x, 0.7, m.y, q.r, VIOLET, 0.75 * clamp01(2.2 - q.r / 60), 2);
      w.glow.put(m.x, 0.7, m.y, q.r * 0.94, CREAM, 0.3 * clamp01(2.2 - q.r / 60), 2);
    }
    if (dead) {
      // Le cadran s'éteint, et tous les ressorts s'en vont.
      if (some(26, dt)) w.soft.add({ x: m.x + spread(8), y: 6 + spread(6), z: m.y + spread(6), vx: spread(16), vz: spread(16), vy: 6 + Math.random() * 8, grav: 16, size: 0.4 + Math.random() * 0.4, life: 1.6, color: Math.random() < 0.5 ? BRASS : STEEL, alpha: 1, kind: 1 });
      return null;
    }
    w.glow.put(m.x, 11.2 - shut, m.y + 3.4, 9, WARM, 0.3);
    w.addSeaGlow(m.x, m.y + 4, 15, 0.45, WARM);
    if (m.state === 'ouvert') {
      const beat = Math.sin(t * 8) * 0.5;
      w.glow.put(m.x, 4.8, m.y + 4, 7 + beat, RED, 0.8 * m.open);
      w.glow.put(m.x, 0.8, m.y, 8.4 + beat, GOLD, 0.9, 2);
      w.addSeaGlow(m.x, m.y + 5, 17, 0.8, RED);
      w.star(m.x, 21, m.y, 3 + Math.sin(t * 9) * 0.35, t, 0.95);
      const left = clamp01(m.t / (m.rage ? 4.4 : 5));
      arc(w, m.x, m.y, 10.4, -Math.PI / 2, -Math.PI / 2 + TAU * left, 0.3, GOLD, 0.8);
      if (some(9, dt)) w.spark(m.x + spread(4), 5, m.y + 4 + spread(3), RED);
    } else if (m.chime < 1.6) {
      // Il va sonner
      const k = 1 - m.chime / 1.6;
      w.glow.put(m.x, 0.8, m.y, 14 - 7 * k, VIOLET, 0.8 * k, 2);
      w.glow.put(m.x, 11.2, m.y + 3.4, 12 * k, VIOLET, 0.7 * k);
    }
    return null;
  },
};

// --- Les événements ----------------------------------------------------------------------------------

// Rondelles, vis et ressorts qui sautent.
const scrap = (w, x, z, n, power = 8, y = 1) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    w.soft.add({ x, y, z, vx: Math.cos(a) * power * Math.random(), vz: Math.sin(a) * power * Math.random(), vy: power * (0.5 + Math.random() * 0.7), grav: 18, size: 0.22 + Math.random() * 0.3, life: 1.2, color: [BRASS, STEEL, RED][i % 3], alpha: 1, kind: 1 });
  }
};
export function handleGears(w, e, night) {
  const sparks = (n, colors, y = 2) => {
    for (let i = 0; i < n; i++) w.spark(e.x + spread(3), y, e.y + spread(3), colors[i % colors.length]);
  };
  const { type } = e;
  if (type === 'cran') {
    w.ring(e.x, e.y, GOLD, 2, 13, 0.55);
    sparks(10, [GOLD, STEEL], 1);
    w.shake = Math.max(w.shake, 0.14);
  } else if (type === 'repart') {
    if (e.kind === 'minuit') {
      w.ring(e.x, e.y, VIOLET, 4, 30, 0.9);
      w.shake = Math.max(w.shake, 0.3);
    }
  } else if (type === 'rebours') {
    for (const r of RIMS.slice(0, 4)) w.ring(0, 0, BRASS, r, 1.5, 1.1);
    w.shake = Math.max(w.shake, 0.35);
  } else if (type === 'ralentit') w.ring(e.x, e.y, RED, 2, 7, 0.6);
  else if (type === 'cale') {
    scrap(w, e.x, e.y, 4, 5, 2);
    w.ring(e.x, e.y, RED, 2, 9, 0.8);
  } else if (type === 'retend') {
    w.ring(e.x, e.y, GOLD, 2, 10, 0.6);
    sparks(9, [GOLD, CREAM]);
  } else if (type === 'perpetuel') {
    w.ring(e.x, e.y, GOLD, 2, 14, 0.9);
    w.ring(e.x, e.y, CREAM, 2, 9, 0.9);
    sparks(16, [GOLD, CREAM]);
  } else if (type === 'grignote') {
    scrap(w, e.x, e.y, 5, 5, 2);
    w.ring(e.x, e.y, DANGER, 2, 9, 0.5);
  } else if (type === 'attire') w.ring(e.x, e.y, RED, PULL_R, -14, 0.8);
  else if (type === 'ouvre') w.ring(e.x, e.y, DANGER, 2, 10, 0.5);
  else if (type === 'coucou') {
    for (let i = 0; i < 8; i++) w.glow.add({ x: e.x + spread(3), y: 4 + spread(2), z: e.y + spread(3), vx: spread(9), vz: spread(9), vy: 1 + Math.random() * 3, grav: 3, drag: 1.5, size: 0.7, grow: -0.2, life: 1.4, color: i % 2 ? BLUE : CREAM, alpha: 0.95 });
    w.shake = Math.max(w.shake, 0.12);
  } else if (type === 'retient') {
    w.ring(e.x, e.y, CREAM, 2, 13, 0.5);
    sparks(8, [CREAM, GOLD]);
  } else if (type === 'craque') {
    scrap(w, e.x, e.y, 26, 14);
    w.ring(e.x, e.y, GOLD, 3, 26, 0.9);
    const b = night?.boss;
    if (b) {
      scrap(w, b.x, b.y + 4, 22, 12, 6);
      w.ring(b.x, b.y, CREAM, 6, 30, 1);
    }
    w.shake = 0.8;
  } else if (type === 'balaie') {
    for (let i = 0; i < 8; i++) w.soft.add({ x: e.x + spread(3), y: 0.4, z: e.y + spread(3), vx: spread(6), vz: spread(6), vy: 4 + Math.random() * 3, grav: 15, size: 0.34, life: 0.8, color: FOAM, alpha: 0.9, kind: 1 });
    w.ring(e.x, e.y, DANGER, 2, 10, 0.5);
  } else if (type === 'sonne') {
    w.ring(e.x, e.y, VIOLET, 5, 26, 0.9);
    w.shake = Math.max(w.shake, 0.4);
  } else return false;
  return true;
}
