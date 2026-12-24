// Le fantôme d'une épreuve, à l'image : un faisceau pâle, son cercle sur l'eau et deux petits yeux au milieu.
import { Color, Vector4 } from '../vendor/three.min.js';
import { CREAM } from './fx.js';

const MINE = [0.62, 0.78, 1]; // sa propre lumière d'avant
const THEIRS = [1, 0.4, 0.3]; // celle de quelqu'un d'autre

export const newGhost = () => ({ x: 0, y: 0, a: 0, R: 0, seen: false, tint: MINE, aim: { value: new Vector4(0, 0, 1, 0) }, col: { value: new Color() } });

// `w.phantom` : { x, y, held, rival }, ou null. `R` : la taille du faisceau de cette nuit, 0 quand il n'y en a pas.
export function drawGhost(w, R, dt) {
  const { phantom: p, ghost: g } = w;
  g.a += ((p ? (p.held ? 1 : 0.45) : 0) - g.a) * Math.min(1, dt * 6);
  if (p) {
    // Les relevés sont espacés : on arrondit les angles.
    const near = g.seen ? Math.min(1, dt * 9) : 1;
    g.x += (p.x - g.x) * near;
    g.y += (p.y - g.y) * near;
    g.tint = p.rival ? THEIRS : MINE;
  }
  g.R = R || g.R;
  g.seen = !!p;
  g.aim.value.w = 0;
  if (g.a < 0.02) return;
  const t = w.time;
  g.aim.value.set(g.x, g.y, g.R * 0.9, 0.32 * g.a);
  g.col.value.setRGB(...g.tint);
  w.glow.put(g.x, 0.9, g.y, g.R * 1.25, g.tint, (0.9 + 0.1 * Math.sin(t * 3)) * g.a, 2);
  w.addSeaGlow(g.x, g.y, g.R * 1.1, 0.3 * g.a, g.tint);
  // Deux yeux, qui clignent.
  const wink = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1;
  for (const s of [-1, 1]) w.glow.put(g.x + s * 0.95, 2.2 + Math.sin(t * 2.2) * 0.3, g.y, 1.35 * wink, CREAM, 0.95 * g.a);
}
