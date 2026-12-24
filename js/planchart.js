// Une mer dessinée, sur le papier des cartes marines : c'est la planche de l'atelier, et sa vignette en petit.
import { LANE, allowed, reserved, sizeOf, spotOf } from './plans.js';
import { EDGE, INK, PAPER, RED, SeaChart, VIOLET, cog, cross } from './seachart.js';
import { makeRng } from './rng.js';
import { ISLAND_R, TAU } from './space.js';

const SLATE = '#8ba0a8';
const WARM = '#c8502f';
const TEAL = '#1f6f78';

export class PlanChart extends SeaChart {
  constructor(plan, size, ratio = 1) {
    super({ id: plan.sea, ...size }, { ratio });
    this.plan = plan;
  }

  // Le fond ne change qu'avec la mer.
  paper() {
    const { plan, sea } = this;
    const key = `${plan.sea} ${plan.seed}`;
    if (this.key === key) return this.ground;
    this.key = key;
    sea.id = plan.sea;
    this.ground = this.sheet();
    const c = this.ground.getContext('2d');
    this.paintGround(c, makeRng(plan.seed), { rose: false });
    // Le chenal du port, à laisser libre
    c.strokeStyle = INK;
    c.globalAlpha = 0.5;
    c.lineWidth = 3;
    c.setLineDash([12, 10]);
    c.beginPath();
    for (const side of [-1, 1]) {
      c.moveTo(...this.at(side * LANE.w, ISLAND_R + 4));
      c.lineTo(...this.at(side * LANE.w, LANE.end));
    }
    c.stroke();
    return this.ground;
  }

  // `picked` : l'objet choisi ; `pop` : ce qui reste de son élan quand il vient d'être posé, de 1 à 0.
  // `guide` : deux traits qui dépassent du doigt pendant qu'on déplace l'objet choisi.
  draw({ picked = -1, pop = 0, guide = false } = {}) {
    const { plan, sea, w, h } = this;
    const ground = this.paper();
    const c = this.canvas.getContext('2d');
    c.drawImage(ground, 0, 0, w, h);
    c.save();
    c.beginPath();
    c.rect(EDGE, EDGE, w - EDGE * 2, h - EDGE * 2);
    c.clip();
    const taken = reserved(plan, sea);
    for (const o of taken) this.keep(c, o);
    let gates = 0;
    const total = plan.pieces.filter(([kind]) => kind === 'porte').length;
    plan.pieces.forEach((piece, i) => {
      const [kind, deg] = piece;
      const p = spotOf(piece, sea);
      const r = sizeOf(piece);
      const [x, y] = this.at(p.x, p.y);
      const pair = kind === 'porte' ? gates++ : 0;
      c.save();
      // Ce qui ne tient pas dans cette mer-ci reste en gris : il reviendra ailleurs.
      if (!allowed(kind, p, r, taken) || (kind === 'porte' && total % 2 && pair === total - 1)) c.globalAlpha = 0.4;
      c.translate(x, y);
      if (i === picked) c.scale(1 + pop * 0.35, 1 + pop * 0.35);
      c.lineJoin = c.lineCap = 'round';
      MARKS[kind](c, r * this.k, makeRng(i * 7 + 3), { deg, letter: 'ABCD'[pair >> 1], sea: plan.sea });
      c.restore();
      if (i !== picked) return;
      c.save();
      c.strokeStyle = RED;
      if (guide) {
        c.lineWidth = 2.5;
        c.globalAlpha = 0.7;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
        c.globalAlpha = 1;
      }
      c.lineWidth = 6;
      c.setLineDash([16, 11]);
      c.beginPath();
      c.arc(x, y, Math.max(46, (r + 1.6) * this.k), 0, TAU);
      c.stroke();
      c.restore();
    });
    c.restore();
    return this.canvas;
  }

  // Le sillage d'un tour à la barre : un trait rouge sur la carte, et ses bouées. `k` : d'une grande mer à celle du plan.
  wake(trail, buoys, k) {
    const c = this.canvas.getContext('2d');
    c.save();
    c.lineJoin = c.lineCap = 'round';
    for (const [w, color] of [[20, PAPER], [10, RED]]) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      for (const p of trail) c.lineTo(...this.at(p.x / k, p.y / k));
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    for (const b of buoys) {
      c.beginPath();
      c.arc(...this.at(b.x / k, b.y / k), 15, 0, TAU);
      c.fillStyle = b.lit ? '#ffce54' : PAPER;
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  // La place du Phare noir et de ses brasiers.
  keep(c, { x, y, r }) {
    c.save();
    c.strokeStyle = VIOLET;
    c.fillStyle = `${VIOLET}22`;
    c.lineWidth = 3;
    c.setLineDash([4, 10]);
    c.beginPath();
    c.arc(...this.at(x, y), r * this.k, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();
  }

  // L'objet sous un point de la mer, ou -1. `reach` : la portée d'un doigt.
  find({ x, y }, reach) {
    let best = -1;
    let near = Infinity;
    this.plan.pieces.forEach((piece, i) => {
      const p = spotOf(piece, this.sea);
      const d = Math.hypot(p.x - x, p.y - y) - Math.min(sizeOf(piece), 4);
      if (d < reach && d < near) [best, near] = [i, d];
    });
    return best;
  }

  // Un point de l'écran, en unités de mer.
  spot(clientX, clientY) {
    const b = this.canvas.getBoundingClientRect();
    const k = this.w / b.width;
    return { x: ((clientX - b.left) * k - EDGE) / this.k - this.sea.hw, y: ((clientY - b.top) * k - EDGE) / this.k - this.sea.hh };
  }
}

// Un objet seul, pour la palette. `px` : sa taille à l'écran.
export function stamp(kind, px, sea) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.round(px * Math.min(3, devicePixelRatio));
  const c = canvas.getContext('2d');
  c.scale(canvas.width / 110, canvas.height / 110);
  c.translate(55, kind === 'balise' ? 62 : 55);
  c.lineJoin = c.lineCap = 'round';
  MARKS[kind](c, { recif: 36, balise: 36, iceberg: 42, toit: 42 }[kind] ?? 48, makeRng(5), { deg: 180, letter: 'A', sea });
  return canvas;
}

const shape = (c, points, fill, line = 3) => {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.stroke();
  }
};
const disc = (c, r, fill) => {
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
};

// Chaque objet, dessiné autour de zéro. `d` : son rayon, en unités de dessin.
const MARKS = {
  recif(c, d, rand, { sea }) {
    const r = Math.max(18, d);
    if (sea === 'meca') return cog(c, 0, 0, r, rand.range(0, TAU));
    disc(c, r, '#fff8e6e0');
    c.strokeStyle = INK;
    c.lineWidth = 3.4;
    c.setLineDash([1, 8]);
    c.stroke();
    c.setLineDash([]);
    c.lineWidth = 3.4;
    const turn = rand.range(0, TAU);
    for (let i = 0; i < 3; i++) cross(c, Math.cos(turn + (i * TAU) / 3) * r * 0.48, Math.sin(turn + (i * TAU) / 3) * r * 0.48, r * 0.22 + 2);
  },
  balise(c, d, rand, more) {
    MARKS.recif(c, d, rand, more);
    // La bouée, plantée au bord
    c.translate(d * 0.72, -d * 0.72);
    shape(c, [[-13, 14], [-6, -20], [6, -20], [13, 14]], WARM);
    shape(c, [[-10, 3], [-7, -8], [7, -8], [10, 3]], PAPER, 0);
    c.translate(0, -27);
    disc(c, 7, '#ffce54');
    c.lineWidth = 3;
    c.stroke();
  },
  iceberg(c, d, rand) {
    const rim = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * TAU + rand.range(-0.22, 0.22);
      const r = d * rand.range(0.86, 1.18);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    const top = [rand.range(-0.2, 0.2) * d, rand.range(-0.3, 0) * d];
    shape(c, rim, '#ffffff');
    shape(c, [top, rim[0], rim[1], rim[2]], '#a9d6e6', 0);
    shape(c, [top, rim[2], rim[3]], '#d3ecf4', 0);
    c.lineWidth = 2.4;
    c.beginPath();
    for (const i of [0, 2, 3, 5]) c.moveTo(...top), c.lineTo(...rim[i]);
    c.stroke();
    shape(c, rim, null);
  },
  tourbillon(c, d) {
    disc(c, d, `${TEAL}30`);
    c.strokeStyle = TEAL;
    for (const from of [0, Math.PI]) {
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = from + (i / 60) * TAU * 1.35;
        const r = d * 0.96 * (i / 60) ** 0.8;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.lineWidth = 6;
      c.stroke();
    }
  },
  porte(c, d, rand, { letter }) {
    disc(c, d, `${VIOLET}2e`);
    c.strokeStyle = VIOLET;
    c.lineWidth = 9;
    c.setLineDash([13, 13]);
    c.lineCap = 'butt';
    c.stroke();
    c.fillStyle = VIOLET;
    c.font = '44px Limelight, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(letter, 0, 3);
  },
  toit(c, d, rand) {
    c.rotate(rand.range(-0.5, 0.5));
    const [w, h] = [d * 1.05, d * 0.78];
    shape(c, [[-w, -h], [w, -h], [w, h], [-w, h]], SLATE);
    shape(c, [[-w, -h], [w, -h], [w * 0.62, 0], [-w * 0.62, 0]], '#aebfc3', 0);
    c.lineWidth = 2.6;
    c.beginPath();
    for (const [x, y] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) c.moveTo(x * w, y * h), c.lineTo(x * w * 0.62, 0);
    c.moveTo(-w * 0.62, 0);
    c.lineTo(w * 0.62, 0);
    c.stroke();
    shape(c, [[-w, -h], [w, -h], [w, h], [-w, h]], null);
    c.fillStyle = WARM;
    c.fillRect(w * 0.2, -h * 0.78, w * 0.3, h * 0.42);
  },
  cloche(c) {
    disc(c, 40, '#fff8e6e0');
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.moveTo(-26, 17);
    c.bezierCurveTo(-14, 8, -18, -24, 0, -26);
    c.bezierCurveTo(18, -24, 14, 8, 26, 17);
    c.closePath();
    c.fillStyle = '#d9a13b';
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, 21, 6, 0, TAU);
    c.fillStyle = INK;
    c.fill();
  },
  colonne(c, d) {
    disc(c, d, `${WARM}26`);
    c.strokeStyle = WARM;
    c.lineWidth = 6;
    for (const x of [-0.5, 0, 0.5]) {
      const top = -d * (x ? 0.42 : 0.68);
      c.beginPath();
      c.moveTo(x * d, d * 0.6);
      c.bezierCurveTo(x * d - 16, d * 0.25, x * d + 16, -d * 0.05, x * d, top);
      c.moveTo(x * d - 9, top + 12);
      c.lineTo(x * d, top);
      c.lineTo(x * d + 9, top + 12);
      c.stroke();
    }
  },
  mire(c, d) {
    // Des cercles qui se resserrent, et un chapeau
    disc(c, d, `${WARM}30`);
    c.strokeStyle = '#a8672f';
    for (const [k, dash] of [[0.96, [14, 9]], [0.68, [9, 8]], [0.4, [6, 7]]]) {
      c.lineWidth = 4.5;
      c.setLineDash(dash);
      c.beginPath();
      c.arc(0, 0, d * k, 0, TAU);
      c.stroke();
    }
    c.setLineDash([]);
    shape(c, [[-13, 5], [-9, -9], [9, -9], [13, 5]], '#8a4a38', 3);
    shape(c, [[-24, 5], [24, 5], [20, 11], [-20, 11]], '#c8603a', 3);
  },
  felure(c, d) {
    // Une ligne brisée, comme un éclair couché
    disc(c, d, `${TEAL}22`);
    const line = [[-1.05, 0.34], [-0.58, -0.16], [-0.3, 0.14], [0.06, -0.38], [0.26, 0.1], [0.62, -0.14], [1.05, -0.4]].map(([x, y]) => [x * d, y * d]);
    const twigs = [[1, -0.72, -0.62], [3, 0.24, -0.8], [4, 0.1, 0.62]];
    for (const [w, color] of [[9, '#fff8ea'], [4, INK]]) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.lineJoin = 'round';
      c.beginPath();
      line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      for (const [i, x, y] of twigs) {
        c.moveTo(...line[i]);
        c.lineTo(x * d, y * d);
      }
      c.stroke();
    }
  },
  arrivee(c, d, rand, { deg }) {
    c.rotate(((deg + 180) * Math.PI) / 180);
    shape(c, [[-26, -13], [8, -13], [8, -31], [48, 0], [8, 31], [8, 13], [-26, 13]], TEAL, 3.4);
  },
};
