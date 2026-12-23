// L'image des monstres et des maîtres des mers. `w` est le monde (scene.js), `o` ce qu'il garde pour chacun.
import { Mesh, Group } from '../vendor/three.min.js';
import * as B from './beasts.js';
import { waveAt } from './shaders.js';
import { BREACH_R } from './bosses.js';
import { WARM, DANGER, WISP, VIOLET, ICE, LAVA, PINK, CREAM, FOAM, arr } from './fx.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const some = (rate, dt) => Math.random() < rate * dt;
const spread = (k) => (Math.random() - 0.5) * k;
const SHADOW = [0.01, 0.03, 0.06];

export const FOE_VIEWS = {
  ombre: {
    make: (w) => new Mesh(w.model('ombre', B.shadeModel), w.objMat({ defines: { SHADE: 1 }, base: 0.9 })),
    draw(w, o, f, dt) {
      const y = waveAt(f.x, f.y, w.time);
      o.mesh.position.set(f.x, y + 0.25, f.y);
      o.mesh.rotation.y = -f.h;
      o.mesh.scale.setScalar(1.15 * (0.55 + 0.45 * clamp01(f.hp)));
      for (const s of [-1, 1]) {
        const ex = f.x + Math.cos(f.h) * 2 - Math.sin(f.h) * s * 0.8;
        const ez = f.y + Math.sin(f.h) * 2 + Math.cos(f.h) * s * 0.8;
        w.glow.put(ex, y + 1.8, ez, 1.7, DANGER, 0.8);
      }
      if (some(9, dt)) w.soft.add({ x: f.x, y: 0.6, z: f.y, vy: 1.2, size: 1.2, grow: 0.9, life: 1.1, color: [0.12, 0.07, 0.2], alpha: 0.5 });
    },
  },
  phalene: {
    make: (w) => new Mesh(w.model('phalene', B.mothModel), w.objMat({ defines: { WING: 1 }, base: 1.5 })),
    draw(w, o, f) {
      o.mesh.position.set(f.x, 4.2 + Math.sin(w.time * 3 + f.phase) * 1.1, f.y);
      o.mesh.rotation.y = -f.h;
      o.mesh.scale.setScalar(1.2);
    },
  },
  kraken: {
    make: (w) => new Mesh(w.model('kraken', B.tentacleModel), w.objMat({ defines: { TENTACLE: 1 }, base: 1.9 })),
    draw(w, o, f, dt) {
      const up = f.state === 'bubble' ? 0 : 1;
      o.grow += (up - o.grow) * Math.min(1, dt * 2.6);
      o.mesh.position.set(f.x, waveAt(f.x, f.y, w.time) - 9.5 * (1 - o.grow), f.y);
      o.mesh.scale.setScalar(1.12);
      o.mesh.visible = o.grow > 0.02;
      const bend = o.mesh.material.uniforms.uBend;
      bend.value += ((f.prey ? 1 : 0) - bend.value) * Math.min(1, dt * 3);
      if (up && some(8, dt)) w.bubble(f.x, f.y);
      if (up) return;
      for (let i = 0; i < 2; i++) if (some(22, dt)) w.bubble(f.x + spread(9), f.y + spread(9));
      w.glow.put(f.x, 0.6, f.y, 7 + Math.sin(w.time * 6), VIOLET, 0.3, 2);
    },
  },
  feu: {
    make: () => new Group(),
    draw(w, o, f, dt, night) {
      const r = night.reefs.find((k) => k.id === f.reef);
      const h = 4.4 + (r ? r.r * 0.9 : 0) + Math.sin(w.time * 2 + f.id) * 0.8;
      const p = 1 + 0.18 * Math.sin(w.time * 11 + f.id);
      const k = clamp01(f.hp / f.maxHp);
      w.glow.put(f.x, h, f.y, 6.2 * p * (0.5 + 0.5 * k), WISP, 0.75);
      w.glow.put(f.x, h, f.y, 1.8 * p, [1, 1, 1], 0.9);
      w.addSeaGlow(f.x, f.y, 15, 0.75, WISP);
      if (some(12, dt)) w.glow.add({ x: f.x + spread(1), y: h, z: f.y, vy: 2.4, vx: spread(1.4), size: 0.7, grow: -0.4, life: 0.9, color: WISP, alpha: 0.8 });
    },
  },
  givre: {
    make: (w) => new Mesh(w.model('givre', B.givreModel), w.objMat({ base: 1.7 })),
    draw(w, o, f, dt) {
      const t = w.time;
      const y = 2.6 + Math.sin(t * 2.1 + f.id) * 0.7;
      o.mesh.position.set(f.x, y, f.y);
      o.mesh.rotation.y = -f.h + Math.sin(t * 1.3 + f.id) * 0.5;
      o.mesh.rotation.x = Math.sin(t * 1.7 + f.id) * 0.18;
      o.mesh.scale.setScalar(1.05 * (0.6 + 0.4 * clamp01(f.hp / f.maxHp)));
      w.glow.put(f.x, y + 0.8, f.y, 5 + Math.sin(t * 5 + f.id) * 0.5, ICE, 0.5);
      w.addSeaGlow(f.x, f.y, 8, 0.5, ICE);
      if (some(22, dt)) w.soft.add({ x: f.x + spread(3), y: y + 1, z: f.y + spread(3), vy: -0.9, vx: spread(1), size: 0.28, life: 1.5, color: [0.92, 0.98, 1], alpha: 0.9, kind: 1 });
    },
  },
  narval: {
    make(w) {
      const g = new Group();
      g.material = w.objMat({ base: 1.35 });
      g.material.uniforms.uTint.value.setRGB(1, 1, 1);
      for (let i = 0; i < 3; i++) g.add(new Mesh(w.model('narval', B.narwhalModel), g.material));
      return g;
    },
    draw(w, o, f, dt) {
      const t = w.time;
      const c = Math.cos(f.h);
      const n = Math.sin(f.h);
      const rush = f.state === 'rush';
      o.mesh.children.forEach((m, i) => {
        const side = (i - 1) * 2.5;
        const back = i === 1 ? 0 : -3;
        // Lancés, ils bondissent hors de l'eau.
        const leap = rush ? Math.max(0, Math.sin(t * 9 + i * 1.7)) * 1.8 : Math.sin(t * 2.6 + i * 1.3) * 0.35 - 0.5;
        m.position.set(f.x + c * back - n * side, leap, f.y + n * back + c * side);
        m.rotation.order = 'YXZ';
        m.rotation.set(0, -f.h, rush ? Math.cos(t * 9 + i * 1.7) * 0.35 : 0.22);
        m.scale.setScalar(1.12);
        if (rush && some(30, dt)) w.splash(m.position.x, m.position.z, 1, 7);
      });
      if (rush) return;
      // Le couloir de la charge, bien visible avant le départ.
      const near = 1 - clamp01(f.t / 3.4);
      const L = 170;
      const wide = 4;
      const pulse = 0.5 + 0.5 * Math.sin(t * (6 + near * 14));
      const at = (d, k) => [f.x + c * d - n * k, 0.8, f.y + n * d + c * k];
      for (const s of [-1, 1]) w.ribbons.quad(at(5, s * wide - 0.3), at(5, s * wide + 0.3), at(L, s * wide + 0.3), at(L, s * wide - 0.3), DANGER, 0.55 + 0.4 * near, 0.5 + 0.4 * near, 0, L / 4.5);
      w.ribbons.quad(at(5, -wide), at(5, wide), at(L, wide), at(L, -wide), DANGER, 0.06 + 0.12 * near * pulse, 0.05 + 0.1 * near * pulse, -2, -2);
      if (some(14, dt)) w.bubble(f.x + spread(6), f.y + spread(6));
    },
  },
  pirate: {
    make: (w) => new Mesh(w.model('pirate', B.pirateModel), w.objMat({ base: 1.5 })),
    draw(w, o, f, dt) {
      w.pose(o.mesh, f);
      o.mesh.scale.setScalar(1.1);
      w.drawWake({ ...f, state: 'sail' }, o, dt);
      const c = Math.cos(f.h);
      const n = Math.sin(f.h);
      w.glow.put(f.x - c * 4.9, 3.4, f.y - n * 4.9, 3.4 + Math.sin(w.time * 8 + f.id) * 0.3, DANGER, 0.9);
      w.addSeaGlow(f.x, f.y, 8, 0.5, DANGER);
      if (f.lit) {
        // Ébloui, il file droit devant : sa route se dessine jusqu'à l'écueil.
        const at = (d, k) => [f.x + c * d - n * k, 0.8, f.y + n * d + c * k];
        w.ribbons.quad(at(5, -0.3), at(5, 0.3), at(24, 0.3), at(24, -0.3), VIOLET, 1, 0.1, 0, 8);
      }
    },
  },
  meduse: {
    make: (w) => new Mesh(w.model('meduse', B.jellyModel), w.objMat({ defines: { JELLY: 1 }, base: 1.6 })),
    draw(w, o, f, dt) {
      const t = w.time;
      const y = Math.sin(t * 1.3 + f.id) * 0.3 - 0.1 - (f.life < 1 ? (1 - f.life) * 3 : 0) - Math.max(0, 1 - f.age) * 3;
      o.mesh.position.set(f.x, y, f.y);
      o.mesh.rotation.y = t * 0.2 + f.id;
      o.mesh.scale.setScalar(1.35);
      const col = f.rest > 0 ? VIOLET : PINK;
      const c = f.charge;
      w.glow.put(f.x, y + 1.6, f.y, 5 + c * 7 + Math.sin(t * 3 + f.id) * 0.4, c > 0.1 ? CREAM : col, 0.45 + c * 0.5);
      w.addSeaGlow(f.x, f.y, 11 + c * 6, 0.7 + c * 0.8, col);
      if (c <= 0.08) return;
      // La portée de la décharge apparaît pendant qu'elle se charge.
      w.glow.put(f.x, 0.8, f.y, 11 * (0.4 + 0.6 * c), DANGER, 0.5 + 0.4 * Math.sin(t * 30), 2);
      if (some(40 * c, dt)) w.spark(f.x + spread(4), 2, f.y + spread(4), CREAM);
    },
  },
};

// Un disque sombre posé sur l'eau : une masse qui nage dessous.
const under = (w, x, z, r, a) => w.soft.put(x, 0.55, z, r, SHADOW, a, 3);

export const BOSS_VIEWS = {
  leviathan: {
    make(w) {
      const parts = [new Mesh(w.model('tete', B.leviathanHead), w.objMat({ base: 1.35 }))];
      for (let i = 0; i < 15; i++) parts.push(new Mesh(w.model('anneau', B.leviathanSegment), parts[0].material));
      return parts;
    },
    draw(w, o, b) {
      const { parts } = o;
      const t = w.time;
      const down = o.sink * 14;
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
        w.glow.put(b.x + c * 2.2 - s * k * 2.1, rear + 2.7, b.y + s * 2.2 + c * k * 2.1, pulse, b.state === 'aim' || b.state === 'charge' ? DANGER : arr('#ffcf4a'), 0.9);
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
          m.visible = true;
          m.position.set(lerp(prev.x, p.x, along / d), Math.sin(seg * 0.95 - t * 2.4) * 1.7 - 0.7 - down, lerp(prev.y, p.y, along / d));
          m.rotation.y = -Math.atan2(prev.y - p.y, prev.x - p.x);
          m.scale.setScalar(1.3 * (1 - Math.pow(seg / parts.length, 2) * 0.76));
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
        const at = (l, k) => [b.x + nx * l - ny * k, 0.9, b.y + ny * l + nx * k];
        w.ribbons.quad(at(0, 1.5), at(0, -1.5), at(82, -1.5), at(82, 1.5), DANGER, 0.75, 0.05, 0, 82 / 5);
      }
      if (b.state === 'charge') for (let i = 0; i < 3; i++) w.splash(b.x, b.y, 1, 9);
    },
  },

  baleine: {
    make: (w) => [new Mesh(w.model('baleine', B.whaleModel), w.objMat({ base: 1.3 }))],
    draw(w, o, b, dt) {
      const t = w.time;
      const m = o.parts[0];
      const up = b.state === 'float' || b.state === 'stun' || b.state === 'dead' ? 1 : 0;
      if (up && !o.was) o.jump = 1;
      o.was = up;
      o.jump = Math.max(0, (o.jump ?? 0) - dt * 1.15);
      o.rise = (o.rise ?? 0) + (up - (o.rise ?? 0)) * Math.min(1, dt * (up ? 9 : 2.6));
      const leap = Math.sin(o.jump * Math.PI) * 6.5;
      m.visible = o.rise > 0.03;
      m.position.set(b.x, -7 * (1 - o.rise) + leap + Math.sin(t * 1.6) * 0.35 - o.sink * 13 + 0.5, b.y);
      m.rotation.order = 'YXZ';
      m.rotation.set(b.state === 'stun' ? 0.5 + Math.sin(t * 2.2) * 0.08 : Math.sin(t * 1.1) * 0.05, -b.h, o.jump > 0 ? (o.jump - 0.45) * 1.1 : 0);
      m.scale.setScalar(1.12);
      m.material.uniforms.uHurt.value = b.state === 'stun' ? 0.2 + (b.lit ? 0.35 + 0.2 * Math.sin(t * 30) : 0) : 0;
      if (b.state === 'dive' || b.state === 'rise') {
        // Une ombre longue sous la surface, et l'écume de son dos.
        const c = Math.cos(b.h);
        const n = Math.sin(b.h);
        for (const [d, r] of [[5, 4], [1, 5.4], [-3.4, 4.6], [-7.4, 2.8]]) under(w, b.x + c * d, b.y + n * d, r, 0.42);
        if (some(18, dt)) w.bubble(b.x + spread(8), b.y + spread(8));
        for (const k of [-1, 1]) w.glow.put(b.x + c * 4 - n * k * 2.4, 0.7, b.y + n * 4 + c * k * 2.4, 1.6, DANGER, 0.5);
      }
      if (b.state === 'rise') {
        const k = 1 - clamp01(b.t / 1.45);
        w.glow.put(b.x, 0.8, b.y, BREACH_R * 1.12, DANGER, 0.6 + 0.4 * Math.sin(t * 26), 2);
        w.glow.put(b.x, 0.8, b.y, BREACH_R * k, DANGER, 0.32, 3);
        for (let i = 0; i < 4; i++) if (some(34, dt)) w.bubble(b.x + spread(BREACH_R * 1.6), b.y + spread(BREACH_R * 1.6));
      }
      if (b.state === 'stun') w.dizzy(b.x, 6.5, b.y);
      if (up && b.state !== 'dead' && some(1.2, dt)) for (let i = 0; i < 16; i++) w.soft.add({ x: b.x, y: 4.5, z: b.y, vx: spread(3), vz: spread(3), vy: 9 + Math.random() * 4, grav: 14, size: 0.5, grow: 0.8, life: 1.2, color: FOAM, alpha: 0.7, kind: 1 });
    },
  },

  tortue: {
    make: (w) => [
      new Mesh(w.model('tortue', B.turtleModel), w.objMat({ defines: { WING: 1 }, base: 1.5, flap: 1.7 })),
      new Mesh(w.model('cratere', B.craterModel), w.objMat({ base: 1 })),
    ],
    draw(w, o, b, dt) {
      const t = w.time;
      const open = b.state === 'erupt' && !b.burned ? 1 : b.state === 'stun' ? 0.7 : 0;
      o.open = (o.open ?? 0) + (open - (o.open ?? 0)) * Math.min(1, dt * 4);
      const y = Math.sin(t * 1.2) * 0.3 - o.sink * 12 + (b.state === 'erupt' ? Math.sin(t * 34) * 0.12 : 0);
      for (const m of o.parts) {
        m.position.set(b.x, y, b.y);
        m.rotation.order = 'YXZ';
        m.rotation.set(b.state === 'stun' ? 0.22 : Math.sin(t * 0.9) * 0.04, -b.h, Math.sin(t * 1.1) * 0.04);
        m.scale.setScalar(1.05);
      }
      o.parts[1].scale.setScalar(1.05 * (0.86 + 0.14 * o.open));
      o.parts[0].material.uniforms.uHurt.value = b.state === 'stun' ? 0.25 + (b.lit ? 0.3 : 0) : b.lit && open ? 0.35 + 0.2 * Math.sin(t * 30) : 0;
      const top = y + 7;
      if (b.state === 'dead') return;
      w.glow.put(b.x, top, b.y, 3.5 + o.open * 6 + Math.sin(t * 9) * 0.4, LAVA, 0.45 + 0.5 * o.open);
      w.addSeaGlow(b.x, b.y, 14 + o.open * 8, 0.4 + 0.7 * o.open, LAVA);
      if (some(10 + o.open * 24, dt)) w.soft.add({ x: b.x + spread(1.5), y: top, z: b.y + spread(1.5), vy: 4 + o.open * 4, vx: spread(1.4), size: 1.1, grow: 1.7, life: 1.8, color: [0.24, 0.18, 0.2], alpha: 0.55 });
      if (some(o.open * 26, dt)) w.spark(b.x, top, b.y, LAVA);
      // Cercle autour du cratère : c'est le moment de le brûler.
      if (open && b.state === 'erupt') w.glow.put(b.x, 0.8, b.y, 8.6 + Math.sin(t * 8) * 0.5, WARM, 0.75, 2);
      if (b.state === 'stun') w.dizzy(b.x, 9, b.y);
    },
  },
};
