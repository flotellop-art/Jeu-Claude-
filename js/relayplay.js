// Jouer « Chacun son quart » : passer le téléphone, lancer chaque petit jeu, compter, et faire pousser les phares.
// `app` est le jeu (main.js). La soirée et ses classements sont dans relay.js, les jeux dans relaygames.js, les écrans dans relayui.js.
import { COATS, FORMS, LENGTHS, MOST, cleanName, crewFrom, floors, invite, mark, newParty, newcomer, nextRound, nickFor, playerNow, ranking, roundOf, settle, soloCrew } from './relay.js';
import { GAMES, HOLDS, LIVES, Turn, gameOf, trialFor } from './relaygames.js';
import { drawPoster } from './relayposter.js';
import { keeperOf } from './postcard.js';
import { plural } from './text.js';

const COUNT = 3; // secondes avant le départ

export function makeRelay(app) {
  let turn = null; // le tour en cours
  let over = null; // la dernière soirée finie, pour son affiche
  let told = 0; // ce que le compte à rebours a déjà dit
  let drill = null; // un jeu choisi seul, hors de toute soirée : une soirée d'un joueur et d'un jeu, qui ne se garde pas
  const book = () => app.saved().relais;
  const party = () => drill ?? book().run;
  const list = () => (book().alone ? 'mates' : 'crew'); // l'équipage de la famille, ou celui qu'on affronte seul
  const busy = () => app.mode === 'relais';
  // Un son, et ce qu'il fait dans la main.
  const ring = (e) => {
    app.sound.event(e);
    app.feel(e.type);
  };

  // Entre deux tours, la mer du jeu suivant attend derrière l'écran.
  function call() {
    const p = party();
    if (!p) return open();
    app.mode = 'relais';
    settle(p);
    app.world.visit = null;
    app.world.setSea(roundOf(p).sea);
    app.sound.scene('titre', roundOf(p).sea);
    app.save();
    app.ui.relayCall(p, app.touch);
  }

  function play() {
    const p = party();
    if (!p || !busy()) return;
    const { game, sea, seed } = roundOf(p);
    const mate = p.crew[playerNow(p)];
    const own = { barre: { tale: 'barre', helm: { sea } }, lamparo: { tale: 'lamparo', lamparo: { sea } } }[game.kind] ?? { trial: game.id, drawn: trialFor(game, seed) };
    app.rivals.clear();
    app.run = { relay: { who: drill ? game.name : mate.name, small: mate.small, drill: !!drill }, seed, sea, keeper: 'rosalie', night: 4, lives: LIVES, combo: 0, flash: 0, score: 0, owned: [], stats: { saved: 0, lost: 0, kills: 0 }, ...own };
    told = COUNT + 1;
    app.start({ maxLives: 0, ...(own.drawn && { trial: own.drawn }) }, COUNT);
  }

  // Le compte est noté : on le montre, puis on passe la main.
  function finish(night) {
    const p = party();
    const who = playerNow(p);
    const { score, game } = turn;
    turn = null;
    app.close();
    app.mode = 'relais';
    // Le record, c'est celui du joueur d'ici : pas celui d'un invité de la soirée.
    const { tops } = book();
    const old = tops[game.id] ?? 0;
    if ((drill || book().alone) && !p.crew[who].small && score > old) tops[game.id] = Math.floor(score);
    if (drill) {
      app.reward();
      app.save();
      return app.ui.relayScore({ game, score, old, next: GAMES[(GAMES.indexOf(game) + 1) % GAMES.length] });
    }
    mark(p, score);
    settle(p);
    app.save();
    app.ui.relayMark(p, who, score);
  }

  function next() {
    const p = party();
    if (!p || !busy()) return;
    if (p.turn < p.crew.length) return call();
    if (p.round < p.games.length - 1) {
      app.ui.relayTowers(p);
      return ring({ type: 'etages', count: Math.max(...floors(p, p.round + 1)) - Math.min(...floors(p, p.round)) });
    }
    // La soirée est finie : elle ne se reprend plus, mais la revanche garde l'équipage.
    over = p;
    app.ui.relayEnd(p);
    ring({ type: 'etages', count: 12 });
    ring({ type: 'podium' });
    Object.assign(book(), { run: null, last: p.games.map((g) => g.id) });
    book().nights++;
    app.reward();
    app.save();
  }

  function begin() {
    const { count, last } = book();
    const crew = book()[list()];
    crew.forEach((p, i) => (p.name = p.name.trim() || nickFor(crew.filter((_, k) => k !== i))));
    book().run = newParty(crew, count, Math.floor(Math.random() * 2 ** 31), last);
    call();
  }

  const show = () => app.ui.relayCrew({ ...book(), crew: book()[list()], run: party() }, app.touch);
  function practise(id) {
    const game = gameOf(id);
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    drill = { ...newParty([newcomer([])], 0, 1), games: [{ id, sea: game.seas ? pick(game.seas) : game.sea, seed: 1 + Math.floor(Math.random() * 2 ** 30) }] };
    app.mode = 'relais';
    play();
  }

  const open = (alone = false) => {
    drill = null;
    const b = book();
    b.alone = alone;
    b[list()] = alone && !b.mates.length ? soloCrew() : crewFrom(b[list()]);
    if (!LENGTHS.includes(b.count)) [, b.count] = LENGTHS;
    if (app.mode !== 'titre') app.toTitle();
    show();
  };
  const float = (e, text, cls) => {
    const p = app.world.project(e.x ?? 0, e.y ?? 0, 6);
    app.ui.float(text, p.x, Math.max(p.y, app.world.insets.top + 60), cls);
  };

  const relay = {
    again: () => {
      app.mode = 'relais';
      play();
    },
    // La nuit d'un gardien s'ouvre : son compte commence.
    seat(night) {
      turn = new Turn(gameOf(roundOf(party()).id), night);
      turn.who = app.run.relay.who;
      turn.note = '';
      turn.beat = (drill ? book().tops[turn.game.id] : ranking(party(), party().round)[0]?.score) ?? 0;
      night.relay = turn;
    },
    // Aux plus jeunes, une lumière plus large et une mer plus lente.
    mods(m) {
      m.flashMax = 0;
      if (app.run.relay.small) Object.assign(m, { spot: m.spot * 1.35, burn: m.burn * 1.4, pace: m.pace * 0.88, mend: m.mend * 1.3 });
    },
    // Avant le départ : trois, deux, un.
    count(left) {
      const n = Math.ceil(left);
      if (n >= told) return;
      told = n;
      ring({ type: 'top', left: n });
      app.ui.announce(n ? `<i class="decompte">${n}</i>` : 'Partez !', '', n ? 900 : 700, true);
    },
    steer: (night, input, dt) => turn.steer(night, input, dt),
    // Après chaque pas de la nuit.
    step(night, dt) {
      const was = Math.ceil(turn.left);
      const done = turn.step(night, dt);
      const now = Math.ceil(turn.left);
      if (now < was && now < 6 && now && !turn.game.hide) ring({ type: 'tic', left: now });
      if (turn.game.hide) turn.note = turn.round < HOLDS.length ? `essai ${turn.round + 1} sur ${HOLDS.length}` : '';
      if (!done) return;
      night.over = 'aube';
      night.emit('fin', { result: 'aube' });
    },
    teach() {
      const { game, rest, round, on } = turn;
      if (game.id !== 'compte') return;
      const goal = HOLDS[round];
      if (goal && rest <= 0 && !on && turn.asked !== round) {
        turn.asked = round;
        app.ui.hint(`${app.touch ? 'Garde le doigt posé' : 'Garde le bouton enfoncé'} ${goal} secondes, puis lâche.`, 0);
      }
    },
    // Ce que le jeu dit à l'écran.
    react(e, night) {
      const points = turn.hear(e, night);
      if (e.type === 'fin') {
        ring({ type: 'gong' });
        app.ui.announce('Terminé !', '', 1300, true);
        app.ui.hint('');
        return false;
      }
      if (e.type === 'compte-fin') {
        float(e, `${e.held.toFixed(1).replace('.', ',')} s : ${plural(e.points, 'point', 'points')}`);
        app.ui.hint('');
      } else if (e.type === 'a-toi') app.ui.hint(e.size === 2 ? 'À toi ! Éclaire les cloches dans le même ordre.' : `À toi : ${e.size} notes.`, 1800);
      else if (e.type === 'fausse') float(e, turn.game.miss ?? 'Fausse note', 'rouge');
      else if (e.type === 'filet' && e.count) float(e, `+${e.count}`);
      else if (points && turn.game.id !== 'carillon') float(e, points > 0 ? '+1' : '−1', points > 0 ? '' : 'rouge');
      return true;
    },
    finish,

    actions: {
      relais: () => open(),
      'relais-seul': () => open(true),
      'relais-equipage': () => open(book().alone),
      // Un jeu à la fois, pour son propre record.
      'relais-liste': () => {
        drill = null;
        if (app.mode !== 'titre') app.toTitle();
        app.ui.relayGames(book().tops);
      },
      'relais-un': practise,
      'relais-nom': ({ i, text }) => {
        const p = book()[list()][i];
        if (!p) return;
        p.name = cleanName(text);
        app.save();
      },
      'relais-robe': (i) => {
        const crew = book()[list()];
        const taken = (k) => crew.some((p) => p.coat === k);
        for (let k = 1; k < COATS.length; k++) {
          const coat = (crew[i].coat + k) % COATS.length;
          if (taken(coat)) continue;
          crew[i].coat = coat;
          break;
        }
        app.save();
        show();
      },
      'relais-petit': (i) => {
        const p = book()[list()][i];
        if (p.mate) p.form = (p.form % FORMS.length) + 1;
        else p.small = !p.small;
        app.save();
        show();
      },
      'relais-plus': (mate) => {
        const crew = book()[list()];
        if (crew.length < MOST) crew.push(mate ? invite(crew, mate) : newcomer(crew));
        app.save();
        show();
      },
      'relais-moins': (i) => {
        const crew = book()[list()];
        const next = crew.filter((_, k) => k !== Number(i));
        if (next.length > 1 && next.some((p) => !p.mate)) crew.splice(Number(i), 1);
        app.save();
        show();
      },
      'relais-jeux': (n) => {
        book().count = Number(n);
        app.save();
        show();
      },
      'relais-partir': begin,
      'relais-revanche': begin,
      'relais-reprendre': () => {
        if (!party()) return;
        // Tout le monde avait joué quand on s'est arrêté : on repart des phares.
        if (party().turn >= party().crew.length) app.mode = 'relais', next();
        else call();
      },
      'relais-a-moi': play,
      'relais-suite': next,
      'relais-jeu': () => {
        if (!busy() || !party()) return;
        nextRound(party());
        call();
      },
      'relais-affiche': async () => {
        if (!over) return;
        const from = app.ui.page;
        const canvas = await drawPoster(over, app.today());
        const keep = await keeperOf(canvas, 'chacun-son-quart.jpg').catch(() => null);
        if (app.ui.page !== from) return;
        app.sound.play('papier');
        app.ui.postcard(canvas.toDataURL('image/jpeg', 0.92), keep, { alt: 'L’affiche de la soirée : les phares de chacun, et tous les prix', w: canvas.width, h: canvas.height });
      },
      'relais-pause': () => app.toTitle(),
    },
  };
  return relay;
}
