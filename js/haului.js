// Les écrans du long cours : le départ, le port où l'on équipe la Bernique, et la fin du voyage.
// Ces méthodes sont ajoutées à la classe UI (voir ui.js).
import { ICONS } from './icons.js';
import { CROSSINGS } from './helm.js';
import { ROUND, canMend, hullOf, kitOf, partOf } from './haul.js';
import { lower, minutes, plural } from './text.js';

const URSULE = {
  depart: 'Du café, des bouées, et la mer jusqu’au bout. On rentrera quand Gérard aura soif.',
  port: [
    'Bon port. La soupe est chaude, et le quai ne bouge pas. C’est agaçant.',
    'Le mécanicien d’ici a regardé Gérard. Il a sifflé entre ses dents. C’est mauvais signe, ou c’est un air.',
    'On m’a offert une boîte de clous. Les gens sont gentils quand on arrive avec un trou.',
    'Ici, ils mettent du beurre dans tout. Je propose qu’on reste jusqu’à demain matin.',
    'J’ai écrit une carte postale à Rosalie. J’ai mis : « Ça tangue. Bises. »',
    'Un gamin m’a demandé si on allait loin. J’ai dit : jusqu’au prochain port. Il a trouvé ça raisonnable.',
    'Les dauphins demandent s’il reste des sardines. J’ai dit non. Il en reste.',
    'Le chenal se resserre, ou c’est nous qui grossissons.',
  ],
  tour: 'Neuf ports. On a fait le tour, et la mer recommence là où on l’avait laissée. On continue ?',
  fond: 'Ce n’est rien. On la remonte, on la vide, on la repeint. Elle a l’habitude.',
};
const icon = (id) => ICONS[partOf[id].icon ?? id];
const ports = (n) => plural(n, 'port', 'ports');

export const HAUL_SCREENS = {
  // L'entrée, en tête des traversées. `ready` : on est déjà rentré une fois au port.
  haulCard({ best, lit, run }, ready, pair = false) {
    const text = !ready ? (pair ? 'Rentrez une fois au port, et vous pourrez partir pour de bon.' : 'Rentre une fois au port, et tu pourras partir pour de bon.')
      : `Une mer après l’autre, avec la même coque${pair ? ', et chacun son poste' : ''}. À chaque port, une pièce à monter sur la Bernique.${best ? ` ${pair ? 'Votre' : 'Ton'} record : ${ports(best)}, ${plural(lit, 'bouée', 'bouées')}.` : ''}`;
    const go = run ? `<button class="gros" data-do="long-cours" data-arg="suite">${run.offer ? `Retour au port ${run.leg}` : `Reprendre à l’étape ${run.leg + 1}`}</button><button class="fin" data-do="long-cours">Repartir du Cap</button>` : '<button class="gros" data-do="long-cours">Larguer les amarres</button>';
    return `<section class="veillee${ready ? '' : ' ferme'}">${ICONS.anchor}<div><h3>Au long cours</h3><p>${text}</p></div>${ready ? `<div class="deux">${go}</div>` : ''}</section>`;
  },

  // La coque et la boîte à clous, en petit.
  haulState(haul) {
    const [full, kit] = [hullOf(haul), kitOf(haul)];
    return `<div class="coque"><span role="img" aria-label="Coque : ${haul.hull} sur ${full}">${Array.from({ length: full }, (_, i) => `<i class="${i < haul.hull ? '' : 'vide'}">${ICONS.lantern}</i>`).join('')}</span><span>${ICONS.clous}${haul.nails >= kit.nails ? 'boîte pleine' : `${haul.nails} clous sur ${kit.nails}`}</span></div>`;
  },
  haulParts({ parts }) {
    const list = [...new Set(parts)].map((id) => [id, parts.filter((p) => p === id).length]);
    return list.length ? `<div class="possede">${list.map(([id, n]) => `<span>${icon(id)}${partOf[id].name}${n > 1 ? ` × ${n}` : ''}</span>`).join('')}</div>` : '';
  },

  // Au port. `leg` : ce que l'étape a donné, ou rien quand on y revient plus tard.
  haulPort({ haul, leg, record, guest, feats }) {
    const { leg: n, offer, pair } = haul;
    const round = n % ROUND === 0;
    const cards = offer.map((id) => `<button data-do="monter" data-arg="${id}">${icon(id)}<b>${partOf[id].name}</b><span>${partOf[id].text}</span></button>`);
    if (canMend(haul)) cards.push(`<button data-do="monter" data-arg="radoub">${ICONS.radoub}<b>Radoub</b><span>Répare un cran de coque.</span></button>`);
    this.show('panneau jour', `<section class="carte"><header><h2>${round ? 'Le tour du monde' : `Port ${n}`}</h2><p>${leg ? `${CROSSINGS[leg.sea].name} : ${plural(leg.lit, 'bouée', 'bouées')} sur ${leg.all}${leg.hits ? `, ${plural(leg.hits, 'choc', 'chocs').replace(' ', '\u00a0')}` : ', sans un choc'}.` : `La Bernique ${pair ? 'vous attend' : 't’attend'} le long du quai.`}${guest ? ` ${pair ? 'Votre' : 'Ton'} passager saute sur le quai et court acheter des chaussettes sèches.` : ''}${record ? ` <b>${pair ? 'Vous n’étiez jamais allés' : 'Tu n’étais jamais allé'} aussi loin.</b>` : ''}</p></header>
      ${this.haulState(haul)}
      ${this.voice('ursule', round ? URSULE.tour : URSULE.port[(n + haul.seed) % URSULE.port.length])}
      ${this.feats(feats)}
      <header><p>Prochaine étape : ${lower(CROSSINGS[haul.sea].name)}. ${cards.length ? `${pair ? 'Vous avez' : 'Tu as'} le temps de faire une chose.` : 'Il n’y a plus rien à ajouter à la Bernique.'}</p></header>
      ${cards.length ? `<div class="choix">${cards.join('')}</div>` : '<div class="pile"><button class="gros" data-do="monter" data-arg="rien">Larguer les amarres</button></div>'}
      ${this.haulParts(haul)}
      <div class="pile bas"><button class="fin" data-do="traversees">Rester à quai pour ce soir</button></div></section>`);
  },

  haulEnd({ haul, record, best, near, feats }) {
    const { leg: n } = haul;
    this.show(n ? 'panneau jour' : 'panneau', `<section class="carte etroite epreuve"><header><h2>${n ? 'Fin du voyage' : 'Échouée'}</h2><p>${CROSSINGS[haul.sea].name}, à ${Math.round(near)} m du port ${n + 1}.</p></header>
      <div class="chiffres"><div><b>${n}</b><span>${n > 1 ? 'ports' : 'port'}</span></div><div><b>${haul.lit}</b><span>${haul.lit > 1 ? 'bouées' : 'bouée'}</span></div><div><b>${minutes(haul.time)}</b><span>en mer</span></div></div>
      ${this.voice('ursule', URSULE.fond)}
      ${record ? `<header><p>C’est ${haul.pair ? 'votre' : 'ton'} plus long voyage.</p></header>` : best.best ? `<header><p>${haul.pair ? 'Votre' : 'Ton'} record : ${ports(best.best)}, ${plural(best.lit, 'bouée', 'bouées')}.</p></header>` : ''}
      ${this.feats(feats)}${this.haulParts(haul)}
      <div class="pile"><button class="gros" data-do="long-cours">Repartir du Cap</button><button class="fin" data-do="traversees">Toutes les traversées</button></div></section>`);
  },
};
