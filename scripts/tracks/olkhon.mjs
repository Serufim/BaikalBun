// OLKHON — «СТЕПНОЙ ВЕТЕР»: ethno trip-hop / shamanic steppe groove, 96 BPM.
// Morin-khuur style bowed lead, breathy flute, pentatonic plucks, deep bass, frame drums & bells.
import { makeScore, n, ch } from '../music/score_builder.mjs';
import { renderTrack } from '../music/render_track.mjs';

const Em = ch(['E3', 'G3', 'B3']);
const G  = ch(['G3', 'B3', 'D4']);
const D  = ch(['D3', 'F#3', 'A3']);
const C  = ch(['C3', 'E3', 'G3']);
const Am = ch(['A2', 'C3', 'E3']);
const CH = { Em, G, D, C, Am };
const ROOT = { Em: 'E1', G: 'G1', D: 'D1', C: 'C1', Am: 'A1' };

const verseProg = ['Em', 'G', 'D', 'C', 'Em', 'G', 'D', 'Em'];
const chorusProg = ['C', 'G', 'D', 'Em', 'C', 'G', 'D', 'D'];
const bridgeProg = ['Em', 'C', 'G', 'D'];

const morinVerse = [
  [[0,'E5',1.2, 'B4'],[1.5,'G5',.5],[2,'F#5',.8],[3,'E5',.9]],
  [[0,'D5',.6],[.75,'G5',.7],[1.5,'B5',1.0],[2.75,'A5',.5],[3.25,'G5',.75]],
  [[0,'F#5',1.0, 'D5'],[1.25,'A5',.75],[2,'G5',.7],[2.75,'F#5',.5],[3.25,'D5',.75]],
  [[0,'E5',.8],[1,'G5',.8],[2,'C6',1.1],[3.25,'B5',.75]],
  [[0,'E5',1.2, 'B4'],[1.5,'G5',.5],[2,'F#5',.8],[3,'E5',.9]],
  [[0,'D5',.6],[.75,'G5',.7],[1.5,'B5',1.0],[2.75,'A5',.5],[3.25,'G5',.75]],
  [[0,'F#5',.8],[1,'A5',.7],[1.75,'D6',1.0],[2.75,'C6',.5],[3.25,'A5',.75]],
  [[0,'B5',.8],[1,'G5',.7],[2,'E5',1.2, 'B4']],
];
const chorusMel = [
  [[0,'G5',.7],[.75,'E5',.5],[1.25,'C5',.6],[2,'E5',.75],[2.75,'G5',.7],[3.5,'A5',.5]],
  [[0,'B5',.9],[1,'G5',.8],[2,'D5',.6],[2.5,'G5',.5],[3,'B5',.9]],
  [[0,'A5',.8],[.75,'F#5',.6],[1.5,'D5',.7],[2.25,'F#5',.5],[2.75,'A5',.8],[3.5,'B5',.5]],
  [[0,'G5',.6],[.75,'B5',.8],[1.5,'E5',1.1],[2.75,'G5',.5],[3.25,'B5',.75]],
  [[0,'G5',.7],[.75,'E5',.5],[1.25,'C5',.6],[2,'E5',.75],[2.75,'G5',.7],[3.5,'C6',.6]],
  [[0,'B5',.9],[1,'G5',.8],[2,'D5',.6],[2.5,'G5',.5],[3,'B5',.9]],
  [[0,'A5',.8],[.75,'D6',.6],[1.5,'A5',.7],[2.25,'F#5',.5],[2.75,'D5',.8],[3.5,'F#5',.5]],
  [[0,'D5',1.0],[1,'F#5',.8],[2,'A5',.8],[3,'D6',1.0]],
];

const { events, add, dr } = makeScore();

function addPad(bar, c, vel = .58, bright = 760) {
  const crd = CH[c];
  add(bar, 0, 'pad', { notes: crd, dur: 3.95, vel, bright, attack: .45 });
  add(bar, 0, 'pad', { notes: [crd[0] - 12, crd[2]], dur: 3.95, vel: vel * .5, bright: bright * .7, pan: .18 });
}
function addBass(bar, c, energy = 1) {
  const r = n(ROOT[c]);
  const rr = r + 12;
  add(bar, 0, 'sub808', { note: r, dur: 1.6, vel: .74 * energy });
  add(bar, 1.75, 'synthbass', { note: rr, dur: .5, vel: .7 * energy, cutoff: 220, envCut: 380, q: 1.2, drive: 1.2 });
  add(bar, 2.5, 'sub808', { note: r, dur: 1.25, vel: .68 * energy, slideFrom: rr });
  add(bar, 3.5, 'synthbass', { note: rr + 7, dur: .3, vel: .58 * energy, cutoff: 240, envCut: 350, q: 1.2 });
}
function addPluckArp(bar, c, vel = .46) {
  const crd = CH[c];
  const scale = [crd[0] + 24, crd[2] + 24, crd[1] + 36, crd[2] + 36, crd[0] + 48];
  const seq = [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 1, 3, 4, 3, 2, 1];
  for (let s = 0; s < 12; s++) {
    const beat = s * .33;
    add(bar, beat, 'pluck', {
      note: scale[seq[s % seq.length]], dur: .4, vel: vel * (s % 3 === 0 ? 1.1 : .8),
      pan: s % 2 === 0 ? -.35 : .35, cutoff: 620, envCut: 1800, delay: .4, reverb: .32,
    });
  }
}
function addDrums(bar, mode, energy = 1, fill = false) {
  if (mode === 'intro') {
    dr(bar, 0, 'kick', .7 * energy);
    dr(bar, 2.5, 'kick', .58 * energy);
    dr(bar, 2, 'tom', .55 * energy, { freq: 120, pan: .15 });
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .18 : .13) * energy, { shaker: true, swing: true, pan: s % 2 ? .22 : -.18 });
    if (fill) for (let s = 0; s < 6; s++) dr(bar, 2.5 + s * .25, 'tom', .38 + s * .07, { freq: 150 - s * 8, pan: -.2 + s * .08 });
    return;
  }
  if (mode === 'half') {
    dr(bar, 0, 'kick', .86 * energy);
    dr(bar, 2, 'snare', .66 * energy, { tone: 175 });
    dr(bar, 2.5, 'kick', .64 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .21 : .14) * energy, { shaker: true, swing: true, pan: s % 2 ? .22 : -.18 });
    return;
  }
  // trip-hop steppe stomp
  dr(bar, 0, 'kick', .96 * energy);
  dr(bar, 1.75, 'kick', .64 * energy);
  dr(bar, 2.5, 'kick', .86 * energy);
  dr(bar, 2, 'snare', .76 * energy, { tone: 170 });
  dr(bar, 2, 'clap', .28 * energy);
  dr(bar, 3.75, 'rim', .3 * energy);
  dr(bar, 1, 'tom', .48 * energy, { freq: 155, pan: -.2 });
  dr(bar, 3, 'tom', .56 * energy, { freq: 112, pan: .2 });
  dr(bar, 3.5, 'tom', .42 * energy, { freq: 130 });
  for (let s = 0; s < 8; s++) {
    dr(bar, s * .5, 'hat', (s % 2 ? .22 : .15) * energy, { shaker: true, swing: true, pan: s % 2 ? .22 : -.18 });
  }
  for (let s = 0; s < 4; s++) dr(bar, s * .25 + 0.125, 'hat', .1 * energy, { shaker: true, pan: -.1 });
  if (fill) {
    for (let s = 0; s < 4; s++) dr(bar, 3 + s * .25, 'tom', .55 + s * .08, { freq: 160 - s * 12, pan: -.15 + s * .1 });
  }
}
function addMel(bar, mel, inst = 'morin', vel = .66) {
  for (const [bt, nt, dur, sl] of mel) {
    add(bar, bt, inst, {
      note: n(nt), dur, vel, pan: inst === 'morin' ? -.08 : .1,
      slideFrom: sl ? n(sl) : undefined,
    });
  }
}

// Intro bars 0-3: wind, pad drone, sparse morin phrase, bells
for (let i = 0; i < 4; i++) {
  const c = ['Em', 'Em', 'C', 'D'][i];
  addPad(i, c, .58, 700 + i * 70);
  addBass(i, c, .72);
  addDrums(i, 'intro', .84 + i * .05, i === 3);
  if (i === 0) add(i, 0, 'wind', { durSec: 4 * 4 * 60 / 96, vel: .58, seed: 313, cutoff: 680 });
}
addMel(0, [[0,'E5',1.5,'B4'],[2,'G5',1.2]], 'morin', .6);
addMel(1, [[0,'F#5',1.0,'E5'],[1.5,'A5',1.4]], 'morin', .62);
addMel(2, [[0,'G5',1.5,'E5'],[2,'E5',1.2]], 'morin', .64);
addMel(3, [[0,'F#5',1.2,'D5'],[2,'A5',1.0],[3,'F#5',.8]], 'morin', .66);
add(1, 2, 'bell', { note: n('B5'), dur: 1.5, vel: .38, pan: .25 });
add(3, 1, 'bell', { note: n('D6'), dur: 1.5, vel: .42, pan: -.25 });

// Verse bars 4-11
verseProg.forEach((c, idx) => {
  const bar = 4 + idx;
  addPad(bar, c, .6, 800);
  addBass(bar, c, .92);
  addPluckArp(bar, c, .42);
  addDrums(bar, 'trip', .94, idx === 7);
  addMel(bar, morinVerse[idx], 'morin', .68);
  if (idx === 0) dr(bar, 0, 'crash', .5);
  if (idx % 4 === 2) add(bar, 0, 'bell', { note: CH[c][2] + 24, dur: 1.4, vel: .34, pan: .26 });
});

// Chorus bars 12-19: flute answers + wider drums
chorusProg.forEach((c, idx) => {
  const bar = 12 + idx;
  addPad(bar, c, .66, 960);
  addBass(bar, c, 1.0);
  addPluckArp(bar, c, .46);
  addDrums(bar, 'trip', 1.02, idx === 7);
  addMel(bar, chorusMel[idx], 'morin', .72);
  if (idx < 4) addMel(bar, chorusMel[(idx + 2) % 8].slice(0, 3), 'flute', .45);
  if (idx % 4 === 0) dr(bar, 0, 'crash', .68);
});

// Bridge bars 20-23: flute solo & shamanic pulse
bridgeProg.forEach((c, idx) => {
  const bar = 20 + idx;
  addPad(bar, c, .7, 760);
  addBass(bar, c, .78);
  addDrums(bar, idx < 3 ? 'half' : 'trip', .82, idx === 3);
  const phrase = [
    [[0,'B4',.8],[1,'E5',1.0],[2,'G5',.6],[2.75,'F#5',1.0]],
    [[0,'E5',.8],[1,'G5',.8],[2,'C6',1.2],[3.25,'B5',.7]],
    [[0,'D6',.8],[1,'B5',.8],[2,'G5',.8],[3,'B5',.9]],
    [[0,'A5',1.0],[1.5,'F#5',.8],[2.5,'D5',1.0]],
  ][idx];
  addMel(bar, phrase, 'flute', .72);
  addMel(bar, phrase.slice(0, 2).map(([b, nt, d]) => [b + .25, nt, d]), 'morin', .42);
  if (idx === 0) add(bar, 0, 'sweep', { durSec: 4 * 60 / 96 * 3, vel: .32, up: true, seed: 404 });
});
for (let s = 0; s < 8; s++) dr(23, 2 + s * .25, 'tom', .36 + s * .06, { freq: 145 - s * 5, pan: -.2 + s * .06 });

// Final chorus bars 24-31
chorusProg.forEach((c, idx) => {
  const bar = 24 + idx;
  addPad(bar, c, .68, 1050);
  addBass(bar, c, 1.04);
  addPluckArp(bar, c, .48);
  addDrums(bar, 'trip', 1.05, idx === 7);
  addMel(bar, chorusMel[idx], 'morin', .76);
  if (idx < 4) addMel(bar, chorusMel[(idx + 2) % 8].slice(0, 3), 'flute', .48);
  add(bar, 0, 'brass', { notes: CH[c].map((m) => m + 12), dur: .42, vel: .38, pan: .1 });
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .72);
});

renderTrack({
  bpm: 96,
  bars: 32,
  file: 'olkhon_steppe',
  events,
  delayBeats: 0.75,
  delayFeedback: 0.36,
  delayDamp: 2400,
  tailSec: 4,
  duckDepth: 0.34,
  swingSec: 0.012,
});
