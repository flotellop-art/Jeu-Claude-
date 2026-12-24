// L'album de « La chasse aux images ». Les étoiles suivent la partie ; les images, elles, restent sur l'appareil.
import { MEETS, shotKey } from './safari.js';
import { SEA_IDS, isOpen } from './seas.js';
import { ISSUES_MOST } from './gazette.js';

const KEY = 'le-phare.album';
export const PRINT = 360; // côté d'une image gardée

// `vues` : par sujet, les étoiles de sa meilleure photo, plus une. `phare` : ceux qu'on a pris avec le phare derrière.
export const starsOn = (album, sea, id) => (album.vues[shotKey(sea, id)] ?? 1) - 1;
export const taken = (album, sea, id) => shotKey(sea, id) in album.vues;
const every = Object.entries(MEETS).flatMap(([sea, list]) => list.map(({ id }) => [sea, id]));
export const starsInAlbum = (album) => every.reduce((n, [sea, id]) => n + starsOn(album, sea, id), 0);
export const shotsInAlbum = (album) => every.filter(([sea, id]) => taken(album, sea, id)).length;

// La commande du jour : la Gazette veut un sujet, pris au bon moment, dans une mer où l'on peut aller.
export function orderOf(day, seas) {
  const list = SEA_IDS.filter((sea) => isOpen(sea, seas)).flatMap((sea) => MEETS[sea].map(({ id }) => ({ sea, id })));
  const n = Math.imul(Number(day.replaceAll('-', '')), 2654435761) >>> 0;
  return list[(n >>> 7) % list.length];
}
export const delivered = (album, day) => album.une.last === day;
// Une sortie rapporte-t-elle la commande ? Elle ne compte qu'une fois par jour.
export function deliver(album, day, order, sea, shots) {
  if (delivered(album, day) || order.sea !== sea || !shots.some((shot) => shot.id === order.id && shot.stars === 3)) return false;
  Object.assign(album.une, { last: day, n: album.une.n + 1 });
  return true;
}

let images = null;
function read() {
  if (images) return images;
  try {
    images = JSON.parse(localStorage.getItem(KEY) ?? '{}') || {};
  } catch {
    images = {};
  }
  return images;
}
export const imageOf = (sea, id) => read()[shotKey(sea, id)] ?? '';
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(images));
  } catch {
    // Plus de place : l'album garde ses étoiles, et l'image jusqu'à la fermeture.
  }
}
// La photo de la une d'un jour, à part : celle de l'album, meilleure ou plus ancienne, ne bouge pas.
const FRONT = 'une ';
export const frontOf = (day) => read()[FRONT + day] ?? '';
export function toFront(day, image) {
  const all = read();
  all[FRONT + day] = image;
  const days = Object.keys(all).filter((k) => k.startsWith(FRONT)).sort();
  for (const old of days.slice(0, -ISSUES_MOST)) delete all[old];
  keep();
}

// Colle les photos d'une sortie : seulement celles qui valent mieux que l'ancienne. Renvoie, par sujet, ce qui a changé.
export function paste(album, sea, shots, draw) {
  const news = {};
  for (const shot of shots) {
    const key = shotKey(sea, shot.id);
    const old = album.vues[key];
    const mark = shot.stars + 1;
    const lamp = shot.tower && !album.phare[key];
    if (shot.tower) album.phare[key] = true;
    if (old >= mark && !(lamp && old === mark) && imageOf(sea, shot.id)) continue;
    if (!old || mark > old) news[shot.id] = old ? 'mieux' : 'neuve';
    album.vues[key] = Math.max(old ?? 0, mark);
    if (!old || mark >= old) read()[key] = draw(shot);
  }
  keep();
  return news;
}
