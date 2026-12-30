# BAIKAL RUN — Locked 16-Bit Asset Style Guide

All external sprites (facades, end-walls, landmarks, foliage) MUST follow these exact parameters so every asset blends seamlessly with `public/assets/irkutsk_skyline_pixel.png` and `public/assets/taiga_skyline_pixel.png`.

## 1. Locked Nano Banana Prompt Parameters
- **Art Style**: `16-bit Sega OutRunners / illustrated pixel-art architectural sprite, crisp pixel clusters, 4x4 Bayer dithering feel`
- **Outline**: Warm dark-ink contour (`#1b121c` / `#2a1d24`), NO pure `#000000` neon outlines
- **Lighting**: Warm golden-hour sunlight from the **upper-right**; cool desaturated slate-blue ambient shadows on lower-left surfaces
- **Projection**: Pure flat straight-on orthographic **2D elevation ONLY** (zero 3D perspective tilt, zero side walls, zero vanishing point)
- **Background**: `100% pure solid flat bright magenta (#FF00FF)` — zero sky, zero clouds, zero grass, zero ground shadow, zero trees, zero text, zero frame
- **Reference Lock**: When generating a building end-wall, explicitly match the exact wall siding, trim color, shutter hue, roof metal tone, and stone plinth of its companion `facade_*_pixel.png`.

## 2. Target Dimensions & Palette Locks
| Asset | Target Size | `--ref-palette` | Notes |
| --- | --- | --- | --- |
| `public/assets/endwall_izba_pixel.png` | `256×210` | `public/assets/facade_izba_pixel.png` | Brown round logs, green gable, white/mint shutters |
| `public/assets/endwall_terem_pixel.png` | `256×216` | `public/assets/facade_terem_pixel.png` | Teal-slate clapboard, dark slate gable, blue shutters |
| `public/assets/endwall_stalinka_pixel.png` | `200×240` | `public/assets/facade_stalinka_pixel.png` | Golden-ochre empire; terracotta & cream derived in JS |
| `public/assets/endwall_khrush_panel_pixel.png` | `220×220` | `public/assets/facade_khrush_panel_pixel.png` | Precast concrete panel seams, narrow stairwell strip |
| `public/assets/endwall_khrush_brick_pixel.png` | `220×220` | `public/assets/facade_khrush_brick_pixel.png` | Warm terracotta-ochre brick, pale lintels, no balconies |

## 3. Standard Conversion Commands
```bash
python3 scripts/convert_pixel_asset.py <raw_izba.jpg> public/assets/endwall_izba_pixel.png 256 210 --ref-palette public/assets/facade_izba_pixel.png
python3 scripts/convert_pixel_asset.py <raw_terem.jpg> public/assets/endwall_terem_pixel.png 256 216 --ref-palette public/assets/facade_terem_pixel.png
python3 scripts/convert_pixel_asset.py <raw_stalinka.jpg> public/assets/endwall_stalinka_pixel.png 200 240 --ref-palette public/assets/facade_stalinka_pixel.png
python3 scripts/convert_pixel_asset.py <raw_khrush_panel.jpg> public/assets/endwall_khrush_panel_pixel.png 220 220 --ref-palette public/assets/facade_khrush_panel_pixel.png
python3 scripts/convert_pixel_asset.py <raw_khrush_brick.jpg> public/assets/endwall_khrush_brick_pixel.png 220 220 --ref-palette public/assets/facade_khrush_brick_pixel.png
```
Always inspect each converted PNG via `read_file` before wiring it into `src/assets/sprites.js`, and verify zero HTTP 404s.

## 4. In-Engine Shade Harmonization (`src/engine/renderer.js`)
- End-wall directional shading uses subtle cool tint (`#161e2e` at `alpha = 0.09`) so white trim and colored shutters preserve facade vibrance while still separating planes in 3D.
- Irkutsk orange fences use warm golden-hour tones (`#e25c28` / `#f79558` / `#a33714`, ink `#331a14`).
