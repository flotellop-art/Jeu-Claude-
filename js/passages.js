// « À la barre », mer par mer : ce que chaque traversée sème sur la route. `lay` prépare le chenal, `step` le fait vivre et
// renvoie ce qui vient de toucher la coque, `SCENES` arrive en chemin. La Bernique, la lumière et les chocs sont dans helm.js.
import { TAU, clamp, dist, steer, toward, wrap } from './space.js';
import { WIDE, along, layReefs } from './channel.js';
import { addMire } from './dunes.js';
import { addVent, VENT_R } from './sky.js';
import { CRACK_R, WARN as CRACK_WARN, flip } from './mirror.js';

const PACE = 10; // vitesse d'un bateau qui suit la lumière : ce qui tombe sur la route vise où il sera
const free = (o, pad) => ({ x: o.x, y: o.y, r: o.r + pad });

// --- En chemin ---------------------------------------------------------------------

const shade = (n, type, x, y, more) => n.spawnFoe(type, { x, y, h: 0, hp: 1.1, r: 2.6, hunts: false, song: 0, ...more });

export const SCENES = {
  // Une bête rôde à l'écart : la lumière part la chasser, et l'on reste dans le noir.
  chasse(n, { prey: type } = {}) {
    const { helm } = n;
    const p = along(helm.path, helm.s + 34);
    const side = p.x > 0 ? -1 : 1;
    // Autour de l'île, elle vient toujours du large.
    const spot = (k, down) => {
      if (!helm.lap) return [clamp(p.x + k * side * 34, -WIDE + 4, WIDE - 4), p.y + down];
      const out = Math.sign(p.x * -Math.sin(p.h) + p.y * Math.cos(p.h)) || 1;
      const q = along(helm.path, helm.s + 34 - down, out * (k > 0 ? 34 : 24));
      return [q.x, q.y];
    };
    const prey = shade(n, type ?? helm.spec.prey ?? 'ombre', ...spot(1, 8));
    if (!helm.pair) {
      Object.assign(helm.light, { mode: 'chasse', t: 6.5, prey });
      return void n.emit('sentinelle', { x: prey.x, y: prey.y });
    }
    // À quatre mains, la lumière ne part pas toute seule : la bête vient, et une autre avec elle.
    prey.hunts = true;
    shade(n, prey.type, ...spot(-1, -6), { hunts: true });
  },
  // Deux ombres remontent le sillage : la lumière est le seul abri.
  meute(n) {
    const { ship } = n.helm;
    const back = ship.h + Math.PI;
    for (const a of [-0.7, 0.7]) shade(n, 'ombre', ship.x + Math.cos(back + a) * 30, ship.y + Math.sin(back + a) * 30, { hunts: true });
  },
  // Trois glaçons traversent la route : on passe derrière, ou on laisse la lumière les fondre.
  glacons(n) {
    const { helm } = n;
    let side = helm.rand.sign();
    for (const d of [38, 54, 70]) {
      const v = helm.rand.range(1.9, 2.5);
      const p = along(helm.path, helm.s + d, side * (v * (d / PACE) + helm.rand.range(-1, 3)));
      const o = n.addIce(p, helm.rand.range(3, 3.8), 0);
      [o.vx, o.vy] = [Math.sin(p.h) * side * v, -Math.cos(p.h) * side * v];
      side *= -1;
    }
  },
  // Des narvals annoncent leur couloir, puis le traversent d'une traite.
  ruee(n) {
    const { helm } = n;
    const goal = along(helm.path, helm.s + 34);
    const side = goal.x > 0 ? -1 : 1;
    const out = Math.sign(goal.x * -Math.sin(goal.h) + goal.y * Math.cos(goal.h)) || 1;
    const from = helm.lap ? along(helm.path, helm.s + 38, out * 52) : { x: clamp(goal.x + side * 52, -WIDE - 4, WIDE + 4), y: goal.y - 6 };
    n.spawnFoe('narval', { x: from.x, y: from.y, h: toward(from, goal), hp: 1, state: 'mark', t: 2.7, hit: [] });
  },
  // Le volcan gronde : neuf secondes de bombes, là où l'on va passer.
  pluie: (n) => Object.assign(n.helm, { rain: 9, drop: 0 }),
  // Les étoiles tombent devant l'étrave, puis la lampe s'éteint : elles seules montrent la route.
  panne(n) {
    const { helm } = n;
    for (let i = 0; i < 7; i++) helm.fall.push({ t: 0.25 * i, s: helm.s + 30 + i * 13, off: (i % 2 ? 1 : -1) * helm.rand.range(0.5, 2.6) });
    helm.dark = 11.5;
    n.emit('panne', {});
  },
  // Un vent de travers, d'un bord ou de l'autre.
  rafale(n) {
    const { helm } = n;
    const p = along(helm.path, helm.s + 20);
    helm.wind = { side: p.x > 0 ? -1 : 1, t: 5.5 };
    n.drift = helm.wind.side > 0 ? 0 : Math.PI;
    n.emit('rafale', { x: helm.ship.x, y: helm.ship.y, a: n.drift });
  },
  // Une trombe de sable va et vient en travers de la route.
  trombe(n) {
    const { helm } = n;
    const p = along(helm.path, helm.s + 46);
    n.spawnFoe('djinn', { x: p.x, y: p.y, h: 0, hp: 2, r: 2.6, turn: 1, home: { ...p }, swing: helm.rand.range(0, TAU), roams: true });
  },
  // Le verre se fend en travers du chenal où l'on est. L'autre chenal, le reflet, reste ouvert.
  fente(n, { where } = {}) {
    const { helm } = n;
    const twin = helm.twin && helm.ship.x < 0;
    const p = { ...along(helm.path, helm.s + 42), ...where };
    const pts = [];
    for (let k = -5; k <= 5; k++) pts.push({ x: p.x - Math.sin(p.h) * k * 2.2 + helm.rand.range(-0.5, 0.5), y: p.y + Math.cos(p.h) * k * 2.2 + helm.rand.range(-0.8, 0.8) });
    const at = twin ? pts.map(flip) : pts;
    n.cracks.push({ id: n.nextId++, pts: at, age: CRACK_WARN - 2.6, born: n.time, heal: 0, lit: false, open: false, gold: 0, own: true });
    n.emit('fele', { x: at[5].x, y: at[5].y, id: n.nextId });
  },
};

// Ce qui rôde : une ombre, ou la bête de cette mer. Elle nage vers le bateau, ou fuit devant la lampe, qui la brûle.
function stepShade(n, f, dt) {
  const { ship, light, act } = n.helm;
  f.age += dt;
  f.lit = n.inLight(f, f.r * 0.5);
  const chased = light.prey === f;
  if (f.lit) f.hp -= dt * (chased ? 0.42 : 0.9);
  if (f.hp <= 0 || f.age > 26) {
    f.dead = true;
    if (f.hp <= 0) n.emit('brule', { x: f.x, y: f.y, kind: f.type, points: 0, id: f.id });
    return null;
  }
  if (!chased && !f.hunts) f.hunts = true; // rappelée par la corne, la lampe l'a laissée filer
  const want = f.lit ? Math.atan2(f.y - light.y, f.x - light.x) : f.hunts ? toward(f, ship) : n.time * 0.7 + f.id;
  f.h = steer(f.h, want, (f.lit ? 3.4 : 2.1) * dt);
  const v = f.lit ? 7.5 : f.hunts ? 9.2 : 4;
  f.x += Math.cos(f.h) * v * dt;
  f.y += Math.sin(f.h) * v * dt;
  if (act !== 'mer' || f.lit || dist(f, ship) >= f.r + ship.r) return null;
  // Elle a mordu : elle s'éloigne, et ne revient pas.
  f.h = toward(ship, f);
  f.hunts = false;
  f.age = Math.max(f.age, 20);
  return f.type;
}

// Les narvals : leur couloir s'affiche, puis ils filent tout droit.
function stepRush(n, f, dt) {
  const { ship } = n.helm;
  f.t -= dt;
  if (f.state === 'mark') {
    if (f.t > 0) return null;
    f.state = 'rush';
    n.emit('ruee', { x: f.x, y: f.y, id: f.id });
  }
  f.x += Math.cos(f.h) * 34 * dt;
  f.y += Math.sin(f.h) * 34 * dt;
  if (n.helm.lap ? f.t < -4 : Math.abs(f.x) > WIDE + 16) f.dead = true;
  return dist(f, ship) < 3.2 + ship.r * 0.6 ? 'narval' : null;
}

// Une trombe se balance autour de sa place, d'un bord à l'autre du chenal.
function stepWhirl(n, f, dt) {
  const { ship } = n.helm;
  f.age += dt;
  f.swing += dt * 1.15;
  const { home } = f;
  const off = Math.sin(f.swing) * 9.5;
  const [x, y] = [home.x - Math.sin(home.h) * off, home.y + Math.cos(home.h) * off];
  f.h = Math.atan2(y - f.y, x - f.x);
  [f.x, f.y] = [x, y];
  f.lit = n.inLight(f, 1);
  if (n.helm.lap ? f.age > 24 : home.y > ship.y + 60) f.dead = true;
  return dist(f, ship) < f.r + ship.r * 0.7 ? 'djinn' : null;
}
const FOE_STEPS = { narval: stepRush, djinn: (n, f, dt) => (f.roams ? stepWhirl : stepShade)(n, f, dt) };
export const stepFoe = (n, f, dt) => (FOE_STEPS[f.type] ?? stepShade)(n, f, dt);

// --- Les neuf routes ------------------------------------------------------------------

// Des lieux le long du chenal, à intervalles réguliers : [part du chemin, à quelle distance de la route].
// Une route plus courte en garde moins, pour laisser la même place entre eux.
function spots(path, list) {
  const kept = list.slice(0, Math.ceil(list.length * Math.min(1, path.length / 600)));
  const stretch = list.at(-1)[0] / kept.at(-1)[0];
  return kept.map(([k, off]) => along(path, path.length * k * stretch, off));
}

// Une rafale pousse de travers, le temps de le sentir dans la barre.
export function gale(n, dt) {
  const { act, kit, ship, wind } = n.helm;
  wind.t = Math.max(0, wind.t - dt);
  const push = kit.push * wind.side * 5.2 * Math.min(1, wind.t, (5.5 - wind.t) * 1.5);
  n.current = { x: push, y: 0 };
  if (act === 'mer') ship.x += push * dt;
}

export const PASSAGES = {
  cap: { lay: (n, { path, buoys }, rand) => layReefs(n, [path], buoys, rand) },

  // La banquise : les icebergs dérivent en travers, et la lumière qui marche devant les fait fondre.
  glace: {
    lay: (n, { path, buoys }, rand) => layReefs(n, [path], buoys, rand, { walls: 0.8, more: 110 }),
    rocks: (n) => n.ice,
    step(n, dt) {
      const { ship } = n.helm;
      for (const o of n.ice) {
        o.lit = n.inLight(o, o.r);
        if (o.lit) o.r -= 1.15 * dt;
        o.seen = o.lit ? 1 : Math.max(0.35, o.seen - dt * 0.2);
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        for (const r of n.reefs) if (Math.abs(r.y - o.y) < 14) n.deflect(o, r, 0.4);
        if (o.r < 1.35) n.breakIce(o, 'fonte');
        else if (n.helm.lap ? Math.hypot(o.x, o.y) > n.helm.wide * 1.6 : Math.abs(o.x) > WIDE + 6 || o.y > ship.y + 50) o.gone = true;
      }
      n.ice = n.ice.filter((o) => !o.gone);
    },
  },

  // Les bombes de lave visent la route : leur cercle se voit avant qu'elles tombent.
  feu: {
    lay: (n, { path, buoys }, rand) => layReefs(n, [path], buoys, rand, { more: 130 }),
    step(n, dt) {
      const { helm } = n;
      if (helm.rain > 0) {
        helm.rain -= dt;
        helm.drop -= dt;
        if (helm.drop <= 0 && helm.act === 'mer') {
          helm.drop = 0.62;
          const p = along(helm.path, helm.s + helm.rand.range(18, 44), helm.rand.range(-6.5, 6.5));
          n.dropBomb(p.x, p.y);
        }
      }
      return burst(n, dt, 'lave');
    },
  },

  // Les tourbillons tirent vers leur trou, mais leur bord lance : qui l'effleure repart plus vite.
  ys: {
    lay(n, { path, buoys }, rand) {
      n.pools = spots(path, [[0.2, 8], [0.36, -7.5], [0.5, 8.5], [0.63, -8], [0.8, 7.5]]).map((p) => ({ id: n.nextId++, x: p.x, y: p.y, r: 11, spin: rand.sign() }));
      layReefs(n, [path], buoys, rand, { free: n.pools.map((p) => free(p, 0)), more: 120 });
      for (const r of n.reefs) Object.assign(r, { roof: rand() < 0.6, under: false });
    },
    step(n, dt) {
      const { helm } = n;
      const { ship } = helm;
      n.swirl(ship, dt, 1.35 * helm.kit.push);
      for (const p of n.pools) {
        const d = dist(p, ship);
        if (d < 2.4) {
          // Il recrache ce qu'il avale, dans le sens de la route.
          const h = along(helm.path, helm.s).h;
          Object.assign(ship, { x: p.x + Math.cos(h) * 6, y: p.y + Math.sin(h) * 6, h });
          return 'tourbillon';
        }
        if (d < p.r && d > 4.5) helm.gust = Math.max(helm.gust, 0.5);
      }
      return null;
    },
  },

  // La lampe s'éteint. Les étoiles tombées flottent sur la route, et chacune donne de l'élan.
  bout: {
    lay: (n, { path, buoys }, rand) => layReefs(n, [path], buoys, rand, { more: 130 }),
    step(n, dt) {
      const { helm } = n;
      const { ship } = helm;
      for (const f of helm.fall) {
        f.t -= dt;
        if (f.t > 0) continue;
        const p = along(helm.path, f.s, f.off);
        n.dropBomb(p.x, p.y);
      }
      helm.fall = helm.fall.filter((f) => f.t > 0);
      helm.dark = Math.max(0, helm.dark - dt);
      n.out += ((helm.dark > 0 && helm.dark < 9 ? 1 : 0) - n.out) * Math.min(1, dt * 3);
      const cause = burst(n, dt, 'etoile', (b) => n.stars.push({ id: b.id, x: b.x, y: b.y, t: 14, held: 0 }));
      for (const o of n.stars) {
        o.t -= dt;
        if (helm.act !== 'mer' || dist(o, ship) > 4.6) continue;
        o.t = 0;
        helm.gust = Math.max(helm.gust, 1.1);
        n.flash = Math.min(n.mods.flashMax, n.flash + 0.2);
        n.emit('etoile', { x: o.x, y: o.y, points: 0 });
      }
      n.stars = n.stars.filter((o) => o.t > 0);
      return cause;
    },
  },

  // Là-haut, le vent pousse de travers, et les colonnes d'air chaud donnent de l'élan.
  ciel: {
    lay(n, { path, buoys }, rand) {
      for (const p of spots(path, [[0.13, 3], [0.33, -3], [0.47, 4], [0.66, -4], [0.86, 0]])) addVent(n, p);
      layReefs(n, [path], buoys, rand, { free: n.vents.map((v) => ({ ...v, r: VENT_R })), more: 130 });
    },
    step(n, dt) {
      const { helm } = n;
      const { ship } = helm;
      gale(n, dt);
      if (helm.act !== 'mer') return;
      ship.alt = (ship.alt ?? 0.5) + ((helm.gust > 0 ? 1 : 0.55) - (ship.alt ?? 0.5)) * Math.min(1, dt * 2);
      for (const v of n.vents) {
        if (dist(v, ship) >= VENT_R) continue;
        if (helm.gust < 0.6) n.emit('colonne', { x: v.x, y: v.y, id: v.id });
        helm.gust = 1.7;
      }
    },
  },

  // Les sables mouvants freinent ; qui s'y attarde y laisse une lanterne.
  sable: {
    lay(n, { path, buoys }, rand) {
      for (const p of spots(path, [[0.15, -5], [0.27, 6], [0.43, -6], [0.56, 5], [0.7, -5.5], [0.84, 6]])) addMire(n, p, 6.2);
      layReefs(n, [path], buoys, rand, { free: n.mires.map((m) => free(m, 0)), more: 120 });
    },
    step(n, dt) {
      const { ship } = n.helm;
      const was = ship.stuck;
      ship.stuck = n.mires.some((m) => dist(m, ship) < m.r * 0.92);
      ship.mire = Math.max(0, (ship.mire ?? 0) + (ship.stuck ? dt * n.helm.kit.push : -dt * 1.5));
      if (ship.stuck && !was) n.emit('enlise', { x: ship.x, y: ship.y, id: ship.id });
      if (ship.mire < 3.2) return null;
      ship.mire = 0;
      return 'sables';
    },
  },

  // Deux lumières, deux chenaux : la vraie et son reflet. Les bouées passent de l'un à l'autre, les fêlures ferment l'un des deux.
  miroir: {
    lay(n, { path, buoys }, rand) {
      const twin = { ...path, pts: path.pts.map((p) => ({ ...p, x: -p.x })) };
      buoys.forEach((b, i) => {
        if (i % 4 > 1) b.x = -b.x;
      });
      layReefs(n, [path, twin], buoys, rand, { walls: 0.62, more: 110 });
      n.helm.twin = twin;
    },
    step(n, dt) {
      const { helm } = n;
      for (const c of n.cracks) {
        c.age += dt;
        if (!c.open && c.age >= CRACK_WARN && c.age < CRACK_WARN + 6) {
          c.open = true;
          const mid = c.pts[Math.floor(c.pts.length / 2)];
          n.emit('fend', { x: mid.x, y: mid.y, id: c.id });
        }
        if (c.age > CRACK_WARN + 8) c.gone = true;
      }
      n.cracks = n.cracks.filter((c) => !c.gone);
      const { ship } = helm;
      return n.cracks.some((c) => c.open && c.pts.some((p) => dist(p, ship) < CRACK_R + 1.2)) ? 'fente' : null;
    },
  },

  // De grandes roues dentées barrent la route : on passe entre deux pignons.
  meca: {
    lay(n, { path, buoys }, rand) {
      const wheels = spots(path, [[0.16, 6], [0.31, -7], [0.46, 5], [0.6, -6], [0.73, 7], [0.87, -5]]);
      n.wheels = wheels.map((p, i) => ({ i, x: p.x, y: p.y, reach: 11.5, a: 0, speed: (i % 2 ? -1 : 1) * (0.5 + i * 0.025), hold: 0, lit: false }));
      layReefs(n, [path], buoys, rand, { free: n.wheels.map((q) => ({ x: q.x, y: q.y, r: q.reach + 3.4 })), more: 110 });
      for (const r of n.reefs) Object.assign(r, { spin: rand.range(0, TAU), wheel: undefined });
      for (const q of n.wheels) for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU + rand.range(-0.2, 0.2);
        const r = n.addReef(q.x + Math.cos(a) * q.reach, q.y + Math.sin(a) * q.reach, 2.9);
        Object.assign(r, { spin: 0, wheel: q.i, turn: a });
      }
      n.reefs.sort((a, b) => a.y - b.y);
    },
    step(n, dt) {
      for (const q of n.wheels) q.a += q.speed * dt;
      for (const r of n.reefs) {
        const q = n.wheels[r.wheel];
        if (!q) continue;
        const a = r.turn + q.a;
        [r.x, r.y] = [q.x + Math.cos(a) * q.reach, q.y + Math.sin(a) * q.reach];
        r.spin = wrap(r.spin + (q.speed * q.reach * dt) / r.r);
      }
    },
  },
};

// Ce qui tombe du ciel : un cercle, puis le choc.
function burst(n, dt, cause, after) {
  const { ship } = n.helm;
  let hit = null;
  for (const b of n.bombs) {
    b.t -= dt;
    if (b.t > 0) continue;
    n.emit('impact', { x: b.x, y: b.y });
    if (dist(b, ship) < b.r + ship.r * 0.4) hit = cause;
    after?.(b);
  }
  n.bombs = n.bombs.filter((b) => b.t > 0);
  return hit;
}
