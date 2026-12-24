// Ce qu'on écrit sur une carte postale : une formule toute prête, puis un mot à soi.
export const HELLO = {
  cap: 'Bons baisers du Cap',
  glace: 'Souvenir de la Banquise',
  feu: 'Chaleureux souvenir de l’Archipel',
  ys: 'Un bonjour de la baie d’Ys',
  bout: 'Salutations du Bout du monde',
  ciel: 'Bien le bonjour d’en haut',
  sable: 'Un grain de bonjour des dunes',
  miroir: 'Bons baisers, et leurs reflets',
  meca: 'Un bonjour remonté à la main',
};
// Les fêtes, par leur nom dans feasts.js. La première formule est celle que la carte propose.
export const WISHES_OF = {
  nouvelan: ['Bonne année', 'Meilleurs vœux'],
  rois: ['Longue vie au roi'],
  crepes: ['Bonne Chandeleur'],
  coeurs: ['Je pense à toi', 'Tu es mon phare'],
  poisson: ['Poisson d’avril'],
  paques: ['Joyeuses Pâques'],
  juillet: ['Bon 14 Juillet'],
  ete: ['Bonnes vacances'],
  halloween: ['Bouh'],
  noel: ['Joyeux Noël', 'Bonnes fêtes', 'Bonne année'],
};
const ANY = ['Joyeux anniversaire', 'Merci', 'Félicitations', 'Bon courage', 'Bon voyage', 'Tu me manques', 'Bonne nuit'];
export const WORDS_LONG = 64;

// Les formules d'une carte, dans l'ordre où on les feuillette. `feast` : la fête que l'île porte ce jour-là, s'il y en a une.
export const greetings = (sea, feast) => [...(WISHES_OF[feast] ?? []), HELLO[sea], ...ANY];

// Le mot du joueur, sur une ligne.
export const cleanWords = (text) => text.replace(/\s+/g, ' ').trim().slice(0, WORDS_LONG);
