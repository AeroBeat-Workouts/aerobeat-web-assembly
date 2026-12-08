# Why002 needs a remodel and socket correction

Diagnosis completed before implementation GO from the two source owners' read-only inspections. Their reported geometry measurements are identified below; the parent also read the actual taper/socket source and opened002 neutral-front and posed Flow-side originals. These are diagnoses, not new-build acceptance.

## Exact observed failure

Derrick rejected the forearm's bulge before the wrist, the saber sitting outside the grip in other angles, and the glove opening facing the head. The modeler's actual002 HIGH section measurements show left Y-diameter dropping from0.129625 at axial|X|1.14 to0.123772 at1.18, then increasing to0.132982 at1.280137 before the hand seam (existing model coordinates, not a calibrated world-meter claim). Right and Z-plane sections also reverse. The equipment author opened actual002 Flow front/side and Boxing three-quarter; side reveals placement that the front projection obscures.

## Expected behavior

The neutral forearm should narrow smoothly in both radial planes into the unchanged hand. Actual saber handles should run inside the closed grips in front, side, top and three-quarter. Actual glove cuffs should face the forearms. Hands, rig, weights and poses remain unchanged.

## Execution path

The old Blender producer applies a bell-shaped radial contraction to the neutral forearm, exports its morphs and frozen clips, then the real ghost renderer skins those streams. The private review's stageGameEquipment derives a posed hand joint from palette and inverse bind, applies a local socket frame/offset, and calls the production equipment factory. That factory also applies its own saber rotation and glove offset/right mirror. setEquipmentView supplies diagnostic cameras; no previous TOP view existed there.

## Most likely root cause

The forearm cause is confirmed in source: contraction reaches its maximum at1.14, returns to zero at a fixed20mm collar, and therefore restores width before the hand. Increasing the same amplitude makes the waist stronger; it does not construct a smooth elbow-to-wrist contour.

The leading equipment diagnosis comes from the author's raw asset/hand geometry and factory inspection. The old grip offset has Y=-0.025 in hand-local coordinates, whereas the closed hand extends principally in positive Y. The shipped saber's hilt axis and midpoint still require the production child rotation and midpoint compensation. The shipped glove cuff is asset+Z, contradicting the old socket comment that calls+Z the fingers. Merely rotating the glove at the old root would also misplace its cuff because the production child adds+Z0.05 before scale. Actual new multiview rendering is still required to confirm the corrected anchors and rolls.

## Alternative hypotheses

Pose changes do not explain the measured neutral section reversal;002 clips and rig were preserved. Lighting can obscure contact but cannot explain the raw section-width reversal or asset-axis mismatch. Equipment scale/material changes are neither needed by this diagnosis nor authorized. The correct final socket constants remain an implementation question, not an established measurement.

## Why the previous approach failed

The12% and20% candidates changed contraction strength while keeping its returning bell profile and collar. They did not replace the offending contour. The initial equipment hook inferred a palm frame without sufficiently accounting for the actual hand-local grip location and shipped glove cuff direction. A readable front picture was not an all-angle fit check.

## Unknowns

The reconstructed contour's exact smoothness in both detail levels and poses needs actual exports and views. The socket anchors/rolls need the remodeled pair and real factory capture. Opaque pictures do not establish invisible clearance or pressure/contact; report only what the pictures and actual geometry establish. B has no side/top reference.

## Minimal reproduction

Open preserved equipment/taper002 native neutral/Flow views and the actual-render hand front/side/three-quarter pictures. Compare the raw neutral section widths through the wrist and the hand-local socket offsets against the actual asset axes. No rerun, new source or score is needed to reproduce those observations.

## Proposed verification

Export a reconstructed contour while preserving hands/rig/weights/full clip JSON and sampler bytes. Inspect actual surface sections in both radial planes plus neutral/posed multiview HIGH/LOW renders. Then render old002/old sockets and the remodeled pair/corrected sockets in the same real build, with exact matched front/side/TOP/three-quarter cameras and wider context. New independent critics judge literal pictures; Derrick retains acceptance. Do not substitute source-only math for this affected-boundary check.

## Recommended fix

Reconstruct the forearm section envelope and center trajectory into the exact unchanged hand seam, instead of another bell-mask strength change. Then correct only the ghost socket offsets/rotations, including the factory's existing child transforms, without replacing/scaling gear or altering controller-wide defaults. Add TOP to the existing private capture helpers. Preserve old002 attachments for the explicitly required before comparison only.

## Debugging record

Problem: smooth forearm and real equipment fit are not achieved by002.
Observed symptom: distal waist/re-expansion; saber outside grip in side view; glove cuff direction wrong.
Root cause: returning bell contour confirmed; mismatched hand/asset socket frame is the leading equipment diagnosis.
Evidence: actual002 section measurements, old producer/socket source, source owners' raw binary/factory inspection and actual originals.
Failed approaches:12%→20% contraction; front-only placement inference.
Corrective action: genuine neutral contour reconstruction, then asset-aware socket correction.
Verification test: preserved exports, real multiview native/production captures including TOP, fresh literal-board critics.
Related components: new forearm producer, private ghosts-r5 adapter, existing equipment capture/panel helpers.
Initial uncertainty: actual corrected all-angle fit, smoothness and hidden contact were not yet established.

## Actual built follow-up — December8 15:48ET

The first source correction and real capture completed, but the fit goal did not. All160 canvases and80 matched views are preserved. Flow's distal midpoint correction alone leaves hand/hilt intersection. Boxing's cuff now points toward the forearm, but side/three-quarter views show cyan hand patches protruding. Parent directly opened the relevant original views; the author opened all32 AFTER hand originals.

The author's bounded actual-geometry calculation applies the grip morph, actual Flow palette, all four skin weights and inverse posed-hand transform. The hilt-only primitive has0.110866 minimum world-unit width at fixed scale2, versus an approximately0.034 axial through-grip opening. Its shaft spans the hand depth, and actual hand triangle-edge points lie inside its inscribed disk. This establishes CURRENT intersection separately from the initial apparent pixel occlusion. The blue TOP face is blade, not hilt-radius evidence. The opening measurement is coarse and current-axis-specific, not an all-orientation impossibility proof.

No plausible small socket/depth correction is supported by those facts. Large tilts or handle-end placement would be untested and may abandon the requested through-closed-grip wrap. Parent froze this negative existing-asset candidate rather than changing forbidden meshes/scales/materials or running another unsupported guess. New approved reference-mesh scope31 comes only after this current critic/board handoff; it does not retroactively replace the old-asset criterion. Full source facts, raw FALSE404 and returned-resource record remain in pass-001/production-control/runtime-result.md. First fresh independent critic pair is active; art and final scoring stay unaccepted/unused.
