// La carte des mers : toutes les mers du jeu sur une seule feuille, dans l'ordre du voyage. On en touche une pour y aller.
import { PLACES, curve, pt, r1, roseAt, sheet } from './atlas.js';
import { ICONS, chevronSvg } from './icons.js';
import { SEAS, SEA_IDS, isOpen } from './seas.js';
import { MASTERS } from './bestiary.js';
import { KEEPERS } from './keepers.js';
import { NAMES } from './seachart.js';
import { makeRng } from './rng.js';
import { fmt, plural, typo } from './text.js';

const WAVES = 'M4 82c5-4 9-4 14 0s9 4 14 0 9-4 14 0 9 4 14 0 9-4 14 0 9 4 14 0 9-4 14 0 9 4 14 0';
const WAVES_LOW = 'M22 89c5-3 8-3 12 0s8 3 12 0 8-3 12 0 8 3 12 0 8-3 12 0 8 3 12 0';
const swell = `<path d="${WAVES}" class="eau"/><path d="${WAVES_LOW}" class="eau"/>`;
const TOWER = '<path d="M52 47l3-31h12l3 31z" fill="#fff5dc"/><path d="M54 27h14l1 9H53zM52.5 42h17l.5 5H52z" fill="#d2452f"/><path d="M55 16h12V9H55z" fill="#ffd76a"/><path d="M52 9l9-7 9 7z" fill="#d2452f"/>';
const PALM = '<path d="M99 74c-2-10-1-18 3-24" fill="none"/><path d="M102 50c-8-6-14-2-16 4 6-3 12-3 16-4zM102 50c2-9 10-10 15-6-6 0-11 3-15 6zM102 50c8-2 13 3 13 10-3-5-8-9-13-10z" fill="#4d8a5a"/>';
const SPARKS = (list) => list.map(([x, y, r]) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z" fill="#ffe08a" stroke="none"/>`).join('');
const MIRROR = '<path d="M20 45c8-9 15-6 22-14 6 5 10 1 16 6 8-3 14 3 24 8z" fill="#7f93b8"/><path d="M58 45l6-30 7 30zM74 45l4-17 6 17zM46 45l3-13 5 13z" fill="#dbe7ff"/><circle cx="98" cy="22" r="8" fill="#fff3c8"/>';

// Un dessin par mer, dans une case de 120 sur 90.
const SITES = {
  cap: `<path d="M12 70c6-13 14-21 27-23 10-1 14 3 24 3 16 0 29 8 43 20z" fill="#8fae7e"/><path d="M12 70h94l-9 9-10-4-12 6-14-6-16 6-14-6-12 4z" fill="#8a7461"/>${TOWER}<path d="M80 63V53l8-7 8 7v10z" fill="#fff5dc"/><path d="M77 54l11-9 11 9z" fill="#2f6f74"/><path d="M24 62V53l6-6 6 6v9z" fill="#ffe3a8"/><path d="M22 54l8-8 8 8z" fill="#a85a44"/>${swell}`,
  glace: `<path d="M18 17c14-11 30 2 46-6s26-4 38 2M26 25c12-8 24 1 38-5" fill="none" stroke="#4fae8c" stroke-width="2.4"/><path d="M8 76L25 38l9 11 14-28 17 55z" fill="#eefafc"/><path d="M48 21l17 55H44l6-27z" fill="#a4d0de"/><path d="M60 76l14-28 8 8 9-15 21 35z" fill="#dcf1f5"/><path d="M91 41l21 35H92l-5-18z" fill="#97c5d5"/><path d="M33 76c-1-9 1-13 4-13s5 4 4 13z" fill="#22333b"/><path d="M35 75c0-6 1-8 2-8s3 2 2 8z" fill="#fff" stroke="none"/>${swell}`,
  feu: `<path d="M50 20c-7-3-5-11 2-10 0-7 11-9 14-3 8-2 10 7 4 10-5 4-14 5-20 3z" fill="#e9dccb"/><path d="M8 75L42 26c6 4 15 4 21 0l30 49z" fill="#8a5a4a"/><path d="M42 26c6 4 15 4 21 0l6 10-6 5-3 16-6-12-6 5-5-11-5-4z" fill="#ee6a2c"/>${PALM}<path d="M2 75h116c-7 5-22 7-58 7S9 80 2 75z" fill="#e6c581"/><path d="${WAVES_LOW}" class="eau"/>`,
  ys: `<path d="M20 74V52l11-9 11 9v22z" fill="#e4d6b2"/><path d="M17 54l14-13 14 13z" fill="#a85a44"/><path d="M74 74V56l12-9 12 9v18z" fill="#e4d6b2"/><path d="M71 58l15-13 15 13z" fill="#a85a44"/><path d="M47 74V34h20v40z" fill="#f1e8cf"/><path d="M44 36L57 5l13 31z" fill="#3f747c"/><circle cx="57" cy="46" r="4.500" fill="#ffd76a"/><path d="M53 74V60c0-5 8-5 8 0v14z" fill="#5b4a3c"/><path d="M2 68c6-5 11-5 17 0s11 5 17 0 11-5 17 0 11 5 17 0 11-5 17 0 11 5 17 0 8-4 14-1v17H2z" fill="#7fb0a3" fill-opacity=".88"/><circle cx="30" cy="77" r="1.800" fill="#fff"/><circle cx="35" cy="73" r="1.300" fill="#fff"/><path d="M82 77c4-4 9-4 12 0-3 4-8 4-12 0zM82 77l-5-3v6z" fill="#ffb45a"/>`,
  bout: `<path d="M50 6h58a7 7 0 017 7v64a7 7 0 01-7 7H60z" fill="#38325c"/>${SPARKS([[78, 18, 4], [104, 48, 5], [86, 58, 3], [107, 74, 3], [96, 70, 2.5], [72, 34, 2.5]])}<circle cx="95" cy="28" r="9" fill="#e6a35c"/><path d="M82 33c8 1 21-3 27-10" fill="none" stroke="#fff3d9"/><path d="M4 42c6-4 10-4 15 0s10 4 15 0 9-4 15 0c12-1 16 8 16 42H11a7 7 0 01-7-7z" fill="#6f9fae"/><path d="M49 42c12-1 17 8 17 42H55c1-18 0-32-6-42z" fill="#e4f3f5"/><path d="M56 52c3 8 4 18 4 30" fill="none" stroke="#6f9fae"/><path d="M20 38h20l-4 7H24z" fill="#a85a44"/><path d="M29 38V20l11 14H29z" fill="#fff5dc"/><path d="M13 60c4-3 8-3 12 0s8 3 12 0M18 71c4-3 8-3 12 0s8 3 12 0" class="eau"/>`,
  ciel: `<path d="M22 52h50l-10 12-9 4-6 13-9-11-8-4z" fill="#8d7a68"/><path d="M18 52c5-8 16-11 28-11s24 3 30 11z" fill="#8fae7e"/><path d="M38 42V30" fill="none"/><path d="M38 14c8 0 11 6 9 11 3 6-3 11-9 10-6 1-12-4-9-10-2-5 1-11 9-11z" fill="#5d946a"/><path d="M52 41v-8l6-6 6 6v8z" fill="#fff5dc"/><path d="M50 34l8-8 8 8z" fill="#a85a44"/><path d="M92 5c11 0 17 7 17 15 0 8-8 12-12 19H87c-4-7-12-11-12-19 0-8 6-15 17-15z" fill="#d2452f"/><path d="M92 5c6 8 6 24 2 34h-4c-4-10-4-26 2-34z" fill="#ffe3a8"/><path d="M88 39v6M96 39v6" fill="none"/><path d="M87 45h10v7H87z" fill="#8a5a3a"/><path d="M4 84c-4-9 5-15 12-11 3-10 17-10 20-1 8-3 14 4 11 12z" fill="#fff"/><path d="M66 84c-2-8 6-13 12-9 3-9 16-9 19 0 9-3 16 2 14 9z" fill="#fff"/>`,
  sable: `<path d="M27 6a12 12 0 1011 17A10 10 0 0127 6z" fill="#fff3c8"/><path d="M2 72c18-2 28-20 42-32 8 17 22 30 42 32z" fill="#e8c07a"/><path d="M44 40c-4 13 2 26 13 32h29C68 68 51 57 44 40z" fill="#c4934a"/><path d="M70 68l16-25 16 25z" fill="#fff5dc"/><path d="M86 43l5 25H81z" fill="#d2452f"/><path d="M86 43v-8l8 3-8 3" fill="#ffd76a"/><path d="M0 80c26-11 50-3 65-8s31-9 55-2v15H0z" fill="#f1d69b"/><path d="M14 82c10-4 20-5 32-3M66 80c12-4 24-5 38-3" fill="none" stroke-opacity=".45"/>`,
  miroir: `${MIRROR}<g transform="matrix(1 0 0 -1 0 92)" opacity=".5">${MIRROR}</g>${SPARKS([[14, 16, 4], [36, 10, 3], [14, 74, 3], [112, 60, 3]])}<path d="M4 46h112" fill="none" stroke-width="2"/>`,
  meca: `<path d="M64.0 50.0L68.9 52.8L68.3 56.6L62.8 57.8L61.4 61.3L64.6 65.9L62.4 69.1L57.0 67.8L54.2 70.3L55.1 75.9L51.7 77.8L47.4 74.3L43.8 75.3L42.2 80.7L38.3 81.0L35.9 75.9L32.2 75.3L28.4 79.5L24.8 78.0L24.9 72.4L21.8 70.3L16.6 72.4L13.9 69.5L16.4 64.5L14.6 61.3L9.0 60.9L7.8 57.2L12.3 53.7L12.0 50.0L7.1 47.2L7.7 43.4L13.2 42.2L14.6 38.7L11.4 34.1L13.6 30.9L19.0 32.2L21.8 29.7L20.9 24.1L24.3 22.2L28.6 25.7L32.2 24.7L33.8 19.3L37.7 19.0L40.1 24.1L43.8 24.7L47.6 20.5L51.2 22.0L51.1 27.6L54.2 29.7L59.4 27.6L62.1 30.5L59.6 35.5L61.4 38.7L67.0 39.1L68.2 42.8L63.7 46.3z" fill="#d9a04a"/><circle cx="38" cy="50" r="19" fill="#f1cf8c"/><path d="M38 31v38M19 50h38M24.600 36.600l26.800 26.800M51.400 36.600L24.600 63.400" stroke-width="2"/><path d="M104.0 64.0L107.8 66.5L107.1 69.9L102.6 70.6L100.9 73.4L102.6 77.7L100.0 80.0L95.9 77.9L92.9 79.2L91.7 83.6L88.3 84.0L86.2 79.9L83.1 79.2L79.5 82.1L76.4 80.3L77.2 75.8L75.1 73.4L70.5 73.6L69.1 70.4L72.3 67.2L72.0 64.0L68.2 61.5L68.9 58.1L73.4 57.4L75.1 54.6L73.4 50.3L76.0 48.0L80.1 50.1L83.1 48.8L84.3 44.4L87.7 44.0L89.8 48.1L92.9 48.8L96.5 45.9L99.6 47.7L98.8 52.2L100.9 54.6L105.5 54.4L106.9 57.6L103.7 60.8z" fill="#c8705a"/><circle cx="88" cy="64" r="11" fill="#e8a48c"/><circle cx="88" cy="64" r="3.500" fill="#fff5dc"/><path d="M31 50l2.500-26h9L45 50z" fill="#fff5dc"/><path d="M32.700 33h10.600l.7 8H32z" fill="#d2452f"/><path d="M33 24v-7h10v7z" fill="#ffd76a"/><path d="M30.500 17L38 9l7.500 8z" fill="#2f6f74"/><path d="M74 44V20L88 8l14 12v24z" fill="#4a3a78"/><circle cx="88" cy="26" r="9" fill="#fff5dc"/><path d="M88 26v-7M88 26l4 2.500" stroke="#d2452f" stroke-width="2.200"/>${swell}`,
};
const FOG = '<path d="M14 72c-9-14 6-26 19-18 4-18 34-19 39-2 15-7 30 7 21 20z" fill="#f7ecd2"/><path d="M52 47c0-9 15-9 15 0 0 6-7 6-7 12M60 65v.5" fill="none" stroke-width="3.4"/>';

// Le voyage serpente : de bas en haut sur une feuille debout, en deux rangs sur une feuille couchée.
export function worldLayout(w, h) {
  const pad = 22;
  // Autant de colonnes qu'il en faut pour que les îles soient les plus grandes possible.
  const [k, cols] = [2, 3, 4, 5].map((n) => [Math.min((w - pad * 2) / n / 134, ((h - pad * 2) / Math.ceil(SEA_IDS.length / n) - 20) / 92, 1.9), n]).reduce((a, b) => (b[0] > a[0] + 0.01 ? b : a));
  const [cw, ch] = [(w - pad * 2) / cols, (h - pad * 2) / Math.ceil(SEA_IDS.length / cols)];
  const place = {};
  for (const [i, id] of SEA_IDS.entries()) {
    const row = Math.floor(i / cols);
    // Un rang incomplet se met au milieu.
    const count = Math.min(cols, SEA_IDS.length - row * cols);
    const col = (cols - count) / 2 + (row % 2 ? count - 1 - (i % cols) : i % cols);
    const sway = ((i * 37) % 11) / 11 - 0.5; // un peu de travers, comme de vraies îles
    place[id] = { x: pad + cw * (col + 0.5) + sway * Math.max(0, cw - 134 * k) * 0.7, y: h - pad - ch * (row + 0.5) - 8 + sway * Math.max(0, ch - 20 - 92 * k) * 0.9 };
  }
  return { w, h, cw, ch, k, place };
}

export function drawWorld(l, seas) {
  const { w, h, k, place } = l;
  const spots = SEA_IDS.map((id) => place[id]);
  const rand = makeRng(77);
  // La route, en pointillé jusqu'où l'on n'a pas encore vaincu.
  const legs = curve(spots).split('C').slice(1).map((c, i) => `M${pt(spots[i])}C${c}`);
  const route = (won) => legs.filter((_, i) => !!seas[SEA_IDS[i]].won === won).join('') || 'M0 0';
  const taken = [...spots.map((s) => ({ ...s, rx: 66 * k, ry: 62 * k })), { x: w / 2, y: h / 2, rx: 34, ry: 34 }];
  let depths = '';
  for (let i = 0; i < 60; i++) {
    const p = { x: rand.range(26, w - 26), y: rand.range(28, h - 24), rx: 20, ry: 16 };
    if (taken.some((s) => Math.abs(s.x - p.x) < s.rx && Math.abs(s.y - p.y) < s.ry)) continue;
    taken.push(p);
    depths += `<text x="${r1(p.x)}" y="${r1(p.y)}">${rand.int(3, 90)}</text>`;
  }
  const sites = SEA_IDS.map((id) => {
    const [p, shut] = [place[id], !isOpen(id, seas)];
    return `<g transform="translate(${r1(p.x - 60 * k)} ${r1(p.y - 46 * k)}) scale(${r1(k * 100) / 100})" class="site${shut ? ' fermee' : ''}"><ellipse cx="60" cy="66" rx="66" ry="27" class="halo"/>${shut ? FOG : SITES[id]}</g>
      <text x="${r1(p.x)}" y="${r1(p.y + 46 * k + 13)}" class="nom">${l.cw < 150 ? PLACES[id].name : NAMES[id]}</text>`;
  }).join('');
  return sheet(w, h, `${roseAt({ x: w / 2, y: h / 2 })}<g class="sondes">${depths}</g><path d="${route(false)}" class="route"/><path d="${route(true)}" class="route faite"/>${sites}`);
}

const state = (id, { won, wind, run }, seas) => (!isOpen(id, seas) ? 'Encore dans la brume' : won ? `Maître vaincu${wind ? `, force ${wind}` : ''}` : run ? `Nuit ${run.night + (run.dawn ? 1 : 0)} en cours` : SEAS[id].level);

export const WORLD_SCREENS = {
  world({ sea, seas }, daily) {
    this.show('tournee monde', `<section>
      <header><button class="fleche" data-do="titre" data-retour aria-label="Retour à l’accueil">${chevronSvg}</button><h2>Les mers</h2></header>
      <div class="atlas"></div><aside aria-live="polite"></aside></section>`);
    const box = this.screen.querySelector('.atlas');
    const l = worldLayout(box.clientWidth, box.clientHeight);
    const at = ({ x, y }) => `left:${r1(x)}px;top:${r1(y)}px`;
    const size = `width:${r1(Math.min(l.cw, Math.max(126 * l.k, l.cw < 150 ? 0 : 156)))}px;height:${r1(96 * l.k + 20)}px`;
    box.innerHTML = `${drawWorld(l, seas)}${SEA_IDS.map((id) => `<button class="escale" style="${at({ x: l.place[id].x, y: l.place[id].y + 9 })};${size}" data-do="viser" data-arg="${id}" aria-pressed="false" aria-label="${SEAS[id].name}, ${state(id, seas[id], seas)}">${seas[id].won ? `<i class="dormeur">${ICONS[SEAS[id].boss]}</i>` : ''}</button>`).join('')}
      <i class="bernique" style="${at(this.moored(l.place[sea], l))}">${ICONS.navire}</i>`;
    box.style.setProperty('--k', Math.min(1, l.k).toFixed(2));
    this.atlas = l;
    this.worldSea(sea, { sea, seas }, daily);
  },
  // Le bateau mouille au pied de l'île.
  moored: (p, l) => ({ x: p.x - 44 * l.k, y: p.y + 46 * l.k }),

  worldSea(id, { sea, seas }, daily) {
    for (const b of this.screen.querySelectorAll('.escale')) b.setAttribute('aria-pressed', b.dataset.arg === id);
    const book = seas[id];
    const open = isOpen(id, seas);
    const { name, text, boss, after = [], needs } = SEAS[id];
    const missing = after.filter((k) => !seas[k].won);
    const key = needs === 1 ? 'Bats un maître, dans l’une des trois premières mers, et la brume se lèvera.'
      : `La brume se lèvera quand tu auras vaincu ${missing.length > 1 ? 'les maîtres de ces mers' : 'le maître de cette mer'} : ${missing.map((k) => NAMES[k]).join(', ')}.`;
    const facts = [book.best ? `Record : ${fmt(book.best)} points, nuit ${book.night}.` : '', book.saved ? `${plural(book.saved, 'navire sauvé', 'navires sauvés')}.` : '', open && daily.sea === id ? `Le défi du jour se joue ici, avec ${KEEPERS[daily.keeper].name}.` : ''].filter(Boolean);
    this.screen.querySelector('aside').innerHTML = typo(`<h3>${name}</h3><p class="lieu">${state(id, book, seas)}</p>
      <p>${open ? text : key}</p>${book.won ? `<p>${MASTERS[boss]} y dort.</p>` : ''}${facts.length ? `<p class="gain">${facts.join(' ')}</p>` : ''}
      ${open ? `<button class="gros" data-do="voguer" data-arg="${id}">${id === sea ? 'Rester ici' : 'Mettre le cap'}</button>` : ''}`);
  },
  worldSail(id) {
    this.sailTo(this.moored(this.atlas.place[id], this.atlas));
  },
};
