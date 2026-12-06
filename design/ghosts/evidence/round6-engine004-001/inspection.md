# R6 rig004 actual-browser QA

## Outcome

One authorized run completed successfully on December 6, 2026, America/New_York. Job `bash-1623` exited 0. It captured 24 Mesh views and 12 Particles/Shader fronts, plus desktop/mobile comparison screenshots. Strict browser errors: none. Owned browser contexts: closed. The parent owns physical browser shutdown and independent resource cleanup.

The native acceptance tracker records **5/5 functional rows passed**, build `r6-rig004-sdk453d94a-ui-ed7e2b79`, linked to Bead `aerobeat-web-assembly-jry5j`. This is actual local-built WebGL proof on ANGLE Vulkan SwiftShader, not hardware-GPU, Quest, native29 recorded-motion retargeting, scoring or final art acceptance.

## Actual image inspection

QA opened each of the 24 original Mesh PNGs directly with `read_image`; no contact-sheet or synthetic rendering substituted for the originals. For each row below, all four files `mesh-{mode}-{lod}-{front|side|back|threeQuarter}.png` were inspected.

| Mode / LOD | Views inspected | Visible findings |
| --- | --- | --- |
| rest / high | front, side, back, threeQuarter | Continuous body silhouette and surfaces. No obvious rear-thigh opening, twist, claw or joint collapse. Rounded mitten hands; stylized proportions. |
| rest / low | front, side, back, threeQuarter | Same continuous base. More visible faceting at shoulders, torso and groin. No obvious open hole or torn joint. |
| flow / high | front, side, back, threeQuarter | Bent arms and legs remain connected. No obvious candy-wrapper wrist or rear-thigh hole. Rear knees have pronounced transverse shading bands/creases; inner elbows have a visible fold. |
| flow / low | front, side, back, threeQuarter | Same pose continuity. Rear-knee bands are more polygonal; shoulder/groin faceting is clearer. Hands remain simple rounded mittens, not pronged claws. |
| boxing / high | front, side, back, threeQuarter | Unobscured hands and connected wrists/arms. Inner elbows have a deep rounded fold, especially threeQuarter. Rear-knee bands remain visible. No obvious open tear, axial roll or detached/collapsed limb. |
| boxing / low | front, side, back, threeQuarter | Deep angular inner-elbow crease, clearest on the image-right arm in threeQuarter, plus low-LOD faceting and rear-knee bands. Surfaces/silhouette remain continuous at the viewed scale; no obvious rear-thigh hole or claw. |

These observations do **not** declare final anatomy/art approval. Residual knee bands, elbow creases and simplified mittens must remain visible in the artist/parent review. The parent and artist still must decide actual-body acceptance before any scoring. QA did not enable `setSolidMask`, score masks, compute IoU, alter poses, or authorize scoring. The raw automated `result.json` intentionally retains its manual-inspection-pending field; this note records the subsequent human-readable image review, not an automated visual pass.

## Functional results

- All 24 Mesh views have the requested camera angles, canonical front/FOV30/target, and mask off. All six side views retain eight black native bottom rows.
- Actual renderer revision: `453d94aa162b4b3a16f3b3922e8787877b3d6082`. Actual supplied skin: 29 joints, within the 32-joint capacity.
- Actual high/low triangle counts: 105216 / 5800. Actual GL submissions: one body draw, zero equipment; zero maps.
- All actual stream/index parity checks passed. Per-vertex weight sum maximum error: high `1.3783574104309082e-7`, low `1.1548399925231934e-7`. Joint indices remain below supplied joint count.
- All 512 palette Float32 values are finite. Active rest identity maximum error: `6.856365075691429e-7`. Bind and inverse-bind arrays each contain 464 finite values. Actual rest, Flow and Boxing palette hashes differ as required; rest placement is zero and model matrices match separate entity placement.
- Twelve Particles/Shader front captures pass real draw/nonblack checks. No style-fidelity claim is made.
- Orbit/pause/front repeat, unchanged body framebuffer under separate concept comparison, both original concept PNG byte comparisons, and mobile controls/layout pass.

## Retained artifacts and boundaries

`result.json` contains the actual test results, compact in-browser upload diagnostics, camera states and native framebuffer hashes. The 24 `mesh-*.png` files are the body-soundness inputs. The 12 style PNGs and two comparison PNGs retain functional visual evidence. The parent's existing resource-before artifact was not altered.

No source files changed during the run. No additional browser/server/tunnel/claim was launched. No rerun, stage, commit or publication occurred. No new proof framework or reference-pose solver was introduced. No concrete avoidable implementation complexity was encountered in this run.
