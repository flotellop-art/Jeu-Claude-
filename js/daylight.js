// Le soleil d'ici : sa hauteur à l'heure qu'il est, et la lumière que cela donne sur l'île.
const RAD = Math.PI / 180;
const NORTH = 47 * RAD; // une latitude de phare breton
const smooth = (k) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };

const shift = (date) => -date.getTimezoneOffset() / 60;
// L'heure d'hiver, puis l'écart entre midi à la montre et midi au soleil : près d'une heure en France.
export function noonAt(date) {
  const y = date.getFullYear();
  const winter = Math.min(shift(new Date(y, 0, 1)), shift(new Date(y, 6, 1)));
  return (winter === 1 ? 12.85 : 12.1) + (shift(date) > winter ? 1 : 0);
}
const TILT = 23.44 * RAD; // la Terre penche
// L'heure qu'il est au soleil, en angle : zéro à midi, un tour par jour.
const turnOf = (date) => (date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600 - noonAt(date)) * 15 * RAD;
// Où en est le soleil sur son cercle de l'année, puis sa place dans le ciel : hauteur au-dessus de l'équateur, et ascension.
function circle(date) {
  const days = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const g = (357.528 + 0.9856003 * days) * RAD;
  return (280.46 + 0.9856474 * days + 1.915 * Math.sin(g)) * RAD;
}
const place = (lon) => ({ tilt: Math.asin(Math.sin(TILT) * Math.sin(lon)), rise: Math.atan2(Math.cos(TILT) * Math.sin(lon), Math.cos(lon)) });
// La direction d'un astre au-dessus de la mer. Le sud est au fond de l'image, là où se tient aussi la lune ; l'est est à gauche.
function aloft(tilt, turn) {
  const up = Math.asin(Math.sin(NORTH) * Math.sin(tilt) + Math.cos(NORTH) * Math.cos(tilt) * Math.cos(turn));
  const side = Math.atan2(Math.sin(turn), Math.cos(turn) * Math.sin(NORTH) - Math.tan(tilt) * Math.cos(NORTH));
  return { height: up / RAD, side };
}
export const towards = ({ height, side }) => [Math.sin(side) * Math.cos(height * RAD), Math.sin(height * RAD), -Math.cos(side) * Math.cos(height * RAD)];
// Leur hauteur au-dessus de l'horizon, en degrés : juste à un degré ou deux près pour le soleil, à cinq pour la lune.
export const sunAt = (date) => aloft(place(circle(date)).tilt, turnOf(date));
export function moonAt(date, phase) {
  const sun = place(circle(date));
  const moon = place(circle(date) + phase * 2 * Math.PI);
  return aloft(moon.tilt, turnOf(date) + sun.rise - moon.rise);
}
// `dawn` : de la nuit (0) au ciel orange (1). `noon` : de l'orange (0) au plein jour (1).
export const lightAt = (height) => ({ dawn: smooth((height + 9) / 8), noon: smooth((height - 0.5) / 9) });

// Le nom du moment, pour l'écran.
export function momentOf(height, date) {
  if (height < -9) return 'Nuit';
  const hour = date.getHours() + date.getMinutes() / 60;
  const early = hour < noonAt(date);
  if (height < -0.8) return early ? 'Petit jour' : 'Tombée du jour';
  if (height < 6) return early ? 'Lever du soleil' : 'Coucher du soleil';
  if (Math.abs(hour - 12) < 0.5) return 'Midi';
  return early ? 'Matin' : hour < 18 ? 'Après-midi' : 'Soirée';
}

// Une matinée en deux minutes, pour la chasse aux images : on part dans l'orange du petit jour, on rentre en plein soleil.
export function morning(k) {
  const [height, side] = [4 + 44 * smooth(k * 1.3), (-125 + 80 * k) * RAD];
  return { noon: smooth(k * 1.9), sun: towards({ height, side }), moon: towards({ height: -20, side: 0 }) };
}
