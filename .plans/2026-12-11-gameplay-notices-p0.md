# Remove developer gameplay notes — P0 .33

Owner:9f4bb0a7-ac0d-42fd-b597-9ead90eae6ab. Bead:aerobeat-web-assembly-0ruxr.33. Parent's shared release plan and acceptance tracker remain authoritative. Source-only work cannot close this Bead.

## Diagnosis before changes

**Observed failure:** Derrick reports athlete-visible gameplay notes including “tracking needed for equipment” and “step back from the camera.” No new browser run is authorized here. Current source establishes the publication path, not the exact historical error code or artifact.

**Expected:** gameplay does not publish internal developer/tracking notes as page toasts. Preserve genuine tracking/calibration facts, guard failures, native errors/events and contextual non-game errors. Do not replace these notes with new warnings or hide the note element globally.

**Execution path:** native index handleError records lastError, emits an error event and refreshes presenters. app.js onGameEvent currently forwards every native gameplay error payload.message to say(), which writes the athlete-visible #note. This bypasses the existing native actionableRuntimeMessage exclusion for equipment_poses_invalid. Independently, pollCalibrationSetup publishes a global framing note outside setup, songEnded publishes a Next note, and API preparation publishes a server-phase note already represented by preparation progress.

**Leading cause:** raw internal event forwarding is an unconditional athlete publication in gameplay, despite the native pause Info action already treating equipment guard text as internal. Removing the publisher leaves the native guard/event/fact intact. The two explicit phase/framing notes are additional direct publishers, not necessary tracking guards.

**Alternatives:** the framing note could survive menu-to-Workout entry, though pollCalibrationSetup itself returns while in game. An SDK may also render text, but no evidence currently requires an SDK edit: the raw event-to-page path is directly present. The exact historical message wording and artifact remain unknown.

**Previous approaches:** no fix attempted in this slice. The old native equipment-code exclusion addresses pause Info, not this separate raw page-note bridge. Blanket CSS hiding would mask legitimate errors and is rejected.

**Minimal source reproduction and distinguishing check:** execute actual extracted native handleError then actual app onGameEvent with a native equipment/tracking error while state.mode is game. Before removal this calls say(payload.message); afterward native lastError/event/presenter activity must remain, but no page note is published. Exercise actual songEnded and calibration poll producers separately. Preserve contextual action errors and library/session event dispatch.

**Recommended minimum:** remove the raw gameplay-event note publisher and obsolete global framing/Next note calls. Retain inline setup status, native facts, shared Between/current-song display and existing contextual operation failures. Request the API owner's isolated removal of the redundant server-preparation say call; do not concurrently edit api-content.js or native index.js.

## Approved execution and verification

1. Remove owned app publications and add focused producer regressions.
2. Coordinate any API-owned publication with a841 through Parent; no index edit is required for the demonstrated page-note path.
3. Run focused source tests plus syntax/public-import/JSDoc checks using existing prepared suppliers only.
4. Commit only coherent owned paths, or let Parent commit coupled files atomically. Parent supplies the subsequent current-build webcam Flow/Boxing and faux-VR movies, fresh review and latest-game results.

Related .34 Pause camera placement is independently delegated within this same Task Lead; it must use the actual active gameplay camera and preserve VR, not reset the athlete camera or polish the superseded floating HUD.

## Source checkpoint

The three owned app publications are removed: raw native gameplay error forwarding to the page note, global framing advice outside setup, and redundant Next-song notes. Existing note publication and contextual action failures remain. The native error body is unchanged: lastError stays frozen/observable, events and presenter reconciliation still run.

Direct production-source tests pass55/55, no skips: `node --test test/integration-gameplay-notices.test.js test/integration-calibration-app.test.js`,2035.637277ms, `.tmp/p0-33-gameplay-notices.tap`. Cases cover actual native handleError -> actual onGameEvent in game/menu, library/session delivery, preserved tracking safety facts, actual song-end score/advance/events, retained contextual/non-game notes, and actual framing polls on Home/setup retaining saved geometry and honest stale/missing-frame state without a global toast. The first run failed only the two new saved-return fixtures because they omitted the existing returning flag; correcting that test precondition required no product change. Syntax, existing JSDoc and public-import validators pass. Source tests are not an installed athlete flow.

Parent report374b8bb0 requested a841 remove the redundant API-owned server-preparation say call at api-content.js:504 without concurrent edits. Native index does not require a patch for the demonstrated raw page-note bridge. No product/API claim is complete until that custody handoff and the actual next-build movies/review are reconciled.

Independent final owned .33/.34 cohort check passes134/134, zero skips,2756.14604ms (`.tmp/p0-33-34-owned-final.tap`): note producers, calibration, real public Pause projection, Home/shared gameplay, theme startup and Continue. The wider Home+host check is119/120: song-center Preview gain at integration-round5-host.test.js744 expects0.9976311574844398 but receives1. This is reported to Parent/a841 for its live preview/audio scope; no gain assertion or audio source was changed here. The theme compatibility fixture now includes the actual existing placeholderContent helper; six prior missing-helper fixture errors are fixed without weakening geometry assertions or changing product startup. Both Beads remain in progress pending actual build/video/review/latest-game results. No config/archive/build/browser/actors/models or new runtime/debug flags.

```text
Problem: developer gameplay notes reach athletes.
Observed symptom: human reports tracking/equipment and camera step-back toasts.
Root cause: raw native error -> app onGameEvent -> say -> page #note; additional direct phase/framing publishers.
Evidence: src/index.js handleError/actionableRuntimeMessage; src/integration/app.js onGameEvent/pollCalibrationSetup/songEnded; api-content.js prepareApiSong.
Failed approaches: no fix attempted in this slice; native Info filtering does not cover the page-note bridge.
Corrective action: remove these publications, not facts/guards or generic CSS visibility.
Verification test: actual source producer calls preserve native errors/events and flow dispatch without gameplay notes; contextual failures remain.
Related files/components: app.js, native error event, API preparation progress, shared Between presenter.
Remaining uncertainty: actual latest-build camera/athlete movie and exact historical raw message identity.
```
