# Neutral male body — concept turnaround

**Ready for human concept review (005), not human-approved.** Open [the board](index.html) or [the full sheet](body-turnaround.png). This is reference art, not a new or approved model.

## The drawing and its authority

One neutral male in a T-pose: front, true side, back and 35° three-quarter. All are orthographic at **440 pixels/metre**, with a **1.80 m / 792 pixel** body and a **0.50 m / 220 pixel** ruler. Hands are open/flat, fingers together, thumbs relaxed and palms down. The true side naturally sees the extended arms end-on.

The [approved concept-B front](../round7-reference-001/trial-012-concept-b-pose-reference/front/front.png) governs build and front style, except its old pointing gesture. Original [Flow](../../concepts/round3/b-contour-flow.png) and [Boxing](../../concepts/round3/b-contour-boxing.png) supply the graphite/teal and aqua contour language. [Reference specification](reference-spec.md) records visible proportions and the hand correction.

**Back/depth and unseen line returns are proposed design.** Neither original defines the rear; it is not a mirrored front or recovered original truth.

## Method and remaining differences

Frozen Opus b72 supplies read-only camera/surface guides. `scripts/draw-body-turnaround-002.py` projects its existing triangles and paints one shared surface map and lighting treatment. Its 1.808915 m sole-to-crown extent is uniformly normalized to 1.80 m **for display only**. No mesh, rig, source asset or export is written. No diffusion, paid generation or model API is used. Its old perspective tq image is not reused.

Remaining differences from the originals: scalloped shoulder caps, simplified chest separation, stockier/wedge-like feet, subdued neutral lighting, simpler neck detail and adapted thigh/knee contour placement. These are disclosed guide/design simplifications, not exact sculptural or line-map replication. The long hip→thigh→rounded-band route is an adaptation; it does not reproduce every original stroke.

## Actual checks and reviews

[Camera/display facts](render-005/guide.json) and actual PNG checks confirm four 792-pixel body heights and unchanged body/camera/silhouette bounds. Front/back width is 730 pixels, side 161 and 3q about 616: projection differences, not separate resizing. Parent opened actual005 after full return. The actual 2048² sheet, 220-pixel ruler endpoints, original source hash, native limits and returned resources pass checks.

Current follow-ups: [style/proportions](reviews/style-proportions-005.md) and [cross-view](reviews/cross-view-005.md). The two independent critics initially inspected originals, all views and literal joint/hand/foot/line-boundary crops; their005 follow-ups specifically inspect the corrected pec route and regressions. Read their actual verdicts; neither is Derrick's approval.

Preserved history: [001](render-001/body-turnaround.png) had dashed vertex-sampled paint/dark rear; [002](render-002/body-turnaround.png) fixed those but left disconnected routes; [003](render-003/body-turnaround.png) connected/rounded routes but had a grazing patch; [004](render-004/body-turnaround.png) narrowed it but retained a kink. Both [004 style](reviews/style-proportions-004.md) and [004 cross-view](reviews/cross-view-004.md) correctly rejected that defect. [Diagnosis](reviews/paint-route-debug.md) confirmed a tangent break and surface-width stretching.005 uses one smooth local curve and width measured along the existing surface; it does not reshape the body. Failed images/reviews are preserved, not relabeled as final.

## Compute and source

All five CPU-only Spark-B jobs used the assigned CPU8–15 lane, native8GiB/no-swap/300s limits. Each returned its1PID/2TIDs, cgroup and unit, with GPU empty and local driver collected **before image inspection**. Latest drawing: 11.536 seconds, peak RSS262120KiB; [physical return](render-005/physical-return.json). Opus CPU0–7 was untouched. No drawing workload remains. Small owned source/image folders are retained on B without services.

Current sheet SHA256: `567551410d8b3de0e12a741db95690f7e10ec80abcffb245c14540f02f26fed9`.
Read-only source: `design/ghosts/evidence/opus-single-agent-002/frozen-b72/b72-high.glb`, SHA256`e45151b6e0865a5eac8326e89056fd2e916f30a3c5558066892d62f77cc56f9a`.

C4 and the Opus Lead receive this reference packet. Model, rig, fit, installed game, performance and Derrick's design decision remain separate. **No modeling is authorized by this sheet.**
