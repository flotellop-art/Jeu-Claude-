// Adapte la finesse de l'image à l'appareil, d'après la durée réelle des images.
export class Tuner {
  constructor({ quality, max, min = 0.6 }) {
    Object.assign(this, { quality, max, min, first: quality, safe: 0, slow: 0, fast: 0, sum: 0, n: 0, before: 0, useless: 0, off: false });
  }

  // Reçoit la durée d'une image en ms. Renvoie la nouvelle finesse, ou null si rien ne change.
  push(ms) {
    if (this.off || ms > 1000) return null; // réglage terminé, ou onglet qui revient
    this.sum += ms;
    this.n++;
    if (ms > 23) [this.slow, this.fast] = [this.slow + Math.min(6, ms / 30), 0];
    else [this.slow, this.fast] = [Math.max(0, this.slow - 0.5), this.fast + 1];
    if (this.slow > 40) return this.lower();
    if (this.fast > 900 && this.quality < this.max) {
      this.safe = this.quality;
      return this.set(Math.min(this.max, this.quality * 1.15));
    }
    return null;
  }

  lower() {
    const mean = this.sum / this.n;
    if (this.safe) {
      // La dernière hausse était de trop : on revient à la finesse fluide et on s'y tient.
      this.max = this.safe;
      this.safe = 0;
      return this.set(this.max);
    }
    // Une image plus légère ne va pas plus vite : l'écran est limité à 30 images par seconde.
    // Inutile alors de sacrifier la netteté.
    this.useless = this.before && mean > this.before * 0.93 ? this.useless + 1 : 0;
    if (this.useless >= 2 && mean < 36) {
      this.off = true;
      return this.set(this.first);
    }
    this.before = mean;
    if (this.quality <= this.min) this.off = true;
    return this.set(Math.max(this.min, this.quality * 0.82));
  }

  set(quality) {
    const same = quality === this.quality;
    Object.assign(this, { quality, slow: 0, fast: 0, sum: 0, n: 0 });
    return same ? null : quality;
  }
}
