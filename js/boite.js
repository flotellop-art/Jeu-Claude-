// La boîte à musique : la grille où l'on pose ses notes, l'écoute, les réglages d'un air, et son envoi par un code.
// `app` est le jeu (main.js) : son état, ses écrans, son orchestre, et de quoi lancer un air.
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { ICONS, chevronSvg } from './icons.js';
import {
  AIRS_MOST, AIR_LONG, BANDS, BARS, MODES, ROWS, SPEEDS, VOICES,
  bareAir, barsOf, blankAir, cleanTitle, countOf, drawAir, lackIn, perBar, put, readAir, reshape, rowAt, songFrom, wordOf,
} from './airs.js';
import { unroll } from './songs.js';
import { BARS_AHEAD, RAINBOW, tintOf } from './veillee.js';
import { chips, stars, undoSvg } from './bits.js';
import { copy } from './share.js';
import { pack, unpack } from './transfer.js';
import { save, saved } from './save.js';
import { lower, plural, typo } from './text.js';

const HEAD = 'AIR1';
const colorOf = (row) => RAINBOW[tintOf(row - 1, ROWS)];
const PAST = 80; // gestes qu'on peut annuler
const CELL = 36; // la plus petite case, en points
const playSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/></svg>';
const stopSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z" fill="currentColor"/></svg>';

export function makeBoite(app) {
  const $ = (q) => app.ui.screen.querySelector(q);
  let air = null; // l'air ouvert
  let place = ''; // fiche, grille, reglages, coller
  let board = null; // la grille : { from, seen, past, stroke, at }
  let play = null; // l'écoute : { song, score, t, bar, note }
  let found = null; // l'air lu dans un code

  const own = () => saved().airs.includes(air);
  const best = () => Math.max(air.won?.doux ?? 0, air.won?.vif ?? 0);
  const subtitle = (a) => `${VOICES[a.lead]}, ${lower(BANDS[a.style])}, ${lower(SPEEDS[a.pace][0])}`;
  // Une mer encore fermée laisse sa place au Cap.
  const song = () => songFrom(isOpen(air.sea, saved().seas) ? air : { ...air, sea: 'cap' });

  // Un air neuf remplace l'ancien partout, sauf dans ce qu'on a déjà gagné avec lui.
  function change(next) {
    const i = saved().airs.indexOf(air);
    const { won, ...rest } = next;
    air = rest;
    if (i >= 0) saved().airs[i] = air;
    save();
    if (play) tuneIn(play.t);
  }
  function adopt() {
    if (own() || saved().airs.length >= AIRS_MOST) return own();
    air = bareAir(air);
    saved().airs.unshift(air);
    save();
    return true;
  }

  // --- L'écoute ---------------------------------------------------------------------

  function tuneIn(t = 0) {
    const it = songFrom(air);
    const score = unroll(it);
    // Ce qui est déjà parti vers les haut-parleurs ne se rejoue pas.
    const gone = (list) => (t > 0 ? list.filter((o) => o.t < t + BARS_AHEAD).length : 0);
    play = { song: it, score, t, bar: gone(score.bars), note: gone(score.notes) };
  }
  function listen() {
    if (play) return hush();
    tuneIn(-0.25);
    showPlaying();
  }
  function hush() {
    play = null;
    showPlaying();
    mark(-1);
  }
  function showPlaying() {
    const b = $('[data-do="boite-ecouter"]');
    if (b) b.innerHTML = `${play ? stopSvg : playSvg}${play ? 'Arrêter' : 'Écouter'}`;
  }
  // Une seule note, pour entendre ce qu'on pose.
  function ping(row) {
    const it = songFrom(put({ ...air, steps: '.'.repeat(perBar(air) * 4) }, 0, row));
    app.sound.event({ type: 'chante', x: 0, song: it, how: 'juste', notes: [{ at: 0, d: 0.45, m: unroll(it).notes[0].m }] });
  }
  function step(dt) {
    if (!play) return;
    if (app.mode !== 'atelier') return void (play = null);
    play.t += dt;
    const { score: { notes, bars, length }, t } = play;
    while (bars[play.bar] && t >= bars[play.bar].t - BARS_AHEAD) {
      app.sound.event({ type: 'mesure', x: 0, song: play.song, i: play.bar, wait: Math.max(0, bars[play.bar].t - t) });
      play.bar++;
    }
    while (notes[play.note] && t >= notes[play.note].t - BARS_AHEAD) {
      const { t: at, d, m } = notes[play.note++];
      app.sound.event({ type: 'chante', x: 0, song: play.song, how: 'juste', notes: [{ at: Math.max(0, at - t), d, m }] });
    }
    if (t > length + 0.6) return hush();
    if (place !== 'grille') return;
    const now = t < 0 || t >= length ? -1 : Math.floor((t * SPEEDS[air.pace][1] * 2) / 60 + 1e-6) % air.steps.length;
    // La grille suit la musique, page par page, sauf sous un doigt.
    if (now >= 0 && !board.stroke) {
      const bar = Math.floor(now / perBar(air));
      if (bar < board.from || bar >= board.from + board.seen) turn(bar - (bar % board.seen));
    }
    mark(now);
  }
  function mark(now) {
    if (place !== 'grille' || !board || board.now === now) return;
    board.now = now;
    for (const c of app.ui.screen.querySelectorAll('.portee [data-i]')) c.classList.toggle('sonne', Number(c.dataset.i) === now);
  }

  // --- Un air -------------------------------------------------------------------------

  function showAir() {
    app.mode = 'atelier';
    place = 'fiche';
    const won = air.won ?? {};
    const mine = own();
    app.ui.show('panneau plein', `<section class="carte fiche"><div class="ruban">${ribbon(air)}</div><div>
      <header><h2>${air.name}</h2><p>${subtitle(air)}. ${SEAS[air.sea].name}.</p></header>
      ${mine ? `<div>${stars(Math.max(won.doux ?? 0, won.vif ?? 0))}</div>` : ''}
      <div class="pile"><button class="gros" data-do="boite-jouer">Jouer</button><button class="fin" data-do="boite-ecouter"></button>
        ${mine ? '<button class="fin" data-do="boite-grille">Retoucher les notes</button><button class="fin" data-do="boite-envoyer">Envoyer cet air</button><button class="fin" data-do="boite-jeter">Jeter cet air</button>'
    : `<button class="fin" data-do="boite-garder" ${saved().airs.length < AIRS_MOST ? '' : 'disabled'}>Le garder</button><button class="fin" data-do="boite-hasard">Un autre au hasard</button>`}
        <button class="fin" data-do="veillee" data-retour>Tous les airs</button></div></div></section>`);
    showPlaying();
  }
  // L'air en petit : un trait par note, à sa hauteur.
  function ribbon(a, from = 0, to = a.steps.length) {
    let marks = '';
    for (let i = from; i < to; i++) {
      const row = rowAt(a, i);
      if (!row) continue;
      let long = 1;
      while ((i + long) % perBar(a) && !rowAt(a, i + long)) long++;
      marks += `<rect x="${i - from + 0.08}" y="${ROWS - row + 0.1}" width="${long - 0.16}" height=".8" rx=".3" fill="${colorOf(row)}"/>`;
    }
    return `<svg viewBox="0 0 ${to - from} ${ROWS}" preserveAspectRatio="none" aria-hidden="true">${marks}</svg>`;
  }

  // La chanson est finie : ses étoiles, puis de quoi recommencer, retoucher ou envoyer.
  function finish({ level, stars: n, part }) {
    if (own()) {
      const won = (air.won ??= {});
      won[level] = Math.max(won[level] ?? 0, n);
      won[`${level}Part`] = Math.max(won[`${level}Part`] ?? 0, part);
      if (n) app.unlockFeat('compositeur');
    }
    save();
  }

  // --- La grille --------------------------------------------------------------------------

  function showBoard() {
    app.mode = 'atelier';
    place = 'grille';
    board ??= { from: 0, seen: 1, past: [], stroke: null, at: { i: 0, row: 5 }, now: -1 };
    app.ui.show('atelier boite', `<section>
      <header><button class="rond" data-do="boite-fermer" data-retour aria-label="Retour">${chevronSvg}</button>
        <button class="nommer" data-do="boite-regler"><b>${air.name}</b><span>${subtitle(air)}</span></button>
        <button class="rond" data-do="boite-annuler" aria-label="Annuler le dernier geste">${undoSvg}</button>
        <button class="gros" data-do="boite-jouer">Jouer</button></header>
      <div class="planche"></div>
      <div class="geste"><p role="status"></p><button class="fin ecoute" data-do="boite-ecouter"></button></div>
      <div class="casier"><button class="nuit" data-do="boite-regler">${ICONS.partition}<span>Voix, allure, durée</span></button><div class="mesures"></div></div></section>`);
    fit();
    status();
    showPlaying();
  }
  // Autant de mesures que l'écran en montre avec des cases assez larges pour un doigt.
  function fit() {
    const box = $('.planche');
    if (!box) return;
    const bars = barsOf(air);
    const wide = perBar(air);
    const room = Math.floor((box.clientWidth - 34) / (wide * CELL));
    board.seen = Math.max(1, Math.min(bars, [4, 2, 1].find((n) => n <= room) ?? 1));
    board.from = Math.min(bars - board.seen, board.from - (board.from % board.seen));
    const cols = board.seen * wide;
    const grid = document.createElement('div');
    grid.className = 'portee';
    grid.style.gridTemplateColumns = `34px repeat(${cols}, minmax(0, 1fr))`;
    let html = '';
    for (let row = ROWS; row >= 1; row--) {
      html += `<span class="${(row - 1) % 7 === 0 ? 'maison' : ''}">${wordOf(air, row)}</span>`;
      for (let c = 0; c < cols; c++) html += `<button tabindex="-1" data-c="${c}" data-row="${row}" class="${Math.floor(c / 2) % 2 ? 'pair' : ''}${c % wide === 0 ? ' barre' : ''}"></button>`;
    }
    grid.innerHTML = html;
    grid.addEventListener('pointerdown', grab);
    grid.addEventListener('pointermove', drag);
    for (const type of ['pointerup', 'pointercancel']) grid.addEventListener(type, drop);
    grid.addEventListener('keydown', key);
    // Au doigt et à la souris, tout se joue à l'appui : le clic ne sert qu'aux lecteurs d'écran.
    grid.addEventListener('click', (e) => e.detail === 0 && e.target.dataset.i && tap(Number(e.target.dataset.i), Number(e.target.dataset.row)));
    box.replaceChildren(grid);
    fill();
    strip();
  }
  function fill() {
    const wide = perBar(air);
    const first = board.from * wide;
    const held = {}; // la note qui tient encore, colonne après colonne
    let last = 0;
    for (let c = 0; c < board.seen * wide; c++) {
      if (c % wide === 0) last = 0;
      const row = rowAt(air, first + c);
      if (row) last = row;
      held[c] = [row, last];
    }
    for (const b of app.ui.screen.querySelectorAll('.portee button')) {
      const [c, row] = [Number(b.dataset.c), Number(b.dataset.row)];
      const i = first + c;
      const [now, still] = held[c];
      b.dataset.i = i;
      b.classList.toggle('pose', now === row);
      b.classList.toggle('tient', !now && still === row);
      b.style.setProperty('--note', now === row || still === row ? colorOf(row) : '');
      b.setAttribute('aria-pressed', now === row);
      b.setAttribute('aria-label', `${wordOf(air, row)}, mesure ${Math.floor(i / wide) + 1}, temps ${(i % wide) / 2 + 1}`.replace('.5', ' et demi'));
      b.tabIndex = i === board.at.i && row === board.at.row ? 0 : -1;
    }
    const spot = board.at.i - first;
    if (spot < 0 || spot >= board.seen * wide) {
      board.at.i = first;
      $(`.portee [data-c="0"][data-row="${board.at.row}"]`).tabIndex = 0;
    }
  }
  // Les mesures, en petit, sous la grille.
  function strip() {
    const wide = perBar(air);
    const pages = [];
    for (let b = 0; b < barsOf(air); b += board.seen) {
      const words = board.seen > 1 ? `Mesures ${b + 1} à ${b + board.seen}` : `Mesure ${b + 1}`;
      pages.push(`<button data-do="boite-page" data-arg="${b}" aria-label="${words}" aria-pressed="${b === board.from}">${ribbon(air, b * wide, (b + board.seen) * wide)}<span>${b + 1}</span></button>`);
    }
    $('.mesures').innerHTML = pages.join('');
    $('.mesures [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function turn(bar) {
    board.from = Math.max(0, Math.min(barsOf(air) - board.seen, bar));
    board.now = -2;
    fill();
    strip();
  }
  function status(refusal = '') {
    const line = $('.geste p');
    if (!line) return;
    clearTimeout(board.note);
    line.classList.toggle('refus', !!refusal);
    const n = countOf(air);
    line.textContent = typo(refusal || (n ? `${plural(n, 'note', 'notes')}. Glisse pour en poser plusieurs, touche pour ôter.` : 'Touche une case pour poser une note.'));
    if (refusal) board.note = setTimeout(status, 3200);
    $('[data-do="boite-annuler"]').disabled = !board.past.length;
  }

  const redraw = () => {
    fill();
    strip();
    status();
  };
  // Un geste : une seule marche en arrière, quel que soit le nombre de notes.
  const remember = () => {
    board.past.push(air.steps);
    if (board.past.length > PAST) board.past.shift();
  };
  function write(i, row) {
    if (rowAt(air, i) === row) return;
    change(put(air, i, row));
    if (row && !play) ping(row);
  }
  function tap(i, row) {
    remember();
    write(i, rowAt(air, i) === row ? 0 : row);
    board.at = { i, row };
    redraw();
  }
  const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.portee [data-i]');
  function grab(e) {
    const b = e.target.closest('[data-i]');
    if (!b || board.stroke || e.button > 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [i, row] = [Number(b.dataset.i), Number(b.dataset.row)];
    remember();
    board.stroke = { id: e.pointerId, erase: rowAt(air, i) === row };
    paint(i, row);
  }
  function paint(i, row) {
    const { erase } = board.stroke;
    if (erase && rowAt(air, i) !== row) return;
    write(i, erase ? 0 : row);
    board.at = { i, row };
    fill();
  }
  function drag(e) {
    if (board.stroke?.id !== e.pointerId) return;
    const b = under(e);
    if (b) paint(Number(b.dataset.i), Number(b.dataset.row));
  }
  function drop(e) {
    if (board.stroke?.id !== e.pointerId) return;
    board.stroke = null;
    if (board.past.at(-1) === air.steps) board.past.pop();
    strip();
    status();
  }
  function key(e) {
    const { at } = board;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
    if (by) {
      board.at = { i: Math.max(0, Math.min(air.steps.length - 1, at.i + by[0])), row: Math.max(1, Math.min(ROWS, at.row + by[1])) };
      const bar = Math.floor(board.at.i / perBar(air));
      if (bar < board.from || bar >= board.from + board.seen) turn(bar - (bar % board.seen));
      else fill();
    } else if (e.code === 'Enter' || e.code === 'Space') tap(at.i, at.row);
    else if (e.code === 'Delete' || e.code === 'Backspace') {
      remember();
      write(at.i, 0);
      redraw();
    } else return;
    e.preventDefault();
    e.stopPropagation();
    $('.portee [tabindex="0"]')?.focus({ preventScroll: true });
  }

  // --- Les réglages --------------------------------------------------------------------------

  function showSettings() {
    app.mode = 'atelier';
    place = 'reglages';
    const arrow = (by, label) => `<button class="fleche" data-do="boite-mer" data-arg="${by}" aria-label="${label}">${chevronSvg}</button>`;
    const named = (table) => Object.entries(table).map(([id, it]) => [id, it.name ?? it]);
    app.ui.show('panneau plein', `<section class="carte etroite regie"><header><h2>L’air</h2></header>
      <label class="nom" for="air-nom">Son nom<input id="air-nom" type="text" maxlength="${AIR_LONG}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>
      <h3>Qui chante</h3>${chips('boite-voix', named(VOICES), air.lead)}
      <h3>Qui accompagne</h3>${chips('boite-bande', named(BANDS), air.style)}
      <h3>L’allure</h3>${chips('boite-allure', SPEEDS.map(([name], i) => [String(i), name]), String(air.pace))}
      <h3>La couleur</h3>${chips('boite-gamme', named(MODES), air.mode)}
      <h3>La mesure</h3>${chips('boite-temps', [['4', 'Quatre temps'], ['3', 'Trois temps']], String(air.beats))}
      <h3>La durée</h3>${chips('boite-duree', BARS.map((n) => [String(n), `${n} mesures`]), String(barsOf(air)))}
      <h3>La mer</h3><div class="mers">${arrow(-1, 'Mer précédente')}<div aria-live="polite"><b>${SEAS[air.sea].name}</b><span>C’est là qu’on le jouera</span></div>${arrow(1, 'Mer suivante')}</div>
      <div class="pile"><button class="fin" data-do="boite-vider" ${countOf(air) ? '' : 'disabled'}>Ôter toutes les notes</button></div>
      <div class="pile bas"><button class="fin" data-do="boite-ecouter"></button><button class="gros" data-do="boite-grille" data-retour>Voir les notes</button></div></section>`);
    showPlaying();
    const field = $('#air-nom');
    field.value = air.name;
    field.addEventListener('input', () => {
      // Le nom ne change pas ce qu'on a gagné.
      air.name = cleanTitle(field.value).trim() || air.name;
      save();
    });
    field.addEventListener('keydown', (e) => e.key === 'Enter' && field.blur());
  }
  function tune(changes) {
    const { screen } = app.ui;
    const { scrollTop } = screen;
    const { do: name, arg } = document.activeElement?.dataset ?? {};
    change({ ...air, ...changes });
    showSettings();
    screen.classList.add('fixe');
    screen.scrollTop = scrollTop;
    if (name) $(`[data-do="${name}"][data-arg="${arg}"]`)?.focus({ preventScroll: true });
    if (!play) ping(5);
  }

  // --- Un code venu d'ailleurs -----------------------------------------------------------------

  function showPaste() {
    app.mode = 'atelier';
    place = 'coller';
    found = null;
    app.ui.show('panneau plein', `<section class="carte etroite"><header><h2>Coller un air</h2><p>Quelqu’un t’a envoyé un air ? Copie son message en entier et colle-le ici.</p></header>
      <label class="colis" for="colis">Le message<textarea id="colis" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${HEAD}…"></textarea></label>
      <p id="colis-dit" role="status"></p>
      <div class="pile bas"><button class="fin" data-do="veillee" data-retour>Retour</button></div></section>`);
    $('#colis').addEventListener('input', readPaste);
  }
  async function readPaste() {
    const text = $('#colis').value;
    found = readAir(await unpack(text, HEAD).catch(() => null));
    const line = $('#colis-dit');
    if (!line || $('#colis').value !== text) return;
    line.innerHTML = !text.trim() ? '' : typo(found ? `<b>${found.name}</b>. ${subtitle(found)}.<button class="gros" data-do="boite-lire">Ouvrir cet air</button>`
      : text.includes('MER1') ? 'Ce code est celui d’une mer. Il se colle dans L’atelier des mers.' : 'Ce code n’est pas complet. Copie le message du premier au dernier signe.');
    if (found) line.scrollIntoView({ block: 'end' });
  }
  async function send(button) {
    const code = await pack(bareAir(air), HEAD);
    const won = best();
    const text = `Un air à jouer avec la lumière dans Le Phare : « ${air.name} ».${won ? ` Je l’ai joué avec ${plural(won, 'étoile', 'étoiles')}.` : ''} Colle ce message dans La Veillée, tout en bas.\n${code}`;
    if (await copy(text)) {
      if (button) button.textContent = 'Copié. Colle-le dans un message';
      return;
    }
    const d = app.ui.sheet(`<h3>${air.name}</h3><p>Copie ce message en entier.</p><textarea rows="6" readonly></textarea>`);
    d.classList.add('a-copier');
    const area = d.querySelector('textarea');
    area.value = text;
    area.select();
  }

  // --- Les boutons ---------------------------------------------------------------------------------

  const usual = () => (isOpen(saved().sea, saved().seas) ? saved().sea : 'cap');
  // « Mon air », puis « Mon air 2 »…
  function freshName() {
    const { name } = blankAir();
    const taken = new Set(saved().airs.map((a) => a.name));
    let n = 1;
    while (taken.has(n > 1 ? `${name} ${n}` : name)) n++;
    return n > 1 ? `${name} ${n}` : name;
  }
  function leaveSong() {
    if (app.mode !== 'atelier' && app.mode !== 'titre') app.rest();
  }
  const actions = {
    'boite-ouvrir': (i) => {
      air = saved().airs[Number(i)];
      board = null;
      play = null;
      if (air) showAir();
    },
    'boite-neuf': () => {
      air = { ...blankAir(usual()), name: freshName() };
      board = null;
      play = null;
      if (adopt()) showBoard();
    },
    'boite-hasard': () => {
      const going = !!play;
      air = drawAir(undefined, usual());
      board = null;
      play = null;
      showAir();
      if (going) listen();
    },
    'boite-garder': () => {
      if (adopt()) showAir();
    },
    'boite-coller': showPaste,
    'boite-lire': () => {
      if (!found) return;
      air = found;
      board = null;
      showAir();
    },
    'boite-ecouter': listen,
    'boite-jouer': () => {
      const why = lackIn(air);
      if (why) {
        if (place !== 'grille') showBoard();
        return status(why);
      }
      play = null;
      app.play(song());
    },
    // Depuis la fin d'un air ou la pause
    'boite-revoir': () => {
      leaveSong();
      if (own()) showBoard();
      else showAir();
    },
    'boite-grille': showBoard,
    'boite-regler': showSettings,
    'boite-fermer': () => {
      play = null;
      board = null;
      if (countOf(air)) return showAir();
      saved().airs.splice(saved().airs.indexOf(air), 1); // rien dessus : on ne le garde pas
      save();
      app.songs();
    },
    'boite-annuler': () => {
      if (!board.past.length) return;
      const steps = board.past.pop();
      change({ ...air, steps });
      redraw();
    },
    'boite-page': (b) => turn(Number(b)),
    'boite-voix': (lead) => tune({ lead }),
    'boite-bande': (style) => tune({ style }),
    'boite-allure': (i) => {
      if (play) play = null;
      tune({ pace: Number(i) });
    },
    'boite-gamme': (mode) => tune({ mode }),
    'boite-temps': (n) => resize({ beats: Number(n) }),
    'boite-duree': (n) => resize({ bars: Number(n) }),
    'boite-mer': (by) => {
      const list = SEA_IDS.filter((id) => isOpen(id, saved().seas));
      tune({ sea: list[(Math.max(0, list.indexOf(air.sea)) + Number(by) + list.length) % list.length] });
    },
    'boite-vider': () => {
      board ??= { from: 0, seen: 1, past: [], stroke: null, at: { i: 0, row: 5 }, now: -1 };
      remember();
      tune({ steps: '.'.repeat(air.steps.length) });
    },
    'boite-envoyer': () => send($('[data-do="boite-envoyer"]')),
    'boite-jeter': () => {
      const b = $('[data-do="boite-jeter"]');
      if (!b.dataset.sure) {
        b.dataset.sure = 1;
        b.textContent = 'Le jeter pour de bon ?';
        return;
      }
      play = null;
      saved().airs.splice(saved().airs.indexOf(air), 1);
      save();
      app.songs();
    },
  };
  // Les gestes d'avant ne vont plus sur une autre mesure.
  function resize(shape) {
    play = null;
    board = null;
    tune(reshape(air, shape));
  }

  return { actions, finish, step, resize: () => place === 'grille' && app.mode === 'atelier' && fit(), get mine() { return own(); } };
}
