// Le répertoire de la Veillée : douze airs du domaine public, écrits mesure par mesure.
// Une note : son nom, son octave et sa durée en temps (« C5 » un temps, « C5*2 » deux, « C5/2 » un demi, « - » un silence).
// `form` : l'ordre des parties, avec au besoin un nombre de demi-tons (« A+5 »). `bpm` : l'allure, ou [au début, à la fin].

const LIST = [
  {
    id: 'clair', sea: 'cap', name: 'Au clair de la lune', by: 'Air traditionnel', bpm: 92, beats: 4, style: 'berceuse', lead: 'glass', form: 'A A B A B A',
    words: 'Ta chandelle n’est pas morte, et il te reste du feu.',
    parts: {
      A: ['C5 C5 C5 D5 | E5*2 D5*2 | C5 E5 D5 D5 | C5*4', 'C | C,G | C,G | C'],
      B: ['D5 D5 D5 D5 | A4*2 A4*2 | D5 C5 B4 A4 | G4*4', 'G | Dm | G,Am | G'],
    },
  },
  {
    id: 'joie', sea: 'cap', name: 'Ode à la joie', by: 'Ludwig van Beethoven, 1824', bpm: 108, beats: 4, style: 'choral', lead: 'horn', form: 'A A+0 B B', up: -3,
    words: 'Tout le port la connaît. Personne ne la chante juste.',
    parts: {
      A: ['E5 E5 F5 G5 | G5 F5 E5 D5 | C5 C5 D5 E5 | E5*1.5 D5/2 D5*2 | E5 E5 F5 G5 | G5 F5 E5 D5 | C5 C5 D5 E5 | D5*1.5 C5/2 C5*2', 'C | G | C | G | C | G | C | G,C'],
      B: ['D5 D5 E5 C5 | D5 E5/2 F5/2 E5 C5 | D5 E5/2 F5/2 E5 D5 | C5 D5 G4*2 | E5 E5 F5 G5 | G5 F5 E5 D5 | C5 C5 D5 E5 | D5*1.5 C5/2 C5*2', 'G,C | G,C | G,E | Am,G | C | G | C | G,C'],
    },
  },
  {
    id: 'nuit', sea: 'glace', name: 'Douce nuit', by: 'Franz Gruber, 1818', bpm: 98, beats: 3, style: 'berceuse', lead: 'glass', form: 'A', up: 5,
    words: 'La banquise ne fait plus un bruit. Même le vent écoute.',
    parts: {
      A: ['G4*1.5 A4/2 G4 | E4*3 | G4*1.5 A4/2 G4 | E4*3 | D5*2 D5 | B4*3 | C5*2 C5 | G4*3 | A4*2 A4 | C5*1.5 B4/2 A4 | G4*1.5 A4/2 G4 | E4*3 | A4*2 A4 | C5*1.5 B4/2 A4 | G4*1.5 A4/2 G4 | E4*3 | D5*2 D5 | F5*1.5 D5/2 B4 | C5*3 | E5*3 | C5 G4 E4 | G4*1.5 F4/2 D4 | C4*3 | - - -',
        'C | C | C | C | G | G | C | C | F | F | C | C | F | F | C | C | G | G | C | C | C | G | C | C'],
    },
  },
  {
    id: 'vent', sea: 'glace', name: 'Vive le vent', by: 'James Pierpont, 1857', bpm: 164, beats: 4, style: 'marche', lead: 'bell', form: 'B A B',
    words: 'Deux phoques, un traîneau, et beaucoup de grelots.',
    parts: {
      A: ['G4 E5 D5 C5 | G4*3 G4 | G4 E5 D5 C5 | A4*4 | A4 F5 E5 D5 | B4*4 | G5 G5 F5 D5 | E5*4 | G4 E5 D5 C5 | G4*4 | G4 E5 D5 C5 | A4*3 A4 | A4 F5 E5 D5 | G5 G5 G5 G5 | A5 G5 F5 D5 | C5*2 G5*2', 'C | C | C | F | F | G | G | C | C | C | C | F | F | G | G | C,G'],
      B: ['E5 E5 E5*2 | E5 E5 E5*2 | E5 G5 C5*1.5 D5/2 | E5*4 | F5 F5 F5*1.5 F5/2 | F5 E5 E5 E5/2 E5/2 | E5 D5 D5 E5 | D5*2 G5*2 | E5 E5 E5*2 | E5 E5 E5*2 | E5 G5 C5*1.5 D5/2 | E5*4 | F5 F5 F5*1.5 F5/2 | F5 E5 E5 E5/2 E5/2 | G5 G5 F5 D5 | C5*4', 'C | C | C | C | F | C | D | G | C | C | C | C | F | C | G | C'],
    },
  },
  {
    id: 'toreador', sea: 'feu', name: 'Toréador', by: 'Georges Bizet, 1875', bpm: 106, beats: 4, style: 'marche', lead: 'horn', form: 'A B A C', up: 0,
    words: 'Le volcan est venu en habit de lumière.',
    parts: {
      A: ['C5 D5*0.75 C5/4 A4 A4 | A4*0.75 G4/4 A4*0.75 Bb4/4 A4*2 | Bb4 G4*0.75 C5/4 A4*2 | F4 D4*0.75 G4/4 C4*2', 'F | F | C,F | Dm,C'],
      B: ['G4*1.5 G4/2 D5/2 C5/2 Bb4/2 A4/2 | G4/2 A4/2 Bb4/2 A4/2 G4*2 | A4*1.5 A4/2 E5/2 D5/2 C5/2 Bb4/2 | A4/2 Bb4/2 C5/2 D5/2 C5*2', 'C | C | F | F'],
      C: ['C5 D5*0.75 C5/4 A4 A4 | A4*0.75 G4/4 A4*0.75 Bb4/4 A4*2 | D5 C5*0.75 Bb4/4 A4 G4 | F4*2 C5 F5', 'F | F | Bb,C | F'],
    },
  },
  {
    id: 'jacques', sea: 'ys', name: 'Frère Jacques', by: 'Air traditionnel', bpm: 104, beats: 4, style: 'cloches', lead: 'bell', form: 'A A A', up: 3, canon: 2, gaps: { doux: 0.55, vif: 0.28 },
    words: 'Sous l’eau, les cloches répondent deux mesures plus tard.',
    parts: { A: ['C5 D5 E5 C5 | C5 D5 E5 C5 | E5 F5 G5*2 | E5 F5 G5*2 | G5/2 A5/2 G5/2 F5/2 E5 C5 | G5/2 A5/2 G5/2 F5/2 E5 C5 | C5 G4 C5*2 | C5 G4 C5*2', 'C | C | C | C | C | C | C | C'] },
  },
  {
    id: 'montagne', sea: 'bout', name: 'Le roi de la montagne', by: 'Edvard Grieg, 1875', bpm: [92, 196], beats: 4, style: 'sourd', lead: 'bow', form: 'A A B B A A A A', up: -5,
    words: 'Sur la pointe des pieds, d’abord. Ensuite, cours.',
    parts: {
      A: ['B4/2 C#5/2 D5/2 E5/2 F#5/2 D5/2 F#5 | F5/2 C#5/2 F5 E5/2 C5/2 E5 | B4/2 C#5/2 D5/2 E5/2 F#5/2 D5/2 F#5/2 B5/2 | A5/2 F#5/2 D5/2 F#5/2 A5*2', 'Bm | C#,C | Bm | D'],
      B: ['F#5/2 G#5/2 A#5/2 B5/2 C#6/2 A#5/2 C#6 | D6/2 A#5/2 D6 C#6/2 A#5/2 C#6 | F#5/2 G#5/2 A#5/2 B5/2 C#6/2 A#5/2 C#6 | D6/2 A#5/2 D6 C#6*2', 'F# | Bm,F# | F# | Bm,F#'],
    },
  },
  {
    id: 'matin', sea: 'ciel', name: 'Au matin', by: 'Edvard Grieg, 1875', bpm: 158, beats: 6, style: 'aube', lead: 'flute', form: 'A A+3 A', up: -5,
    words: 'Au-dessus des nuages, le jour se lève un peu avant les autres.',
    parts: { A: ['B5 G#5 F#5 E5 F#5 G#5 | B5 G#5 F#5 E5 F#5/2 G#5/2 F#5/2 G#5/2 | B5 G#5 B5 C#6 G#5 C#6 | B5 G#5 F#5 E5*3 | B5 G#5 F#5 E5 F#5 G#5 | B5 G#5 F#5 E5 F#5/2 G#5/2 F#5/2 G#5/2 | B5 G#5 B5 C#6 G#5 C#6 | B5*3 E5*3', 'E | E | C#m | E | E | E | C#m | B,E'] },
  },
  {
    id: 'turque', sea: 'sable', name: 'Marche turque', by: 'W. A. Mozart, 1783', bpm: 104, beats: 2, style: 'turque', lead: 'oud', form: 'A A B C B C',
    words: 'Les dunes marquent le pas. Les chameaux aussi, à peu près.',
    parts: {
      A: ['- B4/4 A4/4 G#4/4 A4/4 | C5/2 -/2 D5/4 C5/4 B4/4 C5/4 | E5/2 -/2 F5/4 E5/4 D#5/4 E5/4 | B5/4 A5/4 G#5/4 A5/4 B5/4 A5/4 G#5/4 A5/4 | C6 A5/2 C6/2 | B5/2 A5/2 G5/2 A5/2 | B5/2 A5/2 G5/2 F#5/2 | E5*2', 'Am | Am | Am | Am | Am | Em | Em,B | Em'],
      B: ['- E5/2 F5/2 | G5/2 G5/2 A5/4 G5/4 F5/4 E5/4 | D5 E5/2 F5/2 | G5/2 G5/2 A5/4 G5/4 F5/4 E5/4 | D5 C5/2 D5/2 | E5/2 E5/2 F5/4 E5/4 D5/4 C5/4 | B4 C5/2 D5/2 | E5/2 E5/2 F5/4 E5/4 D5/4 C5/4 | B4*2', 'C | C | G | C | G | Am | E | Am | E'],
      C: ['- B4/4 A4/4 G#4/4 A4/4 | C5/2 -/2 D5/4 C5/4 B4/4 C5/4 | E5/2 -/2 F5/4 E5/4 D#5/4 E5/4 | B5/4 A5/4 G#5/4 A5/4 B5/4 A5/4 G#5/4 A5/4 | C6 A5/2 B5/2 | C6/2 B5/2 A5/2 G#5/2 | A5/2 E5/2 F5/2 D5/2 | C5 B4 | A4*2', 'E | Am | Am | Am | F | E | Am,Dm | Am,E | Am'],
    },
  },
  {
    id: 'cygnes', sea: 'miroir', name: 'Le lac des cygnes', by: 'Piotr Ilitch Tchaïkovski, 1876', bpm: 80, beats: 4, style: 'lac', lead: 'oboe', form: 'A A', up: -2, gaps: { doux: 0.7 },
    words: 'Narcisse assure que c’est lui, sur la partition.',
    parts: { A: ['F#5*2 B4/2 C#5/2 D5/2 E5/2 | F#5*1.5 D5/2 F#5*1.5 D5/2 | F#5*1.5 B4/2 D5/2 B4/2 G4/2 D5/2 | B4*2.5 E5/2 D5/2 C#5/2 | F#5*2 B4/2 C#5/2 D5/2 E5/2 | F#5*1.5 D5/2 F#5*1.5 D5/2 | F#5*1.5 B4/2 D5/2 B4/2 G4/2 D5/2 | B4*4', 'Bm | Bm | G | Bm,F# | Bm | Bm | G | Bm'] },
  },
  {
    id: 'danube', sea: 'miroir', name: 'Le beau Danube bleu', by: 'Johann Strauss, 1866', bpm: 162, beats: 3, style: 'valse', lead: 'glass', form: 'A A',
    words: 'Un pas à gauche, un pas à droite, et la mer tourne.',
    parts: {
      A: ['- - D4 | D4 F#4 A4 | A4 - A5 | A5 - F#5 | F#5 - D4 | D4 F#4 A4 | A4 - A5 | A5 - G5 | G5 - C#4 | C#4 E4 B4 | B4 - B5 | B5 - G5 | G5 - C#4 | C#4 E4 B4 | B4 - B5 | B5 - F#5 | F#5 - D4 | D4 F#4 A4 | D5 - D6 | D6 - A5 | A5 - D4 | D4 F#4 A4 | D5 - D6 | D6 - B5 | B5 - E4 | E4 G4 B4 | B4*3 | - G#4 A4 | F#5*3 | - D5 F#4 | F#4*2 E4 | B4*2 A4 | D4*3 | - - -',
        'D | D | D | D | D | D | D | D | A | A | A | A | A | A | A | D | D | D | D | D | D | D | D | G | G | Em | Em | A | D | D | A | A | D | D'],
    },
  },
  {
    id: 'galop', sea: 'meca', name: 'Galop infernal', by: 'Jacques Offenbach, 1858', bpm: [128, 172], beats: 4, style: 'galop', lead: 'reed', form: 'A A A+5 A+5 A A',
    words: 'La machine a trouvé le deuxième cran. Il n’y en a pas de troisième.',
    parts: { A: ['C5*2 D5/2 F5/2 E5/2 D5/2 | G5 G5 G5/2 A5/2 E5/2 F5/2 | D5 D5 D5/2 F5/2 E5/2 D5/2 | C5/2 C6/2 B5/2 A5/2 G5/2 F5/2 E5/2 D5/2', 'C,G | C | G | C,G'] },
  },
];

export const SONGS = Object.fromEntries(LIST.map((s) => [s.id, s]));
export const SONG_IDS = LIST.map((s) => s.id);
// Un air du carnet se désigne par son nom ; un air de la boîte à musique, par lui-même.
export const songOf = (it) => (typeof it === 'string' ? SONGS[it] : it);
export const songsOf = (sea) => LIST.filter((s) => s.sea === sea);

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const semis = (name) => STEPS[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0);

// « C#5*1.5 » : { m: 73, d: 1.5 }. Un silence n'a pas de note.
export function readNote(token) {
  const [, name, octave, sign, count] = token.match(/^(-|[A-G][#b]?)(\d)?(?:([*/])([\d.]+))?$/) ?? [];
  if (!name) throw new Error(`note illisible : ${token}`);
  const d = !sign ? 1 : sign === '*' ? Number(count) : 1 / Number(count);
  return { m: name === '-' ? null : semis(name) + 12 * (Number(octave) + 1), d };
}

// « F#m » : sa basse et ses trois notes, dans le registre de l'accompagnement.
export function readChord(name, up = 0) {
  const root = (semis(name) + up + 120) % 12;
  const third = name.endsWith('m') ? 3 : 4;
  const low = root + (root < 5 ? 48 : 36); // du fa grave au mi
  return { low, notes: [0, third, 7].map((k) => ((root + k + 7) % 12) + 53) };
}

// Le morceau déroulé : ses notes et ses mesures, en secondes depuis le premier temps.
export function unroll(song) {
  const notes = [];
  const bars = [];
  const order = song.form.split(' ').map((s) => [s[0], Number(s.slice(1) || 0) + (song.up ?? 0)]);
  const total = order.reduce((n, [part]) => n + song.parts[part][0].split('|').length, 0) * song.beats;
  const [from, to] = Array.isArray(song.bpm) ? song.bpm : [song.bpm, song.bpm];
  // Quand l'allure change, elle change régulièrement d'un temps à l'autre.
  const pace = (to - from) / total;
  const when = (beat) => (pace ? (60 / pace) * Math.log(1 + (pace * beat) / from) : (beat * 60) / from);
  let at = 0;
  for (const [part, up] of order) {
    const [tune, chords] = song.parts[part].map((s) => s.split('|'));
    tune.forEach((bar, i) => {
      const t = when(at);
      const beat = (when(at + song.beats) - t) / song.beats;
      bars.push({ t, beat, chords: chords[i].trim().split(',').map((c) => readChord(c, up)) });
      let b = at;
      for (const token of bar.trim().split(/\s+/)) {
        const { m, d } = readNote(token);
        if (m !== null) notes.push({ t: when(b), d: when(b + d) - when(b), m: m + up, beat: b - at });
        b += d;
      }
      at += song.beats;
    });
  }
  return { notes, bars, length: when(at) };
}
