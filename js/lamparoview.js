// L'image du « Lamparo » : les bancs, le filet et ses flotteurs, le phoque. Les règles sont dans lamparo.js.
import { Group, Mesh } from '../vendor/three.min.js';
import { DAZZLE, HIGH, RISE, SINK } from './lamparo.js';
import { PORT, TAU, clamp } from './space.js';
import { fishOf } from './fishbook.js';
import { CRUMBS } from './vivier.js';
import { Crowd } from './crowd.js';
import { corkModel, fishModel, sealModel } from './fishmodels.js';
import { waveAt } from './shaders.js';
import { arr, CREAM, DANGER, FOAM, GOLD } from './fx.js';

const ROOM = 64; // poissons d'une même espèce à l'image
const SIZE = { banc: 2, rare: 2.5, roi: 3.8, truc: 2.1 };
const CORKS = 18;
const LIFT = 8.5; // jusqu'où monte le filet
const FLY = 0.75; // secondes de vol, du filet au quai
const SEALS = { cap: '#6b7d8f', glace: '#e6eef2', feu: '#6a4450', ys: '#4f8a84', bout: '#7566c4', ciel: '#c3d0e8', sable: '#c49a62', miroir: '#a5b8ec', meca: '#b38a4a' };
const spread = (k) => (Math.random() - 0.5) * k;
const some = (rate, dt) => Math.random() < rate * dt;
const smooth = (k) => k * k * (3 - 2 * k);
const doll = new Group(); // sert à placer chaque copie
doll.rotation.order = 'YXZ';

// Les copies d'un même modèle, dessinées d'un seul geste. `swims` : elles ondulent.
function crowd(w, g, key, make, most, opts, swims) {
  g.crowds ??= new Map();
  let o = g.crowds.get(key);
  if (!o) {
    const mesh = new Crowd(make(), w.objMat(opts), most, swims ? { fish: 2 } : {});
    mesh.own = true;
    g.parts.push(w.add(mesh));
    g.crowds.set(key, (o = { mesh, n: 0, most }));
  }
  return o;
}
function stand(o, phase = 0, glow = 0) {
  if (o.n >= o.most) return;
  doll.updateMatrix();
  doll.matrix.toArray(o.mesh.instanceMatrix.array, o.n * 16);
  o.mesh.geometry.attributes.fish?.setXY(o.n, phase, glow);
  o.n++;
}
const schoolOf = (w, g, id) => {
  const { look } = fishOf(id);
  return crowd(w, g, id, () => fishModel(look), ROOM, { base: 1.7, defines: look.objet ? {} : { FISH: 1 } }, true);
};

const floor = (w, x, y) => waveAt(x, y, w.time) * 0.8 + (w.cloud.value ? 1.7 : w.sand.value ? 0.5 : 0.22);

function drawFish(w, night, g, dt) {
  const t = w.time;
  const shoals = new Map();
  for (const f of night.fish) {
    f.beat = (f.beat ?? f.place) + dt * (5 + f.v * 1.5); // plus il va vite, plus il frétille
    const jump = f.hop > 0 ? Math.sin((1 - f.hop / 0.55) * Math.PI) : 0;
    const { kind, look } = f.sp;
    doll.position.set(f.x, floor(w, f.x, f.y) + jump * 4.2, f.y);
    doll.rotation.set(look.objet ? Math.sin(t * 1.3 + f.place) * 0.25 : 0, look.objet ? t * 0.35 + f.place : -f.h, f.hop > 0 ? (f.hop / 0.55 - 0.5) * 1.3 : 0);
    doll.scale.setScalar(SIZE[kind] * (night.big ?? 1) * (0.8 + 0.4 * Math.min(1.3, f.cm / f.sp.cm - 0.35)));
    stand(schoolOf(w, g, f.sp.id), f.beat, f.hooked ? 0.2 + 0.08 * Math.sin(t * 6 + f.place * 3) : 0);
    if (f.hooked && some(0.5, dt)) w.glow.add({ x: f.x + spread(1), y: 1.2, z: f.y + spread(1), vy: 1, size: 0.8, grow: -0.8, life: 0.6, color: CREAM, alpha: 0.9, kind: 3 });
    if (kind === 'roi' && f.charm > 0 && f.charm < 1) w.glow.put(f.x, 0.8, f.y, 6 + 9 * (1 - f.charm), GOLD, 0.85, 2); // un roi se fait prier
    const s = shoals.get(f.shoal);
    if (s) {
      s.x += f.x;
      s.y += f.y;
      s.n++;
      s.hooked += f.hooked ? 1 : 0;
    } else shoals.set(f.shoal, { x: f.x, y: f.y, n: 1, hooked: f.hooked ? 1 : 0, sp: f.sp });
  }
  // Dans le noir, un banc se devine à une lueur sous l'eau.
  for (const s of shoals.values()) {
    g.hues ??= {};
    const hue = (g.hues[s.sp.id] ??= arr(s.sp.look.objet ? '#9fb0b8' : s.sp.look.lueur ? s.sp.look.a : s.sp.look.d));
    const big = s.sp.kind === 'roi';
    w.addSeaGlow(s.x / s.n, s.y / s.n, (big ? 11 : 5) + Math.sqrt(s.n) * 2.2, (s.sp.kind === 'truc' ? 0.16 : big ? 0.55 : 0.3) + 0.14 * Math.sin(t * 1.7 + s.n) + (0.2 * s.hooked) / s.n, hue);
    if (some(big ? 5 : 2.2, dt)) w.glow.add({ x: s.x / s.n + spread(5), y: 0.9, z: s.y / s.n + spread(5), size: 0.5, grow: 1.4, life: 0.7, color: hue, alpha: 0.8, kind: 3 });
  }
}

// Le filet : à plat sous la surface, puis en poche. `k` : de 0 (en bas) à 1 (hissé).
function risen({ act, t }) {
  if (act === 'monte') return 0.3 * smooth(clamp(t / RISE, 0, 1));
  if (act === 'haut') return 0.3 + 0.7 * smooth(clamp(t / 0.28, 0, 1)) + 0.04 * Math.sin(t * 16) * Math.max(0, 1 - t * 1.4);
  if (act === 'descend') return 1 - smooth(clamp(t / SINK, 0, 1));
  return 0;
}
function drawNet(w, night, g) {
  const net = night.carrelet;
  const t = w.time;
  const k = risen(net);
  const wide = net.r * (1 - 0.6 * k);
  const base = floor(w, net.x, net.y);
  const deep = 0.3 + 4.6 * k;
  const { inside } = night;
  const reds = crowd(w, g, 'flotteur-rouge', () => corkModel('#e2513f'), CORKS, { base: 1.6 });
  const whites = crowd(w, g, 'flotteur-jaune', () => corkModel('#f2b544'), CORKS, { base: 1.6 });
  const rim = [];
  for (let i = 0; i < CORKS; i++) {
    const a = (i / CORKS) * TAU + 0.08 * Math.sin(t * 0.4);
    const [x, y] = [net.x + Math.cos(a) * wide, net.y + Math.sin(a) * wide];
    const up = (1 - k) * floor(w, x, y) + k * (base + LIFT);
    rim.push([x, up, y]);
    doll.position.set(x, up, y);
    doll.rotation.set(0, a, 0);
    doll.scale.setScalar(1.05);
    stand(i % 2 ? reds : whites);
  }
  // Les mailles : du bord vers le fond, puis en rond.
  const thread = (p, q, alpha) => {
    const d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
    const [nx, nz] = [(-(q[2] - p[2]) / d) * 0.09, ((q[0] - p[0]) / d) * 0.09];
    w.ribbons.quad([p[0] - nx, p[1], p[2] - nz], [p[0] + nx, p[1], p[2] + nz], [q[0] + nx, q[1], q[2] + nz], [q[0] - nx, q[1], q[2] - nz], CREAM, alpha, alpha);
  };
  const alpha = 0.2 + 0.4 * k + 0.12 * Math.min(1, inside / 8);
  const knot = ([x, y, z], s) => [net.x + (x - net.x) * (1 - s), y - deep * (1 - (1 - s) ** 2), net.y + (z - net.y) * (1 - s)];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % CORKS];
    for (let s = 0; s < 4; s++) thread(knot(p, s / 4), knot(p, (s + 1) / 4), alpha);
    for (const s of [0, 0.25, 0.5, 0.75]) thread(knot(p, s), knot(q, s), s ? alpha : alpha + 0.25);
  });
  // Les cordes, jusqu'aux deux barques
  for (const s of night.ships) {
    const near = rim.reduce((a, p) => (Math.hypot(p[0] - s.x, p[2] - s.y) < Math.hypot(a[0] - s.x, a[2] - s.y) ? p : a));
    thread([s.x, base + 2.6, s.y], near, 0.6);
    w.glow.put(s.x, base + 3.4, s.y, 5, GOLD, 0.35);
  }
  // Prêt à hisser : l'anneau respire, d'autant plus fort qu'il est plein.
  if (net.act === 'bas') w.addSeaGlow(net.x, net.y, net.r + 3, 0.12 + 0.05 * Math.min(8, inside) * (0.8 + 0.2 * Math.sin(t * 5)), GOLD);
}

// La prise : elle saute dans la poche, puis chaque poisson file au quai.
function drawBag(w, night, g, dt) {
  if (!g.bag) return;
  g.bag.t += dt;
  const { t, list, x, y } = g.bag;
  const net = night.carrelet;
  const k = risen(net);
  list.forEach((f, i) => {
    const go = clamp((t - HIGH * 0.42 - i * Math.min(0.03, 0.5 / list.length)) / FLY, 0, 1);
    if (go >= 1) {
      if (!f.home) {
        f.home = true;
        w.spark(PORT.x + spread(4), 2.5, PORT.y + spread(2), i % 2 ? GOLD : CREAM);
      }
      return;
    }
    const pack = Math.min(1, t * 5);
    const [px, pz] = [x + f.x * (1 - 0.72 * pack), y + f.y * (1 - 0.72 * pack)];
    const py = floor(w, x, y) + k * (LIFT - 3.2) + Math.abs(Math.sin(t * 13 + i * 1.7)) * 1.1 * pack;
    doll.position.set(px + (PORT.x - px) * go, py + Math.sin(go * Math.PI) * 9, pz + (PORT.y - pz) * go);
    doll.rotation.set(Math.sin(t * 17 + i) * 0.7, f.place + t * 6 * go, Math.sin(t * 15 + i * 2) * 0.6);
    doll.scale.setScalar(SIZE[fishOf(f.id).kind] * (1 - 0.45 * go));
    stand(schoolOf(w, g, f.id), t * 30 + i, 0.25);
  });
  if (t > HIGH + FLY + 0.8) g.bag = null;
}

function drawSeals(w, night, g, dt) {
  const t = w.time;
  g.seals ??= new Map();
  for (const s of night.seals) {
    let mesh = g.seals.get(s.id);
    if (!mesh) {
      mesh = w.add(new Mesh(w.model(`phoque-${night.plan.sea}`, () => sealModel(SEALS[night.plan.sea])), w.objMat({ base: 1.7 })));
      g.parts.push(mesh);
      g.seals.set(s.id, mesh);
    }
    const y = w.pose(mesh, { x: s.x, y: s.y, h: s.h });
    const wag = Math.sin(t * (4 + s.v * 0.7) + s.id);
    mesh.position.y = y + 0.35 + (w.cloud.value ? 1.6 : w.sand.value ? 0.6 : 0) + (s.state === 'chasse' ? 0.12 * wag : 0.5 * Math.abs(wag)) + s.chew * 0.8;
    mesh.rotation.z += 0.09 * wag;
    mesh.rotation.y += 0.1 * Math.sin(t * 9) * (s.lit ? 1 : 0);
    mesh.scale.setScalar(1.75 + 0.07 * s.ate); // il grossit à chaque bouchée
    mesh.material.uniforms.uHurt.value = s.lit ? 0.18 + 0.12 * Math.sin(t * 20) : 0;
    if (s.state === 'chasse') {
      w.addSeaGlow(s.x, s.y, 9, 0.5 + 0.2 * Math.sin(t * 6), DANGER);
      if (s.heat > 0) w.glow.put(s.x, 0.9, s.y, 6 + 8 * (1 - s.heat / DAZZLE), CREAM, 0.5, 2);
    }
    if (some(s.v * 1.6, dt)) w.bubble(s.x - Math.cos(s.h) * 2.5, s.y - Math.sin(s.h) * 2.5);
  }
  for (const [id, mesh] of g.seals) if (!night.seals.some((s) => s.id === id)) mesh.visible = false;
}

// Les miettes du vivier : une poignée qui flotte, et qu'on se dispute.
function drawCrumbs(w, night, g, dt) {
  for (const c of night.crumbs) {
    const k = clamp(c.left / CRUMBS, 0, 1);
    const fall = clamp((night.time - c.at) / 0.35, 0, 1);
    for (let i = 0; i < 16; i++) {
      if (i / 16 > k) break;
      const a = i * 2.4 + 0.3 * Math.sin(w.time * 0.9 + i);
      const r = (0.8 + Math.sqrt(i) * 1.15) * fall;
      const [x, y] = [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r];
      w.glow.put(x, floor(w, x, y) + 0.6 + (1 - fall) * 7, y, 1.5 + 0.3 * Math.sin(w.time * 5 + i), i % 3 ? CREAM : GOLD, 0.95);
    }
    if (some(7 * k, dt)) w.bubble(c.x + spread(8), c.y + spread(8));
    w.addSeaGlow(c.x, c.y, 8, 0.35 * k, GOLD);
  }
}

const tidy = (g) => {
  for (const o of g.crowds?.values() ?? []) o.n = 0;
};
const show = (g) => {
  for (const { mesh, n } of g.crowds.values()) mesh.show(n);
};

export const vivier = {
  draw(w, night, g, dt) {
    tidy(g);
    drawFish(w, night, g, dt);
    drawCrumbs(w, night, g, dt);
    show(g);
  },
  handle(w, g, e) {
    if (e.type === 'miettes') {
      w.splash(e.x, e.y, 9, 4);
      w.ring(e.x, e.y, CREAM, 2, 12, 0.7);
    } else if (e.type === 'miam') w.splash(e.x + spread(8), e.y + spread(8), 2, 3);
    else if (e.type === 'cabriole') w.splash(e.x, e.y, 3, 4);
  },
};

export const lamparo = {
  draw(w, night, g, dt) {
    tidy(g);
    drawFish(w, night, g, dt);
    drawBag(w, night, g, dt);
    drawNet(w, night, g);
    drawSeals(w, night, g, dt);
    show(g);
  },
  handle(w, g, e) {
    if (e.type === 'filet') {
      g.bag = e.count ? { t: 0, x: e.x, y: e.y, list: e.list.map((f) => ({ ...f })) } : null;
      w.splash(e.x, e.y, 14 + Math.min(30, e.count * 2), 9 + Math.min(5, e.count * 0.3));
      if (e.count > 4) w.ring(e.x, e.y, GOLD, 4, 16 + e.count, 0.8);
      if (e.count > 9) w.ring(e.x, e.y, CREAM, 3, 12, 0.9);
      if (e.count > 14) w.shake = Math.max(w.shake, 0.22);
    } else if (e.type === 'plouf') {
      w.splash(e.x, e.y, 16, 6);
      w.ring(e.x, e.y, FOAM, 8, 6, 0.6);
    } else if (e.type === 'cabriole') w.splash(e.x, e.y, 3, 4);
    else if (e.type === 'gloup') {
      w.splash(e.x, e.y, 8, 6);
      w.ring(e.x, e.y, DANGER, 1.5, 7, 0.5);
    } else if (e.type === 'ouste') {
      w.splash(e.x, e.y, 14, 8);
      w.ring(e.x, e.y, CREAM, 2, 12, 0.6);
    }
  },
};
