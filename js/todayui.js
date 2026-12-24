// L'écran « Aujourd'hui » : la feuille de l'éphéméride, les quatre rendez-vous du jour et le bulletin de mer.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { SEAS } from './seas.js';
import { KEEPERS } from './keepers.js';
import { CROSSINGS } from './helm.js';
import { partOf } from './haul.js';
import { routeOf, snagOf } from './dayroute.js';
import { orderOf } from './album.js';
import { nameOf } from './safari.js';
import { daysTo, feastOn, nextFeast } from './feasts.js';
import { moonName, moonSvg, tonight } from './moon.js';
import { CHORES, bulletin, doneToday } from './today.js';
import { door } from './bits.js';
import { fmt, lower, plural } from './text.js';

// « Dans huit jours », sans compter les heures.
const wait = (n, what) => (n === 1 ? `${what} demain` : `${what} dans ${n} jours`);

// La fête du moment, et la prochaine. Noël a sa veille.
function season(now) {
  const feast = feastOn(now);
  const { feast: next } = nextFeast(now);
  const left = feast ? daysTo(feast, now) : -1;
  if (left > 1) return `${wait(left, feast.name)}.`;
  const noel = feast?.id === 'noel';
  const name = left === 1 ? (noel ? 'Veille de Noël' : wait(1, feast.name)) : left === 0 ? (noel ? 'Joyeux Noël' : feast.name) : feast?.id === 'ete' ? feast.name : '';
  return `${name ? `${name}. ` : ''}${wait(daysTo(next, now), next.name)}.`;
}

export const TODAY_SCREENS = {
  // `now` : la date d'ici. `sea`, `keeper` : ceux du défi du jour.
  today(data, day, { sea, keeper, now = new Date(), feats = [] }) {
    const { daily, route, album, seas, pleins } = data;
    const say = (options) => now.toLocaleDateString('fr-FR', options);
    const { phase, wait: nights, full } = tonight(now);
    const { sea: to, snag, parts: [part] } = routeOf(day);
    const order = orderOf(day, seas);
    const done = Object.fromEntries(CHORES.map((c) => [c.id, c.done(data, day)]));
    const n = doneToday(data, day);
    const streak = daily.streak > 1 && daily.day >= day ? `, ${daily.streak} jours d’affilée` : '';
    const doors = [
      door('defi', ICONS.phare, 'Le défi du jour', `${SEAS[sea].name}, avec ${KEEPERS[keeper].name}. Les mêmes nuits pour tout le monde.`, done.defi ? `${fmt(daily.best)} points${streak}` : ''),
      door('traversee-jour', ICONS.compass, 'La traversée du jour', `${CROSSINGS[to].name}. À bord : ${lower(partOf[part].name)}. Souci : ${lower(snagOf[snag].name)}.`, done.route ? `${plural(route.lit, 'bouée', 'bouées')}, ${plural(route.stars, 'étoile', 'étoiles')} sur 3` : ''),
      door('ciel-jour', ICONS.constellation, 'Le ciel du jour', 'Une figure neuve à tracer d’un seul trait, sans montre.', done.ciel ? 'Tracé' : ''),
      door('chasse', ICONS.appareil, 'La commande du jour', `La Gazette veut une photo : ${lower(nameOf(order.id))}, ${SEAS[order.sea].name}.`, done.image ? 'Livrée' : ''),
    ];
    this.show('panneau', `<section class="carte"><header class="ephemeride"><div aria-hidden="true"><i>${say({ month: 'long' })}</i><b>${now.getDate()}</b><i>${say({ weekday: 'long' })}</i></div>
        <h2>Aujourd’hui</h2><p>${season(now)}<br>${moonSvg(phase)} ${moonName(phase)}${full ? '' : `, pleine ${nights === 1 ? 'demain soir' : `dans ${nights} soirs`}`}.</p></header>
      ${this.feats(feats)}
      <div class="cote">${doors.join('')}</div>
      <p>${n === CHORES.length ? 'Quatre sur quatre. Le phare te doit un café.' : `${n || 'Rien'} sur ${CHORES.length} pour l’instant. ${n ? 'La journée n’est pas finie.' : now.getHours() < 5 || now.getHours() > 20 ? 'Il n’est jamais trop tard, il est seulement tard.' : 'La mer a tout son temps.'}`}${pleins.n ? ` ${plural(pleins.n, 'journée pleine', 'journées pleines')} au carnet.` : ''}</p>
      <section class="bulletin"><h3>Le bulletin de mer</h3>${bulletin(day, seas).map(({ name, text }) => `<p><b>${name}</b> ${text}</p>`).join('')}</section>
      <div class="pile bas"><button class="gros" data-do="titre" data-retour>Retour à l’accueil</button></div></section>`);
  },
};
