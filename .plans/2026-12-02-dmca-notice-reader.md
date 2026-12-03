# Read the whole copyright notice

Status: approved frontend pickup prepared on Dec3 for parent integration; not deployed. Domain owner: DMCA Task Lead. Pickup owner: ordinary worker for menu integration session-4672642e-3b18-4eaa-b364-1df9269fb221, under parent Bead aerobeat-web-assembly-tme9. Original source Bead: aerobeat-web-assembly-vbch.

## Dec3 isolated integration pickup

Coordinator43415 cleared0.1.3 at08:26 after stable0.1.2. This bounded pickup uses detached worktree `.menu-013-dmca` from menu-integration f5ebc3a. Parent's tree and branch were not modified. Consume commits in order: **0a1b68bbd2ffb19b015b228c7c15f0a31446c2ff** (7056ab3) then **8373b3a16d0ddeca0a9d9734454570dd8701d8aa** (4c92bc8), followed by this integration record.

- The only content conflict was README insertion order. Retained both the parent's BeatSaver compatibility section and the complete-notice section. app.js merged automatically; reader code/tests are byte-identical to7056ab3. Release pins, SDK, hosted gameplay, VR height and stable b530231 kit-host source remain unchanged.
- Fresh dependency-free run: `node --test test/dmca-ui-pagination.test.js test/integration-my-music-kit.test.js test/integration-friends.test.js` **30/30 PASS**, including four pagination and four kit-host lifetime regressions. Syntax checks for app.js, dmca-ui.js and e2e-integration-dmca.mjs PASS. `check:jsdoc`, `check:imports`, `check:components` and `check:docs` PASS.
- The first broader unit invocation also included integration-dmca-ui.test.js:30 passed, one file failed before tests could load because this new worktree has no installed `@aerobeat/web-content-authoring`. An ordinary `npm install --ignore-scripts --package-lock=false --no-audit --no-fund` then failed EROFS writing the default npm cache outside this session's writable scope. No escalation or alternate install attempted. Parent must run that integration suite with its normal dependencies; no full-suite/build pass is claimed.
- Source plan carried a trailing blank-line whitespace error; this record removes it. No other source correction, notice text rewrite, fixture/configuration mutation or saved-message backfill was made.
- No browser/hardware action, API edit/deployment, publication or dependency repin occurred. Existing default-build provenance drift remains an unwaived gap. Historical images/results below belong only to source7056ab3/API d35e2a5/bundle B5jk4EKy, not this combined tuple.
- Next: parent cherry-picks the three owned commits, runs combined integration/source/build checks without bypassing provenance guards, and coordinates Backend-owned d35e2a5. Domain DMCA Lead retains the eventual actual published-build notice proof. The Round5 kit port remains0.1.4 scope.

## Current decision and next check

Coordinator approved Previous/Next body pagination15:40 and explicitly started this followup16:46: release0.1.2 candidate c827141 is cut and frozen; prepare this isolated branch for0.1.3. Worktree `.wt-dmca-reader`, branch `dmca-notice-reader`, based on c827141. Never modify release/0.1.2 or publish from this lane. Complete: frontend7056ab3 and backendd35e2a5 are implemented/pushed; parent unit checks passed13/13 and228/228. Actual bundle B5jk4EKy passed four-page flat12/12 and genuine IWER VR12/12. Existing flat13/13 plus one explicit no-play skip and VR7/7 passed; five unchanged candidate comparisons were all below2.2%, without repinning. Required native snapshot81011 is complete. All browser/SSH work stopped, Center window released17:19. Next owner is the Coordinator/integration Lead for normal0.1.3 integration and publication; no extra verification or release0.1.2 action is required from this lane.

## Goal

An athlete can read every word of an inbox copyright notice at the existing VR-friendly text size. Previous and Next stay on the same card, with a visible page number. Claimant, notice ID and counter-notice instructions must be reachable. Inbox, Open link, and mark-read behavior remain unchanged.

## Observed failure and diagnosis

- Exact symptom: actual public963ad1d screenshot `.wt-dmca-ui/.tmp/integration-e2e/dmca-real-20261202-203142/dmca-inbox-open.png` stops after “copyright notice from…”. Claimant and counter-notice instructions are not visible.
- Execution: openMessage → messageCard(full body) → cardCanvas → wrapText(maxLines=room) → discard remaining lines and append ellipsis. No page state or navigation exists.
- Source evidence: `src/integration/dmca-ui.js` lines173–183 truncate wrapped lines; cardCanvas lines197–207 reserves a two-line title/date and clips the body. Long URL/ID tokens also need wrapping without lost characters.
- Expected: paginate the measured body lines at the same font/width/height instead of dropping them. Keep normal short messages unchanged.
- Alternatives: missing API body is contradicted by real stored full-body assertions; camera, authentication and transport are unrelated because the visible card and POSTread200 already worked. No previous pagination fixes were attempted.
- Minimal reproduction: sign in an owned adult athlete, open Inbox, open a normal long takedown notification. Read beyond the first four body lines; there is no route to the remainder.
- Backend omission resolved: existing notification strings lacked the legal notice ID. Isolated backendd35e2a5 now includes the existing ID in new uploader/shared-recipient bodies and previews; uploader held email matches. No admin routes, schema or access-control changes; existing stored messages are not backfilled.
- Verification: traverse all pages by genuine flat mouse and IWER VR ray/trigger; collect every rendered line and reconstruct all normalized source characters, including a long URL/ID and the final counter-notice instruction. Confirm end boundaries, Previous, Inbox return and only one read POST. Compare unchanged short-message/card states against existing candidate baselines within5%; new pager states are candidates, not human-approved goldens.

## Scope and task blocks

1. **Frontend pager** — ordinary UI coder owns `src/integration/dmca-ui.js`, message handlers/state in `app.js`, focused tests and a short README note. Reuse card drawing metrics; no new reader framework, DOM overlay, font shrinkage, security/provenance layer or backend calls on page turns.
2. **Notice ID content** — parent inspects the backend notification builder. If needed, include the existing notice ID in the existing body string and regression test. Isolate any backend changes from shared deployment work and do not deploy.
3. **Affected-build checks** — parent owns existing DMCA E2E runner changes and CPU Spark QA. Add long-notice flat/VR traversal and screenshots without weakening unrelated checks or changing candidate baselines silently. Keep source fixtures separate from actual installed acceptance; publisher/Coordinator owns future0.1.3 publication.
4. **Documentation and handoff** — record files, actual tests/build and screenshots, update Bead/native acceptance, commit and push only scoped files. Hand off ready-for-integration; do not claim installed0.1.3 before publication.

## Gate and design review

Existing card styling and read/auth/link behavior stay. Only the explicitly approved Previous/Next controls and page indicator are new. No approved visual mockup exists for these controls; therefore no exact ui_fidelity declaration is invented. The focused readable-body regression addresses an observed failure, not hypothetical hardening. Full release tests/deployment remain the release owner's responsibility.

## References

- Original completed plan `.plans/2026-12-02-dmca-tombstone.md`, Bead aerobeat-web-assembly-1vnn, native tracker completed snapshot60526 (release0.1.2 scope).
- Coordinator approval15:40 and start16:46 in this Lead's session.
- Existing README integration/sign-in sections and `scripts/e2e-integration-dmca.mjs`.

## Live acceptance

Native tracker owner `session-8f8f563e-547b-49b1-ab48-49ff357f5109`, scope vbch, required keys `notice-body-id`, `notice-reader-flat`, `notice-reader-vr`. Current build `ui-7056ab3_api-d35e2a5_bundle-B5jk4EKy`. Previous1vnn release0.1.2 scope was completed6/6 at snapshot60526 and retired explicitly, not reopened or downgraded; this is new0.1.3 evidence.

## Checkpoint — 17:07 Eastern

- Frontend **7056ab3** pushed on dmca-notice-reader. Shared measured card layout, character-preserving long-token wrapping, Previous/Next valid-neighbour controls and page/date footer. Open resets page; page turns only redraw, without read/API calls. Existing short-message painting is unchanged.
- Parent installed normal worktree dependencies and built actual `dist-integration`: **integration-B5jk4EKy.js**, Vite success. Parent integrated focused unit suite **13/13pass**; source syntax passed. No local browser was started.
- Backend **d35e2a5** pushed on isolated **dmca-notice-id**, based on3af17e0. Existing uploader/shared-holder message and preview identify ID/claimant/help; held uploader email matches the inbox. Full backend suite **228/228pass** after normal dependency/ignored synthetic-fixture setup. Backend plan `.wt-dmca-reader-api/.plans/2026-12-02-dmca-notice-id.md`. Not deployed; existing saved bodies unchanged.
- Spark Center expressly allocated spark-c CPU4cores/~8GiB, noGPU, until17:30. Own launcher/SSH **bash-305** exposes only loopback9239 and private reverse5189 for this local-built page. Runtime under aerobeat-menu-int remains read-only. Cleanup reminder schedule-10 at17:25. No real API accounts or production data in this new fixture-only slice.
- Actual focused flat→VR journey **bash-309** is running. Runner `--notice-reader [--vr] --no-play` uses the existing real menu mouse/ray-trigger targets, captures every page and checks complete source-character preservation, boundary controls, Previous, short notice, Inbox/Open link and exactly one read POST. Logs `.dmca-run/reader-flat.log` and reader-vr.log; screenshots/JSON under this worktree's `.tmp/integration-e2e`.
- Next: collect job309; diagnose only actual failures. Then inspect first/final screenshots and run unchanged relevant flat/VR card comparisons. Update native rows, persist scoped evidence, stop exact owned browser/SSH and release Center before17:30; commit/push parent runner/plan/evidence. Hand off ready for0.1.3 integration, not installed/public acceptance.
- Coordinator has been asked to arm the new native goal; previous release goal remains complete until that native control arrives. This already-approved bounded work continues in the current timer/peer turn. No release branch or public page was changed.

### VR runner diagnosis — 17:08

- **Exact Observed Failure:** job309 flat12/12 passed, but VR stopped at “reader page state missing” after initial Library/Inbox/message navigation. It never reached a message card. This is not yet evidence of a product pager defect.
- **Expected Behavior:** genuine IWER ray/trigger navigation reaches message before inspecting its page state.
- **Execution Path:** new vrSelect aims, holds trigger150ms, releases, then waits for screen. The existing proven VR select instead waits for the requested screen *while the trigger remains held*, then releases. New caller also ignored false navigation results.
- **Most Likely Root Cause:** the newly factored test helper omitted that transition wait and can release before a software-rendered XR frame handles selection. Source comparison identifies the concrete difference; flat product path already passes.
- **Alternative Hypotheses:** VR target/geometry or message wiring may differ; not yet ruled out. API fixture absence is less likely because both modes loaded the same two inbox items. Quaternion/world-position math matches the prior proven recipe.
- **Why Previous Fixes Failed:** initial helper held150ms, less than the actual `HOLD_MS=520` in src/menu/hands.js32, so it never armed. The first correction held until a screen transition but incorrectly required a pre-release transition: job313 reported actual=inbox after rejecting the pre-release result. src/menu/runtime.js617 queues onItem through xr.runAfterSelect; xr.js82–84 executes it on trigger release. Thus a pre-release screen transition is impossible for these items. Both are test-helper defects, not demonstrated product defects. Correct input is a hold longer than520ms, release, then check the screen.
- **Unknowns:** which navigation step missed selection. Explicit per-selection postconditions and a failure screenshot will identify it if restoring the sequence does not resolve it.
- **Minimal Reproduction:** run built7056ab3 with `--notice-reader --vr --no-play` on allocated Spark Chromium.
- **Proposed Verification:** rerun only VR with the original held-trigger transition wait and fail at the exact missed target. Continue genuine input; never call product handlers or inject page state.
- **Recommended Fix:** restore the existing input recipe and strict navigation postconditions in the test helper; no product-code change warranted yet.
- **Debugging Record (resolved):** Problem=VR test never opened the reader; symptom=missing page state. Root cause=150ms hold was below520ms, and the first correction incorrectly demanded navigation before trigger release. Evidence=hands.js32 and runtime.js617/xr.js82–84, then successful genuine input after800ms hold/release. Corrective action=test helper only. Verification=focused VR12/12 with all four pages; no product repair needed. Related=scripts/e2e-integration-dmca.mjs. No remaining in-scope failure.

## Final results and handoff

- Actual source feature: game **7056ab3**, branch **dmca-notice-reader**, based on frozen c827141. Backend **d35e2a5**, branch **dmca-notice-id**, based on3af17e0. Both stay separate from release0.1.2. Parent QA/doc/evidence commit is the final tip of dmca-notice-reader; it changes no product rendering after the tested7056ab3.
- Required native result is snapshot **81011** for the three named keys. Evidence level is source-only for backend notification contracts and local-built for both UI journeys. It is not installed0.1.3 or physical-headset acceptance.
- All four page images, short-message images, reconstructed source/page JSON and successful journey logs are preserved in **evidence/dmca-notice-reader/**. Parent inspected all flat pages/short and VR first/counter-help pages. Existing five candidate references were unchanged: flat2.18%,0.80%,1.54%; VR1.60%,0.12%. New pager captures are actual evidence, not human-approved goldens.
- Frontend integrated units13/13 and backend full suite228/228 passed. Source syntax and the child dependency-free documentation/import/component checks passed. The broader unrelated local-browser console suite was not run on Pico. Installer reported three high dependency advisories; no dependency manifest was changed or audit fix attempted. Npm's only generated lockfile drift was an unrelated local Aero-theme version label; it was reverted, not included in this feature.
- All relevant jobs and worker results collected. Own Spark launcher PID319618 was stopped gracefully; SSH job305 exited0 and its loopback tunnels closed. Center was notified of release17:19Eastern; cleanup reminder10 was deleted. No test account or production API data was created in these fixture-only checks. Reusable pre-existing launcher/T-pose retained remotely; shared runtime untouched.
- Resume at integration: merge/cherry-pick dmca-notice-reader and isolated backendd35e2a5 for0.1.3, then use the normal Coordinator-owned publication flow. Backend change affects only newly generated messages; existing saved bodies are not backfilled. No deployment, release version bump, new security mechanism or silent baseline repin was performed here. Stop further slice verification: agreed checks pass.
