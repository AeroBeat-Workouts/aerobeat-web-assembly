# Reference-matched sabers and gloves — active

Derrick approved this phase through C4 on December 8, 2026 at 14:54 ET. Build Flow sabers and Boxing gloves first; the helmet is held. Preserve the actual hands, body, rig, weights, rest transforms, morphs and poses. No new asset is art-accepted yet.

## Current decision — December 8, 18:58 ET

**Both props now export within budget. Their appearance and actual hand fit still need work.** Exercise the new glove and the rendering fixes in the real app before further blind fitting.

| Deliverable | Actual result | Next change |
| --- | --- | --- |
| Saber 004 | 1,440 game / 3,160 high triangles; four physical materials, zero maps. All eight views opened by author and Lead. Grip panels intersect the shell. | 005 source replaces overlapping panels with shared boundary topology. Final grip dimensions await the actual Flow hand-opening measurement. |
| Glove 002 | 2,448 game / 18,944 high triangles; four physical materials, zero maps. Native checks place all 1,315 unchanged fist witnesses inside both cavities; cuff centerline ray passes. All eight views opened by author and Lead. | 003 source restores a distinct thumb, dark palm, cyan structural rails and broad white cuff. The current plain mitten is NOT a reference match. |
| Private renderer | The first genuine new-Saber app run captured 40 current-state images. It exposed missing transmission input and an oversized legacy halo. | Reviewed private camera scene-color grab and selected-Saber halo suppression pass the parent's 13/13 source tests. Actual corrected GPU appearance remains pending. |

**Next actual check:** worker 31.4 finishes the bounded offline hand-opening diagnosis, then runs ONE fresh contained `runtime-fit-002` check. Explicit GO was sent at 18:56. The actual build `dist-ghosts-r7-reference-equipment-002` contains Saber004 and Glove002 with the preserved remodeled HIGH/LOW body; parent build passed in 935 ms. Capture both modes: 80 native current-state images, both hands/detail levels, front/side/TOP/three-quarter, context/hand/forearm. This is an engineering check, not final art acceptance. Modelers remain source-only until its physical return and a separate next release.

Latest verified returns: C001 at 18:23:58.446; Saber004 at 18:34:48.910; Glove002 at 18:45:50.487. Lead read the actual return records. No next Blender job is released. C001's original capture remains FALSE/driver exit 1: its sole error is the actual `/favicon.ico` 404. Offline panels retain that original failure. Do not rewrite it as a pass.

## Ownership and execution

Owning repo: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`. Stay on detached HEAD and push `HEAD:ghosts-xke31-ingame-review`. Lead is `pico/session-ac7c7ec8-461f-4036-a216-16f142311665`; report only to assigned C4 `pico/session-43415b9f-d800-4133-977e-393b093a76a8`.

Parent Bead: `aerobeat-web-assembly-yddvd.13.31`, in progress. Ordinary workers:
- 31.1: `ee0d1b03-8d52-4de2-b8dd-b7edc29588c3`, Saber scripts and Flow artifacts.
- 31.2: `c0ecdaa4-37db-47f3-8081-e2c086db04dc`, Glove script and Boxing artifacts.
- 31.3: `f631649f-dc0b-4f7a-9c13-4ec56df529a2`, private app/build/material integration and focused tests.
- 31.4: `da36a5d8-7b01-433b-aa45-28eaeef06187`, contained runtime controls/captures and observed grip diagnosis. Its old task28 stays closed; old artifacts are immutable.

Commit only coherent completed owned work. Exclude active artist/runtime edits. Previous checkpoints: raw inputs/generation `ba35d6223216511ce8848746ebde8363a476f62e`; private integration `da1e85e4b27a910d5e734b495f09ad8781ea07fb`; frozen Saber002 failure/Saber003 success and current-only capture `c156971a80477483d6c4dd438e49d27fb03440f9`. Each was pushed and verified against the exact remote, with Dolt pushed.

## Asset and reference contract

Use the unchanged 1448×1086 originals in `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/`: `aerobeat-render-flow-sword.png` and `aerobeat-render-boxing-glove.png`. Upper front/side/back/three-quarter panels and isolated product details are design truth. Exclude text/lifestyle/person panels. The glove's source three-quarter edge may itself be clipped; disclose it. Other supplied equipment sheets are reference-only; do not build them.

Keep silhouette, white shell, cyan glass and glow. Simplify the older electrical microdetail toward Frutiger Aero and Quest2 performance. Saber blue is canonical geometry; green is a supported appearance, not another shape. Glove FRONT is the dorsal circle; BACK is the dark palm. Product critics must compare literal views, not body Concept B or a three-quarter proxy for front.

C4's 18:19 direction supersedes mandatory raw-mesh reconstruction for the rigid Saber: use a written measured parametric specification, low-sided lathed/extruded profiles, proper grip panels, separate emitter/guard, minimal bevel. TRELLIS is a proportion reference only. Glove stays organic: clean the generated sculpt or use an organic mitten with thumb and cuff. No need for unused voxel capability probes. No voxel/Boolean/Decimate dependency in the current correction paths.

Game budgets: Saber ≤1,500 triangles; Glove ≤2,500; ≤4 material families each; zero image maps. Omit fine detail under this budget rather than add geometry. Report actual triangulated GLB counts and draws. Retain raw, cleaned high, game low and editable Blender source. Do not stage the 347.8 MB uncompressed glove blend. Retained raw PLYs and compressed archives remain available.

Saber GLB long axis is −Z; measured grip point remains `[0,0,-0.055404309430586905]` through004. Factory scale remains2; existing private palm offset is +0.075 in Hand Y. The old approximate 0.034-world-unit opening is coarse and axis-specific, NOT a universal fit diameter; current app images show clearance. Fit the prop to the preserved actual hand, not the reverse.

Glove origin is Hand; +Y distal, +X thumb, +Z dorsal, opening −Y. Factory scale remains0.75, left/right frame Y rotations +90/−90, retained child +Z0.05 is compensated, and the right-child X mirror occurs ONCE. Bind-design witness containment is not actual posed-factory fit or exhaustive wall-thickness proof.

## Actual product checks and held acceptance

Use real `AeroPlayCanvasRenderer.stageSaber/stageGlove`, selected new GLB bytes and authored physical materials. The SDK remains read-only at `1a45a04246db69e57af34d0e3fe9082f29d8eb17`. The private instance preserves white/dark/glass materials, tints authored glow and now suppresses only the duplicate fixed-size canonical halo. Normal equipment/defaults stay unchanged. No parallel prop renderer, unlit fallback or color change to hide a missing scene sampler.

Inspect every changed asset's high/game front/side/back/three-quarter before scoring. Fix self-visible defects first, then commission fresh independent literal-panel critics. Finally verify closed-grip contact, glove fist/thumb enclosure and cuff fit in actual production poses, both hands/detail levels, including TOP. Preserve original HTTP/console/upload/camera/return checks and native pixels; current-only captures make no old-before/new-after claim. Concept B is body-front context only.

Keep the existing acceptance tracker in Lead session `session-ac7c7ec8-461f-4036-a216-16f142311665`; do not duplicate its live matrix here. Original 38 rows/266 definitions, four .90 failures, camera/FOV/DPR/opacity, masks and scorer remain unchanged. Final scoring waits for Derrick's acceptance. Source tests/builds and screenshots are not installed/default/public/Quest or recorded31-channel-retarget acceptance.

## Admitted resources — no widening

C4 explicitly granted B 64 GiB unified memory per job at 16:28, GPU visible. Retain B claim `14933e47ae114fcb9a5479bca18a7c0a` and C claim `f54952b6c61c43f79c91ed2b1958f83a`; NEVER release/reclaim them. B window is December8 15:30–23:00 ET; physically return before23:00. Fresh registry, named-host SSH and headroom/baseline before every load. ONE heavy job at a time; verify complete physical return before the next, including serialized Blender.

B: CPU0–7 for ALL threads plus kernel cpuset, no owned swap, 270-second watchdog/300-second unit. Hard stop if host MemAvailable falls more than64 GiB from its fresh baseline. Existing host swap is not owned-job swap. No other host, heavy local fallback or silent memory/profile widening.

C: software Chromium, CPU0–7/all threads/kernel cpuset, 8 GiB/no swap/180-second unit. Local driver: CPU0–7/all threads, 8 GiB/no swap/150-second unit; observer AND forwarder INSIDE. Disclose unavailable local cpuset observation rather than claim it. Verify actual PIDs/TIDs/cgroups/GPU/ports return; protect foreign CPU8–15, ports and browsers. Claims do not grant installs/deletions outside scope.

Shape-only generation must never call nvdiffrast, directly or indirectly. Reuse `scripts/ghosts-r5-trellis-geometry.py`; never the textured pilot `run_trellis.py`. Installed TRELLIS has no supported multiview entry: use one complete generation view and all literal panels for correction, not an invented sampler. Retain “Built with DINOv3” credit. Repeated OSS inadequacy goes to C4 for Derrick's paid-service decision; no paid service, credentials, public rollout or release is authorized.

## History and completion

The old forearm/gear phase is frozen under `.plans/2026-12-08-ghost-forearm-remodel-equipment-fit.md`. Two fresh critics each marked taper8 MATCH/equipment8 NOT YET; old fit is not silently repaired by new props. Handoff reached C4 at16:13 (inbox82bb4b14-1ea2-4999-a38a-66b0c6614ecf); source/evidence is pushed at23b2ddaf342966b68967a7ffffb4d025943c9d9a. One old-phase critic pair used; no speculative old-gear retry.

Both raw shape-only generations succeeded and returned. Saber voxel001/002 failed; actual saved diagnostics do not establish whether native voxel support or corrupt source caused failure. Direct contour003 exported a valid prototype but not accepted art. Glove001's wall crossing failed honestly; organic002 repairs it but loses major reference architecture. All histories remain in `design/ghosts/evidence/round7-reference-equipment-001/`.

Complete only after corrected product views/critics and actual grip/cuff results support delivery. Update affected READMEs/Beads, commit/push coherent work, verify exact remote and Dolt, record reusable memory/rebuild local-vector, then report exact results and limitations to C4. No default/public/installed/Quest acceptance is implied.
