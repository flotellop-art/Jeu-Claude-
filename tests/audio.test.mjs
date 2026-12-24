import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sound } from '../js/audio.js';
import { SEA_IDS } from '../js/seas.js';
import { MONSTERS } from '../js/monsters.js';
import { SCENES, THEMES, backwards } from '../js/themes.js';

// Un faux contexte audio, aussi sévère qu'un vrai : tout nombre doit être fini, toute rampe exponentielle viser plus que zéro.
function studio() {
  const ctx = { sampleRate: 8000, currentTime: 2, state: 'running', notes: 0 };
  const fine = (...all) => all.forEach((v) => assert.ok(Number.isFinite(v), `nombre attendu, reçu ${v}`));
  const param = (value = 0) => ({
    get value() { return value; },
    set value(v) { fine(v); value = v; },
    setValueAtTime(v, t) { fine(v, t); assert.ok(t >= 0); },
    linearRampToValueAtTime(v, t) { fine(v, t); },
    exponentialRampToValueAtTime(v, t) { fine(v, t); assert.ok(v > 0, 'une rampe exponentielle ne peut pas viser zéro'); },
    setTargetAtTime(v, t, k) { fine(v, t, k); },
  });
  const node = (more = {}) => ({ connect: (to) => { assert.ok(to, 'branché sur rien'); return to; }, disconnect() {}, ...more });
  const source = (more) => node({ start: (t = 0) => { fine(t); ctx.notes++; }, stop: (t) => fine(t), ...more });
  ctx.destination = node();
  ctx.createGain = () => node({ gain: param(1) });
  ctx.createDynamicsCompressor = () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  ctx.createConvolver = () => node();
  ctx.createBuffer = (channels, length) => ({ getChannelData: () => new Float32Array(length) });
  ctx.createBufferSource = () => source({ playbackRate: param(1) });
  ctx.createBiquadFilter = () => node({ frequency: param(), Q: param(), gain: param(), detune: param() });
  ctx.createOscillator = () => source({ frequency: param(), detune: param(), setPeriodicWave() {} });
  ctx.createPeriodicWave = () => ({});
  ctx.createStereoPanner = () => node({ pan: param() });
  ctx.createAnalyser = () => node({ getByteTimeDomainData: (list) => list.fill(148) });
  return ctx;
}
const source = readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8');
const names = (pattern) => [...new Set([...source.matchAll(pattern)].map((m) => m[1]))];

test('chaque événement sonne sans rien casser, dans l’eau comme dans l’air', () => {
  const kinds = [undefined, ...names(/(?:e\.kind|e\.who) === '([^']+)'/g)];
  const icons = names(/e\.icon === '([^']+)'/g);
  const ctx = studio();
  const sound = new Sound(ctx);
  for (const type of names(/case '([^']+)'/g)) {
    for (const plan of [{}, { air: true, stars: true }, { glass: true }]) {
      const before = ctx.notes;
      for (const more of [...kinds.map((kind) => ({ kind, who: kind })), ...icons.map((icon) => ({ icon }))]) {
        ctx.currentTime += 1;
        sound.event({ type, x: 20, combo: 3, count: 2, i: 4, lit: 1, placed: 1, left: 2, n: 1, id: 4, own: true, song: 'clair', wait: 0, how: 'juste', stars: 3, notes: [{ at: 0, d: 0.5, m: 72 }], result: 'aube', perfect: true, ...more }, { plan, fires: [{ on: true }], ships: [], foes: [] });
      }
      assert.ok(ctx.notes > before, `${type} est muet`);
    }
  }
});

test('chaque monstre s’entend arriver', () => {
  const ctx = studio();
  const sound = new Sound(ctx);
  for (const kind of Object.keys(MONSTERS)) {
    const before = ctx.notes;
    sound.event({ type: 'monstre', kind }, { plan: {}, ships: [], foes: [] });
    assert.ok(ctx.notes > before, `${kind} est muet`);
  }
});

test('les signaux des écrans sonnent aussi', () => {
  for (const name of names(/name === '([^']+)'/g)) {
    const ctx = studio();
    const sound = new Sound(ctx);
    const before = ctx.notes;
    sound.play(name);
    assert.ok(ctx.notes > before, `${name} est muet`);
  }
});

test('la musique de chaque mer se joue trente-deux mesures dans chaque scène', () => {
  for (const sea of [...SEA_IDS, 'route']) {
    for (const scene of Object.keys(SCENES)) {
      if (sea === 'route' && scene !== 'carte') continue;
      if (sea !== 'route' && scene === 'carte') continue;
      const sound = new Sound(studio());
      sound.scene(scene, sea);
      for (let i = 0, at = 2; i < 32; i++) {
        const long = sound.playBar(at);
        assert.ok(long > 0.5 && long < 12, `${sea}, ${scene} : mesure de ${long} s`);
        at += long;
      }
    }
  }
});

test('un son grave garde un grain que rend un petit haut-parleur', () => {
  const heard = (f, pure) => {
    const ctx = studio();
    const sound = new Sound(ctx);
    const before = ctx.notes;
    sound.tone('sine', f, 2, 0.01, 0.2, 0.3, sound.sfx, 0, pure);
    return ctx.notes - before;
  };
  assert.equal(heard(60), 2);
  assert.equal(heard(60, true), 1);
  assert.equal(heard(880), 1);
});

test('un son vient du côté où il se passe', () => {
  const ctx = studio();
  const heard = [];
  const plain = ctx.createStereoPanner;
  ctx.createStereoPanner = () => {
    const node = plain();
    heard.push(node);
    return node;
  };
  const sound = new Sound(ctx);
  assert.equal(heard.length, 5);
  const middle = sound.sfx;
  const place = (x) => sound.from(x, () => heard.indexOf(sound.sfx));
  assert.deepEqual([-60, -15, 0, 15, 60].map(place), [0, 1, 2, 3, 4]);
  assert.equal(place(undefined), -1);
  assert.equal(sound.sfx, middle);
  assert.throws(() => sound.from(10, () => { throw new Error('couac'); }));
  assert.equal(sound.sfx, middle);
});

test('l’air de la Mer miroir se lit dans les deux sens', () => {
  const { tune, chords, beats } = THEMES.miroir;
  assert.equal(tune.length, 16);
  assert.deepEqual(backwards(tune, beats), tune);
  assert.deepEqual(chords.toReversed(), chords);
  for (const bar of tune) assert.equal(bar.reduce((sum, [, long]) => sum + long, 0), beats);
});

test('lever l’aiguille fait taire ce qui jouait, et la suite repart d’une entrée neuve', () => {
  const sound = new Sound(studio());
  const [old, wired] = [sound.music, []];
  let off = false;
  const { disconnect } = old;
  old.disconnect = () => (off = true, disconnect());
  assert.equal(sound.loud(), 0.5);
  const make = sound.ctx.createGain;
  sound.ctx.createGain = () => Object.assign(make(), { connect: (to) => wired.push(to) });
  sound.lift();
  assert.notEqual(sound.music, old);
  assert.deepEqual(wired, [sound.master, sound.musicWet, sound.ear]);
  sound.ctx.createGain = make;
  sound.scene('titre', 'cap', { disc: true });
  sound.update(0.1, null, {});
  assert.equal(sound.sing, true, 'sur un disque, la mélodie est toujours là');
  return new Promise((done) => setTimeout(done, 650)).then(() => assert.ok(off));
});
