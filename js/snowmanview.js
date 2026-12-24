// L'image d'« Un bonhomme de neige » : les boules qu'on pousse, puis lui, debout sur l'île. Les règles sont dans snowman.js.
import { Mesh, Vector3 } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { SIZES } from './snowman.js';

const WHITE = '#f6fbff';
const COAL = '#1d2730';
const FLAKE = [0.9, 0.96, 1];
const GOLD = [1, 0.84, 0.45];
// L'écharpe et le bonnet viennent de qui l'a fait.
const WOOL = { rosalie: ['#f2b632', '#c2512c'], anselme: ['#2b6684', '#ffd58a'], nour: ['#2f8a83', '#ffb562'], barnabe: ['#c93b3b', '#fff3d9'], yse: ['#6a67c4', '#dfe3f5'], corbin: ['#1d9c86', '#8ff5d8'] };

// Une boule à facettes, un peu cabossée, centrée en y.
function orb(b, y, r, seg = 9) {
  const rows = 5;
  const list = Array.from({ length: rows + 1 }, (_, i) => {
    const a = -Math.PI / 2 + (i / rows) * Math.PI;
    return { y: y + Math.sin(a) * r, r: Math.max(0.001, Math.cos(a) * r), color: i % 2 ? WHITE : shade(WHITE, 0.97), glow: 0.06 };
  });
  b.lathe(0, 0, list, seg, { turn: (r * 9) % 1 });
}
function round() {
  const b = new Builder();
  orb(b, 0, 1);
  return b.build();
}
// Debout, tourné vers +x, les pieds à y = 0.
export function snowman(who) {
  const [wool, stripe] = WOOL[who] ?? WOOL.rosalie;
  const b = new Builder();
  const at = [];
  let y = 0;
  for (const r of SIZES) {
    at.push(y + r * 0.86);
    y += r * 1.62;
  }
  SIZES.forEach((r, i) => orb(b, at[i], r));
  const [, mid, top] = SIZES;
  const [, chest, head] = at;
  for (const s of [-1, 1]) b.box(top * 0.9, head + 0.03, s * 0.085, 0.045, 0.06, 0.055, COAL);
  for (let i = 0; i < 5; i++) b.box(top * 0.93 - Math.abs(i - 2) * 0.012, head - 0.105 + Math.abs(i - 2) * 0.018, (i - 2) * 0.045, 0.03, 0.028, 0.03, COAL);
  // La carotte.
  b.loft([{ x: top * 0.86, y: head - 0.01, h: 0.042, w: 0.042, color: '#f08a2c' }, { x: top + 0.12, y: head - 0.015, h: 0.026, w: 0.026, color: '#f79a3c' }, { x: top + 0.24, y: head - 0.03, h: 0.004, w: 0.004, color: '#f79a3c' }], 6, { glow: 0.15 });
  for (const k of [-0.12, 0.02, 0.15]) b.box(Math.sqrt(mid * mid - k * k) - 0.01, chest + k, 0, 0.04, 0.05, 0.05, COAL);
  // Deux branches, l'une qui salue.
  for (const s of [-1, 1]) b.place([0, chest + 0.08, s * (mid - 0.05)], 0, () => {
    const up = s > 0 ? 0.32 : 0.06;
    for (let i = 0; i < 4; i++) b.box(0, (i / 4) * up, s * (0.05 + i * 0.1), 0.035, 0.035 + up / 4, 0.11, '#6b4a30');
    for (const k of [-1, 1]) b.box(k * 0.035, up, s * 0.43, 0.025, 0.1, 0.03, '#6b4a30');
  });
  const neck = head - top * 0.78;
  b.lathe(0, 0, [{ y: neck - 0.045, r: 0.2 }, { y: neck + 0.005, r: 0.245 }, { y: neck + 0.06, r: 0.2 }].map((o) => ({ ...o, color: wool, glow: 0.12 })), 9);
  b.box(0.2, neck - 0.27, 0.11, 0.05, 0.27, 0.1, wool, { glow: 0.12 });
  b.box(0.205, neck - 0.21, 0.11, 0.055, 0.045, 0.105, stripe, { glow: 0.12 });
  b.box(0.205, neck - 0.3, 0.11, 0.05, 0.04, 0.1, stripe, { glow: 0.12 });
  const cap = head + top * 0.45;
  b.lathe(-0.02, 0, [{ y: cap, r: 0.235, color: stripe }, { y: cap + 0.07, r: 0.24, color: stripe }, { y: cap + 0.071, r: 0.215, color: wool }, { y: cap + 0.2, r: 0.15, color: wool }, { y: cap + 0.27, r: 0.05, color: wool }].map((o) => ({ ...o, glow: 0.12 })), 9);
  b.lathe(-0.02, 0, [{ y: cap + 0.24, r: 0.02 }, { y: cap + 0.28, r: 0.065 }, { y: cap + 0.34, r: 0.065 }, { y: cap + 0.38, r: 0.02 }].map((o) => ({ ...o, color: stripe, glow: 0.15 })), 7);
  return b.build();
}

function stand(world, key, make) {
  const mesh = world.add(new Mesh(world.model(key, make), world.objMat({ base: 1.35 })));
  mesh.material.uniforms.uWhite = { value: 0 }; // il est déjà blanc
  return mesh;
}

// Celui qui est fini. `it` : { x, y, z, h, who }.
export class Statue {
  constructor(world, it, fresh = false) {
    Object.assign(this, { world, it, age: fresh ? 0 : 9 });
    this.mesh = stand(world, `bonhomme-${it.who}`, () => snowman(it.who));
    this.mesh.position.set(it.x, it.y - 0.03, it.z);
    this.mesh.rotation.y = -it.h;
    this.draw(0);
  }
  // Tout neuf, il se secoue un peu.
  draw(dt) {
    if (this.age > 3) return;
    this.age += dt;
    const k = Math.exp(-this.age * 2.6) * Math.sin(this.age * 15) * 0.16;
    this.mesh.scale.set(1 + k, 1 - k, 1 + k);
  }
  drop() {
    this.world.drop({ mesh: this.mesh });
  }
}

// Le chantier : la boule qu'on pousse, et celles qui sont posées.
export class Yard {
  constructor(world, work) {
    Object.assign(this, { world, work, axis: new Vector3() });
    this.ball = stand(world, 'boule-ronde', round);
    this.turn = this.ball.quaternion.clone();
    this.pile = [];
  }
  draw(dt) {
    const { work, world: { glow } } = this;
    const { ball, base, stage, target } = work;
    this.ball.visible = !!ball;
    if (ball) {
      const long = Math.hypot(ball.dx, ball.dz);
      if (long > 1e-5) {
        // Elle roule dans le sens où elle avance.
        this.axis.set(ball.dz / long, 0, -ball.dx / long);
        this.ball.quaternion.premultiply(this.turn.setFromAxisAngle(this.axis, long / ball.r));
        ball.dx = ball.dz = 0;
      }
      this.ball.position.set(ball.x, ball.y + ball.r * 0.9, ball.z);
      this.ball.scale.setScalar(ball.r);
      if (ball.v > 0.2 && Math.random() < dt * 26) glow.add({ x: ball.x + (Math.random() - 0.5) * ball.r, y: ball.y + 0.06, z: ball.z + (Math.random() - 0.5) * ball.r, vy: 0.5 + Math.random() * 0.5, size: 0.16, life: 0.5, color: FLAKE, alpha: 0.5 });
      // Tant qu'on ne l'a pas touchée, elle scintille ; assez grosse, c'est l'endroit où la porter qui le fait.
      const ready = ball.r >= target && base;
      const spot = ready ? base : ball.r < 0.17 ? ball : null;
      if (spot && !work.jump && Math.random() < dt * 13) glow.add({ x: spot.x + (Math.random() - 0.5) * 0.6, y: spot.y + 0.3, z: spot.z + (Math.random() - 0.5) * 0.6, vy: 1.4 + Math.random() * 0.9, size: 0.19, life: 2, color: GOLD, alpha: 1 });
    }
    while (this.pile.length < work.pile.length) {
      const { y, r } = work.pile[this.pile.length];
      const mesh = stand(this.world, 'boule-ronde', round);
      mesh.position.set(base.x, base.y + y + r * 0.86, base.z);
      mesh.scale.setScalar(r);
      this.pile.push(mesh);
      this.puff(base.x, base.y + y, base.z);
    }
    if (stage >= 3) for (const m of this.pile) m.visible = false;
  }
  puff(x, y, z, n = 10, color = FLAKE) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      this.world.glow.add({ x: x + Math.cos(a) * 0.3, y: y + 0.1, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * 1.3, vy: 0.7 + Math.random(), vz: Math.sin(a) * 1.3, size: 0.2, life: 0.6, color, alpha: 0.7 });
    }
  }
  drop() {
    for (const mesh of [this.ball, ...this.pile]) this.world.drop({ mesh });
  }
}
