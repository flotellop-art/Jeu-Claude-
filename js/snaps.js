// « La chasse aux images », côté main : tenir l'appareil, déclencher, sonner la corne, puis développer.
// La route et la note sont dans safari.js, l'image dans safariview.js, les écrans dans safariui.js. `app` est le jeu (main.js).
import { morning } from './daylight.js';
import { FIELD, Outing, nameOf, shotKey } from './safari.js';
import { PRINT, deliver, delivered, imageOf, orderOf, paste, shotsInAlbum } from './album.js';
import { boardDeck, snap } from './safariview.js';
import { TINTS, develop } from './photo.js';
import { keeperOf } from './postcard.js';
import { pieceOf } from './cabinet.js';
import { SEAS } from './seas.js';
import { lower } from './text.js';
import { SPEED } from './gamepad.js';
import { save, saved } from './save.js';

const TAP = 9; // pixels : en deçà, le doigt n'a pas bougé
const LINGER = 2; // secondes pour voir la dernière photo

export function makeSafari(app) {
  let on = null; // { outing, sea, box, grip, spread, keys, pushed, idle, end, over, best, lesson }
  const actions = {};
  const order = () => orderOf(app.today(), saved().seas);
  const { canvas } = app;

  // Le carré du viseur, que la feuille de style place au milieu de l'écran.
  function fit() {
    const r = app.ui.screen.querySelector('.visee')?.getBoundingClientRect();
    if (!r?.width) return;
    const c = canvas.getBoundingClientRect();
    on.box = { x: r.left - c.left, y: r.top - c.top, side: r.width };
    if (app.world.deck) app.world.deck.side = r.width;
  }
  // Un pixel glissé, en radians. De loin, on balaie la mer d'un geste ; de près, l'image suit le doigt.
  const grain = () => ((2 * Math.tan(FIELD / 2)) / on.outing.eye.zoom / on.box.side) * (1 + 1.3 / on.outing.eye.zoom ** 2);

  function look(dx, dy) {
    on.outing.look(dx, dy);
    on.idle = 0;
    on.turned = (on.turned ?? 0) + Math.abs(dx);
  }
  const heard = (type, more) => app.sound.event({ type, x: 0, ...more }, null);

  function shoot() {
    if (!on || on.over || on.end) return;
    const { outing } = on;
    const note = outing.shoot(app.world.time);
    if (note === undefined) return;
    const image = snap(app.world, on.box);
    heard('obturateur', { good: note?.stars === 3 });
    app.feel('obturateur');
    if (note) Object.assign(note, { image, wanted: note.stars === 3 && on.wanted === note.id });
    if (note?.better) on.best.set(note.id, note);
    app.ui.print(image, note, outing.film);
    if (on.lesson === 2 && note) on.lesson = 3;
    if (!outing.film) on.end = LINGER;
  }
  function call() {
    if (!on || on.over || !on.outing.call()) return;
    heard('appel');
    app.feel('appel');
    app.ui.hush();
    if (on.lesson === 3) on.lesson = 4;
  }

  // La première sortie : une chose à la fois, et seulement quand elle sert.
  function teach() {
    const { ui } = app;
    const { outing } = on;
    const say = (at, text, ms) => {
      if (on.lesson !== at || on.said === at) return;
      on.said = at;
      ui.hint(text, ms);
    };
    if (on.lesson === 1) {
      say(1, app.touch ? 'Glisse le doigt pour regarder tout autour de toi.' : 'Glisse la souris, ou prends les flèches, pour regarder tout autour de toi.', 0);
      if (on.turned > 0.5) {
        on.lesson = 2;
        ui.hint('');
      }
    }
    const note = outing.seen(app.world.time);
    if (on.lesson === 2 && note) say(2, 'Quelqu’un dans le cadre ! Déclenche quand les trois voyants sont allumés.', 7000);
    if (on.lesson === 3 && !note?.of.spec.now && !note?.of.spec.side && note) say(3, 'Un coup de corne, et il se montre.', 6500);
  }

  function finish() {
    const { outing, sea, best } = on;
    on.over = true;
    app.ui.hint('');
    const shots = [...best.values()];
    const small = (shot) => {
      const c = document.createElement('canvas');
      c.width = c.height = PRINT;
      c.getContext('2d').drawImage(shot.image, 0, 0, PRINT, PRINT);
      return c.toDataURL('image/jpeg', 0.8);
    };
    const news = paste(saved().album, sea, shots, small);
    const front = deliver(saved().album, app.today(), order(), sea, shots) && order().id;
    if (front) app.special(shotKey(sea, front), small(best.get(front)));
    save();
    const feats = app.news;
    feats.length = 0;
    app.reward();
    app.sound.scene('gagne', sea);
    app.ui.contactSheet({ sea, order: outing.subjects.map((o) => o.id), best, news, feats, front });
  }

  function leave() {
    if (!on) return;
    on = null;
    app.ui.hint('');
    const { world } = app;
    world.clear();
    world.setSea(saved().sea, true);
    world.hour = 0;
    app.mode = 'titre';
    app.sound.scene('titre', saved().sea);
  }

  Object.assign(actions, {
    chasse: () => {
      leave();
      const today = app.today();
      app.ui.photoAlbum(saved(), { order: order(), done: delivered(saved().album, today), front: saved().press.findIndex((it) => it.shot && it.day === today) });
    },
    'chasse-partir': (sea) => {
      const { world, ui } = app;
      const again = !!on;
      const outing = new Outing({ sea, seed: 1 + Math.floor(Math.random() * 1e6) });
      on = { outing, sea, box: null, grip: null, fingers: new Map(), keys: new Set(), pushed: [0, 0], idle: 9, end: 0, over: false, best: new Map(), lesson: shotsInAlbum(saved().album) ? 0 : 1 };
      app.mode = 'chasse';
      world.visit = null;
      world.visiting = 0;
      world.beginNight(outing.night);
      world.dawnGoal = world.dawn = 1;
      world.noon = 0;
      world.daylight = morning(0);
      ui.finder({ sea, film: outing.film });
      boardDeck(world, outing, 300);
      fit();
      // Le déclencheur part dès qu'on le touche : une seconde de retard, et le dauphin a replongé.
      const button = ui.screen.querySelector('.declencheur');
      button.addEventListener('pointerdown', (e) => e.button || shoot());
      button.addEventListener('click', (e) => e.detail || shoot());
      app.sound.scene('aube', sea);
      if (!delivered(saved().album, app.today()) && order().sea === sea) on.wanted = order().id;
      if (on.wanted && !on.lesson) ui.hint(`La commande du jour est dans ces eaux : ${lower(nameOf(on.wanted))}.`, 5000);
      if (again) canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 700);
    },
    'chasse-corne': call,
    'chasse-loupe': () => {
      if (!on) return;
      const { eye } = on.outing;
      on.outing.zoom((eye.zoom > 1.9 ? 1 : 2.2) / eye.zoom);
      on.idle = 0;
    },
    'chasse-fin': () => on && !on.over && (on.best.size ? finish() : actions.chasse()),
    // Une photo de l'album, ou de la planche, en grand et bonne à garder.
    'chasse-voir': async (key) => {
      const [sea, id] = key.split('-');
      const shot = on?.best.get(id)?.image;
      const { page } = app.ui;
      const image = document.createElement('canvas');
      const from = shot ?? (await new Promise((ok, no) => Object.assign(new Image(), { onload() { ok(this); }, onerror: no, src: imageOf(sea, id) })).catch(() => null));
      if (!from) return;
      image.width = image.height = Math.max(720, from.width);
      image.getContext('2d').drawImage(from, 0, 0, image.width, image.height);
      const print = await develop(image, TINTS[0], `${SEAS[sea].name}, ${lower(pieceOf(id).name)}`);
      const keep = await keeperOf(print, `chasse-${shotKey(sea, id)}.jpg`).catch(() => null);
      if (app.ui.page === page) app.ui.postcard(print.toDataURL('image/jpeg', 0.92), keep, { alt: pieceOf(id).name, w: image.width, h: image.height });
    },
  });

  const FLY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
  const pinch = () => {
    const [a, b] = [...on.fingers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  };

  return {
    actions,
    leave,
    get night() { return on?.outing.night ?? null; },
    get busy() { return !!on && !on.over; },
    resize: () => on && !on.over && fit(),
    step(dt) {
      if (!on) return;
      const { outing, keys, pushed } = on;
      if (on.over) return void outing.night.takeEvents();
      // Les flèches et le manche poussent doucement, puis plus vite.
      const want = [...keys].reduce(([x, y], k) => [x + FLY[k][0], y + FLY[k][1]], on.stick ?? [0, 0]);
      want.forEach((v, i) => (pushed[i] += (v - pushed[i]) * Math.min(1, dt * 6)));
      if (Math.hypot(...pushed) > 0.02) look((pushed[0] * 1.5 * dt) / outing.eye.zoom, (pushed[1] * 1.1 * dt) / outing.eye.zoom);
      if (on.glide) {
        look(on.glide * dt, 0);
        on.glide *= Math.exp(-dt * 4.2);
        if (Math.abs(on.glide) < 0.12) on.glide = 0;
      }
      on.idle += dt;
      outing.step(dt * (app.calm ? 0.8 : 1), app.world.time, on.idle > 0.12);
      const events = outing.night.takeEvents();
      app.world.handle(events, outing.night);
      // Du bateau, un bruit vient du côté où l'on regarde, et de loin il se perd.
      const { eye } = outing;
      for (const e of events) {
        const far = Math.hypot(e.x - eye.x, e.y - eye.y);
        if (far > 70) continue;
        const turn = Math.atan2(e.y - eye.y, e.x - eye.x) - eye.yaw;
        app.sound.event({ ...e, x: Math.sin(turn) * Math.min(1, far / 20) * outing.night.hw }, outing.night);
      }
      if (on.lesson) teach();
      app.world.daylight = morning(outing.s / outing.path.length);
      app.ui.sight(outing.seen(app.world.time), outing);
      if (on.end && (on.end -= dt) <= 0) finish();
      else if (outing.done && !on.end) on.end = 1.2;
    },
    grab(e) {
      if (!on) return false;
      if (on.over) return true;
      on.glide = 0;
      on.fingers.set(e.pointerId, [e.clientX, e.clientY]);
      e.target.setPointerCapture?.(e.pointerId);
      if (e.button === 2) call();
      else if (on.fingers.size === 1) on.grip = { id: e.pointerId, from: [e.clientX, e.clientY], moved: false, at: performance.now() };
      else on.grip = null;
      return true;
    },
    drag(e) {
      if (!on) return false;
      const last = on.fingers.get(e.pointerId);
      if (!last || on.over) return true;
      if (on.fingers.size > 1) {
        const before = pinch();
        on.fingers.set(e.pointerId, [e.clientX, e.clientY]);
        on.outing.zoom(pinch() / before);
        return true;
      }
      on.fingers.set(e.pointerId, [e.clientX, e.clientY]);
      const { grip } = on;
      if (!grip) return true;
      if (!grip.moved && Math.hypot(e.clientX - grip.from[0], e.clientY - grip.from[1]) < TAP) return true;
      grip.moved = true;
      const k = grain();
      const [dx, dy] = [-(e.clientX - last[0]) * k, (e.clientY - last[1]) * k];
      look(dx, dy);
      // De quoi continuer sur sa lancée quand on lâche.
      const now = performance.now();
      const dt = Math.max(0.004, (now - (grip.last ?? now - 16)) / 1000);
      grip.last = now;
      const mix = Math.min(1, dt * 18);
      grip.speed = (grip.speed ?? 0) + (dx / dt - (grip.speed ?? 0)) * mix;
      return true;
    },
    // Un toucher bref, sans glisser : on déclenche.
    drop(e) {
      if (!on) return false;
      on.fingers.delete(e.pointerId);
      const { grip } = on;
      if (grip?.id === e.pointerId) {
        if (e.type === 'pointerup' && !grip.moved && performance.now() - grip.at < 350) shoot();
        if (grip.moved && performance.now() - grip.last < 60) on.glide = Math.max(-2.6, Math.min(2.6, grip.speed));
        on.grip = null;
      }
      return true;
    },
    wheel(e) {
      if (!on || on.over) return false;
      on.outing.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004));
      return true;
    },
    key(e, down = true) {
      if (!on || on.over) return false;
      if (!down) return on.keys.delete(e.code);
      const button = document.activeElement?.closest?.('#ecran button');
      if (FLY[e.code]) on.keys.add(e.code);
      else if (e.code === 'Space' || (e.code === 'Enter' && !button)) e.repeat || shoot();
      else if (e.code === 'KeyC') e.repeat || call();
      else if (e.key === '+' || e.key === '-') on.outing.zoom(e.key === '+' ? 1.2 : 1 / 1.2);
      else return false;
      e.preventDefault();
      return true;
    },
    pad(p, dt) {
      if (!on || on.over) return false;
      const aim = p.aim.map((v) => v / SPEED);
      const at = p.look[0] || p.look[1] ? p.look : aim;
      on.stick = [Math.max(-1, Math.min(1, at[0])), -Math.max(-1, Math.min(1, at[1]))];
      if (p.zoom) on.outing.zoom(Math.exp(p.zoom * dt));
      if (p.ok) shoot();
      if (p.other) call();
      if (p.pause) actions['chasse-fin']();
      return true;
    },
    // « Retour » : on rentre au port avec ce qu'on a.
    back() {
      if (!on || on.over) return false;
      actions['chasse-fin']();
      return true;
    },
  };
}
