// L'atelier des mers : la liste des cartes, la planche où l'on dessine, les réglages de la nuit, et l'envoi par un code.
// `app` est le jeu (main.js) : son état, ses écrans, et de quoi lancer une nuit.
import { SEAS, SEA_IDS, WEATHER, gates, isOpen } from './seas.js';
import { TURNS } from './turns.js';
import { FOES, MASTERS } from './bestiary.js';
import { ICONS, chevronSvg } from './icons.js';
import { boundsFor } from './space.js';
import {
  FLEETS, FOE_MOST, MODELS, NAME_LONG, PACES, PIECES, PLANS_MOST, SHIPS_MOST,
  allowed, bare, blankPlan, cleanName, drawLots, foesFor, lack, moveTo, nameOf, noteOf, piecesFor, readPlan, reserved, sizeOf, skiesFor, spotOf, trialFrom,
} from './plans.js';
import { PlanChart, stamp } from './planchart.js';
import { SeaChart, chartSize } from './seachart.js';
import { copy } from './share.js';
import { chips, stars, undoSvg } from './bits.js';
import { pack, unpack } from './transfer.js';
import { save, saved } from './save.js';
import { lower, minutes, plural, typo } from './text.js';
import { ENOUGH, NEARLY } from './helm.js';
import { GROW, logLap, signOf } from './lap.js';

export const HEAD = 'MER1';
const SIZES = ['Petit', 'Moyen', 'Gros'];
const PAST = 60; // gestes qu'on peut annuler
const VERDICTS = [
  'La Bernique a bu la tasse. Tes récifs sont solides, en tout cas.',
  'Rentré au port. Celui qui a dessiné cette mer ne pensait pas à la peinture de la coque.',
  'Beau tour. Quelques bouées dorment encore dans les coins.',
  'Tout est rallumé, tout autour de l’île. La carte est juste : tu peux la signer.',
];

export function makeAtelier(app) {
  const $ = (q) => app.ui.screen.querySelector(q);
  let plan = null; // la mer ouverte
  let place = 'liste'; // liste, fiche, planche, reglages, coller
  let board = null; // la planche : { chart, tool, size, picked, past, grab }
  let found = null; // la mer lue dans un code

  const own = () => saved().plans.includes(plan);
  const model = () => MODELS.indexOf(plan);
  const starsOf = (p) => (MODELS.includes(p) ? saved().models[p.name] : p.stars) ?? 0;
  const half = (aspect) => {
    const { w, h } = boundsFor(aspect);
    return { hw: w / 2, hh: h / 2 };
  };
  const lapOn = (p) => saved().laps[signOf(p)];
  const subtitle = (p) => `${SEAS[p.sea].name}, ${lower(WEATHER[p.sky].name)}`;
  // Ce qui attend dans une mer, en pastilles.
  const summary = (p) => `<div class="possede">${p.boss ? `<span>${ICONS[SEAS[p.sea].boss]}${MASTERS[SEAS[p.sea].boss]}</span>` : `<span>${ICONS.navire}${p.ships} navires</span>`}${Object.entries(p.foes).map(([id, n]) => `<span>${ICONS[id]}${FOES[id].name}${n > 1 ? ` × ${n}` : ''}</span>`).join('')}</div>`;

  // Refait l'écran sans que rien ne bouge : même hauteur, même bouton sous la main.
  function again(draw) {
    const { screen } = app.ui;
    const { scrollTop } = screen;
    const { do: name, arg } = document.activeElement?.dataset ?? {};
    draw();
    screen.classList.add('fixe');
    screen.scrollTop = scrollTop;
    if (name) $(`[data-do="${name}"]${arg ? `[data-arg="${arg}"]` : ''}`)?.focus({ preventScroll: true });
  }

  // Les cartes attendent leurs lettres, puis se dessinent.
  function hang(holder, p, aspect, wide, more) {
    if (!holder) return;
    const size = half(aspect);
    SeaChart.fonts().then(() => {
      if (!holder.isConnected) return;
      const chart = new PlanChart(p, size, (wide * Math.min(2, devicePixelRatio)) / chartSize(size).w);
      chart.draw();
      more?.(chart);
      chart.canvas.setAttribute('role', 'img');
      chart.canvas.setAttribute('aria-label', `Carte : ${p.name}`);
      holder.replaceChildren(chart.canvas);
    });
  }

  // --- La liste ---------------------------------------------------------------

  function showList() {
    app.mode = 'atelier';
    place = 'liste';
    const { plans } = saved();
    const card = (p, key) => (MODELS.includes(p) && !isOpen(p.sea, saved().seas)
      ? `<li class="ferme"><b>${p.name}</b><small>S’ouvre avec sa mer</small></li>`
      : `<li><button data-do="plan-ouvrir" data-arg="${key}"><i data-carte="${key}"></i><b>${p.name}</b>${stars(starsOf(p))}</button></li>`);
    app.ui.show('panneau plein', `<section class="carte cartes"><header><h2>L’atelier des mers</h2><p>Dessine une mer, joue-la, puis envoie-la à quelqu’un.</p></header>
      <div class="pile">
        <button class="gros" data-do="plan-neuf" ${plans.length < PLANS_MOST ? '' : 'disabled'}>Dessiner une mer</button>
        <button class="fin" data-do="plan-hasard">Une mer au hasard</button>
        <button class="fin" data-do="plan-coller">Coller une mer reçue</button>
      </div>
      ${plans.length ? `<section><h3>Tes mers</h3><ul class="epreuves vitrine">${plans.map((p, i) => card(p, `p${i}`)).join('')}</ul>${plans.length < PLANS_MOST ? '' : `<p class="ferme">Le tiroir est plein : ${PLANS_MOST} mers. Jettes-en une pour en dessiner une autre.</p>`}</section>` : ''}
      <section><h3>Toutes prêtes</h3><ul class="epreuves vitrine">${MODELS.map((p, i) => card(p, `m${i}`)).join('')}</ul></section>
      <div class="pile bas"><button class="fin" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
    for (const i of app.ui.screen.querySelectorAll('[data-carte]')) hang(i, planAt(i.dataset.carte), 1, 170);
  }
  const planAt = (key) => (key[0] === 'm' ? MODELS : saved().plans)[Number(key.slice(1))];

  // --- Une mer --------------------------------------------------------------------

  const sheetFor = () => (app.world.playAspect() > 1 ? 1.5 : 0.82);
  const buttons = () => (own()
    ? '<button class="fin" data-do="plan-dessiner">Retoucher la carte</button><button class="fin" data-do="plan-envoyer">Envoyer cette mer</button>'
    : `<button class="fin" data-do="plan-garder" ${saved().plans.length < PLANS_MOST ? '' : 'disabled'}>En faire ma version</button>`);

  function showPlan() {
    app.mode = 'atelier';
    place = 'fiche';
    app.ui.show('panneau plein', `<section class="carte fiche"><i class="feuille"></i><div>
      <header><h2>${plan.name}</h2><p>${subtitle(plan)}</p></header>
      ${model() >= 0 || own() ? `<div>${stars(starsOf(plan))}</div>` : ''}
      ${summary(plan)}
      ${lapNote()}
      <div class="pile"><button class="gros" data-do="plan-jouer">Jouer</button><button class="fin" data-do="plan-tour">En faire le tour, à la barre</button>${buttons()}
        ${plan.lots ? '<button class="fin" data-do="plan-hasard">Une autre au hasard</button>' : ''}
        ${own() ? '<button class="fin" data-do="plan-jeter">Jeter cette mer</button>' : ''}
        <button class="fin" data-do="atelier" data-retour>Toutes les mers</button></div></div></section>`);
    hang($('.feuille'), plan, sheetFor(), 420);
  }

  // Le meilleur tour de cette mer, à la barre.
  const lapNote = () => {
    const it = lapOn(plan);
    return it ? `<p class="possede"><span>${ICONS.compass}Le tour : ${plural(it.lit, 'bouée', 'bouées')} en ${minutes(it.time)}</span>${stars(it.stars)}</p>` : '';
  };
  // On rentre d'un tour : mêmes étoiles que pour une traversée.
  function rounded({ stars: won, lit, all, hits, time, near, trail, buoys }) {
    const was = lapOn(plan) && { ...lapOn(plan) };
    const better = logLap(saved().laps, plan, { stars: won, lit, time });
    save();
    place = 'fin';
    const goal = !won || won === 3 ? '' : won === 1 ? `Deux étoiles avec ${ENOUGH} bouées.` : `Trois étoiles avec ${NEARLY} bouées et un seul choc au plus.`;
    const best = !was || !won ? '' : better ? `C’est ton record, ${minutes(was.time)} jusque-là.` : `Ton record : ${minutes(was.time)}.`;
    const again = `<button class="${won > 1 ? 'fin' : 'gros'}" data-do="plan-tour">${won ? 'Refaire le tour' : 'Repartir du large'}</button>`;
    const night = `<button class="${won > 1 ? 'gros' : 'fin'}" data-do="plan-jouer">Du haut du phare, maintenant</button>`;
    app.ui.show(won ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve"><header><h2>${won ? plan.name : 'Échouée'}</h2><p>Le tour, à la barre</p></header>
      <div class="gagnees n${won}">${stars(won)}</div>
      <div class="chiffres"><div><b>${lit}</b><span>${lit > 1 ? 'bouées' : 'bouée'} sur ${all}</span></div>${won ? `<div><b>${minutes(time)}</b><span>${hits ? plural(hits, 'choc', 'chocs') : 'sans un choc'}</span></div>` : `<div><b>${Math.round(near)} m</b><span>avant le port</span></div>`}</div>
      <i class="feuille petite"></i>
      <header><p>${VERDICTS[won]}</p>${best || goal ? `<p>${`${best} ${goal}`.trim()}</p>` : ''}</header>
      ${app.ui.feats(app.newFeats)}
      <div class="pile">${won > 1 ? night + again : again + night}${buttons()}
        <button class="fin" data-do="atelier">Toutes les mers</button></div></section>`);
    hang($('.feuille'), plan, 1, 300, (chart) => chart.wake(trail, buoys, GROW));
  }

  // La nuit est finie : ses étoiles, puis de quoi recommencer, retoucher ou envoyer.
  function finish({ stars: won, lost, late }) {
    const mine = own();
    const before = starsOf(plan);
    if (won > before) {
      if (mine) plan.stars = won;
      else if (model() >= 0) saved().models[plan.name] = won;
    }
    if (won && mine) app.unlockFeat('cartographe');
    save();
    const failed = late ? 'Aucun navire n’est rentré.' : 'La dernière lanterne s’est éteinte.';
    const lights = ['Pas une lanterne perdue.', 'Une lanterne perdue.', 'Deux lanternes perdues.'][lost];
    place = 'fin';
    app.ui.show(won ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve"><header><h2>${won ? plan.name : 'Raté'}</h2></header>
      <div class="gagnees n${won}">${stars(won)}</div>
      <header><p>${won ? lights : failed}</p></header>
      ${app.ui.feats(app.newFeats)}
      <div class="pile"><button class="gros" data-do="plan-jouer">${won === 3 ? 'Rejouer' : 'Réessayer'}</button><button class="fin" data-do="carte-nuit">Revoir la nuit</button>${buttons()}
        <button class="fin" data-do="atelier">Toutes les mers</button></div></section>`);
  }

  // --- La planche ------------------------------------------------------------------

  function openBoard() {
    board = { chart: null, tool: 'recif', size: 0, picked: -1, past: [], grab: null, note: 0 };
    showBoard();
  }
  function showBoard() {
    app.mode = 'atelier';
    place = 'planche';
    const kinds = piecesFor(plan.sea);
    if (!kinds.includes(board.tool)) board.tool = 'recif';
    app.ui.show('atelier', `<section>
      <header><button class="rond" data-do="plan-fermer" data-retour aria-label="Retour">${chevronSvg}</button>
        <button class="nommer" data-do="plan-regler"><b>${plan.name}</b><span>${subtitle(plan)}</span></button>
        <button class="rond" data-do="plan-annuler" aria-label="Annuler le dernier geste">${undoSvg}</button>
        <button class="gros" data-do="plan-jouer">Essayer</button></header>
      <div class="planche"></div>
      <div class="geste"><p role="status"></p><button class="fin" data-do="plan-taille"></button><button class="fin" data-do="plan-oter">Ôter</button></div>
      <div class="casier"><button class="nuit" data-do="plan-regler">${ICONS.navire}<span>Navires et monstres</span></button>
        <div>${kinds.map((k) => `<button data-do="plan-outil" data-arg="${k}"><i></i><span>${nameOf(k, plan.sea)}</span></button>`).join('')}</div></div></section>`);
    for (const b of app.ui.screen.querySelectorAll('[data-do="plan-outil"]')) b.firstChild.append(stamp(b.dataset.arg, 40, plan.sea));
    fit();
    status();
  }

  // La carte prend toute la place qui reste, à la forme qu'aura la mer sur cet écran.
  function fit() {
    const box = $('.planche');
    if (!box) return;
    const size = half(app.world.playAspect());
    const { w, h } = chartSize(size);
    const scale = Math.min(box.clientWidth / w, box.clientHeight / h);
    if (!(scale > 0)) return;
    const chart = new PlanChart(plan, size, Math.min(1.3, scale * Math.min(2.5, devicePixelRatio)));
    board.chart = chart;
    const { canvas } = chart;
    canvas.style.width = `${w * scale}px`;
    canvas.style.height = `${h * scale}px`;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'La carte. Entrée pose un objet, Espace choisit le suivant, les flèches le déplacent, Suppr l’ôte.');
    canvas.addEventListener('pointerdown', grab);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);
    canvas.addEventListener('keydown', key);
    box.replaceChildren(canvas);
    SeaChart.fonts().then(() => {
      chart.key = '';
      if (board?.chart === chart) redraw();
    });
    redraw();
  }

  function redraw() {
    const { chart, picked, grab: held } = board;
    chart.draw({ picked, guide: !!held?.moved });
  }
  // Un objet posé rebondit un peu.
  function bounce() {
    const { chart } = board;
    const from = performance.now();
    const step = (now) => {
      if (board?.chart !== chart || board.grab?.moved) return;
      const k = Math.min(1, (now - from) / 170);
      chart.draw({ picked: board.picked, pop: (1 - k) ** 2 });
      if (k < 1) requestAnimationFrame(step);
    };
    if (!app.world.reduced) requestAnimationFrame(step);
  }

  const count = (kind) => plan.pieces.filter((p) => p[0] === kind).length;
  // La ligne sous la carte : ce qu'on fait, ou pourquoi on ne peut pas.
  function status(refusal = '') {
    const { tool, size, picked, past } = board;
    const piece = plan.pieces[picked];
    const kind = piece?.[0] ?? tool;
    const { most, sizes, edge } = PIECES[kind];
    const name = nameOf(kind, plan.sea);
    const line = $('.geste p');
    if (!line) return;
    clearTimeout(board.note);
    line.classList.toggle('refus', !!refusal);
    line.textContent = typo(refusal || (piece
      ? edge ? 'Arrivée. Les navires viendront d’ici.' : kind === 'porte' ? `${name}. Elles vont par deux.` : `${name}. Glisse pour déplacer.`
      : edge ? 'Touche un bord : d’où viennent les navires ?' : `${name}, ${count(kind)} sur ${most}. Touche la mer.`));
    if (refusal) board.note = setTimeout(() => board && place === 'planche' && status(), 3200);
    const b = $('[data-do="plan-taille"]');
    b.hidden = sizes.length < 2;
    b.textContent = SIZES[piece ? piece[3] : Math.min(size, sizes.length - 1)] ?? '';
    b.setAttribute('aria-label', `Taille : ${b.textContent}`);
    $('[data-do="plan-oter"]').hidden = !piece;
    $('[data-do="plan-annuler"]').disabled = !past.length;
    for (const o of app.ui.screen.querySelectorAll('[data-do="plan-outil"]')) o.setAttribute('aria-pressed', String(o.dataset.arg === tool));
  }

  // Garde l'état d'avant le geste, puis enregistre.
  function commit(before) {
    if (before === JSON.stringify(plan.pieces)) return;
    board.past.push(before);
    if (board.past.length > PAST) board.past.shift();
    delete plan.stars; // ce n'est plus la mer qu'on a gagnée
    save();
  }

  const fits = (kind, p, r) => {
    const { hw, hh } = board.chart.sea;
    return PIECES[kind].edge || (Math.abs(p.x) < hw - 1 && Math.abs(p.y) < hh - 1 && allowed(kind, p, r, reserved(plan, board.chart.sea)));
  };
  const noted = (kind, p, size) => [kind, ...noteOf(kind, p.x, p.y, board.chart.sea, sizeOf([kind, 0, 0, size])), size];

  // Pose un objet neuf. Renvoie vrai s'il tient là.
  function put(p) {
    const { tool } = board;
    const size = Math.min(board.size, PIECES[tool].sizes.length - 1);
    const refuse = (why) => {
      board.picked = -1;
      redraw();
      status(why);
      return false;
    };
    if (count(tool) >= PIECES[tool].most) return refuse(`${PIECES[tool].most} au plus. Ôtes-en ou déplaces-en.`);
    if (!fits(tool, p, sizeOf([tool, 0, 0, size]))) return refuse(Math.hypot(p.x, p.y) < 40 ? 'L’île et le chenal du port restent libres.' : 'Trop près du bord.');
    plan.pieces.push(noted(tool, p, size));
    board.picked = plan.pieces.length - 1;
    app.sound.play('clic');
    bounce();
    return true;
  }

  // --- Au doigt, à la souris --------------------------------------------------------

  function grab(e) {
    if (board.grab) return;
    const { chart } = board;
    const p = chart.spot(e.clientX, e.clientY);
    const before = JSON.stringify(plan.pieces);
    const reach = (e.pointerType === 'touch' ? 18 : 8) * (chart.w / chart.canvas.getBoundingClientRect().width / chart.k);
    const i = chart.find(p, reach);
    if (i >= 0) board.picked = i;
    else if (!put(p)) return;
    const at = spotOf(plan.pieces[board.picked], chart.sea);
    board.grab = { id: e.pointerId, before, dx: i >= 0 ? at.x - p.x : 0, dy: i >= 0 ? at.y - p.y : 0, x: e.clientX, y: e.clientY, moved: false };
    chart.canvas.setPointerCapture?.(e.pointerId);
    if (i >= 0) redraw();
    status();
  }
  function drag(e) {
    const held = board.grab;
    if (held?.id !== e.pointerId) return;
    if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return;
    held.moved = true;
    const p = board.chart.spot(e.clientX, e.clientY);
    move({ x: p.x + held.dx, y: p.y + held.dy });
  }
  // L'objet suit, et s'arrête au dernier endroit permis.
  function move(p) {
    const [kind, , , size] = plan.pieces[board.picked];
    if (!fits(kind, p, sizeOf(plan.pieces[board.picked]))) return false;
    plan.pieces[board.picked] = noted(kind, p, size);
    redraw();
    return true;
  }
  function drop(e) {
    const held = board?.grab;
    if (held?.id !== e.pointerId) return;
    board.grab = null;
    commit(held.before);
    redraw();
    status();
  }

  function key(e) {
    const { pieces } = plan;
    const before = JSON.stringify(pieces);
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const at = pieces[board.picked] && spotOf(pieces[board.picked], board.chart.sea);
    if (step && at) {
      const [kind, deg] = pieces[board.picked];
      const far = e.shiftKey ? 5 : 1;
      if (PIECES[kind].edge) pieces[board.picked] = [kind, (deg + (step[0] + step[1]) * 3 * far + 360) % 360, 100, 0];
      else move({ x: at.x + step[0] * far, y: at.y + step[1] * far });
    } else if (e.key === 'Enter') {
      // Au premier endroit libre, en tournant autour de l'île
      const free = Array.from({ length: 72 }, (_, i) => ({ x: Math.cos(i * 0.61) * (24 + (i % 4) * 5), y: Math.sin(i * 0.61) * (24 + (i % 4) * 5) }))
        .find((p) => fits(board.tool, p, 4.4) && board.chart.find(p, 7) < 0);
      if (free) put(free);
    } else if (e.key === ' ' && pieces.length) board.picked = (board.picked + 1) % pieces.length;
    else if (e.key === 'Delete' || e.key === 'Backspace') return actions['plan-oter']();
    else return;
    e.preventDefault();
    commit(before);
    redraw();
    status();
  }

  // --- Les navires et les monstres --------------------------------------------------

  const stepper = (name, arg, n, lo, hi, label) => `<div class="pas"><button data-do="${name}" data-arg="${arg}-1" aria-label="${label} : moins" ${n > lo ? '' : 'disabled'}>−</button><b>${n}</b><button data-do="${name}" data-arg="${arg}+1" aria-label="${label} : plus" ${n < hi ? '' : 'disabled'}>+</button></div>`;

  // On n'invite que les maîtres qu'on a déjà vaincus.
  const beatenIn = (sea) => saved().seas[sea].won > 0 || gates.open;

  function showNight() {
    app.mode = 'atelier';
    place = 'reglages';
    const { boss } = SEAS[plan.sea];
    const met = beatenIn(plan.sea);
    const arrow = (step, label) => `<button class="fleche" data-do="plan-mer" data-arg="${step}" aria-label="${label}">${chevronSvg}</button>`;
    app.ui.show('panneau plein', `<section class="carte etroite regie"><header><h2>La nuit</h2></header>
      <label class="nom" for="plan-nom">Nom de la mer<input id="plan-nom" type="text" maxlength="${NAME_LONG}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>
      <div class="mers">${arrow(-1, 'Mer précédente')}<div aria-live="polite"><b>${SEAS[plan.sea].name}</b><span>Changer de mer ôte ce qui n’y vit pas</span></div>${arrow(1, 'Mer suivante')}</div>
      <h3>Le ciel</h3>${chips('plan-ciel', skiesFor(plan.sea).map((id) => [id, WEATHER[id].name]), plan.sky)}<p class="note">${WEATHER[plan.sky].text}</p>
      ${plan.boss ? '' : `<h3>Et au milieu de la nuit</h3>${chips('plan-puis', [['', 'Rien ne change'], ...TURNS[plan.sea].filter((id) => id !== plan.sky).map((id) => [id, WEATHER[id].name])], plan.then)}`}
      <h3>Les navires</h3>
      ${plan.boss ? `<p class="note">Avec ${lower(MASTERS[boss])}, ils arrivent sans fin, jusqu’à sa défaite.</p>` : `<div class="regle"><span>Combien</span>${stepper('plan-compte', 'navires', plan.ships, 3, SHIPS_MOST, 'Navires')}</div>`}
      ${chips('plan-rythme', PACES.map((p, i) => [String(i), p.name]), String(plan.pace))}
      ${chips('plan-flotte', FLEETS.map((p, i) => [String(i), p.name]), String(plan.fleet))}
      <h3>Les monstres</h3>
      <ul class="betes">${foesFor(plan.sea).map((id) => `<li class="regle ${plan.foes[id] ? 'la' : ''}">${ICONS[id]}<span>${FOES[id].name}</span>${stepper('plan-monstre', id, plan.foes[id] ?? 0, 0, FOE_MOST, FOES[id].name)}</li>`).join('')}</ul>
      <label class="regle ${met ? '' : 'ferme'}" for="plan-chef"><span>${MASTERS[boss]}<small>${met ? 'La nuit finit quand on l’a vaincu.' : 'Bats-le d’abord dans sa mer.'}</small></span><input type="checkbox" id="plan-chef" ${plan.boss ? 'checked' : ''} ${met ? '' : 'disabled'}></label>
      <h3>La carte</h3>
      <div class="pile"><button class="fin" data-do="plan-lots">Tirer les récifs au hasard</button><button class="fin" data-do="plan-vider" ${plan.pieces.length ? '' : 'disabled'}>Tout ôter de la carte</button></div>
      <div class="pile bas"><button class="gros" data-do="plan-carte" data-retour>Voir la carte</button></div></section>`);
    const field = $('#plan-nom');
    field.value = plan.name;
    field.addEventListener('input', () => {
      plan.name = cleanName(field.value).trim() || plan.name;
      save();
    });
    field.addEventListener('keydown', (e) => e.key === 'Enter' && field.blur());
    $('#plan-chef').addEventListener('change', (e) => tune({ boss: e.target.checked }));
  }
  // Change un réglage. La mer n'est plus celle qu'on a gagnée.
  function tune(changes) {
    const { name } = plan;
    Object.assign(plan, changes, { name });
    delete plan.stars;
    save();
    again(showNight);
  }

  // --- Un code venu d'ailleurs ---------------------------------------------------------

  function showPaste() {
    place = 'coller';
    found = null;
    app.ui.show('panneau plein', `<section class="carte etroite"><header><h2>Coller une mer</h2><p>Quelqu’un t’a envoyé une mer ? Copie son message en entier et colle-le ici.</p></header>
      <label class="colis" for="colis">Le message<textarea id="colis" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${HEAD}…"></textarea></label>
      <i class="feuille petite"></i><p id="colis-dit" role="status"></p>
      <div class="pile bas"><button class="fin" data-do="atelier" data-retour>Retour</button></div></section>`);
    $('#colis').addEventListener('input', readPaste);
  }
  async function readPaste() {
    const text = $('#colis').value;
    found = readPlan(await unpack(text, HEAD).catch(() => null));
    const line = $('#colis-dit');
    if (!line || $('#colis').value !== text) return;
    const other = !found && text.includes('PHARE1');
    line.innerHTML = !text.trim() ? '' : typo(found ? `<b>${found.name}</b>. ${subtitle(found)}.<button class="gros" data-do="plan-lire">Ouvrir cette mer</button>`
      : text.includes('AIR1') ? 'Ce code est celui d’un air. Il se colle dans La Veillée, tout en bas.'
      : other ? 'Ce code est celui d’une partie. Il se colle dans Réglages, Changer d’appareil.' : 'Ce code n’est pas complet. Copie le message du premier au dernier signe.');
    const leaf = $('.feuille');
    if (found) hang(leaf, found, 1, 200);
    else leaf.replaceChildren();
  }

  // Le message : un mot, puis le code.
  async function send(button) {
    const code = await pack(bare(plan), HEAD);
    const won = starsOf(plan);
    const text = `Une mer à traverser dans Le Phare : « ${plan.name} ».${won ? ` Je l’ai gagnée avec ${plural(won, 'étoile', 'étoiles')}.` : ''} Colle ce message dans L’atelier des mers.\n${code}`;
    if (await copy(text)) {
      if (button) button.textContent = 'Copié. Colle-le dans un message';
      return;
    }
    const d = app.ui.sheet(`<h3>${plan.name}</h3><p>Copie ce message en entier.</p><textarea rows="6" readonly></textarea>`);
    d.classList.add('a-copier');
    const area = d.querySelector('textarea');
    area.value = text;
    area.select();
  }

  // --- Les boutons ------------------------------------------------------------------------

  const usual = () => (isOpen(saved().sea, saved().seas) ? saved().sea : 'cap');
  function adopt(p) {
    plan = p;
    saved().plans.unshift(plan);
    save();
  }
  const signed = (n) => [n.slice(0, -2), Number(n.slice(-2))];

  const actions = {
    atelier: () => {
      if (app.mode !== 'atelier') app.rest();
      showList();
    },
    'plan-ouvrir': (key) => {
      plan = planAt(key);
      showPlan();
    },
    'plan-neuf': () => {
      adopt(blankPlan(usual()));
      openBoard();
    },
    'plan-hasard': () => {
      plan = { ...drawLots(usual(), half(app.world.playAspect())), lots: true };
      showPlan();
    },
    'plan-coller': showPaste,
    'plan-lire': () => {
      if (!found) return;
      plan = found;
      showPlan();
    },
    'plan-garder': () => {
      if (app.mode !== 'atelier') app.rest();
      const { stars, lots, ...copyOf } = structuredClone(plan);
      adopt(copyOf);
      openBoard();
    },
    'plan-dessiner': () => {
      if (app.mode !== 'atelier') app.rest();
      openBoard();
    },
    // Depuis la pause : à la planche si la mer est à soi, sinon à sa fiche.
    'plan-revoir': () => {
      app.rest();
      if (own()) openBoard();
      else showPlan();
    },
    'plan-jeter': () => {
      const b = $('[data-do="plan-jeter"]');
      if (!b.dataset.sure) {
        b.dataset.sure = 1;
        b.textContent = 'La jeter pour de bon ?';
        return;
      }
      saved().plans.splice(saved().plans.indexOf(plan), 1);
      save();
      showList();
    },
    'plan-envoyer': () => send($('[data-do="plan-envoyer"]')),
    'plan-jouer': () => {
      const why = lack(plan);
      if (!why) return app.play(trialFrom(plan));
      if (place !== 'planche') actions['plan-dessiner']();
      status(why);
    },
    'plan-tour': () => app.sail(plan),
    // La planche
    'plan-fermer': () => {
      board = null;
      if (plan.pieces.length || Object.keys(plan.foes).length) return showPlan();
      saved().plans.splice(saved().plans.indexOf(plan), 1); // rien dessus : on ne la garde pas
      save();
      showList();
    },
    'plan-outil': (kind) => {
      Object.assign(board, { tool: kind, picked: -1 });
      redraw();
      status();
    },
    'plan-taille': () => {
      const piece = plan.pieces[board.picked];
      const before = JSON.stringify(plan.pieces);
      const { length } = PIECES[piece?.[0] ?? board.tool].sizes;
      const size = ((piece ? piece[3] : Math.min(board.size, length - 1)) + 1) % length;
      board.size = size;
      if (piece) {
        const p = spotOf(piece, board.chart.sea);
        plan.pieces[board.picked] = noted(piece[0], p, size);
        commit(before);
        bounce();
      }
      redraw();
      status();
    },
    'plan-oter': () => {
      if (board.picked < 0) return;
      const before = JSON.stringify(plan.pieces);
      plan.pieces.splice(board.picked, 1);
      board.picked = -1;
      commit(before);
      redraw();
      status();
    },
    'plan-annuler': () => {
      if (!board.past.length) return;
      plan.pieces = JSON.parse(board.past.pop());
      board.picked = -1;
      save();
      redraw();
      status();
    },
    // La nuit
    'plan-regler': showNight,
    'plan-carte': showBoard,
    'plan-mer': (step) => {
      const list = SEA_IDS.filter((id) => id === plan.sea || isOpen(id, saved().seas));
      const sea = list[(list.indexOf(plan.sea) + Number(step) + list.length) % list.length];
      const { boss, ...rest } = moveTo(plan, sea);
      board.past = []; // les gestes d'avant parlaient d'une autre mer
      tune({ ...rest, boss: boss && beatenIn(sea) });
    },
    'plan-ciel': (sky) => tune({ sky, then: plan.then === sky ? '' : plan.then }),
    'plan-puis': (then) => tune({ then: then ?? '' }),
    'plan-compte': (n) => tune({ ships: Math.max(3, Math.min(SHIPS_MOST, plan.ships + signed(n)[1])) }),
    'plan-rythme': (i) => tune({ pace: Number(i) }),
    'plan-flotte': (i) => tune({ fleet: Number(i) }),
    'plan-monstre': (arg) => {
      const [id, d] = signed(arg);
      const { [id]: n = 0, ...foes } = plan.foes;
      const now = Math.max(0, Math.min(FOE_MOST, n + d));
      tune({ foes: now ? { ...plan.foes, [id]: now } : foes });
    },
    'plan-lots': () => {
      board.past.push(JSON.stringify(plan.pieces));
      plan.pieces = drawLots(plan.sea, half(app.world.playAspect())).pieces;
      delete plan.stars;
      save();
      showBoard();
    },
    'plan-vider': () => {
      board.past.push(JSON.stringify(plan.pieces));
      plan.pieces = [];
      save();
      showBoard();
    },
  };

  return {
    actions,
    finish,
    rounded,
    resize: () => place === 'planche' && app.mode === 'atelier' && fit(),
  };
}
