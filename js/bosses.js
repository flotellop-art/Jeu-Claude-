// Les maîtres des trois mers. Chacun se combat autrement ; `n` est la nuit en cours.
import { ISLAND_R, PORT, clamp, dist, steer, toward, wrap } from './space.js';

const go = (m, speed, dt) => {
  m.x += Math.cos(m.h) * speed * dt;
  m.y += Math.sin(m.h) * speed * dt;
};

// Ce qu'il vise : la lumière, ou à défaut le navire le plus proche.
function prize(n, m) {
  if (n.beam.held && n.beam.off <= 0) return n.beam;
  let target = null;
  for (const s of n.ships) if (n.prey(s) && (!target || dist(s, m) < dist(target, m))) target = s;
  return target ?? { x: 0, y: 0 };
}

// Sonné : la lumière l'entame une fois par étourdissement.
function burn(n, m, dt, need, damage = 1) {
  if (!m.lit || m.burned) return;
  m.burnt += dt * n.burn;
  if (m.burnt <= need) return;
  m.burned = true;
  hurt(n, m, damage);
}

function stun(n, m, damage, time = 4.6) {
  m.state = 'stun';
  m.t = time;
  m.burnt = 0;
  m.burned = false;
  if (damage) hurt(n, m, damage);
}

export function hurt(n, m, damage) {
  m.hp = Math.max(0, m.hp - damage);
  n.emit('blesse', { x: m.x, y: m.y, hp: m.hp });
  if (m.hp > 0) {
    if (m.hp <= m.maxHp / 2 && !m.rage) {
      m.rage = true;
      n.emit('rage', { x: m.x, y: m.y, kind: m.type });
    }
    return;
  }
  m.state = 'dead';
  m.t = 5;
  n.score += Math.round(2000 * n.scoreMul);
  n.kills++;
  n.queue = [];
  n.foeQueue = [];
  n.bombs = [];
  for (const f of n.foes) f.hp = 0;
  n.emit('victoire', { x: m.x, y: m.y, kind: m.type });
}

// Blessé, il appelle de l'aide.
function call(n, m, type, most) {
  if (m.rage && n.foes.filter((f) => f.type === type).length < most) n.spawnFoe(type);
}

// --- Le Léviathan : il charge la lumière et s'assomme contre les récifs --------------

const leviathan = {
  hp: 12, r: 3.2,
  spawn: (n) => ({ ...n.edgePoint(14), t: 5, orbit: n.rand.sign(), trail: [] }),
  step(n, m, dt) {
    if (m.state === 'swim') {
      const ring = Math.min(n.hw, n.hh) * 0.98;
      const a = Math.atan2(m.y, m.x) + 0.55 * m.orbit;
      m.h = steer(m.h, Math.atan2(Math.sin(a) * ring - m.y, Math.cos(a) * ring - m.x), 1.7 * dt);
      go(m, 10, dt);
      if (m.t <= 0 && Math.abs(m.x) < n.hw + 2 && Math.abs(m.y) < n.hh + 2) {
        m.state = 'aim';
        m.t = m.rage ? 1.15 : 1.5;
        n.emit('rugit', { x: m.x, y: m.y, kind: m.type });
      }
    } else if (m.state === 'aim') {
      const target = prize(n, m);
      if (m.t > 0.3) m.aim = { x: target.x, y: target.y };
      const want = toward(m, m.aim);
      m.h = steer(m.h, want, 4.2 * dt);
      go(m, 1.5, dt);
      if (m.t <= 0) {
        m.state = 'charge';
        m.t = 2.3;
        m.h = want;
        n.emit('charge', { x: m.x, y: m.y });
      }
    } else if (m.state === 'charge') {
      go(m, 36, dt);
      for (const s of n.ships) if (n.prey(s) && dist(s, m) < m.r + s.r * 0.7) n.sink(s, 'leviathan');
      const hit = n.reefs.find((r) => dist(r, m) < r.r + m.r * 0.8);
      if (hit) {
        n.breakReef(hit);
        this.stop(n, m, 2);
      } else if (Math.hypot(m.x, m.y) < ISLAND_R + 2) {
        n.emit('phare', { x: m.x, y: m.y });
        this.stop(n, m, 0);
      } else if (m.t <= 0 || Math.abs(m.x) > n.hw + 12 || Math.abs(m.y) > n.hh + 12) {
        this.swim(n, m);
      }
    } else if (m.state === 'stun') {
      burn(n, m, dt, 1.8);
      if (m.state === 'stun' && m.t <= 0) this.swim(n, m);
    } else if (m.state === 'dead') {
      go(m, 2, dt);
    }
    // La trace se mesure en distance : le corps garde sa longueur même quand il s'arrête.
    if (!m.trail.length || dist(m.trail[0], m) > 0.3) m.trail.unshift({ x: m.x, y: m.y });
    if (m.trail.length > 300) m.trail.length = 300;
    if (m.state !== 'dead' && n.reefs.length < 5) n.raiseReefs();
  },
  swim(n, m) {
    m.state = 'swim';
    m.t = m.rage ? n.rand.range(1.6, 2.8) : n.rand.range(3.2, 5);
    m.orbit = n.rand.sign();
    call(n, m, 'ombre', 2);
  },
  stop(n, m, damage) {
    stun(n, m, 0);
    // Il recule un peu pour ne pas rester dans la roche.
    m.x -= Math.cos(m.h) * 2;
    m.y -= Math.sin(m.h) * 2;
    if (damage) hurt(n, m, damage);
  },
  flash(n, m) {
    if (m.state === 'stun') return;
    m.state = 'swim';
    m.t = 4;
  },
};

// --- La Baleine blanche : elle suit la lumière sous l'eau et surgit dessous ------------

export const BREACH_R = 7;
const baleine = {
  hp: 14, r: 5,
  spawn: (n) => ({ ...n.edgePoint(10), t: 4.5, state: 'dive' }),
  step(n, m, dt) {
    if (m.state === 'dive') {
      const p = prize(n, m);
      // Elle ne peut pas surgir sous l'île ni dans le port.
      const goal = { x: p.x, y: p.y };
      const d0 = Math.hypot(goal.x, goal.y);
      const clear = ISLAND_R + 9;
      if (d0 < clear) [goal.x, goal.y] = d0 > 0.1 ? [(goal.x * clear) / d0, (goal.y * clear) / d0] : [0, -clear];
      if (dist(goal, PORT) < 14) goal.y = PORT.y + 14;
      goal.x = clamp(goal.x, -n.hw + 5, n.hw - 5);
      goal.y = clamp(goal.y, -n.hh + 5, n.hh - 5);
      const d = dist(m, goal);
      m.h = steer(m.h, toward(m, goal), 3.4 * dt);
      const v = Math.min(m.rage ? 19 : 15, 4 + d * 1.6);
      // Sous l'eau, elle contourne le socle du phare.
      go(m, v, dt);
      const dm = Math.hypot(m.x, m.y);
      if (dm < ISLAND_R + 4) [m.x, m.y] = [(m.x * (ISLAND_R + 4)) / dm, (m.y * (ISLAND_R + 4)) / dm];
      if (m.t <= 0 && (d < 3 || m.t < -5)) {
        m.state = 'rise';
        m.t = m.rage ? 1.15 : 1.45;
        n.emit('remonte', { x: m.x, y: m.y });
      }
    } else if (m.state === 'rise') {
      if (m.t <= 0) this.breach(n, m);
    } else if (m.state === 'float') {
      if (m.t <= 0) this.dive(n, m);
    } else if (m.state === 'stun') {
      burn(n, m, dt, 1.7);
      if (m.state === 'stun' && m.t <= 0) this.dive(n, m);
    }
  },
  breach(n, m) {
    n.emit('surgit', { x: m.x, y: m.y });
    for (const s of n.ships) {
      if (!n.prey(s)) continue;
      const d = dist(s, m);
      if (d < BREACH_R) n.strike(s, m, 'baleine');
      else if (d < BREACH_R + 7) s.h = steer(s.h, toward(m, s), 0.8);
    }
    const under = (o) => dist(o, m) < o.r + 4.6;
    const ice = n.ice.filter(under);
    const rock = n.reefs.find(under);
    for (const o of ice) n.breakIce(o);
    if (rock) n.breakReef(rock);
    if (ice.length || rock) return stun(n, m, 2, 4.8);
    m.state = 'float';
    m.t = m.rage ? 1.6 : 2.4;
    return null;
  },
  dive(n, m) {
    m.state = 'dive';
    m.t = m.rage ? n.rand.range(1.6, 2.4) : n.rand.range(2.8, 3.8);
    n.emit('plonge', { x: m.x, y: m.y, id: m.id });
    call(n, m, 'givre', 2);
  },
  flash(n, m) {
    if (m.state === 'stun') return;
    m.state = 'float';
    m.t = 3.4;
  },
};

// --- La Tortue-volcan : seul son cratère craint la lumière -----------------------------

const tortue = {
  hp: 10, r: 6,
  spawn: (n) => ({ ...n.edgePoint(12), t: 7, orbit: n.rand.sign() }),
  step(n, m, dt) {
    if (m.state === 'swim') {
      const ring = Math.max(ISLAND_R + 13, Math.min(n.hw, n.hh) * 0.78);
      const a = Math.atan2(m.y, m.x) + 0.42 * m.orbit;
      m.h = steer(m.h, Math.atan2(Math.sin(a) * ring - m.y, Math.cos(a) * ring - m.x), 0.9 * dt);
      go(m, m.rage ? 6 : 4.8, dt);
      if (m.t <= 0 && Math.abs(m.x) < n.hw + 1 && Math.abs(m.y) < n.hh + 1) {
        m.state = 'erupt';
        m.t = 5.2;
        m.burnt = 0;
        m.burned = false;
        m.shots = m.rage ? 5 : 3;
        m.next = 0.7;
        n.emit('gronde', { x: m.x, y: m.y });
      }
    } else if (m.state === 'erupt') {
      m.next -= dt;
      if (m.shots > 0 && m.next <= 0) {
        m.shots--;
        m.next = m.rage ? 0.62 : 0.95;
        this.shoot(n, m);
      }
      burn(n, m, dt, 1.9);
      if (m.state === 'erupt' && (m.burned || m.t <= 0)) this.swim(n, m);
    } else if (m.state === 'stun') {
      burn(n, m, dt, 1.7);
      if (m.state === 'stun' && m.t <= 0) this.swim(n, m);
    }
    if (m.state === 'dead') return;
    for (const s of n.ships) if (n.prey(s) && dist(s, m) < m.r + s.r * 0.5) n.strike(s, m, 'tortue');
    for (const r of n.reefs) if (dist(r, m) < r.r + m.r * 0.7) {
      n.breakReef(r);
      break;
    }
    // Un pirate qui s'écrase sur la carapace la fend.
    for (const f of n.foes) {
      if (f.type !== 'pirate' || f.dead || dist(f, m) > m.r + 1.4) continue;
      n.emit('epave', { x: f.x, y: f.y });
      n.kill(f, 'pirate', 200);
      stun(n, m, 2);
      break;
    }
  },
  // Une bombe vers un navire, ou au hasard autour de la lumière.
  shoot(n, m) {
    const list = n.ships.filter((s) => n.prey(s) && s.entered);
    const s = list.length && n.rand() < 0.75 ? n.rand.pick(list) : null;
    const at = s ? { x: s.x + Math.cos(s.h) * s.v * 1.6, y: s.y + Math.sin(s.h) * s.v * 1.6 } : { x: n.rand.range(-n.hw, n.hw), y: n.rand.range(-n.hh, n.hh) };
    n.dropBomb(at.x + n.rand.range(-3, 3), at.y + n.rand.range(-3, 3), m);
  },
  swim(n, m) {
    m.state = 'swim';
    m.t = m.rage ? n.rand.range(3, 4.5) : n.rand.range(5, 7);
    if (n.rand() < 0.4) m.orbit = -m.orbit;
    if (n.foes.filter((f) => f.type === 'pirate').length < (m.rage ? 2 : 1)) n.spawnFoe('pirate');
  },
  flash() {},
};

// --- Le Phare noir : il ne donne pas de lumière, il en prend -----------------------------
// Quatre brasiers l'entourent. Allumés tous ensemble, ils le fendent.

export const TOWER_Y = 12; // distance au bord haut
export const DARK_HALF = 0.14; // demi-ouverture du faisceau noir
// Sur un écran haut, ils se resserrent vers la tour : le faisceau noir ne doit pas les balayer tous d'un coup.
export function fireSpots(hw, hh) {
  const [high, low] = hh > hw * 1.2 ? [[0.72, -0.7], [0.78, -0.08]] : [[0.62, -0.42], [0.66, 0.5]];
  return [high, low].flatMap(([x, y]) => [-x, x].map((k) => ({ x: k * hw, y: y * hh, burn: 0, on: false })));
}

const tour = {
  hp: 16, r: 5,
  spawn: (n) => ({ x: 0, y: -n.hh + TOWER_Y, state: 'watch', t: 4, a: Math.PI / 2, goal: { x: 0, y: 0 }, blind: 4 }),
  // Le point est-il dans le faisceau noir ?
  shades: (m, o) => m.state === 'watch' && m.blind <= 0 && Math.abs(wrap(toward(m, o) - m.a)) < DARK_HALF,
  step(n, m, dt) {
    if (m.state === 'watch') {
      m.blind = Math.max(0, m.blind - dt);
      if (m.t <= 0) {
        // Il vise un brasier allumé, sinon la lumière du phare.
        const lit = n.fires.filter((f) => f.on);
        const near = (f) => Math.abs(wrap(toward(m, f) - m.a));
        m.goal = lit.length ? lit.sort((a, b) => near(a) - near(b))[0] : { x: n.beam.x, y: n.beam.y };
        m.t = m.rage ? 2.6 : 3.6;
      }
      m.a = steer(m.a, toward(m, m.goal), (m.rage ? 0.7 : 0.5) * dt);
      for (const f of n.fires) this.tend(n, m, f, dt);
      for (const s of n.ships) if (n.prey(s) && s.entered && this.shades(m, s)) s.dark = 1;
      if (n.fires.every((f) => f.on)) {
        stun(n, m, 3, 5.5);
        n.emit('fendu', { x: m.x, y: m.y });
      }
      return;
    }
    if (m.state !== 'stun') return;
    burn(n, m, dt, 1.6);
    if (m.state !== 'stun' || m.t > 0) return;
    m.state = 'watch';
    m.t = 1.5;
    m.blind = 1.5;
    for (const f of n.fires) [f.burn, f.on] = [0, false];
    n.emit('rugit', { x: m.x, y: m.y, kind: m.type });
    n.spawnFoe('pie');
    if (m.rage) n.spawnFoe('oubli');
  },
  tend(n, m, f, dt) {
    if (this.shades(m, f)) {
      f.burn -= dt * 1.1;
      if (f.on && f.burn <= 0) {
        f.on = false;
        n.emit('souffle', { x: f.x, y: f.y });
      }
    } else if (f.on) f.burn = Math.min(1, f.burn + dt);
    else if (n.inLight(f)) {
      f.burn += dt / 1.2;
      if (f.burn >= 1) {
        f.on = true;
        n.emit('brasier', { x: f.x, y: f.y });
      }
    } else f.burn -= dt * 0.12;
    f.burn = clamp(f.burn, 0, 1);
  },
  flash(n, m) {
    m.blind = 4;
  },
};

export const BOSSES = { leviathan, baleine, tortue, tour };
