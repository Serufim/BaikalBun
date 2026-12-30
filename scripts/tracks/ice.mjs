// BAIKAL ICE — «МОРОЗ»: icy coldwave / ambient trap, 108 BPM.
// Frozen bells, glassy pads, breathy flute, deep sliding sub-bass, sparse crisp trap drums & wind.
import { makeScore, n, ch } from '../music/score_builder.mjs';
import { renderTrack } from '../music/render_track.mjs';

const Fsm = ch(['F#3', 'A3', 'C#4']);
const D   = ch(['D3', 'F#3', 'A3']);
const A   = ch(['A3', 'C#4', 'E4']);
const E   = ch(['E3', 'G#3', 'B3']);
const Bm  = ch(['B2', 'D3', 'F#3']);
const CH = { Fsm, D, A, E, Bm };
const ROOT = { Fsm: 'F#1', D: 'D1', A: 'A1', E: 'E1', Bm: 'B1' };

const verseProg = ['Fsm', 'D', 'A', 'E', 'Fsm', 'D', 'A', 'E'];
const chorusProg = ['D', 'A', 'E', 'Fsm', 'D', 'A', 'E', 'E'];
const bridgeProg = ['Bm', 'D', 'A', 'E'];

const bellHook = [
  [[0,'F#5',.8],[.75,'A5',.5],[1.5,'C#6',1.0],[2.75,'B5',.5],[3.25,'A5',.75]],
  [[0,'D6',.9],[1,'A5',.6],[1.75,'F#5',.8],[2.5,'A5',.7],[3.25,'D6',.6]],
  [[0,'E6',.9],[1,'C#6',.7],[1.75,'A5',.8],[2.5,'C#6',.7],[3.25,'E6',.6]],
  [[0,'B5',1.0],[1.25,'G#5',.7],[2,'E5',.8],[2.75,'G#5',.6],[3.5,'B5',.5]],
  [[0,'F#6',.8],[.75,'C#6',.6],[1.5,'A5',.8],[2.25,'C#6',.6],[2.75,'F#6',.7],[3.5,'E6',.5]],
  [[0,'D6',.8],[.75,'F#6',.6],[1.5,'A6',.9],[2.5,'F#6',.6],[3.25,'D6',.7]],
  [[0,'C#6',.9],[1,'E6',.7],[1.75,'A5',.8],[2.5,'E6',.6],[3.25,'A6',.7]],
  [[0,'G#5',.9],[1,'B5',.7],[1.75,'E6',.9],[2.75,'D6',.5],[3.25,'B5',.8]],
];
const chorusBell = [
  [[0,'D6',1.0],[1,'F#6',.6],[1.5,'A6',1.0],[2.5,'F#6',.6],[3.25,'D6',.8]],
  [[0,'E6',1.0],[1,'C#6',.6],[1.5,'A5',.9],[2.5,'C#6',.7],[3.25,'E6',.8]],
  [[0,'B5',1.0],[1,'G#5',.7],[1.5,'E6',.9],[2.5,'B5',.6],[3.25,'G#5',.8]],
  [[0,'F#6',1.1],[1.25,'C#6',.7],[2,'A5',.8],[2.75,'C#6',.6],[3.25,'F#6',.8]],
  [[0,'A6',1.0],[1,'F#6',.6],[1.5,'D6',1.0],[2.5,'F#6',.6],[3.25,'A6',.8]],
  [[0,'E6',1.0],[1,'C#6',.6],[1.5,'A5',.9],[2.5,'C#6',.7],[3.25,'E6',.8]],
  [[0,'B5',1.0],[1,'E6',.7],[1.5,'G#6',.9],[2.5,'E6',.6],[3.25,'B5',.8]],
  [[0,'E5',.9],[1,'G#5',.7],[2,'B5',1.0],[3,'E6',1.2]],
];

const { events, add, dr } = makeScore();

function addPad(bar, c, vel = .6, bright = 900) {
  const crd = CH[c];
  add(bar, 0, 'pad', { notes: crd, dur: 3.95, vel, bright, attack: .5 });
  add(bar, 0, 'pad', { notes: crd.map((m) => m + 12), dur: 3.95, vel: vel * .4, bright: bright * 1.3, pan: -.12 });
  add(bar, 0, 'pad', { notes: [crd[0] - 12], dur: 3.95, vel: vel * .42, bright: 520, pan: .1 });
}
function addBass(bar, c, energy = 1, sparse = false) {
  const r = n(ROOT[c]);
  const o = r + 12;
  if (sparse) {
    add(bar, 0, 'sub808', { note: r, dur: 1.7, vel: .72 * energy });
    add(bar, 2.5, 'sub808', { note: o, dur: .65, vel: .62 * energy, slideFrom: r });
    return;
  }
  add(bar, 0, 'sub808', { note: r, dur: .9, vel: .82 * energy });
  add(bar, 1.25, 'sub808', { note: o, dur: .36, vel: .68 * energy, slideFrom: r });
  add(bar, 2.0, 'sub808', { note: r, dur: .7, vel: .78 * energy, slideFrom: o });
  add(bar, 3.0, 'sub808', { note: o, dur: .3, vel: .66 * energy });
  add(bar, 3.5, 'synthbass', { note: o + 7, dur: .35, vel: .55 * energy, cutoff: 300, envCut: 500, q: 2.0 });
}
function addBellArp(bar, c, vel = .4) {
  const crd = CH[c];
  const tones = [crd[0] + 24, crd[1] + 24, crd[2] + 24, crd[0] + 36];
  const seq = [0, 1, 2, 3, 2, 1, 3, 2];
  for (let s = 0; s < 8; s++) {
    add(bar, s * .5, 'bell', {
      note: tones[seq[s]], dur: .55, vel: vel * (s % 2 === 0 ? 1.0 : .76),
      pan: s % 2 === 0 ? -.3 : .3,
    });
  }
}
function addDrums(bar, mode, energy = 1, fill = false) {
  if (mode === 'intro') {
    dr(bar, 0, 'kick', .72 * energy);
    dr(bar, 2.5, 'kick', .52 * energy);
    dr(bar, 2, 'rim', .42 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .16 : .12) * energy, { swing: true, pan: s % 2 ? .22 : -.2 });
    if (fill) for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'trapSnare', (.28 + s * .05) * energy, { tone: 220 });
    return;
  }
  if (mode === 'half') {
    dr(bar, 0, 'kick', .86 * energy);
    dr(bar, 2, 'trapSnare', .7 * energy, { tone: 215 });
    dr(bar, 2, 'clap', .26 * energy);
    dr(bar, 2.75, 'kick', .56 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .2 : .13) * energy, { swing: true, pan: s % 2 ? .22 : -.2 });
    return;
  }
  // cold trap groove
  dr(bar, 0, 'kick', .96 * energy);
  dr(bar, 0.75, 'kick', .62 * energy);
  dr(bar, 2, 'trapSnare', .86 * energy, { tone: 215 });
  dr(bar, 2, 'clap', .32 * energy);
  dr(bar, 2.75, 'kick', .78 * energy);
  dr(bar, 3.5, 'trapSnare', .42 * energy, { tone: 225 });
  for (let s = 0; s < 16; s++) {
    const open = s === 6 || s === 14;
    dr(bar, s * .25, 'hat', (open ? .26 : (s % 2 === 0 ? .2 : .11)) * energy, { open, swing: true, pan: s % 2 ? .18 : -.18 });
  }
  if (mode === 'final') {
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', .12 * energy, { open: true, pan: .3 });
  }
  if (fill) {
    for (let s = 0; s < 4; s++) dr(bar, 3 + s * .25, 'trapSnare', .6 + s * .08, { tone: 220 + s * 5 });
    dr(bar, 3.25, 'tom', .7 * energy, { freq: 140, pan: .1 });
  }
}
function addBellMel(bar, mel, vel = .56, octDouble = false) {
  for (const [bt, nt, dur] of mel) {
    add(bar, bt, 'bell', { note: n(nt), dur: dur * 1.25, vel, pan: bt % 1 === 0 ? -.14 : .14 });
    if (octDouble) add(bar, bt, 'bell', { note: n(nt) - 12, dur: dur * 1.1, vel: vel * .45, pan: .05 });
  }
}
function addFluteLine(bar, mel, vel = .45) {
  for (const [bt, nt, dur] of mel) {
    add(bar, bt, 'flute', { note: n(nt) - 12, dur, vel, pan: .12, seed: bar * 17 });
  }
}

// Intro bars 0-3: wind + pads + cold bell arp
for (let i = 0; i < 4; i++) {
  const c = ['Fsm', 'D', 'A', 'E'][i];
  addPad(i, c, .58, 720 + i * 100);
  addBass(i, c, .68, true);
  addBellArp(i, c, .32 + i * .03);
  addDrums(i, 'intro', .84 + i * .05, i === 3);
  if (i === 0) add(i, 0, 'wind', { durSec: 4 * 4 * 60 / 108, vel: .65, seed: 909, cutoff: 620 });
}
addBellMel(0, [[0,'C#6',1.4],[2,'A5',1.0]], .44);
addBellMel(1, [[0,'F#6',1.2],[2,'D6',1.2]], .46);
addBellMel(2, [[0,'E6',1.2],[2,'C#6',1.0]], .48);
addBellMel(3, [[0,'B5',1.0],[1.5,'E6',1.2],[3,'G#6',.9]], .5);

// Verse bars 4-11
verseProg.forEach((c, idx) => {
  const bar = 4 + idx;
  addPad(bar, c, .6, 850 + idx * 25);
  addBass(bar, c, .88, false);
  addBellArp(bar, c, .34);
  addDrums(bar, 'half', .9, idx === 7);
  addBellMel(bar, bellHook[idx], .5);
  if (idx % 4 === 0) add(bar, 0, 'wind', { durSec: 4 * 60 / 108 * 4, vel: .38, seed: 930 + idx, cutoff: 700 });
  if (idx === 0) dr(bar, 0, 'crash', .46);
  if (idx === 4) addFluteLine(bar, bellHook[idx], .34);
});
addFluteLine(5, bellHook[1], .32);
addFluteLine(7, bellHook[3], .36);

// Chorus/drop bars 12-19
chorusProg.forEach((c, idx) => {
  const bar = 12 + idx;
  addPad(bar, c, .66, 1040 + idx * 30);
  addBass(bar, c, 1.0, false);
  addBellArp(bar, c, .38);
  addDrums(bar, 'trap', 1.02, idx === 7);
  addBellMel(bar, chorusBell[idx], .58, true);
  addFluteLine(bar, chorusBell[idx], .4);
  add(bar, 0, 'brass', { notes: CH[c].map((m) => m + 12), dur: .42, vel: .32, pan: .12 });
  if (idx % 4 === 0) dr(bar, 0, 'crash', .64);
});

// Bridge bars 20-23: frozen breakdown
bridgeProg.forEach((c, idx) => {
  const bar = 20 + idx;
  addPad(bar, c, .72, 820 + idx * 100);
  addBass(bar, c, .72, true);
  addBellArp(bar, c, .34);
  addDrums(bar, idx < 3 ? 'intro' : 'half', .84, idx === 3);
  const phrase = [
    [[0,'F#6',1.2],[1.5,'D6',.9],[2.5,'B5',1.0]],
    [[0,'A5',1.0],[1.25,'D6',1.0],[2.5,'F#6',1.2]],
    [[0,'E6',1.2],[1.5,'C#6',.8],[2.5,'A5',1.0]],
    [[0,'B5',.9],[1,'E6',.9],[2,'G#6',1.0],[3,'B6',.9]],
  ][idx];
  addBellMel(bar, phrase, .55);
  addFluteLine(bar, phrase, .44);
  if (idx === 0) add(bar, 0, 'sweep', { durSec: 4 * 60 / 108 * 3, vel: .34, up: true, seed: 613 });
});
for (let s = 0; s < 8; s++) dr(23, 2 + s * .25, 'trapSnare', .34 + s * .06, { tone: 220 });

// Final bars 24-31
chorusProg.forEach((c, idx) => {
  const bar = 24 + idx;
  addPad(bar, c, .7, 1120 + idx * 30);
  addBass(bar, c, 1.05, false);
  addBellArp(bar, c, .4);
  addDrums(bar, 'final', 1.05, idx === 7);
  addBellMel(bar, chorusBell[idx], .62, true);
  addFluteLine(bar, chorusBell[idx], .44);
  add(bar, 0, 'brass', { notes: CH[c].map((m) => m + 12), dur: .42, vel: .35, pan: .12 });
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .66);
});

renderTrack({
  bpm: 108,
  bars: 32,
  file: 'baikal_ice_frost',
  events,
  delayBeats: 0.75,
  delayFeedback: 0.42,
  delayDamp: 3200,
  tailSec: 5,
  duckDepth: 0.38,
});
