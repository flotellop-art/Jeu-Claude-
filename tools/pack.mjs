// Écrit dans dist/ la même page en deux fichiers de code au lieu de cent soixante, pour un réseau lent : 2 s de moins à 1,6 Mbit/s.
// Le jeu n'en a pas besoin pour marcher : le dossier du dépôt se sert tel quel. npm run pack
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const at = (name) => fileURLToPath(new URL(name, root));
const esbuild = (...args) => execFileSync(process.env.ESBUILD ?? 'npx', [...(process.env.ESBUILD ? [] : ['--yes', 'esbuild@0.28.2']), ...args, '--minify', '--charset=utf8', '--log-level=warning'], { cwd: at('.'), stdio: 'inherit' });

const swap = (text, old, next) => {
  if (text.split(old).length !== 2) throw new Error(`Introuvable dans index.html : ${old}`);
  return text.replace(old, () => next);
};

await rm(at('dist'), { recursive: true, force: true });
await mkdir(at('dist/js'), { recursive: true });
for (const dir of ['fonts', 'icons', 'vendor']) await cp(at(dir), at(`dist/${dir}`), { recursive: true });
esbuild('js/main.js', '--bundle', '--format=esm', '--external:../vendor/three.min.js', '--target=es2022', '--outfile=dist/js/phare.js');
esbuild('css/style.css', '--target=es2022', '--outfile=dist/css/style.css');

let html = await readFile(at('index.html'), 'utf8');
html = html.replace(/<!-- modules -->[^]*<!-- \/modules -->/, '<link rel="modulepreload" href="js/phare.js">\n<link rel="modulepreload" href="vendor/three.min.js">');
html = swap(html, 'src="js/main.js"', 'src="js/phare.js"');
// Deux fichiers ne font pas une jauge : elle avance d'elle-même, et finit quand ils sont là.
html = swap(html, 'transition: transform .3s;', 'transition: transform .3s; animation: avance 5s cubic-bezier(.1, .7, .3, 1) both;');
html = swap(html, '@keyframes paraitre', '@keyframes avance { to { transform: translateX(-12%); } }\n@keyframes paraitre');
html = swap(html, 'if (here >= all) watch.disconnect();', "if (here >= all) { bar.style.animation = 'none'; watch.disconnect(); }");
await writeFile(at('dist/index.html'), html);
