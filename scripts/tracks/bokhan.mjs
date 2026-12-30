// BOKHAN — «ЛЕСНОЙ ДАЛЬНОБОЙ»: original Russian ska-punk / road ballad vibe.
// Accordion, tuba oom-pah, offbeat skank guitar, brass melody, march snare & gritty chugs.
// Mood: night forest highway, truckers, Boomer / Leningrad energy (not a cover).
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
const chorusMel = [
  [[0,'A4',.5],[.5,'C5',.5],[1,'F5',.75],[1.75,'E5',.25],[2,'D5',.5],[2.5,'C5',.5],[3,'A4',.8]],
  [[0,'B4',.5],[.5,'D5',.5],[1,'G5',.75],[1.75,'F5',.25],[2,'E5',.5],[2.5,'D5',.5],[3,'B4',.8]],
  [[0,'C5',.5],[.5,'E5',.5],[1,'G5',.5],[1.5,'E5',.5],[2,'C5',.5],[2.5,'E5',.75],[3.25,'D5',.5]],
  [[0,'C5',.75],[.75,'B4',.25],[1,'A4',.75],[1.75,'C5',.25],[2,'E5',.5],[2.5,'A5',.9]],
  [[0,'A5',.5],[.5,'G5',.5],[1,'F5',.75],[1.75,'E5',.25],[2,'F5',.5],[2.5,'C5',.5],[3,'A4',.8]],
  [[0,'B4',.5],[.5,'D5',.5],[1,'G5',.75],[1.75,'A5',.25],[2,'B5',.5],[2.5,'G5',.5],[3,'D5',.8]],
  [[0,'E5',.75],[.75,'G#5',.25],[1,'B5',.5],[1.5,'G#5',.5],[2,'E5',.5],[2.5,'B4',.5],[3,'G#4',.8]],
  [[0,'E5',.5],[.5,'E5',.5],[1,'G#5',.5],[1.5,'B5',.5],[2,'E5',1.0],[3,'B4',.5],[3.5,'D5',.5]],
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
  } else {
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
  // Tuba oom-pah quarters
  add(bar, 0, 'tuba', { note: r, dur: .34, vel: .92 * energy });
  add(bar, 1, 'tuba', { note: fifth, dur: .3, vel: .74 * energy });
  add(bar, 2, 'tuba', { note: r, dur: .34, vel: .88 * energy });
  add(bar, 3, 'tuba', { note: fifth, dur: .3, vel: .76 * energy });
  if (opts.sub) {
    add(bar, 0, 'synthbass', { note: r, dur: .42, vel: .75, cutoff: 280, envCut: 420, q: 1.2, drive: 1.6 });
    add(bar, 2, 'synthbass', { note: r, dur: .4, vel: .7, cutoff: 260, envCut: 380, q: 1.2, drive: 1.6 });
  }
  // Ska offbeat upstrokes
  const upNotes = crd.map((m) => m + 12);
  for (const bt of [0.5, 1.5, 2.5, 3.5]) {
    add(bar, bt, 'skank', { notes: upNotes, dur: .16, vel: (bt === 3.5 ? .76 : .68) * energy, pan: .18 });
  }
  if (opts.rockGuitar) {
    const g = r + 24;
    for (const bt of [0, 1, 2, 3]) {
      add(bar, bt, 'guitar', { root: g, dur: .28, vel: .68 * energy, pan: -.26 });
    }
  }
}

function addAccordion(bar, pattern, vel = .72, oct = 0) {
  for (const [beat, nt, dur] of pattern) {
    add(bar, beat, 'accordion', { note: n(nt) + oct, dur, vel, pan: -.12 });
  }
}
function addBrassMel(bar, pattern, vel = .82, oct = 0) {
  for (const [beat, nt, dur] of pattern) {
    add(bar, beat, 'brasslead', { note: n(nt) + oct, dur, vel, pan: .16 });
  }
}

// Intro bars 0-3: accordion hook + creeping ska
const introProg = ['Am', 'Am', 'Dm', 'E7'];
introProg.forEach((c, idx) => {
  addPah(idx, c, { energy: .82 + idx * .05, sub: idx >= 2 });
  addAccordion(idx, accHook[idx], .72, 0);
  addDrums(idx, 'intro', .86 + idx * .05, idx === 3);
  if (idx === 3) add(idx, 0, 'brasslead', { note: n('E5'), dur: .8, vel: .65, pan: .2 });
});

// Verse 1 bars 4-11: road swagger
const verseProg = ['Am', 'Am', 'Dm', 'E7', 'Am', 'G', 'F', 'E7'];
for (let rep = 0; rep < 2; rep++) {
  verseProg.forEach((c, idx) => {
    const bar = 4 + rep * 8 + idx;
    addPah(bar, c, { energy: .95 + rep * .04, sub: true, rockGuitar: false });
    addAccordion(bar, accHook[idx % 4], .78 + rep * .05, 0);
    addDrums(bar, 'verse', .94 + rep * .04, idx === 7);
    if (idx === 0) dr(bar, 0, 'crash', .58);
    if (idx === 6) add(bar, 0, 'brass', { notes: CH.F.map((m) => m + 12), dur: .35, vel: .55, pan: .12 });
  });
}

// Chorus bars 20-27 & 32-39 (big brass melody + rock guitar)
for (let rep = 0; rep < 2; rep++) {
  const base = 20 + rep * 12;
  const prog = ['F', 'G', 'C', 'Am', 'F', 'G', 'E7', 'E7'];
  prog.forEach((c, idx) => {
    const bar = base + idx;
    addPah(bar, c, { energy: 1.04, sub: true, rockGuitar: true });
    addBrassMel(bar, chorusMel[idx], .86 + rep * .03, 0);
    if (idx % 4 === 3) addBrassMel(bar, chorusMel[idx], .45, 12);
    addAccordion(bar, accHook[(idx + 1) % 4].map(([b, nt, d]) => [b + .25, nt, d * .7]), .45, 0);
    addDrums(bar, 'chorus', 1.02 + rep * .02, idx === 7);
    if (idx === 0) dr(bar, 0, 'crash', .78);
  });
  // bridge bars 28-31 before second chorus: accordion solo over driving ska
  if (rep === 0) {
    ['Am', 'Dm', 'E7', 'E7'].forEach((c, idx) => {
      const bar = 28 + idx;
      addPah(bar, c, { energy: .98, sub: true, rockGuitar: false });
      addAccordion(bar, accHook[idx], .88, 12);
      addDrums(bar, 'verse', 1.0, idx === 3);
      if (idx === 3) {
        for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'snare', .42 + s * .06);
      }
    });
    add(28, 0, 'brasslead', { note: n('A5'), dur: 1.8, vel: .72, pan: -.2 });
    add(29, 0, 'brasslead', { note: n('F5'), dur: 1.5, vel: .7, pan: .2 });
    add(30, 0, 'brasslead', { note: n('E5'), dur: 1.4, vel: .76, pan: -.2 });
    add(30, 2, 'brasslead', { note: n('G#5'), dur: 1.6, vel: .8, pan: .2 });
  }
}

// Outro bars 40? Wait bars count: intro 0-3, verse 4-19, chorus1 20-27, bridge 28-31, chorus2 32-39 = 40 bars (no 28 in chorus base+12 -> chorus2 base 32, bars 32-39). Good.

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
