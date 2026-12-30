// Offline sample-based DSP core for rendering game music loops.
// Pure JS, no dependencies. Stereo 44.1 kHz, bus delay/reverb, sidechain, soft limiter.
import fs from 'fs';

export const SR = 44100;

export function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function panGains(pan = 0) {
  const p = Math.max(-1, Math.min(1, pan));
  const a = (p + 1) * 0.25 * Math.PI;
  return [Math.cos(a), Math.sin(a)];
}

// Chamberlin state-variable filter
export class SVF {
  constructor() { this.low = 0; this.band = 0; }
  process(x, cutoff, q = 1) {
    const fc = Math.max(20, Math.min(SR * 0.21, cutoff));
    const f = 2 * Math.sin(Math.PI * fc / SR);
    const damp = Math.max(0.05, 1 / Math.max(0.3, q));
    this.low += f * this.band;
    const high = x - this.low - damp * this.band;
    this.band += f * high;
    return { low: this.low, band: this.band, high };
  }
}

export class OnePoleLP {
  constructor() { this.y = 0; }
  process(x, cutoff) {
    const a = Math.exp(-2 * Math.PI * cutoff / SR);
    this.y = x * (1 - a) + this.y * a;
    return this.y;
  }
}

export class HighPass1 {
  constructor() { this.px = 0; this.py = 0; }
  process(x, cutoff) {
    const rc = 1 / (2 * Math.PI * cutoff);
    const a = rc / (rc + 1 / SR);
    const y = a * (this.py + x - this.px);
    this.px = x;
    this.py = y;
    return y;
  }
}

export function blepSaw(phase, dt) {
  let v = 2 * phase - 1;
  if (phase < dt) { const t = phase / dt; v -= t + t - t * t - 1; }
  else if (phase > 1 - dt) { const t = (phase - 1) / dt; v -= t * t + t + t + 1; }
  return v;
}

export function blepSquare(phase, dt) {
  let v = phase < 0.5 ? 1 : -1;
  if (phase < dt) { const t = phase / dt; v += t + t - t * t - 1; }
  else if (phase > 1 - dt) { const t = (phase - 1) / dt; v += t * t + t + t + 1; }
  const p2 = phase + 0.5; const p = p2 >= 1 ? p2 - 1 : p2;
  if (p < dt) { const t = p / dt; v -= t + t - t * t - 1; }
  else if (p > 1 - dt) { const t = (p - 1) / dt; v -= t * t + t + t + 1; }
  return v;
}

export function createMix(loopSec, tailSec = 4) {
  const total = Math.ceil((loopSec + tailSec) * SR);
  const loopSamples = Math.round(loopSec * SR);
  return {
    total,
    loopSamples,
    L: new Float32Array(total),
    R: new Float32Array(total),
    DL: new Float32Array(total),
    DR: new Float32Array(total),
    RL: new Float32Array(total),
    RR: new Float32Array(total),
    duck: new Float32Array(total).fill(1),
  };
}

export function writeEvent(mix, idx, l, r, o = {}) {
  if (idx < 0 || idx >= mix.total) return;
  const d = o.duck ? mix.duck[idx] : 1;
  const g = o.gain === undefined ? 1 : o.gain;
  const dl = l * g * d, dr = r * g * d;
  mix.L[idx] += dl;
  mix.R[idx] += dr;
  if (o.delay) {
    const w = o.delay * g;
    mix.DL[idx] += dl * w;
    mix.DR[idx] += dr * w;
  }
  if (o.reverb) {
    const w = o.reverb * g;
    mix.RL[idx] += dl * w;
    mix.RR[idx] += dr * w;
  }
}

export function applyDelay(mix, delaySec, feedback = 0.38, damp = 2600) {
  const d = Math.max(1, Math.round(delaySec * SR));
  const wL = new Float32Array(d), wR = new Float32Array(d);
  let lpL = 0, lpR = 0;
  let wi = 0;
  const a = Math.exp(-2 * Math.PI * damp / SR);
  for (let i = 0; i < mix.total; i++) {
    const outL = wL[wi], outR = wR[wi];
    lpL = outL * (1 - a) + lpL * a;
    lpR = outR * (1 - a) + lpR * a;
    // ping-pong: left feeds right delayed and vice versa
    const inL = mix.DL[i] + lpR * feedback;
    const inR = mix.DR[i] + lpL * feedback;
    wL[wi] = inL;
    wR[wi] = inR;
    mix.L[i] += outL * 0.55;
    mix.R[i] += outR * 0.55;
    wi++; if (wi >= d) wi = 0;
  }
}

export function applyReverb(mix) {
  const combsL = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const combsR = [1139, 1211, 1299, 1379, 1445, 1514, 1580, 1640];
  const aps = [225, 556, 441, 341];
  const mk = (lens) => lens.map((n) => ({ buf: new Float32Array(n), i: 0, lp: 0 }));
  const cL = mk(combsL), cR = mk(combsR);
  const apL = mk(aps), apR = mk(aps.map((n) => n + 23));
  const fb = 0.82, damp = 0.32;
  for (let i = 0; i < mix.total; i++) {
    let sumL = 0, sumR = 0;
    for (let k = 0; k < cL.length; k++) {
      const c = cL[k];
      const y = c.buf[c.i];
      c.lp = y * (1 - damp) + c.lp * damp;
      c.buf[c.i] = mix.RL[i] * 0.07 + c.lp * fb;
      c.i++; if (c.i >= c.buf.length) c.i = 0;
      sumL += y;
    }
    for (let k = 0; k < cR.length; k++) {
      const c = cR[k];
      const y = c.buf[c.i];
      c.lp = y * (1 - damp) + c.lp * damp;
      c.buf[c.i] = mix.RR[i] * 0.07 + c.lp * fb;
      c.i++; if (c.i >= c.buf.length) c.i = 0;
      sumR += y;
    }
    for (let k = 0; k < apL.length; k++) {
      const a = apL[k];
      const bo = a.buf[a.i];
      const y = -sumL + bo;
      a.buf[a.i] = sumL + bo * 0.5;
      a.i++; if (a.i >= a.buf.length) a.i = 0;
      sumL = y;
    }
    for (let k = 0; k < apR.length; k++) {
      const a = apR[k];
      const bo = a.buf[a.i];
      const y = -sumR + bo;
      a.buf[a.i] = sumR + bo * 0.5;
      a.i++; if (a.i >= a.buf.length) a.i = 0;
      sumR = y;
    }
    mix.L[i] += sumL * 0.34;
    mix.R[i] += sumR * 0.34;
  }
}

export function foldAndMaster(mix, outWav) {
  const n = mix.loopSamples;
  const L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < mix.total; i++) {
    const j = i % n;
    L[j] += mix.L[i];
    R[j] += mix.R[i];
  }
  // gentle stereo bus glue + soft limiter (proper gain staging before tanh)
  let rawPeak = 0, rawRms = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    if (a > rawPeak) rawPeak = a;
    rawRms += L[i] * L[i] + R[i] * R[i];
  }
  rawRms = Math.sqrt(rawRms / (2 * n));
  const drive = rawPeak > 0 ? 1.22 / rawPeak : 1;
  let peak = 0, rms = 0;
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * drive);
    R[i] = Math.tanh(R[i] * drive);
    const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    if (a > peak) peak = a;
  }
  const norm = peak > 0 ? 0.92 / peak : 1;
  for (let i = 0; i < n; i++) {
    L[i] *= norm; R[i] *= norm;
    rms += L[i] * L[i] + R[i] * R[i];
  }
  rms = Math.sqrt(rms / (2 * n));
  console.log(`mastered: loop ${(n / SR).toFixed(2)}s, raw peak ${rawPeak.toFixed(2)} rms ${rawRms.toFixed(3)} -> peak ${ (peak * norm).toFixed(3)}, rms ${rms.toFixed(3)}`);

  const dataLen = n * 4;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataLen, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(dataLen, 40);
  let p = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i]));
    const r = Math.max(-1, Math.min(1, R[i]));
    buf.writeInt16LE(Math.round(l * 32767), p); p += 2;
    buf.writeInt16LE(Math.round(r * 32767), p); p += 2;
  }
  fs.writeFileSync(outWav, buf);
}
