export const INTERNAL_WIDTH = 1280;
export const INTERNAL_HEIGHT = 720;

export const STEP = 1 / 60;

// Pseudo-3D Road & Camera constants
export const ROAD_WIDTH = 2000;
export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const LANES = 3;
export const DRAW_DISTANCE = 280;
export const FIELD_OF_VIEW = 100;
export const CAMERA_HEIGHT = 1050;
export const CAMERA_DEPTH = 1 / Math.tan((FIELD_OF_VIEW / 2) * Math.PI / 180);
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const FOG_DENSITY = 4.2;

// Gameplay timing
export const INITIAL_TIME = 175;
export const CHECKPOINT_BONUS = 150;
export const STAGE_LENGTH = 9000; // segments (~1,800,000 world units, ~2-3 min per stage)
export const BIOME_TRANSITION_SECS = 4.0;
export const FORK_APPROACH_LEN = 70;
export const FORK_SPLIT_LEN = 110;
export const FORK_MAX_SPREAD = 1.65; // road half-width units per side

// Player car physics (Honda CR-V III 2.4 i-VTEC Deep Violet Pearl)
export const MAX_SPEED = SEGMENT_LENGTH / STEP * 1.15; // ~13800 units/s (~210 km/h arcade)
export const SPEED_TO_KMH = 215 / MAX_SPEED;
export const ACCEL = MAX_SPEED / 5.2;
export const BREAKING = -MAX_SPEED * 0.95;
export const DECEL = -MAX_SPEED / 6.0;
export const OFF_ROAD_DECEL = -MAX_SPEED / 2.2;
export const OFF_ROAD_LIMIT = MAX_SPEED / 2.4;
export const CENTRIFUGAL = 0.28;

// Gearbox (MT: LOW / HIGH)
export const MT_LOW_MAX_RATIO = 0.62;
export const MT_LOW_ACCEL_MULT = 1.38;
export const MT_HIGH_ACCEL_MULT = 0.88;
export const MT_HIGH_MIN_SPEED_RATIO = 0.32;

// Nitro (N2O)
export const NITRO_MAX = 100;
export const NITRO_DRAIN_PER_SEC = 34;
export const NITRO_PASSIVE_RECHARGE = 4.5;
export const NITRO_SPEED_MULT = 1.28;
export const NITRO_ACCEL_MULT = 1.85;
export const NITRO_MIN_TO_ACTIVATE = 8;
export const NITRO_MAX_KMH = 322;
export const NITRO_MAX_SPEED = NITRO_MAX_KMH / SPEED_TO_KMH;

// Traffic
export const TRAFFIC_SEGMENTS_PER_CAR = 48;
export const MAX_TRAFFIC_BASE = Math.floor(STAGE_LENGTH / TRAFFIC_SEGMENTS_PER_CAR);

// CRT shader modes
export const CRT_MODES = ['ARCADE', 'SOFT', 'OFF'];

// Radio modes (AUTO follows the active biome's custom MIDI arrangement!)
export const RADIO_MODES = ['AUTO', 'IRKUTSK', 'BOKHAN', 'BAIKAL', 'OLKHON', 'ICE', 'NEON', 'VAPOR', 'CUSTOM', 'OFF'];
