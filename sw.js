// Écrit par tools/offline.mjs : ne pas modifier à la main.
// Le jeu entier est gardé d'un bloc, pour ne jamais mélanger deux versions.
const CACHE = 'le-phare-dbd0ae53ca76';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'fonts/jost.woff2',
  'fonts/limelight.woff2',
  'icons/phare-192.png',
  'icons/phare-512.png',
  'js/aloft.js',
  'js/atelier.js',
  'js/atlas.js',
  'js/audio.js',
  'js/beasts.js',
  'js/bestiary.js',
  'js/bosses.js',
  'js/cabinet.js',
  'js/captions.js',
  'js/creatures.js',
  'js/drowned.js',
  'js/epilogue.js',
  'js/errands.js',
  'js/errandview.js',
  'js/feats.js',
  'js/fleet.js',
  'js/fx.js',
  'js/galas.js',
  'js/haptics.js',
  'js/heights.js',
  'js/icons.js',
  'js/keepers.js',
  'js/letters.js',
  'js/looks.js',
  'js/main.js',
  'js/meetings.js',
  'js/models.js',
  'js/monsters.js',
  'js/nightchart.js',
  'js/nightlog.js',
  'js/nights.js',
  'js/noel.js',
  'js/oddities.js',
  'js/offline.js',
  'js/paint.js',
  'js/photo.js',
  'js/planchart.js',
  'js/plans.js',
  'js/portraits.js',
  'js/postcard.js',
  'js/quality.js',
  'js/rng.js',
  'js/rush.js',
  'js/save.js',
  'js/scene.js',
  'js/seachart.js',
  'js/seas.js',
  'js/shaders.js',
  'js/share.js',
  'js/sim.js',
  'js/sky.js',
  'js/sleepers.js',
  'js/space.js',
  'js/specials.js',
  'js/strolls.js',
  'js/surprises.js',
  'js/text.js',
  'js/themes.js',
  'js/tides.js',
  'js/tour.js',
  'js/tourui.js',
  'js/transfer.js',
  'js/trials.js',
  'js/turns.js',
  'js/ui.js',
  'js/upgrades.js',
  'js/vignettes.js',
  'js/village.js',
  'js/visitors.js',
  'js/voices.js',
  'js/windlines.js',
  'js/winds.js',
  'js/wishes.js',
  'js/wonders.js',
  'vendor/three.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('le-phare-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// La page prévient quand elle est prête à passer à la nouvelle version.
self.addEventListener('message', (e) => {
  if (e.data === 'passe-la-main') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
