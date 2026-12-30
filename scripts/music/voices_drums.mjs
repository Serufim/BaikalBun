// Percussion & bass voices for offline phonk renderer.
import { SR, SVF, OnePoleLP, HighPass1, blepSquare, mulberry32, writeEvent, panGains, midiToFreq } from './dsp_core.mjs';

const noiseRng = mulberry32(0x808c0be1);
function noise() { return noiseRng() * 2 - 1; }

export function playKick(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.dur ?? 0.42;
  const start = Math.round(t * SR);
  const len = Math.round(dur * SR);
  let phase = 0;
  const hp = new HighPass1();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const f = 44 + (o.punch ?? 150) * Math.exp(-tt / 0.028);
    phase += f / SR;
    const body = Math.sin(2 * Math.PI * phase);
    const click = i < 90 ? hp.process(noise(), 1800) * Math.exp(-i / 28) * 0.35 : 0;
    const env = Math.exp(-tt / 0.15) * (tt < 0.003 ? tt / 0.003 : 1);
    const x = Math.tanh((body * 1.6 + click) * 2.0) * env * vel * 0.72;
    writeEvent(mix, start + i, x, x);
  }
}

export function playPhonkKick(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.dur ?? 0.5;
  const start = Math.round(t * SR);
  const len = Math.round(dur * SR);
  let p1 = 0, p2 = 0;
  const hp = new HighPass1();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const f = 43 + 155 * Math.exp(-tt / 0.024);
    p1 += f / SR; p2 += (f * 0.5) / SR;
    const sub = Math.sin(2 * Math.PI * p2) * 0.45;
    const body = Math.sin(2 * Math.PI * p1) + sub;
    const click = i < 140 ? hp.process(noise(), 2400) * Math.exp(-i / 36) * 0.45 : 0;
    const env = Math.exp(-tt / 0.17) * (tt < 0.0025 ? tt / 0.0025 : 1);
    const x = Math.tanh((body * 1.35 + click) * 2.5) * env * vel * 0.78;
    writeEvent(mix, start + i, x, x);
  }
}

export function playSnare(mix, t, o = {}) {
  const vel = o.vel ?? 1, tone = o.tone ?? 188, dur = o.dur ?? 0.24;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const bp = new SVF(); let ph = 0;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const n = bp.process(noise(), 1750, 0.9).band * 0.55 + noise() * 0.35;
    ph += (tone - 55 * Math.exp(-tt / 0.025)) / SR;
    const body = Math.sin(2 * Math.PI * ph) * 0.38;
    const env = Math.exp(-tt / 0.095) * (tt < 0.002 ? tt / 0.002 : 1);
    const x = Math.tanh((n * 0.75 + body) * 1.9) * env * vel * 0.62;
    const p = panGains(o.pan ?? 0);
    writeEvent(mix, start + i, x * p[0], x * p[1], { delay: 0.08, reverb: 0.12 });
  }
}

export function playClap(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.dur ?? 0.22;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const bp = new SVF();
  const bursts = [0, 0.010, 0.021, 0.034];
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let env = 0;
    for (let b = 0; b < bursts.length; b++) {
      const dt = tt - bursts[b];
      if (dt >= 0) env = Math.max(env, Math.exp(-dt / (b === 3 ? 0.075 : 0.018)));
    }
    const n = bp.process(noise(), 1450, 1.3).band;
    const x = Math.tanh(n * 2.4) * env * vel * 0.34;
    const p = panGains(o.pan ?? 0);
    writeEvent(mix, start + i, x * p[0], x * p[1], { delay: 0.1, reverb: 0.16 });
  }
}

export function playTrapSnare(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.dur ?? 0.18;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const bp = new SVF(); let ph = 0;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const n = bp.process(noise(), 2200, 1.4).band * 0.8 + noise() * 0.2;
    ph += (215 - 40 * Math.exp(-tt / 0.018)) / SR;
    const env = Math.exp(-tt / 0.065) * (tt < 0.0015 ? tt / 0.0015 : 1);
    const x = Math.tanh((n + Math.sin(2 * Math.PI * ph) * 0.3) * 2.0) * env * vel * 0.5;
    const p = panGains(o.pan ?? 0);
    writeEvent(mix, start + i, x * p[0], x * p[1], { delay: 0.1, reverb: 0.14 });
  }
}

export function playHat(mix, t, o = {}) {
  const vel = o.vel ?? 1, open = Boolean(o.open);
  const dur = open ? 0.22 : 0.055;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const hp = new HighPass1(); const bp = new SVF();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const src = noise() * 0.8;
    const high = hp.process(src, 6200);
    const ring = bp.process(high, open ? 7800 : 8800, 1.8).band;
    const env = Math.exp(-tt / (open ? 0.075 : 0.022)) * (tt < 0.001 ? tt / 0.001 : 1);
    const x = (high * 0.55 + ring * 0.35) * env * vel * (open ? 0.28 : 0.22);
    const p = panGains(o.pan ?? (open ? 0.18 : -0.12));
    writeEvent(mix, start + i, x * p[0], x * p[1], { delay: 0.04 });
  }
}

export function playCrash(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.dur ?? 1.4;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const hpL = new HighPass1(), hpR = new HighPass1(); const bp = new SVF();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const nL = hpL.process(noise(), 4200), nR = hpR.process(noise(), 4500);
    const ring = bp.process(noise(), 6800, 2.2).band;
    const env = Math.exp(-tt / 0.52) * (tt < 0.004 ? tt / 0.004 : 1);
    const g = env * vel * 0.24;
    writeEvent(mix, start + i, (nL * 0.6 + ring * 0.35) * g, (nR * 0.6 + ring * 0.35) * g, { reverb: 0.3 });
  }
}

export function playTom(mix, t, o = {}) {
  const vel = o.vel ?? 1, f0 = o.freq ?? 165, dur = o.dur ?? 0.28;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  let ph = 0; const hp = new HighPass1();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    ph += (f0 * (0.75 + 0.55 * Math.exp(-tt / 0.035))) / SR;
    const body = Math.sin(2 * Math.PI * ph);
    const click = i < 160 ? hp.process(noise(), 900) * Math.exp(-i / 50) * 0.2 : 0;
    const env = Math.exp(-tt / 0.095) * (tt < 0.002 ? tt / 0.002 : 1);
    const x = Math.tanh((body + click) * 1.8) * env * vel * 0.5;
    const p = panGains(o.pan ?? 0);
    writeEvent(mix, start + i, x * p[0], x * p[1], { delay: 0.08, reverb: 0.14 });
  }
}

// Classic TR-808 two-square metallic cowbell through resonant bandpass + grit.
export function playCowbell(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const durSec = Math.max(0.075, Math.min(0.42, (o.dur ?? 0.22) * beatSec));
  const f = midiToFreq(o.note);
  const start = Math.round(t * SR);
  const len = Math.round((durSec + 0.14) * SR);
  const cutoff = Math.min(SR * 0.17, f * 1.46);
  const bp1 = new SVF(), bp2 = new SVF();
  const hp = new HighPass1();
  const p = panGains(o.pan ?? 0);
  const inc1 = f / SR, inc2 = (f * 1.481) / SR, inc3 = (f * 1.484) / SR;
  let p1 = 0.13, p2 = 0.37, p3 = 0.61;
  const tau = 0.045 + durSec * 0.46;
  const rng = mulberry32(0x8080be11);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const s1 = blepSquare(p1, inc1);
    const s2 = blepSquare(p2, inc2);
    const s3 = blepSquare(p3, inc3);
    p1 += inc1; if (p1 >= 1) p1 -= 1;
    p2 += inc2; if (p2 >= 1) p2 -= 1;
    p3 += inc3; if (p3 >= 1) p3 -= 1;
    const raw = s1 * 0.58 + s2 * 0.58 + s3 * 0.22;
    const band = bp1.process(raw, cutoff, 2.15).band;
    const clank = bp2.process(raw, cutoff * 2.03, 1.55).band;
    const body = Math.sin(2 * Math.PI * f * tt) * 0.055;
    const transient = i < 140 ? (rng() * 2 - 1) * (1 - i / 140) * 0.35 : 0;
    const attack = tt < 0.0014 ? tt / 0.0014 : 1;
    const env = attack * Math.exp(-tt / tau) * Math.min(1, Math.max(0, (len / SR - tt) / 0.03));
    const y = hp.process(raw * 0.32 + band * 1.3 + clank * 0.42 + body + transient, f * 0.72);
    const x = Math.tanh(y * 2.6) * env * vel * 0.56;
    writeEvent(mix, start + i, x * p[0], x * p[1], { delay: 0.26, reverb: 0.14 });
  }
}

export function playSub808(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const durSec = Math.max(0.12, (o.dur ?? 0.5) * beatSec);
  const target = midiToFreq(o.note);
  const from = o.slideFrom ? midiToFreq(o.slideFrom) : null;
  const start = Math.round(t * SR);
  const len = Math.round((durSec + 0.14) * SR);
  let ph = 0;
  const lp = new OnePoleLP();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    let f;
    if (from) {
      const k = Math.min(1, tt / 0.065);
      f = Math.exp(Math.log(from) + (Math.log(target) - Math.log(from)) * k);
    } else {
      f = target * (1 + 0.55 * Math.exp(-tt / 0.02));
    }
    ph += f / SR;
    const s = Math.sin(2 * Math.PI * ph);
    const s2 = Math.sin(4 * Math.PI * ph) * 0.22;
    let env = 1;
    if (tt < 0.004) env = tt / 0.004;
    else if (tt > durSec * 0.72) env = Math.exp(-(tt - durSec * 0.72) / 0.085);
    const x = lp.process(Math.tanh((s + s2) * 2.5), 380) * env * vel * 0.76;
    writeEvent(mix, start + i, x, x, { duck: true });
  }
}
