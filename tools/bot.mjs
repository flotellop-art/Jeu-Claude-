// Joueurs automatiques : ils servent à mesurer la difficulté, pas à bien jouer.
import { Night, STEP, PORT, boundsFor, MAX_LIVES } from '../js/sim.js';
import { modsFrom, offer } from '../js/upgrades.js';
import { makeRng } from '../js/rng.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Étape suivante sur la route du port, en contournant l'île.
function waypoint(s) {
  const toPort = Math.atan2(PORT.y - s.y, PORT.x - s.x);
  const d = dist(s, PORT);
  const f = -s.x * Math.cos(toPort) - s.y * Math.sin(toPort);
  const lat = Math.abs(-s.x * Math.sin(toPort) + s.y * Math.cos(toPort));
  if (f > 0 && f < d && lat < 15) return { x: (s.x >= 0 ? 1 : -1) * 21, y: s.y < -6 ? -2 : 14 };
  return PORT;
}

// skill 0 = débutant (lent, imprécis), 1 = habitué.
export function makeBot(skill, seed = 1) {
  const rand = makeRng(seed);
  const think = 0.65 - 0.4 * skill;
  const noise = 3.4 - 2.4 * skill;
  let next = 0;
  let job = null;
  let err = { x: 0, y: 0 };
  return (n) => {
    if (n.time >= next) {
      next = n.time + think * (0.7 + rand() * 0.6);
      err = { x: (rand() - 0.5) * noise * 2, y: (rand() - 0.5) * noise * 2 };
      job = choose(n, skill);
    }
    let flash = false;
    if (n.flash >= 1 && n.flashTime <= 0 && skill > 0.2) {
      const threats = n.foes.filter((f) => f.type !== 'feu').length + n.ships.filter((s) => s.danger < 1.4 && !s.lit).length;
      flash = threats >= 3 && !(n.boss && n.boss.state === 'charge');
    }
    if (!job) return { x: 0, y: 0, held: false, flash };
    const p = job(n);
    if (!p) return { x: 0, y: 30, held: true, flash };
    return { x: p.x + err.x, y: p.y + err.y, held: true, flash };
  };
}

function choose(n, skill) {
  const tasks = [];
  for (const s of n.ships) {
    if (s.state !== 'sail') continue;
    if (s.ghost) {
      tasks.push({ u: 6 + dist(s, PORT) * 0.12, go: () => (s.state === 'sail' ? s : null) });
      continue;
    }
    const w = waypoint(s);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(w.y - s.y, w.x - s.x) - s.h), Math.cos(Math.atan2(w.y - s.y, w.x - s.x) - s.h)));
    let u = Math.min(s.danger, 12) + (off < 0.12 && s.danger > 6 ? 14 : 0);
    if (s.raft) u = 5;
    if (s.lit) u -= 2.2;
    if (!s.entered) u += 6;
    if (s.held) {
      const f = n.foes.find((k) => k.id === s.held);
      tasks.push({ u: 1.5, go: () => (f && !f.dead ? f : null) });
      continue;
    }
    if (s.bite > 0) u = 0.5;
    tasks.push({
      u,
      go: () => {
        if (s.state !== 'sail') return null;
        const t = waypoint(s);
        const a = Math.atan2(t.y - s.y, t.x - s.x);
        const lead = Math.min(n.beam.R * 0.72, dist(s, t));
        return { x: s.x + Math.cos(a) * lead, y: s.y + Math.sin(a) * lead };
      },
    });
  }
  for (const f of n.foes) {
    if (f.type === 'phalene') continue;
    if (f.type === 'kraken' && f.state === 'bubble') continue;
    const near = Math.min(...n.ships.filter((s) => s.state === 'sail' && !s.ghost).map((s) => dist(s, f)), 99);
    const u = f.type === 'ombre' ? near / 5 : f.type === 'feu' ? 2 + near / 7 : 3 + near / 5;
    tasks.push({ u: u + (1 - skill) * 1.5, go: () => (f.dead ? null : f) });
  }
  const m = n.boss;
  if (m && (m.state === 'aim' || (m.state === 'swim' && m.t < 1.2))) {
    // Attire la charge sur un récif aligné.
    let best = null;
    for (const r of n.reefs) {
      const d = dist(r, m);
      if (d > 14 && d < 70 && (!best || d < dist(best, m))) best = r;
    }
    if (best) tasks.push({ u: m.state === 'aim' ? 0.2 : 3, go: () => best });
  }
  if (m && m.state === 'stun' && !m.burned) tasks.push({ u: 1, go: () => m });
  tasks.sort((a, b) => a.u - b.u);
  return tasks[0]?.go ?? null;
}

export const idle = () => () => ({ x: 0, y: 0, held: false, flash: false });

export function playNight(night, bot, limit = 420) {
  while (!night.over && night.time < limit) {
    night.step(STEP, bot(night));
    night.takeEvents();
  }
  return night;
}

export function playRun({ seed, skill, aspect = 0.5, maxNight = 7, botSeed = seed }) {
  const bot = makeBot(skill, botSeed);
  const rand = makeRng(seed ^ 77);
  let lives = MAX_LIVES;
  let combo = 0;
  let flash = 1;
  const owned = [];
  const log = [];
  let score = 0;
  for (let night = 1; night <= maxNight; night++) {
    const n = new Night({ seed, night, mods: modsFrom(owned), lives, combo, flash, bounds: boundsFor(aspect) });
    playNight(n, makeBot(skill, botSeed + night));
    log.push({ night, lost: n.lost, lives: n.lives, time: Math.round(n.time), over: n.over, weather: n.plan.weather, saved: n.saved });
    score += n.score;
    ({ lives, combo, flash } = n);
    if (n.over !== 'aube') return { won: false, night, log, score, owned };
    const picks = offer(seed, night, owned, lives, MAX_LIVES);
    const heal = lives <= 3 && picks.find((p) => p.heal);
    const pick = heal || rand.pick(picks);
    if (pick.heal) lives = Math.min(MAX_LIVES, lives + 1);
    else owned.push(pick.id);
    if (pick.id === 'huile') flash += 1;
  }
  return { won: true, night: maxNight, log, score, owned };
}
