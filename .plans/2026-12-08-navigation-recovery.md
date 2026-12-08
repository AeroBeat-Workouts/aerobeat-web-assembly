# December 8 Library navigation recovery

Status: SOURCE COMPLETE; actual affected-build acceptance remains with Lead467/C4.
Bead: aerobeat-web-assembly-svm61. Branch: menu-integration.
Parent plan: .plans/2026-12-08-daily-quest-p0.md.

## Decision and next boundary
Library must stay usable after a rejected Workout. The confirmed source defect is not a calibration rule: the app removes its custom screen and navigates to the stock Library renderer although stock UI is disabled. Navigation errors must retain the previous page and use the existing error notice.

Next: Parent builds only when its served candidate is idle, then checks returning guest/admin Workout → Library → Search/Settings/Home on the sole assigned Spark browser. Physical Quest behavior remains separately unproved. Parent owns the live acceptance matrix; this source-only lane does not duplicate or pass its installed rows.

## Approved scope and constraints
Own app.js navigation, necessary Round5 lifetime helper and Library renderer, a new focused regression, and this record. No admission/Root/index, Preview, E2E, pins, package.json, parent README/plan, foreign tests, browser, console-validator, cloud or dist rebuild. Retain genuine account, calibration and active-workout constraints. No new framework or UI widgets: compose existing common-kit bars, panel, rows and Back from real native place data/onItem.

## Executed milestones
1. COMPLETE — read README/active plan/status, claimed svm61, diagnosed before edits. Persisted full diagnosis in .tmp/dec8-navigation-diagnosis.md.
2. COMPLETE — route Library/Archive/For You through the shared kit. Native data/action handlers remain authoritative. Refresh visible Library when the native collection changes.
3. COMPLETE — stage replacement parts before removing the current page. Reuse the existing kit: the pinned public kit has kit-local input IDs, so creating two copies would collide. On build/reveal failure retire only new parts, preserve the old screen/route, and report through existing say(). A factory change stages its candidate before disposing the old supplier.
4. COMPLETE — focused source regressions and source gates. Document exact gaps below; intentional scoped files committed/pushed in this lane.

## Confirmed causal path
Cached configuration can leave the old native session calibrating; the old modifier snapshot reports locked and admitWorkout returns with its existing notice. Worker9b owns that separate Root fix. Preview's Library callback then invokes legacyPlace, which used to suspend Round5. runtime.goToScreen accepts Library, but runtime.want returns no targets because createMenu used stockUi:false. Thus a successful native navigation leaves zero panels without needing an exception. This is source-confirmed and is consistent with, not a replay of, Derrick's 18:14 physical report.

## Files
- src/integration/app.js: Library binding/native data/actions, collection refresh and route-error rollback.
- src/integration/round5-host.js: transactional screen replacement using existing kit lifetime.
- src/integration/library-v2.js: existing common-kit list presentation only.
- test/integration-navigation-recovery.test.js: production app hooks/host/real pinned kit and renderers, Canvas/GPU scene fixtures, test-only renderer failures.
- This plan. Diagnosis remains a local ignored artifact, not an installed proof.

## Exact validation
SOURCE ONLY, no browser or build:
- `node --test test/integration-navigation-recovery.test.js test/integration-calibration-app.test.js test/integration-calibration-continue-app.test.js test/menu-kit-core.test.js test/integration-preview-held-input.test.js test/integration-gameplay-v2.test.js`: 129/129 pass (final rerun includes preflight/null regressions).
- Focused navigation regression: 7/7 pass. Covers actual rejected admission callback → Library → Settings → Library → Search → Library → Home; partial build/reveal/null/unrenderable rollback + retry; unsupported legacy/custom destination preflight with previous page retained; unchanged incomplete-calibration redirect. No pixel/renderer-health detection is added.
- `npm run check:jsdoc`, `check:imports`, `check:components`, `check:docs`: pass.
- `node --check` on app.js, round5-host.js, library-v2.js and new test; `git diff --check`: pass.
- At Parent's explicit scope extension, updated ONLY the three directly obsolete expectation blocks in test/integration-home-v2.test.js and test/integration-round5-host.test.js. They now require host-owned native-data Library and create-new-before-dispose-old ordering. Strengthened the existing migration test to preserve previous screen/kit/route on factory throw and partial renderer throw. Preserved all unrelated assertions and Root/admit cases. The two host-intent tests locally bind Library intent spies; the separate navigation regression uses real pinned production kit/renderers.
- Final combined command adds `test/integration-round5-host.test.js test/integration-home-v2.test.js` to the six-file command above: **227/227 pass (98+129)**. Log .tmp/dec8-navigation-source-all.tap. Actual pinned-kit navigation now also follows Settings → More → Library using the real part keys below.
- Final check:imports/components/docs, syntax on all three changed tests, and git diff --check pass. The final check:jsdoc initially hit an unrelated new file missing its required header: `test/menu-xr-startup.test.js: missing // @ts-check`. Its owner/Parent was notified; this lane did not modify XR files. The owning worker corrected its header during this run; final check:jsdoc rerun passes too. All four explicit source gates are green.

No npm check/test aggregate, check:console, browser launch, screenshot, dist rebuild, supplier staging, cloud request or physical check was performed. No counterfactual run was commissioned. Node fixtures establish source behavior, not real XR visibility, native hold timing or installed acceptance.

## Documentation and handoff
This narrow behavior/limitations record is the documentation output; Parent owns the dirty README and active daily plan. Preserve all foreign dirt including retained dist roots and :memory:.ses. Ready for Parent integration and its actual returning-account journey; no private014 publication is authorized by this lane's source result.

## Native check keys
Select `v2-nav-library` from Home/Preview. Inspect Round5 route/vertical.route `library`, not stock menu.screen. Visible parts: `library-v2-panel`, `library-row-0` through the existing place item count, common `v2-nav-home`, `v2-nav-search`, `v2-nav-library`, `v2-nav-settings`, and `back`. Library `back`/Home navigation returns Home through its unchanged setup guard. Archive/For You `back` returns Library. An unsupported legacy destination now reports the existing notice without suspending the current screen; unsupported custom IDs are rejected before invoking the host. Null/non-revealable renderer results fail before retirement. Real gameplay's intentional no-menu state is untouched.

For the post-Home native smoke: empty Library body is `library-v2-panel` with text `No downloaded songs yet · Play a playlist first`; `library-row-0` reads Empty/Nothing downloaded and `library-row-1` reads My Music when there are no other native rows. Populated Library uses the same row keys with actual native titles. From Library use `v2-nav-settings`, then `settings-more` to open More (`more-v2-panel`). More's `more-library` opens Library; `more-settings` opens Settings; `back` returns Home. These keys were exercised through the actual pinned renderers by the final source test.
