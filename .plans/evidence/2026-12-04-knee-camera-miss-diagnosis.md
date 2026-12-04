# Actual camera knee MISS: incorrect test-motion inverse

## Exact observed failure

The normal pinned da35c259 build loaded the real binary through authoring storage, selected the real collection, passed `downloadedPlayable()`, calibrated and started through `startFromMenu('play')`. Native judgement for `knee:left+right:drop:paired-safe-drop` was `miss`, diagnostic `wrong_collider`, committed at3488ms for contact3317ms. Score delta0. The first case stopped; no other cases or retries ran.

Actual result and two inspected screenshots: `.tmp/knee-scored-play-0510/first`. Browser noise was empty. Actual cgroup, CPU4–7 and8GiB containment passed before the context. Exact unit/PIDs/profile/listeners were independently absent05:19:44; C4 released claim05:20:26. This is a failed local-built functional result, not device acceptance.

## Expected behavior

The prescribed camera fixture must move the required measured wrists along the genuinely bound trail. The unchanged native reducer must observe the hold and descent and produce one hit. It must not receive fabricated judgement, changed tolerances or a fake second limb.

## Execution path

`validate-knee-scored-play-browser.js` supplies controlled CV-output landmarks. The real input service calibrates and projects them into athlete body-grid anchors. The normal component forwards evidence to GP. `advanceKneeHandSequence` converts anchor coordinates into world units using `x=4*anchor.x−0.5`, `y=2.5−3*anchor.y`; the shared configuration is also rendered. If no contact succeeds, the coordinator commits the native miss after contact+tolerance.

## Most likely root cause

The driver incorrectly inverted the camera X projection without its horizontal opposition. Actual bound evidence proves the opposition: raw left shoulder .35, bounds .05–.95, produces anchorX .6666667 rather than .3333333. The right shoulder produces .3333333 rather than .6666667. The driver line56 instead prescribes raw normalized X `(worldX+.5)/4`.

For the actual top points, intended left1.38 becomes measured1.62, and intended right1.62 becomes measured1.38. Both errors are .24WU, exceeding the unchanged .22 acquisition radius. Therefore the unchanged reducer cannot complete the hold; descent then fails `hold_incomplete`. The driver's inverse is demonstrably wrong. Per-frame state was not retained by the old runner, so this does not establish that it is the only contributor to the actual miss.

## Alternative hypotheses

1. Sample gaps or timing jitter: possible additional issue at14–17fps, but cannot explain away the deterministic acquisition error. Need actual hold/path snapshots after correcting the fixture.
2. Wrong judgement window: native contact3317/tolerance100 and miss3488 are consistent with expiry. The local reproduction succeeds at3317 without changing either.
3. Missing body/confidence/calibration: bound evidence has both required wrists, confidence .99, genuine matching calibration, upper-body qualification and no legs. No input/no-calibration/stale diagnostic occurred. Later tracking continuity is not retained.
4. Transport failure: contradicted by actual normal selection, bound typed cue, native play clock and judgement.

## Why previous fixes failed

This is the first actual scored app attempt. Earlier changes fixed distinct blockers: Playwright CommonJS loading, binary import/storage and the guarded library path. Those fixes succeeded here. The remaining wrong-camera-inverse assumption was never exercised by the earlier direct-equipment SDK fixtures. No product fix or retry has been attempted for this miss.

## Unknowns

Actual hold/descent input and sequence states were not saved. The old runner retained only the calibration-time bound input, prepare screenshot and final judgement. Add a read-only hold checkpoint to the existing runner, then rerun the same actual build in a newly granted window. Physical comfort, anatomical reach and actual-device timing remain separate pending QA.

## Minimal reproduction

Use the actual bound configuration from the failed result with the public GP reducer, fresh measured frames every50ms and the real opposed camera projection. Current inverse: no contact, `early_departure` followed by `hold_incomplete`. Corrected inverse: contact3317ms, complete, no reasons. Parent executed both locally on exact9531 with assertions; exit0. This is a source counterfactual, not a replacement for the failed browser case.

## Proposed verification

Keep runtime, timing, confidence, geometry and scoring unchanged. Correct only the fixture's raw camera X inverse. Save and assert actual measured wrist positions plus shared sequence state during hold, then require the existing native hit and score assertions in the actual component. If it still misses, use the retained checkpoint to distinguish acquisition from subsequent path/sample/window failure before another edit.

## Recommended fix

The input service calls `cameraPreviewToAthlete` BEFORE `normalizeAgainstBounds`; the contract explicitly returns `x:1−point.x`. Change raw camera X to `1−(bounds.left+((worldX+.5)/4)*(bounds.right−bounds.left))`. Apply the inverse flip AFTER reconstructing athlete coordinates from the actual bounds; flipping only the normalized fraction happens to work for this symmetric fixture but is wrong for asymmetric calibration. Keep Y and named hands unchanged. Independent worker4f31 confirmed the exact source chain and no equipment-kind change is indicated. Add one read-only hold checkpoint to the existing runner to catch this exact mapping regression. No SDK, product geometry, phase, tolerance, scoring or UI change is indicated.

## Debugging record

```text
Problem: actual normal camera knee case misses.
Observed symptom: native wrong_collider miss at3488ms, score0.
Root cause: demonstrated wrong horizontal inverse in prescribed camera fixture; other contributors unproven.
Evidence: actual bound shoulder anchors; .24WU top error>.22 radius; unchanged public reducer fails current inverse and contacts3317 with corrected inverse.
Failed approaches: none for this miss; prior fixes addressed earlier distinct blockers.
Corrective action: fixture-only X inverse and read-only hold checkpoint.
Verification test: same actual normal library→guarded Start→native hold/path hit, new authorized window.
Related files/components: existing camera browser driver, input body-grid projection, native knee reducer.
Remaining uncertainty: actual per-frame path continuity and physical-device tuning.
```
