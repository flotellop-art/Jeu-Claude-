// Les maîtres des mers. Chacun se combat autrement ; `n` est la nuit en cours.
import { ISLAND_R, PORT, clamp, dist, steer, toward, wrap } from './space.js';
import { crack, flip, flipped } from './mirror.js';
import { windDown } from './gears.js';

const go = (m, speed, dt) => {
  m.x += Math.cos(m.h) * speed * dt;
  m.y += Math.sin(m.h) * speed * dt;
};

// Ce qu'il vise : la lumière, ou à défaut le navire le plus proche.
function prize(n, m) {
  const b = n.nearBeam(m);
  if (b.held) return b;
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
// Un brasier soufflé garde des braises : il reprend plus vite et tient plus longtemps, si bien que le combat finit toujours par tourner.
const EMBER = 0.3; // à chaque fois qu'on le souffle, jusqu'à 1
// Sur un écran haut, ils se resserrent vers la tour : le faisceau noir ne doit pas les balayer tous d'un coup.
export function fireSpots(hw, hh, ember = 0) {
  const [high, low] = hh > hw * 1.2 ? [[0.72, -0.7], [0.78, -0.08]] : [[0.62, -0.42], [0.66, 0.5]];
  return [high, low].flatMap(([x, y]) => [-x, x].map((k) => ({ x: k * hw, y: y * hh, burn: 0, on: false, ember })));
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
        m.goal = lit.length ? lit.sort((a, b) => near(a) - near(b))[0] : { ...n.nearBeam(m) };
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
      f.burn -= (dt * 1.1) / (1 + 2 * f.ember);
      if (f.on && f.burn <= 0) {
        f.on = false;
        f.ember = Math.min(1, f.ember + EMBER);
        n.emit('souffle', { x: f.x, y: f.y });
      }
    } else if (f.on) f.burn = Math.min(1, f.burn + dt);
    else if (n.inLight(f)) {
      f.burn += (dt / 1.2) * (1 + f.ember);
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

// --- L'Ermite d'Ys : un crabe qui porte la cathédrale -----------------------------------
// Éclairé, il se rentre et plus rien ne l'atteint. Il faut le surprendre, la pince en l'air.

export const SLAM_R = 6.5;
const REACH = 27; // portée de sa pince
const SURPRISE = 0.12; // secondes de lumière qui suffisent à le surprendre
const ermitage = {
  hp: 16, r: 6,
  spawn: (n) => ({ ...n.edgePoint(9), t: 6, state: 'marche', orbit: n.rand.sign(), caught: 0, deep: false }),
  step(n, m, dt) {
    if (m.state === 'dead') return;
    // À mer haute, seul le clocher dépasse : il marche au fond, hors d'atteinte.
    const deep = n.tide?.level > 0.6 && m.state !== 'stun';
    if (deep !== m.deep) {
      m.deep = deep;
      if (deep) [m.state, m.t] = ['marche', 1.2];
      n.emit(deep ? 'immerge' : 'emerge', { x: m.x, y: m.y });
    }
    if (m.state === 'marche') {
      this.walk(n, m, dt);
      if (m.deep) m.t = Math.max(m.t, 0.9);
      else if (m.lit) this.hide(n, m, 1.1);
      else if (m.t <= 0 && Math.abs(m.x) < n.hw - 2 && Math.abs(m.y) < n.hh - 2) this.raise(n, m);
    } else if (m.state === 'coquille') {
      if (m.lit) m.t = Math.max(m.t, 0.7);
      if (m.t <= 0) [m.state, m.t] = ['marche', m.rage ? 0.7 : 1.3];
    } else if (m.state === 'leve') {
      if (m.prey && m.t > 0.4) this.track(n, m);
      m.h = steer(m.h, toward(m, m.aim), 2.4 * dt);
      m.caught = m.lit ? m.caught + dt : 0;
      if (m.caught > SURPRISE) this.surprise(n, m);
      else if (m.t <= 0) this.slam(n, m);
    } else if (m.state === 'stun') {
      burn(n, m, dt, 1.5);
      if (m.state === 'stun' && m.t <= 0) {
        [m.state, m.t] = ['marche', m.rage ? n.rand.range(1.2, 2) : n.rand.range(2, 3.2)];
        call(n, m, 'ermite', 2);
      }
    }
    for (const s of n.ships) if (n.prey(s) && dist(s, m) < m.r * 0.8 + s.r * 0.5) n.strike(s, m, 'ermitage');
    for (const r of n.reefs) if (!r.under && dist(r, m) < r.r + m.r * 0.6) {
      n.breakReef(r);
      break;
    }
    if (n.reefs.length < 5) n.raiseReefs();
  },
  // Il tourne autour du phare et se rapproche des navires.
  walk(n, m, dt) {
    const ring = Math.max(ISLAND_R + 13, Math.min(n.hw, n.hh) * 0.72);
    const a = Math.atan2(m.y, m.x) + 0.4 * m.orbit;
    let goal = { x: Math.cos(a) * ring, y: Math.sin(a) * ring };
    const s = this.near(n, m, 60);
    if (s && Math.hypot(s.x, s.y) > ISLAND_R + 12) goal = s;
    if (dist(goal, m) > 9) {
      m.h = steer(m.h, toward(m, goal), 1.3 * dt);
      go(m, (m.deep ? 8 : 4.4) + (m.rage ? 1.4 : 0), dt);
    }
    const d = Math.hypot(m.x, m.y);
    if (d < ISLAND_R + 9) [m.x, m.y] = [(m.x * (ISLAND_R + 9)) / d, (m.y * (ISLAND_R + 9)) / d];
    if (m.y > 0 && Math.abs(m.x) < 15 && m.y < 36) m.x += Math.sign(m.x || 1) * 7 * dt;
  },
  near(n, m, most) {
    let best = null;
    for (const s of n.ships) if (n.prey(s) && s.entered && dist(s, m) < (best ? dist(best, m) : most)) best = s;
    return best;
  },
  // La pince se lève : c'est le moment de l'éclairer.
  raise(n, m) {
    m.state = 'leve';
    m.t = m.rage ? 1.35 : 1.8;
    m.caught = 0;
    m.prey = this.near(n, m, REACH)?.id ?? 0;
    if (!this.track(n, m)) m.aim = { x: m.x + Math.cos(m.h) * 14, y: m.y + Math.sin(m.h) * 14 };
    n.emit('leve', { x: m.x, y: m.y });
  },
  // Elle suit sa proie jusqu'au dernier moment.
  track(n, m) {
    const s = n.ships.find((k) => k.id === m.prey && n.prey(k));
    if (!s) return false;
    const at = { x: s.x + Math.cos(s.h) * s.v * m.t, y: s.y + Math.sin(s.h) * s.v * m.t };
    const d = dist(at, m);
    const k = Math.min(1, REACH / d);
    m.aim = { x: m.x + (at.x - m.x) * k, y: m.y + (at.y - m.y) * k };
    return true;
  },
  slam(n, m) {
    n.emit('abat', { x: m.aim.x, y: m.aim.y });
    for (const s of n.ships) if (n.prey(s) && dist(s, m.aim) < SLAM_R + s.r * 0.4) n.strike(s, m.aim, 'ermitage');
    // Furieux, il frappe deux fois de suite.
    m.twice = m.rage && !m.twice;
    [m.state, m.t] = ['marche', m.twice ? 0.5 : m.rage ? n.rand.range(1.8, 2.8) : n.rand.range(2.6, 4)];
    if (!m.twice && n.rand() < 0.3) m.orbit = -m.orbit;
  },
  surprise(n, m) {
    n.emit('surpris', { x: m.x, y: m.y });
    stun(n, m, 2, 4.8);
  },
  hide(n, m, time) {
    [m.state, m.t] = ['coquille', time];
    n.emit('rentre', { x: m.x, y: m.y });
  },
  flash(n, m) {
    if (m.state === 'leve') this.surprise(n, m);
    else if (m.state === 'marche' && !m.deep) this.hide(n, m, 2.4);
  },
};

// --- Barbe-d'Orage : un nuage à visage d'ogre ----------------------------------------------
// Il souffle le froid, puis charge un éclair et le lance où pointe la lumière. Pointée sur lui, il se foudroie.

export const BOLT_R = 5.6;
export const GALE = { reach: 36, half: 0.46 }; // longueur et demi-ouverture de son souffle
const nuee = {
  hp: 18, r: 6.5,
  spawn: (n) => ({ ...n.edgePoint(12), t: 5, state: 'derive', orbit: n.rand.sign(), next: 'charge' }),
  step(n, m, dt) {
    if (m.state === 'dead') return;
    if (m.state === 'derive') {
      const ring = Math.max(ISLAND_R + 15, Math.min(n.hw, n.hh) * 0.8);
      const a = Math.atan2(m.y, m.x) + 0.5 * m.orbit;
      const goal = { x: Math.cos(a) * ring, y: Math.sin(a) * ring };
      m.h = steer(m.h, toward(m, goal), 1.2 * dt);
      go(m, m.rage ? 7.5 : 5.6, dt);
      if (m.t > 0 || Math.abs(m.x) > n.hw - 3 || Math.abs(m.y) > n.hh - 3) return;
      if (m.next === 'souffle') this.blow(n, m);
      else this.gather(n, m, m.rage ? 1.7 : 2.1);
    } else if (m.state === 'souffle') {
      const s = this.near(n, m);
      if (s) m.look = steer(m.look, toward(m, s), 0.5 * dt);
      for (const k of n.ships) {
        if (!n.prey(k) || dist(k, m) > GALE.reach || Math.abs(wrap(toward(m, k) - m.look)) > GALE.half) continue;
        k.x += Math.cos(m.look) * 6 * dt;
        k.y += Math.sin(m.look) * 6 * dt;
        k.wet = 0.2;
      }
      if (m.t <= 0) this.drift(n, m, 'charge');
    } else if (m.state === 'charge') {
      if (m.t > 0.3) {
        const p = prize(n, m);
        m.aim = { x: p.x, y: p.y };
      }
      if (m.t <= 0) this.bolt(n, m);
    } else if (m.state === 'stun') {
      burn(n, m, dt, 1.6);
      if (m.state === 'stun' && m.t <= 0) {
        this.drift(n, m, 'souffle');
        call(n, m, 'nimbe', 2);
      }
    }
    if (n.reefs.length < 5) n.raiseReefs();
  },
  near(n, m) {
    let best = null;
    for (const s of n.ships) if (n.prey(s) && s.entered && (!best || dist(s, m) < dist(best, m))) best = s;
    return best;
  },
  drift(n, m, next) {
    [m.state, m.next, m.twice] = ['derive', next, false];
    m.t = m.rage ? n.rand.range(1.4, 2.4) : n.rand.range(2.6, 4);
    if (n.rand() < 0.3) m.orbit = -m.orbit;
  },
  blow(n, m) {
    [m.state, m.t] = ['souffle', m.rage ? 3 : 2.6];
    m.look = toward(m, this.near(n, m) ?? { x: 0, y: 0 });
    n.emit('bourrasque', { x: m.x, y: m.y });
  },
  gather(n, m, time) {
    [m.state, m.t] = ['charge', time];
    n.emit('gronde', { x: m.x, y: m.y });
  },
  // L'éclair part. Un pic touché vole en éclats ; un navire touché tombe.
  bolt(n, m) {
    const { aim } = m;
    const own = dist(aim, m) < m.r + 2.5;
    n.emit('eclair', { x: aim.x, y: aim.y, own });
    if (own) return stun(n, m, 3, 5);
    for (const s of n.ships) if (n.prey(s) && dist(s, aim) < BOLT_R + s.r * 0.4) n.strike(s, aim, 'foudre');
    for (const f of n.foes) if (!f.dead && dist(f, aim) < BOLT_R) n.kill(f, f.type, 60);
    const rock = n.reefs.find((r) => dist(r, aim) < BOLT_R * 0.6 + r.r);
    if (rock) n.breakReef(rock);
    // Furieux, il en lance un second dans la foulée.
    if (m.rage && !m.twice) {
      m.twice = true;
      this.gather(n, m, 0.9);
    } else this.drift(n, m, 'souffle');
    return null;
  },
  flash(n, m) {
    if (m.state !== 'charge') return;
    m.aim = { x: m.x, y: m.y };
    this.bolt(n, m);
  },
};

// --- Mille-Anneaux : on le détourne par la tête, on le brûle par la queue ------------------

export const RING_GAP = 3.1; // distance entre deux anneaux
export const GULP_R = 5.4; // rayon de sa bouchée
const TAIL = 1.7; // secondes de lumière pour lui prendre un anneau
const SHY = 0.28; // secondes de lumière dans les yeux qui le font reculer
const PATH = 0.5; // distance entre deux points de sa route
// Où se trouve son anneau `i`, compté depuis la tête.
export function ringAt(m, i) {
  const k = (i * RING_GAP) / PATH;
  const p = m.trail[Math.min(m.trail.length - 1, Math.floor(k))] ?? m;
  const q = m.trail[Math.min(m.trail.length - 1, Math.floor(k) + 1)] ?? p;
  const f = k - Math.floor(k);
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f };
}
export const tailOf = (m) => ringAt(m, m.hp);

const ver = {
  hp: 12, r: 2.8,
  spawn: (n) => ({ ...n.edgePoint(12), t: 5, state: 'rampe', trail: [], shy: 0, dazzle: 0, burnt: 0, under: 0, orbit: n.rand.sign(), tail: null }),
  step(n, m, dt) {
    if (m.state === 'dead') return;
    m.shy = Math.max(0, m.shy - dt);
    const fast = (m.rage ? 9.6 : 8) * (m.state === 'fouit' ? 1.35 : 1);
    // La lumière dans les yeux : il détourne la tête, et sa proie est sauve.
    m.under += ((m.state === 'fouit' ? 1 : 0) - m.under) * Math.min(1, dt * 3);
    m.dazzle = m.lit && m.state !== 'noue' && m.state !== 'fouit' ? m.dazzle + dt : Math.max(0, m.dazzle - dt * 2);
    if (m.dazzle > SHY && m.shy <= 0 && m.state !== 'bond') this.balk(n, m);
    if (m.state === 'rampe' || m.state === 'fouit') {
      const prey = this.prey(n, m);
      const ring = Math.min(n.hw, n.hh) * 0.86;
      const a = Math.atan2(m.y, m.x) + 0.6 * m.orbit;
      const far = m.shy > 0 || m.state === 'fouit' || !prey;
      const goal = far ? { x: Math.cos(a) * ring, y: Math.sin(a) * ring } : prey;
      let want = toward(m, goal) + Math.sin(n.time * 1.9) * 0.42;
      // L'île se contourne.
      const d = Math.hypot(m.x, m.y);
      if (d < ISLAND_R + 9) want = Math.atan2(m.y, m.x) + 0.9 * m.orbit;
      m.h = steer(m.h, want, 2.1 * dt);
      go(m, fast, dt);
      const inside = Math.abs(m.x) < n.hw && Math.abs(m.y) < n.hh;
      if (m.t <= 0 && prey && !far && inside && dist(prey, m) < 19) {
        [m.state, m.t] = ['gueule', m.rage ? 1.3 : 1.65];
        const lead = m.t + 0.3;
        m.aim = { x: prey.x + Math.cos(prey.h) * prey.v * lead, y: prey.y + Math.sin(prey.h) * prey.v * lead };
        n.emit('gueule', { x: m.x, y: m.y });
      }
    } else if (m.state === 'gueule') {
      m.h = steer(m.h, toward(m, m.aim), 5 * dt);
      go(m, 1.6, dt);
      if (m.t <= 0) {
        [m.state, m.t] = ['bond', 0.42];
        m.leap = Math.max(4, dist(m, m.aim)) / 0.42;
        n.emit('bond', { x: m.x, y: m.y });
      }
    } else if (m.state === 'bond') {
      go(m, m.leap, dt);
      if (m.t <= 0) {
        n.emit('gobe', { x: m.x, y: m.y });
        for (const s of n.ships) if (n.prey(s) && dist(s, m) < GULP_R + s.r * 0.4) n.strike(s, m, 'ver');
        this.crawl(n, m);
      }
    } else if (m.state === 'noue' && m.t <= 0) this.crawl(n, m);
    if (m.state === 'fouit' && m.t <= 0) {
      this.crawl(n, m);
      n.emit('ressort', { x: m.x, y: m.y });
    }
    // Sa route se mesure en distance : les anneaux gardent leur écart.
    if (!m.trail.length) for (let i = 0; i < 90; i++) m.trail.push({ x: m.x - Math.cos(m.h) * i * PATH, y: m.y - Math.sin(m.h) * i * PATH });
    while (dist(m.trail[0], m) > PATH) {
      const p = m.trail[0];
      const k = PATH / dist(p, m);
      m.trail.unshift({ x: p.x + (m.x - p.x) * k, y: p.y + (m.y - p.y) * k });
    }
    if (m.trail.length > 120) m.trail.length = 120;
    this.scorch(n, m, dt);
    this.jostle(n, m);
  },
  // Le navire le plus proche. Ceux que la lumière protège l'intéressent moins.
  prey(n, m) {
    let best = null;
    let score = 1e9;
    for (const s of n.ships) {
      if (!n.prey(s) || !s.entered) continue;
      const d = dist(s, m) + (s.lit ? 20 : 0);
      if (d < score) [score, best] = [d, s];
    }
    return best;
  },
  crawl(n, m) {
    m.state = 'rampe';
    m.t = m.rage ? n.rand.range(2.2, 3.4) : n.rand.range(3.4, 5);
    m.orbit = n.rand.sign();
    call(n, m, 'scorpion', 2);
  },
  balk(n, m) {
    m.shy = 2.6;
    m.dazzle = 0;
    if (m.state === 'gueule') this.crawl(n, m);
    m.t = Math.max(m.t, 2.6);
    n.emit('recule', { x: m.x, y: m.y });
  },
  // Son dernier anneau rougeoie : c'est par là qu'il se consume.
  scorch(n, m, dt) {
    m.tail = tailOf(m);
    m.tailLit = m.state !== 'fouit' && n.inLight(m.tail, 2.4);
    m.burnt = m.tailLit ? m.burnt + dt * n.burn : Math.max(0, m.burnt - dt * 0.25);
    if (m.burnt < TAIL) return;
    m.burnt = 0;
    n.emit('anneau', { x: m.tail.x, y: m.tail.y, left: m.hp - 1 });
    hurt(n, m, 1);
    if (m.state === 'dead') return;
    if (m.state === 'noue' || m.state === 'bond') return;
    // Touché, il s'enfonce et ressort plus loin. Tous les trois anneaux, il s'emmêle et reste sur place : c'est le moment.
    if ((m.maxHp - m.hp) % 3 === 0) {
      [m.state, m.t] = ['noue', 4];
      n.emit('noue', { x: m.x, y: m.y });
    } else {
      [m.state, m.t] = ['fouit', m.rage ? 4 : 4.8];
      n.emit('fouit', { x: m.x, y: m.y });
    }
  },
  // Ses flancs écartent les navires sans les briser.
  jostle(n, m) {
    if (m.under > 0.5) return;
    for (const s of n.ships) {
      // Au large, il ne les emmène pas avec lui.
      if (!n.prey(s) || s.tow || s.held || Math.abs(s.x) > n.hw + 3 || Math.abs(s.y) > n.hh + 3) continue;
      for (let i = 1; i <= m.hp; i++) {
        const p = ringAt(m, i);
        const d = dist(p, s);
        const min = 1.9 + s.r * 0.7;
        if (d >= min || d === 0) continue;
        s.x += ((s.x - p.x) / d) * (min - d);
        s.y += ((s.y - p.y) / d) * (min - d);
        s.h = steer(s.h, toward(p, s), 0.12);
        if (s.bump <= 0) {
          s.bump = 0.6;
          n.emit('heurt', { x: s.x, y: s.y });
        }
        break;
      }
    }
  },
  flash(n, m) {
    if (m.state === 'fouit' || m.state === 'noue') return;
    this.balk(n, m);
    m.burnt += 0.6;
  },
};

// --- Narcisse : un cygne et son image. Il ne craint la lumière que lorsqu'elle les touche tous les deux ---------

export const GUST_R = 40; // portée de son battement d'ailes
const LONGING = 0.8; // secondes de lumière, sur lui et sur son image, pour lui prendre une plume
const SPELL = 3; // plumes qu'il perd avant de s'arracher à son reflet
const FAR = 15; // écart de son image, quand il nage
const RUSH_V = 33;

const narcisse = {
  hp: 12, r: 3.4,
  spawn(n) {
    const side = n.rand.sign();
    return { x: side * (n.hw + 10), y: -n.hh * 0.4, t: 5, state: 'glisse', side, far: FAR, wing: 0, up: 0, burnt: 0, dazzle: 0, lost: 0, both: false, turns: 0, image: { x: -side * (n.hw + 10), y: -n.hh * 0.4, h: 0, lit: false } };
  },
  step(n, m, dt) {
    if (m.state === 'dead') {
      // Il s'envole, et son image avec lui.
      m.up = Math.min(1, m.up + dt * 0.5);
      m.wing = 1;
      m.h = steer(m.h, -Math.PI / 2, dt);
      go(m, 6 + 14 * m.up, dt);
      Object.assign(m.image, flip(m), { h: flipped(m.h) });
      return;
    }
    const wings = m.state === 'battement' || m.state === 'elan' ? clamp(1 - m.t / 1.5, 0.2, 1) : m.state === 'essor' ? 1 : 0;
    m.wing += (wings - m.wing) * Math.min(1, dt * 6);
    m.up += ((m.state === 'essor' ? 1 : 0) - m.up) * Math.min(1, dt * 7);
    this[m.state](n, m, dt);
    this.follow(n, m, dt);
    if (m.state !== 'essor') this.scorch(n, m, dt);
  },
  // Son image vague à distance. Quand il se penche pour la regarder, elle revient en face de lui.
  follow(n, m, dt) {
    const goal = m.state === 'mire' ? (m.rage ? 3 : 0) : m.state === 'essor' ? 0 : FAR;
    m.far += (goal - m.far) * Math.min(1, dt * (goal < m.far ? 2.6 : 1.1));
    const a = n.time * 0.7;
    const to = flip(m);
    Object.assign(m.image, {
      x: clamp(to.x + Math.cos(a) * m.far, -n.hw - 12, n.hw + 12), y: clamp(to.y + Math.sin(a * 1.4) * m.far, -n.hh - 12, n.hh + 12), h: flipped(m.h),
      lit: n.inLight({ x: to.x + Math.cos(a) * m.far, y: to.y + Math.sin(a * 1.4) * m.far }, 3),
    });
  },
  scorch(n, m, dt) {
    const was = m.both;
    m.both = m.lit && m.image.lit;
    if (m.both && !was) n.emit('ensemble', { x: m.x, y: m.y });
    m.burnt = m.both ? m.burnt + dt * n.burn : Math.max(0, m.burnt - dt * 0.2);
    if (m.burnt < LONGING) return;
    m.burnt = 0;
    n.emit('plume', { x: m.image.x, y: m.image.y });
    hurt(n, m, 1);
    if (m.state !== 'mire' || ++m.lost < SPELL) return;
    // Il se réveille en sursaut, et se venge aussitôt.
    n.emit('sursaut', { x: m.x, y: m.y });
    this.rest(n, m);
    [m.t, m.far] = [1, FAR * 0.7];
  },
  // Il tourne au large, puis attaque ; une fois sur deux, il s'arrête pour se regarder.
  glisse(n, m, dt) {
    const ring = Math.min(n.hw, n.hh) * 0.8;
    const a = Math.atan2(m.y, m.x) + 0.5 * m.side;
    m.h = steer(m.h, toward(m, { x: Math.cos(a) * ring, y: Math.sin(a) * ring * Math.min(1.35, n.hh / n.hw) }), 1.6 * dt);
    go(m, m.rage ? 9 : 7.5, dt);
    if (m.t > 0 || Math.abs(m.x) > n.hw - 4 || Math.abs(m.y) > n.hh - 4 || Math.abs(m.x) < 13) return;
    m.turns++;
    if (m.turns % 2 === 0) {
      [m.state, m.t, m.lost] = ['mire', m.rage ? 5 : 5.6, 0];
      n.emit('mire', { x: m.x, y: m.y });
    } else if (m.turns % 4 === 1) {
      [m.state, m.t, m.dazzle] = ['battement', 1.5, 0];
      n.emit('ailes', { x: m.x, y: m.y });
    } else this.aim(n, m);
  },
  mire(n, m) {
    if (m.t <= 0) this.rest(n, m);
  },
  // Ses ailes se lèvent, puis s'abattent : tout ce qui est à portée part au large. La lumière dans les yeux l'en empêche.
  battement(n, m, dt) {
    m.dazzle = m.lit ? m.dazzle + dt : Math.max(0, m.dazzle - dt);
    if (m.dazzle > 0.55) {
      n.emit('recule', { x: m.x, y: m.y });
      return this.rest(n, m);
    }
    if (m.t > 0) return;
    n.emit('bat', { x: m.x, y: m.y, reach: GUST_R });
    for (const s of n.ships) {
      if (!n.prey(s) || s.lit || s.tow || dist(s, m) > GUST_R) continue;
      s.h = toward(m, s) + n.rand.range(-0.3, 0.3);
      s.v += 9;
      s.guide = 0;
      s.alert = Math.min(s.alert, 0.6);
    }
    const a = n.rand.range(-Math.PI, Math.PI);
    for (const k of [0, 1]) crack(n, { x: m.x + Math.cos(a + k * 2.4) * 7, y: m.y + Math.sin(a + k * 2.4) * 7 }, a + k * 2.4, 22);
    this.rest(n, m);
  },
  // Il court sur le verre et s'envole de l'autre côté. Un couloir annonce sa route.
  aim(n, m) {
    const prey = n.ships.filter((s) => n.prey(s) && s.entered).sort((a, b) => dist(b, m) - dist(a, m))[0];
    const to = prey ? { x: prey.x + Math.cos(prey.h) * prey.v * 1.8, y: prey.y + Math.sin(prey.h) * prey.v * 1.8 } : { x: -m.x, y: m.y };
    [m.state, m.t] = ['elan', m.rage ? 1.25 : 1.5];
    m.aim = { x: to.x, y: to.y };
    n.emit('elan', { x: m.x, y: m.y });
  },
  elan(n, m, dt) {
    m.h = steer(m.h, toward(m, m.aim), 5 * dt);
    if (m.t > 0) return;
    [m.state, m.t, m.h] = ['essor', 2.2, toward(m, m.aim)];
    n.emit('essor', { x: m.x, y: m.y });
  },
  essor(n, m, dt) {
    go(m, RUSH_V, dt);
    for (const s of n.ships) if (n.prey(s) && dist(s, m) < m.r + s.r * 0.6) n.strike(s, m, 'narcisse');
    if (m.t <= 0 || Math.abs(m.x) > n.hw - 3 || Math.abs(m.y) > n.hh - 3) this.rest(n, m);
  },
  rest(n, m) {
    m.state = 'glisse';
    m.t = m.rage ? n.rand.range(1.8, 2.8) : n.rand.range(2.8, 4.2);
    m.side = Math.sin(m.h - Math.atan2(m.y, m.x)) >= 0 ? 1 : -1;
    call(n, m, 'gerris', 2);
  },
  flash(n, m) {
    if (m.state === 'essor') return;
    this.rest(n, m);
    m.far = 0;
    m.burnt += 0.5;
  },
};

// --- Minuit : une horloge géante, dont la mer est le cadran. Ses aiguilles tournent autour du phare --------------

export const STRAIN = 2.3; // secondes de lumière sur la pointe d'une aiguille pour que le ressort lâche
export const SWEPT = 1.9; // secondes qu'un navire tient, poussé par une aiguille
export const HUB = 22; // en deçà, les aiguilles passent au-dessus des navires
const WAVE_V = 27;
export const tipOf = (k) => ({ x: Math.cos(k.a) * k.reach, y: Math.sin(k.a) * k.reach });

const minuit = {
  hp: 15, r: 5,
  spawn(n) {
    const reach = Math.min(n.hw, n.hh) * 0.95;
    const hand = (a, part, w) => ({ a, long: reach * part, reach: 0, w, run: 0, strain: 0, lit: false });
    return { x: 0, y: -n.hh + TOWER_Y, state: 'marche', t: 0, way: 1, open: 0, chime: 9, waves: [], hands: [hand(-Math.PI / 2 + 0.5, 1, 0.25), hand(-Math.PI / 2 + 3.4, 0.78, 0.15)] };
  },
  step(n, m, dt) {
    const dead = m.state === 'dead';
    m.open += ((m.state === 'ouvert' ? 1 : 0) - m.open) * Math.min(1, dt * 6);
    for (const k of m.hands) k.reach += clamp((dead ? 0 : k.long) - k.reach, -40 * dt, 22 * dt);
    this.ripple(n, m, dt);
    if (dead) return;
    if (m.state === 'ouvert') {
      burn(n, m, dt, 1.3, 3);
      if (m.state !== 'ouvert' || m.t > 0) return;
      // Remontée, l'horloge repart dans l'autre sens.
      Object.assign(m, { state: 'marche', way: -m.way, chime: Math.max(m.chime, 3) });
      n.emit('repart', { x: m.x, y: m.y, kind: 'minuit' });
      call(n, m, 'souris', 2);
      return;
    }
    for (const k of m.hands) if (this.turn(n, m, k, dt)) return this.yield(n, m, k);
    if ((m.chime -= dt) > 0) return;
    m.chime = m.rage ? 10 : 13;
    m.waves.push({ r: 0 });
    n.emit('sonne', { x: m.x, y: m.y });
  },
  // Une aiguille avance, sauf si la lumière en tient la pointe : le ressort force, puis lâche.
  turn(n, m, k, dt) {
    const was = k.lit;
    k.lit = n.inLight(tipOf(k), 2);
    if (k.lit && !was) n.emit('retient', tipOf(k));
    k.run += clamp((k.lit ? 0 : 1) - k.run, -5 * dt, 1.5 * dt);
    k.strain = k.lit ? k.strain + (dt * n.burn) / STRAIN : Math.max(0, k.strain - dt * 0.12);
    const speed = m.way * k.w * k.run * (m.rage ? 1.35 : 1);
    k.a = wrap(k.a + speed * dt);
    this.sweep(n, m, k, speed, dt);
    return k.strain >= 1;
  },
  // Un navire touché est poussé le long du cadran. S'il n'est pas dégagé à temps, sa coque cède.
  sweep(n, m, k, speed, dt) {
    if (Math.abs(speed) < 0.02) return;
    const [c, s] = [Math.cos(k.a), Math.sin(k.a)];
    for (const o of n.ships) {
      if (!n.prey(o) || !o.entered || o.tow || o.pass) continue;
      const along = o.x * c + o.y * s;
      const ahead = (o.y * c - o.x * s) * Math.sign(speed);
      const touch = 0.9 + o.r * 0.6;
      if (along < HUB || along > k.reach || ahead < -0.8 || ahead > touch) continue;
      const push = Math.min(touch - ahead, Math.abs(speed) * along * dt * 1.6 + 0.02) * Math.sign(speed);
      o.x -= s * push;
      o.y += c * push;
      if (!o.swept) n.emit('balaie', { x: o.x, y: o.y, id: o.id });
      o.swept += dt * 2;
      if (o.swept < SWEPT) continue;
      o.swept = 0;
      n.strike(o, { x: o.x + s * 3 * Math.sign(speed), y: o.y - c * 3 * Math.sign(speed) }, 'aiguille');
    }
  },
  yield(n, m, k) {
    n.emit('craque', { ...tipOf(k), id: m.id });
    for (const h of m.hands) [h.strain, h.run] = [0, 0];
    k.a = wrap(k.a - m.way * 0.7);
    m.waves = [];
    stun(n, m, 0, m.rage ? 4.4 : 5);
    m.state = 'ouvert';
  },
  // Les coups de minuit : un cercle qui détend le ressort de tout navire laissé dans le noir.
  ripple(n, m, dt) {
    for (const w of m.waves) {
      const from = w.r;
      w.r += WAVE_V * dt;
      for (const s of n.ships) {
        const d = dist(s, m);
        if (d < from || d >= w.r || !n.prey(s) || !s.entered || s.lit) continue;
        windDown(n, s, m.rage ? 1 : 0.75);
      }
    }
    m.waves = m.waves.filter((w) => w.r < n.hh * 2 + n.hw);
    for (const s of n.ships) s.swept = Math.max(0, s.swept - dt);
  },
  flash(n, m) {
    if (m.state !== 'marche') return;
    for (const k of m.hands) k.strain += 0.55;
  },
};

export const BOSSES = { minuit, leviathan, baleine, tortue, tour, ermitage, nuee, ver, narcisse };
