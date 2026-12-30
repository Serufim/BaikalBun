// Lifecycle coordinator for BAIKAL RUN Free-Roam 3D Sandbox mode

import { INTERNAL_WIDTH, INTERNAL_HEIGHT } from '../config.js';
import { cycleVehicleId, normalizeVehicleId } from '../vehicles.js';
import {
  SPAWN_ZONES,
  createDynamicCones,
  resetDynamicCones,
} from './worldMap.js';
import {
  DRIVETRAIN_MODES,
  createCarState,
  resetCarToZone,
  stepCarPhysics,
} from './carPhysics.js';
import { Scene3D } from './scene3d.js';
import { renderFreeRoamHUD } from './hud3d.js';

export class FreeRoam3D {
  constructor() {
    this.scene3d = null;
    this.state = createCarState({ vehicleId: 'crv_re', gearbox: 'AT', zone: 'plaza' });
    this.cones = createDynamicCones();
    this.zoneIndex = 0;
    this.showTelemetry = true;
    this.trail = [];
    this.trailTimer = 0;
    this.active = false;
  }

  ensureInit() {
    if (!this.scene3d) {
      this.scene3d = new Scene3D(this.state.vehicleId);
      this.scene3d.snapCameraToCar(this.state);
    }
  }

  start({ vehicleId = 'crv_re', gearbox = 'AT', zone = 'plaza' } = {}) {
    const normId = normalizeVehicleId(vehicleId);
    const zIdx = Math.max(0, SPAWN_ZONES.findIndex((z) => z.id === String(zone || 'plaza').toLowerCase()));
    this.zoneIndex = zIdx;
    this.state = createCarState({
      vehicleId: normId,
      gearbox: gearbox === 'MT' ? 'MT' : 'AT',
      zone: SPAWN_ZONES[this.zoneIndex].id,
      drivetrainMode: this.state.drivetrainMode || 'STOCK',
    });
    this.cones = createDynamicCones();
    this.trail = [];
    this.trailTimer = 0;
    this.active = true;

    this.ensureInit();
    this.scene3d.setVehicle(normId);
    this.scene3d.clearSkidmarks();
    this.scene3d.snapCameraToCar(this.state);
    return this.getDebugState();
  }

  setGearbox(gearbox) {
    this.state.gearbox = gearbox === 'MT' ? 'MT' : 'AT';
  }

  setVehicle(vehicleId) {
    const normId = normalizeVehicleId(vehicleId);
    this.state.vehicleId = normId;
    if (this.scene3d) this.scene3d.setVehicle(normId);
    return normId;
  }

  cycleVehicle(dir = 1) {
    const nextId = cycleVehicleId(this.state.vehicleId, dir);
    return this.setVehicle(nextId);
  }

  setZone(zoneId) {
    const idx = Math.max(0, SPAWN_ZONES.findIndex((z) => z.id === String(zoneId || '').toLowerCase()));
    this.zoneIndex = idx;
    const z = SPAWN_ZONES[this.zoneIndex];
    resetCarToZone(this.state, z.id);
    resetDynamicCones(this.cones);
    this.trail = [];
    if (this.scene3d) {
      this.scene3d.clearSkidmarks();
      this.scene3d.snapCameraToCar(this.state);
    }
    return z.id;
  }

  cycleZone() {
    this.zoneIndex = (this.zoneIndex + 1) % SPAWN_ZONES.length;
    return this.setZone(SPAWN_ZONES[this.zoneIndex].id);
  }

  cycleDrivetrain() {
    const idx = Math.max(0, DRIVETRAIN_MODES.indexOf(this.state.drivetrainMode));
    const next = DRIVETRAIN_MODES[(idx + 1) % DRIVETRAIN_MODES.length];
    this.state.drivetrainMode = next;
    return next;
  }

  cycleCamera() {
    this.ensureInit();
    return this.scene3d.cycleCameraMode();
  }

  toggleTelemetry() {
    this.showTelemetry = !this.showTelemetry;
    return this.showTelemetry;
  }

  resetCurrentZone() {
    return this.setZone(SPAWN_ZONES[this.zoneIndex].id);
  }

  step(inState, dt, callbacks = {}) {
    if (inState.camToggle) {
      this.cycleCamera();
      if (callbacks.onShift) callbacks.onShift();
    }
    if (inState.drivetrainToggle) {
      this.cycleDrivetrain();
      if (callbacks.onShift) callbacks.onShift();
    }
    if (inState.nextCar) {
      const next = this.cycleVehicle(1);
      if (callbacks.onVehicleChanged) callbacks.onVehicleChanged(next);
      if (callbacks.onShift) callbacks.onShift();
    }
    if (inState.zoneNext) {
      this.cycleZone();
      if (callbacks.onShift) callbacks.onShift();
    }
    if (inState.telemetryToggle) {
      this.toggleTelemetry();
    }
    if (inState.resetCar) {
      this.resetCurrentZone();
    }

    stepCarPhysics(this.state, inState, this.cones, dt, callbacks);

    this.trailTimer += dt;
    if (this.trailTimer >= 0.14) {
      this.trailTimer = 0;
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(this.state.x - last[0], this.state.z - last[1]) > 2.2) {
        this.trail.push([this.state.x, this.state.z]);
        if (this.trail.length > 55) this.trail.shift();
      }
    }
  }

  render(offCtx, dt, timeSec, radioMode = 'RETRO') {
    this.ensureInit();
    this.scene3d.render(this.state, this.cones, dt, timeSec);

    const prevSmooth = offCtx.imageSmoothingEnabled;
    offCtx.imageSmoothingEnabled = false;
    offCtx.drawImage(this.scene3d.canvas, 0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
    offCtx.imageSmoothingEnabled = prevSmooth;

    renderFreeRoamHUD(offCtx, this.state, {
      cameraMode: this.scene3d.getCameraMode(),
      radioMode,
      showTelemetry: this.showTelemetry,
      timeSec,
      trail: this.trail,
    });
  }

  getAudioPlayerState() {
    const s = this.state;
    const maxSlip = s.wheels.reduce((m, w) => Math.max(m, w.slipMag || 0), 0);
    return {
      speed: s.speedMs * 300, // maps ~46 m/s -> ~13800 arcade units for synth curve
      maxSpeed: 13800,
      rpm: s.rpmNorm,
      vehicleId: s.vehicleId,
      nitroActive: s.nitroActive,
      shiftTimer: s.shiftTimer,
      drifting: Math.abs(s.slipAngleDeg) > 12 || s.handbrake > 0.5 || maxSlip > 0.74,
      driftAngle: Math.min(1.5, Math.abs(s.slipAngleDeg) / 35 + (s.handbrake > 0.5 ? 0.35 : 0)),
      iceSliding: s.surface === 'ICE' && maxSlip > 0.62 && s.speedMs > 3.0,
      offRoad: (s.surface === 'GRAVEL' || s.surface === 'GRASS') && s.speedMs > 2.5,
    };
  }

  getDebugState() {
    const s = this.state;
    return {
      vehicleId: s.vehicleId,
      zone: s.zone,
      zoneId: SPAWN_ZONES[this.zoneIndex].id,
      surface: s.surface,
      drivetrainMode: s.drivetrainMode,
      activeDrivetrain: s.activeDrivetrain,
      cameraMode: this.scene3d ? this.scene3d.getCameraMode() : 'CHASE',
      showTelemetry: this.showTelemetry,
      x: s.x,
      y: s.y,
      z: s.z,
      yaw: s.yaw,
      speedKmh: s.speedKmh,
      gear: s.gear,
      rpm: s.rpm,
      slipAngleDeg: s.slipAngleDeg,
      gLong: s.gLong,
      gLat: s.gLat,
      airborne: s.airborne,
      nitro: s.nitro,
      conesKnocked: this.cones.filter((c) => c.knocked).length,
      wheels: s.wheels.map((w) => ({
        label: w.label,
        loadNorm: w.loadNorm,
        slipMag: w.slipMag,
        gripColor: w.gripColor,
        surface: w.surface,
      })),
    };
  }
}
