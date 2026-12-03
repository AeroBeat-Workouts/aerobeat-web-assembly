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

Next: full native affected flow in newly granted12:00–12:15 window, retaining input traces and any failures. See the active plan's11:55 checkpoint for exact resource/claim/cleanup rules. All11:40–11:55 resources were independently closed and claim released11:53.
