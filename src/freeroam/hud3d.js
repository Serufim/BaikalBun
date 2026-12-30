// Retro pixel-art Telemetry HUD & Minimap for BAIKAL RUN Free-Roam 3D
// Drawn onto offCtx (1280x720) so the WebGL CRT shader wraps world + HUD seamlessly.

import { INTERNAL_WIDTH, INTERNAL_HEIGHT } from '../config.js';
import { getVehicle } from '../vehicles.js';
import {
  WORLD_SIZE,
  SURFACES,
  RING_CENTER,
  RING_INNER_R,
  RING_OUTER_R,
  JUMP_RAMP,
  STATIC_BUILDINGS,
} from './worldMap.js';

function panel(ctx, x, y, w, h, bg = 'rgba(12, 6, 26, 0.78)', border = '#9e54cf') {
  const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
  ctx.fillStyle = bg;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
}

function txt(ctx, text, x, y, size, color, align = 'left', shadow = '#0b0314') {
  ctx.font = `bold ${Math.round(size)}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(text, Math.round(x) + 1.5, Math.round(y) + 1.5);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, Math.round(x), Math.round(y));
}

const GRIP_HEX = {
  green: '#49f28b',
  amber: '#ffcb47',
  red: '#ff4252',
  cyan: '#4ef5ff',
};

export function renderFreeRoamHUD(ctx, state, {
  cameraMode = 'CHASE',
  radioMode = 'RETRO',
  showTelemetry = true,
  timeSec = 0,
  trail = [],
} = {}) {
  const W = INTERNAL_WIDTH;
  const H = INTERNAL_HEIGHT;
  const vehicle = getVehicle(state.vehicleId);
  const surf = SURFACES[state.surface] || SURFACES.ASPHALT;

  // --- TOP-LEFT: Zone / Surface / Car / Drivetrain / Camera ---
  panel(ctx, 18, 18, 326, 102, 'rgba(12, 6, 26, 0.80)', '#b56bff');
  txt(ctx, 'FREE ROAM 3D', 32, 28, 22, '#ffe066', 'left');
  txt(ctx, `RAD:${radioMode}`, 332, 32, 13, '#4ef5ff', 'right');

  txt(ctx, state.zone || 'IRKUTSK PLAZA', 32, 56, 15, '#ffffff', 'left');
  // Surface pill badge
  ctx.fillStyle = surf.uiColor || '#b7bfd4';
  ctx.fillRect(204, 54, 126, 20);
  txt(ctx, surf.label, 267, 57, 13, '#0e071c', 'center', null);

  txt(ctx, `${vehicle.shortName} • ${state.drivetrainMode}`, 32, 82, 14, vehicle.accentColor || '#d8c3f5', 'left');
  const dtColor = state.activeDrivetrain === 'RWD' ? '#ff5ca8' : state.activeDrivetrain === 'AWD' ? '#4ef5ff' : '#ffe066';
  txt(ctx, `[${state.activeDrivetrain}] ${cameraMode}`, 332, 82, 13, dtColor, 'right');

  if (state.airborne) {
    const blink = Math.floor(timeSec * 8) % 2 === 0;
    panel(ctx, W / 2 - 92, 22, 184, 34, 'rgba(20, 8, 38, 0.85)', '#ffe066');
    txt(ctx, `AIR TIME ${state.airTime.toFixed(2)}s`, W / 2, 30, 17, blink ? '#ffe066' : '#4ef5ff', 'center');
  }

  // --- TOP-RIGHT: Retro Radar Minimap (148x148, clear of top DOM controls) ---
  const mapS = 148;
  const mapX = W - mapS - 18;
  const mapY = 54;
  panel(ctx, mapX, mapY, mapS, mapS, 'rgba(10, 6, 22, 0.86)', '#4ef5ff');

  const toMap = (wx, wz) => [
    mapX + ((wx / WORLD_SIZE) + 0.5) * mapS,
    mapY + ((wz / WORLD_SIZE) + 0.5) * mapS,
  ];

  // Baikal Ice Bay
  const [ix0, iz0] = toMap(-118, 92);
  const [ix1, iz1] = toMap(118, 168);
  ctx.fillStyle = 'rgba(100, 190, 232, 0.45)';
  ctx.fillRect(ix0, iz0, ix1 - ix0, iz1 - iz0);

  // Bokhan Gravel Pad
  const [gx0, gz0] = toMap(-144, -110);
  const [gx1, gz1] = toMap(-60, 62);
  ctx.fillStyle = 'rgba(168, 126, 78, 0.35)';
  ctx.fillRect(gx0, gz0, gx1 - gx0, gz1 - gz0);

  // Baikalskaya Hills Loop
  const [hx0, hz0] = toMap(60, -110);
  const [hx1, hz1] = toMap(144, 62);
  ctx.strokeStyle = 'rgba(200, 208, 226, 0.55)';
  ctx.lineWidth = 5;
  ctx.strokeRect(hx0, hz0, hx1 - hx0, hz1 - hz0);

  // Jump ramp highlight
  const [jx, jz] = toMap((JUMP_RAMP.minX + JUMP_RAMP.maxX) * 0.5, (JUMP_RAMP.topZ + JUMP_RAMP.baseZ) * 0.5);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(jx - 3, jz - 5, 6, 10);

  // Central Boulevard & Plaza
  const [bx0, bz0] = toMap(-12, -84);
  const [bx1, bz1] = toMap(12, 92);
  ctx.fillStyle = 'rgba(200, 206, 224, 0.65)';
  ctx.fillRect(bx0, bz0, bx1 - bx0, bz1 - bz0);

  // Baikal Ring roundabout
  const [rcx, rcz] = toMap(RING_CENTER.x, RING_CENTER.z);
  ctx.beginPath();
  ctx.arc(rcx, rcz, ((RING_INNER_R + RING_OUTER_R) * 0.5 / WORLD_SIZE) * mapS, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(220, 226, 240, 0.72)';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Buildings silhouettes
  ctx.fillStyle = 'rgba(255, 130, 190, 0.45)';
  for (const b of STATIC_BUILDINGS) {
    const [mbx, mbz] = toMap(b.x, b.z);
    ctx.fillRect(mbx - 3, mbz - 3, 6, 6);
  }

  // Heading trail
  if (trail.length > 1) {
    ctx.beginPath();
    trail.forEach(([tx, tz], i) => {
      const [mx, my] = toMap(tx, tz);
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.strokeStyle = 'rgba(78, 245, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Rotating player arrow
  const [px, py] = toMap(state.x, state.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-state.yaw);
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(0, 2.5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  txt(ctx, 'MAP', mapX + 8, mapY + 6, 11, '#cbb3eb', 'left');

  // --- BOTTOM-RIGHT: Speedometer, Gear, LED Tachometer & Nitro ---
  const brW = 290;
  const brH = 128;
  const brX = W - brW - 18;
  const brY = H - brH - 46;
  panel(ctx, brX, brY, brW, brH, 'rgba(12, 6, 26, 0.82)', '#9e54cf');

  const kmh = Math.round(state.speedKmh || 0);
  txt(ctx, String(kmh), brX + 165, brY + 12, 54, state.nitroActive ? '#4ef5ff' : '#ffffff', 'right');
  txt(ctx, 'KM/H', brX + 172, brY + 46, 14, '#cbb3eb', 'left');

  // Gear box indicator
  const gearLabel = state.gear === -1 ? 'R' : String(state.gear);
  const gearColor = state.gear === -1 ? '#ff6b6b' : state.rpmNorm > 0.88 ? '#ff4252' : '#ffe066';
  panel(ctx, brX + 216, brY + 14, 58, 52, 'rgba(22, 10, 42, 0.9)', gearColor);
  txt(ctx, gearLabel, brX + 245, brY + 19, 32, gearColor, 'center', null);
  txt(ctx, state.gearbox, brX + 245, brY + 51, 10, '#cbb3eb', 'center', null);

  // Multi-segment LED RPM bar
  const rpmSegs = 22;
  const lit = Math.round(state.rpmNorm * rpmSegs);
  const barX = brX + 16;
  const barY = brY + 76;
  const segW = 10;
  const segGap = 2;
  for (let i = 0; i < rpmSegs; i++) {
    let col = '#261838';
    if (i < lit) {
      if (i >= rpmSegs - 4) col = '#ff334b';
      else if (i >= rpmSegs - 8) col = '#ffcb47';
      else col = '#49f28b';
    }
    ctx.fillStyle = col;
    ctx.fillRect(barX + i * (segW + segGap), barY, segW, 18);
  }
  txt(ctx, `${Math.round(state.rpm)} RPM`, barX, barY + 21, 11, '#d8c3f5', 'left', null);

  // Nitro bar
  const nX = brX + 122;
  const nW = 152;
  const nY = brY + 102;
  ctx.fillStyle = '#241436';
  ctx.fillRect(nX, nY, nW, 12);
  const nFill = Math.max(0, Math.min(1, (state.nitro || 0) / 100));
  ctx.fillStyle = state.nitroActive ? '#ffffff' : '#4ef5ff';
  ctx.fillRect(nX, nY, nW * nFill, 12);
  ctx.strokeStyle = '#68d8ff';
  ctx.lineWidth = 1;
  ctx.strokeRect(nX + 0.5, nY + 0.5, nW - 1, 11);
  txt(ctx, 'N2O', nX - 32, nY, 11, '#4ef5ff', 'left', null);

  // --- BOTTOM-LEFT: Live 4-Wheel Physics Telemetry (toggle with H) ---
  if (showTelemetry) {
    const tlW = 358;
    const tlH = 128;
    const tlX = 18;
    const tlY = H - tlH - 46;
    panel(ctx, tlX, tlY, tlW, tlH, 'rgba(10, 6, 22, 0.84)', '#4ef5ff');

    // G-Force Circle
    const gx = tlX + 62;
    const gy = tlY + 64;
    const gr = 44;
    ctx.strokeStyle = 'rgba(180, 150, 225, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, gy, gr * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx - gr, gy); ctx.lineTo(gx + gr, gy);
    ctx.moveTo(gx, gy - gr); ctx.lineTo(gx, gy + gr);
    ctx.stroke();

    const gMax = 1.4;
    const dotX = gx + Math.max(-1, Math.min(1, state.gLat / gMax)) * (gr - 4);
    const dotY = gy + Math.max(-1, Math.min(1, -state.gLong / gMax)) * (gr - 4);
    ctx.fillStyle = Math.hypot(state.gLat, state.gLong) > 0.9 ? '#ff4252' : '#4ef5ff';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, 'G-FORCE', gx, tlY + 6, 11, '#cbb3eb', 'center', null);
    txt(ctx, `${state.gLat.toFixed(1)}G`, gx, tlY + 111, 10, '#4ef5ff', 'center', null);

    // 4-Wheel Load & Grip Diagram (FL / FR / RL / RR)
    const wx0 = tlX + 128;
    const wy0 = tlY + 20;
    const wheelOffsets = [
      { x: 0, y: 0 },   // FL
      { x: 46, y: 0 },  // FR
      { x: 0, y: 52 },  // RL
      { x: 46, y: 52 }, // RR
    ];
    // Axle lines
    ctx.strokeStyle = 'rgba(200, 180, 235, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx0 + 14, wy0 + 14, 46, 52);

    state.wheels.forEach((w, i) => {
      const o = wheelOffsets[i];
      const rx = wx0 + o.x;
      const ry = wy0 + o.y;
      const col = GRIP_HEX[w.gripColor] || '#49f28b';
      ctx.fillStyle = '#1b1128';
      ctx.fillRect(rx, ry, 28, 34);
      const fillH = Math.max(3, Math.round(w.loadNorm * 32));
      ctx.fillStyle = col;
      ctx.fillRect(rx + 2, ry + 32 - fillH, 24, fillH);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx + 0.5, ry + 0.5, 27, 33);
      txt(ctx, w.label, rx + 14, ry + 11, 10, '#0c0518', 'center', null);
    });
    txt(ctx, '4W GRIP', wx0 + 37, tlY + 6, 11, '#cbb3eb', 'center', null);

    // Slip Angle, Speed m/s, Input bars
    const rx0 = tlX + 224;
    txt(ctx, `SLIP  ${Math.abs(state.slipAngleDeg).toFixed(0)}°`, rx0, tlY + 18, 13, Math.abs(state.slipAngleDeg) > 13 ? '#ffcb47' : '#ffffff', 'left', null);
    txt(ctx, `SPD   ${state.speedMs.toFixed(1)} m/s`, rx0, tlY + 37, 13, '#d8c3f5', 'left', null);
    txt(ctx, `YAW   ${(state.yawRate * 57.3).toFixed(0)}°/s`, rx0, tlY + 56, 12, '#b9a3dc', 'left', null);

    const drawBar = (lbl, val, by, color) => {
      txt(ctx, lbl, rx0, by, 10, '#cbb3eb', 'left', null);
      ctx.fillStyle = '#241436';
      ctx.fillRect(rx0 + 34, by + 1, 86, 9);
      ctx.fillStyle = color;
      ctx.fillRect(rx0 + 34, by + 1, 86 * Math.max(0, Math.min(1, val)), 9);
    };
    drawBar('THR', state.throttle, tlY + 78, '#49f28b');
    drawBar('BRK', state.brake, tlY + 93, '#ff4252');
    drawBar('HBK', state.handbrake, tlY + 108, '#4ef5ff');
  }

  // --- BOTTOM CONTROL STRIP ---
  panel(ctx, 18, H - 38, W - 36, 26, 'rgba(10, 4, 22, 0.86)', '#4c2670');
  txt(
    ctx,
    'WASD: DRIVE   SPACE: HANDBRAKE   E: N2O   Q/SHIFT: GEAR   V: CAM   G: AWD/RWD   N: CAR   T: ZONE   H: TELEM   BKSP: RESET',
    W / 2,
    H - 31,
    12.5,
    '#d8c3f5',
    'center',
    null
  );
}
