// La vie sur l'île : les gardiens qu'on voit aller et venir de loin, et la promenade à pied parmi eux.
// Ce qu'ils font et ce qu'ils disent est dans folk.js, l'image dans seekview.js, les écrans dans folkui.js. `app` est le jeu (main.js).
import { Folk } from './folk.js';
import { KEEPERS } from './keepers.js';
import { Crowd, Walkers } from './seekview.js';
import { Legs } from './legs.js';
import { VILLAGE, viewOf } from './village.js';
import { wrap } from './space.js';
import { saved } from './save.js';

const ALL = Object.keys(KEEPERS);
const AWAKE = ['corbin']; // la nuit, les autres dorment

export function makeFolk(app) {
  let on = null; // la promenade : { folk, walkers, legs, nap, card }
  const told = {}; // où chacun en est de ce qu'il raconte, d'une promenade à l'autre
  let life = null; // ceux qu'on regarde de loin : { key, folk, crowd }

  function people(sea, more) {
    const { world } = app;
    const places = VILLAGE[sea].slice(0, world.built[sea]).map((_, i) => viewOf(sea, i));
    return new Folk({ sea, ground: app.ground(sea), places, feast: app.feast(), seed: 1 + Math.floor(Math.random() * 1e6), ...more });
  }
  function clear() {
    life?.crowd.drop();
    life = null;
  }
  // Pendant la visite de l'île et à « La fenêtre », il y a du monde dehors.
  function pass(dt) {
    const { world } = app;
    const here = (app.mode === 'ile' && !world.visit?.frame) || app.mode === 'fenetre';
    const key = here ? `${world.seaId} ${world.built[world.seaId]}` : '';
    if (key !== (life?.key ?? '')) {
      clear();
      if (!here) return;
      const folk = people(world.seaId, { ids: ALL });
      life = { key, folk, crowd: new Crowd(world, folk.hiders, folk.ground) };
      life.crowd.show(world.dawnGoal > 0.5 ? ALL : AWAKE, true);
    }
    if (!life) return;
    life.crowd.show(world.dawnGoal > 0.5 ? ALL : AWAKE);
    life.folk.step(dt);
  }

  function start() {
    if (app.mode === 'titre') app.visit();
    if (app.mode !== 'ile') return;
    const { world, ui } = app;
    const { hour } = world;
    clear();
    const you = saved().keeper;
    app.mode = 'promenade';
    world.visit = null;
    world.visiting = 0;
    if (!hour) world.hour = 2; // la nuit, on n'y voit pas grand-chose : on part de jour, quitte à changer ensuite
    const folk = people(world.seaId, { you, ids: ALL.filter((id) => id !== you) });
    for (const o of folk.hiders) o.said = told[o.id] ?? 0;
    const walkers = new Walkers(world, folk);
    on = { folk, walkers, nap: world.nap, card: false, legs: new Legs(walkers.cam, (at, to) => ui.stick(at, to)) };
    world.nap = '';
    show();
    ui.hint(app.touch ? 'Pose le doigt et glisse pour marcher. Un second doigt tourne la tête.' : 'Les flèches pour marcher, ou la souris en glissant. Le bouton de droite tourne la tête.', 6500);
  }
  function show() {
    app.ui.walk(app.world.seaId, on.folk, app.world.hour);
  }
  function leave() {
    if (!on) return;
    on.walkers.drop();
    app.world.nap = on.nap;
    on = null;
    app.ui.hint('');
  }

  // À l'arrêt, on se tourne vers qui nous parle, et la caméra passe de côté pour qu'on voie les deux.
  function face(dt) {
    const { folk: { hero, talker }, walkers: { cam } } = on;
    if (hero.v > 0.3) return;
    const way = Math.atan2(talker.z - hero.z, talker.x - hero.x);
    hero.h += wrap(way - hero.h) * Math.min(1, dt * 7);
    if (cam.held) return;
    const off = wrap(cam.yaw - way);
    const want = Math.max(0.6, Math.min(1.2, Math.abs(off))) * (off < 0 ? -1 : 1);
    cam.yaw = wrap(cam.yaw + (want - off) * Math.min(1, dt * 2.4));
  }

  function handle(e) {
    const { folk, walkers } = on;
    const { ui, world } = app;
    if (e.type === 'pas') app.sound.event({ type: 'petit-pas' }, null);
    else if (e.type === 'dit') {
      told[e.id] = (told[e.id] ?? 0) + 1;
      ui.hint('');
      ui.speak(e.id, e.text);
      walkers.hop(e.id, 0.4);
      app.sound.event({ type: 'parle', who: e.id, n: Math.min(9, 3 + Math.round(e.text.length / 16)) }, null);
    } else if (e.type === 'tait') ui.speak(null);
    else if (e.type === 'lieu') {
      on.card = true;
      ui.sight(VILLAGE[world.seaId][e.i], e.i, folk.known.size === folk.places.length);
      app.sound.event({ type: 'compte-trois', n: 1 + (folk.known.size % 3) }, null);
    }
  }

  const actions = {
    promenade: start,
    'promenade-heure': () => {
      app.world.hour = (app.world.hour + 1) % 3;
      app.ui.walkHour(app.world.hour);
    },
    'promenade-fin': () => {
      leave();
      app.back();
    },
  };

  return {
    actions,
    leave() {
      leave();
      clear();
    },
    get busy() { return !!on; },
    get state() { return { on, life }; },
    step(dt) {
      if (!on || app.mode !== 'promenade') return pass(dt);
      const { folk, legs, walkers } = on;
      folk.step(dt, legs.step(dt));
      folk.takeEvents().forEach(handle);
      if (on.card && !folk.hush) {
        on.card = false;
        app.ui.sight(null);
      }
      const { talker } = folk;
      if (!talker) return;
      face(dt);
      app.ui.speakAt(app.world.project(talker.x, talker.z, talker.y + 1.5), Math.cos(Math.atan2(talker.z - walkers.cam.z, talker.x - walkers.cam.x) - walkers.cam.yaw) > -0.2);
    },
    grab(e) {
      if (!on) return false;
      on.legs.grab(e);
      return true;
    },
    drag(e) {
      if (!on) return false;
      on.legs.drag(e);
      return true;
    },
    drop(e) {
      if (!on) return false;
      on.legs.drop(e);
      return true;
    },
    key: (e, down = true) => !!on && on.legs.key(e, down),
    pad(p) {
      if (!on) return false;
      on.legs.pad(p);
      if (p.pause) actions['promenade-fin']();
      return true;
    },
  };
}
