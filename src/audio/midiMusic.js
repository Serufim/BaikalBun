// Multi-instrument WebAudio MIDI lookahead sequencer & 7 biome arrangements for BAIKAL RUN.
// Features 11 retro synth/acoustic voices, shared stereo delay/echo bus, VHS tape-flutter for
// Vaporwave, automatic node cleanup onEnded (zero leaks), and pause on hidden tab.

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Parse note name like "C4", "F#3", "Eb5", "Bb2" -> MIDI number
const NOTE_OFFSETS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function n(name) {
  if (typeof name === 'number') return name;
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(name).trim());
  if (!m) return 60;
  let semi = NOTE_OFFSETS[m[1].toUpperCase()];
  if (m[2] === '#') semi += 1;
  else if (m[2] === 'b') semi -= 1;
  const oct = parseInt(m[3], 10);
  return (oct + 1) * 12 + semi;
}

function ch(names) {
  return names.map(n);
}

// Track IDs mapped to HUD short labels & biome IDs
export const BIOME_TO_TRACK = {
  irkutsk: 'IRKUTSK',
  taiga: 'BOKHAN',
  serpentine: 'BOKHAN',
  baikal_coast: 'BAIKAL',
  olkhon: 'OLKHON',
  baikal_ice: 'ICE',
  retrowave: 'KNIGHT',
  vaporwave: 'VAPOR',
};

export const TRACK_SHORT_LABELS = {
  IRKUTSK: 'IRK',
  BOKHAN: 'BOK',
  BAIKAL: 'BKL',
  OLKHON: 'OLK',
  ICE: 'ICE',
  KNIGHT: 'KITT',
  VAPOR: 'VPR',
};

// ──────────────────────────────────────────────────────────────────────────────
// Pattern helper: convert compact step string / event list into bar steps
// ──────────────────────────────────────────────────────────────────────────────
// Each track returns: { bpm, swing?, detuneCents?, flutter?, delaySend?, totalBars, eventsForBar(barIdx) }
// Events are objects: { beat (0..4), dur (beats), inst, note (MIDI or array), vel (0..1), slideTo?, drum? }

function makeScoreBuilder() {
  const bars = [];
  let cur = null;
  const api = {
    bar(fn) {
      cur = [];
      fn(api);
      bars.push(cur);
      return api;
    },
    repeat(count, fn) {
      for (let i = 0; i < count; i++) {
        cur = [];
        fn(api, i);
        bars.push(cur);
      }
      return api;
    },
    ev(beat, inst, note, dur = 0.5, vel = 0.7, extra = null) {
      const obj = { beat, inst, note, dur, vel };
      if (extra) Object.assign(obj, extra);
      cur.push(obj);
      return api;
    },
    drum(beat, type, vel = 0.8) {
      cur.push({ beat, inst: 'drum', drum: type, dur: 0.25, vel });
      return api;
    },
    build() {
      return bars;
    },
  };
  return api;
}

// 1. IRKUTSK — Александр Маршал «Иркутская история» (Gm, 124 BPM, 40-bar radio rock-pop anthem!)
function buildIrkutskScore() {
  const sb = makeScoreBuilder();

  const Gm   = ch(['G3', 'Bb3', 'D4']);
  const Cm7  = ch(['C3', 'Eb3', 'G3', 'Bb3']);
  const Eb6  = ch(['Eb3', 'G3', 'Bb3', 'C4']);
  const D7   = ch(['D3', 'F#3', 'A3', 'C4']);
  const G7   = ch(['G3', 'B3', 'D4', 'F4']);

  const power5 = (root) => [n(root), n(root) + 7, n(root) + 12];

  const addRockDrums = (b, fill = false, energy = 0.88, useRide = false) => {
    b.drum(0, 'kick', 0.98 * energy);
    b.drum(0.75, 'kick', 0.56 * energy);
    b.drum(1.5, 'kick', 0.72 * energy);
    b.drum(2.0, 'kick', 0.94 * energy);
    b.drum(2.75, 'kick', 0.54 * energy);
    b.drum(1.0, 'snare', 0.90 * energy);
    b.drum(3.0, 'snare', 0.94 * energy);
    b.drum(1.0, 'tamb', 0.42 * energy);
    b.drum(3.0, 'tamb', 0.48 * energy);
    for (let s = 0; s < 8; s++) {
      b.drum(s * 0.5, useRide ? 'ride' : (s === 7 && energy > 0.88 ? 'hho' : 'hhc'), (s % 2 === 0 ? 0.36 : 0.26) * energy);
    }
    if (energy > 0.86) {
      for (let s = 0; s < 16; s += 2) b.drum(s * 0.25 + 0.25, 'shaker', 0.16 * energy);
    }
    if (fill) {
      b.drum(2.5, 'snare', 0.72);
      b.drum(2.75, 'tomH', 0.82);
      b.drum(3.0, 'tomH', 0.86);
      b.drum(3.25, 'tomM', 0.88);
      b.drum(3.5, 'tomL', 0.92);
      b.drum(3.75, 'snare', 0.96);
    }
  };

  const addBandBed = (b, chord, bassRoot, mode = 'drive') => {
    const r = n(bassRoot);
    // Driving 8th-note rock bass with octave pop
    for (let s = 0; s < 8; s++) {
      const note = s === 3 ? r + 7 : s === 6 ? r + 12 : s === 7 ? r + 10 : r;
      b.ev(s * 0.5, 'bass', note, 0.38, s % 2 === 0 ? 0.84 : 0.62, { pan: 0 });
    }
    // Wide stereo crunchy powerGuitar chugs (left)
    const p5 = power5(bassRoot);
    if (mode === 'wall') {
      b.ev(0, 'powerGuitar', p5, 1.85, 0.44, { pan: -0.44 });
      b.ev(2.0, 'powerGuitar', p5, 1.85, 0.44, { pan: -0.44 });
      b.ev(0, 'powerGuitar', p5, 1.85, 0.32, { pan: 0.44 });
      b.ev(2.0, 'powerGuitar', p5, 1.85, 0.32, { pan: 0.44 });
    } else {
      for (let s = 0; s < 8; s++) {
        b.ev(s * 0.5, 'powerGuitar', p5, 0.34, s % 2 === 0 ? 0.38 : 0.24, { pan: -0.38 });
      }
    }
    // Bright hammering grand piano chords (right)
    const pChord = chord.map((m) => m + 12);
    for (const bt of [0, 1.0, 2.0, 3.0]) {
      b.ev(bt, 'piano', pChord, 0.72, mode === 'wall' ? 0.38 : 0.30, { pan: 0.28 });
    }
    b.ev(3.5, 'piano', pChord, 0.42, 0.26, { pan: 0.28 });
    // Hammond organ midrange glue
    b.ev(0, 'organ', chord, 3.85, mode === 'wall' ? 0.24 : 0.16, { pan: -0.18 });
    // Soaring pop/estrada string ensemble pad
    if (mode !== 'tight') {
      b.ev(0, 'strings', chord.map((m) => m + 12), 3.9, mode === 'wall' ? 0.34 : 0.22, { pan: 0.22 });
    }
  };

  // ── INTRO (8 bars): Gm | Cm7 | Eb6 | D7 x2 — heroic roaring brass fanfare!
  const introProg = [
    [Gm,  'G2',  [[0, 'G4', 0.75], [0.75, 'Bb4', 0.5], [1.25, 'D5', 1.25], [2.5, 'G5', 1.3]]],
    [Cm7, 'C3',  [[0, 'Eb5', 0.75], [0.75, 'D5', 0.5], [1.25, 'C5', 1.0], [2.25, 'G4', 1.5]]],
    [Eb6, 'Eb2', [[0, 'Bb4', 0.75], [0.75, 'C5', 0.5], [1.25, 'Eb5', 1.0], [2.25, 'G5', 1.5]]],
    [D7,  'D2',  [[0, 'F#5', 0.75], [0.75, 'D5', 0.5], [1.25, 'A4', 1.0], [2.5, 'C5', 0.65], [3.25, 'D5', 0.65]]],
  ];
  for (let rep = 0; rep < 2; rep++) {
    introProg.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.66);
        addBandBed(b, crd, root, rep === 1 ? 'wall' : 'drive');
        addRockDrums(b, idx === 3, 0.80 + rep * 0.14, rep === 1);
        mel.forEach(([bt, nt, dr]) => {
          const m = n(nt);
          b.ev(bt, 'brassSection', rep === 1 ? [m, m + 4] : m, dr, 0.64, { pan: 0.16 });
          b.ev(bt, 'epiano', m + 12, dr * 0.85, 0.24, { pan: -0.22 });
        });
      });
    });
  }

  // ── VERSE (12 bars): "Я в суровом родился краю... / Небо словно прозрачный бокал..."
  const verseLine = [
    [Gm,  'G2', [[0, 'D4', 0.5], [0.5, 'G4', 0.5], [1.0, 'Bb4', 0.75], [1.75, 'A4', 0.5], [2.25, 'G4', 0.75], [3.0, 'Bb4', 0.75]]],
    [D7,  'D2', [[0, 'F#4', 0.5], [0.5, 'A4', 0.5], [1.0, 'C5', 0.75], [1.75, 'Bb4', 0.5], [2.25, 'A4', 1.5]]],
    [Cm7, 'C3', [[0, 'Eb4', 0.5], [0.5, 'G4', 0.5], [1.0, 'Bb4', 0.75], [1.75, 'C5', 0.75], [2.5, 'Bb4', 1.2]]],
    [Gm,  'G2', [[0, 'D5', 1.0], [1.0, 'Bb4', 0.5], [1.5, 'A4', 0.5], [2.0, 'G4', 1.6]]],
    [Cm7, 'C3', [[0, 'G4', 0.5], [0.5, 'C5', 0.5], [1.0, 'Eb5', 0.75], [1.75, 'D5', 0.75], [2.5, 'C5', 1.2]]],
    [D7,  'D2', [[0, 'A4', 0.75], [0.75, 'C5', 0.5], [1.25, 'D5', 0.75], [2.0, 'C5', 0.65], [2.75, 'A4', 1.1]]],
  ];
  for (let rep = 0; rep < 2; rep++) {
    verseLine.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.58);
        addBandBed(b, crd, root, rep === 0 ? 'tight' : 'drive');
        addRockDrums(b, idx === 5, 0.84 + rep * 0.08, false);
        mel.forEach(([bt, nt, dr]) => {
          b.ev(bt, 'brassSection', n(nt), dr * 0.96, 0.48 + rep * 0.10, { pan: 0.10 });
          b.ev(bt, 'epiano', n(nt), dr * 0.92, 0.42, { pan: -0.18 });
        });
        // Punctuated horn stabs answering phrase ends
        if (idx === 3 || idx === 5) {
          b.ev(3.25, 'brassSection', crd.map((m) => m + 12), 0.35, 0.32, { pan: -0.25 });
        }
      });
    });
  }

  // ── ANTHEM CHORUS (12 bars): "Знаю я, вся жизнь моя — Иркутская история! ... Святая русская Сибирь!"
  const chorusBars = [
    [G7,  'G2', [[0, 'B4', 0.5], [0.5, 'D5', 0.5], [1.0, 'F5', 1.0], [2.0, 'E5', 0.5], [2.5, 'D5', 1.2]]],
    [Cm7, 'C3', [[0, 'Eb5', 0.75], [0.75, 'D5', 0.5], [1.25, 'C5', 0.75], [2.0, 'G4', 1.6]]],
    [D7,  'D2', [[0, 'D5', 0.75], [0.75, 'C5', 0.5], [1.25, 'A4', 0.75], [2.0, 'F#4', 1.6]]],
    [Gm,  'G2', [[0, 'Bb4', 0.5], [0.5, 'D5', 0.5], [1.0, 'G5', 1.5], [2.5, 'D5', 1.2]]],
    [Gm,  'G2', [[0, 'G5', 0.75], [0.75, 'F5', 0.5], [1.25, 'D5', 0.75], [2.0, 'Bb4', 1.5]]],
    [Cm7, 'C3', [[0, 'Eb5', 0.75], [0.75, 'D5', 0.5], [1.25, 'C5', 0.75], [2.0, 'Eb5', 1.5]]],
    [D7,  'D2', [[0, 'F#5', 0.75], [0.75, 'E5', 0.5], [1.25, 'D5', 0.75], [2.0, 'A4', 1.5]]],
    [Gm,  'G2', [[0, 'Bb4', 0.5], [0.5, 'D5', 0.5], [1.0, 'G5', 1.75], [3.0, 'G5', 0.75]]],
    [G7,  'G2', [[0, 'B4', 0.5], [0.5, 'D5', 0.5], [1.0, 'F5', 1.0], [2.0, 'G5', 0.75], [2.75, 'F5', 0.9]]],
    [Cm7, 'C3', [[0, 'Eb5', 0.75], [0.75, 'D5', 0.5], [1.25, 'C5', 0.75], [2.0, 'Eb5', 1.5]]],
    [D7,  'D2', [[0, 'F#5', 0.75], [0.75, 'E5', 0.5], [1.25, 'D5', 0.75], [2.0, 'F#5', 0.75], [2.75, 'A5', 0.9]]],
    [Gm,  'G2', [[0, 'G5', 2.0], [2.0, 'D5', 0.75], [2.75, 'Bb4', 0.9]]],
  ];
  chorusBars.forEach(([crd, root, mel], idx) => {
    sb.bar((b) => {
      if (idx === 0 || idx === 4 || idx === 8 || idx === 11) b.drum(0, 'crash', 0.72);
      addBandBed(b, crd, root, 'wall');
      addRockDrums(b, idx === 3 || idx === 7 || idx === 11, 0.98, true);
      // Huge brass chord fanfare on beat 0
      b.ev(0, 'brassSection', crd.map((m) => m + 12), 0.45, 0.28, { pan: -0.32 });
      mel.forEach(([bt, nt, dr]) => {
        const m = n(nt);
        b.ev(bt, 'brassSection', [m, m - 12], dr, 0.68, { pan: 0.14 });
        b.ev(bt, 'powerGuitar', m - 12, dr * 0.9, 0.28, { pan: -0.25 });
        b.ev(bt, 'strings', m + 12, dr * 1.05, 0.20, { pan: 0.34 });
      });
    });
  });

  // ── ROCK GUITAR & BRASS SOLO BRIDGE (8 bars): Gm | Cm7 | Eb6 | D7 x2
  const soloBars = [
    [Gm,  'G2', [[0, 'G5', 0.25], [0.25, 'Bb5', 0.25], [0.5, 'D6', 0.5], [1.0, 'C6', 0.25], [1.25, 'Bb5', 0.25], [1.5, 'G5', 0.5], [2.0, 'D5', 0.5], [2.5, 'F5', 0.5], [3.0, 'G5', 0.9]]],
    [Cm7, 'C3', [[0, 'Eb5', 0.25], [0.25, 'G5', 0.25], [0.5, 'Bb5', 0.5], [1.0, 'C6', 0.75], [1.75, 'Bb5', 0.25], [2.0, 'G5', 0.5], [2.5, 'Eb5', 0.5], [3.0, 'D5', 0.9]]],
    [Eb6, 'Eb2', [[0, 'Bb5', 0.5], [0.5, 'C6', 0.5], [1.0, 'Eb6', 0.75], [1.75, 'D6', 0.25], [2.0, 'C6', 0.5], [2.5, 'Bb5', 0.5], [3.0, 'G5', 0.9]]],
    [D7,  'D2', [[0, 'A5', 0.5], [0.5, 'F#5', 0.5], [1.0, 'D5', 0.5], [1.5, 'F#5', 0.25], [1.75, 'A5', 0.25], [2.0, 'C6', 0.75], [2.75, 'Bb5', 0.5], [3.25, 'A5', 0.65]]],
  ];
  for (let rep = 0; rep < 2; rep++) {
    soloBars.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.68);
        addBandBed(b, crd, root, 'wall');
        addRockDrums(b, idx === 3, 0.96, true);
        mel.forEach(([bt, nt, dr], mi) => {
          const m = n(nt);
          b.ev(bt, 'powerGuitar', m - 12, dr, 0.56, { pan: -0.18, slideFrom: mi === 0 ? m - 14 : null });
          if (rep === 1 || mi >= 4) {
            b.ev(bt, 'brassSection', m - 12, dr * 0.85, 0.44, { pan: 0.30 });
          }
        });
      });
    });
  }

  return { bpm: 124, delaySend: 0.22, bars: sb.build() };
}

// 2. BOKHAN — Сергей Шнуров «Никого не жалко» (OST Бумер, Am, 138 BPM, 36-bar ska-rock Leningrad blast!)
function buildBokhanScore() {
  const sb = makeScoreBuilder();

  const Am = ch(['A3', 'C4', 'E4']);
  const Dm = ch(['D3', 'F3', 'A3']);
  const E7 = ch(['E3', 'G#3', 'B3', 'D4']);
  const G  = ch(['G3', 'B3', 'D4']);
  const F  = ch(['F3', 'A3', 'C4']);

  const power5 = (root) => [n(root), n(root) + 7, n(root) + 12];

  const addSkaDrums = (b, fill = false, energy = 0.92, rimVerse = false) => {
    b.drum(0, 'kick', 1.0 * energy);
    b.drum(1.0, rimVerse ? 'rim' : 'snare', 0.88 * energy);
    b.drum(1.5, 'kick', 0.68 * energy);
    b.drum(2.0, 'kick', 0.96 * energy);
    b.drum(2.5, 'kick', 0.62 * energy);
    b.drum(3.0, 'snare', 0.94 * energy);
    b.drum(1.0, 'tamb', 0.46 * energy);
    b.drum(3.0, 'tamb', 0.50 * energy);
    for (let s = 0; s < 8; s++) {
      b.drum(s * 0.5, s % 2 === 1 ? 'hho' : 'hhc', (s % 2 === 1 ? 0.34 : 0.30) * energy);
    }
    if (fill) {
      b.drum(2.5, 'snare', 0.78);
      b.drum(2.75, 'snare', 0.82);
      b.drum(3.0, 'tomH', 0.86);
      b.drum(3.25, 'tomM', 0.90);
      b.drum(3.5, 'tomL', 0.94);
      b.drum(3.75, 'snare', 0.98);
    }
  };

  const addLeningradGroove = (b, chord, bassRoot, heavy = false) => {
    const r = n(bassRoot);
    // Pumping brass tuba + electric bass oom-pah!
    b.ev(0, 'tuba', r - 12, 0.42, 0.88, { pan: -0.08 });
    b.ev(0, 'bass', r, 0.42, 0.74, { pan: 0.08 });
    b.ev(1.0, 'tuba', r - 5, 0.38, 0.74, { pan: -0.08 });
    b.ev(1.0, 'bass', r + 7, 0.38, 0.66, { pan: 0.08 });
    b.ev(2.0, 'tuba', r - 12, 0.42, 0.86, { pan: -0.08 });
    b.ev(2.0, 'bass', r, 0.42, 0.72, { pan: 0.08 });
    b.ev(3.0, 'tuba', r - 5, 0.38, 0.78, { pan: -0.08 });
    b.ev(3.0, 'bass', r + 7, 0.38, 0.68, { pan: 0.08 });

    // Classic Russian ska offbeat bayan/accordion (right) + crunchy powerGuitar upstrokes (left)!
    for (const bt of [0.5, 1.5, 2.5, 3.5]) {
      b.ev(bt, 'accordion', chord.map((m) => m + 12), 0.30, heavy ? 0.42 : 0.36, { pan: 0.36 });
      b.ev(bt, 'powerGuitar', chord, 0.24, heavy ? 0.40 : 0.30, { pan: -0.38 });
    }
    if (heavy) {
      const p5 = power5(bassRoot);
      b.ev(0, 'powerGuitar', p5, 0.45, 0.42, { pan: -0.45 });
      b.ev(2.0, 'powerGuitar', p5, 0.45, 0.42, { pan: -0.45 });
    }
    b.ev(0, 'piano', chord, 0.42, 0.22, { pan: 0.20 });
    b.ev(2.0, 'piano', chord, 0.42, 0.22, { pan: 0.20 });
  };

  // ── INTRO (8 bars): Unmistakable «Бумер» motif (E-A-C-C-C-A-C-D-D-D-C-A) + blues-harp bends!
  const introMotif = [
    [Am, 'A2', [[0, 'E4', 0.25], [0.5, 'A4', 0.35], [1.0, 'C5', 0.35], [1.5, 'C5', 0.35], [2.0, 'C5', 0.45], [2.75, 'B4', 0.25], [3.0, 'A4', 0.4], [3.5, 'G4', 0.4]]],
    [Am, 'A2', [[0, 'E4', 0.25], [0.5, 'A4', 0.35], [1.0, 'C5', 0.35], [1.5, 'C5', 0.35], [2.0, 'D5', 0.45], [2.5, 'D5', 0.35], [3.0, 'C5', 0.4], [3.5, 'A4', 0.4]]],
    [Dm, 'D3', [[0, 'D5', 0.45], [0.5, 'D5', 0.35], [1.0, 'F5', 0.45], [1.5, 'E5', 0.35], [2.0, 'D5', 0.5], [2.75, 'C5', 0.25], [3.0, 'B4', 0.4], [3.5, 'A4', 0.4]]],
    [E7, 'E2', [[0, 'B4', 0.45], [0.5, 'C5', 0.4], [1.0, 'B4', 0.45], [1.5, 'G#4', 0.45], [2.0, 'E4', 0.65], [3.0, 'E4', 0.35], [3.5, 'G#4', 0.4]]],
  ];
  for (let rep = 0; rep < 2; rep++) {
    introMotif.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', rep === 0 ? 0.56 : 0.72);
        addLeningradGroove(b, crd, root, rep === 1);
        addSkaDrums(b, idx === 3, rep === 0 ? 0.80 : 0.96, rep === 0 && idx < 2);
        mel.forEach(([bt, nt, dr], mi) => {
          const m = n(nt);
          b.ev(bt, 'harmonica', m, dr, 0.58, { pan: 0.14, slideFrom: mi === 2 ? m - 2 : null });
          if (rep === 1) {
            b.ev(bt, 'brassSection', m - 12, dr * 0.9, 0.48, { pan: -0.22 });
            b.ev(bt, 'powerGuitar', m - 12, dr * 0.8, 0.30, { pan: -0.34 });
          } else {
            b.ev(bt, 'powerGuitar', m - 12, dr * 0.85, 0.34, { pan: -0.20 });
          }
        });
      });
    });
  }

  // ── VERSE (8 bars): "Все мы герои фильмов про войну..." (Am | Am | Dm | Am | Am | Dm | E7 | Am)
  const verseBars = [
    [Am, 'A2', [[0, 'A4', 0.4], [0.5, 'A4', 0.4], [1.0, 'A4', 0.4], [1.5, 'G4', 0.4], [2.0, 'E4', 0.75], [3.0, 'E4', 0.4], [3.5, 'G4', 0.4]]],
    [Am, 'A2', [[0, 'A4', 0.4], [0.5, 'C5', 0.4], [1.0, 'B4', 0.4], [1.5, 'A4', 0.4], [2.0, 'G4', 0.75], [3.0, 'E4', 0.75]]],
    [Dm, 'D3', [[0, 'F4', 0.4], [0.5, 'F4', 0.4], [1.0, 'E4', 0.4], [1.5, 'D4', 0.4], [2.0, 'D4', 0.8], [3.0, 'F4', 0.4], [3.5, 'E4', 0.4]]],
    [Am, 'A2', [[0, 'E4', 0.75], [1.0, 'C4', 0.4], [1.5, 'D4', 0.4], [2.0, 'E4', 1.4]]],
    [Am, 'A2', [[0, 'A4', 0.4], [0.5, 'A4', 0.4], [1.0, 'C5', 0.4], [1.5, 'B4', 0.4], [2.0, 'A4', 0.75], [3.0, 'G4', 0.4], [3.5, 'A4', 0.4]]],
    [Dm, 'D3', [[0, 'D5', 0.4], [0.5, 'D5', 0.4], [1.0, 'C5', 0.4], [1.5, 'A4', 0.4], [2.0, 'F4', 0.85], [3.0, 'A4', 0.7]]],
    [E7, 'E2', [[0, 'B4', 0.4], [0.5, 'B4', 0.4], [1.0, 'G#4', 0.4], [1.5, 'B4', 0.4], [2.0, 'E5', 0.8], [3.0, 'D5', 0.4], [3.5, 'B4', 0.4]]],
    [Am, 'A2', [[0, 'A4', 1.0], [1.25, 'G4', 0.4], [2.0, 'E4', 1.4]]],
  ];
  verseBars.forEach(([crd, root, mel], idx) => {
    sb.bar((b) => {
      addLeningradGroove(b, crd, root, idx >= 4);
      addSkaDrums(b, idx === 7, 0.90);
      mel.forEach(([bt, nt, dr]) => {
        b.ev(bt, 'harmonica', n(nt), dr, 0.60, { pan: 0.12 });
        if (idx >= 4) b.ev(bt, 'accordion', n(nt) - 12, dr * 0.9, 0.34, { pan: 0.32 });
      });
      // Snappy brass ska stabs answering lines!
      if (idx === 1 || idx === 3 || idx === 5 || idx === 7) {
        b.ev(3.0, 'brassSection', crd.map((m) => m + 12), 0.28, 0.42, { pan: -0.28 });
        b.ev(3.5, 'brassSection', crd.map((m) => m + 12), 0.28, 0.46, { pan: -0.28 });
      }
    });
  });

  // ── CHORUS (8 bars): "Никого не жалко, никого! Ни тебя, ни меня, ни его!"
  const chorusBars = [
    [Dm, 'D3', [[0, 'D5', 0.42], [0.5, 'D5', 0.42], [1.0, 'C5', 0.42], [1.5, 'A4', 0.42], [2.0, 'A4', 0.85], [3.0, 'C5', 0.72]]],
    [Am, 'A2', [[0, 'A4', 0.42], [0.5, 'G4', 0.42], [1.0, 'E4', 0.85], [2.0, 'A4', 0.42], [2.5, 'B4', 0.42], [3.0, 'C5', 0.72]]],
    [Dm, 'D3', [[0, 'D5', 0.42], [0.5, 'F5', 0.42], [1.0, 'E5', 0.42], [1.5, 'D5', 0.42], [2.0, 'C5', 0.85], [3.0, 'B4', 0.72]]],
    [Am, 'A2', [[0, 'A4', 0.9], [1.0, 'G4', 0.42], [1.5, 'E4', 0.8], [2.5, 'G4', 0.4], [3.0, 'A4', 0.75]]],
    [Dm, 'D3', [[0, 'F5', 0.42], [0.5, 'F5', 0.42], [1.0, 'E5', 0.42], [1.5, 'D5', 0.42], [2.0, 'D5', 0.85], [3.0, 'C5', 0.72]]],
    [Am, 'A2', [[0, 'C5', 0.42], [0.5, 'B4', 0.42], [1.0, 'A4', 0.85], [2.0, 'E4', 0.42], [2.5, 'G4', 0.42], [3.0, 'A4', 0.72]]],
    [E7, 'E2', [[0, 'B4', 0.42], [0.5, 'C5', 0.42], [1.0, 'B4', 0.42], [1.5, 'G#4', 0.42], [2.0, 'B4', 0.85], [3.0, 'E5', 0.75]]],
    [Am, 'A2', [[0, 'A4', 1.2], [1.5, 'G4', 0.42], [2.0, 'E4', 1.5]]],
  ];
  chorusBars.forEach(([crd, root, mel], idx) => {
    sb.bar((b) => {
      if (idx === 0 || idx === 4) b.drum(0, 'crash', 0.74);
      addLeningradGroove(b, crd, root, true);
      addSkaDrums(b, idx === 3 || idx === 7, 1.0);
      mel.forEach(([bt, nt, dr], mi) => {
        const m = n(nt);
        b.ev(bt, 'harmonica', m, dr, 0.62, { pan: 0.16, slideFrom: mi === 0 ? m - 2 : null });
        b.ev(bt, 'brassSection', [m, m - 12], dr * 0.94, 0.58, { pan: -0.24 });
        b.ev(bt, 'accordion', m - 12, dr * 0.88, 0.40, { pan: 0.36 });
      });
    });
  });

  // ── LENINGRAD SKA-BALKAN INSTRUMENTAL SOLO (8 bars): Am | G | F | E7 x2
  const balkanBars = [
    [Am, 'A2', ['A4', 'C5', 'E5', 'C5', 'A4', 'B4', 'C5', 'E5']],
    [G,  'G2', ['G4', 'B4', 'D5', 'B4', 'G4', 'A4', 'B4', 'D5']],
    [F,  'F2', ['F4', 'A4', 'C5', 'A4', 'F4', 'G4', 'A4', 'C5']],
    [E7, 'E2', ['G#4', 'B4', 'E5', 'D5', 'C5', 'B4', 'G#4', 'E4']],
  ];
  for (let rep = 0; rep < 2; rep++) {
    balkanBars.forEach(([crd, root, notes], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.72);
        addLeningradGroove(b, crd, root, true);
        addSkaDrums(b, idx === 3, 1.0);
        notes.forEach((nt, s) => {
          const m = n(nt);
          b.ev(s * 0.5, rep === 0 ? 'accordion' : 'brassSection', m + (rep === 1 ? 0 : 12), 0.34, 0.62, { pan: rep === 0 ? 0.32 : -0.26 });
          if (s % 2 === 0) {
            b.ev(s * 0.5, rep === 0 ? 'brassSection' : 'harmonica', m, 0.38, 0.44, { pan: rep === 0 ? -0.24 : 0.28 });
          }
        });
      });
    });
  }

  // ── OUTRO CHORUS HIT (4 bars): Dm | Am | E7 | Am slamming back into Intro!
  const outroBars = [
    [Dm, 'D3', [[0, 'D5', 0.42], [0.5, 'D5', 0.42], [1.0, 'C5', 0.42], [1.5, 'A4', 0.42], [2.0, 'A4', 1.4]]],
    [Am, 'A2', [[0, 'A4', 0.42], [0.5, 'G4', 0.42], [1.0, 'E4', 0.9], [2.0, 'A4', 0.42], [2.5, 'C5', 0.9]]],
    [E7, 'E2', [[0, 'E5', 0.75], [1.0, 'D5', 0.42], [1.5, 'B4', 0.42], [2.0, 'G#4', 0.9], [3.0, 'E5', 0.75]]],
    [Am, 'A2', [[0, 'A5', 1.5], [2.0, 'E5', 0.75], [3.0, 'A4', 0.75]]],
  ];
  outroBars.forEach(([crd, root, mel], idx) => {
    sb.bar((b) => {
      if (idx === 0 || idx === 3) b.drum(0, 'crash', 0.78);
      addLeningradGroove(b, crd, root, true);
      addSkaDrums(b, idx === 3, 1.0);
      mel.forEach(([bt, nt, dr]) => {
        const m = n(nt);
        b.ev(bt, 'brassSection', [m, m - 12], dr, 0.66, { pan: -0.18 });
        b.ev(bt, 'harmonica', m, dr, 0.58, { pan: 0.22 });
        b.ev(bt, 'accordion', m - 12, dr * 0.9, 0.36, { pan: 0.38 });
      });
    });
  });

  return { bpm: 138, delaySend: 0.16, bars: sb.build() };
}

// 3. BAIKAL COAST — «Солнечный Байкал» (D Major, 128 BPM, cheerful OutRun / sunny arcade vibe!)
function buildBaikalCoastScore() {
  const sb = makeScoreBuilder();

  const prog = [
    [ch(['D4', 'F#4', 'A4', 'C#5']), 'D3', [[0, 'A5', 0.5], [0.5, 'F#5', 0.5], [1.0, 'D5', 0.75], [2.0, 'E5', 0.5], [2.5, 'F#5', 0.75], [3.5, 'A5', 0.45]]],
    [ch(['B3', 'D4', 'F#4', 'A4']), 'B2', [[0, 'F#5', 0.75], [0.75, 'D5', 0.5], [1.5, 'B4', 0.75], [2.5, 'D5', 0.5], [3.0, 'E5', 0.75]]],
    [ch(['G3', 'B3', 'D4', 'F#4']), 'G2', [[0, 'G5', 0.5], [0.5, 'F#5', 0.5], [1.0, 'E5', 0.5], [1.5, 'D5', 0.5], [2.0, 'B4', 0.9], [3.0, 'D5', 0.8]]],
    [ch(['A3', 'C#4', 'E4', 'G4']), 'A2', [[0, 'E5', 0.75], [0.75, 'F#5', 0.5], [1.5, 'E5', 0.75], [2.5, 'C#5', 0.75], [3.25, 'E5', 0.6]]],
    [ch(['F#3', 'A3', 'C#4', 'E4']), 'F#2', [[0, 'A5', 0.75], [0.75, 'G5', 0.5], [1.5, 'F#5', 0.75], [2.5, 'C#5', 1.2]]],
    [ch(['B3', 'D4', 'F#4', 'A4']), 'B2', [[0, 'B5', 0.5], [0.5, 'A5', 0.5], [1.0, 'F#5', 0.75], [2.0, 'D5', 0.75], [3.0, 'F#5', 0.75]]],
    [ch(['E3', 'G3', 'B3', 'D4']), 'E2', [[0, 'G5', 0.75], [0.75, 'F#5', 0.5], [1.5, 'E5', 0.75], [2.5, 'B4', 0.75], [3.25, 'D5', 0.6]]],
    [ch(['A3', 'C#4', 'E4', 'G4']), 'A2', [[0, 'E5', 1.0], [1.25, 'F#5', 0.5], [2.0, 'A5', 1.5]]],
  ];

  for (let rep = 0; rep < 2; rep++) {
    prog.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0 || idx === 4) b.drum(0, 'crash', 0.52);
        // Bouncy OutRun slap bassline
        const r = n(root);
        b.ev(0, 'slapbass', r, 0.4, 0.78);
        b.ev(0.75, 'slapbass', r + 12, 0.25, 0.58);
        b.ev(1.5, 'slapbass', r + 7, 0.4, 0.66);
        b.ev(2.0, 'slapbass', r, 0.4, 0.74);
        b.ev(2.75, 'slapbass', r + 12, 0.25, 0.58);
        b.ev(3.5, 'slapbass', r + 10, 0.35, 0.62);

        // Sunny Rhodes stabs + bright brass punches
        b.ev(0, 'epiano', crd, 0.45, 0.36);
        b.ev(1.5, 'epiano', crd, 0.45, 0.30);
        b.ev(3.0, 'epiano', crd, 0.65, 0.32);
        if (rep === 1) {
          b.ev(0, 'brass', crd, 0.38, 0.28);
          b.ev(2.5, 'brass', crd, 0.35, 0.26);
        }

        // Upbeat coastal drums
        b.drum(0, 'kick', 0.88);
        b.drum(1, 'snare', 0.72);
        b.drum(2, 'kick', 0.84);
        b.drum(3, 'snare', 0.76);
        b.drum(1, 'clap', 0.42);
        b.drum(3, 'clap', 0.46);
        for (let s = 0; s < 8; s++) {
          b.drum(s * 0.5, s % 2 === 1 ? 'hho' : 'hhc', s % 2 === 1 ? 0.28 : 0.32);
        }
        if (idx === 7) {
          b.drum(3.25, 'tomH', 0.68);
          b.drum(3.5, 'tomM', 0.74);
          b.drum(3.75, 'tomL', 0.80);
        }

        mel.forEach(([bt, nt, dr]) => {
          b.ev(bt, rep === 0 ? 'epiano' : 'brass', n(nt), dr, rep === 0 ? 0.50 : 0.48);
          if (rep === 1) b.ev(bt, 'sawlead', n(nt), dr * 0.8, 0.22);
        });
      });
    });
  }

  return { bpm: 128, delaySend: 0.22, bars: sb.build() };
}

// 4. OLKHON — «Ветер Шаманки» (E minor pentatonic, 118 BPM, steppe flute + galloping toms!)
function buildOlkhonScore() {
  const sb = makeScoreBuilder();

  const prog = [
    [ch(['E3', 'B3', 'D4', 'G4']), 'E2', [[0, 'E5', 1.25], [1.5, 'G5', 0.5], [2.0, 'A5', 1.0], [3.0, 'G5', 0.8]]],
    [ch(['D3', 'A3', 'D4', 'F#4']), 'D2', [[0, 'F#5', 1.0], [1.0, 'D5', 0.75], [2.0, 'B4', 1.6]]],
    [ch(['C3', 'G3', 'B3', 'E4']), 'C2', [[0, 'G5', 0.75], [0.75, 'A5', 0.5], [1.5, 'B5', 1.0], [2.5, 'A5', 0.75], [3.25, 'G5', 0.6]]],
    [ch(['B2', 'F#3', 'A3', 'D4']), 'B1', [[0, 'F#5', 1.25], [1.5, 'E5', 0.75], [2.5, 'D5', 1.2]]],
  ];

  for (let rep = 0; rep < 2; rep++) {
    prog.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.45);
        // Open steppe drone pad
        b.ev(0, 'vaporPad', crd, 3.9, 0.26);

        // Galloping horse-hoof bass & tom pulse!
        const r = n(root);
        for (const bt of [0, 0.5, 0.75, 1.5, 2.0, 2.5, 2.75, 3.5]) {
          b.ev(bt, 'bass', bt === 1.5 || bt === 3.5 ? r + 7 : r, 0.22, bt % 1 === 0 ? 0.74 : 0.48);
        }
        b.drum(0, 'kick', 0.82);
        b.drum(0.75, 'tomL', 0.56);
        b.drum(1.5, 'tomM', 0.52);
        b.drum(2, 'kick', 0.78);
        b.drum(2.75, 'tomL', 0.56);
        b.drum(3, 'snare', 0.56);
        b.drum(3.5, 'tomH', 0.50);
        for (let s = 0; s < 8; s++) b.drum(s * 0.5, 'hhc', 0.22);

        mel.forEach(([bt, nt, dr], mi) => {
          b.ev(bt, 'steppeFlute', n(nt), dr * 1.05, 0.56, mi === 0 ? { slideFrom: n(nt) - 2 } : null);
        });
      });
    });
  }

  return { bpm: 118, delaySend: 0.34, bars: sb.build() };
}

// 5. BAIKAL ICE — «Хрустальный лёд» (F#m / A, 126 BPM, sparkling FM ice bells + winter synth drive)
function buildBaikalIceScore() {
  const sb = makeScoreBuilder();

  const prog = [
    [ch(['F#3', 'A3', 'C#4', 'E4']), 'F#2', ['F#5', 'A5', 'C#6', 'A5', 'E6', 'C#6', 'B5', 'A5']],
    [ch(['D3', 'F#3', 'A3', 'C#4']), 'D2',  ['D5', 'F#5', 'A5', 'D6', 'C#6', 'A5', 'F#5', 'E5']],
    [ch(['A3', 'C#4', 'E4', 'G#4']), 'A2',  ['E5', 'A5', 'C#6', 'E6', 'D6', 'C#6', 'B5', 'A5']],
    [ch(['E3', 'G#3', 'B3', 'D4']),  'E2',  ['G#5', 'B5', 'E6', 'B5', 'D6', 'B5', 'G#5', 'F#5']],
  ];

  for (let rep = 0; rep < 2; rep++) {
    prog.forEach(([crd, root, arp], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.48);
        b.ev(0, 'vaporPad', crd, 3.8, 0.24);
        const r = n(root);
        for (let s = 0; s < 8; s++) {
          b.ev(s * 0.5, 'slapbass', s % 2 === 0 ? r : r + 12, 0.26, s % 2 === 0 ? 0.66 : 0.42);
        }
        // Crystalline FM ice bells!
        arp.forEach((nt, s) => {
          b.ev(s * 0.5, 'iceBell', n(nt), 0.72, s % 2 === 0 ? 0.42 : 0.30);
        });
        if (rep === 1) {
          b.ev(0, 'sawlead', n(arp[0]) - 12, 1.4, 0.32);
          b.ev(2.0, 'sawlead', n(arp[4]) - 12, 1.5, 0.30);
        }
        // Crisp frosty breakbeat
        b.drum(0, 'kick', 0.86);
        b.drum(1.0, 'snare', 0.72);
        b.drum(1.75, 'kick', 0.62);
        b.drum(2.5, 'kick', 0.80);
        b.drum(3.0, 'snare', 0.78);
        for (let s = 0; s < 8; s++) b.drum(s * 0.5, s === 7 ? 'hho' : 'hhc', 0.28);
      });
    });
  }

  return { bpm: 126, delaySend: 0.32, bars: sb.build() };
}

// 6. RETROWAVE — Knight Rider Theme (F# Phrygian / F#m, 116 BPM, pulsing 16th bass + sharp sawlead!)
function buildKnightRiderScore() {
  const sb = makeScoreBuilder();

  // Iconic Stu Phillips pulsing 16th-note staccato synth bassline (F# - G - F# - E motif)
  const addKnightBass = (b, rootMidi, shiftHi = false) => {
    const pattern = shiftHi
      ? [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 3, 0, 1, 0, 0, 0]
      : [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, -2, 0];
    for (let s = 0; s < 16; s++) {
      const semi = pattern[s];
      b.ev(s * 0.25, 'synthbass', rootMidi + semi, 0.16, s % 4 === 0 ? 0.88 : 0.64);
    }
  };

  const addKnightDrums = (b, fill = false, energy = 0.88) => {
    b.drum(0, 'kick', 0.94 * energy);
    b.drum(1, 'snare', 0.84 * energy);
    b.drum(2, 'kick', 0.90 * energy);
    b.drum(3, 'snare', 0.86 * energy);
    for (let s = 0; s < 8; s++) {
      b.drum(s * 0.5, s === 6 ? 'hho' : 'hhc', 0.30 * energy);
    }
    if (fill) {
      b.drum(2.75, 'tomH', 0.78);
      b.drum(3.0, 'tomH', 0.82);
      b.drum(3.25, 'tomM', 0.84);
      b.drum(3.5, 'tomL', 0.88);
      b.drum(3.75, 'tomL', 0.92);
    }
  };

  // Intro (2 bars): pure menacing KITT pulse
  sb.bar((b) => { addKnightBass(b, n('F#2')); addKnightDrums(b, false, 0.65); });
  sb.bar((b) => { addKnightBass(b, n('F#2')); addKnightDrums(b, true, 0.78); });

  // Main Theme A (8 bars): unmistakable F# - G - F# - E - F# - G - C# - D call & response!
  const themeA = [
    [n('F#2'), [[0, 'F#4', 0.22], [0.25, 'G4', 0.22], [0.5, 'F#4', 0.4], [1.0, 'C#5', 0.75], [2.0, 'F#4', 0.22], [2.25, 'G4', 0.22], [2.5, 'F#4', 0.4], [3.0, 'B4', 0.75]]],
    [n('G2'),  [[0, 'G4', 0.22], [0.25, 'A4', 0.22], [0.5, 'G4', 0.4], [1.0, 'D5', 0.75], [2.0, 'F#4', 0.22], [2.25, 'G4', 0.22], [2.5, 'F#4', 0.9], [3.5, 'E4', 0.42]]],
    [n('F#2'), [[0, 'F#4', 0.22], [0.25, 'G4', 0.22], [0.5, 'F#4', 0.4], [1.0, 'C#5', 0.75], [2.0, 'F#4', 0.22], [2.25, 'G4', 0.22], [2.5, 'F#4', 0.4], [3.0, 'E5', 0.85]]],
    [n('E2'),  [[0, 'E5', 0.9], [1.0, 'D5', 0.45], [1.5, 'C#5', 0.45], [2.0, 'B4', 0.9], [3.0, 'G4', 0.85]]],
  ];
  for (let rep = 0; rep < 2; rep++) {
    themeA.forEach(([rootM, mel], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.62);
        addKnightBass(b, rootM, rep === 1);
        addKnightDrums(b, idx === 3, 0.92);
        if (rep === 1) {
          b.ev(0, 'brass', [rootM + 12, rootM + 19, rootM + 24], 1.2, 0.28);
        }
        mel.forEach(([bt, nt, dr]) => {
          b.ev(bt, 'sawlead', n(nt), dr, 0.56);
          if (rep === 1) b.ev(bt, 'brass', n(nt) - 12, dr * 0.9, 0.28);
        });
      });
    });
  }

  // Heroic B-section (4 bars): high brass soar over relentless 16th bass
  const secB = [
    [n('D2'), [[0, 'A4', 1.4], [1.5, 'B4', 0.45], [2.0, 'C#5', 1.6]]],
    [n('E2'), [[0, 'B4', 1.4], [1.5, 'C#5', 0.45], [2.0, 'D5', 1.6]]],
    [n('F#2'), [[0, 'C#5', 0.9], [1.0, 'D5', 0.9], [2.0, 'E5', 0.9], [3.0, 'F#5', 0.9]]],
    [n('F#2'), [[0, 'F#5', 1.8], [2.0, 'E5', 0.8], [3.0, 'C#5', 0.8]]],
  ];
  secB.forEach(([rootM, mel], idx) => {
    sb.bar((b) => {
      if (idx === 0) b.drum(0, 'crash', 0.64);
      addKnightBass(b, rootM, true);
      addKnightDrums(b, idx === 3, 0.98);
      mel.forEach(([bt, nt, dr]) => {
        b.ev(bt, 'brass', n(nt), dr, 0.56);
        b.ev(bt, 'sawlead', n(nt) + 12, dr * 0.85, 0.22);
      });
    });
  });

  return { bpm: 116, delaySend: 0.26, bars: sb.build() };
}

// 7. VAPORWAVE — «ＭＡＣＩＮＴＯＳＨ ＢＡＩＫＡＬ １９９４» (78 BPM, detuned VHS tape-flutter city-pop!)
function buildVaporwaveScore() {
  const sb = makeScoreBuilder();

  const prog = [
    [ch(['Ab3', 'C4', 'Eb4', 'G4', 'Bb4']), 'Ab2', [[0, 'G5', 1.6], [2.0, 'Eb5', 0.9], [3.0, 'C5', 1.1]]],
    [ch(['G3', 'Bb3', 'D4', 'F4']),         'G2',  [[0, 'F5', 1.5], [1.75, 'D5', 0.9], [3.0, 'Bb4', 1.1]]],
    [ch(['F3', 'Ab3', 'C4', 'Eb4', 'G4']),  'F2',  [[0, 'Eb5', 1.4], [1.5, 'G5', 1.0], [2.75, 'F5', 1.2]]],
    [ch(['Bb2', 'D3', 'F3', 'Ab3', 'G4']),  'Bb1', [[0, 'D5', 1.5], [2.0, 'F5', 0.9], [3.0, 'C5', 1.1]]],
  ];

  for (let rep = 0; rep < 2; rep++) {
    prog.forEach(([crd, root, mel], idx) => {
      sb.bar((b) => {
        // Lush slow city-pop chords on DX7 Rhodes + Juno chorus vaporPad
        b.ev(0, 'vaporPad', crd, 4.1, 0.34);
        b.ev(0, 'epiano', crd, 2.2, 0.38);
        b.ev(2.5, 'epiano', crd, 1.5, 0.26);

        // Warm deep slowed bass
        const r = n(root);
        b.ev(0, 'bass', r, 1.5, 0.72);
        b.ev(1.75, 'bass', r + 7, 0.7, 0.50);
        b.ev(2.5, 'bass', r, 1.3, 0.66);

        // Half-time boom-bap VHS drums with huge gated snare
        b.drum(0, 'kick', 0.86);
        b.drum(1.75, 'kick', 0.52);
        b.drum(2.0, 'gatedSnare', 0.84);
        b.drum(3.5, 'kick', 0.58);
        for (let s = 0; s < 4; s++) b.drum(s, 'hhc', 0.20);
        b.drum(3.0, 'hho', 0.24);

        // Dreamy slowed vaporwave sax lead with slides & echo!
        mel.forEach(([bt, nt, dr], mi) => {
          b.ev(bt, 'vaporSax', n(nt), dr * 1.15, 0.44, mi === 0 ? { slideFrom: n(nt) - 2 } : null);
          if (rep === 1 && mi === 0) {
            b.ev(bt + 0.5, 'iceBell', n(nt) + 12, 1.2, 0.16);
          }
        });
      });
    });
  }

  return { bpm: 78, detuneCents: -18, flutter: true, delaySend: 0.46, bars: sb.build() };
}

const SCORE_BUILDERS = {
  IRKUTSK: buildIrkutskScore,
  BOKHAN: buildBokhanScore,
  BAIKAL: buildBaikalCoastScore,
  OLKHON: buildOlkhonScore,
  ICE: buildBaikalIceScore,
  KNIGHT: buildKnightRiderScore,
  VAPOR: buildVaporwaveScore,
};

function makeDriveCurve(amount = 28) {
  const nSamples = 256;
  const curve = new Float32Array(nSamples);
  const k = typeof amount === 'number' ? amount : 28;
  for (let i = 0; i < nSamples; i++) {
    const x = (i * 2) / nSamples - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export class MidiMusicPlayer {
  constructor(ctx, outputGain, noiseBuffer) {
    this.ctx = ctx;
    this.output = outputGain;
    this.noiseBuffer = noiseBuffer;
    this.trackId = null;
    this.scoreCache = new Map();
    this.timer = null;
    this.nextBeatTime = 0;
    this.curBar = 0;
    this.curStep = 0; // 16th-note subdivisions per bar (0..15)
    this.active = false;
    this.muted = false;
    this.driveCurve = makeDriveCurve(28);

    // FM Radio broadcast bus compressor + makeup gain for loud, punchy, glued mix!
    if (typeof ctx.createDynamicsCompressor === 'function') {
      this.bus = ctx.createDynamicsCompressor();
      this.bus.threshold.setValueAtTime(-14, ctx.currentTime);
      this.bus.knee.setValueAtTime(12, ctx.currentTime);
      this.bus.ratio.setValueAtTime(4, ctx.currentTime);
      this.bus.attack.setValueAtTime(0.004, ctx.currentTime);
      this.bus.release.setValueAtTime(0.14, ctx.currentTime);
      this.busGain = ctx.createGain();
      this.busGain.gain.setValueAtTime(1.12, ctx.currentTime);
      this.bus.connect(this.busGain);
      this.busGain.connect(this.output);
    } else {
      this.bus = this.output;
      this.busGain = null;
    }

    // Shared stereo-feel echo/reverb delay bus
    this.delayNode = ctx.createDelay(1.0);
    this.delayNode.delayTime.setValueAtTime(0.32, ctx.currentTime);
    this.delayFeedback = ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.28, ctx.currentTime);
    this.delayDamp = ctx.createBiquadFilter();
    this.delayDamp.type = 'lowpass';
    this.delayDamp.frequency.setValueAtTime(2200, ctx.currentTime);
    this.delayOut = ctx.createGain();
    this.delayOut.gain.setValueAtTime(0.35, ctx.currentTime);

    this.delayNode.connect(this.delayDamp);
    this.delayDamp.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayDamp.connect(this.delayOut);
    this.delayOut.connect(this.bus);
  }

  _getScore(trackId) {
    if (!this.scoreCache.has(trackId)) {
      const fn = SCORE_BUILDERS[trackId] || SCORE_BUILDERS.IRKUTSK;
      this.scoreCache.set(trackId, fn());
    }
    return this.scoreCache.get(trackId);
  }

  _autoClean(srcNode, ...nodes) {
    srcNode.onended = () => {
      try { srcNode.disconnect(); } catch {}
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i]) {
          try { nodes[i].disconnect(); } catch {}
        }
      }
    };
  }

  _connectWithDelay(node, delaySend = 0, pan = 0) {
    const extras = [];
    let tail = node;
    if (pan && Math.abs(pan) > 0.01 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
      node.connect(panner);
      tail = panner;
      extras.push(panner);
    }
    tail.connect(this.bus);
    if (delaySend > 0.01) {
      const send = this.ctx.createGain();
      send.gain.setValueAtTime(delaySend, this.ctx.currentTime);
      tail.connect(send);
      send.connect(this.delayNode);
      extras.push(send);
    }
    return extras;
  }

  play(trackId) {
    const norm = SCORE_BUILDERS[trackId] ? trackId : 'IRKUTSK';
    if (this.active && this.trackId === norm) return;
    this.trackId = norm;
    this.curBar = 0;
    this.curStep = 0;
    this.active = true;

    const score = this._getScore(norm);
    const beatSec = 60 / score.bpm;
    this.delayNode.delayTime.setValueAtTime(Math.min(0.85, beatSec * 0.75), this.ctx.currentTime);
    this.delayFeedback.gain.setValueAtTime(score.flutter ? 0.42 : 0.26, this.ctx.currentTime);
    this.nextBeatTime = this.ctx.currentTime + 0.06;

    if (this.timer === null) {
      this.timer = setInterval(() => this._scheduler(), 35);
    }
  }

  stop() {
    this.active = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  _scheduler() {
    if (!this.active || this.muted || this.ctx.state !== 'running') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const score = this._getScore(this.trackId);
    const beatSec = 60 / score.bpm;
    const stepSec = beatSec * 0.25; // 16th-note resolution
    const lookahead = 0.12;

    if (this.nextBeatTime < this.ctx.currentTime - 0.1) {
      this.nextBeatTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextBeatTime < this.ctx.currentTime + lookahead) {
      const bar = score.bars[this.curBar % score.bars.length];
      const stepBeat = this.curStep * 0.25;
      for (let i = 0; i < bar.length; i++) {
        const ev = bar[i];
        if (Math.abs(ev.beat - stepBeat) < 0.01) {
          this._triggerEvent(ev, this.nextBeatTime, beatSec, score);
        }
      }
      this.nextBeatTime += stepSec;
      this.curStep++;
      if (this.curStep >= 16) {
        this.curStep = 0;
        this.curBar = (this.curBar + 1) % score.bars.length;
      }
    }
  }

  _pitchRatio(score) {
    if (!score.detuneCents) return 1.0;
    return Math.pow(2, score.detuneCents / 1200);
  }

  _triggerEvent(ev, t, beatSec, score) {
    const dur = Math.max(0.05, ev.dur * beatSec);
    const vel = ev.vel ?? 0.6;
    const pMult = this._pitchRatio(score);
    const dSend = score.delaySend || 0;

    if (ev.inst === 'drum') {
      this._playDrum(ev.drum, t, vel, score.flutter ? 0.85 : 1.0, dSend);
      return;
    }

    const notes = Array.isArray(ev.note) ? ev.note : [ev.note];
    const perNoteVel = Array.isArray(ev.note) ? vel / Math.max(1.2, Math.sqrt(notes.length)) : vel;

    for (let i = 0; i < notes.length; i++) {
      const freq = midiToFreq(notes[i]) * pMult;
      const slideFreq = ev.slideFrom ? midiToFreq(ev.slideFrom) * pMult : null;
      this._playVoice(ev.inst, freq, t, dur, perNoteVel, dSend, Boolean(score.flutter), slideFreq, ev.pan || 0);
    }
  }

  _playVoice(inst, freq, t, dur, vel, delaySend, flutter, slideFrom = null, pan = 0) {
    const ctx = this.ctx;
    if (inst === 'powerGuitar') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'square';
      if (slideFrom) {
        o1.frequency.setValueAtTime(slideFrom, t);
        o1.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.07, dur * 0.3));
        o2.frequency.setValueAtTime(slideFrom * 1.004, t);
        o2.frequency.exponentialRampToValueAtTime(freq * 1.004, t + Math.min(0.07, dur * 0.3));
      } else {
        o1.frequency.setValueAtTime(freq, t);
        o2.frequency.setValueAtTime(freq * 1.004, t);
      }
      let shaper = null;
      if (typeof ctx.createWaveShaper === 'function') {
        shaper = ctx.createWaveShaper();
        shaper.curve = this.driveCurve;
        shaper.oversample = 'none';
      }
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2600, t);
      flt.Q.setValueAtTime(1.6, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.16, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.07);
      o1.connect(shaper || flt);
      o2.connect(shaper || flt);
      if (shaper) shaper.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.42, pan);
      this._autoClean(o1, o2, shaper, flt, g, ...extras);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.09); o2.stop(t + dur + 0.09);
      return;
    }

    if (inst === 'piano') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o2.type = 'sine';
      o3.type = 'sawtooth';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 2.0, t);
      o3.frequency.setValueAtTime(freq * 3.0, t);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.14, t);
      g3.gain.exponentialRampToValueAtTime(0.001, t + Math.min(dur, 0.12));
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(Math.min(4800, freq * 6), t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(900, freq * 2.2), t + Math.min(dur, 0.35));
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.24, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.14);
      o1.connect(flt); o2.connect(flt); o3.connect(g3); g3.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.55, pan);
      this._autoClean(o1, o2, o3, g3, flt, g, ...extras);
      o1.start(t); o2.start(t); o3.start(t);
      o1.stop(t + dur + 0.16); o2.stop(t + dur + 0.16); o3.stop(t + dur + 0.16);
      return;
    }

    if (inst === 'organ') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sine'; o2.type = 'sine'; o3.type = 'triangle';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 2.0, t);
      o3.frequency.setValueAtTime(freq * 3.0, t);
      lfo.frequency.setValueAtTime(5.6, t);
      lfoG.gain.setValueAtTime(vel * 0.04, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2200, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.18, t + 0.015);
      g.gain.setValueAtTime(vel * 0.15, t + Math.max(0.02, dur - 0.02));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.08);
      lfo.connect(lfoG); lfoG.connect(g.gain);
      o1.connect(flt); o2.connect(flt); o3.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.45, pan);
      this._autoClean(o1, o2, o3, lfo, lfoG, flt, g, ...extras);
      o1.start(t); o2.start(t); o3.start(t); lfo.start(t);
      o1.stop(t + dur + 0.10); o2.stop(t + dur + 0.10); o3.stop(t + dur + 0.10); lfo.stop(t + dur + 0.10);
      return;
    }

    if (inst === 'strings') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'triangle';
      o1.frequency.setValueAtTime(freq * 0.994, t);
      o2.frequency.setValueAtTime(freq * 1.006, t);
      o3.frequency.setValueAtTime(freq * 0.5, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1450, t);
      flt.frequency.linearRampToValueAtTime(2400, t + Math.min(0.45, dur * 0.4));
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.14, t + Math.min(0.22, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.22);
      o1.connect(flt); o2.connect(flt); o3.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.90, pan);
      this._autoClean(o1, o2, o3, flt, g, ...extras);
      o1.start(t); o2.start(t); o3.start(t);
      o1.stop(t + dur + 0.24); o2.stop(t + dur + 0.24); o3.stop(t + dur + 0.24);
      return;
    }

    if (inst === 'brassSection') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'sawtooth';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 1.007, t);
      o3.frequency.setValueAtTime(freq * 0.993, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(620, t);
      flt.frequency.linearRampToValueAtTime(3400, t + Math.min(0.048, dur * 0.28));
      flt.frequency.exponentialRampToValueAtTime(1250, t + dur + 0.08);
      flt.Q.setValueAtTime(2.6, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.19, t + 0.022);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.10);
      o1.connect(flt); o2.connect(flt); o3.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.80, pan);
      this._autoClean(o1, o2, o3, flt, g, ...extras);
      o1.start(t); o2.start(t); o3.start(t);
      o1.stop(t + dur + 0.12); o2.stop(t + dur + 0.12); o3.stop(t + dur + 0.12);
      return;
    }

    if (inst === 'tuba') {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      sub.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(140, t);
      flt.frequency.linearRampToValueAtTime(520, t + 0.045);
      flt.frequency.exponentialRampToValueAtTime(180, t + dur + 0.04);
      flt.Q.setValueAtTime(2.2, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.34, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.06);
      osc.connect(flt); sub.connect(flt); flt.connect(g);
      const extras = this._connectWithDelay(g, 0, pan);
      this._autoClean(osc, sub, flt, g, ...extras);
      osc.start(t); sub.start(t);
      osc.stop(t + dur + 0.08); sub.stop(t + dur + 0.08);
      return;
    }

    if (inst === 'bass' || inst === 'synthbass' || inst === 'slapbass') {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = inst === 'bass' ? 'triangle' : 'sawtooth';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);
      flt.type = 'lowpass';
      const cutTop = inst === 'synthbass' ? 1850 : inst === 'slapbass' ? 2200 : 880;
      const cutBot = inst === 'synthbass' ? 260 : 190;
      flt.frequency.setValueAtTime(cutTop, t);
      flt.frequency.exponentialRampToValueAtTime(cutBot, t + Math.min(dur, 0.22));
      flt.Q.setValueAtTime(inst === 'synthbass' ? 3.8 : 2.0, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.30, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);
      osc.connect(flt);
      sub.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, 0, pan);
      this._autoClean(osc, sub, flt, g, ...extras);
      osc.start(t); sub.start(t);
      osc.stop(t + dur + 0.06); sub.stop(t + dur + 0.06);
      return;
    }

    if (inst === 'brass') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.005, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(550, t);
      flt.frequency.linearRampToValueAtTime(2650, t + Math.min(0.06, dur * 0.3));
      flt.frequency.exponentialRampToValueAtTime(980, t + dur + 0.08);
      flt.Q.setValueAtTime(2.2, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.20, t + 0.032);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.10);
      osc1.connect(flt); osc2.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.85, pan);
      this._autoClean(osc1, osc2, flt, g, ...extras);
      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.12); osc2.stop(t + dur + 0.12);
      return;
    }

    if (inst === 'epiano' || inst === 'iceBell') {
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const g = ctx.createGain();
      carrier.type = 'sine';
      mod.type = inst === 'iceBell' ? 'triangle' : 'sine';
      carrier.frequency.setValueAtTime(freq, t);
      mod.frequency.setValueAtTime(freq * (inst === 'iceBell' ? 3.5 : 2.0), t);
      modGain.gain.setValueAtTime(freq * (inst === 'iceBell' ? 2.4 : 1.1), t);
      modGain.gain.exponentialRampToValueAtTime(1.0, t + Math.min(dur, inst === 'iceBell' ? 0.45 : 0.32));
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * (inst === 'iceBell' ? 0.18 : 0.24), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + (inst === 'iceBell' ? 0.35 : 0.16));
      if (flutter) {
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        lfo.frequency.setValueAtTime(3.2, t);
        lfoG.gain.setValueAtTime(freq * 0.006, t);
        lfo.connect(lfoG);
        lfoG.connect(carrier.frequency);
        lfo.start(t); lfo.stop(t + dur + 0.22);
      }
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(g);
      const extras = this._connectWithDelay(g, delaySend * (inst === 'iceBell' ? 1.1 : 0.65), pan);
      this._autoClean(carrier, mod, modGain, g, ...extras);
      carrier.start(t); mod.start(t);
      carrier.stop(t + dur + (inst === 'iceBell' ? 0.38 : 0.18));
      mod.stop(t + dur + (inst === 'iceBell' ? 0.38 : 0.18));
      return;
    }

    if (inst === 'guitar') {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(Math.min(3400, freq * 3.8), t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), t + Math.min(dur, 0.18));
      flt.Q.setValueAtTime(1.4, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.22, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.06);
      osc.connect(flt); flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.45, pan);
      this._autoClean(osc, flt, g, ...extras);
      osc.start(t); osc.stop(t + dur + 0.08);
      return;
    }

    if (inst === 'accordion') {
      // Rich 4-reed Russian bayan stack (-8 / 0 / +8 cents + lower octave body)
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const o4 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sawtooth'; o4.type = 'sawtooth';
      o1.frequency.setValueAtTime(freq * 0.995, t);
      o2.frequency.setValueAtTime(freq, t);
      o3.frequency.setValueAtTime(freq * 1.005, t);
      o4.frequency.setValueAtTime(freq * 0.5, t);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(Math.min(2800, Math.max(760, freq * 2.6)), t);
      flt.Q.setValueAtTime(1.1, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.17, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);
      o1.connect(flt); o2.connect(flt); o3.connect(flt); o4.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.5, pan);
      this._autoClean(o1, o2, o3, o4, flt, g, ...extras);
      o1.start(t); o2.start(t); o3.start(t); o4.start(t);
      o1.stop(t + dur + 0.07); o2.stop(t + dur + 0.07); o3.stop(t + dur + 0.07); o4.stop(t + dur + 0.07);
      return;
    }

    if (inst === 'harmonica' || inst === 'steppeFlute' || inst === 'vaporSax') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = inst === 'steppeFlute' ? 'triangle' : 'sawtooth';
      if (slideFrom) {
        osc.frequency.setValueAtTime(slideFrom, t);
        osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.075, dur * 0.28));
      } else {
        osc.frequency.setValueAtTime(freq, t);
      }
      lfo.frequency.setValueAtTime(inst === 'vaporSax' ? 4.2 : 6.0, t);
      lfoG.gain.setValueAtTime(freq * (inst === 'vaporSax' ? 0.011 : 0.010), t);
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);

      flt.type = inst === 'harmonica' ? 'bandpass' : 'lowpass';
      flt.frequency.setValueAtTime(
        inst === 'vaporSax' ? 1450 : inst === 'steppeFlute' ? 1950 : Math.min(3400, freq * 3.1),
        t
      );
      flt.Q.setValueAtTime(inst === 'harmonica' ? 2.8 : 1.6, t);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * (inst === 'vaporSax' ? 0.19 : 0.24), t + (inst === 'steppeFlute' ? 0.055 : 0.020));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.12);

      // Add subtle breath noise on flute & harmonica
      let breath = null;
      let bFlt = null;
      let bGain = null;
      if (this.noiseBuffer && (inst === 'harmonica' || inst === 'steppeFlute')) {
        breath = ctx.createBufferSource();
        breath.buffer = this.noiseBuffer;
        bFlt = ctx.createBiquadFilter();
        bFlt.type = 'bandpass';
        bFlt.frequency.setValueAtTime(Math.min(3600, freq * 2.5), t);
        bFlt.Q.setValueAtTime(2.0, t);
        bGain = ctx.createGain();
        bGain.gain.setValueAtTime(vel * 0.036, t);
        bGain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.06);
        breath.connect(bFlt); bFlt.connect(bGain); bGain.connect(g);
        breath.start(t); breath.stop(t + dur + 0.08);
      }

      osc.connect(flt); flt.connect(g);
      const sendExtras = this._connectWithDelay(g, delaySend * (inst === 'vaporSax' ? 1.25 : 0.85), pan);
      this._autoClean(osc, lfo, lfoG, flt, g, breath, bFlt, bGain, ...sendExtras);
      osc.start(t); lfo.start(t);
      osc.stop(t + dur + 0.14); lfo.stop(t + dur + 0.14);
      return;
    }

    if (inst === 'vaporPad') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(freq * 0.994, t);
      o2.frequency.setValueAtTime(freq * 1.006, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(flutter ? 820 : 1200, t);
      flt.frequency.linearRampToValueAtTime(flutter ? 520 : 780, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.16, t + Math.min(0.28, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.25);
      let lfo = null;
      let lfoG = null;
      if (flutter) {
        lfo = ctx.createOscillator();
        lfoG = ctx.createGain();
        lfo.frequency.setValueAtTime(2.6, t);
        lfoG.gain.setValueAtTime(freq * 0.007, t);
        lfo.connect(lfoG);
        lfoG.connect(o1.frequency);
        lfoG.connect(o2.frequency);
        lfo.start(t); lfo.stop(t + dur + 0.28);
      }
      o1.connect(flt); o2.connect(flt);
      flt.connect(g);
      const sendExtras = this._connectWithDelay(g, delaySend * 0.95, pan);
      this._autoClean(o1, o2, flt, g, lfo, lfoG, ...sendExtras);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.28); o2.stop(t + dur + 0.28);
      return;
    }

    // Default: sharp 80s sawlead
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 1.003, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(3400, t);
    flt.frequency.exponentialRampToValueAtTime(1200, t + Math.min(dur, 0.22));
    flt.Q.setValueAtTime(2.8, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vel * 0.19, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.06);
    osc.connect(flt); osc2.connect(flt);
    flt.connect(g);
    const sendExtras = this._connectWithDelay(g, delaySend * 0.8, pan);
    this._autoClean(osc, osc2, flt, g, ...sendExtras);
    osc.start(t); osc2.start(t);
    osc.stop(t + dur + 0.08); osc2.stop(t + dur + 0.08);
  }

  _playDrum(type, t, vel, pScale = 1.0, delaySend = 0) {
    const ctx = this.ctx;
    if (type === 'kick') {
      const osc = ctx.createOscillator();
      const click = ctx.createOscillator();
      const g = ctx.createGain();
      const cg = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165 * pScale, t);
      osc.frequency.exponentialRampToValueAtTime(44 * pScale, t + 0.11);
      g.gain.setValueAtTime(vel * 0.46, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      click.type = 'triangle';
      click.frequency.setValueAtTime(920 * pScale, t);
      click.frequency.exponentialRampToValueAtTime(130 * pScale, t + 0.018);
      cg.gain.setValueAtTime(vel * 0.24, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      osc.connect(g); g.connect(this.bus);
      click.connect(cg); cg.connect(this.bus);
      this._autoClean(osc, click, g, cg);
      osc.start(t); click.start(t);
      osc.stop(t + 0.18); click.stop(t + 0.028);
      return;
    }

    if (type === 'tomH' || type === 'tomM' || type === 'tomL') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const base = (type === 'tomH' ? 245 : type === 'tomM' ? 168 : 114) * pScale;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.42, t + 0.18);
      g.gain.setValueAtTime(vel * 0.34, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.45, type === 'tomH' ? -0.25 : type === 'tomL' ? 0.25 : 0);
      this._autoClean(osc, g, ...extras);
      osc.start(t); osc.stop(t + 0.24);
      return;
    }

    if (type === 'rim') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780 * pScale, t);
      osc.frequency.exponentialRampToValueAtTime(340 * pScale, t + 0.028);
      g.gain.setValueAtTime(vel * 0.30, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      osc.connect(g); g.connect(this.bus);
      this._autoClean(osc, g);
      osc.start(t); osc.stop(t + 0.05);
      return;
    }

    if (!this.noiseBuffer) return;

    if (type === 'snare' || type === 'gatedSnare' || type === 'clap') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = type === 'clap' ? 'bandpass' : 'highpass';
      flt.frequency.setValueAtTime(type === 'clap' ? 1500 : 1200, t);
      const g = ctx.createGain();
      const len = type === 'gatedSnare' ? 0.30 : type === 'clap' ? 0.11 : 0.16;
      g.gain.setValueAtTime(vel * 0.26, t);
      if (type === 'gatedSnare') {
        g.gain.setValueAtTime(vel * 0.22, t + 0.20);
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
      } else {
        g.gain.exponentialRampToValueAtTime(0.001, t + len);
      }
      // Pitched shell body for crisp punchy radio snare!
      let body = null;
      let bg = null;
      if (type === 'snare') {
        body = ctx.createOscillator();
        body.type = 'triangle';
        body.frequency.setValueAtTime(205 * pScale, t);
        body.frequency.exponentialRampToValueAtTime(140 * pScale, t + 0.08);
        bg = ctx.createGain();
        bg.gain.setValueAtTime(vel * 0.22, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        body.connect(bg); bg.connect(this.bus);
        body.start(t); body.stop(t + 0.11);
      }
      src.connect(flt); flt.connect(g);
      const extras = this._connectWithDelay(g, type === 'gatedSnare' ? 0.45 : delaySend * 0.45, 0);
      this._autoClean(src, flt, g, body, bg, ...extras);
      src.start(t); src.stop(t + len + 0.03);
      return;
    }

    if (type === 'tamb' || type === 'shaker' || type === 'ride') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = type === 'shaker' ? 'bandpass' : 'highpass';
      flt.frequency.setValueAtTime(type === 'tamb' ? 7600 : type === 'ride' ? 5400 : 4800, t);
      if (type === 'shaker') flt.Q.setValueAtTime(2.2, t);
      const g = ctx.createGain();
      const len = type === 'ride' ? 0.34 : type === 'tamb' ? 0.085 : 0.042;
      g.gain.setValueAtTime(vel * (type === 'ride' ? 0.12 : 0.11), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(flt); flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.25, type === 'tamb' ? 0.32 : type === 'ride' ? -0.35 : 0.22);
      this._autoClean(src, flt, g, ...extras);
      src.start(t); src.stop(t + len + 0.02);
      return;
    }

    if (type === 'hhc' || type === 'hho' || type === 'crash') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.setValueAtTime(type === 'crash' ? 4200 : 6200, t);
      const g = ctx.createGain();
      const len = type === 'crash' ? 0.65 : type === 'hho' ? 0.18 : 0.045;
      g.gain.setValueAtTime(vel * (type === 'crash' ? 0.18 : 0.11), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(flt); flt.connect(g); g.connect(this.bus);
      this._autoClean(src, flt, g);
      src.start(t); src.stop(t + len + 0.02);
    }
  }
}

export function validateAllScores() {
  const results = {};
  for (const [id, fn] of Object.entries(SCORE_BUILDERS)) {
    const score = fn();
    let eventCount = 0;
    let bad = 0;
    for (const bar of score.bars) {
      for (const ev of bar) {
        eventCount++;
        if (ev.inst !== 'drum') {
          const notes = Array.isArray(ev.note) ? ev.note : [ev.note];
          for (const m of notes) {
            const f = midiToFreq(m) * (score.detuneCents ? Math.pow(2, score.detuneCents / 1200) : 1);
            if (!Number.isFinite(f) || f < 20 || f > 20000) bad++;
          }
        }
        if (!Number.isFinite(ev.dur) || ev.dur <= 0) bad++;
      }
    }
    results[id] = { bpm: score.bpm, bars: score.bars.length, events: eventCount, bad };
  }
  return results;
}
