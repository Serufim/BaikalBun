// BAIKAL COAST — «ХОЛОДНАЯ ВОЛНА»: windswept coastal synth-rock / indie drive, 102 BPM.
// Wide string pads, glassy plucked arps, warm bass, live-ish drums, flute/saw melody & bells.
import { makeScore, n, ch } from '../music/score_builder.mjs';
import { renderTrack } from '../music/render_track.mjs';

const Dm = ch(['D3', 'F3', 'A3']);
const Bb = ch(['Bb2', 'D3', 'F3']);
const F  = ch(['F3', 'A3', 'C4']);
const C  = ch(['C3', 'E3', 'G3']);
const G  = ch(['G3', 'B3', 'D4']);
const Am = ch(['A2', 'C3', 'E3']);
const CH = { Dm, Bb, F, C, G, Am };
const ROOT = { Dm: 'D2', Bb: 'Bb1', F: 'F2', C: 'C2', G: 'G2', Am: 'A1' };

const verseProg = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'F', 'C'];
const chorusProg = ['F', 'C', 'G', 'Dm', 'Bb', 'F', 'C', 'C'];
const bridgeProg = ['Bb', 'F', 'C', 'Dm'];

const verseMel = [
  [[0,'A4',.75],[.75,'D5',.25],[1,'F5',.75],[2,'E5',.5],[2.5,'D5',.5],[3,'C5',.8]],
  [[0,'D5',.75],[.75,'F5',.25],[1,'Bb5',.75],[2,'A5',.5],[2.5,'F5',.5],[3,'D5',.8]],
  [[0,'C5',.75],[.75,'F5',.25],[1,'A5',.75],[2,'G5',.5],[2.5,'F5',.5],[3,'C5',.8]],
  [[0,'E5',.75],[.75,'G5',.25],[1,'C6',.75],[2,'D6',.5],[2.5,'C6',.5],[3,'G5',.8]],
  [[0,'A5',.75],[.75,'G5',.25],[1,'F5',.75],[2,'D5',.5],[2.5,'F5',.5],[3,'A5',.8]],
  [[0,'Bb5',.75],[.75,'A5',.25],[1,'F5',.75],[2,'D5',.5],[2.5,'F5',.5],[3,'D5',.8]],
  [[0,'C5',.75],[.75,'F5',.25],[1,'A5',.75],[2,'C6',1.0],[3,'A5',.8]],
  [[0,'G5',.75],[.75,'E5',.25],[1,'C5',.75],[2,'E5',.5],[2.5,'G5',.5],[3,'C6',.9]],
];
const chorusMel = [
  [[0,'A5',1.0],[1,'C6',.5],[1.5,'A5',.5],[2,'F5',.75],[3,'A5',.8]],
  [[0,'G5',1.0],[1,'C6',.5],[1.5,'G5',.5],[2,'E5',.75],[3,'G5',.8]],
  [[0,'D6',1.0],[1,'B5',.5],[1.5,'D6',.5],[2,'G5',.75],[3,'B5',.8]],
  [[0,'A5',1.0],[1,'D6',.5],[1.5,'C6',.5],[2,'A5',.75],[3,'F5',.8]],
  [[0,'Bb5',1.0],[1,'D6',.5],[1.5,'F6',.5],[2,'D6',.75],[3,'Bb5',.8]],
  [[0,'A5',1.0],[1,'C6',.5],[1.5,'A5',.5],[2,'F5',.75],[3,'A5',.8]],
  [[0,'G5',.75],[.75,'C6',.25],[1,'E6',.75],[1.75,'D6',.25],[2,'C6',.5],[2.5,'G5',.5],[3,'E5',.9]],
  [[0,'G5',.5],[.5,'C6',.5],[1,'E6',.75],[1.75,'D6',.25],[2,'C6',1.0],[3,'G5',.8]],
];

const { events, add, dr } = makeScore();

function addPad(bar, c, vel = .58, bright = 980) {
  const crd = CH[c];
  add(bar, 0, 'pad', { notes: crd, dur: 3.92, vel, bright, attack: .25 });
  add(bar, 0, 'pad', { notes: crd.map((m) => m + 12), dur: 3.92, vel: vel * .42, bright: bright * 1.15, pan: -.15 });
}
function addBass(bar, c, energy = 1, style = 'drive') {
  const r = n(ROOT[c]);
  if (style === 'half') {
    add(bar, 0, 'synthbass', { note: r, dur: 1.4, vel: .84 * energy, cutoff: 300, envCut: 500, q: 1.4 });
    add(bar, 2.5, 'synthbass', { note: r + 12, dur: .5, vel: .7 * energy, cutoff: 320, envCut: 700, q: 1.4 });
    return;
  }
  const pat = [[0, 0, .48], [.75, 0, .22], [1, 7, .22], [1.5, 0, .22], [2, 0, .4], [2.75, 12, .22], [3.25, 7, .22], [3.5, 0, .3]];
  for (const [bt, semi, dur] of pat) {
    add(bar, bt, 'synthbass', { note: r + semi, dur, vel: (bt === 0 || bt === 2 ? .82 : .68) * energy, cutoff: 340, envCut: 850, q: 1.8, drive: 1.3 });
  }
}
function addArp(bar, c, vel = .52, bright = 1800) {
  const crd = CH[c];
  const tones = [crd[0] + 24, crd[1] + 24, crd[2] + 24, crd[0] + 36];
  const seq = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 3, 2, 1, 0];
  for (let s = 0; s < 16; s++) {
    const b = s * .25;
    add(bar, b, 'pluck', {
      note: tones[seq[s]], dur: .42, vel: vel * (s % 4 === 0 ? 1.1 : s % 2 === 0 ? .95 : .72),
      pan: s % 2 === 0 ? -.32 : .32, cutoff: 700, envCut: bright, delay: .34, reverb: .24,
    });
  }
}
function addDrums(bar, mode, energy = 1, fill = false) {
  if (mode === 'soft') {
    dr(bar, 0, 'kick', .74 * energy);
    dr(bar, 2, 'kick', .68 * energy);
    dr(bar, 1, 'rim', .42 * energy);
    dr(bar, 3, 'rim', .46 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .18 : .14) * energy, { open: s % 2 === 1, swing: true });
    if (fill) for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'trapSnare', (.32 + s * .06) * energy, { tone: 185 });
    return;
  }
  if (mode === 'half') {
    dr(bar, 0, 'kick', .84 * energy);
    dr(bar, 2.5, 'kick', .62 * energy);
    dr(bar, 2, 'snare', .72 * energy, { tone: 195 });
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', (s % 2 ? .22 : .15) * energy, { open: s % 2 === 1, swing: true });
    return;
  }
  dr(bar, 0, 'kick', .97 * energy);
  dr(bar, 1.5, 'kick', .68 * energy);
  dr(bar, 2, 'kick', .9 * energy);
  dr(bar, 3.25, 'kick', .62 * energy);
  dr(bar, 1, 'snare', .86 * energy, { tone: 186 });
  dr(bar, 1, 'clap', .28 * energy);
  dr(bar, 3, 'snare', .92 * energy, { tone: 186 });
  dr(bar, 3, 'clap', .3 * energy);
  for (let s = 0; s < 16; s++) {
    const open = s % 4 === 2;
    dr(bar, s * .25, 'hat', (open ? .25 : (s % 2 === 0 ? .19 : .11)) * energy, { open, swing: true });
  }
  if (fill) {
    dr(bar, 2.75, 'snare', .68 * energy);
    dr(bar, 3, 'tom', .76 * energy, { freq: 165, pan: -.2 });
    dr(bar, 3.25, 'tom', .8 * energy, { freq: 135 });
    dr(bar, 3.5, 'tom', .86 * energy, { freq: 105, pan: .2 });
    dr(bar, 3.75, 'snare', .94 * energy);
  }
}
function addMel(bar, mel, opts = {}) {
  for (const [bt, nt, dur] of mel) {
    const m = n(nt);
    add(bar, bt, opts.inst || 'flute', { note: m, dur, vel: opts.vel ?? .68, pan: opts.pan ?? -.08 });
    if (opts.bell) add(bar, bt + .25, 'bell', { note: m + 12, dur: dur * 1.4, vel: .32, pan: .22 });
    if (opts.leadDouble) add(bar, bt, 'sawlead', { note: m + 12, dur: dur * .85, vel: .3, pan: .2, cutoff: 1400, envCut: 1400 });
  }
}

// Intro bars 0-3
for (let i = 0; i < 4; i++) {
  const c = ['Dm', 'Bb', 'F', 'C'][i];
  addPad(i, c, .55 + i * .03, 760 + i * 90);
  addArp(i, c, .4 + i * .04, 1500 + i * 150);
  addBass(i, c, .72, 'half');
  addDrums(i, 'soft', .85 + i * .04, i === 3);
  if (i === 3) add(i, 0, 'brass', { notes: CH.C.map((m) => m + 12), dur: .55, vel: .45, pan: .1 });
  if (i === 0) add(i, 0, 'wind', { durSec: 4 * 4 * 60 / 102, vel: .5, seed: 101 });
}
dr(0, 0, 'crash', .45);

// Verse bars 4-11
verseProg.forEach((c, idx) => {
  const bar = 4 + idx;
  addPad(bar, c, .58, 920);
  addArp(bar, c, .48, 1700);
  addBass(bar, c, .88, 'drive');
  addDrums(bar, 'soft', .92, idx === 7);
  addMel(bar, verseMel[idx], { inst: 'flute', vel: .62, pan: -.12 });
  if (idx === 0) dr(bar, 0, 'crash', .55);
});

// Chorus bars 12-19
chorusProg.forEach((c, idx) => {
  const bar = 12 + idx;
  addPad(bar, c, .64, 1120);
  addArp(bar, c, .56, 2050);
  addBass(bar, c, 1.0, 'drive');
  addDrums(bar, 'full', 1.0, idx === 7);
  addMel(bar, chorusMel[idx], { inst: 'sawlead', vel: .72, pan: 0, bell: true, leadDouble: false });
  add(bar, 0, 'brass', { notes: CH[c].map((m) => m + 12), dur: .38, vel: .42, pan: .12 });
  if (idx % 4 === 0) dr(bar, 0, 'crash', .72);
});

// Bridge bars 20-23
bridgeProg.forEach((c, idx) => {
  const bar = 20 + idx;
  addPad(bar, c, .7, 850 + idx * 130);
  addArp(bar, c, .52, 1800);
  addBass(bar, c, .7, 'half');
  addDrums(bar, idx < 3 ? 'half' : 'soft', .85, idx === 3);
  addMel(bar, verseMel[idx], { inst: 'flute', vel: .66, pan: .1, bell: true });
  if (idx === 0) { dr(bar, 0, 'crash', .48); add(bar, 0, 'sweep', { durSec: 4 * 60 / 102 * 4, vel: .38, up: true, seed: 212 }); }
});
for (let s = 0; s < 8; s++) dr(23, 2 + s * .25, 'trapSnare', .34 + s * .06, { tone: 190 });

// Final chorus bars 24-31
chorusProg.forEach((c, idx) => {
  const bar = 24 + idx;
  addPad(bar, c, .66, 1200);
  addArp(bar, c, .58, 2200);
  addBass(bar, c, 1.04, 'drive');
  addDrums(bar, 'full', 1.03, idx === 7);
  addMel(bar, chorusMel[idx], { inst: 'sawlead', vel: .76, pan: 0, bell: true, leadDouble: true });
  add(bar, 0, 'brass', { notes: CH[c].map((m) => m + 12), dur: .38, vel: .46, pan: .12 });
  if (idx === 0 || idx === 4) dr(bar, 0, 'crash', .78);
});

renderTrack({
  bpm: 102,
  bars: 32,
  file: 'baikal_wave',
  events,
  delayBeats: 0.75,
  delayFeedback: 0.34,
  delayDamp: 2800,
  tailSec: 4,
  duckDepth: 0.32,
});
