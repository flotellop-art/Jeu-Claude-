// Le film de la nuit : la bobine (reel.js) repasse devant une caméra qui tourne, ralentit sur les beaux moments,
// et peut s'enregistrer en vidéo. `app` est le jeu (main.js).
import { SEAS } from './seas.js';
import { hourAt } from './nightlog.js';
import { lasts, montage } from './reel.js';
import { saverOf } from './postcard.js';
import { typo } from './text.js';

const OPEN = 2.8; // secondes du carton de titre, posé sur les premières images
const DAWN = 4.2; // secondes de fin, sur la mer au petit jour
// D'abord ce que toutes les messageries savent lire.
const H264 = ['avc1.64002A', 'avc1.4D0028', 'avc1.42E01E'].flatMap((v) => ['mp4a.40.2', 'opus'].map((a) => `video/mp4;codecs=${v},${a}`));
const TYPES = [...H264, 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4', 'video/webm'];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const fade = (t, long, edge = 0.5) => clamp01(Math.min(t / edge, (long - t) / edge));

// Tout ce qui s'écrit sur l'image. Le même dessin sert à l'écran et à la vidéo.
export function paint(c, w, h, { t, title, place, hour, words, wordsT, wordsFor, end, endT, tally, black }) {
  const m = Math.min(w, h);
  const bar = Math.round(h * (h > w ? 0.05 : 0.075));
  c.fillStyle = '#04141c';
  c.fillRect(0, 0, w, bar);
  c.fillRect(0, h - bar, w, bar);
  c.save();
  c.shadowColor = '#04141ccc';
  c.shadowBlur = m * 0.03;
  c.textAlign = 'center';
  const write = (text, x, y, size, font, color, alpha) => {
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.font = `${size}px ${font}`;
    const wide = c.measureText(text).width;
    const most = x === w / 2 ? w * 0.9 : w * 0.37;
    if (wide > most) c.font = `${(size * most) / wide}px ${font}`;
    c.fillText(text, x, y);
  };
  // Le phare tient le milieu : le titre se met au-dessus, ou à sa gauche si l'image est couchée.
  const [mid, top] = h > w ? [w / 2, h * 0.24] : [w * 0.26, h * 0.46];
  const open = t < OPEN ? fade(t, OPEN) : 0;
  if (open) {
    write(title, mid, top, m * 0.15, 'Limelight, serif', '#fff3d9', open);
    write(place, mid, top + m * 0.085, m * 0.05, 'Jost, sans-serif', '#ffd58a', open);
  }
  if (words) {
    const a = fade(wordsT, wordsFor, 0.3);
    const shade = c.createLinearGradient(0, h - bar - m * 0.26, 0, h - bar);
    shade.addColorStop(0, '#04141c00');
    shade.addColorStop(1, '#04141cb0');
    c.globalAlpha = a;
    c.fillStyle = shade;
    c.fillRect(0, h - bar - m * 0.26, w, m * 0.26 + 1);
    write(words, w / 2, h - bar - m * 0.07, m * 0.062, 'Jost, sans-serif', '#fff3d9', a);
  }
  if (end) {
    const a = clamp01(endT / 0.7);
    write(tally, mid, top, m * 0.1, 'Limelight, serif', '#fff3d9', a);
    write('Le Phare', mid, top + m * 0.085, m * 0.05, 'Jost, sans-serif', '#fff3d9', a);
  } else {
    c.textAlign = 'left';
    write(hour, m * 0.05, bar + m * 0.085, m * 0.05, 'Jost, sans-serif', '#fff3d9', 0.9 * (1 - open));
  }
  c.restore();
  if (black > 0) {
    c.globalAlpha = black;
    c.fillStyle = '#04141c';
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
  }
}

// D'où regarder un moment : la caméra tourne le dos au large, le phare dans le fond.
export const yawFor = ({ x, y }, side = 1) => Math.atan2(x, y) + 0.5 * side;

export function makeFilm(app) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pellicule';
  canvas.setAttribute('aria-hidden', 'true');
  let show = null;

  const type = () => (globalThis.MediaRecorder && canvas.captureStream ? TYPES.find((k) => MediaRecorder.isTypeSupported(k)) : null);

  // Le sujet d'un plan rapproché : le navire ou le monstre s'il est encore là, sinon l'endroit.
  function subject(mark) {
    const { night } = show;
    const alive = mark.id === undefined ? null : night.ships.find((s) => s.id === mark.id) ?? night.foes.find((f) => f.id === mark.id);
    const it = alive ?? (mark.type === 'blesse' || mark.type === 'victoire' ? night.boss : null);
    if (it) [mark.x, mark.y] = [it.x, it.y];
    return mark;
  }
  function look(shot, k) {
    const { world } = app;
    const { night } = show;
    if (shot?.mark) {
      const at = { x: subject(shot.mark).x, z: shot.mark.y, wide: 30, tall: 17, eye: 3 };
      // La caméra glisse vers son sujet plus qu'elle ne saute avec lui.
      world.startShow(() => {
        const { x, y } = subject(shot.mark);
        at.x += (x - at.x) * 0.12;
        at.z += (y - at.z) * 0.12;
        return at;
      }, { yaw: yawFor(shot.mark, k % 2 ? 1 : -1), elev: 0.34 });
    } else {
      // De loin pour l'accéléré, plus près de l'île au petit jour. Debout, l'écran gagne à plonger un peu plus.
      const tall = world.h > world.w;
      const far = Math.min(night.hw, 44);
      const frame = shot ? { x: 0, z: 2, wide: far * (tall ? 1.45 : 1.75), tall: 34, eye: 3 } : { x: 0, z: 0, wide: 38, tall: 30, eye: 8 };
      world.startShow(() => frame, { yaw: 0.4 + k * 0.9, elev: shot ? (tall ? 0.62 : 0.5) : 0.26 });
    }
    // Sans légende à éviter, et toujours en mouvement.
    Object.assign(world.visit, { bare: true, idle: 3, still: world.reduced });
  }

  // Ce qu'on quitte pour regarder le film, et comment y revenir.
  function leaveFor() {
    const { world, sound, ui } = app;
    const { mode } = app;
    const { sceneName, sea, sky } = sound;
    const { dawn, dawnGoal, viewGoal, seaId } = world;
    const unpark = ui.park();
    return () => {
      app.mode = mode;
      if (app.night) world.beginNight(app.night);
      else world.clear();
      world.setSea(seaId);
      Object.assign(world, { dawn, dawnGoal, viewGoal });
      sound.scene(sceneName, sea, sky);
      unpark();
    };
  }

  function start(keep) {
    const { world, sound, ui, reel } = app;
    if (!reel?.time) return;
    const restore = show?.restore ?? leaveFor();
    const shots = montage(reel, app.nameOf);
    show = { reel, night: reel.open(), restore, shots, long: lasts(shots) + DAWN, k: 0, i: 0, at: 0, t: 0, owe: 0, shotT: 0, endT: -1, rings: 0, keep: null };
    app.mode = 'film';
    app.pointer.id = null;
    world.beginNight(show.night);
    world.dawn = 0;
    world.candid = true;
    document.body.classList.add('photo');
    app.canvas.after(canvas);
    const { plan } = show.night;
    sound.scene(plan.boss ? 'boss' : 'nuit', plan.sea, plan.sky);
    look(shots[0], 0);
    if (keep) record();
    ui.film(!!show.keep);
  }

  // --- L'enregistrement ---------------------------------------------------------------

  function record() {
    const { sound } = app;
    // La plus grande dimension à 1280, et des côtés pairs : les encodeurs y tiennent.
    const k = Math.min(1, 1280 / Math.max(app.canvas.width, app.canvas.height));
    const tape = document.createElement('canvas');
    [tape.width, tape.height] = [app.canvas.width, app.canvas.height].map((v) => Math.round((v * k) / 2) * 2);
    const stream = tape.captureStream(30);
    const track = sound.tape()?.getAudioTracks()[0];
    if (track) stream.addTrack(track);
    const recorder = new MediaRecorder(stream, { mimeType: type(), videoBitsPerSecond: 5e6 });
    const parts = [];
    const mine = show;
    const keep = { tape, c: tape.getContext('2d', { alpha: false }), recorder, blob: null };
    recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
    recorder.onstop = () => {
      if (mine.keep !== keep) return; // film coupé : la bande est déjà jetée
      keep.blob = new Blob(parts, { type: recorder.mimeType });
      if (show === mine && mine.done) finish();
    };
    show.keep = keep;
    recorder.start(1000);
  }
  function cutTape() {
    const { recorder } = show.keep ?? {};
    if (recorder?.state === 'recording') recorder.stop();
    app.sound.tape(false);
  }

  // --- La projection ------------------------------------------------------------------

  function step(dt) {
    if (app.mode !== 'film' || show.done) return;
    const { reel, night, shots } = show;
    show.t += dt;
    show.shotT += dt;
    if (show.endT >= 0) {
      show.endT += dt;
      if (show.endT > DAWN) {
        show.done = true;
        cutTape();
        if (!show.keep || show.keep.blob) finish();
      }
      return;
    }
    const shot = shots[show.k];
    show.owe += dt * shot.speed;
    while (show.owe > 0 && show.i < reel.n && show.at < shot.to) {
      const passed = reel.play(night, show.i++);
      show.owe -= passed;
      show.at += passed;
    }
    const events = night.takeEvents();
    app.world.handle(events, night);
    // En accéléré, on n'entend que les cloches du port, et pas toutes à la fois.
    show.rings -= dt;
    for (const e of events) {
      if (shot.speed > 2 && (e.type !== 'port' || show.rings > 0)) continue;
      if (e.type === 'port') show.rings = 0.18;
      app.sound.event(e, night);
    }
    if (show.i < reel.n && show.at < shot.to - 1e-6) return;
    show.k += 1;
    [show.shotT, show.owe] = [0, 0];
    if (show.k < shots.length && show.i < reel.n) return look(shots[show.k], show.k);
    show.endT = 0;
    rest();
  }
  // Le petit jour, ou la nuit qui reste si la dernière lanterne s'est éteinte.
  function rest() {
    const won = show.reel.over === 'aube';
    if (won) app.world.dawnGoal = 1;
    look(null, show.k);
    app.sound.scene(won ? 'gagne' : 'perdu', show.night.plan.sea);
  }

  function labels() {
    const { night, shots, k, reel, t, shotT, endT } = show;
    const shot = shots[k];
    const n = night.saved;
    return {
      t, title: typo(app.title), place: reel.place ?? SEAS[night.plan.sea].name, hour: hourAt(show.at / Math.max(1, reel.time)),
      words: shot?.words && typo(shot.words), wordsT: shotT, wordsFor: shot ? (shot.to - shot.from) / shot.speed : 0,
      end: endT >= 0, endT, tally: n > 1 ? `${n} navires rentrés` : n ? 'Un navire rentré' : 'Demain, il fera jour',
      // Noir au début, et un battement de paupière à chaque changement de plan.
      black: Math.max(clamp01(1 - t / 0.7), k > 0 ? 0.9 * clamp01(1 - shotT / 0.16) : 0),
    };
  }

  // Après chaque image : les textes par-dessus, et la même chose sur la bande.
  function develop() {
    if (app.mode !== 'film' || show.done) return;
    const said = labels();
    const { width, height, clientWidth, clientHeight } = app.canvas;
    const k = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [Math.round(clientWidth * k), Math.round(clientHeight * k)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, w, h);
    paint(c, w, h, said);
    if (!show.keep) return;
    // La bande garde ses dimensions, même si on tourne le téléphone en route.
    const { tape, c: b } = show.keep;
    const z = Math.max(tape.width / width, tape.height / height);
    b.drawImage(app.canvas, (tape.width - width * z) / 2, (tape.height - height * z) / 2, width * z, height * z);
    paint(b, tape.width, tape.height, said);
  }

  // Le dernier écran : revoir, garder, revenir.
  async function finish() {
    const mine = show;
    canvas.remove();
    const { blob } = show.keep ?? {};
    mine.save = blob?.size ? await saverOf(blob, `nuit-au-phare.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`).catch(() => null) : null;
    if (show !== mine) return;
    app.ui.filmEnd(mine.save ? 'pris' : mine.keep ? 'rate' : type() ? 'vu' : '', Math.round(mine.long));
  }

  // Coupe la projection. Une bande coupée ne sert à rien : on ne la garde pas.
  function stop() {
    if (show.done) return;
    show.done = true;
    cutTape();
    show.keep = null;
    if (show.endT < 0) rest();
    finish();
  }

  function leave() {
    const { world } = app;
    const { restore } = show;
    show = null;
    document.body.classList.remove('photo');
    Object.assign(world, { visit: null, visiting: 0, candid: false });
    restore();
    app.canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 500);
  }

  return {
    actions: {
      film: () => start(false),
      'film-garder': () => start(true),
      'film-stop': stop,
      'film-fin': leave,
      'film-sauver': () => Promise.resolve().then(show.save).then(() => app.ui.filmSaved(), () => {}),
    },
    step,
    develop,
    get night() {
      return app.mode === 'film' ? show.night : null;
    },
    get show() {
      return show;
    },
    // L'écran s'éteint pendant la projection : on n'enregistre pas du noir.
    hide() {
      if (app.mode === 'film') stop();
    },
  };
}
