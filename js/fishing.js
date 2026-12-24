// Jouer « Le lamparo » : lancer une marée, donner les conseils, nommer les poissons et ranger la pêche dans l'album.
// `app` est le jeu (main.js). Les règles sont dans lamparo.js, l'image dans lamparoview.js, les écrans dans lamparoui.js.
import { LAST_NIGHT, SEAS, SEA_IDS, isOpen } from './seas.js';
import { MAX_LIVES } from './sim.js';
import { FISH, WAY_WORDS, fishOf, fishesOf, kingReady } from './fishbook.js';
import { fishSvg } from './fishart.js';
import { logCatch, starsOfTide } from './lamparo.js';
import { lower } from './text.js';
import { tonight } from './moon.js';

// Le bouton rond, au vivier et au lamparo.
export const BREAD = { icon: 'pain', power: 'Du pain', text: 'une poignée de miettes, et tout le monde accourt.' };
export const WINCH = { icon: 'filet', power: 'Hisser', text: 'le filet remonte avec tout ce qui nage au-dessus.' };
const ENOUGH = 4; // poissons à la lumière, puis au-dessus du filet, pour passer au conseil suivant

export function makeLamparo(app) {
  let step = 0; // où en est la leçon, la première fois
  let hush = 0; // pas d'autre conseil avant
  let news = null; // les espèces de cette marée qui manquent à l'album

  const say = (night, text, ms) => {
    app.ui.hint(text, ms);
    hush = night.time + ms / 1000;
  };
  // Au-dessus de l'événement, mais jamais sur les compteurs.
  const above = ({ x, y }) => {
    const p = app.world.project(x, y, 6);
    return { x: p.x, y: Math.max(p.y, app.world.insets.top + 36) };
  };

  const fishing = {
    again: ({ sea, known }) => (known ? fishing.watch(sea) : fishing.begin(sea)),

    // « Le vivier » : tous ceux de l'album, dans l'eau de cette mer.
    watch(sea) {
      const data = app.saved();
      const known = FISH.filter((f) => data.peche.book[f.id]).map((f) => f.id);
      const open = SEA_IDS.filter((id) => isOpen(id, data.seas));
      if (!known.length) return;
      if (!open.includes(sea)) sea = open.includes(data.sea) ? data.sea : 'cap';
      app.run = { tale: 'vivier', lamparo: { sea, known, next: open[(open.indexOf(sea) + 1) % open.length] }, seed: Math.floor(Math.random() * 2 ** 31), sea, keeper: 'rosalie', night: LAST_NIGHT, lives: MAX_LIVES, combo: 0, flash: 1, score: 0, owned: [] };
      app.open({}, { name: 'Le vivier', text: `<em>${SEAS[sea].name}.</em> Tout ce que tu as pêché est revenu nager. Rien à gagner : regarde.`, fish: true, calm: true });
      step = 0;
      hush = 0;
    },

    begin(sea) {
      const data = app.saved();
      if (!Object.hasOwn(SEAS, sea) || !isOpen(sea, data.seas)) return;
      const { book } = data.peche;
      const king = kingReady(book, sea);
      const moon = tonight().full;
      app.run = { tale: 'lamparo', lamparo: { sea, king, moon, junk: fishesOf(sea).some((f) => f.kind === 'truc' && book[f.id]) }, seed: Math.floor(Math.random() * 2 ** 31), sea, keeper: 'rosalie', night: LAST_NIGHT, lives: MAX_LIVES, combo: 0, flash: 1, score: 0, owned: [] };
      app.open({}, { name: 'Le lamparo', text: `<em>${SEAS[sea].name}.</em> ${king ? 'Tu connais tout son petit monde : son roi pourrait venir voir.' : moon ? 'C’est la pleine lune : le poisson-lune passe par ici.' : 'Le jour se lève dans une minute quarante.'}`, fish: true });
      step = data.seen.lamparo ? 0 : 1;
      hush = 0;
      news = new Set();
    },

    // La première marée s'apprend en pêchant.
    teach(night) {
      if (!step || night.time < hush || night.tale.act !== 'peche') return;
      const tell = (text) => {
        app.ui.hint(text, 0);
        step += 0.5;
      };
      if (step === 1) tell('Des poissons ! Pose ta lumière dessus : ceux-là la suivent.');
      else if (step === 1.5 && night.fish.filter((f) => f.hooked).length >= ENOUGH) step = 2;
      else if (step === 2) tell('Amène-les au-dessus du filet, sans aller trop vite.');
      else if (step === 2.5 && night.inside >= ENOUGH) step = 3;
      else if (step === 3) tell(`Ils y sont. ${app.touch ? 'Bouton rond' : 'Touche Espace ou clic droit'} : hisse !`);
      else if (step === 3.5 && night.tale.hauls) {
        say(night, 'Plus il y en a d’un coup, plus chacun rapporte. Attends que le filet soit plein.', 6000);
        app.saved().seen.lamparo = true;
        step = 0;
      }
    },

    // Renvoie vrai quand l'événement n'intéresse que la pêche.
    react(e, night) {
      const { ui } = app;
      const { seen, peche } = app.saved();
      if (night.lamparo.known) {
        if (e.type !== 'croise') return true;
        const { name, words } = fishOf(e.id);
        const p = above(e);
        ui.float(name, p.x, p.y + 34, 'nom');
        if (night.time >= hush) say(night, `${name}. ${words}`, 4200);
        return true;
      }
      if (e.type === 'croise') {
        const { kind, name, way } = fishOf(e.id);
        const p = above(e);
        ui.float(name, p.x, p.y + 34, 'nom');
        if (!step && kind !== 'truc' && kind !== 'roi' && !peche.book[e.id] && night.time >= hush) say(night, `${name}. ${WAY_WORDS[way]}`, 4600);
      } else if (e.type === 'filet') {
        const p = above(e);
        if (e.thief) ui.float('Le phoque s’est servi', p.x, p.y + 30, 'rouge');
        if (e.count) ui.float(e.count > 3 ? `${e.count} d’un coup ! +${e.points}` : `+${e.points}`, p.x, p.y);
        else if (!e.thief) ui.float('Rien du tout', p.x, p.y);
        for (const { id } of e.list) {
          if (peche.book[id] || news.has(id)) continue;
          news.add(id);
          ui.toast({ svg: fishSvg(id, 'poisson'), name: fishOf(id).name, label: 'Dans l’album' });
        }
      } else if (e.type === 'ouste') {
        const p = above(e);
        ui.float(`Ouste ! +${e.points}`, p.x, p.y);
      } else if (e.type === 'phoque' && !seen.phoque) {
        seen.phoque = true;
        say(night, 'Un phoque vient se servir ! Garde la lumière sur lui : il a horreur d’être vu.', 5600);
      } else if (e.type === 'banc' && e.kind === 'roi') say(night, `${fishOf(e.id).name} est là ! Un roi se fait prier : reste sur lui, il finira par suivre.`, 6000);
      else if (e.type === 'banc' && e.kind === 'rare' && night.time >= hush && !step) say(night, `Un reflet inhabituel, là-bas. C’est ${lower(fishOf(e.id).name)}.`, 3600);
      else if (e.type === 'maree') say(night, 'Le jour se lève : on remonte tout !', 2600);
      else if (e.type === 'fin') return false;
      return true;
    },

    finish(night) {
      const { sea } = app.run.lamparo;
      const data = app.saved();
      const { peche } = data;
      const stars = starsOfTide(night.score, sea);
      const old = peche.best[sea] && { ...peche.best[sea] };
      const ready = kingReady(peche.book, sea);
      const { fresh, longer, record } = logCatch(peche, sea, night);
      const { score: points, count, basket, tale: { best: haul } } = night;
      app.close(stars > 0);
      app.ui.tideEnd({ sea, book: peche.book, stars, points, count, haul, basket, old, fresh, longer, record, king: !ready && kingReady(peche.book, sea), feats: app.news });
    },

    actions: {
      lamparo: () => {
        if (app.mode !== 'titre') app.toTitle();
        app.ui.tides(app.saved());
      },
      pecher: (sea) => fishing.begin(sea),
      vivier: (sea) => fishing.watch(sea),
      // `from` : l'écran d'où l'on vient, pour y retourner.
      album: (from) => app.ui.album(app.saved(), from === 'carnet' ? 'carnet' : 'lamparo'),
    },
  };
  return fishing;
}
