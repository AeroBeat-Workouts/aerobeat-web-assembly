# Canonical shared knee lanes

Status: canonical geometry implemented; focused/native lifecycle35/35 source checks PASS. Awaiting separate caller timing approval and Parent normal build/visual QA. Bead `aerobeat-web-assembly-fz8cg.14`; current `menu-integration` branch. Owner lead467/renderer-knee-worker, reporting to Parent3e5f84c5-240b-49f0-8ac0-521abe744917. Parent plan: `.plans/2026-12-08-daily-quest-p0.md`.

## Approved policy replacement

C4/Derrick15:09, explicitly relayed by Parent15:33 Dec9: replace calibrated reach-disk placement with exact per-hand judge-space trails left(1,2)→(1,0), right(2,2)→(2,0). The same existing runtime config goes to native judgement and renderer. Preserve required hands, provider/calibration readiness, actual selected-arm qualification, all native procedure/times/tolerances and Rulebook events. No inactive arm or default calibration may be fabricated. Seated uses the same cells.

Observed problem: the renderer previously used Z0-only active cues, and the native helper independently placed calibrated pickups/same-side endpoints outside requested cells. Source fix must address the shared helper rather than relocating only visual contacts. C4 has explicitly superseded its old placement policy; removal of those disk/clamp tests is authorized, not a silent gate waiver. Calibration still qualifies input, not geometry.

## Owned change

Only `src/knee-hand-sequence-runtime.js`, existing `test/knee-hand-sequence-runtime.test.js`, and this plan. Remove obsolete reachFraction/grip/side/drop tuning and disk-placement math. Keep calibration identity/state/readiness, valid physical calibration fields, positive required-arm spans, authored hand matching, event metadata, ordered phases and tolerance checks. Return frozen canonical trails and the unchanged native settings table. Test exact paired/singleton cells, both event sides, qualified calibration independence, both actual XR and webcam entrypoints, stale/missing inputs, missing inactive grip, Normal/Seated, exact settings and immutable canonical phases.

No changes to concurrent haptics, Flow profile, app, camera, menu, Root index, pins or Parent docs. Do not stage their dirty files. Initial shared Root HEADa5b703db had Parent/concurrent tracked dirt and retained builds; preserve all of it. Existing renderer approach/starX tilt is separate producer62d8d818e0dcdc8c35d57247d339619d8328d9aa; do not patch installed/vendor copies.

## Validation and next handoff

Actual `node --test test/knee-hand-sequence-runtime.test.js test/knee-scoring-clock-lifecycle.test.js` PASS35/35,0 failures, jobbash-521 collected; `.tmp/knee-canonical-geometry-20261209.tap`. This includes production coordinator/lifecycle, not a replacement judge. Owned helper/test syntax and diff checks run before commit. Targeted TypeScript attempt exits2 at unchanged imported `.tmp/theme-snapshots/aerobeat-web-contracts/src/menu-theme-contracts.js:72–75` (tuple mismatch and invalid const assertions); no owned-helper diagnostics. Do not claim Root type/build pass or edit that supplier outside scope. Parent owns normal final tuple/build and genuine rerecord, not this lane's source tests.

Early authored timing remains a separate pending approval. Exact caller region: current Root `src/index.js:4707–4820` rendererFrame, especially4809–4814. It must publish authoritative event/config/helper rows before native prepareStart, with required authored beatCenterMs and optional normal/sky spawn times. Decorating active-only rows is insufficient. Do not edit that region until explicit separate handoff; coordinate haptics/Flow owners through Parent. Renderer input already rejects missing authored time, not guessing from phase/progress.

Native tracker remains in this delegated renderer session under `flow-knee-lane` / `boxing-knee-lane`; Parent owns installed acceptance. Source geometry validation does not close actual lane/visual evidence. Record exact commit/results in Bead and Parent milestone; no new audit or proof framework.
