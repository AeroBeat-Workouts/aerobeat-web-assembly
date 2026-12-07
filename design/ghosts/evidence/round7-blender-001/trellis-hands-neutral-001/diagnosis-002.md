# Hands002 diagnosis — completed before code edits

## Observed / expected
Actual001 native exit0,111780/5442triangles, closed-manifold statistics, but ALL16 inspected images do not establish art acceptance. `high-Left-palm.png` shows fan-like wrist creases; high Right has a rough junction. Both LOD palms are angular/paddle-like, fingertips pointed, thumbs stiff. Full-body/Left-dorsal images lose detail in very bright shading. Expected: a clean continuous wrist into a narrower softly shaped palm, straight adjacent fingers with rounded blunt tips/relaxed thumb, and gray-clay contrast sufficient to inspect geometry. No changed body/cuts/registration/cameras or rig is required.

## Execution path
`main` imports canonical body003 PLY, checks manifest, clears materials, then `attach_hand` bisects at+1.300137/−1.290137. `hand_geometry` makes three16-vertex rows; `bridge_loops` joins the surviving78/74(high) or17/16(low) cut cycle to the16-edge hand at only0.025distal distance. Main smooths polygon normals. `render_views` adds lights/64samples but inherits loaded R6 scene color/world-node state; material slots are empty. The actual001 result and images are the failed-art boundary; there is no exception trace.

## Ranked causes / alternatives
1. **Geometry, strongest evidence:** generator row0 is rectangular, not oval; row1/2 are full-width0.22flat bands. The short78/74→16 bridge must span a mismatched cross-section/density; high looks worse than low. Rectangle corners and abrupt profile change directly explain faceting/shape mismatch; exact bridge correspondence's share of the pinching is inferred, not separately measured.
2. **Geometry, directly authored:** four branch rings end at shrink0.12, creating a pointed cap; the flat palm panels have no heel/knuckle arch. Thumb vector(0.115,0,−0.090) and the same taper explain its stiff pointed silhouette.
3. **Review rendering, strong source evidence:** clearing materials without explicit gray clay, and inheriting view/exposure/world nodes, makes contrast uncontrolled. Actual inherited view transform/exposure/look/world nodes are UNKNOWN, not assumed. The .9 good-view path explicitly uses gray0.45 (`trellis-review.py`), Standard/world.color0.25 (`r5-rig-blender.py`), exposure−0.7 (`trellis-body.py`). Differences in geometry/LOD cannot explain all white detail loss.
4. Alternatives: source reconstruction facets contribute at high wrists/body, but low ALSO shows angular palms. Wrong cuts/registration are contradicted by actual native centers/cycle counts agreeing with measurements and valid input bounds. Bad/disconnected topology is contradicted by native statistics. Smooth normals already run; blanket smoothing/subdivision is not a causal fix. No triangle self-intersection proof exists; no visible hole implies no such proof.

## Why64samples did not fix it
12→64 addressed observed grain only. More samples reduce variance, not rectangular geometry, bridge density/profile mismatch, tip taper or the expected brightness/color transform. No previous geometry fix was attempted after001. Closed counts were never an art pass.

## Unknowns
Actual001 inherited world-node/color-management settings were not logged. Exact native bridge correspondence, remaining triangle intersections and the visual effect of the proposed profiles are not established by source checks. Resolve actual configured review state and ALL16 same-camera images in the NEXT approved DELIVERABLE run, not an extra Blender probe. No native action is authorized by this note.

## Minimal reproduction / verification BEFORE change
The existing001 inputs/approved source, exact signed cuts, CPU4.0.2 and first-call argv reproduce the recorded boundary; preserve those files/images. Compare existing rectangular row/tip coordinates and high-versus-low wrist images to distinguish shape/density causes from pure noise. For002, actual generator checks must still find one16-edge wrist opening, no other boundary/overfull/degenerate faces, connected disk topology, four straight adjacent fingers and finite positions. Actual body003 input check stays CPU-only. The next separately approved native call must check one closed component/LOD, high<=120k/low<6000/zero maps, then compare ALL16 unchanged-camera images and actual logged review state. Same-view improvement, not another source pass, decides art.

## Small recommended fix / regressions
Reshape existing rows into an oval wrist, narrower rounded heel and shallow knuckle arch; keep branch topology but blunt tip taper and relax thumb vector. Add ONE short new cuff ring matching each real cut vertex, preserving ALL retained original vertices; blend its profile toward an oval, then reuse the existing bridge to the16-edge oval hand. This spreads the shape change and avoids the immediate dense-to-rectangle jump, without global smoothing/remesh/refit. Added2Ntriangles/hand predict high+304/low+66 (112084/5508) IF native topology is unchanged; these are projections, not native results. Keep runtime budget/topology checks. Explicit map-free gray0.45 material, fresh non-node world.color0.25, Standard/None/exposure−0.7/gamma1, no denoising, same64samples/lights/cameras. Log actual configured values in the next deliverable result/log. Check thumb web, finger separation, cuff pinching and shading contrast for regressions. No new skeleton, body normalization, pose/export/scorer changes or retry loop.

## Debugging record
Problem: actual open-hand art failed despite closed native topology.
Observed symptom: angular palms/tips, high wrist pinches, washed-out detail.
Root cause: authored rectangular/flat profiles and tip taper; short mismatched bridge likely amplifies; review state uncontrolled.
Evidence: all16actual001 images; hand source27–79/104–164/198–216; .9 gray/Standard/exposure setup.
Failed approaches:64samples addressed noise, not geometry/contrast; counts cannot prove art.
Corrective action: local profile reshaping+one matched cuff ring; explicit diagnostic clay/world/color state.
Verification test: actual generator/source/input checks now; one separately approved same-view native002 later.
Related components: ONLY hands-rig.py/README; this note retains diagnosis and later source-check outcome.
Remaining uncertainty: native002 bridge appearance/contrast/intersections and human art acceptance; no native002 run yet.

## One source pass outcome
Implemented ONLY the proposed local profile/cuff and explicit diagnostic contrast changes in the owning helper. Actual revised-generator --self-check EXIT0: four side/radius cases;208vertices/398triangles per open hand;16-edge sole boundary; connected disk/Euler1; no overfull/degenerate faces; four straight separated fingers and blunt thumb/finger caps. --help/compile PASS; REALbody003 --check-inputs with exact cuts and fresh future002 output EXIT0/sourceOnlytrue/bpyLoadedfalse. Added runtime high<=120k guard alongside strict low<6000. No native attachment/art improvement is claimed. Future002 inner command and unchanged resource requirements are in the owning README. No remote/staging/native/Docker/rig/pose/export/scoring/GPU/dependency action, source retry loop or extra auditor occurred. Stop here for parent checkpoint and separate native GO.
