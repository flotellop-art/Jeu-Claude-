// L'image de « La photo de famille » : huit maîtres en place, ou presque.
import { TAU } from './space.js';
import { ITCH, STROKE, TIMER, mirrored } from './family.js';
import { firework } from './galas.js';
import { arc } from './gearview.js';
import { CALM, GIFT, drawBerth, handsAt, syncFriends } from './sleepers.js';
import { CREAM, DANGER, GOLD, WARM } from './fx.js';

const SILVER = [0.82, 0.88, 1];
const SOUTH = Math.PI / 2;
const spread = (k) => (Math.random() - 0.5) * k;
const some = (rate, dt) => Math.random() < rate * dt;

// L'heure que montre Minuit, en minutes après onze heures.
export function clockAt(tale) {
  if (tale.act === 'place') return 36 + tale.placed * 2;
  if (tale.act === 'pret') return 54;
  if (tale.act === 'pose') return 55 + (1 - tale.left / TIMER) * 3;
  if (tale.act === 'clic') return 58;
  return tale.act === 'douze' ? 59 + tale.strokes / 12 : 60;
}

// Un geste qui s'ouvre et se ferme en douceur : `o` garde où il en est.
const ease = (o, key, on, speed) => (o[key] = (o[key] ?? 0) + ((on ? 1 : 0) - (o[key] ?? 0)) * speed);

// Pris sur le fait, chacun fait ce qu'il sait faire.
const CAUGHT = {
  leviathan: (m) => ({ x: m.x * 0.7, y: m.y + 13, h: SOUTH, trail: [{ x: m.x, y: m.y }, ...m.trail] }),
  baleine: () => ({ state: 'dive' }),
  tortue: () => ({ state: 'erupt', burned: false, lit: false }),
  ermitage: () => ({ state: 'coquille' }),
  nuee: () => ({ state: 'souffle', look: 0.7 }),
  ver: (m) => ({ state: 'gueule', t: 0.4, aim: { x: m.x, y: m.y + 9 } }),
};
function dress(m, o, { tale }) {
  const look = { ...CALM[m.type](m), ...(m.moved ? CAUGHT[m.type]?.(m) : {}) };
  // De côté, comme tous les crabes.
  if (m.type === 'ermitage' && m.state !== 'pose') look.h = m.h + SOUTH;
  if (m.type === 'narcisse') {
    look.wing = ease(o, 'spread', m.moved, 0.12);
    look.up = look.wing * 0.2;
  }
  if (m.type === 'ver') look.under = m.under;
  if (m.type === 'minuit') Object.assign(look, { hands: handsAt(clockAt(tale)), open: ease(o, 'ajar', m.moved || (tale.act === 'douze' && m.lit) || tale.act === 'an', 0.14) });
  return look;
}

// Pour la photo, chacun prend la pose d'un coup.
export const settleDown = (w) => {
  for (const o of w.friends.values()) Object.assign(o, o.spread === undefined ? {} : { spread: Math.round(o.spread) }, o.ajar === undefined ? {} : { ajar: Math.round(o.ajar) });
};

export const famille = {
  draw(w, night, g, dt) {
    const t = w.time;
    const { tale } = night;
    syncFriends(w, night.friends.map((m) => (m.itch > 0 ? { ...m, x: m.x + Math.sin(t * 27) * 0.35, h: m.h + Math.sin(t * 19) * 0.09 } : m)), dt, (m, o) => dress(m, o, night));
    // Le premier matin se fête derrière tout le monde, au-dessus de la mer.
    if (tale.act === 'an' && tale.t < 7.5 && some(4.5, dt)) firework(w, undefined, [spread(110), 34 + Math.random() * 26, -18 - Math.random() * 45], 1.5 + Math.random() * 0.8);
    if (w.candid) return;
    for (const m of night.friends) {
      const waiting = m.state === 'vient' || m.state === 'attend';
      if (waiting) drawBerth(w, m);
      if (m.itch > 0) {
        // Le temps qui reste pour le calmer se vide autour de lui.
        const left = m.itch / ITCH;
        w.glow.put(m.x, 0.9, m.y, 9 + Math.sin(t * 16) * 0.5, left < 0.4 ? DANGER : CREAM, 0.9, 2);
        arc(w, m.x, m.y, 10.6, -SOUTH, -SOUTH + TAU * left, 0.42, left < 0.4 ? DANGER : GOLD, 0.95, 0.7);
        w.star(m.x, 17, m.y, 3 + Math.sin(t * 18) * 0.5, t * 2.4, 0.95);
      }
    }
    // La lumière que suit Narcisse n'est pas celle du phare : c'est son reflet.
    const shy = night.friends.find((m) => m.type === 'narcisse');
    if (shy && (shy.state === 'vient' || shy.state === 'attend') && night.beam.held) {
      const r = mirrored(night.beam);
      w.glow.put(r.x, 0.8, r.y, night.beam.R, SILVER, 0.9, 2);
      w.glow.put(r.x, 0.8, r.y, night.beam.R * 1.15, SILVER, 0.5);
      w.addSeaGlow(r.x, r.y, night.beam.R * 1.5, 1, SILVER);
      if (some(14, dt)) w.spark(r.x + spread(night.beam.R), 1, r.y + spread(night.beam.R), CREAM);
    }
    if (tale.act === 'douze') {
      const m = night.friends.find((o) => o.type === 'minuit');
      w.star(m.x, 23, m.y, 3 + Math.sin(t * 8) * 0.4, t, m.lit ? 0.5 : 0.95);
      w.glow.put(m.x, 0.8, m.y, 9.4, m.lit ? GOLD : CREAM, 0.6 + 0.3 * Math.sin(t * 6), 2);
      arc(w, m.x, m.y, 11, -SOUTH, -SOUTH + (TAU * (tale.strokes + tale.ring / STROKE)) / 12, 0.45, GOLD, 0.95, 0.7);
    }
  },
  handle(w, g, e, night) {
    const color = GIFT[e.who]?.[0] ?? WARM;
    if (e.type === 'marque') {
      w.ring(e.x, e.y, GOLD, 3, 13, 1.2);
      for (let i = 0; i < 16; i++) w.spark(e.x + spread(8), 3, e.y + spread(8), i % 2 ? GOLD : color);
    } else if (e.type === 'gigote') w.ring(e.x, e.y, CREAM, 6, 13, 0.6);
    else if (e.type === 'sage') {
      w.ring(e.x, e.y, color, 9, 3, 0.5);
      for (let i = 0; i < 8; i++) w.spark(e.x + spread(6), 4, e.y + spread(6), CREAM);
    } else if (e.type === 'bouge') w.ring(e.x, e.y, DANGER, 5, 16, 0.8);
    else if (e.type === 'plonge') for (let i = 0; i < 12; i++) w.splash(e.x + spread(5), e.y + spread(5), 1, 7);
    else if (e.type === 'cran-minuit') w.ring(e.x, e.y, GOLD, 3, 9, 0.5);
    else if (e.type === 'declic') w.flash = 1;
    else if (e.type === 'coup') {
      w.ring(e.x, e.y, GOLD, 4, 20, 1);
      const m = night.friends[(e.n - 1) % night.friends.length];
      firework(w, GIFT[m.type][0], [m.x, 22, m.y], 1.7);
    }
  },
};
