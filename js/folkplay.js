// La vie sur l'île : les gardiens qu'on voit aller et venir de loin, et la promenade à pied parmi eux.
// Ce qu'ils font et ce qu'ils disent est dans folk.js, l'image dans seekview.js, les écrans dans folkui.js. `app` est le jeu (main.js).
import { Folk, NAMING } from './folk.js';
import { CREAM, GOLD } from './fx.js';
import { KEEPERS } from './keepers.js';
import { Crowd, Walkers } from './seekview.js';
import { Legs } from './legs.js';
import { VILLAGE, viewOf } from './village.js';
import { wrap } from './space.js';
import { paintNews } from './paint.js';
import { PER_ISLE } from './lost.js';
import { Treasure } from './trinkets.js';
import { save, saved } from './save.js';
import { makeSnow } from './snowplay.js';
import { snowy } from './snowman.js';
import { makeCarol } from './carolplay.js';
import { Group } from './group.js';
import { PHOTO } from './postcard.js';
import { writeCard } from './cardplay.js';
import { salvo, vigilAt } from './vigil.js';
import { isSleighNight } from './shots.js';

const ALL = Object.keys(KEEPERS);
const OUT = [...ALL, 'chat'];
const AWAKE = ['corbin', 'chat']; // la nuit, les autres dorment
const FLIGHT = 11; // secondes que met le traîneau à traverser le ciel
const CALM = 14; // secondes sans bouger avant que l'écran s'efface devant la vue

export function makeFolk(app) {
  let on = null; // la promenade : { folk, walkers, legs, nap, card, lost, ting, thanked }
  const told = {}; // où chacun en est de ce qu'il raconte, d'une promenade à l'autre
  const snow = makeSnow(app); // le bonhomme de neige
  const choir = makeCarol(app); // les voix du sapin
  let life = null; // ceux qu'on regarde de loin : { key, folk, crowd }

  function people(sea, more) {
    const { world } = app;
    const places = VILLAGE[sea].slice(0, world.built[sea]).map((_, i) => viewOf(sea, i));
    return new Folk({ sea, ground: app.ground(sea), places, feast: app.feast(), moment: app.moment(), cat: true, seed: 1 + Math.floor(Math.random() * 1e6), ...more });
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
      life = { key, folk, crowd: new Crowd(world, [...folk.hiders, folk.cat], folk.ground) };
      life.crowd.show(world.dawnGoal > 0.5 ? OUT : AWAKE, true);
    }
    if (!life) return;
    life.crowd.show(world.dawnGoal > 0.5 ? OUT : AWAKE);
    life.folk.step(dt);
  }

  // `sings` : c'est pour chanter au pied du sapin, de nuit.
  function start({ sings = false } = {}) {
    if (app.mode === 'titre') app.visit();
    if (app.mode !== 'ile') return;
    const { world, ui } = app;
    const { hour } = world;
    clear();
    const you = saved().keeper;
    if (!saved().seen.pied) {
      saved().seen.pied = true;
      save();
    }
    app.mode = 'promenade';
    world.visit = null;
    world.visiting = 0;
    if (sings || isSleighNight(app.now())) world.hour = 0; // le 24 au soir, c'est dans le noir que cela se passe
    else if (!hour) world.hour = 2; // la nuit, on n'y voit pas grand-chose : on part de jour, quitte à changer ensuite
    const folk = people(world.seaId, { you, ids: ALL.filter((id) => id !== you), done: sings ? null : saved().perdus[world.seaId] ?? 0 });
    for (const o of folk.hiders) o.said = told[o.id] ?? 0;
    const walkers = new Walkers(world, folk);
    on = { folk, walkers, nap: world.nap, card: false, lost: null, ting: 2, thanked: 0, still: 0, legs: new Legs(walkers.cam, (at, to) => ui.stick(at, to)) };
    world.nap = '';
    if (!sings) snow.begin(folk);
    walkers.more = (dt) => {
      on.lost?.draw(dt);
      snow.draw(dt);
      choir.draw(dt);
      lanterns(folk);
    };
    show();
    ui.hint(app.touch ? 'Pose le doigt et glisse pour marcher. Un second doigt tourne la tête.' : 'Les flèches pour marcher, ou la souris en glissant. Le bouton de droite tourne la tête. Espace prend une photo.', 7500);
    if (sings) choir.begin(folk, walkers);
  }
  function show() {
    app.ui.walk(app.world.seaId, on.folk, app.world.hour);
  }
  function leave() {
    if (!on) return;
    on.lost?.world.drop({ mesh: on.lost.mesh });
    on.walkers.drop();
    snow.end();
    choir.end();
    app.ui.paper()?.close();
    app.world.nap = on.nap;
    app.world.passing = null;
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

  // L'objet perdu du moment : son image, et son tintement quand on en est loin.
  function trail(dt) {
    const { folk, walkers: { cam } } = on;
    const { errand, hero } = folk;
    if (on.lost?.errand !== errand && on.lost) {
      on.lost.drop();
      on.lost = null;
    }
    if (on.thanked && (on.thanked = Math.max(0, on.thanked - dt)) === 0) app.ui.errand(null);
    if (!errand) return;
    on.lost ??= new Treasure(app.world, errand, hero);
    if (errand.held || folk.talker || (on.ting -= dt) > 0) return;
    on.ting = 3.4;
    const [dx, dz] = [errand.x - hero.x, errand.z - hero.z];
    app.sound.event({ type: 'tintement', near: Math.max(0.15, 1 - Math.hypot(dx, dz) / 16), x: Math.sin(Math.atan2(dz, dx) - cam.yaw) * 40 }, null);
  }

  function handle(e) {
    const { folk, walkers } = on;
    const { ui, world } = app;
    if (e.type === 'pas') app.sound.event({ type: 'petit-pas', snow: !!walkers.prints }, null);
    else if (e.type === 'dit') {
      told[e.id] = folk.hiders.find((o) => o.id === e.id).said;
      ui.hint('');
      ui.speak(e.id, e.text);
      walkers.hop(e.id, 0.4);
      app.sound.event({ type: 'parle', who: e.id, n: Math.min(9, 3 + Math.round(e.text.length / 16)) }, null);
    } else if (e.type === 'tait') ui.speak(null);
    else if (e.type === 'lieu') {
      on.card = true;
      ui.sight(VILLAGE[world.seaId][e.i], e.i, folk.known.size === folk.places.length);
      app.sound.event({ type: 'compte-trois', n: 1 + (folk.known.size % 3) }, null);
    } else if (e.type === 'miaou') {
      const p = world.project(e.x, e.z, folk.ground.high(e.x, e.z) + 0.8);
      ui.float('Miaou', p.x, p.y, 'nom');
      walkers.hop('chat', 0.3);
      app.sound.event({ type: 'miaou', x: 0 }, null);
      setTimeout(() => on?.folk === folk && app.sound.event({ type: 'ronron' }, null), 1500);
    } else if (e.type === 'cherche') ui.errand(e.errand);
    else if (e.type === 'ramasse') {
      ui.errand(e.errand);
      app.sound.event({ type: 'trouvaille' }, null);
      app.feel('trouve-la');
    } else if (e.type === 'rendu') {
      saved().perdus[world.seaId] = e.done;
      save();
      on.thanked = 6;
      ui.errandDone(e.done, PER_ISLE);
      walkers.hop(e.errand.id);
      app.sound.event({ type: 'bien-rendu' }, null);
      for (const p of paintNews(saved())) ui.toast(p);
    }
  }

  // La nuit, chacun a sa lanterne à la main, et la pose pour chanter ou pour la photo. Pas Corbin, qui luit tout seul.
  function lanterns({ hero, hiders, group, carol }) {
    const { world: w } = app;
    if (w.dawnGoal > 0.5) return;
    for (const o of [hero, ...hiders]) {
      if (o.id === 'corbin' || o.seat || (o === hero && (group || carol?.final))) continue;
      const [a, sway] = [o.h + 0.9, Math.sin(w.time * 5 + o.x * 3) * 0.04];
      const [x, y, z] = [o.x + Math.cos(a) * 0.42, o.y + 0.42 + sway, o.z + Math.sin(a) * 0.42];
      w.glow.put(x, y, z, 0.42, CREAM, 0.95);
      w.glow.put(x, y, z, 2.6 + sway * 4, GOLD, 0.34);
    }
  }
  // On ne touche plus à rien : la caméra recule et fait le tour, et les boutons s'effacent. Au premier pas, tout revient.
  function dream(dt) {
    const { folk, walkers } = on;
    const { calm } = walkers;
    on.still = folk.hero.v > 0.05 || folk.group || walkers.cam.held || choir.carol || app.ui.paper() ? 0 : on.still + dt;
    // On laisse finir qui parle ; ensuite, plus personne ne vient nous parler.
    if (on.still < CALM) walkers.calm = 0;
    else if (calm || !(folk.talker || on.card)) {
      walkers.calm = Math.min(1, calm + dt / 5);
      folk.hush = Math.max(folk.hush, 0.5);
    }
    if (!!calm === !!walkers.calm) return;
    app.ui.screen.classList.toggle('songeur', !calm);
    if (!calm) app.ui.hint('');
  }
  // À minuit, à Noël et au Nouvel an : on compte, la cloche sonne, et chacun crie la même chose sous les fusées.
  function midnight(dt) {
    const { folk, walkers } = on;
    const { cam } = walkers;
    const { world, ui, sound } = app;
    const vigil = vigilAt(app.now());
    walkers.sky = 0;
    if (!vigil) return void (on.eve = null);
    const { id, left, word, cry } = vigil;
    const eve = (on.eve ??= { left: 0, rocket: 0, cry: 0, cries: 0 });
    const before = eve.left;
    eve.left = left;
    if (left && left <= 10 && left !== before) {
      ui.hint(`Minuit dans ${left}`, 1400);
      folk.hush = Math.max(folk.hush, 1.5);
    }
    if (left) return;
    if (before) {
      world.hour = 0;
      ui.walkHour(0);
      ui.hint(word, 7000);
      sound.event({ type: 'carillon' }, null);
      if (id === 'an') sound.event({ type: 'an' }, null);
      folk.hush = Math.max(folk.hush, NAMING * 2);
      eve.cries = 16;
    }
    if (world.dawnGoal > 0.5) return;
    walkers.sky = eve.cries || walkers.calm ? 1 : 0.4;
    if ((eve.rocket -= dt) <= 0) {
      const [a, far] = [cam.yaw + (Math.random() - 0.5) * 1.1, 60 + Math.random() * 40];
      eve.rocket = salvo(world, id, [cam.x + Math.cos(a) * far, 9 + Math.random() * 26, cam.z + Math.sin(a) * far]);
    }
    if (!eve.cries || (eve.cry -= dt) > 0) return;
    eve.cry = 0.35 + Math.random() * 0.5;
    eve.cries--;
    const o = folk.hiders[eve.cries % folk.hiders.length];
    walkers.hop(o.id, 0.8);
    if (Math.cos(Math.atan2(o.z - cam.z, o.x - cam.x) - cam.yaw) < 0.5) return;
    const p = world.project(o.x, o.z, o.y + 1.7);
    ui.float(cry, p.x, p.y, 'nom');
  }
  // La nuit du 24, un traîneau passe au-dessus des toits, devant nous. On l'entend d'abord, et l'on lève la tête.
  function sleigh(dt) {
    const { folk, walkers } = on;
    const { cam } = walkers;
    const { world, ui, sound } = app;
    if (world.dawnGoal > 0.5 || !isSleighNight(app.now())) return void (world.passing = null);
    const ride = (on.ride ??= { wait: 9, t: 1, seen: false, sung: false, told: false });
    if (folk.carol?.final && !ride.sung) Object.assign(ride, { wait: 11, sung: true }); // il vient aussi écouter
    if (ride.t >= 1) {
      world.passing = null;
      if ((ride.wait -= dt) > 0 || folk.group || folk.talker) return;
      const side = Math.random() < 0.5 ? 1 : -1;
      Object.assign(ride, { wait: 70 + Math.random() * 50, t: 0, x: cam.x + Math.cos(cam.yaw) * 60, z: cam.z + Math.sin(cam.yaw) * 60, way: cam.yaw + (side * Math.PI) / 2 });
      sound.event({ type: 'traineau' }, null);
      if (!ride.seen && !folk.carol) ui.hint('Des grelots, là-haut.', 3500);
      ride.seen = true;
      if (!folk.carol) for (const o of folk.hiders) if (Math.random() < 0.6) walkers.hop(o.id, 0.5);
    }
    ride.t += dt / FLIGHT;
    if (ride.t >= 1 && !ride.told) {
      folk.awed = new Set(folk.hiders.map((o) => o.id));
      ride.told = true;
    }
    const [span, high] = world.w > world.h ? [150, 17] : [90, 21]; // un écran debout voit moins large, et plus haut
    const far = (ride.t - 0.5) * span;
    world.passing = { at: [ride.x + Math.cos(ride.way) * far, ride.z + Math.sin(ride.way) * far, high - 24 * (ride.t - 0.5) ** 2], way: ride.way };
    walkers.sky = Math.max(walkers.sky, 0.8);
  }
  // La photo de groupe : on compte, on ne bouge plus, et cela fait une carte postale.
  function pose(dt) {
    const { folk, walkers } = on;
    if (app.ui.paper()) folk.hush = Math.max(folk.hush, 1); // on ne parle pas derrière la carte
    const { group } = folk;
    if (!group) return;
    group.step(dt);
    for (const e of group.takeEvents()) {
      if (e.type === 'compte') {
        if (e.n === 3) walkers.admire({ x: folk.hero.x, y: folk.hero.y, z: folk.hero.z, h: group.front, back: group.back }, 6);
        if (e.n === 1) for (const o of folk.hiders) if (Math.random() < 0.3) walkers.hop(o.id, 0.45);
        app.ui.hint(e.n > 1 ? `On ne bouge plus… ${e.n}` : 'Le petit oiseau va sortir… 1', 1500);
        app.sound.event({ type: 'compte-trois', n: 4 - e.n }, null);
      } else {
        app.ui.hint('');
        if (e.type === 'clic') develop(folk, group);
        group.free();
      }
    }
  }
  function develop(folk, group) {
    const { world, sound } = app;
    sound.event({ type: 'obturateur', good: true }, null);
    app.feel('obturateur');
    const photo = world.snap(...PHOTO, group.lens(PHOTO[0] / PHOTO[1]));
    world.flash = 1;
    const { hero, hiders, cat } = folk;
    const near = (o) => Math.hypot(o.x - hero.x, o.z - hero.z) < 5;
    writeCard(app, photo, { words: hiders.every(near) ? `Les six gardiens du phare${near(cat) ? ', et le chat' : ''}` : `${KEEPERS[hero.id].name}, ${KEEPERS[hero.id].role}` });
  }

  const actions = {
    groupe: () => {
      if (!on || on.folk.group) return;
      const { folk, walkers } = on;
      const { carol } = choir;
      const group = new Group(folk, carol && { still: true, ...(carol.final && { front: carol.front, half: 2.9 }) });
      if (!group.room) return void app.ui.hint('Pas assez de recul par ici. Fais quelques pas.', 3000);
      if (!group.still) for (const o of [...folk.hiders, folk.cat]) walkers.hop(o.id, 0.4);
      if (!group.still) app.ui.hint('Tout le monde arrive. Reste où tu es.', 5000);
      app.sound.event({ type: 'compte-trois', n: 1 }, null);
    },
    promenade: () => start(),
    chorale: () => app.world.noel && start({ sings: true }),
    // Là où il y a de la neige : ici, au Cap à Noël, ou à la Banquise.
    bonhomme: () => {
      const { world, sound } = app;
      if (app.mode === 'titre' && !snowy(saved().sea, world.noel)) {
        saved().sea = world.noel ? 'cap' : 'glace';
        save();
        world.setSea(saved().sea, true);
        sound.scene('titre', saved().sea);
      }
      start();
      if (on) app.ui.hint('Une petite boule de neige brille quelque part. Va la pousser.', 6500);
    },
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
    get state() { return { on, life, snow: snow.work, carol: choir.carol }; },
    step(dt) {
      snow.stand();
      if (!on || app.mode !== 'promenade') return pass(dt);
      const { folk, legs, walkers } = on;
      folk.step(dt, choir.lead(legs.step(dt)));
      folk.takeEvents().forEach(handle);
      const made = snow.step(dt) ?? choir.step(dt);
      if (made) {
        on.card = true;
        folk.hush = NAMING;
        app.ui.hint('');
        app.ui.sight(made, -1);
        if (made.at) walkers.admire(made.at);
        for (const o of folk.hiders) walkers.hop(o.id, 0.8);
      }
      midnight(dt);
      sleigh(dt);
      pose(dt);
      dream(dt);
      trail(dt);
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
      on.still = 0;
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
    key(e, down = true) {
      if (!on) return false;
      on.still = 0;
      if (e.code !== 'Space') return on.legs.key(e, down);
      if (!down) return false;
      e.preventDefault();
      if (!e.repeat) actions.groupe();
      return true;
    },
    pad(p) {
      if (!on) return false;
      on.legs.pad(p);
      if (p.flash) actions.groupe();
      if (p.pause) actions['promenade-fin']();
      return true;
    },
  };
}
