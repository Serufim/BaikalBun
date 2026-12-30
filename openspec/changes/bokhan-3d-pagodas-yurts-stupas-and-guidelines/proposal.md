# Proposal: Bokhan 3D Pagodas, Low 3D Yurts, 3D Stupas & Asset Generation Guidelines

## Goal
Replace flat oversized billboard sprites for Bokhan yurts, pagodas, dugans, and stupas with true pseudo-3D architectural volumes (`yurt_3d`, `stupa_3d`, `datsan_dugan_3d`, `datsan_pagoda_3d`) built from **zero additional Nano Banana API calls** by extracting orthogonal wall textures from the already-generated PNGs. Expand the Datsan "Chinatown" into a dense, towering 3-echelon temple boulevard and codify permanent quota-saving generation & world-scale guidelines in OpenSpec.

## Scope
1. **Zero-Quota Texture Extraction** (`src/assets/sprites.js`, `src/assets/extra_sprites.js`): derive `facade_pagoda_wall`, `endwall_pagoda_wall`, `facade_pagoda_upper`, `facade_dugan_wall`, `endwall_dugan_wall`, `tex_yurt_wall`, and `tex_yurt_door` directly from existing `datsan_pagoda_pixel.png`, `datsan_dugan_pixel.png`, and `yurt_pixel.png`.
2. **True 3D Renderers** (`src/engine/renderer.js`):
   - `_drawYurt3D`: low 8-sided cylindrical felt yurt (`wallHeight: 920 + coneHeight: 460 = 1380`), clearly shorter than 1-story `wooden_izba_3d` (`2040`).
   - `_drawStupa3D`: volumetric stepped white Buddhist suburgan (`2600–3400`) with lotus bands, golden niche, tapering bumpa dome, harmika & 5-ring golden spire.
   - `_drawPagoda3D`: towering 2-tier Dugans (`3600–4300`) and 3/5-tier Grand Pagodas (`5200–7600`) with overhanging upturned roofs, tile ribs, Dharmachakra emblem, swaying lanterns & golden ganjira spire.
3. **Bokhan Villages & Dense 3-Echelon Datsan Boulevard** (`src/engine/road.js`, `src/engine/physics.js`):
   - Low `yurt_3d` in village courtyards behind 3D fences.
   - Expand Datsan Chinatown (`u ∈ [0.415..0.565]`) with 3 gates (entry/mid/exit), 5 Khurde bays/side, human-scale altars (`scale: 0.78`), 5-color flag poles, Row 2 continuous 3D temples/stupas, and Row 3 towering 5-tier background pagoda skyline.
4. **OpenSpec Guidelines**: `openspec/docs/asset-generation-guidelines.md` + `openspec/specs/visual-art-pipeline/spec.md` updates.
