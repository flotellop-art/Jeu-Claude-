// Jouer « À la barre » : lancer une traversée, tourner la barre, donner les conseils et garder les étoiles.
// `app` est le jeu (main.js). Les règles sont dans helm.js, l'image dans helmview.js.
import { BUOYS, CALLS, CROSSINGS, CROSSING_IDS, HULL, LONG, WIDE, helmStars, logHelm } from './helm.js';
import { LAST_NIGHT, isOpen } from './seas.js';
import { raceOf } from './ghost.js';
import { named } from './rivals.js';
import { seconds } from './text.js';

const SLIDE = 56; // pixels de doigt pour la barre à fond
const ROCKS = { sable: 'Un rocher !', miroir: 'Un cristal !', meca: 'Un rouage !' };
const SAID = {
  ombre: 'Mordu par une ombre', givre: 'Mordu par un givre', meduse: 'Piqué par une méduse', sirene: 'Heurté par une sirène', feu: 'Brûlé par un feu follet', nimbe: 'Trempé par un nimbe',
  scorpion: 'Piqué par un scorpion', gerris: 'Croqué par un gerris', souris: 'Rongé par une souris', narval: 'Percé par un narval', djinn: 'Bousculé par une trombe',
  recif: 'Récif !', toit: 'Un toit !', pic: 'Un pic !', iceberg: 'Iceberg !', pignon: 'Un pignon !', lave: 'Touché par la lave', etoile: 'Touché par une étoile', tourbillon: 'Recraché', sables: 'Enlisé', fente: 'Une fêlure !',
};

// Le bouton rond, sur la Bernique.
export const HORN = { icon: 'horn', power: 'Coup de corne', text: 'la lumière revient aussitôt sur le bateau.' };

export function makeHelm(app) {
  let step = 0; // où en est la leçon, la première fois
  let hush = 0;

  const crossing = {
    begin(sea) {
      // Un défi peut venir d'une mer encore fermée : on le court, sans rien gagner d'autre.
      if (!Object.hasOwn(CROSSINGS, sea) || !(isOpen(sea, app.saved().seas) || app.rivals.faces(`barre-${sea}`))) return;
      const { name, words } = CROSSINGS[sea];
      app.run = { tale: 'barre', helm: { sea }, seed: 7, sea, keeper: 'rosalie', night: LAST_NIGHT, lives: HULL, combo: 0, flash: CALLS, score: 0, owned: [] };
      const rival = app.rivals.begin(raceOf(`barre-${sea}`));
      app.open({ bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 }, maxLives: HULL }, { name, text: rival ? `Contre ${named(rival.who)}, à quai en ${seconds(rival.value)}.` : words, helm: true });
      step = app.saved().seen.barre ? 0 : 1;
      hush = 0;
    },

    // La barre : le doigt glisse à partir d'où il s'est posé, la souris compte depuis le milieu de l'écran.
    steer({ pointer, seat, input, width, ways }) {
      let x;
      if (seat.tilted) x = seat.tilt;
      else if (seat.byKeys) x = ways;
      else if (pointer.touch) {
        // Le point d'appui suit un doigt parti trop loin : revenir répond tout de suite.
        pointer.from = Math.max(seat.x - SLIDE * 1.15, Math.min(seat.x + SLIDE * 1.15, pointer.from ?? seat.x));
        x = (seat.x - pointer.from) / SLIDE;
      } else x = (seat.x - width / 2) / Math.min(width * 0.32, 420);
      x = Math.max(-1, Math.min(1, x));
      input.x = Math.sign(x) * Math.abs(x) ** 1.35;
      input.y = 0;
      if (seat.byKeys || seat.tilted) input.held = x !== 0;
    },

    // Les conseils de la première traversée, puis un mot quand la lumière s'en va.
    teach(night, touch) {
      if (!step) return;
      const { helm, time } = night;
      const say = (text, ms) => {
        app.ui.hint(text, ms);
        hush = time + ms / 1000;
        step++;
      };
      if (step === 1) say(touch ? 'Pose le doigt et glisse à gauche ou à droite : la barre suit.' : 'Souris à gauche ou à droite, ou les flèches : la barre suit.', 5200);
      else if (time < hush) return;
      else if (step === 2 && helm.s > 26) say('Passe tout près des bouées pour les rallumer. Chacune donne de l’élan.', 5200);
      else if (step === 3 && !helm.ship.lit && helm.act === 'mer') say('Dans le noir, on avance moins vite. Suis la lumière.', 4200);
      else if (step === 4 && helm.light.mode === 'chasse') {
        say(`La lumière chasse une bête. Rappelle-la d’un coup de corne${touch ? ', avec le bouton rond' : ' : touche Espace'}.`, 6000);
        app.saved().seen.barre = true;
        step = 0;
      }
    },

    // Ce que la traversée dit à l'écran. Renvoie vrai si c'était à elle de répondre.
    react(e, night) {
      const { ui } = app;
      const at = (up) => app.world.project(e.x, e.y, up);
      if (e.type === 'bouee') {
        const p = at(8);
        ui.float(e.i === e.all ? 'Toutes rallumées !' : `${e.i} sur ${e.all}`, p.x, p.y);
      } else if (e.type === 'choc' || e.type === 'perdu') {
        const p = at(8);
        ui.float((e.cause === 'recif' && ROCKS[app.run.sea]) || SAID[e.cause] || 'Choc !', p.x, p.y, 'rouge');
      } else if (e.type === 'dauphins') {
        if (!app.saved().seen.escorte) ui.hint('Trois bouées de suite : de la compagnie ! Ils nagent vers la prochaine, et avec eux on file même dans le noir.', 5600);
        app.saved().seen.escorte = true;
      } else if (e.type === 'rafale') ui.hint(`Rafale ! Elle pousse vers la ${e.a ? 'gauche' : 'droite'}.`, 2600);
      else if (e.type === 'fele' && Math.sign(e.x) === Math.sign(night.helm.ship.x)) ui.hint(`Le verre se fend devant toi. Passe à ${e.x > 0 ? 'gauche' : 'droite'} !`, 3000);
      else if (e.type === 'panne') ui.hint('La lampe s’éteint. Les étoiles tombées montrent la route.', 4200);
      else if (e.type === 'fin') return false;
      return !!night.helm;
    },

    finish(night) {
      const { sea } = app.run.helm;
      const data = app.saved();
      const stars = helmStars(night);
      const { lit, hits, clock } = night.helm;
      const old = data.helm[sea] && { ...data.helm[sea] };
      const better = isOpen(sea, data.seas) && logHelm(data.helm, sea, { stars, lit, time: stars ? clock : 0 });
      if (stars) data.seen.barre = true;
      const against = app.rivals.finish(night, { stars, calm: app.calm });
      const open = CROSSING_IDS.filter((id) => isOpen(id, data.seas));
      const next = open[(open.indexOf(sea) + 1) % open.length];
      app.close(stars > 0);
      if (against?.duel) return app.ui.duelEnd({ trial: raceOf(`barre-${sea}`), stars, feats: app.news, against });
      app.ui.helmEnd({ sea, stars, lit, hits, time: clock, old, better: better && !!old?.time, next: next === sea ? null : next, all: BUOYS, near: Math.max(0, night.helm.path.length - night.helm.s), feats: app.news, send: stars > 0 && against?.send });
    },

    actions: {
      traversees: () => {
        if (app.mode !== 'titre') app.toTitle();
        app.rivals.forget();
        app.ui.crossings(app.saved());
      },
      barrer: (sea) => crossing.begin(sea),
    },
  };
  return crossing;
}
