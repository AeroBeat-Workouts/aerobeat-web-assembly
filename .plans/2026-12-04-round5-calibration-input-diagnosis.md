# Flat33: the real recording does not supply the calibration hold

## Exact observed failure

The original guest flat Flow/mouse case on product9d782df1, testd9d6e02a and real prepared recording78e9 returned **104/105 FAIL in245seconds**. The exact assertion at `scripts/e2e-integration.mjs:1867` was **actual calibration reaches playing (never forced ready)**, after120000ms. No threshold or guard was changed.

Returned evidence is `.tmp/013-flat33-capture.log` and `.tmp/integration-e2e/local-20261204-144420/`. Parent read all109log lines in bounded chunks, the19-entry build map and final native state, and viewed `failure-round5-first-vertical.png` (SHA2560b094b6492f699b0b31aa1134cd842f90a9aa92558cc5fcffdd87123496916a4). Existing owner6ce independently diagnosed the same artifacts; its full report is retained at `.tmp/013-flat-motion32/DIAGNOSIS.md` and the result is recorded in open Bead3.30.

The actual case passed Setup, real menu CV, Home, Flow, all four canonical isolated Issue handoffs, Back, real Obstacles toggle/restoration, guest difficulty lock, disabled One-handed/Seated guards and shared-world checks. Explicit Play imported map33ad/Mantra and entered calibration in the same app/world. This is successful Play startup, not the session reaching playing.

Final native state is calibrating with a connected/readable gameplay video lease, running gameplay CV638poses and no video/CV/session error. The menu camera's false/0 values are expected after its handoff, not evidence that gameplay lacks a camera. The actual failure checklist shows all seven upper-body landmarks Seen, Elbows straight Ready, Arms level Waiting and Hold T-pose Waiting at0/2seconds. Flow explicitly does not require knees.

## Expected behavior

Genuinely measured upper-body poses must satisfy the pinned calibration predicate for a continuous qualifying hold. Only that real commit may lead to countdown and playing. Timer-only readiness, pose/state injection, fabricated or held-frame prefixes, guard relaxation and a visual-test substitute are not permitted.

## Execution path and pinned predicate

Owner6ce verified clean sibling source HEADs exactly equal the installed input77f52d3ae7f9fb8e0a7ef41cb0278b8b4548d9ba, gameplay10b294c1784e412fa922813da5f52f4c01ee797f and contracts5b6e536edc0a3502beeb77d0b5f6bcab66aa8f1f before source inspection. No future SDK implementation was substituted. Inspected assembly source matches9d78 and driver matchesd9d6.

1. Measured samples enter input `body-grid-service.js:526–585`; predicted or duplicate/out-of-order samples cannot accumulate the calibration hold.
2. `calibrationStatus` at1490–1513 requires confidence>=0.5 for nose, both wrists, both shoulders and both elbows in Flow, plus valid span. Knees and feet are excluded.
3. Let S be the normalized2D shoulder distance. Each wrist's and elbow's vertical offset from its own shoulder divided by S must be<=0.35. Both shoulder–elbow–wrist angles must be>=130degrees. All conditions are required together; defaults are in contracts `body-grid-contracts.js:155–161`.
4. The predicate does not separately demand wrists outside shoulders or a minimum lateral wrist span beyond its nonzero condition. Do not invent a stricter physical requirement when explaining the trace.
5. Input654–740 requires distinct qualifying measured timestamps spanning>=2000ms. A nonqualified sample clears the initial hold. A measured-input absence>=750ms also clears it at1111–1128. Down/up cycles do not accumulate a hold.
6. A valid commit at754–780 supplies real calibration readiness. Gameplay `session-coordinator.js:1085–1143` and399–405 then permit initial countdown; assembly `src/index.js:2459–2464` requests the start. Assembly5607–5653 paints the checklist from those actual flags.

## Most likely root cause

The directly observed rejection is arms-level. All required landmarks are Seen, and Elbows straight Ready also implies valid span in the inspected predicate. The screenshot does not identify which of the four level ratios failed.

The leading physical cause is unsuitable recorded motion. The29existing source phases across the full13.8seconds show front/waist, downward and overhead raises, not a sustained qualifying shoulder-level straight-arm hold. A continuous two-second physical hold would span several sampled phases. Uniform resize/translation preserves ideal relative ratios, angles and duration; another spatial reframe cannot create the missing pose or hold. Actual inferred CV measurements can still vary with size and placement. This is not evidence that the product predicate is defective.

## Alternatives and unknowns

- Confidence loss or small/edge-subject inference remains a possible secondary contributor, but it does not explain the observed frame with all seven landmarks Seen and elbows Ready.
- Measured gaps>=750ms can reset a hold. Aggregate638poses does not exclude gaps. No such gap is established as the cause.
- Menu interference, absent gameplay camera and failed Play import are contradicted by the actual downstream checks and final native state.
- Missing knees/feet is not a Flow requirement. No successful commit followed by a broken countdown is observed.

The artifacts do not record every measured coordinate, confidence, level ratio, elbow angle or uninterrupted hold history. They do not prove that all638samples failed, exclude brief interrupted holds, or identify the exact failing ratio. Those limits must remain explicit.

## Why earlier corrections did not solve this

The original recording selected Settings; flat31 moved the conflict into Account. The78e9 whole-video reframe successfully avoided both in flat33. Those spatial corrections did not change the person's movement into a qualifying hold. Decode/frame checks and real menu CV never proved gameplay calibration. The account-only neutral recording was never claimed suitable for gameplay.

## Minimal reproduction and proposed verification

Flat33 already supplies the reproduction; do not replay it unchanged. First locate and review one existing genuine whole recording with a qualifying hold of more than two seconds, allowing margin between the first and last accepted measured samples, followed by real movement. The phase must be available after Play-camera handoff, not only before inference starts. Do not splice, freeze, stretch or synthesize it.

C4 approved that existing-recording lookup and requires a candidate report before booking. A bounded T-pose/calibration filename lookup has not certified a source; it is not proof no unnamed recording exists. The exact later clean target is `local-20261204-084742`, `.tmp/013-between17-capture.log`: actual142/142PASS352seconds on acb/testef247f86, from03:47:42 through03:53:35 ET, with release03:54:47. That exact input is now recovered, not inferred: its native JSON14541 names `.tmp/013-held-tpose.y4m`; actual between17 owner log2 names `/home/derrick/aerobeat-release/aerobeat-web-assembly-release-candidate/.tmp/release-camera/held-tpose.y4m`. C4 authorized one read-only owned-cache listing/hash without a claim; parent used it once at10:31:31 ET, with no browser/unit/transfer/change. Remote25,920,528bytes/SHA256f6135a7ce6200a79c97b51c5a709a5f363144840f4e8d23f09eddb3e44b8ba52 matches local bytes. Owner6ce directly read all75local640×360/15fps raw frames: exactly ONE distinct pixel hash across the entire five seconds. This is a frozen still, not a genuine hold followed by motion, and is rejected for the current requirement. Historical actual runtime wiring remains proved; physical recording suitability does not. The existing producer explicitly extracts one image at3seconds and loops it. Its original inverse-direction l3r9→l9r3 human-camera source is the next single bounded whole-source duration check, not an approved playable candidate. If no eligible whole source is established by about11:00 ET, C4 will ask Derrick for a short real recording. IWER's genuine controller T-pose is not camera-recording evidence.

Only after a suitable source and NEW Center GO/C4 native assignment may the original case run. Observe real hold progress, calibration, countdown and playing, then continue unchanged downstream checks. If a genuine correct hold still resets, inspect confidence, level/angle rejection and cadence before proposing product changes. No new observer, framework or extra reproduction gate is requested.

## Recommended correction

Supply the required real input; do not change calibration, fabricate readiness or reframe this same wrong-motion recording again. The exact missing input is a verified whole real recording with a sustained qualifying upper-body hold followed by movement, framed clear of menus without clipping its wider pose. Suitability remains unproved. Bead3.30 stays open.

## Resource return before analysis

New C4-owned claim908f3fcfde9a4674be2a1b2dac605594 was assigned only for the09:40–10:05 ET window. All73owned threads were independently checked8–15 with16GiB/swap0 immediately before the actual09:44:19.888995 admission. Post-context performance/affinity is not inferred.

Exact unit stop and normal control exit0 ran09:48:25. Jobs415owner143,419tunnel255 and421driver1 are collected. Fresh independent SSH at09:50:30 proved all six exact PIDs, owned cgroup and profiles absent; honest terminal failed/failed/MainPID0/helper143; remote40405/5173 and local43931/5301 refused111; qa33 absent. C4 ACTUALLY released09:53:50 and cancelled fallback. First parent product read was after09:54:48. No continuing browser, resource, token, retry or GO remains. The owned cache/helper/recording are intentionally retained.

## Compact debugging record

Problem: Corrected menu input reaches real Play but not playing.
Observed symptom:104/105FAIL245s; calibration timeout; all seven upper landmarks Seen, elbows Ready, arms-level Waiting, hold0/2; gameplayCV638/noerror.
Root cause: Direct failed gate is arms-level; most likely the recording lacks the required sustained shoulder-level hold.
Evidence: Actual log/native/build map/PNG,29raw phases, exact pinned input/gameplay/contracts source.
Failed approaches: Spatial reframes removed Settings and Account conflicts, but cannot add the missing pose/time.
Corrective action: Review one existing genuine T-pose-then-motion source; no synthetic prefix or product workaround.
Verification test: NEW approved original case, real hold→calibration/countdown→playing, then unchanged downstream guards.
Related components: Input calibrationStatus/updateCalibration/advanceTime; gameplay requestStart/commitInput; assembly checklist/start handoff; e2e1867.
Remaining uncertainty: Per-frame ratios/confidences/gaps, candidate suitability and downstream flat gameplay/Between/Pause/Results.

## Final bounded source verdict — Dec4 10:47 ET

The recovered producer-original inverse-arm video was inspected in full-duration timestamped phases, not inferred from its extracted three-second still. Source SHA256 is52342d4536e94b38d606bcb96a429ca9bc3a71fc850f0055c84191528ca350a1;5,895,289bytes;1920×1080/H.264High/yuv420p/SAR1:1/30fps;457decoded frames;15.233333seconds of video and15.253seconds container/AAC audio. Full probe exited0 and the source rehash was unchanged.

The32actual viewed phases show arm-out peaks around3–3.5,6.5–7,10–11 and14–14.5seconds. Nonqualifying bent/crossed/lowered poses bracket them within1.5,1.5,2.0 and1.5seconds respectively; even the optimistic third bracket has failing endpoints two seconds apart. No continuous qualifying two-second physical hold is demonstrated, much less a three-second margin. The parent also viewed the complete inspection sheet `.tmp/013-flat-motion32/lookup-inverse-producer-phases.png`. Actual model ratios/confidence/cadence were not tested on this source.

This source, the previously inspected opposite-arm source and the historical frozen still are rejected for the current request. No playable fixture, reframe, browser run or resource action followed. The bounded lookup is finished, not a claim that no unnamed suitable recording exists anywhere. C4 received the final gap before11:00 and the stated request for one short real three-second T-pose followed by normal movement. No additional corpus search or guard change is proposed. Bead3.30 remains open awaiting that genuine input; the independent Preview correction/build work continues.
