# Radio: allow valid long tempo maps

**Decision, January 2:** Daily passed 20/20 at 5:31 AM ET. bb75 and 81cf confirmed b40f2571e as the base. Source fix 5d8593b6c is ready for isolated staging, not deployment. Owner: session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-gofcx (#2712), branch review/gofcx-timing.

**Next check:** Await 81cf’s retained build and Chip slot 2. Run `scripts/e2e-radio-local.mjs --flat --only quit --long-tempo` with the existing guard and synthetic silence. a707 owns the staged real-station check; bb75 must separately clear Latest installation.

## Goal and tasks (#2712)

1. Complete: trace the failure and check whether 96 is a chart requirement. References: README public snapshot contract, src/index.js, src/iframe-bridge.js, web-contracts/src/host-contracts.js, #2708 installed evidence.
2. Complete, January 2 at 6:12 AM ET: Backend3 found 448 of 19,457 archived maps (2.30%) over 96 tempo segments and none over 2,048. Each map counted once using its largest generated base difficulty count. All listed D manifests and base blobs verified with no read gaps. This is exposure, not measured playback failures or full live coverage. It excludes non-D uploads, later batches, variants and mapper originals.
3. Source complete: test/radio-timing.test.js reproduced Invalid public array at 97 and 168 while 96 passed. src/index.js now omits timing only when a segment list exceeds the event or snapshot limit. README documents this. The Radio timing, live entry, song preparation, workout modifiers and gameplay v2 suites passed 191/191 including 4096, bounded IDs and malformed array rejection. No fix-removal run.
4. In progress: 81cf stages; verify built Tune In with synthetic silence and a707’s authorized real-station check on generated 120a7. Require target playing, no Retry, skip or host-attach error. Record build, trace and screenshot, then fresh independent review. Staged 0/1, installed 0/1. No Live decision here.

Fixture coder 44a7bfa5-78b3-464d-90b0-6e8faf7b85ff (verified running, now finished) added an opt-in converted package to scripts/e2e-radio-local.mjs. Both ordinary and long-tempo self-checks passed independently. The Node content runtime imported 168 segments. The portable runner also passed that self-check. Browser playback is not yet proven. 81cf received the aee27ee82 test and will run it during staging after Moto QA and 9d8e.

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
