// « Radio-Port » : écouter toute la musique du jeu, un disque après l'autre, devant la mer dont il parle.
// `app` est le jeu (main.js) : son état, ses écrans, son orchestre. Les disques sont dans discs.js.
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { ICONS, chevronSvg } from './icons.js';
import { ORDERS, ROOMS, after, collection, owned, shelf, wayTo } from './discs.js';
import { Reader } from './reader.js';
import { chips } from './bits.js';
import { save, saved } from './save.js';
import { makeBedside } from './bedside.js';
import { plural } from './text.js';

const LABELS = {
  cap: '#d6433a', glace: '#7fc4e0', feu: '#ef7a34', ys: '#3f9a8c', bout: '#5a4b9a', ciel: '#6fb1dc', sable: '#e0a33a', miroir: '#b9a2dd', meca: '#c9803f', route: '#2f7f86',
};
const bars = '<path d="M7 5h4v14H7zM14 5h4v14h-4z" fill="currentColor"/>';
const arrow = '<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>';
const moon = '<path d="M19.500 14.600A8 8 0 0 1 9.400 4.500 8 8 0 1 0 19.500 14.600z" fill="currentColor"/>';
const sign = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const iconOf = (disc) => (disc.gala ? ICONS[disc.gala] : disc.song ? ICONS.partition : ICONS[disc.sea === 'route' ? 'sextant' : SEAS[disc.sea].boss]);
// Le disque : des sillons, une étiquette aux couleurs de la mer, et un trait qui dit où l'on en est.
const plate = (disc) => `<span class="galette" style="--etiquette: ${LABELS[disc.sea]}"><i><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#11161c"/><g fill="none" stroke="#fff3d9" stroke-opacity=".13"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="30"/></g><path d="M50 50L22 13A46 46 0 0 1 40 5zM50 50L78 87A46 46 0 0 1 60 95z" fill="#fff3d9" fill-opacity=".1"/><circle cx="50" cy="50" r="25" fill="var(--etiquette)"/></svg>${iconOf(disc)}</i><svg class="tour" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" pathLength="100"/></svg></span>`;

export function makeRadio(app) {
  let on = null; // ce qui joue : { disc, t, reader, still }
  let from = 'titre'; // l'écran d'où l'on vient
  let view = 'liste'; // liste ou mer
  let tick = 0;
  const lamp = makeBedside(app);
  // Les boutons se sont effacés : le premier geste les ramène, et rien d'autre. Au doigt, le clic qui suit tomberait
  // sur un bouton à peine revenu : il ne compte pas non plus.
  let woke = 0;
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'click']) globalThis.addEventListener?.(type, (e) => {
    if (app.mode !== 'radio' || !on || (type === 'pointermove' && !e.movementX && !e.movementY)) return;
    const late = type === 'click' && e.timeStamp - woke < 900;
    if (type === 'click') woke = 0;
    else if (!lamp.stir() || type === 'pointermove') return;
    else if (type === 'pointerdown') woke = e.timeStamp;
    if (type === 'click' && !late) return;
    e.stopPropagation();
    if (type === 'keydown' || late) e.preventDefault();
  }, true);

  const order = () => (Object.hasOwn(ORDERS, saved().settings.disques) ? saved().settings.disques : 'suite');
  const list = () => collection(saved());

  // --- Le tourne-disque ---------------------------------------------------------------

  function put(disc) {
    if (!disc) return;
    const sea = disc.sea === 'route' ? on?.disc.sea ?? saved().sea : disc.sea;
    on = { disc, t: 0, still: false, reader: disc.song ? new Reader(disc.song, -0.4) : null };
    app.sound.hidden(false);
    app.sound.lift();
    app.sound.scene(disc.song ? 'chant' : disc.scene, disc.sea, { disc: true, gala: disc.gala });
    look(sea === 'route' ? saved().sea : sea, disc.scene === 'aube');
    show();
  }
  // La mer du disque, derrière un court fondu. L'aube se regarde de jour.
  let veil = 0;
  function look(sea, day) {
    app.world.dawnGoal = day ? 1 : 0;
    clearTimeout(veil);
    if (app.world.seaId === sea) return app.canvas.classList.remove('voile');
    app.canvas.classList.add('voile');
    veil = setTimeout(() => {
      if (app.mode === 'radio') app.world.setSea(sea, true);
      app.canvas.classList.remove('voile');
    }, 260);
  }
  function hold(still) {
    on.still = still;
    app.sound.hidden(still);
    show();
  }
  function skip(step) {
    // Le premier geste « avant » reprend le disque au début, comme partout.
    if (step < 0 && on.t > 4) return put(on.disc);
    put(after(list(), on.disc.id, step < 0 ? 'suite' : order() === 'boucle' ? 'suite' : order(), { step }));
  }

  // --- Les écrans ---------------------------------------------------------------------

  function show() {
    if (view === 'mer') showSea();
    else showShelf();
  }
  function showSea() {
    const { disc, still } = on;
    app.ui.legend(`
      <div class="mers platine">
        ${plate(disc)}
        <div aria-live="polite"><b>${disc.name}</b><span>${disc.by}</span></div>
        <p>${disc.text}</p>
        <div class="touches">
          <button class="fleche" data-do="disque-saut" data-arg="-1" aria-label="Disque précédent">${chevronSvg}</button>
          <button class="fleche jouer" data-do="disque-pause" aria-label="${still ? 'Reprendre' : 'Pause'}">${sign(still ? arrow : bars)}</button>
          <button class="fleche apres" data-do="disque-saut" data-arg="1" aria-label="Disque suivant">${chevronSvg}</button>
          <button class="lune" data-do="veilleuse" aria-label="Veilleuse : ${lamp.span ? `s’éteint dans ${minutesLeft()} min` : 'sans fin'}" aria-pressed="${lamp.span > 0}">${sign(moon)}<small>${lamp.span ? `${minutesLeft()} min` : 'Veilleuse'}</small></button>
        </div>
        ${chips('disque-ordre', Object.entries(ORDERS), order())}
      </div>
      <div class="deux"><button class="fin" data-do="disques" data-retour>Tous les disques</button><button class="fin" data-do="radio-fin">Éteindre</button></div>`);
    app.ui.screen.classList.toggle('arrete', still);
    mark();
  }
  function showShelf() {
    const data = saved();
    const all = shelf(data);
    const got = list().length;
    const row = (d) => {
      if (!owned(d, data)) return `<li class="ferme"><b>${d.name}</b><small>${wayTo(d, data)}</small></li>`;
      const now = on?.disc.id === d.id;
      return `<li><button data-do="disque" data-arg="${d.id}"${now ? ' aria-current="true"' : ''}><b>${d.name}</b><small>${now ? (on.still ? 'En pause' : 'Sur le plateau') : d.when ?? d.by}</small></button></li>`;
    };
    const rooms = [...SEA_IDS.filter((id) => isOpen(id, data.seas)).map((id) => [id, SEAS[id].name, ICONS[SEAS[id].boss]]), ['fetes', ROOMS.fetes, ICONS.lampions], ['veillee', ROOMS.veillee, ICONS.partition], ...(data.airs.length ? [['airs', ROOMS.airs, ICONS.partition]] : [])];
    const closed = SEA_IDS.length - SEA_IDS.filter((id) => isOpen(id, data.seas)).length;
    app.ui.show('panneau', `<section class="carte"><header><h2>Radio-Port</h2><p>Toute la musique du jeu, sur disques. ${plural(got, 'disque', 'disques')} sur ${all.length}.</p></header>
      ${app.ui.voice('octave', '« Ici Radio-Port, un watt, une antenne et moi. On nous entend jusqu’à la bouée jaune. »')}
      ${data.settings.musique ? '' : '<header><p>La musique est coupée. Tu peux la remettre dans les réglages.</p></header>'}
      <div class="pile">${on ? '<button class="gros" data-do="radio-mer">Regarder la mer</button>' : '<button class="gros" data-do="disque-hasard">Allumer la radio</button>'}</div>
      ${app.ui.jumps(rooms.filter(([id]) => id !== 'airs').map(([id, name, icon]) => [`bac-${id}`, name, icon]))}
      ${rooms.map(([id, name]) => `<section id="bac-${id}"><h3>${name}</h3><ul class="epreuves airs disques">${all.filter((d) => d.room === id).map(row).join('')}</ul></section>`).join('')}
      ${closed ? `<header><p>${closed === 1 ? 'Une mer garde encore ses disques.' : `${closed} mers gardent encore leurs disques.`}</p></header>` : ''}
      <div class="pile bas"><button class="gros" data-do="radio-fin" data-retour>Retour au carnet</button></div></section>`);
    app.ui.watchJumps();
  }
  const minutesLeft = () => Math.max(1, Math.ceil(lamp.left / 60));
  // Le trait autour du disque, et les minutes qui restent à la veilleuse.
  function mark() {
    const late = lamp.span && app.ui.screen.querySelector('.lune small');
    if (late && late.textContent !== `${minutesLeft()} min`) late.textContent = `${minutesLeft()} min`;
    const el = app.ui.screen.querySelector('.galette');
    el?.style.setProperty('--fait', (100 * Math.min(1, Math.max(0, on.t / on.disc.secs))).toFixed(1));
  }

  // La minuterie est passée. L'écran reste noir, et le téléphone peut s'endormir aussi.
  function sleep() {
    on.still = true;
    app.world.pulse = 0;
    app.sound.hidden(true);
    app.ui.show('dodo', '<button data-do="reveil" data-retour><b>Bonne nuit</b><span>Touche pour rallumer</span></button>');
  }

  const actions = {
    radio: () => {
      from = app.mode === 'radio' ? from : app.mode;
      app.mode = 'radio';
      view = 'liste';
      saved().seen.radio = true;
      save();
      show();
    },
    disque: (id) => {
      view = 'mer';
      if (on?.disc.id === id) return on.still ? hold(false) : show();
      put(list().find((d) => d.id === id));
    },
    'disque-hasard': () => {
      view = 'mer';
      put(after(list(), '', 'hasard'));
    },
    'disque-saut': (step) => skip(Number(step)),
    'disque-pause': () => hold(!on.still),
    'disque-ordre': (id) => {
      if (!Object.hasOwn(ORDERS, id)) return;
      saved().settings.disques = id;
      save();
      show();
    },
    veilleuse: () => {
      lamp.turn();
      show();
      app.ui.hint(lamp.span ? `La musique et la lampe s’éteindront dans ${lamp.span} minutes.` : 'La lampe reste allumée.', 3200);
    },
    reveil: () => {
      lamp.stop();
      view = 'mer';
      show();
    },
    disques: () => {
      const { id } = on.disc;
      view = 'liste';
      show();
      app.ui.screen.querySelector(`[data-arg="${id}"]`)?.scrollIntoView({ block: 'center' });
    },
    'radio-mer': () => {
      view = 'mer';
      show();
    },
    'radio-fin': () => {
      const played = on;
      lamp.stop();
      on = null;
      app.world.pulse = 0;
      app.mode = from;
      if (played) {
        app.sound.hidden(false);
        app.sound.lift();
        clearTimeout(veil);
        app.canvas.classList.remove('voile');
        app.world.setSea(saved().sea, true);
        app.world.dawnGoal = 0;
        app.sound.scene('titre', saved().sea);
      }
      app.leave();
    },
  };

  return {
    actions,
    get still() { return Boolean(on?.still); },
    get asleep() { return lamp.asleep; },
    // Un geste à la manette. Vrai s'il n'a servi qu'à ramener les boutons.
    stir: () => app.mode === 'radio' && !!on && lamp.stir(),
    get playing() { return Boolean(on && !on.still); },
    back() {
      if (app.mode !== 'radio') return false;
      if (lamp.asleep) actions.reveil();
      else if (view === 'mer') actions.disques();
      else actions['radio-fin']();
      return true;
    },
    step(dt) {
      if (app.mode !== 'radio' || !on) return;
      app.world.pulse += ((on.still ? 0 : app.sound.loud()) - app.world.pulse) * Math.min(1, dt * 14);
      if (on.still) return;
      if (lamp.step(dt, view === 'mer')) return sleep();
      on.t += dt;
      on.reader?.step(dt, app.sound);
      if (on.t >= on.disc.secs) return put(order() === 'boucle' ? on.disc : after(list(), on.disc.id, order()));
      if ((tick += dt) > 0.25) {
        tick = 0;
        mark();
      }
    },
  };
}
