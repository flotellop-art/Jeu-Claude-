// Le kiosque : l'édition qui sort après chaque partie, et les douze dernières, gardées dans le carnet de bord.
import { ISSUES_MOST, edition, issueOf, readIssue } from './gazette.js';
import { PLATE, printGazette } from './gazetteview.js';
import { keeperOf } from './postcard.js';
import { dayName } from './share.js';
import { ended, typo } from './text.js';
import { saved } from './save.js';
import { frontOf, imageOf, shotsInAlbum, starsInAlbum, toFront } from './album.js';

const ELSEWHERE = 'La photo est restée dans l’autre appareil. Le phare a bien voulu la remplacer.';

// Le code à copier d'un appareil à l'autre laisse les journaux derrière lui : il est déjà bien assez long.
export const light = (data) => JSON.parse(JSON.stringify(data, (k, v) => (k === 'press' || k === 'news' ? undefined : v)));

export function makePress(app) {
  // La partie est finie : son journal rejoint la pile. À appeler avant de sauvegarder.
  function print(run, won, { shot = '', ...more } = {}) {
    const list = saved().press;
    list.unshift(readIssue({ ...issueOf(run, { won, at: Date.now(), day: app.today(), no: (list[0]?.no ?? 0) + 1, ...more }), shot }));
    list.length = Math.min(list.length, ISSUES_MOST);
  }
  // La commande du jour est livrée : une édition spéciale sort tout de suite. `shot` est la clé de la photo, `image` son tirage.
  function special(shot, image) {
    const { album, keeper } = saved();
    toFront(app.today(), image);
    const stats = { saved: shotsInAlbum(album), lost: 0, kills: 0 };
    print({ sea: shot.split('-')[0], keeper, stats, score: starsInAlbum(album), seed: Date.now() % 1e9 }, true, { kind: 'une', night: album.une.n, shot });
  }

  // La photo d'une édition spéciale, recadrée. Rien si elle est restée sur un autre appareil.
  async function shotOf(issue) {
    const [sea, id] = issue.shot.split('-');
    const src = frontOf(issue.day) || imageOf(sea, id);
    const from = src && (await new Promise((ok) => Object.assign(new Image(), { onload() { ok(this); }, onerror: () => ok(null), src })));
    if (!from) return null;
    const plate = document.createElement('canvas');
    [plate.width, plate.height] = PLATE;
    const side = Math.max(...PLATE);
    plate.getContext('2d').drawImage(from, (plate.width - side) / 2, (plate.height - side) / 2, side, side);
    return plate;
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
      const own = issue.shot && (await shotOf(issue));
      const { canvas, page } = await printGazette(issue, own || shoot(issue), issue.shot && !own ? ELSEWHERE : '');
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
  return { print, special, actions };
}
