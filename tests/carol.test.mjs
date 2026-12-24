import test from 'node:test';
import assert from 'node:assert/strict';
import { Ground } from '../js/ground.js';
import { Folk } from '../js/folk.js';
import { CALLS, Carol } from '../js/carol.js';
import { ROLES, measure, playCarol, under, verse } from '../js/carolaudio.js';
import { KEEPERS } from '../js/keepers.js';
import { buildDecor } from '../js/decor.js';
import { SEA_IDS } from '../js/seas.js';
import { TREE } from '../js/noel.js';

const ALL = Object.keys(KEEPERS);
const tree = { x: TREE[0], z: TREE[2] };
const grounds = {};
function evening(sea, seed, you = 'rosalie') {
  const ground = (grounds[sea] ??= new Ground(sea, 6, buildDecor('noel', 2027)));
  const folk = new Folk({ sea, ground, ids: ALL.filter((id) => id !== you), you, cat: true, seed });
  return { folk, carol: new Carol(folk, tree) };
}
// On va vers le plus proche de ceux qui manquent, on l'écoute, puis au suivant, et enfin au sapin.
function play({ folk, carol }, most = 400) {
  const seen = [];
  let [t, think, path] = [0, 0, []];
  for (; t < most && !carol.final; t += 1 / 30) {
    const { hero, talker } = folk;
    if ((think -= 1 / 30) < 0) {
      think = 0.4;
      const goal = carol.missing.sort((a, b) => Math.hypot(a.x - hero.x, a.z - hero.z) - Math.hypot(b.x - hero.x, b.z - hero.z))[0] ?? carol.seats[0];
      path = folk.route(hero, goal);
    }
    while (path.length > 1 && Math.hypot(path[0].x - hero.x, path[0].z - hero.z) < 0.25) path.shift();
    const [to] = path;
    const d = to ? Math.hypot(to.x - hero.x, to.z - hero.z) || 1 : 1;
    folk.step(1 / 30, talker || !to ? { x: 0, z: 0 } : { x: (to.x - hero.x) / d, z: (to.z - hero.z) / d });
    carol.step();
    seen.push(...folk.takeEvents(), ...carol.takeEvents());
  }
  return { seen, t };
}

test('sur chaque île, les cinq gardiens rejoignent le sapin et l’on chante à six', () => {
  for (const sea of SEA_IDS) for (const seed of [1, 2]) {
    const it = evening(sea, seed, ALL[seed]);
    const { seen, t } = play(it);
    const { folk, carol } = it;
    assert.ok(carol.final, `${sea} ${seed} : il manque ${carol.missing.map((o) => o.id)}, au pied : ${carol.here}`);
    assert.ok(t < 240, `${sea} ${seed} : ${t.toFixed(0)} s`);
    assert.deepEqual(seen.filter((e) => e.type === 'voix').map((e) => e.left), [4, 3, 2, 1, 0]);
    assert.equal(seen.filter((e) => e.type === 'tous').length, 1);
    // Chacun répond par son invitation, et personne n'est assis sur les genoux d'un autre.
    for (const o of folk.hiders) assert.ok(seen.some((e) => e.type === 'dit' && e.text === CALLS[o.id]), o.id);
    for (const a of folk.hiders) for (const b of folk.hiders) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.7, `${sea} : ${a.id} et ${b.id}`);
  }
});

test('ils restent là, et le chat vient s’asseoir', () => {
  const it = evening('cap', 5);
  play(it);
  const { folk, carol } = it;
  const before = folk.hiders.map((o) => [o.x, o.z]);
  for (let i = 0; i < 1800; i++) {
    folk.step(1 / 30);
    carol.step();
  }
  assert.deepEqual(folk.hiders.map((o) => [o.x, o.z]), before);
  assert.equal(folk.cat.state, 'assis');
  assert.ok(Math.hypot(folk.cat.x - tree.x, folk.cat.z - tree.z) < 6);
  assert.deepEqual(folk.takeEvents().filter((e) => e.type === 'dit'), [], 'on ne parle plus, on chante');
});

test('la partition : toutes les mesures durent pareil, et chacun a sa partie', () => {
  assert.deepEqual([...ROLES].sort(), [...ALL].sort());
  assert.deepEqual(Object.keys(CALLS).sort(), [...ALL].sort());
  assert.ok(verse() > 30 && verse() < 60, `${verse()} s le couplet`);
  let mute = 0;
  for (let i = 0; i < 24; i++) {
    const bar = measure(i);
    assert.ok(Math.abs(bar.long - measure(0).long) < 1e-6);
    if (!bar.notes.length) mute++;
    for (const { m } of bar.notes) {
      const low = under(m, bar.chord);
      assert.ok(low <= m - 3 && low > m - 13, `${m} et ${low}`);
      assert.ok(bar.chord.some((n) => (n - low) % 12 === 0), 'dans l’accord');
      assert.ok(m > 55 && m < 82, 'dans les cordes');
    }
  }
  assert.ok(mute <= 1, 'l’air ne s’arrête pas');
});

test('plus on est nombreux, plus il y a de notes', () => {
  const count = (singers) => {
    let n = 0;
    const s = new Proxy({ singers }, { get: (o, k) => (k in o ? o[k] : (a) => (n += Array.isArray(a) ? a.length : 1)) });
    for (let i = 0; i < 24; i++) playCarol(s, i, i);
    return n;
  };
  let last = 0;
  for (let i = 0; i <= ALL.length; i++) {
    const n = count(ALL.slice(0, i));
    assert.ok(n > last, `${i} voix`);
    last = n;
  }
});
