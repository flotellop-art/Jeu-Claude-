// Assemble le jeu : boucle, commandes, enchaînement des nuits.
import { Night, STEP, PORT, boundsFor, MAX_LIVES } from './sim.js';
import { World } from './scene.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';
import { WONDERS, modsFrom, offer, byId } from './upgrades.js';
import { SPECIAL_IDS } from './specials.js';
import { SURPRISES, SURPRISE_IDS, kindOf, sayOf, surpriseFor } from './surprises.js';
import { copy, dayAfter, mark, shareText } from './share.js';
import { christen, enter, hullName, isRegular } from './fleet.js';
import { seeWish, wishFor } from './wishes.js';
import { TOP_WIND, WINDS, openWind, windLives, windMods, windName, windTwist } from './winds.js';
import { DEALS, USUAL, answer, settle, twistOf, visitFor } from './visitors.js';
import { TALE, taleEarned, taleOpen } from './epilogue.js';
import { FAMILY, MOVED, familyEarned, familyOpen } from './family.js';
import { SONGS, SONG_IDS, songOf } from './songs.js';
import { LEVELS, gradeOf, logSong, slide } from './veillee.js';
import { CALLS } from './helm.js';
import { BLAZE, HORN, atHelm, makeHelm } from './crossing.js';
import { BREAD, WINCH, makeLamparo } from './fishing.js';
import { GREAT_HORN, makeFogWatch } from './fogwatch.js';
import { settleDown } from './familyview.js';
import { mount } from './photo.js';
import { RUSH_FAST, logRush, newRush, rushOffer, rushOpen, rushStage } from './rush.js';
import { MEETING_IDS } from './meetings.js';
import { FINDS, STOPS, settleMeeting, ahead, chartOf, has, landed, litStops, logTour, newTour, phase, sail, stopOf, stopSeed, take, tourLives, tourMods, tourOffer, tourOpen, tourSeas, tourTwist, work } from './tour.js';
import { nightPlan } from './nights.js';
import { NightLog } from './nightlog.js';
import { Reel } from './reel.js';
import { NightChart, showTime } from './nightchart.js';
import { keeperOf } from './postcard.js';
import { MASTERS } from './bestiary.js';
import { TRIALS, clock, duelOpen, logTrial, PENALTY, starsIn, starsNow, trialOf } from './trials.js';
import { lower } from './text.js';
import { SEA_IDS, FIRST_SEAS, WEATHER, gates, isOpen, hazards, LAST_NIGHT } from './seas.js';
import { adopt, complete, load, onChange, save, saved, slim } from './save.js';
import { Cloud } from './cloud.js';
import { canCarry, pack, unpack } from './transfer.js';
import { makeStrolls } from './strolls.js';
import { makeFacade } from './ravalement.js';
import { makeAtelier } from './atelier.js';
import { makeBoite } from './boite.js';
import { makeRadio } from './radio.js';
import { makeOutlook } from './outlook.js';
import { makeCredits } from './credits.js';
import { makeGlobe } from './globe.js';
import { makeSafari } from './snaps.js';
import { makeSeek } from './seekplay.js';
import { makeFray } from './frayplay.js';
import { makeFolk } from './folkplay.js';
import { Ground } from './ground.js';
import { parcelOf } from './parcel.js';
import { makeStargazer } from './stargazer.js';
import { makeAwake } from './awake.js';
import { makeRivals } from './rivals.js';
import { makeRelay } from './relayplay.js';
import { raceOf } from './ghost.js';
import { ODDITIES, newsOf } from './gazette.js';
import { light, makePress } from './press.js';
import { makeFilm } from './film.js';
import { FEATS, Tracker } from './feats.js';
import { KEEPERS, KEEPER_IDS, hired, unlocked } from './keepers.js';
import { artChosen, artOpen } from './arts.js';
import { makeArts } from './artui.js';
import { portrait } from './portraits.js';
import { LETTERS } from './letters.js';
import { builtFor, GOALS } from './village.js';
import { isEve } from './noel.js';
import { decorFor, feastOn } from './feasts.js';
import { freshPaints, swatch } from './paint.js';
import { current, freshPages } from './almanac.js';
import { closeDay } from './today.js';
import { contentsFor } from './contents.js';
import { Tuner } from './quality.js';
import { Haptics } from './haptics.js';
import { Pads, SPEED } from './gamepad.js';
import { Captions } from './captions.js';
import { canInstall, goOffline, install } from './offline.js';

const canvas = document.getElementById('mer');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const haptics = new Haptics();
const pads = new Pads();
const grip = new Haptics((pulse) => pads.rumble(pulse)); // les mêmes vibrations, dans la manette
const captions = new Captions();
// `mate` : la lumière du second gardien, quand on joue à deux.
const input = { x: 0, y: 40, held: false, flash: false, mate: { x: 0, y: -40, held: false, flash: false } };
const pointer = { id: null, x: 0, y: 0, touch: matchMedia('(pointer: coarse)').matches, keys: new Set(), byKeys: false };
// Qui tient quelle lumière : au doigt, chacun prend la plus proche ; sur ordinateur, la souris et le clavier se partagent.
const seats = [pointer, { id: null, x: 0, y: 0, byKeys: false }];
const lights = [input, input.mate];
const duo = () => mode === 'nuit' && !!run?.duo;
const paired = () => mode === 'nuit' && !!run?.helm?.pair; // à quatre mains : la barre, puis la lumière

let world;
let ui;
let sound;
let run = null; // partie en cours
let night = null;
let mode = 'titre'; // titre, nuit, pause, aube, fin
let back = 'titre'; // écran où revenir depuis l'aide
let parcel = null; // partie venue d'un autre appareil, pas encore acceptée
let wait = 0; // attente avant la nuit, le temps de lire l'annonce
let endWait = 0;
let morning = 0; // secondes d'aube avant la dernière lettre
let lesson = 0;
let pulse = 0;
let tuner = null;
let tracker = null;
let wish = null; // vœu du port pour cette nuit
let newFeats = []; // exploits débloqués cette nuit
let log = null; // le journal de la dernière nuit jouée, dont on tire la carte
let reel = null; // la bobine de la même nuit, dont on tire le film
let crews = new Map(); // navires de la nuit : id, vers { name, hull, read } ; `hull` est ce qu'on lit sur la coque
let captain = null; // nouvel habitué du port, qui laisse un mot à l'aube
let newLetter = null; // lettre repêchée cette nuit : { sea, i }
let ending = null; // dernier écran de fin, pour y revenir après une visite de l'île
let leaf = 'carnet'; // l'écran d'où l'on a ouvert l'almanach
let retry = false; // la même épreuve vient d'être jouée : on passe la consigne

// --- Partie ------------------------------------------------------------------

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Le défi du jour tire sa graine de la date : même mer, mêmes nuits et mêmes choix à chaque essai.
const daySeed = (day) => Math.imul(Number(day.replaceAll('-', '')), 2654435761) >>> 0;
const daySea = (day) => FIRST_SEAS[(daySeed(day) >>> 8) % FIRST_SEAS.length];
const dayKeeper = (day) => KEEPER_IDS[(daySeed(day) >>> 13) % KEEPER_IDS.length];
const showTitle = () => {
  ui.title(saved(), today(), isEve() ? 'Veille de Noël. Laisse la lampe allumée.' : feastOn()?.motto || (saved().tale ? 'Ils dorment. Laisse la lampe allumée.' : ''), world.noel);
  world.lampAt = ui.clearing();
};

function newRun({ night = 1, day = '', duo: two = false, force = 0 } = {}) {
  const seed = day ? daySeed(day) : (Math.random() * 2 ** 32) >>> 0;
  if (day) saved().sea = daySea(day);
  saved().totals.runs += 1;
  const keeper = day ? dayKeeper(day) : saved().keeper;
  run = { seed, sea: saved().sea, keeper, art: !day && artChosen(keeper, saved()), day, duo: two, force, night, lives: windLives(maxLives(keeper), force), combo: 0, flash: 1, score: 0, owned: [], tokens: 0, trail: [], stats: { saved: 0, lost: 0, kills: 0 }, won: false, dawn: null };
}

const maxLives = (keeper) => KEEPERS[keeper].lives ?? MAX_LIVES;
const lanterns = () => tourLives(windLives(maxLives(run.keeper), run.force ?? 0), run);

// Le décor de fête : celui du jour, ou celui qu'on a choisi. En décembre, l'enseigne annonce déjà l'année neuve.
function dressUp() {
  const now = new Date();
  world.festive.set(decorFor(saved().paint.decor, now)?.id ?? '', now.getFullYear() + (now.getMonth() === 11 ? 1 : 0));
}

// Constructions debout dans chaque mer.
const villages = () => Object.fromEntries(SEA_IDS.map((id) => [id, builtFor(saved().seas[id].saved)]));

// Records et partie en cours de la mer où l'on joue. À deux, en Grande Veille ou en Tournée, ils sont à part.
const record = () => (run.tour ? saved().tour : run.rush ? saved().rush : run.duo ? saved().duo : saved().seas[run.sea]);

// La veille sans fin commence à l'aube de la dernière nuit, avec trois améliorations au choix.
function newWatch() {
  newRun({ night: LAST_NIGHT });
  run.won = true;
  run.dawn = { kit: 3 };
  world.setSea(run.sea);
  world.dawnGoal = 1;
  showDawn();
}

// La musique, elle, garde son allure.
const unhurried = () => saved().settings.tranquille && !run.concert;

// En mer tranquille, le temps ralentit mais la lentille garde sa vitesse, et les points comptent moitié moins.
function mods() {
  const m = modsFrom(run.owned, KEEPERS[run.keeper]);
  if (run.tour) tourMods(m, run);
  if (run.relay) relay.mods(m);
  else if (run.helm) m.flashMax = CALLS;
  else if (run.tale) m.flashMax = 0; // pas de pouvoir, la dernière nuit : seulement la lumière
  twistOf(run)?.mods?.(m);
  windMods(m, run.force ?? 0);
  if (unhurried()) [m.swing, m.score] = [m.swing / 0.72, m.score / 2];
  return m;
}

const moreLetters = (sea) => (saved().letters[sea] ?? 0) < LETTERS[sea].list.length;

// Ce qui ouvre toute nuit, d'une partie comme d'une épreuve.
// L'imprévu de la nuit. Le défi du jour est le même pour tous : il ne regarde pas ce que tu as déjà vu.
const surprise = (seed, night) => surpriseFor(seed, night, run.sea, run.day ? null : saved().seen);

function openSea(more) {
  world.hour = 0;
  world.resize();
  // En Tournée, chaque étape a son phare, et chaque phare sa robe.
  world.setPaint(run.tour ? { ...saved().paint, coat: stopOf(run).coat } : saved().paint);
  const options = { ...run, mods: mods(), bounds: boundsFor(world.playAspect()), ...more };
  reel = new Reel(options);
  night = new Night(options);
  if (run.relay) relay.seat(night);
  world.beginNight(night);
  log = new NightLog(night);
  tracker = null;
  wish = null;
  newFeats = [];
  crews = new Map();
  captain = null;
  newLetter = null;
  world.viewGoal = 1;
  mode = 'nuit';
  endWait = 0;
  input.flash = input.mate.flash = input.push = input.loose = false;
  ui.hide();
  ui.quiet();
  ui.last = {};
  ui.power(night.helm?.pair ? BLAZE : night.helm ? HORN : night.lamparo ? (night.lamparo.known ? BREAD : WINCH) : night.fog ? GREAT_HORN : night.keeper, night.maxLives);
  Object.assign(seats[1], { id: null, byKeys: false, x: world.w / 2, y: world.h * 0.42 });
  input.mate.held = paired() && !pointer.touch;
  ui.hud(true);
  captions.clear();
  ui.wish(null);
  ui.updateHud(night, run.score);
}

// Une épreuve : sa mer, son gardien et sa règle, sans rien garder de la partie en cours.
// `which` : l'identifiant d'une épreuve, ou une mer dessinée à l'atelier.
function beginTrial(which) {
  const trial = trialOf(which) ?? which;
  const again = (run?.drawn ?? run?.trial) === which && retry;
  retry = true;
  run = { trial: trial.id, drawn: trial.drawn ? trial : null, seed: trial.seed, sea: trial.sea, keeper: trial.keeper, night: trial.duel ? LAST_NIGHT : 4, lives: trial.lives, combo: 0, flash: 1, score: 0, owned: trial.owned, stats: { saved: 0, lost: 0, kills: 0 } };
  world.setSea(run.sea);
  openSea({ trial, maxLives: trial.lives });
  const rival = rivals.begin(trial);
  // Une lampe à huile ne brûle pas toute seule sous la souris.
  if (trial.oil) input.held = false;
  lesson = 0;
  wait = again ? 0.7 : Math.min(6, ui.trialIntro(trial, pointer.touch, rival) / 1000 - 0.8);
  sound.scene(night.plan.boss ? 'boss' : 'nuit', run.sea, night.plan.sky);
}

function finishTrial() {
  const { trial } = night;
  const { trials } = saved();
  const stars = night.over === 'aube' ? starsNow(night) : 0;
  if (trial.drawn) {
    const { lost, lives } = night;
    closeTrial(stars);
    return atelier.finish({ stars, lost, late: lives > 0 });
  }
  const value = Math.round(clock(night) * 10) / 10;
  const before = starsIn(trials);
  // Un défi peut venir d'une mer encore fermée : on le joue, sans rien gagner d'autre.
  const known = isOpen(trial.sea, saved().seas) && (!trial.duel || duelOpen(trials, saved().seas, trial.sea));
  const record = known && stars > 0 && logTrial(trials, trial, stars, value);
  const against = rivals.finish(night, { stars, calm: unhurried() });
  const total = starsIn(trials);
  if (total >= 24) unlockFeat('epreuves');
  if (total >= TRIALS.length * 3) unlockFeat('etoiles');
  findPaints();
  save();
  const list = TRIALS.filter((t) => isOpen(t.sea, saved().seas) && (!t.duel || duelOpen(trials, saved().seas, t.sea)));
  const next = list[(list.indexOf(trial) + 1) % list.length];
  const { lost, lives } = night;
  closeTrial(stars);
  ui.trialEnd({ trial, stars, value, lost, record: record && total > before, faster: record && total === before, best: trials[trial.id], next, feats: newFeats, late: lives > 0, against });
}
function closeTrial(stars) {
  mode = 'fin';
  world.viewGoal = 0;
  ui.quiet();
  ui.hud(false);
  sound.scene(stars ? 'gagne' : 'perdu', run.sea);
  night = null;
  world.clear();
}

// La Grande Veille : on passe d'une mer à l'autre, derrière un fondu.
function beginStage() {
  run.dawn = null;
  record().run = structuredClone(run);
  save();
  world.setSea(run.sea);
  canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 900);
  openSea({ maxLives: lanterns() });
  tracker = new Tracker(night);
  lesson = 0;
  wait = Math.min(5, ui.stageIntro(run.stage, night.plan.boss) / 1000 - 0.8);
  sound.scene('boss', run.sea, night.plan.sky);
}

function finishStage() {
  const data = saved();
  const built = raise();
  const split = night.time;
  const end = rushStage(run, night);
  gather();
  for (const k of ['saved', 'kills', 'rescued']) data.totals[k] += night[k];
  ui.quiet();
  ui.hud(false);
  if (end === 'suite') {
    world.dawnGoal = 1;
    run.dawn = { split, built };
    return showDawn();
  }
  const won = end === 'gagne';
  const first = won && !data.rush.won;
  const best = logRush(data.rush, run);
  data.rush.run = null;
  if (won) unlockFeat('rush');
  if (won && run.time < RUSH_FAST) unlockFeat('eclair');
  world.vane = data.rush.won > 0;
  findPaints();
  press.print(run, won, { kind: 'rush', night: run.stage, time: run.time });
  save();
  mode = 'fin';
  world.viewGoal = 0;
  if (won) world.dawnGoal = 1;
  sound.scene(won ? 'gagne' : 'perdu', run.sea);
  ui.rushEnd({ won, first, best, run, book: data.rush, built, feats: newFeats });
  night = null;
  world.clear();
}

// La nuit du retour, quand les cinq maîtres sont vaincus, et la photo de famille, quand les neuf le sont.
// Rien ne s'y perd, donc rien ne s'y garde.
function beginTale(which = 'retour') {
  if (!(which === 'famille' ? familyOpen : taleOpen)(saved().seas)) return;
  snapshot = null;
  run = { tale: which, seed: which === 'famille' ? Date.now() % 100000 : 24, sea: 'cap', keeper: 'rosalie', night: LAST_NIGHT, lives: MAX_LIVES, combo: 0, flash: 0, score: 0, owned: [] };
  world.setSea(run.sea);
  canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 1400);
  ui.taleHud(which === 'famille' ? FAMILY : TALE);
  openSea();
  lesson = 0;
  wait = Math.min(6, ui.taleIntro() / 1000 - 0.8);
  sound.scene('nuit', run.sea, { ...night.plan.sky, gala: 'retour' });
}


// Le déclic : la même mer, vue du quai, sans les repères du jeu.
let snapshot = null; // la photo de cette nuit : { src, canvas, words }
function takeFamily(still) {
  const tall = world.h > world.w;
  const [w, h] = tall ? [1200, 1200] : [1600, 1000];
  settleDown(world);
  const photo = world.portrait(night, w, h, { x: 0, z: 1, eye: 6, wide: tall ? 92 : 116, tall: 50 }, { yaw: 0, elev: tall ? 0.5 : 0.42 });
  const words = night.tale.moved.map((type) => MOVED[type]);
  const mine = (snapshot = { words });
  mount(photo, '31 décembre').then((canvas) => {
    Object.assign(mine, { canvas, src: canvas.toDataURL('image/jpeg', 0.9) });
    ui.polaroid(mine.src);
  });
  const book = saved().family;
  book.best = Math.max(book.best, still);
  if (still === 8) unlockFeat('immobiles');
}

// La Veillée : un air, une lanterne par note. `it` : un air du carnet, ou un air de la boîte à musique.
function beginSong(it, level = saved().settings.allure) {
  const song = songOf(it);
  if (!song || !isOpen(song.sea, saved().seas)) return;
  const known = saved().seen.veillee;
  run = { tale: 'chant', concert: { song: it, level }, seed: 7, sea: song.sea, keeper: 'rosalie', night: LAST_NIGHT, lives: MAX_LIVES, combo: 0, flash: 0, score: 0, owned: [] };
  world.setSea(run.sea);
  world.visit = null;
  world.candid = false;
  canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 900);
  const rule = `Suis le feu follet : pose ta lumière sur la même lanterne que lui, en même temps que lui.${pointer.touch ? '' : '<br>À la souris, ou avec les flèches gauche et droite.'}`;
  ui.taleHud({ name: song.name, text: known ? `${song.words}<br><i>${song.by}</i>` : rule });
  openSea();
  lesson = 0;
  scolded = -9;
  input.s = undefined; // la place de la lumière sur le clavier de lanternes
  wait = Math.min(4.5, ui.taleIntro(known ? 3400 : 5200) / 1000 - 0.5);
  sound.scene('chant', run.sea, night.plan.sky);
}

function finishSong() {
  const { song: it, level } = run.concert;
  const { songs, seen } = saved();
  const { tale: { share, juste, presque, best: chain }, notes } = night;
  const song = songOf(it);
  const stars = gradeOf(share);
  let [best, record, next] = [0, false];
  if (song.own) boite.finish({ level, stars, part: Math.floor(share * 100 + 1e-6) });
  else {
    best = songs[it]?.[`${level}Part`] ?? 0;
    record = logSong(songs, it, level, share) && best > 0;
    if (stars) unlockFeat('chandelle');
    if (level === 'vif' && chain === notes.length) unlockFeat('unisson');
    if (SONG_IDS.every((k) => songs[k]?.doux || songs[k]?.vif)) unlockFeat('repertoire');
    next = SONG_IDS.slice(SONG_IDS.indexOf(it) + 1).find((k) => isOpen(SONGS[k].sea, saved().seas));
  }
  seen.veillee = true;
  findPaints();
  save();
  mode = 'fin';
  world.visit = null;
  world.candid = false;
  world.viewGoal = 0;
  ui.quiet();
  ui.hud(false);
  ui.taleHud();
  sound.scene(stars ? 'gagne' : 'titre', run.sea);
  ui.songEnd({ song, mine: boite.mine, level, share, stars, juste, presque, chain, count: notes.length, record, best, next, feats: newFeats });
  night = null;
  world.clear();
}

// Tout le monde salue : la caméra descend au ras de l'eau, et l'air s'envole, note par note.
function takeBow() {
  world.candid = true;
  world.startShow(() => ({ x: 0, z: 0, eye: 21, wide: world.h > world.w ? 78 : 128, tall: 64 }), { yaw: 0, elev: 0.17 }, true);
  world.visit.bare = true;
}

function finishTale() {
  const data = saved();
  world.visit = null;
  world.candid = false;
  if (run.tale === 'famille') {
    data.family.won += 1;
    unlockFeat('famille');
  } else {
    data.tale += 1;
    unlockFeat('retour');
  }
  findPaints();
  save();
  mode = 'fin';
  ui.quiet();
  ui.hud(false);
  ui.taleHud();
  world.viewGoal = 0;
  world.dawnGoal = 1;
  night = null;
  world.clear();
  world.nap = saved().tale || saved().family.won ? 'tous' : '';
  world.kin = saved().family.won > 0;
  // Le temps de regarder tout le monde dormir au petit jour.
  morning = 5;
}

async function showFamily({ feats }) {
  const keep = snapshot?.canvas && (await keeperOf(snapshot.canvas, 'photo-de-famille.jpg').catch(() => null));
  ui.familyEnd({ src: snapshot?.src, words: snapshot?.words ?? [], keep, feats });
}

function beginNight() {
  run.dawn = null;
  record().run = structuredClone(run);
  save();
  // La toute première partie laisse venir les choses une à une : ni bouteille ni traîneau la première nuit, pas de vœu la deuxième.
  const rookie = saved().totals.runs <= 1 && !run.day && !run.duo;
  openSea({ letter: moreLetters(run.sea) && !(rookie && run.night === 1), noel: world.noel && !run.day && !(rookie && run.night === 1), odd: rookie && run.night < 3 ? null : surprise(run.seed, run.night), twist: windTwist(twistOf(run), run.force ?? 0), maxLives: lanterns() });
  curtain({ wishless: rookie && run.night < 3, wind: run.night === 1 && run.force ? `${windName(run.force)}.</b> ${WINDS[run.force - 1].text}` : '' });
  if (run.duo && run.night === 1) lesson = 9;
  else lesson = run.night === 1 && (run.sea === 'cap' || saved().totals.saved === 0) ? 1 : 0;
}

// Le vœu du port, l'annonce des dangers nouveaux et la musique, au début d'une nuit.
function curtain({ wishless, ...intro }) {
  tracker = new Tracker(night);
  wish = wishless ? null : wishFor(run.tour ? stopSeed(run) : run.seed, night, run.wish);
  run.wish = wish?.id;
  ui.wish(wish);
  const { plan } = night;
  // Une nouveauté la première nuit, deux ensuite : le reste attendra la prochaine.
  const threats = [plan.boss, ...Object.keys(plan.foes), ...hazards(plan, plan)].filter(Boolean);
  const fresh = threats.filter((f) => !saved().seen[f]).slice(0, night.night === 1 ? 1 : 2);
  for (const f of fresh) saved().seen[f] = true;
  wait = ui.nightIntro(night, fresh, { note: twistOf(run)?.note, touch: pointer.touch, ...intro }) / 1000 - 0.8;
  if (wish && !saved().seen.voeu) {
    saved().seen.voeu = true;
    ui.hint('Chaque nuit, le port fait un vœu. Exauce-le : à l’aube, tu pourras changer les cartes.', wait * 1000 + 5000);
  }
  sound.scene(plan.boss ? 'boss' : 'nuit', plan.sea, { ...plan.sky, gala: plan.special });
}

// Ce que la Gazette retiendra de cette nuit.
function gather() {
  (run.news ??= []).push(newsOf(night, log.ships, (id) => crews.get(id)?.hull, run.guest, run.oddity));
  run.guest = run.oddity = '';
}

function finishNight() {
  run.score += night.score;
  run.lives = night.lives;
  run.combo = night.combo;
  run.flash = night.flash;
  run.stats.saved += night.saved;
  run.stats.lost += night.lost;
  run.stats.kills += night.kills;
  (run.trail ??= []).push(mark(night));
  gather();
  ui.quiet();
  ui.hud(false);
  const data = saved();
  data.totals.saved += night.saved;
  data.totals.kills += night.kills;
  data.totals.rescued += night.rescued;
  if (run.night > record().night) record().night = run.night;
  const built = raise();
  const ended = night.over === 'naufrage' || run.night === LAST_NIGHT;
  const dayRecord = !!run.day && ended && noteDaily(data);
  const top = record();
  const best = run.score > top.best;
  if (night.over === 'naufrage') {
    if (best) top.best = run.score;
    top.run = null;
    meetKeepers();
    press.print(run, false);
    save();
    mode = 'fin';
    world.viewGoal = 0;
    sound.scene('perdu', run.sea);
    showEnd({ won: false, sea: run.sea, keeper: run.keeper, letter: newLetter, built, others: free().length > 1, tip: run.night < 4 && !data.settings.tranquille, night: run.night, score: run.score, record: best, day: run.day, duo: run.duo, force: run.force, dayRecord, dayBest: data.daily.best, feats: newFeats, stats: run.stats, owned: run.owned });
    night = null;
    world.clear();
    return;
  }
  world.dawnGoal = 1;
  const visitor = settle(run, night);
  if (visitor?.won) unlockFeat('pari');
  countGreat();
  // Un pari gagné et la Souveraine au port donnent chacun une carte de plus.
  const gifts = (visitor?.extra ?? 0) + (night.prize ? 1 : 0);
  run.dawn = { visitor, captain, prize: night.prize, extra: gifts && gifts + 1, of: gifts + 1, letter: newLetter, built, saved: night.saved, total: night.saved + night.lost, points: night.score, perfect: night.perfect };
  if (run.night === LAST_NIGHT && !run.won) {
    run.won = true;
    const sea = data.seas[run.sea];
    const before = openWind(sea);
    sea.won += 1;
    sea.wind = Math.max(sea.wind ?? 0, run.force ?? 0);
    const opened = openWind(sea) > before ? openWind(sea) : 0;
    if (opened) sea.blow = opened;
    if (run.force >= 3) unlockFeat('grandfrais');
    if (run.force >= TOP_WIND) unlockFeat('ouragan');
    world.fleet = run.sea === 'bout';
    if (FIRST_SEAS.every((id) => data.seas[id].won)) unlockFeat('trois');
    if (best) top.best = run.score;
    top.run = null;
    meetKeepers();
    press.print(run, true);
    save();
    mode = 'fin';
    world.viewGoal = 0;
    sound.scene('gagne', run.sea);
    showEnd({ won: true, tale: taleEarned(data.seas) && !data.tale, family: familyEarned(data.seas) && !data.family.won, opened, sea: run.sea, keeper: run.keeper, letter: newLetter, built, next: SEA_IDS.find((id) => !data.seas[id].won && isOpen(id, data.seas)), night: run.night, score: run.score, record: best, day: run.day, duo: run.duo, force: run.force, dayRecord, dayBest: data.daily.best, feats: newFeats, stats: run.stats, owned: run.owned });
    return;
  }
  if (run.duo && run.night >= 3) unlockFeat('duo');
  meetKeepers();
  showDawn();
}

// Trois cartes, puis le premier maître.
function startRush() {
  const { keeper, totals } = saved();
  totals.runs += 1;
  newFeats = [];
  run = newRush((Math.random() * 2 ** 32) >>> 0, keeper, maxLives(keeper));
  run.art = artChosen(keeper, saved());
  world.setSea(run.sea);
  world.dawnGoal = 1;
  showDawn();
}

// --- La Tournée --------------------------------------------------------------------

function startTour() {
  const { keeper, totals, seas } = saved();
  totals.runs += 1;
  newFeats = [];
  const force = tourWind();
  run = newTour((Math.random() * 2 ** 32) >>> 0, keeper, windLives(maxLives(keeper), force), tourSeas(seas), force);
  run.art = artChosen(keeper, saved());
  follow();
}

// L'écran qui correspond au point où en est la Tournée.
let aimed = null; // étape touchée sur la carte
function follow() {
  record().run = structuredClone(run);
  save();
  const now = phase(run);
  if (now === 'nuit') return beginStop();
  world.setSea(run.sea);
  world.dawnGoal = 1;
  if (now === 'aube') return showDawn();
  if (now === 'visite') return showVisit();
  mode = 'aube';
  if (sound.sceneName !== 'carte') sound.scene('carte', 'route');
  const { path } = run.tour;
  if (now === 'trouvaille') return ui.tourPick(run, path.length ? stopOf(run).kind : 'depart');
  if (now === 'escale') return ui.tourPort(run, lanterns());
  if (now === 'rencontre') {
    if (!run.tour.meeting.after) sound.play('lueur');
    return ui.tourMeet(run, lanterns());
  }
  mode = 'carte';
  aimed = null;
  ui.tourChart(run, lanterns());
}

// Ce que sera la nuit d'une étape, marché et vent compris.
const stopPlan = (stop) => (STOPS[stop.kind].night ? nightPlan(run.seed, stop.level, stop.sea, windTwist(tourTwist(twistOf(run), run, stop), run.force)) : null);

function beginStop() {
  const stop = stopOf(run);
  const master = stop.kind === 'maitre';
  world.setSea(run.sea);
  canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 900);
  if (has(run, 'casquette')) run.flash = mods().flashMax;
  openSea({ seed: stopSeed(run), letter: moreLetters(run.sea), noel: world.noel, odd: surprise(stopSeed(run), Math.max(2, run.night)), twist: windTwist(tourTwist(twistOf(run), run), run.force), maxLives: lanterns() });
  night.place = reel.place = master ? undefined : stop.name;
  lesson = 0;
  curtain({ place: master ? MASTERS[stop.boss] : stop.name, wind: stop.kind === 'gros' ? 'Gros temps.</b> Plus de monstres, plus de navires, et ils filent.' : '' });
}

function finishStop() {
  const data = saved();
  for (const k of ['saved', 'kills', 'rescued']) data.totals[k] += night[k];
  const built = raise();
  const visitor = settle(run, night);
  if (visitor?.won) unlockFeat('pari');
  countGreat();
  gather();
  const end = landed(run, night, lanterns(), (visitor?.extra ?? 0) + (night.prize ? 1 : 0));
  ui.quiet();
  ui.hud(false);
  if (end === 'suite') {
    Object.assign(run.dawn, { visitor, captain, prize: night.prize, letter: newLetter, built, saved: night.saved, total: night.saved + night.lost, points: night.score, perfect: night.perfect });
    meetKeepers();
    return follow();
  }
  const won = end === 'gagne';
  const book = data.tour;
  const before = openWind(book);
  const best = logTour(book, run, won);
  const opened = openWind(book) > before ? openWind(book) : 0;
  if (opened) book.blow = opened;
  if (won) unlockFeat('tournee');
  meetKeepers();
  press.print(run, won, { kind: 'tour', night: litStops(run, won) });
  save();
  mode = 'fin';
  world.viewGoal = 0;
  if (won) world.dawnGoal = 1;
  sound.scene(won ? 'gagne' : 'perdu', run.sea);
  ui.tourEnd({ won, run, best, book, built, letter: newLetter, opened, feats: newFeats });
  night = null;
  world.clear();
}

function countGreat() {
  const { nights } = saved();
  const { special } = night.plan;
  if (special && night.over === 'aube') nights[special] = (nights[special] ?? 0) + 1;
  if (SPECIAL_IDS.every((id) => nights[id])) unlockFeat('grandes');
}

// Les navires de la nuit font grandir l'île. Renvoie la dernière construction sortie de terre.
function raise() {
  const top = saved().seas[run.sea];
  const before = builtFor(top.saved);
  top.saved += night.saved;
  const after = builtFor(top.saved);
  if (after === before) return null;
  world.setVillage(villages());
  if (after === GOALS.length) unlockFeat('village');
  return { sea: run.sea, i: after - 1 };
}

const showEnd = (args) => ui.end((ending = { ...args, chart: !!log?.beats, trail: run.trail, streak: saved().daily.streak }));

function noteDaily(data) {
  const { day, streak = 1 } = data.daily;
  if (day !== run.day) data.daily = { day: run.day, best: 0, streak: day && dayAfter(day) === run.day ? streak + 1 : 1 };
  if (data.daily.streak >= 3) unlockFeat('assidu');
  if (run.score <= data.daily.best) return false;
  data.daily.best = run.score;
  return true;
}

function showDawn() {
  mode = 'aube';
  sound.scene('aube', run.sea);
  // La partie est gardée à l'aube aussi : la nuit gagnée n'est pas à refaire.
  record().run = structuredClone(run);
  save();
  if (run.visit) return showVisit();
  if (run.rush) {
    const picks = rushOffer(run, lanterns());
    return ui.rushDawn({ ...run.dawn, run, swap: arts.swap(run), picks, feats: newFeats });
  }
  const { rolls = 0, not = [] } = run.dawn;
  const picks = run.tour ? tourOffer(run, lanterns()) : offer(run.seed + (run.dawn.kit ?? 0) + (run.dawn.extra ? ((run.dawn.of ?? 2) - run.dawn.extra) * 77 : 0) + rolls * 1009, run.night, run.owned, run.lives, lanterns(), run.sea, run.duo, not);
  shown = picks.map((u) => u.id);
  ui.dawn({
    ...run.dawn, chart: !!log?.beats, tour: !!run.tour, swap: arts.swap(run), night: run.night, sea: run.sea, keeper: run.keeper,
    picks, tokens: run.tokens ?? 0, feats: newFeats, owned: run.owned,
  });
}

const nightTitle = () => (run.trial ? (run.drawn ?? trialOf(run.trial)).name : run.tour ? 'La Tournée' : run.day ? `Défi du jour, nuit ${run.night}` : `Nuit ${run.night}`);

// La carte de la nuit qui vient de finir.
async function showChart() {
  if (!log?.beats) return;
  const past = log.close((id) => crews.get(id)?.name);
  const title = nightTitle();
  const { page } = ui;
  const chart = await new NightChart(past, { title, ratio: Math.min(1, (Math.min(700, innerWidth) * Math.min(2, devicePixelRatio)) / 1400) }).ready();
  if (ui.page !== page) return; // on est déjà reparti
  ui.nightChart(chart, showTime(past), async () => {
    const full = (await new NightChart(past, { title }).ready()).draw(1);
    const keep = await keeperOf(full, 'nuit-au-phare.jpg').catch(() => null);
    return keep && Promise.resolve(keep()).then(() => true, () => false);
  }, actions.film);
}

// Un jeton change les trois cartes.
let shown = [];
function reroll() {
  if (mode !== 'aube' || !run.tokens) return;
  run.tokens -= 1;
  Object.assign(run.dawn, { rolls: (run.dawn.rolls ?? 0) + 1, not: shown });
  showDawn();
}

function choose(id) {
  if (mode !== 'aube' || !byId[id]) return;
  if (byId[id].heal) run.lives = Math.min(lanterns(), run.lives + byId[id].heal);
  else run.owned.push(id);
  if (id === 'huile') run.flash += 1;
  sound.play(byId[id].wonder ? 'merveille' : 'choix');
  if (byId[id].wonder) saved().wonders[id] = true;
  // La veille commence avec trois choix ; un pari gagné ou la Souveraine en donnent un de plus.
  for (const more of ['kit', 'extra']) if (run.dawn[more] > 1) {
    run.dawn[more] -= 1;
    run.dawn.not = [];
    return showDawn();
  }
  if (run.rush) return beginStage();
  if (run.tour) {
    run.dawn = null;
    follow();
  } else {
    run.visit = visitFor(run, guests());
    if (run.visit) showDawn();
    else nextNight();
  }
  // Une fois la nuit commencée : l'exploit s'affiche par-dessus.
  if (byId[id].wonder) unlockFeat('merveille');
  if (WONDERS.every((w) => saved().wonders[w.id])) unlockFeat('merveilles');
}

function nextNight() {
  run.visit = null;
  run.night += 1;
  beginNight();
}

// Ce que les visiteurs regardent avant de frapper. Le défi du jour ne reçoit que les habitués.
const guests = () => ({
  maxLives: lanterns(),
  noel: world.noel && !run.day,
  mathurin: !run.day && ['cap', 'glace', 'feu'].every((sea) => !moreLetters(sea)),
});

function showVisit() {
  mode = 'visite';
  ui.visit(run.visit, run.owned);
  sound.play('visite');
}

function reply(i) {
  if (mode !== 'visite') return;
  const { visit } = run;
  const before = run.owned.slice();
  const done = answer(run, visit, i, guests());
  const { who, both } = DEALS[visit.deal];
  sound.play(done ? 'marche' : 'clic');
  saved().met[who] = true;
  run.guest = who; // la Gazette en parlera
  if (run.tour) {
    run.visit = null;
    follow();
  } else nextNight();
  if (both && done) {
    const got = byId[run.owned[before.length]];
    ui.toast({ icon: got.icon, name: got.name, label: 'Dans le paquet' });
  }
  if (USUAL.every((id) => saved().met[id])) unlockFeat('visiteurs');
}

// Une autre partie prend la place de celle d'ici : un code collé, ou la même, venue d'un autre appareil.
function change(raw) {
  adopt(raw);
  applySettings();
  world.setPaint(saved().paint);
  world.setVillage(villages());
  dressUp();
  world.setSea(saved().sea);
  toTitle();
}
const cloud = new Cloud({
  free: () => mode === 'titre' && ui.onTitle(),
  take: (raw, settings) => change(saved().totals.runs || !settings ? raw : { ...raw, settings }), // un appareil tout neuf prend aussi les réglages
});

function toTitle() {
  retry = false;
  mode = 'titre';
  night = null;
  rivals.clear();
  facade.leave();
  stargazer.leave();
  outlook.leave();
  credits.leave();
  globe.leave();
  safari.leave();
  seek.leave();
  fray.leave();
  folk.leave();
  world.visit = null;
  world.clear();
  world.setPaint(saved().paint);
  world.setSea(saved().sea);
  world.fleet = saved().seas.bout.won > 0;
  world.nap = saved().tale || saved().family.won ? 'maître' : '';
  world.kin = saved().family.won > 0;
  ui.taleHud();
  world.vane = saved().rush.won > 0;
  world.viewGoal = 0;
  world.hour = 0;
  ui.quiet();
  ui.hud(false);
  sound.scene('titre', saved().sea);
  showTitle();
  cloud.touch(0);
}

// Toutes les mers sur une seule carte.
function showWorld() {
  mode = 'mers';
  aimed = saved().sea;
  ui.world(saved(), { sea: daySea(today()), keeper: dayKeeper(today()) });
}

// Passe d'une mer à l'autre sur l'accueil, derrière un court fondu.
let veil = 0;
function changeSea(step) {
  const i = SEA_IDS.indexOf(saved().sea);
  goToSea(SEA_IDS[(i + step + SEA_IDS.length) % SEA_IDS.length]);
}
function goToSea(sea) {
  saved().sea = sea;
  save();
  showTitle();
  sound.scene('titre', sea);
  canvas.classList.add('voile');
  clearTimeout(veil);
  veil = setTimeout(() => {
    if (mode === 'titre') world.setSea(sea, true);
    canvas.classList.remove('voile');
  }, 260);
}

const free = () => KEEPER_IDS.filter((id) => unlocked(id, saved()));

// Le vent choisi pour la mer de l'accueil, dans la limite des forces ouvertes.
const wind = (sea = saved().seas[saved().sea]) => Math.min(sea.blow ?? 0, openWind(sea));
const tourWind = () => wind(saved().tour);
const windy = () => (picking === 'tournee' ? saved().tour : saved().seas[saved().sea]);
const showKeepers = () => ui.keepers(saved(), ['veille', 'rush'].includes(picking) ? null : { force: wind(windy()), open: openWind(windy()) });

// Choix du gardien, dès qu'il y en a plusieurs.
let picking = '';
function pick(kind) {
  const data = saved();
  if (kind === 'rush' ? !rushOpen(data.seas) : kind === 'tournee' ? !tourOpen(data.seas) : !isOpen(data.sea, data.seas)) return;
  picking = kind;
  if (!unlocked(data.keeper, data)) data.keeper = 'rosalie';
  if (free().length < 2 && !artOpen(data.keeper, data) && (kind === 'rush' || !openWind(windy()))) return actions.garder(data.keeper);
  mode = 'titre';
  showKeepers();
}

// Les gardiens qui viennent d'arriver, annoncés une seule fois.
function meetKeepers() {
  const data = saved();
  for (const id of KEEPER_IDS) {
    if (!KEEPERS[id].need || data.keepers[id] || !hired(id, data)) continue;
    data.keepers[id] = true;
    newFeats.push({ keeper: id, name: KEEPERS[id].name, svg: portrait(id) });
  }
  findPaints();
}
// De même pour les pages finies de l'almanach, et les teintes gagnées.
function findPaints() {
  for (const p of freshPages(saved(), today())) newFeats.push({ page: p.id, name: p.name, icon: 'almanach' });
  if (closeDay(saved(), today())) newFeats.push({ full: true, name: 'Quatre sur quatre', icon: 'almanach' });
  for (const p of freshPaints(saved())) newFeats.push({ paint: p.id, name: p.name, svg: `<i class="teinte" style="--teinte: ${swatch(p)}"></i>` });
}

// Les seconds pouvoirs des gardiens.
const arts = makeArts({
  saved, save,
  get ui() { return ui; },
  get run() { return run; },
  get news() { return newFeats; },
  unlockFeat: (id) => unlockFeat(id),
  keepRun: () => {
    record().run = structuredClone(run);
    save();
  },
});

// La promenade, le cabinet et le mode photo n'ont besoin que de cela.
const strolls = makeStrolls({
  pointer, canvas, today,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get run() { return run; },
  get night() { return night; },
  nameShip: (s) => crews.get(s.id)?.hull,
  unlockFeat: (id) => unlockFeat(id),
  dressUp, feast: () => decorFor(saved().paint.decor, new Date())?.id ?? '',
  showPause: () => {
    stale = true;
    showPause();
  },
  resume: (from) => (from === 'aube' ? showDawn() : from === 'fin' ? ui.end(ending) : toTitle()),
});

const facade = makeFacade({
  canvas,
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get touch() { return pointer.touch; },
  isle: (tab) => actions.peindre(tab),
});

const atelier = makeAtelier({
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get newFeats() { return newFeats; },
  unlockFeat: (id) => unlockFeat(id),
  play: beginTrial,
  sail: (plan) => crossing.round(plan),
  rest: () => toTitle(),
});

const boite = makeBoite({
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get ui() { return ui; },
  get sound() { return sound; },
  unlockFeat: (id) => unlockFeat(id),
  play: (song) => beginSong(song),
  rest: () => toTitle(),
  songs: () => actions.veillee(),
});

const stargazer = makeStargazer({
  today,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get news() { return newFeats; },
  reward: findPaints,
  feel: (name) => haptics.feel(name),
  rest: () => toTitle(),
});

const awake = makeAwake();
const radio = makeRadio({
  canvas,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  leave: () => actions.carnet(),
});

const outlook = makeOutlook({
  canvas,
  now: () => new Date(),
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  canFull: () => document.fullscreenEnabled,
  full: () => setting('plein', !document.fullscreenElement),
  rest: () => toTitle(),
});

const credits = makeCredits({
  canvas,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get calm() { return calm.matches; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  settings: () => actions.reglages(),
  rest: () => toTitle(),
});

const globe = makeGlobe({
  today,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return matchMedia('(pointer: coarse)').matches; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  feel: (name) => haptics.feel(name),
  leave: () => showTitle(),
  rest: () => actions.carnet(),
});

const safari = makeSafari({
  canvas,
  today,
  special: (...shot) => press.special(...shot),
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get calm() { return saved().settings.tranquille; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get news() { return newFeats; },
  reward: findPaints,
  feel: (name) => haptics.feel(name),
});

// Le sol de la dernière île où l'on a marché.
let floor = null; // { key, ground }
function groundOf(sea) {
  const { festive } = world;
  const built = world.built[sea];
  const key = `${sea} ${built} ${festive.id} ${festive.year}`;
  if (floor?.key !== key) floor = { key, ground: new Ground(sea, built, festive.meshes[0]?.geometry) };
  return floor.ground;
}

const onFoot = {
  canvas,
  ground: groundOf,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get calm() { return saved().settings.tranquille; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get news() { return newFeats; },
  reward: findPaints,
  home: toTitle,
  feel: (name) => haptics.feel(name),
};
const seek = makeSeek(onFoot);
const fray = makeFray(onFoot);

const folk = makeFolk({
  ground: groundOf,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  feast: () => decorFor(saved().paint.decor, new Date())?.id ?? '',
  visit: () => actions.ile(),
  back: () => strolls.again(),
  feel: (name) => haptics.feel(name),
});

// Ce qu'une partie à part, sur l'eau ou au filet, voit du jeu.
const apart = {
  saved, save, toTitle, today,
  get rivals() { return rivals; },
  get calm() { return unhurried(); },
  get mode() { return mode; },
  get touch() { return pointer.touch; },
  get world() { return world; },
  get ui() { return ui; },
  get run() { return run; },
  set run(r) { run = r; },
  get news() { return newFeats; },
  rounded: (r) => atelier.rounded(r), // le tour d'une mer dessinée se raconte à l'atelier
  open(more, story) {
    world.setSea(run.sea);
    world.visit = null;
    canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 900);
    ui.taleHud(story);
    openSea(more);
    lesson = 0;
    input.held = false;
    pointer.from = pointer.x;
    wait = Math.min(3.4, ui.taleIntro(3400) / 1000);
    sound.scene('nuit', run.sea, night.plan.sky);
  },
  close(home) {
    findPaints();
    save();
    mode = 'fin';
    world.viewGoal = 0;
    ui.quiet();
    ui.hud(false);
    ui.taleHud();
    sound.scene(home ? 'gagne' : 'perdu', run.sea);
    night = null;
    world.clear();
  },
};
const crossing = makeHelm(apart);
const fishing = makeLamparo(apart);
const foggy = makeFogWatch(apart);
const relay = makeRelay({
  saved, save, toTitle, today,
  get rivals() { return rivals; },
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get touch() { return pointer.touch; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get run() { return run; },
  set run(r) { run = r; },
  reward: findPaints,
  feel: (name) => haptics.feel(name),
  start(more, count) {
    world.setSea(run.sea);
    world.visit = null;
    canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 500);
    openSea(more);
    ui.taleHud();
    lesson = 0;
    input.held = false;
    pointer.from = pointer.x;
    wait = count;
    sound.scene('nuit', run.sea, night.plan.sky);
  },
  close() {
    world.viewGoal = 0;
    ui.quiet();
    ui.hud(false);
    sound.scene('titre', run.sea);
    night = null;
    world.clear();
  },
});
const press = makePress({
  get mode() { return mode; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  today,
});

const rivals = makeRivals({
  get mode() { return mode; },
  get world() { return world; },
  get ui() { return ui; },
  unlockFeat: (id) => unlockFeat(id),
  play: (id) => (raceOf(id).helm ? crossing.race(raceOf(id)) : actions.epreuve(id)),
  rest: () => toTitle(),
});

// Le kiosque reprend la mer de l'accueil pour ses photos : il est fermé pendant une nuit. La boule à neige aussi.
let mood = 'tout'; // l'envie choisie au sommaire
const about = () => ({ day: today(), noel: world.noel, carry: canCarry() });
const papers = () => back !== 'pause' && saved().press.length > 0;
const gift = () => (back === 'pause' ? '' : parcelOf(saved(), today()));

const film = makeFilm({
  pointer, canvas,
  get mode() { return mode; },
  set mode(m) { mode = m; },
  get world() { return world; },
  get ui() { return ui; },
  get sound() { return sound; },
  get reel() { return reel; },
  get night() { return night; },
  get title() { return nightTitle(); },
  nameOf: (id) => crews.get(id)?.hull,
});

const actions = {
  'carte-nuit': showChart,
  ...film.actions,
  ...strolls.actions,
  ...facade.actions,
  ...atelier.actions,
  ...boite.actions,
  ...radio.actions,
  ...outlook.actions,
  ...credits.actions,
  ...stargazer.actions,
  ...globe.actions,
  ...safari.actions,
  ...seek.actions,
  ...fray.actions,
  ...folk.actions,
  ...rivals.actions,
  ...arts.actions,
  ...press.actions,
  ...crossing.actions,
  ...fishing.actions,
  ...foggy.actions,
  ...relay.actions,
  nouvelle: () => pick('nouvelle'),
  garder: (id) => {
    saved().keeper = id;
    // « Rallumer le phare » après une partie à deux en relance une à deux.
    const kind = picking || (mode === 'fin' && run.duo ? 'duo' : '');
    picking = '';
    if (kind === 'veille') return newWatch();
    if (kind === 'rush') return startRush();
    if (kind === 'tournee') return startTour();
    newRun({ duo: kind === 'duo', force: mode === 'fin' ? run.force : wind() });
    beginNight();
  },
  vent: (step) => {
    const sea = windy();
    sea.blow = Math.max(0, Math.min(openWind(sea), wind(sea) + Number(step)));
    save();
    showKeepers();
  },
  reprendre: (two) => {
    run = structuredClone(two ? saved().duo.run : saved().seas[saved().sea].run);
    if (!run) return actions.nouvelle();
    if (two) saved().sea = run.sea;
    run.keeper ??= 'rosalie';
    world.setSea(run.sea);
    newFeats = [];
    if (!run.dawn) return beginNight();
    world.dawnGoal = 1;
    showDawn();
  },
  veille: () => pick('veille'),
  conte: () => beginTale(),
  famille: () => beginTale('famille'),
  veillee: () => {
    if (mode !== 'titre') toTitle();
    ui.songs(saved());
  },
  allure: (level) => {
    if (LEVELS[level]) saved().settings.allure = level;
    save();
    ui.songs(saved());
    ui.screen.classList.add('fixe');
  },
  air: (id) => beginSong(id),
  'allure-vive': () => {
    saved().settings.allure = 'vif';
    save();
    beginSong(run.concert.song, 'vif');
  },
  tirage: async () => snapshot?.src && ui.postcard(snapshot.src, await keeperOf(snapshot.canvas, 'photo-de-famille.jpg').catch(() => null), { alt: 'La photo de famille', w: snapshot.canvas.width, h: snapshot.canvas.height }),
  rush: () => pick('rush'),
  'reprendre-rush': () => {
    run = structuredClone(saved().rush.run);
    if (!run) return actions.rush();
    newFeats = [];
    if (!run.dawn) return beginStage();
    world.setSea(run.sea);
    world.dawnGoal = 1;
    showDawn();
  },
  tournee: () => pick('tournee'),
  'reprendre-tournee': () => {
    run = structuredClone(saved().tour.run);
    if (!run) return actions.tournee();
    newFeats = [];
    follow();
  },
  trouver: (id) => {
    if (!take(run, id)) return;
    const { finds } = saved().tour;
    finds[id] = 1;
    if (Object.keys(finds).length === FINDS.length) unlockFeat('coffres');
    sound.play('choix');
    follow();
  },
  // Toucher une étape montre ce qui y attend ; un second appui y va.
  etape: (id) => {
    if (mode !== 'carte') return;
    const stop = chartOf(run).at[id];
    const open = ahead(run).includes(stop);
    if (aimed === id && open) return actions.cap(id);
    aimed = id;
    ui.tourStop(run, stop, stopPlan(stop), open);
  },
  cap: (id) => {
    if (mode !== 'carte' || !sail(run, id, (r) => visitFor(r, guests(), true))) return;
    mode = 'route';
    sound.play('cap');
    ui.tourSail(id);
    record().run = structuredClone(run);
    save();
    setTimeout(() => mode === 'route' && follow(), calm.matches ? 60 : 950);
  },
  bord: () => ui.tourBoard(run),
  escale: (what) => {
    if (what === 'partir') run.tour.port = null;
    else if (!work(run, what, lanterns())) return;
    if (what === 'reparer') sound.play('choix');
    follow();
  },
  rencontre: (i) => {
    if (!settleMeeting(run, Number(i), lanterns())) return;
    const { met } = saved().tour;
    met[run.tour.meeting.id] = 1;
    if (Object.keys(met).length === MEETING_IDS.length) unlockFeat('rencontres');
    sound.play('marche');
    follow();
  },
  route: () => {
    run.tour.meeting = null;
    follow();
  },
  trouvailles: () => ui.tourFinds(saved().tour),
  duo: () => ui.duo(saved(), pointer.touch),
  'duo-jouer': () => pick('duo'),
  mer: (step) => changeSea(Number(step)),
  'mer-suivante': (id) => {
    mode = 'titre';
    toTitle();
    goToSea(id);
  },
  mers: showWorld,
  viser: (id) => {
    if (mode !== 'mers') return;
    if (aimed === id && isOpen(id, saved().seas)) return actions.voguer(id);
    aimed = id;
    ui.worldSea(id, saved(), { sea: daySea(today()), keeper: dayKeeper(today()) });
  },
  // Le bateau traverse la carte, et l'accueil se lève sur l'autre mer.
  voguer: (id) => {
    if (mode !== 'mers') return;
    if (id === saved().sea) return toTitle();
    mode = 'route';
    sound.play('cap');
    ui.worldSail(id);
    setTimeout(() => mode === 'route' && actions['mer-suivante'](id), calm.matches ? 60 : 950);
  },
  // Ce qui change chaque jour, et ce qu'il en reste à faire.
  aujourdhui: () => {
    if (mode !== 'titre') toTitle();
    newFeats = [];
    findPaints();
    if (newFeats.length) save();
    ui.today(saved(), today(), { sea: daySea(today()), keeper: dayKeeper(today()), feats: newFeats });
  },
  // Tout le jeu sur une page. `id` : l'envie du moment.
  sommaire: (id) => {
    const again = !!id && ui.screen.querySelector('[data-do="sommaire"][aria-pressed]');
    if (mode !== 'titre') toTitle();
    mood = id || 'tout';
    ui.contents(saved(), mood, about());
    if (again) ui.screen.classList.add('fixe');
  },
  // Une chose jamais essayée, s'il en reste.
  'sommaire-hasard': () => {
    const open = contentsFor(saved(), mood, about()).filter((c) => c.open);
    const fresh = open.filter((c) => c.fresh);
    const list = fresh.length ? fresh : open;
    actions[list[Math.floor(Math.random() * list.length)].do]();
  },
  defi: () => {
    newRun({ day: today() });
    beginNight();
  },
  lettre: (key) => {
    const [sea, i] = key.split('-');
    ui.letter(sea, Number(i));
  },
  lettres: () => ui.letters(saved()),
  epreuves: () => {
    if (mode !== 'titre') toTitle();
    rivals.forget();
    ui.trials(saved(), trialOf(run?.trial)?.sea ?? saved().sea, rivals.waiting);
  },
  epreuve: (id) => {
    if (run?.trial !== id) retry = false;
    beginTrial(id);
  },
  aller: (id) => ui.jump(id, !calm.matches),
  carnet: () => {
    if (mode === 'cabinet') strolls.leaveStage();
    back = mode;
    ui.log(saved(), FEATS, 'tous', papers(), gift());
  },
  exploits: (sort) => {
    const { screen } = ui;
    const { scrollTop } = screen;
    ui.log(saved(), FEATS, sort, papers(), gift());
    screen.classList.add('fixe'); // seule la liste change : rien d'autre ne bouge
    const top = document.getElementById('exploits').getBoundingClientRect().top + screen.scrollTop - 76;
    screen.scrollTop = Math.min(scrollTop, top);
  },
  // De l'accueil au pied de l'échafaudage.
  repeindre: () => {
    actions.ile();
    actions.peindre();
    actions['facade-neuf']();
  },
  // Ce qui s'est fait sans finir une partie, un air composé ou une tour repeinte, compte à l'ouverture.
  almanach: (id) => {
    const fresh = freshPages(saved(), today()).map((p) => p.id);
    for (const p of freshPaints(saved())) ui.toast({ svg: `<i class="teinte" style="--teinte: ${swatch(p)}"></i>`, name: p.name, label: 'Teinte à essayer' });
    save();
    if (!id) leaf = ui.screen.classList.contains('titre') ? 'titre' : 'carnet';
    ui.almanac(saved(), id ?? fresh[0] ?? current(saved()).id, fresh, leaf);
  },
  merveilles: () => ui.wonders(saved()),
  grandes: () => ui.greatNights(saved().nights),
  registre: () => ui.fleet(saved().fleet),
  'refaire-nuit': () => (run.relay ? relay.again() : run.trial ? beginTrial(run.drawn ?? run.trial) : run.concert ? beginSong(run.concert.song, run.concert.level) : run.helm ? crossing.again(run.helm) : run.lamparo ? fishing.again(run.lamparo) : run.fog ? foggy.again(run.fog) : run.tale ? beginTale(run.tale) : run.rush ? actions['reprendre-rush']() : run.tour ? actions['reprendre-tournee']() : actions.reprendre(run.duo)),
  continuer: () => showDawn(),
  choisir: (id) => choose(id),
  relancer: () => reroll(),
  repondre: (i) => reply(Number(i)),
  copier: async () => {
    const text = shareText(ending);
    ui.copied(await copy(text), text);
  },
  titre: () => toTitle(),
  guide: () => {
    back = mode;
    ui.guide(pointer.touch, mode === 'titre' ? saved().sea : run.sea, mode === 'titre' ? saved().keeper : run.keeper, mode === 'titre' ? artChosen(saved().keeper, saved()) : run.art);
  },
  reglages: () => {
    back = mode;
    openSettings();
  },
  transfert: () => ui.transfer(cloud.on),
  emporter: async () => {
    const code = await pack(slim(light(saved())));
    ui.carried(await copy(code), code);
  },
  // Le code collé est relu à chaque frappe ; la partie ne change qu'une fois confirmée.
  coller: async () => {
    parcel = await unpack(ui.pasted());
    ui.parcel(parcel && complete(parcel));
  },
  adopter: () => {
    if (!parcel) return;
    change({ ...parcel, press: saved().press }); // les journaux d'ici restent ici
    parcel = null;
  },
  installer: () => install(),
  retour: () => (back === 'pause' ? showPause() : toTitle()),
  'continuer-nuit': () => {
    ui.hide();
    mode = 'nuit';
    sound.duck(false);
  },
};

const openSettings = () => ui.settings(saved().settings, { install: canInstall(), carry: mode === 'titre' && canCarry() });

function action(name, arg) {
  if (!['choisir', 'repondre', 'coller', 'pose', 'relais-nom'].includes(name)) sound.play('clic');
  actions[name]?.(arg);
  guard();
}

function showPause() {
  mode = 'pause';
  input.loose = !!input.push; // la corne se vide à la reprise
  sound.duck(true);
  ui.pause({ relay: run.relay, tale: run.tale, song: run.concert, helm: run.helm, fish: run.lamparo, fog: run.fog, settings: saved().settings, owned: run.owned, sea: run.sea, turned: misfit(), trial: run.drawn ?? trialOf(run.trial), rush: run.rush, tour: run.tour });
}

// L'écran a tourné depuis le début de la nuit : la mer n'a plus le bon format.
function misfit() {
  if (!night || night.helm) return false; // du bateau, la vue se règle toute seule
  const now = boundsFor(world.playAspect());
  const ratio = now.w / now.h / (night.bounds.w / night.bounds.h);
  return ratio > 1.6 || ratio < 0.62;
}

function togglePause() {
  if (ui.backButton()) ui.backButton().click();
  else if (strolls.back() || radio.back() || outlook.back() || credits.back() || stargazer.back() || safari.back() || seek.back() || fray.back()) return;
  else if (mode === 'nuit') showPause();
  else if (mode === 'pause') actions['continuer-nuit']();
}

// Sur Android, un doigt qui part du bord de l'écran peut faire « retour ». Une étape d'historique le retient :
// il met la nuit en pause ou referme l'écran ouvert, au lieu de quitter le jeu.
let guarded = !!history.state?.phare; // encore là après un rechargement
function guard() {
  if (guarded || (mode === 'pause' && !ui.backButton()) || (mode === 'titre' && ui.onTitle())) return;
  try {
    history.pushState({ phare: true }, '');
    guarded = true;
  } catch {
    // Certains lecteurs l'interdisent : le geste garde alors son effet habituel.
  }
}
function goBack() {
  if (!guarded) return;
  guarded = false;
  if (ui.paper()) ui.paper().close();
  else if (mode === 'nuit' || turning() || safari.busy || seek.busy || fray.busy || folk.busy || ui.backButton()) togglePause();
}

function setting(key, on) {
  if (key === 'plein') {
    // Refusé par certains lecteurs : la case revient alors à sa place.
    const root = document.documentElement;
    Promise.resolve(on ? root.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => ui.untick(key));
    return;
  }
  saved().settings[key] = on;
  save();
  applySettings();
  if (key === 'vibrations') for (const h of [haptics, grip]) h.feel('justesse');
}
function applySettings() {
  const s = saved().settings;
  sound.levels(s);
  world.reduced = !s.secousses || calm.matches;
  gates.open = s.ouvert;
  haptics.on = grip.on = s.vibrations;
  captions.on = s.legendes;
  if (!s.legendes) captions.clear();
  if (!s.vibrations) haptics.stop();
  document.body.classList.toggle('main-gauche', s.gauche);
}

// --- Leçons de la première nuit --------------------------------------------------

function teach() {
  if (!lesson || !night) return;
  if (lesson === 9) {
    if (!night.ships.length) return;
    ui.hint(pointer.touch ? 'Chacun son doigt : l’un mène la lumière dorée, l’autre la bleue.' : 'L’un mène la lumière dorée à la souris, l’autre la bleue avec les flèches.', 8000);
    lesson = 0;
    return;
  }
  const ship = night.ships.find((s) => s.state === 'sail');
  const say = (step, text) => {
    if (lesson !== step) return;
    ui.hint(text, 0);
    lesson = step + 0.5;
  };
  if (ship) say(1, pointer.touch ? 'Pose le doigt juste devant le navire.' : 'Place la lumière juste devant le navire.');
  if (lesson === 1.5 && ship && night.time > pulse) {
    pulse = night.time + 1.1;
    world.ring(ship.x, ship.y, [1, 0.82, 0.5], 3, 9, 1);
  }
  if (lesson === 1.5 && ship?.lit) lesson = 2;
  say(2, 'Il suit la lumière. Mène-le entre les feux rouge et vert du port.');
  if (lesson === 2.5 && night.time > pulse) {
    // Un anneau montre où aller.
    pulse = night.time + 1.1;
    world.ring(PORT.x, PORT.y, [1, 0.82, 0.5], 2, 6, 1);
  }
  if (lesson === 2.5 && night.saved > 0) lesson = 3;
  if (lesson === 3) {
    ui.hint('Bravo ! Sans lumière, un navire garde son cap : oriente-le, puis occupe-toi du suivant.', 6000);
    lesson = 4;
  }
  if (lesson === 4 && night.saved > 2) {
    ui.hint(`En cas d’urgence, ${pointer.touch ? 'touche le bouton rond' : 'appuie sur Espace'} : ${night.keeper.tip}.`, 6500);
    lesson = 0;
  }
}

// --- Commandes -------------------------------------------------------------------

// Deux doigts écartés rapprochent la caméra ; ensemble, ils déplacent le cadre. Renvoie vrai si le geste était un pincement.
const grips = new Map();
function pinch(e) {
  if (grips.size < 2 || !grips.has(e.pointerId)) return false;
  const spread = () => {
    const [a, b] = [...grips.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  };
  const before = spread();
  const [x, y] = grips.get(e.pointerId);
  grips.set(e.pointerId, [e.clientX, e.clientY]);
  world.zoomVisit(spread() / before);
  world.panVisit((e.clientX - x) / 2, (e.clientY - y) / 2);
  [pointer.lastX, pointer.lastY] = grips.get(pointer.id) ?? [e.clientX, e.clientY];
  return true;
}
// La caméra tourne sous le doigt : autour de l'île, ou d'une pièce du cabinet.
const turning = () => ['ile', 'cabinet', 'photo'].includes(mode) && !strolls.still;

// Un petit jeu où l'on touche la mer au lieu d'y promener la lumière : là, le doigt vise juste.
const tapping = () => !!night?.relay?.game.tap;

function aim(e, seat = pointer) {
  const r = canvas.getBoundingClientRect();
  seat.x = e.clientX - r.left;
  seat.y = e.clientY - r.top;
  // Au doigt, la lumière se place un peu au-dessus pour rester visible.
  if (e.pointerType === 'touch' && !night?.fog && !tapping()) seat.y -= 58 * Math.min(1, Math.max(0, (r.height - seat.y) / 130));
}

// À deux, un doigt prend la lumière libre la plus proche. Un troisième ne prend rien.
function takeSeat(e) {
  const open = seats.filter((s) => s.id === null);
  if (!open.length) return;
  const far = (s) => {
    const b = night.beams[seats.indexOf(s)];
    const p = world.project(b.x, b.y, 0);
    return Math.hypot(p.x - e.clientX, p.y - e.clientY);
  };
  const seat = open.sort((a, b) => far(a) - far(b))[0];
  Object.assign(seat, { id: e.pointerId, byKeys: false });
  lights[seats.indexOf(seat)].held = true;
  aim(e, seat);
}

// Toucher la mer, ou la barre d'espace, passe l'annonce.
function skipIntro() {
  if (run?.relay || wait <= 0.3 || ui.introAge() < 0.9) return false;
  wait = 0.3;
  ui.unannounce();
  ui.hint('');
  return true;
}
// À quatre mains, l'endroit où le doigt se pose dit ce qu'il tient. Un troisième doigt ne prend rien.
function takePost(e) {
  if (e.pointerType !== 'touch') return aim(e, seats[1]);
  const i = atHelm(e.clientX, e.clientY, world.w, world.h) ? 0 : 1;
  if (seats[i].id !== null) return;
  Object.assign(seats[i], { id: e.pointerId, byKeys: false, from: e.clientX });
  lights[i].held = true;
  aim(e, seats[i]);
}
canvas.addEventListener('pointerdown', (e) => {
  sound?.unlock();
  pointer.touch = e.pointerType === 'touch';
  if (e.button === 2) input.flash = true;
  else if (night?.fog && e.isPrimary) blow(true);
  if (facade.grab(e) || globe.grab(e) || safari.grab(e) || seek.grab(e) || fray.grab(e) || folk.grab(e)) return;
  if (outlook.busy) return outlook.tap();
  if (mode === 'nuit') skipIntro();
  if (tapping()) {
    Object.assign(pointer, { id: e.pointerId, byKeys: false });
    input.held = input.flash = true;
    return aim(e);
  }
  if (duo() && e.pointerType === 'touch') return takeSeat(e);
  if (paired()) return takePost(e);
  pointer.byKeys = false;
  if (turning()) grips.set(e.pointerId, [e.clientX, e.clientY]);
  if (e.pointerType === 'touch' && pointer.id !== null && pointer.id !== e.pointerId) {
    input.flash = true;
    return;
  }
  pointer.id = e.pointerId;
  pointer.from = pointer.lastX = e.clientX;
  pointer.lastY = e.clientY;
  if (turning()) return;
  input.held = true;
  aim(e);
});
canvas.addEventListener('pointermove', (e) => {
  if (facade.drag(e) || globe.drag(e) || safari.drag(e) || seek.drag(e) || fray.drag(e) || folk.drag(e)) return;
  if (turning() && pinch(e)) return;
  const seat = e.pointerType === 'touch' ? seats.find((s) => s.id === e.pointerId) : seats[paired() ? 1 : 0];
  if (!seat) return;
  if (turning()) {
    if (e.pointerId === pointer.id) world[e.buttons & 2 || e.shiftKey ? 'panVisit' : 'turnVisit'](e.clientX - pointer.lastX, e.clientY - pointer.lastY);
    [pointer.lastX, pointer.lastY] = [e.clientX, e.clientY];
    return;
  }
  if (night?.fog && !(e.buttons & 1)) blow(false);
  if (e.pointerType !== 'touch') lights[seats.indexOf(seat)].held = !night?.trial?.oil || !!(e.buttons & 1);
  seat.byKeys = false;
  aim(e, seat);
});
const release = (e) => {
  if (facade.drop(e) || globe.drop(e) || safari.drop(e) || seek.drop(e) || fray.drop(e) || folk.drop(e)) return;
  grips.delete(e.pointerId);
  const touch = e.pointerType === 'touch';
  const i = touch ? seats.findIndex((s) => s.id === e.pointerId) : 0;
  if (i < 0) return;
  seats[i].id = null;
  if (night?.fog && e.button !== 2) blow(false);
  if (touch || night?.trial?.oil) lights[i].held = false;
};
canvas.addEventListener('pointerup', (e) => {
  // Sur l'accueil, glisser le doigt change de mer.
  const slide = e.clientX - pointer.from;
  if (mode === 'titre' && ui.onTitle() && Math.abs(slide) > 60) action('mer', slide < 0 ? 1 : -1);
  release(e);
});
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'touch') return;
  if (!paired()) input.held = false;
  if (night?.fog) blow(false);
});
canvas.addEventListener('wheel', (e) => {
  if (safari.wheel(e)) return void e.preventDefault();
  if (!turning()) return;
  e.preventDefault();
  world.zoomVisit(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004));
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointerdown', () => {
  sound?.unlock();
  document.body.classList.remove('manette');
  if (ui) guard();
}, true);
addEventListener('popstate', goBack);

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
const WAYS = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' };
addEventListener('keydown', (e) => {
  sound?.unlock();
  const way = WAYS[e.code];
  if (ui?.paper()) return void (way && ui.move(way) && e.preventDefault()); // Échap referme la feuille ouverte
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (mode !== 'nuit') {
    // Au clavier : 1, 2 ou 3 choisit une carte, Entrée suit le bouton principal.
    const target = mode === 'aube' || mode === 'visite' ? ui.card(Number(e.key) - 1) : null;
    if (facade.busy && facade.key(e)) return;
    if (stargazer.busy && stargazer.key(e)) return;
    if (globe.key(e) || safari.key(e) || seek.key(e) || fray.key(e) || folk.key(e)) return;
    if (turning() && !facade.busy && ARROWS[e.code]) world.turnVisit(-ARROWS[e.code][0] * 34, -ARROWS[e.code][1] * 34);
    else if (way && !e.defaultPrevented && !e.target.matches('input:not([type="checkbox"])') && step(way)) e.preventDefault();
    if (target) target.click();
    else if (e.code === 'Enter' && mode !== 'visite' && document.activeElement === document.body) ui.mainButton()?.click();
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat || skipIntro()) return;
    if (night.fog) blow(true);
    else lights[duo() ? 1 : 0].flash = true;
  } else if (e.code === 'Enter' && night.fog) {
    if (!e.repeat) input.flash = true;
  } else if (ARROWS[e.code]) {
    e.preventDefault();
    takeOver(duo() ? 1 : 0);
    pointer.keys.add(e.code);
  }
});
addEventListener('keyup', (e) => {
  pointer.keys.delete(e.code);
  safari.key(e, false);
  seek.key(e, false);
  fray.key(e, false);
  folk.key(e, false);
  if (e.code === 'Space') blow(false);
});

// Dans la brume, on gonfle la corne en appuyant. Lâchée, elle sonne au pas suivant : un toc entre deux images compte aussi.
function blow(on) {
  if (on) Object.assign(input, { push: true, loose: false });
  else if (input.push) input.loose = true;
}

// Les flèches ou la manette prennent une lumière là où elle est.
function takeOver(i) {
  if (!seats[i].byKeys && night) [lights[i].x, lights[i].y] = [night.beams[i].x, night.beams[i].y];
  seats[i].byKeys = true;
  lights[i].held = true;
}
// D'un bouton au suivant. Sur l'accueil, gauche et droite changent de mer s'il n'y a rien de ce côté.
function step(way) {
  if (ui.move(way)) return true;
  if (!ui.onTitle() || way === 'haut' || way === 'bas') return false;
  action('mer', way === 'gauche' ? -1 : 1);
  return true;
}

addEventListener('gamepadconnected', () => (pads.seen = true));
// À quatre mains : le premier manche tient la barre, l'autre promène la lumière sur l'écran. Avec deux manettes, chacun la sienne.
function padPost(p, k, dt) {
  const [helm, mate] = seats;
  const light = k ? p.aim.map((v) => v / SPEED) : pads.list.length === 1 ? p.look : [0, 0];
  if (!k) {
    helm.tilted = !!p.aim[0];
    if (helm.tilted) helm.tilt = p.aim[0] / SPEED;
  }
  if (light[0] || light[1]) {
    const reach = Math.max(world.w, world.h) * 0.8;
    mate.x = Math.max(0, Math.min(world.w, mate.x + light[0] * reach * dt));
    mate.y = Math.max(0, Math.min(world.h, mate.y + light[1] * reach * dt));
    input.mate.held = true;
  }
  if (p.flash && !skipIntro()) input.flash = true;
  if (p.pause) togglePause();
}

function readPads(dt) {
  pads.poll(dt).forEach((p, k) => {
    if (p.used) {
      document.body.classList.add('manette');
      sound.unlock();
    }
    if (p.used && (radio.stir() || outlook.stir())) return;
    if (paired()) {
      padPost(p, k, dt);
      return;
    }
    if (mode === 'nuit' && night.fog) {
      const [seat] = seats;
      seat.way = p.aim;
      if (p.aim[0] || p.aim[1]) takeOver(0);
      if (p.push !== !!seat.pushed) blow((seat.pushed = p.push) && !skipIntro());
      if (p.other) input.flash = true;
      if (p.pause) togglePause();
      return;
    }
    if (mode === 'nuit') {
      // À deux, une seule manette tient la lumière bleue.
      const i = duo() && (pads.list.length === 1 || k > 0) ? 1 : 0;
      seats[i].tilted = !!(p.aim[0] || p.aim[1]);
      if (seats[i].tilted) {
        takeOver(i);
        seats[i].tilt = p.aim[0] / SPEED;
        lights[i].x += p.aim[0] * dt;
        lights[i].y += p.aim[1] * dt;
      }
      if (p.flash && !skipIntro()) lights[i].flash = true;
      if (p.pause) togglePause();
      return;
    }
    if (stargazer.busy && stargazer.pad(p)) return;
    if (safari.pad(p, dt) || seek.pad(p) || fray.pad(p) || folk.pad(p)) return;
    globe.pad(p, dt);
    if (turning()) {
      world.turnVisit(-p.look[0] * 420 * dt, -p.look[1] * 300 * dt);
      if (p.zoom) world.zoomVisit(Math.exp(p.zoom * dt));
    }
    if (p.step) step(p.step);
    if (ui.onTitle() && (p.left || p.right)) action('mer', p.left ? -1 : 1);
    if (p.ok) ui.press();
    else if (p.back || p.pause) ui.paper() ? ui.paper().close() : togglePause();
  });
}

function readInput(dt) {
  const ways = (i) => [...pointer.keys].reduce((n, k) => n + ARROWS[k][i], 0);
  if (night.helm) return crossing.steer({ pointer, seat: seats[0], mate: seats[1], input, width: world.w, ways: ways(0) });
  if (night.fog) return foggy.steer(night, pointer, input, pointer.keys.size ? [ways(0), ways(1)] : pointer.way ?? [0, 0], dt);
  night.beams.forEach((_, i) => {
    const [seat, light] = [seats[i], lights[i]];
    if (!seat.byKeys) {
      const p = world.pick(seat.x, seat.y);
      Object.assign(light, { x: p.x, y: p.y, s: undefined });
      return;
    }
    if (night.concert && !seat.tilted) return slide(night, light, Math.sign(ways(0)), dt);
    for (const k of pointer.keys) {
      light.x += ARROWS[k][0] * 58 * dt;
      light.y += ARROWS[k][1] * 58 * dt;
    }
    light.x = Math.max(-night.hw, Math.min(night.hw, light.x));
    light.y = Math.max(-night.hh, Math.min(night.hh, light.y));
    if (night.trial?.oil) light.held = pointer.keys.size > 0 || !!seat.tilted;
  });
}

// --- Événements de la nuit ---------------------------------------------------------

function react(events) {
  world.handle(events, night);
  for (const e of events) {
    sound.event(e, night);
    captions.hear(night.helm ? { ...e, x: null } : e, night); // du bateau, une flèche partie du phare ne dirait rien
    haptics.feel(e.type);
    grip.feel(e.type);
    if (tracker) for (const id of tracker.see(e)) unlockFeat(id);
    if (wish) followWish(e);
    if (run.relay && relay.react(e, night)) continue;
    if (night.helm && crossing.react(e, night)) continue;
    if (night.lamparo && fishing.react(e, night)) continue;
    if (night.fog && foggy.react(e, night)) continue;
    if (e.type === 'port' || e.type === 'brule' || e.type === 'etoile' || e.type === 'cadeau' || e.type === 'ballot' || e.type === 'justesse' || e.type === 'feu-artifice' || (e.type === 'caisse' && e.points)) {
      const p = world.project(e.x, e.y, 6);
      // Une épreuve ne compte pas les points.
      if (run.tale) continue;
      if (!run.trial && !run.rush) ui.float(e.type === 'justesse' ? `De justesse ! +${e.points}` : `+${e.points}`, p.x, p.y);
      else if (e.type === 'justesse') ui.float('De justesse !', p.x, p.y);
      if (e.type !== 'port') continue;
      logShip(e.id, true);
      if (!run.trial) arts.serve(run);
    } else if (e.type === 'renvoi') {
      const p = world.project(e.x, e.y, 6);
      ui.float('Pas encore ton tour', p.x, p.y);
    } else if (e.type === 'navire') {
      if (run.trial || run.tale) continue;
      const name = christen(e.kind, saved().fleet, new Set([...crews.values()].map((c) => c.name)));
      if (name) crews.set(e.id, { name, hull: hullName(name, saved().fleet[name]?.lost), read: false });
    } else if (e.type === 'perdu') {
      const p = world.project(e.x, e.y, 6);
      logShip(e.id, false);
      ui.float(`${CAUSES[e.cause] ?? 'Naufrage'}${night.trial?.by === 'temps' ? ` + ${PENALTY} s` : ''}`, p.x, p.y + 44, 'rouge'); // sous le repère du canot
    } else if (e.type === 'repris') {
      const p = world.project(e.x, e.y, 6);
      unlogShip(e.id);
      ui.float('Rien ne s’est passé', p.x, p.y + 44);
    } else if (e.type === 'ceinture') {
      const p = world.project(e.x, e.y, 6);
      ui.float('La ceinture a tenu', p.x, p.y);
    } else if (e.type === 'canot' && !saved().seen.canot) {
      saved().seen.canot = true;
      ui.hint('Des naufragés ! Ramène leur canot au port avant qu’il coule : la lanterne se rallumera.', 6500);
    } else if (e.type === 'bouteille') {
      if (!saved().seen.bouteille) ui.hint('Une bouteille à la mer ! Garde la lumière dessus pour la repêcher.', 6000);
      saved().seen.bouteille = true;
    } else if (e.type === 'tourne') {
      const { name, text } = WEATHER[e.to];
      ui.hint(`Le temps tourne : ${lower(name)}. ${text}`, 7500);
    } else if (e.type === 'temps') {
      sound.weather(night.plan.sky);
    } else if (e.type === 'jusant') {
      if (!saved().seen.jusant) ui.hint('La mer se retire : les toits vont percer. La jauge, en haut, montre la marée.', 6500);
      saved().seen.jusant = true;
    } else if (e.type === 'cloche' && e.heard > 1) {
      const p = world.project(e.x, e.y, 8);
      ui.float(`${e.heard} navires guidés`, p.x, p.y);
    } else if (e.type === 'vague' && e.pushed > 1) {
      const p = world.project(e.x, e.y, 8);
      ui.float(`${e.pushed} navires poussés`, p.x, p.y);
    } else if (e.type === 'traineau') {
      if (!saved().seen.traineau) ui.hint('Des grelots ? Garde la lumière sur le traîneau : il lâchera ses cadeaux.', 6500);
      saved().seen.traineau = true;
    } else if (SURPRISES[e.type]) meet(e.type);
    else if (ODD_SAYS[e.type]) {
      if (ODDITIES[e.type]) run.oddity = e.type; // la Gazette en parlera
      const p = world.project(e.x, e.y, 8);
      const words = ODD_SAYS[e.type](e);
      if (words) ui.float(words, p.x, p.y);
      if (e.type === 'audience') earnToken('Invité ravi');
    } else if (e.type === 'lettre') {
      const i = saved().letters[night.plan.sea] ?? 0;
      saved().letters[night.plan.sea] = i + 1;
      newLetter = { sea: night.plan.sea, i };
      if (!moreLetters(night.plan.sea)) unlockFeat('courrier');
      save();
      const p = world.project(e.x, e.y, 6);
      ui.float('Une lettre, à lire à l’aube', p.x, p.y);
    } else if (e.type === 'rescape' || e.type === 'englouti' || e.type === 'caisse') {
      const p = world.project(e.x, e.y, 6);
      ui.float(e.type === 'englouti' ? 'Canot englouti' : 'Lanterne rallumée', p.x, p.y, e.type === 'englouti' ? 'rouge' : '');
    } else if (e.type === 'conte') {
      ui.tell(e.key, e.i);
      if (e.key === 'route') sound.scene('gagne', run.sea);
    } else if (e.type === 'marque') {
      const p = world.project(e.x, e.y, 8);
      ui.float(`${e.placed} sur ${e.of}`, p.x, p.y);
    } else if (e.type === 'declic') takeFamily(e.still);
    else if (e.type === 'an') {
      // La caméra descend sur le quai, pour voir tout le monde sous le feu d'artifice.
      world.candid = true;
      world.startShow(() => ({ x: 0, z: 0, eye: 19, wide: world.h > world.w ? 78 : 128, tall: 62 }), { yaw: 0, elev: 0.2 }, true);
      world.visit.bare = true;
    }
    else if (e.type === 'reverence') takeBow();
    else if (e.type === 'chante') cheer(e);
    else if (e.type === 'panne') sound.scene('noir', run.sea);
    else if (e.type === 'veilleur') {
      const p = world.project(e.x, e.y, 8);
      ui.float(`${e.lit} sur ${e.of}`, p.x, p.y);
    } else if (e.type === 'fin') {
      endWait = e.result === 'aube' ? 1.5 : 2.4;
      if (e.result === 'aube' && !run.relay) world.dawnGoal = 1;
    }
  }
}

// Les belles séries se disent, les notes en retard aussi, mais pas toutes.
let scolded = -9;
function cheer({ how, chain, x, y }) {
  const p = world.project(x, y, 8);
  if (chain && chain % 10 === 0) ui.float(`${chain} de suite`, p.x, p.y);
  else if (how === 'presque' && night.time - scolded > 3) {
    scolded = night.time;
    ui.float('Un peu tard', p.x, p.y);
  }
}

function followWish(e) {
  const before = wish.count;
  const over = seeWish(wish, e, night);
  if (!over && wish.count === before) return;
  ui.wish(wish);
  if (wish.state !== 'exauce' || !over) return;
  saved().totals.wishes = (saved().totals.wishes ?? 0) + 1;
  if (saved().totals.wishes >= 10) unlockFeat('voeuport');
  earnToken('Vœu exaucé');
}
function earnToken(label) {
  run.tokens = (run.tokens ?? 0) + 1;
  ui.toast({ icon: 'jeton', name: 'Un jeton pour changer les cartes', label });
  sound.play('jeton');
}

// Un imprévu se montre.
function meet(id) {
  const { seen } = saved();
  ui.hint(sayOf(id, run.sea, seen[id]), seen[id] ? 3200 : 7000);
  seen[id] = seen[kindOf(id, run.sea)] = true;
  if (SURPRISE_IDS.every((k) => seen[k])) unlockFeat('imprevus');
}
const ODD_SAYS = {
  coin: () => 'Coin !',
  adopte: (e) => `Adopté ! +${e.points}`,
  pschitt: () => 'Pschitt…',
  salut: (e) => `${e.count} sur ${e.of}`,
  regatiers: (e) => `Toutes saluées ! +${e.points}`,
  arrivee: (e) => `Le spi ${e.color} gagne`,
  pris: (e) => `Coincé ! +${e.points}`,
  file: () => 'Il a filé',
  audience: (e) => `Pile à l’heure ! +${e.points}`,
  impatient: () => 'Trop tard, il boude',
  grogne: () => 'Hmmf… la lumière !',
  reveil: () => 'Réveillé, et fâché',
  songe: (e) => `Il dort toujours ! +${e.points}`,
  vu: (e) => (e.count < e.of ? `Coucou ! ${e.count} sur ${e.of}` : ''),
  surface: (e) => `Trouvé ! +${e.points}`,
  cachette: () => 'Il a gagné, il s’en va',
  ovation: (e) => `Bravo ! +${e.points}`,
  bercail: (e) => (e.count < e.of ? `${e.count} sur ${e.of}` : ''),
  troupeau: (e) => `Tous rentrés ! +${e.points}`,
  fievre: (e) => `Quelle fièvre ! +${e.points}`,
  attente: () => 'À toi !',
  lampe: (e) => (e.count < e.of ? `${e.count} sur ${e.of}` : ''),
  fausse: (e) => (e.left ? 'Raté : regarde encore' : 'Raté'),
  bonsoir: (e) => `Bonsoir, bonsoir ! +${e.points}`,
  courrier: () => 'Le bateau-poste !',
  livre: () => 'Courrier livré',
  plongeuse: () => 'Sidonie plonge',
  corde: () => 'Encore un peu !',
  coffre: () => 'Le coffre !',
  bouquet: (e) => `Un bouquet ! +${e.points}`,
  jardin: (e) => `Le désert est en fleurs ! +${e.points}`,
  ficelle: () => 'La ficelle casse',
  couple: (e) => `Ils se retrouvent ! +${e.points}`,
  bal: (e) => `Que le bal commence ! +${e.points}`,
  manege: (e) => `Tous en selle ! +${e.points}`,
  griffe: () => 'Attrapé !',
};

// Le nom se lit sur la coque quand la lumière la touche pour la première fois.
function readHulls() {
  for (const s of night.ships) {
    const crew = s.lit && s.entered && crews.get(s.id);
    if (!crew || crew.read) continue;
    crew.read = true;
    const p = world.project(s.x, s.y, 0);
    ui.float(crew.hull, p.x, p.y + 34, isRegular(saved().fleet, crew.name) ? 'nom fidele' : 'nom');
  }
}

function logShip(id, home) {
  const crew = crews.get(id);
  if (!crew) return;
  if (enter(saved().fleet, crew.name, home)) captain = crew.name;
  if (Object.keys(saved().fleet).filter((name) => isRegular(saved().fleet, name)).length >= 10) unlockFeat('habitues');
}

// Ysé a remonté le temps : ce naufrage n'est plus au registre.
function unlogShip(id) {
  const page = saved().fleet[crews.get(id)?.name];
  if (page?.lost) page.lost--;
}

const CAUSES = { etoile: 'Touché par une étoile', fantome: 'Le fantôme éteint une lanterne', gel: 'Pris par le gel', tourbillon: 'Avalé par le tourbillon', lave: 'Touché par la lave', pirate: 'Pillé par les pirates', toit: 'Éventré par un toit', ermite: 'Heurté par une maison', nuages: 'Perdu dans les nuages', pic: 'Heurté par un pic', foudre: 'Foudroyé', murene: 'Mordu par une murène', ermitage: 'Écrasé par l’Ermite', sables: 'Avalé par les sables', scorpion: 'Piqué par un scorpion', ver: 'Gobé par Mille-Anneaux', fente: 'Avalé par une fêlure', double: 'Brisé contre son double', gerris: 'Croqué par un gerris', narcisse: 'Renversé par Narcisse', pignon: 'Broyé par un pignon', souris: 'Rongé par une souris', aimant: 'Collé par un aimant', coucou: 'Assommé par un coucou', aiguille: 'Fauché par une aiguille', horloge: 'Brisé contre l’horloge' };
function unlockFeat(id) {
  if (saved().feats[id]) return;
  saved().feats[id] = today();
  save();
  const feat = FEATS.find((f) => f.id === id);
  newFeats.push(feat);
  if (night && !night.over) ui.toast(feat);
  sound.play('exploit');
  if (FEATS.every((f) => f.id === 'cent' || saved().feats[f.id])) unlockFeat('cent');
}

// --- Boucle --------------------------------------------------------------------------

let last = 0;
let stale = true; // l'image affichée n'est plus la bonne
export function advance(dt) {
  readPads(dt);
  if (mode === 'nuit' && night) {
    readInput(dt);
    if (wait > 0) {
      wait -= dt;
      if (run.relay) relay.count(Math.max(0, wait));
      reel.shoot(dt, input, true);
      night.moveBeam(dt, input);
      input.flash = input.mate.flash = false;
    } else {
      // Un pas par image au plus : le mouvement reste lisse à 60, 90 ou 120 images par seconde.
      const time = dt * (unhurried() ? 0.72 : 1);
      const steps = Math.max(1, Math.ceil(time / STEP - 0.01));
      for (let i = 0; i < steps; i++) {
        reel.shoot(time / steps, input);
        night.step(time / steps, run.relay ? relay.steer(night, input, time / steps) : input);
        if (run.relay && !night.over) relay.step(night, time / steps);
        input.flash = input.mate.flash = false;
      }
    }
    if (input.loose) input.push = input.loose = false;
    if ((run.trial || run.helm) && !run.relay) rivals.follow(night);
    const events = night.takeEvents();
    log.step(night, dt, events);
    reel.note(events);
    react(events);
    readHulls();
    if (run.relay) relay.teach();
    else if (night.helm) crossing.teach(night, pointer.touch);
    else if (night.lamparo) fishing.teach(night);
    else if (night.fog) foggy.teach(night);
    else teach();
    ui.updateHud(night, run.score, run.rush && run);
    ui.updateMarks(night, world);
    captions.step(dt, night);
    ui.captions(captions, world);
    if (night.over) {
      endWait -= dt;
      if (endWait <= 0) (run.relay ? () => relay.finish(night) : run.trial ? finishTrial : run.concert ? finishSong : run.helm ? () => crossing.finish(night) : run.lamparo ? () => fishing.finish(night) : run.fog ? () => foggy.finish(night) : run.tale ? finishTale : run.rush ? finishStage : run.tour ? finishStop : finishNight)();
    }
  }
  if (morning > 0 && mode === 'fin' && (morning -= dt) <= 0) (run.tale === 'famille' ? showFamily : ui.taleEnd.bind(ui))({ data: saved(), feats: newFeats });
  strolls.step(dt);
  film.step(dt);
  boite.step(dt);
  radio.step(dt);
  outlook.step(dt);
  credits.step(dt);
  stargazer.step(dt);
  globe.step(dt);
  safari.step(dt);
  seek.step(dt);
  fray.step(dt);
  folk.step(dt);
  awake(mode === 'nuit' || mode === 'film' || radio.playing || outlook.busy || credits.busy || stargazer.busy || globe.playing || safari.busy || seek.busy || fray.busy);
  if (strolls.still || mode === 'atelier') return;
  if (mode === 'photo') world.updateCamera(dt);
  else if (mode !== 'pause') world.update(film.night ?? strolls.night ?? safari.night ?? night, dt);
  sound.update(dt, mode === 'film' ? null : night, input);
}

function frame(now) {
  if (!globalThis.phare.stopped) requestAnimationFrame(frame);
  const ms = now - last;
  last = now;
  const dt = Math.min(0.05, Math.max(0, ms / 1000));
  const quality = mode !== 'film' && tuner.push(ms); // filmer coûte plus que jouer : on ne juge pas là-dessus
  if (quality) {
    world.setQuality(quality);
    saved().sharp = quality;
    save();
  }
  advance(dt);
  // En pause ou devant la liste du cabinet, rien ne bouge : l'image reste, la batterie aussi.
  const still = mode === 'pause' || mode === 'atelier' || strolls.still || radio.asleep;
  if (!still || stale) world.render();
  stale = !still;
  film.develop();
}

function layout() {
  const style = getComputedStyle(document.documentElement);
  const safe = (k) => parseFloat(style.getPropertyValue(k)) || 0;
  world.insets = { top: 58 + safe('--haut'), bottom: 14 };
  world.resize();
  if (mode === 'titre' && ui.onTitle()) world.lampAt = ui.clearing();
  stale = true;
  if ((mode === 'nuit' && misfit()) || (mode === 'pause' && ui.paused())) showPause();
}

function start(carried) {
  load(carried?.save);
  try {
    world = new World(canvas);
    world.marks.known = () => saved().voute.faits;
  } catch (err) {
    console.error(err);
    document.body.insertAdjacentHTML('beforeend', '<p class="panne">Le Phare a besoin de la 3D (WebGL 2). Active l’accélération graphique ou essaie un autre navigateur.</p>');
    return;
  }
  // On repart de la finesse trouvée la dernière fois, l'image est fluide tout de suite.
  const max = world.quality;
  world.quality = Math.min(max, Math.max(0.6, saved().sharp || max));
  tuner = new Tuner({ quality: world.quality, max });
  sound = new Sound();
  world.setPaint(saved().paint);
  ui = new UI({ pause: togglePause, flash: () => (input.flash = mode === 'nuit'), action, setting });
  applySettings();
  layout();
  addEventListener('resize', () => {
    layout();
    if (mode === 'carte') ui.tourChart(run, lanterns());
    if (mode === 'mers') showWorld();
    ui.measure();
    atelier.resize();
    boite.resize();
    stargazer.resize();
    credits.resize();
    globe.resize();
    safari.resize();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'nuit') showPause();
    if (document.hidden) film.hide();
    sound.hidden(document.hidden || radio.still);
    cloud.touch(0); // on part, ou l'on revient d'un autre appareil
    stale = true;
  });
  // Un téléphone à court de mémoire peut reprendre l'image, puis la rendre : la nuit attend.
  canvas.addEventListener('webglcontextlost', () => mode === 'nuit' && showPause());
  canvas.addEventListener('webglcontextrestored', () => {
    stale = true;
    world.warmUp();
  });
  world.setSea(saved().sea, true);
  world.setVillage(villages());
  dressUp();
  toTitle();
  last = performance.now();
  requestAnimationFrame(frame);
  setTimeout(() => world.warmUp(), 400);
  onChange(() => cloud.touch());
  cloud.open();
  goOffline(() => mode === 'titre' && ui.onTitle(), () => ui.onSettings() && openSettings());
}

// Une nouvelle version de la page garde la partie en cours.
globalThis.phare = { advance, get state() { return { mode, night, run, world, ui, input, pointer, seats, sky: stargazer.state, view: outlook.stroll, folk: folk.state, fray: fray.state }; }, actions, film, stopped: false };
const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ save: saved() }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);
