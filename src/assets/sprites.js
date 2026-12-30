// High-detail 16-bit procedural pixel-art sprite atlas for BAIKAL RUN (640x360 HD pixel art)

import { getVehicle } from '../vehicles.js';
import { drawNissanTeanaJ32, drawSkodaYeti5L, registerExtraSprites, buildEternalFlameFrame } from './extra_sprites.js';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx, w, h };
}

function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function poly(ctx, pts, color) {
  if (pts.length < 3) return;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i][1] < minY) minY = pts[i][1];
    if (pts[i][1] > maxY) maxY = pts[i][1];
  }
  minY = Math.floor(minY);
  maxY = Math.ceil(maxY);
  ctx.fillStyle = color;
  for (let y = minY; y <= maxY; y++) {
    const sy = y + 0.5;
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if ((yi <= sy && yj > sy) || (yj <= sy && yi > sy)) {
        xs.push(xi + ((sy - yi) / (yj - yi)) * (xj - xi));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x1 = Math.round(xs[k]);
      const x2 = Math.round(xs[k + 1]);
      if (x2 > x1) ctx.fillRect(x1, y, x2 - x1, 1);
    }
  }
}

function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function line(ctx, x0, y0, x1, y1, color, thick = 1) {
  let ix0 = Math.round(x0), iy0 = Math.round(y0);
  const ix1 = Math.round(x1), iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0), sx = ix0 < ix1 ? 1 : -1;
  const dy = -Math.abs(iy1 - iy0), sy = iy0 < iy1 ? 1 : -1;
  let err = dx + dy;
  ctx.fillStyle = color;
  const r = Math.floor(thick / 2);
  while (true) {
    ctx.fillRect(ix0 - r, iy0 - r, thick, thick);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; ix0 += sx; }
    if (e2 <= dx) { err += dx; iy0 += sy; }
  }
}

// Crisp 4x4 Bayer matrix for procedural dithering
const BAYER_4 = [
  [ 0,  8,  2, 10],
  [12,  4, 14,  6],
  [ 3, 11,  1,  9],
  [15,  7, 13,  5],
];

/**
 * Unifies procedural pixel-art sprites with the warm ink-outlined, 4x4 Bayer-dithered
 * 16-bit illustrated style of irkutsk_skyline_pixel.png.
 */
function applyIllustratedPixelStyle(canvas, opts = {}) {
  if (!canvas || !canvas.width || !canvas.height) return;
  const {
    outline = true,
    outlineColor = [27, 18, 28],
    grain = 6,
    maxY = canvas.height,
    excludeRects = null,
    warmRim = false,
    skipBrightRed = false,
    alphaThresh = 140,
  } = opts;

  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const origAlpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) origAlpha[i] = d[i * 4 + 3];

  const isExcluded = (x, y) => {
    if (!excludeRects) return false;
    for (let k = 0; k < excludeRects.length; k++) {
      const r = excludeRects[k];
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
    }
    return false;
  };

  // 1. Subtle 4x4 Bayer ordered luminance grain (keeps flat shapes rich & illustrated)
  if (grain > 0) {
    for (let y = 0; y < Math.min(h, maxY); y++) {
      const row = BAYER_4[y & 3];
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const a = origAlpha[p];
        if (a < alphaThresh) continue;
        if (isExcluded(x, y)) continue;
        const i = p * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        // Keep bright red/pink taillights & pure white text crisp
        if (skipBrightRed && r > 170 && r - g > 55) continue;
        if (r > 236 && g > 236 && b > 236) continue;
        const t = (row[x & 3] / 16 - 0.5) * grain * 2;
        d[i]     = Math.max(0, Math.min(255, Math.round(r + t)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round(g + t)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round(b + t)));
      }
    }
  }

  // 2. Optional subtle warm golden-hour rim highlight along upper-right silhouette edge (CR-V III)
  if (warmRim) {
    for (let y = 1; y < Math.min(h - 1, Math.floor(maxY * 0.72)); y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (origAlpha[p] < alphaThresh) continue;
        if (isExcluded(x, y)) continue;
        const i = p * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (skipBrightRed && r > 170 && r - g > 55) continue;
        // Edge facing upper-right sky light
        const aboveClear = origAlpha[p - w] < 60;
        const rightClear = origAlpha[p + 1] < 60;
        if (aboveClear || rightClear) {
          // Soft blend toward warm peach/lavender golden-hour rim (#ffdcb0 / #e8c4ff)
          const tintR = rightClear ? 255 : 238;
          const tintG = rightClear ? 220 : 200;
          const tintB = rightClear ? 176 : 255;
          const k = aboveClear && rightClear ? 0.34 : 0.24;
          d[i]     = Math.round(r + (tintR - r) * k);
          d[i + 1] = Math.round(g + (tintG - g) * k);
          d[i + 2] = Math.round(b + (tintB - b) * k);
        }
      }
    }
  }

  // 3. Crisp 1px dark warm-ink outline (#1b121c) around opaque silhouettes (outside maxY/excludeRects)
  if (outline) {
    const [or, og, ob] = outlineColor;
    const toOutline = [];
    for (let y = 0; y < Math.min(h, maxY); y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (origAlpha[p] >= alphaThresh) continue;
        // Do not paint solid ink over semi-transparent cast shadows or taillight glow
        if (origAlpha[p] > 18) continue;
        if (isExcluded(x, y)) continue;
        const nL = x > 0     && origAlpha[p - 1] >= alphaThresh;
        const nR = x < w - 1 && origAlpha[p + 1] >= alphaThresh;
        const nU = y > 0     && origAlpha[p - w] >= alphaThresh;
        const nD = y < h - 1 && origAlpha[p + w] >= alphaThresh && (y + 1) < maxY;
        if (nL || nR || nU || nD) {
          toOutline.push(p * 4);
        }
      }
    }
    for (let k = 0; k < toOutline.length; k++) {
      const i = toOutline[k];
      d[i] = or;
      d[i + 1] = og;
      d[i + 2] = ob;
      d[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
}

// Compact 3x5 pixel font for banners & license plates (Cyrillic И Р К У Т С А • + Latin + digits)
const FONT_3X5 = {
  'И': ['101','101','111','101','101'],
  'Р': ['110','101','110','100','100'],
  'К': ['101','110','100','110','101'],
  'У': ['101','101','011','001','110'],
  'Т': ['111','010','010','010','010'],
  'С': ['011','100','100','100','011'],
  'А': ['010','101','111','101','101'],
  'T': ['111','010','010','010','010'],
  'U': ['101','101','101','101','111'],
  'L': ['100','100','100','100','111'],
  'P': ['110','101','110','100','100'],
  'O': ['010','101','101','101','010'],
  'F': ['111','100','110','100','100'],
  '•': ['000','000','010','000','000'],
  ' ': ['000','000','000','000','000'],
  '3': ['110','001','010','001','110'],
  '8': ['111','101','111','101','111'],
};

function drawPixelText(ctx, text, x, y, color, scale = 1) {
  let cursor = x;
  for (const ch of text) {
    const glyph = FONT_3X5[ch];
    if (glyph) {
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < glyph[r].length; c++) {
          if (glyph[r][c] === '1') {
            rect(ctx, cursor + c * scale, y + r * scale, scale, scale, color);
          }
        }
      }
      cursor += (glyph[0].length + 1) * scale;
    } else {
      cursor += 3 * scale;
    }
  }
}

// Bold 5x7 Cyrillic bitmap font for crisp full-facade shop signage (СЛАТА, СИНЕЕ & ЗЕЛЁНОЕ)
const FONT_5X7 = {
  'С': ['01110','10001','10000','10000','10000','10001','01110'],
  'Л': ['00111','01001','01001','01001','01001','01001','10001'],
  'А': ['01110','10001','10001','11111','10001','10001','10001'],
  'Т': ['11111','00100','00100','00100','00100','00100','00100'],
  'И': ['10001','10001','10011','10101','11001','10001','10001'],
  'Н': ['10001','10001','10001','11111','10001','10001','10001'],
  'Е': ['11111','10000','10000','11110','10000','10000','11111'],
  'Ё': ['11111','10000','10000','11110','10000','10000','11111'],
  'З': ['01110','10001','00001','00110','00001','10001','01110'],
  'О': ['01110','10001','10001','10001','10001','10001','01110'],
  '&': ['01100','10010','01100','10101','10010','10010','01101'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
};

function drawPixelText5x7(ctx, text, x, y, color, scale = 2, gap = 2, shadow = null) {
  let cursor = Math.round(x);
  for (const ch of text) {
    const g = FONT_5X7[ch];
    if (g) {
      if (shadow) {
        if (ch === 'Ё') {
          rect(ctx, cursor + scale + 1, y - scale * 1.4 + 1, scale, scale, shadow);
          rect(ctx, cursor + scale * 3 + 1, y - scale * 1.4 + 1, scale, scale, shadow);
        }
        for (let r = 0; r < g.length; r++) {
          for (let c = 0; c < g[r].length; c++) {
            if (g[r][c] === '1') rect(ctx, cursor + c * scale + 1, y + r * scale + 1, scale, scale, shadow);
          }
        }
      }
      if (ch === 'Ё') {
        rect(ctx, cursor + scale, y - scale * 1.4, scale, scale, color);
        rect(ctx, cursor + scale * 3, y - scale * 1.4, scale, scale, color);
      }
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === '1') rect(ctx, cursor + c * scale, y + r * scale, scale, scale, color);
        }
      }
      cursor += 5 * scale + gap;
    } else {
      cursor += 3 * scale;
    }
  }
}

function drawShopWindowsAndDoor(ctx, w, h, topY, plinthColor, valanceColor) {
  // Lower illuminated ground-floor supermarket storefront
  rect(ctx, 0, topY, w, h - topY, plinthColor);
  // Subtle dark overhang shadow beneath sign fascia
  rect(ctx, 0, topY, w, 2, 'rgba(20,12,18,0.45)');
  // Stone base kickplate
  rect(ctx, 0, h - 4, w, 4, '#473e3c');

  // 4 wide illuminated display windows flanking central glass double doors
  const wins = [
    [8, 46],
    [60, 44],
    [152, 44],
    [202, 46],
  ];
  for (const [wx, ww] of wins) {
    rect(ctx, wx, topY + 4, ww, h - topY - 9, '#231920');
    rect(ctx, wx + 1, topY + 5, ww - 2, h - topY - 11, '#f2dfa8');
    // Interior shelf silhouettes
    rect(ctx, wx + 3, topY + 12, ww - 6, 2, '#b88d5c');
    rect(ctx, wx + 3, topY + 16, ww - 6, 2, '#997044');
    // Promo poster strips
    rect(ctx, wx + 4, topY + 7, 8, 5, valanceColor);
    rect(ctx, wx + ww - 11, topY + 8, 7, 6, '#ffe066');
    // Crisp diagonal glass sheen
    line(ctx, wx + 6, topY + 5, wx + 12, h - 6, 'rgba(255,255,255,0.45)', 2);
    line(ctx, wx + ww - 18, topY + 5, wx + ww - 12, h - 6, 'rgba(255,255,255,0.28)', 1);
  }
  // Central sliding double glass entrance doors
  rect(ctx, 112, topY + 3, 32, h - topY - 7, '#1b121c');
  rect(ctx, 114, topY + 5, 13, h - topY - 10, '#a8d5e5');
  rect(ctx, 129, topY + 5, 13, h - topY - 10, '#9ac9db');
  rect(ctx, 114, topY + 5, 13, 3, valanceColor);
  rect(ctx, 129, topY + 5, 13, 3, valanceColor);
  // Subtle Bayer grain on windows & plinth only (keeps fascia sign razor sharp!)
  applyIllustratedPixelStyle(ctx.canvas, { outline: false, grain: 3, maxY: h, excludeRects: [{ x: 0, y: 0, w, h: topY }], alphaThresh: 200 });
  // Crisp outer 1px warm-ink frame
  ctx.strokeStyle = '#1b121c';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}

function drawShopSlata() {
  const { canvas, ctx, w, h } = makeCanvas(256, 48);
  const fasciaH = 22;
  drawShopWindowsAndDoor(ctx, w, h, fasciaH, '#5c5a52', '#2ba84a');
  // Vibrant fresh green СЛАТА fascia banner
  rect(ctx, 0, 0, w, fasciaH, '#2ba84a');
  rect(ctx, 0, 0, w, 3, '#d9f24a');
  rect(ctx, 0, fasciaH - 4, w, 4, '#1d7d35');
  rect(ctx, 0, fasciaH - 1, w, 1, '#1b121c');
  // Fresh leaf/smile emblem on left & right flanks
  ellipse(ctx, 44, 12, 10, 6, '#e6ff4d');
  ellipse(ctx, 46, 12, 7, 4, '#2ba84a');
  poly(ctx, [[34, 9], [46, 5], [44, 13]], '#d9f24a');
  ellipse(ctx, 212, 12, 7, 4, '#1d7d35');
  ellipse(ctx, 212, 11, 5, 3, '#d9f24a');
  // Crisp centered bold white "СЛАТА" (scale 2 -> ~68px wide, crystal clear!)
  drawPixelText5x7(ctx, 'СЛАТА', 89, 5, '#ffffff', 2, 4, '#0f421d');
  // Outer warm-ink border
  ctx.strokeStyle = '#1b121c';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  return { canvas, w, h };
}

function drawShopBlueGreen() {
  const { canvas, ctx, w, h } = makeCanvas(256, 48);
  const fasciaH = 22;
  drawShopWindowsAndDoor(ctx, w, h, fasciaH, '#4f5561', '#1455b8');
  // High-contrast K&B-inspired rhythm reimagined in royal BLUE & emerald GREEN!
  rect(ctx, 0, 0, w, fasciaH, '#1b121c');
  // Top & bottom crisp white framing bars
  rect(ctx, 0, 0, w, 2, '#f5f8ff');
  rect(ctx, 0, fasciaH - 2, w, 2, '#f5f8ff');
  // Left royal blue block ("СИНЕЕ")
  rect(ctx, 0, 2, 112, fasciaH - 4, '#1455b8');
  rect(ctx, 0, fasciaH - 5, 112, 3, '#0d3c85');
  // Right emerald green block ("ЗЕЛЁНОЕ")
  rect(ctx, 132, 2, w - 132, fasciaH - 4, '#1ea658');
  rect(ctx, 132, fasciaH - 5, w - 132, 3, '#13753d');
  // Center white diamond/pill badge for "&"
  rect(ctx, 112, 2, 20, fasciaH - 4, '#f5f8ff');
  rect(ctx, 114, 3, 16, fasciaH - 6, '#e3ecfc');
  drawPixelText5x7(ctx, '&', 117, 5, '#1455b8', 2, 0, null);
  // Crisp white titles (fits with wide breathing room & Ё dots clearly visible!)
  drawPixelText5x7(ctx, 'СИНЕЕ', 20, 5, '#ffffff', 2, 3, '#092759');
  drawPixelText5x7(ctx, 'ЗЕЛЁНОЕ', 142, 6, '#ffffff', 2, 2, '#0b4724');
  // Outer warm-ink border
  ctx.strokeStyle = '#1b121c';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  return { canvas, w, h };
}

// ------------------------------------------------------------
// 16-bit Illustrated Facade Textures (Bayer-dithered + ink-outlined)
// Transparent sky above roofs/gables/turrets/pediments; ground edge flush at bottom.
// Automatically hot-swapped if external Nano Banana PNGs are placed in public/assets/.
// ------------------------------------------------------------
function drawDetailedWindow(ctx, x, y, w, h, frameCol, upperCol, lowerCol, seed, mullion = true) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, '#1b121c');
  rect(ctx, x, y, w, h, frameCol);
  const iw = Math.max(2, w - 2), ih = Math.max(2, h - 2);
  const mid = Math.floor(ih * 0.48);
  rect(ctx, x + 1, y + 1, iw, mid, upperCol);
  rect(ctx, x + 1, y + 1 + mid, iw, ih - mid, lowerCol);
  // Subtle sky streak reflection
  if (iw >= 4 && ih >= 6) {
    line(ctx, x + 2, y + 1, x + 1, y + Math.min(ih - 1, mid + 2), 'rgba(220,238,255,0.38)', 1);
  }
  if (mullion && iw >= 5) {
    rect(ctx, x + 1 + Math.floor(iw / 2), y + 1, 1, ih, frameCol);
    rect(ctx, x + 1, y + 1 + mid, iw, 1, frameCol);
  }
  // Tiny sill shadow
  rect(ctx, x - 1, y + h + 1, w + 2, 2, 'rgba(22,12,18,0.42)');
  if ((seed & 7) === 0 && ih >= 8) {
    // Subtle dark blind at top
    rect(ctx, x + 1, y + 1, iw, 2, 'rgba(24,20,30,0.45)');
  }
}

function drawFacadeIzba() {
  // Photo 1: Irkutsk carved brown-log house w/ mint-turquoise & white lace eaves, open shutters & mezzanine gable
  const { canvas, ctx, w, h } = makeCanvas(256, 152);
  const wallTop = 58;
  const plinthY = 136;

  // Standing-seam green roof + mint-turquoise mezzanine gable (transparent above!)
  poly(ctx, [[0, wallTop], [22, 30], [234, 30], [256, wallTop]], '#38614f');
  for (let x = 8; x < 252; x += 12) {
    line(ctx, x, 31, x + (x < 128 ? -6 : 6), wallTop, '#244235', 1);
    line(ctx, x + 1, 31, x + 1 + (x < 128 ? -6 : 6), wallTop, '#4e806a', 1);
  }
  // Brick chimney
  rect(ctx, 198, 12, 16, 22, '#91493a');
  rect(ctx, 196, 10, 20, 3, '#45251e');
  rect(ctx, 200, 14, 4, 16, '#b86350');
  // Central mint mezzanine gable (Photo 1!)
  poly(ctx, [[86, wallTop], [128, 14], [170, wallTop]], '#7ec9be');
  for (let gy = 20; gy < wallTop; gy += 4) {
    const sp = Math.round(((gy - 14) / (wallTop - 14)) * 41);
    rect(ctx, 128 - sp, gy, sp * 2, 1, '#5ca89d');
    rect(ctx, 128 - sp + 1, gy + 1, sp * 2 - 2, 1, '#a0e0d7');
  }
  line(ctx, 84, wallTop, 128, 12, '#f2efe6', 3);
  line(ctx, 172, wallTop, 128, 12, '#f2efe6', 3);
  // Semicircular attic window in gable
  ellipse(ctx, 128, 41, 14, 10, '#f2efe6');
  ellipse(ctx, 128, 42, 11, 8, '#364d63');
  rect(ctx, 114, 42, 28, 9, '#f2efe6');
  rect(ctx, 117, 42, 22, 6, '#506a82');
  rect(ctx, 127, 34, 2, 14, '#f2efe6');

  // Dark brown horizontal round log wall w/ highlights, chinking & corner венцы
  rect(ctx, 0, wallTop, w, plinthY - wallTop, '#6e4528');
  for (let y = wallTop; y < plinthY; y += 7) {
    rect(ctx, 0, y, w, 2, '#3d2210');
    rect(ctx, 0, y + 2, w, 2, '#9c6a42');
    rect(ctx, 0, y + 4, w, 2, '#754b2b');
    rect(ctx, 0, y + 6, w, 1, '#54331b');
    // Subtle wood grain speckle
    for (let x = ((y * 7) % 19); x < w; x += 27) {
      rect(ctx, x, y + 3, 5, 1, '#5c391e');
    }
    // Corner notched log ends (венцы)
    rect(ctx, 0, y + 1, 10, 5, '#4c2c16');
    rect(ctx, 1, y + 2, 8, 2, '#855734');
    rect(ctx, w - 10, y + 1, 10, 5, '#4c2c16');
    rect(ctx, w - 9, y + 2, 8, 2, '#855734');
  }

  // Carved mint-turquoise & white sawtooth lace eaves (подзоры) straight under roof!
  rect(ctx, 0, wallTop - 4, w, 6, '#7ec9be');
  rect(ctx, 0, wallTop - 5, w, 2, '#f4f2eb');
  for (let x = 2; x < w; x += 8) {
    poly(ctx, [[x, wallTop + 2], [x + 4, wallTop + 9], [x + 8, wallTop + 2]], '#f4f2eb');
    px(ctx, x + 4, wallTop + 4, '#5ca89d');
  }

  // Stone foundation plinth flush at bottom
  rect(ctx, 0, plinthY, w, h - plinthY, '#545052');
  rect(ctx, 0, plinthY, w, 3, '#3c6150'); // green sill flashing
  for (let x = 0; x < w; x += 24) {
    rect(ctx, x, plinthY + 3, 1, h - plinthY - 3, '#3b373a');
  }

  // 4 tall ornate Irkutsk windows w/ carved mint crowns, aprons & open white/mint paneled shutters!
  const wXs = [24, 82, 148, 206];
  for (let i = 0; i < wXs.length; i++) {
    const wx = wXs[i];
    const wy = 78;
    const ww = 24, wh = 42;
    // Open paneled shutters (ставни)
    for (const sx of [wx - 11, wx + ww + 2]) {
      rect(ctx, sx, wy - 1, 9, wh + 2, '#1b121c');
      rect(ctx, sx + 1, wy, 7, wh, '#f2f0e6');
      rect(ctx, sx + 2, wy + 4, 5, 13, '#88d1c6');
      rect(ctx, sx + 2, wy + 22, 5, 15, '#88d1c6');
      rect(ctx, sx + 3, wy + 8, 3, 5, '#f2f0e6');
      rect(ctx, sx + 3, wy + 27, 3, 5, '#f2f0e6');
    }
    // Carved mint crown (очелье) + apron
    rect(ctx, wx - 3, wy - 10, ww + 6, 10, '#7ec9be');
    rect(ctx, wx - 5, wy - 12, ww + 10, 3, '#f4f2eb');
    rect(ctx, wx + 4, wy - 7, ww - 8, 3, '#f4f2eb');
    rect(ctx, wx - 2, wy + wh + 2, ww + 4, 7, '#7ec9be');
    rect(ctx, wx + 3, wy + wh + 4, ww - 6, 3, '#f4f2eb');
    drawDetailedWindow(ctx, wx, wy, ww, wh, '#f4f2eb', '#3b5369', i % 2 === 0 ? '#e3c48a' : '#8fb0bf', i * 5);
  }
  // Green tin downspout
  rect(ctx, 133, wallTop, 5, plinthY - wallTop + 2, '#2a664f');
  rect(ctx, 134, wallTop, 1, plinthY - wallTop + 2, '#4e967a');

  applyIllustratedPixelStyle(canvas, { outline: true, outlineColor: [27, 18, 28], grain: 4, maxY: h, alphaThresh: 180 });
  return { canvas, w, h, loaded: true };
}

function drawFacadeTerem() {
  // Photo 2: 2-story weathered teal-slate Irkutsk wooden mansion w/ sky-blue shutters & roof turret spires
  const { canvas, ctx, w, h } = makeCanvas(256, 180);
  const wallTop = 58;
  const plinthY = 166;

  // Shingle pitched roof + 2 steep triangular gables + 2 baroque square turrets w/ spires!
  rect(ctx, 0, 42, w, wallTop - 42, '#4f372e');
  for (let ry = 44; ry < wallTop; ry += 4) {
    rect(ctx, 0, ry, w, 1, '#33221c');
    for (let rx = ((ry * 3) % 10); rx < w; rx += 10) px(ctx, rx, ry + 1, '#6e4f42');
  }
  for (const tx of [60, 196]) {
    // Baroque square turret cupola
    rect(ctx, tx - 18, 22, 36, 22, '#5d7675');
    rect(ctx, tx - 16, 24, 32, 18, '#495f60');
    rect(ctx, tx - 21, 40, 42, 3, '#ede9dd');
    poly(ctx, [[tx - 21, 23], [tx, 10], [tx + 21, 23]], '#634438');
    // Steep triangular front gable right below turret
    poly(ctx, [[tx - 28, wallTop], [tx, 29], [tx + 28, wallTop]], '#3e5252');
    line(ctx, tx - 28, wallTop, tx, 29, '#f0ece1', 2);
    line(ctx, tx + 28, wallTop, tx, 29, '#f0ece1', 2);
    // Tall thin spire w/ golden finial
    rect(ctx, tx - 1, 0, 2, 12, '#2a1f24');
    rect(ctx, tx - 3, 5, 6, 2, '#e3be6a');
  }

  // Weathered teal-slate clapboard siding
  rect(ctx, 0, wallTop, w, plinthY - wallTop, '#5d7675');
  for (let y = wallTop; y < plinthY; y += 5) {
    rect(ctx, 0, y, w, 1, '#415454');
    rect(ctx, 0, y + 1, w, 1, '#759190');
    for (let x = ((y * 11) % 29); x < w; x += 37) rect(ctx, x, y + 2, 9, 1, '#4f6666');
  }
  // Carved dark vertical corner pilasters
  for (const px0 of [0, 122, 244]) {
    rect(ctx, px0, wallTop, 12, plinthY - wallTop, '#384747');
    rect(ctx, px0 + 3, wallTop + 4, 6, plinthY - wallTop - 8, '#4f6666');
    rect(ctx, px0 + 5, wallTop + 8, 2, plinthY - wallTop - 16, '#ede9dd');
  }
  // White sawtooth lace frieze (подзоры) under roof
  rect(ctx, 0, wallTop - 2, w, 4, '#f0ece1');
  for (let x = 2; x < w; x += 7) {
    poly(ctx, [[x, wallTop + 2], [x + 3, wallTop + 7], [x + 6, wallTop + 2]], '#f0ece1');
  }
  // Inter-floor belt molding
  rect(ctx, 0, 110, w, 4, '#364545');
  rect(ctx, 0, 111, w, 1, '#ede9dd');

  // Stone foundation plinth
  rect(ctx, 0, plinthY, w, h - plinthY, '#525052');
  rect(ctx, 0, plinthY, w, 2, '#7d7a7d');

  // 2nd floor tall white multi-pane windows w/ dark carved crowns
  for (const wx of [22, 54, 86, 146, 178, 210]) {
    rect(ctx, wx - 2, 66, 22, 7, '#344242');
    rect(ctx, wx - 3, 65, 24, 2, '#ede9dd');
    rect(ctx, wx - 1, 102, 20, 5, '#344242');
    drawDetailedWindow(ctx, wx, 73, 18, 29, '#f2f0e8', '#3c4e63', '#c9b489', wx);
  }
  // 1st floor windows w/ sky-blue carved shutters (Photo 2!) + central wrought-iron porch door
  for (const wx of [24, 62, 172, 210]) {
    for (const sx of [wx - 9, wx + 21]) {
      rect(ctx, sx, 121, 8, 33, '#1b121c');
      rect(ctx, sx + 1, 122, 6, 31, '#6cb4db');
      rect(ctx, sx + 2, 126, 4, 10, '#a3d9f5');
      rect(ctx, sx + 2, 140, 4, 9, '#a3d9f5');
    }
    rect(ctx, wx - 2, 115, 24, 6, '#6cb4db');
    rect(ctx, wx - 3, 114, 26, 2, '#ede9dd');
    drawDetailedWindow(ctx, wx, 121, 20, 33, '#f2f0e8', '#36495c', '#e6c88a', wx + 3);
  }
  // Blue paneled double entrance door w/ wrought-iron arched canopy
  rect(ctx, 110, 122, 36, 44, '#1b121c');
  rect(ctx, 112, 124, 15, 42, '#5ba2c9');
  rect(ctx, 129, 124, 15, 42, '#5ba2c9');
  rect(ctx, 114, 130, 11, 16, '#8ac7e8');
  rect(ctx, 131, 130, 11, 16, '#8ac7e8');
  poly(ctx, [[104, 124], [128, 112], [152, 124]], '#262024');
  line(ctx, 106, 124, 128, 114, '#8f9aa3', 1);
  line(ctx, 150, 124, 128, 114, '#8f9aa3', 1);

  applyIllustratedPixelStyle(canvas, { outline: true, outlineColor: [27, 18, 28], grain: 4, maxY: h, alphaThresh: 180 });
  return { canvas, w, h, loaded: true };
}

function drawFacadeStalinka() {
  // 4-story Stalinist Empire: rusticated ground arches, golden ochre stucco, white pilasters, dentils, balustrade & pediment
  const { canvas, ctx, w, h } = makeCanvas(256, 200);
  const roofY = 30;
  const plinthSplit = 148;

  // Rooftop white stone balustrade + central classical pediment w/ medallion + corner urns (transparent sky above!)
  rect(ctx, 0, roofY - 12, w, 12, '#ede6d8');
  for (let x = 6; x < w - 6; x += 8) {
    if (x > 92 && x < 164) continue;
    rect(ctx, x, roofY - 9, 4, 7, '#6c6866'); // balustrade cutouts
  }
  rect(ctx, 0, roofY - 14, w, 3, '#f7f3eb');
  // Central classical pediment
  poly(ctx, [[84, roofY - 2], [128, 4], [172, roofY - 2]], '#f2ece0');
  poly(ctx, [[94, roofY - 4], [128, 11], [162, roofY - 4]], '#d8b679');
  ellipse(ctx, 128, 20, 6, 6, '#f7f3eb');
  ellipse(ctx, 128, 20, 3, 3, '#b89458');
  // Corner stone urns / pedestals
  for (const ux of [4, 240]) {
    rect(ctx, ux, roofY - 24, 12, 12, '#f2ece0');
    ellipse(ctx, ux + 6, roofY - 25, 5, 4, '#ded5c5');
  }

  // Upper 3 floors: warm golden-ochre stucco w/ subtle weathered variation
  rect(ctx, 0, roofY, w, plinthSplit - roofY, '#d8b679');
  for (let y = roofY + 6; y < plinthSplit; y += 8) {
    rect(ctx, 0, y, w, 1, 'rgba(130,96,52,0.18)');
  }
  // Monumental white fluted pilasters dividing 4 bays
  for (const px0 of [0, 60, 122, 184, 244]) {
    rect(ctx, px0, roofY + 6, 12, plinthSplit - roofY - 6, '#f2ece0');
    rect(ctx, px0 + 3, roofY + 10, 2, plinthSplit - roofY - 14, '#cfc5b2');
    rect(ctx, px0 + 7, roofY + 10, 2, plinthSplit - roofY - 14, '#cfc5b2');
    rect(ctx, px0 - 2, roofY + 6, 16, 4, '#f7f3eb'); // capital
  }
  // Heavy dentil cornices under roof & between 1st/2nd floor
  rect(ctx, 0, roofY, w, 6, '#f7f3eb');
  rect(ctx, 0, roofY + 6, w, 3, '#7a6342');
  for (let x = 2; x < w; x += 6) rect(ctx, x, roofY + 7, 3, 3, '#f2ece0');
  rect(ctx, 0, plinthSplit - 5, w, 6, '#f5efe4');
  rect(ctx, 0, plinthSplit + 1, w, 3, '#4f4c49');

  // Ground floor: heavy rusticated dark warm-grey stone (рустовка) + tall arched windows w/ keystones
  rect(ctx, 0, plinthSplit + 3, w, h - plinthSplit - 3, '#75706a');
  for (let y = plinthSplit + 3; y < h; y += 7) {
    rect(ctx, 0, y, w, 1, '#4a4642');
    for (let x = ((y % 14 === 0) ? 0 : 12); x < w; x += 24) rect(ctx, x, y, 1, 7, '#4a4642');
  }
  const archXs = [20, 82, 144, 206];
  for (let i = 0; i < archXs.length; i++) {
    const ax = archXs[i];
    // Arched stone frame + keystone
    ellipse(ctx, ax + 14, plinthSplit + 21, 16, 13, '#d9d1c3');
    rect(ctx, ax + 12, plinthSplit + 6, 4, 5, '#f7f3eb'); // keystone
    ellipse(ctx, ax + 14, plinthSplit + 22, 13, 10, '#2a3747');
    drawDetailedWindow(ctx, ax + 1, plinthSplit + 21, 26, 25, '#e8e0d2', '#2c3d4f', '#e0be7b', i * 9);
  }

  // Floors 2–4 ornate windows w/ pediments & white balustrade balconies
  for (let fl = 0; fl < 3; fl++) {
    const wy = 46 + fl * 33;
    for (let i = 0; i < archXs.length; i++) {
      const wx = archXs[i] + 3;
      // Molded pediment bar (сандрик)
      rect(ctx, wx - 4, wy - 6, 30, 3, '#f7f3eb');
      rect(ctx, wx - 2, wy - 3, 26, 2, '#997a49');
      drawDetailedWindow(ctx, wx, wy, 22, 23, '#f5f0e6', '#384c63', (fl + i) % 2 === 0 ? '#e6c585' : '#637587', fl * 13 + i * 7);
      // Stone balustrade balconies on floors 2 & 3 middle bays
      if (fl >= 1 && (i === 1 || i === 2)) {
        rect(ctx, wx - 6, wy + 18, 34, 11, '#f2ece0');
        for (let bx = wx - 3; bx < wx + 26; bx += 5) rect(ctx, bx, wy + 20, 2, 7, '#6b6359');
        rect(ctx, wx - 7, wy + 29, 36, 3, '#63533d'); // underside shadow
      }
    }
  }

  applyIllustratedPixelStyle(canvas, { outline: true, outlineColor: [27, 18, 28], grain: 4, maxY: h, alphaThresh: 180 });
  return { canvas, w, h, loaded: true };
}

function drawFacadeKhrush(isBrick = false) {
  // 5-story Irkutsk Soviet khrushchevka (weathered panel OR terracotta brick) w/ vents, antennas & mixed balconies
  const { canvas, ctx, w, h } = makeCanvas(256, 192);
  const roofY = 20;
  const baseCol = isBrick ? '#b87a54' : '#b2aa9a';
  const altCol  = isBrick ? '#a36846' : '#9ca396';
  const seamCol = isBrick ? '#7d4d32' : '#787164';
  const trimCol = isBrick ? '#e6cbb2' : '#e6decb';

  // Transparent sky above roof parapet! Add elevator/vent boxes + TV antennas
  rect(ctx, 28, 7, 36, 13, isBrick ? '#9e6746' : '#948f85');
  rect(ctx, 26, 6, 40, 2, '#5e5852');
  rect(ctx, 186, 9, 28, 11, isBrick ? '#9e6746' : '#948f85');
  rect(ctx, 184, 8, 32, 2, '#5e5852');
  // Classic Soviet TV antennas on roof
  for (const ax of [104, 152, 228]) {
    line(ctx, ax, roofY, ax, 2, '#2a2229', 1);
    line(ctx, ax - 7, 5, ax + 7, 5, '#2a2229', 1);
    line(ctx, ax - 5, 9, ax + 5, 9, '#2a2229', 1);
  }
  // Roof overhang cornice
  rect(ctx, 0, roofY, w, 5, '#4c4648');
  rect(ctx, 0, roofY + 5, w, 3, 'rgba(30,18,22,0.45)');

  // Main 5-story facade wall
  rect(ctx, 0, roofY + 5, w, h - roofY - 5, baseCol);
  if (isBrick) {
    // Rich brick masonry texture + mortar joints
    for (let y = roofY + 6; y < h - 10; y += 4) {
      rect(ctx, 0, y, w, 1, 'rgba(92,50,30,0.28)');
      for (let x = ((y % 8 === 0) ? 0 : 6); x < w; x += 12) {
        if (((x + y) % 24) === 0) rect(ctx, x, y + 1, 10, 3, altCol);
      }
    }
  } else {
    // Per-panel weathered concrete blocks & sealant joints
    for (let fl = 0; fl < 5; fl++) {
      const py = roofY + 6 + fl * 32;
      for (let c = 0; c < 6; c++) {
        const px0 = c * 42 + 2;
        if (((fl + c) % 3) === 0) rect(ctx, px0, py, 40, 30, altCol);
        rect(ctx, px0, py, 1, 32, seamCol);
      }
      rect(ctx, 0, py + 31, w, 1, seamCol);
      rect(ctx, 0, py + 30, w, 1, trimCol);
    }
  }
  // Dark stone foundation plinth
  rect(ctx, 0, h - 10, w, 10, '#635d58');
  rect(ctx, 0, h - 10, w, 2, '#47423e');

  // 6 columns × 5 floors of multi-pane windows + mixed balconies (glazed PVC vs open iron railing) + AC boxes
  for (let fl = 0; fl < 5; fl++) {
    const wy = roofY + 12 + fl * 32;
    for (let c = 0; c < 6; c++) {
      const wx = 10 + c * 42;
      const lit = ((fl * 7 + c * 13 + (isBrick ? 3 : 1)) % 5) < 2;
      if (isBrick) rect(ctx, wx - 2, wy - 3, 28, 3, trimCol); // concrete lintel above brick window
      drawDetailedWindow(ctx, wx, wy, 24, 19, '#f0e8da', '#35485e', lit ? '#e0bc7a' : '#586778', fl * 11 + c * 5);

      // Balconies on floors 2..5 (fl <= 3) in alternating columns
      if (fl <= 3 && (c === 1 || c === 4)) {
        const glazed = ((fl + c + (isBrick ? 1 : 0)) % 2) === 0;
        const bx = wx - 5, by = wy + 10, bw = 34, bh = 16;
        // Underside concrete slab shadow
        rect(ctx, bx, by + bh, bw, 3, '#3b3336');
        if (glazed) {
          rect(ctx, bx, by - 9, bw, bh + 9, '#1b121c');
          rect(ctx, bx + 1, by - 8, bw - 2, 11, '#b8d0db'); // PVC glass
          rect(ctx, bx + 1, by + 3, bw - 2, bh - 4, '#dfe3de'); // white cladding
          rect(ctx, bx + 11, by - 8, 2, 11, '#f5f7f8');
          rect(ctx, bx + 22, by - 8, 2, 11, '#f5f7f8');
        } else {
          rect(ctx, bx, by + 2, bw, bh - 2, '#1b121c');
          rect(ctx, bx + 1, by + 3, bw - 2, bh - 4, '#a69e91');
          for (let rx = bx + 4; rx < bx + bw - 3; rx += 5) rect(ctx, rx, by - 4, 1, 7, '#383034');
          rect(ctx, bx, by - 5, bw, 2, '#383034');
        }
      } else if (fl <= 3 && c === 2 && ((fl + (isBrick ? 2 : 0)) % 2 === 1)) {
        // Tiny split-system AC unit box
        rect(ctx, wx + 24, wy + 13, 8, 6, '#e3e5e0');
        rect(ctx, wx + 25, wy + 14, 4, 4, '#6e757a');
      }
    }
  }

  applyIllustratedPixelStyle(canvas, { outline: true, outlineColor: [27, 18, 28], grain: 4, maxY: h, alphaThresh: 180 });
  return { canvas, w, h, loaded: true };
}

/**
 * Scans down from y=0 to find the first row where >= 85% of pixels across width
 * are opaque (alpha >= 200). Lets _drawBuilding3D align solid walls flush to nTopY/fTopY
 * while transparent roofs, spires, gables, pediments & vents extend naturally upward.
 */
function computeOpaqueWallTopFrac(canvas) {
  if (!canvas || !canvas.width || !canvas.height) return 0.14;
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, w, h).data;
  const threshold = Math.floor(w * 0.85);
  for (let y = 0; y < Math.floor(h * 0.65); y++) {
    let opaque = 0;
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] >= 200) opaque++;
    }
    if (opaque >= threshold) return y / h;
  }
  return 0.14;
}

/**
 * Measures the median opaque horizontal bounds of the rectangular wall body (rows 50%..88%)
 * so overhanging roof eaves extend naturally past building corners with zero daylight gaps.
 */
function computeOpaqueWallBounds(canvas) {
  if (!canvas || !canvas.width || !canvas.height) return { leftFrac: 0, rightFrac: 1 };
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, w, h).data;
  const yStart = Math.floor(h * 0.50);
  const yEnd = Math.max(yStart + 1, Math.floor(h * 0.88));
  const lefts = [];
  const rights = [];
  for (let y = yStart; y < yEnd; y++) {
    const rowOff = y * w * 4;
    let lx = -1;
    let rx = -1;
    for (let x = 0; x < w; x++) {
      if (data[rowOff + x * 4 + 3] >= 200) { lx = x; break; }
    }
    for (let x = w - 1; x >= 0; x--) {
      if (data[rowOff + x * 4 + 3] >= 200) { rx = x; break; }
    }
    if (lx >= 0 && rx >= lx) {
      lefts.push(lx);
      rights.push(rx);
    }
  }
  if (lefts.length === 0) return { leftFrac: 0, rightFrac: 1 };
  lefts.sort((a, b) => a - b);
  rights.sort((a, b) => a - b);
  const mid = Math.floor(lefts.length / 2);
  return {
    leftFrac: lefts[mid] / w,
    rightFrac: (rights[mid] + 1) / w,
  };
}

/**
 * Generates cohesive Stalinist Empire color variants (terracotta-rose & cream-sage)
 * directly from the high-detail ochre Nano Banana Stalinka PNG so carving, rustication,
 * pilasters, balconies & dithering stay razor-sharp across all 3 variants.
 */
function buildStalinkaColorVariant(srcCanvas, mode) {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = false;
  octx.drawImage(srcCanvas, 0, 0);
  const img = octx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 40) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    const lum = 0.30 * r + 0.59 * g + 0.11 * b;

    if (mode === 'grey_gov') {
      // Monumental Soviet neoclassical cool granite-limestone grey (Victory Memorial building!)
      if (sat >= 0.18 && r > b + 12) {
        d[i]     = Math.min(242, Math.round(lum * 0.93 + 8));
        d[i + 1] = Math.min(244, Math.round(lum * 0.95 + 9));
        d[i + 2] = Math.min(248, Math.round(lum * 0.98 + 11));
      } else if (maxC < 120) {
        d[i]     = Math.min(220, Math.round(lum * 0.90 + 6));
        d[i + 1] = Math.min(224, Math.round(lum * 0.93 + 8));
        d[i + 2] = Math.min(230, Math.round(lum * 0.97 + 10));
      }
      continue;
    }

    // Recolor warm yellow-ochre plaster pixels cleanly while leaving cream pilasters & dark stone intact
    if (sat >= 0.24 && lum >= 42 && lum <= 208 && r > g && g >= b - 10) {
      if (mode === 'terracotta') {
        // True warm brick-terracotta with R > G > B (guarantee g >= b + 12 so ZERO pink/magenta pixels ever occur!)
        const nr = Math.min(242, Math.round(r * 0.93 + 12));
        const ng = Math.max(28, Math.round(g * 0.68 + 4));
        const nb = Math.max(20, Math.min(ng - 14, Math.round(b * 0.52)));
        d[i]     = nr;
        d[i + 1] = ng;
        d[i + 2] = Math.max(16, Math.min(ng - 12, nb));
      } else if (mode === 'cream') {
        const l = Math.round(r * 0.45 + g * 0.40 + b * 0.15);
        d[i]     = Math.min(255, Math.round(l * 0.97 + 12));
        d[i + 1] = Math.min(255, Math.round(l * 1.00 + 10));
        d[i + 2] = Math.min(255, Math.round(l * 0.89 + 6));
      }
    } else if (mode === 'terracotta' && maxC < 120 && r - b > 4) {
      // Slightly deeper warm slate-granite ground rustication
      d[i]     = Math.max(0, Math.round(r * 0.94));
      d[i + 1] = Math.max(0, Math.round(g * 0.88));
      d[i + 2] = Math.max(0, Math.round(b * 0.82));
    } else if (mode === 'cream' && maxC < 120) {
      // Cool pale-slate granite ground rustication
      d[i]     = Math.max(0, Math.round(r * 0.92));
      d[i + 1] = Math.max(0, Math.round(g * 0.98));
      d[i + 2] = Math.min(255, Math.round(b * 1.06));
    }
  }
  octx.putImageData(img, 0, 0);

  // Add subtle monumental frieze inscription band on the grey Victory Memorial government building
  if (mode === 'grey_gov' && w >= 180) {
    const bandY = Math.round(h * 0.23);
    const bandH = Math.max(10, Math.round(h * 0.068));
    octx.fillStyle = '#9aa1ac';
    octx.fillRect(Math.round(w * 0.04), bandY, Math.round(w * 0.92), bandH);
    octx.fillStyle = '#68707b';
    octx.fillRect(Math.round(w * 0.04), bandY, Math.round(w * 0.92), 1);
    octx.fillRect(Math.round(w * 0.04), bandY + bandH - 1, Math.round(w * 0.92), 1);
    octx.fillStyle = '#1e2228';
    octx.font = `bold ${Math.max(6, Math.round(bandH * 0.62))}px monospace`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText('ВЕЛИКОЙ ПОБЕДЕ ПОСВЯЩАЕТСЯ', Math.round(w * 0.5), Math.round(bandY + bandH * 0.53));
  }

  return out;
}

function buildGovMemorial6F(srcGreyCanvas, isEndwall = false) {
  // Synthesizes a tall 6-story monumental grey Soviet neoclassical government building ("Grey House")
  // by seamlessly stacking 2 extra classical middle window tiers into the grey Stalinka canvas.
  const sw = srcGreyCanvas.width;
  const sh = srcGreyCanvas.height;
  const bandY0 = Math.round(sh * 0.30);
  const bandH = Math.max(20, Math.round(sh * 0.24));
  const outH = sh + bandH * 2;
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = outH;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = false;
  // Roof + top floors
  octx.drawImage(srcGreyCanvas, 0, 0, sw, bandY0 + bandH, 0, 0, sw, bandY0 + bandH);
  // Repeat middle classical window tier twice to reach true 6-story height!
  octx.drawImage(srcGreyCanvas, 0, bandY0, sw, bandH, 0, bandY0 + bandH, sw, bandH);
  octx.drawImage(srcGreyCanvas, 0, bandY0, sw, bandH, 0, bandY0 + bandH * 2, sw, bandH);
  // Lower floors + rusticated granite base plinth
  octx.drawImage(srcGreyCanvas, 0, bandY0 + bandH, sw, sh - (bandY0 + bandH), 0, bandY0 + bandH * 3, sw, sh - (bandY0 + bandH));

  if (!isEndwall && sw >= 180) {
    // Crisp monumental Victory Memorial entablature frieze band across the whole upper cornice
    const fy = Math.round(outH * 0.16);
    const fh = Math.max(11, Math.round(outH * 0.046));
    octx.fillStyle = '#9aa2ad';
    octx.fillRect(Math.round(sw * 0.03), fy, Math.round(sw * 0.94), fh);
    octx.fillStyle = '#5e6570';
    octx.fillRect(Math.round(sw * 0.03), fy, Math.round(sw * 0.94), 1);
    octx.fillRect(Math.round(sw * 0.03), fy + fh - 1, Math.round(sw * 0.94), 1);
    octx.fillStyle = '#1d2127';
    octx.font = `bold ${Math.max(7, Math.round(fh * 0.62))}px monospace`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText('ВЕЛИКОЙ ПОБЕДЕ ПОСВЯЩАЕТСЯ', Math.round(sw * 0.5), Math.round(fy + fh * 0.54));
  }
  return out;
}

function buildForestWallVariants(atlas, mainCanvas, greenCanvas = null) {
  // Slices halo-free forest_wall_taiga_pixel.png into overlapping sub-panels and recombines
  // into 8 organic non-repeating forest clusters (0..3 deep pine-green dominant, 4..5 mixed, 6..7 sunlit birch/autumn!)
  const mw = mainCanvas.width;
  const mh = mainCanvas.height;
  const fw = 384, fh = 136;

  // Color-shift helper to produce lush deep-green coniferous variants alongside warm autumn ones
  const tintPanel = (srcC, mode, brightness = 1.0) => {
    const c = document.createElement('canvas');
    c.width = srcC.width;
    c.height = srcC.height;
    const cx = c.getContext('2d');
    cx.imageSmoothingEnabled = false;
    cx.drawImage(srcC, 0, 0);
    if (mode === 'raw' && Math.abs(brightness - 1.0) < 0.01) return c;
    const img = cx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 40) continue;
      let r = d[i], g = d[i + 1], b = d[i + 2];
      // Shift bright golden-amber larch/birch pixels naturally toward deep pine/olive on green-dominant variants!
      if (mode === 'green' && r > g + 12 && r > b + 28 && r > 110) {
        const lum = 0.30 * r + 0.59 * g + 0.11 * b;
        r = lum * 0.52;
        g = lum * 0.88;
        b = lum * 0.54;
      } else if (mode === 'olive' && r > g + 10 && r > b + 22 && r > 110) {
        const lum = 0.30 * r + 0.59 * g + 0.11 * b;
        r = lum * 0.78;
        g = lum * 0.90;
        b = lum * 0.50;
      } else if (mode === 'deep' && g > r) {
        r *= 0.82;
        g *= 0.90;
        b *= 0.90;
      }
      d[i] = Math.max(0, Math.min(255, Math.round(r * brightness)));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(g * brightness)));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(b * brightness)));
    }
    cx.putImageData(img, 0, 0);
    return c;
  };

  // Pre-build 4 color-graded master strips so every shuffled cluster blends organically
  const masters = {
    green: greenCanvas ? tintPanel(greenCanvas, 'raw', 0.98) : tintPanel(mainCanvas, 'green', 0.94),
    deep: greenCanvas ? tintPanel(greenCanvas, 'deep', 0.90) : tintPanel(mainCanvas, 'deep', 0.88),
    olive: tintPanel(mainCanvas, 'olive', 0.96),
    raw: tintPanel(mainCanvas, 'raw', 1.0),
    warm: tintPanel(mainCanvas, 'raw', 1.06),
  };

  const recipes = [
    { src: masters.green, slices: [0, 3, 2, 5, 1, 4], flips: [0, 1, 0, 0, 1, 0] },
    { src: masters.deep,  slices: [2, 0, 4, 1, 5, 3], flips: [1, 0, 0, 1, 0, 1] },
    { src: masters.green, slices: [4, 2, 0, 3, 5, 1], flips: [0, 0, 1, 0, 1, 0] },
    { src: masters.olive, slices: [1, 5, 3, 0, 4, 2], flips: [1, 0, 1, 0, 0, 1] },
    { src: masters.olive, slices: [3, 1, 4, 2, 0, 5], flips: [0, 1, 0, 1, 0, 0] },
    { src: masters.raw,   slices: [5, 2, 1, 4, 3, 0], flips: [0, 0, 1, 1, 0, 1] },
    { src: masters.raw,   slices: [1, 3, 5, 2, 0, 4], flips: [1, 0, 0, 1, 0, 0] },
    { src: masters.warm,  slices: [4, 0, 3, 5, 1, 2], flips: [0, 1, 1, 0, 1, 0] },
  ];

  const srcSliceW = Math.floor(mw / 6);
  const dstSliceW = Math.ceil(fw / 6) + 10; // slight overlap avoids vertical seams!
  for (let v = 0; v < 8; v++) {
    const rec = recipes[v];
    const { canvas, ctx } = makeCanvas(fw, fh);
    for (let s = 0; s < 6; s++) {
      const si = rec.slices[s];
      const sx = Math.max(0, Math.min(mw - srcSliceW, si * srcSliceW));
      const dx = Math.round(s * (fw / 6)) - 5;
      const yShift = ((v * 5 + s * 7) % 9) - 2; // subtle organic height variation
      const dh = fh - yShift;
      ctx.save();
      if (rec.flips[s]) {
        ctx.translate(dx + dstSliceW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(rec.src, sx, 0, srcSliceW, mh, 0, yShift, dstSliceW, dh);
      } else {
        ctx.drawImage(rec.src, sx, 0, srcSliceW, mh, dx, yShift, dstSliceW, dh);
      }
      ctx.restore();
    }
    // Soft horizontal alpha taper on outer 14px edges above undergrowth so close clusters never show rectangular slice cliffs!
    const img = ctx.getImageData(0, 0, fw, fh);
    const id = img.data;
    const edgeW = 14;
    for (let y = 0; y < fh - 26; y++) {
      for (let x = 0; x < edgeW; x++) {
        const aFactor = x / edgeW;
        const li = (y * fw + x) * 4 + 3;
        id[li] = Math.round(id[li] * aFactor);
        const ri = (y * fw + (fw - 1 - x)) * 4 + 3;
        id[ri] = Math.round(id[ri] * aFactor);
      }
    }
    ctx.putImageData(img, 0, 0);
    atlas[`forest_wall_${v}`] = { canvas, w: fw, h: fh, loaded: true };
  }
  atlas.forest_wall_1_ref = atlas.forest_wall_1;
}

function drawFacadeStalinkaVariant(mode = 'terracotta') {
  const base = drawFacadeStalinka();
  const c = buildStalinkaColorVariant(base.canvas, mode);
  return { canvas: c, w: base.w, h: base.h, wallStartFrac: computeOpaqueWallTopFrac(c), loaded: true };
}

// ------------------------------------------------------------
// Dedicated Non-Stretched 16-bit Architectural End-Walls (endwall_*)
// Eliminates smearing a cropped street facade across narrow building ends.
// ------------------------------------------------------------
function drawEndwallIzba() {
  const { canvas, ctx, w, h } = makeCanvas(112, 136);
  const plinthY = h - 12;
  // Horizontal dark brown round log courses with notched corner венцы
  rect(ctx, 0, 0, w, plinthY, '#6e4528');
  for (let y = 0; y < plinthY; y += 7) {
    rect(ctx, 0, y, w, 1, '#3b210f');
    rect(ctx, 0, y + 1, w, 2, '#8f5f38');
    rect(ctx, 0, y + 3, w, 3, '#6e4528');
    rect(ctx, 0, y + 6, w, 1, '#4f2e16');
    for (let x = ((y * 11) % 23); x < w; x += 29) {
      rect(ctx, x, y + 2, 6, 1, '#58361c');
    }
    // Corner notched log ends (перерубы)
    rect(ctx, 0, y + 1, 9, 5, '#472814');
    rect(ctx, 1, y + 2, 7, 2, '#80522e');
    rect(ctx, w - 9, y + 1, 9, 5, '#472814');
    rect(ctx, w - 8, y + 2, 7, 2, '#80522e');
  }
  // Carved white/mint lace eaves strip at top
  rect(ctx, 0, 0, w, 5, '#68b0a3');
  rect(ctx, 0, 0, w, 2, '#f0ede4');
  for (let x = 2; x < w; x += 8) {
    poly(ctx, [[x, 5], [x + 4, 11], [x + 8, 5]], '#ede9de');
  }
  // Stone plinth + green flashing at bottom
  rect(ctx, 0, plinthY, w, h - plinthY, '#59524c');
  rect(ctx, 0, plinthY, w, 3, '#2e5c42');
  for (let x = 0; x < w; x += 20) rect(ctx, x, plinthY + 3, 1, h - plinthY - 3, '#3b3634');
  // 2 neatly proportioned stacked windows (2-story izba matching facade_izba_pixel.png!)
  for (let fl = 0; fl < 2; fl++) {
    const wy = 24 + fl * 52;
    const wx = 44;
    const ww = 24, wh = 34;
    for (const sx of [wx - 9, wx + ww + 2]) {
      rect(ctx, sx, wy, 7, wh, '#1b121c');
      rect(ctx, sx + 1, wy + 1, 5, wh - 2, '#ebe7dc');
      rect(ctx, sx + 2, wy + 4, 3, 10, '#7cc2b6');
      rect(ctx, sx + 2, wy + 19, 3, 10, '#7cc2b6');
    }
    rect(ctx, wx - 3, wy - 7, ww + 6, 7, '#7cc2b6');
    rect(ctx, wx - 4, wy - 8, ww + 8, 2, '#f0ede4');
    rect(ctx, wx - 2, wy + wh + 1, ww + 4, 5, '#7cc2b6');
    drawDetailedWindow(ctx, wx, wy, ww, wh, '#f0ede4', '#314457', fl === 0 ? '#9eb8c4' : '#d6b47a', fl * 7 + 3);
  }
  applyIllustratedPixelStyle(canvas, { outline: false, grain: 4, maxY: h, alphaThresh: 200 });
  return { canvas, w, h };
}

function drawEndwallTerem() {
  const { canvas, ctx, w, h } = makeCanvas(112, 152);
  const plinthY = h - 14;
  // Weathered teal-slate clapboard siding matching facade_terem_pixel.png
  rect(ctx, 0, 0, w, plinthY, '#546b6c');
  for (let y = 0; y < plinthY; y += 5) {
    rect(ctx, 0, y, w, 1, '#3b4d4e');
    rect(ctx, 0, y + 1, w, 1, '#688283');
    for (let x = ((y * 7) % 21); x < w; x += 31) rect(ctx, x, y + 2, 7, 1, '#485d5e');
  }
  // Carved dark vertical corner pilasters
  for (const px0 of [0, w - 10]) {
    rect(ctx, px0, 0, 10, plinthY, '#344242');
    rect(ctx, px0 + 3, 4, 4, plinthY - 8, '#4a5c5c');
    rect(ctx, px0 + 4, 8, 2, plinthY - 16, '#c9c4b8');
  }
  // White carved cornice band under roof
  rect(ctx, 0, 0, w, 4, '#e6e1d5');
  for (let x = 2; x < w; x += 7) {
    poly(ctx, [[x, 4], [x + 3, 9], [x + 6, 4]], '#ded9cd');
  }
  // Inter-floor belt molding
  rect(ctx, 0, 74, w, 4, '#324040');
  rect(ctx, 0, 75, w, 1, '#dbd6ca');
  // Stone plinth
  rect(ctx, 0, plinthY, w, h - plinthY, '#4f4c4e');
  rect(ctx, 0, plinthY, w, 2, '#737072');
  // 2 neatly centered windows (floor 2 dark crown, floor 1 sky-blue shutters)
  const wx = 45, ww = 22;
  rect(ctx, wx - 3, 22, ww + 6, 6, '#324040');
  rect(ctx, wx - 4, 21, ww + 8, 2, '#e6e1d5');
  drawDetailedWindow(ctx, wx, 28, ww, 36, '#ede9df', '#324457', '#a89c80', 11);
  // Floor 1 with sky-blue carved shutters
  for (const sx of [wx - 9, wx + ww + 2]) {
    rect(ctx, sx, 92, 7, 36, '#1b121c');
    rect(ctx, sx + 1, 93, 5, 34, '#5ba0cc');
    rect(ctx, sx + 2, 97, 3, 10, '#8ec6e8');
    rect(ctx, sx + 2, 112, 3, 10, '#8ec6e8');
  }
  rect(ctx, wx - 2, 86, ww + 4, 6, '#5ba0cc');
  rect(ctx, wx - 3, 85, ww + 6, 2, '#ede9df');
  drawDetailedWindow(ctx, wx, 92, ww, 36, '#ede9df', '#2f4052', '#d4b880', 17);
  applyIllustratedPixelStyle(canvas, { outline: false, grain: 4, maxY: h, alphaThresh: 200 });
  return { canvas, w, h };
}

function drawEndwallStalinka(mode = 'ochre') {
  const { canvas, ctx, w, h } = makeCanvas(112, 168);
  const palettes = {
    ochre:      { wall: '#d6b478', wallD: '#be9a5e', pil: '#ede6d8', pilS: '#c4b9a6', stone: '#706b65', stoneD: '#4c4843', trim: '#f2ece0' },
    terracotta: { wall: '#c77c58', wallD: '#a86040', pil: '#ede5dc', pilS: '#c2b4a8', stone: '#685e58', stoneD: '#463e3a', trim: '#f2eae2' },
    cream:      { wall: '#d9cfb8', wallD: '#bfb49c', pil: '#f2eee4', pilS: '#c9c2b2', stone: '#696e72', stoneD: '#474c50', trim: '#f5f2e9' },
    grey_gov:   { wall: '#9ea5b0', wallD: '#838a95', pil: '#cfd5de', pilS: '#9ba2ad', stone: '#656c75', stoneD: '#464c54', trim: '#e2e6ec' },
  };
  const pal = palettes[mode] || palettes.ochre;
  const plinthSplit = Math.round(h * 0.72);

  // Upper stucco wall
  rect(ctx, 0, 0, w, plinthSplit, pal.wall);
  for (let y = 10; y < plinthSplit; y += 7) rect(ctx, 0, y, w, 1, pal.wallD);
  // Subtle classical corner pilasters (narrow & crisp — NO giant stretched column!)
  for (const px0 of [0, w - 12]) {
    rect(ctx, px0, 8, 12, plinthSplit - 8, pal.pil);
    rect(ctx, px0 + 3, 12, 2, plinthSplit - 16, pal.pilS);
    rect(ctx, px0 + 7, 12, 2, plinthSplit - 16, pal.pilS);
    rect(ctx, px0, 8, 12, 4, pal.trim);
  }
  // Top dentil cornice + molding between 1st & 2nd floor
  rect(ctx, 0, 0, w, 6, pal.trim);
  rect(ctx, 0, 6, w, 3, pal.wallD);
  for (let x = 2; x < w; x += 7) rect(ctx, x, 7, 3, 3, pal.pil);
  rect(ctx, 0, plinthSplit - 5, w, 5, pal.trim);
  rect(ctx, 0, plinthSplit, w, 3, pal.stoneD);

  // Heavy rusticated stone ground base (matches facade_stalinka_pixel.png!)
  rect(ctx, 0, plinthSplit + 3, w, h - plinthSplit - 3, pal.stone);
  for (let y = plinthSplit + 3; y < h; y += 7) {
    rect(ctx, 0, y, w, 1, pal.stoneD);
    for (let x = ((y % 14 === 0) ? 0 : 12); x < w; x += 24) rect(ctx, x, y, 1, 7, pal.stoneD);
  }
  // Two balanced blind arches in rusticated stone base
  for (const ax of [32, 80]) {
    ellipse(ctx, ax, plinthSplit + 24, 14, 10, pal.stoneD);
    rect(ctx, ax - 14, plinthSplit + 24, 28, 18, pal.stoneD);
    ellipse(ctx, ax, plinthSplit + 24, 11, 8, pal.stone);
    rect(ctx, ax - 11, plinthSplit + 24, 22, 16, pal.stone);
    rect(ctx, ax - 2, plinthSplit + 10, 4, 5, pal.pil);
  }

  // Two balanced vertical columns of classic upper windows (always crisp even when partially occluded)
  for (let fl = 0; fl < 3; fl++) {
    const wy = 22 + fl * 32;
    for (let c = 0; c < 2; c++) {
      const wx = c === 0 ? 22 : 68;
      rect(ctx, wx - 4, wy - 4, 30, 3, pal.trim);
      rect(ctx, wx - 2, wy - 1, 26, 2, pal.wallD);
      drawDetailedWindow(ctx, wx, wy, 22, 20, pal.trim, '#34475b', (fl + c) % 2 === 1 ? '#d9bc82' : '#58697a', fl * 9 + c * 5 + 2);
    }
  }
  applyIllustratedPixelStyle(canvas, { outline: false, grain: 4, maxY: h, alphaThresh: 200 });
  return { canvas, w, h };
}

function drawEndwallKhrush(isBrick = false) {
  // Clean 1:1 square-aspect Soviet 5-story end-wall (matches calibrated width 0.96..1.10!)
  const { canvas, ctx, w, h } = makeCanvas(192, 192);
  const baseCol = isBrick ? '#b37652' : '#aba496';
  const altCol  = isBrick ? '#9d6443' : '#969c90';
  const seamCol = isBrick ? '#7a4a30' : '#736c60';
  const trimCol = isBrick ? '#dfc5ac' : '#dfd7c5';

  // Flat parapet cornice cap
  rect(ctx, 0, 0, w, 6, '#3a3538');
  rect(ctx, 0, 6, w, 3, '#696260');
  rect(ctx, 0, 9, w, h - 9, baseCol);

  if (isBrick) {
    for (let y = 10; y < h - 14; y += 5) {
      rect(ctx, 0, y, w, 1, 'rgba(84,46,26,0.26)');
      for (let x = ((y % 10 === 0) ? 0 : 8); x < w; x += 16) {
        if (((x + y) % 32) === 0) rect(ctx, x, y + 1, 12, 4, altCol);
      }
    }
    for (let fl = 1; fl < 5; fl++) {
      rect(ctx, 0, 9 + fl * 33, w, 2, trimCol);
    }
    // 2 narrow balanced vertical window columns (no balconies, matches brick khrushchevka)
    for (let fl = 0; fl < 5; fl++) {
      const wy = 19 + fl * 33;
      for (const wx of [44, 128]) {
        rect(ctx, wx - 3, wy - 3, 26, 3, trimCol);
        drawDetailedWindow(ctx, wx, wy, 20, 18, '#e6ded0', '#304254', (fl + wx) % 2 === 0 ? '#5c6b7a' : '#d2ab6e', fl * 7 + wx, true);
      }
    }
  } else {
    // Authentic Soviet precast concrete panel grid (4 columns x 5 floors)
    for (let fl = 0; fl < 5; fl++) {
      const py = 9 + fl * 33;
      for (let c = 0; c < 4; c++) {
        const px0 = c * 48;
        if (((fl + c) % 3) === 0) rect(ctx, px0 + 1, py + 1, 46, 31, altCol);
        if (c > 0) rect(ctx, px0, py, 2, 33, seamCol);
      }
      rect(ctx, 0, py + 32, w, 1, seamCol);
      // Narrow central stairwell window column flanked by blank precast concrete panels
      const wy = 18 + fl * 33;
      drawDetailedWindow(ctx, 84, wy, 24, 15, '#e2dacd', '#304254', fl % 2 === 0 ? '#5c6b7a' : '#cfa86b', fl * 5, true);
    }
  }
  // Stone basement plinth
  rect(ctx, 0, h - 18, w, 18, '#5c5752');
  rect(ctx, 0, h - 18, w, 2, '#3d3935');
  for (let x = 0; x < w; x += 24) rect(ctx, x, h - 16, 1, 16, '#47433f');
  applyIllustratedPixelStyle(canvas, { outline: false, grain: 4, maxY: h, alphaThresh: 200 });
  return { canvas, w, h };
}

// ------------------------------------------------------------
// Authentic Irkutsk Orange Pedestrian Fence (transparent 96x44 section)
// Based directly on user reference photo media_1798289229789_b6150bc8.jpg
// ------------------------------------------------------------
function drawIrkutskFence() {
  const { canvas, ctx, w, h } = makeCanvas(96, 44);
  const OR = '#e85822';
  const HI = '#ff8447';
  const SH = '#a3320d';
  const DK = '#2a1410';

  const drawPost = (x) => {
    rect(ctx, x, 3, 5, h - 3, DK);
    rect(ctx, x + 1, 4, 3, h - 4, OR);
    rect(ctx, x + 1, 4, 1, h - 4, HI);
    rect(ctx, x + 3, 4, 1, h - 4, SH);
    // Flat cylindrical post cap
    rect(ctx, x - 1, 1, 7, 3, DK);
    rect(ctx, x, 2, 5, 1, HI);
  };

  // Horizontal outer frame rails (top handrail, narrow upper frieze rail, bottom bar)
  const drawRail = (y, thick = 3) => {
    rect(ctx, 4, y - 1, w - 8, thick + 1, DK);
    rect(ctx, 4, y, w - 8, thick - 1, OR);
    rect(ctx, 4, y, w - 8, 1, HI);
    rect(ctx, 4, y + thick - 2, w - 8, 1, SH);
  };
  drawRail(5, 3);
  drawRail(12, 2);
  drawRail(h - 6, 3);

  // Outer vertical frame stiles inside posts
  for (const vx of [11, 45, 51, 84]) {
    rect(ctx, vx, 12, 2, h - 18, OR);
    rect(ctx, vx, 12, 1, h - 18, HI);
  }

  // Twin mirror-symmetric Irkutsk quarter-arch fan ornaments (left half & right half!)
  const drawArc = (cx, cy, r, side, col, thick = 2) => {
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * (Math.PI * 0.48);
      const ax = Math.round(cx + side * Math.cos(a) * r);
      const ay = Math.round(cy - Math.sin(a) * r);
      rect(ctx, ax, ay, thick, thick, col);
    }
  };
  // Left fan quarter-arch rising from bottom-left (x=14, y=h-5) toward center top (x=45, y=13)
  drawArc(45, h - 5, 25, -1, DK, 3);
  drawArc(45, h - 5, 25, -1, OR, 2);
  drawArc(45, h - 5, 17, -1, OR, 2);
  drawArc(45, h - 5, 17, -1, HI, 1);
  // Inner straight diagonal bars matching reference photo geometry
  line(ctx, 18, h - 6, 44, 19, DK, 3);
  line(ctx, 18, h - 6, 44, 19, OR, 2);
  rect(ctx, 29, 24, 2, h - 30, OR);

  // Right mirror fan quarter-arch rising from bottom-right (x=82, y=h-5) toward center top (x=51, y=13)
  drawArc(51, h - 5, 25, 1, DK, 3);
  drawArc(51, h - 5, 25, 1, OR, 2);
  drawArc(51, h - 5, 17, 1, OR, 2);
  drawArc(51, h - 5, 17, 1, HI, 1);
  line(ctx, 78, h - 6, 52, 19, DK, 3);
  line(ctx, 78, h - 6, 52, 19, OR, 2);
  rect(ctx, 65, 24, 2, h - 30, OR);

  // Small center connector bars in upper frieze rail
  rect(ctx, 47, 12, 2, 10, HI);
  // Posts drawn last so caps sit cleanly in front
  drawPost(1);
  drawPost(w - 6);

  return { canvas, w, h };
}

// ------------------------------------------------------------
// Authentic Russian Road Signs (GOST 5.24.1, 5.25, 6.12)
// Rendered with crisp vector Cyrillic typography (zero Bayer blur on text!)
// ------------------------------------------------------------
function drawRoadSign(opts) {
  const { bg, border, textColor, line1, line2 = null, strikethrough = false, w = 96, h = 104 } = opts;
  const { canvas, ctx } = makeCanvas(w, h);

  // Galvanized steel mounting pole
  const poleW = 5;
  const poleX = Math.round((w - poleW) / 2);
  const boardH = line2 ? 40 : 28;
  const boardW = w - 6;
  const boardX = 3;
  const boardY = 4;

  // Ground shadow at base of pole
  ellipse(ctx, w / 2, h - 3, 11, 2.5, 'rgba(0,0,0,0.42)');
  // Pole with dark ink border & metallic highlight
  rect(ctx, poleX - 1, boardY + boardH - 2, poleW + 2, h - (boardY + boardH) + 1, '#1b1d24');
  rect(ctx, poleX, boardY + boardH - 2, poleW, h - (boardY + boardH) - 1, '#8c96a6');
  rect(ctx, poleX + 1, boardY + boardH - 2, 1, h - (boardY + boardH) - 1, '#dce3ed');
  rect(ctx, poleX + poleW - 1, boardY + boardH - 2, 1, h - (boardY + boardH) - 1, '#58606e');
  // Mounting collar bolts
  rect(ctx, poleX - 2, boardY + boardH + 2, poleW + 4, 3, '#3b424d');

  // Enamel rectangular sign board
  rect(ctx, boardX - 1, boardY - 1, boardW + 2, boardH + 2, '#1b1d24');
  rect(ctx, boardX, boardY, boardW, boardH, border);
  rect(ctx, boardX + 2, boardY + 2, boardW - 4, boardH - 4, bg);
  // Subtle top bevel highlight
  rect(ctx, boardX + 2, boardY + 2, boardW - 4, 1, 'rgba(255,255,255,0.32)');

  // Crisp Russian Cyrillic lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  if (line2) {
    ctx.font = 'bold 14px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(line1, Math.round(w / 2), boardY + 13);
    ctx.font = 'bold 15px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(line2, Math.round(w / 2), boardY + 29);
  } else {
    ctx.font = 'bold 16px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(line1, Math.round(w / 2), boardY + Math.round(boardH / 2) + 1);
  }

  // GOST 5.24.1 red diagonal strikethrough from bottom-left to top-right
  if (strikethrough) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(boardX + 2, boardY + 2, boardW - 4, boardH - 4);
    ctx.clip();
    ctx.strokeStyle = '#d92121';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(boardX + 6, boardY + boardH - 2);
    ctx.lineTo(boardX + boardW - 6, boardY + 2);
    ctx.stroke();
    ctx.strokeStyle = '#ff5757';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(boardX + 6, boardY + boardH - 3);
    ctx.lineTo(boardX + boardW - 6, boardY + 1);
    ctx.stroke();
    ctx.restore();
  }

  return { canvas, w, h };
}

function drawMoscowGatesFallback() {
  // Clean 16-bit fallback matching moscow_gates_pixel.png geometry (central arch cut out transparently)
  const { canvas, ctx, w, h } = makeCanvas(392, 342);
  ctx.fillStyle = '#deb15d';
  ctx.fillRect(0, 62, w, h - 62);
  ctx.fillStyle = '#ba8e3f';
  ctx.fillRect(72, 18, w - 144, 48);
  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 62, w, 14);
  ctx.fillRect(135, 46, 122, 29);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.moveTo(140, h);
  ctx.lineTo(140, 210);
  ctx.quadraticCurveTo(w / 2, 120, 252, 210);
  ctx.lineTo(252, h);
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  return { canvas, w, h, loaded: false };
}

// ------------------------------------------------------------
// Mini 3D Yaw + Pitch + Roll + Camera-Height Perspective Projector for Cars
// Local space: x right [-1..1], y up [0..1], z forward [-1 rear .. +1 front]
// yaw > 0 turns front nose RIGHT (+x) -> reveals RIGHT flank (+1)
// yaw < 0 turns front nose LEFT (-x) -> reveals LEFT flank (-1)
// pitchRad > 0 tilts nose UP (uphill climb), pitchRad < 0 tilts nose DOWN (downhill/crest)
// ------------------------------------------------------------
function makeCarProjector(cx, baseY, halfW, height, halfLen, yawRad, rollRad, focal = 5.1, camY = 1.12, pitchRad = 0) {
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosR = Math.cos(rollRad);
  const sinR = Math.sin(rollRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const yPivot = 0.18 * height;
  const zPivot = -0.35 * halfLen;
  const sRear = focal / (focal - 1);
  const camYpx = camY * height;
  const horizonY = baseY - camYpx * sRear;
  return function proj(nx, ny, nz) {
    let x = nx * halfW;
    let y = ny * height;
    let z = nz * halfLen;
    if (rollRad !== 0) {
      const rx = x * cosR - y * sinR;
      const ry = x * sinR + y * cosR;
      x = rx;
      y = ry;
    }
    if (pitchRad !== 0) {
      const dy = y - yPivot;
      const dz = z - zPivot;
      y = yPivot + dy * cosP + dz * sinP;
      z = zPivot - dy * sinP + dz * cosP;
    }
    const wx = x * cosY + z * sinY;
    const wz = -x * sinY + z * cosY;
    const depth = (wz / halfLen) + focal;
    const s = focal / depth;
    return [cx + wx * s, horizonY - (y - camYpx) * s];
  };
}

function quad(ctx, p0, p1, p2, p3, color) {
  poly(ctx, [p0, p1, p2, p3], color);
}

// Realistic shaded 7-spoke metallic Honda alloy wheel oval with chunky SUV tire sidewall
function drawAlloyWheelOval(ctx, wx, wy, rx, ry, phase, rimColor = '#a7b2c7', tireColor = '#0f0e14', spokes = 7) {
  ellipse(ctx, wx, wy, rx, ry, tireColor);
  ellipse(ctx, wx, wy, rx * 0.84, ry * 0.84, '#1b1a22');
  // Subtle rubber sidewall tread ring
  ellipse(ctx, wx, wy, rx * 0.72, ry * 0.72, '#131218');
  // Outer silver metallic alloy rim lip (proportionately shaded, not stark white)
  ellipse(ctx, wx, wy, rx * 0.62, ry * 0.62, '#6d778a');
  ellipse(ctx, wx, wy, rx * 0.56, ry * 0.56, rimColor);
  // Dark brake disc & caliper recess inside rim
  ellipse(ctx, wx, wy, rx * 0.44, ry * 0.44, '#242430');
  ellipse(ctx, wx + rx * 0.08, wy, rx * 0.28, ry * 0.28, '#363948');
  // 7 sculpted OEM CR-V III facelift spokes (lit upper spokes, shaded lower spokes)
  const angOffset = phase ? Math.PI / spokes : 0;
  for (let i = 0; i < spokes; i++) {
    const a = (i * Math.PI * 2) / spokes + angOffset;
    const isLit = Math.sin(a) < 0.15;
    line(
      ctx,
      wx,
      wy,
      wx + Math.cos(a) * rx * 0.56,
      wy + Math.sin(a) * ry * 0.56,
      isLit ? '#cbd4e6' : '#7b869b',
      Math.max(1, rx > 4 ? 2 : 1)
    );
  }
  ellipse(ctx, wx, wy, Math.max(1.2, rx * 0.19), Math.max(1.2, ry * 0.19), '#aeb8cc');
  ellipse(ctx, wx, wy, Math.max(0.8, rx * 0.09), Math.max(0.8, ry * 0.09), '#353b4a');
}

// ------------------------------------------------------------
// PLAYER CAR: 3rd-gen Honda CR-V Facelift (RE, 2010-2012)
// Deep Violet Pearl — True Tall SUV HD Pixel-Art (336x224 for crisp 720p!)
// Real proportions: 1820mm W x 1680mm H x 4575mm L (W/H ≈ 1.08, NOT a hatchback!)
// Convex plan-view rear curvature (rearZ) wraps rear corners smoothly into side fenders
// with NO protruding/boxy tail edges. TULUPOFF plate is 3D-projected across the curve!
// ------------------------------------------------------------
const _plateCanvasCache = new Map();

function getLicensePlateCanvas(text = 'TULUPOFF') {
  const safeText = String(text || 'TULUPOFF').toUpperCase().slice(0, 10);
  if (_plateCanvasCache.has(safeText)) return _plateCanvasCache.get(safeText);
  const { canvas, ctx, w, h } = makeCanvas(96, 22);
  rect(ctx, 0, 0, w, h, '#202432');
  rect(ctx, 1, 1, w - 2, h - 2, '#f2f5fb');
  rect(ctx, 1, 1, w - 2, 2, '#cdd6e6');
  rect(ctx, 1, h - 3, w - 2, 2, '#bcc6d8');
  const len = Math.max(1, safeText.length);
  const fontSize = len > 8 ? 11 : len <= 5 ? 14 : 13;
  ctx.font = `bold ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#12151f';
  const padX = len <= 5 ? 19 : len <= 6 ? 15 : 10;
  const usableW = w - padX * 2;
  const step = len === 1 ? 0 : usableW / (len - 1);
  for (let i = 0; i < len; i++) {
    const x = len === 1 ? w / 2 : padX + i * step;
    ctx.fillText(safeText[i], x, h / 2 + 0.5);
  }
  _plateCanvasCache.set(safeText, canvas);
  return canvas;
}

function getTulupoffPlateCanvas() {
  return getLicensePlateCanvas('TULUPOFF');
}

function drawCurvedLicensePlate(ctx, plateCanvas, pr, vibY, opts = {}) {
  const {
    halfNx = 0.315,
    yTop = 0.562,
    yBot = 0.464,
    zTop = -0.972,
    zBot = -0.986,
    strips = 16,
  } = opts;
  const plW = plateCanvas.width;
  const plH = plateCanvas.height;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < strips; i++) {
    const t0 = i / strips;
    const t1 = (i + 1) / strips;
    const nx0 = (t0 * 2 - 1) * halfNx;
    const nx1 = (t1 * 2 - 1) * halfNx;
    const topL = pr(nx0, yTop + vibY, zTop);
    const topR = pr(nx1, yTop + vibY, zTop);
    const botL = pr(nx0, yBot + vibY, zBot);
    const botR = pr(nx1, yBot + vibY, zBot);

    minX = Math.min(minX, topL[0], topR[0], botL[0], botR[0]);
    maxX = Math.max(maxX, topL[0], topR[0], botL[0], botR[0]);
    minY = Math.min(minY, topL[1], topR[1], botL[1], botR[1]);
    maxY = Math.max(maxY, topL[1], topR[1], botL[1], botR[1]);

    const sx = t0 * plW;
    const sw = (t1 - t0) * plW;
    const baseW = Math.max(0.5, Math.hypot(topR[0] - topL[0], topR[1] - topL[1]));
    const dh = Math.max(0.5, Math.hypot(botL[0] - topL[0], botL[1] - topL[1]));
    // Exact affine basis mapping plate strip corners (topL -> topR, topL -> botL)
    const a = (topR[0] - topL[0]) / baseW;
    const b = (topR[1] - topL[1]) / baseW;
    const c = (botL[0] - topL[0]) / dh;
    const d = (botL[1] - topL[1]) / dh;

    ctx.save();
    ctx.transform(a, b, c, d, topL[0], topL[1]);
    ctx.drawImage(plateCanvas, sx, 0, Math.max(0.5, sw), plH, 0, 0, baseW + 0.45, dh);
    ctx.restore();
  }
  return { minX, maxX, minY, maxY };
}

function drawHondaCRV(steerIndex, braking, wheelPhase = 0, pitchIndex = 0, plateText = 'TULUPOFF') {
  const S = 2; // 720p HD double resolution (336x224)
  const { canvas, ctx, w, h } = makeCanvas(168 * S, 112 * S);
  const cx = 84 * S;
  const baseY = 99 * S;

  const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));
  const yaw = steerIndex * 0.148;
  const roll = -steerIndex * 0.011;
  // Subtle natural chase-cam hill tilt (no exaggerated squashing/warping on downhills!)
  const pitchRad = [0.052, 0.026, 0.0, -0.026, -0.052][pt + 2];
  const camY = [1.06, 1.09, 1.12, 1.16, 1.20][pt + 2];
  const p = makeCarProjector(cx, baseY, 35 * S, 68 * S, 96 * S, yaw, roll, 5.8, camY, pitchRad);

  // Convex plan-view rear curvature: center stays proud, outer corners wrap smoothly forward into fenders!
  const rearZ = (nx, baseZ) => baseZ + 0.115 * nx * nx;
  const pr = (nx, ny, baseZ) => p(nx, ny, rearZ(nx, baseZ));

  // Rich 7-stop glossy Deep Bronze Pearl (dark chocolate-bronze metallic matching user photo!)
  const C_VOID   = '#140a07';
  const C_DEEP   = '#29150e';
  const C_DARK   = '#422217';
  const C_MID    = '#5e3323';
  const C_HI     = '#874c34';
  const C_REFL   = '#c28362';
  const C_SPEC   = '#f2ccb0';

  const C_CLAD_D = '#111017';
  const C_CLAD   = '#21202a';
  const C_CLAD_L = '#383746';

  const vibY = wheelPhase ? 0.008 : 0;
  const showFlank = steerIndex !== 0;
  const flankSide = steerIndex > 0 ? 1 : -1;

  // --- 0. CLEAN GROUND CONTACT SHADOW (anchored cleanly beneath tires) ---
  poly(ctx, [
    p(-0.92, 0.0, -0.82),
    p(0.92, 0.0, -0.82),
    p(0.95, 0.0, 0.88),
    p(-0.95, 0.0, 0.88),
  ], 'rgba(6,3,12,0.52)');

  // --- 1. REAR TIRES & UNDERBODY CROSSMEMBER (generous CR-V ground clearance!) ---
  const drawRearTire = (txSide) => {
    const xOut = txSide * 0.90;
    const xIn = txSide * 0.61;
    poly(ctx, [
      p(xIn + txSide * 0.02, 0.28, -0.78),
      p(xOut - txSide * 0.02, 0.28, -0.78),
      p(xOut, 0.24, -0.78),
      p(xOut, 0.03, -0.78),
      p(xOut - txSide * 0.02, 0.0, -0.78),
      p(xIn + txSide * 0.02, 0.0, -0.78),
      p(xIn, 0.03, -0.78),
      p(xIn, 0.24, -0.78),
    ], '#0b0a10');
    quad(ctx,
      p(xIn + txSide * 0.03, 0.26, -0.80),
      p(xOut - txSide * 0.03, 0.26, -0.80),
      p(xOut - txSide * 0.03, 0.015, -0.80),
      p(xIn + txSide * 0.03, 0.015, -0.80),
      '#1a1924'
    );
    for (const gx of [0.69, 0.76, 0.83]) {
      const a = p(txSide * gx, 0.25, -0.81);
      const b = p(txSide * gx, 0.02, -0.81);
      line(ctx, a[0], a[1], b[0], b[1], '#0d0c14', 1 * S);
    }
    const off = wheelPhase ? 0.03 : 0;
    for (let ty = 0.035 + off; ty < 0.24; ty += 0.06) {
      const a = p(xIn + txSide * 0.03, ty, -0.81);
      const b = p(xOut - txSide * 0.03, ty, -0.81);
      line(ctx, a[0], a[1], b[0], b[1], '#100f18', 1 * S);
    }
  };
  if (!showFlank || flankSide !== -1 || Math.abs(steerIndex) < 2) drawRearTire(-1);
  if (!showFlank || flankSide !== 1 || Math.abs(steerIndex) < 2) drawRearTire(1);

  const ua0 = p(-0.60, 0.16, -0.75);
  const ua1 = p(0.60, 0.16, -0.75);
  line(ctx, ua0[0], ua0[1], ua1[0], ua1[1], '#0f0c16', 2 * S);

  // --- 2. FRONT ENGINE HOOD, Raked WINDSHIELD & NOSE ---
  poly(ctx, [
    p(-0.88, 0.61 + vibY, 0.34),
    p(0.88, 0.61 + vibY, 0.34),
    p(0.71, 0.90 + vibY, -0.02),
    p(0.36, 0.935 + vibY, -0.02),
    p(0.00, 0.945 + vibY, -0.02),
    p(-0.36, 0.935 + vibY, -0.02),
    p(-0.71, 0.90 + vibY, -0.02),
  ], C_VOID);
  poly(ctx, [
    p(-0.81, 0.62 + vibY, 0.34),
    p(0.81, 0.62 + vibY, 0.34),
    p(0.64, 0.885 + vibY, 0.00),
    p(0.00, 0.925 + vibY, 0.00),
    p(-0.64, 0.885 + vibY, 0.00),
  ], '#2d3c57');
  poly(ctx, [
    p(-0.48, 0.63 + vibY, 0.34),
    p(0.16, 0.63 + vibY, 0.34),
    p(0.04, 0.90 + vibY, 0.01),
    p(-0.38, 0.88 + vibY, 0.01),
  ], '#667ca6');

  poly(ctx, [
    p(-0.94, 0.61 + vibY, 0.34),
    p(0.94, 0.61 + vibY, 0.34),
    p(0.92, 0.56 + vibY, 0.68),
    p(0.85, 0.51 + vibY, 0.92),
    p(0.66, 0.48 + vibY, 1.00),
    p(0.00, 0.47 + vibY, 1.02),
    p(-0.66, 0.48 + vibY, 1.00),
    p(-0.85, 0.51 + vibY, 0.92),
    p(-0.92, 0.56 + vibY, 0.68),
  ], C_MID);
  poly(ctx, [
    p(-0.58, 0.615 + vibY, 0.36),
    p(0.58, 0.615 + vibY, 0.36),
    p(0.52, 0.545 + vibY, 0.78),
    p(0.38, 0.50 + vibY, 0.98),
    p(-0.38, 0.50 + vibY, 0.98),
    p(-0.52, 0.545 + vibY, 0.78),
  ], C_HI);
  const hReflL = p(-0.46, 0.57 + vibY, 0.62);
  const hReflR = p(0.46, 0.57 + vibY, 0.62);
  line(ctx, hReflL[0], hReflL[1], hReflR[0], hReflR[1], C_REFL, 1 * S);
  const hSpecL = p(-0.30, 0.595 + vibY, 0.48);
  const hSpecR = p(0.30, 0.595 + vibY, 0.48);
  line(ctx, hSpecL[0], hSpecL[1], hSpecR[0], hSpecR[1], C_SPEC, 1 * S);
  const cowl0 = p(-0.86, 0.615 + vibY, 0.34);
  const cowl1 = p(0.86, 0.615 + vibY, 0.34);
  line(ctx, cowl0[0], cowl0[1], cowl1[0], cowl1[1], C_VOID, 1 * S);

  poly(ctx, [
    p(-0.84, 0.50 + vibY, 0.92),
    p(0.84, 0.50 + vibY, 0.92),
    p(0.74, 0.47 + vibY, 1.00),
    p(0.66, 0.19 + vibY, 1.00),
    p(-0.66, 0.19 + vibY, 1.00),
    p(-0.74, 0.47 + vibY, 1.00),
  ], C_DARK);
  quad(ctx,
    p(-0.72, 0.30 + vibY, 0.99),
    p(0.72, 0.30 + vibY, 0.99),
    p(0.68, 0.19 + vibY, 1.00),
    p(-0.68, 0.19 + vibY, 1.00),
    C_CLAD
  );

  // --- 3. SIDE FLANK BODY PANELS (aligned smoothly with curved rear corner rearZ!) ---
  if (showFlank) {
    const s = flankSide;
    const wScale = Math.min(1, Math.abs(steerIndex) / 3);
    const zCornerTop = rearZ(0.86, -0.88);
    const zCornerMid = rearZ(0.94, -0.94);
    const zCornerLow = rearZ(0.88, -0.98);

    poly(ctx, [
      p(s * 0.86, 0.665 + vibY, zCornerTop),
      p(s * 0.94, 0.65 + vibY, -0.46),
      p(s * 0.94, 0.62 + vibY, 0.34),
      p(s * 0.92, 0.56 + vibY, 0.72),
      p(s * 0.85, 0.50 + vibY, 0.94),
      p(s * 0.84, 0.21 + vibY, 0.98),
      p(s * 0.94, 0.16 + vibY, 0.88),
      p(s * 0.88, 0.16 + vibY, zCornerLow),
      p(s * 0.94, 0.41 + vibY, zCornerMid),
    ], C_DEEP);
    quad(ctx,
      p(s * 0.90, 0.65 + vibY, zCornerTop),
      p(s * 0.94, 0.61 + vibY, 0.36),
      p(s * 0.93, 0.54 + vibY, 0.68),
      p(s * 0.93, 0.56 + vibY, zCornerMid),
      C_HI
    );
    const sh0 = p(s * 0.92, 0.64 + vibY, zCornerTop + 0.02);
    const sh1 = p(s * 0.945, 0.60 + vibY, 0.36);
    const sh2 = p(s * 0.92, 0.545 + vibY, 0.78);
    line(ctx, sh0[0], sh0[1], sh1[0], sh1[1], C_REFL, 1 * S);
    line(ctx, sh1[0], sh1[1], sh2[0], sh2[1], C_REFL, 1 * S);

    quad(ctx,
      p(s * 0.945, 0.46 + vibY, zCornerMid + 0.02),
      p(s * 0.95, 0.44 + vibY, 0.82),
      p(s * 0.945, 0.30 + vibY, 0.86),
      p(s * 0.92, 0.30 + vibY, zCornerLow),
      C_VOID
    );
    const bRef0 = p(s * 0.925, 0.285 + vibY, zCornerLow);
    const bRef1 = p(s * 0.945, 0.285 + vibY, 0.82);
    line(ctx, bRef0[0], bRef0[1], bRef1[0], bRef1[1], C_DARK, 1 * S);

    quad(ctx,
      p(s * 0.92, 0.27 + vibY, zCornerLow),
      p(s * 0.95, 0.275 + vibY, 0.88),
      p(s * 0.94, 0.16 + vibY, 0.88),
      p(s * 0.86, 0.16 + vibY, zCornerLow),
      C_CLAD
    );
    const cl0 = p(s * 0.915, 0.27 + vibY, zCornerLow + 0.02);
    const cl1 = p(s * 0.948, 0.275 + vibY, 0.86);
    line(ctx, cl0[0], cl0[1], cl1[0], cl1[1], C_CLAD_L, 1 * S);
    for (const gz of [-0.30, -0.10, 0.10, 0.30]) {
      const ga = p(s * 0.945, 0.255 + vibY, gz);
      const gb = p(s * 0.94, 0.17 + vibY, gz);
      line(ctx, ga[0], ga[1], gb[0], gb[1], C_CLAD_D, 1 * S);
    }

    poly(ctx, [
      p(s * 0.91, 0.54 + vibY, 0.68),
      p(s * 0.86, 0.51 + vibY, 0.92),
      p(s * 0.72, 0.475 + vibY, 1.00),
      p(s * 0.78, 0.42 + vibY, 0.97),
      p(s * 0.90, 0.455 + vibY, 0.80),
    ], '#d8e3f2');
    const hlIn0 = p(s * 0.89, 0.50 + vibY, 0.74);
    const hlIn1 = p(s * 0.76, 0.46 + vibY, 0.96);
    line(ctx, hlIn0[0], hlIn0[1], hlIn1[0], hlIn1[1], '#ffffff', 1 * S);

    const fCenter = p(s * 0.95, 0.185, 0.62);
    const rCenter = p(s * 0.94, 0.185, -0.58);
    const rRx = (2.0 + wScale * 8.4) * S;
    const rRy = 12.0 * S;
    const fRx = (1.6 + wScale * 6.6) * S;
    const fRy = 9.6 * S;
    ellipse(ctx, fCenter[0] - s * 0.6 * S, fCenter[1] - 2.3 * S, fRx + 2.8 * S, fRy + 2.8 * S, '#14131c');
    ellipse(ctx, rCenter[0] - s * 0.6 * S, rCenter[1] - 2.2 * S, rRx + 2.7 * S, rRy + 2.7 * S, '#14131c');
    drawAlloyWheelOval(ctx, fCenter[0], fCenter[1], fRx, fRy, wheelPhase, '#9ea9bd', '#0f0e14', 7);
    drawAlloyWheelOval(ctx, rCenter[0], rCenter[1], rRx, rRy, wheelPhase, '#aeb9cd', '#0f0e14', 7);

    // Signature compact CR-V III smooth parabolic D-SHAPED greenhouse
    const dCurve = [
      p(s * 0.90, 0.665 + vibY, -0.72),
      p(s * 0.87, 0.725 + vibY, -0.75),
      p(s * 0.81, 0.81 + vibY, -0.70),
      p(s * 0.755, 0.88 + vibY, -0.58),
      p(s * 0.74, 0.91 + vibY, -0.36),
      p(s * 0.735, 0.915 + vibY, -0.14),
      p(s * 0.735, 0.905 + vibY, -0.01),
      p(s * 0.81, 0.81 + vibY, 0.14),
      p(s * 0.885, 0.70 + vibY, 0.28),
      p(s * 0.915, 0.63 + vibY, 0.34),
    ];
    poly(ctx, [
      p(s * 0.92, 0.665 + vibY, -0.80),
      p(s * 0.875, 0.74 + vibY, -0.78),
      p(s * 0.76, 0.895 + vibY, -0.64),
      p(s * 0.72, 0.93 + vibY, -0.36),
      p(s * 0.715, 0.935 + vibY, -0.02),
      p(s * 0.895, 0.66 + vibY, 0.35),
      p(s * 0.935, 0.62 + vibY, 0.34),
    ], C_VOID);
    poly(ctx, dCurve, '#1c2638');
    quad(ctx,
      p(s * 0.745, 0.895 + vibY, -0.08),
      p(s * 0.74, 0.90 + vibY, -0.01),
      p(s * 0.905, 0.635 + vibY, 0.31),
      p(s * 0.91, 0.64 + vibY, -0.08),
      '#283854'
    );
    const sw0 = p(s * 0.76, 0.86 + vibY, -0.18);
    const sw1 = p(s * 0.885, 0.655 + vibY, 0.04);
    line(ctx, sw0[0], sw0[1], sw1[0], sw1[1], '#5c729c', 2 * S);

    const bp0 = p(s * 0.74, 0.905 + vibY, -0.10);
    const bp1 = p(s * 0.912, 0.64 + vibY, -0.10);
    line(ctx, bp0[0], bp0[1], bp1[0], bp1[1], '#100e16', 2 * S);
    const ds0 = p(s * 0.94, 0.62 + vibY, -0.10);
    const ds1 = p(s * 0.94, 0.25 + vibY, -0.10);
    line(ctx, ds0[0], ds0[1], ds1[0], ds1[1], C_VOID, 1 * S);

    const cp0 = p(s * 0.75, 0.885 + vibY, -0.48);
    const cp1 = p(s * 0.912, 0.655 + vibY, -0.48);
    line(ctx, cp0[0], cp0[1], cp1[0], cp1[1], '#100e16', 2 * S);
    const cs0 = p(s * 0.94, 0.64 + vibY, -0.48);
    const cs1 = p(s * 0.94, 0.32 + vibY, -0.48);
    line(ctx, cs0[0], cs0[1], cs1[0], cs1[1], C_VOID, 1 * S);

    for (let i = 0; i < dCurve.length - 1; i++) {
      line(ctx, dCurve[i][0], dCurve[i][1], dCurve[i + 1][0], dCurve[i + 1][1], '#cfd9eb', 1 * S);
    }
    line(ctx, dCurve[dCurve.length - 1][0], dCurve[dCurve.length - 1][1], dCurve[0][0], dCurve[0][1], '#d9e3f5', 1 * S);

    const hf0 = p(s * 0.935, 0.62 + vibY, 0.34);
    const hf1 = p(s * 0.855, 0.51 + vibY, 0.92);
    line(ctx, hf0[0], hf0[1], hf1[0], hf1[1], C_VOID, 1 * S);

    if (s < 0) {
      const ff = p(s * 0.945, 0.53 + vibY, -0.64);
      ellipse(ctx, ff[0], ff[1], 1.5 * S, 2.2 * S, C_VOID);
    }

    const dhRear = p(s * 0.95, 0.54 + vibY, -0.20);
    const dhFront = p(s * 0.95, 0.535 + vibY, 0.22);
    rect(ctx, dhRear[0] - 1 * S, dhRear[1], 3 * S, 2 * S, '#d8e2f0');
    rect(ctx, dhFront[0] - 1 * S, dhFront[1], 3 * S, 2 * S, '#d8e2f0');

    const mrArm = p(s * 0.925, 0.65 + vibY, 0.30);
    const mr = p(s * 1.07, 0.635 + vibY, 0.28);
    line(ctx, mrArm[0], mrArm[1], mr[0], mr[1], '#14121d', 2 * S);
    ellipse(ctx, mr[0], mr[1] - 0.5 * S, 4.0 * S, 2.8 * S, C_DARK);
    ellipse(ctx, mr[0] + s * 0.5 * S, mr[1] - 1.5 * S, 2.4 * S, 1.3 * S, C_REFL);
    rect(ctx, mr[0] + s * 1.8 * S - 1, mr[1] - 1, 2, 2, '#edf4ff');
  }

  // --- 4. DOMED ROOF PANEL (matching rounded rear crown) ---
  const rBL = pr(-0.62, 0.935 + vibY, -0.78);
  const rBR = pr(0.62, 0.935 + vibY, -0.78);
  const rFL = p(-0.66, 0.94 + vibY, -0.02);
  const rFR = p(0.66, 0.94 + vibY, -0.02);
  if (pt >= 0 || rFL[1] < rBL[1]) {
    poly(ctx, [
      rBL,
      pr(-0.39, 0.97 + vibY, -0.78),
      pr(0.00, 0.985 + vibY, -0.78),
      pr(0.39, 0.97 + vibY, -0.78),
      rBR,
      rFR,
      p(0.42, 0.97 + vibY, -0.02),
      p(0.00, 0.985 + vibY, -0.02),
      p(-0.42, 0.97 + vibY, -0.02),
      rFL,
    ], C_MID);
    quad(ctx,
      pr(-0.52, 0.955 + vibY, -0.72),
      pr(0.52, 0.955 + vibY, -0.72),
      p(0.53, 0.96 + vibY, -0.08),
      p(-0.53, 0.96 + vibY, -0.08),
      C_HI
    );
    const rf0 = pr(-0.42, 0.962 + vibY, -0.56);
    const rf1 = pr(0.42, 0.962 + vibY, -0.56);
    line(ctx, rf0[0], rf0[1], rf1[0], rf1[1], C_REFL, 1 * S);
    const rf2 = p(-0.32, 0.97 + vibY, -0.26);
    const rf3 = p(0.32, 0.97 + vibY, -0.26);
    line(ctx, rf2[0], rf2[1], rf3[0], rf3[1], C_SPEC, 1 * S);
    for (const rs of [-0.59, 0.59]) {
      const m0 = pr(rs, 0.94 + vibY, -0.74);
      const m1 = p(rs, 0.95 + vibY, -0.04);
      line(ctx, m0[0], m0[1], m1[0], m1[1], C_VOID, 2 * S);
    }
  }

  // Signature centered SHARK-FIN / stub antenna on rear roof
  const sfBaseL = pr(-0.055, 0.95 + vibY, -0.72);
  const sfBaseR = pr(0.055, 0.95 + vibY, -0.72);
  const sfBaseF = p(0.00, 0.95 + vibY, -0.44);
  const sfTip   = pr(0.00, 1.09 + vibY, -0.64);
  poly(ctx, [sfBaseL, sfBaseR, sfTip], C_VOID);
  poly(ctx, [sfBaseR, sfBaseF, sfTip], C_DEEP);
  poly(ctx, [sfBaseL, sfBaseF, sfTip], C_DARK);
  line(ctx, sfTip[0], sfTip[1], sfBaseF[0], sfBaseF[1], C_REFL, 1 * S);

  // --- 5. TALL ROUNDED SUV REAR FACE (convex wrap-around curvature, NO protruding boxy corners!) ---
  const rearContour = [
    pr(-0.62, 0.935 + vibY, -0.78),
    pr(-0.39, 0.97 + vibY, -0.78),
    pr(0.00, 0.985 + vibY, -0.78),
    pr(0.39, 0.97 + vibY, -0.78),
    pr(0.62, 0.935 + vibY, -0.78),
    pr(0.75, 0.83 + vibY, -0.82),
    pr(0.86, 0.68 + vibY, -0.88),
    pr(0.935, 0.52 + vibY, -0.92),
    pr(0.95, 0.41 + vibY, -0.95),
    pr(0.94, 0.32 + vibY, -0.975),
    pr(0.92, 0.265 + vibY, -0.985),
    pr(0.89, 0.205 + vibY, -0.99),
    pr(0.80, 0.16 + vibY, -0.99),
    pr(-0.80, 0.16 + vibY, -0.99),
    pr(-0.89, 0.205 + vibY, -0.99),
    pr(-0.92, 0.265 + vibY, -0.985),
    pr(-0.94, 0.32 + vibY, -0.975),
    pr(-0.95, 0.41 + vibY, -0.95),
    pr(-0.935, 0.52 + vibY, -0.92),
    pr(-0.86, 0.68 + vibY, -0.88),
    pr(-0.75, 0.83 + vibY, -0.82),
  ];
  poly(ctx, rearContour, C_DEEP);

  for (let i = 0; i < 9; i++) {
    line(ctx, rearContour[i][0], rearContour[i][1], rearContour[i + 1][0], rearContour[i + 1][1], C_VOID, 1 * S);
  }
  for (let i = rearContour.length - 1; i > rearContour.length - 6; i--) {
    const nxt = (i + 1) % rearContour.length;
    line(ctx, rearContour[i][0], rearContour[i][1], rearContour[nxt][0], rearContour[nxt][1], C_VOID, 1 * S);
  }

  // TALL sculpted curved tailgate sheetmetal panel (0.37..0.675)
  poly(ctx, [
    pr(-0.70, 0.665 + vibY, -0.92),
    pr(0.00, 0.675 + vibY, -0.94),
    pr(0.70, 0.665 + vibY, -0.92),
    pr(0.78, 0.50 + vibY, -0.96),
    pr(0.75, 0.37 + vibY, -0.985),
    pr(-0.75, 0.37 + vibY, -0.985),
    pr(-0.78, 0.50 + vibY, -0.96),
  ], C_DARK);
  const tg0 = pr(-0.64, 0.655 + vibY, -0.93);
  const tgM = pr(0.00, 0.665 + vibY, -0.95);
  const tg1 = pr(0.64, 0.655 + vibY, -0.93);
  line(ctx, tg0[0], tg0[1], tgM[0], tgM[1], C_REFL, 1 * S);
  line(ctx, tgM[0], tgM[1], tg1[0], tg1[1], C_REFL, 1 * S);
  const gs0 = pr(-0.70, 0.385 + vibY, -0.985);
  const gsM = pr(0.00, 0.385 + vibY, -0.985);
  const gs1 = pr(0.70, 0.385 + vibY, -0.985);
  line(ctx, gs0[0], gs0[1], gsM[0], gsM[1], C_VOID, 1 * S);
  line(ctx, gsM[0], gsM[1], gs1[0], gs1[1], C_VOID, 1 * S);
  const grip = pr(0, 0.415 + vibY, -0.985);
  rect(ctx, grip[0] - 4 * S, grip[1] - 1 * S, 8 * S, 2 * S, C_VOID);

  // Smooth rounded muscular rear haunches wrapping cleanly into side fenders
  for (const dir of [-1, 1]) {
    poly(ctx, [
      pr(dir * 0.70, 0.56 + vibY, -0.93),
      pr(dir * 0.89, 0.52 + vibY, -0.93),
      pr(dir * 0.945, 0.43 + vibY, -0.955),
      pr(dir * 0.945, 0.345 + vibY, -0.98),
      pr(dir * 0.74, 0.36 + vibY, -0.985),
    ], C_MID);
    const fn0 = pr(dir * 0.88, 0.51 + vibY, -0.94);
    const fn1 = pr(dir * 0.93, 0.375 + vibY, -0.975);
    line(ctx, fn0[0], fn0[1], fn1[0], fn1[1], C_HI, 1 * S);
    const fn2 = pr(dir * 0.75, 0.44 + vibY, -0.975);
    const fn3 = pr(dir * 0.92, 0.435 + vibY, -0.965);
    line(ctx, fn2[0], fn2[1], fn3[0], fn3[1], C_REFL, 1 * S);
  }

  // COMPACT rounded CR-V rear glass (0.655..0.955)
  poly(ctx, [
    pr(-0.55, 0.91 + vibY, -0.79),
    pr(-0.29, 0.94 + vibY, -0.79),
    pr(0.00, 0.955 + vibY, -0.79),
    pr(0.29, 0.94 + vibY, -0.79),
    pr(0.55, 0.91 + vibY, -0.79),
    pr(0.67, 0.80 + vibY, -0.84),
    pr(0.73, 0.68 + vibY, -0.90),
    pr(0.55, 0.665 + vibY, -0.92),
    pr(0.00, 0.655 + vibY, -0.93),
    pr(-0.55, 0.665 + vibY, -0.92),
    pr(-0.73, 0.68 + vibY, -0.90),
    pr(-0.67, 0.80 + vibY, -0.84),
  ], '#10141f');
  poly(ctx, [
    pr(-0.49, 0.885 + vibY, -0.80),
    pr(0.00, 0.925 + vibY, -0.80),
    pr(0.49, 0.885 + vibY, -0.80),
    pr(0.62, 0.785 + vibY, -0.85),
    pr(0.66, 0.695 + vibY, -0.90),
    pr(0.00, 0.675 + vibY, -0.92),
    pr(-0.66, 0.695 + vibY, -0.90),
    pr(-0.62, 0.785 + vibY, -0.85),
  ], '#263242');
  poly(ctx, [
    pr(-0.39, 0.88 + vibY, -0.81),
    pr(0.29, 0.89 + vibY, -0.81),
    pr(0.08, 0.695 + vibY, -0.91),
    pr(-0.49, 0.695 + vibY, -0.91),
  ], '#47576b');
  for (const hx of [-0.34, 0.34]) {
    const hp = pr(hx, 0.745 + vibY, -0.89);
    ellipse(ctx, hp[0], hp[1], 5.0 * S, 3.8 * S, '#181e29');
  }
  const rv = pr(0, 0.86 + vibY, -0.85);
  rect(ctx, rv[0] - 4 * S, rv[1] - 1 * S, 8 * S, 2 * S, '#1a202b');
  const nz = pr(0.08, 0.90 + vibY, -0.80);
  rect(ctx, nz[0] - 1, nz[1] - 1, 2, 2, '#0d0e14');

  if (braking) {
    const tb = pr(0, 0.935 + vibY, -0.80);
    ellipse(ctx, tb[0], tb[1], 10 * S, 3.5 * S, 'rgba(255,34,68,0.34)');
    rect(ctx, tb[0] - 6 * S, tb[1] - 1 * S, 12 * S, 2 * S, '#ffa1ad');
  }

  const wpPivot = pr(0.02, 0.68 + vibY, -0.92);
  const wpTip = pr(0.45, 0.685 + vibY, -0.92);
  line(ctx, wpPivot[0], wpPivot[1], wpTip[0], wpTip[1], '#09090f', 2 * S);
  rect(ctx, wpPivot[0] - 2 * S, wpPivot[1] - 2 * S, 5 * S, 3 * S, '#171722');

  // --- Iconic Curved BOOMERANG VERTICAL Taillights following rearZ ---
  const drawTaillight = (dir) => {
    const xT_in = dir * 0.59, xT_out = dir * 0.67;
    const xU_in = dir * 0.66, xU_out = dir * 0.76;
    const xM_in = dir * 0.70, xM_out = dir * 0.84;
    const xC_in = dir * 0.71, xC_out = dir * 0.89;
    const xB_in = dir * 0.70, xB_out = dir * 0.92;

    poly(ctx, [
      pr(xT_in, 0.92 + vibY, -0.79),
      pr(xT_out, 0.905 + vibY, -0.79),
      pr(xU_out, 0.78 + vibY, -0.84),
      pr(xM_out, 0.67 + vibY, -0.88),
      pr(xB_out, 0.50 + vibY, -0.94),
      pr(xB_in, 0.50 + vibY, -0.94),
      pr(xM_in, 0.67 + vibY, -0.89),
      pr(xU_in, 0.78 + vibY, -0.85),
    ], '#1c0c14');

    poly(ctx, [
      pr(xT_in + dir * 0.01, 0.90 + vibY, -0.80),
      pr(xT_out - dir * 0.01, 0.885 + vibY, -0.80),
      pr(xU_out - dir * 0.01, 0.78 + vibY, -0.85),
      pr(xM_out - dir * 0.01, 0.685 + vibY, -0.89),
      pr(xM_in + dir * 0.01, 0.685 + vibY, -0.90),
      pr(xU_in + dir * 0.01, 0.78 + vibY, -0.86),
    ], braking ? '#ff2440' : '#cf1f34');
    const rb0 = pr(xT_in + dir * 0.02, 0.89 + vibY, -0.80);
    const rb1 = pr(xM_in + dir * 0.02, 0.69 + vibY, -0.90);
    line(ctx, rb0[0], rb0[1], rb1[0], rb1[1], braking ? '#ff7a8a' : '#ff6174', 1 * S);
    const rd0 = pr(xT_out - dir * 0.02, 0.88 + vibY, -0.80);
    const rd1 = pr(xM_out - dir * 0.02, 0.69 + vibY, -0.89);
    line(ctx, rd0[0], rd0[1], rd1[0], rd1[1], '#871122', 1 * S);

    quad(ctx,
      pr(xM_in + dir * 0.01, 0.68 + vibY, -0.90),
      pr(xM_out - dir * 0.01, 0.68 + vibY, -0.89),
      pr(xC_out - dir * 0.01, 0.585 + vibY, -0.92),
      pr(xC_in + dir * 0.01, 0.585 + vibY, -0.93),
      '#dce3ee'
    );
    const rev0 = pr(xM_in + dir * 0.02, 0.632 + vibY, -0.92);
    const rev1 = pr(xC_out - dir * 0.02, 0.632 + vibY, -0.91);
    line(ctx, rev0[0], rev0[1], rev1[0], rev1[1], '#9aa6ba', 1 * S);
    const amb = pr(dir * 0.78, 0.658 + vibY, -0.91);
    rect(ctx, amb[0] - 1, amb[1] - 1, 2, 2, '#e8be72');

    quad(ctx,
      pr(xC_in + dir * 0.01, 0.585 + vibY, -0.93),
      pr(xC_out - dir * 0.01, 0.585 + vibY, -0.92),
      pr(xB_out - dir * 0.01, 0.51 + vibY, -0.945),
      pr(xB_in + dir * 0.01, 0.51 + vibY, -0.945),
      braking ? '#ff1f3d' : '#ab1628'
    );

    if (braking) {
      const cU = pr(dir * 0.75, 0.76 + vibY, -0.86);
      const cL = pr(dir * 0.80, 0.545 + vibY, -0.94);
      ellipse(ctx, cU[0], cU[1], 8 * S, 9 * S, 'rgba(255,32,64,0.34)');
      ellipse(ctx, cL[0], cL[1], 9 * S, 5 * S, 'rgba(255,32,64,0.30)');
      rect(ctx, cL[0] - 3 * S, cL[1] - 1 * S, 6 * S, 3 * S, '#ffb0ba');
    } else {
      const g = pr(dir * 0.66, 0.83 + vibY, -0.83);
      rect(ctx, g[0] - 1, g[1] - 1, 2, 2, '#ff8c9b');
    }
  };
  drawTaillight(-1);
  drawTaillight(1);

  const crvB = pr(-0.56, 0.56 + vibY, -0.95);
  rect(ctx, crvB[0] - 5 * S, crvB[1], 10 * S, 1 * S, '#cbd4e6');
  rect(ctx, crvB[0] - 3 * S, crvB[1] + 1 * S, 2, 2, '#8d96ab');
  rect(ctx, crvB[0] + 2 * S, crvB[1] + 1 * S, 2, 2, '#8d96ab');

  // Arched CHROME GARNISH eyebrow + centered Honda 'H' emblem
  quad(ctx,
    pr(-0.39, 0.625 + vibY, -0.94),
    pr(0.39, 0.625 + vibY, -0.94),
    pr(0.40, 0.59 + vibY, -0.95),
    pr(-0.40, 0.59 + vibY, -0.95),
    '#ced8eb'
  );
  const cg0 = pr(-0.38, 0.625 + vibY, -0.95);
  const cgM = pr(0.00, 0.625 + vibY, -0.95);
  const cg1 = pr(0.38, 0.625 + vibY, -0.95);
  line(ctx, cg0[0], cg0[1], cgM[0], cgM[1], '#ffffff', 1 * S);
  line(ctx, cgM[0], cgM[1], cg1[0], cg1[1], '#ffffff', 1 * S);
  for (const dir of [-1, 1]) {
    const a0 = pr(dir * 0.39, 0.61 + vibY, -0.95);
    const a1 = pr(dir * 0.41, 0.54 + vibY, -0.96);
    line(ctx, a0[0], a0[1], a1[0], a1[1], '#bfc9de', 1 * S);
  }
  const hPos = pr(0, 0.625 + vibY, -0.955);
  rect(ctx, hPos[0] - 4 * S, hPos[1] - 3 * S, 8 * S, 6 * S, C_VOID);
  rect(ctx, hPos[0] - 3 * S, hPos[1] - 2 * S, 1 * S, 5 * S, '#edf2fc');
  rect(ctx, hPos[0] + 2 * S, hPos[1] - 2 * S, 1 * S, 5 * S, '#edf2fc');
  rect(ctx, hPos[0] - 2 * S, hPos[1], 4 * S, 1 * S, '#c8d2e6');

  // Curved recessed license plate well
  quad(ctx,
    pr(-0.38, 0.575 + vibY, -0.96),
    pr(0.38, 0.575 + vibY, -0.96),
    pr(0.36, 0.455 + vibY, -0.98),
    pr(-0.36, 0.455 + vibY, -0.98),
    C_VOID
  );

  // TRUE 3D-PROJECTED CURVED LICENSE PLATE (rotates, tilts, foreshortens & hugs tailgate!)
  const plateBox = drawCurvedLicensePlate(ctx, getLicensePlateCanvas(plateText), pr, vibY, {
    halfNx: 0.315,
    yTop: 0.562,
    yBot: 0.464,
    zTop: -0.972,
    zBot: -0.986,
    strips: 16,
  });
  const plMinX = plateBox.minX;
  const plMaxX = plateBox.maxX;
  const plMinY = plateBox.minY;
  const plMaxY = plateBox.maxY;

  // --- FULL GLOSSY PAINTED LOWER BUMPER SHELF (tucked rounded wrap-around corners!) ---
  poly(ctx, [
    pr(-0.88, 0.37 + vibY, -0.98),
    pr(0.00, 0.375 + vibY, -0.995),
    pr(0.88, 0.37 + vibY, -0.98),
    pr(0.94, 0.32 + vibY, -0.985),
    pr(0.92, 0.265 + vibY, -0.995),
    pr(0.00, 0.27 + vibY, -1.01),
    pr(-0.92, 0.265 + vibY, -0.995),
    pr(-0.94, 0.32 + vibY, -0.985),
  ], C_MID);
  const bsTop0 = pr(-0.86, 0.365 + vibY, -0.99);
  const bsTopM = pr(0.00, 0.37 + vibY, -1.00);
  const bsTop1 = pr(0.86, 0.365 + vibY, -0.99);
  line(ctx, bsTop0[0], bsTop0[1], bsTopM[0], bsTopM[1], C_SPEC, 1 * S);
  line(ctx, bsTopM[0], bsTopM[1], bsTop1[0], bsTop1[1], C_SPEC, 1 * S);
  const bsMid0 = pr(-0.91, 0.315 + vibY, -0.995);
  const bsMidM = pr(0.00, 0.315 + vibY, -1.005);
  const bsMid1 = pr(0.91, 0.315 + vibY, -0.995);
  line(ctx, bsMid0[0], bsMid0[1], bsMidM[0], bsMidM[1], C_REFL, 1 * S);
  line(ctx, bsMidM[0], bsMidM[1], bsMid1[0], bsMid1[1], C_REFL, 1 * S);

  // --- THICK ROUNDED MATTE-BLACK LOWER SUV CLADDING (tucked ±0.92 -> ±0.80!), REFLECTORS & DIFFUSER ---
  poly(ctx, [
    pr(-0.92, 0.265 + vibY, -0.995),
    pr(0.00, 0.27 + vibY, -1.005),
    pr(0.92, 0.265 + vibY, -0.995),
    pr(0.89, 0.205 + vibY, -0.99),
    pr(0.80, 0.16 + vibY, -0.99),
    pr(-0.80, 0.16 + vibY, -0.99),
    pr(-0.89, 0.205 + vibY, -0.99),
  ], C_CLAD);
  const bHi0 = pr(-0.88, 0.25 + vibY, -1.005);
  const bHiM = pr(0.00, 0.255 + vibY, -1.015);
  const bHi1 = pr(0.88, 0.25 + vibY, -1.005);
  line(ctx, bHi0[0], bHi0[1], bHiM[0], bHiM[1], C_CLAD_L, 1 * S);
  line(ctx, bHiM[0], bHiM[1], bHi1[0], bHi1[1], C_CLAD_L, 1 * S);

  for (const rs of [-1, 1]) {
    const r0 = pr(rs * 0.65, 0.28 + vibY, -1.005);
    const r1 = pr(rs * 0.86, 0.28 + vibY, -1.00);
    line(ctx, r0[0], r0[1], r1[0], r1[1], braking ? '#ff425b' : '#b82032', 2 * S);
  }

  quad(ctx,
    pr(-0.60, 0.22 + vibY, -1.00),
    pr(0.60, 0.22 + vibY, -1.00),
    pr(0.54, 0.165 + vibY, -0.995),
    pr(-0.54, 0.165 + vibY, -0.995),
    C_CLAD_D
  );
  for (const dx of [-0.40, -0.13, 0.13, 0.40]) {
    const d0 = pr(dx - 0.08, 0.21 + vibY, -1.01);
    const d1 = pr(dx + 0.08, 0.21 + vibY, -1.01);
    line(ctx, d0[0], d0[1], d1[0], d1[1], C_CLAD_L, 2 * S);
  }

  // Prominent round chrome-rimmed exhaust pipe tucked in lower right cutout!
  const ex = pr(0.60, 0.155 + (wheelPhase ? 0.008 : 0), -1.015);
  ellipse(ctx, ex[0], ex[1], 4.2 * S, 3.3 * S, '#444b5e');
  ellipse(ctx, ex[0], ex[1] - 0.4 * S, 3.3 * S, 2.5 * S, '#c4cede');
  ellipse(ctx, ex[0], ex[1] + 0.2 * S, 2.1 * S, 1.6 * S, '#0e1017');

  // Protect projected curved TULUPOFF license plate from grain & outline distortion!
  applyIllustratedPixelStyle(canvas, {
    outline: true,
    outlineColor: [27, 18, 28],
    grain: 4,
    maxY: baseY - S,
    excludeRects: [{
      x: Math.floor(plMinX) - 4,
      y: Math.floor(plMinY) - 4,
      w: Math.ceil(plMaxX - plMinX) + 8,
      h: Math.ceil(plMaxY - plMinY) + 8,
    }],
    warmRim: true,
    skipBrightRed: true,
    alphaThresh: 200,
  });

  return { canvas, w, h, exhaustPos: { x: ex[0], y: ex[1] } };
}

// Calibrated data-driven specs for 16-bit Nano Banana player car sprites.
// Every vehicle uses low level CR-V-matched chase-cam pose guides, un-mirrored plate quad,
// hill-crest roof reveal (pitchIndex > 0), brake-light bloom, and TRUE RIGHT-side exhaust!
const VEHICLE_PHOTO_SPECS = {
  nissan_teana_j32: {
    prefix: 'teana',
    aspectY: 1.11, // matches Camry XV50 executive sedan proportions
    // 4 verified Brilliant Silver (K23) Nano Banana sprites (s0=0°, s1=8.5°, s2=17°, s3=25.4°)
    files: ['./assets/teana_s0_pixel.png', './assets/teana_s1_pixel.png', './assets/teana_s2_pixel.png', './assets/teana_s3_pixel.png'],
    roofPalette: { outline: '#1b121c', base: '#6e7785', hi: '#9aa4b5', spec: '#d8e0ed', sunroof: '#181c24', hasRails: false },
    meta: [
      {
        // s0: 248x176 straight rear (DEPUTAT, V6 & right exhaust already baked in)
        plate: null,
        exhaustBaked: true,
        exhaustRight: { x: 209, y: 162 },
        exhaustMirrorRight: { x: 209, y: 162 },
        lights: [{ x: 24, y: 80, rx: 20, ry: 16 }, { x: 221, y: 79, rx: 20, ry: 16 }],
        centerBrake: { x: 124, y: 24 },
        roofSpan: { x0: 66, x1: 182, yTop: 6 },
      },
      {
        // s1: 264x176 slight right (~8.5 deg)
        plate: { tl: [78, 88], tr: [148, 88], bl: [78, 100], br: [148, 100] },
        exhaustBaked: false,
        exhaustRight: { x: 192, y: 152 },
        exhaustMirrorRight: { x: 38, y: 152 },
        lights: [{ x: 23, y: 83, rx: 18, ry: 16 }, { x: 205, y: 82, rx: 25, ry: 16 }],
        centerBrake: { x: 118, y: 24 },
        roofSpan: { x0: 74, x1: 198, yTop: 6 },
      },
      {
        // s2: 284x176 medium right turn (17 deg)
        plate: { tl: [69, 88], tr: [132, 88], bl: [69, 100], br: [132, 100] },
        exhaustBaked: false,
        exhaustRight: { x: 174, y: 151 },
        exhaustMirrorRight: { x: 36, y: 151 },
        lights: [{ x: 20, y: 82, rx: 14, ry: 15 }, { x: 193, y: 82, rx: 24, ry: 15 }],
        centerBrake: { x: 118, y: 24 },
        roofSpan: { x0: 82, x1: 204, yTop: 6 },
      },
      {
        // s3: 308x176 right turn (25.4 deg)
        plate: { tl: [52, 92], tr: [99, 92], bl: [51, 101], br: [99, 102] },
        exhaustBaked: false,
        exhaustRight: { x: 140, y: 150 },
        exhaustMirrorRight: { x: 30, y: 148 },
        lights: [{ x: 16, y: 85, rx: 10, ry: 14 }, { x: 147, y: 88, rx: 24, ry: 14 }],
        centerBrake: { x: 110, y: 40 },
        roofSpan: { x0: 78, x1: 214, yTop: 42 },
      },
    ],
  },
  camry_xv50_us: {
    prefix: 'camry',
    aspectY: 1.11, // restores true Camry XV50 sedan proportions (248 / (176 * 1.11) ≈ 1.27)
    files: ['./assets/camry_s0_pixel.png', './assets/camry_s1_pixel.png', './assets/camry_s2_pixel.png', './assets/camry_s3_pixel.png'],
    roofPalette: { outline: '#1b121c', base: '#3d434e', hi: '#5c6575', spec: '#a8b3c4', sunroof: '#1b222e', hasRails: false },
    meta: [
      {
        // s0: 248x176 straight rear (LEVIK & right exhaust already baked in)
        plate: null,
        exhaustBaked: true,
        exhaustRight: { x: 214, y: 159 },
        exhaustMirrorRight: { x: 214, y: 159 },
        lights: [{ x: 34, y: 78, rx: 28, ry: 12 }, { x: 214, y: 78, rx: 28, ry: 12 }],
        centerBrake: { x: 124, y: 54 },
        roofSpan: { x0: 66, x1: 182, yTop: 6 },
      },
      {
        // s1: 264x176 slight right (~8.5 deg)
        plate: { tl: [77, 87], tr: [146, 88], bl: [77, 98], br: [146, 99] },
        exhaustBaked: false,
        exhaustRight: { x: 186, y: 147 },
        exhaustMirrorRight: { x: 38, y: 147 },
        lights: [{ x: 28, y: 78, rx: 24, ry: 11 }, { x: 193, y: 80, rx: 28, ry: 12 }],
        centerBrake: { x: 122, y: 52 },
        roofSpan: { x0: 74, x1: 198, yTop: 6 },
      },
      {
        // s2: 284x176 medium right (~17 deg)
        plate: { tl: [64, 87], tr: [114, 87], bl: [64, 98], br: [114, 99] },
        exhaustBaked: false,
        exhaustRight: { x: 154, y: 148 },
        exhaustMirrorRight: { x: 34, y: 147 },
        lights: [{ x: 24, y: 78, rx: 20, ry: 11 }, { x: 164, y: 79, rx: 28, ry: 12 }],
        centerBrake: { x: 108, y: 49 },
        roofSpan: { x0: 74, x1: 204, yTop: 6 },
      },
      {
        // s3: 308x176 right turn (~25.4 deg)
        plate: { tl: [53, 81], tr: [92, 81], bl: [53, 92], br: [92, 92] },
        exhaustBaked: false,
        exhaustRight: { x: 132, y: 146 },
        exhaustMirrorRight: { x: 28, y: 144 },
        lights: [{ x: 20, y: 73, rx: 16, ry: 10 }, { x: 141, y: 72, rx: 26, ry: 12 }],
        centerBrake: { x: 96, y: 46 },
        roofSpan: { x0: 80, x1: 214, yTop: 6 },
      },
    ],
  },
  crv_re: {
    prefix: 'crv',
    aspectY: 1.16, // restores true tall Honda CR-V III SUV proportions (244 / (192 * 1.16) ≈ 1.09)
    // Uses 3 verified Deep Bronze Pearl Nano Banana sprites (s0=0°, s1=~16°, s2=~26°)
    files: ['./assets/crv_s0_pixel.png', './assets/crv_s1_pixel.png', './assets/crv_s2_pixel.png', './assets/crv_s2_pixel.png'],
    roofPalette: { outline: '#1b121c', base: '#4a291c', hi: '#73412d', spec: '#c28362', sunroof: null, hasRails: true },
    meta: [
      {
        // s0: 244x192 straight rear (TULUPOFF & right exhaust already baked in)
        plate: null,
        exhaustBaked: true,
        exhaustRight: { x: 199, y: 164 },
        exhaustMirrorRight: { x: 199, y: 164 },
        lights: [{ x: 26, y: 84, rx: 16, ry: 30 }, { x: 218, y: 84, rx: 16, ry: 30 }],
        centerBrake: { x: 122, y: 34 },
        roofSpan: { x0: 54, x1: 190, yTop: 22 },
      },
      {
        // s1: 274x192 medium right (~16 deg)
        plate: { tl: [74, 90], tr: [135, 90], bl: [74, 100], br: [135, 100] },
        exhaustBaked: false,
        exhaustRight: { x: 184, y: 158 },
        exhaustMirrorRight: { x: 38, y: 158 },
        lights: [{ x: 22, y: 84, rx: 14, ry: 30 }, { x: 202, y: 82, rx: 16, ry: 30 }],
        centerBrake: { x: 120, y: 32 },
        roofSpan: { x0: 66, x1: 204, yTop: 20 },
      },
      {
        // s2: 304x192 right turn (~26 deg)
        plate: { tl: [61, 91], tr: [116, 91], bl: [61, 102], br: [116, 102] },
        exhaustBaked: false,
        exhaustRight: { x: 158, y: 159 },
        exhaustMirrorRight: { x: 36, y: 158 },
        lights: [{ x: 20, y: 82, rx: 12, ry: 28 }, { x: 174, y: 80, rx: 16, ry: 30 }],
        centerBrake: { x: 108, y: 34 },
        roofSpan: { x0: 76, x1: 214, yTop: 22 },
      },
      {
        // s3 maps smoothly to crv_s2_pixel.png until a 4th dedicated sprite is added
        plate: { tl: [61, 91], tr: [116, 91], bl: [61, 102], br: [116, 102] },
        exhaustBaked: false,
        exhaustRight: { x: 158, y: 159 },
        exhaustMirrorRight: { x: 36, y: 158 },
        lights: [{ x: 20, y: 82, rx: 12, ry: 28 }, { x: 174, y: 80, rx: 16, ry: 30 }],
        centerBrake: { x: 108, y: 34 },
        roofSpan: { x0: 76, x1: 214, yTop: 22 },
      },
    ],
  },
  skoda_yeti_5l: {
    prefix: 'yeti',
    aspectY: 1.14,
    files: ['./assets/yeti_s0_pixel.png', './assets/yeti_s1_pixel.png', './assets/yeti_s2_pixel.png', './assets/yeti_s3_pixel.png'],
    roofPalette: { outline: '#1b121c', base: '#1e4268', hi: '#32679c', spec: '#7db4e8', sunroof: null, hasRails: true },
    meta: [
      {
        // s0: 244x192 straight rear (K.Bear & twin left chrome exhaust baked in)
        plate: null,
        exhaustBaked: true,
        exhaustRight: { x: 63, y: 165 },
        exhaustMirrorRight: { x: 63, y: 165 },
        lights: [{ x: 24, y: 87, rx: 14, ry: 16 }, { x: 219, y: 87, rx: 14, ry: 16 }],
        centerBrake: { x: 122, y: 26 },
        roofSpan: { x0: 44, x1: 199, yTop: 19 },
      },
      {
        // s1: 262x192 subtle right turn (~10 deg); left-side exhaust mirrored safely via right bumper offset
        plate: { tl: [58, 99], tr: [111, 99], bl: [58, 109], br: [111, 109] },
        exhaustBaked: false,
        exhaustRight: { x: 46, y: 162 },
        exhaustMirrorRight: { x: 124, y: 162 },
        lights: [{ x: 14, y: 87, rx: 9, ry: 15 }, { x: 166, y: 86, rx: 14, ry: 16 }],
        centerBrake: { x: 91, y: 26 },
        roofSpan: { x0: 37, x1: 188, yTop: 19 },
      },
      {
        // s2: 284x192 medium right turn (~18 deg)
        plate: { tl: [55, 100], tr: [108, 100], bl: [55, 109], br: [108, 109] },
        exhaustBaked: false,
        exhaustRight: { x: 44, y: 162 },
        exhaustMirrorRight: { x: 120, y: 162 },
        lights: [{ x: 13, y: 85, rx: 8, ry: 14 }, { x: 163, y: 85, rx: 15, ry: 16 }],
        centerBrake: { x: 88, y: 25 },
        roofSpan: { x0: 39, x1: 194, yTop: 18 },
      },
      {
        // s3: 310x192 wide right turn (~26 deg)
        plate: { tl: [51, 100], tr: [103, 100], bl: [51, 109], br: [103, 109] },
        exhaustBaked: false,
        exhaustRight: { x: 40, y: 161 },
        exhaustMirrorRight: { x: 114, y: 161 },
        lights: [{ x: 12, y: 86, rx: 8, ry: 14 }, { x: 158, y: 84, rx: 15, ry: 16 }],
        centerBrake: { x: 87, y: 25 },
        roofSpan: { x0: 41, x1: 201, yTop: 17 },
      },
    ],
  },
};

function drawHillRoofReveal(ctx, spec, meta, mapPt, absS, mirror, pitchIndex) {
  if (pitchIndex <= 0 || !meta.roofSpan || !spec.roofPalette) return;
  const pal = spec.roofPalette;
  const rise = pitchIndex >= 2 ? 12 : 6;
  const p0 = mapPt(meta.roofSpan.x0, meta.roofSpan.yTop + 2);
  const p1 = mapPt(meta.roofSpan.x1, meta.roofSpan.yTop + 2);
  const xL = Math.min(p0[0], p1[0]);
  const xR = Math.max(p0[0], p1[0]);
  const yB = p0[1] + 2;
  const width = Math.max(40, xR - xL);
  const dir = mirror ? -1 : 1;
  const leadShift = dir * absS * (pitchIndex >= 2 ? 9 : 4);
  const inset = Math.max(6, width * 0.12);
  const tL = xL + inset + leadShift;
  const tR = xR - inset + leadShift;
  const tY = yB - rise;

  // Crisp dark warm-ink silhouette frame behind the main sprite roofline
  poly(ctx, [
    [xL - 1, yB + 4],
    [tL - 2, tY - 1],
    [(tL + tR) / 2, tY - 3],
    [tR + 2, tY - 1],
    [xR + 1, yB + 4],
  ], pal.outline);

  // Glossy curved metallic roof panel
  poly(ctx, [
    [xL, yB + 4],
    [tL, tY],
    [(tL + tR) / 2, tY - 2],
    [tR, tY],
    [xR, yB + 4],
  ], pal.base);

  // Sunlit forward crown & sky reflection streak
  poly(ctx, [
    [xL + 5, yB + 2],
    [tL + 4, tY + 1],
    [(tL + tR) / 2, tY - 1],
    [tR - 4, tY + 1],
    [xR - 5, yB + 2],
  ], pal.hi);
  line(ctx, tL + 8, tY + 1.5, tR - 8, tY + 1.5, pal.spec, 1.5);

  // Optional subtle sunroof inset (Camry) or black roof rails (CR-V)
  if (pal.sunroof && tR - tL > 42) {
    const sw = (tR - tL) * 0.56;
    const sx = (tL + tR - sw) / 2;
    rect(ctx, sx, tY + 1, sw, Math.max(2, rise * 0.34), pal.sunroof);
  }
  if (pal.hasRails) {
    line(ctx, xL + 4, yB + 2, tL + 4, tY + 1, '#1a1a20', 3);
    line(ctx, xR - 4, yB + 2, tR - 4, tY + 1, '#1a1a20', 3);
  }
}

function stampPlateQuad(ctx, plateCanvas, tl, tr, bl) {
  const baseW = Math.max(2, Math.hypot(tr[0] - tl[0], tr[1] - tl[1]));
  const dh = Math.max(2, Math.hypot(bl[0] - tl[0], bl[1] - tl[1]));
  const a = (tr[0] - tl[0]) / baseW;
  const b = (tr[1] - tl[1]) / baseW;
  const c = (bl[0] - tl[0]) / dh;
  const d = (bl[1] - tl[1]) / dh;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.transform(a, b, c, d, tl[0], tl[1]);
  ctx.drawImage(plateCanvas, 0, 0, plateCanvas.width, plateCanvas.height, 0, 0, baseW, dh);
  ctx.restore();
}

function composeVehiclePhotoFrame(spec, frames, steerIndex, braking, wheelPhase, pitchIndex, plateText) {
  const absS = Math.min(3, Math.abs(Math.round(steerIndex)));
  const src = frames && frames[absS];
  if (!src || !src.canvas || !src.loaded) return null;

  const meta = spec.meta[absS];
  const mirror = steerIndex < 0;
  const W = 340;
  const H = 248;
  const cx = W / 2;
  const baseY = 236;
  const { canvas, ctx } = makeCanvas(W, H);

  const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));
  // Cohesive whole-car perspective pitch (zero detached rising roof cap!)
  const pitchScaleY = pt > 0 ? (1 - pt * 0.018) : pt < 0 ? (1 + Math.abs(pt) * 0.012) : 1.0;
  const totalScaleY = (spec.aspectY || 1.0) * pitchScaleY;
  const pitchShiftY = pt > 0 ? Math.round(pt * 1.5) : Math.round(pt * 1.0);
  const vibY = wheelPhase ? -1.5 : 0;
  const drawW = src.w;
  const drawH = Math.round(src.h * totalScaleY);
  const drawX = Math.round(cx - drawW / 2);
  const drawY = Math.round(baseY - drawH + vibY + pitchShiftY);

  // Map pixel coordinate from source sprite -> final composed canvas (accounts for mirror, aspectY & pitch!)
  const mapPt = (sx, sy) => {
    const mx = mirror ? src.w - sx : sx;
    return [cx - drawW / 2 + mx, drawY + sy * totalScaleY];
  };

  // Clean tire-anchored ground shadow tucked neatly under angled stance
  const shY = absS >= 2 ? baseY - 5 : baseY - 2;
  const shRx = absS >= 2 ? drawW * 0.36 : drawW * 0.44;
  ellipse(ctx, cx, shY, shRx, 6, 'rgba(6, 7, 14, 0.48)');

  // Draw Nano Banana car sprite (mirror horizontally for left turns -1..-3)
  ctx.imageSmoothingEnabled = false;
  if (mirror) {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(src.canvas, -drawW / 2, drawY, drawW, drawH);
    ctx.restore();
  } else {
    ctx.drawImage(src.canvas, drawX, drawY, drawW, drawH);
  }

  // Un-mirrored crisp license plate overlay on angled views (reads left-to-right BOTH ways!)
  if (meta.plate) {
    const plCanvas = getLicensePlateCanvas(plateText);
    const pTL = mapPt(meta.plate.tl[0], meta.plate.tl[1]);
    const pTR = mapPt(meta.plate.tr[0], meta.plate.tr[1]);
    const pBL = mapPt(meta.plate.bl[0], meta.plate.bl[1]);
    const pBR = mapPt(meta.plate.br[0], meta.plate.br[1]);
    if (mirror) {
      stampPlateQuad(ctx, plCanvas, pTR, pTL, pBR);
    } else {
      stampPlateQuad(ctx, plCanvas, pTL, pTR, pBL);
    }
  }

  // Vivid ruby-red brake-light bloom when braking
  if (braking) {
    for (const l of meta.lights) {
      const lp = mapPt(l.x, l.y);
      ellipse(ctx, lp[0], lp[1], l.rx, l.ry, 'rgba(255, 28, 56, 0.36)');
      ellipse(ctx, lp[0], lp[1], l.rx * 0.52, l.ry * 0.42, 'rgba(255, 165, 178, 0.65)');
    }
    if (meta.centerBrake) {
      const cb = mapPt(meta.centerBrake.x, meta.centerBrake.y);
      ellipse(ctx, cb[0], cb[1], 14, 4, 'rgba(255, 32, 64, 0.34)');
      rect(ctx, cb[0] - 8, cb[1] - 1, 16, 2, '#ffb5c0');
    }
  }

  // TRUE RIGHT-SIDE chrome exhaust pipe (NEVER flips to the left side when turning left!)
  const exSrc = mirror ? meta.exhaustMirrorRight : meta.exhaustRight;
  const exMapped = mapPt(exSrc.x, exSrc.y);
  if (!meta.exhaustBaked) {
    ellipse(ctx, exMapped[0], exMapped[1], 8.2, 6.0, '#181a22');
    ellipse(ctx, exMapped[0], exMapped[1] - 0.5, 6.8, 4.9, '#aeb9cc');
    ellipse(ctx, exMapped[0], exMapped[1] + 0.4, 4.6, 3.3, '#0d0f14');
    rect(ctx, Math.round(exMapped[0] - 3), Math.round(exMapped[1] - 4.5), 6, 1, '#e6edf7');
  }

  return { canvas, w: W, h: H, exhaustPos: { x: exMapped[0], y: exMapped[1] } };
}

// ------------------------------------------------------------
// PLAYER CAR: 7th-gen Toyota Camry XV50 US-spec SE (2012-2014)
// Magnetic Gray Metallic (1G3) — Wide, Low 3-Box Sedan HD Pixel-Art (336x224)
// Real proportions: 1825mm W x 1470mm H x 4805mm L (W/H ≈ 1.24)
// Details matched directly to user reference photos:
//  - Body-colored SE trunk lip spoiler, NO chrome trunk bar
//  - US-spec horizontal wedge taillights: red top eyebrow + dark smoked upper-inner
//    strip + bright ruby-red lower & outer L-boomerang wrap
//  - V-tapered trapezoidal recessed license well with curved LEVIK plate
//  - Smooth full body-colored rear bumper + subtle dark lower valence + single right exhaust
//  - 3/4 view: triangular rear quarter window, thin chrome lower beltline, dark rain visors,
//    body-colored door handles, SE rocker skirt, and 6-spoke silver 17" alloy wheels
// ------------------------------------------------------------
function drawToyotaCamryXV50(steerIndex, braking, wheelPhase = 0, pitchIndex = 0, plateText = 'LEVIK') {
  const S = 2; // 720p HD double resolution (336x224)
  const { canvas, ctx, w, h } = makeCanvas(168 * S, 112 * S);
  const cx = 84 * S;
  const baseY = 99 * S;

  const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));
  const yaw = steerIndex * 0.148;
  const roll = -steerIndex * 0.009;
  const pitchRad = [0.052, 0.026, 0.0, -0.026, -0.052][pt + 2];
  const camY = [1.14, 1.18, 1.22, 1.26, 1.30][pt + 2];
  const p = makeCarProjector(cx, baseY, 39 * S, 56 * S, 104 * S, yaw, roll, 5.8, camY, pitchRad);

  // Smooth convex plan-view rear wrap (center proud, outer bumper corners tuck into flanks)
  const rearZ = (nx, baseZ) => baseZ + 0.105 * nx * nx;
  const pr = (nx, ny, baseZ) => p(nx, ny, rearZ(nx, baseZ));

  // 7-stop glossy Magnetic Gray Metallic (1G3) palette
  const C_VOID   = '#111317';
  const C_DEEP   = '#20242b';
  const C_DARK   = '#30353e';
  const C_MID    = '#454c57';
  const C_HI     = '#636c7a';
  const C_REFL   = '#9aa4b5';
  const C_SPEC   = '#d8e0ed';
  const C_DIFF   = '#16181e';
  const C_CHROME = '#d2dae8';
  const C_VISOR  = '#14171f';

  const vibY = wheelPhase ? 0.006 : 0;
  const showFlank = steerIndex !== 0;
  const flankSide = steerIndex > 0 ? 1 : -1;

  // --- 0. CLEAN GROUND CONTACT SHADOW ---
  poly(ctx, [
    p(-0.92, 0.0, -0.84),
    p(0.92, 0.0, -0.84),
    p(0.95, 0.0, 0.88),
    p(-0.95, 0.0, 0.88),
  ], 'rgba(6,7,12,0.54)');

  // --- 1. LOW-CLEARANCE REAR TIRES & UNDERBODY ---
  const drawRearTire = (txSide) => {
    const xOut = txSide * 0.88;
    const xIn = txSide * 0.64;
    poly(ctx, [
      p(xIn + txSide * 0.02, 0.21, -0.78),
      p(xOut - txSide * 0.02, 0.21, -0.78),
      p(xOut, 0.17, -0.78),
      p(xOut, 0.025, -0.78),
      p(xOut - txSide * 0.02, 0.0, -0.78),
      p(xIn + txSide * 0.02, 0.0, -0.78),
      p(xIn, 0.025, -0.78),
      p(xIn, 0.17, -0.78),
    ], '#0b0c11');
    quad(ctx,
      p(xIn + txSide * 0.03, 0.19, -0.80),
      p(xOut - txSide * 0.03, 0.19, -0.80),
      p(xOut - txSide * 0.03, 0.015, -0.80),
      p(xIn + txSide * 0.03, 0.015, -0.80),
      '#181a22'
    );
    for (const gx of [0.70, 0.76, 0.82]) {
      const a = p(txSide * gx, 0.18, -0.81);
      const b = p(txSide * gx, 0.02, -0.81);
      line(ctx, a[0], a[1], b[0], b[1], '#0d0e14', 1 * S);
    }
    const off = wheelPhase ? 0.025 : 0;
    for (let ty = 0.03 + off; ty < 0.18; ty += 0.05) {
      const a = p(xIn + txSide * 0.03, ty, -0.81);
      const b = p(xOut - txSide * 0.03, ty, -0.81);
      line(ctx, a[0], a[1], b[0], b[1], '#101118', 1 * S);
    }
  };
  if (!showFlank || flankSide !== -1 || Math.abs(steerIndex) < 2) drawRearTire(-1);
  if (!showFlank || flankSide !== 1 || Math.abs(steerIndex) < 2) drawRearTire(1);

  const ua0 = p(-0.62, 0.108, -0.76);
  const ua1 = p(0.62, 0.108, -0.76);
  line(ctx, ua0[0], ua0[1], ua1[0], ua1[1], '#0e1015', 2 * S);

  // --- 2. LONG SEDAN HOOD, RAKED WINDSHIELD & NOSE ---
  poly(ctx, [
    p(-0.88, 0.58 + vibY, 0.28),
    p(0.88, 0.58 + vibY, 0.28),
    p(0.68, 0.90 + vibY, -0.02),
    p(0.36, 0.935 + vibY, -0.02),
    p(0.00, 0.945 + vibY, -0.02),
    p(-0.36, 0.935 + vibY, -0.02),
    p(-0.68, 0.90 + vibY, -0.02),
  ], C_VOID);
  poly(ctx, [
    p(-0.81, 0.59 + vibY, 0.28),
    p(0.81, 0.59 + vibY, 0.28),
    p(0.62, 0.885 + vibY, 0.00),
    p(0.00, 0.925 + vibY, 0.00),
    p(-0.62, 0.885 + vibY, 0.00),
  ], '#263347');
  poly(ctx, [
    p(-0.46, 0.60 + vibY, 0.28),
    p(0.18, 0.60 + vibY, 0.28),
    p(0.05, 0.90 + vibY, 0.01),
    p(-0.38, 0.88 + vibY, 0.01),
  ], '#5b6f91');

  poly(ctx, [
    p(-0.94, 0.58 + vibY, 0.28),
    p(0.94, 0.58 + vibY, 0.28),
    p(0.92, 0.53 + vibY, 0.66),
    p(0.85, 0.48 + vibY, 0.92),
    p(0.66, 0.45 + vibY, 1.00),
    p(0.00, 0.44 + vibY, 1.02),
    p(-0.66, 0.45 + vibY, 1.00),
    p(-0.85, 0.48 + vibY, 0.92),
    p(-0.92, 0.53 + vibY, 0.66),
  ], C_MID);
  poly(ctx, [
    p(-0.58, 0.585 + vibY, 0.30),
    p(0.58, 0.585 + vibY, 0.30),
    p(0.52, 0.52 + vibY, 0.78),
    p(0.36, 0.47 + vibY, 0.98),
    p(-0.36, 0.47 + vibY, 0.98),
    p(-0.52, 0.52 + vibY, 0.78),
  ], C_HI);
  const hReflL = p(-0.44, 0.545 + vibY, 0.60);
  const hReflR = p(0.44, 0.545 + vibY, 0.60);
  line(ctx, hReflL[0], hReflL[1], hReflR[0], hReflR[1], C_REFL, 1 * S);
  const hSpecL = p(-0.28, 0.568 + vibY, 0.44);
  const hSpecR = p(0.28, 0.568 + vibY, 0.44);
  line(ctx, hSpecL[0], hSpecL[1], hSpecR[0], hSpecR[1], C_SPEC, 1 * S);

  poly(ctx, [
    p(-0.84, 0.47 + vibY, 0.92),
    p(0.84, 0.47 + vibY, 0.92),
    p(0.74, 0.44 + vibY, 1.00),
    p(0.66, 0.14 + vibY, 1.00),
    p(-0.66, 0.14 + vibY, 1.00),
    p(-0.74, 0.44 + vibY, 1.00),
  ], C_DARK);

  // --- 3. SIDE FLANK (TRUE 3-BOX SEDAN + SE SKIRT + 6-SPOKE WHEELS + CHROME BELTLINE) ---
  if (showFlank) {
    const s = flankSide;
    const wScale = Math.min(1, Math.abs(steerIndex) / 3);
    const zCornerTop = rearZ(0.84, -0.90);
    const zCornerMid = rearZ(0.95, -0.95);
    const zCornerLow = rearZ(0.88, -0.975);

    // Painted full side body with distinct flat rear quarter deckline (seamless tone matching rear bumper!)
    poly(ctx, [
      p(s * 0.84, 0.66 + vibY, zCornerTop),
      p(s * 0.93, 0.645 + vibY, -0.66),
      p(s * 0.95, 0.625 + vibY, -0.20),
      p(s * 0.94, 0.585 + vibY, 0.28),
      p(s * 0.92, 0.535 + vibY, 0.72),
      p(s * 0.87, 0.48 + vibY, 0.94),
      p(s * 0.84, 0.145 + vibY, 0.96),
      p(s * 0.95, 0.115 + vibY, 0.84),
      p(s * 0.88, 0.115 + vibY, zCornerLow),
      p(s * 0.95, 0.37 + vibY, zCornerMid),
    ], C_DARK);

    // Upper sunlit flank band (blends smoothly into rounded rear bumper shelf)
    poly(ctx, [
      p(s * 0.88, 0.645 + vibY, zCornerTop + 0.02),
      p(s * 0.945, 0.62 + vibY, -0.18),
      p(s * 0.94, 0.575 + vibY, 0.30),
      p(s * 0.925, 0.52 + vibY, 0.70),
      p(s * 0.94, 0.44 + vibY, 0.72),
      p(s * 0.955, 0.37 + vibY, -0.20),
      p(s * 0.95, 0.39 + vibY, zCornerMid + 0.02),
    ], C_MID);

    // Crisp Magnetic Gray sky highlight along shoulder line
    const sh0 = p(s * 0.91, 0.63 + vibY, zCornerTop + 0.03);
    const sh1 = p(s * 0.95, 0.595 + vibY, -0.12);
    const sh2 = p(s * 0.94, 0.555 + vibY, 0.34);
    const sh3 = p(s * 0.915, 0.505 + vibY, 0.78);
    line(ctx, sh0[0], sh0[1], sh1[0], sh1[1], C_REFL, 1 * S);
    line(ctx, sh1[0], sh1[1], sh2[0], sh2[1], C_REFL, 1 * S);
    line(ctx, sh2[0], sh2[1], sh3[0], sh3[1], C_HI, 1 * S);

    // Signature crisp door-handle character crease flowing into taillight corner
    const cr0 = p(s * 0.935, 0.56 + vibY, -0.86);
    const cr1 = p(s * 0.955, 0.515 + vibY, 0.22);
    const cr2 = p(s * 0.925, 0.475 + vibY, 0.72);
    line(ctx, cr0[0], cr0[1], cr1[0], cr1[1], C_HI, 1 * S);
    line(ctx, cr1[0], cr1[1], cr2[0], cr2[1], C_HI, 1 * S);

    // Glossy side-door sky/asphalt reflection ribbon (softer tone so side matches rear bumper!)
    quad(ctx,
      p(s * 0.95, 0.39 + vibY, zCornerMid + 0.03),
      p(s * 0.955, 0.37 + vibY, 0.78),
      p(s * 0.95, 0.25 + vibY, 0.80),
      p(s * 0.925, 0.25 + vibY, zCornerLow),
      C_DEEP
    );
    const bRef0 = p(s * 0.93, 0.24 + vibY, zCornerLow + 0.02);
    const bRef1 = p(s * 0.952, 0.235 + vibY, 0.76);
    line(ctx, bRef0[0], bRef0[1], bRef1[0], bRef1[1], C_REFL, 1 * S);

    // Smooth rounded front bumper cap tucking cleanly in front of front wheel
    poly(ctx, [
      p(s * 0.93, 0.52 + vibY, 0.72),
      p(s * 0.87, 0.48 + vibY, 0.94),
      p(s * 0.84, 0.145 + vibY, 0.96),
      p(s * 0.94, 0.165 + vibY, 0.80),
    ], C_DARK);

    // Body-colored sculpted SE lower rocker skirt (NO black SUV cladding!)
    quad(ctx,
      p(s * 0.92, 0.18 + vibY, zCornerLow + 0.02),
      p(s * 0.955, 0.18 + vibY, 0.82),
      p(s * 0.95, 0.115 + vibY, 0.82),
      p(s * 0.88, 0.115 + vibY, zCornerLow),
      C_DARK
    );
    const sk0 = p(s * 0.92, 0.182 + vibY, zCornerLow + 0.03);
    const sk1 = p(s * 0.955, 0.182 + vibY, 0.80);
    line(ctx, sk0[0], sk0[1], sk1[0], sk1[1], C_REFL, 1 * S);

    // Front wrap-around headlamp corner visible in 3/4 turn
    poly(ctx, [
      p(s * 0.91, 0.51 + vibY, 0.68),
      p(s * 0.86, 0.48 + vibY, 0.92),
      p(s * 0.72, 0.445 + vibY, 1.00),
      p(s * 0.78, 0.395 + vibY, 0.97),
      p(s * 0.90, 0.43 + vibY, 0.80),
    ], '#d5e0f0');

    // Deep wheel wells & OEM 17" 6-SPOKE silver Camry SE alloy wheels!
    const fCenter = p(s * 0.945, 0.175, 0.59);
    const rCenter = p(s * 0.945, 0.175, -0.56);
    const rRx = (2.2 + wScale * 8.6) * S;
    const rRy = 10.6 * S;
    const fRx = (1.6 + wScale * 6.4) * S;
    const fRy = 8.6 * S;
    ellipse(ctx, fCenter[0] - s * 0.6 * S, fCenter[1] - 1.9 * S, fRx + 2.6 * S, fRy + 2.6 * S, '#12141a');
    ellipse(ctx, rCenter[0] - s * 0.6 * S, rCenter[1] - 1.9 * S, rRx + 2.6 * S, rRy + 2.6 * S, '#12141a');
    drawAlloyWheelOval(ctx, fCenter[0], fCenter[1], fRx, fRy, wheelPhase, '#adb7c8', '#0e0f14', 6);
    drawAlloyWheelOval(ctx, rCenter[0], rCenter[1], rRx, rRy, wheelPhase, '#bcc5d4', '#0e0f14', 6);

    // Sleek dark-tinted sedan greenhouse w/ ACUTE TRIANGULAR rear quarter glass!
    const winBeltRear = p(s * 0.905, 0.648 + vibY, -0.66);
    const winBeltQtr  = p(s * 0.915, 0.638 + vibY, -0.44);
    const winBeltMid  = p(s * 0.922, 0.625 + vibY, -0.06);
    const winBeltFrt  = p(s * 0.918, 0.598 + vibY, 0.28);
    const winTopRear  = p(s * 0.72, 0.905 + vibY, -0.38);
    const winTopMid   = p(s * 0.715, 0.922 + vibY, -0.06);
    const winTopFrt   = p(s * 0.725, 0.905 + vibY, 0.02);

    // Painted thick C-pillar separating rear glass from side window arch
    poly(ctx, [
      p(s * 0.88, 0.655 + vibY, -0.78),
      p(s * 0.92, 0.645 + vibY, -0.62),
      p(s * 0.735, 0.915 + vibY, -0.36),
      p(s * 0.68, 0.925 + vibY, -0.44),
    ], C_MID);

    // Outer dark window frame + tinted glass
    poly(ctx, [winBeltRear, winTopRear, winTopMid, winTopFrt, winBeltFrt, winBeltMid, winBeltQtr], '#101218');
    poly(ctx, [
      p(s * 0.895, 0.655 + vibY, -0.62),
      p(s * 0.735, 0.895 + vibY, -0.37),
      p(s * 0.73, 0.908 + vibY, -0.06),
      p(s * 0.738, 0.895 + vibY, 0.01),
      p(s * 0.908, 0.608 + vibY, 0.26),
      p(s * 0.912, 0.632 + vibY, -0.06),
      p(s * 0.908, 0.645 + vibY, -0.44),
    ], '#171e2b');
    // Subtle lighter tint on front door glass & diagonal sky sheen
    quad(ctx,
      p(s * 0.735, 0.90 + vibY, -0.04),
      p(s * 0.74, 0.89 + vibY, 0.01),
      p(s * 0.905, 0.61 + vibY, 0.25),
      p(s * 0.91, 0.63 + vibY, -0.04),
      '#243045'
    );
    const sg0 = p(s * 0.755, 0.87 + vibY, -0.14);
    const sg1 = p(s * 0.88, 0.64 + vibY, 0.06);
    line(ctx, sg0[0], sg0[1], sg1[0], sg1[1], '#566b8c', 1.5 * S);

    // B-pillar & rear-door quarter glass divider (creates sharp triangular quarter window!)
    const bp0 = p(s * 0.73, 0.91 + vibY, -0.06);
    const bp1 = p(s * 0.915, 0.63 + vibY, -0.06);
    line(ctx, bp0[0], bp0[1], bp1[0], bp1[1], '#0e1015', 2 * S);
    const qp0 = p(s * 0.745, 0.88 + vibY, -0.40);
    const qp1 = p(s * 0.908, 0.642 + vibY, -0.44);
    line(ctx, qp0[0], qp0[1], qp1[0], qp1[1], '#0e1015', 1.5 * S);

    // Door panel shutlines
    for (const dz of [-0.44, -0.06, 0.28]) {
      const ds0 = p(s * 0.945, dz < -0.2 ? 0.625 : 0.595, dz);
      const ds1 = p(s * 0.945, dz < -0.2 ? 0.26 : 0.19, dz);
      line(ctx, ds0[0], ds0[1], ds1[0], ds1[1], C_VOID, 1 * S);
    }

    // Dark glossy rain visors (ветровики) along upper window arch (photo #2!)
    line(ctx, winTopRear[0], winTopRear[1], winTopMid[0], winTopMid[1], C_VISOR, 2 * S);
    line(ctx, winTopMid[0], winTopMid[1], winTopFrt[0], winTopFrt[1], C_VISOR, 2 * S);
    line(ctx, winTopFrt[0], winTopFrt[1], winBeltFrt[0], winBeltFrt[1], C_VISOR, 1.5 * S);

    // Signature thin CHROME lower window beltline running up to sharp quarter-glass tip!
    line(ctx, winBeltRear[0], winBeltRear[1], winBeltQtr[0], winBeltQtr[1], C_CHROME, 1 * S);
    line(ctx, winBeltQtr[0], winBeltQtr[1], winBeltMid[0], winBeltMid[1], C_CHROME, 1 * S);
    line(ctx, winBeltMid[0], winBeltMid[1], winBeltFrt[0], winBeltFrt[1], C_CHROME, 1 * S);

    // Body-colored door handles (NOT chrome on Magnetic Gray SE!)
    const dhRear = p(s * 0.955, 0.525 + vibY, -0.22);
    const dhFront = p(s * 0.955, 0.51 + vibY, 0.18);
    rect(ctx, dhRear[0] - 1.5 * S, dhRear[1], 3.5 * S, 1.8 * S, C_VOID);
    rect(ctx, dhRear[0] - 1.2 * S, dhRear[1] + 0.3 * S, 3 * S, 1.1 * S, C_HI);
    rect(ctx, dhFront[0] - 1.5 * S, dhFront[1], 3.5 * S, 1.8 * S, C_VOID);
    rect(ctx, dhFront[0] - 1.2 * S, dhFront[1] + 0.3 * S, 3 * S, 1.1 * S, C_HI);

    // Side fuel door on left flank
    if (s < 0) {
      const ff = p(s * 0.945, 0.52 + vibY, -0.68);
      ellipse(ctx, ff[0], ff[1], 1.6 * S, 2.0 * S, C_VOID);
    }

    // Sculpted body-colored side mirror
    const mrArm = p(s * 0.93, 0.605 + vibY, 0.25);
    const mr = p(s * 1.07, 0.595 + vibY, 0.23);
    line(ctx, mrArm[0], mrArm[1], mr[0], mr[1], '#14161d', 2 * S);
    ellipse(ctx, mr[0], mr[1] - 0.5 * S, 3.8 * S, 2.6 * S, C_DARK);
    ellipse(ctx, mr[0] + s * 0.4 * S, mr[1] - 1.3 * S, 2.2 * S, 1.1 * S, C_REFL);
  }

  // --- 4. SHORT DOMED SEDAN ROOF ---
  const rBL = pr(-0.62, 0.93 + vibY, -0.38);
  const rBR = pr(0.62, 0.93 + vibY, -0.38);
  const rFL = p(-0.65, 0.94 + vibY, -0.02);
  const rFR = p(0.65, 0.94 + vibY, -0.02);
  if (pt >= 0 || rFL[1] < rBL[1]) {
    poly(ctx, [
      rBL,
      pr(-0.36, 0.968 + vibY, -0.38),
      pr(0.00, 0.98 + vibY, -0.38),
      pr(0.36, 0.968 + vibY, -0.38),
      rBR,
      rFR,
      p(0.38, 0.97 + vibY, -0.02),
      p(0.00, 0.982 + vibY, -0.02),
      p(-0.38, 0.97 + vibY, -0.02),
      rFL,
    ], C_MID);
    quad(ctx,
      pr(-0.50, 0.95 + vibY, -0.34),
      pr(0.50, 0.95 + vibY, -0.34),
      p(0.52, 0.958 + vibY, -0.06),
      p(-0.52, 0.958 + vibY, -0.06),
      C_HI
    );
    const rf0 = pr(-0.38, 0.962 + vibY, -0.24);
    const rf1 = pr(0.38, 0.962 + vibY, -0.24);
    line(ctx, rf0[0], rf0[1], rf1[0], rf1[1], C_REFL, 1 * S);
  }

  // --- 5. WIDE RAKED REAR WINDSHIELD (tapered sedan glass, subtle sky clouds) ---
  // Painted roof-to-glass border surround
  poly(ctx, [
    pr(-0.63, 0.93 + vibY, -0.38),
    pr(-0.36, 0.968 + vibY, -0.38),
    pr(0.00, 0.98 + vibY, -0.38),
    pr(0.36, 0.968 + vibY, -0.38),
    pr(0.63, 0.93 + vibY, -0.38),
    pr(0.76, 0.78 + vibY, -0.58),
    pr(0.84, 0.675 + vibY, -0.76),
    pr(-0.84, 0.675 + vibY, -0.76),
    pr(-0.76, 0.78 + vibY, -0.58),
  ], C_DEEP);

  poly(ctx, [
    pr(-0.55, 0.915 + vibY, -0.40),
    pr(0.00, 0.958 + vibY, -0.40),
    pr(0.55, 0.915 + vibY, -0.40),
    pr(0.68, 0.79 + vibY, -0.58),
    pr(0.76, 0.688 + vibY, -0.74),
    pr(0.00, 0.675 + vibY, -0.76),
    pr(-0.76, 0.688 + vibY, -0.74),
    pr(-0.68, 0.79 + vibY, -0.58),
  ], '#10141d');
  poly(ctx, [
    pr(-0.50, 0.895 + vibY, -0.42),
    pr(0.00, 0.935 + vibY, -0.42),
    pr(0.50, 0.895 + vibY, -0.42),
    pr(0.63, 0.785 + vibY, -0.59),
    pr(0.70, 0.70 + vibY, -0.74),
    pr(0.00, 0.688 + vibY, -0.76),
    pr(-0.70, 0.70 + vibY, -0.74),
    pr(-0.63, 0.785 + vibY, -0.59),
  ], '#232e3f');
  // Sky & cloud sheen streaks across wide raked glass
  poly(ctx, [
    pr(-0.42, 0.89 + vibY, -0.44),
    pr(0.32, 0.90 + vibY, -0.44),
    pr(0.14, 0.71 + vibY, -0.73),
    pr(-0.54, 0.71 + vibY, -0.73),
  ], '#475973');
  for (const hx of [-0.34, 0.34]) {
    const hp = pr(hx, 0.74 + vibY, -0.70);
    ellipse(ctx, hp[0], hp[1], 4.8 * S, 3.2 * S, '#171c26');
  }
  // High-mount stop lamp behind lower center glass when braking
  if (braking) {
    const tb = pr(0, 0.70 + vibY, -0.74);
    ellipse(ctx, tb[0], tb[1], 11 * S, 3.2 * S, 'rgba(255,34,68,0.38)');
    rect(ctx, tb[0] - 7 * S, tb[1] - 1 * S, 14 * S, 2 * S, '#ffa8b3');
  }

  // --- 6. HORIZONTAL TRUNK DECK + BODY-COLORED SE LIP SPOILER ---
  poly(ctx, [
    pr(-0.84, 0.675 + vibY, -0.76),
    pr(0.84, 0.675 + vibY, -0.76),
    pr(0.89, 0.648 + vibY, -0.92),
    pr(0.00, 0.652 + vibY, -0.945),
    pr(-0.89, 0.648 + vibY, -0.92),
  ], C_MID);
  quad(ctx,
    pr(-0.76, 0.672 + vibY, -0.77),
    pr(0.76, 0.672 + vibY, -0.77),
    pr(0.80, 0.654 + vibY, -0.89),
    pr(-0.80, 0.654 + vibY, -0.89),
    C_HI
  );
  const dk0 = pr(-0.74, 0.668 + vibY, -0.81);
  const dk1 = pr(0.74, 0.668 + vibY, -0.81);
  line(ctx, dk0[0], dk0[1], dk1[0], dk1[1], C_REFL, 1 * S);

  // Body-colored SE lip spoiler hugging the trailing edge of the trunk lid
  poly(ctx, [
    pr(-0.82, 0.676 + vibY, -0.86),
    pr(0.00, 0.684 + vibY, -0.87),
    pr(0.82, 0.676 + vibY, -0.86),
    pr(0.86, 0.692 + vibY, -0.945),
    pr(0.00, 0.696 + vibY, -0.96),
    pr(-0.86, 0.692 + vibY, -0.945),
  ], C_HI);
  const spT0 = pr(-0.84, 0.692 + vibY, -0.945);
  const spTM = pr(0.00, 0.696 + vibY, -0.96);
  const spT1 = pr(0.84, 0.692 + vibY, -0.945);
  line(ctx, spT0[0], spT0[1], spTM[0], spTM[1], C_SPEC, 1 * S);
  line(ctx, spTM[0], spTM[1], spT1[0], spT1[1], C_SPEC, 1 * S);
  // Thin shadow lip under trailing edge of SE spoiler
  poly(ctx, [
    pr(-0.86, 0.688 + vibY, -0.95),
    pr(0.00, 0.692 + vibY, -0.965),
    pr(0.86, 0.688 + vibY, -0.95),
    pr(0.85, 0.652 + vibY, -0.955),
    pr(0.00, 0.654 + vibY, -0.97),
    pr(-0.85, 0.652 + vibY, -0.955),
  ], C_DARK);
  const spB0 = pr(-0.83, 0.648 + vibY, -0.958);
  const spBM = pr(0.00, 0.650 + vibY, -0.972);
  const spB1 = pr(0.83, 0.648 + vibY, -0.958);
  line(ctx, spB0[0], spB0[1], spBM[0], spBM[1], C_VOID, 1.5 * S);
  line(ctx, spBM[0], spBM[1], spB1[0], spB1[1], C_VOID, 1.5 * S);

  // --- 7. FULL BODY-COLORED REAR TRUNK FACE & SMOOTH ROUNDED SE BUMPER ---
  const rearContour = [
    pr(-0.88, 0.648 + vibY, -0.935),
    pr(0.00, 0.652 + vibY, -0.96),
    pr(0.88, 0.648 + vibY, -0.935),
    pr(0.945, 0.56 + vibY, -0.945),
    pr(0.965, 0.42 + vibY, -0.965),
    pr(0.955, 0.28 + vibY, -0.985),
    pr(0.915, 0.165 + vibY, -0.99),
    pr(0.84, 0.125 + vibY, -0.99),
    pr(0.56, 0.112 + vibY, -0.99),
    pr(-0.56, 0.112 + vibY, -0.99),
    pr(-0.84, 0.125 + vibY, -0.99),
    pr(-0.915, 0.165 + vibY, -0.99),
    pr(-0.955, 0.28 + vibY, -0.985),
    pr(-0.965, 0.42 + vibY, -0.965),
    pr(-0.945, 0.56 + vibY, -0.945),
  ];
  poly(ctx, rearContour, C_DARK);

  // Smooth rounded body-colored SE rear bumper (NO black SUV cladding!)
  poly(ctx, [
    pr(-0.95, 0.39 + vibY, -0.97),
    pr(0.00, 0.39 + vibY, -0.99),
    pr(0.95, 0.39 + vibY, -0.97),
    pr(0.965, 0.32 + vibY, -0.985),
    pr(0.955, 0.24 + vibY, -0.99),
    pr(0.915, 0.165 + vibY, -0.99),
    pr(0.84, 0.13 + vibY, -0.99),
    pr(-0.84, 0.13 + vibY, -0.99),
    pr(-0.915, 0.165 + vibY, -0.99),
    pr(-0.955, 0.24 + vibY, -0.99),
    pr(-0.965, 0.32 + vibY, -0.985),
  ], C_MID);

  // Crisp glossy horizontal sky reflection along upper bumper shelf (photo #1!)
  const bsTop0 = pr(-0.89, 0.365 + vibY, -0.985);
  const bsTopM = pr(0.00, 0.368 + vibY, -1.00);
  const bsTop1 = pr(0.89, 0.365 + vibY, -0.985);
  line(ctx, bsTop0[0], bsTop0[1], bsTopM[0], bsTopM[1], C_REFL, 2 * S);
  line(ctx, bsTopM[0], bsTopM[1], bsTop1[0], bsTop1[1], C_REFL, 2 * S);
  const bsSpec0 = pr(-0.62, 0.37 + vibY, -0.992);
  const bsSpec1 = pr(0.62, 0.37 + vibY, -0.992);
  line(ctx, bsSpec0[0], bsSpec0[1], bsSpec1[0], bsSpec1[1], C_SPEC, 1 * S);

  // Subtle lower bumper contour crease + deep shadow near asphalt
  poly(ctx, [
    pr(-0.91, 0.23 + vibY, -0.992),
    pr(0.00, 0.23 + vibY, -1.00),
    pr(0.91, 0.23 + vibY, -0.992),
    pr(0.88, 0.14 + vibY, -0.99),
    pr(-0.88, 0.14 + vibY, -0.99),
  ], C_DARK);
  quad(ctx,
    pr(-0.56, 0.142 + vibY, -0.995),
    pr(0.56, 0.142 + vibY, -0.995),
    pr(0.52, 0.112 + vibY, -0.99),
    pr(-0.52, 0.112 + vibY, -0.99),
    C_DIFF
  );
  // Subtle SE lower corner flare highlights (photo #1)
  for (const dir of [-1, 1]) {
    const fl0 = pr(dir * 0.72, 0.29 + vibY, -0.995);
    const fl1 = pr(dir * 0.90, 0.27 + vibY, -0.985);
    line(ctx, fl0[0], fl0[1], fl1[0], fl1[1], C_HI, 1.5 * S);
  }

  // Trunk-to-bumper seam line
  const tb0 = pr(-0.86, 0.388 + vibY, -0.985);
  const tbM = pr(0.00, 0.388 + vibY, -0.995);
  const tb1 = pr(0.86, 0.388 + vibY, -0.985);
  line(ctx, tb0[0], tb0[1], tbM[0], tbM[1], C_VOID, 1 * S);
  line(ctx, tbM[0], tbM[1], tb1[0], tb1[1], C_VOID, 1 * S);

  // V-tapered TRAPEZOIDAL recessed license plate well (NO chrome garnish bar on SE!)
  poly(ctx, [
    pr(-0.46, 0.562 + vibY, -0.962),
    pr(0.46, 0.562 + vibY, -0.962),
    pr(0.35, 0.398 + vibY, -0.982),
    pr(-0.35, 0.398 + vibY, -0.982),
  ], C_DEEP);
  const nw0 = pr(-0.46, 0.562 + vibY, -0.965);
  const nw1 = pr(0.46, 0.562 + vibY, -0.965);
  line(ctx, nw0[0], nw0[1], nw1[0], nw1[1], C_VOID, 1.5 * S);
  const nl0 = pr(-0.46, 0.558 + vibY, -0.966);
  const nl1 = pr(-0.35, 0.40 + vibY, -0.983);
  const nr0 = pr(0.46, 0.558 + vibY, -0.966);
  const nr1 = pr(0.35, 0.40 + vibY, -0.983);
  line(ctx, nl0[0], nl0[1], nl1[0], nl1[1], C_VOID, 1 * S);
  line(ctx, nr0[0], nr0[1], nr1[0], nr1[1], C_VOID, 1 * S);

  // --- 8. US-SPEC XV50 SE HORIZONTAL WEDGE TAILLIGHTS (smoked upper + ruby L-wrap!) ---
  const drawCamryTaillight = (dir) => {
    const xInTop = dir * 0.43;
    const xInMid = dir * 0.42;
    const xInBot = dir * 0.54;
    const xMid   = dir * 0.77;
    const xOut   = dir * 0.935;

    // Outer dark housing silhouette
    poly(ctx, [
      pr(xInTop, 0.585 + vibY, -0.962),
      pr(xMid,   0.606 + vibY, -0.95),
      pr(xOut,   0.622 + vibY, -0.93),
      pr(xOut,   0.468 + vibY, -0.95),
      pr(dir * 0.87, 0.425 + vibY, -0.965),
      pr(xInBot, 0.438 + vibY, -0.972),
      pr(xInMid, 0.520 + vibY, -0.968),
    ], '#181116');

    // Bright ruby-red lower & outer L-boomerang wrap section
    poly(ctx, [
      pr(xInMid + dir * 0.015, 0.518 + vibY, -0.97),
      pr(dir * 0.75, 0.512 + vibY, -0.958),
      pr(xOut - dir * 0.012, 0.592 + vibY, -0.935),
      pr(xOut - dir * 0.012, 0.474 + vibY, -0.952),
      pr(dir * 0.865, 0.435 + vibY, -0.967),
      pr(xInBot + dir * 0.01, 0.448 + vibY, -0.974),
    ], braking ? '#ff2440' : '#c9182b');

    // Thin crisp ruby-red top eyebrow running across entire wedge lens
    poly(ctx, [
      pr(xInTop + dir * 0.012, 0.584 + vibY, -0.964),
      pr(xMid, 0.604 + vibY, -0.952),
      pr(xOut - dir * 0.012, 0.618 + vibY, -0.932),
      pr(xOut - dir * 0.012, 0.594 + vibY, -0.935),
      pr(xMid, 0.580 + vibY, -0.954),
      pr(xInTop + dir * 0.012, 0.566 + vibY, -0.966),
    ], braking ? '#ff364f' : '#b81c2c');

    // Signature US-spec SE dark SMOKED upper inner housing (reverse/turn lens!)
    poly(ctx, [
      pr(xInTop + dir * 0.018, 0.566 + vibY, -0.967),
      pr(dir * 0.83, 0.588 + vibY, -0.946),
      pr(dir * 0.80, 0.514 + vibY, -0.956),
      pr(xInMid + dir * 0.016, 0.522 + vibY, -0.97),
    ], '#20232a');
    // Subtle dark-grey internal lens divider & gleam inside smoked bar
    const sm0 = pr(dir * 0.48, 0.550 + vibY, -0.968);
    const sm1 = pr(dir * 0.77, 0.558 + vibY, -0.954);
    line(ctx, sm0[0], sm0[1], sm1[0], sm1[1], '#565e6d', 1 * S);
    const rev = pr(dir * 0.62, 0.538 + vibY, -0.965);
    rect(ctx, rev[0] - 2 * S, rev[1] - 0.5 * S, 4 * S, 1.4 * S, '#949eae');

    // Subtle crisp lower clear-white corner triangle (visible on photo #1!)
    poly(ctx, [
      pr(dir * 0.545, 0.452 + vibY, -0.975),
      pr(dir * 0.65, 0.492 + vibY, -0.97),
      pr(dir * 0.64, 0.452 + vibY, -0.973),
    ], braking ? '#ffced4' : '#e6ebf2');

    // Trunk lid vertical shutline splitting inner & outer taillight pieces
    const tlCut0 = pr(dir * 0.69, 0.598 + vibY, -0.958);
    const tlCut1 = pr(dir * 0.69, 0.440 + vibY, -0.972);
    line(ctx, tlCut0[0], tlCut0[1], tlCut1[0], tlCut1[1], '#161116', 1 * S);

    if (braking) {
      const gOut = pr(dir * 0.80, 0.505 + vibY, -0.962);
      const gIn  = pr(dir * 0.60, 0.482 + vibY, -0.972);
      ellipse(ctx, gOut[0], gOut[1], 10 * S, 6 * S, 'rgba(255,32,64,0.34)');
      ellipse(ctx, gIn[0], gIn[1], 7 * S, 4 * S, 'rgba(255,32,64,0.28)');
      rect(ctx, gOut[0] - 3 * S, gOut[1] - 1 * S, 6 * S, 2 * S, '#ffb2bc');
    } else {
      const hi = pr(dir * 0.84, 0.50 + vibY, -0.96);
      rect(ctx, hi[0] - 2 * S, hi[1] - 0.5 * S, 3 * S, 1.2 * S, '#ff6e80');
    }
  };
  drawCamryTaillight(-1);
  drawCamryTaillight(1);

  // --- 9. TOYOTA OVAL EMBLEM, CAMRY / SE BADGES, CURVED 'LEVIK' PLATE & EXHAUST ---
  const em = pr(0, 0.592 + vibY, -0.964);
  ellipse(ctx, em[0], em[1], 5.6 * S, 3.6 * S, C_VOID);
  ellipse(ctx, em[0], em[1], 4.7 * S, 2.9 * S, C_CHROME);
  ellipse(ctx, em[0], em[1], 3.7 * S, 2.0 * S, C_DARK);
  // Signature interlocking Toyota inner ovals
  ellipse(ctx, em[0], em[1] - 0.5 * S, 3.0 * S, 0.9 * S, C_CHROME);
  ellipse(ctx, em[0], em[1], 1.1 * S, 2.1 * S, C_CHROME);
  ellipse(ctx, em[0], em[1] + 0.1 * S, 0.5 * S, 1.3 * S, C_DARK);

  // Subtle silver 'CAMRY' badge left & 'SE' badge right (clear above trunk seam)
  const cb = pr(-0.66, 0.428 + vibY, -0.978);
  rect(ctx, cb[0] - 5.5 * S, cb[1], 11 * S, 1.2 * S, '#d5deee');
  rect(ctx, cb[0] - 3.5 * S, cb[1] + 1.2 * S, 7 * S, 0.8 * S, '#929db0');
  const sb = pr(0.66, 0.428 + vibY, -0.978);
  rect(ctx, sb[0] - 2.8 * S, sb[1], 5.6 * S, 1.3 * S, '#eaf1fa');
  rect(ctx, sb[0] - 1.5 * S, sb[1] + 1.2 * S, 3 * S, 0.8 * S, '#9ca7ba');

  // TRUE 3D-PROJECTED CURVED 'LEVIK' LICENSE PLATE
  const plateBox = drawCurvedLicensePlate(ctx, getLicensePlateCanvas(plateText), pr, vibY, {
    halfNx: 0.305,
    yTop: 0.525,
    yBot: 0.427,
    zTop: -0.974,
    zBot: -0.986,
    strips: 16,
  });

  // Single round right-side chrome exhaust tip (2.5L 2AR-FE SE US-spec!)
  const ex = pr(0.62, 0.115 + (wheelPhase ? 0.006 : 0), -1.005);
  ellipse(ctx, ex[0], ex[1], 4.0 * S, 3.0 * S, '#3a404c');
  ellipse(ctx, ex[0], ex[1] - 0.3 * S, 3.1 * S, 2.3 * S, '#b8c2d2');
  ellipse(ctx, ex[0], ex[1] + 0.2 * S, 2.0 * S, 1.5 * S, '#0d0f14');

  // Protect projected curved LEVIK license plate from grain & outline distortion!
  applyIllustratedPixelStyle(canvas, {
    outline: true,
    outlineColor: [27, 18, 28],
    grain: 4,
    maxY: baseY - S,
    excludeRects: [{
      x: Math.floor(plateBox.minX) - 4,
      y: Math.floor(plateBox.minY) - 4,
      w: Math.ceil(plateBox.maxX - plateBox.minX) + 8,
      h: Math.ceil(plateBox.maxY - plateBox.minY) + 8,
    }],
    warmRim: true,
    skipBrightRed: true,
    alphaThresh: 200,
  });

  return { canvas, w, h, exhaustPos: { x: ex[0], y: ex[1] } };
}

// ------------------------------------------------------------
// TRAFFIC CARS (3D-rotated rear views, 76x56, viewAngle: -1 | 0 | 1)
// ------------------------------------------------------------
function drawCarLada(viewAngle = 0) {
  // Classic Soviet VAZ-2105/2107 Zhiguli (brick red)
  const { canvas, ctx, w, h } = makeCanvas(76, 56);
  const p = makeCarProjector(38, 50, 23, 36, 36, -viewAngle * 0.20, 0, 5.0, 1.15);
  ellipse(ctx, 38, 49, 29, 3.5, 'rgba(0,0,0,0.50)');

  const s = viewAngle > 0 ? -1 : 1;
  // Tires
  for (const ts of [-1, 1]) {
    if (viewAngle !== 0 && ts === s) continue;
    const a = p(ts * 0.70, 0.24, -0.82);
    const b = p(ts * 0.96, 0.0, -0.82);
    rect(ctx, Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]) + 2, b[1] - a[1], '#111017');
  }
  if (viewAngle !== 0) {
    // Side flank revealed!
    const fc = p(s * 0.96, 0.14, 0.56);
    const rc = p(s * 0.96, 0.14, -0.56);
    quad(ctx, p(s * 0.96, 0.52, -0.94), p(s * 0.96, 0.52, 0.78), p(s * 0.96, 0.16, 0.85), p(s * 0.96, 0.16, -0.96), '#781b1b');
    // Side windows
    quad(ctx, p(s * 0.84, 0.88, -0.68), p(s * 0.84, 0.88, 0.34), p(s * 0.96, 0.54, 0.64), p(s * 0.96, 0.54, -0.82), '#1a2333');
    // Chrome side strip
    const c0 = p(s * 0.97, 0.42, -0.92), c1 = p(s * 0.97, 0.42, 0.75);
    line(ctx, c0[0], c0[1], c1[0], c1[1], '#c9d1e0', 1);
    drawAlloyWheelOval(ctx, fc[0], fc[1], 3.0, 5.0, 0, '#b5bdcc', '#111017', 5);
    drawAlloyWheelOval(ctx, rc[0], rc[1], 3.6, 5.6, 0, '#c8d0de', '#111017', 5);
  }

  // Roof
  quad(ctx, p(-0.80, 0.90, -0.78), p(0.80, 0.90, -0.78), p(0.80, 0.90, 0.36), p(-0.80, 0.90, 0.36), '#db4f4f');
  // Rear boxy body
  quad(ctx, p(-0.96, 0.54, -0.96), p(0.96, 0.54, -0.96), p(0.96, 0.16, -0.98), p(-0.96, 0.16, -0.98), '#b02828');
  quad(ctx, p(-0.96, 0.54, -0.96), p(0.96, 0.54, -0.96), p(0.96, 0.45, -0.97), p(-0.96, 0.45, -0.97), '#d94545');
  // Greenhouse & rear glass
  quad(ctx, p(-0.82, 0.90, -0.78), p(0.82, 0.90, -0.78), p(0.94, 0.54, -0.96), p(-0.94, 0.54, -0.96), '#c43131');
  quad(ctx, p(-0.70, 0.84, -0.80), p(0.70, 0.84, -0.80), p(0.80, 0.57, -0.95), p(-0.80, 0.57, -0.95), '#172030');
  const gl0 = p(-0.52, 0.84, -0.81), gl1 = p(-0.62, 0.57, -0.96);
  line(ctx, gl0[0], gl0[1], gl1[0], gl1[1], '#5c7296', 2);
  // Boxy Soviet taillights
  for (const dir of [-1, 1]) {
    const t0 = p(dir * 0.54, 0.45, -0.98), t1 = p(dir * 0.90, 0.45, -0.98);
    const t2 = p(dir * 0.90, 0.32, -0.98), t3 = p(dir * 0.54, 0.32, -0.98);
    quad(ctx, t0, t1, t2, t3, '#e62222');
    const a0 = p(dir * 0.54, 0.45, -0.99), a1 = p(dir * 0.66, 0.32, -0.99);
    rect(ctx, Math.min(a0[0], a1[0]), a0[1], Math.abs(a1[0] - a0[0]) + 1, a1[1] - a0[1], '#f5a623');
  }
  // Plate
  const pl = p(0, 0.38, -0.99);
  rect(ctx, pl[0] - 7, pl[1] - 2, 14, 5, '#eef0f5');
  rect(ctx, pl[0] - 5, pl[1], 10, 1, '#262933');
  // Chrome bumper
  quad(ctx, p(-1.00, 0.28, -1.01), p(1.00, 0.28, -1.01), p(1.00, 0.18, -1.01), p(-1.00, 0.18, -1.01), '#b8c0cf');
  const bh0 = p(-0.98, 0.28, -1.02), bh1 = p(0.98, 0.28, -1.02);
  line(ctx, bh0[0], bh0[1], bh1[0], bh1[1], '#f0f4fa', 1);
  // Whip antenna
  const an0 = p(0.84, 0.54, -0.94);
  line(ctx, an0[0], an0[1], an0[0] + 4, an0[1] - 22, '#cbd2e0', 1);
  return { canvas, w, h };
}

function drawCarBukhanka(viewAngle = 0) {
  // Iconic UAZ-452 "Bukhanka" olive-sage loaf van
  const { canvas, ctx, w, h } = makeCanvas(76, 66);
  const p = makeCarProjector(38, 58, 24, 48, 38, -viewAngle * 0.18, 0, 5.0, 1.15);
  ellipse(ctx, 38, 57, 29, 3.5, 'rgba(0,0,0,0.52)');
  const s = viewAngle > 0 ? -1 : 1;

  for (const ts of [-1, 1]) {
    if (viewAngle !== 0 && ts === s) continue;
    const a = p(ts * 0.68, 0.24, -0.82);
    const b = p(ts * 0.96, 0.0, -0.82);
    rect(ctx, Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]) + 2, b[1] - a[1], '#111015');
  }
  if (viewAngle !== 0) {
    quad(ctx, p(s * 0.96, 0.88, -0.94), p(s * 0.96, 0.88, 0.78), p(s * 0.96, 0.16, 0.82), p(s * 0.96, 0.16, -0.96), '#46543e');
    // Side windows
    quad(ctx, p(s * 0.97, 0.78, -0.60), p(s * 0.97, 0.78, -0.10), p(s * 0.97, 0.54, -0.10), p(s * 0.97, 0.54, -0.60), '#1a2430');
    quad(ctx, p(s * 0.97, 0.78, 0.05), p(s * 0.97, 0.78, 0.55), p(s * 0.97, 0.54, 0.55), p(s * 0.97, 0.54, 0.05), '#1a2430');
    const fc = p(s * 0.96, 0.13, 0.54);
    const rc = p(s * 0.96, 0.13, -0.56);
    drawAlloyWheelOval(ctx, fc[0], fc[1], 3.2, 5.8, 0, '#6e756d', '#111015', 5);
    drawAlloyWheelOval(ctx, rc[0], rc[1], 3.8, 6.4, 0, '#7e877c', '#111015', 5);
  }

  // Roof cap
  quad(ctx, p(-0.84, 0.94, -0.84), p(0.84, 0.94, -0.84), p(0.84, 0.94, 0.60), p(-0.84, 0.94, 0.60), '#90a681');
  // Rounded "loaf" body
  quad(ctx, p(-0.96, 0.88, -0.96), p(0.96, 0.88, -0.96), p(0.96, 0.16, -0.98), p(-0.96, 0.16, -0.98), '#58694e');
  quad(ctx, p(-0.96, 0.46, -0.97), p(0.96, 0.46, -0.97), p(0.96, 0.16, -0.98), p(-0.96, 0.16, -0.98), '#47543f');
  const belt0 = p(-0.96, 0.48, -0.98), belt1 = p(0.96, 0.48, -0.98);
  line(ctx, belt0[0], belt0[1], belt1[0], belt1[1], '#839976', 2);

  // Twin rear cargo door seam
  const seam0 = p(0, 0.88, -0.98), seam1 = p(0, 0.18, -0.98);
  line(ctx, seam0[0], seam0[1], seam1[0], seam1[1], '#273022', 2);
  // Twin rear windows
  for (const dir of [-1, 1]) {
    quad(ctx, p(dir * 0.12, 0.78, -0.98), p(dir * 0.78, 0.78, -0.98), p(dir * 0.78, 0.54, -0.98), p(dir * 0.12, 0.54, -0.98), '#18212b');
    quad(ctx, p(dir * 0.17, 0.74, -0.99), p(dir * 0.73, 0.74, -0.99), p(dir * 0.73, 0.58, -0.99), p(dir * 0.17, 0.58, -0.99), '#2a3a4d');
  }
  // Round Soviet taillights
  for (const dir of [-1, 1]) {
    const tl = p(dir * 0.80, 0.32, -0.99);
    ellipse(ctx, tl[0], tl[1], 3.2, 3.2, '#e02424');
    px(ctx, tl[0] - 1, tl[1] - 1, '#ff9999');
  }
  const pl = p(-0.42, 0.34, -0.99);
  rect(ctx, pl[0] - 6, pl[1] - 2, 12, 5, '#ebeff5');
  quad(ctx, p(-1.00, 0.22, -1.01), p(1.00, 0.22, -1.01), p(1.00, 0.14, -1.01), p(-1.00, 0.14, -1.01), '#282e27');
  return { canvas, w, h };
}

function drawCarMark2(viewAngle = 0) {
  // White JDM Toyota Mark II sedan (sleek low stance, wide red taillight bar)
  const { canvas, ctx, w, h } = makeCanvas(76, 54);
  const p = makeCarProjector(38, 48, 26, 34, 40, -viewAngle * 0.20, 0, 5.0, 1.15);
  ellipse(ctx, 38, 47, 32, 3.5, 'rgba(0,0,0,0.50)');
  const s = viewAngle > 0 ? -1 : 1;

  for (const ts of [-1, 1]) {
    if (viewAngle !== 0 && ts === s) continue;
    const a = p(ts * 0.70, 0.24, -0.84);
    const b = p(ts * 0.96, 0.0, -0.84);
    rect(ctx, Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]) + 2, b[1] - a[1], '#100f14');
  }
  if (viewAngle !== 0) {
    quad(ctx, p(s * 0.97, 0.48, -0.95), p(s * 0.97, 0.48, 0.80), p(s * 0.97, 0.16, 0.90), p(s * 0.97, 0.16, -0.96), '#bcc6d6');
    quad(ctx, p(s * 0.84, 0.84, -0.68), p(s * 0.84, 0.84, 0.30), p(s * 0.97, 0.50, 0.65), p(s * 0.97, 0.50, -0.85), '#141926');
    const fc = p(s * 0.96, 0.14, 0.56);
    const rc = p(s * 0.96, 0.14, -0.56);
    drawAlloyWheelOval(ctx, fc[0], fc[1], 3.2, 5.0, 0, '#e3e8f2', '#100f14', 5);
    drawAlloyWheelOval(ctx, rc[0], rc[1], 3.8, 5.6, 0, '#f2f5fc', '#100f14', 5);
  }

  quad(ctx, p(-0.82, 0.86, -0.76), p(0.82, 0.86, -0.76), p(0.82, 0.86, 0.32), p(-0.82, 0.86, 0.32), '#ffffff');
  quad(ctx, p(-0.98, 0.50, -0.96), p(0.98, 0.50, -0.96), p(0.98, 0.16, -0.98), p(-0.98, 0.16, -0.98), '#dce3ed');
  // Tinted rear glass
  quad(ctx, p(-0.82, 0.86, -0.76), p(0.82, 0.86, -0.76), p(0.95, 0.52, -0.96), p(-0.95, 0.52, -0.96), '#cfd8e6');
  quad(ctx, p(-0.70, 0.81, -0.79), p(0.70, 0.81, -0.79), p(0.82, 0.55, -0.95), p(-0.82, 0.55, -0.95), '#141a29');
  // Subtle trunk spoiler
  quad(ctx, p(-0.88, 0.53, -0.97), p(0.88, 0.53, -0.97), p(0.88, 0.49, -0.99), p(-0.88, 0.49, -0.99), '#f7faff');
  // Signature continuous wide red Mark II taillight bar!
  quad(ctx, p(-0.94, 0.46, -0.99), p(0.94, 0.46, -0.99), p(0.94, 0.34, -0.99), p(-0.94, 0.34, -0.99), '#c71a2b');
  quad(ctx, p(-0.90, 0.43, -1.00), p(0.90, 0.43, -1.00), p(0.90, 0.37, -1.00), p(-0.90, 0.37, -1.00), '#ff2e43');
  quad(ctx, p(-0.42, 0.43, -1.00), p(0.42, 0.43, -1.00), p(0.42, 0.37, -1.00), p(-0.42, 0.37, -1.00), '#f2ebee');
  // Plate
  const pl = p(0, 0.28, -1.00);
  rect(ctx, pl[0] - 8, pl[1] - 2, 16, 5, '#f5f7fa');
  rect(ctx, pl[0] - 6, pl[1], 12, 1, '#262933');
  // Fat JDM chrome exhaust tip
  const ex = p(0.62, 0.14, -1.02);
  ellipse(ctx, ex[0], ex[1], 4.2, 2.5, '#8994ab');
  ellipse(ctx, ex[0], ex[1], 2.2, 1.4, '#181a24');
  return { canvas, w, h };
}

function drawCarMarshrutka(viewAngle = 0) {
  // Yellow/white Irkutsk marshrutka minibus
  const { canvas, ctx, w, h } = makeCanvas(76, 68);
  const p = makeCarProjector(38, 60, 24, 50, 40, -viewAngle * 0.18, 0, 5.0, 1.15);
  ellipse(ctx, 38, 59, 30, 3.5, 'rgba(0,0,0,0.52)');
  const s = viewAngle > 0 ? -1 : 1;

  for (const ts of [-1, 1]) {
    if (viewAngle !== 0 && ts === s) continue;
    const a = p(ts * 0.68, 0.24, -0.84);
    const b = p(ts * 0.96, 0.0, -0.84);
    rect(ctx, Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]) + 2, b[1] - a[1], '#111014');
  }
  if (viewAngle !== 0) {
    quad(ctx, p(s * 0.96, 0.92, -0.94), p(s * 0.96, 0.92, 0.78), p(s * 0.96, 0.16, 0.85), p(s * 0.96, 0.16, -0.96), '#ced5e0');
    quad(ctx, p(s * 0.97, 0.44, -0.95), p(s * 0.97, 0.44, 0.80), p(s * 0.97, 0.16, 0.85), p(s * 0.97, 0.16, -0.96), '#d9a116');
    quad(ctx, p(s * 0.97, 0.84, -0.70), p(s * 0.97, 0.84, 0.58), p(s * 0.97, 0.52, 0.62), p(s * 0.97, 0.52, -0.74), '#1a2330');
    const fc = p(s * 0.96, 0.13, 0.56);
    const rc = p(s * 0.96, 0.13, -0.56);
    drawAlloyWheelOval(ctx, fc[0], fc[1], 3.2, 5.8, 0, '#bcc4d1', '#111014', 5);
    drawAlloyWheelOval(ctx, rc[0], rc[1], 3.8, 6.4, 0, '#cbd2de', '#111014', 5);
  }

  quad(ctx, p(-0.84, 0.94, -0.84), p(0.84, 0.94, -0.84), p(0.84, 0.94, 0.60), p(-0.84, 0.94, 0.60), '#ffffff');
  quad(ctx, p(-0.96, 0.92, -0.96), p(0.96, 0.92, -0.96), p(0.96, 0.16, -0.98), p(-0.96, 0.16, -0.98), '#e8edf5');
  // Classic yellow lower transit band
  quad(ctx, p(-0.96, 0.44, -0.97), p(0.96, 0.44, -0.97), p(0.96, 0.16, -0.98), p(-0.96, 0.16, -0.98), '#f2b824');
  const yHi0 = p(-0.96, 0.44, -0.98), yHi1 = p(0.96, 0.44, -0.98);
  line(ctx, yHi0[0], yHi0[1], yHi1[0], yHi1[1], '#ffe073', 2);
  // Blue transit stripe
  const b0 = p(-0.96, 0.47, -0.98), b1 = p(0.96, 0.47, -0.98);
  line(ctx, b0[0], b0[1], b1[0], b1[1], '#1d69bf', 2);
  // High-mount third brake light
  const hb = p(0, 0.89, -0.98);
  rect(ctx, hb[0] - 7, hb[1] - 1, 14, 3, '#c91c2b');
  // Tall twin rear windows
  for (const dir of [-1, 1]) {
    quad(ctx, p(dir * 0.08, 0.84, -0.98), p(dir * 0.82, 0.84, -0.98), p(dir * 0.82, 0.52, -0.98), p(dir * 0.08, 0.52, -0.98), '#18212e');
    const g0 = p(dir * 0.18, 0.82, -0.99), g1 = p(dir * 0.30, 0.54, -0.99);
    line(ctx, g0[0], g0[1], g1[0], g1[1], '#516787', 2);
  }
  // Blue route placard inside right window
  const rp = p(0.45, 0.62, -0.99);
  rect(ctx, rp[0] - 6, rp[1] - 3, 12, 6, '#1d69bf');
  rect(ctx, rp[0] - 4, rp[1], 8, 1, '#fff');
  // Rear door center seam
  const ds0 = p(0, 0.85, -0.98), ds1 = p(0, 0.16, -0.98);
  line(ctx, ds0[0], ds0[1], ds1[0], ds1[1], '#585f6b', 2);
  // Tall vertical rear taillights
  for (const dir of [-1, 1]) {
    const t0 = p(dir * 0.84, 0.42, -0.99), t1 = p(dir * 0.96, 0.42, -0.99);
    const t2 = p(dir * 0.96, 0.22, -0.99), t3 = p(dir * 0.84, 0.22, -0.99);
    quad(ctx, t0, t1, t2, t3, '#d92626');
    const a = p(dir * 0.90, 0.30, -1.00);
    rect(ctx, a[0] - 2, a[1] - 1, 4, 2, '#ffae2b');
  }
  const pl = p(-0.44, 0.28, -0.99);
  rect(ctx, pl[0] - 7, pl[1] - 2, 14, 5, '#f5f7fc');
  quad(ctx, p(-1.00, 0.20, -1.01), p(1.00, 0.20, -1.01), p(1.00, 0.12, -1.01), p(-1.00, 0.12, -1.01), '#2d3138');
  return { canvas, w, h };
}

// ------------------------------------------------------------
// LANDMARKS & PROPS (Higher resolution for 640x360!)
// ------------------------------------------------------------
function drawWoodenHouse(variant, side = 0) {
  // side: -1 = house on LEFT of road (shows right receding wall), +1 = RIGHT (shows left receding wall), 0 = front
  // Variant 0: Photo 1 Irkutsk brown-log lace izba w/ mint-turquoise & white carved подзоры + shutters
  // Variant 1: Photo 2 Irkutsk 2-story weathered teal-slate terem w/ sky-blue shutters + roof turret spire
  // Variant 2: Warm ochre-timber Irkutsk merchant house w/ blue carved наличники + green tin roof
  const specs = [
    { log: '#6e4528', logD: '#452814', logL: '#91603a', roof: '#345e49', roofL: '#4c8266', roofD: '#203d2f', trim: '#f2f0e6', accent: '#7ec9be', shutter: '#f4f2eb', isTerem: false },
    { log: '#5d7675', logD: '#415454', logL: '#738f8e', roof: '#5c4138', roofL: '#7a584c', roofD: '#382520', trim: '#f0ece1', accent: '#6cb4db', shutter: '#6cb4db', isTerem: true },
    { log: '#7d5333', logD: '#52341e', logL: '#a16e45', roof: '#3a5e50', roofL: '#52806e', roofD: '#22382f', trim: '#faf5e6', accent: '#4ea3d9', shutter: '#f0ebe0', isTerem: false },
  ][variant];
  const { canvas, ctx, w, h } = makeCanvas(92, 82);

  const drawLaceTrim = (x0, y0, x1, y1, count, col = specs.trim) => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const lx = Math.round(x0 + (x1 - x0) * t);
      const ly = Math.round(y0 + (y1 - y0) * t);
      px(ctx, lx, ly + 1, col);
      px(ctx, lx - 1, ly + 1, col);
      px(ctx, lx, ly + 2, col);
    }
  };

  const drawWindow = (wx, wy0, cw = 11, ch = 15, slantY = 0, shutters = true) => {
    poly(ctx, [
      [wx - 2, wy0 - 1], [wx + cw / 2, wy0 - 6 + slantY * 0.5], [wx + cw + 2, wy0 - 1 + slantY],
    ], specs.accent);
    rect(ctx, wx + 1, wy0 - 3, cw - 2, 2, specs.trim);
    if (shutters) {
      rect(ctx, wx - 4, wy0, 3, ch, specs.shutter);
      rect(ctx, wx - 3, wy0 + 2, 1, ch - 4, specs.accent);
      rect(ctx, wx + cw + 1, wy0 + slantY, 3, ch, specs.shutter);
      rect(ctx, wx + cw + 2, wy0 + 2 + slantY, 1, ch - 4, specs.accent);
    }
    poly(ctx, [
      [wx - 1, wy0 - 1], [wx + cw + 1, wy0 - 1 + slantY],
      [wx + cw + 1, wy0 + ch + 1 + slantY], [wx - 1, wy0 + ch + 1],
    ], specs.trim);
    rect(ctx, wx - 2, wy0 + ch + 1, cw + 4, 2, specs.accent);
    poly(ctx, [
      [wx + 1, wy0 + 1], [wx + cw - 1, wy0 + 1 + slantY],
      [wx + cw - 1, wy0 + ch - 1 + slantY], [wx + 1, wy0 + ch - 1],
    ], '#3d5169');
    poly(ctx, [
      [wx + 1, wy0 + Math.round(ch * 0.52)], [wx + cw - 1, wy0 + Math.round(ch * 0.52) + slantY],
      [wx + cw - 1, wy0 + ch - 1 + slantY], [wx + 1, wy0 + ch - 1],
    ], '#d9bc82');
    line(ctx, wx + cw / 2, wy0 + 1, wx + cw / 2, wy0 + ch - 1 + slantY * 0.5, specs.trim, 1);
    line(ctx, wx + 1, wy0 + ch / 2, wx + cw - 1, wy0 + ch / 2 + slantY, specs.trim, 1);
  };

  const drawHouse = () => {
    ellipse(ctx, 46, 79, 42, 3.5, 'rgba(0,0,0,0.44)');
    if (specs.isTerem) {
      // Irkutsk 2-story weathered teal-slate terem with roof turret & spire (Photo 2)
      rect(ctx, 8, 68, 46, 10, '#4f4e52');
      poly(ctx, [[54, 68], [84, 60], [84, 69], [54, 78]], '#38373b');
      rect(ctx, 10, 28, 44, 40, specs.log);
      poly(ctx, [[54, 28], [84, 26], [84, 61], [54, 68]], specs.logD);
      for (let y = 28; y < 68; y += 3) {
        rect(ctx, 10, y, 44, 1, specs.logD);
        const yR = 26 + ((y - 28) / 40) * 35;
        line(ctx, 54, y, 84, yR, '#2d3b3b', 1);
      }
      // Corner carved pilasters
      rect(ctx, 9, 28, 3, 40, '#364747');
      rect(ctx, 52, 28, 3, 40, '#364747');
      // 1st floor blue shutters, 2nd floor ornate tall windows
      drawWindow(17, 50, 10, 13, 0, true);
      drawWindow(36, 50, 10, 13, 0, true);
      drawWindow(17, 32, 10, 12, 0, false);
      drawWindow(36, 32, 10, 12, 0, false);
      drawWindow(62, 48, 7, 11, -2, true);
      drawWindow(62, 31, 7, 11, -2, false);
      // Pitched roof + white sawtooth lace frieze
      poly(ctx, [[32, 14], [58, 28], [6, 28]], specs.roof);
      poly(ctx, [[32, 14], [72, 15], [88, 26], [54, 28]], specs.roofD);
      line(ctx, 32, 14, 6, 28, specs.trim, 2);
      line(ctx, 32, 14, 58, 28, specs.trim, 2);
      drawLaceTrim(8, 28, 56, 28, 12, specs.trim);
      // Signature Irkutsk square roof turret cupola + tall spire!
      rect(ctx, 25, 11, 14, 12, specs.logL);
      poly(ctx, [[32, 3], [41, 12], [23, 12]], specs.roofL);
      line(ctx, 32, 0, 32, 5, '#2b2426', 1);
      px(ctx, 32, 2, '#e3be6a');
    } else if (side === 0) {
      rect(ctx, 12, 68, 68, 10, '#58565c');
      rect(ctx, 14, 34, 64, 34, specs.log);
      for (let y = 34; y < 68; y += 3) {
        rect(ctx, 14, y, 64, 1, specs.logD);
        rect(ctx, 15, y + 1, 62, 1, specs.logL);
        rect(ctx, 11, y + 1, 3, 2, specs.logD);
        rect(ctx, 78, y + 1, 3, 2, specs.logD);
      }
      drawWindow(22, 42, 13, 17, 0, true);
      drawWindow(57, 42, 13, 17, 0, true);
      poly(ctx, [[46, 10], [86, 34], [6, 34]], specs.accent);
      for (let ry = 13; ry < 34; ry += 3) {
        const sp = Math.round(((ry - 10) / 24) * 38);
        rect(ctx, 46 - sp + 2, ry, sp * 2 - 4, 1, specs.trim);
      }
      line(ctx, 46, 10, 6, 34, specs.roof, 3);
      line(ctx, 46, 10, 86, 34, specs.roof, 3);
      drawLaceTrim(8, 34, 84, 34, 18, specs.trim);
      rect(ctx, 40, 21, 12, 9, specs.trim);
      rect(ctx, 42, 23, 8, 5, '#3d5169');
      rect(ctx, 64, 6, 7, 16, '#874336');
    } else {
      rect(ctx, 8, 68, 46, 10, '#615e66');
      poly(ctx, [[54, 68], [84, 60], [84, 69], [54, 78]], '#44424a');
      rect(ctx, 10, 34, 44, 34, specs.log);
      for (let y = 34; y < 68; y += 3) {
        rect(ctx, 10, y, 44, 1, specs.logD);
        rect(ctx, 11, y + 1, 42, 1, specs.logL);
        rect(ctx, 7, y + 1, 3, 2, specs.logD);
        rect(ctx, 53, y + 1, 3, 2, specs.logD);
      }
      poly(ctx, [[54, 34], [83, 32], [83, 61], [54, 68]], specs.logD);
      for (let y = 34; y < 68; y += 3) {
        const yR = 32 + ((y - 34) / 34) * 29;
        line(ctx, 54, y, 83, yR, '#2c190f', 1);
      }
      drawWindow(16, 42, 11, 16, 0, true);
      drawWindow(36, 42, 11, 16, 0, true);
      drawWindow(61, 41, 8, 12, -2, true);
      drawWindow(73, 40, 6, 10, -2, false);
      // Mint-planked mezzanine gable + carved lace eaves (Photo 1!)
      poly(ctx, [[32, 10], [58, 34], [6, 34]], specs.accent);
      poly(ctx, [[32, 10], [70, 12], [87, 32], [54, 34]], specs.roofD);
      line(ctx, 32, 10, 6, 34, specs.roof, 2);
      line(ctx, 32, 10, 58, 34, specs.roof, 2);
      drawLaceTrim(7, 34, 57, 34, 12, specs.trim);
      drawLaceTrim(55, 34, 86, 32, 8, specs.trim);
      rect(ctx, 27, 20, 10, 9, specs.trim);
      rect(ctx, 29, 22, 6, 5, '#3d5169');
      rect(ctx, 54, 9, 8, 16, '#874336');
      // Green downspout
      line(ctx, 52, 33, 52, 68, '#28664e', 2);
    }
  };

  if (side <= 0) {
    drawHouse();
  } else {
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    drawHouse();
    ctx.restore();
  }

  return { canvas, w, h };
}

function drawBabr() {
  const { canvas, ctx, w, h } = makeCanvas(92, 102);
  ellipse(ctx, 46, 97, 36, 5, 'rgba(0,0,0,0.48)');
  // Multi-tiered Siberian granite pedestal
  rect(ctx, 12, 86, 68, 11, '#3b373c');
  rect(ctx, 12, 86, 68, 2, '#827c80');
  rect(ctx, 18, 70, 56, 16, '#4d484d');
  rect(ctx, 18, 70, 56, 2, '#969094');
  rect(ctx, 24, 54, 44, 16, '#5e585e');
  rect(ctx, 24, 54, 44, 2, '#aba5a6');
  // Bronze plaque
  rect(ctx, 33, 60, 26, 7, '#6e4e28');
  rect(ctx, 35, 62, 22, 3, '#b58645');
  rect(ctx, 38, 63, 16, 1, '#4a3217');

  // Sculpted bronze Babr tiger with sable
  const B1 = '#2e1d11', B2 = '#5e3d21', B3 = '#946331', B4 = '#d69d54';
  line(ctx, 22, 41, 14, 30, B2, 4);
  line(ctx, 14, 30, 18, 19, B3, 3);
  px(ctx, 18, 18, B4);
  poly(ctx, [[22, 42], [33, 36], [34, 54], [25, 54]], B2);
  line(ctx, 27, 40, 29, 53, B3, 2);
  poly(ctx, [[49, 38], [58, 35], [64, 54], [56, 54]], B2);
  poly(ctx, [[55, 36], [63, 34], [69, 49], [64, 51]], B3);
  rect(ctx, 55, 52, 9, 2, B1);
  rect(ctx, 24, 52, 10, 2, B1);
  poly(ctx, [[22, 40], [32, 31], [48, 29], [60, 26], [64, 36], [52, 42], [30, 44]], B2);
  poly(ctx, [[27, 34], [47, 29], [60, 26], [60, 32], [46, 35], [29, 37]], B3);
  line(ctx, 32, 31, 58, 26, B4, 2);
  ellipse(ctx, 62, 24, 9, 7, B2);
  ellipse(ctx, 63, 23, 6, 5, B3);
  poly(ctx, [[63, 18], [73, 20], [74, 25], [64, 27]], B3);
  px(ctx, 65, 16, B3); px(ctx, 69, 17, B2);
  line(ctx, 71, 24, 79, 30, '#361f12', 4);
  line(ctx, 79, 30, 82, 39, '#54321c', 3);
  line(ctx, 70, 25, 65, 34, '#422514', 2);
  px(ctx, 77, 28, '#ba8b54');
  return { canvas, w, h };
}

function drawStartArch() {
  const { canvas, ctx, w, h } = makeCanvas(220, 92);
  const drawPillar = (x) => {
    rect(ctx, x, 18, 12, 74, '#273047');
    rect(ctx, x + 2, 18, 8, 74, '#445275');
    rect(ctx, x + 1, 18, 2, 74, '#8394bf');
    for (let y = 24; y < 86; y += 10) {
      line(ctx, x, y, x + 11, y + 8, '#1b2233', 1);
      line(ctx, x + 11, y, x, y + 8, '#1b2233', 1);
    }
    rect(ctx, x - 3, 84, 18, 8, '#585c6b');
  };
  drawPillar(6);
  drawPillar(202);
  rect(ctx, 4, 4, 212, 30, '#141d36');
  rect(ctx, 6, 6, 208, 26, '#1e3c78');
  rect(ctx, 6, 6, 208, 3, '#f5c242');
  rect(ctx, 6, 29, 208, 3, '#f5c242');
  rect(ctx, 6, 9, 208, 2, '#5a3191');
  rect(ctx, 6, 27, 208, 2, '#2d82c4');
  const text = 'ИРКУТСК • СТАРТ';
  drawPixelText(ctx, text, 52, 15, '#091021', 2);
  drawPixelText(ctx, text, 50, 14, '#ffe88a', 2);
  // Irkutsk Oblast Coat of Arms shield fallback (silver shield + black Babr + red sable)
  rect(ctx, 101, -1, 18, 16, '#f5c242');
  rect(ctx, 103, 1, 14, 12, '#f4f7fc');
  rect(ctx, 106, 5, 8, 5, '#15171f');
  rect(ctx, 108, 4, 4, 2, '#d92626');
  for (let cy = 0; cy < 5; cy++) {
    for (let cx = 0; cx < 4; cx++) {
      const col = (cx + cy) % 2 === 0 ? '#f4f7ff' : '#14151f';
      rect(ctx, 12 + cx * 4, 10 + cy * 4, 4, 4, col);
      rect(ctx, 192 + cx * 4, 10 + cy * 4, 4, 4, col);
    }
  }
  return { canvas, w, h };
}

function _treeHash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function _leafCluster(ctx, cx, cy, rx, ry, seed, palette) {
  // Deterministic 16-bit golden-hour foliage cluster (lit upper-right, shaded lower-left)
  const x0 = Math.floor(cx - rx - 1);
  const x1 = Math.ceil(cx + rx + 1);
  const y0 = Math.floor(cy - ry - 1);
  const y1 = Math.ceil(cy + ry + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d2 = dx * dx + dy * dy;
      const n = _treeHash(x * 13.7 + y * 37.3 + seed * 19.1);
      if (d2 > 1.0 + (n - 0.5) * 0.42) continue;
      // Subtle gaps near outer rim for airy organic leaf silhouette
      if (d2 > 0.72 && n < 0.28) continue;
      // Directional warm golden-hour sunlight from upper-right (+x, -y)
      const sun = clamp01(0.46 + dx * 0.34 - dy * 0.42 + (n - 0.5) * 0.28);
      const bayer = (BAYER_4[y & 3][x & 3] / 16 - 0.5) * 0.14;
      const idx = Math.max(0, Math.min(palette.length - 1, Math.floor((sun + bayer) * palette.length)));
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function drawBirch() {
  // Textured golden-hour Siberian birch matching irkutsk_skyline_pixel.png
  const { canvas, ctx, w, h } = makeCanvas(64, 98);
  ellipse(ctx, 32, 95, 16, 2.5, 'rgba(20,16,22,0.34)');

  // Slender subtly curved white-grey birch trunk with charcoal lenticels
  for (let y = 34; y < 95; y++) {
    const t = (y - 34) / 61;
    const tx = Math.round(31 + Math.sin(t * 2.4) * 1.4);
    const tw = y > 78 ? 6 : y > 56 ? 5 : 4;
    rect(ctx, tx - Math.floor(tw / 2), y, tw, 1, '#a6a198');
    rect(ctx, tx - Math.floor(tw / 2) + 1, y, Math.max(1, tw - 2), 1, '#ddd9cf');
    if (tw >= 4) rect(ctx, tx + Math.floor((tw - 1) / 2), y, 1, 1, '#efeae0');
    const bn = _treeHash(y * 7.3 + 11);
    if (bn > 0.72) {
      const mw = Math.max(2, Math.floor(tw * 0.65));
      const mx = tx - Math.floor(tw / 2) + Math.floor(_treeHash(y * 3.1) * Math.max(1, tw - mw + 1));
      rect(ctx, mx, y, mw, 1, '#2f2a29');
    }
  }
  // Delicate crown twigs peeking under leaves
  line(ctx, 31, 52, 20, 38, '#544a42', 1);
  line(ctx, 32, 47, 43, 33, '#8f897f', 1);
  line(ctx, 31, 41, 25, 29, '#6e685f', 1);

  // Muted golden-hour olive / sage / ochre-gold birch leaf clumps
  const pal = ['#2a3b24', '#3e5430', '#5c7540', '#879c52', '#c9ba6a'];
  const clumps = [
    [21, 42, 11, 8, 1],
    [41, 41, 12, 8, 2],
    [31, 36, 14, 10, 3],
    [19, 31, 10, 8, 4],
    [42, 30, 10, 8, 5],
    [29, 25, 13, 9, 6],
    [37, 21, 9, 7, 7],
    [26, 17, 9, 7, 8],
    [32, 12, 8, 6, 9],
  ];
  for (const [cx, cy, rx, ry, seed] of clumps) {
    _leafCluster(ctx, cx, cy, rx, ry, seed, pal);
  }
  return { canvas, w, h };
}

function drawPine() {
  // Textured Siberian pine in muted golden-hour taiga tones (no flat triangles!)
  const { canvas, ctx, w, h } = makeCanvas(66, 106);
  ellipse(ctx, 33, 103, 19, 3, 'rgba(18,16,22,0.38)');

  // Warm reddish-brown furrowed Siberian pine trunk
  rect(ctx, 29, 52, 8, 51, '#593724');
  rect(ctx, 29, 52, 2, 51, '#331e14');
  rect(ctx, 34, 52, 2, 51, '#7d4f33');
  for (let y = 56; y < 100; y += 6) {
    rect(ctx, 31, y, 2, 3, '#3c2317');
  }

  // Irregular jagged conifer bough clusters
  const pal = ['#1a2d24', '#264030', '#36593e', '#4f734b', '#758f58'];
  const tiers = [
    [76, 23, 7, 1],
    [66, 22, 7, 2],
    [55, 19, 7, 3],
    [45, 17, 6, 4],
    [35, 14, 6, 5],
    [26, 11, 6, 6],
    [17, 8, 6, 7],
    [10, 5, 5, 8],
  ];
  for (const [ty, half, rh, seed] of tiers) {
    // Shaded lower-left bough cluster, center mass, sunlit right needle tip
    _leafCluster(ctx, 33 - half * 0.56, ty + 2, Math.max(5, half * 0.56), rh, seed * 3 + 1, pal);
    _leafCluster(ctx, 33 + half * 0.52, ty + 1, Math.max(5, half * 0.56), rh, seed * 3 + 2, pal);
    _leafCluster(ctx, 33, ty - 1, Math.max(5, half * 0.72), rh, seed * 3, pal);
  }
  return { canvas, w, h };
}

function drawLarch() {
  // Textured golden-autumn Siberian larch with lacy bough clusters
  const { canvas, ctx, w, h } = makeCanvas(64, 102);
  ellipse(ctx, 32, 99, 18, 2.8, 'rgba(20,16,20,0.36)');

  rect(ctx, 29, 50, 6, 49, '#4c3020');
  rect(ctx, 29, 50, 2, 49, '#2b1910');
  rect(ctx, 33, 50, 1, 49, '#734a31');

  const pal = ['#664018', '#8c5c1f', '#b57f2a', '#d4a23d', '#e8c464'];
  const tiers = [
    [73, 21, 7, 11],
    [62, 19, 6, 12],
    [51, 17, 6, 13],
    [40, 15, 6, 14],
    [30, 12, 6, 15],
    [21, 9, 5, 16],
    [12, 6, 5, 17],
  ];
  for (const [ty, half, rh, seed] of tiers) {
    _leafCluster(ctx, 32 - half * 0.58, ty + 2, Math.max(4, half * 0.52), rh, seed * 3 + 1, pal);
    _leafCluster(ctx, 32 + half * 0.54, ty + 1, Math.max(4, half * 0.52), rh, seed * 3 + 2, pal);
    _leafCluster(ctx, 32, ty - 1, Math.max(4, half * 0.68), rh, seed * 3, pal);
  }
  return { canvas, w, h };
}

function drawStreetlamp() {
  const { canvas, ctx, w, h } = makeCanvas(32, 86);
  ellipse(ctx, 10, 84, 7, 2, 'rgba(0,0,0,0.4)');
  rect(ctx, 7, 74, 7, 10, '#3a404f');
  rect(ctx, 9, 12, 3, 63, '#555d73');
  rect(ctx, 9, 12, 1, 63, '#8c96b0');
  line(ctx, 10, 14, 22, 9, '#555d73', 2);
  rect(ctx, 19, 8, 9, 4, '#2d3240');
  ellipse(ctx, 23, 14, 8, 6, 'rgba(255,214,102,0.28)');
  rect(ctx, 20, 12, 7, 2, '#fff2ba');
  return { canvas, w, h };
}

function drawKmPost() {
  const { canvas, ctx, w, h } = makeCanvas(22, 42);
  ellipse(ctx, 11, 40, 7, 2, 'rgba(0,0,0,0.35)');
  rect(ctx, 8, 10, 7, 30, '#e6ebf5');
  rect(ctx, 13, 10, 2, 30, '#b8c2d4');
  rect(ctx, 7, 5, 9, 10, '#1a5cb0');
  rect(ctx, 8, 4, 7, 1, '#3d82d6');
  rect(ctx, 9, 9, 5, 1, '#f4f7ff');
  rect(ctx, 9, 12, 5, 1, '#f4f7ff');
  return { canvas, w, h };
}

function drawCliffRock() {
  // Tall craggy Siberian mountain rock mass (88x86)
  const { canvas, ctx, w, h } = makeCanvas(88, 86);
  ellipse(ctx, 44, 82, 40, 4, 'rgba(0,0,0,0.44)');
  poly(ctx, [[4, 81], [12, 38], [26, 16], [44, 8], [62, 18], [76, 40], [84, 81]], '#3f3d45');
  poly(ctx, [[12, 38], [26, 16], [44, 8], [46, 42], [20, 81], [4, 81]], '#615e69');
  poly(ctx, [[22, 24], [44, 8], [52, 28], [32, 38]], '#878391');
  poly(ctx, [[44, 8], [62, 18], [64, 46], [46, 42]], '#4d4a54');
  // Dramatic geological strata & fracture lines
  line(ctx, 12, 52, 74, 42, '#28262b', 2);
  line(ctx, 18, 68, 78, 58, '#28262b', 2);
  line(ctx, 28, 30, 56, 26, '#28262b', 1);
  // Sparse lichen & snow/moss pockets on ledges
  rect(ctx, 30, 12, 10, 3, '#69784f');
  rect(ctx, 50, 22, 9, 3, '#5c6b45');
  rect(ctx, 18, 49, 14, 2, '#7d8a61');
  // Tiny pine tuft clinging to rock crest
  poly(ctx, [[44, 2], [49, 10], [39, 10]], '#1f4d2d');
  return { canvas, w, h };
}

function drawChevron(dir) {
  const { canvas, ctx, w, h } = makeCanvas(34, 48);
  rect(ctx, 15, 24, 4, 23, '#5e626e');
  rect(ctx, 16, 24, 1, 23, '#9aa1b3');
  rect(ctx, 4, 5, 26, 20, '#1a1a1f');
  rect(ctx, 5, 6, 24, 18, '#ffd426');
  const s = dir === 'left' ? -1 : 1;
  line(ctx, 17 - s * 5, 9, 17 + s * 4, 15, '#141418', 3);
  line(ctx, 17 + s * 4, 15, 17 - s * 5, 21, '#141418', 3);
  return { canvas, w, h };
}

function drawStiltTree(variant) {
  const { canvas, ctx, w, h } = makeCanvas(82, 104);
  const mx = 41;
  ellipse(ctx, mx, 96, 35, 9, '#a87d39');
  ellipse(ctx, mx, 94, 30, 6.5, '#d4a655');
  ellipse(ctx, mx - 4, 91, 21, 4, '#f0ca78');
  const B1 = '#3b2416', B2 = '#6b4226', B3 = '#a36b40';
  const roots = variant === 0
    ? [
        [[mx, 56], [mx - 9, 68], [mx - 20, 81], [mx - 26, 95]],
        [[mx - 1, 59], [mx - 7, 74], [mx - 13, 93]],
        [[mx + 1, 58], [mx + 4, 73], [mx + 2, 94]],
        [[mx + 3, 55], [mx + 14, 68], [mx + 21, 82], [mx + 28, 95]],
        [[mx + 3, 59], [mx + 11, 76], [mx + 15, 94]],
      ]
    : [
        [[mx - 3, 54], [mx - 15, 65], [mx - 26, 80], [mx - 30, 94]],
        [[mx - 1, 57], [mx - 9, 73], [mx - 16, 94]],
        [[mx, 56], [mx + 8, 70], [mx + 8, 94]],
        [[mx + 3, 54], [mx + 17, 68], [mx + 24, 83], [mx + 29, 95]],
        [[mx - 4, 61], [mx - 1, 78], [mx - 4, 94]],
      ];
  for (const pts of roots) {
    for (let i = 0; i < pts.length - 1; i++) {
      line(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], B1, 4);
      line(ctx, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, B2, 2);
      px(ctx, pts[i][0], pts[i][1] - 1, B3);
    }
  }
  const bend = variant === 0 ? 6 : -7;
  line(ctx, mx, 58, mx + bend, 38, B1, 8);
  line(ctx, mx, 58, mx + bend, 38, B2, 5);
  line(ctx, mx + bend - 2, 58, mx + bend - 2, 38, B3, 2);
  line(ctx, mx + bend, 38, mx + bend * 0.4, 23, B2, 5);
  line(ctx, mx + bend, 36, mx - 21, 28, B2, 3);
  line(ctx, mx + bend, 34, mx + 22, 26, B2, 3);
  line(ctx, mx + bend * 0.5, 25, mx + (variant === 0 ? -13 : 15), 15, B2, 3);
  const clouds = variant === 0
    ? [
        [mx - 17, 27, 13, 8, '#1c422a'], [mx - 16, 25, 10, 5, '#366e3d'],
        [mx + 18, 24, 14, 8, '#1c422a'], [mx + 16, 21, 10, 5, '#3f7d41'],
        [mx + 3, 15, 17, 9, '#1c422a'],  [mx + 1, 13, 13, 6, '#4c8f46'],
        [mx - 1, 10, 9, 4, '#70ad53'],
      ]
    : [
        [mx + 17, 26, 14, 8, '#1c422a'], [mx + 15, 23, 10, 5, '#366e3d'],
        [mx - 19, 25, 13, 8, '#1c422a'], [mx - 18, 22, 10, 5, '#3f7d41'],
        [mx - 4, 14, 18, 9, '#1c422a'],  [mx - 2, 11, 14, 6, '#4c8f46'],
        [mx + 1, 9, 9, 4, '#70ad53'],
      ];
  for (const [cx, cy, rx, ry, col] of clouds) ellipse(ctx, cx, cy, rx, ry, col);
  return { canvas, w, h };
}

function drawSergePole() {
  const { canvas, ctx, w, h } = makeCanvas(40, 92);
  ellipse(ctx, 14, 89, 10, 2.5, 'rgba(0,0,0,0.4)');
  rect(ctx, 8, 82, 13, 7, '#8c867d');
  rect(ctx, 9, 82, 11, 2, '#c2bbb0');
  rect(ctx, 11, 15, 7, 68, '#6e492e');
  rect(ctx, 12, 15, 3, 68, '#9c6c45');
  rect(ctx, 17, 15, 1, 68, '#472d1b');
  for (const ny of [20, 33, 46]) {
    rect(ctx, 10, ny, 9, 3, '#3b2415');
    rect(ctx, 11, ny - 1, 7, 1, '#ba8556');
  }
  ellipse(ctx, 14.5, 12, 5, 5, '#875c38');
  ellipse(ctx, 13.5, 10, 2.5, 2.5, '#ba8759');
  const ribbons = [
    { y: 20, col: '#2494f0', hi: '#82ccff', len: 21 },
    { y: 26, col: '#f5f7ff', hi: '#ffffff', len: 19 },
    { y: 32, col: '#f7ca25', hi: '#fff08a', len: 20 },
    { y: 38, col: '#eb3642', hi: '#ff8a92', len: 17 },
    { y: 45, col: '#34bd5e', hi: '#82eb9e', len: 19 },
    { y: 51, col: '#2494f0', hi: '#82ccff', len: 16 },
  ];
  for (let r = 0; r < ribbons.length; r++) {
    const rb = ribbons[r];
    rect(ctx, 10, rb.y, 9, 2, rb.col);
    for (let dx = 0; dx < rb.len; dx++) {
      const wave = Math.round(Math.sin(dx * 0.5 + r) * 1.8 + dx * 0.14);
      rect(ctx, 18 + dx, rb.y + wave, 1, 2, dx % 3 === 0 ? rb.hi : rb.col);
    }
  }
  return { canvas, w, h };
}

function drawBaikalRock() {
  const { canvas, ctx, w, h } = makeCanvas(74, 58);
  ellipse(ctx, 37, 54, 32, 4, 'rgba(0,0,0,0.4)');
  poly(ctx, [[5, 52], [14, 26], [32, 12], [54, 18], [69, 38], [69, 52]], '#525d66');
  poly(ctx, [[14, 26], [32, 12], [38, 34], [14, 52], [5, 52]], '#7d8a94');
  poly(ctx, [[24, 21], [34, 14], [45, 22], [31, 28]], '#aebbc2');
  rect(ctx, 34, 18, 7, 3, '#d19938');
  rect(ctx, 18, 34, 6, 3, '#b58430');
  rect(ctx, 10, 50, 54, 3, '#3c7a8c');
  return { canvas, w, h };
}

function drawPierPost() {
  const { canvas, ctx, w, h } = makeCanvas(30, 56);
  ellipse(ctx, 15, 53, 10, 2.5, 'rgba(0,0,0,0.4)');
  rect(ctx, 10, 14, 10, 39, '#5c402c');
  rect(ctx, 12, 14, 3, 39, '#856045');
  rect(ctx, 18, 14, 2, 39, '#3b281b');
  rect(ctx, 9, 12, 12, 4, '#3d2a1c');
  rect(ctx, 10, 12, 10, 1, '#a67d5d');
  for (let ry = 22; ry <= 30; ry += 3) {
    rect(ctx, 9, ry, 12, 2, '#c9ab71');
    rect(ctx, 10, ry, 10, 1, '#e8ce95');
  }
  return { canvas, w, h };
}

function drawLighthouse() {
  const { canvas, ctx, w, h } = makeCanvas(54, 108);
  ellipse(ctx, 27, 104, 21, 4, 'rgba(0,0,0,0.42)');
  rect(ctx, 12, 90, 30, 14, '#58606b');
  rect(ctx, 12, 90, 30, 2, '#8e97a6');
  const bands = ['#f2f4f7', '#d13438', '#f2f4f7', '#d13438', '#f2f4f7'];
  for (let i = 0; i < bands.length; i++) {
    const y0 = 30 + i * 12;
    const hw0 = 9 + i * 1.4;
    const hw1 = 9 + (i + 1) * 1.4;
    poly(ctx, [[27 - hw0, y0], [27 + hw0, y0], [27 + hw1, y0 + 12], [27 - hw1, y0 + 12]], bands[i]);
    poly(ctx, [[27 + hw0 * 0.45, y0], [27 + hw0, y0], [27 + hw1, y0 + 12], [27 + hw1 * 0.45, y0 + 12]], 'rgba(0,0,25,0.22)');
  }
  rect(ctx, 24, 82, 6, 8, '#2b2421');
  rect(ctx, 25, 56, 3, 5, '#1f2b3d');
  rect(ctx, 25, 40, 3, 5, '#1f2b3d');
  rect(ctx, 14, 27, 26, 4, '#2d333d');
  ellipse(ctx, 27, 19, 14, 10, 'rgba(255,235,130,0.36)');
  rect(ctx, 19, 14, 16, 13, '#fff299');
  rect(ctx, 22, 17, 10, 7, '#ffffff');
  rect(ctx, 18, 14, 2, 13, '#2d333d');
  rect(ctx, 34, 14, 2, 13, '#2d333d');
  poly(ctx, [[17, 14], [27, 5], [37, 14]], '#d13438');
  rect(ctx, 26, 2, 2, 4, '#2d333d');
  return { canvas, w, h };
}

function drawIceHummock() {
  const { canvas, ctx, w, h } = makeCanvas(76, 60);
  ellipse(ctx, 38, 56, 33, 4, 'rgba(20,55,95,0.42)');
  poly(ctx, [[16, 55], [29, 16], [42, 26], [45, 55]], '#1d669e');
  poly(ctx, [[29, 16], [34, 37], [21, 55], [16, 55]], '#49a6e0');
  poly(ctx, [[29, 55], [39, 6], [53, 21], [55, 55]], '#2982bd');
  poly(ctx, [[29, 55], [39, 6], [42, 33], [35, 55]], '#7ad5fa');
  line(ctx, 39, 6, 29, 55, '#ebfcff', 2);
  line(ctx, 39, 6, 52, 23, '#ccf4ff', 1);
  poly(ctx, [[5, 55], [14, 27], [29, 41], [29, 55]], '#3a96cf');
  poly(ctx, [[5, 55], [14, 27], [18, 44], [14, 55]], '#a6e6ff');
  line(ctx, 14, 27, 5, 55, '#f2fdff', 1);
  poly(ctx, [[45, 55], [58, 24], [71, 44], [68, 55]], '#2570a6');
  poly(ctx, [[45, 55], [58, 24], [56, 46], [52, 55]], '#8edbff');
  line(ctx, 58, 24, 46, 54, '#ebfcff', 1);
  rect(ctx, 12, 52, 52, 3, '#d9f5ff');
  return { canvas, w, h };
}

function drawNeonPalm() {
  const { canvas, ctx, w, h } = makeCanvas(68, 98);
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const x = 31 + Math.sin(t * 2.2) * 7;
    const y = 93 - i * 4.0;
    const col = i % 2 === 0 ? '#5c148c' : '#ff2994';
    rect(ctx, x - 3, y, 7, 4, col);
    rect(ctx, x - 1, y, 3, 2, i % 2 === 0 ? '#b238ff' : '#ff99d6');
  }
  const tx = 37, ty = 27;
  const fronds = [
    [-28, 8, -15, -10, '#1ef2ff'],
    [-25, -5, -13, -18, '#ff2e9c'],
    [-10, -18, -5, -23, '#29f2ff'],
    [12, -18, 6, -23, '#ff2e9c'],
    [28, -5, 15, -18, '#1ef2ff'],
    [29, 10, 16, -9, '#ff2e9c'],
  ];
  for (const [dx, dy, cx0, cy0, col] of fronds) {
    line(ctx, tx, ty, tx + cx0, ty + cy0, '#ffffff', 2);
    line(ctx, tx + cx0, ty + cy0, tx + dx, ty + dy, col, 2);
    for (let s = 0; s < 6; s++) {
      const f = (s + 1) / 6;
      const fx = tx + dx * f;
      const fy = ty + cy0 * (1 - f) + dy * f;
      line(ctx, fx, fy, fx + (dx < 0 ? -3 : 3), fy + 6, col, 1);
    }
  }
  ellipse(ctx, tx, ty, 4, 3, '#fff0fa');
  return { canvas, w, h };
}

function drawNeonArch() {
  const { canvas, ctx, w, h } = makeCanvas(200, 90);
  rect(ctx, 10, 5, 10, 85, 'rgba(255,41,148,0.28)');
  rect(ctx, 180, 5, 10, 85, 'rgba(255,41,148,0.28)');
  rect(ctx, 10, 5, 180, 10, 'rgba(41,242,255,0.28)');
  rect(ctx, 13, 8, 5, 82, '#ff2994');
  rect(ctx, 14, 8, 2, 82, '#ffcce8');
  rect(ctx, 182, 8, 5, 82, '#ff2994');
  rect(ctx, 184, 8, 2, 82, '#ffcce8');
  rect(ctx, 13, 8, 174, 5, '#29f2ff');
  rect(ctx, 13, 9, 174, 2, '#e0fdff');
  rect(ctx, 20, 15, 160, 2, '#ff2994');
  poly(ctx, [[100, 1], [113, 11], [100, 21], [87, 11]], '#29f2ff');
  poly(ctx, [[100, 5], [108, 11], [100, 17], [92, 11]], '#1a062b');
  px(ctx, 100, 11, '#ff2994');
  return { canvas, w, h };
}

function drawGreekColumn() {
  const { canvas, ctx, w, h } = makeCanvas(46, 104);
  ellipse(ctx, 23, 101, 16, 3, 'rgba(30,10,50,0.42)');
  rect(ctx, 8, 91, 30, 10, '#9d8ec2');
  rect(ctx, 8, 91, 30, 2, '#f2e8fc');
  rect(ctx, 11, 86, 24, 5, '#c7b8eb');
  rect(ctx, 13, 24, 20, 62, '#e8ddf5');
  for (let fx = 13; fx < 33; fx += 4) {
    rect(ctx, fx, 24, 2, 62, fx < 21 ? '#ffffff' : '#9c8cbf');
  }
  rect(ctx, 13, 24, 2, 62, '#ff9ce3');
  rect(ctx, 31, 24, 2, 62, '#5ef5e8');
  line(ctx, 14, 48, 22, 56, '#5f5182', 1);
  rect(ctx, 7, 13, 32, 11, '#cfc1eb');
  rect(ctx, 5, 10, 36, 4, '#f7f0ff');
  ellipse(ctx, 11, 20, 4, 4, '#b4a2db');
  ellipse(ctx, 35, 20, 4, 4, '#b4a2db');
  px(ctx, 11, 20, '#5f5182'); px(ctx, 35, 20, '#5f5182');
  return { canvas, w, h };
}

function drawMarbleBust() {
  const { canvas, ctx, w, h } = makeCanvas(58, 78);
  ellipse(ctx, 29, 74, 21, 4, 'rgba(30,10,50,0.42)');
  rect(ctx, 13, 60, 32, 14, '#b5a2d6');
  rect(ctx, 13, 60, 32, 3, '#f5ebff');
  rect(ctx, 17, 55, 24, 5, '#d9cbf0');
  poly(ctx, [[10, 55], [17, 43], [41, 43], [48, 55]], '#e5d8f7');
  poly(ctx, [[10, 55], [17, 43], [26, 43], [21, 55]], '#f8f2ff');
  poly(ctx, [[33, 43], [41, 43], [48, 55], [37, 55]], '#a995cc');
  rect(ctx, 24, 34, 10, 12, '#d6c7ed');
  rect(ctx, 24, 34, 4, 12, '#f5edff');
  ellipse(ctx, 29, 23, 11, 13, '#ebe0fa');
  ellipse(ctx, 25, 22, 7, 10, '#ffffff');
  ellipse(ctx, 29, 13, 12, 6, '#c7b8e6');
  ellipse(ctx, 18, 18, 4, 5, '#b8a6db');
  ellipse(ctx, 40, 18, 4, 6, '#8f7eb5');
  rect(ctx, 21, 19, 15, 2, '#9d8ec2');
  rect(ctx, 22, 22, 4, 2, '#584b7a');
  rect(ctx, 31, 22, 4, 2, '#584b7a');
  line(ctx, 28, 21, 26, 29, '#baa9db', 2);
  rect(ctx, 25, 31, 7, 2, '#9d8ec2');
  line(ctx, 18, 14, 17, 29, '#ff85de', 2);
  line(ctx, 40, 14, 41, 29, '#4df5e3', 2);
  return { canvas, w, h };
}

// ------------------------------------------------------------
// High-Detail Dithered Marble Greek Statue Head Fallback (340x215)
// Replaced seamlessly in-place once ./assets/greek_head_pixel.png loads!
// ------------------------------------------------------------
function drawGreekHeadFallback(w = 340, h = 215) {
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.save();
  ctx.translate(w * 0.52, h * 0.62);
  ctx.rotate(-0.46);

  // Soft vaporwave halo aura
  const aura = ctx.createRadialGradient(0, -14, 18, 0, -10, 145);
  aura.addColorStop(0, 'rgba(255, 196, 232, 0.34)');
  aura.addColorStop(0.55, 'rgba(130, 230, 255, 0.16)');
  aura.addColorStop(1, 'rgba(130, 230, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(0, -10, 148, 120, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair mass (no neck/bust stump)
  ctx.fillStyle = '#6f518f';
  ctx.beginPath();
  ctx.ellipse(-20, -32, 82, 70, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted classical face profile
  const marble = ctx.createLinearGradient(-82, -100, 76, 70);
  marble.addColorStop(0, '#fff7fb');
  marble.addColorStop(0.32, '#f2d9eb');
  marble.addColorStop(0.62, '#c8a5d4');
  marble.addColorStop(0.86, '#8f69ad');
  marble.addColorStop(1, '#5a3f7e');
  ctx.fillStyle = marble;
  ctx.beginPath();
  ctx.moveTo(-66, -36);
  ctx.quadraticCurveTo(-61, -93, 5, -95);
  ctx.quadraticCurveTo(50, -95, 66, -57);
  ctx.lineTo(70, -29);
  ctx.lineTo(61, -17);
  ctx.lineTo(84, 11);
  ctx.lineTo(64, 18);
  ctx.lineTo(68, 27);
  ctx.quadraticCurveTo(72, 33, 62, 37);
  ctx.quadraticCurveTo(70, 43, 59, 50);
  ctx.lineTo(53, 59);
  ctx.quadraticCurveTo(56, 75, 34, 81);
  ctx.quadraticCurveTo(-5, 86, -38, 54);
  ctx.quadraticCurveTo(-63, 25, -66, -36);
  ctx.closePath();
  ctx.fill();

  // Brow & serene eye
  ctx.fillStyle = 'rgba(76, 48, 110, 0.55)';
  ctx.beginPath();
  ctx.moveTo(16, -25);
  ctx.quadraticCurveTo(45, -34, 65, -25);
  ctx.quadraticCurveTo(52, -7, 25, -7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef6fc';
  ctx.beginPath();
  ctx.moveTo(25, -14);
  ctx.quadraticCurveTo(43, -24, 59, -14);
  ctx.quadraticCurveTo(43, -5, 25, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5c7ea8';
  ctx.beginPath();
  ctx.ellipse(47, -16, 6, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2d1c45';
  ctx.beginPath();
  ctx.arc(50, -17, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(47, -19, 2, 2);

  // Straight nose bridge highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(59, -27);
  ctx.lineTo(80, 9);
  ctx.stroke();

  // Cyan & rose rim light
  ctx.strokeStyle = '#ff85de';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-10, -25, 76, Math.PI * 0.75, Math.PI * 1.45);
  ctx.stroke();
  ctx.strokeStyle = '#5ef5e8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(64, -55);
  ctx.lineTo(82, 12);
  ctx.stroke();

  ctx.restore();

  // Apply crisp ordered 4x4 Bayer dithering onto vaporwave marble palette
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 40) continue;
      const t = (BAYER_4[y & 3][x & 3] / 16 - 0.5) * 20;
      d[i]     = Math.max(0, Math.min(255, Math.round((d[i] + t) / 18) * 18));
      d[i + 1] = Math.max(0, Math.min(255, Math.round((d[i + 1] + t) / 18) * 18));
      d[i + 2] = Math.max(0, Math.min(255, Math.round((d[i + 2] + t) / 18) * 18));
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return { canvas, w, h, loaded: false };
}

function drawNitroPickup() {
  const { canvas, ctx, w, h } = makeCanvas(44, 56);
  ellipse(ctx, w / 2, h / 2 + 2, 19, 24, 'rgba(78, 245, 255, 0.24)');
  rect(ctx, 10, 12, 24, 34, '#140c1f');
  rect(ctx, 12, 14, 20, 30, '#0c7fb8');
  rect(ctx, 13, 14, 6, 30, '#4ef5ff');
  rect(ctx, 27, 14, 5, 30, '#084e7a');
  rect(ctx, 15, 6, 14, 7, '#140c1f');
  rect(ctx, 16, 7, 12, 5, '#d6deed');
  rect(ctx, 13, 21, 18, 14, '#1b0d2d');
  rect(ctx, 13, 21, 18, 1, '#ff3fa4');
  rect(ctx, 13, 34, 18, 1, '#ff3fa4');
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe066';
  ctx.fillText('N2O', w / 2, 28.5);
  return { canvas, w, h };
}

function drawBabrRunner(frame = 0) {
  const { canvas, ctx, w, h } = makeCanvas(76, 56);
  const stride = frame % 2 === 0 ? 4 : -4;
  ellipse(ctx, 38, 48, 22, 4, 'rgba(0,0,0,0.42)');
  line(ctx, 14, 32, 8, 22, '#1b121c', 5);
  line(ctx, 14, 32, 8, 22, '#c87e2d', 3);
  line(ctx, 22, 36, 20 - stride, 47, '#1b121c', 6);
  line(ctx, 22, 36, 20 - stride, 47, '#b56e22', 4);
  line(ctx, 48, 36, 52 + stride, 47, '#1b121c', 6);
  line(ctx, 48, 36, 52 + stride, 47, '#d99138', 4);
  ellipse(ctx, 36, 33, 18, 9, '#1b121c');
  ellipse(ctx, 36, 33, 16, 7.5, '#d99138');
  ellipse(ctx, 36, 31, 13, 4.5, '#f0b860');
  rect(ctx, 28, 27, 3, 9, '#2b1a12');
  rect(ctx, 36, 27, 3, 9, '#2b1a12');
  rect(ctx, 44, 28, 3, 8, '#2b1a12');
  ellipse(ctx, 56, 29, 8, 7, '#1b121c');
  ellipse(ctx, 56, 29, 6.5, 5.5, '#d99138');
  rect(ctx, 59, 27, 2, 2, '#140c0a');
  rect(ctx, 15, 2, 46, 15, '#1b0d24');
  ctx.strokeStyle = '#ff9d2e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(15.5, 2.5, 45, 14);
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe066';
  ctx.fillText('БАБР!', 38, 10);
  return { canvas, w, h };
}

// ------------------------------------------------------------
// EXPORT ATLAS
// ------------------------------------------------------------
export function createSpriteAtlas() {
  const greekHead = drawGreekHeadFallback(360, 295);
  const moscowGates = drawMoscowGatesFallback();
  const irkutskSkyline = { canvas: null, w: 960, h: 274, loaded: false };
  const taigaSkyline = { canvas: null, w: 960, h: 274, loaded: false };
  const baikalSkyline = { canvas: null, w: 960, h: 187, loaded: false };
  const olkhonSkyline = { canvas: null, w: 960, h: 220, loaded: false };

  const atlas = {
    greekHead,
    moscowGates,
    irkutskSkyline,
    taigaSkyline,
    baikalSkyline,
    olkhonSkyline,
    // Full-facade shopfront textures for Irkutsk khrushchevkas
    shop_slata: drawShopSlata(),
    shop_blue_green: drawShopBlueGreen(),
    // Irkutsk orange city pedestrian fence texture (media_1798289229789_b6150bc8.jpg)
    irkutsk_fence: drawIrkutskFence(),
    // Dedicated non-stretched 16-bit architectural end-walls
    endwall_izba: drawEndwallIzba(),
    endwall_terem: drawEndwallTerem(),
    endwall_stalinka: drawEndwallStalinka('ochre'),
    endwall_stalinka_terracotta: drawEndwallStalinka('terracotta'),
    endwall_stalinka_cream: drawEndwallStalinka('cream'),
    endwall_stalinka_grey: drawEndwallStalinka('grey_gov'),
    endwall_gov_6f: { canvas: buildGovMemorial6F(drawEndwallStalinka('grey_gov').canvas, true), w: 112, h: 248, hasIntegratedRoof: true },
    endwall_khrush_panel: drawEndwallKhrush(false),
    endwall_khrush_brick: drawEndwallKhrush(true),
    // Authentic Russian road signs (GOST 5.24.1, 5.25, 6.12)
    sign_irkutsk_end: drawRoadSign({ bg: '#f4f6f9', border: '#141720', textColor: '#11141c', line1: 'ИРКУТСК', strikethrough: true, w: 108, h: 100 }),
    sign_baikalskaya: drawRoadSign({ bg: '#f4f6f9', border: '#141720', textColor: '#11141c', line1: 'ул. БАЙКАЛЬСКАЯ', w: 128, h: 98 }),
    sign_bokhan: drawRoadSign({ bg: '#0d56a6', border: '#f4f7fc', textColor: '#ffffff', line1: 'БОХАН', w: 88, h: 100 }),
    sign_khuzhir: drawRoadSign({ bg: '#f4f6f9', border: '#141720', textColor: '#11141c', line1: 'ХУЖИР', w: 92, h: 98 }),
    sign_baikal_7km: drawRoadSign({ bg: '#0d56a6', border: '#f4f7fc', textColor: '#ffffff', line1: 'БАЙКАЛ', line2: '7 км', w: 90, h: 106 }),
    sign_baikal_5km: drawRoadSign({ bg: '#0d56a6', border: '#f4f7fc', textColor: '#ffffff', line1: 'БАЙКАЛ', line2: '5 км', w: 90, h: 106 }),
    sign_baikal_3km: drawRoadSign({ bg: '#0d56a6', border: '#f4f7fc', textColor: '#ffffff', line1: 'БАЙКАЛ', line2: '3 км', w: 90, h: 106 }),
    sign_baikal_1km: drawRoadSign({ bg: '#0d56a6', border: '#f4f7fc', textColor: '#ffffff', line1: 'БАЙКАЛ', line2: '1 км', w: 90, h: 106 }),
    // Rich 16-bit Bayer-dithered illustrated building facades (hot-swapped when Nano Banana PNGs exist)
    facade_izba: drawFacadeIzba(),
    facade_terem: drawFacadeTerem(),
    facade_stalinka: drawFacadeStalinka(),
    facade_stalinka_terracotta: drawFacadeStalinkaVariant('terracotta'),
    facade_stalinka_cream: drawFacadeStalinkaVariant('cream'),
    facade_stalinka_grey: drawFacadeStalinkaVariant('grey_gov'),
    facade_gov_6f: { canvas: buildGovMemorial6F(drawFacadeStalinkaVariant('grey_gov').canvas, false), w: 224, h: 266, loaded: false },
    facade_khrush_panel: drawFacadeKhrush(false),
    facade_khrush_brick: drawFacadeKhrush(true),
    // Landmarks & props
    babr: drawBabr(),
    start_arch: drawStartArch(),
    house_wood_1: drawWoodenHouse(0, 0),
    house_wood_2: drawWoodenHouse(1, 0),
    house_wood_3: drawWoodenHouse(2, 0),
    house_wood_1_L: drawWoodenHouse(0, -1),
    house_wood_1_R: drawWoodenHouse(0, 1),
    house_wood_2_L: drawWoodenHouse(1, -1),
    house_wood_2_R: drawWoodenHouse(1, 1),
    house_wood_3_L: drawWoodenHouse(2, -1),
    house_wood_3_R: drawWoodenHouse(2, 1),
    birch: drawBirch(),
    pine: drawPine(),
    larch: drawLarch(),
    streetlamp: drawStreetlamp(),
    km_post: drawKmPost(),
    cliff_rock: drawCliffRock(),
    chevron_left: drawChevron('left'),
    chevron_right: drawChevron('right'),
    stilt_tree_1: drawStiltTree(0),
    stilt_tree_2: drawStiltTree(1),
    serge_pole: drawSergePole(),
    baikal_rock: drawBaikalRock(),
    pier_post: drawPierPost(),
    lighthouse: drawLighthouse(),
    ice_hummock: drawIceHummock(),
    neon_palm: drawNeonPalm(),
    neon_arch: drawNeonArch(),
    greek_column: drawGreekColumn(),
    marble_bust: drawMarbleBust(),
    nitro_pickup: drawNitroPickup(),
    babr_runner_0: drawBabrRunner(0),
    babr_runner_1: drawBabrRunner(1),
  };

  // Unify procedural natural/urban props with the crisp warm-ink, Bayer-dithered skybox style
  const illustratedProps = [
    'babr', 'stilt_tree_1', 'stilt_tree_2',
    'birch', 'pine', 'larch',
    'house_wood_1', 'house_wood_2', 'house_wood_3',
    'house_wood_1_L', 'house_wood_1_R',
    'house_wood_2_L', 'house_wood_2_R',
    'house_wood_3_L', 'house_wood_3_R',
    'lighthouse', 'baikal_rock', 'cliff_rock', 'serge_pole', 'ice_hummock',
  ];
  for (const key of illustratedProps) {
    const spr = atlas[key];
    if (!spr || !spr.canvas) continue;
    const isTree = key === 'birch' || key === 'pine' || key === 'larch';
    applyIllustratedPixelStyle(spr.canvas, {
      outline: true,
      outlineColor: isTree ? [32, 24, 28] : [27, 18, 28],
      grain: isTree ? 4 : 6,
      maxY: Math.max(1, spr.h - 4),
      alphaThresh: 150,
    });
  }

  // Helper to load external 16-bit panorama PNGs
  const loadPanorama = (target, src) => {
    const im = new Image();
    im.onload = () => {
      const nw = im.naturalWidth || im.width || target.w;
      const nh = im.naturalHeight || im.height || target.h;
      const sc = document.createElement('canvas');
      sc.width = nw;
      sc.height = nh;
      const sctx = sc.getContext('2d');
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(im, 0, 0, nw, nh);
      target.canvas = sc;
      target.w = nw;
      target.h = nh;
      target.loaded = true;
    };
    im.onerror = () => {
      // Silently preserve pre-baked procedural 16-bit fallback texture
    };
    im.src = src;
  };

  // Helper to swap procedural sprite in-place with an external 16-bit illustrated PNG
  const loadSpriteInPlace = (target, src, flipX = false, onAfter = null) => {
    const im = new Image();
    im.onload = () => {
      const nw = im.naturalWidth || im.width || target.w;
      const nh = im.naturalHeight || im.height || target.h;
      target.canvas.width = nw;
      target.canvas.height = nh;
      const sctx = target.canvas.getContext('2d');
      sctx.clearRect(0, 0, nw, nh);
      sctx.imageSmoothingEnabled = false;
      if (flipX) {
        sctx.save();
        sctx.translate(nw, 0);
        sctx.scale(-1, 1);
        sctx.drawImage(im, 0, 0, nw, nh);
        sctx.restore();
      } else {
        sctx.drawImage(im, 0, 0, nw, nh);
      }
      target.w = nw;
      target.h = nh;
      target.wallStartFrac = computeOpaqueWallTopFrac(target.canvas);
      const bounds = computeOpaqueWallBounds(target.canvas);
      target.wallLeftFrac = bounds.leftFrac;
      target.wallRightFrac = bounds.rightFrac;
      target.loaded = true;
      if (onAfter) onAfter(target);
    };
    im.onerror = () => {
      // Silently preserve pre-baked procedural 16-bit fallback texture
    };
    im.src = src;
  };

  // Precompute wallStartFrac & wall horizontal bounds on procedural fallback facades/end-walls too
  for (const fk of [
    'facade_izba', 'facade_terem', 'facade_stalinka', 'facade_stalinka_terracotta', 'facade_stalinka_cream', 'facade_stalinka_grey',
    'facade_khrush_panel', 'facade_khrush_brick',
    'endwall_izba', 'endwall_terem', 'endwall_stalinka', 'endwall_stalinka_terracotta', 'endwall_stalinka_cream', 'endwall_stalinka_grey',
    'endwall_khrush_panel', 'endwall_khrush_brick',
  ]) {
    if (atlas[fk] && atlas[fk].canvas) {
      atlas[fk].wallStartFrac = computeOpaqueWallTopFrac(atlas[fk].canvas);
      atlas[fk].wallLeftFrac = 0;
      atlas[fk].wallRightFrac = 1;
    }
  }

  // Zero-quota Retrowave synthwave grading for existing izbas, terems & panelki!
  const bakeRetrowaveBuildingTexture = (srcTex, accentRgb = [0, 245, 255]) => {
    if (!srcTex || !srcTex.canvas || srcTex.w < 4 || srcTex.h < 4) return null;
    const w = srcTex.w;
    const h = srcTex.h;
    const c = makeCanvas(w, h);
    c.ctx.drawImage(srcTex.canvas, 0, 0, w, h);
    const img = c.ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const [ar, ag, ab] = accentRgb;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < 16) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const warmth = (r - b) / 255;
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      if (lum > 0.62 && warmth > 0.14) {
        // Lit warm windows / trim -> glowing neon amber-pink
        d[i] = Math.min(255, Math.round(185 + lum * 70));
        d[i + 1] = Math.min(255, Math.round(70 + lum * 120));
        d[i + 2] = Math.min(255, Math.round(170 + lum * 80));
      } else if (lum > 0.72 && sat < 0.28) {
        // Crisp light frames/shutters/cornices -> glowing synthwave cyan/accent rim
        d[i] = Math.min(255, Math.round(ar * 0.72 + 70 * lum));
        d[i + 1] = Math.min(255, Math.round(ag * 0.72 + 70 * lum));
        d[i + 2] = Math.min(255, Math.round(ab * 0.80 + 55 * lum));
      } else {
        // Preserve logs, carved frames & concrete panel seams inside deep midnight-indigo/violet!
        const shade = Math.pow(Math.max(0.02, lum), 1.15);
        d[i] = Math.min(255, Math.round(14 + shade * 68 + shade * ar * 0.14));
        d[i + 1] = Math.min(255, Math.round(8 + shade * 30 + shade * ag * 0.12));
        d[i + 2] = Math.min(255, Math.round(32 + shade * 112 + shade * ab * 0.16));
      }
    }
    c.ctx.putImageData(img, 0, 0);
    return {
      canvas: c.canvas,
      w,
      h,
      loaded: true,
      wallStartFrac: srcTex.wallStartFrac,
      wallLeftFrac: srcTex.wallLeftFrac,
      wallRightFrac: srcTex.wallRightFrac,
      hasIntegratedRoof: srcTex.hasIntegratedRoof,
    };
  };
  const retroBuildingPairs = [
    ['facade_retro_izba', 'facade_izba', [0, 245, 255]],
    ['endwall_retro_izba', 'endwall_izba', [0, 245, 255]],
    ['facade_retro_izba_carved', 'facade_izba_carved', [0, 245, 255]],
    ['endwall_retro_izba_carved', 'endwall_izba_carved', [0, 245, 255]],
    ['facade_retro_terem', 'facade_terem', [255, 46, 166]],
    ['endwall_retro_terem', 'endwall_terem', [255, 46, 166]],
    ['facade_retro_panelka', 'facade_khrush_panel', [255, 46, 166]],
    ['endwall_retro_panelka', 'endwall_khrush_panel', [255, 46, 166]],
    ['facade_retro_brick', 'facade_khrush_brick', [0, 245, 255]],
    ['endwall_retro_brick', 'endwall_khrush_brick', [0, 245, 255]],
  ];
  const refreshRetroBuildingTexture = (dstKey) => {
    const entry = retroBuildingPairs.find(([k]) => k === dstKey);
    if (!entry) return;
    const [, srcKey, rgb] = entry;
    const baked = bakeRetrowaveBuildingTexture(atlas[srcKey], rgb);
    if (baked) atlas[dstKey] = baked;
  };
  for (const [dstKey] of retroBuildingPairs) {
    refreshRetroBuildingTexture(dstKey);
  }

  // Asynchronously load the realistic pixelated assets!
  if (typeof Image !== 'undefined') {
    loadSpriteInPlace(greekHead, './assets/greek_head_pixel.png', false);
    loadSpriteInPlace(moscowGates, './assets/moscow_gates_pixel.png', false);
    loadSpriteInPlace(atlas.start_arch, './assets/start_arch_pixel.png', false);
    loadPanorama(irkutskSkyline, './assets/irkutsk_skyline_pixel.png');
    loadPanorama(taigaSkyline, './assets/taiga_skyline_pixel.png');
    loadPanorama(baikalSkyline, './assets/baikal_skyline_pixel.png');
    loadPanorama(olkhonSkyline, './assets/olkhon_skyline_pixel.png');
    loadSpriteInPlace(atlas.babr, './assets/babr_pixel.png', false);
    loadSpriteInPlace(atlas.stilt_tree_1, './assets/stilt_tree_pixel.png', false, () => rebuildOlkhonWalls());
    loadSpriteInPlace(atlas.stilt_tree_2, './assets/stilt_tree_pixel.png', true, () => rebuildOlkhonWalls());
    loadSpriteInPlace(atlas.facade_izba, './assets/facade_izba_pixel.png', false, () => refreshRetroBuildingTexture('facade_retro_izba'));
    loadSpriteInPlace(atlas.facade_terem, './assets/facade_terem_pixel.png', false, () => refreshRetroBuildingTexture('facade_retro_terem'));
    loadSpriteInPlace(atlas.facade_stalinka, './assets/facade_stalinka_pixel.png', false, (loadedTarget) => {
      // Derive terracotta-rose & cream-sage neoclassical variants directly from crisp Nano Banana Stalinka!
      const tc = buildStalinkaColorVariant(loadedTarget.canvas, 'terracotta');
      atlas.facade_stalinka_terracotta.canvas = tc;
      atlas.facade_stalinka_terracotta.w = tc.width;
      atlas.facade_stalinka_terracotta.h = tc.height;
      atlas.facade_stalinka_terracotta.wallStartFrac = loadedTarget.wallStartFrac;
      atlas.facade_stalinka_terracotta.wallLeftFrac = loadedTarget.wallLeftFrac;
      atlas.facade_stalinka_terracotta.wallRightFrac = loadedTarget.wallRightFrac;
      atlas.facade_stalinka_terracotta.loaded = true;

      const cr = buildStalinkaColorVariant(loadedTarget.canvas, 'cream');
      atlas.facade_stalinka_cream.canvas = cr;
      atlas.facade_stalinka_cream.w = cr.width;
      atlas.facade_stalinka_cream.h = cr.height;
      atlas.facade_stalinka_cream.wallStartFrac = loadedTarget.wallStartFrac;
      atlas.facade_stalinka_cream.wallLeftFrac = loadedTarget.wallLeftFrac;
      atlas.facade_stalinka_cream.wallRightFrac = loadedTarget.wallRightFrac;
      atlas.facade_stalinka_cream.loaded = true;

      const gr = buildStalinkaColorVariant(loadedTarget.canvas, 'grey_gov');
      atlas.facade_stalinka_grey.canvas = gr;
      atlas.facade_stalinka_grey.w = gr.width;
      atlas.facade_stalinka_grey.h = gr.height;
      atlas.facade_stalinka_grey.wallStartFrac = loadedTarget.wallStartFrac;
      atlas.facade_stalinka_grey.wallLeftFrac = loadedTarget.wallLeftFrac;
      atlas.facade_stalinka_grey.wallRightFrac = loadedTarget.wallRightFrac;
      atlas.facade_stalinka_grey.loaded = true;

      if (!atlas.facade_gov_6f._externalLoaded) {
        const g6 = buildGovMemorial6F(gr, false);
        atlas.facade_gov_6f.canvas = g6;
        atlas.facade_gov_6f.w = g6.width;
        atlas.facade_gov_6f.h = g6.height;
        atlas.facade_gov_6f.wallStartFrac = computeOpaqueWallTopFrac(g6);
        const g6b = computeOpaqueWallBounds(g6);
        atlas.facade_gov_6f.wallLeftFrac = g6b.leftFrac;
        atlas.facade_gov_6f.wallRightFrac = g6b.rightFrac;
        atlas.facade_gov_6f.loaded = true;
      }
    });
    loadSpriteInPlace(atlas.facade_gov_6f, './assets/facade_gov_6f_pixel.png', false, (t) => {
      t._externalLoaded = true;
    });
    loadSpriteInPlace(atlas.facade_khrush_panel, './assets/facade_khrush_panel_pixel.png', false, () => refreshRetroBuildingTexture('facade_retro_panelka'));
    loadSpriteInPlace(atlas.facade_khrush_brick, './assets/facade_khrush_brick_pixel.png', false, () => refreshRetroBuildingTexture('facade_retro_brick'));

    // Load genuine Nano Banana end-walls (zero HTTP 404s; derive terracotta/cream Stalinka variants!)
    loadSpriteInPlace(atlas.endwall_izba, './assets/endwall_izba_pixel.png', false, (t) => {
      t.hasIntegratedRoof = true;
      refreshRetroBuildingTexture('endwall_retro_izba');
    });
    loadSpriteInPlace(atlas.endwall_terem, './assets/endwall_terem_pixel.png', false, (t) => {
      t.hasIntegratedRoof = true;
      refreshRetroBuildingTexture('endwall_retro_terem');
    });
    loadSpriteInPlace(atlas.endwall_stalinka, './assets/endwall_stalinka_pixel.png', false, (t) => {
      t.hasIntegratedRoof = true;
      const ewTc = buildStalinkaColorVariant(t.canvas, 'terracotta');
      atlas.endwall_stalinka_terracotta.canvas = ewTc;
      atlas.endwall_stalinka_terracotta.w = ewTc.width;
      atlas.endwall_stalinka_terracotta.h = ewTc.height;
      atlas.endwall_stalinka_terracotta.wallStartFrac = t.wallStartFrac;
      atlas.endwall_stalinka_terracotta.wallLeftFrac = t.wallLeftFrac;
      atlas.endwall_stalinka_terracotta.wallRightFrac = t.wallRightFrac;
      atlas.endwall_stalinka_terracotta.hasIntegratedRoof = true;
      atlas.endwall_stalinka_terracotta.loaded = true;

      const ewCr = buildStalinkaColorVariant(t.canvas, 'cream');
      atlas.endwall_stalinka_cream.canvas = ewCr;
      atlas.endwall_stalinka_cream.w = ewCr.width;
      atlas.endwall_stalinka_cream.h = ewCr.height;
      atlas.endwall_stalinka_cream.wallStartFrac = t.wallStartFrac;
      atlas.endwall_stalinka_cream.wallLeftFrac = t.wallLeftFrac;
      atlas.endwall_stalinka_cream.wallRightFrac = t.wallRightFrac;
      atlas.endwall_stalinka_cream.hasIntegratedRoof = true;
      atlas.endwall_stalinka_cream.loaded = true;

      const ewGr = buildStalinkaColorVariant(t.canvas, 'grey_gov');
      atlas.endwall_stalinka_grey.canvas = ewGr;
      atlas.endwall_stalinka_grey.w = ewGr.width;
      atlas.endwall_stalinka_grey.h = ewGr.height;
      atlas.endwall_stalinka_grey.wallStartFrac = t.wallStartFrac;
      atlas.endwall_stalinka_grey.wallLeftFrac = t.wallLeftFrac;
      atlas.endwall_stalinka_grey.wallRightFrac = t.wallRightFrac;
      atlas.endwall_stalinka_grey.hasIntegratedRoof = true;
      atlas.endwall_stalinka_grey.loaded = true;

      const ewg6 = buildGovMemorial6F(ewGr, true);
      atlas.endwall_gov_6f.canvas = ewg6;
      atlas.endwall_gov_6f.w = ewg6.width;
      atlas.endwall_gov_6f.h = ewg6.height;
      atlas.endwall_gov_6f.wallStartFrac = computeOpaqueWallTopFrac(ewg6);
      const ewg6b = computeOpaqueWallBounds(ewg6);
      atlas.endwall_gov_6f.wallLeftFrac = ewg6b.leftFrac;
      atlas.endwall_gov_6f.wallRightFrac = ewg6b.rightFrac;
      atlas.endwall_gov_6f.hasIntegratedRoof = true;
      atlas.endwall_gov_6f.loaded = true;
    });
    loadSpriteInPlace(atlas.endwall_khrush_brick, './assets/endwall_khrush_brick_pixel.png', false, (t) => {
      t.hasIntegratedRoof = true;
      refreshRetroBuildingTexture('endwall_retro_brick');
    });
    loadSpriteInPlace(atlas.endwall_khrush_panel, './assets/endwall_khrush_panel_pixel.png', false, (t) => {
      t.hasIntegratedRoof = true;
      refreshRetroBuildingTexture('endwall_retro_panelka');
    });
  }

  // Pre-render 3 view angles (-1, 0, 1) for every traffic vehicle
  const trafficBuilders = {
    car_lada: drawCarLada,
    car_bukhanka: drawCarBukhanka,
    car_mark2: drawCarMark2,
    car_marshrutka: drawCarMarshrutka,
  };
  for (const [key, fn] of Object.entries(trafficBuilders)) {
    for (const ang of [-1, 0, 1]) {
      const spr = fn(ang);
      applyIllustratedPixelStyle(spr.canvas, {
        outline: true,
        outlineColor: [27, 18, 28],
        grain: 5,
        maxY: Math.max(1, spr.h - 4),
        skipBrightRed: true,
        alphaThresh: 180,
      });
      atlas[`${key}_${ang}`] = spr;
    }
    atlas[key] = atlas[`${key}_0`]; // backward compatibility
  }

  // Build dense wide panoramic Siberian forest-wall fallback sprites (384x136) for Bokhan / taiga
  const drawForestWallTaiga = (variant = 0) => {
    const fw = 384, fh = 136;
    const { canvas, ctx } = makeCanvas(fw, fh);
    rect(ctx, 0, fh - 32, fw, 32, '#1f2f1e');
    rect(ctx, 0, fh - 26, fw, 26, '#273a23');
    for (let i = 0; i < 20; i++) {
      const bx = i * 20 + ((i * 7 + variant * 11) % 13) - 6;
      const bh = 18 + ((i * 13 + variant * 5) % 14);
      ellipse(ctx, bx + 10, fh - 16, 16, bh * 0.6, i % 2 === 0 ? '#1b2b1a' : '#2d4226');
    }
    const stampTree = (spr, cx, baseY, sc) => {
      if (!spr || !spr.canvas) return;
      const dw = Math.round(spr.w * sc);
      const dh = Math.round(spr.h * sc);
      ctx.drawImage(spr.canvas, Math.round(cx - dw / 2), Math.round(baseY - dh), dw, dh);
    };
    const pool = [atlas.pine, atlas.larch, atlas.pine, atlas.birch];
    for (let i = 0; i < 16; i++) {
      const idx = (i + variant * 2) % pool.length;
      const cx = (i + 0.5) * (fw / 16) + (((i * 9) % 11) - 5);
      stampTree(pool[idx], cx, fh - 6, 0.78 + ((i * 7) % 5) * 0.05);
    }
    for (let i = 0; i < 10; i++) {
      const idx = (i + variant + 1) % pool.length;
      const cx = (i + 0.5) * (fw / 10) + (((i * 13) % 15) - 7);
      stampTree(pool[idx], cx, fh, 0.96 + ((i * 5) % 4) * 0.06);
    }
    return { canvas, w: fw, h: fh, loaded: false };
  };
  for (let v = 0; v < 8; v++) {
    atlas[`forest_wall_${v}`] = drawForestWallTaiga(v);
  }

  registerExtraSprites(atlas);
  // Zero-quota procedural seamless 16-bit illustrated granite cliff textures (256x160)!
  const bakeCliffTexture = (palette) => {
    const W = 256, H = 160;
    const { canvas, ctx } = makeCanvas(W, H);
    const img = ctx.createImageData(W, H);
    const d = img.data;
    const hash2 = (x, y) => {
      const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };
    const tileNoise = (u, v, freqX, freqY) => {
      const x = u * freqX;
      const y = v * freqY;
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
      const x0 = ((xi % freqX) + freqX) % freqX;
      const x1 = (x0 + 1) % freqX;
      const y0 = ((yi % freqY) + freqY) % freqY;
      const y1 = (y0 + 1) % freqY;
      const n00 = hash2(x0, y0), n10 = hash2(x1, y0);
      const n01 = hash2(x0, y1), n11 = hash2(x1, y1);
      return (n00 * (1 - sx) + n10 * sx) * (1 - sy) + (n01 * (1 - sx) + n11 * sx) * sy;
    };
    // Pixel-art rock facets: periodic Voronoi cells give low-poly stone plates with soft cracks
    const cellsX = 4, cellsY = 3;
    const cells = [];
    for (let cy = 0; cy < cellsY; cy++) {
      for (let cx = 0; cx < cellsX; cx++) {
        const jx = hash2(cx * 3.1 + 1.7, cy * 5.3 + 2.2);
        const jy = hash2(cx * 7.7 + 3.3, cy * 2.9 + 8.1);
        const r = hash2(cx * 11.3 + 4.1, cy * 13.7 + 6.4);
        cells.push({
          x: (cx + 0.25 + jx * 0.5) / cellsX,
          y: (cy + 0.25 + jy * 0.5) / cellsY,
          lum: 0.39 + r * 0.23,
        });
      }
    }
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const nBig = tileNoise(u, v, 6, 4);
        const nFine = tileNoise(u, v, 24, 16);
        let d1 = 1e9, d2 = 1e9, cellLum = 0.5;
        for (let c = 0; c < cells.length; c++) {
          const cell = cells[c];
          let dx = Math.abs(u - cell.x); if (dx > 0.5) dx = 1 - dx;
          let dy = Math.abs(v - cell.y); if (dy > 0.5) dy = 1 - dy;
          const d = Math.hypot(dx * W, dy * H);
          if (d < d1) { d2 = d1; d1 = d; cellLum = cell.lum; }
          else if (d < d2) { d2 = d; }
        }
        // Flat stone facet tone + sparse dark seams between plates + subtle 16-bit grain
        let lum = cellLum + (nBig - 0.5) * 0.07 + (nFine - 0.5) * 0.055;
        if (d2 - d1 < 1.5 && nFine > 0.38) lum -= 0.14;
        // Subtle Bayer 4x4 ordered dithering for authentic 16-bit pixel grain
        lum += (BAYER_4[y & 3][x & 3] / 16 - 0.5) * 0.055;
        // Pick color tier from moss/top -> sunlit ochre/grey -> mid rock -> shadow crevice
        let col = palette.dark;
        if (v < 0.14 + nBig * 0.08) col = lum > 0.5 ? palette.mossLit : palette.mossDark;
        else if (lum > 0.58) col = palette.lit;
        else if (lum > 0.46) col = palette.mid;
        else if (lum > 0.37) col = palette.shade;
        const i = (y * W + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // Pre-baked nearest-neighbor mip chain prevents distant cliff aliasing/moire in motion
    const mips = [{ canvas, w: W, h: H }];
    let mw = W, mh = H;
    while (mw > 16 && mh > 10) {
      mw = Math.max(16, mw >> 1);
      mh = Math.max(10, mh >> 1);
      const mc = makeCanvas(mw, mh);
      mc.ctx.imageSmoothingEnabled = false;
      mc.ctx.drawImage(canvas, 0, 0, mw, mh);
      mips.push({ canvas: mc.canvas, w: mw, h: mh });
    }
    return { canvas, w: W, h: H, loaded: true, mips };
  };
  atlas.tex_cliff_baikal = bakeCliffTexture({
    lit: [158, 134, 108],
    mid: [118, 104, 92],
    shade: [84, 77, 72],
    dark: [52, 48, 49],
    mossLit: [64, 98, 56],
    mossDark: [42, 68, 40],
  });
  atlas.tex_cliff_pass = bakeCliffTexture({
    lit: [128, 126, 132],
    mid: [92, 92, 98],
    shade: [64, 65, 72],
    dark: [42, 43, 49],
    mossLit: [52, 82, 52],
    mossDark: [36, 58, 40],
  });

  // Zero-quota Olkhon sandy stilt-pine forest wall curtain (4 variants baked from stilt_tree_1/2!)
  function bakeOlkhonPineWall(seed) {
    const W = 320, H = 148;
    const c = makeCanvas(W, H);
    const x = c.ctx;
    x.imageSmoothingEnabled = false;
    // Soft warm Olkhon sand dune hill base (zero dark taiga grass!)
    const g = x.createLinearGradient(0, H * 0.62, 0, H);
    g.addColorStop(0, '#c8a35a');
    g.addColorStop(0.55, '#b68e47');
    g.addColorStop(1, '#9c7738');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, H);
    for (let px = 0; px <= W; px += 16) {
      const wave = Math.sin(px * 0.025 + seed * 1.9) * 10 + Math.cos(px * 0.058 + seed) * 5;
      x.lineTo(px, H * 0.72 + wave);
    }
    x.lineTo(W, H);
    x.closePath();
    x.fill();

    // Overlapping distant + midground stilt pine trees for dense sandy pine forest look
    const t1 = atlas.stilt_tree_1;
    const t2 = atlas.stilt_tree_2;
    const count = 9;
    for (let k = 0; k < count; k++) {
      const rng = Math.abs(Math.sin((k + 1 + seed * 7) * 41.3) * 43758.5453) % 1;
      const src = (k + seed) % 2 === 0 ? t1 : t2;
      if (!src || !src.canvas || src.w < 4) continue;
      const scale = 0.72 + rng * 0.34;
      const dw = Math.round(src.w * scale * 0.72);
      const dh = Math.round(H * (0.64 + rng * 0.32));
      const dx = Math.round((k / (count - 1)) * (W - dw * 0.5) - dw * 0.22 + (rng - 0.5) * 18);
      const dy = Math.round(H - dh - (rng * 8));
      x.drawImage(src.canvas, dx, dy, dw, dh);
    }
    return { canvas: c.canvas, w: W, h: H, loaded: true };
  };
  for (let i = 0; i < 4; i++) {
    atlas[`olkhon_pine_wall_${i}`] = bakeOlkhonPineWall(i);
  }
  function rebuildOlkhonWalls() {
    if (!atlas.stilt_tree_1.loaded && !atlas.stilt_tree_2.loaded) return;
    for (let i = 0; i < 4; i++) {
      atlas[`olkhon_pine_wall_${i}`] = bakeOlkhonPineWall(i);
    }
  }

  // Zero-quota 16-bit crystal Baikal Ice Town facade & sculptures (translucent turquoise-cyan + warm amber/LED uplight!)
  const bakeIceIzbaFacade = () => {
    const W = 160, H = 128;
    const c = makeCanvas(W, H);
    const x = c.ctx;
    // Translucent cyan ice block courses
    for (let row = 0; row < 8; row++) {
      const y = row * 16;
      const col = row % 2 === 0 ? '#6ad4f2' : '#56bfe3';
      x.fillStyle = col;
      x.fillRect(0, y, W, 16);
      x.fillStyle = 'rgba(225, 252, 255, 0.38)';
      x.fillRect(0, y + 1, W, 3);
      x.fillStyle = 'rgba(24, 96, 138, 0.42)';
      x.fillRect(0, y + 14, W, 2);
      const off = (row % 2) * 16;
      for (let bx = off; bx < W; bx += 32) {
        x.fillStyle = 'rgba(22, 86, 128, 0.45)';
        x.fillRect(bx, y, 2, 16);
        x.fillStyle = 'rgba(235, 254, 255, 0.30)';
        x.fillRect(bx + 2, y + 2, 3, 10);
      }
    }
    // 3 arched frosted crystal windows with warm golden & electric-cyan LED uplighting
    for (let wi = 0; wi < 3; wi++) {
      const wx = 18 + wi * 48;
      const wy = 42;
      const ww = 28, wh = 54;
      x.fillStyle = '#194d78';
      x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const wg = x.createLinearGradient(0, wy, 0, wy + wh);
      wg.addColorStop(0, '#fff2a8');
      wg.addColorStop(0.55, '#ffd159');
      wg.addColorStop(1, '#5ff7ff');
      x.fillStyle = wg;
      x.fillRect(wx, wy, ww, wh);
      // Window frame crossbars
      x.fillStyle = '#c8f6ff';
      x.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      x.fillRect(wx, wy + 22, ww, 2);
      // Diagonal ice glint
      x.fillStyle = 'rgba(255,255,255,0.45)';
      x.fillRect(wx + 3, wy + 4, 4, 14);
    }
    // Upper carved crystal icicle fringe
    x.fillStyle = '#e8fbff';
    for (let ix = 0; ix < W; ix += 8) {
      const ih = 6 + ((ix * 7) % 10);
      x.beginPath();
      x.moveTo(ix, 0); x.lineTo(ix + 8, 0); x.lineTo(ix + 4, ih);
      x.closePath(); x.fill();
    }
    return { canvas: c.canvas, w: W, h: H, loaded: true, wallStartFrac: 0.04, wallLeftFrac: 0, wallRightFrac: 1 };
  };
  atlas.facade_ice_izba = bakeIceIzbaFacade();
  atlas.endwall_ice_izba = bakeIceIzbaFacade();

  const bakeIceSculpture = (kind) => {
    const W = 96, H = 128;
    const c = makeCanvas(W, H);
    const x = c.ctx;
    // Glowing stepped crystal pedestal plinth
    const pg = x.createLinearGradient(0, 96, 0, 126);
    pg.addColorStop(0, '#9bf2ff');
    pg.addColorStop(1, '#2678ab');
    x.fillStyle = '#133a5c';
    x.fillRect(16, 96, 64, 30);
    x.fillStyle = pg;
    x.fillRect(18, 98, 60, 26);
    x.fillStyle = '#ffeb99';
    x.fillRect(24, 100, 48, 4); // warm LED uplight bar!
    x.fillStyle = 'rgba(255,255,255,0.55)';
    x.fillRect(18, 98, 60, 2);

    // Crystal body gradient
    const bg = x.createLinearGradient(16, 16, 80, 98);
    bg.addColorStop(0, '#e8fbff');
    bg.addColorStop(0.42, '#6cdcf7');
    bg.addColorStop(1, '#1e83b8');
    x.fillStyle = bg;
    x.strokeStyle = '#124066';
    x.lineWidth = 2;

    if (kind === 'babr') {
      // Mythical Siberian Ice Babr standing heroically on crystal plinth
      x.beginPath();
      x.moveTo(22, 96); x.lineTo(20, 62); x.lineTo(30, 48); x.lineTo(34, 30);
      x.lineTo(44, 24); x.lineTo(54, 32); x.lineTo(66, 36); x.lineTo(78, 52);
      x.lineTo(74, 72); x.lineTo(72, 96); x.lineTo(58, 96); x.lineTo(54, 76);
      x.lineTo(40, 76); x.lineTo(36, 96);
      x.closePath();
      x.fill(); x.stroke();
      // Ice mane & tail swirl highlight
      x.fillStyle = 'rgba(255,255,255,0.62)';
      x.beginPath(); x.moveTo(30, 48); x.lineTo(44, 26); x.lineTo(48, 52); x.closePath(); x.fill();
    } else if (kind === 'nerpa') {
      // Cute sculpted Ice Baikal Nerpa leaping over frozen wave
      x.beginPath();
      x.moveTo(16, 96); x.quadraticCurveTo(22, 66, 48, 60);
      x.quadraticCurveTo(72, 54, 80, 96); x.closePath();
      x.fill(); x.stroke();
      x.fillStyle = '#d4f8ff';
      x.beginPath();
      x.ellipse(48, 52, 22, 16, -0.35, 0, Math.PI * 2);
      x.fill(); x.stroke();
      x.beginPath(); x.arc(34, 36, 11, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#124066';
      x.fillRect(29, 32, 3, 3);
      x.fillRect(36, 33, 3, 3);
    } else {
      // Tall mystical Ice Shaman / Dragon Crystal Obelisk
      x.beginPath();
      x.moveTo(32, 96); x.lineTo(26, 62); x.lineTo(34, 32); x.lineTo(48, 10);
      x.lineTo(62, 32); x.lineTo(70, 62); x.lineTo(64, 96);
      x.closePath();
      x.fill(); x.stroke();
      // Glowing golden-amber carved spirit sun core inside crystal obelisk
      const sg = x.createRadialGradient(48, 50, 2, 48, 50, 18);
      sg.addColorStop(0, '#fff7b0');
      sg.addColorStop(0.55, '#4ef5ff');
      sg.addColorStop(1, 'rgba(78,245,255,0)');
      x.fillStyle = sg;
      x.beginPath(); x.arc(48, 50, 18, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.68)';
      x.beginPath(); x.moveTo(48, 12); x.lineTo(38, 52); x.lineTo(48, 92); x.closePath(); x.fill();
    }
    return { canvas: c.canvas, w: W, h: H, loaded: true };
  };
  atlas.ice_sculpture_babr = bakeIceSculpture('babr');
  atlas.ice_sculpture_nerpa = bakeIceSculpture('nerpa');
  atlas.ice_sculpture_shaman = bakeIceSculpture('shaman');

  if (typeof Image !== 'undefined') {
    loadSpriteInPlace(atlas.eternal_flame_star, './assets/eternal_flame_star_pixel.png', false, (t) => {
      for (let f = 0; f < 4; f++) {
        atlas[`eternal_flame_${f}`] = buildEternalFlameFrame(t.canvas, f);
      }
      atlas.eternal_flame = atlas.eternal_flame_0;
    });
    loadSpriteInPlace(atlas.ges_crane, './assets/ges_crane_pixel.png', false);
    loadSpriteInPlace(atlas.ges_tower, './assets/ges_tower_pixel.png', false);
    loadSpriteInPlace(atlas.stela_baikal_ring, './assets/stela_baikal_ring_pixel.png', false);
    // Load Buryat Datsan Chinatown & Bokhan village/pasture sprites from single 4x2 Nano Banana sheet
    // PLUS zero-quota orthogonal wall crops for true 3D pagodas, dugans & low 3D octagonal yurts!
    const cropCanvasRegion = (srcCanvas, x0f, y0f, x1f, y1f, outW, outH) => {
      const c = makeCanvas(outW, outH);
      const sw = srcCanvas.width;
      const sh = srcCanvas.height;
      const sx = Math.floor(x0f * sw);
      const sy = Math.floor(y0f * sh);
      const cw = Math.max(1, Math.round((x1f - x0f) * sw));
      const ch = Math.max(1, Math.round((y1f - y0f) * sh));
      c.ctx.drawImage(srcCanvas, sx, sy, cw, ch, 0, 0, outW, outH);
      return { canvas: c.canvas, w: outW, h: outH, loaded: true };
    };
    const composeEndwallBays = (srcCanvas, leftRange, rightRange, y0f, y1f, outW, outH) => {
      const c = makeCanvas(outW, outH);
      const sw = srcCanvas.width;
      const sh = srcCanvas.height;
      const sy = Math.floor(y0f * sh);
      const ch = Math.max(1, Math.round((y1f - y0f) * sh));
      const halfW = Math.floor(outW / 2);
      const lsx = Math.floor(leftRange[0] * sw);
      const lcw = Math.max(1, Math.round((leftRange[1] - leftRange[0]) * sw));
      const rsx = Math.floor(rightRange[0] * sw);
      const rcw = Math.max(1, Math.round((rightRange[1] - rightRange[0]) * sw));
      c.ctx.drawImage(srcCanvas, lsx, sy, lcw, ch, 0, 0, halfW, outH);
      c.ctx.drawImage(srcCanvas, rsx, sy, rcw, ch, halfW, 0, outW - halfW, outH);
      return { canvas: c.canvas, w: outW, h: outH, loaded: true };
    };

    loadSpriteInPlace(atlas.datsan, './assets/datsan_pagoda_pixel.png', false, (loaded) => {
      atlas.facade_pagoda_wall = cropCanvasRegion(loaded.canvas, 0.140, 0.610, 0.860, 0.930, 144, 72);
      atlas.endwall_pagoda_wall = composeEndwallBays(loaded.canvas, [0.140, 0.380], [0.620, 0.860], 0.610, 0.930, 96, 72);
      atlas.facade_pagoda_upper = cropCanvasRegion(loaded.canvas, 0.235, 0.325, 0.765, 0.465, 112, 44);
    });
    loadSpriteInPlace(atlas.datsan_dugan, './assets/datsan_dugan_pixel.png', false, (loaded) => {
      atlas.facade_dugan_wall = cropCanvasRegion(loaded.canvas, 0.140, 0.580, 0.860, 0.930, 128, 64);
      atlas.endwall_dugan_wall = composeEndwallBays(loaded.canvas, [0.140, 0.395], [0.605, 0.860], 0.580, 0.930, 96, 64);
    });
    loadSpriteInPlace(atlas.buddhist_stupa, './assets/buddhist_stupa_pixel.png', false);
    loadSpriteInPlace(atlas.datsan_altar, './assets/datsan_altar_pixel.png', false);
    loadSpriteInPlace(atlas.yurt, './assets/yurt_pixel.png', false, (loaded) => {
      atlas.tex_yurt_wall = cropCanvasRegion(loaded.canvas, 0.055, 0.455, 0.335, 0.935, 56, 64);
      atlas.tex_yurt_door = cropCanvasRegion(loaded.canvas, 0.355, 0.455, 0.645, 0.985, 56, 68);
    });

    // Newly sliced 2x2 Siberian Architecture Sheet (Datsan Gate, Roadside Kiosk, 2 New Irkutsk 3D Izbas!)
    atlas.datsanGate = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    loadSpriteInPlace(atlas.datsanGate, './assets/datsan_gate_pixel.png', false);
    atlas.facade_kiosk = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    atlas.endwall_kiosk = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    loadSpriteInPlace(atlas.facade_kiosk, './assets/facade_kiosk_pixel.png', false, (loaded) => {
      atlas.endwall_kiosk = composeEndwallBays(loaded.canvas, [0.05, 0.24], [0.76, 0.95], 0.14, 0.96, 80, 140);
    });
    atlas.facade_izba_mansion = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    atlas.endwall_izba_mansion = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    atlas.roof_izba_mansion = null;
    loadSpriteInPlace(atlas.facade_izba_mansion, './assets/facade_izba_mansion_pixel.png', false, (loaded) => {
      const origCanvas = loaded.canvas;
      const origW = loaded.w;
      const origH = loaded.h;
      const ew = composeEndwallBays(origCanvas, [0.36, 0.62], [0.64, 0.90], 0.14, 0.99, 112, 192);
      ew.wallStartFrac = 0.04;
      ew.wallLeftFrac = 0;
      ew.wallRightFrac = 1;
      ew.hasIntegratedRoof = false;
      atlas.endwall_izba_mansion = ew;
      atlas.roof_izba_mansion = cropCanvasRegion(origCanvas, 0.30, 0.03, 0.74, 0.135, 96, 36);
      const wallOnly = cropCanvasRegion(origCanvas, 0.07, 0.14, 0.93, 1.0, origW, Math.round(origH * 0.86));
      loaded.canvas = wallOnly.canvas;
      loaded.w = wallOnly.w;
      loaded.h = wallOnly.h;
      loaded.wallStartFrac = 0.0;
      loaded.wallLeftFrac = 0.0;
      loaded.wallRightFrac = 1.0;
    });
    atlas.facade_izba_carved = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    atlas.endwall_izba_carved = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    atlas.roof_izba_carved = null;
    loadSpriteInPlace(atlas.facade_izba_carved, './assets/facade_izba_carved_pixel.png', false, (loaded) => {
      const origCanvas = loaded.canvas;
      const origW = loaded.w;
      const origH = loaded.h;
      const ew = composeEndwallBays(origCanvas, [0.10, 0.34], [0.66, 0.90], 0.28, 0.99, 112, 134);
      ew.wallStartFrac = 0.04;
      ew.wallLeftFrac = 0;
      ew.wallRightFrac = 1;
      ew.hasIntegratedRoof = false;
      atlas.endwall_izba_carved = ew;
      atlas.roof_izba_carved = cropCanvasRegion(origCanvas, 0.25, 0.04, 0.75, 0.24, 96, 48);
      const wallOnly = cropCanvasRegion(origCanvas, 0.07, 0.245, 0.93, 1.0, origW, Math.round(origH * 0.755));
      loaded.canvas = wallOnly.canvas;
      loaded.w = wallOnly.w;
      loaded.h = wallOnly.h;
      loaded.wallStartFrac = 0.0;
      loaded.wallLeftFrac = 0.0;
      loaded.wallRightFrac = 1.0;
      refreshRetroBuildingTexture('facade_retro_izba_carved');
      refreshRetroBuildingTexture('endwall_retro_izba_carved');
    });

    // Newly sliced 2x2 Retrowave & Vaporwave 3D Building Facades
    loadSpriteInPlace(atlas.facade_retro_tower, './assets/facade_retro_tower_pixel.png', false);
    loadSpriteInPlace(atlas.facade_retro_arcade, './assets/facade_retro_arcade_pixel.png', false);
    loadSpriteInPlace(atlas.facade_vapor_plaza, './assets/facade_vapor_plaza_pixel.png', false);
    loadSpriteInPlace(atlas.facade_vapor_atrium, './assets/facade_vapor_atrium_pixel.png', false);

    // Newly sliced 2x2 Baikal Wildlife & Props
    loadSpriteInPlace(atlas.babr_runner_0, './assets/babr_runner_0_pixel.png', false);
    loadSpriteInPlace(atlas.babr_runner_1, './assets/babr_runner_1_pixel.png', false);
    loadSpriteInPlace(atlas.nerpa_rock, './assets/nerpa_rock_pixel.png', false);
    loadSpriteInPlace(atlas.sup_rider, './assets/sup_rider_pixel.png', false);

    // 1 ritual pole PNG -> 5 Tibetan-Buryat birth-year/element flag colors (0 extra Nano Banana calls!)
    const sergeMaster = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    loadSpriteInPlace(sergeMaster, './assets/serge_flag_pixel.png', false, (loaded) => {
      const variants = {
        serge_pole_blue: null,
        serge_pole_white: [244, 247, 252],
        serge_pole_red: [226, 54, 38],
        serge_pole_green: [36, 166, 77],
        serge_pole_yellow: [242, 196, 36],
      };
      for (const [key, rgb] of Object.entries(variants)) {
        const c = makeCanvas(loaded.w, loaded.h);
        c.ctx.drawImage(loaded.canvas, 0, 0);
        if (rgb) {
          const img = c.ctx.getImageData(0, 0, loaded.w, loaded.h);
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128) continue;
            const r = d[i], g = d[i + 1], b = d[i + 2];
            // Only recolor saturated royal-blue flag & khadag scarf pixels (keep wood brown intact!)
            if (b > r + 26 && b > g + 8) {
              const lum = Math.min(1.25, Math.max(0.28, (0.299 * r + 0.587 * g + 0.114 * b) / 138));
              d[i] = Math.min(255, Math.round(rgb[0] * lum));
              d[i + 1] = Math.min(255, Math.round(rgb[1] * lum));
              d[i + 2] = Math.min(255, Math.round(rgb[2] * lum));
            }
          }
          c.ctx.putImageData(img, 0, 0);
        }
        atlas[key] = { canvas: c.canvas, w: loaded.w, h: loaded.h, loaded: true };
      }
      atlas.serge_pole = atlas.serge_pole_blue;
    });

    // 2 grazing cow PNGs -> 4 Siberian coats x 2 flips = 16 unique cow variants (0 extra quota!)
    const cowA = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    const cowB = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    const rebuildCows = () => {
      const poses = [cowA.loaded ? cowA : null, cowB.loaded ? cowB : null];
      if (!poses[0] && !poses[1]) return;
      const p0 = poses[0] || poses[1];
      const p1 = poses[1] || poses[0];
      const recolorCow = (src, coatIdx, flipX) => {
        const c = makeCanvas(src.w, src.h);
        if (flipX) {
          c.ctx.translate(src.w, 0);
          c.ctx.scale(-1, 1);
        }
        c.ctx.drawImage(src.canvas, 0, 0);
        if (coatIdx !== 0) {
          const img = c.ctx.getImageData(0, 0, src.w, src.h);
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128) continue;
            const r = d[i], g = d[i + 1], b = d[i + 2];
            // Target warm brown/chestnut coat patches (skip green grass, dark ink outlines & white felt!)
            const isGreenGrass = g > r + 10 && g > b + 10;
            const isBrownPatch = !isGreenGrass && r > b + 20 && r > g + 6 && r < 228 && (r + g + b) > 120;
            if (!isBrownPatch) continue;
            if (coatIdx === 1) {
              // Black-and-white Holstein
              const k = Math.max(0.18, (r * 0.3 + g * 0.5 + b * 0.2) / 210);
              d[i] = Math.round(42 * k);
              d[i + 1] = Math.round(46 * k);
              d[i + 2] = Math.round(56 * k);
            } else if (coatIdx === 2) {
              // Russet-red Simmental
              d[i] = Math.min(255, Math.round(r * 1.12));
              d[i + 1] = Math.max(0, Math.round(g * 0.72));
              d[i + 2] = Math.max(0, Math.round(b * 0.62));
            } else if (coatIdx === 3) {
              // Pale cream/tan Siberian coat
              d[i] = Math.min(255, Math.round(r * 1.18 + 26));
              d[i + 1] = Math.min(255, Math.round(g * 1.24 + 28));
              d[i + 2] = Math.min(255, Math.round(b * 1.28 + 32));
            }
          }
          c.ctx.putImageData(img, 0, 0);
        }
        return { canvas: c.canvas, w: src.w, h: src.h, loaded: true };
      };
      for (let i = 0; i < 16; i++) {
        const coatIdx = i & 3;
        const pose = (i & 4) === 0 ? p0 : p1;
        const flipX = (i & 8) !== 0;
        atlas[`cow_butt_${i}`] = recolorCow(pose, coatIdx, flipX);
      }
    };
    loadSpriteInPlace(cowA, './assets/cow_butt_a_pixel.png', false, rebuildCows);
    loadSpriteInPlace(cowB, './assets/cow_butt_b_pixel.png', false, rebuildCows);
    const taigaMaster = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    const greenMaster = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
    const rebuildForest = () => {
      if (taigaMaster.loaded) {
        buildForestWallVariants(atlas, taigaMaster.canvas, greenMaster.loaded ? greenMaster.canvas : null);
      } else if (greenMaster.loaded) {
        buildForestWallVariants(atlas, greenMaster.canvas, greenMaster.canvas);
      }
    };
    loadSpriteInPlace(taigaMaster, './assets/forest_wall_taiga_pixel.png', false, rebuildForest);
    loadSpriteInPlace(greenMaster, './assets/forest_wall_green_pixel.png', false, rebuildForest);

    // Load all 24 generated Nano Banana NPC traffic vehicle pairs (48 PNGs, rear + oncoming front, zero 404s!)
    const generatedTrafficIds = [
      'aerocity', 'paz_ufo', 'vaz2102', 'mark2',
      'fura_ru', 'lesovoz', 'niva', 'pajero4',
      'hiace', 'transit', 'bukhanka', 'khivus',
      'lc100', 'kozel', 'daihatsu', 'corolla',
      'istana45', 'kitt', 'delorean', 'testarossa',
      'mustang67', 'impala67', 'vapor_merc', 'vapor_cabrio',
    ];
    for (const id of generatedTrafficIds) {
      const carKey = `car_${id}`;
      const rearSlot = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
      loadSpriteInPlace(rearSlot, `./assets/traffic_${id}_rear.png`, false, (loaded) => {
        atlas[carKey] = loaded;
        atlas[`${carKey}_0`] = loaded;
        atlas[`${carKey}_-1`] = loaded;
        atlas[`${carKey}_1`] = loaded;
      });
      const frontSlot = { canvas: makeCanvas(1, 1).canvas, w: 1, h: 1, loaded: false };
      loadSpriteInPlace(frontSlot, `./assets/traffic_${id}_front.png`, false, (loaded) => {
        atlas[`${carKey}_front`] = loaded;
        atlas[`${carKey}_front_0`] = loaded;
        atlas[`${carKey}_front_-1`] = loaded;
        atlas[`${carKey}_front_1`] = loaded;
      });
    }
  }

  atlas.getTrafficSprite = function getTrafficSprite(key, viewAngle = 0, oncoming = false) {
    const a = Math.max(-1, Math.min(1, Math.round(viewAngle)));
    if (oncoming) {
      return atlas[`${key}_front_${a}`] || atlas[`${key}_front`] || atlas[`${key}_${a}`] || atlas[key];
    }
    return atlas[`${key}_${a}`] || atlas[key];
  };

  // Lazy-cache HD 336x224 player cars (pre-warm CR-V straight-pitch + 1 Camry frame for instant boot!)
  const crvDef = getVehicle('crv_re');
  for (let s = -3; s <= 3; s++) {
    atlas[`crv_${s}_0_0_0`] = drawHondaCRV(s, false, 0, 0, crvDef.plateText);
    atlas[`crv_${s}_0_0`] = atlas[`crv_${s}_0_0_0`];
    atlas[`crv_${s}_0`] = atlas[`crv_${s}_0_0_0`];
  }
  const camryDef = getVehicle('camry_xv50_us');
  atlas.camry_0_0_0_0 = drawToyotaCamryXV50(0, false, 0, 0, camryDef.plateText);

  // Load 16-bit Nano Banana photo sprites for ALL vehicles in VEHICLE_PHOTO_SPECS & hot-swap cache!
  const vehiclePhotoFrames = {};
  const clearVehicleCache = (prefix) => {
    for (const k of Object.keys(atlas)) {
      if (k.startsWith(`${prefix}_`)) delete atlas[k];
    }
  };
  for (const [vid, spec] of Object.entries(VEHICLE_PHOTO_SPECS)) {
    const slots = spec.files.map((file) => {
      const c = makeCanvas(1, 1);
      return { canvas: c.canvas, w: 1, h: 1, loaded: false, file };
    });
    vehiclePhotoFrames[vid] = slots;
    if (typeof Image !== 'undefined') {
      slots.forEach((slot) => {
        loadSpriteInPlace(slot, slot.file, false, () => {
          clearVehicleCache(spec.prefix);
        });
      });
    }
  }

  atlas.getPlayerCar = function getPlayerCar(vehicleId = 'crv_re', steerIndex = 0, braking = false, wheelPhase = 0, pitchIndex = 0) {
    const vehicle = getVehicle(vehicleId);
    const clamped = Math.max(-3, Math.min(3, Math.round(steerIndex)));
    const b = braking ? 1 : 0;
    const wp = wheelPhase ? 1 : 0;
    const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));
    const prefix = vehicle.spriteKeyPrefix || 'crv';
    const key = `${prefix}_${clamped}_${b}_${wp}_${pt}`;
    if (!atlas[key]) {
      const spec = VEHICLE_PHOTO_SPECS[vehicle.id];
      const frames = vehiclePhotoFrames[vehicle.id];
      const photoFrame = spec && frames
        ? composeVehiclePhotoFrame(spec, frames, clamped, b === 1, wp, pt, vehicle.plateText)
        : null;
      if (photoFrame) {
        atlas[key] = photoFrame;
      } else if (vehicle.id === 'camry_xv50_us') {
        atlas[key] = drawToyotaCamryXV50(clamped, b === 1, wp, pt, vehicle.plateText);
      } else if (vehicle.id === 'nissan_teana_j32') {
        atlas[key] = drawNissanTeanaJ32(clamped, b === 1, wp, pt, vehicle.plateText);
      } else if (vehicle.id === 'skoda_yeti_5l') {
        atlas[key] = drawSkodaYeti5L(clamped, b === 1, wp, pt, vehicle.plateText);
      } else {
        atlas[key] = drawHondaCRV(clamped, b === 1, wp, pt, vehicle.plateText);
      }
    }
    return atlas[key];
  };

  atlas.getPlayerCRV = function getPlayerCRV(steerIndex = 0, braking = false, wheelPhase = 0, pitchIndex = 0) {
    return atlas.getPlayerCar('crv_re', steerIndex, braking, wheelPhase, pitchIndex);
  };

  return atlas;
}
