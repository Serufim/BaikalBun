# Proposal: BAIKALBUN — Khuzhir, Proportional Ice Tents, Granite Tunnels, Open Listvyanka, Drift Hairpins & Damage/Glitch Game Over

## Why
1. **Rebrand:** Rename the game from `BAIKAL RUN` to **`BAIKALBUN`** across the browser `<title>`, title logo, and finish banner.
2. **Olkhon Khuzhir Settlement:** Add an iconic, fence-free Buryat coastal steppe village (`ХУЖИР`) on `olkhon` featuring plenty of low 3D octagonal Buryat yurts (`yurt_3d`) mixed with Irkutsk 3D wooden izbas and 2-story terems (`wooden_izba_3d` / `irkutsk_terem_2f`).
3. **Proportional 3D Ice Fishing Tents:** Fix wide/squished winter tent proportions on `baikal_ice` so `cube` tents read as crisp `~1.02:1` squares and `dome` tents read as balanced `~1.21:1` lotus shelters.
4. **Unified Granite Rock Style on Tunnels:** Apply the exact same 16-bit granite rock textures (`tex_cliff_baikal` / `tex_cliff_pass`) and scalloped dark-pine ridge crest from `_drawCliffWall` onto tunnel portals (`_drawTunnelPortal`) and subtle stone texture onto tunnel interiors (`_drawTunnelInterior`).
5. **Fence-Free Listvyanka Shore:** Remove `villageFenceLeft` and suppress `guardrailLeft` along Listvyanka (`baikal_coast`, `u ∈ [0.34..0.56]`) so the wooden izbas and blue terems open straight onto Lake Baikal.
6. **Curated Drift Hairpins Across All Tracks:** Inject 2–5 sharp, chevron-lined drift bends per biome (`|curve| = 4.4..5.6`, ice `4.0..4.4`) comparable to the Irkutsk GES turn so players actively use drift (`Space`) to carve corners and charge `N2O`, while avoiding villages, plazas, Datsan, Khuzhir, tent villages, tunnels, and GES Dam.
7. **Collision Damage, Blood Vignette, VHS Glitch/CA & Static-Fill Game Over:**
   - **ARCADE mode only:** Add a 100 HP bar, collision damage scaling by impact severity, pulsing blood-red screen vignette + chromatic aberration + VHS horizontal tear/static noise, `+25 HP` checkpoint recovery, and a `1.55s` TV static snow takeover transitioning into `GAME OVER` (`VEHICLE WRECKED • SIGNAL LOST`) when HP reaches `0`.
   - **FREE (`CRUISE`) mode:** No HP bar and no death/Game Over; collisions trigger only a mild, non-obstructive `~2.0s` light glitch/CA shimmer (`uGlitch <= 0.30`, `uBlood = 0`).

## Constraints
- **0 Nano Banana API calls** — 100% zero-quota implementation using existing 16-bit textures, 3D projection renderers, and WebGL shader passes.
- Preserve `SETTINGS_STORAGE_KEY = 'baikal_run_settings_v1'` so saved user preferences remain intact.
- Maintain smooth frame times (`< 5.5ms/frame`, 0 console errors, 0 HTTP 404s).
