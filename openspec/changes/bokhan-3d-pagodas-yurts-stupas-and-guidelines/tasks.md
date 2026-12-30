# Tasks

- [x] Create `openspec/docs/asset-generation-guidelines.md` with decision matrix, canonical world-height table, and quota-economy checklist
- [x] Update `openspec/specs/visual-art-pipeline/spec.md` & `openspec/docs/roadmap-improvements.md`
- [x] Add procedural fallback textures & zero-quota PNG wall extraction helpers in `src/assets/extra_sprites.js` & `src/assets/sprites.js`
- [x] Implement `_drawYurt3D`, `_drawStupa3D`, and `_drawPagoda3D` in `src/engine/renderer.js`
- [x] Switch Bokhan villages to `yurt_3d` and expand Datsan Chinatown (`u ∈ [0.415..0.565]`) into dense 3-echelon 3D temple avenue in `src/engine/road.js`, update `physics.js` lookback & `main.js` `?seg=yurt`
- [x] Build (`npm run build`) and visually verify low 3D yurts, towering 3D pagodas/stupas, and FPS in browser (`0` errors, `0` 404s, `FPS:111-120 / 4.4-5.2ms`)
