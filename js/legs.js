// De quoi marcher derrière une caméra : le doigt, les touches et la manette. « Cache-cache » et la promenade s'en servent.
import { SPEED } from './gamepad.js';
import { wrap } from './space.js';

const REACH = 58; // pixels : le manche poussé à fond
const FLY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
const TURN = { KeyQ: -1, KeyE: 1 };

// `cam` : la caméra (seekview.js). `show(at, to)` : dessine le manche sous le doigt, ou l'efface.
export class Legs {
  constructor(cam, show) {
    Object.assign(this, { cam, show, stick: null, turn: null, keys: new Set(), tilt: null, look: 0 });
  }
  rest() {
    this.stick = null;
    this.show(null);
  }
  spin(a) {
    this.cam.yaw = wrap(this.cam.yaw + a);
  }
  // De l'écran à l'île : pousser vers le haut, c'est aller droit devant la caméra.
  step(dt) {
    for (const k of this.keys) if (TURN[k]) this.spin(TURN[k] * 2.2 * dt);
    if (this.look) this.spin(this.look * 2.4 * dt);
    const keys = [...this.keys].filter((k) => FLY[k]).reduce(([x, y], k) => [x + FLY[k][0], y + FLY[k][1]], [0, 0]);
    let [x, y] = keys[0] || keys[1] ? keys : this.tilt ?? this.stick?.push ?? [0, 0];
    const long = Math.hypot(x, y);
    if (long > 1) [x, y] = [x / long, y / long];
    const { yaw } = this.cam;
    return { x: -y * Math.cos(yaw) - x * Math.sin(yaw), z: -y * Math.sin(yaw) + x * Math.cos(yaw) };
  }
  // Le premier doigt marche, le second tourne la tête. À la souris, c'est le bouton de droite.
  grab(e) {
    e.target.setPointerCapture?.(e.pointerId);
    if (this.stick || e.button === 2) this.turn = { id: e.pointerId, x: e.clientX };
    else this.stick = { id: e.pointerId, at: [e.clientX, e.clientY], push: [0, 0] };
    this.cam.held = !!this.turn;
  }
  drag(e) {
    const { stick, turn } = this;
    if (turn?.id === e.pointerId) {
      this.spin((e.clientX - turn.x) * 0.0062);
      turn.x = e.clientX;
    } else if (stick?.id === e.pointerId) {
      let [x, y] = [e.clientX - stick.at[0], e.clientY - stick.at[1]];
      const long = Math.hypot(x, y);
      // Trop loin, le manche suit le doigt : on peut repartir dans l'autre sens sans tout refaire.
      if (long > REACH) {
        const k = 1 - REACH / long;
        stick.at = [stick.at[0] + x * k, stick.at[1] + y * k];
        [x, y] = [x - x * k, y - y * k];
      }
      stick.push = long < 7 ? [0, 0] : [x / REACH, y / REACH];
      this.show(stick.at, [x, y]);
    }
  }
  drop(e) {
    if (this.stick?.id === e.pointerId) this.rest();
    if (this.turn?.id === e.pointerId) this.turn = null;
    this.cam.held = !!this.turn;
  }
  key(e, down) {
    if (!down) return this.keys.delete(e.code);
    if (!FLY[e.code] && !TURN[e.code]) return false;
    this.keys.add(e.code);
    e.preventDefault();
    return true;
  }
  pad(p) {
    const aim = p.aim.map((v) => v / SPEED);
    this.tilt = Math.hypot(...aim) > 0.15 ? aim : null;
    this.look = p.look[0];
  }
}
