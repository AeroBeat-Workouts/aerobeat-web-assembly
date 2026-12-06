# Actual8: saved calibration works; guest Search stays locked

## Exact observed failure
The consumed real build8 case reports `native live projected target v2-nav-search`, stage `native input v2-nav-search`. It remains at Home. The actual failure canvas shows Search grey with a crown. No page errors, forbidden writes or vendor telemetry attempts occurred. Search and Preview were not reached.

## Expected behavior
C4 confirmed at06:02 ET December6 that guest Search remains paid-gated. There is no approved policy change. A guest should not acquire a selectable paid Search target. The future Search journey requires the existing owned synthetic Pro-account pattern or an already-existing test-admin seam, not a fabricated entitlement.

## Execution path
1. Genuine whole-camera first-run calibration reaches measured/current at29.01s.
2. Both trusted native input actions and the original same-sample Home/current assertion pass.
3. Reload reaches genuinely restored/current Home at11.579s, with zero input-choice or new T-pose requests. Observed tracking loss/recovery retains the public calibration identity.
4. `src/integration/home-v2.js:41–43` sets the Search part locked when `!view.paid`.
5. `.tmp/014-menu-smoke8-driver.mjs:268` nevertheless requests a guest Search click. Its real target reader at57–60 correctly refuses locked parts. The original wait expires.

## Most likely root cause
This is a test-scope mismatch, not evidence that calibration or the Search entitlement guard is broken. The guest case assumed access to paid Search. Source, actual route and canvas agree; C4 explicitly retained the gate.

## Alternative hypotheses
A missing navigation part or bad projection could also prevent a click, but neither is needed to explain this result: the paid lock alone makes the target reader return null. Public Search service failure is not demonstrated because no Search action occurred.

## Why previous fixes differ
Inputd030 normally repairs the real async-measurement restore defect diagnosed in7. Actual8 verifies that guest webcam return boundary. It does not grant Search access, nor prove XR return, account sync, per-playlist persistence or Settings Recalibrate. Do not retry or reinterpret7.

## Unknowns
Backend2 supplied the existing owned synthetic adult Pro setup/cleanup and memory-only real-token interface. C4 approved that one fixture's normal real Handle/Rights setup at06:42; no music is added, no guest profile is copied, and all secrets stay in owner/browser RAM. Fresh9 will allow only its exact own-account reads after identity verification and preserve forbidden browser-write failures. Paid Search, Select and Preview remain untested on8. Real Derrick sign-in, physical Quest and golden approval remain separate requirements.

## Minimal reproduction
Fresh guest → genuine camera calibration → trusted Continue → Home → reload → genuine restored/current Home → request the locked Search target. The consumed8 recording is the reproduction; no reconnect or rerun is authorized.

## Proposed verification
For a fresh affected build, retain the guest calibration/reload/Home leg and assert Search is locked. Separately exercise Search→Select→Preview with the approved existing genuinely entitled synthetic account. Preserve all applicable native freshness, trusted-input, resource, network and return controls. No backend changes or new entitlement seam.

## Recommended fix
Do not change product entitlement policy. Correct only the next case's entitlement scope after obtaining the existing fixture handoff. Keep8 immutable. Continue the independently approved genuine Pause→Recalibrate→Pause implementation under `.69.14.16` and normal UI18d996 intake under `.69.15`.

## Review and evidence
Parent read product8 only after personally reviewing the entire original280/280 return, all24 raw/parsed lifecycle records, current four source byte bodies,55 source4–8 hashes, two current build hashes and old-proof continuity. Parent independently derived all10 recorded remote PIDs,61 TIDs/owner pairs, three local PIDs, the one recorded HTTP thread/pair and all four actual ports. Initial279/280, exact closed-node cleanup and classifier visibility limits remain retained. Claim9d6 stays held.

- Product: `.tmp/m14s8/product/014-smoke8-result.json`
- Actual canvas: `.tmp/m14s8/product/99-failure-canvas.png`
- Original full return: `.tmp/014-menu-smoke8-independent-absence.json`
- Build: main `integration-DAu4ytPv.js`, SHA256 `ca6da6fdc831f0441072ad1b866df528abdeaeeaf4061654e37dcd56a6976e4d`

## Debugging record
Problem: Guest case attempts paid Search.
Observed symptom: Real locked Search target never becomes selectable.
Root cause: Guest test-scope assumption conflicts with retained paid policy.
Evidence: Actual8 route/canvas, Home lock source and target-reader guard; C4 confirms policy.
Failed approaches: None for this boundary. Input7 repair succeeded on the bounded guest webcam return.
Corrective action: Keep gate; future guest locked-state assertion plus separate approved entitled-account leg.
Verification test: Actual fresh affected-build guest and entitled journeys; no manufactured auth/readiness.
Related files/components: HomeV2 paid lock, native target reader, existing backend2 synthetic-account lifecycle.
Remaining uncertainty: Entitled journey, XR/accounts/per-playlist/Recalibrate, physical and golden acceptance.
