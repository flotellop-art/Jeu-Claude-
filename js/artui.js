// Les seconds pouvoirs, à l'écran : les apprendre, puis choisir celui que l'on emporte.
// `app` est le jeu (main.js).
import { ARTS, SERVICE, armed, artChosen, artOpen, learned, served } from './arts.js';
import { KEEPERS, KEEPER_IDS, unlocked } from './keepers.js';
import { ICONS, POWERS } from './icons.js';
import { portrait } from './portraits.js';
import { many } from './text.js';

export function makeArts(app) {
  const mayChange = (run) => !!run && !run.day && !run.trial && !run.tale && artOpen(run.keeper, app.saved());

  return {
    // Un navire de plus au port : le gardien de la nuit y gagne en métier.
    serve(run) {
      const data = app.saved();
      const { keeper } = run;
      const before = learned(keeper, data);
      data.served[keeper] = served(keeper, data) + 1;
      if (before || !learned(keeper, data)) return;
      const { icon, power } = ARTS[keeper];
      app.news.push({ art: keeper, icon, name: `${KEEPERS[keeper].name} : ${power}` });
      app.ui.toast({ label: 'Second pouvoir appris', icon, name: power });
      app.unlockFeat('deuxmains');
      if (KEEPER_IDS.every((id) => learned(id, data))) app.unlockFeat('metier');
    },
    // Ce que l'aube propose d'échanger, ou rien.
    swap: (run) => (mayChange(run) ? { keeper: run.keeper, art: !!run.art } : null),

    actions: {
      // Depuis l'écran des gardiens.
      pouvoir: (arg) => {
        const [id, which] = arg.split(':');
        const data = app.saved();
        if (!Object.hasOwn(ARTS, id) || !artOpen(id, data)) return;
        data.arts[id] = which === '1';
        app.save();
        const post = document.getElementById(`poste-${id}`);
        if (!post) return;
        post.outerHTML = app.ui.post(id, data);
        document.getElementById(`poste-${id}`).querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      },
      // À l'aube, pour la suite de la partie.
      troquer: () => {
        const { run } = app;
        if (!mayChange(run)) return;
        run.art = !run.art;
        app.saved().arts[run.keeper] = run.art;
        app.keepRun();
        const b = document.getElementById('troc');
        if (b) b.innerHTML = app.ui.swapWords({ keeper: run.keeper, art: run.art });
      },
    },
  };
}

export const ART_SCREENS = {
  // Un gardien, et sous lui ses deux pouvoirs, ou ce qui lui manque pour apprendre le second.
  post(id, data) {
    const k = armed(id, artChosen(id, data));
    if (!unlocked(id, data)) return `<div class="gardien verrou">${portrait(id, false)}<div><b>${k.name}</b><i>${k.role}</i><p>À débloquer : ${k.need.text[0].toLowerCase()}${k.need.text.slice(1)}</p></div></div>`;
    const left = SERVICE - served(id, data);
    const choice = artOpen(id, data)
      ? `<div class="pouvoirs" role="group" aria-label="Le pouvoir de ${k.name}">${[KEEPERS[id], ARTS[id]].map((p, i) => `<button data-do="pouvoir" data-arg="${id}:${i}" aria-pressed="${!!i === artChosen(id, data)}">${POWERS[p.icon]}${p.power}</button>`).join('')}</div>`
      : `<p class="metier" style="--fait: ${Math.round((100 * served(id, data)) / SERVICE)}%">Second pouvoir : encore ${left} ${many(left, 'navire')} à ramener</p>`;
    return `<div class="poste" id="poste-${id}"><button class="gardien${id === data.keeper ? ' choisi' : ''}" data-do="garder" data-arg="${id}">${portrait(id)}<div><b>${k.name}</b><i>${k.role}</i>
      <p>${POWERS[k.icon]}<strong>${k.power}.</strong> ${k.text}</p><p>${k.trait}</p></div></button>${choice}</div>`;
  },
  swapWords({ keeper, art }) {
    const [now, other] = [armed(keeper, art), armed(keeper, !art)];
    return `${ICONS[now.icon]}<span>Pouvoir : ${now.power}. Prendre plutôt « ${other.power} »</span>`;
  },
  swap(it) {
    return it ? `<button class="fin pli" id="troc" data-do="troquer">${this.swapWords(it)}</button>` : '';
  },
};
