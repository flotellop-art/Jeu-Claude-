// Les écrans de « Bataille de neige » : le choix de l'île, les scores pendant la bataille, et le classement.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS, chevronSvg } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { KEEPERS } from './keepers.js';
import { portrait } from './portraits.js';
import { GOALS, HIT, POCKET, TIME, starsForHits, starsInFray } from './fray.js';
import { door, stars, starsOf } from './bits.js';
import { plural } from './text.js';

// Ce que dit celui qui a gagné.
const PROUD = {
  rosalie: 'J’ai gardé la dernière boule. Elle est pour demain.',
  anselme: 'J’ai commandé des navires dans pire que ça. Moins longtemps, mais dans pire.',
  nour: 'J’avais tout calculé, sauf la boule d’Ysé.',
  barnabe: 'C’est comme le harpon, en plus froid.',
  yse: 'J’ai visé les étoiles. Il y avait quelqu’un devant.',
  corbin: 'Cent ans que j’attendais qu’on m’en lance une.',
};
const RANKS = ['La bataille est à toi !', 'Deuxième, de peu', 'Sur le podium', 'Quatrième', 'Cinquième', 'En queue de cortège'];
const points = (n) => plural(n, 'point', 'points');

export const FRAY_SCREENS = {
  // L'entrée, parmi les épreuves.
  frayCard: (best) => door('bataille', ICONS.moufle, 'Bataille de neige', 'Une minute sur l’île, chacun pour soi, et des moufles trempées.', starsOf(starsInFray(best), 3 * SEA_IDS.length)),

  // Le choix de l'île. `here` : celle qu'on a sous les yeux, en premier.
  frayHome({ batailles, seas }, here) {
    const open = SEA_IDS.filter((id) => isOpen(id, seas));
    const row = (sea) => `<button class="veillee" data-do="bataille-partir" data-arg="${sea}">${ICONS[SEAS[sea].boss]}<span><b>${SEAS[sea].name}</b>${batailles[sea] ? points(batailles[sea]) : 'La neige y est encore toute propre.'}${batailles[sea] ? `<em>${stars(starsForHits(batailles[sea]))}</em>` : ''}</span>${chevronSvg}</button>`;
    this.show('panneau', `<section class="carte cache-cache"><header><h2>Bataille de neige</h2><p>Il a neigé juste assez. Les six gardiens sont dehors, chacun pour soi, et personne ne se souvient de qui a commencé.</p></header>
      <p>Une minute. ${HIT} points par boule au but, un de moins par boule reçue. Trois étoiles à ${GOALS[2]} points.</p>
      <div class="pile">${[here, ...open.filter((id) => id !== here)].map(row).join('')}</div>
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
  },

  // Pendant la bataille. `fire` : ce que fait le bouton, dès que le doigt le touche.
  frayHud(crew, you, fire) {
    this.show('cache-jeu mitraille', `<i class="floc" aria-hidden="true"></i><header><p class="equipe scores">${crew.map((id) => `<span data-qui="${id}"${id === you ? ' class="toi"' : ''}>${portrait(id)}<b>0</b></span>`).join('')}</p><b id="cache-temps">${TIME}</b><button class="fin" data-do="bataille-fin" data-retour>Arrêter</button></header>
      <b class="compte" id="cache-compte" aria-live="polite"></b><i class="manche" hidden><b></b></i>
      <button class="lancer" aria-label="Lancer une boule de neige">${ICONS.moufle}<span class="poche">${'<i class="vu"></i>'.repeat(POCKET)}</span></button>`);
    this.last = {};
    this.screen.querySelector('.lancer').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      fire();
    });
  },
  frayTime(time) {
    const left = Math.max(0, Math.ceil(TIME - time));
    this.set('cache-temps', String(left));
    if (this.last.late !== left <= 10) document.getElementById('cache-temps').classList.toggle('presse', (this.last.late = left <= 10));
  },
  // `list` : tout le monde, avec son score. Une petite couronne de lumière pour qui mène.
  frayScores(list) {
    const top = Math.max(1, ...list.map((o) => o.score));
    for (const { id, score } of list) {
      const face = this.screen.querySelector(`.scores [data-qui="${id}"]`);
      if (!face) return;
      face.lastChild.textContent = score;
      face.classList.toggle('mene', score === top);
    }
  },
  frayPocket(n) {
    this.screen.querySelectorAll('.poche i').forEach((dot, i) => dot.classList.toggle('vu', i < n));
    this.screen.querySelector('.lancer')?.classList.toggle('vide', !n);
  },
  // De la neige plein la vue, le temps de s'essuyer.
  fraySplash() {
    const floc = this.screen.querySelector('.floc');
    if (!floc) return;
    floc.classList.remove('vu');
    void floc.offsetWidth;
    floc.classList.add('vu');
  },

  frayEnd({ sea, you, rank, order, stars: n, better, record, next, feats }) {
    const row = ({ id, score }, i) => `<li${id === you ? ' class="toi"' : ''}><i>${i + 1}</i>${portrait(id)}<b>${KEEPERS[id].name}${id === you ? ' (toi)' : ''}</b><span>${points(score)}</span></li>`;
    const winner = order[0].id;
    const word = rank === 1 ? 'Les cinq autres contestent, avec de la neige plein les oreilles.' : `« ${PROUD[winner]} » ${KEEPERS[winner].name} ne lâche pas ses moufles.`;
    this.show('panneau', `<section class="carte cache-cache"><header><h2>${RANKS[rank - 1]}</h2>${stars(n)}<p>${word}</p></header>
      <ol class="tableau">${order.map(row).join('')}</ol>
      ${record ? `<p>${better ? 'Ton meilleur score ici.' : `Ton record ici : ${points(record)}.`}</p>` : ''}
      ${feats.length ? this.feats(feats) : ''}
      <div class="pile bas"><button class="gros" data-do="bataille-partir" data-arg="${sea}">${rank === 1 ? 'On recommence' : 'La revanche'}</button>
        ${next ? `<button class="fin" data-do="bataille-partir" data-arg="${next}">Une autre île : ${SEAS[next].name}</button>` : ''}
        <button class="fin" data-do="bataille" data-retour>Retour</button></div></section>`);
  },
};
