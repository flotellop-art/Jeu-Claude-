// « Nuit claire » : dessiner les constellations d'un seul trait, avec la lumière du phare. Les règles sont dans asterism.js,
// l'image dans starview.js, les écrans dans starui.js. `app` est le jeu (main.js).
import { SEA_IDS, isOpen } from './seas.js';
import { SKY_IDS, Trace, aimed, chanceSky, seaOfSky, skyOf, solve } from './asterism.js';
import { StarSheet, advance, lookUp } from './starview.js';
import { STAR_SOUNDS } from './staraudio.js';
import { lightNow } from './paint.js';
import { mixSeed } from './rng.js';
import { save, saved } from './save.js';

const NO = {
  sens: ['La flèche montre le seul sens où l’on passe.', 'Pour l’instant, la flèche mauve va dans l’autre sens.'],
  ferme: ['Ce trait est fermé. Touche d’abord l’étoile rose.'],
};
const ARROWS = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' };
const DIRS = { gauche: [-1, 0], droite: [1, 0], haut: [0, -1], bas: [0, 1] };
const GRAB = 30; // à combien de pixels un doigt attrape une étoile

export function makeStargazer(app) {
  const $ = (q) => app.ui.screen.querySelector(q);
  let on = null; // la constellation en cours
  const tone = [];

  const ring = (name, ...args) => {
    const { sound } = app;
    if (sound.ctx) STAR_SOUNDS[name](sound, sound.ctx.currentTime, ...args);
  };
  const open = (id) => isOpen(seaOfSky(id), saved().seas);

  // --- Commencer et finir -------------------------------------------------------------------

  function begin(sky, sea, kind = 'carte') {
    const { world, ui, sound } = app;
    const first = app.mode !== 'etoiles';
    app.mode = 'etoiles';
    if (first) sound.scene('titre', sea);
    else if (sound.sea !== sea) sound.scene('titre', sea);
    world.nap = '';
    world.dawnGoal = 0;
    world.viewGoal = 0;
    if (world.seaId !== sea) world.setSea(sea, !first);
    const pairs = [];
    sky.jump.forEach((j, i) => j > i && pairs.push([i, j]));
    on = {
      sky, sea, kind, pairs, trace: new Trace(sky), t: 0, won: -1, run: [], heads: [null, null], finger: null, held: null, aim: -1, tip: -1, no: null, helped: false, asleep: true, calm: 0,
      best: solve(new Trace(sky)),
    };
    ui.sky(on);
    on.sheet = new StarSheet($('.firmament'));
    listen($('.firmament'));
    resize();
    welcome();
  }
  function resize(gently = false) {
    if (!on) return;
    const { world } = app;
    // Couché, la tour garde un peu plus de place : il n'y a pas de boutons dessous.
    const wide = world.w > world.h;
    lookUp(world, wide ? { foot: 0.95, lamp: 0.74 } : { foot: 0.85, lamp: 0.69 });
    on.sheet.fit($('.lucarne').getBoundingClientRect(), Math.min(2, devicePixelRatio || 1), gently);
  }
  function welcome() {
    const { seen, voute } = saved();
    if (!Object.keys(voute.faits).length && on.kind === 'carte') app.ui.hint(app.touch ? 'Pose le doigt sur une étoile et suis tous les traits, sans le lever.' : 'Clique sur une étoile, puis suis tous les traits sans lâcher.', 9000);
    else if (on.sky.across && !seen.reflet) {
      seen.reflet = true;
      app.ui.hint('Ta lumière a un reflet : vous tracez ensemble, chacun de son côté.', 7000);
    } else app.ui.hint('');
  }

  function finish() {
    const { sky, kind } = on;
    const { voute } = saved();
    on.won = 0;
    on.finger = on.held = null;
    on.aim = on.tip = -1;
    if (kind === 'carte') voute.faits[sky.id] = Math.max(voute.faits[sky.id] ?? 0, on.helped ? 1 : 2);
    else voute.hasard++;
    if (kind === 'jour') voute.jour = app.today();
    app.ui.hint('');
    const { seen } = saved();
    const first = kind === 'carte' && !seen.firmament;
    if (first) seen.firmament = true;
    const news = app.news;
    news.length = 0;
    app.reward();
    save();
    ring('ciel', sky.stars.map(([, y]) => y));
    app.feel('port');
    for (const s of sky.stars) on.sheet.burst(...on.sheet.spot(s), 5, 1.4);
    app.ui.skyDone(on, next(), news, first);
    resize(true);
  }
  // La suivante : dans la même mer, puis dans la prochaine ; d'abord celles qui manquent.
  function next() {
    if (on.kind !== 'carte') return null;
    const { faits } = saved().voute;
    const list = SKY_IDS.filter(open);
    const from = list.indexOf(on.sky.id);
    const turn = [...list.slice(from + 1), ...list.slice(0, from)];
    return turn.find((id) => !faits[id]) ?? turn[0];
  }
  function leave() {
    if (!on) return;
    on = null;
    app.world.gazing = false;
    app.world.visit = null;
    app.ui.hint('');
  }

  // --- Tracer --------------------------------------------------------------------------------------

  const spot = (i) => on.sheet.spot(on.sky.stars[i]);
  function starAt(x, y, reach = GRAB, share = 0.075) {
    let best = -1;
    let near = Math.max(reach, on.sheet.size * share);
    on.sky.stars.forEach((_, i) => {
      const [sx, sy] = spot(i);
      const d = Math.hypot(sx - x, sy - y);
      if (d < near) [near, best] = [d, i];
    });
    return best;
  }
  const mirrored = (p) => (on.sky.across ? [100 - p[0], p[1]] : null);
  function settle() {
    const { trace, sky } = on;
    const p = trace.at >= 0 ? sky.stars[trace.at] : null;
    on.heads = p ? [p, mirrored(p)] : [null, null];
  }

  function start(i) {
    const { trace, sky } = on;
    while (trace.at >= 0) trace.back();
    trace.begin(i);
    on.run = [];
    on.asleep = false;
    on.tip = on.aim = -1;
    settle();
    ring('etoile', sky.stars[i][1]);
    on.sheet.burst(...spot(i), 6);
    refresh();
  }
  // Va jusqu'à une voisine, si un trait y mène encore. Dit s'il s'est passé quelque chose.
  function go(to) {
    const { trace, sky } = on;
    const ways = trace.around().filter((w) => w.to === to);
    const way = ways.find((w) => !w.no);
    if (!way) {
      const [last] = trace.past.slice(-1);
      // Revenir sur ses pas, c'est effacer.
      if (last && (last.from === to || last.to === to) && ways.every((w) => w.no === 'fait')) {
        if (last.from !== to) return false;
        undo();
        return true;
      }
      const shut = ways.find((w) => w.no !== 'fait');
      if (shut) refuse(shut);
      return false;
    }
    const shut = sky.lines.filter((l) => !trace.open(l)).length;
    const from = trace.at;
    const land = trace.go(way);
    const run = { line: way.line, from: sky.stars[from], to: sky.stars[to], now: sky.stars[from], k: 0, star: to, land };
    on.run.push(run);
    if (sky.across) {
      const l = sky.lines[way.line];
      on.run.at(-1).mate = { line: l.twin, from: mirrored(run.from), to: mirrored(run.to), now: mirrored(run.from) };
    }
    on.tip = on.aim = -1;
    on.calm = 0;
    app.feel('justesse');
    if (sky.lines.filter((l) => !trace.open(l)).length < shut) ring('ouvre');
    refresh();
    if (!trace.done && !trace.ways().length) stuck();
    return true;
  }
  function refuse({ line, no }) {
    if (on.no?.line === line && on.t - on.no.t < 0.6) return;
    on.no = { line, t: on.t };
    ring('non');
    const { trace, sky } = on;
    const due = trace.steps + 1;
    app.ui.hint(no === 'heure' ? `Le trait numéro ${due} doit arriver sur l’étoile ${due}.` : NO[no][no === 'sens' && sky.lines[line].turn ? 1 : 0], 3600);
  }
  function stuck() {
    app.ui.hint(app.touch ? 'Plus de chemin par là. Reviens sur tes pas, ou touche Défaire.' : 'Plus de chemin par là. Reviens sur tes pas, ou clique sur Défaire.', 5000);
    $('[data-do="ciel-defaire"]')?.classList.add('appel');
  }
  function undo() {
    if (!on || on.won >= 0 || on.trace.at < 0) return;
    on.trace.back();
    on.run = [];
    on.tip = on.aim = -1;
    if (on.trace.at < 0) on.asleep = true;
    settle();
    ring('retour');
    app.ui.hint('');
    refresh();
  }
  // Un coup de pouce : l'étoile suivante. Si l'on s'est trompé plus tôt, on revient d'abord jusque-là.
  function help() {
    if (!on || on.won >= 0 || on.trace.done) return;
    const { trace } = on;
    on.helped = true;
    let back = 0;
    let way = trace.at < 0 ? on.best : solve(trace);
    while (!way && trace.at >= 0) {
      trace.back();
      back++;
      way = trace.at < 0 ? on.best : solve(trace);
    }
    on.run = [];
    settle();
    on.asleep = trace.at < 0;
    on.tip = trace.at < 0 ? way.start : way.path[0].to;
    on.calm = 0;
    ring('indice');
    app.ui.hint(trace.at < 0 ? (back ? 'Il faut partir d’une autre étoile : celle-ci.' : 'Pars de cette étoile.') : back ? `On s’était trompé avant. Je reviens ${back > 1 ? `de ${back} traits` : 'd’un trait'}, et c’est par là.` : 'C’est par là.', 5000);
    refresh();
  }
  function refresh() {
    const undoing = $('[data-do="ciel-defaire"]');
    undoing.disabled = on.trace.at < 0;
    undoing.classList.remove('appel');
    app.ui.skyCount(on.trace);
  }

  // --- Le doigt, la souris, le clavier et la manette ---------------------------------------------------

  function listen(canvas) {
    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (!on || on.won >= 0 || !e.isPrimary || e.button) return;
      const p = local(e);
      canvas.setPointerCapture?.(e.pointerId);
      on.held = p;
      on.aim = -1;
      const i = starAt(...p);
      if (i < 0) return;
      const { trace } = on;
      if (trace.at < 0 || (!trace.steps && i !== trace.at && !trace.around().some((w) => w.to === i))) start(i);
      else if (i !== trace.at) go(i);
      on.finger = p;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!on?.held || !e.isPrimary) return;
      const p = local(e);
      follow(on.held, p);
      if (on?.held) on.held = on.finger = p;
    });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => {
      if (on && e.isPrimary) on.held = on.finger = null;
    });
  }
  // Le doigt est passé de `a` à `b` : les étoiles sur sa route sont prises dans l'ordre, même d'un geste vif.
  function follow(a, b) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(long / 10));
    for (let k = 1; k <= steps; k++) {
      const i = starAt(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps, 14, 0.05);
      if (i < 0 || on.won >= 0) {
        on.last = -1;
        continue;
      }
      if (on.trace.at < 0) start(i);
      else if (i !== on.trace.at && i !== on.last) go(i);
      on.last = i; // une étoile ne répond qu'une fois tant que le doigt y reste
    }
  }

  // Au clavier et à la manette : une flèche vise l'étoile la plus proche dans cette direction, Entrée y va.
  function point(way) {
    const { trace, sky } = on;
    const from = trace.at >= 0 ? trace.at : on.aim;
    const list = trace.at >= 0 ? trace.around().filter((w) => w.no !== 'fait').map((w) => w.to) : null;
    if (from < 0) return void (on.aim = nearest(50, 50));
    on.aim = aimed(sky.stars, from, DIRS[way], list, on.aim);
  }
  const nearest = (x, y) => on.sky.stars.reduce((best, s, i, all) => (Math.hypot(s[0] - x, s[1] - y) < Math.hypot(all[best][0] - x, all[best][1] - y) ? i : best), 0);
  function press() {
    if (on.aim < 0) return point('haut');
    if (on.trace.at < 0) start(on.aim);
    else go(on.aim);
  }
  function key(e) {
    if (!on || on.won >= 0) return false;
    const way = ARROWS[e.code];
    const { activeElement: held } = document;
    if (way) {
      if (app.ui.screen.contains(held)) held.blur();
      point(way);
    } else if ((e.code === 'Enter' || e.code === 'Space') && !app.ui.screen.contains(held)) press();
    else if (e.code === 'Backspace') undo();
    else if (e.code === 'KeyH') help();
    else return false;
    e.preventDefault();
    return true;
  }
  function pad(p) {
    if (!on || on.won >= 0) return false;
    if (p.step) point(p.step);
    if (p.ok) press();
    else if (p.back) on.trace.at < 0 ? actions.voutes() : undo();
    else if (p.left || p.right) help();
    else if (p.pause) actions.voutes();
    return true;
  }

  // --- La page des constellations, et le temps qui passe --------------------------------------------------

  const daySky = () => chanceSky(mixSeed(Number(app.today().replaceAll('-', '')), 77), 2);
  const actions = {
    voutes: (id) => {
      const from = on?.kind === 'carte' ? on.sky.id : id;
      const was = !!on;
      leave();
      if (was) app.rest();
      app.ui.skies(saved(), app.today());
      if (from) $(`[data-arg="${from}"]`)?.scrollIntoView({ block: 'center' });
    },
    constellation: (id) => begin(skyOf(id), seaOfSky(id)),
    'ciel-hasard': (size) => {
      const seed = (Math.random() * 2 ** 32) >>> 0;
      const seas = SEA_IDS.filter((id) => isOpen(id, saved().seas));
      begin(chanceSky(seed, Number(size)), seas[seed % seas.length], 'hasard');
    },
    'ciel-jour': () => {
      const seas = SEA_IDS.filter((id) => isOpen(id, saved().seas));
      begin(daySky(), seas[Number(app.today().replaceAll('-', '')) % seas.length], 'jour');
    },
    'ciel-defaire': undo,
    'ciel-indice': help,
    'ciel-effacer': () => {
      if (on.trace.at < 0) return;
      while (on.trace.at >= 0) on.trace.back();
      on.asleep = true;
      on.run = [];
      on.tip = on.aim = -1;
      settle();
      ring('retour');
      app.ui.hint('');
      refresh();
    },
  };

  return {
    actions, key, pad, resize, leave,
    get busy() { return Boolean(on) && app.mode === 'etoiles'; },
    get state() { return on; },
    back() {
      if (app.mode !== 'etoiles') return false;
      actions.voutes();
      return true;
    },
    step(dt) {
      if (!on || app.mode !== 'etoiles') return;
      const { world } = app;
      on.t += dt;
      on.calm += dt;
      if (on.won >= 0) on.won += dt;
      const done = advance(on.run, dt);
      const [now] = on.run;
      if (now) {
        on.heads = [now.now, mirrored(now.now)];
        if (now.mate) now.mate.now = mirrored(now.now);
      }
      if (done) {
        const { stars } = on.sky;
        ring('etoile', stars[done.star][1]);
        on.sheet.burst(...spot(done.star), 5);
        if (done.land !== done.star) {
          ring('saut', stars[done.land][1]);
          on.sheet.burst(...spot(done.land), 9);
        }
        if (!on.run.length) {
          settle();
          if (on.trace.done) finish();
        }
      }
      // Personne n'a touché au ciel depuis un moment.
      if (on.calm > 25 && on.won < 0 && !on.nudged) {
        on.nudged = true;
        app.ui.hint('Un indice ? L’étoile suivante s’allume quand tu touches « Indice ».', 6000);
      }
      const lamp = world.project(0, 0, world.lampHeight);
      if (on.sheet.w !== world.w || on.sheet.h !== world.h) resize(on.won >= 0);
      on.sheet.draw(on, [lamp.x, lamp.y], lightNow(world.light, world.time, tone), dt);
    },
  };
}
