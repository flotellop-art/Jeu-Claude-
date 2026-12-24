// La carte des distances : pour chaque point de la mer, le rocher le plus proche et les ombres portées par le phare.
// Le dessin de la mer (shaders.js) la lit pour l'écume, les ombres et la mémoire des récifs.
import { ISLAND_R } from './space.js';

const FAR = 16; // au-delà, un rocher ne change plus rien à l'eau

// `reefs` : { x, y, r, roof }. `none` : le numéro d'un point sans rocher ; `roofs` : ce qu'on ajoute à celui d'un toit d'Ys.
// Renvoie quatre octets par point : distance, ombre, numéro, ombre des toits.
// `down` : de combien le milieu de la carte est décalé vers le sud. Au-delà de `none` rochers, les numéros reprennent à zéro.
export function bakeDistances(reefs, w, h, nx, ny, none, roofs, down = 0) {
  const data = new Uint8Array(nx * ny * 4);
  const rocks = reefs.map((r, i) => {
    const d = Math.sqrt(r.x * r.x + r.y * r.y);
    const body = r.r * 0.86;
    const len = r.r * 4.2;
    const tip = r.y + (r.y / d) * len; // le bout de son ombre
    return {
      x: r.x, y: r.y, r: r.r, body, id: (i % none) + (r.roof ? roofs : 0), roof: Boolean(r.roof), d, ux: r.x / d, uy: r.y / d, len,
      top: Math.min(r.y - FAR - body, tip - r.r), low: Math.max(r.y + FAR + body, tip + r.r),
    };
  });
  let at = 0;
  for (let j = 0; j < ny; j++) {
    const y = ((j + 0.5) / ny - 0.5) * h + down;
    const pier = y > 8 && y < 27; // les jetées du port, et leurs têtes rondes
    const near = rocks.filter((r) => y > r.top && y < r.low);
    const count = near.length;
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx - 0.5) * w;
      const dist = Math.sqrt(x * x + y * y);
      let best = Math.min(FAR, Math.max(dist - ISLAND_R - 0.6, -4));
      if (pier) {
        const side = Math.abs(Math.abs(x) - 6);
        best = Math.min(best, Math.sqrt(side * side + (y - 19.2) * (y - 19.2)) - 1.6, Math.max(side - 1, y - 19.2));
      }
      let id = none;
      let shadow = 0;
      let veil = 0; // l'ombre des toits d'Ys, que la marée efface
      for (let k = 0; k < count; k++) {
        const r = near[k];
        const dx = x - r.x;
        const dy = y - r.y;
        const reach = best + r.body;
        if (reach > 0 && dx * dx + dy * dy < reach * reach) {
          best = Math.sqrt(dx * dx + dy * dy) - r.body;
          id = r.id;
        }
        if (dist <= r.d) continue;
        const along = x * r.ux + y * r.uy - r.d;
        if (along <= 0 || along >= r.len) continue;
        const lat = Math.abs(x * r.uy - y * r.ux);
        if (lat >= r.r) continue;
        const dark = (1 - along / r.len) * Math.min(1, (r.r - lat) * 1.2);
        if (r.roof) veil = Math.max(veil, dark);
        else shadow = Math.max(shadow, dark);
      }
      data[at++] = Math.max(0, Math.min(255, ((best + 4) / 20) * 255));
      data[at++] = Math.min(1, shadow * 1.6) * 255;
      data[at++] = id;
      data[at++] = Math.min(1, veil * 1.6) * 255;
    }
  }
  return data;
}
