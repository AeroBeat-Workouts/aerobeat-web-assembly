# Ghost round 3: faithful swings, athletic stances and model choice

Status: **Motion and rig source verified in the actual build. Generated choices published and browser-tested. Awaiting Derrick’s A/B/C choice. No chosen-model approval or playable republish.**

Owner: pico/session-ac7c7ec8-461f-4036-a216-16f142311665. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8. Beads ofpsj/0rkgj remain active. PhysicalVR kx9vq remains open. Preserve the current detached worktree/ref and other owners.

Assembly `.ghosts-runtime-candidate`: source/concepts committed and pushed6d65852a on `ghosts-xke31-ingame-review`; the completed QA/data/docs checkpoint follows. Renderer `.ghosts-renderer`: c1f9fac0202a15fa79ef81367e4de35b4e72757e, pinned tree3f8ed6113bb081c92ca58de6d35125c3d710b29b. Goal cap remains maximum safe integer.

## Approved scope and diagnosis

Derrick rejected the round2 model at18:42 ET. C4 approved this round at18:47, including realistic software XR input while he requests a physical Quest recording. The mandatory gates are actual human concept choice, then explicit approval of the chosen production model **before** updating the same playable link.

The old Flow driver held pitch60° through cuts. Rotation happened only away from scoring windows. Actual R2 Flow received15.2772Hz, with gap median/p95/max64.9/70.7/263.1ms; quaternion-step p95 was about1.54° and cut-window ranges effectively0°. Boxing already rotated substantially; do not generalize Flow’s problem to Boxing. The recorder stores full received poses without throttling. The decoder preserves them. Renderer IK moved equipment away from recorded anchors and reset visible-hand rotation.

Expected path: real input → original per-frame capture → recorded-clock sampling/interpolation → ghost frame → cosmetic body/equipment. Full VR anchor/quaternion stays authoritative. Body/elbows follow, never clamp controllers or stretch arms. Webcam Flow uses recorded calibrated wrist displacement in the same mirrored note grid, not predicted chart motion. Session rendering requests a sample each display update when the prior asynchronous request has settled; its150ms guard rejects stale/seek poses, not a sample-rate cap.

## Approved execution

1. **Motion:** preserve full VR pose; use recorded/calibrated body proportions and shoulder following. Fix scripted input to rotate through cuts, make real swing arcs and coordinated modest head lean. Record normal full songs with original scores. Physical Quest is preferred; never label IWER physical/native90Hz proof.
2. **Webcam Flow:** map wrist direction to local blade+X in calibrated mirrored grid coordinates. Use recorded timestamps, stable rest and deterministic gap/seek resets. Do not change original data, scorer or identity.
3. **Stances:** Flow light squat/spread feet/bent knees. Boxing orthodox/southpaw base matching observable stance; explicitly disclose inferred fallback when feet/stance are not reliably recorded. Blend body motion from these bases. No runtime settings panel.
4. **Choice:** use approved existing commercially usable Spark image model to generate several actual faceless cyan-A athlete concepts. Publish a separate page with existing-index buttons through SourceOps. Derrick chooses before production-model construction; primitive screenshots are not generated concepts.
5. **Production model:** implement selected design; capture actual turntable/front-side-back, motion/stances and real-scale camera/XR scene proof. Obtain explicit Derrick approval before same-link playable publication, then run public four-case native checks.
6. **Documentation:** retain FREEFORM fidelity references/residuals, native acceptance rows, Beads and focused regressions; commit/push coherent work. R2 model proof is historical, not R3 approval.

ui_fidelity: **FREEFORM cyan-A family.** The generated options are not yet approved design truth. Pin the actual chosen reference after the human answer and record production residuals. Do not substitute timeout or an agent decision for either human gate.

## Verified checkpoint — December4,20:07 ET

- Source complete: unclamped full equipment root/quaternion; visible hand at canonical Flow hilt; calibrated dimensions and athletic bases. Actual constants: half-shoulder.18m/width.36m, eye ratio.818/.936. Standing dimensions never follow head bob. Combined29 focused source tests and the actual Vite build pass. Baseline unrelated repository checks remain documented, not waived.
- Input:110° theoretical through-cut wrist motion, grip arcs and head lean. An observed cut-to-rest teleport was fixed with continuous preparation/recovery between notes;10 driver tests pass. Actual callback review of the current212-event chart at4ms gives88,002 hand samples, zero reach violations: maximum inferred head-follow reach.586546m below calibrated.621895m. Broader cross-hand corner reuse can exceed reach; nonblocking follow-up `aerobeat-web-assembly-zbs5j`, not a reason to restore clamping.
- Genuine XR: both176s normal Play runs completed and exported actual current-recorder originals. Flow8700 (66hits/146misses), Boxing146900; no score inflation. Canonical unchanged originals: `design/ghosts/evidence/round3-seeds/xr-{flow,boxing}.abxc.gz`. Existing R2 camera seeds remain byte-for-byte unchanged, with actual scores11450/3650.
- Recorded motion: Flow15.283Hz, Boxing17.275Hz software received rates. Flow cut medians98.13°/98.30°, versus R2 effectively0°. Not every cut reaches110°:28/212 below80°, six below45°, one right cut zero observed range. Honest distributions, gaps, hashes and strict identities: `design/ghosts/evidence/round3-motion-metrics.json`.
- Actual new-seed build `dist-ghosts-round3-new-recordings`: **72/72** normal camera/XR Flow/Boxing checks, zero errors. Passive actual-actor observation compares32 naturally supplied frames: maximum equipment-root/quaternion difference0; maximum world hilt-center error3.58e-7WU. Four arm lengths and manual-pause stability pass. This is sampled actual rendering, not a full-song/every-frame trace. Safe summary `design/ghosts/evidence/round3-qa-summary.json`; four safe canvas anchors `round3-new-recordings-boundary/*/advancing.png`. Historical angular/translucent mesh is retained pending choice, visibly unapproved.
- Concepts: actual assigned Spark B FLUX.2-klein-4B distilled, cached revisione7b7dc27f91deacad38e78976d1f2b499d76a294, Apache2 model license. Three styles×Flow/Boxing, all six final PNGs inspected. Original extra-arm B Boxing rejected/private; clean final seed4311. A saber/guard and C squat pose imperfections are disclosed. No TRELLIS/DINO image-to-3D run; licensing/access hold unchanged.
- Public choices: https://www.aerobeat-workouts.com/review/ghosts-concepts/ exact7file bundle SHA2562db26106d5de65f88f9310db8d2fd9ed6e5073b89c1703f586385266f9f53e84. Actual installed desktop/mobile/navigation **18/18**, six1024² images,3/1columns, no overflow/errors. Both existing index buttons and Back navigation clicked. Parent inspected actual desktop/mobile screenshots in `design/ghosts/evidence/round3-concepts-installed/`. SourceOps received completion; C4 has actual URL and human A/B/C request. Old gallery and playable unchanged.
- Hardware: C4 B GPU window used19:10–19:22, own model processes/units gone and lane returned. R4 C software browser used only CPUs0–7/8GiB/swap0, one context at a time; actual before/after all-thread masks verified. Job361 ended successfully after35m49s. Independent cleanup20:04 found zero owned PIDs/listeners/escaped processes and no profiles/control endpoint. Jobs363/403 tunnel/private origin stopped. Only small owned output/metadata roots retained. Standing claims remain C4-owned; do not release his claim or run new GPU work without a new window.

## Evidence and acceptance ownership

Live acceptance is native to this owner session, linked to ofpsj/0rkgj. Keys: `ingame-flow`, `ingame-boxing`, `camera-flow`, `camera-boxing`, `review-isolation`, `published-review`, `human-scale-silhouette`, `recorded-head-motion`, `recorded-tools-orientation`, `natural-length-ik`, `athletic-stances`, `generated-concept-choice`, `model-proof-approval`. Do not duplicate the live matrix here. Local-built function checks do not satisfy pending installed publication or human choices.

Worker slices completed: renderer/stance c1f9fac; webcam orientation; passive actual-pose harness assertions; recorded motion metrics. Parent integrated and ran actual builds/flows. Do not start another audit or rerun unchanged checks. Current rigs/poses are verified, not approved final visual design.

## Exact continuation

Finish the coherent QA/data/docs commit and push; report the actual result and clean hardware return to C4. Then await C4’s relay of **Derrick’s A/B/C+tweaks**. Once received, pin that reference and implement the chosen production mesh using this verified rig. Build it, capture required actual views/motion/scenes, publish model-only proof through SourceOps and obtain explicit approval. Only then update the existing playable and run actual public four-case QA. Keep this same goal active; dependency waiting is not terminal blockage or completion. Do not revive the canceled obsolete R2 standby wait or treat silence as selection.
