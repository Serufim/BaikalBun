// Web Audio API synthesizer for BAIKAL RUN
// Handles RPM-linked engine, tire/ice screech, nitro whoosh, arcade SFX, and multi-track MIDI radio.

import { getVehicle } from '../vehicles.js';
import { MidiMusicPlayer, BIOME_TO_TRACK, TRACK_SHORT_LABELS } from './midiMusic.js';

// Pre-rendered offline tracks (higher-quality DSP mixes); others fall back to live WebAudio MIDI.
export const RENDERED_TRACK_FILES = {
  IRKUTSK: './assets/music/irkutsk_phonk.mp3',
  BOKHAN: './assets/music/bokhan_road.mp3',
  BAIKAL: './assets/music/baikal_wave.mp3',
  OLKHON: './assets/music/olkhon_steppe.mp3',
  ICE: './assets/music/baikal_ice_frost.mp3',
  NEON: './assets/music/retrowave_neon.mp3',
  VAPOR: './assets/music/vaporwave_sea.mp3',
};

function createNoiseBuffer(ctx, durationSec = 2) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.muted = false;
    this.musicVolume = 1.0;
    this.sfxVolume = 0.50;
    this.radioMode = 'AUTO';
    this.activeBiomeId = 'irkutsk';
    this.midiPlayer = null;

    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;

    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;

    this.screechFilter = null;
    this.screechGain = null;

    this.nitroFilter = null;
    this.nitroGain = null;
    this.nitroWhistle = null;
    this.nitroWhistleGain = null;

    this.noiseBuffer = null;

    this.radioTimer = null;
    this.radioStep = 0;

    this.customAudio = null;
    this.customUrl = null;
    this.hasCustomTrack = false;

    this.renderedBuffers = new Map();
    this.renderedRawBuffers = new Map();
    this.renderedPromises = new Map();
    this._decodeCtx = null;
    this.renderedSource = null;
    this.renderedTrack = null;
    this._trackRequestId = 0;
  }

  async preloadMusic(onProgress) {
    const entries = Object.entries(RENDERED_TRACK_FILES);
    const total = entries.length;
    let done = 0;

    let decodeCtx = this.ctx || this._decodeCtx;
    if (!decodeCtx) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const AC = window.AudioContext || window.webkitAudioContext;
      try {
        if (OAC) decodeCtx = new OAC(2, 1, 44100);
        else if (AC) decodeCtx = new AC();
        this._decodeCtx = decodeCtx;
      } catch {
        decodeCtx = null;
      }
    }

    // Preload compressed audio bytes in parallel (all tracks live in memory),
    // but only decode the active track at boot: decoding all 7 MP3s upfront
    // costs ~230 MB of PCM RAM and several seconds of main-thread work.
    // Other tracks are decoded lazily on first switch (raw bytes are already cached).
    const activeTrack = this._resolveTargetTrack() || 'IRKUTSK';
    await Promise.all(
      entries.map(async ([track, url]) => {
        try {
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const abortT = setTimeout(() => { try { controller && controller.abort(); } catch {} }, 7000);
          let res;
          try {
            res = await fetch(url, controller ? { signal: controller.signal } : undefined);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
          } finally {
            clearTimeout(abortT);
          }
          const ab = await res.arrayBuffer();
          if (track === activeTrack && decodeCtx) {
            const buffer = await new Promise((resolve) => {
              let settled = false;
              const finish = (val) => {
                if (settled) return;
                settled = true;
                clearTimeout(t);
                resolve(val);
              };
              const t = setTimeout(() => finish(null), 4500);
              try {
                const maybe = decodeCtx.decodeAudioData(ab.slice(0), (b) => finish(b), () => finish(null));
                if (maybe && typeof maybe.then === 'function') maybe.then((b) => finish(b)).catch(() => finish(null));
              } catch {
                finish(null);
              }
            });
            if (buffer) this.renderedBuffers.set(track, buffer);
            else this.renderedRawBuffers.set(track, ab);
          } else {
            this.renderedRawBuffers.set(track, ab);
          }
        } catch {
          // Keep live MIDI fallback for this track if preload fails
        }
        done++;
        if (onProgress) onProgress(done, total, track);
      })
    );
  }

  unlock() {
    const wasUnlocked = this.unlocked;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      this._setupGraph();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.unlocked = true;
    if (!wasUnlocked) {
      this._restartRadioLoop();
      if (this.radioMode === 'CUSTOM' && this.customAudio && !this.muted) {
        this.customAudio.play().catch(() => {});
      }
    }
  }

  _setupGraph() {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, now);
    this.masterGain.connect(ctx.destination);

    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.84 * this.sfxVolume, now);
    this.sfxGain.connect(this.masterGain);

    this.musicGain = ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.84 * this.musicVolume, now);
    this.musicGain.connect(this.masterGain);

    this.noiseBuffer = createNoiseBuffer(ctx, 2.0);
    this.midiPlayer = new MidiMusicPlayer(ctx, this.musicGain, this.noiseBuffer);
    this.midiPlayer.setMuted(this.muted);

    // Engine (dual oscillator: sawtooth + sub-octave triangle)
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(280, now);
    this.engineFilter.Q.setValueAtTime(2.0, now);

    this.engineGain = ctx.createGain();
    this.engineGain.gain.setValueAtTime(0, now);

    this.engineOsc1 = ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.setValueAtTime(58, now);

    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.setValueAtTime(29, now);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start(now);
    this.engineOsc2.start(now);

    // Tire / Ice screech noise loop
    const screechSrc = ctx.createBufferSource();
    screechSrc.buffer = this.noiseBuffer;
    screechSrc.loop = true;

    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.setValueAtTime(1450, now);
    this.screechFilter.Q.setValueAtTime(6.0, now);

    this.screechGain = ctx.createGain();
    this.screechGain.gain.setValueAtTime(0, now);

    screechSrc.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.sfxGain);
    screechSrc.start(now);

    // Nitro whoosh + subtle turbine whistle
    const nitroSrc = ctx.createBufferSource();
    nitroSrc.buffer = this.noiseBuffer;
    nitroSrc.loop = true;

    this.nitroFilter = ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.setValueAtTime(650, now);
    this.nitroFilter.Q.setValueAtTime(1.4, now);

    this.nitroGain = ctx.createGain();
    this.nitroGain.gain.setValueAtTime(0, now);

    this.nitroWhistle = ctx.createOscillator();
    this.nitroWhistle.type = 'sine';
    this.nitroWhistle.frequency.setValueAtTime(420, now);

    this.nitroWhistleGain = ctx.createGain();
    this.nitroWhistleGain.gain.setValueAtTime(0, now);

    nitroSrc.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.sfxGain);

    this.nitroWhistle.connect(this.nitroWhistleGain);
    this.nitroWhistleGain.connect(this.sfxGain);

    nitroSrc.start(now);
    this.nitroWhistle.start(now);
  }

  update(player, dt, active = true) {
    if (!this.ctx || !this.unlocked || !this.engineOsc1) return;

    const now = this.ctx.currentTime;
    if (player && player.biomeId) {
      this.setBiome(player.biomeId);
    }
    const speedRatio = Math.max(0, Math.min(1.4, (player.speed || 0) / (player.maxSpeed || 13800)));
    const rpm = Math.max(0, Math.min(1, player.rpm !== undefined ? player.rpm : speedRatio));

    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.screechGain.gain.setTargetAtTime(0, now, 0.05);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.06);
      this.nitroWhistleGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    // Engine frequency scales with real gear-linked RPM + vehicle character + shift dip + nitro boost
    const vehicle = getVehicle(player.vehicleId);
    const vehiclePitch = (vehicle.audio && vehicle.audio.baseFreqMult) || 1.0;
    const nitroBoost = player.nitroActive ? 1.14 : 1.0;
    const shiftDip = player.shiftTimer > 0 ? 0.90 : 1.0;
    const baseFreq = (42 + rpm * 150 + speedRatio * 20) * vehiclePitch * nitroBoost * shiftDip;
    const isV6 = Boolean(vehicle.audio && vehicle.audio.v6Harmonic);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.035);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * (isV6 ? 1.5 : 0.5), now, 0.035);
    this.engineFilter.frequency.setTargetAtTime(
      (isV6 ? 320 : 260) + rpm * (isV6 ? 1120 : 980) + (player.nitroActive ? 550 : 0) - (player.shiftTimer > 0 ? 180 : 0),
      now,
      0.04
    );
    const shiftVolMult = player.shiftTimer > 0 ? 0.72 : 1.0;
    const targetEngVol = (0.045 + speedRatio * 0.07 + (player.nitroActive ? 0.025 : 0)) * shiftVolMult * 0.76;
    this.engineGain.gain.setTargetAtTime(targetEngVol, now, 0.045);

    // Tire / Ice screech (OutRunners squeal intensifies smoothly with driftAngle)
    const driftMag = Math.abs(player.driftAngle || 0);
    let screechVol = 0;
    let screechFreq = 1450;
    let screechQ = 6.0;
    if (player.iceSliding && speedRatio > 0.15) {
      screechVol = (0.075 + driftMag * 0.04) * Math.min(1, speedRatio + 0.25);
      screechFreq = 2600 + speedRatio * 900 + driftMag * 280;
      screechQ = 10.5;
    } else if ((player.drifting || driftMag > 0.16) && speedRatio > 0.2) {
      screechVol = (0.075 + driftMag * 0.065) * Math.min(1, speedRatio + 0.22);
      screechFreq = 1280 + speedRatio * 360 + driftMag * 260;
      screechQ = 7.8;
    } else if (player.offRoad && speedRatio > 0.18) {
      screechVol = 0.055 * Math.min(1, speedRatio);
      screechFreq = 420 + speedRatio * 180;
      screechQ = 1.6;
    }
    this.screechFilter.frequency.setTargetAtTime(screechFreq, now, 0.04);
    this.screechFilter.Q.setTargetAtTime(screechQ, now, 0.04);
    this.screechGain.gain.setTargetAtTime(screechVol, now, 0.04);

    // Nitro whoosh
    const nTarget = player.nitroActive ? 0.085 : 0;
    this.nitroGain.gain.setTargetAtTime(nTarget, now, 0.05);
    this.nitroFilter.frequency.setTargetAtTime(
      player.nitroActive ? 900 + speedRatio * 1400 : 500,
      now,
      0.06
    );
    this.nitroWhistle.frequency.setTargetAtTime(
      player.nitroActive ? 380 + speedRatio * 680 : 300,
      now,
      0.08
    );
    this.nitroWhistleGain.gain.setTargetAtTime(player.nitroActive ? 0.022 : 0, now, 0.05);

    void dt;
  }

  _autoDisconnect(srcNode, ...nodes) {
    srcNode.onended = () => {
      try { srcNode.disconnect(); } catch {}
      for (let i = 0; i < nodes.length; i++) {
        try { nodes[i].disconnect(); } catch {}
      }
    };
  }

  playCheckpoint() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playCrash() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;

    // Noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.3);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    this._autoDisconnect(src, filter, nGain);
    src.start(now);
    src.stop(now + 0.34);

    // Low impact thump
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    oGain.gain.setValueAtTime(0.32, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(oGain);
    oGain.connect(this.sfxGain);
    this._autoDisconnect(osc, oGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playPickup() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 880.0, 1318.51];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      this._autoDisconnect(osc, gain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  playShift() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    this._autoDisconnect(osc, gain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playNearMiss() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    const now = this.ctx.currentTime;

    // Fast swoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    filter.Q.setValueAtTime(2.8, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.16, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    this._autoDisconnect(src, filter, nGain);
    src.start(now);
    src.stop(now + 0.24);

    // Bonus ding
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now + 0.03);
    osc.frequency.setValueAtTime(1318.5, now + 0.09);
    oGain.gain.setValueAtTime(0.09, now + 0.03);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(oGain);
    oGain.connect(this.sfxGain);
    this._autoDisconnect(osc, oGain);
    osc.start(now + 0.03);
    osc.stop(now + 0.28);
  }

  _resolveTargetTrack() {
    if (this.radioMode === 'AUTO') {
      return BIOME_TO_TRACK[this.activeBiomeId] || 'IRKUTSK';
    }
    if (TRACK_SHORT_LABELS[this.radioMode]) {
      return this.radioMode;
    }
    return null;
  }

  getActiveTrackLabel() {
    if (this.radioMode === 'AUTO') {
      const tr = this._resolveTargetTrack() || 'IRKUTSK';
      return `AUTO·${TRACK_SHORT_LABELS[tr] || tr}`;
    }
    return this.radioMode || 'OFF';
  }

  setBiome(biomeId) {
    const next = biomeId || 'irkutsk';
    if (next === this.activeBiomeId) return;
    this.activeBiomeId = next;
    if (this.unlocked && this.radioMode === 'AUTO') {
      this._restartRadioLoop();
    }
  }

  _stopRadioLoop() {
    this._trackRequestId++;
    if (this.renderedSource) {
      try { this.renderedSource.stop(); } catch {}
      try { this.renderedSource.disconnect(); } catch {}
      this.renderedSource = null;
    }
    this.renderedTrack = null;
    if (this.midiPlayer) {
      this.midiPlayer.stop();
    }
    if (this.radioTimer !== null) {
      clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }

  _startRenderedSource(buffer, track) {
    if (!this.ctx || !this.musicGain) return;
    if (this.renderedSource) {
      try { this.renderedSource.stop(); } catch {}
      try { this.renderedSource.disconnect(); } catch {}
      this.renderedSource = null;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(this.musicGain);
    src.start();
    this.renderedSource = src;
    this.renderedTrack = track;
  }

  _playRenderedTrack(track, requestId) {
    const url = RENDERED_TRACK_FILES[track];
    if (!url) return false;
    const cached = this.renderedBuffers.get(track);
    const start = (buffer) => {
      if (requestId !== this._trackRequestId || !this.unlocked || !this.ctx) return;
      this._startRenderedSource(buffer, track);
    };
    if (cached) {
      start(cached);
      return true;
    }
    const raw = this.renderedRawBuffers.get(track);
    if (raw) {
      this.renderedRawBuffers.delete(track);
      this.ctx.decodeAudioData(raw.slice(0))
        .then((decoded) => {
          this.renderedBuffers.set(track, decoded);
          start(decoded);
        })
        .catch(() => {
          if (requestId === this._trackRequestId && this.midiPlayer) {
            this.midiPlayer.setMuted(this.muted);
            this.midiPlayer.play(track);
          }
        });
      return true;
    }
    let promise = this.renderedPromises.get(track);
    if (!promise) {
      promise = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.arrayBuffer();
        })
        .then((ab) => this.ctx.decodeAudioData(ab))
        .then((decoded) => {
          this.renderedBuffers.set(track, decoded);
          this.renderedPromises.delete(track);
          return decoded;
        })
        .catch(() => {
          this.renderedPromises.delete(track);
          return null;
        });
      this.renderedPromises.set(track, promise);
    }
    promise.then((buffer) => {
      if (requestId !== this._trackRequestId || !this.unlocked || !this.ctx) return;
      if (buffer) {
        this._startRenderedSource(buffer, track);
      } else if (this.midiPlayer) {
        this.midiPlayer.setMuted(this.muted);
        this.midiPlayer.play(track);
      }
    });
    return true;
  }

  _restartRadioLoop() {
    this._stopRadioLoop();
    if (!this.ctx || !this.unlocked || !this.midiPlayer) return;
    const track = this._resolveTargetTrack();
    if (!track) return;
    const requestId = this._trackRequestId;
    if (this._playRenderedTrack(track, requestId)) return;
    this.midiPlayer.setMuted(this.muted);
    this.midiPlayer.play(track);
  }

  setRadioMode(mode) {
    this.radioMode = mode;
    this._stopRadioLoop();

    if (this.customAudio) {
      if (mode === 'CUSTOM' && !this.muted) {
        this.customAudio.play().catch(() => {});
      } else {
        this.customAudio.pause();
      }
    }

    if (this.unlocked && this._resolveTargetTrack()) {
      this._restartRadioLoop();
    }
  }

  loadCustomAudio(file) {
    if (!file) return;
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    if (this.customUrl) {
      URL.revokeObjectURL(this.customUrl);
      this.customUrl = null;
    }

    this.customUrl = URL.createObjectURL(file);
    const el = new Audio(this.customUrl);
    el.loop = true;
    el.volume = Math.max(0, Math.min(1, this.musicVolume));
    el.muted = this.muted;
    this.customAudio = el;
    this.hasCustomTrack = true;

    this.setRadioMode('CUSTOM');
    if (this.unlocked && !this.muted) {
      el.play().catch(() => {});
    }
  }

  setMusicVolume(v) {
    const val = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1.0));
    this.musicVolume = val;
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(0.84 * val, this.ctx.currentTime, 0.02);
    }
    if (this.customAudio) {
      this.customAudio.volume = val;
    }
    return this.musicVolume;
  }

  setSfxVolume(v) {
    const val = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.5));
    this.sfxVolume = val;
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(0.84 * val, this.ctx.currentTime, 0.02);
    }
    return this.sfxVolume;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.midiPlayer) {
      this.midiPlayer.setMuted(this.muted);
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
    if (this.customAudio) {
      this.customAudio.muted = this.muted;
      if (this.muted) {
        this.customAudio.pause();
      } else if (this.radioMode === 'CUSTOM' && this.unlocked) {
        this.customAudio.play().catch(() => {});
      }
    }
    return this.muted;
  }
}
