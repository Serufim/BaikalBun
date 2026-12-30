import {
  INTERNAL_WIDTH,
  INTERNAL_HEIGHT,
  ROAD_WIDTH,
  SEGMENT_LENGTH,
  RUMBLE_LENGTH,
  DRAW_DISTANCE,
  CAMERA_HEIGHT,
  CAMERA_DEPTH,
  PLAYER_Z,
  FOG_DENSITY,
  MAX_SPEED,
  BIOME_TRANSITION_SECS,
} from '../config.js';
import { getBiome, lerpColor } from '../world/biomes.js';
import { getVehicle } from '../vehicles.js';

const HALF_W = INTERNAL_WIDTH / 2;
const HALF_H = INTERNAL_HEIGHT / 2;
const RES_SCALE = INTERNAL_WIDTH / 640;
const BIOME_FADE_DURATION = BIOME_TRANSITION_SECS || 4.0;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(a, b, t) {
  return a + (b - a) * ((-Math.cos(t * Math.PI) / 2) + 0.5);
}

function exponentialFog(distance, density) {
  return 1 / Math.pow(Math.E, distance * distance * density);
}

function percentRemaining(n, total) {
  const m = n % total;
  return (m < 0 ? m + total : m) / total;
}

function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function projectPoint(p, camX, camY, camZ, roadWidth, camPitch = 0) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.z = (p.world.z || 0) - camZ;
  // Lou's Pseudo-3D Page / OutRunners slope pitch: tilts view to reveal deep valleys & opposing climbs
  p.camera.y = (p.world.y || 0) - camY - camPitch * p.camera.z;

  if (p.camera.z <= 0.001) {
    p.screen.scale = 0;
    p.screen.x = HALF_W;
    p.screen.y = INTERNAL_HEIGHT;
    p.screen.yf = INTERNAL_HEIGHT;
    p.screen.w = 0;
    return;
  }

  p.screen.scale = CAMERA_DEPTH / p.camera.z;
  p.screen.x = HALF_W + p.screen.scale * p.camera.x * HALF_W;
  const yf = HALF_H - p.screen.scale * p.camera.y * HALF_H;
  p.screen.yf = yf;
  p.screen.y = Math.round(yf);
  p.screen.w = p.screen.scale * roadWidth * HALF_W;
}

function buildStars(count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: hash1(i * 1.37),
      y: hash1(i * 2.91) * 0.72,
      r: (hash1(i * 4.13) > 0.86 ? 2 : 1) * RES_SCALE,
      isBig: hash1(i * 4.13) > 0.86,
      phase: hash1(i * 7.77) * Math.PI * 2,
      speed: 1.2 + hash1(i * 5.21) * 2.8,
      tint: hash1(i * 9.31),
    });
  }
  return stars;
}

function buildAmbientSnow(count) {
  const flakes = [];
  for (let i = 0; i < count; i++) {
    flakes.push({
      x: hash1(i * 3.17) * INTERNAL_WIDTH,
      y: hash1(i * 6.43) * INTERNAL_HEIGHT,
      speed: (32 + hash1(i * 8.11) * 64) * RES_SCALE,
      drift: (16 + hash1(i * 2.29) * 38) * RES_SCALE,
      phase: hash1(i * 5.55) * Math.PI * 2,
      size: Math.max(1, Math.round((hash1(i * 11.7) > 0.7 ? 2 : 1) * RES_SCALE)),
    });
  }
  return flakes;
}

/**
 * Fallback offscreen pixel-art classical Greco-Roman marble head used only if
 * atlas.greekHead.canvas is missing.
 */
function createVaporwaveGreekHead() {
  const w = 320;
  const h = 200;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  g.save();
  g.translate(w * 0.52, h * 0.62);
  g.rotate(-0.46);

  const aura = g.createRadialGradient(0, -14, 18, 0, -10, 134);
  aura.addColorStop(0, 'rgba(255, 196, 232, 0.35)');
  aura.addColorStop(0.55, 'rgba(130, 230, 255, 0.16)');
  aura.addColorStop(1, 'rgba(130, 230, 255, 0)');
  g.fillStyle = aura;
  g.beginPath();
  g.ellipse(0, -10, 136, 112, 0, 0, Math.PI * 2);
  g.fill();

  const neckGrad = g.createLinearGradient(-46, 30, 52, 120);
  neckGrad.addColorStop(0, '#f8e6f3');
  neckGrad.addColorStop(0.45, '#cbb0d8');
  neckGrad.addColorStop(1, '#583f7d');
  g.fillStyle = neckGrad;
  g.beginPath();
  g.moveTo(-40, 26);
  g.quadraticCurveTo(-56, 78, -96, 126);
  g.lineTo(106, 126);
  g.quadraticCurveTo(54, 72, 46, 20);
  g.closePath();
  g.fill();

  g.fillStyle = '#6f518f';
  g.beginPath();
  g.ellipse(-18, -28, 72, 62, 0.08, 0, Math.PI * 2);
  g.fill();

  const marble = g.createLinearGradient(-72, -88, 66, 62);
  marble.addColorStop(0, '#fff7fb');
  marble.addColorStop(0.32, '#f2d9eb');
  marble.addColorStop(0.62, '#c8a5d4');
  marble.addColorStop(0.86, '#8f69ad');
  marble.addColorStop(1, '#5a3f7e');
  g.fillStyle = marble;
  g.beginPath();
  g.moveTo(-58, -32);
  g.quadraticCurveTo(-54, -82, 4, -84);
  g.quadraticCurveTo(44, -84, 58, -50);
  g.lineTo(62, -26);
  g.lineTo(54, -15);
  g.lineTo(74, 10);
  g.lineTo(57, 16);
  g.lineTo(60, 24);
  g.quadraticCurveTo(64, 29, 55, 33);
  g.quadraticCurveTo(62, 38, 52, 44);
  g.lineTo(47, 52);
  g.quadraticCurveTo(50, 66, 30, 72);
  g.quadraticCurveTo(-4, 76, -34, 48);
  g.quadraticCurveTo(-56, 22, -58, -32);
  g.closePath();
  g.fill();

  g.strokeStyle = '#472c69';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(20, -13);
  g.quadraticCurveTo(38, -23, 53, -12);
  g.stroke();

  g.fillStyle = '#fef6fc';
  g.beginPath();
  g.moveTo(22, -12);
  g.quadraticCurveTo(38, -21, 52, -12);
  g.quadraticCurveTo(38, -4, 22, -12);
  g.closePath();
  g.fill();

  g.fillStyle = '#5c7ea8';
  g.beginPath();
  g.ellipse(42, -14, 5.5, 5, 0, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = 'rgba(130, 245, 255, 0.78)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(48, -62);
  g.quadraticCurveTo(58, -46, 61, -26);
  g.lineTo(54, -15);
  g.lineTo(73, 10);
  g.lineTo(57, 16);
  g.lineTo(58, 32);
  g.lineTo(51, 44);
  g.quadraticCurveTo(47, 66, 30, 71);
  g.stroke();

  g.restore();

  const mist = g.createLinearGradient(0, h - 42, 0, h);
  mist.addColorStop(0, 'rgba(255, 110, 199, 0)');
  mist.addColorStop(1, 'rgba(255, 110, 199, 0.42)');
  g.fillStyle = mist;
  g.fillRect(0, h - 42, w, 42);
  return c;
}

function bilerp(x00, y00, x10, y10, x11, y11, x01, y01, u, v) {
  const bx = lerp(x00, x10, u);
  const by = lerp(y00, y10, u);
  const tx = lerp(x01, x11, u);
  const ty = lerp(y01, y11, u);
  return { x: lerp(bx, tx, v), y: lerp(by, ty, v) };
}

const lerpColorCache = new Map();
function lerpColorFast(a, b, t) {
  if (a === b || t <= 0.02) return a;
  if (t >= 0.98) return b;
  const q = Math.round(t * 20);
  const key = `${a}|${b}|${q}`;
  let cached = lerpColorCache.get(key);
  if (cached !== undefined) return cached;
  if (lerpColorCache.size > 2048) lerpColorCache.clear();
  cached = lerpColor(a, b, q / 20);
  lerpColorCache.set(key, cached);
  return cached;
}

export class Renderer {
  constructor(ctx, atlas) {
    this.ctx = ctx;
    this.atlas = atlas;
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }

    // Precomputed exponential fog lookup table (eliminates ~560 Math.pow calls per frame)
    this.fogLut = new Float32Array(DRAW_DISTANCE + 2);
    for (let i = 0; i <= DRAW_DISTANCE + 1; i++) {
      this.fogLut[i] = exponentialFog(i / DRAW_DISTANCE, FOG_DENSITY);
    }

    this.skyOffset = 0;
    this.smoothCurve = 0;
    this.hillOffset = 0;
    this.camPitch = 0;
    this.carPitch = 0;
    this.carSlopeSmooth = 0;
    this.lastPlayerZ = null;
    this.lastTimeSec = null;

    // Smooth biome transition state
    this.activeBiomeId = null;
    this.prevBiomeId = null;
    this.biomeFade = 1;

    this.stars = buildStars(120);
    this.snowFlakes = buildAmbientSnow(85);
    this.greekHead = createVaporwaveGreekHead();
  }

  resetBiome(biomeId) {
    this.activeBiomeId = biomeId || null;
    this.prevBiomeId = biomeId || null;
    this.biomeFade = 1;
    this.gesBlend = 0;
    this.lastPlayerZ = null;
  }

  render(road, player, timeSec = 0) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    const segments = road.segments;
    if (!segments || segments.length === 0) return;

    const dtSec = this.lastTimeSec === null
      ? 0
      : clamp(timeSec - this.lastTimeSec, 0, 0.2);
    this.lastTimeSec = timeSec;

    const baseSegment = road.findSegment(player.z);
    const basePercent = percentRemaining(player.z, SEGMENT_LENGTH);
    const baseY = lerp(baseSegment.p1.world.y, baseSegment.p2.world.y, basePercent);
    const playerSegment = road.findSegment(player.z + PLAYER_Z);
    const playerPercent = percentRemaining(player.z + PLAYER_Z, SEGMENT_LENGTH);
    const playerY = lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
    void playerY;

    // Update accumulated parallax offsets (unbounded skyOffset prevents modulo-1 jumps across non-integer mults)
    this.smoothCurve = lerp(this.smoothCurve, baseSegment.curve, 0.14);
    if (this.lastPlayerZ !== null) {
      let deltaZ = player.z - this.lastPlayerZ;
      if (deltaZ < -SEGMENT_LENGTH * 10 || deltaZ > SEGMENT_LENGTH * 20) {
        deltaZ = 0;
      }
      this.skyOffset += this.smoothCurve * (deltaZ / SEGMENT_LENGTH) * 0.0022;
    }
    this.lastPlayerZ = player.z;

    const targetSlope = (playerSegment.p2.world.y - playerSegment.p1.world.y) / SEGMENT_LENGTH;
    const baseSlope = clamp((baseSegment.p2.world.y - baseSegment.p1.world.y) / SEGMENT_LENGTH, -0.38, 0.38);
    this.hillOffset = lerp(this.hillOffset, clamp(targetSlope, -0.45, 0.45), 0.12);
    this.camPitch = lerp(this.camPitch, baseSlope * 0.52, 0.08);

    // Smooth biome & Irkutsk GES Dam horizon cross-fade
    const targetBiomeId = playerSegment.biomeId || player.biomeId || baseSegment.biomeId || 'irkutsk';
    const aheadDamSeg = road.findSegment(player.z + PLAYER_Z + SEGMENT_LENGTH * 42);
    const nearDam = Boolean(playerSegment.isGesDam || (aheadDamSeg && aheadDamSeg.isGesDam));
    this.gesBlend = lerp(this.gesBlend || 0, nearDam ? 1 : 0, Math.min(1, dtSec * 1.45 + 0.01));
    if (this.activeBiomeId === null) {
      this.activeBiomeId = targetBiomeId;
      this.prevBiomeId = targetBiomeId;
      this.biomeFade = 1;
    } else if (targetBiomeId !== this.activeBiomeId) {
      this.prevBiomeId = this.activeBiomeId;
      this.activeBiomeId = targetBiomeId;
      this.biomeFade = 0;
    }
    if (this.biomeFade < 1) {
      this.biomeFade = Math.min(1, this.biomeFade + dtSec / BIOME_FADE_DURATION);
    }
    const smoothFade = easeInOut(0, 1, clamp(this.biomeFade, 0, 1));

    const biome = getBiome(this.activeBiomeId);
    const prevBiome = getBiome(this.prevBiomeId);
    const blendedFogColor = smoothFade < 1
      ? lerpColorFast(prevBiome.fogColor || '#4a3560', biome.fogColor || '#4a3560', smoothFade)
      : (biome.fogColor || '#4a3560');

    // Screen shake offset on impacts
    const shake = clamp(player.screenShake || 0, 0, 1);
    const shakeX = shake > 0.01 ? Math.round(Math.sin(timeSec * 67) * shake * 4.5 * RES_SCALE) : 0;
    const shakeY = shake > 0.01 ? Math.round(Math.cos(timeSec * 53) * shake * 3.0 * RES_SCALE) : 0;

    // Fill solid base so camera shake never reveals blank edges
    ctx.fillStyle = blendedFogColor;
    ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);

    ctx.save();
    if (shakeX !== 0 || shakeY !== 0) {
      ctx.translate(shakeX, shakeY);
    }

    // 1. Sky + animated stars (smooth cross-dissolve)
    this._drawSky(ctx, biome, prevBiome, smoothFade, timeSec);

    // 2. Biome-specific parallax horizon (smooth cross-dissolve)
    this._drawHorizon(ctx, biome, prevBiome, smoothFade, timeSec);

    // 3. Road projection loop (strict maxY hill occlusion + subtle OutRun 2 / Slipstream camera drift lag!)
    this.driftCamLag = lerp(this.driftCamLag || 0, clamp((player.slipAngle || 0) * 0.09, -0.14, 0.14), 0.12);
    const camX = (player.x - this.driftCamLag) * ROAD_WIDTH;
    const camY = baseY + CAMERA_HEIGHT;
    const camZ = player.z;

    let x = 0;
    let dx = -(baseSegment.curve * basePercent);
    let maxY = INTERNAL_HEIGHT;

    const drawCount = Math.min(DRAW_DISTANCE, segments.length - 1 - baseSegment.index);

    // Track previous segment fork/roundabout spread for seamless ribbon connection
    let prevSpread = baseSegment.roundabout
      ? baseSegment.roundabout.spread
      : (baseSegment.fork ? baseSegment.fork.spread : 0);

    for (let n = 0; n <= drawCount; n++) {
      const seg = segments[baseSegment.index + n];
      const segBiome = seg.biome || getBiome(seg.biomeId || biome.id);
      const rw1 = ROAD_WIDTH * (seg.roadWidthScale1 ?? seg.roadWidthScale ?? 1.0);
      const rw2 = ROAD_WIDTH * (seg.roadWidthScale2 ?? seg.roadWidthScale ?? 1.0);

      projectPoint(seg.p1, camX - x, camY, camZ, rw1, this.camPitch);
      projectPoint(seg.p2, camX - x - dx, camY, camZ, rw2, this.camPitch);

      // Near-plane clip baseSegment so the bottom-most sliver never drops or kinks
      if (seg.p1.camera.z <= CAMERA_DEPTH && seg.p2.camera.z > CAMERA_DEPTH) {
        const zNear = CAMERA_DEPTH + 1;
        const ct = (zNear - seg.p1.camera.z) / (seg.p2.camera.z - seg.p1.camera.z);
        const cxNear = lerp(seg.p1.camera.x, seg.p2.camera.x, ct);
        const cyNear = lerp(seg.p1.camera.y, seg.p2.camera.y, ct);
        const scNear = CAMERA_DEPTH / zNear;
        seg.p1.camera.x = cxNear;
        seg.p1.camera.y = cyNear;
        seg.p1.camera.z = zNear;
        seg.p1.screen.scale = scNear;
        seg.p1.screen.x = HALF_W + scNear * cxNear * HALF_W;
        const nyf = HALF_H - scNear * cyNear * HALF_H;
        seg.p1.screen.yf = nyf;
        seg.p1.screen.y = Math.round(nyf);
        seg.p1.screen.w = scNear * ROAD_WIDTH * HALF_W;
      }

      x += dx;
      dx += seg.curve;

      seg.clip = maxY;

      const curSpread = seg.roundabout
        ? seg.roundabout.spread
        : (seg.fork ? seg.fork.spread : 0);
      const spread1 = (seg.fork || seg.roundabout) ? prevSpread : 0;
      const spread2 = curSpread;
      prevSpread = spread2;

      if (
        seg.p1.camera.z <= CAMERA_DEPTH ||
        seg.p2.screen.y >= seg.p1.screen.y ||
        seg.p2.screen.y >= maxY
      ) {
        continue;
      }

      const drawY1 = Math.min(seg.p1.screen.y, maxY);
      const drawY2 = seg.p2.screen.y;
      if (drawY1 <= drawY2) continue;

      const fog = this.fogLut[n] ?? exponentialFog(n / DRAW_DISTANCE, FOG_DENSITY);

      let segFogColor = segBiome.fogColor || '#4a3560';
      if (seg.biomeId === this.activeBiomeId && smoothFade < 1) {
        segFogColor = blendedFogColor;
      } else if (seg.prevBiomeId && seg.biomeBlend !== undefined && seg.biomeBlend < 1) {
        const pB = getBiome(seg.prevBiomeId);
        segFogColor = lerpColorFast(pB.fogColor || '#4a3560', segFogColor, clamp(seg.biomeBlend, 0, 1));
      }

      this._drawSegment(
        ctx,
        seg,
        segBiome,
        drawY1,
        drawY2,
        spread1,
        spread2,
        fog,
        segFogColor,
        timeSec
      );

      maxY = Math.min(maxY, seg.p2.screen.y);
    }

    // 4. Back-to-front clipped 3D cliffs, tunnels, guardrails, 3D buildings, sprites, gantries & traffic
    const maxSegIdx = baseSegment.index + drawCount;
    for (let n = drawCount; n >= 0; n--) {
      const seg = segments[baseSegment.index + n];
      if (!seg) continue;

      const segBiome = seg.biome || getBiome(seg.biomeId || biome.id);
      const fog = this.fogLut[n] ?? exponentialFog(n / DRAW_DISTANCE, FOG_DENSITY);
      const fogAmount = 1 - fog;
      const segFogColor = (seg.biomeId === this.activeBiomeId && smoothFade < 1)
        ? blendedFogColor
        : (segBiome.fogColor || '#4a3560');

      const valid3D = seg.p1.camera.z > CAMERA_DEPTH && seg.p2.camera.z > CAMERA_DEPTH && seg.p2.screen.y < seg.p1.screen.y;
      const valid3DSide = seg.p1.camera.z > CAMERA_DEPTH && seg.p2.camera.z > CAMERA_DEPTH && seg.p2.screen.y <= seg.p1.screen.y && seg.p2.screen.y < seg.clip;

      // 3D mountain cliff/forest embankments (outside tunnels)
      if (!seg.tunnel && valid3DSide) {
        const hasCliffLeft = seg.cliffLeft !== undefined
          ? Boolean(seg.cliffLeft)
          : (segBiome.cliffSide === 'left');
        const hasCliffRight = seg.cliffRight !== undefined
          ? Boolean(seg.cliffRight)
          : (segBiome.cliffSide === 'right');

        if (hasCliffLeft) {
          const fallbackH = typeof seg.cliffLeft === 'number' ? seg.cliffLeft : (seg.cliffLeftHeight || 1.25);
          const h1 = seg.cliffLeftH1 > 0 || seg.cliffLeftH2 > 0 ? seg.cliffLeftH1 : fallbackH;
          const h2 = seg.cliffLeftH1 > 0 || seg.cliffLeftH2 > 0 ? seg.cliffLeftH2 : fallbackH;
          this._drawCliffWall(ctx, seg, segBiome, -1, h1, h2, seg.clip, fogAmount, segFogColor);
        }
        if (hasCliffRight) {
          const fallbackH = typeof seg.cliffRight === 'number' ? seg.cliffRight : (seg.cliffRightHeight || 1.25);
          const h1 = seg.cliffRightH1 > 0 || seg.cliffRightH2 > 0 ? seg.cliffRightH1 : fallbackH;
          const h2 = seg.cliffRightH1 > 0 || seg.cliffRightH2 > 0 ? seg.cliffRightH2 : fallbackH;
          this._drawCliffWall(ctx, seg, segBiome, 1, h1, h2, seg.clip, fogAmount, segFogColor);
        }
      }

      // 3D Tunnel interiors (skip full barrel rings on thin Moscow Gates triumphal arch)
      if (seg.tunnel && valid3D && seg.tunnel.style !== 'moscow_gates') {
        const cameraInsideTunnel = Boolean(baseSegment.tunnel);
        this._drawTunnelInterior(ctx, seg, seg.clip, timeSec, fogAmount, segFogColor, cameraInsideTunnel);
      }

      // 3D Perspective highway guardrails OR Irkutsk orange city pedestrian fences (outside tunnels)
      const valid3DFence = seg.p1.camera.z > CAMERA_DEPTH && seg.p2.camera.z > CAMERA_DEPTH && Math.min(seg.p1.screen.y, seg.p2.screen.y) < seg.clip;
      if (!seg.tunnel && valid3DSide) {
        const hasGuardLeft = seg.guardrailLeft !== undefined
          ? Boolean(seg.guardrailLeft)
          : (segBiome.guardrail === 'both' || segBiome.guardrail === 'left');
        const hasGuardRight = seg.guardrailRight !== undefined
          ? Boolean(seg.guardrailRight)
          : (segBiome.guardrail === 'both' || segBiome.guardrail === 'right');

        if (hasGuardLeft) {
          this._drawGuardrail(ctx, seg, -1, seg.clip, fogAmount, segFogColor);
        }
        if (hasGuardRight) {
          this._drawGuardrail(ctx, seg, 1, seg.clip, fogAmount, segFogColor);
        }
      }
      if (!seg.tunnel && valid3DFence) {
        if (seg.cityFenceLeft) {
          this._drawCityFence(ctx, segments, seg, -1, seg.clip, fogAmount, segFogColor);
        }
        if (seg.cityFenceRight) {
          this._drawCityFence(ctx, segments, seg, 1, seg.clip, fogAmount, segFogColor);
        }
        if (seg.villageFenceLeft) {
          this._drawVillageFence3D(ctx, segments, seg, -1, seg.clip, fogAmount, segFogColor);
        }
        if (seg.villageFenceRight) {
          this._drawVillageFence3D(ctx, segments, seg, 1, seg.clip, fogAmount, segFogColor);
        }
      }

      // 3D Extruded city buildings (Irkutsk khrushchevkas, wooden izbas, Bokhan 3D yurts, pagodas & stupas)
      if (seg.buildings3D && seg.buildings3D.length > 0) {
        for (let i = 0; i < seg.buildings3D.length; i++) {
          this._drawBuilding3D(ctx, segments, seg, seg.buildings3D[i], maxSegIdx, seg.clip, fogAmount, segFogColor, timeSec);
        }
      }

      // Ground-projected flat Eternal Flame 5-pointed star lying flush on the granite plaza!
      if (seg.eternalFlameGround && seg.index === seg.eternalFlameGround.nearIdx) {
        this._drawEternalFlameOnGround(ctx, segments, seg.eternalFlameGround, maxSegIdx, seg.clip, timeSec);
      }

      // Roadside sprites (with directional _L / _R wooden house support, animated flames & valley fog!)
      if (seg.sprites && seg.sprites.length > 0) {
        for (let i = 0; i < seg.sprites.length; i++) {
          this._drawSprite(ctx, seg, seg.sprites[i], seg.clip, timeSec, fogAmount, segFogColor);
        }
      }

      // Animated spinning 3D Khurde prayer wheel galleries along Bokhan Datsan boulevard!
      if (!seg.tunnel && valid3DFence && (seg.khurdeLeft || seg.khurdeRight)) {
        if (seg.khurdeLeft) {
          this._drawKhurdeGallery3D(ctx, segments, seg, -1, seg.clip, timeSec, fogAmount, segFogColor);
        }
        if (seg.khurdeRight) {
          this._drawKhurdeGallery3D(ctx, segments, seg, 1, seg.clip, timeSec, fogAmount, segFogColor);
        }
      }

      // Grand 3D Buryat-Tibetan Chinatown entrance/exit arch gate!
      if (seg.datsanGate && seg.p1.camera.z > CAMERA_DEPTH) {
        this._drawDatsanGate3D(ctx, seg, seg.clip, timeSec, fogAmount, segFogColor);
      }

      // Overhead 5-color Tibetan Buddhist prayer-flag garlands across Bokhan Datsan sanctuary!
      if (seg.prayerFlags && seg.p1.camera.z > CAMERA_DEPTH) {
        this._drawPrayerFlagsArch(ctx, seg, seg.clip, timeSec, fogAmount, segFogColor);
      }

      // Roadside collectible N2O canister pickup
      if (seg.pickup && !seg.pickup.collected) {
        this._drawRoadPickup(ctx, seg, seg.clip, timeSec);
      }

      // Crossing Babr encounter (Bokhan / taiga)
      if (seg.crossingBabr && !seg.crossingBabr.hit) {
        this._drawCrossingBabr(ctx, seg, seg.clip, timeSec);
      }

      // Traffic cars (with 3-angle directional view support)
      if (seg.cars && seg.cars.length > 0) {
        for (let i = 0; i < seg.cars.length; i++) {
          this._drawTrafficCar(ctx, seg, seg.cars[i], player, seg.clip, timeSec);
        }
      }

      // Tunnel entrance rock/stone portal facade & exit collar (no exit collar on Moscow Gates!)
      if (seg.tunnel && seg.tunnel.entrance) {
        this._drawTunnelPortal(ctx, seg, seg.clip, fogAmount, segFogColor);
      } else if (seg.tunnel && seg.tunnel.exit && valid3D && seg.tunnel.style !== 'moscow_gates') {
        this._drawTunnelExitCollar(ctx, seg, seg.clip, fogAmount, segFogColor);
      }

      // Highway gantry sign for approaching Y-fork
      if (seg.fork && seg.fork.isGantry) {
        this._drawForkGantry(ctx, seg, seg.clip, timeSec);
      }

      // Checkered finish arch if marked
      if (seg.isFinish) {
        this._drawFinishArch(ctx, seg, seg.clip, timeSec);
      }
    }

    // 4b. Draw active overlapping 3D buildings that started behind baseSegment.index
    //     so long facades (e.g. Grey House wings) glide smoothly off the screen edge!
    for (let back = 26; back >= 1; back--) {
      const prevIdx = baseSegment.index - back;
      if (prevIdx < 0) continue;
      const prevSeg = segments[prevIdx];
      if (!prevSeg || !prevSeg.buildings3D || prevSeg.buildings3D.length === 0) continue;
      for (let i = 0; i < prevSeg.buildings3D.length; i++) {
        const b = prevSeg.buildings3D[i];
        if (!b || prevIdx + (b.span || 5) <= baseSegment.index) continue;
        this._drawBuilding3D(ctx, segments, prevSeg, b, maxSegIdx, INTERNAL_HEIGHT, 0, blendedFogColor, timeSec);
      }
    }

    // 5. Dual warm headlight beams when inside a tunnel
    const aheadSeg = road.findSegment(player.z + PLAYER_Z + SEGMENT_LENGTH * 3);
    if (playerSegment.tunnel || (aheadSeg && aheadSeg.tunnel)) {
      const intensity = playerSegment.tunnel ? 1.0 : 0.45;
      this._drawHeadlightBeams(ctx, player, intensity, timeSec);
    }

    // 6. Ambient weather (snow)
    if (biome.weather === 'snow') {
      this._drawSnowWeather(ctx, player, timeSec);
    }

    // 7. Nitro radial speed lines (behind player car edges)
    if (player.nitroActive) {
      this._drawSpeedLines(ctx, player, timeSec);
    }

    // 8. Player particles behind/around CR-V
    this._drawParticles(ctx, player);

    // 9. Player Deep Violet Pearl Honda CR-V III (with hill/crest roof-view pitch state)
    const lookAheadSeg = segments[Math.min(segments.length - 1, playerSegment.index + 6)];
    const aheadSlope = lookAheadSeg
      ? (lookAheadSeg.p2.world.y - lookAheadSeg.p1.world.y) / SEGMENT_LENGTH
      : targetSlope;
    this._drawPlayerCar(ctx, player, timeSec, targetSlope, aheadSlope);

    ctx.restore();
  }

  _getHorizonY() {
    // Synchronized strictly with camera slope pitch (OutRunners crest/valley framing, zero gaps)
    const raw = HALF_H + INTERNAL_HEIGHT * 0.022 + this.camPitch * CAMERA_DEPTH * HALF_H;
    return clamp(Math.round(raw), Math.round(INTERNAL_HEIGHT * 0.16), Math.round(INTERNAL_HEIGHT * 0.78));
  }

  _drawSky(ctx, biome, prevBiome, smoothFade, timeSec) {
    const horizonY = this._getHorizonY();
    const skyH = Math.max(Math.round(INTERNAL_HEIGHT * 0.16), Math.min(INTERNAL_HEIGHT, horizonY + Math.round(INTERNAL_HEIGHT * 0.068)));
    const curCols = biome.sky || ['#1a1040', '#5a2b7a', '#ff7b54'];
    const prevCols = prevBiome.sky || curCols;

    const c0 = smoothFade < 1 ? lerpColor(prevCols[0], curCols[0], smoothFade) : curCols[0];
    const c1 = smoothFade < 1 ? lerpColor(prevCols[1] || prevCols[0], curCols[1] || curCols[0], smoothFade) : (curCols[1] || curCols[0]);
    const c2 = smoothFade < 1 ? lerpColor(prevCols[2] || prevCols[1] || prevCols[0], curCols[2] || curCols[1] || curCols[0], smoothFade) : (curCols[2] || curCols[1] || curCols[0]);

    const grad = ctx.createLinearGradient(0, 0, 0, skyH);
    grad.addColorStop(0, c0);
    grad.addColorStop(0.55, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);

    // Animated twinkling stars for retrowave & vaporwave (cross-faded smoothly)
    const curStars = biome.weather === 'stars';
    const prevStars = prevBiome.weather === 'stars';
    if (curStars || prevStars) {
      const starAlpha = (curStars && prevStars) ? 1 : (curStars ? smoothFade : 1 - smoothFade);
      const starBiome = curStars ? biome : prevBiome;
      const shiftX = this.skyOffset * INTERNAL_WIDTH * 1.4;
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const sx = ((s.x * INTERNAL_WIDTH - shiftX) % INTERNAL_WIDTH + INTERNAL_WIDTH) % INTERNAL_WIDTH;
        const sy = s.y * skyH;
        const twinkle = 0.45 + 0.55 * Math.sin(timeSec * s.speed + s.phase);
        if (twinkle < 0.25) continue;

        ctx.globalAlpha = twinkle * starAlpha;
        if (starBiome.horizonType === 'vaporwave') {
          ctx.fillStyle = s.tint > 0.65 ? '#ff9de8' : s.tint > 0.3 ? '#9bf6ff' : '#ffffff';
        } else {
          ctx.fillStyle = s.tint > 0.6 ? '#ff79c6' : s.tint > 0.3 ? '#8be9fd' : '#fff7d6';
        }
        const sr = Math.max(1, Math.round(s.r));
        ctx.fillRect(Math.round(sx), Math.round(sy), sr, sr);
        if (s.isBig && twinkle > 0.85) {
          const sp = Math.round(1 * RES_SCALE);
          const sl = Math.round(4 * RES_SCALE);
          ctx.fillRect(Math.round(sx) - sp, Math.round(sy), sl, Math.max(1, sp));
          ctx.fillRect(Math.round(sx), Math.round(sy) - sp, Math.max(1, sp), sl);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  _drawHorizon(ctx, biome, prevBiome, smoothFade, timeSec) {
    const horizonY = this._getHorizonY();

    if (smoothFade < 0.999 && prevBiome.id !== biome.id) {
      this._drawHorizonForBiome(ctx, prevBiome, horizonY, timeSec);
      ctx.save();
      ctx.globalAlpha = smoothFade;
      this._drawHorizonForBiome(ctx, biome, horizonY, timeSec);
      ctx.restore();
    } else {
      this._drawHorizonForBiome(ctx, biome, horizonY, timeSec);
    }
  }

  _drawHorizonForBiome(ctx, biome, horizonY, timeSec) {
    const type = biome.horizonType || 'taiga';
    if (type === 'city') {
      this._drawIrkutskHorizon(ctx, horizonY, biome, timeSec);
    } else if (type === 'taiga' || type === 'mountains') {
      this._drawMountainTaigaHorizon(ctx, horizonY, biome, type === 'mountains', timeSec);
    } else if (type === 'steppe') {
      this._drawSteppeHorizon(ctx, horizonY, biome, timeSec);
    } else if (type === 'baikal' || type === 'ice') {
      this._drawBaikalHorizon(ctx, horizonY, biome, type === 'ice', timeSec);
    } else if (type === 'retrowave') {
      this._drawRetrowaveHorizon(ctx, horizonY, timeSec);
    } else if (type === 'vaporwave') {
      this._drawVaporwaveHorizon(ctx, horizonY, timeSec);
    } else {
      this._drawMountainTaigaHorizon(ctx, horizonY, biome, false, timeSec);
    }
  }

  _wrapOffset(mult) {
    return ((this.skyOffset * INTERNAL_WIDTH * mult) % INTERNAL_WIDTH + INTERNAL_WIDTH) % INTERNAL_WIDTH;
  }

  _wrapPos(baseX, mult, margin) {
    const span = INTERNAL_WIDTH + margin * 2;
    return (((baseX + margin - this.skyOffset * INTERNAL_WIDTH * mult) % span) + span) % span - margin;
  }

  _drawIrkutskHorizon(ctx, hY, biome, timeSec) {
    // Warm golden Siberian sun glow behind real Irkutsk landmarks panorama
    const sunR = Math.round(INTERNAL_WIDTH * 0.15);
    const sunX = Math.round(this._wrapPos(INTERNAL_WIDTH * 0.72, 0.08, sunR));
    const sunY = hY - Math.round(INTERNAL_HEIGHT * 0.17);
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR);
    sunGrad.addColorStop(0, '#fff7cf');
    sunGrad.addColorStop(0.32, 'rgba(255, 206, 134, 0.56)');
    sunGrad.addColorStop(0.68, 'rgba(255, 152, 110, 0.20)');
    sunGrad.addColorStop(1, 'rgba(255, 140, 100, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

    // Subtle atmospheric dusk haze layer behind skyline
    const skyImg = this.atlas && this.atlas.irkutskSkyline && this.atlas.irkutskSkyline.loaded
      ? this.atlas.irkutskSkyline.canvas
      : null;

    const gesFade = this.activeBiomeId === 'irkutsk' ? clamp(this.gesBlend || 0, 0, 1) : 0;
    if (skyImg && gesFade < 0.99) {
      // Render seamless 16-bit pixel-art Irkutsk landmarks panorama (fades smoothly out when crossing GES Dam!)
      const tileW = INTERNAL_WIDTH;
      const tileH = Math.round(tileW * (skyImg.height / skyImg.width));
      const off = Math.round(this._wrapOffset(0.38));
      const drawY = hY - tileH + Math.round(tileH * 0.08);
      ctx.save();
      ctx.globalAlpha = 1 - gesFade * 0.92;
      ctx.imageSmoothingEnabled = false;
      for (let rep = -1; rep <= 1; rep++) {
        const dx = Math.round(rep * tileW - off);
        if (dx + tileW < 0 || dx > INTERNAL_WIDTH) continue;
        ctx.drawImage(skyImg, dx, drawY, tileW, tileH);
      }
      // Subtle twinkling red aviation beacon near TV tower area
      if (Math.sin(timeSec * 3.8) > 0.25) {
        const bx = Math.round((tileW * 0.722 - off + tileW * 2) % tileW);
        ctx.fillStyle = '#ff4b5c';
        ctx.fillRect(bx, drawY + Math.round(tileH * 0.045), 2, 2);
      }
      ctx.restore();
    } else if (!skyImg) {
      // Minimal atmospheric placeholder while PNG loads (first few milliseconds)
      const offFar = Math.round(this._wrapOffset(0.22));
      ctx.fillStyle = '#6f7c9e';
      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * INTERNAL_WIDTH - offFar;
        ctx.beginPath();
        ctx.moveTo(bx, hY + 8);
        for (let i = 0; i <= 16; i++) {
          ctx.lineTo(bx + (i / 16) * INTERNAL_WIDTH, hY - 18 - Math.sin((i / 16) * Math.PI * 2) * 14);
        }
        ctx.lineTo(bx + INTERNAL_WIDTH, hY + 8);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Dedicated Irkutsk GES Hydroelectric Dam horizon: misty reservoir + low distant pine hills (no cathedrals!)
    if (gesFade > 0.01) {
      ctx.save();
      ctx.globalAlpha = gesFade;
      const offDam = this._wrapOffset(0.24);
      // Distant pale blue-green forested hills across Angara valley
      ctx.fillStyle = '#4e6770';
      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * INTERNAL_WIDTH - offDam;
        ctx.beginPath();
        ctx.moveTo(bx, hY + 12);
        for (let px = 0; px <= INTERNAL_WIDTH; px += 20) {
          const hh = 26 + Math.sin(px * 0.008 + 0.8) * 18 + Math.cos(px * 0.021) * 9;
          ctx.lineTo(bx + px, hY - hh);
        }
        ctx.lineTo(bx + INTERNAL_WIDTH, hY + 12);
        ctx.closePath();
        ctx.fill();
      }
      // Closer low conifer ridge along far right bank
      ctx.fillStyle = '#334a46';
      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * INTERNAL_WIDTH - this._wrapOffset(0.36);
        ctx.beginPath();
        ctx.moveTo(bx, hY + 14);
        for (let px = 0; px <= INTERNAL_WIDTH; px += 16) {
          const hh = 12 + Math.sin(px * 0.015 + 2.1) * 10 + (px > INTERNAL_WIDTH * 0.48 ? 14 : 0);
          ctx.lineTo(bx + px, hY - hh);
        }
        ctx.lineTo(bx + INTERNAL_WIDTH, hY + 14);
        ctx.closePath();
        ctx.fill();
      }
      // Dense rolling morning mist hovering over the left Irkutsk Reservoir (matching real GES photo!)
      const mistGrad = ctx.createLinearGradient(0, hY - 56, INTERNAL_WIDTH * 0.65, hY + 16);
      mistGrad.addColorStop(0, 'rgba(235, 244, 250, 0.86)');
      mistGrad.addColorStop(0.55, 'rgba(214, 232, 242, 0.48)');
      mistGrad.addColorStop(1, 'rgba(214, 232, 242, 0)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, hY - 56, Math.round(INTERNAL_WIDTH * 0.68), 72);
      // Distant subtle power-line pylon silhouettes on right bank
      ctx.fillStyle = '#2d3b42';
      for (const frac of [0.64, 0.78, 0.90]) {
        const tx = Math.round(((frac * INTERNAL_WIDTH - offDam) % INTERNAL_WIDTH + INTERNAL_WIDTH) % INTERNAL_WIDTH);
        ctx.fillRect(tx, hY - 46, 2, 42);
        ctx.fillRect(tx - 8, hY - 38, 18, 2);
        ctx.fillRect(tx - 6, hY - 28, 14, 2);
      }
      ctx.restore();
    }

    // Soft golden mist band blending riverbank smoothly into the road horizon
    ctx.fillStyle = biome.fogColor || '#d9b18e';
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, hY - 5, INTERNAL_WIDTH, 14);
    ctx.globalAlpha = 1;
  }

  _drawMountainTaigaHorizon(ctx, hY, biome, alpine, timeSec) {
    // Use matching 16-bit illustrated Siberian taiga panorama for non-alpine taiga!
    if (!alpine) {
      const taigaImg = this.atlas && this.atlas.taigaSkyline && this.atlas.taigaSkyline.loaded
        ? this.atlas.taigaSkyline.canvas
        : null;
      if (taigaImg) {
        // Warm golden-hour sun glow behind forested taiga ridges
        const sunR = Math.round(INTERNAL_WIDTH * 0.14);
        const sunX = Math.round(this._wrapPos(INTERNAL_WIDTH * 0.28, 0.07, sunR));
        const sunY = hY - Math.round(INTERNAL_HEIGHT * 0.155);
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR);
        sunGlow.addColorStop(0, '#fff5cc');
        sunGlow.addColorStop(0.36, 'rgba(255, 206, 132, 0.44)');
        sunGlow.addColorStop(1, 'rgba(255, 190, 120, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

        const tileW = INTERNAL_WIDTH;
        const tileH = Math.round(tileW * (taigaImg.height / taigaImg.width));
        const off = Math.round(this._wrapOffset(0.34));
        const drawY = hY - tileH + Math.round(tileH * 0.10);
        ctx.imageSmoothingEnabled = false;
        for (let rep = -1; rep <= 1; rep++) {
          const dx = Math.round(rep * tileW - off);
          if (dx + tileW < 0 || dx > INTERNAL_WIDTH) continue;
          ctx.drawImage(taigaImg, dx, drawY, tileW, tileH);
        }

        // Soft valley mist blending taiga horizon smoothly into road distance
        const mistDrift = Math.sin(timeSec * 0.35) * 4;
        const mist = ctx.createLinearGradient(0, hY - Math.round(tileH * 0.26), 0, hY + 8);
        mist.addColorStop(0, 'rgba(216, 224, 198, 0)');
        mist.addColorStop(1, biome.fogColor || 'rgba(182, 202, 178, 0.42)');
        ctx.save();
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = mist;
        ctx.fillRect(0, Math.round(hY - tileH * 0.26 + mistDrift * 0.2), INTERNAL_WIDTH, Math.round(tileH * 0.26 + 8));
        ctx.restore();
        return;
      }
    }

    // 4 deep atmospheric parallax layers; towering peaks up to 40% of screen height in serpentine!
    const maxPeakH = INTERNAL_HEIGHT * (alpine ? 0.40 : 0.24);
    const midPeakH = INTERNAL_HEIGHT * (alpine ? 0.25 : 0.16);

    // Layer 1: Towering distant snow-streaked alpine peaks
    const off1 = this._wrapOffset(0.16);
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off1;
      const peakCount = alpine ? 7 : 9;
      const step = INTERNAL_WIDTH / peakCount;

      for (let i = 0; i < peakCount; i++) {
        const px = bx + i * step;
        const apexX = px + step * (0.42 + hash1(i * 3.1 + (alpine ? 2 : 8)) * 0.2);
        const h = maxPeakH * (0.52 + hash1(i * 4.7 + (alpine ? 1 : 9)) * 0.48);
        const apexY = hY - h;

        // Shadowed left mountain face
        ctx.fillStyle = alpine ? '#3b4e6b' : '#2f494c';
        ctx.beginPath();
        ctx.moveTo(px - step * 0.18, hY + 12);
        ctx.lineTo(apexX, apexY);
        ctx.lineTo(apexX + step * 0.08, hY + 12);
        ctx.closePath();
        ctx.fill();

        // Sunlit right mountain face
        ctx.fillStyle = alpine ? '#5a7396' : '#406062';
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(px + step * 1.18, hY + 12);
        ctx.lineTo(apexX + step * 0.08, hY + 12);
        ctx.closePath();
        ctx.fill();

        // Snow-streaked alpine ridges & sunlit cap
        if (alpine || h > maxPeakH * 0.72) {
          const capH = h * (alpine ? 0.42 : 0.26);
          ctx.fillStyle = alpine ? '#d8e7f8' : '#cce0e8';
          ctx.beginPath();
          ctx.moveTo(apexX, apexY);
          ctx.lineTo(apexX + step * 0.24, apexY + capH);
          ctx.lineTo(apexX + step * 0.06, apexY + capH * 0.68);
          ctx.lineTo(apexX - step * 0.04, apexY + capH * 0.92);
          ctx.lineTo(apexX - step * 0.18, apexY + capH * 0.75);
          ctx.closePath();
          ctx.fill();

          // Shaded snow streak down left face
          ctx.fillStyle = alpine ? '#9bb8d6' : '#8fb0bc';
          ctx.beginPath();
          ctx.moveTo(apexX, apexY);
          ctx.lineTo(apexX - step * 0.12, apexY + capH * 0.75);
          ctx.lineTo(apexX - step * 0.28, apexY + capH * 1.18);
          ctx.lineTo(apexX - step * 0.06, apexY + capH * 0.86);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Atmospheric valley mist band 1 between far peaks & mid massif
    const mistDrift = Math.sin(timeSec * 0.35) * 6;
    const mist1 = ctx.createLinearGradient(0, hY - maxPeakH * 0.38, 0, hY + 6);
    mist1.addColorStop(0, 'rgba(205, 224, 244, 0)');
    mist1.addColorStop(0.55, alpine ? 'rgba(182, 208, 232, 0.30)' : 'rgba(164, 198, 192, 0.26)');
    mist1.addColorStop(1, 'rgba(182, 208, 232, 0)');
    ctx.fillStyle = mist1;
    ctx.fillRect(0, Math.round(hY - maxPeakH * 0.38 + mistDrift * 0.3), INTERNAL_WIDTH, Math.round(maxPeakH * 0.42));

    // Layer 2: Mid jagged granite/slate mountain massif (periodic seamless wrap)
    const off2 = Math.round(this._wrapOffset(0.36));
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off2;
      ctx.fillStyle = alpine ? '#283f4d' : '#244038';
      ctx.beginPath();
      ctx.moveTo(bx, hY + 14);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const wi = i % steps;
        const px = Math.round(bx + (i / steps) * INTERNAL_WIDTH);
        const h = midPeakH * (0.45 + 0.35 * Math.sin((wi / steps) * Math.PI * 2 + 1.1) + 0.32 * hash1(wi * 5.7 + 4));
        ctx.lineTo(px, Math.round(hY - h));
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 14);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle valley mist band 2 hugging forested foothills
    ctx.fillStyle = alpine ? 'rgba(165, 198, 214, 0.18)' : 'rgba(148, 186, 174, 0.16)';
    ctx.fillRect(0, Math.round(hY - INTERNAL_HEIGHT * 0.08), INTERNAL_WIDTH, Math.round(INTERNAL_HEIGHT * 0.08));

    // Layer 3: Dense forested foothills (periodic seamless wrap)
    const off3 = Math.round(this._wrapOffset(0.58));
    ctx.fillStyle = alpine ? '#1c332e' : '#183328';
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off3;
      ctx.beginPath();
      ctx.moveTo(bx, hY + 16);
      const fSteps = 40;
      for (let i = 0; i <= fSteps; i++) {
        const wi = i % fSteps;
        const px = Math.round(bx + (i / fSteps) * INTERNAL_WIDTH);
        const ridge = INTERNAL_HEIGHT * 0.065 + Math.sin((wi / fSteps) * Math.PI * 4) * INTERNAL_HEIGHT * 0.036 + hash1(wi * 0.37) * 7;
        ctx.lineTo(px, Math.round(hY - ridge));
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 16);
      ctx.closePath();
      ctx.fill();
    }

    // Layer 4: Foreground sawtooth Siberian pine/larch treeline (periodic seamless wrap)
    const off4 = Math.round(this._wrapOffset(0.92));
    ctx.fillStyle = '#0f241c';
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off4;
      ctx.beginPath();
      ctx.moveTo(bx, hY + 18);
      const tSteps = 80;
      for (let i = 0; i <= tSteps; i++) {
        const wi = i % tSteps;
        const px = Math.round(bx + (i / tSteps) * INTERNAL_WIDTH);
        const treeH = INTERNAL_HEIGHT * 0.028 + (wi % 2 === 0 ? INTERNAL_HEIGHT * 0.044 : INTERNAL_HEIGHT * 0.015) + hash1(wi * 1.13) * 9;
        ctx.lineTo(px, Math.round(hY - treeH));
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 18);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawSteppeHorizon(ctx, hY, biome, timeSec) {
    // Distant blue Baikal water strip shimmering beneath Olkhon hills
    ctx.fillStyle = '#2b76a8';
    ctx.fillRect(0, hY - 8, INTERNAL_WIDTH, 20);
    ctx.fillStyle = '#73c6ea';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * (INTERNAL_WIDTH / 16) + timeSec * 14) % (INTERNAL_WIDTH + 32)) - 16;
      ctx.fillRect(Math.round(sx), hY - 4 + (i % 3) * 3, 18, 1);
    }

    // Prefer illustrated 16-bit Olkhon Shaman Rock (Burkhan Cape) panorama when loaded!
    const olkhonImg = this.atlas && this.atlas.olkhonSkyline && this.atlas.olkhonSkyline.loaded
      ? this.atlas.olkhonSkyline.canvas
      : null;
    if (olkhonImg) {
      const sunR = Math.round(INTERNAL_WIDTH * 0.14);
      const sunX = Math.round(this._wrapPos(INTERNAL_WIDTH * 0.56, 0.08, sunR));
      const sunY = hY - Math.round(INTERNAL_HEIGHT * 0.17);
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR);
      sunGrad.addColorStop(0, '#fff7cf');
      sunGrad.addColorStop(0.36, 'rgba(255, 214, 140, 0.50)');
      sunGrad.addColorStop(1, 'rgba(255, 190, 120, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

      const tileW = INTERNAL_WIDTH;
      const tileH = Math.round(tileW * (olkhonImg.height / olkhonImg.width));
      const off = Math.round(this._wrapOffset(0.32));
      const drawY = hY - tileH + Math.round(tileH * 0.10);
      ctx.imageSmoothingEnabled = false;
      for (let rep = -1; rep <= 1; rep++) {
        const dx = Math.round(rep * tileW - off);
        if (dx + tileW < 0 || dx > INTERNAL_WIDTH) continue;
        ctx.drawImage(olkhonImg, dx, drawY, tileW, tileH);
      }
      return;
    }

    // Far pale shore mountains across the Small Sea (fallback while PNG loads)
    const off1 = this._wrapOffset(0.24);
    ctx.fillStyle = '#7b87a8';
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off1;
      ctx.beginPath();
      ctx.moveTo(bx, hY - 6);
      for (let px = 0; px <= INTERNAL_WIDTH; px += 24) {
        const h = INTERNAL_HEIGHT * 0.06 + Math.sin(px * 0.015 + 1.2) * INTERNAL_HEIGHT * 0.055 + hash1(px * 0.7) * 12;
        ctx.lineTo(bx + px, hY - 6 - h);
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY - 6);
      ctx.closePath();
      ctx.fill();
    }

    // Rolling golden Olkhon steppe hills
    const off2 = this._wrapOffset(0.58);
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off2;
      ctx.fillStyle = '#b98f4a';
      ctx.beginPath();
      ctx.moveTo(bx, hY + 18);
      for (let px = 0; px <= INTERNAL_WIDTH; px += 16) {
        const h = INTERNAL_HEIGHT * 0.05 + Math.sin(px * 0.012) * INTERNAL_HEIGHT * 0.04 + Math.cos(px * 0.028) * 6;
        ctx.lineTo(bx + px, hY - h);
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d4aa5f';
      ctx.beginPath();
      ctx.moveTo(bx, hY + 18);
      for (let px = 0; px <= INTERNAL_WIDTH; px += 16) {
        const h = INTERNAL_HEIGHT * 0.025 + Math.sin(px * 0.018 + 2.4) * INTERNAL_HEIGHT * 0.022;
        ctx.lineTo(bx + px, hY - h);
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 18);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawBaikalHorizon(ctx, hY, biome, isIce, timeSec) {
    const S = INTERNAL_WIDTH / 640;
    const shoreY = hY - Math.round(6 * S);

    // Low Siberian sun reflecting across Lake Baikal
    const sunR = Math.round(INTERNAL_WIDTH * 0.11);
    const sunX = Math.round(this._wrapPos(INTERNAL_WIDTH * 0.62, 0.08, sunR));
    const sunY = hY - Math.round(INTERNAL_HEIGHT * 0.165);
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR);
    sunGlow.addColorStop(0, isIce ? '#f4fbff' : '#fff7cf');
    sunGlow.addColorStop(0.38, isIce ? 'rgba(176, 232, 255, 0.50)' : 'rgba(255, 214, 148, 0.44)');
    sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

    // Layer 1: Illustrated Khamar-Daban panorama (falls back to layered procedural peaks while loading)
    const baikalImg = this.atlas && this.atlas.baikalSkyline && this.atlas.baikalSkyline.loaded
      ? this.atlas.baikalSkyline.canvas
      : null;
    const off1 = Math.round(this._wrapOffset(0.19));
    const maxH = INTERNAL_HEIGHT * (isIce ? 0.29 : 0.33);
    const peakCount = 10;
    const step = INTERNAL_WIDTH / peakCount;

    if (baikalImg) {
      const tileW = INTERNAL_WIDTH;
      const tileH = Math.round(tileW * (baikalImg.height / baikalImg.width));
      const drawY = shoreY - tileH + Math.round(tileH * 0.05);
      ctx.imageSmoothingEnabled = false;
      for (let rep = -1; rep <= 1; rep++) {
        const dx = Math.round(rep * tileW - off1);
        if (dx + tileW < 0 || dx > INTERNAL_WIDTH) continue;
        ctx.drawImage(baikalImg, dx, drawY, tileW, tileH);
      }
      if (isIce) {
        // Subtle crisp winter-blue tint uniting the painted shore with frozen Baikal ice
        ctx.fillStyle = 'rgba(182, 224, 250, 0.22)';
        ctx.fillRect(0, drawY, INTERNAL_WIDTH, shoreY - drawY + 2);
      }
      // Soft atmospheric mist hugging far shoreline
      const mist = ctx.createLinearGradient(0, shoreY - Math.round(tileH * 0.22), 0, shoreY + 2);
      mist.addColorStop(0, 'rgba(206, 234, 252, 0)');
      mist.addColorStop(1, isIce ? 'rgba(222, 242, 255, 0.40)' : 'rgba(220, 228, 232, 0.28)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, Math.round(shoreY - tileH * 0.22), INTERNAL_WIDTH, Math.round(tileH * 0.22 + 2));
    } else {
      const shadeGrad = ctx.createLinearGradient(0, shoreY - maxH, 0, shoreY);
      shadeGrad.addColorStop(0, isIce ? '#6086ab' : '#3a5d85');
      shadeGrad.addColorStop(0.58, isIce ? '#4a6c90' : '#2c4a6b');
      shadeGrad.addColorStop(1, isIce ? '#3a5875' : '#23404f');

      const litGrad = ctx.createLinearGradient(0, shoreY - maxH, 0, shoreY);
      litGrad.addColorStop(0, isIce ? '#8bb4d6' : '#6389b3');
      litGrad.addColorStop(0.6, isIce ? '#698fb3' : '#43688a');
      litGrad.addColorStop(1, isIce ? '#4d6f8c' : '#2f525c');

      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * INTERNAL_WIDTH - off1;
        for (let i = 0; i < peakCount; i++) {
          const px = Math.round(bx + i * step);
          const apexX = Math.round(px + step * 0.5);
          const h = maxH * (0.44 + 0.28 * Math.sin((i / peakCount) * Math.PI * 2) + hash1(i * 5.1) * 0.36);
          const apexY = Math.round(shoreY - h);

          // Shadowed gully face
          ctx.fillStyle = shadeGrad;
          ctx.beginPath();
          ctx.moveTo(Math.round(px - step * 0.14), shoreY + 4);
          ctx.lineTo(apexX, apexY);
          ctx.lineTo(Math.round(apexX + step * 0.08), shoreY + 4);
          ctx.closePath();
          ctx.fill();

          // Sunlit slope face
          ctx.fillStyle = litGrad;
          ctx.beginPath();
          ctx.moveTo(apexX, apexY);
          ctx.lineTo(Math.round(px + step * 1.14), shoreY + 4);
          ctx.lineTo(Math.round(apexX + step * 0.08), shoreY + 4);
          ctx.closePath();
          ctx.fill();

          // Sunlit snowfields & shadowed snow gullies
          if (h > maxH * 0.44) {
            const capH = h * (isIce ? 0.52 : 0.42);
            ctx.fillStyle = isIce ? '#f4fbff' : '#ebf5ff';
            ctx.beginPath();
            ctx.moveTo(apexX, apexY);
            ctx.lineTo(Math.round(apexX + step * 0.26), Math.round(apexY + capH));
            ctx.lineTo(Math.round(apexX + step * 0.06), Math.round(apexY + capH * 0.62));
            ctx.lineTo(Math.round(apexX - step * 0.06), Math.round(apexY + capH * 0.88));
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = isIce ? '#a9cae3' : '#94b5d1';
            ctx.beginPath();
            ctx.moveTo(apexX, apexY);
            ctx.lineTo(Math.round(apexX - step * 0.06), Math.round(apexY + capH * 0.88));
            ctx.lineTo(Math.round(apexX - step * 0.24), Math.round(apexY + capH * 1.12));
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Layer 2: Soft mist band hugging the far shore
      const mist = ctx.createLinearGradient(0, shoreY - maxH * 0.28, 0, shoreY + 2);
      mist.addColorStop(0, 'rgba(206, 234, 252, 0)');
      mist.addColorStop(1, isIce ? 'rgba(222, 242, 255, 0.42)' : 'rgba(186, 224, 246, 0.34)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, Math.round(shoreY - maxH * 0.28), INTERNAL_WIDTH, Math.round(maxH * 0.28 + 2));

      // Layer 3: Forested lower slopes descending to far shore + distant rocky cape cliff
      const off2 = Math.round(this._wrapOffset(0.38));
      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * INTERNAL_WIDTH - off2;
        ctx.fillStyle = isIce ? '#5e7e99' : '#1f444a';
        ctx.beginPath();
        ctx.moveTo(bx, shoreY + 2);
        const steps = 32;
        for (let i = 0; i <= steps; i++) {
          const wi = i % steps;
          const px = Math.round(bx + (i / steps) * INTERNAL_WIDTH);
          const mh = INTERNAL_HEIGHT * 0.048 + Math.sin((wi / steps) * Math.PI * 2 + 0.8) * INTERNAL_HEIGHT * 0.036 + hash1(wi * 0.53) * 6;
          ctx.lineTo(px, Math.round(shoreY - mh));
        }
        ctx.lineTo(bx + INTERNAL_WIDTH, shoreY + 2);
        ctx.closePath();
        ctx.fill();

        // Distant rocky cape cliff jutting into the lake
        const capeX = Math.round(bx + INTERNAL_WIDTH * 0.28);
        ctx.fillStyle = isIce ? '#6f7e91' : '#52575e';
        ctx.beginPath();
        ctx.moveTo(capeX - Math.round(28 * S), shoreY + 2);
        ctx.lineTo(capeX - Math.round(14 * S), shoreY - Math.round(18 * S));
        ctx.lineTo(capeX + Math.round(10 * S), shoreY - Math.round(20 * S));
        ctx.lineTo(capeX + Math.round(22 * S), shoreY - Math.round(8 * S));
        ctx.lineTo(capeX + Math.round(28 * S), shoreY + 2);
        ctx.closePath();
        ctx.fill();
        if (isIce) {
          ctx.fillStyle = '#e8f5ff';
          ctx.fillRect(capeX - Math.round(14 * S), shoreY - Math.round(20 * S), Math.round(24 * S), 3);
        }
      }
    }

    // Layer 4: Lake Baikal expanse (deep-blue -> turquoise coast OR white-blue ice with pressure ridges)
    const waterH = Math.round((isIce ? 32 : 54) * S);
    if (isIce) {
      const iceGrad = ctx.createLinearGradient(0, shoreY, 0, shoreY + waterH);
      iceGrad.addColorStop(0, '#c2e6f7');
      iceGrad.addColorStop(0.45, '#e8f7ff');
      iceGrad.addColorStop(1, '#7bc2e6');
      ctx.fillStyle = iceGrad;
      ctx.fillRect(0, shoreY, INTERNAL_WIDTH, waterH);

      // Snowy far shoreline rim
      ctx.fillStyle = '#f5fbff';
      ctx.fillRect(0, shoreY, INTERNAL_WIDTH, 2);

      // Wind-polished clear-ice patches (glossy deep blue ovals)
      const offIce = Math.round(this._wrapOffset(0.55));
      for (let rep = -1; rep <= 1; rep++) {
        const bx = rep * INTERNAL_WIDTH - offIce;
        for (let p = 0; p < 5; p++) {
          const ix = Math.round(bx + (p + 0.3) * (INTERNAL_WIDTH / 5));
          const iy = shoreY + Math.round((5 + (p % 3) * 4) * S);
          ctx.fillStyle = 'rgba(42, 118, 168, 0.52)';
          ctx.beginPath();
          ctx.ellipse(ix, iy, Math.round(24 * S), Math.round(2.6 * S), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(235, 250, 255, 0.72)';
          ctx.fillRect(ix - Math.round(10 * S), iy - 1, Math.round(18 * S), 1);
        }

        // Ice pressure ridges (торосы)
        for (let r = 0; r < 14; r++) {
          const rx = Math.round(bx + r * (INTERNAL_WIDTH / 14) + hash1(r * 9.1) * 14);
          const ry = shoreY + Math.round((4 + (r % 3) * 4.5) * S);
          const rh = Math.round((3 + hash1(r * 4.3) * 4.5) * S);
          ctx.fillStyle = '#d4f1ff';
          ctx.beginPath();
          ctx.moveTo(rx - 4, ry);
          ctx.lineTo(rx, ry - rh);
          ctx.lineTo(rx + 4, ry);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#70b3d9';
          ctx.beginPath();
          ctx.moveTo(rx, ry - rh);
          ctx.lineTo(rx + 4, ry);
          ctx.lineTo(rx + 1, ry);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      const waterGrad = ctx.createLinearGradient(0, shoreY, 0, INTERNAL_HEIGHT);
      waterGrad.addColorStop(0, '#0f5285');
      waterGrad.addColorStop(0.28, '#197cb0');
      waterGrad.addColorStop(1, '#2ca8c4');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, shoreY, INTERNAL_WIDTH, Math.max(waterH, INTERNAL_HEIGHT - shoreY));

      // Faint mirrored Khamar-Daban mountain reflection with horizontal slice jitter
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#1b3d5c';
      for (let sy = 0; sy < waterH - 4; sy += 2) {
        const jitter = Math.round(Math.sin(sy * 0.7 + timeSec * 3.1) * 3);
        const spanFrac = Math.max(0, 1 - sy / (waterH - 2));
        for (let rep = -1; rep <= 1; rep++) {
          const bx = rep * INTERNAL_WIDTH - off1;
          for (let i = 0; i < peakCount; i++) {
            const px = Math.round(bx + (i + 0.5) * step + jitter);
            const h = 0.44 + 0.28 * Math.sin((i / peakCount) * Math.PI * 2) + hash1(i * 5.1) * 0.36;
            const rw = Math.round(step * 0.55 * h * spanFrac);
            if (rw > 2 && px + rw > 0 && px - rw < INTERNAL_WIDTH) {
              ctx.fillRect(px - rw, shoreY + sy, rw * 2, 2);
            }
          }
        }
      }
      ctx.restore();

      // Animated sun-glitter path beneath sunX
      for (let sy = 1; sy < waterH; sy += 2) {
        const spread = 8 + sy * 1.4;
        const shift = Math.sin(timeSec * 4.5 + sy * 0.9) * (3 + sy * 0.35);
        ctx.fillStyle = sy % 4 === 1 ? 'rgba(255, 246, 198, 0.78)' : 'rgba(170, 238, 255, 0.52)';
        const gw = Math.round((8 + hash1(sy * 3.7 + Math.floor(timeSec * 6)) * spread) * S);
        ctx.fillRect(Math.round(sunX + shift - gw * 0.5), shoreY + sy, gw, 1);
      }

      // Scattered lake ripple sparkles
      ctx.fillStyle = 'rgba(162, 236, 255, 0.55)';
      for (let i = 0; i < 22; i++) {
        const sx = ((i * (INTERNAL_WIDTH / 15) + timeSec * 16) % (INTERNAL_WIDTH + 28)) - 14;
        ctx.fillRect(Math.round(sx), shoreY + 2 + (i % 4) * 4, Math.round(14 * S), 1);
      }
    }
  }

  _drawRetrowaveHorizon(ctx, hY, timeSec) {
    // Giant horizontal-sliced neon retrowave sun (#ffe84d -> #ff1a75)
    const sunR = Math.round(INTERNAL_HEIGHT * 0.21);
    const sunX = Math.round(this._wrapPos(HALF_W, 0.10, sunR * 2));
    const sunY = hY - Math.round(INTERNAL_HEIGHT * 0.12);

    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.65, sunX, sunY, sunR * 1.9);
    halo.addColorStop(0, 'rgba(255, 26, 117, 0.55)');
    halo.addColorStop(0.55, 'rgba(138, 43, 226, 0.25)');
    halo.addColorStop(1, 'rgba(20, 0, 48, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - sunR * 2, sunY - sunR * 2, sunR * 4, sunR * 4);

    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();

    const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    sunGrad.addColorStop(0, '#ffe84d');
    sunGrad.addColorStop(0.42, '#ff8b3d');
    sunGrad.addColorStop(0.75, '#ff1a75');
    sunGrad.addColorStop(1, '#a0006d');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

    const drift = (timeSec * 4) % 9;
    ctx.fillStyle = '#18052e';
    for (let i = 0; i < 8; i++) {
      const sy = sunY + 4 + i * (sunR * 0.13) - drift * 0.4;
      const sliceH = 1.5 + i * 1.1;
      ctx.fillRect(sunX - sunR, Math.round(sy), sunR * 2, Math.round(sliceH));
    }
    ctx.restore();

    // Glowing purple wireframe mountain silhouettes
    const off = this._wrapOffset(0.45);
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off;
      const pts = [];
      const count = 16;
      const step = INTERNAL_WIDTH / count;
      for (let i = 0; i <= count; i++) {
        const px = bx + i * step;
        const py = hY - 6 - (i % 2 === 0 ? INTERNAL_HEIGHT * 0.055 : INTERNAL_HEIGHT * 0.14 + hash1(i * 6.3) * INTERNAL_HEIGHT * 0.10);
        pts.push({ x: px, y: py });
      }

      ctx.fillStyle = '#130428';
      ctx.beginPath();
      ctx.moveTo(bx, hY + 12);
      for (let i = 0; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(182, 42, 255, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i].x + (i % 2 === 0 ? 10 : -12), hY + 4);
      }
      ctx.stroke();

      ctx.strokeStyle = '#ff2ec4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#ff44cc';
    ctx.fillRect(0, hY - 1, INTERNAL_WIDTH, 2);
  }

  _drawVaporwaveHorizon(ctx, hY, timeSec) {
    // Glowing striped vaporwave sun halo rising behind the Greek statue head
    const sunR = Math.round(INTERNAL_HEIGHT * 0.255);
    const sunX = Math.round(this._wrapPos(HALF_W, 0.075, INTERNAL_WIDTH * 0.32));
    const sunY = hY - Math.round(INTERNAL_HEIGHT * 0.15);

    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.1);
    halo.addColorStop(0, 'rgba(255, 198, 232, 0.6)');
    halo.addColorStop(0.5, 'rgba(255, 110, 199, 0.25)');
    halo.addColorStop(1, 'rgba(120, 60, 190, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - sunR * 2.2, sunY - sunR * 2.2, sunR * 4.4, sunR * 4.4);

    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();

    const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    sunGrad.addColorStop(0, '#fff4b8');
    sunGrad.addColorStop(0.35, '#ff9de2');
    sunGrad.addColorStop(0.7, '#b56bff');
    sunGrad.addColorStop(1, '#58e2ff');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

    ctx.fillStyle = '#3b1f63';
    const drift = (timeSec * 2.5) % 9;
    for (let i = 0; i < 6; i++) {
      const sy = sunY + 6 + i * (sunR * 0.14) - drift * 0.3;
      ctx.fillRect(sunX - sunR, Math.round(sy), sunR * 2, Math.round(1.5 + i * 1.0));
    }
    ctx.restore();

    // Distant pastel lavender mountain silhouette on far sides
    const off = this._wrapOffset(0.3);
    ctx.fillStyle = '#5c3c82';
    for (let rep = -1; rep <= 1; rep++) {
      const bx = rep * INTERNAL_WIDTH - off;
      ctx.beginPath();
      ctx.moveTo(bx, hY + 14);
      for (let px = 0; px <= INTERNAL_WIDTH; px += 24) {
        const mh = INTERNAL_HEIGHT * 0.035 + Math.sin(px * 0.016 + 0.5) * INTERNAL_HEIGHT * 0.042 + hash1(px * 1.1) * 12;
        ctx.lineTo(bx + px, hY - mh);
      }
      ctx.lineTo(bx + INTERNAL_WIDTH, hY + 14);
      ctx.closePath();
      ctx.fill();
    }

    // Shimmering vaporwave sunset sea band along & below horizon (extends to bottom so semi-transparent water never leaks sky)
    const seaGrad = ctx.createLinearGradient(0, hY, 0, INTERNAL_HEIGHT);
    seaGrad.addColorStop(0, '#5a3b94');
    seaGrad.addColorStop(0.45, '#472a7d');
    seaGrad.addColorStop(1, '#311a5c');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, hY, INTERNAL_WIDTH, Math.max(0, INTERNAL_HEIGHT - hY));

    // Realistic pixelated Greco-Roman marble statue head (atlas.greekHead first!)
    // Scaled smaller, rotated +0.20 rad clockwise, chin sitting right at hY with sea reflection below
    const headCanvas = (this.atlas && this.atlas.greekHead && this.atlas.greekHead.canvas)
      ? this.atlas.greekHead.canvas
      : this.greekHead;
    if (headCanvas && headCanvas.width > 0 && headCanvas.height > 0) {
      const targetW = Math.round(INTERNAL_WIDTH * 0.46);
      const targetH = Math.round(targetW * (headCanvas.height / headCanvas.width));
      const headLoaded = Boolean(this.atlas && this.atlas.greekHead && this.atlas.greekHead.loaded);

      // Cache rotated offscreen canvas so reflection slices run at rock-solid 60 fps
      if (
        !this._rotatedHeadCanvas ||
        this._cachedHeadW !== targetW ||
        this._cachedHeadH !== targetH ||
        this._cachedHeadSrc !== headCanvas ||
        this._cachedHeadLoaded !== headLoaded
      ) {
        const pad = Math.round(Math.max(targetW, targetH) * 0.22);
        const rw = targetW + pad * 2;
        const rh = targetH + pad * 2;
        const rc = document.createElement('canvas');
        rc.width = rw;
        rc.height = rh;
        const rg = rc.getContext('2d');
        rg.imageSmoothingEnabled = false;
        rg.save();
        rg.translate(rw * 0.5, rh * 0.5);
        rg.rotate(0.20); // clockwise: crown left & higher, chin/jaw dipping down to the right
        rg.drawImage(headCanvas, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
        rg.restore();
        this._rotatedHeadCanvas = rc;
        this._cachedHeadPad = pad;
        this._cachedHeadW = targetW;
        this._cachedHeadH = targetH;
        this._cachedHeadSrc = headCanvas;
        this._cachedHeadLoaded = headLoaded;
      }

      const rc = this._rotatedHeadCanvas;
      const pad = this._cachedHeadPad || 0;
      const bob = Math.sin(timeSec * 0.8) * 1.2;
      const headCX = Math.round(this._wrapPos(HALF_W, 0.075, INTERNAL_WIDTH * 0.32));
      // Place unpadded crown nicely below top edge so jaw/chin rests cleanly at hY
      const headDrawTop = Math.round(hY - targetH * 0.72 - pad + bob);

      // Above horizon: strictly clipped at hY (no bust stump below horizon!)
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, hY);
      ctx.clip();
      ctx.drawImage(rc, Math.round(headCX - rc.width * 0.5), headDrawTop);
      ctx.restore();

      // Below horizon: subtle vertically-flipped sea reflection with 2px animated slice jitter
      const reflH = Math.min(Math.round(INTERNAL_HEIGHT * 0.18), hY - headDrawTop);
      if (reflH > 4) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 0.36;
        for (let dy = 0; dy < reflH; dy += 2) {
          const srcY = hY - headDrawTop - dy - 2;
          if (srcY < 0 || srcY + 2 > rc.height) continue;
          const jitter = Math.round(Math.sin(dy * 0.42 + timeSec * 3.8) * (1.2 + dy * 0.08));
          ctx.drawImage(
            rc,
            0, srcY, rc.width, 2,
            Math.round(headCX - rc.width * 0.5 + jitter), hY + dy, rc.width, 2
          );
        }
        ctx.restore();
      }
    }

    // Horizon shimmer highlights & neon pink horizon line
    ctx.fillStyle = '#8ef6ff';
    for (let i = 0; i < 24; i++) {
      const sx = ((i * (INTERNAL_WIDTH / 18) + timeSec * 14) % (INTERNAL_WIDTH + 28)) - 14;
      ctx.fillRect(Math.round(sx), hY + 2 + (i % 3) * 4, 18, 1);
    }
    ctx.fillStyle = '#ff9de8';
    ctx.fillRect(0, hY, INTERNAL_WIDTH, 1);
  }

  _drawSegment(ctx, seg, segBiome, y1, y2, spread1, spread2, fog, fogColor, timeSec) {
    let x1 = seg.p1.screen.x;
    let w1 = seg.p1.screen.w;
    const x2 = seg.p2.screen.x;
    const w2 = seg.p2.screen.w;

    // Interpolate x1, w1, spread1 cleanly when y1 is clipped to maxY / bottom edge
    if (seg.p1.screen.y > y1 && seg.p1.screen.y > seg.p2.screen.y) {
      const clipT = clamp((seg.p1.screen.y - y1) / (seg.p1.screen.y - seg.p2.screen.y), 0, 1);
      x1 = lerp(x1, x2, clipT);
      w1 = lerp(w1, w2, clipT);
      spread1 = lerp(spread1, spread2, clipT);
    }

    const bandH = y1 - y2;
    const color = seg.color;
    const groundStyle = segBiome.groundStyle || 'plain';
    const waterSide = segBiome.waterSide || 'none';
    const hasSidewalk = Boolean(seg.sidewalk || (segBiome.sidewalk && !seg.isGesDam)) && !seg.tunnel;

    // 1. Asymmetric road edge bounds computed early so water-side ground doesn't paint over horizon reflections
    const isFork = (seg.fork || seg.roundabout) && (spread1 > 0.01 || spread2 > 0.01);
    const leftEdge1 = isFork ? (x1 - spread1 * w1 - w1) : (x1 - w1);
    const leftEdge2 = isFork ? (x2 - spread2 * w2 - w2) : (x2 - w2);
    const rightEdge1 = isFork ? (x1 + spread1 * w1 + w1) : (x1 + w1);
    const rightEdge2 = isFork ? (x2 + spread2 * w2 + w2) : (x2 + w2);
    const hasWaterRight = waterSide === 'right' || waterSide === 'both' || Boolean(seg.waterRight);
    const hasWaterLeft = waterSide === 'both' || Boolean(seg.waterLeft);
    const rightBound = hasWaterRight
      ? clamp(Math.ceil(Math.max(rightEdge1, rightEdge2) + Math.max(2, w1 * 0.20)), 0, INTERNAL_WIDTH)
      : INTERNAL_WIDTH;
    const leftBound = hasWaterLeft
      ? clamp(Math.floor(Math.min(leftEdge1, leftEdge2) - Math.max(2, w1 * 0.20)), 0, INTERNAL_WIDTH)
      : 0;

    // 2. Base ground fill (clipped away from water region so Baikal & Vaporwave reflections shine through!)
    if (groundStyle === 'grid') {
      this._drawGridGround(ctx, seg, x1, w1, x2, w2, y1, y2, timeSec);
    } else if (groundStyle === 'checker') {
      this._drawCheckerGround(ctx, seg, x1, w1, x2, w2, y1, y2, leftBound, rightBound);
    } else if (groundStyle === 'ice') {
      this._drawIceGround(ctx, seg, y1, bandH);
    } else if (seg.damAbutment) {
      // Solid earth-fill & stone rip-rap dam abutment embankment behind/under GES head-towers!
      const isAlt = Math.floor(seg.index / 2) % 2 === 0;
      ctx.fillStyle = isAlt ? '#47643d' : '#3d5834';
      ctx.fillRect(0, y2, INTERNAL_WIDTH, bandH);
      const revCol = isAlt ? '#737b86' : '#646c77';
      this._drawQuad(ctx, x1 - w1 * 2.55, y1, x1 + w1 * 2.55, y1, x2 + w2 * 2.55, y2, x2 - w2 * 2.55, y2, revCol);
    } else {
      ctx.fillStyle = color.grass;
      if (rightBound > leftBound) {
        ctx.fillRect(leftBound, y2, rightBound - leftBound, bandH);
      }
      // Ceremonial warm golden stone boulevard + crimson-ochre curb borders across Bokhan Datsan "Chinatown"
      if (seg.datsanZone && bandH >= 1) {
        const isAlt = Math.floor(seg.index / 2) % 2 === 0;
        const gCol = isAlt ? '#b59d74' : '#a18a62';
        this._drawQuad(ctx, x1 - w1 * 2.95, y1, x1 + w1 * 2.95, y1, x2 + w2 * 2.95, y2, x2 - w2 * 2.95, y2, gCol);
        const trimCol = isAlt ? '#9e2a22' : '#85221c';
        this._drawQuad(ctx, x1 - w1 * 1.38, y1, x1 - w1 * 1.24, y1, x2 - w2 * 1.24, y2, x2 - w2 * 1.38, y2, trimCol);
        this._drawQuad(ctx, x1 + w1 * 1.24, y1, x1 + w1 * 1.38, y1, x2 + w2 * 1.38, y2, x2 + w2 * 1.24, y2, trimCol);
      }
      // Sunlit Siberian meadow grass for Bokhan cow pastures (contrasts sharply with distant forest wall!)
      if (seg.isPasture && bandH >= 1) {
        const isAlt = Math.floor(seg.index / 2) % 2 === 0;
        ctx.fillStyle = isAlt ? '#5ba13e' : '#509335';
        if (rightBound > leftBound) ctx.fillRect(leftBound, y2, rightBound - leftBound, bandH);
        if (w2 >= 8 && (seg.index % 3 === 0)) {
          const flCol = (seg.index % 6 === 0) ? '#f7e579' : '#f4f7ea';
          ctx.fillStyle = flCol;
          const sz = Math.max(1, Math.min(2, Math.round(w2 * 0.015)));
          const fx1 = Math.round(x1 - w1 * (1.8 + ((seg.index * 7) % 10) * 0.22));
          const fx2 = Math.round(x1 + w1 * (1.8 + ((seg.index * 11) % 10) * 0.22));
          if (fx1 > 0 && fx1 < INTERNAL_WIDTH) ctx.fillRect(fx1, y2, sz, sz);
          if (fx2 > 0 && fx2 < INTERNAL_WIDTH) ctx.fillRect(fx2, y2, sz, sz);
        }
      }
      // Deep shaded forest-floor undergrowth in Bokhan (taiga) so zero bald bright grass peeks past trees
      if (segBiome.id === 'taiga' && !seg.isClearing && !seg.tunnel && bandH >= 1) {
        const floorCol = Math.floor(seg.index / 2) % 2 === 0 ? '#2a3b24' : '#23331e';
        const lEnd = clamp(Math.floor(Math.min(x1 - w1 * 1.42, x2 - w2 * 1.42)), 0, INTERNAL_WIDTH);
        const rStart = clamp(Math.ceil(Math.max(x1 + w1 * 1.42, x2 + w2 * 1.42)), 0, INTERNAL_WIDTH);
        ctx.fillStyle = floorCol;
        if (lEnd > 0) ctx.fillRect(0, y2, lEnd, bandH);
        if (rStart < INTERNAL_WIDTH) ctx.fillRect(rStart, y2, INTERNAL_WIDTH - rStart, bandH);
      }
    }

    // Paved grey granite memorial plaza ground on left side of Eternal Flame park
    if (seg.memorialPlazaLeft && bandH >= 1) {
      const pEdge1 = x1 - w1 * 1.08;
      const pEdge2 = x2 - w2 * 1.08;
      const isAlt = Math.floor(seg.index / 2) % 2 === 0;
      const plazaCol = isAlt ? '#80858f' : '#737882';
      this._drawQuad(ctx, 0, y1, pEdge1, y1, pEdge2, y2, 0, y2, plazaCol);
      // Perspective granite slab joints & curb border step
      if (w2 >= 6) {
        ctx.fillStyle = '#595e68';
        if (seg.index % 3 === 0) {
          ctx.fillRect(0, y2, Math.max(0, Math.round(Math.min(pEdge1, pEdge2))), Math.max(1, Math.min(2, bandH)));
        }
        const b1 = Math.max(2, w1 * 0.08), b2 = Math.max(1, w2 * 0.08);
        this._drawQuad(ctx, pEdge1 - b1, y1, pEdge1, y1, pEdge2, y2, pEdge2 - b2, y2, '#9ea3ad');
      }
    }

    // 3. Asymmetric water rendering (baikal_coast, vaporwave) — semi-transparent tint over horizon reflections
    if (hasWaterRight) {
      this._drawWaterStrip(ctx, seg, segBiome, rightEdge1, rightEdge2, w1, w2, y1, y2, 'right', fog, timeSec);
    }
    if (hasWaterLeft) {
      this._drawWaterStrip(ctx, seg, segBiome, leftEdge1, leftEdge2, w1, w2, y1, y2, 'left', fog, timeSec);
    }

    // 4. Raised city sidewalks with concrete curbs (water-safe: narrow curb only on riverfront!)
    if (hasSidewalk && !isFork) {
      this._drawSidewalks(ctx, seg, x1, y1, w1, x2, y2, w2, hasWaterRight);
    }

    // 5. Road rendering (single ribbon or dual-ribbon Y-fork)
    if (isFork) {
      this._drawForkRibbons(ctx, seg, segBiome, x1, y1, w1, x2, y2, w2, spread1, spread2, timeSec);
    } else {
      this._drawSingleRibbon(ctx, seg, segBiome, x1, y1, w1, x2, y2, w2, color, hasSidewalk, timeSec);
    }

    // 6. Fog overlay melting distant segments smoothly into horizon (gentle over water so reflections stay legible)
    const fogAmount = 1 - fog;
    if (fogAmount > 0.03) {
      ctx.fillStyle = fogColor || '#4a3560';
      if (hasWaterRight || hasWaterLeft) {
        ctx.globalAlpha = clamp(fogAmount, 0, 0.96);
        if (rightBound > leftBound) {
          ctx.fillRect(leftBound, y2, rightBound - leftBound, bandH);
        }
        ctx.globalAlpha = clamp(fogAmount * 0.28, 0, 0.32);
        if (hasWaterRight && rightBound < INTERNAL_WIDTH) {
          ctx.fillRect(rightBound, y2, INTERNAL_WIDTH - rightBound, bandH);
        }
        if (hasWaterLeft && leftBound > 0) {
          ctx.fillRect(0, y2, leftBound, bandH);
        }
      } else {
        ctx.globalAlpha = clamp(fogAmount, 0, 0.96);
        ctx.fillRect(0, y2, INTERNAL_WIDTH, bandH);
      }
      ctx.globalAlpha = 1;
    }
  }

  _drawSidewalks(ctx, seg, x1, y1, w1, x2, y2, w2, hasWaterRight = false) {
    if (Math.abs(x2 - x1) > INTERNAL_WIDTH * 3 || y2 >= y1) return;
    const isAlt = Math.floor(seg.index / 3) % 2 === 0;
    const curbW1 = w1 * 0.08;
    const curbW2 = w2 * 0.08;
    const walkW1 = w1 * 0.52;
    const walkW2 = w2 * 0.52;

    const curbColor = isAlt ? '#d6d9e0' : '#4a4f5a';
    const walkColor = isAlt ? '#9aa0ac' : '#858b97';
    const edgeColor = '#5d626d';

    // Left curb & raised sidewalk slab
    this._drawQuad(ctx, x1 - w1 - walkW1, y1, x1 - w1 - curbW1, y1, x2 - w2 - curbW2, y2, x2 - w2 - walkW2, y2, walkColor);
    this._drawQuad(ctx, x1 - w1 - curbW1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - curbW2, y2, curbColor);
    this._drawQuad(ctx, x1 - w1 - walkW1 - w1 * 0.04, y1, x1 - w1 - walkW1, y1, x2 - w2 - walkW2, y2, x2 - w2 - walkW2 - w2 * 0.04, y2, edgeColor);

    // Right curb & sidewalk (when river/lake borders the right side, draw ONLY narrow curb!)
    this._drawQuad(ctx, x1 + w1, y1, x1 + w1 + curbW1, y1, x2 + w2 + curbW2, y2, x2 + w2, y2, curbColor);
    if (!hasWaterRight) {
      this._drawQuad(ctx, x1 + w1 + curbW1, y1, x1 + w1 + walkW1, y1, x2 + w2 + walkW2, y2, x2 + w2 + curbW2, y2, walkColor);
      this._drawQuad(ctx, x1 + w1 + walkW1, y1, x1 + w1 + walkW1 + w1 * 0.04, y1, x2 + w2 + walkW2 + w2 * 0.04, y2, x2 + w2 + walkW2, y2, edgeColor);
    }
  }

  _drawGridGround(ctx, seg, x1, w1, x2, w2, y1, y2) {
    const isAlt = Math.floor(seg.index / 2) % 2 === 0;
    ctx.fillStyle = isAlt ? '#17062e' : '#100321';
    ctx.fillRect(0, y2, INTERNAL_WIDTH, y1 - y2);

    if (seg.index % 3 === 0) {
      ctx.fillStyle = '#d91eff';
      ctx.fillRect(0, y2, INTERNAL_WIDTH, Math.max(1, Math.min(2, y1 - y2)));
    }

    ctx.strokeStyle = 'rgba(255, 42, 196, 0.65)';
    ctx.lineWidth = 1;
    for (let u = -6; u <= 6; u++) {
      if (u >= -1 && u <= 1) continue;
      const gx1 = x1 + u * w1 * 1.15;
      const gx2 = x2 + u * w2 * 1.15;
      if ((gx1 < -40 && gx2 < -40) || (gx1 > INTERNAL_WIDTH + 40 && gx2 > INTERNAL_WIDTH + 40)) {
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(gx1, y1);
      ctx.lineTo(gx2, y2);
      ctx.stroke();
    }
  }

  _drawCheckerGround(ctx, seg, x1, w1, x2, w2, y1, y2, leftBound = 0, rightBound = INTERNAL_WIDTH) {
    const rowParity = Math.floor(seg.index / 3) % 2;
    const cA = '#f4d9ec';
    const cB = '#5ad2df';

    if (rightBound <= leftBound) return;
    ctx.save();
    if (leftBound > 0 || rightBound < INTERNAL_WIDTH) {
      ctx.beginPath();
      ctx.rect(leftBound, y2, rightBound - leftBound, y1 - y2);
      ctx.clip();
    }

    ctx.fillStyle = rowParity === 0 ? cA : cB;
    ctx.fillRect(leftBound, y2, rightBound - leftBound, y1 - y2);

    for (let col = -8; col <= 7; col++) {
      if ((col + rowParity) % 2 !== 0) continue;
      const uL = col * 0.85;
      const uR = (col + 1) * 0.85;
      const lx1 = x1 + uL * w1;
      const rx1 = x1 + uR * w1;
      const lx2 = x2 + uL * w2;
      const rx2 = x2 + uR * w2;
      if (Math.max(rx1, rx2) < leftBound || Math.min(lx1, lx2) > rightBound) continue;
      this._drawQuad(ctx, lx1, y1, rx1, y1, rx2, y2, lx2, y2, cB);
    }
    ctx.restore();
  }

  _drawIceGround(ctx, seg, y1, bandH) {
    const isAlt = Math.floor(seg.index / 3) % 2 === 0;
    ctx.fillStyle = isAlt ? '#6eb9de' : '#5ca9d4';
    ctx.fillRect(0, y1 - bandH, INTERNAL_WIDTH, bandH);

    const h = hash1(seg.index * 3.17);
    if (h > 0.72) {
      ctx.fillStyle = 'rgba(225, 246, 255, 0.55)';
      const sx = Math.round(hash1(seg.index * 7.9) * INTERNAL_WIDTH);
      ctx.fillRect(sx, y1 - bandH, 48 + Math.round(h * 46), Math.max(1, bandH));
    }
  }

  _drawWaterStrip(ctx, seg, segBiome, edge1, edge2, w1, w2, y1, y2, side, fog, timeSec) {
    const isVapor = segBiome.horizonType === 'vaporwave';
    const isDam = Boolean(seg.isGesDam);
    const shoreW1 = isDam ? Math.max(2, w1 * 0.12) : Math.max(4, w1 * 0.22);
    const shoreW2 = isDam ? Math.max(1, w2 * 0.12) : Math.max(2, w2 * 0.22);
    const bandH = y1 - y2;
    const isAlt = Math.floor(seg.index / 2) % 2 === 0;

    const shoreColor = isDam
      ? (isAlt ? '#9da4b0' : '#858d99')
      : isVapor ? '#f7d6ee' : (isAlt ? '#d8e9f0' : '#95a5ad');
    // Left side of Irkutsk GES Dam = misty calm Irkutsk Reservoir; right side = deep churning Angara tailrace!
    const waterColor = isDam
      ? (side === 'left'
          ? (isAlt ? '#5f94b0' : '#4d829e')
          : (isAlt ? '#115d87' : '#0b4b70'))
      : isVapor
        ? (isAlt ? '#5f42a6' : '#4a318a')
        : (isAlt ? '#157aa8' : '#0f6591');
    const sparkleColor = isDam
      ? (side === 'left' ? '#dceef7' : '#e6fbff')
      : (isVapor ? '#8af7ff' : '#bdf2ff');
    const waterAlpha = isDam ? lerp(0.55, 0.88, clamp(fog, 0, 1)) : lerp(0.30, 0.72, clamp(fog, 0, 1));

    if (side === 'right') {
      this._drawQuad(
        ctx,
        edge1, y1, edge1 + shoreW1, y1,
        edge2 + shoreW2, y2, edge2, y2,
        shoreColor
      );
      ctx.globalAlpha = waterAlpha;
      this._drawQuad(
        ctx,
        edge1 + shoreW1, y1, INTERNAL_WIDTH, y1,
        INTERNAL_WIDTH, y2, edge2 + shoreW2, y2,
        waterColor
      );
      ctx.globalAlpha = 1;
      const foamPulse = 1 + Math.sin(timeSec * 4 + seg.index * 0.5) * 1.5;
      ctx.fillStyle = isVapor ? '#ffcaf0' : '#e8fbff';
      ctx.fillRect(
        Math.round(edge2 + shoreW2 - foamPulse),
        y2,
        Math.max(2, Math.round(3 + w2 * 0.04)),
        Math.max(1, bandH)
      );

      if (hash1(seg.index * 2.31 + Math.floor(timeSec * 4)) > (isDam ? 0.25 : 0.56)) {
        const startX = Math.max(edge1, edge2) + shoreW1 + 6;
        if (startX < INTERNAL_WIDTH - 4) {
          const sx = startX + hash1(seg.index * 5.7 + Math.floor(timeSec * 3)) * (INTERNAL_WIDTH - startX - 10);
          ctx.fillStyle = isDam ? '#eefbff' : sparkleColor;
          ctx.fillRect(Math.round(sx), y2, Math.max(isDam ? 10 : 4, Math.round(w2 * (isDam ? 0.24 : 0.12))), Math.max(1, Math.min(isDam ? 3 : 2, bandH)));
        }
      }
    } else {
      this._drawQuad(
        ctx,
        edge1 - shoreW1, y1, edge1, y1,
        edge2, y2, edge2 - shoreW2, y2,
        shoreColor
      );
      ctx.globalAlpha = waterAlpha;
      this._drawQuad(
        ctx,
        0, y1, edge1 - shoreW1, y1,
        edge2 - shoreW2, y2, 0, y2,
        waterColor
      );
      // Soft pale morning mist bands rolling across left Irkutsk Reservoir on GES Dam!
      if (isDam && bandH >= 1) {
        ctx.fillStyle = 'rgba(232, 244, 252, 0.34)';
        const mw = Math.max(24, Math.round((edge1 - shoreW1) * 0.72));
        const mx = Math.round(((timeSec * 18 + seg.index * 29) % Math.max(60, edge1)) * 0.35);
        ctx.fillRect(mx, y2, mw, Math.max(1, Math.min(3, bandH)));
      }
      ctx.globalAlpha = 1;
    }
  }

  _drawSingleRibbon(ctx, seg, segBiome, x1, y1, w1, x2, y2, w2, color, hasSidewalk, timeSec) {
    const r1 = w1 * 0.14;
    const r2 = w2 * 0.14;
    const l1 = w1 * 0.024;
    const l2 = w2 * 0.024;
    const isIce = segBiome.groundStyle === 'ice';
    const isGrid = segBiome.groundStyle === 'grid';
    const inTunnel = Boolean(seg.tunnel);

    // Outer gravel / curb shoulders OR WIDE concrete dam service aprons w/ crane rail tracks!
    const bandH = y1 - y2;
    if (seg.isGesDam && w2 >= 3) {
      const ap1 = w1 * 0.86;
      const ap2 = w2 * 0.86;
      const slab = Math.floor(seg.index / 2) % 2 === 0 ? '#8a939f' : '#7b8490';
      this._drawQuad(ctx, x1 - w1 - ap1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - ap2, y2, slab);
      this._drawQuad(ctx, x1 + w1, y1, x1 + w1 + ap1, y1, x2 + w2 + ap2, y2, x2 + w2, y2, slab);
      // Outer concrete coping border on wide crane platform
      const cp1 = Math.max(2, w1 * 0.05), cp2 = Math.max(1, w2 * 0.05);
      this._drawQuad(ctx, x1 - w1 - ap1 - cp1, y1, x1 - w1 - ap1, y1, x2 - w2 - ap2, y2, x2 - w2 - ap2 - cp2, y2, '#5a616c');
      this._drawQuad(ctx, x1 + w1 + ap1, y1, x1 + w1 + ap1 + cp1, y1, x2 + w2 + ap2 + cp2, y2, x2 + w2 + ap2, y2, '#5a616c');
      // Twin dark-steel gantry crane rail tracks running strictly outside asphalt beneath crane bogies!
      if (w2 >= 6) {
        for (const fOff of [1.22, 1.66]) {
          const rw1 = Math.max(1, w1 * 0.018), rw2 = Math.max(0.7, w2 * 0.018);
          this._drawQuad(ctx, x1 - w1 * fOff - rw1, y1, x1 - w1 * fOff + rw1, y1, x2 - w2 * fOff + rw2, y2, x2 - w2 * fOff - rw2, y2, '#282f38');
          this._drawQuad(ctx, x1 + w1 * fOff - rw1, y1, x1 + w1 * fOff + rw1, y1, x2 + w2 * fOff + rw2, y2, x2 + w2 * fOff - rw2, y2, '#282f38');
        }
      }
    } else if (!hasSidewalk && !inTunnel && !isIce && !isGrid && w2 >= 5 && bandH >= 1) {
      const sh1 = w1 * 0.25;
      const sh2 = w2 * 0.25;
      const gravel = Math.floor(seg.index / 2) % 2 === 0 ? '#6e6a63' : '#5f5b55';
      this._drawQuad(ctx, x1 - w1 - r1 - sh1, y1, x1 - w1 - r1, y1, x2 - w2 - r2, y2, x2 - w2 - r2 - sh2, y2, gravel);
      this._drawQuad(ctx, x1 + w1 + r1, y1, x1 + w1 + r1 + sh1, y1, x2 + w2 + r2 + sh2, y2, x2 + w2 + r2, y2, gravel);
    }

    // Rumble strips (skipped on sidewalks and concrete GES Dam!)
    if (!hasSidewalk && !seg.isGesDam && w2 >= 3.5) {
      this._drawQuad(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, color.rumble);
      this._drawQuad(ctx, x1 + w1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 + w2, y2, color.rumble);
    }

    // Road asphalt surface (darkened inside tunnels, cached color avoids per-frame hex parsing)
    let roadCol = color.road;
    if (inTunnel) {
      roadCol = lerpColorFast(roadCol, '#14151c', seg.tunnel.style === 'moscow_gates' ? 0.25 : 0.45);
      const lampIdx = seg.tunnel.indexInTunnel !== undefined ? seg.tunnel.indexInTunnel : seg.index;
      if (lampIdx % 4 === 0) {
        const poolCol = seg.tunnel.style === 'neon' ? '#00d9ff' : '#ffb85c';
        roadCol = lerpColorFast(roadCol, poolCol, 0.14);
      }
    }
    this._drawQuad(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, roadCol);

    // Distance LOD: tire-wear strips only when close enough to see (saves hundreds of quads/frame)
    if (!isIce && !isGrid && w2 >= 14) {
      const wearColor = inTunnel ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.09)';
      const laneCenters = seg.lanes === 4 ? [-0.72, -0.24, 0.24, 0.72] : seg.lanes === 2 ? [-0.48, 0.48] : [-0.66, 0.0, 0.66];
      const trackHalf = 0.085;
      for (let i = 0; i < laneCenters.length; i++) {
        const uc = laneCenters[i];
        this._drawQuad(
          ctx,
          x1 + (uc - trackHalf) * w1, y1, x1 + (uc + trackHalf) * w1, y1,
          x2 + (uc + trackHalf) * w2, y2, x2 + (uc - trackHalf) * w2, y2,
          wearColor
        );
      }
    }

    // Crisp white outer shoulder edge lines
    if (!isIce && !isGrid && w2 >= 7.5) {
      const edgeLineCol = inTunnel ? 'rgba(235, 224, 196, 0.72)' : 'rgba(244, 246, 250, 0.85)';
      this._drawQuad(ctx, x1 - w1 * 0.96, y1, x1 - w1 * 0.92, y1, x2 - w2 * 0.92, y2, x2 - w2 * 0.96, y2, edgeLineCol);
      this._drawQuad(ctx, x1 + w1 * 0.92, y1, x1 + w1 * 0.96, y1, x2 + w2 * 0.96, y2, x2 + w2 * 0.92, y2, edgeLineCol);
    }

    // Subtle translucent ice crack lines on baikal_ice
    if (isIce && w2 >= 6) {
      this._drawIceCracks(ctx, seg, x1, y1, w1, x2, y2, w2);
    }

    // Dynamic variable-lane markings (2 / 3 / 4 lanes + double-yellow solid oncoming divider!)
    const lanes = seg.lanes || 3;
    if (color.lane && w2 >= 5.5) {
      const hasOncoming = Boolean(seg.hasOncoming) && !inTunnel;
      const yellowIdx = hasOncoming ? (lanes === 3 ? 1 : lanes / 2) : -1;
      const laneW1 = (w1 * 2) / lanes;
      const laneW2 = (w2 * 2) / lanes;
      const isDash = ((seg.index / RUMBLE_LENGTH) | 0) % 2 === 0;
      for (let lane = 1; lane < lanes; lane++) {
        const lx1 = x1 - w1 + lane * laneW1;
        const lx2 = x2 - w2 + lane * laneW2;
        if (lane === yellowIdx) {
          // Continuous crisp double-yellow oncoming divider (OutRunners / Russian highway look!)
          const sep1 = Math.max(0.8, l1 * 0.72);
          const sep2 = Math.max(0.5, l2 * 0.72);
          const lw1 = Math.max(0.7, l1 * 0.42);
          const lw2 = Math.max(0.4, l2 * 0.42);
          this._drawQuad(ctx, lx1 - sep1 - lw1, y1, lx1 - sep1 + lw1, y1, lx2 - sep2 + lw2, y2, lx2 - sep2 - lw2, y2, '#f5c842');
          this._drawQuad(ctx, lx1 + sep1 - lw1, y1, lx1 + sep1 + lw1, y1, lx2 + sep2 + lw2, y2, lx2 + sep2 - lw2, y2, '#f5c842');
        } else if (isDash) {
          this._drawQuad(ctx, lx1 - l1 * 0.48, y1, lx1 + l1 * 0.48, y1, lx2 + l2 * 0.48, y2, lx2 - l2 * 0.48, y2, color.lane);
        }
      }
    }

    // Extra glowing edge rails on retrowave highway
    if (isGrid) {
      this._drawQuad(ctx, x1 - w1, y1, x1 - w1 + l1 * 1.4, y1, x2 - w2 + l2 * 1.4, y2, x2 - w2, y2, '#00f6ff');
      this._drawQuad(ctx, x1 + w1 - l1 * 1.4, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 - l2 * 1.4, y2, '#00f6ff');
    }

    // Painted finish line checkerboard on road
    if (seg.isFinish) {
      const checks = 8;
      for (let c = 0; c < checks; c++) {
        const u0 = -1 + (c * 2) / checks;
        const u1 = -1 + ((c + 1) * 2) / checks;
        this._drawQuad(
          ctx,
          x1 + u0 * w1, y1, x1 + u1 * w1, y1,
          x2 + u1 * w2, y2, x2 + u0 * w2, y2,
          c % 2 === 0 ? '#ffffff' : '#111111'
        );
      }
    }
  }

  _drawForkRibbons(ctx, seg, segBiome, x1, y1, w1, x2, y2, w2, spread1, spread2) {
    const r1 = w1 * 0.14;
    const r2 = w2 * 0.14;
    const l1 = w1 * 0.024;
    const l2 = w2 * 0.024;
    const color = seg.color;
    const isRoundabout = Boolean(seg.roundabout);
    const leftBiome = seg.fork && seg.fork.leftBiome ? getBiome(seg.fork.leftBiome) : segBiome;
    const rightBiome = seg.fork && seg.fork.rightBiome ? getBiome(seg.fork.rightBiome) : segBiome;

    const lx1 = x1 - spread1 * w1;
    const lx2 = x2 - spread2 * w2;
    const rx1 = x1 + spread1 * w1;
    const rx2 = x2 + spread2 * w2;

    const isAlt = Math.floor(seg.index / 3) % 2 === 0;
    const leftRumble = isRoundabout ? (isAlt ? '#c5cbd4' : '#8e95a0') : (isAlt ? (leftBiome.colors.light.rumble || color.rumble) : (leftBiome.colors.dark.rumble || color.rumble));
    const rightRumble = isRoundabout ? (isAlt ? '#c5cbd4' : '#8e95a0') : (isAlt ? (rightBiome.colors.light.rumble || color.rumble) : (rightBiome.colors.dark.rumble || color.rumble));

    this._drawQuad(ctx, lx1 - w1 - r1, y1, lx1 - w1, y1, lx2 - w2, y2, lx2 - w2 - r2, y2, leftRumble);
    this._drawQuad(ctx, rx1 + w1, y1, rx1 + w1 + r1, y1, rx2 + w2 + r2, y2, rx2 + w2, y2, rightRumble);

    if (spread1 > 1.02 || spread2 > 1.02) {
      const mL1 = lx1 + w1;
      const mR1 = rx1 - w1;
      const mL2 = lx2 + w2;
      const mR2 = rx2 - w2;
      if (mR1 > mL1 || mR2 > mL2) {
        if (isRoundabout) {
          // Lush green grassy Baikalskoye Koltso island mound w/ stone curb edges!
          const grassCol = seg.roundabout.isCenter
            ? (isAlt ? '#4e8a42' : '#437838')
            : (isAlt ? '#3d7033' : '#34612b');
          this._drawQuad(ctx, mL1, y1, mR1, y1, mR2, y2, mL2, y2, grassCol);
        } else {
          this._drawQuad(ctx, mL1, y1, mR1, y1, mR2, y2, mL2, y2, isAlt ? '#2a3d34' : '#3a4e42');
        }
      }
      this._drawQuad(ctx, lx1 + w1, y1, lx1 + w1 + r1 * 0.85, y1, lx2 + w2 + r2 * 0.85, y2, lx2 + w2, y2, leftRumble);
      this._drawQuad(ctx, rx1 - w1 - r1 * 0.85, y1, rx1 - w1, y1, rx2 - w2, y2, rx2 - w2 - r2 * 0.85, y2, rightRumble);
    }

    const leftRoad = isAlt ? (leftBiome.colors.light.road || color.road) : (leftBiome.colors.dark.road || color.road);
    const rightRoad = isAlt ? (rightBiome.colors.light.road || color.road) : (rightBiome.colors.dark.road || color.road);
    const roadL = spread1 > 0.7 ? leftRoad : color.road;
    const roadR = spread1 > 0.7 ? rightRoad : color.road;

    this._drawQuad(ctx, lx1 - w1, y1, lx1 + w1, y1, lx2 + w2, y2, lx2 - w2, y2, roadL);
    this._drawQuad(ctx, rx1 - w1, y1, rx1 + w1, y1, rx2 + w2, y2, rx2 - w2, y2, roadR);

    // Crisp painted white directional arrows on the right-hand roundabout carriageway!
    if (isRoundabout && w2 >= 8 && seg.index % 14 >= 2 && seg.index % 14 <= 5) {
      const aw1 = w1 * 0.20, aw2 = w2 * 0.08;
      this._drawQuad(ctx, rx1 - aw1, y1, rx1 + aw1, y1, rx2 + aw2, y2, rx2 - aw2, y2, 'rgba(244, 247, 252, 0.82)');
    }

    if (segBiome.groundStyle === 'ice') {
      this._drawIceCracks(ctx, seg, lx1, y1, w1, lx2, y2, w2);
      this._drawIceCracks(ctx, seg, rx1, y1, w1, rx2, y2, w2);
    }

    if (color.lane) {
      for (const [cx1, cx2] of [[lx1, lx2], [rx1, rx2]]) {
        const lanew1 = w1 * 2 / 3;
        const lanew2 = w2 * 2 / 3;
        let lanex1 = cx1 - w1 + lanew1;
        let lanex2 = cx2 - w2 + lanew2;
        for (let lane = 1; lane < 3; lane++) {
          this._drawQuad(ctx, lanex1 - l1 * 0.5, y1, lanex1 + l1 * 0.5, y1, lanex2 + l2 * 0.5, y2, lanex2 - l2 * 0.5, y2, color.lane);
          lanex1 += lanew1;
          lanex2 += lanew2;
        }
      }
    }
  }

  _drawAffineTriangle(ctx, img, x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) {
    const du1 = u1 - u0, dv1 = v1 - v0;
    const du2 = u2 - u0, dv2 = v2 - v0;
    const det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-6) return;
    const a = ((x1 - x0) * dv2 - (x2 - x0) * dv1) / det;
    const c = ((x2 - x0) * du1 - (x1 - x0) * du2) / det;
    const b = ((y1 - y0) * dv2 - (y2 - y0) * dv1) / det;
    const d = ((y2 - y0) * du1 - (y1 - y0) * du2) / det;
    const e = x0 - a * u0 - c * v0;
    const f = y0 - b * u0 - d * v0;

    const minU = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 1);
    const maxU = Math.min(img.width, Math.ceil(Math.max(u0, u1, u2)) + 1);
    const minV = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 1);
    const maxV = Math.min(img.height, Math.ceil(Math.max(v0, v1, v2)) + 1);
    if (maxU <= minU || maxV <= minV) return;

    // Slightly expand clipped triangle so subpixel movement never reveals hairline seams
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
    const ex = (px, py) => {
      const dx = px - cx, dy = py - cy;
      const len = Math.hypot(dx, dy) || 1;
      return [px + (dx / len) * 0.55, py + (dy / len) * 0.55];
    };
    const p0 = ex(x0, y0), p1 = ex(x1, y1), p2 = ex(x2, y2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(img, minU, minV, maxU - minU, maxV - minV, minU, minV, maxU - minU, maxV - minV);
    ctx.restore();
  }

  _drawCliffWall(ctx, seg, segBiome, side, h1Mult, h2Mult, clipY, fogAmount, fogColor) {
    const x1 = seg.p1.screen.x;
    const y1 = seg.p1.screen.yf !== undefined ? seg.p1.screen.yf : seg.p1.screen.y;
    const w1 = seg.p1.screen.w;
    const x2 = seg.p2.screen.x;
    const y2 = seg.p2.screen.yf !== undefined ? seg.p2.screen.yf : seg.p2.screen.y;
    const w2 = seg.p2.screen.w;
    if (w1 < 2 || w2 < 0.8 || y2 >= clipY || Math.abs(x2 - x1) > INTERNAL_WIDTH * 4) return;
    if (h1Mult <= 0.001 && h2Mult <= 0.001) return;

    const h1 = w1 * h1Mult;
    const h2 = w2 * h2Mult;

    const bx1 = x1 + side * w1 * 1.15;
    const bx2 = x2 + side * w2 * 1.15;
    const tx1 = x1 + side * w1 * 2.25;
    const tx2 = x2 + side * w2 * 2.25;
    const ox1 = x1 + side * w1 * 4.8;
    const ox2 = x2 + side * w2 * 4.8;
    const ty1 = y1 - h1;
    const ty2 = y2 - h2;
    const yb1 = y1 + 2;
    const yb2 = y2 + 2;

    const isBaikal = segBiome.id === 'baikal_coast';
    let rockCol = isBaikal ? '#6d6258' : '#505259';
    let uplandCol = lerpColorFast(rockCol, '#23262b', 0.25);
    let crestDark = isBaikal ? '#1f422b' : '#1b3826';
    let crestLit = isBaikal ? '#2e5c39' : '#284d33';

    const f = clamp(fogAmount * 0.90, 0, 0.90);
    if (fogAmount > 0.05) {
      rockCol = lerpColorFast(rockCol, fogColor, f);
      uplandCol = lerpColorFast(uplandCol, fogColor, f);
      crestDark = lerpColorFast(crestDark, fogColor, f);
      crestLit = lerpColorFast(crestLit, fogColor, f);
    }

    const needClip = clipY < INTERNAL_HEIGHT && Math.max(yb1, yb2) > clipY;
    if (needClip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // 1. Solid backing upland mass (zero curve holes!)
    ctx.fillStyle = uplandCol;
    ctx.beginPath();
    ctx.moveTo(bx1, yb1);
    ctx.lineTo(ox1, yb1);
    ctx.lineTo(ox1, ty1);
    ctx.lineTo(ox2, ty2);
    ctx.lineTo(tx2, ty2);
    ctx.lineTo(bx2, yb2);
    ctx.closePath();
    ctx.fill();

    // 2. Seamless 16-bit granite rock texture mapped along road-facing cliff slope (zero zebra stripes!)
    const cliffTex = this.atlas && (isBaikal ? this.atlas.tex_cliff_baikal : this.atlas.tex_cliff_pass);
    if (cliffTex && cliffTex.canvas && w1 > 5 && Math.abs(yb1 - ty1) > 4) {
      const sliceCount = 24;
      const idx = ((seg.index % sliceCount) + sliceCount) % sliceCount;
      // Pick pre-baked mip level so distant cliffs are never over-sampled into moire/shimmer
      const destSpanW = Math.max(2, Math.hypot(bx2 - bx1, yb2 - yb1));
      const destSpanH = Math.max(2, Math.max(Math.abs(yb1 - ty1), Math.abs(yb2 - ty2)));
      const mips = cliffTex.mips && cliffTex.mips.length ? cliffTex.mips : [{ canvas: cliffTex.canvas, w: cliffTex.w, h: cliffTex.h }];
      let mipIdx = 0;
      while (mipIdx < mips.length - 1) {
        const m = mips[mipIdx];
        const sliceW = m.w / sliceCount;
        if (sliceW <= destSpanW * 1.35 && m.h <= destSpanH * 1.35) break;
        mipIdx++;
      }
      const mip = mips[mipIdx];
      const iw = mip.w;
      const ih = mip.h;
      const uNPx = (idx / sliceCount) * iw;
      const uFPx = ((idx + 1) / sliceCount) * iw;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx1, yb1);
      ctx.lineTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.lineTo(bx2, yb2);
      ctx.closePath();
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      // Fill base rock color under the textured triangles to hide anti-aliased clip seams
      ctx.fillStyle = rockCol;
      ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
      // Continuous texture slice along the road (near edge -> far edge), mapped with affine triangles
      this._drawAffineTriangle(
        ctx, mip.canvas,
        bx1, yb1, bx2, yb2, tx2, ty2,
        uNPx, ih, uFPx, ih, uFPx, 0
      );
      this._drawAffineTriangle(
        ctx, mip.canvas,
        bx1, yb1, tx2, ty2, tx1, ty1,
        uNPx, ih, uFPx, 0, uNPx, 0
      );
      if (f > 0.05) {
        ctx.globalAlpha = clamp(f * 0.85, 0, 0.85);
        ctx.fillStyle = fogColor;
        ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
      }
      ctx.restore();
    } else {
      this._drawQuad(ctx, bx1, yb1, tx1, ty1, tx2, ty2, bx2, yb2, rockCol);
    }

    // 3. Rugged scalloped dark-pine forested crest ridge replacing flat green stripe!
    const bump1 = (Math.sin(seg.index * 1.37) * 0.5 + 0.5) * Math.max(2, h1 * 0.14);
    const bump2 = (Math.sin((seg.index + 1) * 1.37) * 0.5 + 0.5) * Math.max(2, h2 * 0.14);
    const midX = (tx1 + tx2) * 0.5;
    const midY = (ty1 + ty2) * 0.5 - (0.35 + hash1(seg.index * 9.7) * 0.65) * Math.max(3, h1 * 0.18);
    ctx.fillStyle = crestDark;
    ctx.beginPath();
    ctx.moveTo(lerp(bx1, tx1, 0.82), lerp(yb1, ty1, 0.86));
    ctx.lineTo(tx1, ty1 - bump1);
    ctx.lineTo(midX, midY);
    ctx.lineTo(tx2, ty2 - bump2);
    ctx.lineTo(ox2, ty2 - bump2 * 0.4);
    ctx.lineTo(ox1, ty1 - bump1 * 0.4);
    ctx.lineTo(lerp(bx2, tx2, 0.82), lerp(yb2, ty2, 0.86));
    ctx.closePath();
    ctx.fill();

    // Sunlit pine edge accent along the ridge
    ctx.strokeStyle = crestLit;
    ctx.lineWidth = Math.max(1, Math.min(2.5, w1 * 0.015));
    ctx.beginPath();
    ctx.moveTo(tx1, ty1 - bump1);
    ctx.lineTo(midX, midY);
    ctx.lineTo(tx2, ty2 - bump2);
    ctx.stroke();

    if (needClip) ctx.restore();
  }

  _drawGuardrail(ctx, seg, side, clipY, fogAmount, fogColor) {
    const x1 = seg.p1.screen.x;
    const y1 = seg.p1.screen.y;
    const w1 = seg.p1.screen.w;
    const x2 = seg.p2.screen.x;
    const y2 = seg.p2.screen.y;
    const w2 = seg.p2.screen.w;
    if (w1 < 6 || w2 < 1 || y2 >= clipY || Math.abs(x2 - x1) > INTERNAL_WIDTH * 3) return;

    const f = clamp(fogAmount * 0.9, 0, 0.9);
    if (seg.isGesDam) {
      // Leave clean concrete rail footing directly under grounded gantry crane bogie wheels!
      if (seg.craneFoot) return;
      // Heavy weathered Soviet concrete Irkutsk GES Dam parapet wall separating cars from crane rails!
      const gx1 = x1 + side * w1 * 1.09;
      const gx2 = x2 + side * w2 * 1.09;
      const wh1 = w1 * 0.17;
      const wh2 = w2 * 0.17;
      const bodyCol = lerpColorFast(seg.index % 2 === 0 ? '#7d8591' : '#737b87', fogColor, f);
      const capCol = lerpColorFast('#c2c9d4', fogColor, f);
      const darkCol = lerpColorFast('#3f4652', fogColor, f);
      const railCol = lerpColorFast('#242a33', fogColor, f);
      const needClip = clipY < INTERNAL_HEIGHT && Math.max(y1, y2) > clipY;
      if (needClip) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
        ctx.clip();
      }
      this._drawQuad(ctx, gx1, y1, gx1, y1 - wh1, gx2, y2 - wh2, gx2, y2, bodyCol);
      this._drawQuad(ctx, gx1, y1 - wh1, gx1, y1 - wh1 * 1.18, gx2, y2 - wh2 * 1.18, gx2, y2 - wh2, capCol);
      this._drawQuad(ctx, gx1, y1 - wh1 * 0.30, gx1, y1 - wh1 * 0.42, gx2, y2 - wh2 * 0.42, gx2, y2 - wh2 * 0.30, darkCol);
      // Dark iron upper industrial safety rail
      ctx.strokeStyle = railCol;
      ctx.lineWidth = Math.max(1, w1 * 0.015);
      ctx.beginPath();
      ctx.moveTo(gx1, y1 - wh1 * 1.44);
      ctx.lineTo(gx2, y2 - wh2 * 1.44);
      ctx.stroke();
      // Heavy square concrete pier & vertical joint seam every 3 segments
      if (seg.index % 3 === 0) {
        const pw = Math.max(2, Math.round(w1 * 0.072));
        ctx.fillStyle = darkCol;
        ctx.fillRect(Math.round(gx1 - pw * 0.5 - 1), Math.round(y1 - wh1 * 1.50), pw + 2, Math.ceil(wh1 * 1.50 + 1));
        ctx.fillStyle = capCol;
        ctx.fillRect(Math.round(gx1 - pw * 0.5), Math.round(y1 - wh1 * 1.50), pw, Math.ceil(wh1 * 1.50));
      }
      if (needClip) ctx.restore();
      return;
    }

    const gx1 = x1 + side * w1 * 1.15;
    const gx2 = x2 + side * w2 * 1.15;
    const railH1 = w1 * 0.15;
    const railH2 = w2 * 0.15;
    const railT1 = Math.max(1.5, w1 * 0.058);
    const railT2 = Math.max(1, w2 * 0.058);

    const postCol = lerpColorFast('#30353f', fogColor, f);
    const railCol = lerpColorFast('#b9c1cc', fogColor, f);
    const highlightCol = lerpColorFast('#f2f6fc', fogColor, f);
    const shadowCol = lerpColorFast('#6f7785', fogColor, f);

    const needClip = clipY < INTERNAL_HEIGHT && Math.max(y1, y2) > clipY;
    if (needClip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // Dark vertical support post every 2 segments
    if (seg.index % 2 === 0) {
      const pw = Math.max(1, Math.round(w1 * 0.032));
      ctx.fillStyle = postCol;
      ctx.fillRect(Math.round(gx1 - pw / 2), Math.round(y1 - railH1), pw, Math.ceil(railH1 + 1));

      // Red (right) / white (left) safety reflector dot
      if (w1 > 18) {
        const refCol = side > 0 ? '#ff334b' : '#f2f7ff';
        const rw = Math.max(2, Math.round(w1 * 0.028));
        ctx.fillStyle = lerpColorFast(refCol, fogColor, f * 0.5);
        ctx.fillRect(Math.round(gx1 - rw / 2), Math.round(y1 - railH1 + railT1 * 0.2), rw, Math.max(2, Math.round(railT1 * 0.5)));
      }
    }

    // Corrugated silver W-beam rail ribbon
    this._drawQuad(ctx, gx1, y1 - railH1, gx1, y1 - railH1 + railT1, gx2, y2 - railH2 + railT2, gx2, y2 - railH2, railCol);
    // Top bright specular edge & shadow underside
    ctx.strokeStyle = highlightCol;
    ctx.lineWidth = Math.max(1, w1 * 0.014);
    ctx.beginPath();
    ctx.moveTo(gx1, y1 - railH1);
    ctx.lineTo(gx2, y2 - railH2);
    ctx.stroke();

    ctx.strokeStyle = shadowCol;
    ctx.lineWidth = Math.max(1, w1 * 0.012);
    ctx.beginPath();
    ctx.moveTo(gx1, y1 - railH1 + railT1);
    ctx.lineTo(gx2, y2 - railH2 + railT2);
    ctx.stroke();

    if (needClip) ctx.restore();
  }

  _drawCityFence(ctx, segments, seg, side, clipY, fogAmount, fogColor) {
    const hasFenceOn = (s) => Boolean(s && !s.tunnel && (side < 0 ? s.cityFenceLeft : s.cityFenceRight));
    const isEven = ((seg.index % 2) + 2) % 2 === 0;
    const prevSeg = segments[seg.index - 1] || null;
    const nextSeg = segments[seg.index + 1] || null;

    let nearSeg = seg;
    let farSeg = seg;
    if (isEven) {
      const nextValid = hasFenceOn(nextSeg) && nextSeg.p2.camera.z > CAMERA_DEPTH && nextSeg.p2.screen.y <= seg.p1.screen.y + 4;
      farSeg = nextValid ? nextSeg : seg;
    } else {
      // Skip odd segment ONLY if the preceding even segment actually drew this 2-segment panel!
      const prevDrewPair =
        hasFenceOn(prevSeg) &&
        prevSeg.p1.camera.z > CAMERA_DEPTH &&
        prevSeg.p2.camera.z > CAMERA_DEPTH &&
        Math.min(prevSeg.p1.screen.y, seg.p2.screen.y) < prevSeg.clip &&
        seg.p2.screen.y <= prevSeg.p1.screen.y + 4;
      if (prevDrewPair) return;
      nearSeg = seg;
      farSeg = seg;
    }

    if (
      nearSeg.p1.camera.z <= CAMERA_DEPTH ||
      farSeg.p2.camera.z <= CAMERA_DEPTH ||
      farSeg.p2.screen.y > nearSeg.p1.screen.y + 4 ||
      Math.min(nearSeg.p1.screen.y, farSeg.p2.screen.y) >= clipY
    ) {
      return;
    }

    const x1 = nearSeg.p1.screen.x;
    const y1 = nearSeg.p1.screen.yf !== undefined ? nearSeg.p1.screen.yf : nearSeg.p1.screen.y;
    const w1 = nearSeg.p1.screen.w;
    const x2 = farSeg.p2.screen.x;
    const y2 = farSeg.p2.screen.yf !== undefined ? farSeg.p2.screen.yf : farSeg.p2.screen.y;
    const w2 = farSeg.p2.screen.w;
    if (w1 < 4 * RES_SCALE || w2 < 0.8 || Math.abs(x2 - x1) > INTERNAL_WIDTH * 4) return;

    const gx1 = x1 + side * w1 * 1.09;
    const gx2 = x2 + side * w2 * 1.09;
    const h1 = w1 * 0.132;
    const h2 = w2 * 0.132;
    const f = clamp(fogAmount * 0.85, 0, 0.85);
    const orCol = lerpColorFast('#e25c28', fogColor, f);
    const hiCol = lerpColorFast('#f79558', fogColor, f);
    const shCol = lerpColorFast('#a33714', fogColor, f);
    const inkCol = lerpColorFast('#331a14', fogColor, f * 0.75);

    // Perspective-correct interpolation across the ENTIRE unbroken 2-segment panel!
    const s1 = nearSeg.p1.screen.scale || 1;
    const s2 = farSeg.p2.screen.scale || 1;
    const fp = (u, v) => {
      const denom = (1 - u) * s2 + u * s1;
      const t = denom > 1e-6 ? (u * s1) / denom : u;
      const px = lerp(gx1, gx2, t);
      const pyB = lerp(y1, y2, t);
      const ph = lerp(h1, h2, t);
      return { x: px, y: pyB - ph * v, h: ph };
    };

    const drawRailQuad = (v0, v1, fillCol = orCol, drawTopHi = false) => {
      const p0 = fp(0, v0), p1 = fp(1, v0), p2 = fp(1, v1), p3 = fp(0, v1);
      if (w1 > 10 * RES_SCALE) {
        this._drawQuad(ctx, p0.x, p0.y + 0.9, p1.x, p1.y + 0.9, p2.x, p2.y - 0.9, p3.x, p3.y - 0.9, inkCol);
      }
      this._drawQuad(ctx, p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, fillCol);
      if (drawTopHi && w1 > 12 * RES_SCALE) {
        const mh = (v1 - v0) * 0.36;
        const h0 = fp(0, v1 - mh), h1p = fp(1, v1 - mh);
        this._drawQuad(ctx, h0.x, h0.y, h1p.x, h1p.y, p2.x, p2.y, p3.x, p3.y, hiCol);
      }
    };

    const drawPostAt = (u, pwBase) => {
      const bot = fp(u, 0);
      const top = fp(u, 1.03);
      const pw = Math.max(1.4, pwBase * (u === 0 ? 1 : (w2 / w1)));
      const xL = bot.x - pw * 0.5;
      ctx.fillStyle = inkCol;
      ctx.fillRect(Math.round(xL - 1), Math.round(top.y - 1), Math.round(pw + 2), Math.ceil(bot.y - top.y + 2));
      ctx.fillStyle = orCol;
      ctx.fillRect(Math.round(xL), Math.round(top.y), Math.max(1, Math.round(pw)), Math.ceil(bot.y - top.y));
      if (pw >= 3) {
        ctx.fillStyle = hiCol;
        ctx.fillRect(Math.round(xL), Math.round(top.y), 1, Math.ceil(bot.y - top.y));
        ctx.fillStyle = shCol;
        ctx.fillRect(Math.round(xL + pw - 1), Math.round(top.y), 1, Math.ceil(bot.y - top.y));
      }
      const capW = Math.round(pw + Math.max(2, pw * 0.38));
      const capH = Math.max(2, Math.round(bot.h * 0.075));
      ctx.fillStyle = inkCol;
      ctx.fillRect(Math.round(bot.x - capW * 0.5 - 1), Math.round(top.y - capH), capW + 2, capH + 1);
      ctx.fillStyle = hiCol;
      ctx.fillRect(Math.round(bot.x - capW * 0.5), Math.round(top.y - capH + 1), capW, Math.max(1, capH - 1));
    };

    const strokeArchCurve = (pts, baseThick) => {
      if (pts.length < 2) return;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = baseThick + 1.8;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = orCol;
      ctx.lineWidth = baseThick;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    };

    const needClip = clipY < INTERNAL_HEIGHT && Math.max(y1, y2) > clipY;
    if (needClip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // Distance LOD: curved twin quarter-arches only when close (w1 >= 34 * RES_SCALE), 7 smooth steps!
    const isFullPanel = nearSeg !== farSeg;
    if (isFullPanel && w1 >= 34 * RES_SCALE) {
      const thick = clamp(w1 * 0.010, 1.3, 3.2 * RES_SCALE);
      const pBL = fp(0, 0.19), pBR = fp(1, 0.19), pTR = fp(1, 0.74), pTL = fp(0, 0.74);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pBL.x, pBL.y);
      ctx.lineTo(pBR.x, pBR.y);
      ctx.lineTo(pTR.x, pTR.y);
      ctx.lineTo(pTL.x, pTL.y);
      ctx.closePath();
      ctx.clip();

      const buildArch = (cxU, rU, rV, sideSign, steps = 7) => {
        const pts = [];
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * (Math.PI * 0.5);
          pts.push(fp(cxU + sideSign * Math.cos(a) * rU, 0.19 + Math.sin(a) * rV));
        }
        return pts;
      };

      strokeArchCurve(buildArch(0.49, 0.41, 0.55, -1), thick);
      strokeArchCurve(buildArch(0.49, 0.27, 0.39, -1), Math.max(1.1, thick * 0.78));
      strokeArchCurve(buildArch(0.51, 0.41, 0.55, 1), thick);
      strokeArchCurve(buildArch(0.51, 0.27, 0.39, 1), Math.max(1.1, thick * 0.78));
      strokeArchCurve([fp(0.5, 0.19), fp(0.5, 0.74)], Math.max(1.1, thick * 0.80));
      ctx.restore();
    } else if (w1 >= 12 * RES_SCALE) {
      const pm = fp(0.5, 0.19);
      const pmt = fp(0.5, 0.74);
      ctx.strokeStyle = orCol;
      ctx.lineWidth = Math.max(1, Math.round(RES_SCALE * 0.75));
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y);
      ctx.lineTo(pmt.x, pmt.y);
      ctx.stroke();
    }

    // Smooth continuous sloped horizontal rails framing clipped arch joints
    drawRailQuad(0.12, 0.21, orCol, false);
    if (w1 >= 10 * RES_SCALE) {
      drawRailQuad(0.72, 0.79, orCol, false);
    }
    drawRailQuad(0.87, 1.00, orCol, true);

    // Sleek proportionate capped posts at panel start + closing post at end of fence run
    const postBaseW = w1 * 0.020;
    drawPostAt(0, postBaseW);
    const afterFar = segments[farSeg.index + 1] || null;
    if (!hasFenceOn(afterFar)) {
      drawPostAt(1, postBaseW);
    }

    if (needClip) ctx.restore();
  }

  _drawTunnelInterior(ctx, seg, clipY, timeSec, fogAmount, fogColor, cameraInsideTunnel = false) {
    const t = seg.tunnel;
    const style = t.style || 'stone';
    const x1 = seg.p1.screen.x;
    const y1 = seg.p1.screen.y;
    const w1 = seg.p1.screen.w;
    const x2 = seg.p2.screen.x;
    const y2 = seg.p2.screen.y;
    const w2 = seg.p2.screen.w;
    if (w1 < 4 || w2 < 1 || y2 >= clipY || Math.abs(x2 - x1) > INTERNAL_WIDTH * 3) return;

    const k = t.indexInTunnel !== undefined ? t.indexInTunnel : seg.index;
    const isAlt = Math.floor(k / 2) % 2 === 0;
    const isRib = k % 4 === 0;
    const isWindowRight = Boolean(t.windowRight || style === 'kbzd');

    // Tunnel bore inner dimensions
    const boreW1 = w1 * 1.18;
    const boreW2 = w2 * 1.18;
    const wallH1 = w1 * 1.05;
    const wallH2 = w2 * 1.05;
    const archH1 = w1 * 1.48;
    const archH2 = w2 * 1.48;

    let wallCol = '#3b3733';
    let ribCol = '#262321';
    let ceilCol = '#282524';
    let stripeCol = null;
    let lampCol = '#ffd078';

    if (style === 'concrete') {
      wallCol = isAlt ? '#454a52' : '#3d424a';
      ribCol = '#2b2e35';
      ceilCol = isAlt ? '#32363e' : '#2c3037';
      stripeCol = '#e6782e';
      lampCol = '#ffe3a8';
    } else if (style === 'moscow_gates') {
      // 1811 Irkutsk Moscow Gates triumphal arch interior (warm yellow-ochre & crisp white!)
      wallCol = isAlt ? '#e3b868' : '#d6a958';
      ribCol = '#f7f3eb';
      ceilCol = isAlt ? '#d9bc82' : '#cbb079';
      stripeCol = '#f4f0e6';
      lampCol = '#ffe6a3';
    } else if (style === 'kbzd') {
      wallCol = isAlt ? '#6b5e50' : '#594e42';
      ribCol = '#3b332b';
      ceilCol = isAlt ? '#473e36' : '#3d352e';
      lampCol = '#ffc970';
    } else if (style === 'neon') {
      wallCol = isAlt ? '#1a0a36' : '#130729';
      ribCol = '#00f0ff';
      ceilCol = isAlt ? '#160630' : '#0f0422';
      stripeCol = k % 2 === 0 ? '#ff2ec4' : '#00e5ff';
      lampCol = '#00f6ff';
    } else {
      // 'stone'
      wallCol = isAlt ? '#4a433d' : '#3d3732';
      ribCol = '#292420';
      ceilCol = isAlt ? '#302b27' : '#272320';
      lampCol = '#ffca6e';
    }

    const f = clamp(fogAmount * 0.55, 0, 0.55);
    wallCol = lerpColorFast(wallCol, fogColor, f);
    ceilCol = lerpColorFast(ceilCol, fogColor, f);
    if (style !== 'neon') ribCol = lerpColorFast(ribCol, fogColor, f * 0.7);

    const lx1 = x1 - boreW1;
    const rx1 = x1 + boreW1;
    const lx2 = x2 - boreW2;
    const rx2 = x2 + boreW2;
    const wt1 = y1 - wallH1;
    const wt2 = y2 - wallH2;
    const at1 = y1 - archH1;
    const at2 = y2 - archH2;

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // Only draw outer screen-edge surround mask when the camera is actually inside the tunnel
    // and close enough that the bore frames the screen edges (prevents curve slats on far bends).
    const sealOuter = cameraInsideTunnel && seg.p1.camera.z < SEGMENT_LENGTH * 26;
    const shellW1 = w1 * 0.28;
    const shellW2 = w2 * 0.28;
    const oL1 = sealOuter ? -10 : lx1 - shellW1;
    const oL2 = sealOuter ? -10 : lx2 - shellW2;
    const oR1 = sealOuter ? INTERNAL_WIDTH + 10 : rx1 + shellW1;
    const oR2 = sealOuter ? INTERNAL_WIDTH + 10 : rx2 + shellW2;

    // LEFT WALL (always solid)
    if (sealOuter) {
      this._drawQuad(ctx, oL1, y1, lx1, y1, lx2, y2, oL2, y2, wallCol);
      this._drawQuad(ctx, oL1, wt1, lx1, wt1, lx2, wt2, oL2, wt2, wallCol);
    } else {
      // Compact masonry left shoulder outside tunnel portal
      this._drawQuad(ctx, oL1, y1, lx1, y1, lx1, wt1, oL1, wt1, wallCol);
      this._drawQuad(ctx, oL1, y1, oL1, wt1, oL2, wt2, oL2, y2, ribCol);
    }
    this._drawQuad(ctx, lx1, y1, lx1, wt1, lx2, wt2, lx2, y2, isRib ? ribCol : wallCol);

    // RIGHT WALL (solid OR Circum-Baikal KBZD open arched colonnade revealing Lake Baikal!)
    if (isWindowRight) {
      const pw1 = w1 * 0.26;
      const pw2 = w2 * 0.26;
      // Low stone parapet wall (0..0.30 height)
      const para1 = y1 - wallH1 * 0.30;
      const para2 = y2 - wallH2 * 0.30;
      this._drawQuad(ctx, rx1, y1, rx1 + pw1, y1, rx1 + pw1, para1, rx1, para1, wallCol);
      this._drawQuad(ctx, rx1, y1, rx1, para1, rx2, para2, rx2, y2, ribCol);
      this._drawQuad(ctx, rx1, para1, rx1 + pw1, para1, rx2 + pw2, para2, rx2, para2, lerpColorFast('#7a6c5c', fogColor, f));

      // Stone upper spandrel arch lintel (0.86..1.05 height)
      const lint1 = y1 - wallH1 * 0.86;
      const lint2 = y2 - wallH2 * 0.86;
      this._drawQuad(ctx, rx1, lint1, rx1 + pw1, lint1, rx1 + pw1, wt1, rx1, wt1, wallCol);
      this._drawQuad(ctx, rx1, lint1, rx1, wt1, rx2, wt2, rx2, lint2, wallCol);

      // Proper vertical stone colonnade piers leaving wide open arches showing Baikal & Khamar-Daban!
      if (isRib || (k % 4 === 1)) {
        const pierCol = lerpColorFast('#52473c', fogColor, f);
        const pierSideCol = lerpColorFast('#3f362d', fogColor, f);
        // Front vertical pier face
        this._drawQuad(ctx, rx1, y1, rx1 + pw1, y1, rx1 + pw1, wt1, rx1, wt1, pierCol);
        // Outer receding vertical pier face
        this._drawQuad(ctx, rx1 + pw1, y1, rx1 + pw1, wt1, rx2 + pw2, wt2, rx2 + pw2, y2, pierSideCol);
        // Inner road-facing vertical pier face
        this._drawQuad(ctx, rx1, y1, rx1, wt1, rx2, wt2, rx2, y2, ribCol);
      }
    } else {
      if (sealOuter) {
        this._drawQuad(ctx, rx1, y1, oR1, y1, oR2, y2, rx2, y2, wallCol);
        this._drawQuad(ctx, rx1, wt1, oR1, wt1, oR2, wt2, rx2, wt2, wallCol);
      } else {
        this._drawQuad(ctx, rx1, y1, oR1, y1, oR1, wt1, rx1, wt1, wallCol);
        this._drawQuad(ctx, oR1, y1, oR1, wt1, oR2, wt2, oR2, y2, ribCol);
      }
      this._drawQuad(ctx, rx1, y1, rx1, wt1, rx2, wt2, rx2, y2, isRib ? ribCol : wallCol);
    }

    // Subtle unified 16-bit granite rock grain on close KBZD / stone tunnel walls
    if ((style === 'kbzd' || style === 'stone') && w1 >= 18 && seg.p1.camera.z < SEGMENT_LENGTH * 34) {
      const rockTex = this.atlas && (style === 'kbzd' ? this.atlas.tex_cliff_baikal : this.atlas.tex_cliff_pass);
      if (rockTex && rockTex.canvas) {
        const u0 = ((seg.index % 12) + 12) % 12 / 12;
        const sx = Math.floor(u0 * rockTex.w);
        const sw = Math.max(2, Math.ceil(rockTex.w / 12));
        const stampWallGranite = (bx1, by1, tx1, ty1, tx2, ty2, bx2, by2) => {
          const minX = Math.min(bx1, tx1, tx2, bx2);
          const maxX = Math.max(bx1, tx1, tx2, bx2);
          const minY = Math.min(by1, ty1, ty2, by2);
          const maxY = Math.max(by1, ty1, ty2, by2);
          if (maxX <= minX + 1 || maxY <= minY + 1) return;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bx1, by1);
          ctx.lineTo(tx1, ty1);
          ctx.lineTo(tx2, ty2);
          ctx.lineTo(bx2, by2);
          ctx.closePath();
          ctx.clip();
          ctx.imageSmoothingEnabled = false;
          ctx.globalAlpha = 0.34;
          ctx.drawImage(rockTex.canvas, sx, 0, sw, rockTex.h, minX, minY, maxX - minX, maxY - minY);
          ctx.restore();
        };
        stampWallGranite(lx1, y1, lx1, wt1, lx2, wt2, lx2, y2);
        if (!isWindowRight) {
          stampWallGranite(rx1, y1, rx1, wt1, rx2, wt2, rx2, y2);
        }
      }
    }

    // Orange tile safety stripe (concrete) or neon rails (neon)
    if (stripeCol) {
      const sb1 = y1 - wallH1 * 0.26;
      const st1 = y1 - wallH1 * 0.36;
      const sb2 = y2 - wallH2 * 0.26;
      const st2 = y2 - wallH2 * 0.36;
      this._drawQuad(ctx, lx1, sb1, lx1, st1, lx2, st2, lx2, sb2, stripeCol);
      if (!isWindowRight) {
        this._drawQuad(ctx, rx1, sb1, rx1, st1, rx2, st2, rx2, sb2, stripeCol);
      }
    }

    // VAULTED CEILING ARCH
    if (sealOuter) {
      // Full upper surround mask only when inside tunnel so no sky leaks above ceiling
      const rTop = -10;
      const crownL = -10;
      const crownR = isWindowRight ? rx1 + w1 * 0.35 : INTERNAL_WIDTH + 10;
      const crownR2 = isWindowRight ? rx2 + w2 * 0.35 : INTERNAL_WIDTH + 10;

      ctx.fillStyle = ceilCol;
      ctx.beginPath();
      ctx.moveTo(crownL, rTop);
      ctx.lineTo(crownR, rTop);
      ctx.lineTo(crownR, wt1);
      ctx.lineTo(rx1, wt1);
      ctx.quadraticCurveTo(x1, at1, lx1, wt1);
      ctx.lineTo(crownL, wt1);
      ctx.closePath();
      ctx.fill();

      if (isWindowRight) {
        this._drawQuad(ctx, rx1, wt1, crownR, wt1, crownR2, wt2, rx2, wt2, ceilCol);
      }
    } else {
      // Compact arched outer roof shell when viewed from outside
      const outerArchH1 = archH1 + w1 * 0.24;
      const outerArchH2 = archH2 + w2 * 0.24;
      const outR1 = isWindowRight ? rx1 + w1 * 0.26 : oR1;
      const outR2 = isWindowRight ? rx2 + w2 * 0.26 : oR2;
      ctx.fillStyle = lerpColor(ceilCol, '#3e3a34', 0.25);
      ctx.beginPath();
      ctx.moveTo(oL1, wt1);
      ctx.quadraticCurveTo(x1, y1 - outerArchH1, outR1, wt1);
      ctx.lineTo(outR2, wt2);
      ctx.quadraticCurveTo(x2, y2 - outerArchH2, oL2, wt2);
      ctx.closePath();
      ctx.fill();

      // Front annular arch thickness ring so zero sky crescents peek between tunnel rings
      ctx.fillStyle = ceilCol;
      ctx.beginPath();
      ctx.moveTo(oL1, wt1);
      ctx.quadraticCurveTo(x1, y1 - outerArchH1, outR1, wt1);
      ctx.lineTo(rx1, wt1);
      ctx.quadraticCurveTo(x1, at1, lx1, wt1);
      ctx.closePath();
      ctx.fill();
    }

    // Inner curved ceiling strip between seg.p1 and seg.p2
    ctx.fillStyle = isRib ? ribCol : ceilCol;
    ctx.beginPath();
    ctx.moveTo(lx1, wt1);
    ctx.quadraticCurveTo(x1, at1, rx1, wt1);
    ctx.lineTo(rx2, wt2);
    ctx.quadraticCurveTo(x2, at2, lx2, wt2);
    ctx.closePath();
    ctx.fill();

    // Glowing structural arch rib line every 4 segments
    if (isRib) {
      ctx.strokeStyle = style === 'neon' ? '#00f6ff' : 'rgba(18, 16, 15, 0.72)';
      ctx.lineWidth = Math.max(1, Math.round(w1 * 0.04));
      ctx.beginPath();
      ctx.moveTo(lx1, y1);
      ctx.lineTo(lx1, wt1);
      ctx.quadraticCurveTo(x1, at1, rx1, wt1);
      if (!isWindowRight) ctx.lineTo(rx1, y1);
      ctx.stroke();

      if (style === 'neon') {
        ctx.strokeStyle = '#ff2ec4';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx1 + 2, wt1);
        ctx.quadraticCurveTo(x1, at1 + 2, rx1 - 2, wt1);
        ctx.stroke();
      }
    }

    // Warm glowing ceiling light fixtures every 4 segments + reflective safety alcove markers every 24!
    if (isRib && w1 > 8) {
      const lampY = (wt1 * 0.5 + at1 * 0.5) - (at1 - wt1) * 0.06;
      const pulse = 0.85 + Math.sin(timeSec * 4 + k) * 0.15;
      const lw = Math.max(3, Math.round(w1 * 0.24));
      const lh = Math.max(2, Math.round(w1 * 0.055));

      ctx.globalAlpha = 0.32 * pulse;
      ctx.fillStyle = lampCol;
      ctx.fillRect(Math.round(x1 - lw * 0.9), Math.round(lampY - lh * 0.5), Math.round(lw * 1.8), Math.round(lh * 2.2));

      ctx.globalAlpha = 0.95;
      ctx.fillStyle = style === 'neon' ? '#e8ffff' : '#fff6d8';
      ctx.fillRect(Math.round(x1 - lw * 0.5), Math.round(lampY), lw, lh);
      ctx.globalAlpha = 1;
    }
    if (k % 24 === 0 && w1 > 16) {
      const mCol = style === 'neon' ? '#ff2ec4' : '#ff9922';
      const mw = Math.max(2, Math.round(w1 * 0.04));
      const mh = Math.max(3, Math.round(w1 * 0.12));
      ctx.fillStyle = mCol;
      ctx.fillRect(Math.round(lx1 + 1), Math.round(y1 - wallH1 * 0.42), mw, mh);
      if (!isWindowRight) ctx.fillRect(Math.round(rx1 - mw - 1), Math.round(y1 - wallH1 * 0.42), mw, mh);
    }

    ctx.restore();
  }

  _drawTunnelPortal(ctx, seg, clipY, fogAmount, fogColor) {
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p1.screen.w < 10) return;
    const t = seg.tunnel;
    const style = t.style || 'stone';
    const isWindowRight = Boolean(t.windowRight || style === 'kbzd');
    const cx = seg.p1.screen.x;
    const y = seg.p1.screen.y;
    const w = seg.p1.screen.w;
    const scale = (w / HALF_W) * RES_SCALE;

    const boreW = w * 1.18;
    const wallH = w * 1.05;
    const archH = w * 1.48;
    const moundH = w * 2.15;
    const leftBase = w * 2.95;
    const rightBase = isWindowRight ? w * 1.72 : w * 2.85;

    const f = clamp(fogAmount * 0.82, 0, 0.82);

    // Classical 1811 Irkutsk MOSCOW GATES (Nano Banana transparent 16-bit triumphal arch PNG!)
    if (style === 'moscow_gates') {
      const gateSpr = this.atlas && this.atlas.moscowGates && this.atlas.moscowGates.canvas
        ? this.atlas.moscowGates
        : null;
      ctx.save();
      if (clipY < INTERNAL_HEIGHT) {
        ctx.beginPath();
        ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
        ctx.clip();
      }
      if (gateSpr) {
        // Exact measured arch geometry of moscow_gates_pixel.png (392x342):
        //   central open arch spans x=[0.3571..0.6403] (width=0.2832)
        //   blank cream plaque spans x=[0.3444..0.6531], y=[0.1345..0.2193]
        const gateDrawW = w * 7.55;
        const gateDrawH = gateDrawW * (gateSpr.h / gateSpr.w);
        const gx = Math.round(cx - gateDrawW * 0.5);
        const gy = Math.round(y - gateDrawH + Math.max(2, gateDrawH * 0.01));

        const dw = Math.round(gateDrawW);
        const dh = Math.round(gateDrawH);
        ctx.imageSmoothingEnabled = false;
        if (f > 0.16 && dw > 4 && dh > 4) {
          // Composite atmospheric fog onto a tiny offscreen buffer so ONLY opaque gate pixels tint (zero sky box!)
          if (!this._gateFogCanvas) {
            this._gateFogCanvas = document.createElement('canvas');
            this._gateFogCtx = this._gateFogCanvas.getContext('2d');
          }
          if (this._gateFogCanvas.width !== gateSpr.w || this._gateFogCanvas.height !== gateSpr.h) {
            this._gateFogCanvas.width = gateSpr.w;
            this._gateFogCanvas.height = gateSpr.h;
          }
          const gctx = this._gateFogCtx;
          gctx.globalCompositeOperation = 'source-over';
          gctx.clearRect(0, 0, gateSpr.w, gateSpr.h);
          gctx.imageSmoothingEnabled = false;
          gctx.drawImage(gateSpr.canvas, 0, 0);
          gctx.globalCompositeOperation = 'source-atop';
          gctx.globalAlpha = clamp(f * 0.42, 0, 0.42);
          gctx.fillStyle = fogColor;
          gctx.fillRect(0, 0, gateSpr.w, gateSpr.h);
          gctx.globalAlpha = 1;
          gctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(this._gateFogCanvas, gx, gy, dw, dh);
        } else {
          ctx.drawImage(gateSpr.canvas, gx, gy, dw, dh);
        }

        // Proportional Cyrillic inscription inside the sculpted blank cream cartouche!
        // Scales strictly WITH the plaque (no fixed 13px ceiling!) and fits inside pw * 0.90.
        const pw = gateDrawW * 0.3087;
        const ph = gateDrawH * 0.0848;
        const pCx = gx + gateDrawW * 0.4987;
        const pCy = gy + gateDrawH * 0.1769;
        if (ph >= 8 && pCy + ph * 0.5 > -10 && pCy - ph * 0.5 < INTERNAL_HEIGHT) {
          const text = 'МОСКОВСКIЯ ВОРОТА';
          let fs = Math.max(5, Math.round(ph * 0.52));
          ctx.font = `bold ${fs}px Georgia, "Times New Roman", serif`;
          const tw = ctx.measureText(text).width;
          const maxTw = pw * 0.88;
          if (tw > maxTw && tw > 0) {
            fs = Math.max(5, Math.floor(fs * (maxTw / tw)));
            ctx.font = `bold ${fs}px Georgia, "Times New Roman", serif`;
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = lerpColor('#4a3114', fogColor, clamp(f * 0.58, 0, 0.58));
          ctx.fillText(text, Math.round(pCx), Math.round(pCy + 0.5));
        }
      }
      ctx.restore();
      return;
    }

    let stoneCol = style === 'concrete' ? '#5e636b' : style === 'neon' ? '#1c0b3b' : '#5e554c';
    let rockShade = style === 'concrete' ? '#494e56' : style === 'neon' ? '#120529' : '#4a433b';
    let crestCol = style === 'neon' ? '#2c105c' : '#254a31';
    let rimCol = style === 'concrete' ? '#8b9099' : style === 'neon' ? '#00f6ff' : '#85786b';
    let plaqueBg = style === 'neon' ? '#24084a' : '#0f4739';
    let plaqueBorder = style === 'neon' ? '#ff2ec4' : '#f2f7f4';

    stoneCol = lerpColor(stoneCol, fogColor, f);
    rockShade = lerpColor(rockShade, fogColor, f);
    crestCol = lerpColor(crestCol, fogColor, f);
    rimCol = lerpColor(rimCol, fogColor, f * 0.7);

    const isRockPortal = style === 'kbzd' || style === 'stone' || style === 'concrete';
    const rockTex = isRockPortal && this.atlas
      ? (style === 'kbzd' ? this.atlas.tex_cliff_baikal : this.atlas.tex_cliff_pass)
      : null;

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // Tapered craggy mountain/rock headwall around the tunnel mouth (keeps snow peaks visible above!)
    ctx.beginPath();
    ctx.moveTo(cx - leftBase, y + 4);
    ctx.lineTo(cx - leftBase * 0.86, y - moundH * 0.62);
    ctx.lineTo(cx - w * 1.68, y - moundH * 0.92);
    ctx.lineTo(cx - w * 0.75, y - moundH * 1.04);
    ctx.lineTo(cx + w * 0.35, y - moundH * 0.99);
    ctx.lineTo(cx + w * 1.18, y - moundH * 0.86);
    ctx.lineTo(cx + rightBase * (isWindowRight ? 0.96 : 0.86), y - moundH * (isWindowRight ? 0.72 : 0.58));
    ctx.lineTo(cx + rightBase, y + 4);
    ctx.closePath();

    // Cut out the open arched tunnel bore (evenodd!)
    ctx.moveTo(cx - boreW, y + 2);
    ctx.lineTo(cx - boreW, y - wallH);
    ctx.quadraticCurveTo(cx, y - archH, cx + boreW, y - wallH);
    ctx.lineTo(cx + boreW, y + 2);
    ctx.closePath();

    ctx.fillStyle = stoneCol;
    ctx.fill('evenodd');

    if (rockTex && rockTex.canvas && w >= 10) {
      // Seamless 16-bit granite rock texture matching _drawCliffWall right beside the portal!
      ctx.save();
      ctx.clip('evenodd');
      ctx.imageSmoothingEnabled = false;
      const minX = cx - leftBase;
      const maxX = cx + rightBase;
      const minY = y - moundH * 1.06;
      const maxY = y + 4;
      const tileW = Math.max(24, w * 1.55);
      const cropY = Math.floor(rockTex.h * 0.22);
      const cropH = Math.max(8, rockTex.h - cropY);
      const tileH = Math.max(20, tileW * (cropH / Math.max(1, rockTex.w)));
      for (let ty = minY; ty < maxY; ty += tileH) {
        for (let tx = minX; tx < maxX; tx += tileW) {
          ctx.drawImage(rockTex.canvas, 0, cropY, rockTex.w, cropH, tx, ty, tileW + 1, tileH + 1);
        }
      }
      // Subtle shaded left rock shoulder facet
      ctx.fillStyle = 'rgba(20, 18, 16, 0.24)';
      ctx.beginPath();
      ctx.moveTo(cx - leftBase, y + 4);
      ctx.lineTo(cx - leftBase * 0.86, y - moundH * 0.62);
      ctx.lineTo(cx - boreW - w * 0.25, y - wallH * 0.95);
      ctx.lineTo(cx - boreW - w * 0.16, y + 4);
      ctx.closePath();
      ctx.fill();
      if (f > 0.05) {
        ctx.globalAlpha = clamp(f * 0.85, 0, 0.85);
        ctx.fillStyle = fogColor;
        ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
      }
      ctx.restore();
    } else {
      // Subtle shaded rock facet along outer left shoulder (neon / far LOD)
      ctx.fillStyle = rockShade;
      ctx.beginPath();
      ctx.moveTo(cx - leftBase, y + 4);
      ctx.lineTo(cx - leftBase * 0.86, y - moundH * 0.62);
      ctx.lineTo(cx - boreW - w * 0.25, y - wallH * 0.95);
      ctx.lineTo(cx - boreW - w * 0.16, y + 4);
      ctx.closePath();
      ctx.fill();
    }

    // Scalloped dark-pine forested ridge crest matching _drawCliffWall palette
    if (isRockPortal) {
      const crestDark = lerpColorFast(style === 'kbzd' ? '#1f422b' : '#1b3826', fogColor, f);
      const crestLit = lerpColorFast(style === 'kbzd' ? '#2e5c39' : '#284d33', fogColor, f);
      const ridgePts = [
        [cx - leftBase * 0.86, y - moundH * 0.60],
        [cx - w * 2.15, y - moundH * 0.80],
        [cx - w * 1.68, y - moundH * 0.96],
        [cx - w * 1.22, y - moundH * 1.01],
        [cx - w * 0.75, y - moundH * 1.09],
        [cx - w * 0.20, y - moundH * 1.03],
        [cx + w * 0.35, y - moundH * 1.04],
        [cx + w * 0.78, y - moundH * 0.95],
        [cx + w * 1.18, y - moundH * 0.90],
        [cx + rightBase * (isWindowRight ? 0.95 : 0.85), y - moundH * (isWindowRight ? 0.74 : 0.60)],
      ];
      ctx.fillStyle = crestDark;
      ctx.beginPath();
      ctx.moveTo(ridgePts[0][0], ridgePts[0][1]);
      for (let i = 1; i < ridgePts.length; i++) ctx.lineTo(ridgePts[i][0], ridgePts[i][1]);
      for (let i = ridgePts.length - 1; i >= 0; i--) {
        ctx.lineTo(ridgePts[i][0] * 0.995 + cx * 0.005, ridgePts[i][1] + moundH * 0.14);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = crestLit;
      ctx.lineWidth = Math.max(1, Math.min(2.5, w * 0.015));
      ctx.beginPath();
      ctx.moveTo(ridgePts[0][0], ridgePts[0][1]);
      for (let i = 1; i < ridgePts.length; i++) ctx.lineTo(ridgePts[i][0], ridgePts[i][1]);
      ctx.stroke();
    } else {
      ctx.fillStyle = crestCol;
      ctx.beginPath();
      ctx.moveTo(cx - leftBase * 0.84, y - moundH * 0.60);
      ctx.lineTo(cx - w * 1.68, y - moundH * 0.92);
      ctx.lineTo(cx - w * 0.75, y - moundH * 1.04);
      ctx.lineTo(cx + w * 0.35, y - moundH * 0.99);
      ctx.lineTo(cx + w * 1.18, y - moundH * 0.86);
      ctx.lineTo(cx + w * 0.92, y - moundH * 0.76);
      ctx.lineTo(cx - w * 0.70, y - moundH * 0.88);
      ctx.lineTo(cx - w * 1.50, y - moundH * 0.76);
      ctx.closePath();
      ctx.fill();
    }

    // Dressed stone masonry keystone arch collar around tunnel mouth (+ subtle block joints!)
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = Math.max(2, Math.round(w * 0.14));
    ctx.beginPath();
    ctx.moveTo(cx - boreW - w * 0.04, y);
    ctx.lineTo(cx - boreW - w * 0.04, y - wallH);
    ctx.quadraticCurveTo(cx, y - archH - w * 0.05, cx + boreW + w * 0.04, y - wallH);
    ctx.lineTo(cx + boreW + w * 0.04, y);
    ctx.stroke();

    if (style !== 'neon' && w >= 18) {
      // Warm granite masonry block joints & keystone blocks around KBZD / stone portals
      ctx.strokeStyle = lerpColor('#2d2824', fogColor, f * 0.7);
      ctx.lineWidth = 1;
      for (let b = 0; b <= 6; b++) {
        const u = b / 6;
        const bx = lerp(cx - boreW - w * 0.11, cx - boreW + w * 0.03, 0);
        const by = lerp(y, y - wallH, u);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + w * 0.14, by); ctx.stroke();
        const rx = cx + boreW - w * 0.03;
        ctx.beginPath(); ctx.moveTo(rx, by); ctx.lineTo(rx + w * 0.14, by); ctx.stroke();
      }
      // Keystone crown block
      ctx.fillStyle = lerpColor('#a89e92', fogColor, f * 0.65);
      ctx.fillRect(Math.round(cx - w * 0.10), Math.round(y - archH - w * 0.16), Math.round(w * 0.20), Math.round(w * 0.18));
      ctx.strokeRect(Math.round(cx - w * 0.10), Math.round(y - archH - w * 0.16), Math.round(w * 0.20), Math.round(w * 0.18));
    }

    // Cyrillic tunnel sign plaque centered over the arch
    const name = t.name || 'ТОННЕЛЬ';
    const plaqueW = Math.round(Math.max(46, w * 1.95));
    const plaqueH = Math.round(Math.max(12, w * 0.34));
    const px = Math.round(cx - plaqueW / 2);
    const py = Math.round(y - archH - plaqueH - Math.max(4, w * 0.12));

    if (plaqueH >= 12) {
      ctx.fillStyle = plaqueBg;
      ctx.fillRect(px, py, plaqueW, plaqueH);
      ctx.strokeStyle = plaqueBorder;
      ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
      ctx.strokeRect(px + 1, py + 1, plaqueW - 2, plaqueH - 2);

      let fontSize = Math.max(6, Math.round(plaqueH * 0.52));
      ctx.font = `bold ${fontSize}px monospace`;
      const tw = ctx.measureText(name).width;
      const maxTw = plaqueW * 0.90;
      if (tw > maxTw && tw > 0) {
        fontSize = Math.max(5, Math.floor(fontSize * (maxTw / tw)));
        ctx.font = `bold ${fontSize}px monospace`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(name, Math.round(cx), Math.round(py + plaqueH / 2 + 0.5));
    }

    ctx.restore();
  }

  _drawTunnelExitCollar(ctx, seg, clipY, fogAmount, fogColor) {
    const x = seg.p2.screen.x;
    const y = seg.p2.screen.y;
    const w = seg.p2.screen.w;
    if (w < 6 || y >= clipY) return;
    const boreW = w * 1.18;
    const outerW = w * 1.36;
    const wallH = w * 1.05;
    const archH = w * 1.48;
    const outerArchH = w * 1.66;
    const isGates = seg.tunnel.style === 'moscow_gates';
    const collarCol = lerpColorFast(seg.tunnel.style === 'neon' ? '#00f6ff' : isGates ? '#f5f1e8' : '#85786b', fogColor, clamp(fogAmount * 0.6, 0, 0.6));
    const innerCol = lerpColorFast(seg.tunnel.style === 'neon' ? '#2c105c' : isGates ? '#ba8e3f' : '#4a433b', fogColor, clamp(fogAmount * 0.6, 0, 0.6));

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }
    ctx.fillStyle = collarCol;
    ctx.beginPath();
    ctx.moveTo(x - outerW, y);
    ctx.lineTo(x - outerW, y - wallH);
    ctx.quadraticCurveTo(x, y - outerArchH, x + outerW, y - wallH);
    ctx.lineTo(x + outerW, y);
    ctx.lineTo(x + boreW, y);
    ctx.lineTo(x + boreW, y - wallH);
    ctx.quadraticCurveTo(x, y - archH, x - boreW, y - wallH);
    ctx.lineTo(x - boreW, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = innerCol;
    ctx.lineWidth = Math.max(1, Math.round(w * 0.03));
    ctx.beginPath();
    ctx.moveTo(x - boreW, y);
    ctx.lineTo(x - boreW, y - wallH);
    ctx.quadraticCurveTo(x, y - archH, x + boreW, y - wallH);
    ctx.lineTo(x + boreW, y);
    ctx.stroke();
    ctx.restore();
  }

  _makeProj3D(nearSeg, farSeg) {
    const sN = nearSeg.p1.screen.scale || 1;
    const sF = farSeg.p2.screen.scale || 1;
    const nyf = nearSeg.p1.screen.yf !== undefined ? nearSeg.p1.screen.yf : nearSeg.p1.screen.y;
    const fyf = farSeg.p2.screen.yf !== undefined ? farSeg.p2.screen.yf : farSeg.p2.screen.y;
    return (uLat, vLong, elev = 0) => {
      const denom = (1 - vLong) * sF + vLong * sN;
      const t = denom > 1e-6 ? (vLong * sN) / denom : vLong;
      const sc = lerp(sN, sF, t);
      const cx = lerp(nearSeg.p1.screen.x, farSeg.p2.screen.x, t);
      const cy = lerp(nyf, fyf, t);
      const rw = lerp(nearSeg.p1.screen.w, farSeg.p2.screen.w, t);
      return { x: cx + uLat * rw, y: cy - elev * sc * HALF_H, sc, w: rw };
    };
  }

  _drawYurt3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor) {
    // Low cozy 8-sided cylindrical Buryat yurt (wall 920 + cone 460 = 1380 — strictly lower than 1-story izba 2040!)
    const near = nearSeg.p1.screen;
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 1.88;
    const width = b.width || 0.72;
    const wallH = b.wallHeight || 920;
    const coneH = b.coneHeight || 460;
    const cLat = side * (off + width * 0.5);
    const rx = width * 0.5;
    const rLong = 0.5;
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.80, 0, 0.80);
    const inkCol = lerpColorFast('#2a1d24', fogColor, f * 0.75);

    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    // Soft elliptical ground contact shadow
    const shC = pt(cLat, 0.5, 0);
    const shE = pt(cLat + rx * 1.12, 0.5, 0);
    const shR = Math.max(4, Math.abs(shE.x - shC.x));
    ctx.fillStyle = 'rgba(18, 28, 16, 0.30)';
    ctx.beginPath();
    ctx.ellipse(shC.x, shC.y + 1, shR, Math.max(2, shR * 0.16), 0, 0, Math.PI * 2);
    ctx.fill();

    // Build 8 octagonal ring vertices (angle 0 = +side outward, PI/2 = far, PI = roadward, -PI/2 = near)
    const sides = 8;
    const ring = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      ring.push({ u: cLat + Math.cos(a) * rx, v: 0.5 + Math.sin(a) * rLong, a });
    }

    // Determine which single facet faces both roadward & forward for the carved red Buryat door
    let doorIdx = 0;
    let bestDoorScore = -Infinity;
    for (let k = 0; k < sides; k++) {
      const r0 = ring[k], r1 = ring[(k + 1) % sides];
      const midA = Math.atan2(Math.sin(r0.a) + Math.sin(r1.a), Math.cos(r0.a) + Math.cos(r1.a));
      const roadDot = Math.cos(midA) * (-side);
      const frontDot = -Math.sin(midA);
      const score = roadDot * 0.72 + frontDot * 0.55;
      if (score > bestDoorScore) {
        bestDoorScore = score;
        doorIdx = k;
      }
    }

    // Collect & depth-sort wall facets far-to-near (largest midV first)
    const facets = [];
    for (let k = 0; k < sides; k++) {
      const r0 = ring[k], r1 = ring[(k + 1) % sides];
      const midV = (r0.v + r1.v) * 0.5;
      facets.push({ k, r0, r1, midV });
    }
    facets.sort((a, c) => c.midV - a.midV);

    const texWall = this.atlas && this.atlas.tex_yurt_wall ? this.atlas.tex_yurt_wall : null;
    const texDoor = this.atlas && this.atlas.tex_yurt_door ? this.atlas.tex_yurt_door : null;
    const blueBand = lerpColorFast('#2a5ca8', fogColor, f * 0.75);
    const strapCol = lerpColorFast('#6e4829', fogColor, f * 0.75);

    for (let i = 0; i < facets.length; i++) {
      const { k, r0, r1, midV } = facets[i];
      const b0 = pt(r0.u, r0.v, 0);
      const b1 = pt(r1.u, r1.v, 0);
      const t0 = pt(r0.u, r0.v, wallH);
      const t1 = pt(r1.u, r1.v, wallH);
      if (Math.abs(b1.x - b0.x) < 0.8) continue;

      const midA = Math.atan2(Math.sin(r0.a) + Math.sin(r1.a), Math.cos(r0.a) + Math.cos(r1.a));
      const lit = 0.5 + 0.5 * Math.cos(midA - 0.55);
      const shadeHex = lit > 0.72 ? '#f0e9d8' : lit > 0.42 ? '#dfd6c2' : '#c0b49c';
      const fillCol = lerpColorFast(shadeHex, fogColor, f);

      this._drawQuad(ctx, b0.x, b0.y, b1.x, b1.y, t1.x, t1.y, t0.x, t0.y, fillCol);

      if (near.w > 12 && midV <= 0.74) {
        const useTex = (k === doorIdx && texDoor) ? texDoor : texWall;
        if (useTex && useTex.canvas) {
          const xL = b0.x <= b1.x ? b0 : b1;
          const xR = b0.x <= b1.x ? b1 : b0;
          const topL = b0.x <= b1.x ? t0 : t1;
          const topR = b0.x <= b1.x ? t1 : t0;
          if (xR.x - xL.x >= 3) {
            this._drawPerspectiveQuadTexture(
              ctx, useTex,
              xL.x, xL.y, xR.x, xR.y, topR.y, topL.y,
              0, 1, 0, 1,
              fogColor, fogAmount, 8,
              xL.sc, xR.sc
            );
          }
        }
      } else {
        const m0 = pt(r0.u, r0.v, wallH * 0.84), m1 = pt(r1.u, r1.v, wallH * 0.84);
        const mt0 = pt(r0.u, r0.v, wallH * 0.96), mt1 = pt(r1.u, r1.v, wallH * 0.96);
        this._drawQuad(ctx, m0.x, m0.y, m1.x, m1.y, mt1.x, mt1.y, mt0.x, mt0.y, blueBand);
        const s0 = pt(r0.u, r0.v, wallH * 0.45), s1 = pt(r1.u, r1.v, wallH * 0.45);
        ctx.strokeStyle = strapCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.stroke();
      }
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(t0.x, t0.y); ctx.stroke();
    }

    // Conical 8-gore roof sloping up to wooden toono skylight crown!
    const toonoElev = wallH + coneH * 0.88;
    const crownR = 0.28;
    for (let i = 0; i < facets.length; i++) {
      const { r0, r1 } = facets[i];
      const e0 = pt(r0.u, r0.v, wallH);
      const e1 = pt(r1.u, r1.v, wallH);
      const c0 = pt(cLat + (r0.u - cLat) * crownR, 0.5 + (r0.v - 0.5) * crownR, toonoElev);
      const c1 = pt(cLat + (r1.u - cLat) * crownR, 0.5 + (r1.v - 0.5) * crownR, toonoElev);
      const midA = Math.atan2(Math.sin(r0.a) + Math.sin(r1.a), Math.cos(r0.a) + Math.cos(r1.a));
      const lit = 0.5 + 0.5 * Math.cos(midA - 0.55);
      const rCol = lerpColorFast(lit > 0.68 ? '#f7f2e6' : lit > 0.38 ? '#e5dcc8' : '#c6baa2', fogColor, f);
      this._drawQuad(ctx, e0.x, e0.y, e1.x, e1.y, c1.x, c1.y, c0.x, c0.y, rCol);
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.lineTo(c0.x, c0.y); ctx.stroke();
    }

    // Wooden toono crown ring & crossed skylight spokes
    const tkCenter = pt(cLat, 0.5, toonoElev + coneH * 0.08);
    const tkEdge = pt(cLat + rx * crownR, 0.5, toonoElev);
    const tkRx = Math.max(2, Math.abs(tkEdge.x - tkCenter.x));
    const tkRy = Math.max(1.5, tkRx * 0.32);
    ctx.fillStyle = lerpColorFast('#4a3423', fogColor, f);
    ctx.beginPath();
    ctx.ellipse(tkCenter.x, tkCenter.y, tkRx, tkRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lerpColorFast('#8a5228', fogColor, f);
    ctx.lineWidth = Math.max(1.2, Math.min(3, tkRx * 0.20));
    ctx.stroke();
    if (tkRx >= 5) {
      ctx.strokeStyle = lerpColorFast('#b5753d', fogColor, f);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tkCenter.x - tkRx * 0.78, tkCenter.y); ctx.lineTo(tkCenter.x + tkRx * 0.78, tkCenter.y);
      ctx.moveTo(tkCenter.x, tkCenter.y - tkRy * 0.82); ctx.lineTo(tkCenter.x, tkCenter.y + tkRy * 0.82);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawStupa3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor) {
    // Volumetric stepped 3D white Buddhist stupa (suburgan, height 2600-3400)
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 1.96;
    const width = b.width || 0.58;
    const H = b.height || 2950;
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.80, 0, 0.80);

    const wLit = lerpColorFast('#f7f4ec', fogColor, f);
    const wMid = lerpColorFast('#e2dacb', fogColor, f);
    const wShade = lerpColorFast('#c4bbb0', fogColor, f);
    const goldLit = lerpColorFast('#f0c442', fogColor, f * 0.7);
    const goldShade = lerpColorFast('#bd8a1b', fogColor, f * 0.7);
    const redBand = lerpColorFast('#a8241e', fogColor, f * 0.7);
    const inkCol = lerpColorFast('#2a1d24', fogColor, f * 0.72);
    const drawFront = nearIdx === seg.index;

    const cLat = side * (off + width * 0.5);
    const halfW = width * 0.5;
    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;

    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    const drawBox = (latFrac, longInset, z0, z1, sCol, fCol, tCol) => {
      const iLat = side < 0 ? cLat + halfW * latFrac : cLat - halfW * latFrac;
      const oLat = side < 0 ? cLat - halfW * latFrac : cLat + halfW * latFrac;
      const v0 = longInset;
      const v1 = 1 - longInset;
      const sN0 = pt(iLat, v0, z0), sF0 = pt(iLat, v1, z0);
      const sN1 = pt(iLat, v0, z1), sF1 = pt(iLat, v1, z1);
      this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, sF1.x, sF1.y, sN1.x, sN1.y, sCol);
      if (drawFront) {
        const fO0 = pt(oLat, v0, z0), fO1 = pt(oLat, v0, z1);
        this._drawQuad(ctx, sN0.x, sN0.y, fO0.x, fO0.y, fO1.x, fO1.y, sN1.x, sN1.y, fCol);
        ctx.strokeStyle = inkCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sN0.x, sN0.y); ctx.lineTo(sN1.x, sN1.y); ctx.stroke();
      }
      if (sF1.y < sN1.y) {
        const tO1 = pt(oLat, v0, z1), tO2 = pt(oLat, v1, z1);
        this._drawQuad(ctx, sN1.x, sN1.y, sF1.x, sF1.y, tO2.x, tO2.y, tO1.x, tO1.y, tCol);
      }
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(sF1.x, sF1.y); ctx.stroke();
    };

    drawBox(1.00, 0.00, 0, H * 0.11, wMid, wShade, wLit);
    drawBox(0.86, 0.06, H * 0.11, H * 0.21, wLit, wShade, goldLit);
    drawBox(0.84, 0.07, H * 0.18, H * 0.21, goldLit, goldShade, goldLit);
    drawBox(0.72, 0.13, H * 0.21, H * 0.30, wMid, wShade, wLit);
    drawBox(0.64, 0.17, H * 0.30, H * 0.35, redBand, lerpColorFast('#7d1814', fogColor, f), goldLit);
    drawBox(0.58, 0.20, H * 0.35, H * 0.44, wLit, wShade, wLit);
    drawBox(0.62, 0.18, H * 0.44, H * 0.54, wLit, wMid, wLit);
    drawBox(0.46, 0.25, H * 0.54, H * 0.60, wMid, wShade, wLit);

    const iDome = side < 0 ? cLat + halfW * 0.62 : cLat - halfW * 0.62;
    const n0 = pt(iDome, 0.38, H * 0.41), n1 = pt(iDome, 0.62, H * 0.41);
    const n2 = pt(iDome, 0.62, H * 0.53), n3 = pt(iDome, 0.38, H * 0.53);
    this._drawQuad(ctx, n0.x, n0.y, n1.x, n1.y, n2.x, n2.y, n3.x, n3.y, goldLit);
    const ni0 = pt(iDome, 0.43, H * 0.43), ni1 = pt(iDome, 0.57, H * 0.43);
    const ni2 = pt(iDome, 0.57, H * 0.50), ni3 = pt(iDome, 0.43, H * 0.50);
    this._drawQuad(ctx, ni0.x, ni0.y, ni1.x, ni1.y, ni2.x, ni2.y, ni3.x, ni3.y, redBand);

    drawBox(0.32, 0.32, H * 0.60, H * 0.67, goldLit, goldShade, goldLit);

    const spBaseL = pt(cLat - halfW * 0.24, 0.5, H * 0.67);
    const spBaseR = pt(cLat + halfW * 0.24, 0.5, H * 0.67);
    const spTop = pt(cLat, 0.5, H * 0.96);
    ctx.fillStyle = goldLit;
    ctx.beginPath();
    ctx.moveTo(spBaseL.x, spBaseL.y);
    ctx.lineTo(spBaseR.x, spBaseR.y);
    ctx.lineTo(spTop.x, spTop.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const spW0 = Math.abs(spBaseR.x - spBaseL.x);
    if (spW0 >= 4) {
      ctx.strokeStyle = goldShade;
      for (let r = 1; r <= 5; r++) {
        const t = r / 6;
        const ry = lerp(spBaseL.y, spTop.y, t);
        const rh = (spW0 * (1 - t)) * 0.5;
        ctx.beginPath(); ctx.moveTo(spTop.x - rh, ry); ctx.lineTo(spTop.x + rh, ry); ctx.stroke();
      }
    }
    const orb = pt(cLat, 0.5, H * 0.99);
    const orbR = Math.max(2, spW0 * 0.22);
    ctx.fillStyle = goldLit;
    ctx.beginPath(); ctx.arc(orb.x, orb.y, orbR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = inkCol; ctx.stroke();

    ctx.restore();
  }

  _drawPagoda3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor, timeSec = 0) {
    // Towering multi-tier 3D Buryat-Tibetan pagoda/dugan (2, 3 or 5 tiers, heights 3900-7600!)
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 2.04;
    const width = b.width || 1.14;
    const H = b.height || 5500;
    const tiers = b.tiers || (b.type === 'datsan_dugan_3d' ? 2 : 3);
    const theme = b.roofTheme || (b.type === 'datsan_dugan_3d' ? 'emerald' : 'gold');
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.80, 0, 0.80);
    const drawFront = nearIdx === seg.index;

    const roofPalettes = {
      gold:    { lit: '#e8b632', shade: '#bd8618', under: '#1b6e57', trim: '#ffe478' },
      emerald: { lit: '#1f8a6e', shade: '#14624e', under: '#8a221c', trim: '#f0c442' },
      crimson: { lit: '#b82a24', shade: '#871a15', under: '#1b6e57', trim: '#f0c442' },
    };
    const rp = roofPalettes[theme] || roofPalettes.gold;
    const roofLit = lerpColorFast(rp.lit, fogColor, f);
    const roofShade = lerpColorFast(rp.shade, fogColor, f);
    const roofUnder = lerpColorFast(rp.under, fogColor, f);
    const roofTrim = lerpColorFast(rp.trim, fogColor, f * 0.65);
    const wallFill = lerpColorFast(b.type === 'datsan_dugan_3d' ? '#9e241f' : '#c9a66b', fogColor, f);
    const wallShade = lerpColorFast(b.type === 'datsan_dugan_3d' ? '#7a1a16' : '#9c7e4c', fogColor, f);
    const stoneLit = lerpColorFast('#9e988e', fogColor, f);
    const stoneShade = lerpColorFast('#78726a', fogColor, f);
    const inkCol = lerpColorFast('#261714', fogColor, f * 0.72);
    const goldCol = lerpColorFast('#f2c43d', fogColor, f * 0.65);

    const texSide0 = this.atlas && (b.type === 'datsan_dugan_3d' || theme === 'crimson' ? this.atlas.facade_dugan_wall : this.atlas.facade_pagoda_wall);
    const texSideUp = this.atlas && (this.atlas.facade_pagoda_upper || texSide0);
    const texEnd0 = this.atlas && (b.type === 'datsan_dugan_3d' || theme === 'crimson' ? this.atlas.endwall_dugan_wall : this.atlas.endwall_pagoda_wall);

    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    const innerBase = side * off;
    const outerBase = side * (off + width);
    const cLat = side * (off + width * 0.5);
    const plinthH = Math.min(300, H * 0.06);

    {
      const pN0 = pt(innerBase, 0, 0), pF0 = pt(innerBase, 1, 0);
      const pN1 = pt(innerBase, 0, plinthH), pF1 = pt(innerBase, 1, plinthH);
      this._drawQuad(ctx, pN0.x, pN0.y, pF0.x, pF0.y, pF1.x, pF1.y, pN1.x, pN1.y, stoneLit);
      if (drawFront) {
        const o0 = pt(outerBase, 0, 0), o1 = pt(outerBase, 0, plinthH);
        this._drawQuad(ctx, pN0.x, pN0.y, o0.x, o0.y, o1.x, o1.y, pN1.x, pN1.y, stoneShade);
      }
      const stOut = innerBase - side * 0.14;
      const st0 = pt(stOut, 0.36, 0), st1 = pt(stOut, 0.64, 0);
      const st2 = pt(innerBase, 0.64, plinthH * 0.92), st3 = pt(innerBase, 0.36, plinthH * 0.92);
      this._drawQuad(ctx, st0.x, st0.y, st1.x, st1.y, st2.x, st2.y, st3.x, st3.y, lerpColorFast('#bdb6ab', fogColor, f));
    }

    const stackTop = H * 0.87;
    const stackH = stackTop - plinthH;
    const weights = [];
    let wSum = 0;
    for (let t = 0; t < tiers; t++) {
      const wt = t === 0 ? 1.42 : Math.max(0.72, 1.0 - (t - 1) * 0.10);
      weights.push(wt);
      wSum += wt;
    }

    const tierBounds = (ti) => {
      const latIn = ti * (width * (tiers >= 5 ? 0.082 : 0.105));
      const longIn = Math.min(0.28, ti * (tiers >= 5 ? 0.055 : 0.08));
      return {
        tInner: innerBase + side * latIn,
        tOuter: outerBase - side * latIn,
        v0: longIn,
        v1: 1 - longIn,
      };
    };

    let zCursor = plinthH;
    for (let t = 0; t < tiers; t++) {
      const tierH = stackH * (weights[t] / wSum);
      // Seat upper tiers 35 units INSIDE previous roof top so zero daylight gap can ever open!
      const zBase = t === 0 ? plinthH : (zCursor - 35);
      const wallTop = zCursor + tierH * 0.64;
      const roofTop = zCursor + tierH;

      const { tInner, tOuter, v0, v1 } = tierBounds(t);
      const topBox = t < tiers - 1
        ? tierBounds(t + 1)
        : { tInner: cLat - side * width * 0.04, tOuter: cLat + side * width * 0.04, v0: v0 + 0.14, v1: v1 - 0.14 };

      // Solid opaque wall box [zBase .. wallTop]
      const wN0 = pt(tInner, v0, zBase), wF0 = pt(tInner, v1, zBase);
      const wN1 = pt(tInner, v0, wallTop), wF1 = pt(tInner, v1, wallTop);
      this._drawQuad(ctx, wN0.x, wN0.y, wF0.x, wF0.y, wF1.x, wF1.y, wN1.x, wN1.y, wallFill);

      const sideTex = (t === 0 ? texSide0 : texSideUp) || texSide0;
      if (sideTex && sideTex.canvas && Math.abs(wF0.x - wN0.x) >= 3) {
        const xL = wN0.x <= wF0.x ? wN0 : wF0;
        const xR = wN0.x <= wF0.x ? wF0 : wN0;
        const topL = wN0.x <= wF0.x ? wN1 : wF1;
        const topR = wN0.x <= wF0.x ? wF1 : wN1;
        this._drawPerspectiveQuadTexture(
          ctx, sideTex,
          xL.x, xL.y, xR.x, xR.y, topR.y, topL.y,
          0, 1, 0, 1,
          fogColor, fogAmount, t === 0 ? 16 : 8,
          xL.sc, xR.sc
        );
      }

      if (drawFront) {
        const o0 = pt(tOuter, v0, zBase), o1 = pt(tOuter, v0, wallTop);
        this._drawQuad(ctx, wN0.x, wN0.y, o0.x, o0.y, o1.x, o1.y, wN1.x, wN1.y, wallShade);
        if (texEnd0 && texEnd0.canvas && Math.abs(o0.x - wN0.x) >= 4) {
          const xL = wN0.x <= o0.x ? wN0 : o0;
          const xR = wN0.x <= o0.x ? o0 : wN0;
          const topL = wN0.x <= o0.x ? wN1 : o1;
          const topR = wN0.x <= o0.x ? o1 : wN1;
          this._drawPerspectiveQuadTexture(
            ctx, texEnd0,
            xL.x, xL.y, xR.x, xR.y, topR.y, topL.y,
            0, 1, 0, 1,
            fogColor, clamp(fogAmount + 0.08, 0, 0.85), 6,
            xL.sc, xR.sc
          );
        }
        ctx.strokeStyle = inkCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(wN0.x, wN0.y); ctx.lineTo(wN1.x, wN1.y); ctx.stroke();
      }

      // Solid interlocking 4-sided 3D Hipped Frustum Roof capping wallTop flush to next tier!
      const eaveZ = wallTop - 40;
      const eaveLat = width * Math.max(0.11, 0.19 - t * 0.015);
      const eaveLong = 0.075;
      const eaveInner = tInner - side * eaveLat;
      const eaveOuter = tOuter + side * eaveLat;
      const ev0 = Math.max(-0.07, v0 - eaveLong);
      const ev1 = Math.min(1.07, v1 + eaveLong);

      // A) Underside soffit quads sealing wall <-> eave overhang
      const reN = pt(eaveInner, ev0, eaveZ);
      const reF = pt(eaveInner, ev1, eaveZ);
      this._drawQuad(ctx, wN1.x, wN1.y, wF1.x, wF1.y, reF.x, reF.y, reN.x, reN.y, roofUnder);
      let reO = null;
      if (drawFront) {
        const wO1 = pt(tOuter, v0, wallTop);
        reO = pt(eaveOuter, ev0, eaveZ);
        this._drawQuad(ctx, wN1.x, wN1.y, wO1.x, wO1.y, reO.x, reO.y, reN.x, reN.y, roofUnder);
      }

      // B) Receding road-facing hip trapezoid meeting next tier's exact wall footprint!
      const rtN = pt(topBox.tInner, topBox.v0, roofTop);
      const rtF = pt(topBox.tInner, topBox.v1, roofTop);
      this._drawQuad(ctx, reN.x, reN.y, reF.x, reF.y, rtF.x, rtF.y, rtN.x, rtN.y, roofLit);

      // Tile rib lines (LOD-gated)
      if (nearSeg.p1.screen.w > 16 && Math.abs(reF.x - reN.x) > 10) {
        ctx.strokeStyle = roofShade;
        ctx.lineWidth = 1;
        for (let rs = 1; rs < 6; rs++) {
          const fu = rs / 6;
          ctx.beginPath();
          ctx.moveTo(lerp(reN.x, reF.x, fu), lerp(reN.y, reF.y, fu));
          ctx.lineTo(lerp(rtN.x, rtF.x, fu), lerp(rtN.y, rtF.y, fu));
          ctx.stroke();
        }
      }

      // C) Shaded front hip trapezoid meeting next tier's front wall flush!
      if (drawFront && reO) {
        const rtO = pt(topBox.tOuter, topBox.v0, roofTop);
        this._drawQuad(ctx, reN.x, reN.y, reO.x, reO.y, rtO.x, rtO.y, rtN.x, rtN.y, roofShade);
        ctx.strokeStyle = roofTrim;
        ctx.lineWidth = Math.max(1.2, Math.min(2.6, nearSeg.p1.screen.w * 0.015));
        ctx.beginPath(); ctx.moveTo(reN.x, reN.y); ctx.lineTo(reO.x, reO.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(reN.x, reN.y); ctx.lineTo(rtN.x, rtN.y); ctx.stroke();
      }

      // Golden eave rim & upper ridge crest
      ctx.strokeStyle = roofTrim;
      ctx.lineWidth = Math.max(1.2, Math.min(3.0, nearSeg.p1.screen.w * 0.018));
      ctx.beginPath(); ctx.moveTo(reN.x, reN.y); ctx.lineTo(reF.x, reF.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rtN.x, rtN.y); ctx.lineTo(rtF.x, rtF.y); ctx.stroke();

      // D) Delicate upturned golden corner horns ONLY at the eave corners (never lifting whole roof!)
      const drawHorn = (eLat, eV, dirLong) => {
        const base = pt(eLat, eV, eaveZ);
        const tip = pt(eLat - side * eaveLat * 0.24, eV + dirLong * 0.025, eaveZ + 52);
        ctx.strokeStyle = roofTrim;
        ctx.lineWidth = Math.max(1.2, Math.min(2.5, base.w * 0.015));
        ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
      };
      drawHorn(eaveInner, ev0, -1);
      drawHorn(eaveInner, ev1, 1);

      if (nearSeg.p1.screen.w > 18 && t <= 1) {
        for (const lv of [ev0 + 0.05, ev1 - 0.05]) {
          const anchor = pt(eaveInner, lv, eaveZ);
          const sw = Math.sin(timeSec * 3.0 + (b.seed || 0) + lv * 5 + t) * 1.6;
          const lr = Math.max(2, Math.min(5, anchor.w * 0.032));
          ctx.fillStyle = lerpColorFast('#e02822', fogColor, f * 0.5);
          ctx.beginPath();
          ctx.ellipse(anchor.x + sw, anchor.y + lr * 1.2, lr * 0.85, lr * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (t === 0 && tiers >= 3 && nearSeg.p1.screen.w > 14) {
        const dc = pt(eaveInner, 0.5, eaveZ + 92);
        const dr = Math.max(3, Math.min(10, dc.w * 0.062));
        ctx.strokeStyle = goldCol;
        ctx.lineWidth = Math.max(1.2, dr * 0.24);
        ctx.beginPath(); ctx.arc(dc.x, dc.y, dr, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = lerpColorFast('#8f1c16', fogColor, f * 0.6);
        ctx.beginPath(); ctx.arc(dc.x, dc.y, dr * 0.36, 0, Math.PI * 2); ctx.fill();
      }

      zCursor += tierH;
    }

    // Slender multi-ringed golden Tibetan ganjira spire (no chunky pawn-piece ball!)
    const spHalf = width * 0.052;
    const spBaseL = pt(cLat - spHalf, 0.5, stackTop - 20);
    const spBaseR = pt(cLat + spHalf, 0.5, stackTop - 20);
    const spPeak = pt(cLat, 0.5, H);
    const spW = Math.max(2, Math.abs(spBaseR.x - spBaseL.x));
    ctx.fillStyle = goldCol;
    ctx.beginPath();
    ctx.moveTo(spBaseL.x, spBaseL.y);
    ctx.lineTo(spBaseR.x, spBaseR.y);
    ctx.lineTo(spPeak.x, spPeak.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Two delicate horizontal lotus collar rings near base of ganjira needle
    for (const frac of [0.16, 0.34]) {
      const ry = lerp(spBaseL.y, spPeak.y, frac);
      const rh = spW * (0.58 - frac * 0.45);
      ctx.strokeStyle = roofTrim;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(spPeak.x - rh, ry); ctx.lineTo(spPeak.x + rh, ry); ctx.stroke();
    }
    const orbR = clamp(spW * 0.22, 1.5, 3.6);
    ctx.fillStyle = lerpColorFast('#ffe97d', fogColor, f * 0.45);
    ctx.beginPath(); ctx.arc(spPeak.x, spPeak.y, orbR, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  _drawIceTent3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor) {
    // Colorful Baikal Ice 3D winter fishing tents: "cube" (pop-up square) & "dome" (6-sided lotus)!
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 1.9;
    const width = b.width || 0.30;
    const wallH = b.wallHeight || 760;
    const roofH = b.roofHeight || 290;
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.72, 0, 0.72);
    const drawFront = nearIdx === seg.index;

    const palettes = {
      orange: { lit: '#f57622', shade: '#bf5012', roof: '#fff5e6' },
      yellow: { lit: '#f5cf27', shade: '#c29a11', roof: '#2165b5' },
      blue:   { lit: '#257be0', shade: '#17549e', roof: '#edf6ff' },
      red:    { lit: '#e03131', shade: '#a61c1c', roof: '#f7f4f0' },
      lime:   { lit: '#57c92a', shade: '#398f19', roof: '#e8f7e4' },
      teal:   { lit: '#18a8a3', shade: '#0f736f', roof: '#fff08c' },
    };
    const pal = palettes[b.color] || palettes.orange;
    const cLit = lerpColorFast(pal.lit, fogColor, f);
    const cShade = lerpColorFast(pal.shade, fogColor, f);
    const cRoof = lerpColorFast(pal.roof, fogColor, f);
    const snowCol = lerpColorFast('#edf7ff', fogColor, f * 0.5);
    const inkCol = lerpColorFast('#232a36', fogColor, f * 0.7);
    const refCol = lerpColorFast('#ffffff', fogColor, f * 0.35);
    const glowCol = lerpColorFast('#ffcf5c', fogColor, f * 0.3);

    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    const cLat = side * (off + width * 0.5);
    const halfW = width * 0.5;
    const innerLat = side * off;
    const outerLat = side * (off + width);

    // Subtle crisp ice shadow under tent
    const shC = pt(cLat, 0.5, 0);
    const shE = pt(cLat + halfW * 1.15, 0.5, 0);
    const shR = Math.max(4, Math.abs(shE.x - shC.x));
    ctx.fillStyle = 'rgba(22, 62, 102, 0.28)';
    ctx.beginPath();
    ctx.ellipse(shC.x, shC.y + 1, shR, Math.max(2, shR * 0.16), 0, 0, Math.PI * 2);
    ctx.fill();

    if (b.shape === 'dome') {
      // 6-sided faceted lotus umbrella tent
      const sides = 6;
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        ring.push({ u: cLat + Math.cos(a) * halfW, v: 0.5 + Math.sin(a) * 0.5, a });
      }
      const facets = [];
      for (let k = 0; k < sides; k++) {
        const r0 = ring[k], r1 = ring[(k + 1) % sides];
        facets.push({ k, r0, r1, midV: (r0.v + r1.v) * 0.5 });
      }
      facets.sort((a, c) => c.midV - a.midV);
      const peak = pt(cLat, 0.5, wallH + roofH);

      for (let i = 0; i < facets.length; i++) {
        const { r0, r1 } = facets[i];
        const b0 = pt(r0.u, r0.v, 0), b1 = pt(r1.u, r1.v, 0);
        const t0 = pt(r0.u, r0.v, wallH), t1 = pt(r1.u, r1.v, wallH);
        const midA = Math.atan2(Math.sin(r0.a) + Math.sin(r1.a), Math.cos(r0.a) + Math.cos(r1.a));
        const lit = 0.5 + 0.5 * Math.cos(midA - 0.5);
        this._drawQuad(ctx, b0.x, b0.y, b1.x, b1.y, t1.x, t1.y, t0.x, t0.y, lit > 0.5 ? cLit : cShade);
        // White snow-bank skirt around bottom edge of each lotus gore
        const sn0 = pt(r0.u, r0.v, wallH * 0.16), sn1 = pt(r1.u, r1.v, wallH * 0.16);
        this._drawQuad(ctx, b0.x, b0.y, b1.x, b1.y, sn1.x, sn1.y, sn0.x, sn0.y, snowCol);
        // Pyramid roof triangle gore
        ctx.fillStyle = lit > 0.5 ? cRoof : lerpColorFast(pal.roof, pal.shade, 0.28);
        ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(peak.x, peak.y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = inkCol; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(t0.x, t0.y); ctx.lineTo(peak.x, peak.y); ctx.stroke();
      }
      // Bright top hub finial cap
      const finR = clamp(peak.w * 0.025, 1.4, 3.0);
      ctx.fillStyle = refCol;
      ctx.beginPath(); ctx.arc(peak.x, peak.y, finR, 0, Math.PI * 2); ctx.fill();
    } else {
      // Classic Baikal winter "Cube" tent with pitched pop-up hub roof, snow skirt & zipper door!
      const sN0 = pt(innerLat, 0, 0), sF0 = pt(innerLat, 1, 0);
      const sN1 = pt(innerLat, 0, wallH), sF1 = pt(innerLat, 1, wallH);
      const peak = pt(cLat, 0.5, wallH + roofH);
      // Road-facing wall
      this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, sF1.x, sF1.y, sN1.x, sN1.y, cLit);
      // White reflective safety band
      const rbN0 = pt(innerLat, 0, wallH * 0.68), rbF0 = pt(innerLat, 1, wallH * 0.68);
      const rbN1 = pt(innerLat, 0, wallH * 0.78), rbF1 = pt(innerLat, 1, wallH * 0.78);
      this._drawQuad(ctx, rbN0.x, rbN0.y, rbF0.x, rbF0.y, rbF1.x, rbF1.y, rbN1.x, rbN1.y, refCol);
      // White snow-bank skirt around bottom edge
      const snN1 = pt(innerLat, 0, wallH * 0.16), snF1 = pt(innerLat, 1, wallH * 0.16);
      this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, snF1.x, snF1.y, snN1.x, snN1.y, snowCol);
      // Subtle pop-up hub fiberglass X-cross ribs on road-facing wall
      ctx.save();
      ctx.globalAlpha = 0.32;
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(snN1.x, snN1.y); ctx.lineTo(sF1.x, sF1.y);
      ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(snF1.x, snF1.y);
      ctx.stroke();
      ctx.restore();

      // Cozy warm glowing stove/lantern window on road-facing wall!
      const w0 = pt(innerLat, 0.24, wallH * 0.36), w1 = pt(innerLat, 0.44, wallH * 0.36);
      const w2 = pt(innerLat, 0.44, wallH * 0.58), w3 = pt(innerLat, 0.24, wallH * 0.58);
      this._drawQuad(ctx, w0.x, w0.y, w1.x, w1.y, w2.x, w2.y, w3.x, w3.y, glowCol);

      // Front face with dark zippered entrance arch
      if (drawFront) {
        const o0 = pt(outerLat, 0, 0), o1 = pt(outerLat, 0, wallH);
        this._drawQuad(ctx, sN0.x, sN0.y, o0.x, o0.y, o1.x, o1.y, sN1.x, sN1.y, cShade);
        const so1 = pt(outerLat, 0, wallH * 0.16);
        this._drawQuad(ctx, sN0.x, sN0.y, o0.x, o0.y, so1.x, so1.y, snN1.x, snN1.y, snowCol);
        // Entrance door (taller proportional zipper flap!)
        const d0 = pt(lerp(innerLat, outerLat, 0.28), 0, 0);
        const d1 = pt(lerp(innerLat, outerLat, 0.72), 0, 0);
        const d2 = pt(lerp(innerLat, outerLat, 0.62), 0, wallH * 0.76);
        const d3 = pt(lerp(innerLat, outerLat, 0.38), 0, wallH * 0.76);
        this._drawQuad(ctx, d0.x, d0.y, d1.x, d1.y, d2.x, d2.y, d3.x, d3.y, inkCol);
        // Front pitched roof triangle
        ctx.fillStyle = lerpColorFast(pal.roof, pal.shade, 0.22);
        ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(o1.x, o1.y); ctx.lineTo(peak.x, peak.y); ctx.closePath(); ctx.fill();
      }
      // Road-facing pitched roof triangle
      ctx.fillStyle = cRoof;
      ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(sF1.x, sF1.y); ctx.lineTo(peak.x, peak.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkCol; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sN0.x, sN0.y); ctx.lineTo(sN1.x, sN1.y); ctx.lineTo(peak.x, peak.y); ctx.lineTo(sF1.x, sF1.y); ctx.stroke();
      // Small roof vent / hub cap at apex
      const capR = clamp(peak.w * 0.024, 1.4, 3.0);
      ctx.fillStyle = inkCol;
      ctx.beginPath(); ctx.arc(peak.x, peak.y, capR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  _drawKiosk3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor) {
    // Cozy 3D Siberian village roadside kiosk ("Ларёк") with projecting striped awning & lit counter!
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 1.76;
    const width = b.width || 0.62;
    const H = b.height || 1520;
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.78, 0, 0.78);
    const drawFront = nearIdx === seg.index;

    const tex = this.atlas && this.atlas.facade_kiosk && this.atlas.facade_kiosk.canvas ? this.atlas.facade_kiosk : null;
    const ewTex = this.atlas && this.atlas.endwall_kiosk && this.atlas.endwall_kiosk.canvas ? this.atlas.endwall_kiosk : null;
    const wallCol = lerpColorFast('#7d5636', fogColor, f);
    const sideCol = lerpColorFast('#5f3e26', fogColor, f);
    const trimCol = lerpColorFast('#2a9da6', fogColor, f);
    const roofCol = lerpColorFast('#396c73', fogColor, f);
    const inkCol = lerpColorFast('#241812', fogColor, f * 0.7);

    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    const iLat = side * off;
    const oLat = side * (off + width);
    const sN0 = pt(iLat, 0, 0), sF0 = pt(iLat, 1, 0);
    const sN1 = pt(iLat, 0, H), sF1 = pt(iLat, 1, H);
    // Solid road-facing booth wall
    this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, sF1.x, sF1.y, sN1.x, sN1.y, wallCol);
    if (tex && Math.abs(sF0.x - sN0.x) > 4 && Math.abs(sN0.y - sN1.y) > 6) {
      this._drawPerspectiveQuadTexture(ctx, tex, sN0.x, sN0.y, sF0.x, sF0.y, sF1.y, sN1.y, 0, 1, 0, 1, fogColor, fogAmount, 16, sN0.sc, sF0.sc);
    }

    // End-wall facing the player
    if (drawFront) {
      const o0 = pt(oLat, 0, 0), o1 = pt(oLat, 0, H);
      this._drawQuad(ctx, sN0.x, sN0.y, o0.x, o0.y, o1.x, o1.y, sN1.x, sN1.y, sideCol);
      if (ewTex && ewTex.loaded && Math.abs(o0.x - sN0.x) > 4 && Math.abs(sN0.y - sN1.y) > 6) {
        const xL = Math.min(sN0.x, o0.x), fw = Math.abs(o0.x - sN0.x), fh = sN0.y - sN1.y;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(ewTex.canvas, xL, sN1.y, fw, fh);
      }
      ctx.strokeStyle = inkCol; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sN0.x, sN0.y); ctx.lineTo(o0.x, o0.y); ctx.lineTo(o1.x, o1.y); ctx.lineTo(sN1.x, sN1.y); ctx.closePath(); ctx.stroke();
    }

    // Flat overhanging turquoise-trimmed roof cap
    const rN = pt(oLat, 0, H + 60), rF = pt(oLat, 1, H + 60);
    const riN = pt(iLat - side * 0.08, 0, H + 40), riF = pt(iLat - side * 0.08, 1, H + 40);
    this._drawQuad(ctx, riN.x, riN.y, riF.x, riF.y, rF.x, rF.y, rN.x, rN.y, roofCol);

    // Projecting striped red-white awning jutting toward road!
    const awZTop = H * 0.72, awZBot = H * 0.56;
    const awOutLat = iLat - side * 0.14;
    const aN0 = pt(iLat, 0.04, awZTop), aF0 = pt(iLat, 0.96, awZTop);
    const aN1 = pt(awOutLat, 0.04, awZBot), aF1 = pt(awOutLat, 0.96, awZBot);
    for (let s = 0; s < 6; s++) {
      const u0 = s / 6, u1 = (s + 1) / 6;
      const p0 = { x: lerp(aN0.x, aF0.x, u0), y: lerp(aN0.y, aF0.y, u0) };
      const p1 = { x: lerp(aN0.x, aF0.x, u1), y: lerp(aN0.y, aF0.y, u1) };
      const p2 = { x: lerp(aN1.x, aF1.x, u1), y: lerp(aN1.y, aF1.y, u1) };
      const p3 = { x: lerp(aN1.x, aF1.x, u0), y: lerp(aN1.y, aF1.y, u0) };
      this._drawQuad(ctx, p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, lerpColorFast(s % 2 === 0 ? '#d93636' : '#f7f3eb', fogColor, f));
    }

    // Bright turquoise-framed rooftop sign fascia ("ПОЗЫ" / "ПРОДУКТЫ" / "БАЙКАЛ")
    if (drawFront && Math.abs(sF0.x - sN0.x) > 12) {
      const signLabels = ['ПОЗЫ', 'ПРОДУКТЫ', 'БАЙКАЛ'];
      const label = signLabels[Math.abs(b.seed || 0) % signLabels.length];
      const sc = pt(iLat, 0.5, H + 150);
      const sw = clamp(Math.abs(sF0.x - sN0.x) * 0.72, 18, 52);
      const sh = clamp(sw * 0.28, 7, 13);
      ctx.fillStyle = trimCol;
      ctx.fillRect(Math.round(sc.x - sw * 0.5), Math.round(sc.y - sh), Math.round(sw), Math.round(sh));
      ctx.strokeStyle = lerpColorFast('#fff2b2', fogColor, f * 0.4);
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(sc.x - sw * 0.5), Math.round(sc.y - sh), Math.round(sw), Math.round(sh));
      if (sh >= 9) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(5, Math.round(sh * 0.62))}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, Math.round(sc.x), Math.round(sc.y - sh * 0.5));
      }
    }

    ctx.restore();
  }

  _drawIceTownBuilding3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor, timeSec = 0) {
    // Translucent glowing crystal Baikal Ice Town izbas & LED-lit columns!
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 2.15;
    const width = b.width || (b.type === 'ice_column_3d' ? 0.28 : 0.94);
    const H = b.height || (b.type === 'ice_column_3d' ? 2350 : 2200);
    const isCol = b.type === 'ice_column_3d';
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.72, 0, 0.72);
    const drawFront = nearIdx === seg.index;

    const pulse = 0.75 + 0.25 * Math.sin(timeSec * 3.2 + (b.seed || 0) * 0.6);
    const iceLit = lerpColorFast('#7ce6ff', fogColor, f * 0.7);
    const iceShade = lerpColorFast('#309bd1', fogColor, f * 0.7);
    const iceTop = lerpColorFast('#e6fbff', fogColor, f * 0.5);
    const ledCol = lerpColorFast((b.seed || 0) % 2 === 0 ? '#ffe680' : '#4ef5ff', fogColor, f * 0.35);
    const inkCol = lerpColorFast('#13466b', fogColor, f * 0.7);

    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    const iLat = side * off;
    const oLat = side * (off + width);
    const cLat = side * (off + width * 0.5);
    const sN0 = pt(iLat, 0, 0), sF0 = pt(iLat, 1, 0);
    const sN1 = pt(iLat, 0, H), sF1 = pt(iLat, 1, H);

    if (isCol) {
      // Faceted glowing crystal ice column with stepped plinth & LED finial!
      const pN0 = pt(iLat - side * 0.05, 0, 0), pF0 = pt(iLat - side * 0.05, 1, 0);
      const pN1 = pt(iLat - side * 0.05, 0, H * 0.14), pF1 = pt(iLat - side * 0.05, 1, H * 0.14);
      this._drawQuad(ctx, pN0.x, pN0.y, pF0.x, pF0.y, pF1.x, pF1.y, pN1.x, pN1.y, iceShade);
      this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, sF1.x, sF1.y, sN1.x, sN1.y, iceLit);
      if (drawFront) {
        const o0 = pt(oLat, 0, 0), o1 = pt(oLat, 0, H);
        this._drawQuad(ctx, sN0.x, sN0.y, o0.x, o0.y, o1.x, o1.y, sN1.x, sN1.y, iceShade);
      }
      // Glowing crystal crown & warm/cyan LED cap
      const peak = pt(cLat, 0.5, H + 340);
      ctx.fillStyle = iceTop;
      ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(sF1.x, sF1.y); ctx.lineTo(peak.x, peak.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkCol; ctx.lineWidth = 1; ctx.stroke();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = ledCol;
      const orbR = clamp(peak.w * 0.036, 2, 5.5);
      ctx.beginPath(); ctx.arc(peak.x, peak.y, orbR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    // Crystal ice log cabin (ice_izba_3d) using baked translucent ice block facade + icicles!
    const tex = this.atlas && this.atlas.facade_ice_izba && this.atlas.facade_ice_izba.canvas ? this.atlas.facade_ice_izba : null;
    this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, sF1.x, sF1.y, sN1.x, sN1.y, iceLit);
    if (tex && Math.abs(sF0.x - sN0.x) > 4 && Math.abs(sN0.y - sN1.y) > 6) {
      this._drawPerspectiveQuadTexture(ctx, tex, sN0.x, sN0.y, sF0.x, sF0.y, sF1.y, sN1.y, 0, 1, 0, 1, fogColor, fogAmount, 24, sN0.sc, sF0.sc);
    }
    if (drawFront) {
      const o0 = pt(oLat, 0, 0), o1 = pt(oLat, 0, H);
      this._drawQuad(ctx, sN0.x, sN0.y, o0.x, o0.y, o1.x, o1.y, sN1.x, sN1.y, iceShade);
      // Glowing arched ice door on front wall
      const d0 = pt(lerp(iLat, oLat, 0.30), 0, 0);
      const d1 = pt(lerp(iLat, oLat, 0.70), 0, 0);
      const d2 = pt(lerp(iLat, oLat, 0.68), 0, H * 0.44);
      const d3 = pt(lerp(iLat, oLat, 0.32), 0, H * 0.44);
      ctx.globalAlpha = pulse;
      this._drawQuad(ctx, d0.x, d0.y, d1.x, d1.y, d2.x, d2.y, d3.x, d3.y, ledCol);
      ctx.globalAlpha = 1;
      const gPeak = pt(cLat, 0, H + 680);
      ctx.fillStyle = iceTop;
      ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(o1.x, o1.y); ctx.lineTo(gPeak.x, gPeak.y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkCol; ctx.lineWidth = 1; ctx.stroke();
    }
    // Translucent pitched ice roof ridge + shimmering snow trim
    const rN = pt(cLat, 0, H + 680), rF = pt(cLat, 1, H + 680);
    this._drawQuad(ctx, sN1.x, sN1.y, sF1.x, sF1.y, rF.x, rF.y, rN.x, rN.y, iceTop);
    ctx.strokeStyle = inkCol; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(rN.x, rN.y); ctx.lineTo(rF.x, rF.y); ctx.lineTo(sF1.x, sF1.y); ctx.closePath(); ctx.stroke();

    ctx.restore();
  }

  _drawSynthBuilding3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor, timeSec = 0) {
    // 3D Retrowave neon towers/arcades & Vaporwave pastel marble plazas/atriums!
    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 2.02;
    const width = b.width || 1.12;
    const H = b.height || 4200;
    const isRetro = b.type.startsWith('retro_');
    const isTower = b.type === 'retro_tower_3d';
    const pt = this._makeProj3D(nearSeg, farSeg);
    const f = clamp(fogAmount * 0.78, 0, 0.78);
    const drawFront = nearIdx === seg.index;

    const texKey = b.type === 'retro_tower_3d'
      ? 'facade_retro_tower'
      : b.type === 'retro_arcade_3d'
        ? 'facade_retro_arcade'
        : b.type === 'vapor_plaza_3d'
          ? 'facade_vapor_plaza'
          : 'facade_vapor_atrium';
    const tex = this.atlas && this.atlas[texKey] && this.atlas[texKey].canvas ? this.atlas[texKey] : null;

    const sideBase = lerpColorFast(isRetro ? '#180d36' : '#ebd0e2', fogColor, f);
    const frontBase = lerpColorFast(isRetro ? '#100826' : '#c9b0c7', fogColor, f);
    const roofCol = lerpColorFast(isRetro ? '#28114d' : '#7ae6e0', fogColor, f);
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 3.5 + (b.seed || 0) * 0.4);
    const neonTrim = isRetro
      ? ((b.seed || 0) % 2 === 0 ? '#2df7ff' : '#ff2ea6')
      : '#ff8fd4';
    const trimCol = lerpColorFast(neonTrim, fogColor, f * (isRetro ? 0.35 : 0.65));
    const inkCol = lerpColorFast(isRetro ? '#0a041c' : '#3d284d', fogColor, f * 0.7);

    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    ctx.save();
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    const iLat = side * off;
    const oLat = side * (off + width);
    const sN0 = pt(iLat, 0, 0), sF0 = pt(iLat, 1, 0);
    const sN1 = pt(iLat, 0, H), sF1 = pt(iLat, 1, H);
    this._drawQuad(ctx, sN0.x, sN0.y, sF0.x, sF0.y, sF1.x, sF1.y, sN1.x, sN1.y, sideBase);

    if (tex && Math.abs(sF0.x - sN0.x) >= 4) {
      const xL = sN0.x <= sF0.x ? sN0 : sF0;
      const xR = sN0.x <= sF0.x ? sF0 : sN0;
      const topL = sN0.x <= sF0.x ? sN1 : sF1;
      const topR = sN0.x <= sF0.x ? sF1 : sN1;
      this._drawPerspectiveQuadTexture(ctx, tex, xL.x, xL.y, xR.x, xR.y, topR.y, topL.y, 0, 1, 0, 1, fogColor, fogAmount, 12, xL.sc, xR.sc);
    }

    if (drawFront) {
      const o0 = pt(oLat, 0, 0), o1 = pt(oLat, 0, H);
      this._drawQuad(ctx, sN0.x, sN0.y, o0.x, o0.y, o1.x, o1.y, sN1.x, sN1.y, frontBase);
      if (tex && Math.abs(o0.x - sN0.x) >= 5) {
        const xL = sN0.x <= o0.x ? sN0 : o0;
        const xR = sN0.x <= o0.x ? o0 : sN0;
        const topL = sN0.x <= o0.x ? sN1 : o1;
        const topR = sN0.x <= o0.x ? o1 : sN1;
        this._drawPerspectiveQuadTexture(ctx, tex, xL.x, xL.y, xR.x, xR.y, topR.y, topL.y, 0, 1, 0, 1, fogColor, clamp(fogAmount + 0.12, 0, 0.85), 6, xL.sc, xR.sc);
      }
      // Roof deck
      if (sF1.y < sN1.y) {
        const oF1 = pt(oLat, 1, H);
        this._drawQuad(ctx, sN1.x, sN1.y, sF1.x, sF1.y, oF1.x, oF1.y, o1.x, o1.y, roofCol);
      }
      // Vaporwave stepped classical pediment OR Retrowave glowing roofline corner!
      if (!isRetro && nearSeg.p1.screen.w > 12) {
        const pm = pt((iLat + oLat) * 0.5, 0, H + 420);
        ctx.fillStyle = lerpColorFast('#f7eef5', fogColor, f);
        ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(o1.x, o1.y); ctx.lineTo(pm.x, pm.y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = trimCol; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sN0.x, sN0.y); ctx.lineTo(sN1.x, sN1.y); ctx.stroke();
    }

    // Glowing Retrowave neon trim bar OR crisp Vaporwave pastel cornice!
    ctx.globalAlpha = isRetro ? pulse : 1;
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = Math.max(1.5, Math.min(3.5, nearSeg.p1.screen.w * 0.022));
    ctx.beginPath(); ctx.moveTo(sN1.x, sN1.y); ctx.lineTo(sF1.x, sF1.y); ctx.stroke();
    ctx.globalAlpha = 1;

    // Retrowave tower rooftop neon antenna spire
    if (isTower && nearSeg.p1.screen.w > 10) {
      const antB = pt(side * (off + width * 0.5), 0.5, H);
      const antT = pt(side * (off + width * 0.5), 0.5, H + 900);
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(antB.x, antB.y); ctx.lineTo(antT.x, antT.y); ctx.stroke();
      ctx.fillStyle = '#ff2ea6';
      ctx.beginPath(); ctx.arc(antT.x, antT.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  _drawBuilding3D(ctx, segments, seg, b, maxSegIdx, clipY, fogAmount, fogColor, timeSec = 0) {
    const span = b.span || 5;
    const farIdx = Math.min(maxSegIdx, seg.index + span);
    if (farIdx <= seg.index) return;

    // Walk nearIdx forward if player camera has passed start of building
    let nearIdx = seg.index;
    while (nearIdx < farIdx && segments[nearIdx].p1.camera.z <= CAMERA_DEPTH) {
      nearIdx++;
    }
    const nearSeg = segments[nearIdx];
    const farSeg = segments[farIdx];
    if (!nearSeg || !farSeg) return;
    if (nearSeg.p1.camera.z <= CAMERA_DEPTH || farSeg.p2.camera.z <= CAMERA_DEPTH) return;

    const near = nearSeg.p1.screen;
    const far = farSeg.p2.screen;
    if (near.w < 4) return;

    // Dispatch true 3D Bokhan & Datsan architectural volumes (0 extra Nano Banana quota!)
    if (b.type === 'yurt_3d') {
      this._drawYurt3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor);
      return;
    }
    if (b.type === 'stupa_3d') {
      this._drawStupa3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor);
      return;
    }
    if (b.type === 'datsan_pagoda_3d' || b.type === 'datsan_dugan_3d') {
      this._drawPagoda3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor, timeSec);
      return;
    }
    if (b.type === 'ice_tent_3d') {
      this._drawIceTent3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor);
      return;
    }
    if (b.type === 'kiosk_3d') {
      this._drawKiosk3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor);
      return;
    }
    if (b.type === 'ice_izba_3d' || b.type === 'ice_column_3d') {
      this._drawIceTownBuilding3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor, timeSec);
      return;
    }
    if (b.type === 'retro_tower_3d' || b.type === 'retro_arcade_3d' || b.type === 'vapor_plaza_3d' || b.type === 'vapor_atrium_3d') {
      this._drawSynthBuilding3D(ctx, nearSeg, farSeg, seg, nearIdx, b, clipY, fogAmount, fogColor, timeSec);
      return;
    }

    const side = b.side >= 0 ? 1 : -1;
    const off = b.offset || 1.62;
    const width = b.width || 1.1;
    const height = b.height || 2200;
    const floors = b.floors || ((b.type === 'wooden_izba_3d' || b.type === 'izba_carved_1f') ? 1 : (b.type === 'merchant_2f' || b.type === 'irkutsk_terem_2f' || b.type === 'izba_mansion_2f') ? 2 : b.type === 'stalinka_4f' ? 4 : 5);
    const seed = b.seed || (seg.index * 17 + (side > 0 ? 7 : 3));

    const innerOff = side * off;
    const outerOff = side * (off + width);

    const nInX = near.x + innerOff * near.w;
    const nOutX = near.x + outerOff * near.w;
    const nBotY = near.y;
    const nTopY = near.y - height * near.scale * HALF_H;

    const fInX = far.x + innerOff * far.w;
    const fOutX = far.x + outerOff * far.w;
    const fBotY = far.y;
    const fTopY = far.y - height * far.scale * HALF_H;

    // Warm 16-bit illustrated color palettes matching irkutsk_skyline_pixel.png + user reference photos
    let sideCol = '#b5ab9b';
    let frontCol = '#8a7f72';
    let trimCol = '#dfd5c3';
    let accentCol = '#7ec9be';
    let shutterCol = '#f2efe6';
    let seamCol = '#7b7166';
    let roofCol = '#474347';
    let eaveCol = '#5c4b47';
    let plinthCol = '#6b645e';
    let inkCol = '#2a1d24';
    let winFrame = '#efe6d5';
    let winUpper = '#3b4e63';
    let winLowerLit = '#d9b47a';
    let winLowerDark = '#566475';
    let winSill = '#cfc2ad';
    let awningCol = hash1(seed + 19) > 0.5 ? '#2f5d75' : '#853c33';

    if (b.type === 'khrushchevka_brick') {
      sideCol = '#c48962';
      frontCol = '#9a6546';
      trimCol = '#e8cbb0';
      seamCol = '#996444';
      roofCol = '#4f403b';
      eaveCol = '#5e3d31';
      plinthCol = '#6d5d54';
    } else if (b.type === 'stalinka_4f' || b.type === 'gov_memorial_6f') {
      const sv = (b.type === 'gov_memorial_6f' || b.variant === 3) ? 3 : ((b.variant !== undefined ? b.variant : seed) % 3 + 3) % 3;
      if (sv === 3) {
        sideCol = '#8b8f96'; // monumental Victory Memorial grey granite-limestone
        frontCol = '#787c84';
        roofCol = '#4a5058';
      } else if (sv === 0) {
        sideCol = '#d8b679'; // warm golden Stalinist ochre
        frontCol = '#b08f58';
        roofCol = '#3f524c';
      } else if (sv === 2) {
        sideCol = '#e2d5b8'; // classic cream stucco
        frontCol = '#b8aa8e';
        roofCol = '#3f524c';
      } else {
        sideCol = '#c97f5c'; // true brick terracotta empire (zero pink!)
        frontCol = '#9d5e41';
        roofCol = '#3f524c';
      }
      trimCol = sv === 3 ? '#dce1e8' : '#f5f0e6';
      accentCol = sv === 3 ? '#b5bcc7' : '#e0d6c1';
      seamCol = sv === 3 ? '#626872' : '#8f7d67';
      eaveCol = sv === 3 ? '#5e646e' : '#756858';
      plinthCol = sv === 3 ? '#555b64' : '#6d6964';
    } else if (b.type === 'irkutsk_terem_2f') {
      // Photo 2: weathered teal-slate 2-story Irkutsk wooden mansion w/ sky-blue shutters
      sideCol = '#5d7675';
      frontCol = '#495f60';
      trimCol = '#ede9dd';
      accentCol = '#324040';
      shutterCol = '#6cb4db';
      seamCol = '#384747';
      roofCol = '#4e5d66';
      eaveCol = '#354545';
      plinthCol = '#4e4c4f';
    } else if (b.type === 'merchant_2f') {
      sideCol = '#d8be90';
      frontCol = '#b0946a';
      trimCol = '#f4ede0';
      accentCol = '#c4a97d';
      seamCol = '#9e825a';
      roofCol = hash1(seed + 7) > 0.45 ? '#3e5e50' : '#7f4536';
      eaveCol = '#614c37';
      plinthCol = '#786757';
    } else if (b.type === 'izba_mansion_2f') {
      // Photo 1: 2-story dark chocolate Irkutsk merchant wooden mansion w/ ornate cream nalichniki & balcony
      sideCol = '#473022';
      frontCol = '#362318';
      trimCol = '#efe6d2';
      accentCol = '#d8ccb2';
      shutterCol = '#e6dcc5';
      seamCol = '#2b1c13';
      roofCol = '#444b54';
      eaveCol = '#2d1e15';
      plinthCol = '#5c534a';
    } else if (b.type === 'izba_carved_1f') {
      // Photo 2: 1-story weathered silver-brown Irkutsk carved izba w/ lacy frames & beige shutters
      sideCol = '#75624e';
      frontCol = '#5a4b3b';
      trimCol = '#dfd0b8';
      accentCol = '#c4b092';
      shutterCol = '#cbb697';
      seamCol = '#463a2e';
      roofCol = '#61594e';
      eaveCol = '#403429';
      plinthCol = '#544a3f';
    } else if (b.type === 'wooden_izba_3d') {
      // Photo 1: dark brown round logs w/ mint-turquoise & white lace eaves + open shutters
      sideCol = hash1(seed + 3) > 0.35 ? '#754b2c' : '#855532';
      frontCol = hash1(seed + 3) > 0.35 ? '#57361e' : '#633e22';
      trimCol = '#f4f1e8';
      accentCol = '#7ec9be';
      shutterCol = hash1(seed) > 0.3 ? '#f4f2eb' : '#9ad6cd';
      seamCol = '#422612';
      roofCol = '#2f6a44';
      eaveCol = '#3d2412';
      plinthCol = '#524237';
    } else {
      // khrushchevka_panel (warm sunlit sage-grey & beige Soviet panels matching skybox!)
      const variant = hash1(seed + 1);
      if (variant > 0.55) {
        sideCol = '#a3aa9d';
        frontCol = '#7d8378';
        seamCol = '#767d72';
      } else if (variant > 0.25) {
        sideCol = '#bdb09a';
        frontCol = '#928571';
        seamCol = '#8a7e6b';
      } else {
        sideCol = '#c4a892';
        frontCol = '#987e6c';
        seamCol = '#8c7463';
      }
      trimCol = '#e6dcc9';
      roofCol = '#48454b';
      eaveCol = '#59514d';
      plinthCol = '#68625c';
    }

    const neonOutline = b.neonOutline || null;
    const neonSecondary = b.neonSecondary || (neonOutline === '#00f5ff' ? '#ff2ea6' : '#00f5ff');
    if (neonOutline) {
      sideCol = '#160b34';
      frontCol = '#0e0724';
      roofCol = '#240f4a';
      inkCol = '#090318';
      trimCol = neonOutline;
      accentCol = neonSecondary;
      seamCol = '#2c1854';
    }

    const f = clamp(fogAmount * (neonOutline ? 0.45 : 0.85), 0, 0.85);
    sideCol = lerpColorFast(sideCol, fogColor, f);
    frontCol = lerpColorFast(frontCol, fogColor, f);
    trimCol = lerpColorFast(trimCol, fogColor, f);
    accentCol = lerpColorFast(accentCol, fogColor, f);
    shutterCol = lerpColorFast(shutterCol, fogColor, f);
    seamCol = lerpColorFast(seamCol, fogColor, f);
    roofCol = lerpColorFast(roofCol, fogColor, f);
    eaveCol = lerpColorFast(eaveCol, fogColor, f);
    plinthCol = lerpColorFast(plinthCol, fogColor, f);
    inkCol = lerpColorFast(inkCol, fogColor, f * 0.78);
    winFrame = lerpColorFast(winFrame, fogColor, f * 0.75);
    winUpper = lerpColorFast(winUpper, fogColor, f * 0.75);
    winLowerLit = lerpColorFast(winLowerLit, fogColor, f * 0.5);
    winLowerDark = lerpColorFast(winLowerDark, fogColor, f * 0.75);
    winSill = lerpColorFast(winSill, fogColor, f * 0.7);
    awningCol = lerpColorFast(awningCol, fogColor, f * 0.75);

    ctx.save();
    const effectiveClip = nearSeg.clip !== undefined ? nearSeg.clip : clipY;
    if (effectiveClip < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, effectiveClip);
      ctx.clip();
    }

    // 1. STREET-FACING RECEDING SIDE FACADE — solid opaque volume + 3D roof + perspective-correct texture!
    const stVariant = b.variant === 3 ? 3 : ((b.variant !== undefined ? b.variant : seed) % 3 + 3) % 3;
    const stalinkaKey = stVariant === 3
      ? 'facade_stalinka_grey'
      : stVariant === 1
        ? 'facade_stalinka_terracotta'
        : stVariant === 2
          ? 'facade_stalinka_cream'
          : 'facade_stalinka';
    const baseFacadeKey = b.type === 'wooden_izba_3d'
      ? 'facade_izba'
      : b.type === 'izba_mansion_2f'
        ? 'facade_izba_mansion'
        : b.type === 'izba_carved_1f'
          ? 'facade_izba_carved'
          : b.type === 'irkutsk_terem_2f'
            ? 'facade_terem'
            : b.type === 'gov_memorial_6f'
              ? 'facade_gov_6f'
              : (b.type === 'stalinka_4f' || b.type === 'merchant_2f')
                ? stalinkaKey
                : b.type === 'khrushchevka_brick'
                  ? 'facade_khrush_brick'
                  : 'facade_khrush_panel';
    const retroFacadeKey = neonOutline
      ? (b.type === 'wooden_izba_3d'
        ? 'facade_retro_izba'
        : b.type === 'izba_carved_1f'
          ? 'facade_retro_izba_carved'
          : b.type === 'irkutsk_terem_2f'
            ? 'facade_retro_terem'
            : b.type === 'khrushchevka_brick'
              ? 'facade_retro_brick'
              : b.type === 'khrushchevka_panel'
                ? 'facade_retro_panelka'
                : null)
      : null;
    const facadeKey = (retroFacadeKey && this.atlas && this.atlas[retroFacadeKey] && this.atlas[retroFacadeKey].canvas)
      ? retroFacadeKey
      : baseFacadeKey;
    const facadeTex = this.atlas && this.atlas[facadeKey] && this.atlas[facadeKey].canvas
      ? this.atlas[facadeKey]
      : null;

    if (facadeTex) {
      // ONLY wooden izbas & terem have pitched roofs; merchant_2f uses flat-balustrade Stalinka facade!
      const isPitchedRoof = b.type === 'wooden_izba_3d' || b.type === 'irkutsk_terem_2f' || b.type === 'izba_mansion_2f' || b.type === 'izba_carved_1f';
      const rawWallStart = facadeTex.wallStartFrac !== undefined ? facadeTex.wallStartFrac : 0.16;
      const wallStart = clamp(rawWallStart, 0, 0.52);
      // Align solid opaque wall [wallStart..1.0] flush to [v=1.0..0.0] while transparent roofs/spires rise upward!
      const roofV = wallStart <= 0.005 ? 1.0 : clamp(1.0 / (1.0 - wallStart), 1.06, 1.65);

      const endKeyPre = b.type === 'wooden_izba_3d'
        ? 'endwall_izba'
        : b.type === 'izba_mansion_2f'
          ? 'endwall_izba_mansion'
          : b.type === 'izba_carved_1f'
            ? 'endwall_izba_carved'
            : b.type === 'irkutsk_terem_2f'
              ? 'endwall_terem'
              : b.type === 'gov_memorial_6f'
                ? 'endwall_gov_6f'
                : (b.type === 'stalinka_4f' || b.type === 'merchant_2f')
                  ? (stVariant === 3 ? 'endwall_stalinka_grey' : stVariant === 1 ? 'endwall_stalinka_terracotta' : stVariant === 2 ? 'endwall_stalinka_cream' : 'endwall_stalinka')
                  : b.type === 'khrushchevka_brick'
                    ? 'endwall_khrush_brick'
                    : 'endwall_khrush_panel';
      const endTexPre = this.atlas && this.atlas[endKeyPre] && this.atlas[endKeyPre].canvas
        ? this.atlas[endKeyPre]
        : null;

      const nPeakX = (nInX + nOutX) * 0.5;
      const fPeakX = (fInX + fOutX) * 0.5;
      const fHNear = nBotY - nTopY;
      const fHFar = fBotY - fTopY;
      // Sync 3D pitched roof ridge flush to end-wall gable apex when integrated roof is active
      const endWallStartPre = clamp((endTexPre && endTexPre.wallStartFrac) || 0.26, 0.04, 0.45);
      const integratedPeak = (endTexPre && endTexPre.hasIntegratedRoof)
        ? (endWallStartPre / Math.max(0.45, 1 - endWallStartPre))
        : clamp(roofV - 1.0, 0.16, 0.27);
      const peakRatio = isPitchedRoof
        ? (b.type === 'izba_carved_1f' ? 0.36 : b.type === 'izba_mansion_2f' ? 0.28 : integratedPeak)
        : clamp(roofV - 1.0, 0.16, 0.27);
      const peakH = fHNear * peakRatio;
      const fPeakH = fHFar * peakRatio;

      // Step A: Solid opaque backing quad so NOTHING behind the building can ever bleed/shine through!
      this._drawQuad(ctx, nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, sideCol);

      // Step B: True 3D Roof Volume (pitched standing-seam / cropped wooden plank roof stretched onto slope!)
      if (isPitchedRoof) {
        this._drawQuad(ctx, nInX, nTopY + 2, nPeakX, nTopY - peakH, fPeakX, fTopY - fPeakH, fInX, fTopY + 2, roofCol);
        const roofTex = !neonOutline && this.atlas
          ? (b.type === 'izba_carved_1f' ? this.atlas.roof_izba_carved : b.type === 'izba_mansion_2f' ? this.atlas.roof_izba_mansion : null)
          : null;
        if (roofTex && roofTex.canvas) {
          this._drawPerspectiveSlopedQuadTexture(
            ctx,
            roofTex,
            nInX, nTopY + 2, fInX, fTopY + 2,
            fPeakX, fTopY - fPeakH, nPeakX, nTopY - peakH,
            fogColor, fogAmount, 14, near.scale, far.scale
          );
        } else if (near.w > 22 && Math.abs(fInX - nInX) > 8) {
          ctx.strokeStyle = lerpColor(roofCol, '#1a1216', 0.35);
          ctx.lineWidth = 1;
          for (let rs = 1; rs < 6; rs++) {
            const su = rs / 6;
            const rp0 = bilerp(nInX, nTopY + 2, fInX, fTopY + 2, fPeakX, fTopY - fPeakH, nPeakX, nTopY - peakH, su, 0);
            const rp1 = bilerp(nInX, nTopY + 2, fInX, fTopY + 2, fPeakX, fTopY - fPeakH, nPeakX, nTopY - peakH, su, 1);
            ctx.beginPath(); ctx.moveTo(rp0.x, rp0.y); ctx.lineTo(rp1.x, rp1.y); ctx.stroke();
          }
        }
        ctx.strokeStyle = inkCol;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(nInX, nTopY + 2); ctx.lineTo(nPeakX, nTopY - peakH);
        ctx.lineTo(fPeakX, fTopY - fPeakH); ctx.lineTo(fInX, fTopY + 2);
        ctx.closePath();
        ctx.stroke();
      } else if (nTopY > fTopY + 1) {
        // Visible 3D flat roof deck above street-facing parapet
        this._drawQuad(ctx, nInX, nTopY, nOutX, nTopY, fOutX, fTopY, fInX, fTopY, roofCol);
        ctx.strokeStyle = inkCol;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(nInX, nTopY); ctx.lineTo(nOutX, nTopY);
        ctx.lineTo(fOutX, fTopY); ctx.lineTo(fInX, fTopY);
        ctx.closePath();
        ctx.stroke();
      }

      // Step C: Perspective-correct illustrated street facade cropped to opaque wall bounds (zero corner gap!)
      this._drawPerspectiveQuadTexture(
        ctx,
        facadeTex,
        nInX, nBotY, fInX, fBotY, fTopY, nTopY,
        0.0, 1.0, 0.0, roofV,
        fogColor, fogAmount, 48,
        near.scale, far.scale,
        facadeTex.wallLeftFrac || 0,
        facadeTex.wallRightFrac || 1
      );
      // Composite crisp readable full-facade shopfront signs on 1st floor of selected khrushchevkas
      const shopType = b.shopType || null;
      if ((shopType === 'slata' || shopType === 'blue_green') && this.atlas && this.atlas[`shop_${shopType}`]) {
        this._drawPerspectiveQuadTexture(
          ctx,
          this.atlas[`shop_${shopType}`],
          nInX, nBotY, fInX, fBotY, fTopY, nTopY,
          0.02, 0.98, 0.01, 0.22,
          fogColor, fogAmount, 28,
          near.scale, far.scale
        );
      }
      // Subtle vertical warm-ink corner seam
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(nInX, nBotY);
      ctx.lineTo(nInX, nTopY);
      ctx.stroke();

      // Step D: Solid shaded FRONT END-WALL using dedicated facade-matched endwall_* texture!
      if (nearIdx === seg.index && !b.hideEndWall) {
        const fLeft = Math.min(nInX, nOutX);
        const fW = Math.abs(nOutX - nInX);
        const fH = nBotY - nTopY;
        if (fW > 2 && fH > 2) {
          const baseEndKey = b.type === 'wooden_izba_3d'
            ? 'endwall_izba'
            : b.type === 'izba_mansion_2f'
              ? 'endwall_izba_mansion'
              : b.type === 'izba_carved_1f'
                ? 'endwall_izba_carved'
                : b.type === 'irkutsk_terem_2f'
                  ? 'endwall_terem'
                  : b.type === 'gov_memorial_6f'
                    ? 'endwall_gov_6f'
                    : (b.type === 'stalinka_4f' || b.type === 'merchant_2f')
                      ? (stVariant === 3 ? 'endwall_stalinka_grey' : stVariant === 1 ? 'endwall_stalinka_terracotta' : stVariant === 2 ? 'endwall_stalinka_cream' : 'endwall_stalinka')
                      : b.type === 'khrushchevka_brick'
                        ? 'endwall_khrush_brick'
                        : 'endwall_khrush_panel';
          const retroEndKey = neonOutline
            ? (b.type === 'wooden_izba_3d'
              ? 'endwall_retro_izba'
              : b.type === 'izba_carved_1f'
                ? 'endwall_retro_izba_carved'
                : b.type === 'irkutsk_terem_2f'
                  ? 'endwall_retro_terem'
                  : b.type === 'khrushchevka_brick'
                    ? 'endwall_retro_brick'
                    : b.type === 'khrushchevka_panel'
                      ? 'endwall_retro_panelka'
                      : null)
            : null;
          const endKey = (retroEndKey && this.atlas && this.atlas[retroEndKey] && this.atlas[retroEndKey].canvas)
            ? retroEndKey
            : baseEndKey;
          const endTex = this.atlas && this.atlas[endKey] && this.atlas[endKey].canvas
            ? this.atlas[endKey]
            : null;

          if (endTex && endTex.hasIntegratedRoof) {
            // Solid opaque backing fill strictly inside wall footprint so zero daylight bleeds at corners!
            ctx.fillStyle = frontCol;
            ctx.fillRect(Math.floor(fLeft) - 1, Math.floor(nTopY), Math.ceil(fW) + 2, Math.ceil(fH));

            // Align solid wall [wallLeftFrac..wallRightFrac] flush on [fLeft..fLeft+fW] while eaves overhang!
            const wL = endTex.wallLeftFrac || 0;
            const wR = endTex.wallRightFrac || 1;
            const wSpan = Math.max(0.5, wR - wL);
            const endDrawW = (fW + 1) / wSpan;
            const endDrawX = (fLeft - (side > 0 ? 1 : 0)) - wL * endDrawW;
            const endWallStart = clamp(endTex.wallStartFrac || 0.08, 0.02, 0.45);
            const endDrawH = fH / (1 - endWallStart);
            const endDrawY = nBotY - endDrawH;
            const dw = Math.max(1, Math.round(endDrawW));
            const dh = Math.max(1, Math.round(endDrawH));
            const dx = Math.round(endDrawX);
            const dy = Math.round(endDrawY);

            if (!this._endwallTintCanvas) {
              this._endwallTintCanvas = document.createElement('canvas');
              this._endwallTintCtx = this._endwallTintCanvas.getContext('2d');
            }
            if (this._endwallTintCanvas.width !== endTex.w || this._endwallTintCanvas.height !== endTex.h) {
              this._endwallTintCanvas.width = endTex.w;
              this._endwallTintCanvas.height = endTex.h;
            }
            const tctx = this._endwallTintCtx;
            tctx.globalCompositeOperation = 'source-over';
            tctx.clearRect(0, 0, endTex.w, endTex.h);
            tctx.imageSmoothingEnabled = false;
            tctx.drawImage(endTex.canvas, 0, 0);
            tctx.globalCompositeOperation = 'source-atop';
            tctx.globalAlpha = 0.04;
            tctx.fillStyle = '#221a18';
            tctx.fillRect(0, 0, endTex.w, endTex.h);
            if (fogAmount > 0.04) {
              tctx.globalAlpha = clamp(fogAmount * 0.72, 0, 0.72);
              tctx.fillStyle = fogColor;
              tctx.fillRect(0, 0, endTex.w, endTex.h);
            }
            tctx.globalAlpha = 1;
            tctx.globalCompositeOperation = 'source-over';
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this._endwallTintCanvas, 0, 0, endTex.w, endTex.h, dx, dy, dw, dh);
            // Crisp vertical corner seam uniting street facade and end-wall
            ctx.strokeStyle = inkCol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nInX, nBotY);
            ctx.lineTo(nInX, nTopY);
            ctx.stroke();
          } else {
            // Legacy fallback for end-walls without integrated roof
            ctx.fillStyle = frontCol;
            ctx.fillRect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));

            ctx.save();
            ctx.beginPath();
            ctx.rect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));
            ctx.clip();
            ctx.imageSmoothingEnabled = false;
            if (endTex) {
              ctx.drawImage(endTex.canvas, 0, 0, endTex.w, endTex.h, Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));
            }
            ctx.fillStyle = 'rgba(26, 14, 22, 0.22)';
            ctx.fillRect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));
            if (fogAmount > 0.04) {
              ctx.globalAlpha = clamp(fogAmount * 0.72, 0, 0.72);
              ctx.fillStyle = fogColor;
              ctx.fillRect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));
            }
            ctx.restore();

            ctx.strokeStyle = inkCol;
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));

            if (isPitchedRoof && fW > 8 && fH > 10) {
              ctx.fillStyle = lerpColor(frontCol, '#201418', 0.10);
              ctx.beginPath();
              ctx.moveTo(fLeft - 2, nTopY + 1);
              ctx.lineTo(nPeakX, nTopY - peakH);
              ctx.lineTo(fLeft + fW + 2, nTopY + 1);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = roofCol;
              ctx.lineWidth = Math.max(2, Math.round(near.w * 0.028));
              ctx.beginPath();
              ctx.moveTo(fLeft - 3, nTopY + 1);
              ctx.lineTo(nPeakX, nTopY - peakH);
              ctx.lineTo(fLeft + fW + 3, nTopY + 1);
              ctx.stroke();
              ctx.strokeStyle = inkCol;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(fLeft - 3, nTopY + 1);
              ctx.lineTo(nPeakX, nTopY - peakH);
              ctx.lineTo(fLeft + fW + 3, nTopY + 1);
              ctx.stroke();
            } else if (fW > 8) {
              ctx.fillStyle = roofCol;
              ctx.fillRect(Math.round(fLeft - 2), Math.round(nTopY - 3), Math.round(fW + 4), 4);
              ctx.fillStyle = trimCol;
              ctx.fillRect(Math.round(fLeft - 2), Math.round(nTopY), Math.round(fW + 4), 2);
              ctx.strokeStyle = inkCol;
              ctx.lineWidth = 1;
              ctx.strokeRect(Math.round(fLeft - 2), Math.round(nTopY - 3), Math.round(fW + 4), 4);
            }
          }
        }
      }

      // Fast 3-pass arcade neon wireframe contour (zero shadowBlur for locked 60fps!)
      if (neonOutline && near.w > 6) {
        const pulse = 0.80 + 0.20 * Math.sin(timeSec * 3.8 + seed * 0.45);
        const lw = clamp(near.w * 0.018, 1.1, 3.0);
        const nf = clamp(fogAmount * 0.45, 0, 0.55);
        const colA = lerpColorFast(neonOutline, fogColor, nf);
        const colB = lerpColorFast(neonSecondary, fogColor, nf);
        const stroke3Pass = (col, drawPath) => {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.28 * pulse;
          ctx.lineWidth = lw * 3.0;
          ctx.beginPath(); drawPath(); ctx.stroke();
          ctx.globalAlpha = 0.94 * pulse;
          ctx.lineWidth = lw;
          ctx.beginPath(); drawPath(); ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = 0.78 * pulse;
          ctx.lineWidth = Math.max(1, lw * 0.42);
          ctx.beginPath(); drawPath(); ctx.stroke();
          ctx.globalAlpha = 1;
        };
        const showFront = nearIdx === seg.index && !b.hideEndWall;
        // Primary neon outline: street facade box + front end-wall edges
        stroke3Pass(colA, () => {
          // Bottom curb & eaves along receding facade
          ctx.moveTo(nInX, nBotY); ctx.lineTo(fInX, fBotY);
          ctx.moveTo(nInX, nTopY); ctx.lineTo(fInX, fTopY);
          // Near & far vertical corners
          ctx.moveTo(nInX, nBotY); ctx.lineTo(nInX, nTopY);
          ctx.moveTo(fInX, fBotY); ctx.lineTo(fInX, fTopY);
          if (showFront) {
            ctx.moveTo(nOutX, nBotY); ctx.lineTo(nOutX, nTopY);
            ctx.moveTo(nInX, nTopY); ctx.lineTo(nOutX, nTopY);
            ctx.moveTo(nInX, nBotY); ctx.lineTo(nOutX, nBotY);
          }
        });
        // Secondary contrasting neon outline: pitched roof gable/ridge (izba/terem) OR flat parapet + mid strip (panelka)
        if (isPitchedRoof) {
          stroke3Pass(colB, () => {
            if (showFront) {
              ctx.moveTo(nInX, nTopY);
              ctx.lineTo(nPeakX, nTopY - peakH);
              ctx.lineTo(nOutX, nTopY);
            }
            ctx.moveTo(nPeakX, nTopY - peakH);
            ctx.lineTo(fPeakX, fTopY - fPeakH);
            ctx.lineTo(fInX, fTopY);
          });
        } else {
          const nMidY = (nBotY + nTopY) * 0.5;
          const fMidY = (fBotY + fTopY) * 0.5;
          stroke3Pass(colB, () => {
            ctx.moveTo(nInX, nMidY); ctx.lineTo(fInX, fMidY);
            if (showFront) {
              ctx.moveTo(nInX, nMidY); ctx.lineTo(nOutX, nMidY);
            }
            if (nTopY > fTopY + 1) {
              ctx.moveTo(nOutX, nTopY); ctx.lineTo(fOutX, fTopY);
              ctx.lineTo(fInX, fTopY);
            }
          });
        }
      }
      ctx.restore();
      return;
    }

    this._drawQuad(ctx, nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, sideCol);

    const facadeSpanPx = Math.abs(fInX - nInX);
    const showDetails = near.w > 16 && facadeSpanPx > 4;
    const isKhrush = b.type === 'khrushchevka_panel' || b.type === 'khrushchevka_brick';
    const isStalinka = b.type === 'stalinka_4f';
    const isTerem = b.type === 'irkutsk_terem_2f';

    if (showDetails) {
      // Ground foundation plinth
      const plV = isStalinka ? 0.25 : isKhrush ? 0.065 : 0.11;
      const pl00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, 0);
      const pl10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, 0);
      const pl11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, plV);
      const pl01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, plV);
      this._drawQuad(ctx, pl00.x, pl00.y, pl10.x, pl10.y, pl11.x, pl11.y, pl01.x, pl01.y, plinthCol);

      // Eaves / parapet overhang shadow along top of facade
      const evV = isStalinka ? 0.91 : isKhrush ? 0.945 : 0.90;
      const e00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, evV);
      const e10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, evV);
      const e11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, 1);
      const e01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, 1);
      this._drawQuad(ctx, e00.x, e00.y, e10.x, e10.y, e11.x, e11.y, e01.x, e01.y, eaveCol);

      if (isKhrush) {
        // Subtle per-panel concrete tone variation (panel blocks) OR brick courses
        if (b.type === 'khrushchevka_panel' && near.w > 22) {
          const panelCols = 4;
          const altCol = lerpColor(sideCol, '#e8e0d0', 0.08);
          for (let fl = 1; fl < floors; fl++) {
            for (let c = 0; c < panelCols; c++) {
              if (((fl + c + (seed & 3)) & 1) === 0) continue;
              const u0 = c / panelCols, u1 = (c + 1) / panelCols;
              const v0 = fl / floors, v1 = (fl + 1) / floors;
              const q00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v0);
              const q10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v0);
              const q11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v1);
              const q01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v1);
              this._drawQuad(ctx, q00.x, q00.y, q10.x, q10.y, q11.x, q11.y, q01.x, q01.y, altCol);
            }
          }
        }

        // Horizontal floor-slab cornices + vertical sealant seams
        ctx.lineWidth = 1;
        for (let fl = 1; fl < floors; fl++) {
          const v = fl / floors;
          const p0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, v);
          const p1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, v);
          ctx.strokeStyle = seamCol;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          const p0t = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, v + 0.015);
          const p1t = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, v + 0.015);
          ctx.strokeStyle = trimCol;
          ctx.beginPath(); ctx.moveTo(p0t.x, p0t.y); ctx.lineTo(p1t.x, p1t.y); ctx.stroke();
        }
        const bays = 4;
        ctx.strokeStyle = seamCol;
        for (let bay = 1; bay < bays; bay++) {
          const u = bay / bays;
          const p0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u, 0.06);
          const p1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u, 0.96);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }

        // Full-facade ground-floor shops: СЛАТА, СИНЕЕ & ЗЕЛЁНОЕ, or classic Soviet awning
        const shopType = b.shopType || null;
        const hasTextShop = (shopType === 'slata' || shopType === 'blue_green') && this.atlas && this.atlas[`shop_${shopType}`];
        const hasSovietShop = shopType === 'soviet';
        if (hasTextShop) {
          this._drawPerspectiveQuadTexture(
            ctx,
            this.atlas[`shop_${shopType}`],
            nInX, nBotY, fInX, fBotY, fTopY, nTopY,
            0.01, 0.99, 0.01, 0.22,
            fogColor, fogAmount, 18
          );
        } else if (hasSovietShop) {
          const s00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.04, 0.04);
          const s10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.96, 0.04);
          const s11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.96, 0.175);
          const s01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.04, 0.175);
          this._drawQuad(ctx, s00.x, s00.y, s10.x, s10.y, s11.x, s11.y, s01.x, s01.y, awningCol);
          ctx.strokeStyle = inkCol;
          ctx.beginPath(); ctx.moveTo(s01.x, s01.y); ctx.lineTo(s11.x, s11.y); ctx.lineTo(s10.x, s10.y); ctx.stroke();
          const st0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.06, 0.135);
          const st1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.94, 0.135);
          ctx.strokeStyle = trimCol;
          ctx.beginPath(); ctx.moveTo(st0.x, st0.y); ctx.lineTo(st1.x, st1.y); ctx.stroke();
        }

        // Multi-pane windows + subtle brick lintels + varied balconies + AC units
        const cols = 4;
        for (let fl = 0; fl < floors; fl++) {
          if ((hasTextShop || hasSovietShop) && fl === 0) continue;
          const v0 = (fl + 0.25) / floors;
          const vMid = (fl + 0.49) / floors;
          const v1 = (fl + 0.73) / floors;
          for (let c = 0; c < cols; c++) {
            const u0 = (c + 0.22) / cols;
            const u1 = (c + 0.78) / cols;
            const lit = hash1(seed + fl * 13 + c * 29) > 0.56;

            // Pale outer window frame
            const fr00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.025, v0 - 0.02);
            const fr10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.025, v0 - 0.02);
            const fr11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.025, v1 + 0.02);
            const fr01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.025, v1 + 0.02);
            this._drawQuad(ctx, fr00.x, fr00.y, fr10.x, fr10.y, fr11.x, fr11.y, fr01.x, fr01.y, winFrame);

            // Upper dark sky-reflecting pane & lower warm curtain
            const u00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, vMid);
            const u10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, vMid);
            const u11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v1);
            const u01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v1);
            this._drawQuad(ctx, u00.x, u00.y, u10.x, u10.y, u11.x, u11.y, u01.x, u01.y, winUpper);

            const l00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v0);
            const l10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v0);
            this._drawQuad(ctx, l00.x, l00.y, l10.x, l10.y, u10.x, u10.y, u00.x, u00.y, lit ? winLowerLit : winLowerDark);

            if (near.w > 26 && facadeSpanPx > 12) {
              const um = (u0 + u1) * 0.5;
              const mp0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, um, v0);
              const mp1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, um, v1);
              ctx.strokeStyle = winFrame;
              ctx.beginPath(); ctx.moveTo(mp0.x, mp0.y); ctx.lineTo(mp1.x, mp1.y); ctx.stroke();
              ctx.strokeStyle = winSill;
              ctx.beginPath(); ctx.moveTo(fr00.x, fr00.y); ctx.lineTo(fr10.x, fr10.y); ctx.stroke();

              // Brick lintel cap above brick-khrushchevka windows
              if (b.type === 'khrushchevka_brick') {
                const lt0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.03, v1 + 0.035);
                const lt1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.03, v1 + 0.035);
                ctx.strokeStyle = trimCol;
                ctx.beginPath(); ctx.moveTo(lt0.x, lt0.y); ctx.lineTo(lt1.x, lt1.y); ctx.stroke();
              }
            }

            // Protruding Soviet balconies (mixed glazed PVC vs open iron railing) + rare AC box
            if (fl >= 1 && (c === 1 || c === 2) && near.w > 28) {
              const balOut = -side * Math.max(2, near.w * 0.048 * (1 - u0 * 0.65));
              const glazed = hash1(seed + fl * 7 + c * 11) > 0.48;
              const bCol = glazed
                ? lerpColor('#dce6ec', fogColor, f)
                : lerpColor('#9c9488', fogColor, f);
              const bvTop = glazed ? (fl + 0.68) / floors : (fl + 0.44) / floors;
              const bp00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.04, v0 - 0.04);
              const bp10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.04, v0 - 0.04);
              const bp11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.04, bvTop);
              const bp01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.04, bvTop);
              // Underside slab shadow
              this._drawQuad(
                ctx,
                bp00.x, bp00.y, bp10.x, bp10.y,
                bp10.x + balOut, bp10.y, bp00.x + balOut, bp00.y,
                lerpColor('#403638', fogColor, f)
              );
              // Balcony parapet face
              this._drawQuad(
                ctx,
                bp00.x + balOut, bp00.y, bp10.x + balOut, bp10.y,
                bp11.x + balOut, bp11.y, bp01.x + balOut, bp01.y,
                bCol
              );
              if (glazed) {
                // White PVC balcony glazing bar
                const gmY0 = lerp(bp00.y, bp01.y, 0.48), gmY1 = lerp(bp10.y, bp11.y, 0.48);
                ctx.strokeStyle = lerpColor('#f2f5f7', fogColor, f);
                ctx.beginPath(); ctx.moveTo(bp00.x + balOut, gmY0); ctx.lineTo(bp10.x + balOut, gmY1); ctx.stroke();
              } else if (near.w > 40) {
                // Open balcony vertical railing bars
                ctx.strokeStyle = lerpColor('#4f4a4d', fogColor, f);
                for (let br = 1; br <= 3; br++) {
                  const bt = br / 4;
                  ctx.beginPath();
                  ctx.moveTo(lerp(bp00.x, bp10.x, bt) + balOut, lerp(bp00.y, bp10.y, bt));
                  ctx.lineTo(lerp(bp01.x, bp11.x, bt) + balOut, lerp(bp01.y, bp11.y, bt));
                  ctx.stroke();
                }
              }
              ctx.strokeStyle = inkCol;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(bp00.x + balOut, bp00.y);
              ctx.lineTo(bp10.x + balOut, bp10.y);
              ctx.lineTo(bp11.x + balOut, bp11.y);
              ctx.lineTo(bp01.x + balOut, bp01.y);
              ctx.closePath();
              ctx.stroke();
            } else if (fl >= 1 && c === 0 && near.w > 48 && hash1(seed + fl * 31) > 0.62) {
              // Tiny split-system AC unit box under window
              const ac = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.06, v0 + 0.02);
              ctx.fillStyle = lerpColor('#e3e5e0', fogColor, f);
              ctx.fillRect(Math.round(ac.x - 2), Math.round(ac.y - 2), 4, 3);
            }
          }
        }
      } else if (isStalinka) {
        // STALINIST EMPIRE: rusticated stone ground floor, arched windows, pilasters, dentil cornices, balustrade balconies!
        const cols = 4;
        // Horizontal rustication seams on ground floor
        ctx.strokeStyle = lerpColor('#4a4642', fogColor, f);
        for (let r = 1; r <= 3; r++) {
          const rv = (r * 0.25) / 4;
          const p0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, rv);
          const p1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, rv);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
        // Monumental white pilasters dividing bays (floors 2..4)
        for (let bay = 0; bay <= cols; bay++) {
          const u = bay / cols;
          const pu0 = clamp(u - 0.02, 0, 1), pu1 = clamp(u + 0.02, 0, 1);
          const q00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, pu0, 0.25);
          const q10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, pu1, 0.25);
          const q11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, pu1, 0.92);
          const q01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, pu0, 0.92);
          this._drawQuad(ctx, q00.x, q00.y, q10.x, q10.y, q11.x, q11.y, q01.x, q01.y, trimCol);
        }
        // Heavy white projecting stringcourses (between 1st/2nd floor & under eaves) + dentils
        for (const cv of [0.25, 0.92]) {
          const c00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, cv - 0.015);
          const c10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, cv - 0.015);
          const c11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, cv + 0.022);
          const c01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, cv + 0.022);
          this._drawQuad(ctx, c00.x, c00.y, c10.x, c10.y, c11.x, c11.y, c01.x, c01.y, trimCol);
          ctx.strokeStyle = inkCol;
          ctx.beginPath(); ctx.moveTo(c00.x, c00.y); ctx.lineTo(c10.x, c10.y); ctx.stroke();
        }
        if (near.w > 28) {
          for (let d = 1; d < 12; d++) {
            const du = d / 12;
            const dp = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, du, 0.90);
            ctx.fillStyle = trimCol;
            ctx.fillRect(Math.round(dp.x - 1), Math.round(dp.y), 2, 2);
          }
        }
        // Windows: tall arched ground-floor openings w/ keystones; upper floors w/ pediments & balustrade balconies
        for (let fl = 0; fl < floors; fl++) {
          const v0 = (fl + 0.20) / floors;
          const vMid = (fl + 0.50) / floors;
          const v1 = (fl + 0.78) / floors;
          for (let c = 0; c < cols; c++) {
            const u0 = (c + 0.24) / cols;
            const u1 = (c + 0.76) / cols;
            const lit = hash1(seed + fl * 17 + c * 23) > 0.52;
            const fr00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.03, v0 - 0.02);
            const fr10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.03, v0 - 0.02);
            const fr11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.03, v1 + 0.02);
            const fr01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.03, v1 + 0.02);
            this._drawQuad(ctx, fr00.x, fr00.y, fr10.x, fr10.y, fr11.x, fr11.y, fr01.x, fr01.y, trimCol);
            if (fl === 0) {
              // Arched crown above tall ground-floor opening + keystone
              const aP = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, (u0 + u1) * 0.5, v1 + 0.06);
              ctx.fillStyle = trimCol;
              ctx.beginPath(); ctx.moveTo(fr01.x, fr01.y); ctx.lineTo(aP.x, aP.y); ctx.lineTo(fr11.x, fr11.y); ctx.closePath(); ctx.fill();
            } else {
              // Molded pediment bar (сандрик) above upper window
              const sd0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.04, v1 + 0.045);
              const sd1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.04, v1 + 0.045);
              ctx.strokeStyle = trimCol;
              ctx.beginPath(); ctx.moveTo(sd0.x, sd0.y); ctx.lineTo(sd1.x, sd1.y); ctx.stroke();
            }
            const u00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, vMid);
            const u10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, vMid);
            const u11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v1);
            const u01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v1);
            this._drawQuad(ctx, u00.x, u00.y, u10.x, u10.y, u11.x, u11.y, u01.x, u01.y, winUpper);
            const l00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v0);
            const l10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v0);
            this._drawQuad(ctx, l00.x, l00.y, l10.x, l10.y, u10.x, u10.y, u00.x, u00.y, lit ? winLowerLit : winLowerDark);

            // Stone balustrade balcony on 2nd/3rd floor center bays
            if ((fl === 1 || fl === 2) && (c === 1 || c === 2) && near.w > 28) {
              const balOut = -side * Math.max(2, near.w * 0.044 * (1 - u0 * 0.65));
              const bp00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v0 - 0.03);
              const bp10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v0 - 0.03);
              const bp11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v0 + 0.09);
              const bp01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v0 + 0.09);
              this._drawQuad(ctx, bp00.x + balOut, bp00.y, bp10.x + balOut, bp10.y, bp11.x + balOut, bp11.y, bp01.x + balOut, bp01.y, trimCol);
              ctx.strokeStyle = inkCol;
              ctx.beginPath();
              ctx.moveTo(bp00.x + balOut, bp00.y); ctx.lineTo(bp10.x + balOut, bp10.y);
              ctx.lineTo(bp11.x + balOut, bp11.y); ctx.lineTo(bp01.x + balOut, bp01.y);
              ctx.closePath(); ctx.stroke();
            }
          }
        }
        // Rooftop parapet balustrade + central pediment w/ cartouche along side roofline!
        const bal0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.04, 1.0);
        const bal1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.96, 1.0);
        const pedL = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.34, 1.0);
        const pedR = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.66, 1.0);
        const pedP = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0.50, 1.09);
        ctx.strokeStyle = trimCol;
        ctx.lineWidth = Math.max(2, Math.round(near.w * 0.015));
        ctx.beginPath(); ctx.moveTo(bal0.x, bal0.y - 2); ctx.lineTo(bal1.x, bal1.y - 2); ctx.stroke();
        ctx.fillStyle = trimCol;
        ctx.beginPath(); ctx.moveTo(pedL.x, pedL.y); ctx.lineTo(pedP.x, pedP.y); ctx.lineTo(pedR.x, pedR.y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = inkCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pedL.x, pedL.y); ctx.lineTo(pedP.x, pedP.y); ctx.lineTo(pedR.x, pedR.y); ctx.closePath(); ctx.stroke();
      } else {
        // Horizontal timber logs (wooden_izba_3d), clapboard (irkutsk_terem_2f), or merchant trim
        ctx.lineWidth = 1;
        const bands = isTerem ? 9 : b.type === 'wooden_izba_3d' ? 7 : 2;
        for (let k = 1; k < bands; k++) {
          const v = k / bands;
          const p0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, v);
          const p1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, v);
          ctx.strokeStyle = (b.type === 'wooden_izba_3d' || isTerem) ? seamCol : trimCol;
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
          if (b.type === 'wooden_izba_3d' && near.w > 24) {
            const h0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 0, v + 0.025);
            const h1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, 1, v + 0.025);
            ctx.strokeStyle = lerpColor('#a87246', fogColor, f);
            ctx.beginPath(); ctx.moveTo(h0.x, h0.y); ctx.lineTo(h1.x, h1.y); ctx.stroke();
          }
        }

        // Authentic Irkutsk sawtooth lace eaves (подзоры) along top cornice!
        if ((b.type === 'wooden_izba_3d' || isTerem) && near.w > 24 && facadeSpanPx > 12) {
          const teeth = isTerem ? 12 : 10;
          ctx.fillStyle = trimCol;
          for (let ti = 0; ti < teeth; ti++) {
            const tu = (ti + 0.5) / teeth;
            const tp = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, tu, 0.90);
            ctx.fillRect(Math.round(tp.x - 1), Math.round(tp.y), 2, 3);
          }
        }

        // Irkutsk carved наличники + open white/mint/sky-blue shutters (ставни!)
        const cols = isTerem ? 4 : 3;
        for (let fl = 0; fl < floors; fl++) {
          const v0 = (fl + 0.22) / floors;
          const vMid = (fl + 0.50) / floors;
          const v1 = (fl + 0.74) / floors;
          for (let c = 0; c < cols; c++) {
            const u0 = (c + 0.26) / cols;
            const u1 = (c + 0.74) / cols;
            const hasShutters = (b.type === 'wooden_izba_3d') || (isTerem && fl === 0);
            if (hasShutters && near.w > 24) {
              const sL00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.16, v0 - 0.02);
              const sL10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v0 - 0.02);
              const sL11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v1 + 0.02);
              const sL01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.16, v1 + 0.02);
              this._drawQuad(ctx, sL00.x, sL00.y, sL10.x, sL10.y, sL11.x, sL11.y, sL01.x, sL01.y, shutterCol);
              const sR00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v0 - 0.02);
              const sR10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.16, v0 - 0.02);
              const sR11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.16, v1 + 0.02);
              const sR01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v1 + 0.02);
              this._drawQuad(ctx, sR00.x, sR00.y, sR10.x, sR10.y, sR11.x, sR11.y, sR01.x, sR01.y, shutterCol);
            }
            const t00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v0 - 0.06);
            const t10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v0 - 0.06);
            const t11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v1 + 0.07);
            const t01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v1 + 0.07);
            const frameCol = (b.type === 'wooden_izba_3d') ? accentCol : (isTerem && fl === 1) ? accentCol : trimCol;
            this._drawQuad(ctx, t00.x, t00.y, t10.x, t10.y, t11.x, t11.y, t01.x, t01.y, frameCol);

            // Carved crown above window (очелье / кокошник)
            const kL = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0 - 0.05, v1 + 0.07);
            const kR = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1 + 0.05, v1 + 0.07);
            const kP = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, (u0 + u1) * 0.5, Math.min(0.95, v1 + 0.14));
            ctx.fillStyle = frameCol;
            ctx.beginPath(); ctx.moveTo(kL.x, kL.y); ctx.lineTo(kP.x, kP.y); ctx.lineTo(kR.x, kR.y); ctx.closePath(); ctx.fill();

            ctx.strokeStyle = inkCol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(t00.x, t00.y); ctx.lineTo(t10.x, t10.y); ctx.lineTo(kR.x, kR.y); ctx.lineTo(kP.x, kP.y); ctx.lineTo(kL.x, kL.y); ctx.closePath();
            ctx.stroke();

            // Upper cool glass & lower warm curtained glass
            const lit = hash1(seed + c * 11 + fl) > 0.42;
            const u00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, vMid);
            const u10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, vMid);
            const u11 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v1);
            const u01 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v1);
            this._drawQuad(ctx, u00.x, u00.y, u10.x, u10.y, u11.x, u11.y, u01.x, u01.y, winUpper);
            const l00 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u0, v0);
            const l10 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, u1, v0);
            this._drawQuad(ctx, l00.x, l00.y, l10.x, l10.y, u10.x, u10.y, u00.x, u00.y, lit ? winLowerLit : winLowerDark);

            if (near.w > 24 && facadeSpanPx > 12) {
              const mp0 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, (u0 + u1) * 0.5, v0);
              const mp1 = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, (u0 + u1) * 0.5, v1);
              ctx.strokeStyle = trimCol;
              ctx.beginPath(); ctx.moveTo(mp0.x, mp0.y); ctx.lineTo(mp1.x, mp1.y); ctx.stroke();
            }
          }
        }

        // Photo 2 signature steep triangular gables + square baroque turrets w/ thin spires along roofline!
        if (isTerem && near.w > 22) {
          for (const tu of [0.22, 0.72]) {
            const gL = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, tu - 0.12, 1.0);
            const gR = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, tu + 0.12, 1.0);
            const gP = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, tu, 1.24);
            const spTop = bilerp(nInX, nBotY, fInX, fBotY, fInX, fTopY, nInX, nTopY, tu, 1.44);
            ctx.fillStyle = roofCol;
            ctx.beginPath(); ctx.moveTo(gL.x, gL.y); ctx.lineTo(gP.x, gP.y); ctx.lineTo(gR.x, gR.y); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = inkCol;
            ctx.beginPath(); ctx.moveTo(gL.x, gL.y); ctx.lineTo(gP.x, gP.y); ctx.lineTo(gR.x, gR.y); ctx.closePath(); ctx.stroke();
            // Thin spire rising from turret cap
            ctx.strokeStyle = inkCol;
            ctx.beginPath(); ctx.moveTo(gP.x, gP.y); ctx.lineTo(spTop.x, spTop.y); ctx.stroke();
            ctx.fillStyle = lerpColor('#e0bd68', fogColor, f);
            ctx.fillRect(Math.round(spTop.x - 1), Math.round(spTop.y), 2, 2);
          }
        }
      }
    }

    // Crisp 1px dark warm-ink silhouette outline around receding side facade
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(nInX, nBotY);
    ctx.lineTo(fInX, fBotY);
    ctx.lineTo(fInX, fTopY);
    ctx.lineTo(nInX, nTopY);
    ctx.closePath();
    ctx.stroke();

    // 2. FRONT END-WALL facing oncoming player (drawn only when near face is in front of camera)
    if (nearIdx === seg.index) {
      const fLeft = Math.min(nInX, nOutX);
      const fW = Math.abs(nOutX - nInX);
      const fH = nBotY - nTopY;

      ctx.fillStyle = frontCol;
      ctx.fillRect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));

      // Ground plinth on front end-wall
      ctx.fillStyle = lerpColor(plinthCol, '#20181a', 0.2);
      const fPlH = Math.max(2, Math.round(fH * (isStalinka ? 0.25 : isKhrush ? 0.065 : 0.11)));
      ctx.fillRect(Math.round(fLeft), Math.round(nBotY - fPlH), Math.round(fW), fPlH);

      // Log notch ends (венцы) along corner of wooden izba!
      if (b.type === 'wooden_izba_3d' && fW > 10 && fH > 14) {
        const notchW = Math.max(2, Math.round(fW * 0.07));
        for (let k = 1; k < 7; k++) {
          const ly = Math.round(nBotY - (k / 7) * fH);
          ctx.fillStyle = k % 2 === 0 ? sideCol : seamCol;
          ctx.fillRect(Math.round(nInX - notchW * 0.5), ly - 1, notchW, 2);
          ctx.strokeStyle = inkCol;
          ctx.strokeRect(Math.round(nInX - notchW * 0.5), ly - 1, notchW, 2);
        }
      }

      // Crisp 1px warm-ink outer border around front wall
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(fLeft), Math.round(nTopY), Math.round(fW), Math.round(fH));

      if (fW > 10 && fH > 14) {
        if (isKhrush) {
          // Flat parapet roof cap + elevator/vent box + TV antenna silhouette
          ctx.fillStyle = roofCol;
          ctx.fillRect(Math.round(fLeft - 1), Math.round(nTopY - 3), Math.round(fW + 2), 4);
          ctx.strokeStyle = inkCol;
          ctx.strokeRect(Math.round(fLeft - 1), Math.round(nTopY - 3), Math.round(fW + 2), 4);
          if (fW > 20 && hash1(seed + 23) > 0.35) {
            const vx = Math.round(fLeft + fW * (0.28 + hash1(seed + 31) * 0.38));
            const vw = Math.max(4, Math.round(fW * 0.16));
            const vh = Math.max(3, Math.round(fH * 0.07));
            ctx.fillStyle = seamCol;
            ctx.fillRect(vx, Math.round(nTopY - 3 - vh), vw, vh);
            ctx.strokeStyle = inkCol;
            ctx.strokeRect(vx, Math.round(nTopY - 3 - vh), vw, vh);
          }
          if (fW > 24 && hash1(seed + 41) > 0.45) {
            const ax = Math.round(fLeft + fW * 0.25);
            const ay = Math.round(nTopY - 3);
            ctx.strokeStyle = inkCol;
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 9); ctx.moveTo(ax - 3, ay - 7); ctx.lineTo(ax + 3, ay - 7); ctx.stroke();
          }

          // Stairwell staggered vertical multi-pane windows on front end-wall
          const sw = Math.max(3, Math.round(fW * 0.14));
          const sx = Math.round(fLeft + fW * 0.43);
          for (let fl = 1; fl < floors; fl++) {
            const wy = Math.round(nBotY - ((fl + 0.55) / floors) * fH);
            const wh = Math.max(3, Math.round(fH / floors * 0.42));
            ctx.fillStyle = winFrame;
            ctx.fillRect(sx - 1, wy - 1, sw + 2, wh + 2);
            ctx.fillStyle = winUpper;
            ctx.fillRect(sx, wy, sw, Math.max(1, Math.round(wh * 0.5)));
            ctx.fillStyle = hash1(seed + fl * 5) > 0.45 ? winLowerLit : winLowerDark;
            ctx.fillRect(sx, wy + Math.round(wh * 0.5), sw, Math.max(1, Math.round(wh * 0.5)));
            ctx.strokeStyle = inkCol;
            ctx.strokeRect(sx - 1, wy - 1, sw + 2, wh + 2);
          }
          // Подъезд entrance canopy & dark doorway
          const dw = Math.max(5, Math.round(fW * 0.24));
          const dh = Math.max(6, Math.round(fH * 0.14));
          const dx = Math.round(fLeft + fW * 0.38);
          ctx.fillStyle = lerpColor('#2d2528', fogColor, f);
          ctx.fillRect(dx, Math.round(nBotY - dh), dw, dh);
          ctx.fillStyle = trimCol;
          ctx.fillRect(dx - 2, Math.round(nBotY - dh - 3), dw + 4, 3);
          ctx.strokeStyle = inkCol;
          ctx.strokeRect(dx - 2, Math.round(nBotY - dh - 3), dw + 4, 3);
        } else if (isStalinka) {
          // Stalinist monumental end-wall: cornice, parapet balustrade, front pediment & corner urns!
          ctx.fillStyle = trimCol;
          ctx.fillRect(Math.round(fLeft - 2), Math.round(nTopY - 4), Math.round(fW + 4), 5);
          ctx.strokeStyle = inkCol;
          ctx.strokeRect(Math.round(fLeft - 2), Math.round(nTopY - 4), Math.round(fW + 4), 5);
          const nPeakX = (nInX + nOutX) * 0.5;
          ctx.fillStyle = trimCol;
          ctx.beginPath();
          ctx.moveTo(Math.round(fLeft + fW * 0.22), Math.round(nTopY - 4));
          ctx.lineTo(nPeakX, Math.round(nTopY - Math.max(6, fH * 0.10)));
          ctx.lineTo(Math.round(fLeft + fW * 0.78), Math.round(nTopY - 4));
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Decorative stone corner urns / pedestals
          ctx.fillStyle = trimCol;
          ctx.fillRect(Math.round(fLeft), Math.round(nTopY - 9), 3, 5);
          ctx.fillRect(Math.round(fLeft + fW - 3), Math.round(nTopY - 9), 3, 5);
          // Grand central vertical window stack
          for (let fl = 0; fl < floors; fl++) {
            const wy = Math.round(nBotY - ((fl + 0.72) / floors) * fH);
            const wh = Math.max(4, Math.round(fH / floors * 0.48));
            const ww = Math.max(4, Math.round(fW * 0.24));
            const wx = Math.round(nPeakX - ww / 2);
            ctx.fillStyle = trimCol; ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
            ctx.fillStyle = winUpper; ctx.fillRect(wx, wy, ww, Math.round(wh * 0.5));
            ctx.fillStyle = hash1(seed + fl * 9) > 0.45 ? winLowerLit : winLowerDark;
            ctx.fillRect(wx, wy + Math.round(wh * 0.5), ww, Math.max(1, wh - Math.round(wh * 0.5)));
            ctx.strokeStyle = inkCol; ctx.strokeRect(wx - 1, wy - 1, ww + 2, wh + 2);
          }
        } else {
          // Pitched standing-seam tin roof slope + Irkutsk gable + chimney / green downspout!
          const peakH = Math.round(fH * (b.type === 'wooden_izba_3d' ? 0.52 : isTerem ? 0.38 : 0.32));
          const nPeakX = (nInX + nOutX) * 0.5;
          const fPeakX = (fInX + fOutX) * 0.5;
          const fPeakH = (fBotY - fTopY) * (b.type === 'wooden_izba_3d' ? 0.52 : isTerem ? 0.38 : 0.32);

          // Receding pitched roof slope facing road
          this._drawQuad(ctx, nInX, nTopY, nPeakX, nTopY - peakH, fPeakX, fTopY - fPeakH, fInX, fTopY, roofCol);

          if (near.w > 22 && facadeSpanPx > 6) {
            ctx.strokeStyle = lerpColor(roofCol, '#1a1216', 0.35);
            ctx.lineWidth = 1;
            for (let s = 1; s < 5; s++) {
              const su = s / 5;
              const rp0 = bilerp(nInX, nTopY, fInX, fTopY, fPeakX, fTopY - fPeakH, nPeakX, nTopY - peakH, su, 0);
              const rp1 = bilerp(nInX, nTopY, fInX, fTopY, fPeakX, fTopY - fPeakH, nPeakX, nTopY - peakH, su, 1);
              ctx.beginPath(); ctx.moveTo(rp0.x, rp0.y); ctx.lineTo(rp1.x, rp1.y); ctx.stroke();
            }
          }
          ctx.strokeStyle = inkCol;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nInX, nTopY); ctx.lineTo(nPeakX, nTopY - peakH); ctx.lineTo(fPeakX, fTopY - fPeakH); ctx.lineTo(fInX, fTopY); ctx.closePath();
          ctx.stroke();

          if (fW > 14) {
            const cw = Math.max(3, Math.round(fW * 0.11));
            const ch = Math.max(4, Math.round(peakH * 0.45));
            const cx0 = Math.round(nPeakX + (side > 0 ? -cw * 1.4 : cw * 0.4));
            const cy0 = Math.round(nTopY - peakH * 0.85 - ch * 0.5);
            ctx.fillStyle = lerpColor('#9a5342', fogColor, f);
            ctx.fillRect(cx0, cy0, cw, ch);
            ctx.fillStyle = lerpColor('#4a342e', fogColor, f);
            ctx.fillRect(cx0 - 1, cy0 - 1, cw + 2, 2);
            ctx.strokeStyle = inkCol;
            ctx.strokeRect(cx0, cy0, cw, ch);
          }

          // Front gable triangle: mint planked mezzanine for Photo 1 izba, siding for terem/merchant
          ctx.fillStyle = b.type === 'wooden_izba_3d' ? accentCol : frontCol;
          ctx.beginPath();
          ctx.moveTo(fLeft - 2, nTopY + 1);
          ctx.lineTo(nPeakX, nTopY - peakH);
          ctx.lineTo(fLeft + fW + 2, nTopY + 1);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = roofCol;
          ctx.lineWidth = Math.max(2, Math.round(near.w * 0.03));
          ctx.beginPath();
          ctx.moveTo(fLeft - 3, nTopY + 1);
          ctx.lineTo(nPeakX, nTopY - peakH);
          ctx.lineTo(fLeft + fW + 3, nTopY + 1);
          ctx.stroke();

          ctx.strokeStyle = inkCol;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(fLeft - 3, nTopY + 1);
          ctx.lineTo(nPeakX, nTopY - peakH);
          ctx.lineTo(fLeft + fW + 3, nTopY + 1);
          ctx.stroke();

          // Carved front window with наличник + kokoshnik crown + multi-pane glass
          const winW = Math.max(4, Math.round(fW * 0.28));
          const winH = Math.max(5, Math.round(fH * 0.32));
          const wx = Math.round(nPeakX - winW / 2);
          const wy = Math.round(nBotY - fH * 0.65);
          ctx.fillStyle = b.type === 'wooden_izba_3d' ? accentCol : trimCol;
          ctx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);
          ctx.beginPath();
          ctx.moveTo(wx - 3, wy - 2); ctx.lineTo(Math.round(nPeakX), wy - 5); ctx.lineTo(wx + winW + 3, wy - 2);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = inkCol;
          ctx.strokeRect(wx - 2, wy - 2, winW + 4, winH + 4);
          ctx.fillStyle = winUpper;
          ctx.fillRect(wx, wy, winW, Math.round(winH * 0.5));
          ctx.fillStyle = hash1(seed + 9) > 0.35 ? winLowerLit : winLowerDark;
          ctx.fillRect(wx, wy + Math.round(winH * 0.5), winW, Math.max(1, winH - Math.round(winH * 0.5)));
          ctx.strokeStyle = trimCol;
          ctx.beginPath();
          ctx.moveTo(Math.round(nPeakX), wy); ctx.lineTo(Math.round(nPeakX), wy + winH);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  _drawHeadlightBeams(ctx, player, intensity, timeSec) {
    const steerX = (player.steerVisual || 0) * 3.0 * RES_SCALE;
    const carY = INTERNAL_HEIGHT - Math.round(44 * RES_SCALE) + (player.bounce || 0) * 1.4 * RES_SCALE;
    const leftX = HALF_W - 42 * RES_SCALE + steerX;
    const rightX = HALF_W + 42 * RES_SCALE + steerX;
    const targetY = Math.round(HALF_H + INTERNAL_HEIGHT * 0.06);
    const flicker = 0.94 + Math.sin(timeSec * 31) * 0.06;
    const alpha = 0.20 * intensity * flicker;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const hx of [leftX, rightX]) {
      const grad = ctx.createLinearGradient(hx, carY, hx, targetY);
      grad.addColorStop(0, `rgba(255, 244, 198, ${alpha * 1.4})`);
      grad.addColorStop(0.55, `rgba(255, 224, 150, ${alpha * 0.7})`);
      grad.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(hx - 10 * RES_SCALE, carY);
      ctx.lineTo(hx + 10 * RES_SCALE, carY);
      ctx.lineTo(hx + 66 * RES_SCALE, targetY);
      ctx.lineTo(hx - 54 * RES_SCALE, targetY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawIceCracks(ctx, seg, x1, y1, w1, x2, y2, w2) {
    const h = hash1(seg.index * 5.71);
    if (h < 0.32) return;
    const u0 = (h - 0.5) * 1.5;
    const u1 = u0 + (hash1(seg.index * 9.13) - 0.5) * 0.7;
    ctx.strokeStyle = 'rgba(232, 249, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1 + u0 * w1, y1);
    ctx.lineTo(x2 + u1 * w2, y2);
    ctx.stroke();

    if (h > 0.78) {
      const u2 = u1 + (h - 0.5) * 0.45;
      ctx.beginPath();
      ctx.moveTo(x2 + u1 * w2, y2);
      ctx.lineTo(x1 + u2 * w1, y1);
      ctx.stroke();
    }
  }

  _drawPerspectiveSlopedQuadTexture(ctx, img, nBotX, nBotY, fBotX, fBotY, fTopX, fTopY, nTopX, nTopY, fogColor, fogAmount, strips = 14, nearScale = 0, farScale = 0) {
    if (!img || !img.canvas) return;
    const src = img.canvas;
    const iw = img.w || src.width;
    const ih = img.h || src.height;
    if (iw <= 0 || ih <= 0) return;

    const spanX = Math.max(Math.abs(fBotX - nBotX), Math.abs(fTopX - nTopX));
    if (spanX < 2) return;

    const hasPersp = nearScale > 0.0001 && farScale > 0.0001;
    const invPersp = (u) => {
      if (!hasPersp) return u;
      const denom = (1 - u) * nearScale + u * farScale;
      return denom > 1e-6 ? (u * farScale) / denom : u;
    };

    const stripCount = clamp(Math.ceil(spanX / 10), 4, Math.min(strips, 16));

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(nBotX, nBotY);
    ctx.lineTo(nTopX, nTopY);
    ctx.lineTo(fTopX, fTopY);
    ctx.lineTo(fBotX, fBotY);
    ctx.closePath();
    ctx.clip();
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < stripCount; i++) {
      const u0 = i / stripCount;
      const u1 = (i + 1) / stripCount;
      const u1Pad = Math.min(1, u1 + 0.008);
      const t0 = invPersp(u0);
      const t1 = invPersp(u1Pad);
      const sx = t0 * iw;
      const sw = Math.max(0.5, (t1 - t0) * iw);

      const r0x = lerp(nTopX, fTopX, u0);
      const r0y = lerp(nTopY, fTopY, u0);
      const r1x = lerp(nTopX, fTopX, u1Pad);
      const r1y = lerp(nTopY, fTopY, u1Pad);
      const b0x = lerp(nBotX, fBotX, u0);
      const b0y = lerp(nBotY, fBotY, u0);

      const a = (r1x - r0x) / sw;
      const b = (r1y - r0y) / sw;
      const c = (b0x - r0x) / ih;
      const d = (b0y - r0y) / ih;
      if (!Number.isFinite(a) || !Number.isFinite(d) || Math.abs(a * d - b * c) < 1e-4) continue;

      ctx.save();
      ctx.transform(a, b, c, d, r0x, r0y);
      ctx.drawImage(src, sx, 0, sw, ih, 0, 0, sw, ih);
      ctx.restore();
    }

    if (fogAmount > 0.04) {
      ctx.globalAlpha = clamp(fogAmount * 0.72, 0, 0.72);
      ctx.fillStyle = fogColor;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _drawPerspectiveQuadTexture(ctx, img, nInX, nBotY, fInX, fBotY, fTopY, nTopY, u0, u1, v0, v1, fogColor, fogAmount, strips = 36, nearScale = 0, farScale = 0, srcU0 = 0, srcU1 = 1) {
    if (!img || !img.canvas) return;
    const src = img.canvas;
    const iw = img.w || src.width;
    const ih = img.h || src.height;
    if (iw <= 0 || ih <= 0) return;

    // Ensure text ALWAYS reads left-to-right in screen space on BOTH sides of the road!
    const flipped = nInX > fInX;
    const x0 = flipped ? fInX : nInX;
    const x1 = flipped ? nInX : fInX;
    const bY0 = flipped ? fBotY : nBotY;
    const bY1 = flipped ? nBotY : fBotY;
    const tY0 = flipped ? fTopY : nTopY;
    const tY1 = flipped ? nTopY : fTopY;
    const s0 = flipped ? farScale : nearScale;
    const s1 = flipped ? nearScale : farScale;
    const hasPersp = s0 > 0.0001 && s1 > 0.0001;

    const totalSpan = x1 - x0;
    if (totalSpan < 2) return;

    const uSpan = u1 - u0;
    if (Math.abs(uSpan) < 1e-5) return;

    // Subdivide in viewport-clipped screen-X space so near-plane wings NEVER stretch 4 texels across 700px!
    const quadX0 = x0 + totalSpan * u0;
    const quadX1 = x0 + totalSpan * u1;
    const visX0 = Math.max(0, quadX0);
    const visX1 = Math.min(INTERNAL_WIDTH, quadX1);
    const visW = visX1 - visX0;
    if (visW < 2) return;

    const uVis0 = clamp((visX0 - x0) / totalSpan, u0, u1);
    const uVis1 = clamp((visX1 - x0) / totalSpan, u0, u1);
    if (uVis1 - uVis0 < 1e-5) return;

    const stripCount = clamp(Math.ceil(visW / 8), 4, Math.min(strips, 44));

    const p00x = x0 + totalSpan * u0;
    const p10x = x0 + totalSpan * u1;
    const p00y = lerp(bY0, bY1, u0) + (lerp(tY0, tY1, u0) - lerp(bY0, bY1, u0)) * v0;
    const p10y = lerp(bY0, bY1, u1) + (lerp(tY0, tY1, u1) - lerp(bY0, bY1, u1)) * v0;
    const p11y = lerp(bY0, bY1, u1) + (lerp(tY0, tY1, u1) - lerp(bY0, bY1, u1)) * v1;
    const p01y = lerp(bY0, bY1, u0) + (lerp(tY0, tY1, u0) - lerp(bY0, bY1, u0)) * v1;

    // Exact inverse perspective mapping from screen fraction u ∈ [0..1] to world texture fraction t ∈ [0..1]
    const invPersp = (u) => {
      if (!hasPersp) return u;
      const denom = (1 - u) * s0 + u * s1;
      return denom > 1e-6 ? (u * s1) / denom : u;
    };

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p00x, p00y);
    ctx.lineTo(p10x, p10y);
    ctx.lineTo(p10x, p11y);
    ctx.lineTo(p00x, p01y);
    ctx.closePath();
    ctx.clip();
    ctx.imageSmoothingEnabled = false;

    for (let s = 0; s < stripCount; s++) {
      const fA = s / stripCount;
      const fB = (s + 1) / stripCount;
      const uA = lerp(uVis0, uVis1, fA);
      const uB = lerp(uVis0, uVis1, fB);

      const tA = clamp(invPersp((uA - u0) / uSpan), 0, 1);
      const tB = clamp(invPersp((uB - u0) / uSpan), 0, 1);
      const uSrcA = lerp(srcU0, srcU1, Math.min(tA, tB));
      const uSrcB = lerp(srcU0, srcU1, Math.max(tA, tB));

      const bAY = lerp(bY0, bY1, uA), tAY = lerp(tY0, tY1, uA);
      const bBY = lerp(bY0, bY1, uB), tBY = lerp(tY0, tY1, uB);
      const q0y = bAY + (tAY - bAY) * v0;
      const q1y = bBY + (tBY - bBY) * v0;
      const q2y = bBY + (tBY - bBY) * v1;
      const q3y = bAY + (tAY - bAY) * v1;

      const sx = Math.floor(uSrcA * iw);
      const sw = Math.max(1, Math.ceil(uSrcB * iw) - sx);
      const dx = Math.floor(x0 + totalSpan * uA);
      const dw = Math.max(2, Math.ceil(x0 + totalSpan * uB) - dx + 1);
      const dy = Math.floor(Math.min(q2y, q3y));
      const dh = Math.max(1, Math.ceil(Math.max(q0y, q1y)) - dy);
      ctx.drawImage(src, sx, 0, sw, ih, dx, dy, dw, dh);
    }

    if (fogAmount > 0.04) {
      ctx.globalAlpha = clamp(fogAmount * 0.72, 0, 0.72);
      ctx.fillStyle = fogColor;
      ctx.fill();
    }
    ctx.restore();
  }

  _drawQuad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  }

  _drawPrayerFlagsArch(ctx, seg, clipY, timeSec, fogAmount, fogColor) {
    // Overhead Tibetan Buddhist 5-element prayer-flag garlands (лунгта / хий морин) strung between masts!
    const w = seg.p1.screen.w;
    if (w < 10) return;
    const cx = seg.p1.screen.x;
    const groundY = seg.p1.screen.y;
    const mastH = w * 1.48;
    const mastW = Math.max(2, Math.round(w * 0.055));
    const leftX = cx - w * 1.32;
    const rightX = cx + w * 1.32;
    const topY = groundY - mastH;
    if (topY > (clipY || INTERNAL_HEIGHT)) return;

    const f = clamp(fogAmount * 0.55, 0, 0.55);
    const mastCol = lerpColorFast('#6e3a20', fogColor, f);
    const goldCol = lerpColorFast('#f0c64a', fogColor, f);
    const ropeCol = lerpColorFast('#3b281c', fogColor, f);
    // Authentic Tibetan 5-element order: blue (sky), white (cloud), red (fire), green (water), yellow (earth)
    const palette = ['#2b6be6', '#f4f7fc', '#e03a28', '#28a352', '#f2c629'];

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // Sturdy carved wooden masts on both shoulders w/ crimson bands & golden finials
    for (const mx of [leftX, rightX]) {
      ctx.fillStyle = mastCol;
      ctx.fillRect(Math.round(mx - mastW * 0.5), Math.round(topY), mastW, Math.ceil(mastH));
      ctx.fillStyle = goldCol;
      ctx.fillRect(Math.round(mx - mastW * 0.75), Math.round(topY - mastW * 1.1), Math.max(2, Math.round(mastW * 1.5)), Math.max(2, Math.round(mastW * 1.1)));
      if (w >= 28) {
        // Vertical ribbon tassel hanging from each mast top
        const sw = Math.sin(timeSec * 5 + mx * 0.05) * Math.max(1, w * 0.03);
        ctx.fillStyle = lerpColorFast('#e03a28', fogColor, f);
        ctx.fillRect(Math.round(mx + sw), Math.round(topY + w * 0.06), Math.max(2, Math.round(w * 0.025)), Math.round(w * 0.34));
        // Swaying glowing red-and-gold Chinatown silk lantern suspended near each mast top
        const lSw = Math.sin(timeSec * 3.1 + mx * 0.03 + seg.index * 0.2) * Math.max(1, w * 0.022);
        const lX = mx + (mx < cx ? w * 0.16 : -w * 0.16) + lSw;
        const lY = topY + w * 0.22;
        const lR = Math.max(3, w * 0.075);
        ctx.fillStyle = lerpColorFast('#d92424', fogColor, f * 0.6);
        ctx.beginPath();
        ctx.ellipse(lX, lY, lR * 0.9, lR * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = lerpColorFast('#ffd85a', fogColor, f * 0.5);
        ctx.fillRect(Math.round(lX - lR * 0.4), Math.round(lY - lR * 1.15), Math.max(2, Math.round(lR * 0.8)), Math.max(1, Math.round(lR * 0.32)));
        ctx.fillRect(Math.round(lX - lR * 0.35), Math.round(lY + lR * 0.9), Math.max(2, Math.round(lR * 0.7)), Math.max(1, Math.round(lR * 0.28)));
      }
    }

    // Two sagging catenary prayer-flag ropes across the road!
    const flagCount = w >= 42 ? 15 : 10;
    const flagW = Math.max(2, ((rightX - leftX) / flagCount) * 0.78);
    const flagH = Math.max(3, w * 0.14);
    for (let row = 0; row < 2; row++) {
      const yAnchor = topY + row * w * 0.25 + w * 0.04;
      const sag = w * (0.24 - row * 0.04);

      ctx.strokeStyle = ropeCol;
      ctx.lineWidth = Math.max(1, w * 0.014);
      ctx.beginPath();
      ctx.moveTo(leftX, yAnchor);
      ctx.quadraticCurveTo(cx, yAnchor + sag * 1.65, rightX, yAnchor);
      ctx.stroke();

      for (let k = 0; k < flagCount; k++) {
        const u = (k + 0.5) / flagCount;
        const fx = lerp(leftX, rightX, u);
        // Quadratic Bezier point along sagging rope
        const fy = (1 - u) * (1 - u) * yAnchor + 2 * (1 - u) * u * (yAnchor + sag * 1.65) + u * u * yAnchor;
        const sway = Math.sin(timeSec * 6.5 + k * 0.72 + seg.index * 0.3 + row) * Math.max(0.8, w * 0.018);
        const col = lerpColorFast(palette[(k + row * 2) % 5], fogColor, f * 0.75);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(fx - flagW * 0.5, fy);
        ctx.lineTo(fx + flagW * 0.5, fy);
        ctx.lineTo(fx + flagW * 0.5 + sway, fy + flagH);
        ctx.lineTo(fx - flagW * 0.5 + sway, fy + flagH * 0.92);
        ctx.closePath();
        ctx.fill();
        if (flagW >= 5 && flagH >= 6) {
          // Subtle woodblock mantra print ink lines inside each flag
          ctx.fillStyle = 'rgba(28, 22, 20, 0.26)';
          ctx.fillRect(Math.round(fx - flagW * 0.3 + sway * 0.3), Math.round(fy + flagH * 0.30), Math.max(2, Math.round(flagW * 0.6)), 1);
          ctx.fillRect(Math.round(fx - flagW * 0.22 + sway * 0.5), Math.round(fy + flagH * 0.58), Math.max(2, Math.round(flagW * 0.44)), 1);
        }
      }
    }

    ctx.restore();
  }

  _drawEternalFlameOnGround(ctx, segments, info, maxSegIdx, clipY, timeSec) {
    // True 1/z perspective-projected sculpted 3D granite octagon + extruded 3D bronze star
    // + pixel-locked animated Eternal Flame drawn dead-center on the burner nozzle!
    const nearSeg = segments[info.nearIdx];
    const farSeg = segments[Math.min(maxSegIdx, info.farIdx)];
    if (!nearSeg || !farSeg || nearSeg.p1.camera.z <= CAMERA_DEPTH || farSeg.p2.camera.z <= CAMERA_DEPTH) return;

    const sNear = nearSeg.p1.screen.scale || 1;
    const sFar = farSeg.p2.screen.scale || 1;
    const nyf = nearSeg.p1.screen.yf !== undefined ? nearSeg.p1.screen.yf : nearSeg.p1.screen.y;
    const fyf = farSeg.p2.screen.yf !== undefined ? farSeg.p2.screen.yf : farSeg.p2.screen.y;

    const pt = (uLat, vT, elev = 0) => {
      const denom = (1 - vT) * sFar + vT * sNear;
      const t = denom > 1e-6 ? (vT * sNear) / denom : vT;
      const y = lerp(nyf, fyf, t);
      const w = lerp(nearSeg.p1.screen.w, farSeg.p2.screen.w, t);
      const cx = lerp(nearSeg.p1.screen.x, farSeg.p2.screen.x, t);
      return [cx + uLat * w, y - elev * (w / HALF_W) * RES_SCALE];
    };

    const uC = info.offset;
    const uR = info.halfW;
    const mapDisk = (angles, rFrac, elev = 0) =>
      angles.map(([a, rf]) => pt(uC + Math.cos(a) * uR * (rf ?? rFrac), 0.5 + Math.sin(a) * 0.48 * (rf ?? rFrac), elev));

    const drawPoly = (pts, fill, stroke = null) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    const needClip = clipY < INTERNAL_HEIGHT && Math.max(nyf, fyf) > clipY;
    if (needClip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // 1. Tall sculpted octagonal granite plinth with vertical beveled side walls (elev 0 -> 18)
    const octAng = Array.from({ length: 8 }, (_, k) => [(k * Math.PI) / 4 + Math.PI / 8, 1.0]);
    const basePts = mapDisk(octAng, 1.0, 0);
    const topPts = mapDisk(octAng, 0.92, 18);
    const wallShades = ['#48515e', '#3a424e', '#2c333d', '#1f242b', '#1f242b', '#272d36', '#323944', '#48515e'];
    for (let k = 0; k < 8; k++) {
      const k2 = (k + 1) % 8;
      // Draw front-facing vertical granite side quads cleanly
      if (Math.sin(octAng[k][0]) >= -0.35 || Math.sin(octAng[k2][0]) >= -0.35) {
        drawPoly([basePts[k], basePts[k2], topPts[k2], topPts[k]], wallShades[k], '#1a1e24');
      }
    }
    drawPoly(topPts, '#636b78', '#8c96a6');

    // Stepped dark granite inner collar (elev 18 -> 23)
    const colBot = mapDisk(octAng, 0.80, 18);
    const colTop = mapDisk(octAng, 0.78, 23);
    for (let k = 0; k < 8; k++) {
      const k2 = (k + 1) % 8;
      drawPoly([colBot[k], colBot[k2], colTop[k2], colTop[k]], k < 4 ? '#2b313a' : '#3d4552');
    }
    drawPoly(colTop, '#4f5662', '#262b33');

    // 2. Extruded 3D bronze 5-pointed star with vertical bevel walls & ridged pyramidal facets
    const starAngles = Array.from({ length: 10 }, (_, k) => [
      -Math.PI / 2 + (k * Math.PI) / 5,
      k % 2 === 0 ? 0.82 : 0.36,
    ]);
    const stBot = mapDisk(starAngles, 1.0, 21);
    const stTop = starAngles.map(([a, rf], k) =>
      pt(uC + Math.cos(a) * uR * rf, 0.5 + Math.sin(a) * 0.48 * rf, k % 2 === 0 ? 25 : 29)
    );
    // Dark-bronze vertical 3D side bevels
    for (let k = 0; k < 10; k++) {
      const k2 = (k + 1) % 10;
      drawPoly([stBot[k], stBot[k2], stTop[k2], stTop[k]], k % 2 === 0 ? '#6e4425' : '#4a2d18', '#1f1410');
    }
    // 10 crisp 3D ridged pyramidal facets meeting at raised center apex (elev 36)
    const apexPt = pt(uC, 0.5, 36);
    const facetColors = [
      '#f2c57c', '#7f4c27', '#d99d57', '#5e361a', '#e8b66c',
      '#6b3e1f', '#d99d57', '#7f4c27', '#f2c57c', '#5e361a',
    ];
    for (let k = 0; k < 10; k++) {
      const k2 = (k + 1) % 10;
      drawPoly([apexPt, stTop[k], stTop[k2]], facetColors[k], '#1f1410');
    }

    // 3. Raised cylindrical bronze gas burner bowl (elev 30 -> 36) + glowing hot core
    const ringAng = Array.from({ length: 10 }, (_, k) => [(k * Math.PI) / 5, 0.23]);
    const bBot = mapDisk(ringAng, 0.23, 30);
    const bTop = mapDisk(ringAng, 0.20, 36);
    for (let k = 0; k < 10; k++) {
      const k2 = (k + 1) % 10;
      drawPoly([bBot[k], bBot[k2], bTop[k2], bTop[k]], '#3d2616', '#1c120d');
    }
    drawPoly(bTop, '#5c3b24', '#1c1518');
    const bCore = mapDisk(ringAng, 0.13, 36.5);
    drawPoly(bCore, '#ff9d3b');
    const bHot = mapDisk(ringAng, 0.08, 37.0);
    drawPoly(bHot, '#ffe89e');

    // Pulsing warm firelight wash across the star bronze
    const pulse = 0.18 + 0.08 * Math.sin((timeSec || 0) * 14);
    const glow = mapDisk(octAng, 0.72, 24);
    drawPoly(glow, `rgba(255, 138, 38, ${pulse.toFixed(3)})`);

    // 4. Pixel-locked animated Eternal Flame anchored dead-center on the burner nozzle!
    if (this.atlas) {
      const flameKey = `eternal_flame_fire_${Math.floor((timeSec || 0) * 10) % 4}`;
      const flameObj = this.atlas[flameKey] || this.atlas.eternal_flame_fire_0;
      if (flameObj && flameObj.canvas) {
        const denomMid = 0.5 * sFar + 0.5 * sNear;
        const tMid = denomMid > 1e-6 ? (0.5 * sNear) / denomMid : 0.5;
        const wMid = lerp(nearSeg.p1.screen.w, farSeg.p2.screen.w, tMid);
        const centerPt = pt(uC, 0.5, 34);
        const scaleFactor = (wMid / HALF_W) * RES_SCALE;
        const destW = flameObj.w * scaleFactor * 1.45 * 0.88;
        const destH = flameObj.h * scaleFactor * 1.45 * 0.88;
        if (destW >= 2 && destH >= 2) {
          ctx.drawImage(
            flameObj.canvas,
            Math.round(centerPt[0] - destW * 0.5),
            Math.round(centerPt[1] - destH),
            Math.round(destW),
            Math.round(destH)
          );
        }
      }
    }

    if (needClip) ctx.restore();
  }

  _drawSprite(ctx, seg, sprite, clipY, timeSec = 0, fogAmount = 0, fogColor = '#4a3560') {
    if (!this.atlas) return;
    let key = sprite.key;
    if (key === 'eternal_flame_fire') {
      key = `eternal_flame_fire_${Math.floor((timeSec || 0) * 10) % 4}`;
    } else if (key === 'eternal_flame') {
      key = `eternal_flame_${Math.floor((timeSec || 0) * 10) % 4}`;
    } else if (key && key.startsWith('house_wood_')) {
      const sideKey = (sprite.offset || 0) < 0 ? `${key}_L` : `${key}_R`;
      if (this.atlas[sideKey]) {
        key = sideKey;
      }
    }

    const spriteObj = this.atlas[key] || this.atlas[sprite.key];
    if (!spriteObj || !spriteObj.canvas) return;
    if (seg.p1.screen.w <= 1 || seg.p1.camera.z <= CAMERA_DEPTH) return;

    const scaleFactor = (seg.p1.screen.w / HALF_W) * RES_SCALE;
    const mult = sprite.scale || 1;
    const isGesCraneArch = sprite.key === 'ges_crane' && Math.abs(sprite.offset || 0) < 0.05;
    const isArch = sprite.key === 'start_arch' || sprite.key === 'neon_arch';
    const isForestWall = sprite.key && sprite.key.startsWith('forest_wall_');

    let destW, destH;
    if (isGesCraneArch) {
      // Widened gantry crane (284x169): inner bogies sit at ±1.11*w (strictly OFF asphalt!), outer at ±1.80*w
      destW = seg.p1.screen.w * 3.68 * mult;
      destH = destW * (spriteObj.h / Math.max(1, spriteObj.w)) * 1.15;
    } else {
      const baseGain = isArch ? 2.5 : 1.45;
      destW = spriteObj.w * scaleFactor * mult * baseGain;
      destH = spriteObj.h * scaleFactor * mult * baseGain;
    }
    if (destW < 2 || destH < 2) return;

    const spriteX = seg.p1.screen.x + (sprite.offset || 0) * seg.p1.screen.w;
    const spriteY = seg.p1.screen.y;

    const destX = spriteX - destW * 0.5;
    // Plant crane bogie trucks solidly into the concrete rail bed!
    const destY = isGesCraneArch
      ? (spriteY - destH + Math.max(1, Math.round(destH * 0.015)))
      : (spriteY - destH);

    const clipH = clipY ? Math.max(0, destY + destH - clipY) : 0;
    if (clipH >= destH) return;

    const srcH = spriteObj.h - (spriteObj.h * clipH) / destH;
    // Cached quantized fog-tinted forest walls eliminate ~100 offscreen compositing passes/frame!
    if (isForestWall && fogAmount > 0.14) {
      const fogTier = Math.max(1, Math.min(4, Math.round(fogAmount * 4)));
      if (!this._forestFogCache) this._forestFogCache = new Map();
      const cacheKey = `${key}|${fogColor}|${fogTier}`;
      let tinted = this._forestFogCache.get(cacheKey);
      if (!tinted) {
        if (this._forestFogCache.size >= 64) this._forestFogCache.clear();
        tinted = document.createElement('canvas');
        tinted.width = spriteObj.w;
        tinted.height = spriteObj.h;
        const fc = tinted.getContext('2d');
        fc.imageSmoothingEnabled = false;
        fc.drawImage(spriteObj.canvas, 0, 0);
        fc.globalCompositeOperation = 'source-atop';
        fc.globalAlpha = clamp((fogTier / 4) * 0.62, 0, 0.62);
        fc.fillStyle = fogColor;
        fc.fillRect(0, 0, spriteObj.w, spriteObj.h);
        fc.globalAlpha = 1;
        fc.globalCompositeOperation = 'source-over';
        this._forestFogCache.set(cacheKey, tinted);
      }
      ctx.drawImage(
        tinted,
        0, 0, spriteObj.w, Math.max(1, srcH),
        Math.round(destX), Math.round(destY),
        Math.round(destW), Math.round(destH - clipH)
      );
      return;
    }

    ctx.drawImage(
      spriteObj.canvas,
      0, 0, spriteObj.w, Math.max(1, srcH),
      Math.round(destX), Math.round(destY),
      Math.round(destW), Math.round(destH - clipH)
    );

    // Live animated incense smoke wisps & flickering butter lamps on outdoor Buddhist altars!
    if (sprite.key === 'datsan_altar' && destW >= 18 && destY + destH * 0.42 < (clipY || INTERNAL_HEIGHT)) {
      const cxA = destX + destW * 0.50;
      const burnerY = destY + destH * 0.56;
      const sz = Math.max(2, Math.round(destW * 0.042));
      ctx.save();
      for (let w = 0; w < 3; w++) {
        const ph = (timeSec * 0.85 + w * 0.33 + seg.index * 0.17) % 1;
        const sx = cxA + Math.sin(ph * 5.2 + w * 1.9 + timeSec * 1.4) * (destW * 0.065 * ph + 1);
        const sy = burnerY - ph * destH * 0.36;
        ctx.globalAlpha = (1 - ph) * 0.52;
        ctx.fillStyle = '#efe9dc';
        ctx.fillRect(Math.round(sx - sz * 0.5), Math.round(sy - sz * 0.5), sz, sz);
      }
      // Gentle golden butter-lamp flickers on altar table
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 11 + seg.index);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffe56e';
      const lSz = Math.max(2, Math.round(destW * 0.032));
      ctx.fillRect(Math.round(destX + destW * 0.33), Math.round(destY + destH * 0.58), lSz, lSz);
      ctx.fillRect(Math.round(destX + destW * 0.66), Math.round(destY + destH * 0.58), lSz, lSz);
      ctx.restore();
    }
  }

  _drawVillageFence3D(ctx, segments, seg, side, clipY, fogAmount, fogColor) {
    // Continuous longitudinal 3D Siberian wooden fence with carved Buryat diamond post caps!
    const hasOn = (s) => Boolean(s && !s.tunnel && (side < 0 ? s.villageFenceLeft : s.villageFenceRight));
    const isEven = ((seg.index % 2) + 2) % 2 === 0;
    const prevSeg = segments[seg.index - 1] || null;
    const nextSeg = segments[seg.index + 1] || null;

    let nearSeg = seg;
    let farSeg = seg;
    if (isEven) {
      const nextValid = hasOn(nextSeg) && nextSeg.p2.camera.z > CAMERA_DEPTH && nextSeg.p2.screen.y <= seg.p1.screen.y + 4;
      farSeg = nextValid ? nextSeg : seg;
    } else {
      const prevDrewPair =
        hasOn(prevSeg) &&
        prevSeg.p1.camera.z > CAMERA_DEPTH &&
        prevSeg.p2.camera.z > CAMERA_DEPTH &&
        Math.min(prevSeg.p1.screen.y, seg.p2.screen.y) < prevSeg.clip &&
        seg.p2.screen.y <= prevSeg.p1.screen.y + 4;
      if (prevDrewPair) return;
    }

    if (
      nearSeg.p1.camera.z <= CAMERA_DEPTH ||
      farSeg.p2.camera.z <= CAMERA_DEPTH ||
      farSeg.p2.screen.y > nearSeg.p1.screen.y + 4 ||
      Math.min(nearSeg.p1.screen.y, farSeg.p2.screen.y) >= clipY
    ) return;

    const x1 = nearSeg.p1.screen.x;
    const y1 = nearSeg.p1.screen.yf !== undefined ? nearSeg.p1.screen.yf : nearSeg.p1.screen.y;
    const w1 = nearSeg.p1.screen.w;
    const x2 = farSeg.p2.screen.x;
    const y2 = farSeg.p2.screen.yf !== undefined ? farSeg.p2.screen.yf : farSeg.p2.screen.y;
    const w2 = farSeg.p2.screen.w;
    if (w1 < 4 * RES_SCALE || w2 < 0.8 || Math.abs(x2 - x1) > INTERNAL_WIDTH * 4) return;

    const gx1 = x1 + side * w1 * 1.38;
    const gx2 = x2 + side * w2 * 1.38;
    const h1 = w1 * 0.165;
    const h2 = w2 * 0.165;
    const s1 = nearSeg.p1.screen.scale || 1;
    const s2 = farSeg.p2.screen.scale || 1;
    const f = clamp(fogAmount * 0.82, 0, 0.82);

    const woodCol = lerpColorFast('#96683e', fogColor, f);
    const railCol = lerpColorFast('#6e4624', fogColor, f);
    const trimBlue = lerpColorFast('#2459a8', fogColor, f);
    const trimGold = lerpColorFast('#e8bd46', fogColor, f);
    const inkCol = lerpColorFast('#2b1c12', fogColor, f * 0.7);

    const fp = (u, v) => {
      const denom = (1 - u) * s2 + u * s1;
      const t = denom > 1e-6 ? (u * s1) / denom : u;
      return { x: lerp(gx1, gx2, t), y: lerp(y1, y2, t) - lerp(h1, h2, t) * v, h: lerp(h1, h2, t) };
    };

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // Main timber board body + dark horizontal rails
    const p00 = fp(0, 0.08), p10 = fp(1, 0.08), p11 = fp(1, 0.88), p01 = fp(0, 0.88);
    this._drawQuad(ctx, p00.x, p00.y, p10.x, p10.y, p11.x, p11.y, p01.x, p01.y, woodCol);

    // Top & bottom trim rails
    for (const [rv0, rv1, col] of [[0.04, 0.14, railCol], [0.82, 0.92, railCol], [0.68, 0.75, trimBlue]]) {
      const r0 = fp(0, rv0), r1 = fp(1, rv0), r2 = fp(1, rv1), r3 = fp(0, rv1);
      this._drawQuad(ctx, r0.x, r0.y, r1.x, r1.y, r2.x, r2.y, r3.x, r3.y, col);
    }

    // Crisp vertical plank seams (LOD-gated)
    if (w1 > 14 * RES_SCALE) {
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 1;
      const planks = w1 > 48 * RES_SCALE ? 6 : 4;
      for (let p = 1; p < planks; p++) {
        const u = p / planks;
        const b = fp(u, 0.08), t = fp(u, 0.88);
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      }
    }

    // Taller carved corner post with Buryat blue-white-gold diamond cap
    const pb = fp(0, 0), pt = fp(0, 1.12);
    const pw = Math.max(2, Math.round(w1 * 0.055));
    ctx.fillStyle = inkCol;
    ctx.fillRect(Math.round(pb.x - pw * 0.5 - 1), Math.round(pt.y - 1), pw + 2, Math.ceil(pb.y - pt.y + 2));
    ctx.fillStyle = railCol;
    ctx.fillRect(Math.round(pb.x - pw * 0.5), Math.round(pt.y), pw, Math.ceil(pb.y - pt.y));
    if (pw >= 3) {
      ctx.fillStyle = trimGold;
      ctx.fillRect(Math.round(pb.x - pw * 0.65), Math.round(pt.y - Math.max(2, pw * 0.45)), Math.round(pw * 1.3), Math.max(2, Math.round(pw * 0.55)));
    }

    ctx.restore();
  }

  _drawKhurdeGallery3D(ctx, segments, seg, side, clipY, timeSec, fogAmount, fogColor) {
    // Real-time animated 3D Khurde prayer wheel pavilion (4-segment bay, 3 spinning golden drums!)
    const hasOn = (s) => Boolean(s && !s.tunnel && (side < 0 ? s.khurdeLeft : s.khurdeRight));
    const idxInBay = ((seg.index % 4) + 4) % 4;
    if (idxInBay !== 0) {
      const head = segments[seg.index - idxInBay];
      if (hasOn(head) && head.p1.camera.z > CAMERA_DEPTH && head.p2.camera.z > CAMERA_DEPTH) {
        return; // already drawn by bay start segment
      }
    }

    let farSeg = seg;
    for (let step = 1; step <= 3; step++) {
      const cand = segments[seg.index + step];
      if (hasOn(cand) && cand.p2.camera.z > CAMERA_DEPTH && cand.p2.screen.y <= seg.p1.screen.y + 10) {
        farSeg = cand;
      } else {
        break;
      }
    }

    if (seg.p1.camera.z <= CAMERA_DEPTH || farSeg.p2.camera.z <= CAMERA_DEPTH) return;
    const x1 = seg.p1.screen.x;
    const y1 = seg.p1.screen.yf !== undefined ? seg.p1.screen.yf : seg.p1.screen.y;
    const w1 = seg.p1.screen.w;
    const x2 = farSeg.p2.screen.x;
    const y2 = farSeg.p2.screen.yf !== undefined ? farSeg.p2.screen.yf : farSeg.p2.screen.y;
    const w2 = farSeg.p2.screen.w;
    if (w1 < 6 * RES_SCALE || w2 < 1 || Math.min(y1, y2) >= clipY) return;

    const gx1 = x1 + side * w1 * 1.48;
    const gx2 = x2 + side * w2 * 1.48;
    const h1 = w1 * 0.42;
    const h2 = w2 * 0.42;
    const s1 = seg.p1.screen.scale || 1;
    const s2 = farSeg.p2.screen.scale || 1;
    const f = clamp(fogAmount * 0.72, 0, 0.72);

    const stoneCol = lerpColorFast('#7d766d', fogColor, f);
    const pillarCol = lerpColorFast('#a82622', fogColor, f);
    const roofGreen = lerpColorFast('#1d7a61', fogColor, f);
    const roofGold = lerpColorFast('#f0c243', fogColor, f);
    const inkCol = lerpColorFast('#261714', fogColor, f * 0.7);
    const bronzeDark = lerpColorFast('#734712', fogColor, f * 0.65);
    const copperMid = lerpColorFast('#c98628', fogColor, f * 0.65);
    const goldBright = lerpColorFast('#ffe375', fogColor, f * 0.55);
    const mantraCol = lerpColorFast('#7a1c18', fogColor, f * 0.65);

    const fp = (u, v) => {
      const denom = (1 - u) * s2 + u * s1;
      const t = denom > 1e-6 ? (u * s1) / denom : u;
      return { x: lerp(gx1, gx2, t), y: lerp(y1, y2, t) - lerp(h1, h2, t) * v, h: lerp(h1, h2, t), w: lerp(w1, w2, t) };
    };

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // 1. Stone plinth base running along the bay
    const b0 = fp(0, 0), b1 = fp(1, 0), b2 = fp(1, 0.16), b3 = fp(0, 0.16);
    this._drawQuad(ctx, b0.x, b0.y, b1.x, b1.y, b2.x, b2.y, b3.x, b3.y, stoneCol);
    // Horizontal lower/upper drum rail bars
    for (const [rv0, rv1] of [[0.16, 0.21], [0.76, 0.81]]) {
      const r0 = fp(0, rv0), r1 = fp(1, rv0), r2 = fp(1, rv1), r3 = fp(0, rv1);
      this._drawQuad(ctx, r0.x, r0.y, r1.x, r1.y, r2.x, r2.y, r3.x, r3.y, pillarCol);
    }

    // 2. Three real-time SPINNING 3D golden-copper Khurde prayer drums!
    for (let d = 0; d < 3; d++) {
      const u = (d + 0.5) / 3;
      const bot = fp(u, 0.22);
      const top = fp(u, 0.74);
      const dH = Math.max(2, bot.y - top.y);
      const dW = Math.max(2, dH * 0.62);
      const dL = bot.x - dW * 0.5;

      // Vertical spindle rod peeking out top/bottom
      ctx.fillStyle = inkCol;
      ctx.fillRect(Math.round(bot.x - 1), Math.round(top.y - dH * 0.10), 2, Math.ceil(dH * 1.18));

      // Shaded 3D cylindrical body (bronze edges -> copper body -> warm bright gold specular band)
      ctx.fillStyle = bronzeDark;
      ctx.fillRect(Math.round(dL), Math.round(top.y), Math.ceil(dW), Math.ceil(dH));
      ctx.fillStyle = copperMid;
      ctx.fillRect(Math.round(dL + dW * 0.14), Math.round(top.y), Math.max(1, Math.round(dW * 0.72)), Math.ceil(dH));
      ctx.fillStyle = goldBright;
      ctx.fillRect(Math.round(dL + dW * 0.42), Math.round(top.y), Math.max(1, Math.round(dW * 0.24)), Math.ceil(dH));

      // Ornamental gold end caps/rims
      ctx.fillStyle = roofGold;
      ctx.fillRect(Math.round(dL - 1), Math.round(top.y), Math.ceil(dW + 2), Math.max(1, Math.round(dH * 0.12)));
      ctx.fillRect(Math.round(dL - 1), Math.round(bot.y - Math.max(1, dH * 0.12)), Math.ceil(dW + 2), Math.max(1, Math.round(dH * 0.12)));

      // Rotating Tibetan mantra glyphs (cos-projected around the spinning cylinder!)
      if (dW >= 6) {
        const spinAngle = timeSec * 2.8 + seg.index * 0.28 + d * 1.05;
        const r = dW * 0.46;
        const strips = 6;
        ctx.fillStyle = mantraCol;
        for (let m = 0; m < strips; m++) {
          const a = spinAngle + (m / strips) * Math.PI * 2;
          const depth = Math.cos(a);
          if (depth <= 0.08) continue;
          const mx = bot.x + Math.sin(a) * r;
          const mw = Math.max(1, Math.round(depth * dW * 0.11));
          // Vertical dashed Tibetan mantra script band scrolling smoothly across the spinning drum!
          const mTop = top.y + dH * 0.20;
          const mBot = bot.y - dH * 0.20;
          const mStep = Math.max(3, (mBot - mTop) / 4);
          for (let g = 0; g < 3; g++) {
            const gy = mTop + g * mStep + ((m + d) % 2);
            ctx.fillRect(Math.round(mx - mw * 0.5), Math.round(gy), mw, Math.max(1, Math.round(mStep * 0.55)));
          }
        }
      }

      // Top conical gold cap finial
      ctx.fillStyle = roofGold;
      ctx.beginPath();
      ctx.moveTo(bot.x - dW * 0.36, top.y);
      ctx.lineTo(bot.x + dW * 0.36, top.y);
      ctx.lineTo(bot.x, top.y - dH * 0.10);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Crimson supporting timber columns at near & far ends
    for (const u of [0.02, 0.98]) {
      const pb = fp(u, 0.14), pt = fp(u, 0.86);
      const pw = Math.max(2, Math.round(pb.w * 0.055));
      ctx.fillStyle = pillarCol;
      ctx.fillRect(Math.round(pb.x - pw * 0.5), Math.round(pt.y), pw, Math.ceil(pb.y - pt.y));
    }

    // 4. Sweeping emerald-green & gold upturned pagoda canopy roof!
    const e0 = fp(0, 0.84), e1 = fp(1, 0.84), r1p = fp(1, 1.02), r0p = fp(0, 1.02);
    this._drawQuad(ctx, e0.x, e0.y, e1.x, e1.y, r1p.x, r1p.y, r0p.x, r0p.y, roofGreen);
    // Golden ridge crest along roof peak
    ctx.strokeStyle = roofGold;
    ctx.lineWidth = Math.max(1.5, Math.min(4, w1 * 0.024));
    ctx.beginPath(); ctx.moveTo(r0p.x, r0p.y); ctx.lineTo(r1p.x, r1p.y); ctx.stroke();
    // Eaves gold underside trim
    ctx.strokeStyle = roofGold;
    ctx.lineWidth = Math.max(1, Math.min(3, w1 * 0.016));
    ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.lineTo(e1.x, e1.y); ctx.stroke();

    ctx.restore();
  }

  _drawDatsanGate3D(ctx, seg, clipY, timeSec, fogAmount, fogColor) {
    // Grand Buryat-Tibetan "Chinatown" double-tier pagoda gateway spanning across the road!
    const w = seg.p1.screen.w;
    if (w < 10) return;
    const cx = seg.p1.screen.x;
    const groundY = seg.p1.screen.y;
    const f = clamp(fogAmount * 0.60, 0, 0.60);

    // Prefer the gorgeous Nano Banana cutout arch PNG when loaded!
    const gateSpr = this.atlas && this.atlas.datsanGate && this.atlas.datsanGate.loaded && this.atlas.datsanGate.canvas
      ? this.atlas.datsanGate
      : null;
    if (gateSpr) {
      ctx.save();
      if (clipY < INTERNAL_HEIGHT) {
        ctx.beginPath();
        ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
        ctx.clip();
      }
      const drawW = w * 5.45;
      const drawH = drawW * (gateSpr.h / Math.max(1, gateSpr.w));
      const gx = Math.round(cx - drawW * 0.5);
      const gy = Math.round(groundY - drawH + Math.max(2, drawH * 0.01));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(gateSpr.canvas, gx, gy, Math.round(drawW), Math.round(drawH));
      ctx.restore();
      return;
    }

    const colL = cx - w * 1.32;
    const colR = cx + w * 1.32;
    const colW = Math.max(4, Math.round(w * 0.16));
    const beamY = groundY - w * 1.28;
    const beamH = Math.max(6, Math.round(w * 0.24));
    if (beamY + beamH > (clipY || INTERNAL_HEIGHT)) return;

    const stoneCol = lerpColorFast('#dfd8ca', fogColor, f);
    const redCol = lerpColorFast('#b5231e', fogColor, f);
    const redDark = lerpColorFast('#7d1612', fogColor, f);
    const blueCol = lerpColorFast('#1d4f9c', fogColor, f);
    const greenCol = lerpColorFast('#18785e', fogColor, f);
    const goldCol = lerpColorFast('#f2c33d', fogColor, f);
    const inkCol = lerpColorFast('#241310', fogColor, f * 0.7);

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    // 1. Stone pedestals + lacquered crimson timber pillars
    for (const px of [colL, colR]) {
      // Side buttress strut
      const bOut = px < cx ? px - colW * 1.2 : px + colW * 1.2;
      ctx.fillStyle = stoneCol;
      ctx.fillRect(Math.round(px - colW * 0.72), Math.round(groundY - w * 0.18), Math.round(colW * 1.44), Math.round(w * 0.18));
      ctx.fillStyle = redCol;
      ctx.fillRect(Math.round(px - colW * 0.5), Math.round(beamY), colW, Math.ceil(groundY - beamY - w * 0.16));
      ctx.fillStyle = redDark;
      ctx.fillRect(Math.round(bOut - colW * 0.25), Math.round(beamY + w * 0.28), Math.max(2, Math.round(colW * 0.5)), Math.ceil(groundY - beamY - w * 0.28));
      // Gold pillar rings
      ctx.fillStyle = goldCol;
      ctx.fillRect(Math.round(px - colW * 0.58), Math.round(beamY + w * 0.14), Math.round(colW * 1.16), Math.max(2, Math.round(w * 0.045)));
      ctx.fillRect(Math.round(px - colW * 0.58), Math.round(groundY - w * 0.22), Math.round(colW * 1.16), Math.max(2, Math.round(w * 0.045)));
    }

    // 2. Main ornate crossbeam architrave (crimson + Buryat blue frieze + gold borders)
    const bxL = colL - w * 0.28;
    const bxW = (colR + w * 0.28) - bxL;
    ctx.fillStyle = inkCol;
    ctx.fillRect(Math.round(bxL - 1), Math.round(beamY - 1), Math.round(bxW + 2), beamH + 2);
    ctx.fillStyle = redCol;
    ctx.fillRect(Math.round(bxL), Math.round(beamY), Math.round(bxW), beamH);
    ctx.fillStyle = blueCol;
    ctx.fillRect(Math.round(bxL + w * 0.04), Math.round(beamY + beamH * 0.22), Math.round(bxW - w * 0.08), Math.max(2, Math.round(beamH * 0.56)));
    ctx.fillStyle = goldCol;
    ctx.fillRect(Math.round(bxL), Math.round(beamY), Math.round(bxW), Math.max(1, Math.round(beamH * 0.12)));
    ctx.fillRect(Math.round(bxL), Math.round(beamY + beamH - Math.max(1, Math.round(beamH * 0.12))), Math.round(bxW), Math.max(1, Math.round(beamH * 0.12)));

    // Center golden-framed plaque: "ДАЦАН • БОХАН"
    const plW = w * 1.38;
    const plH = beamH * 0.96;
    const plX = cx - plW * 0.5;
    const plY = beamY + (beamH - plH) * 0.5;
    ctx.fillStyle = goldCol;
    ctx.fillRect(Math.round(plX - 2), Math.round(plY - 2), Math.round(plW + 4), Math.round(plH + 4));
    ctx.fillStyle = redDark;
    ctx.fillRect(Math.round(plX), Math.round(plY), Math.round(plW), Math.round(plH));
    if (plH >= 9) {
      const label = 'ДАЦАН • БОХАН';
      let fs = Math.max(6, Math.round(plH * 0.52));
      ctx.font = `bold ${fs}px Georgia, "Times New Roman", serif`;
      const tw = ctx.measureText(label).width;
      if (tw > plW * 0.88 && tw > 0) {
        fs = Math.max(5, Math.floor(fs * (plW * 0.88 / tw)));
        ctx.font = `bold ${fs}px Georgia, "Times New Roman", serif`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = lerpColorFast('#ffe375', fogColor, f * 0.5);
      ctx.fillText(label, Math.round(cx), Math.round(plY + plH * 0.52));
    }

    // 3. Double-tiered sweeping upturned emerald-green & gold Tibetan pagoda roofs!
    const drawTierRoof = (rW, baseY, rH) => {
      const hHalf = rW * 0.5;
      const tipLift = rH * 0.58;
      ctx.fillStyle = greenCol;
      ctx.beginPath();
      ctx.moveTo(cx - hHalf * 1.12, baseY - tipLift);
      ctx.quadraticCurveTo(cx - hHalf * 0.72, baseY + rH * 0.10, cx, baseY - rH);
      ctx.quadraticCurveTo(cx + hHalf * 0.72, baseY + rH * 0.10, cx + hHalf * 1.12, baseY - tipLift);
      ctx.lineTo(cx + hHalf, baseY + rH * 0.12);
      ctx.lineTo(cx - hHalf, baseY + rH * 0.12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = goldCol;
      ctx.lineWidth = Math.max(1.5, Math.round(w * 0.03));
      ctx.beginPath();
      ctx.moveTo(cx - hHalf * 1.12, baseY - tipLift);
      ctx.quadraticCurveTo(cx - hHalf * 0.65, baseY + rH * 0.12, cx + hHalf * 0.65, baseY + rH * 0.12);
      ctx.quadraticCurveTo(cx + hHalf * 0.96, baseY, cx + hHalf * 1.12, baseY - tipLift);
      ctx.stroke();

      // Central golden ridge bar
      ctx.fillStyle = goldCol;
      ctx.fillRect(Math.round(cx - hHalf * 0.42), Math.round(baseY - rH - Math.max(2, rH * 0.14)), Math.round(hHalf * 0.84), Math.max(2, Math.round(rH * 0.18)));
    };
    drawTierRoof(bxW * 1.06, beamY, w * 0.28);
    // Upper tier attic box + crown pagoda roof
    const upW = w * 1.24;
    const upH = w * 0.20;
    const upY = beamY - w * 0.28 - upH;
    ctx.fillStyle = redCol;
    ctx.fillRect(Math.round(cx - upW * 0.5), Math.round(upY), Math.round(upW), Math.round(upH + w * 0.08));
    drawTierRoof(upW * 1.38, upY, w * 0.26);

    // Glowing golden Soyombo spire crowning the gateway peak!
    const spY = upY - w * 0.28;
    ctx.fillStyle = goldCol;
    ctx.beginPath();
    ctx.arc(cx, spY - w * 0.10, Math.max(3, w * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = redDark;
    ctx.beginPath();
    ctx.arc(cx, spY - w * 0.10, Math.max(1.5, w * 0.04), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = goldCol;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.045, spY - w * 0.18);
    ctx.lineTo(cx + w * 0.045, spY - w * 0.18);
    ctx.lineTo(cx, spY - w * 0.30);
    ctx.closePath();
    ctx.fill();

    // 4. Four gently swaying red-and-gold Chinatown silk lanterns under the crossbeam!
    if (w >= 20) {
      for (const frac of [-0.88, -0.52, 0.52, 0.88]) {
        const lxBase = cx + w * frac;
        const sway = Math.sin(timeSec * 3.0 + frac * 4 + seg.index * 0.1) * Math.max(1, w * 0.024);
        const lx = lxBase + sway;
        const ly = beamY + beamH + w * 0.16;
        const lr = Math.max(3, w * 0.082);
        ctx.strokeStyle = goldCol;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(lxBase, beamY + beamH); ctx.lineTo(lx, ly - lr); ctx.stroke();
        ctx.fillStyle = lerpColorFast('#e02822', fogColor, f * 0.55);
        ctx.beginPath();
        ctx.ellipse(lx, ly, lr * 0.92, lr * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = goldCol;
        ctx.fillRect(Math.round(lx - lr * 0.42), Math.round(ly - lr * 1.14), Math.max(2, Math.round(lr * 0.84)), Math.max(1, Math.round(lr * 0.28)));
        ctx.fillRect(Math.round(lx - lr * 0.38), Math.round(ly + lr * 0.92), Math.max(2, Math.round(lr * 0.76)), Math.max(1, Math.round(lr * 0.26)));
        // Tassel
        ctx.fillRect(Math.round(lx - 1 + sway * 0.3), Math.round(ly + lr * 1.18), 2, Math.max(2, Math.round(lr * 0.62)));
      }
    }

    ctx.restore();
  }

  _drawTrafficCar(ctx, seg, car, player, clipY, timeSec = 0) {
    if (!this.atlas) return;
    const key = car.sprite || car.key;
    const isOncoming = Boolean(car.oncoming);
    const viewAngle = clamp(Math.round(((car.offset || 0) - (player.x || 0)) * 1.4), -1, 1);
    const spriteObj = (typeof this.atlas.getTrafficSprite === 'function'
      ? this.atlas.getTrafficSprite(key, viewAngle, isOncoming)
      : null) || this.atlas[key];
    if (!spriteObj || !spriteObj.canvas) return;
    if (seg.p1.camera.z <= CAMERA_DEPTH) return;

    const pct = clamp(car.percent !== undefined ? car.percent : 0, 0, 1);
    const screenX = lerp(seg.p1.screen.x, seg.p2.screen.x, pct);
    const screenY = lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
    const screenW = lerp(seg.p1.screen.w, seg.p2.screen.w, pct);
    if (screenW <= 1) return;

    const scaleFactor = (screenW / HALF_W) * RES_SCALE;
    const destW = spriteObj.w * scaleFactor * (car.scale || 1.42);
    const destH = spriteObj.h * scaleFactor * (car.scale || 1.42);
    if (destW < 2 || destH < 2) return;

    const destX = screenX + (car.offset || 0) * screenW - destW * 0.5;
    const destY = screenY - destH;

    const clipH = clipY ? Math.max(0, destY + destH - clipY) : 0;
    if (clipH >= destH) return;

    if (destY + destH <= (clipY || INTERNAL_HEIGHT)) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(
        Math.round(destX + destW * 0.08),
        Math.round(destY + destH - Math.max(2, destH * 0.09)),
        Math.round(destW * 0.84),
        Math.max(2, Math.round(destH * 0.1))
      );
    }

    const srcH = spriteObj.h - (spriteObj.h * clipH) / destH;
    ctx.drawImage(
      spriteObj.canvas,
      0, 0, spriteObj.w, Math.max(1, srcH),
      Math.round(destX), Math.round(destY),
      Math.round(destW), Math.round(destH - clipH)
    );

    // Bright glowing headlights on oncoming traffic positioned accurately per vehicle class!
    if (isOncoming && destW >= 7 && clipH < destH * 0.45) {
      const hlY = Math.round(destY + destH * (car.headlightY || 0.62));
      const hlR = Math.max(2.5, Math.min(18, destW * 0.13));
      for (const frac of [0.20, 0.80]) {
        const hlX = Math.round(destX + destW * frac);
        ctx.fillStyle = 'rgba(255, 240, 175, 0.40)';
        ctx.beginPath();
        ctx.arc(hlX, hlY, hlR * 1.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fffbe0';
        ctx.beginPath();
        ctx.arc(hlX, hlY, Math.max(1.5, hlR * 0.54), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Animated KITT red scanner bar sweeping across the front nose!
    if ((car.kittScanner || key === 'car_kitt') && isOncoming && destW >= 14 && clipH < destH * 0.45) {
      const scanT = 0.5 + 0.5 * Math.sin(timeSec * 8.5 + (car.id || 0));
      const barX = destX + destW * 0.24;
      const barW = destW * 0.52;
      const barY = destY + destH * 0.56;
      const dotX = barX + scanT * barW;
      ctx.fillStyle = 'rgba(255, 24, 48, 0.42)';
      ctx.fillRect(Math.round(barX), Math.round(barY - 1), Math.round(barW), Math.max(2, Math.round(destH * 0.05)));
      ctx.fillStyle = '#ff2442';
      ctx.fillRect(Math.round(dotX - destW * 0.08), Math.round(barY - 2), Math.max(3, Math.round(destW * 0.16)), Math.max(3, Math.round(destH * 0.07)));
      ctx.fillStyle = '#ffd4db';
      ctx.fillRect(Math.round(dotX - destW * 0.03), Math.round(barY - 1), Math.max(2, Math.round(destW * 0.06)), Math.max(2, Math.round(destH * 0.04)));
    }

    // Subtle icy cushion spray beneath Khivus hovercraft on Lake Baikal!
    if ((car.hoverSkirt || key === 'car_khivus') && destW >= 14 && clipH < destH * 0.25) {
      const shimmer = 0.22 + 0.12 * Math.sin(timeSec * 14 + (car.id || 0));
      ctx.fillStyle = `rgba(220, 246, 255, ${shimmer.toFixed(3)})`;
      ctx.fillRect(
        Math.round(destX - destW * 0.08),
        Math.round(destY + destH - Math.max(2, destH * 0.11)),
        Math.round(destW * 1.16),
        Math.max(2, Math.round(destH * 0.10))
      );
    }
  }

  _drawForkGantry(ctx, seg, clipY, timeSec) {
    if (seg.p1.screen.w < 14 || seg.p1.camera.z <= CAMERA_DEPTH) return;
    const w = seg.p1.screen.w;
    const cx = seg.p1.screen.x;
    const groundY = seg.p1.screen.y;
    const scale = w / HALF_W;
    const pxScale = scale * RES_SCALE;

    const gantryW = Math.round(w * 2.15);
    const pillarH = Math.round(Math.max(12, INTERNAL_HEIGHT * 0.51 * scale));
    const pillarW = Math.max(2, Math.round(12 * pxScale));
    const boardH = Math.round(Math.max(6, INTERNAL_HEIGHT * 0.125 * scale));
    const boardY = groundY - pillarH - boardH;

    if (boardY + boardH >= clipY) return;

    const leftBiome = getBiome(seg.fork.leftBiome);
    const rightBiome = getBiome(seg.fork.rightBiome);
    const leftName = (leftBiome.shortName || leftBiome.name || 'LEFT').toUpperCase();
    const rightName = (rightBiome.shortName || rightBiome.name || 'RIGHT').toUpperCase();

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }

    ctx.fillStyle = '#39434f';
    ctx.fillRect(Math.round(cx - gantryW / 2), Math.round(boardY + boardH * 0.4), pillarW, pillarH + boardH);
    ctx.fillRect(Math.round(cx + gantryW / 2 - pillarW), Math.round(boardY + boardH * 0.4), pillarW, pillarH + boardH);

    const signX = Math.round(cx - gantryW / 2 - 2);
    const signW = gantryW + 4;
    ctx.fillStyle = '#0e4a3d';
    ctx.fillRect(signX, Math.round(boardY), signW, boardH);
    ctx.strokeStyle = '#e8f7f2';
    ctx.lineWidth = Math.max(1, Math.round(1.5 * pxScale));
    ctx.strokeRect(signX + 1, Math.round(boardY + 1), signW - 2, boardH - 2);

    if (Math.sin(timeSec * 8) > 0) {
      const br = Math.max(1, Math.round(3.5 * pxScale));
      ctx.fillStyle = '#ffdf4d';
      ctx.fillRect(signX + 2, Math.round(boardY - br - 1), br * 2, br);
      ctx.fillRect(signX + signW - br * 2 - 2, Math.round(boardY - br - 1), br * 2, br);
    }

    if (boardH >= 8) {
      const label = `← ${leftName} | ${rightName} →`;
      const maxByWidth = Math.floor((signW * 0.88) / Math.max(1, label.length * 0.62));
      const fontSize = Math.max(5, Math.min(Math.round(boardH * 0.48), maxByWidth));
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, Math.round(cx), Math.round(boardY + boardH / 2 + 0.5));
    }
    ctx.restore();
  }

  _drawFinishArch(ctx, seg, clipY, timeSec) {
    if (seg.p1.screen.w < 14 || seg.p1.camera.z <= CAMERA_DEPTH) return;
    const w = seg.p1.screen.w;
    const cx = seg.p1.screen.x;
    const groundY = seg.p1.screen.y;
    const scale = w / HALF_W;
    const pxScale = scale * RES_SCALE;
    const archW = Math.round(w * 2.2);
    const pillarH = Math.round(Math.max(12, INTERNAL_HEIGHT * 0.48 * scale));
    const pillarW = Math.max(2, Math.round(12 * pxScale));
    const bannerH = Math.round(Math.max(6, INTERNAL_HEIGHT * 0.11 * scale));
    const bannerY = groundY - pillarH - bannerH;

    ctx.save();
    if (clipY < INTERNAL_HEIGHT) {
      ctx.beginPath();
      ctx.rect(0, 0, INTERNAL_WIDTH, clipY);
      ctx.clip();
    }
    ctx.fillStyle = '#251a38';
    ctx.fillRect(Math.round(cx - archW / 2), Math.round(bannerY + bannerH * 0.4), pillarW, pillarH + bannerH);
    ctx.fillRect(Math.round(cx + archW / 2 - pillarW), Math.round(bannerY + bannerH * 0.4), pillarW, pillarH + bannerH);

    const bx = Math.round(cx - archW / 2);
    ctx.fillStyle = Math.sin(timeSec * 10) > 0 ? '#662991' : '#ff2ea6';
    ctx.fillRect(bx, Math.round(bannerY), archW, bannerH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, Math.round(1.5 * pxScale));
    ctx.strokeRect(bx + 1, Math.round(bannerY + 1), archW - 2, bannerH - 2);

    if (bannerH >= 8) {
      const maxByWidth = Math.floor((archW * 0.85) / (10 * 0.62));
      const fontSize = Math.max(5, Math.min(Math.round(bannerH * 0.52), maxByWidth));
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff5a0';
      ctx.fillText('★ FINISH ★', Math.round(cx), Math.round(bannerY + bannerH / 2 + 0.5));
    }
    ctx.restore();
  }

  _drawRoadPickup(ctx, seg, clipY, timeSec) {
    if (!this.atlas || !this.atlas.nitro_pickup || seg.p1.camera.z <= CAMERA_DEPTH) return;
    const screenW = seg.p1.screen.w;
    if (screenW <= 3) return;
    const sp = this.atlas.nitro_pickup;
    const scaleFactor = (screenW / HALF_W) * RES_SCALE;
    const destW = sp.w * scaleFactor * 1.45;
    const destH = sp.h * scaleFactor * 1.45;
    if (destW < 3 || destH < 3) return;

    const bob = Math.sin(timeSec * 6.5 + seg.index * 0.4) * Math.max(1, destH * 0.08);
    const px = seg.p1.screen.x + (seg.pickup.offset || 0) * screenW;
    const py = seg.p1.screen.y;
    const destX = px - destW * 0.5;
    const destY = py - destH - bob;
    if (py >= (clipY || INTERNAL_HEIGHT)) return;

    ctx.fillStyle = 'rgba(78, 245, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(Math.round(px), Math.round(py - 2), Math.max(3, destW * 0.45), Math.max(1.5, destH * 0.08), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sp.canvas, Math.round(destX), Math.round(destY), Math.round(destW), Math.round(destH));
  }

  _drawCrossingBabr(ctx, seg, clipY, timeSec) {
    if (!this.atlas || seg.p1.camera.z <= CAMERA_DEPTH) return;
    const screenW = seg.p1.screen.w;
    if (screenW <= 3) return;
    const frame = Math.floor(timeSec * 7 + seg.index) % 2;
    const sp = this.atlas[`babr_runner_${frame}`] || this.atlas.babr_runner_0;
    if (!sp || !sp.canvas) return;
    const scaleFactor = (screenW / HALF_W) * RES_SCALE;
    const destW = sp.w * scaleFactor * 1.45;
    const destH = sp.h * scaleFactor * 1.45;
    if (destW < 4 || destH < 4) return;

    const px = seg.p1.screen.x + (seg.crossingBabr.x || 0) * screenW;
    const py = seg.p1.screen.y;
    if (py >= (clipY || INTERNAL_HEIGHT)) return;

    ctx.save();
    if (seg.crossingBabr.dir < 0) {
      ctx.translate(Math.round(px), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sp.canvas, -Math.round(destW * 0.5), Math.round(py - destH), Math.round(destW), Math.round(destH));
    } else {
      ctx.drawImage(sp.canvas, Math.round(px - destW * 0.5), Math.round(py - destH), Math.round(destW), Math.round(destH));
    }
    ctx.restore();
  }

  _drawSnowWeather(ctx, player, timeSec) {
    const speedFactor = 0.6 + (player.speed / MAX_SPEED) * 1.4;
    ctx.fillStyle = 'rgba(240, 249, 255, 0.85)';
    for (let i = 0; i < this.snowFlakes.length; i++) {
      const f = this.snowFlakes[i];
      const x = ((f.x + Math.sin(timeSec * 1.8 + f.phase) * f.drift - (player.steerVisual || 0) * 28) % INTERNAL_WIDTH + INTERNAL_WIDTH) % INTERNAL_WIDTH;
      const y = ((f.y + timeSec * f.speed * speedFactor) % INTERNAL_HEIGHT + INTERNAL_HEIGHT) % INTERNAL_HEIGHT;
      ctx.fillRect(Math.round(x), Math.round(y), f.size, f.size);
    }
  }

  _drawSpeedLines(ctx, player, timeSec) {
    const count = 20;
    const cx = HALF_W;
    const cy = HALF_H * 0.92;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.sin(timeSec * 14 + i) * 0.08;
      const pulse = (timeSec * 8 + i * 0.37) % 1;
      const r0 = INTERNAL_WIDTH * (0.24 + pulse * 0.18);
      const r1 = r0 + INTERNAL_WIDTH * (0.075 + pulse * 0.11);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(130, 245, 255, 0.42)' : 'rgba(214, 158, 247, 0.38)';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0 * 0.72);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1 * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawParticles(ctx, player) {
    const parts = player.particles;
    if (!parts || parts.length === 0) return;
    const anchorX = HALF_W + (player.steerVisual || 0) * 2.2 * RES_SCALE;
    const anchorY = INTERNAL_HEIGHT - Math.round(INTERNAL_HEIGHT * 0.068) + (player.bounce || 0) * 1.4 * RES_SCALE;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const lifeRatio = p.maxLife ? clamp(p.life / p.maxLife, 0, 1) : clamp(p.life || 0.5, 0, 1);
      ctx.globalAlpha = lifeRatio * (p.alpha !== undefined ? p.alpha : 0.85);
      ctx.fillStyle = p.color || '#ffffff';
      const sz = Math.max(1, Math.round((p.size || 2) * RES_SCALE));
      const px = (p.screen ? p.x * RES_SCALE : anchorX + p.x * RES_SCALE) - sz / 2;
      const py = (p.screen ? p.y * RES_SCALE : anchorY + p.y * RES_SCALE) - sz / 2;
      ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  _drawPlayerCar(ctx, player, timeSec, curSlope = 0, aheadSlope = 0) {
    // Smooth hill/crest pitch (-1 steep uphill .. 0 flat .. +1 steep downhill/crest)
    const effSlope = Number.isFinite(curSlope) ? curSlope : (player.slope || 0);
    const effAhead = Number.isFinite(aheadSlope) ? aheadSlope : effSlope;
    const crestDrop = effSlope - effAhead;
    let targetPitch = 0;
    if (effSlope < -0.02 || effAhead < -0.03 || crestDrop > 0.02) {
      targetPitch = clamp(Math.max(-effSlope * 8.5, -effAhead * 7.5, crestDrop * 9.5), 0.35, 1.0);
    } else if (effSlope > 0.04) {
      targetPitch = -clamp(effSlope * 7.5, 0.35, 1.0);
    }
    if (Number.isFinite(player.lockedPitchIndex) && (player.speed || 0) < 1) {
      this.carPitch = clamp(player.lockedPitchIndex / 2, -1, 1);
    } else {
      this.carPitch = lerp(this.carPitch, targetPitch, 0.14);
    }
    this.carSlopeSmooth = lerp(this.carSlopeSmooth, clamp(effSlope, -0.35, 0.35), 0.12);

    const steerVisual = player.steerVisual || 0;
    const steerIndex = clamp(Math.round(steerVisual), -3, 3);
    const wheelPhase = Math.floor((player.z || 0) / 90) % 2;
    const pitchIndex = Number.isFinite(player.lockedPitchIndex) && (player.speed || 0) < 1
      ? clamp(Math.round(player.lockedPitchIndex), -2, 2)
      : clamp(Math.round(this.carPitch * 2), -2, 2);

    const vehicle = getVehicle(player.vehicleId);
    const car = this.atlas && typeof this.atlas.getPlayerCar === 'function'
      ? this.atlas.getPlayerCar(vehicle.id, steerIndex, Boolean(player.braking), wheelPhase, pitchIndex)
      : (this.atlas && typeof this.atlas.getPlayerCRV === 'function'
          ? this.atlas.getPlayerCRV(steerIndex, Boolean(player.braking), wheelPhase, pitchIndex)
          : null);
    if (!car || !car.canvas) return;

    // Fixed reference scale matching HD 336x224 player sprite (336/232 === 168/116)!
    const refDenom = vehicle.renderRefDenom || 232;
    const scale = (INTERNAL_WIDTH * 0.205) / refDenom;
    const destW = Math.round(car.w * scale);
    const destH = Math.round(car.h * scale);

    const speedRatio = clamp((player.speed || 0) / MAX_SPEED, 0, 1.3);
    const roadJitter = speedRatio > 0.08 ? Math.sin(timeSec * 42) * speedRatio * 0.7 * RES_SCALE : 0;
    const bounceOffset = (player.bounce || 0) * 1.1 * RES_SCALE + roadJitter;
    const slopeOffset = this.carSlopeSmooth * 7 * RES_SCALE;
    const shiftX = steerVisual * 2.2 * RES_SCALE + (this.driftCamLag || 0) * 140 * RES_SCALE;

    const destX = Math.round(HALF_W - destW / 2 + shiftX);
    const destY = Math.round(INTERNAL_HEIGHT - destH - Math.round(INTERNAL_HEIGHT * 0.022) + bounceOffset - slopeOffset);

    // Draw player Deep Violet Pearl Honda CR-V III pixel-art sprite (clean tire-anchored shadow built in)
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(car.canvas, destX, destY, destW, destH);

    // Single right-side nitro exhaust flame anchored exactly to the CR-V exhaust pipe
    if (player.nitroActive) {
      const flicker = 0.72 + Math.sin(timeSec * 58) * 0.28;
      const flameH = Math.round((13 + flicker * 19) * RES_SCALE);
      const exX = Math.round(
        car.exhaustPos ? destX + car.exhaustPos.x * scale : destX + destW * 0.67
      );
      const exY = Math.round(
        car.exhaustPos ? destY + car.exhaustPos.y * scale : destY + destH * 0.78
      );

      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(exX - 7 * RES_SCALE, exY);
      ctx.lineTo(exX + 7 * RES_SCALE, exY);
      ctx.lineTo(exX + (Math.random() - 0.5) * 4 * RES_SCALE, exY + flameH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c850ff';
      ctx.beginPath();
      ctx.moveTo(exX - 4.5 * RES_SCALE, exY);
      ctx.lineTo(exX + 4.5 * RES_SCALE, exY);
      ctx.lineTo(exX, exY + flameH * 0.76);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fffce0';
      const coreW = Math.round(4 * RES_SCALE);
      ctx.fillRect(exX - Math.round(coreW * 0.5), exY - 1, coreW, Math.max(4, Math.round(flameH * 0.42)));
    }
  }
}
