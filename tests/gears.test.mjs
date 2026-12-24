import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, MAX_LIVES, boundsFor } from '../js/sim.js';
import { PORT, dist } from '../js/space.js';
import { SEA_IDS, TALE_SEAS, WEATHER, hazards, isOpen } from '../js/seas.js';
import { nightPlan } from '../js/nights.js';
import { specialsOf } from '../js/specials.js';
import { modsFrom, offer, UPGRADES, WONDERS } from '../js/upgrades.js';
import { HOLD, RIMS, SPRING, TIRED, addGear, gearLeft, vigour } from '../js/gears.js';
import { HUB, STRAIN, tipOf } from '../js/bosses.js';
import { complete } from '../js/save.js';

const OFF = { x: 0, y: 0, held: false };
const make = (over = {}) => new Night({ seed: 1, night: 1, sea: 'meca', mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const at = (x, y) => ({ x, y, held: true });

// Une mer vide : ni pignons, ni arrivées, ni monstres.
function bare(over = {}) {
  const n = make(over);
  Object.assign(n, { reefs: [], queue: [{ at: 1e9, type: 'ferblanc' }], foeQueue: [] });
  n.plan = { ...n.plan, cap: 0 };
  return n;
}
function run(n, seconds, input = OFF, each) {
  const events = [];
  const first = typeof input === 'function' ? input(n) : input;
  if (first.held) Object.assign(n.beam, { a: Math.atan2(first.y, first.x), r: Math.hypot(first.x, first.y) });
  for (let t = 0; t < seconds; t += STEP) {
    n.step(STEP, typeof input === 'function' ? input(n) : input);
    events.push(...n.takeEvents());
    each?.(n);
  }
  return events;
}
const ship = (n, x, y, h, more = {}) => Object.assign(n.spawnShip('ferblanc', { x, y, h }), { entered: true, ...more });
const types = (events) => events.map((e) => e.type);

test('la Mer mécanique s’ouvre après le miroir, et vient après l’histoire', () => {
  const { seas } = complete({});
  assert.ok(!isOpen('meca', { ...seas, sable: { won: 1 } }));
  assert.ok(isOpen('meca', { ...seas, miroir: { won: 1 } }));
  assert.ok(!TALE_SEAS.includes('meca'));
  assert.equal(seas.meca.won, 0);
});

test('les roues et les ressorts n’existent que là', () => {
  for (const sea of SEA_IDS) for (const night of [4, 9]) {
    const plan = nightPlan(3, night, sea);
    const here = sea === 'meca';
    assert.equal(plan.gears, here, sea);
    assert.equal(hazards(plan, plan).includes('rouage'), here, sea);
    assert.equal(hazards(plan, plan).includes('tension'), here, sea);
    const n = new Night({ seed: 3, night, sea, mods: modsFrom([]), lives: 4, bounds: boundsFor(0.56) });
    assert.equal(n.wheels.length > 0, here, sea);
    const [type] = Object.keys(plan.types);
    assert.equal(n.spawnShip(type).spring, here ? 1 : null, sea);
  }
  assert.ok(specialsOf('meca').includes('manege') && !specialsOf('meca').includes('baleines'));
  assert.ok(!specialsOf('miroir').includes('manege'));
});

test('chaque pignon tient entre les bords de sa roue, et tourne avec elle', () => {
  for (const ratio of [0.56, 1, 1.75]) for (const night of [1, 5, 7, 12]) {
    const n = make({ seed: night * 3 + 1, night, bounds: boundsFor(ratio) });
    assert.ok(n.reefs.length >= n.plan.reefs - 1, `${n.reefs.length} pignons`);
    const seen = n.reefs.filter((o) => Math.abs(o.x) < n.hw && Math.abs(o.y) < n.hh).length;
    assert.ok(seen >= 2, `${seen} pignons à l’écran`);
    n.queue = [{ at: 1e9, type: 'ferblanc' }];
    n.foeQueue = [];
    const angle = (o) => Math.atan2(o.y, o.x);
    const before = n.reefs.map(angle);
    run(n, 1);
    n.reefs.forEach((o, i) => {
      const q = n.wheels[o.wheel];
      const d = Math.hypot(o.x, o.y);
      assert.ok(d - o.r > q.r0 && d + o.r < q.r1, 'entre les bords');
      assert.ok(Math.sin(angle(o) - before[i]) * q.way * (n.plan.sky.crans ? 0 : 1) >= 0, 'dans le sens de sa roue');
    });
  }
  // Deux roues voisines tournent toujours en sens contraire.
  const n = make();
  n.wheels.slice(1).forEach((q, i) => assert.equal(q.way, -n.wheels[i].way));
  assert.equal(n.wheels[0].r0, RIMS[0]);
});

test('le port reste libre : aucun pignon n’entre dans le premier cercle', () => {
  const n = make({ seed: 5, night: 6 });
  Object.assign(n, { queue: [{ at: 1e9, type: 'ferblanc' }], foeQueue: [] });
  run(n, 40, OFF, () => assert.ok(n.reefs.every((o) => dist(o, PORT) > o.r + 5)));
});

test('la lumière sur un pignon arrête toute sa roue, et elle seule', () => {
  const n = bare();
  const a = addGear(n, { x: 0, y: -30 }, 3);
  const b = addGear(n, { x: 20, y: 22 }, 3);
  const c = addGear(n, { x: 0, y: -41 }, 3);
  assert.deepEqual([a.wheel, b.wheel, c.wheel], [0, 0, 1]);
  const events = run(n, 2, (m) => at(a.x, a.y - 6 * 0));
  assert.ok(types(events).includes('cran'));
  assert.ok(n.wheels[0].run < 0.01 && n.wheels[2].run === 1);
  const still = { x: b.x, y: b.y };
  run(n, HOLD - 0.3, at(30, 60));
  assert.ok(dist(b, still) < 0.05, 'arrêtée encore un moment');
  assert.ok(types(run(n, 2, at(30, 60))).includes('repart'));
  assert.ok(dist(b, still) > 0.5, 'puis elle repart');
});

test('un ressort se détend, la lumière le remonte', () => {
  const n = bare();
  const s = ship(n, 30, -60, Math.PI);
  s.speed = 0.01; // il reste là
  assert.equal(vigour({ spring: TIRED }), 1);
  assert.ok(vigour({ spring: 0 }) < 0.15);
  const events = run(n, SPRING + 0.5, at(-30, 60), () => Object.assign(s, { x: 30, y: -60 }));
  assert.equal(s.spring, 0);
  assert.deepEqual(types(events).filter((t) => ['ralentit', 'cale'].includes(t)), ['ralentit', 'cale']);
  assert.ok(types(run(n, 1.2, () => at(s.x, s.y), () => Object.assign(s, { x: 30, y: -60 }))).includes('retend'));
  assert.ok(s.spring > 0.95);
});

test('un navire à bout de ressort n’avance presque plus', () => {
  const n = bare();
  const [a, b] = [ship(n, -30, -60, 0, { spring: 1 }), ship(n, -30, 60, 0, { spring: 0 })];
  run(n, 3, OFF);
  assert.ok(a.x - -30 > 3 * (b.x - -30), `${a.x} ${b.x}`);
});

test('l’éclat du phare remonte toute la flotte', () => {
  const n = bare();
  const list = [ship(n, 30, -60, 0, { spring: 0 }), ship(n, -30, 60, 0, { spring: 0.1 })];
  n.step(STEP, { ...OFF, flash: true });
  run(n, 2);
  assert.ok(list.every((s) => s.spring > 0.9));
});

test('un pignon qui vient sur un navire arrêté se voit arriver', () => {
  const n = bare();
  const q = n.wheels[1];
  const s = ship(n, 0, -41, 0, { spring: 0 });
  s.v = 0;
  const angle = -Math.PI / 2 - (q.way * 7) / 41;
  addGear(n, { x: Math.cos(angle) * 41, y: Math.sin(angle) * 41 }, 3);
  const left = gearLeft(n, s);
  assert.ok(left > 0.5 && left < 2.6, `${left}`);
  // De l'autre côté, il s'éloigne.
  n.reefs = [];
  const far = -Math.PI / 2 + (q.way * 7) / 41;
  addGear(n, { x: Math.cos(far) * 41, y: Math.sin(far) * 41 }, 3);
  assert.equal(gearLeft(n, s), 99);
});

test('un pignon coule un navire, et le dit', () => {
  const n = bare();
  const s = ship(n, 0, -41, 0, { spring: 0 });
  addGear(n, { x: 1, y: -41 }, 3);
  const lost = run(n, 0.5).find((e) => e.type === 'perdu');
  assert.equal(lost?.cause, 'pignon');
  assert.equal(lost.id, s.id);
});

test('hors de l’écran, un pignon ne coule personne', () => {
  const n = bare();
  const s = ship(n, 45.5, 0, Math.PI, { spring: 0 });
  addGear(n, { x: 53, y: 0 }, 3);
  Object.assign(n.reefs[0], { x: n.hw + 4, y: 0 });
  run(n, 0.1);
  assert.equal(s.state, 'sail');
});

test('les ciels de cette mer changent les roues et les ressorts', () => {
  const turned = (weather, secs = 6) => {
    const n = bare();
    n.plan.sky = WEATHER[weather];
    const a = n.wheels[0].a;
    const marks = [];
    run(n, secs, OFF, () => marks.push(n.wheels[0].a));
    return { n, gone: Math.abs(n.wheels[0].a - a), still: marks.filter((v, i) => i && v === marks[i - 1]).length / marks.length };
  };
  const calm = turned('calme');
  assert.ok(turned('emballe').gone > calm.gone * 1.4);
  assert.ok(turned('rouille').gone < calm.gone * 0.8);
  const jerky = turned('tictac');
  assert.ok(jerky.still > 0.5 && Math.abs(jerky.gone / calm.gone - 1) < 0.12, 'la même route, par à-coups');
  const n = bare();
  n.plan.sky = WEATHER.heure;
  const way = n.wheels[0].way;
  assert.ok(types(run(n, 12)).includes('rebours'));
  assert.equal(n.wheels[0].way, -way);
});

test('la souris vide le ressort, puis coule le navire ; la lumière la brûle', () => {
  const hunt = (input) => {
    const n = bare();
    const s = ship(n, 0, -50, 0);
    s.speed = 0.01;
    n.spawnFoe('souris', { x: 6, y: -47, rest: 0, rise: 1 });
    const events = run(n, 7, input, () => s.state === 'sail' && Object.assign(s, { x: 0, y: -50 }));
    return { n, s, events };
  };
  const dark = hunt(OFF);
  assert.ok(types(dark.events).includes('grignote'));
  assert.equal(dark.events.find((e) => e.type === 'perdu')?.cause, 'souris');
  const lit = hunt(at(0, -50));
  assert.equal(lit.n.foes.length, 0);
  assert.equal(lit.n.lost, 0);
});

test('une souris court moins vite quand sa roue est arrêtée', () => {
  const pace = (hold) => {
    const n = bare();
    const f = n.spawnFoe('souris', { rest: 99, rise: 1 });
    const from = { x: f.x, y: f.y };
    const wheel = n.wheels.find((q) => q.r1 === f.rim);
    run(n, 0.8, OFF, () => hold && (wheel.hold = 2));
    return dist(f, from);
  };
  assert.ok(pace(true) < pace(false) * 0.8);
});

test('l’aimant attire les navires, et les repousse quand on l’éclaire', () => {
  const pull = (input) => {
    const n = bare();
    const f = n.spawnFoe('aimant', { x: 0, y: -50 });
    const s = ship(n, 12, -50, Math.PI / 2, { spring: 0 });
    s.speed = 0.01;
    run(n, 1.2, input);
    return dist(s, f);
  };
  assert.ok(pull(OFF) < 11);
  assert.ok(pull(at(-6, -50)) > 12);
});

test('le coucou bondit porte ouverte ; la lumière tient sa porte fermée', () => {
  const visit = (input) => {
    const n = bare();
    const f = n.spawnFoe('coucou', { x: 0, y: -50, wheel: 2, t: 0.4 });
    const s = ship(n, 14, -50, 0, { hull: 1 });
    s.speed = 0.01;
    const events = run(n, 3, input, () => s.state === 'sail' && Object.assign(s, { x: 14, y: -50 }));
    return { f, s, events: types(events) };
  };
  const dark = visit(OFF);
  assert.ok(dark.events.includes('ouvre') && dark.events.includes('coucou') && dark.events.includes('choc'));
  const lit = visit(at(-4, -50));
  assert.ok(!lit.events.includes('ouvre'));
});

const duel = () => {
  const n = make({ night: 7 });
  Object.assign(n, { reefs: [], queue: [{ at: 1e9, type: 'ferblanc' }], foeQueue: [] });
  const m = n.spawnFoe('minuit');
  return { n, m };
};

test('les roues que croiserait l’horloge restent nues', () => {
  for (const ratio of [0.56, 1.75]) {
    const n = make({ night: 7, bounds: boundsFor(ratio) });
    n.queue = [{ at: 1e9, type: 'ferblanc' }];
    n.foeQueue = [];
    const m = n.spawnFoe('minuit');
    run(n, 60, OFF, () => assert.ok(n.reefs.every((o) => dist(o, m) > o.r + m.r)));
  }
});

test('tenir la pointe d’une aiguille fait lâcher le ressort de Minuit', () => {
  const { n, m } = duel();
  run(n, 2);
  assert.ok(m.hands.every((k) => k.reach === k.long));
  // La lumière ailleurs qu'à la pointe ne l'arrête pas.
  const [big] = m.hands;
  const mid = run(n, STRAIN + 1, () => at(Math.cos(big.a) * 14, Math.sin(big.a) * 14));
  assert.ok(!types(mid).includes('retient') && m.state === 'marche');
  const held = run(n, STRAIN + 0.4, () => at(tipOf(big).x, tipOf(big).y));
  assert.ok(types(held).includes('retient') && types(held).includes('craque'));
  assert.equal(m.state, 'ouvert');
  const { hp, way } = m;
  assert.ok(types(run(n, 1.8, at(m.x, m.y))).includes('blesse'));
  assert.equal(m.hp, hp - 3);
  run(n, 5);
  assert.equal(m.state, 'marche');
  assert.equal(m.way, -way, 'elle repart dans l’autre sens');
});

test('une aiguille pousse les navires, puis brise leur coque', () => {
  const { n, m } = duel();
  run(n, 2);
  const [big, small] = m.hands;
  small.long = small.reach = 0;
  const d = HUB + 6;
  const a = big.a + 0.1;
  const s = ship(n, Math.cos(a) * d, Math.sin(a) * d, a, { spring: 0 });
  s.speed = 0.01;
  const events = run(n, 6);
  assert.ok(types(events).includes('balaie'));
  assert.equal(events.find((e) => e.type === 'perdu')?.cause, 'aiguille');
});

test('les douze coups détendent les ressorts, sauf en pleine lumière', () => {
  const { n, m } = duel();
  m.hands = [];
  m.chime = 0.1;
  const [a, b] = [ship(n, 20, 0, 0), ship(n, -25, 0, Math.PI)];
  a.speed = b.speed = 0.01;
  run(n, 3.5, at(-25, 0));
  assert.ok(a.spring < 0.3, `${a.spring}`);
  assert.ok(b.spring > 0.9);
});

test('la graisse, les cliquets, et le mouvement perpétuel', () => {
  const mine = UPGRADES.filter((u) => u.seas?.includes('meca')).map((u) => u.id);
  assert.deepEqual(mine, ['graisse', 'cliquet']);
  assert.ok(WONDERS.find((w) => w.id === 'perpetuel').needs.every((id) => mine.includes(id)));
  for (let seed = 1; seed < 40; seed++) assert.ok(offer(seed, 4, [], 4, 4, 'cap').every((u) => !mine.includes(u.id)));
  const tired = (owned) => {
    const n = bare({ mods: modsFrom(owned) });
    const s = ship(n, 30, -60, 0);
    s.speed = 0.01;
    run(n, 1.2, at(30, -60));
    run(n, 12, at(-30, 60));
    return s.spring;
  };
  assert.ok(tired(['graisse']) > tired([]) + 0.15);
  assert.equal(tired(['graisse', 'cliquet', 'perpetuel']), 1);
});

test('le grand manège : un cheval éclairé part au galop et mène les navires', () => {
  const n = make({ night: 5, seed: 2, twist: { weather: 'manege' } });
  assert.equal(n.plan.special, 'manege');
  assert.equal(n.horses.length, 6);
  Object.assign(n, { reefs: [], queue: [{ at: 1e9, type: 'ferblanc' }], foeQueue: [] });
  const [h] = n.horses;
  assert.ok(types(run(n, 1, () => at(h.x, h.y))).includes('hennit'));
  const s = ship(n, h.x + 3, h.y, 0, { spring: 0 });
  const events = run(n, 1);
  assert.ok(types(events).includes('enfourche'));
  assert.ok(s.spring > 0.9 && s.guide > 2);
  for (const o of n.horses) o.t = 9;
  const feast = run(n, 0.1).find((e) => e.type === 'manege');
  assert.ok(feast.points >= 800);
  run(n, 12);
  assert.ok(n.horses.every((o) => o.t > 0), 'ils ne s’endorment plus');
});
