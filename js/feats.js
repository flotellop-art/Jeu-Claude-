// Le carnet de bord : exploits et totaux, gardés d'une partie à l'autre.
export const FEATS = [
  { id: 'port', icon: 'navire', name: 'Premier retour', text: 'Mène un navire au port.' },
  { id: 'canot', icon: 'ring', name: 'Tous à bord', text: 'Ramène des naufragés et rallume une lanterne.' },
  { id: 'parfaite', icon: 'lens', name: 'Nuit parfaite', text: 'Termine une nuit sans perdre de lanterne.' },
  { id: 'serie15', icon: 'sail', name: 'Belle série', text: 'Fais rentrer 15 navires de suite.' },
  { id: 'serie40', icon: 'coin', name: 'Port complet', text: 'Fais rentrer 40 navires de suite.' },
  { id: 'kraken', icon: 'kraken', name: 'Lâche ça', text: 'Fais fuir un kraken.' },
  { id: 'phalenes', icon: 'phalene', name: 'Coup de torchon', text: 'Brûle trois phalènes d’un seul éclat.' },
  { id: 'fantome', icon: 'fantome', name: 'Dernier voyage', text: 'Dissipe un vaisseau fantôme.' },
  { id: 'sobre', icon: 'flame', name: 'Sans éclat', text: 'Termine la nuit 5 ou une suivante sans utiliser d’éclat.' },
  { id: 'leviathan', icon: 'leviathan', name: 'Tueur de monstre', text: 'Vaincs le Léviathan.' },
  { id: 'lueur', icon: 'lantern', name: 'Dernière lueur', text: 'Vaincs le Léviathan avec une seule lanterne.' },
  { id: 'veille', icon: 'eye', name: 'Gardien de l’aube', text: 'Atteins la nuit 12.' },
];

// Suit une nuit et renvoie les exploits que ses événements débloquent.
export class Tracker {
  constructor(night) {
    this.night = night;
    this.flashes = 0;
    this.moths = 0;
  }
  see(e) {
    const n = this.night;
    const won = [];
    if (e.type === 'port') {
      won.push('port');
      if (n.combo >= 15) won.push('serie15');
      if (n.combo >= 40) won.push('serie40');
    } else if (e.type === 'rescape') won.push('canot');
    else if (e.type === 'eclat') [this.flashes, this.moths] = [this.flashes + 1, 0];
    else if (e.type === 'brule') {
      if (e.kind === 'kraken' || e.kind === 'fantome') won.push(e.kind);
      if (e.kind === 'phalene' && n.flashTime > 2 && ++this.moths >= 3) won.push('phalenes');
    } else if (e.type === 'victoire') {
      won.push('leviathan');
      if (n.lives === 1) won.push('lueur');
    } else if (e.type === 'fin' && e.result === 'aube') {
      if (n.perfect) won.push('parfaite');
      if (n.night >= 5 && this.flashes === 0) won.push('sobre');
      if (n.night >= 11) won.push('veille');
    }
    return won;
  }
}
