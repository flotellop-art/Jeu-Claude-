// Le lecteur : fait jouer un air du début à la fin par l'orchestre de la Veillée (la boîte à musique, Radio-Port).
import { unroll } from './songs.js';
import { BARS_AHEAD } from './veillee.js';

export class Reader {
  constructor(song, t = 0) {
    this.song = song;
    this.score = unroll(song);
    this.t = t;
    // Ce qui est déjà parti vers les haut-parleurs ne se rejoue pas.
    const gone = (list) => (t > 0 ? list.filter((o) => o.t < t + BARS_AHEAD).length : 0);
    this.bar = gone(this.score.bars);
    this.note = gone(this.score.notes);
  }

  // Avance de `dt` secondes et confie à `sound` ce qui sonne bientôt.
  step(dt, sound) {
    this.t += dt;
    const { song, t, score: { bars, notes } } = this;
    while (bars[this.bar] && t >= bars[this.bar].t - BARS_AHEAD) {
      sound.event({ type: 'mesure', x: 0, song, i: this.bar, wait: Math.max(0, bars[this.bar].t - t) });
      this.bar++;
    }
    while (notes[this.note] && t >= notes[this.note].t - BARS_AHEAD) {
      const { t: at, d, m } = notes[this.note++];
      sound.event({ type: 'chante', x: 0, song, how: 'juste', notes: [{ at: Math.max(0, at - t), d, m }] });
    }
  }
}
