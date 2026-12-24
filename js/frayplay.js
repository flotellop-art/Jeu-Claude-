// « Bataille de neige », côté main : marcher d'un pouce, lancer de l'autre, et compter les points.
// Les règles sont dans fray.js, l'image dans frayview.js, les écrans dans frayui.js. `app` est le jeu (main.js).
import { goHome, land } from './ashore.js';
import { Fray, HIT, POCKET } from './fray.js';
import { Scrappers } from './frayview.js';
import { HIDERS as CREW } from './seek.js';
import { SEA_IDS, isOpen } from './seas.js';
import { Legs } from './legs.js';
import { clamp, wrap } from './space.js';
import { save, saved } from './save.js';

const TAP = 0.28; // secondes : plus court, c'est un toucher, et une boule part
const STILL = 12; // pixels
const PARADE = 2.4;
const OUCH = ['Dans le cou !', 'Plein le col !', 'Dans l’oreille !', 'Brr !'];

export function makeFray(app) {
  let on = null; // { sea, game, view, legs, taps, end, over, lesson, streak }
  const heard = (type, more) => app.sound.event({ type, ...more }, null);
  // À quelle distance, et de quel côté, vu d'ici.
  function ear({ x, z }) {
    const { hero } = on.game;
    return { near: clamp(1 - Math.hypot(x - hero.x, z - hero.z) / 14, 0, 1), x: Math.sin(wrap(Math.atan2(z - hero.z, x - hero.x) - on.view.cam.yaw)) * 40 };
  }
  const score = () => app.ui.frayScores(on.game.all);

  function start(sea) {
    const { world, ui } = app;
    const again = !!on;
    if (on) on.view.drop();
    app.mode = 'bataille';
    land(app, sea, 0.22);
    world.snowing = 0.75;
    const you = saved().keeper;
    const game = new Fray({ sea, ground: app.ground(sea), you, seed: 1 + Math.floor(Math.random() * 1e6) });
    const view = new Scrappers(world, game);
    on = { sea, game, view, legs: new Legs(view.cam, (at, to) => ui.stick(at, to)), taps: new Map(), end: 0, over: false, streak: 0, lesson: !Object.keys(saved().batailles).length };
    if (!saved().seen.bataille) {
      saved().seen.bataille = true;
      save();
    }
    ui.frayHud(CREW, you, fire);
    if (again) app.canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 500);
  }
  function fire() {
    if (on && !on.over && on.game.fire()) {
      app.ui.frayPocket(on.game.hero.pocket);
      app.feel('jette-boule');
    }
  }

  function finish() {
    const { game, sea } = on;
    const { batailles } = saved();
    on.over = true;
    app.ui.hint('');
    const points = game.hero.score;
    const better = points > (batailles[sea] ?? 0);
    if (better) batailles[sea] = points;
    save();
    const feats = app.news;
    feats.length = 0;
    app.reward();
    const open = SEA_IDS.filter((id) => isOpen(id, saved().seas));
    const next = open[(open.indexOf(sea) + 1) % open.length];
    app.ui.frayEnd({ sea, you: game.hero.id, rank: game.rank, order: game.order, stars: game.stars, better, record: batailles[sea] ?? 0, next: next === sea ? null : next, feats });
  }
  function leave() {
    if (!on) return;
    on.view.drop();
    on = null;
    app.world.snowing = 0;
    goHome(app);
  }

  // Une boule a touché quelqu'un : nous, grâce à nous, ou là-bas.
  function touched(e) {
    const { game, view } = on;
    const { ui, world } = app;
    const you = game.hero.id;
    view.burst(e, 1.8);
    score();
    if (e.id === you) {
      on.streak = 0;
      heard('dans-le-cou');
      app.feel('dans-le-cou');
      ui.fraySplash();
      ui.float(OUCH[Math.floor(Math.random() * OUCH.length)], world.w / 2, world.h * 0.42, 'rouge');
    } else {
      heard('pof', ear(e));
      if (e.by !== you) return;
      const p = world.project(e.x, e.z, e.y + 0.8);
      ui.float(`+${HIT}`, p.x, p.y, 'fidele');
      heard('au-but', { n: on.streak++ });
      app.feel('trouve');
    }
  }
  function handle(e) {
    const { game, view } = on;
    const { ui } = app;
    if (e.type === 'compte') {
      ui.seekCount(String(4 - e.left));
      heard('compte-trois', { n: 4 - e.left });
    } else if (e.type === 'pret') {
      ui.seekCount('Feu !');
      setTimeout(() => on?.game === game && ui.seekCount(''), 700);
      heard('sifflet-fin');
      if (on.lesson) ui.hint(app.touch ? 'Glisse un doigt pour marcher. Le bouton, ou un toucher n’importe où, lance une boule.' : 'Les flèches pour marcher. Espace, ou un clic, lance une boule.', 6500);
    } else if (e.type === 'pas') heard('petit-pas', { snow: !!on.view.prints });
    else if (e.type === 'lance') heard('jette-boule', ear(e));
    else if (e.type === 'roulee') {
      ui.frayPocket(e.left);
      if (e.left === POCKET) heard('roulee');
    } else if (e.type === 'vide') heard('mains-vides');
    else if (e.type === 'floc') {
      view.burst(e);
      heard('floc', ear(e));
    } else if (e.type === 'touche') touched(e);
    else if (e.type === 'fini') {
      on.end = PARADE;
      on.legs.rest();
      ui.hint('');
      app.sound.scene(game.rank === 1 ? 'gagne' : 'aube', on.sea);
      ui.seekCount('Fini !');
      heard('sifflet-fin');
      view.hop(game.order[0].id);
    }
  }

  const actions = {
    bataille: () => {
      leave();
      if (app.mode !== 'titre') app.home();
      app.ui.frayHome(saved(), saved().sea);
    },
    'bataille-partir': start,
    'bataille-fin': () => on && !on.over && actions.bataille(),
  };

  return {
    actions,
    leave,
    get state() { return on; },
    get busy() { return !!on && !on.over; },
    step(dt) {
      if (!on || app.mode !== 'bataille') return;
      const { game, legs, view, taps } = on;
      for (const tap of taps.values()) tap.t += dt;
      const wish = legs.step(dt);
      game.step(dt * (app.calm ? 0.8 : 1), wish, view.cam.yaw);
      game.takeEvents().forEach(handle);
      if (on.over) {
        if (Math.random() < dt * 0.9) view.hop(game.order[Math.floor(Math.random() * 3)].id);
        return;
      }
      app.ui.frayTime(game.time);
      if (on.end && (on.end -= dt) <= 0) finish();
    },
    grab(e) {
      if (!on) return false;
      if (on.over || on.end) return true;
      on.taps.set(e.pointerId, { t: 0, x: e.clientX, y: e.clientY });
      on.legs.grab(e);
      return true;
    },
    drag(e) {
      if (!on) return false;
      const tap = on.taps.get(e.pointerId);
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > STILL) on.taps.delete(e.pointerId);
      on.legs.drag(e);
      return true;
    },
    drop(e) {
      if (!on) return false;
      on.legs.drop(e);
      if (on.taps.get(e.pointerId)?.t < TAP) fire();
      on.taps.delete(e.pointerId);
      return true;
    },
    key(e, down = true) {
      if (!on || on.over) return false;
      if (e.code !== 'Space') return on.legs.key(e, down);
      if (down && !e.repeat) fire();
      if (down) e.preventDefault();
      return true;
    },
    pad(p) {
      if (!on || on.over) return false;
      on.legs.pad(p);
      if (p.flash) fire();
      if (p.pause) actions['bataille-fin']();
      return true;
    },
    // « Retour » : on abandonne la partie.
    back() {
      if (!on || on.over) return false;
      actions.bataille();
      return true;
    },
  };
}
