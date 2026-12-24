// Les défis : courir contre sa meilleure lumière ou contre celle d'un ami, reçue dans un message.
// `app` est le jeu (main.js). Les fantômes restent sur l'appareil, à part de la partie : ils sont lourds, et on peut s'en passer.
import { NAME_LONG, PASSES, Trace, Wake, cleanWho, duelWon, gapAt, lightAt, raceIn, raceOf, readGhost, scoreOf, shipAt, wire } from './ghost.js';
import { TRIALS } from './trials.js';
import { SEAS } from './seas.js';
import { ICONS, chevronSvg } from './icons.js';
import { chips, stars } from './bits.js';
import { copy } from './share.js';
import { canCarry, pack, unpack } from './transfer.js';
import { plural, seconds, typo } from './text.js';

const KEY = 'le-phare.fantomes';
export const HEAD = 'DEFI1';
export const MOST = 12; // défis gardés

const LIGHTS = ['Pas une lanterne', 'Une lanterne', 'Deux lanternes', 'Trois lanternes'];
export const named = (who) => who || 'Quelqu’un';
// « 43,0 s », ou « Deux lanternes, 61,2 s ».
export const markOf = ({ id, value, stars: n }) => (raceOf(id).by === 'temps' ? seconds(value) : `${LIGHTS[n]}, ${seconds(value)}`);

// Ce que l'appareil a gardé ; tout ce qui est abîmé disparaît.
export function readBook(raw) {
  const book = { own: {}, rivals: [], name: cleanWho(raw?.name).trim(), show: raw?.show !== false };
  for (const [id, it] of Object.entries(raw?.own ?? {})) {
    const ghost = readGhost(it);
    if (ghost?.id === id) book.own[id] = ghost;
  }
  for (const it of Array.isArray(raw?.rivals) ? raw.rivals : []) {
    const ghost = readGhost(it);
    if (!ghost) continue;
    const mine = it.mine?.value > 0 && it.mine.stars >= 0 ? { value: Number(it.mine.value), stars: Math.min(3, Math.floor(it.mine.stars)) } : null;
    book.rivals.push({ ...ghost, mine });
  }
  book.rivals.length = Math.min(MOST, book.rivals.length);
  return book;
}
// Range un résultat face à un défi : on garde le meilleur.
export function answer(rival, { stars: n, value }) {
  const { id, mine } = rival;
  if (!mine?.stars || duelWon({ id, ...mine }, { stars: n, value }) > 0) rival.mine = { stars: n, value };
}
// « −1,2 s » : devant le fantôme ; « +0,4 s » : derrière.
export function gapWords(gap) {
  const by = Math.round(gap * 10) / 10;
  return [`${by < 0 ? '−' : by ? '+' : ''}${seconds(Math.abs(by) + 0.01)}`, by < 0 ? 'devant' : by ? 'rouge' : 'nom'];
}
const same = (a, b) => a.id === b.id && a.path === b.path && a.value === b.value;

// Le chemin de la lumière, en petit ; celui du bateau, couché, du large jusqu'au port.
export function sketch(ghost, tint = '#ffb39c') {
  if (raceOf(ghost.id)?.helm) {
    const pts = Array.from({ length: ghost.path.length / 4 }, (_, k) => shipAt(ghost, k / 4)).filter(Boolean);
    return `<svg class="sillage-carte" viewBox="-20 -165 660 330" aria-hidden="true"><path d="M${pts.map((p) => `${(620 - p.y).toFixed(0)} ${(p.x * 4).toFixed(0)}`).join('L')}" fill="none" stroke="${tint}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><circle cx="604" r="34" fill="#f2dfb0"/><circle cx="604" r="13" fill="#d2543c"/></svg>`;
  }
  const [w, h] = ghost.at;
  const lines = [];
  let line = null;
  for (let k = 0; k * 2 < ghost.path.length; k++) {
    const p = lightAt(ghost, k / 5);
    if (!p?.held) line = null;
    else if (line) line.push(p);
    else lines.push((line = [p]));
  }
  const d = lines.map((l) => `M${l.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}${l.length < 2 ? 'h.1' : ''}`).join('');
  return `<svg class="sillage-carte" viewBox="${-w} ${-h} ${2 * w} ${2 * h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${tint}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><circle r="8.500" fill="#f2dfb0"/><circle r="3" fill="#d2543c"/></svg>`;
}

export function makeRivals(app) {
  const $ = (q) => app.ui.screen.querySelector(q);
  let book = readBook(null);
  let race = null; // l'épreuve en cours : { trace, ghost, rival, told, fell }
  let against = null; // le défi qu'on relève, tant qu'on rejoue son épreuve
  let found = null; // le défi lu dans un code
  let last = null; // la fin de la dernière épreuve

  function load() {
    try {
      book = readBook(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    } catch {
      // Stockage refusé ou abîmé : on court sans mémoire.
    }
  }
  function keep() {
    try {
      localStorage.setItem(KEY, JSON.stringify(book));
    } catch {
      // Plein ou refusé : les fantômes tiennent jusqu'à la fermeture de la page.
    }
  }

  // --- Pendant l'épreuve --------------------------------------------------------------

  function begin(trial) {
    if (against?.id !== trial.id) against = null;
    race = trial.drawn ? null : { trace: trial.helm ? new Wake() : new Trace(), ghost: against ?? (book.show ? book.own[trial.id] : null) ?? null, rival: against, told: false, fell: 0 };
    return against;
  }
  // Une fois par image, après les règles.
  function follow(night) {
    if (!race) return;
    const { ghost, trace, rival } = race;
    const past = trace.step(night);
    if (!ghost) return;
    const { helm } = night;
    const at = night.over ? null : helm ? shipAt(ghost, night.time) : lightAt(ghost, night.time, night.hw, night.hh);
    app.world[helm ? 'follower' : 'phantom'] = at && { ...at, rival: !!rival };
    if ((at?.held || (at && helm)) && !race.told) {
      race.told = true;
      const p = app.world.project(at.x, at.y, 0);
      app.ui.float(rival ? named(rival.who) : 'Ton fantôme', p.x, p.y + 30, 'nom');
    }
    if (night.over) return;
    // Au temps, l'écart à chaque pas ; aux lanternes, celles que l'autre perd.
    if (raceIn(night).by === 'temps') {
      const [step, time] = past.at(-1) ?? [];
      const gap = step ? gapAt(ghost, step, time) : null;
      if (gap !== null) app.ui.split(...gapWords(gap));
    } else if (night.time >= ghost.falls[race.fell]) {
      race.fell++;
      app.ui.split(rival ? `${named(rival.who)} perd une lanterne` : 'Ton fantôme perd une lanterne', 'nom');
    }
  }
  // La nuit est finie : ce qu'il faut en dire, ou null. `calm` : elle s'est jouée en mer tranquille.
  function finish(night, { stars: n, calm }) {
    if (!race) return null;
    const { ghost, rival, trace } = race;
    const { id, by } = raceIn(night);
    const value = scoreOf(night);
    clear();
    const mine = { id, stars: n, value };
    const before = book.own[id];
    if (n && (!before || duelWon(before, mine) > 0)) book.own[id] = trace.close(night, { stars: n, calm });
    // Des traversées du jour, seule la dernière garde son fantôme.
    if (raceOf(id).day && book.own[id]) for (const other of Object.keys(book.own)) if (other !== id && raceOf(other)?.day) delete book.own[other];
    if (ghost && !rival && by === 'temps' && duelWon(ghost, mine) > 0) app.unlockFeat('ombre');
    last = null;
    if (rival) {
      const won = duelWon(rival, mine);
      const first = !rival.mine;
      answer(rival, mine);
      if (won > 0) app.unlockFeat('beaujoueur');
      last = { rival, won, mine, first };
    }
    keep();
    return { duel: last, value, send: canCarry() && !!book.own[id], gain: !rival && ghost && n ? ghost.value - value : 0 };
  }
  function clear() {
    race = null;
    app.world.phantom = app.world.follower = null;
  }

  // --- La liste ---------------------------------------------------------------------------

  const result = (r) => {
    if (!r.mine) return 'À relever';
    const won = duelWon(r, r.mine);
    return `${won > 0 ? 'Gagné' : won < 0 ? 'Perdu' : 'À égalité'}${r.mine.stars ? `, ${markOf({ id: r.id, ...r.mine }).toLowerCase()}` : ''}`;
  };
  function show() {
    found = null;
    const { rivals, own, show: seen } = book;
    const mine = [...TRIALS, ...PASSES, ...Object.keys(own).map(raceOf).filter((t) => t.day)].filter((t) => own[t.id]);
    app.ui.show('panneau', `<section class="carte etroite defis"><header><h2>Défis entre amis</h2><p>Envoie ton fantôme dans un message : ta lumière, ou ton bateau, tels qu’ils ont couru. L’autre joue la même épreuve contre eux, et te renvoie les siens.</p></header>
      <label class="colis" for="colis">Un nouveau défi<textarea id="colis" rows="2" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Colle ici le message en entier"></textarea></label>
      <p id="colis-dit" role="status"></p>
      ${rivals.length ? `<h3>Défis reçus</h3><ul class="duels">${rivals.map((r, i) => `<li>${sketch(r)}<div><b>${named(r.who)}</b><span>${raceOf(r.id).name}, ${SEAS[raceOf(r.id).sea].name}</span><span>${markOf(r)}${r.calm ? ', en mer tranquille' : ''}</span><i class="${r.mine ? (duelWon(r, r.mine) > 0 ? 'gagne' : '') : 'neuf'}">${result(r)}</i></div>
        <button class="gros" data-do="defi-relever" data-arg="${i}">${r.mine ? 'Rejouer' : 'Relever'}</button><button class="fin" data-do="defi-jeter" data-arg="${i}">Jeter</button></li>`).join('')}</ul>` : ''}
      <h3>Envoyer un fantôme</h3>
      ${mine.length ? `<ul class="epreuves">${mine.map((t) => `<li><button data-do="defi-envoyer" data-arg="${t.id}"><b>${t.name}</b><small>${markOf(own[t.id])}</small>${stars(own[t.id].stars)}</button></li>`).join('')}</ul>` : '<header><p>Réussis une épreuve ou une traversée : ton fantôme apparaîtra ici, prêt à partir.</p></header>'}
      <h3>Courir contre soi-même</h3>${chips('defi-ombre', [['oui', 'Voir mon fantôme'], ['non', 'Le cacher']], seen ? 'oui' : 'non')}
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Toutes les épreuves</button></div></section>`);
    $('#colis').addEventListener('input', read);
  }
  async function read() {
    const text = $('#colis').value;
    const ghost = readGhost(await unpack(text, HEAD).catch(() => null));
    const line = $('#colis-dit');
    if (!line || $('#colis').value !== text) return;
    found = ghost && { ...ghost, mine: null };
    line.innerHTML = !text.trim() ? '' : typo(found
      ? `<b>${named(found.who)}</b> te défie. ${raceOf(found.id).name}, ${SEAS[raceOf(found.id).sea].name} : ${markOf(found).toLowerCase()}.<button class="gros" data-do="defi-lire">Relever le défi</button>`
      : /(PHARE|MER|AIR)1/.test(text) ? 'Ce code n’est pas celui d’un défi : c’est une partie, une mer ou un air.' : 'Ce code n’est pas complet. Copie le message du premier au dernier signe.');
    if (found) line.scrollIntoView({ block: 'nearest' });
  }
  function take(rival) {
    against = rival;
    app.play(rival.id);
  }

  // --- L'envoi --------------------------------------------------------------------------------

  // Une feuille par-dessus l'écran : on signe, on copie, et l'on revient où l'on était.
  function send(id) {
    const ghost = book.own[id];
    const trial = raceOf(id);
    if (!ghost) return;
    const back = last?.rival.id === id ? last : null;
    const d = app.ui.sheet(`<h3>${back ? 'Renvoyer le défi' : 'Lancer un défi'}</h3>${sketch(ghost, '#a8463a')}<p>${trial.name} : ${markOf(ghost).toLowerCase()}. ${trial.helm ? 'Ton bateau part dans un message, et l’autre court contre lui.' : 'Ta lumière part dans un message, et l’autre court contre elle.'}</p>
      <label class="nom" for="defi-nom">Signé (facultatif)<input id="defi-nom" type="text" maxlength="${NAME_LONG}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label><button class="gros">Copier le défi</button>`);
    d.classList.add('a-copier', 'cartel');
    const field = d.querySelector('input');
    field.value = book.name;
    field.addEventListener('keydown', (e) => e.key === 'Enter' && (e.preventDefault(), field.blur()));
    d.querySelector('.gros').addEventListener('click', async (e) => {
      e.stopPropagation();
      book.name = cleanWho(field.value).trim();
      keep();
      const text = await letter({ ...ghost, who: book.name }, back);
      if (await copy(text, d)) return void (e.target.textContent = 'Copié. Colle-le dans un message');
      const area = d.querySelector('textarea') ?? document.createElement('textarea');
      Object.assign(area, { rows: 5, readOnly: true, value: text });
      e.target.before(area);
      e.target.textContent = 'Copie le message ci-dessus';
      area.select();
    });
  }

  const actions = {
    defis: () => {
      if (app.mode !== 'titre') app.rest();
      against = null;
      show();
    },
    'defi-lire': () => {
      if (!found) return;
      // Le même défi, recollé : on garde ce qu'on y avait fait.
      const known = book.rivals.find((r) => same(r, found));
      const rival = known ?? found;
      book.rivals = [rival, ...book.rivals.filter((r) => r !== rival)].slice(0, MOST);
      keep();
      take(rival);
    },
    'defi-relever': (i) => book.rivals[Number(i)] && take(book.rivals[Number(i)]),
    'defi-jeter': (i) => {
      const b = $(`[data-do="defi-jeter"][data-arg="${i}"]`);
      if (!b.dataset.sure) {
        b.dataset.sure = 1;
        b.textContent = 'Pour de bon ?';
        return;
      }
      book.rivals.splice(Number(i), 1);
      keep();
      show();
    },
    'defi-envoyer': send,
    'defi-ombre': (yes) => {
      book.show = yes === 'oui';
      keep();
      const { screen } = app.ui;
      const { scrollTop } = screen;
      show();
      screen.classList.add('fixe');
      screen.scrollTop = scrollTop;
    },
  };

  load();
  return {
    actions, begin, follow, finish, clear,
    forget: () => (against = null),
    faces: (id) => against?.id === id,
    get waiting() { return book.rivals.filter((r) => !r.mine).length; },
    get racing() { return !!race; },
  };
}

// Le message qui part : quelques mots, puis le code.
export async function letter(ghost, back = null) {
  const code = await pack(wire(ghost), HEAD);
  const mark = markOf(ghost).toLowerCase();
  const open = back ? (back.won > 0 ? `J’ai battu ton fantôme dans Le Phare : ${raceOf(ghost.id).name}, ${mark}. À toi !` : `Je te renvoie ton défi dans Le Phare : ${raceOf(ghost.id).name}, ${mark}.`)
    : `Je te défie dans Le Phare : ${raceOf(ghost.id).name}, ${mark}.`;
  return typo(`${open} Dans le jeu, ouvre Épreuves, puis Défis entre amis, et colle ce message.\n${code}`).replace(/\u2060/g, '');
}

// Les écrans ajoutés à la classe UI (voir ui.js).
export const RIVAL_SCREENS = {
  // L'entrée des défis, en tête des épreuves. `waiting` : ceux qu'on n'a pas encore relevés.
  challengeCard(waiting) {
    return `<button class="veillee" data-do="defis">${ICONS.duel}<span><b>Défis entre amis</b>${waiting ? `<em>${plural(waiting, 'défi t’attend', 'défis t’attendent')}.</em>` : 'Envoie ton fantôme dans un message, et relève celui d’un autre.'}</span>${chevronSvg}</button>`;
  },

  // La fin d'un défi : les deux résultats face à face.
  duelEnd({ trial, stars: n, late, feats, against: { duel: { rival, won }, value, send } }) {
    const timed = trial.by === 'temps';
    const side = (name, mark, count, best) => `<div class="${best ? 'mieux' : ''}"><span>${name}</span><b>${mark ? seconds(mark) : '—'}</b>${timed ? '' : `<span>${count ? plural(count, 'lanterne', 'lanternes') : 'dans le noir'}</span>`}</div>`;
    const again = `data-do="${trial.day ? 'traversee-jour' : trial.helm ? 'barrer' : 'epreuve'}" data-arg="${trial.day ?? (trial.helm ? trial.sea : trial.id)}"`;
    const word = trial.helm ? (!n ? 'La Bernique a bu la tasse avant le port.' : won > 0 ? 'Renvoie-lui ton fantôme, pour voir.' : won < 0 ? 'Son sillage passait devant le tien.' : 'Au dixième près, étrave contre étrave.') : !n ? (late ? 'Le jour s’est levé avant toi.' : 'Ta dernière lanterne s’est éteinte.') : won > 0 ? 'Renvoie-lui ton fantôme, pour voir.' : won < 0 ? 'Sa lumière était là avant la tienne.' : 'Au dixième près, la même course.';
    this.show(won > 0 ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve">
      <header><h2>${won > 0 ? 'Défi gagné' : won < 0 ? 'Défi perdu' : 'Égalité'}</h2><p>${trial.name}</p></header>
      <div class="face">${side('Toi', n && value, n, won > 0)}${side(named(rival.who), rival.value, rival.stars, won < 0)}</div>
      <header><p>${word}</p></header>
      ${this.feats(feats)}
      <div class="pile">
        ${won > 0 && send ? `<button class="gros" data-do="defi-envoyer" data-arg="${trial.id}">Renvoyer le défi</button><button class="fin" ${again}>Rejouer</button>`
    : `<button class="gros" ${again}>Prendre ma revanche</button>${n && send ? `<button class="fin" data-do="defi-envoyer" data-arg="${trial.id}">Renvoyer mon fantôme</button>` : ''}`}
        ${trial.helm ? '' : '<button class="fin" data-do="carte-nuit">Revoir la nuit</button>'}
        <button class="fin" data-do="defis">Tous les défis</button>
      </div></section>`);
  },
};
