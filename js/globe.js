// « La boule à neige » : secouer, retourner et remonter le petit phare sous verre, et d'abord déballer le paquet.
// La neige est dans flakes.js, l'image dans globeview.js. `app` est le jeu (main.js).
import { GUESSES, parcelOf, untilMorning } from './parcel.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { SONGS, SONG_IDS } from './songs.js';
import { Reader } from './reader.js';
import { chevronSvg } from './icons.js';
import { isNoel } from './noel.js';
import { keeperOf } from './postcard.js';
import { save, saved } from './save.js';

const SPRING = 75; // secondes d'un ressort bien remonté
const IMAGE = [1080, 1350];

// Le ressort ralentit avant de s'arrêter.
export const paceOf = (left) => (left <= 0 ? 0 : Math.min(1, 0.3 + (left / 14) * 0.7));

export function makeGlobe(app) {
  let on = null; // { view, shut, from, home, sea, dawn, guess, left, reader, song, queue, finger, shook }
  const actions = {};
  const seas = () => SEA_IDS.filter((id) => isOpen(id, saved().seas));
  const engraving = (sea) => SEAS[sea].name;

  // Les airs de la boîte à musique : ceux de Noël en décembre, et ceux de la mer que l'on tient.
  const tunes = () => [...(isNoel() ? ['nuit', 'vent'] : []), ...SONG_IDS.filter((id) => SONGS[id].sea === on.sea)].filter((id, i, all) => all.indexOf(id) === i);
  function wind() {
    const list = tunes();
    if (!on.reader || on.reader.over) {
      const next = list[(list.indexOf(on.song) + 1) % list.length];
      on.song = next;
      on.reader = new Reader(SONGS[next], -0.6);
    }
    on.left = SPRING;
  }
  // Une note de lamelle à la fois : la mélodie, et trois notes qui l'accompagnent.
  const comb = {
    event(e) {
      const pace = Math.max(0.3, paceOf(on.left));
      const ring = (m, wait, v) => app.sound.event({ type: 'lamelle', x: 0, m, wait: wait / pace, v });
      if (e.type === 'chante') for (const { at, m } of e.notes) ring(m + 12, at, 1);
      else {
        const { beat, chords } = on.reader.score.bars[e.i];
        const { low, notes } = chords[0];
        ring(low + 24, e.wait, 0.5);
        notes.slice(0, 2).forEach((m, i) => ring(m + 12, e.wait + beat * (i + 1), 0.28));
      }
    },
  };

  function play(dt) {
    if (on.left <= 0 || !on.reader) return void (on.view.playing = 0);
    on.left -= dt;
    const pace = paceOf(on.left);
    on.view.playing = pace;
    const { reader } = on;
    reader.step(dt * pace, comb);
    if (reader.t > reader.score.length + 1.5) {
      // Le ressort n'est pas fini : l'air suivant.
      reader.over = true;
      const { left } = on;
      wind();
      on.left = left;
      show();
    }
    if (on.left <= 0) show();
  }

  // --- Les écrans ---------------------------------------------------------------------

  function show() {
    const { ui } = app;
    if (on.shut) {
      const ready = parcelOf(saved(), app.today()) !== 'ferme';
      ui.legend(`<div class="mers boule"><div aria-live="polite"><b>Un paquet</b><span>${ready ? 'Il est à toi' : `À ouvrir demain matin, dans ${untilMorning()}`}</span></div>
        <p aria-live="polite">${on.guess >= 0 ? GUESSES[on.guess % GUESSES.length] : ready ? 'Il attendait au pied du sapin. Personne ne l’a vu arriver.' : 'Il est arrivé cette nuit au pied du sapin. Tu peux le secouer, un peu.'}</p></div>
        ${ready ? '<button class="gros" data-do="boule-ouvrir">Ouvrir le paquet</button>' : ''}
        <div class="deux">${ready ? '' : '<button class="gros" data-do="boule-secouer">Secouer</button>'}<button class="fin" data-do="boule-fin" data-retour>${ready ? 'Plus tard' : 'Le reposer'}</button></div>`);
    } else if (on.view.box) ui.hide();
    else {
      const many = seas().length > 1;
      const arrow = (step, label) => `<button class="fleche" data-do="boule-mer" data-arg="${step}" aria-label="${label}">${chevronSvg}</button>`;
      const song = SONGS[on.song];
      ui.legend(`<div class="mers boule">${many ? arrow(-1, 'Boule précédente') : ''}<div aria-live="polite"><b>${engraving(on.sea)}</b><span>${on.left > 0 && song ? `♪ ${song.name}` : 'Le ressort est au bout'}</span></div>${many ? arrow(1, 'Boule suivante') : ''}
        <p>${on.moved ? 'Secoue ton téléphone, ou mets-le à l’envers.' : app.touch ? 'Fais-la tourner du doigt. D’un coup sec, tu la secoues.' : 'Fais-la tourner à la souris. D’un coup sec, tu la secoues.'}</p></div>
        <div class="deux"><button class="gros" data-do="boule-secouer">Secouer</button><button class="fin" data-do="boule-retourner" aria-pressed="${on.view.eye.turned}">${on.view.eye.turned ? 'Remettre droite' : 'Retourner'}</button></div>
        <div class="deux trio"><button class="fin" data-do="boule-remonter">Remonter</button><button class="fin" data-do="boule-image">Image</button><button class="fin" data-do="boule-fin" data-retour>Ranger</button></div>`);
    }
    fit();
  }
  // La place que les boutons laissent à la boule.
  function fit() {
    const nav = app.ui.screen.querySelector('nav')?.getBoundingClientRect();
    const free = { top: 18, bottom: 18, left: 0 };
    if (nav?.width) {
      if (nav.right < innerWidth * 0.62) free.left = nav.right;
      else free.bottom = innerHeight - nav.top + 6;
    }
    on.view.free = free;
  }

  function dress(sea) {
    on.sea = sea;
    app.world.setSea(sea, true);
    on.view.settle();
    on.view.engrave(engraving(sea));
  }

  // --- Le téléphone lui-même ----------------------------------------------------------

  // Qui le secoue remue la neige, et qui le penche la fait tomber de ce côté-là.
  function motion(e) {
    if (!on) return;
    const [a, g] = [e.acceleration, e.accelerationIncludingGravity];
    if (g?.x == null || g.y == null) return;
    const turn = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const seen = ({ x, y }) => [x * c - y * s, x * s + y * c];
    const [gx, gy] = seen(g);
    const flat = Math.hypot(gx, gy) < 4;
    const lean = flat ? 0 : Math.atan2(gx, gy);
    on.view.lean += Math.atan2(Math.sin(lean - on.view.lean), Math.cos(lean - on.view.lean)) * 0.12;
    if (a?.x == null) return;
    const [ax, ay] = seen(a);
    if (Math.hypot(ax, ay) < 3.5) return;
    if (!on.moved) {
      on.moved = true;
      show();
    }
    const dt = Math.min(0.05, (e.interval || 16) / 1000);
    on.view.knock(-ax * dt * 62, -ay * dt * 62);
  }
  // Certains téléphones demandent la permission, et seulement après un geste.
  function listen(yes) {
    if (yes) globalThis.DeviceMotionEvent?.requestPermission?.().catch(() => {});
    globalThis[yes ? 'addEventListener' : 'removeEventListener']?.('devicemotion', motion);
  }

  Object.assign(actions, {
    boule: () => {
      if (!parcelOf(saved(), app.today())) return;
      const { world, sound } = app;
      const shut = !saved().seen.boule;
      on = { shut, from: app.mode, home: app.ui.onTitle(), dawn: world.dawnGoal, sea: saved().sea, guess: -1, left: 0, reader: null, song: '', finger: null, shook: 0, moved: false };
      app.mode = 'boule';
      world.showGlobe(true);
      on.view = world.globe;
      if (shut) on.view.box = { t: 0 };
      dress(on.sea);
      sound.scene('chant', on.sea);
      listen(true);
      if (shut && parcelOf(saved(), app.today()) === 'ferme') {
        saved().seen.paquet = app.today();
        save();
      }
      if (!shut) wind();
      show();
    },
    'boule-ouvrir': () => {
      if (!on?.shut) return;
      on.shut = false;
      saved().seen.boule = true;
      save();
      on.view.open();
      on.view.snow.stir(9, 0.5);
      app.sound.event({ type: 'ruban', x: 0 });
      app.feel('coffre');
      show();
    },
    'boule-secouer': () => {
      on.view.shake();
      if (!on.shut) app.sound.event({ type: 'remue', x: 0 });
    },
    'boule-retourner': () => {
      on.view.flip();
      app.sound.event({ type: 'remue', x: 0 });
      show();
    },
    'boule-remonter': () => {
      wind();
      app.sound.event({ type: 'crrr', x: 0 });
      app.feel('cran');
      show();
    },
    'boule-mer': (step) => {
      const list = seas();
      dress(list[(list.indexOf(on.sea) + Number(step) + list.length) % list.length]);
      on.view.snow.stir(5);
      show();
    },
    'boule-image': async () => {
      const { page } = app.ui;
      const image = on.view.shot(...IMAGE);
      const keep = await keeperOf(image, 'boule-a-neige.jpg').catch(() => null);
      if (app.ui.page === page) app.ui.postcard(image.toDataURL('image/jpeg', 0.92), keep, { alt: 'Ta boule à neige', w: IMAGE[0], h: IMAGE[1] });
    },
    'boule-fin': () => {
      const { from, home, dawn } = on;
      listen(false);
      app.world.showGlobe(false);
      app.world.setSea(saved().sea, true);
      app.world.dawnGoal = dawn;
      app.sound.scene('titre', saved().sea);
      on = null;
      app.mode = from;
      if (home) app.leave();
      else app.rest();
    },
  });

  // Ce que la boule a fait, et qui s'entend.
  const HEARD = {
    pose: ({ k }) => {
      app.sound.event({ type: 'repose', x: 0, k });
      if (k > 0.3) app.feel('coin');
    },
    pan: () => app.sound.event({ type: 'pan', x: 0 }),
    ouvert: () => {
      wind();
      show();
    },
  };

  return {
    actions,
    get busy() { return !!on; },
    get playing() { return !!on && on.left > 0; },
    resize: () => on && fit(),
    step(dt) {
      if (!on) return;
      const { view } = on;
      for (const e of view.events.splice(0)) HEARD[e.type](e);
      if (!on.shut && !view.box) play(dt);
      // Le paquet qu'on secoue se laisse deviner, un indice à la fois.
      on.shook = Math.max(0, on.shook - dt);
      if (on.shut && view.speed > 34 && !on.shook) {
        on.shook = 1.1;
        on.guess++;
        app.sound.event({ type: 'cloc', x: 0, i: on.guess });
        app.feel('ballot');
        show();
      }
    },
    grab(e) {
      if (!on) return false;
      if (e.isPrimary && !on.view.box?.t) {
        on.finger = [e.clientX, e.clientY];
        e.target.setPointerCapture?.(e.pointerId);
      }
      return true;
    },
    drag(e) {
      if (!on) return false;
      if (on.finger && e.isPrimary) {
        on.view.push(e.clientX - on.finger[0], e.clientY - on.finger[1]);
        on.finger = [e.clientX, e.clientY];
      }
      return true;
    },
    drop(e) {
      if (!on) return false;
      if (e.isPrimary) on.finger = null;
      return true;
    },
    // Au clavier : les flèches la tournent, Espace la secoue.
    key(e) {
      if (!on || document.activeElement !== document.body) return false;
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') on.view.turn(e.code === 'ArrowLeft' ? 0.22 : -0.22);
      else if (e.code === 'Space') actions['boule-secouer']();
      else return false;
      e.preventDefault();
      return true;
    },
    // À la manette, le stick droit la tient.
    pad(p, dt) {
      if (on && (p.look[0] || p.look[1])) on.view.push(p.look[0] * 620 * dt, p.look[1] * 460 * dt);
    },
    leave() {
      if (on) actions['boule-fin']();
    },
  };
}

