# Preview v3 Demo binding

Status: source-ready for paired integration; browser/fidelity acceptance belongs to parent.
Parent: ../preview-v3-sdk/.plans/2026-12-17-preview-v3-port.md (7f82311).
Owner: Demo coder under session-06f3d9d1-7928-4bf7-9598-040351850733.
Ledger: aerobeat-web-ui-hqvv / #207 is assigned to parent session-06f3d9d1-7928-4bf7-9598-040351850733 and in progress. Closed design s1d / #298 is linked. No ownership transfer remains pending.
Branch: review/06f3-preview-v3-demo, base 8d16f7e0.

## Decision and next check
Port only the Preview binding and focused existing e2e assertions from f9d66e104155f2506becd4d7604f8b49736ec051. Publish atomic difficulty/provider choices. Explicitly publish beatsaverAvailable:false on playlist and every song; reject BeatSaver callbacks until real future server assets exist. Auto and Easy remain AeroBeat-only. Preserve song override/reset and playlist isolation. SDK paints Coming-disabled.

## Scope and tasks
1. Complete: read repository README, menu-layouts README, parent plan and reference diff. Checkpoint this note before source edits.
2. Complete: updated screens-preview-v2.js and Preview-only portions of tools/e2e.mjs; added focused source regression preview-choice.test.mjs. No Share/Report changes, SDK, game, generated bundles or shared-tree edits.
3. Complete: 27 source/node checks pass; affected syntax and diff checks pass. No browser or new build outputs on Pico. Parent owns paired both-width browser/fidelity/review acceptance.
4. Complete: documentation updated; owned implementation committed as 134d7e71 and pushed only to origin/review/06f3-preview-v3-demo. Plan checkpoint: 2f3be284. Clean upstream-aware status verified. Parent handoff includes checks, gaps and shortest existing both-width browser command.

## Acceptance boundary
The parent owns the declared exact-tier design revision 3 and live acceptance rows. This lane supplies source-only checks, not local-built, visual, installed or Latest acceptance. No reviewers spawned in this lane per assignment. No new framework or gates. Existing Share/Report assertions remain unchanged; deferred provider behavior is not credited as working.

## References
- design/menu-layouts/README.md: existing runner and supplier override.
- design/menu-layouts/src/screens-preview-v2.js: host truth and actions.
- design/menu-layouts/tools/e2e.mjs: existing native interaction coverage.

## Results
- Host publishes beatsaverAvailable:false everywhere, locks Auto/Easy, supplies picker provider icons, and rejects every BeatSaver or invalid callback. Playlist and song choices each publish once; skip, athlete/playlist isolation and reset are preserved.
- Existing e2e coverage now uses the native combined picker. It asserts the Coming header, disabled 2–5 cells, inert physical press, no BeatSaver Auto/Easy, song/playlist choice isolation and reset. Content-only includes desktop and 390×844 phone picker interactions. Share/Report code and assertions are untouched.
- Source command: `node --test design/menu-layouts/tools/preview-choice.test.mjs design/menu-layouts/tools/input-policy.test.mjs design/menu-layouts/tools/native-target-handle.test.mjs design/menu-layouts/tools/daily.test.mjs design/menu-layouts/tools/copyright-form.test.mjs design/menu-layouts/tools/song-video.test.mjs` → 27 pass, 0 fail.
- `node --check` passes for screens-preview-v2.js, tools/e2e.mjs and tools/preview-choice.test.mjs. `git diff --check` passes.
- Shortest existing both-width browser check: `node design/menu-layouts/tools/e2e.mjs --preview35-content-only` through the assigned browser wrapper against the paired build. Broader Preview override/readiness coverage: `--preview35-only`. Neither run here by assignment. Source success is not built, fidelity, installed or Latest acceptance.
- Next: parent pairs Demo and SDK commits, runs the existing both-width command, captures the approved revision-3 evidence and arranges fresh review. No reviewer or browser started in this lane. No pending jobs or children.

### Regression-test diagnosis
The first source run was 26 pass / 1 fail: deepStrictEqual reported “Values have same structure but are not reference-equal” for the correct song override. The host callback created the object inside Node's VM context; strict comparison rejects its foreign Object prototype. The actual fields matched the expected skip/difficulty/provider. A product-state mismatch was contradicted by the printed equal structures and passing publication checks. No earlier fix was attempted. The smallest reproduction is strict comparison of a VM-created object with a normal object. The test now compares JSON data across that boundary; the unchanged host then passes, including real callback publication counts. Remaining uncertainty is browser rendering/input, explicitly delegated to parent.

Problem: cross-context assertion, not a product failure.
Observed symptom: equal data failed strict object comparison.
Root cause/evidence: VM prototype identity; matching printed fields.
Failed approaches: none.
Corrective action: normalize test data only.
Verification test: final 27/0 source suite.
Related file: tools/preview-choice.test.mjs.
Remaining uncertainty: paired SDK browser/fidelity acceptance.

## Actual-run e2e migration diagnosis (before code edits)
### Exact observed failure and expected behavior
Parent's actual SDK dcf19ef / Demo 134d7e71 content-only run logs `FAIL native Preview header sample-morning-mix completed:true paints highlight circle + check on CURRENT cover canvas` (run.log:48,309,669). Model completion is true but cover strokes/arcs are empty. Approved revision 3 moves completion into Personal Scoreboard. Line308 also seeks retired preview-progress LAST/BEST ink; line503 clicks removed preview-tab-modifiers. Lines397/413/532/548/586/602 reject the new difficulty-back control as redundant navigation.

### Execution path and root cause
Content35 opens the real Home playlist and Demo Played/Unplayed fixtures. completionHeader reads preview-cover; checkHistoryProgress scrolls Settings looking for preview-progress. SDK preview.js now paints completion on preview-results-board and only Personal Best, while retaining actual last/best history in the model. Mobile tabs are Scoreboard, Settings and Playlist; modifiers are within Settings. The combined picker has a local difficulty-back dismissal, not global navigation. These are stale structural test assumptions, not evidence of lost completion/history. The centered two-text combined row check matches current SDK and needs no change.

### Alternatives, prior attempts and unknowns
A host history regression is contradicted by logged actual scores (46,800 last and48,900 best) and completed:true. Missing cover art is contradicted by art:true. Hidden Scoreboard or stale paint remains possible and must still fail the replacement visibility/current-canvas assertions. No previous fix of these actual-run failures was attempted. Source inspection cannot prove browser interaction or fidelity; parent rerun resolves this.

### Minimal reproduction and proposed verification
Run the existing --preview35-content-only journey against the paired build. Read real Personal Scoreboard canvas after native audience selection; assert completion truth/ring paint, actual best value/detail, preserved actual last history, and empty-history copy without stale scores. Preserve cover artwork/visibility separately. On phone use native Scoreboard then Settings and verify retained Settings identity. Permit only difficulty-back inside the live Preview difficulty overlay; retain all other Back/Home exclusions.

### Recommended minimal fix and retained real failures
Change only e2e.mjs and this plan. Do not relax legibility or text-fit checks: run.log394/529 reports picker header target height and cell gaps below minimum; line662 reports clipped unplayed Scoreboard detail. SDK source supports these as real layout concerns (H2*1.6 hover headers/computed cell spacing and unwrapped detail). Reported to parent for SDK ownership; no product edits here. Parent-generated dirty bundles/images remain untouched. Share/Report, song history, native input and entity identity checks remain unchanged. No builds, browsers, installs or reviewer launches in this lane.

Problem: retired Preview structural assertions.
Observed symptom: cover rings, old progress row, removed mobile tab and local picker Back fail.
Root cause: approved revision-3 structure differs from pre-r3 tests.
Evidence: actual run.log48/308/309/397/503/669 and SDK preview.js327–439,639–690.
Failed approaches: none for this run.
Corrective action: migrate assertions to Personal Scoreboard and current local navigation only.
Verification test: focused source/node, syntax and diff checks here; paired browser rerun by parent.
Related components: tools/e2e.mjs; sibling SDK Preview read-only reference.
Remaining uncertainty: actual rerun, real picker legibility and Scoreboard clipping stay parent-owned.

### Follow-up source-ready result
- Migrated cover completion assertion into Personal Scoreboard current-canvas ring/check paint; preserved real cover artwork/visibility and header capture. Added Scoreboard capture. Empty histories assert their real label without fabricating a completion ring.
- Migrated retired preview-progress presentation to native Personal Scoreboard. Actual LAST46,800/91%today and BEST48,900/94%this week remain exact model assertions; only Personal Best is required in visible ink. Empty history still rejects stale scores.
- Replaced removed phone Modifiers tab with native Scoreboard/Personal then Settings, retaining original Settings identity assertions. Allowed only difficulty-back when its actual Preview difficulty panel is live; all other redundant Back/Home checks remain.
- Left centered combined row assertion unchanged because SDK matches it. Left picker legibility and Scoreboard text-fit failures unchanged for parent SDK investigation. No Share/Report or product changes.
- Verification: focused six-file Node suite27pass/0fail; e2e syntax and git diff --check pass. These checks do not execute e2e assertions. Parent must rerun --preview35-content-only against its real paired build and obtain fresh review/captures. No browser/build/install/reviewer jobs started here.
- Only this plan and tools/e2e.mjs belong to the follow-up commit. Parent's generated bundle/index/previews changes were present at startup and are intentionally excluded.

### Required capture gap follow-up
Parent's completed actual run produced no phone/picker screenshots. Added page.screenshot calls using existing shotsOut, on the same live page as native assertions. Desktop names: preview35-desktop-settings-top, preview35-desktop-settings-picker, preview35-desktop-song-editor, preview35-desktop-song-picker. Completion helper already captures preview35-scoreboard-sample-morning-mix and preview35-scoreboard-recommended for completed/empty states. Phone390×844 names: preview35-phone-settings, preview35-phone-settings-picker, preview35-phone-scoreboard, preview35-phone-song-editor, preview35-phone-song-picker, preview35-phone-song-override (all .png). Desktop song picker now makes a native Hard choice then resets before the existing Close; playlist choice isolation remains covered. Phone picker/override captures use existing interactions.

Run logs now include same-page URL, viewport, devicePixelRatio and live kit metrics at desktop/phone boundaries, plus existing part reads for captured Settings, picker headers, phone Scoreboard and song override. Existing center/Scoreboard assertions provide live geometry/paint observations; no matcher or proof framework added. Approved reference assets are parent-preserved in ../preview-v3-design-reference; original reference DPR is unknown, so no claim of exact pixel comparison is made. Syntax and diff checks pass. Parent must run the real browser to produce these files; screenshot calls in source are not screenshots or acceptance.

### Native difficulty paging follow-up
The SDK repair replaces squeezed picker rows with the existing list named preview-difficulty-options. Inspected its current diff and list implementation: each item carries scrollViewports, stops move through physical native chevrons, and model-disabled cells remain disabled after motion. The prior helper projected beatsaver-2 without checking clipping and did not map provider/option keys to this list. That could press unrelated visible content instead of the intended disabled cell.

Updated only tools/e2e.mjs and this plan. Native reveal now maps provider headers and AeroBeat/BeatSaver option keys to preview-difficulty-options; header reveal also handles non-selectable informational headers. Picker journeys first reveal the AeroBeat header, then page to beatsaver-2 and require its entire rectangle within the native viewport, visible enabled root, settled motion, finite positive-depth projection and on-canvas/browser point before physically pressing. If those checks fail, the test fails without clicking clipped content. Existing unchanged-state/open-picker/no-premium-tip assertions remain. The subsequent generic native choice click pages back to the selected AeroBeat option before using its real hands target. Geometry, legibility, text-fit, Share/Report and product files are unchanged.

Existing four picker capture names retain the initial AeroBeat view. Each gets an additional -coming.png capture after whole+projected validation, plus same-page cell/point logs. No screenshot is claimed produced here. Focused six-file Node suite:27pass/0fail. E2e syntax and git diff --check pass; these do not execute the new browser journey. Parent must rerun --preview35-content-only on the paired SDK repair and inspect desktop/phone initial and scrolled captures. No build, browser, install or reviewer launched in this lane; generated parent outputs remain excluded.
