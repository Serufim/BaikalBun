# Proposal: 720p HD Render, Smooth Orange Fences, Illustrated End-Walls, Rounded HD CR-V III + 3D Curved Plate, and Solid Baikal Cliffs

## Why
Visual inspection of the latest Irkutsk, Bokhan, and Baikal Coast builds surfaced five distinct visual bugs plus a rear-silhouette critique on the Honda CR-V III:
1. Low `640×360` internal render resolution made angled fences, thin rooflines, and road markings look jagged when upscaled to `1280×720`.
2. Irkutsk orange pedestrian fences exhibited broken/missing chunks and stair-stepped vertical strips because `valid3D` dropped distant segments where `y2 === y1`, fence runs were not divisible by 3 segments, and `_drawCityFence` used axis-aligned vertical `drawImage` slices.
3. Building end-walls (`endwall_*`) still used flat procedural boxes with vector triangle gables that clashed sharply with the rich 16-bit Nano Banana street facades (`facade_*_pixel.png`).
4. On the Honda CR-V III, the `TULUPOFF` license plate was drawn as a flat screen-aligned rectangle that refused to rotate, tilt, or curve with the tailgate during turns, and the rear outer corners/bumper flared out too boxy instead of rounding smoothly forward like the real RE facelift rear photo.
5. On Lake Baikal (`baikal_coast`) right bends, cliffs tore open into see-through venetian-blind slats and floating green crest loops due to `valid3D` skipping `y2 === y1`, reading non-existent `seg.cliffHeight`, using a single cliff height per segment, and bounding the outer edge at `3.5 * w` instead of anchoring solidly to screen edges.

## What Changes
- **Native 720p Internal Render + Virtual 360p CRT**: Raise `INTERNAL_WIDTH/HEIGHT` to `1280×720`, keep `CRT: OFF` razor-sharp at native 720p, and lock CRT scanlines/aperture grille/bloom in `src/engine/crt.js` to virtual `vec2(640.0, 360.0)` to preserve authentic retro CRT look without moire. Scale fixed pixel offsets, sprite scale factors, particle sizes, stars, snow, flames, and LOD thresholds via `RES_SCALE = INTERNAL_WIDTH / 640`.
- **Smooth 3D-Projected Irkutsk Orange Fences**: Make Irkutsk city fence runs exact multiples of 3 segments (`(i % 33) < 27`, clear of tunnels/Moscow Gates), allow `y2 <= y1` via `valid3DSide`, and rewrite `_drawCityFence` as smooth perspective-projected 3D vector rails, capped joint posts (plus closing posts at run ends), and twin Irkutsk quarter-arches.
- **Illustrated Building End-Walls (`endwall_*`) & Clean Roof Alignment**: Generate matching orthographic 16-bit end-wall PNGs sequentially via Nano Banana (`endwall_izba_pixel.png`, `endwall_terem_pixel.png`, `endwall_stalinka_pixel.png` with automatic terracotta/cream derivation, `endwall_khrush_panel_pixel.png`, `endwall_khrush_brick_pixel.png`), plus a facade-tile synthesis fallback if capacity returns HTTP 503. Update `_drawBuilding3D` to align `wallStartFrac` flush to `nTopY` and composite fog strictly via offscreen `source-atop`, skipping crude procedural triangle gables when end-walls include integrated roofs.
- **HD 720p Rounded Honda CR-V III + 3D Curved `TULUPOFF` Plate**: Double player CR-V sprite resolution to `336×224` with lazy caching (pre-warming straight-pitch turn frames on startup), add convex plan-view curvature `rearZ(nx, baseZ) = baseZ + 0.115 * nx * nx` and tucked lower bumper/cladding corners so the rear wraps smoothly into the side fenders without protruding/boxy edges, and project `TULUPOFF` column-by-column across the curved tailgate through `makeCarProjector`. Add `?steer=<val>` URL debug support in `src/main.js`.
- **Solid Continuous Baikal & Serpentine Cliffs**: Add a boundary-continuity pass in `src/engine/road.js` computing `cliffLeftH1/H2` and `cliffRightH1/H2` (`seg[i].cliffLeftH2 === seg[i+1].cliffLeftH1`), allow `y2 <= y1` via `valid3DSide`, fix `renderer.js` to read actual `cliffLeftH1/H2` / `cliffRightH1/H2`, and anchor the solid cliff upland mass to the screen edge (`x = -4` / `INTERNAL_WIDTH + 4`) with fractional `y` overlap and a continuous forested crest cap.

## Impact
- `src/config.js`
- `src/engine/crt.js`
- `src/engine/road.js`
- `src/engine/renderer.js`
- `src/assets/sprites.js`
- `src/main.js`
- `public/assets/endwall_*_pixel.png` (for sequentially generated end-walls that succeed without HTTP 503)
