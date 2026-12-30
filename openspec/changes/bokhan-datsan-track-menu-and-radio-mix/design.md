# Design Notes

- **Sprite Sheet Slicing**: `scripts/slice_datsan_sheet.py` converts the raw JPEG via `ffmpeg` to PPM, locates the 3 vertical & 1 horizontal `#FFFFFF` valleys, flood-fills from borders (preserving dark-ink-outlined white stupas, yurts, and cows), strips isolated stray specks, applies 2-pass halo defringing, and outputs bottom-grounded PNGs in `public/assets/`.
- **Zero-Quota Variants (`src/assets/sprites.js`)**:
  - `serge_flag_pixel.png` -> 5 birth-year/element cloth recolors (`serge_pole_blue/white/red/green/yellow`), keeping carved wood brown intact.
  - `cow_butt_a_pixel.png` + `cow_butt_b_pixel.png` -> 4 Siberian coat palettes (spotted brown, Holstein black/white, Simmental russet, cream) × 2 flips = `cow_butt_0..15`.
- **Procedural 3D Structures (`src/engine/renderer.js`)**:
  - `_drawVillageFence3D`: 2-segment perspective-paired longitudinal timber fence (`offset ±1.38`) with blue-gold Buryat trim & post caps.
  - `_drawKhurdeGallery3D`: 4-segment bay pavilion (`offset ±1.48`) housing 3 rotating 3D bronze-copper-gold cylinders with `cos`-projected Tibetan mantra strips scrolling in real time (`timeSec`).
  - `_drawDatsanGate3D`: double-tier curved emerald-gold pagoda arch spanning `±1.32*w` with crimson pillars, `'ДАЦАН • БОХАН'` plaque, golden Soyombo finial, and 4 swaying silk lanterns.
  - `datsan_altar` sprites animate rising incense smoke wisps and flickering butter lamps.
- **Road Layout (`src/engine/road.js`)**:
  - `Road.reset(mode, startBiomeId)` starts directly on any stage of `LINEAR_ROUTE` with matching stage index and radio track.
  - Irkutsk `rA..rB` (`u ∈ [0.718..0.758]`) removes `s.roundabout` and uses a single-ribbon sharp left bend (`curve = -4.6 * sin(...)`) lined with outer `chevron_left` boards and `stela_baikal_ring` on the inner left apex (`-2.28`).
- **Audio Engine (`src/audio/midiMusic.js`)**:
  - Master `DynamicsCompressorNode (-14 dB, 4:1)` -> makeup gain `1.12` -> `output`.
  - Per-event stereo panning via `createStereoPanner()` (cleaned on `onended`).
