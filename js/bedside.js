// « La veilleuse » de Radio-Port. Quand personne n'y touche, les boutons s'effacent et la caméra se promène autour de l'île,
// comme dans « La fenêtre ».
// Avec une minuterie, la musique et la lumière baissent, puis tout s'éteint. `app` est le jeu (main.js).
import { FADE, Stroll, isSleighNight, traffic } from './shots.js';

export const SPANS = [0, 15, 30, 60]; // minutes ; 0 : sans fin
export const DUSK = 90; // secondes pour s'éteindre
const ALONE = 12; // secondes sans un geste avant que les boutons s'effacent

// Les boutons se sont effacés : le premier geste les ramène, et rien d'autre. Au doigt, le clic qui suit tomberait
// sur un bouton à peine revenu : il ne compte pas non plus. `stir` rend vrai quand le geste n'a servi qu'à ça.
export function onlyWakes(active, stir) {
  let woke = 0;
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'click']) globalThis.addEventListener?.(type, (e) => {
    if (!active() || (type === 'pointermove' && !e.movementX && !e.movementY)) return;
    const late = type === 'click' && e.timeStamp - woke < 900;
    if (type === 'click') woke = 0;
    else if (!stir() || type === 'pointermove') return;
    else if (type === 'pointerdown') woke = e.timeStamp;
    if (type === 'click' && !late) return;
    e.stopPropagation();
    if (type === 'keydown' || late) e.preventDefault();
  }, true);
}

export function makeBedside(app) {
  const it = { span: 0, left: 0, alone: 0, away: false, asleep: false };
  let shade = 1; // ce que la minuterie laisse de lumière
  let veil = 1; // le noir entre deux prises
  let stroll = null; // la caméra qui se promène

  function paint() {
    const k = (0.1 + 0.9 * shade) * veil;
    app.canvas.style.opacity = k > 0.999 ? '' : k.toFixed(3);
  }
  function dim(k) {
    if (k === shade || (Math.abs(k - shade) < 0.004 && k !== 1 && k !== 0)) return;
    shade = k;
    paint();
    app.sound.soft(k);
  }
  function leave() {
    it.away = true;
    app.ui.screen.classList.add('repos');
  }
  function back() {
    it.away = false;
    app.ui.screen.classList.remove('repos');
    Object.assign(app.world, { deck: null, traffic: null, passing: null });
    stroll = null;
    veil = 1;
    paint();
  }
  // Le temps d'un fondu, puis les prises de vue s'enchaînent.
  function wander(dt) {
    if (stroll) stroll.step(dt);
    else if (veil > 0) veil = Math.max(0, veil - dt / FADE);
    else {
      app.world.traffic = traffic;
      stroll = new Stroll(app.world, { seed: Math.floor(Math.random() * 1e6), eve: isSleighNight(new Date()) });
    }
    if (stroll) veil = stroll.fade;
    paint();
  }

  return Object.assign(it, {
    // La minuterie : sans fin, un quart d'heure, une demi-heure, une heure.
    turn() {
      it.span = SPANS[(SPANS.indexOf(it.span) + 1) % SPANS.length];
      it.left = it.span * 60;
      it.alone = 0;
      dim(1);
    },
    // Un geste, n'importe lequel. Vrai s'il n'a servi qu'à faire revenir les boutons.
    stir() {
      it.alone = 0;
      if (it.span && it.left < DUSK) it.left = DUSK; // encore éveillé : la lumière remonte
      if (!it.away) return false;
      back();
      return true;
    },
    // Vrai à l'instant où tout s'éteint.
    step(dt, watching) {
      if (it.asleep) return false;
      it.alone = watching ? it.alone + dt : 0;
      if (it.away) wander(dt);
      else if (it.alone > ALONE) leave();
      if (!it.span) return false;
      it.left -= dt;
      dim(Math.max(0, Math.min(1, it.left / DUSK)));
      if (it.left > 0) return false;
      it.asleep = true;
      if (it.away) back();
      return true;
    },
    // La lampe se rallume, ou l'on quitte la radio.
    stop() {
      if (it.away) back();
      Object.assign(it, { span: 0, left: 0, alone: 0, asleep: false });
      dim(1);
    },
  });
}
