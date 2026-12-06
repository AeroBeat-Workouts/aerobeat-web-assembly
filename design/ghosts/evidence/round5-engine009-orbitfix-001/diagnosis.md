# R5 side-toe crop — diagnosis before source edit

Bead: aerobeat-web-assembly-ukq6u. Source checkpoint7b5d241c. Prior evidence is preserved in round5-engine009-001.

## Exact observed failure

Actual software-WebGL Mesh screenshots `round5-engine009-001/desktop-boxing-low-mesh-side.png` and `desktop-flow-low-mesh-side.png` show the near toe partly cut by the lower canvas boundary. High has the same limitation. Front and mobile comparison views contain the feet. This is observed cropping, not a silhouette-score or anatomy claim.

## Expected behavior

A rotating-model review must retain the full visible foot at the side. Preserve the original locked front camera [0,1.65,-7], target[0,1.65,0], FOV30, height and 1024-square/DPR1 renderer. No mesh, fixture, fit-camera or gameplay changes.

## Execution path

Real Resume orbit → app update advances angle → review positionCamera() sets [7sin(angle),1.65,-7cos(angle)] → perspective projection about the unchanged target → near foot becomes closer to the camera around the side → its projected toe crosses the lower canvas boundary. Pause freezes that camera. The new real-orbit side capture exposed the crop; it did not change framing.

## Most likely root cause

The review uses radius7 at every angle. Front radius7 is required for matched comparison, but side depth/perspective needs more clearance. Source line45 fixes both horizontal components to radius7, and the observed side crop appears in both LODs with otherwise matching uploaded streams. This points to review framing rather than missing vertices or failed skinning.

## Alternatives

1. Model foot geometry or pose could extend far enough to aggravate the crop, but changing it is unnecessary to fix this review framing defect and is out of scope. Exact GLB/stream parity and the complete front foot contradict missing imported foot geometry.
2. CSS clipping could explain screenshots alone, but the image is clipped at the model canvas boundary while other views fit; native-framebuffer bottom-row inspection will distinguish a real render crop from surrounding layout.
3. Shader failure is unlikely: all twelve actual states rendered with no errors, and the same crop appears in opaque Mesh at both LODs.

## Previous fixes and unknowns

No product fix for this defect has been attempted. Prior affected-asset QA explicitly left cameras unchanged and reported the issue. Exact native bottom clearance after moving the side radius is not yet measured. High surface speckles and arm pinching are unrelated unresolved concerns.

## Minimal reproduction

Load the exact rig009 evaluation bundle; select Mesh and either LOD, Flow or Boxing; resume real camera orbit from Front until near90degrees; pause. Observe the near toe at the lower edge. Front comparison does not reproduce the crop.

## Proposed verification

Repeat existing twelve desktop/mobile/stream/draw/camera checks on a new bundle. Retain four real Mesh side screenshots and require the bottom8 native WebGL framebuffer rows to contain zero nonblack RGB pixels. This is valid for this scene because it clears to black and has no floor/background geometry. Inspect full toes. Compare all twelve new locked-front framebuffer hashes to the prior009 hashes; exact equality distinguishes review-orbit-only correction from a changed comparison or body.

## Recommended smallest fix

Only in review positionCamera(), derive radius as7+sin(angle)^2 and use it for x/z. It remains7 at front/back and reaches8 at sides; pause preserves angle/radius. Keep height, target and FOV unchanged. Do not alter fit camera, fixtures, model or renderer.

## Debugging record

Problem: review orbit clips side toe.
Observed symptom: actual009 side screenshots cut near toe at lower canvas edge.
Root cause: constant radius7 lacks side perspective clearance (to be confirmed by actual rerun).
Evidence: prior actual side images plus positionCamera() constant-radius source.
Failed approaches: none.
Corrective action: review-only angle-derived7..8 radius.
Verification test: actual side bottom8rows black/fulltoe; unchanged12front hashes; existing functional suite.
Related components: src/review/ghosts-r5.js, scripts/check-ghosts-r5-browser.mjs.
Remaining uncertainty: actual post-fix side clearance until the explicitly lent browser lane becomes free.

## Verification result

Actual rerun PASS after the explicit laneFREE handoff. All four Mesh sides have zero nonblack RGB pixels in the bottom8 native framebuffer rows. Inspected low Flow/Boxing and high Boxing screenshots now show full toes with visible black space below. Actual side radii are7.99889–7.99975 and agree with the angle-derived formula. All twelve locked-front framebuffer SHA256 hashes are identical to the prior009 build; Front/Comparison and mobile behavior remain unchanged. Existing actual twelve-state, stream/index/draw, orbit/pause/front/reference and mobile checks PASS with no strict browser errors. These results confirm the review framing diagnosis without changing geometry. Model anatomy and hardware/Quest acceptance remain out of scope. All contexts are closed.
