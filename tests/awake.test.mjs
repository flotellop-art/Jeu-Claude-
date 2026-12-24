import test from 'node:test';
import assert from 'node:assert/strict';
import { makeAwake } from '../js/awake.js';

const soon = () => new Promise((done) => setTimeout(done));

function phone({ refuse = false } = {}) {
  const locks = [];
  const nav = { wakeLock: { request(kind) {
    assert.equal(kind, 'screen');
    if (refuse) { locks.push(null); return Promise.reject(new Error('batterie')); }
    const lock = { on: true, addEventListener(_, f) { this.gone = f; }, release() { this.on = false; this.gone?.(); return Promise.resolve(); } };
    locks.push(lock);
    return Promise.resolve(lock);
  } } };
  return { nav, locks, page: { hidden: false } };
}

test('l’écran reste allumé pendant la nuit, et le téléphone le reprend après', async () => {
  const { nav, page, locks } = phone();
  const awake = makeAwake(nav, page);
  awake(false);
  assert.equal(locks.length, 0);
  for (let i = 0; i < 5; i++) { awake(true); await soon(); }
  assert.equal(locks.length, 1, 'une seule demande');
  assert.ok(locks[0].on);
  awake(false);
  assert.ok(!locks[0].on);
  awake(true);
  await soon();
  assert.equal(locks.length, 2);
});

test('au retour d’une autre application, on redemande', async () => {
  const { nav, page, locks } = phone();
  const awake = makeAwake(nav, page);
  awake(true);
  await soon();
  page.hidden = true;
  locks[0].release();
  awake(true);
  await soon();
  assert.equal(locks.length, 1);
  page.hidden = false;
  awake(true);
  await soon();
  assert.equal(locks.length, 2);
  assert.ok(locks[1].on);
});

test('une nuit finie avant la réponse du téléphone ne garde rien', async () => {
  const { nav, page, locks } = phone();
  const awake = makeAwake(nav, page);
  awake(true);
  awake(false);
  await soon();
  assert.ok(!locks[0].on);
  // Et deux demandes qui se croisent ne laissent qu'un seul écran tenu.
  awake(true);
  awake(false);
  awake(true);
  await soon();
  assert.equal(locks.filter((l) => l.on).length, 1);
  awake(false);
  assert.equal(locks.filter((l) => l.on).length, 0);
});

test('sans cette fonction, ou si le téléphone refuse, le jeu n’insiste pas', async () => {
  makeAwake({}, { hidden: false })(true);
  const { nav, page, locks } = phone({ refuse: true });
  const awake = makeAwake(nav, page);
  for (let i = 0; i < 4; i++) { awake(true); await soon(); }
  assert.equal(locks.length, 1);
  awake(false);
  awake(true);
  await soon();
  assert.equal(locks.length, 2, 'la nuit suivante, on redemande une fois');
});
