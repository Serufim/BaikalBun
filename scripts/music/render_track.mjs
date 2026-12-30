// Shared offline renderer for all game music tracks.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { SR, createMix, applyDelay, applyReverb, foldAndMaster } from './dsp_core.mjs';
import {
  playKick, playPhonkKick, playSnare, playClap, playTrapSnare,
  playHat, playCrash, playTom, playCowbell, playSub808,
} from './voices_drums.mjs';
import { playPad, playBrass, playGuitarChug, playRiser } from './voices_synth.mjs';
import {
  playSynthBass, playPluck, playSawLead, playSax, playFlute,
  playMorinKhuur, playAccordion, playTuba, playSkank, playBrassLead,
} from './voices_melodic.mjs';
import { playIceBell, playEPiano, playWind, playVinylBed, playSweep } from './voices_fx.mjs';

const OFS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteToMidi(str) {
  if (typeof str === 'number') return str;
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(String(str).trim());
  if (!m) return 60;
  let v = OFS[m[1].toUpperCase()];
  if (m[2] === '#') v += 1; else if (m[2] === 'b') v -= 1;
  return (parseInt(m[3], 10) + 1) * 12 + v;
}
export const notes = (arr) => arr.map(noteToMidi);

export function renderTrack(spec) {
  const { bpm, bars, events, file } = spec;
  const beatSec = 60 / bpm;
  const loopSec = bars * 4 * beatSec;
  const mix = createMix(loopSec, spec.tailSec ?? 4);
  const duckDepth = spec.duckDepth ?? 0.42;

  if (duckDepth > 0) {
    for (const ev of events) {
      if (ev.inst !== 'drum' || (ev.drum !== 'kick' && ev.drum !== 'phonkKick')) continue;
      const s = Math.round((ev.bar * 4 + ev.beat) * beatSec * SR);
      const len = Math.round(0.19 * SR);
      for (let i = 0; i < len && s + i < mix.total; i++) {
        const val = 1 - duckDepth * Math.exp(-(i / SR) / 0.06);
        if (val < mix.duck[s + i]) mix.duck[s + i] = val;
      }
    }
  }

  const cache = new Map();
  const midi = (v) => {
    if (typeof v === 'number') return v;
    if (!cache.has(v)) cache.set(v, noteToMidi(v));
    return cache.get(v);
  };
  const voices = {
    kick: playKick, phonkKick: playPhonkKick, snare: playSnare, clap: playClap,
    trapSnare: playTrapSnare, crash: playCrash, tom: playTom,
  };

  events.sort((a, b) => (a.bar * 4 + a.beat) - (b.bar * 4 + b.beat));
  for (const ev of events) {
    let t = (ev.bar * 4 + ev.beat) * beatSec;
    if (ev.swing && Math.round(ev.beat * 4) % 2 === 1) t += spec.swingSec ?? 0.01;
    const vel = ev.vel ?? 0.75;
    if (ev.inst === 'drum') {
      if (ev.drum === 'hat') {
        if (ev.shaker) playHat(mix, t, { vel: vel * 0.65, open: false, pan: ev.pan ?? 0.22 });
        else playHat(mix, t, { vel, open: Boolean(ev.open), pan: ev.pan });
      } else if (ev.drum === 'tom') {
        playTom(mix, t, { vel, freq: ev.freq, pan: ev.pan });
      } else {
        const fn = voices[ev.drum];
        if (fn) fn(mix, t, { vel, tone: ev.tone, pan: ev.pan, dur: ev.dur });
      }
    } else if (ev.inst === 'cowbell') {
      playCowbell(mix, t, { note: midi(ev.note), dur: ev.dur, vel, pan: ev.pan, beatSec });
    } else if (ev.inst === 'sub808') {
      playSub808(mix, t, {
        note: midi(ev.note), dur: ev.dur, vel,
        slideFrom: ev.slideFrom !== undefined ? midi(ev.slideFrom) : undefined, beatSec,
      });
    } else if (ev.inst === 'pad') {
      playPad(mix, t, { notes: ev.notes, dur: ev.dur, vel, bright: ev.bright, pan: ev.pan, beatSec, attack: ev.attack, noteGain: ev.noteGain });
    } else if (ev.inst === 'brass' || ev.inst === 'brassSection') {
      const ns = ev.notes || [midi(ev.note)];
      playBrass(mix, t, { notes: ns, dur: ev.dur, vel, pan: ev.pan, beatSec });
    } else if (ev.inst === 'guitar') {
      playGuitarChug(mix, t, { root: ev.root ?? midi(ev.note), dur: ev.dur, vel, pan: ev.pan, beatSec });
    } else if (ev.inst === 'riser') {
      playRiser(mix, t, { durSec: ev.durSec, vel, seed: ev.seed });
    } else if (ev.inst === 'synthbass') {
      playSynthBass(mix, t, {
        note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan,
        slideFrom: ev.slideFrom !== undefined ? midi(ev.slideFrom) : undefined,
        wave: ev.wave, cutoff: ev.cutoff, envCut: ev.envCut, q: ev.q, drive: ev.drive, duck: ev.duck,
      });
    } else if (ev.inst === 'pluck') {
      playPluck(mix, t, { note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan, cutoff: ev.cutoff, envCut: ev.envCut, delay: ev.delay, reverb: ev.reverb });
    } else if (ev.inst === 'sawlead') {
      playSawLead(mix, t, {
        note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan, cutoff: ev.cutoff, envCut: ev.envCut,
        slideFrom: ev.slideFrom !== undefined ? midi(ev.slideFrom) : undefined, detune: ev.detune, vibDepth: ev.vibDepth,
      });
    } else if (ev.inst === 'sax') {
      playSax(mix, t, {
        note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan,
        slideFrom: ev.slideFrom !== undefined ? midi(ev.slideFrom) : undefined, seed: ev.seed,
      });
    } else if (ev.inst === 'flute') {
      playFlute(mix, t, { note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan, seed: ev.seed });
    } else if (ev.inst === 'morin') {
      playMorinKhuur(mix, t, {
        note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan,
        slideFrom: ev.slideFrom !== undefined ? midi(ev.slideFrom) : undefined,
      });
    } else if (ev.inst === 'accordion') {
      playAccordion(mix, t, { note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan });
    } else if (ev.inst === 'tuba') {
      playTuba(mix, t, { note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan });
    } else if (ev.inst === 'brasslead') {
      playBrassLead(mix, t, {
        note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan, bright: ev.bright,
        slideFrom: ev.slideFrom !== undefined ? midi(ev.slideFrom) : undefined,
      });
    } else if (ev.inst === 'skank') {
      playSkank(mix, t, { notes: ev.notes || [midi(ev.note)], dur: ev.dur, vel, beatSec, pan: ev.pan });
    } else if (ev.inst === 'bell') {
      playIceBell(mix, t, { note: midi(ev.note), dur: ev.dur, vel, beatSec, pan: ev.pan });
    } else if (ev.inst === 'epiano') {
      playEPiano(mix, t, { notes: ev.notes || [midi(ev.note)], dur: ev.dur, vel, beatSec, pan: ev.pan });
    } else if (ev.inst === 'wind') {
      playWind(mix, t, { durSec: ev.durSec, vel, cutoff: ev.cutoff, seed: ev.seed });
    } else if (ev.inst === 'vinyl') {
      playVinylBed(mix, t, { durSec: ev.durSec, vel, seed: ev.seed });
    } else if (ev.inst === 'sweep') {
      playSweep(mix, t, { durSec: ev.durSec, vel, seed: ev.seed, up: ev.up });
    }
  }

  const delaySec = beatSec * (spec.delayBeats ?? 0.75);
  if (delaySec > 0 && (spec.delayFeedback ?? 0.3) > 0) {
    applyDelay(mix, delaySec, spec.delayFeedback ?? 0.3, spec.delayDamp ?? 2600);
  }
  applyReverb(mix);

  const outDir = path.resolve('public/assets/music');
  fs.mkdirSync(outDir, { recursive: true });
  const wav = path.join(outDir, `${file}.wav`);
  const mp3 = path.join(outDir, `${file}.mp3`);
  foldAndMaster(mix, wav);
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', mp3]);
  if (ff.status !== 0) throw new Error('ffmpeg failed for ' + file);
  fs.unlinkSync(wav);
  console.log(`rendered ${file}.mp3 (${(fs.statSync(mp3).size / 1024).toFixed(0)} KiB, ${loopSec.toFixed(1)}s, ${bpm} BPM, ${bars} bars)`);
}
