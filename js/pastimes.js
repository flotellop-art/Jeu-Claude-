// Trois imprévus qui se jouent : des moutons à rentrer, une boule à facettes à lancer, des réverbères à rallumer dans l'ordre.
// Les autres sont dans surprises.js ; `n` est la nuit en cours, et `n.fun` leur hasard à eux.
import { ISLAND_R, PORT, dist, toward, wrap } from './space.js';
import { lane, outside, reward, sail } from './oddkit.js';

// Un coin d'eau libre dans ce rectangle, loin des rochers. `score(p)` : le plus grand gagne.
function clearing(n, [x0, x1], [y0, y1], room, score) {
  const { fun } = n;
  let best = null;
  for (let i = 0; i < 60; i++) {
    const p = { x: fun.range(x0, x1), y: fun.range(y0, y1) };
    const rocks = Math.min(...n.reefs.concat(n.ice).map((r) => dist(r, p) - r.r), room);
    const value = score(p) + (rocks - room) * 6 - (Math.hypot(p.x, p.y) < ISLAND_R + room ? 200 : 0);
    if (!best || value > best.value) best = { ...p, value };
  }
  return { x: best.x, y: best.y };
}

// --- Les moutons -------------------------------------------------------------------------
// Il y a des moutons sur la mer. Ils ont peur de la lumière : on les pousse vers le port, sans leur courir après.

export const FLOCK = 5;
const SHY = 7; // à cette distance du faisceau, un mouton s'écarte
const HAY = 17; // de là, il sent le foin et rentre tout seul
const GRAZE = 46; // secondes avant que la bande s'en aille

export const moutons = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout', 'ciel', 'sable', 'miroir', 'meca'],
  start(n) {
    const { fun } = n;
    const meadow = clearing(n, [-n.hw + 12, n.hw - 12], [-4, n.hh - 12], 9, (p) => -Math.abs(dist(p, PORT) - 29) - (Math.abs(p.x) < 14 ? 12 : 0));
    const side = Math.sign(meadow.x) || 1;
    n.emit('moutons', { x: side * n.hw, y: meadow.y });
    return {
      meadow, t: GRAZE, home: 0, baa: 0,
      list: Array.from({ length: FLOCK }, (_, i) => {
        const a = (i / FLOCK) * Math.PI * 2 + fun.range(-0.3, 0.3);
        return { id: i, x: side * (n.hw + 4 + i * 2.4), y: meadow.y + (i % 2 ? 3 : -3), h: side > 0 ? Math.PI : 0, v: 5, r: 1.5, spot: { x: meadow.x + Math.cos(a) * 4.6, y: meadow.y + Math.sin(a) * 4.6 }, fear: 0, hop: fun.range(0, 6), state: 'vient' };
      }),
    };
  },
  step(n, o, dt) {
    o.t -= dt;
    o.baa = Math.max(0, o.baa - dt);
    for (const m of o.list) {
      const b = n.lamps.filter((k) => k.held && dist(k, m) < k.R + SHY).sort((a, c) => dist(a, m) - dist(c, m))[0];
      m.fear = b ? 1 : Math.max(0, m.fear - dt * 0.8);
      let [want, pace] = [m.h, 0.6];
      if (b) {
        want = toward(b, m);
        pace = 7.5;
        if (m.state === 'vient') m.state = 'broute';
        if (o.baa <= 0) {
          o.baa = 1.6;
          n.emit('bele', { x: m.x, y: m.y });
        }
      } else if (dist(m, PORT) < HAY) [want, pace] = [toward(m, PORT), 4.5];
      else if (o.t <= 0) {
        m.state = 'part';
        [want, pace] = [Math.atan2(m.y, m.x), 6.5];
      } else if (m.state === 'vient') {
        [want, pace] = [toward(m, m.spot), Math.min(5, 1 + dist(m, m.spot))];
        if (dist(m, m.spot) < 1.5) m.state = 'broute';
      } else {
        // Ils broutent l'écume, un pas par-ci, un pas par-là, sans trop s'éloigner des autres.
        const far = o.list.reduce((a, c) => (dist(c, m) > dist(a, m) ? c : a), m);
        want = outside(n, m, -7) ? toward(m, { x: 0, y: m.y }) : dist(far, m) > 13 ? toward(m, far) : m.h + Math.sin(n.time * 0.7 + m.hop) * 0.5;
        pace = dist(far, m) > 13 ? 1.6 : 0.6;
      }
      m.v += (pace - m.v) * Math.min(1, dt * (b ? 5 : 2));
      sail(n, m, want, b ? 5 : 1.8, dt);
      for (const k of o.list) {
        const d = dist(m, k);
        if (k === m || d > 3.6 || d === 0) continue;
        m.x += ((m.x - k.x) / d) * (3.6 - d) * 0.25;
        m.y += ((m.y - k.y) / d) * (3.6 - d) * 0.25;
      }
      // Un mouton effrayé ne quitte pas la mer pour autant : il longe le bord.
      if (m.state === 'broute') {
        m.x = Math.max(-n.hw + 3, Math.min(n.hw - 3, m.x));
        m.y = Math.max(-n.hh + 5, Math.min(n.hh - 5, m.y));
      }
      if (dist(m, PORT) < 6.5) {
        m.state = 'rentre';
        o.home++;
        n.emit('bercail', { x: m.x, y: m.y, count: o.home, of: FLOCK, points: reward(n, 50) });
        if (o.home === FLOCK) n.emit('troupeau', { x: PORT.x, y: PORT.y, points: reward(n, 250, 1) });
      } else if (m.state === 'part' && outside(n, m, 5)) m.state = 'loin';
    }
    o.list = o.list.filter((m) => m.state !== 'rentre' && m.state !== 'loin');
    return o.list.length > 0;
  },
};

// --- La boule à facettes -----------------------------------------------------------------
// Échappée d'un bal, elle dérive. La lumière la lance ; elle tourne encore longtemps, et ses éclats brûlent les monstres.

export const GLINTS = 5;
const SPIN_UP = 1.5; // secondes de lumière pour la lancer à fond
const SPIN_DOWN = 9; // secondes avant qu'elle s'arrête
export const BEAT = 0.24;

// Les éclats : deux ronds de lumière près d'elle, trois plus loin, qui tournent ensemble.
export const glintsOf = (o) => (o.spin < 0.08 ? [] : Array.from({ length: GLINTS }, (_, i) => {
  const a = o.a + (i / GLINTS) * Math.PI * 2;
  const far = (i % 2 ? 11 : 18) * (0.55 + 0.45 * o.spin);
  return { x: o.x + Math.cos(a) * far, y: o.y + Math.sin(a) * far, R: 5.2 * Math.min(1, o.spin * 1.8) };
}));

export const boule = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout', 'ciel', 'sable', 'miroir', 'meca'],
  start(n) {
    const { side, y } = lane(n);
    n.emit('boule', { x: -side * n.hw, y });
    return { side, lane: y, x: -side * (n.hw + 5), y, h: side > 0 ? 0 : Math.PI, v: 3, r: 2.4, lit: false, spin: 0, a: 0, beat: 0, bar: 0, full: false };
  },
  step(n, o, dt) {
    o.lit = !!n.lightOn(o, o.r * 0.5);
    o.spin = o.lit ? Math.min(1, o.spin + dt / SPIN_UP) : Math.max(0, o.spin - dt / SPIN_DOWN);
    o.a = wrap(o.a + o.spin * 0.75 * dt);
    n.glints = glintsOf(o);
    for (const s of n.ships) if (n.prey(s) && s.entered && !s.held && n.glints.some((g) => dist(g, s) < g.R + s.r)) s.guide = Math.max(s.guide, 1.6);
    if (o.spin > 0.12) {
      o.beat -= dt;
      if (o.beat <= 0) {
        o.beat += BEAT;
        n.emit('disco', { x: o.x, y: o.y, i: o.bar++, soft: o.spin < 0.4 });
      }
    } else [o.beat, o.bar] = [0, 0];
    if (o.spin >= 1 && !o.full) {
      o.full = true;
      n.emit('fievre', { x: o.x, y: o.y, points: reward(n, 150, 0.5) });
    }
    sail(n, o, toward(o, { x: o.x + o.side * 16, y: o.lane }), 0.8, dt);
    if (o.side * o.x < n.hw + 6) return true;
    n.glints = [];
    return false;
  },
};

// --- Les réverbères ----------------------------------------------------------------------
// Quatre réverbères sortent de l'eau et s'allument l'un après l'autre. À toi de les rallumer dans le même ordre.

const SHOW = 0.85; // secondes entre deux réverbères, quand ils montrent l'ordre
const HOLD = 0.24; // secondes de lumière : passer dessus ne compte pas
export const TRIES = 3;
const BORED = 20; // secondes sans rien faire, et ils replongent
const WARMTH = 13; // autour d'un réverbère allumé, les navires trouvent leur route

// Le reflet de la Mer miroir ne compte pas : il en éclairerait un autre en même temps.
const struck = (n, l) => n.beams.some((b) => b.held && dist(l, b) < b.R);

export const reverberes = {
  seas: ['cap', 'glace', 'feu', 'ys', 'bout', 'ciel', 'sable', 'miroir', 'meca'],
  start(n) {
    const [w, h] = [n.hw - 8, n.hh - 13];
    const list = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], i) => ({
      id: i, held: 0, on: false, free: true, glow: 0, up: 0, h: 0, v: 0, r: 1.2,
      ...clearing(n, sx > 0 ? [14, w] : [-w, -14], sy > 0 ? [16, h] : [-h, -13], 6, (p) => -Math.abs(Math.hypot(p.x, p.y) - 31)),
    }));
    n.emit('reverberes', { x: list[0].x, y: list[0].y });
    return { list, order: n.fun.shuffle([0, 1, 2, 3]), state: 'monte', t: 1.6, k: 0, tries: 0 };
  },
  step(n, o, dt) {
    o.t -= dt;
    for (const l of o.list) {
      l.up += ((o.state === 'part' ? 0 : 1) - l.up) * Math.min(1, dt * 3);
      l.glow = l.on ? 1 : Math.max(0, l.glow - dt * 1.7);
    }
    if (o.state === 'monte' && o.t <= 0) [o.state, o.t, o.k] = ['montre', 0.3, 0];
    else if (o.state === 'montre') this.show(n, o);
    else if (o.state === 'joue') this.listen(n, o, dt);
    else if (o.state === 'brille') {
      for (const s of n.ships) if (n.prey(s) && s.entered && !s.held && o.list.some((l) => dist(l, s) < WARMTH)) s.guide = Math.max(s.guide, 0.7);
    } else if (o.state === 'part') return o.t > 0;
    return true;
  },
  show(n, o) {
    if (o.t > 0) return;
    if (o.k === 4) {
      // À toi. Celui que la lumière touche déjà attend qu'elle s'en aille.
      Object.assign(o, { state: 'joue', t: BORED, k: 0 });
      for (const l of o.list) Object.assign(l, { held: 0, free: !struck(n, l) });
      n.emit('attente', { x: PORT.x, y: PORT.y });
      return;
    }
    const l = o.list[o.order[o.k++]];
    l.glow = 1;
    o.t = o.k === 4 ? SHOW + 0.5 : SHOW;
    n.emit('montre', { x: l.x, y: l.y, i: l.id });
  },
  listen(n, o, dt) {
    if (o.t <= 0) return this.leave(n, o);
    for (const l of o.list) {
      const lit = struck(n, l);
      if (!lit) l.free = true;
      l.held = lit && l.free && !l.on ? l.held + dt : 0;
      if (l.held < HOLD) continue;
      if (l.id !== o.order[o.k]) {
        // Raté : ils s'éteignent tous, et recommencent si on ne les a pas trop fait tourner en rond.
        o.tries++;
        for (const k of o.list) Object.assign(k, { on: false, held: 0 });
        n.emit('fausse', { x: l.x, y: l.y, left: TRIES - o.tries });
        if (o.tries >= TRIES) this.leave(n, o);
        else Object.assign(o, { state: 'montre', t: 1.3, k: 0 });
        return;
      }
      l.on = true;
      o.k++;
      o.t = BORED;
      n.emit('lampe', { x: l.x, y: l.y, i: l.id, count: o.k, of: 4, points: reward(n, 30) });
      if (o.k < 4) continue;
      o.state = 'brille';
      n.emit('bonsoir', { x: l.x, y: l.y, first: o.tries === 0, points: reward(n, 300, 1) });
      return;
    }
  },
  leave(n, o) {
    Object.assign(o, { state: 'part', t: 1.6 });
    n.emit('replonge', { x: o.list[0].x, y: o.list[0].y });
  },
};
