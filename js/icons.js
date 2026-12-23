// Pictogrammes dessinés pour le jeu, en 48 × 48.
const wrap = (body, box = 48) => `<svg viewBox="0 0 ${box} ${box}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const R = '#d6433a';
const T = '#2f7f86';
const Y = '#f2b544';
const K = '#0c2029';
const W = '#ffffff';
const line = (d, c = K, w = 2.6) => `<path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;

export const ICONS = {
  lens: wrap(`<circle cx="24" cy="24" r="18" fill="${Y}"/><circle cx="24" cy="24" r="12" fill="#ffe3a6"/><circle cx="24" cy="24" r="6" fill="${W}"/>${line('M24 6v6M24 36v6M6 24h6M36 24h6')}<circle cx="24" cy="24" r="18" stroke="${K}" stroke-width="2.6"/>`),
  flame: wrap(`${fill('M24 4c3 9 13 13 13 25a13 13 0 0 1-26 0c0-6 4-9 5-14 3 2 4 4 4 7 4-4 5-10 4-18z', R)}${fill('M24 22c2 5 6 6 6 12a6 6 0 0 1-12 0c0-4 4-6 6-12z', Y)}${line('M24 4c3 9 13 13 13 25a13 13 0 0 1-26 0c0-6 4-9 5-14 3 2 4 4 4 7 4-4 5-10 4-18z')}`),
  gear: wrap(`<circle cx="24" cy="24" r="12" fill="${T}"/><circle cx="24" cy="24" r="5" fill="${W}"/>${line('M24 12V6M24 42v-6M12 24H6M42 24h-6M15.500 15.500l-4-4M36.500 36.500l-4-4M32.500 15.500l4-4M11.500 36.500l4-4', K, 4)}<circle cx="24" cy="24" r="12" stroke="${K}" stroke-width="2.600"/><circle cx="24" cy="24" r="5" stroke="${K}" stroke-width="2.600"/>`),
  map: wrap(`${fill('M6 11l12-4 12 4 12-4v30l-12 4-12-4-12 4z', '#f6dfae')}${fill('M18 7l12 4v30l-12-4z', '#eccb8a')}${line('M6 11l12-4 12 4 12-4v30l-12 4-12-4-12 4zM18 7v30M30 11v30')}${line('M11 30c4-6 9 2 13-5s8-3 12-8', R, 2.6).replace('stroke-width', 'stroke-dasharray="3 5" stroke-width')}`),
  horn: wrap(`${fill('M8 20h9l19-11v30L17 28H8z', Y)}${line('M8 20h9l19-11v30L17 28H8zM13 28l3 12h6l-3-11')}${line('M41 18c2 4 2 8 0 12', T, 3)}`),
  wheel: wrap(`<circle cx="24" cy="24" r="13" stroke="#a8672f" stroke-width="6"/>${line('M24 4v40M4 24h40M10 10l28 28M38 10L10 38', '#7d481c', 3)}<circle cx="24" cy="24" r="5" fill="${Y}" stroke="${K}" stroke-width="2.4"/>`),
  flash: wrap(`${fill('M27 4L10 27h11l-3 17 19-25H25z', Y)}${line('M27 4L10 27h11l-3 17 19-25H25z')}`),
  shield: wrap(`${fill('M24 5l16 6v12c0 10-7 16-16 20C15 39 8 33 8 23V11z', T)}${fill('M24 5v38C15 39 8 33 8 23V11z', '#4ba0a6')}${line('M24 5l16 6v12c0 10-7 16-16 20C15 39 8 33 8 23V11zM17 24l5 5 9-10', K)}`),
  ring: wrap(`<circle cx="24" cy="24" r="14" stroke="${W}" stroke-width="10"/><path d="M34 14a14 14 0 0 1 0 20M14 34a14 14 0 0 1 0-20" stroke="${R}" stroke-width="10" stroke-linecap="butt"/><circle cx="24" cy="24" r="19" stroke="${K}" stroke-width="2.400"/><circle cx="24" cy="24" r="9" stroke="${K}" stroke-width="2.400"/>`),
  eye: wrap(`${fill('M4 24c6-10 13-14 20-14s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z', W)}<circle cx="24" cy="24" r="8" fill="${T}"/><circle cx="24" cy="24" r="3.500" fill="${K}"/>${line('M4 24c6-10 13-14 20-14s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z')}`),
  mirror: wrap(`${fill('M24 24L4 10v28zM24 24l20-14v28z', '#ffd98a')}<circle cx="24" cy="24" r="8" fill="${R}" stroke="${K}" stroke-width="2.600"/>${line('M20 20L4 10M20 28L4 38M28 20l16-10M28 28l16 10')}`),
  buoy: wrap(`${fill('M15 34l4-20h10l4 20z', R)}${fill('M17 24h14l1.500 6h-17z', W)}${line('M15 34l4-20h10l4 20zM17.500 23.500h13M16 30h16')}<circle cx="24" cy="9" r="4" fill="${Y}" stroke="${K}" stroke-width="2.400"/>${line('M5 38c4-4 7-4 11 0s8 4 12 0 8-4 15 0', T, 3)}`),
  sail: wrap(`${fill('M22 6v26H6z', W)}${fill('M26 12v20h15z', R)}${line('M22 6v26H6zM26 12v20h15zM6 37h36l-5 6H12z')}${fill('M6 37h36l-5 6H12z', '#a8672f')}`),
  coin: wrap(`<circle cx="24" cy="24" r="17" fill="${Y}" stroke="${K}" stroke-width="2.600"/><circle cx="24" cy="24" r="11.500" stroke="#b67a17" stroke-width="2"/>${line('M24 16v15M18 25c0 8 12 8 12 0M20 19h8')}`),
  lantern: wrap(`${fill('M15 17h18l2 21H13z', '#ffe3a6')}${fill('M24 20c2 4 5 6 5 10a5 5 0 0 1-10 0c0-4 3-6 5-10z', R)}${line('M15 17h18l2 21H13zM11 42h26M17 17c0-10 14-10 14 0M24 4v4')}`),
  ombre: wrap(`${fill('M42 24C34 10 14 8 4 24c10 16 30 14 38 0z', '#3a2b5c')}${fill('M20 12L12 3l-1 14zM20 36l-8 9-1-14z', '#2a1f45')}<circle cx="34" cy="20" r="2.800" fill="#ff5d6c"/><circle cx="34" cy="28" r="2.800" fill="#ff5d6c"/>`),
  feu: wrap(`${fill('M24 3c3 10 12 14 12 25a12 12 0 0 1-24 0C12 17 21 13 24 3z', '#5b78f0')}${fill('M24 17c2 6 6 7 6 13a6 6 0 0 1-12 0c0-6 4-7 6-13z', '#e4eaff')}`),
  kraken: wrap(`${line('M24 44c0-14-14-8-14-20 0-6 7-7 8-2M24 44c0-14 14-8 14-20 0-6-7-7-8-2M24 44V14c0-8 9-9 9-3', '#c0577d', 5)}`),
  phalene: wrap(`${fill('M23 22C16 6 4 8 5 18s10 10 18 6zM25 22C32 6 44 8 43 18s-10 10-18 6z', '#e7d3a0')}${fill('M23 25c-8 1-13 7-10 13s9 0 10-9zM25 25c8 1 13 7 10 13s-9 0-10-9z', '#c9ab74')}<circle cx="13" cy="17" r="3" fill="#8a5a4a"/><circle cx="35" cy="17" r="3" fill="#8a5a4a"/>${line('M24 16v20M24 16l-4-7M24 16l4-7', '#f7ecd0')}`),
  fantome: wrap(`${fill('M23 4v26H7z', '#a9f0d6')}${fill('M27 11v19h13z', '#7fd8ba')}${fill('M5 34h38l-6 9H12z', '#4f9c8c')}<circle cx="24" cy="24" r="22" stroke="#7dffc8" stroke-width="1.500" stroke-dasharray="3 5"/>`),
  salt: wrap(`${fill('M14 16h20l3 26H11z', W)}${fill('M12 30h24l1 12H11z', '#a9dff0')}${fill('M16 7h16l2 9H14z', T)}${line('M14 16h20l3 26H11zM16 7h16l2 9H14z')}${line('M20 11h.1M24 11h.1M28 11h.1M18 36l6-8 6 8', K, 2.6)}`),
  stove: wrap(`${fill('M10 20h28v18H10z', '#4a5a66')}${fill('M15 25h18v9H15z', Y)}${fill('M24 24c2 3 5 4 5 8H19c0-4 3-5 5-8z', R)}${line('M10 20h28v18H10zM15 25h18v9H15zM13 38v5M35 38v5M29 20V6h6')}`),
  anchor: wrap(`${line('M24 13v29M14 20h20M7 28c1 9 8 14 17 14s16-5 17-14M7 28l-3 6M7 28l6 3M41 28l3 6M41 28l-6 3', T, 4.4)}<circle cx="24" cy="9" r="4.500" fill="${Y}" stroke="${K}" stroke-width="2.600"/>`),
  fuse: wrap(`${fill('M24 5l12 14H12z', T)}${fill('M20 19h8v11h-8z', '#c9d6da')}${line('M24 5l12 14H12zM20 19h8v11h-8zM24 30v13M14 43h20')}${line('M38 6l-3 6h5l-3 6', Y, 3)}`),
  iceberg: wrap(`${fill('M24 5l9 11 7 13H8l6-9z', W)}${fill('M24 5l9 11 7 13H24z', '#bfe8f5')}${fill('M6 31h36l-9 11-7 2-10-3z', '#5fb4d6')}${line('M4 30c4-3 7-3 11 0s8 3 12 0 8-3 17 0', T, 3)}`),
  givre: wrap(`${line('M24 4v40M7 14l34 20M41 14L7 34', '#8fdcf6', 4.200)}${line('M18 8l6 5 6-5M18 40l6-5 6 5M8 21l8-2-2-8M40 27l-8 2 2 8M40 21l-8-2 2-8M8 27l8 2-2 8', '#d9f6ff', 3)}<circle cx="24" cy="24" r="4.500" fill="#1c3f78"/>`),
  narval: wrap(`${fill('M5 33c1-12 12-17 22-14 7 2 9 7 8 12-6 8-22 9-30 2z', '#8fa6bd')}${fill('M9 36c8 4 20 2 26-5-8 2-18 3-26 5z', '#e6eef4')}${fill('M5 33L1 24l9 4z', '#61788f')}${line('M33 21L46 6', '#ffe9b0', 3.400)}<circle cx="29" cy="25" r="2" fill="${K}"/>`),
  tourbillon: wrap(`${line('M24 24c0-3 5-3 5 1 0 6-11 6-11-1 0-10 18-10 18 1 0 14-25 14-25-2 0-7 5-12 12-13', '#8fd8d8', 4)}${line('M36 6c5 3 8 9 8 15M12 42c-5-3-8-9-8-15', W, 3)}`),
  lave: wrap(`${line('M10 8l6 9M21 4l3 10', Y, 3.400)}${fill('M20 17c9-5 20 2 19 12s-13 15-21 9-8-16 2-21z', '#4a2a2a')}${fill('M24 21c6-1 10 4 9 9s-8 8-13 4-4-12 4-13z', R)}<circle cx="26" cy="29" r="4" fill="${Y}"/>`),
  pirate: wrap(`${fill('M8 36h32l-6 8H14z', '#7a1f2b')}${fill('M11 8h26v24H11z', '#1f1822')}${fill('M24 11c6 0 9 4 9 8 0 3-2 5-4 6v4H19v-4c-2-1-4-3-4-6 0-4 3-8 9-8z', '#efe6d2')}<circle cx="20" cy="19" r="2.600" fill="#1f1822"/><circle cx="28" cy="19" r="2.600" fill="#1f1822"/>${line('M22 26v3M26 26v3', '#1f1822', 1.800)}`),
  meduse: wrap(`${fill('M7 24C7 12 14 5 24 5s17 7 17 19c-3 3-5-1-8 0s-5 2-9 0-6 1-9 0-5 3-8 0z', '#ff8fc7')}${fill('M14 18c1-5 4-8 9-9-3 3-5 6-5 10z', '#ffd3ee')}${line('M14 27c-3 5 3 8 0 15M21 27c-3 6 2 10 0 16M28 27c3 6-2 10 0 16M35 27c3 5-3 8 0 15', '#d86ae0', 3)}`),
  baleine: wrap(`${fill('M4 27C6 14 18 9 28 11c10 2 16 9 16 17-3 9-20 14-32 9-4-2-7-5-8-10z', '#eaf2f5')}${fill('M9 34c10 4 26 1 34-6-3 9-20 14-31 9z', '#a9bcc8')}${fill('M4 27L1 16l9 5z', '#b9c9d3')}<circle cx="34" cy="23" r="2.600" fill="${R}"/>${line('M27 9c0-4-4-5-6-4M27 9c0-4 4-5 6-4', '#8fd8f0', 2.800)}`),
  tortue: wrap(`${fill('M5 32c1-10 9-14 11-14l3-9h9l4 9c5 1 9 6 9 14z', '#4c6440')}${fill('M19 9h9l-1 4h-7z', R)}${line('M22 13l-3 12M27 13l4 12', '#ff7a2e', 2.600)}${fill('M39 27c4-2 8 1 7 5s-7 4-9 1z', '#86965a')}${fill('M10 32h7l-3 9H7zM29 32h7l3 9h-7z', '#6d7a4a')}<circle cx="42.500" cy="30" r="1.500" fill="${K}"/>`),
  leviathan: wrap(`${fill('M44 22c-6-14-24-18-34-8-8 9-5 24 7 28-4-8 0-12 6-12h15z', '#3c716a')}${fill('M23 30h17l-6 6H22z', '#b7c7a0')}<circle cx="30" cy="19" r="3.500" fill="#ffcf4a"/>${line('M18 11L10 3M24 9l-3-7', '#d9cfae', 3.4)}`),
  flare: wrap(`${line('M24 44V26', '#a8672f', 5)}${fill('M24 4l4 9 10-1-7 8 6 9-10-2-3 7-3-7-10 2 6-9-7-8 10 1z', R)}${fill('M24 12l2 5 6 0-4 4 2 5-6-2-6 2 2-5-4-4 6 0z', Y)}${line('M8 6l3 3M40 6l-3 3M6 30l4-1M42 30l-4-1', Y, 3)}`),
  harpoon: wrap(`${line('M6 42L34 14', '#a8672f', 4.4)}${fill('M44 4L41 20 28 7z', '#dfe7ea')}${line('M44 4L41 20 28 7zM33 24l7 1M24 15l-1-7', K, 2.6)}${line('M10 38c6 4 2 8-4 6', Y, 2.6)}`),
  hourglass: wrap(`${fill('M13 7h22c0 9-7 12-9 17 2 5 9 8 9 17H13c0-9 7-12 9-17-2-5-9-8-9-17z', '#d6e6f7')}${fill('M17 12h14c-1 4-5 6-7 9-2-3-6-5-7-9zM14 41c1-7 6-8 10-12 4 4 9 5 10 12z', Y)}${line('M13 7h22c0 9-7 12-9 17 2 5 9 8 9 17H13c0-9 7-12 9-17-2-5-9-8-9-17zM9 6h30M9 42h30')}`),
  pie: wrap(`${fill('M4 30c8 2 13-1 17-8 4-8 13-12 19-7l5 3-6 2c0 9-8 16-17 15-5 0-10-2-18-5z', '#23233c')}${fill('M20 33c7 2 15-1 18-9 1 9-7 14-18 9z', W)}${fill('M4 30l-1 5c7 2 12 2 17 0z', '#4a78dc')}${fill('M20 24c3-7 9-9 14-7-3 6-8 9-14 7z', '#4a78dc')}<circle cx="38" cy="17" r="1.800" fill="${W}"/>${fill('M36 34h7l1 9h-9z', Y)}${line('M39.500 24v10', '#b7a6e8', 2)}`),
  oubli: wrap(`${fill('M10 34c-7-1-8-11 0-13 0-10 13-14 18-7 8-3 14 4 11 10 6 3 4 11-3 11z', '#1a1238')}${line('M10 34c-7-1-8-11 0-13 0-10 13-14 18-7 8-3 14 4 11 10 6 3 4 11-3 11', '#8a5cff')}${line('M19 24c0-4 7-4 7 0s-4 3-4 6', '#c7b0ff', 3)}<circle cx="22" cy="38" r="2.200" fill="#c7b0ff"/>`),
  tour: wrap(`${fill('M16 44l3-28h10l3 28z', '#2b2242')}${fill('M19 44l2-28h3v28z', '#4a3a78')}${fill('M15 16l-3-9 6 4 1-8 5 6 5-6 1 8 6-4-3 9z', '#181128')}<circle cx="24" cy="18" r="4.500" fill="#b98aff"/>${fill('M29 16l16-7v18z', '#0a0618b0')}${line('M29 16l16-7M29 20l16 7', '#8a5cff', 2)}`),
  porte: wrap(`<circle cx="24" cy="24" r="17" stroke="#c4c0e4" stroke-width="6" stroke-dasharray="7.300 6"/><circle cx="24" cy="24" r="11" fill="#171238"/>${line('M24 24c0-3 4-3 4 1 0 5-9 5-9-1 0-8 14-8 14 1', '#7fc8ff', 2.800)}<circle cx="18" cy="19" r="1.500" fill="${W}"/><circle cx="29" cy="32" r="1.500" fill="${W}"/>`),
  etoile: wrap(`${line('M5 6l12 11M4 17l8 6M17 4l6 9', '#7fc8ff', 3)}${fill('M29 13l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z', Y)}${fill('M29 19l2 6 6 1-5 4 2 6-5-4z', '#fff0b8')}${line('M29 13l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z')}`),
  net: wrap(`${line('M34 14L45 3', '#a8672f', 4.400)}${fill('M20 12c10-4 18 4 14 14L16 42C8 42 5 38 6 31z', '#d6e6f7')}${line('M12 21l14 13M17 16l14 13M24 13L8 36M31 17L14 41M35 22L22 37', T, 2)}${line('M20 12c10-4 18 4 14 14L16 42C8 42 5 38 6 31z')}${fill('M20 22l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z', Y)}`),
  compass: wrap(`<circle cx="24" cy="25" r="18" fill="${Y}"/><circle cx="24" cy="25" r="13.500" fill="#fff3d9"/>${fill('M24 14l4 11h-8z', R)}${fill('M24 36l4-11h-8z', T)}<circle cx="24" cy="25" r="18" stroke="${K}" stroke-width="2.600"/><circle cx="24" cy="25" r="2" fill="${K}"/>${line('M20 4h8', K, 3)}`),
  cadeau: wrap(`${fill('M8 20h32v22H8z', R)}${fill('M5 13h38v9H5z', '#ea6256')}${fill('M20 13h8v29h-8z', Y)}${line('M8 22v20h32V22M5 13h38v9H5z')}${line('M24 13c-3-8-13-9-12-3 0 3 6 3 12 3zM24 13c3-8 13-9 12-3 0 3-6 3-12 3z')}`),
  maison: wrap(`${fill('M9 22h30v20H9z', '#fff3d9')}${fill('M4 24L24 7l20 17z', R)}${fill('M20 30h9v12h-9z', T)}${line('M9 22v20h30V22M4 24L24 7l20 17zM20 42V30h9v12')}${line('M33 15V8h5v11')}`),
  lettre: wrap(`${fill('M5 12h38v26H5z', '#fff3d9')}${fill('M5 12l19 16 19-16z', '#eccb8a')}${line('M5 12h38v26H5zM5 12l19 16 19-16')}<circle cx="24" cy="29" r="5" fill="${R}" stroke="${K}" stroke-width="2.400"/>`),
  navire: wrap(`${fill('M5 27h38l-7 13H13z', '#ff8a70')}${fill('M16 17h13v10H16z', '#fff3d9')}${line('M23 17V7', '#fff3d9')}<circle cx="23" cy="7" r="3.400" fill="#ffd58a"/>`),
  vent: wrap(`${line('M5 17h23a6 6 0 1 0-6-6', '#9fe0d8', 4)}${line('M5 25h33a6 6 0 1 1-6 6', '#fff3d9', 4)}${line('M5 33h16a5 5 0 1 1-5 5', '#9fe0d8', 4)}`),
  jeton: wrap(`<circle cx="24" cy="24" r="18" fill="${Y}"/><circle cx="24" cy="24" r="12.5" fill="#fff3d9"/>${fill('M24 14l2.9 6.5 7 .7-5.300 4.700 1.500 6.900-6.100-3.600-6.100 3.600 1.500-6.900-5.300-4.700 7-.7z', '#ff8a70')}${line('M24 6a18 18 0 1 0 .01 0z')}`),
  medaille: wrap(`${fill('M13 4h22l-7 17h-8z', T)}${fill('M21 4h6v17h-6z', '#fff3d9')}<circle cx="24" cy="31" r="12" fill="${Y}" stroke="${K}" stroke-width="2.600"/>${fill('M24 23l2.400 5 5.600.6-4.200 3.800 1.200 5.600-5-2.800-5 2.800 1.200-5.600L16 28.600l5.600-.6z', '#fff3d9')}`),
  // Merveilles
  brasier: wrap(`${line('M8 42l14-22M40 42L26 20M15 42l9-18 9 18', '#a8672f', 4.200)}${fill('M24 3c2 8 11 11 11 21a11 11 0 0 1-22 0c0-5 3-7 4-11 3 1 4 3 4 5 2-4 4-9 3-15z', R)}${fill('M24 17c2 4 5 5 5 10a5 5 0 0 1-10 0c0-4 4-5 5-10z', Y)}${line('M5 13l4 3M43 13l-4 3M7 25H3M41 25h4', Y, 3)}`),
  rose: wrap(`${fill('M24 2l5 17 17 5-17 5-5 17-5-17-17-5 17-5z', Y)}${fill('M24 2v22l-5-5zM46 24H24l5-5zM24 46V24l5 5zM2 24h22l-5 5z', R)}${line('M24 2l5 17 17 5-17 5-5 17-5-17-17-5 17-5z', K, 2.200)}<circle cx="24" cy="24" r="4" fill="${W}" stroke="${K}" stroke-width="2.200"/>`),
  remorqueur: wrap(`${fill('M4 28h40l-5 12H10z', T)}${fill('M20 14h13v14H20z', '#fff3d9')}${fill('M10 12h7v16h-7z', R)}${fill('M10 12h7v5h-7z', W)}${line('M4 28h40l-5 12H10zM20 28V14h13v14M10 28V12h7v16M24 20h5')}${line('M9 8c-2-2 0-4 2-5', '#9db4bb', 3)}${line('M3 44c5-3 8-3 12 0s8 3 12 0 8-3 13 0', T, 2.600)}`),
  berger: wrap(`${fill('M24 3l5 13 13 1-10 9 3 13-11-7-11 7 3-13L6 17l13-1z', Y)}${fill('M24 11l3 8 8 1-6 5 2 8-7-4z', '#ffe9b8')}${line('M24 3l5 13 13 1-10 9 3 13-11-7-11 7 3-13L6 17l13-1z')}${line('M24 40v5M13 41l-3 4M35 41l3 4', Y, 3)}`),
  chapelet: wrap(`${fill('M20 42l2-18h6l2 18z', W)}${fill('M21 33h8l.6 5h-9.200z', R)}${fill('M21 17h8v7h-8z', Y)}${fill('M20 17l5-6 5 6z', R)}${line('M20 42l2-18h6l2 18zM21 17h8v7h-8zM20 17l5-6 5 6z')}${line('M17 19L4 14M17 23L5 27M33 19l12-5M33 23l11 4', Y, 3.200)}<circle cx="7" cy="39" r="4" fill="${Y}" stroke="${K}" stroke-width="2.200"/><circle cx="42" cy="39" r="4" fill="${Y}" stroke="${K}" stroke-width="2.200"/>`),
  echo: wrap(`${fill('M4 20h7l13-9v26l-13-9H4z', Y)}${line('M4 20h7l13-9v26l-13-9H4z')}${line('M29 17c3 4 3 10 0 14', T, 3.600)}${line('M35 12c6 7 6 17 0 24', T, 3.600)}${line('M41 7c8 10 8 24 0 34', '#8fd8d8', 3.600)}`),
  caisse: wrap(`${fill('M5 18h38v24H5z', '#a8672f')}${fill('M5 18c0-12 38-12 38 0z', '#c98243')}${fill('M20 16h8v11h-8z', Y)}${line('M5 18h38v24H5zM5 18c0-12 38-12 38 0M5 27h15M28 27h15M20 16h8v11h-8zM24 20v3')}<circle cx="13" cy="7" r="4" fill="${Y}" stroke="${K}" stroke-width="2"/><circle cx="35" cy="6" r="4" fill="${Y}" stroke="${K}" stroke-width="2"/>`),
  courant: wrap(`${fill('M24 6l8 9 5 9H11l5-9z', W)}${fill('M24 6l8 9 5 9H24z', '#bfe8f5')}${line('M24 6l8 9 5 9H11l5-9zM24 24l-3-8 4-4')}${line('M4 32c4-4 7-4 11 0s8 4 12 0 8-4 16 0', R, 4)}${line('M4 41c4-4 7-4 11 0s8 4 12 0 8-4 16 0', Y, 4)}`),
  cage: wrap(`${fill('M11 14h26v28H11z', '#2b2f5e')}${fill('M27 17L17 30h6l-2 9 10-13h-6z', Y)}${line('M11 42V18c0-14 26-14 26 0v24M8 42h32M18 42V9M30 42V9', '#c9d6da', 2.800)}<circle cx="24" cy="4.500" r="2.500" stroke="#c9d6da" stroke-width="2.400"/>`),
  constellation: wrap(`${line('M7 34l10-14 12 6 7-16M29 26l10 13', '#7fc8ff', 2.600)}${[[7, 34, 3.4], [17, 20, 4], [29, 26, 5], [36, 10, 4], [39, 39, 3.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${Y}" stroke="${K}" stroke-width="2"/>`).join('')}`),
  mystere: wrap(`<circle cx="24" cy="24" r="17" stroke="#fff3d9" stroke-width="2.600" stroke-dasharray="5 5"/>${line('M18 19c0-8 12-8 12 0 0 5-6 5-6 10M24 35v.200', '#fff3d9', 3.600)}`),
};

export const lanternSvg = '<svg viewBox="0 0 20 28" aria-hidden="true"><path d="M6 9c0-7 8-7 8 0" fill="none" stroke="#fff3d9" stroke-width="1.800"/><path d="M4 9h12l1.500 14h-15z" fill="#ffd58a"/><path d="M10 11c1.500 3 3.400 4.200 3.400 7a3.400 3.400 0 0 1-6.800 0c0-2.800 1.900-4 3.400-7z" fill="#f0573f"/><path d="M2 23.500h16v2.500H2zM5 7.500h10v2H5z" fill="#fff3d9"/></svg>';
export const pauseSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" fill="currentColor"/></svg>';
// Le bouton du pouvoir, en une seule couleur.
const mono = (d, extra = '') => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}" fill="currentColor"/>${extra}</svg>`;
const thick = (d, w = 4) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const POWERS = {
  flash: mono('M27 4L10 27h11l-3 17 19-25H25z'),
  horn: mono('M6 19h9l18-12v34L15 29H6z', thick('M39 17c3 4 3 10 0 14M12 30l3 11')),
  flare: mono('M24 3l4 10 11-1-7 8 6 10-10-3-4 8-4-8-10 3 6-10-7-8 11 1z', thick('M24 36v8', 5)),
  harpoon: mono('M45 3L41 21 27 7z', thick('M5 43L33 15M32 25l7 2M23 16l-2-7', 4.4)),
  hourglass: mono('M12 5h24v5c0 7-6 9-8 14 2 5 8 7 8 14v5H12v-5c0-7 6-9 8-14-2-5-8-7-8-14z'),
  fantome: mono('M23 4v24H7zM27 11v17h13zM5 32h38l-6 10H12z'),
};
export const arrowSvg = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="11" fill="#ffd58a"/><path d="M29 17l-8-7v14z" fill="#ffd58a"/><path d="M10 18h14l-2.500 5h-9zM14.500 11h5v6h-5z" fill="#0c2029"/></svg>';
export const chevronSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
