# Proper31 rig source pass — diagnosis BEFORE edits

## Observed / expected
Actual002 high wrist centers are Left[1.300137,2.5855434124,.1129501281], Right[−1.290137,2.5841957653,.1078607199]. Frozen Wrist heads are[±1.42,2.62,0]; actual3D errors are~.17world units. This is a physical pivot/shaft mismatch, not an overlay discrepancy. Expected: rig this accepted saved geometry unchanged, one shared31-name/parent rig, locally fitted distal chains and normalized max4 weights.

## Execution path / leading cause
Existing optional --rig FIRST imports BODY003, cuts and regenerates hands, renders16neutral frames, saves hands.blend, THEN skins. It never loads the accepted002 file. Its distal override selects absX>=1.38, uses fixedY2.62, then blends from1.42to1.58, while the actual wrist starts near1.30 andZ.11. Its final exact-rest assertion forbids intentional fitting. Frozen skin_mesh uses old bone_spec fallback coordinates and oldX twist partition; AST hinge refinement also uses the old distal shaft range. Thus fitting only the displayed guide or only changing a threshold would leave the physical skeleton/weights wrong.

## Alternatives / prior fixes / unknowns
1. Confirmed: wrong rest pivots and regeneration route, directly established by actual002 JSON and helper lines300–319.
2. Confirmed coordinate mismatch in old distal weights; its eventual severity under motion is NOT yet measured.
3. Heat failure is POSSIBLE, not observed for TRELLIS: native rigging has NOT run. Keep actual heatComplete/heatError/fallback reporting.
The002 hand/clay pass addressed hand appearance, not rig placement; it cannot repair an unexecuted rig branch. No prior native rig-fix attempt occurred. Toe-tail bounds alone do not justify feet changes. Unknown: actual heat outcome, neutral evaluated geometry, native roll/weight result and later posed quality. Resolve only in the separately approved real rig call, then later pose review—not a standalone probe.

## Minimal reproduction / proposed verification
Old --body-dir…--rig necessarily rebuilds/renders and leaves frozen pivots unchanged; no need to execute that incorrect branch. Source checks should call the SAME pure distal-fit/field functions with real002 anchor metadata and frozen31 source, verify the allowed10-bone change set/parents/elbow preservation/continuity and normalized fields, and inspect the real input without bpy. Future actual --input-hands must load002 once, read HIGH embedded wrist anchors, preserve raw mesh vertices/faces/materials/camera, apply only planned distal edits, retain unchanged21 rest matrices, validate actual shared31/max4/no-unweighted/sum1e-5 and emit actual rest contract. Source tests are NOT heat/native/art proof.

## Smallest recommended correction
Replace optional rebuild-with--rig with explicit mutually exclusive --input-hands rig-only mode in the SAME helper. Translate each Wrist/Hand head+tail by oldWrist→actualHIGHanchor. Keep elbow heads; split ForeArm/ForeArmTwist at the midpoint to that anchor, align Elbow tail to new ForeArm tail. Keep names/parents and front-facing roll reference; no other rest edits. Run existing frozen skin_mesh and AST hinge function, then a small actual-axis distal ForeArm/ForeArmTwist/Wrist/Hand repartition: retain other weight fields, smoothly blend in at elbow, transition shaft→Wrist over half a Wrist-bone length before the actual wrist, Wrist→Hand over its actual segment. Prune/normalize max4. This minimally corrects old fallback/partition coordinates without rewriting the frozen library or whole body. Emit actual31 rest matrices/allowed before-after changes from the loaded fitted rig. No meshes/camera/clay changes, finger bones, feet refit, posed payload or exports.

## Debugging record
Problem: accepted002 body/hands need proper shared31 rig.
Observed symptom: ~.17physical wrist error; legacy branch regenerates inputs and uses fixed distal coordinates.
Root cause: frozen distal rest/weight assumptions applied to new actual geometry.
Evidence: actual002/result.json anchors/deltas; helper300–319; frozen skin_mesh144–226; AST hinge124–152.
Failed approaches: hand/clay corrections do not fit bones; no native rig fix has been attempted.
Corrective action: ONE input-hands rig-only source pass; local10-bone fit + actual-axis distal fields.
Verification test: actual production functions + real002 metadata/source checks; later actual native shared rig/geometry/weights.
Related components: owning hands-rig.py/README; frozen R6 lib and hinge script read-only; pose adapter parked unchanged.
Remaining uncertainty: native heat/geometry/roll/weights and later motion; no native rig authorization now.

Source validation found one CLI issue: the removed --rig flag was still interpreted by argparse abbreviation as --right-cut-x (`error: argument --right-cut-x: expected one argument`); the expected-unrecognized-flag assertion failed. Rig fit/field/real-input checks had already passed. Cause: argparse's default prefix matching, not rig execution. Disable abbreviation so removed --rig is genuinely rejected; verify exit2/unrecognized flag and exact named input flags. This correction remains within the one coherent source pass.

## Completed source pass / results (no native rig)
Implemented explicit --input-hands and deleted old optional rebuild-with--rig. Native input is ONLY the saved blend RO; result.json is used by local source checks, not a new runtime sidecar/custody dependency. Unchanged hand-only geometry/render functions remain available in the separate --body-dir mode. Added production fit_distal_rest/distal_weights, small actual-rest serialization and rig_saved_hands path; no framework, new library or frozen006 edits. Native code preserves raw geometry/material slots/identity and validates existing budgets/maps/topology, actual shared31/normalizedmax4, no unweighted vertices/action/posed payload; actual heat outcome is retained/logged before hinge/distal correction. Other21 rest matrices are checked within1e-6; changed shafts preserve front roll reference. Pose adapter remains parked/unchanged.

PASS, actual source execution: unchanged398-triangle/open16-wrist generator self-check; production rig fit/field checks using real002 metadata and saved file; all10 allowed changes/31parents, elbow heads and aligned midpoints; real-anchor Wrist/Hand endpoints and off-axis elbow/wrist/hand continuity; max4 normalized source field units. Source planner old errors are Left.1682620772/Right.1725696291. Planned ForeArm ends are Left[1.0900685,2.6027717062,.0564750640], Right[−1.0850685,2.6020978826,.0539303599]. These are SOURCE planner outputs, not new native measurements. Real002 --check-inputs, originalbody003 --check-inputs, --help, compile, strict removed-flag rejection exit2 and no output-directory creation all PASS; bpyLoaded=false. The initial CLI abbreviation assertion failed honestly and passed after the one-line parser correction. Native heat, actual edited31 matrices/roll, neutral evaluated geometry and actual weights remain UNTESTED, not replaced by source unit claims.

Future INNER command (separate actual GO only): `blender -b -t 4 --python-exit-code 1 --python /repo/scripts/ghosts-r7-trellis-hands-rig.py -- --input-hands /input/hands.blend --out /results/rig-001`. ROOT=oldfourfiles+scripts/ghosts-r6-standard-blender.py; input actual002hands.blend RO, fresh results RW. Same previously required bounded CPU controls/observer/cleanup apply; fresh unit/deadline require parent GO. No staging/remote/native/Docker/rigactual/pose/export/scoring/pub/deps/downloads/GPU, commit or stage occurred. Parent review/checkpoint next.
