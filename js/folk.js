// À pied sur l'île, sans rien à gagner : les gardiens s'y promènent, et ont toujours quelque chose à dire quand on s'approche.
// La marche est dans foot.js, l'image dans seekview.js, le déroulement dans folkplay.js.
import { EYES, Foot } from './foot.js';
import { REMARKS } from './group.js';
import { errandOf } from './lost.js';
import { OPINIONS } from './snowman.js';
import { TAU, wrap } from './space.js';

const STROLL = 1.25; // on n'est pas pressé
export const NAMING = 5; // secondes pour lire ce qu'on découvre, avant qu'on nous parle
const PICK = 0.8; // en marchant dessus, on ramasse
const AGAIN = 9; // secondes avant que quelqu'un d'autre perde quelque chose
const CAT = 2.3; // le chat trotte
const HELLO = 2; // à cette distance, on se parle
const BYE = 4.6; // et là, on ne s'entend plus
const NEAR = 2.8; // tout contre une construction, ou au plus près quand elle est grande

// Ce que chacun raconte n'importe où.
const TALK = {
  rosalie: [
    'La lampe a tourné toute la nuit. Moi aussi, mais moi, j’ai mal aux genoux.',
    'Je compte les marches en descendant. En montant, je n’ai pas le souffle.',
    'Sur la jetée, regarde où tu mets les pieds. Et où les mouettes ont mis les leurs.',
    'Un navire de plus au port, c’est une tasse de plus sur la table. J’ai racheté des tasses.',
  ],
  anselme: [
    'Vent de sud-ouest, mer belle, genou droit qui grince. Il pleuvra jeudi.',
    'Une corne, ça se garde pour les grands moments. Celle-ci a servi trois fois, dont une pour le chat.',
    'Un bon pilote ne se perd jamais. Il visite.',
    'J’ai appris à écrire sur une carte marine. Mes lettres d’amour étaient pleines de récifs.',
  ],
  nour: [
    'J’ai inventé un parapluie pour bateau. Il marche. C’est le bateau qui ne marche plus.',
    'Tu n’aurais pas vu une vis ? Petite, dorée. Importante, je crois.',
    'La lampe, je pourrais la faire tourner deux fois plus vite. Rosalie a dit non avant que je demande.',
    'Mes lunettes étaient sur mon front. Je les ai cherchées tout le matin. Ne le dis à personne.',
  ],
  barnabe: [
    'Un kraken, ça se regarde dans l’œil. Un seul œil, hein. Faut pas s’éparpiller.',
    'Ce harpon s’appelle Josette. Elle a son caractère.',
    'J’ai dormi dans la barque. Elle, elle a dormi dans mon dos.',
    'On dit que je parle fort. C’EST LE VENT.',
  ],
  yse: [
    'Le jour, les étoiles sont toujours là. Elles laissent passer le soleil, par politesse.',
    'Hier, une comète est passée. Elle avait l’air pressée, je n’ai pas insisté.',
    'Je dors de sept heures à midi. Donc là, techniquement, je rêve.',
    'Si tu te perds, suis la troisième étoile à droite. Si elle fait du bruit, c’est un bateau.',
  ],
  corbin: [
    'Bien le bonjour. Ne vous levez pas, c’est moi qui flotte.',
    'Je prendrais volontiers un café. Pour l’odeur.',
    'Trois cents ans sous l’eau, et toujours pas sec. L’air marin, que voulez-vous.',
    'Vous guidez bien. De mon temps, le phare était un monsieur avec une bougie.',
  ],
};

// Et ce qu'il dit de chaque mer.
const THERE = {
  cap: {
    rosalie: 'J’ai repeint la rampe en avril. En mai aussi : une mouette avait un avis.',
    anselme: 'Quarante ans que je connais ces récifs. Ils n’ont pas bougé. Moi non plus.',
    nour: 'Le moulin compte les vents. Je lui ai appris jusqu’à douze, il en trouve toujours treize.',
    barnabe: 'Le Léviathan ? Il me doit un harpon. Et une chaussure.',
    yse: 'La Grande Ourse passe juste au-dessus de la cheminée. Elle a toujours l’air d’attendre la soupe.',
    corbin: 'J’ai coulé juste là, devant la jetée. Vue imprenable, remarquez.',
  },
  glace: {
    rosalie: 'Je balaie la neige. Elle revient. On a fini par se respecter.',
    anselme: 'Un iceberg, ça se salue. Neuf dixièmes de politesse, un dixième de recul.',
    nour: 'La serre marche à la lumière du phare. Les tomates se lèvent à minuit.',
    barnabe: 'J’ai pas froid. C’est la barbe qui tremble.',
    yse: 'Quand l’aurore arrive, les narvals lèvent la tête tous ensemble. Je n’ai jamais osé demander pourquoi.',
    corbin: 'Ici, au moins, je ne suis pas le seul à être un peu transparent.',
  },
  feu: {
    rosalie: 'Le linge sèche en quatre minutes. À la cinquième, il est cuit.',
    anselme: 'Quand le volcan ronfle, tout va bien. C’est quand il se tait qu’on met ses chaussures.',
    nour: 'Le hamac avait un moteur. Il avait aussi un arbre.',
    barnabe: 'Les pirates m’ont volé mon harpon. Ils l’ont rapporté. Trop lourd, qu’ils ont dit.',
    yse: 'Les braises qui montent, on dirait des étoiles qui rentrent à la maison.',
    corbin: 'Les bains chauds sont délicieux, paraît-il. Je passe au travers.',
  },
  ys: {
    rosalie: 'À marée basse, une cloche sonne en dessous. Je réponds avec la mienne, entre voisines.',
    anselme: 'Dans cette baie, on jette l’ancre doucement. Il y a des toits.',
    nour: 'Le moulin tourne dans les deux sens. Je n’ai rien fait, promis.',
    barnabe: 'Une maison m’a marché sur le pied. Une maison !',
    yse: 'L’Ermite change de coquille au printemps. Cette année, il visite des chapelles.',
    corbin: 'Mes cousins habitent la rue du bas. Très bas.',
  },
  bout: {
    rosalie: 'Après, il n’y a plus rien. J’ai vérifié. J’avais pris un parapluie.',
    anselme: 'Ma carte s’arrête ici. Au crayon, j’ai ajouté : attention à la marche.',
    nour: 'L’observatoire regarde dehors. Moi, je regarde comment il est vissé.',
    barnabe: 'Les pies m’ont pris un bouton. Un seul. C’est ça qui m’inquiète.',
    yse: 'J’ai compté les étoiles trois fois. Il y en a une qui se recompte toute seule.',
    corbin: 'Le Phare noir, je l’ai connu allumé. C’était quelqu’un.',
  },
  ciel: {
    rosalie: 'Ne te penche pas. Et si tu te penches, dis bonjour aux mouettes, en dessous.',
    anselme: 'Piloter dans les nuages, c’est pareil. Jusqu’à ce qu’on veuille jeter l’ancre.',
    nour: 'Le rouet file du nuage. J’en ai fait une écharpe. Il pleut dedans.',
    barnabe: 'J’ai harponné un orage. Il a gagné.',
    yse: 'D’ici, on voit la lune sans lever la tête. Ça lui fait drôle, à elle aussi.',
    corbin: 'Un noyé, si haut. Ma mère ne va pas le croire.',
  },
  sable: {
    rosalie: 'Il y a du sable dans la soupe, dans le lit et dans le sablier. Là, au moins, il travaille.',
    anselme: 'Des navires à roues. À mon âge, il faut encore apprendre à freiner.',
    nour: 'Un chameau, c’est très bien conçu. J’aurais mis des roulettes, c’est tout.',
    barnabe: 'Un harpon dans une dune, ça ne fait même pas plouf.',
    yse: 'La nuit, les dunes chantent en fa. Les étoiles sont plutôt en la.',
    corbin: 'Pas une goutte d’eau sur cent lieues. Enfin des vacances.',
  },
  miroir: {
    rosalie: 'Mon reflet lave les vitres en même temps que moi. On ne finit pas plus tôt.',
    anselme: 'Bâbord, c’est à gauche. Dans le miroir aussi, et c’est bien le problème.',
    nour: 'J’ai prêté mes lunettes à mon reflet. Il ne me les rend que quand je les rends.',
    barnabe: 'L’autre Barnabé est moins beau. On est d’accord, tous les deux.',
    yse: 'Ici, il y a deux fois plus d’étoiles. La moitié sont mouillées.',
    corbin: 'Je n’ai pas de reflet. Il a dû couler avec le reste.',
  },
  meca: {
    rosalie: 'Tout se remonte à la clé, ici. J’ai essayé avec le chat. Il n’était pas mécanique.',
    anselme: 'La marée est à l’heure. À la seconde. C’est très désagréable.',
    nour: 'Ne touche à rien. Non, vraiment : c’est moi qui touche.',
    barnabe: 'J’ai fait un bras de fer avec un canard en fer-blanc. Match nul.',
    yse: 'Minuit passe chaque nuit à la même heure. C’est rare, chez les gens connus.',
    corbin: 'Une horloge m’a demandé l’heure. J’ai dit 1742.',
  },
};
const FEASTS = {
  noel: {
    rosalie: 'Quelqu’un a mis une boule bleue à côté d’une boule bleue. Je ne dirai pas qui. C’est Barnabé.',
    anselme: 'Le traîneau n’a pas de feux de route. Je l’ai signalé. On m’a répondu « Ho, ho, ho ».',
    nour: 'J’ai fait clignoter la guirlande. Depuis, les navires croient qu’on tourne à droite.',
    barnabe: 'J’ai demandé un harpon. L’an dernier, j’ai eu des chaussettes. Lancées, elles ne valent rien.',
    yse: 'L’étoile du sapin n’est sur aucune de mes cartes. Je l’ai ajoutée.',
    corbin: 'Posez mon cadeau par terre, je vous prie. L’an dernier, il m’a traversé.',
  },
};
// Tout ce qu'un gardien peut dire ici, dans l'ordre où il le dira.
export const linesOf = (id, sea, feast = '') => [FEASTS[feast]?.[id], THERE[sea][id], ...TALK[id]].filter(Boolean);
export const readingTime = (text) => 1.8 + text.length * 0.058;

export class Folk extends Foot {
  // `done` : combien d'objets perdus on a déjà rendus ici (lost.js), ou rien pour n'en perdre aucun.
  // `cat` : le chat du phare est là aussi.
  // `ids` : qui se promène. `places` : où sont les constructions, { x, z }. `you` : le gardien qu'on mène, ou rien si l'on regarde de loin.
  constructor({ sea, ground, ids, places = [], you = null, feast = '', seed = 1, done = null, cat = false }) {
    super({ sea, ground, you, seed });
    if (!you) this.hero = null;
    Object.assign(this, { places, feast, wait: 0, over: false, time: 0, talker: null, hush: 0, done, errand: null, rest: 0, known: new Set(), snowman: false, admired: new Set(), carol: null, group: null, shown: new Set() });
    const away = (k, p) => Math.hypot(ground.spot(k).x - p.x, ground.spot(k).z - p.z);
    this.reach = places.map((p) => Math.max(NEAR, this.floor.reduce((d, k) => Math.min(d, away(k, p)), Infinity) + 0.6));
    this.near = places.map((p, i) => this.floor.filter((k) => away(k, p) < this.reach[i]));
    this.hiders = [];
    for (const id of ids) {
      const { x, y, z } = this.somewhere();
      this.hiders.push({ id, x, y, z, h: this.rand.range(0, TAU), v: 0, state: 'reste', left: this.rand.range(0, 5), path: null, said: 0, quiet: 0, talk: 0 });
    }
    if (you && done !== null) this.lose();
    this.cat = cat ? { id: 'chat', ...this.somewhere(), h: this.rand.range(0, TAU), v: 0, state: 'assis', left: 3, quiet: 0, think: 0, path: null } : null;
  }
  // Quelqu'un a perdu quelque chose, quelque part, loin de lui et de nous.
  lose() {
    const errand = errandOf(this.sea, this.hiders.map((o) => o.id), this.done);
    this.errand = errand;
    if (!errand) return;
    const owner = this.hiders.find((o) => o.id === errand.id);
    const gap = (p) => Math.min(Math.hypot(p.x - owner.x, p.z - owner.z), Math.hypot(p.x - this.hero.x, p.z - this.hero.z));
    const spots = Array.from({ length: 8 }, () => this.at(this.rand.pick(this.floor))).sort((a, b) => gap(b) - gap(a));
    Object.assign(errand, { ...spots[this.rand.int(0, 2)], asked: false, held: false });
  }
  // Près d'une construction le plus souvent, à l'écart des autres.
  somewhere() {
    const { rand } = this;
    let p = null;
    for (let i = 0; i < 12; i++) {
      const spots = rand() < 0.7 && this.near.length ? rand.pick(this.near) : this.floor;
      if (!spots.length) continue;
      p = this.at(rand.pick(spots));
      if (this.hiders.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 2.4) && (!this.hero || Math.hypot(this.hero.x - p.x, this.hero.z - p.z) > 2.6)) break;
    }
    return p ?? this.at(rand.pick(this.floor));
  }

  step(dt, input = { x: 0, z: 0 }) {
    this.time += dt;
    this.hush = Math.max(0, this.hush - dt);
    if (this.hero) {
      this.stride(dt, input);
      this.look();
      this.seek(dt);
    }
    for (const o of this.hiders) this.live(o, dt);
    if (this.cat) this.prowl(this.cat, dt);
  }
  // Une construction qu'on découvre en passant devant. Une chose à la fois : pas pendant qu'on nous parle.
  look() {
    const { hero } = this;
    this.places.forEach(({ x, z }, i) => {
      if (this.talker || this.hush || this.group || this.known.has(i) || Math.hypot(x - hero.x, z - hero.z) > this.reach[i] + 0.5) return;
      this.known.add(i);
      this.hush = NAMING;
      this.events.push({ type: 'lieu', i });
    });
  }
  seek(dt) {
    const { errand, hero } = this;
    if (this.done === null) return;
    if (!errand) {
      if (this.rest > 0 && (this.rest -= dt) <= 0) this.lose();
      return;
    }
    if (errand.held || Math.hypot(errand.x - hero.x, errand.z - hero.z) > PICK) return;
    errand.held = true;
    this.events.push({ type: 'ramasse', errand });
  }
  // Ce qu'il dit en nous voyant : merci, ce qu'il cherche, ou la suite de ses histoires.
  line(o) {
    const { errand } = this;
    const call = this.carol?.call(o); // on l'invite à chanter (carol.js)
    if (call) return call;
    if (errand?.id === o.id && (errand.held || !errand.asked)) {
      if (!errand.held) {
        errand.asked = true;
        this.events.push({ type: 'cherche', errand });
        return errand.thing.ask;
      }
      this.done++;
      this.errand = null;
      this.rest = AGAIN;
      this.events.push({ type: 'rendu', errand, done: this.done });
      return errand.thing.thanks;
    }
    // Le bonhomme de neige est la nouvelle du jour.
    if (this.snowman && !this.admired.has(o.id)) {
      this.admired.add(o.id);
      return OPINIONS[o.id];
    }
    if (this.shown.delete(o.id)) return REMARKS[o.id]; // la photo de tout à l'heure
    const lines = linesOf(o.id, this.sea, this.feast);
    return lines[o.said++ % lines.length];
  }
  // Le chat fait ce qu'il veut. Il va s'asseoir près de quelqu'un, repart, et nous suit un moment si l'on passe tout près.
  prowl(o, dt) {
    const { hero } = this;
    this.settle(o, dt);
    o.quiet = Math.max(0, o.quiet - dt);
    o.left -= dt;
    const far = hero ? Math.hypot(hero.x - o.x, hero.z - o.z) : Infinity;
    if (o.state !== 'suit' && !o.stays && !this.group && far < 1.6 && !o.quiet) {
      Object.assign(o, { state: 'suit', left: 16, think: 0 });
      this.events.push({ type: 'miaou', x: o.x, z: o.z });
    }
    if (o.state === 'suit') {
      if (o.left < 0 || far > 9) return void Object.assign(o, { state: 'assis', left: 6, quiet: 14, v: 0 });
      o.v = 0;
      if (far < 1.15) return void (o.h += wrap(Math.atan2(hero.z - o.z, hero.x - o.x) - o.h) * Math.min(1, dt * 6));
      if ((o.think -= dt) <= 0) Object.assign(o, { think: 0.4, path: this.route(o, hero) });
      if (o.path.length) this.tread(o, Math.min(CAT + 1.6, 0.8 + far * 1.3), dt);
      return;
    }
    if (o.state === 'va') {
      if (!this.tread(o, o.stays?.pace ?? CAT, dt)) return;
      Object.assign(o, { state: 'assis', v: 0, left: o.stays ? Infinity : this.rand.range(4, 14), way: o.stays?.way ?? this.outward(o) });
    }
    o.v = 0;
    if (o.way !== undefined) o.h += wrap(o.way - o.h) * Math.min(1, dt * 3);
    if (o.left > 0) return;
    const friend = this.rand() < 0.6 && this.hiders.length ? this.rand.pick(this.hiders) : null;
    const goal = friend ? this.at(this.floor.reduce((best, k) => (Math.abs(this.gap(k, friend) - 0.9) < Math.abs(this.gap(best, friend) - 0.9) ? k : best))) : this.somewhere();
    const path = this.route(o, goal);
    if (path.length) Object.assign(o, { state: 'va', path });
    else o.left = 2;
  }
  // On coupe court à la conversation.
  quit() {
    const { talker: o } = this;
    this.talker = null;
    o.quiet = 4;
    this.events.push({ type: 'tait', id: o.id });
  }
  gap(k, o) {
    const { x, z } = this.ground.spot(k);
    return Math.hypot(x - o.x, z - o.z);
  }
  live(o, dt) {
    this.settle(o, dt);
    o.quiet = Math.max(0, o.quiet - dt);
    if (o.seat) return void (o.state === 'pose' ? this.group : this.carol).sing(o, dt);
    const { hero } = this;
    const far = hero ? Math.hypot(hero.x - o.x, hero.z - o.z) : Infinity;
    const face = (p, k) => (o.h += wrap(Math.atan2(p.z - o.z, p.x - o.x) - o.h) * Math.min(1, dt * k));
    if (this.talker === o) {
      o.v = 0;
      face(hero, 9);
      if ((o.talk -= dt) > 0 && far < BYE) return;
      this.talker = null;
      o.quiet = far < BYE ? 7 : 2.5;
      this.events.push({ type: 'tait', id: o.id });
      this.carol?.join(o);
      return;
    }
    // Celui qui a perdu quelque chose n'attend pas pour le dire ; et si on le lui rapporte, il coupe la parole aux autres.
    const mine = this.errand?.id === o.id && (this.errand.held || !this.errand.asked);
    if (far < HELLO && (!o.quiet || mine) && !this.hush && !this.group && (!this.talker || (mine && this.errand.held)) && this.ground.sees({ x: hero.x, z: hero.z, y: hero.y + EYES }, { x: o.x, z: o.z, y: o.y + EYES })) {
      const text = this.line(o);
      if (this.talker) this.talker.quiet = 7;
      o.talk = readingTime(text);
      this.talker = o;
      this.events.push({ type: 'dit', id: o.id, text });
      return;
    }
    if (o.state === 'va') {
      // On laisse passer plutôt que de bousculer.
      if (far < 0.8) return void (o.v = 0);
      if (!this.tread(o, STROLL, dt)) return;
      const friend = this.hiders.find((q) => q !== o && q.state === 'reste' && Math.hypot(q.x - o.x, q.z - o.z) < 2.6);
      Object.assign(o, { state: 'reste', v: 0, left: this.rand.range(3, 9), friend, way: this.outward(o) });
      return;
    }
    o.v = 0;
    // À deux, on se tourne l'un vers l'autre ; seul, on regarde la vue ; et l'on suit des yeux qui passe tout près.
    if (far < 3) face(hero, 4);
    else if (o.friend?.state === 'reste') {
      face(o.friend, 4);
      if (o.friend.left > 1) o.friend.friend ??= o;
    } else if (o.way !== undefined) o.h += wrap(o.way - o.h) * Math.min(1, dt * 3);
    if ((o.left -= dt) > 0) return;
    const path = this.route(o, this.somewhere());
    if (path.length) Object.assign(o, { state: 'va', path, friend: null });
    else o.left = 2;
  }
}
