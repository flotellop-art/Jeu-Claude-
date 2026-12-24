import test from 'node:test';
import assert from 'node:assert/strict';
import { SEA_IDS } from '../js/seas.js';
import { FIGURES } from '../js/figures.js';
import { KINDS, SKY_IDS, Trace, aimed, away, chanceSky, luck, readSky, seaOfSky, skiesOf, skyOf, solve, traced } from '../js/asterism.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { markShape, marksOf } from '../js/skymarks.js';

const tiny = (more) => readSky({ id: 'x', name: 'x', text: 'x', at: 'a10,10 b90,10 c90,90 d10,90', lines: 'a-b-c-d-a', ...more });
// Suit un chemin d'étoiles, et dit combien de traits ont pu se faire.
function run(sky, names) {
  const t = new Trace(sky);
  t.begin(sky.of[names[0]]);
  let done = 0;
  for (const n of [...names].slice(1)) {
    const way = t.ways().find((w) => w.to === sky.of[n]);
    if (!way) break;
    t.go(way);
    done++;
  }
  return { t, done };
}

test('cinq constellations par mer, chacune avec son nom et son mot', () => {
  assert.deepEqual(Object.keys(FIGURES).sort(), [...SEA_IDS].sort());
  assert.equal(new Set(SKY_IDS).size, 45);
  assert.equal(new Set(SKY_IDS.map((id) => skyOf(id).name)).size, 45);
  for (const sea of SEA_IDS) assert.equal(skiesOf(sea).length, 5, sea);
  for (const id of SKY_IDS) {
    const s = skyOf(id);
    assert.ok(s.text.length > 20 && s.text.length < 125, `${id} ${s.text.length}`);
    assert.doesNotMatch(s.text + s.name, /['"]/, id);
    assert.equal(FIGURES[seaOfSky(id)].some((f) => f.id === id), true);
  }
});

test('chacune se trace d’un seul trait, et pas par hasard', () => {
  for (const id of SKY_IDS) {
    const sky = skyOf(id);
    const t = new Trace(sky);
    const found = solve(t);
    assert.ok(found, id);
    assert.equal(t.at, -1, `${id} : chercher ne dérange rien`);
    t.begin(found.start);
    for (const { line, to } of found.path) {
      const way = t.ways().find((w) => w.line === line && w.to === to);
      assert.ok(way, `${id} : un trait refusé`);
      t.go(way);
    }
    assert.ok(t.done && t.steps === t.most, id);
    if (id !== 'barque') assert.ok(luck(sky, 200) < 0.55, `${id} trop facile`);
  }
});

test('les étoiles sont dans le cadre, et chacune a son trait bien à elle', () => {
  for (const id of SKY_IDS) {
    const { stars, lines, jump } = skyOf(id);
    // Une étoile où l'on pourrait aussi aller doit être plus loin du trait : le doigt s'y ferait prendre.
    const tied = (i, l) => lines.some((m) => [m.a, m.b].includes(i) && ([m.a, m.b].includes(l.a) || [m.a, m.b].includes(l.b)));
    stars.forEach(([x, y], i) => {
      assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${id} ${i}`);
      assert.ok(lines.some((l) => l.a === i || l.b === i) || jump[i] >= 0, `${id} ${i} ne sert à rien`);
      for (let j = 0; j < i; j++) assert.ok(Math.hypot(x - stars[j][0], y - stars[j][1]) > 7.9, `${id} : deux étoiles se touchent (${i}, ${j})`);
    });
    for (const l of lines) {
      assert.notEqual(l.a, l.b, id);
      stars.forEach((p, i) => i !== l.a && i !== l.b && assert.ok(away(p, stars[l.a], stars[l.b]) > (tied(i, l) ? 5.8 : 1.4), `${id} : un trait passe sur l’étoile ${i}`));
    }
    const pairs = lines.map((l) => [l.a, l.b].sort((a, b) => a - b).join('-'));
    assert.equal(new Set(pairs).size, pairs.length, `${id} : deux traits au même endroit`);
  }
});

test('un trait simple se passe une fois, un trait double deux fois', () => {
  assert.equal(run(tiny(), 'abcda').t.done, true);
  assert.equal(run(tiny(), 'aba').done, 1);
  const s = tiny({ lines: 'a=b-c-d-a' });
  assert.equal(run(s, 'bab').done, 2);
  assert.equal(new Trace(s).most, 5);
});

test('les flèches vertes ne vont que dans un sens, les mauves se retournent', () => {
  const s = tiny({ lines: 'a>b-c-d-a' });
  assert.equal(run(s, 'abcda').done, 4);
  assert.equal(run(s, 'badc').done, 0);
  const t = tiny({ lines: 'a~b~c-d-a' });
  // Au second trait, b~c se prend de c vers b.
  assert.equal(run(t, 'abc').done, 1);
  assert.equal(run(t, 'dcb').done, 2);
});

test('un trait fermé s’ouvre quand on touche son étoile', () => {
  const s = tiny({ lines: 'a{c}b-c-d-a' });
  assert.equal(run(s, 'ab').done, 0);
  assert.equal(run(s, 'bcdab').done, 4);
  const { t } = run(s, 'bcd');
  assert.ok(t.open(s.lines[0]));
  t.back();
  t.back();
  assert.ok(!t.open(s.lines[0]), 'et se referme si l’on revient en arrière');
});

test('d’une jumelle à l’autre', () => {
  const s = tiny({ at: 'a10,10 b90,10 c90,90 d10,90 e50,50', lines: 'a-b c-d-e', twins: 'bc' });
  const { t, done } = run(s, 'abde');
  assert.equal(done, 3);
  assert.ok(t.done);
});

test('à l’heure dite, il faut être sur l’étoile', () => {
  const s = tiny({ hours: 'c2' });
  assert.equal(run(s, 'abcda').done, 4);
  assert.equal(run(s, 'bcda').done, 1, 'au second trait, d est refusée');
});

test('dans le miroir, un trait en fait deux', () => {
  const s = readSky({ id: 'x', name: 'x', text: 'x', mirror: true, at: 'a50,10 b20,40 c50,90', lines: 'a-b-c' });
  assert.equal(s.stars.length, 4);
  const t = new Trace(s);
  assert.equal(t.most, 2);
  t.begin(s.of.a);
  t.go(t.ways()[0]);
  assert.equal(s.stars[t.other][0], 100 - s.stars[t.at][0]);
  assert.equal([...t.used].reduce((a, b) => a + b, 0), 2);
  t.back();
  assert.equal([...t.used].reduce((a, b) => a + b, 0), 0);
});

test('revenir en arrière défait tout, jusqu’au départ', () => {
  for (const id of ['souris', 'reveil', 'masque', 'saturne']) {
    const sky = skyOf(id);
    const { start, path } = solve(new Trace(sky));
    const t = new Trace(sky);
    t.begin(start);
    const marks = [t.mark()];
    for (const w of path) {
      t.go(w);
      marks.push(t.mark());
    }
    while (t.steps) {
      assert.equal(t.mark(), marks.pop(), id);
      t.back();
    }
    t.back();
    assert.equal(t.at, -1);
    assert.ok(t.seen.every((n) => n === 0) && t.used.every((n) => n === 0), id);
  }
});

test('aux flèches, on vise chaque étoile et on prend chaque trait', () => {
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const sky of [...SKY_IDS.map(skyOf), ...[1, 2, 3, 4, 5, 6].map((n) => chanceSky(n * 31, n % 3))]) {
    const { stars } = sky;
    const seen = new Set([0]);
    for (const i of seen) for (const d of dirs) seen.add(aimed(stars, i, d, null, i));
    assert.equal(seen.size, stars.length, `${sky.id} : une étoile hors d’atteinte`);
    const t = new Trace(sky);
    stars.forEach((_, i) => {
      const ways = t.around(i).map((w) => w.to);
      const hit = new Set();
      for (const d of dirs) for (let k = 0, was = -1; k < ways.length; k++) hit.add(was = aimed(stars, i, d, ways, was));
      for (const to of ways) assert.ok(hit.has(to), `${sky.id} : de ${i} à ${to}`);
    });
  }
  assert.equal(aimed([[50, 50], [50, 90]], 0, [0, -1], [1], -1), -1, 'rien de ce côté');
});

test('un ciel au hasard a toujours un chemin, et la même graine le même ciel', () => {
  const kinds = new Set();
  for (let size = 0; size < 3; size++) {
    for (let seed = 1; seed <= 60; seed++) {
      const sky = chanceSky(seed * 7919, size);
      assert.ok(solve(new Trace(sky)), `${size} ${seed}`);
      assert.ok(sky.stars.length > 4 && sky.stars.every(([x, y]) => x > 0 && x < 100 && y > 0 && y < 100));
      sky.kinds.forEach((k) => kinds.add(k));
    }
  }
  assert.deepEqual([...kinds].sort(), [...KINDS].sort());
  assert.deepEqual(chanceSky(42, 2), chanceSky(42, 2));
  assert.notDeepEqual(chanceSky(42, 1).stars, chanceSky(43, 1).stars);
});

test('la sauvegarde garde le meilleur des deux appareils', () => {
  const one = complete({ at: 1, voute: { faits: { barque: 1, ancre: 2 }, hasard: 3, jour: '2026-12-23' } });
  const two = complete({ at: 2, voute: { faits: { barque: 2 }, hasard: 5, jour: '2026-12-24' } });
  const out = merge(one, two, null);
  assert.deepEqual(out.voute, { faits: { ancre: 2, barque: 2 }, hasard: 5, jour: '2026-12-24' });
  assert.equal(traced(out.voute), 2);
  assert.equal(traced(complete({}).voute), 0);
});

test('celles qui sont tracées restent au ciel de leur mer', () => {
  const faits = { barque: 2, crabe: 1, ancre: 1, phare: 0 };
  assert.deepEqual(marksOf('cap', faits), ['ancre', 'barque']);
  assert.deepEqual(marksOf('ys', faits), []);
  for (const sea of SEA_IDS) {
    const ids = skiesOf(sea);
    const { position, uv, seed } = markShape(ids, sea);
    const many = ids.reduce((sum, id) => sum + skyOf(id).lines.length + skyOf(id).stars.length, 0) * 6;
    assert.deepEqual([position.length, uv.length, seed.length], [many * 3, many * 2, many]);
    assert.ok(position.every(Number.isFinite));
    assert.ok(position.every((v, i) => i % 3 !== 1 || v > 60), 'au-dessus de l’horizon');
  }
  assert.equal(markShape([]).seed.length, 0);
});
