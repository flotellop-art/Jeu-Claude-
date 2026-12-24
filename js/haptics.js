// Les vibrations du téléphone : une par moment qui compte, du simple toc à la tempête.
const PULSES = {
  coin: 16, adopte: [20, 40, 20, 40, 60], pris: [30, 40, 50], ballot: 14, salut: 8, audience: [15, 40, 25],
  grogne: [20, 30, 20], reveil: [30, 30, 30, 30, 30, 30, 60], songe: [15, 60, 15], vu: 16, surface: [25, 40, 50], torpille: [12, 90, 60], ovation: [12, 25, 12, 25, 12, 25, 30],
  bercail: 14, troupeau: [12, 30, 12, 30, 12, 30, 40], fievre: [15, 25, 15, 25, 40], montre: 12, lampe: 18, fausse: [40, 40, 40], bonsoir: [15, 30, 15, 30, 15, 30, 50],
  livre: [15, 40, 15, 40, 30], corde: 14, coffre: [20, 40, 50], griffe: [10, 20, 10, 20, 10],
  hisse: 14, filet: [18, 30, 24], phoque: [20, 50, 20], gloup: 30, ouste: [14, 30, 14, 30, 30], maree: [15, 90, 15],
  port: 12, justesse: 20, cadeau: 14, lettre: 20, caisse: 20, rescape: [15, 60, 15],
  brule: 24, eclat: 30, harpon: 34, ceinture: [30, 30, 14], dechire: 45, repris: [14, 40, 30], decharge: 34, 'feu-artifice': [18, 40, 18, 40, 18],
  foudre: 40, fracas: 70, impact: 45, abat: 45,
  perdu: [110, 45, 60], englouti: 60,
  boss: [50, 90, 50, 90, 140], rugit: 90, rage: 80,
  enfonce: 30, renverse: [60, 30, 30], eclair: 60, colonne: 10, bourrasque: 45, tourne: [12, 60, 25], regonfle: 20,
  enlise: [30, 60, 30], caravane: [10, 30, 10], tournoie: [12, 30, 12, 30, 12], gueule: 60, gobe: [70, 30, 40], anneau: [20, 25, 45], ressort: 55, noue: [15, 30, 15],
  fele: 12, fend: [40, 20, 20], recolle: [10, 20, 14], jumeaux: [12, 40, 12], eclats: [70, 20, 30], toc: 26, plume: [16, 40, 26], bat: 70, ailes: 30, elan: [15, 30, 15, 30, 15], essor: 55, sursaut: 40, filon: 12,
  cran: 18, rebours: [20, 40, 20, 40, 60], cale: [16, 60, 10], perpetuel: [10, 20, 14, 20, 30], grignote: [8, 20, 8, 20, 8], retient: 24, craque: [80, 30, 40], balaie: 40, sonne: 60, enfourche: [12, 30, 12], manege: [18, 40, 18, 40, 18],
  racines: 24, bouquet: [10, 25, 10], jardin: [18, 40, 18, 40, 18], envol: 18, hale: 12, ficelle: 40, couple: [12, 30, 12], bal: [18, 40, 18, 40, 18],
  marque: [14, 40, 14], 'cran-minuit': 12, gigote: [14, 30, 14, 30, 14], sage: 10, bouge: [60, 40, 30], declic: 35, coup: 40, an: [30, 60, 30, 60, 30, 60, 200],
  chante: 12, reverence: [18, 40, 18, 40, 18, 40, 60],
  sabots: [8, 40, 8], attele: [12, 40, 12, 40, 30],
  geant: [60, 90, 90], sillage: [14, 30, 26], fusee: [10, 60, 24], repeche: [16, 40, 16, 40, 40], geyser: [40, 40, 20], merci: [20, 60, 45], filou: [8, 60, 8, 60, 8], rattrape: [24, 30, 40],
  bouee: 18, ratee: 8, appel: [30, 30, 60], obturateur: 14, 'jette-boule': 8, 'dans-le-cou': [40, 30, 20], 'trouve-la': [16, 40, 24], quai: [20, 50, 20, 50, 60], choc: 60, radoub: [18, 60, 18, 60, 18], amorti: [40, 30, 12],
  trompe: 40, repond: 14, egare: 10, poumons: [8, 30, 8], 'butor-chant': [16, 30, 16], 'butor-vole': [14, 30, 14, 30, 30], charme: [30, 40, 30], eclaircie: [15, 60, 15, 60, 60],
  top: 14, tic: 8, cloche: 12, trouve: 14, soufflees: 10, gong: [40, 30, 70], 'compte-va': 20, 'compte-fin': [14, 40, 24], etages: [10, 74, 10, 74, 10, 74, 10, 74, 10], podium: [30, 60, 30, 60, 140],
  victoire: [40, 60, 40, 60, 200],
};
const length = (p) => (Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p);

export class Haptics {
  constructor(vibrate = globalThis.navigator?.vibrate?.bind(navigator), now = () => performance.now()) {
    Object.assign(this, { vibrate, now, on: true, until: 0 });
  }
  // Un toc ne coupe jamais une vibration plus longue en cours.
  feel(type) {
    const pulse = PULSES[type];
    if (!pulse || !this.on || !this.vibrate) return false;
    const t = this.now();
    if (t + length(pulse) <= this.until) return false;
    this.until = t + length(pulse);
    this.vibrate(pulse);
    return true;
  }
  stop() {
    this.until = 0;
    this.vibrate?.(0);
  }
}
