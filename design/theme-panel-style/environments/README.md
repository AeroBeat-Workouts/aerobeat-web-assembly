# Existing theme scenery for panel review

These are byte-identical copies of existing local theme images, visually inspected December 4, 2026. Nothing was generated, repainted or captured for this task. The images contain no visible humans, animals or developer text. They support the round3 WebGL panel review, not a claim that the page instantiates the full theme world.

| Local file | Original source | Source revision and limits |
|---|---|---|
| `aqua-sea.png` | `aerobeat-theme-frutiger-aqua/shots/env-xr-S.png` | Existing ignored screenshot; its exact capture revision is not recorded. Canonical checkout inspected at `b6c09ceccbc78fc3370aca8c0d594d3262775578`. `tools/env-shots.mjs` documents the real-rendered emulated-XR south view. Shows sea, sky and actual glass scenery without menu text. |
| `winter-panorama.webp` | `aerobeat-theme-winter-holidays/assets/sky/winter-holidays-360-4k.webp` | Asset commit `7a45fde8ca08b39703765409c78476296385865e`, current W4s16 v3; checkout `bb193d105101d4e4fa46b0f0265eabc8e298038b`. Uses the current panorama instead of the older v2 preview. |
| `newyear-harbour.webp` | `aerobeat-theme-new-years/assets/preview.webp` | Asset commit `5dfc9ff6d2af3474df13b712ac95497709f15e23`; checkout `1b9fa41b170353416dcaf42a713ab1a00d262ef9`. `tools/preview.mjs` hides all menu/UI and captures the real-rendered north harbour with fireworks and balloons. |
| `aero-panorama.jpg` | `aerobeat-theme-frutiger-aero/assets/sky/frutiger-aero-360-V4d.jpg` | Asset commit `5f2ec322cb3e4a3eb6a5be2d2bdd020383276203`; checkout `805f54ee3db3ec3866407f79ef782cb092a433e4`. Its sky README records Derrick's V4d approval, removal of the ghost tower and painted train, and no humans/animals. |

Winter and Aero are 4096×2048 equirectangular panorama source images. North is at image centre. They are not rectilinear screenshots. Round2 used illustrative CSS crops; round3 samples them through a rectilinear direction mapping in the WebGL scene. This does not claim identical camera pose, field of view or full-world parity with the game. Aqua is a 1280×800 clean south-facing capture; New Year's is a 1280×720 clean north-facing capture. Theme Aqua/Aero picker previews were rejected here because they include menu covers depicting characters. Existing Aero east/west captures were not used because their old scenery differs from approved V4d.

## Byte identities

- Aqua: 775470 bytes, SHA-256 `49aec8356b6b3a55ef59adc45947fb3c127d3839914b0a0d8f371d451d38dc9f`
- Winter: 258424 bytes, SHA-256 `b445b72c3aeaa435069d3a884af4a13c7bbfedbd1b76989cc0e7bb8ead9cf7ef`
- New Year's: 45886 bytes, SHA-256 `208cbe0d9d4771ab703d10371ae8aa3bbfb97f1e16ed6ae86cbb75b50d992a2f`
- Aero: 1624196 bytes, SHA-256 `418e038e1a31453edcbb5403cd263998da66db94e438e38b2e80a93c78d70069`

Theme imagery retains its owning theme's licensing; AeroBeat artwork is CC BY-NC 4.0. Aqua uses the CC0 Poly Haven sky with procedural theme scenery, as documented in that theme's README/LICENSE. No license terms are changed by these copies.

## White versus dark-blue source distinction

Coordinator434 resolved the reference: show **ORIGINAL WHITE** and **CURRENT DARK (HOME V2)** together on the same Aero environment. Use the current Home v2 palette source in the separate menu-layouts worktree, `design/menu-layouts/src/palette.js` (file commit `eb43f51741c951a901cc9048802691b78c498463`). Its light set is the older white-panel look and its dark set is the current Home v2 look. Both sets use `panelMaterial: 'glass'`. This is a shared Home palette comparison on Aero scenery, not canonical Aero shader chronology. The historical Aero recipes below are background provenance only, not implementation alternatives for this resolved comparison.

- Light Home panel: fill `#F6F9FC`, ink `#0B4566`, 1.6px outline `rgba(11,69,102,0.55)`, muted `#41657B`, highlight `#00687F`.
- Recent dark Home panel: fill `#0B4566`, ink `#F6F9FC`, no inner outline, muted `#B4C5CF`, highlight `#FFD978`.
- Both use gold `#FFD978` CTA with `#0B4566` ink. The latest shared cover scrim is `#0B4566` at alpha `0.75`, white `#F6F9FC` title, `#B4C5CF` secondary, opaque `#0B4566` footer strip, `#FFD978` check and `#A6BAC6` unchecked ring.

Earlier Aero bubble-era white mats are a different source: `aerobeat-web-assembly/design/style-comps/frutiger-aero/index.html`, `drawMat()` lines 662–667, gradient `#FFFFFF` → `#EEF6FC`, ink `#0B3470`, 1.6px hairline `rgba(11,52,112,0.45)`; non-gel pod labels use `#FFFFFF` → `#EDF5FB`. Last recorded file commit `71c57f9ffa8486e3250e2a3c5b905f98c34f4bed`. This supports the old white content-mat direction, not a claim that an opaque white-lacquer rectangular Aero panel shader already existed.

Historical canonical Aero panel frost at `b5d8e75` was `#0552CC` → `#065DC4` at tint `0.72`; at `89d4242` it became `#0756D0` → `#0449B4`, tint `0.86`, edge `#062A6E`. Current recovered Aero at `805f54e` uses lighter scenery-sampling frost: tint `#0273F5` at `0.30` top / `0.20` bottom, white lift `0.03` top / `0.08` bottom, shadow `#001438` at `0.30`, width `18`, smooth fade to zero by `50`px. Therefore a recent-dark/old-white Home comparison should not silently be described as canonical Aero shader chronology. White lacquer and chrome/cobalt are new proposed border adaptations under Round 2, not previously approved whole-theme treatments.
