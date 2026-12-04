# Natural workout run has a contradictory outer deadline

Owner: Task Lead session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Bead: aerobeat-web-assembly-f0hw.11. Diagnose before changing the existing driver; no natural run is claimed.

## Exact observed failure

Source inspection shows the outer journey timeout always selects480000ms for workout-recording. Its exact error is `journey timed out after 8 min`. The opted-in natural branch allows50 minutes of unmodified playback and55 minutes of camera stop/drain. Thus the outer Promise.race rejects long before that branch can finish. This is an observed source contradiction, NOT an observed natural-run timeout: the impossible run has not been started.

## Expected behavior

The explicitly opted-in natural journey must have enough time for its existing playback, setup, drain and full decode. Every real run must also obey its separately approved external resource deadline. Ordinary journeys keep eight minutes; vr-advance keeps twelve. Do not shorten the playlist to satisfy a test.

## Execution path

`--workout-natural` requires paired VR mode. The normal runner opens the journey, starts an outer timer, then races it against pairedWorkoutRecording. The player's natural branch waits up to workoutNaturalTimeoutMs (50 minutes) for real Feedback and records actual song/run completion. Camera actors wait up to55 minutes from recording start; the footer verifies complete manifests and decodes both real videos. The outer eight-minute timer currently wins first.

## Most likely root cause

The natural opt-in was added to actor playback/drain but not the shared outer timeout selection. The selector distinguishes only vr-advance from everything else. Source lines114–117,2018–2056,2131 and2559 establish the complete causal chain. Actual public Daily metadata is four songs totaling935 seconds (15:35), and the successful early-end run confirmed that exact four-map queue; even audio alone exceeds eight minutes.

## Alternative hypotheses

1. The playlist is short enough: contradicted by actual metadata; natural must remain unmodified.
2. Inner timeout is the only limit: contradicted by the enclosing Promise.race.
3. Browser performance or upload backlog causes this: those can affect elapsed time, but cannot remove the unconditional eight-minute rejection. The complete paired early-end case just passed165/165; do not retune capture buffers.

## Why previous fixes failed

No natural-specific outer repair has been attempted. Earlier fixes addressed observed queue cadence, native Continue and summary-event handling; none changed this selector. Do not claim those failures were natural-run evidence.

## Unknowns

Actual full playback/import gaps, drain and decode time are not yet measured. One fresh approved native natural run resolves them. The public935-second sum is a planning lower bound, not an executed duration guarantee. Installed finalization and analysis remain separate dependencies.

## Minimal reproduction

Select workout-recording with workout-natural and any unchanged playlist longer than eight minutes. The existing source unconditionally schedules rejection at eight minutes. Default early-end runs shorter than eight minutes do not expose this contradiction.

## Proposed verification

Inspect/evaluate the exact selector for three cases: natural workout, ordinary workout and vr-advance. Natural must exceed the existing55-minute actor watch plus setup/decode margin; the other two remain480000/720000ms. Then run the actual unmodified natural playlist with a freshly granted external window, real camera footage/IWER/HTTP, full completion events, ordered manifests and complete silent decode. Existing timeout or other checks must fail honestly if the external window runs out.

## Recommended fix

Use65 minutes ONLY for opted-in natural workout-recording (existing50-minute playback plus15 minutes for setup, the55-minute actor watch and decode). Retain eight/twelve-minute defaults and report the selected bound accurately. Change no input, playlist, clocks, media limits or assertions. The parent's smaller actual approved fixed deadline remains authoritative; reserve at least35 minutes for the current15:35 Daily rather than assuming the internal maximum is available.

## Debugging record

```text
Problem: Natural actor waits cannot outlive the shared outer eight-minute rejection.
Observed symptom: 480000ms outer selector versus50/55-minute natural branches and935-second audio.
Root cause: Natural opt-in omitted from the outer timeout selection.
Evidence: Actual driver source and actual Daily metadata/paired queue.
Failed approaches: None for this selector; previous repairs were different observed failures.
Corrective action: Natural-only65-minute outer bound; preserve ordinary8/VR12-minute bounds.
Verification test: Three selector cases, syntax/HTTP readiness, then genuine full natural playback/drain/decode.
Related files/components: scripts/e2e-integration.mjs shared outer Promise.race and paired natural actors.
Remaining uncertainty: Real full-run elapsed time and complete media outcome; installed analysis not tested.
```

## Source repair and next actual check

Diagnosis checkpoint0159b173 was committed and pushed before the repair. Only the opted-in natural workout selector now gets3900000ms (65 minutes); ordinary workout and unrelated journeys remain480000ms, vr-advance720000ms. The error prints the actual selected limit. Node evaluated the exact source expression for all four cases successfully. All184 affected recording checks, syntax, JSDoc and import checks passed. Actual normal and budget-paused backend HTTP startup with natural flags passed03:57:25; both exit before browser or camera setup. None is natural-completion acceptance. The next check remains the genuine unchanged Daily through its actual last song, full camera drain and full silent decode under a fresh approved external deadline.
