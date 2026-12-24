// Le kiosque : l'édition qui sort après chaque partie, et les douze dernières, gardées dans le carnet de bord.
import { ISSUES_MOST, edition, issueOf, readIssue } from './gazette.js';
import { PAGE, PLATE, printGazette } from './gazetteview.js';
import { keeperOf } from './postcard.js';
import { dayName } from './share.js';
import { ended, typo } from './text.js';
import { saved } from './save.js';

// Le code à copier d'un appareil à l'autre laisse les journaux derrière lui : il est déjà bien assez long.
export const light = (data) => JSON.parse(JSON.stringify(data, (k, v) => (k === 'press' || k === 'news' ? undefined : v)));

export function makePress(app) {
  // La partie est finie : son journal rejoint la pile. À appeler avant de sauvegarder.
  function print(run, won, more) {
    const list = saved().press;
    list.unshift(readIssue(issueOf(run, { won, at: Date.now(), day: app.today(), no: (list[0]?.no ?? 0) + 1, ...more })));
    list.length = Math.min(list.length, ISSUES_MOST);
  }

  // La photo de la une : l'île qu'on a sous les yeux, ou celle de cette édition, à la même heure.
  function shoot(issue) {
    const { world } = app;
    if (app.mode === 'fin') return world.press(...PLATE);
    const [sea, dawn, goal] = [world.seaId, world.dawn, world.dawnGoal];
    const show = (id, light, next) => {
      world.setSea(id, true);
      world.dawn = light;
      world.dawnGoal = next;
      world.update(null, 0);
    };
    show(issue.sea, issue.won ? 1 : 0, issue.won ? 1 : 0);
    const shot = world.press(...PLATE);
    show(sea, dawn, goal);
    world.render();
    return shot;
  }

  const actions = {
    gazette: async (i = 0) => {
      const issue = saved().press[Number(i)];
      if (!issue) return;
      const from = app.ui.page;
      const { canvas, page } = await printGazette(issue, shoot(issue));
      const keep = await keeperOf(canvas, `la-gazette-du-port-${issue.no}.jpg`).catch(() => null);
      if (app.ui.page !== from) return;
      app.sound.play('papier');
      app.ui.gazette(canvas, keep, typo([`La Gazette du port. ${page.title}.`, page.deck, page.lead, ...page.columns.map(([head, text]) => `${ended(head)} ${text}`)].join(' ')));
    },
    kiosque: () => app.ui.newsstand(saved().press.map((issue, i) => {
      const { title, place } = edition(issue);
      return { i, title, place, day: dayName(issue.day), no: issue.no };
    })),
  };
  return { print, actions };
}
