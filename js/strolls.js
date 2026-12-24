// Regarder sans jouer : la promenade sur l'île et l'atelier du peintre, le cabinet de curiosités, le mode photo.
// `app` est le jeu (main.js) : son état, ses écrans, et de quoi revenir d'où l'on vient.
import { songOf } from './songs.js';
import { CROSSINGS } from './helm.js';
import { SEAS, SEA_IDS, gates } from './seas.js';
import { FEATS } from './feats.js';
import { FULL, Stage, collected, pieceOf } from './cabinet.js';
import { coatOf, earned, lampOf } from './paint.js';
import { TINTS, develop as print, matrixOf, sizeFor, subjects } from './photo.js';
import { PHOTO, drawCard, keeperOf } from './postcard.js';
import { greetings } from './greetings.js';
import { wishTime } from './nudges.js';
import { save, saved } from './save.js';

export function makeStrolls(app) {
  const { pointer, canvas } = app;
  let stroll = null; // promenade : { from, spot, hour }
  let showcase = null; // cabinet : { from, hour, light, todo, stage }
  let lens = null; // mode photo : { list, i, tint }
  const thumbs = new Map(); // vignettes du cabinet déjà tirées

  function putOnStage(piece) {
    const stage = new Stage(piece);
    showcase.stage = stage;
    app.world.beginNight(stage.night);
    app.world.setSea(piece.sea, true);
    app.world.startShow(() => stage.frame, stage);
    return stage;
  }
  // Les vignettes du cabinet : une par image, tant que la liste est ouverte. De jour, tout se voit mieux.
  function develop() {
    const piece = showcase.todo.shift();
    if (!piece) return;
    const stage = putOnStage(piece);
    app.world.hour = 2;
    app.world.dawn = app.world.noon = app.world.sunUp = 1;
    const { shot = 1.5, when = () => true } = stage.pose; // `when` : on attend le bon moment, deux secondes au plus
    for (let i = 0; i < shot * 30 || (i < (shot + 2) * 30 && !when(app.world.time)); i++) {
      stage.step(1 / 30);
      app.world.update(stage.night, 1 / 30);
    }
    thumbs.set(piece.id, app.world.thumb(220));
    app.ui.thumb(piece.id, thumbs.get(piece.id));
    stage.night.takeEvents();
    showcase.stage = null;
  }

  function showLens() {
    const { list, i, tint } = lens;
    app.ui.viewfinder({ name: list[i].name, tint: tint.name, touch: pointer.touch });
    document.getElementById('teinture').setAttribute('values', matrixOf(tint));
    canvas.style.filter = tint.m ? 'url(#teinte)' : '';
  }

  function showPiece() {
    const { stage } = showcase;
    const list = collected(saved(), gates.open);
    const at = list.indexOf(stage.piece);
    app.ui.piece({ piece: stage.piece, pose: stage.pose, i: at, list, book: saved().fleet, hour: app.world.hour });
  }
  // Range la pièce et rend la mer à l'écran d'accueil.
  function leaveStage() {
    app.mode = showcase.from;
    app.world.visit = null;
    app.world.visiting = 0;
    app.world.clear();
    app.world.setSea(saved().sea, true);
    app.world.hour = showcase.hour;
    showcase = null;
  }

  function showIsle() {
    if (stroll.tab) return app.ui.painter(saved(), stroll, app.world.seaId, app.world.hour);
    app.ui.isle(app.world.seaId, saved().seas[app.world.seaId].saved, stroll.spot, app.world.hour);
  }

  const actions = {
    // Visite de l'île, depuis l'accueil, l'aube ou la fin d'une partie.
    ile: (i = -1) => {
      stroll = { from: app.mode, hour: app.world.hour, spot: Number(i) };
      app.mode = 'ile';
      pointer.id = null;
      app.world.startVisit(stroll.spot);
      showIsle();
    },
    'ile-voir': (i) => {
      stroll.spot = Number(i);
      stroll.tab = '';
      app.world.setPaint(saved().paint);
      app.world.lookAtSpot(stroll.spot);
      showIsle();
    },
    // Droit à la carte, le temps d'arriver sur l'île.
    voeux: () => {
      saved().seen.voeux = wishTime(app.today());
      save();
      actions.ile(-1);
      setTimeout(() => app.mode === 'ile' && actions.photo(), 700);
    },
    'ile-heure': () => {
      app.world.hour = (app.world.hour + 1) % 3;
      showIsle();
    },
    // L'atelier du peintre : la 'robe' de la tour ou sa 'lumiere'.
    peindre: (tab = 'robe') => {
      const { coat, light } = saved().paint;
      Object.assign(stroll, { tab, spot: -1, coat, light });
      app.world.setPaint(stroll);
      app.world.lookAtSpot(-1, tab === 'decor' ? 'tout' : true);
      if (tab === 'lumiere') app.world.hour = 0;
      showIsle();
    },
    decorer: (id) => {
      saved().paint.decor = id;
      save();
      app.dressUp();
      showIsle();
    },
    teinte: (id) => {
      const tower = stroll.tab === 'robe';
      stroll[tower ? 'coat' : 'light'] = id;
      app.world.setPaint(stroll);
      if (earned(tower ? coatOf(id) : lampOf(id), saved())) {
        saved().paint[tower ? 'coat' : 'light'] = id;
        save();
      }
      showIsle();
    },
    photo: async () => {
      const sea = app.world.seaId;
      const { page } = app.ui;
      const photo = app.world.photo(...PHOTO);
      const hellos = greetings(sea, app.feast());
      const draw = async (text) => {
        const card = await drawCard(photo, { saved: saved().seas[sea].saved, keeper: saved().keeper, day: app.today(), feast: app.feast(), ...text });
        return { src: card.toDataURL('image/jpeg', 0.92), keep: await keeperOf(card).catch(() => null) };
      };
      const { src, keep } = await draw({ hello: hellos[0] });
      if (app.ui.page === page) app.ui.postcard(src, keep, { hellos, draw });
    },
    'ile-retour': () => {
      const { from, hour } = stroll;
      app.world.visit = null;
      app.world.setPaint(saved().paint);
      app.world.hour = hour;
      app.mode = from;
      app.resume(from);
    },
    // Le cabinet : la liste, puis chaque pièce en grand, sur sa mer.
    cabinet: () => {
      if (app.mode !== 'cabinet') showcase = { from: app.mode, hour: app.world.hour, light: 0 };
      app.mode = 'cabinet';
      const seen = showcase.stage?.piece.id;
      showcase.stage = null;
      const list = collected(saved(), gates.open);
      app.ui.cabinet(list, thumbs, seen);
      if (collected(saved()).length >= FULL && !saved().feats.cabinet) {
        app.unlockFeat('cabinet');
        app.ui.toast(FEATS.find((f) => f.id === 'cabinet'));
      }
      // Une mer à la fois : changer de décor coûte plus que prendre la photo.
      showcase.todo = list.filter((p) => !thumbs.has(p.id)).sort((a, b) => SEA_IDS.indexOf(a.sea) - SEA_IDS.indexOf(b.sea));
    },
    piece: (id) => {
      pointer.id = null;
      putOnStage(pieceOf(id));
      app.world.hour = showcase.light;
      showPiece();
    },
    pose: () => {
      const { stage } = showcase;
      stage.strike((stage.i + 1) % stage.piece.poses.length);
      showPiece();
    },
    'piece-heure': () => {
      app.world.hour = showcase.light = (showcase.light + 1) % 3;
      showPiece();
    },
    // Le mode photo, depuis la pause : la nuit reste arrêtée, seule la caméra bouge.
    viseur: () => {
      app.mode = 'photo';
      pointer.id = null;
      lens = { list: subjects(app.night, app.nameShip), i: 0, tint: TINTS[0] };
      document.body.classList.add('photo');
      app.world.candid = true;
      app.world.update(app.night, 0);
      app.world.startShow(() => lens.list[lens.i], { yaw: 0.45, elev: 0.36 }, true);
      showLens();
    },
    cadrer: (step) => {
      lens.i = (lens.i + Number(step) + lens.list.length) % lens.list.length;
      app.world.visit.pan.set(0, 0, 0);
      app.world.visit.zoom = 1;
      showLens();
    },
    teinter: () => {
      lens.tint = TINTS[(TINTS.indexOf(lens.tint) + 1) % TINTS.length];
      showLens();
    },
    declic: async () => {
      const [w, h] = sizeFor(app.world.w, app.world.h);
      const place = app.run.concert ? songOf(app.run.concert.song).name : app.run.helm ? CROSSINGS[app.run.sea].name : app.run.tale ? (app.run.tale === 'famille' ? '31 décembre' : '24 décembre') : app.night.trial ? app.night.trial.name : `nuit ${app.night.night}`;
      const { page } = app.ui;
      const shot = await print(app.world.photo(w, h), lens.tint, `${SEAS[app.run.sea].name}, ${place}`);
      const keep = await keeperOf(shot).catch(() => null);
      if (app.ui.page === page) app.ui.postcard(shot.toDataURL('image/jpeg', 0.92), keep, { alt: 'Ta photo', w, h });
      app.unlockFeat('photo');
    },
    'viseur-fin': () => {
      document.body.classList.remove('photo');
      canvas.style.filter = '';
      lens = null;
      app.world.visit = null;
      app.world.visiting = 0;
      app.world.candid = false;
      app.world.update(app.night, 0);
      app.showPause();
    },
  };

  return {
    actions,
    leaveStage,
    // On rentre d'une promenade à pied : l'île se revoit de loin.
    again() {
      app.mode = 'ile';
      app.world.startVisit(-1);
      stroll.spot = -1;
      showIsle();
    },
    // La mer d'une vitrine, quand il y en a une à l'écran.
    get night() {
      return showcase?.stage?.night ?? null;
    },
    // Devant la liste du cabinet, la mer ne bouge pas : seules les vignettes se tirent.
    get still() {
      return app.mode === 'cabinet' && !showcase.stage;
    },
    // Ce que fait « retour ». Renvoie faux quand on ne se promène pas.
    back() {
      if (app.mode === 'ile') actions[stroll.tab ? 'ile-voir' : 'ile-retour'](-1);
      else if (app.mode === 'cabinet') actions.cabinet();
      else if (app.mode === 'photo') actions['viseur-fin']();
      else return false;
      return true;
    },
    step(dt) {
      if (app.mode !== 'cabinet') return;
      if (!showcase.stage) return develop();
      const { stage } = showcase;
      stage.step(dt);
      const events = stage.night.takeEvents();
      app.world.handle(events, stage.night);
      for (const e of events) app.sound.event(e, stage.night);
    },
  };
}
