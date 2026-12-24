import test from 'node:test';
import { isNoel } from '../js/noel.js';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, ISLAND_R, boundsFor, MAX_LIVES } from '../js/sim.js';
import { modsFrom, offer, UPGRADES, BASE_MODS } from '../js/upgrades.js';
import { nightPlan, weatherFor } from '../js/nights.js';
import { SEAS, SEA_IDS, FIRST_SEAS, isOpen, WEATHER, LAST_NIGHT } from '../js/seas.js';
import { FEATS, Tracker } from '../js/feats.js';
import { KEEPERS, KEEPER_IDS, unlocked, FLARE_TIME, SLOW } from '../js/keepers.js';
import { complete } from '../js/save.js';
import { makeBot, idle, playNight } from '../tools/bot.mjs';

const make = (over = {}) => new Night({ seed: 1, night: 1, mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
const off = { x: 0, y: 0, held: false, flash: false };
const quiet = (over) => {
  const n = make(over);
  // Un navire attend au large pour que la nuit ne se termine pas.
  n.queue = [{ at: 1e6, type: 'barque' }];
  n.plan.cap = 0;
  n.foeQueue = [];
  n.reefs = [];
  return n;
};
const run = (n, seconds, input = off) => {
  const events = [];
  for (let i = 0; i < seconds / STEP; i++) {
    n.step(STEP, typeof input === 'function' ? input(n) : input);
    events.push(...n.takeEvents());
  }
  return events;
};
const put = (n, type, x, y, h = 0) => Object.assign(n.spawnShip(type), { x, y, h, entered: true });

test('une même graine donne exactement la même nuit', () => {
  const a = playNight(make({ night: 4 }), makeBot(1, 9));
  const b = playNight(make({ night: 4 }), makeBot(1, 9));
  assert.deepEqual([a.score, a.time, a.saved, a.lost], [b.score, b.time, b.saved, b.lost]);
});

test('les récifs laissent libres l’île, le port et les bords', () => {
  for (let seed = 0; seed < 60; seed++) {
    for (const aspect of [0.56, 1, 1.75]) {
      const n = make({ seed, night: 6, bounds: boundsFor(aspect) });
      assert.ok(n.reefs.length >= 8, `trop peu de récifs : ${n.reefs.length}`);
      for (const r of n.reefs) {
        assert.ok(Math.hypot(r.x, r.y) - r.r > ISLAND_R + 8);
        assert.ok(Math.hypot(r.x - PORT.x, r.y - PORT.y) - r.r > 7);
      }
    }
  }
});

test('un navire dans le noir garde son cap et heurte le récif', () => {
  const n = quiet();
  n.addReef(30, -40, 3);
  put(n, 'barque', 0, -40, 0);
  const events = run(n, 8);
  assert.equal(n.lives, MAX_LIVES - 1);
  assert.ok(events.some((e) => e.type === 'perdu' && e.cause === 'recif'));
});

test('un navire éclairé évite le récif et suit la lumière', () => {
  const n = quiet();
  n.addReef(16, -40, 3);
  const s = put(n, 'barque', 0, -40, 0);
  run(n, 7, (k) => ({ x: s.x + 6, y: -40, held: true, flash: false }));
  assert.equal(n.lives, MAX_LIVES);
  assert.ok(s.x > 20, `x = ${s.x}`);
});

test('un navire guidé jusqu’au port rapporte des points et recharge l’éclat', () => {
  const n = quiet({ flash: 0 });
  put(n, 'barque', 0, 34, -Math.PI / 2);
  const events = run(n, 5);
  assert.equal(n.saved, 1);
  assert.equal(n.score, 100);
  assert.ok(Math.abs(n.flash - 0.2) < 1e-9);
  assert.ok(events.some((e) => e.type === 'port'));
});

test('une ombre coule un navire délaissé et brûle dans la lumière', () => {
  const lost = quiet();
  put(lost, 'cargo', -30, -50, 0);
  Object.assign(lost.spawnFoe('ombre'), { x: -34, y: -50 });
  const events = run(lost, 9);
  assert.ok(events.some((e) => e.type === 'perdu' && e.cause === 'ombre'));

  const safe = quiet();
  const foe = Object.assign(safe.spawnFoe('ombre'), { x: 20, y: -40 });
  run(safe, 3, () => ({ x: foe.x, y: foe.y, held: true, flash: false }));
  assert.equal(safe.foes.length, 0);
  assert.equal(safe.kills, 1);
});

test('le kraken retient un navire, la lumière le libère', () => {
  const n = quiet();
  const s = put(n, 'barque', 20, -40, 0);
  const k = n.spawnFoe('kraken');
  Object.assign(k, { x: 24, y: -40, t: 0.1 });
  run(n, 1.2);
  assert.equal(s.held, k.id);
  run(n, 3.4, () => ({ x: k.x, y: k.y, held: true, flash: false }));
  assert.equal(s.held, 0);
  assert.equal(s.state, 'sail');
});

test('le vaisseau fantôme éteint une lanterne s’il atteint le port, pas s’il est dissipé', () => {
  const n = quiet();
  Object.assign(n.spawnFoe('fantome'), { x: 0, y: 40 });
  run(n, 12);
  assert.equal(n.lives, MAX_LIVES - 1);
  const m = quiet();
  const g = Object.assign(m.spawnFoe('fantome'), { x: 10, y: 50 });
  run(m, 4, () => ({ x: g.x, y: g.y, held: true, flash: false }));
  assert.equal(m.lives, MAX_LIVES);
  assert.equal(m.kills, 1);
});

test('la charge du Léviathan sur un récif le blesse', () => {
  const n = quiet({ night: LAST_NIGHT });
  n.addReef(0, -50, 4);
  for (const x of [-30, 30]) for (const y of [-55, 55]) n.addReef(x, y, 3);
  const b = n.spawnFoe('leviathan');
  Object.assign(b, { x: -30, y: -50, h: 0, state: 'aim', t: 1.5 });
  // Récif à ébranler : celui du milieu, éclairé par le joueur.
  const events = run(n, 3.2, () => ({ x: 0, y: -50, held: true, flash: false }));
  assert.ok(events.some((e) => e.type === 'fracas'));
  assert.ok(b.hp <= b.maxHp - 2);
});

test('sans jouer, presque aucun navire n’arrive au port', () => {
  let saved = 0;
  let total = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const n = playNight(make({ seed, lives: 99 }), idle());
    saved += n.saved;
    total += n.saved + n.lost;
  }
  assert.ok(saved / total < 0.2, `${saved}/${total}`);
});

test('chaque nuit se termine, avec ou sans joueur', () => {
  for (let night = 1; night <= 14; night++) {
    for (const bot of [makeBot(0.6, night), idle()]) {
      const n = playNight(make({ seed: night * 3, night, lives: 60 }), bot, 600);
      assert.ok(n.over, `nuit ${night} sans fin`);
    }
  }
});

test('la météo ne se répète pas deux nuits de suite', () => {
  for (let seed = 0; seed < 200; seed++) {
    for (let n = 2; n < 16; n++) assert.notEqual(weatherFor(seed, n + 1), weatherFor(seed, n) === 'calme' ? 'rien' : weatherFor(seed, n));
  }
  for (const sea of SEA_IDS) assert.equal(nightPlan(3, LAST_NIGHT, sea).boss, SEAS[sea].boss);
});

test('les améliorations proposées sont distinctes et respectent leur maximum', () => {
  for (let seed = 0; seed < 200; seed++) {
    const owned = ['coque', 'carte', 'miroir', 'lentille', 'lentille', 'lentille'];
    const picks = offer(seed, 5, owned, 3, MAX_LIVES).map((u) => u.id);
    assert.equal(new Set(picks).size, 3);
    assert.ok(!picks.some((p) => ['coque', 'carte', 'miroir', 'lentille'].includes(p)));
    assert.ok(offer(seed, 5, owned, 1, MAX_LIVES).some((u) => u.heal));
    assert.ok(!offer(seed, 5, owned, MAX_LIVES, MAX_LIVES).some((u) => u.heal));
  }
});

test('un naufrage laisse un canot, et le ramener rend la lanterne', () => {
  const n = quiet();
  n.addReef(30, 34, 3);
  put(n, 'barque', 14, 34, 0);
  const wreck = run(n, 5);
  assert.ok(wreck.some((e) => e.type === 'canot'));
  assert.equal(n.lives, MAX_LIVES - 1);
  const raft = n.ships.find((s) => s.raft);
  const events = [];
  for (let i = 0; i < 140 && !events.some((e) => e.type === 'rescape'); i++) {
    events.push(...run(n, 0.1, () => {
      const a = Math.atan2(PORT.y + 4 - raft.y, PORT.x - raft.x);
      return { x: raft.x + Math.cos(a) * 6, y: raft.y + Math.sin(a) * 6, held: true, flash: false };
    }));
  }
  assert.ok(events.some((e) => e.type === 'rescape'));
  assert.equal(n.lives, MAX_LIVES);
});

test('chaque amélioration change un réglage', () => {
  for (const u of UPGRADES) if (!u.heal) assert.notDeepEqual(modsFrom([u.id]), BASE_MODS, u.id);
});

test('le carnet reconnaît les exploits d’une nuit', () => {
  const n = quiet({ night: 5, lives: 1 });
  const t = new Tracker(n);
  assert.deepEqual(t.see({ type: 'port' }), ['port']);
  n.combo = 15;
  assert.ok(t.see({ type: 'port' }).includes('serie15'));
  assert.deepEqual(t.see({ type: 'victoire', kind: 'leviathan' }), ['leviathan', 'lueur']);
  n.perfect = true;
  assert.deepEqual(t.see({ type: 'fin', result: 'aube' }), ['parfaite', 'sobre']);
  t.see({ type: 'eclat' });
  n.flashTime = 2.3;
  const moth = { type: 'brule', kind: 'phalene' };
  assert.deepEqual([t.see(moth), t.see(moth), t.see(moth)].flat(), ['phalenes']);
  assert.ok(!t.see({ type: 'fin', result: 'aube' }).includes('sobre'));
  assert.equal(new Set(FEATS.map((f) => f.id)).size, FEATS.length);
});

test('un navire détourné avant d’entrer revient vers la mer', () => {
  const n = quiet({ night: 1 });
  const s = n.spawnShip('barque');
  Object.assign(s, { x: n.hw + 5, y: 0, h: 0 });
  run(n, 30, () => ({ x: 0, y: 0, held: false }));
  assert.ok(Math.abs(s.x) < n.hw + 1, `x = ${s.x}`);
});

// --- La Banquise et l'Archipel de feu -------------------------------------------------

const glace = (over) => quiet({ sea: 'glace', ...over });
const feu = (over) => {
  const n = quiet({ sea: 'feu', ...over });
  n.pools = [];
  n.nextBomb = 1e6;
  return n;
};
const calm = (n) => {
  n.ice = [];
  n.nextIce = 1e6;
  return n;
};
const at = (o) => () => ({ x: o.x, y: o.y, held: true, flash: false });

test('les nuits de chaque mer respectent leurs obstacles et leur météo', () => {
  for (const sea of SEA_IDS) for (let seed = 0; seed < 30; seed++) {
    for (let night = 1; night <= 14; night++) assert.ok(WEATHER[nightPlan(seed, night, sea).weather]);
    const n = make({ seed, night: 6, sea, bounds: boundsFor(seed % 2 ? 0.56 : 1.75) });
    for (const o of [...n.ice, ...n.reefs]) assert.ok(Math.hypot(o.x, o.y) - o.r > ISLAND_R + 6);
    for (const p of n.pools) assert.ok(Math.hypot(p.x - PORT.x, p.y - PORT.y) > p.r + 8);
    if (sea === 'glace') assert.ok(n.ice.length >= 3);
    if (sea === 'feu') assert.ok(n.pools.length >= 1);
    if (sea === 'bout') assert.ok(n.gates.length >= 2);
  }
});

test('la lumière fait fondre un iceberg, le brise-glace le casse', () => {
  const n = calm(glace());
  const o = n.addIce({ x: 0, y: -40 }, 3, 0);
  assert.ok(run(n, 6, at(o)).some((e) => e.type === 'fonte'));
  const m = calm(glace());
  const k = m.addIce({ x: 0, y: -45 }, 3, 0);
  k.vx = k.vy = 0;
  const s = put(m, 'briseglace', -14, -45);
  run(m, 5);
  assert.equal(m.ice.length, 0);
  assert.equal(s.state, 'sail');
});

test('les icebergs évitent l’île et le port', () => {
  const n = glace({ night: 6 });
  n.reefs = [];
  run(n, 90);
  for (const o of n.ice) {
    assert.ok(Math.hypot(o.x, o.y) - o.r > ISLAND_R);
    assert.ok(Math.hypot(o.x - PORT.x, o.y - PORT.y) - o.r > 5);
  }
});

test('un givre fige un navire : la lumière le libère, le froid le coule', () => {
  const freeze = (light) => {
    const n = calm(glace());
    const s = put(n, 'barque', 0, -45);
    s.speed = 0.01;
    Object.assign(n.spawnFoe('givre'), { x: -8, y: -45, h: 0 });
    run(n, 4);
    assert.ok(s.frozen > 0, 'le navire devrait être gelé');
    n.foes = [];
    run(n, 12, light ? at(s) : off);
    return s;
  };
  assert.equal(freeze(true).frozen, 0);
  assert.notEqual(freeze(false).state, 'sail');
});

test('les narvals traversent leur couloir, sauf si la lumière les chasse', () => {
  const n = calm(glace());
  const s = put(n, 'barque', 0, -45, Math.PI / 2);
  s.speed = 0.01;
  Object.assign(n.spawnFoe('narval'), { x: -36, y: -45, h: 0 });
  run(n, 6);
  assert.notEqual(s.state, 'sail');
  const m = calm(glace());
  const f = Object.assign(m.spawnFoe('narval'), { x: -30, y: -45, h: 0 });
  run(m, 3, at(f));
  assert.equal(m.kills, 1);
});

test('la baleine surgit sous la lumière et se blesse contre un iceberg', () => {
  const n = calm(glace({ night: LAST_NIGHT }));
  const b = n.spawnFoe('baleine');
  Object.assign(b, { x: 20, y: -45, state: 'dive', t: 2.5 });
  const o = n.addIce({ x: 0, y: -45 }, 4.4, 0);
  o.vx = o.vy = 0;
  // La lumière se pose à côté du glaçon pour ne pas le faire fondre.
  const events = run(n, 7, () => ({ x: 0, y: -48, held: true, flash: false }));
  assert.ok(events.some((e) => e.type === 'surgit'));
  assert.ok(b.hp <= b.maxHp - 2);
});

test('contre la Baleine, aucune amélioration ne fait fondre la glace plus vite', () => {
  const left = (owned, night) => {
    const n = calm(glace({ night, mods: modsFrom(owned) }));
    n.plan.ice = 0;
    n.ice = [];
    const o = n.addIce({ x: 0, y: -45 }, 4.4, 0);
    o.vx = o.vy = 0;
    run(n, 2, () => ({ x: o.x, y: o.y, held: true, flash: false }));
    return o.r;
  };
  const strong = ['sel', 'sel', 'meche', 'meche'];
  assert.ok(left(strong, 6) < left([], 6) - 0.5);
  assert.equal(left(strong, LAST_NIGHT), left([], LAST_NIGHT));
});

test('un pirate ébloui fonce sur le récif', () => {
  const n = feu();
  n.addReef(0, -45, 4);
  const f = Object.assign(n.spawnFoe('pirate'), { x: -16, y: -45, h: 0 });
  run(n, 5, () => ({ x: Math.min(f.x + 6, 0), y: -45, held: true, flash: false }));
  assert.equal(n.kills, 1);
  // Dans le noir, il contourne.
  const m = feu();
  m.addReef(0, -45, 4);
  Object.assign(m.spawnFoe('pirate'), { x: -16, y: -45, h: 0 });
  put(m, 'barque', 30, -45);
  run(m, 5);
  assert.equal(m.kills, 0);
});

test('une méduse éclairée éteint le phare un instant', () => {
  const n = feu();
  const f = Object.assign(n.spawnFoe('meduse') ?? {}, { x: 0, y: -45 });
  const events = run(n, 2, at(f));
  assert.ok(events.some((e) => e.type === 'decharge'));
  assert.ok(n.beam.off > 0);
  run(n, 2.5);
  assert.equal(n.beam.off, 0);
});

test('la lave et les tourbillons coulent les navires', () => {
  const n = feu();
  const s = put(n, 'pirogue', 0, -45);
  s.speed = 0.01;
  n.dropBomb(0, -45);
  run(n, 3.5);
  assert.notEqual(s.state, 'sail');
  const m = feu();
  m.pools = [{ id: 9, x: 0, y: -45, r: 12, spin: 1 }];
  const k = put(m, 'pirogue', -9, -45);
  k.speed = 0.01;
  run(m, 20);
  assert.notEqual(k.state, 'sail');
});

test('la tortue-volcan craint la lumière dans son cratère et les pirates sur sa carapace', () => {
  const n = feu({ night: LAST_NIGHT });
  const b = n.spawnFoe('tortue');
  Object.assign(b, { x: 0, y: -45, state: 'swim', t: 0 });
  run(n, 4, at(b));
  assert.equal(b.hp, b.maxHp - 1);
  const f = Object.assign(n.spawnFoe('pirate'), { x: b.x - 9, y: b.y, h: 0 });
  n.foes = [f];
  run(n, 2, at(b));
  assert.ok(b.hp <= b.maxHp - 3);
});

test('chaque nuit des nouvelles mers se termine', () => {
  for (const sea of ['glace', 'feu']) for (const night of [1, 3, 5, 7, 9, 12]) {
    const n = playNight(make({ seed: night * 5, sea, night, lives: 60 }), makeBot(0.6, night), 600);
    assert.ok(n.over, `${sea}, nuit ${night} sans fin`);
  }
});

test('un éclat après la victoire ne réveille pas le maître vaincu', () => {
  for (const [sea, type] of [['cap', 'leviathan'], ['glace', 'baleine'], ['feu', 'tortue']]) {
    const n = quiet({ sea, night: LAST_NIGHT });
    const b = n.spawnFoe(type);
    b.hp = 0;
    Object.assign(b, { state: 'dead', t: 5 });
    n.step(STEP, { ...off, flash: true });
    assert.equal(b.state, 'dead');
  }
});

test('les améliorations propres à une mer n’apparaissent que là', () => {
  const only = new Map(UPGRADES.filter((u) => u.seas).map((u) => [u.id, u.seas]));
  const met = new Set();
  for (const sea of SEA_IDS) for (let seed = 0; seed < 200; seed++) for (const u of offer(seed, 4, [], 4, MAX_LIVES, sea)) {
    if (only.has(u.id)) assert.ok(only.get(u.id).includes(sea));
    met.add(u.id);
  }
  for (const id of only.keys()) assert.ok(met.has(id));
});

// --- Les gardiens ------------------------------------------------------------------------

const use = (n) => {
  n.step(STEP, { ...off, flash: true });
  return n.takeEvents().map((e) => e.type);
};

test('le rappel d’Anselme ramène les navires, même de l’autre côté de l’île', () => {
  const n = quiet({ keeper: 'anselme' });
  const s = put(n, 'barque', 3, -34, -1);
  assert.ok(use(n).includes('eclat'));
  run(n, 2);
  assert.ok(Math.abs(s.x) > 5, 'le navire contourne');
  for (let i = 0; i < 6 && s.state === 'sail'; i++) {
    n.recall = 6;
    run(n, 5);
  }
  assert.equal(n.saved, 1);
});

test('la fusée de Nour éclaire un endroit fixe puis s’éteint', () => {
  const n = quiet({ keeper: 'nour' });
  n.addReef(0, -40, 3);
  const here = { x: 0, y: -40, held: true, flash: false };
  run(n, 2, here);
  n.step(STEP, { ...here, flash: true });
  assert.ok(n.flare && Math.hypot(n.flare.x, n.flare.y + 40) < 2);
  run(n, 10, { x: 0, y: 40, held: true, flash: false });
  assert.ok(n.inLight({ x: 0, y: -40 }));
  assert.ok(n.reefs[0].seen > 0.9);
  run(n, FLARE_TIME);
  assert.equal(n.flare, null);
});

test('le harpon de Barnabé tue le monstre le plus proche, et ne coûte rien sans cible', () => {
  const n = quiet({ keeper: 'barnabe' });
  assert.deepEqual(use(n), ['refus']);
  assert.equal(n.flash, 1);
  Object.assign(n.spawnFoe('ombre'), { x: 0, y: -50 });
  assert.ok(use(n).includes('harpon'));
  run(n, 0.1);
  assert.deepEqual([n.kills, n.foes.length, n.flash], [1, 0, 0]);
  const m = quiet({ keeper: 'barnabe', night: LAST_NIGHT });
  const b = m.spawnFoe('leviathan');
  use(m);
  assert.equal(b.hp, b.maxHp - 2);
});

test('la nuit suspendue d’Ysé ralentit les navires, pas la lumière', () => {
  const go = (keeper) => {
    const n = quiet({ keeper });
    const s = put(n, 'barque', 0, -60);
    const a = n.beam.a;
    if (keeper === 'yse') use(n);
    run(n, 2);
    return [s.x, Math.abs(n.beam.a - a)];
  };
  const [slow, turnSlow] = go('yse');
  const [fast, turnFast] = go('rosalie');
  assert.ok(slow < fast * (SLOW + 0.1));
  assert.ok(Math.abs(turnSlow - turnFast) < 0.05);
});

test('la traversée de Corbin fait passer les navires à travers les récifs', () => {
  const n = quiet({ keeper: 'corbin', lives: 2 });
  n.addReef(0, -45, 4);
  const s = put(n, 'barque', -12, -45);
  use(n);
  // Le pouvoir s'arrête quand le navire est encore dans la roche.
  while (s.x < -1) n.step(STEP, off);
  n.phase = 0;
  run(n, 3);
  assert.equal(s.state, 'sail');
  assert.equal(s.pass, false);
  assert.equal(n.maxLives, 2);
});

test('chaque gardien peut jouer toutes les mers', () => {
  for (const keeper of KEEPER_IDS) for (const sea of SEA_IDS) {
    const n = playNight(make({ seed: 9, sea, keeper, night: LAST_NIGHT, mods: modsFrom([], KEEPERS[keeper]), lives: 60 }), makeBot(0.7, 4), 600);
    assert.ok(n.over, `${keeper}, ${sea}`);
    for (const s of n.ships) assert.ok(Number.isFinite(s.x + s.y + s.h));
  }
});

test('les gardiens se débloquent un à un', () => {
  const d = complete({});
  assert.deepEqual(KEEPER_IDS.filter((id) => unlocked(id, d)), ['rosalie']);
  d.totals.saved = 25;
  d.seas.feu.night = 4;
  assert.deepEqual(KEEPER_IDS.filter((id) => unlocked(id, d)), ['rosalie', 'anselme', 'nour']);
  for (const s of Object.values(d.seas)) s.won = 1;
  assert.ok(unlocked('corbin', d) && unlocked('yse', d));
});

test('une bouteille se repêche à la lumière, sans changer la nuit', () => {
  const n = make({ seed: 3, night: 2, letter: true });
  let caught = 0;
  for (let i = 0; i < 40 / STEP && !caught; i++) {
    const b = n.bottle;
    n.step(STEP, b ? { x: b.x, y: b.y, held: true, flash: false } : off);
    caught += n.takeEvents().filter((e) => e.type === 'lettre').length;
  }
  assert.equal(caught, 1);
  const play = (letter) => playNight(make({ seed: 8, night: 3, letter }), makeBot(1, 2));
  assert.equal(play(true).score, play(false).score);
});

test('le traîneau de Noël sème trois cadeaux si on le suit, sans changer la nuit', () => {
  const n = make({ seed: 5, night: 2, noel: true, lives: 99 });
  const seen = { traineau: 0, largue: 0, cadeau: 0 };
  for (let i = 0; i < 60 / STEP && !n.over && seen.cadeau < 3; i++) {
    const at = n.sleigh?.left ? n.sleigh : n.gifts[0];
    n.step(STEP, at ? { x: at.x, y: at.y, held: true, flash: false } : off);
    for (const e of n.takeEvents()) if (e.type in seen) seen[e.type]++;
  }
  assert.deepEqual(seen, { traineau: 1, largue: 3, cadeau: 3 });
  const boss = make({ seed: 5, night: 7, noel: true });
  assert.equal(boss.sleighAt, Infinity);
  // Laissé dans le noir, il passe sans rien donner.
  const dark = make({ seed: 5, night: 2, noel: true, lives: 99 });
  for (let i = 0; i < 50 / STEP && !dark.over; i++) dark.step(STEP, off);
  assert.equal(dark.gifts.length, 0);
});

test('Noël dure du 18 décembre au 2 janvier', () => {
  const day = (m, d) => isNoel(new Date(2026, m, d));
  assert.deepEqual([day(11, 17), day(11, 18), day(11, 24), day(0, 2), day(0, 3), day(6, 14)], [false, true, true, true, false, false]);
});

// --- Le Bout du monde ------------------------------------------------------------------

const far = (over) => {
  const n = quiet({ sea: 'bout', ...over });
  n.gates = [];
  n.plan.bombs = 0;
  return n;
};

test('le Bout du monde s’ouvre quand les trois maîtres sont vaincus', () => {
  const d = complete({});
  assert.deepEqual(FIRST_SEAS, ['cap', 'glace', 'feu']);
  assert.ok(FIRST_SEAS.every((id) => isOpen(id, d.seas)));
  d.seas.cap.won = d.seas.glace.won = 1;
  assert.equal(isOpen('bout', d.seas), false);
  d.seas.feu.won = 1;
  assert.equal(isOpen('bout', d.seas), true);
  assert.equal(unlocked('corbin', d), true);
});

test('une porte d’étoiles emmène le navire à l’autre, avec le même cap', () => {
  const n = far();
  n.gates = [{ x: 0, y: -40, pair: 0 }, { x: 0, y: 45, pair: 0 }];
  const s = put(n, 'barque', -8, -40, 0);
  const events = run(n, 4);
  assert.equal(events.filter((e) => e.type === 'porte').length, 1, 'il ne repart pas aussitôt');
  assert.ok(s.y > 40 && s.x > 0);
  assert.ok(Math.abs(s.h) < 0.3);
});

test('les portes vont par deux, loin l’une de l’autre et loin des récifs', () => {
  for (let seed = 0; seed < 40; seed++) for (const aspect of [0.56, 1, 1.75]) {
    const n = make({ seed, night: 5, sea: 'bout', bounds: boundsFor(aspect) });
    assert.ok(n.gates.length >= 2, `format ${aspect}, graine ${seed}`);
    for (const g of n.gates) {
      const to = n.gates.filter((o) => o !== g && o.pair === g.pair);
      assert.equal(to.length, 1);
      assert.ok(Math.hypot(g.x - to[0].x, g.y - to[0].y) > 40);
      for (const r of n.reefs) assert.ok(Math.hypot(r.x - g.x, r.y - g.y) - r.r > 6);
    }
  }
});

test('une étoile tombée se repêche et recharge le pouvoir', () => {
  const n = far();
  n.flash = 0;
  n.dropBomb(0, -40);
  const events = run(n, 6, { x: 0, y: -40, held: true, flash: false });
  assert.ok(events.some((e) => e.type === 'etoile'));
  assert.ok(n.flash > 0.3);
  n.dropBomb(0, 40);
  run(n, 16, { x: 0, y: -40, held: true, flash: false });
  assert.equal(n.stars.length, 0, 'sans lumière, elle s’éteint');
});

test('une pie vole la lanterne ; la brûler ou éclairer le navire la rend', () => {
  const steal = () => {
    const n = far();
    const s = put(n, 'barque', -30, -45);
    s.v = 0;
    const f = Object.assign(n.spawnFoe('pie'), { x: -30, y: -50 });
    for (let i = 0; i < 300 && !s.dark; i++) n.step(STEP, { x: 0, y: 40, held: true, flash: false });
    assert.equal(s.dark, 1);
    assert.equal(f.loot, s.id);
    return { n, s, f };
  };
  const a = steal();
  a.f.hp = 0;
  a.n.step(STEP, off);
  assert.equal(a.s.dark, 0);
  const b = steal();
  const events = run(b.n, 2, () => ({ x: b.s.x, y: b.s.y, held: true, flash: false }));
  assert.equal(b.s.dark, 0);
  assert.ok(events.some((e) => e.type === 'rendu'));
  assert.equal(b.s.state, 'sail');
});

test('l’oubli dévie les navires, la lumière le dissipe, la boussole en protège', () => {
  const turn = (mods, input = off) => {
    const n = far({ mods: modsFrom(mods) });
    const s = put(n, 'barque', -25, -45, 0);
    Object.assign(n.spawnFoe('oubli'), { x: -20, y: -45 });
    run(n, 2.5, input);
    return { h: Math.abs(s.h), n };
  };
  assert.ok(turn([]).h > 0.3);
  assert.ok(turn(['boussole']).h < 0.05);
  const lit = turn([], { x: -20, y: -45, held: true, flash: false }).n;
  run(lit, 4, () => ({ ...(lit.foes[0] ?? { x: 0, y: 40 }), held: true, flash: false }));
  assert.equal(lit.kills, 1);
});

test('les quatre brasiers fendent le Phare noir, son faisceau les souffle', () => {
  const n = far({ night: LAST_NIGHT });
  const m = n.spawnFoe('tour');
  m.blind = 99;
  const events = [];
  for (const f of n.fires) events.push(...run(n, 4, { x: f.x, y: f.y, held: true, flash: false }));
  assert.equal(events.filter((e) => e.type === 'brasier').length, 4);
  assert.ok(events.some((e) => e.type === 'fendu'));
  assert.ok(m.hp <= m.maxHp - 3);
  run(n, 8);
  assert.equal(m.state, 'watch');
  assert.ok(n.fires.every((f) => !f.on), 'tout est à refaire');
  Object.assign(n.fires[0], { on: true, burn: 1 });
  m.blind = 0;
  assert.ok(run(n, 9).some((e) => e.type === 'souffle'));
  assert.equal(n.fires[0].on, false);
  assert.ok(n.fires[0].ember > 0, 'il garde des braises');
});

test('les brasiers sont atteignables sur tous les écrans', () => {
  for (const aspect of [0.56, 0.8, 1, 1.4, 1.75]) for (let seed = 0; seed < 20; seed++) {
    const n = make({ seed, night: LAST_NIGHT, sea: 'bout', bounds: boundsFor(aspect) });
    assert.equal(n.fires.length, 4);
    for (const f of n.fires) {
      assert.ok(Math.abs(f.x) < n.hw - 5 && Math.abs(f.y) < n.hh - 5);
      assert.ok(Math.hypot(f.x, f.y) > ISLAND_R + 8);
      for (const r of n.reefs) assert.ok(Math.hypot(r.x - f.x, r.y - f.y) - r.r > 5);
    }
  }
});

test('un navire qui arrive a toujours quelques secondes de mer libre devant lui', () => {
  for (const aspect of [0.5, 1.8]) {
    for (let seed = 1; seed <= 40; seed++) {
      const n = new Night({ seed, night: 6, sea: 'cap', mods: modsFrom([]), lives: 4, bounds: boundsFor(aspect) });
      const s = n.spawnShip('voilier');
      for (const r of n.reefs) {
        const [dx, dy] = [r.x - s.x, r.y - s.y];
        const along = dx * Math.cos(s.h) + dy * Math.sin(s.h);
        const side = Math.abs(dx * Math.sin(s.h) - dy * Math.cos(s.h));
        const hit = r.r + s.r;
        if (along < 0 || side > hit) continue;
        const time = (along - Math.sqrt(hit * hit - side * side)) / s.speed;
        assert.ok(time > 4, `écran ${aspect}, partie ${seed} : un récif à ${time.toFixed(1)} s`);
      }
    }
  }
});

test('un navire qui cogne au bord de la mer revient au lieu de se perdre au large', () => {
  const n = new Night({ seed: 3, night: 4, sea: 'cap', mods: { ...modsFrom(['coque']) }, lives: 3, bounds: boundsFor(0.5) });
  Object.assign(n, { queue: [], foeQueue: [], reefs: [] });
  n.addReef(n.hw + 1, -30, 3);
  const s = n.spawnShip('barque', { x: n.hw + 7, y: -30, h: Math.PI });
  n.ships = [s];
  let far = 0;
  for (let i = 0; i < 12 * 60; i++) {
    n.step(STEP, { x: 0, y: 30, held: false });
    far = Math.max(far, s.x - n.hw);
  }
  assert.ok(s.hull === 0 && s.entered);
  assert.ok(far < 14, `${far}`);
});

test('des braises font reprendre un brasier plus vite, et il résiste mieux au faisceau noir', () => {
  const [lit, dead] = [0, 1].map((ember) => {
    const n = far({ night: LAST_NIGHT });
    const m = n.spawnFoe('tour');
    const f = n.fires[0];
    Object.assign(m, { blind: 99 });
    f.ember = ember;
    let up = 0;
    while (!f.on && up < 9) up += (n.step(STEP, { x: f.x, y: f.y, held: true, flash: false }), STEP);
    Object.assign(m, { blind: 0, a: Math.atan2(f.y - m.y, f.x - m.x), goal: f, t: 99 });
    let down = 0;
    while (f.on && down < 9) down += (n.step(STEP, off), STEP);
    return [up, down];
  }).reduce(([a, b], [c, d]) => [[a, c], [b, d]]);
  assert.ok(lit[1] < lit[0] * 0.8, `${lit}`);
  assert.ok(dead[1] > dead[0] * 2, `${dead}`);
});
