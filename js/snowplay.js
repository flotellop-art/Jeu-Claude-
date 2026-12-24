// « Un bonhomme de neige » pendant la promenade : ce qui se dit, ce qu'on entend, et celui qui reste ensuite sur l'île.
// Les règles sont dans snowman.js, l'image dans snowmanview.js. `app` est celui de la promenade (folkplay.js).
import { NAMES, SIZES, Snowman, snowy } from './snowman.js';
import { Statue, Yard } from './snowmanview.js';
import { NAMING } from './folk.js';
import { save, saved } from './save.js';

const HIDDEN = ['cache', 'bataille']; // là, il gênerait
const SAY = {
  touche: 'Pousse la boule : elle grossit en roulant.',
  'boule-petite': 'Encore trop petite pour monter. Fais-lui faire un tour.',
  'boule-prete': 'Assez grosse ! Pousse-la jusqu’à lui, elle montera toute seule.',
  posee: ['', 'Voilà pour les pieds. Il lui faut un ventre : une autre boule t’attend.', 'Et maintenant, la tête.'],
};

export function makeSnow(app) {
  let statue = null; // celui qui est debout : { key, body }
  let on = null; // le chantier : { work, yard, told }
  const left = {}; // un chantier laissé en plan se retrouve à la promenade suivante

  const here = () => (snowy(app.world.seaId, app.world.noel) && !HIDDEN.includes(app.mode) ? saved().bonshommes[app.world.seaId] : null);
  // Le village a grandi : s'il gênait, il fait un pas de côté.
  function shift(it, sea, built) {
    const ground = app.ground(sea);
    const at = ground.cell(it.x, it.z);
    if (at < 0 || !ground.free[at]) {
      let [best, far] = [-1, Infinity];
      ground.free.forEach((ok, k) => {
        const p = ground.spot(k);
        const d = ok ? Math.hypot(p.x - it.x, p.z - it.z) : Infinity;
        if (d < far) [best, far] = [k, d];
      });
      Object.assign(it, ground.spot(best));
    }
    Object.assign(it, { y: ground.high(it.x, it.z), built });
    save();
  }
  function stand(fresh = false) {
    const { world } = app;
    const it = here();
    const built = world.built[world.seaId] ?? 0;
    const key = it ? `${world.seaId} ${it.x} ${it.z} ${it.who} ${built}` : '';
    if (key === (statue?.key ?? '')) return;
    statue?.body.drop();
    statue = null;
    if (!it) return;
    if (it.built !== built) shift(it, world.seaId, built);
    statue = { key: `${world.seaId} ${it.x} ${it.z} ${it.who} ${built}`, body: new Statue(world, it, fresh) };
  }

  function handle(e) {
    const { ui, sound, world } = app;
    const { work, yard } = on;
    const text = SAY[e.type] ?? (e.type === 'boule-posee' && SAY.posee[e.stage]);
    if (text) {
      ui.hint(text, 5200);
      work.folk.hush = NAMING; // les autres se taisent le temps qu'on lise
    }
    if (e.type === 'boule-roule') sound.event({ type: 'roulee' }, null);
    else if (e.type === 'boule-saute' || e.type === 'boule-monte') sound.event({ type: 'jette-boule' }, null);
    else if (e.type === 'boule-prete') app.feel('trouve-la');
    else if (e.type === 'boule-posee') {
      sound.event({ type: 'pof', near: 0.6 }, null);
      app.feel('trouve-la');
    } else if (e.type === 'bonhomme') {
      const old = saved().bonshommes[world.seaId];
      if (old) yard.puff(old.x, old.y + 0.6, old.z, 16);
      saved().bonshommes[world.seaId] = { ...e.it, built: world.built[world.seaId] ?? 0 };
      saved().seen.bonhomme = true;
      save();
      stand(true);
      yard.puff(e.it.x, e.it.y + 1, e.it.z, 18, [1, 0.84, 0.45]);
      sound.event({ type: 'bien-rendu' }, null);
      delete left[world.seaId];
      work.folk.snowman = true;
      return { at: e.it, name: NAMES[e.it.name], text: 'Debout tant que la neige tient, sans rien demander. Une carotte, à la rigueur.' };
    }
    return null;
  }

  return {
    stand,
    // On descend se promener : s'il y a de la neige, une boule attend quelque part.
    begin(folk) {
      const { world } = app;
      folk.snowman = !!here();
      if (!snowy(world.seaId, world.noel)) return;
      const work = left[world.seaId] ?? new Snowman(folk);
      work.join(folk);
      left[world.seaId] = work;
      on = { work, yard: new Yard(world, work), told: false };
    },
    // Renvoie la carte à montrer quand il est fini : { name, text }.
    step(dt) {
      if (!on) return null;
      const { work } = on;
      const it = here();
      work.old = it ? { x: it.x, z: it.z, r: SIZES[0] } : null;
      work.step(dt);
      statue?.body.draw(dt);
      if (!on.told && !work.stage && work.near < 1.5) {
        on.told = true;
        app.ui.hint(SAY.touche, 5200);
      }
      return work.takeEvents().map(handle).find(Boolean) ?? null;
    },
    draw: (dt) => on?.yard.draw(dt),
    end() {
      on?.yard.drop();
      on = null;
    },
    get work() { return on?.work; },
  };
}
