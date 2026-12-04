# Keep a locally stopped camera's captured video

Implementation worker: session-53a85c56-9f13-423c-9f4a-a436a7e75e96. Integration owner: Task Lead session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Bead: aerobeat-web-assembly-d6qs6 under f0hw. Approved bounded product fix, isolated from b7048b45d60a240519d473719cab264899df3352. Parent owns integration/native verification; afb owns the separate E2E driver. The worker did not push or edit shared trees.

## 1. Exact Observed Failure

C4/Parent identified that local End camera discards captured video. Source directly confirms the causal contradiction: feature stopCamera (237–240) calls controller.dispose, nulls the controller, releases its stream and removes the registered device. Controller dispose (293–298) aborts transport, disposes the recorder and clears its chunk manifest. This is cancellation, not a video-preserving stop. No browser reproduction was performed by this worker. The unrelated Natural heartbeat/socket failure is Parent-owned and is not evidence for this bug.

## 2. Expected Behavior

A local record-only stop ends only this encoder, drains available captured bytes and preserves its fixed clock/manifest until the later real session End permits finalization. The player, other camera, scoring and pause timeline continue. Do not remove an expected recording device, restart the single-use recorder, stop borrowed session/CV tracks, or send global End. Setup cancellation before capture may still dispose without inventing an empty video. Real application disposal/account cancellation must still abort.

## 3. Execution Path

Existing stop-camera action (and dedicated-camera End) enters feature.stopCamera. The current unconditional dispose aborts the controller and recorder upload signals. Recorder dispose finishes cancelled; queued upload work checks active and is ignored. The controller clears manifest and loses its poll identity. In contrast, recorder.stop queues native Stop, closes native pauses, freezes elapsed time, releases owned tracks, awaits ordered uploads, then invokes controller.finalize. Controller.finalize preserves the recorder's actual start and stop clock, awaits sessionEnded, and sends the retained ordered manifest. timed acknowledges authoritative ended responses even while ordinary apply is blocked during terminal drain.

## 4. Most Likely Root Cause

A local capture action uses whole-session cancellation. The feature also removes the expected device, which the API needs for finalization. Merely substituting existing terminal endLocally is insufficient for Player+Front: terminal blocks its continuing scored-hit collection, pause publication and later winning global End; feature saving callbacks also quit/navigate gameplay. Capture completion must be separate from session terminal state.

## 5. Alternative Hypotheses

1. Upload/backpressure failure: real failures can cancel video, but cannot explain the unconditional abort/manifest clear on every stop-camera action.
2. API requires early global End: contradicted by API82 finalize contract. It requires state ended and expectedDevices membership (domain finalize 325–340), not that native capture ended at the global End timestamp. Early native stop can wait for later End.
3. Borrowed camera ownership: relevant regression risk, not the cause. Feature clones borrowed CV video tracks; recorder does not own a supplied stream. Only the feature's silent lease may be released.

## 6. Why Previous Fixes Failed

No prior product repair for this local-stop path was attempted in this task. Earlier queue-drain/global-End fixes retain video when stop is used, but local stop bypasses them through dispose. Frozen-clock visibility and hit-driver work do not alter this path. Reusing cancellation or forcing global End would address the wrong operation.

## 7. Unknowns

Native encoder fragment delivery/decoding and real paired camera behavior remain unverified; Parent must run the affected build after integration. The existing web Node suites provide controller/recorder and feature/API-JSON fixtures, not an approved direct no-server client-to-API82 composition. No new harness or server will be introduced. Existing API lifetime/finalization deadlines remain unchanged; no indefinite retention is promised.

## 8. Minimal Reproduction

Use the existing feature fixture: arm a camera, start its recording, hold its final upload, invoke stop-camera, then inspect the supplied upload signal/device DELETE. Baseline disposes/removes instead of retaining the active recording. A focused regression will require native stop/drain to remain pending without global End, then accept one complete ordered manifest after later genuine session End. Setup-only stop and full feature dispose are control cases.

## 9. Proposed Verification

First run the new feature regression against unchanged production to record RED. Then test controller/feature paths for combined Player+Front and dedicated Front/Side: available chunks plus final tail retained; no global End/quit/device DELETE on local stop; borrowed original CV track stays live; later recording/pause commands cannot restart capture; heartbeats continue; one manifest follows actual session End. Verify frozen native start/stop/pauses and player scored hits across local stop/pause. Re-run prestart cancellation, full dispose and existing cap/backpressure/clock/account tests. Source fixtures are not native acceptance.

## 10. Recommended Fix

Add a narrow capture-only stop using the existing recorder.stop pipeline, with a single capture-stopped latch independent of session terminal. Keep poll/player authority/scoring alive; ignore later encoder commands. Keep the existing saving state, with a functional snapshot marker so feature callbacks do not quit/navigate for the local-only transition. Feature retains the controller/device, releases only its silent lease, and returns immediately rather than waiting for global End. At later authoritative End, reuse existing finalization and retain local partial/early_end metadata. Preserve setup dispose/removal and whole-app cancellation. No API, endpoint, UI, recorder, queue or timer-policy change.

## 11. Debugging Record

Problem: local record-only End discards captured video.
Observed symptom: stopCamera unconditionally disposes and removes the device.
Root cause: capture stop conflated with session cancellation.
Evidence: feature237–240; controller293–298; recorder184–205/272–286; API82 finalize requires ended plus expected device and complete manifest.
Failed approaches: none attempted here; terminal-only end would lose winning-player authority.
Corrective action: separate capture-stopped latch; reuse native stop/drain/finalize after later End.
Verification test: existing fixture RED before production edits, then focused controller/feature and affected source suites GREEN.
Related files/components: workout-recording-controller.js, integration/workout-recording.js and their existing tests.
Remaining uncertainty: real native paired stop/drain/decode, later Parent-owned affected build check.

Execution: diagnosis checkpoint first; one focused product/test pass; source gates and diff review; final isolated commit and Parent report. No source-only result closes native acceptance.

### Implementation and source validation

- Diagnosis committed as e30107f3 before any test or production edits, with the actual session identity.
- Against unchanged production, all three new active-local-stop feature cases (Player+Front, Front-only, Side-only) failed specifically with `record-only stop must retain the registered device` (DELETE was present). This confirms the cancellation-path contradiction, not the unrelated heartbeat/socket failure.
- Minimal production change: one capture-only latch, endCapture reusing native stop, existing snapshot marker consumed by feature callbacks, no encoder command/rearm after local stop. Controller/device, upload queue, player authority, scored hits and fixed clocks remain live until real End. Local capture stays partial/early_end even if the session later completes normally. The accepted-start check also recognizes local-only saving instead of auto-sending camera_failure End.
- Feature returns immediately, releases only its silent lease and leaves polling alive. Pre-capture setup cancellation still disposes/removes; whole-app disposal still aborts held uploads. Existing native-camera callback test now correctly requires zero DELETE after active local stop; the setup-only DELETE expectations remain unchanged.
- New source regressions cover all three active roles, held tail plus existing chunks/one ordered manifest after real End, native pause closure, frozen capture/player clocks, post-local-stop scored hits/manual-pause publication, ignored subsequent encoder commands, setup cancellation, startup local stop without automatic global End, and full disposal of a pending local drain.
- All 189 affected SOURCE-ONLY tests passed across the seven existing workout suites. Four-file syntax, JSDoc/public-import and diff whitespace checks passed. Exact product diff reviewed. No recorder, API, UI text, role/consent, queue bounds, bitrate or deadline policy changed.
- API82 finalize contract was inspected only. Existing feature tests use mocked fetch JSON and recorder primitives; they are not an actual backend execution, native recording, decoder or paired-camera acceptance result. No browser, server, remote, hardware, build, install, transfer, model, cloud or push operation was performed. Only existing dependencies were linked read-only from the prior local dependency set.
- Worker handoff: Parent next should review/integrate once, build the affected product and run the separately owned paired local-stop/later-End driver. No API ownership dependency was found: existing stop/drain plus later authoritative End is sufficient within the unchanged session deadlines.
- Parent checkpoint05:10ET: diagnosis/fix integrated as4e467713/a1884b2f with both separately reviewed optional drivers and a guard against combining their contradictory encoder sequences. Parent208 affected source tests, syntax, JSDoc, public imports and actual1445-module build passed. Actual API82 HTTP startup passed with each selector, before any browser/camera/game preparation. Native local Stop, retained clip/decode and unchanged player/other camera remain UNRUN on this candidate. Next is a fresh authorized hardware window, not another source audit or a claim that189/208 green source tests are native acceptance.
