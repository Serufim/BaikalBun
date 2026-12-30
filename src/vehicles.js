// Central vehicle catalog for BAIKAL RUN
// Single source of truth for metadata, plate text, drivetrain torque curves,
// balanced arcade physics multipliers, audio tone, and Title Menu stat bars.

export const DEFAULT_VEHICLE_ID = 'camry_xv50_us';

export const VEHICLE_IDS = ['camry_xv50_us', 'crv_re', 'nissan_teana_j32', 'skoda_yeti_5l'];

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
  skoda_yeti_5l: {
    id: 'skoda_yeti_5l',
    name: 'SKODA YETI 1.8',
    shortName: 'YETI 4x4',
    engineLabel: '1.8 TSI • 6-DSG • 4x4',
    subtitle: 'SKODA YETI 5L  •  1.8 TSI DSG 4x4  •  STORM BLUE',
    colorName: 'Storm Blue Metallic',
    accentColor: '#4fa8ff',
    plateText: 'K.Bear',
    spriteKeyPrefix: 'yeti',
    renderRefDenom: 234, // tall boxy SUV crossover proportions matching CR-V III
    physics: {
      maxSpeedMult: 1.07,
      accelMult: 1.08,
      brakeMult: 1.05,
      gripMult: 1.06,
      offRoadLimitMult: 1.08,
      iceGripMult: 1.12,
      centrifugalMult: 0.94,
    },
    drivetrain: {
      displacementL: 1.8,
      peakTorqueNm: 250,
      peakPowerHp: 152,
      curbWeightKg: 1545,
      gearCount: 6,
      gearTopSpeedRatios: [0.21, 0.37, 0.53, 0.69, 0.85, 1.0],
      gearAccelMultipliers: [1.62, 1.38, 1.20, 1.05, 0.92, 0.80],
      shiftCutSec: 0.06,
      // 7 samples across rpmNorm 0..1: flat EA888 1.8 TSI turbo torque plateau
      torqueCurve: [0.84, 0.98, 1.05, 1.05, 1.02, 0.95, 0.85],
    },
    audio: {
      baseFreqMult: 1.06,
    },
    stats: {
      speed: 4,
      accel: 5,
      grip: 5,
      ice: 5,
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
  yeti: 'skoda_yeti_5l',
  skoda: 'skoda_yeti_5l',
  skoda_yeti: 'skoda_yeti_5l',
  skoda_yeti_5l: 'skoda_yeti_5l',
  kbear: 'skoda_yeti_5l',
  'k.bear': 'skoda_yeti_5l',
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
