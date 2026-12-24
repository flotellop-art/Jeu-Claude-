// L'écran du téléphone reste allumé tant que le jeu se regarde sans que personne n'y touche :
// une nuit à la manette, le film de la nuit, un disque de Radio-Port.
export function makeAwake(nav = globalThis.navigator, page = globalThis.document) {
  let lock = null; // ce que le téléphone nous a confié
  let state = 'libre'; // libre, demande, tenu, refus
  const free = (held) => held.release().catch(() => {});

  return (on) => {
    if (!on) {
      if (lock) free(lock);
      lock = null;
      state = 'libre';
      return;
    }
    // Le téléphone reprend la main dès que la page n'est plus devant : on redemande au retour.
    if (state !== 'libre' || page.hidden || !nav?.wakeLock) return;
    state = 'demande';
    nav.wakeLock.request('screen').then((held) => {
      if (state !== 'demande' || lock) return free(held);
      lock = held;
      state = 'tenu';
      held.addEventListener('release', () => {
        if (lock !== held) return;
        lock = null;
        state = 'libre';
      });
    }, () => { if (state === 'demande') state = 'refus'; });
  };
}
