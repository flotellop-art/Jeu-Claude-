// La carte postale : une photo de l'île, un bord crème, un timbre et le cachet du jour. Ce qu'on y écrit est dans greetings.js.
import { KEEPERS } from './keepers.js';
import { dayName } from './share.js';
import { FEASTS } from './feasts.js';

const CARD = { w: 1080, h: 1350, edge: 44, foot: 210 };
export const PHOTO = [CARD.w - CARD.edge * 2, CARD.h - CARD.edge - CARD.foot];
const PAPER = '#f8ebcb';
const INK = '#3a2a1c';
const RED = '#8d3b2c';

export const load = (src) => new Promise((ok) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => ok(null);
  img.src = src;
});

// Écrit sur une ligne, en réduisant la lettre jusqu'à ce que la ligne tienne.
export function line(c, text, x, y, size, face, room) {
  for (let s = size; ; s -= 2) {
    c.font = `${s}px ${face}`;
    if (c.measureText(text).width <= room || s < 20) break;
  }
  c.fillText(text, x, y);
}

// Le timbre des jours de fête : l'image de la fête, en grand.
const feastStamp = ({ bg, icon }) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="328" height="400" viewBox="0 -4 36 44"><rect y="-4" width="36" height="44" fill="${bg}"/>${icon}</svg>`)}`;

function stampOn(c, x, y, w, h, picture) {
  const own = document.createElement('canvas');
  [own.width, own.height] = [w, h];
  const s = own.getContext('2d');
  s.fillStyle = PAPER;
  s.fillRect(0, 0, w, h);
  s.fillStyle = '#17414e';
  s.fillRect(18, 18, w - 36, h - 36);
  if (picture) s.drawImage(picture, picture.width * 0.09, 0, picture.width * 0.82, picture.height, 18, 18, w - 36, h - 36);
  // Le bord dentelé : une ronde de petites entailles.
  s.globalCompositeOperation = 'destination-out';
  const bite = 7;
  const [across, down] = [w, h].map((len) => Math.round(len / (bite * 2.8)));
  s.beginPath();
  const hole = (px, py) => {
    s.moveTo(px + bite, py);
    s.arc(px, py, bite, 0, Math.PI * 2);
  };
  for (let i = 0; i <= across; i++) for (const py of [0, h]) hole((w * i) / across, py);
  for (let i = 1; i < down; i++) for (const px of [0, w]) hole(px, (h * i) / down);
  s.fill();
  c.save();
  c.translate(x, y);
  c.rotate(0.05);
  c.shadowColor = '#0007';
  c.shadowBlur = 14;
  c.shadowOffsetY = 5;
  c.drawImage(own, 0, 0);
  c.restore();
}

function postmark(c, x, y, r, text) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.22);
  c.globalAlpha = 0.82;
  c.strokeStyle = c.fillStyle = PAPER;
  c.lineWidth = 4;
  for (const k of [r, r * 0.62]) {
    c.beginPath();
    c.arc(0, 0, k, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    for (let k = 0; k <= 24; k++) c.lineTo(-r - 12 - k * 8, (i - 2) * 20 + Math.sin(k * 0.75) * 6);
    c.stroke();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `600 ${r * 0.25}px Jost, sans-serif`;
  const around = `LE PHARE · ${text.toUpperCase()} · `;
  for (let i = 0; i < around.length; i++) {
    c.save();
    c.rotate((i / around.length) * Math.PI * 2);
    c.fillText(around[i], 0, -r * 0.81);
    c.restore();
  }
  c.font = `${r * 0.62}px Limelight, serif`;
  c.fillText('✶', 0, r * 0.04);
  c.restore();
}

// `photo` : un canvas aux dimensions de PHOTO. `day` : AAAA-MM-JJ. `hello` : la formule ; `words` : le mot du joueur, à la place
// du compte des navires.
export async function drawCard(photo, { saved, keeper, day, feast, hello, words }) {
  const party = FEASTS.find((f) => f.id === feast);
  const [stamp] = await Promise.all([load(party ? feastStamp(party) : 'icons/phare-192.png'), document.fonts?.load('60px Limelight'), document.fonts?.load('600 30px Jost')]);
  const { w, h, edge, foot } = CARD;
  const out = document.createElement('canvas');
  [out.width, out.height] = [w, h];
  const c = out.getContext('2d');
  c.fillStyle = PAPER;
  c.fillRect(0, 0, w, h);
  c.drawImage(photo, edge, edge);
  stampOn(c, w - edge - 208, edge + 34, 172, 204, stamp);
  postmark(c, w - edge - 232, edge + 218, 74, dayName(day));
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = RED;
  line(c, hello, w / 2, h - foot + 96, 68, 'Limelight, serif', w - edge * 2);
  c.fillStyle = INK;
  const n = saved.toLocaleString('fr-FR');
  line(c, words || `${saved > 1 ? `${n} navires rentrés` : 'La mer est belle'}. ${KEEPERS[keeper].name}, ${KEEPERS[keeper].role}`, w / 2, h - foot + 154, 36, 'Jost, sans-serif', w - edge * 2);
  return out;
}

// De quoi garder une image sur l'appareil. Renvoie la fonction, ou null s'il n'y a pas moyen.
export const keeperOf = async (canvas, filename = 'le-phare.jpg') => saverOf(await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92)), filename);

// Le même service pour tout fichier, par le moyen que la page autorise.
export async function saverOf(blob, filename) {
  if (globalThis.claude?.use) {
    const downloads = await Promise.race([claude.use('downloads'), new Promise((ok) => setTimeout(ok, 4000, null))]);
    return downloads && (() => downloads.save({ filename, data: blob }));
  }
  if (self !== top) return null;
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return () => navigator.share({ files: [file] });
  return () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
}
