# Tasks

- [x] Rebalance default audio mix (`musicGain = 0.84`, `sfxGain = 0.42`, softened engine/nitro) and add `MUSIC VOL` / `SFX VOL` settings rows
- [x] Remove road nitro canister spawns (`src/engine/road.js`)
- [x] Track `elapsedTime`, `topSpeedKmh`, `nearMissCount` and upgrade `renderEndScreen` finish telemetry
- [x] Slice `2×2` Nano Banana Call 1 (`datsan_gate_pixel.png`, `facade_kiosk_pixel.png`, `facade_izba_mansion_pixel.png`, `facade_izba_carved_pixel.png`, all `halo -> 0`)
- [x] Wire 2 new 3D izbas (`izba_mansion_2f`, `izba_carved_1f`) across Irkutsk, Bokhan, Listvyanka & Khuzhir
- [x] Implement `_drawKiosk3D` and place kiosks along Khuzhir on Olkhon (no fences)
- [x] Bake `olkhon_pine_wall_0..3` (0 quota) and build dense sandy stilt-pine forest corridors on Olkhon
- [x] Build 2 Baikal Ice Town zones with `_drawIceTownBuilding3D` (`ice_izba_3d`, `ice_column_3d`) and crystal sculptures (`babr`, `nerpa`, `shaman`)
- [x] Upgrade `_drawDatsanGate3D` to draw `datsan_gate_pixel.png`
- [x] Verify zero missing `./assets/*.png` links and passing `npm run build`
- [ ] Deferred (HTTP 503): optional Nano Banana Call 2 (`2×2` Baikal Ice Town crystal sheet to upgrade procedural Ice Town fallbacks)
