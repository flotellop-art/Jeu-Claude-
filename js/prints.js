// Les traces de pas dans la neige, à la promenade, à la bataille et à cache-cache. Les plus vieilles s'effacent à mesure.
import { Crowd as Copies } from './crowd.js';
import { Builder, TAU } from './models.js';

const MOST = 260;
const FADING = 24; // les prochaines à disparaître rapetissent
const STRIDE = { chat: 0.26 }; // de l'une à l'autre
const SOLE = { chat: 0.4 }; // la taille du pied
const SIDE = 0.1; // de la ligne de marche

function sole() {
  const b = new Builder();
  const at = (i) => [Math.cos((i / 8) * TAU) * 0.115, 0, Math.sin((i / 8) * TAU) * 0.06];
  for (let i = 0; i < 8; i++) b.tri([0, 0, 0], at(i), at(i + 1), '#1f4a66');
  return b.build();
}

export class Prints {
  // `people` : ceux qui marchent, { id, x, z, h, v }. Corbin flotte, il n'en laisse pas.
  constructor(world, people, ground) {
    Object.assign(this, { world, ground, next: 0, made: [] });
    this.walkers = people.filter((o) => o.id !== 'corbin').map((who) => ({ who, x: who.x, z: who.z, foot: 1 }));
    this.mesh = world.add(new Copies(sole(), world.objMat({ base: 1, opacity: 0.42 }), MOST));
    this.mesh.material.depthWrite = false;
    this.mesh.material.uniforms.uWhite = { value: 0 };
  }
  drop() {
    this.world.drop({ mesh: this.mesh });
    this.mesh.geometry.dispose();
  }
  step() {
    let fresh = false;
    for (const o of this.walkers) {
      const { who } = o;
      const went = Math.hypot(who.x - o.x, who.z - o.z);
      if (went < (STRIDE[who.id] ?? 0.4)) continue;
      // Un grand bond n'est pas un pas : on change d'île, ou l'on est rangé derrière une maison.
      if (went < 1) fresh = this.press(o, Math.atan2(who.z - o.z, who.x - o.x)) || fresh;
      Object.assign(o, { x: who.x, z: who.z, foot: -o.foot });
    }
    if (fresh) this.lay();
  }
  // Un pied se pose, à plat sur la pente. Sur une marche ou au bord d'un mur, il ne marque pas.
  press({ who, foot }, h) {
    const { ground } = this;
    const size = SOLE[who.id] ?? 1;
    const [c, s] = [Math.cos(h), Math.sin(h)];
    const [x, z] = [who.x - s * SIDE * size * foot, who.z + c * SIDE * size * foot];
    const [gx, gz] = [ground.high(x + 0.2, z) - ground.high(x - 0.2, z), ground.high(x, z + 0.2) - ground.high(x, z - 0.2)].map((d) => d / 0.4);
    if (Math.abs(gx) + Math.abs(gz) > 0.7) return false;
    this.made[this.next] = { x, z, y: ground.high(x, z) + 0.03, c, s, gx, gz, size };
    this.next = (this.next + 1) % MOST;
    return true;
  }
  lay() {
    const { made, mesh, next } = this;
    const m = mesh.instanceMatrix.array;
    made.forEach(({ x, y, z, c, s, gx, gz, size }, i) => {
      const old = made.length < MOST ? MOST : (i - next + MOST) % MOST;
      const k = size * Math.min(1, old / FADING);
      m.set([c * k, (gx * c + gz * s) * k, s * k, 0, -gx, 1, -gz, 0, -s * k, (gz * c - gx * s) * k, c * k, 0, x, y, z, 1], i * 16);
    });
    mesh.show(made.length);
  }
}
