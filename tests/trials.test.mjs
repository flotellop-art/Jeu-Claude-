import test from 'node:test';
import assert from 'node:assert/strict';
import { TRIALS, TOP_STARS, DUEL_STARS, PENALTY, clock, duelOpen, edgeAt, logTrial, starsIn, starsNow, trialOf, trialsOf } from '../js/trials.js';
import { PORT, SPOT_R, STEP } from '../js/sim.js';
import { SEA_IDS } from '../js/seas.js';
import { makeBot, playNight, trialNight } from '../tools/bot.mjs';

const dark = { x: 0, y: 0, held: false, flash: false };
const go = (n, secs, input = dark) => {
  const seen = [];
  for (let t = 0; t < secs && !n.over; t += STEP) {
    n.step(STEP, typeof input === 'function' ? input(n) : input);
    seen.push(...n.takeEvents());
  }
  return seen;
};
const quiet = (id) => {
  const n = trialNight(trialOf(id));
  [n.queue, n.foeQueue, n.reefs, n.ships, n.foes] = [[], [], [], [], []];
  return n;
};

test('cinquante-quatre épreuves, six par mer, dont un duel', () => {
  assert.equal(TRIALS.length, 54);
  assert.equal(TOP_STARS, 162);
  assert.equal(new Set(TRIALS.map((t) => t.id)).size, 54);
  for (const sea of SEA_IDS) {
    assert.equal(trialsOf(sea).length, 6);
    assert.deepEqual(trialsOf(sea).map((t) => !!t.duel), [false, false, false, false, false, true]);
  }
  for (const t of TRIALS) {
    assert.ok(t.name && t.text, t.id);
    if (t.by === 'temps') assert.ok(t.best[0] < t.best[1] && t.best[1] < t.limit, t.id);
  }
});

test('une épreuve se rejoue à l’identique', () => {
  for (const id of ['faux', 'lave', 'moisson']) {
    const [a, b] = [0, 1].map(() => playNight(trialNight(trialOf(id)), makeBot(0.7, 4), 40));
    assert.deepEqual([a.time, a.saved, a.lost, a.tally, a.score], [b.time, b.saved, b.lost, b.tally, b.score], id);
  }
});

test('chaque épreuve se gagne, en portrait comme en paysage', () => {
  for (const t of TRIALS.filter((o) => !o.duel)) {
    for (const aspect of [0.5, 1.7]) {
      let won = false;
      for (let seed = 50; seed < 58 && !won; seed++) won = playNight(trialNight(t, aspect), makeBot(0.2 + (seed % 3) * 0.4, seed), 200).over === 'aube';
      assert.ok(won, `${t.id} ${aspect}`);
    }
  }
});

test('sans rien faire, aucune ne donne trois étoiles', () => {
  for (const t of TRIALS) {
    const n = trialNight(t);
    go(n, 320);
    assert.ok(n.over === 'naufrage' || starsNow(n) < 3, t.id);
  }
});

test('le port renvoie un navire qui passe avant son tour', () => {
  const n = quiet('ordre');
  const place = (order, y) => Object.assign(n.spawnShip('barque', { deg: 90, order }), { x: 0, y, h: -Math.PI / 2, entered: true });
  const two = place(2, 30);
  assert.equal(n.due, 1);
  assert.ok(go(n, 5).some((e) => e.type === 'renvoi' && e.id === two.id));
  assert.equal(two.state, 'sail');
  Object.assign(two, { x: 30, y: 55, h: 0 });
  place(1, 30);
  assert.ok(go(n, 5).some((e) => e.type === 'port'));
  assert.equal(n.due, 2);
});

test('un numéro qui coule laisse passer le suivant', () => {
  const n = quiet('ordre');
  const one = Object.assign(n.spawnShip('barque', { deg: 0, order: 1 }), { x: 30, y: 0 });
  Object.assign(n.spawnShip('barque', { deg: 180, order: 2 }), { x: -30, y: 0 });
  n.sink(one, 'recif');
  assert.equal(n.due, 2);
  assert.ok(!n.ships.some((s) => s.raft), 'pas de canot dans une épreuve');
});

test('l’huile ne brûle que lampe allumée, puis tout s’éteint', () => {
  const n = quiet('huile');
  Object.assign(n.spawnShip('barque', { deg: -90 }), { speed: 0 });
  go(n, 3);
  assert.equal(n.oil, 40);
  const on = { x: 0, y: -30, held: true, flash: false };
  go(n, 10, on);
  assert.ok(Math.abs(n.oil - 30) < 0.1);
  n.oil = 0.1;
  go(n, 1, on);
  assert.equal(n.oil, 0);
  assert.equal(n.beam.held, false);
});

test('la lampe à l’envers éclaire à l’opposé', () => {
  const n = quiet('miroir');
  Object.assign(n.spawnShip('barque', { deg: 0 }), { speed: 0 });
  go(n, 3, { x: 20, y: -25, held: true, flash: false });
  assert.ok(Math.hypot(n.beam.x + 20, n.beam.y - 25) < 1);
});

test('la chandelle baisse, et un navire rentré la ranime', () => {
  const n = quiet('chandelle');
  Object.assign(n.spawnShip('barque', { deg: 0 }), { speed: 0 });
  go(n, 8);
  assert.ok(n.beam.R < SPOT_R * 0.8, `${n.beam.R}`);
  const low = n.wick;
  Object.assign(n.spawnShip('barque', { deg: 90 }), { x: PORT.x, y: PORT.y + 8, h: -Math.PI / 2, entered: true });
  go(n, 1.5);
  assert.ok(n.wick > low + 0.15);
});

test('dans le convoi, chacun suit celui de devant', () => {
  const n = quiet('convoi');
  const [a, b] = [0, 1].map((i) => Object.assign(n.spawnShip('barque', { deg: -90, train: true }), { x: 30 - i * 9, y: -40, h: 0, entered: true }));
  assert.equal(b.ahead, a.id);
  a.h = Math.PI / 2;
  go(n, 6);
  assert.ok(Math.abs(b.h - Math.atan2(a.y - b.y, a.x - b.x)) < 0.4);
  // Sans chef de file, il reprend sa liberté.
  a.state = 'gone';
  go(n, 2, () => ({ x: b.x - 7, y: b.y, held: true, flash: false }));
  assert.ok(Math.cos(b.h) < 0.5);
});

test('le brise-glace ne rentre pas au port, et ses icebergs comptent', () => {
  const n = quiet('brise');
  n.ice = [];
  const s = Object.assign(n.spawnShip('briseglace', { deg: -90, with: { ram: true } }), { x: -30, y: -30, h: 0, entered: true });
  n.addIce({ x: -22, y: -30 }, 3, 0);
  go(n, 4);
  assert.equal(n.tally, 1);
  Object.assign(s, { x: 0, y: 24, h: -Math.PI / 2 });
  go(n, 0.5);
  assert.equal(s.state, 'sail');
});

test('un naufrage coûte des secondes, et les étoiles suivent la montre', () => {
  const n = quiet('passe');
  const { best } = n.trial;
  n.time = best[0] - 1;
  assert.equal(starsNow(n), 3);
  n.lost = 1;
  assert.equal(clock(n), best[0] - 1 + PENALTY);
  assert.equal(starsNow(n), best[0] - 1 + PENALTY <= best[1] ? 2 : 1);
  n.lives = 0;
  assert.equal(starsNow(n), 0);
});

test('trop tard, l’épreuve est ratée', () => {
  const n = quiet('pirates');
  n.time = n.trial.limit;
  assert.ok(go(n, 1).some((e) => e.type === 'fin' && e.result === 'naufrage'));
});

test('on garde le meilleur essai', () => {
  const book = {};
  const t = trialOf('passe');
  assert.equal(logTrial(book, t, 2, 50), true);
  assert.equal(logTrial(book, t, 1, 60), false);
  assert.equal(logTrial(book, t, 2, 49), true);
  assert.deepEqual(book.passe, { stars: 2, best: 49 });
  assert.equal(starsIn(book), 2);
  assert.equal(starsIn(book, 'feu'), 0);
});

test('le duel s’ouvre avec les étoiles, ou avec le maître déjà vu', () => {
  const seas = { cap: { won: 0, night: 3 } };
  assert.equal(duelOpen({}, seas, 'cap'), false);
  assert.equal(duelOpen({}, { cap: { won: 0, night: 7 } }, 'cap'), true);
  const book = Object.fromEntries(trialsOf('cap').slice(0, 3).map((t) => [t.id, { stars: 3 }]));
  assert.ok(starsIn(book) >= DUEL_STARS);
  assert.equal(duelOpen(book, seas, 'cap'), true);
});

test('les arrivées écrites tombent sur le bord, dans tous les formats', () => {
  for (const n of [{ hw: 40, hh: 72 }, { hw: 72, hh: 40 }]) {
    for (let deg = 0; deg < 360; deg += 15) {
      const p = edgeAt(n, deg);
      assert.ok(Math.abs(Math.abs(p.x) - n.hw - 6) < 1e-6 || Math.abs(Math.abs(p.y) - n.hh - 6) < 1e-6);
      assert.ok(Math.abs(p.x) <= n.hw + 6.001 && Math.abs(p.y) <= n.hh + 6.001);
    }
  }
});
