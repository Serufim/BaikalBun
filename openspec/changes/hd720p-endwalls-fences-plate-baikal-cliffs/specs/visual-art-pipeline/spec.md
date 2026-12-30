## Purpose

Defines illustrated 16-bit building end-walls matching street facades and clean roof/fog compositing without procedural gable mismatches or sky haze boxes.

## ADDED Requirements

### Requirement: Style-Matched Illustrated Building End-Walls
Building end-walls (`endwall_izba`, `endwall_terem`, `endwall_stalinka`, `endwall_khrush_panel`, `endwall_khrush_brick`, and Stalinka color variants) SHALL match the 16-bit illustrated warm-ink style of `facade_*_pixel.png` by using generated transparent PNGs when available or synthesizing end-walls directly from the loaded `facade_*_pixel.png` textures. Only existing PNG files on disk SHALL be requested via `loadSpriteInPlace`.

#### Scenario: Building end-wall with integrated roof
- **WHEN** an end-wall asset with `hasIntegratedRoof = true` renders on a 3D building in Irkutsk
- **THEN** its wall section aligns flush to `[nTopY..nBotY]` via `wallStartFrac`, its illustrated gable or balustrade rises above `nTopY` without crude procedural triangle gables or attic boxes, and side-shadow/fog compositing uses an offscreen `source-atop` buffer so zero haze boxes appear over the sky.

#### Scenario: Reference-palette locking and golden-hour foliage harmony
- **WHEN** external end-wall sprites are converted via `scripts/convert_pixel_asset.py --ref-palette <facade_png>` and rendered alongside procedural trees (`birch`, `pine`, `larch`)
- **THEN** end-walls match their companion street facade colors with subtle directional side shading (`#161e2e`, `alpha = 0.09`) and trees render as textured golden-hour pixel-art leaf/needle clusters matching the skyline style.
