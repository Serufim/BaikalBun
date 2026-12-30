// Deep 4-wheel car physics simulation for BAIKAL RUN Free-Roam 3D Sandbox
// 240 Hz internal step (4 substeps per 60 Hz frame) with:
//   - Dynamic longitudinal & lateral weight transfer
//   - Pacejka-like nonlinear tire slip curve + Kamm's friction circle
//   - Real engine torque curves from src/vehicles.js, AT/MT & reverse gear
//   - Authentic AWD / FWD / RWD DRIFT drivetrains (toggleable live)
//   - Terrain slope gravity, washboard suspension, jump ramp airborne phase
//   - Per-wheel grip/slip/load telemetry for HUD, skidmarks, smoke & audio

import { getVehicle, normalizeVehicleId, sampleTorqueCurve } from '../vehicles.js';
import {
  SURFACES,
  getSpawnZone,
  getTerrainInfo,
  resolveWorldCollisions,
} from './worldMap.js';

const GRAVITY = 9.81;
const AIR_DENSITY = 1.225;
const SUBSTEPS = 4;

export const DRIVETRAIN_MODES = ['STOCK', 'RWD DRIFT', 'AWD'];

export const CAR_PHYSICS_PROFILES = {
  crv_re: {
    mass: 1580,
    inertiaY: 2750,
    wheelbase: 2.62,
    lf: 1.22,
    lr: 1.40,
    track: 1.56,
    cgHeight: 0.65,
    defaultDrivetrain: 'AWD',
    awdFrontSplit: 0.62, // Real Time 4WD shifts toward 50/50 under front slip
    springRate: 26,
    damperRate: 5.2,
    antiRoll: 0.42,
    wheelRadius: 0.355,
    gearRatios: [3.53, 2.04, 1.35, 0.98, 0.72],
    reverseRatio: -3.20,
    finalDrive: 4.50,
    maxBrakeForce: 13200,
    handbrakeForce: 9800,
    dragArea: 0.96,
    maxRpm: 6800,
    idleRpm: 850,
    upshiftRpm: 6200,
    downshiftRpm: 2400,
  },
  camry_xv50_us: {
    mass: 1450,
    inertiaY: 2520,
    wheelbase: 2.77,
    lf: 1.18,
    lr: 1.59,
    track: 1.58,
    cgHeight: 0.50,
    defaultDrivetrain: 'FWD',
    awdFrontSplit: 0.55,
    springRate: 36,
    damperRate: 6.4,
    antiRoll: 0.65,
    wheelRadius: 0.335,
    gearRatios: [3.30, 1.90, 1.42, 1.00, 0.71, 0.61],
    reverseRatio: -3.15,
    finalDrive: 3.63,
    maxBrakeForce: 14200,
    handbrakeForce: 11000,
    dragArea: 0.66,
    maxRpm: 6600,
    idleRpm: 800,
    upshiftRpm: 6050,
    downshiftRpm: 2300,
  },
  nissan_teana_j32: {
    mass: 1560,
    inertiaY: 2820,
    wheelbase: 2.78,
    lf: 1.20,
    lr: 1.58,
    track: 1.56,
    cgHeight: 0.52,
    defaultDrivetrain: 'FWD',
    awdFrontSplit: 0.52,
    springRate: 24,
    damperRate: 4.8,
    antiRoll: 0.38,
    wheelRadius: 0.340,
    gearRatios: [3.35, 1.96, 1.36, 1.00, 0.76, 0.63],
    reverseRatio: -3.10,
    finalDrive: 3.78,
    maxBrakeForce: 13800,
    handbrakeForce: 10500,
    dragArea: 0.68,
    maxRpm: 6800,
    idleRpm: 750,
    upshiftRpm: 6250,
    downshiftRpm: 2250,
  },
  skoda_yeti_5l: {
    mass: 1545,
    inertiaY: 2620,
    wheelbase: 2.58,
    lf: 1.18,
    lr: 1.40,
    track: 1.54,
    cgHeight: 0.62,
    defaultDrivetrain: 'AWD',
    awdFrontSplit: 0.55, // Haldex 4x4 torque transfer
    springRate: 29,
    damperRate: 5.8,
    antiRoll: 0.50,
    wheelRadius: 0.348,
    gearRatios: [3.46, 2.05, 1.38, 0.99, 0.77, 0.64],
    reverseRatio: -3.14,
    finalDrive: 4.12,
    maxBrakeForce: 14000,
    handbrakeForce: 10800,
    dragArea: 0.92,
    maxRpm: 6600,
    idleRpm: 800,
    upshiftRpm: 6150,
    downshiftRpm: 2200,
  },
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makeWheelState(label, isFront) {
  return {
    label,
    isFront,
    fz: 0,
    loadNorm: 0.25,
    slipRatio: 0,
    slipAngle: 0,
    slipMag: 0,
    gripColor: 'green', // 'green' | 'amber' | 'red' | 'cyan'
    compression: 0,
    spin: 0,
    omega: 0,
    locked: false,
    worldX: 0,
    worldY: 0,
    worldZ: 0,
    surface: 'ASPHALT',
  };
}

export function getEffectiveDrivetrain(vehicleId, overrideMode = 'STOCK') {
  if (overrideMode === 'RWD DRIFT') return 'RWD';
  if (overrideMode === 'AWD') return 'AWD';
  const prof = CAR_PHYSICS_PROFILES[normalizeVehicleId(vehicleId)] || CAR_PHYSICS_PROFILES.crv_re;
  return prof.defaultDrivetrain;
}

export function createCarState({
  vehicleId = 'crv_re',
  gearbox = 'AT',
  zone = 'plaza',
  drivetrainMode = 'STOCK',
} = {}) {
  const normId = normalizeVehicleId(vehicleId);
  const spawn = getSpawnZone(zone);
  const terrain = getTerrainInfo(spawn.x, spawn.z);

  return {
    vehicleId: normId,
    gearbox: gearbox === 'MT' ? 'MT' : 'AT',
    drivetrainMode: DRIVETRAIN_MODES.includes(drivetrainMode) ? drivetrainMode : 'STOCK',
    activeDrivetrain: getEffectiveDrivetrain(normId, drivetrainMode),

    // World kinematics
    x: spawn.x,
    y: terrain.height,
    z: spawn.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: spawn.yaw,
    yawRate: 0,
    airborne: false,
    airTime: 0,
    lastGroundHeight: terrain.height,
    terrainNormal: { ...terrain.normal },
    surface: terrain.surface,
    zone: terrain.zone,

    // Controls & steering
    steerAngle: 0,
    throttle: 0,
    brake: 0,
    handbrake: 0,
    brakingLights: false,

    // Filtered body accelerations (m/s^2) in car frame
    ax: 0,
    ay: 0,
    gLong: 0,
    gLat: 0,
    vFwd: 0,
    vRight: 0,
    speedMs: 0,
    speedKmh: 0,
    slipAngleDeg: 0,

    // Engine, gearbox & nitro
    gear: 1,
    rpm: 850,
    rpmNorm: 0,
    shiftTimer: 0,
    shiftCooldown: 0,
    nitro: 100,
    nitroActive: false,

    // Suspension & body visual attitude
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    heave: 0,
    heaveVel: 0,
    prevTerrainHeight: terrain.height,

    // Telemetry & FX
    wheels: [
      makeWheelState('FL', true),
      makeWheelState('FR', true),
      makeWheelState('RL', false),
      makeWheelState('RR', false),
    ],
    tireHeat: 0,
    hbReleaseBlend: 0,
    drifting: false,
    impactFlash: 0,
  };
}

export function resetCarToZone(state, zoneId) {
  const spawn = getSpawnZone(zoneId);
  const terrain = getTerrainInfo(spawn.x, spawn.z);
  state.x = spawn.x;
  state.y = terrain.height;
  state.z = spawn.z;
  state.vx = 0;
  state.vy = 0;
  state.vz = 0;
  state.yaw = spawn.yaw;
  state.yawRate = 0;
  state.airborne = false;
  state.airTime = 0;
  state.lastGroundHeight = terrain.height;
  state.prevTerrainHeight = terrain.height;
  state.terrainNormal = { ...terrain.normal };
  state.surface = terrain.surface;
  state.zone = terrain.zone;
  state.steerAngle = 0;
  state.ax = 0;
  state.ay = 0;
  state.gLong = 0;
  state.gLat = 0;
  state.vFwd = 0;
  state.vRight = 0;
  state.speedMs = 0;
  state.speedKmh = 0;
  state.slipAngleDeg = 0;
  state.gear = 1;
  state.rpm = 850;
  state.rpmNorm = 0;
  state.shiftTimer = 0;
  state.shiftCooldown = 0;
  state.pitch = 0;
  state.pitchVel = 0;
  state.roll = 0;
  state.rollVel = 0;
  state.heave = 0;
  state.heaveVel = 0;
  state.nitroActive = false;
  state.hbReleaseBlend = 0;
  state.drifting = false;
  for (const w of state.wheels) {
    w.fz = 0;
    w.slipRatio = 0;
    w.slipAngle = 0;
    w.slipMag = 0;
    w.gripColor = 'green';
    w.compression = 0;
    w.omega = 0;
    w.locked = false;
  }
}

export function stepCarPhysics(state, input, cones, dt, callbacks = {}) {
  const safeDt = clamp(Number.isFinite(dt) ? dt : 1 / 60, 0.001, 0.05);
  const subDt = safeDt / SUBSTEPS;

  const vehicle = getVehicle(state.vehicleId);
  const prof = CAR_PHYSICS_PROFILES[vehicle.id] || CAR_PHYSICS_PROFILES.crv_re;
  const drivetrain = getEffectiveDrivetrain(vehicle.id, state.drivetrainMode);
  state.activeDrivetrain = drivetrain;
  const isDriftTune = state.drivetrainMode === 'RWD DRIFT';

  // Read driver inputs
  const rawSteer = clamp(Number.isFinite(input.steer) ? input.steer : 0, -1, 1);
  const gasKey = Boolean(input.up);
  const brakeKey = Boolean(input.down);
  const handbrakeKey = Boolean(input.drift);
  const nitroReq = Boolean(input.nitro) && state.nitro > 4;

  // One-shot manual shifts
  if (state.gearbox === 'MT') {
    if (input.shiftUp && state.gear < prof.gearRatios.length) {
      state.gear = state.gear === -1 ? 1 : state.gear + 1;
      state.shiftTimer = vehicle.drivetrain.shiftCutSec;
      if (callbacks.onShift) callbacks.onShift();
    } else if (input.shiftDown && state.gear > -1) {
      if (state.gear === 1) {
        if (Math.abs(state.vFwd) < 4.5) {
          state.gear = -1;
          state.shiftTimer = vehicle.drivetrain.shiftCutSec;
          if (callbacks.onShift) callbacks.onShift();
        }
      } else {
        state.gear -= 1;
        state.shiftTimer = vehicle.drivetrain.shiftCutSec;
        if (callbacks.onShift) callbacks.onShift();
      }
    }
  }

  // Smooth steering rack with speed-sensitive max lock & true counter-steer self-align
  const absSpeed = Math.hypot(state.vx, state.vz);
  const maxLockBase = isDriftTune ? 0.74 : 0.62; // ~42° drift / ~35.5° street
  const maxLock = maxLockBase * (1 - 0.66 * clamp(absSpeed / 46, 0, 1)) + 0.14 * clamp(absSpeed / 46, 0, 1);
  let targetSteer = -rawSteer * maxLock; // left key (steer < 0) -> positive delta (CCW)
  // Correct counter-steer direction: sliding right (vRight > 0) -> turn right (delta < 0)
  const slipAngleRad = state.vFwd > 1.0 ? Math.atan2(state.vRight, Math.max(state.vFwd, 1.5)) : 0;
  if (Math.abs(rawSteer) < 0.05 && state.vFwd > 2.5) {
    targetSteer = clamp(-slipAngleRad * 0.65, -maxLock * 0.85, maxLock * 0.85);
  }
  const counterSteering = Math.abs(rawSteer) > 0.05 && Math.sign(targetSteer) === -Math.sign(state.vRight);
  const rackRate = (counterSteering || !handbrakeKey) && Math.abs(state.slipAngleDeg) > 10
    ? 10.5
    : Math.abs(rawSteer) > 0.05
      ? 6.4
      : 9.0;
  state.steerAngle += clamp(targetSteer - state.steerAngle, -rackRate * safeDt, rackRate * safeDt);

  // Smooth handbrake rear-grip release blend (~0.14s) so letting go of Space catches cleanly
  if (handbrakeKey) {
    state.hbReleaseBlend = 1.0;
  } else {
    state.hbReleaseBlend = Math.max(0, (state.hbReleaseBlend || 0) - safeDt / 0.14);
  }

  // Nitro consumption & recharge (recharges steadily + bonus when drifting!)
  const driftingNow = Math.abs(state.slipAngleDeg) > 13 && absSpeed > 6.5 && !state.airborne;
  state.nitroActive = nitroReq && (gasKey || state.vFwd > 2) && state.gear >= 1;
  if (state.nitroActive) {
    state.nitro = Math.max(0, state.nitro - 26 * safeDt);
  } else {
    state.nitro = Math.min(100, state.nitro + (driftingNow ? 18 : 5.5) * safeDt);
  }

  if (state.shiftTimer > 0) state.shiftTimer = Math.max(0, state.shiftTimer - safeDt);
  if (state.shiftCooldown > 0) state.shiftCooldown = Math.max(0, state.shiftCooldown - safeDt);
  if (state.impactFlash > 0) state.impactFlash = Math.max(0, state.impactFlash - safeDt * 3);

  // Determine throttle/brake vs reverse mode seamlessly
  let throttle = 0;
  let brake = 0;
  if (state.gearbox === 'AT') {
    if (state.gear === -1) {
      if (brakeKey) {
        throttle = 0.72; // reverse throttle
      } else if (gasKey) {
        brake = 1.0;
        if (state.vFwd > -1.2) {
          state.gear = 1;
          state.shiftTimer = 0.1;
          if (callbacks.onShift) callbacks.onShift();
        }
      }
    } else {
      throttle = gasKey ? 1.0 : 0.0;
      brake = brakeKey ? 1.0 : 0.0;
      if (brakeKey && !gasKey && state.vFwd < 0.75 && absSpeed < 1.35) {
        state.gear = -1;
        state.shiftTimer = 0.1;
        if (callbacks.onShift) callbacks.onShift();
      }
    }
  } else {
    if (state.gear === -1) {
      throttle = gasKey ? 0.78 : 0.0;
      brake = brakeKey ? 1.0 : 0.0;
    } else {
      throttle = gasKey ? 1.0 : 0.0;
      brake = brakeKey ? 1.0 : 0.0;
    }
  }

  state.throttle = throttle;
  state.brake = brake;
  state.handbrake = handbrakeKey ? 1.0 : 0.0;
  state.brakingLights = brake > 0.1 || (state.gear === -1 && brakeKey);

  const halfT = prof.track * 0.5;
  const wheelCoords = [
    { wx: -halfT, wz: prof.lf },  // FL
    { wx:  halfT, wz: prof.lf },  // FR
    { wx: -halfT, wz: -prof.lr }, // RL
    { wx:  halfT, wz: -prof.lr }, // RR
  ];

  const staticFrontAxle = prof.mass * GRAVITY * (prof.lr / prof.wheelbase);
  const staticRearAxle = prof.mass * GRAVITY * (prof.lf / prof.wheelbase);
  let frameMaxImpact = 0;

  for (let s = 0; s < SUBSTEPS; s++) {
    const sinY = Math.sin(state.yaw);
    const cosY = Math.cos(state.yaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    const vFwd = state.vx * fwdX + state.vz * fwdZ;
    const vRight = state.vx * rightX + state.vz * rightZ;
    state.vFwd = vFwd;
    state.vRight = vRight;

    const terrain = getTerrainInfo(state.x, state.z);
    state.terrainNormal = terrain.normal;
    state.surface = terrain.surface;
    state.zone = terrain.zone;
    const surfSpec = SURFACES[terrain.surface] || SURFACES.ASPHALT;

    // Wheel world positions
    for (let i = 0; i < 4; i++) {
      const wc = wheelCoords[i];
      state.wheels[i].worldX = state.x + rightX * wc.wx + fwdX * wc.wz;
      state.wheels[i].worldZ = state.z + rightZ * wc.wx + fwdZ * wc.wz;
      state.wheels[i].worldY = state.y;
    }

    // Dynamic weight transfer (using filtered car-frame accelerations)
    const dWLong = prof.mass * clamp(state.ax, -14, 14) * (prof.cgHeight / prof.wheelbase);
    const dWLatTotal = prof.mass * clamp(state.ay, -14, 14) * (prof.cgHeight / prof.track);
    const rollFrontShare = 0.50 + prof.antiRoll * 0.14;
    const dWLatF = dWLatTotal * rollFrontShare;
    const dWLatR = dWLatTotal * (1 - rollFrontShare);

    const fzFrontAxle = staticFrontAxle - dWLong;
    const fzRearAxle = staticRearAxle + dWLong;
    const minFz = 0.08 * prof.mass * GRAVITY * 0.25;
    const maxFz = 0.72 * prof.mass * GRAVITY;

    const wheelFz = state.airborne
      ? [0, 0, 0, 0]
      : [
          clamp(fzFrontAxle * 0.5 + dWLatF, minFz, maxFz),
          clamp(fzFrontAxle * 0.5 - dWLatF, minFz, maxFz),
          clamp(fzRearAxle * 0.5 + dWLatR, minFz, maxFz),
          clamp(fzRearAxle * 0.5 - dWLatR, minFz, maxFz),
        ];

    // Gearbox ratio & RPM computation
    const gearRatio = state.gear === -1
      ? prof.reverseRatio
      : prof.gearRatios[clamp(state.gear - 1, 0, prof.gearRatios.length - 1)];
    const wheelOmegaAvg = (state.gear === -1 ? Math.abs(vFwd) : Math.max(0, vFwd)) / prof.wheelRadius;
    const driveRatio = Math.abs(gearRatio * prof.finalDrive);
    const coupledRpm = (wheelOmegaAvg * driveRatio * 60) / (Math.PI * 2);
    const launchSlipRpm = prof.idleRpm + throttle * 2300;
    const targetRpm = clamp(
      Math.max(prof.idleRpm, coupledRpm * 0.96 + (state.shiftTimer > 0 ? -400 : 0), launchSlipRpm * (1 - clamp(Math.abs(vFwd) / 7, 0, 1))),
      prof.idleRpm,
      prof.maxRpm
    );
    state.rpm += (targetRpm - state.rpm) * clamp(subDt * 18, 0, 1);
    state.rpmNorm = clamp((state.rpm - prof.idleRpm) / (prof.maxRpm - prof.idleRpm), 0, 1);

    // AT automatic upshift / downshift
    if (state.gearbox === 'AT' && state.gear >= 1 && state.shiftCooldown <= 0 && !state.airborne) {
      if (state.rpm >= prof.upshiftRpm && state.gear < prof.gearRatios.length && throttle > 0.15) {
        state.gear += 1;
        state.shiftTimer = vehicle.drivetrain.shiftCutSec;
        state.shiftCooldown = 0.28;
        if (callbacks.onShift) callbacks.onShift();
      } else if (state.rpm <= prof.downshiftRpm && state.gear > 1) {
        state.gear -= 1;
        state.shiftTimer = vehicle.drivetrain.shiftCutSec * 0.8;
        state.shiftCooldown = 0.26;
        if (callbacks.onShift) callbacks.onShift();
      } else if (throttle > 0.9 && state.rpm < prof.maxRpm * 0.52 && state.gear > 1 && vFwd > 5) {
        // Kickdown
        state.gear -= 1;
        state.shiftTimer = vehicle.drivetrain.shiftCutSec * 0.85;
        state.shiftCooldown = 0.35;
        if (callbacks.onShift) callbacks.onShift();
      }
    }

    // Engine torque output (real Nm * torque curve * gear * finalDrive / wheelRadius)
    const revCut = state.rpm >= prof.maxRpm * 0.992 ? 0.25 : 1.0;
    const shiftCut = state.shiftTimer > 0 ? 0.25 : 1.0;
    const nitroMult = state.nitroActive ? 1.55 : 1.0;
    const tCurve = sampleTorqueCurve(vehicle.drivetrain.torqueCurve, state.rpmNorm);
    const engineTorque = vehicle.drivetrain.peakTorqueNm * tCurve * throttle * revCut * shiftCut * nitroMult;
    const wheelDriveTotalForce = (engineTorque * gearRatio * prof.finalDrive * 0.90) / prof.wheelRadius;

    // Torque split across the 4 wheels based on drivetrain
    let frontSplit = 0.0;
    let rearSplit = 0.0;
    if (drivetrain === 'FWD') {
      frontSplit = 1.0;
      rearSplit = 0.0;
    } else if (drivetrain === 'RWD') {
      frontSplit = 0.0;
      rearSplit = 1.0;
    } else {
      // AWD: Honda Real Time 4WD style dynamic transfer when front slips
      const prevFrontSlip = Math.max(state.wheels[0].slipMag, state.wheels[1].slipMag);
      frontSplit = clamp(prof.awdFrontSplit - prevFrontSlip * 0.14, 0.45, 0.65);
      rearSplit = 1.0 - frontSplit;
    }

    let sumCarFwd = 0;
    let sumCarRight = 0;
    let sumTorqueY = 0;

    // Slight tire heat softens peak grip slightly during prolonged full-lock slides
    const muHeatMult = 1.0 - clamp(state.tireHeat * 0.09, 0, 0.12);
    let maxSlipThisStep = 0;

    for (let i = 0; i < 4; i++) {
      const w = state.wheels[i];
      const wc = wheelCoords[i];
      const isFront = i < 2;
      const fz = wheelFz[i];
      w.fz = fz;
      w.loadNorm = clamp(fz / (prof.mass * GRAVITY * 0.48), 0, 1);
      w.surface = terrain.surface;

      if (state.airborne || fz <= 0) {
        w.slipRatio = 0;
        w.slipAngle = 0;
        w.slipMag = 0;
        w.gripColor = 'green';
        w.locked = false;
        w.spin += (vFwd / prof.wheelRadius) * subDt;
        continue;
      }

      // Per-wheel grip & Pacejka parameters
      const wSurf = getSurfaceAtWheel(w.worldX, w.worldZ, surfSpec);
      w.surface = wSurf.id;
      const mu = wSurf.mu * muHeatMult * (isDriftTune && !isFront ? 0.90 : 1.0);

      // Local wheel ground velocity in car frame (exact verified signs)
      const vLocalFwd = vFwd + state.yawRate * wc.wx;
      const vLocalRight = vRight - state.yawRate * wc.wz;

      const delta = isFront ? state.steerAngle : 0;
      const cosD = Math.cos(delta);
      const sinD = Math.sin(delta);

      // Rotate velocity into wheel frame
      const vWheelFwd = vLocalFwd * cosD - vLocalRight * sinD;
      const vWheelLat = vLocalFwd * sinD + vLocalRight * cosD;

      // Wheel longitudinal forces: drive + service brake + engine braking + handbrake
      const driveShare = isFront ? frontSplit * 0.5 : rearSplit * 0.5;
      let fDrive = wheelDriveTotalForce * driveShare;
      // Add subtle rear LSD feel in RWD DRIFT / AWD so both rear tires pull smoothly
      if (!isFront && (drivetrain === 'RWD' || drivetrain === 'AWD') && throttle > 0.2) {
        fDrive *= isDriftTune ? 1.12 : 1.02;
      }

      const brakeBias = isFront ? 0.62 : 0.38;
      let fBrake = 0;
      const speedSign = Math.abs(vWheelFwd) > 0.15 ? Math.sign(vWheelFwd) : 0;
      if (brake > 0.01 && state.gear !== -1) {
        fBrake -= prof.maxBrakeForce * brake * brakeBias * speedSign;
      } else if (brake > 0.01 && state.gear === -1) {
        fBrake -= prof.maxBrakeForce * brake * brakeBias * speedSign;
      } else if (throttle < 0.05 && Math.abs(vWheelFwd) > 0.5) {
        // Gentle engine braking
        fBrake -= 240 * driveShare * 2 * speedSign;
      }

      const handbrakeLocked = !isFront && handbrakeKey;
      w.locked = handbrakeLocked;
      if (handbrakeLocked) {
        fDrive = 0;
        fBrake -= prof.handbrakeForce * speedSign;
      }

      // Arcade electronic Traction Control (TCS):
      // Keeps FWD/AWD street cars (especially Teana 3.5 V6) planted with crisp steering
      // and zero endless straight-line burnouts, while RWD DRIFT stays playfully loose.
      const longCap = fz * mu * 1.18;
      const tcsLimit = isDriftTune && !isFront
        ? longCap * 1.24
        : longCap * (state.nitroActive ? 1.08 : 0.94);
      if (!handbrakeLocked && Math.abs(fDrive) > tcsLimit) {
        fDrive = Math.sign(fDrive) * tcsLimit;
      }

      let fLongRaw = fDrive + fBrake;

      // Low-speed standstill hold (zero jitter!)
      if (absSpeed < 1.1 && throttle < 0.05 && (brake > 0.05 || handbrakeKey || Math.abs(terrain.normal.x) + Math.abs(terrain.normal.z) < 0.08)) {
        fLongRaw -= vWheelFwd * prof.mass * 2.2;
      }

      // Rolling resistance
      fLongRaw -= vWheelFwd * fz * wSurf.rollDrag * 0.24;

      // Forgiving monotonic-plateau Pacejka-like lateral force curve (no snap-spin cliff!)
      const vSafe = Math.max(Math.abs(vWheelFwd), 1.8);
      const alpha = Math.atan2(vWheelLat, vSafe);
      const B = wSurf.id === 'ICE'
        ? 3.8
        : wSurf.id === 'GRAVEL'
          ? 5.2
          : isFront
            ? 7.6
            : (isDriftTune ? 6.2 : 7.8);
      const C = 1.06;
      const rearHbGrip = 1.0 - (isFront ? 0 : 0.64 * (state.hbReleaseBlend || 0));
      const lateralGripFactor = handbrakeLocked ? 0.36 : rearHbGrip;
      // Smooth fade at very low speed so parked car doesn't buzz
      const lowSpeedScale = clamp(Math.hypot(vWheelFwd, vWheelLat) / 1.4, 0, 1);
      const fLatPacejka = -fz * mu * 1.22 * lateralGripFactor * Math.sin(C * Math.atan(B * alpha)) * lowSpeedScale;
      const fLatDamp = -vWheelLat * prof.mass * 1.6 * (1 - lowSpeedScale) * lateralGripFactor;
      const fLatRaw = fLatPacejka + fLatDamp;

      // Soft elliptic Kamm friction circle (reserves steering bite under full throttle)
      const maxLong = Math.max(120, longCap);
      const maxLat = Math.max(120, fz * mu * 1.24 * lateralGripFactor);
      const ellip = Math.hypot(fLongRaw / maxLong, fLatRaw / maxLat);
      let fLong = fLongRaw;
      let fLat = fLatRaw;
      if (ellip > 1.0) {
        const scale = 1.0 / ellip;
        fLong *= scale;
        fLat = handbrakeLocked
          ? fLatRaw * scale
          : Math.sign(fLatRaw) * Math.max(Math.abs(fLatRaw * scale), Math.abs(fLatRaw) * 0.58);
      }

      // Clean post-TCS slip ratio & magnitude for HUD, smoke & skidmarks
      let slipRatio = 0;
      if (handbrakeLocked && Math.abs(vWheelFwd) > 0.6) {
        slipRatio = -1.0;
      } else if (Math.abs(fLongRaw) > maxLong * 0.98) {
        slipRatio = clamp((fLongRaw - Math.sign(fLongRaw) * maxLong * 0.90) / (maxLong * 0.8), -1.2, 1.2);
      } else {
        slipRatio = clamp(fLong / (maxLong * 4.5), -0.22, 0.22);
      }

      const latSlipNorm = Math.abs(alpha) / 0.34;
      const longSlipNorm = Math.abs(slipRatio) * 1.1;
      const slipMag = clamp(Math.max(latSlipNorm, longSlipNorm, handbrakeLocked && absSpeed > 2 ? 1.08 : 0), 0, 1.6);
      w.slipRatio = slipRatio;
      w.slipAngle = alpha;
      w.slipMag = slipMag;
      maxSlipThisStep = Math.max(maxSlipThisStep, slipMag);

      if (handbrakeLocked && absSpeed > 1.2) w.gripColor = 'cyan';
      else if (slipMag > 0.78) w.gripColor = 'red';
      else if (slipMag > 0.42) w.gripColor = 'amber';
      else w.gripColor = 'green';

      // Wheel angular spin visual
      if (handbrakeLocked) {
        w.omega *= 0.2;
      } else {
        const wheelSpinExtra = slipRatio > 0.32 ? slipRatio * 18 : 0;
        w.omega = vWheelFwd / prof.wheelRadius + wheelSpinExtra;
      }
      w.spin += w.omega * subDt;

      // Transform wheel force back to car frame
      const fCarFwd = fLong * cosD + fLat * sinD;
      const fCarRight = -fLong * sinD + fLat * cosD;

      sumCarFwd += fCarFwd;
      sumCarRight += fCarRight;
      sumTorqueY += wc.wx * fCarFwd - wc.wz * fCarRight;
    }

    // Tire heat accumulates under heavy slip and cools otherwise
    state.tireHeat = clamp(state.tireHeat + (maxSlipThisStep > 0.55 ? 0.5 : -0.38) * subDt, 0, 1.5);

    // Aerodynamic drag
    const aeroDrag = 0.5 * AIR_DENSITY * prof.dragArea * absSpeed;
    const fAeroX = -state.vx * aeroDrag;
    const fAeroZ = -state.vz * aeroDrag;

    // Terrain slope gravity projected into horizontal plane
    const gSlopeX = -terrain.normal.x * prof.mass * GRAVITY * 0.92;
    const gSlopeZ = -terrain.normal.z * prof.mass * GRAVITY * 0.92;

    // World forces
    const fWorldX = fwdX * sumCarFwd + rightX * sumCarRight + fAeroX + gSlopeX;
    const fWorldZ = fwdZ * sumCarFwd + rightZ * sumCarRight + fAeroZ + gSlopeZ;

    const accWorldX = fWorldX / prof.mass;
    const accWorldZ = fWorldZ / prof.mass;

    // Filter car-frame accelerations for weight transfer & G-force meter
    const instAx = accWorldX * fwdX + accWorldZ * fwdZ;
    const instAy = accWorldX * rightX + accWorldZ * rightZ;
    state.ax += (instAx - state.ax) * clamp(subDt * 14, 0, 1);
    state.ay += (instAy - state.ay) * clamp(subDt * 14, 0, 1);

    // Integrate linear velocity & yaw angular velocity with arcade drift recovery & spin cushion
    state.vx += accWorldX * subDt;
    state.vz += accWorldZ * subDt;

    const slipDegNow = absSpeed > 1.5
      ? (Math.atan2(vRight, Math.max(Math.abs(vFwd), 0.8)) * 180) / Math.PI
      : 0;
    const absSlipDeg = Math.abs(slipDegNow);
    const steeringIntoSlide = Math.abs(rawSteer) > 0.15 && Math.sign(rawSteer) === Math.sign(vRight);

    // Base yaw damping keeps cars playful during handbrake slides and planted otherwise
    let yawDamp = absSpeed < 1.5
      ? 6.5
      : handbrakeKey
        ? 0.95
        : (isDriftTune ? 1.55 : 2.65);

    let assistTorqueY = 0;
    if (!state.airborne && absSpeed > 2.2) {
      // Active spin-recovery assist: releasing Space & steering (or counter-steering) catches smoothly
      if (!handbrakeKey && absSlipDeg > 7 && !steeringIntoSlide) {
        const surfCatch = surfSpec.id === 'ICE' ? 0.55 : surfSpec.id === 'GRAVEL' ? 0.78 : 1.0;
        const recoverRate = (isDriftTune ? 2.4 : 4.2) * surfCatch;
        const catchFactor = Math.exp(-recoverRate * subDt);
        const newVRight = vRight * catchFactor;
        const dvRight = newVRight - vRight;
        state.vx += rightX * dvRight;
        state.vz += rightZ * dvRight;
        // Align yaw cleanly toward travel direction without sudden snap
        yawDamp += (isDriftTune ? 3.0 : 5.2) * surfCatch;
        assistTorqueY += -Math.sign(vRight) * clamp(absSlipDeg / 30, 0, 1) * prof.inertiaY * (isDriftTune ? 1.6 : 2.8) * surfCatch;
      }

      // Max drift angle cushion: holds a stylish powerslide instead of spinning 180° backwards
      const maxDriftDeg = isDriftTune ? 50 : 40;
      if (absSlipDeg > maxDriftDeg && vFwd > 1.0) {
        const excess = absSlipDeg - maxDriftDeg;
        assistTorqueY += -Math.sign(vRight) * excess * prof.inertiaY * 0.32;
        yawDamp += 3.5;
      }
    }

    state.yawRate += ((sumTorqueY + assistTorqueY) / prof.inertiaY - state.yawRate * yawDamp) * subDt;
    state.yawRate = clamp(state.yawRate, -2.6, 2.6);

    // Standstill dead-zone clamp (guarantees speed < 0.01 m/s when parked on flat ground)
    const newSpeed = Math.hypot(state.vx, state.vz);
    const slopeMag = Math.abs(terrain.normal.x) + Math.abs(terrain.normal.z);
    if (newSpeed < 0.08 && throttle < 0.05 && slopeMag < 0.06 && !state.airborne) {
      state.vx = 0;
      state.vz = 0;
      state.yawRate = 0;
    }

    // Integrate position & heading
    const prevTerrainH = state.lastGroundHeight;
    state.x += state.vx * subDt;
    state.z += state.vz * subDt;
    state.yaw += state.yawRate * subDt;

    // Vertical terrain following + jump ramp launch & airborne phase
    const nextTerrain = getTerrainInfo(state.x, state.z);
    const nextH = nextTerrain.height;
    const terrainVelY = (nextH - prevTerrainH) / subDt;

    if (!state.airborne) {
      // Launch if climbing steep ramp fast and terrain suddenly drops away underneath
      if (state.vy > 2.8 && terrainVelY < state.vy - 3.6) {
        state.airborne = true;
        state.airTime = 0;
      } else {
        // Track terrain surface smoothly while clamping upward spike
        const clampedVy = clamp(terrainVelY, -16, 18);
        state.vy += (clampedVy - state.vy) * clamp(subDt * 24, 0, 1);
        state.y = nextH;
      }
    }

    if (state.airborne) {
      state.airTime += subDt;
      state.vy -= GRAVITY * subDt;
      state.y += state.vy * subDt;
      if (state.y <= nextH) {
        const impactVy = Math.abs(state.vy);
        state.y = nextH;
        state.vy = 0;
        state.airborne = false;
        // Landing suspension compression impulse!
        state.heaveVel -= clamp(impactVy * 0.24, 0.2, 2.2);
        state.pitchVel += (Math.random() - 0.5) * 0.15;
        if (impactVy > 2.4 && callbacks.onCrash) {
          callbacks.onCrash(impactVy * 0.4);
        }
      }
    }
    state.lastGroundHeight = nextH;

    // Resolve static buildings, monuments, world boundary & dynamic cones
    const impact = resolveWorldCollisions(state, cones, subDt);
    if (impact > frameMaxImpact) frameMaxImpact = impact;

    // Suspension pitch, roll & heave spring-damper simulation
    const targetPitch = state.airborne
      ? clamp(state.vy * 0.025, -0.18, 0.22)
      : clamp(state.ax * 0.0115 * (32 / prof.springRate), -0.095, 0.095); // + = nose up squat
    const targetRoll = state.airborne
      ? 0
      : clamp(-state.ay * 0.0125 * (32 / prof.springRate) * (1.25 - prof.antiRoll * 0.55), -0.13, 0.13);

    const kSusp = prof.springRate * 1.4;
    const cSusp = prof.damperRate * 1.45;
    state.pitchVel += ((targetPitch - state.pitch) * kSusp - state.pitchVel * cSusp) * subDt;
    state.pitch = clamp(state.pitch + state.pitchVel * subDt, -0.22, 0.24);

    state.rollVel += ((targetRoll - state.roll) * kSusp - state.rollVel * cSusp) * subDt;
    state.roll = clamp(state.roll + state.rollVel * subDt, -0.18, 0.18);

    // Washboard / bump vertical impulse into chassis heave
    const bumpDelta = nextH - state.prevTerrainHeight;
    if (!state.airborne && Math.abs(bumpDelta) > 0.005) {
      state.heaveVel += clamp(-bumpDelta * 1.6, -1.8, 1.8);
    }
    state.prevTerrainHeight = nextH;

    state.heaveVel += (-state.heave * kSusp * 1.5 - state.heaveVel * cSusp * 1.2) * subDt;
    state.heave = clamp(state.heave + state.heaveVel * subDt, -0.16, 0.14);

    // Per-wheel visual vertical compression (-0.10 droop .. +0.16 bump)
    const lfPitch = prof.lf * state.pitch;
    const lrPitch = prof.lr * state.pitch;
    const halfRoll = halfT * state.roll;
    state.wheels[0].compression = clamp(-state.heave - lfPitch + halfRoll, -0.12, 0.16);
    state.wheels[1].compression = clamp(-state.heave - lfPitch - halfRoll, -0.12, 0.16);
    state.wheels[2].compression = clamp(-state.heave + lrPitch + halfRoll, -0.12, 0.16);
    state.wheels[3].compression = clamp(-state.heave + lrPitch - halfRoll, -0.12, 0.16);
  }

  // Cap maximum speed under nitro across all vehicles at 322 km/h
  const MAX_SPEED_MS_322 = 322 / 3.6;
  const planarSpeed = Math.hypot(state.vx, state.vz);
  if (planarSpeed > MAX_SPEED_MS_322) {
    const capScale = MAX_SPEED_MS_322 / planarSpeed;
    state.vx *= capScale;
    state.vz *= capScale;
  }

  // Final derived HUD telemetry values
  const sinY = Math.sin(state.yaw);
  const cosY = Math.cos(state.yaw);
  state.vFwd = state.vx * (-sinY) + state.vz * (-cosY);
  state.vRight = state.vx * cosY + state.vz * (-sinY);
  state.speedMs = Math.hypot(state.vx, state.vz);
  state.speedKmh = state.speedMs * 3.6;
  state.gLong = state.ax / GRAVITY;
  state.gLat = state.ay / GRAVITY;
  state.slipAngleDeg = state.speedMs > 1.2
    ? (Math.atan2(state.vRight, Math.max(Math.abs(state.vFwd), 0.6)) * 180) / Math.PI
    : 0;
  state.drifting = !state.airborne && state.speedMs > 5.0 && (Math.abs(state.slipAngleDeg) > 12 || state.handbrake > 0.5);

  if (frameMaxImpact > 3.2) {
    state.impactFlash = 1.0;
    if (callbacks.onCrash) callbacks.onCrash(frameMaxImpact);
  }
}

function getSurfaceAtWheel(x, z, fallback) {
  const info = getTerrainInfo(x, z);
  return SURFACES[info.surface] || fallback;
}
