# Tasks

- [x] Remove `retrowave` & `vaporwave` from `LINEAR_ROUTE`, `ROUTE_PYRAMID`, `ROUTE_GRAPH` (`src/world/route.js`), `RADIO_MODES` (`src/config.js`), and clean `teleportToTunnel` (`src/main.js`)
- [x] Translate all stage names, subtitles, route pyramid tags (`ИРК/БОХ/БЙК/ОЛХ/ЛЁД`), `TRACK_SHORT_LABELS`, and Free-Roam `ЛЁД БАЙКАЛА` labels into Russian (`src/world/biomes.js`, `src/ui/hud.js`, `src/audio/midiMusic.js`, `src/freeroam/worldMap.js`)
- [x] Add Drift Phonk WebAudio voices (`cowbell`, `sub808`, `phonkPad`, `phonkKick`, `trapSnare`) and rewrite `buildIrkutskScore()` as a 36-bar `130 BPM` F# Phrygian Drift Phonk banger (`src/audio/midiMusic.js`)
- [x] Verify `validateAllScores()` reports `bad: 0` (IRKUTSK `bpm: 130, bars: 36`)
- [x] Run `npm run build` (`0` errors)
