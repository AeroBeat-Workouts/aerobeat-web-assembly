# Early Spawn selector — wign9 / #2518

Approved Dec 28 at 9:07 AM ET. Owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Restacked on Latest 691764ec8 with UI base 819fdec4. Complete. UI main 126c1e40 and Assembly 62499f530 installed on Latest Game; 9/9 passed. Tracker keys early-spawn-distance, early-spawn-score, early-spawn-preview and early-spawn-installed.

1. Use off, half and full in workout modifiers. Restore saved false as off and true as full. Keep this setting free. Half is the midpoint from normal to current Full distance. Preserve playback and timing.
2. Apply ×1.00, ×0.95 and ×0.90 respectively to the combined score. Keep results and Preview consistent. Delegate score and result files separately from runtime, saves and UI.
3. Match Playback Speed on the actual Preview route, including choice-specific hover feedback. Update README. Test selection, persistence, score and distance. Capture desktop, portrait phone and IWER on the real build, no mockups. Check unrelated layout against baseline. Pre-existing unrelated integration-preview-v2 BeatSaver disabled assertion failed before work.
4. Fresh review, bb75 GO, 81cf install, verify Latest and record evidence. No RC or Live.

## Implementation

Score coder b6561311-13b3-4b32-8235-03230f21d949 returned the combined score and Results changes; 38/38 passed before restack. UI coder 5881cccd-ff68-426b-961d-ebb1d85875a2 verified running on the shared presenter and its tests. Assembly commits 671d6c1d5 and d831bd78e preserve the Account and invite base.

### Tooltip diagnosis

Problem: Off should match normal Playback Speed, with no added score line.
Observed symptom: `integration-score-tooltips.test.js:13` reports an extra `earlySpawn: '1× score'`.
Root cause: `previewScreenModel` normalizes an absent value to Off and always requests a score line.
Evidence: `lines(model())` reproduces it without a presenter. All other factors match, ruling out a general scoring or layout error.
Failed approaches: none; first paired model run.
Corrective action: describe unchanged scoring in the Off reason and omit only its extra line.
Verification test: check that the existing no-effect test passes and the selector emits 0.95× and 0.9× only for Half and Full.
Related files/components: Preview model, Preview adapter and tooltip tests.
Verification: 249/249 focused source tests passed, plus 4/4 paired webcam and VR adapter tests and the UI menu contract. UI 126c1e40 and Assembly 62499f530 built BKIgKnaH.

## Local build check

Guest used Preview with a silent synthetic song on Chip. Desktop mouse, portrait touch emulation and IWER controller each cycled Off → Half → Full → Off. The Preview snapshot and saved choice matched every change with no page errors. IWER Half showed the midpoint explanation and 0.95× score. Desktop and phone ran with the held webcam pose, not a physical phone. Captures and traces: `.review/webcam27/selector-BKIgKnaH/` in the project workspace. Fresh reviewer 963df377-8663-40c5-924d-fcad9fe7117c verified running, assigned to compare the paired build, traces and baseline against the approved behavior. Review GO: 12 screenshots, three traces, both baselines, paired changes and source log inspected. No change requested. The current playlist layout predates this change and differs from the old demo. This is not a pixel parity claim. IWER showed each tooltip; phone showed an unrelated obstacle tooltip. The optional suggestion to consolidate legacy parsing is deferred because missing and invalid saves must remain distinct.

## Staging

Coordinator approved 62499f530 / 126c1e40. Private stage AR30rR49 passed the same three Guest selector and save checks. Traces and captures: `.review/webcam27/selector-stage-AR30rR49/`. Integration Lead installed this exact bundle at 4:42 PM ET.

## Installed verification

All nine Guest runs passed on Latest Game AR30rR49. Desktop, 390×844 touch emulation and IWER each saved and played Off, Half and Full. During play the renderer scheduled the same 13-second note at 12.000, 6.708 and 1.417 seconds respectively. Distances were 6, 37.75 and 69.5 units. The silent fixture blocks remote art and leaderboards. No page errors occurred. See `.review/webcam27/selector-AR30rR49/` for JSON and PNGs. The portrait runner scrolled back to Workout after choosing a tier. Coordinator excluded the held separate demo; P3 gxddq tracks its older Preview for the next authorized demo update.
