// Écrit sw.js, qui garde tout le jeu pour jouer sans réseau.
// À relancer après chaque changement : npm run offline. Un test vérifie qu'il est à jour.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);

export async function worker() {
  const files = ['index.html', 'manifest.webmanifest'];
  for (const dir of ['css', 'fonts', 'icons', 'js', 'vendor']) {
    for (const name of (await readdir(new URL(dir, root))).sort()) if (/\.(css|js|png|woff2)$/.test(name)) files.push(`${dir}/${name}`);
  }
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(await readFile(new URL(f, root)));
  return `// Écrit par tools/offline.mjs : ne pas modifier à la main.
// Le jeu entier est gardé d'un bloc, pour ne jamais mélanger deux versions.
const CACHE = 'le-phare-${hash.digest('hex').slice(0, 12)}';
const FILES = [
  './',
${files.map((f) => `  '${f}',`).join('\n')}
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
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await writeFile(new URL('sw.js', root), await worker());
