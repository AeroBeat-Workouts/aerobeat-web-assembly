# Webcam menu: comfortable shoulder-relative pointers

Status: approved direct Derrick via C4, December 9 13:58 ET; implementation in progress.
Owner: current bounded Lead; Parent Lead467 / C4. Reused Bead: aerobeat-web-assembly-zffk.11. Umbrella: aerobeat-web-assembly-fz8cg. Branch: menu-integration. Provisional ehutq is closed as a duplicate, not completed implementation.

## Decision and next check
Implement a Root-owned menu-only pointer mapper using each wrist's own measured shoulder and the measured shoulder span. Consume the existing native CV stream; never modify gameplay coordinates, calibration, judge, producer pins or models. Parent owns actual browser/video proof; no browser or hardware starts in this lane. A841 owns runner files, which are excluded.

Next check: focused raw-pose mapping regressions for each wrist and all four corners, confidence/loss/translation/aspect; then existing native hands tests. Ask Parent before app.js/index.js edits and before changing both-wrist selection to single-wrist hold; these boundaries are currently pending.

## Diagnosis before code
- Observed source failure: src/menu/webcam.js:33-40 cover-fits raw wrist positions directly to the canvas. There is no per-wrist shoulder origin or comfortable reach gain. src/menu/hands.js:117-126,163-174 requires two wrists to agree; a single wrist cannot hold-click.
- Expected: each wrist can move across the full actual native menu and hold to select actual controls, from a comfortable shoulder-relative raw pose.
- Execution: legacy Use camera -> startWebcamWrists -> separate production CV -> wristsOnCanvas -> hands.setWrists -> agreement -> native target.onSelect('dwell'). Main setup instead prepares/starts the game's native graph CV and does not bridge its frames to hands.
- Root cause: the menu maps the camera image, not each arm's comfortable control region; main native stream lacks a menu bridge. Gameplay hand strictness is unrelated.
- Alternatives: wrong authored gameplay hand and content transforms cannot cause menu coordinates; mirror/aspect errors can contribute and must be tested, but cannot introduce a missing shoulder-relative grid.
- History: actual Beads search found l17o (closed cover-fit implementation, commits564b516/ca02db3/b8ab6c0/6f0f508, fake-camera two-wrist hold probe reported) and zffk.9/.10 (closed proposal deliveries only), plus open zffk.11. The existing Dec3 plan explicitly says NOT IMPLEMENTED. Reuse .11 rather than duplicate it. Git history of webcam.js/hands.js contains cover-fit/native framing/recording changes, not this shoulder mapper.
- Unknowns: actual browser corner targets and final behavior await Parent's allowed raw-pose actor run; source checks are not installed acceptance. Parent approved the narrow app binding14:26; tracked-wrist selection policy still awaits C4.
- Minimal reproduction: raw shoulders x=.4/.6 and wrist moving around its own shoulder, while the menu expects the entire camera frame as its range. Opposite screen corners need excessive cross-body travel in cover-fit. A sole tracked wrist never produces agreement.
- Verification: source raw-pose regression must map both wrists independently to each corner, preserving original raw objects; native hands tests must retain normal leave/rearm, disable/stale behavior. Parent drives fresh raw frames through existing CV, moves then holds >=520ms on real menu controls, without callback/readiness injection.
- Recommended fix: one pure menu-only mapper plus the smallest existing-native-stream adapter and, if approved, tracked-only single-wrist dwell. No SDK/producer change or second CV.

## Tasks
1. Inspect exact source/history and claim bounded Bead — complete. Live S1 remains bundle2639a001, Root bd252368+, inputd030218/gameplayd8b8600; camera WIP and staged UI5eb are not live.
2. Coder pass: implement menu-only shoulder mapper and focused raw-pose tests — complete. Child bcab746c-ba98-4c79-b69f-a64c697cd676 was verified running by list_agents; corrected second report delivers the actual Dec3 asymmetric boxes and fallback1.6S, 18/18 source tests. First symmetric version was superseded before integration. Lead reviewed actual39-line mapper/147-line test, connected existing webcam.js wrapper to that same mapper and owns native-webcam.js borrowed-stream adapter plus tests. No parallel mapper or second CV is introduced.
3. Native single-CV wiring — source complete after Parent14:26 approval and exact-region announcement. app.js27 import,167–168 null compatibility observation,211 legacy mount removal,267–274 native bind/dispose are the ONLY app changes, left UNSTAGED for Parent combined commit. Normal integration cannot mount the standalone camera/CV factory. Current visible webcam menu borrows game.graph.cv and game.videoElement(); gameplay/XR/hidden/replaced/disposed menus release ownership. No index exposure needed.06camera a242 calibration generations and observation remain untouched. Existing both-wrist agreement remains unchanged: Parent forwarded EITHER-wrist policy to C4 and explicitly requires waiting.
4. Validation — PASS140/140 across mapper/native binding/hands/webcam-only/calibration app/onboarding/native calibration facade. New tests execute ACTUAL bindRound5 with the actual borrowed-CV module, including every host enable/disable/lifetime boundary. A19th mapper test compares two real pinned input services through native T-pose commit and subsequent raw wrist movement; every native field is equal except legitimate per-instance calibration IDs. Raw poses and captured metrics remain equal. Initial comparison exposed only different instance IDs, now explicitly normalized in that comparison. Node syntax, check:jsdoc, check:imports and whitespace PASS. Actual browser/video NOT RUN as directed.
5. Source slice61eac314 and checkpoint29643f1f pushed; tests remain in existing test:unit. Native binding regression changes require Parent's unstaged app diff in the combined integration tree. Parent owns staging/committing app.js and real browser/video. Next: wait for C4 EITHER-wrist clarification before any hands.js change; apply only the confirmed rule, rerun focused checks, then Parent/A841 executes actual menu corner actor. No native each-wrist-alone hold-click completion is claimed.

## Raw actor handoff for Parent/A841 (not executed here)
Use the same actual menu and `menu.hands.targetsOnScreen()` to read current native control rectangles. Pick visible enabled controls in all four extreme menu regions; target each real rectangle centre, never a new board or callback. Keep actual routes/action outcomes as assertions and reacquire targets after navigation. Use each wrist separately; omit or lower confidence on the other wrist, not its shoulder.

For target CSS centre(x,y), let u=x/canvas.clientWidth, v=y/canvas.clientHeight. From actual source dimensions W,H and raw shoulder coordinates, S=hypot((right.x-left.x)*W,(right.y-left.y)*H), R=1.6*S. Inverse raw wrist coordinates are x=ownShoulder.x+(a-u)*R/W (a=.85 for left, .15 for right), y=ownShoulder.y+(-.6+1.3*v)*R/H. Preserve anatomical names. Move through fresh raw frames, then hold at least520ms with a new genuine measurement timestamp each frame; leave/rehover between actions and let native movement/resting-target guards clear. Missing/stale wrist must cancel rather than shorten the next hold.

The frozen native CV service cannot have its getter reassigned. An allowed synthetic raw actor can intercept the existing MediaPipe worker message `type:'result'`, replacing only `frame.landmarks` at that actual raw-pose boundary while preserving requestId/frame metadata and fresh measurement timestamp. Producer evidence: vendor worker src/mediapipe-worker.js155-163 emits result.frame. Do NOT inject loaded/prepared/running/calibration/readiness or call target.onSelect/kit callbacks/setWrists directly for the actual acceptance journey. Such a run proves injected-raw-input native menu behavior, NOT detector accuracy or a real athlete's comfort. Parent/A841 chooses the existing runner mechanism; no production injection API or runner file is added by this lane.

## Scope and evidence
No layout/art change or new overlay/testboard. Parent retains the existing actual-build acceptance matrix and required video proof. Source checks will be labelled source-only; no physical comfort or installed proof inferred from synthetic poses. Noncritical top-level README changes remain Parent-owned. Protect foreign dirty plans, app.js, preview/test files and runner files.

## Debugging record
Problem: webcam menu corners require excessive reach and current sole wrist cannot hold-click.
Observed symptom: camera-cover mapping and two-wrist agreement in actual source.
Root cause: no per-wrist shoulder control region or native CV-to-menu bridge.
Evidence: webcam.js33-40/58-114; hands.js117-126/163-186; app.js200-211/722-768.
Failed approaches: previous gameplay investigation is unrelated; no code fix attempted for this menu assignment.
Corrective action: bounded Root mapper and approved native adapter, preserving gameplay and single CV.
Verification test: each wrist raw-pose corner mapping, native dwell rules, Parent actual menu actor/video.
Related components: src/menu/webcam.js, hands.js, native game.graph.cv.
Remaining uncertainty: actual visible/native controls and physical accessibility await real flow proof.
