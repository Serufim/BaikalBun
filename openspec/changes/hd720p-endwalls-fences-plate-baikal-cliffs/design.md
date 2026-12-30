# Design: 720p Render, Smooth Fences, Illustrated End-Walls, HD Rounded CR-V III & Solid Cliffs

## 1. 720p Resolution & Virtual-360p CRT Preservation
- `INTERNAL_WIDTH = 1280`, `INTERNAL_HEIGHT = 720` in `src/config.js`.
- In `src/engine/crt.js`: define `vec2 crtRes = min(uSourceSize, vec2(640.0, 360.0));` in `FRAGMENT_SHADER` so bloom tap distance, horizontal scanlines (`ARCADE` and `SOFT`), and RGB phosphor triad frequency stay locked to authentic retro 360p proportions while `CRT: OFF` renders crisp native `1280×720` (`gl.NEAREST`). Fallback 2D scanline step uses `Math.max(2, Math.round(ch / 360))`.
- In `src/engine/renderer.js`: introduce `const RES_SCALE = INTERNAL_WIDTH / 640;` (`2.0`). Multiply sprite scale factors (`_drawSprite`, `_drawTrafficCar`, `_drawTunnelPortal`), fixed-pixel offsets (shake, car shift/bounce/slope, flames, headlights, particles, stars, snow), and LOD width thresholds by `RES_SCALE` so physical on-screen sizes stay identical. Store fractional `p.screen.yf` alongside rounded `p.screen.y` for smooth side-geometry projection.

## 2. Smooth 3D-Projected Orange City Fences
- `src/engine/road.js`: set Irkutsk city fence pattern to `(i % 33) < 27` (9 complete 3-segment sections followed by a 6-segment gap), snapped cleanly around `inEmbankment`, `inBabrPlaza`, and 3 segments clear of tunnels / Moscow Gates.
- `src/engine/renderer.js`: compute `valid3DSide` allowing `seg.p2.screen.y <= seg.p1.screen.y && seg.p2.screen.y < seg.clip` for cliffs, guardrails, and city fences. Rewrite `_drawCityFence` to project continuous top/upper-inner/bottom rails, capped posts at `index % 3 === 0` (and closing posts when `nextSeg` has no fence), and twin Irkutsk quarter-arches via perspective interpolation `fp(u, v)` with zero vertical `drawImage` stair-stepping.

## 3. Illustrated Building End-Walls & Roof Alignment
- Generated genuine orthographic flat straight-on Nano Banana end-wall PNGs (`public/assets/endwall_izba_pixel.png` `256×210`, `public/assets/endwall_terem_pixel.png` `256×216`, `public/assets/endwall_stalinka_pixel.png` `200×240`) with magenta `#FF00FF` flood-fill transparency, despill fringe removal, and 4×4 Bayer 48-color quantization. Stalinka `_terracotta` and `_cream` end-walls are derived automatically via `buildStalinkaColorVariant`.
- Removed `synthesizeEndwallFromFacade` (which caused shutter-stripe tiling artifacts). Image-generator quota hit HTTP 429 (`RESOURCE_EXHAUSTED`) before the two Khrushchevka end-walls could be generated, so `drawEndwallKhrush` uses crisp square `192×192` Bayer-dithered panel/brick textures with zero HTTP 404s.
- Calibrated `pickIrkutskBuildingType` building `width` in `src/engine/road.js` (`izba`: `0.94..1.08`, `terem`: `1.02..1.16`, `stalinka_4f`: `0.88..1.00`, `merchant_2f`: `0.54..0.62`, `khrushchevka_*`: `0.96..1.10`) so screen `fW / fH = (width * 2000 / height) * (16 / 9)` matches each end-wall's natural aspect ratio 1:1 with zero horizontal stretching.
- In `_drawBuilding3D`, `endTex.hasIntegratedRoof` aligns `wallStartFrac` flush to `[nTopY..nBotY]` while tinting side-shadow/fog via offscreen `this._endwallTintCanvas` (`source-atop`, subtle cool shade `#161e2e` at `alpha = 0.09` preserving facade vibrance), and matches `peakRatio` flush to the gable apex.
- Locked reusable asset pipeline in `scripts/convert_pixel_asset.py` (`--ref-palette` extracts exact companion `facade_*_pixel.png` palette with Bayer `bayer_scale=2` quantization) and `scripts/asset-style-guide.md`.
- Upgraded procedural `drawBirch`, `drawPine`, and `drawLarch` foliage in `src/assets/sprites.js` to textured golden-hour 16-bit pixel-art clusters matching `irkutsk_skyline_pixel.png` and `taiga_skyline_pixel.png`, and warm-harmonized Irkutsk orange fence tones (`#e25c28` / `#f79558` / `#a33714`, ink `#331a14`).
- In `_drawCityFence`, clipped decorative quarter-arches/spokes strictly inside `[fp(0, 0.18), fp(1, 0.18), fp(1, 0.74), fp(0, 0.74)]` with `lineCap = 'butt'` and drew horizontal rails & capped posts after the clipped arches.

## 4. HD 720p Rounded Honda CR-V III & 3D Curved `TULUPOFF` Plate
- Upscale `drawHondaCRV` to `336×224` (`S = 2`, `cx = 168`, `baseY = 198`) and keep on-screen dimensions identical in `_drawPlayerCar` via `scale = (INTERNAL_WIDTH * 0.205) / 232`.
- Lazy-cache CR-V frames in `atlas.getPlayerCRV`, pre-warming only `s = -3..3, b = 0, wp = 0, pt = 0` at startup.
- Apply convex horizontal curvature `rearZ(nx, baseZ) = baseZ + 0.115 * nx * nx` and slightly tucked lower corner widths (`±0.95` widest haunch -> `±0.92` painted bumper -> `±0.80` lower cladding base) across rear contour, tailgate, glass, taillights, chrome garnish, plate well, bumper shelf, reflectors, cladding, and diffuser so the rear blends organically into the rear fenders (`x = ±0.94`) with zero protruding/boxy edges.
- Render `TULUPOFF` onto a crisp `78×18` offscreen mini-canvas and project it across `20` vertical quads using `makeCarProjector` along `rearZ(u * 0.31, ...)` so it rotates, tilts with roll, foreshortens with yaw, and hugs the curved tailgate. Pass the projected plate bounding box into `applyIllustratedPixelStyle`'s `excludeRects`.

## 5. Solid Continuous Baikal & Serpentine Cliffs
- Add a post-pass in `src/engine/road.js` computing continuous `cliffLeftH1/H2` and `cliffRightH1/H2` with exact boundary equality `seg[i].cliffLeftH2 === seg[i+1].cliffLeftH1` and smooth 6-segment entry/exit ramps outside tunnels.
- In `src/engine/renderer.js`, gate `_drawCliffWall` on `valid3DSide`, pass actual `(h1Mult, h2Mult)` from `cliffLeftH1/H2` or `cliffRightH1/H2`, use fractional `yf` with `+1.5px` bottom overlap, and anchor the outer cliff upland solidly to the screen edge (`-4` or `INTERNAL_WIDTH + 4`) with a cohesive forested crest ribbon.
