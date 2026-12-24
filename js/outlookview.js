// Ce qu'on ne voit que de « La fenêtre » : le traîneau du 24 au soir, tout petit, devant la lune.
import { Mesh } from '../vendor/three.min.js';
import { sleighModel } from './noel.js';
import { CREAM, GOLD } from './fx.js';

export function flySleigh(w, dt) {
  const o = w.passing;
  if (!o && !w.flying) return;
  if (!w.flying) {
    w.flying = new Mesh(w.model('traineau', sleighModel), w.objMat({ base: 1.5 }));
    w.flying.scale.setScalar(1.7);
    w.scene.add(w.flying);
  }
  w.flying.visible = !!o;
  if (!o) return;
  const [x, z, y] = o.at;
  w.flying.position.set(x, y + Math.sin(w.time * 2.1) * 0.8, z);
  w.flying.rotation.set(0, -o.way, 0.06 + Math.cos(w.time * 2.1) * 0.05);
  // Sa poussière d'étoiles, qui reste un moment dans le ciel.
  for (let i = 0; i < 3; i++) if (Math.random() < dt * 30) {
    const back = 5 + Math.random() * 4;
    w.glow.add({ x: x - Math.cos(o.way) * back, y: y + 0.6 + Math.random() * 1.4, z: z - Math.sin(o.way) * back, vy: -0.7 - Math.random(), vx: (Math.random() - 0.5) * 1.4, vz: (Math.random() - 0.5) * 1.4, size: 0.5 + Math.random() * 0.7, life: 4.5, color: Math.random() < 0.6 ? GOLD : CREAM, alpha: 1 });
  }
}
