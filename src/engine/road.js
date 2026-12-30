import {
  SEGMENT_LENGTH,
  RUMBLE_LENGTH,
  STAGE_LENGTH,
  FORK_APPROACH_LEN,
  FORK_SPLIT_LEN,
  FORK_MAX_SPREAD,
  PLAYER_Z,
} from '../config.js';
import { getBiome, lerpColor } from '../world/biomes.js';
import { LINEAR_ROUTE, getNextBiome } from '../world/route.js';
import { populateTraffic } from './traffic.js';

const CROSSFADE_LENGTH = 460;

const FALLBACK_TUNNELS = {
  irkutsk: [
    { atRatio: 0.40, length: 6, style: 'moscow_gates', name: 'МОСКОВСКИЕ ВОРОТА' },
  ],
  serpentine: [
    { atRatio: 0.14, length: 260, style: 'concrete', name: 'КУЛТУКСКИЙ ТОННЕЛЬ' },
    { atRatio: 0.42, length: 320, style: 'stone', name: 'СЛЮДЯНСКИЙ ТОННЕЛЬ' },
    { atRatio: 0.72, length: 380, style: 'concrete', name: 'ТОННЕЛЬ ХАМАР-ДАБАН' },
  ],
  taiga: [],
  baikal_coast: [
    { atRatio: 0.61, length: 240, style: 'kbzd', windowRight: true, name: 'ГАЛЕРЕЯ КБЖД №1' },
    { atRatio: 0.74, length: 320, style: 'kbzd', windowRight: true, name: 'ПОРТОВАЯ ГАЛЕРЕЯ' },
    { atRatio: 0.88, length: 460, style: 'kbzd', windowRight: true, name: 'КБЖД • УТЁС БАРАНУС' },
  ],
  retrowave: [
    { atRatio: 0.32, length: 280, style: 'neon', name: 'CYBER GRID TUNNEL' },
    { atRatio: 0.72, length: 440, style: 'neon', name: 'SYNTHWAVE PORTAL' },
  ],
};

function smoothstep(t) {
  const c = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

function easeInOut(a, b, p) {
  const c = p <= 0 ? 0 : p >= 1 ? 1 : p;
  return a + (b - a) * (-Math.cos(c * Math.PI) * 0.5 + 0.5);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function isOverheadSpec(spec) {
  if (!spec) return false;
  return (
    spec.key === 'neon_arch' ||
    spec.key === 'start_arch' ||
    (spec.minOffset === 0 && spec.maxOffset === 0)
  );
}

function isTreeSpec(spec) {
  if (!spec) return false;
  const k = spec.key;
  return (
    k === 'pine' ||
    k === 'larch' ||
    k === 'birch' ||
    k === 'stilt_tree_1' ||
    k === 'stilt_tree_2' ||
    k === 'neon_palm'
  );
}

function pickWeighted(pool, totalWeight) {
  if (!pool || pool.length === 0) return null;
  let r = Math.random() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    r -= pool[i].weight || 1;
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function sumWeights(pool) {
  let total = 0;
  for (let i = 0; i < pool.length; i++) total += pool[i].weight || 1;
  return total;
}

function makeSolidColorObj(biome, isDark) {
  const target = isDark ? biome.colors.dark : biome.colors.light;
  return {
    road: target.road,
    rumble: target.rumble,
    grass: target.grass,
    lane: target.lane,
  };
}

function makeBlendedColor(biome, prevBiome, isDark, fadeT) {
  const target = isDark ? biome.colors.dark : biome.colors.light;
  const src = isDark ? prevBiome.colors.dark : prevBiome.colors.light;
  return {
    road: lerpColor(src.road, target.road, fadeT),
    rumble: lerpColor(src.rumble, target.rumble, fadeT),
    grass: lerpColor(src.grass, target.grass, fadeT),
    lane: lerpColor(src.lane, target.lane, fadeT),
  };
}

/**
 * Pick an Irkutsk 3D building tuned by sub-zone ratio u in [0, 1]:
 *   0.00..0.28: 130th Quarter / wooden old town (lace izbas + 2f wooden terems)
 *   0.28..0.52: Center & Angara embankment (stalinkas left, open riverfront right) + Moscow Gates
 *   0.52..0.82: Soviet districts (detailed 5-story khrushchevkas w/ shops + stalinkas)
 *   0.82..1.00: outskirts (wooden houses + occasional brick)
 */
function pickIzbaSpec(seed = 0, side = -1, span = 9) {
  const idx = Math.abs(Math.floor(seed)) % 4;
  if (idx === 0) {
    return { side, span, offset: 1.82, width: 0.96, height: 2040, type: 'wooden_izba_3d', floors: 1, variant: 0, shopType: null, seed };
  }
  if (idx === 1) {
    return { side, span, offset: 1.84, width: 0.98, height: 1960, type: 'izba_carved_1f', floors: 1, variant: 0, shopType: null, seed };
  }
  if (idx === 2) {
    return { side, span, offset: 1.88, width: 1.02, height: 2320, type: 'irkutsk_terem_2f', floors: 2, variant: 0, shopType: null, seed };
  }
  return { side, span, offset: 1.90, width: 1.06, height: 2440, type: 'izba_mansion_2f', floors: 2, variant: 0, shopType: null, seed };
}

function pickIrkutskBuildingType(u) {
  const roll = Math.random();
  let kind;
  if (u < 0.28) {
    if (roll < 0.28) kind = 'wooden_izba_3d';
    else if (roll < 0.54) kind = 'izba_carved_1f';
    else if (roll < 0.74) kind = 'irkutsk_terem_2f';
    else if (roll < 0.90) kind = 'izba_mansion_2f';
    else kind = 'merchant_2f';
  } else if (u < 0.52) {
    if (roll < 0.45) kind = 'stalinka_4f';
    else if (roll < 0.68) kind = 'merchant_2f';
    else if (roll < 0.85) kind = 'izba_mansion_2f';
    else kind = 'irkutsk_terem_2f';
  } else if (u < 0.82) {
    if (roll < 0.42) kind = 'khrushchevka_panel';
    else if (roll < 0.72) kind = 'khrushchevka_brick';
    else kind = 'stalinka_4f';
  } else {
    if (roll < 0.26) kind = 'wooden_izba_3d';
    else if (roll < 0.50) kind = 'izba_carved_1f';
    else if (roll < 0.68) kind = 'irkutsk_terem_2f';
    else if (roll < 0.82) kind = 'izba_mansion_2f';
    else kind = 'khrushchevka_brick';
  }

  if (kind === 'khrushchevka_panel' || kind === 'khrushchevka_brick') {
    const sRoll = Math.random();
    let shopType = null;
    if (sRoll < 0.24) shopType = 'slata';
    else if (sRoll < 0.48) shopType = 'blue_green';
    else if (sRoll < 0.64) shopType = 'soviet';
    return {
      type: kind,
      floors: 5,
      height: 3450 + ((Math.random() * 480) | 0),
      width: 0.96 + Math.random() * 0.14,
      offset: 1.64 + Math.random() * 0.16,
      span: 8 + ((Math.random() * 3) | 0),
      variant: 0,
      shopType,
    };
  }
  if (kind === 'stalinka_4f') {
    return {
      type: kind,
      floors: 4,
      height: 3550 + ((Math.random() * 480) | 0),
      width: 0.88 + Math.random() * 0.12,
      offset: 1.64 + Math.random() * 0.16,
      span: 8 + ((Math.random() * 3) | 0),
      variant: (Math.random() * 3) | 0,
      shopType: null,
    };
  }
  if (kind === 'irkutsk_terem_2f' || kind === 'izba_mansion_2f') {
    const isMansion = kind === 'izba_mansion_2f';
    return {
      type: kind,
      floors: 2,
      height: (isMansion ? 2360 : 2250) + ((Math.random() * 340) | 0),
      width: (isMansion ? 1.06 : 1.02) + Math.random() * 0.14,
      offset: 1.62 + Math.random() * 0.16,
      span: 7 + ((Math.random() * 3) | 0),
      variant: 0,
      shopType: null,
    };
  }
  if (kind === 'merchant_2f') {
    return {
      type: kind,
      floors: 2,
      height: 2150 + ((Math.random() * 280) | 0),
      width: 0.54 + Math.random() * 0.08,
      offset: 1.60 + Math.random() * 0.15,
      span: 7 + ((Math.random() * 2) | 0),
      variant: (Math.random() * 3) | 0,
      shopType: null,
    };
  }
  return {
    type: kind === 'izba_carved_1f' ? 'izba_carved_1f' : 'wooden_izba_3d',
    floors: 1,
    height: 1950 + ((Math.random() * 320) | 0),
    width: 0.94 + Math.random() * 0.14,
    offset: 1.62 + Math.random() * 0.16,
    span: 7 + ((Math.random() * 2) | 0),
    variant: 0,
    shopType: null,
  };
}

export class Road {
  constructor() {
    this.segments = [];
    this.cars = [];
    this.mode = 'ARCADE';
    this.lastBiomeId = null;
    this.finishLine = false;
    this._lastCleanupIdx = 0;
  }

  reset(mode = 'ARCADE', startBiomeId = 'irkutsk') {
    this.segments = [];
    this.cars = [];
    this.mode = mode;
    this.lastBiomeId = null;
    this.lastStageNum = 0;
    this.finishLine = false;
    this._lastCleanupIdx = 0;
    const idx = LINEAR_ROUTE.indexOf(startBiomeId);
    const biomeId = idx >= 0 ? LINEAR_ROUTE[idx] : 'irkutsk';
    const startStage = idx >= 0 ? idx + 1 : 1;
    this.appendStage(biomeId, startStage, mode, true);
    // Pre-append next stage seamlessly so biome approaches continuously with zero pop-in
    const nextBiome = getNextBiome(biomeId, startStage, mode);
    if (nextBiome) {
      this.appendStage(nextBiome, startStage + 1, mode, false);
    }
  }

  ensureAhead(playerZ, mode = this.mode) {
    if (this.finishLine || this.segments.length === 0) return;
    const playerIdx = Math.floor(playerZ / SEGMENT_LENGTH);
    if (this.segments.length - playerIdx < 1200) {
      const nextBiome = getNextBiome(this.lastBiomeId, this.lastStageNum, mode);
      if (nextBiome) {
        this.appendStage(nextBiome, this.lastStageNum + 1, mode, false);
      }
    }
  }

  findSegment(z) {
    const len = this.segments.length;
    if (len === 0) return null;
    const rawIdx = Math.floor(z / SEGMENT_LENGTH);
    const idx = rawIdx < 0 ? 0 : rawIdx >= len ? len - 1 : rawIdx;
    const seg = this.segments[idx];
    if (seg) return seg;
    // If segment was GC'd by cleanupBehind, fall back to oldest live segment
    const safeIdx = Math.max(0, Math.min(len - 1, this._lastCleanupIdx || 0));
    return this.segments[safeIdx] || null;
  }

  findNextTunnelSegmentIndex(fromIdx = 0) {
    const start = fromIdx < 0 ? 0 : fromIdx;
    const len = this.segments.length;
    let fallbackIdx = -1;
    for (let i = start; i < len; i++) {
      const seg = this.segments[i];
      if (!seg || !seg.tunnel) continue;
      if (seg.tunnel.entrance) return i;
      if (fallbackIdx === -1) fallbackIdx = i;
    }
    return fallbackIdx;
  }

  /**
   * Memory hygiene for long FREE CRUISE runs: clear heavy arrays on segments
   * far behind the camera while preserving segment objects so indices stay valid.
   */
  cleanupBehind(playerZ, keepBehind = 400) {
    const cutoff = Math.floor(playerZ / SEGMENT_LENGTH) - keepBehind;
    if (cutoff <= this._lastCleanupIdx) return 0;
    const end = Math.min(cutoff, this.segments.length);
    let cleared = 0;
    for (let i = this._lastCleanupIdx; i < end; i++) {
      const seg = this.segments[i];
      if (!seg) continue;
      if (seg.sprites) seg.sprites.length = 0;
      if (seg.cars) seg.cars.length = 0;
      if (seg.buildings3D) seg.buildings3D.length = 0;
      seg.pickup = null;
      seg.crossingBabr = null;
      this.segments[i] = null;
      cleared++;
    }
    this._lastCleanupIdx = end;
    return cleared;
  }

  getTrackLength() {
    return this.segments.length * SEGMENT_LENGTH;
  }

  _lastY() {
    return this.segments.length > 0
      ? this.segments[this.segments.length - 1].p2.world.y
      : 0;
  }

  _lastCurve() {
    return this.segments.length > 0
      ? this.segments[this.segments.length - 1].curve
      : 0;
  }

  _pushSegment(curve, y, biome, prevBiome, fadeT, solidLight, solidDark, fork = null, isFinish = false) {
    const index = this.segments.length;
    const p1y = index > 0 ? this.segments[index - 1].p2.world.y : 0;
    const isDark = ((index / RUMBLE_LENGTH) | 0) % 2 === 1;
    const blend = fadeT >= 1 ? 1 : smoothstep(fadeT);
    const color = (!prevBiome || blend >= 1)
      ? (isDark ? solidDark : solidLight)
      : makeBlendedColor(biome, prevBiome, isDark, blend);

    const seg = {
      index,
      p1: {
        world: { x: 0, y: p1y, z: index * SEGMENT_LENGTH },
        camera: { x: 0, y: 0, z: 0 },
        screen: { x: 0, y: 0, yf: 0, w: 0, scale: 0 },
      },
      p2: {
        world: { x: 0, y, z: (index + 1) * SEGMENT_LENGTH },
        camera: { x: 0, y: 0, z: 0 },
        screen: { x: 0, y: 0, yf: 0, w: 0, scale: 0 },
      },
      curve,
      color,
      biome,
      biomeId: biome.id,
      prevBiomeId: prevBiome ? prevBiome.id : biome.id,
      biomeBlend: blend,
      lanes: 3,
      roadWidthScale: 1.0,
      roadWidthScale1: 1.0,
      roadWidthScale2: 1.0,
      hasOncoming: false,
      isGesDam: false,
      damAbutment: false,
      craneFoot: false,
      memorialPlazaLeft: false,
      eternalFlameGround: null,
      roundabout: null,
      datsanZone: false,
      datsanGate: null,
      khurdeLeft: false,
      khurdeRight: false,
      villageFenceLeft: false,
      villageFenceRight: false,
      isPasture: false,
      prayerFlags: false,
      isClearing: false,
      sprites: [],
      cars: [],
      clip: 0,
      fork,
      isFinish,
      finishLine: isFinish,
      isCheckpoint: false,
      checkpointStage: 0,
      checkpointTriggered: false,
      waterLeft: false,
      waterRight: false,
      tunnel: null,
      cliffLeft: false,
      cliffRight: false,
      cliffLeftHeight: 0,
      cliffRightHeight: 0,
      cliffLeftH1: 0,
      cliffLeftH2: 0,
      cliffRightH1: 0,
      cliffRightH2: 0,
      guardrailLeft: false,
      guardrailRight: false,
      cityFenceLeft: false,
      cityFenceRight: false,
      sidewalk: false,
      buildings3D: [],
      pickup: null,
      crossingBabr: null,
    };
    this.segments.push(seg);
    return seg;
  }

  _addSprite(segIndex, key, offset, scale = 1) {
    const seg = this.segments[segIndex];
    if (!seg) return;
    seg.sprites.push({ key, offset, scale });
  }

  _applyTunnels(startIdx, mainEndIdx, biome) {
    const tunnelDefs = (Array.isArray(biome.tunnels) && biome.tunnels.length > 0)
      ? biome.tunnels
      : (FALLBACK_TUNNELS[biome.id] || []);
    if (!tunnelDefs || tunnelDefs.length === 0) return;

    const mainLen = mainEndIdx - startIdx + 1;
    if (mainLen < 120) return;

    for (let ti = 0; ti < tunnelDefs.length; ti++) {
      const t = tunnelDefs[ti];
      const minTunnelLen = t.style === 'moscow_gates' ? 5 : 10;
      const len = Math.max(minTunnelLen, Math.min(620, Math.floor(t.length ?? 240)));
      const rawStart = startIdx + Math.floor(mainLen * (t.atRatio ?? 0.5)) - Math.floor(len * 0.5);
      const tStart = clamp(rawStart, startIdx + 36, mainEndIdx - len - 28);
      const tEnd = tStart + len - 1;
      if (tEnd <= tStart || tEnd >= this.segments.length - 1) continue;

      let overlaps = false;
      const scanA = Math.max(startIdx, tStart - 16);
      const scanB = Math.min(mainEndIdx, tEnd + 16);
      for (let i = scanA; i <= scanB; i++) {
        if (this.segments[i] && this.segments[i].tunnel) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      // Smooth gentle grade inside tunnel bore with zero vertical tear at exit
      const startY = this.segments[tStart].p1.world.y;
      const origEndY = this.segments[tEnd].p2.world.y;
      const maxTunnelDelta = len * 14;
      const clampedDelta = clamp(origEndY - startY, -maxTunnelDelta, maxTunnelDelta);
      const shiftY = (startY + clampedDelta) - origEndY;

      const entryCurve = this.segments[Math.max(startIdx, tStart - 1)].curve;
      const exitCurve = this.segments[Math.min(mainEndIdx, tEnd + 1)].curve;
      const safeTargetCurve = clamp((entryCurve + exitCurve) * 0.25, -1.35, 1.35);

      for (let k = 0; k < len; k++) {
        const seg = this.segments[tStart + k];
        if (!seg) continue;
        const p0 = k / len;
        const p1 = (k + 1) / len;
        seg.p1.world.y = startY + clampedDelta * p0;
        seg.p2.world.y = startY + clampedDelta * p1;

        if (k < 10) {
          seg.curve = easeInOut(entryCurve, safeTargetCurve, k / 10);
        } else if (k >= len - 10) {
          seg.curve = easeInOut(safeTargetCurve, exitCurve, (k - (len - 10)) / 10);
        } else if (len >= 100) {
          // Gentle sweeping S-curve inside long 200-500m tunnels!
          const uT = (k - 10) / Math.max(1, len - 20);
          const env = smoothstep(Math.min(1, uT / 0.12)) * smoothstep(Math.min(1, (1 - uT) / 0.12));
          seg.curve = clamp(safeTargetCurve + Math.sin(uT * Math.PI * 2.0) * 1.25 * env, -1.65, 1.65);
        } else {
          seg.curve = safeTargetCurve;
        }

        seg.sprites.length = 0;
        seg.buildings3D.length = 0;
        seg.sidewalk = false;
        seg.cliffLeft = false;
        seg.cliffRight = false;
        seg.guardrailLeft = false;
        seg.guardrailRight = false;
        seg.cityFenceLeft = false;
        seg.cityFenceRight = false;

        seg.tunnel = {
          style: t.style || 'stone',
          name: t.name || 'ТОННЕЛЬ',
          indexInTunnel: k,
          totalLength: len,
          entrance: k === 0,
          exit: k === len - 1,
          windowRight: Boolean(t.windowRight),
        };
      }

      // Preserve exact C0 height continuity on following segments
      if (Math.abs(shiftY) > 0.001) {
        const segCount = this.segments.length;
        for (let i = tEnd + 1; i < segCount; i++) {
          const s = this.segments[i];
          s.p1.world.y += shiftY;
          s.p2.world.y += shiftY;
        }
      }

      // Frame mountain/stone tunnel approaches with rock walls (NEVER on Moscow Gates arch or neon!)
      if (t.style !== 'neon' && t.style !== 'moscow_gates') {
        for (let j = Math.max(startIdx + 12, tStart - 9); j < tStart; j++) {
          const aSeg = this.segments[j];
          if (!aSeg || aSeg.tunnel) continue;
          const ramp = 1.15 + ((j - (tStart - 9)) / 9) * 0.58;
          aSeg.cliffLeft = true;
          if (ramp > aSeg.cliffLeftHeight) aSeg.cliffLeftHeight = ramp;
          if (!t.windowRight) {
            aSeg.cliffRight = true;
            if (ramp > aSeg.cliffRightHeight) aSeg.cliffRightHeight = ramp;
          }
        }
        for (let j = tEnd + 1; j <= Math.min(mainEndIdx, tEnd + 8); j++) {
          const eSeg = this.segments[j];
          if (!eSeg || eSeg.tunnel) continue;
          const ramp = 1.62 - ((j - (tEnd + 1)) / 8) * 0.45;
          eSeg.cliffLeft = true;
          if (ramp > eSeg.cliffLeftHeight) eSeg.cliffLeftHeight = ramp;
          if (!t.windowRight) {
            eSeg.cliffRight = true;
            if (ramp > eSeg.cliffRightHeight) eSeg.cliffRightHeight = ramp;
          }
        }
      }
    }
  }

  _injectDriftHairpins(startIdx, mainEndIdx, biomeId) {
    const table = {
      irkutsk: [
        [0.18, 0.24, 4.4],
        [0.925, 0.968, 4.8],
      ],
      taiga: [
        [0.055, 0.108, -5.0],
        [0.192, 0.230, 5.1],
        [0.572, 0.598, -4.7],
        [0.790, 0.855, 5.4],
        [0.895, 0.950, -5.2],
      ],
      baikal_coast: [
        [0.08, 0.15, 5.0],
        [0.20, 0.29, -5.2],
        [0.562, 0.596, 4.6],
        [0.680, 0.724, -4.9],
      ],
      olkhon: [
        [0.11, 0.18, -4.9],
        [0.28, 0.36, 5.2],
        [0.71, 0.775, -5.0],
        [0.83, 0.90, 5.4],
      ],
      baikal_ice: [
        [0.07, 0.15, 4.0],
        [0.41, 0.455, -3.9],
        [0.86, 0.94, 4.2],
      ],
      serpentine: [
        [0.25, 0.33, 5.6],
        [0.54, 0.63, -5.6],
        [0.84, 0.92, 5.5],
      ],
      retrowave: [
        [0.12, 0.20, -5.2],
        [0.49, 0.59, 5.5],
        [0.88, 0.95, -5.0],
      ],
      vaporwave: [
        [0.16, 0.24, 4.8],
        [0.44, 0.53, -5.2],
        [0.74, 0.83, 5.1],
      ],
    };
    const specs = table[biomeId];
    if (!specs || specs.length === 0) return [];

    const biome = getBiome(biomeId);
    const mainSpan = Math.max(1, mainEndIdx - startIdx + 1);
    const tunnelBuffers = (biome.tunnels || []).map((t) => {
      const lenRatio = (t.length || 120) / mainSpan;
      return [t.atRatio - 0.015, t.atRatio + lenRatio + 0.015];
    });
    const inTunnelBuffer = (u) => tunnelBuffers.some(([t0, t1]) => u >= t0 && u <= t1);

    const injected = [];
    for (const [u0, u1, peakCurve] of specs) {
      const a = Math.max(startIdx + 12, startIdx + Math.floor(mainSpan * u0));
      const b = Math.min(mainEndIdx - 12, startIdx + Math.floor(mainSpan * u1));
      const len = b - a;
      if (len < 24) continue;
      let anyWritten = false;
      for (let k = a; k <= b; k++) {
        const s = this.segments[k];
        if (!s || s.tunnel || s.fork || s.isGesDam || s.datsanZone) continue;
        const u = (k - startIdx) / mainSpan;
        if (inTunnelBuffer(u)) continue;
        const t = (k - a) / len;
        const env = Math.pow(Math.sin(t * Math.PI), 0.78);
        const target = peakCurve * env;
        const blend = t < 0.12
          ? smoothstep(t / 0.12)
          : t > 0.88
            ? smoothstep((1 - t) / 0.12)
            : 1;
        s.curve = lerp(s.curve, target, blend);
        anyWritten = true;
      }
      if (anyWritten) {
        injected.push({ a, b, dir: peakCurve >= 0 ? 1 : -1, peakCurve });
      }
    }
    return injected;
  }

  _applyTerrainAndGuardrails(startIdx, mainEndIdx, biome, isFirst) {
    const id = biome.id;
    const minSafe = isFirst ? startIdx + 20 : startIdx + 6;
    const mainLen = Math.max(1, mainEndIdx - startIdx + 1);
    const cliffSide = biome.cliffSide || (id === 'serpentine' || id === 'baikal_coast' ? 'left' : id === 'taiga' ? 'left' : 'none');

    for (let i = minSafe; i <= mainEndIdx; i++) {
      const seg = this.segments[i];
      if (!seg || seg.tunnel || seg.fork) continue;
      const u = (i - startIdx) / mainLen;

      if (id === 'irkutsk') {
        const inEmbankment = u >= 0.28 && u < 0.52;
        const inFlamePark = u >= 0.334 && u < 0.362;
        const inRing = u >= 0.715 && u < 0.761;
        const inBabrPlaza = isFirst && i >= startIdx + 334 && i <= startIdx + 367;
        // Start orange fences +100m (~116 segments) past the Start Arch (startIdx + 22) on Stage 1
        const allowCityFence = !isFirst || i >= startIdx + 138;
        seg.sidewalk = u < 0.86 && !inRing;
        seg.waterRight = inEmbankment;
        seg.memorialPlazaLeft = inFlamePark;
        // Authentic Irkutsk orange pedestrian fences in continuous unbroken runs
        // (opens cleanly ONLY for tunnels/Moscow Gates, Babr Plaza, Eternal Flame Plaza, Baikalskoye Koltso, and GES Dam!)
        if (!allowCityFence || inRing) {
          seg.cityFenceLeft = false;
          seg.cityFenceRight = false;
        } else if (inEmbankment) {
          seg.cityFenceRight = true;
          if (!inFlamePark) seg.cityFenceLeft = true;
        } else if (u < 0.71) {
          seg.cityFenceLeft = true;
          if (!inBabrPlaza) seg.cityFenceRight = true;
        }
        continue;
      }

      if (id === 'serpentine') {
        seg.cliffLeft = true;
        const switchbackBoost = u >= 0.30 && u < 0.72 ? 0.22 : 0;
        const h = 1.24 + switchbackBoost + 0.42 * (0.5 + 0.5 * Math.sin(i * 0.08));
        if (h > seg.cliffLeftHeight) seg.cliffLeftHeight = h;
        if (seg.curve > 2.0 && u >= 0.25 && u < 0.78) {
          seg.cliffRight = true;
          const hr = 1.05 + 0.3 * Math.sin(i * 0.11);
          if (hr > seg.cliffRightHeight) seg.cliffRightHeight = hr;
        }
        seg.guardrailRight = true;
        if (seg.curve > 1.55) seg.guardrailLeft = true;
      } else if (id === 'taiga') {
        // Pure scenic forested pass — NO grey rocky mountains cutting through trees!
        if (seg.curve > 1.65) seg.guardrailLeft = true;
        if (seg.curve < -1.65) seg.guardrailRight = true;
        // Pre-mark village, Datsan Chinatown & 3 sunlit grazing cow pastures so forest_wall pushes back!
        const inVillage1 = u >= 0.235 && u <= 0.295;
        const inVillage2 = u >= 0.695 && u <= 0.755;
        const inDatsan = u >= 0.415 && u <= 0.565;
        const inPasture = (u >= 0.120 && u <= 0.185) || (u >= 0.340 && u <= 0.400) || (u >= 0.600 && u <= 0.660);
        if (inVillage1 || inVillage2) {
          seg.isClearing = true;
        } else if (inDatsan) {
          seg.isClearing = true;
          seg.datsanZone = true;
        } else if (inPasture) {
          seg.isClearing = true;
          seg.isPasture = true;
        }
      } else if (id === 'baikal_coast') {
        // Lakeshore highway -> coastal village/piers -> KBZD gallery cliffs (smooth continuous opening!)
        const inVillage = u >= 0.34 && u < 0.56;
        if (cliffSide === 'left') {
          if (!inVillage) {
            seg.cliffLeft = true;
            const kbzdBoost = u >= 0.56 ? 0.32 : 0;
            const h = 1.08 + kbzdBoost + 0.34 * (0.5 + 0.5 * Math.sin(i * 0.055));
            if (h > seg.cliffLeftHeight) seg.cliffLeftHeight = h;
          }
        }
        seg.guardrailRight = true;
        if (inVillage) {
          seg.guardrailLeft = false;
        } else if (seg.curve > 1.6) {
          seg.guardrailLeft = true;
        }
      } else if (id === 'olkhon') {
        const inKhuzhir = u >= 0.46 && u <= 0.64;
        if (!inKhuzhir) {
          if (seg.curve > 1.8) seg.guardrailLeft = true;
          if (seg.curve < -1.8) seg.guardrailRight = true;
        } else {
          seg.guardrailLeft = false;
          seg.guardrailRight = false;
        }
      }
    }
  }

  _finalizeFencesAndCliffs(startIdx, mainEndIdx) {
    // 1. Keep 4 segments clear of tunnels / Moscow Gates for orange city fences (snapped even!)
    for (let i = startIdx; i <= mainEndIdx; i++) {
      const seg = this.segments[i];
      if (!seg || !seg.tunnel) continue;
      const clearA = Math.max(startIdx, Math.floor((i - 4) / 2) * 2);
      const clearB = Math.min(mainEndIdx, Math.ceil((i + 4) / 2) * 2 + 1);
      for (let j = clearA; j <= clearB; j++) {
        const n = this.segments[j];
        if (!n) continue;
        n.cityFenceLeft = false;
        n.cityFenceRight = false;
      }
    }

    // 2. Compute smooth C0-continuous cliff boundary heights (seg[i].H2 === seg[i+1].H1)
    const smoothCliffSide = (flagKey, heightKey, h1Key, h2Key) => {
      const len = mainEndIdx - startIdx + 1;
      const raw = new Float32Array(len);
      for (let k = 0; k < len; k++) {
        const seg = this.segments[startIdx + k];
        if (seg && !seg.tunnel && seg[flagKey]) {
          raw[k] = seg[heightKey] || 1.25;
        }
      }
      // Compute boundary heights at vertices 0..len by averaging adjacent active segments
      const verts = new Float32Array(len + 1);
      for (let v = 0; v <= len; v++) {
        const prev = v > 0 ? raw[v - 1] : 0;
        const next = v < len ? raw[v] : 0;
        if (prev > 0 && next > 0) verts[v] = (prev + next) * 0.5;
        else verts[v] = 0;
      }
      // Smooth 14-segment ease-in / ease-out taper at both ends of every continuous cliff run
      let runStart = -1;
      for (let k = 0; k <= len; k++) {
        const active = k < len && raw[k] > 0;
        if (active && runStart < 0) {
          runStart = k;
        } else if (!active && runStart >= 0) {
          const runEnd = k - 1;
          const runLen = runEnd - runStart + 1;
          const rampLen = Math.min(14, Math.floor(runLen * 0.4));
          if (rampLen >= 2) {
            for (let v = runStart; v <= runEnd + 1; v++) {
              const dStart = v - runStart;
              const dEnd = (runEnd + 1) - v;
              const d = Math.min(dStart, dEnd);
              if (d < rampLen) {
                verts[v] *= smoothstep(d / rampLen);
              }
            }
          }
          runStart = -1;
        }
      }
      // Soft 5-pass smoothing inside continuous cliff runs so ridges flow organically
      for (let pass = 0; pass < 5; pass++) {
        const tmp = verts.slice();
        for (let v = 1; v < len; v++) {
          if (raw[v - 1] > 0 && raw[v] > 0) {
            tmp[v] = verts[v - 1] * 0.25 + verts[v] * 0.5 + verts[v + 1] * 0.25;
          }
        }
        verts.set(tmp);
      }
      for (let k = 0; k < len; k++) {
        const seg = this.segments[startIdx + k];
        if (!seg) continue;
        if (seg[flagKey] && !seg.tunnel) {
          seg[h1Key] = verts[k];
          seg[h2Key] = verts[k + 1];
        } else {
          seg[h1Key] = 0;
          seg[h2Key] = 0;
        }
      }
    };

    smoothCliffSide('cliffLeft', 'cliffLeftHeight', 'cliffLeftH1', 'cliffLeftH2');
    smoothCliffSide('cliffRight', 'cliffRightHeight', 'cliffRightH1', 'cliffRightH2');
  }

  _applyLaneLayout(startIdx, mainEndIdx, biome) {
    const mainLen = Math.max(1, mainEndIdx - startIdx + 1);
    const id = biome.id;
    let prevW = startIdx > 0 ? (this.segments[startIdx - 1].roadWidthScale2 || 1.0) : 1.0;

    for (let i = startIdx; i <= mainEndIdx; i++) {
      const seg = this.segments[i];
      if (!seg) continue;
      const u = (i - startIdx) / mainLen;
      let lanes = 3;
      let width = 1.0;
      let hasOncoming = false;

      if (id === 'irkutsk') {
        const gesStart = startIdx + Math.floor(mainLen * 0.77);
        const gesEnd = startIdx + Math.floor(mainLen * 0.90);
        if (u < 0.28) {
          lanes = 3; width = 1.0; hasOncoming = true;
        } else if (u < 0.77) {
          lanes = 4; width = 1.18; hasOncoming = true;
        } else if (u < 0.90) {
          // Real Irkutsk GES Dam: wide 4-lane concrete highway w/ solid earth/stone abutments at both head-towers!
          lanes = 4; width = 1.16; hasOncoming = true;
          seg.isGesDam = true;
          const isAbutment = i <= gesStart + 16 || i >= gesEnd - 16;
          seg.damAbutment = isAbutment;
          seg.waterLeft = !isAbutment;
          seg.waterRight = !isAbutment;
          seg.sidewalk = false;
          seg.cityFenceLeft = false;
          seg.cityFenceRight = false;
          seg.guardrailLeft = true;
          seg.guardrailRight = true;
        } else {
          lanes = 3; width = 1.0; hasOncoming = false;
        }
        // Small lead-in/lead-out earth embankment shoulder right behind head-towers
        if (i >= gesStart - 3 && i < gesStart) {
          seg.damAbutment = true;
        } else if (i > gesEnd && i <= gesEnd + 3) {
          seg.damAbutment = true;
        }
      } else if (id === 'taiga') {
        const band = Math.floor(u * 5) % 2;
        if (band === 0) {
          lanes = 2; width = 0.86; hasOncoming = true;
        } else {
          lanes = 3; width = 1.02; hasOncoming = true;
        }
        // Clean forest clearings for Buryat village islands & central Datsan!
        const inVillage1 = u >= 0.24 && u < 0.29;
        const inDatsan = u >= 0.48 && u < 0.52;
        const inVillage2 = u >= 0.70 && u < 0.75;
        if (inVillage1 || inDatsan || inVillage2) {
          seg.isClearing = true;
          seg.guardrailLeft = false;
          seg.guardrailRight = false;
        }
      } else if (id === 'olkhon') {
        const isCoast = (u >= 0.24 && u < 0.46) || (u >= 0.66 && u < 0.86);
        lanes = isCoast ? 2 : 3;
        width = isCoast ? 0.90 : 1.02;
        hasOncoming = true;
        if (isCoast) seg.waterRight = true;
      } else if (id === 'baikal_ice') {
        lanes = 4; width = 1.18; hasOncoming = true;
      } else if (id === 'retrowave') {
        lanes = 4; width = 1.18; hasOncoming = true;
      } else if (id === 'serpentine' || id === 'baikal_coast') {
        lanes = u < 0.5 ? 2 : 3;
        width = lanes === 2 ? 0.88 : 1.02;
        hasOncoming = !seg.tunnel;
      }

      if (seg.tunnel) hasOncoming = false;
      if (seg.roundabout) {
        lanes = 3;
        width = 0.94;
        hasOncoming = false;
      }
      const smoothW = prevW + (width - prevW) * 0.06;
      seg.lanes = lanes;
      seg.hasOncoming = hasOncoming;
      seg.roadWidthScale1 = prevW;
      seg.roadWidthScale2 = smoothW;
      seg.roadWidthScale = (prevW + smoothW) * 0.5;
      prevW = smoothW;
    }
  }

  _flattenRangeC0(startIdx, mainEndIdx, a, b, ramp = 18, flattenCurve = true) {
    const lo = clamp(a, startIdx + 2, mainEndIdx - 2);
    const hi = clamp(b, lo + 2, mainEndIdx - 2);
    const targetY = this.segments[lo].p1.world.y;
    const origAfterEndY = this.segments[hi].p2.world.y;
    const shiftAfter = targetY - origAfterEndY;
    const entryCurve = this.segments[Math.max(startIdx, lo - 1)].curve;
    const exitCurve = this.segments[Math.min(mainEndIdx, hi + 1)].curve;

    // 1. Shift everything AFTER [hi] rigidly by exact delta so ZERO tear can ever appear!
    if (Math.abs(shiftAfter) > 0.001) {
      for (let k = hi + 1; k <= mainEndIdx; k++) {
        const s = this.segments[k];
        if (!s) continue;
        s.p1.world.y += shiftAfter;
        s.p2.world.y += shiftAfter;
      }
    }
    // 2. Flatten [lo..hi] cleanly at targetY and ease curve smoothly into straight
    for (let k = lo; k <= hi; k++) {
      const s = this.segments[k];
      if (!s) continue;
      s.p1.world.y = targetY;
      s.p2.world.y = targetY;
      if (flattenCurve) {
        if (k < lo + ramp) {
          s.curve = easeInOut(entryCurve, 0, (k - lo + 1) / ramp);
        } else if (k > hi - ramp) {
          s.curve = easeInOut(0, exitCurve, (k - (hi - ramp)) / ramp);
        } else {
          s.curve = 0;
        }
      }
    }
  }

  _enforceElevationContinuity(startIdx, mainEndIdx) {
    // Pass 1: exact C0 vertex stitch (prev.p2.world.y === cur.p1.world.y) across the whole stage
    const lo = Math.max(1, startIdx);
    const hi = Math.min(this.segments.length - 1, mainEndIdx);
    for (let i = lo; i <= hi; i++) {
      const prev = this.segments[i - 1];
      const cur = this.segments[i];
      if (!prev || !cur) continue;
      const gap = prev.p2.world.y - cur.p1.world.y;
      if (Math.abs(gap) > 0.0001) {
        cur.p1.world.y += gap;
        cur.p2.world.y += gap;
      }
    }
    // Pass 2: smooth out any sudden vertical slope kinks (|d2| > 22) without breaking C0 continuity!
    const count = hi - lo + 2;
    const ys = new Float64Array(count);
    ys[0] = this.segments[lo].p1.world.y;
    for (let i = lo; i <= hi; i++) ys[i - lo + 1] = this.segments[i].p2.world.y;

    for (let pass = 0; pass < 4; pass++) {
      const next = ys.slice();
      for (let j = 1; j < count - 1; j++) {
        const dy0 = ys[j] - ys[j - 1];
        const dy1 = ys[j + 1] - ys[j];
        if (Math.abs(dy1 - dy0) > 18) {
          next[j] = ys[j - 1] * 0.25 + ys[j] * 0.5 + ys[j + 1] * 0.25;
        }
      }
      ys.set(next);
    }
    for (let i = lo; i <= hi; i++) {
      this.segments[i].p1.world.y = ys[i - lo];
      this.segments[i].p2.world.y = ys[i - lo + 1];
    }
  }

  _sanitizeTrackProps(startIdx, mainEndIdx, biome) {
    const WATER_SAFE_RIGHT = new Set(['nerpa_rock', 'lighthouse', 'baikal_rock', 'sign_ges', 'sign_irkutsk_end', 'ges_crane', 'ges_tower', 'ges_pylon']);
    const CURB_SAFE_RIGHT = new Set(['pier_post', 'streetlamp', 'chevron_left', 'sign_ges', 'sign_irkutsk_end', 'km_post']);
    const GES_SAFE = new Set(['streetlamp', 'sign_ges', 'pier_post', 'ges_crane', 'ges_tower', 'ges_pylon']);
    const HERO_KEYS = new Set([
      'eternal_flame', 'datsan', 'yurt', 'buryat_fence', 'babr',
      'banner_pozy', 'banner_chebureki', 'sign_ges', 'sign_irkutsk_end',
      'sign_bokhan', 'sign_khuzhir', 'sign_baikal_7km', 'sign_baikal_5km', 'sign_baikal_3km', 'sign_baikal_1km',
      'ice_sculpture_babr', 'ice_sculpture_nerpa', 'ice_sculpture_shaman',
    ]);
    const CLUTTER_KEYS = new Set([
      'pine', 'larch', 'birch', 'stilt_tree_1', 'stilt_tree_2',
      'cliff_rock', 'house_wood_1', 'house_wood_2', 'house_wood_3', 'km_post',
    ]);

    const biomeWaterRight = biome.waterSide === 'right';

    // Rule 1 & 3: No land props sticking out of water (left OR right!); only dam landmarks on GES dam
    for (let i = startIdx; i <= mainEndIdx; i++) {
      const seg = this.segments[i];
      if (!seg || !seg.sprites || seg.sprites.length === 0) continue;
      const isWaterR = biomeWaterRight || Boolean(seg.waterRight);
      const isWaterL = Boolean(seg.waterLeft);
      const isGes = Boolean(seg.isGesDam);
      if (!isWaterR && !isWaterL && !isGes) continue;

      seg.sprites = seg.sprites.filter((sp) => {
        if (!sp) return false;
        if (sp.key === 'start_arch' || sp.key === 'neon_arch') return true;
        if (isGes) return GES_SAFE.has(sp.key);
        if (isWaterR && sp.offset > 0) {
          if (sp.offset > 1.26) return WATER_SAFE_RIGHT.has(sp.key);
          return CURB_SAFE_RIGHT.has(sp.key);
        }
        if (isWaterL && sp.offset < 0) {
          if (sp.offset < -1.26) return WATER_SAFE_RIGHT.has(sp.key);
          return CURB_SAFE_RIGHT.has(sp.key);
        }
        return true;
      });
    }

    // Rule 2: Keep clean breathing room around EVERY hero landmark (no trees poking through yurts/Datsan/banners!)
    for (let i = startIdx; i <= mainEndIdx; i++) {
      const seg = this.segments[i];
      if (!seg || !seg.sprites || seg.sprites.length === 0) continue;
      for (let h = 0; h < seg.sprites.length; h++) {
        const hero = seg.sprites[h];
        if (!hero || !HERO_KEYS.has(hero.key)) continue;
        const a = Math.max(startIdx, i - 6);
        const b = Math.min(mainEndIdx, i + 6);
        for (let k = a; k <= b; k++) {
          const ns = this.segments[k];
          if (!ns || !ns.sprites || ns.sprites.length === 0) continue;
          ns.sprites = ns.sprites.filter((sp) => {
            if (!sp || !CLUTTER_KEYS.has(sp.key)) return true;
            if (Math.sign(sp.offset) !== Math.sign(hero.offset)) return true;
            return Math.abs(sp.offset - hero.offset) >= 1.35;
          });
        }
      }
    }

    // Rule 4: No trees growing out of rocky mountain cliff slopes
    const isTreeKey = (key) =>
      key === 'pine' || key === 'larch' || key === 'birch' ||
      key.startsWith('forest_wall_') || key.startsWith('stilt_tree_') ||
      key.startsWith('olkhon_pine_wall_');
    for (let i = startIdx; i <= mainEndIdx; i++) {
      const seg = this.segments[i];
      if (!seg || !seg.sprites || seg.sprites.length === 0) continue;
      if (!seg.cliffLeft && !seg.cliffRight) continue;
      seg.sprites = seg.sprites.filter((sp) => {
        if (!sp || !isTreeKey(sp.key || '')) return true;
        const off = sp.offset || 0;
        if (seg.cliffLeft && off < 0) return false;
        if (seg.cliffRight && off > 0) return false;
        return true;
      });
    }
  }

  _buildIrkutskBuildings(startIdx, mainEndIdx, isFirst) {
    const startBuild = Math.max(startIdx + 20, isFirst ? startIdx + 22 : startIdx + 20);
    const mainLen = Math.max(1, mainEndIdx - startIdx + 1);
    const totalSegs = this.segments.length;
    const occupiedLeft = new Uint8Array(totalSegs);
    const occupiedRight = new Uint8Array(totalSegs);

    const skipLeftAt = (u) =>
      (u >= 0.26 && u < 0.29) || (u >= 0.328 && u < 0.372) || (u >= 0.706 && u < 0.92);
    const skipRightAt = (u) =>
      (u >= 0.26 && u < 0.52) || (u >= 0.706 && u < 0.92);

    const pushSecondRowIrkutsk = (seg, idx, side, u, fgSpec) => {
      const isSovietAve = u >= 0.25 && u < 0.706;
      if (!isSovietAve && (idx % 3) === 1) return;
      const bgSpan = Math.min(11, Math.max(6, mainEndIdx - idx - 2));
      if (bgSpan < 6) return;
      const bgOffset = Number((fgSpec.offset + fgSpec.width + 0.65).toFixed(2));
      const bgPick = (idx + (side > 0 ? 1 : 0)) % 3;
      let bgType = 'khrushchevka_panel';
      let bgFloors = 5;
      let bgHeight = 3950 + ((idx * 137) % 500);
      if (isSovietAve) {
        if (bgPick === 1) {
          bgType = 'khrushchevka_brick';
          bgFloors = 5;
          bgHeight = 3900 + ((idx * 173) % 520);
        } else if (bgPick === 2) {
          bgType = 'stalinka_4f';
          bgFloors = 4;
          bgHeight = 3950 + ((idx * 191) % 500);
        }
      } else {
        if (bgPick === 0) {
          bgType = 'stalinka_4f';
          bgFloors = 4;
          bgHeight = 3650 + ((idx * 149) % 300);
        } else if (bgPick === 1) {
          bgType = (idx % 2 === 0) ? 'khrushchevka_panel' : 'khrushchevka_brick';
          bgFloors = 5;
          bgHeight = 3600 + ((idx * 167) % 350);
        } else {
          bgType = 'irkutsk_terem_2f';
          bgFloors = 2;
          bgHeight = 2650;
        }
      }
      seg.buildings3D.push({
        side,
        span: bgSpan,
        offset: bgOffset,
        width: 1.22,
        height: bgHeight,
        type: bgType,
        floors: bgFloors,
        variant: idx % 3,
        shopType: null,
        seed: idx * 23 + (side > 0 ? 11 : 5),
      });
    };

    // Left side builds all through town, open for width transition (0.26..0.29),
    // Eternal Flame Memorial Plaza (0.328..0.372), and Baikalskoye Koltso + GES Dam (0.706..0.92)
    let nextLeft = startBuild;
    while (nextLeft < mainEndIdx - 8) {
      const seg = this.segments[nextLeft];
      const u = (nextLeft - startIdx) / mainLen;
      const skipLeft = skipLeftAt(u);
      if (!seg || seg.tunnel || seg.fork || skipLeft) {
        nextLeft += skipLeft ? 6 : 2;
        continue;
      }
      const spec = pickIrkutskBuildingType(u);
      const span = Math.min(spec.span, Math.max(4, mainEndIdx - nextLeft - 2));
      if (span < 4) break;
      pushSecondRowIrkutsk(seg, nextLeft, -1, u, spec);
      seg.buildings3D.push({
        side: -1,
        span,
        offset: Number(spec.offset.toFixed(2)),
        width: Number(spec.width.toFixed(2)),
        height: spec.height,
        type: spec.type,
        floors: spec.floors,
        variant: spec.variant || 0,
        shopType: spec.shopType || null,
        seed: nextLeft * 17 + 3,
      });
      const fillEnd = Math.min(totalSegs, nextLeft + span + 1);
      for (let k = nextLeft; k < fillEnd; k++) occupiedLeft[k] = 1;
      // Slightly wider courtyard gaps for monumental 2-story & 4/5-story buildings
      const gap = u >= 0.80
        ? 7 + ((Math.random() * 8) | 0)
        : u >= 0.25 && u < 0.58
          ? 3 + ((Math.random() * 3) | 0)
          : 4 + ((Math.random() * 4) | 0);
      nextLeft += span + gap;
    }

    // Right side opens completely along Angara embankment (0.28..0.52) for riverfront + Moscow Gates view,
    // Baikalskoye Koltso + GES Dam (0.706..0.92), and Babr plaza (+300m -> startIdx + 334..368).
    let nextRight = startBuild + 3;
    while (nextRight < mainEndIdx - 8) {
      const seg = this.segments[nextRight];
      const u = (nextRight - startIdx) / mainLen;
      const skipRight = skipRightAt(u);
      if (!seg || seg.tunnel || seg.fork || skipRight) {
        nextRight += skipRight ? 8 : 2;
        continue;
      }
      if (isFirst && nextRight + 10 >= startIdx + 334 && nextRight <= startIdx + 368) {
        nextRight = startIdx + 369;
        continue;
      }
      // Keep clean open shoulder around the Irkutsk exit sign (mainEndIdx - 48)
      if (nextRight + 10 >= mainEndIdx - 58 && nextRight <= mainEndIdx - 34) {
        nextRight = mainEndIdx - 33;
        continue;
      }
      const spec = pickIrkutskBuildingType(u);
      const span = Math.min(spec.span, Math.max(4, mainEndIdx - nextRight - 2));
      if (span < 4) break;
      pushSecondRowIrkutsk(seg, nextRight, 1, u, spec);
      seg.buildings3D.push({
        side: 1,
        span,
        offset: Number(spec.offset.toFixed(2)),
        width: Number(spec.width.toFixed(2)),
        height: spec.height,
        type: spec.type,
        floors: spec.floors,
        variant: spec.variant || 0,
        shopType: spec.shopType || null,
        seed: nextRight * 17 + 7,
      });
      const fillEnd = Math.min(totalSegs, nextRight + span + 1);
      for (let k = nextRight; k < fillEnd; k++) occupiedRight[k] = 1;
      const gap = u >= 0.80
        ? 7 + ((Math.random() * 9) | 0)
        : u >= 0.25 && u < 0.58
          ? 3 + ((Math.random() * 3) | 0)
          : 4 + ((Math.random() * 4) | 0);
      nextRight += span + gap;
    }

    // Reserve clean Babr monument plaza on the right so random sprites never occlude it
    if (isFirst) {
      const plazaStart = startIdx + 336;
      const plazaEnd = Math.min(totalSegs - 1, startIdx + 364);
      for (let k = plazaStart; k <= plazaEnd; k++) occupiedRight[k] = 1;
    }

    return { occupiedLeft, occupiedRight };
  }

  _spawnStageSprites(startIdx, endIdx, biome, isFirst, buildingOcc = null) {
    const pool = biome.spritePool || [];
    if (pool.length === 0) return;

    const overheadSpecs = pool.filter(isOverheadSpec);
    const sidePool = pool.filter((s) => !isOverheadSpec(s));
    const treePool = sidePool.filter(isTreeSpec);
    const accentPool = sidePool.filter((s) => !isTreeSpec(s) && s.key !== 'chevron_left' && s.key !== 'chevron_right');

    const sideWeight = sumWeights(sidePool);
    const treeWeight = sumWeights(treePool);
    const accentWeight = sumWeights(accentPool);

    const isForestWall = Boolean(biome.forestWall) || biome.id === 'taiga' || biome.id === 'serpentine';
    const isIrkutsk = biome.id === 'irkutsk';
    const isBaikalCoast = biome.id === 'baikal_coast';
    const mainLen = Math.max(1, endIdx - startIdx + 1);

    const minSafe = isFirst ? startIdx + 22 : startIdx + 4;
    let lastArchIdx = startIdx - 12;

    for (let i = minSafe; i <= endIdx; i++) {
      const seg = this.segments[i];
      if (!seg || seg.tunnel) continue;
      const u = (i - startIdx) / mainLen;

      if (overheadSpecs.length > 0 && i - lastArchIdx >= 36) {
        const arch = overheadSpecs[0];
        seg.sprites.push({
          key: arch.key,
          offset: 0,
          scale: Math.max(1.55, arch.scale ?? 1.55),
        });
        lastArchIdx = i;
      }

      if (Math.abs(seg.curve) > 2.0 && i % 6 === 0) {
        if (seg.curve > 0) {
          seg.sprites.push({ key: 'chevron_right', offset: -1.24, scale: 0.96 });
        } else if (!(seg.waterRight && (seg.isGesDam || isIrkutsk))) {
          seg.sprites.push({ key: 'chevron_left', offset: 1.24, scale: 0.96 });
        }
      }

      // Irkutsk sub-zone props (GES dam has ONLY its own lamps & sign!)
      if (isIrkutsk) {
        if (seg.isGesDam) continue;
        const inEmbankment = u >= 0.28 && u < 0.52;
        const inFlamePark = u >= 0.320 && u < 0.382;
        const inOutskirts = u >= 0.82;
        if (i % (inOutskirts ? 14 : 8) === 0) {
          if (!inFlamePark) seg.sprites.push({ key: 'streetlamp', offset: -1.32, scale: 0.96 });
          if (!inEmbankment && !seg.waterRight) {
            seg.sprites.push({ key: 'streetlamp', offset: 1.32, scale: 0.96 });
          }
        }
        const leftFree = !buildingOcc || !buildingOcc.occupiedLeft[i];
        const rightFree = !buildingOcc || !buildingOcc.occupiedRight[i];

        if (i % (inOutskirts ? 3 : 4) === 2) {
          // NEVER spawn tiny legacy 2D wooden houses in Irkutsk — only 3D extruded buildings + trees!
          if (leftFree && !inFlamePark && Math.random() < (inOutskirts ? 0.82 : 0.72)) {
            const key = inOutskirts && Math.random() < 0.45 ? 'pine' : 'birch';
            const off = -(1.5 + Math.random() * 1.15);
            seg.sprites.push({ key, offset: off, scale: 0.96 + Math.random() * 0.25 });
          }
          if (rightFree && !inEmbankment && !seg.waterRight && Math.random() < (inOutskirts ? 0.82 : 0.72)) {
            const key = inOutskirts && Math.random() < 0.45 ? 'pine' : 'birch';
            const off = 1.5 + Math.random() * 1.15;
            seg.sprites.push({ key, offset: off, scale: 0.96 + Math.random() * 0.25 });
          } else if (inEmbankment && i % 12 === 2) {
            seg.sprites.push({ key: 'pier_post', offset: 1.24, scale: 0.90 });
          }
        }
        if (i % 38 === 6 && !inEmbankment && !seg.waterRight) {
          seg.sprites.push({ key: 'km_post', offset: 1.24, scale: 0.78 });
        }
        continue;
      }

      // Baikal Coast sub-zones: lakeshore highway -> coastal village/piers -> KBZD cliffs
      // Never spawn trees inside left-side cliff rock footprint (offset [-3.8, -1.2])!
      if (isBaikalCoast) {
        const inVillage = u >= 0.34 && u < 0.60;
        const inKbzd = u >= 0.60;
        const leftHasCliff = Boolean(seg.cliffLeft);
        if (inVillage) {
          if (i % 5 === 2) {
            seg.sprites.push({ key: 'pier_post', offset: 1.24, scale: 0.94 });
          }
          if (i % 34 === 12) {
            seg.sprites.push({ key: 'lighthouse', offset: 1.85 + Math.random() * 0.35, scale: 1.28 });
          }
          if (i % 6 === 3 && !leftHasCliff) {
            seg.sprites.push({ key: Math.random() < 0.5 ? 'birch' : 'serge_pole', offset: -(1.42 + Math.random() * 0.4), scale: 1.02 });
          }
        } else if (inKbzd) {
          if (i % 4 === 0 && !leftHasCliff) {
            seg.sprites.push({ key: 'cliff_rock', offset: -(1.65 + Math.random() * 0.8), scale: 1.18 + Math.random() * 0.2 });
          }
          if (i % 7 === 1) {
            seg.sprites.push({ key: 'baikal_rock', offset: 1.65 + Math.random() * 0.55, scale: 1.0 });
          }
        } else {
          if (i % 3 === 0 && !leftHasCliff) {
            seg.sprites.push({ key: Math.random() < 0.65 ? 'pine' : 'birch', offset: -(1.46 + Math.random() * 1.1), scale: 1.12 + Math.random() * 0.22 });
          }
          if (i % 9 === 4) {
            seg.sprites.push({ key: Math.random() < 0.7 ? 'pier_post' : 'baikal_rock', offset: Math.random() < 0.7 ? 1.24 : 1.72, scale: 0.95 });
          }
          if (i % 48 === 18) {
            seg.sprites.push({ key: 'lighthouse', offset: 1.9 + Math.random() * 0.35, scale: 1.26 });
          }
        }
        continue;
      }

      // Multi-row dense forest wall for Taiga & Serpentine (open clearings for Bokhan villages & Datsan!)
      if (isForestWall && treePool.length > 0) {
        const allowRightTrees = biome.waterSide !== 'right' && !seg.waterRight;
        const allowLeftSide = !seg.cliffLeft;
        const allowRightSide = allowRightTrees && !seg.cliffRight;
        const isClearing = Boolean(seg.isClearing);
        const isTaigaValley = biome.id === 'taiga' && u >= 0.35 && u < 0.65;
        const nearChance = isClearing ? 0 : (isTaigaValley ? 0.38 : 0.78);
        const midChance = isClearing ? 0 : (isTaigaValley ? 0.35 : 0.85);
        const farChance = isClearing ? 0.65 : (isTaigaValley ? 0.45 : 0.82);

        if (i % 2 === 0 && Math.random() < nearChance) {
          const specL = pickWeighted(treePool, treeWeight);
          if (specL && allowLeftSide) {
            seg.sprites.push({
              key: specL.key,
              offset: -(1.45 + Math.random() * 0.55),
              scale: (specL.scale ?? 1.1) * (0.92 + Math.random() * 0.28),
            });
          }
          if (allowRightSide && (biome.id === 'taiga' || Math.random() < 0.62)) {
            const specR = pickWeighted(treePool, treeWeight);
            if (specR) {
              seg.sprites.push({
                key: specR.key,
                offset: 1.45 + Math.random() * 0.55,
                scale: (specR.scale ?? 1.1) * (0.9 + Math.random() * 0.28),
              });
            }
          }
        }

        if (i % 2 === 1 && Math.random() < midChance) {
          const specL = pickWeighted(treePool, treeWeight);
          if (specL && allowLeftSide) {
            seg.sprites.push({
              key: specL.key,
              offset: -(2.2 + Math.random() * 1.1),
              scale: (specL.scale ?? 1.15) * (1.0 + Math.random() * 0.34),
            });
          }
          if (allowRightSide && (biome.id === 'taiga' || Math.random() < 0.52)) {
            const specR = pickWeighted(treePool, treeWeight);
            if (specR) {
              seg.sprites.push({
                key: specR.key,
                offset: 2.2 + Math.random() * 1.1,
                scale: (specR.scale ?? 1.15) * (0.98 + Math.random() * 0.32),
              });
            }
          }
        }

        if (biome.id === 'taiga' || biome.id === 'serpentine') {
          // Organic non-repeating Siberian forest clusters (zero alternating orange-green barcode!)
          const h1 = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
          const h2 = Math.abs(Math.sin((i + 7) * 78.233) * 43758.5453) % 1;
          const h3 = Math.abs(Math.sin((i + 19) * 39.425) * 43758.5453) % 1;
          // Weighted heavily toward lush deep-green coniferous variants (0..3)!
          const pickForest = (rVal) => {
            if (rVal < 0.62) return `forest_wall_${Math.floor((rVal / 0.62) * 4) % 4}`;
            if (rVal < 0.84) return `forest_wall_${4 + Math.floor(((rVal - 0.62) / 0.22) * 2) % 2}`;
            return `forest_wall_${6 + Math.floor(((rVal - 0.84) / 0.16) * 2) % 2}`;
          };

          if (!isClearing) {
            // Inner wall: jittered 3..5 seg cadence & offset/scale variation
            if ((i + Math.floor(h1 * 3)) % 4 === 0) {
              if (allowLeftSide) {
                seg.sprites.push({
                  key: pickForest(h1),
                  offset: -(2.45 + h2 * 1.25),
                  scale: 1.30 + h3 * 0.42,
                });
              }
              if (allowRightSide) {
                seg.sprites.push({
                  key: pickForest(h2),
                  offset: 2.45 + h3 * 1.25,
                  scale: 1.30 + h1 * 0.42,
                });
              }
            }
            // Outer hillside wall: independent 4..6 seg cadence
            if ((i + Math.floor(h3 * 4)) % 5 === 2) {
              if (allowLeftSide) {
                seg.sprites.push({
                  key: pickForest((h2 + 0.17) % 1),
                  offset: -(4.70 + h1 * 1.90),
                  scale: 1.48 + h2 * 0.44,
                });
              }
              if (allowRightSide) {
                seg.sprites.push({
                  key: pickForest((h3 + 0.31) % 1),
                  offset: 4.70 + h2 * 1.90,
                  scale: 1.48 + h3 * 0.44,
                });
              }
            }
          } else if (i % 5 === 0) {
            if (allowLeftSide) seg.sprites.push({ key: pickForest(h1), offset: -(5.4 + h2 * 1.0), scale: 1.54 + h3 * 0.2 });
            if (allowRightSide) seg.sprites.push({ key: pickForest(h2), offset: 5.4 + h3 * 1.0, scale: 1.54 + h1 * 0.2 });
          }
        } else if (i % 3 === 0 && Math.random() < farChance) {
          const specL = pickWeighted(treePool, treeWeight);
          if (specL && allowLeftSide) {
            seg.sprites.push({
              key: specL.key,
              offset: -(3.5 + Math.random() * 1.5),
              scale: (specL.scale ?? 1.2) * (1.12 + Math.random() * 0.4),
            });
          }
          if (allowRightSide && (biome.id === 'taiga' || Math.random() < 0.4)) {
            const specR = pickWeighted(treePool, treeWeight);
            if (specR) {
              seg.sprites.push({
                key: specR.key,
                offset: 3.5 + Math.random() * 1.5,
                scale: (specR.scale ?? 1.2) * (1.08 + Math.random() * 0.36),
              });
            }
          }
        }

        if (accentPool.length > 0 && !isClearing && i % 6 === 1) {
          const spec = pickWeighted(accentPool, accentWeight);
          if (spec) {
            const minOff = Math.max(1.24, spec.minOffset ?? 1.65);
            const maxOff = Math.max(minOff + 0.2, spec.maxOffset ?? 2.45);
            const mag = minOff + Math.random() * (maxOff - minOff);
            const sideSign = spec.side === 'left' ? -1 : spec.side === 'right' ? 1 : (Math.random() < 0.5 ? -1 : 1);
            seg.sprites.push({
              key: spec.key,
              offset: sideSign * mag,
              scale: (spec.scale ?? 1.0) * (0.9 + Math.random() * 0.22),
            });
          }
        }
        continue;
      }

      if (sidePool.length === 0) continue;

      // Dense Olkhon sandy stilt-pine forest curtain (like Bokhan, outside Khuzhir & coastal nerpa stretches!)
      if (biome.id === 'olkhon') {
        const inKhuzhir = u >= 0.46 && u <= 0.64;
        const inCoastalR = (u >= 0.25 && u <= 0.45) || (u >= 0.67 && u <= 0.85);
        if (!inKhuzhir) {
          const h1 = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
          const h2 = Math.abs(Math.sin((i + 7) * 78.233) * 43758.5453) % 1;
          const h3 = Math.abs(Math.sin((i + 19) * 39.425) * 43758.5453) % 1;
          if ((i + Math.floor(h1 * 3)) % 4 === 0) {
            seg.sprites.push({
              key: `olkhon_pine_wall_${(i + 1) % 4}`,
              offset: -(2.85 + h2 * 1.15),
              scale: 1.38 + h3 * 0.36,
            });
            if (!inCoastalR) {
              seg.sprites.push({
                key: `olkhon_pine_wall_${(i + 3) % 4}`,
                offset: 2.85 + h3 * 1.15,
                scale: 1.38 + h1 * 0.36,
              });
            }
          }
          if (i % 2 === 0 && h1 < 0.82) {
            seg.sprites.push({
              key: h2 < 0.5 ? 'stilt_tree_1' : 'stilt_tree_2',
              offset: -(1.52 + h3 * 1.05),
              scale: 1.08 + h1 * 0.32,
            });
            if (!inCoastalR && h3 < 0.78) {
              seg.sprites.push({
                key: h1 < 0.5 ? 'stilt_tree_2' : 'stilt_tree_1',
                offset: 1.52 + h2 * 1.05,
                scale: 1.08 + h2 * 0.32,
              });
            }
          }
          if (i % 3 === 1 && h2 < 0.74) {
            seg.sprites.push({
              key: h3 < 0.5 ? 'stilt_tree_1' : 'stilt_tree_2',
              offset: -(2.65 + h1 * 1.05),
              scale: 1.24 + h3 * 0.28,
            });
            if (!inCoastalR) {
              seg.sprites.push({
                key: h2 < 0.5 ? 'stilt_tree_2' : 'stilt_tree_1',
                offset: 2.65 + h3 * 1.05,
                scale: 1.24 + h1 * 0.28,
              });
            }
          }
        }
      }

      const stepDensity = biome.id === 'olkhon' ? 3 : 4;
      if (i % stepDensity === 0 || (Math.random() < 0.38 && biome.id !== 'baikal_ice')) {
        const spec = pickWeighted(sidePool, sideWeight);
        if (!spec) continue;

        const scaleBase = spec.scale ?? 1.0;
        const scale = scaleBase * (0.9 + Math.random() * 0.25);
        const minOff = Math.max(1.24, spec.minOffset ?? 1.38);
        const maxOff = Math.max(minOff + 0.15, spec.maxOffset ?? 3.2);
        const mag = minOff + Math.random() * (maxOff - minOff);

        const waterRightNow = Boolean(seg.waterRight) || biome.waterSide === 'right';
        if (spec.side === 'left' || waterRightNow) {
          seg.sprites.push({ key: spec.key, offset: -mag, scale });
        } else if (spec.side === 'right') {
          seg.sprites.push({ key: spec.key, offset: mag, scale });
        } else {
          const sign = Math.random() < 0.5 ? -1 : 1;
          seg.sprites.push({ key: spec.key, offset: sign * mag, scale });
          if (Math.random() < 0.36) {
            const mag2 = minOff + Math.random() * (maxOff - minOff);
            seg.sprites.push({ key: spec.key, offset: -sign * mag2, scale });
          }
        }
      }
    }
  }

  _buildRoadSection(
    secLen,
    startCurve,
    targetCurve,
    endCurve,
    targetHill,
    baseY,
    biome,
    prevBiome,
    solidLight,
    solidDark,
    stageOffsetRef,
    totalMain
  ) {
    const enter = Math.max(6, Math.floor(secLen * 0.30));
    const exit = Math.max(6, Math.floor(secLen * 0.30));
    const hold = Math.max(2, secLen - enter - exit);
    const total = enter + hold + exit;

    for (let n = 0; n < total; n++) {
      let curve;
      if (n < enter) {
        curve = easeInOut(startCurve, targetCurve, (n + 1) / enter);
      } else if (n < enter + hold) {
        curve = targetCurve;
      } else {
        curve = easeInOut(targetCurve, endCurve, (n - enter - hold + 1) / exit);
      }
      const y = easeInOut(baseY, baseY + targetHill, (n + 1) / total);
      const fadeT = stageOffsetRef.count < CROSSFADE_LENGTH
        ? (stageOffsetRef.count + 1) / CROSSFADE_LENGTH
        : 1;
      this._pushSegment(curve, y, biome, prevBiome, fadeT, solidLight, solidDark, null, false);
      stageOffsetRef.count++;
      if (stageOffsetRef.count >= totalMain) break;
    }
  }

  appendStage(biomeId, stageNum = 1, mode = this.mode, isFirst = false) {
    this.mode = mode;
    const biome = getBiome(biomeId);
    const prevBiome = this.lastBiomeId ? getBiome(this.lastBiomeId) : biome;
    const solidLight = makeSolidColorObj(biome, false);
    const solidDark = makeSolidColorObj(biome, true);
    const profile = biome.roadProfile || { hillFreq: 1, hillAmp: 24, curveFreq: 1, curveAmp: 3 };
    const isSerpentine = biomeId === 'serpentine';
    const isTaiga = biomeId === 'taiga';
    const isIrkutsk = biomeId === 'irkutsk';
    const isBaikalCoast = biomeId === 'baikal_coast';

    const startIdx = this.segments.length;
    const stageOffsetRef = { count: 0 };

    // Opening flat straight (longer on Stage 1 so Babr & Start Arch shine)
    const introLen = isFirst ? 36 : 24;
    const introY = this._lastY();
    const introCurveStart = this._lastCurve();
    for (let i = 0; i < introLen && stageOffsetRef.count < STAGE_LENGTH; i++) {
      const p = (i + 1) / Math.max(1, introLen);
      const curve = isFirst ? 0 : easeInOut(introCurveStart, 0, p);
      const fadeT = prevBiome ? Math.min(1, (stageOffsetRef.count + 1) / CROSSFADE_LENGTH) : 1;
      this._pushSegment(curve, introY, biome, prevBiome, fadeT, solidLight, solidDark, null, false);
      stageOffsetRef.count++;
    }

    // Main undulating road sections with sub-zone pacing & C1-smooth curves/slopes
    let curveDir = Math.random() < 0.5 ? 1 : -1;
    let sectionIdx = 0;
    const mainLimit = STAGE_LENGTH - 32;

    while (stageOffsetRef.count < mainLimit) {
      const u = stageOffsetRef.count / STAGE_LENGTH;
      const remaining = mainLimit - stageOffsetRef.count;
      const minLen = isSerpentine && u >= 0.30 && u < 0.72 ? 42 : isSerpentine ? 52 : isTaiga ? 54 : 50;
      const maxRand = isSerpentine && u >= 0.30 && u < 0.72 ? 32 : 52;
      const secLen = Math.min(remaining, minLen + ((Math.random() * maxRand) | 0));
      const baseY = this._lastY();
      const startCurve = this._lastCurve();

      const roll = sectionIdx % (isSerpentine ? 4 : 5);
      let targetCurve = 0;
      let targetHill = 0;
      const hillScale = (profile.hillAmp || 24) * SEGMENT_LENGTH * 0.145;
      const curveScale = Math.max(1.2, (profile.curveAmp || 3.2) * (isTaiga || biomeId === 'retrowave' ? 1.18 : 1.0));

      if (isSerpentine) {
        if (u < 0.30) {
          // Sweeping climbs
          if (roll === 0 || roll === 2) {
            targetCurve = curveDir * curveScale * (0.58 + Math.random() * 0.22);
            targetHill = hillScale * (0.65 + Math.random() * 0.45);
          } else {
            curveDir = -curveDir;
            targetCurve = curveDir * curveScale * (0.68 + Math.random() * 0.2);
            targetHill = hillScale * (0.35 + Math.random() * 0.35);
          }
        } else if (u < 0.72) {
          // Tight mountain switchbacks & hairpins
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.88 + Math.random() * 0.2);
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * (0.78 + Math.random() * 0.42);
        } else {
          // Ridge descent
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.62 + Math.random() * 0.28);
          targetHill = -hillScale * (0.68 + Math.random() * 0.45);
        }
      } else if (isTaiga || biomeId === 'retrowave' || biomeId === 'vaporwave') {
        // OutRunners-inspired roller-coaster hill waves (extentofthejam.com/pseudo/):
        // bold climbs -> blind crests -> deep valley plunges w/ S-curves -> huge opposing climbs!
        const rollerIdx = sectionIdx % 6;
        const ampScale = isTaiga ? 1.0 : biomeId === 'retrowave' ? 0.94 : 0.84;
        if (rollerIdx === 0) {
          // Dramatic sweeping climb toward a blind crest
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.48 + Math.random() * 0.25);
          targetHill = hillScale * (0.78 + Math.random() * 0.28) * ampScale;
        } else if (rollerIdx === 1) {
          // Deep thrilling OutRunners valley plunge revealing road ahead across valley floor!
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.62 + Math.random() * 0.26);
          targetHill = -hillScale * (0.95 + Math.random() * 0.25) * ampScale;
        } else if (rollerIdx === 2) {
          // Massive opposing uphill wall visible directly across the valley!
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.38 + Math.random() * 0.22);
          targetHill = hillScale * (0.92 + Math.random() * 0.28) * ampScale;
        } else if (rollerIdx === 3) {
          // Rapid double-dip crest drop
          targetCurve = curveDir * curveScale * 0.22;
          targetHill = -hillScale * (0.72 + Math.random() * 0.22) * ampScale;
        } else if (rollerIdx === 4) {
          // Quick counter-roller rise
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.58 + Math.random() * 0.22);
          targetHill = hillScale * (0.58 + Math.random() * 0.24) * ampScale;
        } else {
          // Sweeping downhill S-bend back into valley
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.70 + Math.random() * 0.22);
          targetHill = -hillScale * (0.85 + Math.random() * 0.25) * ampScale;
        }
      } else if (isIrkutsk) {
        if (u < 0.25) {
          // Old town: gentle streets
          targetCurve = (roll === 4 ? 0 : (curveDir = -curveDir) * curveScale * (0.35 + Math.random() * 0.25));
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * 0.32;
        } else if (u < 0.58) {
          // Khrushchevka avenues
          targetCurve = (roll === 2 ? 0 : (curveDir = -curveDir) * curveScale * (0.55 + Math.random() * 0.3));
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * (0.45 + Math.random() * 0.35);
        } else if (u < 0.80) {
          // Angara embankment sweeping curves
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.62 + Math.random() * 0.25);
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * 0.36;
        } else {
          // Outskirts
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.72 + Math.random() * 0.3);
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * (0.6 + Math.random() * 0.45);
        }
      } else if (isBaikalCoast) {
        if (u < 0.34) {
          // Lakeshore highway
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.58 + Math.random() * 0.28);
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * 0.45;
        } else if (u < 0.60) {
          // Coastal village & piers (gentler)
          targetCurve = roll === 4 ? 0 : (curveDir = -curveDir) * curveScale * (0.38 + Math.random() * 0.24);
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * 0.30;
        } else {
          // KBZD gallery stretch
          curveDir = -curveDir;
          targetCurve = curveDir * curveScale * (0.68 + Math.random() * 0.28);
          targetHill = (roll % 2 === 0 ? 1 : -1) * hillScale * 0.52;
        }
      } else if (roll === 0) {
        targetCurve = curveDir * curveScale * (0.65 + Math.random() * 0.35);
        targetHill = hillScale * (0.55 + Math.random() * 0.55);
      } else if (roll === 1) {
        curveDir = -curveDir;
        targetCurve = curveDir * curveScale * (0.8 + Math.random() * 0.3);
        targetHill = -hillScale * (0.65 + Math.random() * 0.5);
      } else if (roll === 2) {
        targetCurve = curveDir * curveScale * 0.25 * (Math.random() - 0.5);
        targetHill = hillScale * (0.8 + Math.random() * 0.5);
      } else if (roll === 3) {
        curveDir = -curveDir;
        targetCurve = curveDir * curveScale * (0.7 + Math.random() * 0.45);
        targetHill = -hillScale * (0.7 + Math.random() * 0.6);
      } else {
        targetCurve = 0;
        targetHill = (Math.random() < 0.5 ? 1 : -1) * hillScale * 0.35;
      }

      // Expanded elevation envelope for dramatic OutRunners valley plunges & opposing climbs
      if (baseY + targetHill > 18000) targetHill = -Math.abs(targetHill) * 0.88;
      if (baseY + targetHill < -14000) targetHill = Math.abs(targetHill) * 0.88;

      const endCurve = remaining <= secLen + 10 ? 0 : (isSerpentine || isTaiga ? targetCurve * 0.18 : 0);

      this._buildRoadSection(
        secLen,
        startCurve,
        targetCurve,
        endCurve,
        targetHill,
        baseY,
        biome,
        prevBiome,
        solidLight,
        solidDark,
        stageOffsetRef,
        mainLimit
      );
      sectionIdx++;
    }

    // Smooth lead-out straight (preserve elevation — NEVER plunge thousands of units in 32 segments!)
    const settleLen = STAGE_LENGTH - stageOffsetRef.count;
    const settleStartY = this._lastY();
    const settleCurveStart = this._lastCurve();
    for (let i = 0; i < settleLen; i++) {
      const p = (i + 1) / Math.max(1, settleLen);
      const curve = easeInOut(settleCurveStart, 0, p);
      const fadeT = Math.min(1, (stageOffsetRef.count + 1) / CROSSFADE_LENGTH);
      this._pushSegment(curve, settleStartY, biome, prevBiome, fadeT, solidLight, solidDark, null, false);
      stageOffsetRef.count++;
    }

    const mainEndIdx = this.segments.length - 1;
    const preMainSpan = Math.max(1, mainEndIdx - startIdx + 1);

    // Deterministic C0/C1-continuous elevation/curve sculpting for Irkutsk & Bokhan!
    if (isIrkutsk) {
      // 1) Dead-straight level Eternal Flame plaza (u ∈ [0.334..0.362])
      const pA = startIdx + Math.floor(preMainSpan * 0.334);
      const pB = startIdx + Math.floor(preMainSpan * 0.362);
      this._flattenRangeC0(startIdx, mainEndIdx, pA, pB, 18, true);

      // 2) Ulitsa Baikalskaya dramatic roller-coaster hills (u ∈ [0.52..0.71]) -> flush round Baikalskoye Koltso -> flush GES Dam!
      const bkA = startIdx + Math.floor(preMainSpan * 0.52);
      const bkB = startIdx + Math.floor(preMainSpan * 0.71);
      const rA = startIdx + Math.floor(preMainSpan * 0.718);
      const rB = startIdx + Math.floor(preMainSpan * 0.758);
      const gesOutIdx = startIdx + Math.floor(preMainSpan * 0.90);
      const baseBkY = this.segments[bkA] ? this.segments[bkA].p1.world.y : 0;
      // SAVE original elevation at GES exit BEFORE flattening/sculpting so outskirts shift cleanly!
      const origGesOutY = this.segments[gesOutIdx] ? this.segments[gesOutIdx].p2.world.y : baseBkY;
      const bkLen = Math.max(40, bkB - bkA);
      const rLen = Math.max(40, rB - rA);

      // Shift outskirts after GES Dam rigidly FIRST so zero 5000-unit floating cliff can ever appear!
      const yShiftOut = baseBkY - origGesOutY;
      if (Math.abs(yShiftOut) > 0.001) {
        for (let k = gesOutIdx + 1; k <= mainEndIdx; k++) {
          const s = this.segments[k];
          if (!s) continue;
          s.p1.world.y += yShiftOut;
          s.p2.world.y += yShiftOut;
        }
      }

      const hillHeight = (t) => {
        if (t <= 0 || t >= 1) return 0;
        const envIn = smoothstep(Math.min(1, t / 0.065));
        const envOut = smoothstep(Math.min(1, (1 - t) / 0.065));
        const env = envIn * envOut;
        // 5 massive climbs & deep valley plunges (stronger than Bokhan!)
        const primary = Math.sin(t * Math.PI * 10.0) * 5200;
        const secondary = Math.sin(t * Math.PI * 17.0) * 1650;
        return env * (primary + secondary);
      };
      for (let k = bkA; k <= gesOutIdx; k++) {
        const s = this.segments[k];
        if (!s) continue;
        if (k <= bkB) {
          const t0 = (k - bkA) / bkLen;
          const t1 = (k + 1 - bkA) / bkLen;
          s.p1.world.y = baseBkY + hillHeight(t0);
          s.p2.world.y = baseBkY + hillHeight(t1);
          s.curve = Math.sin(t0 * Math.PI * 5.0) * 1.35 * Math.sin(t0 * Math.PI);
        } else if (k < rA) {
          // Flush connector between Baikalskaya end (bkB) and roundabout start (rA)
          s.p1.world.y = baseBkY;
          s.p2.world.y = baseBkY;
          s.curve = 0;
        } else if (k <= rB) {
          const t = (k - rA) / rLen;
          s.p1.world.y = baseBkY;
          s.p2.world.y = baseBkY;
          // Single-ribbon sharp sweeping turn onto GES Dam (no split left carriageway!)
          s.roundabout = null;
          s.hasOncoming = true;
          s.lanes = 3;
          if (t < 0.16) s.curve = 1.6 * Math.sin((t / 0.16) * Math.PI);
          else if (t <= 0.84) s.curve = -4.6 * Math.sin(((t - 0.16) / 0.68) * Math.PI);
          else s.curve = 0;
        } else {
          // Level Irkutsk GES Dam
          s.p1.world.y = baseBkY;
          s.p2.world.y = baseBkY;
        }
      }
    } else if (isTaiga) {
      // Flatten Bokhan village clearings C0-continuously; sculpt Datsan Chinatown with rolling hills & sweeping S-curves!
      const v1A = startIdx + Math.floor(preMainSpan * 0.235);
      const v1B = startIdx + Math.floor(preMainSpan * 0.295);
      const dA = startIdx + Math.floor(preMainSpan * 0.415);
      const dB = startIdx + Math.floor(preMainSpan * 0.565);
      const v2A = startIdx + Math.floor(preMainSpan * 0.695);
      const v2B = startIdx + Math.floor(preMainSpan * 0.755);
      this._flattenRangeC0(startIdx, mainEndIdx, v1A, v1B, 18, true);
      this._flattenRangeC0(startIdx, mainEndIdx, v2A, v2B, 18, true);

      const baseDatY = this.segments[dA] ? this.segments[dA].p1.world.y : 0;
      const origDatEndY = this.segments[dB] ? this.segments[dB].p2.world.y : baseDatY;
      const dShift = baseDatY - origDatEndY;
      if (Math.abs(dShift) > 0.001) {
        for (let k = dB + 1; k <= mainEndIdx; k++) {
          const s = this.segments[k];
          if (!s) continue;
          s.p1.world.y += dShift;
          s.p2.world.y += dShift;
        }
      }
      const dLen = Math.max(80, dB - dA);
      const datEnv = (t) => (t <= 0 || t >= 1) ? 0 : smoothstep(Math.min(1, t / 0.08)) * smoothstep(Math.min(1, (1 - t) / 0.08));
      const datHill = (t) => datEnv(t) * (Math.sin(t * Math.PI * 5.0) * 2350 + Math.sin(t * Math.PI * 9.0) * 680);
      for (let k = dA; k <= dB; k++) {
        const s = this.segments[k];
        if (!s) continue;
        const t0 = (k - dA) / dLen;
        const t1 = (k + 1 - dA) / dLen;
        s.p1.world.y = baseDatY + datHill(t0);
        s.p2.world.y = baseDatY + datHill(t1);
        s.curve = datEnv(t0) * Math.sin(t0 * Math.PI * 4.0) * 2.35;
      }
    } else if (biomeId === 'olkhon') {
      // Mildly level central Khuzhir steppe village (u ∈ [0.46..0.64]) so yurts & izbas sit cleanly grounded
      const khA = startIdx + Math.floor(preMainSpan * 0.46);
      const khB = startIdx + Math.floor(preMainSpan * 0.64);
      this._flattenRangeC0(startIdx, mainEndIdx, khA, khB, 20, false);
      for (let k = khA; k <= khB; k++) {
        const s = this.segments[k];
        if (s && Math.abs(s.curve) > 1.2) s.curve = Math.sign(s.curve) * 1.2;
      }
    }

    const driftHairpins = this._injectDriftHairpins(startIdx, mainEndIdx, biomeId);

    this._applyTerrainAndGuardrails(startIdx, mainEndIdx, biome, isFirst);
    this._applyTunnels(startIdx, mainEndIdx, biome);
    this._enforceElevationContinuity(startIdx, mainEndIdx);
    this._applyLaneLayout(startIdx, mainEndIdx, biome);
    this._finalizeFencesAndCliffs(startIdx, mainEndIdx);

    const buildingOcc = isIrkutsk
      ? this._buildIrkutskBuildings(startIdx, mainEndIdx, isFirst)
      : null;

    if (isFirst && isIrkutsk) {
      this._addSprite(startIdx + 22, 'start_arch', 0, 1.24);
      // Hero bronze Babr monument placed +300m down the avenue on an open plaza (1 seg ≈ 0.8655m)
      const babrSeg = startIdx + 350;
      this._addSprite(babrSeg, 'babr', 1.48, 1.55);
      this._addSprite(babrSeg - 6, 'birch', 1.78, 1.05);
      this._addSprite(babrSeg + 8, 'birch', 1.78, 1.05);
      this._addSprite(babrSeg - 3, 'streetlamp', 1.32, 0.96);
      this._addSprite(babrSeg + 3, 'streetlamp', 1.32, 0.96);
    }

    this._spawnStageSprites(startIdx, mainEndIdx, biome, isFirst, buildingOcc);

    // High-visibility approach & apex chevrons along every curated drift hairpin
    for (const hp of driftHairpins) {
      const chevKey = hp.dir > 0 ? 'chevron_right' : 'chevron_left';
      const chevOff = hp.dir > 0 ? -1.24 : 1.24;
      const placeChev = (idx, scale = 1.0) => {
        if (idx < startIdx + 6 || idx > mainEndIdx - 6) return;
        const s = this.segments[idx];
        if (!s || s.tunnel || s.fork || s.isGesDam) return;
        if (s.sprites.some((sp) => sp.key === chevKey)) return;
        s.sprites.push({ key: chevKey, offset: chevOff, scale });
      };
      placeChev(hp.a - 16, 1.08);
      placeChev(hp.a - 10, 1.04);
      for (let ck = hp.a + 4; ck <= hp.b - 4; ck += 5) {
        placeChev(ck, 1.02);
      }
    }

    // Clear right-side trees/props in a small sightline window and place authentic Russian road signs
    const clearRightSightline = (centerIdx, before = 5, after = 3) => {
      const a = Math.max(startIdx, centerIdx - before);
      const b = Math.min(mainEndIdx, centerIdx + after);
      for (let k = a; k <= b; k++) {
        const s = this.segments[k];
        if (!s || !s.sprites.length) continue;
        s.sprites = s.sprites.filter((sp) => {
          const off = sp.offset || 0;
          if (off <= 0 || off > 2.2) return true;
          if (sp.key === 'start_arch' || sp.key === 'neon_arch' || sp.key === 'babr') return true;
          return false;
        });
      }
    };

    const mainSpan = Math.max(1, mainEndIdx - startIdx + 1);
    if (isIrkutsk) {
      // 1) Monumental 6-Story Grey Government Building ("Grey House") spanning the FULL Eternal Flame Plaza
      //    + flat 3D ground-projected bronze-and-silver star with animated vertical fire!
      const plazaStart = startIdx + Math.floor(mainSpan * 0.334);
      const plazaEnd = startIdx + Math.floor(mainSpan * 0.362);
      const plazaMid = Math.floor((plazaStart + plazaEnd) * 0.5);
      // Clear ALL left streetlamps/trees across the entire plaza opening + margins
      for (let k = Math.max(startIdx, plazaStart - 16); k <= Math.min(mainEndIdx, plazaEnd + 16); k++) {
        const s = this.segments[k];
        if (!s || !s.sprites.length) continue;
        s.sprites = s.sprites.filter((sp) => (sp.offset || 0) >= 0 || sp.key === 'start_arch');
      }
      // Framing distant streetlamps strictly outside the memorial plaza
      this._addSprite(Math.max(startIdx + 12, plazaStart - 18), 'streetlamp', -1.32, 0.96);
      this._addSprite(Math.min(mainEndIdx - 12, plazaEnd + 18), 'streetlamp', -1.32, 0.96);

      // 6 flush-joined 6-story wings (span 22 each) spanning 132 segments across the whole plaza!
      [0, 22, 44, 66, 88, 110].forEach((offsetSegs, wIdx) => {
        const wingStart = plazaStart + 22 + offsetSegs;
        const wingSeg = this.segments[clamp(wingStart, startIdx + 10, mainEndIdx - 26)];
        if (wingSeg) {
          wingSeg.buildings3D.push({
            side: -1,
            span: 22,
            offset: 2.48,
            width: 1.75,
            height: 5050,
            type: 'gov_memorial_6f',
            floors: 6,
            variant: 3,
            hideEndWall: wIdx > 0,
            shopType: null,
            seed: plazaMid * 13 + wingStart,
          });
        }
      });
      // Ceremonial dark Siberian spruces framing BOTH outer flanks of the 6-story Grey House
      for (const sIdxRaw of [plazaStart + 14, plazaStart + 19, plazaStart + 158, plazaStart + 163]) {
        const sIdx = clamp(sIdxRaw, startIdx + 10, mainEndIdx - 10);
        this._addSprite(sIdx, 'pine', -2.18, 1.32);
      }
      // Ground-projected flat 5-pointed star zone (flame is drawn directly centered on burner inside _drawEternalFlameOnGround!)
      const flameNear = clamp(plazaMid - 6, plazaStart + 10, plazaEnd - 20);
      const flameFar = flameNear + 12;
      for (let k = flameNear; k <= flameFar; k++) {
        const s = this.segments[k];
        if (s) s.eternalFlameGround = { nearIdx: flameNear, farIdx: flameFar, offset: -1.66, halfW: 0.44 };
      }

      // 2) Ulitsa Baikalskaya entrance sign (u ≈ 0.522)
      const bkSignIdx = startIdx + Math.floor(mainSpan * 0.522);
      clearRightSightline(bkSignIdx, 8, 4);
      this._addSprite(bkSignIdx, 'sign_baikalskaya', 1.28, 1.12);

      // 3) Sharp sweeping turn onto GES Dam (u ∈ [0.718..0.758]) with Labor Valor Stela inside the apex!
      const ringStart = startIdx + Math.floor(mainSpan * 0.718);
      const ringEnd = startIdx + Math.floor(mainSpan * 0.758);
      const ringLen = Math.max(40, ringEnd - ringStart);
      const ringMid = Math.floor((ringStart + ringEnd) * 0.5);
      // Clear stray trees/poles inside the turn plaza
      for (let k = Math.max(startIdx, ringStart - 16); k <= Math.min(mainEndIdx, ringEnd + 10); k++) {
        const s = this.segments[k];
        if (!s || !s.sprites.length) continue;
        s.sprites = s.sprites.filter((sp) => sp.key === 'start_arch');
      }
      this._addSprite(Math.min(mainEndIdx - 20, ringStart + 10), 'sign_baikal_ring', 1.32, 1.16);
      // High-visibility guiding chevrons lining the outer right edge of the sharp left curve onto GES
      const chevA = ringStart + Math.floor(ringLen * 0.20);
      const chevB = ringStart + Math.floor(ringLen * 0.78);
      for (let ck = chevA; ck <= chevB; ck += 8) {
        this._addSprite(ck, 'chevron_left', 1.24, 1.02);
      }
      // Iconic "Irkutsk — City of Labor Valor" Stela standing tall on the inner left apex of the sharp bend!
      this._addSprite(ringMid, 'stela_baikal_ring', -2.28, 2.38);

      // 4) Irkutsk GES Dam (u ∈ [0.77..0.90]): earth-abutment head towers, grounded overhead gantry cranes & lamps!
      const gesStart = startIdx + Math.floor(mainSpan * 0.77);
      const gesEnd = startIdx + Math.floor(mainSpan * 0.90);
      const gesSpan = Math.max(20, gesEnd - gesStart);
      clearRightSightline(gesStart, 10, 6);
      // Clear stray birch/pine trees around both dam entrances/exits
      for (const [ca, cb] of [[gesStart - 10, gesStart + 5], [gesEnd - 5, gesEnd + 10]]) {
        for (let k = Math.max(startIdx, ca); k <= Math.min(mainEndIdx, cb); k++) {
          const s = this.segments[k];
          if (!s || !s.sprites.length) continue;
          s.sprites = s.sprites.filter((sp) => sp.key !== 'birch' && sp.key !== 'pine');
        }
      }
      this._addSprite(gesStart, 'sign_ges', 1.26, 1.12);
      // High-voltage power pylons framing shore approaches
      this._addSprite(Math.max(startIdx + 20, gesStart - 16), 'ges_pylon', -2.35, 1.48);
      this._addSprite(Math.max(startIdx + 20, gesStart - 16), 'ges_pylon', 2.35, 1.48);
      this._addSprite(Math.min(mainEndIdx - 20, gesEnd + 14), 'ges_pylon', -2.35, 1.48);
      this._addSprite(Math.min(mainEndIdx - 20, gesEnd + 14), 'ges_pylon', 2.35, 1.48);
      // Monumental concrete dam towers seated firmly on solid earth/stone damAbutment banks
      this._addSprite(gesStart + 8, 'ges_tower', -1.82, 1.95);
      this._addSprite(gesStart + 8, 'ges_tower', 1.82, 1.95);
      this._addSprite(Math.max(gesStart + 20, gesEnd - 8), 'ges_tower', -1.82, 1.95);
      this._addSprite(Math.max(gesStart + 20, gesEnd - 8), 'ges_tower', 1.82, 1.95);
      // 2 iconic blue-grey gantry cranes firmly grounded on wide concrete crane rails!
      const crane1 = gesStart + Math.floor(gesSpan * 0.35);
      const crane2 = gesStart + Math.floor(gesSpan * 0.67);
      for (const ci of [crane1, crane2]) {
        this._addSprite(ci, 'ges_crane', 0, 1.0);
        for (let k = ci - 1; k <= ci + 1; k++) {
          if (this.segments[k]) this.segments[k].craneFoot = true;
        }
      }
      // Rhythmic dam lampposts (skip directly beneath crane legs!)
      for (let g = gesStart + 8; g < gesEnd; g += 10) {
        if (this.segments[g] && this.segments[g].craneFoot) continue;
        this._addSprite(g, 'streetlamp', -1.24, 1.08);
        this._addSprite(g, 'streetlamp', 1.24, 1.08);
      }

      const exitSignIdx = Math.max(startIdx + 40, mainEndIdx - 48);
      clearRightSightline(exitSignIdx, 6, 3);
      this._addSprite(exitSignIdx, 'sign_irkutsk_end', 1.18, 1.00);
    } else if (isTaiga) {
      const bokhanSigns = [
        [startIdx + 28, 'sign_bokhan', 1.12],
        [startIdx + Math.floor(mainSpan * 0.16), 'sign_baikal_7km', 1.08],
        [startIdx + Math.floor(mainSpan * 0.42), 'sign_baikal_5km', 1.08],
        [startIdx + Math.floor(mainSpan * 0.68), 'sign_baikal_3km', 1.08],
        [startIdx + Math.floor(mainSpan * 0.90), 'sign_baikal_1km', 1.08],
      ];
      for (const [sIdx, sKey, sScale] of bokhanSigns) {
        if (sIdx > startIdx + 6 && sIdx < mainEndIdx - 6) {
          clearRightSightline(sIdx, 6, 3);
          this._addSprite(sIdx, sKey, 1.26, sScale);
        }
      }

      // 3 Open Sunlit Pasture Clearings with grazing Siberian cows (rear view facing away into meadow!)
      for (const [pR0, pR1, pSeed] of [
        [0.120, 0.185, 11],
        [0.340, 0.400, 29],
        [0.600, 0.660, 47],
      ]) {
        const pA = startIdx + Math.floor(mainSpan * pR0);
        const pB = startIdx + Math.floor(mainSpan * pR1);
        for (let k = pA; k <= pB; k++) {
          const s = this.segments[k];
          if (!s) continue;
          s.isClearing = true;
          s.isPasture = true;
          if (s.sprites.length) {
            s.sprites = s.sprites.filter((sp) => Math.abs(sp.offset || 0) >= 4.5 || sp.key.startsWith('sign_'));
          }
        }
        // Scatter organic herds of grazing cow butts on BOTH sides in front of the pushed-back forest!
        for (let k = pA + 14; k <= pB - 14; k += 22) {
          const h = Math.abs(Math.sin((k + pSeed) * 12.9898) * 43758.5453) % 1;
          const herdSize = 4 + Math.floor(h * 4); // 4..7 cows per cluster
          const primarySide = ((k + pSeed) % 2 === 0) ? -1 : 1;
          for (let c = 0; c < herdSize; c++) {
            const ch1 = Math.abs(Math.sin((k * 7 + c * 31 + pSeed) * 19.13) * 43758.5453) % 1;
            const ch2 = Math.abs(Math.sin((k * 11 + c * 17 + pSeed) * 41.71) * 43758.5453) % 1;
            const side = (c === herdSize - 1) ? -primarySide : (ch2 < 0.72 ? primarySide : -primarySide);
            const segOff = clamp(k + Math.round((ch1 - 0.5) * 12), pA + 6, pB - 6);
            const lat = side * (2.15 + ch2 * 2.25);
            const variant = (k + c * 3 + Math.floor(ch1 * 16)) & 15;
            const cowScale = 0.90 + ch1 * 0.30;
            this._addSprite(segOff, `cow_butt_${variant}`, lat, cowScale);
          }
        }
      }

      // Bokhan villages (u ≈ 0.235..0.295, 0.695..0.755) using 3D wooden log houses, volumetric yurts & continuous 3D wooden fences!
      for (const [rStart, rEnd, vIdx] of [
        [0.235, 0.295, startIdx + Math.floor(mainSpan * 0.265)],
        [0.695, 0.755, startIdx + Math.floor(mainSpan * 0.725)],
      ]) {
        const vA = startIdx + Math.floor(mainSpan * rStart);
        const vB = startIdx + Math.floor(mainSpan * rEnd);
        // Clear random stray pines/birches from the inner village street
        for (let k = Math.max(startIdx, vA - 8); k <= Math.min(mainEndIdx, vB + 8); k++) {
          const s = this.segments[k];
          if (!s) continue;
          s.isClearing = true;
          if (s.sprites.length) {
            s.sprites = s.sprites.filter((sp) => Math.abs(sp.offset || 0) >= 4.2 || sp.key.startsWith('sign_'));
          }
        }
        // Continuous 3D longitudinal wooden fences along BOTH sides of the village (leaving driveway gaps around banners & central yurt yard!)
        for (let k = vA + 8; k <= vB - 8; k++) {
          const s = this.segments[k];
          if (!s) continue;
          const inYardGap = Math.abs(k - vIdx) <= 3 || Math.abs(k - (vIdx + 8)) <= 2;
          const inEntryGap = Math.abs(k - (vA + 4)) <= 3 || Math.abs(k - (vB - 4)) <= 3;
          if (!inYardGap && !inEntryGap) {
            s.villageFenceLeft = true;
            s.villageFenceRight = true;
          }
        }
        // Place Irkutsk 3D wooden izbas & 2-story terems along BOTH sides of the village!
        let houseNum = 0;
        for (let hIdx = vA + 10; hIdx <= vB - 14; hIdx += 22) {
          if (Math.abs(hIdx - vIdx) < 16) continue; // keep center courtyard clear for Buryat yurts!
          const seg = this.segments[hIdx];
          if (!seg) continue;
          for (const side of [-1, 1]) {
            seg.buildings3D.push(pickIzbaSpec(houseNum + (side > 0 ? 2 : 0), side, 9));
          }
          houseNum++;
        }
        // Low cozy octagonal 3D Buryat yurts in central courtyard (height 1380 — clearly below 1-story izba 2040!)
        this._addSprite(vA + 4, rStart < 0.5 ? 'banner_pozy' : 'banner_chebureki', 1.48, 1.18);
        const yardSpecs = [
          [vIdx - 4, -1, 1.88, 0.72],
          [vIdx + 4,  1, 1.88, 0.72],
          [vIdx - 8,  1, 2.52, 0.68],
        ];
        for (const [ySegIdx, ySide, yOff, yW] of yardSpecs) {
          const ySeg = this.segments[clamp(ySegIdx, vA + 6, vB - 8)];
          if (ySeg) {
            ySeg.buildings3D.push({
              side: ySide,
              span: 5,
              offset: yOff,
              width: yW,
              wallHeight: 920,
              coneHeight: 460,
              height: 1380,
              type: 'yurt_3d',
              seed: ySegIdx * 17 + (ySide > 0 ? 5 : 1),
            });
          }
        }
        this._addSprite(vB - 4, rStart < 0.5 ? 'banner_chebureki' : 'banner_pozy', -1.48, 1.16);
      }

      // Grand 3-Echelon Buryat-Tibetan Datsan "Chinatown" Avenue (u ∈ [0.415..0.565]):
      // 3 pagoda gates, 5 animated spinning 3D Khurde bays/side, human-scale altars,
      // 5-color flag poles, Row 2 continuous 3D temples/stupas & Row 3 towering 5-tier background skyline!
      const datStart = startIdx + Math.floor(mainSpan * 0.415);
      const datEnd = startIdx + Math.floor(mainSpan * 0.565);
      const datLen = Math.max(120, datEnd - datStart);
      for (let k = datStart; k <= datEnd; k++) {
        const s = this.segments[k];
        if (!s) continue;
        s.isClearing = true;
        s.datsanZone = true;
        if (s.sprites.length) {
          s.sprites = s.sprites.filter((sp) => Math.abs(sp.offset || 0) >= 4.4 || sp.key.startsWith('sign_'));
        }
      }
      // 3D Chinatown-style Buryat-Tibetan entry, mid-avenue & exit gates!
      const entryGateIdx = datStart + 12;
      const midGateIdx = datStart + Math.floor(datLen * 0.50);
      const exitGateIdx = datEnd - 12;
      if (this.segments[entryGateIdx]) this.segments[entryGateIdx].datsanGate = 'entry';
      if (this.segments[midGateIdx]) this.segments[midGateIdx].datsanGate = 'mid';
      if (this.segments[exitGateIdx]) this.segments[exitGateIdx].datsanGate = 'exit';

      const nearGate = (k, pad = 6) =>
        Math.abs(k - entryGateIdx) <= pad ||
        Math.abs(k - midGateIdx) <= pad ||
        Math.abs(k - exitGateIdx) <= pad;

      // Overhead 5-color Tibetan Buddhist prayer-flag strings with swaying lanterns!
      for (let k = datStart + 28; k <= datEnd - 28; k += 24) {
        if (nearGate(k, 8)) continue;
        if (this.segments[k]) this.segments[k].prayerFlags = true;
      }

      // Animated spinning 3D Khurde prayer wheel galleries (5 bays per side along the avenue!)
      for (const rFrac of [0.12, 0.29, 0.44, 0.62, 0.80]) {
        const bStart = datStart + Math.floor(datLen * rFrac);
        const snapped = Math.floor(bStart / 4) * 4;
        for (let k = snapped; k < snapped + 16; k++) {
          const s = this.segments[k];
          if (!s || nearGate(k, 6)) continue;
          s.khurdeLeft = true;
          s.khurdeRight = true;
        }
      }

      // 5-color birth-year/element ritual flag poles (blue, white, red, green, yellow) — tidy scale 1.05!
      const flagPoles = ['serge_pole_blue', 'serge_pole_white', 'serge_pole_red', 'serge_pole_green', 'serge_pole_yellow'];
      let poleIdx = 0;
      for (let k = datStart + 20; k <= datEnd - 20; k += 20) {
        if (nearGate(k, 6)) continue;
        this._addSprite(k, flagPoles[poleIdx % 5], -1.34, 1.05);
        this._addSprite(k, flagPoles[(poleIdx + 2) % 5], 1.34, 1.05);
        poleIdx++;
      }

      // Human-scale outdoor Buddhist offering altars (scale 0.78!) with incense smoke & flickering lamps!
      let altarCount = 0;
      for (let f = 0.08; f <= 0.90; f += 0.09) {
        const aIdx = datStart + Math.floor(datLen * f);
        if (nearGate(aIdx, 6)) continue;
        const aSide = (altarCount % 2 === 0) ? -1 : 1;
        this._addSprite(aIdx, 'datsan_altar', aSide * 1.68, 0.78);
        altarCount++;
      }

      // Cozy standalone Irkutsk 3D wooden cabins replacing old flat 2D forest shacks!
      for (const [cRatio, cSide] of [[0.08, -1], [0.81, 1], [0.87, -1]]) {
        const cIdx = clamp(startIdx + Math.floor(mainSpan * cRatio), startIdx + 20, mainEndIdx - 28);
        for (let k = cIdx - 6; k <= cIdx + 14; k++) {
          const s = this.segments[k];
          if (!s) continue;
          s.sprites = s.sprites.filter((sp) => (cSide < 0 ? (sp.offset || 0) >= 0 : (sp.offset || 0) <= 0) || Math.abs(sp.offset || 0) >= 3.8 || sp.key.startsWith('sign_'));
          if (k >= cIdx - 2 && k <= cIdx + 10) {
            if (cSide < 0) s.villageFenceLeft = true;
            else s.villageFenceRight = true;
          }
        }
        const cSeg = this.segments[cIdx];
        if (cSeg) {
          cSeg.buildings3D.push(pickIzbaSpec(cIdx, cSide, 8));
        }
      }

      // ROW 3 (Background Skyline — pushed FIRST so front Row 2 temples paint cleanly in front!):
      // Towering 5-tier Grand 3D Pagodas (7000-7600) alternating with monumental 3D Stupas (3300)!
      let bgStep = 0;
      for (let k = datStart + 24; k <= datEnd - 24; k += 28) {
        const s = this.segments[k];
        if (!s) continue;
        for (const side of [-1, 1]) {
          const isPagoda = ((bgStep + (side > 0 ? 1 : 0)) % 3) !== 2;
          if (isPagoda) {
            const themes = ['gold', 'emerald', 'crimson'];
            s.buildings3D.push({
              side,
              span: 9,
              offset: 3.65 + ((bgStep * 7) % 4) * 0.14,
              width: 1.24,
              tiers: 5,
              height: 7000 + ((bgStep * 197 + (side > 0 ? 250 : 0)) % 600),
              roofTheme: themes[(bgStep + (side > 0 ? 1 : 0)) % 3],
              type: 'datsan_pagoda_3d',
              seed: k * 19 + (side > 0 ? 11 : 3),
            });
          } else {
            s.buildings3D.push({
              side,
              span: 5,
              offset: 3.72,
              width: 0.64,
              height: 3300,
              type: 'stupa_3d',
              seed: k * 23 + (side > 0 ? 7 : 2),
            });
          }
        }
        bgStep++;
      }

      // ROW 2 (Front Temple Promenade — dense continuous avenue of 3D dugans, stupas & towering 3/5-tier pagodas!):
      let fgStep = 0;
      for (let k = datStart + 18; k <= datEnd - 20; k += 16) {
        if (nearGate(k, 5)) continue;
        const s = this.segments[k];
        if (!s) continue;
        for (const side of [-1, 1]) {
          const kindIdx = (fgStep * 2 + (side > 0 ? 1 : 0)) % 4;
          if (kindIdx === 0) {
            s.buildings3D.push({
              side,
              span: 8,
              offset: 1.98,
              width: 1.08,
              tiers: 2,
              height: 3900 + (fgStep % 2) * 300,
              roofTheme: (fgStep % 2 === 0) ? 'emerald' : 'crimson',
              type: 'datsan_dugan_3d',
              seed: k * 13 + (side > 0 ? 5 : 1),
            });
          } else if (kindIdx === 1) {
            s.buildings3D.push({
              side,
              span: 9,
              offset: 2.04,
              width: 1.14,
              tiers: 3,
              height: 5500 + (fgStep % 3) * 200,
              roofTheme: 'gold',
              type: 'datsan_pagoda_3d',
              seed: k * 17 + (side > 0 ? 9 : 4),
            });
          } else if (kindIdx === 2) {
            s.buildings3D.push({
              side,
              span: 4,
              offset: 1.96,
              width: 0.58,
              height: 2800 + (fgStep % 3) * 200,
              type: 'stupa_3d',
              seed: k * 29 + (side > 0 ? 3 : 7),
            });
          } else {
            s.buildings3D.push({
              side,
              span: 9,
              offset: 2.12,
              width: 1.22,
              tiers: 5,
              height: 6900 + (fgStep % 2) * 450,
              roofTheme: (fgStep % 2 === 0) ? 'gold' : 'emerald',
              type: 'datsan_pagoda_3d',
              seed: k * 31 + (side > 0 ? 13 : 6),
            });
          }
        }
        fgStep++;
      }
    } else if (biomeId === 'baikal_coast') {
      // Listvyanka lakeshore village (u ∈ [0.345..0.555], cliff-free window):
      // Authentic Irkutsk 3D wooden izbas & 2-story terems opened directly to the roadside (ZERO fences or guardrails!)
      const bvA = startIdx + Math.floor(mainSpan * 0.345);
      const bvB = startIdx + Math.floor(mainSpan * 0.555);
      for (let k = bvA; k <= bvB; k++) {
        const s = this.segments[k];
        if (!s) continue;
        s.sprites = s.sprites.filter((sp) => (sp.offset || 0) >= 0 || Math.abs(sp.offset || 0) >= 3.6);
        s.villageFenceLeft = false;
        s.guardrailLeft = false;
      }
      let bhNum = 0;
      for (let hIdx = bvA + 6; hIdx <= bvB - 14; hIdx += 18) {
        const hSeg = this.segments[hIdx];
        if (!hSeg) continue;
        hSeg.buildings3D.push(pickIzbaSpec(bhNum, -1, 9));
        bhNum++;
      }
    } else if (biomeId === 'olkhon') {
      // Coastal Olkhon segments: Baikal nerpas basking on shoreline rocks!
      for (const [r0, r1] of [[0.25, 0.45], [0.67, 0.85]]) {
        const a = startIdx + Math.floor(mainSpan * r0);
        const b = startIdx + Math.floor(mainSpan * r1);
        for (let k = a; k <= b; k += 22) {
          this._addSprite(k, 'nerpa_rock', 1.56 + (k % 3) * 0.10, 1.24);
        }
      }
      // Khuzhir steppe village (u ∈ [0.46..0.64]): plenty of low 3D Buryat yurts + Irkutsk 3D izbas/terems, ZERO fences!
      const khA = startIdx + Math.floor(mainSpan * 0.46);
      const khB = startIdx + Math.floor(mainSpan * 0.64);
      for (let k = khA; k <= khB; k++) {
        const s = this.segments[k];
        if (!s) continue;
        s.sprites = s.sprites.filter((sp) => {
          if (sp.key === 'sign_khuzhir') return true;
          return Math.abs(sp.offset || 0) >= 4.2;
        });
        s.villageFenceLeft = false;
        s.villageFenceRight = false;
        s.guardrailLeft = false;
        s.guardrailRight = false;
        s.isClearing = true;
      }
      this._addSprite(khA + 4, 'sign_khuzhir', 1.28, 1.12);
      const khPoles = ['serge_pole_blue', 'serge_pole_white', 'serge_pole_red', 'serge_pole_green', 'serge_pole_yellow'];
      for (let p = 0; p < 5; p++) {
        const pIdx = clamp(khA + 18 + Math.floor((p / 4) * (khB - khA - 36)), khA + 10, khB - 10);
        this._addSprite(pIdx, khPoles[p], (p % 2 === 0 ? -1 : 1) * 1.52, 1.06);
      }
      // Non-overlapping front row (heavy yurt presence + izbas/terems) + outer 2nd-row yurt clusters on both sides!
      for (const side of [-1, 1]) {
        let cursor = khA + (side < 0 ? 14 : 20);
        let beat = side < 0 ? 0 : 1;
        while (cursor <= khB - 14) {
          const s = this.segments[cursor];
          if (!s) { cursor += 13; continue; }
          const isHouse = (beat % 3 === 1);
          if (isHouse) {
            s.buildings3D.push(pickIzbaSpec(beat + (side > 0 ? 1 : 0), side, 9));
            // Bonus second-row Buryat yurt nestled behind the izba yard
            if (cursor + 2 <= khB - 14) {
              this.segments[cursor + 2].buildings3D.push({
                side,
                span: 5,
                offset: 3.30 + ((beat % 2) * 0.25),
                width: 0.74,
                wallHeight: 900,
                coneHeight: 450,
                height: 1350,
                type: 'yurt_3d',
                seed: cursor * 19 + (side > 0 ? 11 : 5),
              });
            }
            cursor += 18;
          } else if (beat % 5 === 3) {
            // Cozy 3D Siberian village roadside kiosk ("Ларёк") along Khuzhir main street!
            s.buildings3D.push({
              side,
              span: 5,
              offset: 1.76,
              width: 0.62,
              height: 1520,
              type: 'kiosk_3d',
              seed: cursor * 7 + beat + (side > 0 ? 1 : 0),
            });
            cursor += 12;
          } else {
            // Front-row cozy octagonal Buryat yurt
            s.buildings3D.push({
              side,
              span: 5,
              offset: 1.86 + ((beat % 2) * 0.24),
              width: 0.72 + ((beat % 2) * 0.06),
              wallHeight: 900,
              coneHeight: 450,
              height: 1350,
              type: 'yurt_3d',
              seed: cursor * 17 + (side > 0 ? 9 : 4),
            });
            // Outer cluster yurt on alternating beats for dense authentic Khuzhir steppe look
            if (beat % 2 === 0 && cursor + 4 <= khB - 14) {
              this.segments[cursor + 4].buildings3D.push({
                side,
                span: 5,
                offset: 3.12 + ((cursor % 3) * 0.20),
                width: 0.76,
                wallHeight: 900,
                coneHeight: 450,
                height: 1350,
                type: 'yurt_3d',
                seed: cursor * 23 + (side > 0 ? 13 : 2),
              });
            }
            cursor += 13;
          }
          beat++;
        }
      }
    } else if (biomeId === 'baikal_ice') {
      // Winter Baikal SUP paddleboarders near open-water leads
      for (let k = startIdx + 55; k < mainEndIdx - 40; k += 85) {
        const side = ((k / 85) | 0) % 2 === 0 ? 1 : -1;
        this._addSprite(k, 'sup_rider', side * 1.62, 1.22);
      }
      // 3 bustling colorful 3D ice-fishing tent villages (cube & dome tents in 2 rows on both sides!)
      const tentColors = ['orange', 'yellow', 'blue', 'red', 'lime', 'teal'];
      let tSeed = 0;
      for (const [r0, r1] of [[0.18, 0.28], [0.46, 0.58], [0.74, 0.84]]) {
        const a = startIdx + Math.floor(mainSpan * r0);
        const b = startIdx + Math.floor(mainSpan * r1);
        for (let k = a; k <= b; k++) {
          const s = this.segments[k];
          if (!s || !s.sprites.length) continue;
          s.sprites = s.sprites.filter((sp) => sp.key !== 'ice_hummock' || Math.abs(sp.offset || 0) >= 4.4);
        }
        for (let k = a + 6; k <= b - 6; k += 10) {
          const s = this.segments[k];
          if (!s) continue;
          for (const side of [-1, 1]) {
            const h1 = Math.abs(Math.sin((k * 13 + tSeed * 7 + side) * 19.3) * 43758.5453) % 1;
            const color = tentColors[(tSeed + (side > 0 ? 3 : 0)) % tentColors.length];
            const shape = (tSeed % 2 === 0) ? 'cube' : 'dome';
            // Front row (projection-calibrated 1.02:1 cube & 1.21:1 dome winter fishing tents!)
            s.buildings3D.push({
              side,
              span: 3,
              offset: 1.72 + h1 * 0.52,
              width: shape === 'cube' ? 0.30 : 0.36,
              wallHeight: shape === 'cube' ? 760 : 640,
              roofHeight: shape === 'cube' ? 290 : 420,
              height: shape === 'cube' ? 1050 : 1060,
              shape,
              color,
              type: 'ice_tent_3d',
              seed: k * 11 + tSeed,
            });
            // Outer village row every other cluster
            if (tSeed % 2 === (side > 0 ? 0 : 1)) {
              const color2 = tentColors[(tSeed + 2 + (side > 0 ? 1 : 0)) % tentColors.length];
              const shape2 = shape === 'cube' ? 'dome' : 'cube';
              s.buildings3D.push({
                side,
                span: 3,
                offset: 2.85 + h1 * 0.72,
                width: shape2 === 'cube' ? 0.31 : 0.37,
                wallHeight: shape2 === 'cube' ? 780 : 660,
                roofHeight: shape2 === 'cube' ? 300 : 430,
                height: shape2 === 'cube' ? 1080 : 1090,
                shape: shape2,
                color: color2,
                type: 'ice_tent_3d',
                seed: k * 17 + tSeed + 5,
              });
            }
            tSeed++;
          }
        }
      }
      // 2 dazzling Baikal Ice Town zones (u ∈ [0.30..0.40] & [0.60..0.70]):
      // crystal 3D ice izbas, glowing columns & ice Babr / Nerpa / Shaman sculptures!
      const iceSculpts = ['ice_sculpture_babr', 'ice_sculpture_nerpa', 'ice_sculpture_shaman'];
      let itIdx = 0;
      for (const [r0, r1] of [[0.30, 0.40], [0.60, 0.70]]) {
        const a = startIdx + Math.floor(mainSpan * r0);
        const b = startIdx + Math.floor(mainSpan * r1);
        for (let k = a; k <= b; k++) {
          const s = this.segments[k];
          if (!s || !s.sprites.length) continue;
          s.sprites = s.sprites.filter((sp) => sp.key !== 'ice_hummock' || Math.abs(sp.offset || 0) >= 4.5);
        }
        // Luminous crystal ice columns lining both sides of the Ice Town boulevard
        for (let k = a + 4; k <= b - 4; k += 14) {
          const s = this.segments[k];
          if (!s) continue;
          for (const side of [-1, 1]) {
            s.buildings3D.push({
              side,
              span: 2,
              offset: 1.58,
              width: 0.28,
              height: 2250 + ((itIdx % 3) * 140),
              type: 'ice_column_3d',
              seed: k * 7 + (side > 0 ? 2 : 1),
            });
          }
          itIdx++;
        }
        // Crystal 3D ice izbas staggered behind the columns + glowing ice sculptures between!
        for (let k = a + 10; k <= b - 12; k += 22) {
          const s = this.segments[k];
          if (!s) continue;
          for (const side of [-1, 1]) {
            s.buildings3D.push({
              side,
              span: 8,
              offset: 2.15,
              width: 0.94,
              height: 2150 + ((itIdx % 2) * 320),
              type: 'ice_izba_3d',
              seed: k * 13 + (side > 0 ? 5 : 1),
            });
          }
          const scKey = iceSculpts[itIdx % iceSculpts.length];
          const scSide = itIdx % 2 === 0 ? -1 : 1;
          this._addSprite(k + 11, scKey, scSide * 1.78, 1.38);
          this._addSprite(k + 11, iceSculpts[(itIdx + 1) % iceSculpts.length], -scSide * 1.78, 1.38);
          itIdx++;
        }
      }
    } else if (biomeId === 'retrowave') {
      // 2-echelon 3D neon skyline outside the 2 long cyber tunnels + glowing retro billboards!
      let rStep = 0;
      for (let k = startIdx + 24; k <= mainEndIdx - 28; k += 22) {
        const s = this.segments[k];
        if (!s || s.tunnel) continue;
        // Skip right next to tunnel portals so headwalls stay crisp
        let nearT = false;
        for (let d = -12; d <= 14; d++) {
          const ns = this.segments[k + d];
          if (ns && ns.tunnel) { nearT = true; break; }
        }
        if (nearT) continue;
        for (const side of [-1, 1]) {
          // Background towering skyscraper pushed first
          s.buildings3D.push({
            side,
            span: 10,
            offset: 3.45 + (rStep % 3) * 0.22,
            width: 1.24,
            height: 5200 + ((rStep * 317 + (side > 0 ? 400 : 0)) % 1500),
            type: 'retro_tower_3d',
            seed: k * 13 + (side > 0 ? 5 : 1),
          });
          // Front echelon: Retrowave neon-outlined Siberian izbas, terems, 5F panelki & occasional arcades!
          const slot = (rStep * 3 + (side > 0 ? 1 : 0)) % 5;
          if (slot === 0) {
            s.buildings3D.push({
              side,
              span: 8 + (rStep % 2),
              offset: 1.94 + (rStep % 2) * 0.08,
              width: 1.05,
              height: 2040,
              type: (rStep + (side > 0 ? 1 : 0)) % 2 === 0 ? 'wooden_izba_3d' : 'izba_carved_1f',
              neonOutline: '#00f5ff',
              neonSecondary: '#ff2ea6',
              seed: k * 19 + (side > 0 ? 9 : 3),
            });
          } else if (slot === 1) {
            s.buildings3D.push({
              side,
              span: 10 + (rStep % 2),
              offset: 2.04 + (rStep % 2) * 0.08,
              width: 1.15,
              height: 3600,
              type: 'khrushchevka_panel',
              neonOutline: '#ff2ea6',
              neonSecondary: '#b84dff',
              seed: k * 19 + (side > 0 ? 9 : 3),
            });
          } else if (slot === 2) {
            s.buildings3D.push({
              side,
              span: 9,
              offset: 1.98 + (rStep % 2) * 0.08,
              width: 1.08,
              height: 2320,
              type: 'irkutsk_terem_2f',
              neonOutline: '#ff2ea6',
              neonSecondary: '#00f5ff',
              seed: k * 19 + (side > 0 ? 9 : 3),
            });
          } else if (slot === 3) {
            s.buildings3D.push({
              side,
              span: 10 + (rStep % 2),
              offset: 2.06,
              width: 1.15,
              height: 3600,
              type: 'khrushchevka_brick',
              neonOutline: '#00f5ff',
              neonSecondary: '#ff2ea6',
              seed: k * 19 + (side > 0 ? 9 : 3),
            });
          } else {
            s.buildings3D.push({
              side,
              span: 10,
              offset: 2.02 + (rStep % 2) * 0.10,
              width: 1.18,
              height: 3200 + (rStep % 2) * 450,
              type: 'retro_arcade_3d',
              seed: k * 19 + (side > 0 ? 9 : 3),
            });
          }
        }
        if (rStep % 3 === 1) {
          this._addSprite(k, 'retro_billboard', (rStep % 2 === 0 ? -1 : 1) * 1.56, 1.05);
        }
        rStep++;
      }
    } else if (biomeId === 'vaporwave') {
      // Left-side pastel marble Vaporwave plazas & classical atriums overlooking the purple sea on the right!
      let vStep = 0;
      for (let k = startIdx + 24; k <= mainEndIdx - 28; k += 24) {
        const s = this.segments[k];
        if (!s || s.tunnel) continue;
        // Background pastel mall/tower
        s.buildings3D.push({
          side: -1,
          span: 10,
          offset: 3.35 + (vStep % 2) * 0.28,
          width: 1.24,
          height: 4100 + ((vStep * 271) % 1200),
          type: vStep % 2 === 0 ? 'vapor_plaza_3d' : 'vapor_atrium_3d',
          seed: k * 17 + 1,
        });
        // Front classical atrium / marble plaza
        s.buildings3D.push({
          side: -1,
          span: 9,
          offset: 2.00 + (vStep % 2) * 0.16,
          width: 1.08,
          height: vStep % 2 === 0 ? 2900 : 3400,
          type: vStep % 2 === 0 ? 'vapor_atrium_3d' : 'vapor_plaza_3d',
          seed: k * 23 + 4,
        });
        vStep++;
      }
    }

    // Hygiene pass: suppress overlapping white highway guardrails wherever 3D fences or Khurde galleries stand!
    for (let k = startIdx; k <= mainEndIdx; k++) {
      const s = this.segments[k];
      if (!s) continue;
      if (s.villageFenceLeft || s.cityFenceLeft || s.khurdeLeft) {
        for (let d = -2; d <= 2; d++) {
          const n = this.segments[k + d];
          if (n) n.guardrailLeft = false;
        }
      }
      if (s.villageFenceRight || s.cityFenceRight || s.khurdeRight) {
        for (let d = -2; d <= 2; d++) {
          const n = this.segments[k + d];
          if (n) n.guardrailRight = false;
        }
      }
    }

    // Universal post-pass sanitizer: NO trees/land props in water, clean clearings for hero landmarks, clean GES dam!
    this._sanitizeTrackProps(startIdx, mainEndIdx, biome);

    // Road N2O pickup canisters intentionally removed — N2O is earned via drifting & near-misses!

    // Crossing Babrs on Bokhan / Taiga forest road (penalty & end-screen counter!)
    if (isTaiga) {
      const babrCount = 5;
      for (let b = 0; b < babrCount; b++) {
        const bSegIdx = startIdx + 60 + Math.floor((b + 0.45) * ((mainSpan - 120) / babrCount));
        const bSeg = this.segments[bSegIdx];
        if (!bSeg || bSeg.tunnel || bSeg.fork) continue;
        const startSide = b % 2 === 0 ? -1 : 1;
        bSeg.crossingBabr = {
          x: startSide * 1.45,
          dir: -startSide,
          speed: 0.68 + (b % 3) * 0.10,
          active: false,
          hit: false,
        };
      }
    }

    // Mark seamless linear checkpoint at the start of every stage after stage 1
    if (!isFirst) {
      const cpSeg = this.segments[startIdx + 12];
      if (cpSeg) {
        cpSeg.isCheckpoint = true;
        cpSeg.checkpointStage = stageNum;
        cpSeg.checkpointTriggered = false;
      }
    }

    const sidePool = (biome.spritePool || []).filter((s) => !isOverheadSpec(s));
    const sideWeight = sumWeights(sidePool);

    // Linear progression (no forks!): append finish line ONLY at end of final ARCADE stage
    const nextBiome = getNextBiome(biomeId, stageNum, mode);
    if (!nextBiome) {
      const finBaseY = this._lastY();
      for (let i = 0; i < 40; i++) {
        const isFinish = i >= 10 && i <= 13;
        const seg = this._pushSegment(0, finBaseY, biome, biome, 1, solidLight, solidDark, null, isFinish);
        if (i === 10) {
          seg.sprites.push({ key: 'start_arch', offset: 0, scale: 1.35 });
          this.finishLine = true;
        }
        if (i % 6 === 2 && sidePool.length > 0) {
          const spec = pickWeighted(sidePool, sideWeight);
          if (spec) {
            seg.sprites.push({ key: spec.key, offset: -1.6, scale: spec.scale ?? 1 });
            if (biome.waterSide !== 'right') {
              seg.sprites.push({ key: spec.key, offset: 1.6, scale: spec.scale ?? 1 });
            }
          }
        }
      }
    }

    this.lastBiomeId = biomeId;
    this.lastStageNum = stageNum;

    const trafficStart = Math.min(mainEndIdx - 20, startIdx + (isFirst ? 34 : 18));
    // Keep Irkutsk city buses strictly inside Stage 1 so they never spill into Bokhan forest!
    const trafficEnd = Math.max(trafficStart + 10, mainEndIdx - (isIrkutsk ? 110 : 28));
    if (trafficEnd > trafficStart) {
      populateTraffic(this, trafficStart, trafficEnd, biomeId);
    }

    return { startIdx, endIdx: this.segments.length - 1 };
  }

  commitFork(player, mode = this.mode) {
    // Seamless linear biome checkpoint detection (zero road split, zero teleport!)
    const seg = this.findSegment(player.z + PLAYER_Z);
    if (!seg || !seg.isCheckpoint || seg.checkpointTriggered) {
      this.ensureAhead(player.z, mode);
      return null;
    }
    seg.checkpointTriggered = true;
    const chosenBiome = seg.biomeId;
    const stage = seg.checkpointStage || (player.stage + 1);
    this.ensureAhead(player.z, mode);
    return { chosenBiome, stage };
  }
}
