// Le résultat d'une partie, prêt à coller dans un message.
import { SEAS } from './seas.js';
import { KEEPERS } from './keepers.js';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
// Une nuit sans perte, une nuit gagnée, un naufrage.
const SIGNS = { p: '🌟', o: '⛵', x: '🌊' };

export function dayName(day) {
  const [, m, d] = day.split('-').map(Number);
  return `${d === 1 ? '1er' : d} ${MONTHS[m - 1]}`;
}

// La trace d'une nuit : lettre gardée dans la partie.
export const mark = (night) => (night.over === 'naufrage' ? 'x' : night.perfect ? 'p' : 'o');

export function shareText({ day, duo, force, sea, keeper, night, score, won, trail = [], streak = 0 }) {
  const lines = [
    day ? `Le Phare, défi du ${dayName(day)}` : duo ? 'Le Phare, à deux' : 'Le Phare',
    `${SEAS[sea].name}, avec ${KEEPERS[keeper].name}`,
    `${won ? 'Maître vaincu' : `Nuit ${night}`}${force ? `, vent de force ${force}` : ''}, ${score.toLocaleString('fr-FR')} points`,
  ];
  if (trail.length) lines.push(trail.map((k) => SIGNS[k]).join(''));
  if (day && streak > 1) lines.push(`${streak} jours d’affilée`);
  return lines.join('\n');
}

// Le lendemain d'un jour noté AAAA-MM-JJ, sans dépendre du fuseau ni de l'heure d'été.
export function dayAfter(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

// Copie un texte. Dans une page intégrée, le presse-papiers moderne est parfois refusé : l'ancienne méthode prend le relais.
export async function copy(text, host = document.body) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    host.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}
