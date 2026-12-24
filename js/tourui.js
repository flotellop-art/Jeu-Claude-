// Les écrans de la Tournée : la carte marine, le coffre à trouvailles, l'escale et la fin du voyage.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS, chevronSvg, lanternSvg } from './icons.js';
import { SEAS, WEATHER, hazards } from './seas.js';
import { FOES, MASTERS } from './bestiary.js';
import { FINDS, PORT_WORK, PRICE, ROWS, STOPS, ahead, chartOf, findOf, has, litStops, stopOf } from './tour.js';
import { MEETINGS, MEETING_IDS } from './meetings.js';
import { VIGNETTES } from './vignettes.js';
import { drawAtlas, layout } from './atlas.js';
import { windName } from './winds.js';
import { fmt, lower, many, plural, typo } from './text.js';

// Ursule, la patronne de la Bernique.
const URSULE = {
  depart: 'Vingt-six ans que je pose des bouées, et la mer les range ailleurs. Monte. La Bernique est lente, mais elle connaît la route.',
  route: [
    'Celle-là s’est rallumée du premier coup. Les lampes, ça se vexe, mais ça revient.',
    'À gauche ou à droite, c’est pareil : il fait noir des deux côtés.',
    'Le moteur fait un bruit nouveau. Je l’ai appelé Gérard.',
    'Choisis. Moi, je tiens la barre et la cafetière.',
    'Une lanterne, ça se soigne. Pense aux escales.',
    'Regarde derrière nous. Des lumières, comme des miettes. On saura rentrer.',
    'C’est lui qui a soufflé. Je reste à quai, et je laisse tourner Gérard.',
  ],
  gagne: 'Regarde-moi ça. On dirait que quelqu’un a recousu la côte avec du fil doré.',
  perdu: 'Allez, remonte à bord. On repassera. On repasse toujours.',
};
const SOURCES = {
  depart: ['La Tournée', 'Cette nuit, tous les phares de la côte se sont éteints d’un coup. Le bateau des balises passe te prendre pour les rallumer. Emporte une chose, une seule.'],
  epave: ['', 'Les coffres sont encore au sec. Tu n’as de place que pour une chose.'],
  lueur: ['Rapporté à bord', 'Ursule a fait de la place dans la cale. Prends une chose, une seule.'],
  gros: ['Au grenier du phare', 'Sous la bâche, quelqu’un a laissé deux choses. Tu peux en prendre une.'],
  escale: ['Le bric-à-brac du port', 'Tes jetons sont sur le comptoir. Choisis.'],
};

const isLit = (stop) => STOPS[stop.kind].night;
const icon = (stop, done) => ICONS[stop.kind === 'maitre' ? stop.boss : stop.kind === 'grande' ? stop.weather : { nuit: done ? 'allume' : 'phare', gros: done ? 'allume' : 'gros', escale: 'anchor', epave: 'epave', voile: 'sail', lueur: 'lueur' }[stop.kind]];
const title = (stop) => (stop.kind === 'maitre' ? MASTERS[stop.boss] : stop.name);

// La carte et ses étapes, pour une place donnée. `still` : une image, sans rien à toucher.
function atlas(run, w, h, still = false) {
  const map = chartOf(run);
  const l = layout(map, w, h);
  const { path } = run.tour;
  const open = still ? [] : ahead(run).map((s) => s.id);
  const at = (p) => `left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px`;
  const stops = map.stops.map((s) => {
    const done = path.includes(s.id);
    const gone = !done && s.row <= path.length;
    const cls = `etape${s.kind === 'maitre' ? ' maitre' : ''}${done ? (isLit(s) && !(still && run.lives <= 0 && s.id === path.at(-1)) ? ' allumee' : ' faite') : gone ? ' passee' : open.includes(s.id) ? ' ouverte' : ''}`;
    const inside = icon(s, done && cls.includes('allumee'));
    return still ? `<i class="${cls}" style="${at(l.place[s.id])}">${inside}</i>`
      : `<button class="${cls}" style="${at(l.place[s.id])}" data-do="etape" data-arg="${s.id}" aria-pressed="false" aria-label="${title(s)}, ${lower(STOPS[s.kind].name)}, ${SEAS[s.sea].name}${done ? ', déjà fait' : ''}">${inside}</button>`;
  }).join('');
  const boat = still ? '' : `<i class="bernique${path.length ? '' : ' a-quai'}" style="${at(l.place[path.at(-1)] ?? l.port)}">${ICONS.navire}</i>`;
  return { html: `${drawAtlas(map, l, { seed: run.seed, path, open })}${stops}${boat}`, l };
}

const strip = (run, max) => `<div class="etat">
  <span class="feux" role="img" aria-label="${plural(run.lives, 'lanterne', 'lanternes')} sur ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < run.lives ? '' : 'morte'}">${lanternSvg}</i>`).join('')}</span>
  <span role="img" aria-label="${plural(run.tokens, 'jeton', 'jetons')}">${ICONS.jeton}${run.tokens}</span></div>`;

export const TOUR_SCREENS = {
  // La carte entière. `run` : la Tournée en cours, `max` : ses lanternes au complet.
  tourChart(run, max) {
    this.show('tournee', `<section>
      <header><button class="fleche" data-do="titre" data-retour aria-label="Retour à l’accueil">${chevronSvg}</button>${strip(run, max)}<button class="fin" data-do="bord">À bord</button></header>
      <div class="atlas"></div><aside></aside></section>`);
    const box = this.screen.querySelector('.atlas');
    const { html, l } = atlas(run, box.clientWidth, box.clientHeight);
    box.innerHTML = html;
    box.style.setProperty('--taille', `${l.size}px`);
    this.atlas = l;
    const n = run.tour.path.length;
    this.tourSay(n === 0 ? URSULE.depart : URSULE.route[n === ROWS ? 6 : (n - 1 + (run.seed % 6)) % 6]);
  },
  tourSay(text) {
    this.screen.querySelector('aside').innerHTML = typo(`${this.voice('ursule', text)}<p>Touche une étape pour savoir ce qui t’attend.</p>`);
  },

  // Ce qui attend à une étape. `plan` : le contenu de sa nuit, s'il y en a une.
  tourStop(run, stop, plan, open) {
    for (const b of this.screen.querySelectorAll('.etape')) b.setAttribute('aria-pressed', b.dataset.arg === stop.id);
    const kind = STOPS[stop.kind];
    const done = run.tour.path.includes(stop.id);
    const sky = WEATHER[stop.weather];
    const foes = plan && !plan.boss ? [...Object.keys(plan.foes), ...hazards(plan, plan)] : [];
    const about = stop.kind === 'maitre' ? FOES[stop.boss].text : plan ? `<b>${sky.name}.</b> ${sky.text}` : kind.text;
    const sights = foes.length || (plan && !plan.boss) ? `<p class="menaces"><span>${ICONS.navire}${plan.ships}</span>${foes.map((f) => `<span role="img" aria-label="${FOES[f].name}">${ICONS[f]}</span>`).join('')}</p>` : '';
    const go = open ? `<button class="gros" data-do="cap" data-arg="${stop.id}">${stop.kind === 'maitre' ? 'L’affronter' : 'Mettre le cap'}</button>` : `<p class="loin">${done ? 'Tu y es déjà passé.' : stop.row <= run.tour.path.length ? 'La Bernique ne fait pas demi-tour.' : 'Trop loin pour l’instant.'}</p>`;
    this.screen.querySelector('aside').innerHTML = typo(`<h3>${title(stop)}</h3><p class="lieu">${stop.kind === 'maitre' ? SEAS[stop.sea].name : `${kind.name}, ${SEAS[stop.sea].name}`}</p>
      <p>${about}</p>${sights}${open && plan && run.tour.next ? `<p class="promis">${run.tour.next.note}</p>` : ''}<p class="gain">${kind.gain}</p>${go}`);
  },
  // Le bateau glisse jusqu'à l'étape.
  tourSail(id) {
    this.sailTo(this.atlas?.place[id]);
  },
  sailTo(p) {
    const boat = this.screen.querySelector('.bernique');
    if (!boat || !p) return;
    boat.classList.remove('a-quai');
    boat.classList.toggle('demi-tour', p.x < boat.offsetLeft - 1);
    Object.assign(boat.style, { left: `${p.x}px`, top: `${p.y}px` });
    this.screen.firstElementChild.inert = true;
  },

  // Tout ce qu'on transporte, trouvailles d'abord.
  tourBoard(run) {
    const finds = run.tour.finds.map((id) => `<li>${ICONS[id]}<p><b>${findOf[id].name}.</b> ${findOf[id].text}</p></li>`).join('');
    const d = this.sheet(`<h3>À bord de la Bernique</h3>${run.force ? `<p>${windName(run.force)}.</p>` : ''}<ul class="soute">${finds}</ul>${this.ownedList(run.owned, run.sea) || '<p>Pas encore d’amélioration. Tiens une nuit pour en gagner une.</p>'}`);
    d.classList.add('bord');
  },

  // Une trouvaille à prendre. `from` : où on la trouve.
  tourPick(run, from) {
    const [name, text] = SOURCES[from];
    this.show('panneau', `<section class="carte"><header><h2>${name || stopOf(run).name}</h2><p>${text}</p></header>
      ${from === 'depart' ? this.voice('ursule', URSULE.depart) : ''}
      <div class="choix trouvailles">${run.tour.pick.map((id) => `<button data-do="trouver" data-arg="${id}">${ICONS[id]}<b>${findOf[id].name}</b><span>${findOf[id].text}</span></button>`).join('')}</div>
      ${from === 'depart' ? '<div class="pile"><button class="fin" data-do="titre" data-retour>Retour à l’accueil</button></div>' : this.findList(run)}</section>`);
  },
  findList(run) {
    return run.tour.finds.length ? `<div class="possede">${run.tour.finds.map((id) => `<span>${ICONS[id]}${findOf[id].name}</span>`).join('')}</div>` : '';
  },

  // Une rencontre : deux ou trois choix, puis ce qui s'ensuit.
  tourMeet(run, max) {
    const { id, args, after } = run.tour.meeting;
    const { title: name, text, choices } = MEETINGS[id];
    const cost = (c) => (c.cost ? `<em>${c.cost(args, run, (find) => findOf[find].name)}</em>` : '');
    this.show('panneau', `<section class="carte rencontre"><header><i class="medaillon">${VIGNETTES[id]}</i><div><h2>${name}</h2><blockquote>${after ?? text}</blockquote></div></header>
      ${after ? '<div class="pile"><button class="gros" data-do="route">Reprendre la route</button></div>'
    : `<div class="choix">${choices.map((c, i) => `<button data-do="rencontre" data-arg="${i}" ${c.can && !c.can(run, max) ? 'disabled' : ''}>${ICONS[c.icon]}<b>${c.label}</b><span>${c.gain(args)}</span>${cost(c)}</button>`).join('')}</div>`}
      ${strip(run, max)}</section>`);
  },

  // L'escale : une chose à faire, parfois deux.
  tourPort(run, max) {
    const { left, done } = run.tour.port;
    const works = {
      reparer: ['lantern', 'Réparer', run.lives < max ? `Rallume deux lanternes. Il t’en reste ${run.lives} sur ${max}.` : 'Toutes tes lanternes sont allumées.'],
      forger: ['gear', 'Forger', 'Choisis une amélioration à l’atelier du port.'],
      acheter: ['jeton', 'Acheter', `Une trouvaille contre ${PRICE} jetons. Tu en as ${run.tokens}.`],
    };
    this.show('panneau jour', `<section class="carte"><header><h2>${stopOf(run).name}</h2><p>${has(run, 'sardines') ? (left > 1 ? 'Les sardines sont mangées : tu as le temps de faire deux choses.' : 'Encore une chose, et on repart.') : 'La Bernique repart avec la marée. Tu as le temps de faire une chose.'}</p></header>
      <div class="choix">${Object.entries(works).map(([id, [pic, name, text]]) => `<button data-do="escale" data-arg="${id}" ${done.includes(id) || !PORT_WORK[id].can(run, max) ? 'disabled' : ''}>${ICONS[pic]}<b>${name}</b><span>${done.includes(id) ? 'C’est fait.' : text}</span></button>`).join('')}</div>
      <div class="pile"><button class="fin" data-do="escale" data-arg="partir">Larguer les amarres</button></div>
      ${this.findList(run)}</section>`);
  },

  // La fin du voyage : la carte telle qu'on la laisse, et ce qu'on a fait.
  tourEnd({ won, run, best, book, built, letter, feats, opened }) {
    const lit = litStops(run, won);
    const stop = stopOf(run);
    const text = won ? `${MASTERS[stop.boss]} a rendu le feu. De port en port, on ouvre les volets pour regarder.` : `${stop.kind === 'maitre' ? `${MASTERS[stop.boss]} a soufflé` : `À ${lower(SEAS[stop.sea].name)}, la mer a soufflé`} ta dernière lanterne.`;
    this.show(won ? 'panneau jour' : 'panneau', `<section class="carte etroite"><header><h2>${won ? 'La côte se rallume' : 'Le phare s’éteint'}</h2><p>${text}</p></header>
      <div class="atlas souvenir"></div>
      <div class="chiffres"><div><b>${fmt(run.score)}</b><span>${many(run.score, 'point')}${best ? ', nouveau record' : ''}</span></div>
      <div><b>${lit}</b><span>${lit > 1 ? 'phares rallumés' : 'phare rallumé'}</span></div><div><b>${run.stats.saved}</b><span>${many(run.stats.saved, 'navire sauvé')}</span></div></div>
      ${this.voice('ursule', won ? URSULE.gagne : URSULE.perdu)}
      ${best || !book.best ? '' : `<header><p>Ton record : ${fmt(book.best)} points.</p></header>`}
      ${opened ? `<header class="ouvert"><p>${ICONS.vent}Un vent plus fort s’est levé : ${lower(windName(opened))}. Il t’attend pour la prochaine Tournée.</p></header>` : ''}
      ${this.raised(built)}${this.found(letter)}${this.feats(feats)}${this.findList(run)}${this.ownedList(run.owned)}
      <div class="pile"><button class="gros" data-do="tournee">Nouvelle Tournée</button><button class="fin" data-do="gazette" data-arg="0">Lire la Gazette du port</button><button class="fin" data-do="titre">Retour à l’accueil</button></div></section>`);
    const box = this.screen.querySelector('.souvenir');
    box.innerHTML = atlas(run, box.clientWidth, box.clientHeight, true).html;
  },

  // Dans le carnet : les trouvailles déjà tenues en main.
  tourFinds(book) {
    const got = FINDS.filter((f) => book.finds[f.id]).length;
    const met = MEETING_IDS.filter((id) => book.met[id]).length;
    this.show('panneau', `<section class="carte etroite"><header><h2>Trouvailles</h2><p>Elles flottent dans les épaves et dorment dans les greniers. ${got} sur ${FINDS.length}.</p></header>
      <ul class="guide merveilles">${FINDS.map((f) => (book.finds[f.id] ? `<li>${ICONS[f.id]}<p><b>${f.name}.</b> ${f.text}</p></li>` : `<li class="verrou">${ICONS.mystere}<p><b>À trouver</b></p></li>`)).join('')}</ul>
      <header><h3>Rencontres</h3><p>Certaines lueurs, sur la carte, ne sont pas des phares. ${met} sur ${MEETING_IDS.length}.</p></header>
      <ul class="croisees">${MEETING_IDS.map((id) => `<li class="${book.met[id] ? '' : 'ombre'}"><i class="medaillon">${VIGNETTES[id]}</i>${book.met[id] ? MEETINGS[id].title : '<span aria-label="Pas encore croisée">?</span>'}</li>`).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="carnet" data-retour>Retour</button></div></section>`);
  },
};
