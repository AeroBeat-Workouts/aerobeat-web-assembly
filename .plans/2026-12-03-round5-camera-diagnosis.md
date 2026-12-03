# Round5 camera diagnosis — Dec 3, 11:20 ET

## Exact observed failure

Actual candidate `5c480381` / `integration-C8lE3VIn.js`, actual driver `544307e8`, Spark-a software Chromium, recorded held-T-pose input:

`FAIL round5-first-vertical actual production video frame and CV poses, not a timer :: {"session":false,"readyState":0,"poses":0,"busy":false}`

The run ended 10/11 after 128 seconds. Native Setup→Webcam and mouse hover over Allow passed. Failure occurred while waiting for real capture, before Home, calibration, gameplay or new Pause/Between. This is not evidence that Pause works or fails.

The actual failure PNG shows the initial permission panel, not a blocked/error panel. The native JSON omits camera status and does not record whether the hidden controller button received its delegated click. It therefore cannot identify the underlying failure.

Evidence: `.tmp/013-native-runs/local-20261203-160709/` (native JSON, setup/permission/failure PNGs, metrics). All remote evidence copied successfully by job140. All browsers/controllers/units and port5173 were independently absent; exact claim released at11:13 and Center notified before11:15.

## Expected behavior

A genuine native Allow click starts the existing camera controller. Only an actual session, decoded video and production CV frames enable Continue. Calibration remains an explicit Play operation. No physical webcam is required: this test uses the recorded fake-camera source.

## Execution path

1. Playwright sends a real mouse click at the projected native `allow-camera` target.
2. `src/menu/hands.js:237–245` resolves that click against its current target rectangles and calls the native part callback. Mouse click remains a parallel path even when tracked wrists own hover.
3. `src/integration/app.js` delegates Allow only when the current camera has no session and is not busy, using the existing `.aerobeat-camera-button` click handler.
4. `src/menu/webcam.js:169–185` sets busy, then starts capture or stops an existing session. Start calls `getUserMedia`, plays the video, initializes the real production CV service, and stores its returned session. A caught failure writes `Camera unavailable: …` to controller status.
5. `webcamView()` maps a session to framing and a camera-unavailable status to blocked. The observed screen remained permission.
6. The runner waited for real session/video/CV and failed without changing readiness or poses.

## Most likely root cause

**Not established.** The permission screen and absent session make the native-click→controller-start path the first place to inspect, rather than assuming missing Spark webcam hardware. A missed click, stale/duplicate controller selection, or a start/stop sequence remain possible. We did not capture the needed click count/status transition.

## Alternative hypotheses

1. **Allow dispatch/controller identity problem:** most directly consistent with an unchanged permission screen. Check native selection completion, number of camera buttons, current controller identity and controller click count.
2. **Capture started then stopped:** possible because the existing DOM handler toggles an active session. The native guard should prevent a second native Allow action from stopping it; trace actual events before changing it.
3. **Capture/CV exception:** possible, but a caught exception should leave blocked status, unlike the observed image. Read actual controller status and error transition next time.
4. **Accidental physical capture:** must be detected, but current evidence argues against it. The copied actual remote launcher is byte-equal to the retained local helper (SHA256 `39610c689b6ae23e2b75e9fef122eebfb7fd31ae3aab0efa880b61e1fddff60a`). It explicitly launches with fake-device, fake-permission and recorded-file flags; the driver also confirmed the recorded file exists. This is source/launch evidence, not an actual device-track observation. Never fall back to a real device silently.
5. **Hidden-video decoding:** speculative and does not explain an absent session by itself. Do not change video visibility on this theory alone.

## Why earlier attempts did not settle this

- c12 actually passed flat108/109 (only missing Pause) and IWER131/131. Those results remain bound to c12, not this candidate.
- One new-build run reached97/98 but the runner demanded nonexistent `round5.active`; the actual public getter is `round5.route`, null when inactive. That probe was corrected, not the product.
- A later run failed initial native selection. Mouse hover synchronization was added to establish actual input readiness.
- Requiring mouse hover while camera tracking owns wrists was invalid: `hands.js` explicitly gives camera wrists hover and real mouse click a separate path. The driver now requires mouse hover only when no camera owns wrists. That correction did not prove this later Allow action dispatched.
- No camera-product fix has been made from these hypotheses. Do not keep retrying delays or replace the real CV/readiness oracle.

## Unknowns and proposed verification

Before another product change, in a fresh approved software-browser window:

- Record privacy-safe actual fake-device/file flag booleans, and after capture only whether the track is the fake source. If not fake, stop; use the recorded fixture, never a physical fallback.
- Observe native selection completion and the delegated camera-button click without replacing either callback. Record button count, busy/session/status transitions and video error/readiness. Do not log raw device identifiers, private URLs, credentials or OAuth codes.
- Distinguish no callback, wrong controller, capture exception and later stop. Compare against the unchanged c12 Allow path if needed, not a fabricated session.
- The smallest reproduction is Setup→Webcam→Allow only. Do not spend the next window rerunning all Issue/Options steps before resolving capture.

## Recommended fix

No product fix is selected until those observations distinguish the hypotheses. Then fix only the demonstrated dispatch/controller/capture defect and add a focused regression. Verify real recorded capture first, then the actual native Pause/Resume/Exit and natural two-song/Between path. IWER, touch, Boxing, genuine account and registered fidelity remain pending on the new candidate.

## Debugging record

Problem: New-build real camera onboarding does not reach framing.
Observed symptom: Native Allow path ends with no session/video/CV, initial permission panel, 10/11 after128s.
Root cause: Unknown; first inspect native click delegation and controller identity/status.
Evidence: Build5c480381, driver544307e8, local-20261203-160709; actual launcher matches fake-camera helper.
Failed approaches: Incorrect active getter and camera-owned mouse-hover assumptions corrected; neither proves current capture dispatch.
Corrective action: Add bounded read-only transition observations; no speculative product patch.
Verification test: Actual recorded Setup→Webcam→Allow, then affected real gameplay and fidelity.
Related files/components: integration/app.js, menu/webcam.js, menu/hands.js, scripts/e2e-integration.mjs.
Remaining uncertainty: Callback delivery, controller count/identity, status/exception and possible stop; actual fake track not captured.

## Update — Dec3 11:55

Unchanged5c camera-only native flow now genuinely passed15/15 twice (local-20261203-164903 and165042): actual fake-device/permission/recorded-file flags all true, one stable controller/button, delegated DOM click, Asking+busy→Loading→Camera-on+session, decoded video4/CV4, no early calibration, same world, no page errors. No camera-product patch was needed or made. The earlier run164342 failed7/8 at Setup selection before camera and had one idle controller with empty status. The original intermittent native selection miss remains unexplained; do not closeigbz or relabel a full first-vertical pass.

Source comparison additionally confirms camera/hands/runtime/kit/primary/pins unchanged sincec12; the new gameplay subscription exits while in menu. Actual camera hardware absence is not the explanation for the two successful recorded captures. Actual-device track identity was not separately recorded; browser launch explicitly used the fake-device/file source.

Read-only native click traces now preserve trusted event/canvas path, real part guards and projected rectangles plus controller transitions. A capture-listener microtask can precede later event handlers; do not treat its flash0 as a failed selection. The next-frame sample is separately labeled. One diagnostic bootstrap failure (CDP command line unavailable without enable-automation) was a launcher setup error, fixed explicitly before the genuine passes.

Historical next at11:55: full native affected flow in newly granted12:00–12:15 window, retaining input traces and any failures. All11:40–11:55 resources were independently closed and claim released11:53.

## Update — Dec3 13:05: a native timing cause is now observed

Unchanged5c full flat127/127 and IWER133/133 passed with real camera/CV/calibration. New0.1.3 builda232899e/DyYTJXit then passed genuine natural flat142/142 in345s, including first-song completion, Between Pause/countdown cancellation, fresh3 on Resume, next song once, later Pause/Resume/Exit/results/Home in the same world. The old Between111/112 failure was a separate, positively dispatched click followed by an armed pointer hold selecting twice. That defect was reproduced in actual hands.js and minimally fixed using its existing consumed-target latch/cancel path (ffccdb08, pre2PASS/1FAIL→post3/3; affected237/237). Do not conflate it with the camera miss.

The following scoped Settings journey failed10/11 at camera capture128s BEFORE the footer; aggregate152/153FAIL is preserved. Exact raw evidence: `.tmp/013-native-runs/local-20261203-174344/round5-settings-version-flat-native.json`, lines88–149. At6897ms a trusted native canvas click landed inside Allow's actual rectangle. The part was visually fully revealed (show1/want1/enabled), but **target.live=false and menuMoving=true**. Capture-microtask fields agree; next frame had live=true/menuMoving=false but flash0/blockedtrue. No delegated controller call/status/session/video/CV appeared. Runtime correctly rejected a click during its transition guard. This is a demonstrated runner-readiness defect, not missing camera hardware or a reason to patch webcam.js.

Corrective QA change: the existing native target wait now also requires !menu.moving and, for interactive parts, p.target.live===true. It does not alter runtime guards, fabricate poses/session/readiness, or increase the camera timeout. Actual short camera/Settings replay remains required before closingigbz. Earlier misses without this live/moving sample remain retained, not retroactively declared proven.

All new artifacts copied after a10s foreground transfer timeout was recovered by the bounded background transfer. Finalowner1189048/browser1189060, owned controllers/descendants/units and5173 independently absent12:54. Compute ended12:51; exact claim1919c66bb6c94be7a71a639f307c8569 released12:55:08 (registry8s late, no continuing workload), Center notified. No current hardware claim/browser/server. Historical next at13:05: short actual flat and IWER Settings checks on the existing a232 artifact with corrected driver, then pinned-reference PNG protocol; do not repeat the six-minute natural run for a QA-only wait change.

## Dec3 13:48 — camera symptom verified fixed; separate VR diagnosis

Corrected native-readiness driver on unchangeda232 passed actual flat Settings **33/33**: production video/CV, Home, readable0.1.3/a232 footer, readonly/back/remount/sameworld/noerrors. Parent viewed the realPNG. Camera Beadigbz is closed with these exact results and all earlier failed evidence retained. No camera-product code was changed.

Independent IWER **13/14FAIL14s** is new Bead**zffk.3.7**, not an unresolved camera failure: realXR entered, secondnativeenter-vr rayhoverPASS/holdFAIL beforeHome/footer,1request0ends/noerrors. ActualfailurePNG is black1280x800; old5cIWER133/133HomePNG visibly renders. Actual handoff path source tests6/6+affected240/240 andparent47/47PASS, no hands defect reproduced; unpressed samples naturally releaseconsumed. Cause unknown. Bounded read-only actualhands/runtimelive/blocked/frames/visibility/contextlost observation is ready for ONE short IWER replay; no product/SDK/guard patch or forced screen/readiness/pose.

Raw flat `.tmp/013-native-runs/local-20261203-182025/`, VR `.tmp/013-native-runs/local-20261203-182044/`. Samebrowser independently regenerated18losslessreferencePNG+18JSON, not fidelityacceptance. Job44 exited1/aggregate46of47; allartifacts copied by45. Computeclosed13:21:50, independentlyabsent13:28; exact5d8d30d2d1a8473f8277ea94e3666abb released13:28:32 andCentercomplete before13:30. No currentclaim/browser/server. Next run: release immediately after cleanup, before artifact analysis.
