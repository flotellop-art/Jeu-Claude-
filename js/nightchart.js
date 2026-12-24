// La carte de la nuit : le journal (`nightlog.js`) redessiné à la plume, comme sur une carte marine.
// Trait plein : la lumière guidait le navire. Pointillés : il naviguait dans le noir.
import { makeRng } from './rng.js';
import { BEAT, hourAt } from './nightlog.js';
import { EDGE, INK, NAMES, PAPER, RED, SeaChart, VIOLET, cog, cross } from './seachart.js';
import { ISLAND_R, TAU } from './space.js';

const LINES = ['#1f6f78', '#2f5d9b', '#5b7f2b', '#a8631c', '#3b4a8f', '#187a5a'];

export class NightChart extends SeaChart {
  constructor(log, { title, ratio }) {
    super({ id: log.sea, hw: log.hw, hh: log.hh }, { ratio, foot: 140 });
    this.log = log;
    this.title = title;
    this.length = Math.max(1, log.beats - 1);
    this.turning = log.wheels?.length > 0; // les pignons bougent : ils se dessinent avec les navires
  }

  // Attend les lettres, puis prépare le fond, qui ne bouge plus.
  async ready() {
    await SeaChart.fonts();
    const { log } = this;
    this.ground = this.sheet();
    this.paintGround(this.ground.getContext('2d'), makeRng(log.beats * 31 + log.ships.length), { reefs: this.turning ? [] : log.reefs });
    this.names = this.placeNames();
    return this;
  }

  traffic(x, y) {
    return this.log.ships.reduce((n, t) => n + t.pts.filter(([a, b]) => Math.hypot(a - x, b - y) < 11).length, 0);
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
    const count = `${log.home} ${log.home > 1 ? 'navires rentrés' : 'navire rentré'}${log.lost ? `, ${log.lost} ${log.lost > 1 ? 'perdus' : 'perdu'}` : ''}`;
    // Un long titre se serre, pour ne pas toucher la légende.
    const line = `${this.title}. ${count}`;
    const room = w - EDGE * 2 - 320;
    c.font = '500 40px Jost, sans-serif';
    c.font = `500 ${Math.min(40, Math.floor((40 * room) / c.measureText(line).width))}px Jost, sans-serif`;
    c.fillText(line, EDGE, top + EDGE * 0.6 + big + 55);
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
    for (const r of [{ x: 0, y: 2, r: ISLAND_R }, { x: this.north[0], y: this.north[1], r: 7 }, ...(this.turning ? [] : this.log.reefs)]) {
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
    if (this.turning) this.gears(c, beat, now < 1 ? 1 : 0.45);
    for (const f of log.foes) this.foe(c, f, beat, now);
    log.ships.forEach((t, i) => this.route(c, t, i, beat));
    log.ships.forEach((t, i) => this.ending(c, t, i, beat));
    c.restore();
    if (now < 1) this.clock(c, now);
    return this.canvas;
  }

  // Les pignons, là où leur roue les avait menés à cet instant.
  gears(c, beat, alpha) {
    const { reefs, wheels, hw, hh } = this.log;
    const [i, last] = [Math.min(wheels.length - 1, Math.floor(beat)), wheels.at(-1)];
    const next = wheels[Math.min(wheels.length - 1, i + 1)];
    c.globalAlpha = alpha;
    for (const o of reefs) {
      const a = wheels[i][o.wheel] + (next[o.wheel] - wheels[i][o.wheel]) * (beat % 1) - last[o.wheel];
      const [x, y] = [o.x * Math.cos(a) - o.y * Math.sin(a), o.x * Math.sin(a) + o.y * Math.cos(a)];
      if (Math.abs(x) > hw + o.r || Math.abs(y) > hh + o.r) continue;
      cog(c, ...this.at(x, y), (o.r + 0.4) * this.k, (a * Math.hypot(o.x, o.y)) / o.r);
    }
    c.globalAlpha = 1;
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
