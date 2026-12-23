// L'image de « La Veillée » : une lanterne par note, le feu follet qui montre la suivante, et le salut.
import { Mesh } from '../vendor/three.min.js';
import { TAU } from './space.js';
import { wisp } from './veillee.js';
import { firework, lampionModel } from './galas.js';
import { shade } from './models.js';
import { arr, CREAM, FOAM, GOLD } from './fx.js';

// Du grave à l'aigu, la couleur suit l'arc-en-ciel.
const RAINBOW = ['#e8503a', '#f07a35', '#f0a53c', '#e8cf4a', '#9ccf55', '#4fc48a', '#48b9c9', '#5a9ad8', '#7f82e0', '#a874d8', '#d168c4', '#e8628f'];
const FLAMES = RAINBOW.map(arr);
const tintOf = (i, count) => Math.round((i / Math.max(1, count - 1)) * (RAINBOW.length - 1));
const SOON = { doux: 2.1, vif: 1.5 }; // depuis combien de secondes on voit venir une note
const SIZE = 1.3;
const RISE = 5.2; // secondes entre la première et la dernière lanterne qui s'envole

// Vues d'en haut, on ne voit presque que leur couvercle : il a leur couleur.
const modelOf = (w, tint, lit) => w.model(`veillee-${tint}-${lit ? 1 : 0}`, () => lampionModel(RAINBOW[tint], lit, 0.95, shade(RAINBOW[tint], 0.72)));
const spread = (k) => (Math.random() - 0.5) * k;
const some = (rate, dt) => Math.random() < rate * dt;

// Quand on salue, chaque note jouée s'envole de sa lanterne.
function lift(night) {
  const hit = night.notes.filter((o) => o.state !== 'rate');
  return hit.map((o, i) => ({ ...night.keys[o.key], tint: tintOf(o.key, night.keys.length), at: 0.3 + (i / Math.max(1, hit.length)) * RISE, v: 5.5 + Math.random() * 3, sway: Math.random() * TAU, dx: spread(14), dz: spread(10), size: o.state === 'juste' ? 3.4 : 2.5 }));
}

export const veillee = {
  draw(w, night, g, dt) {
    const t = w.time;
    const { keys, tale } = night;
    const soon = SOON[night.concert.level];
    const next = night.notes.slice(tale.next).filter((o) => o.state === 'attend' && o.t - tale.t < soon);
    keys.forEach((k, i) => {
      const tint = tintOf(i, keys.length);
      const mesh = (g.parts[i] ??= w.add(new Mesh(modelOf(w, tint, false), w.objMat({ base: 1.5 }))));
      const glow = Math.max(k.lit, tale.act === 'salut' ? 0.55 : 0);
      mesh.geometry = modelOf(w, tint, glow > 0.05);
      // Les graves sont plus grosses. Une note jouée fait sauter sa lanterne.
      const size = (SIZE * (1.22 - (0.4 * i) / Math.max(1, keys.length - 1))) * (1 + 0.16 * k.lit * Math.abs(Math.sin(k.lit * 9)));
      const y = w.pose(mesh, { x: k.x, y: k.y, h: i + t * 0.1 }) + k.lit * k.lit * 1.1;
      mesh.position.y = y;
      mesh.scale.setScalar(size);
      w.glow.put(k.x, y + 2.6 * size, k.y, 5, FLAMES[tint], 0.35 + 0.6 * glow);
      if (glow > 0.05) {
        w.glow.put(k.x, y + 2.6 * size, k.y, 9 + 5 * k.lit, FLAMES[tint], 0.8 * glow);
        w.addSeaGlow(k.x, k.y, 9 + 6 * k.lit, 0.8 * glow, FLAMES[tint]);
      }
    });
    if (tale.act !== 'salut') {
      // Un anneau se referme sur chaque lanterne à venir : il la touche pile sur le temps.
      next.forEach((o, rank) => {
        const k = keys[o.key];
        const left = Math.max(0, (o.t - tale.t) / soon);
        const color = FLAMES[tintOf(o.key, keys.length)];
        const near = 1 - left;
        w.glow.put(k.x, 0.9, k.y, 3.6 + 9.5 * left, rank ? color : CREAM, 0.25 + 0.7 * near * near, 2);
        if (!rank) w.addSeaGlow(k.x, k.y, 8, 0.45 * near, color);
      });
      const f = wisp(night);
      const y = 7.4 + f.z;
      if (night.notes[tale.next]) {
        const color = FLAMES[tintOf(f.to.key, keys.length)];
        w.glow.put(f.x, y, f.y, 6.5 + Math.sin(t * 13) * 0.5, color, 0.95);
        w.glow.put(f.x, y, f.y, 3, CREAM, 1);
        w.star(f.x, y, f.y, 2 + Math.sin(t * 9) * 0.3, t * 1.7, 0.95);
        w.addSeaGlow(f.x, f.y, 7, 0.5, color);
        if (some(40, dt)) w.glow.add({ x: f.x + spread(0.6), y: y + spread(0.6), z: f.y + spread(0.6), vy: -1.2, size: 1.7, grow: -1.4, life: 0.75, color, alpha: 0.9 });
      }
    }
    // Le public : à chaque mesure, les fanaux s'allument un peu plus fort.
    g.pulse = Math.max(0, (g.pulse ?? 0) - dt * 2);
    if (g.pulse > 0) for (const s of night.ships) if (s.state === 'poste') w.glow.put(s.x, 4, s.y, 9, GOLD, 0.5 * g.pulse);
    if (!g.lift) return;
    g.since += dt;
    for (const o of g.lift) {
      const age = g.since - o.at;
      if (age <= 0) continue;
      const up = Math.min(1, age * 0.8);
      const y = 3 + up * age * o.v;
      const [x, z] = [o.x + o.dx * Math.min(1, age / 5) + Math.sin(age * 0.8 + o.sway) * 1.1, o.y + o.dz * Math.min(1, age / 5)];
      const flame = 0.88 + 0.12 * Math.sin(t * 9 + o.sway);
      w.glow.put(x, y, z, o.size * 0.95, FLAMES[o.tint], 0.95 * up * flame, 4);
      w.glow.put(x, y - o.size * 0.3, z, o.size * 0.9, CREAM, 0.85 * up * flame);
      w.glow.put(x, y, z, o.size * 2.6, FLAMES[o.tint], 0.5 * up * flame);
    }
    if (g.stars && g.since > 1.2 && g.since < 8.5 && some(0.5 + g.stars * 0.9, dt)) firework(w, undefined, [spread(110), 32 + Math.random() * 26, -20 - Math.random() * 40], 1.2 + g.stars * 0.25);
  },
  handle(w, g, e, night) {
    if (e.type === 'mesure') g.pulse = 1;
    else if (e.type === 'chante') {
      const color = FLAMES[tintOf(night.notes[e.i].key, night.keys.length)];
      if (e.how === 'rate') {
        for (let i = 0; i < 3; i++) w.soft.add({ x: e.x + spread(1.6), y: 5, z: e.y + spread(1.6), vy: 2.4, size: 1.2, grow: 1.1, life: 0.8, color: FOAM, alpha: 0.35 });
        return;
      }
      const good = e.how === 'juste';
      w.ring(e.x, e.y, color, 3.5, good ? 20 : 9, good ? 0.75 : 0.5);
      if (good) w.ring(e.x, e.y, CREAM, 3, 11, 0.5);
      for (let i = 0; i < (good ? 10 : 3); i++) w.spark(e.x, 4.5, e.y, i % 3 ? color : CREAM);
    } else if (e.type === 'reverence') Object.assign(g, { lift: lift(night), since: 0, stars: e.stars });
  },
};

