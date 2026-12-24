// Les écrans de « Chacun son quart » : l'équipage, le passage du téléphone, le compte de chacun et les phares qui poussent.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS } from './seas.js';
import { COATS, FORMS, LENGTHS, MOST, NAME_MAX, doubled, floors, goalsOf, mateFor, playerNow, prizes, ranking, roundOf, standing, starsAt, starsInDrills, summit } from './relay.js';
import { GAMES } from './relaygames.js';
import { chips, stars, starsOf } from './bits.js';
import { KEEPERS } from './keepers.js';
import { portrait } from './portraits.js';
import { of, plural } from './text.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const headline = (names) => (names.length > 1 ? 'Égalité !' : `${names[0]} gagne !`);
export const both = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0]);

// Le compte d'un jeu, en toutes lettres puis en grand.
export const words = (game, score) => (game.tenths ? `${(score / 10).toFixed(1).replace('.', ',')} ${score < 20 ? 'seconde' : 'secondes'}` : plural(score, ...game.unit));
export const figure = (game, score) => (game.tenths ? (score / 10).toFixed(1).replace('.', ',') : String(score));
const unitOf = (game, score) => (game.tenths ? (score < 20 ? 'seconde' : 'secondes') : game.unit[score > 1 ? 1 : 0]);

// --- Les phares ---------------------------------------------------------------------

// Le crépi de chacun : un motif qui se répète le long de la tour.
const WEAVES = {
  bandes: (c) => `<rect width="60" height="13" fill="${c}"/>`,
  damier: (c) => `<path d="M0 0h10v13H0zM20 0h10v13H20zM40 0h10v13H40zM10 13h10v13H10zM30 13h10v13H30zM50 13h10v13H50z" fill="${c}"/>`,
  spirale: (c) => `<path d="M0 0L60 26V39L0 13zM0 26V13L60 39V52z" fill="${c}"/><path d="M0 -13V-26L60 0V13z" fill="${c}"/>`,
  pois: (c) => `<g fill="${c}"><circle cx="30" cy="7" r="4.6"/><circle cx="20" cy="20" r="4.6"/><circle cx="40" cy="20" r="4.6"/><circle cx="10" cy="7" r="4.6"/><circle cx="50" cy="7" r="4.6"/></g>`,
  chevrons: (c) => `<path d="M0 13L15 0 30 13 45 0 60 13V24L45 11 30 24 15 11 0 24z" fill="${c}"/>`,
  rayures: (c) => `<path d="M5 0h8v26H5zM21 0h8v26H21zM37 0h8v26H37zM53 0h8v26H53z" fill="${c}"/>`,
};
const SHADE = '<linearGradient id="t-ombre"><stop offset="0" stop-color="#04141c" stop-opacity=".34"/><stop offset=".42" stop-color="#04141c" stop-opacity="0"/><stop offset="1" stop-color="#04141c" stop-opacity=".5"/></linearGradient>';
const weave = ({ id, color, weave: kind }) => `<pattern id="t-${id}" width="60" height="26" x="-30" patternUnits="userSpaceOnUse"><rect width="60" height="26" fill="#fff3d9"/>${WEAVES[kind](color)}</pattern>`;

// Une tour, son sommet à l'origine : elle s'élargit vers le bas.
function shaft(coat, long, lit) {
  const foot = 9.5 + long * 0.045;
  const body = `M-9.500 0h19L${foot.toFixed(1)} ${long}H-${foot.toFixed(1)}z`;
  return `<path d="${body}" fill="url(#t-${coat.id})"/><path d="${body}" fill="url(#t-ombre)"/>
    <path d="M-13 -3h26v4h-26z" fill="#2b3f4a"/><path d="M-7.500 -15h15v12h-15z" fill="${lit ? '#ffe9b0' : '#5d7884'}"/><path d="M-2.500 -15v12M2.500 -15v12" stroke="#2b3f4a" stroke-width="1.200"/>
    <path d="M-10.500 -15L0 -25 10.500 -15z" fill="${coat.color}"/><circle cy="-26" r="2" fill="#fff3d9"/>`;
}

// Le portrait d'un gardien : le haut de son phare, dans un rond.
export const badge = (coat, lit = false) => `<svg class="ecusson" viewBox="0 0 48 48" aria-hidden="true"><defs>${weave(coat)}${SHADE}<clipPath id="t-rond"><circle cx="24" cy="24" r="24"/></clipPath></defs>
  <g clip-path="url(#t-rond)"><path d="M0 0h48v48H0z" fill="#12475a"/>${lit ? '<path d="M24 15L-6 2v26zM24 15L54 2v26z" fill="#ffd58a" opacity=".5"/>' : ''}<g transform="translate(24 29)">${shaft(coat, 30, true)}</g></g></svg>`;

const LOW = 30; // hauteur d'un phare sans étage
const HIGH = 176; // et du plus haut possible
export const STAGE = { w: 360, h: 256, top: 14, ground: 236 }; // le dessin des phares, du ciel à la mer
const rise = (party, floor) => LOW + (floor * (HIGH - LOW)) / summit(party);
// Où écrire le nom et les étages d'un phare. À cinq ou six, un nom sur deux descend d'une ligne.
export const signs = (party, i, floor) => ({ x: (STAGE.w / party.crew.length) * (i + 0.5), name: STAGE.ground + 25 + (party.crew.length > 4 && i % 2 ? 17 : 0), count: STAGE.ground - rise(party, floor) - 34 });

// Les phares de tous, côte à côte. `from` : leurs étages d'avant, d'où ils poussent. `won` : ceux qui s'allument. `bare` : sans les mots, avec cette marge de chaque côté, pour l'affiche.
export function towers(party, now, { from = now, won = [], bare = 0 } = {}) {
  const n = party.crew.length;
  const { w, ground } = STAGE;
  const gap = w / n;
  const beams = [];
  const cols = party.crew.map((p, i) => {
    const coat = COATS[p.coat];
    const { x, name, count } = signs(party, i, now[i]);
    const h = rise(party, now[i]);
    const lit = won.includes(i);
    if (lit) beams.push(`<g class="eventail" fill="url(#t-feu)" transform="translate(${x.toFixed(1)} ${(ground - h - 9).toFixed(1)})"><path d="M0 0L-210 -40V40z"/><path d="M0 0L210 -40V40z"/></g>`);
    return `<g transform="translate(${x.toFixed(1)} ${ground})">
      <g clip-path="url(#t-sol)"><g class="pousse" style="--creux: ${(h - rise(party, from[i])).toFixed(1)}px; --rang: ${i}"><g transform="translate(0 ${(-h).toFixed(1)})">${shaft(coat, h + 60, lit)}</g></g></g>
      <ellipse cy="3" rx="${Math.min(26, gap * 0.44).toFixed(1)}" ry="6" fill="#22333b"/>
      ${bare ? '' : `<text y="${name - ground}">${esc(p.name)}</text><text class="etages" y="${(count - ground).toFixed(1)}">${now[i]}</text>`}</g>`;
  });
  return `<svg class="phares" xmlns="http://www.w3.org/2000/svg" viewBox="${-bare} -${STAGE.top} ${w + bare * 2} ${bare ? STAGE.h + STAGE.top : n > 4 ? 298 : 282}" role="img" aria-label="${party.crew.map((p, i) => `${esc(p.name)} : ${plural(now[i], 'étage', 'étages')}`).join(', ')}">
    <defs>${party.crew.map((p) => weave(COATS[p.coat])).join('')}${SHADE}<radialGradient id="t-feu" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="200"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd58a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient><clipPath id="t-sol"><path d="M-400 -400h800v403h-800z"/></clipPath></defs>
    ${beams.join('')}${cols.join('')}${bare ? '' : `<path class="flot" d="M0 ${ground + 6}q15 -5 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0" />`}</svg>`;
}

// --- Les écrans -----------------------------------------------------------------------

export const RELAY_SCREENS = {
  // L'équipage : qui joue, et combien de jeux. `run` : une soirée laissée en route.
  relayCrew({ crew, count, run, alone }, touch) {
    const people = crew.filter((p) => !p.mate).length;
    const guest = crew.find((p) => p.mate);
    const next = mateFor(crew);
    const row = (p, i) => `<li style="--robe: ${COATS[p.coat].color}">
      <button class="robe-de" data-do="relais-robe" data-arg="${i}" aria-label="Changer le phare ${of(esc(p.name))}">${badge(COATS[p.coat])}</button>
      ${p.mate ? `<span class="invite">${portrait(p.mate)}${p.name}</span><button class="petit" data-do="relais-petit" data-arg="${i}" aria-label="${p.name} : ${FORMS[p.form - 1]}. Changer">${FORMS[p.form - 1]}</button>`
        : `<input type="text" data-gardien="${i}" value="${esc(p.name)}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Nom du gardien ${i + 1}">
      <button class="petit" data-do="relais-petit" data-arg="${i}" aria-pressed="${p.small}">Petit</button>`}
      <button class="ote" data-do="relais-moins" data-arg="${i}" aria-label="Retirer ${esc(p.name)}" ${crew.length < 3 || (people < 2 && !p.mate) ? 'disabled' : ''}>×</button></li>`;
    this.show('panneau', `<section class="carte etroite quart"><header><h2>Chacun son quart</h2><p>${alone ? 'Seul contre les gardiens du phare.' : touch ? 'Un seul téléphone, qu’on se passe.' : 'Un seul écran, chacun son tour.'} Des jeux de trente secondes, et la même mer pour tout le monde.</p></header>
      ${run ? `<button class="gros" data-do="relais-reprendre">Reprendre, jeu ${run.round + 1} sur ${run.games.length}</button>` : ''}
      <ul class="equipage">${crew.map(row).join('')}</ul>
      ${crew.length < MOST ? `<div class="deux"><button class="fin" data-do="relais-plus">Ajouter quelqu’un</button>${next ? `<button class="fin" data-do="relais-plus" data-arg="${next}">Inviter ${KEEPERS[next].name}</button>` : ''}</div>` : ''}
      <p class="mention">« Petit » : une lumière plus large et une mer plus lente, pour les plus jeunes.${guest ? ` ${guest.name} joue sans toucher au téléphone : règle sa forme du soir.` : ''}</p>
      ${chips('relais-jeux', LENGTHS.map((n) => [n, `${n} jeux`]), count)}
      <div class="pile bas"><button class="${run ? 'fin' : 'gros'}" data-do="relais-partir">${run ? 'Nouvelle soirée' : 'Commencer'}</button>${alone ? '<button class="fin" data-do="relais-liste">Un jeu à la fois</button>' : ''}<button class="fin" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
    const { screen } = this;
    for (const field of screen.querySelectorAll('[data-gardien]')) {
      field.addEventListener('focus', () => field.select());
      field.addEventListener('input', () => this.on.action('relais-nom', { i: Number(field.dataset.gardien), text: field.value }));
      field.addEventListener('keydown', (e) => e.key === 'Enter' && field.blur());
    }
  },

  // On passe le téléphone : à qui le tour, quel jeu, et ce qu'il faut battre.
  relayCall(party, touch) {
    const { game, sea } = roundOf(party);
    const { crew, round, games, turn } = party;
    const p = crew[playerNow(party)];
    const [best] = ranking(party, round);
    const last = doubled(party);
    const people = crew.filter((k) => !k.mate).length;
    this.show('panneau', `<section class="carte etroite quart passage" style="--robe: ${COATS[p.coat].color}"><header>${badge(COATS[p.coat], true)}<h2>${esc(p.name)}</h2>
        <p>${turn === 0 || people < 2 ? `Jeu ${round + 1} sur ${games.length}${last ? '. <em>Il compte double !</em>' : ''}` : touch ? 'Passe-lui le téléphone.' : 'Laisse-lui la place.'}</p></header>
      <div class="danger">${ICONS[game.icon]}<p><b>${game.name}</b>${(!touch && game.mouse) || game.text}</p></div>
      <p class="mention">${SEAS[sea].name}${game.hide ? '' : `, ${game.time ?? 30} secondes`}.${best ? ` À battre : ${words(game, best.score)}, par ${esc(crew[best.who].name)}.` : ''}</p>
      <div class="pile bas"><button class="gros" data-do="relais-a-moi">C’est à moi</button><button class="fin" data-do="relais-pause" data-retour>Arrêter là pour ce soir</button></div></section>`);
  },

  // Le compte de celui qui vient de jouer, et où il se place.
  relayMark(party, who, score) {
    const { game } = roundOf(party);
    const { crew, round, turn } = party;
    const board = ranking(party, round);
    const mine = board.find((r) => r.who === who);
    const next = turn < crew.length ? crew[playerNow(party)] : null;
    const first = mine.place === 0 && board.length > 1;
    this.show('panneau', `<section class="carte etroite quart compte-de" style="--robe: ${COATS[crew[who].coat].color}"><header>${badge(COATS[crew[who].coat], first)}<h2>${esc(crew[who].name)}</h2></header>
      <div class="chiffres"><div><b class="grand">${figure(game, score)}</b><span>${unitOf(game, score)}</span></div></div>
      ${board.length > 1 ? `<ol class="rangs">${board.map((r) => this.relayRow(party, r, figure(game, r.score), r.who === who)).join('')}</ol>` : ''}
      <div class="pile bas"><button class="gros" data-do="relais-suite" data-retour>${next ? `Au tour ${of(esc(next.name))}` : 'Voir les phares'}</button></div></section>`);
  },
  relayRow: (party, r, text, here) => `<li class="${here ? 'ici' : ''}" style="--robe: ${COATS[party.crew[r.who].coat].color}"><i>${r.place + 1}</i><b>${esc(party.crew[r.who].name)}</b><span>${text}</span></li>`,

  // Les phares poussent des étages gagnés à ce jeu.
  relayTowers(party) {
    const { round, games, crew } = party;
    const { game } = roundOf(party);
    const [was, now] = [floors(party, round), floors(party, round + 1)];
    const list = ranking(party, round);
    const tops = list.filter((r) => r.place === 0 && r.gain).map((r) => esc(crew[r.who].name));
    const left = games.length - round - 1;
    this.show('panneau', `<section class="carte etroite quart"><header><h2>${game.name}</h2><p>${tops.length === crew.length ? 'Tout le monde à égalité !' : tops.length ? `${both(tops)} ${tops.length > 1 ? 'l’emportent' : 'l’emporte'}.` : 'Personne n’a marqué. La mer, elle, est contente.'}</p></header>
      ${towers(party, now, { from: was })}
      <ol class="rangs">${list.map((r) => this.relayRow(party, r, r.gain ? `+ ${plural(r.gain, 'étage', 'étages')}` : 'rien')).join('')}</ol>
      <div class="pile bas"><button class="gros" data-do="relais-jeu" data-retour>${left === 1 ? 'Dernier jeu, il compte double' : `Jeu ${round + 2} sur ${games.length}`}</button></div></section>`);
  },

  // La fin : le phare du vainqueur s'allume, et chacun a son prix.
  relayEnd(party) {
    const { crew } = party;
    const board = standing(party);
    const won = board.filter((r) => r.place === 0).map((r) => r.who);
    const names = won.map((i) => esc(crew[i].name));
    const [all, was] = [floors(party), floors(party, party.games.length - 1)];
    this.show('panneau', `<section class="carte etroite quart"><header><h2>${headline(names)}</h2><p>${names.length > 1 ? `${both(names)} ont des phares de la même taille.` : `${plural(board[0].total, 'étage', 'étages')}. On voit son phare depuis Lisbonne.`}</p></header>
      ${towers(party, all, { from: was, won })}
      <ul class="guide palmares">${prizes(party).map((p) => `<li>${ICONS[p.icon]}<div><b>${esc(crew[p.who].name)}</b><p>${p.text}</p></div></li>`).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="relais-revanche">La revanche</button><div class="deux trio"><button class="fin" data-do="relais-affiche">L’affiche</button><button class="fin" data-do="relais-equipage">L’équipage</button><button class="fin" data-do="titre" data-retour>L’accueil</button></div></div></section>`);
  },

  // Tous les jeux, un par un, avec ses records.
  relayGames(tops) {
    this.show('panneau', `<section class="carte"><header><h2>Trente secondes</h2><p>Un jeu à la fois, contre ton propre record.<br>${starsOf(starsInDrills(tops), GAMES.length * 3) || 'Trois étoiles à prendre dans chacun.'}</p></header>
      <ul class="epreuves quarts">${GAMES.map((g) => `<li><button data-do="relais-un" data-arg="${g.id}">${ICONS[g.icon]}<b>${g.name}</b>${stars(starsAt(g, tops[g.id] ?? 0))}<small>${tops[g.id] ? words(g, tops[g.id]) : 'Jamais essayé'}</small></button></li>`).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
  },
  // Ce qu'on vient de faire, le record, et ce qu'il faut pour l'étoile suivante.
  relayScore({ game, score, old, next }) {
    const n = starsAt(game, score);
    const goal = goalsOf(game)[n];
    const said = !score ? 'La mer a gagné, cette fois.' : score > old ? (old ? `Nouveau record ! L’ancien : ${figure(game, old)}.` : 'Ton premier record.') : `Ton record : ${figure(game, old)}.`;
    const more = `<button class="${n === 3 ? 'gros' : 'fin'}" data-do="relais-un" data-arg="${next.id}">Suivant : ${next.name}</button>`;
    const again = `<button class="${n === 3 ? 'fin' : 'gros'}" data-do="relais-un" data-arg="${game.id}">Réessayer</button>`;
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve"><header><h2>${game.name}</h2></header>
      <div class="gagnees n${n}">${stars(n)}</div>
      <div class="chiffres"><div><b class="grand">${figure(game, score)}</b><span>${unitOf(game, score)}</span></div></div>
      <header><p>${said}${goal ? ` ${['Première', 'Deuxième', 'Troisième'][n]} étoile à ${figure(game, goal)}.` : ''}</p></header>
      <div class="pile">${n === 3 ? more + again : again + more}<button class="fin" data-do="relais-liste" data-retour>Tous les jeux</button></div></section>`);
  },

  // En jeu : le nom, la montre et le compte. Rien d'autre.
  relayHud(n) {
    const { relay: turn } = n;
    const { game } = turn;
    this.set('nuit-nom', turn.who);
    this.set('nuit-reste', game.hide ? turn.note : `${Math.ceil(turn.left)} s`);
    this.set('score-val', figure(game, turn.score));
    this.set('serie', turn.beat ? `à battre : ${figure(game, turn.beat)}` : '');
    const g = document.getElementById('jauge');
    if (this.last.gauge !== !game.hide) g.hidden = !(this.last.gauge = !game.hide);
    const b = document.getElementById('btn-eclat');
    if (b.hidden !== !game.button) b.hidden = !game.button;
    if (game.hide) return;
    const wide = `${((turn.left / turn.span) * 100).toFixed(1)}%`;
    if (this.last.wide !== wide) g.firstChild.style.width = this.last.wide = wide;
    const low = turn.left < 6;
    if (this.last.low !== low) g.classList.toggle('bas', (this.last.low = low));
  },
};
