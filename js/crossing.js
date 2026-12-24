// Jouer « À la barre » : lancer une traversée, tourner la barre, donner les conseils et garder les étoiles.
// `app` est le jeu (main.js). Les règles sont dans helm.js, l'image dans helmview.js.
import { BUOYS, CALLS, CROSSINGS, CROSSING_IDS, HULL, LONG, PAIR_HULL, WIDE, helmStars, logHelm } from './helm.js';
import { LAST_NIGHT, isOpen } from './seas.js';
import { raceOf } from './ghost.js';
import { named } from './rivals.js';
import { lower, seconds } from './text.js';
import { HANDS } from './helmui.js';
import { equip, hullOf, logHaul, moor, setOff, tally } from './haul.js';
import { logRoute, routeOf, snagOf } from './dayroute.js';
import { copy, dayName, routeText } from './share.js';
import { RIDE_HULL } from './sleighride.js';
import { linerOf } from './encounters.js';
import { FIELD } from './lap.js';
import { makeRide } from './rideui.js';

const SLIDE = 56; // pixels de doigt pour la barre à fond
const ROCKS = { sable: 'Un rocher !', miroir: 'Un cristal !', meca: 'Un rouage !' };
const SAID = {
  ombre: 'Mordu par une ombre', givre: 'Mordu par un givre', meduse: 'Piqué par une méduse', sirene: 'Heurté par une sirène', feu: 'Brûlé par un feu follet', nimbe: 'Trempé par un nimbe',
  scorpion: 'Piqué par un scorpion', gerris: 'Croqué par un gerris', souris: 'Rongé par une souris', narval: 'Percé par un narval', djinn: 'Bousculé par une trombe',
  sapin: 'Un sapin !', recif: 'Récif !', toit: 'Un toit !', pic: 'Un pic !', iceberg: 'Iceberg !', pignon: 'Un pignon !', lave: 'Touché par la lave', etoile: 'Touché par une étoile', tourbillon: 'Recraché', sables: 'Enlisé', fente: 'Une fêlure !', geant: 'Dans la coque !',
};
// Les rencontres du large : ce qu'elles rapportent, et le conseil de la première fois.
const GIFTS = { coque: 'coque réparée !', corne: 'un coup de corne !', eclat: 'un éclat de plus !', elan: 'en avant toute !' };
const MEET = {
  geant: (sea) => `${linerOf(sea).name} coupe la route ! Passe derrière lui, là où ${linerOf(sea).gold}.`,
  fusee: () => 'Une fusée rouge : quelqu’un appelle à l’aide. Passe tout près du radeau pour le prendre à bord.',
  geyser: () => 'Une baleine blanche ! Reste dans son sillage : il te porte, même dans le noir.',
  filou: () => 'Un contrebandier file devant toi. Rattrape-le : la lumière l’éblouit et le ralentit.',
};

// Le bouton rond, sur la Bernique. À quatre mains, la lumière a déjà quelqu'un.
export const HORN = { icon: 'horn', power: 'Coup de corne', text: 'la lumière revient aussitôt sur toi.' };
export const BLAZE = { icon: 'flash', power: 'Éclat', text: 'il montre les rochers et brûle les bêtes autour du bateau.' };
// Au doigt, à quatre mains : la barre tient le bas d'un écran debout, la gauche d'un écran couché. Le reste est à la lumière.
export const atHelm = (x, y, w, h) => (w > h ? x < w * 0.42 : y > h * 0.66);

export function makeHelm(app) {
  let step = 0; // où en est la leçon, la première fois
  let hush = 0;
  let last = null; // la traversée du jour qui vient de finir, prête à raconter

  // Part sur `sea`. `haul` : le voyage dont c'est une étape. `pair` : à quatre mains. `ride` : en traîneau. `lap` : le plan dont on fait le tour.
  function cast(sea, story, { haul, route, ride, lap, pair = false } = {}) {
    const hull = ride ? RIDE_HULL : haul ? hullOf(haul) : pair ? PAIR_HULL : HULL;
    app.run = { tale: 'barre', helm: { sea, haul, route, pair, ...(ride && { ride }), ...(lap && { lap }) }, seed: 7, sea, keeper: 'rosalie', night: LAST_NIGHT, lives: haul?.hull ?? hull, combo: 0, flash: CALLS, score: 0, owned: [] };
    app.world.rig = (haul ?? route)?.parts ?? [];
    app.open({ bounds: lap ? { w: FIELD * 2, h: FIELD * 2 } : { w: WIDE * 2, h: LONG, y: LONG / 2 }, maxLives: hull }, { ...story, helm: true, pair });
    step = app.saved().seen[pair ? 'mains' : 'barre'] ? 0 : 1;
    hush = 0;
  }
  const open = () => CROSSING_IDS.filter((id) => isOpen(id, app.saved().seas));
  const sleigh = makeRide(app, cast);

  // --- Au long cours ------------------------------------------------------------------

  // Deux livres de bord : les voyages en solitaire, et ceux à quatre mains.
  const logbook = (pair = app.saved().settings.mains === 'quatre') => app.saved()[pair ? 'tandem' : 'haul'];
  function sail(haul) {
    app.rivals.clear();
    app.save();
    const { name, words } = CROSSINGS[haul.sea];
    cast(haul.sea, { name: `Étape ${haul.leg + 1}`, text: `<em>${name}.</em> ${words}` }, { haul, pair: haul.pair });
  }
  function moored(night, haul) {
    const book = logbook(haul.pair);
    const { sea } = haul;
    const { lit, hits, all, path, s, guest } = night.helm;
    const home = night.over === 'aube';
    if (home) moor(haul, night, open());
    else tally(haul, night);
    const was = book.best;
    if (logHaul(book, haul) && was && haul.leg > was) haul.far = true;
    book.run = home ? haul : null;
    app.close(home);
    if (home) app.ui.haulPort({ haul, leg: { sea, lit, hits, all }, record: haul.far, guest, feats: app.news });
    else app.ui.haulEnd({ haul, record: haul.far, best: book, near: Math.max(0, path.length - s), feats: app.news });
  }

  // --- La traversée du jour ---------------------------------------------------------------

  // `day` : celle d'aujourd'hui, ou celle d'un défi reçu un autre jour.
  function daily(day) {
    const race = raceOf(`jour-${day}`);
    const route = routeOf(day);
    const rival = app.rivals.begin(race);
    const { name, text } = snagOf[route.snag];
    cast(route.sea, { name: `Le ${dayName(day)}`, text: rival ? `Contre ${named(rival.who)}, à quai en ${seconds(rival.value)}.` : `<em>${CROSSINGS[route.sea].name}.</em> ${name} : ${lower(text)}` }, { route });
  }
  function landed(night, route) {
    const { day, sea } = route;
    const data = app.saved();
    const stars = helmStars(night);
    const { lit, hits, clock, all, buoys, path, s } = night.helm;
    const old = data.route.day === day && { ...data.route };
    const better = day === app.today() && logRoute(data.route, day, { stars, lit, time: stars ? clock : 0 });
    const against = app.rivals.finish(night, { stars, calm: app.calm });
    last = { day, sea, stars, lit, all, hits, time: clock, trail: buoys.map((b) => b.lit) };
    app.close(stars > 0);
    if (against?.duel) return app.ui.duelEnd({ trial: raceOf(`jour-${day}`), stars, feats: app.news, against });
    app.ui.helmEnd({ sea, day, stars, lit, hits, time: clock, old, better: better && !!old?.time, all, near: Math.max(0, path.length - s), feats: app.news, send: stars > 0 && against?.send });
  }

  // Les conseils à quatre mains : à chacun le sien, puis ce qu'ils ont en commun.
  function coach({ helm, time }, touch) {
    if (time < hush) return;
    const say = (text, ms) => {
      app.ui.hint(text, ms);
      hush = time + ms / 1000;
      step++;
    };
    if (step === 1 && touch) app.ui.places(6400);
    if (step === 1) say(touch ? `Un doigt ${app.world.w > app.world.h ? 'à gauche' : 'en bas'} tient la barre, un autre tient la lumière.` : 'La barre : les flèches du clavier. La lumière : la souris.', 6400);
    else if (step === 2 && helm.s > 30) say('Lumière, montre les rochers devant l’étrave. Barre, frôle les bouées pour les rallumer.', 5600);
    else if (step === 3 && helm.lit) say('Une bête arrive ? Garde la lumière dessus : elle brûle.', 5000);
    else if (step === 4 && helm.s > 150) {
      say(`L’éclat montre tout et brûle ce qui rôde : ${touch ? 'bouton rond' : 'touche Espace ou clic droit'}, deux fois par traversée.`, 5600);
      app.saved().seen.mains = true;
      step = 0;
    }
  }

  const crossing = {
    // Une course déjà connue : une traversée, ou celle d'un jour.
    race: ({ sea, day }) => (day ? daily(day) : crossing.begin(sea)),
    again: ({ sea, route, ride, lap }) => (ride ? sleigh.begin() : lap ? crossing.round(lap) : crossing.race({ sea, day: route?.day })),
    begin(sea) {
      const pair = app.saved().settings.mains === 'quatre' && !app.rivals.faces(`barre-${sea}`);
      // Un défi peut venir d'une mer encore fermée : on le court, sans rien gagner d'autre.
      if (!Object.hasOwn(CROSSINGS, sea) || !(isOpen(sea, app.saved().seas) || app.rivals.faces(`barre-${sea}`))) return;
      const { name, words } = CROSSINGS[sea];
      if (pair) app.rivals.clear();
      const rival = pair ? null : app.rivals.begin(raceOf(`barre-${sea}`));
      cast(sea, { name, text: rival ? `Contre ${named(rival.who)}, à quai en ${seconds(rival.value)}.` : words }, { pair });
    },

    // Le tour d'une mer dessinée. Rien ne s'y garde ici : l'atelier tient son propre livre.
    round(lap) {
      app.rivals.clear();
      const pair = app.saved().settings.mains === 'quatre';
      cast(lap.sea, { name: lap.name, text: pair ? 'Faites le tour de l’île entre les récifs, puis rentrez au port.' : 'Suis la lumière autour de l’île, puis rentre au port.' }, { lap, pair });
    },

    // La barre : le doigt glisse à partir d'où il s'est posé, la souris compte depuis le milieu de l'écran.
    // À quatre mains, `mate` est la place de la lumière : l'endroit de l'écran qu'elle vise.
    steer({ pointer, seat, mate, input, width, ways }) {
      let x;
      if (seat.tilted) x = seat.tilt;
      else if (seat.byKeys) x = ways;
      else if (app.run.helm.pair && !(pointer.touch && seat.id !== null)) x = ways;
      else if (pointer.touch) {
        // Le point d'appui suit un doigt parti trop loin : revenir répond tout de suite.
        pointer.from = Math.max(seat.x - SLIDE * 1.15, Math.min(seat.x + SLIDE * 1.15, pointer.from ?? seat.x));
        x = (seat.x - pointer.from) / SLIDE;
      } else x = (seat.x - width / 2) / Math.min(width * 0.32, 420);
      x = Math.max(-1, Math.min(1, x));
      input.x = Math.sign(x) * Math.abs(x) ** 1.35;
      input.y = 0;
      if (seat.byKeys || seat.tilted) input.held = x !== 0;
      if (!app.run.helm.pair) return;
      input.held = x !== 0;
      Object.assign(input.mate, app.world.pick(mate.x, mate.y));
    },

    // Les conseils de la première traversée, puis un mot quand la lumière s'en va.
    teach(night, touch) {
      if (night.helm.ride) return sleigh.teach(night, touch);
      if (night.helm.haul && !step && night.helm.lit && !app.saved().seen.clous) {
        app.saved().seen.clous = true;
        app.ui.hint(`Chaque bouée rapporte un clou. Avec ${night.helm.kit.nails} clous, la coque se répare toute seule.`, 5600);
      }
      if (!step) return;
      if (night.helm.pair) return coach(night, touch);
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
      if (sleigh.react(e, night)) return true;
      const at = (up) => app.world.project(e.x, e.y, up);
      if (e.type === 'bouee') {
        const p = at(8);
        ui.float(e.i === e.all ? (night.helm.ride ? 'Tous livrés !' : 'Toutes rallumées !') : `${e.i} sur ${e.all}`, p.x, p.y);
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
      } else if (e.type in MEET) {
        const { seen } = app.saved();
        ui.hint(MEET[e.type](app.run.sea), seen[`large-${e.type}`] ? 3200 : 5600);
        seen[`large-${e.type}`] = true;
      } else if (e.type === 'sillage') {
        const p = at(8);
        ui.float(e.bold ? 'Sous son nez !' : 'Dans son sillage !', p.x, p.y, 'devant');
      } else if (e.type === 'repeche' || e.type === 'rattrape' || (e.type === 'merci' && e.gift)) {
        const p = at(8);
        ui.float({ repeche: 'Repêché', rattrape: 'Pincé', merci: 'Merci' }[e.type], p.x, p.y);
        ui.hint(`${{ repeche: 'Il s’installe à l’arrière et sort ses outils', rattrape: 'Il lâche un ballot sur ton pont', merci: 'La baleine chante pour toi' }[e.type]} : ${GIFTS[e.gift === 'corne' && night.helm.pair ? 'eclat' : e.gift]}`, 3600);
      } else if (e.type === 'porte') {
        const p = at(8);
        ui.float('Élan d’étoiles !', p.x, p.y, 'devant');
      } else if (e.type === 'tantpis') ui.hint('« Pas grave ! Je prendrai le suivant. »', 3000);
      else if (e.type === 'echappe') ui.hint('Le contrebandier a filé entre deux rochers.', 2800);
      else if (e.type === 'rafale') ui.hint(`Rafale ! Elle pousse vers la ${e.a ? 'gauche' : 'droite'}.`, 2600);
      else if (e.type === 'fele' && night.helm.lap) ui.hint('Le verre se fend devant toi. Contourne la fêlure !', 3000);
      else if (e.type === 'fele' && Math.sign(e.x) === Math.sign(night.helm.ship.x)) ui.hint(`Le verre se fend devant toi. Passe à ${e.x > 0 ? 'gauche' : 'droite'} !`, 3000);
      else if (e.type === 'panne') ui.hint('La lampe s’éteint. Les étoiles tombées montrent la route.', 4200);
      else if (e.type === 'fin') return false;
      return !!night.helm;
    },

    finish(night) {
      const { sea, haul, route, ride, lap } = app.run.helm;
      if (ride) return sleigh.finish(night);
      if (lap) {
        const stars = helmStars(night);
        const { lit, all, hits, clock, path, s, trail, buoys } = night.helm;
        if (stars) app.saved().seen.barre = true;
        app.close(stars > 0);
        return app.rounded({ stars, lit, all, hits, time: clock, near: Math.max(0, path.length - s), trail, buoys });
      }
      if (haul) return moored(night, haul);
      if (route) return landed(night, route);
      const { pair } = app.run.helm;
      const data = app.saved();
      const book = pair ? data.pair : data.helm;
      const stars = helmStars(night);
      const { lit, hits, clock } = night.helm;
      const old = book[sea] && { ...book[sea] };
      const better = isOpen(sea, data.seas) && logHelm(book, sea, { stars, lit, time: stars ? clock : 0 });
      if (stars) data.seen.barre = true;
      const against = pair ? null : app.rivals.finish(night, { stars, calm: app.calm });
      const list = open();
      const next = list[(list.indexOf(sea) + 1) % list.length];
      app.close(stars > 0);
      if (against?.duel) return app.ui.duelEnd({ trial: raceOf(`barre-${sea}`), stars, feats: app.news, against });
      app.ui.helmEnd({ sea, stars, lit, hits, time: clock, old, better: better && !!old?.time, next: next === sea ? null : next, all: BUOYS, near: Math.max(0, night.helm.path.length - night.helm.s), feats: app.news, pair, send: stars > 0 && against?.send });
    },

    actions: {
      traversees: () => {
        if (app.mode !== 'titre') app.toTitle();
        app.rivals.forget();
        app.ui.crossings(app.saved(), app.touch, app.today(), app.world.noel);
      },
      mains: (id) => {
        if (!Object.hasOwn(HANDS, id)) return;
        app.saved().settings.mains = id;
        app.save();
        app.ui.crossings(app.saved(), app.touch, app.today(), app.world.noel);
      },
      'quatre-mains': () => {
        app.saved().settings.mains = 'quatre';
        app.save();
        crossing.actions.traversees();
      },
      barrer: (sea) => crossing.begin(sea),
      rennes: () => sleigh.begin(),
      'traversee-jour': (day) => daily(day || app.today()),
      'jour-copier': async () => {
        const text = routeText(last);
        app.ui.copied(await copy(text), text, 'jour-copier');
      },
      // `suite` : le voyage gardé, sinon un nouveau.
      'long-cours': (which) => {
        const book = logbook();
        if (which !== 'suite' || !book.run) {
          // Un voyage attend : on ne le jette pas d'un doigt qui glisse.
          const b = book.run && app.ui.screen.querySelector('[data-do="long-cours"]:not([data-arg])');
          if (b && !b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = 'Abandonner ce voyage ?';
            return;
          }
          book.run = setOff(open(), Math.floor(Math.random() * 2 ** 32), book === app.saved().tandem);
          return sail(book.run);
        }
        if (book.run.offer) app.ui.haulPort({ haul: book.run, feats: [] });
        else sail(book.run);
      },
      monter: (id) => {
        const { run } = logbook();
        if (run && equip(run, id)) sail(run);
      },
    },
  };
  return crossing;
}
