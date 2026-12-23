// La Mer de nuages : ici, les navires volent. La lumière chauffe leur air et les fait monter ; dans le noir, ils redescendent.
// Assez haut, ils passent au-dessus des pics ordinaires. Posés trop longtemps sur les nuages, ils s'y perdent.
import { ISLAND_R, PORT, dist } from './space.js';

export const OVER = 0.5; // au-dessus de cette altitude, un navire survole les pics ordinaires
export const SMOTHER = 4.5; // secondes à la surface des nuages avant d'y disparaître
export const VENT_R = 6.5; // rayon d'une colonne d'air chaud
const SAG = 0.155; // altitude perdue par seconde dans le noir
const RISE = 0.8; // altitude gagnée par seconde dans la lumière
const RAIN = 3.2; // sous la pluie d'un nimbe, on refroidit d'autant plus vite

const sagOf = (n, s) => (s.air.sag ?? SAG) * (n.plan.sky.cold ?? 1) * n.mods.sag;
export const aloft = (s) => s.air !== null && s.alt > OVER;

// Secondes de vol qu'il reste avant de redescendre au niveau des pics, puis avant de se perdre.
export const above = (n, s) => (s.air.glide || s.heat > 0 ? Infinity : (s.alt - OVER) / sagOf(n, s));
export const airLeft = (n, s) => (s.air.glide || s.heat > 0 ? 99 : s.alt / sagOf(n, s) + SMOTHER * n.mods.float - s.fog);

// L'altitude d'un navire. Renvoie vrai s'il s'est perdu dans les nuages.
export function stepAir(n, s, dt, seen) {
  const { air } = s;
  const wet = s.wet > 0;
  s.wet = Math.max(0, s.wet - dt);
  const vent = n.vents.find((v) => dist(v, s) < VENT_R);
  if (vent && s.vent !== vent.id) n.emit('colonne', { x: vent.x, y: vent.y, id: vent.id });
  s.vent = vent?.id ?? 0;
  // Dans une épreuve, la lumière ne réchauffe plus.
  s.heat = !wet && ((seen && !n.trial?.cool) || s.tow || vent) ? 1 : 0;
  if (s.heat) s.alt += (air.rise ?? RISE) * dt;
  else if (air.glide && !wet) s.alt += 0.16 * dt; // un avion remonte tout seul
  else if (!(s.guide > 0) || wet) s.alt -= sagOf(n, s) * (wet ? RAIN : 1) * dt;
  // Pris au-dessus d'un pic, il ne redescend qu'après l'avoir passé.
  if (s.over) s.alt = Math.max(s.alt, OVER);
  s.alt = Math.min(1, s.alt);
  if (s.alt > 0) {
    s.fog = Math.max(0, s.fog - dt * 2);
    return false;
  }
  s.alt = 0;
  if (s.fog === 0) n.emit('enfonce', { x: s.x, y: s.y, id: s.id });
  s.fog += dt;
  if (s.fog <= SMOTHER * n.mods.float) return false;
  n.sink(s, 'nuages');
  return true;
}

// Un coup d'aile le rabat sur les nuages. Une coque doublée l'encaisse.
export function knock(n, s, by) {
  s.bump = 1;
  if (s.hull > 0) {
    s.hull--;
    n.emit('choc', { id: s.id, x: s.x, y: s.y });
    return;
  }
  s.alt = Math.min(s.alt, 0.04);
  s.over = false;
  s.h += n.rand.range(-0.7, 0.7);
  n.emit('renverse', { id: s.id, x: s.x, y: s.y, from: { x: by.x, y: by.y } });
}

// Les colonnes d'air chaud : elles portent un navire sans lumière. Jamais sur le port ni contre un pic.
export function makeVents(n, count) {
  const { rand } = n;
  for (let i = 0; i < 600 && n.vents.length < count; i++) {
    const p = { x: rand.range(-n.hw + 9, n.hw - 9), y: rand.range(-n.hh + 11, n.hh - 11) };
    if (Math.hypot(p.x, p.y) < ISLAND_R + 14 || dist(p, PORT) < 22) continue;
    if (n.reefs.some((o) => dist(o, p) < o.r + 5) || n.vents.some((o) => dist(o, p) < 36)) continue;
    addVent(n, p);
  }
}
export const addVent = (n, p) => n.vents.push({ id: n.nextId++, x: p.x, y: p.y });

// Ciel de braise : une arrivée au port regonfle tous les autres.
export function updraft(n) {
  for (const s of n.ships) if (s.air && n.prey(s)) [s.alt, s.fog, s.wet] = [1, 0, 0];
  n.emit('regonfle');
}
