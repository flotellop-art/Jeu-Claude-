import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { FLOCK, GLINTS, TRIES, boule, moutons, reverberes } from '../js/pastimes.js';
import { Tracker } from '../js/feats.js';
import { ISLAND_R, PORT, dist } from '../js/space.js';
import { modsFrom } from '../js/upgrades.js';

const SHAPES = [0.5, 1, 1.8];
const IDLE = { x: 0, y: 0, held: false };
// Une mer vide où la nuit dure.
function make(odd, o = {}) {
  const n = new Night({ seed: 9, night: 4, sea: 'cap', mods: modsFrom([]), lives: 40, maxLives: 40, bounds: boundsFor(0.6), odd, flash: 0, ...o });
  n.plan.cap = 0;
  return Object.assign(n, { queue: [{ at: 1e6, type: 'barque' }], foeQueue: [], ships: [], foes: [], oddAt: 0 });
}
// Joue `secs` secondes ; `at(n)` dit où éclairer.
function play(n, secs, at = () => null) {
  const events = [];
  for (let i = 0; i < secs / STEP && !n.over; i++) {
    const goal = at(n);
    n.step(STEP, goal ? { x: goal.x, y: goal.y, held: true } : IDLE);
    events.push(...n.takeEvents());
  }
  return events;
}
const count = (events, type) => events.filter((e) => e.type === type).length;

// Le berger : il se place derrière le mouton le plus en retard, et le laisse avancer.
const herd = (n) => {
  const late = (n.odd?.list ?? []).filter((m) => m.state !== 'vient').sort((a, b) => dist(b, PORT) - dist(a, PORT))[0];
  if (!late) return null;
  const goal = Math.abs(late.x) < 15 && late.y < 8 ? { x: (Math.sign(late.x) || 1) * 24, y: 16 } : PORT;
  const h = Math.atan2(late.y - goal.y, late.x - goal.x);
  return { x: late.x + Math.cos(h) * (n.beam.R + 4), y: late.y + Math.sin(h) * (n.beam.R + 4) };
};

test('les moutons fuient la lumière : un berger patient les rentre, dans toutes les mers', () => {
  let whole = 0;
  let games = 0;
  for (const sea of moutons.seas) for (const shape of SHAPES) {
    const n = make('moutons', { sea, bounds: boundsFor(shape) });
    const events = play(n, 75, herd);
    games++;
    whole += count(events, 'troupeau');
    assert.ok(count(events, 'bercail') >= 2, `${sea} ${shape} : ${count(events, 'bercail')} rentrés`);
    assert.ok(count(events, 'bele') > 2);
    assert.equal(n.odd, null, 'la bande finit par partir');
  }
  if (process.env.VOIR) console.log(whole, games);
  assert.ok(whole >= games * 0.5, `${whole} troupeaux entiers sur ${games}`);
});

test('sans lumière, les moutons broutent puis s’en vont, sans traverser les rochers', () => {
  for (const shape of SHAPES) {
    const n = make('moutons', { bounds: boundsFor(shape) });
    let seen = 0;
    const events = play(n, 90, (k) => {
      for (const m of k.odd?.list ?? []) {
        seen = Math.max(seen, k.odd.list.length);
        assert.ok(Math.hypot(m.x, m.y) > ISLAND_R, 'jamais sur l’île');
        for (const r of k.reefs) assert.ok(dist(r, m) > r.r * 0.9, 'jamais dans un récif');
      }
      return null;
    });
    assert.equal(seen, FLOCK);
    assert.equal(count(events, 'troupeau'), 0);
    assert.equal(n.odd, null);
  }
});

test('lancée, la boule éclaire autour d’elle, brûle les monstres et montre la route', () => {
  const n = make('boule');
  n.reefs = [];
  play(n, 6);
  assert.deepEqual(n.glints, []);
  const first = play(n, 1.8, (k) => k.odd);
  assert.equal(count(first, 'fievre'), 1);
  assert.equal(n.glints.length, GLINTS);
  // Un monstre sur le chemin d'un éclat, la lampe éteinte.
  const { x, y } = n.glints[0];
  n.foes.push({ id: 900, type: 'ombre', x, y, h: 0, hp: 0.4, maxHp: 1, r: 1.6, age: 0, stun: 9, dead: false });
  const s = n.spawnShip('barque', { x: n.glints[1].x, y: n.glints[1].y, h: 0, with: { entered: true } });
  const after = play(n, 2);
  assert.ok(count(after, 'brule') === 1, 'l’éclat a brûlé le monstre');
  assert.ok(s.guide > 0);
  assert.ok(count(after, 'disco') > 6);
  play(n, 9);
  assert.equal(n.glints.length, 0, 'elle s’arrête toute seule');
  play(n, 60);
  assert.deepEqual([n.odd, n.glints.length], [null, 0]);
});

// Celui qui a bonne mémoire : il regarde, puis éclaire dans l'ordre. `slip` : l'étape où il se trompe la première fois.
const player = (slip = -1) => {
  let slipped = false;
  return (n) => {
    const o = n.odd;
    if (o?.state !== 'joue') return null;
    if (o.k === slip && !slipped) {
      slipped = o.tries > 0;
      if (!slipped) return o.list[o.order[3]];
    }
    return o.list[o.order[o.k]];
  };
};

test('les réverbères montrent l’ordre, et se rallument si on le retient', () => {
  for (const sea of reverberes.seas) for (const shape of SHAPES) {
    const n = make('reverberes', { sea, bounds: boundsFor(shape) });
    const events = play(n, 40, player());
    assert.deepEqual([count(events, 'montre'), count(events, 'lampe'), count(events, 'bonsoir'), count(events, 'fausse')], [4, 4, 1, 0], `${sea} ${shape}`);
    assert.equal(events.find((e) => e.type === 'bonsoir').first, true);
    assert.equal(n.flash, 1);
    const { list } = n.odd;
    for (const l of list) {
      assert.ok(Math.abs(l.x) < n.hw - 6 && Math.abs(l.y) < n.hh - 10, 'on le voit en entier');
      assert.ok(Math.hypot(l.x, l.y) > ISLAND_R + 4 && dist(l, PORT) > 8);
      for (const k of list) assert.ok(k === l || dist(k, l) > n.beam.R * 2 + 3, 'la lumière n’en touche qu’un à la fois');
    }
    const s = n.spawnShip('barque', { x: list[0].x, y: list[0].y - 7, h: 0, with: { entered: true } });
    play(n, 0.5);
    assert.ok(s.guide > 0, 'ils guident jusqu’à la fin de la nuit');
  }
});

test('une erreur, et l’ordre repasse ; à la troisième, ils replongent', () => {
  const n = make('reverberes');
  const events = play(n, 50, player(1));
  assert.deepEqual([count(events, 'fausse'), count(events, 'montre'), count(events, 'bonsoir')], [1, 8, 1]);
  assert.equal(events.find((e) => e.type === 'bonsoir').first, false);

  const bad = make('reverberes');
  const all = play(bad, 60, (k) => (k.odd?.state === 'joue' ? k.odd.list[k.odd.order[3]] : null));
  assert.deepEqual([count(all, 'fausse'), count(all, 'replonge'), bad.odd], [TRIES, 1, null]);

  const lazy = make('reverberes');
  assert.deepEqual([count(play(lazy, 60), 'replonge'), lazy.odd], [1, null]);
});

test('passer sur un réverbère ne compte pas, et rester sur celui d’avant non plus', () => {
  const n = make('reverberes');
  play(n, 1);
  // La lumière est déjà sur le dernier quand le jeu commence : il attend qu'elle s'en aille.
  const last = () => n.odd.list[n.odd.order[3]];
  const events = play(n, 9, () => last());
  assert.equal(n.odd.state, 'joue');
  assert.equal(count(events, 'fausse'), 0);
  let time = 0;
  const cross = play(n, 1, () => ((time += STEP) < 0.15 ? last() : { x: 0, y: -n.hh }));
  assert.equal(count(cross, 'fausse'), 0);
});

test('leurs exploits : tout le troupeau, la boule à fond, l’ordre du premier coup', () => {
  const won = (type, more = {}) => new Tracker(make('moutons')).see({ type, x: 0, y: 0, points: 1, ...more });
  assert.deepEqual([won('troupeau'), won('fievre'), won('bonsoir', { first: true })], [['bergerie'], ['fievre'], ['allumeur']]);
  assert.deepEqual(won('bonsoir', { first: false }), []);
});

test('les trois imprévus passent par toutes les mers', () => {
  for (const it of [moutons, boule, reverberes]) assert.equal(it.seas.length, 9);
});
