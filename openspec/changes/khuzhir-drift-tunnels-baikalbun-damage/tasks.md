# Tasks: BAIKALBUN — Khuzhir, Tents, Granite Tunnels, Open Listvyanka, Drift Hairpins & Damage/Glitch

- [x] 1. Rebrand `<title>`, title logo, and finish banner to `BAIKALBUN` (`index.html`, `src/ui/hud.js`).
- [x] 2. Register `sign_khuzhir` (`ХУЖИР`) in `src/assets/sprites.js`, add non-collidable flags in `src/engine/physics.js`, and preserve it in `src/engine/road.js`.
- [x] 3. Add open fence-free **Khuzhir** village (`u ∈ [0.46..0.64]`) on `olkhon` with 18–22 low 3D Buryat yurts + 8–10 Irkutsk 3D wooden izbas/terems + `serge_pole_*` ritual poles (`src/engine/road.js`, `?seg=khuzhir` in `src/main.js`).
- [x] 4. Remove `villageFenceLeft` and suppress `guardrailLeft` along Listvyanka (`baikal_coast`, `u ∈ [0.34..0.56]`).
- [x] 5. Fix `baikal_ice` 3D fishing tent proportions (`cube`: `width: 0.30, wallH: 760, roofH: 290`, `dome`: `width: 0.36, wallH: 640, roofH: 420`) and add hub X-ribs / vent cap / snow skirt details (`src/engine/road.js`, `src/engine/renderer.js`).
- [x] 6. Tile `tex_cliff_baikal` / `tex_cliff_pass` onto `_drawTunnelPortal` headwalls (`evenodd` cutout + scalloped pine ridge crest) and subtle stone texture onto `_drawTunnelInterior` walls (`src/engine/renderer.js`).
- [x] 7. Add `_injectDriftHairpins` with early warning & dense apex outer chevrons across all biomes (`src/engine/road.js`).
- [x] 8. Implement Arcade HP bar, `applyCollisionDamage`, blood-red vignette + VHS glitch/CA + `1.55s` TV static-fill death animation -> `GAME OVER` (`ARCADE` only) and mild `~2.0s` light glitch shimmer (`FREE` mode) across `src/engine/physics.js`, `src/engine/traffic.js`, `src/engine/crt.js`, `src/ui/hud.js`, and `src/main.js`.
- [x] 9. Run `npm run build` and verify all updated zones + CRT damage/death/free-glitch flows in browser (0 console errors, 0 HTTP 404s, `< 5.5ms/frame`).
