import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, MAX_LIVES, boundsFor } from '../js/sim.js';
import { ARTS, ANCHOR_TIME, BLAZE_TIME, NET_TIME, SERVICE, armed, artChosen, artOpen, learned, netted } from '../js/arts.js';
import { KEEPERS, KEEPER_IDS } from '../js/keepers.js';
import { modsFrom } from '../js/upgrades.js';
import { ICONS, POWERS } from '../js/icons.js';
import { captionOf } from '../js/captions.js';
import { FEATS, Tracker } from '../js/feats.js';
import { NightLog } from '../js/nightlog.js';
import { Reel } from '../js/reel.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { SEA_IDS } from '../js/seas.js';
import { makeBot, playNight } from '../tools/bot.mjs';

const make = (over = {}) => new Night({ seed: 1, night: 1, art: true, mods: modsFrom([], KEEPERS[over.keeper ?? 'rosalie']), lives: MAX_LIVES, maxLives: MAX_LIVES, bounds: boundsFor(0.56), ...over });
// Une mer vide, où rien n'arrive de lui-même.
const calm = (keeper, over) => {
  const n = make({ keeper, ...over });
  n.queue = [{ at: 1e6, type: 'barque' }];
  n.plan.cap = 0;
  n.foeQueue = [];
  n.reefs = [];
  return n;
};
const at = (x, y, held = false, flash = false) => ({ x, y, held, flash });
const run = (n, seconds, input = at(0, 0)) => {
  const events = [];
  for (let i = 0; i < seconds / STEP; i++) {
    n.step(STEP, input);
    events.push(...n.takeEvents());
  }
  return events;
};
const put = (n, type, x, y, h = 0) => Object.assign(n.spawnShip(type), { x, y, h, entered: true });
const foe = (n, type, x, y) => {
  n.spawnFoe(type);
  return Object.assign(n.foes.at(-1), { x, y });
};
// La lumière est déjà là où on la veut, puis on presse le bouton.
const cast = (n, x = 0, y = -40) => {
  run(n, 1.5, at(x, y, true));
  n.flash = 1;
  n.step(STEP, at(x, y, true, true));
  return n.takeEvents();
};

test('six gardiens, six seconds pouvoirs, chacun avec ses images et ses mots', () => {
  assert.deepEqual(Object.keys(ARTS), KEEPER_IDS);
  const night = make();
  for (const id of KEEPER_IDS) {
    const { icon, power, text, tip } = ARTS[id];
    assert.ok(ICONS[icon] && POWERS[icon], icon);
    assert.ok(captionOf({ type: 'eclat', icon }, night).text.length <= 32, icon);
    for (const words of [power, text, tip]) assert.ok(words && !/['"]/.test(words), words);
    assert.notEqual(power, KEEPERS[id].power);
    assert.equal(armed(id, true).power, power);
    assert.equal(armed(id, false), KEEPERS[id]);
    assert.equal(armed(id, true).mods, KEEPERS[id].mods, 'le caractère du gardien ne change pas');
  }
  assert.equal(new Set(KEEPER_IDS.flatMap((id) => [KEEPERS[id].icon, ARTS[id].icon])).size, 12);
});

test('on l’apprend en ramenant des navires, et il faut encore le choisir', () => {
  const data = complete({ served: { nour: SERVICE - 1 } });
  assert.ok(!learned('nour', data) && !artOpen('nour', data));
  data.arts.nour = true;
  assert.ok(!artChosen('nour', data), 'pas encore appris');
  data.served.nour++;
  assert.ok(artChosen('nour', data));
  data.arts.nour = false;
  assert.ok(artOpen('nour', data) && !artChosen('nour', data));
  assert.ok(!learned('constructor', data));
  // D'un appareil à l'autre : le plus long métier, et le dernier choix.
  const base = complete({ served: { yse: 10 } });
  const both = merge(complete({ served: { yse: 70, nour: 4 }, arts: { yse: true }, at: 2 }), complete({ served: { yse: 12, corbin: 3 }, at: 1 }), base);
  assert.deepEqual([both.served, both.arts], [{ yse: 70, nour: 4, corbin: 3 }, { yse: true }]);
});

test('Grand feu : la lumière s’élargit, puis retombe', () => {
  const n = calm('rosalie');
  run(n, 1, at(0, -40, true));
  const { R } = n.beam;
  cast(n);
  run(n, 1, at(0, -40, true));
  assert.ok(n.beam.R > R * 1.6 && n.busy, `${R} → ${n.beam.R}`);
  run(n, BLAZE_TIME, at(0, -40, true));
  assert.ok(Math.abs(n.beam.R - R) < 0.1 && !n.busy);
});

test('Mouillage : plus rien n’avance, mais la lumière tourne encore les navires', () => {
  const n = calm('anselme');
  const [dark, lit] = [put(n, 'barque', -30, -50, 0), put(n, 'voilier', 0, -50, 0)];
  n.addReef(-10, -50, 3);
  cast(n, 0, -58);
  Object.assign(lit, { x: 0, y: -52, h: 0 });
  run(n, 0.4, at(0, -58, true));
  const [x, y, h] = [dark.x, lit.y, lit.h];
  run(n, ANCHOR_TIME - 1, at(0, -58, true));
  assert.ok(Math.abs(dark.x - x) < 0.3 && Math.abs(lit.y - y) < 0.3, 'à l’ancre');
  assert.ok(lit.h < h - 0.3, `il a tourné : ${h} → ${lit.h}`);
  assert.equal(dark.danger, 99);
  run(n, 3);
  assert.ok(dark.x > x + 1, 'il repart');
  // Sur une mer vide, il ne coûte rien.
  const empty = calm('anselme');
  assert.deepEqual(cast(empty).map((e) => e.type), ['refus']);
  assert.ok(empty.flash >= 1);
});

test('Ceintures : deux navires, un choc chacun, quelle qu’en soit la cause', () => {
  const n = calm('nour');
  const ships = [[-30, -50], [30, -50], [-30, 50]].map(([x, y]) => put(n, 'barque', x, y, 0));
  ships[2].danger = 1;
  cast(n);
  assert.equal(ships.filter((s) => s.belted).length, 2);
  for (const cause of ['recif', 'tourbillon', 'ombre', 'foudre', 'sables', 'pignon', 'fantome']) {
    const m = calm('nour');
    const s = put(m, 'barque', 30, -50, 0);
    cast(m);
    m.sink(s, cause);
    assert.ok(!s.belted && s.state === 'sail' && m.lives === MAX_LIVES && m.lost === 0, cause);
    m.sink(s, cause);
    assert.equal(s.state, 'sail', 'un court abri');
    run(m, 2.2);
    m.sink(s, cause);
    assert.deepEqual([s.state, m.lives], ['sink', MAX_LIVES - 1]);
  }
  // Contre un vrai récif aussi.
  const m = calm('nour');
  put(m, 'barque', 10, -50, 0);
  m.addReef(40, -50, 4);
  cast(m, 0, 60);
  const events = run(m, 9, at(0, 60, true));
  assert.ok(events.some((e) => e.type === 'ceinture') && m.lives === MAX_LIVES);
});

test('Filet : il retient ce qui nage et le brûle deux fois plus vite', () => {
  const n = calm('barnabe');
  const [caught, free] = [foe(n, 'ombre', 0, -40), foe(n, 'ombre', 0, 60)];
  Object.assign(caught, { hp: 50 });
  Object.assign(free, { hp: 50 });
  cast(n, 0, -40);
  caught.x = 0;
  caught.y = -40;
  assert.ok(netted(n, caught) && !netted(n, free));
  const [hp, x, y] = [caught.hp, caught.x, caught.y];
  run(n, 1, at(0, -40, true));
  assert.ok(Math.abs(hp - caught.hp - 2 * n.burn) < 0.15, `${hp - caught.hp}`);
  assert.ok(Math.hypot(caught.x - x, caught.y - y) < 1.5, 'il ne va plus loin');
  run(n, NET_TIME);
  assert.equal(n.net, null);
});

test('un maître déchire le filet et s’y blesse', () => {
  const n = make({ keeper: 'barnabe', night: 7 });
  for (let i = 0; i < 60 * 90 && !(n.boss && n.boss.state !== 'dead' && !n.boss.hidden); i++) n.step(STEP, at(0, -40, true));
  assert.ok(n.boss);
  n.takeEvents();
  const { hp } = n.boss;
  n.net = { x: n.boss.x, y: n.boss.y, R: 15, t: 5 };
  n.step(STEP, at(0, 60, false));
  assert.ok(n.takeEvents().some((e) => e.type === 'dechire') && n.net === null && n.boss.hp < hp);
});

test('À rebours : le naufrage n’a pas eu lieu', () => {
  const n = calm('yse', { combo: 7 });
  const log = new NightLog(n);
  const s = put(n, 'barque', -40, -60, 0);
  const other = put(n, 'barque', -40, 60, 0);
  n.addReef(-10, -60, 4);
  const seen = [];
  for (let i = 0; i < 60 * 20 && !n.lost; i++) {
    n.step(STEP, at(0, 20));
    const events = n.takeEvents();
    log.step(n, STEP, events);
    seen.push(...events);
  }
  assert.deepEqual([s.state, n.lives, n.lost, n.combo, n.causes], ['sink', MAX_LIVES - 1, 1, 0, { recif: 1 }]);
  const raft = n.ships.find((r) => r.raft);
  assert.ok(raft);
  const [sunkAt, far] = [s.x, other.x];
  n.flash = 1;
  n.step(STEP, at(0, 20, false, true));
  const events = n.takeEvents();
  log.step(n, STEP, events);
  assert.deepEqual([s.state, n.lives, n.lost, n.combo, n.causes], ['sail', MAX_LIVES, 0, 7, {}]);
  assert.ok(s.x < sunkAt - 5 && other.x < far - 5, 'chacun est revenu en arrière');
  assert.ok(!n.ships.some((r) => r.raft && r.state === 'sail'), 'plus de canot');
  assert.deepEqual(events.filter((e) => e.type === 'repris').map((e) => [e.id, e.cause]), [[s.id, 'recif']]);
  assert.equal(log.ships.get(s.id).end, undefined);
  assert.equal(events.find((e) => e.type === 'arriere').back.length, 2);
  // Personne à ramener : il ne coûte rien.
  assert.deepEqual(cast(calm('yse')).map((e) => e.type), ['refus']);
});

test('À rebours ne va pas chercher un navire rentré, ni avant son arrivée', () => {
  const n = calm('yse');
  const s = put(n, 'barque', 0, 40, -Math.PI / 2);
  run(n, 12, at(0, 26, true));
  assert.equal(n.saved, 1);
  n.flash = 1;
  n.step(STEP, at(0, 26, true, true));
  assert.ok(n.saved === 1 && s.state !== 'sail');
});

test('Abordage : le vaisseau brise ce qu’il croise, une fois, puis s’en va', () => {
  const n = calm('corbin', { lives: 2, maxLives: 2 });
  n.addReef(0, -45, 4);
  n.addReef(40, -45, 4);
  const prey = foe(n, 'ombre', 2, -60);
  prey.hp = 50;
  const ship = put(n, 'barque', -3, -52, 0);
  const events = [...cast(n, 0, -40), ...run(n, 4, at(0, -40, true))];
  assert.equal(events.filter((e) => e.type === 'fracas').length, 1);
  assert.ok(events.some((e) => e.type === 'brule'));
  assert.equal(n.reefs.length, 1);
  assert.equal(ship.state, 'sail', 'il passe à travers les navires');
  assert.equal(n.hulk, null);
});

test('l’écho d’Ysé attend le prochain naufrage', () => {
  const n = make({ keeper: 'yse', mods: { ...modsFrom([], KEEPERS.yse), echo: true } });
  n.queue = [{ at: 1e6, type: 'barque' }];
  n.foeQueue = [];
  n.reefs = [];
  const s = put(n, 'barque', -40, -60, 0);
  run(n, 2);
  n.flash = 1;
  n.step(STEP, at(0, 20, false, true));
  if (!(n.echo > 0)) return assert.fail('pas d’écho');
  const quiet = run(n, 6);
  assert.ok(!quiet.some((e) => e.echo), 'rien à reprendre');
  n.sink(s, 'recif');
  const events = run(n, 1);
  assert.ok(events.some((e) => e.echo) && events.some((e) => e.type === 'repris') && s.state === 'sail');
});

test('une nuit entière avec chacun, dans chaque mer, se rejoue à l’identique', () => {
  const state = (n) => JSON.stringify([n.time, n.score, n.saved, n.lost, n.lives, n.over, n.ships.map((s) => [s.id, s.x, s.y, s.state]), n.foes.map((f) => [f.type, f.x, f.y])]);
  const uses = {};
  SEA_IDS.forEach((sea, k) => {
    for (const keeper of [KEEPER_IDS[k % 6], KEEPER_IDS[(k + 3) % 6]]) {
      const options = { seed: 40 + k, night: k % 2 ? 5 : 7, sea, keeper, art: true, mods: modsFrom([], KEEPERS[keeper]), lives: Math.min(3, KEEPERS[keeper].lives ?? 3), bounds: boundsFor(0.56) };
      const [reel, night, bot, input] = [new Reel(options), new Night(options), makeBot(0.7, 3), { ...at(0, 40, true), mate: at(0, 0) }];
      let used = 0;
      for (let i = 0; i < 60 * 260 && !night.over; i++) {
        const c = bot(night);
        Object.assign(input, { x: c.x, y: c.y, held: c.held, flash: !!c.flash });
        reel.shoot(STEP, input);
        night.step(STEP, input);
        const events = night.takeEvents();
        used += events.filter((e) => e.type === 'eclat').length;
        for (const s of night.ships) assert.ok(Number.isFinite(s.x + s.y + s.h), `${sea} ${keeper}`);
        assert.ok(night.lost >= 0 && night.lives <= night.maxLives);
      }
      uses[keeper] = (uses[keeper] ?? 0) + used;
      const again = reel.open();
      for (let i = 0; i < reel.n; i++) reel.play(again, i);
      assert.equal(state(again), state(night), `${sea} ${keeper}`);
    }
  });
  for (const keeper of KEEPER_IDS) assert.ok(uses[keeper] >= 2, `${keeper} : ${uses[keeper]} fois`);
});

test('cent exploits, et les leurs se gagnent', () => {
  assert.equal(FEATS.length, 100);
  const n = calm('rosalie');
  const t = new Tracker(n);
  n.blaze = 5;
  assert.deepEqual([1, 2, 3].flatMap((id) => t.see({ type: 'port', id })).filter((f) => f !== 'port'), ['pleinfeu']);
  n.blaze = 0;
  t.see({ type: 'ceinture', id: 9 });
  assert.ok(t.see({ type: 'port', id: 9 }).includes('bretelles'));
  for (let i = 0; i < 6; i++) put(n, 'barque', i * 5, -50);
  assert.ok(t.see({ type: 'eclat', icon: 'ancre' }).includes('mouillage'));
  n.net = { x: 0, y: 0, R: 10, t: 3 };
  assert.deepEqual([0, 30, 2, 5].map((x) => t.see({ type: 'brule', kind: 'ombre', x, y: 0 }).includes('coupdefilet')), [false, false, false, true]);
  n.net = null;
  n.hulk = {};
  assert.deepEqual([t.see({ type: 'fracas' }), t.see({ type: 'brule', kind: 'ombre' }), t.see({ type: 'glace' })].map((w) => w.includes('elan')), [false, false, true]);
  assert.ok(t.see({ type: 'repris' }).includes('repris'));
});

test('avec eux, une partie reste tenable', () => {
  for (const keeper of KEEPER_IDS) {
    const n = playNight(make({ seed: 9, keeper, night: 5, lives: 60, maxLives: 60 }), makeBot(0.8, 4), 600);
    assert.equal(n.over, 'aube', keeper);
  }
});
