// Emporter sa partie d'un appareil à l'autre : la sauvegarde devient un code à copier, puis à coller ailleurs.
// Une mer dessinée voyage de la même façon. `head` dit ce que le code contient.

const HEAD = 'PHARE1';
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// Six signes de contrôle : un code tronqué ou mal recopié est refusé.
function check(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36).padStart(7, '0').slice(-6);
}

export async function pack(data, head = HEAD) {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('deflate-raw'));
  let raw = '';
  for (const b of bytes) raw += String.fromCharCode(b);
  const body = btoa(raw).replace(/=+$/, '');
  return head + check(body) + body;
}

// Le code vient de l'extérieur : on n'en garde que des nombres, des drapeaux et des mots sans balise.
const plain = (s) => s.length <= 80 && !/[<>&"`\\]/.test(s);
export function clean(v, depth = 0) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return plain(v) ? v : '';
  if (typeof v !== 'object' || depth > 8) return null;
  if (Array.isArray(v)) return v.slice(0, 400).map((x) => clean(x, depth + 1));
  return Object.fromEntries(Object.entries(v).filter(([k]) => plain(k) && k !== '__proto__').map(([k, x]) => [k, clean(x, depth + 1)]));
}

// Rend la sauvegarde contenue dans un code, ou null. Les messageries coupent parfois les lignes : on ignore les blancs.
export async function unpack(code, head = HEAD) {
  const text = code.replace(/\s+/g, '');
  const at = text.indexOf(head);
  if (at < 0) return null;
  const body = text.slice(at + head.length + 6);
  if (!body || text.slice(at + head.length, at + head.length + 6) !== check(body)) return null;
  try {
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw'))));
    return data && typeof data === 'object' && !Array.isArray(data) ? clean(data) : null;
  } catch {
    return null;
  }
}

export const canCarry = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
