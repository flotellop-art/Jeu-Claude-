// « Les voix du sapin », le déroulement : la musique qui se remplit, les conseils, et la lumière autour du sapin.
// Les règles sont dans carol.js, la musique dans carolaudio.js. `app` est celui de la promenade (folkplay.js).
import { Carol } from './carol.js';
import { measure } from './carolaudio.js';
import { CREAM, GOLD } from './fx.js';
import { KEEPERS } from './keepers.js';
import { TREE } from './noel.js';
import { save, saved } from './save.js';

const COUNT = ['', 'Plus qu’un', 'Encore deux', 'Encore trois', 'Encore quatre'];
const START = 'Une boîte à musique joue dans le sapin. Va chercher les cinq autres : chacun connaît sa voix.';

export function makeCarol(app) {
  let on = null; // la soirée : { carol, walkers, bar, since }

  function handle(e) {
    const { ui, sound, world } = app;
    const { carol, walkers } = on;
    if (e.type === 'voix') {
      sound.singers = [...carol.here];
      walkers.hop(e.id, 0.5);
      const { length } = carol.missing;
      if (!e.left) ui.hint('Ils sont tous là. Il ne manque que toi, au pied du sapin.', 9000);
      else ui.hint(`${KEEPERS[e.id].name} a pris sa place. ${length ? `${COUNT[length]} à aller chercher.` : 'Les derniers arrivent.'}`, 4600);
    } else if (e.type === 'tous') {
      const { hero } = carol.folk;
      // On reprend du début, tous ensemble.
      sound.singers = [...carol.here, hero.id];
      sound.bar = 0;
      hero.sings = true;
      on.since = 0;
      ui.hint('');
      walkers.admire({ x: TREE[0] + Math.cos(carol.front), y: hero.y, z: TREE[2] + Math.sin(carol.front), h: carol.front, back: 9 }, 40);
      for (const o of [hero, ...carol.folk.hiders]) walkers.hop(o.id, 0.7);
      app.feel('trouve-la');
      saved().seen.chorale = true;
      save();
      return { name: 'Douce nuit', text: 'Franz Gruber, 1818. Six voix, un chat, et la mer qui baisse un peu le ton.' };
    }
    return null;
  }

  return {
    begin(folk, walkers) {
      const { world, sound, ui } = app;
      sound.singers = [];
      sound.scene('chorale', world.seaId);
      on = { carol: new Carol(folk, { x: TREE[0], z: TREE[2] }), walkers, bar: 0, since: -1 };
      ui.hint(START, 9000);
    },
    // Renvoie la carte à montrer quand tout le monde chante : { name, text }.
    step(dt) {
      if (!on) return null;
      const { carol } = on;
      carol.step();
      if (on.since >= 0 && (on.since += dt) > 26 && on.since - dt <= 26) app.ui.hint('Reste tant que tu veux : ils connaissent tous les couplets.', 6000);
      return carol.takeEvents().map(handle).find(Boolean) ?? null;
    },
    draw(dt) {
      if (!on) return;
      const { world: w } = app;
      const { carol, carol: { folk, here } } = on;
      const all = carol.final ? 6 : here.length;
      // L'étoile s'ouvre un peu plus à chaque voix.
      w.glow.put(TREE[0], TREE[1] + 4.75, TREE[2], 3 + all * 0.45 + Math.sin(w.time * 1.7) * 0.25, GOLD, 0.3 + all * 0.03);
      // Ceux qu'on cherche encore se voient à leur lanterne (folkplay.js). Corbin n'en a pas : une lueur sur lui.
      for (const o of carol.missing) if (o.id === 'corbin') w.glow.put(o.x, o.y + 0.5, o.z, 1.9 + Math.sin(w.time * 3 + o.x) * 0.2, GOLD, 0.5);
      if ((on.bar -= dt) > 0) return;
      on.bar = measure(0).long / 2;
      // Une étincelle monte de chaque voix, à la mesure.
      for (const o of [folk.hero, ...folk.hiders]) if (o.sings) w.glow.add({ x: o.x + (Math.random() - 0.5) * 0.3, y: o.y + 1.15, z: o.z + (Math.random() - 0.5) * 0.3, vy: 0.7 + Math.random() * 0.4, vx: (Math.random() - 0.5) * 0.3, size: 0.55, grow: -0.12, life: 2.6, color: Math.random() < 0.6 ? GOLD : CREAM, alpha: 0.95 });
    },
    end() {
      if (!on) return;
      on = null;
      app.sound.singers = null;
      app.sound.scene('titre', app.world.seaId);
    },
    lead: (input) => (on ? on.carol.lead(input) : input),
    get carol() { return on?.carol; },
  };
}
