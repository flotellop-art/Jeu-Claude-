// « Les six rennes », autour de la course : l'invitation, les conseils, ce que disent les rennes, et l'arrivée.
// Les règles sont dans sleighride.js, l'image dans rideview.js. RIDE_SCREENS est ajouté à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { GIFTS, HERD, HERD_IDS, RIDE, TEAM, logRide, rideStars } from './sleighride.js';
import { stars } from './bits.js';
import { minutes, plural } from './text.js';

const OLD = [
  'Bon. La neige était molle, c’est déjà ça. On me tire de là, et on repart.',
  'Les cadeaux avancent. Les rennes, eux, ont dû prendre par la mer. Il en manque.',
  'Presque tout le monde. Je laisserai la barrière ouverte et une carotte dessus.',
  'Un, deux, six. Je recompte pour le plaisir. Tu conduis mieux que moi, ne le répète pas.',
];
export const home = (book) => HERD_IDS.filter((id) => book.herd[id]).length;

export const RIDE_SCREENS = {
  // L'entrée, dans la page des traversées, et l'invitation de l'accueil.
  rideCard(book) {
    const n = home(book);
    return `<section class="veillee">${ICONS.renne}<div><h3>${RIDE.name}</h3><p>${RIDE.words} ${n ? `${plural(n, 'renne ramené', 'rennes ramenés')} sur ${HERD.length}.` : 'Un cadeau par cheminée, et l’œil ouvert.'}</p></div>${book.stars ? stars(book.stars) : ''}<div class="deux"><button class="gros" data-do="rennes">Prendre les rênes</button></div></section>`;
  },
  rideButton: () => `<button class="fin conte" data-do="rennes">${ICONS.renne}<span><b>${RIDE.name}</b>Un monsieur en rouge cherche un cocher</span></button>`,

  rideEnd({ stars: n, team, gifts, all, time, hits, old, better, near, feats }) {
    const best = old?.time ? (better ? ` C’est ton record, ${minutes(old.time)} jusque-là.` : ` Ton record : ${minutes(old.time)}.`) : '';
    const goal = !n || n === 3 ? '' : n === 1 ? ` Deux étoiles avec ${TEAM} rennes.` : ` Trois étoiles avec les six rennes et ${GIFTS} cadeaux.`;
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve">
      <header><h2>${n ? RIDE.name : 'Dans une congère'}</h2></header>
      <div class="gagnees n${n}">${stars(n)}</div>
      <div class="chiffres"><div><b>${gifts}</b><span>${gifts > 1 ? 'cadeaux livrés' : 'cadeau livré'} sur ${all}</span></div>${n ? `<div><b>${minutes(time)}</b><span>${hits ? plural(hits, 'choc', 'chocs') : 'sans un choc'}</span></div>` : `<div><b>${Math.round(near)} m</b><span>du port</span></div>`}</div>
      <ul class="etable">${HERD.map((r) => `<li${team.includes(r.id) ? '' : ' class="dehors"'}>${ICONS.renne}${r.name}</li>`).join('')}</ul>
      ${this.voice('noel', OLD[n])}
      ${best || goal ? `<header><p>${`${best}${goal}`.trim()}</p></header>` : ''}
      ${this.feats(feats)}
      <div class="pile"><button class="gros" data-do="rennes">${n === 3 ? 'Refaire la tournée' : 'Repartir du large'}</button><button class="fin" data-do="traversees">Toutes les traversées</button></div></section>`);
  },
};

// `app` : le jeu, comme dans crossing.js. `cast` : ce qui lance une traversée.
export function makeRide(app, cast) {
  let step = 0;
  let hush = 0;
  const say = (time, text, ms) => {
    app.ui.hint(text, ms);
    hush = time + ms / 1000;
  };
  return {
    begin() {
      app.rivals.clear();
      cast('glace', { name: RIDE.name, text: RIDE.words }, { ride: true });
      step = app.saved().seen.rennes ? 0 : 1;
      hush = 0;
    },
    teach({ helm, time }, touch) {
      if (!step || time < hush) return;
      if (step === 1) say(time, touch ? 'Pose le doigt et glisse à gauche ou à droite : les rênes suivent.' : 'Souris à gauche ou à droite, ou les flèches : les rênes suivent.', 5200);
      else if (step === 2 && helm.s > 24) say(time, 'Passe au ras des chalets : le cadeau tombe tout seul dans la cheminée.', 5000);
      else return;
      step += 1;
    },
    react(e, night) {
      const { helm, time } = night;
      if (e.type === 'attele') {
        const { x, y } = app.world.project(e.x, e.y, 13);
        app.ui.float(e.i === e.all ? 'Tous les six !' : `${e.name} !`, x, y, 'devant');
        say(time, HERD.find((r) => r.name === e.name).said, 4200);
      } else if (e.type === 'sabots' && !app.saved().seen.rennes) {
        app.saved().seen.rennes = true;
        say(time, 'Des grelots ! La lumière a trouvé un renne. Va le chercher.', 4600);
      }
      return !!helm.ride && (e.type === 'attele' || e.type === 'sabots');
    },
    finish(night) {
      const book = app.saved().noel;
      const { lit, hits, clock, all, path, s, team } = night.helm;
      const n = rideStars(night);
      const old = { ...book };
      const better = logRide(book, { stars: n, gifts: lit, time: n ? clock : 0, team });
      app.close(n > 0);
      app.ui.rideEnd({ stars: n, team, gifts: lit, all, time: clock, hits, old, better: better && !!old.time, near: Math.max(0, path.length - s), feats: app.news });
    },
  };
}
