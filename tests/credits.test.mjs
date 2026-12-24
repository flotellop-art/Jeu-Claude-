import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creditsFor, rollOf } from '../js/credits.js';
import { complete } from '../js/save.js';
import { SEA_IDS } from '../js/seas.js';

const all = (data) => creditsFor(data).flatMap((s) => [s.big ?? s.head, ...s.lines]);

test('un joueur tout neuf ne découvre ni les mers fermées ni les maîtres', () => {
  const lines = all(complete({}));
  assert.ok(lines.includes('Rosalie') && lines.includes('Le Cap'));
  for (const hidden of ['Minuit', 'La Mer mécanique', 'Le Léviathan', 'Figuration']) assert.ok(!lines.includes(hidden), hidden);
  assert.ok(lines.includes('Ils préfèrent garder la surprise.'));
});

test('à la fin du jeu, tout le monde est cité, avec ses propres comptes', () => {
  const data = complete({ totals: { runs: 40, saved: 1283 }, fleet: { 'La Puce': { home: 4, lost: 3 }, 'Vieux Clou': { home: 1, lost: 0 } } });
  for (const id of SEA_IDS) data.seas[id].won = 1;
  const lines = all(data);
  for (const name of ['Corbin', 'La Mer mécanique', 'Minuit', 'Le Phare noir']) assert.ok(lines.includes(name), name);
  assert.ok(lines.some((l) => /^1\s283 navires rentrés au port\.$/.test(l)), lines.join(' / '));
  assert.ok(lines.some((l) => l.startsWith('3 partis par le fond.')));
  assert.ok(lines.every((l) => l && !/undefined|NaN/.test(l)));
});

test('chaque mot a sa lumière, et la ponctuation reste avec lui', () => {
  const words = [...rollOf(complete({})).matchAll(/<i>(.*?)<\/i>/g)].map((m) => m[1]);
  assert.ok(words.length > 90);
  assert.ok(words.every((w) => /[\p{L}\p{N}]/u.test(w)), words.filter((w) => !/[\p{L}\p{N}]/u.test(w)).join('|'));
});

test('le doigt qui glisse sur les mots ne fait pas défiler la page', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  assert.match(css, /#ecran\.generique \{[^}]*touch-action: none/);
  assert.match(css, /#ecran\.generique\.fixe \{[^}]*touch-action: auto/, 'sauf quand le texte ne défile pas seul');
});
