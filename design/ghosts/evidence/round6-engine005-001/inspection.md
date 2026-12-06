# Actual rig005 browser QA

**Functional checks passed. All 24 actual Mesh originals were inspected. Final body acceptance and scoring remain with the parent and artist.**

Build: `r6-rig005-sdk453d94a-ui3ab9bdff`. Bead: `aerobeat-web-assembly-jry5j`.

## Single authorized run

Job `bash-1652` exited 0 on December 6, 2026, America/New_York. Its `result.json` reports `pass: true`, `captureComplete: true`, 24 Mesh views, 12 Particles/Shader fronts, no strict browser errors and `contextsClosed: true`.

The native acceptance tracker records 5/5 current-build functional rows passed. This is local-built actual WebGL evidence on ANGLE Vulkan SwiftShader. It is not hardware-GPU, Quest, native31 recorded-motion retargeting, final art or scoring evidence.

No source changes, rerun, mask enablement, scoring, additional browser/server/tunnel/claim, staging, commit or publication occurred. The parent retains the contained browser and owns any later authorized reuse and physical cleanup. The rig004 evidence was not changed.

## Inspection of all 24 originals

Each original PNG was opened directly with `read_image`, not replaced by a contact sheet or synthetic rendering. Each table row covers the four files `mesh-{mode}-{lod}-{front|side|back|threeQuarter}.png`.

| Mode / LOD | All views inspected | Concrete findings |
| --- | --- | --- |
| rest / high | front, side, back, threeQuarter | Connected shoulders, elbows, wrists, groin and legs. No obvious open rear-thigh hole, claw, twisted wrist or collapsed joint. Rounded mitten hands and visible ankle/shoe bands remain stylized. |
| rest / low | front, side, back, threeQuarter | Same continuous base body. Shoulder, torso and groin surfaces are visibly more angular. No obvious open hole or torn joint. |
| flow / high | front, side, back, threeQuarter | Forearms retain width into the wrists; no obvious spiral pinch or claw. Bent shoulders/elbows and groin remain connected. Rear knees still show broad dark bands, although the transition is wider and softer than in inspected rig004 images. |
| flow / low | front, side, back, threeQuarter | Same connected pose. Rear-knee bands remain visible, with more polygonal shading. Low-LOD shoulder/groin/limb faceting and inner-elbow folds remain. No obvious open rear-thigh hole. |
| boxing / high | front, side, back, threeQuarter | Hands and wrists remain connected without a visible candy-wrapper twist. A rounded inner-elbow crease remains conspicuous on the image-right arm in threeQuarter. Rear-knee bands remain broad and visible. No obvious detached or collapsed limb. |
| boxing / low | front, side, back, threeQuarter | The image-right inner elbow in threeQuarter has a deeper angular recess. Rear knees show broad faceted bands. Shoulder/groin surfaces are angular; mitten hands remain simple. No obvious open hole, tear, pronged claw or catastrophic joint collapse at the viewed scale. |

These are visual observations, not a final-body pass. The remaining elbow folds, rear-knee bands, low-LOD faceting and simplified hands must stay visible in the parent/artist decision. No numeric body score or IoU was computed. No permission for a later scoring capture is implied.

The raw automated result intentionally retains its manual-inspection-pending field. This note records the subsequent direct inspection without rewriting the captured test result.

## Strict functional observations

- Actual supplied skin count is **31**, not 29. The maximum uploaded joint index is 30. Both asset descriptions report 31 bones.
- Palette capacity is 512 finite Float32 values. The active 31 matrices contain 496 values. Bind and inverse-bind arrays each contain 496 finite values. Active rest identity maximum error is `6.856365075691429e-7`.
- Actual stream/index parity, joint bounds, normalized weights, shared skin order/bind data, distinct rest/Flow/Boxing palette hashes and separate rigid entity placement all pass. Rest placement is zero.
- Actual high/low triangle counts are 105216 / 5800. Native draw checks report one body draw, zero equipment and zero maps.
- All 24 Mesh views use the requested camera angles with mask off. Canonical front and FOV30 remain unchanged. All six side captures have eight black native bottom rows.
- All twelve Particles/Shader front captures pass nonblack/native-draw checks. This does not establish style fidelity.
- Orbit, pause, front restoration, unchanged body framebuffer under separate reference comparison, both original concept PNG byte comparisons and mobile controls/layout pass.

`result.json` retains the actual compact stream diagnostics, camera states and native framebuffer hashes. The original PNGs in this directory are the review inputs. No new validation framework or reference-pose solver was added; no concrete avoidable implementation complexity was encountered in this run.
