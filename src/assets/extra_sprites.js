// Crisp 16-bit OutRunners-style extra sprites for BAIKAL RUN:
// - Nissan Teana J32 3.5 V6 (Brilliant Silver, panoramic roof, V6 badge, DEPUTAT plate)
// - New biome landmarks (Eternal Flame, GES sign, Yurt, Buryat fence, Datsan, Pozy/Chebureki banners, Nerpa rock, SUP rider)
// - Biome traffic rosters (Bus 80, Corolla, Fura, LC100, Kozel, Daihatsu, KITT, Retro Wedge) + front oncoming views!

function mkCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx, w, h };
}

function rct(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function ply(ctx, pts, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  ctx.closePath();
  ctx.fill();
}

function ell(ctx, cx, cy, rx, ry, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

function ln(ctx, x0, y0, x1, y1, c, lw = 1) {
  ctx.strokeStyle = c;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function applyDarkOutline(canvas, outlineColor = [27, 18, 28], alphaThresh = 180) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      if (d[idx + 3] >= alphaThresh) continue;
      if (
        d[idx - 4 + 3] >= alphaThresh ||
        d[idx + 4 + 3] >= alphaThresh ||
        d[idx - w * 4 + 3] >= alphaThresh ||
        d[idx + w * 4 + 3] >= alphaThresh
      ) {
        out[idx] = outlineColor[0];
        out[idx + 1] = outlineColor[1];
        out[idx + 2] = outlineColor[2];
        out[idx + 3] = 255;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

// ------------------------------------------------------------
// Nissan Teana J32 3.5 V6 (Brilliant Silver, panoramic black roof, DEPUTAT plate)
// Procedural fallback used while/if Nano Banana sprites are unavailable (HTTP 503).
// ------------------------------------------------------------
export function drawSkodaYeti5L(steerIndex = 0, braking = false, wheelPhase = 0, pitchIndex = 0, plateText = 'K.Bear') {
  // Storm Blue Metallic 1st-gen Skoda Yeti (5L) — boxy SUV hatch, black C/D pillars, roof rails,
  // vertical red-white taillights, chunky black bumper w/ silver ribbed skid plate, K.Bear plate!
  const S = 2;
  const { canvas, ctx, w, h } = mkCanvas(168 * S, 112 * S);
  const absS = Math.abs(steerIndex);
  const s = steerIndex >= 0 ? 1 : -1;
  const yaw = steerIndex * 0.115; // subtle steering turn perspective
  const cx = w * 0.5;
  const bot = h - 9 * S;
  const vibY = (wheelPhase ? -1 : 0) * S;
  const pitchShift = Math.max(-2, Math.min(2, pitchIndex)) * 2.2 * S;

  const C_HI = '#3f84d4';
  const C_MID = '#225699';
  const C_DARK = '#153969';
  const C_SPEC = '#7fb7f2';
  const C_CLAD = '#23262e';
  const C_CLAD_HI = '#3b404c';
  const C_SKID = '#cfd6e0';
  const C_SKID_SH = '#8a93a3';
  const C_GLASS = '#141e2b';
  const C_PILLAR = '#151820';

  const shiftX = (xOff) => cx + xOff * S + yaw * 14 * S;
  const sideW = absS * 7.5 * S; // revealed side flank when turning!

  // Soft ground contact shadow
  ell(ctx, cx, bot + 1.5 * S, (60 + absS * 4) * S, 7.5 * S, 'rgba(12, 10, 22, 0.52)');

  // Rear tires (wide planted SUV stance)
  for (const tx of [-43, 43]) {
    const wx = cx + tx * S - yaw * 6 * S;
    rct(ctx, wx - 11 * S, bot - 21 * S, 22 * S, 22 * S, '#121318');
    rct(ctx, wx - 9 * S, bot - 19 * S, 18 * S, 4 * S, '#2b2e38');
    if (wheelPhase) {
      rct(ctx, wx - 8 * S, bot - 12 * S, 16 * S, 2 * S, '#1f2129');
    }
  }

  // Revealed side flank + alloy wheel when steering left/right
  if (absS >= 1) {
    const fx0 = s > 0 ? cx + 48 * S : cx - 48 * S;
    const fx1 = fx0 + s * sideW;
    // Lower painted flank
    ply(ctx, [
      [fx0, bot - 14 * S + vibY],
      [fx1, bot - 15 * S + vibY],
      [fx1, bot - 50 * S + vibY + pitchShift],
      [fx0, bot - 52 * S + vibY + pitchShift],
    ], C_DARK);
    // Side black rubbing strip & cladding
    ply(ctx, [
      [fx0, bot - 14 * S + vibY],
      [fx1, bot - 15 * S + vibY],
      [fx1, bot - 26 * S + vibY],
      [fx0, bot - 25 * S + vibY],
    ], C_CLAD);
    // Side window greenhouse
    ply(ctx, [
      [fx0, bot - 52 * S + vibY + pitchShift],
      [fx1, bot - 50 * S + vibY + pitchShift],
      [fx1 - s * 4 * S, bot - 72 * S + vibY + pitchShift],
      [fx0, bot - 76 * S + vibY + pitchShift],
    ], C_GLASS);
    // Front visible alloy wheel hint
    if (absS >= 2) {
      const fwx = fx1 - s * 3 * S;
      ell(ctx, fwx, bot - 10 * S, 4.5 * S + absS * S, 9 * S, '#15161c');
      ell(ctx, fwx, bot - 10 * S, 2.5 * S + absS * 0.5 * S, 5.5 * S, '#bcc4d1');
    }
  }

  // Main boxy upright rear SUV body
  const bL = cx - 52 * S;
  const bR = cx + 52 * S;
  const bodyTop = bot - 78 * S + vibY + pitchShift;
  const beltY = bot - 52 * S + vibY;
  const bumperY = bot - 27 * S + vibY;

  // Roof deck & hill-crest pitch reveal
  const roofH = Math.max(4 * S, (5 + Math.max(0, pitchIndex) * 4.5) * S);
  ply(ctx, [
    [cx - 42 * S, bodyTop],
    [cx + 42 * S, bodyTop],
    [cx + 38 * S, bodyTop - roofH],
    [cx - 38 * S, bodyTop - roofH],
  ], C_SPEC);
  // Black longitudinal roof rails (signature Yeti silhouette!)
  for (const rx of [-36, 36]) {
    rct(ctx, cx + rx * S - 2.6 * S, bodyTop - roofH - 4.5 * S, 5.2 * S, 5.8 * S, C_PILLAR);
    rct(ctx, cx + rx * S - 1.5 * S, bodyTop - roofH - 4.5 * S, 3 * S, 1.5 * S, '#5c6472');
  }
  // Tiny roof shark-fin/stub antenna
  rct(ctx, cx - 1 * S, bodyTop - roofH - 8 * S, 2 * S, 5 * S, '#151820');

  // Upper rear cabin (signature wrap-around gloss-black C/D pillars!)
  ply(ctx, [
    [bL + 4 * S, beltY],
    [bR - 4 * S, beltY],
    [cx + 42 * S, bodyTop],
    [cx - 42 * S, bodyTop],
  ], C_PILLAR);
  // Painted roof spoiler lip + high-mount brake light
  rct(ctx, cx - 40 * S, bodyTop, 80 * S, 5 * S, C_MID);
  rct(ctx, cx - 16 * S, bodyTop + 1.5 * S, 32 * S, 2.4 * S, braking ? '#ff4444' : '#851818');

  // Large rectangular rear windshield
  ply(ctx, [
    [cx - 34 * S, beltY - 2 * S],
    [cx + 34 * S, beltY - 2 * S],
    [cx + 31 * S, bodyTop + 6 * S],
    [cx - 31 * S, bodyTop + 6 * S],
  ], C_GLASS);
  // Subtle glass reflection + interior headrests
  ply(ctx, [
    [cx - 26 * S, bodyTop + 7 * S],
    [cx - 10 * S, bodyTop + 7 * S],
    [cx - 18 * S, beltY - 3 * S],
    [cx - 29 * S, beltY - 3 * S],
  ], '#3a5373');
  rct(ctx, cx - 22 * S, beltY - 12 * S, 10 * S, 7 * S, '#0d1118');
  rct(ctx, cx + 12 * S, beltY - 12 * S, 10 * S, 7 * S, '#0d1118');
  // Rear wiper arm
  ln(ctx, cx - 2 * S, beltY - 3 * S, cx + 19 * S, beltY - 6 * S, '#0c0e14', 2.2 * S);

  // Lower Storm Blue tailgate
  ply(ctx, [
    [bL, bumperY],
    [bR, bumperY],
    [bR - 3 * S, beltY],
    [bL + 3 * S, beltY],
  ], C_MID);
  // Metallic horizontal crease & highlight
  rct(ctx, bL + 5 * S, beltY + 1 * S, 94 * S, 4 * S, C_HI);
  rct(ctx, bL + 3 * S, bumperY - 5 * S, 98 * S, 5 * S, C_DARK);

  // Signature tall vertical red-and-clear Yeti taillights!
  const tlRed = braking ? '#ff3a3a' : '#cc1e1e';
  for (const dir of [-1, 1]) {
    const lx = dir < 0 ? bL + 2 * S : bR - 14 * S;
    rct(ctx, lx, beltY - 1 * S, 12 * S, 24 * S, tlRed);
    rct(ctx, lx + 2.5 * S, beltY + 6 * S, 7 * S, 8 * S, braking ? '#ffe0e0' : '#edf2fa');
    if (braking) {
      ell(ctx, lx + 6 * S, beltY + 10 * S, 14 * S, 16 * S, 'rgba(255,48,48,0.42)');
    }
  }

  // Round chrome Skoda emblem centered under glass
  ell(ctx, cx, beltY + 8 * S, 5.2 * S, 5.0 * S, '#dce4f0');
  ell(ctx, cx, beltY + 8 * S, 3.6 * S, 3.5 * S, '#1f2833');
  ell(ctx, cx, beltY + 8 * S, 2.2 * S, 2.0 * S, '#2f9c54');

  // Tiny chrome Yeti & 4x4 badges on tailgate right
  ctx.font = `bold ${4.0 * S}px monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#dce4f0';
  ctx.fillText('Yeti', cx + 33 * S, beltY + 10 * S);
  ctx.fillStyle = '#ff6b6b';
  ctx.fillText('4x4', cx + 33 * S, beltY + 15.5 * S);

  // Crisp un-mirrored white license plate: K.Bear
  const plW = 30 * S, plH = 8.4 * S;
  const plX = shiftX(0) - plW * 0.5;
  const plY = beltY + 14.5 * S;
  rct(ctx, plX - 1.5, plY - 1.5, plW + 3, plH + 3, '#14171f');
  rct(ctx, plX, plY, plW, plH, '#f6f8fc');
  ctx.font = `bold ${5.6 * S}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111520';
  ctx.fillText(plateText || 'K.Bear', shiftX(0), plY + plH * 0.5 + 0.5);

  // Chunky matte-black SUV lower bumper cladding
  ply(ctx, [
    [bL - 2 * S, bot - 8 * S + vibY],
    [bR + 2 * S, bot - 8 * S + vibY],
    [bR, bumperY],
    [bL, bumperY],
  ], C_CLAD);
  rct(ctx, bL + 2 * S, bumperY + 1 * S, 100 * S, 3 * S, C_CLAD_HI);
  // Rear corner red bumper reflectors
  rct(ctx, bL + 4 * S, bot - 13 * S + vibY, 12 * S, 3 * S, '#b82121');
  rct(ctx, bR - 16 * S, bot - 13 * S + vibY, 12 * S, 3 * S, '#b82121');

  // Signature ribbed silver lower skid-plate diffuser!
  ply(ctx, [
    [cx - 32 * S, bot - 7 * S + vibY],
    [cx + 32 * S, bot - 7 * S + vibY],
    [cx + 28 * S, bot - 14 * S + vibY],
    [cx - 28 * S, bot - 14 * S + vibY],
  ], C_SKID);
  for (let rx = -22; rx <= 22; rx += 9) {
    rct(ctx, cx + rx * S - 1.5 * S, bot - 12 * S + vibY, 3 * S, 5 * S, C_SKID_SH);
  }

  // Left-side exhaust tip (matches real Skoda Yeti 5L photo!)
  const exX = cx - 22 * S;
  const exY = bot - 5.5 * S + vibY;
  ell(ctx, exX, exY, 4.4 * S, 2.8 * S, '#566070');
  ell(ctx, exX, exY + 0.3 * S, 2.4 * S, 1.7 * S, '#0e1017');

  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h, exhaustPos: { x: exX, y: exY } };
}

export function drawNissanTeanaJ32(steerIndex = 0, braking = false, wheelPhase = 0, pitchIndex = 0, plateText = 'DEPUTAT') {
  const S = 2; // 336x224 HD matching CR-V / Camry canvas
  const { canvas, ctx, w, h } = mkCanvas(168 * S, 112 * S);
  const cx = 84 * S;
  const baseY = 99 * S;
  const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));
  const yaw = steerIndex * 0.148;
  const roll = -steerIndex * 0.008;
  const pitchRad = [0.052, 0.026, 0.0, -0.026, -0.052][pt + 2];
  const camY = [1.14, 1.18, 1.22, 1.26, 1.30][pt + 2];

  const makeProj = () => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const cp = Math.cos(pitchRad), sp = Math.sin(pitchRad);
    const focal = 5.8;
    const hw = 40 * S, hh = 55 * S, hd = 104 * S;
    return (nx, ny, nz) => {
      const rx0 = nx * cr - (ny - 0.35) * sr;
      const ry0 = nx * sr + (ny - 0.35) * cr + 0.35;
      const wx = rx0 * cy + nz * sy;
      const wz = -rx0 * sy + nz * cy;
      const wy = ry0 - camY;
      const pz = wz * cp - wy * sp + focal;
      const py = wz * sp + wy * cp;
      const sc = focal / Math.max(0.8, pz);
      return [cx + wx * hw * sc, baseY - (py + camY) * hh * sc + (nz * 0.002 * hd * 0)];
    };
  };
  const p = makeProj();
  const rearZ = (nx, baseZ) => baseZ + 0.12 * nx * nx;
  const pr = (nx, ny, baseZ) => p(nx, ny, rearZ(nx, baseZ));
  const vibY = wheelPhase ? 0.005 : 0;

  // Brilliant Silver (K23) palette + glossy black panoramic roof
  const C_SHAD = '#5c6676';
  const C_DARK = '#7b8799';
  const C_MID  = '#b4bfd0';
  const C_HI   = '#d6deea';
  const C_SPEC = '#f2f6fc';
  const C_ROOF = '#1a1f28';
  const C_CHROME = '#e5ecf5';

  // Ground contact shadow
  ply(ctx, [p(-0.92, 0.0, -0.84), p(0.92, 0.0, -0.84), p(0.95, 0.0, 0.88), p(-0.95, 0.0, 0.88)], 'rgba(6,7,12,0.52)');

  // Rear tires
  for (const tx of [-1, 1]) {
    ply(ctx, [
      p(tx * 0.64, 0.21, -0.78), p(tx * 0.88, 0.21, -0.78),
      p(tx * 0.88, 0.0, -0.78), p(tx * 0.64, 0.0, -0.78),
    ], '#0c0e14');
  }

  // Side flank when turning
  if (steerIndex !== 0) {
    const fs = steerIndex > 0 ? 1 : -1;
    ply(ctx, [p(fs * 0.96, 0.56, -0.88), p(fs * 0.96, 0.58, 0.78), p(fs * 0.96, 0.18, 0.86), p(fs * 0.96, 0.16, -0.90)], C_DARK);
    // Chrome door lower molding
    const m0 = p(fs * 0.97, 0.28, -0.78), m1 = p(fs * 0.97, 0.29, 0.74);
    ln(ctx, m0[0], m0[1], m1[0], m1[1], C_CHROME, 2 * S);
    // Side window greenhouse + chrome surround
    ply(ctx, [p(fs * 0.80, 0.92, -0.62), p(fs * 0.80, 0.92, 0.30), p(fs * 0.95, 0.57, 0.64), p(fs * 0.95, 0.57, -0.80)], '#1a2333');
    const c0 = p(fs * 0.81, 0.92, -0.62), c1 = p(fs * 0.81, 0.92, 0.30), c2 = p(fs * 0.95, 0.57, 0.64), c3 = p(fs * 0.95, 0.57, -0.80);
    ln(ctx, c0[0], c0[1], c1[0], c1[1], C_CHROME, 1.2 * S);
    ln(ctx, c1[0], c1[1], c2[0], c2[1], C_CHROME, 1.2 * S);
    ln(ctx, c2[0], c2[1], c3[0], c3[1], C_CHROME, 1.2 * S);
    // Multi-spoke silver alloy wheels
    const fw = p(fs * 0.96, 0.13, 0.54), rw = p(fs * 0.96, 0.13, -0.54);
    ell(ctx, fw[0], fw[1], 4.5 * S, 7 * S, '#101218');
    ell(ctx, fw[0], fw[1], 3.0 * S, 4.8 * S, '#cbd4e3');
    ell(ctx, rw[0], rw[1], 5.2 * S, 8 * S, '#101218');
    ell(ctx, rw[0], rw[1], 3.5 * S, 5.4 * S, '#dce3f0');
  }

  // Panoramic black glass roof (reveals unmistakably on hill crests & climbs!)
  const roofH = pt > 0 ? 0.94 + pt * 0.045 : 0.935;
  ply(ctx, [
    p(-0.74, roofH, -0.66), p(0.74, roofH, -0.66),
    p(0.70, roofH, 0.34), p(-0.70, roofH, 0.34),
  ], C_ROOF);
  // Subtle sky reflection on panoramic roof glass
  ply(ctx, [
    p(-0.58, roofH + 0.002, -0.58), p(0.58, roofH + 0.002, -0.58),
    p(0.52, roofH + 0.002, 0.18), p(-0.52, roofH + 0.002, 0.18),
  ], '#2d3b52');
  // Thin silver roof rails flanking black glass
  for (const rs of [-1, 1]) {
    ply(ctx, [
      p(rs * 0.72, roofH + 0.002, -0.66), p(rs * 0.79, roofH + 0.002, -0.66),
      p(rs * 0.75, roofH + 0.002, 0.34), p(rs * 0.68, roofH + 0.002, 0.34),
    ], C_HI);
  }

  // Rear C-pillars & dark tinted rear windshield
  ply(ctx, [p(-0.76, 0.93, -0.68), p(0.76, 0.93, -0.68), p(0.92, 0.59 + vibY, -0.92), p(-0.92, 0.59 + vibY, -0.92)], C_HI);
  ply(ctx, [p(-0.62, 0.89, -0.71), p(0.62, 0.89, -0.71), p(0.74, 0.61 + vibY, -0.90), p(-0.74, 0.61 + vibY, -0.90)], '#141a24');
  // Diagonal glass reflection
  ply(ctx, [p(-0.46, 0.88, -0.72), p(-0.14, 0.88, -0.72), p(-0.28, 0.62 + vibY, -0.91), p(-0.56, 0.62 + vibY, -0.91)], '#3c4c68');

  // Sculpted rounded trunk deck + rear fascia (smooth convex wrap)
  ply(ctx, [pr(-0.92, 0.60 + vibY, -0.92), pr(0.92, 0.60 + vibY, -0.92), pr(0.98, 0.44 + vibY, -0.98), pr(-0.98, 0.44 + vibY, -0.98)], C_MID);
  ply(ctx, [pr(-0.98, 0.44 + vibY, -0.98), pr(0.98, 0.44 + vibY, -0.98), pr(0.96, 0.16 + vibY, -0.99), pr(-0.96, 0.16 + vibY, -0.99)], C_DARK);
  // Top trunk lip highlight
  ply(ctx, [pr(-0.88, 0.615 + vibY, -0.92), pr(0.88, 0.615 + vibY, -0.92), pr(0.92, 0.57 + vibY, -0.95), pr(-0.92, 0.57 + vibY, -0.95)], C_SPEC);
  // Lower bumper rounded highlight band
  ply(ctx, [pr(-0.94, 0.34 + vibY, -1.00), pr(0.94, 0.34 + vibY, -1.00), pr(0.94, 0.25 + vibY, -1.00), pr(-0.94, 0.25 + vibY, -1.00)], C_HI);
  // Lower bumper chrome corner moldings (signature Teana J32 trim!)
  for (const cs of [-1, 1]) {
    const m0 = pr(cs * 0.48, 0.26 + vibY, -1.01), m1 = pr(cs * 0.90, 0.27 + vibY, -1.01);
    ln(ctx, m0[0], m0[1], m1[0], m1[1], C_CHROME, 2.2 * S);
  }
  // Recessed dark lower valance
  ply(ctx, [pr(-0.80, 0.19 + vibY, -1.00), pr(0.80, 0.19 + vibY, -1.00), pr(0.76, 0.145 + vibY, -0.99), pr(-0.76, 0.145 + vibY, -0.99)], C_SHAD);

  // Signature Teana J32 triangular LED taillights (red outer frame + clear/white LED inner cluster!)
  const tlColor = braking ? '#ff3a3a' : '#d62020';
  for (const dir of [-1, 1]) {
    ply(ctx, [
      pr(dir * 0.56, 0.55 + vibY, -0.97),
      pr(dir * 0.88, 0.56 + vibY, -0.97),
      pr(dir * 0.96, 0.40 + vibY, -0.98),
      pr(dir * 0.64, 0.38 + vibY, -0.98),
    ], tlColor);
    // Inner clear/white LED wedge
    ply(ctx, [
      pr(dir * 0.61, 0.51 + vibY, -0.98),
      pr(dir * 0.84, 0.52 + vibY, -0.98),
      pr(dir * 0.89, 0.44 + vibY, -0.99),
      pr(dir * 0.67, 0.43 + vibY, -0.99),
    ], braking ? '#ffd2d2' : '#eef2fa');
    if (braking) {
      ell(ctx, pr(dir * 0.76, 0.47 + vibY, -0.99)[0], pr(dir * 0.76, 0.47 + vibY, -0.99)[1], 14 * S, 9 * S, 'rgba(255,48,48,0.45)');
    }
  }
  // Center high-mount brake light
  const cb = pr(0, 0.625 + vibY, -0.91);
  rct(ctx, cb[0] - 8 * S, cb[1] - 1.5 * S, 16 * S, 3 * S, braking ? '#ff4444' : '#731818');

  // Wide horizontal chrome trunk garnish strip + round Nissan badge
  const cg0 = pr(-0.46, 0.50 + vibY, -0.99), cg1 = pr(0.46, 0.50 + vibY, -0.99);
  ln(ctx, cg0[0], cg0[1], cg1[0], cg1[1], C_CHROME, 2.8 * S);
  const nb = pr(0, 0.56 + vibY, -0.98);
  ell(ctx, nb[0], nb[1], 4.2 * S, 3.6 * S, C_CHROME);
  ell(ctx, nb[0], nb[1], 2.5 * S, 2.1 * S, '#2b3240');
  rct(ctx, nb[0] - 4 * S, nb[1] - 0.8 * S, 8 * S, 1.6 * S, C_CHROME);

  // Badges: TEANA (left) & crisp V6 (right!)
  const bL = pr(-0.42, 0.555 + vibY, -0.98);
  const bR = pr(0.42, 0.555 + vibY, -0.98);
  ctx.font = `bold ${4.6 * S}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#252c38';
  ctx.fillText('TEANA', bL[0] + 0.5, bL[1] + 0.5);
  ctx.fillStyle = '#eef4ff';
  ctx.fillText('TEANA', bL[0], bL[1]);
  ctx.font = `bold ${5.6 * S}px monospace`;
  ctx.fillStyle = '#252c38';
  ctx.fillText('V6', bR[0] + 0.5, bR[1] + 0.5);
  ctx.fillStyle = '#ff6b6b';
  ctx.fillText('V6', bR[0], bR[1]);

  // License plate DEPUTAT (always un-mirrored!)
  const pl = pr(0, 0.41 + vibY, -1.00);
  const plW = 28 * S, plH = 7.4 * S;
  rct(ctx, pl[0] - plW * 0.5 - 1, pl[1] - plH * 0.5 - 1, plW + 2, plH + 2, '#14171f');
  rct(ctx, pl[0] - plW * 0.5, pl[1] - plH * 0.5, plW, plH, '#f6f8fc');
  ctx.font = `bold ${4.8 * S}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111520';
  ctx.fillText(plateText || 'DEPUTAT', pl[0], pl[1] + 0.4);

  // Subtle right chrome exhaust tip (consistent anchor for nitro flame!)
  const ex = pr(0.56, 0.165 + (wheelPhase ? 0.008 : 0), -1.01);
  ell(ctx, ex[0], ex[1], 4.0 * S, 3.0 * S, '#566070');
  ell(ctx, ex[0], ex[1] - 0.3 * S, 3.1 * S, 2.2 * S, '#dce4f0');
  ell(ctx, ex[0], ex[1] + 0.2 * S, 1.9 * S, 1.4 * S, '#0e1017');

  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h, exhaustPos: { x: ex[0], y: ex[1] } };
}

// ------------------------------------------------------------
// NEW BIOME LANDMARKS
// ------------------------------------------------------------
export function drawEternalFlameStarFallback() {
  // Clean cutout 3D silver-and-bronze 5-pointed star on dark stepped granite octagon (zero background wall/floor!)
  const { canvas, ctx, w, h } = mkCanvas(168, 112);
  const sx = 84, sy = 56;
  // Stepped dark granite octagon plinth
  ply(ctx, [[48, 22], [120, 22], [156, 46], [156, 74], [120, 98], [48, 98], [12, 74], [12, 46]], '#262a32');
  ply(ctx, [[48, 22], [120, 22], [156, 46], [120, 86], [48, 86], [12, 46]], '#4a505c');
  ply(ctx, [[54, 28], [114, 28], [142, 48], [114, 78], [54, 78], [26, 48]], '#646b78');
  // 5-pointed faceted bronze & silver star
  ply(ctx, [[sx, sy - 26], [sx + 16, sy - 9], [sx + 48, sy - 8], [sx + 22, sy + 7], [sx + 30, sy + 27], [sx, sy + 14], [sx - 30, sy + 27], [sx - 22, sy + 7], [sx - 48, sy - 8], [sx - 16, sy - 9]], '#9e683c');
  ply(ctx, [[sx, sy - 26], [sx, sy], [sx + 16, sy - 9]], '#dfe6f0');
  ply(ctx, [[sx, sy], [sx + 48, sy - 8], [sx + 22, sy + 7]], '#c7d0dc');
  ply(ctx, [[sx, sy], [sx - 48, sy - 8], [sx - 16, sy - 9]], '#e5ecf5');
  ply(ctx, [[sx, sy], [sx + 30, sy + 27], [sx, sy + 14]], '#8c5a32');
  ply(ctx, [[sx, sy], [sx - 30, sy + 27], [sx - 22, sy + 7]], '#c8d2de');
  // Central dark-bronze circular gas burner ring (empty — animated fire drawn on top!)
  ell(ctx, sx, sy - 2, 16, 8, '#4e3322');
  ell(ctx, sx, sy - 4, 14, 7, '#755038');
  ell(ctx, sx, sy - 4, 10, 5, '#191418');
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

/**
 * Composites 1 of 4 lively animated 16-bit pixel-art Eternal Flame frames
 * directly above a transparent-cutout 5-pointed star pedestal canvas.
 */
export function buildEternalFlameFrame(baseCanvas, frameIdx = 0) {
  const bw = baseCanvas.width || 168;
  const bh = baseCanvas.height || 112;
  const padTop = 58;
  const W = bw;
  const H = bh + padTop;
  const { canvas, ctx } = mkCanvas(W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(baseCanvas, 0, padTop, bw, bh);

  // Flame nozzle anchor sits in center of burner ring (~50% width, ~36% down the pedestal image)
  const cx = Math.round(bw * 0.50);
  const by = Math.round(padTop + bh * 0.37);
  const f = ((frameIdx % 4) + 4) % 4;

  // Flickering warm orange glow wash on the star ridges around the nozzle
  const glowR = 26 + (f % 2) * 5;
  const gr = ctx.createRadialGradient(cx, by - 4, 3, cx, by - 4, glowR);
  gr.addColorStop(0, `rgba(255, 210, 95, ${0.42 + (f === 1 ? 0.08 : 0)})`);
  gr.addColorStop(0.55, 'rgba(255, 115, 28, 0.20)');
  gr.addColorStop(1, 'rgba(255, 80, 12, 0)');
  ctx.fillStyle = gr;
  ctx.fillRect(cx - glowR, by - glowR - 4, glowR * 2, glowR * 2);

  // 4 distinct asymmetric pixel-art fire tongue silhouettes
  const sway = [-5, 4, -2, 6][f];
  const tipH = [44, 52, 48, 41][f];
  const sideL = [-10, -12, -8, -11][f];
  const sideR = [11, 9, 13, 10][f];

  // Outer crimson-orange roar
  ply(ctx, [
    [cx + sideL, by + 2],
    [cx + sideL - 3, by - 12],
    [cx + sway * 0.45 - 6, by - 26],
    [cx + sway, by - tipH],
    [cx + sway * 0.55 + 8, by - 24],
    [cx + sideR + 3, by - 11],
    [cx + sideR, by + 2],
  ], '#d93814');

  // Secondary side licking tongues
  const lickX = f % 2 === 0 ? cx - 12 : cx + 11;
  ply(ctx, [
    [lickX - 4, by - 4],
    [lickX + (f % 2 === 0 ? -5 : 5), by - 23 - (f * 2)],
    [lickX + 4, by - 6],
  ], '#f25c19');

  // Bright orange body
  ply(ctx, [
    [cx + sideL + 3, by + 1],
    [cx + sideL + 1, by - 13],
    [cx + sway * 0.5 - 3, by - tipH * 0.78],
    [cx + sway * 0.85, by - tipH * 0.88],
    [cx + sway * 0.6 + 5, by - 19],
    [cx + sideR - 3, by + 1],
  ], '#ff881a');

  // Golden yellow heart
  ply(ctx, [
    [cx - 6, by + 1],
    [cx - 5, by - 11],
    [cx + sway * 0.45, by - tipH * 0.60],
    [cx + 6, by - 10],
    [cx + 5, by + 1],
  ], '#ffd645');

  // White-hot core
  ply(ctx, [
    [cx - 3, by],
    [cx + sway * 0.25, by - tipH * 0.34],
    [cx + 3, by],
  ], '#fffbe0');

  // Crisp rising pixel ember sparks
  const sparks = [
    [cx + sway - 7, by - tipH - 5, '#ffd645'],
    [cx - sway + 6, by - tipH - 11, '#ff7b1c'],
    [cx + sway * 0.7, by - tipH - 16, '#ffe896'],
  ];
  for (const [spX, spY, spCol] of sparks) {
    if (spY > 2) rct(ctx, Math.round(spX), Math.round(spY), 2, 2, spCol);
  }

  return { canvas, w: W, h: H };
}

export function drawEternalFlameFire(frameIdx = 0) {
  // Pure animated vertical roaring pixel-art flame (NO vertical star billboard — star lies flat on ground!)
  const W = 72, H = 92;
  const { canvas, ctx } = mkCanvas(W, H);
  const cx = 36, by = 82;
  const f = ((frameIdx % 4) + 4) % 4;
  const sway = [-5, 4, -2, 6][f];
  const tipH = [58, 68, 62, 54][f];
  const sideL = [-13, -15, -11, -14][f];
  const sideR = [14, 12, 16, 13][f];

  // Outer crimson-orange roar
  ply(ctx, [
    [cx + sideL, by + 2],
    [cx + sideL - 4, by - 16],
    [cx + sway * 0.45 - 8, by - 34],
    [cx + sway, by - tipH],
    [cx + sway * 0.55 + 10, by - 31],
    [cx + sideR + 4, by - 14],
    [cx + sideR, by + 2],
  ], '#d93814');

  const lickX = f % 2 === 0 ? cx - 16 : cx + 15;
  ply(ctx, [
    [lickX - 5, by - 6],
    [lickX + (f % 2 === 0 ? -6 : 6), by - 30 - f * 3],
    [lickX + 5, by - 8],
  ], '#f25c19');

  // Bright orange body
  ply(ctx, [
    [cx + sideL + 4, by + 1],
    [cx + sideL + 1, by - 17],
    [cx + sway * 0.5 - 4, by - tipH * 0.78],
    [cx + sway * 0.85, by - tipH * 0.88],
    [cx + sway * 0.6 + 6, by - 25],
    [cx + sideR - 4, by + 1],
  ], '#ff881a');

  // Golden heart
  ply(ctx, [
    [cx - 8, by + 1],
    [cx - 6, by - 14],
    [cx + sway * 0.45, by - tipH * 0.60],
    [cx + 8, by - 13],
    [cx + 7, by + 1],
  ], '#ffd645');

  // White-hot core
  ply(ctx, [
    [cx - 4, by],
    [cx + sway * 0.25, by - tipH * 0.34],
    [cx + 4, by],
  ], '#fffbe0');

  // Rising pixel ember sparks
  const sparks = [
    [cx + sway - 9, by - tipH - 7, '#ffd645'],
    [cx - sway + 8, by - tipH - 14, '#ff7b1c'],
    [cx + sway * 0.7, by - tipH - 19, '#ffe896'],
  ];
  for (const [spX, spY, spCol] of sparks) {
    if (spY > 2) rct(ctx, Math.round(spX), Math.round(spY), 2, 2, spCol);
  }
  return { canvas, w: W, h: H };
}

export function drawStelaBaikalRing() {
  // Irkutsk "City of Labor Valor" Stela on Baikalskoye Koltso (faithful to user photo media_1798567917281_127c01f3.jpg!)
  const { canvas, ctx, w, h } = mkCanvas(180, 268);
  const cx = 90;

  // Compact concrete cylindrical core footing buried in green roundabout mound
  rct(ctx, cx - 22, 232, 44, 34, '#3e3d3a');
  rct(ctx, cx - 18, 232, 10, 34, '#54524d');
  rct(ctx, cx + 8, 232, 10, 34, '#2c2b29');
  // Shadow directly under cantilevered basalt relief drum
  rct(ctx, cx - 24, 230, 48, 8, '#1e1d1c');

  // Wide cantilevered dark-basalt polygonal drum/ring pedestal w/ engraved monochrome relief murals
  ply(ctx, [[cx - 58, 184], [cx + 58, 184], [cx + 76, 230], [cx - 76, 230]], '#2e3136');
  ply(ctx, [[cx - 58, 184], [cx - 14, 184], [cx - 22, 230], [cx - 76, 230]], '#44484f');
  ply(ctx, [[cx + 18, 184], [cx + 58, 184], [cx + 76, 230], [cx + 24, 230]], '#26292e');
  // Relief bevel panels & engraved silver-grey mural strokes (workers, aircraft wing, rails, gears)
  for (const fx of [-48, -16, 16, 48]) {
    ln(ctx, cx + fx * 0.85, 185, cx + fx * 1.12, 229, '#191b1f', 1.5);
  }
  const muralLines = [
    [-58, 196, -34, 198], [-54, 204, -30, 207], [-62, 214, -36, 212], [-50, 222, -26, 220],
    [-20, 194, 12, 196], [-18, 202, 14, 205], [-16, 211, 18, 215], [-20, 220, 16, 222],
    [24, 195, 52, 199], [28, 205, 58, 204], [26, 214, 56, 217], [30, 223, 58, 221],
  ];
  for (const [x0, y0, x1, y1] of muralLines) {
    ln(ctx, cx + x0, y0, cx + x1, y1, '#7f8791', 1.4);
    ln(ctx, cx + x0 + 2, y0 + 2, cx + x1 - 4, y1 + 2, '#b0b8c2', 0.9);
  }
  // Tiny relief silhouette accents
  ell(ctx, cx - 42, 202, 4, 6, '#9aa2ad');
  ell(ctx, cx - 4, 200, 5, 7, '#a5adb8');
  ell(ctx, cx + 40, 206, 5, 6, '#8f97a3');
  // Top rim of drum collar
  rct(ctx, cx - 59, 182, 118, 4, '#6d737d');
  rct(ctx, cx - 59, 182, 118, 1.5, '#adb5bf');

  // Tall slender tapering triangular/prism obelisk spire!
  // Left brushed-metallic silver side face
  ply(ctx, [[cx - 19, 184], [cx - 4, 12], [cx + 2, 12], [cx + 4, 184]], '#bfc6d0');
  ply(ctx, [[cx - 19, 184], [cx - 4, 12], [cx - 2, 12], [cx - 7, 184]], '#dfe5ee');
  // Front-right matte charcoal-black face
  ply(ctx, [[cx - 2, 184], [cx - 1, 12], [cx + 4, 12], [cx + 20, 184]], '#16181c');
  // Crisp diagonal silver ribbed hatching ascending the lower two-thirds of the front dark face!
  for (let i = 0; i < 19; i++) {
    const t = i / 18;
    const yL = 178 - t * 116;
    const yR = yL + 10;
    const halfW = 19 * (1 - t * 0.70);
    const xL = cx - 2 + (halfW * 0.08);
    const xR = cx + halfW;
    ln(ctx, xL, yL, xR, Math.min(182, yR), i % 2 === 0 ? '#aeb6c2' : '#737b86', 1.6);
  }
  // Thin bright metallic spine edge
  ln(ctx, cx - 2, 184, cx - 1, 12, '#eef2f7', 1.5);
  ln(ctx, cx + 20, 184, cx + 4, 12, '#9aa2ad', 1.2);

  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawSignRoundabout43() {
  // GOST 4.3 Blue Circular Roundabout Sign ("Круговое движение")
  const { canvas, ctx, w, h } = mkCanvas(72, 108);
  rct(ctx, 33, 56, 6, 52, '#5e646e');
  rct(ctx, 34, 56, 2, 52, '#98a0ad');
  ell(ctx, 36, 36, 29, 29, '#1b1d24');
  ell(ctx, 36, 36, 26, 26, '#f4f7fc');
  ell(ctx, 36, 36, 23, 23, '#0d56a6');
  // 3 crisp white circular arrows (counter-clockwise)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const a0 = (i * Math.PI * 2) / 3 + 0.15;
    const a1 = a0 + 1.15;
    ctx.beginPath();
    ctx.arc(36, 36, 13, a0, a1);
    ctx.stroke();
    const ax = 36 + Math.cos(a1) * 13;
    const ay = 36 + Math.sin(a1) * 13;
    const tx = -Math.sin(a1), ty = Math.cos(a1);
    const nx = Math.cos(a1), ny = Math.sin(a1);
    ply(ctx, [
      [ax + tx * 5, ay + ty * 5],
      [ax - tx * 3 + nx * 4.5, ay - ty * 3 + ny * 4.5],
      [ax - tx * 3 - nx * 4.5, ay - ty * 3 - ny * 4.5],
    ], '#ffffff');
  }
  return { canvas, w, h };
}

export function drawSignBaikalRing() {
  const { canvas, ctx, w, h } = mkCanvas(142, 104);
  rct(ctx, 22, 54, 6, 50, '#5a6069');
  rct(ctx, 114, 54, 6, 50, '#5a6069');
  rct(ctx, 4, 8, 134, 48, '#0b386b');
  rct(ctx, 7, 11, 128, 42, '#0d56a6');
  ctx.strokeStyle = '#f4f7fc';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(8.5, 12.5, 125, 39);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('БАЙКАЛЬСКОЕ КОЛЬЦО', 71, 25);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('ГЭС → • 4.3', 71, 41);
  return { canvas, w, h };
}

export function drawEternalFlame() {
  const star = drawEternalFlameStarFallback();
  return buildEternalFlameFrame(star.canvas, 0);
}

export function drawGesCrane() {
  // Iconic blue-grey hydroelectric dam steel gantry crane (козловой кран Иркутской ГЭС)
  const { canvas, ctx, w, h } = mkCanvas(130, 160);
  const C_DARK = '#394654';
  const C_MID = '#56697d';
  const C_HI = '#7e93a8';
  const C_CAB = '#b8c4d1';

  // Concrete rail footings w/ yellow-black hazard bumpers
  for (const fx of [18, 92]) {
    rct(ctx, fx, 146, 20, 10, '#2a3038');
    rct(ctx, fx + 2, 140, 16, 6, '#e6b800');
    for (let hx = fx + 3; hx < fx + 16; hx += 5) rct(ctx, hx, 140, 2, 6, '#1a1d24');
  }
  // Twin splayed steel lattice legs
  const drawLeg = (xBot, xTop) => {
    ln(ctx, xBot, 142, xTop, 40, C_DARK, 7);
    ln(ctx, xBot + 14, 142, xTop + 10, 40, C_DARK, 6);
    ln(ctx, xBot + 2, 142, xTop + 2, 40, C_MID, 3);
    ln(ctx, xBot + 12, 142, xTop + 8, 40, C_HI, 2);
    for (let t = 0; t < 5; t++) {
      const y0 = 136 - t * 20;
      const y1 = y0 - 20;
      const u0 = t / 5, u1 = (t + 1) / 5;
      const lx0 = xBot + (xTop - xBot) * u0;
      const lx1 = xBot + (xTop - xBot) * u1;
      ln(ctx, lx0, y0, lx1 + 10, y1, C_MID, 2);
      ln(ctx, lx0 + 14, y0, lx1, y1, C_HI, 2);
      ln(ctx, lx0, y0, lx0 + 14, y0, C_DARK, 2);
    }
  };
  drawLeg(21, 36);
  drawLeg(95, 84);

  // Horizontal overhead hoist girder bridge
  rct(ctx, 14, 34, 102, 14, C_DARK);
  rct(ctx, 16, 36, 98, 10, C_MID);
  rct(ctx, 16, 36, 98, 3, C_HI);
  // Handrail along bridge top
  ln(ctx, 16, 30, 114, 30, C_HI, 1.5);
  for (let rx = 20; rx <= 112; rx += 12) ln(ctx, rx, 30, rx, 35, C_MID, 1);

  // Upper square machinery house / operator cabin
  rct(ctx, 42, 8, 46, 28, C_DARK);
  rct(ctx, 44, 10, 42, 24, C_CAB);
  rct(ctx, 40, 6, 50, 4, C_MID);
  // Sunlit operator windows
  rct(ctx, 48, 15, 10, 8, '#26394d');
  rct(ctx, 62, 15, 10, 8, '#26394d');
  rct(ctx, 76, 15, 6, 8, '#26394d');
  rct(ctx, 49, 16, 4, 3, '#7bb8de');
  rct(ctx, 63, 16, 4, 3, '#7bb8de');

  // Hoist cables & heavy yellow hook block hanging from center bridge
  ln(ctx, 62, 48, 62, 84, '#1b2028', 1.5);
  ln(ctx, 68, 48, 68, 84, '#1b2028', 1.5);
  rct(ctx, 58, 82, 14, 9, '#e6b800');
  rct(ctx, 60, 84, 10, 5, '#1b2028');
  rct(ctx, 63, 91, 4, 6, '#394654');

  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawGesTower() {
  // Monumental grey concrete Irkutsk GES powerhouse end-tower
  const { canvas, ctx, w, h } = mkCanvas(124, 132);
  rct(ctx, 10, 120, 104, 10, '#5a616c');
  rct(ctx, 14, 36, 96, 84, '#8b93a0');
  rct(ctx, 14, 36, 22, 84, '#a2aab6');
  // Upper control-room penthouse
  rct(ctx, 22, 14, 80, 24, '#7d8694');
  rct(ctx, 18, 10, 88, 6, '#b4bcc8');
  rct(ctx, 12, 34, 100, 5, '#b4bcc8');
  // Monumental vertical pilasters & tall industrial windows
  for (let i = 0; i < 5; i++) {
    const wx = 24 + i * 17;
    rct(ctx, wx, 46, 11, 56, '#2e3e50');
    rct(ctx, wx + 2, 48, 3, 52, '#5c7c99');
    for (let wy = 56; wy < 98; wy += 12) ln(ctx, wx, wy, wx + 11, wy, '#7a828f', 1.5);
  }
  // Upper control room horizontal glass strip
  rct(ctx, 28, 20, 68, 10, '#2a3a4c');
  for (let x = 32; x < 92; x += 10) rct(ctx, x, 21, 5, 7, '#6ea5cc');
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawGesPylon() {
  // Tall galvanized-steel high-voltage transmission tower (ЛЭП)
  const { canvas, ctx, w, h } = mkCanvas(110, 176);
  const C = '#5e6b78';
  const HI = '#91a1b0';
  // Tapered main lattice legs
  ln(ctx, 30, 172, 48, 14, C, 3);
  ln(ctx, 80, 172, 62, 14, C, 3);
  ln(ctx, 31, 172, 49, 14, HI, 1);
  ln(ctx, 79, 172, 61, 14, HI, 1);
  // Top lightning mast
  ln(ctx, 55, 2, 55, 16, C, 2);
  // Cross-bracing X lattice
  for (let y = 160; y >= 32; y -= 22) {
    const u0 = (172 - y) / 158;
    const u1 = (172 - (y - 22)) / 158;
    const xl0 = 30 + 18 * u0, xr0 = 80 - 18 * u0;
    const xl1 = 30 + 18 * u1, xr1 = 80 - 18 * u1;
    ln(ctx, xl0, y, xr1, y - 22, C, 1.5);
    ln(ctx, xr0, y, xl1, y - 22, C, 1.5);
    ln(ctx, xl0, y, xr0, y, C, 1.5);
  }
  // 3 tiers of wide high-voltage cross-arms with hanging ceramic insulators
  for (const [ay, span] of [[38, 34], [64, 48], [92, 42]]) {
    ln(ctx, 55 - span, ay, 55 + span, ay, C, 3);
    ln(ctx, 55 - span, ay - 2, 55, ay - 9, C, 1.5);
    ln(ctx, 55 + span, ay - 2, 55, ay - 9, C, 1.5);
    for (const side of [-1, 1]) {
      const ix = 55 + side * (span - 2);
      ln(ctx, ix, ay + 1, ix, ay + 12, '#cbd5e1', 2.5);
      rct(ctx, ix - 2, ay + 6, 4, 2, '#475569');
    }
  }
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawYurt() {
  const { canvas, ctx, w, h } = mkCanvas(104, 72);
  ell(ctx, 52, 66, 46, 5, 'rgba(0,0,0,0.34)');
  // White felt cylindrical wall
  rct(ctx, 14, 38, 76, 26, '#e8e2d5');
  rct(ctx, 14, 58, 76, 6, '#c2b9a7');
  // Decorative Buryat ornamental frieze band
  rct(ctx, 14, 38, 76, 5, '#1e5ba8');
  for (let x = 18; x < 86; x += 8) {
    rct(ctx, x, 39, 4, 3, '#ffd24d');
  }
  // Conical white felt roof + central wooden smoke ring (тооно)
  ply(ctx, [[52, 14], [92, 38], [12, 38]], '#f5f1e6');
  ply(ctx, [[52, 14], [92, 38], [52, 38]], '#ded7c8');
  rct(ctx, 43, 12, 18, 5, '#b84228');
  // Painted wooden Buryat door
  rct(ctx, 42, 46, 20, 18, '#b53822');
  rct(ctx, 44, 48, 16, 14, '#d95a34');
  rct(ctx, 48, 52, 8, 6, '#ffd24d');
  applyDarkOutline(canvas);
  return { canvas, w, h };
}

export function drawBuryatFence() {
  const { canvas, ctx, w, h } = mkCanvas(96, 46);
  rct(ctx, 2, 18, 92, 24, '#7a5232');
  for (let x = 6; x < 92; x += 12) {
    rct(ctx, x, 10, 5, 34, '#5e3c22');
    rct(ctx, x + 1, 10, 3, 2, '#f0d27a');
  }
  // Blue-white-gold Buryat soyombo/ornament band
  rct(ctx, 2, 22, 92, 8, '#1658a6');
  rct(ctx, 2, 30, 92, 3, '#f2f5fa');
  for (let x = 8; x < 88; x += 14) {
    rct(ctx, x, 24, 6, 4, '#ffd24d');
  }
  applyDarkOutline(canvas);
  return { canvas, w, h };
}

export function drawDatsan() {
  // Grand Tibetan-Buryat main Tsogchen Dugan temple (Цогчен-дуган)
  const { canvas, ctx, w, h } = mkCanvas(176, 154);
  ell(ctx, 88, 146, 78, 7, 'rgba(0,0,0,0.34)');
  // Stepped white granite terrace & entrance stairs
  rct(ctx, 14, 122, 148, 22, '#ddd8cd');
  rct(ctx, 18, 118, 140, 6, '#f0ece2');
  rct(ctx, 66, 126, 44, 18, '#b5afa2');
  for (let sy = 128; sy < 144; sy += 4) ln(ctx, 66, sy, 110, sy, '#7a7468', 1);
  // Crimson lower temple walls + golden cornice pillars
  rct(ctx, 26, 80, 124, 40, '#9c221d');
  rct(ctx, 26, 80, 124, 5, '#e8be4a');
  for (let x = 30; x <= 142; x += 16) rct(ctx, x, 84, 5, 36, '#d9a438');
  // Central red-gold entrance portico with prayer curtain
  rct(ctx, 68, 90, 40, 30, '#301412');
  rct(ctx, 72, 94, 32, 26, '#e0b248');
  rct(ctx, 76, 98, 24, 22, '#7d1c17');
  rct(ctx, 84, 98, 8, 22, '#f2cf66');
  // Windows with Tibetan black trapezoidal surrounds
  for (const wx of [44, 116]) {
    ply(ctx, [[wx - 2, 92], [wx + 18, 92], [wx + 16, 110], [wx, 110]], '#1f1618');
    rct(ctx, wx + 2, 95, 12, 12, '#2d4559');
    rct(ctx, wx + 4, 97, 8, 8, '#f0c75e');
  }
  // Tier 1 sweeping upturned turquoise-emerald & gold pagoda roof
  ply(ctx, [[6, 84], [170, 84], [140, 60], [36, 60]], '#166e59');
  ply(ctx, [[12, 82], [164, 82], [136, 62], [40, 62]], '#219174');
  for (let rx = 24; rx <= 152; rx += 14) ln(ctx, rx, 82, 88 + (rx - 88) * 0.65, 62, '#105443', 1.4);
  ply(ctx, [[4, 84], [172, 84], [162, 78], [14, 78]], '#f0cb5c');
  // Upturned dragon-tail eaves
  ply(ctx, [[2, 76], [14, 84], [18, 76]], '#f5d469');
  ply(ctx, [[174, 76], [162, 84], [158, 76]], '#f5d469');
  // Golden Dharmachakra (Колесо Дхармы) flanked by two deer on Tier 1 roof crest!
  ell(ctx, 88, 54, 7, 7, '#f5d469');
  ell(ctx, 88, 54, 4, 4, '#9c221d');
  rct(ctx, 87, 46, 2, 16, '#ffe994');
  rct(ctx, 80, 53, 16, 2, '#ffe994');
  ell(ctx, 73, 57, 5, 3, '#d99e36');
  ell(ctx, 103, 57, 5, 3, '#d99e36');
  // Tier 2 upper shrine hall
  rct(ctx, 50, 38, 76, 22, '#ab2720');
  rct(ctx, 50, 38, 76, 4, '#f0cb5c');
  for (let wx = 60; wx <= 108; wx += 14) rct(ctx, wx, 45, 8, 10, '#f2cf66');
  // Tier 2 sweeping roof + golden ganzhir spire
  ply(ctx, [[34, 40], [142, 40], [116, 22], [60, 22]], '#1d8267');
  ply(ctx, [[30, 40], [146, 40], [136, 35], [40, 35]], '#f2cf66');
  ply(ctx, [[88, 5], [100, 22], [76, 22]], '#f5d469');
  rct(ctx, 86, 2, 4, 7, '#fff1a6');
  ell(ctx, 88, 10, 4, 3, '#ffe378');
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawDatsanDugan() {
  // Secondary Tibetan monastery hall with spinning golden prayer wheels (хурдэ) along the porch
  const { canvas, ctx, w, h } = mkCanvas(136, 126);
  ell(ctx, 68, 119, 60, 6, 'rgba(0,0,0,0.34)');
  // Stone plinth
  rct(ctx, 14, 100, 108, 18, '#d4cfc2');
  rct(ctx, 12, 98, 112, 4, '#eae5d8');
  // White plastered monastery lower walls + crimson upper frieze band
  rct(ctx, 20, 60, 96, 38, '#ebe6da');
  rct(ctx, 18, 56, 100, 10, '#96221c');
  rct(ctx, 18, 65, 100, 3, '#e8be4a');
  // Row of golden spinning Tibetan prayer drums (хурдэ) along the porch!
  for (let px = 26; px <= 104; px += 9) {
    rct(ctx, px, 84, 6, 12, '#d9a134');
    rct(ctx, px + 1, 86, 2, 8, '#ffe680');
    rct(ctx, px - 1, 82, 8, 2, '#5c3820');
  }
  // Ornate wooden doorway
  rct(ctx, 57, 68, 22, 30, '#8c1e19');
  rct(ctx, 60, 72, 16, 26, '#e0b248');
  rct(ctx, 63, 76, 10, 22, '#5e1410');
  // Sweeping upturned emerald-gold Tibetan roof
  ply(ctx, [[8, 58], [128, 58], [104, 34], [32, 34]], '#166e59');
  ply(ctx, [[14, 56], [122, 56], [100, 36], [36, 36]], '#229173');
  ply(ctx, [[6, 58], [130, 58], [120, 52], [16, 52]], '#f0cb5c');
  // Golden ridge beam & twin roof finials
  rct(ctx, 30, 30, 76, 5, '#e8be4a');
  ply(ctx, [[68, 12], [76, 30], [60, 30]], '#f5d469');
  rct(ctx, 34, 20, 5, 11, '#f2cf66');
  rct(ctx, 97, 20, 5, 11, '#f2cf66');
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawBuddhistStupa() {
  // Traditional snow-white Tibetan Suburgan (Субурган) stupa w/ golden spire & khadag ribbons
  const { canvas, ctx, w, h } = mkCanvas(76, 134);
  ell(ctx, 38, 126, 29, 5, 'rgba(0,0,0,0.34)');
  // Stepped square white lotus base plinth
  rct(ctx, 10, 108, 56, 16, '#dad6cc');
  rct(ctx, 14, 96, 48, 13, '#edeae2');
  rct(ctx, 18, 86, 40, 11, '#f5f2eb');
  // Crimson-gold decorative trim around plinth
  rct(ctx, 12, 106, 52, 3, '#a62820');
  rct(ctx, 16, 94, 44, 3, '#e8be4a');
  // Fluttering blue/yellow/red Tibetan khadag scarf ribbons tied around the base
  ln(ctx, 18, 95, 11, 112, '#2b6be6', 2.5);
  ln(ctx, 22, 95, 17, 116, '#f2c629', 2);
  ln(ctx, 56, 95, 64, 113, '#e03a28', 2.5);
  ln(ctx, 52, 95, 58, 118, '#28a352', 2);
  // White dome (Bumpa) with golden painted shrine niche
  ell(ctx, 38, 69, 20, 21, '#f2efe8');
  ell(ctx, 35, 65, 13, 14, '#ffffff');
  rct(ctx, 31, 60, 14, 16, '#d9a134');
  rct(ctx, 33, 62, 10, 12, '#2a3648');
  ell(ctx, 38, 69, 3, 4, '#f5d469');
  // Harmika cube box above dome
  rct(ctx, 29, 44, 18, 10, '#e8be4a');
  rct(ctx, 31, 46, 14, 6, '#9c221d');
  // 13-ring tapering golden spire + sun-and-moon finial
  ply(ctx, [[38, 12], [45, 44], [31, 44]], '#e0ad38');
  for (let y = 18; y <= 42; y += 3.5) {
    const half = 1 + ((y - 12) / 32) * 6;
    ln(ctx, 38 - half, y, 38 + half, y, '#fff09e', 1.2);
  }
  ell(ctx, 38, 10, 4, 3, '#fff0a6');
  rct(ctx, 37, 4, 2, 5, '#ffe678');
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function drawBannerBillboard(text, bg = '#c92a2a', accent = '#ffe066', textCol = '#fff7d6') {
  const { canvas, ctx, w, h } = mkCanvas(116, 94);
  // Twin steel legs
  rct(ctx, 20, 56, 6, 36, '#39404d');
  rct(ctx, 90, 56, 6, 36, '#39404d');
  // Billboard board
  rct(ctx, 6, 10, 104, 48, accent);
  rct(ctx, 10, 14, 96, 40, bg);
  ctx.fillStyle = textCol;
  ctx.font = `bold ${text.length > 6 ? 15 : 22}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 58, 34);
  // Decorative bottom stripe
  rct(ctx, 10, 48, 96, 4, '#24181a');
  applyDarkOutline(canvas);
  return { canvas, w, h };
}

export function drawNerpaRock() {
  const { canvas, ctx, w, h } = mkCanvas(88, 56);
  // Coastal granite boulder in Lake Baikal water
  ply(ctx, [[8, 48], [18, 28], [44, 22], [72, 26], [82, 46], [76, 52], [12, 52]], '#6b7580');
  ply(ctx, [[18, 28], [44, 22], [68, 26], [62, 34], [24, 34]], '#8c97a3');
  // White foam ring around boulder base
  ell(ctx, 45, 50, 39, 3.5, '#d6f4ff');
  // Plump silver-grey Baikal seal (nerpa!) basking on the rock
  ell(ctx, 44, 22, 16, 8, '#8d99a6');
  ell(ctx, 42, 20, 12, 5, '#b6c2cf');
  // Cute round head & dark expressive eyes
  ell(ctx, 57, 17, 7, 6, '#96a2b0');
  rct(ctx, 59, 15, 2, 2, '#11141c');
  rct(ctx, 63, 18, 2, 1, '#11141c');
  // Tail flipper
  ply(ctx, [[28, 22], [18, 17], [19, 27]], '#6c7785');
  // Second baby nerpa beside it
  ell(ctx, 30, 29, 9, 4.5, '#7f8b99');
  ell(ctx, 37, 26, 4, 3.5, '#96a2b0');
  rct(ctx, 38, 25, 1, 1, '#11141c');
  applyDarkOutline(canvas);
  return { canvas, w, h };
}

export function drawSupRider() {
  const { canvas, ctx, w, h } = mkCanvas(72, 74);
  // Open icy Baikal water puddle + SUP board
  ell(ctx, 36, 65, 32, 6, '#2b86b8');
  ply(ctx, [[8, 62], [64, 62], [58, 68], [14, 68]], '#ff5938');
  ply(ctx, [[12, 61], [60, 61], [56, 63], [16, 63]], '#ffe3d6');
  // Winter-jacketed Baikal paddleboarder
  rct(ctx, 31, 44, 4, 18, '#1b263b');
  rct(ctx, 37, 44, 4, 18, '#1b263b');
  rct(ctx, 28, 24, 16, 22, '#f7c948'); // bright yellow parka
  rct(ctx, 30, 26, 12, 18, '#e3a624');
  // Beanie & head
  ell(ctx, 36, 17, 6, 6, '#f2c6a0');
  ply(ctx, [[29, 16], [43, 16], [40, 10], [32, 10]], '#3498db');
  // Paddle diagonal across body
  ln(ctx, 18, 22, 54, 62, '#222630', 3);
  ply(ctx, [[52, 58], [59, 64], [54, 68], [48, 62]], '#4ef5ff');
  applyDarkOutline(canvas);
  return { canvas, w, h };
}

export function drawSignGES() {
  const { canvas, ctx, w, h } = mkCanvas(118, 96);
  rct(ctx, 22, 46, 5, 48, '#5a6270');
  rct(ctx, 91, 46, 5, 48, '#5a6270');
  rct(ctx, 6, 12, 106, 36, '#f4f7fc');
  rct(ctx, 9, 15, 100, 30, '#0d56a6');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ИРКУТСКАЯ', 59, 25);
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('ГЭС', 59, 38);
  applyDarkOutline(canvas);
  return { canvas, w, h };
}

// ------------------------------------------------------------
// TRAFFIC VEHICLES: rear + FRONT (oncoming with glowing headlights!)
// ------------------------------------------------------------
function drawGenericBoxCar({ w = 78, h = 58, body = '#c0392b', roof = '#e74c3c', trim = '#dce2eb', glass = '#1a2333', label = null, front = false, viewAngle = 0, tall = false, kitt = false, truck = false }) {
  const { canvas, ctx } = mkCanvas(w, h);
  const shift = viewAngle * 5;
  const x0 = 9 + Math.max(0, shift);
  const cw = w - 18 - Math.abs(shift);
  const bodyTop = tall ? 10 : Math.round(h * 0.42);
  const roofTop = tall ? 6 : Math.round(h * 0.16);
  const bot = h - 7;

  ell(ctx, w / 2, bot + 2, cw * 0.52, 3.5, 'rgba(0,0,0,0.48)');
  // Tires
  rct(ctx, x0 + 2, bot - 8, 12, 10, '#101015');
  rct(ctx, x0 + cw - 14, bot - 8, 12, 10, '#101015');

  // Side peek when viewed from adjacent lane
  if (viewAngle !== 0) {
    const sx = viewAngle > 0 ? x0 - 6 : x0 + cw;
    rct(ctx, sx, roofTop + 6, 7, bot - roofTop - 10, '#2a2e38');
  }

  // Body & roof
  if (truck) {
    // Tall semi-truck trailer / box
    rct(ctx, x0, roofTop, cw, bot - roofTop - 4, body);
    rct(ctx, x0 + 3, roofTop + 3, cw - 6, bot - roofTop - 10, roof);
    rct(ctx, x0, bot - 10, cw, 6, '#2b303a');
  } else {
    ply(ctx, [[x0 + 7, roofTop], [x0 + cw - 7, roofTop], [x0 + cw - 1, bodyTop], [x0 + 1, bodyTop]], roof);
    rct(ctx, x0, bodyTop, cw, bot - bodyTop - 3, body);
    // Rear/front windshield
    ply(ctx, [[x0 + 9, roofTop + 3], [x0 + cw - 9, roofTop + 3], [x0 + cw - 4, bodyTop - 1], [x0 + 4, bodyTop - 1]], glass);
  }

  if (front) {
    // Oncoming front view: grille + bright headlights!
    if (!truck) {
      rct(ctx, x0 + Math.round(cw * 0.25), bodyTop + 9, Math.round(cw * 0.5), 7, '#181c24');
      ln(ctx, x0 + Math.round(cw * 0.25), bodyTop + 12, x0 + Math.round(cw * 0.75), bodyTop + 12, trim, 1);
    } else {
      rct(ctx, x0 + 10, bot - 26, cw - 20, 12, '#181c24');
    }
    if (kitt) {
      // KITT iconic red scanner bar!
      rct(ctx, x0 + Math.round(cw * 0.22), bodyTop + 6, Math.round(cw * 0.56), 3, '#ff1f3d');
      rct(ctx, x0 + Math.round(cw * 0.42), bodyTop + 5, Math.round(cw * 0.16), 5, '#ffb3bf');
    }
    rct(ctx, x0 + 3, bodyTop + (truck ? (bot - bodyTop - 22) : 8), 11, 6, '#fff8c4');
    rct(ctx, x0 + cw - 14, bodyTop + (truck ? (bot - bodyTop - 22) : 8), 11, 6, '#fff8c4');
  } else {
    // Rear view: taillights + plate + optional KITT scanner
    if (kitt) {
      rct(ctx, x0 + 4, bodyTop + 6, cw - 8, 5, '#2b090e');
      rct(ctx, x0 + 6, bodyTop + 7, 14, 3, '#ff1f3d');
      rct(ctx, x0 + cw - 20, bodyTop + 7, 14, 3, '#ff1f3d');
      rct(ctx, x0 + Math.round(cw * 0.40), bodyTop + 7, Math.round(cw * 0.20), 3, '#ff4d6d');
    } else {
      rct(ctx, x0 + 3, bodyTop + (truck ? (bot - bodyTop - 20) : 7), 12, 6, '#e62222');
      rct(ctx, x0 + cw - 15, bodyTop + (truck ? (bot - bodyTop - 20) : 7), 12, 6, '#e62222');
    }
    // Plate
    rct(ctx, x0 + Math.round(cw * 0.36), bot - 13, Math.round(cw * 0.28), 5, '#f0f4fa');
  }

  // Bumper
  rct(ctx, x0 - 1, bot - 8, cw + 2, 5, trim);

  if (label) {
    ctx.fillStyle = front ? '#ffe066' : '#fff5c2';
    ctx.font = `bold ${tall ? 12 : 9}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, tall ? 20 : roofTop + 9);
  }
  applyDarkOutline(canvas, [27, 18, 28], 185);
  return { canvas, w, h };
}

export function registerExtraSprites(atlas) {
  // Landmarks & props (4-frame animated Eternal Flame cutout star podium!)
  const starBase = drawEternalFlameStarFallback();
  atlas.eternal_flame_star = starBase;
  for (let f = 0; f < 4; f++) {
    atlas[`eternal_flame_${f}`] = buildEternalFlameFrame(starBase.canvas, f);
  }
  atlas.eternal_flame = atlas.eternal_flame_0;
  for (let f = 0; f < 4; f++) {
    atlas[`eternal_flame_fire_${f}`] = drawEternalFlameFire(f);
  }
  atlas.eternal_flame_fire = atlas.eternal_flame_fire_0;
  atlas.stela_baikal_ring = drawStelaBaikalRing();
  atlas.sign_roundabout = drawSignRoundabout43();
  atlas.sign_baikal_ring = drawSignBaikalRing();
  atlas.ges_crane = drawGesCrane();
  atlas.ges_tower = drawGesTower();
  atlas.ges_pylon = drawGesPylon();
  atlas.sign_ges = drawSignGES();
  atlas.yurt = drawYurt();
  atlas.buryat_fence = drawBuryatFence();
  atlas.datsan = drawDatsan();
  atlas.datsan_dugan = drawDatsanDugan();
  atlas.buddhist_stupa = drawBuddhistStupa();
  atlas.datsan_altar = drawDatsanAltarFallback();
  // Fallback 5-color Buryat birth-year ritual flag poles
  const poleColors = {
    serge_pole_blue: '#2266ee',
    serge_pole_white: '#f4f7fc',
    serge_pole_red: '#e23626',
    serge_pole_green: '#24a64d',
    serge_pole_yellow: '#f2c424',
  };
  for (const [k, hex] of Object.entries(poleColors)) {
    atlas[k] = drawSergeFlagFallback(hex);
  }
  // Fallback 16 grazing Siberian cow butt variants (overridden by PNGs when loaded)
  const cowCoats = ['#9c5930', '#23262e', '#b84a26', '#d9be93'];
  for (let i = 0; i < 16; i++) {
    atlas[`cow_butt_${i}`] = drawCowButtFallback(cowCoats[i % 4], (i & 8) !== 0);
  }
  // Fallback orthogonal 3D wall strips (overridden by zero-quota PNG crops on load!)
  atlas.facade_pagoda_wall = drawPagodaWallFallback(144, 64, '#d9b578', '#a3231d', true);
  atlas.endwall_pagoda_wall = drawPagodaWallFallback(96, 64, '#c7a264', '#8f1d18', false);
  atlas.facade_pagoda_upper = drawPagodaWallFallback(112, 44, '#d9b578', '#a3231d', false);
  atlas.facade_dugan_wall = drawPagodaWallFallback(128, 64, '#a62620', '#731612', true);
  atlas.endwall_dugan_wall = drawPagodaWallFallback(96, 64, '#8f1f1a', '#631310', false);
  atlas.tex_yurt_wall = drawYurtWallFallback(56, 64);
  atlas.tex_yurt_door = drawYurtDoorFallback(56, 68);
  atlas.facade_retro_tower = drawSynthFacadeFallback(144, 192, 'retro_tower');
  atlas.facade_retro_arcade = drawSynthFacadeFallback(144, 192, 'retro_arcade');
  atlas.facade_vapor_plaza = drawSynthFacadeFallback(144, 192, 'vapor_plaza');
  atlas.facade_vapor_atrium = drawSynthFacadeFallback(144, 192, 'vapor_atrium');
  atlas.retro_billboard = drawRetroBillboardFallback();
  atlas.banner_pozy = drawBannerBillboard('ПОЗЫ', '#c92a2a', '#ffe066', '#fff7d6');
  atlas.banner_chebureki = drawBannerBillboard('ЧЕБУРЕКИ', '#0d56a6', '#ffd94a', '#ffffff');
  atlas.nerpa_rock = drawNerpaRock();
  atlas.sup_rider = drawSupRider();

  // New traffic vehicles (rear + front oncoming views for -1, 0, 1!)
  const newCars = {
    car_aerocity:     { w: 100, h: 86, body: '#c92a2a', roof: '#e85959', trim: '#f1f3f5', glass: '#1a2430', label: '80', tall: true },
    car_paz_ufo:      { w: 96, h: 84, body: '#868e96', roof: '#adb5bd', trim: '#343a40', glass: '#1a2430', label: 'UFO', tall: true },
    car_istana45:     { w: 86, h: 72, body: '#1f232b', roof: '#323946', trim: '#868e96', glass: '#10141a', label: '45', tall: true },
    car_vaz2102:      { w: 78, h: 58, body: '#2b6e3f', roof: '#3b8c52', trim: '#ced4da', glass: '#18242e' },
    car_bus80:        { w: 94, h: 80, body: '#c92a2a', roof: '#e85959', trim: '#bdc3c7', glass: '#1a2c3e', label: '80', tall: true },
    car_corolla:      { w: 74, h: 52, body: '#7f8c8d', roof: '#aeb6bf', trim: '#d5dbdb', glass: '#17202a' },
    car_fura_ru:      { w: 100, h: 92, body: '#1c5db6', roof: '#f4f6f9', trim: '#d92f2f', glass: '#141923', label: 'RUS', tall: true, truck: true },
    car_fura:         { w: 96, h: 88, body: '#1c5db6', roof: '#f4f6f9', trim: '#39404d', glass: '#141923', label: 'TIR', tall: true, truck: true },
    car_lesovoz:      { w: 100, h: 90, body: '#6e4b2e', roof: '#8f643e', trim: '#39404d', glass: '#141923', label: 'WOOD', tall: true, truck: true },
    car_niva:         { w: 78, h: 60, body: '#2c5530', roof: '#3f7344', trim: '#cbd2e0', glass: '#152028' },
    car_pajero4:      { w: 88, h: 68, body: '#2c333d', roof: '#465161', trim: '#c7ced8', glass: '#101620' },
    car_hiace:        { w: 86, h: 72, body: '#e9ecef', roof: '#f8f9fa', trim: '#4dabf7', glass: '#182430', tall: true },
    car_transit:      { w: 88, h: 76, body: '#adb5bd', roof: '#dee2e6', trim: '#1c7ed6', glass: '#182430', tall: true },
    car_khivus:       { w: 100, h: 78, body: '#f1f3f5', roof: '#1c7ed6', trim: '#212529', glass: '#0f2238', tall: true },
    car_lc100:        { w: 84, h: 66, body: '#1f2933', roof: '#364152', trim: '#c7ced8', glass: '#101620' },
    car_kozel:        { w: 78, h: 64, body: '#4b5c42', roof: '#627556', trim: '#2a3026', glass: '#18212b' },
    car_daihatsu:     { w: 66, h: 54, body: '#f1c40f', roof: '#f7dc6f', trim: '#e5e7eb', glass: '#1f2937' },
    car_kitt:         { w: 78, h: 48, body: '#14141a', roof: '#262633', trim: '#38384a', glass: '#0e0e14', kitt: true },
    car_delorean:     { w: 80, h: 48, body: '#adb5bd', roof: '#ced4da', trim: '#343a40', glass: '#141a24' },
    car_testarossa:   { w: 86, h: 46, body: '#d92626', roof: '#f03e3e', trim: '#212529', glass: '#121218' },
    car_mustang67:    { w: 80, h: 50, body: '#1b3b73', roof: '#2b59a8', trim: '#f8f9fa', glass: '#111824' },
    car_impala67:     { w: 84, h: 50, body: '#181a20', roof: '#2c303a', trim: '#dee2e6', glass: '#10141a' },
    car_vapor_merc:   { w: 82, h: 56, body: '#66d9cc', roof: '#f5a9d0', trim: '#f8f9fa', glass: '#2d1c47' },
    car_vapor_cabrio: { w: 80, h: 50, body: '#ff66b8', roof: '#66f2f5', trim: '#ffffff', glass: '#2d1c47' },
    car_retro_wedge:  { w: 78, h: 46, body: '#ff2e93', roof: '#ff66b2', trim: '#24f6ff', glass: '#140c29' },
  };
  for (const [key, cfg] of Object.entries(newCars)) {
    for (const ang of [-1, 0, 1]) {
      atlas[`${key}_${ang}`] = drawGenericBoxCar({ ...cfg, front: false, viewAngle: ang });
      atlas[`${key}_front_${ang}`] = drawGenericBoxCar({ ...cfg, front: true, viewAngle: ang });
    }
    atlas[key] = atlas[`${key}_0`];
    atlas[`${key}_front`] = atlas[`${key}_front_0`];
  }

  // Front oncoming views for existing traffic cars!
  const existingFront = {
    car_lada:       { w: 76, h: 56, body: '#b02828', roof: '#d94545', trim: '#cbd2e0', glass: '#172030' },
    car_bukhanka:   { w: 76, h: 66, body: '#58694e', roof: '#90a681', trim: '#282e27', glass: '#18212b', tall: true },
    car_mark2:      { w: 76, h: 54, body: '#dce3ed', roof: '#f7faff', trim: '#b8c2d1', glass: '#141a29' },
    car_marshrutka: { w: 80, h: 68, body: '#f0b429', roof: '#ffe08a', trim: '#2f3542', glass: '#18212e', label: '45', tall: true },
  };
  for (const [key, cfg] of Object.entries(existingFront)) {
    for (const ang of [-1, 0, 1]) {
      atlas[`${key}_front_${ang}`] = drawGenericBoxCar({ ...cfg, front: true, viewAngle: ang });
    }
    atlas[`${key}_front`] = atlas[`${key}_front_0`];
  }
}

function drawDatsanAltarFallback() {
  const { canvas, ctx, w, h } = mkCanvas(64, 72);
  // Crimson table + upturned green canopy
  rct(ctx, 12, 42, 40, 14, '#a62626');
  rct(ctx, 14, 56, 6, 14, '#7d1b1b');
  rct(ctx, 44, 56, 6, 14, '#7d1b1b');
  rct(ctx, 16, 18, 4, 24, '#962020');
  rct(ctx, 44, 18, 4, 24, '#962020');
  rct(ctx, 6, 12, 52, 8, '#1e8064');
  rct(ctx, 14, 8, 36, 6, '#e0a92b');
  rct(ctx, 28, 34, 8, 8, '#c9933a');
  rct(ctx, 20, 36, 5, 6, '#f2c94c');
  rct(ctx, 39, 36, 5, 6, '#f2c94c');
  applyDarkOutline(canvas, [27, 18, 28], 180);
  return { canvas, w, h };
}

function drawPagodaWallFallback(w, h, wallHex, pillarHex, withDoor) {
  const { canvas, ctx } = mkCanvas(w, h);
  rct(ctx, 0, 0, w, h, wallHex);
  rct(ctx, 0, 0, w, Math.round(h * 0.14), '#1c4d8f');
  rct(ctx, 0, Math.round(h * 0.12), w, 3, '#e8bc3d');
  rct(ctx, 0, Math.round(h * 0.88), w, Math.round(h * 0.12), '#7d1b16');
  const cols = withDoor ? 4 : 3;
  for (let i = 0; i <= cols; i++) {
    const px = Math.round((i / cols) * (w - 8));
    rct(ctx, px, Math.round(h * 0.14), 8, Math.round(h * 0.78), pillarHex);
  }
  if (withDoor) {
    const dx = Math.round(w * 0.36);
    rct(ctx, dx, Math.round(h * 0.30), Math.round(w * 0.28), Math.round(h * 0.60), '#3b1512');
    rct(ctx, dx + 2, Math.round(h * 0.33), Math.round(w * 0.11), Math.round(h * 0.54), '#8a231c');
    rct(ctx, dx + Math.round(w * 0.15), Math.round(h * 0.33), Math.round(w * 0.11), Math.round(h * 0.54), '#8a231c');
  }
  return { canvas, w, h, loaded: false };
}

function drawYurtWallFallback(w, h) {
  const { canvas, ctx } = mkCanvas(w, h);
  rct(ctx, 0, 0, w, h, '#e8dfd0');
  rct(ctx, 0, 0, w, Math.round(h * 0.18), '#2c5ba8');
  rct(ctx, 0, Math.round(h * 0.06), w, Math.round(h * 0.06), '#e5c158');
  rct(ctx, 0, Math.round(h * 0.44), w, 3, '#6e4728');
  rct(ctx, 0, Math.round(h * 0.74), w, 3, '#6e4728');
  return { canvas, w, h, loaded: false };
}

function drawYurtDoorFallback(w, h) {
  const { canvas, ctx } = mkCanvas(w, h);
  rct(ctx, 0, 0, w, h, '#e8dfd0');
  rct(ctx, 0, 0, w, Math.round(h * 0.16), '#2c5ba8');
  rct(ctx, Math.round(w * 0.16), Math.round(h * 0.16), Math.round(w * 0.68), Math.round(h * 0.84), '#b32820');
  rct(ctx, Math.round(w * 0.24), Math.round(h * 0.24), Math.round(w * 0.52), Math.round(h * 0.68), '#d99e30');
  return { canvas, w, h, loaded: false };
}

function drawSynthFacadeFallback(w, h, kind) {
  const { canvas, ctx } = mkCanvas(w, h);
  if (kind === 'retro_tower') {
    rct(ctx, 0, 0, w, h, '#140c2e');
    for (let y = 12; y < h - 12; y += 16) {
      for (let x = 10; x < w - 10; x += 18) {
        rct(ctx, x, y, 12, 9, ((x + y) % 32 === 0) ? '#2df7ff' : '#ff2aa6');
      }
    }
    rct(ctx, 0, 0, w, 4, '#2df7ff');
  } else if (kind === 'retro_arcade') {
    rct(ctx, 0, 0, w, h, '#2c1654');
    rct(ctx, 0, 26, w, 5, '#ff47b6');
    rct(ctx, 0, 88, w, 4, '#36f2ff');
    for (let y = 38; y < h - 40; y += 22) {
      for (let x = 14; x < w - 14; x += 26) rct(ctx, x, y, 16, 12, '#6ae9ff');
    }
    rct(ctx, 0, h - 30, w, 10, '#1ad1c2');
  } else if (kind === 'vapor_plaza') {
    rct(ctx, 0, 0, w, h, '#f2b8d8');
    rct(ctx, 0, 0, w, 10, '#6cebe0');
    for (let x = 0; x < w; x += 16) {
      rct(ctx, x, 10, 8, 8, (x / 16) % 2 === 0 ? '#1b1426' : '#ffffff');
    }
    for (let y = 34; y < h - 24; y += 44) {
      for (let x = 14; x < w - 14; x += 36) {
        rct(ctx, x, y, 22, 34, '#64e2e8');
      }
    }
  } else {
    rct(ctx, 0, 0, w, h, '#e8e2ec');
    for (let x = 12; x < w; x += 30) rct(ctx, x, 16, 10, h - 24, '#f7f4fc');
    for (let x = 24; x < w - 12; x += 30) rct(ctx, x, 28, 12, h - 48, '#a0e0ec');
    rct(ctx, 0, 0, w, 8, '#f0cb66');
  }
  return { canvas, w, h, loaded: false };
}

function drawRetroBillboardFallback() {
  const { canvas, ctx, w, h } = mkCanvas(96, 86);
  rct(ctx, 22, 54, 6, 32, '#2d2640');
  rct(ctx, 68, 54, 6, 32, '#2d2640');
  rct(ctx, 6, 6, 84, 52, '#ff2ea6');
  rct(ctx, 10, 10, 76, 44, '#1b0836');
  ell(ctx, 48, 30, 16, 16, '#ff9a3c');
  rct(ctx, 10, 34, 76, 20, '#300b52');
  ln(ctx, 10, 40, 86, 40, '#2af5ff', 1);
  ln(ctx, 10, 48, 86, 48, '#2af5ff', 1);
  applyDarkOutline(canvas, [20, 10, 32], 180);
  return { canvas, w, h, loaded: false };
}

function drawSergeFlagFallback(flagHex) {
  const { canvas, ctx, w, h } = mkCanvas(42, 82);
  rct(ctx, 12, 8, 8, 72, '#7d4b26');
  rct(ctx, 10, 4, 12, 6, '#a86b32');
  rct(ctx, 20, 14, 18, 13, flagHex);
  rct(ctx, 20, 42, 12, 6, flagHex);
  applyDarkOutline(canvas, [27, 18, 28], 180);
  return { canvas, w, h };
}

function drawCowButtFallback(coatHex, flipX) {
  const { canvas, ctx, w, h } = mkCanvas(56, 48);
  rct(ctx, 14, 16, 26, 20, '#f4efe6');
  rct(ctx, 16, 16, 12, 10, coatHex);
  rct(ctx, 30, 20, 8, 10, coatHex);
  rct(ctx, 16, 36, 5, 10, '#e0d8cc');
  rct(ctx, 33, 36, 5, 10, '#e0d8cc');
  rct(ctx, 26, 22, 3, 14, coatHex);
  if (flipX) {
    const out = mkCanvas(w, h);
    out.ctx.translate(w, 0);
    out.ctx.scale(-1, 1);
    out.ctx.drawImage(canvas, 0, 0);
    applyDarkOutline(out.canvas, [27, 18, 28], 180);
    return { canvas: out.canvas, w, h };
  }
  applyDarkOutline(canvas, [27, 18, 28], 180);
  return { canvas, w, h };
}
