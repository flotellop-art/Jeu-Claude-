// Les écrans de « Nuit claire » : la page des constellations, le ciel où l'on trace, et ce qu'on lit une fois le dessin fini.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { SKY_IDS, skiesOf, skyOf, traced } from './asterism.js';
import { door, undoSvg } from './bits.js';
import { plural, typo } from './text.js';

const $ = (id) => document.getElementById(id);

const sign = (d, color = '#d5e6f5') => `<svg viewBox="0 0 36 20" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
// Les règles d'un ciel, montrées comme on les y voit.
const RULES = [
  ['double', sign('<path d="M4 7h28M4 13h28"/>'), 'à passer deux fois'],
  ['way', sign('<path d="M4 10h28M15 4l7 6-7 6"/>', '#8fe6b0'), 'dans un seul sens'],
  ['turn', sign('<path d="M4 10h28M12 4l-6 6 6 6M24 4l6 6-6 6"/>', '#cfa6ff'), 'se retourne à chaque trait'],
  ['key', sign('<path d="M3 10h5M28 10h5"/><rect x="13" y="9" width="10" height="8" fill="#ff8fa8"/><path d="M15 9V6a3 3 0 0 1 6 0v3"/>', '#ff8fa8'), 'fermé : touche d’abord l’étoile rose'],
  ['twins', sign('<circle cx="9" cy="10" r="6" stroke-dasharray="4 3"/><circle cx="27" cy="10" r="6" stroke-dasharray="4 3"/>', '#74f0ff'), 'jumelles : de l’une, tu passes à l’autre'],
  ['hours', '<svg viewBox="0 0 36 20" aria-hidden="true"><circle cx="18" cy="10" r="8.500" fill="none" stroke="#ffd58a" stroke-width="2"/><text x="18" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#ffd58a">5</text></svg>', 'y arriver au trait numéro 5'],
  ['mirror', sign('<path d="M4 16L14 4M32 16L22 4"/><path d="M18 2v16" stroke-width="1.400" stroke-dasharray="2 3"/>', '#ffd58a'), 'un reflet trace avec toi'],
];
const has = {
  double: (s) => s.lines.some((l) => l.most > 1), way: (s) => s.lines.some((l) => l.way), turn: (s) => s.lines.some((l) => l.turn), key: (s) => s.lines.some((l) => l.key >= 0),
  twins: (s) => s.jump.some((j) => j >= 0), hours: (s) => Object.keys(s.hours).length > 0, mirror: (s) => Boolean(s.across),
};
const rules = (sky) => {
  const list = RULES.filter(([id]) => has[id](sky)).map(([id, svg, text]) => (id === 'hours' ? `<li>${svg}${text}</li>`.replaceAll('5<', `${Object.keys(sky.hours)[0]}<`) : `<li>${svg}${text}</li>`));
  return list.length ? `<ul class="regles">${list.join('')}</ul>` : '';
};

const f1 = (v) => v.toFixed(1);
// La vignette : les étoiles seules, ou le dessin entier une fois tracé.
function vignette(id, done) {
  const s = skyOf(id);
  const at = (i) => s.stars[i].map(f1).join(' ');
  const inside = done
    ? `${s.fills.map((f) => `<path d="M${f.path.map(at).join('L')}Z" fill="${f.color}" fill-opacity=".5"/>`).join('')}<path d="${s.lines.map((l) => `M${at(l.a)}L${at(l.b)}`).join('')}" fill="none" stroke="#ffd58a" stroke-width="1.800" stroke-linecap="round"/>${s.dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}`
    : '';
  return `<svg viewBox="-4 -4 108 108" aria-hidden="true">${inside}${s.stars.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.400" fill="${done ? '#ffd58a' : '#dfeaf5'}"/>`).join('')}</svg>`;
}
const cache = new Map();
const thumb = (id, done) => {
  const key = `${id}${done ? 1 : 0}`;
  if (!cache.has(key)) cache.set(key, vignette(id, done));
  return cache.get(key);
};

const PRAISE = ['Il existait, et personne ne l’avait vu.', 'Les astronomes vont devoir refaire leurs cartes.', 'On le voit très bien, maintenant qu’on sait.', 'Il ne reviendra pas. Il fallait être là.', 'Quelqu’un, sur un bateau, vient de lever la tête.'];
const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.500 18h5M10 21h4M12 3a6.500 6.500 0 0 0-3.700 11.800c.8.6 1.200 1.200 1.200 2.200h5c0-1 .4-1.600 1.200-2.200A6.500 6.500 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const wipe = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.200-5.100M19 3.500V8h-4.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const STAR_SCREENS = {
  // L'entrée, en tête des épreuves.
  skyCard: (voute) => door('voutes', ICONS.constellation, 'Nuit claire', 'Trace les constellations d’un seul trait, avec la lumière du phare.', traced(voute) ? `${plural(traced(voute), 'constellation', 'constellations')} sur ${SKY_IDS.length}` : ''),

  skies({ voute, seas }, today) {
    const { faits } = voute;
    const tile = (id) => {
      const done = faits[id];
      const { name } = skyOf(id);
      return `<li><button data-do="constellation" data-arg="${id}" class="${done ? 'tracee' : ''}">${thumb(id, done)}<b>${name}</b>${done > 1 ? '<i role="img" aria-label="Sans indice">★</i>' : ''}</button></li>`;
    };
    const part = (id) => `<section id="voute-${id}"><h3>${SEAS[id].name}</h3>${isOpen(id, seas) ? `<ul class="astres">${skiesOf(id).map(tile).join('')}</ul>` : '<p class="ferme">Son ciel s’ouvre avec la mer.</p>'}</section>`;
    const n = traced(voute);
    this.show('panneau', `<section class="carte"><header><h2>Nuit claire</h2><p>Pas un nuage, pas un navire. Trace chaque constellation d’un seul trait, sans repasser deux fois au même endroit : elle restera au ciel de l’île. ${n} sur ${SKY_IDS.length}.</p></header>
      <section class="hasards"><h3>Un ciel au hasard</h3><p>Jamais deux fois le même${voute.hasard ? `. Tu en as tracé ${voute.hasard}` : ''}.</p>
        <div class="puces">${['Petit', 'Moyen', 'Grand'].map((name, i) => `<button data-do="ciel-hasard" data-arg="${i}">${name}</button>`).join('')}<button data-do="ciel-jour">Celui du jour${voute.jour === today ? ' ✓' : ''}</button></div></section>
      ${this.jumps(SEA_IDS.filter((id) => isOpen(id, seas)).map((id) => [`voute-${id}`, SEAS[id].name, ICONS[SEAS[id].boss]]))}
      ${SEA_IDS.map(part).join('')}
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
    this.watchJumps();
  },

  // Le ciel où l'on trace. `lucarne` dit où tient le dessin.
  sky({ sky, trace, kind }) {
    this.show('voute', `<canvas class="firmament" role="img" aria-label="${sky.name} : ${plural(sky.stars.length, 'étoile', 'étoiles')}, ${plural(trace.most, 'trait', 'traits')}"></canvas>
      <header><h2>${sky.name}</h2><p id="traits" role="status"></p>${rules(sky)}</header>
      <div class="lucarne"></div>
      <div class="manoeuvres">
        <button data-do="ciel-defaire" disabled>${undoSvg}<span>Défaire</span></button>
        <button data-do="ciel-effacer">${wipe}<span>Effacer</span></button>
        <button data-do="ciel-indice">${eye}<span>Indice</span></button>
        <button data-do="voutes" data-retour>${ICONS.constellation}<span>${kind === 'carte' ? 'Les autres' : 'Retour'}</span></button>
      </div>`);
    this.skyCount(trace);
  },
  skyCount({ steps, most }) {
    const p = $('traits');
    if (p) p.textContent = steps ? `${steps} sur ${most}` : `${most} traits`;
  },

  // `first` : la toute première. On dit où la revoir.
  skyDone({ sky, kind, helped }, next, feats, first) {
    const { screen } = this;
    screen.classList.add('finie');
    const text = sky.text ?? PRAISE[sky.seed % PRAISE.length];
    screen.querySelector('header').innerHTML = typo(`<h2>${sky.name}</h2><p>${text}</p>${this.feats(feats)}`);
    screen.querySelector('.manoeuvres').outerHTML = `<div class="pile suite">${next ? `<button class="gros" data-do="constellation" data-arg="${next}">La suivante</button>` : kind === 'jour' ? '' : `<button class="gros" data-do="ciel-hasard" data-arg="${sky.size}">Un autre ciel</button>`}<button class="${kind === 'jour' ? 'gros' : 'fin'}" data-do="voutes" data-retour>Toutes les constellations</button></div>`;
    const note = first ? 'Elle restera au ciel, au-dessus de l’île.' : helped ? '' : '★ Sans indice';
    if (note) screen.querySelector('header').insertAdjacentHTML('beforeend', `<p class="seul">${note}</p>`);
  },
};
