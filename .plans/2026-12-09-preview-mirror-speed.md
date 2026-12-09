# Preview Mirror and Playback Speed

Status: approved December 9 08:55 ET by C4/Derrick; source complete, Parent actual-build QA pending.
Owner: worker a841a042-9424-4e8c-8318-91e274d87cd0 under Lead467.
Bead: aerobeat-web-assembly-nas97, discovered from aerobeat-web-assembly-fz8cg.
Parent plan: .plans/2026-12-08-daily-quest-p0.md.

## Decision and next check

The 08:55 instruction supersedes the parent plan's 08:47 exclusion: Mirror and Playback Speed ARE modifiers. Append them to the existing seven Preview rows, preserving Knee strikes at row 7. Use the same row component and native keys preview-mod-mirror (8), preview-mod-speed (9). Mirror toggles; speed cycles 1 → 1.25 → 0.75 → 1 using the supported native numeric values. No new controls elsewhere or visual redesign.

Parent applied the exact callback patch after worker06 released app.js at09:01 following efc08124: appended mirror/speed to selectPreviewModifier's allowlist; paid guard tests speed !== 1 rather than truthiness for speed. Parent authorized this worker at09:05 to validate and commit those two lines with coherent UI/tests. Reviewed app diff contains ONLY those two lines; native lane work is unchanged. Release app.js ownership immediately after this commit/push so Parent's knee P0 coder can proceed.

## Tasks

1. Complete renderer: appended both existing rows, exact native values and authoritative display. Public scroll-motion test reaches both rows after five steps, preserves the original seven-row order and clamps at nine. Retired/loading callbacks do not mutate host state. Host callback integration remains Parent-owned.
2. Complete: ordinary child 0e9496fe-8ecf-4800-a450-3d6fdbf4cb84, coder/QA, changed only test/workout-modifiers.test.js. Six production set→startSession→commitInitialAudioForAction speed cases pass for Flow/Boxing and all three speeds. Six actual app-callback→Root API tests cover paid/admin choices, guest/free rejection and default reset, lock/incompatibility atomicity/error display, and pending-request suppression. Child finished; no jobs remain.
3. Complete source validation: final focused Preview/held-input/native-modifier suite passes97/97, zero skips/failures (node --test test/integration-preview-v2.test.js test/integration-preview-held-input.test.js test/workout-modifiers.test.js). A prior10s command timed out after all97 dots; the separate final TAP rerun exits0 in1.32s. Commit/push coherent owned files including Parent's authorized two-line callback patch; actual build and video checks remain Parent-owned. No browser, build, actors, cloud, release or pins. Parent owns actual installed video/stills/scenarios and acceptance tracker; no duplicate matrix here.
4. Pending documentation: record native order, exact callback contract, tests and actual-boundary gap here; Parent updates active umbrella/README with combined candidate truth.

## Evidence limits

Current source gates: JSDoc, component rules and documentation coherence pass. Public imports fails at the pre-existing sibling source import in test/iwer-flow-actor.test.mjs:7; no waiver applied. Existing coupled Preview/host run passes134/135; its only failure is the old assertion at integration-round5-host.test.js:407 that Mixed/lanes must never reach Play, now stale against worker06's native binding. Parent owns reconciliation; this worker left both unrelated files untouched. Initial added scroll test had an incorrect hard-coded geometry expectation; corrected to the public TARGET_MIN/TARGET_GAP formula and reran green.

Native API documentation explicitly defines no preference store. Choices remain authoritative in Root across menu updates and next runs; this slice adds no reload storage. Mirror already participates in the existing calibration configuration key, and speed does not. Existing cancellation/locked/one-handed rejection rules are unchanged.

Source tests are not built/installed acceptance. Parent's next real check must scroll to both appended native rows, choose a modifier, observe authoritative state and real chart/audio playback, and record the approved video/still evidence. Existing runtime forbids Mirror plus either one-handed choice; no silent clearing or bypass is permitted. No leftover Mirror/Speed entries were found in src/integration JavaScript during initial inventory.
