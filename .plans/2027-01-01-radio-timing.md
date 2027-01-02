# Radio: allow valid long tempo maps

**Decision, January 1:** Diagnosis complete. Queue implementation for January 2 after the Daily per bb75. No deployment. Owner: session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-gofcx (#2712). Isolated branch review/gofcx-timing from b40f2571e; confirm integration pin with 81cf before staging.

**Next check:** Reproduce at 97 and 168 segments through the assembly publication path in a focused Node regression. Keep 96 as a passing control. Do not relax public input checks.

## Goal and tasks (#2712)

1. Complete: trace the failure and check whether 96 is a chart requirement. References: README public snapshot contract, src/index.js, src/iframe-bridge.js, web-contracts/src/host-contracts.js, #2708 installed evidence.
2. Pending: Backend3 to report distinct generated songs over 96 in any difficulty, denominator and uncovered catalog count. Its existing metadata sample lacks timing. bb75 scheduled Backend3’s single read-only archive scan for January 2 after the Daily. Report counts over 96 and over 2048, the pinned denominator and uncovered songs. The estimated 19,339 songs are potential coverage, not affected songs.
3. Pending: add focused tests under test/, correct public telemetry in src/index.js and document the behavior in README. Check malformed arrays still fail, short maps remain unchanged and gameplay retains full timing. Exercise event and snapshot paths including the valid upper bound. No UI changes, new gates or new runner.
4. Pending: 81cf stages; verify actual built Tune In with synthetic timing and silence via the existing Radio test. Then a707 checks the installed real station on generated 120a7 using authorized product access. Require playing on the target song, no Retry, skip or host-attach error. Record build, trace and screenshot, then fresh independent review. Staged 0/1, installed 0/1. No Live decision here.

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
