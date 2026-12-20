# Restore signed earned achievements

Status: COMPLETE for bounded jonrk display regression December20, 3:53 PM ET. Authorized by Coordinator bb75 at2:24 PM ET. Original earning/equip/holiday scope remains open and on standby.
Owner: session-53427342-c9e4-4297-bb43-5ed2d7b4ba29. Bead: aerobeat-web-assembly-jonrk (discovered from fwsz; parent n6g0). Original QA 3uo58 remains open.
Baseline: Game 10a648e8, UI e7e6508. Detached isolated worktrees on gambit-sdxc. Publisher81cf owns integration and publication. Backend3 owns persistence; no server or account writes needed for this fix. Spark-C CPU claim a783a362f8754f7c91a8687fc321441a assigned by bb75; use both Pico and Spark-C browser lock. No GPU work.

## Current decision and next acceptance check

Fix the existing Achievements route, not its design. Load signed API records with account/route stale-response protection; map all server achievements and interpret earnedAt. Keep guest fallback informational. Verify actual built All/Earned/Unearned screens, scrolling, and account isolation. No new screen, grant logic, reward entitlement or server persistence changes. Existing UI supplier should not need changes.

## Diagnosis (before code edits)

### Exact observed failure
The supplied Latest screenshot earned.png shows signed rapid_fox/Admin, Earned selected, and “No achievements”. awards.png shows only First Steps and Aero, both unchecked. Coordinator reports signed API has 3 of 9 earned and one completed workout. Screenshots inspected directly; API value reported by QA, not independently fetched yet.

### Expected behavior
Settings Achievements must display the server collection. Earned includes rows whose earnedAt is non-null ISO time; unearned includes null. Badge ownership is independent of Pro and theme reward availability.

### Execution path
Settings action app.js:2221 calls showRound5('achievements') without reading API. Route app.js:2093 invokes renderSettingsAchievementsV2 with menuIdentityView({}), supplying no achievements. settings-achievements-v2.js:6–15 hardcodes two rows and checks a nonexistent API boolean earned. Shared UI filters its host model's boolean earned correctly. The Icon action separately fetches API with current-screen/account protection, but Achievements does not.

### Most likely root cause
Three direct client integration defects: no collection fetch, a static two-row catalog dropping seasonal/level rows, and earned rather than earnedAt mapping. Each is independently visible in code and matches the screenshots. Backend3 confirms DTO and persistence cf22f63/outage fix1f5369e/installed21671267; server shape contains nine rows.

### Alternative hypotheses
1. Server persistence failure: contradicted by signed API report and does not explain the missing client request/static list.
2. Shared UI filter defect: contradicted by correct boolean filtering; adapter never supplies earned true.
3. Stale account/request: possible adjacent risk, but no request exists on this path. Guard new async results using existing screen+account lifecycle.

### Previous fixes
No fix attempted for this regression. Earlier December3 eligibility helpers are not this route and cannot repair it.

### Unknowns
Exact signed API capture and current browser setup remain to inspect in actual build. Guest fallback/loading/error behavior should avoid implying a server grant; keep current informational fallback without local award inference.

### Minimal reproduction and proposed verification
Signed athlete with non-null earnedAt in GET /v1/me/achievements opens Settings → Achievements → Earned. Baseline displays none. Focused tests should pass a nine-row DTO including level and seasonal records, prove all retained and earnedAt converted, and exercise account/navigation races. Then actual Game build on assigned Spark-C must show returned earned names checked and in Earned; null entries only in Unearned. No manufactured completion writes.

### Recommended fix
Use actual API list when available, retain existing two informational rows only before/without collection, map name/requirement/window to existing title/detail fields, and derive earned from valid earnedAt. Bind authenticated read at route entry and ignore late account/route responses. Reuse shared SDK unchanged.

Problem: signed earned badge list empty.
Observed symptom: 0 earned shown despite API 3/9; only two static rows.
Root cause: host does not fetch/supply collection; adapter hardcodes two rows and wrong earned field.
Evidence: app.js:2093,2221; settings-achievements-v2.js:6–15; supplied screenshots; Backend3 DTO.
Failed approaches: none.
Corrective action: fetch authenticated collection and map server records.
Verification test: server DTO mapping plus real built All/Earned/Unearned navigation and account-race checks.
Related files/components: app.js, settings-achievements-v2.js, shared settings-achievements.js.
Remaining uncertainty: actual build/browser proof pending.

## Tasks
Workers: coder 8ab4f830-e302-4295-8bca-edd4d988c8f3 completed adapter and focused tests. Build/QA worker b5773998-72af-4155-a208-1e49b687375a is running against final product6c14a862 in isolated Spark-C scratch; no product edits. Parent owns route lifecycle and docs. Resume checkpoint December20, 2:41 PM ET: owning worktree Bead confirmed in progress; await build worker result without duplicating its active work, then start fresh actual-artifact review and publisher handoff.

1. [complete] Diagnose and claim jonrk; confirm DTO with Backend3.
2. [complete] Minimal adapter and route read with regression tests. Product6c14a862a1e818b8213e1196a1eb702409309d21 pushed fix/jonrk-earned-achievements, remote hash verified and tree clean. Final actual-object DTO/read/nearby Settings16/16 pass; source checks only. New suites are in normal test:unit. Coder completed; final earnedAt check matches existing icon mapper (string plus finite Date.parse), no speculative calendar gate.
3. [complete] Product6c14a862/UIe7e6508 original-config Spark-C build exit0. Guest native flat and IWER Quest3 All→Earned→Unearned both PASS: two unchecked informational rows, empty Earned, no achievement requests or page errors. Parent read result/results.json and inspected actual flat/stereo captures. Evidence: /home/derrick/.dsh/projects/aerobeat/.review/achievements534-dec20/EVIDENCE.md and result/. Staged focused DTO/read11/11PASS. Broader three-file suite30/34 has four Library/Search/Archive failures (tile draw/search-result-0), not investigated baseline or an all-green claim. Transfers now run unlocked; builds/browser retain shared locks. This proves local-built Guest only, not signed installed behavior or approved goldens.
4. [complete] Fresh actual-artifact reviewer617db0a7 inspected all nine captures, driver/helper and logs at3:17 PM ET; no actionable in-scope feedback. Parent inspected captures/results; README and source pushed. bb75 lifted freeze and directed publication. At3:24 PM ET81cf verified Latest served Game24e148c98c12ceda3fc2f6b54e48e3dc68135203/UIdd8d560de921fe4e668c9f63bdece38b4c99e567, entry integration-4UGBZLQ8.js; bb75 informed.
5. [complete] Requested baseline check at3:29 PM ET: unchanged final fixtures and identical staged dependencies/UIe7e6508 yield the same four Library/Search/Archive failures on base10a648e8 and fix6c14a862. Existing Settings suite19/23 in both; names, error signatures and normalized stacks match. All179 baseline source blobs verified; fresh reviewer9646b0bd found no mismatch. Final three-file30/34; baseline20/30 also contains expected achievement failures/missing new reader, not an identical-total claim. Evidence: /home/derrick/.dsh/projects/aerobeat/.review/achievements534-dec20/baseline-comparison/SUMMARY.md. Filed follow-up aerobeat-web-assembly-a86pm (P2, open/unassigned, discovered-from jonrk), reported to bb75/81cf. These four failures predate jonrk; their root cause and installed impact remain unknown. Recommendation: safe outside this fix; Coordinator assigns owner and tracker mirror.
6. [complete] a647 signed physical Quest3 flat Latest PASS at3:51 PM ET: build bccfa27d+ / integration-B1vL6p6s.js, verified descendant of24e148c9. Real achievements GET200; All9, Earned3 checked (First Steps, Winter Visitor, Finding My Rhythm), Unearned6; scrolling down/up and reset pass. Masked captures /home/derrick/.dsh/projects/aerobeat/.review/a647-q3/jonrk-{all0..7,up,earned0,unearned0..4,reset}.png. Parent inspected earned0/all7/unearned4 and QA Bead note. No workout or award creation. Account-switch/race guards are source-tested, not exercised in this signed installed session; immersive Quest/performance not claimed. Read-only display regression passes and jonrk may close. Native tracker1/5 (20%) at installed level; original four earning/equip/holiday/picker rows remain unproven and open.

Documentation: assembly README explains signed collection behavior. Native acceptance tracker owner session-53427342-c9e4-4297-bb43-5ed2d7b4ba29 retains original four rows and signed-achievement-display; the latter now passes installed display proof. This regression does not prove completion/equip/holiday journeys. Original scope0/4; expanded scope1/5. Primary product6c14a862, final documentation commits on fix/jonrk-earned-achievements; no UI supplier product changes.

December20 2:33 PM ET verification split: bb75 confirms no signed Spark-C context. Run real local build and Guest/IWER plus actual-DTO source regressions, then handoff81cf. Coordinator arranges a647 signed Quest3 proof after publication; do not extract/copy Derrick credentials. Existing UIe7e6508 is a scratch-only pin substitution to reproduce published tuple; no supplier source changes.

Source checks: read-lifecycle/nearby Settings9/9 pass; imports/components and syntax/diff checks pass. Existing broad JSDoc gate reports many pre-existing missing ts-check headers/one undocumented escape; new tests must have ts-check. No foreign cleanup or gate waiver. Bead update timed out with Dolt lock after Git plan checkpoint9720a7e1, but independent bd show confirms note persisted; do not repeat mutation blindly. Memory lookup healthy local-vector, no contrary decision.
Goal maximum: Maximum safe integer. Original goal remains active; bounded regression added to its roadmap.
