// Sons et musique, entièrement synthétisés. Aucun fichier audio.
import { playBow, playLantern, playMeasure } from './orchestra.js';
import { playCarol } from './carolaudio.js';
import { THEMES, SCENES } from './themes.js';
import { HELM_SOUNDS, engine } from './helmaudio.js';
import { FOG_SOUNDS, PITCH } from './fogaudio.js';
import { LAMPARO_SOUNDS } from './lamparoaudio.js';
import { GLOBE_SOUNDS } from './globesound.js';
import { SAFARI_SOUNDS } from './safariaudio.js';
import { SEEK_SOUNDS } from './seekaudio.js';
import { FRAY_SOUNDS } from './frayaudio.js';
import { RELAY_SOUNDS } from './relayaudio.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const EARSHOT = 34; // au-delà, un son vient tout à fait du côté
const rnd = (a, b) => a + Math.random() * (b - a);

// L'air de l'orchestre à la dérive, en la mineur : un accord par mesure, une ou deux notes par temps.
const [LAM, MI7, REM] = [[45, 60, 64], [40, 62, 68], [50, 62, 65]];
const JAVA = {
  chords: [LAM, LAM, MI7, MI7, MI7, MI7, LAM, LAM, REM, REM, LAM, LAM, MI7, MI7, LAM, LAM],
  tune: [
    [76], [81], [84], [83], [81], [76], [80], [83], [86], [84, 86], [84, 83], [80],
    [76], [80], [83], [86], [84], [83], [84], [81], [76], [81], [81, 83], [84, 85],
    [86], [89], [88], [86, 88], [86, 84], [81], [84], [88], [86], [84, 86], [84, 83], [81],
    [83], [80], [76], [83], [86], [84, 83], [81], [84], [88], [93], [81], [],
  ],
};

// Le vieux tube de la boule à facettes, un demi-temps à la fois : quatre accords, et des violons par-dessus.
const TUBE = {
  chords: [[45, 60, 64, 69], [41, 60, 65, 69], [48, 60, 64, 67], [43, 59, 62, 67]],
  tune: [81, 0, 0, 79, 76, 0, 72, 74, 77, 0, 0, 76, 72, 0, 69, 72, 76, 0, 0, 74, 72, 0, 67, 72, 74, 0, 71, 0, 74, 0, 79, 80],
};
const LAMPS = [67, 72, 76, 79]; // la note de chaque réverbère, pour retenir l'ordre à l'oreille

// Les seconds pouvoirs, l'un après l'autre. `s` est le son du jeu.
const ART_SOUNDS = {
  // La flamme monte dans la lampe, et l'accord s'élargit avec elle.
  grandfeu(s, t) {
    s.hiss(t, 0.35, 0.42, 1.6, 'bandpass', 260, 0.7, 4);
    s.roar(t, 74, 1.1, 0.12);
    [50, 57, 62, 66, 69, 74].forEach((m, i) => s.tone('triangle', hz(m), t + 0.1 + i * 0.07, 0.08, 0.09, 2.2));
  },
  // La chaîne file, maille après maille, puis l'ancre touche le fond.
  ancre(s, t) {
    for (let i = 0; i < 16; i++) {
      const at = t + i * (0.05 - i * 0.0011);
      s.hiss(at, 0.001, 0.32 - i * 0.012, 0.035, 'bandpass', 2300 + (i % 2) * 700, 7);
      s.tone('square', 640 + (i % 3) * 90, at, 0.001, 0.02, 0.05);
    }
    s.hiss(t + 0.68, 0.01, 0.5, 0.7, 'lowpass', 900, 0.5, 0.3);
    s.tone('sine', 78, t + 0.72, 0.004, 0.5, 0.7, s.sfx, 0.6);
    s.bell(57, t + 0.8, 0.12);
  },
  ceinture(s, t) {
    for (const at of [0, 0.2]) {
      s.tone('sine', 520, t + at, 0.004, 0.14, 0.16, s.sfx, 0.5);
      s.hiss(t + at + 0.08, 0.004, 0.34, 0.3, 'lowpass', 1500, 0.6, 0.4);
    }
    [69, 73, 76, 81].forEach((m, i) => s.tone('triangle', hz(m), t + 0.3 + i * 0.07, 0.01, 0.09, 0.9));
  },
  // Il tourne en l'air, puis claque sur l'eau.
  filet(s, t) {
    for (let i = 0; i < 4; i++) s.hiss(t + i * 0.12, 0.05, 0.22 + i * 0.04, 0.09, 'bandpass', 900 + i * 240, 1.6, 1.5);
    s.hiss(t + 0.52, 0.003, 0.6, 0.5, 'highpass', 1200, 0.5, 0.5);
    s.tone('sine', 130, t + 0.52, 0.004, 0.3, 0.3, s.sfx, 0.5);
  },
  // Des tic-tac de plus en plus serrés, et une gamme à l'envers.
  rebours(s, t) {
    for (let i = 0; i < 11; i++) s.hiss(t + 0.95 - 0.95 * (i / 10) ** 1.6, 0.001, 0.3, 0.03, 'bandpass', i % 2 ? 2100 : 2900, 9);
    [69, 74, 77, 81, 86, 89, 93].forEach((m, i) => s.tone('sine', hz(m), t + i * 0.11, 0.09, 0.09, 0.14 + i * 0.05));
    s.hiss(t, 0.9, 0.24, 0.1, 'bandpass', 420, 0.8, 6);
  },
  // La corne du vaisseau, le bois qui craque, la mer qui s'ouvre.
  abordage(s, t) {
    for (const f of [58, 87, 116]) s.horn(f, t, 1.0, 0.13);
    [62, 65, 68].forEach((m, i) => s.tone('sine', hz(m), t + 0.2 + i * 0.09, 0.3, 0.06, 1.9, s.sfx, 1.03));
    s.hiss(t + 0.15, 0.4, 0.42, 1.5, 'lowpass', 700, 0.5, 1.8);
    for (const at of [0.35, 0.62, 0.8]) s.tone('sawtooth', 150, t + at, 0.02, 0.06, 0.16, s.sfx, 0.7);
  },
};

export class Sound {
  constructor(ctx = null) {
    this.brushed = 0; // quand le pinceau pourra se refaire entendre
    this.settings = { son: true, musique: true };
    this.sceneName = 'titre';
    this.sea = 'cap';
    this.sky = {};
    this.bar = 0;
    this.nextBar = 0;
    this.ducked = false;
    this.shy = 1; // la force de tout, quand la veilleuse baisse
    this.guests = 0; // jusqu'à quand un orchestre de passage joue à la place du nôtre
    this.lastLit = new Set();
    this.lastTing = 0;
    this.lastZap = 0;
    this.lastWind = 0;
    this.warned = new Set();
    this.tension = 0; // 0 : mer calme, 1 : tout va mal
    if (ctx) this.build(ctx);
  }

  // Les navigateurs n'autorisent le son qu'après un geste.
  unlock() {
    if (!this.ctx) {
      const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Ctx) return;
      try {
        this.build(new Ctx({ latencyHint: 'interactive' }));
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {});
  }

  build(ctx) {
    this.ctx = ctx;
    const gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14;
    limit.knee.value = 12;
    limit.ratio.value = 6;
    limit.attack.value = 0.004;
    limit.release.value = 0.22;
    limit.connect(ctx.destination);
    this.limit = limit;
    this.master = gain(0.9, limit);
    this.sfx = gain(0.9, this.master);
    this.effects = this.sfx; // le bus entier : `from` prête `sfx` à une place d'oreille
    this.music = gain(0.5, this.master);
    this.air = gain(0.5, this.master);

    // Réverbération : un souffle qui s'éteint.
    const len = Math.floor(ctx.sampleRate * 2.6);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * (i / len));
        d[i] = lp * (1 - i / len) ** 2.6;
      }
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    this.sfxWet = gain(0.5, verb);
    this.musicWet = gain(0.7, verb);
    verb.connect(gain(0.55, this.master));
    this.sfx.connect(this.sfxWet);
    this.music.connect(this.musicWet);

    // Cinq places d'oreille, de gauche à droite : un son vient du côté où il se passe.
    this.places = !ctx.createStereoPanner ? [] : [-0.7, -0.35, 0, 0.35, 0.7].map((side) => {
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      pan.connect(gain(Math.SQRT2, this.sfx)); // au centre, le panoramique ôte 3 dB
      return pan;
    });

    // Bruits en boucle : mer, vent, pluie, brûlure.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    this.shore = gain(1, this.air); // la mer : sur le miroir, elle se tait
    const loop = (type, freq, q, level, to = this.air) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = gain(level, to);
      src.connect(f).connect(g);
      src.start(0, Math.random() * 2);
      return { f, g };
    };
    const lfo = (rate, depth, param) => {
      const o = ctx.createOscillator();
      o.frequency.value = rate;
      o.connect(gain(depth)).connect(param);
      o.start();
    };
    this.waves = loop('lowpass', 420, 0.3, 0.2, this.shore);
    lfo(0.11, 0.09, this.waves.g.gain);
    lfo(0.07, 160, this.waves.f.frequency);
    this.wash = loop('bandpass', 1300, 0.5, 0.03, this.shore);
    lfo(0.17, 0.02, this.wash.g.gain);
    this.wind = loop('bandpass', 520, 3.5, 0.02);
    lfo(0.05, 190, this.wind.f.frequency);
    this.rain = loop('highpass', 3800, 0.2, 0);
    this.lava = loop('lowpass', 130, 0.8, 0);
    this.burn = loop('bandpass', 3000, 0.8, 0);
    this.burn.g.disconnect();
    this.burn.g.connect(this.sfx);
    this.levels(this.settings);
    this.scene(this.sceneName, this.sea, this.sky);
  }

  levels(s) {
    this.settings = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const k = this.ducked ? 0.35 : 1;
    this.effects.gain.setTargetAtTime(s.son ? 0.9 * this.shy : 0, t, 0.08);
    this.air.gain.setTargetAtTime(s.son ? 0.5 * k * this.shy : 0, t, 0.15);
    // Chaque mer ramenée à la même force. Sur un disque, le combat d'un maître ne couvre pas le reste.
    const even = (['chant', 'chorale'].includes(this.sceneName) ? 1 : THEMES[this.sea]?.level ?? 1) * (this.sky.disc && this.sceneName === 'boss' ? 0.75 : 1);
    this.music.gain.setTargetAtTime(s.musique ? 0.5 * k * even * this.shy * (this.guests ? 0.12 : 1) : 0, t, 0.15);
  }
  duck(on) {
    this.ducked = on;
    this.levels(this.settings);
  }
  // Tout baisse ensemble, de 1 à 0.
  soft(k) {
    this.shy = k;
    this.levels(this.settings);
  }
  // Une prise pour enregistrer ce qu'on entend, ou null si le son n'est pas ouvert. `tape(false)` la débranche.
  tape(on = true) {
    if (this.plug) this.limit.disconnect(this.plug);
    this.plug = on && this.ctx ? this.ctx.createMediaStreamDestination() : null;
    this.plug && this.limit.connect(this.plug);
    return this.plug?.stream ?? null;
  }
  // Lève l'aiguille : ce qui était déjà parti vers les haut-parleurs s'éteint, la suite repart d'une entrée neuve.
  lift() {
    if (!this.ctx) return;
    const old = this.music;
    old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    setTimeout(() => old.disconnect(), 600);
    this.music = this.ctx.createGain();
    this.music.gain.value = 0;
    for (const to of [this.master, this.musicWet, this.ear]) to && this.music.connect(to);
    this.levels(this.settings);
  }
  // La force de la musique à cet instant, de 0 à 1.
  loud() {
    if (!this.ctx) return 0;
    if (!this.ear) {
      this.ear = this.ctx.createAnalyser();
      this.ear.fftSize = 512;
      this.wave = new Uint8Array(this.ear.fftSize);
      this.music.connect(this.ear);
    }
    this.ear.getByteTimeDomainData(this.wave);
    let top = 0;
    for (const v of this.wave) top = Math.max(top, Math.abs(v - 128));
    return Math.min(1, top / 40);
  }
  hidden(on) {
    if (!this.ctx) return;
    if (on) this.ctx.suspend().catch(() => {});
    else this.ctx.resume().catch(() => {});
  }

  scene(name, sea = 'cap', sky = {}) {
    this.sceneName = name;
    this.sea = sea;
    this.sky = sky;
    this.warned.clear();
    this.guests = 0;
    this.duck(false);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.bar = 0;
    this.nextBar = t + 0.25;
    this.lava.g.gain.setTargetAtTime(sea === 'feu' ? 0.32 : 0, t, 1.5);
    this.shore.gain.setTargetAtTime(sea === 'miroir' && name !== 'gagne' ? 0.1 : 1, t, 1.5);
    this.weather(sky);
  }
  // Le vent et la pluie. Le temps peut tourner en pleine nuit, sans toucher à la musique.
  weather(sky) {
    this.sky = sky;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.g.gain.setTargetAtTime(sky.snow || sky.storm ? 0.16 : sky.push || sky.dust ? 0.09 : sky.spot ? 0.015 : 0.03, t, 1.5);
    this.rain.g.gain.setTargetAtTime(sky.rain && ['nuit', 'boss'].includes(this.sceneName) ? 0.07 : 0, t, 1.5);
  }

  // Joue `sounds` depuis l'abscisse `x` de la mer.
  from(x, sounds) {
    const place = Number.isFinite(x) && this.places[Math.round(2 + 2 * Math.max(-1, Math.min(1, x / EARSHOT)))];
    if (!place) return sounds();
    const middle = this.sfx;
    this.sfx = place;
    try {
      return sounds();
    } finally {
      this.sfx = middle;
    }
  }

  // --- Instruments ---------------------------------------------------------

  // Un volume muet jusqu'à son premier réglage : sinon un échantillon passe parfois à plein volume, et claque.
  silent() {
    const g = this.ctx.createGain();
    g.gain.value = 0;
    return g;
  }
  env(node, t, a, peak, d, to) {
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    node.connect(g).connect(to);
    return g;
  }
  osc(type, f, t, dur) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.start(t);
    o.stop(t + dur);
    return o;
  }
  tone(type, f, t, a, peak, d, to = this.sfx, slide = 0, pure = false) {
    const o = this.osc(type, f, t, a + d + 0.05);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + a + d);
    this.env(o, t, a, peak, d, to);
    if (!pure && f < 320 && (type === 'sine' || type === 'triangle')) this.grain(f, t, a, peak * (to === this.music ? 0.25 : 0.5), d, to, slide);
    return o;
  }
  // Un téléphone ne rend rien sous 300 Hz. Les notes graves y gagnent un grain : leurs harmoniques seules,
  // d'où l'oreille retrouve la note.
  grain(f, t, a, peak, d, to, slide) {
    const o = this.osc('sawtooth', f, t, a + d + 0.05);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + a + d);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 560;
    flt.Q.value = 0.6;
    o.connect(flt);
    this.env(flt, t, a, peak, d, to);
  }
  hiss(t, a, peak, d, type, f, q = 0.7, slide = 0, to = this.sfx) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(f, t);
    if (slide) flt.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + a + d);
    flt.Q.value = q;
    src.connect(flt);
    this.env(flt, t, a, peak, d, to);
    src.start(t, Math.random() * 2);
    src.stop(t + a + d + 0.05);
  }
  // Boîte à musique
  pluck(m, t, v) {
    this.tone('sine', hz(m), t, 0.004, v, 1.5, this.music);
    this.tone('sine', hz(m) * 3.01, t, 0.003, v * 0.22, 0.45, this.music);
    this.tone('triangle', hz(m) * 2, t, 0.003, v * 0.16, 0.7, this.music);
  }
  // Cloche de verre, pour la glace
  glass(m, t, v, d = 2.4) {
    this.tone('sine', hz(m), t, 0.012, v, d, this.music);
    this.tone('sine', hz(m) * 2.76, t, 0.004, v * 0.16, d * 0.4, this.music);
    this.tone('sine', hz(m) * 1.003, t, 0.05, v * 0.5, d * 1.2, this.music);
  }
  // Marimba : une attaque de bois, vite éteinte
  wood(m, t, v, to = this.music) {
    this.tone('sine', hz(m), t, 0.003, v, 0.42, to);
    this.tone('sine', hz(m) * 3.98, t, 0.002, v * 0.3, 0.09, to);
    this.hiss(t, 0.001, v * 0.14, 0.02, 'bandpass', 2200, 0.8, 0, to);
  }
  // Archets graves, pour les combats de glace
  bow(m, t, dur, v) {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(260, t);
    f.frequency.linearRampToValueAtTime(1100, t + 0.03);
    f.frequency.linearRampToValueAtTime(340, t + dur);
    this.env(f, t, 0.02, v, dur, this.music);
    for (const c of [-8, 8]) {
      const o = this.osc('sawtooth', hz(m), t, dur + 0.1);
      o.detune.value = c;
      o.connect(f);
    }
  }
  // Harpe : une corde pincée, longue
  harp(m, t, v) {
    this.tone('triangle', hz(m), t, 0.005, v, 2.2, this.music);
    this.tone('sine', hz(m) * 2.002, t, 0.003, v * 0.35, 0.9, this.music);
  }
  // Chœur lointain : deux formants sur des voix un peu fausses
  choir(notes, t, dur, v) {
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(0.9, dur * 0.4));
    g.gain.setValueAtTime(v, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.7);
    g.connect(this.music);
    const forms = [[620, 5, 1], [1050, 7, 0.5]].map(([f, q, k]) => {
      const b = this.ctx.createBiquadFilter();
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      const l = this.ctx.createGain();
      l.gain.value = k;
      b.connect(l).connect(g);
      return b;
    });
    for (const m of notes) for (const c of [-9, 8]) {
      const o = this.osc('sawtooth', hz(m), t, dur + 0.8);
      o.detune.setValueAtTime(c, t);
      o.detune.linearRampToValueAtTime(-c, t + dur);
      for (const b of forms) o.connect(b);
    }
  }
  // Bombarde : une anche pincée, nasillarde, qui attaque un peu sous la note
  oboe(m, t, dur, v) {
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.03);
    g.gain.setValueAtTime(v * 0.8, t + Math.max(0.05, dur - 0.06));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
    g.connect(this.music);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1500;
    f.Q.value = 0.9;
    f.connect(g);
    const o = this.osc('sawtooth', hz(m) * 0.97, t, dur + 0.1);
    o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.05);
    o.connect(f);
    const low = this.osc('triangle', hz(m), t, dur + 0.1);
    low.connect(g);
  }
  // Flûte : un souffle, une note presque pure, et un vibrato qui s'installe
  flute(m, t, dur, v) {
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.05);
    g.gain.setValueAtTime(v * 0.85, t + Math.max(0.06, dur - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.1);
    g.connect(this.music);
    const shake = this.osc('sine', 5.2, t, dur + 0.2);
    const depth = this.ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(hz(m) * 0.007, t + Math.min(0.5, dur));
    shake.connect(depth);
    for (const [type, k, level] of [['sine', 1, 1], ['triangle', 2, 0.14]]) {
      const o = this.osc(type, hz(m) * k, t, dur + 0.2);
      depth.connect(o.frequency);
      const l = this.ctx.createGain();
      l.gain.value = level;
      o.connect(l).connect(g);
    }
    this.hiss(t, 0.02, v * 0.22, Math.min(0.3, dur), 'bandpass', Math.min(9000, hz(m) * 2), 3, 0, this.music);
  }
  // Une grande cloche d'église, avec sa tierce mineure
  tollBell(m, t, v, to = this.music) {
    for (const [k, a, d] of [[1, 0.8, 4.5], [2, 1, 3.4], [2.4, 0.55, 2.6], [3, 0.4, 2], [4, 0.45, 1.5], [5.33, 0.18, 0.8], ...(m < 47 ? [[6.7, 0.2, 0.9], [9, 0.14, 0.6]] : [])]) this.tone('sine', hz(m) * k, t, 0.004, v * a, d, to, 0, true);
  }
  shaker(t, v) {
    this.hiss(t, 0.008, v, 0.05, 'highpass', 5200, 0.6, 0, this.music);
  }
  // Accordéon doux : deux anches légèrement désaccordées
  reed(m, t, dur, v, to = this.music) {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.min(3200, hz(m) * 4);
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.09);
    g.gain.setValueAtTime(v * 0.9, t + Math.max(0.1, dur - 0.1));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.14);
    f.connect(g).connect(to);
    for (const c of [-5, 6]) {
      const o = this.osc('sawtooth', hz(m), t, dur + 0.2);
      o.detune.value = c;
      o.connect(f);
    }
  }
  pad(notes, t, dur, v) {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(420, t);
    f.frequency.linearRampToValueAtTime(900, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(420, t + dur + 0.5);
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
    f.connect(g).connect(this.music);
    for (const m of notes) {
      const o = this.osc('sawtooth', hz(m), t, dur + 0.65);
      o.detune.value = rnd(-7, 7);
      o.connect(f);
    }
  }
  bass(m, t, v, d = 0.9) {
    this.tone('triangle', hz(m), t, 0.012, v, d, this.music);
    this.tone('sine', hz(m), t, 0.012, v * 0.7, d, this.music);
  }
  drum(t, v, f = 92) {
    this.tone('sine', f, t, 0.004, v, 0.34, this.music, 0.42);
    this.hiss(t, 0.002, v * 0.35, 0.07, 'lowpass', 900, 0.5, 0, this.music);
  }

  // --- Partition -------------------------------------------------------------

  playBar(t) {
    if (this.sceneName === 'chant') return 1; // la Veillée a son orchestre
    if (this.sceneName === 'chorale') return playCarol(this, t, this.bar++);
    if (this.sceneName === 'noir') return this.play_noir(t, this.bar++);
    const s = SCENES[this.sceneName] ?? SCENES.nuit;
    const song = THEMES[this.sea];
    const beat = 60 / (song.bpm[this.sceneName] ?? song.bpm.nuit);
    const i = this.bar++;
    if (s.boss) {
      const [low, chord] = song.boss[(i >> 1) % 8];
      const lead = i % 16 >= 8 ? song.tune[(i % 16) - 8] : [];
      this[`fight_${this.sea}`](t, beat, i, low, chord, lead);
      return beat * song.beats;
    }
    const k = i % 16;
    const up = s.major ? song.bright : (m) => m;
    const chord = song.chords[k][1].map(up);
    const low = up(song.chords[k][0]);
    // La mélodie entre par phrases de huit mesures.
    if (k % 8 === 0) this.sing = this.sky.disc || (Math.random() < s.tune && !(s.soft && i < 8));
    const tune = this.sing ? song.tune[k].map(([b, d, m]) => [t + b * beat, d * beat, up(m)]) : [];
    this[`play_${this.sea}`](t, beat, i, low, chord, tune, s);
    if (this.sky.gala) this[`gala_${this.sky.gala}`](t, beat, i, chord, song);
    // Plus la mer est dangereuse, plus un pouls sourd se fait entendre.
    if (s.soft && this.tension > 0.25) for (let b = 0; b < song.beats; b++) this.drum(t + b * beat, 0.24 * this.tension * (b ? 0.55 : 1), 66);
    return beat * song.beats;
  }

  // La lampe éteinte : presque rien, une note qui cherche la suivante.
  play_noir(t, i) {
    this.pad([38, 45], t, 5, 0.03);
    this.glass([74, 69, 77, 69][i % 4], t + rnd(1, 1.6), 0.035, 3);
    return 5;
  }

  play_cap(t, beat, i, low, chord, tune, s) {
    this.pad(chord, t, beat * 3, 0.05 * s.pad);
    this.bass(low, t, 0.17, beat * 2.4);
    if (s.arp) {
      const run = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 24];
      for (let j = 0; j < 6; j++) if (j === 0 || Math.random() < s.arp) this.pluck(run[j], t + j * 0.5 * beat + rnd(0, 0.012), 0.055 * (j % 2 ? 0.7 : 1));
    }
    for (const [at, d, m] of tune) {
      if (s.soft) this.pluck(m, at, 0.11);
      else this.reed(m, at, d * 0.94, 0.058);
    }
  }

  play_glace(t, beat, i, low, chord, tune, s) {
    this.pad(chord, t, beat * 4, 0.056 * s.pad);
    this.pad([low + 12], t, beat * 4, 0.05 * s.pad);
    this.bass(low + 12, t, 0.08, beat * 3);
    if (s.arp) {
      // Des gouttes de verre, clairsemées, très haut
      const run = [chord[2] + 12, chord[0] + 24, chord[1] + 24, chord[2] + 24, chord[1] + 24, chord[0] + 24, chord[2] + 12, chord[1] + 24];
      for (let j = 0; j < 8; j++) if (Math.random() < s.arp * (j % 2 ? 0.55 : 0.85)) this.glass(run[(j + i) % 8], t + j * 0.5 * beat + rnd(0, 0.03), 0.03 * (j % 2 ? 0.7 : 1), 1.6);
    }
    for (const [at, d, m] of tune) {
      this.glass(m, at, s.soft ? 0.085 : 0.1, 1.2 + d);
      if (!s.soft) this.glass(m - 12, at, 0.03, 1 + d);
    }
  }

  play_feu(t, beat, i, low, chord, tune, s) {
    this.pad(chord, t, beat * 4, 0.03 * s.pad);
    // Basse de habanera
    for (const [b, v] of [[0, 0.2], [1.5, 0.13], [2, 0.16], [3, 0.12]]) this.bass(low + (b === 3 ? 7 : 0), t + b * beat, v, beat * 0.8);
    if (s.arp) {
      const run = [0, 1, 2, 1, 0, 2, 1, 2];
      for (let j = 0; j < 8; j++) if (j % 3 === 0 || Math.random() < s.arp * 0.8) this.wood(chord[run[j]] + 12, t + j * 0.5 * beat, 0.07 * (j % 3 ? 0.65 : 1));
    }
    if (this.sceneName !== 'perdu') {
      const v = s.soft ? 0.6 : 1;
      for (let j = 0; j < 8; j++) this.shaker(t + j * 0.5 * beat, 0.022 * v * (j % 2 ? 1 : 0.5));
      this.drum(t, 0.16 * v, 96);
      this.drum(t + 1.5 * beat, 0.1 * v, 150);
      this.drum(t + 3 * beat, 0.12 * v, 150);
    }
    for (const [at, d, m] of tune) {
      this.wood(m, at, 0.15);
      if (d > beat * 1.4) for (let r = 1; r * 0.25 * beat < d - 0.05; r++) this.wood(m, at + r * 0.25 * beat, 0.07 * (1 - (r * 0.25 * beat) / d)); // trémolo
      if (!s.soft) this.pluck(m + 12, at, 0.03);
    }
  }

  play_bout(t, beat, i, low, chord, tune, s) {
    this.choir(chord, t, beat * 3, 0.13 * s.pad);
    this.bass(low + (low < 38 ? 12 : 0), t, 0.13, beat * 2.6);
    if (s.arp) {
      // La harpe monte sur deux octaves, puis redescend à la mesure suivante
      const run = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12];
      if (i % 2) run.reverse();
      run.forEach((m, j) => {
        if (j % 3 === 0 || Math.random() < s.arp + 0.2) this.harp(m, t + j * 0.5 * beat + rnd(0, 0.015), 0.075 * (j % 3 ? 0.7 : 1));
      });
      if (i % 4 === 3) this.glass(chord[1] + 24, t + beat * 2.5, 0.03, 3);
    }
    for (const [at, d, m] of tune) {
      if (s.soft) this.glass(m + 12, at, 0.055, 1.4 + d);
      else if (this.sceneName === 'gagne' || this.sceneName === 'aube') this.reed(m, at, d * 0.94, 0.055); // l'accordéon du Cap revient
      else this.choir([m], at, d * 0.9, 0.2);
      if (!s.soft) this.harp(m + 12, at, 0.05);
    }
  }

  play_ys(t, beat, i, low, chord, tune, s) {
    // Un bourdon de cornemuse, une harpe qui danse, et la cloche de la ville toutes les huit mesures
    this.pad([43, 50], t, beat * 4, 0.045 * s.pad);
    this.pad(chord, t, beat * 4, 0.03 * s.pad);
    this.bass(low + (low < 38 ? 12 : 0), t, 0.13, beat * 1.6);
    this.bass(low + 7, t + beat * 2, 0.08, beat * 1.4);
    if (i % 8 === 0) this.tollBell(43, t, s.soft ? 0.05 : 0.08);
    if (s.arp) {
      const run = [0, 2, 1, 2, 0, 1, 2, 1];
      for (let j = 0; j < 8; j++) if (j % 4 === 0 || Math.random() < s.arp * 0.9) this.harp(chord[run[j]] + 12, t + j * 0.5 * beat + rnd(0, 0.01), 0.06 * (j % 2 ? 0.65 : 1));
    }
    if (!s.soft && this.sceneName !== 'perdu') for (const [b, v] of [[0, 0.16], [1.5, 0.07], [2, 0.12], [3, 0.09]]) this.drum(t + b * beat, v, 120);
    for (const [at, d, m] of tune) {
      if (s.soft) this.harp(m + 12, at, 0.085);
      else this.oboe(m, at, d * 0.92, 0.05);
    }
  }

  play_ciel(t, beat, i, low, chord, tune, s) {
    // Des cordes qui flottent, une basse sur la pointe des pieds, un célesta qui monte sans se presser
    this.pad([...chord, chord[0] + 12], t, beat * 3, 0.042 * s.pad);
    this.bass(low + (low < 41 ? 12 : 0), t, 0.13, beat * 1.4);
    if (s.arp) {
      const run = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12];
      if (i % 4 === 3) run.reverse();
      run.forEach((m, j) => {
        if (j % 2 === 0 || Math.random() < s.arp) this.pluck(m + 12, t + j * 0.5 * beat + rnd(0, 0.012), 0.042 * (j ? 0.75 : 1));
      });
      if (!s.soft && this.sceneName !== 'perdu') for (const b of [1, 2]) for (const m of chord) this.wood(m + 12, t + b * beat, 0.026);
    }
    if (i % 8 === 7) this.glass(chord[2] + 24, t + beat * 1.5, 0.026, 2.6);
    for (const [at, d, m] of tune) {
      this.flute(m, at, d * 0.95, s.soft ? 0.05 : 0.085);
      if (!s.soft) this.glass(m + 12, at, 0.026, 1 + d);
    }
  }

  // Oud : une corde grattée, brève et boisée. `slur` : la note vient d'un peu plus haut.
  oud(m, t, v, slur = 0) {
    const o = this.tone('sawtooth', hz(m + slur), t, 0.003, v * 0.55, 0.5, this.music);
    if (slur) o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.07);
    this.tone('triangle', hz(m), t, 0.003, v, 0.7, this.music);
    this.hiss(t, 0.001, v * 0.35, 0.02, 'bandpass', 1500, 1.2, 0, this.music);
  }
  // Darbouka : le coup sourd du milieu, le coup sec du bord
  dum(t, v) {
    this.drum(t, v, 104);
  }
  tek(t, v) {
    this.hiss(t, 0.001, v, 0.055, 'bandpass', 2700, 2.2, 0.8, this.music);
    this.tone('triangle', 620, t, 0.001, v * 0.5, 0.05, this.music, 0.8);
  }
  // Le maqsoum : dum tek, tek dum, tek. Les petits coups du bout des doigts comblent les vides.
  maqsoum(t, beat, v, fill) {
    for (const b of [0, 2]) this.dum(t + b * beat, 0.3 * v);
    for (const b of [0.5, 1.5, 3]) this.tek(t + b * beat, 0.11 * v);
    for (const b of [1, 2.5, 3.5, 3.75]) if (Math.random() < fill) this.tek(t + b * beat, 0.04 * v);
  }

  play_sable(t, beat, i, low, chord, tune, s) {
    // Un bourdon de ré, un oud qui égrène l'accord, et le ney quand vient la mélodie
    this.pad([50, 57], t, beat * 4, 0.034 * s.pad);
    this.pad(chord, t, beat * 4, 0.024 * s.pad);
    this.bass(low + (low < 38 ? 12 : 0), t, 0.13, beat * 1.7);
    this.bass(low + 7 - (low > 42 ? 12 : 0), t + beat * 2.5, 0.07, beat);
    if (this.sceneName !== 'perdu') this.maqsoum(t, beat, s.soft ? 0.55 : 1, s.soft ? 0.3 : 0.7);
    if (s.arp) {
      const run = [0, 1, 2, 1, 0, 2, 1, 2];
      for (let j = 0; j < 8; j++) if (j % 4 === 0 || Math.random() < s.arp * 0.75) this.oud(chord[run[(j + i) % 8]], t + j * 0.5 * beat + rnd(0, 0.012), 0.055 * (j % 2 ? 0.7 : 1));
      // Une petite chute de doubles croches à la fin des phrases
      if (i % 4 === 3) [3, 1, 0, -2].forEach((n, j) => this.oud([57, 58, 62, 63, 66, 67][n + 2], t + (3 + j * 0.25) * beat, 0.04));
    }
    for (const [at, d, m] of tune) {
      if (s.soft) this.oud(m, at, 0.1, d > beat ? 1 : 0);
      else {
        this.flute(m, at, d * 0.96, 0.075);
        this.oud(m, at, 0.05);
        // Une note longue se paie un ornement.
        if (d > beat * 1.4) this.flute(m + (m % 12 === 2 ? 1 : 2), at + d * 0.55, 0.07, 0.04);
      }
    }
  }

  // La même mélodie dans l'eau : chaque note descend quand l'autre monte, et se pose sur l'accord.
  below(m, chord) {
    const want = 2 * 71 - m;
    const near = chord.flatMap((c) => [c - 12, c, c + 12]);
    return near.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
  }
  play_miroir(t, beat, i, low, chord, tune, s) {
    // Une harpe qui monte une mesure et redescend la suivante, un violoncelle, et sa voix renversée, en verre
    this.pad(chord, t, beat * 3, 0.034 * s.pad);
    this.bass(low + (low < 38 ? 12 : 0), t, 0.13, beat * 2.2);
    if (s.arp) {
      const run = [chord[0] - 12, chord[1] - 12, chord[2] - 12, chord[0], chord[1], chord[2]];
      if (i % 2) run.reverse();
      run.forEach((m, j) => {
        if (j % 2 === 0 || Math.random() < s.arp * 0.9) this.harp(m + 12, t + j * 0.5 * beat + rnd(0, 0.014), 0.05 * (j ? 0.78 : 1));
      });
    }
    if (i % 8 === 7) this.glass(chord[1] + 24, t + beat * 2, 0.024, 3);
    for (const [at, d, m] of tune) {
      if (s.soft) this.pluck(m, at, 0.085);
      else {
        this.bow(m - 12, at, d * 1.02, 0.1);
        this.flute(m, at, d * 0.94, 0.03);
      }
      if (d >= beat * 0.9) this.glass(this.below(m, chord), at + beat * 0.5, 0.04, 1 + d);
    }
  }

  // Un cran de rouage : tic, puis tac.
  tick(t, v, tac = false, to = this.music) {
    this.hiss(t, 0.001, v, 0.024, 'bandpass', tac ? 2500 : 3500, 7, 0, to);
    this.tone('triangle', tac ? 1180 : 1580, t, 0.001, v * 0.34, 0.03, to);
  }
  play_meca(t, beat, i, low, chord, tune, s) {
    // Un automate : le balancier bat la mesure, des cordes pincées, et un petit orgue à manivelle
    this.pad(chord, t, beat * 4, 0.03 * s.pad);
    const root = low + (low < 38 ? 12 : 0);
    [root, root + 7, root, chord[1] - 12].forEach((m, b) => {
      this.bass(m, t + b * beat, b % 2 ? 0.075 : 0.13, beat * 0.42);
      this.tick(t + b * beat, s.soft ? 0.05 : 0.07, b % 2 === 1);
    });
    if (s.arp) {
      // La boîte à musique : toujours la même figure, un cran plus loin à chaque mesure
      const comb = [0, 2, 1, 2, 0, 2, 1, 2];
      for (let j = 0; j < 8; j++) if (j % 4 === 0 || Math.random() < s.arp * 0.8) this.pluck(chord[comb[(j + i) % 8]] + (j % 4 === 0 ? 24 : 12), t + j * 0.5 * beat, 0.044 * (j % 2 ? 0.7 : 1));
    }
    for (const [at, d, m] of tune) {
      if (s.soft) this.pluck(m, at, 0.09);
      else {
        this.reed(m, at, d * 0.6, 0.044);
        this.flute(m + 12, at, d * 0.5, 0.028);
        this.wood(m, at, 0.04);
      }
    }
    if (i % 8 === 7) for (let j = 0; j < 9; j++) this.tick(t + (3 + j / 9) * beat, 0.02 + j * 0.004, j % 2 === 1); // on remonte la clé
  }

  play_route(t, beat, i, low, chord, tune, s) {
    // Gérard, le moteur de la Bernique, bat la mesure ; l'accordéon fait le reste.
    for (let j = 0; j < 6; j++) {
      this.drum(t + j * beat, j % 3 ? 0.028 : 0.06, 74);
      if (j % 3 === 2) this.hiss(t + j * beat, 0.004, 0.018, 0.07, 'lowpass', 700, 0.8, 0, this.music);
    }
    this.bass(low + (low < 38 ? 12 : 0), t, 0.17, beat * 1.7);
    this.bass(low + 7 - (low > 42 ? 12 : 0), t + beat * 3, 0.09, beat * 1.7);
    for (const j of [1, 2, 4, 5]) if (Math.random() < s.arp) for (const m of chord) this.reed(m, t + j * beat, beat * 0.45, 0.009);
    for (const [at, d, m] of tune) {
      if (i % 32 >= 16) this.oboe(m, at, d * 0.88, 0.058);
      else this.reed(m, at, d * 0.88, 0.06);
      this.pluck(m + 12, at, 0.038);
    }
    if (!tune.length && s.arp) [0, 1, 2, 1, 2, 1].forEach((k, j) => this.pluck(chord[k] + 12, t + j * beat + rnd(0, 0.012), 0.045 * (j % 3 ? 0.7 : 1)));
  }

  // Les grandes nuits ajoutent leur couleur à la musique de la mer.
  gala_plancton(t, beat, i, chord, { beats }) {
    const run = [chord[0], chord[2], chord[1], chord[2], chord[0] + 12, chord[1], chord[2], chord[1] + 12].map((m) => m + 24);
    for (let j = 0; j < beats * 2; j++) if (Math.random() < 0.7) this.glass(run[(j + (i % 2) * 3) % 8], t + j * 0.5 * beat + rnd(0, 0.04), 0.022, 1.8);
  }
  gala_lampions(t, beat, i, chord, { beats, tune }) {
    // Un bal sur le quai : l'accordéon garde la mélodie, on tape dans les mains.
    for (const [b, d, m] of tune[i % 16]) this.reed(m, t + b * beat, d * beat * 0.9, 0.032);
    for (let b = 1; b < beats; b++) {
      this.hiss(t + b * beat, 0.002, 0.075, 0.06, 'bandpass', 1700, 1.2, 0, this.music);
      for (const m of chord) this.wood(m, t + b * beat, 0.025);
    }
  }
  gala_souveraine(t, beat, i, chord, { beats }) {
    // L'orchestre du bord, qu'on entend par les hublots
    for (let b = 1; b < beats; b++) for (const m of chord) this.reed(m, t + b * beat, beat * 0.3, 0.017);
    if (i % 4 === 3) [0, 1, 2, 0].forEach((k, j) => this.oboe(chord[k] + (j === 3 ? 24 : 12), t + j * beat * (beats / 4), beat * 0.6, 0.028));
    for (let j = 0; j < beats * 2; j++) this.shaker(t + j * 0.5 * beat, j % 2 ? 0.018 : 0.009);
  }
  gala_baleines(t, beat, i, chord, { beats }) {
    if (i % 4 === 1) this.whale(t + rnd(0, 0.4), 0.05);
    this.choir([chord[0] + 12, chord[2] + 12], t, beat * beats * 0.95, 0.055);
  }
  gala_encre(t, beat, i) {
    // Un cœur qui bat, et le glas au loin
    this.drum(t, 0.2, 52);
    this.drum(t + 0.3, 0.11, 48);
    if (i % 4 === 0) this.tollBell(38, t, 0.035);
  }
  gala_convoi(t, beat, i, chord, { beats }) {
    // Un pas de marche, de plus en plus près
    const v = 0.5 + 0.5 * Math.min(1, i / 12);
    for (let j = 0; j < beats * 4; j++) if (j % 4 !== 1) this.hiss(t + j * 0.25 * beat, 0.002, (j % 4 ? 0.022 : 0.05) * v, 0.05, 'bandpass', 2600, 0.8, 0, this.music);
    this.pluck(chord[i % 3] + 12, t + beat * (beats - 0.5), 0.05 * v);
  }

  gala_floraison(t, beat, i, chord, { beats }) {
    // La pluie s'égoutte encore, et une flûte se réveille.
    for (let j = 0; j < beats * 2; j++) if (Math.random() < 0.5) this.glass(chord[(j * 2 + i) % 3] + (j % 3 ? 24 : 36), t + j * 0.5 * beat + rnd(0, 0.12), 0.017, 1.4);
    if (i % 4 === 2) [2, 1, 2, 0].forEach((k, j) => this.flute(chord[k] + 24, t + j * beat * 0.5, beat * (j === 3 ? 1.6 : 0.45), 0.026));
  }
  gala_cerfs(t, beat, i, chord, { beats }) {
    // Une ronde d'enfants : la flûte sautille, la ficelle claque
    const steps = [0, 1, 2, 1, 0, 2];
    if (i % 2 === 0) for (let j = 0; j < beats; j++) this.flute(chord[steps[(j + i) % 6]] + 24, t + j * beat, beat * 0.32, 0.026);
    for (let j = 0; j < beats * 2; j++) this.shaker(t + j * 0.5 * beat, j % 2 ? 0.016 : 0.008);
    this.wood(chord[i % 3] + 12, t + beat * (beats - 0.5), 0.04);
  }
  gala_bal(t, beat, i, chord, { beats }) {
    // La boîte à musique du kiosque, et un petit orchestre qui marque les temps
    for (let b = 1; b < beats; b++) for (const m of chord) this.bow(m, t + b * beat, beat * 0.3, 0.02);
    const turn = i % 2 ? [2, 1, 0, 2, 1, 0] : [0, 1, 2, 0, 1, 2];
    turn.forEach((k, j) => this.glass(chord[k] + (j === (i % 2 ? 0 : 3) ? 36 : 24), t + j * 0.5 * beat, 0.024, 0.9));
    if (i % 4 === 3) [0, 1, 2].forEach((k) => this.flute(chord[k] + 24, t + k * beat, beat * 0.7, 0.024));
  }
  gala_manege(t, beat, i, chord, { beats }) {
    // L'orgue de foire : trois tuyaux qui soufflent à contretemps, un tambourin, et le grelot des chevaux
    for (let b = 0; b < beats; b++) {
      for (const m of chord) this.reed(m + 12, t + (b + 0.5) * beat, beat * 0.28, 0.012);
      this.shaker(t + b * beat, b % 2 ? 0.03 : 0.012);
    }
    const run = i % 2 ? [2, 1, 0, 1] : [0, 1, 2, 1];
    run.forEach((k, j) => this.flute(chord[k] + 24, t + j * beat * (beats / 4), beat * 0.4, 0.024));
    if (i % 4 === 3) for (let j = 0; j < 4; j++) this.glass(chord[j % 3] + 36, t + j * 0.25 * beat, 0.018, 0.8);
  }
  gala_retour(t, beat, i, chord, { beats }) {
    // Des flocons de verre et un chœur très doux
    if (i % 2 === 0) this.choir([chord[0], chord[2], chord[1] + 12], t, beat * beats * 1.9, 0.045);
    for (let j = 0; j < beats * 2; j++) if (Math.random() < 0.45) this.glass(chord[(j + i) % 3] + (j % 2 ? 36 : 24), t + j * 0.5 * beat + rnd(0, 0.05), 0.016, 1.8);
  }

  fight_ys(t, beat, i, low, chord, lead) {
    // Une gavotte lourde : tambour de bois, bourdon, et le glas de la cathédrale
    for (const [b, v] of [[0, 0.3], [0.5, 0.12], [1, 0.2], [2, 0.26], [2.5, 0.12], [3, 0.18], [3.5, 0.14]]) this.bass(low + (b === 3 ? 7 : 0), t + b * beat, v, 0.26);
    for (const [b, v, f] of [[0, 0.5, 78], [1, 0.2, 130], [2, 0.36, 78], [2.75, 0.14, 160], [3, 0.24, 130]]) this.drum(t + b * beat, v, f);
    if (i % 2 === 0) this.pad([...chord, 43], t, beat * 8, 0.055);
    if (i % 4 === 0) this.tollBell(31, t, 0.16);
    const run = [0, 1, 2, 1, 0, 2, 1, 2];
    run.forEach((n, j) => this.bow(chord[n], t + j * 0.5 * beat, 0.4 * beat, j % 4 ? 0.05 : 0.085));
    for (const [b, d, m] of lead) this.oboe(m, t + b * beat, d * beat * 0.88, 0.055);
  }

  fight_ciel(t, beat, i, low, chord, lead) {
    // Une valse qui galope : cordes serrées, timbales, et un roulement de tonnerre toutes les quatre mesures
    const base = low + (low < 41 ? 12 : 0);
    [0, 12, 7, 12, 3 + (i % 4 > 1 ? 4 : 0), 7].forEach((n, j) => this.bow(base + n, t + j * 0.5 * beat, 0.44 * beat, j % 2 ? 0.075 : j ? 0.1 : 0.17));
    this.bass(base - 12 < 31 ? base : base - 12, t, 0.26, 0.4);
    this.drum(t, 0.5, 72);
    this.drum(t + beat, 0.17, 118);
    this.drum(t + 2 * beat, 0.24, 118);
    if (i % 4 === 3) for (let j = 0; j < 9; j++) this.drum(t + (1.5 + j / 6) * beat, 0.08 + j * 0.03, 58);
    if (i % 8 === 0) this.hiss(t, 0.05, 0.16, 1.8, 'lowpass', 240, 0.6, 0.5, this.music);
    if (i % 2 === 0) this.pad(chord, t, beat * 6, 0.052);
    for (const [b, d, m] of lead) {
      this.flute(m, t + b * beat, d * beat * 0.92, 0.085);
      this.reed(m - 12, t + b * beat, d * beat * 0.92, 0.036);
    }
  }

  fight_sable(t, beat, i, low, chord, lead) {
    // Une danse de sabre : darbouka serrée, archets sur deux notes, et un bourdon qui monte des profondeurs
    this.maqsoum(t, beat, 1.5, 1);
    for (let j = 0; j < 16; j++) if (j % 4) this.tek(t + j * 0.25 * beat, j % 2 ? 0.022 : 0.04);
    const base = low + (low < 38 ? 12 : 0);
    [0, 0, 7, 0, i % 4 === 3 ? 6 : 1, 0, 7, 0].forEach((n, j) => this.bow(base + n, t + j * 0.5 * beat, 0.44 * beat, j % 4 ? 0.085 : 0.15));
    this.bass(low < 38 ? low : low - 7 > 31 ? low - 7 : low, t, 0.24, 0.4);
    if (i % 2 === 0) this.pad(chord, t, beat * 8, 0.045);
    if (i % 4 === 0) this.hiss(t, 0.6, 0.09, 1.6, 'bandpass', 520, 0.9, 1.8, this.music);
    for (const [b, d, m] of lead) {
      this.oboe(m, t + b * beat, d * beat * 0.88, 0.05);
      this.oud(m - 12, t + b * beat, 0.07);
    }
  }

  fight_miroir(t, beat, i, low, chord, lead) {
    // Un ballet : des cordes qui tremblent, des timbales, et l'air dont l'image répond un temps plus tard
    const base = low + (low < 40 ? 12 : 0);
    for (let j = 0; j < 12; j++) this.bow(chord[j % 3] - (j % 6 < 3 ? 12 : 0), t + j * 0.25 * beat, 0.2 * beat, j % 4 ? 0.036 : 0.08);
    this.bass(base, t, 0.26, 0.5);
    this.bass(base + 7, t + 2 * beat, 0.14, 0.3);
    this.drum(t, 0.46, 80);
    this.drum(t + 1.5 * beat, 0.16, 120);
    this.drum(t + 2 * beat, 0.26, 120);
    if (i % 4 === 3) for (let j = 0; j < 6; j++) this.drum(t + (2 + j / 6) * beat, 0.08 + j * 0.035, 64);
    if (i % 2 === 0) this.pad(chord, t, beat * 6, 0.05);
    if (i % 8 === 7) [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12].forEach((m, j) => this.harp(m + 12, t + (1.5 + j * 0.25) * beat, 0.05));
    for (const [b, d, m] of lead) {
      this.oboe(m, t + b * beat, d * beat * 0.9, 0.056);
      this.bow(m - 12, t + b * beat, d * beat * 0.95, 0.07);
      this.glass(this.below(m, chord), t + (b + 1) * beat, 0.05, 0.9);
    }
  }

  fight_meca(t, beat, i, low, chord, lead) {
    // Minuit approche : le balancier s'affole, les archets montent par demi-tons, et l'horloge compte les mesures
    for (let j = 0; j < 8; j++) this.tick(t + j * 0.5 * beat, j % 4 ? 0.05 : 0.09, j % 2 === 1);
    if (i % 4 === 3) for (let j = 0; j < 8; j++) this.tick(t + (2 + j / 4) * beat, 0.03 + j * 0.007, j % 2 === 1);
    const base = low + (low < 40 ? 12 : 0);
    [0, 12, 0, 7, 0, 12, i % 2 ? 11 : 8, 7].forEach((n, j) => this.bow(base + n, t + j * 0.5 * beat, 0.36 * beat, j % 4 ? 0.07 : 0.14));
    this.bass(base, t, 0.26, 0.4);
    this.bass(base, t + 2 * beat, 0.18, 0.3);
    this.drum(t, 0.46, 74);
    this.drum(t + 2 * beat, 0.3, 74);
    this.drum(t + 3.5 * beat, 0.16, 112);
    if (i % 4 === 0) this.tollBell(48, t, 0.075);
    if (i % 2 === 0) this.pad(chord, t, beat * 8, 0.045);
    for (const [b, d, m] of lead) {
      this.oboe(m, t + b * beat, d * beat * 0.7, 0.062);
      this.wood(m, t + b * beat, 0.09);
      this.pluck(m + 12, t + b * beat, 0.045);
    }
  }

  fight_cap(t, beat, i, low, chord, lead) {
    for (const [b, v] of [[0, 0.34], [1, 0.16], [1.5, 0.2], [2, 0.18]]) this.bass(low, t + b * beat, v, 0.32);
    this.drum(t, 0.5);
    this.drum(t + 1.5 * beat, 0.26, 128);
    this.drum(t + 2 * beat, 0.32, 128);
    if (i % 2 === 0) this.pad(chord, t, beat * 6, 0.05);
    for (const [b, d, m] of lead) this.reed(m - 12, t + b * beat, d * beat * 0.95, 0.05);
  }

  fight_glace(t, beat, i, low, chord, lead) {
    // Archets en croches, qui montent d'une mesure à l'autre
    const line = [0, 0, 7, 0, 12, 0, 7, i % 4 === 3 ? 11 : 3];
    line.forEach((n, j) => this.bow(low + n, t + j * 0.5 * beat, 0.5 * beat * 0.9, j % 4 ? 0.11 : 0.17));
    this.drum(t, 0.55, 74);
    this.drum(t + 2 * beat, 0.34, 74);
    if (i % 4 === 3) for (let j = 0; j < 4; j++) this.drum(t + (3 + j * 0.25) * beat, 0.16 + j * 0.06, 110);
    if (i % 2 === 0) this.pad(chord, t, beat * 8, 0.062);
    if (i % 4 === 0) this.glass(chord[2] + 24, t, 0.05, 3);
    for (const [b, d, m] of lead) this.glass(m, t + b * beat, 0.1, 0.8 + d * beat);
  }

  fight_bout(t, beat, i, low, chord, lead) {
    // Une valse noire : basse obstinée, timbales, glas toutes les quatre mesures
    const line = [0, 7, 12, 0, 6, i % 4 === 3 ? 11 : 12];
    line.forEach((n, j) => this.bow(low + (low < 38 ? 12 : 0) + n, t + j * 0.5 * beat, 0.46 * beat, j % 3 ? 0.1 : 0.17));
    this.drum(t, 0.55, 70);
    this.drum(t + beat, 0.2, 108);
    this.drum(t + 2 * beat, 0.24, 108);
    if (i % 2 === 0) this.choir(chord, t, beat * 6, 0.17);
    if (i % 4 === 0) for (const [k, v] of [[1, 0.14], [2.4, 0.06], [2.98, 0.04]]) this.tone('sine', hz(low + 12) * k, t, 0.004, v, 3.4, this.music);
    for (const [b, d, m] of lead) {
      this.reed(m - 12, t + b * beat, d * beat * 0.95, 0.045);
      this.harp(m + 12, t + b * beat, 0.06);
    }
  }

  fight_feu(t, beat, i, low, chord, lead) {
    // Tambours en 3-3-2 et marimba serré
    for (const [b, v, f] of [[0, 0.55, 80], [0.75, 0.24, 150], [1.5, 0.4, 104], [2, 0.3, 80], [2.75, 0.24, 150], [3.5, 0.34, 190]]) this.drum(t + b * beat, v, f);
    for (let j = 0; j < 16; j++) this.shaker(t + j * 0.25 * beat, j % 4 ? 0.02 : 0.045);
    for (const b of [0, 1.5, 3]) this.bass(low, t + b * beat, 0.3, 0.34);
    const run = [0, 2, 1, 2, 0, 2, 1, 0];
    run.forEach((n, j) => this.wood(chord[n], t + j * 0.5 * beat, j % 3 ? 0.07 : 0.11));
    if (i % 2 === 0) this.pad(chord, t, beat * 8, 0.04);
    for (const [b, d, m] of lead) this.reed(m - 12, t + b * beat, d * beat * 0.9, 0.055);
  }

  update(dt, night, input) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.nextBar < now - 1) this.nextBar = now + 0.05;
    while (this.nextBar < now + 0.35) this.nextBar += this.playBar(this.nextBar);
    this.feel(night, dt);
    this.follow(night, now);
    if (night?.helm && !night.over) engine(this, night.helm, now);
    if (this.guests && now > this.guests) this.giveWay(0);
  }
  // Notre musique se tait tant que d'autres jouent.
  giveWay(until) {
    const change = !this.guests !== !until;
    this.guests = until;
    if (change) this.levels(this.settings);
  }

  // Le danger ressenti : navires menacés, monstres proches, lanternes éteintes.
  feel(night, dt) {
    let level = 0;
    if (night && !night.over) {
      for (const s of night.ships) if (s.state === 'sail' && !s.ghost && ((s.danger < 3 && !s.lit) || s.held || s.frozen || s.bite > 0)) level += 0.35;
      level += Math.min(0.45, night.foes.length * 0.12) + (night.lives <= 1 ? 0.35 : 0);
    }
    this.tension += (Math.min(1, level) - this.tension) * Math.min(1, dt * 0.8);
  }

  // Sons continus : brûlure, navire accroché, alerte de récif.
  follow(night, now) {
    let burning = 0;
    if (night && !night.over) {
      for (const f of night.foes) if (f.lit && f.type !== 'pirate' && f.type !== 'meduse') burning = 1;
      if (night.ice.some((o) => o.lit)) burning = Math.max(burning, 0.35);
      const charging = night.foes.reduce((most, f) => Math.max(most, f.charge ?? 0), 0);
      if (charging > 0.1 && now - this.lastZap > 0.13) {
        this.lastZap = now;
        this.tone('square', 240 + charging * 900, now, 0.002, 0.03 + charging * 0.04, 0.06);
      }
      if (night.fires.some((f) => !f.on && f.burn > 0.05 && night.inLight(f))) burning = Math.max(burning, 0.5);
      if (night.boss && ['stun', 'erupt'].includes(night.boss.state) && night.boss.lit && !night.boss.burned) burning = 1;
      for (const s of night.ships) {
        if (s.ghost && s.lit) burning = 1;
        if (s.state !== 'sail' || s.ghost || s.raft) continue;
        // La clé d'un jouet qu'on remonte : des crans de plus en plus aigus
        if (s.lit && s.spring != null && s.spring < 1 && !s.forever && now - this.lastWind > 0.1) {
          this.lastWind = now;
          const up = s.spring;
          this.from(s.x, () => this.tone('triangle', 520 + up * 900, now, 0.001, 0.045, 0.035, this.sfx));
          this.hiss(now, 0.001, 0.07, 0.02, 'bandpass', 2300 + up * 1700, 6);
        }
        if (s.lit && !this.lastLit.has(s.id)) {
          this.lastLit.add(s.id);
          if (now - this.lastTing > 0.25) {
            this.lastTing = now;
            this.tone('sine', 880, now, 0.01, 0.05, 0.3);
            this.tone('sine', 1318, now + 0.06, 0.01, 0.04, 0.4);
          }
        } else if (!s.lit) this.lastLit.delete(s.id);
        if (s.danger < 2.6 && !s.lit) {
          if (!this.warned.has(s.id)) {
            this.warned.add(s.id);
            this.from(s.x, () => this.alarm(now));
          }
        } else if (s.danger > 5) this.warned.delete(s.id);
      }
    }
    this.burn.g.gain.setTargetAtTime(burning * 0.09, now, 0.06);
  }

  // --- Effets ------------------------------------------------------------------

  // Un navire file droit sur un récif.
  alarm(t) {
    for (const d of [0, 0.17]) this.tone('triangle', 660, t + d, 0.004, 0.26, 0.22);
  }

  // Un jouet en caoutchouc qu'on presse, puis qu'on lâche.
  squeak(t, f, v) {
    this.tone('triangle', f, t, 0.012, v, 0.09, this.sfx, 1.7);
    this.tone('square', f * 1.6, t + 0.1, 0.01, v * 0.35, 0.13, this.sfx, 0.55);
    this.tone('triangle', f * 1.7, t + 0.1, 0.01, v, 0.15, this.sfx, 0.5);
    this.hiss(t, 0.01, v * 0.4, 0.2, 'bandpass', f * 2.4, 2.5, 0.7);
  }
  // Cuivres de poche : [note, début, durée].
  fanfare(t, notes, v) {
    for (const [m, at, d] of notes) {
      this.horn(hz(m), t + at, d, v);
      this.horn(hz(m) * 1.004, t + at + 0.01, d, v * 0.6);
    }
  }
  // Les imprévus de la nuit. Renvoie vrai si l'événement en était un.
  oddEvent(e, t, night) {
    const air = !!night?.plan.air;
    const dry = !!night?.plan.dry;
    const glass = !!night?.plan.glass;
    const gears = !!night?.plan.gears;
    // Un poisson de fer-blanc : sa clé qui tourne, et sa queue qui claque
    const whirr = (at, k = 1) => {
      for (let i = 0; i < 7; i++) this.tick(at + i * 0.045, 0.2 * (1 - i * 0.08), i % 2 === 1, this.sfx);
      this.tone('triangle', 740 * k, at, 0.004, 0.09, 0.3, this.sfx, 1.35);
    };
    // Des enfants qui rient, et leurs patins
    const giggle = (at, k = 1) => {
      for (let i = 0; i < 4; i++) this.tone('triangle', (980 - i * 90) * k * rnd(0.96, 1.05), at + i * 0.085, 0.008, 0.09, 0.07, this.sfx, 1.12);
      this.hiss(at, 0.05, 0.12, 0.26, 'highpass', 4600, 0.9, 0.7);
    };
    // Un jappement de fennec
    const yip = (at, k = 1) => this.tone('triangle', 900 * k * rnd(0.95, 1.08), at, 0.006, 0.12, 0.07, this.sfx, 1.6);
    switch (e.type) {
      case 'canard': for (const [at, f] of [[0, 620], [0.5, 700], [0.85, 780]]) this.squeak(t + at, f, 0.14); break;
      case 'coin': this.squeak(t, 700 * rnd(0.92, 1.1), 0.2); break;
      case 'adopte':
        for (let i = 0; i < 4; i++) this.squeak(t + i * 0.16, 620 * Math.pow(1.122, i * 2), 0.09);
        [74, 79, 83, 86, 91].forEach((m, i) => this.bell(m, t + 0.6 + i * 0.09, 0.09));
        break;
      case 'pschitt':
        this.hiss(t, 0.03, 0.22, 2.1, 'bandpass', 900, 1.6, 2.6);
        for (let i = 0; i < 26; i++) this.tone('sawtooth', 150 + i * 5 + rnd(-12, 12), t + i * 0.08, 0.004, 0.05, 0.06, this.sfx, 0.8);
        break;
      case 'dauphins':
        if (gears) [0, 0.3, 0.62, 0.86].forEach((at, i) => whirr(t + at, 1 + i * 0.12));
        else if (glass) [0, 0.45, 0.8].forEach((at, i) => giggle(t + at, 1 + i * 0.12));
        else if (dry) [0, 0.11, 0.3, 0.62, 0.71, 0.95].forEach((at, i) => yip(t + at, i % 2 ? 1.2 : 1));
        else if (air) for (let i = 0; i < 7; i++) this.horn([349, 392, 330][i % 3] * rnd(0.97, 1.03), t + i * 0.26 + rnd(0, 0.06), 0.02, 0.05);
        else for (let i = 0; i < 6; i++) {
          const at = t + i * 0.21 + rnd(0, 0.05);
          this.tone('sine', rnd(1700, 2300), at, 0.03, 0.09, 0.16, this.sfx, i % 2 ? 1.8 : 0.62);
        }
        break;
      case 'escorte':
        if (air) this.horn(440, t, 0.03, 0.05);
        else if (gears) whirr(t, 1.1);
        else if (glass) giggle(t, 1.1);
        else if (dry) [0, 0.12].forEach((at, i) => yip(t + at, 1 + i * 0.25));
        else {
          this.tone('sine', 1500, t, 0.03, 0.08, 0.16, this.sfx, 2.1);
          this.tone('sine', 3000, t + 0.2, 0.02, 0.06, 0.14, this.sfx, 0.6);
          for (let i = 0; i < 9; i++) this.hiss(t + 0.36 + i * 0.022, 0.001, 0.07, 0.01, 'highpass', 5200, 0.8);
        }
        [79, 86].forEach((m, i) => this.bell(m, t + 0.1 + i * 0.1, 0.05));
        break;
      case 'regate':
        for (let i = 0; i < 5; i++) this.hiss(t + i * 0.13, 0.01, 0.12, 0.09, 'bandpass', 700 + i * 90, 1.4, 0.6);
        this.fanfare(t + 0.15, [[62, 0, 0.04], [67, 0.16, 0.04], [71, 0.32, 0.04], [74, 0.48, 0.22]], 0.035);
        break;
      case 'salut': this.bell([74, 76, 79, 81, 86][e.count - 1], t, 0.09); break;
      case 'regatiers': [74, 79, 83, 86, 91, 95].forEach((m, i) => this.bell(m, t + 0.14 + i * 0.075, 0.08)); break;
      case 'arrivee':
        this.hiss(t, 0.001, 0.5, 0.4, 'lowpass', 2400, 0.7, 0.2);
        this.tone('sine', 130, t, 0.002, 0.25, 0.2, this.sfx, 0.4);
        break;
      case 'contrebandier':
        [[45, 0], [46, 0.24], [45, 0.48], [46, 0.72], [45, 0.96], [52, 1.12], [51, 1.28]].forEach(([m, at]) => {
          this.tone('triangle', hz(m), t + at, 0.004, 0.2, 0.17);
          this.tone('triangle', hz(m + 24), t + at, 0.003, 0.08, 0.24);
        });
        break;
      case 'pris':
        // Un coup de sifflet à roulette
        for (let i = 0; i < 16; i++) this.tone('sine', i % 2 ? 2350 : 2620, t + i * 0.028, 0.004, 0.09, 0.03);
        for (let i = 0; i < 3; i++) this.tone('sine', 190 - i * 20, t + 0.55 + i * 0.13, 0.003, 0.2, 0.12, this.sfx, 0.55);
        break;
      case 'ballot':
        this.tone('triangle', 210, t, 0.002, 0.24, 0.1, this.sfx, 0.6);
        [71, 76, 79].forEach((m, i) => this.bell(m, t + 0.07 + i * 0.07, 0.07));
        break;
      case 'file': [58, 57, 56, 51].forEach((m, i) => {
        this.tone('triangle', hz(m), t + i * 0.13, 0.004, 0.16, 0.24);
        this.tone('triangle', hz(m + 12), t + i * 0.13, 0.004, 0.09, 0.24);
      }); break;
      case 'invite': this.fanfare(t, [[67, 0, 0.03], [67, 0.14, 0.03], [67, 0.28, 0.03], [72, 0.44, 0.2], [71, 0.8, 0.04], [74, 0.96, 0.34]], 0.045); break;
      case 'audience':
        this.fanfare(t, [[72, 0, 0.05], [76, 0.16, 0.05], [79, 0.32, 0.36]], 0.045);
        [84, 88, 91, 96].forEach((m, i) => this.bell(m, t + 0.34 + i * 0.08, 0.07));
        break;
      case 'dormeur':
        // Un bâillement, puis le début d'une berceuse
        this.tone('triangle', 330, t, 0.35, 0.14, 0.7, this.sfx, 0.5);
        this.hiss(t, 0.4, 0.07, 0.7, 'bandpass', 900, 1.2, 0.5);
        [76, 79, 72, 76, 74].forEach((m, i) => this.bell(m, t + 0.9 + i * 0.24, 0.05));
        break;
      case 'ronfle':
        for (let i = 0; i < 13; i++) this.hiss(t + i * 0.055, 0.012, 0.08 + i * 0.02, 0.045, 'bandpass', 420 + i * 16, 3);
        this.tone('sine', 1250, t + 1, 0.12, 0.05, 0.6, this.sfx, 0.55);
        break;
      case 'grogne': [0, 0.17].forEach((at, i) => this.roar(t + at, 230 + i * 50, 0.2, 0.24)); break;
      case 'reveil':
        // Le réveille-matin
        for (let i = 0; i < 18; i++) this.bell(i % 2 ? 95 : 98, t + i * 0.045, 0.035);
        this.roar(t + 0.75, 190, 0.35, 0.16);
        break;
      case 'songe': [72, 76, 79, 84, 83, 79, 88].forEach((m, i) => this.bell(m, t + i * 0.13, 0.08)); break;
      case 'sousmarin': for (const [at, v] of [[0, 0.2], [0.5, 0.08], [1, 0.03]]) this.tone('sine', 1180, t + at, 0.004, v, 0.9, this.sfx, 0.96); break;
      case 'periscope':
        this.tone('sine', 1180, t, 0.004, 0.1, 0.5, this.sfx, 0.96);
        for (let i = 0; i < 6; i++) this.tone('sine', 420 + i * 60, t + 0.05 + i * 0.05, 0.004, 0.1, 0.05, this.sfx, 1.5);
        break;
      case 'vu': [79, 83].forEach((m, i) => this.tone('square', hz(m + (e.count - 1) * 2), t + i * 0.1, 0.004, 0.14, 0.12)); break;
      case 'surface':
        this.hiss(t, 0.05, 0.3, 0.9, 'bandpass', 1500, 0.8, 0.4);
        // Le klaxon du bord
        this.horn(233, t + 0.35, 0.12, 0.07);
        this.horn(370, t + 0.55, 0.2, 0.09);
        this.horn(233, t + 0.85, 0.3, 0.07);
        break;
      case 'torpille':
        this.hiss(t, 0.02, 0.3, 0.4, 'bandpass', 700, 1.4, 2.4);
        this.hiss(t + 0.35, 0.002, 0.5, 0.5, 'lowpass', 1500, 0.7, 0.2);
        this.tone('triangle', 160, t + 0.35, 0.002, 0.4, 0.4, this.sfx, 0.35);
        break;
      case 'cachette': [[0, 1180], [0.35, 990], [0.7, 790]].forEach(([at, f]) => this.tone('sine', f, t + at, 0.004, 0.1, 0.4, this.sfx, 0.94)); break;
      case 'orchestre':
        // On s'accorde
        [69, 57, 76, 69, 64].forEach((m, i) => this.reed(m, t + i * 0.22, 0.6 - i * 0.06, 0.035, this.sfx));
        break;
      case 'note': this.waltz(e.i, t); break;
      case 'ovation':
        [57, 64, 69, 73, 76, 81].forEach((m) => this.reed(m, t, 0.7, 0.03, this.sfx));
        for (let i = 0; i < 60; i++) this.hiss(t + 0.35 + rnd(0, 1.5), 0.002, 0.11 * rnd(0.5, 1), 0.03, 'bandpass', rnd(1100, 2300), 1.6);
        break;
      case 'moutons':
        this.bleat(t, 1);
        this.bleat(t + 0.55, 1.35, 0.6);
        this.bleat(t + 1.05, 0.8, 0.8);
        break;
      case 'bele': this.bleat(t, rnd(0.85, 1.35), 0.8); break;
      case 'bercail':
        // La clochette du collier : chaque mouton rentré sonne plus haut
        [0, 0.12, 0.3].forEach((at, i) => this.cowbell(t + at, 0.94 + e.count * 0.09, 0.13 - i * 0.03));
        this.bell(67 + [0, 0, 2, 4, 7, 12][Math.min(e.count, 5)], t + 0.1, 0.08);
        break;
      case 'troupeau':
        for (let i = 0; i < 14; i++) this.cowbell(t + i * 0.085 + rnd(0, 0.03), [1, 1.12, 1.26, 1.5, 1.68][i % 5], 0.09);
        [72, 76, 79, 84].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.12, 0.08));
        this.bleat(t + 0.95, 1.1);
        break;
      case 'boule':
        // L'aiguille se pose sur le disque
        for (let i = 0; i < 14; i++) this.hiss(t + rnd(0, 1.1), 0.001, rnd(0.04, 0.12), 0.012, 'bandpass', rnd(1800, 4200), 2);
        [57, 64, 69, 76].forEach((m, i) => this.reed(m, t + 0.5 + i * 0.1, 0.7 - i * 0.1, 0.03, this.sfx));
        break;
      case 'disco': this.disco(e.i, e.soft, t); break;
      case 'fievre':
        for (let i = 0; i < 12; i++) this.reed(69 + [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19][i], t + i * 0.045, 0.06, 0.045, this.sfx);
        this.hiss(t + 0.5, 0.002, 0.2, 1.1, 'highpass', 5200);
        [76, 81, 88].forEach((m) => this.reed(m, t + 0.54, 0.5, 0.035, this.sfx));
        break;
      case 'reverberes':
        for (let i = 0; i < 9; i++) this.tone('sine', rnd(240, 420), t + i * 0.09, 0.006, 0.1, 0.08, this.sfx, 1.7);
        LAMPS.forEach((m, i) => this.bell(m - 12, t + 0.5 + i * 0.05, 0.05));
        break;
      case 'montre': this.lamp(e.i, t, 0.8); break;
      case 'attente': [72, 79].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.13, 0.008, 0.09, 0.12)); break;
      case 'lampe':
        this.lamp(e.i, t, 1);
        this.bell(LAMPS[e.i % 4] + 12, t + 0.06, 0.05);
        break;
      case 'fausse':
        [50, 49].forEach((m, i) => this.tone('square', hz(m), t + i * 0.16, 0.008, 0.09, 0.2));
        this.hiss(t + 0.1, 0.01, 0.16, 0.5, 'bandpass', 1500, 0.8, 0.35);
        break;
      case 'bonsoir':
        LAMPS.forEach((m, i) => this.lamp(i, t + 0.22 + i * 0.1, 0.6));
        [84, 88, 91, 96].forEach((m, i) => this.bell(m, t + 0.7 + i * 0.09, 0.07));
        break;
      case 'replonge': for (let i = 0; i < 9; i++) this.tone('sine', 520 - i * 34, t + i * 0.09, 0.006, 0.1, 0.08, this.sfx, 0.6); break;
      case 'impatient': this.fanfare(t, [[63, 0, 0.12], [62, 0.3, 0.12], [61, 0.6, 0.12], [60, 0.9, 0.5]], 0.035); break;
      default: return false;
    }
    return true;
  }
  // La java de la barge, un temps à la fois : la basse, les accords, et l'accordéon.
  waltz(i, t) {
    this.giveWay(t + 1.1);
    const bar = Math.floor(i / 3) % JAVA.chords.length;
    const [root, ...chord] = JAVA.chords[bar];
    if (i % 3 === 0) {
      this.tone('triangle', hz(root), t, 0.006, 0.26, 0.3);
      this.hiss(t, 0.002, 0.08, 0.05, 'lowpass', 900);
    } else for (const m of chord) this.reed(m, t, 0.05, 0.024, this.sfx);
    const now = JAVA.tune[i % JAVA.tune.length];
    now.forEach((m, k) => m && this.reed(m, t + (k * 0.3) / now.length, now.length > 1 ? 0.1 : 0.24, 0.075, this.sfx));
  }
  // La boule à facettes. `soft` : elle ralentit, on n'entend plus que la basse.
  disco(i, soft, t) {
    this.giveWay(t + 1.1);
    const [root, ...chord] = TUBE.chords[Math.floor(i / 8) % 4];
    const v = soft ? 0.5 : 1;
    this.tone('triangle', hz(root + (i % 2 ? 12 : 0)), t, 0.006, 0.2 * v, 0.15);
    if (i % 2) this.hiss(t, 0.002, 0.07 * v, 0.09, 'highpass', 7600);
    else this.tone('sine', 128, t, 0.003, 0.26 * v, 0.14, this.sfx, 0.4);
    if (soft) return;
    if (i % 4 === 2) this.hiss(t, 0.002, 0.13, 0.1, 'bandpass', 1700, 0.9);
    if (i % 8 === 3 || i % 8 === 6) for (const m of chord) this.tone('square', hz(m), t, 0.004, 0.022, 0.07);
    const m = TUBE.tune[i % 32];
    if (m) this.reed(m, t, 0.12, 0.06, this.sfx);
  }
  lamp(i, t, v) {
    const m = LAMPS[i % 4];
    this.bell(m, t, 0.12 * v);
    this.tone('triangle', hz(m), t, 0.012, 0.13 * v, 0.42);
  }
  // Bêêê : une voix de nez, qui tremble. `k` : du bélier (0,8) à l'agneau (1,4).
  bleat(t, k = 1, v = 1) {
    for (let i = 0; i < 9; i++) {
      const f = 415 * k * (1 + 0.05 * Math.sin((i / 8) * Math.PI)) * (i % 2 ? 0.97 : 1.02);
      const swell = Math.min(1, 0.4 + i * 0.3) * Math.min(1, (9 - i) / 4);
      this.tone('sawtooth', f, t + i * 0.062, 0.012, 0.055 * v * swell, 0.055);
      this.hiss(t + i * 0.062, 0.01, 0.04 * v * swell, 0.04, 'bandpass', 1750 * k, 5);
    }
  }
  // Une clochette de tôle, au cou d'un mouton
  cowbell(t, k, v) {
    for (const [f, a] of [[587, 1], [845, 0.8], [1290, 0.35]]) this.tone('square', f * k, t, 0.002, v * a * 0.4, 0.13);
  }
  // Grelots au trot : `n` foulées de quatre coups.
  sleighBells(t, n, v) {
    for (let i = 0; i < n * 4; i++) {
      const at = t + i * 0.2;
      const k = v * (i % 4 ? 0.6 : 1) * Math.min(1, (n * 4 - i) / 6);
      for (const f of [4180, 5230, 6640]) this.tone('sine', f * rnd(0.985, 1.015), at + rnd(0, 0.012), 0.002, k * 0.5, 0.16);
      this.hiss(at, 0.002, k, 0.07, 'highpass', 7000, 0.8);
    }
  }
  bell(m, t, v) {
    for (const [k, a, d] of [[1, 1, 1.8], [2.01, 0.5, 1.2], [2.76, 0.35, 0.8], [5.4, 0.14, 0.35], ...(m < 47 ? [[6.7, 0.24, 1], [9.1, 0.16, 0.6]] : [])]) this.tone('sine', hz(m) * k, t, 0.003, v * a, d, this.sfx, 0, true);
  }
  horn(f, t, d, v) {
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = Math.max(f * 4.5, 760);
    const g = this.silent();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.12);
    g.gain.setValueAtTime(v, t + d);
    g.gain.linearRampToValueAtTime(0.0001, t + d + 0.35);
    flt.connect(g).connect(this.sfx);
    for (const c of [-6, 0, 7]) {
      const o = this.osc('sawtooth', f, t, d + 0.4);
      o.detune.value = c;
      o.connect(flt);
    }
  }
  roar(t, f, d, v) {
    const o = this.osc('sawtooth', f, t, d + 0.1);
    o.frequency.linearRampToValueAtTime(f * 1.5, t + d * 0.3);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + d);
    const m = this.osc('square', f * 0.37, t, d + 0.1);
    const mg = this.ctx.createGain();
    mg.gain.value = f * 0.8;
    m.connect(mg).connect(o.frequency);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(300, t);
    flt.frequency.linearRampToValueAtTime(1300, t + d * 0.3);
    flt.frequency.linearRampToValueAtTime(200, t + d);
    o.connect(flt);
    this.env(flt, t, 0.12, v, d, this.sfx);
    this.hiss(t, 0.1, v * 0.4, d * 0.8, 'bandpass', 420, 0.8, 0.5);
  }
  // Le rire d'une pie
  chatter(t, v) {
    for (let i = 0; i < 6; i++) {
      this.hiss(t + i * 0.055, 0.003, v * 2.2, 0.035, 'bandpass', 2600 - i * 90, 5);
      this.tone('square', 1250 - i * 40, t + i * 0.055, 0.003, v * 0.5, 0.035);
    }
  }
  // Le cri d'un rapace, qui tombe
  shriek(t, v) {
    for (const [k, d] of [[0, 0.16], [0.2, 0.55]]) {
      this.tone('sawtooth', 1850, t + k, 0.02, v * 0.5, d, this.sfx, 0.62);
      this.tone('sine', 2480, t + k, 0.02, v, d, this.sfx, 0.6);
      this.hiss(t + k, 0.02, v * 0.7, d, 'bandpass', 2600, 4, 0.6);
    }
  }
  // Un coup de tonnerre : le claquement, puis le roulement
  thunder(t, v) {
    this.hiss(t, 0.001, v, 0.22, 'highpass', 1500, 0.5, 0.4);
    this.hiss(t + 0.03, 0.01, v * 1.1, 1.9, 'lowpass', 520, 0.5, 0.2);
    for (const [k, w] of [[0.02, 0.9], [0.34, 0.45], [0.75, 0.3]]) this.tone('sine', 62, t + k, 0.006, v * w, 0.7, this.sfx, 0.5);
  }
  // Le chant de la baleine : une plainte qui glisse
  whale(t, v) {
    const o = this.osc('triangle', 180, t, 2.4);
    o.frequency.linearRampToValueAtTime(330, t + 0.7);
    o.frequency.linearRampToValueAtTime(210, t + 1.4);
    o.frequency.linearRampToValueAtTime(140, t + 2.2);
    this.env(o, t, 0.35, v, 1.9, this.sfx);
    this.tone('sine', 90, t, 0.3, v * 0.8, 1.6, this.sfx, 1.6);
  }
  // Le cri d'un cygne : deux notes cuivrées, dont la seconde s'affaisse
  swan(t, v, k = 1) {
    for (const [at, f, d] of [[0, 494, 0.16], [0.24, 415, 0.62]]) {
      const o = this.tone('sawtooth', f * k, t + at, 0.035, v * 0.5, d, this.sfx, 0.88);
      o.detune.setValueAtTime(-60, t + at);
      o.detune.linearRampToValueAtTime(0, t + at + 0.08);
      this.tone('triangle', f * k * 2.01, t + at, 0.03, v * 0.42, d * 0.8, this.sfx, 0.88);
      this.tone('sine', f * k, t + at, 0.04, v * 0.5, d, this.sfx, 0.88);
    }
  }
  knock(t, hits) {
    this.tone('sine', 165 + hits * 22, t, 0.002, 0.34 + hits * 0.1, 0.16, this.sfx, 0.6);
    this.hiss(t, 0.001, 0.2 + hits * 0.08, 0.05, 'bandpass', 900 + hits * 260, 2.4);
    if (hits > 1) this.tone('sine', 1300 + hits * 240, t + 0.02, 0.001, 0.05 * hits, 0.18);
  }
  // Le verre qui casse : des éclats aigus, de plus en plus rares
  shards(t, v, n = 9) {
    for (let i = 0; i < n; i++) this.tone('sine', rnd(2100, 5200), t + (i / n) ** 1.6 * 0.6, 0.001, v * (1 - i / n) * 0.5, rnd(0.06, 0.22));
    this.hiss(t, 0.001, v, 0.14, 'highpass', 3600, 0.6, 0.7);
  }
  crash(t, v) {
    this.hiss(t, 0.003, v * 0.8, 0.5, 'lowpass', 1700, 0.4, 0.18);
    this.hiss(t + 0.05, 0.01, v * 0.3, 0.9, 'bandpass', 2400, 0.4, 0.3);
    this.tone('sine', 95, t, 0.004, v * 0.9, 0.5, this.sfx, 0.4);
  }

  play(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (name === 'choix') [74, 78, 81, 86].forEach((m, i) => this.bell(m, t + i * 0.07, 0.07));
    else if (name === 'papier') {
      // Une grande page qu'on déplie.
      for (const [k, v, f] of [[0, 0.16, 2600], [0.09, 0.22, 3400], [0.2, 0.12, 2100], [0.27, 0.18, 4200]]) this.hiss(t + k, 0.02, v, 0.11, 'bandpass', f, 0.9);
    } else if (name === 'visite') {
      // Trois coups à la porte.
      for (const k of [0, 0.17, 0.4]) {
        this.tone('sine', 170, t + k, 0.002, 0.34, 0.12, this.sfx, 0.6);
        this.hiss(t + k, 0.001, 0.5, 0.13, 'bandpass', 760, 1.2);
      }
    } else if (name === 'marche') [69, 74, 78, 81].forEach((m, i) => this.bell(m, t + i * 0.08, 0.07));
    else if (name === 'merveille') {
      // Un grand accord qui monte, puis scintille.
      [50, 57, 62, 66].forEach((m) => this.tone('triangle', hz(m), t, 0.02, 0.09, 2.2));
      [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => this.bell(m, t + 0.08 + i * 0.075, 0.07));
    } else if (name === 'exploit') [81, 86, 90, 93].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.08, 0.06));
    else if (name === 'lueur') {
      // Une lueur au loin : trois notes de verre qui ne se résolvent pas.
      [67, 73, 78].forEach((m, i) => {
        this.tone('sine', hz(m), t + i * 0.22, 0.012, 0.09, 2.2);
        this.tone('sine', hz(m) * 2.76, t + i * 0.22, 0.004, 0.018, 0.9);
      });
      this.tone('sine', 196, t, 0.5, 0.05, 2.2, this.sfx, 1.06);
    }
    else if (name === 'cap') {
      // Deux coups de corne, puis le moteur de la Bernique.
      for (const [k, d] of [[0, 0.13], [0.24, 0.42]]) for (const m of [50, 57.1]) this.tone('triangle', hz(m), t + k, 0.03, 0.1, d, this.sfx);
      for (let i = 0; i < 9; i++) this.tone('sine', 78, t + 0.2 + i * 0.105, 0.004, 0.2 - i * 0.014, 0.07, this.sfx, 0.7);
    }
    // Une pièce qui tinte et retombe.
    else if (name === 'jeton') [90, 97, 95, 102].forEach((m, i) => this.bell(m, t + i * 0.09, 0.07));
    // Un pinceau mouillé qui passe, puis un seau qu'on vide sur un mur.
    else if (name === 'pinceau') {
      if (t < this.brushed) return;
      this.brushed = t + 0.075;
      this.hiss(t, 0.012, 0.17, 0.1, 'bandpass', 1500 + Math.random() * 1100, 1.1, 0.7);
    } else if (name === 'seau') {
      this.hiss(t, 0.02, 0.36, 0.42, 'bandpass', 1100, 0.7, 0.4);
      for (let i = 0; i < 4; i++) this.tone('sine', 520 - i * 70, t + 0.1 + i * 0.07, 0.004, 0.06, 0.08, this.sfx, 0.6);
    }
    else if (name === 'clic') this.tone('triangle', 660, t, 0.003, 0.2, 0.16);
  }

  event(e, night) {
    if (this.ctx) this.from(e.x, () => this.ring(e, night));
  }
  ring(e, night) {
    const t = this.ctx.currentTime;
    if (this.oddEvent(e, t, night)) return;
    if ((night ? night.relay : this.sceneName === 'titre') && RELAY_SOUNDS[e.type]) return RELAY_SOUNDS[e.type](this, t, e, night);
    if (night?.helm && HELM_SOUNDS[e.type]) return HELM_SOUNDS[e.type](this, t, e, night);
    if (night?.fog && FOG_SOUNDS[e.type]) return FOG_SOUNDS[e.type](this, t, e);
    if (!night && SAFARI_SOUNDS[e.type]) return SAFARI_SOUNDS[e.type](this, t, e);
    const afoot = !night && (SEEK_SOUNDS[e.type] ?? FRAY_SOUNDS[e.type]);
    if (afoot) return afoot(this, t, e);
    if (!night && GLOBE_SOUNDS[e.type]) return GLOBE_SOUNDS[e.type](this, t, e);
    if (night?.lamparo && LAMPARO_SOUNDS[e.type]) return LAMPARO_SOUNDS[e.type](this, t, e);
    const scale = [74, 77, 79, 81, 84, 86, 89, 91];
    switch (e.type) {
      case 'port': {
        const m = scale[Math.min(scale.length - 1, Math.max(0, (e.combo ?? 1) - 1))];
        this.bell(m, t, 0.13);
        this.bell(m + 7, t + 0.13, 0.09);
        break;
      }
      case 'justesse':
        // Un souffle retenu, puis relâché.
        this.hiss(t, 0.12, 0.12, 0.28, 'bandpass', 1500, 0.8);
        this.bell(83, t + 0.16, 0.08);
        this.bell(90, t + 0.26, 0.07);
        break;
      case 'navire': this.horn(PITCH[e.kind] ?? 160, t, 0.38, 0.045); break;
      case 'perdu':
        this.crash(t, 0.5);
        [62, 58, 53].forEach((m, i) => this.horn(hz(m - 12), t + 0.25 + i * 0.22, 0.16, 0.06));
        break;
      case 'rescape': [69, 74, 78, 81, 86].forEach((m, i) => this.bell(m, t + i * 0.09, 0.1)); break;
      case 'englouti': this.tone('sine', 300, t, 0.02, 0.14, 0.9, this.sfx, 0.3); break;
      case 'rage': this.roar(t, 48, 2, 0.42); break;
      case 'choc': case 'heurt':
        this.tone('sine', 150, t, 0.003, 0.45, 0.36, this.sfx, 0.5);
        this.hiss(t, 0.002, 0.7, 0.4, 'bandpass', 900, 0.8, 0.6);
        this.tone('triangle', 520, t, 0.002, 0.24, 0.24, this.sfx, 0.5);
        break;
      case 'brule':
        this.hiss(t, 0.01, 0.2, 0.6, 'bandpass', 1800, 0.7, 2.6);
        [81, 86, 89].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.05, 0.004, 0.06, 0.45));
        break;
      case 'monstre':
        if (e.kind === 'ombre') this.roar(t, 70, 0.9, 0.14);
        else if (e.kind === 'feu') this.tone('sine', 1500, t, 0.3, 0.05, 0.9, this.sfx, 0.7);
        else if (e.kind === 'givre') [98, 93, 91].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.09, 0.01, 0.035, 0.9));
        else if (e.kind === 'narval') [0, 0.5, 1].forEach((d) => this.horn(233, t + d, 0.16, 0.07));
        else if (e.kind === 'pie') this.chatter(t, 0.12);
        else if (e.kind === 'nimbe') this.hiss(t, 0.3, 0.3, 1.3, 'bandpass', 340, 0.8, 1.7);
        else if (e.kind === 'tonnerre') this.shriek(t, 0.05);
        else if (e.kind === 'scorpion') for (let i = 0; i < 8; i++) this.hiss(t + i * 0.055 + (i > 3 ? 0.16 : 0), 0.001, 0.42, 0.03, 'bandpass', i % 2 ? 3100 : 2300, 6); // des pinces
        else if (e.kind === 'djinn') {
          this.hiss(t, 0.25, 0.26, 1.2, 'bandpass', 500, 2.4, 3.2);
          [62, 63, 66, 69].forEach((m, i) => this.tone('sine', hz(m + 12), t + 0.1 + i * 0.12, 0.02, 0.05, 0.4, this.sfx, 1.06));
        } else if (e.kind === 'mirage') [86, 87, 90].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.16, 0.12, 0.05, 0.9, this.sfx, 1.02));
        else if (e.kind === 'double') [330, 247].forEach((f, i) => this.tone('sawtooth', f, t + i * 0.3, 0.26, 0.055, 0.05, this.sfx, 1.03)); // une corne qui s'enfle, puis coupe net
        else if (e.kind === 'gerris') for (let i = 0; i < 6; i++) this.hiss(t + i * 0.07 + (i > 2 ? 0.14 : 0), 0.004, 0.34, 0.05, 'bandpass', 4300 - i * 180, 7, 0.7); // six pattes sur du verre
        else if (e.kind === 'souris') [0, 0.09, 0.26].forEach((d, i) => this.squeak(t + d, 1500 + i * 180, 0.1)); // et ses petites roues
        else if (e.kind === 'aimant') [98, 98.7].forEach((f) => this.tone('sawtooth', f, t, 0.3, 0.07, 1.1, this.sfx, 1.5)); // un bourdon qui monte
        else if (e.kind === 'coucou') [[79, 0], [75, 0.3]].forEach(([m, d]) => this.tone('sine', hz(m), t + d, 0.03, 0.09, 0.24, this.sfx, 0.99));
        else if (e.kind === 'marteau') {
          this.tone('sine', 150, t, 0.5, 0.2, 1.4, this.sfx, 0.7);
          this.hiss(t, 0.5, 0.18, 1.2, 'bandpass', 380, 2, 1.6);
        } else if (e.kind === 'oubli') [45, 46].forEach((m) => this.tone('sine', hz(m), t, 0.9, 0.09, 2.2, this.sfx, 0.9));
        else if (e.kind === 'pirate') [50, 50, 56, 55].forEach((m, i) => this.horn(hz(m), t + i * 0.17, 0.1, 0.05));
        else if (e.kind === 'ermite') for (let i = 0; i < 7; i++) this.hiss(t + i * 0.09, 0.002, 0.5, 0.08, 'bandpass', 700 + (i % 2) * 380, 3); // des pattes sur la pierre
        else if (e.kind === 'phalene') for (let i = 0; i < 9; i++) this.hiss(t + i * 0.07, 0.012, 0.7 - i * 0.05, 0.08, 'bandpass', i % 2 ? 680 : 520, 1.6); // des ailes de velours
        else if (e.kind === 'sirene') this.tone('sine', 587, t, 0.25, 0.05, 1.1, this.sfx, 1.12);
        else if (e.kind === 'kraken') for (let i = 0; i < 6; i++) this.tone('sine', rnd(260, 420), t + i * 0.13 + rnd(0, 0.05), 0.01, 0.09, 0.12, this.sfx, 1.9); // des bulles
        else if (e.kind === 'murene') this.hiss(t, 0.2, 0.28, 0.9, 'bandpass', 760, 2, 0.6);
        else if (e.kind === 'meduse') [84, 88].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.14, 0.05, 0.05, 0.7, this.sfx, 1.05));
        break;
      case 'ceinture':
        // Le liège éclate, puis la coque rebondit.
        this.hiss(t, 0.001, 0.6, 0.09, 'bandpass', 900, 1.2, 0.5);
        for (const [at, f] of [[0, 210], [0.13, 330], [0.24, 440]]) this.tone('sine', f, t + at, 0.004, 0.2 - at * 0.4, 0.22, this.sfx, 1.5);
        this.hiss(t + 0.05, 0.02, 0.24, 0.7, 'lowpass', 1100, 0.5, 0.4);
        break;
      case 'dechire':
        for (let i = 0; i < 9; i++) this.hiss(t + i * 0.045, 0.002, 0.34, 0.05, 'bandpass', 1500 + (i % 3) * 420, 3);
        this.tone('sawtooth', 130, t, 0.01, 0.12, 0.6, this.sfx, 0.5);
        break;
      case 'repris':
        // Le naufrage, à l'envers : l'eau se referme et la coque remonte.
        this.hiss(t, 0.6, 0.34, 0.12, 'lowpass', 500, 0.6, 3);
        this.tone('sine', 90, t, 0.4, 0.28, 0.5, this.sfx, 2.6);
        [74, 81].forEach((m, i) => this.bell(m, t + 0.62 + i * 0.11, 0.11));
        break;
      case 'harpon':
        this.hiss(t, 0.002, 0.6, 0.34, 'bandpass', 1800, 0.7, 0.4);
        this.tone('sawtooth', 700, t, 0.002, 0.2, 0.34, this.sfx, 0.2);
        this.tone('sine', 110, t + 0.08, 0.004, 0.5, 0.35, this.sfx, 0.5);
        break;
      case 'vol':
        this.chatter(t, 0.09);
        this.tone('triangle', 880, t + 0.1, 0.01, 0.12, 0.7, this.sfx, 0.35);
        break;
      case 'rendu': [81, 88].forEach((m, i) => this.bell(m, t + i * 0.09, 0.08)); break;
      case 'perdu-cap': this.tone('sine', 520, t, 0.03, 0.08, 0.9, this.sfx, 0.55); break;
      case 'porte':
        this.tone('sine', 330, t, 0.05, 0.12, 0.5, this.sfx, 3);
        [83, 90, 95, 98].forEach((m, i) => this.tone('sine', hz(m), t + 0.12 + i * 0.05, 0.01, 0.06, 1));
        break;
      case 'etoile': [78, 83, 86, 90, 95].forEach((m, i) => this.bell(m, t + i * 0.06, 0.07)); break;
      case 'brasier': {
        // Chaque feu allumé sonne plus haut que le précédent
        const k = night.fires?.filter((f) => f.on).length ?? 1;
        this.hiss(t, 0.02, 0.4, 0.9, 'lowpass', 500, 0.6, 3);
        this.bell([66, 71, 74, 78][k - 1] ?? 78, t + 0.05, 0.13);
        break;
      }
      case 'souffle':
        this.hiss(t, 0.02, 0.3, 0.7, 'bandpass', 1500, 0.6, 0.2);
        this.tone('sine', 370, t, 0.02, 0.12, 0.6, this.sfx, 0.5);
        break;
      case 'fendu':
        this.crash(t, 0.6);
        [47, 54, 59, 66, 71].forEach((m, i) => this.bell(m, t + i * 0.03, 0.1));
        break;
      // La dernière nuit
      case 'ami':
        if (e.who === 'leviathan') this.roar(t, 44, 2.2, 0.12);
        else if (e.who === 'baleine') this.whale(t, 0.16);
        else if (e.who === 'ver') this.roar(t, 58, 1.6, 0.14);
        else if (e.who === 'narcisse') this.swan(t, 0.1);
        else if (e.who === 'nuee') this.thunder(t + 0.2, 0.12);
        else if (e.who === 'minuit') [0, 0.5, 1, 1.5].forEach((d, i) => this.tollBell([67, 63, 65, 58][i], t + d, 0.06, this.sfx));
        else if (e.who === 'tortue') this.tone('sine', 62, t, 0.4, 0.3, 2, this.sfx, 0.7);
        else [0, 1.1, 2.2].forEach((d) => this.tollBell(43, t + d, 0.06, this.sfx));
        break;
      case 'couche': [69, 74, 78].forEach((m, i) => this.bell(m, t + i * 0.12, 0.08)); break;
      case 'dodo':
        // Trois notes qui descendent, comme une berceuse
        [78, 74, 69, 66].forEach((m, i) => this.bell(m, t + i * 0.42, 0.09 - i * 0.012));
        if (e.who === 'baleine') this.whale(t + 0.6, 0.08);
        break;
      case 'minuit': for (let i = 0; i < 6; i++) this.tollBell(50, t + i * 1.05, 0.1, this.sfx); break;
      case 'panne':
        this.hiss(t, 0.02, 0.3, 1.1, 'bandpass', 1900, 0.8, 0.12);
        this.tone('sine', 420, t, 0.02, 0.16, 1.6, this.sfx, 0.18);
        break;
      case 'veilleur': {
        // Chaque feu ajoute une note à l'accord
        const m = [62, 66, 69, 74, 78, 81, 86, 90][e.lit - 1];
        this.bell(m, t, 0.15);
        this.bell(m + 12, t + 0.1, 0.06);
        this.choir([m > 78 ? m - 12 : m], t, 2.6, 0.12);
        break;
      }
      // La photo de famille
      case 'marque': {
        // Chacun sa note : à huit, l'accord est complet
        const m = [62, 66, 69, 74, 78, 81, 86, 90][e.placed - 1];
        this.wood(m - 12, t, 0.2, this.sfx);
        this.bell(m, t + 0.05, 0.13);
        this.bell(m + 7, t + 0.17, 0.05);
        break;
      }
      case 'plonge':
        this.hiss(t, 0.02, 0.28, 0.5, 'bandpass', 900, 0.8, 0.3);
        this.tone('sine', 260, t + 0.05, 0.01, 0.2, 0.4, this.sfx, 0.35);
        break;
      case 'cran-minuit':
        this.wood(62, t, 0.4, this.sfx);
        this.bell(74, t + 0.03, 0.05);
        this.tone('sine', 150, t, 0.002, 0.3, 0.18, this.sfx, 0.6);
        break;
      case 'seconde':
        // Le ressort du retardateur ; les trois dernières se comptent à voix haute
        this.wood(e.left % 2 ? 79 : 74, t, 0.3, this.sfx);
        if (e.left <= 3) this.tone('triangle', 880, t, 0.003, 0.3, 0.25);
        break;
      case 'gigote': [0, 0.13, 0.26, 0.39].forEach((d, i) => this.tone('triangle', [390, 520, 415, 555][i], t + d, 0.008, 0.2, 0.1, this.sfx, 1.25)); break;
      case 'sage': this.fanfare(t, [[74, 0, 0.05], [69, 0.13, 0.16]], 0.022); break;
      case 'bouge':
        this.tone('triangle', 440, t, 0.01, 0.2, 0.5, this.sfx, 0.4);
        this.fanfare(t + 0.05, [[60, 0, 0.12], [54, 0.2, 0.4]], 0.035);
        break;
      case 'declic':
        // Le rideau de l'appareil, et la poudre du flash
        this.tick(t, 0.6, true, this.sfx);
        this.tick(t + 0.09, 0.6, false, this.sfx);
        this.tone('sine', 120, t + 0.03, 0.003, 0.4, 0.3, this.sfx, 0.4);
        this.hiss(t + 0.03, 0.004, 0.3, 1.1, 'bandpass', 1700, 0.5, 0.35);
        break;
      case 'coup':
        this.tollBell(50, t, 0.12, this.sfx);
        this.bell([74, 78, 81, 86][(e.n - 1) % 4], t + 0.02, 0.05);
        this.hiss(t + 0.22, 0.003, 0.09, 0.6, 'bandpass', 2100, 0.5, 0.4);
        break;
      case 'an':
        // Tout le port sonne la nouvelle année
        for (const [f, d] of [[98, 0], [131, 0.18], [165, 0.3], [196, 0.42]]) this.horn(f, t + d, 1.9, 0.024);
        this.choir([62, 66, 69, 74], t + 0.4, 4.5, 0.12);
        [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => this.bell(m, t + 0.5 + i * 0.11, 0.08));
        for (let i = 0; i < 13; i++) {
          const at = t + 1 + i * 0.5 + rnd(0, 0.25);
          this.tone('sine', 84, at, 0.003, 0.22, 0.45, this.sfx, 0.5);
          this.hiss(at, 0.003, 0.1, 0.7, 'bandpass', 2100, 0.5, 0.4);
        }
        break;
      // La Veillée
      case 'compte': this.wood(e.i ? 79 : 86, t + e.wait, 0.13); break;
      case 'mesure': playMeasure(this, e, t); break;
      case 'chante': playLantern(this, e, t); break;
      case 'reverence': playBow(this, e, t); break;
      // La Mer de nuages
      case 'enfonce':
        // Le ballon se dégonfle.
        this.tone('triangle', 520, t, 0.03, 0.1, 0.7, this.sfx, 0.42);
        this.hiss(t, 0.05, 0.12, 0.8, 'bandpass', 2300, 1.4, 0.35);
        break;
      case 'colonne':
        this.hiss(t, 0.12, 0.13, 0.8, 'bandpass', 420, 0.8, 3.4);
        [72, 77, 81, 84].forEach((m, i) => this.tone('sine', hz(m), t + 0.08 + i * 0.07, 0.01, 0.04, 0.5));
        break;
      case 'averse':
        for (let i = 0; i < 12; i++) this.tone('sine', rnd(1700, 3100), t + i * 0.05 + rnd(0, 0.03), 0.002, 0.03, 0.08, this.sfx, 0.7);
        this.hiss(t, 0.05, 0.1, 0.8, 'highpass', 3400, 0.5);
        break;
      case 'renverse':
        this.crash(t, 0.32);
        this.tone('triangle', 640, t + 0.05, 0.01, 0.16, 0.7, this.sfx, 0.3);
        break;
      case 'pique': this.hiss(t, 0.05, 0.42, 0.6, 'bandpass', 700, 0.7, 3.2); break;
      case 'bourrasque':
        this.hiss(t, 0.25, 0.42, 2.4, 'bandpass', 380, 0.7, 2.2);
        this.hiss(t, 0.4, 0.14, 2.2, 'highpass', 2600, 0.5);
        this.tone('sine', 180, t, 0.3, 0.1, 2, this.sfx, 0.7);
        break;
      case 'eclair':
        this.thunder(t, 0.55);
        if (e.own) {
          this.roar(t + 0.1, 60, 1.3, 0.3);
          [65, 69, 72, 77, 81].forEach((m, i) => this.bell(m, t + 0.12 + i * 0.05, 0.09));
        }
        break;
      case 'regonfle':
        this.hiss(t, 0.1, 0.2, 0.9, 'bandpass', 320, 0.8, 4);
        [65, 72, 77, 81, 84, 89].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.06, 0.01, 0.055, 0.9));
        break;
      // La Mer mécanique
      case 'cran':
        // Une roue retenue : un cliquet tombe dans une dent
        this.tick(t, 0.5, true, this.sfx);
        this.tone('sine', 190, t, 0.002, 0.3, 0.16, this.sfx, 0.6);
        this.bell(70 + (e.wheel ?? 0) * 2, t + 0.03, 0.045);
        break;
      case 'repart':
        if (e.kind === 'minuit') {
          for (let i = 0; i < 12; i++) this.tick(t + i * (0.13 - i * 0.004), 0.3, i % 2 === 1, this.sfx);
          this.tollBell(48, t + 1.1, 0.12, this.sfx);
        } else [0, 0.09, 0.16].forEach((d, i) => this.tick(t + d, 0.36 + i * 0.1, i % 2 === 1, this.sfx));
        break;
      case 'rebours':
        // Toutes les roues s'arrêtent, soupirent, et repartent à l'envers
        for (let i = 0; i < 10; i++) this.tick(t + i * 0.06 + i * i * 0.008, 0.34 - i * 0.02, i % 2 === 1, this.sfx);
        this.tone('sine', 230, t, 0.03, 0.26, 0.9, this.sfx, 0.4);
        [63, 67, 72, 75].forEach((m, i) => this.bell(m, t + 1.35 + i * 0.09, 0.07));
        break;
      case 'ralentit': [79, 77, 74].forEach((m, i) => this.tone('sine', hz(m), t + i * (0.16 + i * 0.05), 0.006, 0.06, 0.3, this.sfx, 0.97)); break; // l'air se traîne
      case 'cale':
        // Tic… tac… puis rien
        [0, 0.3, 0.72].forEach((d, i) => this.tick(t + d, 0.36 - i * 0.09, i % 2 === 1, this.sfx));
        this.tone('triangle', 330, t + 0.74, 0.004, 0.16, 0.5, this.sfx, 0.5);
        break;
      case 'retend': [72, 79, 84].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.055, 0.004, 0.07, 0.4)); break;
      case 'perpetuel': [72, 75, 79, 84, 87, 91, 96].forEach((m, i) => this.bell(m, t + i * 0.05, 0.05)); break;
      case 'grignote':
        for (let i = 0; i < 5; i++) this.hiss(t + i * 0.055, 0.001, 0.34, 0.025, 'bandpass', 3300 + (i % 2) * 700, 6);
        this.squeak(t + 0.3, 1700, 0.09);
        break;
      case 'attire':
        [123, 124.2].forEach((f) => this.tone('sawtooth', f, t, 0.12, 0.09, 0.5, this.sfx, 1.35));
        this.knock(t + 0.5, 1);
        break;
      case 'ouvre': // le volet du chalet
        this.hiss(t, 0.05, 0.4, 0.16, 'bandpass', 1100, 5, 1.7);
        this.tick(t + 0.2, 0.6, true, this.sfx);
        break;
      case 'coucou': [[82, 0], [78, 0.27]].forEach(([m, d]) => {
        this.tone('sine', hz(m), t + d, 0.015, 0.12, 0.2, this.sfx, 0.985);
        this.tone('triangle', hz(m), t + d, 0.02, 0.05, 0.16, this.sfx, 0.985);
        this.hiss(t + d, 0.01, 0.08, 0.12, 'bandpass', hz(m), 2);
      }); break;
      case 'retient': // l'aiguille force contre la lumière
        this.tone('sawtooth', 92, t, 0.05, 0.16, 0.5, this.sfx, 1.3);
        [0, 0.12, 0.26].forEach((d, i) => this.tick(t + d, 0.42, i % 2 === 1, this.sfx));
        break;
      case 'craque':
        // Le grand ressort lâche
        this.crash(t, 0.55);
        for (let i = 0; i < 3; i++) this.tone('sawtooth', 300 + i * 90, t + i * 0.12, 0.003, 0.12, 0.42, this.sfx, i % 2 ? 0.35 : 2.6);
        for (let i = 0; i < 10; i++) this.tick(t + 0.2 + i * 0.05, 0.3 - i * 0.02, i % 2 === 1, this.sfx);
        this.tollBell(44, t + 0.1, 0.16, this.sfx);
        break;
      case 'balaie': this.hiss(t, 0.12, 0.34, 0.5, 'bandpass', 700, 1.4, 1.8); this.tone('sine', 140, t, 0.01, 0.3, 0.3, this.sfx, 0.7); break;
      case 'sonne': // un des douze coups
        this.tollBell(48, t, 0.24, this.sfx);
        this.tollBell(60, t + 0.02, 0.07, this.sfx);
        this.hiss(t, 0.4, 0.14, 1.3, 'lowpass', 420, 0.7, 0.4);
        break;
      // Le grand manège
      case 'hennit':
        for (let i = 0; i < 7; i++) this.tone('sawtooth', (900 - i * 62) * (i % 2 ? 1.12 : 1), t + i * 0.06, 0.008, 0.11, 0.06, this.sfx, 0.92);
        this.sleighBells(t + 0.35, 1, 0.05);
        break;
      case 'enfourche':
        [0, 0.13, 0.26].forEach((d, i) => this.hiss(t + d, 0.001, 0.4 - i * 0.05, 0.05, 'bandpass', 900 + (i % 2) * 300, 4)); // trois coups de sabot
        [75, 79, 84].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.06, 0.06));
        break;
      case 'manege':
        [60, 63, 67, 72, 75, 79, 84, 87, 91].forEach((m, i) => this.bell(m, t + i * 0.055, 0.055));
        [48, 60, 67, 72].forEach((m) => this.reed(m, t + 0.5, 1.6, 0.034, this.sfx));
        this.sleighBells(t + 0.4, 3, 0.05);
        break;
      // La Mer miroir
      case 'fele':
        for (let i = 0; i < 6; i++) this.hiss(t + i * 0.05 + rnd(0, 0.025), 0.001, 0.32 - i * 0.03, 0.03, 'bandpass', 2600 + i * 420, 5);
        this.tone('sine', 1950, t, 0.002, 0.07, 0.5, this.sfx, 1.5);
        break;
      case 'fend':
        this.shards(t, 0.3, 12);
        this.tone('sine', 130, t, 0.003, 0.5, 0.5, this.sfx, 0.4);
        this.hiss(t + 0.06, 0.05, 0.26, 0.8, 'lowpass', 1300, 0.6, 0.3);
        break;
      case 'recolle': [83, 90, 95].forEach((m, i) => this.bell(m, t + i * 0.055, 0.055)); break;
      case 'filon': [78, 83, 86, 90].forEach((m, i) => this.bell(m, t + i * 0.05, 0.05)); break;
      case 'jumeaux': for (const d of [0, 0.22]) [78, 83].forEach((m, i) => this.bell(m + (d ? 7 : 0), t + d + i * 0.03, 0.06)); break;
      case 'eclats':
        this.crash(t, 0.5);
        this.shards(t, 0.42, 18);
        break;
      case 'bondit': this.tone('triangle', 520, t, 0.004, 0.16, 0.16, this.sfx, 2.3); this.hiss(t, 0.004, 0.2, 0.12, 'highpass', 4200, 0.8); break;
      case 'patine': this.hiss(t, 0.03, 0.09, 0.22, 'bandpass', 5000, 3, 0.62); break;
      case 'toc':
        // Il cogne sous le verre : sourd, puis de plus en plus près
        this.knock(t, e.hits ?? 1);
        break;
      case 'mire':
        // Un soupir ; les deux mêmes notes montent et descendent
        this.hiss(t, 0.4, 0.2, 0.9, 'bandpass', 720, 1.1, 0.6);
        [[71, 71], [74, 68], [78, 64]].forEach(([a, b], i) => [a, b].forEach((m) => this.tone('sine', hz(m), t + 0.2 + i * 0.22, 0.06, 0.075, 0.9)));
        break;
      case 'ailes':
        this.swan(t, 0.24, 0.9);
        this.hiss(t, 0.9, 0.26, 0.5, 'bandpass', 380, 0.9, 3.4);
        break;
      case 'bat':
        this.hiss(t, 0.01, 0.62, 0.9, 'lowpass', 2100, 0.5, 0.2);
        this.tone('sine', 105, t, 0.004, 0.6, 0.5, this.sfx, 0.45);
        this.hiss(t + 0.2, 0.12, 0.3, 1.2, 'bandpass', 900, 0.6, 0.4);
        break;
      case 'ensemble': [71, 78].forEach((m) => this.bell(m, t, 0.07)); break;
      case 'plume':
        [90, 86, 83, 78].forEach((m, i) => this.bell(m, t + i * 0.09, 0.07 - i * 0.01));
        this.hiss(t, 0.02, 0.18, 0.5, 'highpass', 2600, 0.6, 0.6);
        break;
      case 'sursaut': this.swan(t, 0.32, 1.12); break;
      case 'elan':
        // Il court sur le verre : des claquements qui se resserrent
        this.swan(t, 0.2);
        for (let i = 0, at = 0.1; i < 11; i++, at += 0.17 - i * 0.009) this.hiss(t + at, 0.002, 0.34 + i * 0.015, 0.05, 'bandpass', 1250 + i * 70, 2);
        break;
      case 'essor':
        this.hiss(t, 0.12, 0.46, 1.5, 'bandpass', 620, 0.7, 2.6);
        for (let i = 0; i < 4; i++) this.hiss(t + i * 0.34, 0.05, 0.36, 0.2, 'lowpass', 900, 0.8, 0.5);
        break;
      // Le grand bal
      case 'couple':
        [71, 74, 78, 83, 86, 90].forEach((m, i) => this.bell(m, t + i * 0.06, 0.055));
        [59, 66].forEach((m) => this.tone('triangle', hz(m), t + 0.1, 0.12, 0.08, 1.1));
        break;
      case 'valse': [66, 78, 78].forEach((m, i) => this.bell(m, t + i * 0.26, i ? 0.045 : 0.075)); break;
      case 'entraine': [78, 81].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.1, 0.03, 0.05, 0.5)); break;
      case 'bal':
        [59, 62, 66, 71, 74, 78, 83, 86, 90].forEach((m, i) => this.bell(m, t + i * 0.055, 0.07));
        [47, 59, 66, 71].forEach((m) => this.tone('sawtooth', hz(m), t + 0.5, 0.2, 0.05, 1.8, this.sfx, 1));
        for (let i = 0; i < 40; i++) this.hiss(t + 0.7 + i * 0.045 + rnd(0, 0.03), 0.001, 0.2 * (1 - i / 44), 0.04, 'bandpass', rnd(1100, 2100), 1.4); // des applaudissements
        break;
      // La Mer de sable
      case 'sillon': this.hiss(t, 0.05, 0.1, 0.3, 'bandpass', 900, 1.4, 1.6); this.tone('sine', hz(e.fake ? 75 : 74), t, 0.01, 0.05, 0.4); break;
      case 'caravane': [74, 78, 81, 86].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.07, 0.05)); break; // des clochettes au cou
      case 'enlise':
        for (let i = 0; i < 4; i++) this.tone('sine', 300 - i * 45, t + i * 0.13, 0.02, 0.16, 0.16, this.sfx, 0.6);
        this.hiss(t, 0.1, 0.24, 0.9, 'lowpass', 1100, 0.7, 0.3);
        break;
      case 'efface': this.hiss(t, 0.2, 0.22, 0.9, 'bandpass', 1500, 1.2, 0.4); break;
      case 'tournoie': for (let i = 0; i < 3; i++) this.tone('sine', 420 + i * 70, t + i * 0.17, 0.05, 0.13, 0.16, this.sfx, 1.7); break;
      case 'evapore': [90, 87, 86, 82].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.08, 0.02, 0.05, 0.5, this.sfx, 0.94)); break;
      case 'trotte': for (let i = 0; i < 10; i++) this.hiss(t + i * 0.062, 0.001, 0.26, 0.025, 'bandpass', i % 2 ? 1900 : 1450, 4); break;
      case 'gueule':
        this.roar(t, 70, 1.3, 0.3);
        this.hiss(t, 0.5, 0.3, 0.9, 'bandpass', 700, 0.9, 2.6);
        break;
      case 'gobe':
        this.tone('sine', 120, t, 0.002, 0.6, 0.3, this.sfx, 0.4);
        this.hiss(t, 0.002, 0.6, 0.4, 'lowpass', 1500, 0.7, 0.3);
        this.tone('triangle', 420, t, 0.001, 0.2, 0.08, this.sfx, 0.5);
        break;
      case 'recule': night?.plan.glass ? this.swan(t, 0.16, 1.18) : this.roar(t, 170, 0.5, 0.16); break;
      case 'anneau':
        this.crash(t, 0.3);
        [66, 73, 78].forEach((m, i) => this.bell(m + Math.min(12, 12 - (e.left ?? 0)), t + i * 0.05, 0.1));
        break;
      case 'fouit':
        this.hiss(t, 0.1, 0.42, 1.4, 'lowpass', 900, 0.6, 0.25);
        this.tone('sine', 90, t, 0.05, 0.3, 1, this.sfx, 0.5);
        break;
      case 'ressort':
        this.hiss(t, 0.01, 0.5, 0.9, 'lowpass', 1600, 0.5, 0.35);
        this.roar(t, 90, 0.7, 0.2);
        break;
      case 'noue': for (let i = 0; i < 4; i++) this.tone('triangle', 210 + i * 60, t + i * 0.12, 0.004, 0.2, 0.2, this.sfx, i % 2 ? 0.6 : 1.7); break;
      // La baie d'Ys
      case 'jusant': case 'flot': {
        const down = e.type === 'jusant';
        this.hiss(t, 1.2, 0.3, 2.6, 'lowpass', down ? 900 : 350, 0.5, down ? 0.35 : 2.6);
        (down ? [74, 70, 67, 62] : [62, 67, 70, 74]).forEach((m, i) => this.tone('sine', hz(m), t + i * 0.22, 0.04, 0.06, 1.4));
        break;
      }
      case 'toit':
        this.hiss(t + rnd(0, 0.5), 0.05, 0.22, 0.8, 'bandpass', 800, 0.7, 0.5);
        break;
      case 'plancton':
        if (t - (this.lastMote ?? 0) < 0.11) break;
        this.lastMote = t;
        this.tone('sine', hz(86 + [0, 2, 5, 7, 9, 12][Math.floor(rnd(0, 6))]), t, 0.01, 0.022, 0.5);
        break;
      case 'eclot':
        if (t - (this.lastMote ?? 0) < 0.08) break;
        this.lastMote = t;
        this.tone('sine', hz([74, 78, 79, 81, 86, 90, 91, 93][Math.min(7, Math.floor((e.k ?? 0) * 6 + rnd(0, 3)))]), t, 0.004, 0.045, 0.5);
        this.hiss(t, 0.02, 0.03, 0.07, 'bandpass', 3600, 1.2, 1.4);
        break;
      case 'racines':
        this.hiss(t, 0.15, 0.24, 0.7, 'lowpass', 1100, 0.7, 0.4);
        [62, 66, 69, 74].forEach((m, i) => this.tone('triangle', hz(m), t + 0.1 + i * 0.07, 0.01, 0.11, 0.6));
        break;
      case 'bouquet': [81, 86, 90].forEach((m, i) => this.bell(m, t + 0.18 + i * 0.07, 0.03 + 0.004 * (e.flowers ?? 1))); break;
      case 'jardin':
        [62, 66, 69, 74, 78, 81, 86, 90, 93, 98].forEach((m, i) => this.bell(m, t + i * 0.09, 0.09));
        this.hiss(t, 0.8, 0.12, 2.2, 'highpass', 4200, 0.5, 1.5);
        break;
      case 'envol':
        for (let i = 0; i < 4; i++) this.hiss(t + i * 0.075, 0.004, 0.3 - i * 0.05, 0.06, 'bandpass', 800 + i * 160, 1);
        this.tone('sine', 520, t + 0.05, 0.12, 0.09, 0.4, this.sfx, 1.9);
        break;
      case 'hale':
        this.tone('triangle', 294, t, 0.002, 0.22, 0.35, this.sfx, 1.12);
        this.tone('triangle', 441, t + 0.09, 0.002, 0.14, 0.4, this.sfx, 1.06);
        break;
      case 'ficelle':
        this.tone('triangle', 700, t, 0.001, 0.25, 0.16, this.sfx, 0.3);
        this.hiss(t, 0.001, 0.3, 0.05, 'highpass', 2600, 0.8);
        break;
      case 'lampion':
        this.hiss(t, 0.02, 0.1, 0.22, 'bandpass', 900, 0.8, 2);
        this.bell([62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86][Math.min(10, (e.lit ?? 1) - 1)], t + 0.05, 0.085);
        break;
      case 'feu-artifice':
        [74, 79, 83, 86, 91].forEach((m, i) => this.bell(m, t + i * 0.08, 0.08));
        for (let i = 0; i < 11; i++) {
          const at = t + 0.3 + i * 0.5 + rnd(0, 0.25);
          this.tone('sine', 420, at, 0.02, 0.05, 0.35, this.sfx, 3);
          this.tone('sine', 84, at + 0.38, 0.003, 0.3, 0.45, this.sfx, 0.5);
          this.hiss(at + 0.38, 0.003, 0.13, 0.7, 'bandpass', 2100, 0.5, 0.4);
        }
        break;
      case 'saut': this.whale(t, 0.13); break;
      case 'vague':
        this.crash(t, 0.6);
        this.hiss(t + 0.1, 0.25, 0.16, 1.3, 'lowpass', 900, 0.5, 0.4);
        break;
      case 'corne': this.horn({ barque: 220, voilier: 262, cargo: 98, paquebot: 82, briseglace: 92, pirogue: 294, jonque: 123, thonier: 175, ballon: 349, avion: 185, dirigeable: 110, palace: 87, felouque: 247, char: 330, roulotte: 156, serail: 104, gondole: 277, aviron: 370, catamaran: 196, opera: 116, ferblanc: 466, grenouille: 311, tortillard: 415, boite: 147 }[e.kind] ?? 160, t, 0.3, 0.04); break;
      case 'cloche':
        this.tollBell([50, 53, 55, 57][(e.id ?? 0) % 4], t, 0.17, this.sfx);
        this.tollBell([50, 53, 55, 57][(e.id ?? 0) % 4], t + 0.75, 0.085, this.sfx);
        break;
      case 'carillon': [67, 65, 62, 55, 62, 65, 67, 50].forEach((m, i) => this.tollBell(m, t + i * 0.24, 0.09, this.sfx)); break;
      case 'chant':
        // Trois notes qui montent, sans mots
        [[74, 0], [77, 0.5], [81, 1], [79, 1.7]].forEach(([m, k]) => {
          this.tone('sine', hz(m), t + k, 0.16, 0.1, 0.8, this.sfx, 1.01);
          this.tone('triangle', hz(m) * 1.005, t + k, 0.2, 0.04, 0.7, this.sfx, 0.99);
        });
        break;
      case 'guette':
        if (e.kind === 'tonnerre') {
          this.shriek(t, 0.12);
          break;
        }
        for (const d of [0, 0.13, 0.26]) this.tone('square', 980 + d * 1400, t + d, 0.003, 0.12, 0.12); break;
      case 'bond':
        this.hiss(t, 0.004, 0.4, 0.45, 'bandpass', 1300, 0.6, 0.35);
        this.roar(t, 120, 0.35, 0.12);
        break;
      case 'leve':
        for (let i = 0; i < 5; i++) this.hiss(t + i * 0.07, 0.002, 0.24, 0.05, 'bandpass', 520 + i * 160, 3);
        this.tone('sawtooth', 70, t, 0.3, 0.16, 0.9, this.sfx, 1.9);
        break;
      case 'abat':
        this.crash(t, 0.7);
        this.tone('sine', 52, t, 0.004, 0.7, 0.7, this.sfx, 0.5);
        this.tollBell(38, t + 0.05, 0.1, this.sfx);
        break;
      case 'surpris':
        this.tollBell(43, t, 0.26, this.sfx);
        [62, 67, 70, 74].forEach((m, i) => this.bell(m, t + 0.1 + i * 0.07, 0.09));
        break;
      case 'rentre':
        this.tone('sine', 120, t, 0.004, 0.36, 0.36, this.sfx, 0.5);
        this.tone('triangle', 390, t, 0.002, 0.2, 0.24, this.sfx, 0.6);
        this.hiss(t, 0.002, 0.7, 0.36, 'bandpass', 620, 1.4);
        break;
      case 'immerge': case 'emerge':
        this.hiss(t, 0.15, 0.4, 1.7, 'lowpass', 700, 0.5, e.type === 'emerge' ? 2.2 : 0.4);
        this.tollBell(e.type === 'emerge' ? 38 : 35, t, 0.16, this.sfx);
        break;
      case 'traineau': this.sleighBells(t, 7, 0.09); break;
      case 'largue':
        this.sleighBells(t, 1, 0.09);
        this.tone('sine', 1250, t, 0.01, 0.09, 0.8, this.sfx, 0.35);
        break;
      case 'embrase':
        this.crash(t, 0.22);
        this.hiss(t, 0.01, 0.24, 0.7, 'lowpass', 900, 0.8, 0.3);
        break;
      case 'appareille': for (const [at, d] of [[0, 0.12], [0.2, 0.34]]) this.horn(311, t + at, d, 0.06); break;
      case 'remorque': [74, 81].forEach((m, i) => this.bell(m, t + i * 0.12, 0.08)); break;
      case 'caisse':
        [98, 103, 96, 101, 98, 105].forEach((m, i) => this.tone('triangle', hz(m), t + i * 0.055, 0.002, 0.05, 0.25));
        [74, 78, 81, 86].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.09, 0.08));
        break;
      case 'capture':
        this.hiss(t, 0.001, 0.25, 0.16, 'highpass', 2600, 0.6, 0.5);
        [69, 76, 81, 88].forEach((m, i) => this.tone('triangle', hz(m), t + i * 0.05, 0.003, 0.09, 0.5));
        break;
      case 'cadeau':
        // « Vive le vent », deux mesures de boîte à musique
        [[88, 0], [88, 0.15], [88, 0.3], [91, 0.5], [84, 0.65], [86, 0.8], [88, 0.95]].forEach(([m, k]) => this.bell(m, t + k, 0.055));
        break;
      case 'bouteille': [88, 95].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.18, 0.004, 0.06, 0.8)); break;
      case 'lettre':
        this.tone('sine', 420, t, 0.003, 0.3, 0.09, this.sfx, 2.4); // le bouchon
        [74, 81, 86, 90].forEach((m, i) => this.bell(m, t + 0.12 + i * 0.1, 0.08));
        break;
      case 'courrier':
        // Le cornet de la poste
        this.fanfare(t, [[72, 0, 0.03], [76, 0.13, 0.03], [79, 0.26, 0.03], [84, 0.4, 0.22], [79, 0.78, 0.03], [84, 0.92, 0.34]], 0.05);
        break;
      case 'livre':
        // Deux coups de tampon, puis le cornet
        for (const at of [0, 0.22]) this.tone('sine', 160, t + at, 0.002, 0.42, 0.1, this.sfx, 0.6);
        this.fanfare(t + 0.45, [[79, 0, 0.03], [84, 0.13, 0.03], [88, 0.26, 0.4]], 0.05);
        break;
      case 'plongeuse':
        this.hiss(t, 0.01, 0.4, 0.5, 'lowpass', 1100, 0.6, 0.4);
        for (let i = 0; i < 6; i++) this.tone('sine', 380 + i * 90, t + 0.35 + i * 0.11, 0.004, 0.1, 0.09, this.sfx, 1.9);
        break;
      case 'corde': for (const at of [0, 0.16, 0.32]) this.bell(86, t + at, 0.07); break;
      case 'coffre':
        this.hiss(t, 0.01, 0.4, 0.6, 'lowpass', 1300, 0.6, 0.5);
        this.tone('sawtooth', 210, t + 0.2, 0.04, 0.07, 0.45, this.sfx, 1.7); // la charnière
        [79, 83, 86, 91, 95].forEach((m, i) => this.bell(m, t + 0.55 + i * 0.07, 0.09));
        break;
      case 'miaou':
        // Deux voyelles : la note monte puis redescend
        this.tone('sawtooth', 520, t, 0.05, 0.075, 0.14, this.sfx, 1.55);
        this.tone('triangle', 820, t + 0.16, 0.02, 0.17, 0.32, this.sfx, 0.6);
        break;
      case 'griffe':
        for (const at of [0, 0.05, 0.1]) this.hiss(t + at, 0.002, 0.34, 0.07, 'highpass', 3200, 0.9, 0.5);
        break;
      case 'renvoi': for (const at of [0, 0.28]) this.horn(147, t + at, 0.2, 0.09); break;
      case 'refus': [330, 262].forEach((f, i) => this.tone('triangle', f, t + i * 0.12, 0.005, 0.16, 0.24)); break;
      case 'gel':
        this.hiss(t, 0.02, 0.16, 0.5, 'highpass', 4200, 0.8, 1.6);
        [96, 91, 88, 84].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.05, 0.003, 0.07, 0.6));
        break;
      case 'degel':
        [84, 88, 91, 96].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.05, 0.003, 0.08, 0.6));
        this.hiss(t, 0.004, 0.12, 0.2, 'bandpass', 3600, 1.2, 0.6);
        break;
      case 'fonte': this.hiss(t, 0.03, 0.2, 0.7, 'bandpass', 1500, 0.6, 2.2); break;
      case 'glace':
        this.hiss(t, 0.002, 0.3, 0.34, 'bandpass', 2600, 0.7, 0.4);
        for (let i = 0; i < 6; i++) this.tone('sine', rnd(1800, 4200), t + rnd(0, 0.25), 0.002, 0.05, 0.22);
        this.tone('sine', 120, t, 0.004, 0.3, 0.3, this.sfx, 0.5);
        break;
      case 'ruee': this.hiss(t, 0.12, 0.4, 1.2, 'bandpass', 900, 0.6, 2.4); break;
      case 'abordage':
        this.hiss(t, 0.002, 0.2, 0.16, 'bandpass', 900, 0.8);
        [57, 56].forEach((m, i) => this.horn(hz(m), t + i * 0.14, 0.1, 0.06));
        break;
      case 'epave':
        this.crash(t, 0.45);
        [62, 65, 69, 74].forEach((m, i) => this.bell(m, t + 0.12 + i * 0.07, 0.08));
        break;
      case 'lave':
        if (night.plan?.stars) for (let i = 0; i < 9; i++) this.tone('sine', hz(107 - i * 2.6), t + i * 0.24, 0.01, 0.035, 0.5);
        else this.tone('sine', 900, t, 0.1, 0.05, 2.4, this.sfx, 0.24);
        break;
      case 'impact':
        this.tone('sine', 84, t, 0.004, 0.5, 0.6, this.sfx, 0.4);
        this.hiss(t, 0.004, 0.36, 1.1, 'lowpass', 1400, 0.4, 0.3);
        this.hiss(t + 0.08, 0.05, 0.14, 1.4, 'highpass', 3000, 0.5);
        break;
      case 'decharge':
        this.hiss(t, 0.001, 0.4, 0.22, 'highpass', 2400, 0.6, 0.5);
        this.tone('sawtooth', 1400, t, 0.002, 0.16, 0.4, this.sfx, 0.06);
        this.tone('square', 90, t, 0.002, 0.12, 0.5, this.sfx, 0.6);
        break;
      case 'remonte': this.tone('sine', 46, t, 0.4, 0.3, 1, this.sfx, 2); break;
      case 'surgit':
        this.hiss(t, 0.01, 0.6, 1.8, 'lowpass', 1500, 0.4, 0.25);
        this.crash(t, 0.5);
        this.whale(t + 0.1, 0.16);
        break;
      case 'gronde':
        this.roar(t, 38, 1.8, 0.36);
        this.hiss(t, 0.3, 0.3, 1.6, 'lowpass', 300, 0.6, 2);
        break;
      case 'fantome': [57, 63, 69].forEach((m) => this.tone('sine', hz(m), t, 0.8, 0.04, 1.8, this.sfx, 0.94)); break;
      case 'morsure':
        if (e.kind === 'gerris') for (let i = 0; i < 3; i++) this.hiss(t + i * 0.06, 0.001, 0.4, 0.04, 'bandpass', 2700 - i * 500, 4);
        else this.roar(t, 95, 0.5, 0.16);
        break;
      case 'kraken':
        this.hiss(t, 0.05, 0.4, 1.1, 'lowpass', 900, 0.4, 0.3);
        this.roar(t, 52, 1.3, 0.2);
        break;
      case 'prise':
        // Un bras se referme : la coque grince.
        this.tone('sawtooth', 196, t, 0.05, 0.16, 0.7, this.sfx, 0.6);
        this.hiss(t, 0.05, 0.4, 0.6, 'bandpass', 620, 4, 1.7);
        break;
      case 'eclat':
        if (e.icon === 'horn') {
          for (const [at, d] of [[0, 0.5], [0.62, 1.5]]) for (const f of [98, 147, 196]) this.horn(f, t + at, d, 0.11);
          break;
        }
        if (e.icon === 'flare') {
          this.hiss(t, 0.05, 0.4, 0.7, 'bandpass', 500, 0.8, 5);
          this.tone('sine', 300, t, 0.05, 0.1, 0.7, this.sfx, 4);
          this.hiss(t + 0.6, 0.01, 0.3, 1.2, 'highpass', 2600, 0.5, 0.6);
          break;
        }
        if (e.icon === 'hourglass') {
          [93, 89, 86, 81, 77, 74, 69].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.13, 0.01, 0.09, 1.8));
          this.tone('sine', 220, t, 0.1, 0.16, 2.4, this.sfx, 0.3);
          break;
        }
        if (e.icon === 'harpoon') break; // Le trait s'entend déjà.
        if (ART_SOUNDS[e.icon]) {
          ART_SOUNDS[e.icon](this, t);
          break;
        }
        if (e.icon === 'fantome') {
          this.whale(t, 0.12);
          [62, 65, 68, 71].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.1, 0.3, 0.07, 2.2, this.sfx, 1.03));
          break;
        }
        this.hiss(t, 0.02, 0.4, 1.2, 'highpass', 900, 0.4, 3);
        [62, 69, 74, 78, 81, 86].forEach((m, i) => this.tone('triangle', hz(m), t + i * 0.018, 0.01, 0.09, 1.6));
        break;
      case 'tourne':
        // Une girouette grince, puis le vent se lève.
        for (const [at, f] of [[0, 620], [0.34, 540]]) this.tone('sawtooth', f, t + at, 0.08, 0.035, 0.3, this.sfx, 1.35);
        this.hiss(t + 0.3, 0.9, 0.3, 3.2, 'bandpass', 420, 0.8, 2.4);
        this.hiss(t + 0.8, 0.8, 0.1, 2.6, 'highpass', 2400, 0.5);
        break;
      case 'foudre': {
        const d = rnd(0.12, 0.5);
        this.hiss(t + d, 0.01, 0.55, 2.4, 'lowpass', 700, 0.3, 0.12);
        this.hiss(t + d, 0.004, 0.18, 0.3, 'highpass', 1500, 0.3, 0.5);
        break;
      }
      case 'boss':
        if (e.kind === 'baleine') {
          this.whale(t, 0.2);
          this.whale(t + 1.5, 0.14);
        } else if (e.kind === 'tour') {
          // Un glas, et la nuit qui se retire
          for (const d of [0, 1.1, 2.2]) this.bell(38, t + d, 0.28);
          this.hiss(t, 1.4, 0.3, 1.6, 'lowpass', 260, 0.7, 0.4);
        } else if (e.kind === 'minuit') {
          // Le mécanisme se réveille, puis l'horloge sonne
          for (let i = 0; i < 16; i++) this.tick(t + i * 0.11, 0.1 + i * 0.016, i % 2 === 1, this.sfx);
          [0, 1.05, 2.1].forEach((d, i) => this.tollBell(48, t + 1.8 + d, 0.24 - i * 0.05, this.sfx));
          this.tone('sine', 70, t, 0.8, 0.3, 1.6, this.sfx, 0.7);
        } else if (e.kind === 'narcisse') {
          // Un chant très doux, puis le même, plus bas, dans le verre
          this.swan(t, 0.3);
          this.swan(t + 1.2, 0.16, 0.75);
          [59, 66, 71].forEach((m, i) => this.tone('sine', hz(m), t + 0.5 + i * 0.3, 0.5, 0.08, 2.2));
        } else if (e.kind === 'ver') {
          // Le sable qui coule, puis un grondement qui passe dessous
          this.hiss(t, 0.8, 0.34, 1.8, 'bandpass', 640, 0.7, 0.4);
          this.roar(t + 0.5, 52, 2.3, 0.4);
          for (let i = 0; i < 6; i++) this.tone('sine', 74, t + 0.4 + i * 0.22, 0.004, 0.24, 0.16, this.sfx, 0.6);
        } else this.roar(t, e.kind === 'tortue' ? 36 : 44, 2.6, 0.4);
        break;
      case 'rugit':
        if (e.kind === 'narcisse') {
          this.swan(t, 0.34, 1.05);
          break;
        }
        if (e.kind === 'minuit') {
          [0, 0.24, 0.48].forEach((d) => this.tollBell(46, t + d, 0.13, this.sfx));
          for (let i = 0; i < 12; i++) this.tick(t + i * 0.055, 0.24, i % 2 === 1, this.sfx);
          break;
        }
        if (e.kind === 'tour') this.bell(35, t, 0.3);
        this.roar(t, e.kind === 'tour' ? 41 : 62, 1.3, 0.34);
        break;
      case 'charge': this.hiss(t, 0.35, 0.35, 1.3, 'bandpass', 500, 0.6, 3); break;
      case 'fracas':
        this.crash(t, 0.8);
        this.crash(t + 0.09, 0.5);
        break;
      case 'phare':
        this.crash(t, 0.7);
        this.bell(50, t, 0.2);
        break;
      case 'blesse':
        if (night?.boss?.type === 'narcisse') this.swan(t + 0.05, 0.2, 1.3);
        else if (night?.boss?.type === 'minuit') {
          this.crash(t, 0.35);
          [0, 0.07, 0.16].forEach((d, i) => this.tone('sawtooth', 520 - i * 120, t + d, 0.002, 0.1, 0.3, this.sfx, 2.2)); // un ressort saute
          this.tollBell(55, t + 0.05, 0.1, this.sfx);
        } else this.roar(t + 0.05, 150, 0.7, 0.24);
        break;
      case 'recif': this.hiss(t, 0.1, 0.5, 1, 'lowpass', 900, 0.4, 0.4); break;
      case 'victoire':
        if (night?.boss?.type === 'narcisse') {
          // Deux cygnes s'appellent, et la mer se remet à respirer.
          [0, 0.7, 1.5, 2.1].forEach((d, i) => this.swan(t + d, 0.24 - i * 0.04, i % 2 ? 1.26 : 1));
          this.shore.gain.setTargetAtTime(1.3, t + 0.8, 1.6);
        } else if (night?.boss?.type === 'minuit') {
          // Les rouages ralentissent… et l'horloge se remet à l'heure, tout doucement.
          for (let i = 0; i < 9; i++) this.tick(t + i * 0.1 + i * i * 0.012, 0.36 - i * 0.03, i % 2 === 1, this.sfx);
          [79, 75, 77, 70].forEach((m, i) => this.tollBell(m - 12, t + 2.1 + i * 0.42, 0.13, this.sfx));
        } else this.roar(t, 58, 3, 0.4);
        [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => this.bell(m, t + 0.9 + i * 0.12, 0.1));
        break;
      case 'fin':
        if (e.result === 'aube') (e.perfect ? [74, 78, 81, 86, 90] : [74, 78, 81]).forEach((m, i) => this.bell(m, t + 0.15 + i * 0.13, 0.1));
        else [57, 53, 50, 45].forEach((m, i) => this.horn(hz(m - 5), t + 0.2 + i * 0.4, 0.34, 0.09));
        break;
      default:
    }
  }
}
