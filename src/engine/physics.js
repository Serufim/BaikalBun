import {
  SEGMENT_LENGTH,
  PLAYER_Z,
  MAX_SPEED,
  ACCEL,
  BREAKING,
  DECEL,
  OFF_ROAD_DECEL,
  OFF_ROAD_LIMIT,
  CENTRIFUGAL,
  MT_LOW_MAX_RATIO,
  MT_LOW_ACCEL_MULT,
  MT_HIGH_ACCEL_MULT,
  MT_HIGH_MIN_SPEED_RATIO,
  NITRO_MAX,
  NITRO_DRAIN_PER_SEC,
  NITRO_PASSIVE_RECHARGE,
  NITRO_SPEED_MULT,
  NITRO_ACCEL_MULT,
  NITRO_MIN_TO_ACTIVATE,
  NITRO_MAX_SPEED,
  INITIAL_TIME,
  CHECKPOINT_BONUS,
  FORK_MAX_SPREAD,
} from '../config.js';
import * as BiomesMod from '../world/biomes.js';
import {
  DEFAULT_VEHICLE_ID,
  getVehicle,
  normalizeVehicleId,
  sampleTorqueCurve,
} from '../vehicles.js';

const getBiome = BiomesMod.getBiome;

const MAX_PARTICLES = 100;
const NON_COLLIDABLE_SPRITES = new Set([
  'km_post',
  'chevron_left',
  'chevron_right',
  'pier_post',
  'start_arch',
  'neon_arch',
  'ges_crane',
  'eternal_flame_fire',
  'sign_baikalskaya',
  'sign_bokhan',
  'sign_khuzhir',
  'sign_roundabout',
  'sign_baikal_ring',
  'forest_wall_0',
  'forest_wall_1',
  'forest_wall_2',
  'forest_wall_3',
  'forest_wall_4',
  'forest_wall_5',
  'forest_wall_6',
  'forest_wall_7',
  'olkhon_pine_wall_0',
  'olkhon_pine_wall_1',
  'olkhon_pine_wall_2',
  'olkhon_pine_wall_3',
]);

const DEFAULT_SPRITE_HITBOXES = {
  km_post: { collidable: false, radius: 0 },
  chevron_left: { collidable: false, radius: 0 },
  chevron_right: { collidable: false, radius: 0 },
  pier_post: { collidable: false, radius: 0 },
  start_arch: { collidable: false, radius: 0 },
  neon_arch: { collidable: false, radius: 0 },
  streetlamp: { collidable: true, radius: 0.10 },
  serge_pole: { collidable: true, radius: 0.10 },
  pine: { collidable: true, radius: 0.14 },
  larch: { collidable: true, radius: 0.14 },
  birch: { collidable: true, radius: 0.14 },
  stilt_tree_1: { collidable: true, radius: 0.14 },
  stilt_tree_2: { collidable: true, radius: 0.14 },
  neon_palm: { collidable: true, radius: 0.14 },
  greek_column: { collidable: true, radius: 0.14 },
  marble_bust: { collidable: true, radius: 0.14 },
  cliff_rock: { collidable: true, radius: 0.22 },
  baikal_rock: { collidable: true, radius: 0.22 },
  ice_hummock: { collidable: true, radius: 0.22 },
  house_wood_1: { collidable: true, radius: 0.22 },
  house_wood_2: { collidable: true, radius: 0.22 },
  house_wood_3: { collidable: true, radius: 0.22 },
  babr: { collidable: true, radius: 0.22 },
  lighthouse: { collidable: true, radius: 0.22 },
};

function getSpriteHitbox(key) {
  if (NON_COLLIDABLE_SPRITES.has(key)) {
    return { collidable: false, radius: 0 };
  }
  const table = BiomesMod.SPRITE_HITBOXES;
  if (table && table[key]) {
    return table[key];
  }
  if (key && key.startsWith('house_wood_')) {
    return { collidable: true, radius: 0.22 };
  }
  return DEFAULT_SPRITE_HITBOXES[key] || { collidable: true, radius: 0.12 };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function createPlayerState({ mode = 'ARCADE', gearbox = 'AT', vehicleId = DEFAULT_VEHICLE_ID } = {}) {
  const normVehicleId = normalizeVehicleId(vehicleId);
  const vSpec = getVehicle(normVehicleId);
  const gearCount = (vSpec.drivetrain && vSpec.drivetrain.gearCount) || 5;
  return {
    x: 0,
    vx: 0,
    z: 0,
    speed: 0,
    maxSpeed: MAX_SPEED * ((vSpec.physics && vSpec.physics.maxSpeedMult) ?? 1.0),
    nitro: 100,
    nitroActive: false,
    gearIndex: 1,
    gearCount,
    gear: '1',
    shiftTimer: 0,
    shiftKick: 0,
    rpm: 0.14,
    steer: 0,
    steerVisual: 0,
    braking: false,
    slope: 0,
    bounce: 0,
    offRoad: false,
    drifting: false,
    heading: 0,
    trajectory: 0,
    slipAngle: 0,
    driftAngle: 0,
    driftDir: 0,
    driftHoldTime: 0,
    driftReverseTimer: 0,
    driftBoostTimer: 0,
    iceSliding: false,
    score: 0,
    distance: 0,
    time: INITIAL_TIME,
    stage: 1,
    biomeId: 'irkutsk',
    visitedBiomes: ['irkutsk'],
    vehicleId: normVehicleId,
    mode,
    gearbox,
    finished: false,
    gameOver: false,
    elapsedTime: 0,
    topSpeedKmh: 0,
    nearMissCount: 0,
    health: 100,
    maxHealth: 100,
    damageFlash: 0,
    glitchIntensity: 0,
    glitchTimer: 0,
    recentHitTimer: 0,
    hpRegenDelay: 0,
    dying: false,
    deathAnimTimer: 0,
    gameOverReason: null,
    checkpointFlash: 0,
    nearMissFlash: 0,
    oncomingNearMissFlash: 0,
    pickupFlash: 0,
    babrHitFlash: 0,
    babrsHit: 0,
    driftActive: false,
    crashCooldown: 0,
    screenShake: 0,
    particles: [],
  };
}

let particleCursor = 0;

function emitParticle(player, p) {
  const parts = player.particles || (player.particles = []);
  if (parts.length < MAX_PARTICLES) {
    parts.push(p);
  } else {
    parts[particleCursor] = p;
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
  }
}

function emitSparks(player, sideX = 0, count = 5, color = '#ffe07d') {
  for (let k = 0; k < count; k++) {
    emitParticle(player, {
      x: sideX + (Math.random() - 0.5) * 18,
      y: -3 - Math.random() * 6,
      vx: (sideX === 0 ? (Math.random() - 0.5) * 90 : -Math.sign(sideX) * (25 + Math.random() * 55)),
      vy: -25 - Math.random() * 42,
      life: 0.22 + Math.random() * 0.16,
      maxLife: 0.38,
      color: k % 2 === 0 ? color : '#fff4c2',
      size: 2,
    });
  }
}

function updateParticles(player, dt) {
  const parts = player.particles;
  if (!parts) return;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) {
      // O(1) swap-pop removal eliminates array shift/splice churn
      const last = parts.length - 1;
      if (i !== last) parts[i] = parts[last];
      parts.pop();
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function applyCollisionDamage(player, impactIntensity = 0.5, callbacks = {}) {
  if (!player || player.finished || player.gameOver || player.dying) return;
  const intensity = clamp(impactIntensity, 0.1, 1.0);
  if (player.mode === 'ARCADE') {
    const maxHp = player.maxHealth || 100;
    const wasRecentlyHit = (player.recentHitTimer || 0) > 0;
    const dmg = Math.max(4, Math.round(intensity * 28));
    player.health = Math.max(0, (player.health ?? maxHp) - dmg);
    const inRedZone = player.health <= maxHp * 0.30;
    player.recentHitTimer = 10.0;
    player.hpRegenDelay = 2.5;
    player.damageFlash = Math.min(0.65, Math.max(player.damageFlash || 0, 0.28 + intensity * 0.35));
    // Trigger mild VHS glitch ONLY on a 2nd hit within 10s OR when HP enters the red zone (<= 30%)!
    if (wasRecentlyHit || inRedZone) {
      player.glitchIntensity = Math.min(0.45, Math.max(player.glitchIntensity || 0, 0.20 + intensity * 0.24));
      player.glitchTimer = Math.max(player.glitchTimer || 0, 1.15 + intensity * 0.55);
    }
    if (player.health <= 0) {
      player.dying = true;
      player.deathAnimTimer = 0.001;
      player.gameOverReason = 'hp';
      player.nitroActive = false;
      player.speed *= 0.38;
      player.screenShake = 1.0;
      callbacks.onCrash?.(1.0);
    }
  } else {
    // FREE mode: mild non-obstructive ~2s glitch/CA shimmer only, zero blood/Game Over!
    player.damageFlash = 0;
    player.glitchTimer = Math.max(player.glitchTimer || 0, 2.0);
    player.glitchIntensity = Math.min(0.30, Math.max(player.glitchIntensity || 0, 0.16 + intensity * 0.14));
  }
}

function applyGuardrailScrape(player, wallSide, wallX, dt, callbacks, intensity = 0.28) {
  // wallSide: -1 for left wall, +1 for right wall
  player.x = wallX;
  const inward = -wallSide;
  if (Math.sign(player.vx) === wallSide) {
    player.vx = inward * Math.max(0.32, Math.abs(player.vx) * 0.38);
  }
  // Gentle speed rub, never a sudden stop
  player.speed = Math.max(MAX_SPEED * 0.12, player.speed * Math.max(0.90, 1 - dt * 1.9));

  if (player.speed > MAX_SPEED * 0.14) {
    if (Math.random() < 0.72) {
      emitSparks(player, wallSide * 22, 2, '#ffd666');
    }
    if (player.crashCooldown <= 0) {
      player.crashCooldown = 0.35;
      player.screenShake = Math.max(player.screenShake || 0, 0.35);
      applyCollisionDamage(player, intensity, callbacks);
      callbacks.onCrash?.(intensity);
    }
  }
}

export function updatePlayer(player, input, road, dt, callbacks = {}) {
  if (!road || !road.segments || road.segments.length === 0) return;

  // Always update timers and particles
  player.checkpointFlash = Math.max(0, player.checkpointFlash - dt * 0.72);
  player.nearMissFlash = Math.max(0, player.nearMissFlash - dt * 1.5);
  player.oncomingNearMissFlash = Math.max(0, (player.oncomingNearMissFlash || 0) - dt * 1.35);
  player.pickupFlash = Math.max(0, (player.pickupFlash || 0) - dt * 1.4);
  player.babrHitFlash = Math.max(0, (player.babrHitFlash || 0) - dt * 1.1);
  player.driftBoostTimer = Math.max(0, (player.driftBoostTimer || 0) - dt);
  player.crashCooldown = Math.max(0, (player.crashCooldown || 0) - dt);
  player.screenShake = Math.max(0, (player.screenShake || 0) - dt * 2.8);
  if (!player.dying) {
    player.damageFlash = Math.max(0, (player.damageFlash || 0) - dt * 0.85);
    player.recentHitTimer = Math.max(0, (player.recentHitTimer || 0) - dt);
    player.hpRegenDelay = Math.max(0, (player.hpRegenDelay || 0) - dt);
    if (player.mode === 'ARCADE' && !player.finished && !player.gameOver && player.hpRegenDelay <= 0) {
      const maxHp = player.maxHealth || 100;
      if ((player.health ?? maxHp) < maxHp) {
        player.health = Math.min(maxHp, (player.health ?? maxHp) + 2.5 * dt);
      }
    }
    player.glitchTimer = Math.max(0, (player.glitchTimer || 0) - dt);
    if (player.glitchTimer <= 0) {
      player.glitchIntensity = Math.max(0, (player.glitchIntensity || 0) - dt * 1.4);
    } else if (player.mode !== 'ARCADE') {
      player.glitchIntensity = Math.min(0.30, player.glitchIntensity || 0);
    }
  }
  updateParticles(player, dt);

  if (player.dying) {
    player.deathAnimTimer = (player.deathAnimTimer || 0) + dt;
    player.speed = Math.max(0, player.speed + DECEL * 1.8 * dt);
    player.nitroActive = false;
    player.braking = player.speed > 120;
    player.z += player.speed * dt;
    player.bounce *= 0.82;
    player.damageFlash = 1.0;
    player.glitchIntensity = 1.0;
    player.screenShake = clamp(1 - player.deathAnimTimer * 0.4, 0.25, 1);
    player.rpm = Math.max(0.05, (player.speed / MAX_SPEED) * 0.4);
    if (player.deathAnimTimer >= 1.55) {
      player.dying = false;
      player.gameOver = true;
      callbacks.onGameOver?.(player);
    }
    return;
  }

  if (player.finished || player.gameOver) {
    player.speed = Math.max(0, player.speed + DECEL * 1.2 * dt);
    player.nitroActive = false;
    player.braking = player.speed > 200;
    player.z += player.speed * dt;
    player.bounce *= 0.85;
    player.rpm = Math.max(0.05, (player.speed / MAX_SPEED) * 0.6);
    return;
  }

  // Evaluate ALL physics & collisions where the visible Honda CR-V actually sits!
  const playerCarZ = player.z + PLAYER_Z;
  const carSeg = road.findSegment(playerCarZ) || road.findSegment(player.z);
  player.biomeId = carSeg.biomeId;
  const biome = getBiome(player.biomeId);
  const phys = biome.physics || {
    grip: 1.0,
    brakeMult: 1.0,
    centrifugalMult: 1.0,
    ice: false,
  };

  // Per-vehicle engine, drivetrain & chassis profile (2.4L 5-AT CR-V vs 2.5L 6-AT Camry SE)
  const vehicle = getVehicle(player.vehicleId);
  const vPhys = vehicle.physics || {};
  const dtSpec = vehicle.drivetrain || {
    peakTorqueNm: 220,
    curbWeightKg: 1580,
    gearCount: 5,
    gearTopSpeedRatios: [0.24, 0.43, 0.64, 0.84, 1.0],
    gearAccelMultipliers: [1.46, 1.24, 1.06, 0.92, 0.78],
    shiftCutSec: 0.13,
    torqueCurve: [0.66, 0.76, 0.88, 0.98, 1.05, 1.0, 0.88],
  };
  const vMaxSpeed = MAX_SPEED * (vPhys.maxSpeedMult ?? 1.0);
  const gearCount = dtSpec.gearCount || 5;
  player.gearCount = gearCount;
  player.gearIndex = clamp(player.gearIndex || 1, 1, gearCount);
  player.shiftTimer = Math.max(0, (player.shiftTimer || 0) - dt);
  player.shiftKick = (player.shiftKick || 0) * Math.pow(0.015, dt);

  player.slope = (carSeg.p2.world.y - carSeg.p1.world.y) / SEGMENT_LENGTH;

  // Steering input (numeric axis or digital left/right)
  let rawSteer = 0;
  if (input && typeof input.steer === 'number' && Math.abs(input.steer) > 0.01) {
    rawSteer = clamp(input.steer, -1, 1);
  } else if (input) {
    if (input.left) rawSteer -= 1;
    if (input.right) rawSteer += 1;
  }
  player.steer = rawSteer;

  const steerSpeedPct = player.speed / MAX_SPEED;
  const targetSteerVisual = clamp(
    rawSteer * 2.4 + (player.heading || 0) * 1.15 + (player.slipAngle || 0) * 1.6 - clamp(carSeg.curve * steerSpeedPct * 0.14, -0.5, 0.5),
    -3,
    3
  );
  if (Number.isFinite(player.lockedSteerVisual) && player.speed < 1) {
    player.steerVisual = player.lockedSteerVisual;
  } else {
    player.steerVisual += (targetSteerVisual - player.steerVisual) * Math.min(1, dt * 11);
  }

  const throttle = Boolean(input && input.up);
  const brake = Boolean(input && input.down);
  const wantDrift = Boolean(input && input.drift);
  const wantNitro = Boolean(input && input.nitro);

  // Nitro (N2O)
  const wasNitro = player.nitroActive;
  const canKeepNitro = wasNitro && player.nitro > 0.5;
  const canStartNitro = !wasNitro && player.nitro > NITRO_MIN_TO_ACTIVATE;
  if (wantNitro && !brake && player.speed > vMaxSpeed * 0.08 && (canStartNitro || canKeepNitro)) {
    player.nitroActive = true;
    player.nitro = Math.max(0, player.nitro - NITRO_DRAIN_PER_SEC * dt);
    if (!wasNitro) callbacks.onNitro?.(true);
  } else {
    player.nitroActive = false;
    // Lower passive recharge so drifting & road N2O pickups feel rewarding
    player.nitro = Math.min(NITRO_MAX, player.nitro + NITRO_PASSIVE_RECHARGE * 0.45 * dt);
    if (wasNitro) callbacks.onNitro?.(false);
  }

  // Multi-gear transmission with real shift cut & kickdown (felt in BOTH AT and MT!)
  const driftSnapBoost = (player.driftBoostTimer || 0) > 0;
  const nitroCapMult = (player.nitroActive ? NITRO_SPEED_MULT : 1.0) * (driftSnapBoost ? 1.05 : 1.0);
  const targetMax = Math.min(vMaxSpeed * nitroCapMult, NITRO_MAX_SPEED);
  player.maxSpeed = targetMax;

  const getGearBand = (gIdx) => {
    const prevTop = gIdx <= 1 ? 0 : (dtSpec.gearTopSpeedRatios[gIdx - 2] || 0) * vMaxSpeed;
    const curTop = (dtSpec.gearTopSpeedRatios[gIdx - 1] || 1.0) * vMaxSpeed * nitroCapMult;
    return { prevTop, curTop };
  };

  let { prevTop, curTop } = getGearBand(player.gearIndex);
  if (player.gearbox === 'MT') {
    if (input && input.shiftUp && player.gearIndex < gearCount) {
      player.gearIndex += 1;
      player.shiftTimer = (dtSpec.shiftCutSec || 0.12) * 0.85;
      player.shiftKick = 1.8;
      callbacks.onShift?.(player.gearIndex, 'up');
    } else if (input && input.shiftDown && player.gearIndex > 1) {
      player.gearIndex -= 1;
      player.shiftTimer = (dtSpec.shiftCutSec || 0.12) * 0.65;
      player.shiftKick = -1.2;
      callbacks.onShift?.(player.gearIndex, 'down');
    }
  } else if (player.shiftTimer <= 0) {
    // 5-AT / 6-AT automatic shifting with crisp upshift cut & throttle kickdown
    if (player.gearIndex < gearCount && throttle && !brake && player.speed >= curTop * (player.nitroActive ? 0.96 : 0.93)) {
      player.gearIndex += 1;
      player.shiftTimer = dtSpec.shiftCutSec || 0.12;
      player.shiftKick = 1.65;
      callbacks.onShift?.(player.gearIndex, 'up');
    } else if (player.gearIndex > 1) {
      const downThreshold = throttle ? prevTop * 0.82 : prevTop * 0.68;
      if (player.speed < downThreshold) {
        player.gearIndex -= 1;
        player.shiftTimer = (dtSpec.shiftCutSec || 0.12) * 0.72;
        player.shiftKick = -1.1;
        callbacks.onShift?.(player.gearIndex, 'down');
      }
    }
  }
  player.gear = String(player.gearIndex);
  ({ prevTop, curTop } = getGearBand(player.gearIndex));

  // Real torque-curve acceleration (2.4L K24Z4 220 Nm / 1580 kg vs 2.5L 2AR-FE 230 Nm / 1450 kg)
  const torqueCurveFactor = sampleTorqueCurve(dtSpec.torqueCurve, player.rpm || 0.14);
  const gearPull = dtSpec.gearAccelMultipliers[player.gearIndex - 1] || 1.0;
  const ptwRaw = (dtSpec.peakTorqueNm / Math.max(1, dtSpec.curbWeightKg)) / (220 / 1580);
  const ptwFactor = 0.5 + 0.5 * ptwRaw;
  const shiftCut = player.shiftTimer > 0 ? 0.18 : 1.0;
  const nitroPull = (player.nitroActive ? NITRO_ACCEL_MULT : 1.0) * (driftSnapBoost ? 1.12 : 1.0);
  const accelMult = (vPhys.accelMult ?? 1.0) * ptwFactor * gearPull * torqueCurveFactor * shiftCut * nitroPull;
  const gearCap = player.gearbox === 'MT' ? curTop * 1.02 : targetMax;

  player.braking = brake && player.speed > 50;

  if (throttle) {
    player.speed += ACCEL * accelMult * dt;
  } else if (brake) {
    player.speed += BREAKING * (phys.brakeMult ?? 1.0) * (vPhys.brakeMult ?? 1.0) * dt;
  } else {
    player.speed += DECEL * dt;
  }

  // Slope gravity: uphill resists, downhill boosts
  player.speed -= player.slope * MAX_SPEED * 0.30 * dt;

  // Smooth pull-back if above current gear/nitro cap
  if (player.speed > gearCap) {
    const excess = player.speed - gearCap;
    player.speed -= Math.min(excess, Math.max(Math.abs(DECEL) * 1.4, excess * 3.5) * dt);
  }

  // Fork / Roundabout-aware off-road detection scaled cleanly by segment roadWidthScale!
  const ws = carSeg.roadWidthScale || 1.0;
  let onRoad = false;
  const splitSpread = carSeg.roundabout
    ? carSeg.roundabout.spread
    : (carSeg.fork ? carSeg.fork.spread : 0);
  if (splitSpread > 0.04) {
    const leftDist = Math.abs(player.x + splitSpread * ws);
    const rightDist = Math.abs(player.x - splitSpread * ws);
    onRoad = leftDist <= 1.08 * ws || rightDist <= 1.08 * ws;
  } else {
    onRoad = Math.abs(player.x) <= 1.06 * ws;
  }
  player.offRoad = !onRoad;

  const offRoadCap = OFF_ROAD_LIMIT * (vPhys.offRoadLimitMult ?? 1.0);
  if (player.offRoad && player.speed > offRoadCap) {
    player.speed += OFF_ROAD_DECEL * dt;
    if (player.speed < offRoadCap) player.speed = offRoadCap;
  }

  player.speed = clamp(player.speed, 0, Math.min(vMaxSpeed * NITRO_SPEED_MULT * 1.04, NITRO_MAX_SPEED));

  // REAL decoupled-vector arcade drift (OutRun 2 / Slipstream / Horizon Chase model):
  // Decouples car nose `heading` from travel vector `trajectory` (`slipAngle = heading - trajectory`).
  // On STRAIGHTS: ZERO fake sideways boost! In CURVES: heading swings into the bend, cancelling up to
  // 88% of centrifugal curve force with smooth trajectory inertia & full apex/counter-steer control!
  const speedPct = player.speed / MAX_SPEED;
  const widthScale = Math.max(0.7, carSeg.roadWidthScale || 1.0);
  const invRootW = 1 / Math.sqrt(widthScale);
  const rawCurve = carSeg.curve || 0;
  const absCurve = Math.abs(rawCurve);
  const baseCentForce = speedPct * speedPct * rawCurve * CENTRIFUGAL * (phys.centrifugalMult ?? 1.0) * (vPhys.centrifugalMult ?? 1.0);
  const grip = (phys.grip ?? 1.0) * (vPhys.gripMult ?? 1.0);

  let powerDrifting = false;
  let curveAlign = 0;

  if (wantDrift && speedPct > 0.28 && !brake) {
    powerDrifting = true;
    // Pick & swap drift direction cleanly on S-bends or straight wiggle
    if (!player.driftDir) {
      if (Math.abs(rawSteer) > 0.1) player.driftDir = Math.sign(rawSteer);
      else if (absCurve > 0.45) player.driftDir = Math.sign(rawCurve);
      player.driftReverseTimer = 0;
    } else if (rawSteer !== 0 && Math.sign(rawSteer) !== player.driftDir) {
      if (absCurve > 0.45 && Math.sign(rawSteer) === Math.sign(rawCurve)) {
        player.driftDir = Math.sign(rawSteer);
        player.driftReverseTimer = 0;
      } else if (absCurve < 0.35) {
        player.driftReverseTimer = (player.driftReverseTimer || 0) + dt;
        if (player.driftReverseTimer >= 0.18) {
          player.driftDir = Math.sign(rawSteer);
          player.driftReverseTimer = 0;
        }
      } else {
        player.driftReverseTimer = 0;
      }
    } else {
      player.driftReverseTimer = 0;
    }

    if (absCurve < 0.35) {
      // STRAIGHT ROAD: handbrake-style slight nose swing & mild rear lag — ZERO fake sideways boost!
      const targetHeading = rawSteer * 0.85;
      player.heading = (player.heading || 0) + (targetHeading - (player.heading || 0)) * Math.min(1, dt * 8.0);
      player.trajectory = (player.trajectory || 0) + (player.heading - (player.trajectory || 0)) * Math.min(1, dt * 4.2);
      player.slipAngle = clamp(player.heading - player.trajectory, -1.0, 1.0);
      if (!player.nitroActive) {
        player.speed *= Math.max(0.92, 1 - dt * 0.08);
      }
    } else {
      // REAL CURVE DRIFT: swing nose into the bend, lag trajectory for true slip angle,
      // and cancel up to 88% of centrifugal outward force proportionally to `curveAlign`!
      const targetHeading = clamp(player.driftDir * 0.72 + rawSteer * 0.48, -1.25, 1.25);
      player.heading = (player.heading || 0) + (targetHeading - (player.heading || 0)) * Math.min(1, dt * 9.5);
      player.trajectory = (player.trajectory || 0) + (player.heading - (player.trajectory || 0)) * Math.min(1, dt * 4.6);
      player.slipAngle = clamp(player.heading - player.trajectory, -1.2, 1.2);
      curveAlign = clamp(player.heading * Math.sign(rawCurve), 0, 1);
      if (!player.nitroActive) {
        player.speed *= Math.max(0.96, 1 - dt * 0.04);
      }
      if (curveAlign > 0.3) {
        player.driftHoldTime = (player.driftHoldTime || 0) + dt;
      }
    }

    player.driftAngle = clamp(player.heading * 0.75 + player.slipAngle * 0.55, -1, 1);

    const effCentForce = baseCentForce * (1 - 0.88 * curveAlign);
    if (phys.ice) {
      const effIceGrip = (phys.grip ?? 0.28) * (vPhys.iceGripMult ?? 1.0);
      const steerAccel = rawSteer * 1.45 * (2.6 + 2.2 * speedPct) * (0.45 + 0.55 * effIceGrip);
      const iceCentScale = curveAlign > 0.3 ? 0.38 : 0.82;
      const curveSlide = -baseCentForce * iceCentScale * 3.1;
      player.vx += (steerAccel + curveSlide) * dt;
      player.vx *= Math.pow(0.24, dt);
      player.vx = clamp(player.vx, -2.6, 2.6);
      player.x += player.vx * dt;
      player.iceSliding = Math.abs(player.vx) > 0.22 && speedPct > 0.12;
      player.drifting = absCurve >= 0.35 || Math.abs(player.slipAngle) > 0.18;
    } else {
      player.iceSliding = false;
      // Zero curve heading bias on straights (`Math.min(1, absCurve / 2.2) === 0`)!
      const driftLineSteer =
        rawSteer * (0.95 + 0.15 * grip) +
        player.heading * 0.28 * Math.min(1, absCurve / 2.2);
      const targetVx = (driftLineSteer - effCentForce) * 2.15 * speedPct * invRootW;
      player.vx += (targetVx - player.vx) * Math.min(1, dt * 6.5);
      player.x += player.vx * dt;
      player.drifting = absCurve >= 0.35 || Math.abs(player.slipAngle) > 0.18;
    }
  } else {
    // Exit boost ONLY after a genuine corner drift (`driftHoldTime >= 0.65s`)!
    if ((player.driftHoldTime || 0) >= 0.65 && !player.offRoad && !brake && speedPct > 0.30) {
      player.driftBoostTimer = 0.45;
      emitSparks(player, -Math.sign(player.driftDir || 1) * 18, 6, '#4ef5ff');
      emitSparks(player, Math.sign(player.driftDir || 1) * 18, 6, '#ffe066');
    }
    player.heading = (player.heading || 0) + (rawSteer - (player.heading || 0)) * Math.min(1, dt * 12);
    player.trajectory = (player.trajectory || 0) + (player.heading - (player.trajectory || 0)) * Math.min(1, dt * 14);
    player.slipAngle = clamp(player.heading - player.trajectory, -1.0, 1.0);
    player.driftAngle = (player.driftAngle || 0) * Math.pow(0.015, dt);
    player.driftReverseTimer = 0;
    if (Math.abs(player.driftAngle) < 0.06) {
      player.driftAngle = 0;
      player.driftDir = 0;
      player.driftHoldTime = 0;
    }

    if (phys.ice) {
      const effIceGrip = (phys.grip ?? 0.28) * (vPhys.iceGripMult ?? 1.0);
      const steerAccel = rawSteer * (2.6 + 2.2 * speedPct) * (0.45 + 0.55 * effIceGrip);
      const curveSlide = -baseCentForce * 3.1;
      player.vx += (steerAccel + curveSlide) * dt;
      player.vx *= Math.pow(0.24, dt);
      player.vx = clamp(player.vx, -2.6, 2.6);
      player.x += player.vx * dt;
      player.iceSliding = Math.abs(player.vx) > 0.22 && speedPct > 0.12;
      player.drifting = Math.abs(player.vx) > 0.45 && speedPct > 0.25;
    } else {
      player.iceSliding = false;
      const targetVx = (player.trajectory * (0.85 + 0.15 * grip) - baseCentForce) * 2.15 * speedPct * invRootW;
      player.vx += (targetVx - player.vx) * Math.min(1, dt * (11 * grip + 3.5));
      player.x += player.vx * dt;
      player.drifting =
        (absCurve > 2.2 && speedPct > 0.55) ||
        (Math.abs(rawSteer) > 0.72 && speedPct > 0.72);
    }
  }

  // Tunnel walls, orange city fences, highway guardrails, cliffs & water banks (smooth physical scrape)
  if (carSeg.tunnel) {
    const lim = 1.14 * ws;
    if (player.x < -lim) {
      applyGuardrailScrape(player, -1, -lim, dt, callbacks, 0.3);
    } else if (player.x > lim) {
      applyGuardrailScrape(player, 1, lim, dt, callbacks, 0.3);
    }
  } else if (!carSeg.fork && !carSeg.roundabout) {
    let leftWall = Infinity;
    if (carSeg.cityFenceLeft) leftWall = Math.min(leftWall, 1.06 * ws);
    if (carSeg.villageFenceLeft) leftWall = Math.min(leftWall, 1.34 * ws);
    if (carSeg.khurdeLeft) leftWall = Math.min(leftWall, 1.40 * ws);
    if (carSeg.guardrailLeft) leftWall = Math.min(leftWall, 1.10 * ws);
    if (carSeg.cliffLeft || biome.cliffSide === 'left') leftWall = Math.min(leftWall, 1.12 * ws);
    if (carSeg.waterLeft || biome.waterSide === 'both') leftWall = Math.min(leftWall, 1.10 * ws);
    if (player.x < -leftWall) {
      applyGuardrailScrape(player, -1, -leftWall, dt, callbacks, 0.28);
    }

    let rightWall = Infinity;
    if (carSeg.cityFenceRight) rightWall = Math.min(rightWall, 1.06 * ws);
    if (carSeg.villageFenceRight) rightWall = Math.min(rightWall, 1.34 * ws);
    if (carSeg.khurdeRight) rightWall = Math.min(rightWall, 1.40 * ws);
    if (carSeg.guardrailRight) rightWall = Math.min(rightWall, 1.10 * ws);
    if (carSeg.cliffRight || biome.cliffSide === 'right') rightWall = Math.min(rightWall, 1.12 * ws);
    if (carSeg.waterRight || biome.waterSide === 'right' || biome.waterSide === 'both') rightWall = Math.min(rightWall, 1.10 * ws);
    if (player.x > rightWall) {
      applyGuardrailScrape(player, 1, rightWall, dt, callbacks, 0.28);
    }
  }

  // 3D Building wall collision (buildings span [bSeg.index, bSeg.index + b.span])
  const scanStart = Math.max(0, carSeg.index - 14);
  for (let s = scanStart; s <= carSeg.index; s++) {
    const bSeg = road.segments[s];
    if (!bSeg || !bSeg.buildings3D || bSeg.buildings3D.length === 0) continue;
    for (let j = 0; j < bSeg.buildings3D.length; j++) {
      const b = bSeg.buildings3D[j];
      if (!b || s + (b.span || 5) < carSeg.index) continue;
      const limit = Math.max(1.25, (b.offset || 1.54) - 0.19);
      if (b.side < 0 && player.x < -limit) {
        applyGuardrailScrape(player, -1, -limit, dt, callbacks, 0.36);
      } else if (b.side > 0 && player.x > limit) {
        applyGuardrailScrape(player, 1, limit, dt, callbacks, 0.36);
      }
    }
  }

  // Soft outer edge clamp (wider during forks & roundabout so both branches are easily reachable)
  const maxEdge = (carSeg.fork || carSeg.roundabout)
    ? (Math.max(FORK_MAX_SPREAD, splitSpread) + 1.35) * ws
    : 2.15 * ws;
  if (player.x < -maxEdge) {
    player.x = -maxEdge;
    if (player.vx < 0) player.vx *= -0.25;
  } else if (player.x > maxEdge) {
    player.x = maxEdge;
    if (player.vx > 0) player.vx *= -0.25;
  }

  // Fair roadside sprite collisions at carSeg
  if (
    !carSeg.tunnel &&
    player.crashCooldown <= 0 &&
    carSeg.sprites &&
    carSeg.sprites.length > 0 &&
    player.speed > MAX_SPEED * 0.12
  ) {
    for (let i = 0; i < carSeg.sprites.length; i++) {
      const sp = carSeg.sprites[i];
      if (!sp) continue;
      const hb = getSpriteHitbox(sp.key);
      if (!hb || hb.collidable === false) continue;

      const absOff = Math.abs(sp.offset);
      // Never hit roadside props while legitimately on the asphalt!
      if (!player.offRoad && absOff > 1.2) continue;
      if (absOff < 1.05) continue;

      const propRadius = hb.radius * (0.85 + 0.15 * Math.min(1.5, sp.scale || 1));
      const hitW = propRadius + 0.16;
      if (Math.abs(player.x - sp.offset) < hitW) {
        const pushDir = player.x >= sp.offset ? 1 : -1;
        player.x = sp.offset + pushDir * (hitW + 0.08);
        player.vx = pushDir * 0.95;
        player.speed = Math.max(MAX_SPEED * 0.22, player.speed * 0.68);
        player.crashCooldown = 0.45;
        player.screenShake = Math.max(player.screenShake || 0, 0.72);
        emitSparks(player, -pushDir * 20, 6, '#ffe07d');
        applyCollisionDamage(player, 0.55, callbacks);
        callbacks.onCrash?.(0.55);
        break;
      }
    }
  }

  // Advance forward + track race telemetry (elapsed time & top speed)
  const dz = player.speed * dt;
  player.z += dz;
  player.distance += dz;
  player.elapsedTime = (player.elapsedTime || 0) + dt;
  const curKmh = player.speed * (215 / MAX_SPEED);
  if (curKmh > (player.topSpeedKmh || 0)) player.topSpeedKmh = curKmh;

  // Periodic memory hygiene: clear heavy arrays on segments far behind camera
  if (road.cleanupBehind && ((carSeg.index & 63) === 0)) {
    road.cleanupBehind(player.z, 400);
  }

  // Score ticks with speed & nitro
  if (player.speed > 200) {
    player.score += Math.floor(speedPct * dt * (player.nitroActive ? 175 : 95));
  }

  // Drift-to-Nitro recharge: big reward for REAL corner drifting (`+28/s`), mild for straight wiggle (`+6/s`)
  if (!player.nitroActive && (player.drifting || player.iceSliding) && speedPct > 0.28) {
    player.driftActive = absCurve >= 0.35 || Math.abs(player.slipAngle || 0) > 0.18 || player.iceSliding;
    if (player.driftActive) {
      const rate = (powerDrifting && absCurve >= 0.45) ? 28 : (powerDrifting ? 6 : 19);
      player.nitro = Math.min(NITRO_MAX, player.nitro + rate * dt);
      player.score += Math.floor(speedPct * dt * (rate >= 24 ? 165 : 90));
    }
  } else {
    player.driftActive = false;
  }

  // Road N2O pickup collection
  for (let s = Math.max(0, carSeg.index - 1); s <= Math.min(road.segments.length - 1, carSeg.index + 1); s++) {
    const pSeg = road.segments[s];
    if (!pSeg || !pSeg.pickup || pSeg.pickup.collected) continue;
    if (Math.abs(player.x - pSeg.pickup.offset) < 0.38) {
      pSeg.pickup.collected = true;
      player.nitro = Math.min(NITRO_MAX, player.nitro + 32);
      player.score += 300;
      player.pickupFlash = 1.0;
      emitSparks(player, 0, 8, '#4ef5ff');
      callbacks.onPickup?.();
    }
  }

  // Crossing Babr activation, movement & collision penalty (Bokhan / taiga)
  const bEnd = Math.min(road.segments.length - 1, carSeg.index + 34);
  for (let s = Math.max(0, carSeg.index - 1); s <= bEnd; s++) {
    const bSeg = road.segments[s];
    const babr = bSeg && bSeg.crossingBabr;
    if (!babr || babr.hit) continue;
    if (s - carSeg.index <= 28) babr.active = true;
    if (babr.active) {
      babr.x += babr.dir * babr.speed * dt;
      if (babr.x > 1.75) { babr.x = 1.75; babr.dir = -1; }
      else if (babr.x < -1.75) { babr.x = -1.75; babr.dir = 1; }
    }
    if (Math.abs(s - carSeg.index) <= 1 && Math.abs(player.x - babr.x) < 0.36 && player.speed > MAX_SPEED * 0.08) {
      babr.hit = true;
      player.babrsHit = (player.babrsHit || 0) + 1;
      player.score = Math.max(0, player.score - 500);
      if (player.mode === 'ARCADE') {
        player.time = Math.max(1, player.time - 3);
      }
      player.speed = Math.max(MAX_SPEED * 0.2, player.speed * 0.72);
      player.screenShake = Math.max(player.screenShake || 0, 0.85);
      player.babrHitFlash = 1.3;
      emitSparks(player, 0, 8, '#ff9d2e');
      applyCollisionDamage(player, 0.75, callbacks);
      callbacks.onCrash?.(0.75);
    }
  }

  // Gear-linked RPM readout (0..1) — drops visibly & audibly on every AT/MT upshift!
  const rpmFloor = player.gearIndex === 1 ? 0 : prevTop * 0.56;
  const rpmSpan = Math.max(400, curTop - rpmFloor);
  const targetRpm = clamp(
    0.14 + ((player.speed - rpmFloor) / rpmSpan) * 0.86 + (player.nitroActive ? 0.05 : 0),
    0.10,
    1.0
  );
  player.rpm += (targetRpm - (player.rpm || 0.14)) * Math.min(1, dt * 15);
  void MT_LOW_MAX_RATIO;
  void MT_LOW_ACCEL_MULT;
  void MT_HIGH_ACCEL_MULT;
  void MT_HIGH_MIN_SPEED_RATIO;

  // Suspension bounce + subtle gear-shift nod
  const shake = player.offRoad ? 3.2 : phys.ice ? 0.95 : 0.45;
  player.bounce = (Math.random() - 0.5) * shake * Math.min(1, speedPct + 0.12) + (player.shiftKick || 0);

  // Car particles (tracks true exhaust side: left for Skoda Yeti, right for CR-V/Camry/Teana!)
  if (player.nitroActive && Math.random() < 0.9) {
    const baseExX = player.vehicleId === 'skoda_yeti_5l'
      ? -34
      : player.vehicleId === 'camry_xv50_us'
        ? 50
        : player.vehicleId === 'nissan_teana_j32'
          ? 48
          : 42;
    emitParticle(player, {
      x: baseExX - player.steerVisual * 9.5 + (Math.random() - 0.5) * 4,
      y: 2,
      vx: -player.steerVisual * 8 + (Math.random() - 0.5) * 14,
      vy: 14 + Math.random() * 18,
      life: 0.16 + Math.random() * 0.12,
      maxLife: 0.28,
      color: Math.random() < 0.45 ? '#7df9ff' : '#ff6bf2',
      size: Math.random() < 0.5 ? 2 : 3,
    });
  }
  if ((Math.abs(player.slipAngle || 0) > 0.18 || (powerDrifting && absCurve >= 0.45)) && speedPct > 0.26) {
    // Dual rear-tire smoke puffs for unmistakable OutRunners power-slide!
    for (const side of [-26, 26]) {
      emitParticle(player, {
        x: side + (Math.random() - 0.5) * 6,
        y: 3,
        vx: -player.driftAngle * 28 + (Math.random() - 0.5) * 16,
        vy: -10 - Math.random() * 16,
        life: 0.28 + Math.random() * 0.18,
        maxLife: 0.46,
        color: phys.ice ? '#d8f6ff' : (Math.random() < 0.25 ? '#9ff6ff' : '#ece8f0'),
        size: 3,
      });
    }
    if (Math.abs(player.driftAngle || 0) > 0.85 && Math.random() < 0.45) {
      emitSparks(player, Math.sign(player.driftAngle) * 26, 1, '#ffe066');
    }
  }
  if (player.offRoad && speedPct > 0.16 && Math.random() < 0.7) {
    const dustColor = biome.id === 'olkhon'
      ? '#e2c278'
      : biome.id === 'baikal_ice'
        ? '#d9f4ff'
        : biome.id === 'retrowave'
          ? '#ff4dd2'
          : '#c9b99b';
    emitParticle(player, {
      x: (Math.random() < 0.5 ? -19 : 19) + (Math.random() - 0.5) * 8,
      y: 4,
      vx: -player.steerVisual * 12 + (Math.random() - 0.5) * 28,
      vy: -14 - Math.random() * 20,
      life: 0.28 + Math.random() * 0.22,
      maxLife: 0.5,
      color: dustColor,
      size: 2 + Math.floor(Math.random() * 2),
    });
  } else if ((player.drifting || player.iceSliding) && speedPct > 0.28 && Math.random() < 0.55) {
    emitParticle(player, {
      x: (Math.random() < 0.5 ? -17 : 17) + (Math.random() - 0.5) * 5,
      y: 4,
      vx: -player.vx * 18 + (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 12,
      life: 0.22 + Math.random() * 0.16,
      maxLife: 0.38,
      color: phys.ice ? '#d8f6ff' : '#e6e0eb',
      size: 2,
    });
  }

  // Fork commit -> append next biome stage
  const forkResult = road.commitFork(player, player.mode);
  if (forkResult) {
    player.biomeId = forkResult.chosenBiome;
    player.stage = forkResult.stage;
    if (!player.visitedBiomes.includes(forkResult.chosenBiome)) {
      player.visitedBiomes.push(forkResult.chosenBiome);
    }
    if (player.mode === 'ARCADE') {
      player.time += CHECKPOINT_BONUS;
      const maxHp = player.maxHealth || 100;
      player.health = Math.min(maxHp, (player.health ?? maxHp) + Math.round(maxHp * 0.50));
    }
    player.score += 1000;
    player.checkpointFlash = 1.0;
    callbacks.onCheckpoint?.({ biomeId: forkResult.chosenBiome, stage: forkResult.stage });
  }

  // Finish / Time-out checks evaluated at playerCarZ
  const curCarSeg = road.findSegment(player.z + PLAYER_Z);
  if (player.mode === 'ARCADE') {
    player.time = Math.max(0, player.time - dt);
    if (curCarSeg && (curCarSeg.isFinish || curCarSeg.finishLine)) {
      player.finished = true;
      player.score += Math.floor(player.time * 120) + 5000;
      callbacks.onFinish?.(player);
    } else if (player.time <= 0) {
      player.gameOver = true;
      player.gameOverReason = 'time';
      callbacks.onGameOver?.(player);
    }
  } else {
    const maxZ = Math.max(0, road.getTrackLength() - PLAYER_Z - SEGMENT_LENGTH * 2);
    if (player.z > maxZ) player.z = maxZ;
  }
}
