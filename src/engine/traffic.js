import {
  SEGMENT_LENGTH,
  PLAYER_Z,
  DRAW_DISTANCE,
  MAX_SPEED,
  NITRO_MAX,
  TRAFFIC_SEGMENTS_PER_CAR,
} from '../config.js';
import { applyCollisionDamage } from './physics.js';

const BIOME_TRAFFIC_POOLS = {
  irkutsk: [
    { key: 'car_aerocity', speedRatio: 0.27, width: 0.27, scale: 1.48, headlightY: 0.80 },
    { key: 'car_paz_ufo', speedRatio: 0.28, width: 0.265, scale: 1.44, headlightY: 0.78 },
    { key: 'car_istana45', speedRatio: 0.37, width: 0.245, scale: 1.38, headlightY: 0.70 },
    { key: 'car_vaz2102', speedRatio: 0.37, width: 0.225, scale: 1.34, headlightY: 0.62 },
    { key: 'car_corolla', speedRatio: 0.43, width: 0.225, scale: 1.34, headlightY: 0.62 },
    { key: 'car_mark2', speedRatio: 0.52, width: 0.23, scale: 1.36, headlightY: 0.60 },
  ],
  taiga: [
    { key: 'car_fura_ru', speedRatio: 0.25, width: 0.285, scale: 1.56, headlightY: 0.82 },
    { key: 'car_lesovoz', speedRatio: 0.24, width: 0.285, scale: 1.56, headlightY: 0.82 },
    { key: 'car_niva', speedRatio: 0.39, width: 0.225, scale: 1.36, headlightY: 0.64 },
    { key: 'car_pajero4', speedRatio: 0.47, width: 0.245, scale: 1.42, headlightY: 0.66 },
    { key: 'car_lc100', speedRatio: 0.49, width: 0.245, scale: 1.44, headlightY: 0.66 },
    { key: 'car_mark2', speedRatio: 0.50, width: 0.23, scale: 1.36, headlightY: 0.60 },
  ],
  serpentine: [
    { key: 'car_fura_ru', speedRatio: 0.24, width: 0.285, scale: 1.56, headlightY: 0.82 },
    { key: 'car_lesovoz', speedRatio: 0.23, width: 0.285, scale: 1.56, headlightY: 0.82 },
    { key: 'car_niva', speedRatio: 0.38, width: 0.225, scale: 1.36, headlightY: 0.64 },
    { key: 'car_pajero4', speedRatio: 0.45, width: 0.245, scale: 1.42, headlightY: 0.66 },
    { key: 'car_lc100', speedRatio: 0.47, width: 0.245, scale: 1.44, headlightY: 0.66 },
  ],
  baikal_coast: [
    { key: 'car_hiace', speedRatio: 0.38, width: 0.245, scale: 1.40, headlightY: 0.70 },
    { key: 'car_transit', speedRatio: 0.37, width: 0.25, scale: 1.42, headlightY: 0.72 },
    { key: 'car_bukhanka', speedRatio: 0.32, width: 0.24, scale: 1.40, headlightY: 0.72 },
    { key: 'car_lc100', speedRatio: 0.48, width: 0.245, scale: 1.44, headlightY: 0.66 },
    { key: 'car_niva', speedRatio: 0.39, width: 0.225, scale: 1.36, headlightY: 0.64 },
    { key: 'car_pajero4', speedRatio: 0.46, width: 0.245, scale: 1.42, headlightY: 0.66 },
    { key: 'car_corolla', speedRatio: 0.42, width: 0.225, scale: 1.34, headlightY: 0.62 },
  ],
  olkhon: [
    { key: 'car_bukhanka', speedRatio: 0.32, width: 0.24, scale: 1.40, headlightY: 0.72 },
    { key: 'car_hiace', speedRatio: 0.38, width: 0.245, scale: 1.40, headlightY: 0.70 },
    { key: 'car_transit', speedRatio: 0.37, width: 0.25, scale: 1.42, headlightY: 0.72 },
    { key: 'car_lc100', speedRatio: 0.48, width: 0.245, scale: 1.44, headlightY: 0.66 },
    { key: 'car_kozel', speedRatio: 0.35, width: 0.24, scale: 1.38, headlightY: 0.68 },
    { key: 'car_niva', speedRatio: 0.39, width: 0.225, scale: 1.36, headlightY: 0.64 },
    { key: 'car_pajero4', speedRatio: 0.46, width: 0.245, scale: 1.42, headlightY: 0.66 },
  ],
  baikal_ice: [
    { key: 'car_khivus', speedRatio: 0.42, width: 0.27, scale: 1.46, headlightY: 0.66, hoverSkirt: true },
    { key: 'car_bukhanka', speedRatio: 0.31, width: 0.24, scale: 1.40, headlightY: 0.72 },
    { key: 'car_kozel', speedRatio: 0.35, width: 0.24, scale: 1.38, headlightY: 0.68 },
    { key: 'car_daihatsu', speedRatio: 0.40, width: 0.205, scale: 1.24, headlightY: 0.64 },
    { key: 'car_niva', speedRatio: 0.38, width: 0.225, scale: 1.36, headlightY: 0.64 },
    { key: 'car_lc100', speedRatio: 0.47, width: 0.245, scale: 1.44, headlightY: 0.66 },
  ],
  retrowave: [
    { key: 'car_kitt', speedRatio: 0.56, width: 0.235, scale: 1.38, headlightY: 0.62, kittScanner: true },
    { key: 'car_delorean', speedRatio: 0.52, width: 0.235, scale: 1.38, headlightY: 0.60 },
    { key: 'car_testarossa', speedRatio: 0.55, width: 0.245, scale: 1.40, headlightY: 0.58 },
    { key: 'car_mustang67', speedRatio: 0.50, width: 0.235, scale: 1.38, headlightY: 0.60 },
    { key: 'car_impala67', speedRatio: 0.47, width: 0.245, scale: 1.40, headlightY: 0.62 },
  ],
  vaporwave: [
    { key: 'car_vapor_merc', speedRatio: 0.46, width: 0.24, scale: 1.40, headlightY: 0.62 },
    { key: 'car_vapor_cabrio', speedRatio: 0.49, width: 0.235, scale: 1.38, headlightY: 0.60 },
    { key: 'car_delorean', speedRatio: 0.51, width: 0.235, scale: 1.38, headlightY: 0.60 },
    { key: 'car_impala67', speedRatio: 0.47, width: 0.245, scale: 1.40, headlightY: 0.62 },
    { key: 'car_testarossa', speedRatio: 0.54, width: 0.245, scale: 1.40, headlightY: 0.58 },
  ],
  default: [
    { key: 'car_lc100', speedRatio: 0.45, width: 0.245, scale: 1.44, headlightY: 0.66 },
    { key: 'car_bukhanka', speedRatio: 0.31, width: 0.24, scale: 1.40, headlightY: 0.72 },
    { key: 'car_niva', speedRatio: 0.39, width: 0.225, scale: 1.36, headlightY: 0.64 },
    { key: 'car_corolla', speedRatio: 0.42, width: 0.225, scale: 1.34, headlightY: 0.62 },
    { key: 'car_mark2', speedRatio: 0.49, width: 0.23, scale: 1.36, headlightY: 0.60 },
  ],
};

function getPoolForBiome(biomeId) {
  return BIOME_TRAFFIC_POOLS[biomeId] || BIOME_TRAFFIC_POOLS.default;
}

export function getLaneSlots(lanes = 3, hasOncoming = false) {
  if (lanes === 2) {
    return hasOncoming
      ? [{ offset: -0.48, oncoming: true }, { offset: 0.48, oncoming: false }]
      : [{ offset: -0.48, oncoming: false }, { offset: 0.48, oncoming: false }];
  }
  if (lanes === 4) {
    return hasOncoming
      ? [
          { offset: -0.72, oncoming: true },
          { offset: -0.24, oncoming: true },
          { offset: 0.24, oncoming: false },
          { offset: 0.72, oncoming: false },
        ]
      : [
          { offset: -0.72, oncoming: false },
          { offset: -0.24, oncoming: false },
          { offset: 0.24, oncoming: false },
          { offset: 0.72, oncoming: false },
        ];
  }
  // 3 lanes
  return hasOncoming
    ? [
        { offset: -0.64, oncoming: true },
        { offset: 0.0, oncoming: false },
        { offset: 0.64, oncoming: false },
      ]
    : [
        { offset: -0.62, oncoming: false },
        { offset: 0.0, oncoming: false },
        { offset: 0.62, oncoming: false },
      ];
}

let nextCarId = 1;

function removeCarFromSegment(seg, car) {
  if (!seg || !seg.cars) return;
  const idx = seg.cars.indexOf(car);
  if (idx !== -1) seg.cars.splice(idx, 1);
}

function emitCollisionSparks(player, sideX = 0, count = 6) {
  if (!player || !player.particles) return;
  for (let k = 0; k < count; k++) {
    if (player.particles.length >= 100) player.particles.shift();
    player.particles.push({
      x: sideX + (Math.random() - 0.5) * 20,
      y: -4 - Math.random() * 6,
      vx: sideX === 0
        ? (Math.random() - 0.5) * 95
        : -Math.sign(sideX) * (22 + Math.random() * 58),
      vy: -26 - Math.random() * 44,
      life: 0.22 + Math.random() * 0.16,
      maxLife: 0.38,
      color: k % 2 === 0 ? '#ffe07d' : '#ffaa44',
      size: 2,
    });
  }
}

export function populateTraffic(road, startIdx, endIdx, biomeId) {
  if (!road || !road.segments || endIdx <= startIdx) return;
  if (!road.cars) road.cars = [];

  const pool = getPoolForBiome(biomeId);
  const span = endIdx - startIdx;
  const perCar = TRAFFIC_SEGMENTS_PER_CAR || 24;
  const count = Math.max(12, Math.floor(span / perCar));

  for (let i = 0; i < count; i++) {
    const t = (i + Math.random() * 0.85) / count;
    const segIdx = Math.max(startIdx, Math.min(endIdx, Math.floor(startIdx + t * span)));
    const seg = road.segments[segIdx];
    if (!seg || seg.fork || seg.isFinish || seg.tunnel) continue;

    const archetype = pool[(Math.random() * pool.length) | 0];
    const slots = getLaneSlots(seg.lanes || 3, Boolean(seg.hasOncoming));
    const safeStart = startIdx < 80 && segIdx < 70;
    const eligibleSlots = safeStart ? slots.filter((s) => !s.oncoming) : slots;
    if (eligibleSlots.length === 0) continue;

    // Favor ~70% same-way and ~30% oncoming when oncoming lanes exist
    const oncomingSlots = eligibleSlots.filter((s) => s.oncoming);
    const sameSlots = eligibleSlots.filter((s) => !s.oncoming);
    let slot;
    if (oncomingSlots.length > 0 && sameSlots.length > 0) {
      slot = Math.random() < 0.32
        ? oncomingSlots[(Math.random() * oncomingSlots.length) | 0]
        : sameSlots[(Math.random() * sameSlots.length) | 0];
    } else {
      slot = eligibleSlots[(Math.random() * eligibleSlots.length) | 0];
    }

    const offset = slot.offset + (Math.random() - 0.5) * 0.05;
    const speedFactor = slot.oncoming ? 0.82 : 1.0;
    const baseSpeed = MAX_SPEED * archetype.speedRatio * speedFactor * (0.88 + Math.random() * 0.24);

    const car = {
      id: nextCarId++,
      key: archetype.key,
      offset,
      targetOffset: slot.offset,
      oncoming: Boolean(slot.oncoming),
      scale: archetype.scale || 1.42,
      headlightY: archetype.headlightY || 0.62,
      kittScanner: Boolean(archetype.kittScanner),
      hoverSkirt: Boolean(archetype.hoverSkirt),
      z: (segIdx + Math.random()) * SEGMENT_LENGTH,
      speed: baseSpeed,
      baseSpeed,
      width: archetype.width,
      percent: 0,
      passed: false,
      nearMissed: false,
      hitCooldown: 0,
      biomeId,
    };
    car.percent = (car.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
    road.cars.push(car);
    seg.cars.push(car);
  }
}

export function updateTraffic(road, player, dt, callbacks = {}) {
  if (!road || !road.cars || !road.segments || road.segments.length === 0) return;

  const segs = road.segments;
  const segCount = segs.length;
  const trackEnd = segCount * SEGMENT_LENGTH - SEGMENT_LENGTH * 4;

  const playerCarZ = player.z + PLAYER_Z;
  const cullBehind = playerCarZ - SEGMENT_LENGTH * 30;
  const simMaxZ = playerCarZ + SEGMENT_LENGTH * (DRAW_DISTANCE + 80);

  const cars = road.cars;
  for (let i = cars.length - 1; i >= 0; i--) {
    const car = cars[i];

    if (car.z < cullBehind || car.z > trackEnd) {
      const oldSeg = road.findSegment(car.z);
      removeCarFromSegment(oldSeg, car);
      const last = cars.length - 1;
      if (i !== last) cars[i] = cars[last];
      cars.pop();
      continue;
    }

    if (car.z > simMaxZ) continue;

    const oldIdx = clampIdx(Math.floor(car.z / SEGMENT_LENGTH), segCount);
    const oldSeg = segs[oldIdx];

    if (car.hitCooldown > 0) car.hitCooldown = Math.max(0, car.hitCooldown - dt);

    // Keep car inside matching-direction lane if road width / oncoming changes ahead
    const slots = getLaneSlots(oldSeg.lanes || 3, Boolean(oldSeg.hasOncoming));
    const dirSlots = slots.filter((s) => Boolean(s.oncoming) === Boolean(car.oncoming));
    if (dirSlots.length > 0) {
      let best = dirSlots[0].offset;
      let bestDist = Math.abs(car.targetOffset - best);
      for (let d = 1; d < dirSlots.length; d++) {
        const dist = Math.abs(car.targetOffset - dirSlots[d].offset);
        if (dist < bestDist) { bestDist = dist; best = dirSlots[d].offset; }
      }
      car.targetOffset = best;
    } else if (car.oncoming) {
      // Transition cleanly off oncoming lane when entering a tunnel / one-way section
      car.targetOffset = slots[0].offset;
      car.oncoming = false;
    }

    // Fast O(1) lane avoidance in matching direction
    let blocked = false;
    if (!car.oncoming) {
      const maxLook = Math.min(segCount - 1, oldIdx + 6);
      for (let k = oldIdx; k <= maxLook && !blocked; k++) {
        const bucket = segs[k].cars;
        for (let m = 0; m < bucket.length; m++) {
          const other = bucket[m];
          if (other === car || other.oncoming) continue;
          const ahead = other.z - car.z;
          if (ahead > 0 && ahead < SEGMENT_LENGTH * 5.5 && Math.abs(other.offset - car.targetOffset) < 0.34) {
            if (dirSlots.length > 1) {
              const alt = dirSlots.find((s) => Math.abs(s.offset - car.targetOffset) > 0.2);
              if (alt) car.targetOffset = alt.offset;
            }
            car.speed = Math.min(car.speed, other.speed * 0.96);
            blocked = true;
            break;
          }
        }
      }
    }

    car.speed += (car.baseSpeed - car.speed) * Math.min(1, dt * 1.4);

    if (oldSeg.fork && oldSeg.fork.spread > 0.05) {
      const branch = car.offset < 0 ? -oldSeg.fork.spread : oldSeg.fork.spread;
      car.targetOffset = branch + (car.offset < 0 ? -0.15 : 0.15);
    } else if (oldSeg.tunnel) {
      car.targetOffset = Math.max(-0.78, Math.min(0.78, car.targetOffset));
    }

    car.offset += (car.targetOffset - car.offset) * Math.min(1, dt * 2.8);
    car.z += (car.oncoming ? -car.speed : car.speed) * dt;
    car.percent = ((car.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH / SEGMENT_LENGTH;

    if (car.z < cullBehind || car.z > trackEnd) {
      removeCarFromSegment(oldSeg, car);
      const last = cars.length - 1;
      if (i !== last) cars[i] = cars[last];
      cars.pop();
      continue;
    }

    const newIdx = clampIdx(Math.floor(car.z / SEGMENT_LENGTH), segCount);
    if (newIdx !== oldIdx) {
      removeCarFromSegment(oldSeg, car);
      segs[newIdx].cars.push(car);
    }

    if (player.finished || player.gameOver) continue;

    const dz = car.z - playerCarZ;
    if (dz > SEGMENT_LENGTH * 0.46 || dz < -SEGMENT_LENGTH * 2.5) continue;

    const dx = player.x - car.offset;
    const hitW = car.width || 0.23;

    if (car.hitCooldown <= 0 && Math.abs(dz) < SEGMENT_LENGTH * 0.44 && Math.abs(dx) < hitW) {
      if (car.oncoming) {
        // Arcade deflection on oncoming clip (punishing, yet never dead-stops or locks cars!)
        const pushDir = dx >= 0 ? 1 : -1;
        player.x += pushDir * 0.24;
        player.vx = pushDir * 1.35;
        player.speed = Math.max(MAX_SPEED * 0.22, player.speed * 0.56);
        car.z = playerCarZ - SEGMENT_LENGTH * 0.55;
        player.screenShake = Math.max(player.screenShake || 0, 0.92);
        emitCollisionSparks(player, -pushDir * 24, 9);
        applyCollisionDamage(player, 0.88, callbacks);
        callbacks.onCrash?.(0.88);
        car.hitCooldown = 0.7;
      } else {
        const isRearEnd = Math.abs(dx) < hitW * 0.72 && player.speed > car.speed;
        if (isRearEnd) {
          car.speed = Math.max(car.speed, player.speed * 0.82);
          car.z = playerCarZ + SEGMENT_LENGTH * 0.46;
          player.speed = Math.max(car.speed * 0.78, player.speed * 0.62);
          player.screenShake = Math.max(player.screenShake || 0, 0.8);
          emitCollisionSparks(player, 0, 7);
          applyCollisionDamage(player, 0.72, callbacks);
          callbacks.onCrash?.(0.72);
        } else {
          const pushDir = dx === 0 ? (player.x >= 0 ? -1 : 1) : Math.sign(dx);
          player.x += pushDir * 0.12;
          player.vx = pushDir * 0.85;
          player.speed = Math.max(MAX_SPEED * 0.20, player.speed * 0.88);
          car.offset -= pushDir * 0.08;
          car.targetOffset -= pushDir * 0.12;
          player.screenShake = Math.max(player.screenShake || 0, 0.45);
          emitCollisionSparks(player, -pushDir * 22, 5);
          applyCollisionDamage(player, 0.45, callbacks);
          callbacks.onCrash?.(0.45);
        }
        car.hitCooldown = 0.5;
      }
      car.nearMissed = true;
      car.passed = true;
      continue;
    }

    // Near-miss bonus (extra juicy reward for oncoming close passes!)
    if (
      !car.nearMissed &&
      !car.passed &&
      playerCarZ > car.z + SEGMENT_LENGTH * 0.18 &&
      playerCarZ - car.z < SEGMENT_LENGTH * 2.4
    ) {
      car.passed = true;
      const closeThreshold = car.oncoming ? 0.72 : 0.68;
      const fastEnough = car.oncoming
        ? player.speed > MAX_SPEED * 0.25
        : player.speed > car.speed + MAX_SPEED * 0.12;
      if (!player.offRoad && Math.abs(dx) < closeThreshold && fastEnough) {
        car.nearMissed = true;
        player.nearMissCount = (player.nearMissCount || 0) + 1;
        if (car.oncoming) {
          player.nitro = Math.min(NITRO_MAX, player.nitro + 18);
          player.score += 400;
          player.oncomingNearMissFlash = 1.0;
          callbacks.onNearMiss?.({ car, nitro: 18, score: 400, oncoming: true });
        } else {
          player.nitro = Math.min(NITRO_MAX, player.nitro + 12);
          player.score += 250;
          player.nearMissFlash = 1.0;
          callbacks.onNearMiss?.({ car, nitro: 12, score: 250, oncoming: false });
        }
      }
    }
  }
}

function clampIdx(idx, len) {
  return idx < 0 ? 0 : idx >= len ? len - 1 : idx;
}
