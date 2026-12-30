// Renders the IRKUTSK demo track: "F# PHONK OVERDRIVE" (120 BPM, 40 bars, seamless loop).
// Usage: node scripts/render_irkutsk_phonk.mjs
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { SR, createMix, applyDelay, applyReverb, foldAndMaster, midiToFreq } from './music/dsp_core.mjs';
import {
  playKick, playPhonkKick, playSnare, playClap, playTrapSnare,
  playHat, playCrash, playTom, playCowbell, playSub808,
} from './music/voices_drums.mjs';
import { playPad, playBrass, playGuitarChug, playRiser } from './music/voices_synth.mjs';

const BPM = 120;
const BARS = 40;
const BEAT = 60 / BPM;
const LOOP = BARS * 4 * BEAT;

const OFS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function n(s) {
  if (typeof s === 'number') return s;
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(s).trim());
  if (!m) return 60;
  let v = OFS[m[1].toUpperCase()];
  if (m[2] === '#') v += 1; else if (m[2] === 'b') v -= 1;
  return (parseInt(m[3], 10) + 1) * 12 + v;
}
const ch = (a) => a.map(n);

const Fsm = ch(['F#3', 'A3', 'C#4']);
const Gmaj = ch(['G3', 'B3', 'D4']);
const Dm = ch(['D3', 'F3', 'A3']);
const Cs7 = ch(['C#3', 'F3', 'G#3', 'B3']);
const Bm = ch(['B2', 'D3', 'F#3']);

const dropChords = [[Fsm, 'F#1', 'F#2'], [Gmaj, 'G1', 'G2'], [Dm, 'D1', 'D2'], [Cs7, 'C#1', 'C#2']];
const verseChords = [[Fsm, 'F#1', 'A1'], [Bm, 'B1', 'B2'], [Gmaj, 'G1', 'D2'], [Cs7, 'C#1', 'G#1']];
const finalChords = [[Fsm, 'F#1', 'F#2'], [Dm, 'D1', 'D2'], [Bm, 'B1', 'B2'], [Cs7, 'C#1', 'C#2']];

const hook = [
  [[0,'F#5',.24],[.25,'F#5',.18],[.5,'G5',.22],[.75,'F#5',.18],[1,'C#5',.28],[1.25,'F#5',.18],[1.5,'A5',.28],[1.75,'G5',.18],[2,'F#5',.22],[2.25,'E5',.18],[2.5,'F#5',.22],[2.75,'C#5',.22],[3,'G5',.28],[3.25,'F#5',.18],[3.5,'D5',.28],[3.75,'C#5',.22]],
  [[0,'G5',.24],[.25,'G5',.18],[.5,'A5',.22],[.75,'G5',.18],[1,'D5',.28],[1.25,'G5',.18],[1.5,'B5',.28],[1.75,'A5',.18],[2,'G5',.22],[2.25,'F#5',.18],[2.5,'G5',.22],[2.75,'D5',.22],[3,'A5',.28],[3.25,'G5',.18],[3.5,'F#5',.28],[3.75,'E5',.22]],
  [[0,'F#5',.24],[.25,'F#5',.18],[.5,'A5',.22],[.75,'F#5',.18],[1,'C#5',.28],[1.25,'D5',.22],[1.5,'F#5',.28],[1.75,'A5',.22],[2,'B5',.30],[2.25,'A5',.18],[2.5,'G5',.22],[2.75,'F#5',.22],[3,'E5',.28],[3.25,'C#5',.22],[3.5,'D5',.28],[3.75,'E5',.22]],
  [[0,'C#5',.24],[.25,'F5',.22],[.5,'G#5',.28],[.75,'G5',.22],[1,'F#5',.28],[1.25,'F5',.22],[1.5,'C#5',.28],[1.75,'D5',.22],[2,'F#5',.22],[2.25,'G5',.22],[2.5,'A5',.28],[2.75,'G5',.18],[3,'F#5',.18],[3.25,'G5',.18],[3.5,'A5',.28],[3.75,'C#6',.30]],
];
const verseP = [
  [[0,'F#4',.28],[.75,'A4',.28],[1.5,'G4',.28],[2.25,'F#4',.28],[2.75,'C#5',.35],[3.25,'B4',.28],[3.75,'A4',.25]],
  [[0,'A4',.28],[.5,'B4',.28],[1,'C#5',.35],[1.75,'A4',.28],[2.5,'G4',.28],[3,'F#4',.35],[3.5,'E4',.28]],
  [[0,'B4',.28],[.75,'D5',.28],[1.5,'C#5',.28],[2,'B4',.28],[2.5,'A4',.28],[3.25,'G4',.35],[3.75,'F#4',.25]],
  [[0,'C#5',.28],[.5,'F5',.28],[1,'G5',.35],[1.5,'F#5',.28],[2,'C#5',.28],[2.5,'G5',.28],[3,'A5',.35],[3.5,'C#6',.35]],
];
const finalP = [
  hook[0],
  [[0,'D5',.24],[.25,'D5',.18],[.5,'F5',.22],[.75,'E5',.18],[1,'D5',.28],[1.25,'A4',.18],[1.5,'D5',.28],[1.75,'F5',.22],[2,'A5',.28],[2.25,'G5',.18],[2.5,'F5',.22],[2.75,'E5',.22],[3,'D5',.28],[3.25,'C#5',.22],[3.5,'D5',.28],[3.75,'F5',.22]],
  [[0,'B4',.24],[.25,'B4',.18],[.5,'D5',.22],[.75,'B4',.18],[1,'F#5',.28],[1.25,'D5',.18],[1.5,'B4',.28],[1.75,'D5',.22],[2,'F#5',.28],[2.25,'E5',.18],[2.5,'D5',.22],[2.75,'C#5',.22],[3,'B4',.28],[3.25,'C#5',.22],[3.5,'D5',.28],[3.75,'F#5',.22]],
  [[0,'C#5',.24],[.25,'F5',.22],[.5,'G#5',.28],[.75,'G5',.22],[1,'F#5',.28],[1.25,'F5',.22],[1.5,'C#5',.28],[1.75,'D5',.22],[2,'F#5',.22],[2.25,'G5',.22],[2.5,'A5',.28],[2.75,'G5',.18],[3,'F#5',.18],[3.25,'G5',.18],[3.5,'A5',.28],[3.75,'C#6',.30]],
];

const events = [];
const add = (bar, beat, inst, o = {}) => events.push({ bar, beat, inst, ...o });
const dr = (bar, beat, type, vel = 0.8, o = {}) => add(bar, beat, 'drum', { drum: type, vel, ...o });

function addDrums(bar, mode, energy = 1, fill = false) {
  if (mode === 'intro') {
    for (let s = 0; s < 16; s++) {
      const b = s * 0.25;
      dr(bar, b, b === 1.5 || b === 3.5 ? 'hat' : 'hat', (s % 4 === 0 ? .24 : .12) * energy, { open: b === 1.5 || b === 3.5, swing: true });
    }
    dr(bar, 0, 'phonkKick', .72 * energy);
    dr(bar, 2, 'phonkKick', .62 * energy);
    dr(bar, 1, 'trapSnare', .3 * energy, { tone: 170 });
    dr(bar, 3, 'trapSnare', .34 * energy, { tone: 170 });
    if (fill) for (let s = 0; s < 8; s++) dr(bar, 2 + s * 0.25, 'trapSnare', (.35 + s * .07) * energy);
    return;
  }
  if (mode === 'riser') {
    dr(bar, 0, 'phonkKick', .95 * energy);
    dr(bar, 1, 'phonkKick', .82 * energy);
    dr(bar, 2, 'phonkKick', .95 * energy);
    dr(bar, 3, 'phonkKick', .9 * energy);
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'trapSnare', (.3 + s * .045) * energy);
    for (let s = 0; s < 16; s++) dr(bar, s * .25, 'hat', (s % 4 === 2 ? .22 : .12) * energy, { open: s % 4 === 2, swing: true });
    if (fill) {
      for (let s = 0; s < 8; s++) dr(bar, 2 + s * .25, 'trapSnare', (.62 + s * .04) * energy);
      dr(bar, 3, 'tom', .78 * energy, { freq: 170, pan: -.2 });
      dr(bar, 3.25, 'tom', .84 * energy, { freq: 140 });
      dr(bar, 3.5, 'tom', .9 * energy, { freq: 108, pan: .2 });
    }
    return;
  }
  dr(bar, 0, 'phonkKick', 1.0 * energy);
  dr(bar, 0.75, 'phonkKick', .86 * energy);
  dr(bar, 1.5, 'phonkKick', (mode === 'verse' ? .62 : .7) * energy);
  dr(bar, 2.5, 'phonkKick', .92 * energy);
  if (mode === 'super' || mode === 'final') {
    dr(bar, 1.75, 'phonkKick', .56 * energy);
    dr(bar, 3.25, 'phonkKick', .78 * energy);
  } else if (mode === 'drop' && fill) {
    dr(bar, 3.25, 'phonkKick', .74 * energy);
  }
  dr(bar, 1, 'trapSnare', .92 * energy, { tone: 190 });
  dr(bar, 1, 'clap', .55 * energy);
  dr(bar, 3, 'trapSnare', .97 * energy, { tone: 190 });
  dr(bar, 3, 'clap', .58 * energy);
  dr(bar, 3.5, 'trapSnare', .42 * energy, { tone: 200 });
  if (mode === 'super' || mode === 'final') {
    dr(bar, 1.75, 'trapSnare', .34 * energy, { tone: 210 });
    dr(bar, 2.75, 'trapSnare', .4 * energy, { tone: 215 });
  }
  for (let s = 0; s < 16; s++) {
    const b = s * .25;
    const open = b === 1.5 || b === 3.5;
    dr(bar, b, 'hat', (open ? .28 : (s % 2 === 0 ? .25 : .15)) * energy, { open, swing: true });
  }
  if (mode === 'super' || mode === 'final') {
    for (let s = 0; s < 8; s++) dr(bar, s * .5, 'hat', .13 * energy, { open: true, ride: true, pan: .32 });
  }
  if (fill) {
    dr(bar, 2.75, 'trapSnare', .62 * energy, { tone: 205 });
    dr(bar, 3, 'tom', .74 * energy, { freq: 170, pan: -.18 });
    dr(bar, 3.25, 'tom', .8 * energy, { freq: 140 });
    dr(bar, 3.5, 'tom', .86 * energy, { freq: 108, pan: .18 });
    dr(bar, 3.75, 'trapSnare', .95 * energy, { tone: 220 });
  }
}

function addPad(bar, crd, vel = .55, bright = 820) {
  add(bar, 0, 'pad', { notes: crd, dur: 3.86, vel, bright });
  add(bar, 0, 'pad', { notes: crd.map((m) => m + 12), dur: 3.86, vel: vel * .45, bright: bright * 1.2, pan: -.12 });
}
function addBass(bar, sub, oct, idx, intense = false) {
  const r = n(sub), o = n(oct);
  add(bar, 0, 'sub808', { note: r, dur: .55, vel: .98 });
  add(bar, .75, 'sub808', { note: o, dur: .26, vel: .86, slideFrom: r });
  add(bar, 1.25, 'sub808', { note: r, dur: .24, vel: .82, slideFrom: o });
  add(bar, 1.5, 'sub808', { note: r, dur: .32, vel: .88 });
  add(bar, 2.0, 'sub808', { note: o, dur: intense ? .48 : .42, vel: .95, slideFrom: r });
  add(bar, 2.75, 'sub808', { note: r, dur: .26, vel: .86, slideFrom: o });
  if (intense) {
    add(bar, 3.0, 'sub808', { note: r, dur: .22, vel: .82 });
    add(bar, 3.25, 'sub808', { note: idx === 3 ? n('G1') : r + 1, dur: .35, vel: .88, slideFrom: r });
    add(bar, 3.75, 'sub808', { note: o, dur: .2, vel: .76, slideFrom: r });
  } else {
    add(bar, 3.25, 'sub808', { note: idx === 3 ? n('G1') : r + 3, dur: .58, vel: .82, slideFrom: r });
  }
}
function addBassVerse(bar, sub, alt, idx) {
  const r = n(sub), a = n(alt);
  add(bar, 0, 'sub808', { note: r, dur: .64, vel: .9 });
  add(bar, .75, 'sub808', { note: r, dur: .48, vel: .84 });
  add(bar, 1.5, 'sub808', { note: a, dur: .56, vel: .84, slideFrom: r });
  add(bar, 2.0, 'sub808', { note: r, dur: .34, vel: .86 });
  add(bar, 2.5, 'sub808', { note: r, dur: .6, vel: .9 });
  add(bar, 3.25, 'sub808', { note: r + 12, dur: .48, vel: .78, slideFrom: r });
  if (idx % 2 === 1) add(bar, 3.75, 'sub808', { note: a, dur: .22, vel: .76, slideFrom: r });
}
function addCowbell(bar, pattern, velMul = 1, octave = false, panFlip = 1) {
  pattern.forEach(([beat, nt, drBeats], i) => {
    const m = n(nt);
    add(bar, beat, 'cowbell', { note: m, dur: drBeats, vel: .78 * velMul, pan: (beat % 1 === 0 ? -.16 : .16) * panFlip });
    if (octave) add(bar, beat, 'cowbell', { note: m + 12, dur: drBeats * .9, vel: .48 * velMul, pan: (beat % 1 === 0 ? .24 : -.24) * panFlip });
    if (i === 0 && octave && velMul > .9) add(bar, beat, 'cowbell', { note: m - 12, dur: drBeats, vel: .3 * velMul, pan: 0 });
  });
}
function addStab(bar, beat, crd, dur = .38, vel = .64, pan = 0) {
  add(bar, beat, 'brass', { notes: crd.map((m) => m + 12), dur, vel, pan });
}
function addGuitar(bar, sub, style = 'normal') {
  const g = n(sub) + 12;
  const riffs = {
    light: [[0, .26], [2.0, .24], [3.0, .24]],
    normal: [[0, .26], [.75, .22], [1.5, .24], [2.0, .26], [2.5, .24], [3.25, .24]],
    verse: [[0, .26], [.5, .2], [.75, .22], [1.5, .24], [2.0, .26], [2.25, .2], [2.5, .24], [3.25, .26], [3.75, .22]],
    heavy: [[0, .28], [.25, .2], [.5, .24], [.75, .22], [1.0, .24], [1.5, .24], [1.75, .2], [2.0, .26], [2.25, .22], [2.5, .24], [3.0, .26], [3.25, .22], [3.5, .24], [3.75, .24]],
  };
  const r = riffs[style] || riffs.normal;
  r.forEach(([beat, dur], i) => add(bar, beat, 'guitar', { root: g, dur, vel: style === 'heavy' ? .82 : .72, pan: i % 2 === 0 ? -.34 : .34 }));
}

// ── SCORE ────────────────────────────────────────────────────────────────────
// Intro bars 0-3
dropChords.forEach(([crd, sub, oct], idx) => {
  addPad(idx, crd, .55, 720 + idx * 90);
  addCowbell(idx, hook[idx].slice(0, idx === 2 ? 8 : 6), .46, false);
  add(idx, 0, 'sub808', { note: n(sub), dur: 1.1, vel: .66 });
  add(idx, 1.5, 'sub808', { note: n(oct), dur: .46, vel: .6, slideFrom: n(sub) });
  add(idx, 2.5, 'sub808', { note: n(sub), dur: .72, vel: .64, slideFrom: n(oct) });
  addDrums(idx, 'intro', .88 + idx * .05, idx === 3);
  if (idx === 3) addStab(idx, 0, crd, .4, .56);
});

// Drop A bars 4-11
for (let rep = 0; rep < 2; rep++) {
  const base = 4 + rep * 4;
  dropChords.forEach(([crd, sub, oct], idx) => {
    const bar = base + idx;
    addPad(bar, crd, .62, 980);
    addBass(bar, sub, oct, idx, false);
    addCowbell(bar, hook[idx], rep === 1 ? 1.0 : .9, rep === 1);
    if (rep === 1 && (idx === 0 || idx === 2)) addStab(bar, 0, crd, .44, .7);
    if (rep === 1 && idx === 2) addStab(bar, 2.5, crd, .36, .62, .2);
    addGuitar(bar, sub, rep === 1 ? 'normal' : 'light');
    addDrums(bar, 'drop', .96 + rep * .03, idx === 3);
    if (idx === 0) dr(bar, 0, 'crash', rep === 0 ? .6 : .7);
  });
}

// Verse bars 12-19
for (let rep = 0; rep < 2; rep++) {
  const base = 12 + rep * 4;
  verseChords.forEach(([crd, sub, alt], idx) => {
    const bar = base + idx;
    addPad(bar, crd, .58, 860);
    addBassVerse(bar, sub, alt, idx);
    addCowbell(bar, verseP[idx], rep === 1 ? .88 : .78, rep === 1, -1);
    if (idx === 0 || idx === 2) addStab(bar, 0, crd, .36, .62);
    if (idx === 1 || idx === 3) addStab(bar, 2.5, crd, .32, .64, .22);
    addGuitar(bar, sub, 'verse');
    addDrums(bar, 'verse', .92 + rep * .04, idx === 3);
    if (idx === 0) dr(bar, 0, 'crash', .55);
  });
}

// Riser bars 20-23
const riserChords = [
  [Dm, 'D1', 'D2', ['D5', 'F5', 'A5', 'D6']],
  [Cs7, 'C#1', 'C#2', ['C#5', 'F5', 'G#5', 'C#6']],
  [Fsm, 'F#1', 'F#2', ['F#5', 'A5', 'C#6', 'F#6']],
  [Cs7, 'C#1', 'C#2', ['C#5', 'F5', 'G#5', 'C#6']],
];
riserChords.forEach(([crd, sub, oct, arp], idx) => {
  const bar = 20 + idx;
  addPad(bar, crd, .68, 1000 + idx * 160);
  add(bar, 0, 'riser', { durSec: 4 * BEAT * (idx === 3 ? 1 : 2), vel: idx < 2 ? .45 : .68, seed: 900 + idx });
  const step = idx < 2 ? .5 : .25;
  const count = idx < 2 ? 8 : 16;
  for (let s = 0; s < count; s++) {
    add(bar, s * step, 'cowbell', { note: n(arp[s % 4]), dur: .26, vel: .42 + s * .012, pan: s % 2 ? .32 : -.32 });
  }
  const r = n(sub), o = n(oct);
  if (idx < 2) {
    add(bar, 0, 'sub808', { note: r, dur: 1.3, vel: .78 });
    add(bar, 2.5, 'sub808', { note: o, dur: .48, vel: .72, slideFrom: r });
  } else {
    add(bar, 0, 'sub808', { note: r, dur: .52, vel: .88 });
    add(bar, 1.0, 'sub808', { note: r, dur: .48, vel: .84 });
    add(bar, 2.0, 'sub808', { note: o, dur: .5, vel: .9, slideFrom: r });
    add(bar, 3.0, 'sub808', { note: r, dur: .52, vel: .92, slideFrom: o });
    addStab(bar, 0, crd, .54, .68);
    addStab(bar, 2.0, crd, .54, .74);
  }
  addDrums(bar, 'riser', .86 + idx * .05, idx === 3);
  if (idx === 3) dr(bar, 0, 'crash', .58);
});

// Super Drop B bars 24-31
for (let rep = 0; rep < 2; rep++) {
  const base = 24 + rep * 4;
  dropChords.forEach(([crd, sub, oct], idx) => {
    const bar = base + idx;
    addPad(bar, crd, .66, 1080);
    addBass(bar, sub, oct, idx, true);
    addCowbell(bar, hook[idx], 1.05, true);
    addStab(bar, 0, crd, .44, .74);
    addStab(bar, 2.5, crd, .38, .68, -.22);
    addGuitar(bar, sub, 'heavy');
    addDrums(bar, 'super', 1.03 + rep * .02, idx === 3);
    if (idx === 0 || idx === 2) dr(bar, 0, 'crash', .82);
  });
}

// Final Drop C bars 32-39
for (let rep = 0; rep < 2; rep++) {
  const base = 32 + rep * 4;
  finalChords.forEach(([crd, sub, oct], idx) => {
    const bar = base + idx;
    addPad(bar, crd, .68, 1150);
    addBass(bar, sub, oct, idx, true);
    addCowbell(bar, finalP[idx], 1.08, true);
    addStab(bar, 0, crd, .42, .74);
    if (idx === 1 || idx === 3) addStab(bar, 2.5, crd, .36, .68, .22);
    addGuitar(bar, sub, 'heavy');
    addDrums(bar, 'final', 1.05 + rep * .02, idx === 3);
    if (idx === 0) dr(bar, 0, 'crash', .86);
  });
}

// ── RENDER ───────────────────────────────────────────────────────────────────
console.log(`events: ${events.length}`);
const mix = createMix(LOOP, 4);

// sidechain envelope from kicks
for (const ev of events) {
  if (ev.inst !== 'drum' || (ev.drum !== 'phonkKick' && ev.drum !== 'kick')) continue;
  const t = (ev.bar * 4 + ev.beat) * BEAT;
  const s = Math.round(t * SR);
  const len = Math.round(0.2 * SR);
  const depth = 0.52;
  for (let i = 0; i < len && s + i < mix.total; i++) {
    const val = 1 - depth * Math.exp(-(i / SR) / 0.06);
    if (val < mix.duck[s + i]) mix.duck[s + i] = val;
  }
}

const noteCache = new Map();
function midi(ev) {
  if (typeof ev.note === 'number') return ev.note;
  if (ev.note !== undefined) {
    if (!noteCache.has(ev.note)) noteCache.set(ev.note, n(ev.note));
    return noteCache.get(ev.note);
  }
  return 60;
}

const voiceMap = {
  kick: playKick, phonkKick: playPhonkKick, snare: playSnare, clap: playClap,
  trapSnare: playTrapSnare, crash: playCrash, tom: playTom,
  cowbell: playCowbell, sub808: playSub808, pad: playPad, brass: playBrass,
  guitar: playGuitarChug, riser: playRiser,
};

events.sort((a, b) => (a.bar * 4 + a.beat) - (b.bar * 4 + b.beat));
for (const ev of events) {
  let beat = ev.bar * 4 + ev.beat;
  let t = beat * BEAT;
  if (ev.swing && Math.round(ev.beat * 4) % 2 === 1) t += 0.011;
  if (ev.inst === 'drum') {
    const vel = ev.vel ?? .8;
    if (ev.drum === 'hat') {
      if (ev.ride) {
        // light metallic ride layer using open hat
        playHat(mix, t, { vel: vel * .55, open: true, pan: ev.pan ?? .25 });
      } else {
        playHat(mix, t, { vel, open: Boolean(ev.open), pan: ev.pan });
      }
    } else if (ev.drum === 'tom') {
      playTom(mix, t, { vel, freq: ev.freq, pan: ev.pan });
    } else {
      const fn = voiceMap[ev.drum];
      if (fn) fn(mix, t, { vel, tone: ev.tone, pan: ev.pan });
    }
  } else if (ev.inst === 'cowbell') {
    playCowbell(mix, t, { note: midi(ev), dur: ev.dur, vel: ev.vel, pan: ev.pan, beatSec: BEAT });
  } else if (ev.inst === 'sub808') {
    playSub808(mix, t, {
      note: midi(ev),
      dur: ev.dur,
      vel: ev.vel,
      slideFrom: ev.slideFrom !== undefined ? n(ev.slideFrom) : undefined,
      beatSec: BEAT,
    });
  } else if (ev.inst === 'pad') {
    playPad(mix, t, { notes: ev.notes, dur: ev.dur, vel: ev.vel, bright: ev.bright, pan: ev.pan, beatSec: BEAT });
  } else if (ev.inst === 'brass') {
    playBrass(mix, t, { notes: ev.notes, dur: ev.dur, vel: ev.vel, pan: ev.pan, beatSec: BEAT });
  } else if (ev.inst === 'guitar') {
    playGuitarChug(mix, t, { root: ev.root, dur: ev.dur, vel: ev.vel, pan: ev.pan, beatSec: BEAT });
  } else if (ev.inst === 'riser') {
    playRiser(mix, t, { durSec: ev.durSec, vel: ev.vel, seed: ev.seed });
  }
}

applyDelay(mix, BEAT * 0.75, 0.36, 2600);
applyReverb(mix);

const outDir = path.resolve('public/assets/music');
fs.mkdirSync(outDir, { recursive: true });
const wavPath = path.join(outDir, 'irkutsk_phonk.wav');
const mp3Path = path.join(outDir, 'irkutsk_phonk.mp3');
foldAndMaster(mix, wavPath);
const enc = spawnSync('ffmpeg', ['-y', '-i', wavPath, '-codec:a', 'libmp3lame', '-b:a', '192k', mp3Path], { stdio: 'inherit' });
if (enc.status !== 0) {
  const lame = spawnSync('lame', ['-b', '192', '--quiet', wavPath, mp3Path], { stdio: 'inherit' });
  if (lame.status !== 0) throw new Error('ffmpeg/lame encoding failed');
}
fs.unlinkSync(wavPath);
console.log('rendered:', mp3Path);
