# Equipment concepts — ready for human review

Two dimensioned reference sheets are ready for Derrick's review. **They are not approved models or fit results.** Open [the board](index.html), [Saber](saber-turnaround.png) or [Glove](glove-turnaround.png).

## What changed

The three diffusion attempts changed the object between views, so they were rejected. The final sheets use deterministic2D painting over the existing assets' real camera projections. They keep one object across front, side, back, true end-on TOP and a distinct three-quarter. No mesh was created, changed or exported; no paid generation was used.

- **Saber:** pearl hilt, graphite grip, aqua collar and bright aqua blade. The first painted version had a dark blade and a dull tip seam; both observed paint defects were corrected. [Initial review](reviews/saber-005.md) and [passing followup](reviews/saber-005-followup.md). The rejected painted image remains in [raw-005](raw-005/saber-turnaround.png).
- **Glove:** pearl shell, aqua cuff stripe, one dorsal lens and charcoal palm/thumb regions. [Fresh review](reviews/glove-005.md), including nine literal zoom crops, found no required turnaround defect. [Method and limits](glove-005-notes.md).

Both reviewers found the sheets ready for **human concept review**, not equivalent to the original renders. The original crops supply simplified Frutiger Aero style, not orthographic shape truth. The final drawings are deliberately simpler.

## Dimensions and scale

| | Actual or proposed dimensions | Sheet scale |
|---|---|---|
| Saber | Actual0.750 asset units × current Flow/ghost scale2 =1.500WU; hilt0.360 + blade/tip1.140 | 400pixels/WU; 0.5WU ruler200pixels |
| Glove | Proposed0.280 width ×0.320 length ×0.190 depthWU | 1500pixels/WU; 0.1WU ruler150pixels |

Scale is constant within each sheet, **not between sheets**. WU means game world units, not automatically metres. See [measured sources](dimensions.md).

Frozen hand envelope:0.219337 ×0.233544 ×0.143041WU. Proposed Saber strap clear opening:0.24 along hilt ×0.16 outwardWU, band0.03 / thickness0.008WU. The strap is a disclosed2D projection proposal, not a modeled attachment. A larger Glove envelope does not prove usable interior clearance or posed fit.

## Validation and remaining limits

Parent opened both actual1536×1536PNGs. Fresh independent critics compared all views with the original style crops and inspected literal joint/tip/strap or cuff/thumb/lens/palm zooms. Focused local artifact checks passed: both script syntaxes, both PNG sizes, six projected scale bounds, both ruler endpoints, unchanged originalGLB hashes and every local board link. This is generated-artifact and visual evidence; **no browser, installed, game, Quest or hand-fit acceptance is claimed**.

Visible simplifications remain: Saber omits ornate emitter, controls and shaped pommel; Glove retains a faceted outline, planar cuff, angular thumb/recess boundaries and flat palm patch. Both have much less decorative detail and glow than the original renders. These are disclosed choices for Derrick to judge, not reasons to begin modeling without approval.

## Preserved attempts and resource return

- [001 settings](generation-001.json), [raw001](raw-001/), [return001](physical-return-001.json): missing views/proportions.
- [002 settings](generation-002.json), [raw002](raw-002/), [return002](physical-return-002.json): five slots but inconsistent projections/details.
- [004 settings](generation-004.json), [raw004](raw-004/), [return004](physical-return-004.json): still inconsistent despite real-camera guides. No further blind diffusion pass.
- [Actual camera guide003](layout-003/attempt-003/): immutable source geometry with temporary whole-object display transforms. Full physical return was collected before image inspection. All remote compute has returned; no workload remains.

The body, rig, SDK, defaults and source game assets are unchanged. **Next: C4 routes these references to Derrick. Stop before any new modeling, export or paid generation until he approves.**
