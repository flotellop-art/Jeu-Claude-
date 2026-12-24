import test from 'node:test';
import assert from 'node:assert/strict';
import { lightAt, momentOf, moonAt, morning, sunAt, towards } from '../js/daylight.js';
import { SHOTS, Stroll, clear, isSleighNight, sleighPath, traffic } from '../js/shots.js';
import { CHOICES, choiceOf, clockOf, skyAt } from '../js/outlook.js';
import { vigilAt } from '../js/vigil.js';
import { LANTERN_AT } from '../js/models.js';
import { SEA_IDS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { nudgeFor } from '../js/nudges.js';

process.env.TZ = 'Europe/Paris';
const at = (m, d, h, min = 0) => new Date(2026, m - 1, d, h, min);
const near = (a, b, by, why) => assert.ok(Math.abs(a - b) < by, `${why} : ${a.toFixed(1)} au lieu de ${b}`);

test('le soleil : haut en juin, bas en décembre, au sud à midi, à l’est le matin', () => {
  near(sunAt(at(12, 21, 12, 51)).height, 19.5, 1, 'midi au solstice d’hiver');
  near(sunAt(at(6, 21, 13, 51)).height, 66.4, 1, 'midi au solstice d’été');
  assert.ok(towards(sunAt(at(12, 24, 12, 51)))[2] < -0.9, 'le sud est au fond de l’image');
  assert.ok(towards(sunAt(at(3, 20, 8)))[0] < -0.8, 'l’est est à gauche');
  assert.ok(towards(sunAt(at(3, 20, 18)))[0] > 0.8, 'l’ouest est à droite');
  // À Brest comme à Strasbourg, il se lève entre huit et neuf heures la veille de Noël.
  assert.ok(sunAt(at(12, 24, 8)).height < 0 && sunAt(at(12, 24, 9)).height > 0);
});

test('la lumière monte avec lui, sans marche', () => {
  let last = { dawn: 0, noon: 0 };
  for (let h = -20; h < 60; h += 0.25) {
    const now = lightAt(h);
    for (const k of ['dawn', 'noon']) assert.ok(now[k] >= last[k] && now[k] - last[k] < 0.08, `${k} à ${h}°`);
    last = now;
  }
  assert.deepEqual(lightAt(-12), { dawn: 0, noon: 0 });
  assert.deepEqual(lightAt(15), { dawn: 1, noon: 1 });
  const names = [3, 8, 9, 11, 12, 15, 17, 18, 23].map((h) => momentOf(sunAt(at(12, 24, h)).height, at(12, 24, h)));
  assert.deepEqual(names, ['Nuit', 'Petit jour', 'Lever du soleil', 'Matin', 'Midi', 'Après-midi', 'Coucher du soleil', 'Tombée du jour', 'Nuit']);
  assert.equal(momentOf(sunAt(at(6, 21, 20)).height, at(6, 21, 20)), 'Soirée');
});

test('la chasse aux images : une matinée entière en une sortie', () => {
  assert.equal(morning(0).noon, 0);
  assert.equal(morning(1).noon, 1);
  let last = morning(0);
  for (let k = 0.02; k <= 1; k += 0.02) {
    const now = morning(k);
    assert.ok(now.noon >= last.noon && now.sun[1] >= last.sun[1] - 1e-9 && now.sun[1] > 0.05, `à ${k}`);
    last = now;
  }
});

test('la pleine lune est en face du soleil, la nouvelle à côté de lui', () => {
  for (const h of [0, 6, 13, 21]) {
    const date = at(3, 3, h);
    const [sun, full, fresh] = [towards(sunAt(date)), towards(moonAt(date, 0.5)), towards(moonAt(date, 0))];
    assert.ok(sun.reduce((s, v, i) => s + v * full[i], 0) < -0.999);
    assert.ok(sun.reduce((s, v, i) => s + v * fresh[i], 0) > 0.999);
  }
});

test('le ciel choisi : l’heure d’ici, toujours la nuit, toujours le jour', () => {
  const eve = at(12, 24, 22);
  assert.equal(skyAt(eve).name, 'Nuit, pleine lune');
  assert.equal(skyAt(eve).dawn, 0);
  assert.equal(skyAt(eve, 'jour').noon, 1);
  assert.ok(skyAt(eve, 'jour').sun[1] > 0.3, 'le soleil demandé est levé');
  assert.equal(skyAt(at(12, 24, 12), 'nuit').dawn, 0);
  for (let h = 0; h < 24; h++) {
    const { moon, sun } = skyAt(at(12, 24, h));
    for (const v of [moon, sun]) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-6);
    assert.ok(moon[1] < 0.54, 'la lune reste dans l’image');
  }
  assert.equal(clockOf(at(12, 24, 8, 5)), '8 h 05');
});

test('les réglages gardés, et les valeurs inconnues oubliées', () => {
  const data = complete({ settings: { vue: { ciel: 'jour', son: 'fanfare' } } });
  assert.equal(choiceOf(data.settings.vue, 'ciel'), 'jour');
  assert.equal(choiceOf(data.settings.vue, 'son'), 'musique');
  assert.equal(choiceOf(undefined, 'mer'), 'toutes');
  for (const list of Object.values(CHOICES)) assert.ok(Object.keys(list).length >= 2);
});

const worldOf = (sea, { dawn = 0, sun = [0, -0.9, 0.4], w = 1280, h = 720 } = {}) => ({ seaId: sea, time: 50, w, h, dawnGoal: dawn, lampHeight: 19.4, moonDisc: { x: 0.3, y: 0.3, z: -0.6 }, daylight: { sun }, setSea(id) { this.seaId = id; } });
const run = (stroll, secs, each) => {
  for (let t = 0; t < secs; t += 0.1) {
    stroll.world.time += 0.1;
    stroll.step(0.1);
    each?.(stroll);
  }
};

test('les navires tournent au large de l’île, avec une coque pour chacun', () => {
  for (const sea of SEA_IDS) for (const t of [0, 33, 1234]) for (const s of traffic(sea, t)) {
    assert.ok(LANTERN_AT[s.type], s.type);
    assert.ok(Math.hypot(s.x, s.y) > 45);
    const [a] = [traffic(sea, t + 0.1).find((o) => o.id === s.id)];
    assert.ok(Math.cos(s.h) * (a.x - s.x) + Math.sin(s.h) * (a.y - s.y) > 0.09 * s.v, `${s.type} avance la proue devant`);
  }
});

test('les prises : au-dessus de l’eau, hors de la tour, sans saut, et sans navire dans l’objectif', () => {
  for (const sea of SEA_IDS) {
    const stroll = new Stroll(worldOf(sea), { seed: 5, eve: true });
    const seen = new Set();
    let last = null;
    let hit = 0;
    run(stroll, 900, ({ id, world: { deck, time }, count }) => {
      seen.add(id);
      for (const v of Object.values(deck)) assert.ok(Number.isFinite(v), id);
      assert.ok(deck.high > 2 && Math.hypot(deck.x, deck.y) > 3, id);
      if (last?.count === count) assert.ok(Math.hypot(deck.x - last.x, deck.y - last.y, deck.high - last.high) < 0.6, `${id} avance doucement`);
      if (deck.high < 25 && traffic(sea, time).some((s) => Math.hypot(s.x - deck.x, s.y - deck.y) < 15)) hit++;
      last = { ...deck, count };
    });
    assert.equal(hit, 0, `${sea} : un navire dans l’objectif`);
    assert.deepEqual([...seen].sort(), Object.keys(SHOTS).filter((id) => !['soleil', 'gens', 'veille'].includes(id)).sort());
  }
});

test('le ciel décide : la lune la nuit, le soleil quand il est bas, le traîneau le 24', () => {
  const shots = (world, options) => {
    const seen = new Set();
    const stroll = new Stroll(world, { seed: 3, ...options });
    run(stroll, 700, ({ id }) => seen.add(id));
    return seen;
  };
  const night = shots(worldOf('cap'));
  assert.ok(night.has('lune') && !night.has('soleil') && !night.has('traineau'));
  const day = shots(worldOf('cap', { dawn: 1, sun: [0.2, 0.6, -0.7] }));
  assert.ok(!day.has('lune') && !day.has('soleil'));
  assert.ok(shots(worldOf('cap', { dawn: 1, sun: [0.9, 0.08, -0.4] })).has('soleil'));
  const eve = new Stroll(worldOf('cap'), { eve: true });
  run(eve, 26);
  assert.equal(eve.id, 'traineau', 'le 24, il passe en deuxième');
  assert.ok(eve.world.passing);
  assert.ok(isSleighNight(at(12, 24, 20)) && isSleighNight(at(12, 25, 1)) && !isSleighNight(at(12, 24, 10)) && !isSleighNight(at(12, 25, 20)));
});

test('jamais deux fois la même prise de suite, et une autre mer de temps en temps', () => {
  const seas = ['glace', 'feu', 'cap'];
  const stroll = new Stroll(worldOf('cap'), { seed: 9, next: () => seas.shift() ?? null });
  const list = [];
  let count = 0;
  run(stroll, 600, (s) => {
    if (s.count === count) return;
    count = s.count;
    list.push(`${s.world.seaId} ${s.id}`);
  });
  list.forEach((id, i) => assert.notEqual(id, list[i - 1]));
  assert.equal(list[5], 'glace large');
  assert.equal(list[10], 'feu large');
  // Un doigt sur l'image coupe court.
  const now = stroll.count;
  stroll.hurry();
  run(stroll, 1.3);
  assert.equal(stroll.count, now + 1);
});

test('un écran debout ouvre l’objectif, sans dépasser', () => {
  const tall = new Stroll(worldOf('cap', { w: 412, h: 892 }), { seed: 2 });
  const wide = new Stroll(worldOf('cap'), { seed: 2 });
  run(tall, 300, ({ world }) => assert.ok(world.deck.fov <= 62));
  run(wide, 5);
  run(tall, 5);
  assert.ok(clear('oiseau', [0.1, 0.2, 0.3], wide.context));
});

test('le traîneau passe devant la lune au milieu de sa course', () => {
  const c = { moon: [0.42, -0.84, 0.35] };
  const { eye, at: place } = sleighPath(0.5, c);
  const way = [place[0] - eye[0], place[1] - eye[1]];
  assert.ok(Math.abs(Math.atan2(way[1], way[0]) - Math.atan2(c.moon[1], c.moon[0])) < 0.01);
});

test('le 24 décembre, l’accueil le propose une fois', () => {
  const data = complete({ seen: { paquet: '2026-12-24' } });
  assert.equal(nudgeFor(data, '2026-12-24').do, 'fenetre');
  data.seen.fenetre = true;
  assert.equal(nudgeFor(data, '2026-12-24').do, 'promenade', 'ensuite, on descend sur l’île');
  data.seen.pied = true;
  assert.equal(nudgeFor(data, '2026-12-24'), null);
});

test('les deux minuits où l’on veille : la dernière minute se compte, puis on fête', () => {
  const t = (m, d, h, min, s = 0, y = 2026) => vigilAt(new Date(y, m - 1, d, h, min, s));
  assert.equal(t(12, 31, 23, 58, 59), null);
  assert.deepEqual(t(12, 31, 23, 59, 50), { id: 'an', left: 10, word: '', cry: 'Bonne année !' });
  assert.equal(t(12, 31, 23, 59, 59).left, 1);
  assert.deepEqual(t(1, 1, 0, 0, 0, 2027), { id: 'an', left: 0, word: 'Bonne année 2027 !', cry: 'Bonne année !' });
  assert.equal(t(1, 1, 0, 4, 0, 2027), null);
  assert.equal(t(12, 24, 23, 59, 30).id, 'noel');
  assert.equal(t(12, 25, 0, 3, 59).word, 'Joyeux Noël !');
  for (const h of [0, 12, 23]) assert.equal(t(12, 27, h, 0), null);
  assert.equal(t(1, 1, 12, 0, 0, 2027), null);
});

test('à minuit moins une, la caméra prend du recul et y reste', () => {
  const stroll = new Stroll(worldOf('cap'), { seed: 4, eve: true });
  run(stroll, 40);
  stroll.vigil = true;
  run(stroll, 5, (s) => s.ask('veille'));
  assert.equal(stroll.id, 'veille');
  const { count } = stroll;
  run(stroll, 240, (s) => s.ask('veille'));
  assert.equal(stroll.count, count, 'toute la fête d’un seul plan');
  stroll.vigil = false;
  run(stroll, 90);
  assert.notEqual(stroll.id, 'veille');
});
