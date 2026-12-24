// Les constellations déjà tracées restent au ciel de leur mer : on les revoit de l'accueil, de l'île et de la barre.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from '../vendor/three.min.js';
import { shared } from './shaders.js';
import { skiesOf, skyOf } from './asterism.js';

const R = 1500; // derrière tout le reste, devant le ciel
// Leurs places, en degrés : le côté du ciel (comme l'angle d'une caméra qui les regarde), la hauteur et la taille. La première
// est entre le menu et la tour quand on est à l'accueil.
const PLACES = [[21, 10.5, 9], [95, 11, 10.5], [160, 10, 10], [232, 11.5, 11], [300, 10.5, 10.5]];
const ECLIPSE = [2, 9.5, 9]; // au bout du monde, la lune noire est à la première place
const LINE = 0.34; // demi-largeur d'un trait, lueur comprise
const STAR = 1.05;

// Les constellations d'une mer qui sont au ciel, la dernière tracée d'abord.
export const marksOf = (sea, faits) => Object.keys(faits).filter((id) => faits[id] && skiesOf(sea).includes(id)).reverse();

// Tous leurs points, en triangles : traits puis étoiles.
export function markShape(ids, sea) {
  const [position, uv, seed] = [[], [], []];
  ids.forEach((id, n) => {
    const { stars, lines } = skyOf(id);
    const [yaw, up, size] = (!n && sea === 'bout' ? ECLIPSE : PLACES[n % PLACES.length]).map((v) => (v * Math.PI) / 180);
    const [s, c, se, ce] = [Math.sin(yaw), Math.cos(yaw), Math.sin(up), Math.cos(up)];
    const half = Math.tan(size / 2);
    const deg = Math.PI / 180;
    // x vers la droite et y vers le haut, vus du phare.
    const put = (x, y, u, v, k) => {
      const d = [-s * ce + c * x + s * se * y, se + ce * y, -c * ce - s * x + c * se * y];
      const long = Math.hypot(...d);
      position.push(...d.map((w) => (w / long) * R));
      uv.push(u, v);
      seed.push(k);
    };
    const quad = (corners, k) => [0, 1, 2, 0, 2, 3].forEach((i) => put(...corners[i], k));
    const at = stars.map(([x, y]) => [((x - 50) / 50) * half, ((50 - y) / 50) * half]);
    for (const l of lines) {
      const [[x0, y0], [x1, y1]] = [at[l.a], at[l.b]];
      const long = Math.hypot(x1 - x0, y1 - y0);
      const [nx, ny] = [(-(y1 - y0) / long) * LINE * deg, ((x1 - x0) / long) * LINE * deg];
      quad([[x0 - nx, y0 - ny, -1, 0], [x1 - nx, y1 - ny, -1, 1], [x1 + nx, y1 + ny, 1, 1], [x0 + nx, y0 + ny, 1, 0]], -1);
    }
    at.forEach(([x, y], i) => {
      const w = STAR * deg;
      quad([[x - w, y - w, -1, -1], [x + w, y - w, 1, -1], [x + w, y + w, 1, 1], [x - w, y + w, -1, 1]], (n * 7 + i * 3.7) % 10);
    });
  });
  return { position, uv, seed };
}

const VERT = /* glsl */ `
attribute vec2 aAt;
attribute float aSeed;
varying vec2 vAt;
varying float vSeed;
void main() {
  vAt = aAt;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vAt;
varying float vSeed;
uniform float uTime, uShow;
void main() {
  float a;
  if (vSeed < 0.0) {
    float x = abs(vAt.x);
    a = (1.0 - smoothstep(0.10, 0.26, x)) * 0.34 + pow(max(0.0, 1.0 - x), 3.0) * 0.12;
  } else {
    float r = length(vAt);
    vec2 q = abs(vAt);
    float ray = max(0.0, 1.0 - q.x * 9.0 - q.y * 1.3) + max(0.0, 1.0 - q.y * 9.0 - q.x * 1.3);
    a = (1.0 - smoothstep(0.08, 0.17, r)) + ray * 0.7 + pow(max(0.0, 1.0 - r), 3.0) * 0.4;
    a *= 0.72 + 0.28 * sin(uTime * 1.3 + vSeed * 5.0);
  }
  gl_FragColor = vec4(vec3(1.0, 0.93, 0.76) * a * uShow, 1.0);
}`;

export class SkyMarks {
  constructor(scene) {
    this.known = () => ({}); // ce qui est tracé, dans la sauvegarde
    this.key = '';
    this.mesh = new Mesh(new BufferGeometry(), new ShaderMaterial({
      uniforms: { uTime: shared.uTime, uShow: { value: 0 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending,
    }));
    this.mesh.renderOrder = -1;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  // `clear` : à quel point le ciel est dégagé, de 0 à 1.
  update(sea, clear, dt) {
    const show = this.mesh.material.uniforms.uShow;
    const ids = marksOf(sea, this.known());
    const key = ids.join(' ');
    if (key !== this.key) {
      this.key = key;
      show.value = 0;
      this.mesh.geometry.dispose();
      const g = (this.mesh.geometry = new BufferGeometry());
      const { position, uv, seed } = markShape(ids, sea);
      g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
      g.setAttribute('aAt', new BufferAttribute(new Float32Array(uv), 2));
      g.setAttribute('aSeed', new BufferAttribute(new Float32Array(seed), 1));
    }
    show.value += (clear - show.value) * Math.min(1, dt * 0.9);
    this.mesh.visible = ids.length > 0 && show.value > 0.02;
  }
}
