// Crisp dynamic-resolution (640x360) canvas arcade HUD & menus for BAIKAL RUN
// Drawn directly onto the internal canvas so CRT curvature & scanlines apply to UI too.

import {
  INTERNAL_WIDTH,
  INTERNAL_HEIGHT,
  PLAYER_Z,
  SPEED_TO_KMH,
  NITRO_MAX,
  CHECKPOINT_BONUS,
  CRT_MODES,
  RADIO_MODES,
  SEGMENT_LENGTH,
} from '../config.js';
import { getBiome } from '../world/biomes.js';
import { LINEAR_ROUTE } from '../world/route.js';
import { getVehicle } from '../vehicles.js';

function drawText(ctx, text, x, y, size, color, align = 'left', shadow = '#0b0314') {
  const pxSize = Math.max(7, Math.round(size));
  ctx.font = `bold ${pxSize}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  if (shadow) {
    ctx.fillStyle = shadow;
    ctx.fillText(text, Math.round(x) + 1, Math.round(y) + 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, Math.round(x), Math.round(y));
}

function drawPanel(ctx, x, y, w, h, bg = 'rgba(16, 8, 32, 0.76)', border = '#9e54cf') {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = bg;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
}

function padNum(val, len) {
  return String(Math.max(0, Math.floor(val))).padStart(len, '0');
}

function hitTestBounds(bounds, x, y) {
  for (const row of bounds) {
    if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
      return row.index;
    }
  }
  return -1;
}

export class HUD {
  constructor() {
    this.titleRowBounds = [];
    this.settingsRowBounds = [];
    this.pauseRowBounds = [];
    this._stageCacheKey = '';
    this._cachedFirstSeg = null;
    this._stageStartIdx = 0;
    this._stageTargetIdx = 0;
    this._stageTargetIsFinish = false;
    this._stageForkObj = null;
  }

  _metrics() {
    const W = INTERNAL_WIDTH;
    const H = INTERNAL_HEIGHT;
    const s = Math.min(W / 480, H / 270);
    return { W, H, s, sx: (v) => Math.round(v * s) };
  }

  hitTestTitle(x, y) {
    return hitTestBounds(this.titleRowBounds, x, y);
  }

  hitTestSettings(x, y) {
    return hitTestBounds(this.settingsRowBounds, x, y);
  }

  hitTestPause(x, y) {
    return hitTestBounds(this.pauseRowBounds, x, y);
  }

  renderTitle(ctx, menuState, timeSec) {
    const { W, H, s, sx } = this._metrics();

    // Subtle atmospheric scrim so attract-mode road shines through
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, 'rgba(12, 4, 28, 0.62)');
    scrim.addColorStop(0.45, 'rgba(16, 6, 36, 0.30)');
    scrim.addColorStop(1, 'rgba(10, 3, 22, 0.80)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);

    // Chrome + violet retro logo: BAIKALBUN
    const titleY = sx(22) + Math.round(Math.sin(timeSec * 1.8) * sx(1.5));
    const titleText = 'BAIKALBUN';
    const titleSize = sx(36);
    ctx.font = `bold ${titleSize}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // Extruded retro depth shadow
    ctx.fillStyle = '#1b0530';
    ctx.fillText(titleText, Math.round(W / 2) + sx(3), titleY + sx(3));
    ctx.fillStyle = '#ff2a85';
    ctx.fillText(titleText, Math.round(W / 2) + sx(1), titleY + sx(1));

    // Metallic chrome/violet sunset gradient
    const grad = ctx.createLinearGradient(0, titleY, 0, titleY + sx(32));
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.32, '#e2beff');
    grad.addColorStop(0.48, '#662991');
    grad.addColorStop(0.55, '#ffe066');
    grad.addColorStop(0.78, '#ff3fa4');
    grad.addColorStop(1.0, '#9e54cf');
    ctx.fillStyle = grad;
    ctx.fillText(titleText, Math.round(W / 2), titleY);

    // Accent bars + subtitle
    ctx.fillStyle = '#ff3fa4';
    ctx.fillRect(Math.round(W / 2 - sx(114)), titleY + sx(36), sx(228), Math.max(2, sx(2)));
    ctx.fillStyle = '#4ef5ff';
    ctx.fillRect(Math.round(W / 2 - sx(86)), titleY + sx(39), sx(172), Math.max(1, Math.round(s)));

    const vehicle = getVehicle(menuState.vehicleId);
    const accent = vehicle.accentColor || '#e9d8ff';
    drawText(
      ctx,
      vehicle.subtitle,
      W / 2,
      titleY + sx(43),
      sx(8.2),
      accent,
      'center'
    );

    // Selectable arcade menu panel (7 rows including CAR, TRACK & SETTINGS)
    const crtLabel = CRT_MODES[menuState.crtIndex] || 'ARCADE';
    const modeLabel = menuState.mode === 'FREEROAM3D'
      ? 'FREE ROAM 3D'
      : menuState.mode === 'FREE'
        ? 'FREE CRUISE'
        : 'ARCADE';
    const trackIdx = Math.max(0, LINEAR_ROUTE.indexOf(menuState.startBiomeId || 'irkutsk'));
    const trackBiome = getBiome(LINEAR_ROUTE[trackIdx] || 'irkutsk');
    const isFreeRoam = menuState.mode === 'FREEROAM3D';
    const trackLabel = isFreeRoam
      ? 'PLAZA 3D'
      : `< ${trackIdx + 1}. ${(trackBiome && (trackBiome.shortName || trackBiome.name)) || 'ИРКУТСК'} >`;
    const rows = [
      { label: 'CAR', value: `< ${vehicle.name} >`, valueColor: accent },
      { label: 'MODE', value: `< ${modeLabel} >`, valueColor: isFreeRoam ? '#4ef5ff' : null },
      { label: 'TRACK', value: trackLabel, valueColor: isFreeRoam ? '#7d6b99' : '#7ef7a5' },
      { label: 'GEARBOX', value: `< ${menuState.gearbox} >`, valueColor: null },
      {
        label: 'CRT FILTER',
        value: `< ${crtLabel} >`,
        valueColor: crtLabel === 'OFF' ? '#5effb0' : null,
      },
      { label: 'SETTINGS', value: '► OPEN ◄', valueColor: '#4ef5ff', isSettings: true },
      { label: 'START RACE', value: null, isStart: true },
    ];

    const panelW = sx(276);
    const rowH = sx(13.0);
    const rowStep = sx(14.8);
    const padY = sx(5);
    const panelH = padY * 2 + rows.length * rowStep - (rowStep - rowH);
    const panelX = Math.round((W - panelW) / 2);
    const panelY = sx(88);
    drawPanel(ctx, panelX, panelY, panelW, panelH, 'rgba(14, 6, 30, 0.80)', '#b56bff');

    // Inner corner ticks
    ctx.fillStyle = '#4ef5ff';
    ctx.fillRect(panelX, panelY, sx(6), 1);
    ctx.fillRect(panelX + panelW - sx(6), panelY, sx(6), 1);
    ctx.fillRect(panelX, panelY + panelH - 1, sx(6), 1);
    ctx.fillRect(panelX + panelW - sx(6), panelY + panelH - 1, sx(6), 1);

    this.titleRowBounds = [];
    rows.forEach((row, i) => {
      const rx = panelX + sx(10);
      const ry = panelY + padY + i * rowStep;
      const rw = panelW - sx(20);
      const rh = rowH;
      const selected = menuState.selectedRow === i;

      this.titleRowBounds.push({ x: rx, y: ry, w: rw, h: rh, index: i });

      if (selected) {
        ctx.fillStyle = row.isStart
          ? 'rgba(255, 63, 164, 0.36)'
          : row.isSettings
            ? 'rgba(78, 245, 255, 0.22)'
            : 'rgba(158, 84, 207, 0.36)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = row.isStart ? '#ffe066' : '#4ef5ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      } else if (row.isStart) {
        ctx.fillStyle = 'rgba(255, 63, 164, 0.14)';
        ctx.fillRect(rx, ry, rw, rh);
      }

      if (row.isStart) {
        const blink = Math.floor(timeSec * 3.5) % 2 === 0;
        const textColor = selected ? (blink ? '#ffe066' : '#ffffff') : '#ff99cc';
        drawText(ctx, '► START RACE ◄', W / 2, ry + sx(2.5), sx(9.5), textColor, 'center');
      } else {
        drawText(ctx, row.label, rx + sx(7), ry + sx(3), sx(8.5), selected ? '#ffffff' : '#cbb3eb', 'left');
        const valColor = row.valueColor || (selected ? '#4ef5ff' : '#ffe066');
        drawText(ctx, row.value, rx + rw - sx(7), ry + sx(3), sx(8.5), valColor, 'right');
      }
    });

    // Compact vehicle stat strip directly below menu panel (clear of bottom legend!)
    const statY = panelY + panelH + sx(5);
    const statH = sx(16);
    drawPanel(ctx, panelX, statY, panelW, statH, 'rgba(12, 5, 26, 0.78)', '#6d3b9e');
    const st = vehicle.stats || { speed: 4, accel: 4, grip: 4, ice: 4 };
    const statItems = [
      ['SPD', st.speed],
      ['ACC', st.accel],
      ['GRP', st.grip],
      ['ICE', st.ice],
    ];
    const colW = panelW / statItems.length;
    statItems.forEach(([label, val], idx) => {
      const cx0 = panelX + idx * colW + sx(8);
      drawText(ctx, label, cx0, statY + sx(4.5), sx(6.8), '#c7b0e8', 'left', null);
      const pipX0 = cx0 + sx(20);
      const pipW = Math.max(2, sx(4.4));
      const pipH = Math.max(4, sx(6.5));
      const pipStep = sx(6);
      for (let p = 0; p < 5; p++) {
        ctx.fillStyle = p < val ? accent : '#2a1640';
        ctx.fillRect(Math.round(pipX0 + p * pipStep), Math.round(statY + sx(4.8)), pipW, pipH);
      }
    });

    // Controls legend strip
    const legendH = sx(17);
    const legendY = H - sx(23);
    drawPanel(ctx, sx(16), legendY, W - sx(32), legendH, 'rgba(10, 4, 22, 0.84)', '#4c2670');
    drawText(
      ctx,
      'WASD/ARROWS: DRIVE   SPACE: DRIFT   E: N2O   Q/SHIFT: GEAR   C: CRT   R: RADIO   M: MUTE',
      W / 2,
      legendY + sx(4.5),
      sx(7.0),
      '#d8c3f5',
      'center',
      null
    );
  }

  renderSettings(ctx, settingsState, timeSec) {
    const { W, H, sx } = this._metrics();

    // Backdrop scrim
    ctx.fillStyle = 'rgba(8, 2, 18, 0.72)';
    ctx.fillRect(0, 0, W, H);

    const crtMode = settingsState.crtMode || 'ARCADE';
    const crtOff = crtMode === 'OFF';
    const radioMode = settingsState.radioMode || RADIO_MODES[0];

    const rows = [
      {
        label: 'CRT FILTER',
        value: `< ${crtMode} >`,
        valueColor: crtOff ? '#5effb0' : '#ffe066',
      },
      {
        label: crtOff ? 'SCANLINES (OFF)' : 'SCANLINES',
        value: `< ${settingsState.scanlines ? 'ON' : 'OFF'} >`,
        valueColor: crtOff ? '#7d6e96' : settingsState.scanlines ? '#4ef5ff' : '#ff99b8',
        dim: crtOff,
      },
      {
        label: crtOff ? 'CRT CURVE (OFF)' : 'CRT CURVE',
        value: `< ${settingsState.curvature ? 'ON' : 'OFF'} >`,
        valueColor: crtOff ? '#7d6e96' : settingsState.curvature ? '#4ef5ff' : '#ff99b8',
        dim: crtOff,
      },
      {
        label: 'RADIO',
        value: `< ${radioMode} >`,
        valueColor: radioMode === 'OFF' ? '#ff99b8' : '#4ef5ff',
      },
      {
        label: 'MUSIC VOL',
        value: `< ${Math.round((settingsState.musicVolume ?? 1.0) * 100)}% >`,
        valueColor: (settingsState.musicVolume ?? 1.0) > 0 ? '#5effb0' : '#ff99b8',
      },
      {
        label: 'SFX VOL',
        value: `< ${Math.round((settingsState.sfxVolume ?? 0.5) * 100)}% >`,
        valueColor: '#4ef5ff',
      },
      {
        label: 'SOUND MUTE',
        value: `< ${settingsState.muted ? 'MUTED' : 'ON'} >`,
        valueColor: settingsState.muted ? '#ff99b8' : '#5effb0',
      },
      {
        label: '◄ BACK',
        value: null,
        isBack: true,
      },
    ];

    const panelW = sx(286);
    const headerH = sx(34);
    const rowH = sx(15.5);
    const rowStep = sx(18);
    const footerH = sx(18);
    const panelH = headerH + rows.length * rowStep + footerH + sx(8);
    const px = Math.round((W - panelW) / 2);
    const py = Math.round((H - panelH) / 2);

    drawPanel(ctx, px, py, panelW, panelH, 'rgba(14, 6, 30, 0.94)', '#4ef5ff');

    // Top accent stripe
    ctx.fillStyle = '#ff3fa4';
    ctx.fillRect(px + 1, py + 1, panelW - 2, sx(2));

    drawText(ctx, 'SETTINGS  /  НАСТРОЙКИ', W / 2, py + sx(10), sx(12), '#ffe066', 'center');
    drawText(
      ctx,
      crtOff ? 'CRT DISABLED — RAW PIXEL OUTPUT' : 'DISPLAY & AUDIO CONFIGURATION',
      W / 2,
      py + sx(23),
      sx(6.8),
      crtOff ? '#5effb0' : '#c7b0e8',
      'center',
      null
    );

    this.settingsRowBounds = [];
    rows.forEach((row, i) => {
      const rx = px + sx(14);
      const ry = py + headerH + sx(4) + i * rowStep;
      const rw = panelW - sx(28);
      const rh = rowH;
      const selected = settingsState.selectedRow === i;

      this.settingsRowBounds.push({ x: rx, y: ry, w: rw, h: rh, index: i });

      if (selected) {
        ctx.fillStyle = row.isBack ? 'rgba(255, 63, 164, 0.30)' : 'rgba(78, 245, 255, 0.20)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = row.isBack ? '#ffe066' : '#4ef5ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      } else if (row.isBack) {
        ctx.fillStyle = 'rgba(158, 84, 207, 0.16)';
        ctx.fillRect(rx, ry, rw, rh);
      }

      if (row.isBack) {
        const blink = Math.floor(timeSec * 3.5) % 2 === 0;
        drawText(
          ctx,
          row.label,
          W / 2,
          ry + sx(4.5),
          sx(9.5),
          selected ? (blink ? '#ffe066' : '#ffffff') : '#e6c8ff',
          'center'
        );
      } else {
        const labelColor = selected ? '#ffffff' : row.dim ? '#8a7a9e' : '#d8c3f5';
        drawText(ctx, row.label, rx + sx(8), ry + sx(4.5), sx(9), labelColor, 'left');
        drawText(
          ctx,
          row.value,
          rx + rw - sx(8),
          ry + sx(4.5),
          sx(9),
          selected ? (row.valueColor || '#4ef5ff') : (row.valueColor || '#ffe066'),
          'right'
        );
      }
    });

    // Footer hint
    drawText(
      ctx,
      '↑↓ SELECT   ←→ / CLICK CHANGE   ESC: BACK   SAVED',
      W / 2,
      py + panelH - sx(13),
      sx(6.5),
      '#a997c4',
      'center',
      null
    );
  }

  _ensureStageCache(road, player, carSegIdx) {
    if (!road || !road.segments || road.segments.length === 0) {
      this._stageStartIdx = 0;
      this._stageTargetIdx = 0;
      this._stageTargetIsFinish = false;
      this._stageForkObj = null;
      return;
    }

    const segs = road.segments;
    const firstSeg = segs[0];
    const cacheKey = `${player.stage}|${player.biomeId}|${player.mode}|${segs.length}`;
    if (this._stageCacheKey === cacheKey && this._cachedFirstSeg === firstSeg) {
      // If a cached fork became committed (should also bump stage/len), refresh
      if (!this._stageForkObj || !this._stageForkObj.committed) {
        return;
      }
    }

    const safeIdx = Math.max(0, Math.min(segs.length - 1, carSegIdx));
    let startIdx = safeIdx;
    while (
      startIdx > 0 &&
      segs[startIdx - 1] &&
      segs[startIdx - 1].biomeId === player.biomeId &&
      !(segs[startIdx - 1].fork && segs[startIdx - 1].fork.committed)
    ) {
      startIdx--;
    }

    let targetIdx = segs.length - 1;
    let isFinish = false;
    let forkObj = null;
    for (let i = safeIdx; i < segs.length; i++) {
      const s = segs[i];
      if (!s) continue;
      if (s.isCheckpoint && !s.checkpointTriggered) {
        targetIdx = i;
        break;
      }
      if (s.isFinish) {
        targetIdx = i;
        isFinish = true;
        break;
      }
    }

    this._stageCacheKey = cacheKey;
    this._cachedFirstSeg = firstSeg;
    this._stageStartIdx = startIdx;
    this._stageTargetIdx = Math.max(startIdx + 1, targetIdx);
    this._stageTargetIsFinish = isFinish;
    this._stageForkObj = forkObj;
  }

  _findUpcomingFork(road, player, carSegIdx) {
    if (!this._stageForkObj || this._stageForkObj.committed) return null;
    if (this._stageTargetIdx - carSegIdx <= 120 && carSegIdx <= this._stageTargetIdx + 120) {
      return this._stageForkObj;
    }
    return null;
  }

  renderInGame(ctx, player, road, timeSec, radioMode) {
    const { W, H, sx } = this._metrics();
    const biome = getBiome(player.biomeId);
    const carZ = player.z + PLAYER_Z;
    const carSegIdx = Math.floor(carZ / SEGMENT_LENGTH);
    this._ensureStageCache(road, player, carSegIdx);

    // --- TOP-LEFT: TIME / CRUISE + SCORE + BIOME (+ ARCADE HP BAR) ---
    const isArcadeMode = player.mode === 'ARCADE';
    const tlW = sx(134);
    const tlH = isArcadeMode ? sx(56) : sx(44);
    drawPanel(ctx, sx(8), sx(8), tlW, tlH, 'rgba(14, 6, 30, 0.74)', '#9e54cf');

    if (isArcadeMode) {
      const lowTime = player.time <= 10;
      const timeBlink = lowTime && Math.floor(timeSec * 6) % 2 === 0;
      drawText(ctx, 'TIME', sx(14), sx(12), sx(8), '#cbb3eb', 'left');
      drawText(
        ctx,
        String(Math.max(0, Math.ceil(player.time))).padStart(2, '0'),
        sx(48),
        sx(10),
        sx(14),
        timeBlink ? '#ff3366' : lowTime ? '#ffae42' : '#ffe066',
        'left'
      );
    } else {
      drawText(ctx, 'CRUISE', sx(14), sx(12), sx(10.5), '#4ef5ff', 'left');
    }

    drawText(ctx, 'SCR', sx(14), sx(28), sx(8), '#cbb3eb', 'left');
    drawText(ctx, padNum(player.score, 6), sx(38), sx(27), sx(9.5), '#ffffff', 'left');

    drawText(
      ctx,
      (biome && biome.shortName ? biome.shortName : player.biomeId).toUpperCase(),
      sx(14),
      sx(40),
      sx(8),
      '#d69ef7',
      'left'
    );

    if (isArcadeMode) {
      const maxHp = player.maxHealth || 100;
      const hpRatio = Math.max(0, Math.min(1, (player.health ?? maxHp) / maxHp));
      const hpY = sx(51);
      const hpBarX = sx(32);
      const hpBarW = tlW - sx(30);
      const hpBarH = Math.max(4, sx(6.5));
      const lowHpBlink = hpRatio < 0.30 && Math.floor(timeSec * 9) % 2 === 0;
      const hpCol = hpRatio > 0.55
        ? '#3ef09c'
        : hpRatio > 0.30
          ? '#ffe066'
          : (lowHpBlink ? '#ff6b81' : '#ff2e55');
      drawText(ctx, 'HP', sx(14), hpY - sx(0.5), sx(6.8), hpRatio < 0.30 ? '#ff6b81' : '#cbb3eb', 'left', null);
      ctx.fillStyle = '#1b0d2d';
      ctx.fillRect(hpBarX, hpY, hpBarW, hpBarH);
      const hpFillW = Math.round(hpBarW * hpRatio);
      if (hpFillW > 0) {
        ctx.fillStyle = hpCol;
        ctx.fillRect(hpBarX, hpY, hpFillW, hpBarH);
      }
      ctx.strokeStyle = hpRatio < 0.30 ? '#ff2e55' : '#9e54cf';
      ctx.lineWidth = 1;
      ctx.strokeRect(hpBarX + 0.5, hpY + 0.5, hpBarW - 1, hpBarH - 1);
    }

    // --- TOP-RIGHT: STAGE + RADIO + STAGE PROGRESS / NEXT KM (clear of DOM #overlay-controls bar) ---
    const trW = sx(108);
    const trH = sx(45);
    const trX = W - trW - sx(8);
    const trY = sx(24);
    drawPanel(ctx, trX, trY, trW, trH, 'rgba(14, 6, 30, 0.76)', '#6d3b9e');
    const stageStr = player.mode === 'ARCADE'
      ? `STAGE ${player.stage}/${LINEAR_ROUTE.length}`
      : `STAGE ${player.stage}`;
    drawText(ctx, stageStr, W - sx(14), trY + sx(4), sx(8.5), '#ffe066', 'right');
    drawText(ctx, `RAD:${radioMode || 'OFF'}`, W - sx(14), trY + sx(14), sx(7.5), '#4ef5ff', 'right');

    const segSpan = Math.max(1, this._stageTargetIdx - this._stageStartIdx);
    const progress = Math.max(0, Math.min(1, (carSegIdx - this._stageStartIdx) / segSpan));
    const unitsToKm = SPEED_TO_KMH / 3600;
    const remainingUnits = Math.max(0, this._stageTargetIdx * SEGMENT_LENGTH - carZ);
    const remainingKm = (remainingUnits * unitsToKm).toFixed(1);
    const nextLabel = this._stageTargetIsFinish ? `FIN: ${remainingKm} KM` : `NEXT: ${remainingKm} KM`;
    drawText(ctx, nextLabel, W - sx(14), trY + sx(25), sx(7.5), '#e9d8ff', 'right');

    const pbX = trX + sx(6);
    const pbY = trY + sx(36);
    const pbW = trW - sx(12);
    const pbH = Math.max(3, sx(4.5));
    ctx.fillStyle = '#1b0d2d';
    ctx.fillRect(pbX, pbY, pbW, pbH);
    const fillW = Math.round(pbW * progress);
    if (fillW > 0) {
      if (!this._progGrad || this._progGradKey !== `${pbX}|${pbW}`) {
        const pGrad = ctx.createLinearGradient(pbX, 0, pbX + pbW, 0);
        pGrad.addColorStop(0, '#9e54cf');
        pGrad.addColorStop(0.65, '#4ef5ff');
        pGrad.addColorStop(1, '#ffe066');
        this._progGrad = pGrad;
        this._progGradKey = `${pbX}|${pbW}`;
      }
      ctx.fillStyle = this._progGrad;
      ctx.fillRect(pbX, pbY, fillW, pbH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.min(pbX + pbW - 1, pbX + fillW - 1), pbY, 1, pbH);
    }
    ctx.strokeStyle = 'rgba(158, 84, 207, 0.75)';
    ctx.strokeRect(pbX + 0.5, pbY + 0.5, pbW - 1, pbH - 1);

    // --- TOP-CENTER: FORK DIRECTION BANNER or TUNNEL BADGE ---
    const upcomingFork = this._findUpcomingFork(road, player, carSegIdx);
    const curSeg = road && typeof road.findSegment === 'function'
      ? road.findSegment(carZ)
      : null;
    const activeTunnel = curSeg && curSeg.tunnel ? curSeg.tunnel : null;

    let flashY = sx(14);

    if (upcomingFork) {
      const leftB = getBiome(upcomingFork.leftBiome);
      const rightB = getBiome(upcomingFork.rightBiome);
      const leftName = (leftB && leftB.shortName ? leftB.shortName : upcomingFork.leftBiome).toUpperCase();
      const rightName = (rightB && rightB.shortName ? rightB.shortName : upcomingFork.rightBiome).toUpperCase();
      const blink = Math.floor(timeSec * 5) % 2 === 0;
      const choosingLeft = player.x < 0;

      const bw = sx(208);
      const bh = sx(25);
      const bx = Math.round((W - bw) / 2);
      drawPanel(
        ctx,
        bx,
        sx(8),
        bw,
        bh,
        'rgba(18, 8, 36, 0.88)',
        blink ? '#ffe066' : '#ff3fa4'
      );
      drawText(
        ctx,
        `← ${leftName}`,
        bx + sx(8),
        sx(17),
        sx(8),
        choosingLeft ? '#4ef5ff' : '#a997c4',
        'left'
      );
      drawText(ctx, '|', W / 2, sx(17), sx(8), '#ff3fa4', 'center');
      drawText(
        ctx,
        `${rightName} →`,
        bx + bw - sx(8),
        sx(17),
        sx(8),
        !choosingLeft ? '#4ef5ff' : '#a997c4',
        'right'
      );
      drawText(ctx, 'CHOOSE ROUTE', W / 2, sx(10), sx(6.5), blink ? '#ffe066' : '#ffffff', 'center');
      flashY = sx(38);
    } else if (activeTunnel) {
      const tunnelName = (activeTunnel.name || 'ТОННЕЛЬ').toUpperCase();
      const isNeon = activeTunnel.style === 'neon';
      const badgeText = `▲ ${tunnelName} ▲`;
      const bw = Math.max(sx(144), sx(12 * badgeText.length * 0.56 + 24));
      const bh = sx(18);
      const bx = Math.round((W - bw) / 2);
      const borderCol = isNeon ? '#4ef5ff' : '#ffb84d';
      const textCol = isNeon ? '#ff94e0' : '#ffe066';
      drawPanel(ctx, bx, sx(8), bw, bh, 'rgba(12, 8, 22, 0.82)', borderCol);
      drawText(ctx, badgeText, W / 2, sx(13), sx(8), textCol, 'center');
      flashY = sx(31);
    }

    // --- CHECKPOINT / NEAR MISS FLASHES ---
    if (player.checkpointFlash > 0) {
      const blink = Math.floor(timeSec * 10) % 2 === 0;
      const msg = player.mode === 'ARCADE'
        ? `CHECKPOINT +${CHECKPOINT_BONUS}S`
        : 'STAGE CLEAR!';
      const cw = sx(176);
      const ch = sx(19);
      drawPanel(ctx, Math.round(W / 2 - cw / 2), flashY, cw, ch, 'rgba(30, 12, 54, 0.90)', '#ffe066');
      drawText(ctx, msg, W / 2, flashY + sx(5), sx(10), blink ? '#ffffff' : '#ffe066', 'center');
      flashY += ch + sx(4);
    }

    if (player.oncomingNearMissFlash > 0) {
      const ow = sx(178);
      const oh = sx(16);
      drawPanel(ctx, Math.round(W / 2 - ow / 2), flashY, ow, oh, 'rgba(62, 16, 48, 0.92)', '#ffe066');
      drawText(ctx, 'ONCOMING NEAR MISS! +400', W / 2, flashY + sx(4), sx(8), '#ffe066', 'center');
      flashY += oh + sx(4);
    } else if (player.nearMissFlash > 0) {
      const nw = sx(132);
      const nh = sx(16);
      drawPanel(ctx, Math.round(W / 2 - nw / 2), flashY, nw, nh, 'rgba(20, 40, 56, 0.88)', '#4ef5ff');
      drawText(ctx, 'NEAR MISS! +250', W / 2, flashY + sx(4), sx(8), '#4ef5ff', 'center');
      flashY += nh + sx(4);
    }

    if (player.pickupFlash > 0) {
      const pw = sx(146);
      const ph = sx(16);
      drawPanel(ctx, Math.round(W / 2 - pw / 2), flashY, pw, ph, 'rgba(12, 42, 60, 0.90)', '#4ef5ff');
      drawText(ctx, '⚡ +N2O PICKUP! +300', W / 2, flashY + sx(4), sx(8), '#ffe066', 'center');
      flashY += ph + sx(4);
    }

    if (player.babrHitFlash > 0) {
      const bw = sx(162);
      const bh = sx(17);
      drawPanel(ctx, Math.round(W / 2 - bw / 2), flashY, bw, bh, 'rgba(72, 16, 16, 0.92)', '#ff5252');
      drawText(ctx, '⚠ СБИТ БАБР! -500', W / 2, flashY + sx(4), sx(8.5), '#ffd166', 'center');
    }

    // --- BOTTOM-LEFT: MINI ROUTE PYRAMID ---
    this._renderRoutePyramid(ctx, player, sx(8), H - sx(58));

    // --- BOTTOM-RIGHT: SPEEDOMETER, RPM, GEAR, NITRO, ICE GRIP ---
    this._renderDashCluster(ctx, player, biome, timeSec);
  }

  _renderRoutePyramid(ctx, player, x, y) {
    const { sx } = this._metrics();
    const panelW = sx(106);
    const panelH = sx(34);
    const py = y + sx(16);
    drawPanel(ctx, x, py, panelW, panelH, 'rgba(12, 6, 26, 0.74)', '#6d3b9e');
    drawText(ctx, 'ROUTE', x + panelW / 2, py + sx(3), sx(6.5), '#b89ad9', 'center', null);

    const route = LINEAR_ROUTE;
    const visited = new Set(player.visitedBiomes || []);
    const startX = x + sx(10);
    const stepX = (panelW - sx(20)) / Math.max(1, route.length - 1);
    const lineY = Math.round(py + sx(19));

    // Connecting highway line
    ctx.strokeStyle = 'rgba(158, 84, 207, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(startX, lineY);
    ctx.lineTo(startX + stepX * (route.length - 1), lineY);
    ctx.stroke();

    const shortLabels = {
      irkutsk: 'ИРК',
      taiga: 'БОХ',
      baikal_coast: 'БЙК',
      olkhon: 'ОЛХ',
      baikal_ice: 'ЛЁД',
      retrowave: 'РЕТ',
      vaporwave: 'ВАП',
    };

    route.forEach((id, idx) => {
      const nx = Math.round(startX + idx * stepX);
      const isCurrent = player.biomeId === id;
      const isVisited = visited.has(id);

      if (isCurrent) {
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(nx - sx(4), lineY - sx(4), sx(8), sx(8));
        ctx.fillStyle = '#ff3fa4';
        ctx.fillRect(nx - sx(2), lineY - sx(2), sx(4), sx(4));
      } else if (isVisited) {
        ctx.fillStyle = '#4ef5ff';
        ctx.fillRect(nx - sx(3), lineY - sx(3), sx(6), sx(6));
      } else {
        ctx.fillStyle = '#4a3566';
        ctx.fillRect(nx - sx(2), lineY - sx(2), sx(4), sx(4));
      }
      drawText(ctx, shortLabels[id] || '', nx, py + sx(25), sx(5.6), isCurrent ? '#ffe066' : '#a997c4', 'center', null);
    });
  }

  _renderDashCluster(ctx, player, biome, timeSec) {
    const { W, H, sx } = this._metrics();

    const panelW = sx(118);
    const panelH = sx(56);
    const px = W - panelW - sx(8);
    const py = H - panelH - sx(8);

    // ICE GRIP! & DRIFT +N2O indicators stacked cleanly above cluster
    const isIce = player.biomeId === 'baikal_ice' || Boolean(biome && biome.physics && biome.physics.ice);
    let badgeTopY = py - sx(18);
    if (isIce) {
      const blink = Math.floor(timeSec * 6) % 2 === 0;
      const iw = panelW - sx(14);
      const ih = sx(15);
      drawPanel(
        ctx,
        px + sx(14),
        badgeTopY,
        iw,
        ih,
        blink ? 'rgba(20, 75, 118, 0.92)' : 'rgba(12, 36, 68, 0.85)',
        '#7ef9ff'
      );
      drawText(
        ctx,
        '❄ ICE GRIP!',
        px + sx(14) + iw / 2,
        badgeTopY + sx(4),
        sx(8),
        blink ? '#ffffff' : '#7ef9ff',
        'center'
      );
      badgeTopY -= sx(17);
    }
    if (player.driftBoostTimer > 0) {
      const bw = panelW - sx(14);
      const dh = sx(15);
      drawPanel(ctx, px + sx(14), badgeTopY, bw, dh, 'rgba(18, 48, 72, 0.94)', '#ffe066');
      drawText(ctx, '⚡ DRIFT BOOST!', px + sx(14) + bw / 2, badgeTopY + sx(4), sx(7.5), '#ffe066', 'center');
    } else if (player.driftActive) {
      const isPower = Math.abs(player.driftAngle || 0) > 0.18;
      const dw = panelW - sx(14);
      const dh = sx(15);
      drawPanel(ctx, px + sx(14), badgeTopY, dw, dh, isPower ? 'rgba(66, 16, 86, 0.94)' : 'rgba(42, 12, 58, 0.90)', isPower ? '#ffe066' : '#4ef5ff');
      drawText(ctx, isPower ? '🔥 DRIFT +N2O!' : 'DRIFT +N2O', px + sx(14) + dw / 2, badgeTopY + sx(4), sx(7.5), isPower ? '#ffe066' : '#4ef5ff', 'center');
    }

    drawPanel(
      ctx,
      px,
      py,
      panelW,
      panelH,
      'rgba(14, 6, 30, 0.80)',
      player.nitroActive ? '#4ef5ff' : '#9e54cf'
    );

    // Speedometer
    const kmh = Math.round(Math.max(0, player.speed * SPEED_TO_KMH));
    drawText(
      ctx,
      String(kmh).padStart(3, ' '),
      px + sx(56),
      py + sx(5),
      sx(19),
      player.nitroActive ? '#4ef5ff' : '#ffffff',
      'right'
    );
    drawText(ctx, 'KM/H', px + sx(60), py + sx(14), sx(7.5), '#c7b0e8', 'left');

    // Gear badge (A1..A6 / M1..M6) with crisp flash on every automatic & manual shift!
    const gx = px + panelW - sx(31);
    const gy = py + sx(6);
    const gw = sx(24);
    const gh = sx(17);
    const gearNum = player.gearIndex || 1;
    const isShifting = (player.shiftTimer || 0) > 0;
    const gearText = `${player.gearbox === 'AT' ? 'A' : 'M'}${gearNum}`;
    ctx.fillStyle = isShifting ? '#ff3fa4' : (gearNum >= (player.gearCount || 5) ? '#552175' : '#3a1b5e');
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = isShifting ? '#ffe066' : (player.gearbox === 'AT' ? '#4ef5ff' : '#ffe066');
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
    drawText(ctx, gearText, gx + gw / 2, gy + sx(4.5), sx(9), isShifting ? '#fff7a8' : '#ffffff', 'center');

    // RPM segmented tachometer + numeric x1000 readout (0.9K..6.8K, redline > 0.86)
    const rpm = Math.max(0, Math.min(1, player.rpm || 0));
    const rpmK = (0.9 + rpm * 5.9).toFixed(1);
    const rpmLabelX = px + sx(6);
    const rpmY = py + sx(28);
    drawText(ctx, `${rpmK}K`, rpmLabelX, rpmY + sx(1), sx(6.3), rpm > 0.86 ? '#ff3f7f' : '#c9b2e8', 'left', null);

    const bars = 12;
    const filledBars = Math.round(rpm * bars);
    const rpmStartX = px + sx(27);
    const rpmStep = sx(7.1);
    const rpmBarW = sx(5);
    const rpmBarH = sx(8);
    for (let i = 0; i < bars; i++) {
      const bx = Math.round(rpmStartX + i * rpmStep);
      const on = i < filledBars;
      let col = '#2a1640';
      if (on) {
        if (i < 6) col = '#3ef09c';
        else if (i < 9) col = '#ffe066';
        else col = '#ff2e7a';
      }
      ctx.fillStyle = col;
      ctx.fillRect(bx, rpmY, rpmBarW, rpmBarH);
    }

    // Glowing NITRO bar
    const nRatio = Math.max(0, Math.min(1, (player.nitro || 0) / NITRO_MAX));
    const ny = py + sx(41);
    drawText(ctx, 'N2O', px + sx(6), ny + sx(1), sx(6.5), player.nitroActive ? '#4ef5ff' : '#b89ad9', 'left', null);
    const barX = px + sx(27);
    const barW = sx(84);
    const barH = sx(9);
    ctx.fillStyle = '#1b0d2d';
    ctx.fillRect(barX, ny, barW, barH);
    const fillW = Math.round(barW * nRatio);
    if (fillW > 0) {
      const nKey = `${barX}|${barW}|${player.nitroActive ? 1 : 0}`;
      if (!this._nitroGrad || this._nitroGradKey !== nKey) {
        const nGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        nGrad.addColorStop(0, '#7a2fff');
        nGrad.addColorStop(0.6, '#4ef5ff');
        nGrad.addColorStop(1, player.nitroActive ? '#ffffff' : '#ff3fa4');
        this._nitroGrad = nGrad;
        this._nitroGradKey = nKey;
      }
      ctx.fillStyle = this._nitroGrad;
      ctx.fillRect(barX, ny, fillW, barH);
    }
    ctx.strokeStyle = player.nitroActive ? '#ffffff' : '#4ef5ff';
    ctx.strokeRect(barX + 0.5, ny + 0.5, barW - 1, barH - 1);
  }

  renderPause(ctx, selectedRow = 0) {
    const { W, H, sx } = this._metrics();
    ctx.fillStyle = 'rgba(10, 4, 24, 0.62)';
    ctx.fillRect(0, 0, W, H);

    const rows = ['RESUME', 'SETTINGS', 'RESTART RACE', 'MAIN MENU'];
    const panelW = sx(212);
    const headerH = sx(32);
    const rowH = sx(17);
    const rowStep = sx(20);
    const footerH = sx(16);
    const panelH = headerH + rows.length * rowStep + footerH + sx(6);
    const px = Math.round((W - panelW) / 2);
    const py = Math.round((H - panelH) / 2);

    drawPanel(ctx, px, py, panelW, panelH, 'rgba(16, 7, 34, 0.94)', '#4ef5ff');
    drawText(ctx, 'PAUSED', W / 2, py + sx(9), sx(17), '#ffe066', 'center');

    this.pauseRowBounds = [];
    rows.forEach((label, i) => {
      const rx = px + sx(16);
      const ry = py + headerH + sx(4) + i * rowStep;
      const rw = panelW - sx(32);
      const rh = rowH;
      const selected = selectedRow === i;

      this.pauseRowBounds.push({ x: rx, y: ry, w: rw, h: rh, index: i });

      if (selected) {
        ctx.fillStyle = i === 0
          ? 'rgba(78, 245, 255, 0.24)'
          : i === 1
            ? 'rgba(158, 84, 207, 0.34)'
            : 'rgba(255, 63, 164, 0.28)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = i === 0 ? '#ffe066' : '#4ef5ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      }

      const display = selected ? `► ${label} ◄` : label;
      const color = selected ? (i === 0 ? '#ffe066' : '#ffffff') : '#d8c3f5';
      drawText(ctx, display, W / 2, ry + sx(4), sx(9.5), color, 'center');
    });

    drawText(ctx, '↑↓ SELECT   ENTER/CLICK   ESC: RESUME', W / 2, py + panelH - sx(12), sx(6.5), '#a997c4', 'center', null);
  }

  renderEndScreen(ctx, player) {
    const { W, H, sx } = this._metrics();
    ctx.fillStyle = 'rgba(10, 3, 24, 0.68)';
    ctx.fillRect(0, 0, W, H);

    const won = Boolean(player.finished);
    const panelW = sx(304);
    const panelH = sx(178);
    const px = Math.round((W - panelW) / 2);
    const py = Math.round((H - panelH) / 2);
    drawPanel(ctx, px, py, panelW, panelH, 'rgba(16, 6, 34, 0.94)', won ? '#ffe066' : '#ff3fa4');

    drawText(
      ctx,
      won ? 'ФИНИШ!' : 'GAME OVER',
      W / 2,
      py + sx(10),
      sx(21),
      won ? '#ffe066' : '#ff3fa4',
      'center'
    );
    drawText(
      ctx,
      won ? 'BAIKALBUN ПРОЙДЕН!' : (player.gameOverReason === 'hp' ? 'VEHICLE WRECKED • SIGNAL LOST' : 'ВРЕМЯ ВЫШЛО'),
      W / 2,
      py + sx(34),
      sx(8.5),
      won ? '#4ef5ff' : '#ffb3d1',
      'center'
    );

    const kmNum = (player.distance || player.z || 0) * (SPEED_TO_KMH / 3600);
    const km = kmNum.toFixed(1);
    const elapsed = Math.max(0, player.elapsedTime || 0);
    const mm = Math.floor(elapsed / 60);
    const ss = (elapsed % 60).toFixed(1).padStart(4, '0');
    const timeStr = `${String(mm).padStart(2, '0')}:${ss}`;
    const avgKmh = elapsed > 0.5 ? Math.round((kmNum / elapsed) * 3600) : 0;
    const topKmh = Math.round(player.topSpeedKmh || 0);
    const leftX = px + sx(20);
    const rightX = px + panelW - sx(20);

    drawText(ctx, 'ВРЕМЯ ЗАЕЗДА', leftX, py + sx(52), sx(9), '#c7b0e8', 'left');
    drawText(ctx, timeStr, rightX, py + sx(52), sx(9.5), won ? '#ffe066' : '#ffffff', 'right');

    drawText(ctx, 'СР. / МАКС. СКОРОСТЬ', leftX, py + sx(67), sx(8.5), '#c7b0e8', 'left');
    drawText(ctx, `${avgKmh} / ${topKmh} КМ/Ч`, rightX, py + sx(67), sx(9), '#4ef5ff', 'right');

    drawText(ctx, 'ДИСТАНЦИЯ', leftX, py + sx(82), sx(8.5), '#c7b0e8', 'left');
    drawText(ctx, `${km} КМ`, rightX, py + sx(82), sx(9), '#4ef5ff', 'right');

    drawText(ctx, 'СЧЁТ', leftX, py + sx(97), sx(8.5), '#c7b0e8', 'left');
    drawText(ctx, padNum(player.score, 6), rightX, py + sx(97), sx(9), '#ffffff', 'right');

    const endVehicle = getVehicle(player.vehicleId);
    drawText(ctx, 'АВТО / РЕЖИМ', leftX, py + sx(112), sx(8.5), '#c7b0e8', 'left');
    drawText(
      ctx,
      `${endVehicle.shortName} / ${player.mode === 'FREE' ? 'FREE' : 'ARCADE'} / ${player.gearbox}`,
      rightX,
      py + sx(112),
      sx(8.5),
      '#ffe066',
      'right'
    );

    const babrs = player.babrsHit || 0;
    const nm = player.nearMissCount || 0;
    drawText(ctx, 'ОБГОНЫ / БАБРОВ СБИТО', leftX, py + sx(127), sx(8), '#c7b0e8', 'left');
    drawText(ctx, `${nm} / ${babrs}`, rightX, py + sx(127), sx(8.5), babrs > 0 ? '#ff5252' : '#5effb0', 'right');

    // Visited route summary
    const visitedNames = (player.visitedBiomes || [])
      .map((id) => {
        const b = getBiome(id);
        return b && b.shortName ? b.shortName.toUpperCase() : id.toUpperCase();
      })
      .join(' > ');
    drawText(ctx, visitedNames.slice(0, 44), W / 2, py + sx(144), sx(7.0), '#d69ef7', 'center');

    drawText(ctx, 'ENTER — ЕХАТЬ СНОВА', W / 2, py + sx(160), sx(9), '#ffe066', 'center');
  }
}
