# Proposal: Add Player Vehicle — Škoda Yeti Mk1 (5L) 1.8 TSI • 6-DSG • 4×4 (`K.Bear`)

## Summary
- Add **`skoda_yeti_5l`** (`SKODA YETI 1.8`, Storm Blue Metallic, license plate **`K.Bear`**) across the vehicle catalog (`src/vehicles.js`), player sprite atlas (`src/assets/sprites.js`), and Free-Roam 3D physics/mesh (`src/freeroam/carPhysics.js`, `src/freeroam/carMesh.js`).
- **Ultra-Economic Asset Pipeline:** Generate all 4 chase-cam steering angles (`s0..s3`: `0°`, `~10°`, `~18°`, `~26°`) in **ONE single `2×2` Nano Banana call** (75% quota savings vs 4 separate calls), sliced cleanly with `scripts/slice_2x2_sheet.py`.
- Tuned as a punchy turbo AWD crossover: `250 Nm` flat EA888 1.8 TSI torque plateau, lightning-fast `0.06s` 6-DSG shifts, and strong snow/ice traction (`iceGripMult: 1.12`).
