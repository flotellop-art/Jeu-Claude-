import test from 'node:test';
import assert from 'node:assert/strict';
import { COATS, LIGHTS, coatOf, earned, freshPaints, lampOf, lightNow, paintNews, progress, swatch } from '../js/paint.js';
import { CROSSING_IDS, TOP_WAKES } from '../js/helm.js';
import { FEATS } from '../js/feats.js';
import { WONDERS } from '../js/upgrades.js';
import { TRIALS } from '../js/trials.js';
import { SEA_IDS, TALE_SEAS } from '../js/seas.js';
import { ISLES, island } from '../js/models.js';
import { complete } from '../js/save.js';
import { SHOTS } from '../js/safari.js';
import { SKY_IDS } from '../js/asterism.js';
import { TOP_WATCHES } from '../js/foghorn.js';
import { FISH } from '../js/fishbook.js';
import { GAMES } from '../js/relaygames.js';
import { TOP_LOST } from '../js/lost.js';

const ALL = [...COATS, ...LIGHTS];
const TOPS = { boules: SEA_IDS.length * 3, trouvailles: TOP_LOST, cachettes: SEA_IDS.length * 3, exploits: FEATS.length, étoiles: TRIALS.length * 3, navires: 1e4, merveilles: WONDERS.length, maîtres: TALE_SEAS.length, traversées: CROSSING_IDS.length, sillages: TOP_WAKES, ports: 1e4, jours: 1e4, hiver: 3, printemps: 3, été: 3, automne: 3, pages: 12, rennes: 6, espèces: FISH.length, brumes: TOP_WATCHES, constellations: SKY_IDS.length, rois: SEA_IDS.length, images: SHOTS, unes: 1e4, journées: 1e4, quarts: GAMES.length * 3 };

test('chaque teinte peut se gagner, et dit comment', () => {
  assert.equal(new Set(ALL.map((p) => p.id)).size, ALL.length);
  for (const p of ALL) {
    assert.ok(p.name && p.text, p.id);
    if (!p.need) continue;
    assert.ok(p.how, p.id);
    if (Array.isArray(p.need)) assert.ok(p.need[1] <= TOPS[p.need[0]], p.id);
    else assert.ok(FEATS.some((f) => f.id === p.need), p.id);
  }
});

test('au départ, seules les couleurs de base sont là', () => {
  const data = complete({});
  assert.deepEqual(ALL.filter((p) => earned(p, data)).map((p) => p.id), ['mer', 'creme']);
  assert.deepEqual(data.paint, { coat: 'mer', light: 'creme', decor: 'date', known: {} });
  assert.deepEqual(freshPaints(data), []);
});

test('une teinte gagnée s’annonce une seule fois', () => {
  const data = complete({ feats: { port: 1, canot: 1, parfaite: 1 } });
  assert.deepEqual(freshPaints(data).map((p) => p.id), ['ecume', 'lune']);
  assert.deepEqual(freshPaints(data), []);
  assert.deepEqual(progress(coatOf('berlingot'), data), [3, 9]);
  assert.equal(progress(coatOf('or'), data), null);
});

test('étoiles, navires, merveilles et maîtres se comptent', () => {
  const data = complete({
    trials: Object.fromEntries(TRIALS.slice(0, 20).map((t) => [t.id, { stars: 3 }])),
    totals: { saved: 150 },
    wonders: Object.fromEntries(WONDERS.slice(0, 5).map((w) => [w.id, 1])),
    seas: Object.fromEntries(SEA_IDS.map((id) => [id, { won: 1 }])),
  });
  assert.deepEqual(ALL.filter((p) => p.need && earned(p, data)).map((p) => p.id), ['mariniere', 'damier', 'pavois', 'lilas', 'aurore']);
});

test('une sauvegarde abîmée retombe sur les couleurs de base', () => {
  assert.equal(coatOf('inconnue').id, 'mer');
  assert.equal(lampOf(undefined).id, 'creme');
});

test('la lumière reste assez claire pour montrer les récifs', () => {
  for (const light of LIGHTS) {
    for (let t = 0; t < 60; t += 0.7) {
      const [r, g, b] = lightNow(light, t);
      assert.ok(0.3 * r + 0.59 * g + 0.11 * b > 0.78, `${light.id} à ${t} s`);
      assert.ok(Math.max(r, g, b) <= 1.1 && Math.min(r, g, b) >= 0.6, light.id);
    }
  }
});

test('chaque robe habille la tour de chaque mer', () => {
  for (const sea of SEA_IDS) {
    const plain = island(sea).attributes.color.array;
    for (const coat of COATS) {
      const { position, color } = island(sea, coat).attributes;
      assert.ok(position.array.every(Number.isFinite), `${sea} ${coat.id}`);
      assert.ok(color.array.every((v) => v >= 0 && v <= 1), `${sea} ${coat.id}`);
      if (coat.need) assert.notDeepEqual(color.array, plain);
      else assert.deepEqual(color.array, plain);
      assert.ok(!swatch(coat, ISLES[sea].bands).includes('undefined'), coat.id);
    }
  }
});

test('chaque mer a sa carte postale', async () => {
  const { HELLO } = await import('../js/greetings.js');
  assert.deepEqual(Object.keys(HELLO).sort(), [...SEA_IDS].sort());
});

test('beaucoup de teintes d’un coup s’annoncent en une ligne', () => {
  const few = paintNews(complete({ feats: { port: 1, canot: 1, parfaite: 1 } }));
  assert.deepEqual(few.map((p) => [p.name, p.label]), [['Blanc d’écume', 'Teinte à essayer'], ['Clair de lune', 'Teinte à essayer']]);
  const data = complete({});
  for (const p of ALL) if (typeof p.need === 'string') data.feats[p.need] = 1;
  const lot = paintNews(data);
  assert.equal(lot.length, 1);
  assert.match(lot[0].name, /^\d+ teintes$/);
  assert.deepEqual(paintNews(data), []);
});
