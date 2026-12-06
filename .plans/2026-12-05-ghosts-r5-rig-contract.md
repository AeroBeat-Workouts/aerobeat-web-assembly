# Ghost R5 — recovered rig and mesh contract

Research for approved R5, Bead `aerobeat-web-assembly-0tbsc`, December 5, 2026. Claimed as actual runtime agent `a835c8a2-bffa-4263-9809-9e2aa3f760fd`; Lead integrates, commits and closes. Renderer inspected at `700dba88d8bd29011517828a1ca4417274ce8ef7`, detached and clean. No anatomy from rejected R4 is accepted design truth here: only its existing executable skin/pose interface is recovered.

Paths below are relative to `/home/derrick/.dsh/projects/aerobeat/`; `R` means `.ghosts-renderer/`, `A` means `.ghosts-runtime-candidate/`.

## Decision and next executable step

Use C4's confirmed **shape-only TRELLIS mesh**, plain nvdiffrast-free geometry export, then Blender cleanup/rigging and optional bake. Preserve a high master; make one low body **strictly below 6,000 triangles**, one body primitive, four weights, 16 joints, zero runtime texture maps. Keep identical skeleton/binds on high and low. Do not substitute a generic humanoid/Mixamo rig or animate imported clips.

**Next:** after the shape mesh exists, export the existing rig as a numerical template using `node scripts/export-ghost-body.mjs <internal-output-directory>` in R. In Blender, align the NEW body to that template's coordinate/bind space (not its rejected silhouette); rig both resolutions against the exact 16 exported matrices, then export uncompressed GLB2 with explicit inverse binds. Implement one bounded private GLB-to-surface adapter and an actor surface-selection seam described below. This is required work, not an already-working arbitrary-ghost importer. No further licensing gate is proposed by this research.

## Existing skeleton: flat affine palette, not a parented humanoid

- `R/src/ghost-actor.js:69–92`: one `aero-ghost-visual-only` root. All 16 named bone entities are **siblings directly under that root**; torso is NOT parent of arms/hips. Body entity and two tool roots are siblings too. Tool children are outside the 16-joint palette.
- Palette order: **0 head, 1 neck, 2 torso, 3 hips, 4 left-thigh, 5 left-shin, 6 left-foot, 7 right-thigh, 8 right-shin, 9 right-foot, 10 left-upper-arm, 11 left-forearm, 12 left-hand, 13 right-upper-arm, 14 right-forearm, 15 right-hand**. Live entity names prepend `ghost-`; exported GLB joint names are `actor-part-0` … `actor-part-15`.
- `R/src/ghost-body.js:14–56,92–102`: bind records are `[center XYZ, positive scale XYZ, Z rotation radians]`; matrices are column-major Float32, `B = T(center) * Rz(angle) * S(scale)`. Inverse binds are the actual affine inverse, INCLUDING nonuniform scales. They are not identity or rotation-only bone offsets. Read/export these arrays directly; do not reconstruct from rounded table values.

Default profile (all multipliers 1) bind records:

| Joint | Center | Scale | Z angle |
|---|---|---|---|
| 0 | (0,2.95,0) | (.42,.52,.38) | 0 |
| 1 | (0,2.61,0) | (.18,.20,.18) | 0 |
| 2 | (0,2.05,0) | (.86,.92,.42) | 0 |
| 3 | (0,1.46,0) | (.74,.34,.44) | pi |
| 4 / 7 | (−.20 / +.20,1.04,0) | (.25,.64,.25) | pi |
| 5 / 8 | (−.20 / +.20,.36,0) | (.19,.72,.19) | pi |
| 6 / 9 | (−.20 / +.20,−.12,−.10) | (.25,.20,.46) | 0 |
| 10 / 13 | (−.4675 / +.4675,2.16,0) | (.192,sqrt(.265²+.48²),.192) | atan2(−dx,−.48), dx=−.265 / +.265 |
| 11 / 14 | (−.66 / +.66,1.655,0) | (.164,sqrt(.12²+.53²),.164) | atan2(−dx,−.53), dx=−.12 / +.12 |
| 12 / 15 | (−.72 / +.72,1.39,0) | (.18,.22,.18) | same as own forearm |

Arm bind control points: shoulder `(±.335,2.4,0)`, elbow `(±.60,1.92,0)`, hand `(±.72,1.39,0)`. Local **+Y goes from proximal to distal endpoint**, including downward/oblique limbs; it is not a conventional bone-head-only origin. Profile-dependent binds exist: use the surface's own matrices, never mix inverse binds from another profile. Recommended first import uses the untouched default bind set and default profile, with new mesh shape baked in.

## Units and motion that must survive import

- `R/README.md:44–48`; `R/src/ghost-actor.js:11–14,103–171`: right-handed PlayCanvas space, +Y up, forward −Z; one WU is one canonical gameplay grid cell, **not one metre**. Body bind data above is root-local WU. Blender axis/unit conversion must be baked once on mesh AND bind matrices; no extra cm/metre conversion in runtime.
- Judge head/hand points pass through `judgeToPresentationPoint`; README pins head to `(judge.x−1.5−3.3, judge.y−.3, judge.z−4.5)`. Root presentation offset `(−3.3,−.3,−4.5)`, scale 1, applies once. Do not bake that offset into exported body vertices/binds. XR metres-to-WU comes from calibration, not a fixed conversion in the asset.
- Legacy rig defaults: eyeHeight 2.95, shoulderWidth .78, total armLength 1.13 WU. Live arm segment lengths are `armLength*.58/1.13` and `armLength*.55/1.13`; legs `.64*s` and `.72*s`, `s=eyeHeight/2.95`. These live natural arm lengths differ from the bind segment lengths; the existing affine palette handles the difference. Do not derive new live lengths from TRELLIS dimensions.
- Supplied head quaternion and tool anchors/full quaternions/scales remain authoritative. Visible Flow hand is rotated local +X `.09*equipment.scale` from tool root; Boxing hand uses its supplied anchor. Rigid hand weights belong only to joint 12 or 15. Never move controllers/stretch limbs to conceal impossible reaches.
- Inferred floor is first head Y minus eyeHeight, then held during playback. `alignGhostLegFrames` runs after all leg siblings are posed. Caller stages `setFrame`, then `setEffectTime(originalSongMs)`; equal time freezes, backwards time or gap >=250ms resets follow. Import must keep this solver and clock, not add a second skeleton animation.

## GPU surface layout and minimum import seam

`R/src/ghost-body-render.js:7–30,68–105,110–121`; `R/src/ghost-body.js:147–156`:

- Surface object: `positions`/`normals` Float32 XYZ, `indices` Uint16, `joints` Uint8 XYZW, `weights` Float32 XYZW, `bindMatrices`/`inverseBindMatrices` Float32 16×16; `points` holds exact copies of surface position/normal/joint/weight arrays. `anatomy` Uint8 and `armJoints` are generator/test metadata, not shader attributes.
- Joints upload to **ATTR8, four unnormalized UINT8 components**; weights to **ATTR9, four Float32 components**. Joint IDs 0–15; finite nonnegative weights sum to 1. POSITION/NORMAL use standard semantics. Uint16 topology currently limits representable vertex indices to 0–65535; high master must fit that layout or explicitly add Uint32 support, not silently truncate.
- `uBones[16]` is `posedPartLocalMatrix * inverseBind[part]`. Final vertex = `rootModel * sum(weight * uBone) * restPosition`. Normal uses the cofactor transform, accommodating nonuniform scale. WORLD diagnostic matrices already include the root; do not apply it twice.
- Points are one per mesh vertex with bit-identical four streams, not interpolated point/weight samples. Body bounds skin all vertices on CPU when palette changes, padded .04 WU, so a high mesh also increases CPU framing cost.
- `GhostBodyRender(device,root,app,surface)` already accepts external-shaped surface buffers, but `GhostActor` only selects generated profiles (`R/src/ghost-actor.js:176–188`). Add a private surface replacement method using that existing rebuild/dispose pattern; keep default profile and motion, preserve tools/style/mask/time, reset follow. High/Low changes only selected body surface.
- Adapter should read one uncompressed GLB triangle primitive, map joint IDs by the pinned order, read accessors/offsets/strides into the above typed arrays, preserve exact inverse binds, normalize/prune to four weights offline, and derive exact vertex-copy points. Blender's ordinary armature export is not proven to preserve these unusual scaled, center-origin sibling matrices: compare the exported binds numerically; if it normalizes them, inject the original joint-node matrices/inverse-bind accessor into the exported GLB rather than changing the runtime solver. No generic animation system is needed. Reject incompatible binds rather than silently retarget. Shape-only mesh needs explicit anatomical weight painting: no global nearest-four weighting across arms and pelvis.

## What export/import already supports

- `R/src/ghost-body.js:159–176` and `R/scripts/export-ghost-body.mjs`: deterministic **GLB2 export only**, one mesh/primitive, 16 sibling joint nodes, inverse-bind MAT4 accessor, JOINTS_0 unsigned byte (5121), WEIGHTS_0 Float32 (5126), triangle indices unsigned short (5123). Shader export primitive mode 4; particle export mode 0. Cyan `KHR_materials_unlit` material only; runtime contour/Fresnel/point effects are NOT exported. No textures, animation clips or mesh quantization/compression are emitted. Exporter currently hardcodes `ghostBodySurface`; it cannot yet export an imported high/low surface.
- Existing general gameplay GLB load path is `R/src/gameplay-asset-loader.js:19–47,71–98` (packaged inventory, byte/hash check, PlayCanvas `container` asset) → `R/src/renderer-facade.js:1022` (`instantiateRenderEntity`). It is pinned gameplay equipment loading, **not arbitrary ghost loading**; no inventory/default/adoption change is needed for the private R5 adapter.
- Installed engine can parse skins: `R/node_modules/playcanvas/build/playcanvas/src/framework/parsers/glb-parser.js:310–336` reads supplied inverse binds/joint names; `glb-container-resource.js:76–91,174–175` creates native skin instances. Merely assigning the custom ghost material to such a container does not wire its BLENDINDICES/BLENDWEIGHT streams to custom ATTR8/9 or its native skin to `uBones`. Repacking into the existing ghost surface path is the smaller compatible route for Mesh/Particles/Shader parity. A plain mesh view can use the same triangles/palette with an unlit material variant.
- Blender bake may be used in the offline pipeline/high master. Current low ghost contract remains textureless; runtime texture/alpha-map support would be a separate change, not a hidden consequence of GLB import. No nvdiffrast operation is required by this renderer export/import contract.

## Numeric budget recovered — and genuine gaps

- **Ghost-specific authority:** `A/.plans/2026-12-04-ghosts-round3.md:18–20`, retained by R4 skin decisions: **<6,000 triangles, zero maps, one body draw per view**, particles a few thousand shared vertices. `R/src/ghost-body.js:107–123` enforces strict <6000 for generated profiles. `R/scripts/validate-ghost-body.js:7–20` additionally expects default 2,000–3,000 points. That point range is a current generator regression, not an approved independent R5 particle ceiling. Equipment and stereo views add draws.
- Current observed default: **2,578 vertices/points, 5,152 triangles**, shader GLB **150,080 B**, particle GLB **119,020 B**. Maximum among existing 60 tested generated profiles is **5,948 triangles**. These counts describe rejected old shape implementation, NOT acceptance or a target silhouette for R5.
- **Theme-only Quest 2 limits, not a replacement ghost allowance:** `aerobeat-web-assembly/.plans/2026-12-01-theme-kit.md:84–98` and `aerobeat-docs/docs/architecture/themes-and-theme-kit.md:205–219`: scenery ≤100k triangles/80 draws, hero prop ≤20k triangles/2048² texture/8 MiB GPU, textures ≤96 MiB; emulated theme scene+menu ≤13.9ms (72Hz), theme update+render ≤3ms. Do NOT use hero-prop 20k as permission to raise the stricter ghost limit.
- **Missing:** no separate approved high-master triangle/byte ceiling, no imported-ghost GPU-memory/texture allocation, and no isolated ghost GPU-ms budget found in the owning ghost plans/renderer contracts. Physical Quest performance remains unproven. Existing 4×CPU IWER/SwiftShader staging numbers explicitly do not establish native GPU completion or 72Hz (`A/.plans/2026-12-03-ghosts-runtime.md:15`). Keep high master internal; report actual counts/timings instead of inventing limits. Low decimation can proceed with the recovered <6000 contract.

## Checks actually run / subsequent acceptance

Source-only read/probe and existing checks, no GPU/browser/remote/install jobs:

- `node scripts/validate-ghost-skin.js` PASS: 14 isolated arm cases, 1,271 lower-body vertices, 71 rigid-hand vertices; maximum bind error 3.085e−7, rest error 2.158e−7, arm-only lower-body displacement exactly 0.
- `node scripts/validate-ghost-body.js` PASS: deterministic geometry/GLB, bind inverse, topology, exact point streams; max profile 5,948 triangles and byte counts above.
- Next implementation tests should extend those actual buffer/bind/palette checks to the imported high and low meshes (including actual uploaded indices), not assert that the new mesh equals the rejected generated anatomy. Then Lead runs actual production-GPU fixed-camera Flow/Boxing masks against locked concept B (existing >=.90 targets), real-motion hand/limb/floor checks and High/Low plus Mesh/Particles/Shader controls. No source result here claims silhouette, Quest or product acceptance.

Only this document was written. Other edits/evidence retained; no branch switch, staging, commit, publication or default change.
