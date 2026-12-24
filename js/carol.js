// « Les voix du sapin » : un soir de fête, on va chercher les cinq autres gardiens, et chacun ajoute sa voix à « Douce nuit ».
// Les règles, pendant la promenade de nuit (folk.js). Le déroulement est dans carolplay.js, la musique dans carolaudio.js.
import { TAU, wrap } from './space.js';

const HURRY = 2.6; // l'allure de qui rejoint les autres
const OUT = 2.1; // du sapin au premier rang
const APART = 0.95; // de quoi ne pas se marcher sur les pieds
const CLOSE = 3.4; // on est de la fête à cette distance du sapin

// Ce qu'il répond quand on vient le chercher.
export const CALLS = {
  rosalie: 'Chanter ? J’ai laissé la lampe allumée, j’arrive. Je prends l’air, tout le monde le connaît.',
  anselme: 'Quarante ans que je crie sur un quai. Je ferai la voix du milieu, et doucement.',
  nour: 'J’apporte la guitare. Je l’ai réparée. Elle a deux boutons de plus.',
  barnabe: 'L’accordéon est déjà sous mon bras. J’attendais qu’on me le demande.',
  yse: 'Il y a une note, tout en haut, que personne ne prend jamais. Laisse-la-moi.',
  corbin: 'Trois cents ans que je n’ai pas chanté. Je prendrai les graves. J’ai le coffre pour.',
};

export class Carol {
  // `folk` : la promenade. `tree` : le pied du sapin, { x, z }.
  constructor(folk, tree) {
    Object.assign(this, { folk, tree, called: new Set(), here: [], final: false, path: null, events: [] });
    // Ils regardent du côté de la mer, le sapin dans le dos.
    this.front = Math.atan2(tree.z, tree.x);
    this.seats = this.places(folk.hiders.length + 1); // la première, au milieu, est pour nous
    this.mat = this.nearest(OUT + 1.2, this.front + 0.35, this.seats, 0.8); // et celle du chat, devant tout le monde
    folk.carol = this;
  }
  // Des places devant le sapin, de part et d'autre du milieu, où l'on arrive à pied.
  places(count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const [side, step] = [i % 2 ? 1 : -1, Math.ceil(i / 2)];
      out.push({ ...this.nearest(OUT, this.front + side * step * 0.46, out, APART), h: wrap(this.front - side * step * 0.1) });
    }
    return out;
  }
  // La case libre la plus proche d'un point autour du sapin, à l'écart des places déjà prises.
  nearest(far, a, taken, apart) {
    const { folk, tree } = this;
    const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    const want = { x: tree.x + Math.cos(a) * far, z: tree.z + Math.sin(a) * far };
    return folk.floor.map((k) => folk.at(k)).filter((p) => gap(p, tree) > 1.5 && taken.every((q) => gap(p, q) > apart)).reduce((p, q) => (gap(q, want) < gap(p, want) ? q : p));
  }
  // On vient le chercher : ce qu'il répond, une seule fois.
  call(o) {
    if (this.called.has(o.id)) return null;
    this.called.add(o.id);
    return CALLS[o.id];
  }
  // Il a fini de parler : il va prendre la place libre la plus proche du milieu.
  join(o) {
    if (!this.called.has(o.id) || o.seat) return;
    const seat = this.seats.find((s, i) => i && !s.who);
    seat.who = o.id;
    Object.assign(o, { seat, state: 'chante', path: this.folk.route(o, seat), sings: false });
  }
  sing(o, dt) {
    if (o.path.length) {
      this.folk.tread(o, HURRY, dt);
      return;
    }
    o.v = 0;
    o.h += wrap(o.seat.h - o.h) * Math.min(1, dt * 4);
    if (o.sings) return;
    o.sings = true;
    this.here.push(o.id);
    this.events.push({ type: 'voix', id: o.id, left: this.folk.hiders.length - this.here.length });
  }
  step() {
    const { folk, tree } = this;
    if (this.final || this.here.length < folk.hiders.length) return;
    if (Math.hypot(folk.hero.x - tree.x, folk.hero.z - tree.z) > CLOSE) return;
    this.final = true;
    this.events.push({ type: 'tous' });
    // Le chat ne chante pas. Il s'assoit devant, et il juge.
    const { cat, hero } = folk;
    if (cat) Object.assign(cat, { state: 'va', path: folk.route(cat, this.mat), stays: { way: Math.atan2(this.tree.z - this.mat.z, this.tree.x - this.mat.x) } });
    this.path = [...folk.route(hero, this.seats[0]), this.seats[0]];
  }
  // Quand tout le monde est là, nos pas nous mènent tout seuls au milieu. Dès qu'on pousse, on reprend la main.
  lead(input) {
    const { path, folk: { hero }, seats: [seat] } = this;
    hero.led = false; // pour la caméra : ce n'est pas nous qui repartons
    if (!path) return input;
    if (Math.hypot(input.x, input.z) > 0.12) {
      this.path = null;
      return input;
    }
    while (path.length && Math.hypot(path[0].x - hero.x, path[0].z - hero.z) < (path.length > 1 ? 0.25 : 0.12)) path.shift();
    if (!path.length) {
      hero.h = wrap(hero.h + wrap(seat.h - hero.h) * 0.08);
      return input;
    }
    hero.led = true;
    const [dx, dz] = [path[0].x - hero.x, path[0].z - hero.z];
    const d = Math.hypot(dx, dz);
    const pace = path.length > 1 ? 0.6 : Math.min(0.6, 0.14 + d * 0.5);
    return { x: (dx / d) * pace, z: (dz / d) * pace };
  }
  // Ceux qui sont encore à chercher.
  get missing() {
    return this.folk.hiders.filter((o) => !this.called.has(o.id));
  }
  takeEvents() {
    return this.events.splice(0);
  }
}
// Le balancement, deux mesures pour un aller-retour.
export const SWAY = TAU / 3.673;
