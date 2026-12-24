import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Les règles hors des @media, une par sélecteur.
function rules(css) {
  const all = [];
  let text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let at; (at = text.indexOf('@')) >= 0; ) {
    let i = text.indexOf('{', at) + 1;
    for (let deep = 1; deep; i++) deep += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
    text = text.slice(0, at) + text.slice(i);
  }
  for (const [, heads, body] of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) for (const head of heads.split(',')) all.push([head.trim(), body]);
  return all;
}

test('deux écrans ne se disputent pas la même classe', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf8');
  const seen = new Set();
  for (const [head, body] of rules(css)) {
    if (!/^\.[\w-]+$/.test(head) || !/(^|[;\s])display:/.test(body)) continue;
    assert.ok(!seen.has(head), `${head} est mise en page à deux endroits`);
    seen.add(head);
  }
  assert.ok(seen.size > 50);
});
