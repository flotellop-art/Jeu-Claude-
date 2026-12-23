import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { GUEST_TIME, PEEKS, SURPRISES, SURPRISE_IDS, surpriseFor } from '../js/surprises.js';
import { PORT, dist } from '../js/space.js';
import { SEA_IDS } from '../js/seas.js';
import { modsFrom } from '../js/upgrades.js';
import { makeBot } from '../tools/bot.mjs';

const make = (odd, o = {}) => new Night({ seed: 9, night: 4, sea: 'cap', mods: modsFrom([]), lives: 40, maxLives: 40, bounds: boundsFor(0.6), odd, ...o });
// Une mer vide où la nuit dure : un navire attend au large, sans pouvoir entrer.
const quiet = (n) => {
  n.plan.cap = 0;
  return Object.assign(n, { queue: [{ at: 1e6, type: 'barque' }], foeQueue: [], ships: [], foes: [] });
};
const IDLE = { x: 0, y: 0, held: false };
const aim = (o) => ({ x: o.x, y: o.y, held: true });
// Joue `secs` secondes ; `at(n)` dit où éclairer. Renvoie tous les événements.
function play(n, secs, at = () => null) {
  const events = [];
  for (let i = 0; i < secs / STEP && !n.over; i++) {
    const goal = at(n, n.time);
    n.step(STEP, goal ? aim(goal) : IDLE);
    events.push(...n.takeEvents());
  }
  return events;
}
// Éclaire `o` un peu en avant, vers `goal`, pour l’emmener.
const lead = (o, goal, ahead = 6) => {
  const h = Math.atan2(goal.y - o.y, goal.x - o.x);
  return { x: o.x + Math.cos(h) * ahead, y: o.y + Math.sin(h) * ahead };
};
const count = (events, type) => events.filter((e) => e.type === type).length;
const soon = (n) => Object.assign(n, { oddAt: 0 });

test('un imprévu passe certaines nuits, jamais la première, et les inconnus d’abord', () => {
  let some = 0;
  const met = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    assert.equal(surpriseFor(seed, 1, 'cap'), null);
    const id = surpriseFor(seed, 3, 'cap');
    assert.equal(id, surpriseFor(seed, 3, 'cap'));
    if (id) [some] = [some + 1, met.add(id)];
    const last = surpriseFor(seed, 3, 'cap', Object.fromEntries(SURPRISE_IDS.filter((k) => k !== 'contrebandier').map((k) => [k, true])));
    assert.ok(last === null || last === 'contrebandier');
    assert.ok(surpriseFor(seed, 3, 'cap', {}), 'le premier ne se fait pas attendre');
    const sky = surpriseFor(seed, 4, 'ciel');
    assert.ok(sky === null || SURPRISES[sky].seas.includes('ciel'));
  }
  assert.ok(some > 100 && some < 150, `${some} nuits sur 200`);
  assert.deepEqual([...met].sort(), [...SURPRISE_IDS].sort());
});

test('ni les maîtres, ni les grandes nuits, ni les épreuves n’en reçoivent', () => {
  assert.equal(make('canard', { night: 7 }).oddAt, Infinity);
  assert.equal(make('canard', { night: 5 }).oddAt, Infinity);
  assert.equal(make(null).oddAt, Infinity);
  assert.ok(make('canard').oddAt < 25);
});

test('un imprévu ignoré ne change rien à la nuit', () => {
  for (const id of ['regate', 'contrebandier']) {
    const [a, b] = [make(null), make(id)];
    for (let i = 0; i < 50 / STEP; i++) {
      a.step(STEP, IDLE);
      b.step(STEP, IDLE);
      a.takeEvents();
      b.takeEvents();
      assert.equal(a.ships.length, b.ships.length);
      a.ships.forEach((s, k) => assert.ok(Math.abs(s.x - b.ships[k].x) < 1e-9, id));
    }
    assert.equal(a.lost, b.lost);
  }
});

test('tous passent et s’en vont, dans toutes les mers et tous les formats, sans jamais traverser l’île', () => {
  for (const sea of SEA_IDS) for (const id of SURPRISE_IDS) for (const shape of [0.56, 1.75]) {
    if (!SURPRISES[id].seas.includes(sea)) continue;
    const n = soon(make(id, { sea, bounds: boundsFor(shape), night: 3 }));
    let [came, left] = [false, false];
    for (let i = 0; i < 75 / STEP && !left; i++) {
      n.step(STEP, IDLE);
      if (n.over) break;
      const o = n.odd;
      if (o) came = true;
      else if (came) left = true;
      for (const k of o?.list ?? (o?.x === undefined ? [] : [o])) {
        assert.ok(Number.isFinite(k.x + k.y + k.h + k.v), `${sea} ${id}`);
        if (k.state !== 'escorte' && !k.leak) assert.ok(Math.hypot(k.x, k.y) > 9, `${sea} ${id} sur l’île`);
      }
    }
    assert.ok(came && (left || n.over), `${sea} ${id} ${shape}`);
  }
});

test('le canard suit la lumière, montre la route aux navires et fait fuir les bêtes', () => {
  const n = soon(quiet(make('canard')));
  n.reefs = [];
  play(n, 14, (k) => k.odd && lead(k.odd, { x: 0, y: -34 }));
  assert.ok(dist(n.odd, { x: 0, y: -34 }) < 9, 'il vient');
  const s = n.spawnShip('barque', { x: n.odd.x + 4, y: n.odd.y, h: Math.PI, with: { entered: true } });
  let events = play(n, 0.6);
  assert.equal(count(events, 'coin'), 1);
  assert.ok(s.guide > 4 && s.state === 'sail');
  n.foes.push({ id: 900, type: 'phalene', x: n.odd.x, y: n.odd.y, h: 0, hp: 1, maxHp: 1, r: 1, age: 0, stun: 0, dead: false });
  events = play(n, 1);
  assert.equal(count(events, 'brule'), 1);
});

test('mené au port, le canard est adopté ; oublié, il se dégonfle', () => {
  const n = soon(quiet(make('canard', { flash: 0 })));
  n.reefs = [];
  const events = play(n, 29, (k) => k.odd && lead(k.odd, k.odd.y < 14 && Math.abs(k.odd.x) < 24 ? { x: 28, y: 22 } : PORT));
  assert.equal(count(events, 'adopte'), 1);
  assert.equal(n.flash, 1);
  assert.ok(n.score >= 300);
  const m = soon(quiet(make('canard')));
  const alone = play(m, 40);
  assert.equal(count(alone, 'pschitt'), 1);
  assert.equal(m.odd, null);
});

test('un dauphin éclairé raccompagne un navire jusqu’au port', () => {
  const n = soon(quiet(make('dauphins')));
  n.reefs = [];
  const s = n.spawnShip('barque', { x: 30, y: -40, h: -Math.PI / 2, with: { entered: true } });
  const events = play(n, 45, (k) => (k.odd?.list.some((d) => d.state === 'escorte') ? { x: -30, y: 60 } : k.odd?.list[0]));
  assert.ok(count(events, 'escorte') >= 1);
  assert.equal(n.saved, 1, `le navire est ${s.state}`);
});

test('la régate salue qui l’éclaire, et a toujours un gagnant', () => {
  const n = soon(quiet(make('regate', { flash: 0 })));
  const events = play(n, 45, (k) => k.odd?.list.find((b) => !b.seen));
  assert.equal(count(events, 'salut'), 5);
  assert.equal(count(events, 'regatiers'), 1);
  assert.equal(count(events, 'arrivee'), 1);
  assert.equal(n.flash, 1);
});

test('la lumière fait gagner la voile qu’elle suit', () => {
  for (let spi = 0; spi < 5; spi++) {
    const n = soon(quiet(make('regate')));
    n.reefs = [];
    const events = play(n, 45, (k) => k.odd?.list.find((b) => b.spi === spi));
    const names = ['rouge', 'jaune', 'vert', 'bleu', 'rose'];
    assert.equal(events.find((e) => e.type === 'arrivee').color, names[spi]);
  }
});

test('le contrebandier fuit la lumière ; suivi d’assez près, il lâche trois ballots', () => {
  let caught = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const n = soon(quiet(make('contrebandier', { seed, flash: 0 })));
    const events = play(n, 45, (k) => (k.odd && !k.odd.caught ? k.odd : k.gifts[0]));
    if (count(events, 'pris')) {
      caught++;
      assert.equal(count(events, 'ballot'), 3);
      assert.equal(count(events, 'cadeau'), 0);
      assert.equal(count(events, 'file'), 0);
    }
  }
  assert.ok(caught >= 10, `${caught} sur 12`);
  const n = soon(quiet(make('contrebandier')));
  const events = play(n, 45);
  assert.equal(count(events, 'file'), 1);
  assert.equal(count(events, 'pris'), 0);
});

test('l’invité rapporte s’il arrive à temps, et ne coûte rien sinon', () => {
  const n = soon(quiet(make('invite')));
  n.reefs = [];
  n.plan.cap = 1;
  n.queue = [{ at: 1, type: 'barque' }];
  const guest = (k) => k.ships.find((s) => s.guest > 0 && s.state === 'sail');
  // Il suit la lumière qui marche devant lui.
  const events = play(n, GUEST_TIME + 5, (k) => {
    const s = guest(k);
    if (!s) return null;
    const h = k.homeward(s);
    return { x: s.x + Math.cos(h) * 6, y: s.y + Math.sin(h) * 6 };
  });
  assert.equal(count(events, 'invite'), 1);
  assert.equal(count(events, 'audience'), 1);
  const m = soon(quiet(make('invite')));
  m.plan.cap = 1;
  m.queue = [{ at: 1, type: 'barque' }];
  m.reefs = [];
  const late = play(m, GUEST_TIME + 8, (k) => k.ships[0] && lead(k.ships[0], { x: k.ships[0].x > 0 ? 34 : -34, y: -50 }));
  assert.equal(count(late, 'impatient') + count(late, 'audience'), 1);
  assert.equal(m.lives, 40);
});

test('laissé tranquille, le dormeur traverse et endort les bêtes ; éclairé, il se réveille', () => {
  const n = soon(quiet(make('dormeur', { flash: 0 })));
  play(n, 2);
  n.foes.push({ id: 900, type: 'ombre', x: n.odd.x + 6, y: n.odd.y, h: 0, hp: 9, maxHp: 9, r: 1, age: 0, stun: 0, dead: false });
  play(n, 0.2);
  assert.ok(n.foes[0].stun > 0, 'le monstre pique du nez');
  n.foes = [];
  const events = play(n, 45);
  assert.equal(count(events, 'songe'), 1);
  assert.ok(count(events, 'ronfle') > 3);
  assert.equal(n.flash, 1);

  // Un coup de lumière en passant le fait seulement grogner.
  const m = soon(quiet(make('dormeur', { flash: 0 })));
  let touched = false;
  let seen = play(m, 8, (k) => {
    touched ||= k.odd?.wake > 0.6;
    return touched || k.time < 3 ? null : k.odd;
  });
  assert.equal(count(seen, 'grogne'), 1);
  assert.equal(count(seen, 'reveil'), 0);
  seen = play(m, 40, (k) => k.odd);
  assert.equal(count(seen, 'reveil'), 1);
  assert.equal(count(seen, 'songe'), 0);
  assert.equal(m.lives, 40);
});

test('le grand éclat réveille aussi le dormeur', () => {
  const n = soon(quiet(make('dormeur')));
  play(n, 3);
  n.usePower();
  assert.equal(count(play(n, 3), 'reveil'), 1);
});

test('trouvé trois fois, le sous-marin fait surface et torpille un monstre', () => {
  for (const sea of SURPRISES.sousmarin.seas) for (const shape of [0.5, 1.8]) {
    const n = soon(quiet(make('sousmarin', { sea, flash: 0, bounds: boundsFor(shape) })));
    const spots = [];
    const watch = (k) => {
      if (k.odd?.state === 'epie' && k.odd.seen > spots.length) {
        const { x, y } = k.odd;
        spots.push({ x, y });
        assert.ok(Math.abs(x) < k.hw - 5 && Math.abs(y) < k.hh - 5, 'on le voit en entier');
        assert.ok(k.reefs.every((r) => dist(r, k.odd) > r.r + 3), 'jamais dans un récif');
      }
      if (k.odd?.state === 'surface' && !k.foes.length && !k.odd.shot) k.foes.push({ id: 900, type: 'ombre', x: -30, y: -30, h: 0, hp: 9, maxHp: 9, r: 1, age: 0, stun: 0, dead: false });
      return k.odd?.state === 'epie' ? k.odd : null;
    };
    const events = play(n, 40, watch);
    assert.deepEqual([count(events, 'vu'), count(events, 'surface'), count(events, 'torpille')], [3, 1, 1], `${sea} ${shape}`);
    assert.ok(count(events, 'brule') === 1 && n.flash === 1);
    assert.ok(dist(spots[0], spots[1]) > 12 && dist(spots[1], spots[2]) > 12, 'il change de cachette');
  }
  const n = soon(quiet(make('sousmarin')));
  const alone = play(n, 70);
  assert.deepEqual([count(alone, 'periscope'), count(alone, 'cachette'), n.odd], [PEEKS, 1, null]);
});

test('éclairé, l’orchestre joue et sa musique ramène les navires', () => {
  const n = soon(quiet(make('orchestre', { flash: 0 })));
  n.reefs = [];
  play(n, 5);
  const s = n.spawnShip('barque', { x: n.odd.x, y: n.odd.y - 18, h: -Math.PI / 2, with: { entered: true } });
  const events = play(n, 5, (k) => k.odd);
  assert.ok(count(events, 'note') > 12);
  assert.equal(count(events, 'ovation'), 1);
  assert.ok(s.guide > 0, 'il a entendu la musique');
  const dark = soon(quiet(make('orchestre')));
  assert.equal(count(play(dark, 45), 'note'), 0);
  assert.equal(dark.odd, null);
});

test('les imprévus aident plutôt qu’ils ne gênent un gardien qui les ignore', () => {
  const lost = { sans: 0, avec: 0 };
  for (const sea of ['cap', 'feu', 'ys']) for (const id of SURPRISE_IDS) for (let seed = 1; seed <= 3; seed++) {
    if (!SURPRISES[id].seas.includes(sea)) continue;
    for (const odd of [null, id]) {
      const n = make(odd, { sea, seed: seed * 31, night: 6 });
      const bot = makeBot(0.6, seed);
      for (let i = 0; i < 150 / STEP && !n.over; i++) n.step(STEP, bot(n));
      lost[odd ? 'avec' : 'sans'] += n.lost;
    }
  }
  assert.ok(lost.avec <= lost.sans * 1.15 + 2, JSON.stringify(lost));
});
