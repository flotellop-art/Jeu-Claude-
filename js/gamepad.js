// La manette : un stick pour la lumière, un bouton pour le pouvoir. Sur les écrans, le stick ou la croix passe
// d'un bouton au plus proche dans cette direction ; les flèches du clavier font de même.

const DEAD = 0.18; // un stick au repos n'est jamais tout à fait au centre
export const SPEED = 78; // unités de mer par seconde, stick à fond
const FIRST = 0.38; // secondes avant qu'une direction tenue se répète, puis entre deux pas
const NEXT = 0.13;
const HOLD = [0, 7]; // ce qui gonfle la corne, dans la brume
const PRESS = { flash: [0, 2, 5, 7], ok: [0], back: [1], pause: [9, 8], left: [4], right: [5], other: [1, 2, 3, 5] };
const CROSS = [[12, 0, -1], [13, 0, 1], [14, -1, 0], [15, 1, 0]];

// Près du centre, on dose finement ; à fond, la lumière file.
export function tilt(x, y) {
  const d = Math.hypot(x, y);
  if (d < DEAD) return [0, 0];
  const k = Math.min(1, (d - DEAD) / (1 - DEAD)) ** 1.6 / d;
  return [x * k, y * k];
}

export class Pads {
  constructor(read = () => globalThis.navigator?.getGamepads?.() ?? []) {
    this.read = read;
    this.seen = false; // rien n'est lu tant qu'aucune manette ne s'est montrée
    this.was = new Map();
    this.list = [];
  }

  // Une entrée par manette : `aim` en unités par seconde, `step` d'un bouton à l'autre, et ce qui vient d'être pressé.
  poll(dt) {
    if (!this.seen) return this.list;
    let pads = [];
    try {
      pads = [...this.read()].filter((p) => p?.connected);
    } catch {
      this.seen = false; // refusée par la page qui nous accueille
    }
    this.list = pads.map((p) => {
      const old = this.was.get(p.index) ?? { down: new Set(p.buttons.flatMap((b, i) => (b.pressed ? [i] : []))), way: '', t: 0 };
      const down = new Set(p.buttons.flatMap((b, i) => (b.pressed ? [i] : [])));
      const fresh = (name) => PRESS[name].some((i) => down.has(i) && !old.down.has(i));
      const cross = CROSS.reduce(([x, y], [i, dx, dy]) => (down.has(i) ? [x + dx, y + dy] : [x, y]), [0, 0]);
      const [sx, sy] = tilt(p.axes[0] ?? 0, p.axes[1] ?? 0);
      const [x, y] = cross[0] || cross[1] ? cross.map((v) => v * 0.7) : [sx, sy];
      // Une direction à la fois sur les écrans, répétée tant qu'on la tient.
      const way = Math.hypot(x, y) < 0.35 ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'droite' : 'gauche') : y > 0 ? 'bas' : 'haut';
      let t = way === old.way ? old.t - dt : FIRST;
      const step = way && (way !== old.way || t <= 0) ? way : '';
      if (step && way === old.way) t = NEXT;
      const look = tilt(p.axes[2] ?? 0, p.axes[3] ?? 0);
      this.was.set(p.index, { down, way, t });
      const pad = { pad: p, aim: [x * SPEED, y * SPEED], look, zoom: (p.buttons[7]?.value ?? 0) - (p.buttons[6]?.value ?? 0), step, push: HOLD.some((i) => down.has(i)), used: !!(x || y || look[0] || look[1] || down.size) };
      for (const name in PRESS) pad[name] = fresh(name);
      return pad;
    });
    return this.list;
  }

  // La manette vibre comme le téléphone. `pulse` : une durée, ou des durées et des silences alternés.
  rumble(pulse) {
    const total = [pulse].flat().reduce((sum, ms, i) => sum + (i % 2 ? 0 : ms), 0);
    for (const { pad } of this.list) pad.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.min(400, total * 1.6), strongMagnitude: Math.min(1, total / 160), weakMagnitude: Math.min(1, 0.25 + total / 110) })?.catch?.(() => {});
  }
}

const WAYS = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] };

// Le bouton suivant dans une direction : le plus proche, en préférant ce qui est bien en face.
// `boxes` et `from` : des rectangles { left, top, right, bottom }. Renvoie un rang, ou -1.
export function nextBox(boxes, from, way) {
  const [dx, dy] = WAYS[way];
  const gap = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1);
  let best = -1;
  let least = Infinity;
  boxes.forEach((b, i) => {
    // Le bord d'arrivée doit être au-delà du nôtre, sinon ce n'est pas « après ».
    const ahead = dx > 0 ? b.left - from.right : dx < 0 ? from.left - b.right : dy > 0 ? b.top - from.bottom : from.top - b.bottom;
    if (ahead < -4) return;
    const aside = dx ? gap(from.top, from.bottom, b.top, b.bottom) : gap(from.left, from.right, b.left, b.right);
    if (dx && aside > 0) return; // à gauche et à droite, on reste sur sa ligne
    const middle = dx ? Math.abs(b.top + b.bottom - from.top - from.bottom) : Math.abs(b.left + b.right - from.left - from.right);
    const cost = Math.max(0, ahead) + aside * 3 + middle * 0.1;
    if (cost < least) [best, least] = [i, cost];
  });
  return best;
}
