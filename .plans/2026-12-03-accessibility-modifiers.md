# AeroBeat accessibility and modifiers

**Date:** 2026-12-03
**Status:** Source pushed and real signed build passed; browser journeys next
**Owner:** accessibility Lead session-06f3d9d1-7928-4bf7-9598-040351850733
**Coordinator:** session-43415b9f-d800-4133-977e-393b093a76a8 (pico)
**Current decision:** Deliver real Seated and chosen-hand play for Free, speed and chart mirror for Pro. Preserve calibration, tracking safety and local score boundaries.
**Next check:** Restore sparse build assets, build isolated assembly with changed packages, then exercise real webcam/IWER journeys.

## Goal and approach
Make the advertised accessibility choices change actual gameplay on webcam and VR in both Flow and Boxing. Use derived runtime charts; authored packages and their import allowlists remain unchanged. Seated removes avoidance/knee demands and constrains reach. Chosen-hand maps onto the actual selected hand, merges simultaneous demands, removes two-hand demands and thins dense sequences. Never synthesize missing limb evidence.

Chart mirror applies before selected-hand mapping. Speed changes real audio playback and its authoritative clock together; do not scale chart time twice. Choices lock during a run, including pause. Modified identities remain unranked/local-only. Existing menu entitlement authority owns Free/Pro gating, not a new preference or entitlement store. No developer UI or replacement proof framework.

**Approved scope change,15:50 ET:** Coordinator explicitly agreed to omit Pro no-fail and its copy because every existing run already continues after misses. Preserve existing behavior, hit/miss truth and safety pauses; do not invent fail-out. Native message793c1c80 question; Coordinator answer in this session. Remove the no-fail acceptance row with this reason.

## References and ownership
- Existing `.plans/2026-11-30-aerobeat-verification-standard.md` and `.plans/2026-12-01-release-process.md`: actual built/deployed journeys and screenshot comparisons at5%; Release Lead owns publication.
- Integration Lead4672642e owns menu wiring and `src/integration/round5-*`; parent changes only isolated runtime/public API. Immutable assembly base a232899ed520419582ee8c0809f5ce3fa363a48c. Preserve foreign dirty canonical/main and integration trees.
- Gameplay base49c1c24 preserves the VR Lead's optional geometry helper. Do not silently ship private Boxing comparison defaults. Assembly reconciliation stays with integration.
- CPU browser hardware only after explicit Spark Center recipe window and native claim.16:00 slot declined because build was not ready; earliest readiness estimate17:00 ET, not a reservation. Software Quest evidence is not physical Quest comfort/performance evidence.

## Live acceptance
Tracker owner: session-06f3d9d1-7928-4bf7-9598-040351850733. Keys: seated-webcam, seated-vr, one-hand-webcam, one-hand-vr, speed, mirror, tier-integration. Each accessibility row covers both modes; chosen-hand rows cover both hands and seated combination. Installed/public-review evidence is required. Source-only tests are not passes. Real screenshots anchor visible states; Options fidelity remains integration's existing design truth.

## Tasks
1. **Plan/source ownership — complete.** Beads2i8p and4go3 claimed. Plan checkpoint9726aa85 pushed accessibility-modifiers-plan. Relevant memory search healthy local-vector. Owning source READMEs reviewed.
2. **Accessibility source — in progress.** Three ordinary workers: content runtime transforms, real one-arm input and authoritative audio rate. Parent owns gameplay admission, public assembly setter and XR calibration/frame routing. No foreign files changed.
3. **Pro integration — in progress.** Speed choices.75/1/1.25; mirror is chart-only, not camera reflection. No-fail removed by Coordinator decision. Existing menu owner wires entitlement and controls after API handoff.
4. **Real-build QA — pending.** Build actual affected stack first. Use project-owned fake webcam and IWER runners on authorized machine, exercising choice→start→calibration→hit/score, selected-hand loss, reset/restart, run locks and rate-clock continuity. Repeat public review after integration/deployment, with screenshots and5% candidate/accepted comparisons. No synthetic module test substitutes.
5. **Docs/handoff — pending.** Document public consumer API and actual limitations. Commit/push explicit completed files, give exact commits/checks to integration and Coordinator. Keep delivery Beads open until release policy permits closure. Physical comfort remains separate.

## Source results and resume point
- Audio ec0940def9a5bcafbb73a7632fed8911dbc4b144 pushed accessibility-audio-speed. Actual source plus41 tests passed. Position-preserving real node rate and clock, pause/resume/seek/tail/lease covered. Source-only.
- Input396fccd4f69a7caff252b80ff34367c6bbe65a31 pushed accessibility-one-arm-input. Default two-arm behavior retained; chosen arm plus nose/both shoulders measured, true inactive absence accepted. Hold2s and safety/freshness preserved. Full source suite passed. Existing semantic squat/weave helper needs both wrists; chosen-hand charts remove those demands.
- Content2d9daf9 plus5bc0e76 pushed accessibility-runtime-charts. Seated/reach, chosen-hand merge/recovery, mirror and identity-only speed; source tests pass. Follow-up worker removing no_fail after Coordinator decision. Mirror first, chosen hand last. Recovery>=400 song-ms, not wall-ms under speed-up.
- Parent gameplay `.accessibility-gameplay`: selected role boundary and genuine one-wrist hit regressions both hands; full npm test passed bash-154. Initial error-text regression diagnosed in companion debug plan and fixed preserving default negative tests. No-fail ID subsequently removed; final focused rerun still needed before commit.
- Parent assembly `.accessibility-runtime`: workout-modifiers module/getter/setter, next-run composition, rate/input routing, inactive-pose filter, genuine one-controller calibration/evidence and seated shoulder capture.27 XR source tests passed bash-192, including both single-controller scoring modes. Existing npm check then failed loading Vite config because sparse checkout omitted eight asset JSON imports, not product assertion failure. Restore tracked build assets before next build. Changes uncommitted; node_modules links use isolated changed packages, others read-only integration dependencies.
- Contracts runtime identity predicate still rejects new IDs, but no assembly consumer found. Do not broaden authored package schema speculatively; inspect actual build/runtime usage before changing contracts.

##16:08 ET source/build checkpoint
- Final content ref is caa47a2cbfb6d50ca60f7d2d6fa9b4e58a92c4e1; no_fail is rejected. Parent gameplay c38c1aa8b3bcf6f60398dc7ed7252d042b02bb72 pushed accessibility-one-hand-gameplay. Parent assembly d1abb8b1dbe0eaa10f0ee8713a5d4e8bcee75ff0 pushed accessibility-runtime-assembly. All source slices clean at this checkpoint;29 focused assembly tests and three non-browser source checks passed bash-208.
- Build diagnostics: omitted sparse assets restored. Original friend build correctly refused canonical-sibling realpath drift; generic build correctly refused release pin drift. Neither guard was changed. Created separate clean assembly worktree `.accessibility-stack/aerobeat-web-assembly` at d1abb8b1 with sibling links to exact modified package worktrees and existing clean dependencies. `git checkout --detach HEAD` populated the sparse no-checkout tree after the initial npm ENOENT. `npm run build:friend-game` passed bash-218:1371 modules,59 signed files. Build stamp FRIEND-GAME-CPU-0.1.3-23d56ae2a4a2f781a7d0f3a0. This is actual built output, not a browser pass.
- Managed own server bash-221 serves frozen stack dist-friend-game on127.0.0.1:4293. Curl entry/script returned200 and expected signed-server headers. No browser launched/no hardware claim. Keep server for next runner; collect/kill on cleanup.
- Audio worker39de202b now adapts existing project runner into `.accessibility-runtime/scripts/e2e-accessibility-modifiers.mjs`, scripts-only; parent retains source/build ownership. Runner requires remote assigned browser, not local launch. No new test framework or fabricated acceptance.
- Integration Lead received exact five refs/API contract, Free/Pro split, no-fail removal, locking/reset semantics and instruction not to enable before real proof (message84b4e622). Coordinator received signed-build milestone64da6396.
- Current acceptance tracker revision20381, build above,0/7 installed. All rows pending. Plan scope explicitly records Coordinator-approved no-fail removal; no schema/import allowlists broadened.

Native goal goal-1ce95ceb-86a6-4e5a-9775-d99e21f37210 revision2 remains active. Hourly timer armed. Next exact step: collect runner, validate invocation/fixtures without browser, then request specific Spark CPU recipe window once ready and execute actual frozen-bundle webcam/IWER journeys. Do not claim/start before explicit release and native claim. Public review and physical comfort remain unproven.
