// VAPORWAVE — «MACINTOSH BAIKAL 1994»: slowed VHS city-pop, 76 BPM, 24 bars (~76s).
// Detuned EPiano chords, lush vapor pads, dreamy sliding sax, deep soft bass, gated drums & vinyl hiss.
import { makeScore, n, ch } from '../music/score_builder.mjs';
import { renderTrack } from '../music/render_track.mjs';

const Abmaj7 = ch(['Ab3', 'C4', 'Eb4', 'G4']);
const Gm7    = ch(['G3', 'Bb3', 'D4', 'F4']);
const Fm9    = ch(['F3', 'Ab3', 'C4', 'Eb4', 'G4']);
const Bb9    = ch(['Bb2', 'D3', 'F3', 'Ab3', 'C4']);
const CH = { Abmaj7, Gm7, Fm9, Bb9 };
const ROOT = { Abmaj7: 'Ab1', Gm7: 'G1', Fm9: 'F1', Bb9: 'Bb1' };
const prog = ['Abmaj7', 'Gm7', 'Fm9', 'Bb9'];

const melA = [
  [[0,'G5',1.4],[1.75,'Eb5',.8],[3,'C5',1.0]],
  [[0,'F5',1.5],[1.75,'D5',.8],[3,'Bb4',1.0]],
  [[0,'Eb5',1.4],[1.5,'G5',1.0],[2.75,'F5',1.2]],
  [[0,'D5',1.5],[2,'F5',.9],[3,'Ab5',1.0]],
];
const melB = [
  [[0,'C6',1.4],[1.5,'Bb5',.8],[2.5,'G5',1.1]],
  [[0,'D6',1.3],[1.5,'Bb5',.9],[2.75,'F5',1.0]],
  [[0,'Eb6',1.4],[1.75,'C6',.8],[3,'Ab5',1.0]],
  [[0,'F5',1.2],[1.5,'Ab5',.9],[2.5,'D6',1.1]],
];

const { events, add, dr } = makeScore();

function addPad(bar, c, vel = .62, bright = 880) {
  const crd = CH[c];
  add(bar, 0, 'pad', { notes: crd, dur: 4.08, vel, bright, attack: .35 });
  add(bar, 0, 'pad', { notes: crd.slice(0, 3).map((m) => m + 12), dur: 4.08, vel: vel * .32, bright: bright * 1.2, pan: -.14 });
}
function addEP(bar, c, vel = .58) {
  const crd = CH[c];
  add(bar, 0, 'epiano', { notes: crd, dur: 2.2, vel, pan: -.1 });
  add(bar, 2.5, 'epiano', { notes: crd.slice(1, 4), dur: 1.5, vel: vel * .7, pan: .12 });
}
function addBass(bar, c, energy = 1) {
  const r = n(ROOT[c]);
  add(bar, 0, 'synthbass', { note: r, dur: 1.45, vel: .78 * energy, cutoff: 220, envCut: 360, q: 1.1, drive: 1.15 });
  add(bar, 1.75, 'synthbass', { note: r + 7, dur: .65, vel: .58 * energy, cutoff: 240, envCut: 360, q: 1.1 });
  add(bar, 2.5, 'synthbass', { note: r, dur: 1.25, vel: .72 * energy, cutoff: 220, envCut: 340, q: 1.1, drive: 1.15 });
}
function addDrums(bar, mode, energy = 1, fill = false) {
  if (mode === 'soft') {
    dr(bar, 0, 'kick', .78 * energy);
    dr(bar, 2, 'rim', .38 * energy);
    for (let s = 0; s < 4; s++) dr(bar, s, 'hat', .16 * energy, { swing: true });
    if (fill) dr(bar, 3.5, 'rim', .5 * energy);
    return;
  }
  dr(bar, 0, 'kick', .9 * energy);
  dr(bar, 1.75, 'kick', .52 * energy);
  dr(bar, 2, 'snare', .82 * energy, { tone: 180, dur: .42 });
  dr(bar, 2, 'clap', .28 * energy);
  dr(bar, 3.5, 'kick', .58 * energy);
  for (let s = 0; s < 4; s++) dr(bar, s, 'hat', .16 * energy, { swing: true });
  dr(bar, 3, 'hat', .22 * energy, { open: true });
  if (fill) {
    dr(bar, 3.25, 'trapSnare', .45 * energy, { tone: 190 });
    dr(bar, 3.5, 'trapSnare', .55 * energy, { tone: 195 });
    dr(bar, 3.75, 'snare', .72 * energy, { tone: 185 });
  }
}
function addSax(bar, mel, vel = .64, oct = 0) {
  mel.forEach(([bt, nt, dur], i) => {
    const m = n(nt) + oct;
    add(bar, bt, 'sax', { note: m, dur: dur * 1.15, vel, pan: i % 2 === 0 ? -.14 : .14, seed: bar * 31 + i, slideFrom: i === 0 ? m - 2 : undefined });
    if (i === 0) add(bar, bt + .5, 'bell', { note: m + 12, dur: 1.4, vel: .24, pan: .24 });
  });
}

// Vinyl bed across the whole track (24 bars at 76 BPM)
const totalSec = 24 * 4 * 60 / 76;
add(0, 0, 'vinyl', { durSec: totalSec, vel: .55, seed: 1994 });

// 24 bars: three 8-bar passes (A / B / A2) with gentle arrangement growth
for (let sec = 0; sec < 3; sec++) {
  const base = sec * 8;
  for (let rep = 0; rep < 2; rep++) {
    prog.forEach((c, idx) => {
      const bar = base + rep * 4 + idx;
      addPad(bar, c, .58 + sec * .03, 780 + sec * 90);
      addEP(bar, c, .58 + sec * .04);
      addBass(bar, c, .9 + sec * .04);
      if (sec === 0 && rep === 0) addDrums(bar, 'soft', .84 + idx * .02, idx === 3);
      else addDrums(bar, 'boom', .94 + sec * .03, idx === 3 || idx === 7);
      const mel = sec === 1 ? melB[idx] : melA[idx];
      if (!(sec === 0 && rep === 0 && idx < 2)) addSax(bar, mel, .6 + sec * .03);
      if (sec >= 1 && idx === 0) add(bar, 0, 'bell', { note: CH[c][CH[c].length - 1] + 24, dur: 2.0, vel: .28, pan: -.26 });
      if (idx === 0 && rep === 0 && sec > 0) dr(bar, 0, 'crash', .38);
    });
  }
}

renderTrack({
  bpm: 76,
  bars: 24,
  file: 'vaporwave_sea',
  events,
  delayBeats: 0.75,
  delayFeedback: 0.4,
  delayDamp: 2300,
  tailSec: 5,
  duckDepth: 0.18,
  swingSec: 0.014,
});
