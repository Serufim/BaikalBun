// BOKHAN — «ЛЕСНОЙ ДАЛЬНОБОЙ» (v2): starts as the familiar intro loop, then grows into
// a boozy Russian ska / blatnyachok band jam: accordion, trumpets, tuba oom-pah, skank guitar,
// march snare, claps and a singable minor-key chanson melody. 124 BPM, 40 bars.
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

// The beloved opening accordion hook (kept as the intro / outro signature)
const accHook = [
  [[0,'A4',.75],[.75,'C5',.25],[1,'D5',.5],[1.5,'E5',.75],[2.5,'D5',.25],[3,'C5',.5],[3.5,'B4',.4]],
  [[0,'A4',.5],[.5,'B4',.5],[1,'C5',.75],[1.75,'A4',.25],[2,'E4',.5],[2.5,'A4',.75],[3.5,'C5',.4]],
  [[0,'D5',.75],[.75,'F5',.25],[1,'E5',.5],[1.5,'D5',.75],[2.5,'C5',.25],[3,'A4',.5],[3.5,'C5',.4]],
  [[0,'B4',.75],[.75,'G#4',.25],[1,'E5',.5],[1.5,'D5',.5],[2,'B4',.75],[2.75,'G#4',.25],[3,'E4',.8]],
];

// Pre-chorus: trumpets enter, answering the accordion
const preMel = [
  [[0,'E5',.5],[.5,'A5',.5],[1,'C6',.75],[2,'B5',.5],[2.5,'A5',.5],[3,'E5',.8]],
  [[0,'F5',.5],[.5,'A5',.5],[1,'C6',.75],[1.75,'D6',.25],[2,'C6',.5],[2.5,'A5',.5],[3,'F5',.8]],
  [[0,'D5',.5],[.5,'F5',.5],[1,'A5',.75],[1.75,'C6',.25],[2,'B5',.5],[2.5,'A5',.5],[3,'F5',.8]],
  [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.75],[1.75,'D6',.25],[2,'E6',.5],[2.5,'B5',.5],[3,'G#5',.5],[3.5,'B5',.5]],
];

// Main SKA-blatnyachok melody: Am – G – F – E7 | Am – Dm – E7 – Am
const chorusMel = [
  [[0,'A5',.6],[.75,'B5',.25],[1,'C6',.75],[1.75,'B5',.25],[2,'A5',.5],[2.5,'G5',.5],[3,'E5',.8]],
  [[0,'G5',.5],[.5,'B5',.5],[1,'D6',.7],[1.75,'C6',.25],[2,'B5',.5],[2.5,'A5',.5],[3,'G5',.8]],
  [[0,'A5',.5],[.5,'C6',.5],[1,'F6',.75],[1.75,'E6',.25],[2,'D6',.5],[2.5,'C6',.5],[3,'A5',.8]],
  [[0,'G#5',.75],[.75,'B5',.25],[1,'E6',.75],[1.75,'D6',.25],[2,'C6',.5],[2.5,'B5',.5],[3,'G#5',.8]],
  [[0,'A5',.5],[.5,'C6',.5],[1,'E6',.75],[1.75,'D6',.25],[2,'C6',.5],[2.5,'B5',.5],[3,'A5',.8]],
  [[0,'D6',.6],[.75,'F6',.3],[1,'E6',.5],[1.5,'D6',.5],[2,'C6',.5],[2.5,'A5',.5],[3,'F5',.8]],
  [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.75],[1.75,'A5',.25],[2,'G#5',.5],[2.5,'B5',.5],[3,'E6',.8]],
  [[0,'A5',1.0],[1.5,'C6',.4],[2,'B5',.4],[2.5,'A5',.5],[3,'E5',.4],[3.5,'A5',.5]],
];

// Accordion / shout counter-line for the chorus (answers the trumpet, chanson-style)
const chorusCounter = [
  [[0,'E5',.75],[1,'A5',.5],[1.5,'G5',.5],[2,'E5',.5],[3,'C5',.8]],
  [[0,'D5',.75],[1,'G5',.5],[1.5,'F5',.5],[2,'D5',.5],[3,'B4',.8]],
  [[0,'C5',.75],[1,'F5',.5],[1.5,'E5',.5],[2,'C5',.5],[3,'A4',.8]],
  [[0,'B4',.5],[.5,'D5',.5],[1,'G#5',.75],[2,'B5',.5],[2.5,'G#5',.5],[3,'E5',.8]],
  [[0,'A5',.75],[1,'C6',.5],[1.5,'A5',.5],[2,'E5',.5],[3,'C5',.8]],
  [[0,'F5',.75],[1,'A5',.5],[1.5,'D5',.5],[2,'F5',.5],[3,'D5',.8]],
  [[0,'E5',.5],[.5,'B5',.5],[1,'G#5',.75],[2,'B5',.5],[2.5,'E5',.5],[3,'G#4',.8]],
  [[0,'A4',1.0],[1.5,'C5',.5],[2,'E5',.5],[3,'A4',.8]],
];

// Breakdown accordion solo: sly, swaying "blatnoy" phrase over Am – G – F – E7
const breakMel = [
  [[0,'A4',.75],[.75,'C5',.25],[1,'E5',.75],[1.75,'D5',.25],[2,'C5',.5],[2.5,'B4',.5],[3,'A4',.8]],
  [[0,'B4',.75],[.75,'D5',.25],[1,'G5',.75],[1.75,'F5',.25],[2,'E5',.5],[2.5,'D5',.5],[3,'B4',.8]],
  [[0,'A4',.75],[.75,'C5',.25],[1,'F5',.75],[1.75,'E5',.25],[2,'D5',.5],[2.5,'C5',.5],[3,'A4',.8]],
  [[0,'G#4',.6],[.75,'B4',.4],[1,'E5',.6],[1.5,'D5',.5],[2,'C5',.5],[2.5,'B4',.5],[3,'G#4',.5],[3.5,'B4',.4]],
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
    dr(bar, 0, 'kick', .95 * energy);
    dr(bar, 1.5, 'kick', .72 * energy);
    dr(bar, 2, 'kick', .9 * energy);
    dr(bar, 2.5, 'kick', .68 * energy);
    dr(bar, 1, 'snare', .82 * energy);
    dr(bar, 1, 'rim', .3 * energy);
    dr(bar, 3, 'snare', .9 * energy);
    dr(bar, 3, 'rim', .32 * energy);
    for (let s = 0; s < 8; s++) {
      dr(bar, s * .5, 'hat', (s % 2 ? .24 : .16) * energy, { open: s % 2 === 1, swing: true });
      if (s % 2 === 1) dr(bar, s * .5, 'hat', .18 * energy, { open: false, pan: .25 });
    }
  } else if (mode === 'pre') {
    dr(bar, 0, 'kick', .98 * energy);
    dr(bar, 1.25, 'kick', .66 * energy);
    dr(bar, 2, 'kick', .92 * energy);
    dr(bar, 2.5, 'kick', .72 * energy);
    dr(bar, 1, 'snare', .86 * energy);
    dr(bar, 1, 'clap', .28 * energy);
    dr(bar, 3, 'snare', .92 * energy);
    dr(bar, 3, 'clap', .3 * energy);
    for (let s = 0; s < 8; s++) {
      dr(bar, s * .5, 'hat', (s % 2 ? .25 : .17) * energy, { open: s % 2 === 1, swing: true });
      if (s % 2 === 1) dr(bar, s * .5, 'hat', .17 * energy, { open: false, pan: .24 });
    }
  } else if (mode === 'break') {
    dr(bar, 0, 'kick', .62 * energy);
    dr(bar, 2, 'kick', .56 * energy);
    dr(bar, 1, 'rim', .4 * energy);
    dr(bar, 3, 'rim', .44 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .2 : .14) * energy, { shaker: true, swing: true, pan: s % 2 ? .2 : -.18 });
  } else {
    // Full ska / blatnyachok band drive
    dr(bar, 0, 'kick', 1.0 * energy);
    dr(bar, 1, 'kick', .86 * energy);
    dr(bar, 2, 'kick', .95 * energy);
    dr(bar, 2.5, 'kick', .7 * energy);
    dr(bar, 3, 'kick', .84 * energy);
    dr(bar, 1, 'snare', .94 * energy);
    dr(bar, 1, 'clap', .34 * energy);
    dr(bar, 3, 'snare', .98 * energy);
    dr(bar, 3, 'clap', .36 * energy);
    for (let s = 0; s < 16; s++) {
      const open = s % 4 === 2;
      dr(bar, s * .25, 'hat', (open ? .26 : (s % 2 === 0 ? .2 : .12)) * energy, { open, swing: true });
    }
    for (let s = 0; s < 8; s++) dr(bar, s * .5 + .25, 'hat', .15 * energy, { open: false, pan: .26 });
  }
  if (fill) {
    dr(bar, 2.5, 'snare', .68 * energy);
    dr(bar, 2.75, 'snare', .76 * energy);
    dr(bar, 3, 'tom', .8 * energy, { freq: 170, pan: -.18 });
    dr(bar, 3.25, 'tom', .84 * energy, { freq: 140 });
    dr(bar, 3.5, 'tom', .9 * energy, { freq: 108, pan: .18 });
    dr(bar, 3.75, 'snare', .96 * energy);
  }
}

function addPah(bar, chordName, opts = {}) {
  const crd = CH[chordName];
  const r = n(ROOT[chordName]);
  const fifth = n(FIFTH[chordName]);
  const energy = opts.energy ?? 1;
  // Tuba oom-pah quarters (with a bouncy octave/fifth alternation)
  add(bar, 0, 'tuba', { note: r, dur: .34, vel: .94 * energy });
  add(bar, 1, 'tuba', { note: fifth, dur: .3, vel: .76 * energy });
  add(bar, 2, 'tuba', { note: r, dur: .34, vel: .9 * energy });
  add(bar, 3, 'tuba', { note: fifth, dur: .3, vel: .78 * energy });
  if (opts.walk) {
    add(bar, 3.5, 'tuba', { note: fifth + 2, dur: .18, vel: .66 * energy });
  }
  if (opts.sub) {
    add(bar, 0, 'synthbass', { note: r, dur: .42, vel: .75, cutoff: 280, envCut: 420, q: 1.2, drive: 1.6 });
    add(bar, 2, 'synthbass', { note: r, dur: .4, vel: .7, cutoff: 260, envCut: 380, q: 1.2, drive: 1.6 });
  }
  // Ska offbeat upstrokes
  const upNotes = crd.map((m) => m + 12);
  for (const bt of [0.5, 1.5, 2.5, 3.5]) {
    add(bar, bt, 'skank', { notes: upNotes, dur: .16, vel: (bt === 3.5 ? .78 : .7) * energy, pan: .18 });
  }
  if (opts.rockGuitar) {
    const g = r + 24;
    for (const bt of [0, 1, 2, 3]) {
      add(bar, bt, 'guitar', { root: g, dur: .28, vel: .68 * energy, pan: -.26 });
    }
  }
  if (opts.accStabs) {
    for (const bt of [0.5, 1.5, 2.5, 3.5]) {
      add(bar, bt, 'accordion', { note: crd[0] + 12, dur: .2, vel: .38 * energy, pan: -.28 });
      add(bar, bt, 'accordion', { note: crd[2] + 12, dur: .2, vel: .34 * energy, pan: -.28 });
    }
  }
}

function addAccordion(bar, pattern, vel = .72, oct = 0, pan = -.14) {
  for (const [beat, nt, dur] of pattern) {
    add(bar, beat, 'accordion', { note: n(nt) + oct, dur, vel, pan });
  }
}
function addTrumpet(bar, pattern, vel = .84, oct = 0, pan = .16) {
  for (const [beat, nt, dur] of pattern) {
    add(bar, beat, 'brasslead', { note: n(nt) + oct, dur, vel, pan, bright: 950 });
  }
}
function addBrassStab(bar, beat, crd, dur = .3, vel = .56, pan = .12) {
  add(bar, beat, 'brass', { notes: crd.map((m) => m + 12), dur, vel, pan });
}

// ── INTRO bars 0-3: the familiar opening loop ───────────────────────────────
const introProg = ['Am', 'Am', 'Dm', 'E7'];
introProg.forEach((c, idx) => {
  addPah(idx, c, { energy: .82 + idx * .05, sub: idx >= 2 });
  addAccordion(idx, accHook[idx], .72, 0);
  addDrums(idx, 'intro', .86 + idx * .05, idx === 3);
  if (idx === 3) addBrassStab(idx, 0, CH.E7, .4, .5, .18);
});

// ── FIRST VERSE bars 4-11: accordion lead over bouncy ska ───────────────────
const verseProg = ['Am', 'Am', 'Dm', 'E7', 'Am', 'G', 'F', 'E7'];
verseProg.forEach((c, idx) => {
  const bar = 4 + idx;
  addPah(bar, c, { energy: .94, sub: true, walk: idx >= 4 });
  addAccordion(bar, accHook[idx % 4], .8, 0);
  addDrums(bar, 'verse', .94, idx === 7);
  if (idx === 0) dr(bar, 0, 'crash', .58);
  if (idx === 6) addBrassStab(bar, 0, CH.F, .34, .5, .14);
  if (idx === 7) addBrassStab(bar, 2, CH.E7, .34, .54, -.14);
});

// ── PRE-CHORUS bars 12-15: trumpets answer the accordion, band lifts off ────
const preProg = ['Am', 'F', 'Dm', 'E7'];
preProg.forEach((c, idx) => {
  const bar = 12 + idx;
  addPah(bar, c, { energy: 1.0, sub: true, walk: true, accStabs: idx >= 2 });
  addTrumpet(bar, preMel[idx], .82, 0, .16);
  addAccordion(bar, accHook[idx], .6, 12, -.2);
  addDrums(bar, 'pre', .98, idx === 3);
  if (idx === 0) dr(bar, 0, 'crash', .62);
  if (idx === 2) addBrassStab(bar, 0, CH.Dm, .3, .48, -.12);
});
// accelerating snare pickup into the chorus
for (let s = 0; s < 4; s++) dr(15, 2 + s * .25, 'snare', .48 + s * .08);
dr(15, 3.5, 'snare', .86);
dr(15, 3.75, 'snare', .92);

// ── CHORUS 1 bars 16-23: full SKA-blatnyachok with trumpet lead ─────────────
const chorusProg = ['Am', 'G', 'F', 'E7', 'Am', 'Dm', 'E7', 'Am'];
chorusProg.forEach((c, idx) => {
  const bar = 16 + idx;
  addPah(bar, c, { energy: 1.04, sub: true, rockGuitar: true, walk: true, accStabs: true });
  addTrumpet(bar, chorusMel[idx], .88, 0, .18);
  addAccordion(bar, chorusCounter[idx], .62, 0, -.2);
  addDrums(bar, 'chorus', 1.02, idx === 7);
  if (idx === 0) dr(bar, 0, 'crash', .76);
  if (idx === 0 || idx === 4) addBrassStab(bar, 0, CH[c], .34, .52, .12);
});
addBrassStab(23, 0, CH.Am, .45, .58, 0);

// ── BREAKDOWN bars 24-27: sly accordion solo, tuba & rim ────────────────────
const breakProg = ['Am', 'G', 'F', 'E7'];
breakProg.forEach((c, idx) => {
  const bar = 24 + idx;
  addPah(bar, c, { energy: .8, sub: false, accStabs: idx >= 2 });
  addAccordion(bar, breakMel[idx], .86, 0, -.16);
  addAccordion(bar, breakMel[idx].filter((_, i) => i % 2 === 0), .38, -12, -.16);
  addDrums(bar, 'break', .86 + idx * .04, idx === 3);
  if (idx === 0) dr(bar, 0, 'crash', .38);
  if (idx === 2) addBrassStab(bar, 0, CH.F, .32, .44, .16);
});
for (let s = 0; s < 8; s++) dr(27, 2 + s * .25, 'snare', .34 + s * .07);
for (let s = 0; s < 4; s++) dr(27, 3 + s * .25, 'tom', .58 + s * .08, { freq: 165 - s * 15, pan: -.18 + s * .1 });

// ── CHORUS 2 bars 28-35: full band, trumpet + accordion in octaves ──────────
chorusProg.forEach((c, idx) => {
  const bar = 28 + idx;
  addPah(bar, c, { energy: 1.06, sub: true, rockGuitar: true, walk: true, accStabs: true });
  addTrumpet(bar, chorusMel[idx], .9, 0, .18);
  addAccordion(bar, chorusMel[idx], .58, -12, -.2);
  addAccordion(bar, chorusCounter[idx], .56, 0, -.16);
  addDrums(bar, 'chorus', 1.04, idx === 7);
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .8);
  addBrassStab(bar, 0, CH[c], .32, .5, .12);
  if (idx % 2 === 1) addBrassStab(bar, 2.5, CH[c], .26, .44, -.12);
});

// ── OUTRO / TAG bars 36-39: возврат к первому лупу, блатнячок-кодак ─────────
const outroProg = ['Am', 'G', 'Dm', 'E7'];
outroProg.forEach((c, idx) => {
  const bar = 36 + idx;
  addPah(bar, c, { energy: .86, sub: true, accStabs: idx >= 2 });
  addAccordion(bar, accHook[(idx + 1) % 4], .82, 0, -.16);
  addTrumpet(bar, outroMel[idx], idx === 3 ? .78 : .7, 0, .18);
  addDrums(bar, idx === 3 ? 'pre' : 'verse', .88 + idx * .02, idx === 3);
  if (idx === 0) dr(bar, 0, 'crash', .46);
});
// last-bar "band stop" hits into the loop restart
dr(39, 0, 'kick', .95);
dr(39, 0, 'snare', .86);
dr(39, 2, 'kick', .9);
dr(39, 2, 'snare', .8);
dr(39, 3.5, 'snare', .9);
dr(39, 3.75, 'snare', .96);

renderTrack({
  bpm: 124,
  bars: 40,
  file: 'bokhan_road',
  events,
  delayBeats: 0.5,
  delayFeedback: 0.22,
  delayDamp: 2200,
  tailSec: 3,
  duckDepth: 0.22,
  swingSec: 0.009,
});
