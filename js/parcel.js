// Le paquet au pied du sapin : quand il arrive, et quand on a le droit de l'ouvrir. Il contient la boule à neige.
import { gates } from './seas.js';

const LATE = 100; // hors saison, il arrive après tant de navires sauvés

// `day` : AAAA-MM-JJ. Rien, 'ferme' la veille de Noël, 'pret' dès le matin, puis 'ouvert' pour toujours.
export function parcelOf(data, day) {
  if (data.seen.boule) return 'ouvert';
  if (gates.open) return 'pret';
  if (!data.totals.runs) return '';
  const date = day.slice(5);
  if (date === '12-24') return 'ferme';
  if (date >= '12-25' || date <= '01-02') return 'pret';
  return date >= '12-18' || data.totals.saved < LATE ? '' : 'pret';
}

// Ce qu'on devine en le secouant, la veille.
export const GUESSES = [
  'C’est lourd, et ça tient chaud aux mains.',
  'Ça fait « gloup ». Il y a de l’eau là-dedans.',
  'C’est rond. Dans une boîte carrée, quelle idée.',
  'Quelque chose a tinté. Deux notes, pas plus.',
  'L’étiquette dit : « Ne pas renverser. » Et dessous : « Enfin, si. »',
  'Ça bouge encore, longtemps après que tu as fini.',
  'Tu tiens peut-être une mer entière. Une petite.',
];

// Combien de temps avant demain matin.
export function untilMorning(now = new Date()) {
  const left = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000);
  const [h, m] = [Math.floor(left / 60), left % 60];
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}
