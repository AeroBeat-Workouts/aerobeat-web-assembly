# Why the fourth hand candidate still looks open

## Exact observed failure

Both new critics returned NOT-YET after opening 34 originals each. The parent also opened all 24 hand originals, four context fronts and four B crops. Boxing still has projecting finger bars and a thin hooked side profile. Flow still has a flat-capped thumb roof. These are visible shape failures, not inferred holes or failed hidden contact.

## Expected behavior

The approved scope calls for compact closed Boxing fists and short rounded upper Flow thumbs around the existing grip channel. Body, neutral positions, topology, weights, rest, 31 joints, other pose channels and reference/camera remain fixed. Side/top plausibility matters; B supplies only fronts and Boxing is gloved.

## Execution path

The original003 blend is loaded. `update_existing()` reads neutral Basis coordinates. `target_positions()` identifies the same 320 digit rows. `_finger()` or `_thumb()` produces posed coordinates. Those become the static grip/fist targets, are exported, and rendered under the unchanged pass003 hand frames. Thus the repeated contour defects can originate in these coordinates without a rig-axis defect.

## Most likely root causes

**Boxing: section orientation was mistaken for a physical first-joint fold.** In `scripts/ghosts-r7-hand-morphs.py` lines26–29, the first section center is 28mm × length/0.22 outward and 22mm palmward. The separate 85-degree value rotates its cross-section; it does not put that center on an 85-degree trajectory. For a 0.22m length, the center direction is only about38 degrees. This leaves the projecting root/knuckle bars that the actual front images show. The later centers are also independently prescribed, rather than following the stated section directions.

**Boxing: the return uses a global palm bound, not the nearby palm.** Line89 finds the minimum Y across two entire palm rows. The last finger center is then that minimum minus17mm, while the preceding center uses a fixed61mm depth. This does not derive a return toward the local palm surface at the fingertip's X/Z. A conservative whole-palm depth can preserve the visible open undercut even with zero detected triangle crossings. The exact local clearance still needs measurement; no contact failure is certified here.

**Flow: the new root did not remove the middle arch or round the section.** Lines58–64 put the root12mm out from the panel, but the actual next cubic sample is37.66mm out, followed by28.86mm and a5mm endpoint. These are actual sampled centers, not control-polygon lengths. The middle therefore remains a roof above the tip. Lines70–71 retain the donor X/Y footprint with no additional Flow taper or rounding. The actual front/side/top outlines agree with this explanation.

## Alternative hypotheses

1. Finger spacing/section width may also contribute to the separated Boxing bars: line41 leaves Z unchanged. Address only if the corrected center path still leaves the observed separation.
2. Too few sections constrain smoothness, but both LODs share this defect and the existing sections can first be placed consistently. New topology is not authorized.
3. Wrist rotation is unlikely to be the primary cause. Both critics find the broad directions readable; all pass004 animation values match pass003. Rotating an unchanged roof would not compact it.
4. Shadows do not establish holes, crossings or containment. The actual-export checker reports zero strict transverse pairs and degenerates, with its documented exclusions.

## Why previous fixes failed

Earlier passes redistributed wrist roll, increased continuous curl, shortened thumb curves and moved the thumb root. Those improved directions and removed demonstrated crossings. They did not make section centers follow the claimed first-joint fold, derive a local finger-pad return, or remove Flow's sampled middle arch. The fourth source-only oversized Boxing thumb was caught and fixed before native rendering; that useful correction did not solve these separate causes.

## Unknowns

The best center path, section widths and thumb pad placement remain artistic choices. Actual nearby palm triangles and the next rendered silhouettes resolve them. There is no supplied hidden contact or side/top golden, so do not add one. Whether spacing needs a further correction remains uncertain until the center path is fixed.

## Minimal reproduction

Load original003, apply the frozen4392a7cb helper, select Boxing or Flow, and render the existing hand cameras. Inspect Boxing front/side and Flow front/side/top at either LOD. All24 originals are preserved under `pass-004/actual/`.

## Proposed verification

First inspect the actual finger center directions and nearby palm profile; do not treat an angle used only on a cross-section as the centerline fold. Compare the actual sampled thumb centers and section envelope, not just cubic length. Keep the existing Float32 crossing/outside-mask/base/rig checks. Then render ONE genuine candidate and have two NEW independent critics judge the originals. These are diagnosis and existing checks, not a new numeric contact gate.

## Recommended fix

Make a genuine first-joint fold by placing the finger centers accordingly and deriving consistent section directions. Return distal pads toward their actual nearby palm rather than a global minimum. Preserve rounded finger volume; only compact spacing/width if the same visible bars require it. Lower and compact Flow's middle thumb arch and round its existing cross-sections, including the authorized posed root rows, while keeping the channel. Preserve all current broad hand frames. Do not compensate with palm/body, camera, rest or weights.

## Debugging record

Problem: Four native candidates still fail the approved hand-art target.
Observed symptom: Boxing hooked bars; Flow angular thumb roof.
Root cause: Leading source hypotheses are inconsistent center/frame geometry, global-depth return, and a retained sampled thumb arch.
Evidence: Actual004 originals, two independent NOT-YET reports, source lines21–41/48–74/89.
Failed approaches: Rotation, more continuous curl, shorter quoted thumb length and root relocation alone.
Corrective action: Correct centers and their section directions; local pad return; compact rounded thumb envelope.
Verification test: Existing invariants plus ONE actual candidate and two NEW critics.
Related files/components: hand-morphs helper, unchanged close-up renderer and original003 input.
Remaining uncertainty: Final visible anatomy and exact local placement; hidden contact is not certified.
