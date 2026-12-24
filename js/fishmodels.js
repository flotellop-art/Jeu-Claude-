// Les poissons du lamparo en trois dimensions, vus d'en haut, à partir du même `look` que leurs portraits (voir fishart.js).
// Un poisson mesure deux unités, du bout de la queue (-1) au nez (1) ; le shader le fait onduler.
import { Builder, TAU, shade } from './models.js';
import { ball } from './drifters.js';

// Des tranches de la queue au nez : [x, demi-largeur, demi-hauteur].
const SHAPES = {
  fuseau: [[-0.74, 0.07, 0.1], [-0.3, 0.21, 0.26], [0.15, 0.28, 0.34], [0.6, 0.21, 0.26], [0.98, 0.05, 0.06]],
  gros: [[-0.7, 0.1, 0.13], [-0.3, 0.31, 0.38], [0.1, 0.41, 0.48], [0.6, 0.33, 0.38], [1, 0.08, 0.1]],
  haut: [[-0.66, 0.09, 0.12], [-0.3, 0.27, 0.5], [0.1, 0.35, 0.62], [0.6, 0.27, 0.46], [1, 0.07, 0.1]],
  long: [[-1.5, 0.04, 0.05], [-0.9, 0.13, 0.14], [-0.1, 0.19, 0.2], [0.6, 0.19, 0.2], [1.1, 0.16, 0.17], [1.35, 0.05, 0.06]],
  plat: [[-0.72, 0.1, 0.06], [-0.3, 0.52, 0.12], [0.15, 0.64, 0.14], [0.6, 0.48, 0.12], [1, 0.09, 0.06]],
  lune: [[-0.72, 0.14, 0.3], [-0.4, 0.34, 0.68], [0.1, 0.4, 0.82], [0.6, 0.31, 0.62], [0.9, 0.08, 0.2]],
};
const BANDS = 10; // tranches de peau, pour les rayures
const STRIPED = { larges: [2, 3, 6], raies: [2, 4, 6, 8], tigre: [2, 4, 6], plaques: [2, 4, 6, 8], spires: [1, 3, 5, 7], echarpe: [8], moitie: [0, 1, 2, 3, 4], trainee: [1, 2, 5], eclair: [3, 4, 7], ecailles: [2, 4, 6], bandes: [], aurore: [2, 3, 6, 7], facettes: [1, 3, 5, 7], cicatrice: [5] };

function skin(b, { form, c, d, a, marks, lueur = 0 }) {
  const shape = SHAPES[form];
  const at = (x) => {
    const i = Math.max(1, shape.findIndex((s) => s[0] >= x - 1e-6));
    const [p, q] = [shape[i - 1], shape[i]];
    const k = (x - p[0]) / (q[0] - p[0]);
    const soft = k * k * (3 - 2 * k);
    return { x, w: p[1] + (q[1] - p[1]) * soft, h: p[2] + (q[2] - p[2]) * soft };
  };
  const [from, to] = [shape[0][0], shape.at(-1)[0]];
  const marked = STRIPED[marks] ?? [];
  const rows = Array.from({ length: BANDS + 1 }, (_, i) => ({ ...at(from + ((to - from) * i) / BANDS), y: 0, color: marked.includes(i) ? a : c }));
  b.loft(rows, 6, { belly: d, glow: lueur });
  // Une raie de lumière sur le dos : c'est elle qu'on voit briller.
  const back = marks === 'bandes' || marks === 'points' || marks === 'hublots' || marks === 'notes' ? a : shade(c, 1.35);
  for (let i = 2; i < BANDS - 1; i++) {
    const [p, q] = [rows[i], rows[i + 1]];
    if (marks !== 'bandes' && i % 2) continue;
    b.quad([p.x, p.h * 0.95 + 0.02, -p.w * 0.2], [q.x, q.h * 0.95 + 0.02, -q.w * 0.2], [q.x, q.h * 0.95 + 0.02, q.w * 0.2], [p.x, p.h * 0.95 + 0.02, p.w * 0.2], back, Math.max(0.12, lueur));
  }
  // La queue s'ouvre à plat : vue d'en haut, une nageoire droite ne serait qu'un trait.
  const [tail, wide] = [from, form === 'long' ? 0.16 : 0.4];
  for (const s of [-1, 1]) {
    b.tri([tail + 0.1, 0.04, 0], [tail - 0.52, 0.12, s * wide], [tail - 0.3, 0.05, 0], a, lueur);
    if (form !== 'long') b.tri([0.42, 0, s * at(0.42).w * 0.9], [-0.1, -0.06, s * (at(0.1).w + 0.42)], [0.02, 0, s * at(0.02).w * 0.9], a, lueur);
    // Les yeux
    const e = at(to - 0.36);
    b.box(e.x, e.h * 0.35, s * e.w * 0.92, 0.2, 0.2, 0.1, '#ffffff', { glow: 0.35 });
    b.box(e.x + 0.04, e.h * 0.35 + 0.08, s * (e.w * 0.92 + 0.02), 0.1, 0.14, 0.1, '#10141c');
  }
  if (form !== 'plat' && form !== 'long') b.quad([0.45, at(0.45).h * 0.9, 0], [0.12, at(0.1).h + 0.24, 0], [-0.32, at(-0.3).h + 0.14, 0], [-0.4, at(-0.4).h * 0.9, 0], a, lueur);
  return at;
}

const OTHERS = {
  raie(b, { c, a, d }) {
    for (const s of [-1, 1]) {
      b.tri([1, 0.04, 0], [0.05, 0.02, s * 1.25], [0.1, 0.24, 0], c);
      b.tri([0.1, 0.24, 0], [0.05, 0.02, s * 1.25], [-0.75, 0.06, 0], shade(c, 0.86));
      b.box(0.62, 0.16, s * 0.2, 0.16, 0.14, 0.12, '#ffffff', { glow: 0.35 });
    }
    b.box(-1.25, 0, 0, 1.1, 0.07, 0.07, shade(c, 0.7));
    for (const [r, y, color] of [[0.46, 0.24, '#2f5fb0'], [0.31, 0.26, d], [0.16, 0.28, a]]) b.lathe(0.08, 0, [{ y, r, color, glow: 0.12 }], 12);
  },
  etoile(b, { c, a, lueur }) {
    for (let i = 0; i < 5; i++) {
      const at = (k, r, y) => [Math.cos(((i + k) / 5) * TAU) * r, y, Math.sin(((i + k) / 5) * TAU) * r];
      b.tri([0, 0.34, 0], at(0, 1.1, 0.02), at(0.5, 0.46, 0.06), c, lueur);
      b.tri([0, 0.34, 0], at(-0.5, 0.46, 0.06), at(0, 1.1, 0.02), shade(c, 1.12), lueur);
      b.box(...at(0, 0.5, 0.17), 0.12, 0.06, 0.12, a, { glow: 0.6 });
    }
  },
  papier(b, { c, d }) {
    for (const s of [-1, 1]) {
      b.quad([1, 0.02, 0], [0.45, 0.22, s * 0.5], [-0.35, 0.2, s * 0.2], [-0.35, 0.02, 0], s < 0 ? c : d, 0.3);
      b.tri([-0.35, 0.05, 0], [-0.35, 0.2, s * 0.2], [-1, 0.24, s * 0.56], s < 0 ? c : d, 0.3);
      b.box(0.5, 0.17, s * 0.24, 0.13, 0.08, 0.1, '#10141c');
    }
  },
  hippo(b, { c, d, a }) {
    const spine = [[0.1, 1.9, 0.26], [-0.1, 1.55, 0.3], [-0.2, 1.15, 0.36], [-0.12, 0.75, 0.32], [0.05, 0.4, 0.22], [0.26, 0.2, 0.14], [0.4, 0.34, 0.1]];
    for (const [x, y, r] of spine) ball(b, x, y, 0, r, y > 1.7 ? c : shade(c, 0.94));
    b.box(0.42, 1.8, 0, 0.6, 0.16, 0.16, d);
    b.tri([-0.4, 1.4, 0], [-0.85, 1.25, 0], [-0.45, 0.9, 0], a);
    for (const s of [-1, 1]) b.box(0.22, 1.92, s * 0.22, 0.13, 0.13, 0.08, '#10141c');
  },
};

// Ce que chacun porte en plus. `at` donne la largeur et la hauteur du corps.
const WEAR = {
  couronne(b, { a }, at) {
    const { h } = at(0.62);
    b.lathe(0.62, 0, [{ y: h * 0.8, r: 0.2, color: a, glow: 0.5 }, { y: h * 0.8 + 0.22, r: 0.26, color: a, glow: 0.5 }], 8, { cap: false });
    for (let i = 0; i < 5; i++) b.box(0.62 + Math.cos((i / 5) * TAU) * 0.25, h * 0.8 + 0.2, Math.sin((i / 5) * TAU) * 0.25, 0.08, 0.2, 0.08, a, { top: 0, glow: 0.6 });
  },
  lanterne(b, { a }) {
    b.box(0.95, 0.62, 0, 0.7, 0.05, 0.05, '#5a4f8a');
    b.box(0.62, 0.4, 0, 0.06, 0.25, 0.06, '#5a4f8a');
    ball(b, 1.36, 0.62, 0, 0.17, a, 0.95);
  },
  epee: (b, { d }) => b.loft([{ x: 0.9, h: 0.07, w: 0.09, color: d }, { x: 2.1, h: 0.01, w: 0.02, color: '#ffffff' }], 4, { glow: 0.3 }),
  heaume(b, _, at) {
    for (const x of [0.35, 0.55, 0.75]) b.loft([{ x, ...grown(at(x)), color: '#c3cfda' }, { x: x + 0.2, ...grown(at(x + 0.2)), color: '#a9b7c4' }], 8);
    b.tri([0.4, at(0.4).h, 0], [-0.1, at(0.4).h + 0.5, 0], [-0.25, at(0.1).h + 0.1, 0], '#d6433a');
  },
  turban(b, { a }, at) {
    ball(b, 0.55, at(0.55).h + 0.12, 0, 0.3, '#f4ecd8');
    ball(b, 0.72, at(0.55).h + 0.28, 0, 0.09, a, 0.8);
  },
  pipe(b) {
    b.box(1.12, -0.02, 0.1, 0.3, 0.07, 0.07, '#5a3a22');
    b.box(1.28, 0, 0.1, 0.16, 0.22, 0.16, '#7a4a2a', { topColor: '#ff9a4a', glow: 0.2 });
  },
  bosse: (b, { c }, at) => ball(b, -0.05, at(-0.05).h, 0, 0.3, c),
  ailes(b, { a }) {
    for (const s of [-1, 1]) b.quad([0.4, 0.12, s * 0.2], [0.05, 0.2, s * 1.25], [-0.35, 0.16, s * 1.05], [-0.15, 0.1, s * 0.2], a, 0.12);
  },
  nez: (b) => ball(b, 1.02, 0, 0, 0.13, '#ff3b2e', 0.5),
  oreilles(b, { c, a }, at) {
    for (const s of [-1, 1]) {
      b.tri([0.75, at(0.6).h * 0.7, s * 0.08], [0.2, at(0.4).h + 0.2, s * 0.7], [0.35, at(0.4).h * 0.8, s * 0.1], c);
      b.tri([0.66, at(0.6).h * 0.75, s * 0.12], [0.3, at(0.4).h + 0.2, s * 0.56], [0.42, at(0.4).h * 0.85, s * 0.13], a);
    }
  },
  cle(b, { a }, at) {
    b.box(0, at(0).h * 0.9, 0, 0.07, 0.26, 0.07, a);
    for (const s of [-1, 1]) b.box(0, at(0).h * 0.9 + 0.24, s * 0.16, 0.08, 0.2, 0.26, a, { glow: 0.2 });
  },
  marteau(b, { d }) {
    b.box(0.95, -0.12, 0, 0.3, 0.26, 1.3, d);
    b.box(1.45, 0, 0, 0.4, 0.05, 0.05, '#c9d6da', { glow: 0.2 });
    b.box(1.66, -0.06, 0, 0.05, 0.18, 0.18, '#c9d6da', { glow: 0.2 });
  },
  turbine(b, { a }) {
    b.lathe(0.05, 0, [{ y: 0.12, r: 0.34, color: '#4a5560' }, { y: 0.22, r: 0.34, color: '#4a5560' }], 10);
    for (let i = 0; i < 3; i++) b.place([0.05, 0.22, 0], (i / 3) * Math.PI, () => b.box(0, 0, 0, 0.56, 0.05, 0.1, a, { glow: 0.4 }));
    for (const z of [-0.24, 0, 0.24]) b.box(-1.0, 0, z, 0.3, 0.09, 0.09, '#ff9f4a', { glow: 0.9 });
  },
  pedoncule: (b, { a }) => b.box(-1.55, -0.05, 0, 0.3, 0.14, 0.2, a),
  meche: (b, { a }, at) => b.tri([0.7, at(0.6).h, -0.1], [0.15, at(0.3).h + 0.3, 0.2], [0.5, at(0.5).h, 0.22], a, 0.15),
};
const grown = ({ w, h }) => ({ w: w + 0.05, h: h + 0.05 });

// Ce qui ne nage pas, et flotte de travers.
const THINGS = {
  botte(b, { c, a, flip }) {
    const s = flip ? -1 : 1;
    b.box(-0.35, 0, 0, 0.66, 1.3, 0.6, c, { topColor: '#1c1712' });
    b.box(0.3, 0, 0.06 * s, 0.9, 0.5, 0.6, c, { top: 0.8 });
    b.box(0, -0.16, 0.03 * s, 1.5, 0.18, 0.7, a);
    b.box(-0.35, 1.2, 0, 0.74, 0.2, 0.68, a, { topColor: '#1c1712' });
  },
  casserole(b, { c, a }) {
    b.lathe(-0.25, 0, [{ y: -0.2, r: 0.5, color: c }, { y: 0.05, r: 0.66, color: c }, { y: 0.55, r: 0.68, color: shade(c, 1.2) }, { y: 0.5, r: 0.6, color: '#3a444c' }, { y: 0.1, r: 0.56, color: '#2a3238' }], 12);
    b.box(0.95, 0.36, 0, 1.1, 0.14, 0.2, a);
  },
  cle(b, { c }) {
    b.lathe(-0.8, 0, [{ y: 0, r: 0.5, color: c, glow: 0.3 }, { y: 0.16, r: 0.5, color: c, glow: 0.3 }, { y: 0.16, r: 0.28, color: c, glow: 0.3 }, { y: 0, r: 0.28, color: c }], 10, { cap: false });
    b.box(0.35, 0, 0, 1.4, 0.16, 0.2, c, { glow: 0.3 });
    for (const x of [0.7, 0.98]) b.box(x, 0, 0.24, 0.16, 0.16, 0.36, c, { glow: 0.3 });
  },
  boussole(b, { c, a }) {
    b.lathe(0, 0, [{ y: -0.1, r: 0.8, color: c }, { y: 0.2, r: 0.9, color: c }, { y: 0.22, r: 0.72, color: '#f6ecd2', glow: 0.3 }], 14);
    b.tri([0.6, 0.28, 0], [0, 0.28, -0.14], [0, 0.28, 0.14], a, 0.4);
    b.tri([-0.6, 0.28, 0], [0, 0.28, 0.14], [0, 0.28, -0.14], '#8a98a2', 0.3);
  },
  parapluie(b, { c, a }) {
    for (let i = 0; i < 8; i++) {
      const at = (k, r, y) => [Math.cos(((i + k) / 8) * TAU) * r, y, Math.sin(((i + k) / 8) * TAU) * r];
      b.tri([0, 0, 0], at(0, 1.1, 0.62), at(1, 1.1, 0.62), i % 2 ? c : shade(c, 0.8), 0.1);
    }
    b.box(0, 0, 0, 0.08, 1.5, 0.08, a);
  },
  arrosoir(b, { c, a }) {
    b.lathe(-0.2, 0, [{ y: -0.2, r: 0.55, color: c }, { y: 0.7, r: 0.5, color: c }, { y: 0.7, r: 0.4, color: '#20342a' }], 10);
    b.loft([{ x: 0.2, y: 0.1, h: 0.1, w: 0.1, color: c }, { x: 1.1, y: 0.8, h: 0.07, w: 0.07, color: c }, { x: 1.2, y: 0.9, h: 0.2, w: 0.24, color: a }], 6);
    b.box(-0.2, 0.95, 0, 0.8, 0.09, 0.1, a);
  },
  peigne(b, { c, a }) {
    b.box(0, 0, -0.3, 2.0, 0.14, 0.34, c, { topColor: a, glow: 0.1 });
    for (let i = 0; i < 10; i++) if (i !== 5 && i !== 6) b.box(-0.92 + i * 0.205, 0, 0.12, 0.1, 0.1, 0.56, c);
  },
  reveil(b, { c, a }) {
    b.lathe(0, 0, [{ y: 0, r: 0.8, color: c }, { y: 0.4, r: 0.8, color: c }, { y: 0.44, r: 0.62, color: a, glow: 0.35 }], 14);
    for (const s of [-1, 1]) ball(b, -0.78, 0.25, s * 0.45, 0.3, shade(c, 1.15));
    b.box(0.16, 0.45, 0, 0.42, 0.05, 0.08, '#1b2228');
    b.box(-0.02, 0.45, 0.17, 0.08, 0.05, 0.38, '#1b2228');
  },
};

export function fishModel(look) {
  const b = new Builder();
  if (look.objet) THINGS[look.objet](b, look);
  else if (OTHERS[look.form]) OTHERS[look.form](b, look);
  else {
    const at = skin(b, look);
    WEAR[look.plus]?.(b, look, at);
  }
  return b.build();
}

// Le phoque. Il a l'air innocent : c'est son métier.
export function sealModel(coat) {
  const b = new Builder();
  const [back, belly] = [coat, shade(coat, 1.4)];
  b.loft([[-2.5, 0.1, 0.12], [-1.9, 0.34, 0.3], [-1.0, 0.75, 0.62], [0, 1.0, 0.86], [0.9, 0.9, 0.84], [1.5, 0.62, 0.7], [2.05, 0.66, 0.68], [2.55, 0.42, 0.42], [2.8, 0.14, 0.16]].map(([x, w, h], i) => ({ x, w, h, y: i > 4 ? 0.28 : 0, color: i % 3 === 1 ? shade(back, 0.88) : back })), 9, { belly });
  for (const s of [-1, 1]) {
    b.tri([-2.3, 0.15, s * 0.1], [-3.5, 0.2, s * 1.05], [-2.9, 0.15, 0], shade(back, 0.7));
    b.quad([1.05, 0.3, s * 0.8], [0.5, 0.2, s * 2.1], [-0.2, 0.2, s * 1.95], [0.2, 0.3, s * 0.85], shade(back, 0.7)); // les nageoires, étalées
    for (const [x, z, r] of [[0.7, 0.42, 0.24], [-0.3, 0.5, 0.2], [-1.1, 0.26, 0.17], [0.15, 0.2, 0.15]]) ball(b, x, 0.82 - Math.abs(x) * 0.13 - z * 0.24, s * z, r, shade(back, 0.55)); // ses taches
    ball(b, 2.32, 0.62, s * 0.34, 0.15, '#0d1016');
    b.box(2.38, 0.72, s * 0.38, 0.06, 0.06, 0.06, '#ffffff', { glow: 0.9 });
    ball(b, 2.7, 0.2, s * 0.14, 0.19, belly);
    for (const k of [-0.1, 0.1]) b.quad([2.75, 0.24, s * 0.2], [2.95 + k, 0.3, s * 0.85], [2.95 + k, 0.33, s * 0.85], [2.75, 0.28, s * 0.2], '#ffffff', 0.4);
  }
  ball(b, 2.86, 0.4, 0, 0.12, '#0d1016');
  return b.build();
}

// Le flotteur du filet.
export function corkModel(color) {
  const b = new Builder();
  ball(b, 0, 0.1, 0, 0.52, color, 0.12);
  b.lathe(0, 0, [{ y: -0.05, r: 0.56, color: '#fff3dc', glow: 0.1 }, { y: 0.14, r: 0.56, color: '#fff3dc', glow: 0.1 }], 9, { cap: false });
  return b.build();
}
