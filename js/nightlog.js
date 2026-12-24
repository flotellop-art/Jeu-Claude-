// Le journal de la nuit : un relevé régulier de la position des navires, des monstres et de la lumière.
// L'aube venue, `nightchart.js` en tire une carte marine.
import { PORT } from './space.js';

export const BEAT = 0.4; // secondes de jeu entre deux relevés
const MOST = 1500; // dix minutes : au-delà, on garde la fin de la nuit telle qu'on l'a

const r1 = (v) => Math.round(v * 10) / 10;

export class NightLog {
  constructor(night) {
    this.sea = night.plan.sea;
    this.hw = night.hw;
    this.hh = night.hh;
    this.ships = new Map(); // id → { type, from, pts: [x, y, éclairé], end, cause }
    this.foes = new Map(); // id → { type, from, pts: [x, y], burned }
    this.beams = []; // à chaque relevé, un point par lumière : [x, y, x, y]
    this.beats = 0;
    this.wait = 0;
    this.reefs = [];
    this.wheels = []; // Mer mécanique : à chaque relevé, l'angle de chaque roue
  }

  // À appeler à chaque pas de jeu, avec les événements de ce pas.
  step(night, dt, events) {
    for (const e of events) this.note(e);
    this.wait -= dt;
    if (this.wait > 0 || this.beats >= MOST) return;
    this.wait += BEAT;
    for (const s of night.ships) {
      if (s.state !== 'sail' && !this.ships.has(s.id)) continue;
      if (s.ghost) continue; // un vaisseau fantôme ne laisse pas de trace
      const t = this.open(this.ships, s);
      if (!t.end) t.pts.push([r1(s.x), r1(s.y), s.lit ? 1 : 0]);
    }
    for (const f of night.foes) this.open(this.foes, f).pts.push([r1(f.x), r1(f.y)]);
    if (night.boss) this.open(this.foes, { ...night.boss, id: 'maitre', type: 'maitre' }).pts.push([r1(night.boss.x), r1(night.boss.y)]);
    this.beams.push(night.beams.flatMap((b) => [r1(b.x), r1(b.y)]));
    this.reefs = night.reefs;
    if (night.wheels.length) this.wheels.push(night.wheels.map((q) => Math.round(q.a * 1000) / 1000));
    this.beats += 1;
  }

  open(book, { id, type }) {
    if (!book.has(id)) book.set(id, { type, from: this.beats, pts: [] });
    return book.get(id);
  }

  note(e) {
    if (e.type === 'port' || e.type === 'perdu') {
      const t = this.ships.get(e.id);
      if (!t || t.end) return;
      t.pts.push([r1(e.x), r1(e.y), t.pts.at(-1)?.[2] ?? 0]);
      if (e.type === 'port') t.pts.push([PORT.x, PORT.y - 2, 1]);
      t.end = e.type;
      t.cause = e.cause;
    } else if (e.type === 'repris') {
      // Le naufrage est effacé : le navire reprend sa route.
      const t = this.ships.get(e.id);
      if (t?.end === 'perdu') t.end = t.cause = undefined;
    } else if (e.type === 'brule') {
      const f = this.foes.get(e.id);
      if (f) f.burned = true;
    }
  }

  // Ce qu'il faut pour dessiner. `nameOf(id)` donne le nom d'un navire, s'il en a un.
  close(nameOf = () => '') {
    const ships = [...this.ships].map(([id, t]) => ({ ...t, name: nameOf(id) ?? '' })).filter((t) => t.pts.length > 1);
    return {
      sea: this.sea, hw: this.hw, hh: this.hh, beats: this.beats, ships, foes: [...this.foes.values()].filter((f) => f.pts.length > 1), beams: this.beams,
      reefs: this.reefs.map(({ x, y, r, wheel }) => ({ x: r1(x), y: r1(y), r: r1(r), ...(wheel === undefined ? {} : { wheel }) })), wheels: this.wheels,
      home: ships.filter((t) => t.end === 'port').length, lost: ships.filter((t) => t.end === 'perdu').length,
    };
  }
}

// Une nuit va de neuf heures du soir à six heures du matin, quelle que soit sa durée.
export function hourAt(k) {
  const minutes = Math.round((21 + 9 * Math.max(0, Math.min(1, k))) * 12) * 5;
  const h = Math.floor(minutes / 60) % 24;
  return `${h === 0 ? 'minuit' : `${h} h`}${minutes % 60 ? ` ${String(minutes % 60).padStart(2, '0')}` : ''}`;
}
