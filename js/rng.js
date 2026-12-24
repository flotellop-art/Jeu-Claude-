// Hasard reproductible : une même graine redonne exactement la même nuit.
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.sign = () => (next() < 0.5 ? -1 : 1);
  next.weighted = (table) => {
    const entries = Object.entries(table);
    let left = next() * entries.reduce((sum, [, w]) => sum + w, 0);
    for (const [key, w] of entries) if ((left -= w) <= 0) return key;
    return entries[entries.length - 1][0];
  };
  next.shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return next;
}

// Mélange deux entiers en une nouvelle graine (graine de partie + numéro de nuit).
export const mixSeed = (seed, n) => (Math.imul(seed ^ (n * 0x9e3779b1), 0x85ebca6b) ^ (seed >>> 13)) >>> 0;
