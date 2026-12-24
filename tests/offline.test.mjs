import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { page, worker } from '../tools/offline.mjs';

const read = (f) => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('sw.js garde la version actuelle du jeu (sinon : npm run offline)', async () => {
  assert.equal(await read('sw.js'), await worker());
});

test('la page demande d’avance tous ses modules (sinon : npm run offline)', async () => {
  const html = await read('index.html');
  assert.equal(html, await page());
  assert.ok([...html.matchAll(/modulepreload/g)].length > 60);
});

test('tout ce que le jeu charge est gardé', async () => {
  const kept = await worker();
  const page = await read('index.html');
  const wanted = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const name of await readdir(new URL('../js/', import.meta.url))) {
    for (const [, from] of (await read(`js/${name}`)).matchAll(/from '\.\.?\/([^']+)'/g)) wanted.push(from.startsWith('vendor/') ? from : `js/${from}`);
  }
  for (const [, from] of (await read('css/style.css')).matchAll(/url\("?\.\.\/([^")]+)/g)) wanted.push(from);
  for (const { src } of JSON.parse(await read('manifest.webmanifest')).icons) wanted.push(src);
  assert.ok(wanted.length > 60);
  for (const f of wanted) assert.ok(kept.includes(`'${f}'`), f);
});
