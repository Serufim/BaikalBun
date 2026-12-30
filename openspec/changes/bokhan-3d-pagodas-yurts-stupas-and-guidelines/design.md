# Design: 1/z 3D Architectural Primitives & Zero-Quota Texture Reuse

- **Projection**: All three new renderers share exact `1/z` inverse-perspective mapping:
  `t = (vLong * sN) / ((1 - vLong) * sF + vLong * sN)` matching `projectPoint`, eliminating near-plane linear warping.
- **Texture Reuse (0 API Calls)**:
  - `datsan_pagoda_pixel.png` (`196×186`) -> ground colonnade strip + stitched left/right endwall bays + upper-tier gallery strip.
  - `datsan_dugan_pixel.png` (`176×143`) -> crimson dugan wall strip + stitched side bays.
  - `yurt_pixel.png` (`168×130`) -> felt/meander cylinder wall swatch + carved crimson door panel.
- **Depth Ordering**: Background skyline (`Row 3`, `offset 3.45..3.85`) pushed into `seg.buildings3D` before promenade buildings (`Row 2`, `offset 1.96..2.18`). Each octagonal yurt & cone sorts its 8 facets far-to-near by average `vLong`.
- **Collision Lookback**: Expanded `physics.js` `buildings3D` lookback window from `8` to `14` segments so `span: 11` pagodas collide cleanly end-to-end.
