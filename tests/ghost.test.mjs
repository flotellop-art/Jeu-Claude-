import test from 'node:test';
import assert from 'node:assert/strict';
import { NAME_LONG, RATE, Trace, cleanWho, duelWon, gapAt, lightAt, progressOf, readGhost, wire } from '../js/ghost.js';
import { TRIALS, starsNow, trialOf } from '../js/trials.js';
import { STEP } from '../js/sim.js';
import { pack, unpack } from '../js/transfer.js';
import { HEAD, MOST, answer, gapWords, letter, markOf, readBook, sketch } from '../js/rivals.js';
import { makeBot, trialNight } from '../tools/bot.mjs';

// Joue une épreuve en la relevant ; `seen` garde la vraie lumière à chaque pas.
function record(id, seed = 4, aspect = 0.5, skill = 0.2) {
  const n = trialNight(trialOf(id), aspect);
  const bot = makeBot(skill, seed);
  const trace = new Trace();
  const seen = [];
  const steps = [];
  trace.step(n);
  while (!n.over && n.time < 320) {
    n.step(STEP, bot(n));
    n.takeEvents();
    steps.push(...trace.step(n));
    seen.push({ t: n.time, x: n.beam.x, y: n.beam.y, held: n.beam.held });
  }
  return { n, trace, seen, steps, ghost: trace.close(n, { stars: Math.max(1, starsNow(n)) }) };
}

test('le fantôme repasse là où la lumière est passée', () => {
  for (const [id, aspect] of [['trois', 0.5], ['passe', 1.7], ['moisson', 0.5]]) {
    const { ghost, seen, n } = record(id, 51, aspect);
    assert.ok(seen.some((s) => s.held) || id === 'moisson');
    let [far, wrong] = [0, 0];
    for (const s of seen) {
      const at = lightAt(ghost, s.t);
      if (!at) {
        assert.ok(n.time - s.t < 2 / RATE, `${id} : le fantôme s’arrête trop tôt`);
        continue;
      }
      far += Math.hypot(at.x - s.x, at.y - s.y) / seen.length;
      if (at.held !== s.held) wrong += 1 / seen.length;
    }
    assert.ok(far < 3, `${id} : ${far.toFixed(2)} m d’écart`);
    assert.ok(wrong < 0.12, `${id} : ${wrong.toFixed(2)}`);
    assert.equal(lightAt(ghost, n.time + 1), null);
  }
});

test('chaque pas est noté une fois, à sa montre', () => {
  for (const t of TRIALS.filter((o) => o.by === 'temps')) {
    const { n, ghost, steps } = record(t.id, 53, 0.5, 0.4);
    assert.equal(ghost.steps.length, Math.min(60, progressOf(n)), t.id);
    assert.deepEqual(steps.map(([k]) => k), ghost.steps.map((_, i) => i + 1), t.id);
    // Un naufrage ajoute du temps mais n'en retire jamais.
    for (let i = 1; i < ghost.steps.length; i++) assert.ok(ghost.steps[i] >= ghost.steps[i - 1], t.id);
  }
});

test('les naufrages du fantôme sont datés', () => {
  let hurt = 0;
  for (const id of ['faux', 'narvals', 'lave']) {
    const { n, ghost } = record(id, 57, 0.5, 0.9);
    assert.equal(ghost.falls.length, n.lost, id);
    for (const t of ghost.falls) assert.ok(t > 0 && t <= n.time + 0.1);
    hurt += n.lost;
  }
  assert.ok(hurt > 0);
});

test('l’écart se lit au pas franchi', () => {
  const ghost = { steps: [10, 20.5] };
  assert.ok(Math.abs(gapAt(ghost, 2, 19) + 1.5) < 1e-9);
  assert.equal(gapAt(ghost, 3, 30), null);
});

test('un défi tient dans un code, et revient entier', async () => {
  for (const id of ['trois', 'passe', 'gel']) {
    const { ghost } = record(id, 52);
    ghost.who = 'Mamie Jo';
    const code = await pack(wire(ghost), 'DEFI1');
    assert.ok(code.length < 1600, `${id} : ${code.length} signes`);
    const back = readGhost(await unpack(`Bats-moi !\n${code}\nà demain`, 'DEFI1'));
    assert.deepEqual(back, ghost, id);
    assert.equal(await unpack(code, 'AIR1'), null);
  }
});

test('un code abîmé ou méchant ne donne rien, ou rien de dangereux', () => {
  const { ghost } = record('passe', 52);
  assert.deepEqual(readGhost(ghost), ghost);
  for (const bad of [null, 3, {}, { ...ghost, id: 'constructor' }, { ...ghost, id: 'nulle-part' }, { ...ghost, path: '' }, { ...ghost, path: 'AAA' }, { ...ghost, path: '<b>x' }, { ...ghost, path: 'AA'.repeat(4000) }, { ...ghost, at: [0, 0] }, { ...ghost, at: null }, { ...ghost, value: 'vite' }, { ...ghost, stars: 0 }]) assert.equal(readGhost(bad), null);
  const odd = readGhost({ ...ghost, who: '<img src=x onerror=alert(1)>', stars: 99, lost: -4, value: 1e9, off: ['a', NaN, 2], steps: 'non' });
  assert.ok(!/[<>"]/.test(odd.who) && odd.who.length <= NAME_LONG);
  assert.deepEqual([odd.stars, odd.lost, odd.value, odd.off, odd.steps, odd.falls], [3, 0, 3600, [0, 0, 2], [], ghost.falls]);
  assert.ok(lightAt(odd, 0));
  assert.equal(cleanWho('  L\'ami  de   la côte nord-ouest'), 'L’ami de la côte n');
});

test('sur une mer d’une autre taille, la lumière reste dans l’image', () => {
  const { ghost, n } = record('trois', 51, 1.7);
  for (let t = 0; t < n.time; t += 0.7) {
    const at = lightAt(ghost, t, 40, 80);
    if (at) assert.ok(Math.abs(at.x) <= 40 && Math.abs(at.y) <= 80);
  }
});

test('qui gagne un défi', () => {
  const timed = { id: 'passe', value: 40, stars: 3 };
  assert.equal(duelWon(timed, { stars: 2, value: 39.9 }), 1);
  assert.equal(duelWon(timed, { stars: 3, value: 40 }), 0);
  assert.equal(duelWon(timed, { stars: 3, value: 40.1 }), -1);
  assert.equal(duelWon(timed, { stars: 0, value: 12 }), -1);
  const lamps = { id: 'trois', value: 60, stars: 2 };
  assert.deepEqual([3, 2, 1, 0].map((stars) => duelWon(lamps, { stars, value: 60 })), [1, 0, -1, -1]);
  // À lanternes égales, le plus rapide.
  assert.deepEqual([59, 61].map((value) => duelWon(lamps, { stars: 2, value })), [1, -1]);
});

test('le carnet des défis : ce qui est abîmé disparaît, le reste revient', () => {
  const [a, b] = [record('passe', 52).ghost, record('trois', 51).ghost];
  const raw = JSON.parse(JSON.stringify({ own: { passe: a, trois: { ...b, path: '?' }, gel: a }, rivals: [{ ...a, who: 'Jo', mine: { value: 39, stars: 3 } }, null, { ...b, mine: { value: 'x' } }, { id: 'rien' }], name: 'Ma<rin', show: false }));
  const book = readBook(raw);
  assert.deepEqual(Object.keys(book.own), ['passe']);
  assert.deepEqual(book.rivals.map((r) => [r.id, r.who, r.mine]), [['passe', 'Jo', { value: 39, stars: 3 }], ['trois', '', null]]);
  assert.deepEqual([book.name, book.show], ['Marin', false]);
  assert.deepEqual(readBook(null), { own: {}, rivals: [], name: '', show: true });
  assert.equal(readBook({ rivals: Array(40).fill(a) }).rivals.length, MOST);
});

test('face à un défi, on garde son meilleur résultat', () => {
  const rival = { id: 'passe', value: 40, stars: 3, mine: null };
  const tries = [[{ stars: 0, value: 20 }, 0], [{ stars: 2, value: 50 }, 50], [{ stars: 0, value: 9 }, 50], [{ stars: 3, value: 41 }, 41], [{ stars: 2, value: 46 }, 41]];
  for (const [mine, kept] of tries) {
    answer(rival, mine);
    assert.equal(rival.mine.stars ? rival.mine.value : 0, kept);
  }
});

test('l’écart en mots', () => {
  assert.deepEqual([-1.23, -0.04, 0.4, 12].map((g) => gapWords(g).map((s) => s.replace('\u00a0', ' '))), [['−1,2 s', 'devant'], ['0,0 s', 'nom'], ['+0,4 s', 'rouge'], ['+12,0 s', 'rouge']]);
});

test('le message d’un défi se recolle, même au milieu d’autres mots', async () => {
  const { ghost } = record('passe', 52);
  const text = await letter({ ...ghost, who: 'Jo' });
  assert.ok(text.startsWith('Je te défie dans Le Phare') && !/[<>\u2060]/.test(text));
  assert.equal(readGhost(await unpack(`${text} Bonne chance`, HEAD)).who, 'Jo');
  assert.match(await letter(ghost, { won: 1 }), /^J’ai battu ton fantôme/);
  for (const t of TRIALS) assert.ok(markOf({ id: t.id, value: 41, stars: 3 }).endsWith(' s'));
  assert.match(sketch(ghost), /^<svg.*<path d="M/);
});
