# Tasks

- [x] Generate 1 dense `4×2` Nano Banana sheet (`buryat_datsan_pasture_spritesheet_1798623879231.jpg`)
- [x] Slice into 8 crisp transparent PNGs via `scripts/slice_datsan_sheet.py` and verify contact sheet
- [x] Wire PNGs + 5 birth-year flag colors + 16 cow variants in `src/assets/sprites.js`, `src/assets/extra_sprites.js`, `src/world/biomes.js`
- [x] Add 7-row `TRACK` selector to title menu (`src/ui/hud.js`, `src/main.js`, `src/engine/road.js`)
- [x] Replace Irkutsk roundabout with single-ribbon sharp turn to GES Dam keeping `stela_baikal_ring`
- [x] Expand Bokhan Datsan Chinatown with 3D entry/exit gates, animated spinning 3D Khurde galleries, 5-color poles, altars with smoke, continuous 3D village fences, volumetric yurts, and 3 cow pasture clearings
- [x] Upgrade `MidiMusicPlayer` with FM radio compressor, stereo panning, rock guitar/piano/organ/strings/brassSection/tuba, and rewrite `IRKUTSK` (`124 BPM`, 40 bars) & `BOKHAN` (`138 BPM`, 36 bars)
- [x] Validate MIDI scores (`bad: 0`) and `npm run build`
- [x] Verify visually in browser across Title Menu, Irkutsk sharp GES turn, Bokhan Datsan Chinatown, Khurde, villages & cow pastures (`0` console errors, `0` 404s, `FPS:119 1.7ms`)
- [ ] Deferred: traffic car Sheets 5–6 (`istana45` + Retrowave/Vaporwave cars)
