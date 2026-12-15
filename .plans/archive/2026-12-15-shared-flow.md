# Shared Flow prop · aerobeat-web-assembly-33xmm

Delivered December 15. Restored the thumb pads after smoothing, then reran face clearance and reopened the scenes. All four hands remain clear. Fresh foreground QA passed both athletes after inspecting all twelve closeups at native size, both 1024-pixel quarter views and both five-view sheets at 89%. The thumb pads wrap the grips, the strap ends sit on their mounts and B’s emblems are unobstructed. The remaining angular knuckles match the original mesh. All 36 links resolve; all 22 review files match between Explorer and Cookie. Local art only.

Derrick, December 15, 2:52 PM ET: use A's v5.1 Flow prop and strap on both avatars. Pico session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4 on ghosts/helmet-fit. Reference 3693f024. B offset measured: (-.082 or .089, .099, -.047). Face-based clearance passed on all four hands. A smoothing trial opened dark lines at texture seams. Grouping coincident corners during the correction closed the lines. The twelve closeups show clear emblems and a continuous cloth band. Both mounts intersect the controller, with 116 contact pairs on the left and 66 on the right for each avatar. Reopened all four scenes. Maximum corresponding vertex deviation after translation was .00000352. All four hands had zero strap and controller crossings. Pose records and unchanged Boxing files match v5.1 exactly. Fresh QA 28ab2e7d-1c12-457d-9dd1-ea5ba7d07b2f verified running: compare both five-view sheets and all twelve hand closeups against v5.1 for pose, shared fit, material and emblem clearance.

### Grip diagnosis
Problem: the hand must wrap around the shared controller without crossing it.
Observed symptom: load either Flow rig and intersect the evaluated body and controller triangles in hand coordinates. A has 59/71 face pairs; B has 103/111 after initial vertex clearance.
Root cause: broad triangles span the cavity even when their corners clear the grip. The end fittings also flare beyond the shaft.
Evidence: on B right one edge joins (32,-61) to (-58,61) in thousandths across the axis. Neither a strap problem (zero pairs) nor a pose change explains it.
Failed approaches: radial vertex expansion alone still left 50 pairs on B right after .04 additional displacement.
Corrective action: test pushing each crossing face along its nearest radial direction as a unit, then apply the correction to the grip key.
Verification test: repeat the four overlap queries, check strap mounts and inspect finger silhouettes and emblem.
Related files/components: tools/base_poses.py, Flow hand morph.
Review at 633ef881: the inner surfaces clear, but QA found angular thumb notches on A and a narrow thumb sliver on B in the quarter view. Both poses, mounts, bands and emblems passed. The face correction pushes the pad back into the palm: A left tip x moved from -.003 to .018; B left from -.009 to .025 in the grip frame. This is not renewed controller penetration. Restore the pad around the outside of the grip and repeat the clearance and visual checks.

1. Reuse A's mesh, material, scale and band in tools/base_poses.py. Boxing JAB has gloves only; all Flow views use this shared asset.
2. Reopen both rigs, compare against v5.1, check hands and emblem, inspect base-poses-v5.2 with fresh reviewer. Local art only, tracker shared-flow-a and shared-flow-b.
3. Document here and in the gallery. Deliver Explorer and Cookie copies, commit and push. No animation or runtime changes.
