// L'écran de l'almanach. Cette méthode est ajoutée à la classe UI (voir ui.js).
import { ICONS, chevronSvg } from './icons.js';
import { PAGES, have, isDone, readable, stamped } from './almanac.js';
import { SEASONS, seasonOf } from './seasons.js';
import { monthSvg } from './almanacart.js';
import { COATS, LIGHTS, swatch } from './paint.js';
import { dayName } from './share.js';
import { fmt, plural } from './text.js';
import { moonName, moonSvg, tonight } from './moon.js';

const PRIZES = Object.fromEntries(COATS.filter((c) => SEASONS[c.need?.[0]]).map((c) => [c.need[0], c]));
const YEAR = LIGHTS.find((l) => l.need?.[0] === 'pages');
const SEASON_OF = { hiver: 'd’hiver', printemps: 'de printemps', été: 'd’été', automne: 'd’automne' };
const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const ALMANAC_SCREENS = {
  // `fresh` : les pages qu'on vient de finir, dont le tampon tombe. `home` : l'écran où l'on retourne.
  almanac(data, id, fresh, home) {
    const open = readable(data);
    const i = PAGES.findIndex((p) => p.id === id);
    const { name, of, saying, tasks } = PAGES[i];
    const read = i < open;
    const date = data.almanach[id];
    const arrow = (to, label) => `<button class="fleche" data-do="almanach" data-arg="${PAGES[to]?.id ?? ''}" aria-label="${label}" ${PAGES[to] ? '' : 'disabled'}>${chevronSvg}</button>`;
    const row = (task) => {
      const [n, done] = [have(task, data), isDone(task, data)];
      return `<li><button data-do="${task.go}" class="${done ? 'fait' : ''}"><i>${done ? tick : ''}</i><span>${task.text}</span>${done || task.want < 2 ? '' : `<small>${fmt(n)} sur ${fmt(task.want)}</small>`}</button></li>`;
    };
    const season = seasonOf(id);
    const prize = PRIZES[season];
    const won = SEASONS[season].filter((m) => data.almanach[m]).length;
    const total = stamped(data);
    const moon = tonight();
    const sky = moon.full ? 'Ce soir, c’est la pleine lune.' : `${moonName(moon.phase)}${moon.wait > 1 ? `, pleine dans ${moon.wait} jours` : ', pleine demain'}.`;
    const whole = total === PAGES.length;
    const reward = whole ? `L’année est finie. La lumière « ${YEAR.name} » t’attend à l’atelier du peintre.`
      : won === 3 ? `Une saison entière. La robe « ${prize.name} » t’attend à l’atelier du peintre.`
        : `${['Trois pages', 'Encore deux pages', 'Encore une page'][won]} ${SEASON_OF[season]}, et la robe « ${prize.name} » est à toi.`;
    this.show('panneau', `<section class="carte almanach"><header><h2>L’almanach</h2><p>${total ? `${plural(total, 'page finie', 'pages finies')} sur ${PAGES.length}.` : 'Trois choses à faire par mois, dans l’ordre qu’on veut.'}</p><p class="ce-soir">${moonSvg(moon.phase)}${sky}</p></header>
      <div class="calendrier${read ? '' : ' collee'}">
        <nav>${arrow(i - 1, 'Page précédente')}<h3>${name}</h3>${arrow(i + 1, 'Page suivante')}</nav>
        <div class="image">${monthSvg(id, name)}${date ? `<b class="tampon${fresh.includes(id) ? ' tombe' : ''}">Fait<small>${dayName(date)}</small></b>` : ''}</div>
        ${read ? `<p class="dicton">${saying}</p><ul>${tasks.map(row).join('')}</ul>` : `<p class="dicton">Cette page est encore collée. Fais deux choses de la page ${PAGES[i - 1].of}, et elle se détachera.</p>`}
      </div>
      <div class="saison"><i class="teinte" style="--teinte: ${swatch(whole ? YEAR : prize)}"></i><p>${reward}</p></div>
      <div class="mois">${PAGES.map((p, k) => `<button data-do="almanach" data-arg="${p.id}" aria-label="${p.name}" aria-pressed="${k === i}" class="${data.almanach[p.id] ? 'fini' : k < open ? '' : 'collee'}">${p.name[0]}</button>`).join('')}</div>
      <div class="pile bas"><button class="gros" data-do="${home}" data-retour>Retour</button></div></section>`);
  },
};
