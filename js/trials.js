// Les épreuves : cinquante-quatre missions courtes, chacune avec sa règle et trois étoiles à gagner.
// Une épreuve se rejoue à l'identique : même mer, mêmes arrivées, même hasard.
import { SEAS, WEATHER, gates } from './seas.js';
import { nightPlan } from './nights.js';
import { addBell, addRoof } from './tides.js';
import { addVent } from './sky.js';
import { addMire } from './dunes.js';
import { addGear } from './gears.js';

export const PENALTY = 15; // secondes ajoutées par naufrage dans les épreuves au temps
export const DUEL_STARS = 8; // étoiles à gagner dans une mer pour y défier son maître
const RAD = Math.PI / 180;

// Un point à `r` de l'île, dans la direction `deg` : 0 à droite, 90 en bas, vers le port.
const polar = (deg, r) => ({ x: Math.cos(deg * RAD) * r, y: Math.sin(deg * RAD) * r });

// Le même, mais juste au-delà du bord de la mer, quelle que soit la forme de l'écran.
export function edgeAt(n, deg, margin = 6) {
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  const r = Math.min((n.hw + margin) / Math.max(1e-6, Math.abs(c)), (n.hh + margin) / Math.max(1e-6, Math.abs(s)));
  return { x: c * r, y: s * r };
}

// Un anneau de récifs, ouvert entre les angles de `gap` s'il est donné.
function ring(n, r, count, size, gap = [0, 0], add = (x, y, k) => n.addReef(x, y, k)) {
  for (let i = 0; i < count; i++) {
    const deg = (360 / count) * i;
    if (deg > gap[0] && deg < gap[1]) continue;
    const p = polar(deg, r + (i % 2 ? 0.5 : -0.5));
    add(p.x, p.y, size + (i % 3) * 0.12);
  }
}

// Des navires l'un après l'autre : { at, type, deg }, plus ce qu'ils ont de particulier.
const fleet = (type, times, degs, more = {}) => degs.map((deg, i) => ({ at: times[i], type: Array.isArray(type) ? type[i % type.length] : type, deg, ...more }));
const every = (step, count, from = 1) => Array.from({ length: count }, (_, i) => from + i * step);
const waves = (type, times, more) => times.map((at) => ({ at, type, ...more }));

// `by` : 'lanternes' (une étoile par lanterne restante) ou 'temps' (moins de `best[0]` secondes, puis `best[1]`).
// `goal` : l'événement à compter et combien, sinon rentrer tous les navires. `limit` : la durée la plus longue permise.
const LIST = {
  cap: [
    {
      id: 'trois', name: 'Trois d’un coup', text: 'Les navires arrivent par trois, de tous les côtés à la fois.', by: 'lanternes',
      reefs: 7, fleet: () => fleet('voilier', [1, 1, 1, 12, 12, 12, 23, 23, 23, 34, 34, 34], [-90, 0, 180, -140, -40, 160, -90, 20, 200, -60, -120, 5]),
    },
    {
      id: 'passe', name: 'La passe', text: 'Un anneau de récifs entoure le port. Une seule ouverture, au nord.', by: 'temps', best: [43, 56], limit: 150,
      sky: { clear: true }, place: (n) => ring(n, 27, 22, 2.5, [248, 292]), fleet: () => fleet('barque', [1, 2.5, 4], [180, 0, -90]),
    },
    {
      id: 'ordre', name: 'Chacun son tour', text: 'Le port n’ouvre qu’au bon numéro. Fais patienter les autres.', by: 'temps', best: [58, 76], limit: 180,
      reefs: 4, sky: { clear: true }, fleet: () => fleet('barque', [1, 1.5, 2, 2.5, 3], [150, -90, 30, -150, -30]).map((q, i) => ({ ...q, order: [3, 5, 2, 1, 4][i] })),
    },
    {
      id: 'faux', name: 'Vrais et faux', text: 'La moitié sont des fantômes, à fanal vert. Aucun ne doit atteindre le port.', by: 'lanternes',
      reefs: 6, fleet: () => fleet(['barque', 'fantome', 'fantome', 'voilier'], every(3.6, 16), [-90, 170, 20, -60, 200, -20, -120, 0, 150, -90, 30, 180, -45, -135, 160, 0]),
    },
    {
      id: 'miroir', name: 'La lampe à l’envers', text: 'La lentille est montée à rebours : la lumière tombe à l’opposé de ton doigt.', mouse: 'La lentille est montée à rebours : la lumière tombe à l’opposé de ta souris.', by: 'lanternes',
      reefs: 6, mirrored: true, fleet: () => fleet(['barque', 'voilier'], every(9, 7), [-90, 180, 0, -45, 160, -135, 20]),
    },
  ],
  glace: [
    {
      id: 'gel', name: 'Pris dans la glace', text: 'Six navires gelés, et le froid les coule en dix secondes. Dégèle-les tous.', by: 'lanternes',
      reefs: 4, place: (n) => {
        const wide = n.hw > n.hh;
        n.frosted = [[-52, -20], [50, -24], [-28, 26], [31, 28], [-24, -31], [27, -30]].map(([a, b]) => (wide ? { x: a, y: b } : { x: b, y: a }));
      },
      fleet: (n) => n.frosted.map((p, i) => ({ at: 0.1, type: i % 3 ? 'barque' : 'voilier', ...p, h: Math.atan2(p.y, p.x) + 1.7, with: { frozen: 1, cold: -3 + i * 0.6 } })),
    },
    {
      id: 'brise', name: 'Le brise-glace', text: 'Mène-le sur dix icebergs. Ta lumière les fait fondre : fondus, ils ne comptent plus.', by: 'temps', best: [42, 55], limit: 150,
      goal: { event: 'glace', count: 10, label: 'icebergs' }, ice: 9, reefs: 3, sky: { clear: true, melt: 0.7 },
      cap: 1, fleet: () => fleet('briseglace', [0.2, 0.3, 0.4], [-90, 180, 0], { with: { ram: true, speed: 8.4, turn: 2.1 } }),
    },
    {
      id: 'huile', name: 'Fond de réservoir', text: 'Quarante secondes d’huile, pas une de plus. Lève le doigt pour l’économiser.', mouse: 'Quarante secondes d’huile, pas une de plus. La lampe ne brûle que si tu cliques.', by: 'lanternes',
      oil: 40, reefs: 5, sky: { clear: true }, fleet: () => fleet(['barque', 'voilier', 'barque'], every(6, 9), [-90, 0, 180, -45, -135, 25, 155, -90, 0]),
    },
    {
      id: 'paquebot', name: 'Les paquebots', text: 'Quatre géants qui tournent mal, et des icebergs partout.', by: 'temps', best: [40, 54], limit: 150, least: 2,
      ice: 12, reefs: 4, sky: { clear: true }, fleet: () => fleet('paquebot', [1, 6, 11, 16], [-90, 175, 10, -45]),
    },
    {
      id: 'narvals', name: 'La charge', text: 'Les narvals traversent sans arrêt. Un couloir rouge annonce chaque ruée.', by: 'lanternes',
      reefs: 4, waves: () => waves('narval', every(3.4, 15, 4)), fleet: () => fleet(['barque', 'voilier'], every(6, 9), [-90, 180, 0, -60, -120, 20, 160, -90, 0]),
    },
  ],
  feu: [
    {
      id: 'pirates', name: 'Aux récifs !', text: 'Pas un navire à sauver ce soir. Coule huit pirates.', by: 'temps', best: [42, 56], limit: 150,
      goal: { event: 'epave', count: 8, label: 'pirates' }, reefs: 8, sky: { clear: true }, waves: () => waves('pirate', every(4, 12, 1)),
    },
    {
      id: 'manege', name: 'Le manège', text: 'Quatre tourbillons tournent autour de l’île. Profite de leur élan.', by: 'lanternes',
      place: (n) => {
        for (const deg of [-140, -40, 40, 140]) n.pools.push({ id: n.nextId++, ...polar(deg, 39), r: 13, spin: deg % 80 ? 1 : -1 });
        n.makeReefs(3);
      },
      fleet: () => fleet(['pirogue', 'voilier'], every(4.6, 12), [-90, 180, 0, -90, 170, 10, -90, 180, 0, -60, -120, 5]),
    },
    {
      id: 'lave', name: 'Pluie de lave', text: 'Le volcan ne s’arrête plus. Avec Ysé, tu peux suspendre la nuit.', by: 'lanternes', keeper: 'yse',
      bombs: 1.5, reefs: 4, fleet: () => fleet(['pirogue', 'voilier'], every(6.5, 9), [-90, 180, 0, -45, -135, 20, 160, -90, 0]),
    },
    {
      id: 'meduses', name: 'À pas de loup', text: 'La mer est pleine de méduses. Une seule éclairée, et le phare s’éteint.', by: 'lanternes',
      reefs: 3, sky: { clear: true }, waves: (n) => {
        const wide = n.hw > n.hh;
        return [[-52, -16], [-38, 14], [-30, -30], [34, -28], [50, 8], [30, 24], [-56, 24], [58, -30], [-44, -2], [-22, 32], [42, -10], [24, -22]].map(([a, b]) => ({ at: 0.1, type: 'meduse', with: { ...(wide ? { x: a, y: b } : { x: b, y: a }), life: 999 } }));
      },
      fleet: () => fleet(['pirogue', 'voilier'], every(5.4, 10), [-90, 180, 0, -70, 200, -20, -110, 0, 170, -90]),
    },
    {
      id: 'chandelle', name: 'La chandelle', text: 'La flamme baisse sans cesse. Chaque navire rentré la ranime.', by: 'lanternes',
      candle: true, reefs: 5, fleet: () => fleet(['pirogue', 'voilier', 'jonque'], every(5, 12), [-90, 0, 180, -45, -135, 20, 160, -90, 0, 180, -60, -120]),
    },
  ],
  bout: [
    {
      id: 'convoi', name: 'Le convoi', text: 'Chaque navire suit le fanal du précédent. Mène le premier, et pense aux derniers.', by: 'lanternes',
      reefs: 9, sky: { clear: true }, fleet: () => fleet('barque', every(1.75, 10), every(0, 10, -90), { train: true }),
    },
    {
      id: 'porte', name: 'Par la porte', text: 'L’anneau de récifs est fermé. On n’entre au port que par les étoiles.', by: 'temps', best: [54, 70], limit: 150,
      sky: { clear: true }, place: (n) => {
        ring(n, 27, 22, 2.5);
        n.gates.push({ ...(n.hw > n.hh ? { x: -50, y: 0 } : { x: 0, y: -50 }), pair: 0 }, { x: -18.4, y: 0, pair: 0 });
      },
      fleet: () => fleet('barque', [1, 3, 5, 7], [-90, 180, 0, -45]),
    },
    {
      id: 'moisson', name: 'La moisson', text: 'Les étoiles tombent. Repêches-en vingt.', by: 'temps', best: [34, 44], limit: 120,
      goal: { event: 'etoile', count: 20, label: 'étoiles' }, bombs: 1.15, first: 0.4, reefs: 3,
    },
    {
      id: 'voleuses', name: 'Les voleuses', text: 'Des cargos servent d’appât. Brûle dix pies de nuit.', by: 'temps', best: [37, 50], limit: 150,
      goal: { event: 'brule', kind: 'pie', count: 10, label: 'pies' }, reefs: 4, waves: () => waves('pie', every(3.4, 18, 2)),
      fleet: () => fleet('cargo', every(5, 24), every(77, 24, -90)), cap: 4,
    },
    {
      id: 'oublis', name: 'Trou de mémoire', text: 'Les nappes noires sont partout. Nour a emporté ses fusées.', by: 'lanternes', keeper: 'nour',
      reefs: 6, waves: () => waves('oubli', every(5, 10, 0.5)), fleet: () => fleet(['barque', 'voilier'], every(6, 10), [-90, 180, 0, -60, -120, 20, 160, -90, 0, 180]),
    },
  ],
  // Toujours en dernier : le hasard de chaque épreuve dépend de sa place dans cette liste.
  ys: [
    {
      id: 'gue', name: 'Le gué', text: 'Un anneau de toits entoure le port. On ne passe qu’à marée haute.', by: 'temps', best: [46, 60], limit: 150,
      sky: { clear: true }, place: (n) => ring(n, 27.5, 18, 3.3, [0, 0], (x, y, r) => addRoof(n, x, y, r)), fleet: () => fleet('barque', [1, 4, 7, 10], [-90, 180, 0, -45]),
    },
    {
      id: 'sonneur', name: 'Le sonneur', text: 'Des navires partout, et cinq cloches. Chacune ramène ceux qui l’entendent.', by: 'lanternes',
      reefs: 6, place: (n) => {
        const wide = n.hw > n.hh;
        for (const [a, b] of [[-46, -12], [-24, 27], [0, -30], [26, 26], [46, -14]]) addBell(n, wide ? { x: a, y: b } : { x: b, y: a });
      },
      fleet: () => fleet(['barque', 'thonier', 'barque'], every(3, 16), [-90, 180, 0, -45, -135, 20, 160, -90, 0, 180, -60, -120, 5, 175, -90, -30]),
    },
    {
      id: 'choeur', name: 'Le chœur', text: 'Des sirènes chantent de tous les côtés. Ta lumière dérive : vise plus loin.', by: 'lanternes',
      reefs: 5, waves: () => waves('sirene', every(4, 14, 0.5)), fleet: () => fleet(['barque', 'thonier'], every(6, 9), [-90, 180, 0, -60, -120, 20, 160, -90, 0]),
    },
    {
      id: 'transhumance', name: 'La transhumance', text: 'Les maisons changent de rue. Un coup de lumière, et elles s’arrêtent net.', by: 'lanternes',
      reefs: 3, sky: { clear: true }, waves: () => waves('ermite', every(3.6, 14, 0.5)), fleet: () => fleet(['barque', 'thonier', 'voilier'], every(6, 9), [-90, 0, 180, -120, -60, 160, 20, -90, 180]),
    },
    {
      id: 'murenes', name: 'Le garde-manger', text: 'Une murène dans chaque trou. Brûles-en cinq quand leur œil s’allume.', by: 'temps', best: [38, 56], limit: 150,
      goal: { event: 'brule', kind: 'murene', count: 5, label: 'murènes' }, reefs: 9, sky: { clear: true }, waves: () => waves('murene', every(2.6, 24, 0.5)),
      fleet: () => fleet('thonier', every(6.5, 20), every(77, 20, -90)), cap: 3,
    },
  ],
  ciel: [
    {
      id: 'palissade', name: 'La palissade', text: 'Un anneau de pics entoure le port, sans une seule ouverture. Passe par-dessus.', by: 'temps', best: [34, 46], limit: 150,
      sky: { clear: true, cold: 1.5 }, place: (n) => {
        ring(n, 27, 22, 2.5);
        for (const r of n.reefs) r.low = true;
      },
      fleet: () => fleet('ballon', [1, 3.5, 6, 8.5], [-90, 180, 0, -45]),
    },
    {
      id: 'assiettes', name: 'Les assiettes', text: 'Huit ballons déjà en l’air, et une seule lumière. N’en laisse retomber aucun.', by: 'lanternes',
      reefs: 3, sky: { clear: true, cold: 1.4 },
      fleet: (n) => {
        const wide = n.hw > n.hh;
        return [[-50, -14], [-46, 16], [-30, -30], [-26, 29], [28, -31], [30, 27], [48, -16], [52, 13]].map(([a, b], i) => {
          const p = wide ? { x: a, y: b } : { x: b, y: a };
          return { at: 0.1, type: 'ballon', ...p, h: Math.atan2(p.y, p.x) + (i % 2 ? 1.6 : -1.6), with: { alt: 0.7 + ((i * 3) % 8) * 0.04 } };
        });
      },
    },
    {
      id: 'froide', name: 'Lumière froide', text: 'Ta lumière guide encore, mais elle ne réchauffe plus. Seul l’air chaud fait monter.', by: 'lanternes',
      cool: true, sky: { cold: 0.62 }, reefs: 4, place: (n) => {
        const wide = n.hw > n.hh;
        for (const [a, b] of [[-46, -8], [-24, 24], [-22, -22], [22, -24], [24, 22], [46, -6]]) addVent(n, wide ? { x: a, y: b } : { x: b, y: a });
      },
      fleet: () => fleet(['ballon', 'ballon', 'dirigeable'], every(6.5, 9), [-90, 180, 0, -60, -120, 20, 160, -90, 0]),
    },
    {
      id: 'nid', name: 'Le nid', text: 'Des oiseaux-tonnerre de tous les côtés. Chasses-en six avant leur piqué.', by: 'temps', best: [34, 45], limit: 150,
      goal: { event: 'brule', kind: 'tonnerre', count: 6, label: 'oiseaux' }, reefs: 5, sky: { clear: true, cold: 0.7 }, waves: () => waves('tonnerre', every(3.2, 20, 0.5)),
      fleet: () => fleet('dirigeable', every(6.5, 20), every(77, 20, -90)), cap: 3,
    },
    {
      id: 'voltige', name: 'Voltige', text: 'Rien que des aéroplanes, et rien que des aiguilles trop hautes pour eux.', by: 'lanternes',
      reefs: 9, place: (n) => {
        for (const r of n.reefs) r.low = false;
      },
      fleet: () => fleet('avion', every(3.6, 14), [-90, 180, 0, -60, -120, 20, 160, -90, 0, 180, -45, -135, 10, -90]),
    },
  ],
  sable: [
    {
      id: 'premier', name: 'Le premier de cordée', text: 'Quinze secondes d’huile pour six navires. Mène le premier : les autres suivront ses traces.', by: 'lanternes',
      oil: 15, reefs: 4, sky: { clear: true, track: 1.7 }, fleet: () => fleet('felouque', every(3.4, 6), [-90, -84, -96, -88, -80, -100]),
    },
    {
      id: 'trompeloeil', name: 'Trompe-l’œil', text: 'Des mirages plein le désert. Dissipes-en huit, sans perdre les vrais navires.', by: 'temps', best: [23, 31], limit: 150,
      goal: { event: 'brule', kind: 'mirage', count: 8, label: 'mirages' }, reefs: 9, sky: { clear: true }, waves: () => waves('mirage', every(2.4, 30, 0.5)),
      fleet: () => fleet('felouque', every(6, 24), every(77, 24, -90)), cap: 3,
    },
    {
      id: 'gue-sec', name: 'Pas de côté', text: 'Des sables mouvants tout autour du port. Il reste des passages, étroits.', by: 'lanternes',
      sky: { clear: true }, place: (n) => {
        for (const [r, count, from] of [[29, 7, 115.7], [51, 10, 72]]) for (let i = 0; i < count; i++) {
          const p = polar(from + (360 / count) * i, r);
          if (Math.abs(p.x) < n.hw - 4 && Math.abs(p.y) < n.hh - 4) addMire(n, p);
        }
      },
      fleet: () => fleet(['felouque', 'char'], every(4.6, 12), [-90, 180, 0, -60, -120, 20, 160, -90, 0, 180, -45, -135]),
    },
    {
      id: 'ronde', name: 'La ronde des djinns', text: 'Ils effacent tout et font tourner les navires. Garde-les loin de la piste.', by: 'lanternes',
      reefs: 6, waves: () => waves('djinn', [0.5, 0.5, 9, 18, 27, 36, 45]), fleet: () => fleet(['felouque', 'roulotte'], every(5.2, 11), [-90, 180, 0, -60, -120, 20, 160, -90, 0, 180, -45]),
    },
    {
      id: 'caravane', name: 'La caravane passe', text: 'Dix navires doivent rentrer sans ta lumière, dans les traces d’un autre.', by: 'temps', best: [70, 95], limit: 180,
      goal: { event: 'caravane', count: 10, label: 'par les traces' }, reefs: 5, sky: { clear: true, track: 1.4 },
      fleet: () => fleet('felouque', every(2.6, 60), Array.from({ length: 60 }, (_, i) => [-90, 180, 0][Math.floor(i / 5) % 3] + (i % 5) * 7 - 14)), cap: 7,
    },
  ],
  miroir: [
    {
      id: 'jumelles', name: 'Deux par deux', text: 'Ils arrivent par paires. Fais rentrer six paires de jumeaux, à moins de trois secondes d’écart.', by: 'temps', best: [52, 74], limit: 180,
      goal: { event: 'jumeaux', count: 6, label: 'paires' }, reefs: 6, even: 0.7, sky: { clear: true }, cap: 4,
      fleet: () => Array.from({ length: 20 }, (_, i) => ({ at: 1 + i * 6, type: ['gondole', 'aviron'][i % 2], deg: [-60, 160, 20, -110, 175, -35][i % 6] })).flatMap((q) => [q, { ...q, twin: true }]),
    },
    {
      id: 'patinoire', name: 'La patinoire', text: 'Des gerris partout. La lumière les fait bondir, seul son reflet les brûle : brûles-en dix.', by: 'temps', best: [36, 50], limit: 150,
      goal: { event: 'brule', kind: 'gerris', count: 10, label: 'gerris' }, reefs: 4, sky: { clear: true }, waves: () => waves('gerris', every(3, 40, 0.5)),
      fleet: () => fleet('gondole', every(7, 20), every(77, 20, -90)), cap: 3,
    },
    {
      id: 'vitrier', name: 'Le vitrier', text: 'Le verre craque de partout. Recolle dix-huit fêlures sans perdre de navire.', by: 'temps', best: [34, 46], limit: 150,
      goal: { event: 'recolle', count: 18, label: 'fêlures' }, reefs: 4, cracks: 3.4, first: 0.3, sky: { clear: true },
      fleet: () => fleet(['gondole', 'catamaran'], every(6.5, 24), every(101, 24, -90)), cap: 3,
    },
    {
      id: 'palais', name: 'Le palais des glaces', text: 'Un labyrinthe et son reflet. Ce qui passe d’un côté passe aussi de l’autre.', by: 'lanternes',
      sky: { clear: true }, place: (n) => {
        for (const [deg, r] of [[10, 29], [40, 40], [-14, 43], [-36, 29], [-56, 44], [-78, 30], [-34, 58]]) {
          const p = polar(deg, r);
          for (const q of [p, { x: -p.x, y: p.y }]) if (Math.abs(q.x) < n.hw - 4 && Math.abs(q.y) < n.hh - 5) n.addReef(q.x, q.y, 2.5);
        }
      },
      fleet: () => [-60, 5, -100, 165, -40, -75].flatMap((deg, i) => [{ at: 1 + i * 11, type: i % 3 === 2 ? 'aviron' : 'gondole', deg }, { at: 1 + i * 11, type: i % 3 === 2 ? 'aviron' : 'gondole', deg, twin: true }]),
    },
    {
      id: 'toctoc', name: 'Toc, toc, toc', text: 'Des requins-marteaux sous le verre. Au troisième coup, il se fend.', by: 'lanternes',
      reefs: 6, even: 0.5, waves: () => waves('marteau', [0.5, 0.5, 7, 7, 15, 23, 31, 40]), fleet: () => fleet(['gondole', 'aviron', 'catamaran'], every(4.2, 14), [-90, 180, 0, -60, -120, 20, 160, -90, 0, 180, -45, -135, 10, 170]),
    },
  ],
  meca: [
    {
      id: 'manivelle', name: 'À bout de ressort', text: 'Dix jouets en mer, et leurs ressorts presque à plat. Cours de l’un à l’autre.', by: 'temps', best: [44, 58], limit: 170,
      reefs: 3, sky: { clear: true, rust: 1.25 }, fleet: () => fleet(['ferblanc', 'grenouille'], [1, 1, 1.5, 1.5, 2, 2, 2.5, 2.5, 3, 3], [-90, 180, 0, -45, -135, 25, 155, -70, -110, 5], { with: { spring: 0.55 } }),
    },
    {
      id: 'portillon', name: 'Le portillon', text: 'Un anneau de pignons tourne autour du port. Une seule ouverture, et elle tourne aussi.', by: 'temps', best: [40, 56], limit: 150,
      sky: { clear: true }, place: (n) => ring(n, 29.5, 20, 2.9, [240, 300], (x, y, r) => addGear(n, { x, y }, r)), fleet: () => fleet('ferblanc', [1, 2.5, 4], [180, 0, -90]),
    },
    {
      id: 'deratisation', name: 'La dératisation', text: 'Des souris mécaniques plein les roues. Brûles-en douze.', by: 'temps', best: [36, 50], limit: 150,
      goal: { event: 'brule', kind: 'souris', count: 12, label: 'souris' }, reefs: 4, sky: { clear: true }, waves: () => waves('souris', every(2.6, 40, 0.5)),
      fleet: () => fleet(['ferblanc', 'tortillard'], every(6.5, 24), every(97, 24, -90)), cap: 3,
    },
    {
      id: 'wagons', name: 'Le petit train', text: 'Chacun suit le fanal du précédent, mais chacun a son ressort. Mène la locomotive, et remonte les wagons.', by: 'lanternes',
      reefs: 5, fleet: () => [-90, 175, 5].flatMap((deg, k) => Array.from({ length: 5 }, (_, i) => ({ at: 1 + k * 24 + i * 1.7, type: i ? 'ferblanc' : 'tortillard', deg, train: true, head: !i }))),
    },
    {
      id: 'coucous', name: 'Midi pile', text: 'Tous les coucous sonnent à la fois. Tiens leurs portes fermées, ou brûle-les quand elles s’ouvrent.', by: 'lanternes',
      reefs: 3, waves: () => waves('coucou', [0.5, 0.5, 9, 18, 28, 38]), fleet: () => fleet(['ferblanc', 'grenouille', 'tortillard'], every(4.8, 12), [-90, 180, 0, -60, -120, 20, 160, -90, 0, 180, -45, -135]),
    },
  ],
};

export const DUELS = {
  cap: { best: [52, 68], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'roulement'] },
  glace: { best: [80, 105], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'roulement'] },
  feu: { best: [66, 88], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'ancre'] },
  ys: { best: [78, 105], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'almanach'] },
  ciel: { best: [80, 105], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'bruleur'] },
  sable: { best: [54, 72], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'soc'] },
  miroir: { best: [50, 68], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'tain'] },
  meca: { best: [52, 70], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'graisse'] },
  bout: { best: [85, 110], owned: ['lentille', 'lentille', 'meche', 'coque', 'vigie', 'filet'] },
};
const MASTERS = { cap: 'Léviathan', glace: 'Baleine blanche', feu: 'Tortue-volcan', ys: 'Ermite d’Ys', bout: 'Phare noir', ciel: 'Barbe-d’Orage', sable: 'Mille-Anneaux', miroir: 'Narcisse', meca: 'Minuit' };

export const TRIALS = Object.keys(LIST).flatMap((sea, k) => [
  ...LIST[sea],
  { id: `duel-${sea}`, name: `Duel : ${MASTERS[sea]}`, text: 'Un phare bien équipé, un maître, et une montre.', by: 'temps', limit: 300, duel: true, ...DUELS[sea] },
].map((t, i) => ({ keeper: 'rosalie', owned: [], lives: 3, ...t, sea, seed: 7001 + k * 100 + i })));
export const trialOf = (id) => TRIALS.find((t) => t.id === id);
export const trialsOf = (sea) => TRIALS.filter((t) => t.sea === sea);
export const TOP_STARS = TRIALS.length * 3;

// Le programme de la mer, au format d'une nuit ordinaire.
export function trialPlan(t) {
  if (t.duel && !t.drawn) return nightPlan(t.seed, 7, t.sea);
  const { salt, stars = false, tide = false, air = false, dry = false, glass = false, gears = false } = SEAS[t.sea];
  const sky = { ...WEATHER.calme, ...t.sky };
  return { sea: t.sea, night: 4, weather: 'calme', sky, salt, stars, tide, air, dry, glass, gears, roofs: 0, bells: 0, vents: 0, mires: 0, cracks: t.cracks ?? 0, pairs: 0, even: t.even ?? 0, ice: t.ice ?? 0, pools: 0, gates: 0, bombs: t.bombs ?? 0, reefs: t.reefs ?? 0, ships: 0, gap: 5, cap: t.cap ?? 99, types: {}, foes: {}, ...t.plan };
}

// Le temps retenu : celui de la montre, plus la peine de chaque naufrage.
export const clock = (n) => n.time + n.lost * PENALTY;

// Les étoiles que l'on aurait en s'arrêtant là. Zéro : l'épreuve est ratée.
export function starsNow(n) {
  const { trial } = n;
  if (n.lives <= 0) return 0;
  if (trial.by === 'lanternes') return n.lives;
  const t = clock(n);
  return t <= trial.best[0] ? 3 : t <= trial.best[1] ? 2 : 1;
}

// Où en est l'épreuve : 'gagne', 'rate', ou null si elle continue.
export function verdict(n) {
  const { trial } = n;
  if (trial.free) return null; // un petit jeu de « Chacun son quart » a sa propre montre
  if (trial.limit && n.time > trial.limit) return 'rate';
  if (trial.duel) return n.boss?.state === 'dead' && n.boss.t <= 0 ? 'gagne' : null;
  if (trial.goal) return n.tally >= trial.goal.count ? 'gagne' : null;
  if (n.remaining > 0 || n.ships.some((s) => s.ghost && s.state === 'sail')) return null;
  return n.saved >= (trial.least ?? 1) ? 'gagne' : 'rate';
}

// Les étoiles gagnées dans une mer, ou partout.
export const starsIn = (book, sea) => (sea ? trialsOf(sea) : TRIALS).reduce((sum, t) => sum + (book[t.id]?.stars ?? 0), 0);
export const duelOpen = (book, seas, sea) => gates.open || (seas[sea].won ?? 0) > 0 || (seas[sea].night ?? 0) >= 7 || starsIn(book, sea) >= DUEL_STARS;

// Note le résultat ; renvoie vrai s'il améliore l'ancien.
export function logTrial(book, trial, stars, value) {
  const old = book[trial.id];
  const better = !old || stars > old.stars || (stars === old.stars && trial.by === 'temps' && value < old.best);
  if (better) book[trial.id] = { stars, best: value };
  return better;
}

