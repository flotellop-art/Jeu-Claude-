import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, PORT, ISLAND_R, boundsFor, MAX_LIVES } from '../js/sim.js';
import { CANDLE, HORN, NATIVE, SPECIAL_IDS, TRAIL_TIME, WAVE_R, isGreat, specialFor, specialsOf, visible } from '../js/specials.js';
import { COUPLES, GARDEN, KITES, bedAt } from '../js/natives.js';
import { modsFrom } from '../js/upgrades.js';
import { nightPlan } from '../js/nights.js';
import { SEAS, SEA_IDS, WEATHER } from '../js/seas.js';
import { TRIALS } from '../js/trials.js';
import { FEATS, Tracker } from '../js/feats.js';
import { ICONS } from '../js/icons.js';
import { complete } from '../js/save.js';
import { trialNight } from '../tools/bot.mjs';

const off = { x: 0, y: 0, held: false, flash: false };
const on = (o) => ({ x: o.x, y: o.y, held: true, flash: false });
const seedFor = (id, sea = 'cap') => {
  let seed = 1;
  while (specialFor(seed, 5, SEAS[sea].salt, sea) !== id) seed++;
  return seed;
};
const home = (id) => Object.keys(NATIVE).find((sea) => NATIVE[sea] === id) ?? 'cap';
const make = (id, over = {}) => new Night({ seed: seedFor(id, over.sea ?? home(id)), night: 5, sea: home(id), mods: modsFrom([]), lives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
// La même nuit, vidée : ni écueil, ni monstre, ni autre navire.
const quiet = (id) => {
  const n = make(id);
  n.queue = [{ at: 1e6, type: 'barque' }];
  n.plan.cap = 0;
  [n.foeQueue, n.reefs] = [[], []];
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
const count = (events, type) => events.filter((e) => e.type === type).length;
const ship = (n, over) => Object.assign(n.spawnShip('barque'), { x: 0, y: -40, h: 0, v: 5, entered: true }, over);

test('une grande nuit à la cinquième, puis toutes les cinq nuits de veille', () => {
  assert.deepEqual([...Array(26).keys()].filter(isGreat), [5, 10, 15, 20, 25]);
  for (const sea of SEA_IDS) for (let night = 1; night <= 7; night++) {
    const plan = nightPlan(42, night, sea);
    assert.equal(!!plan.special, night === 5, `${sea} ${night}`);
    if (plan.special) assert.equal(plan.weather, plan.special);
  }
});

test('les six passent avant qu’une seule revienne, et chacune peut ouvrir une partie', () => {
  const first = new Set();
  for (let seed = 1; seed < 80; seed++) {
    const six = [5, 10, 15, 20, 25, 30].map((night) => specialFor(seed, night));
    assert.equal(new Set(six).size, 6);
    assert.equal(specialFor(seed, 35), six[0]);
    first.add(six[0]);
  }
  assert.equal(first.size, 6);
});

test('une même graine donne la même grande nuit', () => {
  for (const id of SPECIAL_IDS) {
    const [a, b] = [make(id), make(id)];
    run(a, 20);
    run(b, 20);
    assert.deepEqual(a.ships.map((s) => [s.type, s.x, s.y]), b.ships.map((s) => [s.type, s.x, s.y]));
  }
});

test('chaque grande nuit a son nom, son texte et son pictogramme', () => {
  for (const id of SPECIAL_IDS) {
    assert.ok(WEATHER[id].name && WEATHER[id].text, id);
    assert.ok(ICONS[id], id);
  }
});

test('les épreuves et les maîtres n’ont pas de grande nuit', () => {
  for (const t of TRIALS) assert.ok(!trialNight(t, 0.56).plan.special, t.id);
  assert.equal(nightPlan(3, 7, 'cap').special, null);
});

test('plancton : la lumière lente laisse une trace, la lumière pressée n’en laisse pas', () => {
  const slow = quiet('plancton');
  run(slow, 2, (n) => ({ x: -20 + n.time * 12, y: 40, held: true, flash: false }));
  assert.ok(slow.trail.length >= 5);
  run(slow, TRAIL_TIME + 0.5);
  assert.equal(slow.trail.length, 0, 'la trace s’éteint');
  const fast = quiet('plancton');
  fast.beam.x = -38;
  run(fast, 0.8, (n) => ({ x: -38 + n.time * 95, y: 40, held: true, flash: false }));
  assert.ok(fast.trail.length <= 2);
  const dark = quiet('plancton');
  run(dark, 2, (n) => ({ x: -20 + n.time * 12, y: 40, held: false, flash: false }));
  assert.equal(dark.trail.length, 0, 'lampe éteinte, pas de trace');
});

test('plancton : un navire suit la trace dans le sens où elle a été tracée', () => {
  const sail = (from, to) => {
    const n = quiet('plancton');
    run(n, 3.4, (k) => ({ x: from + ((to - from) * Math.min(3, k.time)) / 3, y: 45, held: true, flash: false }));
    const s = ship(n, { x: 0, y: 41, h: Math.PI / 2 });
    run(n, 3);
    return s;
  };
  assert.ok(sail(-26, 26).x > 6, 'vers la droite');
  assert.ok(sail(26, -26).x < -6, 'vers la gauche');
});

test('lampions : allumé, un lampion montre le port jusqu’au bout de sa bougie', () => {
  const n = quiet('lampions');
  assert.ok(n.lampions.length >= 8);
  const o = n.lampions[0];
  const events = run(n, 1.5, on(o));
  assert.ok(count(events, 'lampion') >= 1 && o.t > 0);
  const s = ship(n, { x: o.x + 4, y: o.y, h: 0 });
  run(n, 0.2);
  assert.ok(s.guide > 0);
  s.state = 'gone';
  n.ships = [];
  run(n, CANDLE + 1);
  assert.equal(o.t, 0);
});

test('lampions : tous allumés à la fois, un feu d’artifice, une seule fois', () => {
  const n = quiet('lampions');
  const tracker = new Tracker(n);
  for (const o of n.lampions) o.t = CANDLE;
  const events = run(n, 1);
  assert.equal(count(events, 'feu-artifice'), 1);
  assert.ok(n.score >= 800);
  assert.ok(events.flatMap((e) => tracker.see(e)).includes('lampions'));
  run(n, CANDLE + 5);
  assert.ok(n.lampions.every((o) => o.t > 0), 'ils restent allumés');
  for (const sea of SEA_IDS) for (const aspect of [0.45, 0.56, 1.75, 2.2]) {
    const m = make('lampions', { sea, bounds: boundsFor(aspect) });
    assert.ok(m.lampions.length >= 6, `${sea} ${aspect} : ${m.lampions.length}`);
    for (const o of m.lampions) assert.ok(Math.hypot(o.x, o.y) > ISLAND_R + 5 && m.reefs.every((r) => Math.hypot(r.x - o.x, r.y - o.y) > r.r));
  }
});

test('la Souveraine passe une fois, et rapporte une carte de plus si elle rentre', () => {
  const n = make('souveraine');
  assert.equal(n.queue.filter((q) => q.type === 'souveraine').length, 1);
  assert.equal(n.prize, false);
  n.reefs = [];
  n.foeQueue = [];
  const s = Object.assign(n.spawnShip('souveraine'), { x: PORT.x, y: PORT.y + 12, h: -Math.PI / 2, entered: true });
  const tracker = new Tracker(n);
  const events = run(n, 6, () => ({ x: PORT.x, y: PORT.y + 1, held: true, flash: false }));
  assert.ok(events.some((e) => e.type === 'port' && e.id === s.id));
  assert.equal(n.prize, true);
  assert.ok(events.flatMap((e) => tracker.see(e)).includes('souveraine'));
});

test('baleines : éclairée, elle saute, et sa vague pousse les navires vers le port', () => {
  const n = quiet('baleines');
  const w = n.whales[0];
  const events = [];
  let s = null;
  for (let i = 0; i < 12 / STEP && !count(events, 'vague'); i++) {
    if (w.jump > 0 && !s) s = ship(n, { x: w.x + Math.sign(w.x || 1) * 12, y: w.y, h: Math.atan2(w.y, w.x), v: 5 });
    n.step(STEP, on(w));
    events.push(...n.takeEvents());
  }
  assert.ok(count(events, 'saut') && count(events, 'vague'));
  assert.ok(events.find((e) => e.type === 'vague').reach <= WAVE_R);
  assert.ok(s.guide > 3 && s.v > s.speed);
});

test('baleines : elles tournent autour de l’île sans la toucher, et n’abîment aucun navire', () => {
  for (const sea of SEA_IDS.filter((id) => specialsOf(id).includes('baleines'))) for (const aspect of [0.56, 1.75]) {
    const n = make('baleines', { sea, bounds: boundsFor(aspect), lives: 9, maxLives: 9 });
    run(n, 60, (k) => {
      for (const w of k.whales) assert.ok(Math.hypot(w.x, w.y) > ISLAND_R + w.r, `${sea} ${aspect}`);
      return off;
    });
    assert.ok(!Object.keys(n.causes).some((c) => c.startsWith('balein')));
  }
});

test('encre : dans le noir, un navire ne se voit que le temps d’un coup de corne', () => {
  const n = quiet('encre');
  const s = ship(n, { x: 30, y: -50, h: Math.PI });
  const seen = [];
  const events = run(n, HORN * 2 + 0.1, () => {
    seen.push(visible(n, s));
    return off;
  });
  assert.equal(count(events, 'corne'), 2);
  assert.ok(Math.max(...seen) > 0.9 && Math.min(...seen) === 0);
  run(n, 0.5, () => on(s));
  assert.equal(visible(n, s), 1, 'éclairé, il se voit toujours');
});

test('convoi : trois files, chacune derrière son premier', () => {
  const n = make('convoi');
  assert.ok(n.queue.length >= 15);
  assert.equal(n.queue.filter((q) => q.head).length, 3);
  assert.equal(n.queue[0].head, true);
  for (let i = 1; i < n.queue.length; i++) assert.ok(n.queue[i].at > n.queue[i - 1].at);
  for (const q of n.queue) assert.equal(q.head, n.queue.find((k) => k.deg === q.deg) === q);
});

test('le désert et les nuages ont leur grande nuit, et elle n’arrive que chez eux', () => {
  for (const sea of SEA_IDS) {
    const seen = {};
    for (let seed = 1; seed < 200; seed++) {
      const id = specialFor(seed, 5, 0, sea);
      seen[id] = (seen[id] ?? 0) + 1;
      assert.equal(new Set([5, 10, 15, 20, 25, 30].map((night) => specialFor(seed, night, 0, sea))).size, 6);
    }
    for (const [land, id] of Object.entries(NATIVE)) {
      if (land === sea) assert.ok(seen[id] > 60, `${sea} : la sienne, souvent`);
      else assert.ok(!seen[id], `${sea} ${id}`);
    }
  }
});

test('floraison : là où la lumière s’attarde, le sable fleurit pour de bon', () => {
  const n = quiet('floraison');
  assert.ok(n.beds.length > 200);
  assert.ok(n.beds.every((o) => bedAt(n, o) === o), 'chaque touffe se retrouve par sa place');
  const spot = { x: 0, y: -45 };
  assert.ok(count(run(n, 0.5, on(spot)), 'eclot') === 0, 'la lumière pressée n’ouvre rien');
  assert.ok(count(run(n, 1.5, on(spot)), 'eclot') >= 5);
  assert.ok(bedAt(n, spot).open);
  run(n, 20);
  assert.ok(bedAt(n, spot).open, 'elle ne fane pas');
});

test('floraison : les racines gardent les sillons et referment les sables mouvants', () => {
  const n = quiet('floraison');
  assert.ok(n.mires.length >= 2);
  const m = n.mires[0];
  const lone = n.mires.length;
  assert.equal(count(run(n, 4, on(m)), 'racines'), 1);
  assert.equal(n.mires.length, lone - 1);
  const open = n.beds.find((o) => o.open);
  const bare = n.beds.find((o) => !o.open && o.grow === 0);
  n.tracks = [open, bare].map((o, i) => ({ id: 900 + i, from: 0, fake: false, pts: [{ x: o.x, y: o.y, t: 1 }] }));
  run(n, 30);
  assert.deepEqual(n.tracks.map((t) => t.id), [900], 'seul reste le sillon en fleurs');
});

test('floraison : un navire rapporte un bouquet, et le désert entier une fête', () => {
  const n = quiet('floraison');
  for (const o of n.beds) if (o.y > 8 && Math.abs(o.x) < 25) Object.assign(o, { open: true, grow: 1 });
  n.mires = [];
  const s = ship(n, { x: 0, y: 48, h: -Math.PI / 2, guide: 60 });
  const events = run(n, 9);
  assert.equal(s.state === 'sail', false);
  const e = events.find((k) => k.type === 'bouquet');
  assert.ok(e && e.flowers >= 3 && e.points > 0);
  for (const o of n.beds.slice(0, Math.ceil(n.beds.length * GARDEN))) Object.assign(o, { open: true, grow: 1 });
  n.opened = Math.ceil(n.beds.length * GARDEN);
  const late = run(n, 3);
  assert.equal(count(late, 'jardin'), 1, 'une seule fois');
});

test('cerfs-volants : éclairé, il attrape le navire le plus proche et le ramène', () => {
  const n = quiet('cerfs');
  assert.ok(n.kites.length >= 4 && n.kites.length <= KITES);
  const k = n.kites[0];
  run(n, 4);
  assert.equal(count(run(n, 1, on(k)), 'envol'), 0, 'personne à tirer, il reste à son mât');
  const away = Math.atan2(k.post.y, k.post.x);
  const s = ship(n, { x: k.post.x + Math.cos(away) * 8, y: k.post.y + Math.sin(away) * 8, h: away });
  const events = run(n, 1.2, on(k));
  assert.equal(count(events, 'envol'), 1);
  const late = run(n, 25);
  assert.equal(count(events.concat(late), 'hale'), 1);
  assert.notEqual(s.state, 'sail', 'rentré sans autre lumière');
  assert.equal(n.saved, 1);
  assert.equal(k.state, 'libre', 'il a retrouvé son mât');
});

test('cerfs-volants : un coup d’aile casse la ficelle', () => {
  const n = quiet('cerfs');
  run(n, 5);
  const k = n.kites[0];
  const s = ship(n, { x: k.x + 6, y: k.y, h: 0 });
  run(n, 2.4, on(k)); // le temps que la lampe se tourne, où que soit le cerf-volant
  assert.equal(k.state, 'tire');
  s.alt = 0.05;
  assert.equal(count(run(n, 0.1), 'ficelle'), 1);
  assert.equal(k.ship, 0);
});

test('une grande nuit se joue aussi à deux, et sur tous les écrans', () => {
  for (const id of SPECIAL_IDS) for (const aspect of [0.45, 1.75]) {
    const n = make(id, { bounds: boundsFor(aspect), duo: true, lives: 9, maxLives: 9 });
    run(n, 12, () => ({ x: 20, y: 30, held: true, flash: false, mate: { x: -20, y: -30, held: true, flash: false } }));
    assert.equal(n.beams.length, 2, id);
    if (id === 'plancton') assert.ok(n.trail.length >= 2);
  }
});

test('le carnet garde les grandes nuits tenues, sans perdre une vieille sauvegarde', () => {
  assert.deepEqual(complete({ seas: {} }).nights, {});
  assert.deepEqual(complete({ seas: {}, nights: { encre: 2 } }).nights, { encre: 2 });
  for (const id of ['lampions', 'souveraine', 'vague', 'grandes']) assert.ok(FEATS.some((f) => f.id === id && ICONS[f.icon]));
});

test('le grand bal : la lumière sur l’un, son reflet sur l’autre, et ils valsent', () => {
  const n = quiet('bal');
  assert.equal(n.couples.length, COUPLES);
  const c = n.couples[0];
  assert.ok(c.a.x * c.b.x < 0, 'chacun son côté du miroir');
  assert.equal(count(run(n, 2, on(c.a)), 'couple'), 0, 'un seul éclairé ne suffit pas');
  const between = (o) => ({ x: (o.a.x - o.b.x) / 2, y: (o.a.y + o.b.y) / 2 });
  assert.equal(count(run(n, 0.7, on(between(c))), 'couple'), 1);
  assert.equal(count(run(n, 9), 'valse'), 1);
  assert.equal(c.state, 'valse');
  // Le navire qu'ils croisent trouve le port, dans le noir.
  n.cracks = [{ id: 77, pts: [{ x: c.x + 3, y: c.y }, { x: c.x + 5, y: c.y }], age: 1, born: n.time, heal: 0, lit: false, open: false, gold: 0 }];
  const s = ship(n, { x: c.x, y: c.y, h: 0 });
  const events = run(n, 1.2);
  assert.equal(count(events, 'entraine'), 1);
  assert.equal(count(events, 'recolle'), 1, 'le verre se recolle sous leurs pas');
  assert.ok(s.guide > 0);
  n.ships = [];
  const all = [];
  for (const o of n.couples) if (o.state === 'seuls') all.push(...run(n, 2.5, on(between(o))));
  all.push(...run(n, 12));
  assert.equal(count(all, 'bal'), 1, 'tous réunis, le bal s’ouvre');
});

test('le grand bal : les couples tiennent dans la mer, loin de l’île et des cristaux', () => {
  for (const aspect of [0.56, 1, 1.75]) {
    for (let seed = 1, seen = 0; seen < 6; seed++) {
      if (specialFor(seed, 5, SEAS.miroir.salt, 'miroir') !== 'bal') continue;
      seen++;
      const n = make('bal', { seed, bounds: boundsFor(aspect) });
      assert.ok(n.couples.length >= 4, `${aspect} ${seed} : ${n.couples.length}`);
      for (const c of n.couples) for (const p of [c.a, c.b]) assert.ok(Math.hypot(p.x, p.y) > ISLAND_R + 8 && Math.abs(p.x) < n.hw && Math.abs(p.y) < n.hh);
      for (const c of n.couples) Object.assign(c, { state: 'valse', x: c.a.x, y: c.a.y });
      n.ships = [];
      let far = true;
      for (let i = 0; i < 60 / STEP; i++) {
        n.special.step(n, STEP);
        far &&= n.couples.every((c) => Math.hypot(c.x, c.y) > ISLAND_R + 6 && Math.abs(c.x) < n.hw && Math.abs(c.y) < n.hh && n.reefs.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > o.r));
      }
      assert.ok(far, `${aspect} ${seed}`);
    }
  }
});
