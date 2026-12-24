// La baie d'Ys : la marée, les toits de la ville engloutie et ses cloches. `n` est la nuit en cours.
// La mer reste haute, se retire, reste basse, remonte. À mer basse, les toits percent et coulent les navires.
import { ISLAND_R, PORT, clamp, dist } from './space.js';
import { MONSTERS } from './monsters.js';

export const FLOW = 5; // secondes pour monter ou descendre
const HIGH = 13;
const LOW = 14;
const DRY = 0.35; // sous ce niveau, les toits sont hors de l'eau
export const BELL_R = 26; // portée d'une cloche
const BELL_REST = 15; // secondes avant qu'elle puisse sonner de nouveau
const BELL_GUIDE = 5; // secondes pendant lesquelles les navires qui l'ont entendue rentrent seuls

// `level` : 1 à mer haute, 0 à mer basse. `t` : secondes avant de changer de phase.
export const makeTide = (plan, mods) => {
  const speed = plan.sky.tide ?? 1;
  const boss = !!plan.boss;
  return { phase: 'haute', level: 1, t: 9 / speed, high: (boss ? 7 : HIGH) / speed, low: ((boss ? 19 : LOW) * (plan.sky.low ?? 1) * mods.ebb) / speed };
};

const NEXT = { haute: 'jusant', jusant: 'basse', basse: 'flot', flot: 'haute' };

export function stepTide(n, dt) {
  const m = n.tide;
  m.t -= dt;
  if (m.phase === 'jusant') m.level = Math.max(0, m.t / FLOW);
  if (m.phase === 'flot') m.level = Math.min(1, 1 - m.t / FLOW);
  if (m.t <= 0) {
    m.phase = NEXT[m.phase];
    m.t = { haute: m.high, basse: m.low }[m.phase] ?? FLOW;
    m.level = { haute: 1, basse: 0 }[m.phase] ?? m.level;
    if (m.phase === 'jusant' || m.phase === 'flot') n.emit(m.phase);
    if (m.phase === 'jusant' && n.mods.carillon) chime(n);
  }
  const under = m.level > DRY;
  for (const r of n.reefs) {
    if (!r.roof || r.under === under) continue;
    r.under = under;
    if (!under) n.emit('toit', { x: r.x, y: r.y, id: r.id });
  }
}

// Les toits sur le point de percer : un équipage éclairé les voit bouillonner.
export const looming = (n) => (n.tide?.phase === 'jusant' ? n.reefs.filter((r) => r.under) : []);

// Des toits, plus larges que les récifs, jamais sur la route directe du port.
export function makeRoofs(n, count) {
  const { rand } = n;
  let made = 0;
  let gap = 11;
  for (let i = 1; i < 3000 && made < count; i++) {
    if (i % 400 === 0) gap -= 1.5;
    const r = rand.range(3.2, 4.6);
    const p = { x: rand.range(-n.hw + 8, n.hw - 8), y: rand.range(-n.hh + 9, n.hh - 9) };
    if (Math.hypot(p.x, p.y) < ISLAND_R + 11 + r || (p.y > 0 && Math.abs(p.x) < 9 + r && p.y < 34)) continue;
    if (n.reefs.some((o) => dist(o, p) < o.r + r + gap)) continue;
    addRoof(n, p.x, p.y, r);
    made++;
  }
}

export function addRoof(n, x, y, r) {
  return Object.assign(n.addReef(x, y, r), { roof: true, under: n.tide.level > DRY });
}

// --- Les cloches ---------------------------------------------------------------

export function makeBells(n, count) {
  const { rand } = n;
  for (let i = 0; i < 600 && n.bells.length < count; i++) {
    const p = { x: rand.range(-n.hw + 10, n.hw - 10), y: rand.range(-n.hh + 12, n.hh - 12) };
    if (Math.hypot(p.x, p.y) < ISLAND_R + 14 || dist(p, PORT) < 20) continue;
    if (n.reefs.some((o) => dist(o, p) < o.r + 6) || n.bells.some((o) => dist(o, p) < 40)) continue;
    addBell(n, p);
  }
}

export const addBell = (n, p) => n.bells.push({ id: n.nextId++, x: p.x, y: p.y, rest: 0, held: 0 });

export function stepBells(n, dt) {
  for (const o of n.bells) {
    o.rest = Math.max(0, o.rest - dt);
    o.held = o.rest <= 0 && n.lightOn(o) ? o.held + dt : 0;
    if (o.held > 0.4) ring(n, o);
  }
}

// Une cloche sonne : les navires autour retrouvent leur route, les monstres se figent.
function ring(n, o) {
  const reach = BELL_R * (n.mods.clapper > 1 ? 1.35 : 1);
  o.rest = BELL_REST / n.mods.clapper;
  o.held = 0;
  let heard = 0;
  for (const s of n.ships) {
    if (!n.prey(s) || dist(s, o) > reach) continue;
    s.guide = Math.max(s.guide, BELL_GUIDE);
    heard++;
  }
  for (const f of n.foes) {
    if (f.dead || dist(f, o) > reach) continue;
    f.stun = Math.max(f.stun, 2.5);
    MONSTERS[f.type].scare?.(n, f);
  }
  n.emit('cloche', { x: o.x, y: o.y, id: o.id, reach, heard });
}

// Le carillon d'Ys : toutes les cloches à la fois, pour toute la mer.
function chime(n) {
  for (const s of n.ships) if (n.prey(s)) s.guide = Math.max(s.guide, BELL_GUIDE);
  n.emit('carillon');
}

// --- Le chant des sirènes --------------------------------------------------------

export const SONG_R = 34;
const SONG_PULL = 10;

// Où le chant entraîne la lumière que l'on pointe vers `p`.
export function charm(n, p) {
  let { x, y } = p;
  for (const f of n.foes) {
    if (f.type !== 'sirene' || f.stun > 0 || f.song <= 0) continue;
    const d = Math.hypot(f.x - x, f.y - y);
    if (d > SONG_R || d < 0.01) continue;
    const k = clamp(SONG_PULL * f.song * (1 - d / SONG_R), 0, d) / d;
    x += (f.x - x) * k;
    y += (f.y - y) * k;
  }
  return { x, y };
}
