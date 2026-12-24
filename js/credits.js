// « Le générique » : une nuit entière en une minute et demie, et des mots qu'on éclaire avec la lumière du phare.
// Le fond est filmé par les prises de vue de « La fenêtre » (shots.js). `app` est le jeu (main.js).
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { KEEPERS, KEEPER_IDS, hired } from './keepers.js';
import { MASTERS } from './bestiary.js';
import { skyAt } from './outlook.js';
import { Stroll, traffic } from './shots.js';
import { fmt, many, plural, typo } from './text.js';
import { saved } from './save.js';

const PACE = 46; // pixels par seconde, sur un écran de 800 de haut
const REACH = 74; // rayon de la lumière, en pixels
const IDLE = 3.5; // secondes sans un geste avant que la lampe se promène seule
const NIGHT = [16 * 60 + 40, 33 * 60 + 20]; // du couchant du 24 décembre au grand jour du 25, en minutes

// Ce qui défile : des titres et des lignes. Ne parle que de ce que le joueur a déjà croisé.
export function creditsFor(data) {
  const { totals, seas } = data;
  const crew = KEEPER_IDS.filter((id) => hired(id, data)).map((id) => KEEPERS[id].name);
  const open = SEA_IDS.filter((id) => isOpen(id, seas)).map((id) => SEAS[id].name);
  const beaten = SEA_IDS.filter((id) => seas[id].won > 0).map((id) => MASTERS[SEAS[id].boss]);
  const lost = Object.values(data.fleet).reduce((n, s) => n + (s.lost ?? 0), 0);
  const cast = [`${fmt(totals.saved)} ${many(totals.saved, 'navire rentré')} au port.`, lost ? `${fmt(lost)} ${many(lost, 'parti')} par le fond. Les équipages ont séché.` : 'Aucun par le fond. Le port n’en revient pas.'];
  return [
    { big: 'Le Phare', lines: ['Un jeu imaginé, dessiné, codé et mis en musique par Claude, en vingt-quatre heures, du 23 au 24 décembre 2026.'] },
    { head: 'Dans le rôle du gardien', lines: ['Toi.'] },
    { head: 'Dans celui de la tour', lines: ['Elle-même. Elle a tenu à faire ses cascades.'] },
    { head: 'Avec, à la lampe', lines: [...crew, ...(crew.length < KEEPER_IDS.length ? ['et ceux qui n’ont pas encore débarqué'] : [])] },
    { head: 'Tourné en mer', lines: [...open, ...(open.length < SEA_IDS.length ? ['et ailleurs, un peu plus tard'] : [])] },
    { head: 'Les monstres', lines: beaten.length ? [...beaten, 'Ils vont bien. Ils ont pu garder leurs dents.'] : ['Ils préfèrent garder la surprise.'] },
    { head: 'Le chat', lines: ['Le chat. Il n’a pas lu son contrat.'] },
    ...(totals.saved ? [{ head: 'Figuration', lines: cast }] : []),
    { head: 'Bruitages', lines: ['Le vent : du bruit, bien filtré.', 'Les vagues : le même, en plus mouillé.', 'Les mouettes : une note qui monte, puis renonce.', 'La corne de brume : la patience des voisins.'] },
    { head: 'Orchestre', lines: ['Un navigateur, sans partition ni musicien.'] },
    { head: 'Matériel', lines: ['Three.js, pour la profondeur de la mer.', 'Limelight et Jost, pour les lettres.', 'Quelques milliers de triangles, prêtés sans caution.'] },
    { head: 'Merci', lines: ['À qui a préféré un phare à un labyrinthe.', 'À qui a laissé la lampe allumée.'] },
    { big: 'Il y en a toujours un qui rentre.', lines: [] },
  ];
}
// Chaque mot s'éclaire à part. Une espace insécable tient deux morceaux ensemble.
const glow = (s) => typo(s).split(' ').map((w) => `<i>${w}</i>`).join(' ');
export const rollOf = (data) => creditsFor(data).map(({ big, head, lines }) => `<section>${big ? `<h2>${glow(big)}</h2>` : `<h3>${glow(head)}</h3>`}${lines.map((l) => `<p>${glow(l)}</p>`).join('')}</section>`).join('');

export function makeCredits(app) {
  let on = null;

  function open(from) {
    const { world, ui, sound, canvas } = app;
    app.mode = 'generique';
    world.nap = '';
    world.traffic = traffic;
    on = { t: 0, from, idle: IDLE, x: innerWidth / 2, y: innerHeight, read: 0, words: [], done: false };
    sky(0);
    [world.dawn, world.noon] = [world.dawnGoal, world.daylight.noon];
    world.hangMoon(1, 1);
    on.stroll = new Stroll(world, { seed: Date.now() % 1e6, eve: true, stay: 2, next });
    canvas.style.transition = 'none';
    ui.show('generique', `<div class="rouleau">${rollOf(saved())}</div><b class="halo"></b><button class="fin" data-do="generique-fin" data-retour>Passer</button>`);
    sound.scene('gagne', world.seaId);
    const { screen } = ui;
    on.roll = screen.querySelector('.rouleau');
    on.halo = screen.querySelector('.halo');
    // Mouvements réduits : le texte ne défile pas, on le fait glisser soi-même.
    on.still = app.calm;
    screen.classList.toggle('fixe', on.still);
    if (on.still) on.done = true;
    else ui.hint(app.touch ? 'Passe le doigt sur les mots.' : 'Passe la souris sur les mots.', 5000);
    for (const type of ['pointerdown', 'pointermove']) screen.addEventListener(type, move);
    resize();
    document.fonts?.ready.then(resize);
  }
  function move(e) {
    if (!on || (e.type === 'pointermove' && e.pointerType === 'touch' && !e.buttons)) return;
    Object.assign(on, { idle: 0, x: e.clientX, y: e.clientY });
  }
  function next() {
    const seas = SEA_IDS.filter((id) => isOpen(id, saved().seas));
    return seas.length > 1 ? seas[(seas.indexOf(app.world.seaId) + 1) % seas.length] : null;
  }
  // Le ciel d'une nuit de Noël, du couchant au grand jour.
  function sky(k) {
    const light = skyAt(new Date(2026, 11, 24, 0, 0, (NIGHT[0] + (NIGHT[1] - NIGHT[0]) * k) * 60));
    app.world.daylight = light;
    app.world.dawnGoal = light.dawn;
  }
  // La place de chaque mot sur le rouleau, une fois pour toutes. Le dernier s'arrête au milieu de l'écran.
  function resize() {
    if (!on) return;
    const { roll } = on;
    const [w, h] = [innerWidth, innerHeight];
    on.words = [...roll.querySelectorAll('i')].map((el) => ({ el, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, r: el.offsetWidth / 2, lit: el.className !== '' }));
    const last = roll.lastElementChild;
    Object.assign(on, { w, h, left: roll.offsetLeft, end: last.offsetTop + last.offsetHeight / 2 + h / 2 });
    on.long = on.end / (PACE * Math.max(0.8, h / 800));
  }

  function finish() {
    on.done = true;
    const { read, words } = on;
    const button = app.ui.screen.querySelector('button');
    button.textContent = 'Fin';
    button.className = 'gros';
    const p = document.createElement('p');
    p.textContent = read === words.length ? 'Tu as éclairé tous les mots. Même les petits.' : read ? `Tu as éclairé ${plural(read, 'mot', 'mots')} sur ${words.length}.` : 'La lampe a tout lu sans toi. Elle a bien aimé.';
    button.before(p);
  }

  function step(dt) {
    if (!on || app.mode !== 'generique') return;
    on.t += dt;
    const k = Math.min(1, on.t / on.long);
    sky(k);
    on.stroll.step(dt);
    const { fade } = on.stroll;
    if (fade !== on.fade) app.canvas.style.opacity = (on.fade = fade) === 1 ? '' : fade.toFixed(3);
    if (on.still) return;
    const up = on.h - on.end * k;
    on.roll.style.transform = `translate3d(0, ${up.toFixed(1)}px, 0)`;
    light(up, dt);
    if (k === 1 && !on.done) finish();
  }
  function light(up, dt) {
    on.idle += dt;
    const alone = on.idle > IDLE;
    if (alone) {
      // Sans personne, la lampe balaie doucement le milieu de l'écran.
      const f = 1 - Math.exp(-dt * 2.2);
      on.x += (on.w / 2 + Math.sin(on.t * 0.9) * on.roll.offsetWidth * 0.36 - on.x) * f;
      on.y += (on.h * (0.5 + 0.12 * Math.sin(on.t * 0.37)) - on.y) * f;
    }
    on.halo.style.transform = `translate3d(${on.x.toFixed(1)}px, ${on.y.toFixed(1)}px, 0)`;
    const [x, y] = [on.x - on.left, on.y - up];
    for (const w of on.words) {
      if (w.lit || Math.hypot(Math.max(0, Math.abs(w.x - x) - w.r), w.y - y) > REACH) continue;
      w.lit = true;
      w.el.className = 'lu';
      if (!alone) on.read++;
    }
  }

  function back() {
    if (!on) return false;
    const { from } = on;
    app.rest();
    if (from === 'reglages') app.settings();
    return true;
  }
  return {
    actions: { generique: open, 'generique-fin': back },
    step, resize, back,
    get busy() { return !!on; },
    leave() {
      if (!on) return;
      on = null;
      const { world, canvas, ui } = app;
      for (const type of ['pointerdown', 'pointermove']) ui.screen.removeEventListener(type, move);
      Object.assign(world, { daylight: null, traffic: null, passing: null, deck: null, dawn: 0, noon: 0, dawnGoal: 0 });
      canvas.style.opacity = canvas.style.transition = '';
      ui.hint('');
    },
  };
}
