# Proposal: Audio Mix + Volume Menu, 3D Kiosk, Olkhon Sandy Pine Forest, Ice Town Zones, 2 New 3D Izbas, Finish Telemetry & No Nitro Pickups

## Summary
1. **Audio Balance & Volume Controls (`src/audio/synth.js`, `src/ui/hud.js`, `src/main.js`):** Boosted music (`musicGain = 0.84 * musicVolume`, default `100%`) over softer SFX (`sfxGain = 0.84 * sfxVolume`, default `50%`, engine `×0.76`, nitro `0.14 → 0.085`), plus `MUSIC VOL` and `SFX VOL` settings rows persisted in `localStorage`.
2. **Removed Road Nitro Pickups (`src/engine/road.js`):** Eliminated collectible road N2O canisters so nitro is earned strictly through drifting & near-misses.
3. **Full Finish Telemetry (`src/engine/physics.js`, `src/engine/traffic.js`, `src/ui/hud.js`):** Tracks `elapsedTime`, `topSpeedKmh`, and `nearMissCount`; end screen displays `ВРЕМЯ ЗАЕЗДА`, `СР. / МАКС. СКОРОСТЬ`, `ДИСТАНЦИЯ`, `СЧЁТ`, `ОБГОНЫ / БАБРОВ СБИТО`, and the Russian route summary.
4. **2×2 Nano Banana Siberian Architecture Sheet (1 Call, 4 Halo-Free PNGs):**
   - `datsan_gate_pixel.png` — ornate Buryat Datsan Entry Arch wired into `_drawDatsanGate3D`.
   - `facade_kiosk_pixel.png` — cozy Siberian village roadside kiosk (`_drawKiosk3D` placed across Khuzhir).
   - `facade_izba_mansion_pixel.png` — 2-story dark-chocolate Irkutsk merchant mansion (`izba_mansion_2f`).
   - `facade_izba_carved_pixel.png` — 1-story weathered historic Irkutsk carved izba (`izba_carved_1f`).
   - Both new 3D izbas are mixed with the original 2 (`pickIzbaSpec`) across **Irkutsk, Bokhan, Listvyanka & Khuzhir**.
5. **Olkhon Dense Sandy Stilt-Pine Forest (`src/assets/sprites.js`, `src/engine/road.js`):** Baked `olkhon_pine_wall_0..3` from existing `stilt_tree_1/2` (0 quota) and added dense 2-depth pine corridors outside Khuzhir and coastal nerpa stretches.
6. **Baikal Ice Town Zones (`src/assets/sprites.js`, `src/engine/renderer.js`, `src/engine/road.js`):** 2 dazzling Ice Towns (`u ∈ [0.30..0.40]`, `[0.60..0.70]`) with crystal 3D ice izbas (`ice_izba_3d`), glowing faceted ice columns (`ice_column_3d`), and 16-bit procedural ice sculptures (`ice_sculpture_babr`, `ice_sculpture_nerpa`, `ice_sculpture_shaman`). *(Call 2 for Ice Town Nano Banana sheet hit `HTTP 503` — stopped immediately with clean procedural fallbacks and 0 404s.)*
