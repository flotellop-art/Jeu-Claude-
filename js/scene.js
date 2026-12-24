// L'image : mer, phare, navires, monstres et effets. Lit l'état d'une nuit, ne le modifie jamais.
import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Group, Mesh, ShaderMaterial,
  Vector2, Vector3, Vector4, Color, DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, ClampToEdgeWrapping,
  AdditiveBlending, DoubleSide, LinearSRGBColorSpace, NoToneMapping,
} from '../vendor/three.min.js';
import * as S from './shaders.js';
import * as M from './models.js';
import * as B from './beasts.js';
import * as Y from './drowned.js';
import * as H from './heights.js';
import { airModel, airTug, drawStrike, handleSky, hover, poseAir, syncVents, trailAir } from './aloft.js';
import * as D from './desert.js';
import * as C from './crystal.js';
import { bakeDistances } from './field.js';
import { DUST, blowDust, burst, drawMired, drawTracks, handleSand, kickDust, sandModel, sandTug, stirMires } from './sandview.js';
import { WHEELS, drawGears, drawSpring, handleGears, toyModel, turnWheels } from './gearview.js';
import * as K from './clockwork.js';
import { LookingGlass, drawCracks, glassMat, glassModel, handleGlass } from './glassview.js';
import { village, movingParts, hearths, viewOf } from './village.js';
import { FOE_VIEWS, BOSS_VIEWS } from './creatures.js';
import { syncFriends } from './sleepers.js';
import { napping } from './epilogue.js';
import { coatOf, lampOf, lightNow } from './paint.js';
import { WindLines } from './windlines.js';
import { Breeze } from './breeze.js';
import { Particles, Ribbons, hex, arr, WARM, DANGER, CREAM, GHOST, FOAM, VIOLET, ICE, LAVA, GOLD, SKY, PINK } from './fx.js';
import { PALETTES, MIST, paletteFor } from './looks.js';
import { PORT, FLASH_TIME, BOMB_TIME } from './sim.js';
import { FLARE_TIME } from './keepers.js';
import { LAMP_R } from './wonders.js';
import { SONG_R } from './tides.js';
import { visible } from './specials.js';
import { GALAS, PLANKTON } from './galas.js';
import { ODD_FX, crateModel, drawOdd } from './oddities.js';
import { drawGhost, newGhost } from './ghostview.js';
import { berniqueOf, clearHelm, drawHelm, newHelm } from './helmview.js';
import { clearDeck, drawDeck } from './safariview.js';
import { firModel, poseSleigh, sleighOf, trailSleigh } from './rideview.js';
import { ART_FX, clearArts, drawArts, newArts } from './artview.js';
import { sleighModel, giftModel } from './noel.js';
import { flySleigh } from './outlookview.js';
import { Festive } from './festive.js';
import { litOf, phaseAt } from './moon.js';
import { WEATHER } from './seas.js';
import { Cradle } from './nacelle.js';
import { SkyMarks } from './skymarks.js';
import { GlobeView } from './globeview.js';

const { shared, waveAt } = S;
// L'anneau qui part du phare quand un pouvoir se déclenche.
const POWER_TINTS = { fantome: GHOST, abordage: GHOST, hourglass: ICE, rebours: ICE, ancre: ICE, grandfeu: GOLD };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);

// Teintes de la nuit suspendue.
const CHURN = 9; // tronçons de sillage où l'eau reste battue
const CALM = new Color('#3b3a86');
const MORNING = new Color(1, 0.62, 0.42); // le bas du ciel au petit jour, dans `SKY_FRAG`
const MIDDAY = new Color(0.80, 0.88, 0.89); // et en plein jour
const LOW_SUN = shared.uSunCol.value.clone(); // la couleur du soleil bas, et celle du soleil haut
const HIGH_SUN = new Color(1, 0.95, 0.84);
const MORNING_SUN = shared.uSun.value.clone();
const TINT = new Color();
const NOONDAY = { noon: 1, sun: [0.60, 0.60, 0.53], moon: [0.5, -0.5, -0.7] }; // le soleil dans le dos de qui regarde l'île
const CALM_MOON = new Color('#8f96e8');
// Ce qu'on voit à l'horizon de chaque mer, sur l'accueil.
const FAR = { glace: { make: B.iceCliffs }, feu: { make: B.volcano, at: [-104, -2, -262], size: 0.72, fog: 0.72 }, ys: { make: Y.brokenDyke, fog: 0.85 }, bout: { make: B.worldEdge }, ciel: { make: H.peaks }, sable: { make: D.mesas, fog: 0.8 }, miroir: { make: C.stillWaves, fog: 0.8 }, meca: { make: K.works, fog: 0.82 } };
const GATES = [SKY, PINK];
// À pied, la nuit doit rester une nuit : c'est aux lanternes et au sapin de briller.
const WALK = { cap: 0.72, glace: 0.62, feu: 0.95, ys: 0.8, bout: 0.8, ciel: 0.8, sable: 0.8, miroir: 0.85, meca: 0.85 };
// Un peu plus de clarté sur l'île quand on la visite de nuit.
const LIFT = { cap: 0.55, glace: 0.12, feu: 0.5, ys: 0.45, bout: 0.25, ciel: 0.3, sable: 0.45, miroir: 0.5, meca: 0.5 };

// La lumière du phare, plus dorée à deux pour se distinguer de la bleue.
const GOLD_BEAM = [1, 0.8, 0.46];

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(28, 1, 1, 2600);
    this.time = 0;
    this.quality = Math.min(2, globalThis.devicePixelRatio || 1);
    this.insets = { top: 60, bottom: 20 };
    this.view = 0; // 0 : écran titre, 1 : jeu
    this.pulse = 0; // de 0 à 1 : la lampe suit la musique de Radio-Port
    this.rig = []; // les pièces montées sur la Bernique : voir rigging.js
    this.follower = null; // et où passait le bateau, dans une traversée : voir helmview.js
    this.phantom = null; // où passe le fantôme d'une épreuve : voir ghostview.js
    this.lampAt = null; // à l'accueil, la hauteur d'écran où montrer la lampe, en pixels
    this.viewGoal = 0;
    this.dawn = 0;
    this.dawnGoal = 0;
    this.noon = 0;
    this.sunUp = 0;
    this.daylight = null; // { noon, sun, moon } : la vraie lumière du moment, voir outlook.js
    this.traffic = null; // les navires qui passent, à la place de ceux de l'accueil
    this.passing = null; // le traîneau du 24, voir shots.js
    this.flash = 0;
    this.calm = 0; // nuit suspendue, de 0 à 1
    this.bolt = null; // trait du harpon
    this.fleet = false; // les navires perdus rentrent, une fois la tour abattue
    this.nextRing = 0;
    this.lightningFx = 0;
    this.shake = 0;
    this.blackout = 0;
    this.bounds = { w: 81, h: 145 };
    this.ships = new Map();
    this.reefs = new Map();
    this.ice = new Map();
    this.bombs = new Map();
    this.stars = new Map();
    this.gates = new Map();
    this.bells = new Map();
    this.vents = new Map();
    this.gifts = new Map();
    this.sleigh = null;
    this.odd = new Map(); // les morceaux d'un imprévu
    this.windLines = new WindLines();
    this.gusts = 0; // secondes de vent levé, quand le temps tourne
    this.foes = new Map();
    this.boss = null;
    this.friends = new Map(); // maîtres apprivoisés, dans la dernière nuit puis sur l'accueil
    this.gazing = false; // la lampe regarde le ciel
    this.nap = ''; // qui dort près de l'île sur l'accueil : personne, le 'maître' de la mer, ou 'tous'
    this.kin = false; // les huit maîtres ont posé ensemble : les derniers venus dorment là aussi
    this.sleepers = { key: '', list: [] };
    this.geo = {};
    this.gala = { parts: [] }; // ce que montre une grande nuit
    this.seaId = 'cap';
    this.pal = PALETTES.cap.calme;
    this.sky = {};
    this.palNow = {};
    for (const k in this.pal) this.palNow[k] = hex(this.pal[k]);
    this.cloud = { value: 0 }; // 1 au-dessus des nuages
    this.sand = { value: 0 }; // 1 dans la Mer de sable
    this.glass = { value: 0 }; // 1 sur la Mer miroir, 0.5 si le téléphone peine à dessiner le reflet
    this.gears = { value: 0 }; // 1 sur la Mer mécanique
    this.looking = new LookingGlass(this);
    this.cosmos = { value: 0 }; // 1 au bout du monde : étoiles dans l'eau, voie lactée, mer qui tombe
    this.phase = { value: phaseAt(Date.now()) }; // l'âge de la lune
    this.moonDisc = new Vector3(0.34, 0.33, -0.88); // où elle est ; sa longueur donne sa taille
    this.buildSky();
    this.buildSea();
    this.buildLight();
    this.island = new Mesh(new BufferGeometry(), this.objMat());
    this.lamp = []; // couleur de la lumière à cet instant
    this.setPaint({});
    this.scene.add(this.island);
    this.village = new Mesh(new BufferGeometry(), this.objMat());
    this.scene.add(this.village);
    this.festive = new Festive(this);
    this.built = {}; // constructions debout, par mer
    this.movers = [];
    this.hearths = [];
    this.visit = null; // promenade autour de l'île : { yaw, elev, zoom, spot, idle }
    this.visiting = 0;
    this.visitCam = { target: new Vector3(0, 8, 0), dist: 70, elev: 0.35, yaw: 0.42 };
    // Volcan ou falaises de glace, à l'horizon : une brume à eux, pour garder leur silhouette.
    this.far = new Mesh(new BufferGeometry(), this.objMat({ base: 1.4 }));
    this.farFog = new Color();
    Object.assign(this.far.material.uniforms, { uFog: { value: this.farFog }, uFogRange: { value: new Vector2(120, 760) } });
    this.far.visible = false;
    this.scene.add(this.far);
    this.buildWeather();
    this.gulls = Array.from({ length: 6 }, (_, i) => {
      const mesh = new Mesh(this.model('mouette', M.gullModel), this.objMat({ defines: { WING: 1 }, flap: 5 + i * 0.4, base: 1.8 }));
      this.scene.add(mesh);
      return mesh;
    });
    this.ribbons = new Ribbons(this.scene);
    this.soft = new Particles(this.scene, false);
    this.glow = new Particles(this.scene, true);
    this.arts = newArts();
    this.helm = newHelm();
    this.deck = null; // en balade : voir safariview.js
    this.crowd = null; // les gardiens, à pied sur l'île : voir seekview.js
    this.snowing = 0; // il neige, même de jour, pour la bataille
    this.marks = new SkyMarks(this.scene);
    this.breeze = new Breeze();
    this.breeze.hang(this);
    this.bakeField([]);
    this.resize();
  }

  objMat(opts = {}) {
    return new ShaderMaterial({
      uniforms: {
        ...shared,
        uSeen1: { value: 0 }, uOpacity: { value: opts.opacity ?? 1 }, uHurt: { value: 0 }, uWraith: { value: 0 }, uPlain: { value: 0 }, uBase: { value: opts.base ?? 1 },
        uTint: { value: new Color(1, 1, 1) }, uBend: { value: 0 }, uFlap: { value: opts.flap ?? 17 },
        uHide: { value: 0 }, uVeil: { value: this.palNow.deep },
      },
      defines: opts.defines ?? {},
      vertexShader: S.OBJ_VERT, fragmentShader: S.OBJ_FRAG, side: DoubleSide,
      transparent: (opts.opacity ?? 1) < 1,
    });
  }

  // Prépare pendant l'accueil ce qui ne se montre qu'en pleine nuit : sans cela, le premier kraken fige l'image
  // le temps que le téléphone compile son programme. Gardés en réserve, ces programmes ne se refont plus.
  warmUp() {
    if (!this.warm) {
      this.warm = new Group();
      const dot = new BufferGeometry();
      dot.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
      const kinds = [{ opacity: 0.5 }, ...['WING', 'SHADE', 'TENTACLE', 'JELLY', 'FLOWER'].map((id) => ({ defines: { [id]: 1 } }))];
      for (const material of [this.mist.material, this.rain.material, ...kinds.map((o) => this.objMat(o))]) this.warm.add(new Mesh(dot, material));
    }
    this.renderer.compileAsync(this.warm, this.camera, this.scene);
  }

  buildSky() {
    const g = new BufferGeometry();
    const p = [];
    const R = 1000;
    const N = 24;
    const at = (i, j) => {
      const a = (i / N) * Math.PI * 2;
      const e = (j / 10) * Math.PI - Math.PI / 2;
      return [Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < 10; j++) p.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    this.skyMat = new ShaderMaterial({
      uniforms: {
        uTop: { value: this.palNow.top }, uHorizon: { value: this.palNow.horizon }, uMoonDir: shared.uMoonDir,
        uMoonDisc: { value: new Vector3(0.34, 0.33, -0.88) }, uSunCol: shared.uSunCol, uTime: shared.uTime, uDawn: shared.uDawn, uNoon: shared.uNoon, uSun: shared.uSun, uAurora: { value: 0 }, uCosmos: this.cosmos, uFlip: shared.uFlip, uPhase: this.phase,
      },
      vertexShader: S.SKY_VERT, fragmentShader: S.SKY_FRAG, side: DoubleSide, depthWrite: false,
    });
    const sky = new Mesh(g, this.skyMat);
    sky.frustumCulled = false;
    sky.renderOrder = -1;
    this.sky = sky;
    this.scene.add(sky);
  }

  buildSea() {
    // Maillage serré près du phare, étiré jusqu'à l'horizon.
    const N = 132;
    const pos = new Float32Array((N + 1) * (N + 1) * 3);
    const warp = (u) => Math.sign(u) * (Math.abs(u) * 118 + Math.pow(Math.abs(u), 9) * 1900);
    let k = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      pos[k++] = warp((i / N) * 2 - 1);
      pos[k++] = 0;
      pos[k++] = warp((j / N) * 2 - 1);
    }
    const idx = new Uint32Array(N * N * 6);
    k = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + 1;
      const c = a + N + 1;
      const d = c + 1;
      // Diagonales alternées
      if ((i + j) % 2) idx.set([a, c, b, b, c, d], k);
      else idx.set([a, c, d, a, d, b], k);
      k += 6;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setIndex(new BufferAttribute(idx, 1));
    this.fieldTex = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat, UnsignedByteType);
    this.seaU = {
      ...shared, uSwell: S.swell, uGlint: { value: 1 }, uRoad: { value: new Vector2(0, 0) }, uMoonAt: { value: new Vector4(0, 1, 0, 0) }, uCosmos: this.cosmos, uCloud: this.cloud, uSand: this.sand, uGlass: this.glass, uMirror: { value: this.fieldTex }, uTide: { value: new Vector2(0, 0) },
      uTrail: { value: this.fieldTex }, uPlankton: { value: 0 }, uBloom: { value: 0 },
      uField: { value: this.fieldTex }, uFieldSize: { value: new Vector2(100, 100) }, uFieldAt: { value: 0 }, uHere: { value: new Vector3(0, 0, 176) }, uSeen: { value: new Array(S.MOST.reefs).fill(0) },
      uDeep: { value: this.palNow.deep }, uMid: { value: this.palNow.mid }, uLit: { value: this.palNow.lit }, uFoam: { value: this.palNow.foam },
      uGlows: { value: Array.from({ length: S.MOST.glows }, () => new Vector4()) }, uGlowCols: { value: Array.from({ length: S.MOST.glows }, () => new Vector3()) },
      uIce: { value: Array.from({ length: S.MOST.ice }, () => new Vector4()) }, uPools: { value: Array.from({ length: S.MOST.pools }, () => new Vector4(0, 0, 0, 1)) },
      uMany: { value: new Vector3() }, uGears: this.gears, uWheels: { value: Array.from({ length: WHEELS }, (_, i) => new Vector4(i, 0, 1, 0)) },
    };
    this.sea = new Mesh(g, new ShaderMaterial({ uniforms: this.seaU, vertexShader: S.SEA_VERT, fragmentShader: S.SEA_FRAG }));
    this.sea.frustumCulled = false;
    this.scene.add(this.sea);
  }

  buildLight() {
    const seg = 28;
    const rows = 8;
    const cone = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const b = ((i + 1) / seg) * Math.PI * 2;
      const t = j / rows;
      const u = (j + 1) / rows;
      cone.push(a, t, b, t, b, u, a, t, b, u, a, u);
    }
    const g = new BufferGeometry();
    g.setAttribute('cone', new BufferAttribute(new Float32Array(cone), 2));
    g.setAttribute('position', new BufferAttribute(new Float32Array((cone.length / 2) * 3), 3));
    const make = (aim, col = shared.uBeamCol) => {
      const mesh = new Mesh(g, new ShaderMaterial({
        uniforms: { uLamp: shared.uLamp, uAim: aim, uBeamCol: col, uTime: shared.uTime, uFlip: shared.uFlip, uStrength: shared.uHaze },
        vertexShader: S.BEAM_VERT, fragmentShader: S.BEAM_FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 7;
      this.scene.add(mesh);
      return mesh;
    };
    this.beam1 = make(shared.uSpot);
    this.sideBeams = [shared.uSpot2, shared.uSpot3, shared.uSpot4].map((aim) => ({ aim, mesh: make(aim) }));
    this.sideBeams.push({ aim: shared.uMate, mesh: make(shared.uMate, shared.uMateCol) });
    // Le reflet de chaque lumière, dans la Mer miroir
    this.twins = [0, 1].map(() => ({ value: new Vector4(0, 0, 1, 0) }));
    for (const aim of this.twins) this.sideBeams.push({ aim, mesh: make(aim, shared.uTwinCol) });
    // Le fantôme d'une épreuve
    this.ghost = newGhost();
    this.sideBeams.push({ aim: this.ghost.aim, mesh: make(this.ghost.aim, this.ghost.col) });
  }

  buildWeather() {
    const quad = (pts) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(pts.flat()), 3));
      return g;
    };
    const R = 130;
    this.mist = new Mesh(quad([[-R, 3, -R], [-R, 3, R], [R, 3, R], [-R, 3, -R], [R, 3, R], [R, 3, -R]]), new ShaderMaterial({
      uniforms: { ...shared, uDensity: { value: 0 }, uMist: { value: new Color(0.62, 0.72, 0.74) } },
      vertexShader: S.MIST_VERT, fragmentShader: S.MIST_FRAG, transparent: true, depthWrite: false, side: DoubleSide,
    }));
    this.mist.renderOrder = 5;
    this.rain = new Mesh(quad([[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, -1, 0], [1, 1, 0], [-1, 1, 0]]), new ShaderMaterial({
      uniforms: { uTime: shared.uTime, uFlash: shared.uFlash, uRain: { value: 0 }, uSnow: { value: 0 }, uAsh: { value: 0 }, uAspect: { value: 1 } },
      vertexShader: S.RAIN_VERT, fragmentShader: S.RAIN_FRAG, transparent: true, depthWrite: false, depthTest: false,
    }));
    this.rain.renderOrder = 20;
    for (const m of [this.mist, this.rain]) {
      m.frustumCulled = false;
      m.visible = false;
      this.scene.add(m);
    }
  }

  updateWeather(night, dt) {
    const sky = night?.plan.sky ?? {};
    const ease = Math.min(1, dt * 1.2);
    const mist = this.mist.material.uniforms;
    mist.uDensity.value += ((sky.mist ?? 0) - mist.uDensity.value) * ease;
    mist.uMist.value.setRGB(...MIST[this.seaId]);
    this.mist.visible = mist.uDensity.value > 0.02;
    // Dans la brume, le faisceau se voit de loin. Vu du bateau, il passe juste devant les yeux : plus léger.
    shared.uHaze.value = (1.35 + mist.uDensity.value * 1.3) * (night?.helm ? 0.62 : 1);
    const falling = this.rain.material.uniforms;
    for (const [key, name] of [['uRain', 'rain'], ['uSnow', 'snow'], ['uAsh', 'ash']]) {
      // Sur l'accueil de la Banquise, il neige un peu. Au Cap aussi, à Noël.
      const want = name === 'snow' && this.snowing ? this.snowing : (sky[name] ?? (!night && !this.gazing && name === 'snow' ? (this.seaId === 'glace' ? 0.55 : this.noel && this.seaId === 'cap' ? 0.4 : 0) : 0)) * (1 - this.dawn);
      falling[key].value += (want - falling[key].value) * ease;
    }
    falling.uAspect.value = this.w / this.h;
    // Elle tient au sol pendant la bataille, et au Cap à Noël. Elle a fondu quand une nuit commence, ou quand on repeint la tour.
    const white = this.snowing || (this.noel && this.seaId === 'cap' && !night && !this.cradle) ? 1 : 0;
    // En arrivant sur une autre mer, on la trouve déjà blanche.
    const there = this.whiteAt === this.seaId;
    this.whiteAt = this.seaId;
    shared.uWhite.value = there ? clamp01(shared.uWhite.value + (white ? 0.45 : -0.7) * dt) : white;
    this.rain.visible = Math.max(falling.uRain.value, falling.uSnow.value, falling.uAsh.value) > 0.02;
    // Par ciel dégagé, la lune trace une route sur l'eau, ailleurs chaque nuit.
    const road = this.seaU.uRoad.value;
    const veiled = sky.storm || sky.rain || sky.snow || sky.ash || (sky.mist ?? 0) > 0.2;
    road.x += ((!night || veiled ? 0 : sky.clear ? 0.8 : 0.2 + 0.3 * litOf(this.phase.value)) - road.x) * ease;
    if (night && this.moonlit !== night) {
      this.moonlit = night;
      road.set(0, -(night.reefs[0]?.x ?? 14));
    }
    this.hangMoon(veiled ? 0 : litOf(this.phase.value), ease);
    this.marks.update(this.seaId, this.gazing || (this.view > 0.7 && !this.helm.chase) ? 0 : (1 - this.dawn) * (night && veiled ? 0.15 : night ? 0.6 : 1), dt);
    const aurora = this.skyMat.uniforms.uAurora;
    aurora.value += ((sky.aurora ?? (this.seaId === 'glace' && !night ? 1 : 0)) - aurora.value) * ease;
    // Les mouettes sortent avec le jour.
    this.gulls.forEach((g, i) => {
      g.visible = this.dawn > 0.15;
      if (!g.visible) return;
      const a = this.time * (0.22 + i * 0.02) + i * 1.9;
      const r = 13 + i * 4.5;
      g.position.set(Math.cos(a) * r * 1.2, 21 + i * 1.6 + Math.sin(this.time * 0.8 + i) * 1.4 + (1 - this.dawn) * 30, Math.sin(a) * r + 6);
      g.rotation.y = -(a + Math.PI / 2);
      g.scale.setScalar(1.35);
    });
  }

  // Champ calculé une fois par changement de récifs : distance, ombre portée et numéro du rocher.
  bakeField(reefs) {
    const w = this.bounds.w + 40;
    const h = this.bounds.h + 40;
    const nx = 176;
    const down = this.bounds.y ?? 0;
    const ny = Math.max(64, Math.min(down ? 640 : 320, Math.round((nx * h) / w)));
    const data = bakeDistances(reefs, w, h, nx, ny, S.MOST.reefs - 1, S.ROOFS, down);
    this.fieldTex.dispose();
    this.fieldTex = new DataTexture(data, nx, ny, RGBAFormat, UnsignedByteType);
    this.fieldTex.minFilter = this.fieldTex.magFilter = LinearFilter;
    this.fieldTex.wrapS = this.fieldTex.wrapT = ClampToEdgeWrapping;
    this.fieldTex.needsUpdate = true;
    this.seaU.uField.value = this.fieldTex;
    if (!this.gala.tex) this.seaU.uTrail.value = this.fieldTex;
    this.seaU.uFieldSize.value.set(w, h);
    this.seaU.uFieldAt.value = down;
    this.reefKey = reefs.map((r) => r.id).join();
  }

  // --- Cadre et caméra ------------------------------------------------------

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(this.quality);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fitCamera();
  }

  setQuality(q) {
    if (Math.abs(q - this.quality) < 0.01) return;
    this.quality = q;
    this.renderer.setPixelRatio(q);
    this.renderer.setSize(this.w, this.h, false);
  }

  // Format de mer adapté à l'écran, compte tenu de l'inclinaison de la caméra.
  playAspect() {
    return (this.w * 0.88) / Math.max(1, this.h - this.insets.top - this.insets.bottom);
  }

  setCam(cam, target, dist, elev, yaw = 0) {
    const c = Math.cos(elev);
    cam.position.set(target.x + Math.sin(yaw) * c * dist, target.y + Math.sin(elev) * dist, target.z + Math.cos(yaw) * c * dist);
    cam.lookAt(target);
  }

  // Cherche le recul qui fait tenir toute la mer dans l'écran, sous les compteurs.
  fitCamera() {
    const cam = this.camera;
    const elev = 1.06;
    const { w, h } = this.bounds;
    const top = 1 - (2 * this.insets.top) / this.h;
    const bottom = -1 + (2 * this.insets.bottom) / this.h;
    const target = new Vector3(0, 0, 0);
    let dist = 200;
    const v = new Vector3();
    cam.fov = 28;
    cam.updateProjectionMatrix();
    for (let i = 0; i < 40; i++) {
      this.setCam(cam, target, dist, elev);
      cam.updateMatrixWorld(true);
      let minY = 9;
      let maxY = -9;
      let maxX = 0;
      for (const [x, z] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]]) {
        v.set(x, 0, z).project(cam);
        minY = Math.min(minY, v.y);
        maxY = Math.max(maxY, v.y);
        maxX = Math.max(maxX, Math.abs(v.x));
      }
      const scale = Math.max((maxY - minY) / (top - bottom), maxX / 1.0);
      dist *= lerp(1, scale, 0.8);
      const mid = (maxY + minY) / 2 - (top + bottom) / 2;
      target.z -= mid * dist * 0.27;
    }
    this.playCam = { target, dist, elev, yaw: 0 };
    // Écran titre : au ras de l'eau, phare décalé pour laisser la place au titre. Sur un téléphone debout, il est derrière.
    const tall = this.w / this.h < 0.85;
    this.titleCam = tall
      ? { target: new Vector3(this.w > 620 ? -11.5 : 0, 17.5, 0), dist: 74, elev: 0.045, yaw: 0.42 }
      : { target: new Vector3(-13 * Math.min(1.5, this.w / this.h / 1.5), 11.5, 0), dist: 58, elev: 0.05, yaw: 0.42 };
    this.titleCam.rest = this.titleCam.target.y;
    this.titleFov = tall ? 42 : 36;
  }

  updateCamera(dt) {
    this.view += (this.viewGoal - this.view) * Math.min(1, dt * 2.2);
    if (Math.abs(this.viewGoal - this.view) < 0.0015) this.view = this.viewGoal;
    const k = smooth(clamp01(this.view));
    const a = this.titleCam;
    const b = this.playCam;
    // Un accueil bien rempli couvre la tour : on descend la caméra jusqu'à ce que sa lampe passe au-dessus du menu.
    const tall = 2 * a.dist * Math.tan((this.titleFov * Math.PI) / 360);
    const low = this.lampAt === null ? a.rest : Math.min(a.rest, shared.uLamp.value.y - (0.5 - this.lampAt / this.h) * tall);
    a.target.y += (low - a.target.y) * (this.view > 0.98 ? 1 : Math.min(1, dt * 3));
    this.seaU.uGlint.value = 1 - k;
    const sway = (1 - k) * Math.sin(this.time * 0.12) * 0.09;
    const target = a.target.clone().lerp(b.target, k);
    let [dist, elev, yaw] = [lerp(a.dist, b.dist, k), lerp(a.elev, b.elev, k), lerp(a.yaw, 0, k) + sway];
    let fov = lerp(this.titleFov, 28, k);
    const helm = this.helm.chase;
    if (helm) {
      target.copy(helm.target);
      [dist, elev, yaw, fov] = [helm.dist, helm.elev, helm.yaw, helm.fov];
      this.seaU.uGlint.value = 1;
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const s = this.shake * this.shake * (helm ? 0.9 : 2.4) * (this.reduced ? 0.15 : 1);
      target.x += Math.sin(this.time * 61) * s;
      target.z += Math.cos(this.time * 47) * s;
    }
    const v = this.followVisit(dt);
    const lift = lerp(LIFT[this.seaId], -0.1, shared.uWhite.value); // la neige est déjà bien assez claire
    const light = this.deck?.walk ? WALK[this.seaId] : 1 + lift * (this.helm.chase || this.deck ? 1 : v);
    for (const m of [this.island, this.village, ...this.movers.map((o) => o.mesh)]) m.material.uniforms.uBase.value = light;
    if (v > 0) {
      const c = this.visitCam;
      this.seaU.uGlint.value = Math.max(1 - k, v);
      target.lerp(c.target, v);
      [dist, elev, yaw, fov] = [lerp(dist, c.dist, v), lerp(elev, c.elev, v), lerp(yaw, c.yaw, v), lerp(fov, this.titleFov, v)];
    }
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.setCam(this.camera, target, dist, elev, yaw);
    this.camera.updateMatrixWorld(true);
    const far = this.camera.position.length();
    if (this.deck) return this.lookOut();
    const up = helm ? 0 : k * (1 - v); // au ras de l'eau, l'horizon se perd dans la brume
    shared.uFogRange.value.set(helm ? 110 : lerp(70, far + 60, up), helm ? 820 : lerp(560, far + 420, up));
  }

  // Du pont l'appareil photo à la main, ou à pied sur l'île : `deck` dit où l'on est, où l'on regarde et ce que voit l'objectif.
  lookOut() {
    const { camera: cam, deck: { x, y, high, yaw, pitch, fov, roll } } = this;
    this.seaU.uGlint.value = 1;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.position.set(x, high, y);
    const c = Math.cos(pitch);
    cam.lookAt(x + Math.cos(yaw) * c, high + Math.sin(pitch), y + Math.sin(yaw) * c);
    cam.rotateZ(roll);
    cam.updateMatrixWorld(true);
    shared.uFogRange.value.set(110, 820);
  }

  // Promenade autour de l'île : la caméra tourne sous le doigt, ou s'approche d'une construction.
  startVisit(i = -1) {
    this.visit = { yaw: 0.42, elev: 0.3, spot: i, idle: 0 };
    if (i >= 0) this.lookAtSpot(i);
    if (this.visiting < 0.01) Object.assign(this.visitCam, { yaw: this.visit.yaw, elev: this.visit.elev });
  }
  // `tower` : la tour en gros plan, ou 'tout' pour la voir du quai jusqu'à la pointe du toit.
  lookAtSpot(i, tower = false) {
    const v = this.visit;
    v.spot = i;
    v.tower = tower;
    v.idle = 0;
    v.elev = tower ? (tower === 'tout' ? 0.24 : tower === 'facade' ? 0.06 : 0.12) : i < 0 ? 0.3 : 0.42;
    // Le plus court chemin autour du phare.
    const yaw = i < 0 ? 0.42 : viewOf(this.seaId, i).yaw + 0.25;
    v.yaw += Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw));
  }
  // Une chose seule au large, pour le cabinet. `frame` : sa place et sa taille, relues à chaque image.
  // `fly` : la caméra descend vers son sujet au lieu d'y être déjà.
  startShow(frame, { yaw, elev }, fly = false) {
    this.visit = { yaw, elev, spot: -1, idle: 0, zoom: 1, frame, still: fly, pan: new Vector3() };
    if (!fly) this.visiting = 1;
    const { s, dist, eye } = this.frameVisit(this.w / this.h);
    Object.assign(this.visitCam, { yaw: yaw - 0.5, elev: elev + 0.15, dist: dist * 1.25 }).target.set(s.x, eye, s.z);
  }
  // Glisse le cadre sous deux doigts, dans le plan de l'écran.
  panVisit(dx, dy) {
    const v = this.visit;
    if (!v.pan) return;
    const { half, dist } = this.frameVisit(this.w / this.h);
    const k = (2 * half * dist) / this.h;
    const [c, s, up] = [Math.cos(v.yaw), Math.sin(v.yaw), Math.sin(v.elev)];
    v.pan.x += (-c * dx - s * up * dy) * k;
    v.pan.y += Math.cos(v.elev) * dy * k;
    v.pan.z += (s * dx - c * up * dy) * k;
    v.pan.clampLength(0, 60);
    v.idle = 0;
  }
  // Rapproche ou éloigne la caméra : `k` au-dessus de 1 rapproche.
  zoomVisit(k) {
    const v = this.visit;
    v.zoom = Math.max(0.6, Math.min(2.6, (v.zoom ?? 1) * k));
    v.idle = 0;
  }
  // Combien d'unités de la scène fait un pixel, là où l'on regarde.
  visitScale() {
    const { half, dist } = this.frameVisit(this.w / this.h);
    return (2 * half * dist) / this.h;
  }
  turnVisit(dx, dy) {
    const v = this.visit;
    v.yaw -= dx * 0.008;
    v.elev = Math.max(0.1, Math.min(1.25, v.elev + dy * 0.005));
    v.idle = 0;
  }
  // Ce qu'on cadre pendant la visite, pour une image `wide` fois plus large que haute.
  frameVisit(wide) {
    const { spot, tower, frame, pan, zoom = 1, lift, whole } = this.visit;
    const near = spot >= 0;
    // Sur le chantier du peintre : la tour entière, ou assez près pour viser un carreau du doigt.
    if (tower === 'facade') {
      const half = Math.tan((this.titleFov * Math.PI) / 360);
      const tall = whole ? (wide > 1.1 ? 12 : 17.5) : wide > 1.1 ? 5 : 7;
      return { half, near, eye: whole ? 12.4 : lift, s: { x: 0, z: 0 }, dist: Math.max(4.2 / (half * wide), tall / half) / zoom };
    }
    // Un coin du village, la tour chez le peintre, ou l'île entière.
    const f = frame && { ...frame() };
    if (f && pan) [f.x, f.eye, f.z] = [f.x + pan.x, Math.max(0, f.eye + pan.y), f.z + pan.z];
    const [across, tall, eye] = f ? [f.wide / 1.7, f.tall / 1.4, f.eye] : near ? [5.2, 6.5, 5] : tower === 'tout' ? [12, 21, 13] : tower ? [7.5, 14, 12.5] : [13.5, 17, 8.5];
    const half = Math.tan((this.titleFov * Math.PI) / 360);
    return { half, near, eye, s: f ?? (near ? viewOf(this.seaId, spot) : { x: 0, z: 0 }), dist: Math.max(across / (half * wide), tall / half) / zoom };
  }
  // La boule à neige prend toute l'image ; `null` la range.
  showGlobe(on) {
    if (on === !!this.globe) return;
    if (on) this.globe = new GlobeView(this);
    else {
      this.globe.close();
      this.globe = null;
      this.fitCamera();
    }
  }
  // Une photo de la visite, sans les menus, aux dimensions demandées.
  photo(w, h) {
    const { eye, s, dist } = this.frameVisit(w / h);
    const { camera } = this;
    return this.shoot(w, h, () => {
      camera.updateProjectionMatrix();
      this.setCam(camera, new Vector3(s.x, eye, s.z), dist * (this.visit.frame ? 1 : this.visit.spot < 0 ? 0.92 : 1.05), this.visitCam.elev, this.visitCam.yaw);
      camera.updateMatrixWorld(true);
    });
  }
  // Une photo prise à hauteur d'homme : `deck`, comme pour lookOut.
  snap(w, h, deck) {
    const { deck: kept, rain, rain: { visible } } = this;
    this.deck = deck;
    rain.visible = false; // un flocon devant l'objectif gâcherait tout
    const shot = this.shoot(w, h, () => this.lookOut(), () => (this.deck = kept));
    rain.visible = visible;
    return shot;
  }
  // `aim` place la caméra ; `after` remet ce qu'il faut avant de revenir à l'écran.
  shoot(w, h, aim, after) {
    const { renderer, camera } = this;
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    aim();
    this.render();
    const out = document.createElement('canvas');
    [out.width, out.height] = [w, h];
    out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    after?.();
    this.resize();
    this.updateCamera(0);
    this.render();
    return out;
  }
  // L'île telle qu'elle est en ce moment, pour la une du journal.
  press(w, h) {
    const { visit } = this;
    const { yaw, elev } = this.visitCam;
    const falls = this.rain.visible;
    this.visit = { yaw: 0.42, elev: 0.2, spot: -1, idle: 0 };
    Object.assign(this.visitCam, { yaw: 0.42, elev: 0.2 });
    this.rain.visible = false;
    const shot = this.photo(w, h);
    this.rain.visible = falls;
    this.visit = visit;
    Object.assign(this.visitCam, { yaw, elev });
    this.updateCamera(0);
    this.render();
    return shot;
  }
  // Un tirage de la nuit en cours, cadré exprès : `frame` et `look` comme pour `startShow`.
  portrait(night, w, h, frame, look) {
    this.candid = true;
    // La lampe éclaire derrière tout le monde : devant, elle ferait une tache.
    const { x, y } = night.beam;
    Object.assign(night.beam, { x: 0, y: -night.hh * 0.8 });
    this.update(night, 0);
    this.startShow(() => frame, look, true);
    Object.assign(this.visitCam, look);
    const falls = this.rain.visible;
    this.rain.visible = false; // un flocon devant l'objectif gâcherait tout
    const shot = this.photo(w, h);
    this.rain.visible = falls;
    this.visit = null;
    this.visiting = 0;
    this.candid = false;
    Object.assign(night.beam, { x, y });
    this.update(night, 0);
    return shot;
  }
  // Une vignette carrée de la pièce en scène, dans un coin de l'image. Le menu la cache pendant ce temps.
  thumb(size) {
    const { eye, s, dist } = this.frameVisit(1);
    const { renderer, camera } = this;
    const side = Math.min(size / this.quality, this.w, this.h);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
    this.setCam(camera, new Vector3(s.x, eye, s.z), dist, this.visit.elev, this.visit.yaw);
    camera.updateMatrixWorld(true);
    renderer.setViewport(0, 0, side, side);
    this.render();
    const out = document.createElement('canvas');
    out.width = out.height = size;
    const px = side * this.quality;
    out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, size, size);
    renderer.setViewport(0, 0, this.w, this.h);
    camera.aspect = this.w / this.h;
    return out;
  }
  // Avance la promenade. Renvoie sa part dans le cadrage, de 0 à 1.
  followVisit(dt) {
    this.visiting += ((this.visit ? 1 : 0) - this.visiting) * Math.min(1, dt * 3);
    if (Math.abs((this.visit ? 1 : 0) - this.visiting) < 0.002) this.visiting = this.visit ? 1 : 0;
    const v = this.visit;
    const c = this.visitCam;
    if (v) {
      v.idle += dt;
      if (v.spot < 0 && v.idle > 2.5 && !v.still) v.yaw += dt * 0.09;
      const wide = this.w / this.h;
      const { half, near, s, dist, eye } = this.frameVisit(wide);
      // La légende prend le bas de l'écran, ou sa gauche sur un téléphone couché : on vise à côté du sujet.
      const yard = v.tower === 'facade';
      const flat = (this.h < 480 && wide > 1.2) || (v.tower && wide > 1.1) || (!v.frame && wide > 1.25 && this.w > 760);
      const aside = flat && !v.bare ? dist * half * wide * 0.3 : 0;
      const below = flat || v.bare ? 0 : dist * half * (yard ? 0.37 : wide < 0.85 ? 0.3 : 0.2);
      const goal = new Vector3(s.x - Math.cos(c.yaw) * aside, eye - below, s.z + Math.sin(c.yaw) * aside);
      const e = Math.min(1, dt * 3.2);
      c.target.lerp(goal, v.frame ? Math.min(1, dt * 9) : e);
      c.dist += (dist - c.dist) * e;
      c.elev += (v.elev - c.elev) * Math.min(1, dt * 7);
      c.yaw += (v.yaw - c.yaw) * Math.min(1, dt * (v.idle < 0.3 ? 12 : 3.2));
    }
    return smooth(this.visiting);
  }

  // Le regard qui passe par un pixel de l'écran : d'où il part, et vers où.
  ray(px, py) {
    const o = this.camera.position;
    return { o, d: new Vector3((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.camera).sub(o) };
  }
  // Point de la mer sous un pixel de l'écran.
  pick(px, py) {
    const { o, d: v } = this.ray(px, py);
    if (v.y > -0.01) v.y = -0.01;
    const t = -o.y / v.y;
    return { x: o.x + v.x * t, y: o.z + v.z * t };
  }

  // La lumière qu'on choisit pour regarder l'île : 0 la nuit, 1 l'aube, 2 le plein jour.
  get hour() { return this.daylight ? 2 : this.dawnGoal > 0 ? 1 : 0; }
  set hour(h) {
    this.dawnGoal = h ? 1 : 0;
    this.daylight = h === 2 ? NOONDAY : null;
  }
  get lampHeight() { return shared.uLamp.value.y; }
  project(x, y, z = 0) {
    const v = new Vector3(x, z, y).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }

  // --- Synchronisation avec la nuit ------------------------------------------

  // La lune : au-dessus de l'île, ou basse sur l'horizon quand on est à la barre, avec sa route sur l'eau devant.
  hangMoon(lit, ease) {
    const disc = this.moonDisc;
    const wide = this.w / this.h;
    const tall = wide < 0.85;
    if (this.helm.chase) {
      // À la barre, elle est posée sur l'horizon : plus haut ou plus grosse, elle passerait sous les compteurs.
      const size = !tall ? 0.44 : this.helm.chase.elev > 0.38 ? 0.4 : 0.56;
      disc.set(tall ? 0.13 : 0.24, size * 0.064, -1).normalize().multiplyScalar(size);
    } else if (this.seaId === 'bout') disc.set(-0.29, 0.232, -0.928);
    else if (this.daylight) disc.set(...this.daylight.moon).multiplyScalar(0.7);
    else if (this.gazing) disc.set(0.34, 0.33, -0.88);
    else if (wide < 1.15) disc.set(0.34, 0.27, -0.88).normalize().multiplyScalar(0.8);
    else {
      // Sur un écran large, elle se lève à droite de la tour, dans le coin que l'accueil laisse libre.
      const side = Math.atan(0.7 * wide * Math.tan((this.titleFov * Math.PI) / 360)) - this.titleCam.yaw;
      disc.set(Math.sin(side), 0.155, -Math.cos(side)).normalize().multiplyScalar(0.64);
    }
    this.skyMat.uniforms.uMoonDisc.value.copy(disc);
    const at = this.seaU.uMoonAt.value;
    const long = disc.length();
    at.set(disc.x / long, disc.y / long, disc.z / long, at.w + (lit * this.seaU.uGlint.value * (1 - this.cosmos.value) - at.w) * ease);
  }

  setPalette(weather) {
    this.phase.value = WEATHER[weather]?.full ? 0.5 : phaseAt(Date.now()); // la vraie lune, sauf par les nuits qui la veulent pleine
    this.airs = weather;
    this.pal = paletteFor(this.seaId, weather);
  }

  // Le village de l'île affichée, tel que les navires sauvés l'ont bâti.
  setVillage(built) {
    this.built = built;
    const sea = this.seaId;
    const n = built[sea] ?? 0;
    this.village.geometry = this.model(`village-${sea}-${n}`, () => village(sea, n, M.plant(sea)));
    for (const o of this.movers) this.drop(o);
    this.movers = movingParts(sea, n).map((p) => {
      const mesh = new Mesh(this.model(`piece-${p.key}`, p.make), this.objMat());
      mesh.position.set(...p.at);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = -p.turn;
      this.scene.add(mesh);
      return { ...p, mesh };
    });
    this.hearths = hearths(sea, n);
  }

  // La neige de Noël, et son traîneau.
  get noel() {
    return this.festive.id === 'noel' || this.festive.id === 'nouvelan';
  }
  // La girouette d'or, une fois la Grande Veille tenue.
  set vane(on) {
    if (on && !this.cock) {
      this.cock = new Mesh(this.model('girouette', M.weathervane), this.objMat({ base: 1.7 }));
      this.cock.position.y = M.VANE_AT;
      this.scene.add(this.cock);
    }
    if (this.cock) this.cock.visible = on;
  }

  syncSleigh(night, dt) {
    const t = this.time;
    const o = night.sleigh;
    if (o && !this.sleigh) {
      this.sleigh = new Mesh(this.model('traineau', sleighModel), this.objMat({ base: 2.4 }));
      this.sleigh.scale.setScalar(1.15);
      this.scene.add(this.sleigh);
    }
    if (this.sleigh) this.sleigh.visible = !!o;
    if (o) {
      const y = 5.2 + Math.sin(t * 2.2) * 0.5;
      this.sleigh.position.set(o.x, y, o.y);
      this.sleigh.rotation.set(0, o.side > 0 ? 0 : Math.PI, Math.cos(t * 2.2) * 0.07 * o.side);
      this.glow.put(o.x + o.side * 6.4, y + 2.5, o.y, 2.6, DANGER, 0.9);
      this.glow.put(o.x - o.side * 3, y + 1.5, o.y, 8, GOLD, 0.35);
      this.addSeaGlow(o.x, o.y, 12, 0.6, GOLD);
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) {
        this.glow.add({ x: o.x - o.side * 5, y: y + 0.5 + Math.random(), z: o.y + (Math.random() - 0.5) * 2, vx: -o.side * 2, vy: -0.8, vz: (Math.random() - 0.5) * 2, size: 0.3 + Math.random() * 0.3, life: 1.5, color: Math.random() < 0.5 ? GOLD : CREAM, alpha: 1 });
      }
    }
    const live = new Set();
    for (const g of night.gifts) {
      live.add(g.id);
      let m = this.gifts.get(g.id);
      if (!m) {
        m = { mesh: new Mesh(this.model(`cadeau-${g.kind}`, () => (g.kind === 'caisse' ? crateModel() : giftModel(g.kind))), this.objMat({ base: 1.9 })) };
        this.scene.add(m.mesh);
        this.gifts.set(g.id, m);
      }
      const fall = clamp01(g.t - 12);
      const end = g.t < 3 ? 0.55 + 0.45 * Math.sin(t * 14) : 1;
      const y = waveAt(g.x, g.y, t) + 0.8 + fall * fall * 6 + g.held * 5;
      m.mesh.position.set(g.x, y, g.y);
      m.mesh.rotation.set(Math.sin(t * 1.4 + g.id) * 0.14, t * 0.8 + g.id, Math.cos(t * 1.2 + g.id) * 0.14);
      m.mesh.scale.setScalar(1.25);
      this.glow.put(g.x, y, g.y, 6, WARM, 0.55 * end);
      this.glow.put(g.x, 0.8, g.y, 3 + ((t * 0.8) % 1) * 5, WARM, 0.6 * end * (1 - ((t * 0.8) % 1)), 2);
      this.addSeaGlow(g.x, g.y, 11, 0.6 * end, WARM);
    }
    for (const [id, m] of this.gifts) if (!live.has(id)) {
      this.drop(m);
      this.gifts.delete(id);
    }
  }

  // Ailes, manège, barques, fumées et flammes.
  animateVillage(dt) {
    const t = this.time;
    for (const o of this.movers) {
      if (o.spin) o.mesh.rotation[o.spin[0]] += o.spin[1] * dt;
      if (o.swing) o.mesh.rotation[o.swing[0]] = Math.sin(t * o.swing[2]) * o.swing[1];
      if (o.glide) {
        const k = 0.5 - 0.5 * Math.cos(t * o.glide[1]);
        o.mesh.position.set(...o.at.map((v, i) => v + o.glide[0][i] * k));
        if (o.light) this.glow.put(o.mesh.position.x, o.mesh.position.y - 1.3, o.mesh.position.z, 2.4, o.light, 0.6 * (1 - this.dawn));
      }
      if (o.orbit) {
        const a = t * o.orbit[1] + (o.orbit[2] ?? 0);
        o.mesh.position.set(o.at[0] + Math.cos(a) * o.orbit[0], o.at[1], o.at[2] + Math.sin(a) * o.orbit[0]);
        o.mesh.rotation.y = -a - (Math.PI / 2) * Math.sign(o.orbit[1]);
      }
      if (o.bob) {
        const [x, y, z] = o.at;
        o.mesh.position.y = y + waveAt(x, z, t) * 0.8;
        o.mesh.rotation.x = Math.sin(t * 1.1 + x) * 0.07;
        if (o.light) this.glow.put(x, o.mesh.position.y + 0.4, z, 2.6 + Math.sin(t * 3 + x) * 0.2, o.light, 0.6 * (1 - this.dawn));
      }
    }
    for (const { at: [x, y, z], fire, small } of this.hearths) {
      if (fire) {
        const k = 0.85 + 0.15 * Math.sin(t * 11 + x * 3) * Math.sin(t * 7.3 + z);
        this.glow.put(x, y, z, (small ? 1.7 : 3.2) * k, WARM, 0.75 * (1 - this.dawn * 0.6));
        if (!small && Math.random() < dt * 5) this.glow.add({ x, y, z, vx: (Math.random() - 0.5) * 0.8, vy: 1.6 + Math.random(), vz: (Math.random() - 0.5) * 0.8, size: 0.13, life: 1.2, color: LAVA, alpha: 1 });
      } else if (Math.random() < dt * 1.7) {
        this.soft.add({ x, y, z, ...this.breeze.carry(0.5 + Math.random() * 0.2), vy: 0.8, size: 0.35, grow: 0.38, life: 4.2, color: this.dawn > 0.5 ? [0.96, 0.93, 0.9] : [0.45, 0.52, 0.6], alpha: 0.32 });
      }
    }
  }

  // La robe et la lumière du phare, choisies dans l'atelier du peintre.
  setPaint({ coat, light }) {
    this.coat = coatOf(coat);
    this.light = lampOf(light);
    this.dressTower();
  }
  dressTower() {
    const { coat, light } = this;
    const lens = light.need && !light.tour ? `#${light.color.map((v) => Math.round(clamp01(v * 0.5 + 0.5) * 255).toString(16).padStart(2, '0')).join('')}` : undefined;
    this.ownIsle?.dispose();
    this.ownIsle = coat.own ? M.island(this.seaId, coat, lens) : null; // une robe peinte à la main change trop souvent pour être gardée
    this.island.geometry = this.ownIsle ?? this.model(`ile-${this.seaId}-${coat.id}-${lens ? light.id : 'creme'}`, () => M.island(this.seaId, coat, lens));
  }
  // Repeint des carreaux de la tour. `tone(n)` donne la couleur du n-ième.
  dabTower(cells, tone) {
    const color = this.ownIsle?.getAttribute('color');
    if (!color) return;
    for (const n of cells) {
      const c = tone(n);
      for (let v = 0; v < 6; v++) color.array.set(c, (this.ownIsle.userData.skin + n * 6 + v) * 3);
    }
    color.needsUpdate = true;
  }

  // Le chantier du peintre : la nacelle arrive, les guirlandes attendent dans leur boîte.
  openYard(open) {
    if (!open) this.cradle?.remove();
    this.cradle = open ? new Cradle(this) : null;
    this.festive.hidden = open;
  }
  drawYard(dt) {
    const plain = this.island.material.uniforms.uPlain;
    plain.value += ((this.cradle ? 0.85 : 0) - plain.value) * Math.min(1, dt * 4);
    this.cradle?.draw(dt, Math.PI / 2 - this.visitCam.yaw, this.cradle.goal);
  }

  // Change de mer : île, horizon et couleurs.
  setSea(sea, sudden = false) {
    if (this.seaId !== sea) {
      this.seaId = sea;
      this.dressTower();
      this.setVillage(this.built);
      const far = FAR[sea];
      this.far.visible = !!far;
      if (far) this.far.geometry = this.model(`loin-${sea}`, far.make);
      this.far.position.set(...(far?.at ?? [0, 0, 0]));
      this.far.scale.setScalar(far?.size ?? 1);
      this.cosmos.value = sea === 'bout' ? 1 : 0;
      this.cloud.value = sea === 'ciel' ? 1 : 0;
      this.sand.value = sea === 'sable' ? 1 : 0;
      S.ground.sand = sea === 'sable';
      this.glass.value = sea === 'miroir' ? 1 : 0;
      if (!this.glass.value) this.looking.drop();
      this.gears.value = sea === 'meca' ? 1 : 0;
      this.dropShips();
      this.soft.list.length = this.glow.list.length = 0; // la fumée du volcan ne suit pas sur la banquise
    }
    this.setPalette('calme');
    if (sudden) for (const k in this.palNow) this.palNow[k].copy(hex(this.pal[k]));
  }

  beginNight(night) {
    this.clear();
    this.setSea(night.plan.sea);
    this.bounds = night.bounds;
    syncFriends(this, [], 0);
    this.setPalette(night.plan.weather);
    this.dawnGoal = 0;
    this.fitCamera();
    this.syncReefs(night);
  }

  dropShips() {
    for (const o of this.ships.values()) this.drop(o);
    this.ships.clear();
  }

  clear() {
    for (const map of [this.ships, this.reefs, this.foes, this.ice, this.bombs, this.stars, this.gates, this.bells, this.vents, this.gifts, this.odd]) {
      for (const o of map.values()) this.drop(o);
      map.clear();
    }
    if (this.boss) for (const m of this.boss.parts) this.scene.remove(m);
    this.boss = null;
    syncFriends(this, [], 0);
    for (const mesh of this.gala.parts) this.drop({ mesh, own: mesh.own });
    this.gala.tex?.dispose();
    this.gala = { parts: [] };
    clearArts(this);
    clearHelm(this);
    clearDeck(this);
    this.windLines.clear();
    this.gusts = 0;
    if (this.bottle) this.bottle.visible = false;
    if (this.sleigh) this.sleigh.visible = false;
    if (this.tug) [this.tug.mesh.visible, this.tug.wake] = [false, []];
    for (const list of [this.seaU.uIce, this.seaU.uPools]) for (const v of list.value) v.z = 0;
    this.bakeField([]);
  }

  // La tour abattue, les navires perdus rentrent : trois cents feux verts virent de bord.
  drawFleet() {
    const t = this.time;
    for (let i = 0; i < 90; i++) {
      const r = (k) => (Math.sin(i * k) * 43758.5453) % 1;
      const far = 60 + Math.abs(r(12.9)) * 95;
      const a = -2.9 + ((i / 90) * 2.7 + t * 0.012 * (0.6 + Math.abs(r(3.7)))) % 2.7;
      const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
      const y = waveAt(x, z, t) + 2.2;
      this.glow.put(x, y, z, 2 + Math.abs(r(7.1)) * 1.6 + Math.sin(t * 3 + i) * 0.3, GHOST, 0.9);
      this.glow.put(x, 0.5, z, 1.3, GHOST, 0.25);
    }
  }

  // Écran d'accueil : quelques navires passent au large.
  parade() {
    const t = this.time;
    // Chacun suit une ligne derrière l'île, d'un bord à l'autre.
    const yaw = this.titleCam.yaw;
    const pass = (id, type, near, speed, offset) => {
      const far = near + 62 * this.visiting; // pendant la visite, personne ne passe devant la caméra
      const span = 190 + far;
      const along = (((t * speed + offset) % span) + span) % span - span / 2;
      const h = (speed > 0 ? 0 : Math.PI) - yaw;
      return { id, type, x: along * Math.cos(yaw) - far * Math.sin(yaw), y: -along * Math.sin(yaw) - far * Math.cos(yaw), h, r: 2, v: Math.abs(speed), state: 'dock', bump: 0, bite: 0, held: 0 };
    };
    const [near, big] = { cap: ['barque', 'cargo'], glace: ['barque', 'briseglace'], feu: ['pirogue', 'jonque'], ys: ['barque', 'thonier'], bout: ['barque', 'cargo'], ciel: ['ballon', 'dirigeable'], sable: ['felouque', 'roulotte'], miroir: ['gondole', 'catamaran'], meca: ['ferblanc', 'tortillard'] }[this.seaId];
    const [fast, large] = { ciel: ['avion', 'palace'], sable: ['char', 'serail'], miroir: ['aviron', 'opera'], meca: ['grenouille', 'boite'] }[this.seaId] ?? ['voilier', 'paquebot'];
    return { ships: [pass(-1, fast, 30, 2.4, 70), pass(-2, large, 105, -3, 150), pass(-3, near, 52, -2, 60), pass(-4, big, 78, 2.2, 160)] };
  }

  drop(o) {
    this.scene.remove(o.mesh);
    o.mesh.material?.dispose();
    if (o.own) o.mesh.geometry.dispose();
    if (o.mesh.isInstancedMesh) o.mesh.dispatchEvent({ type: 'dispose' }); // le moteur rend la mémoire des copies
    if (o.frost) {
      this.scene.remove(o.frost);
      o.frost.material.dispose();
    }
  }

  add(mesh) {
    this.scene.add(mesh);
    return mesh;
  }

  model(key, make) {
    return (this.geo[key] ??= make());
  }

  syncReefs(night) {
    const ids = night.reefs.map((r) => r.id).join();
    if (ids !== this.reefKey) {
      this.bakeField(night.plan.gears && !night.fog ? [] : night.reefs); // les pignons bougent : `drawGears` s'en charge
      this.reefKey = ids;
      const live = new Set(night.reefs.map((r) => r.id));
      for (const [id, o] of this.reefs) if (!live.has(id)) {
        this.drop(o);
        this.reefs.delete(id);
      }
      for (const r of night.reefs) if (!this.reefs.has(r.id)) {
        const lamp = r.buoy && night.mods.lamps;
        const make = () => (night.plan.firs ? firModel(r.r, r.shape) : r.roof ? Y.roof(r.r, r.shape, r.buoy ? M.perch(r.r, lamp) : null)
          : night.plan.air ? H.crag(r.r, r.shape, r.low, r.buoy ? (b, top) => M.signal(b, top, r.r, true, lamp) : null)
            : night.plan.dry ? D.rock(r.r, r.shape, r.buoy, lamp) : night.plan.glass ? C.crystals(r.r, r.shape, r.buoy, lamp) : night.plan.gears ? K.cogs(r.r, r.shape, r.buoy, lamp) : M.reef(r.r, r.shape, r.buoy, this.seaId, lamp));
        const mesh = new Mesh(make(), this.objMat({ base: r.roof || night.plan.firs ? 0.8 : night.plan.air ? 0.95 : night.plan.dry ? 0.8 : night.plan.glass ? 0.85 : night.plan.gears ? 0.8 : 0.62 }));
        mesh.position.set(r.x, 0, r.y);
        this.scene.add(mesh);
        this.reefs.set(r.id, { mesh, own: true, rise: r.born > 0 ? 0 : 1 });
      }
    }
    night.reefs.forEach((r, i) => {
      // Le long d'un chenal, les numéros servent plusieurs fois : seuls comptent ceux qu'on a devant soi.
      if (night.helm?.lap ? Math.hypot(r.x - night.helm.ship.x, r.y - night.helm.ship.y) < 90 : night.helm ? r.y - night.helm.ship.y < 25 && r.y - night.helm.ship.y > -100 : i < S.MOST.reefs - 1) this.seaU.uSeen.value[i % (S.MOST.reefs - 1)] = r.seen;
      const u = this.reefs.get(r.id).mesh.material.uniforms;
      u.uSeen1.value = r.seen;
      u.uHide.value = r.buoy ? 0.3 : (r.roof || night.plan.firs ? 0.5 : night.plan.air ? 0.55 : night.plan.dry ? 0.62 : night.plan.glass ? 0.6 : night.plan.gears ? 0.62 : 0.74) * (1 - r.seen);
      if (r.roof && night.tide) this.tideRoof(r, night.tide);
    });
    this.seaU.uSeen.value[S.MOST.reefs - 1] = 0.3; // la côte de l'île : on la voit toujours un peu
    if (night.mods.lamps) for (const r of night.reefs) if (r.buoy) this.drawLamp(r);
  }

  // Un toit d'Ys monte et descend avec la mer. Avant de percer, il fait bouillir l'eau au-dessus de lui.
  tideRoof(r, { level, phase }) {
    const { mesh } = this.reefs.get(r.id);
    mesh.position.y = -Y.ROOF_SINK * smooth(clamp01(level));
    mesh.visible = level < 0.97 || r.buoy;
    if (phase !== 'jusant' && phase !== 'flot') return;
    if (Math.random() < 0.35) this.bubble(r.x + (Math.random() - 0.5) * r.r * 2, r.y + (Math.random() - 0.5) * r.r * 2);
    if (phase !== 'jusant' || !r.under) return;
    const t = this.time;
    this.glow.put(r.x, 0.9, r.y, r.r * 1.25, DANGER, 0.5 + 0.4 * Math.sin(t * 12 + r.id), 2);
    this.glow.put(r.x, 0.9, r.y, r.r * 1.2 * (1 - level), DANGER, 0.3, 3);
  }

  // Les cloches d'Ys : une bouée, une cloche qui bat, et un cercle doré quand elle est prête.
  syncBells(night, dt) {
    const t = this.time;
    for (const e of night.bells) {
      let o = this.bells.get(e.id);
      if (!o) {
        o = { mesh: new Mesh(this.model('bouee-cloche', Y.bellBuoy), this.objMat({ base: 1.5 })), swing: 0 };
        o.frost = new Mesh(this.model('cloche', Y.bell), this.objMat({ base: 1.7 }));
        this.scene.add(o.mesh, o.frost);
        this.bells.set(e.id, o);
      }
      o.mesh.visible = o.frost.visible = !e.dark;
      if (e.dark) continue;
      const ready = e.rest <= 0;
      o.swing = Math.max(0, o.swing - dt * 0.32);
      const y = this.pose(o.mesh, { x: e.x, y: e.y, h: e.id });
      // La cloche pend à la charpente et la suit dans la houle.
      o.mesh.updateMatrix();
      o.frost.position.set(0, 4.4, 0).applyMatrix4(o.mesh.matrix);
      o.frost.rotation.set(Math.sin(t * 7) * (0.06 + 0.85 * o.swing), 0, Math.sin(t * 1.3) * 0.05);
      const gold = e.tint ? (o.tint ??= arr(e.tint)) : GOLD; // au carillon, chaque cloche a sa couleur
      this.glow.put(e.x, y + 3.2, e.y, 4 + o.swing * 6 + Math.sin(t * 3 + e.id) * 0.3, ready || e.tint ? gold : SKY, ready ? 0.7 : 0.18 + o.swing * 0.7);
      if (ready) this.glow.put(e.x, 0.8, e.y, 3.6 + ((t * 0.5) % 1) * 3, gold, 0.55 * (1 - ((t * 0.5) % 1)), 2);
      this.addSeaGlow(e.x, e.y, 11, (ready ? 0.5 : 0.16) + o.swing * 0.8, gold);
      if (e.tint) {
        o.mesh.scale.setScalar(1.7);
        o.frost.scale.setScalar(1.7);
        this.glow.put(e.x, 0.8, e.y, 8.5, gold, 0.8, 2);
        this.glow.put(e.x, 1, e.y, 9 + o.swing * 12, gold, 0.3 + o.swing * 0.7);
      }
      if (e.held > 0) this.glow.put(e.x, 0.8, e.y, 5 * (1.3 - e.held * 2), CREAM, 0.9, 2);
      if (o.swing > 0.35 && Math.random() < dt * 20) this.spark(e.x, y + 3, e.y, GOLD);
    }
  }

  // Le chant : un fil de notes va de la sirène au rond de lumière qu'elle attire.
  drawSong(night) {
    const t = this.time;
    for (const f of night.foes) {
      if (f.type !== 'sirene' || f.song <= 0) continue;
      for (const b of night.beams) {
        const d = Math.hypot(b.x - f.x, b.y - f.y);
        if (!b.held || d > SONG_R || d < 5) continue;
        const [nx, ny] = [(b.x - f.x) / d, (b.y - f.y) / d];
        const wave = (l) => Math.sin(l * 0.6 + t * 6) * 1.1 * Math.min(1, l / 6, (d - l) / 6);
        const at = (l, w) => [f.x + nx * l - ny * (wave(l) + w), 1.6, f.y + ny * l + nx * (wave(l) + w)];
        const a = f.song * (1 - d / SONG_R) * 0.9 + 0.1;
        for (let i = 0; i < 9; i++) {
          const [p, q] = [(d * i) / 9, (d * (i + 1)) / 9];
          for (const k of [-0.9, 0, 0.9]) this.ribbons.quad(at(p, k - 0.1), at(p, k + 0.1), at(q, k + 0.1), at(q, k - 0.1), PINK, a, a);
        }
      }
    }
  }

  // Une étoile à quatre branches, posée à plat.
  star(x, y, z, size, turn, a) {
    for (let i = 0; i < 4; i++) {
      const h = turn + (i * Math.PI) / 2;
      const [c, n] = [Math.cos(h), Math.sin(h)];
      const w = size * 0.2;
      const side = (k) => [x + (c - k * n) * w, y, z + (n + k * c) * w];
      this.ribbons.quad([x, y, z], side(1), [x + c * size, y, z + n * size], side(-1), GOLD, a, a);
    }
  }

  // Un petit phare du chapelet : son halo, sa lueur sur l'eau et ses deux pinceaux qui tournent.
  drawLamp(r) {
    const t = this.time;
    const y = r.r * 0.8 + 4.2;
    this.glow.put(r.x, y, r.y, 4.4 + Math.sin(t * 5 + r.id) * 0.3, CREAM, 0.95);
    this.glow.put(r.x, y, r.y, 10, WARM, 0.35);
    this.addSeaGlow(r.x, r.y, LAMP_R, 0.42, WARM);
    for (const turn of [0, Math.PI]) {
      const a = t * 1.1 + r.id + turn;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      const at = (d, w) => [r.x + c * d - n * w, y * (1 - d / 16), r.y + n * d + c * w];
      this.ribbons.quad(at(0.6, -0.2), at(0.6, 0.2), at(LAMP_R, 2.6), at(LAMP_R, -2.6), CREAM, 0.34, 0);
    }
  }

  // Icebergs : un modèle de rayon 1, mis à l'échelle à mesure qu'il fond.
  syncIce(night, dt) {
    const live = new Set();
    const t = this.time;
    night.ice.forEach((r, i) => {
      live.add(r.id);
      let o = this.ice.get(r.id);
      if (!o) {
        const k = r.shape % 5;
        o = { mesh: new Mesh(this.model(`glacon${k}`, () => B.iceberg(k)), this.objMat({ base: 1.15 })), size: 0 };
        this.scene.add(o.mesh);
        this.ice.set(r.id, o);
      }
      o.size += (r.r - o.size) * Math.min(1, dt * 6);
      const y = waveAt(r.x, r.y, t) * 0.35;
      o.mesh.position.set(r.x, y + Math.sin(t * 0.8 + r.id) * 0.12, r.y);
      o.mesh.rotation.set(Math.sin(t * 0.6 + r.id) * 0.04, t * r.turn + r.id, Math.cos(t * 0.5 + r.id) * 0.04);
      o.mesh.scale.set(o.size, o.size * (0.75 + 0.35 * (r.r / r.r0)), o.size);
      const u = o.mesh.material.uniforms;
      u.uSeen1.value = r.seen * 0.5;
      u.uHide.value = 0.3 * (1 - r.seen);
      if (i < S.MOST.ice) this.seaU.uIce.value[i].set(r.x, r.y, o.size, r.seen);
      if (r.lit && Math.random() < dt * 26) {
        const a = Math.random() * 6.28;
        this.soft.add({ x: r.x + Math.cos(a) * r.r * 0.8, y: 0.8 + Math.random() * r.r, z: r.y + Math.sin(a) * r.r * 0.8, vy: 1.6, size: 0.7, grow: 1.6, life: 1, color: [0.92, 0.98, 1], alpha: 0.4 });
        this.glow.add({ x: r.x + Math.cos(a) * r.r, y: 0.6 + Math.random() * r.r, z: r.y + Math.sin(a) * r.r, vy: -2, size: 0.45, life: 0.5, color: ICE, alpha: 0.9 });
      }
    });
    for (let i = night.ice.length; i < S.MOST.ice; i++) this.seaU.uIce.value[i].z = 0;
    for (const [id, o] of this.ice) if (!live.has(id)) {
      this.drop(o);
      this.ice.delete(id);
    }
  }

  syncPools(night, dt) {
    const t = this.time;
    this.seaU.uPools.value.forEach((v, i) => {
      const p = night.pools[i];
      const mire = night.mires[i - night.pools.length];
      v.set((p ?? mire)?.x ?? 0, (p ?? mire)?.y ?? 0, (p ?? mire)?.r ?? 0, mire ? 2 : p?.spin ?? 1);
      if (!p || Math.random() > dt * 16) return;
      const a = t * 1.7 * p.spin + Math.random() * 6.28;
      const d = p.r * (0.35 + Math.random() * 0.55);
      this.soft.add({ x: p.x + Math.cos(a) * d, y: 0.4, z: p.y + Math.sin(a) * d, vx: -Math.sin(a) * 6 * p.spin - Math.cos(a) * 3, vz: Math.cos(a) * 6 * p.spin - Math.sin(a) * 3, size: 0.32, grow: 0.3, life: 0.9, color: FOAM, alpha: 0.8, kind: 1 });
    });
  }

  // Bombes de lave : un cercle se remplit sur l'eau pendant que la roche tombe.
  syncBombs(night, dt) {
    const live = new Set();
    const t = this.time;
    const star = night.plan.stars;
    const hot = star ? GOLD : LAVA;
    for (const b of night.bombs) {
      live.add(b.id);
      let o = this.bombs.get(b.id);
      if (!o) {
        o = { mesh: new Mesh(star ? this.model('etoile', B.starModel) : this.model('lave', B.lavaRock), this.objMat({ base: 1.4 })) };
        this.scene.add(o.mesh);
        this.bombs.set(b.id, o);
      }
      const k = 1 - b.t / BOMB_TIME;
      const from = b.from ?? { x: b.x - 26, y: b.y - 60 };
      const high = b.from ? 7 * (1 - k) + 4 * 26 * k * (1 - k) : 78 * (1 - k * k);
      const x = lerp(from.x, b.x, k);
      const z = lerp(from.y, b.y, k);
      o.mesh.position.set(x, high, z);
      o.mesh.rotation.set(t * 5, t * 4, 0);
      o.mesh.scale.setScalar(1.5);
      this.glow.put(x, high, z, 6 + Math.sin(t * 20), hot, 0.9);
      if (star) {
        if (Math.random() < dt * 60) this.glow.add({ x, y: high, z, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, size: 2.2, grow: -1.6, life: 1.1, color: Math.random() < 0.5 ? GOLD : SKY, alpha: 0.9 });
      } else if (Math.random() < dt * 40) this.soft.add({ x, y: high, z, size: 0.8, grow: 1.4, life: 0.8, color: [0.26, 0.2, 0.22], alpha: 0.5 });
      this.glow.put(b.x, 0.8, b.y, b.r * 1.14, DANGER, 0.65 + 0.35 * Math.sin(t * (8 + k * 20)), 2);
      this.glow.put(b.x, 0.8, b.y, b.r * k, hot, 0.4, 3);
      this.addSeaGlow(b.x, b.y, 6 + k * 8, k * 0.9, hot);
    }
    for (const [id, o] of this.bombs) if (!live.has(id)) {
      this.drop(o);
      this.bombs.delete(id);
    }
  }

  // Étoiles tombées : elles flottent et luisent jusqu'à ce qu'on les repêche.
  syncStars(night, dt) {
    const live = new Set();
    const t = this.time;
    for (const f of night.stars) {
      live.add(f.id);
      let o = this.stars.get(f.id);
      if (!o) {
        o = { mesh: new Mesh(this.model('etoile', B.starModel), this.objMat({ base: 1.4 })) };
        this.scene.add(o.mesh);
        this.stars.set(f.id, o);
      }
      const end = f.t < 3 ? 0.55 + 0.45 * Math.sin(t * 14) : 1;
      const y = waveAt(f.x, f.y, t) + 1.4 + f.held * 5;
      o.mesh.position.set(f.x, y, f.y);
      o.mesh.rotation.set(0.5 + Math.sin(t * 1.7 + f.id) * 0.2, t * 1.3, 0);
      o.mesh.scale.setScalar(1.7);
      this.glow.put(f.x, y, f.y, 7 + Math.sin(t * 5 + f.id), GOLD, 0.85 * end);
      this.glow.put(f.x, 0.8, f.y, 3 + ((t * 0.8) % 1) * 5, GOLD, 0.6 * end * (1 - ((t * 0.8) % 1)), 2);
      this.addSeaGlow(f.x, f.y, 13, 0.75 * end, GOLD);
      if (Math.random() < dt * (f.held ? 40 : 6)) this.spark(f.x, y, f.y, GOLD);
    }
    for (const [id, o] of this.stars) if (!live.has(id)) {
      this.drop(o);
      this.stars.delete(id);
    }
  }

  // Portes d'étoiles : un anneau de pierres, et un fil qui relie les deux d'une paire.
  syncGates(night) {
    const t = this.time;
    night.gates.forEach((g, i) => {
      let o = this.gates.get(i);
      if (!o) {
        o = { mesh: new Mesh(this.model('porte', B.gateModel), this.objMat({ base: 1.7 })) };
        o.mesh.position.set(g.x, 0, g.y);
        this.scene.add(o.mesh);
        this.gates.set(i, o);
      }
      const col = GATES[g.pair];
      o.pulse = Math.max(0, (o.pulse ?? 0) - 0.02);
      o.mesh.position.y = Math.sin(t * 0.9 + i) * 0.25 + 0.4;
      o.mesh.rotation.y = t * 0.35 * (i % 2 ? -1 : 1);
      this.soft.put(g.x, 0.6, g.y, 4.6, [0.03, 0.02, 0.1], 0.7, 3);
      this.glow.put(g.x, 0.8, g.y, 5.2 + o.pulse * 3, col, 0.75, 2);
      this.addSeaGlow(g.x, g.y, 11, 0.65 + o.pulse, col);
      for (let k = 0; k < 7; k++) {
        const a = t * (1.5 + k * 0.12) + k * 2.4;
        const d = 3.6 * (1 - ((t * 0.35 + k * 0.143) % 1));
        this.glow.put(g.x + Math.cos(a) * d, 1, g.y + Math.sin(a) * d, 0.95, k % 3 ? col : CREAM, 0.9);
      }
      const to = night.gates[i + 1];
      if (i % 2 || !to) return;
      const d = Math.hypot(to.x - g.x, to.y - g.y);
      const [nx, ny] = [(to.x - g.x) / d, (to.y - g.y) / d];
      const at = (l, w) => [g.x + nx * l - ny * w, 0.7, g.y + ny * l + nx * w];
      this.ribbons.quad(at(6, -0.16), at(6, 0.16), at(d - 6, 0.16), at(d - 6, -0.16), col, 0.34, 0.34, 0, (d - 12) / 4);
    });
  }

  // Pose un bateau sur la houle.
  pose(mesh, s, sink = 0) {
    const t = this.time;
    const y = waveAt(s.x, s.y, t) * (this.sand.value ? 1 : 0.8);
    const f = 2.2;
    const c = Math.cos(s.h);
    const n = Math.sin(s.h);
    const pitch = (waveAt(s.x + c * f, s.y + n * f, t) - waveAt(s.x - c * f, s.y - n * f, t)) / (2 * f);
    const roll = (waveAt(s.x - n * f, s.y + c * f, t) - waveAt(s.x + n * f, s.y - c * f, t)) / (2 * f);
    mesh.rotation.order = 'YXZ';
    mesh.position.set(s.x, y - sink * 7.5 + (s.held ? Math.sin(t * 9) * 0.25 - 0.3 : 0), s.y);
    mesh.rotation.set(-roll * 0.8 + sink * 0.9, -s.h, pitch * 0.8 + sink * 0.75 + Math.sin(t * 20) * 0.08 * (s.bump ?? 0));
    return y;
  }

  // La gangue de glace d'un navire gelé.
  frost(s, o, y) {
    if (!s.frozen || s.state !== 'sail') {
      if (o.frost) o.frost.visible = false;
      return;
    }
    if (!o.frost) {
      o.frost = new Mesh(this.model('gangue', B.frostModel), this.objMat({ base: 1.7, opacity: 0.86 }));
      this.scene.add(o.frost);
    }
    const k = clamp01(s.frozen * 1.4);
    o.frost.visible = true;
    o.frost.position.set(s.x, y - 0.2 + (1 - k) * -1.2, s.y);
    o.frost.rotation.y = -s.h;
    o.frost.scale.set(s.r * 1.28, s.r * 0.95 * (0.3 + 0.7 * k), s.r * 1.28);
    this.addSeaGlow(s.x, s.y, 9, 0.6, ICE);
    if (s.lit && Math.random() < 0.4) this.spark(s.x, 1.5, s.y, ICE);
  }

  // Des étoiles qui tournent au-dessus d'une bête sonnée.
  dizzy(x, y, z) {
    for (let i = 0; i < 4; i++) {
      const a = this.time * 3.2 + i * 1.57;
      this.glow.put(x + Math.cos(a) * 4.4, y + Math.sin(this.time * 5 + i) * 0.4, z + Math.sin(a) * 4.4, 1.5, CREAM, 0.95);
    }
  }

  // La coque d'un navire, telle qu'on la voit dans cette mer.
  hullOf(s) {
    if (s.type === 'bernique') return berniqueOf(this);
    if (s.type === 'traineau') return sleighOf(this);
    if (this.cloud.value) return airModel(this, s);
    if (this.sand.value) return sandModel(this, s);
    if (this.glass.value) return glassModel(this, s);
    if (this.gears.value) return toyModel(this, s);
    return this.festive.ship(s.type, M.shipModels[s.type]);
  }

  syncShips(night, dt) {
    const live = new Set();
    const ink = night.plan?.special === 'encre'; // les fanaux sont éteints
    for (const s of night.ships) {
      live.add(s.id);
      let o = this.ships.get(s.id);
      if (!o) {
        const mesh = new Mesh(this.hullOf(s), this.objMat((this.glass.value && glassMat(s)) || (s.ghost ? { opacity: 0.8, base: 1.6 } : { base: s.raft ? 1.7 : 1.25 })));
        this.scene.add(mesh);
        o = { mesh, wake: [], next: 0 };
        this.ships.set(s.id, o);
      }
      const { mesh } = o;
      const t = this.time;
      const c = Math.cos(s.h);
      const n = Math.sin(s.h);
      const sleigh = s.type === 'traineau';
      const y = sleigh ? (this.helm.high = poseSleigh(this, mesh, s)) : this.cloud.value ? poseAir(this, o, s, dt, night) : this.pose(mesh, s, s.state === 'sink' ? Math.min(1, s.dockT / 2.6) : 0);
      this.frost(s, o, y);
      if (s.numb > 0 && Math.random() < dt * 24) this.spark(s.x + (Math.random() - 0.5) * 4, 2.5, s.y + (Math.random() - 0.5) * 4, VIOLET);
      const scale = s.state === 'dock' && s.inside ? Math.max(0.01, Math.min(1, (s.y - 10.6) / 5)) : s.post ? clamp01(s.age - 0.4) + 0.01 : 1;
      mesh.scale.setScalar(scale * (sleigh ? 1.3 : 1.06));
      const u = mesh.material.uniforms;
      if (s.ghost) u.uOpacity.value = 0.35 + 0.45 * clamp01(s.hp / 2.4);
      const pale = s.green ? 0.45 * s.green : this.seaId === 'bout' && !s.raft ? 0.2 : 0; // les navires perdus gardent un air de fantôme
      u.uWraith.value += ((s.pass && s.state === 'sail' ? 0.75 : pale) - u.uWraith.value) * Math.min(1, dt * 8);
      const clear = ink ? visible(night, s) : 1;
      mesh.visible = clear > 0.02;
      u.uHide.value += (Math.max(s.dark && !s.lit ? 0.7 : 0, 0.92 * (1 - clear)) - u.uHide.value) * Math.min(1, dt * (ink ? 12 : 5));
      u.uHurt.value = Math.max(clamp01(s.bump) * 0.5, s.bite > 0.05 ? 0.3 + 0.25 * Math.sin(t * 16) : 0);
      if (sleigh) trailSleigh(this, s, y, dt);
      else if (this.cloud.value) trailAir(this, s, o, y, dt);
      else {
        this.drawWake(s, o, dt, clear);
        if (this.sand.value) drawMired(this, mesh, s);
        if (this.gears.value) drawSpring(this, s, o, y, dt);
      }
      if (clear < 0.4) continue;
      if (!s.ghost && !s.raft && s.state === 'sail' && !s.frozen && !s.dark && !s.lost) this.drawCourse(s);
      if (s.guide > 0 && !s.lit && s.state === 'sail') {
        // Il rentre seul : une étoile marche devant lui.
        const k = clamp01(s.guide * 2);
        const [sx, sz] = [s.x + c * (s.r * 2 + 2.5), s.y + n * (s.r * 2 + 2.5)];
        this.star(sx, y + 6 + Math.sin(t * 4 + s.id) * 0.4, sz, 2.3 + Math.sin(t * 9 + s.id) * 0.25, t * 0.9 + s.id, k);
        this.glow.put(sx, y + 6, sz, 5, GOLD, 0.7 * k);
        if (Math.random() < dt * 6) this.spark(s.x + c * 3, 5, s.y + n * 3, GOLD);
      }
      if (s.lost && s.state === 'sail') for (let i = 0; i < 3; i++) this.glow.put(s.x + Math.cos(t * 4 + i * 2.1) * 2.6, 5, s.y + Math.sin(t * 4 + i * 2.1) * 2.6, 1.3, VIOLET, 0.95);
      if (s.state === 'sink') {
        if (Math.random() < dt * 26) this.bubble(s.x, s.y);
      } else {
        const [lx, ly] = M.LANTERN_AT[s.type];
        const wraith = s.pass && s.state === 'sail';
        if (wraith && Math.random() < dt * 14) this.spark(s.x + (Math.random() - 0.5) * 3, 2, s.y + (Math.random() - 0.5) * 3, GHOST);
        const col = s.green ? WARM.map((v, i) => lerp(v, GHOST[i], s.green)) : s.ghost || wraith || (this.seaId === 'bout' && !s.raft) ? GHOST : WARM;
        if (s.dark && s.state !== 'dock') {
          // Sans lanterne : à peine une lueur, pour qui cherche bien.
          this.glow.put(s.x, y + 3, s.y, 2.4, VIOLET, 0.3 + 0.2 * Math.sin(t * 5));
          continue;
        }
        const gx = s.x + c * lx;
        const gz = s.y + n * lx;
        const day = this.daylight ? 1 - Math.max(this.noon, this.dawn * 0.45) : 1; // de jour, on éteint les fanaux
        this.glow.put(gx, y + ly * 1.06, gz, 3.6 + Math.sin(t * 7 + s.id) * 0.25, col, 0.85 * scale * day);
        if (s.type === 'corbin') {
          this.glow.put(s.x, y + 6, s.y, 16, col, 0.5 * scale);
          this.addSeaGlow(s.x, s.y, 17, 0.8, col);
        }
        this.addSeaGlow(s.x + c * 2, s.y + n * 2, s.ghost ? 9 : 8, (s.ghost ? 0.55 : 0.5) * day, col);
      }
    }
    for (const [id, o] of this.ships) if (!live.has(id)) {
      this.drop(o);
      this.ships.delete(id);
    }
  }

  drawWake(s, o, dt, force = 1) {
    if (this.sand.value) return kickDust(this, s, dt);
    o.next -= dt;
    if (o.next <= 0 && s.v > 0.6 && s.state !== 'sink') {
      o.next = 0.16;
      o.wake.unshift({ x: s.x - Math.cos(s.h) * s.r * 1.6, y: s.y - Math.sin(s.h) * s.r * 1.6, h: s.h, w: s.r * 0.5, a: Math.min(1, s.v / 5), bits: [0, 1, 2].map(() => ({ side: Math.random() * 2 - 1, k: 0.35 + Math.random() * 0.75, turn: Math.random() * 3 })) });
      if (o.wake.length > 20) o.wake.pop();
    } else if (o.next <= 0 && o.wake.length) {
      // À l'arrêt, le sillage s'efface.
      o.next = 0.12;
      o.wake.pop();
    }
    const col = s.ghost ? GHOST : this.seaU.uPlankton.value > 0.5 ? PLANKTON : FOAM;
    const P = (p, side, k, inner) => {
      const w = p.w + k * 0.17 - (inner ? 0.42 + k * 0.03 : 0);
      const x = p.x - Math.sin(p.h) * side * w;
      const z = p.y + Math.cos(p.h) * side * w;
      return [x, waveAt(x, z, this.time) + 0.16, z];
    };
    for (let i = 0; i + 1 < o.wake.length; i++) {
      const p = o.wake[i];
      const q = o.wake[i + 1];
      const a0 = 0.62 * force * p.a * (1 - i / 20);
      const a1 = 0.62 * force * q.a * (1 - (i + 1) / 20);
      for (const side of [-1, 1]) this.ribbons.quad(P(p, side, i, true), P(p, side, i, false), P(q, side, i + 1, false), P(q, side, i + 1, true), col, a0, a1);
      // L'eau battue derrière la poupe : des éclats d'écume qui s'écartent et fondent.
      if (i < CHURN) for (const b of p.bits) {
        const age = i / CHURN;
        this.fleck(p.x - Math.sin(p.h) * b.side * (p.w + i * 0.07), p.y + Math.cos(p.h) * b.side * (p.w + i * 0.07), b.k * (0.3 + 0.5 * p.w) * (1 - 0.6 * age), b.turn, col, 0.5 * force * p.a * (1 - age));
      }
    }
    if (s.state === 'sail' && s.v > 1.5) this.drawBow(s, o, col, force);
  }

  // Un éclat d'écume : un petit losange posé sur la houle.
  fleck(x, z, r, turn, col, a) {
    const y = waveAt(x, z, this.time) + 0.14;
    const [c, n] = [Math.cos(turn) * r, Math.sin(turn) * r];
    this.ribbons.quad([x + c, y, z + n], [x - n * 0.7, y, z + c * 0.7], [x - c, y, z - n], [x + n * 0.7, y, z - c * 0.7], col, a, a, -5, -5);
  }

  // La moustache : deux lèvres d'eau que l'étrave ouvre, plus hautes quand le nez plonge.
  drawBow(s, o, col, force) {
    if (o.nose === undefined) {
      const g = o.mesh?.geometry;
      if (g && !g.boundingBox) g.computeBoundingBox();
      [o.nose, o.beam] = g ? [g.boundingBox.max.x, Math.min(g.boundingBox.max.z, -g.boundingBox.min.z)] : [s.r * 1.75, s.r * 0.6];
    }
    const [c, n] = [Math.cos(s.h), Math.sin(s.h)];
    const k = Math.min(1, s.v / 6) * (0.75 + 0.25 * Math.sin(this.time * 2.6 + s.id * 1.7));
    const at = (f, side, up) => {
      const [x, z] = [s.x + c * f - n * side, s.y + n * f + c * side];
      return [x, waveAt(x, z, this.time) + up, z];
    };
    const [nose, wide] = [o.nose, o.beam + 0.8];
    const reach = nose * (0.5 + 0.5 * k); // jusqu'où l'eau s'ouvre le long de la coque
    for (const e of [-1, 1]) {
      this.ribbons.quad(at(nose + 0.5, e * 0.1, 0.2), at(nose - 0.2, e * 0.7, 0.2 + 0.7 * k), at(nose - reach * 0.55, e * (wide + 0.7 * k), 0.16), at(nose - reach * 0.5, e * wide * 0.7, 0.16), col, 0.6 * force * k, 0.42 * force * k, -5, -5); // son propre fanal l'éclaire
      this.ribbons.quad(at(nose - reach * 0.5, e * wide * 0.7, 0.16), at(nose - reach * 0.55, e * (wide + 0.7 * k), 0.16), at(nose - reach * 1.5, e * (wide + 1.3 * k), 0.16), at(nose - reach * 1.4, e * (wide + 0.5 * k), 0.16), col, 0.42 * force * k, 0, -5, -5);
    }
  }

  // Le Vaillant, son sillage, sa fumée et l'amarre qui tire un navire.
  syncTug(night, dt) {
    const g = night.tug;
    if (!g) {
      if (this.tug) this.tug.mesh.visible = false;
      return;
    }
    const air = this.cloud.value > 0;
    const kind = air ? 'air-' : this.sand.value ? 'sable-' : '';
    if (this.tug && this.tug.kind !== kind) {
      this.drop(this.tug);
      this.tug = null;
    }
    if (!this.tug) {
      this.tug = { kind, mesh: new Mesh(this.model(`${kind}remorqueur`, { 'air-': airTug, 'sable-': sandTug }[kind] ?? M.tug), this.objMat({ base: 1.5 })), wake: [], next: 0 };
      this.scene.add(this.tug.mesh);
    }
    const o = this.tug;
    const t = this.time;
    o.mesh.visible = true;
    const y = air ? hover(this, o.mesh, g) : this.pose(o.mesh, g);
    if (!air) this.drawWake({ ...g, state: 'sail' }, o, dt);
    const [c, n] = [Math.cos(g.h), Math.sin(g.h)];
    this.glow.put(g.x + c * 0.6, y + 4.6, g.y + n * 0.6, 3.4 + Math.sin(t * 6) * 0.2, GOLD, 0.95);
    this.addSeaGlow(g.x + c * 2, g.y + n * 2, 8, 0.5, GOLD);
    if (g.v > 2 && Math.random() < dt * 9) this.soft.add({ x: g.x - c * 1.1, y: y + 3.8, z: g.y - n * 1.1, vy: 2.4, ...this.breeze.carry(0.9), size: 0.7, grow: 1.3, life: 1.6, color: [0.62, 0.66, 0.7], alpha: 0.4 });
    if (g.state !== 'tire') return;
    // L'amarre : une corde qui pend un peu entre les deux bateaux.
    const s = g.ship;
    const from = [g.x - c * 2.4, y + 1.5, g.y - n * 2.4];
    const to = [s.x + Math.cos(s.h) * s.r * 2, (air ? this.ships.get(s.id)?.mesh.position.y ?? 4 : waveAt(s.x, s.y, t)) + 1.7, s.y + Math.sin(s.h) * s.r * 2];
    const at = (k, w) => [from[0] + (to[0] - from[0]) * k - n * w, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * 0.7, from[2] + (to[2] - from[2]) * k + c * w];
    for (let i = 0; i < 5; i++) this.ribbons.quad(at(i / 5, -0.13), at(i / 5, 0.13), at((i + 1) / 5, 0.13), at((i + 1) / 5, -0.13), GOLD, 0.95, 0.95);
  }

  // Ligne pointillée devant chaque navire : sa route s'il n'est plus guidé.
  drawCourse(s) {
    if (this.candid || s.type === 'traineau') return; // sur une photo, la mer sans les repères du jeu
    const danger = s.danger < 4.2;
    const len = Math.min(danger ? Math.max(3, s.danger * s.v) : 15, 17);
    const col = danger ? DANGER : CREAM;
    const a = danger ? 0.95 : s.lit ? 0.62 : 0.4;
    const c = Math.cos(s.h);
    const n = Math.sin(s.h);
    const w = danger ? 0.36 : 0.26;
    const start = s.r * 2.3;
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      const d0 = start + (len * i) / steps;
      const d1 = start + (len * (i + 1)) / steps;
      const at = (d, side) => {
        const x = s.x + c * d - n * side * w;
        const z = s.y + n * d + c * side * w;
        return [x, this.cloud.value ? 0.9 : waveAt(x, z, this.time) + 0.45, z];
      };
      const fade = (k) => (danger ? a : a * (1 - k / steps));
      this.ribbons.quad(at(d0, -1), at(d0, 1), at(d1, 1), at(d1, -1), col, fade(i), fade(i + 1), d0 / 2.4, d1 / 2.4);
    }
  }

  syncFoes(night, dt) {
    const live = new Set();
    const t = this.time;
    for (const f of night.foes) {
      live.add(f.id);
      const view = FOE_VIEWS[f.type];
      let o = this.foes.get(f.id);
      if (!o) {
        o = { mesh: view.make(this), grow: 0, wake: [], next: 0 };
        this.scene.add(o.mesh);
        this.foes.set(f.id, o);
      }
      view.draw(this, o, f, dt, night);
      const u = o.mesh.material?.uniforms;
      const burns = f.type !== 'pirate' && f.type !== 'meduse';
      if (u) u.uHurt.value = f.lit && burns ? 0.5 + 0.3 * Math.sin(t * 30) : f.stun > 0 ? 0.35 : 0;
      if (f.lit && burns && Math.random() < dt * 34) this.spark(f.x, 1.6, f.y, WARM);
    }
    for (const [id, o] of this.foes) if (!live.has(id)) {
      this.drop(o);
      this.foes.delete(id);
    }
  }

  syncBoss(night, dt) {
    const b = night.boss;
    if (!b) return;
    const view = BOSS_VIEWS[b.type];
    if (!this.boss) {
      this.boss = { parts: view.make(this), sink: 0 };
      for (const m of this.boss.parts) this.scene.add(m);
    }
    this.boss.sink += ((b.state === 'dead' ? 1 : 0) - this.boss.sink) * 0.012;
    view.draw(this, this.boss, b, dt, night);
    if (b.state === 'dead' && Math.random() < 0.5) this.bubble(b.x + (Math.random() - 0.5) * 16, b.y + (Math.random() - 0.5) * 16);
  }

  syncBottle(night, dt) {
    const b = night.bottle;
    if (!b) {
      if (this.bottle) this.bottle.visible = false;
      return;
    }
    if (!this.bottle) this.scene.add((this.bottle = new Mesh(this.model('bouteille', M.bottle), this.objMat({ base: 2 }))));
    const t = this.time;
    const y = this.pose(this.bottle, { x: b.x, y: b.y, h: t * 0.25 });
    this.bottle.visible = true;
    this.bottle.position.y = y + 0.35;
    this.bottle.scale.setScalar(1.9 * Math.min(1, b.t));
    // Elle luit par éclats, assez pour attirer l'œil.
    const wink = Math.max(0, Math.sin(t * 2.6)) ** 6;
    this.glow.put(b.x, y + 1.6, b.y, 5 + wink * 9, CREAM, 0.5 + 0.5 * wink);
    this.glow.put(b.x, 0.8, b.y, 3 + ((t * 0.7) % 1) * 7, GHOST, 0.55 * (1 - ((t * 0.7) % 1)), 2);
    this.addSeaGlow(b.x, b.y, 11, 0.7, GHOST);
    if (b.held > 0) {
      this.glow.put(b.x, 0.8, b.y, 4.4 * (1.6 - b.held), CREAM, 0.9, 2);
      if (Math.random() < dt * 30) this.spark(b.x, 1, b.y, CREAM);
    }
  }

  // Ce que montrent les pouvoirs des gardiens tant qu'ils durent.
  drawPowers(night, dt) {
    const t = this.time;
    const f = night.flare;
    shared.uFlare.value.w = 0;
    if (f) {
      const k = Math.min(1, f.t / 1.5, (FLARE_TIME - f.t) * 2);
      shared.uFlare.value.set(f.x, f.y, f.R, k * (0.8 + 0.06 * Math.sin(t * 23)));
      const y = 9 + Math.sin(t * 1.3) * 0.5;
      this.glow.put(f.x, y, f.y, 5 + Math.sin(t * 31) * 0.7, CREAM, k);
      this.glow.put(f.x, y, f.y, 15, DANGER, 0.55 * k);
      this.addSeaGlow(f.x, f.y, f.R * 1.3, 0.35 * k, DANGER);
      if (Math.random() < dt * 26) this.glow.add({ x: f.x, y, z: f.y, vx: (Math.random() - 0.5) * 5, vz: (Math.random() - 0.5) * 5, vy: -2 - Math.random() * 3, size: 0.8, grow: -0.6, life: 1, color: Math.random() < 0.5 ? WARM : DANGER, alpha: k });
      if (Math.random() < dt * 9) this.soft.add({ x: f.x, y: y + 1, z: f.y, vy: 3, vx: 1.5, size: 1, grow: 1.8, life: 2.2, color: [0.75, 0.62, 0.62], alpha: 0.28 * k });
    }
    this.nextRing -= dt;
    if (night.recall > 0 && this.nextRing <= 0) {
      this.nextRing = 0.7;
      this.ring(PORT.x, PORT.y, WARM, 4, 46, 1.5);
    }
    if (!this.bolt) return;
    // Le harpon : un trait tendu entre la lanterne et sa cible.
    this.bolt.t -= dt;
    const k = clamp01(this.bolt.t / 0.32);
    const L = shared.uLamp.value;
    const { x, y } = this.bolt;
    const d = Math.hypot(x - L.x, y - L.z) || 1;
    const [nx, nz] = [(-(y - L.z) / d) * 0.35 * k, ((x - L.x) / d) * 0.35 * k];
    this.ribbons.quad([L.x - nx, L.y, L.z - nz], [L.x + nx, L.y, L.z + nz], [x + nx, 1, y + nz], [x - nx, 1, y - nz], CREAM, 0.2 * k, k);
    if (this.bolt.t <= 0) this.bolt = null;
  }

  addSeaGlow(x, z, r, a, col) {
    if (this.glowCount >= S.MOST.glows) return;
    this.seaU.uGlows.value[this.glowCount].set(x, z, r, a);
    this.seaU.uGlowCols.value[this.glowCount++].set(...col);
  }

  // --- Effets ----------------------------------------------------------------

  splash(x, z, n = 14, power = 8) {
    // Au-dessus des nuages, rien n'éclabousse : la ouate se soulève.
    if (this.cloud.value) {
      for (let i = 0; i < n * 0.6; i++) this.puff(x + (Math.random() - 0.5) * power * 0.7, z + (Math.random() - 0.5) * power * 0.7, 0.8 + power * 0.08);
      return;
    }
    if (this.sand.value) return burst(this, x, z, Math.ceil(n * 0.8), power);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = power * (0.3 + Math.random() * 0.7);
      this.soft.add({ x, y: 0.4, z, vx: Math.cos(a) * v * 0.6, vz: Math.sin(a) * v * 0.6, vy: v * 1.15, grav: 17, size: 0.35 + Math.random() * 0.5, life: 1.3, color: FOAM, alpha: 0.9, kind: 1 });
    }
  }
  spark(x, y, z, color) {
    const a = Math.random() * Math.PI * 2;
    this.glow.add({ x: x + Math.cos(a), y, z: z + Math.sin(a), vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: 4 + Math.random() * 4, size: 0.9, grow: -0.8, life: 0.7, color, alpha: 1 });
  }
  puff(x, z, size) {
    this.soft.add({ x, y: 0.8, z, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, vy: 1.4 + Math.random() * 1.6, size: size * (0.7 + Math.random() * 0.6), grow: 1.6, life: 1.5, color: this.sand.value ? DUST : [0.84, 0.87, 1], alpha: 0.42 });
  }
  bubble(x, z) {
    if (this.cloud.value || this.sand.value) return this.puff(x + (Math.random() - 0.5) * 3, z + (Math.random() - 0.5) * 3, 0.9);
    this.soft.add({ x: x + (Math.random() - 0.5) * 3, y: 0.35, z: z + (Math.random() - 0.5) * 3, size: 0.3, grow: 1.5, life: 0.8, color: FOAM, alpha: 0.7, kind: 2 });
  }
  shards(x, z, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      this.soft.add({ x, y: 1.5, z, vx: Math.cos(a) * 7 * Math.random(), vz: Math.sin(a) * 7 * Math.random(), vy: 6 + Math.random() * 6, grav: 18, size: 0.35 + Math.random() * 0.4, life: 1.3, color: [0.82, 0.95, 1], alpha: 1, kind: 1 });
    }
  }
  ring(x, z, color, size = 3, grow = 14, life = 0.8) {
    this.glow.add({ x, y: 0.7, z, size, grow, life, color, alpha: 0.9, kind: 2 });
  }

  handle(events, night) {
    const gala = GALAS[night?.plan.special];
    for (const e of events) {
      gala?.handle?.(this, this.gala, e, night);
      if (handleSky(this, e) || (this.sand.value && handleSand(this, e)) || (this.glass.value && handleGlass(this, e)) || (this.gears.value && handleGears(this, e, night))) continue;
      ODD_FX[e.type]?.(this, e);
      ART_FX[e.type]?.(this, e);
      if (e.type === 'port') {
        this.ring(PORT.x, PORT.y, WARM);
        for (let i = 0; i < 16; i++) this.spark(PORT.x, 2, PORT.y, i % 2 ? WARM : CREAM);
      } else if (e.type === 'justesse') {
        this.ring(e.x, e.y, CREAM, 3, 15, 0.7);
      } else if (e.type === 'rescape') {
        this.ring(PORT.x, PORT.y, CREAM, 3, 20, 1.1);
        for (let i = 0; i < 26; i++) this.spark(PORT.x, 2, PORT.y, i % 2 ? WARM : CREAM);
      } else if (e.type === 'perdu') {
        this.splash(e.x, e.y, 26, 11);
        this.ring(e.x, e.y, DANGER, 2, 11, 1);
        this.shake = Math.max(this.shake, 0.55);
      } else if (e.type === 'choc' || e.type === 'heurt') {
        this.splash(e.x, e.y, 9, 7);
        this.shake = Math.max(this.shake, 0.25);
      } else if (e.type === 'brule') {
        for (let i = 0; i < 18; i++) this.spark(e.x, 1.5, e.y, i % 3 ? WARM : VIOLET);
        for (let i = 0; i < 6; i++) this.soft.add({ x: e.x + (Math.random() - 0.5) * 3, y: 1, z: e.y + (Math.random() - 0.5) * 3, vy: 2.5, size: 1.6, grow: 2, life: 1.2, color: [0.2, 0.14, 0.3], alpha: 0.55 });
      } else if (e.type === 'kraken') {
        this.splash(e.x, e.y, 30, 12);
        this.shake = Math.max(this.shake, 0.4);
      } else if (e.type === 'eclat') {
        const soft = e.icon !== 'flash';
        this.flash = soft ? 0.35 : 1;
        this.ring(e.x ?? 0, e.y ?? 0, POWER_TINTS[e.icon] ?? CREAM, 6, soft ? 60 : 95, 0.9);
        if (e.echo) this.ring(0, 0, GOLD, 4, 80, 1.3);
      } else if (e.type === 'embrase') {
        this.ring(e.x, e.y, LAVA, 3, 24, 0.55);
        this.ring(e.x, e.y, GOLD, 2, 17, 0.8);
        this.glow.add({ x: e.x, y: 2, z: e.y, size: 16, grow: -14, life: 0.7, color: LAVA, alpha: 0.9 });
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * 6.28;
          this.glow.add({ x: e.x, y: 1.5, z: e.y, vx: Math.cos(a) * 13, vz: Math.sin(a) * 13, vy: 6 + Math.random() * 7, grav: 15, size: 1.1, grow: -0.7, life: 1.1, color: i % 3 ? LAVA : GOLD, alpha: 1 });
        }
        this.shake = Math.max(this.shake, 0.2);
      } else if (e.type === 'remorque') {
        this.ring(e.x, e.y, GOLD, 2, 12, 0.7);
        for (let i = 0; i < 12; i++) this.spark(e.x, 2, e.y, GOLD);
      } else if (e.type === 'caisse') {
        this.ring(PORT.x, PORT.y, GOLD, 3, 26, 1.1);
        for (let i = 0; i < 34; i++) this.spark(PORT.x, 2, PORT.y, i % 3 ? GOLD : CREAM);
      } else if (e.type === 'capture') {
        this.bolt = { x: e.x, y: e.y, t: 0.32 };
        this.ring(e.x, e.y, VIOLET, 2, 14, 0.6);
        for (let i = 0; i < 20; i++) this.spark(e.x, 2, e.y, i % 2 ? CREAM : VIOLET);
      } else if (e.type === 'lettre') {
        this.ring(e.x, e.y, CREAM, 2, 12, 0.8);
        for (let i = 0; i < 22; i++) this.spark(e.x, 1.5, e.y, i % 2 ? CREAM : GHOST);
      } else if (e.type === 'harpon') {
        this.bolt = { x: e.x, y: e.y, t: 0.32 };
        this.splash(e.x, e.y, 16, 9);
        this.shake = Math.max(this.shake, 0.3);
      } else if (e.type === 'foudre') {
        this.lightningFx = 1;
      } else if (e.type === 'tourne') {
        this.gusts = 7;
      } else if (e.type === 'temps') {
        this.setPalette(e.to);
      } else if (e.type === 'fracas') {
        this.splash(e.x, e.y, 50, 15);
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * 6.28;
          this.soft.add({ x: e.x, y: 2, z: e.y, vx: Math.cos(a) * 11, vz: Math.sin(a) * 11, vy: 9 + Math.random() * 7, grav: 18, size: 0.7 + Math.random() * 0.6, life: 1.6, color: [0.42, 0.42, 0.46], alpha: 1, kind: 1 });
        }
        this.shake = 1;
      } else if (e.type === 'phare') {
        this.shake = 1;
        this.blackout = 1.4;
      } else if (e.type === 'blesse') {
        for (let i = 0; i < 20; i++) this.spark(e.x, 3, e.y, DANGER);
        this.shake = Math.max(this.shake, 0.5);
      } else if (e.type === 'gel') {
        this.ring(e.x, e.y, ICE, 2, 8, 0.7);
        for (let i = 0; i < 16; i++) this.spark(e.x, 1.5, e.y, ICE);
      } else if (e.type === 'degel' || e.type === 'glace' || e.type === 'fonte') {
        this.shards(e.x, e.y, e.type === 'fonte' ? 7 : e.type === 'glace' ? 22 : 12);
        if (e.type === 'glace') this.splash(e.x, e.y, 14, 9);
      } else if (e.type === 'epave') {
        this.splash(e.x, e.y, 26, 11);
        this.ring(e.x, e.y, LAVA, 2, 12, 0.9);
        for (let i = 0; i < 14; i++) this.spark(e.x, 2, e.y, LAVA);
        this.shake = Math.max(this.shake, 0.3);
      } else if (e.type === 'porte') {
        for (const p of [e, e.to]) {
          this.ring(p.x, p.y, CREAM, 3, 16, 0.7);
          for (let i = 0; i < 14; i++) this.spark(p.x, 1.5, p.y, i % 2 ? GATES[p.pair ?? e.to.pair] : CREAM);
        }
        for (const [i, o] of this.gates) if (night.gates[i].pair === e.to.pair) o.pulse = 1;
      } else if (e.type === 'largue') {
        for (let i = 0; i < 10; i++) this.spark(e.x, 5, e.y, i % 2 ? GOLD : CREAM);
      } else if (e.type === 'cadeau') {
        this.ring(e.x, e.y, WARM, 2, 13, 0.8);
        for (let i = 0; i < 26; i++) this.spark(e.x, 2, e.y, [GOLD, DANGER, CREAM, GHOST][i % 4]);
      } else if (e.type === 'etoile') {
        this.ring(e.x, e.y, GOLD, 2, 15, 0.8);
        for (let i = 0; i < 24; i++) this.spark(e.x, 2, e.y, i % 2 ? GOLD : CREAM);
      } else if (e.type === 'vol') {
        this.ring(e.x, e.y, VIOLET, 2, 9, 0.6);
        for (let i = 0; i < 12; i++) this.spark(e.x, 4, e.y, WARM);
      } else if (e.type === 'rendu') {
        this.ring(e.x, e.y, WARM, 2, 9, 0.7);
        for (let i = 0; i < 12; i++) this.spark(e.x, 3, e.y, WARM);
      } else if (e.type === 'brasier') {
        this.ring(e.x, e.y, LAVA, 3, 18, 0.9);
        for (let i = 0; i < 26; i++) this.spark(e.x, 4, e.y, i % 2 ? LAVA : WARM);
      } else if (e.type === 'souffle') {
        for (let i = 0; i < 12; i++) this.soft.add({ x: e.x + (Math.random() - 0.5) * 2, y: 4, z: e.y + (Math.random() - 0.5) * 2, vy: 4, size: 1.4, grow: 2.4, life: 1.5, color: [0.16, 0.1, 0.28], alpha: 0.6 });
      } else if (e.type === 'fendu') {
        this.flash = 0.7;
        this.ring(e.x, e.y, WARM, 6, 60, 1.1);
        for (const f of night.fires) for (let i = 0; i < 8; i++) this.spark(f.x, 4, f.y, LAVA);
        for (let i = 0; i < 30; i++) this.spark(e.x, 12, e.y, i % 2 ? WARM : VIOLET);
        this.shake = 1;
      } else if (e.type === 'impact') {
        this.splash(e.x, e.y, 30, 12);
        this.ring(e.x, e.y, this.seaId === 'bout' ? GOLD : LAVA, 3, 14, 0.7);
        for (let i = 0; i < 10; i++) this.soft.add({ x: e.x + (Math.random() - 0.5) * 4, y: 1, z: e.y + (Math.random() - 0.5) * 4, vy: 5, size: 1.4, grow: 3, life: 1.6, color: [0.8, 0.74, 0.72], alpha: 0.4 });
        this.shake = Math.max(this.shake, 0.3);
      } else if (e.type === 'decharge') {
        this.ring(e.x, e.y, CREAM, 2, e.reach * 2.6, 0.45);
        this.ring(e.x, e.y, VIOLET, 1, e.reach * 1.9, 0.7);
        for (let i = 0; i < 24; i++) this.spark(e.x, 2, e.y, i % 2 ? CREAM : VIOLET);
        this.blackout = 1.7;
        this.shake = Math.max(this.shake, 0.4);
      } else if (e.type === 'surgit') {
        this.splash(e.x, e.y, 60, 17);
        this.ring(e.x, e.y, FOAM, 4, 26, 1);
        this.shake = 1;
      } else if (e.type === 'boss' || e.type === 'rugit' || e.type === 'rage' || e.type === 'gronde' || e.type === 'leve') {
        this.shake = Math.max(this.shake, 0.45);
      } else if (e.type === 'recif' || e.type === 'toit') {
        this.splash(e.x, e.y, e.type === 'toit' ? 18 : 24, 10);
      } else if (e.type === 'cloche') {
        const bell = this.bells.get(e.id);
        this.ring(e.x, e.y, bell?.tint ?? GOLD, 3, e.reach * 1.1, 0.9);
        this.ring(e.x, e.y, bell?.tint ?? CREAM, 2, e.reach * 0.75, 1.2);
        if (bell) bell.swing = 1;
      } else if (e.type === 'carillon') {
        for (const o of this.bells.values()) o.swing = 1;
        this.ring(0, 0, GOLD, 6, 70, 1.4);
        this.ring(0, 0, CREAM, 4, 52, 1.8);
      } else if (e.type === 'chant') {
        this.ring(e.x, e.y, PINK, 2, 22, 1.1);
      } else if (e.type === 'guette') {
        this.splash(e.x, e.y, 10, 6);
      } else if (e.type === 'bond') {
        this.splash(e.x, e.y, 24, 11);
        this.shake = Math.max(this.shake, 0.2);
      } else if (e.type === 'abat') {
        this.splash(e.x, e.y, 60, 17);
        this.ring(e.x, e.y, FOAM, 4, 24, 0.8);
        this.shake = 1;
      } else if (e.type === 'surpris') {
        this.flash = 0.6;
        this.ring(e.x, e.y, CREAM, 5, 40, 0.8);
        for (let i = 0; i < 30; i++) this.spark(e.x, 7, e.y, [GOLD, PINK, SKY, CREAM][i % 4]);
      } else if (e.type === 'immerge' || e.type === 'emerge') {
        this.splash(e.x, e.y, 34, 11);
      } else if (e.type === 'victoire') {
        this.shake = 1;
        for (let i = 0; i < 50; i++) this.spark(e.x + (Math.random() - 0.5) * 12, 3, e.y + (Math.random() - 0.5) * 12, i % 2 ? WARM : CREAM);
      }
    }
  }

  // --- Image -------------------------------------------------------------------

  update(night, dt) {
    if (this.globe) return this.globe.update(dt);
    const real = dt;
    // La nuit suspendue ralentit aussi les vagues et l'écume.
    this.calm += ((night?.slow > 0 ? 1 : 0) - this.calm) * Math.min(1, dt * 6);
    dt *= 1 - 0.7 * this.calm;
    this.time += dt;
    const t = this.time;
    shared.uTime.value = t;
    const mix = Math.min(1, dt * 1.6);
    for (const k in this.palNow) this.palNow[k].lerp(hex(this.pal[k]), mix);
    shared.uAmbient.value.copy(this.palNow.ambient).lerp(CALM, this.calm * 0.55);
    shared.uMoonCol.value.copy(this.palNow.moon).lerp(CALM_MOON, this.calm * 0.6);
    const out = night?.out ?? 0; // la lampe s'est éteinte
    for (const { value } of [shared.uAmbient, shared.uMoonCol]) value.multiplyScalar(1 - 0.42 * out);
    this.dawn += (this.dawnGoal - this.dawn) * Math.min(1, dt * 1.3);
    shared.uDawn.value = this.dawn;
    // Le plein jour, pour « La fenêtre » : `daylight` dit la lumière du moment et la place du soleil.
    this.noon += ((this.daylight?.noon ?? 0) - this.noon) * Math.min(1, dt * 1.3);
    if (this.noon < 0.001) this.noon = 0;
    shared.uNoon.value = this.noon;
    this.sunUp += ((this.daylight ? 1 : 0) - this.sunUp) * Math.min(1, dt * 2.5);
    if (this.daylight) shared.uSun.value.set(...this.daylight.sun, 1);
    else if (this.sunUp < 0.02) shared.uSun.value.copy(MORNING_SUN);
    if (this.daylight || this.sunUp >= 0.02) shared.uSun.value.w = this.sunUp;
    shared.uSunCol.value.copy(LOW_SUN).lerp(HIGH_SUN, this.noon);
    const peach = 4 * this.noon * (1 - this.noon);
    TINT.copy(MORNING).lerp(MIDDAY, this.noon);
    TINT.setRGB(TINT.r + 0.13 * peach, TINT.g + 0.09 * peach, TINT.b + 0.02 * peach);
    shared.uFog.value.copy(this.palNow.horizon).lerp(TINT, this.dawn);
    this.far.visible = !!FAR[this.seaId] && (this.view < 0.6 || !!this.candid || !!this.deck);
    this.farFog.copy(shared.uFog.value).multiplyScalar(FAR[this.seaId]?.fog ?? 1);
    if (this.far.visible && this.seaId === 'feu' && Math.random() < dt * 5) {
      const p = this.far.position;
      this.soft.add({ x: p.x + (Math.random() - 0.5) * 6, y: 44, z: p.z, vy: 5, vx: 2 + Math.random() * 2, size: 5, grow: 3.4, life: 6, color: [0.3, 0.17, 0.22], alpha: 0.5 });
      this.glow.add({ x: p.x + (Math.random() - 0.5) * 8, y: 43, z: p.z, vy: 11 + Math.random() * 8, vx: (Math.random() - 0.5) * 12, grav: 9, size: 1.5, life: 2, color: LAVA, alpha: 1 });
    }
    S.swell.value += ((night?.plan.sky.swell ?? 1) - S.swell.value) * Math.min(1, dt);

    const flashT = night ? night.flashTime / FLASH_TIME : 0;
    this.flash = Math.max(0, this.flash - dt * 1.4);
    this.lightningFx = Math.max(0, this.lightningFx - dt * 1.5);
    const bolt = this.lightningFx > 0 ? this.lightningFx * (0.55 + 0.45 * Math.sin(t * 50)) : 0;
    shared.uFlash.value = Math.min(1, Math.max(smooth(clamp01(flashT * 1.6)) * 0.8 + this.flash * 0.4, bolt * 0.8));

    // La marée, et les lumières de la ville au fond. Sur l'accueil, la mer reste haute.
    const tide = this.seaU.uTide.value;
    tide.x = night?.tide?.level ?? 1;
    tide.y += ((this.seaId === 'ys' ? 1 : 0) - tide.y) * Math.min(1, dt * 3);

    this.seaU.uBloom.value = night?.beds ? 1 : 0;
    this.seaU.uPlankton.value += ((night?.plan.special === 'plancton' ? 1 : 0) - this.seaU.uPlankton.value) * Math.min(1, dt * 2);

    this.updateWeather(night, dt);
    this.glowCount = 0;
    this.addSeaGlow(-6, 19.6, 8, 0.5, arr('#ff5a4a'));
    this.addSeaGlow(6, 19.6, 8, 0.5, arr('#57e08a'));
    this.glow.step(dt);
    this.soft.step(dt);
    this.ribbons.begin();
    this.animateVillage(dt);
    this.drawYard(dt);
    this.festive.draw(dt);
    this.breeze.step(night, this.gusts, this.time, dt);
    // Le coq regarde d'où vient le vent.
    if (this.cock) this.cock.rotation.y = Math.PI - this.breeze.a + Math.sin(this.time * 0.9) * 0.1;

    this.blackout = Math.max(0, this.blackout - dt);
    const lampOn = (1 - this.dawn) * (1 - out) * (this.blackout > 0 ? (Math.sin(t * 40) > 0.4 ? 0.5 : 0.05) : 1);
    // À deux, le premier gardien garde une lumière dorée, face à la bleue.
    const [r, g, b] = night?.beams[1] ? GOLD_BEAM : lightNow(this.light, t, this.lamp);
    const lift = 1 + this.pulse * 0.7;
    shared.uBeamCol.value.setRGB(r * lift, g * lift, b * lift);
    if (night) {
      const b = night.beam;
      shared.uSpot.value.set(b.x, b.y, b.R, night.fog ? 0 : lampOn * (b.held ? 1 : 0.72)); // la brume avale la lumière
      [shared.uSpot2, shared.uSpot3, shared.uSpot4].forEach(({ value }, i) => {
        const m = b.more[i];
        if (m) value.set(m.x, m.y, m.R, lampOn * 0.8);
        else value.w = 0;
      });
      const mate = night.beams[1];
      if (mate) shared.uMate.value.set(mate.x, mate.y, mate.R, lampOn * (mate.held ? 1 : 0.72));
      else shared.uMate.value.w = 0;
      shared.uTwin.value = night.twins.length ? night.twins[0].R / night.beam.R : 0;
      this.twins.forEach(({ value }, i) => {
        const m = night.twins[i];
        if (m) value.set(m.x, m.y, m.R, 0.8 * lampOn * (m.held ? 1 : 0.72));
        else value.w = 0;
      });
      this.syncReefs(night);
      this.drawPowers(night, dt);
      this.syncShips(night, dt);
      this.syncTug(night, dt);
      this.syncIce(night, dt);
      this.syncPools(night, dt);
      if (night.plan.gears) drawGears(this, night, dt);
      if (night.plan.dry) {
        drawTracks(this, night);
        stirMires(this, night, dt);
        blowDust(this, night.plan.sky.dust ?? 0, dt);
      }
      if (night.plan.glass) drawCracks(this, night, dt);
      this.syncBombs(night, dt);
      this.syncStars(night, dt);
      this.syncGates(night);
      this.syncBells(night, dt);
      syncVents(this, night);
      drawStrike(this, dt);
      this.drawSong(night);
      GALAS[night.plan.special]?.draw?.(this, night, this.gala, dt);
      this.syncBottle(night, dt);
      this.syncSleigh(night, dt);
      drawOdd(this, night, dt);
      drawArts(this, night, dt);
      if (night.helm) drawHelm(this, night, dt);
      if (this.deck?.outing) drawDeck(this, dt);
      this.gusts = Math.max(0, this.gusts - dt);
      const push = Math.hypot(night.current.x, night.current.y);
      this.windLines.draw(this.ribbons, night, night.over ? 0 : Math.max(this.gusts > 0 ? 3 : 0, push), night.drift, dt);
      this.syncFoes(night, dt);
      this.syncBoss(night, dt);
    } else {
      const a = t * 0.42 + 1.2;
      // Par nuit claire, la lumière est levée vers les étoiles.
      const low = this.gazing ? 0 : lampOn;
      shared.uSpot.value.set(Math.cos(a) * 62, Math.sin(a) * 62, 12, low);
      shared.uSpot2.value.set(-Math.cos(a) * 62, -Math.sin(a) * 62, 12, low);
      shared.uSpot3.value.w = shared.uSpot4.value.w = shared.uMate.value.w = 0;
      shared.uTwin.value = this.twins[0].value.w = this.twins[1].value.w = 0;
      shared.uFlare.value.w = 0;
      if (!this.reefs.size) this.syncShips(this.traffic ? { ships: this.traffic(this.seaId, t) } : this.parade(), dt);
      flySleigh(this, dt);
      const wide = this.camera.aspect > 1;
      const key = this.nap && `${this.nap}-${this.kin}-${this.seaId}-${wide}`;
      if (key !== this.sleepers.key) {
        this.sleepers = { key, list: this.nap ? napping(this.nap === 'tous' ? 'tous' : this.seaId, wide, this.kin) : [] };
        syncFriends(this, [], 0);
      }
      syncFriends(this, this.sleepers.list, dt);
      if (this.nap) this.glow.put(-125, 2.2, -215, 4.5 + Math.sin(t * 1.7) * 0.6, CREAM, 0.9 * (1 - this.dawn)); // un grain de riz, à l'ouest
      if (this.fleet && this.seaId === 'bout') this.drawFleet();
    }
    this.crowd?.draw(dt); // les gens de l'île : voir seekview.js
    drawGhost(this, night?.beam.R ?? 0, dt);
    if (this.gears.value) turnWheels(this, night, dt);
    const used = (list) => 1 + list.findLastIndex((v) => v.z > 0);
    this.seaU.uMany.value.set(this.glowCount, used(this.seaU.uIce.value), used(this.seaU.uPools.value));
    for (const { aim, mesh } of this.sideBeams) mesh.visible = aim.value.w > 0;

    // Halos de la lanterne et des feux du port
    const L = shared.uLamp.value;
    const near = 1 - smooth(clamp01(this.view));
    this.glow.put(L.x, L.y, L.z, 7 + near * 3 + Math.sin(t * 5) * 0.2, [CREAM[0] * r, CREAM[1] * g / 0.93, CREAM[2] * b / 0.77], 0.95 * lampOn);
    this.glow.put(L.x, L.y, L.z, 15 + near * 8, [WARM[0] * r, WARM[1] * g / 0.93, WARM[2] * b / 0.77], 0.35 * lampOn);
    this.glow.put(-6, 4.2, 19.2, 3, arr('#ff5a4a'), (0.6 + 0.3 * Math.sin(t * 2.4)) * (1 - this.dawn));
    this.glow.put(6, 4.2, 19.2, 3, arr('#57e08a'), (0.6 + 0.3 * Math.sin(t * 2.4)) * (1 - this.dawn));
    this.ribbons.end();
    this.glow.flush();
    this.soft.flush();
    this.updateCamera(real);
  }

  render() {
    if (this.globe) return this.globe.render();
    if (this.glass.value) {
      this.glass.value = this.quality < 1 ? 0.5 : 1;
      if (this.glass.value === 1) this.looking.draw();
    }
    this.renderer.render(this.scene, this.camera);
  }
}
