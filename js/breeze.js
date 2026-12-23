// Le vent que l'œil voit : la girouette, la manche à air et les fumées suivent ce qui pousse les navires.
import { Mesh } from '../vendor/three.min.js';
import { Builder } from './models.js';
import { steer } from './space.js';

export const SOCK_AT = [-6.3, 5.5, 14.2]; // en haut du mât, sur la jetée de gauche
const RINGS = [{ r: 0.62, color: '#f06a2c' }, { r: 0.52, color: '#fff3e0' }, { r: 0.42, color: '#f06a2c' }, { r: 0.32 }];
const LONG = 1.15; // un anneau de la manche

// Un anneau de toile, posé le long de x.
function ringModel(i) {
  const b = new Builder();
  const [p, q] = [RINGS[i], RINGS[i + 1]];
  const at = (x, r, k) => [x, Math.sin((k / 6) * Math.PI * 2) * r, Math.cos((k / 6) * Math.PI * 2) * r];
  for (let k = 0; k < 6; k++) b.quad(at(0, p.r, k), at(LONG, q.r, k), at(LONG, q.r, k + 1), at(0, p.r, k + 1), p.color, 0.1);
  return b.build();
}

export class Breeze {
  constructor() {
    this.a = 0.6; // vers où il souffle
    this.k = 0.3; // sa force : une brise, le vent d'un courant, une bourrasque
    this.links = null;
  }

  // La manche : trois anneaux accrochés l'un à l'autre, qui retombent quand le vent tombe.
  hang(world) {
    this.links = RINGS.slice(1).map((_, i) => new Mesh(world.model(`manche-${i}`, () => ringModel(i)), world.objMat({ base: 1.6 })));
    this.links.forEach((m, i) => {
      m.rotation.order = 'YZX';
      if (i) m.position.x = LONG;
      else m.position.set(...SOCK_AT);
      (this.links[i - 1] ?? world.scene).add(m);
    });
  }

  step(night, gusts, t, dt) {
    const push = night ? Math.hypot(night.current.x, night.current.y) : 0;
    const blows = push > 0.01 || gusts > 0;
    const goal = blows ? night.drift : 0.6 + 0.7 * Math.sin(t * 0.11) + 0.3 * Math.sin(t * 0.37);
    this.a = steer(this.a, goal, (blows ? 1.6 : 0.4) * dt);
    this.k += ((gusts > 0 ? 1.7 : push > 0.01 ? 0.75 + push * 0.3 : 0.3) - this.k) * Math.min(1, dt * 1.5);
    if (!this.links) return;
    const slack = Math.max(0, 1 - this.k); // la toile pend
    this.links.forEach((m, i) => {
      const flap = Math.sin(t * (3 + 5 * this.k) - i * 1.1) * (0.05 + 0.07 * this.k);
      m.rotation.y = i ? flap : -this.a + flap;
      m.rotation.z = -(i ? 0.42 : 0.5) * slack - 0.05 + flap * 0.4;
    });
  }

  // Une fumée partie avec cette vitesse.
  carry(v) {
    const s = v * (0.6 + this.k);
    return { vx: Math.cos(this.a) * s, vz: Math.sin(this.a) * s };
  }
}
