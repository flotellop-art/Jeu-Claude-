// Jouer « À la barre » : lancer une traversée, tourner la barre, donner les conseils et garder les étoiles.
// `app` est le jeu (main.js). Les règles sont dans helm.js, l'image dans helmview.js.
import { BUOYS, CALLS, CROSSINGS, CROSSING_IDS, HULL, LONG, WIDE, helmStars, logHelm } from './helm.js';
import { LAST_NIGHT, isOpen } from './seas.js';
import { raceOf } from './ghost.js';
import { named } from './rivals.js';
import { seconds } from './text.js';
import { equip, hullOf, logHaul, moor, setOff, tally } from './haul.js';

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

  // Part sur `sea`. `haul` : le voyage dont c'est une étape.
  function cast(sea, story, haul) {
    app.run = { tale: 'barre', helm: { sea, haul }, seed: 7, sea, keeper: 'rosalie', night: LAST_NIGHT, lives: haul?.hull ?? HULL, combo: 0, flash: CALLS, score: 0, owned: [] };
    app.world.rig = haul?.parts ?? [];
    app.open({ bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 }, maxLives: haul ? hullOf(haul) : HULL }, { ...story, helm: true });
    step = app.saved().seen.barre ? 0 : 1;
    hush = 0;
  }
  const open = () => CROSSING_IDS.filter((id) => isOpen(id, app.saved().seas));

  // --- Au long cours ------------------------------------------------------------------

  function sail(haul) {
    app.rivals.clear();
    app.save();
    const { name, words } = CROSSINGS[haul.sea];
    cast(haul.sea, { name: `Étape ${haul.leg + 1}`, text: `<em>${name}.</em> ${words}` }, haul);
  }
  function moored(night, haul) {
    const { haul: book } = app.saved();
    const { sea } = haul;
    const { lit, hits, all, path, s } = night.helm;
    const home = night.over === 'aube';
    if (home) moor(haul, night, open());
    else tally(haul, night);
    const was = book.best;
    if (logHaul(book, haul) && was && haul.leg > was) haul.far = true;
    book.run = home ? haul : null;
    app.close(home);
    if (home) app.ui.haulPort({ haul, leg: { sea, lit, hits, all }, record: haul.far, feats: app.news });
    else app.ui.haulEnd({ haul, record: haul.far, best: book, near: Math.max(0, path.length - s), feats: app.news });
  }

  const crossing = {
    begin(sea) {
      // Un défi peut venir d'une mer encore fermée : on le court, sans rien gagner d'autre.
      if (!Object.hasOwn(CROSSINGS, sea) || !(isOpen(sea, app.saved().seas) || app.rivals.faces(`barre-${sea}`))) return;
      const { name, words } = CROSSINGS[sea];
      const rival = app.rivals.begin(raceOf(`barre-${sea}`));
      cast(sea, { name, text: rival ? `Contre ${named(rival.who)}, à quai en ${seconds(rival.value)}.` : words });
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
      if (night.helm.haul && !step && night.helm.lit && !app.saved().seen.clous) {
        app.saved().seen.clous = true;
        app.ui.hint(`Chaque bouée rapporte un clou. Avec ${night.helm.kit.nails} clous, la coque se répare toute seule.`, 5600);
      }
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
      } else if (e.type === 'radoub' || e.type === 'amorti' || e.type === 'coin') {
        const p = at(8);
        ui.float({ radoub: 'Coque réparée !', amorti: 'Même pas mal !', coin: 'Coin !' }[e.type], p.x, p.y, e.type === 'radoub' ? 'devant' : '');
        if (e.type === 'coin') ui.hint('Le canard a tenu bon ! Il ne le refera pas.', 4200);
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
      const { sea, haul } = app.run.helm;
      if (haul) return moored(night, haul);
      const data = app.saved();
      const stars = helmStars(night);
      const { lit, hits, clock } = night.helm;
      const old = data.helm[sea] && { ...data.helm[sea] };
      const better = isOpen(sea, data.seas) && logHelm(data.helm, sea, { stars, lit, time: stars ? clock : 0 });
      if (stars) data.seen.barre = true;
      const against = app.rivals.finish(night, { stars, calm: app.calm });
      const list = open();
      const next = list[(list.indexOf(sea) + 1) % list.length];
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
      // `suite` : le voyage gardé, sinon un nouveau.
      'long-cours': (which) => {
        const { haul } = app.saved();
        if (which !== 'suite' || !haul.run) {
          // Un voyage attend : on ne le jette pas d'un doigt qui glisse.
          const b = haul.run && app.ui.screen.querySelector('[data-do="long-cours"]:not([data-arg])');
          if (b && !b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = 'Abandonner ce voyage ?';
            return;
          }
          haul.run = setOff(open(), Math.floor(Math.random() * 2 ** 32));
          return sail(haul.run);
        }
        if (haul.run.offer) app.ui.haulPort({ haul: haul.run, feats: [] });
        else sail(haul.run);
      },
      monter: (id) => {
        const { run } = app.saved().haul;
        if (run && equip(run, id)) sail(run);
      },
    },
  };
  return crossing;
}
