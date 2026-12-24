import test from 'node:test';
import assert from 'node:assert/strict';
import { FULL, PIECES, ROOMS, Stage, collected, met, pieceOf, voyages } from '../js/cabinet.js';
import { complete } from '../js/save.js';
import { SEAS, SEA_IDS, hazards } from '../js/seas.js';
import { SHIPS } from '../js/nights.js';
import { MONSTERS } from '../js/monsters.js';
import { BOSSES } from '../js/bosses.js';
import { FEATS } from '../js/feats.js';

const fresh = () => complete({});
const ids = (list) => list.map((p) => p.id);

test('le cabinet a une pièce pour chaque navire, chaque bête et chaque maître', () => {
  const all = new Set(ids(PIECES));
  assert.equal(all.size, PIECES.length);
  for (const id of [...Object.keys(SHIPS), ...Object.keys(MONSTERS), ...Object.keys(BOSSES)]) assert.ok(all.has(id), id);
  // Les dangers posés sur la mer y sont aussi. « altitude », « sillon », « reflet » et « tension » sont des règles, pas des choses.
  for (const sea of SEA_IDS) for (const n of SEAS[sea].nights) for (const h of hazards(n, SEAS[sea])) assert.ok(all.has(h) || ['altitude', 'sillon', 'reflet', 'tension'].includes(h), h);
});

test('chaque pièce a sa vitrine, sa mer, une note courte et des poses nommées', () => {
  assert.equal(new Set(PIECES.map((p) => p.note)).size, PIECES.length);
  for (const p of PIECES) {
    assert.ok(ROOMS[p.room] && SEAS[p.sea], p.id);
    assert.ok(p.note.length > 40 && p.note.length <= 130, `${p.id} : ${p.note.length} signes`);
    assert.ok(!/['"]/.test(p.note + p.name), p.id);
    assert.ok(p.poses.length === 1 || p.poses.every((o) => o.name.length > 3 && o.name.length <= 26), p.id);
  }
});

test('toutes les poses se jouent : la pièce reste en vue, seule, et ne meurt jamais', () => {
  for (const p of PIECES) {
    const stage = new Stage(p);
    for (let round = 0; round < 2; round++) for (let i = 0; i < p.poses.length; i++) {
      stage.strike(i);
      for (let k = 0; k < 300; k++) {
        stage.step(1 / 30);
        const { x, z, wide, tall, eye } = stage.frame;
        for (const v of [x, z, wide, tall, eye, stage.yaw, stage.elev]) assert.ok(Number.isFinite(v), `${p.id} ${i}`);
        assert.ok(Math.hypot(x, z) > 30 && Math.hypot(x, z) < 90, `${p.id} ${i} : ${Math.hypot(x, z)}`);
        if (stage.item.hp !== undefined) assert.ok(stage.item.hp >= 0);
      }
      assert.ok(stage.night.foes.length + stage.night.ships.length <= 2, p.id);
    }
  }
});

test('une pièce entre au cabinet quand on l’a croisée', () => {
  const d = fresh();
  assert.equal(collected(d).length, 0);
  assert.equal(collected(d, true).length, PIECES.length);
  d.fleet['La Mouette'] = { saved: 1, lost: 0 };
  d.seen.kraken = true;
  assert.deepEqual(ids(collected(d)), ['barque', 'kraken']);
  // Le maître du Cap vaincu, sa mer n'a plus de secret. Le traîneau, si.
  d.seas.cap.won = 1;
  assert.ok(met(pieceOf('leviathan'), d) && met(pieceOf('paquebot'), d));
  for (const id of ['traineau', 'souveraine', 'corbin', 'remorqueur', 'baleine']) assert.ok(!met(pieceOf(id), d), id);
  d.wonders.vaillant = true;
  d.fleet['La Souveraine'] = { saved: 1, lost: 0 };
  assert.ok(met(pieceOf('remorqueur'), d) && met(pieceOf('souveraine'), d));
});

test('six maîtres vaincus suffisent pour l’exploit, sans attendre Noël', () => {
  const d = fresh();
  for (const id of SEA_IDS) d.seas[id].won = 1;
  assert.ok(collected(d).length >= FULL, `${collected(d).length} pièces`);
  assert.ok(FEATS.some((f) => f.id === 'cabinet'));
});

test('le registre d’un type additionne ses navires', () => {
  const book = { 'La Mouette': { saved: 4, lost: 1 }, 'Petit Louis': { saved: 2, lost: 0 }, 'Le Costaud': { saved: 9, lost: 3 } };
  assert.deepEqual(voyages(pieceOf('barque'), book), { saved: 6, lost: 1 });
  assert.deepEqual(voyages(pieceOf('kraken'), book), { saved: 0, lost: 0 });
});
