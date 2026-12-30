// BOKHAN — «ЛЕСНОЙ ДАЛЬНОБОЙ» (v3): keeps the beloved opening accordion loop, then grows into
// a louder, dirtier Russian ska-punk blatnyachok jam with longer melodic arcs:
// Theme T (8 bars) -> accordion solo break -> Theme T variation -> trumpet/accordion duel -> tag.
// 124 BPM, 48 bars (~93s seamless loop).
import { makeScore, n, ch } from '../music/score_builder.mjs';
import { renderTrack } from '../music/render_track.mjs';

const Am = ch(['A3', 'C4', 'E4']);
const Dm = ch(['D3', 'F3', 'A3']);
const E7 = ch(['E3', 'G#3', 'B3', 'D4']);
const G = ch(['G3', 'B3', 'D4']);
const F = ch(['F3', 'A3', 'C4']);
const C = ch(['C4', 'E4', 'G4']);
const CH = { Am, Dm, E7, G, F, C };
const ROOT = { Am: 'A1', Dm: 'D1', E7: 'E1', G: 'G1', F: 'F1', C: 'C1' };
const FIFTH = { Am: 'E2', Dm: 'A1', E7: 'B1', G: 'D2', F: 'C2', C: 'G1' };

const accHook = [
  [[0,'A4',.75],[.75,'C5',.25],[1,'D5',.5],[1.5,'E5',.75],[2.5,'D5',.25],[3,'C5',.5],[3.5,'B4',.4]],
  [[0,'A4',.5],[.5,'B4',.5],[1,'C5',.75],[1.75,'A4',.25],[2,'E4',.5],[2.5,'A4',.75],[3.5,'C5',.4]],
  [[0,'D5',.75],[.75,'F5',.25],[1,'E5',.5],[1.5,'D5',.75],[2.5,'C5',.25],[3,'A4',.5],[3.5,'C5',.4]],
  [[0,'B4',.75],[.75,'G#4',.25],[1,'E5',.5],[1.5,'D5',.5],[2,'B4',.75],[2.75,'G#4',.25],[3,'E4',.8]],
];

const preMel = [
  [[0,'E5',.5],[.5,'A5',.5],[1,'C6',.75],[2,'B5',.5],[2.5,'A5',.5],[3,'E5',.8]],
  [[0,'F5',.5],[.5,'A5',.5],[1,'C6',.75],[1.75,'D6',.25],[2,'C6',.5],[2.5,'A5',.5],[3,'F5',.8]],
  [[0,'D5',.5],[.5,'F5',.5],[1,'A5',.75],[1.75,'C6',.25],[2,'B5',.5],[2.5,'A5',.5],[3,'F5',.8]],
  [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.75],[1.75,'D6',.25],[2,'E6',.5],[2.5,'B5',.5],[3,'G#5',.5],[3.5,'B5',.5]],
];

// Theme T — long singable blatnyachok-ska melody (long notes, clear rising sequence)
const themeT = [
  [[0,'A4',1.0],[1,'C5',.5],[1.5,'D5',.5],[2,'E5',1.25],[3.25,'D5',.25],[3.5,'C5',.5]],
  [[0,'B4',1.0],[1,'D5',.5],[1.5,'E5',.5],[2,'D5',1.0],[3,'B4',1.0]],
  [[0,'C5',.75],[.75,'A4',.25],[1,'C5',.5],[1.5,'F5',1.25],[2.75,'E5',.25],[3,'D5',.5],[3.5,'C5',.5]],
  [[0,'B4',.75],[.75,'G#4',.25],[1,'B4',.5],[1.5,'D5',.5],[2,'E5',1.5],[3.5,'B4',.5]],
  [[0,'A5',.75],[.75,'G5',.25],[1,'E5',.75],[1.75,'D5',.25],[2,'C5',.5],[2.5,'B4',.5],[3,'A4',1.0]],
  [[0,'D5',.75],[.75,'F5',.25],[1,'E5',.75],[1.75,'D5',.25],[2,'C5',.5],[2.5,'A4',.5],[3,'D5',1.0]],
  [[0,'E5',.75],[.75,'G#5',.25],[1,'B5',.75],[1.75,'A5',.25],[2,'G#5',.5],[2.5,'B5',.5],[3,'E5',1.0]],
  [[0,'A4',.75],[.75,'C5',.25],[1,'E5',.75],[1.75,'A5',.25],[2,'A5',.5],[2.5,'G5',.5],[3,'E5',.5],[3.5,'A5',.5]],
];
// Theme T variation — higher, more urgent, longer build in second half
const themeVar = [
  [[0,'C5',.5],[.5,'E5',.5],[1,'A5',1.0],[2,'G5',.5],[2.5,'E5',.5],[3,'D5',.5],[3.5,'C5',.5]],
  [[0,'B4',.5],[.5,'D5',.5],[1,'G5',1.0],[2,'F5',.5],[2.5,'D5',.5],[3,'B4',1.0]],
  [[0,'A4',.5],[.5,'C5',.5],[1,'F5',1.0],[2,'E5',.5],[2.5,'D5',.5],[3,'C5',.5],[3.5,'A4',.5]],
  [[0,'B4',.5],[.5,'D5',.5],[1,'G#5',.75],[1.75,'B5',.25],[2,'E6',1.25],[3.5,'D6',.25],[3.75,'B5',.25]],
  [[0,'C6',.75],[.75,'B5',.25],[1,'A5',.75],[1.75,'E5',.25],[2,'A5',.5],[2.5,'C6',.5],[3,'E6',1.0]],
  [[0,'D6',.75],[.75,'C6',.25],[1,'A5',.75],[1.75,'F5',.25],[2,'A5',.5],[2.5,'D6',.5],[3,'F6',1.0]],
  [[0,'E6',.5],[.5,'D6',.5],[1,'B5',.5],[1.5,'G#5',.5],[2,'B5',.5],[2.5,'D6',.5],[3,'E6',.5],[3.5,'G#5',.5]],
  [[0,'A5',.75],[.75,'G5',.25],[1,'E5',.75],[1.75,'C5',.25],[2,'A4',1.0],[3,'C5',.5],[3.5,'E5',.5]],
];
// Accordion answers in the chorus (short, colourful call-and-response phrases)
const counterT = [
  [[0,'E5',.75],[1,'A5',.5],[1.5,'G5',.5],[2,'E5',.5],[3,'C5',.8]],
  [[0,'D5',.75],[1,'G5',.5],[1.5,'F5',.5],[2,'D5',.5],[3,'B4',.8]],
  [[0,'C5',.75],[1,'F5',.5],[1.5,'E5',.5],[2,'C5',.5],[3,'A4',.8]],
  [[0,'B4',.5],[.5,'D5',.5],[1,'G#5',.75],[2,'B5',.5],[2.5,'G#5',.5],[3,'E5',.8]],
  [[0,'A5',.75],[1,'C6',.5],[1.5,'A5',.5],[2,'E5',.5],[3,'C5',.8]],
  [[0,'F5',.75],[1,'A5',.5],[1.5,'D5',.5],[2,'F5',.5],[3,'D5',.8]],
  [[0,'E5',.5],[.5,'B5',.5],[1,'G#5',.75],[2,'B5',.5],[2.5,'E5',.5],[3,'G#4',.8]],
  [[0,'A4',1.0],[1.5,'C5',.5],[2,'E5',.5],[3,'A4',.8]],
];
// Breakdown accordion solo (sly, swaying)
const breakMel = [
  [[0,'A4',.75],[.75,'C5',.25],[1,'E5',.75],[1.75,'D5',.25],[2,'C5',.5],[2.5,'B4',.5],[3,'A4',.8]],
  [[0,'B4',.75],[.75,'D5',.25],[1,'G5',.75],[1.75,'F5',.25],[2,'E5',.5],[2.5,'D5',.5],[3,'B4',.8]],
  [[0,'A4',.75],[.75,'C5',.25],[1,'F5',.75],[1.75,'E5',.25],[2,'D5',.5],[2.5,'C5',.5],[3,'A4',.8]],
  [[0,'G#4',.6],[.75,'B4',.4],[1,'E5',.6],[1.5,'D5',.5],[2,'C5',.5],[2.5,'B4',.5],[3,'G#4',.5],[3.5,'B4',.4]],
];
// Instrumental duel: 8-bar trading trumpet / accordion
const duelMel = [
  [[0,'A5',.5],[.5,'B5',.25],[.75,'C6',.5],[1.25,'B5',.25],[1.5,'A5',.5],[2,'E5',.5],[2.5,'G5',.5],[3,'A5',.5],[3.5,'B5',.4]],
  [[0,'B5',.5],[.5,'D6',.25],[.75,'E6',.5],[1.25,'D6',.25],[1.5,'B5',.5],[2,'G5',.5],[2.5,'B5',.5],[3,'D6',.5],[3.5,'C6',.4]],
  [[0,'A5',.4],[.5,'C6',.5],[1,'F6',.75],[1.75,'E6',.25],[2,'D6',.5],[2.5,'C6',.5],[3,'A5',.5],[3.5,'F5',.4]],
  [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.5],[1.5,'E6',.75],[2,'D6',.25],[2.5,'C6',.25],[2.75,'B5',.75],[3.5,'G#5',.4]],
  [[0,'A5',.6],[.75,'C6',.25],[1,'E6',.6],[1.75,'D6',.25],[2,'C6',.5],[2.5,'B5',.5],[3,'A5',.8],[3.5,'G5',.4]],
  [[0,'F5',.5],[.5,'A5',.5],[1,'D6',.6],[1.75,'C6',.25],[2,'A5',.5],[2.5,'F5',.5],[3,'D5',.8],[3.5,'E5',.4]],
  [[0,'G#5',.5],[.5,'B5',.5],[1,'E6',.75],[1.75,'D6',.25],[2,'B5',.5],[2.5,'G#5',.5],[3,'E5',.8],[3.5,'B4',.4]],
  [[0,'A4',.5],[.5,'C5',.5],[1,'E5',.5],[1.5,'A5',.75],[2,'G5',.25],[2.5,'E5',.5],[3,'C5',.5],[3.5,'A4',.5]],
];
const outroMel = [
  [[0,'A4',.75],[.75,'C5',.25],[1,'E5',.6],[1.5,'D5',.4],[2,'C5',.5],[2.5,'B4',.5],[3,'A4',.8]],
  [[0,'E5',.5],[.5,'A5',.5],[1,'G5',.5],[1.5,'E5',.5],[2,'D5',.5],[2.5,'C5',.5],[3,'B4',.8]],
  [[0,'A4',.5],[.5,'D5',.5],[1,'F5',.6],[1.5,'E5',.4],[2,'D5',.5],[2.5,'C5',.5],[3,'A4',.8]],
  [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.75],[1.75,'A5',.25],[2,'G#5',.5],[2.5,'E5',.5],[3,'B4',.5],[3.5,'E5',.45]],
];

const { events, add, dr } = makeScore();

function addDrums(bar, mode, energy = 1, fill = false) {
  if (mode === 'intro') {
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .22 : .16) * energy, { open: s % 2 === 1, swing: true });
    dr(bar, 0, 'kick', .72 * energy);
    dr(bar, 1, 'rim', .45 * energy);
    dr(bar, 2, 'kick', .68 * energy);
    dr(bar, 3, 'rim', .5 * energy);
    if (fill) { dr(bar, 3.5, 'snare', .75); dr(bar, 3.75, 'snare', .85); }
    return;
  }
  if (mode === 'verse') {
    dr(bar, 0, 'kick', .96 * energy);
    dr(bar, 1.5, 'kick', .74 * energy);
    dr(bar, 2, 'kick', .92 * energy);
    dr(bar, 2.5, 'kick', .7 * energy);
    dr(bar, 1, 'snare', .86 * energy);
    dr(bar, 1, 'rim', .3 * energy);
    dr(bar, 3, 'snare', .94 * energy);
    dr(bar, 3, 'rim', .32 * energy);
    for (let s = 0; s < 8; s++) {
      dr(bar, s * .5, 'hat', (s % 2 ? .24 : .16) * energy, { open: s % 2 === 1, swing: true });
      if (s % 2 === 1) dr(bar, s * .5, 'hat', .18 * energy, { open: false, pan: .25 });
    }
  } else if (mode === 'pre') {
    dr(bar, 0, 'kick', 1.0 * energy);
    dr(bar, 1.25, 'kick', .68 * energy);
    dr(bar, 2, 'kick', .94 * energy);
    dr(bar, 2.5, 'kick', .74 * energy);
    dr(bar, 1, 'snare', .9 * energy);
    dr(bar, 1, 'clap', .3 * energy);
    dr(bar, 3, 'snare', .96 * energy);
    dr(bar, 3, 'clap', .32 * energy);
    dr(bar, 3.5, 'snare', .42 * energy);
    for (let s = 0; s < 8; s++) {
      dr(bar, s * .5, 'hat', (s % 2 ? .26 : .18) * energy, { open: s % 2 === 1, swing: true });
      if (s % 2 === 1) dr(bar, s * .5, 'hat', .17 * energy, { open: false, pan: .24 });
    }
  } else if (mode === 'break') {
    dr(bar, 0, 'kick', .68 * energy);
    dr(bar, 2, 'kick', .62 * energy);
    dr(bar, 1, 'rim', .42 * energy);
    dr(bar, 3, 'rim', .46 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .2 : .14) * energy, { shaker: true, swing: true, pan: s % 2 ? .2 : -.18 });
  } else {
    // Aggressive full ska-punk drive
    dr(bar, 0, 'kick', 1.04 * energy);
    dr(bar, 0.75, 'kick', .72 * energy);
    dr(bar, 1, 'kick', .88 * energy);
    dr(bar, 2, 'kick', .98 * energy);
    dr(bar, 2.5, 'kick', .76 * energy);
    dr(bar, 3, 'kick', .88 * energy);
    dr(bar, 1, 'snare', .98 * energy);
    dr(bar, 1, 'clap', .38 * energy);
    dr(bar, 3, 'snare', 1.02 * energy);
    dr(bar, 3, 'clap', .4 * energy);
    dr(bar, 3.5, 'snare', .42 * energy);
    for (let s = 0; s < 16; s++) {
      const open = s % 4 === 2;
      dr(bar, s * .25, 'hat', (open ? .28 : (s % 2 === 0 ? .22 : .13)) * energy, { open, swing: true });
    }
    for (let s = 0; s < 8; s++) dr(bar, s * .5 + .25, 'hat', .16 * energy, { open: false, pan: .26 });
  }
  if (fill) {
    dr(bar, 2.5, 'snare', .7 * energy);
    dr(bar, 2.75, 'snare', .8 * energy);
    dr(bar, 3, 'tom', .84 * energy, { freq: 170, pan: -.18 });
    dr(bar, 3.25, 'tom', .88 * energy, { freq: 140 });
    dr(bar, 3.5, 'tom', .94 * energy, { freq: 108, pan: .18 });
    dr(bar, 3.75, 'snare', .98 * energy);
  }
}

function addPah(bar, chordName, opts = {}) {
  const crd = CH[chordName];
  const r = n(ROOT[chordName]);
  const fifth = n(FIFTH[chordName]);
  const energy = opts.energy ?? 1;
  add(bar, 0, 'tuba', { note: r, dur: .34, vel: .96 * energy });
  add(bar, 1, 'tuba', { note: fifth, dur: .3, vel: .78 * energy });
  add(bar, 2, 'tuba', { note: r, dur: .34, vel: .92 * energy });
  add(bar, 3, 'tuba', { note: fifth, dur: .3, vel: .8 * energy });
  if (opts.walk) add(bar, 3.5, 'tuba', { note: fifth + 2, dur: .18, vel: .68 * energy });
  if (opts.sub) {
    add(bar, 0, 'synthbass', { note: r, dur: .42, vel: .8, cutoff: 300, envCut: 480, q: 1.3, drive: 1.8 });
    add(bar, 2, 'synthbass', { note: r, dur: .4, vel: .74, cutoff: 280, envCut: 420, q: 1.3, drive: 1.8 });
  }
  if (opts.driveBass) {
    for (const [bt, nt] of [[0, r], [1, fifth], [2, r], [3, fifth]]) {
      add(bar, bt, 'synthbass', { note: nt, dur: .28, vel: .62 * energy, cutoff: 330, envCut: 900, q: 2.1, drive: 2.4 });
    }
  }
  const upNotes = crd.map((m) => m + 12);
  for (const bt of [0.5, 1.5, 2.5, 3.5]) {
    add(bar, bt, 'skank', { notes: upNotes, dur: .16, vel: (bt === 3.5 ? .82 : .74) * energy, pan: .18 });
    if (opts.heavySkank) add(bar, bt, 'skank', { notes: crd, dur: .14, vel: .34 * energy, pan: -.18 });
  }
  if (opts.rockGuitar) {
    const g = r + 24;
    for (const bt of [0, 1, 2, 3]) {
      add(bar, bt, 'guitar', { root: g, dur: .3, vel: .86 * energy, pan: -.28 });
      add(bar, bt, 'guitar', { root: g + 12, dur: .26, vel: .42 * energy, pan: .28 });
    }
    if (opts.punkChugs) {
      for (const bt of [0.75, 1.5, 2.5, 3.25, 3.75]) {
        add(bar, bt, 'guitar', { root: g, dur: .14, vel: .68 * energy, pan: bt % 1 ? .28 : -.28 });
      }
    }
  }
  if (opts.accStabs) {
    for (const bt of [0.5, 1.5, 2.5, 3.5]) {
      add(bar, bt, 'accordion', { note: crd[0] + 12, dur: .2, vel: .42 * energy, pan: -.28 });
      add(bar, bt, 'accordion', { note: crd[2] + 12, dur: .2, vel: .38 * energy, pan: -.28 });
    }
  }
}

function addAccordion(bar, pattern, vel = .72, oct = 0, pan = -.14) {
  for (const [beat, nt, dur] of pattern) {
    add(bar, beat, 'accordion', { note: n(nt) + oct, dur, vel, pan });
  }
}
function addTrumpet(bar, pattern, vel = .86, oct = 0, pan = .16) {
  for (const [beat, nt, dur] of pattern) {
    add(bar, beat, 'brasslead', { note: n(nt) + oct, dur, vel, pan, bright: 1100 });
  }
}
function addBrassStab(bar, beat, crd, dur = .3, vel = .58, pan = .12) {
  add(bar, beat, 'brass', { notes: crd.map((m) => m + 12), dur, vel, pan });
}

// ── INTRO 0-3: первый знакомый луп ──────────────────────────────────────────
['Am', 'Am', 'Dm', 'E7'].forEach((c, idx) => {
  addPah(idx, c, { energy: .84 + idx * .05, sub: idx >= 2, driveBass: idx >= 2 });
  addAccordion(idx, accHook[idx], .74, 0);
  addDrums(idx, 'intro', .88 + idx * .05, idx === 3);
  if (idx === 3) addBrassStab(idx, 0, CH.E7, .4, .52, .18);
});

// ── VERSE 4-11: аккордеон + ска-разгон ──────────────────────────────────────
const verseProg = ['Am', 'Am', 'Dm', 'E7', 'Am', 'G', 'F', 'E7'];
verseProg.forEach((c, idx) => {
  const bar = 4 + idx;
  addPah(bar, c, { energy: .96, sub: true, walk: idx >= 4, driveBass: idx >= 4, heavySkank: idx >= 4 });
  addAccordion(bar, accHook[idx % 4], .82, 0);
  addDrums(bar, 'verse', .96, idx === 7);
  if (idx === 0) dr(bar, 0, 'crash', .6);
  if (idx === 6) addBrassStab(bar, 0, CH.F, .34, .52, .14);
  if (idx === 7) addBrassStab(bar, 2, CH.E7, .34, .56, -.14);
});

// ── PRE-CHORUS 12-15: трубы вступают, ритм-секция тяжелеет ──────────────────
const preProg = ['Am', 'F', 'Dm', 'E7'];
preProg.forEach((c, idx) => {
  const bar = 12 + idx;
  addPah(bar, c, { energy: 1.02, sub: true, walk: true, driveBass: true, heavySkank: true, accStabs: idx >= 2, rockGuitar: idx >= 2 });
  addTrumpet(bar, preMel[idx], .86, 0, .16);
  addAccordion(bar, accHook[idx], .62, 12, -.2);
  addDrums(bar, 'pre', 1.0, idx === 3);
  if (idx === 0) dr(bar, 0, 'crash', .64);
  if (idx === 2) addBrassStab(bar, 0, CH.Dm, .3, .5, -.12);
  if (idx === 3) for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'snare', .44 + s * .07);
});

// ── CHORUS 1 16-23: Theme T, аккордеон + труба ──────────────────────────────
const chorusProg = ['Am', 'G', 'F', 'E7', 'Am', 'Dm', 'E7', 'Am'];
chorusProg.forEach((c, idx) => {
  const bar = 16 + idx;
  addPah(bar, c, { energy: 1.05, sub: true, driveBass: true, rockGuitar: true, punkChugs: idx >= 4, walk: true, heavySkank: true, accStabs: true });
  addTrumpet(bar, themeT[idx], .9, 0, .18);
  addAccordion(bar, counterT[idx], .64, 0, -.2);
  addDrums(bar, 'chorus', 1.03, idx === 7);
  if (idx === 0) dr(bar, 0, 'crash', .78);
  if (idx === 0 || idx === 4) addBrassStab(bar, 0, CH[c], .34, .56, .12);
});
addBrassStab(23, 0, CH.Am, .45, .62, 0);

// ── BREAKDOWN 24-27: аккордеонное соло под тубу и римшот ────────────────────
['Am', 'G', 'F', 'E7'].forEach((c, idx) => {
  const bar = 24 + idx;
  addPah(bar, c, { energy: .82, sub: false, driveBass: idx >= 2, accStabs: idx >= 2 });
  addAccordion(bar, breakMel[idx], .88, 0, -.16);
  addAccordion(bar, breakMel[idx].filter((_, i) => i % 2 === 0), .4, -12, -.16);
  addDrums(bar, 'break', .88 + idx * .04, idx === 3);
  if (idx === 0) dr(bar, 0, 'crash', .4);
  if (idx === 2) addBrassStab(bar, 0, CH.F, .32, .46, .16);
  if (idx === 3) {
    for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'snare', .36 + s * .07);
    for (let s = 0; s < 4; s++) dr(bar, 3 + s * .25, 'tom', .6 + s * .08, { freq: 165 - s * 15, pan: -.18 + s * .1 });
  }
});

// ── CHORUS 2 28-35: Theme T variation, выше и злее ─────────────────────────
chorusProg.forEach((c, idx) => {
  const bar = 28 + idx;
  addPah(bar, c, { energy: 1.08, sub: true, driveBass: true, rockGuitar: true, punkChugs: true, walk: true, heavySkank: true, accStabs: true });
  addTrumpet(bar, themeVar[idx], .93, 0, .18);
  addAccordion(bar, themeVar[idx], .6, -12, -.2);
  addAccordion(bar, counterT[idx], .58, 0, -.16);
  addDrums(bar, 'chorus', 1.06, idx === 7);
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .82);
  addBrassStab(bar, 0, CH[c], .32, .54, .12);
  if (idx % 2 === 1) addBrassStab(bar, 2.5, CH[c], .26, .48, -.12);
});

// ── DUEL / INSTRUMENTAL 36-43: труба и аккордеон перекидываются 8 тактов ────
chorusProg.forEach((c, idx) => {
  const bar = 36 + idx;
  addPah(bar, c, { energy: 1.04, sub: true, driveBass: true, rockGuitar: true, punkChugs: idx >= 4, walk: true, heavySkank: true, accStabs: true });
  if (idx < 4) {
    addTrumpet(bar, duelMel[idx], .92, 0, .18);
    addAccordion(bar, counterT[idx], .54, 0, -.2);
  } else {
    addAccordion(bar, duelMel[idx], .92, 0, -.16);
    addAccordion(bar, duelMel[idx].filter((_, i) => i % 2 === 0), .4, -12, -.16);
    addTrumpet(bar, counterT[idx], .68, 0, .18);
  }
  addDrums(bar, 'chorus', 1.05, idx === 3 || idx === 7);
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .76);
  if (idx === 3) addBrassStab(bar, 0, CH.E7, .34, .56, .12);
  if (idx === 7) for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'snare', .4 + s * .07);
});

// ── FINAL TAG 44-47: короткий финальный припев + возврат в луп ──────────────
['Am', 'G', 'F', 'E7'].forEach((c, idx) => {
  const bar = 44 + idx;
  addPah(bar, c, { energy: 1.08, sub: true, driveBass: true, rockGuitar: true, punkChugs: true, walk: true, heavySkank: true, accStabs: true });
  addTrumpet(bar, themeT[idx], .94, 0, .18);
  addAccordion(bar, themeT[idx], .6, -12, -.2);
  addAccordion(bar, counterT[idx], .56, 0, -.16);
  addDrums(bar, 'chorus', 1.06, idx === 3);
  if (idx === 0) dr(bar, 0, 'crash', .82);
});
dr(47, 0, 'kick', 1.0);
dr(47, 0, 'snare', .92);
dr(47, 2, 'kick', .95);
dr(47, 2, 'snare', .86);
dr(47, 3.5, 'snare', .94);
dr(47, 3.75, 'snare', .98);
dr(47, 3.5, 'tom', .86, { freq: 110, pan: .15 });

renderTrack({
  bpm: 124,
  bars: 48,
  file: 'bokhan_road',
  events,
  delayBeats: 0.5,
  delayFeedback: 0.22,
  delayDamp: 2200,
  tailSec: 3,
  duckDepth: 0.2,
  swingSec: 0.009,
});
