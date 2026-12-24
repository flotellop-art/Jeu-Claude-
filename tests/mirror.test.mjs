import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, MAX_LIVES, boundsFor } from '../js/sim.js';
import { ISLAND_R, PORT, dist } from '../js/space.js';
import { SEAS, SEA_IDS, TALE_SEAS, hazards, isOpen } from '../js/seas.js';
import { nightPlan } from '../js/nights.js';
import { specialsOf } from '../js/specials.js';
import { modsFrom, offer, UPGRADES, WONDERS } from '../js/upgrades.js';
import { CRACK_R, OPEN, TWIN, WARN, crack, flip, gaps, twinOn } from '../js/mirror.js';
import { complete } from '../js/save.js';

const OFF = { x: 0, y: 0, held: false };
const make = (over = {}) => new Night({ seed: 1, night: 1, sea: 'miroir', mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const at = (x, y) => ({ x, y, held: true });

// Une mer vide : ni récifs, ni arrivées, ni monstres, ni fêlures.
function bare(over = {}) {
  const n = make(over);
  Object.assign(n, { reefs: [], queue: [{ at: 1e9, type: 'gondole' }], foeQueue: [], nextCrack: 1e9 });
  n.plan = { ...n.plan, cap: 0, cracks: 0, sky: { ...n.plan.sky, foes: 0 } };
  return n;
}
function run(n, seconds, input = OFF, each) {
  const events = [];
  if (input.held) Object.assign(n.beam, { a: Math.atan2(input.y, input.x), r: Math.hypot(input.x, input.y) });
  for (let t = 0; t < seconds; t += STEP) {
    n.step(STEP, typeof input === 'function' ? input(n) : input);
    events.push(...n.takeEvents());
    each?.(n);
  }
  return events;
}
const ship = (n, x, y, h, more = {}) => Object.assign(n.spawnShip('gondole', { x, y, h }), { entered: true, ...more });
const line = (n, x0, y, x1) => {
  const pts = [];
  for (let x = x0; x <= x1; x += 2.2) pts.push({ x, y });
  const c = { id: n.nextId++, pts, age: 0, born: n.time, heal: 0, lit: false, open: false, gold: 0 };
  n.cracks.push(c);
  return c;
};

test('la Mer miroir s’ouvre après les sables, et vient après l’histoire', () => {
  const { seas } = complete({});
  assert.ok(!isOpen('miroir', { ...seas, ciel: { won: 1 } }));
  assert.ok(isOpen('miroir', { ...seas, sable: { won: 1 } }));
  assert.ok(!TALE_SEAS.includes('miroir'));
  assert.equal(complete({}).seas.miroir.won, 0);
});

test('le reflet, les fêlures et les jumeaux n’existent que là', () => {
  for (const sea of SEA_IDS) for (const night of [4, 9]) {
    const plan = nightPlan(3, night, sea);
    const here = sea === 'miroir';
    assert.equal(plan.glass, here, sea);
    assert.equal(plan.cracks > 0, here, sea);
    assert.equal(plan.pairs > 0, here, sea);
    assert.deepEqual([hazards(plan, plan).includes('reflet'), hazards(plan, plan).includes('felure')], [here, here], sea);
  }
  assert.ok(!specialsOf('miroir').includes('baleines'));
});

test('la lumière a un reflet, de l’autre côté de l’axe du port', () => {
  const n = bare();
  run(n, 0.5, at(-20, -30));
  const [t] = n.twins;
  assert.deepEqual([t.x, t.y], [-n.beam.x, n.beam.y]);
  assert.ok(Math.abs(t.R / n.beam.R - TWIN) < 1e-6);
  assert.ok(twinOn(n, { x: 20, y: -30 }));
  assert.ok(!twinOn(n, { x: -20, y: -30 }));
  run(n, 0.1);
  assert.ok(!twinOn(n, { x: 20, y: -30 }), 'lampe éteinte, plus de reflet');
  assert.equal(new Night({ seed: 1, night: 1, sea: 'cap', mods: modsFrom([]), lives: 4, bounds: boundsFor(0.56) }).twins.length, 0);
});

test('un navire suit le reflet comme la vraie lumière', () => {
  const n = bare();
  const s = ship(n, 26, -40, 0);
  run(n, 4, at(-26, -34));
  assert.ok(s.lit);
  assert.ok(dist(s, { x: 26, y: -34 }) < 8, 'il tourne dans la lumière au lieu de filer tout droit');
});

test('deux jumeaux menés d’un seul geste rentrent ensemble et rapportent', () => {
  const n = bare();
  const one = ship(n, -24, -20, Math.PI / 2);
  one.twin = one.id;
  const two = ship(n, 24, -20, Math.PI / 2, { twin: one.id });
  const events = run(n, 14, () => {
    const w = one.y < 14 ? { x: -21, y: 14 } : PORT;
    const a = Math.atan2(w.y - one.y, w.x - one.x);
    return at(one.x + Math.cos(a) * 5, one.y + Math.sin(a) * 5);
  });
  assert.deepEqual([one.state, two.state].filter((s) => s === 'sail'), []);
  assert.equal(events.filter((e) => e.type === 'jumeaux').length, 1);
  assert.equal(n.lost, 0);
});

test('les nuits envoient des paires, face à face', () => {
  let pairs = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const n = make({ seed });
    const born = new Map();
    run(n, 40, OFF, () => n.ships.forEach((s) => born.has(s.id) || born.set(s.id, { twin: s.twin, x: s.x, y: s.y, age: s.age })));
    for (const [id, s] of born) {
      if (!s.twin || s.twin === id) continue;
      const first = born.get(s.twin);
      pairs++;
      assert.ok(Math.abs(first.x + s.x) < 1 && Math.abs(first.y - s.y) < 1, `mer ${seed}`);
    }
  }
  assert.ok(pairs >= 6, `${pairs} paires`);
});

test('une fêlure prévient, s’ouvre, coule un navire, puis se referme', () => {
  const n = bare();
  const c = line(n, -30, -40, -8);
  run(n, WARN - 0.5);
  assert.equal(c.open, false);
  assert.equal(gaps(n).length, 0);
  assert.ok(run(n, 1).some((e) => e.type === 'fend'));
  const s = ship(n, -20, -44, Math.PI / 2, { hull: 0 });
  const events = run(n, 2);
  assert.equal(events.find((e) => e.type === 'perdu')?.cause, 'fente');
  assert.notEqual(s.state, 'sail');
  run(n, OPEN);
  assert.equal(n.cracks.length, 0);
});

test('la lumière recolle une fêlure, son reflet aussi', () => {
  for (const x of [-20, 20]) {
    const n = bare();
    line(n, -30, -40, -8);
    const events = run(n, 1.6, at(x, -40));
    assert.equal(events.filter((e) => e.type === 'recolle').length, 1, `lumière en ${x}`);
    assert.equal(gaps(n, true).length, 0);
    run(n, 2);
    assert.equal(n.cracks.length, 0);
  }
});

test('les fêlures laissent l’île et le port tranquilles', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const n = make({ seed, night: 4 });
    for (let k = 0; k < 40; k++) crack(n, n.edgePoint(-10), n.rand.range(-3, 3), 60);
    assert.ok(n.cracks.length > 10);
    for (const { pts } of n.cracks) for (const p of pts) assert.ok(Math.hypot(p.x, p.y) > ISLAND_R + 5 && dist(p, PORT) > 12);
  }
  assert.ok(CRACK_R < 2);
});

test('tain, laque et kintsugi', () => {
  const wide = bare({ mods: modsFrom(['tain']) });
  run(wide, 0.4, at(-20, -30));
  assert.ok(wide.twins[0].R > wide.beam.R * 0.98);
  const slow = bare({ mods: modsFrom(['laque']) });
  const c = line(slow, -30, -40, -8);
  run(slow, WARN + 1);
  assert.equal(c.open, false, 'la fêlure attend plus longtemps');
  const gold = bare({ mods: modsFrom(['tain', 'laque', 'kintsugi']) });
  line(gold, -30, -40, -8);
  run(gold, 1.2, at(-20, -40));
  assert.ok(gold.cracks[0].gold > 10);
  const s = ship(gold, -20, -50, Math.PI / 2);
  const events = run(gold, 4);
  assert.ok(events.some((e) => e.type === 'filon' && e.id === s.id));
  assert.ok(s.guide > 0);
});

test('les améliorations du miroir ne se proposent que là', () => {
  const got = (sea) => new Set(Array.from({ length: 300 }, (_, seed) => offer(seed, 4, ['tain', 'laque'].slice(0, seed % 3), 4, 4, sea)).flat().map((p) => p.id));
  const mine = UPGRADES.concat(WONDERS).filter((u) => u.seas?.includes('miroir')).map((u) => u.id);
  assert.deepEqual(mine.sort(), ['kintsugi', 'laque', 'tain']);
  for (const id of mine) {
    assert.ok(got('miroir').has(id), id);
    assert.ok(!got('cap').has(id), id);
  }
});

test('le double imite un navire, et part quand on l’escorte', () => {
  const n = bare();
  const s = ship(n, -30, -40, Math.PI / 2);
  const f = n.spawnFoe('double');
  run(n, 1);
  assert.deepEqual([f.x, f.y], [-s.x, s.y]);
  assert.equal(s.copy, f.id);
  const events = run(n, 4, (m) => at(s.x, s.y + 4));
  assert.ok(events.some((e) => e.type === 'brule' && e.kind === 'double'));
  assert.equal(s.copy, 0);
});

test('un navire qui rejoint son double vole en éclats ; seul, le double s’efface', () => {
  const n = bare();
  const s = ship(n, -20, -60, 0, { hull: 0 });
  n.spawnFoe('double');
  const events = run(n, 6);
  assert.equal(events.find((e) => e.type === 'perdu')?.cause, 'double');
  assert.ok(events.some((e) => e.type === 'eclats'));
  const m = bare();
  const t = ship(m, -30, -40, Math.PI);
  m.spawnFoe('double');
  t.state = 'docked';
  assert.ok(run(m, 0.2).some((e) => e.type === 'evapore'));
  assert.equal(m.foes.length, 0);
});

test('un double sans navire à imiter attend son heure', () => {
  const n = bare();
  assert.equal(n.spawnFoe('double'), null);
  assert.equal(n.foeQueue.filter((f) => f.type === 'double').length, 1);
});

test('le gerris saute hors de la lumière et brûle dans son reflet', () => {
  const n = bare();
  const f = Object.assign(n.spawnFoe('gerris'), { x: -25, y: -40, t: 9 });
  const { hp } = f;
  const events = run(n, 1.5, at(-25, -40));
  assert.ok(events.some((e) => e.type === 'bondit'));
  assert.equal(f.hp, hp, 'la vraie lumière ne le brûle pas');
  const burnt = run(n, 6, () => at(-f.x, f.y));
  assert.ok(burnt.some((e) => e.type === 'brule' && e.kind === 'gerris'));
});

test('au troisième coup du requin-marteau, le verre se fend', () => {
  const n = bare();
  ship(n, -30, -60, Math.PI / 2, { speed: 2 });
  Object.assign(n.spawnFoe('marteau'), { x: -30, y: -40, t: 0 });
  const events = run(n, 9);
  const knocks = events.filter((e) => e.type === 'toc').map((e) => e.hits);
  assert.deepEqual(knocks.slice(0, 3), [1, 2, 3]);
  assert.ok(events.some((e) => e.type === 'fele'));
  const m = bare();
  ship(m, -30, -60, Math.PI / 2, { speed: 2 });
  const f = Object.assign(m.spawnFoe('marteau'), { x: -30, y: -40, t: 0 });
  const calm = run(m, 9, () => at(f.x, f.y));
  assert.ok(calm.some((e) => e.type === 'brule'));
  assert.ok(!calm.some((e) => e.type === 'fele'));
  // Tant qu'il nage sous le verre, la lumière ne lui fait rien.
  const deep = bare();
  const g = Object.assign(deep.spawnFoe('marteau'), { x: -30, y: -40, t: 99 });
  run(deep, 3, () => at(g.x, g.y));
  assert.equal(g.hp, 1.5);
});

function swan(over = {}) {
  const n = bare({ night: 7, ...over });
  if (!n.boss) n.spawnFoe('narcisse');
  Object.assign(n.boss, { x: 30, y: -40, t: 99, state: 'glisse', h: Math.PI / 2 });
  return n;
}

test('Narcisse ne perd de plumes que si la lumière touche aussi son image', () => {
  const n = swan();
  const m = n.boss;
  Object.assign(m, { state: 'mire', t: 5, lost: 0 });
  const events = run(n, 4.5, () => at(m.x, m.y));
  const lost = events.filter((e) => e.type === 'plume').length;
  assert.equal(lost, 3, 'trois plumes, puis il s’arrache à son reflet');
  assert.ok(events.some((e) => e.type === 'sursaut'));
  assert.equal(m.hp, m.maxHp - lost);
  const far = swan();
  const alone = run(far, 3, () => at(far.boss.x, far.boss.y));
  assert.ok(!alone.some((e) => e.type === 'plume'), 'quand il nage, son image est ailleurs');
});

test('ses ailes chassent les navires, sauf si on l’éblouit', () => {
  const blow = (input) => {
    const n = swan();
    const m = n.boss;
    const s = ship(n, 30, -58, Math.PI / 2, { speed: 1, v: 1 });
    Object.assign(m, { state: 'battement', t: 1.5, dazzle: 0 });
    const events = run(n, 1.8, input ? () => at(m.x, m.y) : OFF);
    return { n, s, events, m };
  };
  const wild = blow(null);
  assert.ok(wild.events.some((e) => e.type === 'bat'));
  assert.ok(Math.sin(wild.s.h) < -0.5, 'le navire est repoussé');
  assert.ok(wild.n.cracks.length > 0);
  const tame = blow(true);
  assert.ok(tame.events.some((e) => e.type === 'recule'));
  assert.ok(!tame.events.some((e) => e.type === 'bat'));
  assert.equal(tame.m.state, 'glisse');
});

test('Narcisse vaincu s’envole, et la mer se réveille', () => {
  const n = swan();
  n.boss.hp = 1;
  n.queue = [];
  Object.assign(n.boss, { state: 'mire', t: 5, lost: 0 });
  const events = run(n, 12, () => (n.boss.state === 'dead' ? OFF : at(n.boss.x, n.boss.y)));
  assert.ok(events.some((e) => e.type === 'victoire'));
  assert.equal(n.over, 'aube');
});

test('les autres mers n’ont pas changé d’un cheveu', () => {
  const n = new Night({ seed: 5, night: 4, sea: 'cap', mods: modsFrom([]), lives: 4, bounds: boundsFor(0.56) });
  run(n, 20, at(-20, -20));
  assert.deepEqual([n.twins, n.cracks, n.lamps.length], [[], [], 1]);
  assert.ok(n.ships.every((s) => !s.twin && !s.copy));
  assert.ok(SEAS.miroir.glass);
  assert.deepEqual(flip({ x: 3, y: 4 }), { x: -3, y: 4 });
});
