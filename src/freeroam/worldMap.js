// Dependency-free 5-zone Irkutsk-to-Baikal Free-Roam 3D Sandbox World Map
// Importable in both browser (Three.js) and Node (headless physics verification).
//
// Coordinate convention:
//   +X = East (right), +Y = Up, -Z = North (forward when yaw = 0)
//   Total world extent: x in [-180, 180], z in [-180, 180]

export const WORLD_SIZE = 360;
export const WORLD_HALF_SIZE = 176;
export const PLAY_LIMIT = 171;
export const ICE_LEVEL = -2.2;

export const SURFACES = {
  ASPHALT: { id: 'ASPHALT', mu: 1.20, rollDrag: 0.014, label: 'ASPHALT', color: '#393b47', uiColor: '#b7bfd4' },
  COBBLESTONE: { id: 'COBBLESTONE', mu: 1.04, rollDrag: 0.020, label: 'PLAZA', color: '#6b6670', uiColor: '#d9c89f' },
  GRAVEL: { id: 'GRAVEL', mu: 0.78, rollDrag: 0.032, label: 'GRAVEL', color: '#8a6b48', uiColor: '#e0a96b' },
  GRASS: { id: 'GRASS', mu: 0.68, rollDrag: 0.044, label: 'GRASS', color: '#3e5e38', uiColor: '#78d97c' },
  ICE: { id: 'ICE', mu: 0.44, rollDrag: 0.008, label: 'ЛЁД БАЙКАЛА', color: '#78b8e0', uiColor: '#66eeff' },
};

export const RING_CENTER = { x: 0, z: -102 };
export const RING_INNER_R = 15;
export const RING_OUTER_R = 33;

export const JUMP_RAMP = {
  minX: 96,
  maxX: 108,
  topZ: 15.5,    // sharp drop-off edge facing -Z (north)
  baseZ: 34.5,   // gentle run-up from +Z (south)
  peakH: 3.15,
};

export const SPAWN_ZONES = [
  { id: 'plaza', label: 'IRKUTSK PLAZA', x: 0, z: 22, yaw: 0 },
  { id: 'ring', label: 'BAIKAL RING', x: 10, z: -78, yaw: 0.42 },
  { id: 'hills', label: 'BAIKALSKAYA HILLS', x: 102, z: 48, yaw: 0 },
  { id: 'gravel', label: 'BOKHAN GRAVEL', x: -102, z: 38, yaw: 0 },
  { id: 'ice', label: 'ЛЁД БАЙКАЛА', x: 0, z: 128, yaw: -Math.PI * 0.5 },
];

export function getSpawnZone(zoneId) {
  if (typeof zoneId === 'string') {
    const key = zoneId.trim().toLowerCase();
    const found = SPAWN_ZONES.find((z) => z.id === key);
    if (found) return found;
  }
  return SPAWN_ZONES[0];
}

// 3D Irkutsk Buildings flanking the boulevard & connectors (kept strictly clear of all roads)
export const STATIC_BUILDINGS = [
  // West side of North boulevard
  { x: -30, z: -16, w: 14, d: 10, h: 8.5, rotY: Math.PI * 0.5, type: 'izba' },
  { x: -30, z: -38, w: 16, d: 11, h: 11.5, rotY: Math.PI * 0.5, type: 'terem' },
  { x: -32, z: -56, w: 20, d: 12, h: 15.0, rotY: Math.PI * 0.5, type: 'stalinka' },
  // East side of North boulevard
  { x: 30, z: -16, w: 18, d: 11, h: 14.5, rotY: -Math.PI * 0.5, type: 'stalinka' },
  { x: 30, z: -38, w: 22, d: 11, h: 16.5, rotY: -Math.PI * 0.5, type: 'khrush_brick' },
  { x: 32, z: -58, w: 22, d: 11, h: 16.5, rotY: -Math.PI * 0.5, type: 'khrush_panel' },
  // South of East/West connectors near Plaza edge
  { x: -38, z: 26, w: 16, d: 10, h: 9.0, rotY: Math.PI * 0.5, type: 'izba' },
  { x: -38, z: 46, w: 18, d: 11, h: 11.5, rotY: Math.PI * 0.5, type: 'terem' },
  { x: 38, z: 26, w: 20, d: 11, h: 16.0, rotY: -Math.PI * 0.5, type: 'khrush_panel' },
  { x: 38, z: 46, w: 18, d: 11, h: 14.8, rotY: -Math.PI * 0.5, type: 'khrush_brick' },
  // Flanking Baikal Ring north panorama (far backdrop behind the roundabout)
  { x: -24, z: -152, w: 22, d: 12, h: 16.0, rotY: 0, type: 'stalinka' },
  { x: 0, z: -156, w: 24, d: 12, h: 17.5, rotY: 0, type: 'khrush_panel' },
  { x: 24, z: -152, w: 20, d: 12, h: 15.5, rotY: 0, type: 'khrush_brick' },
];

// Monument & structural circular colliders (x, z, radius, kind)
export const STATIC_CIRCLES = [
  { x: -18, z: 8, radius: 3.1, kind: 'babr' },
  // Moscow Gates Arch side pillars (wide drivable center gap of 13.0m!)
  { x: -8.6, z: -28, radius: 1.9, kind: 'gate_pillar' },
  { x: 8.6, z: -28, radius: 1.9, kind: 'gate_pillar' },
  // Labor Valor Stela in the center of Baikal Ring
  { x: RING_CENTER.x, z: RING_CENTER.z, radius: 4.1, kind: 'stela' },
  // Perimeter shoreline boulders at Ice Bay corners
  { x: -102, z: 160, radius: 3.5, kind: 'rock' },
  { x: 102, z: 160, radius: 3.5, kind: 'rock' },
  { x: -116, z: 122, radius: 3.0, kind: 'rock' },
  { x: 116, z: 122, radius: 3.0, kind: 'rock' },
];

// Bokhan taiga forest trees placed along the gravel perimeter & hillside backdrop
export const TREE_CLUSTERS = [
  // West Bokhan edge
  { x: -156, z: -128, w: 28, h: 14, rotY: Math.PI * 0.5 },
  { x: -158, z: -92, w: 30, h: 15, rotY: Math.PI * 0.5 },
  { x: -158, z: -56, w: 30, h: 15, rotY: Math.PI * 0.5 },
  { x: -158, z: -18, w: 30, h: 14, rotY: Math.PI * 0.5 },
  { x: -158, z: 20, w: 30, h: 15, rotY: Math.PI * 0.5 },
  { x: -156, z: 58, w: 28, h: 14, rotY: Math.PI * 0.5 },
  // North Bokhan edge
  { x: -130, z: -132, w: 30, h: 15, rotY: 0 },
  { x: -94, z: -134, w: 30, h: 15, rotY: 0 },
  { x: -62, z: -132, w: 26, h: 14, rotY: 0 },
  // East hillside distant treeline
  { x: 162, z: -110, w: 32, h: 15, rotY: -Math.PI * 0.5 },
  { x: 164, z: -60, w: 32, h: 16, rotY: -Math.PI * 0.5 },
  { x: 164, z: -10, w: 32, h: 16, rotY: -Math.PI * 0.5 },
  { x: 164, z: 42, w: 32, h: 15, rotY: -Math.PI * 0.5 },
];

export const STILT_TREES = [
  { x: -148, z: 105, scale: 1.0 },
  { x: -136, z: 142, scale: 1.15 },
  { x: 138, z: 112, scale: 1.05 },
  { x: 146, z: 148, scale: 1.2 },
  { x: -54, z: -60, scale: 0.9 },
  { x: -56, z: -26, scale: 0.95 },
  { x: -54, z: 30, scale: 0.9 },
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function distToRoundedLoop(x, z, x0, x1, z0, z1, r) {
  const ix0 = x0 + r;
  const ix1 = x1 - r;
  const iz0 = z0 + r;
  const iz1 = z1 - r;
  const cx = clamp(x, ix0, ix1);
  const cz = clamp(z, iz0, iz1);
  const inside = x >= ix0 && x <= ix1 && z >= iz0 && z <= iz1;
  if (inside) {
    const dLeft = x - ix0;
    const dRight = ix1 - x;
    const dTop = z - iz0;
    const dBot = iz1 - z;
    return Math.abs(Math.min(dLeft, dRight, dTop, dBot) + r);
  }
  return Math.abs(Math.hypot(x - cx, z - cz) - r);
}

export function getSurfaceAndZone(x, z) {
  // Zone 5: Baikal Ice Bay (South)
  if (z >= 92 && Math.abs(x) <= 118 && z <= 168) {
    return { surface: 'ICE', zone: 'ЛЁД БАЙКАЛА' };
  }
  // Paved embankment ramp down to Baikal Ice Bay
  if (z >= 60 && z < 92 && Math.abs(x) <= 18) {
    return { surface: 'ASPHALT', zone: 'ICE RAMP' };
  }
  // Paved waterfront strip along top of ice ramp
  if (z >= 54 && z < 66 && x >= -102 && x <= 102) {
    return { surface: 'ASPHALT', zone: 'BAIKAL EMBER' };
  }

  // Zone 2: Baikal Ring (North roundabout)
  const dr = Math.hypot(x - RING_CENTER.x, z - RING_CENTER.z);
  if (dr >= RING_INNER_R && dr <= RING_OUTER_R) {
    return { surface: 'ASPHALT', zone: 'BAIKAL RING' };
  }
  if (dr < RING_INNER_R) {
    return { surface: 'GRASS', zone: 'BAIKAL RING' };
  }

  // North Boulevard connecting Plaza to Ring (and South to ice ramp)
  if (Math.abs(x) <= 12 && z >= -86 && z <= 62) {
    return { surface: 'ASPHALT', zone: 'IRKUTSK PLAZA' };
  }

  // Cobblestone Irkutsk Plaza apron
  if (Math.abs(x) <= 26 && z >= -10 && z <= 42) {
    return { surface: 'COBBLESTONE', zone: 'IRKUTSK PLAZA' };
  }

  // East/West Connector roads to Hills & Gravel
  if (Math.abs(z - 2) <= 9 && Math.abs(x) <= 72) {
    return { surface: x < -50 ? 'GRAVEL' : 'ASPHALT', zone: x < -50 ? 'BOKHAN GRAVEL' : 'BAIKALSKAYA HILLS' };
  }
  if (Math.abs(z - (-102)) <= 9 && x >= 26 && x <= 72) {
    return { surface: 'ASPHALT', zone: 'BAIKALSKAYA HILLS' };
  }
  if (Math.abs(z - (-102)) <= 9 && x <= -26 && x >= -72) {
    return { surface: 'GRAVEL', zone: 'BOKHAN GRAVEL' };
  }

  // Zone 3: Baikalskaya Hills Asphalt Loop + Jump Corridor
  if (x >= 48 && x <= 156 && z >= -120 && z <= 72) {
    const dLoop = distToRoundedLoop(x, z, 60, 144, -110, 62, 16);
    const onJumpCorridor = Math.abs(x - 102) <= 9 && z >= -102 && z <= 58;
    const onJumpApron = x >= JUMP_RAMP.minX - 1.5 && x <= JUMP_RAMP.maxX + 1.5 && z >= JUMP_RAMP.topZ - 2 && z <= JUMP_RAMP.baseZ + 2;
    if (dLoop <= 9.5 || onJumpCorridor || onJumpApron) {
      return { surface: 'ASPHALT', zone: 'BAIKALSKAYA HILLS' };
    }
    return { surface: 'GRASS', zone: 'BAIKALSKAYA HILLS' };
  }

  // Zone 4: Bokhan Gravel Rally Loop + Slalom Drift Pad
  if (x <= -48 && x >= -156 && z >= -120 && z <= 72) {
    const dLoop = distToRoundedLoop(x, z, -144, -60, -110, 62, 16);
    const onPad = x >= -128 && x <= -76 && z >= -38 && z <= 38;
    if (dLoop <= 9.5 || onPad) {
      return { surface: 'GRAVEL', zone: 'BOKHAN GRAVEL' };
    }
    return { surface: 'GRASS', zone: 'BOKHAN GRAVEL' };
  }

  // South shoreline grass
  if (z >= 90) {
    return { surface: 'GRASS', zone: 'BAIKAL SHORE' };
  }

  return { surface: 'GRASS', zone: 'IRKUTSK PLAZA' };
}

export function getHeightAt(x, z) {
  let h = 0;

  // 1) Baikal Ring raised central grass mound (smooth cosine profile up to +2.2m)
  const dr = Math.hypot(x - RING_CENTER.x, z - RING_CENTER.z);
  if (dr < RING_INNER_R - 0.5) {
    const t = clamp(1 - dr / (RING_INNER_R - 0.5), 0, 1);
    h += 2.2 * Math.sin(t * Math.PI * 0.5);
  }

  // 2) Baikalskaya Hills: two large smooth rolling hills along the East straight
  if (x > 112 && x < 164 && z > -106 && z < 56) {
    const xMask = smoothstep(112, 128, x) * (1 - smoothstep(148, 164, x));
    // Hill 1 (tall north peak)
    const d1 = (z + 58) / 28;
    if (Math.abs(d1) < 1) {
      const c1 = Math.cos(d1 * Math.PI * 0.5);
      h += 8.2 * c1 * c1 * xMask;
    }
    // Slight dip between hills
    const dDip = (z + 24) / 16;
    if (Math.abs(dDip) < 1) {
      const cDip = Math.cos(dDip * Math.PI * 0.5);
      h -= 1.25 * cDip * cDip * xMask;
    }
    // Hill 2 (south crest)
    const d2 = (z - 10) / 26;
    if (Math.abs(d2) < 1) {
      const c2 = Math.cos(d2 * Math.PI * 0.5);
      h += 6.4 * c2 * c2 * xMask;
    }
  }

  // 3) Washboard suspension test strip on Baikalskaya South straight
  if (x >= 76 && x <= 94 && z >= 45 && z <= 63) {
    const xMask = smoothstep(76, 77.5, x) * (1 - smoothstep(92.5, 94, x));
    const zMask = smoothstep(45, 47, z) * (1 - smoothstep(61, 63, z));
    const wave = 0.5 + 0.5 * Math.sin((x - 76) * (Math.PI * 2 / 3.6));
    h += 0.24 * wave * xMask * zMask;
  }

  // 4) Dedicated Jump Ramp in Baikalskaya Hills (run-up from +Z, sharp drop-off facing -Z!)
  if (x >= JUMP_RAMP.minX - 0.8 && x <= JUMP_RAMP.maxX + 0.8 && z >= JUMP_RAMP.topZ - 0.8 && z <= JUMP_RAMP.baseZ) {
    const xMask =
      x < JUMP_RAMP.minX
        ? smoothstep(JUMP_RAMP.minX - 0.8, JUMP_RAMP.minX, x)
        : x > JUMP_RAMP.maxX
          ? 1 - smoothstep(JUMP_RAMP.maxX, JUMP_RAMP.maxX + 0.8, x)
          : 1;
    if (z >= JUMP_RAMP.topZ) {
      const t = clamp((JUMP_RAMP.baseZ - z) / (JUMP_RAMP.baseZ - JUMP_RAMP.topZ), 0, 1);
      // Slight concave kick near the lip for satisfying launch
      h = Math.max(h, JUMP_RAMP.peakH * Math.pow(t, 1.28) * xMask);
    } else {
      // Steep drop-off face behind the lip
      const back = clamp((z - (JUMP_RAMP.topZ - 0.8)) / 0.8, 0, 1);
      h = Math.max(h, JUMP_RAMP.peakH * back * xMask);
    }
  }

  // 5) Gentle descent embankment from city (y=0) down to frozen Baikal Ice Bay (y=-2.2m)
  if (z > 62) {
    const t = smoothstep(62, 92, z);
    h += ICE_LEVEL * t;
  }

  // Subtle natural gravel undulation (keeps standstill completely flat on asphalt/plaza/ice)
  if (x < -126 && x > -146 && z > -78 && z < 32) {
    const m = smoothstep(-126, -132, x) * (1 - smoothstep(-142, -146, x));
    const zm = smoothstep(-78, -60, z) * (1 - smoothstep(14, 32, z));
    h += 0.45 * Math.sin(z * 0.14) * m * zm;
  }

  return h;
}

export function getTerrainInfo(x, z) {
  const eps = 0.4;
  const height = getHeightAt(x, z);
  const hx1 = getHeightAt(x + eps, z);
  const hx0 = getHeightAt(x - eps, z);
  const hz1 = getHeightAt(x, z + eps);
  const hz0 = getHeightAt(x, z - eps);

  const dhdx = (hx1 - hx0) / (2 * eps);
  const dhdz = (hz1 - hz0) / (2 * eps);
  const invLen = 1 / Math.hypot(-dhdx, 1, -dhdz);
  const normal = {
    x: -dhdx * invLen,
    y: invLen,
    z: -dhdz * invLen,
  };

  const { surface, zone } = getSurfaceAndZone(x, z);
  return { height, normal, surface, zone };
}

export function createDynamicCones() {
  const cones = [];
  // 8 slalom cones down the Bokhan Gravel drift pad
  for (let i = 0; i < 8; i++) {
    cones.push({
      id: `gravel_cone_${i}`,
      x: -102 + (i % 2 === 0 ? -4.5 : 4.5),
      z: 24 - i * 8,
      y: getHeightAt(-102, 24 - i * 8),
      vx: 0,
      vy: 0,
      vz: 0,
      tilt: 0,
      tiltDirX: 0,
      tiltDirZ: 1,
      radius: 0.42,
      knocked: false,
      homeX: -102 + (i % 2 === 0 ? -4.5 : 4.5),
      homeZ: 24 - i * 8,
    });
  }
  // 6 cones forming a practice gate / apex markers on Irkutsk Plaza
  const plazaCoords = [
    [13, 30], [13, 18], [13, 6],
    [-13, 30], [19, 12], [-19, 24],
  ];
  plazaCoords.forEach(([cx, cz], idx) => {
    cones.push({
      id: `plaza_cone_${idx}`,
      x: cx,
      z: cz,
      y: getHeightAt(cx, cz),
      vx: 0,
      vy: 0,
      vz: 0,
      tilt: 0,
      tiltDirX: 0,
      tiltDirZ: 1,
      radius: 0.42,
      knocked: false,
      homeX: cx,
      homeZ: cz,
    });
  });
  return cones;
}

export function resetDynamicCones(cones) {
  if (!Array.isArray(cones)) return;
  for (const c of cones) {
    c.x = c.homeX;
    c.z = c.homeZ;
    c.y = getHeightAt(c.homeX, c.homeZ);
    c.vx = 0;
    c.vy = 0;
    c.vz = 0;
    c.tilt = 0;
    c.knocked = false;
  }
}

export function resolveWorldCollisions(carState, cones, dt) {
  let maxImpact = 0;
  const carRadius = 1.42;

  // 1) World soft perimeter wall
  if (carState.x > PLAY_LIMIT) {
    maxImpact = Math.max(maxImpact, Math.abs(carState.vx));
    carState.x = PLAY_LIMIT;
    if (carState.vx > 0) carState.vx = -carState.vx * 0.25;
  } else if (carState.x < -PLAY_LIMIT) {
    maxImpact = Math.max(maxImpact, Math.abs(carState.vx));
    carState.x = -PLAY_LIMIT;
    if (carState.vx < 0) carState.vx = -carState.vx * 0.25;
  }
  if (carState.z > PLAY_LIMIT) {
    maxImpact = Math.max(maxImpact, Math.abs(carState.vz));
    carState.z = PLAY_LIMIT;
    if (carState.vz > 0) carState.vz = -carState.vz * 0.25;
  } else if (carState.z < -PLAY_LIMIT) {
    maxImpact = Math.max(maxImpact, Math.abs(carState.vz));
    carState.z = -PLAY_LIMIT;
    if (carState.vz < 0) carState.vz = -carState.vz * 0.25;
  }

  // 2) Static building OBB colliders (circle vs oriented box -> smooth wall slide)
  for (let i = 0; i < STATIC_BUILDINGS.length; i++) {
    const b = STATIC_BUILDINGS[i];
    const cos = Math.cos(-b.rotY);
    const sin = Math.sin(-b.rotY);
    const rx = carState.x - b.x;
    const rz = carState.z - b.z;
    const lx = rx * cos - rz * sin;
    const lz = rx * sin + rz * cos;

    const hw = b.w * 0.5;
    const hd = b.d * 0.5;
    const cx = clamp(lx, -hw, hw);
    const cz = clamp(lz, -hd, hd);
    let dx = lx - cx;
    let dz = lz - cz;
    const dist = Math.hypot(dx, dz);

    if (dist < carRadius) {
      if (dist < 1e-4) {
        // Deep inside fallback: push along shortest axis
        const px = hw - Math.abs(lx);
        const pz = hd - Math.abs(lz);
        if (px < pz) {
          dx = lx >= 0 ? 1 : -1;
          dz = 0;
        } else {
          dx = 0;
          dz = lz >= 0 ? 1 : -1;
        }
      } else {
        dx /= dist;
        dz /= dist;
      }
      const overlap = dist < 1e-4 ? carRadius : carRadius - dist;
      const cosW = Math.cos(b.rotY);
      const sinW = Math.sin(b.rotY);
      const nx = dx * cosW - dz * sinW;
      const nz = dx * sinW + dz * cosW;

      carState.x += nx * overlap;
      carState.z += nz * overlap;

      const vn = carState.vx * nx + carState.vz * nz;
      if (vn < 0) {
        maxImpact = Math.max(maxImpact, -vn);
        // Restitution 0.22 + tangent friction 0.14 so car slides smoothly along walls
        const vtX = carState.vx - vn * nx;
        const vtZ = carState.vz - vn * nz;
        carState.vx = vtX * 0.86 - nx * vn * 0.22;
        carState.vz = vtZ * 0.86 - nz * vn * 0.22;
        carState.yawRate *= 0.65;
      }
    }
  }

  // 3) Static monument / pillar circles
  for (let i = 0; i < STATIC_CIRCLES.length; i++) {
    const c = STATIC_CIRCLES[i];
    const dx = carState.x - c.x;
    const dz = carState.z - c.z;
    const dist = Math.hypot(dx, dz);
    const minDist = carRadius + c.radius;
    if (dist < minDist) {
      const nx = dist > 1e-4 ? dx / dist : 0;
      const nz = dist > 1e-4 ? dz / dist : 1;
      carState.x += nx * (minDist - dist);
      carState.z += nz * (minDist - dist);
      const vn = carState.vx * nx + carState.vz * nz;
      if (vn < 0) {
        maxImpact = Math.max(maxImpact, -vn);
        const vtX = carState.vx - vn * nx;
        const vtZ = carState.vz - vn * nz;
        carState.vx = vtX * 0.84 - nx * vn * 0.25;
        carState.vz = vtZ * 0.84 - nz * vn * 0.25;
        carState.yawRate *= 0.7;
      }
    }
  }

  // 4) Dynamic knockable cones
  if (Array.isArray(cones)) {
    for (let i = 0; i < cones.length; i++) {
      const cone = cones[i];
      const dx = cone.x - carState.x;
      const dz = cone.z - carState.z;
      const dist = Math.hypot(dx, dz);
      const minDist = carRadius + cone.radius;
      if (dist < minDist && Math.abs(carState.y - cone.y) < 1.8) {
        const nx = dist > 1e-4 ? dx / dist : -Math.sin(carState.yaw);
        const nz = dist > 1e-4 ? dz / dist : -Math.cos(carState.yaw);
        const pushSpeed = Math.max(3.5, Math.hypot(carState.vx, carState.vz) * 1.18);
        cone.x += nx * (minDist - dist + 0.08);
        cone.z += nz * (minDist - dist + 0.08);
        cone.vx = nx * pushSpeed + carState.vx * 0.28;
        cone.vz = nz * pushSpeed + carState.vz * 0.28;
        cone.vy = Math.min(5.2, 1.4 + pushSpeed * 0.14);
        cone.tiltDirX = nx;
        cone.tiltDirZ = nz;
        cone.knocked = true;
        // Very slight bumper feedback
        carState.vx *= 0.992;
        carState.vz *= 0.992;
      }

      // Integrate cone motion
      const moving = cone.knocked || Math.hypot(cone.vx, cone.vz) > 0.04 || Math.abs(cone.vy) > 0.04;
      if (moving) {
        cone.x = clamp(cone.x + cone.vx * dt, -PLAY_LIMIT, PLAY_LIMIT);
        cone.z = clamp(cone.z + cone.vz * dt, -PLAY_LIMIT, PLAY_LIMIT);
        cone.vy -= 14.0 * dt;
        cone.y += cone.vy * dt;
        const groundY = getHeightAt(cone.x, cone.z);
        if (cone.y <= groundY) {
          cone.y = groundY;
          if (cone.vy < -1.0) cone.vy = -cone.vy * 0.25;
          else cone.vy = 0;
          cone.vx *= Math.pow(0.06, dt);
          cone.vz *= Math.pow(0.06, dt);
        } else {
          cone.vx *= Math.pow(0.65, dt);
          cone.vz *= Math.pow(0.65, dt);
        }
        if (cone.knocked && cone.tilt < Math.PI * 0.48) {
          cone.tilt = Math.min(Math.PI * 0.48, cone.tilt + dt * 5.2);
        }
      }
    }
  }

  // Keep unused import lint quiet
  void distToSegment;

  return maxImpact;
}
