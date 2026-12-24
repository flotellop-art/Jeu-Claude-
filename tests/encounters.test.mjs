// « Les rencontres du large » : leur place sur la route, ce qu'elles demandent, et ce qu'elles rapportent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Night } from '../js/sim.js';
import { CALLS, CROSSINGS, CROSSING_IDS, HULL, LONG, WIDE } from '../js/helm.js';
import { KINDS, hullsOf, linerOf, meetsOf } from '../js/encounters.js';
import { setOff } from '../js/haul.js';
import { routeOf } from '../js/dayroute.js';
import { KEEPERS } from '../js/keepers.js';
import { SEA_IDS } from '../js/seas.js';
import { captionOf } from '../js/captions.js';
import { makeHelm } from '../js/crossing.js';
import { along } from '../js/channel.js';
import { dist } from '../js/space.js';
import { modsFrom } from '../js/upgrades.js';
import { makeHelmBot } from '../tools/bot.mjs';

const DT = 1 / 60;
const STILL = { x: 0, y: 0, held: true, flash: false };
const night = (sea, helm, lives = HULL) => new Night({ seed: 7, night: 7, sea, mods: { ...modsFrom([], KEEPERS.rosalie), flashMax: CALLS }, lives, flash: CALLS, tale: 'barre', helm: { sea, ...helm }, maxLives: HULL, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } });
// Une étape où cette rencontre attend. `k` : une graine parmi d'autres.
function leg(kind, sea = 'cap', k = 0, hull = HULL) {
  let seed = 50 + k * 17;
  while (meetsOf({ seed, leg: 2 })[0] !== kind) seed++;
  return night(sea, { haul: { ...setOff(SEA_IDS, seed), sea, leg: 2, hull } }, hull);
}
// Seul avec elle : plus rien d'autre sur la route.
function alone(kind, before, hull) {
  const n = leg(kind, 'cap', 0, hull);
  const { helm } = n;
  const [m] = helm.meets;
  n.reefs.length = 0;
  Object.assign(helm, { scenes: [], buoys: [], s: m.s - before });
  const p = along(helm.path, helm.s);
  Object.assign(helm.ship, { x: p.x, y: p.y, h: p.h, v: 10 });
  helm.light.s = helm.s + 11;
  Object.assign(helm.light, along(helm.path, helm.light.s));
  return { n, helm, m };
}
function run(n, time, drive = () => STILL) {
  const seen = [];
  for (let t = 0; t < time && !n.over; t += DT) {
    n.step(DT, { ...STILL, ...drive(n) });
    seen.push(...n.takeEvents());
  }
  return seen;
}
const names = (seen) => seen.map((e) => e.type);
// Tient le cap vers un point.
const aim = (at) => (n) => {
  const { ship } = n.helm;
  const p = at(n);
  const want = Math.atan2(p.y - ship.y, p.x - ship.x) - ship.h;
  return { x: Math.max(-1, Math.min(1, Math.atan2(Math.sin(want), Math.cos(want)) * 2)) };
};

test('les quatre rencontres passent avant de revenir, et jamais dans une traversée ordinaire', () => {
  for (const seed of [1, 22, 333]) {
    assert.deepEqual(meetsOf({ seed, leg: 0 }), []);
    assert.deepEqual([1, 2, 3, 4].map((k) => meetsOf({ seed, leg: k })[0]).sort(), [...KINDS].sort());
    const pair = meetsOf({ seed, leg: 11 });
    assert.equal(new Set(pair).size, 2);
  }
  for (const sea of CROSSING_IDS) assert.deepEqual(night(sea, {}).helm.meets, []);
  const route = routeOf('2026-12-24');
  assert.equal(night(route.sea, { route }).helm.meets.length, 2);
});

test('chacune a sa place, la même à chaque fois, et personne ne traverse un rocher', () => {
  for (const sea of CROSSING_IDS) for (const kind of KINDS) {
    let found = 0;
    for (let k = 0; k < 3; k++) {
      const n = leg(kind, sea, k);
      assert.deepEqual(n.helm.meets, leg(kind, sea, k).helm.meets);
      const [m] = n.helm.meets;
      if (!m) continue;
      found++;
      assert.ok(m.s > 110 && m.s < n.helm.path.length - 75, `${sea} ${kind}`);
      if (kind === 'geant') for (const r of n.reefs) assert.ok(Math.abs(r.y - m.y) > m.liner.beam + r.r, `${sea} : un rocher dans la coque`);
      if (kind === 'naufrage') {
        assert.ok(Math.abs(m.x) < WIDE - 4);
        for (const r of n.reefs) assert.ok(dist(r, m) > r.r + 6, `${sea} : un rocher sur le radeau`);
      }
    }
    assert.ok(found > 0, `${sea} : aucune place pour ${kind}`);
  }
});

test('le géant coupe la route : tout droit, on le heurte ; derrière lui, son sillage nous lance', () => {
  const { n } = alone('geant', 100);
  const seen = run(n, 12, aim(() => along(n.helm.path, n.helm.s + 10)));
  assert.ok(names(seen).includes('geant'));
  assert.ok(seen.some((e) => e.type === 'choc' && e.cause === 'geant'));
  assert.ok(!names(seen).includes('sillage'));
  const { n: b, helm, m } = alone('geant', 100);
  const past = run(b, 12, aim(() => (helm.ship.y > m.y + 2 ? { x: m.door + (m.state === 'la' ? Math.min(0, (m.x - m.door) * m.side) * m.side : 0) - m.side * 15, y: m.y } : { x: helm.ship.x, y: 0 })));
  assert.ok(!names(past).includes('choc'), 'il fallait passer derrière');
  assert.ok(past.some((e) => e.type === 'sillage' && !e.bold));
  assert.equal(hullsOf({ meets: [] }).length, 0);
});

test('la coque du géant n’a pas de trou où se glisser', () => {
  for (const sea of SEA_IDS) {
    const liner = linerOf(sea);
    const walls = hullsOf({ meets: [{ kind: 'geant', state: 'la', x: 0, y: 0, side: 1, v: 8, liner }] });
    for (let i = 1; i < walls.length; i++) assert.ok(walls[i].x - walls[i - 1].x < liner.beam * 1.5, sea);
    assert.ok(Math.abs(walls.at(-1).x + liner.beam - liner.half) < liner.beam * 0.5, sea);
  }
});

test('le naufragé monte à bord et rend service : la coque, sinon la corne, sinon un élan', () => {
  for (const [lives, flash, gift] of [[2, 2, 'coque'], [3, 1, 'corne'], [3, 2, 'elan']]) {
    const { n, helm, m } = alone('naufrage', 60, lives);
    n.flash = flash;
    const got = run(n, 9, aim(() => m)).find((e) => e.type === 'repeche');
    assert.equal(got?.gift, gift);
    assert.equal(n.lives, HULL);
    assert.equal(n.flash, CALLS);
    assert.ok(helm.guest);
    assert.equal(helm.meets.length, 0);
  }
  const { n, helm, m } = alone('naufrage', 60);
  const far = run(n, 9, aim(() => ({ x: along(helm.path, helm.s + 14).x + Math.sign(along(helm.path, m.s).x - m.x) * 5, y: along(helm.path, helm.s + 14).y })));
  assert.ok(names(far).includes('fusee') && names(far).includes('tantpis') && !helm.guest);
});

test('dans le sillage de la baleine, on file ; elle remercie qui l’a suivie', () => {
  const { n, helm } = alone('baleine', 30);
  n.flash = 1;
  let quick = 0;
  const seen = run(n, 16, (now) => {
    const m = helm.meets[0];
    quick = Math.max(quick, helm.ship.v);
    return aim(() => m?.trail.find((p) => p.y < helm.ship.y - 7) ?? along(helm.path, helm.s + 12))(now);
  });
  assert.ok(quick > 12.5, `${quick}`);
  assert.ok(seen.some((e) => e.type === 'merci' && e.gift === 'corne'));
  assert.equal(n.flash, CALLS);
  const { n: b } = alone('baleine', 30);
  b.helm.ship.x += 20;
  const lost = run(b, 24, () => ({ x: 0 }));
  assert.ok(!lost.some((e) => e.type === 'merci' && e.gift));
});

test('le contrebandier se rattrape, et la lumière le ralentit', () => {
  const { n, helm } = alone('filou', 30);
  n.flash = 0;
  const seen = run(n, 24, (now) => aim(() => (helm.meets[0]?.state === 'la' ? helm.meets[0] : along(helm.path, helm.s + 12)))(now));
  assert.ok(seen.some((e) => e.type === 'rattrape' && e.gift === 'corne'), names(seen).join(' '));
  assert.equal(n.flash, 1);
  assert.equal(helm.meets.length, 0);
});

test('chaque rencontre se dit à l’écran et dans les sons écrits', () => {
  const said = [];
  const app = { saved: () => ({ seen: {} }), run: { sea: 'ciel' }, world: { project: () => ({ x: 0, y: 0 }) }, ui: { hint: (t) => said.push(t), float: (t) => said.push(t) } };
  const helm = makeHelm(app);
  const events = [['geant'], ['sillage', { bold: true }], ['sillage', { bold: false }], ['fusee'], ['repeche', { gift: 'coque' }], ['tantpis'], ['geyser'], ['merci', { gift: 'corne' }], ['filou'], ['rattrape', { gift: 'elan' }], ['echappe']];
  for (const [type, more] of events) {
    const before = said.length;
    const e = { type, x: 0, y: 0, ...more };
    assert.ok(helm.react(e, { helm: { ship: { x: 0 } } }));
    assert.ok(said.length > before, type);
    const line = captionOf(e, null);
    assert.ok(line && line.text.length <= 32, `${type} : ${line?.text}`);
  }
  assert.ok(said.every((t) => t && !/undefined|['"]/.test(t)), said.join('\n'));
});

test('un robot attentif mène ces étapes au port dans les neuf mers', () => {
  for (const [i, sea] of SEA_IDS.entries()) {
    let home = 0;
    for (const k of [i % 4, (i + 2) % 4]) {
      const kind = KINDS[k];
      const n = leg(kind, sea, k);
      const bot = makeHelmBot({ sight: 40, lag: 0.12, seed: k });
      while (!n.over && n.time < 130) n.step(1 / 30, bot(n, 1 / 30));
      assert.ok(n.over, `${sea} ${kind} : ne finit pas`);
      home += n.over === 'aube';
    }
    assert.ok(home > 0, `${sea} : aucun au port`);
  }
});
