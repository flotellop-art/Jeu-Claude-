import test from 'node:test';
import assert from 'node:assert/strict';
import { Cloud } from '../js/cloud.js';
import { merge } from '../js/merge.js';
import { adopt, complete, game, save, saved } from '../js/save.js';
import { MODELS, bare, readPlan } from '../js/plans.js';

const run = (night, more) => ({ seed: 9, sea: 'cap', night, lives: 3, owned: ['lentille'], stats: { saved: 20 }, trail: ['p'], ...more });
const save0 = (f, at = 0) => {
  const d = complete({ at });
  f?.(d);
  return complete(JSON.parse(JSON.stringify(d)));
};

test('réunir deux parties garde ce que chacune a gagné', () => {
  const a = save0((d) => {
    Object.assign(d.seas.cap, { best: 5000, won: 1, saved: 90 });
    d.feats.port = '2026-12-23';
    d.fleet.Marguerite = { saved: 3, lost: 1 };
    d.totals.runs = 9;
    d.trials.trois = { stars: 2, best: 1 };
    d.trials.passe = { stars: 3, best: 41.5 };
  }, 10);
  const b = save0((d) => {
    Object.assign(d.seas.cap, { best: 900, saved: 120 });
    Object.assign(d.seas.feu, { best: 700, night: 3 });
    d.feats.port = '2026-12-20';
    d.feats.sirene = '2026-12-21';
    d.fleet.Marguerite = { saved: 2, lost: 4 };
    d.letters.cap = 4;
    d.trials.trois = { stars: 3, best: 2 };
    d.trials.passe = { stars: 3, best: 39 };
  }, 20);
  for (const m of [merge(a, b), merge(b, a)]) {
    assert.deepEqual([m.seas.cap.best, m.seas.cap.won, m.seas.cap.saved, m.seas.feu.best, m.seas.feu.night], [5000, 1, 120, 700, 3]);
    assert.deepEqual(m.feats, { port: '2026-12-20', sirene: '2026-12-21' });
    assert.deepEqual(m.fleet.Marguerite, { saved: 3, lost: 4 });
    assert.deepEqual([m.totals.runs, m.letters.cap, m.at], [9, 4, 20]);
    assert.equal(m.trials.trois.stars, 3);
    assert.equal(m.trials.passe.best, 39);
  }
  assert.equal(game(merge(a, b)), game(merge(b, a)), 'les deux appareils arrivent à la même partie');
  assert.equal(game(merge(merge(a, b), b, b)), game(merge(a, b)), 'recommencer ne change rien');
});

test('la partie en cours suit l’appareil où l’on a joué', () => {
  const base = save0((d) => (d.seas.cap.run = run(3)), 10);
  const done = save0((d) => (d.seas.cap.run = null), 30);
  const still = save0((d) => { d.seas.cap.run = run(3); d.duo.run = run(2); }, 40);
  // Finie là-bas, inchangée ici : elle est finie, même si l'on a joué à autre chose depuis.
  for (const m of [merge(still, done, base), merge(done, still, base)]) {
    assert.equal(m.seas.cap.run, null);
    assert.equal(m.duo.run.night, 2);
  }
  // Un appareil neuf ne connaît rien : il prend tout.
  assert.equal(merge(save0(), base).seas.cap.run.night, 3);
  // Jouée des deux côtés : la plus avancée, puis la plus récente.
  const far = save0((d) => (d.seas.cap.run = run(6)), 20);
  const near = save0((d) => (d.seas.cap.run = run(1, { seed: 4 })), 50);
  for (const m of [merge(far, near, base), merge(near, far, base)]) assert.equal(m.seas.cap.run.night, 6);
  const late = save0((d) => (d.seas.cap.run = run(6, { seed: 5 })), 60);
  for (const m of [merge(far, late, base), merge(late, far, base)]) assert.equal(m.seas.cap.run.seed, 5);
});

test('un choix suit celui qui l’a changé, le défi du jour garde sa série', () => {
  const base = save0(null, 5);
  const a = save0((d) => { d.keeper = 'nour'; d.daily = { day: '2026-12-23', best: 900, streak: 4 }; }, 10);
  const b = save0((d) => { d.sea = 'glace'; d.paint.light = 'or'; d.daily = { day: '2026-12-24', best: 300, streak: 1 }; }, 20);
  for (const m of [merge(a, b, base), merge(b, a, base)]) {
    assert.deepEqual([m.keeper, m.sea, m.paint.light], ['nour', 'glace', 'or']);
    assert.deepEqual(m.daily, { day: '2026-12-24', best: 300, streak: 5 });
  }
});

test('les mers dessinées s’ajoutent, et une mer jetée ne revient pas', () => {
  const [p, q, r] = MODELS.slice(0, 3).map((m) => readPlan(bare(m)));
  const names = (d) => d.plans.map((x) => x.name).sort();
  const base = save0((d) => (d.plans = [p, q]), 5);
  const a = save0((d) => (d.plans = [{ ...p, stars: 2 }]), 10); // q jetée ici, p gagnée
  const b = save0((d) => (d.plans = [r, p, q]), 20); // r dessinée là-bas
  for (const m of [merge(a, b, base), merge(b, a, base)]) {
    assert.deepEqual(names(m), [p.name, r.name].sort());
    assert.equal(m.plans.find((x) => x.name === p.name).stars, 2);
  }
  assert.deepEqual(names(merge(a, b)), [p.name, q.name, r.name].sort(), 'sans passé commun, on ne jette rien');
});

// Un nuage de papier : un document partagé, et une mémoire par appareil.
const sky = () => {
  const box = { data: null, writes: 0, down: false };
  const doc = {
    async get() {
      if (box.down) throw new Error('unavailable');
      return { exists: !!box.data, data: () => box.data, metadata: { fromCache: false } };
    },
    async set(v) {
      if (box.down) throw new Error('unavailable');
      box.writes++;
      box.data = structuredClone(v);
    },
  };
  box.claude = { use: async (name) => (name === 'user' ? { id: async () => 'u1' } : { doc: (path) => (assert.equal(path, 'data/users/u1/partie'), doc) }) };
  return box;
};
const memory = () => {
  const kept = {};
  return { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) };
};
const device = (state = {}) => {
  const it = { free: true, taken: 0, settings: null };
  it.cloud = new Cloud({ wait: 1e6, rest: 1e6, store: memory(), free: () => it.free, take: (raw, settings) => { it.taken++; it.settings = settings; adopt(raw); } });
  let own = complete(state);
  // Un seul module de sauvegarde pour deux appareils : on glisse celle de l'appareil qui joue.
  it.play = async (f) => {
    adopt(own);
    await f(saved(), it.cloud);
    own = complete(JSON.parse(JSON.stringify(saved())));
    clearTimeout(it.cloud.timer);
  };
  return it;
};

test('du téléphone à l’ordinateur, et retour', async () => {
  const box = sky();
  const [phone, desk] = [device(), device()];
  await phone.play(async (d, cloud) => {
    await cloud.open(box.claude);
    assert.equal(box.writes, 0, 'pas encore joué');
    d.totals.runs = 1;
    d.seas.cap.best = 4200;
    d.seas.cap.run = run(4);
    d.settings.musique = false;
    save();
    await cloud.sync();
  });
  assert.equal(box.writes, 1);
  await desk.play(async (_, cloud) => {
    await cloud.open(box.claude);
    assert.equal(saved().seas.cap.best, 4200);
    assert.equal(saved().seas.cap.run.night, 4);
    assert.equal(desk.settings.musique, false);
    assert.equal(box.writes, 1, 'rien de neuf à dire');
    saved().seas.cap.run = null;
    saved().seas.cap.won = 1;
    save();
    await cloud.sync();
  });
  await phone.play(async (_, cloud) => {
    phone.free = false; // une nuit est en cours : la partie ne change pas sous les doigts
    await cloud.sync();
    assert.equal(saved().seas.cap.won, 0);
    phone.free = true;
    await cloud.sync();
    assert.deepEqual([saved().seas.cap.won, saved().seas.cap.run], [1, null]);
    const { writes } = box;
    await cloud.sync();
    await cloud.sync();
    assert.equal(box.writes, writes);
  });
});

test('sans compte, sans réseau ou avec un document abîmé, le jeu continue', async () => {
  for (const claude of [undefined, {}, { use: async () => null }, { use: async () => { throw new Error('non'); } }]) {
    const alone = device();
    await alone.play(async (_, cloud) => {
      await cloud.open(claude);
      assert.equal(cloud.on, false);
      await cloud.sync();
    });
  }
  const box = sky();
  const it = device();
  await it.play(async (d, cloud) => {
    box.down = true;
    d.totals.runs = 3;
    save();
    await cloud.open(box.claude);
    assert.equal(cloud.on, true);
    assert.equal(box.writes, 0);
    box.down = false;
    box.data = { save: '{"seas":', settings: 7 };
    await cloud.sync();
    assert.equal(saved().totals.runs, 3);
    assert.equal(box.data.save, '{"seas":', 'on n’écrase pas ce qu’on n’a pas su lire');
  });
});
