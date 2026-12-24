// Une foule : le même modèle dessiné autant de fois qu'il faut, d'un seul geste. Chaque copie a sa place, et ses réglages.
// C'est l'InstancedMesh de Three.js, réduite à ce dont le jeu a besoin : le moteur la reconnaît à ses propriétés.
import { BufferAttribute, DynamicDrawUsage, Mesh } from '../vendor/three.min.js';

const perCopy = (most, size) => Object.assign(new BufferAttribute(new Float32Array(most * size), size), { isInstancedBufferAttribute: true, meshPerAttribute: 1 }).setUsage(DynamicDrawUsage);

export class Crowd extends Mesh {
  // `extras` : ce que le shader lit pour chaque copie, avec le nombre de valeurs. La géométrie n'appartient qu'à cette foule.
  constructor(geometry, material, most, extras = {}) {
    super(geometry, material);
    Object.assign(this, { isInstancedMesh: true, instanceMatrix: perCopy(most, 16), instanceColor: null, morphTexture: null, count: 0, frustumCulled: false });
    this.extras = Object.entries(extras).map(([name, size]) => {
      const values = perCopy(most, size);
      geometry.setAttribute(name, values);
      return values;
    });
  }

  // Montre les `n` premières copies, telles qu'on vient de les écrire.
  show(n) {
    this.count = n;
    for (const values of [this.instanceMatrix, ...this.extras]) values.needsUpdate = true;
  }
}
