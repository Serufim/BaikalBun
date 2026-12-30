// Melodic/bass/rhythm voices for offline music renderer.
import { SR, SVF, OnePoleLP, HighPass1, blepSaw, blepSquare, mulberry32, writeEvent, panGains, midiToFreq } from './dsp_core.mjs';

export function playSynthBass(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.08, (o.dur ?? 0.25) * beatSec);
  const target = midiToFreq(o.note);
  const from = o.slideFrom !== undefined ? midiToFreq(o.slideFrom) : null;
  const start = Math.round(t * SR), len = Math.round((dur + 0.1) * SR);
  const svf = new SVF(); const lp = new OnePoleLP();
  let p1 = 0.17, p2 = 0.41;
  const wave = o.wave || 'saw';
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let f;
    if (from) {
      const k = Math.min(1, tt / 0.07);
      f = Math.exp(Math.log(from) + (Math.log(target) - Math.log(from)) * k);
    } else f = target;
    const inc = f / SR;
    const sw = wave === 'square'
      ? blepSquare(p1, inc) * 0.75 + Math.sin(2 * Math.PI * p2) * 0.4
      : blepSaw(p1, inc) * 0.8 + Math.sin(2 * Math.PI * p2) * 0.42;
    p1 += inc; if (p1 >= 1) p1 -= 1;
    p2 += inc * 0.5; if (p2 >= 1) p2 -= 1;
    const cut = (o.cutoff ?? 420) + (o.envCut ?? 900) * Math.exp(-tt / 0.07);
    const y = svf.process(sw, cut, o.q ?? 1.8).low;
    const grit = o.drive ? Math.tanh(y * o.drive) : y;
    const env = (tt < 0.005 ? tt / 0.005 : 1) * Math.exp(-tt / (dur * 1.1 + 0.05));
    const rel = tt > dur ? Math.exp(-(tt - dur) / 0.03) : 1;
    const x = grit * env * rel * vel * 0.5;
    writeEvent(mix, start + i, x, x, { duck: o.duck !== false, delay: 0 });
  }
}

export function playPluck(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.05, (o.dur ?? 0.18) * beatSec);
  const f = midiToFreq(o.note);
  const start = Math.round(t * SR), len = Math.round((dur + 0.3) * SR);
  const svf = new SVF();
  let p = 0.23; const inc = f / SR;
  const pn = panGains(o.pan ?? 0);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const sw = blepSaw(p, inc) * 0.65 + blepSquare((p + 0.25) % 1, inc) * 0.25;
    p += inc; if (p >= 1) p -= 1;
    const cut = (o.cutoff ?? 900) + (o.envCut ?? 3200) * Math.exp(-tt / 0.055);
    const y = svf.process(sw, cut, o.q ?? 2.2).low;
    const env = (tt < 0.002 ? tt / 0.002 : 1) * Math.exp(-tt / (0.07 + dur * 0.5)) * Math.min(1, (len / SR - tt) / 0.04);
    const x = y * env * vel * 0.34;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: o.delay ?? 0.28, reverb: o.reverb ?? 0.18 });
  }
}

export function playSawLead(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.09, (o.dur ?? 0.5) * beatSec);
  const f0 = midiToFreq(o.note);
  const slideFrom = o.slideFrom !== undefined ? midiToFreq(o.slideFrom) : null;
  const start = Math.round(t * SR), len = Math.round((dur + 0.22) * SR);
  const svfL = new SVF(), svfR = new SVF();
  const pL = panGains(o.pan ?? 0);
  const det = o.detune ?? 0.006;
  let p1 = 0.11, p2 = 0.43, p3 = 0.67;
  const vibRate = o.vibRate ?? 5.2, vibDepth = o.vibDepth ?? 0.0025;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let f = f0;
    if (slideFrom) {
      const k = Math.min(1, tt / 0.09);
      f = Math.exp(Math.log(slideFrom) + (Math.log(f0) - Math.log(slideFrom)) * k);
    }
    f *= 1 + Math.sin(2 * Math.PI * vibRate * tt) * vibDepth * Math.min(1, tt / 0.18);
    const inc = f / SR;
    const i2 = (f * (1 + det)) / SR, i3 = (f * (1 - det * 0.8)) / SR;
    const s1 = blepSaw(p1, inc), s2 = blepSaw(p2, i2), s3 = blepSaw(p3, i3);
    p1 += inc; if (p1 >= 1) p1 -= 1;
    p2 += i2; if (p2 >= 1) p2 -= 1;
    p3 += i3; if (p3 >= 1) p3 -= 1;
    const raw = s1 * 0.5 + s2 * 0.32 + s3 * 0.32;
    const cut = (o.cutoff ?? 1600) + (o.envCut ?? 2200) * Math.exp(-tt / 0.18);
    const l = svfL.process(raw, cut, 1.8).low;
    const r = svfR.process(raw * 0.97, cut * 1.04, 1.8).low;
    const attack = tt < (o.attack ?? 0.012) ? tt / (o.attack ?? 0.012) : 1;
    const env = attack * Math.exp(-tt / (dur * 0.8 + 0.16)) * (tt > dur ? Math.exp(-(tt - dur) / 0.05) : 1);
    const x = Math.tanh(l * 1.2) * env * vel * 0.33;
    const xr = Math.tanh(r * 1.2) * env * vel * 0.33;
    writeEvent(mix, start + i, x * pL[0], xr * pL[1], { delay: o.delay ?? 0.24, reverb: o.reverb ?? 0.2 });
  }
}

export function playSax(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.2, (o.dur ?? 1) * beatSec);
  const f0 = midiToFreq(o.note);
  const from = o.slideFrom !== undefined ? midiToFreq(o.slideFrom) : null;
  const start = Math.round(t * SR), len = Math.round((dur + 0.25) * SR);
  const svf = new SVF();
  let p = 0.21; const rng = mulberry32(o.seed ?? 444);
  const pn = panGains(o.pan ?? 0);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let f = f0;
    if (from) {
      const k = Math.min(1, tt / 0.1);
      f = Math.exp(Math.log(from) + (Math.log(f0) - Math.log(from)) * k);
    }
    f *= 1 + Math.sin(2 * Math.PI * 4.4 * tt) * 0.008 * Math.min(1, tt / 0.3);
    const inc = f / SR;
    const sw = blepSaw(p, inc) * 0.6 + Math.sin(2 * Math.PI * p) * 0.35 + blepSquare(p * 0.5, inc * 0.5) * 0.12;
    p += inc; if (p >= 1) p -= 1;
    const breath = (rng() * 2 - 1) * 0.08;
    const y = svf.process(sw + breath, 780 + 800 * Math.exp(-tt / 0.18), 1.5).low;
    const attack = tt < 0.06 ? tt / 0.06 : 1;
    const rel = tt > dur - 0.08 ? Math.max(0, (dur + 0.12 - tt) / 0.2) : 1;
    const env = attack * (0.65 + 0.35 * Math.exp(-tt / 0.7)) * rel;
    const x = Math.tanh(y * 1.4) * env * vel * 0.4;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0.32, reverb: 0.28 });
  }
}

export function playFlute(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.18, (o.dur ?? 1) * beatSec);
  const f0 = midiToFreq(o.note);
  const start = Math.round(t * SR), len = Math.round((dur + 0.28) * SR);
  const pn = panGains(o.pan ?? 0);
  const rng = mulberry32(o.seed ?? 321);
  let p = 0.13, pNoiseF = 0;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const f = f0 * (1 + Math.sin(2 * Math.PI * 5 * tt) * 0.005 * Math.min(1, tt / 0.25));
    p += f / SR; if (p >= 1) p -= 1;
    const n = rng() * 2 - 1;
    pNoiseF = pNoiseF * 0.72 + n * 0.28;
    const tone = Math.sin(2 * Math.PI * p) * 0.75 + Math.sin(4 * Math.PI * p) * 0.18 + blepSaw(p * 0.5, f * 0.5 / SR) * 0.12;
    const attack = tt < 0.055 ? tt / 0.055 : 1;
    const rel = tt > dur ? Math.exp(-(tt - dur) / 0.09) : 1;
    const env = attack * rel * (0.75 + 0.25 * Math.sin(Math.min(1, tt) * Math.PI * 0.7));
    const x = (tone + pNoiseF * 0.16) * env * vel * 0.3;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0.34, reverb: 0.35 });
  }
}

export function playMorinKhuur(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.18, (o.dur ?? 0.8) * beatSec);
  const f0 = midiToFreq(o.note);
  const from = o.slideFrom !== undefined ? midiToFreq(o.slideFrom) : null;
  const start = Math.round(t * SR), len = Math.round((dur + 0.25) * SR);
  const bp = new SVF(); const lp = new SVF();
  let p = 0.19; const pn = panGains(o.pan ?? 0);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let f = f0;
    if (from) {
      const k = Math.min(1, tt / 0.13);
      f = Math.exp(Math.log(from) + (Math.log(f0) - Math.log(from)) * k);
    }
    f *= 1 + Math.sin(2 * Math.PI * 4.8 * tt) * 0.009 * Math.min(1, tt / 0.2);
    const inc = f / SR;
    const sw = blepSaw(p, inc) * 0.62 + Math.sin(2 * Math.PI * p * 2) * 0.2 + blepSquare(p * 0.5, inc * 0.5) * 0.15;
    p += inc; if (p >= 1) p -= 1;
    const nasal = bp.process(sw, f * 2.4 + 400, 2.8).band;
    const body = lp.process(sw, 1400, 1.2).low;
    const attack = tt < 0.09 ? tt / 0.09 : 1;
    const env = attack * (0.7 + 0.3 * Math.exp(-tt / 0.5)) * (tt > dur ? Math.exp(-(tt - dur) / 0.08) : 1);
    const x = Math.tanh((nasal * 0.8 + body * 0.55) * 1.5) * env * vel * 0.38;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0.22, reverb: 0.32 });
  }
}

export function playAccordion(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.07, (o.dur ?? 0.35) * beatSec);
  const note = o.note;
  const f = midiToFreq(note);
  const start = Math.round(t * SR), len = Math.round((dur + 0.12) * SR);
  const bp = new SVF(); const pn = panGains(o.pan ?? 0);
  let p1 = 0.09, p2 = 0.37, p3 = 0.61;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const vib = 1 + Math.sin(2 * Math.PI * 5.4 * tt) * 0.006;
    const inc = (f * vib) / SR;
    const s1 = blepSaw(p1, inc), s2 = blepSquare(p2, inc), s3 = blepSaw(p3, inc * 1.004);
    p1 += inc; if (p1 >= 1) p1 -= 1;
    p2 += inc; if (p2 >= 1) p2 -= 1;
    p3 += inc * 1.004; if (p3 >= 1) p3 -= 1;
    const raw = s1 * 0.4 + s2 * 0.25 + s3 * 0.35 + Math.sin(2 * Math.PI * p1 * 0.5) * 0.25;
    const y = bp.process(raw, Math.min(3200, Math.max(700, f * 2.3)), 1.3).band;
    const env = (tt < 0.012 ? tt / 0.012 : 1) * Math.exp(-tt / (dur * 0.7 + 0.05)) * (tt > dur ? Math.exp(-(tt - dur) / 0.025) : 1);
    const x = Math.tanh(y * 1.5) * env * vel * 0.34;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0.1, reverb: 0.14 });
  }
}

export function playTuba(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.1, (o.dur ?? 0.4) * beatSec);
  const f = midiToFreq(o.note);
  const start = Math.round(t * SR), len = Math.round((dur + 0.1) * SR);
  const svf = new SVF(); let p1 = 0.13; const pn = panGains(o.pan ?? 0);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const inc = f / SR;
    const sw = blepSaw(p1, inc) * 0.85 + Math.sin(2 * Math.PI * p1 * 0.5) * 0.45;
    p1 += inc; if (p1 >= 1) p1 -= 1;
    const cut = 130 + 380 * Math.exp(-tt / 0.07);
    const y = svf.process(sw, cut, 1.7).low;
    const env = (tt < 0.02 ? tt / 0.02 : 1) * Math.exp(-tt / (dur * 0.8 + 0.06)) * (tt > dur ? Math.exp(-(tt - dur) / 0.04) : 1);
    const x = Math.tanh(y * 1.7) * env * vel * 0.62;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0 });
  }
}

export function playSkank(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.04, (o.dur ?? 0.14) * beatSec);
  const notes = o.notes || [];
  const start = Math.round(t * SR), len = Math.round((dur + 0.12) * SR);
  const pn = panGains(o.pan ?? 0);
  for (let ni = 0; ni < notes.length; ni++) {
    const f = midiToFreq(notes[ni]);
    const inc = f / SR;
    let p = 0.11 + ni * 0.19;
    const bp = new SVF();
    for (let i = 0; i < len; i++) {
      const tt = i / SR;
      const sw = blepSaw(p, inc) * 0.65 + blepSquare((p + 0.3) % 1, inc) * 0.3;
      p += inc; if (p >= 1) p -= 1;
      const y = bp.process(sw, 1650 + 900 * Math.exp(-tt / 0.035), 1.9).band;
      const env = (tt < 0.0015 ? tt / 0.0015 : 1) * Math.exp(-tt / 0.045) * Math.min(1, (len / SR - tt) / 0.02);
      const x = Math.tanh(y * 1.8) * env * vel * 0.24 / Math.sqrt(Math.max(1, notes.length));
      writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0.08, reverb: 0.16 });
    }
  }
}

export function playBrassLead(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.1, (o.dur ?? 0.8) * beatSec);
  const f0 = midiToFreq(o.note);
  const from = o.slideFrom !== undefined ? midiToFreq(o.slideFrom) : null;
  const start = Math.round(t * SR), len = Math.round((dur + 0.2) * SR);
  const svf = new SVF(); const pn = panGains(o.pan ?? 0);
  let p1 = 0.12, p2 = 0.39, p3 = 0.61;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let f = f0;
    if (from) {
      const k = Math.min(1, tt / 0.08);
      f = Math.exp(Math.log(from) + (Math.log(f0) - Math.log(from)) * k);
    }
    f *= 1 + Math.sin(2 * Math.PI * 5.0 * tt) * 0.006 * Math.min(1, tt / 0.2);
    const inc = f / SR;
    const sw = blepSaw(p1, inc) * 0.55 + blepSaw(p2, inc * 1.006) * 0.35 + blepSquare(p3, inc * 0.5) * 0.18;
    p1 += inc; if (p1 >= 1) p1 -= 1;
    p2 += inc * 1.006; if (p2 >= 1) p2 -= 1;
    p3 += inc * 0.5; if (p3 >= 1) p3 -= 1;
    const cut = 650 + 2400 * Math.exp(-tt / 0.09) + (o.bright ?? 250);
    const y = svf.process(sw, cut, 2.2).low;
    const attack = tt < 0.028 ? tt / 0.028 : 1;
    const rel = tt > dur ? Math.exp(-(tt - dur) / 0.08) : 1;
    const env = attack * rel * (0.75 + 0.25 * Math.exp(-tt / 0.2));
    const x = Math.tanh(y * 1.8) * env * vel * 0.36;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: o.delay ?? 0.16, reverb: o.reverb ?? 0.2 });
  }
}
