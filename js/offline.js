// Installation sur l'écran d'accueil et jeu sans réseau, quand le jeu a sa propre adresse.
// Dans un cadre (un artefact, par exemple), le navigateur ne le permet pas : rien ne se passe.
let offer = null;

export const canInstall = () => !!offer;
export async function install() {
  const ask = offer;
  offer = null;
  await ask?.prompt();
}

// `quiet` dit si l'on peut recharger la page sans rien interrompre, `changed` prévient quand l'offre change.
export async function goOffline(quiet, changed) {
  if (self !== top || !('serviceWorker' in navigator)) return;
  // En local, on veut toujours les derniers fichiers. Pour essayer : ?hors-ligne
  if (['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('hors-ligne')) return;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e;
    changed();
  });
  addEventListener('appinstalled', () => {
    offer = null;
    changed();
  });
  try {
    const known = !!navigator.serviceWorker.controller;
    const reg = await navigator.serviceWorker.register('sw.js');
    // Une version plus récente attend depuis la dernière visite : on la prend tout de suite, avant de jouer.
    if (known && reg.waiting && quiet()) {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
      reg.waiting.postMessage('passe-la-main');
    }
  } catch {
    // Sans service worker, le jeu marche pareil, mais seulement en ligne.
  }
}
