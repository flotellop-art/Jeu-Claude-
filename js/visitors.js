// Les visiteurs de l'aube : ils proposent un marché, à prendre ou à laisser.
// `r` est la partie en cours. Un marché qui change la nuit suivante est gardé dans `r.pact`.
import { makeRng, mixSeed } from './rng.js';
import { available, byId, modsFrom, partnerOf } from './upgrades.js';
import { isBossNight, weatherFor } from './nights.js';
import { isGreat } from './specials.js';
import { WEATHER } from './seas.js';
import { KEEPERS } from './keepers.js';

export const VISITORS = {
  basile: { name: 'Basile', role: 'le colporteur' },
  goemone: { name: 'Goémone', role: 'la cueilleuse d’algues' },
  perle: { name: 'Madame Perle', role: 'l’armatrice' },
  octave: { name: 'Octave', role: 'l’inspecteur des phares' },
  zoe: { name: 'Zoé', role: 'six ans et demi' },
  anatole: { name: 'Anatole', role: 'l’horloger du port' },
  colombe: { name: 'Colombe', role: 'la factrice du large' },
  sidonie: { name: 'Sidonie', role: 'la scaphandrière' },
  chat: { name: 'Un chat', role: 'qui n’a pas dit son nom' },
  mathurin: { name: 'Mathurin', role: 'le capitaine qui compte' },
  noel: { name: 'Un vieux monsieur', role: 'en rouge, plein de neige' },
};
export const USUAL = ['basile', 'goemone', 'perle', 'octave', 'zoe', 'anatole', 'colombe', 'sidonie', 'chat'];

const name = (id) => byId[id].name;
const icon = (id) => byId[id].icon;
const heal = (r, ctx, n) => (r.lives = Math.min(ctx.maxLives, r.lives + n));
const give = (r, id) => {
  r.owned.push(id);
  if (id === 'huile') r.flash += 1;
};
const drop = (r, id) => r.owned.splice(r.owned.lastIndexOf(id), 1);
// Une amélioration à offrir : de préférence la moitié d'une paire déjà commencée.
function gift(r, rand, not = []) {
  const pool = available(r.owned, r.night, r.sea, r.duo).filter((u) => !not.includes(u.id));
  const pairs = pool.filter((u) => !r.owned.includes(u.id) && r.owned.includes(partnerOf(u.id).id));
  return (pairs.length && rand() < 0.6 ? rand.pick(pairs) : pool.length ? rand.pick(pool) : null)?.id;
}
// Ce qu'on peut perdre : jamais une merveille, ni ce qui l'a ouverte.
const spare = (r) => r.owned.filter((id) => !byId[id].wonder && !r.owned.some((w) => byId[w].needs?.includes(id)));

// `make` prépare le marché, ou renvoie null s'il n'a pas de sens. `gain` et `cost` : ce que montrent les cartes.
// `night` : réglages de la nuit suivante. Ces marchés-là n'arrivent jamais la veille d'un maître.
export const DEALS = {
  troc: {
    who: 'basile', yes: 'Échanger', no: 'Garder le mien',
    say: 'J’ai ça au fond du sac depuis Lisbonne. Je te l’échange, et on n’en parle plus.',
    make(r, rand) {
      const mine = spare(r);
      const take = mine.length && rand.pick(mine);
      const get = take && gift(r, rand, [take]);
      return get ? { take, get } : null;
    },
    gain: (a) => [icon(a.get), name(a.get), byId[a.get].text],
    cost: (a) => [icon(a.take), `Tu donnes : ${name(a.take)}`],
    accept(r, a) {
      drop(r, a.take);
      give(r, a.get);
    },
  },
  lanterne: {
    who: 'basile', yes: 'Donner la lanterne', no: 'Pas de lanterne',
    say: 'Une lanterne en cuivre ! J’en cherche une. Sers-toi dans le sac, on est quittes.',
    make: (r, rand) => (r.lives >= 3 ? { get: gift(r, rand) } : null),
    gain: (a) => [icon(a.get), name(a.get), byId[a.get].text],
    cost: () => ['lantern', 'Une lanterne en moins'],
    accept(r, a) {
      r.lives -= 1;
      give(r, a.get);
    },
  },
  tisane: {
    who: 'goemone', heals: true, yes: 'Boire la tisane', no: 'Non merci',
    say: 'Bois. C’est amer et ça réchauffe. L’odeur plaît aussi à ce qui nage dessous.',
    make: (r, rand, ctx) => (r.lives <= ctx.maxLives - 2 ? {} : null),
    gain: () => ['lantern', 'Deux lanternes rallumées'],
    cost: () => ['ombre', 'Moitié plus de monstres la nuit prochaine'],
    accept: (r, a, ctx) => heal(r, ctx, 2),
    night: { foes: 1.5 },
  },
  algues: {
    who: 'goemone', yes: 'Laisser pousser', no: 'Arracher les algues',
    say: 'J’ai semé des algues qui brillent sur les récifs. Elles poussent bien. Un peu trop bien.',
    make: (r) => (r.owned.includes('carte') ? null : {}),
    gain: () => ['eye', 'Tous les récifs visibles la nuit prochaine'],
    cost: () => ['map', 'Trois récifs de plus'],
    night: { reefs: 3, mods: (m) => (m.memory = Infinity) },
  },
  flotte: {
    who: 'perle', yes: 'Accueillir la flotte', no: 'Une autre fois',
    say: 'Ma flotte rentre ce soir. Vous m’en gardez une place, et je paie double.',
    make: () => ({}),
    gain: () => ['coin', 'Points doublés la nuit prochaine'],
    cost: () => ['navire', 'Cinq navires de plus'],
    night: { ships: 5, mods: (m) => (m.score *= 2) },
  },
  cuivre: {
    who: 'perle', heals: true, yes: 'Payer', no: 'Trop cher',
    say: 'Tout s’achète, mon petit. Même la lumière. Surtout la lumière.',
    make(r, rand, ctx) {
      const price = Math.max(1000, Math.round((r.score * 0.2) / 100) * 100);
      return r.lives < ctx.maxLives && r.score >= price ? { price } : null;
    },
    gain: () => ['lantern', 'Une lanterne rallumée'],
    cost: (a) => ['coin', `${a.price.toLocaleString('fr-FR')} points`],
    accept(r, a, ctx) {
      r.score -= a.price;
      heal(r, ctx, 1);
    },
  },
  pari: {
    who: 'octave', yes: 'Tenir le pari', no: 'Pas ce soir',
    say: 'Une nuit entière sans un naufrage. Le ministère prétend que c’est possible. Moi, je doute.',
    make: (r) => (spare(r).length ? {} : null),
    gain: () => ['medaille', 'Aucun naufrage : deux améliorations à l’aube'],
    cost: () => ['navire', 'Sinon, il en reprend une'],
    night: { note: 'Le pari d’Octave : aucun naufrage.' },
    after(r, night) {
      if (!night.lost) return { won: true, extra: 1, text: 'Registre impeccable. Choisis-en deux, je regarde ailleurs.' };
      const lost = makeRng(mixSeed(r.seed, 760 + r.night)).pick(spare(r));
      if (!lost) return { text: 'Un naufrage, et rien à reprendre. Le ministère sera déçu.' };
      drop(r, lost);
      return { text: `Un naufrage. Je reprends « ${name(lost)} ». Signe ici, et là.` };
    },
  },
  scelles: {
    who: 'octave', yes: 'Accepter les scellés', no: 'Garder mon pouvoir',
    say: 'Ce pouvoir n’est écrit nulle part. Je le mets sous scellés une nuit, et je dédommage.',
    make: (r, rand) => ({ get: gift(r, rand) }),
    gain: (a) => [icon(a.get), name(a.get), byId[a.get].text],
    cost: () => ['flash', 'Pas de pouvoir la nuit prochaine'],
    accept: (r, a) => give(r, a.get),
    night: { note: 'Ton pouvoir est sous scellés.', mods: (m) => (m.flashMax = 0) },
    after(r) {
      r.flash = 1;
      return { text: 'Je lève les scellés. J’ai essayé ton pouvoir, pour vérifier. Impressionnant.' };
    },
  },
  allumette: {
    who: 'zoe', heals: true, yes: 'La laisser allumer', no: 'Quand tu seras grande',
    say: 'Dis, je peux allumer la lampe ce soir ? Je ferai attention. J’ai un porte-bonheur, tiens.',
    make: (r, rand, ctx) => (r.lives < ctx.maxLives ? {} : null),
    gain: () => ['lantern', 'Une lanterne rallumée'],
    cost: () => ['lens', 'Ton rond de lumière est plus petit la nuit prochaine'],
    accept: (r, a, ctx) => heal(r, ctx, 1),
    night: { mods: (m) => (m.spot *= 0.82) },
    after: (r, night) => ({ text: night.lost ? 'C’est pas grave. Moi aussi, je tombe des fois.' : 'Tu as vu ? Ils sont tous rentrés ! C’est grâce à mon allumette.' }),
  },
  coquillage: {
    who: 'zoe', yes: 'Échanger les coquillages', no: 'Garder le silence',
    say: 'Si tu souffles dedans, les bateaux se dépêchent. Mais alors ils font n’importe quoi.',
    make: () => ({}),
    gain: () => ['sail', 'Les navires éclairés vont deux fois plus vite la nuit prochaine'],
    cost: () => ['navire', 'Dans le noir aussi, ils filent plus vite'],
    night: { mods: (m) => ([m.litSpeed, m.darkSpeed] = [m.litSpeed * 2, m.darkSpeed * 1.25]) },
  },
  barometre: {
    who: 'anatole', yes: 'Calmer la mer', no: 'Garder ce temps-là',
    say: 'Mon baromètre tremble. Je connais un nuage qui me doit un service.',
    make(r) {
      const w = weatherFor(r.seed, r.night + 1, r.sea);
      if (r.tour) return null; // la météo de la Tournée est écrite sur la carte
      return w === 'calme' || isGreat(r.night + 1) ? null : { w };
    },
    gain: (a) => ['tourbillon', `Mer calme la nuit prochaine, au lieu de « ${WEATHER[a.w].name.toLowerCase()} »`],
    cost: () => ['navire', 'Quatre navires de plus en profitent'],
    night: { calm: true, ships: 4 },
  },
  horloge: {
    who: 'anatole', yes: 'Avancer l’horloge', no: 'Laisser l’heure',
    say: 'J’avance l’horloge du port d’une heure, et l’aube arrive plus tôt. Personne ne compte, la nuit.',
    make: (r) => (r.night >= 3 ? {} : null),
    gain: () => ['hourglass', 'Quatre navires de moins la nuit prochaine'],
    cost: () => ['coin', 'Points divisés par deux'],
    night: { ships: -4, mods: (m) => (m.score /= 2) },
  },
  courrier: {
    who: 'colombe', yes: 'Attendre le courrier', no: 'Pas cette nuit',
    say: 'Le bateau-poste passe cette nuit. Trois sacs de lettres, dont une demande en mariage. Ne me le mouille pas.',
    make: (r) => (r.lives >= 3 && !isGreat(r.night + 1) ? {} : null),
    gain: () => ['lettre', 'Le courrier arrive au port : deux améliorations à l’aube'],
    cost: () => ['navire', 'Il est lourd et lent. S’il coule, il emporte deux lanternes'],
    night: { errand: 'courrier', note: 'Le bateau-poste passe cette nuit. Il porte une lettre au mât.' },
    after: (r, { errand }) => (errand?.done ? { extra: 1, text: 'Elle a dit oui ! La demande en mariage. Choisis-en deux, c’est ma tournée.' } : { text: 'J’ai mis les lettres à sécher sur le poêle. On lit encore « mon amour » et « facture ».' }),
  },
  pigeons: {
    who: 'colombe', yes: 'Merci, les pigeons', no: 'Rappeler les pigeons',
    say: 'J’ai lâché mes pigeons au large. Ce soir, chaque capitaine aura ton adresse. Certains amènent des amis.',
    make: () => ({}),
    gain: () => ['pigeon', 'Chaque navire fait seul le début de la route'],
    cost: () => ['navire', 'Cinq navires de plus'],
    night: { ships: 5, homing: true },
  },
  plongee: {
    who: 'sidonie', yes: 'Éclairer sa plongée', no: 'Laisser le coffre',
    say: 'Il y a un coffre au large de ton phare, par vingt brasses. Tu m’éclaires, je remonte, on partage. Je garde la serrure.',
    make: (r) => (r.sea === 'ciel' || isGreat(r.night + 1) ? null : {}),
    gain: () => ['coffre', 'Le coffre remonte : deux améliorations à l’aube'],
    cost: () => ['lens', 'Quinze secondes de lumière sur sa bouée, en une ou plusieurs fois'],
    night: { errand: 'plongee', note: 'Sidonie plonge sous la bouée jaune. Éclaire-la.' },
    after: (r, { errand }) => (errand?.done ? { extra: 1, text: 'Dedans, il y avait un coffre plus petit. Et dedans, ça. Choisis-en deux.' } : { text: 'Je voyais mes mains, pas plus loin. Le coffre y est encore. Il n’est pas pressé, lui.' }),
  },
  petard: {
    who: 'sidonie', yes: 'Allumer la mèche', no: 'Garder les cailloux',
    say: 'Quatre récifs, quatre pétards. Bouche-toi les oreilles. En bas, ils ne pourront pas.',
    make: (r) => (r.sea === 'ys' ? null : {}),
    gain: () => ['petard', 'Quatre récifs de moins la nuit prochaine'],
    cost: () => ['kraken', 'Le bruit réveille trois grosses bêtes'],
    night: { reefs: -4, wake: 3 },
  },
  ronron: {
    who: 'chat', yes: 'Lui ouvrir la porte', no: 'Refermer la porte',
    say: 'Miaou. (Il regarde la lampe, puis les papillons, puis toi. C’est lui qui t’engage.)',
    make: () => ({}),
    gain: () => ['patte', 'Toutes les vingt secondes, il attrape un monstre'],
    cost: () => ['flash', 'Il dort sur le levier : ton pouvoir ne se recharge pas'],
    night: { errand: 'chat', mods: (m) => (m.recharge = 0) },
    after: () => ({ text: 'Miaou. (Il a laissé quelque chose sur ton oreiller. Ça bouge encore un peu.)' }),
  },
  poisson: {
    who: 'chat', yes: 'Accepter le poisson', no: 'Lui rendre le poisson',
    say: 'Miaou. (Il pose un poisson sur ton registre. Quelque chose brille dans le ventre.)',
    make: (r, rand) => ({ get: gift(r, rand) }),
    gain: (a) => [icon(a.get), name(a.get), byId[a.get].text],
    cost: () => ['navire', 'L’odeur a fait le tour du port : les navires se pressent la nuit prochaine'],
    accept: (r, a) => give(r, a.get),
    night: { mods: (m) => (m.pace *= 1.2) },
  },
  // Il a lu, il a cherché, il passe. Seulement quand toutes ses lettres sont repêchées.
  vagues: {
    who: 'mathurin', yes: 'Merci, capitaine', rare: (ctx) => ctx.mathurin,
    say: 'Deux mille trois cent douze vagues depuis le port. Je voulais voir la lampe de près.',
    make: () => ({}),
    gain: () => ['lantern', 'Une lanterne rallumée, et ton pouvoir est prêt'],
    accept(r, a, ctx) {
      heal(r, ctx, 1);
      r.flash = Math.max(r.flash, modsFrom(r.owned, KEEPERS[r.keeper]).flashMax);
    },
  },
  paquets: {
    who: 'noel', yes: 'Le paquet rouge', no: 'Le paquet vert', both: true, rare: (ctx) => ctx.noel,
    say: 'J’ai perdu six rennes et deux heures. Prends un paquet pour ta peine. Un seul.',
    make: (r, rand) => {
      const red = gift(r, rand);
      return red ? { gifts: [red, gift(r, rand, [red]) ?? red] } : null;
    },
    gain: () => ['cadeau', 'Une amélioration surprise'],
    accept: (r, a, ctx, i) => give(r, a.gifts[i]),
  },
};

// Qui frappe à la porte ce matin ? Le hasard vient de la partie : le même défi reçoit les mêmes visites.
// `sure` : quelqu'un vient à coup sûr, comme quand la Tournée croise une voile.
export function visitFor(r, ctx, sure = false) {
  if (r.night < 2) return null;
  const rand = makeRng(mixSeed(r.seed ^ 0x7e57, 700 + r.night));
  const luck = rand();
  const met = r.met ?? [];
  const eve = isBossNight(r.night + 1);
  const draw = (ids) => {
    // Quand les lanternes manquent, ceux qui en rallument passent devant.
    const kind = (id) => (r.lives <= ctx.maxLives - 2 && DEALS[id].heals ? 0 : 1);
    for (const id of rand.shuffle(ids).sort((a, b) => kind(a) - kind(b))) {
      if (met.slice(-6).includes(id) || (eve && DEALS[id].night)) continue;
      const args = DEALS[id].make(r, rand, ctx);
      if (args && !('get' in args && !args.get)) return { deal: id, ...args };
    }
    return null;
  };
  const ids = Object.keys(DEALS);
  const guest = rand() < 0.5 && draw(ids.filter((id) => DEALS[id].rare?.(ctx) && !met.includes(id)));
  if (guest) return guest;
  return sure || luck < 0.55 ? draw(ids.filter((id) => !DEALS[id].rare)) : null;
}

// Répond au visiteur : i vaut 0 pour oui, 1 pour non (ou pour le second paquet).
export function answer(r, visit, i, ctx) {
  const deal = DEALS[visit.deal];
  r.met = [...(r.met ?? []), visit.deal];
  if (i > 0 && !deal.both) return false;
  deal.accept?.(r, visit, ctx, i);
  r.pact = deal.night ? { ...visit } : null;
  return true;
}

// Ce que le marché change à la nuit : `mods` pour les réglages, le reste pour son contenu.
export const twistOf = (r) => DEALS[r.pact?.deal]?.night ?? null;

// Au matin, le visiteur repasse parfois. Le marché est clos.
export function settle(r, night) {
  const deal = DEALS[r.pact?.deal];
  r.pact = null;
  const out = night.over === 'aube' && deal?.after?.(r, night);
  return out ? { who: deal.who, ...out } : null;
}
