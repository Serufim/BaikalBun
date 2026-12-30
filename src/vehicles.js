// Central vehicle catalog for BAIKAL RUN
// Single source of truth for metadata, plate text, drivetrain torque curves,
// balanced arcade physics multipliers, audio tone, and Title Menu stat bars.

export const DEFAULT_VEHICLE_ID = 'crv_re';

export const VEHICLE_IDS = ['crv_re', 'camry_xv50_us', 'nissan_teana_j32'];

export const VEHICLES = {
  crv_re: {
    id: 'crv_re',
    name: 'HONDA CR-V III',
    shortName: 'CR-V III',
    engineLabel: '2.4L i-VTEC • 5-AT',
    subtitle: 'HONDA CR-V III  •  2.4L 5-AT  •  DEEP BRONZE PEARL',
    colorName: 'Deep Bronze Pearl',
    accentColor: '#d99a6c',
    plateText: 'TULUPOFF',
    spriteKeyPrefix: 'crv',
    renderRefDenom: 234, // balanced 720p arcade size with aspectY: 1.16
    physics: {
      maxSpeedMult: 1.0,
      accelMult: 1.0,
      brakeMult: 1.0,
      gripMult: 1.0,
      offRoadLimitMult: 1.0,
      iceGripMult: 1.0,
      centrifugalMult: 1.0,
    },
    drivetrain: {
      displacementL: 2.4,
      peakTorqueNm: 220,
      peakPowerHp: 166,
      curbWeightKg: 1580,
      gearCount: 5,
      gearTopSpeedRatios: [0.24, 0.43, 0.64, 0.84, 1.0],
      gearAccelMultipliers: [1.46, 1.24, 1.06, 0.92, 0.78],
      shiftCutSec: 0.13,
      // 7 samples across rpmNorm 0..1 (1000..6800 rpm): K24Z4 i-VTEC mid-high surge
      torqueCurve: [0.66, 0.76, 0.88, 0.98, 1.05, 1.0, 0.88],
    },
    audio: {
      baseFreqMult: 1.0,
    },
    stats: {
      speed: 4,
      accel: 4,
      grip: 4,
      ice: 5,
    },
  },
  camry_xv50_us: {
    id: 'camry_xv50_us',
    name: 'TOYOTA CAMRY SE',
    shortName: 'CAMRY XV50',
    engineLabel: '2.5L 2AR-FE • 6-AT',
    subtitle: 'TOYOTA CAMRY XV50 SE  •  2.5L 6-AT  •  MAGNETIC GRAY',
    colorName: 'Magnetic Gray Metallic (1G3)',
    accentColor: '#9aa4b5',
    plateText: 'LEVIK',
    spriteKeyPrefix: 'camry',
    renderRefDenom: 232, // balanced 720p arcade size with aspectY: 1.11
    physics: {
      maxSpeedMult: 1.06,
      accelMult: 1.04,
      brakeMult: 1.06,
      gripMult: 1.08,
      offRoadLimitMult: 0.9,
      iceGripMult: 0.85,
      centrifugalMult: 0.92,
    },
    drivetrain: {
      displacementL: 2.5,
      peakTorqueNm: 230,
      peakPowerHp: 178,
      curbWeightKg: 1450,
      gearCount: 6,
      gearTopSpeedRatios: [0.21, 0.37, 0.53, 0.69, 0.85, 1.0],
      gearAccelMultipliers: [1.6, 1.36, 1.18, 1.04, 0.9, 0.78],
      shiftCutSec: 0.1,
      // 7 samples across rpmNorm 0..1: fatter 2.5L Dual VVT-i low-mid pull
      torqueCurve: [0.76, 0.88, 0.98, 1.04, 1.02, 0.95, 0.84],
    },
    audio: {
      baseFreqMult: 0.9,
    },
    stats: {
      speed: 5,
      accel: 5,
      grip: 5,
      ice: 3,
    },
  },
  nissan_teana_j32: {
    id: 'nissan_teana_j32',
    name: 'NISSAN TEANA 3.5',
    shortName: 'TEANA V6',
    engineLabel: '3.5L V6 VQ35DE • 6-AT',
    subtitle: 'NISSAN TEANA J32  •  3.5L V6  •  BRILLIANT SILVER',
    colorName: 'Brilliant Silver (K23)',
    accentColor: '#d0daea',
    plateText: 'DEPUTAT',
    spriteKeyPrefix: 'teana',
    renderRefDenom: 232, // balanced 720p arcade size with aspectY: 1.11
    physics: {
      maxSpeedMult: 1.12,
      accelMult: 1.1,
      brakeMult: 1.05,
      gripMult: 1.04,
      offRoadLimitMult: 0.88,
      iceGripMult: 0.82,
      centrifugalMult: 0.94,
    },
    drivetrain: {
      displacementL: 3.5,
      peakTorqueNm: 326,
      peakPowerHp: 249,
      curbWeightKg: 1560,
      gearCount: 6,
      gearTopSpeedRatios: [0.22, 0.38, 0.54, 0.7, 0.85, 1.0],
      gearAccelMultipliers: [1.66, 1.42, 1.24, 1.08, 0.94, 0.82],
      shiftCutSec: 0.09,
      // 7 samples across rpmNorm 0..1: smooth VQ35DE 3.5L V6 torque plateau
      torqueCurve: [0.8, 0.91, 1.0, 1.06, 1.05, 0.99, 0.9],
    },
    audio: {
      baseFreqMult: 0.82,
      v6Harmonic: true,
    },
    stats: {
      speed: 5,
      accel: 5,
      grip: 4,
      ice: 3,
    },
  },
};

const VEHICLE_ALIASES = {
  crv: 'crv_re',
  crv_re: 'crv_re',
  honda: 'crv_re',
  camry: 'camry_xv50_us',
  camry_xv50: 'camry_xv50_us',
  camry_xv50_us: 'camry_xv50_us',
  xv50: 'camry_xv50_us',
  teana: 'nissan_teana_j32',
  nissan: 'nissan_teana_j32',
  j32: 'nissan_teana_j32',
  deputat: 'nissan_teana_j32',
  nissan_teana_j32: 'nissan_teana_j32',
};

export function normalizeVehicleId(raw) {
  if (typeof raw !== 'string') return DEFAULT_VEHICLE_ID;
  const key = raw.trim().toLowerCase();
  return VEHICLE_ALIASES[key] || DEFAULT_VEHICLE_ID;
}

export function getVehicle(id) {
  const norm = normalizeVehicleId(id);
  return VEHICLES[norm] || VEHICLES[DEFAULT_VEHICLE_ID];
}

export function cycleVehicleId(currentId, dir = 1) {
  const norm = normalizeVehicleId(currentId);
  const idx = Math.max(0, VEHICLE_IDS.indexOf(norm));
  const step = dir < 0 ? -1 : 1;
  const next = (idx + step + VEHICLE_IDS.length) % VEHICLE_IDS.length;
  return VEHICLE_IDS[next];
}

export function sampleTorqueCurve(curve, rpmNorm) {
  if (!Array.isArray(curve) || curve.length === 0) return 1.0;
  if (curve.length === 1) return curve[0];
  const t = Math.max(0, Math.min(1, Number.isFinite(rpmNorm) ? rpmNorm : 0.5));
  const scaled = t * (curve.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(curve.length - 1, i0 + 1);
  const frac = scaled - i0;
  return curve[i0] + (curve[i1] - curve[i0]) * frac;
}
