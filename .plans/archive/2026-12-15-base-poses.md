# Static base poses · nbuxi

Derrick approved the December 4 B Contour pair as pose references on December 15 at 9:12 AM ET. Use the current fitted rigs at 8cbb4460. Preserve mesh, skin, equipment sizes and bone lengths. Rotate bones only. No animation changes until feedback.

1. Inspect the equipped rigs in CPU Blender on Spark C. Match stance, guard and ready positions to the original front images; use plausible depth and check contact on both styles.
2. Preserve pose data and inspect front, quarter, side and rear. Retest glove clearance for l0wy3 at these static endpoints only.
3. Compare both styles with each original on the Explorer and Cookie review pages. Request independent Lead review, address defects and document findings. No deployment.

Owner session-b9d8c50b-fcea-4387-b0bd-b3d2625359d4; tracker keys male-boxing, female-boxing, male-flow, female-flow. Static review package complete. Next: Derrick’s decision on these endpoints before any motion work.

## Results · aerobeat-web-assembly-nbuxi

- Under `design/ghosts/evidence/meshy-review-fixes-001`, open `base-poses-v1/index.html`. The originals are from 6d65852a (s1wsn). Side depth is inferred. Each sheet adds rear and top checks. The 15 review files matched by SHA-256 on Pico and Cookie.
- From that evidence root, execute `tools/base_poses.py` in Blender then call `run(['male','female'],['boxing','flow'],1024,save=True)` in the same namespace. Outputs land in the working directory. Each saved scene has a matching JSON: 31 normalized parent-relative rest deltas in Blender's imported bone axes, WXYZ, plus a scene-level Z offset for grounding. These are not runtime keyframes. Use the original fitted equipment and native grip/fist and coverage data.
- Spark C CPU only. Reopened all four scenes: no actions, rotations matched on all layers, no bone translation or scale changes beyond import noise. All eight soles within 0.000003 of ground. No glove/glove or helmet/glove crossings. Style B profile silhouettes meet but minimum glove vertex clearance is 0.044. Motion contact remains open under l0wy3.
- Lead 7941 requested lower and narrower Flow stance, more open elbows and closer guard with lower elbows. After revision both the owning Lead and 7941 found no further rotation-only change warranted. Boxing elbows remain higher, especially A; preserve hand height and bone lengths. Flow forearms slope more and fitted gear is shorter than in the art.
- Extra critique c3ce8564 flagged Flow grip and shorts. Both handles contact the posed hands, but A shows daylight near the thumb and the handle end near the wrist. Rays confirm a small exposed inner thigh on A. Testing thigh twist up to ±0.45 radians did not clear the garment. These repeatable close-up fit issues need a separate asset pass (49ft5) before release, not extra masks or a different stance. No gameplay, VR or animation approval implied.
