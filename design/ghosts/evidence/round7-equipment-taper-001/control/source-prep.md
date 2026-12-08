# Equipment capture — source/build preparation

December 8, 2026, 12:12 ET. Bead `aerobeat-web-assembly-yddvd.13.20`, worker9f. Source/build GO follows parent checkpoint424faafa. **No browser, C workload, native workload, score, publication or acceptance ran.** Source preparation stops while the actual taper pair and the parent's separate runtime GO are pending.

## Ready

- Private baseline build: `dist-ghosts-r7-equipment-before-011/ghosts-r5.html`. This contains ONLY actual011, exposed as `before`; it is not taper001. Final bundle `assets/ghosts-r5-BJ4f999m.js`, 2,642,676 bytes approximately (Vite display2,642.68kB). No server started.
- SDK source is explicitly `.ghosts-renderer`, unchanged at1a45a04246db69e57af34d0e3fe9082f29d8eb17. The equipment hook calls its public `AeroPlayCanvasRenderer.stageGameplayEquipment`, which calls actual `stageSaber`/`stageGlove`. It uses the existing Application and camera, not a second renderer or game-world lifecycle.
- Actual game GLBs, material tint/AO and saber halo are used. Fixed saber childY-90°, canonical+X, glove+Z0.05 and right-child-only mirror remain production-owned. Game scales remain Flow2 and Boxing0.75. These may visibly differ from an artist-sized prop; no gear rescaling was invented to conceal that.
- Posed hand transforms come from the actual body world transform × uploaded palette × inverse-bind inverse. The authored palm grip frame places the existing saber hilt midpoint in the palm; gloves use the posed wrist/outward finger frame with game roll. Attachment/contact is inferred, not supplied conceptB geometry and not a hidden-clearance claim.
- New methods: `setVariant('before'|'after')`, `setEquipment(boolean)`, `setEquipmentView(hand,view,region)`. Views are front/side/threeQuarter; regions context/hand/forearm. Baseline-first camera cache excludes variant, so subsequent actual taper views reuse the exact same camera. `setHandCloseup(null)` restores the untouched full-body front camera. Equipment defaults OFF.
- Capturer records120 raw1024px canvases for two genuine variants, or60 explicitly BEFORE-only. It checks actual uploads/31joints/512palette/one-hot targets, exactSDK, GLB equipment, identical matched cameras, restoration, errors and context/connection cleanup. The narrow PIL helper pastes original native pixels into B-left/actual-right panels, and writes24 forearm before/after panels and absolute-difference images/metrics. No score or tolerance verdict.
- Six untouched reference PNGs are copied under `../references/`: original full B fronts and the prior by-rig-joint same-side crops. All six byte comparisons passed; no image was resized, mirrored or painted.

## Asset location correction

The first build stopped before compilation: the SDK source worktree lacks packaged `assets/gameplay/0.0.13`. The existing shipped snapshot contains those bytes. `--equipment-assets` supplies ONLY bytes from that location; Vite checks every file size/SHA against the manifest imported from actual1a45 SDK source. The older snapshot's SOURCE is never imported. Corrected baseline build passed. Actual saber SHA:ed4fce456f4b665f5d3589861a2233b6c67becd86a0fcf5765bb5f48289f40d3; glove SHA:1012d4677617ec41180e22771b3f8427e995e16d7a6f80b9e52b30cd0b8bcd20.

## Checks

PASS: Node syntax for page/config/builder/capturer; Python AST and existing Pillow availability; `check-ghosts-r5-source.mjs` against an actual no-model source build; SDK `validate-equipment-pose-roots.js`; assembly `validate-gameplay-equipment-records.js` and `validate-equipment-config.js`; own `equipment-state-source-test.mjs` using all four actual011 mode/LOD palettes and actual attachment functions (valid normalized records, correct scales, upward Flow grip axes, equipment off/on, no palette mutation); `git diff --check`; frozen scorer/metrics/rasterizer unchanged against424faafa.

The initial missing-input source check exposed undefined new build constants in its import-stripped VM. The page now tolerates absent optional-before constants and absent imported asset metadata on the missing-model error path; the existing check then passed without changing its tests. Final baseline build passed after the relevant source updates. Vite reports existing PlayCanvas node:worker_threads browser externalization and a large-chunk warning. These are not browser acceptance. The before/after build deliberately rejects identical input models rather than relabelling a baseline placeholder.

## Next commands — NOT executed

From the owning app, once the actual taper001 pair is supplied:

```bash
node scripts/build-ghosts-r5-review.mjs --renderer ../.ghosts-renderer --equipment \
  --equipment-assets ../aerobeat-web-assembly-menu-integration/.tmp/theme-snapshots/aerobeat-web-renderer/assets/gameplay/0.0.13 \
  --before-high design/ghosts/evidence/round7-hands-loop-001/pass-011/actual/high.glb \
  --before-low design/ghosts/evidence/round7-hands-loop-001/pass-011/actual/low.glb \
  --high '<ACTUAL taper001 high.glb>' --low '<ACTUAL taper001 low.glb>' \
  --out dist-ghosts-r7-equipment-taper-001
```

Only after parent's runtime GO and B physical return, fresh assigned C registry/SSH admission, one software browser and the existing bounded local observer:

```bash
AEROBEAT_R6_ENDPOINT_FILE='<assigned endpoint FILE>' \
AEROBEAT_R6_QA_URL='<actual private build URL>' \
AEROBEAT_R7_EQUIPMENT_OUT='<fresh nonexistent capture directory>' \
AEROBEAT_R7_EQUIPMENT_REFERENCES="$PWD/design/ghosts/evidence/round7-equipment-taper-001/references" \
node scripts/capture-ghosts-r7-equipment.mjs
```

Keep the existing observer INSIDE the150s local CPU0–7/8GiB/noSwap driver before capture. Its compatibility check requires fresh local AND C unit names ending`-003.service`; use distinct equipment-specific names, never reuse old workloads. C remains8GiB/noSwap/software180s with actualALL-TID sampling and physical-return verification. No browser/C/localbrowser may run before the separate GO. Do not run the baseline-only option as a stand-in for the paired capture. Final silhouette score remains forbidden until Derrick accepts.
