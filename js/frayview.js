// L'image de « Bataille de neige » : les boules, la neige qui éclate, et le bonnet blanc de ceux qui viennent d'en prendre une.
// Les gardiens et la caméra sont dans seekview.js, les règles dans fray.js.
import { Mesh } from '../vendor/three.min.js';
import { Builder } from './models.js';
import { Walkers } from './seekview.js';
import { clamp } from './space.js';

const SNOW = [0.96, 0.98, 1];
const SPRAY = [0.62, 0.86, 0.92];
const MOST = 16;

function ball() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: -0.13, r: 0 }, { y: -0.08, r: 0.1 }, { y: 0.02, r: 0.13 }, { y: 0.09, r: 0.09 }, { y: 0.13, r: 0 }].map((o) => ({ ...o, color: '#fbfdff', glow: 0.25 })), 7);
  return b.build();
}
// Un tas de neige de travers sur la tête, et un peu sur les épaules.
function cap() {
  const b = new Builder();
  b.lathe(0.03, 0.02, [{ y: 0.8, r: 0.25 }, { y: 0.92, r: 0.24 }, { y: 1.03, r: 0.15 }, { y: 1.09, r: 0 }].map((o) => ({ ...o, color: '#f4f9ff', glow: 0.12 })), 7);
  for (const s of [-1, 1]) b.box(0.02, 0.5, s * 0.16, 0.2, 0.09, 0.15, '#f4f9ff', { top: 0.6, glow: 0.12 });
  return b.build();
}
function arrow() {
  const b = new Builder();
  b.lathe(0, 0, [{ y: 0, r: 0 }, { y: 0.26, r: 0.15 }, { y: 0.3, r: 0 }].map((o) => ({ ...o, color: '#ffd25e', glow: 0.9 })), 4);
  return b.build();
}

export class Scrappers extends Walkers {
  constructor(world, game) {
    super(world, game);
    const make = (key, model, base) => {
      const mesh = world.add(new Mesh(world.model(key, model), world.objMat({ base })));
      mesh.visible = false;
      mesh.rotation.order = 'YXZ';
      return mesh;
    };
    this.caps = this.list.map(() => make('neige-bonnet', cap, 1.7));
    this.balls = Array.from({ length: MOST }, () => make('neige-boule', ball, 1.9));
    this.arrow = make('neige-fleche', arrow, 1.8);
    this.extra = [...this.caps, ...this.balls, this.arrow];
  }
  drop() {
    super.drop();
    for (const mesh of this.extra) this.w.drop({ mesh });
  }
  pose(o, dt) {
    super.pose(o, dt);
    const { who, mesh } = o;
    // Assis d'un coup dans la neige, puis debout ; le bras en arrière, puis tout le corps en avant.
    const fall = clamp(Math.min((who.down ?? 0) * 4, (0.9 - who.down) * 9), 0, 1);
    if (who.down) mesh.rotation.z = 1.25 * fall;
    else if (who.flick) mesh.rotation.z = -0.42 * Math.sin((who.flick / 0.24) * Math.PI);
    else if (who.wind > 0) mesh.rotation.z = 0.34;
  }
  draw(dt) {
    super.draw(dt);
    if (!this.extra) return;
    const { game, w } = this;
    this.list.forEach(({ who, mesh }, i) => {
      const hat = this.caps[i];
      hat.visible = who.safe > 0 && mesh.visible;
      if (!hat.visible) return;
      hat.position.copy(mesh.position);
      hat.rotation.copy(mesh.rotation);
      hat.scale.setScalar(clamp(who.safe * 3, 0.01, 1)).multiply(mesh.scale);
    });
    this.balls.forEach((mesh, i) => {
      const b = game.balls[i];
      mesh.visible = !!b;
      if (!b) return;
      mesh.position.set(b.x, b.y, b.z);
      mesh.rotation.set(w.time * 9 + i, w.time * 5, 0);
      if (Math.random() < dt * 34) w.soft.add({ x: b.x, y: b.y, z: b.z, vx: b.vx * 0.1, vy: 0, vz: b.vz * 0.1, size: 0.09, grow: 0.1, life: 0.4, color: SNOW, alpha: 0.5 });
    });
    const { mark } = game;
    this.arrow.visible = !!mark && !game.over;
    if (mark) {
      this.arrow.position.set(mark.x, mark.y + 1.42 + Math.sin(w.time * 7) * 0.07, mark.z);
      this.arrow.rotation.set(0, w.time * 3, 0);
    }
  }
  // La neige vole en éclats. `wet` : elle est tombée dans l'eau.
  burst({ x, y, z, wet = false }, k = 1) {
    for (let i = 0; i < 9 * k; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 0.6 + Math.random() * 1.8 * k;
      this.w.soft.add({ x, y, z, vx: Math.cos(a) * v, vy: 0.6 + Math.random() * 1.6, vz: Math.sin(a) * v, size: 0.07 + Math.random() * 0.1 * k, grow: 0.22, life: 0.4 + Math.random() * 0.35, color: wet ? SPRAY : SNOW, alpha: 0.9 });
    }
  }
}
