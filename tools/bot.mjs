// Joueurs automatiques : ils servent à mesurer la difficulté, pas à bien jouer.
import { Night, STEP, PORT, boundsFor, MAX_LIVES } from '../js/sim.js';
import { modsFrom, offer } from '../js/upgrades.js';
import { answer, settle, twistOf, visitFor } from '../js/visitors.js';
import { windLives, windMods, windTwist } from '../js/winds.js';
import { KEEPERS } from '../js/keepers.js';
import { newRush, rushOffer, rushStage } from '../js/rush.js';
import { ahead, landed, newTour, phase, sail, settleMeeting, stopOf, stopSeed, take, tourLives, tourMods, tourOffer, tourTwist, work } from '../js/tour.js';
import { airLeft } from '../js/sky.js';
import { tipOf } from '../js/bosses.js';
import { flip } from '../js/mirror.js';
import { makeRng } from '../js/rng.js';
import { wisp } from '../js/veillee.js';
import { along } from '../js/channel.js';
import { hullsOf } from '../js/encounters.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Étape suivante sur la route du port, en contournant l'île. Une épreuve peut imposer un détour.
function waypoint(s, n) {
  const detour = DETOURS[n.trial?.id]?.(s, n);
  if (detour) return detour;
  const toPort = Math.atan2(PORT.y - s.y, PORT.x - s.x);
  const d = dist(s, PORT);
  const f = -s.x * Math.cos(toPort) - s.y * Math.sin(toPort);
  const lat = Math.abs(-s.x * Math.sin(toPort) + s.y * Math.cos(toPort));
  if (f > 0 && f < d && lat < 15) return { x: (s.x >= 0 ? 1 : -1) * 21, y: s.y < -6 ? -2 : 14 };
  return PORT;
}

// Ce qu'un joueur comprend en lisant la consigne d'une épreuve.
const DETOURS = {
  passe(s) {
    const r = Math.hypot(s.x, s.y);
    if (r < 24) return null;
    const a = Math.atan2(s.y, s.x);
    const off = Math.atan2(Math.sin(-Math.PI / 2 - a), Math.cos(-Math.PI / 2 - a));
    if (Math.abs(off) < 0.18) return { x: 0, y: -20 };
    const next = a + Math.sign(off) * Math.min(0.5, Math.abs(off));
    return { x: Math.cos(next) * 35, y: Math.sin(next) * 35 };
  },
  // On attend la marée en tournant au large.
  gue(s, n) {
    const r = Math.hypot(s.x, s.y);
    const { phase, t, level } = n.tide;
    if (r < 24 || r > 42 || (phase === 'haute' && t > (r - 24) / 6) || (phase === 'flot' && level > 0.3)) return null;
    const a = Math.atan2(s.y, s.x) + 0.5;
    return { x: Math.cos(a) * 38, y: Math.sin(a) * 38 };
  },
  porte: (s, n) => (Math.hypot(s.x, s.y) > 24 ? n.gates[0] : null),
  // Pas assez d'air pour finir la route : on passe d'abord par une cheminée, celle qui rapproche du port.
  froide(s, n) {
    if (!s.air || s.vent || airLeft(n, s) * s.speed > dist(s, PORT) * 1.25 + 6) return null;
    return n.vents.filter((v) => dist(v, s) < airLeft(n, s) * s.speed + 4).sort((a, b) => dist(a, PORT) + dist(a, s) * 0.5 - dist(b, PORT) - dist(b, s) * 0.5)[0] ?? null;
  },
  brise: (s, n) => n.ice.filter((o) => o.r > 1.6 && Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh).sort((a, b) => dist(a, s) - dist(b, s))[0] ?? { x: 0, y: -30 },
  ordre: (s, n) => (s.order > n.due && dist(s, PORT) < 22 ? { x: s.x * 2, y: s.y * 2 } : null),
};

// Un joueur voit les tourbillons et passe à côté.
function around(n, s, t) {
  const h = Math.atan2(t.y - s.y, t.x - s.x);
  for (const p of n.pools.concat(n.mires.map((o) => ({ ...o, r: o.r * 1.25 })))) {
    const f = (p.x - s.x) * Math.cos(h) + (p.y - s.y) * Math.sin(h);
    const lat = (p.x - s.x) * Math.sin(h) - (p.y - s.y) * Math.cos(h);
    if (f < -2 || f > Math.min(26, dist(s, t)) || Math.abs(lat) > p.r * 0.8) continue;
    const side = lat > 0 ? 1 : -1;
    return { x: p.x - Math.sin(h) * side * p.r * 1.1, y: p.y + Math.cos(h) * side * p.r * 1.1 };
  }
  return t;
}

const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Le moment d'utiliser le pouvoir du gardien.
function wantsPower(n) {
  if (n.busy) return false;
  const near = n.ships.filter((s) => n.prey(s) && s.danger < 1.4 && !s.lit).length;
  const foes = n.foes.filter((f) => f.type !== 'feu').length;
  switch (n.keeper.power) {
    case 'Rappel': return near >= 1 && n.ships.filter((s) => n.prey(s) && s.entered && !s.lit).length >= 2;
    case 'Fusée': return !n.flare && n.beam.held && (foes >= 1 || near >= 1);
    case 'Harpon': return n.foes.some((f) => !['phalene', 'feu'].includes(f.type)) || !!n.boss;
    case 'Traversée': return near >= 1 && n.ships.some((s) => n.prey(s) && s.danger < 0.7 && !s.lit);
    case 'Nuit suspendue': return foes + near >= 2;
    case 'Grand feu': return n.beam.held && (near >= 1 || foes >= 2);
    case 'Mouillage': return n.ships.some((s) => n.prey(s) && s.danger < 0.9 && !s.lit);
    case 'Ceintures de liège': return n.ships.filter((s) => n.prey(s) && !s.belted).length >= 3 || (near >= 1 && !n.ships.some((s) => s.belted));
    case 'Filet': return !n.net && n.beam.held && n.foes.some((f) => f.type !== 'phalene' && dist(f, n.beam) < 13);
    case 'À rebours': return n.ships.some((s) => s.toll && s.state === 'sink');
    case 'Abordage': return n.beam.held && [...n.foes, ...(n.boss && n.boss.state !== 'dead' ? [n.boss] : [])].some((f) => Math.abs(wrapPi(Math.atan2(f.y, f.x) - n.beam.a)) * Math.hypot(f.x, f.y) < 6);
    default: return foes + near >= 3 && !(n.boss && n.boss.state === 'charge');
  }
}

// skill 0 = débutant (lent, imprécis), 1 = habitué.
// `mates` : ce que chacun vise, quand deux robots jouent ensemble.
export function makeBot(skill, seed = 1, mates = [], me = 0) {
  const rand = makeRng(seed);
  const think = 0.65 - 0.4 * skill;
  const noise = 3.4 - 2.4 * skill;
  let next = 0;
  let job = null;
  let calm = 0;
  let err = { x: 0, y: 0 };
  return (n) => {
    if (n.time >= next) {
      next = n.time + think * (0.7 + rand() * 0.6);
      err = { x: (rand() - 0.5) * noise * 2, y: (rand() - 0.5) * noise * 2 };
      const task = choose(n, skill, mates[1 - me]);
      mates[me] = task?.on;
      job = task?.go;
      calm = task?.u ?? 99;
    }
    const flash = !me && n.flash >= 1 && skill > 0.2 && wantsPower(n);
    if (!job) return { x: 0, y: 0, held: false, flash };
    // L'huile est comptée : rien ne presse, on éteint.
    if (n.trial?.oil && calm > 4.5) return { x: 0, y: 0, held: false, flash };
    const p = job(n);
    if (!p) return { x: 0, y: 30, held: true, flash };
    const side = n.trial?.mirrored ? -1 : 1;
    return { x: side * (p.x + err.x), y: side * (p.y + err.y), held: true, flash };
  };
}

// Deux robots sur la même sortie : chacun son faisceau, jamais la même cible.
export function makeDuo(skill, seed = 1) {
  const mates = [];
  const [one, two] = [0, 1].map((me) => makeBot(skill, seed + me * 101, mates, me));
  return (n) => ({ ...one(n), mate: two(n) });
}

function choose(n, skill, taken) {
  const tasks = [];
  for (const s of n.ships) {
    if (s.state !== 'sail') continue;
    if (s.ahead && n.ships.some((o) => o.id === s.ahead && o.state === 'sail')) continue;
    if (s.ghost) {
      tasks.push({ on: s, u: 6 + dist(s, PORT) * 0.12, go: () => (s.state === 'sail' ? s : null) });
      continue;
    }
    const w = waypoint(s, n);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(w.y - s.y, w.x - s.x) - s.h), Math.cos(Math.atan2(w.y - s.y, w.x - s.x) - s.h)));
    let u = Math.min(s.danger, 12) + (off < 0.12 && s.danger > 6 ? 14 : 0);
    if (s.raft) u = 5;
    if (s.lit) u -= 2.2;
    if (!s.entered) u += 6;
    // Un navire qui redescend passe avant ceux qui volent encore bien.
    if (s.mail) u -= 1.5;
    if (s.air && !s.lit) u = Math.min(u, 2.5 + (s.air.glide ? 9 : s.alt * 6) - s.fog);
    // Un navire qui suit de vraies traces se débrouille.
    if (s.track && !s.fooled && s.danger > 3) u += 9;
    if (s.stuck) u = 1;
    // Un ressort presque vide : quelques secondes d'avance suffisent.
    if (s.spring !== null && !s.lit && !s.forever && s.entered) u = Math.min(u, 1.2 + s.spring * 13);
    if (s.held) {
      const f = n.foes.find((k) => k.id === s.held);
      tasks.push({ on: f, u: 1.5, go: () => (f && !f.dead ? f : null) });
      continue;
    }
    if (s.bite > 0) u = 0.5;
    const bomb = n.bombs.find((b) => dist(b, { x: s.x + Math.cos(s.h) * s.v * b.t, y: s.y + Math.sin(s.h) * s.v * b.t }) < b.r + 2.5);
    if (bomb && skill >= 0) {
      // S'écarte de la bombe annoncée, du côté où il est déjà.
      const side = Math.sin(Math.atan2(bomb.y - s.y, bomb.x - s.x) - s.h) > 0 ? -1 : 1;
      tasks.push({ on: s, u: bomb.t * 0.8, go: () => (s.state === 'sail' && bomb.t > 0 ? { x: s.x + Math.cos(s.h + side * 1.4) * 6, y: s.y + Math.sin(s.h + side * 1.4) * 6 } : null) });
      continue;
    }
    if (s.frozen > 0) {
      tasks.push({ on: s, u: 7 - s.cold * 0.7 - (s.lit ? 2 : 0), go: () => (s.state === 'sail' && s.frozen > 0 ? s : null) });
      continue;
    }
    tasks.push({
      on: s,
      u,
      go: () => {
        if (s.state !== 'sail') return null;
        const t = around(n, s, waypoint(s, n));
        const a = Math.atan2(t.y - s.y, t.x - s.x);
        const lead = Math.min(n.beam.R * 0.72, dist(s, t));
        return { x: s.x + Math.cos(a) * lead, y: s.y + Math.sin(a) * lead };
      },
    });
  }
  for (const f of n.foes) {
    if (f.type === 'phalene' || f.type === 'meduse' || (f.type === 'narval' && f.state === 'rush')) continue;
    if (f.type === 'pirate') {
      const near = Math.min(...n.ships.filter((s) => n.prey(s)).map((s) => dist(s, f)), 99);
      tasks.push({ on: f, u: near / 6 + (1 - skill) - (f.lit ? 1.5 : 0), go: () => (f.dead ? null : wreck(n, f)) });
      continue;
    }
    if (f.type === 'kraken' && f.state === 'bubble') continue;
    // Le double se dissipe quand on escorte celui qu'il imite. Il presse quand les deux se rapprochent.
    if (f.type === 'double') {
      const s = n.ships.find((o) => o.id === f.of);
      if (s && f.rise > 0.5) tasks.push({ on: f, u: Math.min(5, Math.abs(s.x) / 7) + (1 - skill) * 1.5, go: () => (f.dead ? null : s) });
      continue;
    }
    // Le gerris : seul le reflet le brûle, il faut donc éclairer en face de lui.
    if (f.type === 'gerris') {
      const near = Math.min(...n.ships.filter((s) => n.prey(s)).map((s) => dist(s, f)), 99);
      tasks.push({ on: f, u: near / 6 + 0.6 + (1 - skill) * 1.5, go: () => (f.dead ? null : flip(f)) });
      continue;
    }
    if (f.type === 'marteau') {
      if (f.state === 'cogne') tasks.push({ on: f, u: 0.9 + (1 - skill) * 1.5, go: () => (f.dead || f.state !== 'cogne' ? null : f) });
      continue;
    }
    // L'aimant et les souris pressent quand ils tiennent quelqu'un. Le coucou ne craint la lumière que porte ouverte.
    if (f.type === 'coucou') {
      if (f.state !== 'ferme') tasks.push({ on: f, u: 0.9 + (1 - skill), go: () => (f.dead || f.state === 'ferme' ? null : f) });
      continue;
    }
    if (f.type === 'souris' && f.on) {
      tasks.push({ on: f, u: 0.7 + (1 - skill), go: () => (f.dead ? null : f) });
      continue;
    }
    if (f.type === 'murene' || f.type === 'tonnerre') {
      if (f.state === 'vise') tasks.push({ on: f, u: 0.8 + (1 - skill), go: () => (f.dead || f.state !== 'vise' ? null : f) });
      continue;
    }
    const near = Math.min(...n.ships.filter((s) => s.state === 'sail' && !s.ghost).map((s) => dist(s, f)), 99);
    const u = f.type === 'pie' ? (f.loot ? 2.5 : near / 6 + 1) : f.type === 'oubli' ? 3.5 + near / 7 : f.type === 'narval' ? 1 : f.type === 'ombre' || f.type === 'scorpion' || f.type === 'givre' || f.type === 'ermite' ? near / 5 : f.type === 'nimbe' ? (f.over ? 1.8 : near / 5 + 1) : f.type === 'mirage' ? 2.5 + near / 9 : f.type === 'feu' ? 2 + near / 7 : 3 + near / 5;
    tasks.push({ on: f, u: u + (1 - skill) * 1.5, go: () => (f.dead ? null : f) });
  }
  for (const o of n.stars) if (n.flash < n.mods.flashMax || n.trial?.goal) tasks.push({ on: o, u: 6, go: () => (o.t > 0 ? o : null) });
  // Une cloche prête rend service quand plusieurs navires avancent dans le noir.
  for (const o of n.bells) {
    const heard = n.ships.filter((s) => n.prey(s) && s.entered && !s.lit && s.guide <= 0 && dist(s, o) < 24).length;
    if (o.rest <= 0 && heard > 1) tasks.push({ on: o, u: 5 - heard + (1 - skill) * 2, go: () => (o.rest <= 0 ? o : null) });
  }
  // Une fêlure se recolle à la lumière ; celle qui barre une route passe d'abord.
  for (const c of n.cracks) {
    if (c.gold > 0) continue;
    const spot = c.pts.reduce((best, p) => {
      const d = Math.min(...n.ships.filter((s) => n.prey(s)).map((s) => dist(p, { x: s.x + Math.cos(s.h) * 8, y: s.y + Math.sin(s.h) * 8 })), 40);
      return d < best.d ? { p, d } : best;
    }, { p: c.pts[c.pts.length >> 1], d: 40 });
    tasks.push({ on: c, u: 3 + spot.d / 8 + (1 - skill) * 1.5 - (c.lit ? 1.5 : 0), go: () => (c.gold > 0 || !n.cracks.includes(c) ? null : spot.p) });
  }
  // La scaphandrière attend qu'on ait un moment.
  const dive = n.errand?.type === 'plongee' && n.errand.x !== undefined && !n.errand.done ? n.errand : null;
  if (dive) tasks.push({ on: dive, u: 5.5 - (dive.lit ? 1 : 0) + (1 - skill), go: () => (dive.done ? null : dive) });
  const m = n.boss;
  // Surprendre l'Ermite pendant que sa pince est en l'air.
  if (m?.type === 'ermitage' && m.state === 'leve') tasks.push({ on: m, u: 0.4 + (1 - skill) * 0.8, go: () => (m.state === 'leve' || m.state === 'stun' ? m : null) });
  // Regarder Barbe-d'Orage quand il charge son éclair : il se le prend.
  if (m?.type === 'nuee' && m.state === 'charge') tasks.push({ on: m, u: 0.3 + (1 - skill) * 0.9, go: () => (m.state === 'charge' || m.state === 'stun' ? m : null) });
  // Mille-Anneaux : dans les yeux quand il ouvre la gueule, sinon sur la queue.
  if (m?.type === 'ver' && m.state !== 'dead' && m.state !== 'fouit' && m.tail) {
    if (m.state === 'gueule') tasks.push({ on: m, u: 0.5 + (1 - skill) * 0.8, go: () => (m.state === 'gueule' ? m : null) });
    const seen = Math.abs(m.tail.x) < n.hw && Math.abs(m.tail.y) < n.hh;
    if (seen) tasks.push({ on: m, u: (m.state === 'noue' ? 1 : 2.6) + (1 - skill), go: () => (['dead', 'gueule', 'fouit'].includes(m.state) ? null : m.tail) });
  }
  // Narcisse : quand il s'arrête pour se regarder, la lumière et son reflet les touchent ensemble. Dans les yeux, ses ailes retombent.
  if (m?.type === 'narcisse' && (m.state === 'mire' || m.state === 'battement')) {
    const { state } = m;
    tasks.push({ on: m, u: (state === 'mire' ? 1.6 : 0.8) + (1 - skill), go: () => (m.state === state ? m : null) });
  }
  // Minuit : tenir la pointe d'une aiguille jusqu'à ce que son ressort lâche, puis brûler le cœur.
  if (m?.type === 'minuit' && m.state === 'marche') {
    const hand = m.hands.slice().sort((a, b) => b.strain - a.strain || dist(tipOf(a), n.beam) - dist(tipOf(b), n.beam))[0];
    if (hand.reach > 10) tasks.push({ on: hand, u: 2.4 + (1 - skill) - hand.strain * 1.4, go: () => (m.state === 'marche' ? tipOf(hand) : null) });
  }
  if (m?.type === 'minuit' && m.state === 'ouvert' && !m.burned) tasks.push({ on: m, u: 0.9, go: () => (m.state === 'ouvert' ? m : null) });
  for (const o of n.horses ?? []) if (o.t <= 0) tasks.push({ on: o, u: 5 + dist(o, n.beam) / 40, go: () => (o.t > 0 ? null : o) });
  if (m?.type === 'tour' && m.state === 'watch') {
    // Allume le brasier le plus éloigné du faisceau noir.
    const away = (f) => Math.abs(Math.atan2(Math.sin(Math.atan2(f.y - m.y, f.x - m.x) - m.a), Math.cos(Math.atan2(f.y - m.y, f.x - m.x) - m.a)));
    const next = n.fires.filter((f) => !f.on && f !== taken).sort((a, b) => away(b) - away(a))[0];
    if (next) tasks.push({ on: next, u: 2.4 + (1 - skill), go: () => (next.on ? null : next) });
  }
  if (m?.type === 'baleine' && m.state === 'dive' && m.t < 3) {
    // Attend la baleine sous un iceberg, sans le faire fondre trop tôt.
    const ice = n.ice.filter((o) => o.r > 1.9 && Math.hypot(o.x, o.y) > 21).sort((a, b) => dist(a, m) - dist(b, m))[0];
    if (ice) tasks.push({ on: m, u: 2.6, go: () => (ice.gone ? null : ice) });
  }
  if (m?.type === 'tortue' && m.state === 'erupt' && !m.burned) tasks.push({ on: m, u: 1.5, go: () => m });
  if (m?.type === 'leviathan' && (m.state === 'aim' || (m.state === 'swim' && m.t < 1.2))) {
    // Attire la charge sur un récif aligné.
    let best = null;
    for (const r of n.reefs) {
      const d = dist(r, m);
      if (d > 14 && d < 70 && (!best || d < dist(best, m))) best = r;
    }
    if (best) tasks.push({ on: m, u: m.state === 'aim' ? 0.2 : 3, go: () => best });
  }
  if (m && m.state === 'stun' && !m.burned) tasks.push({ on: m, u: 1, go: () => m });
  tasks.sort((a, b) => a.u - b.u);
  return tasks.find((t) => t.on !== taken) ?? null;
}

// Mène un pirate sur l'écueil le plus proche.
function wreck(n, f) {
  const rock = n.reefs.concat(n.boss?.type === 'tortue' && n.boss.state !== 'dead' ? [n.boss] : [])
    .sort((a, b) => dist(a, f) - dist(b, f))[0] ?? { x: 0, y: 0 };
  const a = Math.atan2(rock.y - f.y, rock.x - f.x);
  const lead = Math.min(n.beam.R * 0.72, dist(rock, f));
  return { x: f.x + Math.cos(a) * lead, y: f.y + Math.sin(a) * lead };
}

export const idle = () => () => ({ x: 0, y: 0, held: false, flash: false });

export function playNight(night, bot, limit = 420) {
  while (!night.over && night.time < limit) {
    night.step(STEP, bot(night));
    night.takeEvents();
  }
  return night;
}

// Une épreuve, avec ce que le jeu lui donne.
export function trialNight(t, aspect = 0.5) {
  return new Night({ seed: t.seed, night: t.duel ? 7 : 4, sea: t.sea, keeper: t.keeper, trial: t, mods: modsFrom(t.owned, KEEPERS[t.keeper]), lives: t.lives, maxLives: t.lives, bounds: boundsFor(aspect) });
}

export function playRun({ seed, skill, sea = 'cap', keeper = 'rosalie', art = false, aspect = 0.5, maxNight = 7, botSeed = seed, deals = null, duo = false, force = 0 }) {
  const ctx = { maxLives: windLives(KEEPERS[keeper].lives ?? MAX_LIVES, force) };
  const rand = makeRng(seed ^ 77);
  const run = { seed, sea, keeper, art, night: 1, lives: ctx.maxLives, combo: 0, flash: 1, score: 0, owned: [], pact: null, duo };
  const log = [];
  const visits = [];
  for (; run.night <= maxNight; run.night++) {
    const { night } = run;
    const twist = twistOf(run);
    const mods = modsFrom(run.owned, KEEPERS[keeper]);
    twist?.mods?.(mods);
    windMods(mods, force);
    const n = new Night({ ...run, mods, twist: windTwist(twist, force), maxLives: ctx.maxLives, bounds: boundsFor(aspect) });
    playNight(n, (duo ? makeDuo : makeBot)(skill, botSeed + night));
    log.push({ night, lost: n.lost, lives: n.lives, time: Math.round(n.time), over: n.over, weather: n.plan.weather, saved: n.saved, causes: n.causes });
    run.score += n.score;
    [run.lives, run.combo, run.flash] = [n.lives, n.combo, n.flash];
    if (n.over !== 'aube') return { won: false, night, log, visits, score: run.score, owned: run.owned };
    const back = settle(run, n);
    for (let k = (back?.extra ?? 0) + (n.prize ? 1 : 0); k >= 0; k--) {
      const picks = offer(seed + k * 77, night, run.owned, run.lives, ctx.maxLives, sea, duo);
      const pick = (run.lives <= 3 && picks.find((p) => p.heal)) || rand.pick(picks);
      if (pick.heal) run.lives = Math.min(ctx.maxLives, run.lives + 1);
      else run.owned.push(pick.id);
      if (pick.id === 'huile') run.flash += 1;
    }
    // `deals` : accepte ou refuse le marché du visiteur. Sans elle, personne ne frappe.
    const visit = deals && visitFor(run, ctx);
    if (visit && answer(run, visit, deals(visit, run) ? 0 : 1, ctx)) visits.push([night, visit.deal]);
  }
  return { won: true, night: maxNight, log, visits, score: run.score, owned: run.owned };
}

// La Grande Veille, du premier maître au dernier.
export function playRush({ seed, skill, keeper = 'rosalie', aspect = 0.5 }) {
  const maxLives = KEEPERS[keeper].lives ?? MAX_LIVES;
  const rand = makeRng(seed ^ 99);
  const run = newRush(seed, keeper, maxLives);
  const pick = () => {
    const picks = rushOffer(run, maxLives);
    const card = (run.lives <= 3 && picks.find((p) => p.heal)) || rand.pick(picks);
    if (card.heal) run.lives = Math.min(maxLives, run.lives + 1);
    else run.owned.push(card.id);
    if (card.id === 'huile') run.flash += 1;
  };
  for (; run.dawn.kit > 0; run.dawn.kit--) pick();
  for (;;) {
    const n = new Night({ ...run, mods: modsFrom(run.owned, KEEPERS[keeper]), maxLives, bounds: boundsFor(aspect) });
    playNight(n, makeBot(skill, seed + run.stage));
    const end = rushStage(run, n);
    if (end !== 'suite') return { ...run, won: end === 'gagne' };
    pick();
  }
}

// Une Tournée entière. `choose(stops, run)` choisit la route ; au hasard sinon.
export function playTour({ seed, skill, keeper = 'rosalie', aspect = 0.5, seas = ['cap', 'glace', 'feu'], force = 0, choose = null, finds = [] }) {
  const base = KEEPERS[keeper].lives ?? MAX_LIVES;
  const rand = makeRng(seed ^ 55);
  const run = newTour(seed, keeper, windLives(base, force), seas, force);
  if (finds.length) Object.assign(run.tour, { finds: finds.slice(), pick: null });
  const max = () => tourLives(windLives(base, force), run);
  const log = [];
  for (;;) {
    const now = phase(run);
    if (now === 'nuit') {
      const pact = twistOf(run);
      const mods = tourMods(modsFrom(run.owned, KEEPERS[keeper]), run);
      pact?.mods?.(mods);
      windMods(mods, force);
      if (run.tour.finds.includes('casquette')) run.flash = mods.flashMax;
      const n = new Night({ ...run, seed: stopSeed(run), mods, twist: windTwist(tourTwist(pact, run), force), maxLives: max(), bounds: boundsFor(aspect) });
      playNight(n, makeBot(skill, seed + run.tour.path.length));
      const { kind, sea, row, weather } = stopOf(run);
      log.push({ row, kind, sea, weather, lost: n.lost, lives: n.lives, time: Math.round(n.time), over: n.over });
      const back = settle(run, n);
      const end = landed(run, n, max(), (back?.extra ?? 0) + (n.prize ? 1 : 0));
      if (end !== 'suite') return { ...run, won: end === 'gagne', log, row };
    } else if (now === 'trouvaille') take(run, rand.pick(run.tour.pick));
    else if (now === 'aube') {
      const picks = tourOffer(run, max());
      const card = (run.lives <= 3 && picks.find((p) => p.heal)) || rand.pick(picks);
      if (card.heal) run.lives = Math.min(max(), run.lives + 1);
      else run.owned.push(card.id);
      if (card.id === 'huile') run.flash += 1;
      if (run.dawn.extra > 1) run.dawn.extra -= 1;
      else run.dawn = null;
    } else if (now === 'visite') {
      const { visit } = run;
      run.visit = null;
      answer(run, visit, rand() < 0.5 ? 0 : 1, { maxLives: max() });
    } else if (now === 'rencontre') {
      for (const i of rand.shuffle([0, 1, 2])) if (settleMeeting(run, i, max())) break;
      run.tour.meeting = null;
    } else if (now === 'escale') {
      if (!(run.lives <= max() - 2 && work(run, 'reparer', max())) && !work(run, 'acheter', max()) && !work(run, 'forger', max())) work(run, 'reparer', max()) || (run.tour.port = null);
    } else {
      const stops = ahead(run);
      sail(run, (choose?.(stops, run) ?? rand.pick(stops)).id, (r) => visitFor(r, { maxLives: max() }, true));
    }
  }
}

// Mène chaque maître à sa marque, puis calme ceux qui gigotent. `lag` : secondes avant de réagir.
export function makeFamilyBot(lag = 0) {
  let light = { x: 0, y: 40, held: false };
  let next = 0;
  const seen = new Map();
  return (n) => {
    if (n.time < next) return light;
    next = n.time + 0.1;
    const { act } = n.tale;
    if (act === 'douze') {
      const m = n.friends.find((o) => o.type === 'minuit');
      return (light = { held: true, x: m.x, y: m.y });
    }
    if (act === 'pose') {
      const itchy = n.friends.filter((m) => m.itch > 0).sort((a, b) => a.itch - b.itch);
      for (const m of itchy) if (!seen.has(m.id)) seen.set(m.id, n.time);
      const m = itchy.find((o) => n.time - seen.get(o.id) >= lag);
      return (light = m ? { held: true, x: m.x, y: m.y } : { ...light, held: false });
    }
    const m = n.friends.find((o) => o.state === 'attend') ?? n.friends.find((o) => o.state === 'vient' && Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh);
    if (!m) return (light = { ...light, held: false });
    const h = n.safeHeading(m, Math.atan2(m.berth.y - m.y, m.berth.x - m.x), 20, [{ x: 0, y: 0, r: 16 }]);
    const [c, s] = [Math.cos(h) * 6, Math.sin(h) * 6];
    if (m.type === 'nuee') light = { held: true, x: m.x - c, y: m.y - s };
    else if (m.type === 'narcisse') light = { held: true, x: -(m.x + c), y: m.y + s };
    else light = { held: true, x: m.x + c, y: m.y + s };
    return light;
  };
}

// Joue la nuit du retour : mène les navires au port et les maîtres à leur place, puis touche les veilleurs.
export function makeTaleBot() {
  let light = { x: 0, y: 40, held: false };
  let next = 0;
  return (n) => {
    if (n.time < next) return light;
    next = n.time + 0.1;
    const inside = (o) => Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh;
    const lead = (o, to) => {
      const h = n.safeHeading(o, Math.atan2(to.y - o.y, to.x - o.x), 20, [{ x: 0, y: 0, r: 12 }]);
      return { held: true, x: o.x + Math.cos(h) * 6, y: o.y + Math.sin(h) * 6 };
    };
    const ship = n.ships.find((s) => s.state === 'sail' && inside(s));
    const friend = n.friends.find((m) => (m.state === 'vient' || m.state === 'attend') && inside(m));
    const dark = n.tale.act === 'noir' && n.vigil.find((f) => !f.lit);
    if (dark) {
      const it = dark.friend ? n.friends.find((m) => m.type === dark.who) : dark.ship;
      light = { held: true, x: it.x, y: it.y };
    } else if (ship) light = lead(ship, PORT);
    else if (friend) light = lead(friend, friend.berth);
    else light = { ...light, held: false };
    return light;
  };
}

// Suit le feu follet avec un peu de retard, et tremble un peu.
export function makeSongBot({ lag = 0.1, shake = 0 } = {}) {
  const seen = [];
  return (n) => {
    const p = wisp(n);
    seen.push({ t: n.time, x: p.x, y: p.y });
    while (seen.length > 1 && seen[1].t <= n.time - lag) seen.shift();
    const wave = (k) => Math.sin(n.time * 3.1 * k + k) * shake;
    return { x: seen[0].x + wave(1), y: seen[0].y + wave(1.37), held: true, flash: false };
  };
}

// À la barre : on essaie en pensée quelques coups de barre, et l'on garde celui qui mène au but sans rien toucher.
// `sight` : à quelle distance un rocher non éclairé se devine. `lag` : secondes avant de réagir. `greedy` : on va aux bouées.
export function makeHelmBot({ sight = 22, greedy = true, seed = 1, lag = 0.2, love = 1 } = {}) {
  const rand = makeRng(seed);
  let [wander, wait, wheel] = [0, 0, 0];
  const queue = [];
  const plan = (n) => {
    const { helm, foes } = n;
    const { ship, path, buoys } = helm;
    const twin = helm.twin && ship.x < 0 ? -1 : 1;
    const closed = helm.twin && n.cracks.some((c) => c.pts[5].y < ship.y && Math.sign(c.pts[5].x) === twin);
    const hunted = foes.some((f) => f.hunts && !f.lit && dist(f, ship) < 34) && n.out < 0.5 && love < 2; // la lumière est le seul abri
    const pal = helm.meets.find((m) => m.state === 'la' && m.kind !== 'geant' && dist(m, ship) < 40 && m.y < ship.y + 2);
    const treat = !hunted && (pal || helm.herd?.find((r) => r.called && !r.got && !r.lost && dist(r, ship) < 34) || n.stars.find((o) => o.y < ship.y - 2 && dist(o, ship) < 26) || (greedy && buoys.find((b) => !b.passed && b.s > helm.s - 4 && b.s - helm.s < 30)));
    // Un géant coupe la route : on vise derrière sa poupe.
    const giant = helm.meets.find((m) => m.kind === 'geant' && m.state === 'la' && m.y < ship.y && ship.y - m.y < 62);
    const lane = [1, 2, 3].map((k) => along(path, helm.s + ship.v * 0.9 * k)).map((p) => ({ x: p.x * (closed ? -twin : twin), y: p.y })).map((p) => {
      if (!giant || Math.abs(p.y - giant.y) > 26) return p;
      const stern = giant.x + giant.side * (giant.v * ((ship.y - giant.y) / Math.max(6, ship.v)) - giant.liner.half - 8);
      return { x: giant.side > 0 ? Math.min(p.x, stern) : Math.max(p.x, stern), y: p.y };
    });
    const things = n.reefs.filter((r) => Math.abs(r.y - ship.y) < 46 && (r.seen > 0.3 || dist(r, ship) < sight)).map((r) => ({ x: r.x, y: r.y, r: r.r * 0.92 + 1.5, q: n.wheels[r.wheel] }))
      .concat(foes.filter((f) => !f.lit && !f.hunts).map((f) => ({ x: f.x, y: f.y, r: 5 })), n.ice.map((o) => ({ ...o, r: o.r + 1.8 })), n.pools.map((p) => ({ ...p, r: 5.5 })),
        n.bombs.map((b) => ({ x: b.x, y: b.y, r: b.r + 1.4, from: b.t - 0.3, to: b.t + 0.2 })), n.mires, n.cracks.flatMap((c) => c.pts.map((p) => ({ ...p, r: 3 }))), hullsOf(helm).filter((o) => Math.abs(o.y - ship.y) < 60).map((o) => ({ ...o, r: o.r + 1.8 })));
    let best = null;
    for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
      const turn = Math.sign(i) * Math.abs(i / 4) ** 1.2;
      let [x, y, h, spin, cost, close] = [ship.x, ship.y, ship.h, helm.spin, Math.abs(turn) * 0.8, 99];
      for (let k = 1; k <= 18; k++) {
        const t = k * 0.15;
        spin += ((k < 6 ? turn : j / 2) * 1.1 - spin) * 0.65;
        h += spin * 0.15;
        x += Math.cos(h) * ship.v * 0.15 + n.current.x * 0.15;
        y += Math.sin(h) * ship.v * 0.15;
        for (const o of things) {
          if (t < o.from || t > o.to) continue;
          let [ox, oy] = [o.x + (o.vx ?? 0) * t, o.y + (o.vy ?? 0) * t];
          if (o.q) {
            const a = Math.atan2(o.y - o.q.y, o.x - o.q.x) + o.q.speed * t;
            [ox, oy] = [o.q.x + Math.cos(a) * o.q.reach, o.q.y + Math.sin(a) * o.q.reach];
          }
          const gap = Math.hypot(ox - x, oy - y) - o.r;
          if (gap < 0) cost += (3 - t) * 30;
          else if (gap < 1.2) cost += (1.2 - gap) * 2;
        }
        if (treat) close = Math.min(close, Math.hypot(treat.x - x, treat.y - y));
        if (k % 6 === 0) cost += Math.hypot(lane[k / 6 - 1].x - x, lane[k / 6 - 1].y - y) * (hunted ? 0.9 : 0.4);
      }
      if (treat) cost += Math.max(0, close - 3) * 1.6 * love;
      if (!best || cost < best.cost) best = { cost, turn };
    }
    return best.turn;
  };
  return (n, dt = 1 / 60) => {
    const { helm, foes } = n;
    wander += (rand.range(-1, 1) - wander) * Math.min(1, dt * 1.5);
    if ((wait -= dt) <= 0) {
      wait = 0.1;
      queue.push({ at: n.time + lag, turn: helm.act === 'mer' ? plan(n) : 0 });
    }
    while (queue.length && queue[0].at <= n.time) wheel = queue.shift().turn;
    const lost = !helm.ship.lit && (n.out > 0.5 || (helm.light.mode === 'chasse' && foes.some((f) => f.hunts && dist(f, helm.ship) < 18)));
    return { x: Math.max(-1, Math.min(1, wheel + wander * 0.15)), y: 0, held: true, flash: lost && n.flash >= 1 };
  };
}

// « À quatre mains » : le même barreur, et un second robot à la lumière. Il brûle ce qui approche, sinon il éclaire la route.
export function makePairBot({ calm = 0.25, watch = 46, ...rest } = {}) {
  const steer = makeHelmBot(rest);
  let [t, at] = [0, null];
  return (n, dt = 1 / 60) => {
    const { helm, foes } = n;
    const { ship } = helm;
    if ((t -= dt) <= 0 || !at) {
      t = calm;
      const foe = foes.filter((f) => f.type !== 'narval' && dist(f, ship) < watch).sort((a, b) => dist(a, ship) - dist(b, ship))[0];
      const ahead = along(helm.path, helm.s + 11);
      at = foe ? { x: foe.x, y: foe.y } : { x: ahead.x * (helm.twin && ship.x < 0 ? -1 : 1), y: ahead.y };
    }
    const input = steer(n, dt);
    return { ...input, flash: n.flash >= 1 && foes.filter((f) => f.hunts && dist(f, ship) < 12).length > 1, mate: { ...at, held: true, flash: false } };
  };
}
