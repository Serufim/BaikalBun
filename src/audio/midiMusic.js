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
  retrowave: 'NEON',
  vaporwave: 'VAPOR',
};

export const TRACK_SHORT_LABELS = {
  IRKUTSK: 'ИРК',
  BOKHAN: 'БОХ',
  BAIKAL: 'БЙК',
  OLKHON: 'ОЛХ',
  ICE: 'ЛЁД',
  NEON: 'NEON',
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

// 1. IRKUTSK — «F# PHONK OVERDRIVE» (original aggressive drift/gym phonk, 138 BPM, 40 bars!)
// F# Phrygian menace: distorted sliding 808s, syncopated phonkKick stomp, 16th trap hats,
// screaming octave-doubled 808 cowbell lead, palm-muted powerGuitar chugs & brass stabs.
function buildIrkutskScore() {
  const sb = makeScoreBuilder();

  const Fsm  = ch(['F#3', 'A3', 'C#4']);
  const Gmaj = ch(['G3', 'B3', 'D4']);
  const Dm   = ch(['D3', 'F3', 'A3']);
  const Cs7  = ch(['C#3', 'F3', 'G#3', 'B3']);
  const Bm   = ch(['B2', 'D3', 'F#3']);

  const dropChords = [
    [Fsm, 'F#1', 'F#2'],
    [Gmaj, 'G1', 'G2'],
    [Dm, 'D1', 'D2'],
    [Cs7, 'C#1', 'C#2'],
  ];
  const verseChords = [
    [Fsm, 'F#1', 'A1'],
    [Bm, 'B1', 'B2'],
    [Gmaj, 'G1', 'D2'],
    [Cs7, 'C#1', 'G#1'],
  ];
  const finalChords = [
    [Fsm, 'F#1', 'F#2'],
    [Dm, 'D1', 'D2'],
    [Bm, 'B1', 'B2'],
    [Cs7, 'C#1', 'C#2'],
  ];

  // 16-step 808 cowbell hooks (4-bar phrases, F# Phrygian)
  const hookPatterns = [
    [[0,'F#5',.22],[.25,'F#5',.18],[.5,'G5',.22],[.75,'F#5',.18],[1,'C#5',.28],[1.25,'F#5',.18],[1.5,'A5',.28],[1.75,'G5',.18],[2,'F#5',.22],[2.25,'E5',.18],[2.5,'F#5',.22],[2.75,'C#5',.22],[3,'G5',.28],[3.25,'F#5',.18],[3.5,'D5',.28],[3.75,'C#5',.22]],
    [[0,'G5',.22],[.25,'G5',.18],[.5,'A5',.22],[.75,'G5',.18],[1,'D5',.28],[1.25,'G5',.18],[1.5,'B5',.28],[1.75,'A5',.18],[2,'G5',.22],[2.25,'F#5',.18],[2.5,'G5',.22],[2.75,'D5',.22],[3,'A5',.28],[3.25,'G5',.18],[3.5,'F#5',.28],[3.75,'E5',.22]],
    [[0,'F#5',.22],[.25,'F#5',.18],[.5,'A5',.22],[.75,'F#5',.18],[1,'C#5',.28],[1.25,'D5',.22],[1.5,'F#5',.28],[1.75,'A5',.22],[2,'B5',.30],[2.25,'A5',.18],[2.5,'G5',.22],[2.75,'F#5',.22],[3,'E5',.28],[3.25,'C#5',.22],[3.5,'D5',.28],[3.75,'E5',.22]],
    [[0,'C#5',.22],[.25,'F5',.22],[.5,'G#5',.28],[.75,'G5',.22],[1,'F#5',.28],[1.25,'F5',.22],[1.5,'C#5',.28],[1.75,'D5',.22],[2,'F#5',.22],[2.25,'G5',.22],[2.5,'A5',.28],[2.75,'G5',.18],[3,'F#5',.18],[3.25,'G5',.18],[3.5,'A5',.28],[3.75,'C#6',.30]],
  ];

  const versePatterns = [
    [[0,'F#4',.28],[.75,'A4',.28],[1.5,'G4',.28],[2.25,'F#4',.28],[2.75,'C#5',.35],[3.25,'B4',.28],[3.75,'A4',.25]],
    [[0,'A4',.28],[.5,'B4',.28],[1,'C#5',.35],[1.75,'A4',.28],[2.5,'G4',.28],[3,'F#4',.35],[3.5,'E4',.28]],
    [[0,'B4',.28],[.75,'D5',.28],[1.5,'C#5',.28],[2,'B4',.28],[2.5,'A4',.28],[3.25,'G4',.35],[3.75,'F#4',.25]],
    [[0,'C#5',.28],[.5,'F5',.28],[1,'G5',.35],[1.5,'F#5',.28],[2,'C#5',.28],[2.5,'G5',.28],[3,'A5',.35],[3.5,'C#6',.35]],
  ];

  const finalPatterns = [
    [[0,'F#5',.22],[.25,'F#5',.18],[.5,'G5',.22],[.75,'F#5',.18],[1,'C#5',.28],[1.25,'F#5',.18],[1.5,'A5',.28],[1.75,'G5',.18],[2,'F#5',.22],[2.25,'E5',.18],[2.5,'F#5',.22],[2.75,'C#5',.22],[3,'G5',.28],[3.25,'F#5',.18],[3.5,'D5',.28],[3.75,'C#5',.22]],
    [[0,'D5',.22],[.25,'D5',.18],[.5,'F5',.22],[.75,'E5',.18],[1,'D5',.28],[1.25,'A4',.18],[1.5,'D5',.28],[1.75,'F5',.22],[2,'A5',.28],[2.25,'G5',.18],[2.5,'F5',.22],[2.75,'E5',.22],[3,'D5',.28],[3.25,'C#5',.22],[3.5,'D5',.28],[3.75,'F5',.22]],
    [[0,'B4',.22],[.25,'B4',.18],[.5,'D5',.22],[.75,'B4',.18],[1,'F#5',.28],[1.25,'D5',.18],[1.5,'B4',.28],[1.75,'D5',.22],[2,'F#5',.28],[2.25,'E5',.18],[2.5,'D5',.22],[2.75,'C#5',.22],[3,'B4',.28],[3.25,'C#5',.22],[3.5,'D5',.28],[3.75,'F#5',.22]],
    [[0,'C#5',.22],[.25,'F5',.22],[.5,'G#5',.28],[.75,'G5',.22],[1,'F#5',.28],[1.25,'F5',.22],[1.5,'C#5',.28],[1.75,'D5',.22],[2,'F#5',.22],[2.25,'G5',.22],[2.5,'A5',.28],[2.75,'G5',.18],[3,'F#5',.18],[3.25,'G5',.18],[3.5,'A5',.28],[3.75,'C#6',.30]],
  ];

  const addPhonkBassDrop = (b, rootName, octName, idx, intense = false) => {
    const r = n(rootName), o = n(octName);
    b.ev(0, 'sub808', r, 0.55, 0.98);
    b.ev(0.75, 'sub808', o, 0.28, 0.88, { slideFrom: r });
    b.ev(1.25, 'sub808', r, 0.25, 0.82, { slideFrom: o });
    b.ev(1.5, 'sub808', r, 0.32, 0.88);
    b.ev(2.0, 'sub808', o, intense ? 0.5 : 0.44, 0.95, { slideFrom: r });
    b.ev(2.75, 'sub808', r, 0.28, 0.86, { slideFrom: o });
    if (intense) {
      b.ev(3.0, 'sub808', r, 0.22, 0.82);
      b.ev(3.25, 'sub808', idx === 3 ? n('G1') : r + 1, 0.35, 0.88, { slideFrom: r });
      b.ev(3.75, 'sub808', o, 0.2, 0.76, { slideFrom: r });
    } else {
      b.ev(3.25, 'sub808', idx === 3 ? n('G1') : r + 3, 0.6, 0.82, { slideFrom: r });
    }
  };

  const addPhonkBassVerse = (b, rootName, altName, idx) => {
    const r = n(rootName), alt = n(altName);
    b.ev(0, 'sub808', r, 0.66, 0.90);
    b.ev(0.75, 'sub808', r, 0.5, 0.84);
    b.ev(1.5, 'sub808', alt, 0.58, 0.84, { slideFrom: r });
    b.ev(2.0, 'sub808', r, 0.35, 0.86);
    b.ev(2.5, 'sub808', r, 0.62, 0.90);
    b.ev(3.25, 'sub808', r + 12, 0.5, 0.78, { slideFrom: r });
    if (idx % 2 === 1) b.ev(3.75, 'sub808', alt, 0.22, 0.76, { slideFrom: r });
  };

  const addChugRiff = (b, rootName, style = 'normal') => {
    const g = n(rootName) + 12;
    const riffs = {
      light: [[0, 0.26], [2.0, 0.24], [3.0, 0.24]],
      normal: [[0, 0.26], [0.75, 0.22], [1.5, 0.24], [2.0, 0.26], [2.5, 0.24], [3.25, 0.24]],
      verse: [[0, 0.26], [0.5, 0.2], [0.75, 0.22], [1.5, 0.24], [2.0, 0.26], [2.25, 0.2], [2.5, 0.24], [3.25, 0.26], [3.75, 0.22]],
      heavy: [[0, 0.28], [0.25, 0.2], [0.5, 0.24], [0.75, 0.22], [1.0, 0.24], [1.5, 0.24], [1.75, 0.2], [2.0, 0.26], [2.25, 0.22], [2.5, 0.24], [3.0, 0.26], [3.25, 0.22], [3.5, 0.24], [3.75, 0.24]],
    };
    const hits = riffs[style] || riffs.normal;
    const vel = style === 'heavy' ? 0.34 : 0.30;
    hits.forEach(([bt, dur], i) => {
      b.ev(bt, 'powerGuitar', [g, g + 7], dur, vel, { pan: i % 2 === 0 ? -0.36 : 0.36 });
    });
  };

  const addPhonkDrums = (b, opts = {}) => {
    const { mode = 'drop', energy = 0.95, fill = false } = opts;
    if (mode === 'intro') {
      for (let s = 0; s < 16; s++) {
        const bt = s * 0.25;
        b.drum(bt, bt === 1.5 || bt === 3.5 ? 'hho' : 'hhc', (s % 4 === 0 ? 0.28 : 0.15) * energy);
      }
      b.drum(0, 'phonkKick', 0.70 * energy);
      b.drum(2, 'phonkKick', 0.62 * energy);
      b.drum(1, 'rim', 0.42 * energy);
      b.drum(3, 'rim', 0.46 * energy);
      if (fill) {
        for (let s = 0; s < 8; s++) b.drum(2.0 + s * 0.25, 'trapSnare', (0.4 + s * 0.08) * energy);
      }
      return;
    }
    if (mode === 'riser') {
      b.drum(0, 'phonkKick', 0.95 * energy);
      b.drum(1, 'phonkKick', 0.82 * energy);
      b.drum(2, 'phonkKick', 0.95 * energy);
      b.drum(3, 'phonkKick', 0.90 * energy);
      for (let s = 0; s < 8; s++) b.drum(s * 0.5, 'trapSnare', (0.36 + s * 0.05) * energy);
      for (let s = 0; s < 16; s++) b.drum(s * 0.25, s % 4 === 2 ? 'hho' : 'hhc', (0.12 + s * 0.008) * energy);
      if (fill) {
        for (let s = 0; s < 8; s++) b.drum(2.0 + s * 0.25, 'trapSnare', (0.68 + s * 0.035) * energy);
        b.drum(3.0, 'tomH', 0.78 * energy);
        b.drum(3.25, 'tomM', 0.84 * energy);
        b.drum(3.5, 'tomL', 0.90 * energy);
      }
      return;
    }

    // Drop / verse / super / final phonk stomp
    b.drum(0, 'phonkKick', 1.0 * energy);
    b.drum(0.75, 'phonkKick', 0.88 * energy);
    b.drum(1.5, 'phonkKick', (mode === 'verse' ? 0.64 : 0.72) * energy);
    b.drum(2.5, 'phonkKick', 0.94 * energy);
    if (mode === 'super' || mode === 'final') {
      b.drum(1.75, 'phonkKick', 0.58 * energy);
      b.drum(3.25, 'phonkKick', 0.78 * energy);
    } else if (mode === 'drop' && fill) {
      b.drum(3.25, 'phonkKick', 0.76 * energy);
    }

    b.drum(1, 'trapSnare', 0.94 * energy);
    b.drum(1, 'clap', 0.55 * energy);
    b.drum(3, 'trapSnare', 0.98 * energy);
    b.drum(3, 'clap', 0.58 * energy);
    b.drum(3.5, 'trapSnare', 0.45 * energy);
    if (mode === 'super' || mode === 'final') {
      b.drum(1.75, 'trapSnare', 0.38 * energy);
      b.drum(2.75, 'trapSnare', 0.42 * energy);
    }

    for (let s = 0; s < 16; s++) {
      const bt = s * 0.25;
      if (bt === 1.5 || bt === 3.5) {
        b.drum(bt, 'hho', 0.30 * energy);
      } else {
        b.drum(bt, 'hhc', (s % 2 === 0 ? 0.28 : 0.17) * energy);
      }
    }
    if (mode === 'super' || mode === 'final') {
      for (let s = 0; s < 8; s++) b.drum(s * 0.5, 'ride', 0.12 * energy);
    }
    if (fill) {
      b.drum(2.75, 'trapSnare', 0.66 * energy);
      b.drum(3.0, 'tomH', 0.78 * energy);
      b.drum(3.25, 'tomM', 0.84 * energy);
      b.drum(3.5, 'tomL', 0.90 * energy);
      b.drum(3.75, 'trapSnare', 0.96 * energy);
    }
  };

  const addStab = (b, crd, beat = 0, dur = 0.36, vel = 0.3) => {
    b.ev(beat, 'brassSection', crd.map((m) => m + 12), dur, vel, { pan: -0.24 });
    b.ev(beat, 'brass', crd.map((m) => m + 24), dur * 0.8, vel * 0.52, { pan: 0.24 });
  };

  // ── INTRO (4 bars): haunted phonk pads, dark cowbell fragments, creeping 808
  dropChords.forEach(([crd, sub, oct], idx) => {
    sb.bar((b) => {
      b.ev(0, 'phonkPad', crd, 3.85, 0.32, { pan: 0 });
      b.ev(0, 'phonkPad', crd.map((m) => m + 12), 3.85, 0.18, { pan: -0.22 });
      const notes = hookPatterns[idx].slice(0, idx === 2 ? 8 : 6);
      notes.forEach(([bt, nt, dr]) => {
        b.ev(bt, 'cowbell', n(nt), dr, 0.34 + idx * 0.05, { pan: idx % 2 === 0 ? -0.16 : 0.16 });
      });
      const r = n(sub), o = n(oct);
      b.ev(0, 'sub808', r, 1.2, 0.58);
      b.ev(1.5, 'sub808', o, 0.5, 0.50, { slideFrom: r });
      b.ev(2.5, 'sub808', r, 0.8, 0.55, { slideFrom: o });
      addPhonkDrums(b, { mode: 'intro', energy: 0.78 + idx * 0.06, fill: idx === 3 });
      if (idx === 3) addStab(b, crd, 0, 0.34, 0.28);
    });
  });

  // ── DROP A (8 bars): relentless drift phonk hook
  for (let rep = 0; rep < 2; rep++) {
    dropChords.forEach(([crd, sub, oct], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', rep === 1 ? 0.74 : 0.64);
        b.ev(0, 'phonkPad', crd, 3.85, rep === 1 ? 0.24 : 0.21, { pan: -0.18 });
        b.ev(0, 'phonkPad', crd.map((m) => m + 12), 3.85, 0.12, { pan: 0.2 });
        addPhonkBassDrop(b, sub, oct, idx, false);
        hookPatterns[idx].forEach(([bt, nt, dr]) => {
          const m = n(nt);
          b.ev(bt, 'cowbell', rep === 1 ? [m, m + 12] : m, dr, rep === 1 ? 0.66 : 0.72, {
            pan: bt % 1 === 0 ? -0.18 : 0.18,
          });
        });
        if (rep === 1 && (idx === 0 || idx === 2)) {
          b.ev(0, 'brassSection', crd.map((m) => m + 12), 0.42, 0.36, { pan: 0.28 });
          if (idx === 2) b.ev(2.5, 'brassSection', crd.map((m) => m + 12), 0.36, 0.34, { pan: -0.28 });
        }
        addChugRiff(b, sub, rep === 1 ? 'normal' : 'light');
        addPhonkDrums(b, { mode: 'drop', energy: 0.93 + rep * 0.04, fill: idx === 3 });
      });
    });
  }

  // ── VERSE (8 bars): switch-up swagger, guitar chugs & counter cowbell
  for (let rep = 0; rep < 2; rep++) {
    verseChords.forEach(([crd, sub, alt], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', rep === 1 ? 0.66 : 0.58);
        b.ev(0, 'phonkPad', crd, 3.85, 0.22, { pan: 0.16 });
        b.ev(0, 'phonkPad', crd.map((m) => m + 12), 3.85, 0.12, { pan: -0.16 });
        addPhonkBassVerse(b, sub, alt, idx);
        b.ev(0, 'brassSection', crd.map((m) => m + 12), 0.34, 0.36, { pan: -0.3 });
        if (idx === 1 || idx === 3) b.ev(2.5, 'brassSection', crd.map((m) => m + 12), 0.3, 0.38, { pan: 0.3 });
        addChugRiff(b, sub, 'verse');
        versePatterns[idx].forEach(([bt, nt, dr]) => {
          b.ev(bt, 'cowbell', n(nt) + (rep === 1 ? 12 : 0), dr, rep === 1 ? 0.62 : 0.56, {
            pan: bt % 1 === 0 ? -0.12 : 0.12,
          });
        });
        addPhonkDrums(b, { mode: 'verse', energy: 0.9 + rep * 0.05, fill: idx === 3 });
      });
    });
  }

  // ── RISER / BREAKDOWN (4 bars): tension build into the super drop
  const riserChords = [
    [Dm,  'D1',  'D2',  ['D5', 'F5', 'A5', 'D6']],
    [Cs7, 'C#1', 'C#2', ['C#5', 'F5', 'G#5', 'C#6']],
    [Fsm, 'F#1', 'F#2', ['F#5', 'A5', 'C#6', 'F#6']],
    [Cs7, 'C#1', 'C#2', ['C#5', 'F5', 'G#5', 'C#6']],
  ];
  riserChords.forEach(([crd, sub, oct, arpNotes], idx) => {
    sb.bar((b) => {
      b.ev(0, 'phonkPad', crd, 3.9, 0.34, { pan: -0.15 });
      b.ev(0, 'phonkPad', crd.map((m) => m + 12), 3.9, 0.22, { pan: 0.22 });
      const step = idx < 2 ? 0.5 : 0.25;
      const count = idx < 2 ? 8 : 16;
      for (let s = 0; s < count; s++) {
        b.ev(s * step, 'cowbell', n(arpNotes[s % 4]), idx < 2 ? 0.32 : 0.30, 0.38 + s * 0.015, {
          pan: s % 2 === 0 ? -0.35 : 0.35,
        });
      }
      const r = n(sub), o = n(oct);
      if (idx < 2) {
        b.ev(0, 'sub808', r, 1.4, 0.78);
        b.ev(2.5, 'sub808', o, 0.5, 0.72, { slideFrom: r });
      } else {
        b.ev(0, 'sub808', r, 0.55, 0.88);
        b.ev(1.0, 'sub808', r, 0.5, 0.84);
        b.ev(2.0, 'sub808', o, 0.5, 0.88, { slideFrom: r });
        b.ev(3.0, 'sub808', r, 0.55, 0.9, { slideFrom: o });
        b.ev(0, 'brassSection', crd.map((m) => m + 12), 0.5, 0.36, { pan: 0 });
        b.ev(2.0, 'brassSection', crd.map((m) => m + 12), 0.5, 0.42, { pan: 0 });
      }
      addPhonkDrums(b, { mode: 'riser', energy: 0.86 + idx * 0.05, fill: idx === 3 });
      if (idx === 3) b.drum(0, 'crash', 0.62);
    });
  });

  // ── SUPER DROP B (8 bars): full-throttle octave cowbell attack
  for (let rep = 0; rep < 2; rep++) {
    dropChords.forEach(([crd, sub, oct], idx) => {
      sb.bar((b) => {
        if (idx === 0 || idx === 2) b.drum(0, 'crash', 0.84);
        b.ev(0, 'phonkPad', crd, 3.85, 0.26, { pan: -0.2 });
        b.ev(0, 'phonkPad', crd.map((m) => m + 12), 3.85, 0.17, { pan: 0.2 });
        addPhonkBassDrop(b, sub, oct, idx, true);
        hookPatterns[idx].forEach(([bt, nt, dr], ni) => {
          const m = n(nt);
          b.ev(bt, 'cowbell', [m, m + 12], dr, 0.68, { pan: bt % 1 === 0 ? -0.2 : 0.2 });
          if (rep === 1 && ni % 4 === 0) b.ev(bt, 'brass', m - 12, dr * 0.85, 0.28, { pan: ni % 8 === 0 ? 0.28 : -0.28 });
        });
        b.ev(0, 'brassSection', crd.map((m) => m + 12), 0.4, 0.40, { pan: 0.28 });
        b.ev(2.5, 'brassSection', crd.map((m) => m + 12), 0.36, 0.38, { pan: -0.28 });
        addChugRiff(b, sub, 'heavy');
        addPhonkDrums(b, { mode: 'super', energy: 1.02 + rep * 0.02, fill: idx === 3 });
      });
    });
  }

  // ── FINAL DROP C (8 bars): new frantic cowbell hook & climactic overload
  for (let rep = 0; rep < 2; rep++) {
    finalChords.forEach(([crd, sub, oct], idx) => {
      sb.bar((b) => {
        if (idx === 0) b.drum(0, 'crash', 0.86);
        b.ev(0, 'phonkPad', crd, 3.85, 0.27, { pan: 0.18 });
        b.ev(0, 'phonkPad', crd.map((m) => m + 12), 3.85, 0.18, { pan: -0.18 });
        addPhonkBassDrop(b, sub, oct, idx, true);
        finalPatterns[idx].forEach(([bt, nt, dr], ni) => {
          const m = n(nt);
          b.ev(bt, 'cowbell', [m, m + 12], dr, 0.70, { pan: bt % 1 === 0 ? -0.2 : 0.2 });
          if (rep === 1 && ni % 4 === 0) b.ev(bt, 'brass', m - 12, dr * 0.85, 0.30, { pan: ni % 8 === 0 ? 0.28 : -0.28 });
        });
        b.ev(0, 'brassSection', crd.map((m) => m + 12), 0.38, 0.40, { pan: -0.3 });
        if (idx === 1 || idx === 3) b.ev(2.5, 'brassSection', crd.map((m) => m + 12), 0.34, 0.38, { pan: 0.3 });
        addChugRiff(b, sub, 'heavy');
        addPhonkDrums(b, { mode: 'final', energy: 1.04 + rep * 0.02, fill: idx === 3 });
      });
    });
  }

  return { bpm: 138, delaySend: 0.22, bars: sb.build() };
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

// 6. RETROWAVE — «NEON HIGHWAY» (original synthwave/outrun drive, A minor, 122 BPM, 40 bars!)
// Composed for BAIKAL RUN: four-on-the-floor outrun drums, 16th pulse bass, soaring lead,
// glassy arpeggios, lush string pads, brass stabs, breakdown build & full-throttle climax.
function buildNeonDriveScore() {
  const sb = makeScoreBuilder();

  const CH = {
    Am: ch(['A3', 'C4', 'E4']),
    F:  ch(['F3', 'A3', 'C4']),
    C:  ch(['G3', 'C4', 'E4']),
    G:  ch(['G3', 'B3', 'D4']),
    Dm: ch(['D3', 'F3', 'A3']),
    E7: ch(['E3', 'G#3', 'B3', 'D4']),
  };

  const addPad = (b, chord, vel = 0.22) => {
    b.ev(0, 'strings', CH[chord], 3.85, vel, { pan: -0.28 });
    b.ev(0, 'strings', CH[chord].map((m) => m + 12), 3.85, vel * 0.52, { pan: 0.28 });
  };

  const addArp = (b, chord, vel = 0.25) => {
    const crd = CH[chord];
    const tones = crd.length >= 4
      ? crd.slice(0, 4).map((m) => m + 12)
      : [crd[0] + 12, crd[1] + 12, crd[2] + 12, crd[0] + 24];
    const seq = [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 2, 3, 2, 1];
    for (let s = 0; s < 16; s++) {
      const accent = s % 4 === 0 ? 1.15 : (s % 2 === 0 ? 1.0 : 0.8);
      b.ev(s * 0.25, 'sawlead', tones[seq[s]], 0.18, vel * accent, { pan: s % 2 === 0 ? -0.38 : 0.38 });
    }
  };

  const addBass = (b, rootName, drive = true, velScale = 1) => {
    const r = n(rootName);
    const pat = drive
      ? [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 7, 12]
      : [0, 0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 7, 12, 7];
    for (let s = 0; s < 16; s++) {
      const vel = (s % 4 === 0 ? 0.86 : s % 4 === 2 ? 0.72 : 0.60) * velScale;
      b.ev(s * 0.25, 'synthbass', r + pat[s], 0.16, vel);
    }
  };

  const addOutrunDrums = (b, opts = {}) => {
    const { energy = 0.92, four = true, snare = true, hats = true, ride = false, fill = false } = opts;
    b.drum(0, 'kick', 0.95 * energy);
    if (four) {
      b.drum(1, 'kick', 0.86 * energy);
      b.drum(2, 'kick', 0.93 * energy);
      b.drum(3, 'kick', 0.86 * energy);
    } else {
      b.drum(2.0, 'kick', 0.84 * energy);
      b.drum(2.75, 'kick', 0.54 * energy);
    }
    if (snare) {
      b.drum(1, 'snare', 0.86 * energy);
      b.drum(1, 'clap', 0.32 * energy);
      b.drum(3, 'snare', 0.90 * energy);
      b.drum(3, 'clap', 0.34 * energy);
    }
    if (hats) {
      for (let s = 0; s < 16; s++) {
        const bt = s * 0.25;
        if (s % 4 === 2) b.drum(bt, 'hho', 0.25 * energy);
        else if (s % 2 === 0) b.drum(bt, 'hhc', 0.21 * energy);
        else b.drum(bt, 'hhc', 0.12 * energy);
      }
    }
    if (ride) {
      for (let s = 0; s < 8; s++) b.drum(s * 0.5, 'ride', 0.15 * energy);
    }
    if (fill) {
      b.drum(2.5, 'snare', 0.70);
      b.drum(2.75, 'snare', 0.78);
      b.drum(3.0, 'tomH', 0.82);
      b.drum(3.25, 'tomM', 0.86);
      b.drum(3.5, 'tomL', 0.90);
      b.drum(3.75, 'snare', 0.94);
    }
  };

  const addLead = (b, mel, opts = {}) => {
    const { vel = 0.56, double = false, brassCounter = false, bell = false, inst = 'sawlead' } = opts;
    mel.forEach(([bt, nt, dr], i) => {
      const m = n(nt);
      b.ev(bt, inst, m, dr, vel, { pan: i % 2 === 0 ? -0.08 : 0.08 });
      if (double) b.ev(bt, 'sawlead', m + 12, dr * 0.85, vel * 0.34, { pan: i % 2 === 0 ? 0.18 : -0.18 });
      if (brassCounter) b.ev(bt, 'brass', m - 12, dr * 0.9, vel * 0.40, { pan: i % 2 === 0 ? 0.22 : -0.22 });
      if (bell && i % 2 === 0) b.ev(bt + 0.25, 'iceBell', m + 12, dr * 1.2, 0.14, { pan: i % 2 === 0 ? 0.30 : -0.30 });
    });
  };

  const addStab = (b, chord, beat = 0, dur = 0.36, vel = 0.30) => {
    const crd = CH[chord];
    b.ev(beat, 'brassSection', crd.map((m) => m + 12), dur, vel, { pan: -0.24 });
    b.ev(beat, 'brass', crd.map((m) => m + 24), dur * 0.8, vel * 0.52, { pan: 0.24 });
  };

  // ── Theme A: 8-bar main drive melody (Am – F – C – G | Am – F – G – E7)
  const secA = [
    { chord: 'Am', root: 'A2', mel: [[0, 'A4', 0.5], [0.5, 'C5', 0.5], [1, 'E5', 0.75], [1.75, 'D5', 0.25], [2, 'C5', 0.5], [2.5, 'E5', 1.25]] },
    { chord: 'F',  root: 'F2', mel: [[0, 'F5', 0.5], [0.5, 'E5', 0.25], [0.75, 'C5', 0.75], [1.5, 'A4', 0.5], [2, 'C5', 0.5], [2.5, 'E5', 1.25]] },
    { chord: 'C',  root: 'C2', mel: [[0, 'G5', 0.5], [0.5, 'E5', 0.5], [1, 'D5', 0.5], [1.5, 'E5', 0.75], [2, 'G5', 0.5], [2.5, 'C6', 1.0]] },
    { chord: 'G',  root: 'G2', mel: [[0, 'B5', 0.75], [0.75, 'A5', 0.25], [1, 'G5', 0.5], [1.5, 'D5', 0.75], [2, 'E5', 0.5], [2.5, 'G5', 1.0]] },
    { chord: 'Am', root: 'A2', mel: [[0, 'A5', 0.5], [0.5, 'C6', 0.5], [1, 'B5', 0.25], [1.25, 'A5', 0.75], [2, 'E5', 0.5], [2.5, 'G5', 0.5], [3, 'A5', 0.75]] },
    { chord: 'F',  root: 'F2', mel: [[0, 'C6', 0.5], [0.5, 'A5', 0.5], [1, 'F5', 0.75], [1.75, 'G5', 0.25], [2, 'A5', 0.5], [2.5, 'C6', 1.0]] },
    { chord: 'G',  root: 'G2', mel: [[0, 'B5', 0.5], [0.5, 'D6', 0.5], [1, 'C6', 0.25], [1.25, 'B5', 0.5], [1.75, 'A5', 0.25], [2, 'G5', 0.75], [3, 'B5', 0.75]] },
    { chord: 'E7', root: 'E2', mel: [[0, 'E5', 0.5], [0.5, 'G#5', 0.5], [1, 'B5', 0.75], [1.75, 'A5', 0.25], [2, 'G#5', 0.5], [2.5, 'E5', 0.5], [3, 'B4', 0.85]] },
  ];

  // ── Theme B: 8-bar uplifting soar (F – G – Am – C | F – G – Dm – E7)
  const secB = [
    { chord: 'F',  root: 'F2', mel: [[0, 'F5', 0.75], [0.75, 'A5', 0.25], [1, 'C6', 0.75], [1.75, 'A5', 0.25], [2, 'F5', 0.5], [2.5, 'A5', 0.5], [3, 'C6', 0.75]] },
    { chord: 'G',  root: 'G2', mel: [[0, 'G5', 0.75], [0.75, 'B5', 0.25], [1, 'D6', 0.75], [1.75, 'B5', 0.25], [2, 'G5', 0.5], [2.5, 'B5', 0.5], [3, 'D6', 0.75]] },
    { chord: 'Am', root: 'A2', mel: [[0, 'E6', 0.5], [0.5, 'C6', 0.5], [1, 'A5', 0.5], [1.5, 'C6', 0.5], [2, 'E6', 0.75], [2.75, 'D6', 0.25], [3, 'C6', 0.75]] },
    { chord: 'C',  root: 'C2', mel: [[0, 'G5', 0.5], [0.5, 'C6', 0.5], [1, 'E6', 0.75], [1.75, 'D6', 0.25], [2, 'C6', 0.5], [2.5, 'G5', 0.5], [3, 'E5', 0.95]] },
    { chord: 'F',  root: 'F2', mel: [[0, 'A5', 0.75], [0.75, 'C6', 0.25], [1, 'F6', 0.75], [1.75, 'E6', 0.25], [2, 'C6', 0.5], [2.5, 'A5', 0.5], [3, 'C6', 0.75]] },
    { chord: 'G',  root: 'G2', mel: [[0, 'B5', 0.75], [0.75, 'D6', 0.25], [1, 'G6', 0.75], [1.75, 'F6', 0.25], [2, 'D6', 0.5], [2.5, 'B5', 0.5], [3, 'D6', 0.75]] },
    { chord: 'Dm', root: 'D2', mel: [[0, 'D5', 0.5], [0.5, 'F5', 0.5], [1, 'A5', 0.5], [1.5, 'D6', 0.75], [2, 'C6', 0.25], [2.25, 'A5', 0.5], [3, 'F5', 0.75]] },
    { chord: 'E7', root: 'E2', mel: [[0, 'E5', 0.5], [0.5, 'G#5', 0.5], [1, 'B5', 0.5], [1.5, 'D6', 0.5], [2, 'E6', 1.0], [3, 'B5', 0.5], [3.5, 'G#5', 0.5]] },
  ];

  // ── Breakdown: floating pads, glassy arp & sparse bell-like melody
  const secBreak = [
    { chord: 'F',  root: 'F2', mel: [[0, 'C6', 0.75], [1, 'A5', 0.75], [2, 'F5', 0.75], [3, 'A5', 0.9]] },
    { chord: 'G',  root: 'G2', mel: [[0, 'D6', 0.75], [1, 'B5', 0.75], [2, 'G5', 0.75], [3, 'B5', 0.9]] },
    { chord: 'Am', root: 'A2', mel: [[0, 'E6', 0.75], [1, 'C6', 0.75], [2, 'A5', 0.75], [3, 'C6', 0.9]] },
    { chord: 'E7', root: 'E2', mel: [[0, 'B5', 0.5], [0.5, 'G#5', 0.5], [1, 'E5', 0.5], [1.5, 'B4', 0.5], [2, 'E5', 0.5], [2.5, 'G#5', 0.5], [3, 'B5', 0.5], [3.5, 'D6', 0.5]] },
  ];

  // ── INTRO (4 bars): pulse bass + glassy arp climbing into the main theme
  const intro = [
    { chord: 'Am', root: 'A2' },
    { chord: 'Am', root: 'A2' },
    { chord: 'F',  root: 'F2' },
    { chord: 'G',  root: 'G2' },
  ];
  intro.forEach(({ chord, root }, idx) => {
    sb.bar((b) => {
      addPad(b, chord, idx < 2 ? 0.18 : 0.24);
      addArp(b, chord, idx < 2 ? 0.20 : 0.24);
      addBass(b, root, idx >= 2, idx < 2 ? 0.62 : 0.82);
      if (idx === 0) {
        b.drum(0, 'crash', 0.45);
        b.drum(0, 'kick', 0.60);
        b.drum(2, 'kick', 0.56);
        b.drum(1, 'rim', 0.42);
        b.drum(3, 'rim', 0.46);
        for (let s = 0; s < 8; s++) b.drum(s * 0.5, s % 2 ? 'hho' : 'hhc', 0.18);
      } else if (idx === 1) {
        b.drum(0, 'kick', 0.72);
        b.drum(1, 'kick', 0.56);
        b.drum(2, 'kick', 0.70);
        b.drum(3, 'kick', 0.56);
        b.drum(1, 'snare', 0.56);
        b.drum(3, 'snare', 0.62);
        for (let s = 0; s < 16; s++) b.drum(s * 0.25, s % 4 === 2 ? 'hho' : 'hhc', s % 4 === 2 ? 0.22 : 0.15);
      } else {
        addOutrunDrums(b, { energy: idx === 2 ? 0.78 : 0.88, fill: idx === 3 });
        if (idx === 2) addStab(b, chord, 0, 0.32, 0.24);
      }
      if (idx === 3) {
        // accelerating snare pickup into Theme A
        for (let s = 0; s < 8; s++) b.drum(2.0 + s * 0.25, 'snare', 0.42 + s * 0.07);
      }
    });
  });

  // ── THEME A (8 bars): main outrun drive
  secA.forEach(({ chord, root, mel }, idx) => {
    sb.bar((b) => {
      if (idx === 0) b.drum(0, 'crash', 0.66);
      addPad(b, chord, 0.22);
      addArp(b, chord, 0.25);
      addBass(b, root, true, 0.94);
      addOutrunDrums(b, { energy: 0.92, fill: idx === 3 || idx === 7 });
      addLead(b, mel, { vel: 0.56, bell: idx === 4 });
      if (idx === 0 || idx === 4) addStab(b, chord, 0, 0.40, 0.26);
    });
  });

  // ── THEME B (8 bars): uplifting chorus with ride, octave lead & brass punches
  secB.forEach(({ chord, root, mel }, idx) => {
    sb.bar((b) => {
      if (idx === 0) b.drum(0, 'crash', 0.72);
      addPad(b, chord, 0.26);
      addArp(b, chord, 0.27);
      addBass(b, root, true, 1.0);
      addOutrunDrums(b, { energy: 1.0, ride: true, fill: idx === 3 || idx === 7 });
      addLead(b, mel, { vel: 0.60, double: true, bell: idx === 0 });
      addStab(b, chord, 0, 0.34, 0.27);
      if (idx % 2 === 1) addStab(b, chord, 2.5, 0.26, 0.22);
    });
  });

  // ── BREAKDOWN (4 bars): pads/arp/bells, then snare roll builds back up
  secBreak.forEach(({ chord, root, mel }, idx) => {
    sb.bar((b) => {
      if (idx === 0) b.drum(0, 'crash', 0.40);
      addPad(b, chord, 0.29);
      addArp(b, chord, 0.23);
      addBass(b, root, false, idx === 3 ? 0.82 : 0.64);
      addLead(b, mel, { vel: 0.44, inst: 'iceBell', bell: false });
      if (idx === 0) {
        b.drum(0, 'kick', 0.50);
        b.drum(2, 'kick', 0.46);
      } else if (idx === 1) {
        b.drum(0, 'kick', 0.58);
        b.drum(2, 'kick', 0.54);
        for (let s = 0; s < 8; s++) b.drum(s * 0.5, s % 2 ? 'hho' : 'hhc', 0.14);
      } else if (idx === 2) {
        b.drum(0, 'kick', 0.68);
        b.drum(1, 'kick', 0.56);
        b.drum(2, 'kick', 0.66);
        b.drum(3, 'kick', 0.56);
        for (let s = 0; s < 16; s++) b.drum(s * 0.25, s % 4 === 2 ? 'hho' : 'hhc', s % 4 === 2 ? 0.20 : 0.14);
      } else {
        b.drum(0, 'kick', 0.80);
        b.drum(1, 'kick', 0.76);
        b.drum(2, 'kick', 0.82);
        b.drum(3, 'kick', 0.84);
        for (let s = 0; s < 16; s++) b.drum(s * 0.25, s % 4 === 2 ? 'hho' : 'hhc', 0.18);
        for (let s = 0; s < 8; s++) b.drum(2.0 + s * 0.25, 'snare', 0.44 + s * 0.07);
        b.drum(3.0, 'tomH', 0.68);
        b.drum(3.25, 'tomM', 0.74);
        b.drum(3.5, 'tomL', 0.80);
        b.drum(3.75, 'snare', 0.92);
      }
    });
  });

  // ── THEME A2 (8 bars): main theme returns with octave lead, brass counter & full drums
  secA.forEach(({ chord, root, mel }, idx) => {
    sb.bar((b) => {
      if (idx === 0) b.drum(0, 'crash', 0.76);
      addPad(b, chord, 0.24);
      addArp(b, chord, 0.27);
      addBass(b, root, true, 1.0);
      addOutrunDrums(b, { energy: 0.98, ride: idx >= 4, fill: idx === 3 || idx === 7 });
      addLead(b, mel, { vel: 0.60, double: true, brassCounter: true, bell: idx === 4 });
      addStab(b, chord, 0, 0.36, 0.28);
    });
  });

  // ── CLIMAX (8 bars): Theme B reprise at full throttle with octave stacks & tom fills
  secB.forEach(({ chord, root, mel }, idx) => {
    sb.bar((b) => {
      if (idx === 0 || idx === 4) b.drum(0, 'crash', 0.80);
      addPad(b, chord, 0.27);
      addArp(b, chord, 0.28);
      addBass(b, root, true, 1.04);
      addOutrunDrums(b, { energy: 1.04, ride: true, fill: idx === 3 || idx === 7 });
      addLead(b, mel, { vel: 0.63, double: true, brassCounter: true, bell: idx === 0 });
      addStab(b, chord, 0, 0.36, 0.27);
      addStab(b, chord, 2.5, 0.28, 0.24);
      if (idx === 7) {
        for (let s = 0; s < 4; s++) b.drum(2.0 + s * 0.25, 'snare', 0.62 + s * 0.08);
        b.drum(3.0, 'tomH', 0.78);
        b.drum(3.25, 'tomM', 0.82);
        b.drum(3.5, 'tomL', 0.88);
        b.drum(3.75, 'snare', 0.96);
      }
    });
  });

  return { bpm: 122, delaySend: 0.26, bars: sb.build() };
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
  NEON: buildNeonDriveScore,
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
    if (inst === 'cowbell') {
      // Iconic TR-808 tuned metallic Drift Phonk cowbell (800/540 = 1.481 ratio!)
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'square';
      o2.type = 'square';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 1.481, t);
      let shaper = null;
      if (typeof ctx.createWaveShaper === 'function') {
        shaper = ctx.createWaveShaper();
        shaper.curve = this.driveCurve;
        shaper.oversample = 'none';
      }
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(7200, freq * 1.42), t);
      bp.Q.setValueAtTime(2.4, t);
      const envDur = Math.min(dur + 0.08, 0.34);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.28, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t + envDur);
      o1.connect(bp);
      o2.connect(bp);
      if (shaper) { bp.connect(shaper); shaper.connect(g); }
      else { bp.connect(g); }
      const extras = this._connectWithDelay(g, delaySend * 0.65, pan);
      this._autoClean(o1, o2, bp, shaper, g, ...extras);
      o1.start(t); o2.start(t);
      o1.stop(t + envDur + 0.02); o2.stop(t + envDur + 0.02);
      return;
    }

    if (inst === 'sub808') {
      // Heavy distorted sliding 808 bass for Drift Phonk
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sine';
      o2.type = 'triangle';
      if (slideFrom) {
        o1.frequency.setValueAtTime(slideFrom, t);
        o1.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.065, dur * 0.4));
        o2.frequency.setValueAtTime(slideFrom * 2.0, t);
        o2.frequency.exponentialRampToValueAtTime(freq * 2.0, t + Math.min(0.065, dur * 0.4));
      } else {
        o1.frequency.setValueAtTime(freq * 1.65, t);
        o1.frequency.exponentialRampToValueAtTime(freq, t + 0.024);
        o2.frequency.setValueAtTime(freq * 3.3, t);
        o2.frequency.exponentialRampToValueAtTime(freq * 2.0, t + 0.024);
      }
      g2.gain.setValueAtTime(0.22, t);
      let shaper = null;
      if (typeof ctx.createWaveShaper === 'function') {
        shaper = ctx.createWaveShaper();
        shaper.curve = this.driveCurve;
        shaper.oversample = 'none';
      }
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(420, t);
      flt.Q.setValueAtTime(1.4, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.44, t + 0.006);
      g.gain.setValueAtTime(vel * 0.36, t + Math.max(0.02, dur * 0.55));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.09);
      o1.connect(shaper || flt);
      o2.connect(g2); g2.connect(shaper || flt);
      if (shaper) shaper.connect(flt);
      flt.connect(g);
      g.connect(this.bus);
      this._autoClean(o1, o2, g2, shaper, flt, g);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.11); o2.stop(t + dur + 0.11);
      return;
    }

    if (inst === 'phonkPad') {
      // Dark Memphis minor choir / atmospheric drift pad
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const g3 = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o3.type = 'triangle';
      o1.frequency.setValueAtTime(freq * 0.995, t);
      o2.frequency.setValueAtTime(freq * 1.005, t);
      o3.frequency.setValueAtTime(freq * 1.498, t);
      g3.gain.setValueAtTime(0.28, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(620, t);
      flt.frequency.linearRampToValueAtTime(1080, t + Math.min(dur * 0.6, 0.9));
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vel * 0.16, t + Math.min(0.24, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.22);
      o1.connect(flt); o2.connect(flt); o3.connect(g3); g3.connect(flt);
      flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.95, pan);
      this._autoClean(o1, o2, o3, g3, flt, g, ...extras);
      o1.start(t); o2.start(t); o3.start(t);
      o1.stop(t + dur + 0.25); o2.stop(t + dur + 0.25); o3.stop(t + dur + 0.25);
      return;
    }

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
    if (type === 'phonkKick') {
      const osc = ctx.createOscillator();
      const click = ctx.createOscillator();
      const g = ctx.createGain();
      const cg = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(185 * pScale, t);
      osc.frequency.exponentialRampToValueAtTime(40 * pScale, t + 0.13);
      g.gain.setValueAtTime(vel * 0.52, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      click.type = 'triangle';
      click.frequency.setValueAtTime(1180 * pScale, t);
      click.frequency.exponentialRampToValueAtTime(160 * pScale, t + 0.016);
      cg.gain.setValueAtTime(vel * 0.30, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.020);
      osc.connect(g); g.connect(this.bus);
      click.connect(cg); cg.connect(this.bus);
      this._autoClean(osc, click, g, cg);
      osc.start(t); click.start(t);
      osc.stop(t + 0.20); click.stop(t + 0.026);
      return;
    }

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

    if (type === 'trapSnare') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.setValueAtTime(1800, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vel * 0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(225 * pScale, t);
      body.frequency.exponentialRampToValueAtTime(145 * pScale, t + 0.06);
      bg.gain.setValueAtTime(vel * 0.24, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      body.connect(bg); bg.connect(this.bus);
      src.connect(flt); flt.connect(g);
      const extras = this._connectWithDelay(g, delaySend * 0.65, 0);
      this._autoClean(src, flt, g, body, bg, ...extras);
      src.start(t); body.start(t);
      src.stop(t + 0.15); body.stop(t + 0.09);
      return;
    }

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
