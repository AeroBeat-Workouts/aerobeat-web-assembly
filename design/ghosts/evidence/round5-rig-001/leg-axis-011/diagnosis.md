# Leg-axis hypothesis not confirmed — no011 mesh correction

Bead: aerobeat-web-assembly-4y09o, under6xko0.009 remains the selected evaluation asset;010 and all its artifacts remain retained. No source or asset was edited in this slice.

## Exact observed failure
The parent measured every010 original-reference silhouette below.90; Flow worsened versus009. The actual010 Flow composite was inspected. The proposed explanation was remaining calf/thigh centerline drift after009's ankle correction. This explanation is not supported by the four measured sections below. It is not a finding that overall anatomy or silhouette is acceptable.

## Expected behavior
Only demonstrated substantive rest-mesh drift should trigger a physical translation-field correction. A contour center is not an internal bone landmark. Calf posterior muscle bulk and anterior quadriceps bulk naturally offset the canonical affine-part axis; forcing those centers onto the axis would distort anatomy.

## Execution path and measurements
Read the retained ACTUAL009/010 Flow/Boxing uploaded rest positions, indices, weights, palettes and production-skinned diagnostic positions. Reused the existing foot-fit triangle/plane crossing and contour-length center calculation at source Y=.08/.42/.72/1.04. Interpolated actual posed edge endpoints, rather than replacing the geometry with a bone proxy. Canonical shin/thigh axes use the unchanged uploaded palettes and source axis X=±.2,Z=0. Projected with the retained actual30-degree camera. No renderer, camera, fixture, mask or target changed.

009 resting contour centers (WU):

| Section | Left X,Z | Right X,Z |
|---|---|---|
| ankle .08 |-.20058,+.00454|+.19920,+.00394|
| midcalf .42 |-.20915,+.04444|+.20564,+.04995|
| knee .72 |-.20061,-.00368|+.20060,-.00310|
| midthigh1.04 |-.19959,-.03360|+.21869,-.01182|

At midcalf, the full anterior/posterior Z extents are[-.0906,+.1704] left and[-.0828,+.1758] right. The canonical axis is34.7%/32.0% from the anterior surface: an anatomically plausible anterior tibial axis with posterior calf bulk, not a misplaced whole calf. Lateral axis fractions are51.4%/50.1%. At midthigh the Z fractions are59.9%/54.1%, consistent with anterior quadriceps bulk; lateral fractions51.1%/43.4%. Knee and ankle axes remain near section centers. These samples show no axis outside or near an implausible edge of the leg envelope.

## Most likely root cause / conclusion
A substantive whole-section translation error has NOT been demonstrated. The sampled source anatomy is plausibly distributed around the unchanged axes. We have not isolated the complete cause of the failing silhouette and do not invent a rest correction.

Actual pose/reference checks also contradict a simple outward calf drift. In Flow, native left means screen-right. Its midcalf bone axis projects to X671.36 at row802; unchanged004 person contour is[645,717],009 actual contour[625,699],010[614,699]. The source muscle bulk is biased INWARD from that bone axis, and010 increased that inward excess. On the other side, row794 has004[332,401] and009[332,403]—nearly matching—while010 expands inward to414. Centering both calves on their bones would change this plausible muscle distribution, harm the already-near-matching side and compensate projection/pose differences asymmetrically.

At the midthigh bone rows, Flow004 contours are[550,682]/[335,487];009 is[560,681]/[343,472]. The sampled discrepancy is predominantly missing medial width, not an outward-translated whole thigh. Boxing differs asymmetrically again. Full numeric rest/posed centers, bounds, projected axes and original004/GPU row spans are in actual-sections.json and fixed-mask-rows.json.

## Alternative hypotheses
Local cross-section shape/orientation and fixture-to-concept differences remain possible; neither is proven as the complete cause. The groin opening is a separate measured issue: center pixel512 ends at row618 in original Flow versus574 in BOTH009 and010, a44-pixel gap. Boxing is590 versus572,18 pixels. A whole-leg X/Z recenter does not explain or repair that vertical attachment/opening defect while preserving the pelvis. Its cause may involve local adductor/perineal geometry and hip/thigh skin allocation, but that was not diagnosed here.

## Why previous fixes did not settle this
009 corrected the clearly misplaced ankle/rest toe axes. Its midcalf retains a plausible posterior muscle offset, rather than an uncorrected continuation of the original ankle drift.010 added posterior-medial mass, which actual uploaded positions show moving projected calf centers farther inward: Flow native-left X661.09→655.55; native-right369.83→375.19. Those muscle parameters are not tuned here.010 did not alter the measured groin opening.

## Unknowns and minimal reproduction
These are four contour proxies, not certified internal anatomical landmarks or all possible leg sections. Recompute the listed plane crossings on the retained009/010 uploads and read the original004/person and actual GPU mask rows to reproduce the measurements. The existing failing GPU scores remain authoritative. No new score or body acceptance claim is made.

## Proposed verification / next smallest actual repair
Stop the unsubstantiated centerline correction. The next bounded candidate should isolate the44/18-pixel groin-opening defect: inspect the actual009 center/medial upper-thigh vertices and their existing pelvis/thigh weight allocation under both uploaded palettes. Distinguish missing local attachment volume from a skin-induced opening before choosing one local physical repair. Do not lower the hip, shift whole legs, change the reference/fixture or run a new parameter search. No such follow-up experiment was performed in this slice.

## Recommended fix
None for leg centerline on this evidence. No011 pair is produced.009,010, native inputs and all source helpers remain unchanged. No B/Blender/GPU/model/browser/install work was needed.

## Debugging record
Problem: failing010 silhouette; hypothesized residual calf/thigh centerline drift.
Observed symptom: actual concept mismatch, especially groin opening; parent's Flow score regression.
Root cause: whole-leg rest translation not demonstrated; full silhouette cause remains unresolved.
Evidence: four named actual009/010 sections, plausible axis-within-envelope fractions, both actual posed palettes, original004/GPU row spans and44/18-pixel opening difference.
Failed approaches:010 muscle volume addition worsened Flow; not retuned.
Corrective action: intentionally no ungrounded mesh correction.
Verification: unchanged source/asset state; exact retained numeric measurements above.
Related components: existing foot-fit section method and actual uploaded production streams; no source edits.
Remaining uncertainty: localized groin geometry versus skin allocation; parent can assign that next small repair.
