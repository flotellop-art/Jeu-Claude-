// À pied sur l'île, l'image : les petits gardiens, et la caméra qui marche derrière nous.
// Les règles sont dans seek.js pour « Cache-cache », dans folk.js pour la promenade. Les modèles regardent vers +x, les pieds à y = 0, et font un peu plus d'une unité de haut.
import { AdditiveBlending, Mesh } from '../vendor/three.min.js';
import { Builder, TAU, shade } from './models.js';
import { FUR, sittingCat } from './errandview.js';
import { clamp, wrap } from './space.js';
import { SWAY } from './carol.js';
import { Prints } from './prints.js';
import { snowy } from './snowman.js';

const SKIN = { rosalie: '#f6c9a4', anselme: '#eec09b', nour: '#a86c46', barnabe: '#e8a982', yse: '#f3d7c4', corbin: '#a9ffe6' };
const BEHIND = 6; // `GreaterDepth` de Three.js, que notre version resserrée n'exporte pas : ne dessiner que ce qui est caché
const BACK = 6.6; // la caméra, derrière
const LOW = 0.5; // et sa hauteur, en radians

// Un corps en cloche, deux bottes, deux bras, une tête : de quoi se dandiner.
function body(b, { coat, dark = shade(coat, 0.7), hem = coat, boots = '#2b2530', skin, glow = 0 }) {
  for (const s of [-1, 1]) {
    if (boots) b.box(0.03, 0, s * 0.105, 0.23, 0.15, 0.14, boots, { top: 0.85, glow });
    b.place([0.02, 0.3, s * 0.2], 0, () => {
      b.box(0, 0, s * 0.035, 0.13, 0.26, 0.11, s < 0 ? coat : dark, { top: 0.8, glow });
      b.box(0, -0.07, s * 0.045, 0.1, 0.08, 0.09, skin, { glow });
    });
  }
  b.lathe(0, 0, [{ y: 0.1, r: 0.25, color: hem }, { y: 0.17, r: 0.265, color: coat }, { y: 0.42, r: 0.2, color: coat }, { y: 0.6, r: 0.13, color: dark }].map((o) => ({ ...o, glow })), 8, { turn: TAU / 16 });
}
function head(b, skin, { glow = 0, eyes = '#0c2a36', shine = 0 } = {}) {
  b.lathe(0, 0, [{ y: 0.56, r: 0.12 }, { y: 0.64, r: 0.205 }, { y: 0.82, r: 0.215 }, { y: 0.94, r: 0.14 }].map((o) => ({ ...o, color: skin, glow })), 8, { turn: TAU / 16 });
  for (const s of [-1, 1]) b.box(0.2, 0.735, s * 0.075, 0.035, 0.062, 0.045, eyes, { glow: shine });
  b.box(0.215, 0.69, 0, 0.06, 0.05, 0.05, shade(skin, 0.86), { glow });
}
const ring = (b, list, seg = 8, more = {}) => b.lathe(0, 0, list.map(([y, r, color]) => ({ y, r, color })), seg, { turn: TAU / 16, ...more });

const LOOKS = {
  rosalie(b, skin) {
    body(b, { coat: '#f2b632', dark: '#d1901f', hem: '#c98a1e', boots: '#c2512c', skin });
    head(b, skin);
    for (const s of [-1, 1]) {
      b.box(0.02, 0.44, s * 0.215, 0.1, 0.3, 0.09, '#c2512c', { top: 1.1 });
      b.box(0.02, 0.41, s * 0.215, 0.11, 0.045, 0.1, '#2f8a83');
    }
    b.box(0.17, 0.84, 0, 0.1, 0.07, 0.3, '#c2512c');
    // Le suroît, plus long derrière.
    b.place([-0.05, 0, 0], 0, () => ring(b, [[0.85, 0.36, '#e3a12a'], [0.9, 0.24, '#ffcf55'], [1.08, 0.17, '#ffcf55'], [1.14, 0.06, '#ffdf86']]));
  },
  anselme(b, skin) {
    body(b, { coat: '#23546d', dark: '#173f54', hem: '#173f54', skin });
    head(b, skin);
    for (const y of [0.24, 0.35]) b.box(0.225 - y * 0.12, y, 0.06, 0.05, 0.04, 0.04, '#ffd58a', { glow: 0.2 });
    b.lathe(0.09, 0, [{ y: 0.42, r: 0.05 }, { y: 0.56, r: 0.17 }, { y: 0.69, r: 0.175 }].map((o) => ({ ...o, color: '#fbf6ea' })), 7);
    b.box(0.215, 0.675, 0, 0.07, 0.045, 0.19, '#ffffff');
    ring(b, [[0.86, 0.215, '#0c2a36'], [0.92, 0.22, '#0c2a36'], [1.0, 0.27, '#23546d'], [1.05, 0.2, '#2b6684']]);
    b.box(0.24, 0.86, 0, 0.16, 0.03, 0.27, '#0c2a36');
    b.box(0.235, 0.92, 0, 0.03, 0.07, 0.07, '#ffd58a', { glow: 0.3 });
  },
  nour(b, skin) {
    body(b, { coat: '#2f8a83', dark: '#1f6965', hem: '#1f6965', boots: '#5a3a28', skin });
    for (const s of [-1, 1]) b.box(0.145, 0.24, s * 0.085, 0.06, 0.33, 0.045, '#ffb562', { shift: -0.055 });
    head(b, skin);
    // Une grosse tête de cheveux, et les lunettes par-dessus.
    b.place([-0.05, 0, 0], 0, () => ring(b, [[0.6, 0.18, '#2c1a22'], [0.7, 0.265, '#2c1a22'], [0.9, 0.28, '#38222b'], [1.06, 0.2, '#38222b'], [1.12, 0.08, '#2c1a22']]));
    head(b, skin);
    b.box(0.205, 0.875, 0, 0.05, 0.05, 0.36, '#5a3a28');
    for (const s of [-1, 1]) {
      b.box(0.235, 0.845, s * 0.08, 0.05, 0.11, 0.12, '#e0ad55');
      b.box(0.255, 0.865, s * 0.08, 0.03, 0.07, 0.08, '#9fe6e0', { glow: 0.35 });
    }
  },
  barnabe(b, skin) {
    body(b, { coat: '#fff3d9', dark: '#ddcdb0', hem: '#2a5f86', skin });
    ring(b, [[0.24, 0.257, '#2a5f86'], [0.3, 0.243, '#2a5f86']], 8, { cap: false });
    ring(b, [[0.38, 0.222, '#2a5f86'], [0.44, 0.202, '#2a5f86']], 8, { cap: false });
    head(b, skin);
    b.lathe(0.07, 0, [{ y: 0.46, r: 0.06 }, { y: 0.57, r: 0.18 }, { y: 0.7, r: 0.185 }].map((o) => ({ ...o, color: '#d9632c' })), 7);
    b.box(0.215, 0.675, 0, 0.07, 0.05, 0.18, '#ef7d3e');
    ring(b, [[0.83, 0.222, '#c93b3b'], [0.93, 0.21, '#c93b3b'], [1.03, 0.11, '#d94c4c']]);
    b.box(-0.24, 0.84, 0.05, 0.12, 0.06, 0.1, '#962727');
    b.box(-0.27, 0.72, -0.02, 0.05, 0.13, 0.07, '#962727');
    b.box(0.205, 0.725, 0.076, 0.045, 0.08, 0.1, '#2b2530'); // son bandeau sur l'œil
    // Le harpon, dans le dos.
    b.box(-0.2, 0.16, -0.12, 0.045, 1.1, 0.045, '#8a5a34');
    b.box(-0.2, 1.26, -0.12, 0.05, 0.17, 0.1, '#dfe7ea', { top: 0.1 });
  },
  yse(b, skin) {
    body(b, { coat: '#4a4893', dark: '#2a2859', hem: '#2a2859', boots: '#8088b8', skin });
    b.box(0.2, 0.3, 0.06, 0.05, 0.06, 0.06, '#ffd58a', { glow: 0.6 });
    b.box(0.225, 0.2, -0.08, 0.05, 0.045, 0.045, '#ffd58a', { glow: 0.6 });
    b.place([-0.05, 0, 0], 0, () => ring(b, [[0.28, 0.16, '#a9b0d6'], [0.5, 0.22, '#c1c7e6'], [0.8, 0.255, '#dfe3f5'], [0.98, 0.18, '#f1f3fc'], [1.03, 0.07, '#f1f3fc']]));
    head(b, skin, { eyes: '#2a2859' });
    b.box(0.19, 0.86, 0, 0.05, 0.05, 0.28, '#dfe3f5');
    b.box(0.21, 0.92, 0, 0.03, 0.08, 0.08, '#ffd58a', { glow: 0.7 });
  },
  corbin(b, skin) {
    const glow = 0.3;
    body(b, { coat: '#1d6f69', dark: '#175a57', hem: '#8ff5d8', boots: '', skin, glow });
    head(b, skin, { glow, eyes: '#0d3439' });
    b.lathe(0.09, 0, [{ y: 0.4, r: 0.03 }, { y: 0.56, r: 0.15 }, { y: 0.67, r: 0.165 }].map((o) => ({ ...o, color: '#2f9c8c', glow })), 7);
    b.lathe(0, 0, [{ y: 0.86, r: 0.37, color: '#174f55', glow: 0.1 }, { y: 0.92, r: 0.24, color: '#5ff0cf', glow: 0.5 }, { y: 0.96, r: 0.22, color: '#174f55', glow: 0.1 }, { y: 1.14, r: 0.12, color: '#174f55', glow: 0.1 }], 3, { turn: 0 });
  },
  // Le chat du phare, le même qu'à la galerie : au trot, et assis.
  chat(b) {
    const [fur, light, white] = FUR;
    for (const x of [-0.16, 0.17]) for (const s of [-1, 1]) b.box(x, 0, s * 0.065, 0.075, 0.2, 0.07, x > 0 ? white : fur);
    b.box(0, 0.17, 0, 0.5, 0.19, 0.2, fur, { topColor: light });
    b.box(0.22, 0.17, 0, 0.09, 0.15, 0.15, white);
    b.box(0.3, 0.29, 0, 0.21, 0.19, 0.24, fur, { topColor: light });
    b.box(0.41, 0.29, 0, 0.05, 0.09, 0.13, white);
    for (const s of [-1, 1]) {
      b.box(0.4, 0.385, s * 0.06, 0.03, 0.055, 0.05, '#ffd04a', { glow: 0.6 });
      b.tri([0.33, 0.48, s * 0.12], [0.33, 0.48, s * 0.02], [0.3, 0.62, s * 0.09], fur);
      b.tri([0.27, 0.48, s * 0.02], [0.27, 0.48, s * 0.12], [0.3, 0.62, s * 0.09], light);
    }
    b.box(-0.26, 0.3, 0, 0.06, 0.32, 0.06, fur, { shift: -0.08 });
    b.box(-0.34, 0.6, 0, 0.055, 0.08, 0.055, white);
  },
  'chat-assis': (b) => b.place([0, 0, 0], 0, () => sittingCat(b), 0.21),
  // Tant que le sapin est là, on lui a mis un bonnet. Il l'a gardé, ce qui a surpris tout le monde.
  'chat-noel': (b) => {
    LOOKS.chat(b);
    bonnet(b, 0.31, 0.475);
  },
  'chat-assis-noel': (b) => {
    LOOKS['chat-assis'](b);
    bonnet(b, 0.06, 0.445);
  },
};
function bonnet(b, x, y) {
  const [red, white] = ['#d6433a', '#fff6e2'];
  const ring = (list, color, glow) => b.lathe(x, 0, list.map(([up, r]) => ({ y: y + up, r, color, glow })), 9);
  ring([[0, 0.085], [0.02, 0.092], [0.045, 0.085]], white, 0.2);
  ring([[0.045, 0.072], [0.13, 0.054], [0.19, 0.028]], red, 0.15);
  b.box(x - 0.045, y + 0.165, 0, 0.1, 0.04, 0.05, red, { glow: 0.15 });
  b.box(x - 0.11, y + 0.13, 0, 0.065, 0.065, 0.065, white, { glow: 0.25 });
}
function walker(id) {
  const b = new Builder();
  LOOKS[id](b, SKIN[id]);
  return b.build();
}
function disc() {
  const b = new Builder();
  for (let i = 0; i < 12; i++) b.tri([0, 0, 0], [Math.cos((i / 12) * TAU) * 0.3, 0, Math.sin((i / 12) * TAU) * 0.3], [Math.cos(((i + 1) / 12) * TAU) * 0.3, 0, Math.sin(((i + 1) / 12) * TAU) * 0.3], '#07131c');
  return b.build();
}

// Des gardiens debout sur l'île, vus de loin ou de près.
export class Crowd {
  // `ground` : le sol qu'ils ont sous les pieds, pour savoir d'où on les voit.
  constructor(world, people, ground) {
    this.w = world;
    this.ground = ground;
    this.list = people.map((who, i) => {
      const mesh = world.add(new Mesh(world.model(`a-pied-${who.id}`, () => walker(who.id)), world.objMat({ base: 1.45 })));
      mesh.rotation.order = 'YXZ';
      mesh.material.uniforms.uWhite = { value: 0 }; // eux se secouent
      const shade = world.add(new Mesh(world.model('ombre-ronde', disc), world.objMat({ base: 1, opacity: 0.4 })));
      shade.material.uniforms.uWhite = mesh.material.uniforms.uWhite;
      return { who, mesh, shade, beat: i * 1.7, hop: 0, size: 1, here: true };
    });
    world.crowd = this;
    this.draw(0);
  }
  drop() {
    const { w } = this;
    for (const { mesh, shade } of this.list) for (const m of [mesh, shade]) w.drop({ mesh: m });
    if (w.crowd === this) w.crowd = null;
  }
  // Qui est dehors en ce moment : les autres rapetissent, et réapparaissent. `now` : tout de suite.
  show(ids, now = false) {
    for (const o of this.list) {
      o.here = ids.includes(o.who.id);
      if (now) o.size = o.here ? 1 : 0;
    }
  }
  // Un petit saut de joie.
  hop(id, k = 1) {
    const o = this.list.find((q) => q.who.id === id);
    if (o) o.hop = k;
  }
  // Appelée à chaque image par le monde (scene.js). `more` : ce qu'on dessine avec eux.
  draw(dt) {
    for (const o of this.list) this.pose(o, dt);
    this.more?.(dt);
  }
  pose(o, dt) {
    const { who, mesh, shade } = o;
    const t = this.w.time;
    const pace = clamp((who.v ?? 0) / 4, 0, 1);
    o.beat += dt * (5 + 9 * pace) * (pace > 0.05 ? 1 : 0.35);
    o.hop = Math.max(0, o.hop - dt * 1.1);
    o.size += ((o.here ? 1 : 0) - o.size) * Math.min(1, dt * 5);
    mesh.visible = shade.visible = o.size > 0.03;
    const joy = o.hop > 0 ? Math.abs(Math.sin(o.hop * TAU * 1.5)) * 0.5 * Math.min(1, o.hop * 2) : 0;
    const swim = who.id === 'corbin' ? 0.1 + Math.sin(t * 2.1) * 0.04 : 0;
    mesh.position.set(who.x, who.y + Math.abs(Math.sin(o.beat)) * 0.1 * pace + joy + swim, who.z);
    // Caché, on se fait tout petit, et l'on pouffe.
    const crouch = who.state === 'cache' ? 0.86 + (who.laugh > 6.6 ? Math.sin(t * 24) * 0.02 : 0) : 1 + Math.sin(t * 2.6 + o.beat) * 0.012 * (1 - pace);
    const counting = who === this.game?.hero && this.game.wait > 0;
    if (who.id === 'chat') {
      const id = `${pace > 0.05 ? 'chat' : 'chat-assis'}${this.w.noel ? '-noel' : ''}`;
      mesh.geometry = this.w.model(`a-pied-${id}`, () => walker(id));
    }
    mesh.scale.set(2 - crouch, crouch, 2 - crouch).multiplyScalar(o.size);
    const sway = who.sings && pace < 0.05 ? Math.sin(t * SWAY + (who.id === 'corbin' ? 0.5 : 0)) * 0.1 : 0; // on se balance en chantant
    mesh.rotation.set(Math.sin(o.beat) * 0.13 * pace + sway, -who.h, counting ? -0.16 : -0.1 * pace);
    shade.position.set(who.x, who.y + 0.035, who.z);
    shade.scale.setScalar((1 - joy * 0.5) * o.size);
  }
}

// Celui qu'on mène, le premier, et les autres : la caméra nous suit.
export class Walkers extends Crowd {
  constructor(world, game) {
    super(world, [game.hero, ...game.hiders, ...(game.cat ? [game.cat] : [])], game.ground);
    this.game = game;
    this.calm = 0; // de 0 à 1 : on ne touche plus à rien, et l'on regarde la vue
    this.sky = 0; // de 0 à 1 : il se passe quelque chose en l'air, et l'on lève la tête
    this.up = 0; // où elle en est
    // Derrière un mur, on se devine à travers : la même silhouette, dessinée là où quelque chose la cache.
    const { mesh } = this.list[0];
    for (const o of this.list) o.mesh.renderOrder = 2;
    this.ghost = world.add(new Mesh(mesh.geometry, world.objMat({ base: 0.24 })));
    this.ghost.renderOrder = 1;
    Object.assign(this.ghost.material, { depthFunc: BEHIND, depthWrite: false, blending: AdditiveBlending });
    this.ghost.rotation.order = 'YXZ';
    this.cam = { yaw: game.hero.h, pitch: LOW, back: 3.4, x: game.hero.x, y: game.hero.y, z: game.hero.z };
    world.deck = { x: 0, y: 0, high: 6, yaw: 0, pitch: 0, roll: 0, fov: 50, walk: true };
    if (world.snowing || snowy(world.seaId, world.noel)) this.prints = new Prints(world, this.list.map((o) => o.who), game.ground);
    this.draw(0);
  }
  drop() {
    super.drop();
    this.prints?.drop();
    this.w.drop({ mesh: this.ghost });
    if (this.w.deck?.walk) this.w.deck = null;
  }

  draw(dt) {
    super.draw(dt);
    if (!this.ghost) return;
    const { mesh } = this.list[0];
    for (const k of ['position', 'rotation', 'scale']) this.ghost[k].copy(mesh[k]);
    this.prints?.step();
    this.follow(dt);
  }
  // Un moment pour regarder quelque chose de face, tant qu'on ne repart pas : { x, y, z, h }.
  admire(it, secs = 7) {
    this.admired = { ...it, t: secs, from: secs - 1.5 };
  }
  // Derrière nous, un peu au-dessus ; plus haut quand une maison est entre les deux.
  follow(dt) {
    const { cam, game, w } = this;
    const { hero, ground } = game;
    const ease = (k) => (dt ? 1 - Math.exp(-dt * k) : 1);
    const it = this.admired;
    if (it && ((it.t -= dt) < 0 || cam.held || (it.t < it.from && hero.v > 1 && !hero.led))) this.admired = null;
    const gaze = this.admired && (hero.v < 1 || hero.led) ? it : null;
    for (const k of ['x', 'y', 'z']) cam[k] += (hero[k] + (gaze ? (gaze[k] - hero[k]) * 0.6 : 0) - cam[k]) * ease(gaze ? 2.4 : k === 'y' ? 5 : 11);
    if (gaze) cam.yaw = wrap(cam.yaw + wrap(gaze.h + Math.PI - cam.yaw) * ease(2.2));
    else if (game.over) cam.yaw = wrap(cam.yaw + dt * 0.55); // la partie finie, on fait le tour de la bande
    else if (this.calm) cam.yaw = wrap(cam.yaw + dt * 0.09 * this.calm); // on ne fait plus rien : elle fait le tour, sans se presser
    // Elle tourne d'elle-même quand on marche de côté, sans jamais faire demi-tour d'un coup.
    else if (game.wait <= 0 && !cam.held) {
      const off = wrap(hero.h - cam.yaw);
      cam.yaw = wrap(cam.yaw + Math.sin(off) * dt * 1.5 * clamp(hero.v / 4, 0, 1));
    }
    const tall = w.h > w.w;
    const far = game.wait > 0 ? 3.6 : (gaze?.back ?? BACK * (1 + 0.55 * this.calm)) * (tall ? 1.12 : 1);
    const eye = (pitch, back, yaw = cam.yaw) => ({ x: cam.x - Math.cos(yaw) * Math.cos(pitch) * back, z: cam.z - Math.sin(yaw) * Math.cos(pitch) * back, y: cam.y + 0.9 + Math.sin(pitch) * back });
    // Jusqu'où l'on peut reculer sans qu'un mur passe devant nous.
    const room = (pitch, yaw) => {
      const e = eye(pitch, far, yaw);
      for (let k = 0.12; k <= 1.001; k += 0.05) if (ground.high(cam.x + (e.x - cam.x) * k, cam.z + (e.z - cam.z) * k) > cam.y + 0.7 + (e.y - cam.y - 0.9) * k) return far * (k - 0.05);
      return far;
    };
    let [pitch, back] = [LOW, room(LOW)];
    if (back < far) {
      // Un mur : on passe du côté dégagé s'il y en a un, sinon on prend de la hauteur, sinon on se rapproche.
      if (!cam.held && !game.over && !gaze && !this.calm) for (const side of [-0.5, 0.5]) if (room(LOW, cam.yaw + side) === far) {
        cam.yaw = wrap(cam.yaw + side * 2.6 * dt);
        break;
      }
      for (const p of [0.7, 0.9, 1.1, 1.3]) {
        const r = room(p);
        if (r > back + 0.6) [pitch, back] = [p, r];
        if (r === far) break;
      }
    }
    cam.pitch += (pitch - cam.pitch) * ease(pitch > cam.pitch ? 8 : 1.8);
    back = Math.max(1.9, Math.min(far, room(cam.pitch)));
    cam.back += (back - cam.back) * ease(back < cam.back ? 14 : 2.2);
    const e = eye(cam.pitch, cam.back);
    this.up += (this.sky - this.up) * ease(1.2);
    Object.assign(w.deck, { x: e.x, y: e.z, high: Math.max(e.y, ground.high(e.x, e.z) + 0.4), yaw: cam.yaw, pitch: -cam.pitch + 0.09 + (tall ? 0.26 : 0.2) * this.up, fov: tall ? 62 : 50, roll: 0 });
  }
}
