# Tasks

- [x] Register `skoda_yeti_5l` in `src/vehicles.js` (1.8 TSI, 6-DSG, 4×4, `K.Bear`, aliases)
- [x] Add Free-Roam 3D AWD profile & Storm Blue SUV mesh (`src/freeroam/carPhysics.js`, `src/freeroam/carMesh.js`)
- [x] Wire crisp 16-bit Nano Banana `yeti_s0..s3_pixel.png` sprites (`2×2` sheet, `K.Bear` plate baked on `s0`, twin left exhaust on `s0`, blank plates + un-mirrored plate overlay + left-side exhaust mapping on `s1..s3`, `halo -> 0`) in `src/assets/sprites.js` (`VEHICLE_PHOTO_SPECS.skoda_yeti_5l`) and `src/assets/manifest.js`
- [x] Audit PNG asset links, run `npm run build`, and verify visually at `1280×720`
