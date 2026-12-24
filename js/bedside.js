// « La veilleuse » de Radio-Port. Quand personne n'y touche, les boutons s'effacent et l'on fait le tour de l'île tout doucement.
// Avec une minuterie, la musique et la lumière baissent, puis tout s'éteint. `app` est le jeu (main.js).
export const SPANS = [0, 15, 30, 60]; // minutes ; 0 : sans fin
export const DUSK = 90; // secondes pour s'éteindre
const ALONE = 12; // secondes sans un geste avant que les boutons s'effacent
const TOUR = 0.018; // la promenade autour de l'île, en radians par seconde

export function makeBedside(app) {
  const it = { span: 0, left: 0, alone: 0, away: false, asleep: false };
  let shade = 1;

  function dim(k) {
    if (Math.abs(k - shade) < 0.004 && k !== 1 && k !== 0) return;
    if (k === shade) return;
    shade = k;
    app.canvas.style.opacity = k === 1 ? '' : (0.1 + 0.9 * k).toFixed(3);
    app.sound.soft(k);
  }
  function leave() {
    it.away = true;
    app.ui.screen.classList.add('repos');
    const w = app.world;
    const yaw = 0.42;
    w.startShow(() => ({ x: 0, z: 0, eye: 17, wide: 21, tall: 31 }), { yaw, elev: 0.05 }, true);
    Object.assign(w.visit, { bare: true, still: true });
  }
  function back() {
    it.away = false;
    app.ui.screen.classList.remove('repos');
    app.world.visit = null;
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
      if (it.away) app.world.visit.yaw += dt * TOUR;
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
