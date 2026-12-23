// Les rencontres de la Tournée : ce qu'on croise quand on met le cap sur une lueur.
// Deux choix, une conséquence. `r` est la partie en cours ; les trouvailles et les cartes gagnées passent par `prize`.
import { makeRng, mixSeed } from './rng.js';
import { byId } from './upgrades.js';

const lose = (r, n = 1) => (r.lives -= n);
const heal = (r, max, n) => (r.lives = Math.min(max, r.lives + n));
const next = (r, change) => (r.tour.next = { ...r.tour.next, ...change });
const nameOf = (id) => `« ${byId[id].name} »`;

// `make` prépare la rencontre, ou renvoie null si elle n'a pas de sens. `can` : faut-il griser ce choix ?
// `go(r, a, tools)` applique le choix et renvoie ce qu'on raconte ensuite. tools : { max, rand, find(n), cards(n) }.
export const MEETINGS = {
  bouee: {
    title: 'La bouée bavarde',
    text: 'Une bouée à cloche, loin de tout. Ursule fronce les sourcils. « Ce n’est pas une des miennes. Les miennes se taisent. »',
    choices: [
      { icon: 'jeton', label: 'L’écouter jusqu’au bout', gain: () => 'Deux jetons', go: (r) => ((r.tokens += 2), 'Elle raconte sa vie pendant une heure. Au fond de la cloche, quelqu’un avait caché deux jetons.') },
      { icon: 'anchor', label: 'La remonter à bord', gain: () => 'Une trouvaille', cost: () => 'Une lanterne en moins', can: (r) => r.lives > 1, go: (r, a, { find }) => (lose(r), find(3), 'Le treuil a cogné une lanterne. La bouée, elle, sonnait creux : elle servait de coffre.') },
    ],
  },
  des: {
    title: 'Le joueur de dés',
    text: 'Un marin seul dans un canot, une petite table, deux dés. Il ne demande pas d’où tu viens. Il demande combien.',
    choices: [
      {
        icon: 'de', label: 'Jouer', gain: () => 'Une fois sur deux, une trouvaille', cost: () => 'Un jeton', can: (r) => r.tokens > 0,
        go(r, a, { rand, find }) {
          r.tokens -= 1;
          if (rand() < 0.5) return 'Deux et un. « La mer aussi, des fois », dit-il en empochant le jeton.';
          find(3);
          return 'Double six. Il soupire, se lève, et pousse son coffre vers toi du bout du pied.';
        },
      },
      { icon: 'sail', label: 'Passer au large', gain: () => 'Rien à perdre', go: () => 'Il joue tout seul. Il perd.' },
    ],
  },
  radeau: {
    title: 'Le radeau',
    text: 'Six marins et un accordéon sur trois planches. Ils coulent un peu, mais ils jouent juste.',
    choices: [
      { icon: 'lantern', label: 'Les prendre à bord', gain: () => 'Une lanterne rallumée', cost: () => 'Trois navires de plus la nuit prochaine', can: (r, max) => r.lives < max, go: (r, a, { max }) => (heal(r, max, 1), next(r, { ships: 3, note: 'Les cousins : 3 navires de plus' }), 'L’un d’eux était lampiste. Les autres ont prévenu leurs cousins : ils passeront tous demain.') },
      { icon: 'gear', label: 'Acheter l’accordéon', gain: () => 'Une amélioration', cost: () => 'Deux jetons', can: (r) => r.tokens >= 2, go: (r, a, { cards }) => ((r.tokens -= 2), cards(1), 'Gérard, le moteur, s’est mis à tourner en trois temps. Tu y gagnes au change.') },
      { icon: 'remorqueur', label: 'Les remorquer jusqu’au port', gain: () => 'Un jeton', go: (r) => ((r.tokens += 1), 'Quatre heures de valse. Le capitaine du port te paie pour que ça s’arrête.') },
    ],
  },
  livres: {
    title: 'La bibliothèque à la dérive',
    text: 'Des milliers de livres flottent, ouverts, comme des mouettes endormies.',
    make(r, rand) {
      const more = [...new Set(r.owned)].filter((id) => !byId[id].wonder && r.owned.filter((o) => o === id).length < byId[id].max);
      return more.length ? { id: rand.pick(more) } : null;
    },
    choices: [
      { icon: 'gear', label: 'Relire un chapitre connu', gain: (a) => `Un niveau de plus pour ${nameOf(a.id)}`, go: (r, a) => (r.owned.push(a.id), a.id === 'huile' && (r.flash += 1), `Tu avais sauté la meilleure page sur ${nameOf(a.id)}. Elle était collée à la confiture.`) },
      { icon: 'cadeau', label: 'En repêcher un au hasard', gain: () => 'Une amélioration au choix', cost: () => 'Une lanterne en moins', can: (r) => r.lives > 1, go: (r, a, { cards }) => (lose(r), cards(1), 'Une lanterne est tombée à l’eau pendant que tu te penchais. Mais quel livre !') },
    ],
  },
  baleineau: {
    title: 'Le baleineau',
    text: 'Il s’est pris dans un vieux filet. Il ne crie pas. Il te regarde, et c’est pire.',
    choices: [
      { icon: 'baleine', label: 'Couper le filet', gain: () => 'Moitié moins de monstres la nuit prochaine', go: (r) => (next(r, { foes: 0.5, note: 'Baleineau : monstres divisés par 2' }), 'Il file sans dire merci. Une heure plus tard, quelque chose d’immense passe sous la coque, tout doucement.') },
      { icon: 'net', label: 'Garder le filet', gain: () => 'Une amélioration', cost: () => 'Moitié plus de monstres la nuit prochaine', go: (r, a, { cards }) => (next(r, { foes: 1.5, note: 'Baleineau fâché : monstres × 1,5' }), cards(1), 'Du beau filet, solide. Le petit s’est libéré tout seul, et il est allé chercher du monde.') },
    ],
  },
  midi: {
    title: 'L’îlot de midi',
    text: 'Ici, il est midi. Partout autour, il fait nuit. Un parasol est planté dans le sable.',
    choices: [
      { icon: 'lantern', label: 'Faire la sieste', gain: () => 'Toutes tes lanternes rallumées', cost: (a, r) => (r.tokens > 1 ? `Tes ${r.tokens} jetons` : 'Ton jeton'), can: (r, max) => r.lives < max && r.tokens > 0, go: (r, a, { max }) => ((r.tokens = 0), heal(r, max, 9), 'Tu dors huit heures en dix minutes. Quelqu’un a vidé tes poches, et laissé un mot : « Bonne nuit ».') },
      { icon: 'jeton', label: 'Emporter le parasol', gain: () => 'Un jeton', go: (r) => ((r.tokens += 1), 'Ursule l’échange au premier bateau venu. Derrière vous, l’îlot s’éteint.') },
    ],
  },
  double: {
    title: 'L’autre Bernique',
    text: 'Un bateau tout pareil arrive en face. À la barre, une autre Ursule. Elles se regardent longtemps.',
    make: (r, rand) => (r.tour.finds.length ? { id: rand.pick(r.tour.finds) } : null),
    choices: [
      {
        icon: 'cadeau', label: 'Faire un échange', gain: () => 'Une autre trouvaille, au choix', cost: (a, r, nameFind) => `Tu donnes : ${nameFind(a.id)}`,
        go(r, a, { find, max }) {
          r.tour.finds.splice(r.tour.finds.indexOf(a.id), 1);
          if (a.id === 'poupe') r.lives = Math.max(1, Math.min(r.lives, max - 1));
          find(3, a.id);
          return 'Les deux Ursule se serrent la main. « Elle triche au rami, celle-là », dit la tienne en repartant.';
        },
      },
      { icon: 'horn', label: 'Saluer d’un coup de corne', gain: () => 'Ton pouvoir se recharge', can: (r) => r.flash < 1, go: (r) => ((r.flash = Math.max(1, r.flash)), 'Elle répond avec une seconde d’avance. Ursule ne dit rien jusqu’au soir.') },
      { icon: 'sail', label: 'Regarder ailleurs', gain: () => 'Rien, sinon un frisson', go: () => 'Quand tu te retournes, il n’y a plus que ton propre sillage.' },
    ],
  },
  flamme: {
    title: 'La flamme bleue',
    text: 'Elle danse sur l’eau, sans mèche ni huile. « Donne-moi une lanterne, je t’en rendrai deux. Pas des lanternes. Autre chose. »',
    choices: [
      { icon: 'flame', label: 'Lui donner une lanterne', gain: () => 'Deux améliorations', cost: () => 'Une lanterne en moins', can: (r) => r.lives > 1, go: (r, a, { cards }) => (lose(r), cards(2), 'Elle avale la lanterne comme un bonbon. Elle a tenu parole. Tu comptes tes doigts quand même.') },
      { icon: 'vent', label: 'Souffler dessus', gain: () => 'Un jeton', go: (r) => ((r.tokens += 1), 'Elle s’éteint en rigolant. À sa place flotte un jeton encore tiède.') },
    ],
  },
};
export const MEETING_IDS = Object.keys(MEETINGS);

// Ce qu'on croise ici : jamais deux fois la même rencontre dans une Tournée, tant qu'il en reste.
export function meet(r) {
  const rand = makeRng(mixSeed(r.seed ^ 0x3e7, r.tour.path.length));
  const seen = r.tour.seen ?? [];
  const order = rand.shuffle(MEETING_IDS.slice()).sort((a, b) => seen.includes(a) - seen.includes(b));
  for (const id of order) {
    const { make } = MEETINGS[id];
    const args = make ? make(r, rand) : {};
    if (!args) continue;
    r.tour.seen = [...seen, id];
    return { id, args };
  }
  return null;
}

// Répond : applique le choix `i` et garde ce qu'il faut raconter. Renvoie faux s'il n'est pas permis.
export function decide(r, i, max, tools) {
  const { meeting } = r.tour;
  const choice = MEETINGS[meeting?.id]?.choices[i];
  if (!choice || meeting.after || (choice.can && !choice.can(r, max))) return false;
  const rand = makeRng(mixSeed(r.seed ^ 0xd1ce, r.tour.path.length * 7 + i));
  meeting.after = choice.go(r, meeting.args, { max, rand, ...tools });
  return true;
}
