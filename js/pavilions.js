// Les six constructions de l'île de la Mer miroir. village.js les place autour du phare.
import { Builder, TAU, shade } from './models.js';
import { drawSwan } from './crystal.js';

const IVORY = '#f6efe0';
const INK = '#2f2850';
const GILT = '#e8bd62';
const ROSE = '#c43a4c';
const WARM = '#ffdc9a';
const TEAL = '#3f8f96';
const SKY = '#b9d2f2';

const at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
const ball = (b, x, y, z, r, color, glow = 0) => b.lathe(x, z, [{ y: y - r, r: r * 0.3, color: shade(color, 0.85), glow }, { y: y - r * 0.5, r: r * 0.86, color, glow }, { y: y + r * 0.4, r: r * 0.92, color: shade(color, 1.08), glow }, { y: y + r, r: r * 0.25, color: shade(color, 1.15), glow }], 9);

// --- La gloriette

export function gloriette(b) {
  b.lathe(0, 0, [{ y: 0, r: 2.0, color: '#8f8cba' }, { y: 0.3, r: 1.9, color: '#c9c6e2' }, { y: 0.32, r: 1.7, color: IVORY }], 8, { turn: TAU / 16 });
  for (let i = 0; i < 8; i++) {
    const [a, z] = [(i / 8) * TAU + TAU / 16, ((i + 1) / 8) * TAU + TAU / 16];
    b.pole(...at(1.6, a, 0.3), 2.3, 0.07, IVORY);
    if (i !== 1) {
      // La rambarde, et ses croisillons
      b.quad(at(1.6, a, 0.95), at(1.6, z, 0.95), at(1.6, z, 1.06), at(1.6, a, 1.06), GILT);
      b.quad(at(1.6, a, 0.4), at(1.6, a, 0.52), at(1.6, z, 0.95), at(1.6, z, 0.83), IVORY);
      b.quad(at(1.6, z, 0.4), at(1.6, z, 0.52), at(1.6, a, 0.95), at(1.6, a, 0.83), IVORY);
    }
    // Un toit en écailles qui se redresse, puis une lanterne tout en haut
    const color = i % 2 ? TEAL : shade(TEAL, 1.22);
    b.quad(at(2.0, a, 2.5), at(2.0, z, 2.5), at(1.15, z, 3.05), at(1.15, a, 3.05), color);
    b.quad(at(1.15, a, 3.05), at(1.15, z, 3.05), at(0.35, z, 3.9), at(0.35, a, 3.9), shade(color, 1.1));
    b.quad(at(2.0, a, 2.3), at(2.0, z, 2.3), at(2.0, z, 2.5), at(2.0, a, 2.5), i % 2 ? IVORY : GILT);
    b.box(...at(1.98, a, 2.1), 0.17, 0.2, 0.17, WARM, { glow: 1 });
  }
  ball(b, 0, 4.1, 0, 0.26, WARM, 1);
  // Un pupitre et une chaise : le violon est resté dessus
  b.pole(0.35, 0.3, 0, 0.85, 0.04, INK);
  b.quad([0.2, 1.1, -0.35], [0.2, 1.1, 0.35], [0.5, 1.5, 0.35], [0.5, 1.5, -0.35], IVORY);
  b.box(-0.55, 0.3, 0, 0.5, 0.5, 0.5, ROSE);
  b.box(-0.55, 0.8, 0, 0.55, 0.13, 0.26, '#a8602f', { glow: 0.1 });
}

// --- Le souffleur de verre, sur le port

const HUES = ['#7fd0e6', '#ff9a7a', '#c9a0f0', '#ffd98c', '#8fe0b0'];
export function glassblower(b) {
  b.place([-2.9, 0.95, -2.2], 0.12, () => {
    // Le four, son feu et sa cheminée
    b.lathe(0, 0, [{ y: 0, r: 1.05, color: '#6a4a52' }, { y: 0.9, r: 1.0, color: '#8f6058' }, { y: 1.6, r: 0.62, color: '#a87060' }, { y: 1.9, r: 0.34, color: '#8f6058' }], 9);
    b.pole(0, 1.8, 0, 1.5, 0.22, '#6a4a52');
    for (const a of [0.55, 1.57, 2.6]) b.place(at(0.92, a, 0.42), a, () => {
      b.box(0, 0, 0, 0.3, 0.5, 0.56, '#3a2430');
      b.box(0.08, 0.06, 0, 0.26, 0.36, 0.42, '#ffa23c', { glow: 1 });
    });
  });
  b.place([0.2, 0.95, -3.5], 0, () => {
    // L'étal : des boules, des flacons, une carafe
    b.box(0, 0, 0, 2.7, 0.75, 0.95, INK, { topColor: '#5c5488' });
    for (let i = 0; i < 6; i++) ball(b, -1.08 + i * 0.43, 0.98 + (i % 2) * 0.1, 0.12, 0.17 + (i % 3) * 0.045, HUES[i % 5], 0.65);
    for (const s of [-1, 1]) b.pole(s * 1.3, 0, -0.35, 2.3, 0.06, GILT);
    b.box(0, 2.2, -0.35, 2.8, 0.08, 0.08, GILT);
    for (let i = 0; i < 5; i++) {
      const [x, h] = [-1.0 + i * 0.5, 0.32 + ((i * 7) % 4) * 0.12];
      b.box(x, 2.2 - h, -0.35, 0.025, h, 0.025, GILT);
      ball(b, x, 2.05 - h, -0.35, 0.17, HUES[(i + 2) % 5], 0.8);
    }
  });
  b.place([3.0, 0.95, -2.1], -0.2, () => {
    // Des vitres qui attendent un phare, debout dans leur râtelier
    b.box(0, 0, 0, 1.7, 0.16, 1.1, '#8a6242');
    for (let i = 0; i < 4; i++) {
      const x = -0.6 + i * 0.4;
      b.quad([x, 0.16, -0.5], [x, 0.16, 0.5], [x + 0.22, 1.7, 0.5], [x + 0.22, 1.7, -0.5], i % 2 ? SKY : '#d9e8fb', 0.45);
    }
    for (const z of [-0.55, 0.55]) b.box(0.15, 0.7, z, 1.6, 0.1, 0.08, '#8a6242');
  });
}

// --- La maison à l'envers

export function upsideDown(b) {
  // Elle tient sur sa cheminée et sur la pointe de son toit
  const [w, d, eave, top] = [1.75, 1.25, 1.75, 4.0];
  const roof = '#c9603f';
  for (const s of [-1, 1]) {
    b.quad([-w - 0.3, 0.12, 0], [w + 0.3, 0.12, 0], [w + 0.3, eave, s * (d + 0.32)], [-w - 0.3, eave, s * (d + 0.32)], s > 0 ? roof : shade(roof, 0.86));
    b.tri([s * w, 0.3, 0], [s * w, eave, -d], [s * w, eave, d], shade(IVORY, 0.9));
    for (let i = 1; i < 4; i++) b.quad([-w - 0.32, 0.12 + i * 0.4, s * i * 0.392], [w + 0.32, 0.12 + i * 0.4, s * i * 0.392], [w + 0.32, 0.18 + i * 0.4, s * (i * 0.392 + 0.08)], [-w - 0.32, 0.18 + i * 0.4, s * (i * 0.392 + 0.08)], shade(roof, 0.72));
  }
  b.box(0, eave, 0, w * 2, top - eave, d * 2, IVORY, { topColor: '#8a6242' });
  b.box(0, top, 0, w * 2 + 0.2, 0.2, d * 2 + 0.2, '#8f8cba', { topColor: '#7ba069' });
  b.box(1.0, 0, 0.75, 0.42, 1.2, 0.42, '#a8584a');
  for (const s of [-1, 1]) {
    // La porte, en haut, avec sa marche ; les fenêtres, volets et pots de fleurs la tête en bas
    b.box(0, top - 1.45, s * (d + 0.02), 0.72, 1.45, 0.08, TEAL);
    b.box(0.2, top - 0.75, s * (d + 0.07), 0.1, 0.1, 0.08, GILT, { glow: 0.6 });
    b.box(0, top, s * (d + 0.3), 0.95, 0.16, 0.5, '#8f8cba');
    for (const x of [-1.1, 1.1]) {
      b.box(x, top - 1.45, s * (d + 0.02), 0.5, 0.62, 0.08, WARM, { glow: 1 });
      for (const k of [-1, 1]) b.box(x + k * 0.36, top - 1.48, s * (d + 0.03), 0.19, 0.68, 0.08, TEAL);
      b.box(x, top - 0.82, s * (d + 0.14), 0.62, 0.16, 0.24, '#a8584a');
      for (let i = 0; i < 3; i++) b.box(x - 0.2 + i * 0.2, top - 1.02, s * (d + 0.15), 0.15, 0.2, 0.15, i % 2 ? '#ff9ab0' : ROSE, { glow: 0.2 });
    }
  }
  // Le lampadaire du perron, et la girouette plantée au sol
  b.pole(-1.45, top + 0.2, 0.9, 1.1, 0.05, INK);
  b.box(-1.45, top + 1.25, 0.9, 0.3, 0.36, 0.3, WARM, { glow: 1 });
}

// --- Le grand miroir, qui bascule sur ses tourillons

const GLASS_H = 3.3;
export function mirrorStand(b) {
  b.box(0, 0, 0, 0.9, 0.22, 3.2, GILT);
  for (const s of [-1, 1]) {
    b.box(0, 0.1, s * 1.42, 0.26, 2.7, 0.26, GILT, { top: 0.8 });
    b.box(0, 0, s * 1.42, 1.7, 0.2, 0.34, shade(GILT, 0.85));
    ball(b, 0, 2.95, s * 1.42, 0.2, '#f4d488', 0.3);
  }
  for (const [x, z, c] of [[0.95, 0.7, ROSE], [1.15, -0.4, '#6f5aa8'], [0.9, -1.0, TEAL]]) b.lathe(x, z, [{ y: 0, r: 0.26, color: c }, { y: 0.16, r: 0.3, color: shade(c, 1.15) }], 8);
}
export function mirrorGlass() {
  return [{ at: [0, 2.15, 0], swing: ['z', 0.16, 0.55], light: [0.75, 0.85, 1], make: () => {
    const b = new Builder();
    const n = 20;
    const p = (i, k, x) => {
      const a = (i / n) * TAU;
      return [x, Math.sin(a) * (GLASS_H / 2) * k, Math.cos(a) * 1.16 * k];
    };
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      // Un dégradé en biais : on dirait que le ciel est dedans
      const m = Math.sin((i / n) * TAU + 0.9);
      b.tri([s * 0.06, 0, 0], p(i, 0.88, s * 0.06), p(i + 1, 0.88, s * 0.06), shade('#8fb2e8', 1 + m * 0.35), 0.5 + m * 0.18);
      b.quad(p(i, 0.86, s * 0.08), p(i + 1, 0.86, s * 0.08), p(i + 1, 1, s * 0.14), p(i, 1, s * 0.14), i % 2 ? GILT : '#f4d488', 0.12);
    }
    for (let i = 0; i < n; i++) b.quad(p(i, 1, -0.14), p(i + 1, 1, -0.14), p(i + 1, 1, 0.14), p(i, 1, 0.14), '#b8862e');
    for (const s of [-1, 1]) for (const [y, h] of [[0.35, 0.95], [-0.15, 0.6]]) b.quad([s * 0.1, y - h / 2, -0.55 + y], [s * 0.1, y - h / 2 + 0.12, -0.45 + y], [s * 0.1, y + h / 2 + 0.12, 0.25 + y], [s * 0.1, y + h / 2, 0.15 + y], '#f4faff', 0.9);
    b.box(0, GLASS_H / 2 - 0.02, 0, 0.3, 0.42, 0.5, '#f4d488', { top: 0.3, glow: 0.4 });
    return b.build();
  } }];
}

// --- Le bassin aux cygnes

export function pond(b) {
  b.lathe(0, 0, [{ y: 0, r: 2.35, color: '#6a66a0' }, { y: 0.42, r: 2.25, color: '#a8a4cc' }, { y: 0.46, r: 1.95, color: '#c9c6e2' }], 16, { cap: false });
  b.lathe(0, 0, [{ y: 0.3, r: 1.98, color: '#4f86c0', glow: 0.25 }, { y: 0.31, r: 1.2, color: '#8fc2ea', glow: 0.35 }, { y: 0.32, r: 0.4, color: '#d9f0ff', glow: 0.5 }], 16);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    b.lathe(...[Math.cos(a) * 1.6, Math.sin(a) * 1.6], [{ y: 0.33, r: 0.24, color: '#4f8a6a' }, { y: 0.36, r: 0.2, color: '#76b48a' }], 7);
    if (i % 2) ball(b, Math.cos(a) * 1.6, 0.47, Math.sin(a) * 1.6, 0.12, '#ffc9dc', 0.5);
  }
  // Un saule d'argent qui se penche dessus
  b.quad([-2.3, 0, -1.2], [-2.0, 0, -1.4], [-1.3, 3.0, -0.8], [-1.5, 3.0, -0.7], '#6a5a6c');
  b.lathe(-1.35, -0.75, [{ y: 2.7, r: 1.0, color: '#7fa89a' }, { y: 3.4, r: 1.25, color: '#a4c8b8' }, { y: 4.0, r: 0.35, color: '#c4e0d2' }], 9);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU;
    const [x, z] = [-1.35 + Math.cos(a) * 1.12, -0.75 + Math.sin(a) * 1.12];
    const h = 1.0 + ((i * 5) % 4) * 0.28;
    b.quad([x - Math.sin(a) * 0.13, 2.95, z + Math.cos(a) * 0.13], [x + Math.sin(a) * 0.13, 2.95, z - Math.cos(a) * 0.13], [x + Math.cos(a) * 0.12, 2.95 - h, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.12, 2.95 - h, z + Math.sin(a) * 0.12], i % 2 ? '#a4c8b8' : '#8fb8a8');
  }
}
const cygnet = (kind, k) => () => {
  const b = new Builder();
  b.place([0, 0, 0], 0, () => drawSwan(b, kind), k);
  return b.build();
};
export const swans = () => [
  { at: [0.25, 0.3, 0.25], orbit: [0.95, 0.3, 0], make: cygnet('blanc', 0.15) },
  { at: [0.25, 0.3, 0.25], orbit: [0.95, 0.3, 2.7], make: cygnet('noir', 0.15) },
];

// --- La boîte à musique

export function musicBox(b) {
  b.box(0, 0, 0, 3.3, 1.25, 2.6, ROSE, { topColor: '#7d2438' });
  for (const y of [0, 1.12]) b.box(0, y, 0, 3.45, 0.16, 2.75, GILT);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.quad([-1.2 + i * 0.8, 0.62, s * 1.32], [-0.98 + i * 0.8, 0.36, s * 1.32], [-0.76 + i * 0.8, 0.62, s * 1.32], [-0.98 + i * 0.8, 0.88, s * 1.32], '#f4d488', 0.25);
  // Le couvercle ouvert, doublé de miroir
  b.quad([-1.65, 1.25, -1.25], [-1.65, 1.25, 1.25], [-2.45, 3.6, 1.25], [-2.45, 3.6, -1.25], ROSE);
  b.quad([-1.52, 1.3, -1.12], [-1.52, 1.3, 1.12], [-2.28, 3.45, 1.12], [-2.28, 3.45, -1.12], SKY, 0.5);
  b.quad([-1.54, 1.55, -0.7], [-1.54, 1.55, -0.5], [-2.2, 3.4, 0.6], [-2.2, 3.4, 0.4], '#f4faff', 0.9);
  for (const s of [-1, 1]) b.box(1.45, 1.25, s * 1.1, 0.2, 0.26, 0.2, WARM, { glow: 1 });
}
export function dancer() {
  return [
    { at: [0.3, 1.28, 0], spin: ['y', 1.1], light: [1, 0.86, 0.8], make: () => {
      const b = new Builder();
      const skin = '#f0c4a0';
      b.lathe(0, 0, [{ y: 0, r: 0.75, color: GILT }, { y: 0.12, r: 0.7, color: '#f4d488', glow: 0.2 }], 14);
      b.box(0, 0.12, 0, 0.1, 1.0, 0.1, skin); // sur une pointe
      b.quad([0, 0.98, -0.05], [0, 0.98, 0.05], [0.62, 0.72, 0.04], [0.62, 0.72, -0.04], skin);
      b.quad([0.62, 0.72, 0], [0.62, 0.8, 0], [0.06, 0.62, 0], [0.06, 0.54, 0], ROSE);
      for (let i = 0; i < 12; i++) {
        const [a, z] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
        b.tri([0, 1.22, 0], at(0.85, a, 1.02 + (i % 2) * 0.1), at(0.85, z, 1.02 + ((i + 1) % 2) * 0.1), i % 2 ? '#ffffff' : '#f7dbe4', 0.4);
      }
      b.box(0, 1.12, 0, 0.3, 0.55, 0.24, ROSE, { top: 1.15 });
      b.box(0, 1.66, 0, 0.12, 0.14, 0.12, skin);
      ball(b, 0, 1.96, 0, 0.19, skin);
      b.box(-0.04, 2.05, 0, 0.36, 0.14, 0.36, '#4a2c3a', { top: 0.6 });
      ball(b, -0.04, 2.28, 0, 0.11, '#4a2c3a');
      // Les bras en couronne
      for (const s of [-1, 1]) {
        b.quad([0, 1.6, s * 0.15], [0, 1.7, s * 0.16], [0, 2.12, s * 0.55], [0, 2.02, s * 0.52], skin);
        b.quad([0, 2.02, s * 0.52], [0, 2.12, s * 0.55], [0, 2.62, s * 0.14], [0, 2.52, s * 0.14], skin);
      }
      return b.build();
    } },
    { at: [0.4, 0.65, 1.42], spin: ['z', 0.9], make: () => {
      const b = new Builder();
      b.box(0, -0.06, 0.1, 0.12, 0.12, 0.4, GILT);
      b.box(0.24, -0.05, 0.3, 0.6, 0.1, 0.08, GILT);
      b.box(0.5, -0.1, 0.45, 0.17, 0.2, 0.3, IVORY);
      return b.build();
    } },
  ];
}
