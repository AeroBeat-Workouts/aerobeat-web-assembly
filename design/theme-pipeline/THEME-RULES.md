# Standing theme geometry, text and visual review rules

Derrick's standing rules, December 5, 2026, 23:25 and 23:29, relayed by Coordinator434. These apply to **all themes**, including existing Aqua, Aero, Winter Holidays and New Year's. They supersede older placement guidance wherever it permits a floor, nearby or animated impostor. An impostor is a flat picture used in place of the depicted object.

## Rules

1. **Anything on the floor is real geometry:** ground, water, platforms and paths. No floor billboards or impostors, including imposter grass. A panorama projected onto one plane does not provide the separate surfaces or three-dimensional forms painted into it.
2. **The sky stays a skybox:** a high-resolution panorama that is sharp in VR. Check the actual result; a declared texture size or an upscaled file alone is not a sharpness verdict.
3. **Anything near the athlete, or animated, is geometry or particles.** No flat billboards that read as placards in stereo. Nearby landmarks, such as Aero's mountain, are low-poly 3D, hollow-backed where unseen, with mist or spray blending them into the sky. Particle effects remain allowed; that does not turn an intact nearby prop into a particle.
4. **Separate materials use separate meshes with clean edges.** Ground and water, for example, must be distinct bounded surfaces, not a blurred blend painted onto one mesh. Attach effects to the correct real surface.
5. **The athlete stands on a solid platform mesh that hides where the play field joins it.** Verify the combined platform and play field, not the platform alone. Preserve the existing non-rotating floor requirement. Solid means an opaque, depth-occluding platform from the allowed play area; it does not require storing a never-visible underside.
6. **Static theme geometry keeps only faces the athlete can see.** Remove back faces and faces never visible from the play area: the athlete's standing circle, including turning, head height and lean, plus a small margin. This is not one fixed forward camera. Then perform a **coverage check**: render from sample viewpoints around that area and show that no hole is visible. Restore a face if its removal exposes a hole. This rule does **not** apply to assets that rotate or move. Backface culling alone is not removal of retained mesh faces.
7. **Every asset gets iterative visual review before Derrick sees it:** front, side, back and three-quarter (3/4) renders, plus an in-VR check. For intentionally open-backed static scenery, the back view records the intended omission; the play-area coverage views must still show no holes. Inspect the actual asset in its theme as well as its isolated shape. Record whether VR evidence is from a headset or emulated stereo; do not call emulation a physical-headset check. A mono render or source test alone is not a VR check.

8. **Theme and world text must meet the shared VR size minimum as well as contrast.** Its apparent height at the intended reading viewpoints must be at least **1.0°**, equivalent to menu-kit `TEXT_MIN = 25` design px on the 1600×1000 / approximately 40° vertical frame. Check the actual projection at the intended distance and allowed reading poses, not only a texture's font size or a mesh's local units. Scale or remove tiny world labels; higher texture resolution alone does not make them larger to the athlete. Keep the existing contrast backing and at least 4.5:1 for normal text or 3:1 for qualifying large text. Size and contrast are separate requirements. This projected-size addition was approved by Coordinator434 on December 6, following Derrick's larger-text revision. The shared token source is `@aerobeat/web-ui/menu-kit`; do not retain the superseded 22px minimum.

## Texture-budget interpretation

Coordinator434 clarified on December8,2026: the **8MiB per-hero-prop texture limit applies to a standalone prop**, not shared terrain maps. Shared mountain/terrain maps count against the unchanged **96MiB total texture budget**. This is a classification clarification, not a budget waiver; report actual allocated bytes without rounding them down. All other prop, texture-size, geometry and download limits remain unchanged.

For example, Aero's two shared2k rock terrain maps allocate8,388,648bytes including their12 native-compressed mip levels. They are governed by the total texture cap, not the single-prop cap. Its actual full-menu allocation was99,292,596bytes (94.692799MiB); this example is a software-Vulkan/IWER resource measurement, not physical-headset timing or acceptance of another build.

## Review checklist

Use this with the existing common-issues checklist, not instead of it. Record **pass, fail or unverified** and link the actual affected source/build and relevant views. Missing evidence stays unverified. Do not infer a visual failure from missing evidence, or a visual pass from source code.

| Check | What the reviewer must establish |
|---|---|
| Floor geometry | Ground, water, platforms and paths have actual geometry; floor plants are not picture cards. Inspect downward and translated views. |
| Sky quality | The sky-only panorama is sharp at the target VR view and passes existing seam/pole checks. It does not substitute for required floor or nearby geometry. |
| Nearby and animated assets | Side/back/three-quarter and stereo views show real forms or permitted particles, not placards. Check moving assets over their motion, not only one pose. |
| Material boundaries | Ground and water are distinct meshes with clean edges. Inspect the boundary at nearby and oblique viewpoints. |
| Platform/play-field join | The athlete has a solid platform and the integrated track join is hidden across the allowed eye-height/lean range. A floor-only render does not settle this. |
| Static face removal and coverage | Record the standing circle, head-height/lean range and small margin used. Remove provably unseen faces; sample viewpoints around that envelope, with turns, and show no holes. Retain needed faces. Do not apply static-only pruning to moving/rotating assets. |
| Iterative asset review | For each asset, retain the front/side/back/three-quarter views through corrections, plus the in-VR result before Derrick's review. Label headset versus emulated evidence honestly. |
| Projected text size and contrast | Theme/world text is at least 1.0° apparent height at its intended reading views, equivalent to shared `TEXT_MIN = 25` design px. Check the actual distance/projection and contrast backing. A large source texture or font parameter alone does not establish this. Keep normal-text 4.5:1 and qualifying-large-text 3:1 contrast. |

The existing `checklist.mjs` produces the older **25-line** checklist. Its exit code, manifest placement declarations, menu goldens and panorama crops do not automatically check these new requirements. Attach this completed review alongside its output. No new automated geometry or VR checker is claimed here.

## Existing themes and repairs

Menu-themes owner `session-f68f86c2-3be7-4e7a-af0b-65670940c67e` owns fixes for 0.1.4 or later. File demonstrated mismatches as Beads with the inspected source revision and a concrete fix. Recheck concurrent owner changes before retaining an issue. Do not mistake unwired helper files for a loaded runtime repair. Update manifests and README descriptions after the actual source changes.

For each repair, repeat the affected angle, coverage and VR checks. A source fix or completed Bead alone is not whole-theme visual acceptance. Existing gameplay, performance, contrast-backed text, licensing, no-human/no-animal, seam, golden and release requirements remain in force.
