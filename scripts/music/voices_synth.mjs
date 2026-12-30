// Pads, brass stabs, distorted guitar chugs & risers for offline phonk renderer.
import { SR, SVF, OnePoleLP, HighPass1, blepSaw, blepSquare, mulberry32, writeEvent, panGains, midiToFreq } from './dsp_core.mjs';

export function playPad(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.4, (o.dur ?? 3.8) * beatSec);
  const notes = o.notes || [];
  const bright = o.bright ?? 820;
  const attack = o.attack ?? 0.22;
  const start = Math.round(t * SR);
  const len = Math.round((dur + 0.7) * SR);
  for (let ni = 0; ni < notes.length; ni++) {
    const f = midiToFreq(notes[ni]);
    const inc = f / SR;
    const incDet = (f * (1 + (ni % 2 === 0 ? 0.004 : -0.004))) / SR;
    const svfL = new SVF(), svfR = new SVF();
    let pL = 0.07 + ni * 0.17, pR = 0.31 + ni * 0.13;
    const p = panGains(o.pan ?? 0);
    const noteGain = (o.noteGain ?? 1) / Math.sqrt(Math.max(1, notes.length));
    for (let i = 0; i < len; i++) {
      const tt = i / SR;
      const sawL = blepSaw(pL, inc);
      const sawR = blepSaw(pR, incDet);
      pL += inc; if (pL >= 1) pL -= 1;
      pR += incDet; if (pR >= 1) pR -= 1;
      const tri = Math.sin(2 * Math.PI * f * tt) * 0.35;
      const cutoff = bright * (0.75 + 0.35 * Math.sin(tt * 0.35 + ni));
      const l = svfL.process(sawL * 0.6 + tri, cutoff, 0.8).low;
      const r = svfR.process(sawR * 0.6 + tri, cutoff * 1.04, 0.8).low;
      let env = 1;
      if (tt < attack) env = tt / attack;
      else if (tt > dur) env = Math.exp(-(tt - dur) / 0.22);
      const fadeIn = Math.min(1, tt / 0.02);
      const g = env * fadeIn * vel * noteGain * 0.34;
      writeEvent(mix, start + i, l * g * p[0], r * g * p[1], { duck: true, reverb: 0.34, delay: 0.12 });
    }
  }
}

export function playBrass(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.08, (o.dur ?? 0.4) * beatSec);
  const notes = o.notes || [];
  const start = Math.round(t * SR);
  const len = Math.round((dur + 0.14) * SR);
  const p = panGains(o.pan ?? 0);
  for (let ni = 0; ni < notes.length; ni++) {
    const f = midiToFreq(notes[ni]);
    const inc1 = f / SR, inc2 = (f * 1.006) / SR;
    let p1 = 0.11 + ni * 0.2, p2 = 0.43 + ni * 0.09;
    const svf = new SVF();
    const noteGain = 0.8 / Math.sqrt(Math.max(1, notes.length));
    for (let i = 0; i < len; i++) {
      const tt = i / SR;
      const sw = blepSaw(p1, inc1) * 0.65 + blepSaw(p2, inc2) * 0.55 + blepSquare(p1 * 0.5, inc1 * 0.5) * 0.22;
      p1 += inc1; if (p1 >= 1) p1 -= 1;
      p2 += inc2; if (p2 >= 1) p2 -= 1;
      const cut = 700 + 3300 * Math.exp(-tt / 0.06) + 600 * Math.exp(-tt / 0.4);
      const y = svf.process(sw, cut, 2.0).low;
      const env = (tt < 0.018 ? tt / 0.018 : 1) * Math.exp(-tt / 0.14) * (tt > dur ? Math.exp(-(tt - dur) / 0.05) : 1);
      const x = Math.tanh(y * 1.9) * env * vel * noteGain * 0.34;
      writeEvent(mix, start + i, x * p[0], x * p[1], { duck: true, reverb: 0.28, delay: 0.16 });
    }
  }
}

export function playGuitarChug(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.07, (o.dur ?? 0.2) * beatSec);
  const root = o.root ?? 42;
  const notes = [root, root + 7];
  const start = Math.round(t * SR);
  const len = Math.round((dur + 0.08) * SR);
  const p = panGains(o.pan ?? 0);
  for (let ni = 0; ni < notes.length; ni++) {
    const f = midiToFreq(notes[ni]);
    const inc1 = f / SR, inc2 = (f * 1.008) / SR;
    let p1 = 0.17 + ni * 0.21, p2 = 0.55;
    const svf = new SVF(); const hp = new HighPass1();
    const noteGain = 0.72 / Math.sqrt(notes.length);
    for (let i = 0; i < len; i++) {
      const tt = i / SR;
      const sw = blepSaw(p1, inc1) * 0.75 + blepSquare(p2, inc2) * 0.45;
      p1 += inc1; if (p1 >= 1) p1 -= 1;
      p2 += inc2; if (p2 >= 1) p2 -= 1;
      const y = svf.process(sw, 2100 + 500 * Math.exp(-tt / 0.04), 1.8).low;
      const grit = Math.tanh(y * 4.2 + Math.sin(2 * Math.PI * f * 0.5 * tt) * 0.35);
      const hpY = hp.process(grit, 85);
      const env = (tt < 0.004 ? tt / 0.004 : 1) * Math.exp(-tt / 0.12) * (tt > dur ? Math.exp(-(tt - dur) / 0.025) : 1);
      const x = hpY * env * vel * noteGain * 0.36;
      writeEvent(mix, start + i, x * p[0], x * p[1], { duck: true, delay: 0.08, reverb: 0.12 });
    }
  }
}

export function playRiser(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.durSec ?? 4;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const rng = mulberry32(o.seed ?? 999);
  const hpL = new HighPass1(), hpR = new HighPass1();
  const bpL = new SVF(), bpR = new SVF();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const prog = tt / dur;
    const env = Math.pow(prog, 1.7) * vel * 0.42;
    const cut = 220 * Math.pow(30, prog);
    const nL = rng() * 2 - 1, nR = rng() * 2 - 1;
    const l = bpL.process(nL, cut, 1.6).band + hpL.process(nL, cut * 0.5) * 0.25;
    const r = bpR.process(nR, cut * 1.03, 1.6).band + hpR.process(nR, cut * 0.5) * 0.25;
    const fade = Math.min(1, (len / SR - tt) / 0.04);
    writeEvent(mix, start + i, l * env * fade, r * env * fade, { reverb: 0.3 });
  }
}
