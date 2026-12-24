// Tous les matériaux partagent la même lumière : lune, faisceau du phare, éclat et aube.
import { Vector2, Vector3, Vector4, Color } from '../vendor/three.min.js';
import { RIMS } from './gears.js';

export const shared = {
  uTime: { value: 0 },
  uLamp: { value: new Vector3(0, 19.4, 0) },
  uSpot: { value: new Vector4(0, 40, 9, 0) }, // x, z, rayon, intensité
  uSpot2: { value: new Vector4(0, 0, 0, 0) },
  uSpot3: { value: new Vector4(0, 0, 0, 0) }, // les deux bras de la rose des vents
  uSpot4: { value: new Vector4(0, 0, 0, 0) },
  uMate: { value: new Vector4(0, 0, 0, 0) }, // la lumière bleue du second gardien
  uMateCol: { value: new Color(0.62, 0.9, 1.0) },
  uTwin: { value: 0 }, // dans la Mer miroir, la largeur du reflet de la lumière, comparée à elle
  uTwinCol: { value: new Color(0.80, 0.80, 1.0) },
  uFlip: { value: 1 }, // -1 pendant qu'on dessine le monde renversé, celui que la mer reflète
  uFlare: { value: new Vector4(0, 0, 1, 0) }, // fusée éclairante : un rond sans traînée
  uBeamCol: { value: new Color(1.0, 0.93, 0.77) },
  uHaze: { value: 1.35 },
  uAmbient: { value: new Color('#16303a') },
  uMoonCol: { value: new Color('#5f8c9c') },
  uMoonDir: { value: new Vector3(-0.45, 0.72, -0.53).normalize() },
  uFlash: { value: 0 },
  uDawn: { value: 0 },
  uNoon: { value: 0 }, // du ciel orange (0) au plein jour (1)
  uWhite: { value: 0 }, // la neige qui tient sur les toits, l'herbe et les ponts
  uSun: { value: new Vector4(0.503, 0.422, -0.754, 0) }, // d'où vient le jour, et si l'on voit le soleil
  uSunCol: { value: new Color('#ffb37a') },
  uFog: { value: new Color('#0a1c24') },
  uFogRange: { value: new Vector2(300, 900) },
  uBowl: { value: new Vector3(0, 0, 0) }, // la boule à neige : hauteur du centre, rayon et bas du verre ; rien n'en dépasse
};

const LIGHT = /* glsl */ `
uniform float uTime, uFlash, uDawn, uNoon;
uniform float uTwin;
uniform vec3 uTwinCol;
uniform vec3 uLamp, uBeamCol, uMateCol, uAmbient, uMoonCol, uMoonDir, uFog, uSunCol;
uniform vec4 uSpot, uSpot2, uSpot3, uSpot4, uMate, uFlare, uSun;
uniform vec2 uFogRange;
vec3 sunward() { return normalize(vec3(uSun.x, max(uSun.y, 0.14), uSun.z)); } // sous l'horizon, le ciel éclaire encore d'un peu plus haut

float spotAt(vec2 p, vec4 s) {
  if (s.w <= 0.0) return 0.0;
  float d = length(p - s.xy) / s.z;
  float core = 1.0 - smoothstep(0.90, 1.04, d);
  core *= 0.86 + 0.14 * smoothstep(0.0, 0.9, d);
  // Traînée sous le faisceau, du phare jusqu'au rond.
  vec2 ax = s.xy;
  float len = max(length(ax), 0.001);
  ax /= len;
  float along = dot(p, ax);
  float side = abs(p.x * ax.y - p.y * ax.x);
  float t = clamp(along / len, 0.0, 1.0);
  float w = mix(1.6, s.z * 0.92, t);
  float streak = (1.0 - smoothstep(w * 0.35, w, side)) * step(0.0, along) * (1.0 - smoothstep(len, len + s.z * 0.5, along));
  return s.w * max(core, streak * 0.24 * (0.35 + 0.65 * t));
}
// Le reflet : la même lumière, de l'autre côté de l'axe du port.
float twinAt(vec2 p) {
  if (uTwin <= 0.0) return 0.0;
  p.x = -p.x;
  return 0.92 * max(spotAt(p, vec4(uSpot.xy, uSpot.z * uTwin, uSpot.w)), spotAt(p, vec4(uMate.xy, uMate.z * uTwin, uMate.w)));
}
float beamAt(vec2 p) {
  float flare = uFlare.w * (1.0 - smoothstep(0.55, 1.05, length(p - uFlare.xy) / uFlare.z));
  float side = max(spotAt(p, uSpot2), max(spotAt(p, uSpot3), spotAt(p, uSpot4)));
  return max(max(spotAt(p, uSpot), spotAt(p, uMate)), max(max(side * 0.55, flare), twinAt(p)));
}
// À deux, chaque lumière garde sa couleur ; où elles se croisent, elles se mêlent.
vec3 beamCol(vec2 p) {
  float twin = twinAt(p);
  if (uMate.w <= 0.0 && twin <= 0.0) return uBeamCol;
  float mate = spotAt(p, uMate);
  float mine = spotAt(p, uSpot);
  vec3 c = mix(uBeamCol, uMateCol, mate / max(mate + mine, 0.001));
  return mix(c, uTwinCol, twin / max(twin + mate + mine, 0.001));
}
vec3 fogged(vec3 c, float d) {
  return mix(c, uFog, smoothstep(uFogRange.x, uFogRange.y, d));
}
`;

// La houle, identique dans le shader et en JavaScript (pour faire flotter les objets).
const WAVE = /* glsl */ `
uniform float uSwell;
float wave(vec2 p, float t) {
  return uSwell * (0.42 * sin(p.x * 0.19 + t * 0.9) + 0.36 * sin(p.y * 0.23 - t * 0.75 + 1.3)
    + 0.26 * sin((p.x + p.y) * 0.33 + t * 1.25) + 0.16 * sin((p.x * 0.8 - p.y) * 0.61 - t * 1.6));
}
`;
export const swell = { value: 1 };
// Dans la Mer de sable, le sol est fait de dunes. Elles ne bougent pas : le même calcul que dans le shader.
export const ground = { sand: false };
const { sin, max: most, min: least } = Math;
const step01 = (a, b, v) => {
  const k = least(1, most(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
function ridgeAt(x, y) {
  const [px, py] = [x + 6 * sin(y * 0.05), y + 4 * sin(x * 0.043 + 1)];
  const u = (px * 0.72 + py * 0.69) * 0.046 + 0.6 * sin(px * 0.02 - py * 0.031);
  const f = u - Math.floor(u);
  const ridge = f < 0.7 ? step01(0, 0.7, f) : 1 - step01(0.7, 1, f);
  const tall = 0.65 + 0.35 * sin(px * 0.037 - py * 0.029 + 2);
  return 1.75 * ridge * tall - 0.75 + 0.18 * sin(px * 0.31 - py * 0.22);
}
function duneAt(x, y) {
  const d = Math.hypot(x, y);
  const near = step01(12, 24, d) * (1 - step01(95, 140, d));
  const far = step01(110, 190, d);
  return (near && ridgeAt(x, y) * near) + (far && ridgeAt(x * 0.2, y * 0.2) * 6 * far);
}
export function waveAt(x, y, t) {
  if (ground.sand) return duneAt(x, y);
  return swell.value * (0.42 * Math.sin(x * 0.19 + t * 0.9) + 0.36 * Math.sin(y * 0.23 - t * 0.75 + 1.3)
    + 0.26 * Math.sin((x + y) * 0.33 + t * 1.25) + 0.16 * Math.sin((x * 0.8 - y) * 0.61 - t * 1.6));
}

// Ce que la mer sait dessiner à la fois. Le dernier numéro de récif veut dire « aucun ».
export const MOST = { reefs: 32, ice: 16, pools: 18, glows: 24 };
export const ROOFS = 64; // ajouté au numéro d'un toit d'Ys

const DUNES = /* glsl */ `
// Les dunes : une pente douce au vent, une face raide à l'abri.
float ridgeAt(vec2 q) {
  vec2 p = q + vec2(6.0 * sin(q.y * 0.05), 4.0 * sin(q.x * 0.043 + 1.0));
  float f = fract((p.x * 0.72 + p.y * 0.69) * 0.046 + 0.6 * sin(p.x * 0.02 - p.y * 0.031));
  float ridge = f < 0.7 ? smoothstep(0.0, 0.7, f) : 1.0 - smoothstep(0.7, 1.0, f);
  float tall = 0.65 + 0.35 * sin(p.x * 0.037 - p.y * 0.029 + 2.0);
  return 1.75 * ridge * tall - 0.75 + 0.18 * sin(p.x * 0.31 - p.y * 0.22);
}
// Autour du phare, des dunes ; au loin, l'erg : les mêmes, cinq fois plus larges.
float dune(vec2 q) {
  float d = length(q);
  float up = 0.0;
  if (d < 140.0) up = ridgeAt(q) * smoothstep(12.0, 24.0, d) * (1.0 - smoothstep(95.0, 140.0, d));
  if (d > 110.0) up += ridgeAt(q * 0.2) * 6.0 * smoothstep(110.0, 190.0, d);
  return up;
}`;

export const SEA_VERT = /* glsl */ `
varying vec3 vW, vSoft;
varying vec4 vClip;
uniform float uTime, uCosmos, uCloud, uSand;
uniform vec3 uHere;            // autour de quel point la houle se voit, et jusqu'où va la mer du bout du monde
uniform vec4 uPools[${MOST.pools}];
uniform vec3 uMany;
${WAVE}
${DUNES}
// Des bosses rondes et des creux pincés : le dos des nuages.
float billow(vec2 p, float t) {
  float a = abs(sin(p.x * 0.085 + 0.8 * sin(p.y * 0.052) + t * 0.05));
  float b = abs(sin(p.y * 0.105 - t * 0.04 + 0.9 * sin(p.x * 0.061 + 1.0)));
  float c = abs(sin((p.x + p.y) * 0.19 + t * 0.07));
  float d = abs(sin((p.x * 0.9 - p.y) * 0.34 - t * 0.06 + 2.0));
  return 1.5 * a + 1.4 * b + 0.8 * c + 0.5 * d - 3.5;
}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float far = smoothstep(120.0, 190.0, length(w.xz - uHere.xy));
  // Le maillage est légèrement désordonné pour que les facettes ne s'alignent pas.
  vec2 j = vec2(sin(w.x * 12.9 + w.z * 78.2), sin(w.x * 39.3 + w.z * 11.1)) * 0.55 * (1.0 - far);
  w.xz += j;
  float up = wave(w.xz, uTime) * (1.0 - far);
  vSoft = vec3(0.0, 1.0, 0.0);
  if (uCloud > 0.01) {
    float k = smoothstep(9.0, 22.0, length(w.xz)) * (1.0 - 0.6 * far);
    float y = billow(w.xz, uTime);
    // La pente sur trois mètres : les nuages gardent leur rondeur sous les facettes.
    vSoft = vec3((y - billow(w.xz + vec2(3.0, 0.0), uTime)) * k, 3.0, (y - billow(w.xz + vec2(0.0, 3.0), uTime)) * k);
    up = mix(up, y * k, uCloud);
  }
  if (uSand > 0.5) up = dune(w.xz);
  w.y += up;
  // L'eau se creuse au cœur des tourbillons, le sable aussi, un peu moins.
  for (int i = 0; i < ${MOST.pools}; i++) {
    if (float(i) >= uMany.z) break;
    float k = max(0.0, 1.0 - length(w.xz - uPools[i].xy) / max(uPools[i].z, 0.01));
    w.y -= k * k * mix(4.2, 1.5, uSand);
  }
  // Au bout du monde, la mer passe le bord et tombe.
  w.y -= uCosmos * pow(max(0.0, length(w.xz) - uHere.z - 9.0 * sin(atan(w.z, w.x) * 9.0)), 1.25) * 0.9;
  vW = w.xyz;
  vClip = gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const SEA_FRAG = /* glsl */ `
precision highp float;
varying vec3 vW, vSoft;
varying vec4 vClip;
uniform sampler2D uMirror;     // le monde renversé, vu à travers la mer de verre
uniform float uGlass;          // 1 sur la Mer miroir, 0.5 quand le reflet n'est pas dessiné
uniform sampler2D uField;      // r : distance au rocher, g : ombre portée, b : numéro du rocher, a : ombre des toits d'Ys
uniform vec2 uFieldSize;
uniform float uFieldAt;        // la carte peut être décalée vers le sud
uniform vec3 uHere;
uniform float uSeen[${MOST.reefs}];
uniform vec3 uDeep, uMid, uLit, uFoam;
uniform float uGlint, uCosmos, uCloud, uSand, uSwell;
uniform vec2 uRoad;            // la route de la lune, vue d'en haut : sa force, son écart au phare
uniform vec4 uMoonAt;          // la même, vue de la barre ou de l'île : où est la lune, et sa force
uniform sampler2D uTrail;      // la trace laissée dans le plancton : r, sa force ; g, sa fraîcheur. Au désert : r, les fleurs
uniform float uPlankton, uBloom;
uniform vec2 uTide;            // niveau de la mer sur les toits d'Ys, de 0 à 1, et force des lumières du fond
uniform vec4 uGlows[${MOST.glows}];       // x, z, rayon, intensité des fanaux
uniform vec3 uGlowCols[${MOST.glows}];
uniform vec4 uIce[${MOST.ice}];          // x, z, rayon, éclairé (les pignons aussi, qui bougent)
uniform float uGears;          // 1 sur la Mer mécanique
uniform vec4 uWheels[${RIMS.length - 1}];       // angle, arrêt, élan
uniform vec4 uPools[${MOST.pools}];        // x, z, rayon, sens
uniform vec3 uMany;            // combien de fanaux, d'icebergs et de tourbillons cette image
${LIGHT}
${DUNES}
void main() {
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  if (N.y < 0.0) N = -N;
  N = normalize(mix(N, normalize(vSoft), 0.72 * uCloud));
  if (uGlass > 0.0) N = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.55)); // des facettes à peine marquées
  vec3 V = normalize(cameraPosition - vW);
  float dCam = length(cameraPosition - vW);
  if (uSand > 0.5) {
    // La pente exacte de la dune : elle reste ronde sous les facettes du maillage.
    float e = max(0.7, dCam * 0.007);
    float y = dune(vW.xz);
    N = normalize(vec3(y - dune(vW.xz + vec2(e, 0.0)), e, y - dune(vW.xz + vec2(0.0, e))));
  }
  vec2 uv = (vW.xz - vec2(0.0, uFieldAt)) / uFieldSize + 0.5;
  bool inside = all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)));
  float rock = 16.0, shade = 0.0, seen = 0.0, wet = 0.0;
  if (inside) {
    vec4 f = texture2D(uField, uv);
    rock = f.r * 20.0 - 4.0;
    shade = max(f.g, f.a * (1.0 - smoothstep(0.1, 0.5, uTide.x)));
    int id = int(texelFetch(uField, ivec2(uv * vec2(textureSize(uField, 0))), 0).b * 255.0 + 0.5);
    // Les toits d'Ys portent un numéro à part : la marée les couvre.
    if (id >= ${ROOFS}) { id -= ${ROOFS}; wet = uTide.x; }
    if (id < ${MOST.reefs}) seen = uSeen[id];
  }
  float facet = dot(N, normalize(vec3(-0.55, 0.9, 0.35)));
  float tone = smoothstep(0.72, 1.0, facet);
  // Au-dessus des nuages, le relief fait la lumière : bosses claires, creux sombres.
  float puff = smoothstep(-3.0, 0.4, vW.y);
  tone = mix(tone, 0.3 * tone + 0.9 * puff - 0.1, uCloud);
  vec3 col = mix(uDeep, uMid, 0.12 + tone * mix(0.42, 0.75, uGlint));
  // Reflets de lune
  vec3 R = reflect(-uMoonDir, N);
  col += uMoonCol * pow(max(dot(R, V), 0.0), 26.0) * mix(0.07, 0.55, uGlint) * (1.0 - uDawn) * (1.0 - uCloud) * (1.0 - 0.9 * uSand);
  if (uMoonAt.w > 0.01) {
    // Chaque facette qui renvoie la lune vers l'œil s'allume : la route s'élargit en venant vers nous.
    // Au loin elles sont trop petites : ce sont des tirets, plus ou moins longs, qui vont et viennent.
    float row = floor(cameraPosition.y / dCam * 210.0), chance = fract(sin(row * 12.9898) * 43758.5453);
    float dash = 0.52 + 0.46 * sin(uTime * (0.9 + 1.7 * chance) + chance * 60.0), away = smoothstep(70.0, 150.0, dCam);
    vec3 half0 = normalize(uMoonAt.xyz + V + vec3((fract(chance * 37.0) - 0.5) * 0.035 * away, 0.0, 0.0));
    float glide = pow(max(dot(normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.35)), half0), 0.0), 90.0);
    glide = mix(glide, smoothstep(dash, dash + 0.12, glide), away);
    col += uMoonCol * glide * uMoonAt.w * (1.0 - 0.8 * shade) * (1.0 - uDawn) * (1.0 - uCloud) * (1.0 - uSand);
  }
  if (uCloud > 0.01) {
    vec3 soft = normalize(N + vec3(0.0, 0.8, 0.0));
    float wisp = 0.5 + 0.5 * sin(vW.x * 0.21 + 2.0 * sin(vW.z * 0.13 + uTime * 0.05) + vW.z * 0.09);
    vec3 cloud = mix(uDeep, uMid, clamp(puff * 0.85 + 0.12 * wisp, 0.0, 1.0)) + uMoonCol * (0.04 + 0.34 * puff * puff) * pow(max(dot(soft, uMoonDir), 0.0), 2.0);
    col = mix(col, cloud, uCloud * (1.0 - uDawn));
  }
  // La mer de verre : une laque sombre, et tout ce qui est au-dessus d'elle, la tête en bas.
  vec3 image = uFog;
  if (uGlass > 0.0) {
    col = mix(uDeep, uMid, 0.08 + 0.34 * tone);
    float slant = pow(1.0 - max(dot(vec3(0.0, 1.0, 0.0), V), 0.0), 2.0);
    // Le verre n'est pas tout à fait plat : l'image ondule à peine, et les facettes la décalent d'un cheveu.
    vec2 bow = vec2(sin(vW.z * 0.31 + 1.7 * sin(vW.x * 0.13) + uTime * 0.35), sin(vW.x * 0.27 + 1.3 * sin(vW.z * 0.17) - uTime * 0.28)) * 0.0016 + N.xz * 0.018;
    if (uGlass > 0.75) image = texture2D(uMirror, clamp(vClip.xy / vClip.w * 0.5 + 0.5 + bow, 0.0, 1.0)).rgb;
    else image = mix(mix(uMid, uFog, slant) * (0.6 + 0.7 * tone), mix(mix(vec3(0.62, 0.66, 0.72), vec3(0.34, 0.58, 0.74), uNoon), uFog, slant) * (0.86 + 0.2 * tone), uDawn);
    col = mix(col, image, 0.66 + 0.3 * slant);
    // Des reflets longs, comme sur un parquet ciré
    float sheen = sin(vW.x * 0.045 + vW.z * 0.075 + 1.4 * sin(vW.x * 0.021 - 0.4));
    col += uMoonCol * 0.055 * smoothstep(0.55, 1.0, sheen) * (1.0 - uDawn);
  }
  // Le sable : des rides que le vent a peignées, des faces à l'ombre, et quelques grains qui brillent.
  float ripple = 0.0, slope = 0.0;
  if (uSand > 0.5) {
    slope = dot(N, normalize(vec3(-0.62, 0.62, -0.48))) * 1.15 - 0.12; // la lune éclaire la pente au vent
    float near = 1.0 - smoothstep(60.0, 150.0, dCam);
    float along = vW.x * 0.72 + vW.z * 0.69;
    float bend = 1.7 * sin(vW.x * 0.21 - vW.z * 0.17) + 0.6 * sin(vW.x * 0.53 + vW.z * 0.31);
    ripple = sin(along * 3.1 + bend * 1.6) * near + 0.6 * sin(along * 1.35 + bend * 1.3) * (1.0 - near) * (1.0 - smoothstep(260.0, 420.0, dCam));
    float lit0 = clamp(slope + 0.09 * ripple, 0.0, 1.0);
    col = mix(uDeep, uMid, 0.1 + 0.9 * lit0) + uMoonCol * 0.10 * lit0 * lit0;
    col += uFoam * smoothstep(0.55, 1.1, vW.y) * 0.06 * (1.0 - smoothstep(190.0, 330.0, dCam)); // les crêtes accrochent la lune
    vec2 cell = floor(vW.xz * 2.2);
    float s = fract(sin(dot(cell, vec2(41.7, 289.3))) * 9358.5453);
    float grain = 1.0 - smoothstep(0.10, 0.22, length(vW.xz * 2.2 - cell - 0.5));
    col += uFoam * step(0.985, s) * grain * max(0.0, sin(uTime * 1.6 + s * 900.0)) * near * 0.5 * (1.0 - uDawn);
    tone = lit0;
  }
  // La route de la lune : une bande de facettes qui s'allument et s'éteignent avec la houle.
  float road = uRoad.x * (1.0 - uGlint) * (1.0 - uDawn) * (1.0 - step(0.01, uGlass));
  if (road > 0.01) {
    float off = (vW.x * 0.93 + vW.z * 0.37 + uRoad.y + 5.0 * sin(vW.z * 0.05)) / 14.0;
    float wink = pow(max(dot(N, normalize(vec3(-0.30, 0.85, -0.42) + V)), 0.0), 90.0);
    col += uMoonCol * (0.06 + wink) * exp(-off * off) * road * (1.0 - 0.7 * shade) * (1.0 - 0.7 * max(uCloud, uSand));
  }

  if (uCosmos > 0.01) {
    // Les étoiles se reflètent dans l'eau, et un voile clair borde la chute.
    vec2 g = vW.xz * 0.36 + N.xz * 0.9;
    vec2 cell = floor(g);
    float s = fract(sin(dot(cell, vec2(41.7, 289.3))) * 9358.5453);
    vec2 off = 0.25 + 0.5 * vec2(fract(s * 17.3), fract(s * 71.9));
    float star = step(0.8, s) * (1.0 - smoothstep(0.03, 0.05 + 0.11 * fract(s * 31.0), length(fract(g) - off))) * (0.45 + 0.55 * sin(uTime * 1.4 + s * 700.0));
    float haze = 0.5 + 0.5 * sin(vW.x * 0.032 + vW.z * 0.05 + 1.3 * sin(vW.x * 0.021 - vW.z * 0.017));
    vec3 sky = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.66), step(0.93, s)) * max(star, 0.0) * 0.8 + vec3(0.10, 0.06, 0.20) * haze * haze * 0.8;
    float rim = smoothstep(uHere.z - 26.0, uHere.z + 6.0, length(vW.xz));
    col += (sky + uFoam * rim * 0.4) * uCosmos * (1.0 - uDawn);
  }

  if (uTide.y > 0.01) {
    // La ville sous la mer : des toits au fond de l'eau, leurs fenêtres, et un réverbère à chaque carrefour.
    vec2 p = mat2(0.94, 0.34, -0.34, 0.94) * vW.xz + N.xz * 1.8;
    vec2 g = p / vec2(9.5, 8.0);
    vec2 cell = floor(g);
    vec2 l = (g - cell - 0.5) * vec2(9.5, 8.0);
    float s = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
    if (s > 0.55) l = l.yx;
    vec2 size = vec2(2.5, 1.7) + vec2(fract(s * 13.0), fract(s * 29.0)) * vec2(0.8, 0.7);
    float far = length(vW.xz);
    float town = smoothstep(18.0, 34.0, far) * (1.0 - smoothstep(70.0, 130.0, far));
    float quarter = smoothstep(0.0, 0.6, sin(vW.x * 0.055 + 1.0) * sin(vW.z * 0.047 - 0.6) + 0.5) * town * uTide.y * (1.0 - uDawn) * mix(1.0, 0.62, uTide.x);
    float lived = step(0.22, fract(s * 7.0));
    vec2 out2 = abs(l) - size;
    float roof = 1.0 - smoothstep(0.0, 0.35, max(out2.x, out2.y));
    col *= 1.0 + roof * lived * quarter * (l.y > 0.0 ? 0.36 : -0.18);
    // Deux ou trois fenêtres le long de chaque façade, et leur lueur dans la rue
    float row = fract(l.x / 1.7 + 0.5) - 0.5;
    float eave = abs(abs(l.y) - size.y - 0.3);
    float along = 1.0 - smoothstep(size.x - 0.7, size.x - 0.2, abs(l.x));
    float on = step(0.45, fract(s * 53.0 + floor(l.x / 1.7 + 0.5) * 0.37 + step(0.0, l.y) * 0.21));
    float win = (1.0 - smoothstep(0.16, 0.24, abs(row))) * (1.0 - smoothstep(0.22, 0.42, eave)) + 0.22 * (1.0 - smoothstep(0.2, 1.5, eave));
    float breath = 0.7 + 0.3 * sin(uTime * 0.7 + s * 40.0);
    col += vec3(1.0, 0.70, 0.32) * win * along * on * lived * quarter * breath * 0.42;
    float lamp = length((g - floor(g + 0.5)) * vec2(9.5, 8.0));
    col += vec3(0.36, 1.0, 0.76) * (0.5 * (1.0 - smoothstep(0.15, 0.4, lamp)) + 0.12 * (1.0 - smoothstep(0.2, 2.2, lamp))) * quarter * 0.6;
  }

  if (uPlankton > 0.01) {
    // Le plancton : quelques grains qui dorment partout, et une route de lumière là où le faisceau est passé.
    vec2 trace = inside ? texture2D(uTrail, uv).rg : vec2(0.0);
    vec2 g = vW.xz * 0.85 + N.xz * 1.1;
    vec2 cell = floor(g);
    float s = fract(sin(dot(cell, vec2(63.7, 157.1))) * 21543.758);
    vec2 off = 0.25 + 0.5 * vec2(fract(s * 19.3), fract(s * 61.7));
    float mote = step(0.5, s) * (1.0 - smoothstep(0.06, 0.12 + 0.2 * fract(s * 37.0), length(fract(g) - off))) * (0.55 + 0.45 * sin(uTime * (1.2 + 2.0 * fract(s * 13.0)) + s * 600.0));
    float drift = smoothstep(0.1, 1.0, sin(vW.x * 0.052 + uTime * 0.11) * sin(vW.z * 0.061 - uTime * 0.07) + 0.45);
    vec3 bio = mix(vec3(0.04, 0.42, 0.72), vec3(0.30, 1.0, 0.84), trace.r);
    col += (bio * (trace.r * (0.34 + 0.5 * trace.r + 0.5 * tone) + mote * (0.22 * drift + 1.3 * trace.r)) + vec3(0.75, 1.0, 0.92) * trace.g * 0.22) * uPlankton * (1.0 - uDawn);
  }

  // Les roues dentées, juste sous la surface : un cercle ajouré et ses dents, un moyeu de rivets, et l'eau qui les trouble.
  float metal = 0.0, line = 0.0, held = 0.0;
  vec3 brass = vec3(0.0);
  if (uGears > 0.5 && dCam < 420.0) {
    vec2 p = vW.xz + N.xz * 0.9;
    float d = length(p), turn = atan(p.y, p.x);
    vec4 wheel = vec4(0.0);
    float r0 = 0.0, r1 = 0.0;
    int id = -1;
    ${RIMS.slice(1).map((r1, i) => `${i ? 'else ' : ''}if (d > ${RIMS[i].toFixed(1)} && d <= ${r1.toFixed(1)}) { id = ${i}; r0 = ${RIMS[i].toFixed(1)}; r1 = ${r1.toFixed(1)}; wheel = uWheels[${i}]; }`).join('\n    ')}
    if (id >= 0) {
      float wide = r1 - r0, a = turn - wheel.x;
      float teeth = floor(6.2832 * r1 / 4.4 + 0.5);
      float t = abs(fract(a * teeth / 6.2832) - 0.5) * 2.0; // 0 au creux, 1 sur la dent
      float edge = r1 - 0.45 - 1.7 * (1.0 - smoothstep(0.42, 0.62, t));
      float sd = min(edge - d, d - r0 - 0.9);
      metal = smoothstep(0.0, 0.3, sd);
      // Les jours, entre deux bras
      float arms = floor(6.2832 * r0 / 11.0 + 0.5);
      float side = (0.5 - abs(fract(a * arms / 6.2832) - 0.5)) * 6.2832 / arms * d - 1.3;
      float hole = min(side, min(d - r0 - wide * 0.24, r0 + wide * 0.66 - d));
      metal *= 1.0 - smoothstep(0.0, 0.3, hole);
      line = metal * max(1.0 - smoothstep(0.25, 0.75, sd), 1.0 - smoothstep(0.0, 0.5, -hole)) ;
      // Un rivet au pied de chaque dent
      float bolt = length(vec2((fract(a * teeth / 6.2832) - 0.5) * 6.2832 / teeth * d, d - r1 + 3.5));
      line = max(line, metal * (1.0 - smoothstep(0.24, 0.42, bolt)) * 0.9);
      held = wheel.y;
      brass = mix(id % 2 == 0 ? vec3(0.86, 0.60, 0.26) : vec3(0.76, 0.40, 0.30), vec3(1.0, 0.82, 0.42), 0.55 * held);
      metal *= (1.0 - smoothstep(300.0, 420.0, dCam)) * (0.25 + 0.75 * smoothstep(0.10, 0.45, V.y));
      line *= 1.0 - smoothstep(180.0, 320.0, dCam);
      col = mix(col, brass * (0.24 + 0.24 * tone + 0.12 * held), metal * (0.6 + 0.1 * held));
      col += brass * line * (0.14 + 0.36 * held);
    }
  }

  // Icebergs : ils bougent, leur ombre et leur écume se calculent ici.
  float frost = 99.0, known = 0.0;
  int glows = int(uMany.x), bergs = int(uMany.y), pools = int(uMany.z);
  for (int i = 0; i < bergs; i++) {
    float r = uIce[i].z;
    if (r <= 0.0) continue;
    vec2 c = uIce[i].xy;
    float d0 = length(c);
    vec2 dir = c / d0;
    float along = dot(vW.xz, dir) - d0;
    float lat = abs(vW.x * dir.y - vW.z * dir.x);
    if (along > 0.0 && along < r * 4.0) shade = max(shade, (1.0 - along / (r * 4.0)) * clamp((r - lat) * 1.2, 0.0, 1.0));
    float off = length(vW.xz - c) - r * 0.98;
    if (off < frost) known = uIce[i].w;
    frost = min(frost, off);
  }

  float L = beamAt(vW.xz);
  L *= 1.0 - 0.82 * shade;
  L = max(L, uFlash * 0.85);
  vec3 toLamp = normalize(uLamp - vW);
  float diff = 0.55 + 0.75 * max(dot(N, toLamp), 0.0);
  float mirror = pow(max(dot(reflect(-toLamp, N), V), 0.0), 18.0);
  vec3 beam = beamCol(vW.xz);
  vec3 lit = (mix(uLit, vec3(1.0, 0.92, 0.76), 0.48) * (0.72 + 0.5 * tone) + 0.10) * diff * beam + beam * mirror * 0.6;
  lit = mix(lit, mix(uLit, vec3(1.0, 0.95, 0.86), 0.45) * beam * (0.52 + 0.56 * puff), uCloud * 0.85);
  if (uSand > 0.5) {
    // Sous la lampe, chaque ride a son ombre.
    float rake = max(dot(normalize(N + vec3(0.72, 0.0, 0.69) * ripple * 0.16), toLamp), 0.0);
    lit = mix(uLit * 0.62, mix(uLit, vec3(1.0, 0.95, 0.82), 0.35), 0.3 + 0.7 * rake) * beam * (0.78 + 0.45 * rake + 0.10 * ripple);
  }
  // Sur le verre, la lumière laisse voir le reflet qu'elle traverse.
  if (uGlass > 0.0) lit = lit * 0.66 + image * (0.42 + 0.3 * tone) + beam * 0.05;
  col = mix(col, lit, clamp(L, 0.0, 1.0));
  // Dans la lumière, les roues prennent leur vraie couleur.
  if (metal > 0.0) col = mix(col, brass * beam * (0.62 + 0.42 * tone + 0.5 * line), metal * 0.5 * clamp(L, 0.0, 1.0));

  // Le désert en fleurs : une mousse verte, et un semis de corolles trop petites pour leur modèle.
  float moss = uBloom > 0.5 && inside ? texture2D(uTrail, uv).r : 0.0;
  vec3 seed = vec3(0.0);
  float dot0 = 0.0;
  if (moss > 0.01) {
    vec2 g = mat2(0.82, 0.57, -0.57, 0.82) * vW.xz * 1.15 + 0.5 * sin(vW.zx * 0.31);
    vec2 cell = floor(g);
    float s = fract(sin(dot(cell, vec2(63.7, 157.1))) * 21543.758);
    vec2 off = 0.28 + 0.44 * vec2(fract(s * 19.3), fract(s * 61.7));
    float size = (0.12 + 0.16 * fract(s * 37.0)) * smoothstep(s * 0.7, s * 0.7 + 0.3, moss);
    dot0 = (1.0 - smoothstep(size * 0.7, size, length(g - cell - off))) * step(0.02, size) * step(0.42, fract(s * 91.7));
    float pick = fract(s * 7.7 + 0.12 * sin(vW.x * 0.09) + 0.12 * cos(vW.z * 0.08));
    seed = pick < 0.28 ? vec3(1.0, 0.50, 0.70) : pick < 0.5 ? vec3(1.0, 0.82, 0.36) : pick < 0.72 ? vec3(1.0, 0.94, 0.86) : pick < 0.88 ? vec3(0.70, 0.56, 1.0) : vec3(1.0, 0.48, 0.30);
    float patchy = 0.75 + 0.25 * sin(vW.x * 0.9 + 1.7 * sin(vW.z * 0.7)) * sin(vW.z * 1.1);
    col = mix(col, col * vec3(0.44, 0.98, 0.56) + vec3(0.0, 0.035, 0.02), moss * 0.8 * patchy);
    col = mix(col, seed * (0.36 + 0.85 * L), dot0 * 0.9);
  }

  // Des moutons : un trait d'écume sur les plus hautes crêtes, plus souvent quand ça souffle.
  float high = vW.y / max(uSwell, 0.4) - 0.62 + 0.3 * clamp(uSwell - 0.8, 0.0, 1.0);
  if (high > 0.02 && uCloud < 0.5 && uSand < 0.5 && uGlass <= 0.0 && dCam < 260.0) {
    high = min(high * 2.3, 1.0);
    float ridge = (mod((vW.x + vW.z) * 0.33 + uTime * 1.25 + 1.5708, 6.2832) - 3.1416) * 2.14; // mètres jusqu'à la crête
    ridge = abs(ridge + 0.7 * sin(vW.x * 0.52 - vW.z * 0.6) + 0.22 * sin(vW.x * 1.9 - vW.z * 1.6));
    col = mix(col, uFoam, high * (1.0 - smoothstep(0.42 * high, 0.42 * high + 0.22, ridge)) * (0.2 + 0.5 * L + 0.4 * uDawn));
  }

  // La grande lampe se mire dans l'eau, même quand le faisceau regarde ailleurs.
  col += uBeamCol * (mirror * mirror * mirror * 0.42 * (1.0 - L) * (1.0 - uDawn) * (1.0 - uCloud) * (1.0 - uSand));

  // Fanaux des navires et feux du port : leur lueur, et leur reflet qui danse d'une facette à l'autre.
  for (int i = 0; i < glows; i++) {
    float g = max(0.0, 1.0 - length(vW.xz - uGlows[i].xy) / uGlows[i].z);
    if (g <= 0.0) continue;
    vec3 to = normalize(vec3(uGlows[i].x, 3.4, uGlows[i].y) - vW);
    float dance = max(dot(reflect(-to, N), V), 0.0);
    dance *= dance * dance;
    col += uGlowCols[i] * uGlows[i].w * (g * g * (0.45 + 0.8 * tone) + g * dance * dance * dance * (1.0 - max(uCloud, uSand)));
  }

  if (uGears > 0.5) {
    if (frost < 5.0) {
      // Un pignon brasse l'eau autour de lui.
      float wob = sin(vW.x * 1.9 + vW.z * 1.1 + uTime * 2.2) * 0.25;
      float ring = smoothstep(0.35, 0.85, sin((frost + wob) * 2.6 - uTime * 2.4)) * exp(-max(frost, 0.0) * 0.6);
      float f = max(1.0 - smoothstep(0.1, 0.95, frost + wob), ring * 0.85);
      col = mix(col, uFoam, clamp(f * (0.13 + 0.5 * known + 0.95 * L + 0.6 * uDawn), 0.0, 1.0));
      col += vec3(0.42, 0.28, 0.10) * known * exp(-abs(frost - 0.4) * 1.6) * (1.0 - L) * (1.0 - uDawn);
    }
  } else if (frost < 6.0) {
    float wob = sin(vW.x * 1.9 + vW.z * 1.1 + uTime * 0.6) * 0.3;
    float edge = 1.0 - smoothstep(0.1, 1.0, frost + wob);
    float ring = smoothstep(0.5, 0.95, sin((frost + wob) * 2.4 - uTime * 1.2)) * exp(-max(frost, 0.0) * 0.7);
    // La glace immergée éclaircit l'eau tout autour.
    col += vec3(0.10, 0.30, 0.34) * exp(-max(frost, 0.0) * 0.75) * (0.55 + 0.9 * L);
    col = mix(col, uFoam, clamp(max(edge, ring * 0.7) * (0.30 + 0.8 * L + 0.5 * uDawn), 0.0, 1.0));
  }
  float pit = 1.0, froth = 0.0; // ce que le plein jour en montre encore
  for (int i = 0; i < pools; i++) {
    vec2 q = vW.xz - uPools[i].xy;
    float d = length(q) / max(uPools[i].z, 0.01);
    if (d >= 1.05) continue;
    if (uPools[i].w > 1.5) {
      // Des sables mouvants : une cuvette de sable mouillé, et des cercles qui se resserrent.
      float turn = atan(q.y, q.x);
      float e = d + (0.05 * sin(turn * 5.0 + 1.3) + 0.03 * sin(turn * 9.0 - uTime * 0.4)) * d;
      float body = 1.0 - smoothstep(0.78, 1.0, e);
      float rings2 = smoothstep(0.25, 0.95, sin(e * 17.0 + uTime * 2.1 + 0.5 * d * sin(turn * 3.0)));
      col = mix(col, mix(uDeep * 0.62, uLit * vec3(0.55, 0.42, 0.36), clamp(L, 0.0, 1.0)), body * (0.72 + 0.2 * (1.0 - e)));
      col += (uMid * 0.55 + uFoam * (0.10 + 0.4 * L)) * rings2 * body * (0.35 + 0.65 * smoothstep(0.1, 0.5, e));
      col = mix(col, uFoam, (1.0 - smoothstep(0.0, 0.07, abs(e - 0.93))) * (0.20 + 0.4 * L + 0.3 * uDawn));
      pit *= 1.0 - body * (0.46 - 0.34 * rings2);
      froth = max(froth, 0.5 * (1.0 - smoothstep(0.0, 0.07, abs(e - 0.93))));
      continue;
    }
    float a = atan(q.y, q.x) * uPools[i].w;
    float arms = sin(a * 3.0 + log(d + 0.06) * 6.5 - uTime * 3.4) * 0.5 + 0.5;
    float fine = sin(a * 5.0 + log(d + 0.06) * 11.0 - uTime * 5.0) * 0.5 + 0.5;
    float band = smoothstep(0.55, 0.95, arms * 0.75 + fine * 0.3);
    float rim = smoothstep(1.05, 0.7, d);
    col = mix(col, uDeep * 0.35, rim * (1.0 - smoothstep(0.0, 0.5, d)) * 0.9);
    col = mix(col, uFoam, band * rim * smoothstep(0.08, 0.3, d) * (0.34 + 0.6 * L + 0.3 * uDawn));
    pit *= 1.0 - 0.6 * rim * (1.0 - smoothstep(0.0, 0.6, d));
    froth = max(froth, 0.75 * band * rim * smoothstep(0.08, 0.3, d));
  }

  // Écume autour des rochers
  if (rock < 7.0) {
    float wob = sin(vW.x * 1.7 + vW.z * 0.9) * 0.35 + sin(vW.z * 2.3 - vW.x) * 0.25;
    float rings = smoothstep(0.35, 0.85, sin((rock + wob) * 2.1 - uTime * 1.5));
    float edge = 1.0 - smoothstep(0.15, 0.9, rock + wob * 0.6 + 0.25 * sin(uTime * 1.3 + vW.x));
    float dry = 1.0 - smoothstep(0.12, 0.62, wet);
    // Les nuages, eux, se pressent sans bruit contre la roche.
    rings *= 1.0 - max(max(uCloud, uSand), step(0.01, uGlass));
    edge = mix(edge, 0.75 * (1.0 - smoothstep(-0.6, 2.8, rock + wob)), uCloud);
    edge = mix(edge, 0.55 * (1.0 - smoothstep(-0.8, 2.2, rock + wob)), uSand); // une langue de sable contre la roche
    float f = max(edge, rings * exp(-max(rock, 0.0) * 0.55) * 0.9) * dry;
    if (wet > 0.0 && dry < 1.0) {
      // Un toit noyé : sa masse claire sous l'eau, et l'écume qui se lève quand la mer se retire.
      float body = 1.0 - smoothstep(-1.2, 0.6, rock + wob);
      col = mix(col, mix(uMid, uLit, 0.45), body * (0.12 + 0.42 * seen + 0.25 * L) * (1.0 - dry));
      f += (1.0 - smoothstep(0.0, 1.6, abs(rock + wob))) * smoothstep(0.98, 0.7, wet) * (0.6 + 0.4 * sin(uTime * 9.0 + vW.x * 2.0)) * (1.0 - dry);
    }
    float vis = 0.09 + 0.5 * seen + 0.95 * L + 0.6 * uDawn;
    col = mix(col, uFoam, clamp(f * vis, 0.0, 1.0));
    // Un récif repéré garde un liseré phosphorescent.
    col += mix(vec3(0.10, 0.34, 0.32), vec3(0.42, 0.26, 0.10), uSand) * seen * exp(-abs(rock - 0.4) * 1.6) * (1.0 - L) * (1.0 - uDawn) * (0.35 + 0.65 * dry);
  }
  if (uDawn > 0.0) {
    float glare = pow(max(dot(reflect(-sunward(), N), V), 0.0), 7.0);
    vec3 sunny = mix(mix(vec3(0.20, 0.42, 0.50), vec3(0.07, 0.34, 0.47), uNoon), mix(vec3(0.45, 0.68, 0.70), vec3(0.32, 0.64, 0.71), uNoon), tone) + uSunCol * (0.10 + mix(0.62, 0.5, uNoon) * glare);
    sunny = mix(sunny, mix(vec3(0.62, 0.56, 0.72), vec3(1.0, 0.86, 0.78), clamp(tone, 0.0, 1.0)), uCloud);
    sunny = mix(sunny, mix(vec3(0.62, 0.36, 0.34), vec3(1.0, 0.80, 0.56), clamp(slope * 0.9 + 0.14 * ripple + 0.1, 0.0, 1.0)), uSand);
    if (uGlass > 0.0) sunny = mix(sunny, image * 1.04, 0.62);
    if (metal > 0.0) sunny = mix(sunny, brass * (0.86 + 0.3 * tone + 0.4 * line), metal * 0.55);
    sunny = mix(mix(sunny, sunny * vec3(0.56, 0.86, 0.50), moss * 0.8), seed, dot0);
    sunny = mix(sunny * pit, vec3(1.0, 0.96, 0.90), froth);
    col = mix(col, sunny, uDawn * (1.0 - 0.25 * clamp(L, 0.0, 1.0)));
  }
  gl_FragColor = vec4(fogged(col, dCam), 1.0);
}`;

// Objets en facettes : couleur par sommet, `glow` pour ce qui brille tout seul.
export const OBJ_VERT = /* glsl */ `
attribute vec3 color;
attribute float glow;
attribute vec2 bend;           // x : hauteur relative, y : phase (tentacules, voiles, ailes)
varying vec3 vW, vCol;
varying float vGlow;
uniform float uTime;
uniform float uBend, uFlap, uFlip;
#ifdef FLOWER
uniform sampler2D uTrail;
uniform vec2 uFieldSize;
#endif
#ifdef FISH
attribute vec2 fish;           // x : où en est la nage, y : ce qu'il brille
#endif
void main() {
  vec3 p = position;
  #ifdef FISH
    // La tête suit sa route, la queue bat.
    float free = smoothstep(0.7, -1.2, p.x);
    p.z += sin(fish.x + p.x * 2.1) * 0.34 * free;
  #endif
  #ifdef TENTACLE
    float t = bend.x;
    float a = bend.y;
    float curl = t * t * (3.4 + 1.3 * sin(uTime * 1.9 + a * 3.0));
    vec2 out2 = vec2(cos(a), sin(a));
    float inward = mix(1.0, -1.35, uBend);
    p.xz += out2 * curl * inward + vec2(-out2.y, out2.x) * sin(uTime * 2.6 + t * 4.0 + a) * t * 1.3;
    p.y -= t * t * 1.6 * (0.6 + 0.4 * sin(uTime * 1.4 + a));
  #endif
  #ifdef WING
    float flap = sin(uTime * uFlap + modelMatrix[3].x * 0.35) * 0.9 + 0.25;
    p.y += abs(p.z) * flap * bend.x;
    p.z *= 1.0 - 0.25 * abs(flap) * bend.x;
  #endif
  #ifdef JELLY
    // L'ombrelle bat, les filaments ondulent.
    float beat = sin(uTime * 2.6 + modelMatrix[3].x);
    if (bend.x <= 1.0 && bend.y == 0.0) p.xz *= 1.0 + 0.13 * beat * bend.x;
    else {
      p.y += 0.12 * sin(uTime * 2.2 + bend.y * 2.0 - bend.x * 1.4) * bend.x;
      p.xz += vec2(-sin(bend.y), cos(bend.y)) * 0.28 * sin(uTime * 1.7 + bend.x * 1.6 + bend.y * 3.0) * bend.x;
    }
  #endif
  #ifdef FLOWER
    // Elle sort de terre à mesure que sa touffe s'ouvre, puis se balance.
    float open = smoothstep(0.15, 0.85, texture2D(uTrail, bend / uFieldSize + 0.5).r);
    vec3 root = vec3(bend.x, p.y - 1.6, bend.y);
    p = root + (p - root) * open;
    p.xz += vec2(0.16, 0.09) * sin(uTime * 1.6 + bend.x * 0.3 + bend.y * 0.2) * open;
    p.y -= (1.0 - open) * 1.2;
  #endif
  #ifdef SHADE
    p.y += sin(uTime * 4.0 - p.x * 0.9) * 0.35 * bend.x;
    p.z += sin(uTime * 5.0 - p.x * 1.1) * 0.45 * bend.x;
  #endif
  #ifdef USE_INSTANCING
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  #else
    vec4 w = modelMatrix * vec4(p, 1.0);
  #endif
  vW = vec3(w.x, w.y * uFlip, w.z);
  vCol = color;
  #ifdef FISH
    vGlow = max(glow, fish.y);
  #else
    vGlow = glow;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const OBJ_FRAG = /* glsl */ `
precision highp float;
varying vec3 vW, vCol;
varying float vGlow;
uniform float uSeen1, uOpacity, uHurt, uBase, uHide, uWraith, uFlip, uPlain, uWhite;
uniform vec3 uTint, uVeil, uBowl;
${LIGHT}
void main() {
  if (uFlip < 0.0 && vW.y < 0.0) discard; // ce qui trempe ne se reflète pas
  if (uBowl.y > 0.0 && (vW.y < uBowl.z || length(vec3(vW.x, vW.y - uBowl.x, vW.z)) > uBowl.y)) discard;
  vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 V = normalize(vec3(cameraPosition.x, cameraPosition.y * uFlip, cameraPosition.z) - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 toLamp = normalize(vec3(uLamp.x, max(uLamp.y, vW.y + 3.0), uLamp.z) - vW);
  float L = max(beamAt(vW.xz), uFlash * 0.9);
  float dl = 0.30 + 0.85 * max(dot(N, toLamp), 0.0);
  float top = 0.5 + 0.5 * N.y;
  vec3 base = vCol * uTint;
  // La neige se pose sur ce qui est à peu près plat, un peu moins par endroits ; en haut de la tour, le vent en emporte un peu.
  float snow = uWhite > 0.0 ? uWhite * (1.0 - 0.3 * smoothstep(12.0, 15.0, vW.y)) * smoothstep(0.5, 0.72, N.y + 0.07 * sin(vW.x * 1.3 + vW.z * 0.7) * sin(vW.z * 1.7)) : 0.0;
  base = mix(base, vec3(0.88, 0.93, 1.0), snow);
  vec3 col = base * (uAmbient * (0.8 + 0.9 * top) + uMoonCol * max(dot(N, uMoonDir), 0.0) * 0.75) * uBase;
  // Un récif que personne n'a éclairé se confond presque avec l'eau.
  col = mix(col, uVeil * (0.72 + 0.5 * top), uHide);
  vec3 beam = beamCol(vW.xz);
  col += base * beam * L * dl * 1.12;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += beam * rim * L * 0.22;
#ifdef FISH
  col = mix(col, vCol * (0.3 + 0.55 * top), 0.8 * clamp(L, 0.0, 1.0)); // dans le rond, un poisson garde ses couleurs au lieu de blanchir
#endif
  vec3 sun = mix(vec3(0.55, 0.55, 0.62), vec3(0.62, 0.66, 0.70), uNoon) + uSunCol * 0.75 * max(dot(N, sunward()), 0.0);
  // La neige reste claire à l'ombre, et n'éblouit pas en plein soleil.
  sun = mix(sun, 0.70 + 0.22 * sun, snow * (0.35 + 0.65 * uNoon));
  vec3 day = base * sun;
  col = mix(col, day, uDawn * 0.9);
  // Mémoire des récifs : un reflet froid qui s'efface.
  col += vec3(0.10, 0.30, 0.29) * uSeen1 * (0.35 + 0.65 * top) * (1.0 - clamp(L, 0.0, 1.0)) * (1.0 - uDawn);
  col = mix(col, vCol * 1.25, vGlow * (1.0 - 0.55 * uDawn));
  // Traversée : le navire devient spectral.
  col = mix(col, vec3(0.18, 0.62, 0.50) * (0.5 + 0.6 * top) + vec3(0.5, 1.0, 0.82) * rim, uWraith);
  col = mix(col, vec3(1.0, 0.45, 0.30), uHurt * 0.75);
  // Chez le peintre : une lumière d'atelier, pour que le mur ait la couleur du pot.
  col = mix(col, base * (0.77 + 0.29 * max(dot(N, V), 0.0)), uPlain);
  gl_FragColor = vec4(fogged(col, length(cameraPosition - vW)), uOpacity);
}`;

// Le faisceau : un cône additif de la lanterne jusqu'au rond de lumière.
export const BEAM_VERT = /* glsl */ `
attribute vec2 cone;           // angle autour de l'axe, avancée 0..1
uniform float uFlip;
uniform vec3 uLamp;
uniform vec4 uAim;
varying float vT, vEdge, vA;
varying vec3 vW;
void main() {
  float a = cone.x, t = cone.y;
  vec3 target = vec3(uAim.x, 0.2, uAim.y);
  vec3 rim0 = uLamp + vec3(cos(a), sin(a) * 0.6, sin(a)) * 0.75;
  vec3 rim1 = target + vec3(cos(a), 0.0, sin(a)) * uAim.z * 0.98;
  vec3 p = mix(rim0, rim1, t);
  vec3 axis = mix(uLamp, target, t);
  vec3 n = normalize(p - axis);
  vec3 dir = normalize(target - uLamp);
  n = normalize(n - dir * dot(n, dir));
  vec3 v = normalize(cameraPosition - p);
  vEdge = abs(dot(n, normalize(v - dir * dot(v, dir))));
  vT = t;
  vA = a;
  vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, p.y * uFlip, p.z, 1.0);
}`;
export const BEAM_FRAG = /* glsl */ `
precision highp float;
varying float vT, vEdge, vA;
varying vec3 vW;
uniform vec4 uAim;
uniform vec3 uBeamCol;
uniform float uTime, uStrength;
void main() {
  float dust = 0.85 + 0.15 * sin(vW.x * 0.55 + uTime * 0.8) * sin(vW.z * 0.47 - uTime * 0.6 + vW.y * 0.4);
  // Des rais plus vifs que d'autres, qui tournent lentement avec la lentille
  float rays = 0.84 + 0.16 * sin(vA * 5.0 + uTime * 0.35) * sin(vA * 8.0 - uTime * 0.22);
  float a = pow(vEdge, 1.5) * mix(0.5, 0.15, pow(vT, 0.6)) * dust * rays;
  gl_FragColor = vec4(uBeamCol, a * uAim.w * uStrength);
}`;

// Particules : halos, étincelles, embruns.
export const PART_VERT = /* glsl */ `
attribute vec2 corner;
attribute vec4 center;         // position, taille
attribute vec4 tint;
attribute float kind;          // 0 halo, 1 goutte, 2 anneau posé sur l'eau, 3 disque posé sur l'eau, 4 lanterne céleste
uniform float uFlip;
varying vec2 vC;
varying vec4 vTint;
varying float vKind;
void main() {
  vC = corner;
  vTint = tint;
  vKind = kind;
  vec4 p;
  if (kind > 1.5 && kind < 3.5) p = viewMatrix * vec4(center.xyz + vec3(corner.x, 0.0, corner.y) * (uFlip < 0.0 ? 0.0 : center.w), 1.0);
  else {
    p = viewMatrix * vec4(center.x, center.y * uFlip, center.z, 1.0);
    p.xy += corner * center.w;
  }
  gl_Position = projectionMatrix * p;
  if (kind < 0.5 && center.y < 6.0 && uFlip > 0.0) {
    // Au ras de l'eau, le bas d'un halo reste à la hauteur de son centre : sinon il trempe, et la vague le coupe net.
    float dip = max(0.0, -corner.y * center.w * viewMatrix[1][1]) / max(0.35, viewMatrix[1][2]);
    vec4 q = projectionMatrix * vec4(p.xy, p.z + dip, 1.0);
    gl_Position.z = q.z / q.w * gl_Position.w;
  }
}`;
export const PART_FRAG = /* glsl */ `
precision mediump float;
varying vec2 vC;
varying vec4 vTint;
varying float vKind;
void main() {
  float d = length(vC);
  float a;
  if (vKind > 3.5) {
    // Une lanterne céleste : un sac de papier, plus clair près de sa flamme
    float w = mix(0.34, 0.58, smoothstep(-0.9, 0.2, vC.y)) * sqrt(max(0.0, 1.0 - pow(max(0.0, vC.y - 0.15) / 0.75, 2.0)));
    a = (1.0 - smoothstep(w - 0.07, w + 0.01, abs(vC.x))) * smoothstep(-0.86, -0.8, vC.y) * (0.72 - 0.4 * vC.y);
  } else if (vKind > 2.5) a = 1.0 - smoothstep(0.45, 1.0, d);
  else if (vKind > 1.5) a = smoothstep(0.62, 0.82, d) * (1.0 - smoothstep(0.88, 1.0, d));
  else if (vKind > 0.5) a = 1.0 - smoothstep(0.55, 0.95, d);
  else { a = max(0.0, 1.0 - d); a = a * a * (0.55 + 0.45 * a); }
  gl_FragColor = vec4(vTint.rgb, a * vTint.a);
}`;

// Rubans posés sur l'eau : sillages et lignes de cap.
export const RIBBON_VERT = /* glsl */ `
attribute vec4 tint;
attribute float dash;
varying vec3 vW;
varying vec4 vTint;
varying float vDash;
void main() {
  vW = position;
  vTint = tint;
  vDash = dash;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
export const RIBBON_FRAG = /* glsl */ `
precision highp float;
varying vec3 vW;
varying vec4 vTint;
varying float vDash;
${LIGHT}
void main() {
  if (vDash >= 0.0 && fract(vDash - uTime * 0.55) > 0.52) discard;
  float L = vDash >= 0.0 || vDash < -4.0 ? 1.0 : 0.30 + 0.9 * max(max(beamAt(vW.xz), uFlash), uDawn);
  gl_FragColor = vec4(vTint.rgb, vTint.a * min(L, 1.0));
}`;

// Brume qui dérive au ras de l'eau, percée par le faisceau.
export const MIST_VERT = /* glsl */ `
varying vec3 vW;
void main() {
  vW = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
export const MIST_FRAG = /* glsl */ `
precision highp float;
varying vec3 vW;
uniform float uDensity;
uniform vec3 uMist;
${LIGHT}
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9358.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 p = vW.xz * 0.045;
  float n = vn(p + uTime * vec2(0.05, 0.02)) * 0.6 + vn(p * 2.3 - uTime * vec2(0.03, 0.05)) * 0.3 + vn(p * 5.1 + uTime * 0.04) * 0.1;
  float a = smoothstep(0.38, 0.78, n) * uDensity * (1.0 - uDawn);
  float L = max(beamAt(vW.xz), uFlash);
  a *= 1.0 - 0.72 * L;
  gl_FragColor = vec4(mix(uMist, uBeamCol, 0.5 * L), a);
}`;

// Pluie, neige ou cendres sur tout l'écran.
export const RAIN_VERT = /* glsl */ `
varying vec2 vU;
void main() {
  vU = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
export const RAIN_FRAG = /* glsl */ `
precision highp float;
varying vec2 vU;
uniform float uTime, uRain, uSnow, uAsh, uAspect, uFlash;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float layer(vec2 p, float scale, float speed) {
  p.x += p.y * 0.16;
  float col = floor(p.x * scale);
  float r = h1(col + scale);
  float y = fract(p.y * (0.9 + 0.5 * r) + uTime * speed * (0.8 + 0.4 * r) + r * 7.0);
  float w = abs(fract(p.x * scale) - 0.5);
  return step(0.45, h1(col * 1.7 + 3.0)) * smoothstep(0.16, 0.02, w) * smoothstep(0.80, 0.98, y) * (1.0 - step(0.985, y));
}
// Flocons : un par case, qui tombe en se balançant.
float flakes(vec2 p, float scale, float speed, float size) {
  p.x += p.y * 0.25 + uTime * speed * 0.35;
  p.y += uTime * speed;
  vec2 cell = floor(p * scale);
  float r = h1(cell.x * 1.31 + cell.y * 17.7);
  vec2 q = fract(p * scale) - 0.5;
  q.x += 0.28 * sin(uTime * 1.3 + r * 40.0);
  q.y += 0.3 * (r - 0.5);
  return step(0.35, r) * smoothstep(size, size * 0.35, length(q));
}
void main() {
  vec2 p = vec2(vU.x * uAspect, vU.y);
  vec4 c = vec4(0.78, 0.88, 0.98, 0.0);
  if (uRain > 0.02) c.a = (layer(p, 30.0, 2.1) * 0.5 + layer(p + 3.1, 52.0, 2.7) * 0.32) * uRain * (0.55 + 0.6 * uFlash);
  if (uSnow > 0.02) {
    float f = flakes(p, 6.5, 0.5, 0.09) * 0.8 + flakes(p + 1.7, 10.0, 0.4, 0.11) * 0.75 + flakes(p + 4.1, 16.0, 0.28, 0.14) * 0.55;
    c = vec4(0.94, 0.98, 1.0, min(1.0, f) * 0.7 * uSnow);
  }
  if (uAsh > 0.02) {
    float g = flakes(p, 7.0, 0.22, 0.12) + flakes(p + 2.3, 12.0, 0.16, 0.14) * 0.7;
    float e = flakes(p + 5.7, 6.0, 0.3, 0.07);
    c = vec4(mix(vec3(0.66, 0.60, 0.58), vec3(1.0, 0.55, 0.2), step(0.05, e)), max(min(1.0, g) * 0.42, e * (0.6 + 0.4 * sin(uTime * 9.0 + p.x * 40.0))) * uAsh);
  }
  gl_FragColor = c;
}`;

export const SKY_VERT = /* glsl */ `
varying vec3 vD;
uniform float uFlip;
void main() {
  vD = position;
  vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position.x, position.y * uFlip, position.z, 1.0);
  gl_Position = p.xyww;
}`;
export const SKY_FRAG = /* glsl */ `
precision highp float;
varying vec3 vD;
uniform vec3 uTop, uHorizon, uMoonDir, uMoonDisc, uSunCol;
uniform float uTime, uDawn, uNoon, uAurora, uCosmos, uFlip, uPhase;
uniform vec4 uSun;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float cloud(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 d = normalize(vD);
  // Au bout du monde, le ciel continue sous l'horizon.
  float h = mix(clamp(d.y, 0.0, 1.0), abs(d.y), step(0.5, uCosmos));
  vec3 col = mix(uHorizon, uTop, pow(h, 0.55));
  // Étoiles
  vec2 sp = vec2(atan(d.z, d.x) * 34.0, d.y * 46.0);
  vec2 cell = floor(sp);
  float s = hash(vec3(cell, 1.0));
  vec2 off = 0.25 + 0.5 * vec2(hash(vec3(cell, 2.0)), hash(vec3(cell, 3.0)));
  float slim = sqrt(max(0.05, 1.0 - d.y * d.y)); // ronde aussi tout en haut du ciel
  vec2 sd = (fract(sp) - off) * vec2(slim * 1.35, 1.0 / slim);
  float star = step(0.80 - 0.22 * uCosmos, s) * (1.0 - smoothstep(0.02, 0.05 + 0.09 * fract(s * 31.0), length(sd))) * (0.55 + 0.45 * sin(uTime * 1.6 + s * 900.0));
  col += vec3(0.9, 0.95, 1.0) * star * smoothstep(0.05, mix(0.35, 0.1, uCosmos), h) * (1.0 - uDawn);
  // Voie lactée
  if (uCosmos > 0.01) {
    float b = dot(d, normalize(vec3(0.73, -0.39, -0.52))) + 0.10 * (cloud(d * 5.0) - 0.5);
    float n = cloud(d * 7.0) * 0.55 + cloud(d * 17.0) * 0.3 + cloud(d * 41.0) * 0.15;
    float way = exp(-b * b * 26.0);
    float dust = smoothstep(0.42, 0.68, cloud(d * 9.0 + 4.0) * 0.6 + n * 0.4) * exp(-b * b * 90.0);
    vec3 tint = mix(vec3(0.42, 0.30, 0.85), vec3(1.0, 0.78, 0.66), clamp(way * 1.5 - 0.5 + n * 0.3, 0.0, 1.0));
    col += tint * way * smoothstep(0.22, 0.85, n) * (1.0 - 0.75 * dust) * 0.62 * uCosmos * (1.0 - uDawn);
  }
  // Lune
  vec3 m = normalize(uMoonDisc);
  float md = length(d - m);
  float seam = mix(smoothstep(0.0, 0.14, h), 1.0, uCosmos); // au ras de l'eau, le ciel prend la couleur de la brume : pas de couture
  float full = 0.5 - 0.5 * cos(uPhase * 6.2831853); // la part du disque que le soleil éclaire
  col += uHorizon * 0.9 * exp(-md * 5.0) * (1.0 - uDawn) * seam * (0.55 + 0.45 * full);
  float big = length(uMoonDisc); // la longueur de sa direction donne sa taille
  float disc = 1.0 - smoothstep(0.058, 0.061, md / big);
  vec3 crater = vec3(1.0);
  if (disc > 0.0) {
    // Ses mers grises. Dans le verre, on la voit de près : son bord est plus sombre, et rien n'éblouit.
    float seas = smoothstep(0.38, 0.66, cloud(d * 26.0 / big + 3.0) * 0.7 + cloud(d * 61.0 / big) * 0.3);
    crater *= uFlip < 0.0 ? vec3(0.80, 0.81, 0.96) * (1.0 - 0.34 * seas) * (1.0 - 0.45 * pow(md / (0.06 * big), 4.0)) : vec3(1.0, 1.0, 1.02) * (1.02 - 0.24 * seas);
  }
  // Le soleil l'éclaire de côté, selon son âge ; le reste ne reçoit que la lumière de la terre.
  vec3 side = normalize(vec3(-m.z, 0.0, m.x));
  vec2 at = vec2(dot(d - m, side), dot(d - m, cross(side, m))) / (0.06 * big);
  at = vec2(at.x * 0.94 - at.y * 0.34, at.x * 0.34 + at.y * 0.94);
  vec3 ball = vec3(at, sqrt(max(0.0, 1.0 - dot(at, at))));
  float day = mix(smoothstep(-0.03, 0.16, dot(ball, vec3(sin(uPhase * 6.2831853), 0.0, -cos(uPhase * 6.2831853)))), 1.0, max(uCosmos, step(0.97, full)));
  vec3 moon = mix(mix(col, uTop, 0.5) + vec3(0.030, 0.040, 0.045) * crater, vec3(0.98, 0.95, 0.84) * crater, day);
  col = mix(col, moon * (1.0 - 0.96 * uCosmos), disc * (1.0 - uDawn));
  // Là-bas, la lune est noire et couronnée.
  float ray = 0.75 + 0.25 * sin(atan(d.y - m.y, d.x - m.x) * 11.0 + sin(uTime * 0.2) * 2.0);
  col += vec3(1.0, 0.90, 0.80) * uCosmos * (1.0 - disc) * (exp(-(md / big - 0.06) * 85.0) * 0.8 + exp(-(md / big - 0.06) * 16.0) * 0.2 * ray) * (1.0 - uDawn);
  // Aurore : des voiles verts et mauves qui ondulent.
  if (uAurora > 0.01) {
    float x = atan(d.x, -d.z);
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float line = 0.17 + k * 0.10 + 0.055 * sin(x * (2.6 + k) + uTime * 0.11 + k * 2.0) + 0.02 * sin(x * 9.0 - uTime * 0.23 + k);
      float up = d.y - line;
      float veil = smoothstep(0.0, 0.012, up) * exp(-max(up, 0.0) * (9.0 - k * 1.5));
      float ray = 0.55 + 0.45 * sin(x * 60.0 + sin(x * 13.0 + uTime * 0.4) * 3.0 + k * 5.0);
      col += mix(vec3(0.22, 0.95, 0.62), vec3(0.55, 0.35, 0.95), clamp(up * 4.5 + k * 0.16, 0.0, 1.0)) * veil * ray * (0.75 - k * 0.18) * uAurora * (1.0 - uDawn);
    }
  }
  // Nuages en bandes
  float band = sin(d.x * 9.0 + sin(d.y * 26.0) * 1.6 + uTime * 0.03) * sin(d.y * 42.0 + d.x * 5.0);
  col = mix(col, uHorizon * 1.12, smoothstep(0.35, 0.8, band) * 0.35 * seam * (1.0 - smoothstep(0.10, 0.42, h)));
  if (uDawn > 0.0) {
    vec3 air = mix(vec3(1.0, 0.62, 0.42), vec3(0.55, 0.72, 0.80), pow(h, 0.5));
    if (uNoon > 0.0) {
      // Le plein jour : du bleu, et des nuages blancs qui passent.
      vec2 q = d.xz / (abs(d.y) + 0.14) + uTime * vec2(0.012, 0.005);
      float puff = cloud(vec3(q * 0.9, uTime * 0.006)) * 0.62 + cloud(vec3(q * 2.3, 4.0)) * 0.26 + cloud(vec3(q * 5.6, 9.0)) * 0.12;
      vec3 blue = mix(vec3(0.80, 0.88, 0.89), vec3(0.20, 0.49, 0.70), pow(h, 0.5));
      blue = mix(blue, mix(vec3(0.80, 0.86, 0.90), vec3(1.0, 0.98, 0.94), smoothstep(0.50, 0.72, puff)), smoothstep(0.47, 0.60, puff) * smoothstep(0.03, 0.24, h) * 0.9);
      air = mix(air, blue, uNoon) + vec3(0.13, 0.09, 0.02) * 4.0 * uNoon * (1.0 - uNoon); // entre les deux, un ciel de pêche plutôt que gris
    }
    // Le soleil, quand on sait où il est.
    float sd = length(d - uSun.xyz);
    air += uSunCol * uSun.w * (0.42 * exp(-sd * 7.0) + 0.16 * exp(-sd * 2.2)) * mix(1.0, 0.55, uNoon);
    air = mix(air, mix(vec3(1.0, 0.96, 0.80), vec3(1.0, 0.98, 0.90), uNoon), uSun.w * (1.0 - smoothstep(0.058, 0.061, sd)));
    col = mix(col, air, uDawn);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
