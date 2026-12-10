# Neutral male body — concept turnaround

**Candidate004 rejected for one localized outer-pec paint kink/width defect; correction active.** Open [the board](index.html) or [the full sheet](body-turnaround.png). This is reference art, not a new or approved model.

## The drawing

One neutral male in a T-pose: front, true side, back and35° three-quarter. All four are orthographic at **440 pixels/metre**, with a **1.80 m** body and a **0.50 m /220pixel** ruler. Hands are open/flat, fingers together, thumbs relaxed and palms down. The true side naturally sees the extended arms end-on.

The [approved concept-B front](../round7-reference-001/trial-012-concept-b-pose-reference/front/front.png) governs proportions and front style, except its old pointing gesture. Original [Flow](../../concepts/round3/b-contour-flow.png) and [Boxing](../../concepts/round3/b-contour-boxing.png) renders supply the graphite/teal and aqua contour language. [Reference specification](reference-spec.md) records visible proportions and the hand correction.

**Back/depth and unseen line returns are proposed design.** Neither original defines the rear; it is not a mirrored front or recovered original truth.

## Method and limits

The existing frozen Opus b72 body supplies read-only camera/surface guides. `scripts/draw-body-turnaround-002.py` projects its existing triangles, then paints one shared surface map and lighting treatment across all four views. No mesh, rig, source asset or export is written. No diffusion, paid generation or model API is used.

The guide's1.808915m sole-to-crown extent is uniformly normalized to1.80m **for display only**. Its old perspective tq render is not reused. [Camera/display facts](render-004/guide.json) record four792pixel body heights, each exactly1.80×440. Front/back width730pixels, side161 and3q615.5 are expected projection differences, not separate resizing.

Remaining guide differences include scalloped shoulder caps, simplified chest separation and stockier/wedge-like feet. The neutral lighting is less dramatic than the original teal rim/gloss. These are disclosed reference-art simplifications, not claims of exact sculptural replication or permission to remodel.

## Checks and independent reviews

Parent opened actual004 after full compute return. Artifact checks cover all panel dimensions, cameras/common scale, ruler endpoints, original source hash and returned resources. Fresh [style/proportions](reviews/style-proportions-004.md) and [cross-view](reviews/cross-view-004.md) critics inspect original images, all views and literal joint/hand/foot/line-boundary closeups. Read their actual verdicts; this packet is not human approval.

Earlier [style](reviews/style-proportions.md) and [cross-view](reviews/cross-view.md) reviews correctly rejected002's disconnected contour routes. Their images/verdicts are preserved, not relabeled as final.

| Actual pass | Result / correction | CPU drawing time |
|---|---|---|
| [001](render-001/body-turnaround.png) | Broken vertex-sampled paint; rear underlit. Preserved before correction. |6.836s|
| [002](render-002/body-turnaround.png) | Surface-sampled paint/rear fill fixed; literal critics found disconnected routes. |9.198s|
| [003](render-003/body-turnaround.png) | Routes joined and bands rounded; parent found a grazing underarm paint patch. |9.687s|
| [004](render-004/body-turnaround.png) | Outer-pec route moved onto frontal mass; same body/cameras/scale. |9.809s|

All four CPU-only Spark-B jobs used the assigned8–15 lane, native8GiB/no-swap/300s limits. Each returned its1PID/2TIDs, cgroup and unit, with GPU empty and local driver collected **before image inspection**. [Latest physical return](render-004/physical-return.json). Opus CPU0–7 was untouched. No drawing workload remains; small owned source/image folders are intentionally retained on B without services.

Current sheet SHA256: `86196bd755545790435800d1b69f9a106b9bde600df35d22c5af3b4443f60f18`.
Read-only source: `design/ghosts/evidence/opus-single-agent-002/frozen-b72/b72-high.glb`, SHA256`e45151b6e0865a5eac8326e89056fd2e916f30a3c5558066892d62f77cc56f9a`.

C4 and the Opus Lead receive this reference packet. Model, rig, fit, installed game, performance and Derrick's final design decision remain separate. **No modeling is authorized by this sheet.**
