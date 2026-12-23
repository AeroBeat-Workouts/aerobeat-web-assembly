# Playlist Preview: completion and Scoreboard

## Dec 23 — signed completion confirmed; Derrick acceptance pending

Publisher 81cf’s installed e4ba33dd Pro 1 run recorded four natural ends, four accepted songs and one completed playlist (1,450 points, E). Personal reopened with count 1 instead of 0 and grade E. Fever was false in the submission and fresh read, not a visual check. Both reads succeeded; an unidentified non-read request was blocked. See AeroBeat `.review/signed23/corrected.log` lines 2–114. Independent reviewer 6ea4d8a4 confirmed these results. No signed screenshots were retained for privacy. The exact heading was not confirmed; UI #457 is a later change. Await Derrick’s Latest acceptance.

In progress · aerobeat-web-assembly-fmzs2 · session-1916e207-b959-47b5-9d19-a0b68fb43901 · Goal cap: Maximum safe integer

**Decision:** Keep the approved left panel. Completion must agree with covers even when scores cannot load. Open playlist Personal first where available. Show only supplied counts. Derrick approved A at 4:46 PM ET Dec 22 via bb75. Show the winning run’s Results grade and explicit Fever award, or the legacy check, with slightly more space above Best. Keep song Best and Latest. Save grade, accuracy and feverKept only on future full finishes. No inference or backfill. Mirror: Assembly #2192.

**Latest · Dec 22, 9:24 PM ET:** After bb75 approved the API-first rollout, 81cf installed Game e4ba33dd with UI 17e8871d at 7:28 PM ET. Publisher record 0ruxr confirms four matching edge files and a reviewed Guest Home → Preview check. This does not verify signed results. bb75 assigned the signed scoreboard check to 81cf using Pro slot 1. Await the result and Derrick’s acceptance. This Lead must not access live services or accounts. Signed Home totals remain separate and deferred.

## Integration · Dec 22, 7:30 PM ET

API b8241eef passed its watch (16 invocations, zero errors or throttles, no Gateway samples). Publisher reports offline flat and IWER Fever retry working on e4ba33dd with UI 17e8871. Await Latest and signed verification. Test-only follow-up, no release hold.

- Problem: full playlist award regression cannot reach its score assertions.
- Observed symptom: `ReferenceError: songBoards is not defined` at songEnded, VM 803:5.
- Root cause: hosted play end enters songEnded, which resets song boards. The extracted app runs without that VM binding or the subsequent completion key and history hooks.
- Evidence: matched app and test hashes on Spark D. Test line 618 reproduces before any award comparison. A score mismatch would fail later. Real Game finishes worked.
- Failed approaches: the earlier focused suite omitted this file. Publisher's scratch doubles worked but were not committed.
- Corrective action: inject the existing completionKey and isolate board reset and completion refresh. Keep scoring and assertions intact.
- Verification test: `node --test --test-name-pattern="full playlist persists" test/integration-next-song.test.js`, then the file on the integrated source.
- Related files/components: integration-next-song.test.js, app.js, completion-history.js.
- Result: 668811af on Spark D passed the exact test on 3d93a3d6 and e4ba33dd, including unknown, lost and kept Fever. No runtime changes. The integrated scratch archive needed the existing build dependency links. The whole file timed out at 90 seconds after reporting the stale completedSongs.has assertion (line 600) and known SDK provenance failure. See /tmp/preview1916/queue-fixture-full.log. No whole-suite claim.

## Local handoff · Dec 22, 6:23 PM ET

Game 3d93a3d6131ff55ccfc3db7dcf361b50182aeeb4 on fix/preview-left-cs2px, UI 58f7b84e383ea950d455aba77ffd72e47cc7a005 on fix/preview-left. API b6fa44f first. Pins sent to bb75 and a647. Await decision, publisher verification and Derrick’s Latest acceptance. No deployment here. Spark D slot 2 released.

B5kJakEH, Pico /tmp/preview1916: rebased-flat.log and rebased-xr.log plus matching screenshot directories. Full finish POST 201 → reopened Personal 200 E/0 and E/400 respectively, one completion. Synthetic identity and Recent; no installed claim. The first flat copy used the old remote output folder; recovered it and confirmed the B5kJakEH script in rebased-flat-server.log. The phone has no Mouse setup. Retested via Webcam. mobile-camera.log and mobile-camera/ show all three 390×844 states after one 503 and one successful retry each.

Independent reviewer 53e340cd-d4d9-4060-9658-d28954f3d18d inspected both flows and all phone and desktop awards. No actionable changes. Pointers at phone edges do not cover content. fidelity-rebase/{grade,fever,old}-report.json and matching captures, composites and diffs: each board changed 3.87225% of pixels. Only Best +12.96, score +8.10 and date +6.48 logical pixels moved, plus corresponding double-resolution coordinates. These are the approved revision 4 offsets. No art or count drift. Full-frame changes 15–17% also occur on recapture because water and scenery move. No exact full-frame claim. Empty copy visible but original v3 WebP unavailable. Current flows do not prove a competing winner or true Fever persistence. Audience switching was exercised on the earlier build. Tracker keys preview-award, preview-phone, preview-iwer passed locally; preview-flat and preview-latest remain open.

## Rebased Game · Dec 22, 5:26 PM ET

Both local Game flows passed against b6fa44f. Activity and playlist Personal used the service on loopback. Identity, Recent and content were synthetic. On LAu8cat-, flat reopened with E and 0, IWER with E and 500. Each read one completion and the original accuracy and Fever flag. Evidence on Pico: /tmp/preview1916/paired-{flat,xr}.log and matching directories. Not installed proof.

At bb75’s request, replayed the Preview changes onto cs2px a9180270 in /tmp/preview1916/rebased. Preserved the tested conflict resolutions. The only runtime difference from the earlier pairing is the fixed-track activity change in src/index.js. Local Game B5kJakEH uses UI 58f7b84. Spark D passed 68/68 focused checks (rebased-unit.log). Both workout checks and the phone run dispatched. QA e05643d0 completed comparison preparation; parent dispatched capture.

## Paired validation · Dec 22, 5:11 PM ET

Pushed Game 4a1247d5 and UI 58f7b84 (including Results 1d31aa1f) on fix/preview-left. Coder d13e633a-86db-4026-99db-8f2d0c28f4ed verified running then completed full-finish saves and tests. Parent integrated Preview. QA e05643d0-c991-4971-9639-b0394665f223 verified running: prepare same-load flat comparison using the two local Game builds. Parent runs Spark D captures.

UI menu API passed with the gradient fixture. Game model 20/20. The first broader transfer omitted design/integration-research. With that directory restored, 317/318 passed across API content, next song, playlist scores and Preview. The only failure expected aerobeat-api-beatsaver but got an empty string in the SDK collection test. Reproduced independently at pre-award b14e6421 on the same host. No change to SDK paths.

Local build LAu8cat- pairs cs2px 7a96aac5. Resolve primaryView using completionState plus boardMap, count and Friends flags; use Guest points < 0 guard with fourth awards argument. Retain Recent test fixture and provide readScore in its VM. Flat grade, Fever and old check captured under /tmp/preview1916/grade-after. No golden verdict yet. Next: loopback b6fa44f finish → reopen, phone, IWER, independent review and handoff.

## Fever fixture diagnosis · Dec 22, 5:03 PM ET

Problem: the shared menu test should paint both winning grades. Observed symptom: `TypeError: g.createConicGradient is not a function` at workout-pulse.js:45. Root cause: Preview now calls drawPlaylistAward → drawRing → drawFeverArc on true Fever. The fake canvas provides linear gradients only. Evidence: validate-menu-kit-api.js:863,4326,4403; the Results test temporarily provides conic gradients then restores them. The ordinary grade went through first. Browser incompatibility is less likely because mmLMgoKY drew Fever successfully. Failed approaches: none. Verification test: rerun the same menu script with canvas gradient support only, keeping the Fever assertion. Corrective action: add the missing gradient method to the shared test canvas. Related components: Preview and Results. Remaining uncertainty: real integrated image and spacing still need capture.

## Earlier proposal · Dec 22, 4:45 PM ET

Sent three 1600×1000 synthetic Game captures to bb75: /tmp/preview1916/awards/paid-grade.png, paid-fever.png and paid-old-settled.png. Spark D browser-slot, mmLMgoKY, local detached UI d520d99 extracts the real Results painter from 1d31aa1f. No new release pins. Discard paid-old.png: still mid-transition. Thirty more frames showed the old gold check. All three show 46,650 on Dec 12 and four completions. This is a proposal, not proof of saved awards or a golden comparison.

Merged 37df36de at 80ec1c36 on fix/preview-left. After feeding the retry helper to the background test, 42/42 focused checks and 1/1 Personal host check passed on Spark D (wf-fixed.log), including one immediate request for day nine. No change to production code for this fixture fix. Await design and service direction before changing the release layout. Recheck with cs2px and the final account retry pin.

## Request · Dec 22, 4:38 PM ET

Derrick requested A with the Playlist Complete grade for the highest-scoring run and its Fever visual if kept. Build three offline Game examples: grade, grade plus Fever, and legacy check. Import the actual Results painters. No golden change or publish yet. Service owner a647 confirmed that Personal returns only points and date for the winning run. Future finishes would need to send the Results grade, accuracy and explicit feverKept; validate and return optional fields only from that run. No backfill. Integrate shared reads from 37df36de after the examples.

## Shared read diagnosis · Dec 22, 4:43 PM ET

Problem: Preview must fetch the queued daily immediately, once. Observed symptom: `readScore is not defined` in the background read test at line 175, before sending the request. Root cause: the test runs only a slice of app.js in a separate JavaScript context. It omits the imported retry helper. Evidence: test/integration-background-reads.test.js:98–104; wf-check.log:44–59. Failed approaches: merging the round5 host stub alone did not affect this separate fixture. Queue timing is unlikely: the reference fails before readNow runs. Corrective action: supply the real helper in this context. Verification test: run the queued daily case before and after with no production edits; require one request and the returned points. Related files: score-read.js and both host fixtures. Remaining uncertainty: rerun the full background suite. The wider 31/34 filter also hit two known baseline failures (modifier readiness and native Library).

## Earlier comparison · Dec 22, 4:06 PM ET

Two real local Game stills sent to bb75. A: /tmp/preview1916/inline-personal.png (DO7JaYZ9, large check, Best and inline date). B: /tmp/preview1916/signed6/paid-personal.png (Dr7dA2Qc, small check, Best and Latest, hover dates from Dec 18 cb8b3b0). Both keep song navigation. The named review branch was absent locally and remotely in both repos. Use preserved SD progress92/v3/src/screens/menu/preview.js:418–425 for the original Personal body. The WebPs were not found. No formal fidelity verdict.

Resume under /tmp/preview1916. Release candidates remain unchanged on fix/preview-left; comparison only in detached option-ui caea28a with showPlaylistLatest false. Temporary integrated/scripts/release-fingerprint.js and Spark D build copy point to A. Keep only the selected behavior in production, not the comparison switch. Avoid matching copy by label. Preserve 5ba9 shared reads and cs2px. Recheck mobile, VR, count zero and unavailable states on selected version. Only 81cf publishes after bb75 GO.

B settled-xr: after waiting for animation frames, Results total and one-song score both read 400. Reopened Playlist showed Best 400, Latest 400 and a gold check. The earlier mismatch did not persist. B settled-flat: webcam finish at zero checked the Home cover and reopened Playlist with Best 0, Latest 0, one completion. retry6: two Personal requests each, Paid recovered after one 503 (5,446 ms apart); Free returned two 503s (4,599 ms apart). Hover showed Dec 12 and Dec 15 respectively. A offline comparison passed request checks via browser-slot slot 2. These are local synthetic checks, not signed Latest proof.

## Local Game review · Dec 22, 3:56 PM ET

Game 71b8f07f + UI 3cdf1d0 + cs2px 45f3c568, combined locally at 198ea83c. Build integration-Dr7dA2Qc.js, 31/31 focused checks. Derrick approved “Friends disabled” without detail at 3:32 PM ET via bb75. Service owner reports 68db39ac active; signed counts remain offline-only evidence.

Problem: first Guest IWER finish checked the playlist but not the song. The shared history excluded the aerobeat provider. 992441ca fixed it in 45f3c568. The repeated workout produced matching song checks and 500 Best/Latest, one completion. Flat song showed matching checks even at zero. Child 2fde8b40-1c81-4da0-b557-8e846cc0d77e verified running then supplied the offline 12-second map; parent validated the package and played it in Game.

QA 8e59fd5c-95e6-4396-a2ac-846bdd76ed4a verified running then reviewed all 20 initial captures under /tmp/preview1916/{friends-flat,friends-xr,signed6}. Synthetic Free 503 retained the check and displayed unavailable; Friends remained populated. Paid showed 46,650 Best, 31,700 Latest, four completions and Friends disabled. Global highlighted Sky. No live credentials or production requests.

Observed symptom: flat Home and reopened Preview overlapped outgoing panels; XR Results showed zero while the song showed 500. The route changed before the transition finished. Tally timing is a hypothesis, not a confirmed product defect. The original fixed wait was insufficient. Recapture after extra frames; compare settled Results with both boards. Dates absent at rest are expected: titled Preview uses hover-only dates (UI README and preview.js:529–545). The first script moved the pointer off scores. Verify both score hovers and bounded retry after 503 before changing product code. No installed or golden verdict.

## Tasks and references

1. Diagnose Derrick's Dec 22, 2:11 PM ET Quest 3 report (verbatim in fmzs2). Inspect Game 06b64673 and UI efdc0303 on isolated fix/preview-left branches. Read-only research launched and verified running: 0164f2f6-dff7-4f68-b8ff-8c9708e70943 inventories UI elements and roles; 26faef91-c174-478d-b300-e1060af941e8 traces client persistence and keys. a647 checks service source and existing records only.
2. Integrate cs2px from 992441ca via view.completionState(kind, originalRecord). Preserve 5ba9's readNow sharing and account retry work. Distinguish loading, failure, empty and real scores in existing space. Retry without bursts and refresh on finish. Update component contracts and check affected README guidance.
3. Validate song and playlist, Guest/Free/Pro, Personal/Friends/Global, finish → reopen, failed reads and recovery. Use real flat and IWER builds with stub responses and production blocked. Spark D only under Backend3 claim, CPU only, nice 19, ≤4 cores, <8 GiB, one headless browser under /tmp/aerobeat-sparkd-browser.lock. No Pico runs, headset or glitch. Tracker keys preview-flat, preview-iwer, preview-latest in owner session above.
4. Fresh independent artifact review; push pins and evidence to bb75. Only 81cf publishes after bb75 GO. No RC or Live. Close after Derrick accepts Latest; record results and verify pushes. Home stays deferred until live checks cleared.

## UI Fidelity

```yaml
ui_fidelity:
  design_truth:
    repo: AeroBeat review
    files: [preview-progress-design-v3, mmLMgoKY/paid-grade.png, mmLMgoKY/paid-fever.png, mmLMgoKY/paid-old-settled.png]
    approved: 2026-12-22 # 4:46 PM ET; v3 approved Dec 16, 8:45 PM ET
    revision: 4 # Playlist complete exact anchors now use the three Game stills with the requested extra margin. Empty stays v3.
  viewports: {desktop: {width: 1600, height: 1000}, mobile: {width: 390, height: 844}}
  states:
    - {state: Personal empty, tier: exact, mockup: [empty-personal.webp], drive: open playlist Scoreboard, selectors: {board: preview-results-board}}
    - {state: Personal complete, tier: exact, mockup: [mmLMgoKY/paid-grade.png, mmLMgoKY/paid-fever.png, mmLMgoKY/paid-old-settled.png], drive: open playlist Scoreboard with approved extra space below award, selectors: {board: preview-results-board}}
    - {state: Preview Scoreboard flat, tier: structural, mockup: {file: preview-progress-design-v3}, drive: Open Preview in flat mode, selectors: {board: preview-results-board}}
    - {state: Preview Scoreboard VR, tier: structural, mockup: {file: preview-progress-design-v3}, drive: Open Preview in IWER, selectors: {board: preview-results-board}}
  real_app: {build: Local Game with pinned UI and stub API}
  human_gate: Derrick accepts Latest before closure
```

Visual anchors: flat and VR board. Dynamic score content and failure/retry are interaction checks. Preserve existing approved baseline and v3; locate reference captures and framing before comparison. Record token table, diff and composite, metric and residuals. No new visible controls.

## Diagnosis before repair · Dec 22, 2:50 PM ET

Problem: Personal should show the cover's completion regardless of ranking. Finish a song anywhere, at any difficulty, mode or score. Finish a playlist in one run.

Observed symptom: Derrick saw a checked cover but no completion on reopening and has never seen the scoreboard work. Both read-only children returned source traces, not a device reproduction.

Root cause: Preview infers completion from scores and initially selects the first song even on playlists. Empty song data then takes precedence over playlist history. Failed reads look empty. These are client defects, not proof of what happened to a particular Pro submission.

Evidence: app.js:1638 selects the first truthy ID. V3 preview.js:404 says “Finish this playlist to score.” V3 has playlist Personal, not a multi-board order. Open playlist Personal first where supported. Restore the count and dates (line 424 and preceding score) and Global self highlight (434). Preserve later titled boards, Best/Latest and Guest restrictions. Use approved loading and error copy. Distinguish disabled Friends from failure; new wording needs approval.

Failed approaches: existing post waits and invalidation avoid some stale reads but cannot recover a dropped response or correct the wrong board. No earlier repair attempted here. A rejected request is not evidence of a missing write.

Corrective action: use cs2px for completion, preserve each audience's read outcome, bound transient retries, keep successful history independent. Identify any unavailable server fields for handoff rather than inventing values.

Verification test: finish a one-map API playlist, reopen immediately and compare cover, playlist, and song. Trace matching post and reads. Repeat with empty song history, unranked finish, Guest keys, disabled Friends and transient/permanent failures. Verify no bursts or false incomplete state.

Related files/components: app.js, preview-screen-model.js, song-boards.js, global-scores.js, playlist-scores.js, api-content.js, leaderboard-run.js and shared UI preview.js.

Remaining uncertainty: raw fallback can be unranked; song lookup uses mapId or id while writes use songId. No ordinary mismatch proven. No account-specific write evidence.

## Integration checkpoint · Dec 22, 3:16 PM ET

Service 665d588 (offline draft) returns completionCount on signed Personal playlist reads and on song reads with provider and stable ID. Playlist counts exclude partial sessions. Global eligibility is separate; a saved activity need not rank. a647 reports 21/21 service tests. This is not installed proof.

Game 2272d816 and 756addc2, UI 3cdf1d0: separate unavailable, loading and empty copy; preserve known completion; show dates and own Global highlight. Friends disabled uses “Results unavailable” alone pending a decision. UI child 05f44683 completed; menu kit API validation passed. Child 15426590 prepared the IWER controls, not runtime proof. Both READMEs updated.

Combine with cs2px through 87d55415, including startup fix 5128ecff. Resolve primaryView with completionState, boardMap and Friends flags. Preserve the pending Home read sharing when integrating. Temporary combined fdd970f9 built integration-DAXPPPiO.js. Four suites passed 170/177 with the same seven existing Play, modifier, Library, Pause and navigation failures as baseline. Final whole-count guard and empty-copy model test passed separately; rebuild before final captures. Offline Guest flat run started under the shared lock. Finish/reopen, reference comparison, fresh review and Latest remain unverified.

## Initial evidence

Game src/integration/app.js:1635–1668 clears signed progress on entry, rereads independently and reduces failed reads to missing history. preview-screen-model.js:73–113 consumes score fields for completion. UI src/screens/menu/preview.js:464–486 only draws a circle for untitled or playlist boards; a titled song with no score always says No results yet. This path can misrepresent a failed request. It does not establish the cause of any specific network failure.
