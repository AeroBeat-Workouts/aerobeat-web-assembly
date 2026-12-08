# December8 Quest daily P0: signed-in load, XR stalls, Home return

## Priority and scope
C4 relayed Derrick's actual Quest report on December8 2026 at16:38ET. This takes priority over AR. Owner Lead467; Bead aerobeat-web-assembly-fz8cg; branch menu-integration at8319f8ff. Existing private014 only. Stable/latest/index/backend/auth/billing/customer accounts stay untouched.

Observed by Derrick, not yet reproduced in this new slice:
1. Today's daily fails to load for signed-in admin rapid_fox, but loads and completes Flow as guest.
2. Loading lag spikes freeze XR even with conversion-worker count zero.
3. Completed workout returns preshell calibration instead of Home.

The prior seven-account matrix proved its actual cases, not today's exact Quest daily journey or Results→Home. Do not claim those failures already fixed. Do not overwrite real rapid_fox state or fabricate paid status/readiness. Use the C4-approved owned synthetic Cognito/Dynamo fixtures with full DELETE/me reconciliation.

## AR hold
All AR source/test changes are preserved ONLY in scoped stash e19a191b07c66d51f6ae1e46d4e3a7579133c8a3 (message Lead467 AR xp5kw held for C4 Dec8 urgent daily P0). The retained AR plan names its partial results. Supplier snapshots restored to baseline renderer8087/UIe4f9. No AR browser/account/server/tunnel/publication was started. Do not include AR in this P0 release or restore unrelated foreign changes. Native acceptance tracker currently96 rows (six AR pending plus90 retained), no current-build passes.

## Executable work
1. IN PROGRESS: diagnose exact guest/admin December8 daily using genuine API/profile and native XR controls. Record playlist/map/package/recipe identity and failing request or exception, without credentials. Report confirmed causal findings to C4 quickly.
2. Parallel bounded worker: diagnose Results→Home/calibration state and fix the actual lifecycle defect; add regression covering a real completed run's Home action while preserving initial onboarding/auth-account calibration rules.
3. Parallel bounded worker: locate load hot paths and coordinate actual browser CPU/long-task profile. No guessed off-thread rewrite. Parent drives the sole Spark browser; worker uses actual trace to move/chunk demonstrated synchronous package/audio/storage/upload work without suppressing errors or faking progress.
4. Parent integrates source fixes; focused regressions and actual built XR replay for same guest/admin daily, with load main-thread traces and genuine completion→Home.
5. Republish only existing private014; repeat affected installed flow, exact results/screenshots and physical-device limitations. Update README/diagnosis, native acceptance rows and Bead; commit/push and report C4. AR resumes only after these fixes are republished.

## Diagnosis and proof
Use debug-skill before production changes: exact symptom, expected path, causal trace, evidenced cause versus alternatives, prior fix assumptions, unknowns, smallest reproduction, differentiating verification, minimal fix and persistent compact record. First new run must be an actual build/installed daily, not a new parallel simulation. Tests must fail at admin request/recipe boundary, not merely inspect crowns; observe actual XR loading long tasks/CPU and Home action after completion. Existing zero-worker status is not a main-thread performance result.

Acceptance: retain prior required rows; add independent urgent rows for admin daily launch, XR loading responsiveness, completed Results→Home. Screenshot+functional result per installed build, no headset/performance-budget inference from software IWER. No new design or visible widget is approved. No pinned mockup changes.

## Hardware and operations
C4's Spark-a9d6 delegation through23:00ET: verified hostname dgx-spark-a, CPUs8–15,16GiB, CPU/software rendering, ONE browser, bounded unique systemd unit and full owned cleanup. NEVER browser on pico. C19 unit inactive and browser absent verified16:33ET. Do not release C4 claim. Existing runtime/Brave/IWER may be reused read-only. Current task has no running browser, server or tunnel; only completed build/static/source jobs. Evidence cleanup freeze remains in force, including deferred height cleanup.
