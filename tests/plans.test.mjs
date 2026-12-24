import test from 'node:test';
import assert from 'node:assert/strict';
import { FOE_MOST, LIVES, PIECES, allowed, bare, blankPlan, drawLots, MODELS, foesFor, lack, moveTo, noteOf, piecesFor, readPlan, sizeOf, skiesFor, spotOf, trialFrom } from '../js/plans.js';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { SEA_IDS } from '../js/seas.js';
import { KEEPERS } from '../js/keepers.js';
import { modsFrom } from '../js/upgrades.js';
import { makeRng } from '../js/rng.js';
import { pack, unpack } from '../js/transfer.js';
import { makeBot } from '../tools/bot.mjs';

const TALL = 0.56;
const FLAT = 1.75;
const half = (aspect) => {
  const { w, h } = boundsFor(aspect);
  return { hw: w / 2, hh: h / 2 };
};
const open = (plan, aspect = TALL) => {
  const trial = trialFrom(plan);
  return new Night({ seed: trial.seed, night: 4, sea: trial.sea, trial, mods: modsFrom(trial.owned, KEEPERS.rosalie), lives: LIVES, maxLives: LIVES, bounds: boundsFor(aspect) });
};
function play(plan, aspect, seed = plan.seed, most = 480) {
  const n = open(plan, aspect);
  const bot = makeBot(1, seed);
  for (let t = 0; t < most && !n.over; t += STEP) {
    n.step(STEP, bot(n));
    n.takeEvents();
  }
  return n;
}

test('un objet garde sa place, à une unité près, une fois noté', () => {
  for (const aspect of [TALL, FLAT]) {
    const size = half(aspect);
    for (let i = 0; i < 400; i++) {
      const [x, y] = [(Math.random() * 2 - 1) * (size.hw - 5), (Math.random() * 2 - 1) * (size.hh - 5)];
      if (!allowed('recif', { x, y }, 2.5) || Math.hypot(x, y) < 18) continue;
      const p = spotOf(['recif', ...noteOf('recif', x, y, size)], size);
      assert.ok(Math.hypot(p.x - x, p.y - y) < 1.2, `${x} ${y} → ${p.x} ${p.y}`);
    }
  }
});

test('un plan tient dans la mer quel que soit l’écran', () => {
  for (const sea of SEA_IDS) {
    for (let i = 0; i < 6; i++) {
      const plan = drawLots(sea, half(TALL));
      assert.ok(plan.pieces.length >= 3, sea);
      for (const aspect of [TALL, 1, FLAT]) {
        const n = open(plan, aspect);
        for (const o of [...n.reefs, ...n.ice, ...n.pools, ...n.gates, ...n.bells, ...n.vents]) assert.ok(Math.abs(o.x) <= n.hw && Math.abs(o.y) <= n.hh && Math.hypot(o.x, o.y) > 13, sea);
        assert.equal(n.gates.length % 2, 0);
      }
    }
  }
});

test('chaque mer accepte tous ses objets, ses monstres et ses ciels à la fois', () => {
  for (const sea of SEA_IDS) {
    for (const [i, sky] of skiesFor(sea).entries()) {
      const plan = { ...drawLots(sea, half(TALL)), sky, seed: 40 + i, foes: Object.fromEntries(foesFor(sea).map((id) => [id, 1])), ships: 12, pace: 1, fleet: 2 };
      const n = play(readPlan(plan), i % 2 ? TALL : FLAT, 40 + i, 160);
      assert.ok(n.ships.every((s) => Number.isFinite(s.x + s.y + s.h)), `${sea}, ${sky}`);
    }
  }
});

test('une mer au hasard se gagne', () => {
  for (const sea of SEA_IDS) {
    let won = 0;
    for (let i = 1; i <= 6; i++) won += play(drawLots(sea, half(TALL), makeRng(i)), TALL).over === 'aube';
    assert.ok(won >= 4, `${sea} : ${won} sur 6`);
  }
});

test('les modèles se jouent tels quels sur tous les écrans', () => {
  assert.deepEqual(MODELS.map((m) => m.sea).sort(), [...SEA_IDS].sort());
  for (const model of MODELS) {
    assert.equal(lack(model), '');
    for (const aspect of [TALL, FLAT]) {
      const n = open(model, aspect);
      const drawn = n.reefs.length + n.ice.length + n.gates.length + n.bells.length + n.vents.length + n.mires.length + n.faults.length;
      const wanted = model.pieces.filter(([kind]) => kind !== 'arrivee').length;
      assert.equal(drawn, wanted, model.name);
      const won = [1, 2, 3].filter((seed) => play(model, aspect, seed).over === 'aube').length;
      assert.ok(won > 1, `${model.name} : ${won} sur 3`);
    }
  }
});

test('une fêlure dessinée revient toujours au même endroit', () => {
  const n = open({ ...blankPlan('miroir'), pieces: [['felure', 200, 60, 0]] });
  n.lives = 99;
  const seen = [];
  for (let t = 0; t < 70; t += STEP) {
    n.step(STEP, { x: 0, y: 40, held: false, flash: false });
    for (const e of n.takeEvents()) if (e.type === 'fele') seen.push(`${e.x} ${e.y}`);
  }
  assert.ok(seen.length > 1 && new Set(seen).size === 1, seen.join(' / '));
});

test('les navires n’arrivent que par les endroits marqués', () => {
  const plan = { ...blankPlan('cap'), pieces: [['arrivee', 270, 100, 0], ['arrivee', 0, 100, 0]], ships: 10 };
  const n = open(plan);
  assert.equal(n.queue.length, 10);
  assert.deepEqual([...new Set(n.queue.map((q) => q.deg))].sort(), [0, 270]);
});

test('on peut inviter le maître', () => {
  for (const sea of SEA_IDS) {
    const plan = { ...drawLots(sea, half(TALL)), boss: true };
    const n = open(plan);
    for (let t = 0; t < 14; t += STEP) n.step(STEP, { x: 0, y: 40, held: false, flash: false });
    assert.ok(n.boss, sea);
    assert.equal(n.over, null);
  }
});

test('la Baleine blanche trouve toujours des icebergs, et le Léviathan réclame ses récifs', () => {
  assert.ok(open({ ...blankPlan('glace'), boss: true }).ice.length > 2);
  assert.match(lack({ ...blankPlan('cap'), boss: true }), /récif/);
  assert.match(lack({ ...blankPlan('bout'), pieces: [['porte', 0, 50, 0]] }), /porte/);
  assert.equal(lack(blankPlan('cap')), '');
});

test('le port et son chenal restent libres', () => {
  assert.ok(!allowed('recif', { x: 0, y: 24 }, 3));
  assert.ok(!allowed('recif', { x: 5, y: -8 }, 3));
  assert.ok(allowed('recif', { x: 0, y: -30 }, 3));
  for (const aspect of [TALL, FLAT]) {
    for (let deg = 0; deg < 360; deg += 5) {
      for (const size of [0, 2]) {
        const n = open({ ...blankPlan('cap'), pieces: [['recif', deg, 0, size]] }, aspect);
        assert.equal(n.reefs.length, 1, `${deg}°`);
        assert.ok(allowed('recif', n.reefs[0], n.reefs[0].r), `${deg}°`);
      }
    }
  }
});

test('un plan venu d’ailleurs est nettoyé', () => {
  assert.equal(readPlan(null), null);
  assert.equal(readPlan({ sea: 'lune', pieces: [] }), null);
  const plan = readPlan({
    sea: 'cap', name: '<b>Piège</b> et une très très longue suite', sky: 'blizzard', ships: 1e9, pace: -3, fleet: 'x', boss: 1, seed: NaN, stars: 9, foes: { ombre: 99, nimbe: 4, __proto__: 3 },
    pieces: [['recif', 400, 900, 7], ['toit', 1, 1, 1], ['recif', 'a', 1], 'recif', ...Array.from({ length: 40 }, (_, i) => ['recif', i * 9, 50, 0])],
  });
  assert.ok(!/[<>]/.test(plan.name) && plan.name.length <= 26);
  assert.equal(plan.sky, 'calme');
  assert.equal(plan.ships, 20);
  assert.deepEqual([plan.pace, plan.fleet, plan.stars, plan.boss], [0, 0, 3, true]);
  assert.deepEqual(plan.foes, { ombre: FOE_MOST });
  assert.deepEqual(plan.pieces[0], ['recif', 40, 100, 2]);
  assert.equal(plan.pieces.length, PIECES.recif.most);
  assert.ok(sizeOf(plan.pieces[0]) > 4);
  open(plan);
});

test('un plan voyage par un code, sans dire s’il est gagné', async () => {
  const plan = { ...drawLots('ys', half(FLAT)), stars: 3 };
  const code = await pack(bare(plan), 'MER1');
  assert.ok(code.startsWith('MER1') && code.length < 500, `${code.length} signes`);
  assert.deepEqual(readPlan(await unpack(`Essaie ma mer ! ${code}`, 'MER1')), bare(plan));
  assert.equal(await unpack(code), null, 'le code d’une mer n’est pas celui d’une partie');
});

test('en changeant de mer, un plan perd ce qui n’y existe pas', () => {
  const plan = moveTo({ ...blankPlan('ys'), pieces: [['toit', 10, 50, 0], ['recif', 200, 50, 0], ['cloche', 300, 50, 0]] }, 'ciel');
  assert.deepEqual(plan.pieces.map(([k]) => k), ['recif']);
  assert.ok(!piecesFor('ciel').includes('iceberg'));
});
