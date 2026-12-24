// Le papier des cartes marines du jeu : l'eau, l'île, les récifs, la rose des vents et le cadre gradué.
// `nightchart.js` y trace la nuit passée, `atelier.js` une mer à inventer.
import { RIMS } from './gears.js';
import { ISLAND_R, PORT, TAU } from './space.js';

export const PAPER = '#f5e9cb';
export const INK = '#22333b';
export const RED = '#b23a2a';
export const VIOLET = '#6d4a86';
const FLARE = '#c0388c'; // la larme magenta des phares, sur les vraies cartes
const WATER = {
  cap: ['#cfe3d6', '#b4d3cb'], glace: ['#dcecee', '#bfdce4'], feu: ['#f0dcc0', '#e4c3a0'],
  ys: ['#d5e2c4', '#b9d0ad'], bout: ['#ddd3e4', '#c5b7d3'], ciel: ['#dbe6f2', '#bdd0e6'], sable: ['#f3dfb8', '#e5c48f'], miroir: ['#e2e4f0', '#c3c9e0'], meca: ['#f1dfc0', '#d9b98a'],
};
export const NAMES = { cap: 'Le Cap', glace: 'La Banquise', feu: 'L’Archipel de feu', ys: 'La baie d’Ys', bout: 'Le Bout du monde', ciel: 'La Mer de nuages', sable: 'La Mer de sable', miroir: 'La Mer miroir', meca: 'La Mer mécanique' };
export const EDGE = 40;

const WIDE = 1080;

// Les proportions suivent celles de la mer.
export function chartSize({ hw, hh }, foot = 0) {
  const wide = hw > hh ? WIDE * 1.5 : WIDE;
  return { w: wide, h: Math.round(((wide - EDGE * 2) * hh) / hw) + EDGE * 2 + foot, foot };
}

export class SeaChart {
  // `sea` : { id, hw, hh }, une mer et ses demi-dimensions. Tout se dessine sur 1080 unités de large, ou 1620 pour
  // une mer couchée ; `ratio` dit combien de pixels en vaut une.
  constructor(sea, { ratio = 1, foot = 0 } = {}) {
    this.sea = sea;
    this.ratio = ratio;
    Object.assign(this, chartSize(sea, foot));
    this.k = (this.w - EDGE * 2) / (sea.hw * 2); // unités de dessin par unité de mer
    this.canvas = this.sheet();
  }

  sheet() {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(this.w * this.ratio), Math.round(this.h * this.ratio)];
    canvas.getContext('2d').scale(this.ratio, this.ratio);
    return canvas;
  }

  at(x, y) {
    return [EDGE + (x + this.sea.hw) * this.k, EDGE + (y + this.sea.hh) * this.k];
  }

  // Les lettres de la carte sont celles du jeu : il faut les attendre.
  static fonts() {
    return Promise.all([document.fonts?.load('60px Limelight'), document.fonts?.load('italic 500 30px Jost')]);
  }

  // Ce qui passe près d'un point, et que la rose des vents évite.
  traffic() {
    return 0;
  }

  // `rand` : le hasard du dessin, pour les fonds et les croix.
  paintGround(c, rand, { reefs = [], rose = true } = {}) {
    const { sea, w, h, foot, k } = this;
    const [pale, deep] = WATER[sea.id];
    c.fillStyle = PAPER;
    c.fillRect(0, 0, w, h);
    const [x0, y0, x1, y1] = [EDGE, EDGE, w - EDGE, h - foot - EDGE];
    const [cx, cy] = this.at(0, 0);
    const water = c.createRadialGradient(cx, cy, ISLAND_R * k, cx, cy, sea.hh * k);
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
    if (sea.id === 'meca') this.rims(c);
    this.soundings(c, rand, reefs);
    for (const r of reefs) this.reef(c, r, rand);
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
    if (rose) this.rose(c, reefs);
    c.restore();
    this.frame(c, x0, y0, x1, y1);
    this.legend?.(c, y1);
  }

  // Des profondeurs notées ici et là, plus grandes au large.
  soundings(c, rand, reefs) {
    const { sea } = this;
    c.fillStyle = INK;
    c.globalAlpha = 0.34;
    c.textAlign = 'center';
    c.font = 'italic 500 25px Jost, sans-serif';
    for (let y = -sea.hh + 6; y < sea.hh - 3; y += 11) {
      for (let x = -sea.hw + 6; x < sea.hw - 3; x += 13) {
        const [px, py] = [x + rand.range(-3, 3), y + rand.range(-3, 3)];
        const far = Math.hypot(px, py);
        if (far < 17 || rand() < 0.25 || reefs.some((r) => Math.hypot(r.x - px, r.y - py) < r.r + 4)) continue;
        c.fillText(String(Math.round(far * 0.7 + rand.range(-4, 6))), ...this.at(px, py));
      }
    }
    c.globalAlpha = 1;
  }

  // Les bords des grandes roues de la Mer mécanique : un cercle, et ses dents.
  rims(c) {
    const [cx, cy] = this.at(0, 0);
    c.save();
    c.strokeStyle = '#a8672f';
    c.globalAlpha = 0.4;
    for (const rim of RIMS.slice(0, -1)) {
      const r = rim * this.k;
      const tooth = (TAU * r) / Math.round((TAU * rim) / 3.2);
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.stroke();
      c.lineWidth = this.k * 0.7;
      c.setLineDash([tooth * 0.5, tooth * 0.5]);
      c.beginPath();
      c.arc(cx, cy, r + this.k * 0.35, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    c.restore();
  }

  // Un récif : son danger cerné de points, et des croix pour les têtes de roche.
  reef(c, { x, y, r }, rand) {
    const [px, py] = this.at(x, y);
    const d = Math.max(16, (r + 0.9) * this.k);
    if (this.sea.id === 'meca') return cog(c, px, py, d, rand.range(0, TAU));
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
  rose(c, reefs) {
    const { sea } = this;
    const [ox, oy] = [sea.hw - 9.5, sea.hh - 11];
    const busy = ([x, y]) => reefs.filter((r) => Math.hypot(r.x - x, r.y - y) < 12 + r.r).length * 12 + this.traffic(x, y);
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
}

// Un pignon vu du dessus.
export function cog(c, x, y, r, turn = 0) {
  const teeth = Math.max(8, Math.round(r / 4.2));
  const step = TAU / teeth;
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.beginPath();
  for (let i = 0; i < teeth; i++) for (const [at, far] of [[0, 0.84], [0.14, 1], [0.44, 1], [0.58, 0.84]]) c.lineTo(Math.cos((i + at) * step) * r * far, Math.sin((i + at) * step) * r * far);
  c.closePath();
  c.fillStyle = '#e9bd68';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.setLineDash([]);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, r * 0.62, 0, TAU);
  c.fillStyle = '#fff3d6';
  c.fill();
  c.stroke();
  c.lineWidth = Math.max(3, r * 0.13);
  c.strokeStyle = '#c98a3a';
  c.beginPath();
  for (let i = 0; i < 5; i++) c.moveTo(0, 0), c.lineTo(Math.cos((i / 5) * TAU) * r * 0.62, Math.sin((i / 5) * TAU) * r * 0.62);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, r * 0.2, 0, TAU);
  c.fillStyle = INK;
  c.fill();
  c.restore();
}

export function cross(c, x, y, r) {
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x + r, y);
  c.moveTo(x, y - r);
  c.lineTo(x, y + r);
  c.stroke();
}

export function star(c, x, y, r, points, fill) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    c.lineTo(x + Math.cos(a) * (i % 2 ? r * 0.42 : r), y + Math.sin(a) * (i % 2 ? r * 0.42 : r));
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
