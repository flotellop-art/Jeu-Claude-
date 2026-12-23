// La carte de la nuit : le journal (`nightlog.js`) redessiné à la plume, comme sur une carte marine.
// Trait plein : la lumière guidait le navire. Pointillés : il naviguait dans le noir.
import { makeRng } from './rng.js';
import { BEAT, hourAt } from './nightlog.js';
import { ISLAND_R, PORT, TAU } from './space.js';

const PAPER = '#f5e9cb';
const INK = '#22333b';
const RED = '#b23a2a';
const VIOLET = '#6d4a86';
const FLARE = '#c0388c'; // la larme magenta des phares, sur les vraies cartes
const LINES = ['#1f6f78', '#2f5d9b', '#5b7f2b', '#a8631c', '#3b4a8f', '#187a5a'];
const WATER = {
  cap: ['#cfe3d6', '#b4d3cb'], glace: ['#dcecee', '#bfdce4'], feu: ['#f0dcc0', '#e4c3a0'],
  ys: ['#d5e2c4', '#b9d0ad'], bout: ['#ddd3e4', '#c5b7d3'], ciel: ['#dbe6f2', '#bdd0e6'],
};
const NAMES = { cap: 'Le Cap', glace: 'La Banquise', feu: 'L’Archipel de feu', ys: 'La baie d’Ys', bout: 'Le Bout du monde', ciel: 'La Mer de nuages' };
const EDGE = 40;

const WIDE = 1080;

// Les proportions suivent celles de la mer.
export function chartSize({ hw, hh }) {
  const wide = hw > hh ? WIDE * 1.5 : WIDE;
  const foot = 140;
  return { w: wide, h: Math.round(((wide - EDGE * 2) * hh) / hw) + EDGE * 2 + foot, foot };
}

export class NightChart {
  // Tout se dessine sur 1080 unités de large ; `ratio` dit combien de pixels en vaut une.
  constructor(log, { title, ratio = 1 }) {
    this.log = log;
    this.title = title;
    this.ratio = ratio;
    Object.assign(this, chartSize(log));
    this.k = (this.w - EDGE * 2) / (log.hw * 2); // pixels par unité de mer
    this.canvas = this.sheet();
    this.length = Math.max(1, log.beats - 1);
  }

  sheet() {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(this.w * this.ratio), Math.round(this.h * this.ratio)];
    canvas.getContext('2d').scale(this.ratio, this.ratio);
    return canvas;
  }

  at(x, y) {
    return [EDGE + (x + this.log.hw) * this.k, EDGE + (y + this.log.hh) * this.k];
  }

  // Attend les lettres, puis prépare le fond, qui ne bouge plus.
  async ready() {
    await Promise.all([document.fonts?.load('60px Limelight'), document.fonts?.load('italic 500 30px Jost')]);
    this.ground = this.sheet();
    this.paintGround(this.ground.getContext('2d'));
    this.names = this.placeNames();
    return this;
  }

  paintGround(c) {
    const { log, w, h, foot, k } = this;
    const rand = makeRng(log.beats * 31 + log.ships.length);
    const [pale, deep] = WATER[log.sea];
    c.fillStyle = PAPER;
    c.fillRect(0, 0, w, h);
    const [x0, y0, x1, y1] = [EDGE, EDGE, w - EDGE, h - foot - EDGE];
    const [cx, cy] = this.at(0, 0);
    const water = c.createRadialGradient(cx, cy, ISLAND_R * k, cx, cy, log.hh * k);
    water.addColorStop(0, deep);
    water.addColorStop(1, pale);
    c.fillStyle = water;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.save();
    c.beginPath();
    c.rect(x0, y0, x1 - x0, y1 - y0);
    c.clip();
    // Méridiens et parallèles
    c.strokeStyle = INK;
    c.globalAlpha = 0.13;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let x = cx % (k * 20); x < w; x += k * 20) c.moveTo(x, y0), c.lineTo(x, y1);
    for (let y = cy % (k * 20); y < h; y += k * 20) c.moveTo(x0, y), c.lineTo(x1, y);
    c.stroke();
    // Lignes de fond autour de l'île
    const wobble = Array.from({ length: 5 }, () => rand.range(0, TAU));
    const shore = (r, amp) => {
      c.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * TAU;
        const d = (r + amp * (Math.sin(a * 3 + wobble[0]) + 0.6 * Math.sin(a * 5 + wobble[1]) + 0.4 * Math.sin(a * 9 + wobble[2]))) * k;
        c.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      }
      c.closePath();
    };
    c.globalAlpha = 0.35;
    for (const [r, amp, dash] of [[15, 0.7, []], [20, 1.1, [2, 8]], [28, 1.8, [10, 8]]]) {
      shore(r, amp);
      c.setLineDash(dash);
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
    this.soundings(c, rand);
    for (const r of log.reefs) this.reef(c, r, rand);
    // L'île, ses jetées et la larme du phare
    shore(ISLAND_R * 0.95, 0.5);
    c.fillStyle = '#e6c98a';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    for (const side of [-1, 1]) {
      const [ax, ay] = this.at(side * 4.4, ISLAND_R * 0.86);
      const [bx, by] = this.at(side * 4.4, PORT.y);
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.lineWidth = 7;
      c.stroke();
      c.fillStyle = side < 0 ? '#c8402f' : '#1c8f5f';
      c.beginPath();
      c.arc(bx, by, 9, 0, TAU);
      c.fill();
    }
    c.fillStyle = FLARE;
    c.globalAlpha = 0.85;
    c.beginPath();
    c.moveTo(cx, cy);
    c.bezierCurveTo(cx + 16, cy - 30, cx + 44, cy - 44, cx + 56, cy - 52);
    c.bezierCurveTo(cx + 50, cy - 34, cx + 30, cy - 8, cx, cy);
    c.fill();
    c.globalAlpha = 1;
    star(c, cx, cy, 13, 5, INK);
    this.rose(c);
    c.restore();
    this.frame(c, x0, y0, x1, y1);
    this.legend(c, y1);
  }

  // Des profondeurs notées ici et là, plus grandes au large.
  soundings(c, rand) {
    const { log } = this;
    c.fillStyle = INK;
    c.globalAlpha = 0.34;
    c.textAlign = 'center';
    c.font = 'italic 500 25px Jost, sans-serif';
    for (let y = -log.hh + 6; y < log.hh - 3; y += 11) {
      for (let x = -log.hw + 6; x < log.hw - 3; x += 13) {
        const [px, py] = [x + rand.range(-3, 3), y + rand.range(-3, 3)];
        const far = Math.hypot(px, py);
        if (far < 17 || rand() < 0.25 || log.reefs.some((r) => Math.hypot(r.x - px, r.y - py) < r.r + 4)) continue;
        c.fillText(String(Math.round(far * 0.7 + rand.range(-4, 6))), ...this.at(px, py));
      }
    }
    c.globalAlpha = 1;
  }

  // Un récif : son danger cerné de points, et des croix pour les têtes de roche.
  reef(c, { x, y, r }, rand) {
    const [px, py] = this.at(x, y);
    const d = Math.max(16, (r + 0.9) * this.k);
    c.beginPath();
    c.arc(px, py, d, 0, TAU);
    c.fillStyle = '#ffffff70';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.setLineDash([1, 7]);
    c.lineCap = 'round';
    c.stroke();
    c.setLineDash([]);
    c.lineWidth = 2.6;
    const heads = d > 30 ? 3 : 1;
    const turn = rand.range(0, TAU);
    for (let i = 0; i < heads; i++) {
      const [mx, my] = heads === 1 ? [px, py] : [px + Math.cos(turn + (i * TAU) / 3) * d * 0.45, py + Math.sin(turn + (i * TAU) / 3) * d * 0.45];
      cross(c, mx, my, 8);
    }
  }

  // La rose des vents, dans le coin le plus vide.
  rose(c) {
    const { log } = this;
    const [ox, oy] = [log.hw - 9.5, log.hh - 11];
    const busy = ([x, y]) => log.reefs.filter((r) => Math.hypot(r.x - x, r.y - y) < 12 + r.r).length * 12 + log.ships.reduce((n, t) => n + t.pts.filter(([a, b]) => Math.hypot(a - x, b - y) < 11).length, 0);
    const spot = [[-ox, -oy], [ox, -oy], [-ox, oy], [ox, oy]].sort((a, b) => busy(a) - busy(b))[0];
    this.north = spot;
    const [px, py] = this.at(...spot);
    const r = 7 * this.k;
    c.save();
    c.translate(px, py);
    c.globalAlpha = 0.62;
    c.strokeStyle = c.fillStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, r * 0.62, 0, TAU);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const long = i % 2 ? r * 0.6 : r;
      c.save();
      c.rotate((i * TAU) / 8);
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, -long);
        c.lineTo(side * r * 0.15, -r * 0.16);
        c.lineTo(0, 0);
        c.closePath();
        if (side < 0) c.fill();
        else {
          c.save();
          c.fillStyle = PAPER;
          c.fill();
          c.restore();
        }
        c.stroke();
      }
      c.restore();
    }
    c.textAlign = 'center';
    c.font = '30px Limelight, serif';
    c.fillText('N', 0, -r - 8);
    c.restore();
  }

  // Le cadre gradué des cartes marines.
  frame(c, x0, y0, x1, y1) {
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    const t = 11;
    c.strokeRect(x0 - t, y0 - t, x1 - x0 + t * 2, y1 - y0 + t * 2);
    c.fillStyle = INK;
    const run = (from, to, put) => {
      const n = Math.round((to - from) / 46);
      const len = (to - from) / n;
      for (let i = 0; i < n; i += 2) put(from + i * len, len);
    };
    run(x0, x1, (x, len) => [y0 - t, y1].forEach((y) => c.fillRect(x, y, len, t)));
    run(y0, y1, (y, len) => [x0 - t, x1].forEach((x) => c.fillRect(x, y, t, len)));
  }

  legend(c, top) {
    const { log, w } = this;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#8d3b2c';
    const big = 66;
    c.font = `${big}px Limelight, serif`;
    c.fillText(NAMES[log.sea], EDGE, top + EDGE * 0.6 + big);
    c.fillStyle = INK;
    c.font = '500 40px Jost, sans-serif';
    const count = `${log.home} ${log.home > 1 ? 'navires rentrés' : 'navire rentré'}${log.lost ? `, ${log.lost} ${log.lost > 1 ? 'perdus' : 'perdu'}` : ''}`;
    c.fillText(`${this.title}. ${count}`, EDGE, top + EDGE * 0.6 + big + 55);
    // Les deux traits
    const right = w - EDGE;
    c.font = '500 35px Jost, sans-serif';
    c.textAlign = 'right';
    [['guidé', []], ['dans le noir', [3, 13]]].forEach(([word, dash], i) => {
      const y = top + EDGE * 0.6 + big * 0.62 + i * 55;
      c.fillText(word, right - 84, y + 11);
      c.strokeStyle = LINES[0];
      c.lineCap = 'round';
      c.lineWidth = dash.length ? 4.5 : 7;
      c.setLineDash(dash);
      c.beginPath();
      c.moveTo(right - 70, y);
      c.lineTo(right - 4, y);
      c.stroke();
      c.setLineDash([]);
    });
  }

  // Le nom d'un navire se pose près de son arrivée en mer, là où il ne gêne rien.
  placeNames() {
    const c = this.ground.getContext('2d');
    c.font = 'italic 500 34px Jost, sans-serif';
    const taken = [];
    const free = (b) => b.x > EDGE + 6 && b.x + b.w < this.w - EDGE - 6 && b.y > EDGE + 6 && b.y + b.h < this.h - this.foot - EDGE - 6
      && !taken.some((o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h);
    for (const r of [{ x: 0, y: 2, r: ISLAND_R }, { x: this.north[0], y: this.north[1], r: 7 }, ...this.log.reefs]) {
      const [x, y] = this.at(r.x, r.y);
      const d = (r.r + 0.6) * this.k;
      taken.push({ x: x - d, y: y - d, w: d * 2, h: d * 2 });
    }
    for (const s of this.log.ships.filter((o) => o.end === 'perdu')) {
      const [x, y] = this.at(s.pts.at(-1)[0], s.pts.at(-1)[1]);
      taken.push({ x: x - 26, y: y - 26, w: 52, h: 52 });
    }
    const wake = this.log.ships.flatMap((t) => t.pts.map((p) => this.at(p[0], p[1])));
    const crossed = (b) => wake.reduce((n, [x, y]) => n + (x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 4 && y < b.y + b.h + 4), 0);
    return this.log.ships.map((t) => {
      if (!t.name) return null;
      const w = c.measureText(t.name).width;
      let best = null;
      for (const i of [4, 7, 10, 14, 18, 23, 28]) {
        const p = t.pts[Math.min(i, t.pts.length - 1)];
        const [x, y] = this.at(p[0], p[1]);
        for (const [dx, dy] of [[16, -12], [-16 - w, -12], [16, 38], [-16 - w, 38], [-w / 2, -22], [-w / 2, 50]]) {
          const box = { x: x + dx, y: y + dy - 28, w, h: 36 };
          if (!free(box)) continue;
          const cost = crossed(box) + i * 0.1;
          if (!best || cost < best.cost) best = { cost, box };
        }
      }
      if (!best) return null;
      taken.push(best.box);
      return { x: best.box.x, y: best.box.y + 28 };
    });
  }

  // Dessine la nuit jusqu'à l'instant `now`, de 0 à 1. À 1, il ne reste que les routes.
  draw(now = 1) {
    const { log } = this;
    this.now = now;
    const c = this.canvas.getContext('2d');
    const beat = now * this.length;
    c.drawImage(this.ground, 0, 0, this.w, this.h);
    c.save();
    c.beginPath();
    c.rect(EDGE, EDGE, this.w - EDGE * 2, this.h - this.foot - EDGE * 2);
    c.clip();
    if (now < 1) this.lights(c, beat);
    for (const f of log.foes) this.foe(c, f, beat, now);
    log.ships.forEach((t, i) => this.route(c, t, i, beat));
    log.ships.forEach((t, i) => this.ending(c, t, i, beat));
    c.restore();
    if (now < 1) this.clock(c, now);
    return this.canvas;
  }

  lights(c, beat) {
    const b = this.log.beams;
    const [i, f] = [Math.floor(beat), beat % 1];
    const [p, q] = [b[i] ?? b.at(-1), b[i + 1] ?? b.at(-1)];
    const [cx, cy] = this.at(0, 0);
    for (let j = 0; j < p.length; j += 2) {
      const [x, y] = this.at(p[j] + (q[j] - p[j]) * f, p[j + 1] + (q[j + 1] - p[j + 1]) * f);
      const r = 9 * this.k;
      const far = Math.hypot(x - cx, y - cy);
      const a = Math.atan2(y - cy, x - cx);
      const open = far > r ? Math.asin(r / far) : 1.2;
      const glow = c.createRadialGradient(cx, cy, 0, cx, cy, far + r);
      glow.addColorStop(0, '#ffd24a00');
      glow.addColorStop(1, '#ffc93aa0');
      c.fillStyle = glow;
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(x, y, r, a - Math.PI / 2 - open, a + Math.PI / 2 + open);
      c.closePath();
      c.fill();
    }
  }

  // Un monstre : une traînée violette, et une croix là où la lumière l'a chassé.
  foe(c, f, beat, now) {
    const n = Math.min(f.pts.length - 1, beat - f.from);
    if (n < 0) return;
    const gone = beat - f.from >= f.pts.length - 1;
    const boss = f.type === 'maitre';
    c.fillStyle = VIOLET;
    for (let i = Math.max(0, Math.floor(n) - (now < 1 ? 16 : 400)); i <= n; i += 2) {
      c.globalAlpha = now < 1 ? 0.5 * (1 - (n - i) / 18) : 0.2;
      if (c.globalAlpha <= 0.02) continue;
      c.beginPath();
      c.arc(...this.at(f.pts[i][0], f.pts[i][1]), boss ? 8 : 4, 0, TAU);
      c.fill();
    }
    const [x, y] = this.at(...between(f.pts, n));
    c.globalAlpha = 1;
    if (!gone) {
      c.beginPath();
      c.arc(x, y, boss ? 30 : 13, 0, TAU);
      c.fill();
      c.fillStyle = PAPER;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(x + s * (boss ? 10 : 4.6), y - 2, boss ? 5 : 2.6, 0, TAU);
        c.fill();
      }
    } else if (f.burned) {
      c.strokeStyle = VIOLET;
      c.lineWidth = 3.5;
      c.lineCap = 'round';
      c.save();
      c.translate(x, y);
      c.rotate(TAU / 8);
      cross(c, 0, 0, 9);
      c.restore();
    }
  }

  route(c, t, i, beat) {
    const n = Math.min(t.pts.length - 1, beat - t.from);
    if (n <= 0) return;
    const lost = t.end === 'perdu' && n >= t.pts.length - 1;
    c.strokeStyle = lost ? RED : LINES[i % LINES.length];
    c.lineCap = c.lineJoin = 'round';
    // Des tronçons d'un même trait, éclairés ou non
    let from = 0;
    const last = Math.floor(n);
    while (from < last) {
      let to = from + 1;
      while (to < last && t.pts[to + 1][2] === t.pts[from + 1][2]) to++;
      const lit = t.pts[from + 1][2];
      c.lineWidth = lit ? 7 : 4.5;
      c.setLineDash(lit ? [] : [3, 13]);
      c.beginPath();
      // Les relevés sont espacés : on arrondit la route entre eux.
      let [px, py] = this.at(t.pts[from][0], t.pts[from][1]);
      c.moveTo(px, py);
      for (let j = from + 1; j <= to; j++) {
        const [x, y] = this.at(t.pts[j][0], t.pts[j][1]);
        c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        [px, py] = [x, y];
      }
      c.lineTo(px, py);
      if (to === last && n > last) c.lineTo(...this.at(...between(t.pts, n)));
      c.stroke();
      from = to;
    }
    c.setLineDash([]);
  }

  ending(c, t, i, beat) {
    const n = beat - t.from;
    if (n <= 0) return;
    const name = this.names[i];
    if (name) {
      c.font = 'italic 500 34px Jost, sans-serif';
      c.textAlign = 'left';
      c.globalAlpha = Math.min(1, n / 3);
      c.lineWidth = 5;
      c.strokeStyle = `${PAPER}cc`;
      c.strokeText(t.name, name.x, name.y);
      c.fillStyle = t.end === 'perdu' && n >= t.pts.length - 1 ? RED : INK;
      c.fillText(t.name, name.x, name.y);
      c.globalAlpha = 1;
    }
    const m = t.pts.length - 1;
    if (n >= m) {
      if (t.end !== 'perdu') return;
      const [x, y] = this.at(t.pts[m][0], t.pts[m][1]);
      const pop = 1 + Math.max(0, 1 - (n - m) / 4) * 1.2;
      c.save();
      c.translate(x, y);
      c.scale(pop, pop);
      // Une épave : la coque couchée et ses trois mâts
      c.beginPath();
      c.arc(0, 0, 24, 0, TAU);
      c.fillStyle = `${PAPER}e6`;
      c.fill();
      c.strokeStyle = RED;
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.stroke();
      c.beginPath();
      c.moveTo(-15, 0);
      c.lineTo(15, 0);
      for (const [px, half] of [[-8, 6], [0, 10], [8, 6]]) c.moveTo(px, -half), c.lineTo(px, half);
      c.stroke();
      c.restore();
      return;
    }
    // Le navire en route
    const [ax, ay] = this.at(...between(t.pts, n));
    const [bx, by] = this.at(...between(t.pts, Math.min(m, n + 1.5)));
    c.save();
    c.translate(ax, ay);
    c.rotate(Math.atan2(by - ay, bx - ax));
    c.beginPath();
    c.moveTo(20, 0);
    c.quadraticCurveTo(8, -10, -14, -8);
    c.lineTo(-14, 8);
    c.quadraticCurveTo(8, 10, 20, 0);
    c.fillStyle = PAPER;
    c.fill();
    c.strokeStyle = LINES[i % LINES.length];
    c.lineWidth = 4;
    c.stroke();
    c.restore();
  }

  clock(c, now) {
    const text = hourAt(now);
    c.font = '46px Limelight, serif';
    c.textAlign = 'center';
    const w = c.measureText(text).width + 44;
    const x = this.w / 2;
    c.fillStyle = PAPER;
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(x - w / 2, EDGE - 14, w, 68, 8);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.fillText(text, x, EDGE + 36);
  }
}

// Durée de la projection, en secondes : une nuit d'une minute et demie en tient à peu près dix.
export const showTime = (log) => Math.max(5, Math.min(14, (log.beats * BEAT) / 9));

function between(pts, n) {
  const i = Math.max(0, Math.min(pts.length - 1, Math.floor(n)));
  const [a, b] = [pts[i], pts[Math.min(pts.length - 1, i + 1)]];
  const f = Math.max(0, Math.min(1, n - i));
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

function cross(c, x, y, r) {
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x + r, y);
  c.moveTo(x, y - r);
  c.lineTo(x, y + r);
  c.stroke();
}

function star(c, x, y, r, points, fill) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    c.lineTo(x + Math.cos(a) * (i % 2 ? r * 0.42 : r), y + Math.sin(a) * (i % 2 ? r * 0.42 : r));
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
