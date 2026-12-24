// L'affiche de la soirée : les phares de chacun sous la lune, le vainqueur en grand, et tous les prix. Une image à garder ou à envoyer.
import { COATS, floors, prizes, standing } from './relay.js';
import { STAGE, both, headline, signs, towers } from './relayui.js';
import { load, line } from './postcard.js';
import { makeRng } from './rng.js';
import { dayName } from './share.js';
import { plural, typo } from './text.js';

export const POSTER = { w: 1080, h: 1350 };
const CREAM = '#fff3d9';
const LAMP = '#ffd58a';
const TITLE = 'Limelight, serif';
const TEXT = 'Jost, sans-serif';
const SCALE = 2.72; // les phares, agrandis
const [LEFT, TOP] = [(POSTER.w - STAGE.w * SCALE) / 2, 262]; // où ils commencent
const SEA = TOP + STAGE.ground * SCALE;

function sky(c, seed) {
  const { w, h } = POSTER;
  const rand = makeRng(seed);
  const night = c.createLinearGradient(0, 0, 0, SEA);
  for (const [at, color] of [[0, '#081c28'], [0.55, '#12475a'], [1, '#2f7f84']]) night.addColorStop(at, color);
  c.fillStyle = night;
  c.fillRect(0, 0, w, SEA);
  c.fillStyle = CREAM;
  for (let i = 0; i < 130; i++) {
    c.globalAlpha = rand.range(0.15, 0.8);
    c.beginPath();
    c.arc(rand() * w, rand() * SEA * 0.8, rand.range(0.8, 2.6), 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  const sea = c.createLinearGradient(0, SEA, 0, h);
  sea.addColorStop(0, '#1b5a66');
  sea.addColorStop(0.35, '#0c2f3c');
  sea.addColorStop(1, '#071a24');
  c.fillStyle = sea;
  c.fillRect(0, SEA, w, h - SEA);
}

function waves(c) {
  c.strokeStyle = '#7fb9bf';
  c.lineCap = 'round';
  c.lineWidth = 4;
  for (let row = 0; row < 3; row++) {
    c.globalAlpha = 0.5 - row * 0.15;
    c.beginPath();
    for (let x = -60 + row * 30; x < POSTER.w + 60; x += 90) {
      c.moveTo(x, SEA + 16 + row * 15);
      c.quadraticCurveTo(x + 32, SEA + 4 + row * 15, x + 64, SEA + 16 + row * 15);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}

// `party` : une soirée finie. `day` : AAAA-MM-JJ.
export async function drawPoster(party, day) {
  const { crew, games } = party;
  const all = floors(party);
  const won = standing(party).filter((r) => r.place === 0).map((r) => r.who);
  const art = `data:image/svg+xml,${encodeURIComponent(towers(party, all, { won, bare: LEFT / SCALE }).replace('<svg', `<svg width="${POSTER.w}" height="${(STAGE.h + STAGE.top) * SCALE}"`))}`;
  const [picture] = await Promise.all([load(art), document.fonts?.load(`60px ${TITLE}`), document.fonts?.load(`30px ${TEXT}`), document.fonts?.load(`600 30px ${TEXT}`)]);
  const { w, h } = POSTER;
  const out = document.createElement('canvas');
  [out.width, out.height] = [w, h];
  const c = out.getContext('2d');
  sky(c, games[0].seed);
  if (picture) c.drawImage(picture, 0, TOP - STAGE.top * SCALE);
  waves(c);

  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.shadowColor = '#04141c';
  c.shadowBlur = 18;
  c.fillStyle = CREAM;
  line(c, typo(headline(won.map((i) => crew[i].name))), w / 2, 150, 118, TITLE, w - 120);
  const names = won.length > 1 ? `${both(won.map((i) => crew[i].name))}, ` : '';
  line(c, typo(`${names}${plural(all[won[0]], 'étage', 'étages')}. ${dayName(day)}, ${games.length} jeux.`), w / 2, 212, 38, TEXT, w - 120);
  crew.forEach((p, i) => {
    const { x, name, count } = signs(party, i, all[i]);
    const at = LEFT + x * SCALE;
    c.fillStyle = LAMP;
    line(c, String(all[i]), at, TOP + count * SCALE, 58, TITLE, 200);
    c.fillStyle = CREAM;
    line(c, p.name, at, TOP + name * SCALE, 38, TEXT, crew.length > 4 ? 300 : (STAGE.w * SCALE) / crew.length - 10);
  });

  // Les prix, une ligne chacun, centrés sous la mer.
  const list = prizes(party);
  const foot = h - 58;
  const from = TOP + (STAGE.ground + 25 + (crew.length > 4 ? 17 : 0)) * SCALE + 34;
  const gap = Math.min(54, (foot - 50 - from) / Math.max(1, list.length));
  list.forEach(({ who, text }, i) => {
    const y = from + gap * (i + 0.5) + (foot - 50 - from - gap * list.length) / 2 + 10;
    c.font = `600 34px ${TEXT}`;
    const [a, b] = [crew[who].name, typo(text)];
    const lead = c.measureText(`${a}  `).width;
    c.font = `32px ${TEXT}`;
    const left = (w - lead - c.measureText(b).width) / 2;
    c.textAlign = 'left';
    c.fillStyle = CREAM;
    c.fillText(b, left + lead, y);
    c.font = `600 34px ${TEXT}`;
    c.fillStyle = COATS[crew[who].coat].color;
    c.fillText(a, left, y);
    c.textAlign = 'center';
  });
  c.fillStyle = CREAM;
  c.globalAlpha = 0.75;
  line(c, 'Chacun son quart, au Phare', w / 2, foot + 12, 30, TEXT, w - 120);
  c.globalAlpha = 1;
  return out;
}
