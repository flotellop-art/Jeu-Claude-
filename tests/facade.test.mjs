import test from 'node:test';
import assert from 'node:assert/strict';
import { AROUND, COLS, POTS, ROBES_MOST, ROWS, SHAFT, STENCILS, TOOLS, bareRobe, blankRobe, centre, coatFrom, dab, drawRobe, gridOf, plainRobe, reach, readRobe, readRobes, robeSwatch, rowsOf, touched } from '../js/facade.js';
import { COATS, coatOf, earned, swatch } from '../js/paint.js';
import { island } from '../js/models.js';
import { complete, saved } from '../js/save.js';
import { merge } from '../js/merge.js';
import { pack, unpack } from '../js/transfer.js';

const at = (k, i) => k * COLS + i;
// Un regard posé sur un point, depuis `far` unités vers l'extérieur.
const look = ([x, y, z], far = 20, up = 1) => {
  const r = Math.hypot(x, z) || 1;
  const o = { x: x + (x / r) * far, y: y + up, z: z + (z / r) * far };
  return [o, { x: x - o.x, y: y - o.y, z: z - o.z }];
};

test('chaque carreau se vise, de près comme de loin', () => {
  for (const far of [6, 30]) for (let k = 0; k < ROWS - 1; k++) for (let i = 0; i < COLS; i++) assert.deepEqual(touched(...look(centre(k, i), far, 0.4)), { k, i }, `${k} ${i} à ${far}`);
});

test('le toit se touche, la lanterne, le socle et le large non', () => {
  const top = SHAFT.y0 + SHAFT.h;
  assert.deepEqual(touched(...look([0.6, top + 3.1, 0.6])), { roof: true });
  for (const p of [[1.2, top + 1.6, 0], [2, 3, 1], [0, 1, 0]]) assert.equal(touched(...look(p, 20, 0)), null);
  assert.equal(touched({ x: 20, y: 8, z: 0 }, { x: -1, y: 0, z: 0.4 }), null);
  assert.equal(touched({ x: 20, y: 8, z: 0 }, { x: 1, y: 0, z: 0 }), null, 'dans le dos');
  assert.equal(touched({ x: 0, y: 30, z: 0 }, { x: 0, y: -1, z: 0 }), null, 'à la verticale');
});

test('chaque outil touche ce qu’il doit, et rien ne sort de la tour', () => {
  const grid = new Uint8Array(ROWS * COLS);
  const n = (kit, k = 12, i = 5) => reach(kit, k, i, grid).length;
  assert.equal(n({ tool: 'pinceau' }), 1);
  assert.equal(n({ tool: 'rouleau' }), 9);
  assert.equal(n({ tool: 'rouleau' }, 0, 0), 6, 'au pied, trois carreaux de moins');
  assert.equal(n({ tool: 'anneau', around: 4 }), COLS);
  assert.equal(n({ tool: 'seau' }), ROWS * COLS);
  assert.equal(n({ tool: 'pinceau', around: 6 }), 6);
  for (const tool of Object.keys(TOOLS)) for (const around of AROUND) for (const s of STENCILS) for (const k of [0, 12, ROWS - 1]) {
    const cells = reach({ tool, around, stencil: s.id }, k, 23, grid);
    assert.equal(new Set(cells).size, cells.length);
    assert.ok(cells.every((c) => c >= 0 && c < ROWS * COLS));
  }
  assert.ok(AROUND.every((a) => COLS % a === 0));
});

test('le seau s’arrête aux autres couleurs, mais fait le tour', () => {
  const grid = new Uint8Array(ROWS * COLS);
  dab(grid, reach({ tool: 'anneau' }, 10, 0, grid), 4);
  assert.equal(reach({ tool: 'seau' }, 3, 0, grid).length, 10 * COLS);
  assert.equal(reach({ tool: 'seau' }, 10, 7, grid).length, COLS);
  for (let k = 0; k < 10; k++) for (const i of [4, 15]) grid[at(k, i)] = 7;
  assert.equal(reach({ tool: 'seau' }, 0, 0, grid).length, 10 * (COLS - 12), 'en passant par l’autre côté');
  assert.deepEqual(dab(grid, [at(0, 4), at(0, 5)], 7), [at(0, 5)], 'on ne rend que ce qui change');
});

test('un pochoir se lit à l’endroit depuis la mer', () => {
  // Le phare pèse plus en bas ; la lune ouvre son croissant vers la droite de qui regarde.
  const cells = (id) => reach({ tool: 'pochoir', stencil: id }, 13, 12, null).map((n) => [Math.floor(n / COLS), n % COLS]);
  const boat = cells('voilier');
  const low = Math.min(...boat.map(([k]) => k));
  assert.ok(boat.filter(([k]) => k <= low + 1).length > boat.length / 2);
  const moon = cells('lune');
  const mid = moon.filter(([k]) => k === 13).map(([, i]) => i);
  const all = moon.map(([, i]) => i);
  assert.equal(Math.max(...mid), Math.max(...all), 'le dos de la lune est à gauche, du côté des grands numéros');
  for (const s of STENCILS) assert.ok(s.lines.every((l) => l.length === s.wide), s.id);
});

test('une robe se garde, voyage par un code, et refuse ce qui n’est pas de la peinture', async () => {
  const robe = drawRobe(5, 'rabc', 'Ma tour');
  assert.deepEqual(rowsOf(gridOf(robe.rows)), robe.rows);
  assert.deepEqual(readRobe(JSON.parse(JSON.stringify(robe))), robe);
  const code = await pack(bareRobe(robe), 'ROBE1');
  assert.ok(code.length < 700, `${code.length} signes`);
  assert.deepEqual(bareRobe(readRobe(await unpack(`Regarde !\n${code} à bientôt`, 'ROBE1'))), bareRobe(robe));
  for (const bad of [null, 3, {}, { rows: [] }, { rows: robe.rows.slice(1) }, { rows: robe.rows.map(() => 'z'.repeat(COLS)) }, { rows: robe.rows.map((r) => r.slice(1)) }]) assert.equal(readRobe(bad), null);
  const odd = readRobe({ rows: robe.rows, name: '<b>`Oh</b>', cap: 99, id: '../x' });
  assert.equal(odd.name, 'bOh/b');
  assert.equal(odd.cap, 4);
  assert.match(odd.id, /^r\d+$/);
});

test('la garde-robe : douze au plus, sans doublon, et chacune se porte', () => {
  const list = readRobes([...Array(15)].map((_, i) => drawRobe(i, 'rsame', `Robe ${i}`)));
  assert.equal(list.length, ROBES_MOST);
  assert.equal(new Set(list.map((r) => r.id)).size, ROBES_MOST);
  assert.ok(!COATS.some((c) => list.some((r) => r.id === c.id)));
  saved().robes = list;
  const coat = coatOf(list[3].id);
  assert.equal(coat.name, 'Robe 3');
  assert.ok(earned(coat, saved()));
  assert.ok(!/undefined|NaN/.test(swatch(coat)));
  const hull = island('cap', coat);
  assert.ok(hull.userData.skin > 0);
  const paint = hull.getAttribute('color').array;
  assert.ok(paint.length >= (hull.userData.skin + ROWS * COLS * 6) * 3 && paint.every(Number.isFinite));
  saved().robes = [];
  assert.equal(coatOf(list[3].id).id, 'mer', 'une robe jetée rend ses couleurs au pays');
});

test('au hasard : toujours une robe entière, d’au moins deux couleurs le plus souvent', () => {
  let plain = 0;
  for (let s = 0; s < 400; s++) {
    const robe = drawRobe(s, 'r1', 'x');
    assert.ok(readRobe(robe), s);
    assert.ok(POTS[robe.cap]);
    if (plainRobe(robe)) plain++;
    assert.ok(!/undefined|NaN/.test(robeSwatch(robe)));
    assert.equal(coatFrom(robe).cap.length, 3);
  }
  assert.ok(plain < 4, `${plain} tours unies`);
  assert.ok(plainRobe(blankRobe('r1', 'x')));
});

test('deux appareils : on garde les robes des deux, et la dernière main l’emporte', () => {
  const [a, b, c] = [1, 2, 3].map((s) => drawRobe(s, `r${s}`, `Robe ${s}`));
  const base = complete({ robes: [a], at: 1 });
  const here = complete({ robes: [{ ...a, name: 'Reprise' }, b], at: 5, paint: { coat: 'r1' } });
  const there = complete({ robes: [a, c], at: 9 });
  const both = merge(here, there, base);
  assert.deepEqual(both.robes.map((r) => r.name).sort(), ['Reprise', 'Robe 2', 'Robe 3']);
  assert.equal(both.paint.coat, 'r1');
  assert.deepEqual(complete({}).robes, []);
});
