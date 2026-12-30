// Bells, electric piano, ambient beds & textures for offline music renderer.
import { SR, SVF, OnePoleLP, HighPass1, blepSaw, mulberry32, writeEvent, panGains, midiToFreq } from './dsp_core.mjs';

export function playIceBell(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.15, (o.dur ?? 1) * beatSec);
  const f = midiToFreq(o.note);
  const start = Math.round(t * SR), len = Math.round((dur + 0.8) * SR);
  const pn = panGains(o.pan ?? 0);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const idx = Math.exp(-tt / 0.18) * 2.4;
    const mod = Math.sin(2 * Math.PI * f * 3.501 * tt) * idx;
    const car = Math.sin(2 * Math.PI * f * tt + mod);
    const shimmer = Math.sin(2 * Math.PI * f * 2.005 * tt + mod * 0.5) * 0.22;
    const attack = tt < 0.002 ? tt / 0.002 : 1;
    const env = attack * Math.exp(-tt / (0.32 + dur * 0.35)) * Math.min(1, (len / SR - tt) / 0.08);
    const x = (car * 0.75 + shimmer) * env * vel * 0.26;
    writeEvent(mix, start + i, x * pn[0], x * pn[1], { delay: 0.38, reverb: 0.36 });
  }
}

export function playEPiano(mix, t, o = {}) {
  const vel = o.vel ?? 1, beatSec = o.beatSec ?? 0.5;
  const dur = Math.max(0.25, (o.dur ?? 1.5) * beatSec);
  const notes = o.notes || [o.note ?? 60];
  const start = Math.round(t * SR), len = Math.round((dur + 0.5) * SR);
  const pn = panGains(o.pan ?? 0);
  for (let ni = 0; ni < notes.length; ni++) {
    const f = midiToFreq(notes[ni]);
    const det = 1 + (ni % 2 === 0 ? 0.0015 : -0.0015);
    for (let i = 0; i < len; i++) {
      const tt = i / SR;
      const idx = 1.7 * Math.exp(-tt / 0.25) + 0.15;
      const mod = Math.sin(2 * Math.PI * f * 2.01 * tt) * idx;
      const car = Math.sin(2 * Math.PI * f * det * tt + mod);
      const tine = Math.sin(2 * Math.PI * f * 4.02 * tt) * Math.exp(-tt / 0.05) * 0.15;
      const attack = tt < 0.006 ? tt / 0.006 : 1;
      const env = attack * Math.exp(-tt / (0.45 + dur * 0.4)) * (tt > dur ? Math.exp(-(tt - dur) / 0.16) : 1);
      const g = env * vel * 0.22 / Math.sqrt(Math.max(1, notes.length));
      const out = (car + tine) * g;
      writeEvent(mix, start + i, out * pn[0], out * pn[1], { delay: 0.18, reverb: 0.22 });
    }
  }
}

export function playWind(mix, t, o = {}) {
  const vel = o.vel ?? 1, dur = o.durSec ?? 8;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const rng = mulberry32(o.seed ?? 777);
  const bpL = new SVF(), bpR = new SVF(), lpL = new OnePoleLP();
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const u = tt / dur;
    const env = Math.sin(Math.PI * Math.min(1, u)) * vel * 0.3;
    const cut = (o.cutoff ?? 700) + Math.sin(tt * 0.6 + 1) * 260;
    const nL = rng() * 2 - 1, nR = rng() * 2 - 1;
    const l = lpL.process(bpL.process(nL, cut, 1.1).band, 1800);
    const r = bpR.process(nR, cut * 1.04, 1.1).band;
    writeEvent(mix, start + i, l * env, r * env, { reverb: 0.35 });
  }
}

export function playVinylBed(mix, t, o = {}) {
  const dur = o.durSec ?? 80, vel = o.vel ?? 1;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const rng = mulberry32(o.seed ?? 1994);
  const hpL = new HighPass1(), hpR = new HighPass1();
  let crackle = 0;
  for (let i = 0; i < len; i++) {
    const white = (crackle > 0 ? 0.3 : 1) * (rng() * 2 - 1) * 0.04;
    crackle--;
    if (rng() < 0.00035) { crackle = 20 + Math.floor(rng() * 60); }
    const yL = hpL.process(white, 1600) * vel * 0.5;
    const yR = hpR.process((rng() * 2 - 1) * 0.04, 1600) * vel * 0.5;
    writeEvent(mix, start + i, yL, yR);
  }
}

export function playSweep(mix, t, o = {}) {
  // white-noise down/up sweep for transitions (e.g. reverse cymbal / snow gust)
  const vel = o.vel ?? 1, dur = o.durSec ?? 2;
  const start = Math.round(t * SR), len = Math.round(dur * SR);
  const rng = mulberry32(o.seed ?? 555);
  const hp = new HighPass1(), bp = new SVF();
  const up = o.up !== false;
  for (let i = 0; i < len; i++) {
    const tt = i / SR, u = tt / dur;
    const prog = up ? u : 1 - u;
    const env = Math.pow(up ? u : 1 - u, up ? 2 : 1.2) * vel * 0.28;
    const cut = 300 * Math.pow(25, prog);
    const n = rng() * 2 - 1;
    const y = bp.process(hp.process(n, cut * 0.4), cut, 1.4).band;
    const p = panGains(Math.sin(u * Math.PI * 2) * 0.35);
    writeEvent(mix, start + i, y * env * p[0], y * env * p[1], { reverb: 0.28 });
  }
}
