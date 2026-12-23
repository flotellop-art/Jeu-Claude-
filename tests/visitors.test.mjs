import test from 'node:test';
import assert from 'node:assert/strict';
import { DEALS, USUAL, VISITORS, answer, settle, twistOf, visitFor } from '../js/visitors.js';
import { byId, modsFrom } from '../js/upgrades.js';
import { isBossNight, nightPlan } from '../js/nights.js';
import { ICONS } from '../js/icons.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS } from '../js/seas.js';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { makeRng } from '../js/rng.js';

const ctx = { maxLives: 4 };
const start = (extra) => ({ seed: 5, sea: 'cap', keeper: 'rosalie', night: 3, lives: 3, flash: 0.4, score: 9000, owned: ['lentille', 'lentille', 'pilote'], ...extra });

test('chaque marché a son visiteur, ses pictogrammes et un texte complet', () => {
  assert.deepEqual([...new Set(Object.values(DEALS).map((d) => d.who))].sort(), Object.keys(VISITORS).sort());
  assert.ok(USUAL.every((id) => VISITORS[id]));
  for (const [id, d] of Object.entries(DEALS)) {
    const run = start({ lives: id === 'lanterne' ? 4 : 2 });
    const visit = { deal: id, ...d.make(run, makeRng(4), ctx) };
    for (const line of [d.gain(visit), d.cost?.(visit)].filter(Boolean)) {
      assert.ok(ICONS[line[0]], `${id} : ${line[0]}`);
      assert.ok(!/undefined|NaN/.test(line.join(' ')), line.join(' '));
    }
  }
});

test('une même partie reçoit les mêmes visites, sans répétition ni surprise la veille d’un maître', () => {
  let visits = 0;
  for (let seed = 1; seed < 150; seed++) {
    const run = start({ seed, sea: SEA_IDS[seed % SEA_IDS.length], owned: [] });
    for (run.night = 1; run.night < 17; run.night++) {
      const copy = structuredClone(run);
      const visit = visitFor(run, ctx);
      assert.deepEqual(visitFor(copy, ctx), visit);
      assert.deepEqual(copy, structuredClone(run));
      if (!visit) continue;
      visits++;
      assert.ok(!(run.met ?? []).slice(-6).includes(visit.deal));
      assert.ok(!DEALS[visit.deal].rare);
      if (isBossNight(run.night + 1)) assert.ok(!DEALS[visit.deal].night);
      answer(run, visit, seed % 2, ctx);
      assert.ok(run.lives >= 1 && run.lives <= 4 && run.score >= 0);
      for (const id of new Set(run.owned)) assert.ok(run.owned.filter((o) => o === id).length <= byId[id].max, id);
      run.pact = null;
    }
  }
  assert.ok(visits > 700 && visits < 1500, `${visits} visites`);
});

test('refuser ne change rien, sauf la mémoire de la visite', () => {
  for (const [id, d] of Object.entries(DEALS)) {
    if (d.both || !d.no) continue;
    const run = start({ lives: 2 });
    const before = structuredClone(run);
    assert.equal(answer(run, { deal: id, get: 'meche', take: 'pilote', price: 1000 }, 1, ctx), false);
    assert.deepEqual(run, { ...before, met: [id] });
  }
});

test('le pari d’Octave : deux améliorations, ou une de moins', () => {
  const run = start();
  answer(run, { deal: 'pari' }, 0, ctx);
  const kept = structuredClone(run);
  assert.equal(settle(run, { over: 'aube', lost: 0 }).extra, 1);
  assert.equal(run.owned.length, 3);
  assert.equal(run.pact, null);
  assert.equal(settle(kept, { over: 'aube', lost: 2 }).extra, undefined);
  assert.equal(kept.owned.length, 2);
  assert.equal(settle(kept, { over: 'aube', lost: 2 }), null);
});

test('une merveille et la paire qui l’a ouverte ne se perdent jamais', () => {
  const owned = ['lentille', 'meche', 'saintjean'];
  assert.equal(DEALS.troc.make(start({ owned }), makeRng(1), ctx), null);
  assert.equal(DEALS.pari.make(start({ owned }), makeRng(1), ctx), null);
});

test('les marchés changent la nuit suivante', () => {
  const plan = (deal) => nightPlan(9, 5, 'cap', DEALS[deal].night);
  const plain = nightPlan(9, 5, 'cap');
  assert.equal(plan('flotte').ships, plain.ships + 5);
  assert.equal(plan('horloge').ships, plain.ships - 4);
  assert.equal(plan('algues').reefs, plain.reefs + 3);
  assert.equal(plan('barometre').weather, 'calme');
  assert.ok(plan('tisane').foes.ombre > plain.foes.ombre);
});

test('sous scellés, le pouvoir ne part pas et ne se recharge pas', () => {
  const run = start({ pact: { deal: 'scelles', get: 'meche' }, night: 4 });
  const mods = modsFrom(run.owned, KEEPERS.rosalie);
  twistOf(run).mods(mods);
  const n = new Night({ ...run, mods, twist: twistOf(run), bounds: boundsFor(1) });
  for (let i = 0; i < 900; i++) n.step(STEP, { x: 0, y: 30, held: true, flash: true });
  assert.equal(n.flash, 0);
  assert.ok(!n.takeEvents().some((e) => e.type === 'eclat'));
  settle(run, { over: 'aube', lost: 0 });
  assert.equal(run.flash, 1);
});
