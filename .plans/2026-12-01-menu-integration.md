# Menu integration branch

Status: slices1and2 COMPLETE; QA-only0.1.2 is active, with full public acceptance still pending. Approved by Derrick via Pico (Coordinator, session-43415b9f) 2026-12-01. Task Lead: menu integration Lead. Verification: `.plans/2026-11-30-aerobeat-verification-standard.md` (binding).

## CURRENT — 2026-12-02 21:00 ET

**Local MyMusic GO only; no public/staging or genuine-login GO.** Release landed6a9e007 as **78466004896aa5b2e85f691d6e5749bd26d7a7a6**. It reports full frozen unit59commands PASS/223 Node cases0skip, all source validators and actual short V4 browser PASS; actual Spark check/tuple/build/perf4PASS, Playp9524.4ms. Browser C4 pre-repair proof is preserved, not relabeled post-repair acceptance.

Parent authorized this lane's actual existing53-step MyMusic+DMCA flow at20:30 using its single Spark RPC browser and reverse5173. Verified remote784HEAD and copied the actual **dist-integration** into `.tmp/release-candidate-7846600/dist`, bundle **integration-BPSfkvfe.js**; NOT the local6a9 build. Private `.tmp/e2e-my-music-user-auth.mjs` uses canonical Pico Playwright, explicit artifact root and already-allowed USER_PASSWORD_AUTH. Removed all global Cognito configuration mutation/restoration. All original journey assertions and DMCA cleanup are byte-identical except that removed global restoration. AWS/credentials remain Pico, no secret-bearing Spark files/environment.

Two pre-UI failures are preserved, each **1/2** with owned account deleted and0libraryfiles: `.tmp/my-music-784-real-flow.log` reproduces Node socket stdin Errno6; `.tmp/my-music-784-real-flow-attempt2.log` exposes that game5mu does NOT allow password auth. Read-only metadata shows refresh+SRP, which API owner6364 confirms is the intended game baseline. No global config change. The unneeded stdin adapter was removed; secret-bearing errors remain suppressed.

Coordinator directed reuse of the API owner's sanctioned fixture helper. That owner supplied existing dev-testclient **7nrgqs49odsj1g0lf8n9h0m5rr**, password auth already allowed and both token audiences already accepted by the API. Only the private API-fixture token factory uses7nrg; copied compiled artifact contains game5mu, not7nrg. Actual hosted-login proof is unchanged and remains separate. **Attempt3 finished20:54, bash-397 exit0: main52/52 PASS.** Real upload/hash→presign→S3PUT200 without bearer→complete200, rights, playlist sharing, free Premium locks/no picks and both actual playing/audio clocks pass after natural CV calibration. Maps took476s; no truncation/injected pose. All main pages use BPSfkvfe, zero page errors. Guarded DMCA action/restore/synthetic-notice deletion and both accounts deleted/0S3 files pass.

The original localhost branch explicitly omits the published help-document predicate, so retain its **52/52 + GAP**, not a fabricated53/53 oracle. At20:56 the exact omitted predicate was exercised separately on the actual public help document: **1/1 PASS**, HTTP200/HTML/exact H1/counter heading/anchor/Pending registration, real screenshot12. Main screenshot11 shows the actual removed-song panel/no Play/Learn more. Build-bound logs, both early failures and all12 screenshots are preserved in `design/integration-goldens/runs/local-release-7846600/my-music/`. Diagnostic report remains `.tmp/my-music-private-auth-diagnosis.md`. No new SRP protocol/dependency or global auth mutation.

**All our contexts/clients closed20:56:35; browser handed back to Release**, server/tunnel untouched. Release reports the actual staged784/BPSfkvfe suite PASS21:17:163/163+8 goldens+fixed fixtures, perf24.5ms/load5713, native11N/A preserved. Exact target is `https://www.aerobeat-workouts.com/review/release/0.1.2/`. **Genuine existing-dev3 hosted login passed4/4 at21:29**, after explicit Release GO. Actual Settings→Cognito5mu/S256→real code exchange→exact returned paid menu→real adult/handle/rights/API+game developer flags passed with zero errors; no token injection or profile writes. First run1/4 is retained as a CDP response-body observer gap, not hidden. The corrected read-only browser Response.clone observer returns the unchanged real Response and exports booleans only. Durable results/screens are in `design/integration-goldens/runs/staged-release-7846600/real-menu-signin/`.

Release then found that core163 silently skips optional Friends/setup/SMS/free branches without their fixtures. At21:41 it gave this lane the exclusive native batch GO after Athlete returned. Original factories are the Friends owner's runtime `.tmp/run-friends.sh`, `run-birthday.sh`, `run-sms.sh`; the vendor helper comment is stale. An owned Friends copy changes the exact target and the explicitly approved real-free token alias only. Actual staged auth+Friends now passes44/44 on testb293a6d/build78466004, including genuine free and paid preconditions, restored paid preferences, native requests/feed/reactions and six unchanged comparisons0.19–1.41%. No daily-play/pick claim. Birthday28/28 and SMS31/31 completed21:53, giving103/103 across auth/Friends/setup/SMS and17 unchanged comparisons, worst2.34%. Legacy75 predicates remain, with one canonical initialization check added per family. Both strict legacy cleanup wrappers exited1 because each left exactly one owned rights row. Guarded measured-rights-only recovery at21:54 removed only those two rows, then independently verified all exact owned Cognito/ATH/social/activity/index/pending state absent and both delivery flags OFF. Original cleanup FAILs and recovery PASS are both preserved under `design/integration-goldens/runs/staged-release-7846600/`. All clients closed/BROWSERFREE; no current-source product or config change. Old3f2 results are not relabeled current because the widget lifecycle changed. Release owns promotion: all pre-promotion gates green by22:00 or hold; promotion/literal target/sign-in checks may finish by22:30, with0.1.1 rollback on post-publish failure. No future-menu product edits have started.

At22:04 Release reported immutable/GitHub/latest publication exit0 at exact784; literalLATEST and then literalROOT must pass before this lane's final login GO. Prepare-only helper now accepts exactly `https://www.aerobeat-workouts.com/` or `https://www.aerobeat-workouts.com/releases/0.1.2/`, requires fresh assigned Playwright RPC and clears old CDP; syntaxPASS, no browser/AWS action during preparation. Reuse the unchanged genuine5mu/Response.clone four-check runner on each literal target, with separate final-root/final-immutable evidence. Staged4/4 is not relabeled. **CANCELLED before execution at22:18:** Release reported actual literalROOT425 failure `ERR_CONNECTION_CLOSED` on `/assets/vorbis-encoder-Cs_lOC7l.js` (webcam7 zero-errors assertion). Cause is unconfirmed transport, not an asserted source bug. Coordinator's any-post-publish-failure rule triggered immediate0.1.1 rollback426, owned and verified by Release; immutable0.1.2 is retained. Final root+immutable login8 was NOT run: no browser, credentials retrieval or new helper started. Keep the prepared helper only; no retries or changes/connection without a new explicit assignment. Staged4/4 is not root/immutable acceptance. Release owns original failure capture, rollback verification, cleanup and hardware return22:30.

Bounded read-only triage22:21 found the exact encoder asset in the copied784 dist:1234bytes, SHA256 `cc0582252e372737f0705a07edf19f296347eca627b92772c536f155f92feafb`. One immutable HEAD returnedHTTP2 200/text/javascript/1234bytes, no-cache, CloudFrontMISS; it is not a browser GET, server-body hash check or original-root reproduction. No root HEAD during rollback, no retry/new dataset/source fix. Cause remains unknown. Suggested next06 check: existing425 request timing versus navigation/disposal, then original mandatory literalROOT gate unchanged on fresh explicit GO with request/network details; no suppression or diagnostic-pass promotion. Failure and rollback stay binding.

Coordinator confirmed the next priorities: final release login first (now cancelled before execution); separate narrow boxing review entry9be4 for Dec3 morning second; future0.1.3 preview Issue chooserzffk.8 on the new kit after0.1.2 ships third. See `.plans/2026-12-03-boxing-review-entry.md` and the Round5 plan. Only plans/contracts changed; no frozen candidate or future product mutation.

P1 `aerobeat-web-assembly-kpb9` now has measured current-root and isolated integration evidence; the exact historical human tuple remains unknown. Parent VR Leadc19 retains ownership. The approved package-worker correction moves generated export/import/persistence off the XR render thread without skipping validation. On the same local a49512a package tuple, native XR maximum across song end→next readiness drops from3200.8ms to1695.3ms; next ready is3.39s earlier. The remaining adaptive task still exceeds 250 ms, so kpb9 is NOT closed. A further natural daily pair (December 3, 155→849a) improves native XR maximum 4215.8→2555.2 ms and readiness by 4.84 s; remaining pre-decode work also stalls. Follow-up content SDK candidate273bd95 (explicit SDK scope now authorized by Coordinator43415, superseding the queued hold; exact repin prepared for Integration) yields between unchanged validation checks: current adaptive XR maximum1933.1→378.9 ms (later internal255.2 ms), with2.72 s extra adaptive wall time on CPU-emulated SwiftShader; stable existing reduced-motion before/after captures0.00%/0.00% pass. Full2315.5 ms pre-decode gap remains, so Integration owns the SDK repin decision and the ticket stays open. Source tests243/243 and before/after captures0.01%/0.86% pass; no public change or hardware claim. Commands, exact tuple, retained traces and residual gap are in `.plans/2026-12-03-kpb9-transition-profile.md`. This is a0.1.3 integration handoff, not installed/public acceptance. Local-built MyMusic evidence and all release/rollback boundaries remain unchanged.

### Actual MyMusic source blocker repaired —20:20

The existing provenance guard rejected MyMusic's direct digest implementation and stale primitive comment, not a wrong hash value. Isolated **6a9e007ef802f1ee650bd6153e43385215c3bd10** imports/re-exports the existing pinned shared hash; only `src/integration/my-music.js` and its existing test changed. Both pre-fix blobs match Release baselineb139b23. No wrapper, pin/package/gate/script change or frozen Release mutation. Source/kit tests **25/25 PASS**, syntax/JSDoc PASS; parent reviewed the diff and independently passed the exact existing source predicate/shared-binding check. Known empty/abc/padded-view hashes, exact PUT view/hash/size, rights and API semantics are covered. Actual local canonical build PASS: **integration-C6vfDup0.js**, source6a9e007; log `.tmp/my-music-shared-hash-build.log`. This is local-built, not frozen/installed acceptance. Diagnosis was completed before edits in `.tmp/my-music-hash-diagnosis.md`.

Historical handoff supplied the original53-step command. **Do not run that original setup now: it mutates global Cognito settings.** Follow-up **fo38.2** tracks the minimal durable runner correction after this private-only QA. The current authorized Pico invocation is `AWS_PROFILE=aerobeat AEROBEAT_MUSIC_DMCA=1 AEROBEAT_MUSIC_DIST="$PWD/.tmp/release-candidate-7846600/dist" AEROBEAT_BROWSER_WS="$ASSIGNED_PLAYWRIGHT_WS" flock "$HOME/.dsh/projects/aerobeat/.browser.lock" node .tmp/e2e-my-music-user-auth.mjs`. It serves the exact copied artifact at5173, reverse-forwarded to the assigned Spark with the existing full held-pose Y4M. This runner needs **Playwright protocol, not CDP**. AWS/account setup stays Pico. Release owns final acceptance/rsqu; source bug **fo38.1** is closed after the isolated source-fix/build handoff, not installed acceptance.

**The final green Round5 design is now consumed; kit contract and0.1.2 shipment still gate production edits.** Exact source810b438a658032a76ecb5c4f4aae176bb31f3aec/CCDN, docs registrationc93d58d; author reports actual public756/0, all72 flat/IWER checks and affected framing/chip checks passing. These are design-review results, not production passes. Native Canvas structural revision1, flat1600×1000/IWER1280×800 and canonical SHOTS inventory are registered in `.plans/2026-12-02-round5-real-menu.md`; intake **zffk.2** is active. Themes has supplied source/API55eaaf5 (contracts5b6e536, Aquaad53b0e), but actual Aqua/neutral boundary capture and Aero checks remain pending; this is not kit visual PASS or production-swap clearance. Confirmed0.1.3/0.1.4 cutlines and prior privacy/reader feature ordering remain unchanged. No future-menu ports. Our QA clients/server/jobs are settled; shared browser/tunnel remain Release-owned.

### Prior phaseA transport stop — 19:25 (historical)

Spark's Git shim overwrote nine fixtures' transport; corrected fixtures passed9/9. The frozen validator then stopped on Aqua-theme ls-remote because GitHub HTTPS authentication was absent. Coordinator owned the credential-transport question; no product failure, gate waiver or secret copy was inferred. Later capture/no-update checks above supersede this as the current waiting condition.

### Previous dependency checkpoint — 18:21 (historical)

**The rebuilt0.1.2 candidate0833ef4 passes the functional theme/auth checks, with live Friends targets after both replacements and zero page errors.** Overall integration is162/163: the sole failure is the Aero Home image at5.27%, because the old reference lacked the restored Friends card. Parent viewed both1280×720 images. Candidate-only7803400 is carried asfb7ee8f, with no runtime change. Coordinator approved recording that candidate, not Derrick's design acceptance. Keep the original162/163 failure; the unchanged5% comparison and human acceptance are not waived. The native golden row is pending, not passed against the replacement image.

Read-only dependency check18:18: Release's own18:17 plan still says not release-green; Spark remains occupied on0833ef4. At18:12,13/18 gates completed: ten pass, three fail. Derrick17:54 approved the frozen-release ancestry correction; Release's local159126d includes that strict-default-preserving change plus approved consumed-rest-pose/fixed-song-phase runner corrections. Its follow-up script is prepared, NOT launched; first the current run must finish and its original failures be preserved. New candidate captures remain distinct from independent comparisons and Derrick's visual acceptance. No such gate/runner patch has been applied in this lane, and no extra browser is permitted. Remaining Release gates and explicit publication request are still outstanding;0.1.2 has not shipped.

**Friends privacy is also queued for0.1.3 after0.1.2 ships**, not merged now: friends-ui5723980/product11d1a46, tests/candidates165c6f6; queue Bead **aerobeat-web-assembly-693c**. The owner reports local34/34,37 focused tests and a real build, with four strict unmasked1280×720 candidate comparisons0.00%. It adds immediate on/off, five sharing categories/searchability, adult defaults/teen locks and the correct Home destination; no backend change. This is not installed privacy acceptance or human-approved design. Friends Lead retains the public friends-privacy journey after publication and must receive the exact published build/target. Fixtures were cleaned and delivery flags remain OFF. Its captures remain in `aerobeat-web-assembly-friends-ui/.tmp/integration-e2e/local-20261202-223539/`. Until that actual proof, the existing privacy row stays pending and notes still say “friend privacy controls coming”. DMCA remains separately queued astme9 for the same future consolidation.

The public review remains3f2cd84; fixed review publication waits for Release's completed run and explicit request. Native current-build progress is still1/16, with all16 required rows retained; new local0833 evidence is not relabeled as installed public evidence. No parent browser, server, worker or managed job is active.

### Prior handoff — 17:32 (historical, before the corrected functional result)

**A real product lifetime bug is repaired and rebuilt; actual affected QA is still pending.** Genuine dev3 onboarding is now completed through the UI, with paid/adult/handle/rights and API+game devMode retained. The following settings/auth run passed39/40 but logged five null-addChild errors while replacing themes. The shared Friends kit still referenced the destroyed menu/app. Source fix **b530231** retires old overlays, rebinds the same cached host to the replacement menu, and invalidates pending preview reads. It does not suppress errors, disable Friends, change consent/tier/devMode, or alter theme/scene policy. Parent reviewed the three product modules and reran62/62 relevant units, including four focused regressions; syntax/JSDoc/diff checks pass. Canonical actual review build passes with `integration-C3dCGo3j.js`, built atb530231 and **not published**. Test-only **af9dbd8** adds real Friends Home target checks after both replacements, so suppressing the feature cannot pass. Coordinator17:29 explicitly confirms this real QA bugfix belongs in0.1.2: Release has taken it into candidate0833ef4 and its full gate run is in progress. Require zero page errors and live Friends targets. Publish the fixed review build only after that run and only if Release asks. Historical39/40 remains failed; source tests and a build are not actual UI acceptance. Full diagnosis is retained in `.tmp/theme-kit-lifecycle-diagnosis.md`; original affected log/metrics are under the project's `.tmp/owned-dev3-qa-20261202/affected/`.

Release separately reports corrected actual API12/12 and API-song4/4 after carrying the runner repairs; this is not a claim that audio advanced9.4seconds. Its performance rerun remains44.1ms, with sequential0.1.1/0.1.0 comparison in progress. Packaging-only **caba7e6**, excluding review `evidence/` from npm, is carried as **d79af96**; Release's unchanged exact package gate passes386 files. No package validation gate was relaxed.

**Queued for0.1.3 only, after0.1.2 ships:** Coordinator17:28 assigns the next consolidation the DMCA whole-notice reader: game `dmca-notice-reader` tip4c92bc8/product7056ab3 and isolated API `dmca-notice-id` d35e2a5. Queue Bead **aerobeat-web-assembly-tme9**; no cherry-pick, backend merge/deploy or publication now. Source/local-built proof is13/13 frontend units,228/228 API tests, and genuine four-page flat12/12 plus IWER VR12/12 with five unchanged comparisons0.12–2.18%; not installed0.1.3 or human-approved new pager goldens. Existing stored messages are not backfilled. Intake plan read: `.wt-dmca-reader/.plans/2026-12-02-dmca-notice-reader.md`; source artifacts remain that worktree's `evidence/dmca-notice-reader/`. At the next approved consolidation, integrate frontend and coordinate the owning API lane, use normal publication, then DMCA Lead owns public proof. This future-only restriction does NOT defer the separate b530231 real0.1.2 QA bugfix.

**Earlier runner/fixture failures were handled separately, without inferring actual passes from source corrections.** Candidatec827141 logged integration135/137 (settings/theme target hidden; auth Library hidden), API11/12 (guest fallback imported its actual map but `started:false`), and all seven goldens passed0.46–2.30%. Two ordinary workers diagnosed the independent cases without starting a browser. Test-only **502eb8a** replaces the API runner's impossible old `body.playing` oracle with the existing hosted+committed Play contract; genuine403/source/no-activity assertions remain. Its9/9 units, syntax and JSDoc passed. Diagnostic-only **8c89cef** adds safe setup booleans when a menu target is missing; its27 relevant units, syntax and JSDoc passed. Those runner corrections changed no product source. The settings/auth path loads paid tier data before mandatory setup hides the menu. Release's17:01 actual dev3 snapshot now confirms the birthday branch: signed-in/paid, API+game devMode true, ageRequired+birthdayOpen true, unsaved January2001, and music200 with rights absent. Friends.me rejects 'age is required first', so handle presence is UNKNOWN before age save, not absent. Release stopped without mutation. The agreed normal flow is genuine January2000 age confirmation, then immediate reload/reapply of the same memory-only token before reading the now-accessible real profile; preserve any existing handle. Any post-age profile failure must still stop, not become an assumed missing handle. The local setup guide reflects this expected age-first ordering; no product gate or fixture flag is bypassed. Release subsequently carried the runner repairs and performed genuine onboarding. Corrected API results and the newly exposed settings/auth product failure are reported above; historical failures remain preserved.

**API-song later reported2/4 on the still-unpatched candidate.** The same shared start predicate is covered by502eb8a, but its independent activity guard still expected only one post. Test-only **154aa6f** now requires exactly two authenticated playlist events in order: one start, one completed partial finish for the same playlist. It still rejects song events, duplicates and extras; it does not suppress product activity. This matches the observed log and documented Activityv3 source. Existing API-content tests9/9, syntax, JSDoc and diff checks pass. Release explicitly approved and carried this bounded assertion correction; it now reports the genuine corrected case4/4. The earlier2/4 failure remains preserved, not rewritten. Detailed pre-repair diagnosis is below.

Release approved genuine setup of its owned synthetic dev3. Before any action it must read real setup flags and preserve tier/API+game devMode. Only a genuinely missing birthday gets January2000 through actual steppers and confirmation; retain an existing handle, or choose the first live suggestion only if missing; accept rights explicitly only when missing and shown. Never change completed fields, fake prior consent, write setup flags, or call rights PUT directly. Initial age confirmation may show suggestions even with a retained handle: refresh/reapply the same memory-only token through the normal hook rather than replace it. The exact read-only snapshot and branch actions are in `.tmp/owned-dev3-setup-runbook.md`; no setup action has been executed by this Lead. Do not use friends-setup on dev3 because that test deliberately edits its new fixture's birthday.

**A test-only Release QA portability fix is verified.** The existing renderer adversary now restores its saved starting commit instead of assuming main points to it. Exact baseline failure reproduced; patched detached445e1d1 with stale mainc0a94f3 and aligned-main control both pass, including all existing dirty/wrong-commit guards. Syntax/JSDoc pass. That fixture-only change left the real validator and runtime untouched and required no publication. Release carried it after its original run. The later product lifetime repair above is separate and does require rebuilt UI QA. Detailed diagnosis and results follow below.

**Final runtime3f2cd84 is public, including approved SMS Terms/Privacy links.** Friends delivered Coordinator-approved15:33 delta f03e5b6 and candidates79a3d48; these merged as4a5530d and3f2cd84. The two controls open exact live policy pages without changing consent or submitting SMS. Consent text, adult eligibility, disabled sender, and genuine confirmation boundaries are unchanged. Parent inspected the actual unchecked candidate: copy and controls are clear and separate. Canonical `bash scripts/build-integration-review.sh` passed; source checks comprise81 integration tests plus5 developer-overlay tests, all86 passing, and JSDoc passed. The public bundle is **integration-B1XsFaTu.js**. Publisher confirmed HTTP200/exact supplied artifact/no rebuild at16:00. Release has the final source for a QA-only0.1.2 update.

**The affected public SMS journey is green on3f2cd84:30/30.** Actual setup/birthday/rights also passed27/27. Both real policy popups opened exact URLs without changing consent or making a request. Sending remained `sent:false`, with no confirm bypass. SMS's three states differ0.00%, Account0.10%, and setup's seven states0–1.68%, all strict/unmasked. Parent read both full logs and viewed the actual SMS and checked-rights captures. Complete logs/screens/diffs/metrics are preserved under `design/integration-goldens/runs/public-3f2cd84/{sms-consent,friends-setup}/`. Friends stopped its browser/tunnel and released Spark-a at16:05; Release was notified that its approved QA can proceed without that overlap.

**Bounded current-public Friends social UI now passes18/18.** A real API request is accepted/reacted to through the UI; real seeded activity, Home card, code keypad and playlist bests work. Five full-size strict comparisons are0.31–1.50%; the existing160x90 progress crop is1.41%. Parent read the actual log and viewed the feed capture. The wrapper first exited1 for cleanup allowlist omissions (rights/ref#peer), not a failed UI oracle; the separate cleanup-only recovery verifies all owned partitions/indexes/counters absent. Preserve both records under `design/integration-goldens/runs/public-3f2cd84/friends-social/`; do not rewrite the wrapper failure. Owned Spark-c was stopped/cleaned/returned16:29.

**Friend privacy controls coming.** This journey tests Privacy navigation only; sharing controls are absent. The owner reports Coordinator16:26 defers those controls from QA-only0.1.2, with followupda54-e3y required before public Friends or any email enable. The conservative combined Friends row stays pending; full sharing is not passed or waived. The live tracker belongs to this Task Lead session4672642e-3b18-4eaa-b364-1df9269fb221, currentBuild `menu-integration@3f2cd84`, latestrevision132858, row keys `sms-explicit-consent` and `friends-onboarding-birthday` for these results. All16 required rows remain. Release owns current-tuple QA and the developer panel. SMS/setup evidence is committed ina291990. Older963ad1d core121/121, MyMusic53/53, research/account hook and DMCA14/14+one skip/audio are preserved prior-build evidence, not relabeled. DMCA audio evidence is ina68a24c.

Parent has no active browser, tunnel, worker or managed job; the lifecycle worker is complete. All owned Spark cleanup completed and was verified. Next is Release's sequential rebuilt settings/auth QA with live Friends Home/preview, developer-panel proof, and remaining exact-candidate gates. Preserve failed and corrected evidence separately; update acceptance only for the actual matching build. No extra parent browser or publication is started. Sending stays disabled; no carrier-readiness or final freeze claim is made.

## 16:51 — API-song runner diagnosis before repair

- **Exact observed failure:** Actual candidate log `integration-api-song.log` has2/4 checks passing. At line3, the entitled API package is downloaded/selected with real audio but started=false after240s. At line4, the activity assertion rejects two playlist events: one start, one completed=true/partial=true finish with zero points and243seconds.
- **Expected behavior:** A committed hosted Play session is recognized. Stopping it records one authenticated playlist start and one authenticated partial finish for the same playlist, with no duplicate or song event from this calibration-only case.
- **Execution path:** API-song line133 and guest403 line157 both call the shared playing helper already repaired in502eb8a. After API-song clicks Back, app.backToMenu calls playlistFinished at388; api-content.js298–308 explicitly defines Activityv3 as a second playlist_play on finish. The runner's line146 still incorrectly requires exactly one activity.
- **Root cause:** Two separate obsolete test assumptions: the old DOM playing class and the pre-Activityv3 event count. The actual two logged events match the documented current lifecycle. This is not evidence of a product duplicate-post defect.
- **Alternatives:** A real hosted startup failure remains possible because the old log lacks session flags; the actual rerun distinguishes it. A failed API import is contradicted by200, selected AEROPKG1 collection and audio. A duplicate event is contradicted by distinct start/partial-finish shapes and their source call sites.
- **Previous fix:** 502eb8a correctly covers both callers but changes only the shared start predicate. It does not repair the independent activity assertion. Release has not applied these patches to its running candidate yet.
- **Unknowns:** The patched candidate's actual committed-session result and exact lifecycle timing require the genuine focused API-song rerun. Source checks cannot establish that result.
- **Minimal reproduction:** Run the existing entitled API-song case, stop with Back, and inspect the existing two-event activity capture. No new browser or parallel runner is needed.
- **Proposed verification:** Preserve the exact failed log; run the existing serializer source tests, syntax and JSDoc, then Release reruns API-song after its active QA ends. Require two authenticated events in order: start then partial finish, same playlist; any extra or song event still fails.
- **Recommended repair:** Change only the test assertion/comment to the documented Activityv3 lifecycle. No product change, event suppression, import workaround, fake activity, or acceptance waiver.

Debugging record: Problem—API-song test uses an obsolete lifecycle count. Observed symptom—2/4, including rejected valid start+partial finish. Root cause—length1 predates Activityv3. Evidence—actual six-line log, app388 and api-content298–308. Failed approaches—shared502eb8a does not touch activity assertion. Corrective action—exact authenticated start/partial finish for the same playlist. Verification—existing source tests followed by Release's actual API-song case. Related components—e2e-integration-api.mjs; unchanged app/api-content. Remaining uncertainty—actual patched startup still pending.

## 16:24 — Observed test-fixture portability failure

- **Exact failure:** Release QA and the parent's isolated reproduction fail `dirty renderer authority did not fail closed with "Release dependency worktree is dirty for renderer gameplay source"`; the underlying assertion is instead `renderer source commit drifted`, actualc0a94f3 versus expected445e1d1. Baseline exits1.
- **Expected behavior:** The existing adversary must independently verify acceptance of clean/protected-ledger source, rejection of the wrong commit, and rejection of other dirt at the correct commit. No guard is waived.
- **Execution path:** `test-sync-gameplay-assets-provenance.js` clones a renderer at detached445e1d1; clean and protected-ledger checks pass; it checks out `HEAD^` for the wrong-commit check, then hard-codes `checkout main` before adding the dirty probe. In this valid QA topology, main is olderc0a94f3. `sync-gameplay-assets.js:45` therefore rejects the commit before its dirty-worktree guard at47.
- **Root cause:** The disposable fixture assumes the branch named main is its starting pinned commit. The parent's exact reproduction confirms this causal chain using owned temporary clones; no real sibling or active QA clone was changed.
- **Alternatives:** An asset/product regression is contradicted by the initial clean pass. A broken dirty guard is not demonstrated because it is never reached. A bad release pin is contradicted by the exact clean445e1d1 pass.
- **Previous approaches:** No source fix existed. Release's isolated localmain alignment is a valid environment precondition correction, but does not remove the fixture's branch-name assumption.
- **Verification results16:25:** The unmodified fixture reproduced the exact reported failure (exit1) with detached445e1d1/mainc0a94f3. The minimal saved-HEAD patch then passed the entire existing adversary with stale main and with main aligned to445e1d1. Clean/protected-ledger acceptance and wrong-commit/dirty rejection all remain active. Node syntax and JSDoc checks passed. Release's full independent unit gate remains its own lane.
- **Minimal reproduction:** In an owned sibling layout, detach the renderer at445e1d1, retain main atc0a94f3, link the assembly's renderer dependency to that sibling, then run the existing adversary. This is the actual topology reproduced, not a simulated validator.
- **Verification:** Run the unchanged existing adversary with the minimal patch under both stale-main and aligned-main conditions. Both wrong-commit and dirty-worktree checks must still pass. Syntax and JSDoc checks also apply; no browser rerun or runtime publication is relevant.
- **Recommended fix:** Save the fixture's exact starting HEAD after its initial clean check; return detached to that commit, rather than main, before the dirty probe. Only the test fixture changes; the real validator stays byte-for-byte unchanged.

Debugging record: Problem—nonportable fixture restore. Observed symptom—wrong-commit guard preempts dirty guard. Root cause—hard-coded main. Evidence—Release report plus exact owned-clone baseline exit1. Failed approaches—no prior source fix; main realignment only corrects the environment. Corrective action—restore saved starting commit. Verification test—existing adversary, stale-main and aligned-main. Related files—test-sync-gameplay-assets-provenance.js; unchanged sync-gameplay-assets.js. Remaining uncertainty—Release's full gate is pending; both targeted layouts pass. Owned validation clones were used only locally, and the validator/product source is unchanged.

## Previous checkpoint — 2026-12-02 15:55 ET

**DMCA's actual public audio follow-up now passes14/14, with one unchanged-daily skip.** Genuine held-T-pose webcam/CV calibration reaches gameplay and audio `playing`; the audio clock advances0.235→3.349 seconds. This supersedes the earlier calibration-only failed check, which remains preserved as historical evidence. The new17-line log and actual screenshot are in `design/integration-goldens/runs/public-963ad1d/dmca/published-audio.log` and `dmca-replacement-playing.png`. Parent read the log and viewed the screenshot. Test-only4618d1e was cherry-picked as3cf3eac: real-origin camera permission and strict audio-clock assertion. No runtime/source pin changed. The new rehearsal29/29 was fully cleaned; DMCA's separately owned browser/SSH stopped and Center released at15:52.

The live tracker has **13/16 installed passes**, revision103761/current963ad1d. Only Friends/onboarding/birthday, SMS, and the public developer-panel row remain pending. Core121/121, research and MyMusic53/53 stay green. Release is preparing a QA-only candidate at16:00 with outstanding rows explicit; no freeze/publication approval is implied. Parent has no active jobs/workers. Next: preserve this completed audio evidence, send the exact evidence-only branch tip, and collect the remaining owner/Release checks. No product edit or parent browser session is planned.

## Previous checkpoint — 2026-12-02 15:44 ET

**Spark cleanup is complete.** DMCA disconnected at15:41. Parent gracefully stopped only the verified owned browser server PID3724593, collected SSH/tunnel job bash-157 with exit0, and independently verified the PID was gone and localhost9237 refused connections. Center received completion at15:42. The15:50 cleanup reminder was removed. Copied public runtimes/camera/launcher remain only under `~/aerobeat-menu-int`; no credentials were copied. Do not reconnect to the old browser address.

**DMCA removal/inbox/help now passes on public963ad1d.** Fixture flat13/13+1skip, VR7/7; five screenshot comparisons0.13–2.18%. Actual API removal/card/replacementGET200 plus hosted session start, inboxPOST200/unread1→0 and help200/H1 passed. Replacement stayed calibrating without a held T-pose; audible playback is NOT claimed. Owner is arranging that follow-up with MyMusic per Coordinator. Rehearsal29/29 restored/cleaned its owned accounts/playlists/calendar days and removed the token. Evidence paths and test-only onboarding/remote-browser changes are due from the DMCA owner.

The acceptance tracker (owning session `session-4672642e-3b18-4eaa-b364-1df9269fb221`) is **12/16 installed**, revision101537, current963ad1d. Pending rows: `friends-onboarding-birthday`, `sms-explicit-consent`, `developer-overlay-account-hook`. The existing real DMCA check failed step2e (12pass/1fail/1skip), so its required playback criterion is now explicit as `dmca-replacement-playback`; this records an observed failed check and Coordinator-requested follow-up, not a new speculative gate. The full DMCA checker is not green. DMCA has its own newly approved Spark-c CPU window until16:30 and is arranging genuine held-pose calibration with MyMusic.

Source/runtime is unchanged; public core121/121, actual account hook, research and MyMusic53/53 remain green. DMCA screenshots/logs are preserved in **a2bd826**, with stricter test-only harness **e48860e**. MyMusic's eleven actual final captures and disclosed unapproved-mock comparison are integrated as **67281ff**; the final53/53 log is now committed beside the core evidence. Both runner syntax checks and JSDoc gate passed. No numeric parity/design-approval claim is made for MyMusic.

Release will prepare a **QA-only0.1.2 candidate at16:00**, keeping the four outstanding rows explicit; this is not an all-green freeze or publication approval. Release has product963ad1d and evidence/test branch a2bd826, with later evidence-only changes to be appended. No further product edits or parent browser sessions are planned. Next: collect Friends/SMS results and DMCA playback follow-up, and append the exact final branch tip to Release. There are no active parent jobs or ordinary workers.

## Previous checkpoint — 2026-12-02 15:36 ET

**Public build 963ad1d is core-green.** All 121 checks across eleven journeys pass. The actual API flag enables developer mode for free/paid test accounts, and clearing the account disables it. Seven core screenshot comparisons differ by 0.47–2.44%; these remain candidates pending Derrick approval. Evidence is committed in **93e9e53**, under `design/integration-goldens/runs/public-963ad1d/`. Job bash-213 finished and was collected. The older full signed-in auth journey encountered genuine unfinished birthday setup; it is not declared green and no setup gate was bypassed.

**My Music also passes on the final public build: 53/53.** Paid, free-friend and copyright pages each logged integration-DFFb80pa.js. Audio advanced from 0.21→3.38 seconds for the owner and 0.29→3.39 seconds for the free friend. Removal, help and guarded cleanup passed. Test-only fix a746531 was cherry-picked as **f508bde**: hosted readiness and per-page bundle diagnostics, with no runtime rebuild. Eleven candidate artifacts are still due from the owner.

The live acceptance tracker has **11/15 installed passes**, revision93934, build `menu-integration@963ad1d`. Pending rows: Friends/onboarding/birthday, SMS, DMCA, and developer-panel behavior. Existing panel proof is **25/25 built-local** on assembly832ecf6, renderer445e1d1/content471902d. Its DOM/VR behavior and score neutrality passed. The developer-panel implementation (`src/index.js`, `src/athlete-dev-overlay.js`, `src/athlete-score.js`) is byte-identical between832ecf6 and963ad1d; this does not turn the old local panel check into a public VR check. Current public account-hook proof is separate. Coordinator and Release have the exact core-green source and outstanding feature gaps. No further product edits are planned.

**The browser belongs to the DMCA check until15:45.** Center approved sequential use of the existing Spark-c browser; it was released at15:28 to session-8f8f563e-547b-49b1-ab48-49ff357f5109. Do not connect concurrently. Their older runner encountered birthday setup; genuine UI keys/helpers were supplied (age-continue → age-confirm → handle-0 if needed → rights-checkbox → rights-continue). No bypass. Parent still owns browser/tunnel **bash-157** and must stop its remote PID/server and SSH after DMCA, **by16:00**, then report completion to Center. Reminder15:50 is active. Next: collect feature proofs, update the tracker, finish the Release handoff, then clean up.

## Previous checkpoint — 2026-12-02 15:24 ET
- **Final follow-up source963ad1d CONFIRMED PUBLIC15:22**, exact bundleintegration-DFFb80pa.js; bsgen script only/no rebuild. SMS commits6c489e4+13835bf merged cleanly after owner actual local27/27+strict0–0.01% golden proof. Parent merged units **85/85** + JSDoc/imports/components/docsPASS. Sender remainsOFF; no carrier-readiness claim. Branch latest **76f8aeb**, evidence-only after source. No more product changes planned.
- **Public b058771 core121/121PASS**,7goldens0.34–2.43%, preserved `design/integration-goldens/runs/public-b058771/` in76f8aeb. Genuine account hook **PASS210**: free+paid /me.devMode=true→game.devMode=true, setApiToken(null)→signedInfalse/game.devModefalse; no onboarding bypass. Full old auth journey204 instead properly hit unfinished birthday setup (actual screenshot verified);7/8 not green, fixture precondition rather than Library defect. Credentials onlyPico memory. Safe helper `.tmp/run-signed-auth.mjs` (--dev-hook), no tokens/logged passwords.
- **Final public core+devhook currently bash-213**, started15:22:30, logs `.tmp/public-963ad1d-core.log` and `.tmp/public-963ad1d-devhook.log`. Same shared Spark-c browser; collect actual result (~15:29), then explicit release to DMCA Lead for remainder of15:25–15:45 window. Browser/tunnelbash-157 remains alive; keep it until DMCA done, stop/report Center by16. Other completed204,210 jobs collected. All feature Leads notified final963ad1d. Friends combinedpublic SMS/birthday/rights now scheduled in own spark-a slot ending15:45; MyMusic public pending; DMCA runner adding remote-connect seam, waiting release. Athlete Lead told parent real hook proof passed, no duplicate credential debugging.
- Acceptance tracker **15required rows/currentmenu-integration@963ad1d**, revision88747; **research-timingPASS** using genuine b058 runtime602-event/audio plus final963 unchanged deployed-data check15:22 (same SHA256fa7e4906089af43d6be9a4c6e52b74d6cb01cadc31afdfea6acc290494da369b). No unaffected replay repeat. Other final rows pending currentcore/feature reports. `real-content` expected intentionally updated from old Silver Songs to current December Kickoff; row invalid until final actual test result entered. Do not copy old historical evidence as current. Goldens still candidates pending Derrick approval.

## Previous checkpoint — 2026-12-02 15:06 ET
- **Source b058771**, product2fc0b8f; Coordinator approved latest main/dev overlay, merged43c7554 (main d1ee1c9), strict game.setDevMode(auth.athlete?.devMode===true) hook, false on guest/signout. Renderer snapshot445e1d1, content471902d. MyMusic stronger harnessab5ff4c cherry-pickeddbc67ce. Units **83/83**, JSDoc/imports/components/docs PASS; baseline fixture any corrected with concrete AeroGame type inb058771 (test-only, no bundle behavior change). Shared sibling checkout untouched; check:console still depends on live sibling provenance and is not claimed green.
- **Actual built Spark test2fc0b8f PASS121/121**,11journeys home/flat-play/flat-test/controls/library/advance/vr/webcam/settings-theme/touch/auth. Real guest auth tested; free/paid token cases SKIPPED (not a complete signed-in acceptance claim). Local core earlier57/59 caught stale Library test (new MyMusic non-premium row, fixed) and intentional hosted-world golden change. Focused rerun31/31; new candidate reviewed visually, NOT Derrick-approved. Subsequent replay **7/7goldens0–2.47%**, hosted game0%. Evidence `design/integration-goldens/runs/local-2fc0b8f/`, actual screenshots+log. Original game-world drift93.62% explicitly recorded, not hidden.
- **PUBLIC b058771 confirmed15:09**, publisher bsgen ran ONLY publish-integration.sh (exit0/no rebuild), HTTP200 bundleintegration-CJ4n5EMd.js. Current evidence checkpoint **4a36ee1 pushed**, clean. Friends/MyMusic/DMCA/research/athlete all notified exact live pin and external URL. Parent public core running **bash-194**, log `.tmp/public-b058771-core.log`; collect before another browser run. Earlier credential helper runbash-193 failed setup (/dev/stdin AWS CLI socket issue), collected; helper `.tmp/run-signed-auth.mjs` now fixed to use in-memory CLI JSON and suppress credential-bearing errors, NOT rerun yet. After core, run actual signed auth on public URL with this helper and WS environment; keep credentials/tokens only Pico memory. Release notified on track before16; no release-side action requested.
- **SMS6c489e4 deferred**: arrived just after current VR/webcam run started; Coordinator says quick follow-up publish, don't delay first review. Friends actual Spark QA underway, await green and inspect isolated diff before follow-up merge.
- Managed browser/tunnel **bash-157** remains healthy (own Spark-c, ws localhost9237/9710b31ab0d8327b1ae5340397974bae, reverse5173). All diagnostic/test jobs collected:156,158,175,177,181,183. Stop own browser via remote ~/aerobeat-menu-int/browser.pid and SSH by16; reminder schedule16 at15:50. Keep credentials Pico; athlete Lead can run public devMode enable/clear proof after confirmed pin. Credential-loading example ONLY first6–11 lines vendor-aws/ops/e2e-rating-capture.sh, never execute whole script (it mutates captures); no secret values in chat/disk/Spark.
- Acceptance tracker belongs this session, fo38, **14required rows**, configured **menu-integration@b058771**; old evidence stale, currently0/14 pending actual public proof. Row keys cover base/core + friends-onboarding-birthday, my-music-upload-share, dmca-removal-help, research-timing, developer-overlay-account-hook. Do not claim historical passes as current.
- Center explicitly approved **DMCA Lead same existing Spark-c browser15:25–15:45**, sequential one user. Exact session-8f8f563e-547b-49b1-ab48-49ff357f5109 notified but must receive explicit parent release after core+signedauth and not before15:25; parent remains cleanup owner by16. DMCA needs own Pico runner chromium.connect seam; no browser relaunch/GPU. Keep own SSH/browserbash-157 alive for that window.

## Earlier checkpoint — 2026-12-02 14:11 ET
- Release/Coordinator confirmed branch free to advance; 0.1.1 immutable, 0.1.2 target22:00. New integration Bead **fo38**.
- **753029d pushed**: main efe55f5 + Friends3803ece + DMCA bbedb83 + research b101179. Integration units **53/53**. Package conflicts resolved additively, retaining integration dependencies/tests plus main theme-kit test and new Friends/DMCA tests. No merged build/browser proof yet.
- Hosted coder **93922ce6-8ce4-436d-9d42-73ddde6bf6d0 finished**; parent reviewed and pushed **4981efa** (only app.js/E2E/integration.html). Flat uses direct playInHosted; prepared API/library selections hosted too. Single automatic finish uses hosted-end; Menu explicitly records stop once. Menu canvas stays visible, game DOM world hidden, HUD retained. Parent syntax and integration units53/53. Child source checks35/35, imports/components/docs pass; broad check baseline undocumented-any fixture and renderer provenance drift remain. NO browser acceptance yet. MyMusic notified to include4981efa.
- **MyMusic merged/pushed in 2d05fac**, source head662b9c4597e262823da9fe6716cbea6b5c3cd898 includes hosted4981efa. Parent integration units **78/78**. Hooks preserve close(destination), DMCA and auth; private audio gets authorized signed URL then separate token-free S3 fetch (avoid tainted redirect Origin); upload-provider songs spend no picks. Source build reported by feature Lead, parent real merged build/browser proof still pending. Native acceptance tracker reconfigured for fo38/current2d05fac; old build evidence counts stale (0 passes), Friends row pending. Parent must add other feature rows as evidence arrives.
- Spark Center allocation: **spark-c CPU-only14:30–16:00ET**. Own ~/aerobeat-menu-int; setsid, headless --disable-gpu, localhost/tailnet browser bind. Leave foreign GPU jobs/dirs untouched. Chromium1234 can be copied from spark-a ~/aerobeat-release/.cache/ms-playwright. Center says message is allocation; Sparks not in hardware_claims. Keep credentials on Pico using remote browser (MyMusic recipe requested). Send Center [complete] by16:00: chip/session-0c20067c-e726-47ae-b07c-ffe81bedf425.
- 14:37: Coordinator approved short Pico Vite build (2.65s PASS), rendering stays Spark. Owned Spark-c browser provisioned with Node22.23.5/Chromium1234 copied from release runtime; launcher `.tmp/launch-spark-menu.cjs` copied to ~/aerobeat-menu-int, headless --disable-gpu. Managed SSH/browser job **bash-157**, port9237 local forward + reverse5173; remote PID file ~/aerobeat-menu-int/browser.pid. Transfer jobbash-156 collected success. Core flat-play/test/controls/library/advance check running **bash-158**, log `.tmp/hosted-spark-check.log`; MUST collect, no duplicate run. Stop owned browser and SSH by16:00, report Center.
- Actual startup failed: aero-game.lastError **e.setGameplayTheme is not a function**, lifecycleerror; shared clean renderer c0a94f3 lacks required API while assembly pinscf2d67b. Stopped diagnostics bash-158/bash-175 (must collect terminal jobs). Solved without altering shared sibling: extend existing Vite pinned archive mechanism to renderer; snapshot retains original third-party node_modules. First snapshot build caught missing PlayCanvas resolution, corrected by installed-dependency symlink; rebuilt3.60s PASS. Added explicit E2E startup failure assertion (instead of unbounded graph wait). **Actual corrected Spark build now passes startup, live Home connected**. Core flows running **bash-177**, log `.tmp/hosted-pinned-spark-check.log`; do not duplicate. Diagnosis `.tmp/startup-diagnosis.md`.
- Friends additionally preparing Coordinator-approved SMS consent/code (sending OFF), isolated commit pending, preserve birthday/close(next). MyMusic optional stronger harness commitab5ff4c (3lines), public proof slot released until new URL/pin. Athlete dev-overlay requests next main1a4b86a/772f158/336b302 and renderer445e1d1/content471902d plus strict setDevMode(me.devMode===true), false on guest/signout; not yet merged. Theme-kit NY/Winter catalog scope routed to Coordinator, not assumed integration scope. Theme owner asked to fix undocumented-any fixture from6a3e76f.

## RESUME — 2026-12-02 12:00 ET

### Current truth
- Worktree: `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-menu-integration`, branch `menu-integration`. Latest pushed code/test commit **a947573**; this checkpoint adds only this plan. Protect other Leads' trees. Do not switch main to the menu without Derrick's approval.
- Slice 2 Bead **aerobeat-web-assembly-19v9 closed**. Goal **goal-868445a7-8a2c-4e56-881c-98c6516909c7 complete**, rev 3. No running workers/jobs at checkpoint.
- Published `/review/integration/` is **7b54b1a**, E2E **135/135**, 13 journeys; screenshots 0.23–2.05% against candidate goldens. Evidence `design/integration-goldens/runs/public-7b54b1a/`, committed **b91da04**. Candidates are NOT Derrick-approved goldens. Acceptance tracker still describes older slice 1; do not cite it as slice 2 proof.
- **cbf4324** updates API E2E: host posts playlist_play; game owns counted song_play via setAthleteApi. The old test stopped during calibration. Its first run failed 11/12 under the old expectation; isolated rerun was port-blocked. Release Lead subsequently reports integration-api passes.
- **1f21105** fixes actual webcam Play: integration-only `__AEROBEAT_PAGE_MEDIAPIPE__` makes game CV resolve MediaPipe from the page's local assets rather than CSP-blocked CDN. Webcam 9/9 includes game poses >3; pose/backend and assembly validators pass. Sent to Release Lead.
- **246ec56** pins cognito **5730d85** and passes returnPath on unregistered pages to shared `/auth/callback`. Registered integration/local pages unchanged. Auth unit 6/6 and local E2E 23/23.
- **a947573** updates auth E2E step 6: registered pages use themselves; release paths use `/auth/callback` with base64url return path in state. Verified 23/23 local and 23/23 staged `/review/release/0.1.1/` (**44f69eaa**). Sent to Release Lead for cherry-pick. Release branch versions are independent; ask that Lead for current status, do not infer deployment.

### Next executable slice (after freeze; reminder schedule-13 at 14:05 ET)
1. Confirm Release Lead's freeze status. Merge owner-landed main (at least **076c98c**, includes hosted-start fix **871005b**). Integrate parked branch `menu-integration-hosted-flat` (**09edf39**) but DROP its import/pending-selection workaround. Use plain `await game.playInHosted(host,{maps:[{id,name}]},{purpose})`, or `{collectionId,packageId}` for Library. E2E must wait for `game.hostedFlat && game.sessionStartRequested`. VR calls unchanged. Test flat-play/flat-test/controls/library; game-test-flat candidate must change intentionally to the theme world, not mask the change.
2. Merge **friends-ui 3803ece** (includes rights 9026e63, Premium fix a2280c8, and now completed birthday work). Preserve `adapter.close(next={id:'home'})`: clear kit then navigate ONCE with menu.goTo(next); old close()+goTo(home) caused blank Home. Account/Privacy callers pass destination. Lead reports final Spark/live API birthday journey 27/27, units 42/42, 7 screenshot comparisons 0–1.74%; local-built only, published verification pending. API d7a422a live; birthday Bead da54-5al awaits public proof. Minimal kit fix excludes the originating locked target from Premium-tip modal muting, preserving hover→tap pinning. Lead confirmed matching defect and syntax/diff checks; Friends has no locked targets to exercise, so originating interaction evidence remains layouts owner's Spark check. No round3 visuals imported. Birthday work is now committed in 3803ece; no uncommitted files should be imported. Coordinator-approved rights addition: Third setup step follows age→handle: initially unchecked rights checkbox, disabled Continue until checked, explicit PUT acceptance, persisted rightsAcceptedAt skips future prompts. Lead reports built friends-setup 18/18, unit 42/42, rights candidates 0.16%/0.00%. Existing synthetic auth accounts without rightsAcceptedAt now enter setup; complete it by real UI clicks in affected journeys, not by bypassing consent. Published verification remains after merge. It contains age/year/month + handle onboarding; finished playlist activity v3; friends controller; glass-kit Friends screens; Home card, playlist progress and Results lines. Kit is temporary vendored source with provenance in `src/integration/kit/README.md`; only adapter imports it. Replace with shared kit when it ships. Friends Lead reports live friends 18/18, setup passed earlier unchanged, 42 node tests; 10 golden candidates 0–1.25%. Independently validate merged build. Need sanctioned adult A/B tokens for friends journey, NEW account token for setup; never log tokens. Test data reset belongs to test owners.
3. Review and merge **origin/dmca-ui bbedb83** (supersedes 6cfb274; base 246ec56), per Coordinator's 12:10 direction. DMCA Lead short ID **8f8f563e** reports local real-API E2E 11/11; obtain its exact session ID from peer discovery before messaging. Review source and run affected merged-build checks; do not treat the reported result as independent verification. Then build review copy with `scripts/build-integration-review.sh`; ask Coordinator/bsgen to publish ONLY `/review/integration/` via `design/publish-integration.sh`. Pico approved publishing unfinished Friends there for review (not layout approval). Send friends Lead exact merge commit + URL; they will run public friends journeys.
4. Review/cherry-pick research-only correction **b1011793d81f29ae7a35528752149326c41a0d3a** from `origin/research/shadowboxr-b2b` before the review rebuild. Research Lead reports bundle + existing test + original-timing fixture only: 602 chart/trace starts shift +0.2625s exactly once, no importer/audioManifest/audio change. Source BeatSaver 32ca9 ExpertStandard.dat at 150 BPM; first 1.739→2.0015s, last 164.734→164.9965s. Reported test `node --test test/integration-research.test.js` 7/7 includes genuine song rebuild; rerun after integration. Browser timing verification remains outstanding; send Research Lead published commit/URL.
5. My Music Lead is building branch `my-music` from **246ec56**, must rebase after our merges. Own module `src/integration/my-music.js`, minimal app hooks, reuse API prepare/buildSongPackages; paid uploads/YouTube/playlists provider `upload`, audio URL follows 302. Plan `.plans/2026-12-02-my-music.md`, Bead **g23q**. Review later, no direct commits into our branch.
6. Deferred approved product work: playlist-theme toggle per athlete (currently per playlist); webcam/VR entry gate and once-only calibration; community totals; shared glass kit once layouts approved. Age/handle and playlist activity finish are supplied by friends branch—do not duplicate.

### Binding boundaries and execution notes
- Derrick: **never change scenes in VR or 2D**; only theme swaps in VR may fade to black. Current published flat mode still violates that; hosted-flat is the next fix. Do not claim whole-product compliance or real Quest/human webcam proof.
- Runtime stays `src/menu`; future shared kit `src/menu/kit/` co-owned with themes Lead. Layout approval still pending. Menu layouts mockup kit imports Aqua internals; production themes must supply visuals.
- Only one Pico browser at a time. Local API CORS requires localhost:5173; do not kill another Lead's server. Pico disk was 99%: Coordinator says heavy builds/E2E on Spark via Spark Center/hardware claim. Own old temp runs were pruned. Never delete other active work.
- `.tmp/with-tokens.sh` runs sanctioned dev tokens without printing them. API test writes are intercepted where appropriate. No credentials in plans/logs/URLs. Review CSP permits self scripts; preserve local MediaPipe fix across merges.
- E2E: `scripts/e2e-integration.mjs [public URL] --journey=...`; API: `scripts/e2e-integration-api.mjs`. Published latest 7b54b1a lacks newer MediaPipe/returnPath fixes until republished.
- Hourly timer schedule-1 remains armed. schedule-13 is the post-freeze reminder. Slice-2 goal is complete; do not reopen it just to execute new work—align new queue/Beads with Coordinator.

### Exact contacts (local Pico independent sessions)
- Self menu integration: **session-4672642e-3b18-4eaa-b364-1df9269fb221**.
- Assigned Coordinator: **session-43415b9f-d800-4133-977e-393b093a76a8**. Report only milestones/questions/blockers, not acknowledgements.
- Release: **session-4c3a4f76-3b21-4ed8-8d63-f2aa8b810958**.
- bsgen/API/publisher: **session-6364dc40-67fe-4170-9abf-f676429d7b6c**.
- VR/game host: **session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc** (m5ix.24 fixed).
- Friends: **session-ce35fc1e-a1ed-4f9f-a4e3-7aca101cac2f**.
- My Music: **session-71d8bc10-4bf4-41e3-b90f-b1b1e0cb8f53**.
- Menu themes: **session-f68f86c2-3be7-4e7a-af0b-65670940c67e**; theme kit: **session-92c70166-d9d1-4bfd-bc39-71e66ccde096**.
- Menu layouts: **session-81394790-6fbe-47f5-96ee-ccb07274e792**; athlete score: **session-dda2cd23-21bd-417f-9011-c0a31f515d82**; research: **session-10760dfa-bedb-466f-ad9c-9f4232e5d9a7**.


## Why

The menu runtime, the two themes and the VR menu → song handoff exist only as hand-copied review pages (`design/theme-demo/*`, `design/vr-menu-handoff/`). Those copies drift from source and every fix is copied by hand. This branch puts the menu into the real game, once, so a single build is the thing we review and, later, ship.

## Outcome of slice 1

One build of the real game whose front door is the shared menu:

- Home, previews and Library show real playlists and real downloaded songs, not `design/hand-ui` data.
- Play (and Test) on a preview starts the real game on that playlist's song. When the song ends or the athlete stops, the menu comes back with the result.
- More → Settings switches the theme (helvetica-aqua / frutiger-aero), remembered across reloads.
- Mouse, touch, webcam wrists (the production CV pipeline) and VR all work. VR stays one session from menu to song and back; Exit VR works in the menu and in gameplay.
- Themes come in as packages (`file:` dependencies with release pins), not copied files.
- One review build at `/review/integration/`, with an end-to-end test of the real journeys and candidate goldens.

Menu look is out of scope: it keeps iterating inside the theme repos and arrives through the package dependency.

## How main stays safe

- All work is on branch `menu-integration` in a separate worktree (`../aerobeat-web-assembly-menu-integration`). Main's tree, its `package-lock.json` and its review pages are untouched.
- The integration build has its own entry (`integration.html`) and Vite config, so the existing `index.html`, friend-game and phone builds and their checks do not change.
- The existing review pages keep working and are published as before; `/review/integration/` is a new folder next to them.
- Sibling repos get branches only if a change is needed there (for example a BeatSaver playlist call in `aerobeat-web-vendor-beatsaver`); otherwise they stay on main.
- Merging to main is a later decision for Derrick.

## Ownership

- `src/menu/` and the theme repos: menu themes Lead (session-f68f86c2). Runtime additions this slice needs (item selection hook, results and settings screens) are requested from them; small additive edits by this Lead only with their agreement.
- Gameplay, renderer and `<aero-game>` VR paths: VR gameplay Lead (session-c19cd218). Same rule.
- Host app (`src/integration/`), catalog, build, E2E: this Lead.

## Slices

1. **Branch, plan, host shell.** Branch and worktree; `integration.html` + `src/integration/app.js` mount `<aero-game>` and the menu built with the game's PlayCanvas (`game.playcanvas`, one engine); themes as `file:` dependencies with release pins; `npm run build:integration`.
2. **Real content.** A small curated catalog (BeatSaver playlist ids and AeroBeat-authored map-id lists, the same four playlists as today) resolved live from BeatSaver through the game's vendor layer, with BeatSaver covers. Library lists the game's downloaded songs (`libraryView`). No `design/hand-ui` data.
3. **Play / Test / results.** Flat Play and Test import the chosen map through the game (`importBeatSaverById`) and start the real session; the menu canvas hides while the game runs. `session_changed` to completed or stopped brings the menu back with a result screen. VR uses `playInHostedVr` (one session).
4. **Settings: theme.** More → Settings → Theme, using `createThemeRegistry` (`aerobeat.menuTheme`) and `createThemeSwitcher`.
5. **Inputs.** Mouse and touch (runtime); webcam wrists via `menu/webcam` (stopped before gameplay takes the camera, restarted after); VR via the menu's Enter VR, hosted gameplay, Exit VR pill and pause-panel exit.
6. **Review build + E2E + goldens.** Build into `design/integration/`; `scripts/e2e-integration.mjs` runs flat (mouse and touch), emulated VR (IWER) and fake-webcam journeys on the real build, local and then on the published URL; candidate goldens with a manifest. Publish via `design/publish-review.sh` (Coordinator asks the bsgen Lead).
7. **Docs.** README section for the integration build; this plan updated per slice.

## Risks

- **Camera ownership.** The menu's webcam wrists and the game's Play both want the camera. Mitigation: the host stops menu CV before starting gameplay and restarts it after; later, share one CV service.
- **Two canvases flat, one in VR.** Flat, the menu canvas sits over the game's canvas; in VR the game renders inside the menu's app. Hidden canvases must not keep rendering (frame rate on Quest).
- **Runtime changes in another Lead's area.** Results, settings and item hooks need `src/menu` changes; waiting on the themes Lead could stall slices 3–4. Mitigation: request early, agree a small API, offer a patch for their review.
- **BeatSaver availability.** Content is live; a failed fetch must show a clear message, not an empty menu. The E2E exercises it for real.
- **Release-pin checks.** `scripts/release-fingerprint.js` and friend-game checks pin exact sibling commits; new theme pins must be added without loosening existing checks.

## Acceptance

Live rows: `acceptance_tracker` in this Lead's session (keys `shell-build`, `real-content`, `flat-play`, `flat-test`, `results`, `theme-setting`, `input-mouse`, `input-touch`, `input-webcam`, `vr-menu-song`, `vr-exit`, `themes-packages`, `review-e2e`, `goldens`).

## Progress (2026-12-01)

- Plan `248559c`. Runtime hooks (`onItem`, `setPlace`, `goTo`, `setContent`) `c71f373`, reviewed and landed on main by the menu themes Lead as `476fea6`.
- Theme packages as `file:` deps with release pins `8595b1d`; game builds keep their fourteen `web-*` links (`scripts/game-linked-dependencies.js`).
- Host `a3266dd`: `integration.html`, `src/integration/app.js`, `src/integration/catalog.js` (live BeatSaver catalog; BeatSaver playlist images have no CORS header, so playlists show member covers), `vite.integration.config.js` (relative base, friend-game assets + MediaPipe + theme assets/fonts).
- VR end of run: the VR gameplay Lead added `game.endHostedPlay` and `aerobeat-hosted-play-end` on main (`de044b0`); merged (`8477a82`), and the host returns the menu in VR with results.
- Review build: `scripts/build-integration-review.sh` → `design/integration/` (git-ignored); `design/publish-integration.sh` publishes only `/review/integration/` (`062d785`).
- Smoke (local build, public CSP): home shows the four live playlists; rec-1 → preview → Play imports "In The End" through the game and starts Play; Menu → results place.

- E2E `scripts/e2e-integration.mjs` (`npm run test:e2e-integration`; worker commits `53cac1b`, `d4abf6c`, `456c3a7`, then `c9404fa`, `d8ade8b`): 8 journeys on the built page with the public CSP and live BeatSaver: home, flat-play (mouse), flat-test, touch, settings-theme, library, vr (IWER Quest 3: one session menu → song → "B / Y: menu" → results in VR → Exit VR), webcam (fake camera, production CV, two-wrist hold; menu camera stops on Play). Local run at `d8ade8b`: 80/80 PASS.
- Goldens: 8 candidates in `design/integration-goldens/` (manifest), all under 5% (home-frutiger-aero recaptured once the build consumed the theme at its pin). Awaiting Derrick.
- Fixes found by the E2E (host only): VR run no longer ends on the hosted hand-back; Library refreshes on content changes; the Menu button records the current run; library songs replay from the library; Menu button moved top-centre, clear of the game's controls.
- Themes are built from their release pins (`git archive` snapshot), so another Lead's uncommitted theme edits never leak into the review build.
- Known gaps: helvetica-aqua clips the "Play again" sub-label (theme art); the game's own DOM controls (drawer, transport bar) still show during flat play; one song per run (no playlist advance yet); flat play needs the webcam T-pose as before.

- Published 2026-12-01 by the bsgen Lead: https://www.aerobeat-workouts.com/review/integration/ (build `d8ade8b`). Published E2E: 80/80 PASS, goldens 0.05–0.33% (`design/integration-goldens/runs/public-d8ade8b/`). An earlier run failed once in settings-theme: after a reload in frutiger-aero, More left home targets on screen. The retry passed. Filed as Bead `jysz` for the menu runtime owner, with the screenshot.
- E2E hardening: the webcam step waits for 30 poses (Pico was heavily loaded and CV ran at about 1 pose/s). The game-test note mask now covers the whole play area.

## Resume point

Slice 1 complete. Next: Derrick reviews the published build and the 8 golden candidates. Follow-ups: the game's own DOM controls during flat play, playlist advance (next song), API-backed playlists (playlist reviewer Lead), helvetica-aqua "Play again" label clipping, bumping the theme pins when the themes Lead commits, Bead `jysz`.

## Slice 2 (Coordinator, under Derrick's delegated authority, 2026-12-01)

1. **Integrated flat mode hides the game's own DOM drawer and transport bar.** The menu and the upcoming themed gameplay panel replace them.
2. **Playlist advance.** Play runs the whole playlist: after each song, the next song imports and starts automatically. The run ends after the last song, or earlier when the athlete leaves. The host publishes stable signals: `aerobeat-integration-song-end` and `aerobeat-integration-run-end` DOM events, plus `__integration.state`.
3. **API-backed playlists** (tiers v2 API, contract `aerobeat-docs` `6c6bd1f`):
   - Home shows the daily (`GET /v1/playlists/daily`). For paid athletes it also shows the archive and For You; otherwise those show as locked.
   - Songs come from `GET /v1/maps/:provider/:mapId/package` plus audio, through `renderGeneratedSong`, into the game's library.
   - Reviewers can open any playlist by id (`?playlist=<id>` with a token they supply).
   - When there is no daily, the BeatSaver catalog stays as the fallback.
4. **Themed gameplay HUD panel:** coordinated with the athlete score Lead (session-dda2cd23) and the theme kit Lead (session-92c70166). This branch wires it; they design and draw it.

Verification: same standard. The E2E gains journeys for playlist advance (a short two-song run), the API daily, and review by id.

### Slice 2 progress

- Done (`41d41cf`, `3a0ce01`):
  - Flat mode hides the game's own DOM controls; the gameplay HUD stays.
  - Playlist advance: Play runs the whole playlist and the next song starts after each completed song. The page fires `aerobeat-integration-song-end` and `aerobeat-integration-run-end` window events, and playlist results show "N of M songs" and the total score.
  - New E2E journeys `controls` and `advance`. In `advance`, two songs play back to back, song 2's music plays, and the run ends on results. Both pass locally.
- Derrick's playtest rules (via the Coordinator):
  - Never change scenes, in flat or VR: menu, gameplay and results stay in one theme world. The only transition allowed is a fade to black when swapping themes in VR.
  - Every song in a playlist plays, then results show in-world, with no automatic jump home.
  - No difficulty UI.
  - Helvetica-aqua will be renamed Frutiger-Aqua; update the pins and labels when that lands.
- Waiting on the VR gameplay Lead (Bead `m5ix.20`):
  - `game.playInHosted(host, selection, {purpose})`, a flat hosted mode in which gameplay renders in the menu's world, which removes the flat scene change;
  - pooled hosted teardown, so a second `playInHostedVr` works in the same session (VR advance, no lag spike).
  - Until it lands, VR advance ends the run after song 1 (results in VR), and flat play still shows the game's own canvas.
- API-backed playlists: a worker is on it (`src/integration/api-content.js`). The first real daily, "December Kickoff", releases at 00:00 ET on 2026-12-02.
- Theme rename (2026-12-01): helvetica-aqua is now frutiger-aqua (`@aerobeat/theme-frutiger-aqua`, pin `b49b33f`); frutiger-aero pin `89d4242` (panel contrast 0.3.0). The E2E states are now `*-frutiger-aqua`. Refreshed candidates: game-test-flat (game DOM controls hidden), home-frutiger-aero (0.3.0 panels) and results-flat (playlist results). Full local E2E: 94/94 PASS.
- Published 2026-12-01 16:05 from `6f9cb7c` (bsgen Lead). Published E2E: 94/94 PASS (10 journeys); goldens 0.00–2.61% (`design/integration-goldens/runs/public-6f9cb7c/`). The API E2E (`scripts/e2e-integration-api.mjs`, 16/16 against the real API) serves the build locally only; supporting a published-URL target is a follow-up. The live daily run waits for 00:00 ET.
- Merged main `c6e94ca`: menu verbs `5622f21` and `ef18041`, frutiger-aqua review copy. The frutiger-aqua pin stays at b49b33f; 633abf3 (reduced motion stills the sea) goes into the next build.

### Slice 2b: sign-in and the theme picker (Coordinator, under Derrick's delegated authority, 2026-12-01)

- **Real sign-in** through `aerobeat-web-api`, `aerobeat-web-vendor-cognito` and the Cognito hosted UI. Sign in / Sign out live in More → Settings.
  - The athlete's tier comes from `/v1/me`.
  - Songs started from a playlist call `POST /v1/picks` (`via: daily` / `playlist`).
  - Paid athletes see the archive and For You; free athletes and guests see them locked.
  - The dev3 token hook stays, for the E2E only.
  - The bsgen Lead registers the callback and logout URLs: /review/integration/, /review/latest/, /review/release/*, /releases/* and localhost.
- **Paid-athlete theme picker.** The contract is on `aerobeat-web-contracts` branch `theme-kit-schema`; I pin it once it merges to main.
  - The theme catalog is bundled with the client.
  - `resolvePlaylistTheme` runs at playlist start: the athlete's own pick wins, then the playlist's theme, then the default.
  - Guests and free athletes see the themes locked.
  - winter-holidays joins the registry when its panorama lands.
- **E2E:** a guest, a signed-in free account and a paid dev account each see the right gated features.

### Slice 2b progress

- **Theme picker** (Bead 19v9): `src/integration/theme-picker.js` imports `isThemePickerTier` and `resolvePlaylistTheme` from `@aerobeat/web-contracts/theme-kit-contracts`. The contract merged to main at `2bf1578`, and the `web-contracts` pin is now `2bf1578`. The first commit, `fd75621`, used local copies. The bundled catalog is `src/integration/theme-catalog.json` (frutiger-aqua, frutiger-aero).
  - Guests and free athletes see Settings themes locked ("Premium"); picking one shows a note.
  - Paid and admin athletes (tier from `/v1/me` once `__integration.setApiToken` is called) save their pick in `aerobeat.athleteThemeId`, and it is kept if they downgrade.
  - Playlist start resolves the theme in this order: athlete pick, then playlist `themeId`, then frutiger-aqua. The result is in `state.theme`. In flat mode the theme switches before the song; VR keeps the running theme until the fade-to-black swap exists.
  - Unit tests: `test/integration-theme-picker.test.js`.
  - E2E: settings-theme now checks guest locked and paid switching that persists across reload, using the dev3 token. Local runs: 26/26 without the token and 34/34 with it (settings-theme, home, flat-play). The settings-frutiger-aqua candidate was refreshed (locked "Premium" labels).
- Menu design agreed (`.plans/2026-12-01-menu-design.md`, Coordinator 2026-12-01), relevant parts:
  - **Sign-in:** flat uses the hosted login page and Stripe Checkout; VR uses a device code (aerobeat-workouts.com/link plus a QR code) or "Open in browser".
  - **Payment in VR:** "Open in browser" or "Send me a link".
  - **Playlist detail:** the Flow/Boxing choice moves there and is remembered per athlete.
  - **Pause:** seek and skip are available only while paused.
  - **Blocked:** the device-code and email-link endpoints have been requested from the bsgen Lead and aren't in 0.1.0.
- **VR device sign-in:** the bsgen Lead set the contract on 2026-12-01; it goes live in about 1.5 h.
  - `POST /v1/auth/device` returns `{deviceCode, userCode, verificationUri, verificationUriComplete (for the QR code), expiresIn: 600, interval: 5}`.
  - `POST /v1/auth/device/token {deviceCode}` answers 400 `authorization_pending`, 400 `expired_token` or 429 `slow_down`, then 200 `{idToken, refreshToken, expiresIn}`. The idToken is an AeroBeat session token used as a Bearer token and lasts 24 h.
  - `POST /v1/auth/refresh {refreshToken}` renews the token; the refresh token lasts 90 days.
  - The `/link/` page belongs to the bsgen Lead.
  - `POST /v1/billing/checkout/email` lands tomorrow, after SES setup.
  - Built after 0.1.0.
- Derrick's decisions (menu-design.md, 2026-12-01), slated for after 0.1.0:
  - **Getting to home:** webcam or VR is required. There is no mouse-only mode; mouse, touch and keyboard stay as menu pointers alongside webcam.
  - **Calibration:** once, at setup. Starting a playlist never asks to recalibrate.
  - **Settings:** a personal theme picker shown as a grid of preview images.
  - **Playlist detail:** a paid "Play in this playlist's theme" toggle, on by default and remembered per athlete. It waits on the theme kit Lead's updated `resolvePlaylistTheme`.
- Community totals, after 0.1.0. The display on Playlist detail and Results is ours (Coordinator). `GET /v1/community` (guest) returns `{window: "7d", updatedAt, global: {athletes, plays, minutes, punches}}`. Per-playlist and per-song totals are asked of the athlete score Lead; until they exist, show the global line.
- Community totals contract update (bsgen Lead, 18:35):
  - Each song_play now also sends `hits`: every judged hit, Flow plus Boxing. `punches` remains the Boxing subset.
  - Every totals object includes `hits`.
  - A region with fewer than 50 athletes comes back as `{code, hidden: true}`; the client hides that region line.
  - New pref `PUT /v1/me/prefs {regionOptOut}` gets a Settings toggle for signed-in athletes.
  - `?song=` is live.
- **Theme contract `c0c5d75`:** it replaced `resolvePlaylistTheme` with `resolveTheme` and made catalog `previewUrl` required.
  - The picker now uses `resolveTheme`. Home and menus show a paid athlete's personal theme. Playing a playlist uses the playlist's theme, or the personal theme or default when it has none.
  - The toggle has no UI yet, so it is always on.
  - The catalog's `previewUrl` values are placeholders until the theme packages ship preview images.
  - The `web-contracts` pin is now `c0c5d75`.
- **Sign-in (in progress):**
  - `src/integration/auth.js` wires `@aerobeat/web-api` and `@aerobeat/web-vendor-cognito`. Both are pinned and left out of the game builds.
  - Settings shows Sign in or Sign out with the tier. The tier gates the theme picker and the Premium Library items (Archive, For You). Signed-in athletes pick a song (`POST /v1/picks`) before downloading its package.
  - New E2E journey `auth`: 8/8 PASS locally with the free1 and dev3 tokens.
  - Unpinned page paths (future releases) cannot complete sign-in yet. The provider needs to carry a return path, and `/auth/callback` needs to forward the athlete back.
- **Sign-in verified at `e4e4d70`:**
  - In VR, Sign in asks the athlete to leave VR; device-code sign-in comes after 0.1.0.
  - Local E2E: `settings-theme`, `flat-play`, `auth` and `home` pass 44/44, with goldens at 0.5–2.1%. API E2E `fallback,review` passes 8/8. Unit tests pass 121/121. The game builds still link exactly 14 packages.
  - Before 0.1.0 is published: the bsgen Lead must add `https://aerobeat-workouts.auth.us-east-1.amazoncognito.com` to the CSP `connect-src` on CloudFront /review/*. Without it, the browser blocks the token exchange and sign-in cannot complete. The auth journey's step 7 checks the target's real header.
- **First sign-in onboarding** (friends Lead via the Coordinator, 2026-12-01; planned for after 0.1.0, pending the menu layouts Lead's mockups):
  - When `/v1/me` returns `ageRequired: true`, the first step is birth month and year (`PUT /v1/me/age`, set only once). Under 13 deletes the account, and the athlete continues as a guest.
  - The next step is the handle (`PUT /v1/friends/me {handle}`, 3–16 letters, digits or underscores). Webcam and VR athletes need an on-screen keyboard or a handle suggestion.
  - Only then does home show.
  - Until this lands, the build does not block on `ageRequired`.
- **Theme toggle and previews (`2409f18`, then the pill orientation fix):**
  - Paid athletes see a "Play in this playlist's theme" pill on the playlist preview. It is a host target (`menu.addTarget`), so the runtime did not change. It defaults on and is remembered per playlist in `aerobeat.playInPlaylistTheme`.
  - `resolveTheme("home")` runs at load, after sign-in or a tier change, and on returning home after a run. `resolveTheme("playlist")` runs at playlist start and passes the toggle.
  - Catalog `previewUrl` points to `src/integration/theme-previews/<id>.jpg`, a 640x360 home shot shipped by the build. The pinned themes have no manifest `preview` yet.
  - Local E2E: auth, home, flat-play, settings-theme, vr and advance pass 70/70, with goldens at 0.17–2.14%. A separate auth run passes 14/14. The pill screenshot was checked by eye.
- **VR device sign-in (after 0.1.0 scope; landed early because sign-in and themes were green):**
  - VR Settings → Sign in shows the device code and a locally made QR code (vendored MIT `qrcode-generator`). It polls every `interval` and stores the AeroBeat session, refreshing it near expiry.
  - "Open in browser" ends XR and opens the hosted sign-in in a new tab.
  - `auth.js` adapter token order: override, then device session, then Cognito. The README lists what `aerobeat-web-api` would need to replace the adapter.
  - E2E `vr-signin`: 6/6. The live code and QR show, the poll stays pending, and Cancel stops it. `vr` still passes.
  - Follow-up: the QR is small, because it sits in the theme's hero art slot. A bigger QR needs a dedicated place layout from the menu themes Lead.

### Resume point (19:50 ET, before the pico DSH restart)

- Branch clean at `2cabfc4`, pushed. Done since 19:00: sign-in (`f8b7137`), resolveTheme plus the paid playlist-theme toggle (`2409f18`, `0ff9299`), VR device sign-in (`2cabfc4`).
- Remaining for 0.1.0 (freeze commit to the Release Lead, session-4c3a4f76, by 21:30), in this order:
  1. Merge origin/main: contracts 9dc36c1, renderer c0a94f3, m5ix.20 `748f451`, Capture Data `711f4c8`, release tooling. Conflicts in `.gitignore`, `package-lock.json` (take version 0.1.0, keep our deps) and `release-fingerprint.js` (keep our pin lines).
  2. Merge `origin/research/shadowboxr-b2b` (`d9cbcd7`, approved).
  3. Wire m5ix.20: VR advance through `game.hostedAdvance`, then flat `playInHosted` (or keep the old flat path if it isn't solid by 21:00).
  4. Capture Data hook plus the Settings toggles.
  5. Build, run the E2E including `advance` (the Release Lead saw a flake under load), then hand off the commit.
- The worker is subagent b521c95b. Device sign-in has been done ahead of order.
- **Capture Data and privacy (after merging main `711f4c8`; merge commit `b1aa6ee`):**
  - The merge takes main's pins: contracts `9dc36c1` (which contains `c0c5d75`), renderer `c0a94f3`, gameplay `8b371ab`, ui `efa45a6` and content-authoring `d56c0a0`. We keep our pins for the themes, web-api and cognito. Lock version is 0.1.0.
  - After sign-in the page calls `game.setCaptureAccount`; after sign-out it calls `setCaptureAccount(null)`.
  - Settings → Privacy, for signed-in athletes only, has two toggles: "Share my play data" (`captureSettings`) and "Show my country" (`PUT /v1/me/prefs {regionOptOut}`).
  - The bsgen Lead fixed both blockers on 2026-12-01. The API's CORS now allows PUT. The review CSP v5 adds Cognito and the charts S3 bucket.
  - Auth E2E: 22/22 against the real API with dev3. Capture opt-out and region opt-out both flip, `/v1/me` follows, and both are restored.
- For 0.1.1 (docs gardener differences from menu-design, via the Coordinator):
  - (a) The playlist-theme toggle is remembered per athlete, not per playlist; today it is keyed per playlist.
  - (b) Webcam or VR is required to reach home, with no mouse-only path.
- For 0.1.1: activity schema v3 (Coordinator). The host sends a finishing `playlist_play` at Results with `completed: true`, `partial`, and the total `score.points`, so that playlist bests are set.
- **m5ix.20 hosted play (Coordinator, 2026-12-01 20:37):**
  - VR playlist advance is on for 0.1.0. The advance gate is `game.hostedAdvance && menu.xr.active`.
  - New E2E journey `vr-advance` (short maps 1d436 and 268df, played to their end with no seek): 7/7. Both songs play in one XR session (requestSession 1, ends 0), the world is reused, song 2 has no T-pose prompt, and the run ends on results in VR. `vr` passes 13/13.
  - Flat hosted play (`game.playInHosted`) is **not** in 0.1.0; flat play keeps the old path. It is parked on branch `menu-integration-hosted-flat` (9abfee4). Gameplay does draw in the menu canvas with one canvas, and the E2E one-canvas check passed. But a flat hosted Play can end at once with "Download Music first.": `playInHosted` starts the session with `requireDownloaded: true` while the BeatSaver import's library selection has not settled. That race needs the VR gameplay Lead, so it was not fixable before 21:00.


### 0.1.0 hand-off (21:19 ET)

`menu-integration` **6d0dc67** went to the Release Lead.
- **Main:** fully merged (ba52739).
- **Pins:** contracts 9dc36c1; frutiger-aqua 39234ac; frutiger-aero 9b5f2a1; web-api 3789129; cognito 646e858.
- **In 0.1.0:**
  - sign-in, flat and VR device code;
  - tier gating and the paid theme picker plus pill;
  - Capture Data and Privacy;
  - setAthleteApi;
  - API daily with fallback;
  - playlist advance, flat and in one VR session;
  - ShadowBoxr `?research=1`.
- **Verification:** E2E 48/48 on 6d0dc67; unit 148/148.

**0.1.1:**
- flat hosted one-scene play (m5ix.24 race fix, branch `menu-integration-hosted-flat`);
- toggle per athlete;
- webcam or VR required;
- activity v3 playlist finish;
- age and handle onboarding;
- community totals display.

**Tonight:** 00:20 ET wake for the live-daily E2E.

### 2026-12-02 morning

- **0.1.0 gate failures fixed**
  - `41fc636`: a refused token no longer leaves the previous athlete signed in. The webcam E2E presses Play again when needed.
  - `7b54b1a`: frutiger-aero home golden re-recorded; the home journey and goldens are aware of the API daily.
  - The Release Lead re-cuts 0.1.0 from `7b54b1a` for the 14:00 freeze.
- **Live daily "December Kickoff" (API) verified**
  - fallback/daily 4/4, review 4/4.
  - api-song 13760: package → library → Play.
  - `cbf4324`: the host posts only `playlist_play`; `song_play` is the game's.
- **0.1.1 menu renderer:** Pico ruled the menu layouts Lead's glass kit with free placement.
  - The kit is today `design/menu-layouts/src/kit.js` on branch `menu-layouts`: `createKit(menu, pc)`, `kit.add({kind, x, y, w, h, …, onSelect, locked})`, `kit.reveal/remove/clear`, and screens as `{build}` objects.
  - Agreed target: `src/menu/kit/`, co-owned with the menu themes Lead; the theme supplies the visuals; declarative `kit.screen(id, layout)` and `kit.show(id)`.
  - It waits on Derrick approving the layouts.
- **Pico disk is 99% full.** Run heavy E2E and builds on a Spark through the Spark Center. I pruned old `.tmp/integration-e2e` runs.
- **Slice 2 verified on the published build** (2026-12-02 07:48): https://www.aerobeat-workouts.com/review/integration/ from `7b54b1a`, E2E **135/135 PASS** across 13 journeys (home, flat-play, flat-test, touch, settings-theme, library, vr, webcam, advance, controls, auth, vr-signin, vr-advance). Goldens 0.23–2.05%. Evidence in `design/integration-goldens/runs/public-7b54b1a/`. Bead 19v9 closed.
