// Les merveilles qui agissent dans la nuit : `n` est la nuit en cours.
import { ISLAND_R, clamp, dist, steer, toward, wrap } from './space.js';
import { MONSTERS } from './monsters.js';

export const ECHO_WAIT = 3; // secondes entre un pouvoir et son écho
export const TOW_SPEED = 7.2;
export const LAMP_R = 13; // portée des petits phares
export const BURST_R = 13;
const TUG_SPEED = 13;
const QUAY = { x: 13, y: 15.5 };

// --- Le Vaillant, remorqueur du port ---------------------------------------------------

export const moored = () => ({ ...QUAY, h: 1.2, v: 0, r: 1.3, state: 'quai', rest: 4, ship: null });

const free = (n, s) => n.prey(s) && s.entered && !s.held && !s.frozen && !s.tow;

function release(t, state) {
  if (t.ship) t.ship.tow = false;
  [t.ship, t.state] = [null, state];
}

export function stepTug(n, dt) {
  const t = n.tug;
  if (t.state === 'quai') {
    t.v = 0;
    t.rest -= dt;
    if (t.rest > 0) return;
    // Le navire le plus menacé d'abord, et le plus proche à danger égal. Celui du faisceau a déjà son guide.
    const list = n.ships.filter((s) => free(n, s) && !s.lit && s.guide <= 0);
    const need = (s) => Math.min(s.danger, 12) + dist(s, t) * 0.05;
    t.ship = list.sort((a, b) => need(a) - need(b))[0] ?? null;
    if (!t.ship) return;
    t.state = 'va';
    n.emit('appareille', { x: t.x, y: t.y });
  }
  const s = t.ship;
  if (t.state === 'va') {
    if (!free(n, s)) return release(t, 'rentre');
    const ahead = Math.min(2.5, dist(s, t) / TUG_SPEED);
    sail(n, t, { x: s.x + Math.cos(s.h) * s.v * ahead, y: s.y + Math.sin(s.h) * s.v * ahead }, dt);
    if (dist(s, t) < s.r + 3) {
      t.state = 'tire';
      s.tow = true;
      n.emit('remorque', { x: s.x, y: s.y, id: s.id });
    }
  } else if (t.state === 'tire') {
    if (s.state !== 'sail' || s.held || s.frozen > 0) return release(t, 'rentre');
    // Le navire tient la route ; le remorqueur glisse devant lui, au bout de l'amarre.
    const lead = s.r * 2.2 + 6 + s.v * 0.2;
    const k = Math.min(1, dt * 5);
    t.x += (s.x + Math.cos(s.h) * lead - t.x) * k;
    t.y += (s.y + Math.sin(s.h) * lead - t.y) * k;
    t.h = steer(t.h, s.h, 3 * dt);
    t.v = s.v;
  } else {
    sail(n, t, QUAY, dt);
    if (dist(t, QUAY) < 1.5) [t.state, t.rest] = ['quai', 6];
  }
}

// Fait route vers un point en contournant les rochers.
function sail(n, t, goal, dt) {
  const far = dist(t, goal);
  const want = n.safeHeading(t, toward(t, goal), clamp(far, 3, 13), n.ahead);
  t.h = steer(t.h, want, 3.4 * dt);
  // Il ralentit dans les virages serrés et à l'arrivée.
  const v = Math.min(TUG_SPEED, 2.5 + far * 1.6) * (Math.abs(wrap(want - t.h)) > 0.9 ? 0.45 : 1);
  t.v += (v - t.v) * Math.min(1, dt * 4);
  t.x += Math.cos(t.h) * t.v * dt;
  t.y += Math.sin(t.h) * t.v * dt;
  const d = Math.hypot(t.x, t.y);
  if (d < ISLAND_R + 1.5) [t.x, t.y] = [(t.x / d) * (ISLAND_R + 1.5), (t.y / d) * (ISLAND_R + 1.5)];
}

// --- Chapelet de phares : chaque bouée éclaire autour d'elle ---------------------------

export function stepLamps(n, dt) {
  for (const lamp of n.reefs) {
    if (!lamp.buoy) continue;
    for (const reef of n.reefs) if (dist(reef, lamp) < LAMP_R + reef.r) reef.seen = 1;
    for (const s of n.ships) {
      if (s.state !== 'sail' || dist(s, lamp) > LAMP_R) continue;
      if (s.ghost) s.hp -= dt * n.burn * 0.5;
      else s.alert = Math.max(s.alert, 0.6);
    }
    for (const f of n.foes) {
      const kind = MONSTERS[f.type];
      if (kind.burns !== false && !kind.hidden?.(f) && dist(f, lamp) < LAMP_R) f.hp -= dt * n.burn * 0.5;
    }
  }
}

// --- Feux de la Saint-Jean -------------------------------------------------------------

export function burst(n, f) {
  n.emit('embrase', { x: f.x, y: f.y });
  for (const reef of n.reefs) if (dist(reef, f) < BURST_R + reef.r) reef.seen = 1;
  for (const s of n.ships) {
    if (s.state !== 'sail' || s === f || dist(s, f) > BURST_R) continue;
    if (s.ghost) s.hp -= 1.2;
    else s.alert = Math.max(s.alert, n.mods.alert);
  }
  for (const o of n.foes) if (!o.dead && o !== f && MONSTERS[o.type].burns !== false && dist(o, f) < BURST_R) o.hp -= 1.2;
}

// --- L'écho, la caisse des marins ------------------------------------------------------

export function stepEcho(n, dt) {
  if (n.echo <= 0 || (n.echo -= dt) > 0) return;
  // Il attend la fin du premier pouvoir, puis une cible s'il en faut une.
  if (n.busy || (n.keeper.again ?? n.keeper.use)(n) === false) n.echo = 0.2;
  else n.emit('eclat', { icon: n.keeper.icon, echo: true });
}

export function insure(n, s) {
  if (n.lives < n.maxLives) {
    n.lives++;
    n.emit('caisse', { x: s.x, y: s.y });
    return;
  }
  // Toutes les lanternes brillent déjà : la caisse verse une prime.
  const points = Math.round((500 * n.scoreMul) / 10) * 10;
  n.score += points;
  n.emit('caisse', { x: s.x, y: s.y, points });
}
