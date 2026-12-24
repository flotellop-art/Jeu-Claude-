import test from 'node:test';
import assert from 'node:assert/strict';
import { EYE, FILM, MEETS, Outing, SHOTS, TOP_SHOTS, ZOOM, framed, judge, lap, remark, shotKey, worth } from '../js/safari.js';
import { deliver, delivered, orderOf, paste, shotsInAlbum, starsInAlbum, starsOn } from '../js/album.js';
import { pieceOf } from '../js/cabinet.js';
import { along } from '../js/channel.js';
import { SEA_IDS } from '../js/seas.js';
import { makeRng } from '../js/rng.js';
import { dist, toward } from '../js/space.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';

const seeds = [1, 2, 3, 4];
// Vise un sujet comme il faut : bien au milieu, et d'assez près.
function aim(o, q) {
  const at = q.item.home ?? q.item;
  const d = dist(o.eye, at);
  Object.assign(o.eye, { yaw: toward(o.eye, at), pitch: Math.atan2(q.piece.eye - EYE, d), zoom: 1 });
  o.zoom(0.7 / (judge(o.eye, q, 0)?.size ?? 0.2));
}

test('six rendez-vous par mer, tous dans le cabinet, avec leurs deux poses', () => {
  assert.deepEqual(Object.keys(MEETS).sort(), [...SEA_IDS].sort());
  assert.equal(SHOTS, 54);
  assert.equal(TOP_SHOTS, 162);
  for (const sea of SEA_IDS) {
    assert.equal(new Set(MEETS[sea].map((m) => m.id)).size, 6, sea);
    for (const m of MEETS[sea]) {
      const piece = pieceOf(m.id);
      assert.ok(piece, `${sea} ${m.id}`);
      assert.ok(piece.poses[m.calm] && piece.poses[m.show], `${m.id} : ses poses`);
      assert.ok(m.say && !/['"]/.test(m.say), m.id);
      assert.ok(m.calm !== m.show || m.side || m.now || m.flock || m.whirl || m.joy || m.cloud, `${m.id} : quelque chose change quand il se montre`);
    }
  }
});

test('la route part du quai, fait le tour et y revient, sans toucher l’île', () => {
  for (const seed of seeds) for (const way of [-1, 1]) {
    const { pts, length } = lap(makeRng(seed), way);
    assert.ok(dist(pts[0], pts.at(-1)) < 1);
    assert.ok(length > 350 && length < 620, `${length}`);
    assert.ok(pts.every((p) => Math.hypot(p.x, p.y) > 25));
    const turn = pts.slice(1).reduce((a, p, i) => a + pts[i].x * p.y - pts[i].y * p.x, 0);
    assert.equal(Math.sign(turn), way);
  }
});

test('sur chaque mer, la sortie se termine au quai et personne ne passe à travers le bateau', () => {
  for (const sea of SEA_IDS) for (const seed of seeds) {
    const o = new Outing({ sea, seed });
    assert.equal(o.subjects.length, 6);
    assert.equal(o.subjects[5].id, MEETS[sea][5].id, 'le maître vient en dernier');
    let t = 0;
    const near = new Map(o.subjects.map((q) => [q.id, 1e9]));
    while (!o.done && t < 200) {
      o.step(1 / 30, t);
      o.night.takeEvents();
      t += 1 / 30;
      for (const q of o.subjects) near.set(q.id, Math.min(near.get(q.id), ...q.pack.map((p) => dist(p, o.boat))));
    }
    assert.ok(o.done && t > 50 && t < 120, `${sea} ${seed} : ${t.toFixed(0)} s`);
    for (const [id, d] of near) assert.ok(d > 7, `${sea} ${seed} ${id} : ${d.toFixed(1)}`);
    for (const r of o.night.reefs) assert.ok(o.path.pts.every((p) => dist(p, r) > r.r + 8), sea);
  }
});

test('chaque sujet peut donner ses trois étoiles, en l’attendant ou avec la corne', () => {
  for (const sea of SEA_IDS) {
    const o = new Outing({ sea, seed: 5 });
    const top = new Map();
    let t = 0;
    while (!o.done) {
      const q = o.subjects.find((x) => (top.get(x.id) ?? 0) < 3 && dist(x.item, o.boat) < 58);
      if (q) o.call();
      o.step(1 / 30, (t += 1 / 30));
      o.night.takeEvents();
      if (!q) continue;
      aim(o, q);
      const note = judge(o.eye, q, t);
      if (note) top.set(q.id, Math.max(top.get(q.id) ?? 0, note.stars));
    }
    assert.deepEqual([...top.values()], [3, 3, 3, 3, 3, 3], `${sea} : ${[...top].join(' ')}`);
  }
});

test('la note : de près, bien cadré, au bon moment', () => {
  const o = new Outing({ sea: 'cap', seed: 3 });
  const q = o.subjects.find((x) => x.id === 'canard');
  while (o.s < q.home.s) o.step(1 / 30);
  q.act = q.t = 0;
  aim(o, q);
  const calm = judge(o.eye, q, 0);
  assert.deepEqual([calm.near, calm.well, calm.good, calm.stars], [true, true, false, 2]);
  assert.equal(remark(calm, q.spec.say), 'Il manque l’instant');
  Object.assign(q, { act: 2, t: 1 });
  const fine = judge(o.eye, q, 0);
  assert.equal(fine.stars, 3);
  assert.equal(remark(fine, q.spec.say), 'Il couine');
  assert.ok(worth(fine) > worth(calm));
  const { yaw } = o.eye;
  o.eye.yaw = yaw + 0.55 * Math.atan(Math.tan(0.349) / o.eye.zoom);
  const left = judge(o.eye, q, 0);
  assert.equal(left.well, false);
  assert.match(remark(left, ''), /Trop à (gauche|droite)/);
  o.eye.yaw = yaw + Math.PI;
  assert.equal(judge(o.eye, q, 0), null, 'dans le dos, personne');
});

test('ce qui est à droite de l’objectif tombe à droite du cadre', () => {
  const eye = { x: 0, y: 0, high: 6, yaw: 0, pitch: 0, zoom: 1 };
  assert.ok(framed(eye, { x: 20, y: 3 }, 6).x * framed(eye, { x: 20, y: -3 }, 6).x < 0);
  assert.ok(framed(eye, { x: 20, y: 0 }, 9).y > 0);
  assert.ok(Math.abs(framed({ ...eye, zoom: 2 }, { x: 20, y: 3 }, 6).x) > Math.abs(framed(eye, { x: 20, y: 3 }, 6).x));
  assert.ok(framed(eye, { x: -20, y: 0 }, 6).far < 0);
});

test('la pellicule se vide, la corne se repose, la loupe a ses limites', () => {
  const o = new Outing({ sea: 'glace', seed: 2 });
  assert.equal(o.call(), true);
  assert.equal(o.call(), false);
  for (let i = 0; i < 180; i++) o.step(1 / 30);
  assert.equal(o.call(), true);
  o.zoom(9);
  assert.equal(o.eye.zoom, ZOOM);
  o.zoom(0.01);
  assert.equal(o.eye.zoom, 1);
  o.look(0, 9);
  assert.ok(o.eye.pitch < 1);
  for (let i = 0; i < FILM; i++) assert.notEqual(o.shoot(0), undefined);
  assert.equal(o.film, 0);
  assert.equal(o.shoot(0), undefined);
});

test('l’album ne garde que la meilleure photo de chacun', () => {
  const { album } = complete({});
  const draw = (shot) => `image ${shot.stars}`;
  const shot = (stars, tower = false) => [{ id: 'canard', stars, tower }];
  assert.deepEqual(paste(album, 'cap', shot(0), draw), { canard: 'neuve' });
  assert.equal(shotsInAlbum(album), 1, 'même sans étoile, elle y est');
  assert.equal(starsInAlbum(album), 0);
  assert.deepEqual(paste(album, 'cap', shot(2), draw), { canard: 'mieux' });
  assert.deepEqual(paste(album, 'cap', shot(1, true), draw), {});
  assert.equal(starsOn(album, 'cap', 'canard'), 2);
  assert.equal(album.phare[shotKey('cap', 'canard')], true);
});

test('la commande du jour : dans une mer ouverte, une fois par jour', () => {
  const data = complete({});
  const days = Array.from({ length: 28 }, (_, i) => `2027-02-${String(i + 1).padStart(2, '0')}`);
  const open = ['cap', 'glace', 'feu'];
  const seen = days.map((d) => orderOf(d, data.seas));
  assert.ok(seen.every(({ sea, id }) => open.includes(sea) && MEETS[sea].some((m) => m.id === id)));
  assert.ok(new Set(seen.map(({ sea, id }) => sea + id)).size > 9, 'elle change');
  const [day, order] = [days[0], seen[0]];
  const { album } = data;
  assert.equal(deliver(album, day, order, order.sea, [{ id: order.id, stars: 2 }]), false);
  assert.equal(deliver(album, day, order, order.sea, [{ id: order.id, stars: 3 }]), true);
  assert.ok(delivered(album, day));
  assert.equal(deliver(album, day, order, order.sea, [{ id: order.id, stars: 3 }]), false);
  assert.equal(album.une.n, 1);
});

test('deux appareils : l’album réunit les deux', () => {
  const a = complete({ album: { vues: { 'cap-canard': 4, 'cap-kraken': 2 }, phare: {}, une: { last: '2026-12-24', n: 2 } } });
  const b = complete({ album: { vues: { 'cap-kraken': 3 }, phare: { 'cap-kraken': true }, une: { last: '2026-12-26', n: 1 } } });
  const { album } = merge(a, b, {});
  assert.deepEqual(album, { vues: { 'cap-canard': 4, 'cap-kraken': 3 }, phare: { 'cap-kraken': true }, une: { last: '2026-12-26', n: 2 } });
  assert.deepEqual(complete({ album: { vues: {}, phare: {} } }).album.une, { last: '', n: 0 }, 'une vieille partie s’ouvre');
});

test('un rendez-vous reste à portée de vue de la route', () => {
  for (const sea of SEA_IDS) {
    const o = new Outing({ sea, seed: 8 });
    for (const q of o.subjects) assert.ok(dist(along(o.path, q.home.s), q.home) < 60, q.id);
  }
});
