# Tasks

- [x] Fix overlapping white guardrails on 3D village/city fences & stabilize fence wood color
- [x] Bake seamless 16-bit granite cliff textures (`tex_cliff_baikal`, `tex_cliff_pass`) & upgrade `_drawCliffWall` + jagged pine ridge
- [x] Upgrade stone/KBZD tunnel portals with masonry joints & keystones; add safety wall markers inside tunnels
- [x] Stretch tunnels to 200–500m (`240–460` segs) with smooth internal S-curves
- [x] Implement `_drawIceTent3D` (cube & dome, 6 colors) & populate 3 fishing villages on `baikal_ice`
- [x] Implement `_drawSynthBuilding3D` & procedural fallbacks for `retrowave` & `vaporwave` 3D skylines + `retro_billboard`
- [x] Run `npm run build`
- [x] Verify visually in browser across Baikal Coast fences/cliffs/long tunnel, Baikal Ice tents, Retrowave & Vaporwave 3D skylines (`0` console errors, `0` 404s, `FPS:119-133 / 1.7-2.3ms`)
- [x] Nano Banana Call 1 (`4×4` mega traffic sheet): generated & sliced all 16 halo-free PNGs (`istana45`, `kitt`, `delorean`, `testarossa`, `mustang67`, `impala67`, `vapor_merc`, `vapor_cabrio` rear+front) and wired into `src/assets/sprites.js`
- [ ] Deferred (HTTP 503 capacity): Nano Banana Call 2 (combo sheet: `datsan_gate` + synth facades/props)
