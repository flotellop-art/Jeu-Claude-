// Jouer « La purée de pois » : lancer un quart de brume, donner les conseils et garder les records.
// `app` est le jeu (main.js). Les règles sont dans foghorn.js, l'image dans fogview.js, les écrans dans fogui.js.
import { LAST_NIGHT, SEAS, isOpen } from './seas.js';
import { LIVES, logWatch, starsOfWatch } from './foghorn.js';
import { wrap } from './space.js';

// Le bouton rond.
export const GREAT_HORN = { icon: 'horn', power: 'La grande corne', text: 'toute la mer l’entend, de tous les côtés à la fois.' };

const TURN = 2.8; // radians par seconde, quand la corne tourne aux flèches ou au manche
const ARM = 40; // la main, loin du phare, sur le cap visé

export function makeFogWatch(app) {
  let step = 0; // où en est la leçon, la première fois
  let hush = 0; // pas d'autre conseil avant

  const say = (night, text, ms) => {
    app.ui.hint(text, ms);
    hush = night.time + ms / 1000;
  };
  const float = (e, text, cls) => {
    const p = app.world.project(e.x, e.y, 6);
    app.ui.float(text, p.x, Math.max(p.y, app.world.insets.top + 60), cls);
  };
  const tap = (touch, other) => (app.touch ? touch : other);

  const watch = {
    again: ({ sea }) => watch.begin(sea),

    begin(sea) {
      const data = app.saved();
      if (!Object.hasOwn(SEAS, sea) || !isOpen(sea, data.seas)) return;
      app.run = { tale: 'puree', fog: { sea }, seed: Math.floor(Math.random() * 2 ** 31), sea, keeper: 'rosalie', night: LAST_NIGHT, lives: LIVES, combo: 0, flash: 1, score: 0, owned: [] };
      app.open({ maxLives: LIVES }, { name: 'La purée de pois', text: `<em>${SEAS[sea].name}.</em> ${data.seen.puree ? 'Le soleil se lève dans deux minutes trente.' : 'La lampe n’y voit rien. Il reste la corne, et tes oreilles.'}`, fog: true });
      step = data.seen.puree ? 0 : 1;
      hush = 0;
    },

    // La corne se tourne vers le doigt ou la souris, ou, peu à peu, vers la flèche ou le manche. `way` : cette direction.
    steer(night, seat, input, way, dt) {
      if (!seat.byKeys) {
        const { x, y } = app.world.pick(seat.x, seat.y);
        return Object.assign(input, { x, y });
      }
      let { a } = night.horn;
      if (way[0] || way[1]) {
        const off = wrap(Math.atan2(way[1], way[0]) - a);
        a += Math.sign(off) * Math.min(Math.abs(off), TURN * dt);
      }
      Object.assign(input, { x: Math.cos(a) * ARM, y: Math.sin(a) * ARM });
    },

    // Le premier quart s'apprend en sonnant.
    teach(night) {
      if (!step || night.time < hush || night.tale.act !== 'brume') return;
      if (step === 1 && night.ships.some((s) => s.shown > 0)) {
        app.ui.hint(tap('Un navire appelle ! Pose le doigt vers lui, garde-le posé : la corne se gonfle. Puis lâche.', 'Un navire appelle ! Vise-le, garde le bouton gauche enfoncé ou la touche Espace : la corne se gonfle. Puis lâche.'), 0);
        step = 2;
      } else if (step === 3) {
        say(night, 'Il t’a entendu : il tient sa route, pour quelques secondes. Ensuite, il doutera encore.', 5600);
        step = 4;
      } else if (step === 4 && night.time > hush + 1) {
        say(night, 'Un coup bref porte près, mais large. Un coup long porte loin, mais étroit.', 5600);
        step = 5;
      } else if (step === 5 && night.time > hush + 5 && night.flash >= 1) {
        say(night, `Débordé ? ${tap('Le bouton rond', 'Clic droit ou touche Entrée')} : la grande corne, de tous les côtés à la fois.`, 5600);
        app.saved().seen.puree = true;
        step = 0;
      }
    },

    // Renvoie vrai quand l'événement n'intéresse que la brume.
    react(e, night) {
      const { seen } = app.saved();
      if (e.type === 'repond') {
        if (step === 2) step = 3;
        return true;
      }
      if (e.type === 'port') float(e, `+${e.points}`);
      else if (e.type === 'poumons') float({ x: 0, y: 0 }, 'Plus de souffle');
      else if (e.type === 'butor') {
        if (!seen.butor) say(night, 'Un butor ! Il chante comme ta corne, et les navires le croient. Un coup long, bien visé, le vexera.', 6500);
        seen.butor = true;
      } else if (e.type === 'butor-vole') float(e, `Vexé ! +${e.points}`);
      else if (e.type === 'charme') float(e, 'Il suit le butor', 'rouge');
      else if (e.type === 'eclaircie') say(night, e.count ? `Le soleil ! La brume se lève, et ${e.count > 1 ? `les ${e.count} derniers voient` : 'le dernier voit'} enfin le port.` : 'Le soleil ! La brume se lève.', 3400);
      else return false;
      return true;
    },

    finish(night) {
      const { sea } = app.run.fog;
      const data = app.saved();
      const old = data.brume[sea] && { ...data.brume[sea] };
      const record = logWatch(data.brume, sea, night);
      const stars = starsOfWatch(night.score);
      const { score: points, saved, lost, over, tale: { shooed } } = night;
      app.close(over === 'aube');
      app.ui.fogEnd({ stars, points, saved, lost, shooed, late: over === 'aube', old, record: record && !!old, feats: app.news });
    },

    actions: {
      puree: () => {
        if (app.mode !== 'titre') app.toTitle();
        app.ui.fogs(app.saved());
      },
      sonner: (sea) => watch.begin(sea),
    },
  };
  return watch;
}
