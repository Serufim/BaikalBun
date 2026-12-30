// RETROWAVE — «NEON HIGHWAY»: lush outrun synthwave drive, 110 BPM, 40 bars.
// Four-on-the-floor drums, 16th pulse bass, glassy plucks, wide string pads, soaring saw lead & brass.
import { makeScore, n, ch } from '../music/score_builder.mjs';
import { renderTrack } from '../music/render_track.mjs';

const Am = ch(['A3', 'C4', 'E4']);
const F  = ch(['F3', 'A3', 'C4']);
const C  = ch(['C3', 'E3', 'G3']);
const G  = ch(['G3', 'B3', 'D4']);
const Dm = ch(['D3', 'F3', 'A3']);
const E7 = ch(['E3', 'G#3', 'B3', 'D4']);
const CH = { Am, F, C, G, Dm, E7 };
const ROOT = { Am: 'A2', F: 'F2', C: 'C2', G: 'G2', Dm: 'D2', E7: 'E2' };

const secA = [
  ['Am', [[0,'A4',.5],[.5,'C5',.5],[1,'E5',.75],[1.75,'D5',.25],[2,'C5',.5],[2.5,'E5',1.25]]],
  ['F',  [[0,'F5',.5],[.5,'E5',.25],[.75,'C5',.75],[1.5,'A4',.5],[2,'C5',.5],[2.5,'E5',1.25]]],
  ['C',  [[0,'G5',.5],[.5,'E5',.5],[1,'D5',.5],[1.5,'E5',.75],[2,'G5',.5],[2.5,'C6',1.0]]],
  ['G',  [[0,'B5',.75],[.75,'A5',.25],[1,'G5',.5],[1.5,'D5',.75],[2,'E5',.5],[2.5,'G5',1.0]]],
  ['Am', [[0,'A5',.5],[.5,'C6',.5],[1,'B5',.25],[1.25,'A5',.75],[2,'E5',.5],[2.5,'G5',.5],[3,'A5',.75]]],
  ['F',  [[0,'C6',.5],[.5,'A5',.5],[1,'F5',.75],[1.75,'G5',.25],[2,'A5',.5],[2.5,'C6',1.0]]],
  ['G',  [[0,'B5',.5],[.5,'D6',.5],[1,'C6',.25],[1.25,'B5',.5],[1.75,'A5',.25],[2,'G5',.75],[3,'B5',.75]]],
  ['E7', [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.75],[1.75,'A5',.25],[2,'G#5',.5],[2.5,'E5',.5],[3,'B4',.85]]],
];
const secB = [
  ['F',  [[0,'F5',.75],[.75,'A5',.25],[1,'C6',.75],[1.75,'A5',.25],[2,'F5',.5],[2.5,'A5',.5],[3,'C6',.75]]],
  ['G',  [[0,'G5',.75],[.75,'B5',.25],[1,'D6',.75],[1.75,'B5',.25],[2,'G5',.5],[2.5,'B5',.5],[3,'D6',.75]]],
  ['Am', [[0,'E6',.5],[.5,'C6',.5],[1,'A5',.5],[1.5,'C6',.5],[2,'E6',.75],[2.75,'D6',.25],[3,'C6',.75]]],
  ['C',  [[0,'G5',.5],[.5,'C6',.5],[1,'E6',.75],[1.75,'D6',.25],[2,'C6',.5],[2.5,'G5',.5],[3,'E5',.95]]],
  ['F',  [[0,'A5',.75],[.75,'C6',.25],[1,'F6',.75],[1.75,'E6',.25],[2,'C6',.5],[2.5,'A5',.5],[3,'C6',.75]]],
  ['G',  [[0,'B5',.75],[.75,'D6',.25],[1,'G6',.75],[1.75,'F6',.25],[2,'D6',.5],[2.5,'B5',.5],[3,'D6',.75]]],
  ['Dm', [[0,'D5',.5],[.5,'F5',.5],[1,'A5',.5],[1.5,'D6',.75],[2,'C6',.25],[2.25,'A5',.5],[3,'F5',.75]]],
  ['E7', [[0,'E5',.5],[.5,'G#5',.5],[1,'B5',.5],[1.5,'D6',.5],[2,'E6',1.0],[3,'B5',.5],[3.5,'G#5',.5]]],
];
const secBreak = [
  ['F',  [[0,'C6',.75],[1,'A5',.75],[2,'F5',.75],[3,'A5',.9]]],
  ['G',  [[0,'D6',.75],[1,'B5',.75],[2,'G5',.75],[3,'B5',.9]]],
  ['Am', [[0,'E6',.75],[1,'C6',.75],[2,'A5',.75],[3,'C6',.9]]],
  ['E7', [[0,'B5',.5],[.5,'G#5',.5],[1,'E5',.5],[1.5,'B4',.5],[2,'E5',.5],[2.5,'G#5',.5],[3,'B5',.5],[3.5,'D6',.5]]],
];

const { events, add, dr } = makeScore();

function addPad(bar, c, vel = .56, bright = 1450) {
  const crd = CH[c];
  add(bar, 0, 'pad', { notes: crd, dur: 3.92, vel, bright, attack: .16 });
  add(bar, 0, 'pad', { notes: crd.map((m) => m + 12), dur: 3.92, vel: vel * .55, bright: bright * 1.2, pan: -.16 });
}
function addArp(bar, c, vel = .44) {
  const crd = CH[c];
  const tones = crd.length >= 4
    ? crd.slice(0, 4).map((m) => m + 12)
    : [crd[0] + 12, crd[1] + 12, crd[2] + 12, crd[0] + 24];
  const seq = [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 2, 3, 2, 1];
  for (let s = 0; s < 16; s++) {
    const acc = s % 4 === 0 ? 1.15 : s % 2 === 0 ? 1.0 : .78;
    add(bar, s * .25, 'pluck', {
      note: tones[seq[s]], dur: .24, vel: vel * acc, pan: s % 2 === 0 ? -.36 : .36,
      cutoff: 900, envCut: 2600, delay: .32, reverb: .2,
    });
  }
}
function addBass(bar, c, drive = true, velScale = 1) {
  const r = n(ROOT[c]);
  const pat = drive
    ? [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 7, 12]
    : [0, 0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 7, 12, 7];
  for (let s = 0; s < 16; s++) {
    const vel = (s % 4 === 0 ? .82 : s % 4 === 2 ? .68 : .58) * velScale;
    add(bar, s * .25, 'synthbass', { note: r + pat[s], dur: .17, vel, cutoff: 520, envCut: 1250, q: 2.0, drive: 1.5 });
  }
}
function addDrums(bar, opts = {}) {
  const { energy = 1, four = true, fill = false, ride = false, snare = true } = opts;
  dr(bar, 0, 'kick', .98 * energy);
  if (four) { dr(bar, 1, 'kick', .86 * energy); dr(bar, 2, 'kick', .95 * energy); dr(bar, 3, 'kick', .86 * energy); }
  else { dr(bar, 2.25, 'kick', .76 * energy); }
  if (snare) {
    dr(bar, 1, 'snare', .88 * energy, { tone: 195 }); dr(bar, 1, 'clap', .38 * energy);
    dr(bar, 3, 'snare', .92 * energy, { tone: 195 }); dr(bar, 3, 'clap', .4 * energy);
  }
  for (let s = 0; s < 16; s++) {
    const open = s % 4 === 2;
    dr(bar, s * .25, 'hat', (open ? .25 : (s % 2 === 0 ? .19 : .11)) * energy, { open, swing: true });
  }
  if (ride) for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', .12 * energy, { open: true, pan: .28 });
  if (fill) {
    dr(bar, 2.5, 'trapSnare', .55 * energy, { tone: 200 });
    dr(bar, 2.75, 'snare', .72 * energy, { tone: 195 });
    dr(bar, 3, 'tom', .78 * energy, { freq: 165, pan: -.2 });
    dr(bar, 3.25, 'tom', .82 * energy, { freq: 135 });
    dr(bar, 3.5, 'tom', .88 * energy, { freq: 105, pan: .2 });
    dr(bar, 3.75, 'snare', .95 * energy, { tone: 200 });
  }
}
function addLead(bar, mel, opts = {}) {
  const { vel = .72, double = false, bell = false, oct = 0 } = opts;
  mel.forEach(([bt, nt, dur], i) => {
    const m = n(nt) + oct;
    add(bar, bt, 'sawlead', { note: m, dur, vel, pan: i % 2 === 0 ? -.06 : .06, cutoff: 1500, envCut: 2200, delay: .28, reverb: .22 });
    if (double) add(bar, bt, 'sawlead', { note: m + 12, dur: dur * .85, vel: vel * .34, pan: i % 2 === 0 ? .2 : -.2, cutoff: 1700, envCut: 1800 });
    if (bell && i % 2 === 0) add(bar, bt + .25, 'bell', { note: m + 12, dur: dur * 1.3, vel: .28, pan: i % 2 === 0 ? .28 : -.28 });
  });
}
function addStab(bar, c, beat = 0, dur = .36, vel = .5) {
  add(bar, beat, 'brass', { notes: CH[c].map((m) => m + 12), dur, vel, pan: -.16 });
}

// Intro bars 0-3
[['Am', 'A2'], ['Am', 'A2'], ['F', 'F2'], ['G', 'G2']].forEach(([c], idx) => {
  addPad(idx, c, .5 + idx * .04, 1050 + idx * 120);
  addArp(idx, c, .34 + idx * .04);
  addBass(idx, c, idx >= 2, idx < 2 ? .62 : .8);
  if (idx === 0) {
    dr(idx, 0, 'crash', .46);
    for (let s = 0; s < 8; s++) dr(idx, s * .5, 'hat', s % 2 ? .17 : .13, { open: s % 2 === 1, swing: true });
    dr(idx, 0, 'kick', .66); dr(idx, 2, 'kick', .6);
  } else if (idx === 1) {
    addDrums(idx, { energy: .76, snare: false, four: true });
  } else {
    addDrums(idx, { energy: idx === 2 ? .84 : .92, fill: idx === 3 });
    if (idx === 2) addStab(idx, c, 0, .34, .4);
    if (idx === 3) for (let s = 0; s < 8; s++) dr(idx, 2 + s * .25, 'trapSnare', .32 + s * .06, { tone: 200 });
  }
});

// Theme A bars 4-11
secA.forEach(([c, mel], idx) => {
  const bar = 4 + idx;
  if (idx === 0) dr(bar, 0, 'crash', .68);
  addPad(bar, c, .58, 1350);
  addArp(bar, c, .42);
  addBass(bar, c, true, .94);
  addDrums(bar, { energy: .95, four: true, fill: idx === 3 || idx === 7 });
  addLead(bar, mel, { vel: .72, bell: idx === 4 });
  if (idx === 0 || idx === 4) addStab(bar, c, 0, .4, .5);
});

// Theme B bars 12-19
secB.forEach(([c, mel], idx) => {
  const bar = 12 + idx;
  if (idx === 0) dr(bar, 0, 'crash', .76);
  addPad(bar, c, .64, 1600);
  addArp(bar, c, .46);
  addBass(bar, c, true, 1.0);
  addDrums(bar, { energy: 1.02, four: true, fill: idx === 3 || idx === 7, ride: true });
  addLead(bar, mel, { vel: .76, double: true, bell: idx === 0 });
  addStab(bar, c, 0, .36, .54);
  if (idx % 2 === 1) addStab(bar, c, 2.5, .28, .44);
  addEPiano(bar, c);
});
function addEPiano(bar, c) {
  add(bar, 0, 'epiano', { notes: CH[c].map((m) => m + 12), dur: 1.6, vel: .34, pan: .12 });
}

// Breakdown bars 20-23
secBreak.forEach(([c, mel], idx) => {
  const bar = 20 + idx;
  if (idx === 0) dr(bar, 0, 'crash', .42);
  addPad(bar, c, .68, 1150 + idx * 120);
  addArp(bar, c, .4);
  addBass(bar, c, false, idx === 3 ? .82 : .64);
  addLead(bar, mel, { vel: .62, bell: true });
  addEPiano(bar, c);
  if (idx === 0) { dr(bar, 0, 'kick', .54); dr(bar, 2, 'kick', .5); }
  else if (idx === 1) { dr(bar, 0, 'kick', .62); dr(bar, 2, 'kick', .58); for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', s % 2 ? .18 : .13, { open: s % 2 === 1 }); }
  else if (idx === 2) addDrums(bar, { energy: .74, four: true, snare: false });
  else {
    addDrums(bar, { energy: .9, four: true, ride: false, fill: true });
    for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'snare', .42 + s * .07, { tone: 200 });
  }
});

// Theme A2 bars 24-31
secA.forEach(([c, mel], idx) => {
  const bar = 24 + idx;
  if (idx === 0) dr(bar, 0, 'crash', .78);
  addPad(bar, c, .62, 1500);
  addArp(bar, c, .46);
  addBass(bar, c, true, 1.0);
  addDrums(bar, { energy: .98, four: true, fill: idx === 3 || idx === 7, ride: idx >= 4 });
  addLead(bar, mel, { vel: .76, double: true, bell: idx === 4 });
  addEPiano(bar, c);
  addStab(bar, c, 0, .36, .52);
});

// Theme B2 bars 32-39
secB.forEach(([c, mel], idx) => {
  const bar = 32 + idx;
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .82);
  addPad(bar, c, .68, 1700);
  addArp(bar, c, .48);
  addBass(bar, c, true, 1.04);
  addDrums(bar, { energy: 1.06, four: true, fill: idx === 3 || idx === 7, ride: true });
  addLead(bar, mel, { vel: .8, double: true, bell: idx === 0 });
  addEPiano(bar, c);
  addStab(bar, c, 0, .38, .58);
  addStab(bar, c, 2.5, .28, .46);
  if (idx === 7) {
    for (let s = 0; s < 4; s++) dr(bar, 2 + s * .25, 'snare', .55 + s * .08, { tone: 200 });
    dr(bar, 3, 'tom', .78, { freq: 165, pan: -.2 });
    dr(bar, 3.25, 'tom', .82, { freq: 135 });
    dr(bar, 3.5, 'tom', .88, { freq: 105, pan: .2 });
    dr(bar, 3.75, 'snare', .96, { tone: 205 });
  }
});

renderTrack({
  bpm: 110,
  bars: 40,
  file: 'retrowave_neon',
  events,
  delayBeats: 0.75,
  delayFeedback: 0.38,
  delayDamp: 3000,
  tailSec: 4,
  duckDepth: 0.26,
  swingSec: 0.008,
});
