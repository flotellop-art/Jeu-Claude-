// Repères et petites fonctions de géométrie, communs aux règles.
export const STEP = 1 / 60;
export const ISLAND_R = 10.5;
export const PORT = { x: 0, y: 16.5 };
export const SPOT_R = 9.6;
export const FLASH_TIME = 2.4;
export const MAX_LIVES = 4;
export const RAFT_TIME = 22;
export const TAU = Math.PI * 2;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const wrap = (a) => {
  a = (a + Math.PI) % TAU;
  return a < 0 ? a + Math.PI : a - Math.PI;
};
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const toward = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
// Tourne le cap `h` vers `want`, sans dépasser `max`.
export const steer = (h, want, max) => wrap(h + clamp(wrap(want - h), -max, max));

// Dimensions de la mer selon la forme de l'écran, à surface à peu près constante.
export function boundsFor(aspect) {
  const a = clamp(aspect, 0.56, 1.75);
  const w = Math.sqrt(11800 * a);
  return { w, h: 11800 / w };
}
