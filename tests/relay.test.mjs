// « Chacun son quart » : le tirage des jeux, les classements, et chaque petit jeu joué jusqu'au bout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Night, STEP, boundsFor } from '../js/sim.js';
import { modsFrom } from '../js/upgrades.js';
import { KEEPERS } from '../js/keepers.js';
import { makeRng } from '../js/rng.js';
import { LONG, WIDE } from '../js/channel.js';
import { COATS, LENGTHS, MOST, crewFrom, cleanName, deal, doubled, floors, goalsOf, guess, invite, mark, newParty, newcomer, nextRound, orderOf, playerNow, prizes, ranking, readParty, readTops, roundOf, settle, soloCrew, standing, starsAt, starsInDrills, summit } from '../js/relay.js';
import { GAMES, HOLDS, LIVES, Turn, gameOf, trialFor } from '../js/relaygames.js';
import { ICONS } from '../js/icons.js';
import { SEAS } from '../js/seas.js';
import { complete } from '../js/save.js';
import { merge } from '../js/merge.js';
import { signs, towers } from '../js/relayui.js';
import { of } from '../js/text.js';

const crewOf = (n) => {
  const crew = [];
  while (crew.length < n) crew.push(newcomer(crew));
  return crew;
};
// Une soirée jouée d'avance : `scores[jeu][gardien]`.
const played = (scores) => {
  const party = newParty(crewOf(scores[0].length), scores.length, 3);
  party.marks = scores;
  party.round = scores.length - 1;
  party.turn = scores[0].length;
  return party;
};

function open(game, { seed = 77, aspect = 0.5, mods = modsFrom([], KEEPERS.rosalie) } = {}) {
  const more = { barre: { tale: 'barre', helm: { sea: game.sea }, bounds: { w: WIDE * 2, h: LONG, y: LONG / 2 } }, lamparo: { tale: 'lamparo', lamparo: { sea: game.sea }, bounds: boundsFor(aspect) } }[game.kind] ?? { trial: trialFor(game, seed), bounds: boundsFor(aspect) };
  mods.flashMax = 0;
  const night = new Night({ seed, night: 4, sea: game.sea, mods, lives: LIVES, maxLives: 0, flash: 0, ...more });
  return { night, turn: new Turn(game, night) };
}
// Joue jusqu'à la fin. `hand` renvoie où va la lumière.
function run(game, hand, options) {
  const { night, turn } = open(game, options);
  let t = 0;
  for (; t < 120; t += STEP) {
    night.step(STEP, turn.steer(night, { mate: {}, x: 0, y: 0, held: false, ...hand(night, turn) }, STEP));
    const done = turn.step(night, STEP);
    for (const e of night.takeEvents()) turn.hear(e, night);
    assert.equal(night.over, null, `${game.id} s’arrête tout seul`);
    if (done) break;
  }
  return { night, turn, t };
}

test('les jeux d’une soirée sont tous différents, et l’on change de mer', () => {
  for (let seed = 1; seed < 200; seed++) for (const count of LENGTHS) {
    const list = deal(count, makeRng(seed));
    assert.equal(new Set(list.map((g) => g.id)).size, count);
    assert.ok(gameOf(list[0].id).easy, 'on commence par un jeu facile');
    for (let i = 1; i < count; i++) assert.notEqual(list[i].sea, list[i - 1].sea);
    for (const g of list) assert.ok(SEAS[g.sea]);
  }
  // La revanche en propose d'autres, tant qu'il en reste.
  const first = deal(8, makeRng(4));
  const again = deal(8, makeRng(5), first.map((g) => g.id));
  assert.equal(again.filter((g) => first.some((k) => k.id === g.id)).length, 0);
});

test('chaque jeu a son dessin, sa consigne et son unité', () => {
  assert.equal(new Set(GAMES.map((g) => g.id)).size, GAMES.length);
  for (const g of GAMES) {
    assert.ok(ICONS[g.icon], `${g.id} : pas d’icône ${g.icon}`);
    assert.ok(g.text.length < 110, `${g.id} : consigne trop longue`);
    assert.equal(g.unit.length, 2);
    assert.ok(g.step || g.hear, `${g.id} ne compte rien`);
  }
});

test('chacun ouvre un jeu à son tour, et tout le monde passe', () => {
  const party = newParty(crewOf(4), 5, 9);
  const openers = [];
  do {
    openers.push(playerNow(party));
    const seen = new Set();
    let last = false;
    while (!last) {
      seen.add(playerNow(party));
      last = mark(party, 5);
    }
    assert.equal(seen.size, 4);
    assert.equal(ranking(party, party.round).length, 4);
  } while (nextRound(party));
  assert.deepEqual(openers, [0, 1, 2, 3, 0]);
  assert.deepEqual(orderOf(party, 1), [1, 2, 3, 0]);
});

test('le classement partage les étages entre ex æquo, et le dernier jeu compte double', () => {
  const party = played([[12, 7, 12, 0], [3, 9, 1, 2]]);
  assert.deepEqual(ranking(party, 0).map((r) => [r.who, r.place, r.gain]), [[0, 0, 4], [2, 0, 4], [1, 2, 2], [3, 3, 0]]);
  assert.ok(doubled(party, 1) && !doubled(party, 0));
  assert.deepEqual(ranking(party, 1).map((r) => r.gain), [8, 6, 4, 2]);
  assert.deepEqual(floors(party), [10, 10, 6, 4]);
  assert.deepEqual(floors(party, 1), [4, 2, 4, 0]);
  assert.deepEqual(standing(party).map((r) => r.place), [0, 0, 2, 3]);
  assert.ok(Math.max(...floors(party)) <= summit(party));
});

test('en cours de jeu, seuls ceux qui ont joué sont classés, même après un rechargement', () => {
  const party = newParty(crewOf(3), 3, 2);
  mark(party, 4);
  const again = readParty(JSON.parse(JSON.stringify(party)));
  assert.deepEqual(ranking(again, 0).map((r) => r.who), [0]);
  assert.equal(playerNow(again), 1);
  assert.deepEqual(roundOf(again).game, roundOf(party).game);
});

test('une soirée abîmée est oubliée', () => {
  const good = newParty(crewOf(2), 3, 2);
  assert.ok(readParty(good));
  for (const bad of [null, {}, { ...good, crew: [] }, { ...good, games: [{ id: 'rien', seed: 1 }] }, { ...good, round: 9 }, { ...good, marks: [[1]] }, { ...good, turn: 'x' }]) assert.equal(readParty(bad), null);
});

test('à la fin, chacun a son prix, une seule fois, et le vainqueur a le sien', () => {
  for (const scores of [[[9, 1, 4], [8, 2, 3], [1, 9, 4]], [[1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1], [1, 1, 1, 1, 1, 9]], [[5, 5], [5, 5], [5, 5]]]) {
    const party = played(scores);
    const winners = standing(party).filter((r) => r.place === 0).map((r) => r.who);
    const list = prizes(party);
    assert.equal(list.length, party.crew.length - winners.length);
    assert.equal(new Set(list.map((p) => p.who)).size, list.length);
    if (scores.length > 2 && scores[0].length === 6) assert.ok(new Set(list.map((p) => p.text)).size > 3, 'des prix variés');
    for (const p of list) {
      assert.ok(!winners.includes(p.who));
      assert.ok(ICONS[p.icon], p.icon);
    }
  }
});

test('le tour du Bosco, d’Anaïs et de Léa', () => {
  assert.deepEqual(['Le Bosco', 'La Vigie', 'Anaïs', 'Léa', 'Les Cousins', 'Émile', 'Yves'].map(of), ['du Bosco', 'de La Vigie', 'd’Anaïs', 'de Léa', 'des Cousins', 'd’Émile', 'd’Yves']);
});

test('l’équipage gardé est remis en ordre', () => {
  assert.equal(crewFrom(null).length, 2);
  const crew = crewFrom([{ name: '  <b>Léa</b> et compagnie', coat: 2 }, { name: 'Tom', coat: 2, small: 1 }, { coat: 44 }, ...Array(9).fill({})]);
  assert.equal(crew.length, MOST);
  assert.equal(new Set(crew.map((p) => p.coat)).size, MOST, 'chacun sa couleur');
  assert.ok(crew.every((p) => COATS[p.coat]));
  assert.ok(!/[<>&"]/.test(crew[0].name) && crew[0].name.length <= 12);
  assert.equal(crew[1].small, true);
  assert.equal(cleanName('Zoé & Max'), 'Zoé Max');
});

test('chaque petit jeu dure ce qu’il dit et se compte, écran debout ou couché', () => {
  for (const game of GAMES) for (const aspect of [0.5, 1.9]) {
    // La lumière fait le tour de l'île, une main posée : de quoi marquer un peu partout.
    const { turn, t } = run(game, (n) => (game.id === 'compte' ? { held: n.time % 5 > 1, x: 20, y: -20 } : { held: true, x: Math.cos(n.time * 1.3) * 38, y: Math.sin(n.time * 1.3) * 38, flash: n.inside > 0 }), { aspect });
    assert.ok(t <= (game.time ?? 30) + 0.1, `${game.id} dure ${t} s`);
    assert.ok(turn.score >= 0 && Number.isInteger(turn.score));
  }
});

test('la nuit est la même pour tout le monde', () => {
  for (const id of ['pointe', 'degel', 'glacons', 'suivre', 'pirates']) {
    const [a, b] = [open(gameOf(id)), open(gameOf(id))];
    for (const { night, turn } of [a, b]) for (let i = 0; i < 300; i++) {
      night.step(STEP, { mate: {}, x: 0, y: -30, held: false });
      turn.step(night, STEP);
    }
    const spots = ({ night }) => [...night.ships, ...night.foes, ...night.ice].map((o) => [o.x.toFixed(3), o.y.toFixed(3)]);
    assert.deepEqual(spots(a), spots(b), id);
    assert.ok(spots(a).length > 0, id);
  }
});

test('le carillon s’allonge quand on le rejoue juste, et recommence sur une fausse note', () => {
  const game = gameOf('carillon');
  const play = (wrong) => run(game, (n, turn) => {
    if (turn.act !== 'joue') return { held: false, x: 0, y: -30 };
    const o = n.bells[(turn.song[turn.at] + (wrong ? 1 : 0)) % 4];
    return { held: true, x: o.x, y: o.y };
  });
  const good = play(false);
  assert.ok(good.turn.size >= 5, `${good.turn.size} notes`);
  assert.equal(good.turn.score, good.turn.at * (good.turn.act === 'joue') + (good.turn.size * (good.turn.size - 1)) / 2 - 1);
  const bad = play(true);
  assert.equal(bad.turn.score, 0);
  assert.equal(bad.turn.size, 2);
  // Deux notes de suite ne sont jamais la même : la lumière n'aurait pas à bouger.
  assert.ok(good.turn.song.every((k, i, all) => k !== all[i - 1]));
});

test('dans sa tête : un compte juste vaut dix points, et l’on attend que la main se lève', () => {
  const game = gameOf('compte');
  const exact = run(game, (n, turn) => ({ held: turn.rest <= 0 && turn.held < (HOLDS[turn.round] ?? 0), x: 20, y: -20 }));
  assert.equal(exact.turn.score, 30);
  assert.ok(exact.t < 20, 'la fin n’attend pas la minute');
  const stuck = run(game, () => ({ held: true, x: 20, y: -20 }));
  assert.equal(stuck.turn.tries.length <= 1, true);
  const late = run(game, (n, turn) => ({ held: turn.rest <= 0 && turn.held < (HOLDS[turn.round] ?? 0) + 1.05, x: 20, y: -20 }));
  assert.equal(late.turn.score, 15);
});

test('« Petit » aide vraiment', () => {
  const small = () => Object.assign(modsFrom([], KEEPERS.rosalie), { spot: 1.35, burn: 1.4, pace: 0.88 });
  const chase = (n) => {
    const s = n.ships.find((k) => k.frozen > 0) ?? n.ice[0];
    return s ? { held: true, x: s.x + 8, y: s.y } : { held: false };
  };
  let [a, b] = [0, 0];
  for (const id of ['degel', 'glacons']) for (const seed of [1, 2, 3]) {
    a += run(gameOf(id), chase, { seed }).turn.score;
    b += run(gameOf(id), chase, { seed, mods: small() }).turn.score;
  }
  assert.ok(b > a * 1.1, `${b} contre ${a}`);
});

test('seul contre les gardiens : ils jouent sans toucher au téléphone', () => {
  const party = newParty(soloCrew(), 5, 12);
  let turns = 0;
  do {
    settle(party);
    while (party.turn < party.crew.length) {
      assert.equal(playerNow(party), 0, 'on ne passe la main qu’à quelqu’un');
      mark(party, 9);
      turns++;
      settle(party);
    }
    assert.equal(ranking(party, party.round).length, 4);
  } while (nextRound(party));
  assert.equal(turns, 5);
  assert.deepEqual(readParty(JSON.parse(JSON.stringify({ ...party, round: 4 }))).crew, party.crew);
  // Rejouer le même tour ne change pas leur compte.
  const again = newParty(soloCrew(), 5, 12);
  settle(again);
  assert.equal(again.marks[0]?.[0] ?? null, null);
  assert.equal(guess(again, 1), guess(again, 1));
});

test('un invité en feu fait mieux qu’un invité en sieste, sur tous les jeux', () => {
  for (const game of GAMES) {
    const [low, high] = game.par;
    assert.ok(high > low, game.id);
    const mean = (form) => {
      let sum = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const crew = [newcomer([])];
        crew.push({ ...invite(crew, 'nour'), form });
        const party = { ...newParty(crew, 3, 1), games: [{ id: game.id, sea: game.sea, seed }] };
        const score = guess(party, 1);
        assert.ok(score >= 0 && Number.isInteger(score) && score <= (game.top ?? 1e9));
        sum += score;
      }
      return sum / 200;
    };
    const [a, b, c] = [1, 2, 3].map(mean);
    assert.ok(a < b && b < c, `${game.id} : ${a}, ${b}, ${c}`);
  }
});

test('un équipage garde toujours quelqu’un pour tenir le téléphone', () => {
  const crew = crewFrom([{ mate: 'nour', form: 3 }, { mate: 'corbin', form: 9 }, { mate: 'personne' }]);
  assert.deepEqual([crew[1].name, crew[1].form, crew[2].mate], ['Corbin', 2, undefined]);
  assert.ok(!crewFrom([{ mate: 'nour', form: 1 }, { mate: 'yse', form: 1 }])[0].mate);
});

// Un toucher bref, de temps en temps.
const tap = (n, every) => n.time % every < STEP;

test('au bon moment : un toucher sur la bouée, et la lampe repart dans l’autre sens', () => {
  const game = gameOf('manege');
  const ways = [];
  const sharp = run(game, (n, turn) => {
    if (ways.at(-1) !== turn.way) ways.push(turn.way);
    return { flash: Math.hypot(n.beam.x - turn.mark.x, n.beam.y - turn.mark.y) < 4 };
  });
  assert.ok(sharp.turn.score >= 20, `${sharp.turn.score}`);
  assert.equal(ways.length, sharp.turn.score + 1);
  // Taper n'importe quand ne rapporte rien, garder le doigt posé non plus.
  assert.ok(run(game, (n) => ({ flash: tap(n, 0.3) })).turn.score < 5);
  assert.equal(run(game, () => ({ held: true })).turn.score, 0);
});

test('extinction des feux : on retrouve de mémoire, et deux erreurs les rallument', () => {
  const game = gameOf('memoire');
  const good = run(game, (n, turn) => {
    const o = turn.fires.find((k) => !k.found);
    return turn.act === 'cherche' && o ? { flash: tap(n, 0.5), x: o.x, y: o.y } : {};
  });
  assert.ok(good.turn.score >= 18 && good.turn.size >= 7, `${good.turn.score} feux, ${good.turn.size}`);
  let again = 0;
  const lost = run(game, (n, turn) => {
    if (turn.act === 'montre' && turn.was === 'cherche') again++;
    turn.was = turn.act;
    return { flash: tap(n, 0.5), x: 0, y: 0 };
  });
  assert.equal(lost.turn.score, 0);
  assert.ok(again > 4, `${again}`);
});

test('cherche l’intrus : il est toujours seul de son espèce, ou seul à contre-sens', () => {
  const game = gameOf('intrus');
  const seen = new Set();
  const good = run(game, (n, turn) => {
    const [odd, ...rest] = turn.fleet;
    const apart = rest.every((s) => s.type !== odd.type) || rest.every((s) => Math.cos(s.h - odd.h) < -0.9);
    assert.ok(apart, `manche ${turn.round}`);
    assert.ok(new Set(rest.map((s) => s.type)).size === 1);
    seen.add(turn.round);
    return { flash: tap(n, 1), x: odd.x, y: odd.y };
  });
  assert.ok(good.turn.score >= 25 && seen.size >= 25, `${good.turn.score}`);
  assert.equal(run(game, (n, turn) => ({ flash: tap(n, 1), x: turn.fleet[1].x, y: turn.fleet[1].y })).turn.score, 0);
});

test('trente secondes : trois étoiles par jeu, et des records qui se retrouvent d’un appareil à l’autre', () => {
  for (const game of GAMES) {
    const goals = goalsOf(game);
    assert.ok(goals[0] < goals[1] && goals[1] < goals[2] && goals[2] <= (game.top ?? Infinity), game.id);
    assert.deepEqual([0, ...goals].map((score) => starsAt(game, score)), [0, 1, 2, 3], game.id);
  }
  assert.equal(starsInDrills(Object.fromEntries(GAMES.map((g) => [g.id, 1e4]))), GAMES.length * 3);
  assert.deepEqual(readTops({ pointe: 12.4, faux: -3, compte: 'x', autre: 9 }), { pointe: 12 });
  assert.deepEqual(readTops(null), {});
  const [here, there] = [{ relais: { tops: { pointe: 9, faux: 4 } } }, { relais: { tops: { pointe: 12 } }, at: 5 }];
  assert.deepEqual(merge(here, there, {}).relais.tops, { pointe: 12, faux: 4 });
  assert.deepEqual(complete({ relais: { crew: [], nights: 2 } }).relais.tops, {});
});

test('les phares se dessinent avec leurs noms à l’écran, et sans un mot pour l’affiche', () => {
  const party = played([[9, 7, 12, 3, 5, 0], [1, 2, 3, 4, 5, 6], [3, 3, 9, 9, 2, 1]]);
  party.crew[2].name = 'Zoé & Léo';
  const now = floors(party);
  const page = towers(party, now, { won: [2] });
  assert.ok(page.includes('Zoé &amp; Léo') && page.includes('class="etages"') && page.includes('class="eventail"'));
  const art = towers(party, now, { won: [2], bare: 18 });
  assert.ok(!art.includes('<text') && art.includes('viewBox="-18 -14 396 270"') && art.includes('xmlns='));
  assert.ok(!page.includes('NaN') && !art.includes('NaN'));
  // Plus on a d'étages, plus le compte s'écrit haut ; les noms voisins ne se touchent pas.
  assert.ok(signs(party, 0, 9).count < signs(party, 0, 2).count);
  assert.notEqual(signs(party, 0, 0).name, signs(party, 1, 0).name);
});
