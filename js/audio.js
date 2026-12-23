// Sons et musique, entièrement synthétisés. Aucun fichier audio.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

// La valse du phare. Accords : [basse, notes de l'accord]. Mélodie : [temps, durée, note].
const Dm = [38, [57, 62, 65]];
const Gm = [43, [58, 62, 67]];
const Bb = [46, [58, 62, 65]];
const F = [41, [57, 60, 65]];
const C = [36, [55, 60, 64]];
const A7 = [45, [57, 61, 67]];
const WALTZ = [Dm, F, C, Gm, Bb, F, A7, Dm, Bb, F, Gm, Dm, Bb, Gm, A7, Dm];
const TUNE = [
  [[0, 1.5, 69], [1.5, 0.5, 74], [2, 1, 76]], [[0, 2, 77], [2, 1, 76]], [[0, 1.5, 76], [1.5, 0.5, 74], [2, 1, 72]], [[0, 2, 74], [2, 1, 70]],
  [[0, 1.5, 77], [1.5, 0.5, 76], [2, 1, 74]], [[0, 2, 72], [2, 1, 69]], [[0, 1, 73], [1, 1, 76], [2, 1, 79]], [[0, 1, 76], [1, 2, 74]],
  [[0, 1.5, 77], [1.5, 0.5, 79], [2, 1, 77]], [[0, 2, 81], [2, 1, 77]], [[0, 1.5, 79], [1.5, 0.5, 77], [2, 1, 74]], [[0, 3, 77]],
  [[0, 1, 74], [1, 1, 76], [2, 1, 77]], [[0, 1.5, 79], [1.5, 0.5, 82], [2, 1, 81]], [[0, 1, 79], [1, 1, 76], [2, 1, 73]], [[0, 3, 74]],
];
// Même air en majeur pour l'aube.
const bright = (m) => m + ({ 5: 1, 10: 1, 0: 1 }[m % 12] ?? 0);
const BOSS = [Dm, Dm, Bb, Bb, Gm, Gm, A7, A7];

const SCENES = {
  titre: { bpm: 92, tune: 1, arp: 0.5, pad: 0.8 },
  nuit: { bpm: 80, tune: 0.3, arp: 0.7, pad: 1 },
  boss: { bpm: 164, tune: 0, arp: 0, pad: 0.7, boss: true },
  aube: { bpm: 88, tune: 0.9, arp: 0.6, pad: 0.9, major: true },
  gagne: { bpm: 100, tune: 1, arp: 0.9, pad: 1, major: true },
  perdu: { bpm: 56, tune: 0.8, arp: 0, pad: 1 },
};

export class Sound {
  constructor(ctx = null) {
    this.settings = { son: true, musique: true };
    this.sceneName = 'titre';
    this.weather = 'calme';
    this.bar = 0;
    this.nextBar = 0;
    this.ducked = false;
    this.lastLit = new Set();
    this.lastTing = 0;
    this.warned = new Set();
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
    this.master = gain(0.9, limit);
    this.sfx = gain(0.9, this.master);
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

    // Bruits en boucle : mer, vent, pluie, brûlure.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const loop = (type, freq, q, level) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = gain(level, this.air);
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
    this.waves = loop('lowpass', 420, 0.3, 0.2);
    lfo(0.11, 0.09, this.waves.g.gain);
    lfo(0.07, 160, this.waves.f.frequency);
    this.wash = loop('bandpass', 1300, 0.5, 0.03);
    lfo(0.17, 0.02, this.wash.g.gain);
    this.wind = loop('bandpass', 520, 3.5, 0.02);
    lfo(0.05, 190, this.wind.f.frequency);
    this.rain = loop('highpass', 3800, 0.2, 0);
    this.burn = loop('bandpass', 3000, 0.8, 0);
    this.burn.g.disconnect();
    this.burn.g.connect(this.sfx);
    this.levels(this.settings);
    this.scene(this.sceneName, this.weather);
  }

  levels(s) {
    this.settings = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const k = this.ducked ? 0.35 : 1;
    this.sfx.gain.setTargetAtTime(s.son ? 0.9 : 0, t, 0.08);
    this.air.gain.setTargetAtTime(s.son ? 0.5 * k : 0, t, 0.15);
    this.music.gain.setTargetAtTime(s.musique ? 0.5 * k : 0, t, 0.15);
  }
  duck(on) {
    this.ducked = on;
    this.levels(this.settings);
  }
  hidden(on) {
    if (!this.ctx) return;
    if (on) this.ctx.suspend().catch(() => {});
    else this.ctx.resume().catch(() => {});
  }

  scene(name, weather = 'calme') {
    this.sceneName = name;
    this.weather = weather;
    this.warned.clear();
    if (this.ducked) this.duck(false);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.bar = 0;
    this.nextBar = t + 0.25;
    this.wind.g.gain.setTargetAtTime({ orage: 0.16, courant: 0.09, brume: 0.015, pleine: 0.03 }[weather] ?? 0.03, t, 1.5);
    this.rain.g.gain.setTargetAtTime(weather === 'orage' && ['nuit', 'boss'].includes(name) ? 0.07 : 0, t, 1.5);
  }

  // --- Instruments ---------------------------------------------------------

  env(node, t, a, peak, d, to) {
    const g = this.ctx.createGain();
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
  tone(type, f, t, a, peak, d, to = this.sfx, slide = 0) {
    const o = this.osc(type, f, t, a + d + 0.05);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + a + d);
    this.env(o, t, a, peak, d, to);
    return o;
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
  // Accordéon doux : deux anches légèrement désaccordées
  reed(m, t, dur, v) {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.min(3200, hz(m) * 4);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.09);
    g.gain.setValueAtTime(v * 0.9, t + Math.max(0.1, dur - 0.1));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.14);
    f.connect(g).connect(this.music);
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
    const g = this.ctx.createGain();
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
    const s = SCENES[this.sceneName] ?? SCENES.nuit;
    const beat = 60 / s.bpm;
    const i = this.bar++;
    if (s.boss) {
      const [low, chord] = BOSS[(i >> 1) % 8];
      for (const [b, v] of [[0, 0.34], [1, 0.16], [1.5, 0.2], [2, 0.18]]) this.bass(low, t + b * beat, v, 0.32);
      this.drum(t, 0.5);
      this.drum(t + 1.5 * beat, 0.26, 128);
      this.drum(t + 2 * beat, 0.32, 128);
      if (i % 2 === 0) this.pad(chord, t, beat * 6, 0.05);
      if (i % 16 >= 8) for (const [b, d, m] of TUNE[i % 16 - 8]) this.reed(m - 12, t + b * beat, d * beat * 0.95, 0.05);
      return beat * 3;
    }
    const k = i % 16;
    const up = s.major ? bright : (m) => m;
    const low = s.major ? { 41: 42, 46: 47, 36: 37 }[WALTZ[k][0]] ?? WALTZ[k][0] : WALTZ[k][0];
    const chord = WALTZ[k][1].map(up);
    // En mode majeur, les accords passent à leur équivalent lumineux.
    this.pad(chord, t, beat * 3, 0.05 * s.pad);
    this.bass(low, t, 0.17, beat * 2.4);
    if (s.arp) {
      const run = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 24];
      for (let j = 0; j < 6; j++) if (j === 0 || Math.random() < s.arp) this.pluck(run[j], t + j * 0.5 * beat + rnd(0, 0.012), 0.055 * (j % 2 ? 0.7 : 1));
    }
    // La mélodie entre par phrases de huit mesures.
    if (k % 8 === 0) this.sing = Math.random() < s.tune && !(this.sceneName === 'nuit' && i < 8);
    if (this.sing) for (const [b, d, m] of TUNE[k]) {
      if (this.sceneName === 'nuit') this.pluck(up(m), t + b * beat, 0.11);
      else this.reed(up(m), t + b * beat, d * beat * 0.94, 0.058);
    }
    return beat * 3;
  }

  update(dt, night, input) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.nextBar < now - 1) this.nextBar = now + 0.05;
    while (this.nextBar < now + 0.35) this.nextBar += this.playBar(this.nextBar);
    this.follow(night, now);
  }

  // Sons continus : brûlure, navire accroché, alerte de récif.
  follow(night, now) {
    let burning = 0;
    if (night && !night.over) {
      for (const f of night.foes) if (f.lit) burning = 1;
      if (night.boss?.state === 'stun' && night.boss.lit) burning = 1;
      for (const s of night.ships) {
        if (s.ghost && s.lit) burning = 1;
        if (s.state !== 'sail' || s.ghost || s.raft) continue;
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
            for (const d of [0, 0.16]) this.tone('triangle', 620, now + d, 0.004, 0.16, 0.12);
          }
        } else if (s.danger > 5) this.warned.delete(s.id);
      }
    }
    this.burn.g.gain.setTargetAtTime(burning * 0.09, now, 0.06);
  }

  // --- Effets ------------------------------------------------------------------

  bell(m, t, v) {
    for (const [k, a, d] of [[1, 1, 1.8], [2.01, 0.5, 1.2], [2.76, 0.35, 0.8], [5.4, 0.14, 0.35]]) this.tone('sine', hz(m) * k, t, 0.003, v * a, d);
  }
  horn(f, t, d, v) {
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = f * 4.5;
    const g = this.ctx.createGain();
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
  crash(t, v) {
    this.hiss(t, 0.003, v * 0.8, 0.5, 'lowpass', 1700, 0.4, 0.18);
    this.hiss(t + 0.05, 0.01, v * 0.3, 0.9, 'bandpass', 2400, 0.4, 0.3);
    this.tone('sine', 95, t, 0.004, v * 0.9, 0.5, this.sfx, 0.4);
  }

  play(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (name === 'choix') [74, 78, 81, 86].forEach((m, i) => this.bell(m, t + i * 0.07, 0.07));
    else if (name === 'exploit') [81, 86, 90, 93].forEach((m, i) => this.bell(m, t + 0.2 + i * 0.08, 0.06));
    else if (name === 'clic') this.tone('triangle', 520, t, 0.003, 0.1, 0.09);
  }

  event(e, night) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const scale = [74, 77, 79, 81, 84, 86, 89, 91];
    switch (e.type) {
      case 'port': {
        const m = scale[Math.min(scale.length - 1, Math.max(0, (e.combo ?? 1) - 1))];
        this.bell(m, t, 0.13);
        this.bell(m + 7, t + 0.13, 0.09);
        break;
      }
      case 'navire': this.horn({ barque: 220, voilier: 262, cargo: 98, paquebot: 82 }[e.kind] ?? 160, t, 0.38, 0.035); break;
      case 'perdu':
        this.crash(t, 0.5);
        [62, 58, 53].forEach((m, i) => this.horn(hz(m - 12), t + 0.25 + i * 0.22, 0.16, 0.06));
        break;
      case 'rescape': [69, 74, 78, 81, 86].forEach((m, i) => this.bell(m, t + i * 0.09, 0.1)); break;
      case 'englouti': this.tone('sine', 300, t, 0.02, 0.14, 0.9, this.sfx, 0.3); break;
      case 'rage': this.roar(t, 48, 2, 0.42); break;
      case 'choc': case 'heurt':
        this.tone('sine', 150, t, 0.003, 0.35, 0.2, this.sfx, 0.5);
        this.hiss(t, 0.002, 0.18, 0.16, 'bandpass', 700, 0.8);
        break;
      case 'brule':
        this.hiss(t, 0.01, 0.2, 0.6, 'bandpass', 1800, 0.7, 2.6);
        [81, 86, 89].forEach((m, i) => this.tone('sine', hz(m), t + i * 0.05, 0.004, 0.06, 0.45));
        break;
      case 'monstre': if (e.kind === 'ombre') this.roar(t, 70, 0.9, 0.07); else if (e.kind === 'feu') this.tone('sine', 1500, t, 0.3, 0.035, 0.9, this.sfx, 0.7); break;
      case 'fantome': [57, 63, 69].forEach((m) => this.tone('sine', hz(m), t, 0.8, 0.04, 1.8, this.sfx, 0.94)); break;
      case 'morsure': this.roar(t, 95, 0.5, 0.16); break;
      case 'kraken':
        this.hiss(t, 0.05, 0.4, 1.1, 'lowpass', 900, 0.4, 0.3);
        this.roar(t, 52, 1.3, 0.2);
        break;
      case 'prise': this.tone('sawtooth', 130, t, 0.05, 0.07, 0.5, this.sfx, 0.6); break;
      case 'eclat':
        this.hiss(t, 0.02, 0.4, 1.2, 'highpass', 900, 0.4, 3);
        [62, 69, 74, 78, 81, 86].forEach((m, i) => this.tone('triangle', hz(m), t + i * 0.018, 0.01, 0.09, 1.6));
        break;
      case 'foudre': {
        const d = rnd(0.12, 0.5);
        this.hiss(t + d, 0.01, 0.55, 2.4, 'lowpass', 700, 0.3, 0.12);
        this.hiss(t + d, 0.004, 0.18, 0.3, 'highpass', 1500, 0.3, 0.5);
        break;
      }
      case 'leviathan': this.roar(t, 44, 2.6, 0.4); break;
      case 'rugit': this.roar(t, 62, 1.3, 0.34); break;
      case 'charge': this.hiss(t, 0.35, 0.35, 1.3, 'bandpass', 500, 0.6, 3); break;
      case 'fracas':
        this.crash(t, 0.8);
        this.crash(t + 0.09, 0.5);
        break;
      case 'phare':
        this.crash(t, 0.7);
        this.bell(50, t, 0.2);
        break;
      case 'blesse': this.roar(t + 0.05, 150, 0.7, 0.24); break;
      case 'recif': this.hiss(t, 0.1, 0.3, 0.9, 'lowpass', 600, 0.4, 0.4); break;
      case 'victoire':
        this.roar(t, 58, 3, 0.4);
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
