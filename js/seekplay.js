// « Cache-cache », côté main : marcher au doigt, au clavier ou à la manette, et suivre les rires.
// Les règles sont dans seek.js, le sol dans ground.js, l'image dans seekview.js, les écrans dans seekui.js. `app` est le jeu (main.js).
import { morning } from './daylight.js';
import { Ground } from './ground.js';
import { HIDERS, Seek } from './seek.js';
import { SEA_IDS, isOpen } from './seas.js';
import { VILLAGE, viewOf } from './village.js';
import { Walkers } from './seekview.js';
import { KEEPERS } from './keepers.js';
import { SPEED } from './gamepad.js';
import { wrap } from './space.js';
import { lower, of } from './text.js';
import { save, saved } from './save.js';

const REACH = 58; // pixels : le manche poussé à fond
const LAUGH = 1.9; // secondes à l'écran
const PARADE = 2.6; // secondes pour les voir sauter de joie

export function makeSeek(app) {
  let on = null; // { sea, game, walkers, stick, turn, keys, laughs, end, over, lesson }
  let last = null; // le sol de la dernière île : { key, ground }

  function groundOf(sea) {
    const { world } = app;
    const { festive } = world;
    const built = world.built[sea];
    const key = `${sea} ${built} ${festive.id} ${festive.year}`;
    if (last?.key !== key) last = { key, ground: new Ground(sea, built, festive.meshes[0]?.geometry) };
    return last.ground;
  }
  const heard = (type, more) => app.sound.event({ type, ...more }, null);
  // De quel côté et à quelle distance, vu d'ici.
  function aside({ x, z }) {
    const { hero } = on.game;
    return { turn: wrap(Math.atan2(z - hero.z, x - hero.x) - on.walkers.cam.yaw), far: Math.hypot(x - hero.x, z - hero.z) };
  }

  function start(sea) {
    const { world, ui } = app;
    const again = !!on;
    if (on) on.walkers.drop();
    app.mode = 'cache';
    world.clear();
    world.setSea(sea, true);
    world.visit = null;
    world.visiting = world.view = world.viewGoal = 0;
    world.nap = '';
    world.dawnGoal = world.dawn = 1;
    world.noon = 0;
    world.daylight = morning(0.35);
    const game = new Seek({ sea, ground: groundOf(sea), you: saved().keeper, seed: 1 + Math.floor(Math.random() * 1e6) });
    on = { sea, game, walkers: new Walkers(world, game), stick: null, turn: null, keys: new Set(), laughs: [], end: 0, over: false, lesson: !Object.keys(saved().cache).length };
    if (!saved().seen.cache) {
      saved().seen.cache = true;
      save();
    }
    ui.seekHud(game.hiders.map((o) => o.id));
    app.sound.scene('aube', sea);
    if (again) app.canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 500);
  }

  // Où il se cachait, en toutes lettres.
  function whereabouts({ x, z }) {
    const near = VILLAGE[on.sea].slice(0, app.world.built[on.sea]).map((v, i) => ({ name: v.name, d: Math.hypot(viewOf(on.sea, i).x - x, viewOf(on.sea, i).z - z) })).sort((a, b) => a.d - b.d)[0];
    if (near?.d < 3.4) return `près ${of(lower(near.name))}`;
    if (z > 12) return 'sur la jetée';
    const d = Math.hypot(x, z);
    return d < 5.4 ? (z < 0 ? 'derrière la tour' : 'au pied de la tour') : d > 8.6 ? 'tout au bord de l’eau' : 'dans l’herbe, à plat ventre';
  }

  function finish() {
    const { game, sea } = on;
    const { cache } = saved();
    on.over = true;
    app.ui.hint('');
    const old = cache[sea];
    const better = game.won && (!old || game.time < old);
    if (better) cache[sea] = Math.round(game.time * 10) / 10;
    save();
    const feats = app.news;
    feats.length = 0;
    app.reward();
    const open = SEA_IDS.filter((id) => isOpen(id, saved().seas));
    const next = open[(open.indexOf(sea) + 1) % open.length];
    app.ui.seekEnd({
      sea, won: game.won, time: game.time, stars: game.stars, better, record: cache[sea], next: next === sea ? null : next, feats,
      lost: game.hiders.filter((o) => o.state !== 'suit').map((o) => ({ id: o.id, where: whereabouts(o) })),
    });
  }

  function leave() {
    if (!on) return;
    on.walkers.drop();
    on = null;
    app.ui.hint('');
    const { world } = app;
    world.clear();
    world.setSea(saved().sea, true);
    world.hour = 0;
    app.mode = 'titre';
    app.sound.scene('titre', saved().sea);
  }

  function handle(e) {
    const { game, walkers } = on;
    const { ui } = app;
    if (e.type === 'compte') {
      ui.seekCount(String(4 - e.left));
      heard('compte-trois', { n: 4 - e.left });
    } else if (e.type === 'pret') {
      ui.seekCount('J’arrive !');
      setTimeout(() => on?.game === game && ui.seekCount(''), 900);
      heard('compte-trois', { n: 4 });
      if (on.lesson) ui.hint(app.touch ? 'Pose le doigt et glisse pour marcher. Tends l’oreille : ils pouffent.' : 'Les flèches pour marcher, ou la souris en glissant. Tends l’oreille : ils pouffent.', 6500);
    } else if (e.type === 'pas') heard('petit-pas');
    else if (e.type === 'trouve') {
      ui.seekFound(e.id, game.found);
      walkers.hop(e.id);
      const p = app.world.project(e.x, e.z, game.ground.high(e.x, e.z) + 1.5);
      ui.float(e.left ? `${KEEPERS[e.id].name} !` : 'Le dernier !', p.x, p.y, 'or');
      on.laughs = on.laughs.filter((o) => o.id !== e.id);
      heard('trouve-la', { n: game.found });
      app.feel('trouve-la');
    } else if (e.type === 'rire' || e.type === 'filou') {
      const { turn, far } = aside(e);
      const near = Math.max(0, 1 - far / 16);
      on.laughs = [...on.laughs.filter((o) => o.id !== e.id), { id: e.id, key: `${e.id}${game.time}`, text: e.type === 'rire' ? 'Hi hi !' : 'Zou !', near, t: LAUGH }];
      heard(e.type === 'rire' ? 'pouffe' : 'zou', { who: e.id, near, x: Math.sin(turn) * 40 });
      if (e.type === 'filou' && !on.told) {
        on.told = true;
        ui.hint(`${KEEPERS[e.id].name} change de cachette !`, 3500);
      }
    } else if (e.type === 'fini') {
      on.end = PARADE;
      on.stick = null;
      ui.seekStick(null);
      ui.hint('');
      app.sound.scene(e.won ? 'gagne' : 'aube', on.sea);
      ui.seekCount(e.won ? 'Tous trouvés !' : 'Temps écoulé');
      heard(e.won ? 'tous-la' : 'sifflet-fin');
      app.feel('trouve-la');
      if (e.won) game.hiders.forEach((o) => walkers.hop(o.id));
    }
  }
  // Un rire se montre au-dessus des toits, ou au bord de l'image quand il vient d'ailleurs.
  function laughs(dt) {
    const { world, ui } = app;
    for (const o of on.laughs) o.t -= dt;
    on.laughs = on.laughs.filter((o) => o.t > 0);
    ui.seekLaughs(on.laughs.map((o) => {
      const who = on.game.hiders.find((q) => q.id === o.id);
      const { turn } = aside(who);
      const p = Math.abs(turn) < 1.2 && world.project(who.x, who.z, who.y + 1.5);
      const rim = 54;
      if (p && p.x > rim && p.x < world.w - rim) return { ...o, x: p.x, y: Math.max(124, Math.min(world.h - 60, p.y)), side: 0 };
      return { ...o, x: turn < 0 ? 14 : world.w - 14, y: world.h * 0.36 + 40 * HIDERS.indexOf(o.id), side: Math.sign(turn) || 1 };
    }));
  }

  const FLY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  const TURN = { KeyQ: -1, KeyE: 1 };
  const spin = (a) => (on.walkers.cam.yaw = wrap(on.walkers.cam.yaw + a));

  // De l'écran à l'île : pousser vers le haut, c'est aller droit devant la caméra.
  function wish() {
    const keys = [...on.keys].filter((k) => FLY[k]).reduce(([x, y], k) => [x + FLY[k][0], y + FLY[k][1]], [0, 0]);
    let [x, y] = keys[0] || keys[1] ? keys : on.pad ?? on.stick?.push ?? [0, 0];
    const long = Math.hypot(x, y);
    if (long > 1) [x, y] = [x / long, y / long];
    const { yaw } = on.walkers.cam;
    return { x: -y * Math.cos(yaw) - x * Math.sin(yaw), z: -y * Math.sin(yaw) + x * Math.cos(yaw) };
  }

  const actions = {
    cache: () => {
      leave();
      if (app.mode !== 'titre') app.home(); // on vient de la promenade sur l'île
      app.ui.seekHome(saved(), saved().sea);
    },
    'cache-partir': start,
    'cache-fin': () => on && !on.over && actions.cache(),
  };

  return {
    actions,
    leave,
    get busy() { return !!on && !on.over; },
    step(dt) {
      if (!on || app.mode !== 'cache') return;
      const { game } = on;
      for (const k of on.keys) if (TURN[k]) spin(TURN[k] * 2.2 * dt);
      if (on.look) spin(on.look * 2.4 * dt);
      game.step(dt * (app.calm ? 0.85 : 1), wish());
      game.takeEvents().forEach(handle);
      if (on.over) {
        if (Math.random() < dt * 0.9) on.walkers.hop(game.hiders[Math.floor(Math.random() * game.hiders.length)].id);
        return;
      }
      app.ui.seekTime(game.time);
      laughs(dt);
      if (on.end && (on.end -= dt) <= 0) finish();
    },
    grab(e) {
      if (!on) return false;
      if (on.over || on.end) return true;
      e.target.setPointerCapture?.(e.pointerId);
      // Le premier doigt marche, le second tourne la tête. À la souris, c'est le bouton de droite.
      if (on.stick || e.button === 2) on.turn = { id: e.pointerId, x: e.clientX };
      else on.stick = { id: e.pointerId, at: [e.clientX, e.clientY], push: [0, 0] };
      on.walkers.cam.held = !!on.turn;
      return true;
    },
    drag(e) {
      if (!on) return false;
      const { stick, turn } = on;
      if (turn?.id === e.pointerId) {
        spin((e.clientX - turn.x) * 0.0062);
        turn.x = e.clientX;
      } else if (stick?.id === e.pointerId) {
        let [x, y] = [e.clientX - stick.at[0], e.clientY - stick.at[1]];
        const long = Math.hypot(x, y);
        // Trop loin, le manche suit le doigt : on peut repartir dans l'autre sens sans tout refaire.
        if (long > REACH) {
          const k = 1 - REACH / long;
          stick.at = [stick.at[0] + x * k, stick.at[1] + y * k];
          [x, y] = [x - x * k, y - y * k];
        }
        stick.push = long < 7 ? [0, 0] : [x / REACH, y / REACH];
        app.ui.seekStick(stick.at, [x, y]);
      }
      return true;
    },
    drop(e) {
      if (!on) return false;
      if (on.stick?.id === e.pointerId) {
        on.stick = null;
        app.ui.seekStick(null);
      }
      if (on.turn?.id === e.pointerId) on.turn = null;
      on.walkers.cam.held = !!on.turn;
      return true;
    },
    key(e, down = true) {
      if (!on || on.over) return false;
      if (!down) return on.keys.delete(e.code);
      if (!FLY[e.code] && !TURN[e.code]) return false;
      on.keys.add(e.code);
      e.preventDefault();
      return true;
    },
    pad(p) {
      if (!on || on.over) return false;
      const aim = p.aim.map((v) => v / SPEED);
      on.pad = Math.hypot(...aim) > 0.15 ? aim : null;
      on.look = p.look[0];
      if (p.pause) actions['cache-fin']();
      return true;
    },
    // « Retour » : on abandonne la partie.
    back() {
      if (!on || on.over) return false;
      actions.cache();
      return true;
    },
  };
}
