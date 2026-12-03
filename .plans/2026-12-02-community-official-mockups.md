# Community and Official playlist mockups

Status: approved design-only execution, December 2, 2026. Bead: aerobeat-web-assembly-tvgg. Owner: menu-layouts Task Lead; Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.

## Current action
Implementation is committed/pushed d3b2185; index-CrHcCJhE.js. Publisher served the candidate sibling /review/menu-playlists/22:50:57 ET, source/forms/assets HTTP200 byte-match; approved /review/menu-layouts/ and810b438 production design pin untouched. Existing all89-state flat/IWER capture445 and default full public E2E449 are running. Finish actual checks, inspect screenshots/candidate differences, publish the fresh gallery, then stop all owned QA resources before23:50. No production code or new accepted design truth.

## Approved scope and decisions
Coordinator relayed Derrick's decisions at22:09 ET:
- Official: year header, month grid with side arrows, filters/search below, favourites/replay, artist/song search results.
- Community: Premium browsing/creation, Trending/New/Saved, creator pages, immediate publishing, first-use unmoderated-content warning.
- Preview: Use Theme, favourite, one editable reaction per account, Issue categories offensive/profanity, broken map/song, copyright, other. Show reaction-set/ranking alternatives as nonblocking review choices.
- Every Issue category opens its matching website form in a new tab. Ordinary reports and copyright forms are separate; copyright lists playlist songs for selection.
- URLs contain only playlist ID, song IDs and category. Email/profile are never URL parameters; signed-in prefill comes from same-origin session. Guests may submit. Mock forms must clearly identify simulated submission, with no real service or legal-notice delivery.

## Tasks and ownership
1. COMPLETE: source recovered, tvgg claimed, contract and19 required native rows established.
2. COMPLETE: Official/calendar/search/favourite/replay and Community/creator/warning/create module implemented; actual UI acceptance pending.
3. COMPLETE: separate website forms, ID-only links and mock-session/display-context prefill implemented; actual browser acceptance pending.
4. COMPLETE: parent integrated routes, Home entry pills, shared preview/Use Theme/Play, bookmark-star and heart-six-emoji comparisons, Issue routing. First actual build2222 passed index-CoMFlIUk.js; later issue-display-context refinement requires rebuild.
5. IN PROGRESS: worker337477a7 extended existing E2E and89-state SHOTS (all prior72 unchanged,17added including ranking). Source checks pass. Actual89flat/IWER445 and default full public449 running; inspect screenshots, no production fidelity verdict.
6. PENDING: document mock limitations, commit/push, publish review only, close Bead and report exact results.

## UI fidelity and evidence
This is new mockup design on approved Round5 kit source810b438, not a production recreation. Existing structural source registration remains unchanged. New screens are candidates until Derrick accepts them; no approved PNG goldens or production fidelity PASS is claimed. Retain shared Aqua shaders, palette, fonts, white-backed corner pills and original navigation/input. Functional evidence must come from the actual built/published mock, not source-only checks. Native acceptance owner session-81394790-b312-4d90-a779-7f3ec4bbd286; new row keys official-calendar, community-browse, playlist-feedback, issue-forms, community-warning, playlist-public-e2e. The13 qhbv gates are retained:19 required rows total. Their old evidence is historical, not repinned; the first new build stales it and all required gates need actual current evidence. Publish the sibling /review/menu-playlists/ to leave approved /review/menu-layouts/ untouched.

Goal: goal-427f43eb-c1ce-44aa-8da9-5e17ab5ccdbf; maximum rounds: Maximum safe integer. No shared browser/hardware allocation is assumed; request a normal test window from Center through Coordinator when required.

## References
- Existing menu design: .plans/2026-12-01-menu-design.md, immutable approved source810b438.
- Existing mock documentation: design/menu-layouts/README.md.
- Verification: .plans/2026-11-30-aerobeat-verification-standard.md.

## Worker launches
- Coder1cecaa25-ddf9-43d2-993b-fb2be453645a: new screens-discovery.js only, Official/Community/warning/creator/create; direct-child running verified22:10.
- Codera1f5195c-473c-4930-a889-12a118407121: new website forms and issue-links.js only; direct-child running verified22:10.
- Parent owns source integration/builds and actual QA. Worker337477a7 owns existing tools/E2E and SHOTS extensions; verified direct-child22:18, now complete source-only. Shared branch, explicit file ownership; workers do not commit/push.
- Center chip/session-0c20067c granted spark-d CPU0–3, GPU off,22:30–23:50 ET. Reviewer lanes are unpinned, but Center confirmed no practical conflict on20 cores. No midnight backfill after all; still stop and verify all owned processes/tunnels by23:50, then send Center complete.
- Derrick22:13 choices: show A single heart/count (recommended) beside B six-positive-emoji popup/counts right; one editable reaction/account, no negatives. Separate bookmark(default)/star(comparison). Community Trending default, New/Saved alongside.

## Results
Implementation and source syntax/whitespace checks pass. Initial build2222 CoMFlIUk; completed integration2228 CrHcCJhE includes separate mock song display context and cross-account aggregate reaction counts. Actual focused local E2E job441 started22:30:38, no acceptance result yet. Owned static server438 and tunnel439; browser launcher440 on spark-d CPU0–3, remote PID675387, endpoint9225/f612872d586bf764e7a6adf5edaeff13. Stop/verify all by23:50. Focused441 completed22:39:454pass/1fail, not a passing run. Every functional journey passed; one form console404 remains. Ranking coverage added after441 loaded: default suite now covers three ranking choices and inventory is89 (72retained+17new).

### Debug: standalone form favicon (22:42)
- Exact observed failure: `form: Failed to load resource ...404`, focused441454/1. Clean-origin reproduction22:41:54 records `http://localhost:5211/favicon.ico`404; both forms themselves load correctly.
- Expected: no page/resource errors. Execution: ordinary form opens → HTML has no icon → Chromium requests origin favicon → existing static server has no favicon → console404. Both forms omit the icon; menu index already uses a data icon.
- Root cause: missing explicit icon, confirmed by exact failed URL. Alternative stylesheet/script failures contradicted by successful DOM/form actions and clean Network observations. No product fix attempted yet. First same-origin reproduction was clean because the failed favicon was cached; new localhost origin exposed it.
- Unknown: browser cache scope, not material to the fix. Minimal reproduction: cold-origin ordinary report visit. Proposed verification: use a fresh owned browser profile, retain console/network errors, load both forms and verify explicit data icon/no failed request.
- Recommended correction: same empty data favicon as existing menu, in both form heads. Do not filter/ignore404 in tests. Recheck actual resource boundary, then89flat/IWER and default full public gate.
- Record: Problem=form404; symptom=454/1; cause=implicit missing favicon; evidence=clean-origin Network+console URL; failed approaches=no fixes (cached repro insufficient); action=data icon; verification=cold-profile form loads/full public; files=report.html,copyright.html; uncertainty=none about failing URL.
- Corrected both form heads with the existing menu's empty data icon. Fresh owned browser443/PID678758 launched CPU0–3 after440/PID675387 closed cleanly. Cold-profile actual form check22:44 passed both forms with explicit icons, zero failed resources/page errors. Focused441 remains historical454/1, not relabelled pass. Actual copyright desktop and report390px confirmation screenshots inspected: song names/artist selection, contact fields, simulated notice and responsive wrapping are clear.
### Debug: legacy generic Community route (23:02)
Exact public reproduction: account=free, screen=playlist, params.id=discovery-community-1 returned playlist/songs:true, acceptedWarning:false (actual public JSON captured by diagnostic). The diagnostic image was later overwritten by its corrective local check, so it is not retained as a before-image. Expected all Community browsing routes require Premium and first warning. Main nav currently builds any valid screen and common playlist lookup now includes Community fixtures; only new feedback routes had the guard. Root cause is the unguarded legacy alias, not failed Premium state or stale code: publicd3b2185 exact source contains no common-router check. Alternative wrong fixture contradicted by matching Community ID/account in runtime. No fixes tried; first diagnostic incorrectly called .some on Set, corrected to spread Set, then confirmed actual bypass. Unknown: other old id-bearing entry aliases; cover them with one canonical router check before any build, not duplicated per-screen filters. Minimal reproduction is free direct generic playlist URI. Proposed verification: exact URI must reach Premium gate with no songs; guest/free playlist/options/play/new feedback aliases, including spoofedpreviewRoute, must gate; unacceptedPremium reaches warning and explicit Continue leads preview. Recommended minimal fix: recognize Community fixture by stable id in existing nav.go, redirect tier/warning before rendering; preserve original data and authenticated normal routes. Record: Problem=generic alias gate bypass; symptom=free songs before warning; cause=common lookup/new route-only guard; evidence=actualpublic JSON+screenshot and main49–54; failedapproach=none; action=canonical nav guard; test=direct-route regression+newdefaultpublic; files=main.js/e2e.mjs; uncertainty=covered aliases. Public449 stopped as superseded; do not claim a pass.

- All89 real flat/IWER captures/validators started22:46, job445; these are d3b2185 actual images and will remain explicitly that rendering reference if guard-only source changes. Optional `--new-first` changes visit order only, preserving the registry, original72 IDs, every check and final filenames; this exposes new designs early within the booked window. Next: inspect new screenshots, finish89-state gate, publish source candidate/sibling and run default full actual public E2E (including ranking).
