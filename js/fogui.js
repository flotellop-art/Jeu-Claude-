// Les écrans de « La purée de pois » : le choix de la mer, le temps qui reste et la fin d'un quart.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { PUFF, TOP_WATCHES, airOf, gradesOf, starsInFog, starsOfWatch } from './foghorn.js';
import { fmt, many, minutes, plural } from './text.js';
import { door, stars, starsOf } from './bits.js';

const $ = (id) => document.getElementById(id);

const VERDICTS = [
  'La brume était plus épaisse que toi. Elle reviendra, elle revient toujours.',
  'Au port, on a compté les cornes, puis les navires. Le compte y était presque.',
  'Les capitaines disent qu’ils voyaient ta corne. C’est leur façon de dire merci.',
  'On t’a entendu jusque dans les terres. Trois vaches sont rentrées toutes seules.',
];

export const FOG_SCREENS = {
  // L'entrée, en tête des épreuves.
  fogCard: (brume) => door('puree', ICONS.horn, 'La purée de pois', 'Une nuit de brume, où l’on guide les navires à la corne.', starsOf(starsInFog(brume), TOP_WATCHES)),

  fogs({ brume, seas }) {
    const card = (id) => {
      if (!isOpen(id, seas)) return `<li class="ferme"><b>${SEAS[id].name}</b><small>S’ouvre avec ${SEAS[id].to ?? SEAS[id].name}</small></li>`;
      const best = brume[id];
      return `<li><button data-do="sonner" data-arg="${id}"><b>${SEAS[id].name}</b><small>${best ? `${fmt(best.points)} points` : 'Personne n’y voit rien'}</small>${stars(best ? starsOfWatch(best.points) : 0)}</button></li>`;
    };
    this.show('panneau', `<section class="carte"><header><h2>La purée de pois</h2><p>La lampe ne sert à rien. Écoute d’où l’on t’appelle, vise, gonfle la corne et lâche : le navire qui t’entend sait où il va, un moment. Avec un casque, c’est mieux. ${plural(starsInFog(brume), 'étoile', 'étoiles')} sur ${TOP_WATCHES}.</p></header>
      <ul class="epreuves airs">${SEA_IDS.map(card).join('')}</ul>
      <div class="pile bas"><button class="gros" data-do="epreuves" data-retour>Retour aux épreuves</button></div></section>`);
  },

  // L'air qu'il reste dans la corne, sous le titre.
  fogHud({ horn }) {
    const g = $('jauge');
    if (!this.last.lungs) {
      this.last.lungs = true;
      g.hidden = false;
      g.className = 'souffle';
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', 'L’air dans la corne');
    }
    const air = Math.round((horn.air - (horn.on ? airOf(horn.push) : 0)) * 50) / 50;
    if (this.last.air !== air) g.firstChild.style.width = `${(this.last.air = air) * 100}%`;
    g.classList.toggle('bas', horn.dry > 0 || air < PUFF);
  },
  // Le temps qu'il reste.
  fogTime: ({ act, left }) => (act === 'brume' ? minutes(Math.ceil(left)) : 'le soleil se lève'),

  fogEnd({ stars: n, points, saved, lost, shooed, late, old, record, feats }) {
    const goal = gradesOf()[n];
    this.show(late ? 'panneau jour' : 'panneau', `<section class="carte etroite"><header><h2>${late ? 'La brume se lève' : 'La brume l’emporte'}</h2></header>
      <div class="gagnees n${n}">${stars(n)}</div>
      <div class="chiffres"><div><b>${fmt(points)}</b><span>${many(points, 'point')}</span></div><div><b>${saved}</b><span>${many(saved, 'navire')} au port</span></div><div><b>${shooed}</b><span>${many(shooed, 'butor')} ${shooed > 1 ? 'vexés' : 'vexé'}</span></div></div>
      <header><p>${late ? VERDICTS[n] : 'Trois naufrages, et la dernière lanterne s’est éteinte.'}${late && !lost ? ' Pas une planche de cassée.' : ''}</p><p>${record ? 'C’est ton record ici. ' : old ? `Ton record ici : ${fmt(old.points)} points. ` : ''}${goal ? `${['Une étoile', 'Deux étoiles', 'Trois étoiles'][n]} à ${fmt(goal)} points.` : ''}</p></header>
      ${this.feats(feats)}
      <div class="pile"><button class="gros" data-do="refaire-nuit">Un autre quart de brume</button>
        <button class="fin" data-do="puree">Choisir une autre mer</button>
        <button class="fin" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
  },
};
