# Retain Preview chart provider (685l)

Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733. Coordinator: pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1. Bead: aerobeat-web-ui-685l. Approved bounded repair assigned December 17 at 9:37 PM ET. Game integrator467 requests this isolated topic from published57ece3e8; no shared-tree edits or publication by this Lead.

## Current decision — December 17, 10:13 PM ET
The source repair is pushed at9d9f760ff7b50aab9fb088b9c7320962261f364c and integrated into authorized Latest Game a3701e21cd5394f4df987cb29c15529e78c81707, SDK1128c9a1751842228bcb0d461f0c59a6da9f979a, entry integration-DoZ9XUrB.js. Actual installed native Guest reentry passes. Fresh installed artifact review is the final open check before closing685l/#441. No SDK change or competing release.

Installed Spark-D native desktop1600×1000 Search570→Expert/BeatSaver→Home→Search/same570→Preview exits0 with no page errors. Read-only observations retain difficulty4 and exact beatsaver:570@236173d5ba7dc379d480b9cb5fb6b4fa5abe77da. Actual before/after canvases paint Expert ● BeatSaver; parent opened after.png. Manifest source/UI guard passes. Evidence: ../provider685l-installed-a3701e21/{latest.json,before.png,after.png,before.json,after.json,result.json}; log ../provider685l-installed.log; runner ../provider685l-native.cjs. No playback was repeated; earlier natural completion exposed this same host reset path. Browser closed and shared flock released after bash-569 exit0;467 received explicit release for queued7941.

Fresh QA e3667cb0-18cf-483f-957a-977e896bd00f completed GO at10:14 PM ET after opening BOTH actual installed PNGs and reading manifest, full JSON/log/runner and source regression. No demonstrated mismatch or actionable complexity. This is installed artifact review, not another browser run, served-byte hash verification, full playback, post-Results rerun, reload persistence or VR claim. Default/later AeroBeat are covered by source regression only. Acceptance row preview-provider-retention is PASS installed; all19 required rows retained,1/19 current verified and6/19 ever-proven.685l/#441 is complete; close owning Bead and commit/push final records. Other Preview/Scoreboard acceptance remains separate.

## Final result
Minimal session-provider retention shipped and verified on authorized Latest. Product repair9d9f760f;122/122 focused source checks, normal build, local native flow/fresh review, installed native flow/fresh review all pass. No new user-facing option or documentation change is needed; this plan records scope and limitations. No new findings or follow-up Beads were required by this repair. Historical execution notes below retain their original timing; the current decision above supersedes their old pending states.

## Diagnosis before edits

### Exact observed failure
Actual installed570 Expert Flow46,650 completion evidence shows Expert · BeatSaver before playback and Expert · AeroBeat after Results → Home → Search → same map Preview. Fresh922dd5c9 independently confirms those real frames. This report does not claim a fresh reproduction yet.

### Expected behavior
The explicit playlist chart-provider choice survives leaving and reopening Preview, including after a workout, just as the selected difficulty already does.

### Execution path
Preview setChoice in src/integration/app.js1664–1669 validates and writes both vertical.difficulty and vertical.charts. Search reselect constructs a new playlist object with the same stable ID (1229–1241), then selectPlaylist1264 unconditionally assigns charts='aerobeat' while retaining difficulty. primaryView1189–1197 projects those changed host facts into leaderboard selection and previewScreenModel. The SDK paints supplied settings.charts and has no provider-reset write on removal or reentry.

### Most likely root cause
Host navigation treats the chosen provider as disposable playlist state, but retains the paired difficulty. The unconditional assignment occurs on every selection, even the same map, directly explaining Expert · AeroBeat. This is not a SDK acknowledgement or paint defect.

### Alternative hypotheses
1. Missing/invalid host charts also paints AeroBeat in SDK; contradicted here by the explicit reset assignment on the exact reentry path.
2. SDK cached choice: contradicted by stateless settings rendering and update/removal source inspected by child527d54a4.
3. Song override differs from playlist: possible separately, but the demonstrated incorrect row is the playlist setting. Per-song overrides intentionally remain playlist-scoped; no change proposed to their reset semantics.

### Why previous fixes failed
No provider repair has been attempted. Earlier completion/Scoreboard work exposed this separate navigation defect.

### Unknowns
Real repaired built/installed model and label remain to be captured. Actual browser test must inspect both model.settings and painted labels. Cross-reload preference persistence is not requested and will not be added.

### Minimal reproduction
Open a map with stored Expert available; choose Expert/BeatSaver; leave Preview; select the same map again. No full song is needed to trigger selectPlaylist's reset. Existing natural completion proves that the longer workout journey reaches this same path.

### Proposed verification
Add regression to existing integration-round5-host.test.js using actual host callbacks: select Expert/BeatSaver, navigate Home, reselect a cloned playlist with same ID, assert vertical state and projected playlist/song settings. Verify initial AeroBeat default and an explicit later AeroBeat choice. Run affected host/model/navigation tests, normal build, then native affected navigation on assigned Spark-D/sharedlock and fresh actual-artifact review. Installed Latest verification follows authorized integrator publication.

### Recommended fix
Default charts only when no explicit choice exists, retaining the same session-level provider preference as difficulty. Keep order, song edits, page and progress reset behavior unchanged. Do not introduce storage, per-playlist caches, SDK changes, Global-query changes or new UI.

### Debugging record
Problem: Preview loses selected provider on reentry.
Observed symptom: Expert · BeatSaver becomes Expert · AeroBeat.
Root cause: selectPlaylist unconditionally resets only the provider half of the chosen pair.
Evidence: installed real before/after frames; app.js1264 and1664–1669; SDK read-only diagnosis.
Failed approaches: none.
Corrective action: initialize missing provider rather than overwrite explicit choice.
Verification test: host callback/reentry regression plus actual built native flow and fresh review.
Related files/components: app.js, existing host test, Preview model and SDK presenter.
Remaining uncertainty: repaired built/installed behavior until actual check.

## Current outcome (December 17, 9:56 PM ET)
The minimal host repair and its actual-callback regression are implemented. Existing host and Preview-model tests pass 122/122. The normal real integration build passes with the published SDK1128c9a1 pairing, producing assets/integration-DICZIeCx.js. The repository's older UIe330 pin lacks workoutGrade; integrator467 confirmed temporary local substitution of the published pin/tree for validation, restored before commit. No supplier change is included in this patch.

The expanded navigation suite has seven existing fixture failures (createGlobalScores missing); the broad check also reports pre-existing missing @ts-check headers. Neither is reported as passing. No counterfactual run was needed. Assigned Spark-D CPU claim6986063645784f5686c58b918f5c90e1 remains current. Native repaired Search/reentry is now running under the shared lock, with its own localhost5173 server. No duplicate workout is requested.

## Execution
1. Complete: isolated baseline and causal diagnosis; SDK source worker collected.
2. Complete: minimal host fix and existing regression; 122/122 affected checks pass.
3. In progress: real build passed; assigned Spark-D native flow; fresh artifact review next.
4. Pending: push review pin to467; authorized installed verification; update owning Bead and parent plan. Documentation: this behavior needs no new user option; record session-only retention and validation here and in the existing parent plan/Bead.

## Actual repaired boundary (9:59 PM ET)
Native Spark-D desktop1600×1000 Guest Search→Mr. Blue Sky570→Expert/BeatSaver→Home→Search→same570 Preview passes (exit0, no page errors). Both real canvases paint Expert ● BeatSaver; actual read-only host difficulty remains4 and stable playlist ID/version matches. Parent opened after.png and confirmed the correctly retained visible provider. Host regression separately asserts actual projected playlist/song model.settings; no new model hook or injected route was added. This minimal path exercises the exact reset also reached after the already-observed natural workout completion; it does not claim a new full-workout run.

Artifacts: ../provider685l-native.log, ../provider685l-captures/{before.png,after.png,before.json,after.json,result.json}, runner ../provider685l-native.cjs and built output ../provider685l-built. Initial runner setup failures (missing destination, remote node absent from PATH) were corrected before the real run; they are not product results. Own browser/server stopped after completion.

Fresh QA child ff2c7f55-fe62-4461-8ec6-e2d81409a0c0 completed GO at10:00 PM ET: independently opened both actual PNGs and read source diff, callback/projection boundaries,122-test log, runner and before/after/result JSON. No actionable in-scope mismatch or avoidable complexity. Compiled bytes were moved from dist-provider685l to ../provider685l-built while review ran, so QA did not independently open the compiled file; the real artifact-flow review used captures/log/build stamps. Initial/later AeroBeat have regression evidence, not a second native run. No SDK edit or new UI was required. Acceptance tracker owner is this Lead session, new required row preview-provider-retention (685l/#441); nineteen required rows total, installed repair pending. Existing rows remain unchanged.

Exact resume: commit/push only app.js, existing host test and this plan, and hand reviewed pin to467. Keep the restored supplier pin unchanged. Required installed Latest reentry follows authorized combined publication.
