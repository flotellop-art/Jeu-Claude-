// Sauvegarde dans le navigateur. Tout doit marcher aussi quand elle est refusée.
const KEY = 'le-phare.1';
const blank = () => ({ best: 0, bestNight: 0, won: 0, run: null, seen: {}, settings: { son: true, musique: true, secousses: true } });
let data = blank();

export function load(extra) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? extra;
    if (raw && typeof raw === 'object') data = { ...blank(), ...raw, settings: { ...blank().settings, ...raw.settings }, seen: { ...raw.seen } };
  } catch {
    if (extra) data = { ...blank(), ...extra };
  }
  return data;
}
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Navigation privée ou stockage plein : la partie continue sans sauvegarde.
  }
}
export const saved = () => data;
