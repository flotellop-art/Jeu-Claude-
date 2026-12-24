import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack } from '../js/transfer.js';
import { complete, slim } from '../js/save.js';
import { newTour } from '../js/tour.js';
import { SEA_IDS } from '../js/seas.js';
import { FEATS } from '../js/feats.js';
import { FLEET } from '../js/fleet.js';

// Une longue partie : tout est gagné, une Tournée et une nuit sont en cours.
const rich = () => {
  const d = complete({});
  for (const id of SEA_IDS) Object.assign(d.seas[id], { best: 41230, won: 2, saved: 212 });
  for (const f of FEATS) d.feats[f.id] = '2026-12-23';
  for (const { name } of FLEET) d.fleet[name] = { saved: 3, lost: 1 };
  d.tour.run = newTour(7, 'nour', 5, SEA_IDS);
  d.seas.cap.run = { seed: 9, sea: 'cap', night: 4, lives: 3, owned: ['lentille', 'coque'], stats: { saved: 20 }, trail: ['p', 'o'] };
  return d;
};

test('une partie emportée revient à l’identique', async () => {
  const d = rich();
  const code = await pack(slim(d));
  assert.deepEqual(complete(await unpack(code)), d);
  assert.ok(code.length < 4000, `${code.length} signes`);
});

test('le code survit à une messagerie qui coupe les lignes et ajoute du texte devant', async () => {
  const code = await pack(rich());
  const cut = `Ma partie :\n${code.match(/.{1,60}/g).join('\n ')}\n`;
  assert.deepEqual(await unpack(cut), await unpack(code));
});

test('un code tronqué, abîmé ou inventé est refusé', async () => {
  const code = await pack(rich());
  assert.equal(await unpack(code.slice(0, -3)), null);
  assert.equal(await unpack(code.replace(/.(.{40})$/, (m, end) => (m[0] === 'A' ? 'B' : 'A') + end)), null);
  for (const text of ['', 'bonjour', 'PHARE1', 'PHARE1abcdef']) assert.equal(await unpack(text), null, text);
});

test('un code ne peut pas glisser de balises dans la page', async () => {
  const d = complete({});
  d.fleet['<img src=x onerror=alert(1)>'] = { saved: 1 };
  d.feats.port = '<script>';
  d.keepers.nour = 1e999;
  const back = await unpack(await pack(d));
  assert.deepEqual(Object.keys(back.fleet), []);
  assert.equal(back.feats.port, '');
  assert.ok(!JSON.stringify(back).includes('<'));
});
