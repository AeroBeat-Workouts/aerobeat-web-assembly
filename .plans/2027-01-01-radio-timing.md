# Radio: allow valid long tempo maps

**Decision, January 2:** Daily passed 20/20 at 5:31 AM ET. bb75 and 81cf confirmed b40f2571e as the base. Source fix 5d8593b6c is installed in Latest Game as 012ee369c. Integration reports 355/355 files before and after and seven served matches. Verified six installed reports in evidence/gofcx-012/installed-012ee369c: Guest 36/36 and Home 10/10, no page errors, assembly 012ee36 and asset SHA-256 9a032215b66a151fd05a82e3732997b144734eac282bb712584845ff8030a6be. These are regression checks, not station playback. Owner: session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-gofcx (#2712), branch review/gofcx-timing.

**Installed station, January 2:** 47a2 supplied Warm-Up Wave evidence via bb75. On Latest 13fe398 (BWwGTQW1), 1af9 advanced normally to 120a7 at slot 169 and then 4e81. The 185 gameplay-route samples span countdown at 0 to completed at 181,814 ms. Audio and timeline differed by at most 43 ms. No load, attach or skip failure observed. Evidence: evidence/gofcx-013/kq-120a7.json, log.txt and playing, near-end and after screenshots. Fresh QA b1bb96d9-ee72-4123-be46-12366b0d89e3 verified running, then independently confirmed completion and 4e81 playing at 3,342 ms. No Retry or actionable failure observed. One unrelated cache miss before calibration. Latest only; no Live action.

**Earlier checks:** Synthetic staged check passed on 012ee369c. Fresh QA fd38911f-98c1-4e91-995d-dfb9dff02f72 (verified running, now finished) confirmed the silent run, screenshot, partial exit and reload. No product mismatch found. The “whole song” assertion means 954 samples stayed on slot 0 from its start until quit, not completion. Reload clears the raw samples, so the saved aggregate cannot rule out every transient error. No Retry, skip or attach failure was observed.

### January 2 integrated harness diagnosis

Problem: On 012ee369c at 75% rendering, the flat Webcam click left setup idle before import (8102, reported by integration).
Observed symptom: The expected menu transition did not occur. No evidence of a timing failure at this step.
Root cause: PlayCanvas CameraComponent.worldToScreen already uses clientRect. Scaling again by CSS size divided by buffer size moves a 1280×720 center click from (640,360) to (853,480).
Evidence: The same build with only the two coordinate conversions corrected passed 20/20, including 168 runtime segments, 64 seconds before partial exit, Recent reload, Preview and strict traffic checks. See .review/gofcx8105/integration-e2e/radio-local-20270102-124332/{result.json,before-quit.png} (build 012ee36 at 1:02).
Failed approaches: 8351d7e6d fixed mock HTTP but could not correct pointer placement. At native render resolution the ratio was one.
Corrective action: Use projected CSS coordinates plus canvas offsets for presses and row visibility.
Verification test: Compare owner runner to 8105, rerun Node self-checks. No product behavior change.
Related files/components: scripts/e2e-radio-local.mjs press and rowPreviewParts.
Remaining uncertainty: Real-station and installed outcomes are separate.

### January 2 fixture diagnosis

Problem: Silent 168-segment Tune In played 64 seconds, exited and reloaded Recent, but the strict HTTP check failed.
Observed symptom: Two POST /v1/me/bookmarks/merge 404 responses, one per load.
Root cause: The offline answer table lacks merge. Its 404 prevents bookmark-sync.js from setting the synced key, so reload posts again instead of reading GET /v1/me/bookmarks.
Evidence: .review/gofcx8101/integration-e2e/radio-local-20270102-122525/result.json and before-quit.png (45ad108, 1:02). The b40f2571e single-load Resume runs under .review/uk9cq08 each recorded one such 404. Interception excludes a hosted outage; gameplay succeeded.
Failed approaches: None for this fixture gap. The timing fix does not change bookmark sync.
Corrective action: Serve the empty fixture account’s items for only merge and list. Keep unknown routes at 404.
Verification test: Check both exact responses and an unknown route, then repeat the same staged quit and reload with no HTTP failures.
Related files/components: scripts/e2e-radio-local.mjs answer, src/integration/bookmark-sync.js load.
Verification so far: Both exact routes returned 200 with empty items; wrong method and unknown route returned 404. Bookmark sync tests passed 21/21 and Node imported 168 segments.
Integration reported a strict base pass with 8351d7e6d. The integrated rerun above passed after the additional CSS click correction. Both Node self-checks passed. The owner runner matches 8105 apart from the Chip graphics flag and 429/503 stop guard supplied by the wrapper.

## Goal and tasks (#2712)

1. Complete: trace the failure and check whether 96 is a chart requirement. References: README public snapshot contract, src/index.js, src/iframe-bridge.js, web-contracts/src/host-contracts.js, #2708 installed evidence.
2. Complete, January 2 at 6:12 AM ET: Backend3 found 448 of 19,457 archived maps (2.30%) over 96 tempo segments and none over 2,048. Each map counted once using its largest generated base difficulty count. All listed D manifests and base blobs verified with no read gaps. This is exposure, not measured playback failures or full live coverage. It excludes non-D uploads, later batches, variants and mapper originals.
3. Source complete: test/radio-timing.test.js reproduced Invalid public array at 97 and 168 while 96 passed. src/index.js now omits timing only when a segment list exceeds the event or snapshot limit. README documents this. The Radio timing, live entry, song preparation, workout modifiers and gameplay v2 suites passed 191/191 including 4096, bounded IDs and malformed array rejection. No fix-removal run.
4. In progress: staged synthetic 1/1, installed target 0/1. 47a2 owns the installed station check on generated 120a7. Require target playing, no Retry, skip or host-attach error. Review build, trace and screenshot independently. No Live decision here.

Fixture coder 44a7bfa5-78b3-464d-90b0-6e8faf7b85ff (verified running, now finished) added an opt-in converted package to scripts/e2e-radio-local.mjs. Both ordinary and long-tempo self-checks passed independently. The Node content runtime imported 168 segments. The portable runner also passed that self-check. Browser playback of the silent fixture is now proven on 012ee369c; this does not prove real-station or installed playback.

## Test design — January 1, 10:04 PM ET

- Cover both `content_changed` and a full `ready` event. The iframe connection in `src/index.js` sends `getSnapshot()` directly; only changing `contentEventTelemetry` leaves that path exposed. Verify ordinary snapshot consumers still receive the 168-entry map, and verify playback IDs remain bounded independently.
- `scripts/e2e-radio-local.mjs` currently imports a silent v2 ZIP at 128 BPM. The ordinary fixture alone does not demonstrate 168 segments. Confirm the imported runtime timing count through a read-only observation before crediting the staged result. Prefer a supported synthetic import with variable tempo; if the importer cannot represent it, use the existing generated-package fixture boundary rather than patching game state. Keep the installed check separate.

## Diagnosis

**Observed:** On installed b40f2571e Warm-Up Wave slot 339, Tune In showed Retry/Cancel before pause. Pico evidence/b40f-installed/radio/radio.json logged host-attach `TypeError: Invalid public array` without a stack. Expected: a valid song attaches and starts.

**Path and cause:** performSelectContent publishes content_changed. snapshotForType obtains getSnapshot (2048 limit), then contentEventTelemetry bounds playback IDs but not song timing. emitGameEvent calls safeData with GAME_EVENT_ARRAY_LIMIT = 96. A longer tempo array throws before dispatch or iframe forwarding. The generated 120a7 base verified by Backend3 has 168 segments on all five difficulties. The original chart's single segment was the wrong comparison.

**Limits:** 96 is assembly telemetry policy, not a gameplay limit. It predates the playback-ID fix (29696c579, 1c1d562e0). isGameEvent checks the payload record, not a 96-segment cap. The bridge independently bounds arrays at 256, total items at 2048 and bytes at 64 KiB. Raising the global limit would widen unrelated inputs and still lose larger events. Gameplay consumes the internal content snapshot directly.

**Reproduction and alternatives:** Pico `node .review/radio-public-array.mjs 168` exercised extracted publication code with empty playback IDs. Both e60e04305 and b40f2571e pass at 1/96 and throw at 97/168. A malformed array could raise the same error but is not needed. A Resume regression is unlikely: failure precedes pause and reproduces on the parent. No #2712 fix attempted. The existing playback-ID projection only solves a separate array overflow.

**Verification and proposed repair:** Hold content constant except timing length and check publication, including full-snapshot events. Preserve the bounded transport by excluding oversized timing from event telemetry rather than presenting a partial map. Keep full public snapshot data within its existing allowance; handle maps exceeding that allowance before serialization. Verify actual built and installed starts separately. No fix-removal test planned.

```text
Problem: Valid long tempo maps prevent Tune In.
Observed symptom: Invalid public array during host attach.
Root cause: Timing crosses the public event array cap.
Evidence: 96 passes, 97 and 168 fail on both source pins.
Failed approaches: None for this defect.
Corrective action: Bound timing telemetry only; retain runtime map.
Verification test: 96/97/168 publication and Tune In on 120a7.
Related files/components: src/index.js, src/iframe-bridge.js, content runtime.
Remaining uncertainty: Installed stack unavailable; catalog prevalence unknown.
```
