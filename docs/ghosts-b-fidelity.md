# B Contour FREEFORM comparison artifacts

**Status: artifact generator prepared; fidelity verdict NOT ISSUED. An actual particle-readability defect is open. Treatment choice and final production approval remain PENDING.** Parent decoded and visually inspected native movies: cyan particles wash out over bright turquoise water, especially in webcam gameplay. This is observed, not speculative polish. Parent owns the particle-only correction, new renderer pin/build and actual before/after captures/benchmark before any public review. Existing pre-correction evidence is historical, not current proof. This document is not model approval or physical Quest evidence.

The approved contract is `.plans/2026-12-04-ghosts-round3.md`, FREEFORM revision2, approved December4,2026 at20:42 ET. Design truth is `design/ghosts/concepts/round3/b-contour-flow.png` and clean-seed4311 `b-contour-boxing.png`. These are generated1024×1024 concept images. Their poses, background, lighting and material are illustrative—not recorded joint truth or pixel goldens. Cyan dots versus a cyan shader surface are intentional design differences.

## Capture and generation protocol

1. Parent captures the two reference views on the **same Spark/browser host** as the actual views, at1440×1200, DPR1. Wait for fonts and freeze CSS animations/transitions. Preserve the concept aspect ratio when displaying it; do not generate a new pose, repaint the reference or make the actual body match it. Save the actual reference page screenshots as `design/ghosts/evidence/round3-b-fidelity/reference/flow.png` and `reference/boxing.png`. The generator never creates these inputs. PNG dimensions alone cannot establish same-host capture; parent must retain the capture context.
2. Retain original actual studio/game screenshots and their original runner JSON. Studio stills follow the original24,000ms pose, at front/side/back orbit angles, with deterministic original-song-clock effects. Normal-game anchors are each existing `advancing.png`, not reposed studio substitutes. Preserve their natural pose and scenery. In particular, do not move limbs, align silhouettes, crop backgrounds, resize inputs, mask differences or normalize body contrast.
3. Resolve missing inputs and original-runner errors through their existing owners. Both studio `capture-result.json` files need empty `pageErrors`; each native `*-result.json` needs `pass:true` and empty `errors`; the existing benchmark needs `pass:true` and empty case errors. The generator does not filter console/network errors, repair webcam decoding or waive failed checks. The separately narrowed test-owned successful decoder URL handling remains with the native runner.
4. Run from the assembly root:

   ```sh
   python3 scripts/compare-ghosts-b-fidelity.py \
     --benchmark=design/ghosts/evidence/round3-b-contrast-benchmark/benchmark-result.json \
     --studio-particles=design/ghosts/evidence/round3-b-contrast-studio-particles \
     --studio-shader=design/ghosts/evidence/round3-b-contrast-studio-shader \
     --native-particles=design/ghosts/evidence/round3-b-contrast-native-particles \
     --native-shader=design/ghosts/evidence/round3-b-contrast-native-shader
   ```

   These five optional path overrides select the fresh contrast run without overwriting historical captures or measurements. Relative overrides resolve against `--repo`; absolute paths also work. With no overrides the original input defaults below remain unchanged and refer to historical evidence. References and generated output always stay in `design/ghosts/evidence/round3-b-fidelity/` under the selected repo. Fresh contrast captures/benchmark are still pending; the command does not imply they passed.

   From another directory use `python3 /absolute/assembly/scripts/compare-ghosts-b-fidelity.py --repo /absolute/assembly`. Python3 and installed Pillow10.2 are sufficient; there is no browser/hardware/network work.
5. Inspect all14 artifact sets, original movies and current error/result records. A nonzero generator exit means INCOMPLETE/INVALID generation, not a successful fidelity verdict. Missing references, missing actuals, failed runner records and noncanonical PNG dimensions fail rather than synthesize evidence. Preflight completes before any outputs are produced. If rerunning into a folder with older outputs, a failed run does **not** refresh them; never use old files as the failed run's result.
6. Parent checks actual body pixels and limb readability, records remaining deltas and obtains the human treatment choice. Explicit final production proof approval is still required before playable publication. Complete files alone do not issue either approval.

The script does not independently prove same-host capture, body visibility, faithful motion or aesthetic acceptance. It packages existing real render evidence. Logical draw/actor metadata without actual body pixels was insufficient in the original shader-link failure and remains insufficient now.

## Exact inputs and state mapping

The table below lists unchanged **historical default inputs**, relative to this assembly repository. For fresh contrast evidence use the five overrides in the command above; per-directory manifest filenames and native source subdirectories stay the same. Old captures/measurements remain retained, not relabeled as the new build. Studio manifests currently identify `xr-flow` captures, so **all six studio states use the Flow reference**, including side/back views. A single generated front concept is not a side/back pose golden. Each native case uses its matching Flow/Boxing reference.

| States | Actual PNG(s) | Original render result |
|---|---|---|
| `studio-particles-{front,side,back}` | `design/ghosts/evidence/round3-b-studio-particles/` + the exact `front`, `side`, `back` filenames in `media-manifest.json` (currently `xr-flow-particles-{front,side,back}.png`) | Same folder `capture-result.json` |
| `studio-shader-{front,side,back}` | `design/ghosts/evidence/round3-b-studio-shader/` + manifest filenames (currently `xr-flow-shader-{front,side,back}.png`) | Same folder `capture-result.json` |
| `game-particles-xr-flow` | `design/ghosts/evidence/round3-b-v2-native-particles/xr-flow/advancing.png` | Same folder `xr-result.json` |
| `game-particles-xr-boxing` | `design/ghosts/evidence/round3-b-v2-native-particles/xr-boxing/advancing.png` | Same folder `xr-result.json` |
| `game-particles-camera-flow` | `design/ghosts/evidence/round3-b-v2-native-particles/camera-flow/advancing.png` | Same folder `camera-result.json` |
| `game-particles-camera-boxing` | `design/ghosts/evidence/round3-b-v2-native-particles/camera-boxing/advancing.png` | Same folder `camera-result.json` |
| `game-shader-xr-flow` | `design/ghosts/evidence/round3-b-v2-native-shader/xr-flow/advancing.png` | Same folder `xr-result.json` |
| `game-shader-xr-boxing` | `design/ghosts/evidence/round3-b-v2-native-shader/xr-boxing/advancing.png` | Same folder `xr-result.json` |
| `game-shader-camera-flow` | `design/ghosts/evidence/round3-b-v2-native-shader/camera-flow/advancing.png` | Same folder `camera-result.json` |
| `game-shader-camera-boxing` | `design/ghosts/evidence/round3-b-v2-native-shader/camera-boxing/advancing.png` | Same folder `camera-result.json` |

Historical default benchmark input: `design/ghosts/evidence/round3-b-benchmark/benchmark-result.json`. The fresh run instead uses `design/ghosts/evidence/round3-b-contrast-benchmark/benchmark-result.json`. The historical dataset is a separate no-readback timing run, **1832×1920 mono, DPR1,4×CDP CPU slowdown,240 sampled frames plus30 warmups per source/treatment**, not the canonical1440×1200 still capture. Do not conflate those settings or call software-rendered Spark/IWER a physical Quest GPU or stereo benchmark. Null/disjoint GPU times are not estimates.

## Per-token / feature parity record

FREEFORM has **no exact token or pixel assertions**. There are no invented CSS selectors, computed hex colors or numeric pose matches to generated art. Feature observations below are either measured implementation facts or explicitly unasserted visual intent. The generator includes the corresponding feature rows in each state's metrics record and copies actual benchmark values separately.

| Feature | Approved reference intent | Actual / evidence | Tolerance class and disposition |
|---|---|---|---|
| Same body, rig and motion across treatments | Connected unisex athlete proportions; concept pose illustrative | One shared skinned surface and original recorded-motion rig, not two male/female bodies. Studio metadata reports16bones; existing rig/endpoint proof belongs to the owning plan. These images/metrics do not independently prove joint equality. | FREEFORM; parent checks movies and original rig evidence; no reference-pose parity assertion |
| Faceless cyan silhouette | B Flow / clean B Boxing cyan faceless athlete | Shader uses cyan contour/Fresnel surface; particles use attached cyan dots. Actual color/readability still needs visual review, not an invented exact-hex assertion. | FREEFORM; intentional material difference; human review pending |
| Connected shoulders, torso and limbs | Smooth athletic silhouette | Actual renders exist; raised-arm blends remain angular and are not declared matched by the script. | FREEFORM; residual below; visual review pending |
| Triangle / point budget | Shader below6,000triangles; a few thousand attached dots | Existing benchmark `bodyMetrics`: shader5,372triangles; particles2,688points;2,688vertices in the shared surface. | Implementation measurement, not a pixel pass |
| Texture maps | No texture dependency | Benchmark `bodyMetrics.textures:0`. | Recorded fact, not concept-token inference |
| Actual body draws | One body submission per view, equipment separate | Benchmark `bodyDrawCalls`:240samples per case, min=median=p95=max1 for all four sources × two styles. Stereo normal-game draws can be2; that is not this mono benchmark. | Actual observed benchmark, not logical `describe()` alone |
| Equipment draws | Retain existing Flow blades / Boxing gloves | Actual benchmark equipment draws are4 in all eight cases, including Boxing; parent accepted that correction. Keep equipment separate from the one-body measurement. Generator copies the current dataset verbatim. | Accepted measured metadata; do not substitute an intended2 |
| Limb readability / shimmer | Dots prioritized; attached to skin, subtle original-clock shimmer | Parent visually inspected decoded native movies and observed particle washout over bright turquoise water, especially webcam. Original shader-link/body-render checks do not establish readability. | Observed priority readability defect; correction and before/after actual checks PENDING |

## Output and metric meaning

Under `design/ghosts/evidence/round3-b-fidelity/`:

- `metrics.json`:14state inventory, reference/actual/result links, feature records, residuals, benchmark facts/settings/limitations and human approval status.
- `states/<state>/metrics.json`: one state's links and measurements. Links are relative to that JSON file's directory; aggregate links are relative to the output root.
- `states/<state>/absdiff.png`: direct absolute8-bit RGB differences, without contrast amplification.
- `states/<state>/reference-actual-diff.png`: unchanged-size reference | actual | absolute difference panels,4320×1200. The originals remain untouched at their input paths; no generated stand-in images are made.

RGB conversion is only for three-channel calculations and composite encoding; original PNG bytes, dimensions and geometry are never rewritten. Raw RGB MAE is the mean absolute channel difference across all pixels, range0–255. A pixel is counted changed if **any** channel differs by more than5% of255 (greater than12.75, integer difference at least13). The changed percentage covers the whole unmasked frame. The region list explicitly identifies that whole-frame region; it does not pretend to locate individual limb differences.

**ADVISORY/FREEFORM:**5% is the per-channel difference threshold, **not** an allowed percentage of mismatching pixels and not a pass threshold. Pose, camera, generated-art background, gameplay UI/water and intentional materials all contribute to the metric. A large value is expected to be possible and does not alone fail FREEFORM. A small value does not prove body readability, zero errors, matching motion or human acceptance. The script deliberately emits `fidelity_verdict:NOT_ISSUED`, even when `artifact_set:COMPLETE`.

## Explicit residuals and pending decisions

- **Below-tier visual delta:** raised-arm shoulder/torso transitions can be angular rather than smoothly anatomical. Inspect actual front/side/back and movies.
- **Observed priority readability defect — PENDING before/after actual checks:** parent inspected decoded native movies and found cyan particle washout over bright turquoise water, especially webcam. Candidate renderer correction `6349fcd` is now pushed: particle-only `28/w` dot sizing clamped2.5–5.25framebuffer pixels, bright cyan-white centers, dark-cyan edge and1.25alpha gain in the same points fragment/draw. Subtle original-clock shimmer and exact skinned centers remain; body/rig/tool/clock and shader appearance are unchanged by intent. This implementation is not an actual contrast pass; before/after checks remain PENDING. A new renderer pin/build, re-captured actual particle stills/movies and refreshed benchmark are required before public review; compare fast-swing limb visibility before/after. Old captures remain historical. The generator's14states and metric definitions do not change. Parent must supply the refreshed current evidence through the documented inputs; this image-comparison script cannot infer renderer revision or capture freshness from PNG pixels.
- **Below-tier / intentional simplification:** no fine fingers or facial detail compared with the concept; faceless identity is intentional.
- **Tracking limitation:** torso, feet and stance are inferred where not recorded. Never present inferred body/feet as physical full-body tracking.
- **Intentional design difference:** dot versus shader material, recorded pose, camera and background differ from generated concept art. Raw whole-frame pixel differences include these by design.
- **Accepted measurement correction:** equipment counts are4 in all eight existing benchmark cases, including Boxing. They remain separate from actual one-body draws; do not edit evidence to an intended2.
- **Capture completeness:** until the two real references and all fourteen real states plus their error/result records exist, there is no complete artifact set and no successful fidelity verdict. Same-host canonical capture context must remain available to the parent.
- **Human gate:** treatment choice and final production approval are **PENDING**. No physical Quest claim, public/playable approval or publication follows from running this script.

## Focused generator checks (not product acceptance)

```sh
python3 -c 'import ast,pathlib; ast.parse(pathlib.Path("scripts/compare-ghosts-b-fidelity.py").read_text())'
python3 scripts/compare-ghosts-b-fidelity.py --self-test
python3 scripts/compare-ghosts-b-fidelity.py
```

The in-memory check verifies raw MAE, the12-versus13threshold boundary, identical images and rejection of unequal dimensions. It creates no PNG fixtures or product evidence. The last command is expected to fail with exit2 while real required inputs are missing; it must not manufacture them. Parent runs the complete generator only after those inputs are ready and reviews the actual outputs.
