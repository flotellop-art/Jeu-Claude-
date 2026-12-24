// « La fenêtre » : l'île à l'heure qu'il est, filmée toute seule, à laisser allumée sur une tablette ou une télé.
// Les prises de vue sont dans shots.js, le soleil et la lune dans daylight.js. `app` est le jeu (main.js).
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { lightAt, momentOf, moonAt, sunAt, towards } from './daylight.js';
import { Stroll, isSleighNight, traffic } from './shots.js';
import { litOf, moonName, phaseAt } from './moon.js';
import { firework } from './galas.js';
import { onlyWakes } from './bedside.js';
import { save, saved } from './save.js';

const GOLDS = [[1, 0.8, 0.35], [1, 0.95, 0.85], [1, 0.45, 0.32]];
const ALONE = 7; // secondes sans un geste avant que les boutons s'effacent
const HIGHEST = 32; // la lune ne monte pas plus haut dans l'image, pour rester près de la tour

// Les réglages de la fenêtre, et ce que dit chaque bouton.
export const CHOICES = {
  ciel: { ici: 'Ciel : l’heure d’ici', nuit: 'Ciel : toujours la nuit', jour: 'Ciel : toujours le jour' },
  son: { musique: 'Son : la musique', mer: 'Son : la mer seule', rien: 'Son : rien' },
  mer: { toutes: 'Mers : l’une après l’autre', une: 'Mers : rester ici' },
  heure: { oui: 'Horloge : affichée', non: 'Horloge : cachée' },
};
export const choiceOf = (vue, key) => (Object.hasOwn(CHOICES[key], vue?.[key]) ? vue[key] : Object.keys(CHOICES[key])[0]);
const after = (list, id) => list[(list.indexOf(id) + 1) % list.length];

// Ce que dit le ciel à cette heure : la lumière, la place du soleil et de la lune, et leur nom.
export function skyAt(date, choice = 'ici') {
  const phase = phaseAt(date.getTime());
  const sun = sunAt(date);
  const moon = moonAt(date, phase);
  const up = moon.height;
  const light = choice === 'nuit' ? { dawn: 0, noon: 0 } : choice === 'jour' ? { dawn: 1, noon: 1 } : lightAt(sun.height);
  // Le jour qu'on a demandé garde le soleil d'un milieu de matinée quand il est couché.
  const high = choice === 'jour' && sun.height < 10 ? [-0.62, 0.42, -0.66] : towards(sun);
  const night = light.dawn < 0.4;
  const names = [choice === 'ici' ? momentOf(sun.height, date) : choice === 'nuit' ? 'Nuit' : 'Plein jour'];
  if (night && litOf(phase) > 0.02) names.push(moonName(phase).toLowerCase());
  return { ...light, sun: high, moon: towards({ ...moon, height: up > 0 ? HIGHEST * (1 - Math.exp(-up / HIGHEST)) : up }), name: names.join(', ') };
}
export const clockOf = (d) => `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
// Les deux minuits où l'on veille. La dernière minute se compte, et l'on fête la suite.
const VIGILS = { '11-25': { id: 'noel', word: () => 'Joyeux Noël !' }, '0-1': { id: 'an', word: (d) => `Bonne année ${d.getFullYear()} !` } };
const PARTY = 4; // minutes de feu d'artifice
export function vigilAt(date) {
  const tomorrow = new Date(date.getTime() + 60_000);
  const v = VIGILS[`${tomorrow.getMonth()}-${tomorrow.getDate()}`];
  if (!v) return null;
  if (date.getDate() !== tomorrow.getDate()) return { id: v.id, left: 60 - date.getSeconds(), word: '' };
  return !date.getHours() && date.getMinutes() < PARTY ? { id: v.id, left: 0, word: v.word(date) } : null;
}
const dayOf = (d) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);

export function makeOutlook(app) {
  let on = null; // la fenêtre ouverte : { stroll, alone, away, tick, hour, air }
  const vue = () => saved().settings.vue;
  const pick = (key) => choiceOf(vue(), key);

  function open() {
    if (on) return;
    const { world } = app;
    app.mode = 'fenetre';
    world.nap = '';
    world.traffic = traffic;
    if (!saved().seen.fenetre) {
      saved().seen.fenetre = true;
      save();
    }
    const date = app.now();
    look(date);
    // On arrive tout de suite à la bonne heure, sans voir le jour se lever d'un coup.
    [world.dawn, world.noon] = [world.dawnGoal, world.daylight.noon];
    world.hangMoon(1, 1);
    on = { alone: 0, away: false, tick: 0, rocket: 0, hour: date.getHours(), air: '', side: false };
    on.stroll = new Stroll(world, { seed: date.getTime() % 1e6, eve: isSleighNight(date), next: nextSea });
    app.canvas.style.transition = 'none';
    listen();
    show();
    app.ui.hint(app.touch ? 'Touche l’image pour changer de vue.' : 'Clique sur l’image pour changer de vue.', 5000);
  }
  function look(date) {
    const sky = skyAt(date, pick('ciel'));
    app.world.daylight = sky;
    app.world.dawnGoal = sky.dawn;
    return sky;
  }
  // La mer suivante, au hasard parmi celles qu'on a ouvertes.
  function nextSea(asked) {
    if (!asked && pick('mer') === 'une') return null;
    const seas = SEA_IDS.filter((id) => isOpen(id, saved().seas));
    const sea = asked ? after(seas, app.world.seaId) : seas.filter((id) => id !== app.world.seaId)[Math.floor(Math.random() * (seas.length - 1))];
    if (!sea || sea === app.world.seaId) return null;
    on.side = !on.side;
    on.air = '';
    return sea;
  }

  function listen() {
    const s = saved().settings;
    const son = pick('son');
    app.sound.levels({ ...s, son: s.son && son !== 'rien', musique: s.musique && son === 'musique' });
  }
  // L'air du jour quand le soleil se lève ou se couche, celui de la nuit sinon.
  function tune() {
    const { world, sound } = app;
    const air = `${world.dawnGoal > 0.5 && world.daylight.noon < 0.5 ? 'aube' : 'titre'} ${world.seaId}`;
    if (air === on.air) return;
    on.air = air;
    sound.scene(...air.split(' '));
    listen();
  }

  function show() {
    const button = (key) => `<button class="fin" data-do="fenetre-${key}">${CHOICES[key][pick(key)]}</button>`;
    const many = SEA_IDS.filter((id) => isOpen(id, saved().seas)).length > 1;
    app.ui.show('guet', `<nav aria-label="La fenêtre">${many ? '<button class="fin" data-do="fenetre-voyage">Changer de mer</button>' : ''}${button('ciel')}${button('son')}${many ? button('mer') : ''}${button('heure')}${app.canFull() ? '<button class="fin" data-do="fenetre-plein">Plein écran</button>' : ''}<button class="fin clos" data-do="fenetre-fin" data-retour>Fermer</button></nav>
      <p class="cadran" id="cadran"><b id="guet-heure"></b><span id="guet-jour"></span><small id="guet-ici"></small></p>`);
    app.ui.last = {};
    wear();
    tell(app.now());
  }
  function wear() {
    const { classList } = app.ui.screen;
    classList.toggle('repos', on.away);
    classList.toggle('sans-heure', pick('heure') === 'non');
    classList.toggle('a-droite', on.side);
  }
  function tell(date) {
    const { left, word } = vigilAt(date) ?? {};
    app.ui.set('guet-heure', left && left <= 10 ? String(left) : clockOf(date));
    app.ui.set('guet-jour', word || dayOf(date));
    app.ui.set('guet-ici', `${app.world.daylight.name} · ${SEAS[app.world.seaId].name}`);
  }
  // Une heure sonne à la cloche du port, sauf pendant qu'on dort. À minuit, le 25 décembre et le 1er janvier, elle carillonne.
  function strike(date) {
    const hour = date.getHours();
    if (hour === on.hour) return;
    on.hour = hour;
    const vigil = vigilAt(date);
    if (vigil) {
      app.sound.event({ type: 'carillon' });
      if (vigil.id === 'an') app.sound.event({ type: 'an' });
    } else if (hour > 7 && hour < 23) app.sound.event({ type: 'cloche', id: hour });
    on.stroll.eve = isSleighNight(date);
  }

  // Au douzième coup, des fusées derrière l'île : à pleines brassées pour l'an neuf, une à une et dorées pour Noël.
  function party(dt, { id, left }) {
    on.stroll.vigil = true;
    on.stroll.ask('veille');
    if (left || (on.rocket -= dt) > 0) return;
    on.rocket = id === 'an' ? 0.15 + Math.random() * 0.7 : 1.1 + Math.random() * 1.8;
    const { x, z } = app.world.camera.position;
    const a = Math.atan2(-z, -x) + (Math.random() - 0.5) * 2.2;
    const far = 10 + Math.random() * 45;
    firework(app.world, id === 'an' ? undefined : GOLDS[Math.floor(Math.random() * GOLDS.length)], [Math.cos(a) * far, 30 + Math.random() * 26, Math.sin(a) * far], id === 'an' ? 1.6 + Math.random() : 1.8);
  }

  function stir() {
    if (!on || app.mode !== 'fenetre') return false;
    on.alone = 0;
    if (!on.away) return false;
    on.away = false;
    wear();
    return true;
  }
  onlyWakes(() => !!on && app.mode === 'fenetre', stir);

  function turn(key) {
    saved().settings.vue = { ...vue(), [key]: after(Object.keys(CHOICES[key]), pick(key)) };
    save();
    if (key === 'son') listen();
    if (key === 'ciel') look(app.now());
    show();
  }
  const actions = {
    fenetre: open,
    'fenetre-ciel': () => turn('ciel'),
    'fenetre-son': () => turn('son'),
    'fenetre-mer': () => turn('mer'),
    'fenetre-heure': () => turn('heure'),
    'fenetre-voyage': () => on.stroll.hurry(true),
    'fenetre-plein': () => app.full(),
    'fenetre-fin': () => app.rest(),
  };

  return {
    actions,
    stir,
    get busy() { return !!on; },
    get stroll() { return on?.stroll; },
    // Un doigt sur l'image : une autre vue.
    tap: () => on?.stroll.hurry(),
    back() {
      if (!on) return false;
      app.rest();
      return true;
    },
    step(dt) {
      if (!on) return;
      on.stroll.step(dt);
      const { fade } = on.stroll;
      if (fade !== on.fade) app.canvas.style.opacity = (on.fade = fade) === 1 ? '' : fade.toFixed(3);
      if ((on.alone += dt) > ALONE && !on.away) {
        on.away = true;
        document.activeElement?.blur?.();
        wear();
      }
      if (fade < 0.1) wear(); // l'horloge change de côté dans le noir
      tune();
      const date = app.now();
      const vigil = vigilAt(date);
      if (vigil) party(dt, vigil);
      else on.stroll.vigil = false;
      if ((on.tick -= dt) > 0) return;
      on.tick = vigil ? 0.2 : 1;
      look(date);
      tell(date);
      strike(date);
    },
    // On referme : l'accueil retrouve sa nuit.
    leave() {
      if (!on) return;
      on = null;
      const { world, canvas } = app;
      Object.assign(world, { daylight: null, traffic: null, passing: null, deck: null, dawn: 0, noon: 0, dawnGoal: 0 });
      canvas.style.opacity = canvas.style.transition = '';
      app.sound.levels(saved().settings);
      world.setSea(saved().sea, true);
    },
  };
}
