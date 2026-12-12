# Achievements and cosmetic unlocks

Status: APPROVED implementation slice, Derrick via Coordinator December3 16:32,16:42 and16:44 ET. No rollout approval. All current product-policy questions settled.
Owner: Achievements Lead session-53427342-c9e4-4297-bb43-5ed2d7b4ba29.
Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8 (pico).
Beads: parent aerobeat-web-assembly-n6g0; client fwsz; QA3uo58. Beads close only after live-release acceptance.

## Current decision and next check

Every account earns achievements free. Using earned cosmetic rewards requires current Pro. Keep awards after downgrade. Completing any workout qualifies; no new minimum duration/score requirement. Holiday windows use UTC worldwide.

Coordinator18:27: achievements ship with the **new Home/Pro release, not0.1.3**. Stay queued until Integration467's0.1.3 lane clears; nothing more is needed from this Lead now. API6364 may deploy the additive API when convenient. Source client318db017 and backend4690541/vendor1a81875 are ready; paired real local HTTP passes. Integration467 retains actual run completion and all picker wiring for that later cutline. Do not edit the live/frozen candidate or start release QA before its owner handoff. Product acceptance remains0/4; source/local API checks are not actual game acceptance.

### December 12, 01:03 ET recovery checkpoint

The recorded native blocker was a WebSocket closure (1006), not a product failure. This turn's tools and Git remote read succeeded, so that transport failure is no longer observed. Resume the same goal under Derrick's blocker-recheck instruction. The release dependency remains: no Integration467 owner handoff has been received, and the Coordinator's explicit new Home/Pro queue still applies. Dependency waiting is not terminal blocking.

Client318db017 remains clean and matches the pushed feature branch. Both workers are stored/ready; no jobs are running. API deployment and source checks are complete supporting evidence; actual game acceptance remains0/4. Next executable product check, after the owner handoff, is the integrated account/completion/picker flow on the affected build, followed by webcam/IWER and authorized public journeys. No code or build changed during this checkpoint. The December3 API freeze19:33–57 was historical, not a current freeze; this Lead still has no live/profile-write assignment.

## Accepted API contract and source checkpoint

Backend2 froze the DTO17:19: GET /v1/me/achievements returns completedWorkouts, earnedThemeIds, canEquipRewards, achievements [{id,name,requirement:{completedWorkouts?},earnedAt:null|string,reward?:{kind:'theme',id},window?:{from,to}}], grandfathering:{status:'no_reliable_server_evidence'}. IDs: first-steps, aero, winter-visitor, midnight-mover. UTC windows show current/next annual occurrence; earnedAt is retained.

Workout-end POST /v1/activity uses kind:playlist_play, completed:true, partial:false, context:'workout', completionId: stable opaque1–128-character workout-run ID created at actual run start and reused on retries. Only workout-end counts, not individual songs. Preview/Test/recorded playback/abandonment never count; genuine repeated scored exercise from Library does. Legacy no-ID activity remains valid but no award count is guessed. Integration467 owns real purpose/partial/full-queue checks and inclusion of local/private playlists. Collection UI never posts completion. The additive endpoint was subsequently deployed; see the installed API result below. Actual game completion wiring remains pending.

Client318db017b5a04e399007a76af5d696cc164de78c is pushed feature/achievements-unlocks atop760e4b9f+a67c369a and exact basec0b66884. New achievement-collection.js uses existing request envelope; getSnapshot()/refresh(actualAccountId)/clear()/eligibility(). Loading/errors/signout/account changes clear earned IDs; sequence guard ignores late prior-account and overlapping responses. Fixed reward classification works before readback; actual host tier still gates equip. README and normal unit list updated. Parent+independentQA29/29 pass; jsdoc/import/docs/diff checks pass. QA's direct same-account success/rejection races, copied snapshots and holiday DTO checks pass. No likely bug or complexity blocker; no new framework. No actual host, API-live or browser acceptance claimed. Handoff to4675abed411; Coordinatora074c7fa.

## Approved catalog and timing

- First Steps: complete1 workout, achievement badge, no extra art.
- Aero: complete5 workouts, frutiger-aero theme reward. Pro is required to equip, consistently with other earned themes (APPROVED16:44). Grandfather existing Aero users' earned ownership only from reliable existing account evidence; browser storage alone is not evidence. No reliable server evidence means report the backfill gap, not fabricate ownership.
- Winter Visitor: complete any workout December18–26 UTC inclusive, winter-holidays reward.
- Midnight Mover: complete any workout December28–January2 UTC inclusive, new-years reward.
- Aqua is the default. Default equipment stays available. Future25/100-workout badges and equipment rewards wait approved content/asset IDs; no new gear art or collision changes.
- Annual Return APPROVED16:42: missed seasonal themes can be earned during the same UTC window next year. No bought-access Seasonal Vault, currency or claim button. Cross-year windows remain one event window.

Use explicit server-owned start-inclusive/end-exclusive UTC instants; display the dates/time zone. Winter is December18T00:00Z through December27T00:00Z. New Year's is December28T00:00Z through January3T00:00Z of the following year. Theme manifest occasion dates are display/featuring dates, not automatically earning-window authority.

## Ownership and product boundaries

Backend Lead2 session-e5a42381-4b4d-4ec5-acb8-1ba73ec55cdb now owns isolated service implementation, completion evaluation, grants, handler/store integration and tests (Coordinator reassignment confirmed17:09). API6364 remains deployment/live-operations owner. Full approved rules and proposed response sent to Backend2 in e2880ec0; route/DTO accepted17:19 as above; API subsequently deployed by6364 as recorded below. Integration467 owns app/menu/native UI wiring. Theme kit92c70166 and Themesf68f86c2 own manifests, art and runtime. Preserve their live dirty trees. Canonical main is divergent; plan-only work uses .achievements-unlocks-plan from origin/main; client patch uses .achievements-client from approved menu-integration c0b66884.

Reuse current free/paid/admin semantics (Pro is the product label). The existing activity normalizer uses a new server timestamp/random ID per submission, not a retry-stable completion ID. First grants deduplicate by account+achievement; five-workout progress must use the API owner's actual completion/dedup contract. Do not silently count client retries twice or invent an anti-cheat/receipt service. Completion remains validated client-reported activity, not server-observed physical movement. Existing account restrictions remain intact.

Opening, previews, Test/replay and abandonment do not grant completion awards. Do not post manufactured completion events from collection UI. No guessed backfill or bulk account rewrite. Backfill requires trustworthy dated completion/account evidence and an approved owner operation.

Personal selection requires current earned IDs plus current eligibility. Loading/failure/sign-out/account switch clears effective earned IDs. Retain awards on the server and saved selection hints on downgrade, but use default while ineligible. Preserve playlist-provided theme behavior and the one-world rule. Existing VR theme swapping is refused until the owning fade implementation exists; do not add a scene/route change.

## Work and evidence

1. **API/account contract — source and API deployment complete; actual game acceptance pending.** Backend Lead2 implemented completion evaluation, recurring UTC windows, idempotent awards and authenticated collection/readback. API6364 deployed service4690541/vendor1a81875/template62 with82/82 installed API assertions and35 cleanup operations. Source tests cover UTC boundaries and Annual Return; no live-seasonal or game/browser acceptance is claimed.
2. **Client eligibility — QA GO for source pickup, integration pending.** Coder84baf4cb-b4af-4f0e-8dd4-fbf68bf24c88 implemented optional rewardThemeIds/earnedThemeIds around existing theme-picker save/spec/resolver. Missing earned IDs fail closed for classified rewards; playlist exception preserved. Pushed commits760e4b9f2f647670a67aa0925175e0a35212e786 and Aero example a67c369acd04ea17e44f5dc29ecf20dabd1bdd9d. Parent reran28 focused tests successfully. QA1b4610bb-bc1a-4241-917c-37bbbf51a3b3 independently passed21 picker/auth tests plus direct missing/null/stale-cleared ID assertions; no source defect or complexity blocker, no changes. All5 host callsites intentionally still omit eligibility, so no runtime enforcement is claimed. Both children verified. Integration467 must pass consistent current-account IDs, clear on account/loading/failure and discard old-account late responses. No helper identity framework added.
3. **Actual runtime QA — pending (3uo58).** Extend existing E2E runner: real Free workout -> earned award -> blocked equip; real Pro/readback -> equip/reload; downgrade/default+retained reward; account switch isolation. Run actual built flat/fake-webcam and IWER, then Coordinator-approved public review with real API. UTC boundary tests may use service fixtures; never mutate public clock or label fixtures as installed holiday acceptance. Acquire existing project browser lock, one Pico browser at a time.
4. **Docs and release handoff — pending.** Update relevant README/product rules for earning versus use, UTC dates, Annual Return and actual available art. Keep docs gardener informed. Commit/push owned coherent files, report exact tests/builds/screenshots to Coordinator and Integration owner. Only Release owner declares shipped.

No new achievement screen is approved. Reuse existing picker/Pro prompt; Integration467 retains visible UI wiring. Before adding a screen, register approved design truth with Layouts/menu owner. ui_fidelity: no new achievement mockup registered and no fidelity pass claimed. Actual earned/locked/equipped captures must use existing approved picker anchor or explicit candidate designation;5% golden tolerance and diff artifacts remain required.

Native acceptance tracker owner is session-53427342-c9e4-4297-bb43-5ed2d7b4ba29. Row keys: account-earning, holiday-earning, reward-activation, collection-visual. Functional rows require installed/public evidence; visual row local-built screenshot+comparison. Source tests are supporting evidence only. Annual Return is in holiday-earning, not a paid Vault row.

## Observed results and resume point

- Paired real local service/client boundary PASS17:55: service4690541 actual Node HTTP handler with local durable stores -> client318db017 collection loader -> existing picker helpers. Five authenticated synthetic workout-end writes count5/Aero; repeated run ID deduplicated; actual DTO parsed; Free earned/equip blocked, paid allowed, downgrade retains/default Aqua, other-account immediately clears/no awards, signout clears. Temp server/stores cleaned. No fake response or collection. This is local API/client proof, NOT game run wiring, browser/webcam/IWER, AWS or installed acceptance. Backend2 reports348 service tests,107 vendor tests (AWS emulators skipped) and paired Lambda bundle/import passes; pins service4690541/vendor1a81875 on review/backend2-achievements. Deployment remains6364; C4 host pickup remains467. Actual product acceptance0/4.

- Plan initially pushed a0ff6940, trust-boundary correction f8d84afd, approval checkpoint b4f7897d. Memory lookup healthy local-vector; no authoritative achievements decision found there.
- Actual integration build: ./node_modules/.bin/vite build --config vite.integration.config.js in .achievements-client succeeded1438 modules, renderer archive pinned445e1d18801c522f1ce1a6e6ffc12d54ec23d0ba. Job bash-252 collected exit0. This build has no wired collection/grant UI; it is not feature acceptance.
- API request dbcc45fc/973400c6; approved Annual Return/Aero/date update32bc4358. Integration467 confirmed base and owns UI. Mapping/options sent to Coordinator989c38fa; Aero recommendations38e4f6e.
- Full npm run check (bash-266 collected exit1): jsdoc/import/component checks pass, check:console stops before browser launch on release dependency drift for web-vendor-beatsaver. Pin86f9883/treebadb2f3 versus clean current sibling4c5d08d/tree029126a; owned reward patch does not touch either. Remaining check:docs run separately passes46 tracked docs. Do not alter another owner's pins or weaken the gate. Actual integration Vite build passes separately as recorded above.
- Deployed API milestone19:34 from6364: service4690541/vendor1a81875/template62 actual API82/82PASS. Evidence ops/evidence/achievements-installed-proof-4690541.json in aerobeat-vendor-aws inspected: fresh genuine Cognito actor, real private Save,1/retry/5 unique stable run IDs, negative contexts, current paid/free and retention, actual immutable Dynamo timestamps;35 owned cleanup operations verified absent. API-only: no physical exercise, actual game completion producer, theme/browser, live seasonal window or Stripe claim. Installed game acceptance remains0/4. New API freeze19:33–57; no calls or profile writes by this Lead. Integration467 informed01d69260.
- Resume: source client318db017 QA GO and pushed, API deployed, all decisions settled. Remain explicitly queued for new Home/Pro release (not0.1.3) until467's owner handoff; then verify actual host/completion wiring and real built/public journeys. Preserve active capture/API freezes. Reconcile pinned test assembly through normal integration/release owner; never weaken provenance gate. Same goal/hourly check active; source/API readiness is not complete game acceptance.

## References

.plans/2026-12-03-safe-harbor-execution.md; .plans/2026-12-01-theme-kit.md; .plans/2026-11-30-aerobeat-verification-standard.md; .plans/2026-12-01-release-process.md. Source boundaries: src/menu/themes.js, src/integration/theme-picker.js and app.js; shared resolver aerobeat-web-contracts/src/theme-kit-contracts.js; server activity aerobeat-bsgen-service/src/domain/activity.js.
