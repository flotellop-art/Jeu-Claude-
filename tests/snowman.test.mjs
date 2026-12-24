import test from 'node:test';
import assert from 'node:assert/strict';
import { Ground } from '../js/ground.js';
import { Folk } from '../js/folk.js';
import { KEEPERS } from '../js/keepers.js';
import { NAMES, OPINIONS, SIZES, SMALL, Snowman, snowy } from '../js/snowman.js';

const ALL = Object.keys(KEEPERS);
const grounds = {};
const walkOn = (sea, seed) => new Folk({ sea, ground: (grounds[sea] ??= new Ground(sea, 6)), ids: ALL.filter((id) => id !== 'rosalie'), you: 'rosalie', cat: true, seed });

// Un joueur moyen : il se place derrière la boule et la pousse, au large d'abord, puis vers l'endroit qui scintille.
function player(folk, work) {
  let aim = null;
  let tired = 0;
  let last = { x: 0, z: 0, still: 0 };
  let lost = 0;
  let astray = 0;
  return (dt) => {
    const { hero } = folk;
    const { ball, base } = work;
    if (!ball || work.jump) return { x: 0, z: 0 };
    const ready = ball.r >= work.target && base;
    if ((tired -= dt) < 0) [tired, aim] = ready ? [0.5, folk.route(ball, base)[0] ?? base] : [3, folk.at(folk.rand.pick(work.grass))];
    const goal = aim;
    const to = Math.atan2(goal.z - ball.z, goal.x - ball.x);
    const behind = { x: ball.x - Math.cos(to) * (0.36 + ball.r), z: ball.z - Math.sin(to) * (0.36 + ball.r) };
    const off = Math.hypot(behind.x - hero.x, behind.z - hero.z);
    // Du mauvais côté : on fait le tour.
    let way = off < 0.25 ? to : Math.atan2(behind.z - hero.z, behind.x - hero.x);
    if (off > 1.4) {
      const [step] = folk.route(hero, behind);
      if (step) way = Math.atan2(step.z - hero.z, step.x - hero.x);
    }
    if (off >= 0.25 && Math.hypot(ball.x - hero.x, ball.z - hero.z) < ball.r + 0.6 && Math.cos(way - Math.atan2(ball.z - hero.z, ball.x - hero.x)) > 0.3) way += 1.3;
    // Pas la place de passer derrière : on pousse comme on peut, elle nous sautera par-dessus.
    if (!(folk.far[folk.ground.cell(behind.x, behind.z)] >= 0)) way = Math.atan2(ball.z - hero.z, ball.x - hero.x);
    // Le nez contre un mur, on repart d'un autre côté.
    const still = Math.hypot(hero.x - last.x, hero.z - last.z) < 0.01 ? last.still + dt : 0;
    last = { x: hero.x, z: hero.z, still };
    if (still > 0.3) [lost, astray] = [folk.rand.range(0.3, 1.2), folk.rand.range(0, 6.28)];
    if ((lost -= dt) > 0) way = astray;
    return { x: Math.cos(way), z: Math.sin(way) };
  };
}
function build(sea, seed) {
  const folk = walkOn(sea, seed);
  const work = new Snowman(folk);
  const play = player(folk, work);
  const seen = [];
  let t = 0;
  for (; t < 400 && !work.done; t += 1 / 30) {
    folk.step(1 / 30, play(1 / 30));
    work.step(1 / 30);
    folk.takeEvents();
    seen.push(...work.takeEvents());
  }
  return { folk, work, seen, t };
}

test('sur chaque île enneigée, on finit son bonhomme sans se presser', () => {
  for (const sea of ['cap', 'glace']) for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { work, seen, t } = build(sea, seed);
    assert.ok(work.done, `${sea} ${seed} : pas fini, étage ${work.stage}, boule ${JSON.stringify(work.ball)}`);
    assert.ok(t > 12 && t < 260, `${sea} ${seed} : ${t.toFixed(0)} s`);
    assert.deepEqual(seen.filter((e) => e.type === 'boule-posee').map((e) => e.stage), [1, 2, 3]);
    const { ground, far } = work.folk;
    const k = ground.cell(work.done.x, work.done.z);
    assert.ok(far[k] >= 0, 'il se tient sur l’île');
    assert.ok(NAMES[work.done.name]);
  }
});

test('la boule grossit en roulant, et s’arrête à la bonne taille', () => {
  const { work } = build('glace', 7);
  assert.deepEqual(work.pile.map((p) => p.r), SIZES);
  assert.ok(SIZES.every((r) => r > SMALL));
  assert.ok(work.pile[0].y === 0 && work.pile[1].y < work.pile[2].y);
});

test('personne ne traverse celui qui est debout', () => {
  const folk = walkOn('glace', 3);
  const work = new Snowman(folk);
  const spot = folk.at(work.grass[Math.floor(work.grass.length / 2)]);
  work.old = { x: spot.x, z: spot.z, r: SIZES[0] };
  for (let i = 0; i < 3000; i++) {
    folk.step(1 / 30, { x: spot.x - folk.hero.x, z: spot.z - folk.hero.z });
    work.step(1 / 30);
    assert.ok(Math.hypot(folk.hero.x - spot.x, folk.hero.z - spot.z) > 0.4);
  }
  work.plant({ x: spot.x + 0.5, y: spot.y, z: spot.z, r: SIZES[0] });
  assert.equal(work.base, null, 'et l’on n’en fait pas un autre au même endroit');
});

test('les gardiens ont un avis, une fois chacun', () => {
  assert.deepEqual(Object.keys(OPINIONS).sort(), [...ALL].sort());
  const folk = walkOn('cap', 2);
  folk.done = null;
  folk.snowman = true;
  const [o] = folk.hiders;
  assert.equal(folk.line(o), OPINIONS[o.id]);
  assert.notEqual(folk.line(o), OPINIONS[o.id]);
});

test('au Cap, il faut attendre la neige de Noël', () => {
  assert.ok(snowy('glace', false) && snowy('cap', true));
  assert.ok(!snowy('cap', false) && !snowy('sable', true));
});
