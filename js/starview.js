// L'image de « Nuit claire » : la constellation, les traits déjà faits et le faisceau qui monte du phare.
// Un dessin à plat posé sur le ciel de la scène. La partie est dans stargazer.js, les règles dans asterism.js.
const PAIR = ['#74f0ff', '#ff9ce6', '#b6ff8a']; // les étoiles jumelles, deux par deux
const KEY = '#ff8fa8';
const TURN = '#cfa6ff';
const WAY = '#8fe6b0';
const HOUR = '#ffd58a';
const FAINT = '#d5e6f5';
const LEAP = 0.15; // secondes pour suivre un trait

const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const css = (rgb, a = 1) => `rgba(${rgb.map((v) => Math.round(Math.min(1, v) * 255)).join(', ')}, ${a})`;

// La caméra regarde le ciel : la tour tout en bas, le pied à `foot` et la lampe à `lamp`, en parts de la hauteur d'écran.
export function lookUp(w, { foot, lamp }) {
  const frame = () => {
    const half = Math.tan((w.titleFov * Math.PI) / 360);
    const up = Math.atan((2 * foot - 1) * half);
    const dist = w.lampHeight / (2 * (foot - lamp) * half);
    if (w.visit) w.visit.elev = -up;
    return { x: 0, z: 0, eye: 4 + dist * Math.sin(up), wide: 0.1, tall: 1.4 * half * dist };
  };
  w.gazing = true;
  const { yaw, elev } = w.visitCam;
  const near = w.visiting > 0.9;
  w.startShow(frame, { yaw: 0.42, elev: -0.2 }, true);
  w.visit.bare = true; // la tour au milieu, sans place gardée pour une légende
  if (near) Object.assign(w.visitCam, { yaw, elev });
}

const shine = new Map();
// Une petite tache ronde et douce, d'une couleur.
function blob(color) {
  if (shine.has(color)) return shine.get(color);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, color);
  r.addColorStop(0.25, `${color}88`);
  r.addColorStop(1, `${color}00`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  shine.set(color, c);
  return c;
}

export class StarSheet {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.dust = [];
  }
  // `box` : la place laissée au dessin, en pixels. `gently` : il y va sans sauter.
  fit(box, dpr, gently = false) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.dpr = dpr;
    [this.w, this.h] = [w, h];
    const size = Math.min(box.width, box.height);
    this.goal = { size, x: box.left + (box.width - size) / 2, y: box.top + (box.height - size) / 2 };
    if (!this.size || !gently) Object.assign(this, this.goal);
  }
  spot([x, y]) {
    return [this.x + (x / 100) * this.size, this.y + (y / 100) * this.size];
  }

  // `on` : la partie en cours (voir stargazer.js). `lamp` : où est la lampe à l'écran, `tint` sa couleur.
  draw(on, lamp, tint, dt) {
    const { g } = this;
    const { sky, trace, t } = on;
    const lit = css(tint);
    for (const k of ['size', 'x', 'y']) this[k] = lerp(this[k], this.goal[k], 1 - Math.exp(-dt * 5));
    const S = Math.max(0.75, this.size / 360); // la taille des étoiles suit celle du dessin
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    g.globalAlpha = 1;
    const won = on.won >= 0;
    const show = won ? clamp01(on.won / 1.1) : 0;
    const enter = clamp01(t / 0.7);
    const at = sky.stars.map((s) => this.spot(s));

    if (sky.across && !won) {
      // L'axe du miroir
      g.strokeStyle = css([0.8, 0.9, 1], 0.16 * enter);
      g.lineWidth = 1;
      g.setLineDash([2, 7]);
      this.path([this.spot([50, -4]), this.spot([50, 104])]);
      g.setLineDash([]);
    }

    // Le vitrail : un morceau se colore quand on en a fait le tour.
    for (const f of sky.fills) {
      const goal = won ? 0.5 : this.closed(trace, f.path) ? 0.24 : 0;
      f.now = lerp(f.now ?? 0, goal, 1 - Math.exp(-dt * 3.5));
      if (f.now < 0.005) continue;
      g.globalAlpha = f.now;
      g.fillStyle = f.color;
      g.beginPath();
      f.path.forEach((i, k) => g[k ? 'lineTo' : 'moveTo'](...at[i]));
      g.fill();
    }
    g.globalAlpha = 1;

    // Les faisceaux, sous les traits
    const heads = on.heads.filter(Boolean);
    if (!won) for (const h of heads) this.beam(lamp, this.spot(h), tint, on.asleep ? 0.45 : 1, S);
    else this.beam(lamp, this.spot([50, 50]), tint, 0.5 * (1 - show), S * 5);

    sky.lines.forEach((l, i) => this.line(on, l, i, at, lit, S, enter, show));
    // Le trait qui se fait
    for (const r of on.run) {
      g.strokeStyle = lit;
      g.lineWidth = 3 * S;
      g.lineCap = 'round';
      this.path([this.spot(r.from), this.spot(r.now)]);
    }
    if (on.finger && trace.at >= 0 && !won) {
      // Du doigt à l'étoile
      g.strokeStyle = css(tint, 0.35);
      g.lineWidth = 2 * S;
      g.setLineDash([3, 6]);
      this.path([at[trace.at], on.finger]);
      g.setLineDash([]);
    }

    sky.stars.forEach((_, i) => this.star(on, i, at[i], lit, S, enter, show));
    sky.dots.forEach(([x, y, r]) => {
      if (!show) return;
      const [px, py] = this.spot([x, y]);
      g.globalAlpha = show;
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(px, py, (r / 100) * this.size, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    });
    for (const h of won ? [] : heads) this.glow(...this.spot(h), 26 * S, lit, on.asleep ? 0.5 : 0.95);
    this.sparks(lit, dt);
  }

  // A-t-on fait le tour de ce morceau ?
  closed(trace, path) {
    const { lines } = trace.sky;
    let sides = 0;
    for (let k = 0; k < path.length; k++) {
      const [a, b] = [path[k], path[(k + 1) % path.length]];
      const i = lines.findIndex((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
      if (i < 0) continue;
      if (!trace.used[i]) return false;
      sides++;
    }
    return sides > 1;
  }

  path(points) {
    const { g } = this;
    g.beginPath();
    points.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x, y));
    g.stroke();
  }
  glow(x, y, r, color, alpha) {
    this.g.globalAlpha = alpha;
    this.g.globalCompositeOperation = 'lighter';
    this.g.drawImage(blob(hex(color)), x - r, y - r, r * 2, r * 2);
    this.g.globalCompositeOperation = 'source-over';
    this.g.globalAlpha = 1;
  }

  // De la lampe jusqu'à l'étoile, un pinceau de lumière qui s'élargit.
  beam([x0, y0], [x1, y1], tint, force, S) {
    const { g } = this;
    const long = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long];
    const wide = 13 * S;
    const c = g.createLinearGradient(x0, y0, x1, y1);
    c.addColorStop(0, css(tint, 0.42 * force));
    c.addColorStop(1, css(tint, 0.12 * force));
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = c;
    for (const k of [1, 0.45]) {
      g.beginPath();
      g.moveTo(x0 + nx * 2, y0 + ny * 2);
      g.lineTo(x1 + nx * wide * k, y1 + ny * wide * k);
      g.lineTo(x1 - nx * wide * k, y1 - ny * wide * k);
      g.lineTo(x0 - nx * 2, y0 - ny * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }

  line(on, l, i, at, lit, S, enter, show) {
    const { g } = this;
    const { trace } = on;
    const [a, b] = [at[l.a], at[l.b]];
    const used = trace.used[i] - on.run.filter((r) => r.line === i || (l.twin >= 0 && r.line === l.twin)).length;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const shut = !trace.open(l);
    const no = on.no && (on.no.line === i || on.no.line === l.twin) ? on.no : null;
    const shiver = no ? Math.sin(on.t * 60) * 3 * Math.max(0, 1 - (on.t - no.t) / 0.4) : 0;
    const gap = l.most > 1 ? 3.4 * S : 0;
    const color = shut ? KEY : l.way ? WAY : l.turn ? TURN : FAINT;
    // On raccourcit un peu : l'étoile reste nette.
    const cut = 7 * S;
    for (let k = 0; k < l.most; k++) {
      const off = gap * (l.most > 1 ? (k ? 1 : -1) : 0) + shiver;
      const p = [a[0] + ux * cut - uy * off, a[1] + uy * cut + ux * off];
      const q = [b[0] - ux * cut - uy * off, b[1] - uy * cut + ux * off];
      if (used > k) {
        g.lineCap = 'round';
        g.strokeStyle = lit;
        g.globalAlpha = 0.2;
        g.lineWidth = 9 * S;
        this.path([p, q]);
        g.globalAlpha = 1;
        g.lineWidth = (l.most > 1 ? 2.2 : 3) * S;
        this.path([p, q]);
      } else if (!show) {
        g.lineCap = 'butt';
        g.strokeStyle = color;
        g.globalAlpha = (shut ? 0.75 : 0.62) * enter;
        g.lineWidth = 1.6 * S;
        g.setLineDash(shut ? [2 * S, 6 * S] : [7 * S, 5 * S]);
        this.path([p, q]);
        g.setLineDash([]);
        g.globalAlpha = 1;
      }
    }
    if (used >= l.most || show) return;
    const mid = [(a[0] + b[0]) / 2 - uy * shiver, (a[1] + b[1]) / 2 + ux * shiver];
    if (shut) this.lock(mid, S);
    else if (l.way || l.turn) {
      // Les flèches mauves font demi-tour à chaque trait.
      const sense = l.way ? 1 : trace.sense(l);
      if (l.turn) l.face = lerp(l.face ?? sense, sense, 0.22);
      const f = l.turn ? l.face : 1;
      this.arrow(mid, ux * f, uy * f, color, S, long);
    }
  }
  arrow([x, y], ux, uy, color, S, long) {
    const { g } = this;
    const n = long > 90 * S ? [-0.75, 0.75] : [0];
    g.strokeStyle = color;
    g.lineWidth = 2.8 * S;
    g.lineCap = g.lineJoin = 'round';
    for (const k of n) {
      const [cx, cy] = [x + ux * k * 11 * S, y + uy * k * 11 * S];
      const r = 6.5 * S;
      this.path([[cx - ux * r * 0.7 - uy * r, cy - uy * r * 0.7 + ux * r], [cx + ux * r * 0.7, cy + uy * r * 0.7], [cx - ux * r * 0.7 + uy * r, cy - uy * r * 0.7 - ux * r]]);
    }
  }
  lock([x, y], S) {
    const { g } = this;
    const r = 5 * S;
    g.fillStyle = '#0d2338';
    g.beginPath();
    g.arc(x, y, r * 2, 0, 7);
    g.fill();
    g.strokeStyle = g.fillStyle = KEY;
    g.lineWidth = 1.7 * S;
    g.beginPath();
    g.arc(x, y - r * 0.25, r * 0.62, Math.PI, 0);
    g.stroke();
    g.fillRect(x - r * 0.95, y - r * 0.25, r * 1.9, r * 1.35);
  }

  star(on, i, [x, y], lit, S, enter, show) {
    const { g } = this;
    const { sky, trace, t } = on;
    const twin = sky.jump[i];
    const key = sky.lines.some((l) => l.key === i && !trace.open(l));
    const beat = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7);
    const seen = trace.seen[i] > 0;
    const here = trace.at === i || trace.other === i;
    const color = seen ? lit : '#ffffff';
    const lonely = !show && !seen && trace.at >= 0 ? 0.8 : 1;
    this.glow(x, y, (13 + 3 * beat) * S * enter, color, (0.55 + 0.25 * beat) * lonely);
    g.fillStyle = seen ? lit : '#fff';
    g.beginPath();
    this.spikes(x, y, (here ? 7 : 5.4) * S * enter * (1 + 0.08 * beat));
    g.fill();
    if (show) return;
    const ring = (r, col, w = 2) => {
      g.strokeStyle = col;
      g.lineWidth = w * S;
      g.beginPath();
      g.arc(x, y, r * S, 0, 7);
      g.stroke();
    };
    if (twin >= 0) {
      const pair = PAIR[on.pairs.findIndex((p) => p.includes(i)) % PAIR.length];
      g.globalAlpha = enter;
      g.setLineDash([5 * S, 4 * S]);
      g.lineDashOffset = -t * 14;
      ring(12, pair, 2.2);
      g.setLineDash([]);
      g.lineDashOffset = 0;
      g.globalAlpha = 1;
    }
    if (key) {
      ring(11 + beat * 1.5, KEY);
      this.glow(x, y, 24 * S, KEY, 0.5);
    }
    for (const [step, star] of Object.entries(sky.hours)) if (star === i || sky.across?.[star] === i) this.hour(on, Number(step), x, y, S);
    if (on.aim === i) ring(17, '#fff', 2.4);
    if (on.tip === i || (on.tip >= 0 && sky.across?.[on.tip] === i)) {
      const k = (t * 0.9) % 1;
      g.globalAlpha = 1 - k;
      ring(10 + 24 * k, HOUR, 3);
      g.globalAlpha = 1;
      ring(13, HOUR, 2.6);
    }
  }
  // L'heure du rendez-vous, à côté de l'étoile.
  hour(on, step, x, y, S) {
    const { g } = this;
    const { trace } = on;
    const past = trace.steps >= step;
    const due = trace.at >= 0 && trace.steps === step - 1;
    const [cx, cy] = [x + (x > this.x + this.size * 0.5 ? 17 : -17) * S, y - 15 * S];
    const r = 11 * S * (due ? 1 + 0.12 * Math.sin(on.t * 8) : 1);
    g.globalAlpha = past ? 0.45 : 1;
    g.fillStyle = due ? HOUR : '#0d2338';
    g.strokeStyle = HOUR;
    g.lineWidth = 1.8 * S;
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = due ? '#0d2338' : HOUR;
    g.font = `700 ${Math.round(13 * S)}px Jost, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(past ? '✓' : step, cx, cy + S * 0.6);
    g.globalAlpha = 1;
  }
  spikes(x, y, r) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const q = k % 2 ? r * 0.52 : r * 1.25;
      this.g[k ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q);
    }
  }

  // Une étoile qu'on allume perd quelques étincelles.
  burst(x, y, many, force = 1) {
    for (let k = 0; k < many; k++) {
      const a = Math.random() * 7;
      const v = (30 + Math.random() * 90) * force;
      this.dust.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + Math.random() * 0.7 * force });
    }
  }
  sparks(lit, dt) {
    const { g } = this;
    this.dust = this.dust.filter((p) => (p.t += dt) < p.life);
    for (const p of this.dust) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.2 * dt;
      p.vy = p.vy * (1 - 2.2 * dt) + 40 * dt;
      this.glow(p.x, p.y, 5, lit, 1 - p.t / p.life);
    }
  }
}

// « rgba(…) » en « #rrggbb », pour garder les taches en réserve.
function hex(color) {
  if (color[0] === '#') return color;
  return `#${color.match(/\d+/g).slice(0, 3).map((v) => (Number(v) & 0xf0).toString(16).padStart(2, '0')).join('')}`;
}

// Où en est un trait en train de se faire : il avance d'un pas, et dit s'il est arrivé.
export function advance(run, dt) {
  const [first] = run;
  if (!first) return null;
  first.k += (dt / LEAP) * (1 + (run.length - 1) * 0.9);
  const k = clamp01(first.k);
  first.now = [lerp(first.from[0], first.to[0], k), lerp(first.from[1], first.to[1], k)];
  return k >= 1 ? run.shift() : null;
}
