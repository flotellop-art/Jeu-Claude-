// Les monstres. Chacun a ses points, son apparition et sa façon d'agir ; `n` est la nuit en cours.
// `spawn` renvoie null quand aucun endroit ne convient. `burns: false` : la lumière ne le blesse pas.
import { ISLAND_R, PORT, TAU, clamp, dist, steer, toward, wrap } from './space.js';
import { aloft, knock } from './sky.js';
import { along, carve, nearestPoint, wipe } from './dunes.js';
import { crack, flip, flipped, twinOn } from './mirror.js';
import { RIMS, turnWith, windDown } from './gears.js';

const outward = (p) => Math.atan2(-p.y, -p.x);

// L'île repousse ceux qui nagent.
function offIsland(f, margin) {
  const d = Math.hypot(f.x, f.y);
  if (d >= ISLAND_R + margin || d === 0) return;
  f.x *= (ISLAND_R + margin) / d;
  f.y *= (ISLAND_R + margin) / d;
}

function go(f, h, speed, dt) {
  f.x += Math.cos(h) * speed * dt;
  f.y += Math.sin(h) * speed * dt;
}

// Le navire le plus proche, ceux du faisceau en dernier.
function nearestPrey(n, f, shy = 25) {
  let prey = null;
  let best = 1e9;
  for (const s of n.ships) {
    if (!n.prey(s) || s.held) continue;
    const d = dist(s, f) + (s.lit ? shy : 0);
    if (d < best) [best, prey] = [d, s];
  }
  return prey;
}

// Un endroit au large, loin de tout, si possible sur la route d'un navire.
function openWater(n, clear, lead = 0) {
  const { rand } = n;
  const prey = n.ships.filter((s) => n.prey(s));
  for (let i = 0; i < 60; i++) {
    const s = lead && prey.length && i < 18 ? rand.pick(prey) : null;
    const p = s
      ? { x: s.x + Math.cos(s.h) * s.speed * lead + rand.range(-6, 6), y: s.y + Math.sin(s.h) * s.speed * lead + rand.range(-6, 6) }
      : { x: rand.range(-n.hw + 12, n.hw - 12), y: rand.range(-n.hh + 12, n.hh - 12) };
    const open = Math.hypot(p.x, p.y) > ISLAND_R + 15 && Math.abs(p.x) < n.hw - 8 && Math.abs(p.y) < n.hh - 8
      && dist(p, PORT) > 20 && !n.reefs.some((r) => dist(r, p) < r.r + clear);
    if (open) return p;
  }
  return null;
}

// --- Le Cap ----------------------------------------------------------------------

const ombre = {
  points: 50,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 1, r: 2 };
  },
  step(n, f, dt) {
    const prey = nearestPrey(n, f);
    const want = prey ? toward(f, prey) : outward(f) + 1.4;
    f.h = steer(f.h, want + Math.sin(f.age * 2.4) * 0.35, 2.4 * dt);
    go(f, f.h, (4.9 + Math.min(n.night, 14) * 0.17) * (f.lit ? 0.2 : 1), dt);
    offIsland(f, 4);
    if (prey && dist(prey, f) < prey.r + 1.7) {
      if (prey.bite === 0) n.emit('morsure', { x: prey.x, y: prey.y, id: prey.id });
      prey.bite += dt * 1.4;
      if (prey.bite > 2.1) {
        n.sink(prey, 'ombre');
        f.hp = 0.6;
      }
    }
  },
};

const phalene = {
  points: 20, flash: 9,
  spawn(n) {
    return { ...n.edgePoint(4), h: 0, hp: 2.6, r: 1.2, phase: n.rand.range(0, TAU) };
  },
  step(n, f, dt) {
    const b = n.nearBeam(f);
    const swing = f.phase + n.time * 0.4;
    const t = b.held ? b : { x: Math.cos(swing) * 30, y: Math.sin(swing) * 30 };
    const d = dist(f, t);
    const orbit = b.R * 0.45;
    const goal = { x: t.x + Math.cos(f.phase + n.time * 2.2) * orbit, y: t.y + Math.sin(f.phase + n.time * 2.2) * orbit };
    const a = toward(f, goal);
    f.h = steer(f.h, a, 7 * dt);
    go(f, a, Math.min(15, dist(f, goal) * 5), dt);
    f.cling = b.held && d < b.R * 0.9 ? b : null; // le faisceau qu'elle voile
  },
};

const feu = {
  points: 50,
  spawn(n) {
    const free = n.reefs.filter((r) => !r.buoy && !n.foes.some((f) => f.type === 'feu' && f.reef === r.id));
    if (!free.length) return null;
    const reef = n.rand.pick(free);
    return { x: reef.x, y: reef.y, h: 0, hp: 1.1, r: 1.4, reef: reef.id };
  },
};

function release(n, f) {
  const prey = n.ships.find((s) => s.held === f.id);
  if (prey) prey.held = 0;
  f.prey = 0;
}

const kraken = {
  points: 150, reach: 3,
  spawn(n) {
    const spot = openWater(n, 7, 5);
    return spot && { ...spot, h: 0, hp: 1.7, r: 6.5, state: 'bubble', t: 3, prey: 0 };
  },
  hidden: (f) => f.state === 'bubble',
  scare: release,
  end: release,
  step(n, f, dt) {
    f.t -= dt;
    if (f.state === 'bubble') {
      if (f.t <= 0) {
        f.state = 'up';
        f.t = 11;
        n.emit('kraken', { x: f.x, y: f.y, id: f.id });
      }
      return;
    }
    let prey = f.prey ? n.ships.find((s) => s.id === f.prey && s.state === 'sail') : null;
    if (!prey) {
      f.prey = 0;
      prey = n.ships.find((s) => n.prey(s) && !s.held && dist(s, f) < f.r);
      if (prey) {
        f.prey = prey.id;
        prey.held = f.id;
        f.grip = 0;
        n.emit('prise', { x: prey.x, y: prey.y, id: prey.id });
      }
    }
    if (prey) {
      // La lumière desserre la prise ; sinon le navire est entraîné au centre.
      prey.x += (f.x - prey.x) * dt * 0.5;
      prey.y += (f.y - prey.y) * dt * 0.5;
      if (!f.lit) f.grip += dt;
      f.t = Math.max(f.t, 1);
      if (f.grip > 6) {
        prey.held = 0;
        n.sink(prey, 'kraken');
        f.prey = 0;
        f.t = 0;
      }
    } else if (f.t <= 0) {
      f.dead = true;
      n.emit('plonge', { x: f.x, y: f.y, id: f.id });
    }
  },
};

// --- La Banquise -------------------------------------------------------------------

// Un esprit de froid qui va d'un navire à l'autre et les prend dans la glace.
const givre = {
  points: 60,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 0.9, r: 1.8 };
  },
  step(n, f, dt) {
    let prey = null;
    let best = 1e9;
    for (const s of n.ships) {
      if (!n.prey(s) || s.held || s.frozen > 0 || !s.entered) continue;
      const d = dist(s, f) + (s.lit ? 25 : 0);
      if (d < best) [best, prey] = [d, s];
    }
    const want = prey ? toward(f, prey) : outward(f) + 1.4;
    f.h = steer(f.h, want + Math.sin(f.age * 1.7) * 0.5, 2.0 * dt);
    go(f, f.h, (4.4 + Math.min(n.night, 14) * 0.15) * (f.lit ? 0.25 : 1), dt);
    offIsland(f, 4);
    if (prey && !prey.lit && dist(prey, f) < prey.r + 1.6) n.freeze(prey, f);
  },
};

// Trois narvals annoncent leur couloir, puis le traversent d'une traite.
const NARWHAL_WARN = 3.4;
const narval = {
  points: 90, reach: 4,
  spawn(n) {
    const { rand } = n;
    const prey = n.ships.filter((s) => n.prey(s) && s.entered);
    let from = null;
    let goal = null;
    for (let i = 0; i < 24; i++) {
      const p = n.edgePoint(-3);
      const s = prey.length ? rand.pick(prey) : null;
      const lead = NARWHAL_WARN + 1;
      goal = s ? { x: s.x + Math.cos(s.h) * s.v * lead, y: s.y + Math.sin(s.h) * s.v * lead } : { x: rand.range(-20, 20), y: rand.range(-30, 30) };
      const h = toward(p, goal);
      // Le couloir évite l'île, qui les arrêterait.
      if (Math.abs(p.x * Math.sin(h) - p.y * Math.cos(h)) < ISLAND_R + 5) continue;
      if (dist(p, goal) < 26) continue;
      from = { ...p, h };
      break;
    }
    return from && { ...from, hp: 0.8, r: 3, state: 'mark', t: NARWHAL_WARN, hit: [] };
  },
  // Lancés, ils ne craignent plus la lumière.
  hidden: (f) => f.state === 'rush',
  step(n, f, dt) {
    f.t -= dt;
    if (f.state === 'mark') {
      if (f.t <= 0) {
        f.state = 'rush';
        n.emit('ruee', { x: f.x, y: f.y, id: f.id });
      }
      return;
    }
    go(f, f.h, 34, dt);
    for (const s of n.ships) {
      if (!n.prey(s) || f.hit.includes(s.id) || dist(s, f) > 3.2 + s.r * 0.6) continue;
      f.hit.push(s.id);
      n.strike(s, f, 'narval');
    }
    for (const o of n.ice) if (dist(o, f) < o.r + 2) n.breakIce(o);
    if (Math.abs(f.x) > n.hw + 14 || Math.abs(f.y) > n.hh + 14) f.dead = true;
  },
};

// --- L'Archipel de feu -----------------------------------------------------------------

// Il connaît les récifs, sauf quand la lumière l'aveugle : il fonce alors droit dessus.
const pirate = {
  points: 200, burns: false,
  spawn(n) {
    const from = n.edgePoint(5);
    return { ...from, h: outward(from), hp: 1, r: 2.2, v: 5, turn: 1.7 };
  },
  step(n, f, dt) {
    const prey = nearestPrey(n, f, 0);
    const b = n.nearBeam(f);
    const rocks = n.rocks();
    let want = prey ? toward(f, prey) : outward(f) + 1.4;
    if (f.lit) {
      want = dist(f, b) > 1.8 ? toward(f, b) : f.h;
    } else {
      want = n.safeHeading(f, want, 13, rocks.concat(n.pools.map((p) => ({ x: p.x, y: p.y, r: 5 }))));
    }
    f.h = steer(f.h, want, f.turn * dt);
    const speed = (f.lit ? 7.4 : 5.3 + Math.min(n.night, 14) * 0.12) * n.pace;
    f.v += (speed - f.v) * Math.min(1, dt * 2.5);
    go(f, f.h, f.v, dt);
    n.swirl(f, dt, 0.8);
    if (n.poolAt(f) || rocks.some((o) => dist(o, f) < o.r * 0.92 + f.r * 0.6)) {
      n.emit('epave', { x: f.x, y: f.y });
      n.kill(f, 'pirate', pirate.points);
      return;
    }
    if (prey && dist(prey, f) < prey.r + f.r + 0.6) {
      if (prey.bite === 0) n.emit('abordage', { x: prey.x, y: prey.y, id: prey.id });
      prey.bite += dt * 1.25;
      if (prey.bite > 2.3) {
        n.sink(prey, 'pirate');
        // Le butin en cale, ils prennent le large.
        f.stun = 5;
      }
    }
  },
};

// À laisser dans le noir : éclairée, elle se charge puis éteint le phare un instant.
const meduse = {
  points: 40, burns: false, reach: 0,
  spawn(n) {
    const spot = openWater(n, 6, 6);
    return spot && { ...spot, h: n.rand.range(0, TAU), hp: 1, r: 2.6, charge: 0, rest: 0, life: 30 };
  },
  step(n, f, dt) {
    f.life -= dt;
    f.rest = Math.max(0, f.rest - dt);
    f.h = wrap(f.h + Math.sin(f.age * 0.6 + f.id) * 0.5 * dt);
    go(f, f.h, 0.9, dt);
    f.x = clamp(f.x, -n.hw + 5, n.hw - 5);
    f.y = clamp(f.y, -n.hh + 5, n.hh - 5);
    offIsland(f, 12);
    if (f.lit && f.rest <= 0) f.charge += dt * 1.15;
    else f.charge = Math.max(0, f.charge - dt * 0.8);
    if (f.charge >= 1) {
      f.charge = 0;
      f.rest = 5;
      n.shock(f, 11);
    }
    if (f.life <= 0) {
      f.dead = true;
      n.emit('plonge', { x: f.x, y: f.y, id: f.id });
    }
  },
};

// --- Le Bout du monde ------------------------------------------------------------------

// Elle vole la lanterne d'un navire, qui disparaît dans le noir, puis file vers le large.
const pie = {
  points: 60, reach: 2.6,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 0.7, r: 1.7, loot: 0 };
  },
  // Touchée, elle lâche la lanterne.
  end(n, f) {
    const s = f.loot && n.ships.find((k) => k.id === f.loot);
    if (!s || !s.dark) return;
    s.dark = 0;
    n.emit('rendu', { x: s.x, y: s.y, id: s.id });
  },
  step(n, f, dt) {
    if (f.loot) {
      const away = Math.atan2(f.y, f.x);
      f.h = steer(f.h, away + Math.sin(f.age * 3) * 0.4, 3 * dt);
      go(f, f.h, f.lit ? 3.4 : 7.5, dt);
      if (Math.abs(f.x) > n.hw + 6 || Math.abs(f.y) > n.hh + 6) f.dead = true;
      return;
    }
    let prey = null;
    for (const s of n.ships) if (n.prey(s) && s.entered && !s.dark && (!prey || dist(s, f) < dist(prey, f))) prey = s;
    const want = prey ? toward(f, prey) : outward(f) + 1.3;
    f.h = steer(f.h, want + Math.sin(f.age * 4) * 0.3, 3.4 * dt);
    go(f, f.h, (7 + Math.min(n.night, 14) * 0.15) * (f.lit ? 0.35 : 1), dt);
    if (!prey || n.mods.compass || dist(prey, f) > prey.r + 1.2) return;
    prey.dark = 1;
    f.loot = prey.id;
    n.emit('vol', { x: prey.x, y: prey.y, id: prey.id });
  },
};

// Une nappe de noir. Un navire pris dedans oublie son cap ; la lumière la dissipe.
const OUBLI_R = 9.5;
const oubli = {
  points: 80, reach: 0,
  spawn(n) {
    const from = n.edgePoint(6);
    return { ...from, h: outward(from), hp: 2.6, r: OUBLI_R, life: 45 };
  },
  step(n, f, dt) {
    f.r = OUBLI_R * (0.45 + 0.55 * Math.max(0, f.hp / f.maxHp));
    f.life -= dt;
    const prey = nearestPrey(n, f, 0);
    f.h = steer(f.h, prey && f.life > 0 ? toward(f, prey) : Math.atan2(f.y, f.x), 0.6 * dt);
    go(f, f.h, 2.3 + Math.min(n.night, 14) * 0.06, dt);
    if (f.life <= 0 && (Math.abs(f.x) > n.hw + 10 || Math.abs(f.y) > n.hh + 10)) f.dead = true;
    if (n.mods.compass) return;
    for (const s of n.ships) {
      if (!n.prey(s) || s.lit || dist(s, f) > f.r) continue;
      if (!s.lost) n.emit('perdu-cap', { x: s.x, y: s.y, id: s.id });
      s.lost = 0.4;
      s.alert = 0;
      s.h = wrap(s.h + Math.sin(n.time * 0.8 + s.id * 2) * 1.1 * dt);
    }
  },
};

// --- La baie d'Ys ----------------------------------------------------------------------

// Une maison engloutie qui marche : le navire qui la heurte coule. Éclairé, il se rentre et ne bouge plus.
const ermite = {
  points: 70, reach: 2, rock: true,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 1.7, r: 2.7, tuck: 0 };
  },
  step(n, f, dt) {
    f.tuck = clamp(f.tuck + (f.lit ? 5 : -0.9) * dt, 0, 1);
    const prey = nearestPrey(n, f, 0);
    // Il coupe la route du navire au lieu de le suivre.
    const lead = prey ? Math.min(3, dist(prey, f) / 9) : 0;
    const want = prey ? toward(f, { x: prey.x + Math.cos(prey.h) * prey.v * lead, y: prey.y + Math.sin(prey.h) * prey.v * lead }) : outward(f) + 1.4;
    f.h = steer(f.h, want, 1.5 * dt);
    go(f, f.h, (3.7 + Math.min(n.night, 14) * 0.11) * (1 - f.tuck), dt);
    offIsland(f, 5);
    // Le chenal du port lui reste interdit.
    if (f.y > 0 && Math.abs(f.x) < 11 && f.y < 32) f.x += Math.sign(f.x || 1) * 5 * dt;
  },
};

// Elle chante, et la lumière dérive vers elle. Éclairée un instant, elle plonge.
const SONG = 5;
const BREATH = 2.6;
const sirene = {
  points: 80,
  spawn(n) {
    const spot = openWater(n, 4, 4);
    return spot && { ...spot, h: n.rand.range(0, TAU), hp: 1, r: 2.2, song: 0, t: 1.5, sings: false, life: 34 };
  },
  scare: (n, f) => ([f.sings, f.song, f.t] = [false, 0, BREATH]),
  step(n, f, dt) {
    f.life -= dt;
    f.t -= dt;
    if (f.t <= 0) {
      f.sings = !f.sings;
      f.t = f.sings ? SONG : BREATH;
      if (f.sings) n.emit('chant', { x: f.x, y: f.y, id: f.id });
    }
    f.song = clamp(f.song + (f.sings ? 1.4 : -2.5) * dt, 0, 1);
    if (f.life > 0) return;
    f.dead = true;
    n.emit('plonge', { x: f.x, y: f.y, id: f.id });
  },
};

// Tapie dans un toit ou un récif, elle bondit sur le navire qui passe trop près.
const LUNGE = 19;
const AIMING = 1.15;
const murene = {
  points: 90, reach: 4,
  spawn(n) {
    const free = n.reefs.filter((r) => !r.buoy && !n.foes.some((f) => f.type === 'murene' && f.reef === r.id));
    if (!free.length) return null;
    const reef = n.rand.pick(free);
    return { x: reef.x, y: reef.y, h: 0, hp: 1.3, r: 2, reef: reef.id, home: { x: reef.x, y: reef.y }, state: 'guet', t: 2, life: 45 };
  },
  scare: (n, f) => f.state === 'vise' && ([f.state, f.t] = ['guet', 2.5]),
  step(n, f, dt) {
    f.t -= dt;
    f.life -= dt;
    if (f.state === 'guet') {
      // La lumière la fait rentrer dans son trou.
      if (f.lit) f.t = Math.max(f.t, 1.5);
      if (f.life <= 0 || !n.reefs.some((r) => r.id === f.reef)) {
        f.dead = true;
        n.emit('plonge', { x: f.x, y: f.y, id: f.id });
        return;
      }
      const prey = f.t <= 0 && nearestPrey(n, f, 0);
      if (!prey || !prey.entered || dist(prey, f) > LUNGE - 2) return;
      [f.state, f.t] = ['vise', AIMING];
      f.h = toward(f, { x: prey.x + Math.cos(prey.h) * prey.v * (AIMING + 0.25), y: prey.y + Math.sin(prey.h) * prey.v * (AIMING + 0.25) });
      n.emit('guette', { x: f.x, y: f.y, id: f.id });
    } else if (f.state === 'vise') {
      if (f.lit) [f.state, f.t] = ['guet', 2.5];
      else if (f.t <= 0) {
        [f.state, f.t, f.hit] = ['bond', LUNGE / 38, false];
        n.emit('bond', { x: f.x, y: f.y, id: f.id });
      }
    } else if (f.state === 'bond') {
      go(f, f.h, 38, dt);
      const s = !f.hit && n.ships.find((k) => n.prey(k) && dist(k, f) < 2 + k.r * 0.6);
      if (s) {
        f.hit = true;
        n.strike(s, f, 'murene');
      }
      if (f.t <= 0 || f.hit) f.state = 'retour';
    } else {
      go(f, toward(f, f.home), Math.min(13, dist(f, f.home) / dt), dt);
      if (dist(f, f.home) < 0.1) [f.state, f.t] = ['guet', 3.5];
    }
  },
};

// --- La Mer de nuages --------------------------------------------------------------------

// Un petit nuage noir se pose au-dessus d'un navire et lui pleut dessus : son air refroidit, même éclairé.
const nimbe = {
  points: 60,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 0.8, r: 2.2, over: 0 };
  },
  step(n, f, dt) {
    let prey = n.ships.find((s) => s.id === f.over && n.prey(s));
    if (!prey) {
      f.over = 0;
      let best = 1e9;
      for (const s of n.ships) {
        if (!n.prey(s) || !s.air || !s.entered || n.foes.some((o) => o !== f && o.over === s.id)) continue;
        const d = dist(s, f) + (s.lit ? 25 : 0);
        if (d < best) [best, prey] = [d, s];
      }
      const want = prey ? toward(f, prey) : outward(f) + 1.4;
      f.h = steer(f.h, want + Math.sin(f.age * 1.3) * 0.3, 2.2 * dt);
      go(f, f.h, (6.2 + Math.min(n.night, 14) * 0.16) * (f.lit ? 0.35 : 1), dt);
      if (!prey || dist(prey, f) > 1.8) return;
      f.over = prey.id;
      n.emit('averse', { x: f.x, y: f.y, id: prey.id });
    }
    // Accroché, il suit son navire.
    f.x += (prey.x - f.x) * Math.min(1, dt * 5);
    f.y += (prey.y - f.y) * Math.min(1, dt * 5);
    prey.wet = 0.25;
  },
};

// L'oiseau-tonnerre plane, choisit un navire bien haut, crie, puis pique. Plus bas que les pics, on ne craint rien de lui.
const STOOP = 30;
const POISE = 1.35;
const tonnerre = {
  points: 120, reach: 3,
  spawn(n) {
    const from = n.edgePoint(5);
    return { ...from, h: outward(from), hp: 1.2, r: 2.4, state: 'plane', t: n.rand.range(3, 5), turn: n.rand.sign() };
  },
  scare: (n, f) => f.state === 'vise' && ([f.state, f.t] = ['plane', 3]),
  step(n, f, dt) {
    f.t -= dt;
    if (f.state === 'plane') {
      const ring = Math.min(n.hw, n.hh) * 0.8;
      const a = Math.atan2(f.y, f.x) + 0.5 * f.turn;
      f.h = steer(f.h, Math.atan2(Math.sin(a) * ring - f.y, Math.cos(a) * ring - f.x), 1.6 * dt);
      go(f, f.h, f.lit ? 4 : 8, dt);
      if (f.lit) f.t = Math.max(f.t, 1.2);
      if (f.t > 0) return;
      let prey = null;
      for (const s of n.ships) if (n.prey(s) && s.entered && aloft(s) && dist(s, f) < STOOP - 4 && (!prey || dist(s, f) < dist(prey, f))) prey = s;
      if (!prey) return;
      [f.state, f.t] = ['vise', POISE];
      f.h = toward(f, { x: prey.x + Math.cos(prey.h) * prey.v * (POISE + 0.3), y: prey.y + Math.sin(prey.h) * prey.v * (POISE + 0.3) });
      n.emit('guette', { x: f.x, y: f.y, id: f.id, kind: 'tonnerre' });
    } else if (f.state === 'vise') {
      if (f.lit) [f.state, f.t] = ['plane', 3];
      else if (f.t <= 0) {
        [f.state, f.t, f.hit] = ['pique', STOOP / 40, false];
        n.emit('pique', { x: f.x, y: f.y, id: f.id });
      }
    } else {
      go(f, f.h, 40, dt);
      const s = !f.hit && n.ships.find((k) => n.prey(k) && aloft(k) && dist(k, f) < 2.4 + k.r * 0.6);
      if (s) {
        f.hit = true;
        knock(n, s, f);
      }
      if (f.t <= 0) [f.state, f.t] = ['plane', n.rand.range(4, 6)];
    }
  },
};

// --- La Mer de sable -------------------------------------------------------------

// Le scorpion court sur les sillons, bien plus vite que les navires. Hors des traces, il peine.
const scorpion = {
  points: 70,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 1, r: 2, run: false, trail: 0 };
  },
  step(n, f, dt) {
    const prey = nearestPrey(n, f, 14);
    const close = prey && dist(prey, f) < 11;
    const spot = close ? null : nearestPoint(n, f, 5, { keep: f.trail });
    const track = spot && along(f, spot);
    const was = f.run;
    f.run = track !== null && track !== undefined;
    f.trail = f.run ? spot.track.id : 0;
    if (f.run && !was) n.emit('trotte', { x: f.x, y: f.y, id: f.id });
    const want = f.run ? track : prey ? toward(f, prey) : outward(f) + 1.4;
    f.h = steer(f.h, want + (f.run ? 0 : Math.sin(f.age * 2.1) * 0.3), (f.run ? 5 : 2.6) * dt);
    go(f, f.h, (f.run ? 10.5 : 4.7 + Math.min(n.night, 14) * 0.15) * (f.lit ? 0.2 : 1), dt);
    offIsland(f, 4);
    if (!prey || dist(prey, f) >= prey.r + 1.9) return;
    if (prey.bite === 0) n.emit('morsure', { x: prey.x, y: prey.y, id: prey.id, kind: 'scorpion' });
    prey.bite += dt * 1.4;
    if (prey.bite <= 2.1) return;
    n.sink(prey, 'scorpion');
    f.hp = 0.6;
  },
};

// Le djinn, une colonne de sable qui danse : il efface les sillons et fait tourner les navires en bourrique.
const djinn = {
  points: 100, reach: 3.4,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 1.7, r: 2.8, rest: 0, swept: 0, turn: n.rand.sign() };
  },
  step(n, f, dt) {
    f.rest = Math.max(0, f.rest - dt);
    f.swept = Math.max(0, f.swept - dt);
    // Une trace bien nette l'agace. Sinon, il erre autour de l'île.
    const spot = nearestPoint(n, f, 42, { real: true });
    const ring = Math.min(n.hw, n.hh) * 0.72;
    const a = Math.atan2(f.y, f.x) + 0.5 * f.turn;
    const goal = spot ? spot.track.pts[spot.i] : { x: Math.cos(a) * ring, y: Math.sin(a) * ring };
    f.h = steer(f.h, toward(f, goal) + Math.sin(f.age * 1.6 + f.id) * 0.7, 2.4 * dt);
    go(f, f.h, f.lit ? 1.6 : 6.4, dt);
    offIsland(f, 5);
    if (wipe(n, f, 4.2) && f.swept <= 0) {
      f.swept = 3;
      n.emit('efface', { x: f.x, y: f.y, id: f.id });
    }
    if (f.rest > 0) return;
    const s = n.ships.find((k) => n.prey(k) && k.entered && !k.tow && dist(k, f) < f.r + k.r * 0.7);
    if (!s) return;
    f.rest = 4;
    s.numb = 1.3;
    s.bump = 1;
    s.h = wrap(s.h + n.rand.sign() * n.rand.range(1.3, 2.6));
    n.emit('tournoie', { x: s.x, y: s.y, id: s.id });
  },
};

// Le mirage a l'air d'un navire et creuse un vrai sillon, droit sur un écueil. La lumière le dissipe, et sa trace avec.
export const MIRAGES = ['felouque', 'char', 'roulotte'];
const mirage = {
  points: 60, reach: 2.6,
  spawn(n) {
    const from = n.edgePoint(4);
    const rocks = n.reefs.filter((r) => dist(r, PORT) > 16 && dist(r, from) > 24);
    if (!rocks.length) return null;
    return { ...from, h: outward(from), hp: 0.5, r: 2.2, goal: n.rand.pick(rocks).id, look: n.rand.pick(MIRAGES), v: 5.4 };
  },
  end(n, f) {
    n.tracks = n.tracks.filter((t) => t.from !== f.id);
  },
  step(n, f, dt) {
    const rock = n.reefs.find((r) => r.id === f.goal);
    if (!rock || dist(rock, f) < rock.r + 1.6) {
      f.dead = true;
      n.emit('evapore', { x: f.x, y: f.y, id: f.id });
      return;
    }
    const far = clamp((dist(rock, f) - 14) / 20, 0, 1);
    f.h = steer(f.h, toward(f, rock) + Math.sin(f.age * 0.55 + f.id) * 0.8 * far, 1.4 * dt);
    go(f, f.h, 5.4, dt);
    offIsland(f, 9);
    carve(n, f, true);
  },
};

// --- La Mer miroir ---------------------------------------------------------------

// Le double imite un navire, de l'autre côté du miroir. S'ils se rejoignent sur l'axe du port, tous deux volent en éclats.
// Qui éclaire l'un éclaire l'autre : il suffit d'escorter son navire un moment.
const double = {
  points: 90, reach: 2.4,
  spawn(n) {
    const list = n.ships.filter((s) => n.prey(s) && s.entered && !s.tow && !s.copy && Math.abs(s.x) > 17 && Math.abs(s.x) < n.hw - 5 && Math.abs(s.y) < n.hh - 6 && dist(s, PORT) > 28);
    if (!list.length) {
      // Personne à imiter pour l'instant : il revient un peu plus tard.
      if (n.queue.length) n.foeQueue.push({ type: 'double', at: n.time + 1.5 });
      n.foeQueue.sort((a, b) => a.at - b.at);
      return null;
    }
    const s = n.rand.pick(list);
    return { ...flip(s), h: flipped(s.h), hp: 1.7, r: s.r, of: s.id, look: s.type, rise: 0 };
  },
  hidden: (f) => f.rise < 0.6,
  end(n, f) {
    const s = n.ships.find((o) => o.id === f.of);
    if (s) s.copy = 0;
  },
  step(n, f, dt) {
    const s = n.ships.find((o) => o.id === f.of);
    if (!s || !n.prey(s) || s.tow) {
      f.dead = true;
      if (s) s.copy = 0;
      n.emit('evapore', { x: f.x, y: f.y, id: f.id });
      return;
    }
    s.copy = f.id;
    f.rise = Math.min(1, f.rise + dt / 1.4);
    Object.assign(f, flip(s), { h: flipped(s.h) });
    if (f.rise < 1 || dist(f, s) > (f.r + s.r) * 0.85) return;
    f.dead = true;
    s.copy = 0;
    n.emit('eclats', { x: 0, y: f.y, id: f.id });
    n.strike(s, f, 'double');
  },
};

// Le gerris, une araignée d'eau grande comme une barque : il glisse par bonds. La vraie lumière le fait fuir, seul le reflet le brûle.
const gerris = {
  points: 90, reach: 2.6, burns: false, flash: 0.9,
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 1.1, r: 2, state: 'pose', t: 1.2, shy: 0, burning: false };
  },
  step(n, f, dt) {
    f.t -= dt;
    f.shy = Math.max(0, f.shy - dt);
    f.burning = twinOn(n, f, 1.6);
    if (f.burning) f.hp -= dt * n.burn;
    const prey = nearestPrey(n, f, 14);
    const lamp = n.beams.find((b) => b.held && dist(f, b) < b.R + 1);
    if (lamp && !f.burning && f.shy <= 0) {
      // Pris dans la vraie lumière : il saute hors du rond.
      Object.assign(f, { state: 'glisse', t: 0.45, shy: 1.6, h: toward(lamp, f) + n.rand.range(-0.5, 0.5) });
      n.emit('bondit', { x: f.x, y: f.y, id: f.id });
    }
    if (f.state === 'glisse') {
      go(f, f.h, 25 * (f.burning ? 0.4 : 1) * clamp(f.t / 0.25, 0.25, 1), dt);
      offIsland(f, 4);
      if (f.t <= 0) [f.state, f.t] = ['pose', n.rand.range(0.7, 1.15) * (f.burning ? 1.7 : 1)];
      if (prey && dist(prey, f) < prey.r + 1.6) {
        [f.state, f.t] = ['pose', 1.3];
        prey.bite += 1;
        prey.h = wrap(prey.h + n.rand.sign() * n.rand.range(0.5, 1));
        prey.bump = Math.max(prey.bump, 0.4);
        n.emit('morsure', { x: prey.x, y: prey.y, id: prey.id, kind: 'gerris' });
        if (prey.bite > 2.1) n.sink(prey, 'gerris');
      }
      return;
    }
    const want = prey ? toward(f, prey) : outward(f) + 1.3;
    f.h = steer(f.h, want, 4 * dt);
    if (f.t > 0) return;
    Object.assign(f, { state: 'glisse', t: Math.min(0.55, prey ? dist(f, prey) / 24 + 0.12 : 0.5), h: want + n.rand.range(-0.35, 0.35) });
    n.emit('patine', { x: f.x, y: f.y, id: f.id });
  },
};

export const KNOCK = 0.95; // secondes entre deux coups
// Le requin-marteau cogne sous le verre, devant un navire. Au troisième coup, une fêlure s'ouvre.
// La lumière ne l'atteint que lorsqu'il remonte pour cogner.
const marteau = {
  points: 110,
  hidden: (f) => f.state === 'nage',
  spawn(n) {
    const from = n.edgePoint(4);
    return { ...from, h: outward(from), hp: 1.5, r: 2.4, state: 'nage', t: 3, hits: 0, goal: null };
  },
  step(n, f, dt) {
    f.t -= dt * (f.lit ? 0.3 : 1);
    if (f.state === 'cogne') {
      if (f.t > 0) return;
      f.hits++;
      n.emit('toc', { x: f.x, y: f.y, id: f.id, hits: f.hits });
      f.t = KNOCK;
      if (f.hits < 3) return;
      const across = f.across + Math.PI / 2;
      const from = { x: f.x - Math.cos(across) * 9, y: f.y - Math.sin(across) * 9 };
      crack(n, from, across, 20, { quick: true });
      Object.assign(f, { state: 'nage', t: n.rand.range(4, 6), hits: 0, goal: null });
      return;
    }
    const prey = nearestPrey(n, f, 8);
    // Il vise un point de la route du navire, assez loin devant pour avoir le temps de cogner.
    if (prey && f.t <= 0) f.goal = { x: prey.x + Math.cos(prey.h) * prey.v * 5, y: prey.y + Math.sin(prey.h) * prey.v * 5, h: prey.h };
    const ring = Math.min(n.hw, n.hh) * 0.75;
    const a = Math.atan2(f.y, f.x) + 0.6;
    const to = f.goal ?? { x: Math.cos(a) * ring, y: Math.sin(a) * ring };
    f.h = steer(f.h, toward(f, to), 2.6 * dt);
    go(f, f.h, 8.5, dt);
    offIsland(f, 6);
    if (f.goal && f.t <= 0 && dist(f, f.goal) < 3.5) {
      if (Math.hypot(f.x, f.y) < ISLAND_R + 9 || dist(f, PORT) < 15) Object.assign(f, { t: 2.5, goal: null });
      else Object.assign(f, { state: 'cogne', t: 0, hits: 0, across: f.goal.h }); // le premier coup prévient
    }
  },
};

// --- La Mer mécanique ------------------------------------------------------------

export const GNAW = 1.6; // secondes pour vider un ressort plein
// La souris mécanique court sur le bord des roues. Elle saute sur les navires et mange leur ressort, puis la coque.
// Sa force lui vient de la roue : arrête l'une, l'autre ralentit.
const souris = {
  points: 80, reach: 2.4,
  spawn(n) {
    const rim = n.rand.pick(RIMS.filter((r) => r > 30 && r < Math.max(n.hw, n.hh) - 6));
    let a = 0;
    for (let i = 0; i < 30; i++) {
      a = n.rand.range(0, TAU);
      const p = { x: Math.cos(a) * rim, y: Math.sin(a) * rim };
      if (Math.abs(p.x) < n.hw - 4 && Math.abs(p.y) < n.hh - 4 && dist(p, PORT) > 22 && !n.ships.some((s) => n.prey(s) && dist(s, p) < 16)) break;
    }
    const way = n.rand.sign();
    return { x: Math.cos(a) * rim, y: Math.sin(a) * rim, h: a + (way * Math.PI) / 2, hp: 1.15, r: 1.7, rim, way, on: 0, rest: 1.4, rise: 0 };
  },
  hidden: (f) => f.rise < 0.5,
  scare(n, f) {
    [f.on, f.rest] = [0, 3];
  },
  step(n, f, dt) {
    f.rise = Math.min(1, f.rise + dt / 1.2);
    f.rest = Math.max(0, f.rest - dt);
    const wheel = n.wheels.find((q) => q.r1 === f.rim) ?? n.wheels[0];
    f.force = 0.3 + 0.7 * wheel.run;
    const held = f.on && n.ships.find((s) => s.id === f.on && n.prey(s) && !s.tow);
    if (f.on && !held) [f.on, f.rest] = [0, 2.5];
    if (held) {
      Object.assign(f, { x: held.x - Math.cos(held.h) * held.r * 0.8, y: held.y - Math.sin(held.h) * held.r * 0.8, h: held.h });
      if (f.lit) return;
      windDown(n, held, (dt / GNAW) * f.force);
      if (held.spring > 0) return;
      held.bite += dt * 1.5;
      if (held.bite < 2.1) return;
      n.sink(held, 'souris');
      return Object.assign(f, { on: 0, rest: 4 });
    }
    const prey = f.rest > 0 || f.lit ? null : nearestPrey(n, f, 30);
    if (prey && prey.entered && prey.spring !== null && dist(prey, f) < 17 && !n.foes.some((o) => o !== f && o.on === prey.id)) {
      f.h = steer(f.h, toward(f, prey), 6 * dt);
      go(f, f.h, 9.5 * f.force, dt);
      offIsland(f, 4);
      if (dist(prey, f) > prey.r + 1.4) return;
      f.on = prey.id;
      n.emit('grignote', { x: prey.x, y: prey.y, id: prey.id });
      return;
    }
    // Sur sa roue : elle court en rond, et fait demi-tour devant la lumière.
    if (f.lit && !f.shy) f.way *= -1;
    f.shy = f.lit;
    const a = Math.atan2(f.y, f.x) + (f.way * 5) / f.rim;
    f.h = steer(f.h, toward(f, { x: Math.cos(a) * f.rim, y: Math.sin(a) * f.rim }), 7 * dt);
    go(f, f.h, 8 * f.force, dt);
  },
};

export const PULL_R = 18;
// Un aimant en fer à cheval. Les navires sont en fer. La lumière renverse ses pôles : il les repousse, et chauffe.
const aimant = {
  points: 110, reach: 2.8,
  spawn(n) {
    const from = n.edgePoint(3);
    return { ...from, h: outward(from), hp: 2, r: 2.6, pull: 0, caught: 0 };
  },
  step(n, f, dt) {
    const ring = Math.min(n.hw, n.hh) * 0.72;
    const a = Math.atan2(f.y, f.x) + 0.5;
    f.h = steer(f.h, toward(f, { x: Math.cos(a) * ring, y: Math.sin(a) * ring }), 1.2 * dt);
    go(f, f.h, 2.8, dt);
    offIsland(f, 10);
    f.pull += ((f.lit ? -1 : 1) - f.pull) * Math.min(1, dt * 5);
    let caught = 0;
    for (const s of n.ships) {
      const d = dist(s, f);
      if (!n.prey(s) || !s.entered || s.tow || s.held || d > PULL_R || dist(s, PORT) < 11) continue;
      if (f.pull > 0.3) caught = s.id;
      const v = f.pull * (0.8 + 4 * (1 - d / PULL_R)) * (s.lit ? 0.45 : 1);
      go(s, toward(s, f), v, dt);
      if (d < f.r + s.r * 0.75 && f.pull > 0) {
        n.strike(s, f, 'aimant');
        n.shove(s, f, d, 1.5);
      }
    }
    if (caught && !f.caught) n.emit('attire', { x: f.x, y: f.y, id: f.id });
    f.caught = caught;
  },
};

export const SPRUNG = 21; // longueur du bras du coucou
export const CALL = 1.25; // secondes entre l'ouverture de la porte et le bond
// Un chalet posé sur une roue. Quand la porte s'ouvre, l'oiseau jaillit au bout d'un ressort. La lumière la tient fermée ;
// elle ne le brûle que porte ouverte.
const coucou = {
  points: 100, reach: 3,
  spawn(n) {
    for (let i = 0; i < 50; i++) {
      const p = openWater(n, 5);
      if (!p) return null;
      const wheel = n.wheels.findIndex((q) => Math.hypot(p.x, p.y) < q.r1);
      if (wheel < 0 || n.foes.some((f) => f.type === 'coucou' && dist(f, p) < 30)) continue;
      return { ...p, h: outward(p), hp: 0.9, r: 2.6, wheel, state: 'ferme', t: 2.6, out: 0, rise: 0 };
    }
    return null;
  },
  hidden: (f) => f.state === 'ferme',
  scare: (n, f) => ([f.state, f.t] = ['ferme', 3]),
  step(n, f, dt) {
    turnWith(n, f, dt);
    f.rise = Math.min(1, f.rise + dt);
    f.t -= dt;
    if (f.state === 'ferme') {
      f.out = Math.max(0, f.out - dt * 3);
      if (n.inLight(f, 2.4)) f.t = Math.max(f.t, 0.7);
      const prey = f.t <= 0 && nearestPrey(n, f, 0);
      if (!prey || !prey.entered || dist(prey, f) > SPRUNG - 2) return;
      Object.assign(f, { state: 'ouvre', t: CALL, h: toward(f, { x: prey.x + Math.cos(prey.h) * prey.v * (CALL + 0.2), y: prey.y + Math.sin(prey.h) * prey.v * (CALL + 0.2) }) });
      n.emit('ouvre', { x: f.x, y: f.y, id: f.id });
    } else if (f.state === 'ouvre') {
      if (f.t > 0) return;
      Object.assign(f, { state: 'bondit', t: 0.42, hit: false });
      n.emit('coucou', { x: f.x, y: f.y, id: f.id });
    } else {
      f.out = clamp((0.42 - f.t) / 0.24, 0, 1);
      const beak = { x: f.x + Math.cos(f.h) * f.out * SPRUNG, y: f.y + Math.sin(f.h) * f.out * SPRUNG };
      const s = !f.hit && n.ships.find((k) => n.prey(k) && k.entered && dist(k, beak) < 2 + k.r * 0.6);
      if (s) {
        f.hit = true;
        windDown(n, s, 1);
        n.strike(s, f, 'coucou');
      }
      if (f.t <= 0) [f.state, f.t] = ['ferme', n.rand.range(4, 5.5)];
    }
  },
};

export const MONSTERS = { souris, aimant, coucou, double, gerris, marteau, ombre, phalene, feu, kraken, givre, narval, pirate, meduse, pie, oubli, ermite, sirene, murene, nimbe, tonnerre, scorpion, djinn, mirage };
